// The only page of this address the desktop talks to. It keeps the installed Craft
// apps and shows one of them in a frame of its own. Apps are unchanged packages, they
// reach this page, but neither the desktop nor the files there: the desktop hands over
// single documents and gets back what is to be saved.
import { extractZipEntries } from '../zip.js';
import { estimateStorage, probeSpace } from '../space.js';
import { fieldTarget } from '../field-target.js';
import { dropDocument } from './drop.js';
import { desktopOrigin } from '../origins.js';

const tell = (message, transfer = []) => parent.postMessage(message, desktopOrigin, transfer);
const VALID_ID = /^[a-z0-9-]{1,60}$/;

// --- Installed apps -------------------------------------------------------------

const APPS = 'craft-apps', META = 'craft-meta', LIST = 'installed.json';
const missing = (error) => { if (error.name !== 'NotFoundError') throw error; };

async function write(dir, name, data) {
  const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
  try {
    await stream.write(data);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
}
async function installed() {
  const root = await navigator.storage.getDirectory();
  try {
    return JSON.parse(await (await (await (await root.getDirectoryHandle(META)).getFileHandle(LIST)).getFile()).text());
  } catch (error) {
    missing(error);
    return {};
  }
}
async function publish(map) {
  const root = await navigator.storage.getDirectory();
  await write(await root.getDirectoryHandle(META, { create: true }), LIST, JSON.stringify(map));
}
async function readOpfsPath(appDir, normalizedPath) {
  const parts = normalizedPath.split('/').filter((seg) => seg && seg !== '.' && seg !== '..');
  if (parts.length === 0) parts.push('index.html');
  let dir = appDir;
  for (let i = 0; i < parts.length - 1; i++) dir = await dir.getDirectoryHandle(parts[i]);
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1]);
  return fileHandle.getFile();
}
async function readOpfsAppFile(appId, relPath) {
  if (!VALID_ID.test(appId)) throw Object.assign(new Error('Ungültige App.'), { name: 'NotFoundError' });
  const root = await navigator.storage.getDirectory();
  const appsDir = await root.getDirectoryHandle(APPS);
  const meta = await root.getDirectoryHandle(META);
  const map = JSON.parse(await (await readOpfsPath(meta, LIST)).text());
  if (!Object.hasOwn(map, appId)) throw Object.assign(new Error('Nicht installiert'), { name: 'NotFoundError' });
  const appDir = await appsDir.getDirectoryHandle(map[appId].alternate ? '_alternate_' + appId : appId);
  const normalized = (relPath || 'index.html').replace(/^\/+/, '') || 'index.html';
  try {
    return await readOpfsPath(appDir, normalized);
  } catch (err) {
    // Upstream split-part builds (e.g. PhotoCraft) put glue JS under `app/` while `snippets/` lives at app root.
    const snippetsIdx = normalized.indexOf('/snippets/');
    if (snippetsIdx >= 0) return readOpfsPath(appDir, normalized.slice(snippetsIdx + 1));
    throw err;
  }
}
const alone = (work) => (navigator.locks?.request ? navigator.locks.request('craft-apps', work) : work());

// The desktop has checked the package. It goes into the directory that is not in use;
// the new list switches over only after every file has been written and CRC-checked.
const install = ({ id, data }, progress) => alone(async () => {
  if (!VALID_ID.test(id)) throw new Error('Ungültige App.');
  const apps = await (await navigator.storage.getDirectory()).getDirectoryHandle(APPS, { create: true });
  const map = await installed(), old = map[id];
  const alternate = !!old && !old.alternate, name = (alternate ? '_alternate_' : '') + id;
  await apps.removeEntry(name, { recursive: true }).catch(missing);
  const target = await apps.getDirectoryHandle(name, { create: true });
  let hasIndex = false;
  try {
    await extractZipEntries(data, (done, total) => progress({ done, total }), async (path, bytes) => {
      const parts = path.split('/');
      if (parts.some((part) => !part || part === '.' || part === '..')) throw new Error('Ungültiger Pfad im Web-Paket.');
      let dir = target;
      for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
      await write(dir, parts.at(-1), bytes);
      if (path === 'index.html') hasIndex = true;
    });
    if (!hasIndex) throw new Error('Entpacktes Archiv enthält keine index.html.');
    await publish({ ...map, [id]: { alternate } });
  } catch (error) {
    await apps.removeEntry(name, { recursive: true }).catch(() => {});
    throw error;
  }
  if (old) await apps.removeEntry((old.alternate ? '_alternate_' : '') + id, { recursive: true }).catch(() => {});
});

// Without an id every app goes, only what they keep themselves stays.
const remove = ({ id }) => alone(async () => {
  const map = id ? await installed() : {}, root = await navigator.storage.getDirectory();
  // Forgotten first: a half deleted app must not look installed.
  delete map[id];
  await publish(map);
  if (!id) return root.removeEntry(APPS, { recursive: true }).catch(missing);
  const apps = await root.getDirectoryHandle(APPS, { create: true });
  for (const name of [id, '_alternate_' + id]) await apps.removeEntry(name, { recursive: true }).catch(missing);
});

// Everything of this address: apps, what they keep themselves, and the offline copy.
const erase = () => alone(async () => {
  const root = await navigator.storage.getDirectory();
  await publish({});
  const names = [];
  for await (const name of root.keys()) if (name !== META) names.push(name);
  for (const name of names) await root.removeEntry(name, { recursive: true });
  await root.removeEntry(META, { recursive: true });
  localStorage.clear();
  sessionStorage.clear();
  for (const { name } of (await indexedDB.databases?.()) || []) {
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = resolve;
      request.onerror = request.onblocked = () => reject(new Error('Noch in Benutzung.'));
    });
  }
  for (const name of await caches.keys()) await caches.delete(name);
});

