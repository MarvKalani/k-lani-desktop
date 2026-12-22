import { estimateStorage, checkSpace, packageSize, testSpace } from './storage.js';
import { dropOfflineCopy } from './offline.js';
import { craftStore } from './craft-host.js';
import { afterRename, beforeWrite, forget, forgetAll, forgetPlace, keepNow, readVersion } from './versions.js';
import { parseZipCentralDirectory, parseSha256Sums, sha256Hex } from './zip.js';

const APPS_ROOT = 'craft-apps';
const META_DIR = 'craft-meta';
const WORKSPACE_ROOT = 'workspace';
const INSTALLED_META_FILE = 'installed.json';
const RELEASE_CACHE_FILE = 'release-cache.json';
const CAPABILITIES_META_FILE = 'webmcp-capabilities.json';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function getRoot() {
  return navigator.storage.getDirectory();
}

async function ensureDirPath(baseDir, segments) {
  let cur = baseDir;
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') continue;
    cur = await cur.getDirectoryHandle(seg, { create: true });
  }
  return cur;
}

async function getDirPathIfExists(baseDir, segments) {
  let cur = baseDir;
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') continue;
    cur = await cur.getDirectoryHandle(seg, { create: false });
  }
  return cur;
}

async function readJsonMeta(filename, fallback, strict = false) {
  try {
    const root = await getRoot();
    const metaDir = await root.getDirectoryHandle(META_DIR, { create: true });
    const fh = await metaDir.getFileHandle(filename);
    const file = await fh.getFile();
    return JSON.parse(await file.text());
  } catch (error) {
    if (strict && error.name !== 'NotFoundError') throw error;
    return fallback;
  }
}

async function writeJsonMeta(filename, data) {
  const root = await getRoot();
  const metaDir = await root.getDirectoryHandle(META_DIR, { create: true });
  const fh = await metaDir.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  await writable.write(JSON.stringify(data, null, 2));
  await writable.close();
}

export async function getInstalledAppsMap() {
  return readJsonMeta(INSTALLED_META_FILE, {});
}

export async function getReleaseCacheMap() {
  return readJsonMeta(RELEASE_CACHE_FILE, {});
}

export async function getCapabilitiesMap() {
  return readJsonMeta(CAPABILITIES_META_FILE, {});
}

export async function saveAppCapabilities(appId, entry) {
  const map = await getCapabilitiesMap();
  map[appId] = entry;
  await writeJsonMeta(CAPABILITIES_META_FILE, map);
  return map;
}

export async function deleteAppCapabilities(appId) {
  const map = await getCapabilitiesMap();
  if (appId in map) {
    delete map[appId];
    await writeJsonMeta(CAPABILITIES_META_FILE, map);
  }
  return map;
}

export async function fetchLatestReleaseMeta(repo, { forceRefresh = false, signal } = {}) {
  const cache = await getReleaseCacheMap();
  const existing = cache[repo];
  const ONE_HOUR = 60 * 60 * 1000;
  if (!forceRefresh && existing && Date.now() - existing.checkedAt < ONE_HOUR) {
    return existing;
  }

  const resp = await fetch(`/api/release-latest?repo=${encodeURIComponent(repo)}${forceRefresh ? '&refresh=1' : ''}`, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(json.error || `HTTP ${resp.status}`);
  }
  const entry = { ...json, checkedAt: Date.now() };
  cache[repo] = entry;
  await writeJsonMeta(RELEASE_CACHE_FILE, cache);
  return entry;
}

const MAX_DOWNLOAD = 300 * 1024 * 1024; // same limit as the proxy

