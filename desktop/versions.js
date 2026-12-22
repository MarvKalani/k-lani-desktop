// Earlier versions of documents, kept in the browser and only where the user
// switched them on. Contents are stored once each under their checksum in
// versions/data, versions/index.json says which file had which content when.
import { sha256Hex } from './zip.js';

const FOLDER = 'versions';
export const LIMITS = {
  total: 300 * 1024 * 1024, // all versions together
  file: 75 * 1024 * 1024, // one version
  count: 50, // per file, versions with a note come on top
};
const REST = 60_000; // untouched for this long: a state worth keeping
const STEP = 5 * 60_000; // during steady autosaving one version in this time

// workspace.js names the connected folder here, so this module needs no window.
let connected = () => null;
export const setConnected = (find) => { connected = find; };

const problems = new Map(); // key -> why the last version could not be kept
const NONE = { files: {}, folders: {} };
const missing = (error) => { if (error.name !== 'NotFoundError') throw error; return null; };

let queue = Promise.resolve();
function exclusive(run) {
  if (globalThis.navigator?.locks) return navigator.locks.request('desktop-versions', run);
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}
const storage = () => navigator.storage.getDirectory();
const folder = async (create = false) => (await storage()).getDirectoryHandle(FOLDER, { create }).catch(create ? undefined : missing);

// An unreadable list stops everything here instead of being replaced by an empty one.
async function load() {
  const handle = await (await folder())?.getFileHandle('index.json').catch(missing);
  if (!handle) return structuredClone(NONE);
  const index = JSON.parse(await (await handle.getFile()).text());
  if (!index?.files || !index.folders) throw new Error('Die Liste der Versionen ist nicht lesbar.');
  return index;
}
async function write(dir, name, data) {
  const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await stream.write(data);
  await stream.close();
}
async function save(index) {
  await write(await folder(true), 'index.json', JSON.stringify(index));
  await sweep(index);
}
// Removes contents that no version uses any more.
async function sweep(index) {
  const data = await (await folder(true)).getDirectoryHandle('data', { create: true });
  const used = new Set(Object.values(index.files).flatMap((file) => file.list.map((version) => version.hash)));
  const names = [];
  for await (const name of data.keys()) if (!used.has(name)) names.push(name);
  for (const name of names) await data.removeEntry(name);
}

// "opfs/Dokumente/Brief.txt", with the id of the connected folder in its place.
async function keyOf(root, path, name) {
  let place = connected(root);
  if (!place) {
    const own = await (await storage()).getDirectoryHandle('workspace').catch(missing);
    if (!own || !await root.isSameEntry(own)) return null;
    place = 'opfs';
  }
  return [place, ...path, name].join('/');
}
const parents = (key) => key.split('/').slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join('/'));
const folderOn = (index, key) => parents(key).some((parent) => index.folders[parent]);
const isOn = (index, key) => index.files[key]?.on ?? folderOn(index, key);
const entryOf = (index, key) => (index.files[key] ||= { list: [] });
const tidy = (index, key) => { const file = index.files[key]; if (file && file.on === undefined && !file.list.length) delete index.files[key]; };

export function usedBytes(index) {
  const sizes = new Map();
  for (const { list } of Object.values(index.files)) for (const { hash, size } of list) sizes.set(hash, size);
  return [...sizes.values()].reduce((sum, size) => sum + size, 0);
}
// Drops the oldest versions without a note until the limits hold. "fresh" stays.
export function prune(index, fresh, limits = LIMITS) {
  for (const file of Object.values(index.files)) {
    let plain = 0;
    file.list = file.list.filter((version) => version.note || version.id === fresh || ++plain < limits.count);
  }
  const old = Object.values(index.files).flatMap((file) => file.list.map((version) => ({ file, version })))
    .filter(({ version }) => !version.note && version.id !== fresh).sort((a, b) => a.version.at - b.version.at);
  while (usedBytes(index) > limits.total) {
    const next = old.shift();
    if (!next) throw new Error('Der Platz für Versionen ist voll. Lösche Versionen, die du nicht mehr brauchst.');
    next.file.list = next.file.list.filter((version) => version !== next.version);
  }
}

// Is the state on disk worth a version? Autosaving must not produce hundreds.
export function worthKeeping({ lastModified, size }, newSize, newest, now = Date.now()) {
  return now - lastModified >= REST || !newest || now - newest.at >= STEP || newSize < size / 2;
}

