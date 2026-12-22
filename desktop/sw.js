// Service worker: keeps one complete copy of the desktop for starting without internet.

importScripts('./shell.js'); // self.SHELL = { version, files: { path: sha256 } }
const CACHE = 'desktop-' + SHELL.version;
const READY = '/shell-ready';
const SHELL_PATHS = new Set(Object.keys(SHELL.files).map((name) => '/' + name));

// An update is loaded completely first and then waits, so that a running desktop
// never mixes two versions. Without an earlier copy there is nothing to mix.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (await completeCopies()) await fillShell();
    else await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      for (const name of await caches.keys()) {
        if (name.startsWith('desktop-') && name !== CACHE) await caches.delete(name);
      }
    } catch { /* ignore restricted or corrupted CacheStorage */ }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting());
  if (event.data === 'fill') event.waitUntil(fillShell().catch(() => {}));
});

async function completeCopies() {
  try {
    for (const name of await caches.keys()) {
      if (name.startsWith('desktop-') && (await caches.match(READY, { cacheName: name }))) return true;
    }
  } catch { /* ignore restricted or corrupted CacheStorage */ }
  return false;
}

const shellReady = async () => {
  try { return !!(await caches.match(READY, { cacheName: CACHE })); } catch { return false; }
};

async function sha256(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Some networks cut connections at random, the next try usually gets through.
async function again(tries, run) {
  for (let n = 1; ; n++) {
    try { return await run(); } catch (error) {
      if (n >= tries) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.min(200 * 2 ** n, 3000) + Math.random() * 200));
    }
  }
}

let filling;
function fillShell() {
  filling ||= loadShell().finally(() => { filling = null; });
  return filling;
}

// Unchanged files come from the copy at hand, the rest from the server. The copy
// counts only once every file is there.
async function loadShell() {
  if (await shellReady()) return;
  const cache = await caches.open(CACHE);
  const load = async (name) => {
    const path = '/' + name, page = name.endsWith('.html');
    if (!page) {
      const known = await caches.match(path);
      if (known && (await sha256(await known.clone().arrayBuffer())) === SHELL.files[name]) return cache.put(path, known);
    }
    const { answer, bytes } = await again(10, async () => {
      const answer = await fetch(path, { cache: 'no-store', credentials: 'same-origin', redirect: 'error' });
      return { answer, bytes: await answer.arrayBuffer() };
    });
    if (answer.status !== 200) throw new Error(path + ': ' + answer.status);
    // Hosting may add to pages on the way, everything else has to match exactly.
    if (!page && (await sha256(bytes)) !== SHELL.files[name]) throw new Error(path + ': checksum');
    const headers = new Headers(answer.headers);
    headers.delete('Content-Encoding');
    headers.delete('Content-Length');
    await cache.put(path, new Response(bytes, { headers }));
  };
  // Pages last: by then the server is known to deliver this version.
  const names = Object.keys(SHELL.files), pages = names.filter((name) => name.endsWith('.html'));
  const rest = names.filter((name) => !name.endsWith('.html'));
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (rest.length) await load(rest.pop());
  }));
  for (const name of pages) await load(name);
  await cache.put(READY, new Response());
}

const shellFile = async (path) => {
  try { return (await shellReady()) ? await caches.match(path, { cacheName: CACHE }) : undefined; } catch { return undefined; }
};

async function fallbackCached(path) {
  try { return await caches.match(path); } catch { return undefined; }
}

// The server decides about access whenever it can be reached: its login page is
// passed on as it is. Only the content of the desktop comes from the copy.
async function openDesktop(request) {
  const cached = (await shellFile('/index.html')) || (await fallbackCached('/index.html'));
  let timer;
  try {
    // Pass navigate Request directly with no init object (WebKit/Safari rejects fetch(req, { signal }) on navigate requests).
    const live = fetch(request);
    const answer = cached
      ? await Promise.race([
          live,
          new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), 8000); }),
        ])
      : await live;
    clearTimeout(timer);
    if (answer.status < 500 && !answer.ok) return answer;
    return (await shellFile('/index.html')) || answer;
  } catch {
    clearTimeout(timer);
    return cached || (await shellFile('/index.html')) || (await fallbackCached('/index.html')) || Response.error();
  }
}

async function respondShell(request, path) {
  const copy = await shellFile(path);
  if (copy) return copy;
  try {
    return await fetch(request);
  } catch {
    return (await fallbackCached(path)) || again(3, () => fetch(request)).catch(() => Response.error());
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.cache === 'only-if-cached' && event.request.mode !== 'same-origin') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    if (url.pathname === '/') event.respondWith(openDesktop(event.request));
  } else if (SHELL_PATHS.has(url.pathname)) {
    event.respondWith(respondShell(event.request, url.pathname));
  }
});