async function fetchStreamWithProgress(proxyTargetUrl, onProgress, signal) {
  const resp = await fetch(`/api/proxy?url=${encodeURIComponent(proxyTargetUrl)}`, { signal });
  if (!resp.ok) {
    let errText = `HTTP ${resp.status}`;
    try {
      const errJson = await resp.json();
      if (errJson?.error) errText = errJson.error;
    } catch {
      // ignore non-json error
    }
    throw new Error(`Download fehlgeschlagen: ${errText}`);
  }

  const totalBytes = Number(resp.headers.get('content-length') || 0);
  if (!resp.body) {
    const ab = await resp.arrayBuffer();
    onProgress?.(ab.byteLength, ab.byteLength);
    return ab;
  }

  const reader = resp.body.getReader();
  const chunks = [];
  const buffer =
    Number.isSafeInteger(totalBytes) && totalBytes > 0 && totalBytes <= MAX_DOWNLOAD
      ? new Uint8Array(totalBytes)
      : null;
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (loaded + value.byteLength > (buffer ? buffer.length : MAX_DOWNLOAD)) {
      await reader.cancel().catch(() => {});
      throw new Error('Der Download ist größer als erlaubt.');
    }
    if (buffer) buffer.set(value, loaded);
    else chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, totalBytes);
  }

  if (buffer && buffer.length !== loaded) throw new Error('Download unvollständig.');
  if (buffer) return buffer.buffer;
  const combined = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined.buffer;
}

function serializeApps(work) {
  return navigator.locks?.request ? navigator.locks.request('craft-app-install', work) : work();
}

// The signal stops the download. From the checksum on, the installation runs to its end.
export function installAppFromGitHub(app, releaseInfo, onStage, signal) {
  return serializeApps(() => installPackage(app, releaseInfo, onStage, signal));
}

async function installPackage(app, releaseInfo, onStage, signal) {
  signal?.throwIfAborted();
  if (!releaseInfo?.webAssetUrl || !releaseInfo?.webAssetName) {
    throw new Error(`${app.name} bietet aktuell kein offizielles Web-WASM-Paket auf GitHub.`);
  }

  onStage?.({ stage: 'sha', message: 'Lade SHA256SUMS.txt von GitHub…', progress: 0.05 });

  let expectedSha = null;
  if (releaseInfo.webAssetDigest && releaseInfo.webAssetDigest.startsWith('sha256:')) {
    expectedSha = releaseInfo.webAssetDigest.slice('sha256:'.length).toLowerCase();
  }
  if (!expectedSha && releaseInfo.sha256SumsUrl) {
    try {
      const shaBuf = await fetchStreamWithProgress(releaseInfo.sha256SumsUrl, null, signal);
      const shaText = decoder.decode(shaBuf);
      expectedSha = parseSha256Sums(shaText, releaseInfo.webAssetName);
    } catch {
      signal?.throwIfAborted();
      // A missing checksum must stop installation below.
    }
  }

  if (!/^[a-f0-9]{64}$/.test(expectedSha || '')) {
    throw new Error('Keine gültige SHA-256-Prüfsumme verfügbar. Installation gestoppt.');
  }

  const capacity = async (bytes) => {
    const est = await craftStore('estimate');
    onStage?.({ stage: 'space', est, bytes });
    checkSpace(est, bytes);
    if (bytes) await testCraftSpace(bytes);
  };
  const known = packageSize(app.id, releaseInfo.tag, expectedSha);
  await capacity(known);
  onStage?.({
    stage: 'download',
    message: `Lade ${releaseInfo.webAssetName} von GitHub…`,
    progress: 0.1,
    loaded: 0,
    total: releaseInfo.webAssetSize || 0,
  });

  const zipBuffer = await fetchStreamWithProgress(releaseInfo.webAssetUrl, (loaded, total) => {
    const denom = total || releaseInfo.webAssetSize || 40 * 1024 * 1024;
    const ratio = Math.min(0.65, 0.1 + 0.55 * (loaded / denom));
    onStage?.({
      stage: 'download',
      message: `Lade ${releaseInfo.webAssetName}…`,
      progress: ratio,
      loaded,
      total: denom,
    });
  }, signal);

  signal?.throwIfAborted();
  onStage?.({ stage: 'verify', message: 'Prüfe SHA-256 Prüfsumme im Browser…', progress: 0.68 });
  const actualSha = await sha256Hex(zipBuffer);
  if (actualSha !== expectedSha) {
    throw new Error(`SHA-256 Abweichung! Erwartet ${expectedSha.slice(0, 12)}…, erhalten ${actualSha.slice(0, 12)}…`);
  }

  // Check the verified central directory before allocating the expanded files.
  const directory = parseZipCentralDirectory(zipBuffer);
  const totalBytes = directory.entries.reduce((n, entry) => n + entry.uncompSize, 0);
  if (totalBytes !== known) await capacity(totalBytes);

  // From here on the address for Craft apps takes over: it unpacks the checked package
  // and switches over only after every file has been written, see craft/host.js.
  await craftStore('install', { id: app.id, data: zipBuffer }, {
    transfer: [zipBuffer],
    progress: ({ done, total }) => onStage?.({
      stage: 'store',
      message: `Entpacke und speichere Datei ${done} von ${total} …`,
      progress: 0.72 + (0.26 * done) / total,
    }),
  });
  const record = {
    id: app.id,
    name: app.name,
    repo: app.repo,
    installedTag: releaseInfo.tag,
    assetName: releaseInfo.webAssetName,
    sourceUrl: releaseInfo.webAssetUrl,
    releaseUrl: releaseInfo.releaseUrl,
    sha256: actualSha,
    sha256Verified: Boolean(expectedSha),
    installedAt: new Date().toISOString(),
    totalBytes,
    fileCount: directory.entries.length,
    separate: true,
  };
  await writeJsonMeta(INSTALLED_META_FILE, { ...await readJsonMeta(INSTALLED_META_FILE, {}, true), [app.id]: record });
  onStage?.({ stage: 'done', message: `${app.name} ${releaseInfo.tag} lokal installiert!`, progress: 1 });
  return record;
}

