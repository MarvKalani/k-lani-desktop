// Service worker of the address for Craft apps: serves the unpacked apps from the
// storage of this browser and keeps the few files of host.html for use without internet.
const CACHE = 'craft-host';
// host.js holds its modules, see startSource() of the desktop.
const OWN = ['/host.html', '/host.js', '/host.css', '/frame.js'];
const { protocol, hostname, port } = self.location;
const DESKTOP = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(hostname)
  ? protocol + '//' + hostname + ':' + (Number(port) - 1) : 'https://desktop.k-lani.com';
const OPFS_APPS_DIR = 'craft-apps';

const MIME_TYPES = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  wasm: 'application/wasm',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  ico: 'image/x-icon',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
};

function guessMime(filePath) {
  const clean = filePath.split('?')[0].toLowerCase();
  const idx = clean.lastIndexOf('.');
  if (idx < 0) return 'application/octet-stream';
  return MIME_TYPES[clean.slice(idx + 1)] || 'application/octet-stream';
}

async function readOpfsPath(appDir, normalizedPath) {
  const parts = normalizedPath.split('/').filter((seg) => seg && seg !== '.' && seg !== '..');
  if (parts.length === 0) parts.push('index.html');

  let dir = appDir;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i]);
  }
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1]);
  return fileHandle.getFile();
}

async function readOpfsAppFile(appId, relPath) {
  const root = await navigator.storage.getDirectory();
  const appsDir = await root.getDirectoryHandle(OPFS_APPS_DIR);
  // Updates alternate between two directories, so a failed one never displaces the
  // app in use.
  const meta = await root.getDirectoryHandle('craft-meta');
  const installed = JSON.parse(await (await readOpfsPath(meta, 'installed.json')).text());
  if (!Object.hasOwn(installed, appId)) throw new Error('Nicht installiert');
  const appDir = await appsDir.getDirectoryHandle(installed[appId].alternate ? '_alternate_' + appId : appId);
  const normalized = (relPath || 'index.html').replace(/^\/+/, '') || 'index.html';

  try {
    return await readOpfsPath(appDir, normalized);
  } catch (err) {
    // Upstream split-part builds (e.g. PhotoCraft) put glue JS under `app/` while `snippets/` lives at app root.
    const snippetsIdx = normalized.indexOf('/snippets/');
    if (snippetsIdx >= 0) {
      const rootSnippetsPath = normalized.slice(snippetsIdx + 1);
      return readOpfsPath(appDir, rootSnippetsPath);
    }
    throw err;
  }
}

let preferHostBridge = false;

function isHostClient(client) {
  if (!client?.url) return false;
  try {
    return new URL(client.url).pathname === '/host.html';
  } catch {
    return false;
  }
}

function requestFileFromClient(client, appId, relPath) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.onmessage = null;
      reject(new Error('Host-Client timeout'));
    }, 15000);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      channel.port1.onmessage = null;
      if (data?.ok && data.bytes != null && typeof data.bytes.byteLength === 'number') {
        const bytes = data.bytes;
        resolve({
          rawBytes: bytes,
          size: bytes.byteLength,
          text: () => new TextDecoder().decode(bytes),
        });
      } else {
        const err = new Error(String(data?.message || 'Nicht gefunden'));
        err.name = String(data?.name || 'Error');
        reject(err);
      }
    };
    try {
      client.postMessage({ type: 'craft-read-file', appId, relPath }, [channel.port2]);
    } catch (err) {
      clearTimeout(timer);
      channel.port1.onmessage = null;
      reject(err);
    }
  });
}

async function readViaHostClient(appId, relPath, clientId) {
  const seen = new Set();
  const candidates = [];
  const add = (client) => {
    if (!isHostClient(client) || (client.id && seen.has(client.id))) return;
    if (client.id) seen.add(client.id);
    candidates.push(client);
  };
  if (clientId && self.clients?.get) {
    add(await self.clients.get(clientId).catch(() => null));
  }
  const all = self.clients?.matchAll
    ? await self.clients.matchAll({ type: 'window', includeUncontrolled: true }).catch(() => [])
    : [];
  const matching = [];
  const others = [];
  for (const client of all) {
    if (!isHostClient(client)) continue;
    try {
      if (new URL(client.url).searchParams.get('app') === appId) matching.push(client);
      else others.push(client);
    } catch {
      others.push(client);
    }
  }
  for (const client of matching) add(client);
  for (const client of others) add(client);
  if (!candidates.length) throw new Error('Kein Host-Client erreichbar');

  let lastError;
  for (const client of candidates) {
    try {
      return await requestFileFromClient(client, appId, relPath);
    } catch (err) {
      if (err?.name === 'NotFoundError') throw err;
      lastError = err;
    }
  }
  throw lastError || new Error('Datei konnte nicht gelesen werden');
}