async function fileOf(root, path, name) {
  let dir = root;
  for (const part of path) dir = await dir.getDirectoryHandle(part);
  return (await dir.getFileHandle(name)).getFile();
}
// Needs the lock. Returns false if the newest version has this content already.
async function keep(index, key, file, note = '') {
  if (file.size > LIMITS.file) throw new Error('Die Datei ist zu groß für Versionen.');
  const bytes = await file.arrayBuffer(), hash = await sha256Hex(bytes), { list } = entryOf(index, key);
  if (list[0]?.hash === hash) {
    if (!note) return false;
    list[0].note = note;
    await save(index);
    return true;
  }
  const { quota = 0, usage = 0 } = await navigator.storage.estimate?.() || {};
  if (quota && quota - usage < file.size * 2 + 10 * 1024 * 1024) throw new Error('Nicht genug Speicherplatz.');
  const version = { id: crypto.randomUUID(), hash, size: file.size, time: file.lastModified, at: Date.now(), ...(note && { note }) };
  list.unshift(version);
  prune(index, version.id);
  const data = await (await folder(true)).getDirectoryHandle('data', { create: true });
  const there = await data.getFileHandle(hash).then((handle) => handle.getFile(), missing);
  if (there?.size !== file.size) await write(data, hash, bytes);
  await save(index);
  return true;
}

// Called before a file is replaced. A problem here never stops the saving.
export async function beforeWrite(root, path, name, bytes, { always = false } = {}) {
  let key;
  try {
    if (!await folder()) return;
    key = await keyOf(root, path, name);
    if (!key) return;
    await exclusive(async () => {
      const index = await load();
      if (!isOn(index, key)) return;
      const file = await fileOf(root, path, name).catch(missing);
      if (!file?.size || !always && !worthKeeping(file, bytes.byteLength ?? bytes.length, index.files[key]?.list[0])) return;
      const fresh = new Uint8Array(await file.arrayBuffer()), next = new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
      if (fresh.length === next.length && fresh.every((byte, i) => byte === next[i])) return;
      await keep(index, key, file);
      problems.delete(key);
    });
  } catch (error) {
    if (key) problems.set(key, error.message);
  }
}

// The versions of a renamed file follow it. Those of a replaced file stay as well.
export async function afterRename(root, path, from, to) {
  try {
    if (!await folder()) return;
    const [old, next] = [await keyOf(root, path, from), await keyOf(root, path, to)];
    if (!old) return;
    await exclusive(async () => {
      const index = await load(), file = index.files[old];
      if (!file) return;
      const target = entryOf(index, next);
      target.list = [...file.list, ...target.list].sort((a, b) => b.at - a.at);
      if (file.on !== undefined) target.on = file.on;
      delete index.files[old];
      await save(index);
    });
  } catch (error) { console.warn('Versionen nicht umbenannt', error); }
}

async function drop(match) {
  if (!await folder()) return;
  await exclusive(async () => {
    const index = await load();
    let found = false;
    for (const part of [index.files, index.folders]) for (const key of Object.keys(part)) if (match(key)) { delete part[key]; found = true; }
    if (found) await save(index);
  });
}
// Deleted files and folders take their versions along.
export async function forget(root, path, name) {
  if (!await folder()) return;
  const key = await keyOf(root, path, name);
  if (key) await drop((other) => other === key || other.startsWith(key + '/'));
}
export const forgetPlace = (place) => drop((key) => key === place || key.startsWith(place + '/'));
export const forgetAll = () => exclusive(async () => {
  await (await storage()).removeEntry(FOLDER, { recursive: true }).catch(missing);
  problems.clear();
});
export async function hasPlace(place) {
  const index = await load();
  return [...Object.keys(index.files), ...Object.keys(index.folders)].some((key) => key === place || key.startsWith(place + '/'));
}
// Number of versions of an entry; for a folder of everything inside.
export async function countVersions(root, path, name) {
  if (!await folder()) return 0;
  const key = await keyOf(root, path, name), index = await load();
  return Object.entries(index.files).filter(([other]) => key && (other === key || other.startsWith(key + '/'))).reduce((sum, [, file]) => sum + file.list.length, 0);
}
export async function versionSpace() {
  const index = await load();
  return { count: Object.values(index.files).reduce((sum, file) => sum + file.list.length, 0), used: usedBytes(index), limit: LIMITS.total };
}