// The desktop's list of apps. The files are on the address for Craft apps.
export function forgetApp(appId) {
  return serializeApps(async () => {
    const map = await readJsonMeta(INSTALLED_META_FILE, {}, true);
    delete map[appId];
    await writeJsonMeta(INSTALLED_META_FILE, map);
  });
}
export async function uninstallApp(appId) {
  await craftStore('remove', { id: appId });
  await forgetApp(appId);
}

// Up to 26.12.20.3 Craft apps were stored and run on the address of the desktop.
// Their packages go, the names are returned: these apps have to be installed again.
export function removeFormerApps() {
  return serializeApps(async () => {
    const map = await getInstalledAppsMap(), former = Object.keys(map).filter((id) => !map[id].separate);
    if (former.length) {
      const capabilities = await getCapabilitiesMap();
      for (const id of former) delete capabilities[id];
      await writeJsonMeta(CAPABILITIES_META_FILE, capabilities);
      await writeJsonMeta(INSTALLED_META_FILE, Object.fromEntries(Object.entries(map).filter(([id]) => !former.includes(id))));
    }
    await removeIfThere(await getRoot(), APPS_ROOT);
    return former.map((id) => map[id].name || id);
  });
}

// Nothing to delete is fine, everything else is a real failure.
async function removeIfThere(dir, name) {
  try {
    await dir.removeEntry(name, { recursive: true });
  } catch (error) {
    if (error.name !== 'NotFoundError') throw error;
  }
}

export async function clearAllInstalledApps() {
  await craftStore('remove', {});
  await serializeApps(() => writeJsonMeta(INSTALLED_META_FILE, {}));
}

// Every setting the desktop itself keeps in localStorage. Settings of installed
// programs and of other pages on this address stay untouched.
export const OWN_SETTINGS = [
  'klani-desktop-theme', 'desktop-language', 'desktop-wall-v1', 'desktop-clock', 'desktop-voice-engine', 'desktop-webmcp',
  'desktop-recent-v1', 'desktop-open-with', 'desktop-program-list', 'desktop-dock', 'desktop-dock-pins', 'desktop-dock-hidden', 'desktop-icons', 'desktop-backup',
  'craft-clock', 'craft-voice-engine', 'craft-recent-v1',
];