async function loadAppResource(appId, relPath, clientId) {
  if (!preferHostBridge) {
    try {
      return await readOpfsAppFile(appId, relPath);
    } catch (opfsErr) {
      try {
        const res = await readViaHostClient(appId, relPath, clientId);
        preferHostBridge = true;
        return res;
      } catch (bridgeErr) {
        if (bridgeErr?.name === 'NotFoundError') throw bridgeErr;
        throw opfsErr;
      }
    }
  }
  try {
    return await readViaHostClient(appId, relPath, clientId);
  } catch (bridgeErr) {
    if (bridgeErr?.name === 'NotFoundError') throw bridgeErr;
    preferHostBridge = false;
    return readOpfsAppFile(appId, relPath);
  }
}

async function appFile(url, clientId) {
  const prefix = '/local-apps/';
  const rest = url.pathname.slice(prefix.length);
  const slashIdx = rest.indexOf('/');
  const appId = decodeURIComponent(slashIdx < 0 ? rest : rest.slice(0, slashIdx));
  let relPath = slashIdx < 0 ? 'index.html' : decodeURIComponent(rest.slice(slashIdx + 1));
  if (!relPath || relPath.endsWith('/')) relPath += 'index.html';

  if (!/^[a-z0-9-]+$/i.test(appId)) {
    return new Response('Invalid app ID', { status: 400 });
  }

  try {
    const resource = await loadAppResource(appId, relPath, clientId);
    const mime = guessMime(relPath);
    const headers = new Headers({
      'Content-Type': mime,
      'Content-Length': String(resource.size),
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Permissions-Policy': 'microphone=(), camera=(), geolocation=()',
      'Cache-Control': 'no-store',
      'Origin-Agent-Cluster': '?1',
    });
    if (mime.startsWith('text/html')) {
      const html = await resource.text();
      const bootstrap = '<script src="/frame.js"></script>';
      const content = /<head(?:\s[^>]*)?>/i.test(html)
        ? html.replace(/<head(?:\s[^>]*)?>/i, (tag) => tag + bootstrap)
        : bootstrap + html;
      headers.delete('Content-Length');
      headers.set(
        'Content-Security-Policy',
        [
          "default-src 'self' blob: data:",
          "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
          "style-src 'self' 'unsafe-inline'",
          "connect-src 'self' blob: data:",
          "object-src 'none'",
          "frame-ancestors 'self' " + DESKTOP,
          "form-action 'self'",
          "base-uri 'self'",
        ].join('; '),
      );
      return new Response(content, { headers });
    }
    return new Response(Object.hasOwn(resource, 'rawBytes') ? resource.rawBytes : resource, { status: 200, headers });
  } catch (err) {
    const reason = err?.name && err.name !== 'NotFoundError' ? ` (${err.name})` : '';
    return new Response(`Datei nicht im lokalen OPFS gefunden: /${appId}/${relPath}${reason}`, {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

// Some networks cut connections at random, the next try usually gets through.
async function again(tries, run) {
  for (let n = 1; ; n++) {
    try { return await run(); } catch (error) {
      if (n >= tries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 150 * 2 ** n));
    }
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(OWN.map((path) => again(6, async () => {
        const answer = await fetch(path, { cache: 'no-store' }), bytes = await answer.arrayBuffer();
        if (answer.ok) await cache.put(path, new Response(bytes, { headers: answer.headers }));
      }))))
      .catch(() => null),
  );
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  if (event.data?.type === 'craft-claim') event.waitUntil(self.clients.claim());
});

// The server has the current files, the copy is only for being offline.
async function ownFile(path) {
  let cache = null;
  try {
    cache = await caches.open(CACHE);
  } catch {
    cache = null;
  }
  try {
    const answer = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (answer.ok) {
      await cache?.put(path, answer.clone()).catch(() => {});
      return answer;
    }
  } catch {
    // offline
  }
  try {
    const copy = await cache?.match(path);
    if (copy) return copy;
  } catch {
    // no copy
  }
  return again(3, () => fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(8000) })).catch(() => new Response(null, { status: 503 }));
}

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/local-apps/')) {
    // Apps only run in a window of the desktop, which can be locked, never on their own.
    event.respondWith(request.mode === 'navigate' && request.destination !== 'iframe'
      ? Response.redirect(DESKTOP, 302) : appFile(url, event.clientId));
  } else if (request.method === 'GET' && OWN.includes(url.pathname)) event.respondWith(ownFile(url.pathname));
});