export async function versionsOf(root, path, name) {
  const key = await keyOf(root, path, name);
  if (!key) throw new Error('Für diesen Ort gibt es keine Versionen.');
  const index = await load(), file = index.files[key];
  return { on: isOn(index, key), folder: folderOn(index, key), list: file?.list || [], used: usedBytes(index), limit: LIMITS.total, problem: problems.get(key) || '' };
}
// Is the switch of the folder itself or of one above it on?
export async function folderState(root, path, name) {
  const key = await keyOf(root, path, name), index = await load();
  return { possible: !!key, on: !!key && !!index.folders[key], above: !!key && folderOn(index, key) };
}
const change = (root, path, name, run) => exclusive(async () => {
  const key = await keyOf(root, path, name);
  if (!key) throw new Error('Für diesen Ort gibt es keine Versionen.');
  const index = await load();
  if (await run(index, key) === false) return false;
  tidy(index, key);
  await save(index);
  return true;
});
export const switchFile = (root, path, name, on) => change(root, path, name, (index, key) => {
  const file = entryOf(index, key);
  if (on === folderOn(index, key)) delete file.on; else file.on = on;
});
export const switchFolder = (root, path, name, on) => change(root, path, name, (index, key) => {
  if (on) index.folders[key] = true; else delete index.folders[key];
});
export const setNote = (root, path, name, id, note) => change(root, path, name, (index, key) => {
  const version = index.files[key]?.list.find((one) => one.id === id);
  if (!version) return false;
  if (note) version.note = note.slice(0, 200); else delete version.note;
});
export const removeVersion = (root, path, name, id) => change(root, path, name, (index, key) => {
  const file = entryOf(index, key);
  file.list = file.list.filter((version) => !id || version.id !== id);
  if (!id) file.list = [];
});
// Keeps the present state now. Unlike beforeWrite it says why that failed.
export async function keepNow(root, path, name, note = '') {
  const key = await keyOf(root, path, name);
  if (!key) throw new Error('Für diesen Ort gibt es keine Versionen.');
  const file = await fileOf(root, path, name);
  const kept = await exclusive(async () => keep(await load(), key, file, note.slice(0, 200)));
  problems.delete(key);
  return kept;
}
export async function readVersion(version) {
  const data = await (await folder())?.getDirectoryHandle('data');
  const bytes = await (await (await data.getFileHandle(version.hash)).getFile()).arrayBuffer();
  if (await sha256Hex(bytes) !== version.hash) throw new Error('Diese Version ist beschädigt.');
  return bytes;
}

// For the backup: everything about the files of one place, keys without its name.
export async function exportVersions(place) {
  const index = await load(), own = (part) => Object.entries(part).filter(([key]) => key.startsWith(place + '/')).map(([key, value]) => [key.slice(place.length + 1), value]);
  return { files: Object.fromEntries(own(index.files)), folders: own(index.folders).map(([key]) => key) };
}
// Adds versions from a backup to those at hand. "files" is a list of [key, file],
// read(hash) returns a content. Returns how many versions were added.
export const importVersions = (place, files, folders, read) => exclusive(async () => {
  const index = await load(), data = await (await folder(true)).getDirectoryHandle('data', { create: true });
  let added = 0;
  for (const key of folders) index.folders[place + '/' + key] = true;
  for (const [key, { on, list }] of files) {
    const file = entryOf(index, place + '/' + key);
    if (on !== undefined && file.on === undefined) file.on = on;
    for (const version of list) {
      if (file.list.some((one) => one.hash === version.hash && one.time === version.time)) continue;
      if (!await data.getFileHandle(version.hash).catch(missing)) {
        const bytes = await read(version.hash);
        if (await sha256Hex(bytes) !== version.hash) throw new Error('Diese Version ist beschädigt.');
        await write(data, version.hash, bytes);
      }
      file.list.push({ ...version, id: crypto.randomUUID() });
      added++;
    }
    file.list.sort((a, b) => b.at - a.at);
    tidy(index, place + '/' + key);
  }
  prune(index);
  await save(index);
  return added;
});

// Text of a file, or null for everything that is not plain text.
export function textOf(bytes) {
  if (bytes.byteLength > 1024 * 1024) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return text.includes('\0') ? null : text;
  } catch { return null; }
}
// Line by line: [' ' same | '-' only before | '+' only after, text].
export function diffLines(before, after) {
  const a = before.split(/\r?\n/), b = after.split(/\r?\n/);
  let start = 0, end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const x = a.slice(start, a.length - end), y = b.slice(start, b.length - end), rows = a.slice(0, start).map((line) => [' ', line]);
  const width = y.length + 1;
  // Very large changes are shown as one block instead of being compared.
  if (x.length * y.length > 4_000_000) rows.push(...x.map((line) => ['-', line]), ...y.map((line) => ['+', line]));
  else {
    const common = new Uint32Array((x.length + 1) * width);
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--)
      common[i * width + j] = x[i] === y[j] ? common[(i + 1) * width + j + 1] + 1 : Math.max(common[(i + 1) * width + j], common[i * width + j + 1]);
    let i = 0, j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { rows.push([' ', x[i++]]); j++; }
      else if (i < x.length && (j === y.length || common[(i + 1) * width + j] >= common[i * width + j + 1])) rows.push(['-', x[i++]]);
      else rows.push(['+', y[j++]]);
    }
  }
  return rows.concat(a.slice(a.length - end).map((line) => [' ', line]));
}