// Returns what could not be deleted, in words for the user.
export async function eraseAllLocalBrowserStorage() {
  const root = await getRoot(), left = new Set();
  const attempt = async (label, run) => { try { await run(); } catch { left.add(label); } };
  await attempt('Offline-Kopie', dropOfflineCopy);
  await attempt('Craft-Apps', () => craftStore('erase'));
  for (const [name, label] of [[APPS_ROOT, 'Craft-Apps'], [META_DIR, 'Programme'], [WORKSPACE_ROOT, 'Eigene Dateien'],
    ['desktop-wall.webp', 'Hintergrundbild'], ['desktop-extras', 'Programme'], ['craft-extras', 'Programme']])
    await attempt(label, () => removeIfThere(root, name));
  await attempt('Frühere Versionen', forgetAll);
  await attempt('Einstellungen', () => { for (const key of OWN_SETTINGS) localStorage.removeItem(key); });
  return [...left];
}

// Craft apps are stored on their own address, so their size is added here.
export async function getStorageEstimate() {
  const [est, map] = [await estimateStorage(), await getInstalledAppsMap()];
  const apps = Object.values(map).reduce((sum, app) => sum + (app.totalBytes || 0), 0);
  return est.usage === null ? est : { ...est, usage: est.usage + apps };
}
export const testCraftSpace = (bytes) => testSpace(bytes, null, (size) => craftStore('probe', size));

// ============================================================================
// Workspace OPFS + Optional Chromium File System Access API Driver
// ============================================================================

const DEMO_FILES = {
  'Dokumente/Willkommen.txt':
    'Willkommen im K-LANI Desktop!\n\n' +
    'Alle Programme auf diesem Desktop lädst du auf Wunsch direkt von den offiziellen GitHub-Releases in deinen lokalen Browser-Speicher (OPFS).\n' +
    'Der Server speichert weder deine WASMs noch deine Dokumente.\n\n' +
    'Tipps:\n' +
    '- Klicke im Dock auf eine App oder suche sie mit Strg + K. Beim ersten Start prüft der Desktop das Paket per SHA-256.\n' +
    '- Rechtsklick auf ein App-Icon: Öffnen, Update prüfen, Deinstallieren oder SHA-256-Eigenschaften ansehen.\n' +
    '- Im Explorer kannst du lokale Dateien ansehen, hochladen oder in installierten Craft-WASMs öffnen!\n',
  'Dokumente/Projekt-Idee.md':
    '# K-LANI Desktop\n\n' +
    '- **Prinzip:** Leichtgewichtige Web-Shell + lokaler OPFS-Speicher\n' +
    '- **Quellen:** Ausschließlich Original-Releases von GitHub (`latest` + `SHA256SUMS.txt`)\n' +
    '- **Nächster Ausbau:** Direktes P2P-Ordner-Senden & -Empfangen aus `peer2.download`\n',
  'Dokumente/Beispiel-Brief.rtf':
    '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs24 ' +
    '\\b K-LANI WASM Desktop - Beispiel-Dokument\\b0\\par\\par ' +
    'Dieses RTF-Dokument liegt lokal im Browser-OPFS und laesst sich direkt in WordCraft (WASM) oeffnen, bearbeiten und wieder zurueckspeichern.\\par}',
  'Tabellen/Haushaltsplan.csv':
    'Kategorie,Posten,Monatlich_EUR,Notiz\n' +
    'Infrastruktur,VPS Mini-Relay,4.50,Nur zustandsloser CORS-Stream\n' +
    'Speicher,Browser OPFS,0.00,Lokal im Browser des Nutzers\n' +
    'Software,WordCraft & GridCraft,0.00,MIT / Apache-2.0 Rust WASM\n' +
    'Transfer,Peer2Download,0.00,WebRTC P2P geplant\n',
  'Bilder/Beispiel-Grafik.svg':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="#0078d4"/><stop offset="100%" stop-color="#00b7c3"/>' +
    '</linearGradient></defs>' +
    '<rect width="360" height="200" rx="18" fill="url(#g)"/>' +
    '<circle cx="95" cy="100" r="44" fill="#ffffff" fill-opacity="0.22"/>' +
    '<rect x="160" y="64" width="150" height="72" rx="12" fill="#ffffff" fill-opacity="0.9"/>' +
    '<text x="235" y="106" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="#0f172a">WASM Demo</text>' +
    '</svg>',
  'Notizen/Schnellnotiz.txt':
    'Mein erster Arbeitsbereich\n- GridCraft & WordCraft testen\n- SVG in VectorCraft öffnen\n- Mit Strg + K weitere Apps finden\n',
};

