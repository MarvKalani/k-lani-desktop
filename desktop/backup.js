// The complete backup: one ordinary ZIP with the files of the browser, their
// earlier versions, own programs and settings. Restoring never replaces a file.
import { VERSION } from './version.js';
import { createZip, openZip } from './zip.js';
import { exportVersions, importVersions, readVersion } from './versions.js';
import { changeProgram, createFolder, getWorkspaceRootHandle, listDirectory, savedPrograms, writeFileBytes } from './opfs.js';

const FILES = 'Dateien/', VERSIONS = 'Versionen/', ABOUT = 'sicherung.json', SETTINGS = 'Einstellungen/einstellungen.json', WALL = 'Einstellungen/hintergrund.webp';
const WALL_FILE = 'desktop-wall.webp';
// Appearance and habits only. What gives access to something (AI agents, online
// speech recognition) and the list of blocked programs never come from a file.
const KEYS = ['klani-desktop-theme', 'desktop-language', 'desktop-wall-v1', 'desktop-clock', 'desktop-open-with', 'desktop-dock-pins', 'desktop-dock-hidden', 'desktop-icons'];
const encode = (value) => new TextEncoder().encode(JSON.stringify(value, null, 1));
const parse = (bytes) => JSON.parse(new TextDecoder().decode(bytes));
const missing = (error) => { if (error.name !== 'NotFoundError') throw error; return null; };

async function handleAt(root, path) {
  let dir = root;
  for (const part of path) dir = await dir.getDirectoryHandle(part);
  return dir;
}
async function readFile(dir, name) {
  // A program may be saving at this very moment, then the second try helps.
  for (let again = true; ; again = false) {
    try {
      const file = await (await dir.getFileHandle(name)).getFile();
      return { bytes: new Uint8Array(await file.arrayBuffer()), time: file.lastModified };
    } catch (error) {
      if (!again) throw new Error('„' + name + '“ ist nicht lesbar. Die Sicherung wurde abgebrochen.', { cause: error });
    }
  }
}

// "installed" are the names of the installed programs, as a reminder only.
export async function createBackup({ installed = [], onProgress = () => {} } = {}) {
  const root = await getWorkspaceRootHandle(), zip = createZip(), files = [], folders = [];
  async function visit(path) {
    const items = await listDirectory(root, path);
    if (path.length && !items.length) folders.push(path);
    for (const item of items) {
      if (item.kind === 'directory') await visit([...path, item.name]);
      else files.push([...path, item.name]);
    }
  }
  await visit([]);
  for (const path of folders) zip.folder(FILES + path.join('/'));
  let bytes = 0, done = 0;
  for (const path of files) {
    onProgress('files', done++, files.length);
    const file = await readFile(await handleAt(root, path.slice(0, -1)), path.at(-1));
    await zip.add(FILES + path.join('/'), file.bytes, file.time);
    bytes += file.bytes.length;
  }

  const history = await exportVersions('opfs'), stored = new Set();
  let versions = 0;
  for (const file of Object.values(history.files)) {
    const list = [];
    for (const { hash, size, time, at, note } of file.list) {
      if (!stored.has(hash)) {
        // Versions may be dropped while this runs. Then the backup goes without them.
        const content = await readVersion({ hash }).catch(() => null);
        if (!content) continue;
        await zip.add(VERSIONS + 'daten/' + hash, new Uint8Array(content), time);
        stored.add(hash);
      }
      list.push({ hash, size, time, at, ...(note && { note }) });
      versions++;
    }
    file.list = list;
  }
  if (versions || history.folders.length || Object.keys(history.files).length) await zip.add(VERSIONS + 'liste.json', encode(history));

  const programs = (await savedPrograms()).map(({ name, source }) => ({ name, source })), settings = {};
  for (const key of KEYS) { const value = localStorage.getItem(key); if (value !== null) settings[key] = value; }
  await zip.add(SETTINGS, encode({ settings, programs }));
  const wall = await (await navigator.storage.getDirectory()).getFileHandle(WALL_FILE).catch(missing);
  if (wall) await zip.add(WALL, new Uint8Array(await (await wall.getFile()).arrayBuffer()));
  await zip.add(ABOUT, encode({ format: 1, created: new Date().toISOString(), desktop: VERSION, files: files.length, bytes, versions, programs: programs.length, installed }));

  // A backup nobody can read is worse than none: read everything back once.
  const blob = zip.finish(), check = await openZip(blob);
  for (const [i, entry] of check.entries.entries()) {
    onProgress('check', i, check.entries.length);
    await check.read(entry);
  }
  return { blob, files: files.length, versions };
}