// --- One running app ------------------------------------------------------------

const METHODS = ['commands', 'execute', 'uiInspect', 'docInspect', 'screenshot', 'request'];
let id = null, frame = null, api = null, methods = '', field = null, reported = null, target = null, fields = 0;

function look() {
  const found = frame.contentWindow?.[id];
  const names = METHODS.filter((name) => typeof found?.[name] === 'function');
  if (found === api && names.join() === methods) return;
  api = found;
  methods = names.join();
  tell({ event: 'api', methods: names });
}
// Tells the desktop whether a text field has the cursor, for dictating into it.
function lookField() {
  const active = frame.contentDocument?.activeElement;
  const label = active && fieldTarget(active)?.label;
  if (label && active === field) return;
  field = label ? active : null;
  const next = label ? { id: ++fields, label } : null;
  if (next || reported) tell({ event: 'field', field: next });
  reported = next;
}
function watchApp() {
  const child = frame.contentWindow;
  for (const type of ['pointerdown', 'pointerup', 'keyup', 'drop', 'focusin']) {
    child.addEventListener(type, () => tell({ event: type }), true);
  }
  for (const type of ['focusin', 'focusout', 'pointerup', 'keyup']) child.addEventListener(type, () => setTimeout(lookField), true);
  child.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o' && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      tell({ event: 'open-file' });
    } else if (event.code === 'Space' && event.ctrlKey && event.altKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) tell({ event: 'voice-key' });
    } else if (event.key === 'Escape') tell({ event: 'escape' });
  }, true);
}
function openApp() {
  const options = new URLSearchParams({ host: 'parent' });
  if (id === 'figcraft' || id === 'pdfcraft') options.set('control', '1');
  frame = document.createElement('iframe');
  frame.allow = "fullscreen; clipboard-read; clipboard-write; microphone 'none'; camera 'none'";
  frame.src = '/local-apps/' + id + '/index.html?' + options;
  frame.addEventListener('load', () => {
    api = null;
    methods = '';
    watchApp();
    tell({ event: 'load' });
    look();
  });
  document.body.append(frame);
  setInterval(look, 250);
  // The desktop can only give the focus to this page. Passing it on works once it is here.
  window.addEventListener('focus', () => setTimeout(() => frame.contentWindow.focus()));
}

// --- What the desktop may ask for ---------------------------------------------------

const calls = {
  estimate: () => estimateStorage(),
  probe: (bytes) => probeSpace(bytes),
  install,
  remove,
  erase,
  async app({ method, args }) {
    if (!METHODS.includes(method) || typeof api?.[method] !== 'function') throw new Error('Die App ist nicht bereit.');
    return api[method](...args);
  },
  drop: (doc) => dropDocument(frame, doc),
  focusField() {
    target = fieldTarget(frame.contentDocument.activeElement);
    frame.contentWindow.focus();
    target?.focus();
  },
  writeField(text) {
    if (!target?.valid()) throw new Error('Textfeld nicht mehr aktiv.');
    target.write(text);
  },
};
async function answer({ call, id: number, args }) {
  let reply;
  try {
    if (!Object.hasOwn(calls, call)) throw new Error('Unbekannter Aufruf.');
    reply = { id: number, result: await calls[call](args, (progress) => tell({ id: number, progress })) };
  } catch (error) {
    reply = { id: number, error: { name: String(error?.name || 'Error'), message: String(error?.message || error) } };
  }
  try {
    tell(reply);
  } catch {
    // Not every answer of an app can be copied as it is.
    tell({ ...reply, result: JSON.parse(JSON.stringify(reply.result ?? null)) });
  }
}

window.addEventListener('message', ({ source, origin, data }) => {
  if (source === parent && origin === desktopOrigin) {
    if (typeof data?.call === 'string') answer(data);
    // Messages for the app itself: its own protocol for opening and saving.
    else if (data?.app && frame) frame.contentWindow.postMessage(data.app, location.origin);
  } else if (frame && source === frame.contentWindow && origin === location.origin && typeof data?.type === 'string') {
    tell({ app: data });
  }
});

navigator.serviceWorker?.addEventListener('message', async (event) => {
  const { type, appId, relPath } = event.data || {};
  const port = event.ports?.[0];
  if (type !== 'craft-read-file' || !port) return;
  if (typeof appId !== 'string' || !VALID_ID.test(appId) || typeof relPath !== 'string') {
    port.postMessage({ ok: false, name: 'TypeError', message: 'Ungültige Anfrage.' });
    return;
  }
  try {
    const file = await readOpfsAppFile(appId, relPath);
    const bytes = await file.arrayBuffer();
    port.postMessage({ ok: true, bytes }, [bytes]);
  } catch (error) {
    port.postMessage({ ok: false, name: String(error?.name || 'Error'), message: String(error?.message || error) });
  }
});

async function start() {
  if (!('serviceWorker' in navigator)) throw new Error('Dieser Browser unterstützt keine Service Worker.');
  const register = () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reg = await register().catch(() => later(500).then(register)).catch(() => later(2000).then(register)).catch(() => later(4000).then(register));
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener('controllerchange', done);
        resolve();
      };
      const timer = setTimeout(done, 2500);
      navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
      reg.active?.postMessage({ type: 'craft-claim' });
    });
  }
  const wanted = new URLSearchParams(location.search).get('app');
  if (wanted) {
    if (!VALID_ID.test(wanted) || !(await installed())[wanted]) return tell({ event: 'missing' });
    id = wanted;
    openApp();
  }
  tell({ event: 'ready' });
}
if (parent === window) location.replace(desktopOrigin);
else start().catch((error) => tell({ event: 'failed', message: String(error?.message || error) }));