async function writeExamples(wsDir, onlyMissing) {
  let added = 0;
  for (const [relPath, content] of Object.entries(DEMO_FILES)) {
    const parts = relPath.split('/'), name = parts.pop();
    const parent = await ensureDirPath(wsDir, parts);
    if (onlyMissing) {
      const there = await parent.getFileHandle(name).then(() => true, (e) => {
        if (e.name === 'NotFoundError') return false;
        if (e.name === 'TypeMismatchError') return true; // a folder of the user
        throw e;
      });
      if (there) continue;
    }
    const writable = await (await parent.getFileHandle(name, { create: true })).createWritable();
    await writable.write(encoder.encode(content));
    await writable.close();
    added++;
  }
  return added;
}

// First start: an empty workspace gets the examples.
export async function ensureDemoWorkspace() {
  const wsDir = await getWorkspaceRootHandle();
  for await (const _ of wsDir.values()) return;
  await writeExamples(wsDir, false);
}
// Adds examples that are missing and returns their number. Existing files stay.
export const addMissingExamples = async () => writeExamples(await getWorkspaceRootHandle(), true);
// Deletes every file and note of the browser workspace, with earlier versions.
export async function deleteAllOwnFiles() {
  const root = await getRoot();
  await root.removeEntry(WORKSPACE_ROOT, { recursive: true }).catch((e) => { if (e.name !== 'NotFoundError') throw e; });
  await getWorkspaceRootHandle();
  await forgetPlace('opfs');
}

export async function listDirectory(baseRootHandle, pathSegments = []) {
  const targetDir = pathSegments.length ? await getDirPathIfExists(baseRootHandle, pathSegments) : baseRootHandle;

  const items = [];
  for await (const [name, handle] of targetDir.entries()) {
    if (handle.kind === 'directory') {
      items.push({ name, kind: 'directory', size: 0, lastModified: 0 });
    } else {
      const file = await handle.getFile();
      items.push({
        name,
        kind: 'file',
        size: file.size,
        lastModified: file.lastModified || 0,
      });
    }
  }
  return items;
}

export async function getWorkspaceRootHandle() {
  const root = await getRoot();
  return root.getDirectoryHandle(WORKSPACE_ROOT, { create: true });
}

export async function readFileBytes(baseRootHandle, pathSegments, filename) {
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  const fh = await dir.getFileHandle(filename);
  const file = await fh.getFile();
  return file.arrayBuffer();
}

// "always" keeps the replaced content as a version even if it is only moments old.
export async function writeFileBytes(baseRootHandle, pathSegments, filename, bytes, { always = false } = {}) {
  const cleanName = filename.replace(/[\\/]/g, '_').slice(0, 255) || 'unbenannt.bin';
  await beforeWrite(baseRootHandle, pathSegments, cleanName, bytes, { always });
  const dir = await ensureDirPath(baseRootHandle, pathSegments);
  const fh = await dir.getFileHandle(cleanName, { create: true });
  const writable = await fh.createWritable();
  await writable.write(bytes);
  await writable.close();
  return cleanName;
}

// A place where programs may add files: free() reserves an unused name, so
// nothing that already exists is replaced.
export function newFilesIn(baseRootHandle, pathSegments, check = () => {}) {
  const reserved = new Set();
  return {
    async free(name) {
      check();
      const taken = new Set(reserved);
      const items = await listDirectory(baseRootHandle, pathSegments).catch((error) => {
        if (error.name === 'NotFoundError') return [];
        throw error;
      });
      for (const item of items) taken.add(item.name.toLowerCase());
      const dot = name.lastIndexOf('.');
      const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
      let result = name;
      for (let i = 2; taken.has(result.toLowerCase()) || reserved.has(result.toLowerCase()); i++) result = `${stem} (${i})${ext}`;
      reserved.add(result.toLowerCase());
      return result;
    },
    async write(path, bytes) {
      check();
      await writeFileBytes(baseRootHandle, [...pathSegments, ...path.slice(0, -1)], path.at(-1), bytes);
    },
  };
}