const text = (value, max) => typeof value === 'string' && value.length <= max;
const number = (value) => Number.isFinite(value) && value >= 0;
const goodPath = (path) => path.length > 0 && path.length <= 64 && path.every((part) => part && part !== '.' && part !== '..' && part.length <= 255 && !/[\\/\0]/.test(part));

// Reads what a backup contains, without changing anything yet. Everything in it
// is checked: the file may come from anywhere.
export async function openBackup(blob) {
  const zip = await openZip(blob), byName = new Map(zip.entries.map((entry) => [entry.rawName, entry]));
  const json = async (name) => { const entry = byName.get(name); if (!entry) return null; try { return parse(await zip.read(entry)); } catch { throw new Error('„' + name + '“ ist in der ZIP-Datei beschädigt.'); } };
  const about = await json(ABOUT);
  if (!number(about?.format)) throw new Error('Das ist keine Sicherung des K-LANI Desktops.');
  if (about.format !== 1) throw new Error('Diese Sicherung stammt aus einer neueren Version des Desktops.');
  const files = [], folders = [];
  for (const entry of zip.entries) {
    if (!entry.rawName.startsWith(FILES)) continue;
    const isFolder = entry.rawName.endsWith('/'), path = entry.rawName.slice(FILES.length, isFolder ? -1 : undefined).split('/');
    if (isFolder && path.length === 1 && !path[0]) continue;
    if (!goodPath(path)) throw new Error('Die Sicherung enthält einen ungültigen Dateinamen.');
    if (isFolder) folders.push(path); else files.push({ path, entry });
  }
  const list = await json(VERSIONS + 'liste.json'), versions = { files: [], folders: [], count: 0 };
  for (const [key, file] of Object.entries(list?.files || {})) {
    if (!goodPath(key.split('/')) || !Array.isArray(file?.list)) continue;
    const good = file.list.filter((one) => /^[0-9a-f]{64}$/.test(one?.hash) && byName.has(VERSIONS + 'daten/' + one.hash) && number(one.size) && number(one.time) && number(one.at))
      .map(({ hash, time, at, note }) => ({ hash, size: byName.get(VERSIONS + 'daten/' + hash).uncompSize, time, at, ...(note && text(note, 200) && { note }) }));
    versions.files.push([key, { list: good, ...(typeof file.on === 'boolean' && { on: file.on }) }]);
    versions.count += good.length;
  }
  if (Array.isArray(list?.folders)) versions.folders = list.folders.filter((key) => text(key, 5000) && goodPath(key.split('/')));
  const more = await json(SETTINGS) || {};
  const settings = Object.fromEntries(KEYS.filter((key) => text(more.settings?.[key], 2_000_000)).map((key) => [key, more.settings[key]]));
  const programs = (Array.isArray(more.programs) ? more.programs : []).filter((one) => text(one?.name, 48) && /^[\p{L}\p{N}][\p{L}\p{N} ._()-]{0,47}$/u.test(one.name) && text(one.source, 150_000) && one.source.trim())
    .map(({ name, source }) => ({ name, source }));
  return {
    created: Date.parse(about.created) || 0, files, folders, versions, settings, programs,
    installed: (Array.isArray(about.installed) ? about.installed : []).filter((name) => text(name, 80)).slice(0, 100),
    bytes: files.reduce((sum, { entry }) => sum + entry.uncompSize, 0),
    wall: byName.get(WALL) || null,
    read: zip.read,
    readVersion: (hash) => zip.read(byName.get(VERSIONS + 'daten/' + hash)),
  };
}

