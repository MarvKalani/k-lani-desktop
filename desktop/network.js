// Some networks cut connections at random. These helpers ask again and go on
// with a download where it stopped. What the server refuses is not repeated.
const INTERRUPTED = 'Die Verbindung wurde mehrmals unterbrochen. Prüfe dein Netz und versuche es noch einmal.';
// Browsers report a lost connection as TypeError, while fetching and while reading.
const lost = (error) => error instanceof TypeError || error?.name === 'NetworkError';
const interrupted = (cause) => Object.assign(new Error(INTERRUPTED, { cause }), { interrupted: true });
const pause = (ms, signal) => new Promise((resolve, reject) => {
  const stop = () => { clearTimeout(timer); reject(signal.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
  signal?.addEventListener('abort', stop, { once: true });
});
const wait = (n) => Math.min(250 * 2 ** n, 4000) + Math.random() * 250;

// run() should do nothing but fetch and read, so that repeating it is harmless.
export async function persist(run, { tries = 6, signal } = {}) {
  for (let n = 1; ; n++) {
    try { return await run(); } catch (error) {
      signal?.throwIfAborted();
      if (!lost(error)) throw error;
      if (n >= tries) throw interrupted(error);
      await pause(wait(n), signal);
    }
  }
}

// Returns the bytes. "size" is for files whose length is known beforehand. Gives up after several attempts in a row without any progress.
export async function download(address, { signal, limit = Infinity, onProgress, idle = 30_000, tries = 6, size = 0 } = {}) {
  let bytes = null, chunks = [], loaded = 0, total = 0, fruitless = 0;
  const restart = () => { bytes = null; chunks = []; loaded = total = 0; };
  for (;;) {
    const before = loaded, stalled = new AbortController();
    let timer, delay = 0;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => stalled.abort(new TypeError('stalled')), idle); };
    try {
      alive();
      const answer = await fetch(address, {
        cache: 'no-store', headers: loaded ? { Range: `bytes=${loaded}-` } : {},
        signal: signal ? AbortSignal.any([signal, stalled.signal]) : stalled.signal,
      });
      if (!answer.ok) {
        const refused = new Error('Download fehlgeschlagen: ' + ((await answer.json().catch(() => null))?.error || 'HTTP ' + answer.status));
        // A failing server is worth another try, in the middle of a download also a busy one.
        const again = answer.status >= 500 || (loaded && answer.status === 429);
        if (!again || fruitless >= 2) throw refused;
        if (answer.status === 429) delay = 15_000;
        throw new TypeError('HTTP ' + answer.status);
      }
      const range = /^bytes (\d+)-\d+\/(\d+)$/.exec(answer.headers.get('content-range') || '');
      if (answer.status === 206) {
        if (!range || Number(range[1]) !== loaded || Number(range[2]) !== total) { restart(); throw new TypeError('range'); }
      } else {
        // The whole file again, also when the server does not know how to go on.
        restart();
        total = Number(answer.headers.get('content-length')) || size;
        if (total > limit) throw new Error('Der Download ist größer als erlaubt.');
        if (total) bytes = new Uint8Array(total);
      }
      const reader = answer.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        alive();
        if (loaded + value.byteLength > (bytes ? total : limit)) {
          await reader.cancel().catch(() => {});
          throw new Error('Der Download ist größer als erlaubt.');
        }
        if (bytes) bytes.set(value, loaded); else chunks.push(value);
        loaded += value.byteLength;
        onProgress?.(loaded, total);
      }
      if (loaded < total) throw new TypeError('incomplete');
      return bytes ? bytes.buffer : await new Blob(chunks).arrayBuffer();
    } catch (error) {
      signal?.throwIfAborted();
      if (!lost(error)) throw error;
      // Without a known size there is no telling where to go on.
      if (!total) restart();
      fruitless = loaded > before ? 0 : fruitless + 1;
      if (fruitless >= tries) throw interrupted(error);
      clearTimeout(timer);
      await pause(delay || wait(fruitless), signal);
    } finally {
      clearTimeout(timer);
    }
  }
}