// Files below the selected entries, with paths relative to the current folder.
export async function readSelection(baseRootHandle, pathSegments, items, maxBytes) {
  const files = [];
  let total = 0;
  async function visit(path, item) {
    const inner = [...path, item.name];
    if (item.kind === 'directory') {
      for (const child of await listDirectory(baseRootHandle, [...pathSegments, ...inner])) await visit(inner, child);
      return;
    }
    total += item.size;
    if (total > maxBytes) throw new Error('Auswahl zu groß (höchstens ' + Math.floor(maxBytes / 1048576) + ' MiB).');
    if (files.length >= 5000) throw new Error('Höchstens 5000 Dateien auf einmal.');
    files.push({ name: item.name, path: inner.join('/'), bytes: await readFileBytes(baseRootHandle, [...pathSegments, ...path], item.name) });
  }
  for (const item of items) await visit([], item);
  return files;
}

export async function createFolder(baseRootHandle, pathSegments, folderName) {
  const cleanName = folderName.replace(/[\\/]/g, '_').trim();
  if (!cleanName) throw new Error('Ordnername darf nicht leer sein.');
  const dir = await ensureDirPath(baseRootHandle, pathSegments);
  await dir.getDirectoryHandle(cleanName, { create: true });
  return cleanName;
}

export async function deleteEntry(baseRootHandle, pathSegments, name) {
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  await dir.removeEntry(name, { recursive: true });
  await forget(baseRootHandle, pathSegments, name);
}

// Brings an earlier version back. The present state becomes a version first; if
// that fails, nothing is replaced.
export async function restoreVersion(baseRootHandle, pathSegments, name, version) {
  const bytes = await readVersion(version);
  await keepNow(baseRootHandle, pathSegments, name).catch((error) => { if (error.name !== 'NotFoundError') throw error; });
  await writeFileBytes(baseRootHandle, pathSegments, name, bytes);
}

export async function renameFileEntry(baseRootHandle, pathSegments, oldName, newName) {
  const cleanNew = newName.replace(/[\\/]/g, '_').trim();
  if (!cleanNew || cleanNew === oldName) return oldName;
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  const oldFh = await dir.getFileHandle(oldName);
  const file = await oldFh.getFile();
  const buf = await file.arrayBuffer();
  const write = async (name) => {
    const writable = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await writable.write(buf);
    await writable.close();
  };
  // On Windows and macOS "a.txt" and "A.txt" are the same file. Removing the old
  // name would remove the new one too, so a copy is kept until the end.
  const plain = (name) => name.normalize().toLowerCase();
  if (plain(cleanNew) === plain(oldName)) {
    const copy = `umbenennen-${crypto.randomUUID().slice(0, 8)}-${cleanNew.slice(-200)}`;
    try {
      await write(copy);
      await dir.removeEntry(oldName);
    } catch (error) {
      await dir.removeEntry(copy).catch(() => {});
      throw error;
    }
    try {
      await write(cleanNew);
    } catch {
      throw new Error(`Umbenennen abgebrochen. Der Inhalt liegt in „${copy}“.`);
    }
    await dir.removeEntry(copy);
    await afterRename(baseRootHandle, pathSegments, oldName, cleanNew);
    return cleanNew;
  }
  await beforeWrite(baseRootHandle, pathSegments, cleanNew, buf, { always: true });
  await write(cleanNew);
  await dir.removeEntry(oldName);
  await afterRename(baseRootHandle, pathSegments, oldName, cleanNew);
  return cleanNew;
}

// Program snapshots are private to the browser profile. Never auto-run them.
export async function savedPrograms(){
  const rows=await readJsonMeta('programs.json',[],true);
  if(!Array.isArray(rows))throw Error('Programmliste nicht lesbar.');
  return rows;
}
export async function changeProgram(name,source,previous){
  return serializeApps(async()=>{
    const rows=await savedPrograms();
    const old=rows.find(p=>p.name===name);
    if(old?.revision!==previous)throw Error('Programm wurde inzwischen geändert. Bitte neu laden.');
    const next=rows.filter(p=>p.name!==name);
    if(source!==null)next.unshift({name,source,revision:crypto.randomUUID()});
    await writeJsonMeta('programs.json',next);
    return next;
  });
}