const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);
// A name nobody uses yet: "Brief (Sicherung).txt", "Brief (Sicherung 2).txt" …
function freeName(name, taken) {
  const dot = name.lastIndexOf('.'), [stem, end] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  for (let i = 1; ; i++) {
    const mark = i === 1 ? ' (Sicherung)' : ' (Sicherung ' + i + ')', next = stem.slice(0, 255 - mark.length - end.length) + mark + end;
    if (!taken(next)) return next;
  }
}

// "parts" says what to restore: files, versions, programs, settings. A file with
// the same name but another content stays; the one from the backup is put next to it.
export async function restoreBackup(backup, parts, onProgress = () => {}) {
  const result = { added: 0, same: 0, copies: 0, failed: [], versions: 0, versionProblem: '', programs: 0, settings: false };
  const root = await getWorkspaceRootHandle();
  if (parts.files) {
    const need = backup.bytes + (parts.versions ? backup.versions.files.reduce((sum, [, file]) => sum + file.list.reduce((all, one) => all + one.size, 0), 0) : 0);
    const { quota = 0, usage = 0 } = await navigator.storage.estimate?.() || {};
    if (quota && quota - usage < need) throw new Error('Nicht genug Speicherplatz.');
    for (const path of backup.folders) await createFolder(root, path.slice(0, -1), path.at(-1)).catch(() => result.failed.push(path.join('/')));
    const moved = new Map(); // path in the backup -> path here
    for (const [i, { path, entry }] of backup.files.entries()) {
      onProgress('restore', i, backup.files.length);
      const name = path.join('/'), dir = path.slice(0, -1);
      try {
        const bytes = await backup.read(entry), here = await listDirectory(root, dir).catch((error) => missing(error) || []);
        const present = here.find((item) => item.name === path.at(-1));
        let target = path.at(-1);
        if (present?.kind === 'file' && same(new Uint8Array(await (await (await (await handleAt(root, dir)).getFileHandle(target)).getFile()).arrayBuffer()), bytes)) result.same++;
        else {
          // Windows and macOS do not tell "a.txt" from "A.txt", so neither does this.
          const taken = (other) => here.some((item) => item.name.toLowerCase() === other.toLowerCase());
          if (taken(target)) { target = freeName(target, taken); result.copies++; } else result.added++;
          await writeFileBytes(root, dir, target, bytes);
        }
        moved.set(name, [...dir, target].join('/'));
      } catch (error) {
        if (error.name === 'QuotaExceededError') throw error;
        result.failed.push(name);
      }
    }
    if (parts.versions) {
      const files = backup.versions.files.filter(([key]) => moved.has(key)).map(([key, file]) => [moved.get(key), file]);
      if (files.length || backup.versions.folders.length) {
        try { result.versions = await importVersions('opfs', files, backup.versions.folders, backup.readVersion); }
        catch (error) { result.versionProblem = error.message; }
      }
    }
  }
  if (parts.programs) {
    // They are only stored. Starting one still is up to the user.
    for (const { name, source } of backup.programs) {
      const rows = await savedPrograms(), old = rows.find((row) => row.name === name);
      if (old?.source === source) continue;
      let free = name;
      for (let i = 2; rows.some((row) => row.name === free); i++) free = name.slice(0, 40) + ' (' + i + ')';
      await changeProgram(free, source);
      result.programs++;
    }
  }
  if (parts.settings) {
    for (const [key, value] of Object.entries(backup.settings)) localStorage.setItem(key, value);
    if (backup.wall && backup.wall.uncompSize <= 16 * 1024 * 1024) {
      const stream = await (await (await navigator.storage.getDirectory()).getFileHandle(WALL_FILE, { create: true })).createWritable();
      await stream.write(await backup.read(backup.wall));
      await stream.close();
    }
    result.settings = true;
  }
  return result;
}
