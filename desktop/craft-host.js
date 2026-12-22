// The desktop's side of the address for Craft apps, see craft/host.js. Whatever comes
// from there counts as untrusted: plain data, checked sender, only known methods.
import { craftOrigin } from './origins.js';

const METHODS = ['commands', 'execute', 'uiInspect', 'docInspect', 'screenshot', 'request'];
const EVENTS = new Set(['alive', 'load', 'api', 'field', 'pointerdown', 'pointerup', 'keyup', 'drop', 'focusin', 'open-file', 'voice-key', 'escape', 'missing', 'failed', 'ready']);

export const craftPage = (id) => craftOrigin + '/host.html' + (id ? '?app=' + encodeURIComponent(id) : '');

// Events of the page arrive at its frame as "craft-load", "craft-pointerdown" and so on.
export function connect(frame, onAppMessage = () => {}) {
  const waiting = new Map();
  let last = 0;
  const post = (message, transfer = []) => frame.contentWindow?.postMessage(message, craftOrigin, transfer);
  const client = {
    api: null, // methods of the running app, each a call to the other address
    field: null, // { id, label } of the text field with the cursor
    call: (call, args, { transfer = [], progress } = {}) => new Promise((resolve, reject) => {
      const id = ++last;
      waiting.set(id, { resolve, reject, progress });
      if (!frame.isConnected) return client.close();
      post({ call, id, args }, transfer);
    }),
    toApp: (app, transfer) => post({ app }, transfer),
    close() {
      window.removeEventListener('message', receive);
      for (const { reject } of waiting.values()) reject(new Error('Das Fenster wurde geschlossen.'));
      waiting.clear();
      client.api = client.field = null;
    },
  };
  function receive({ source, origin, data }) {
    if (!frame.isConnected || source !== frame.contentWindow || origin !== craftOrigin || !data) return;
    if (data.app) return onAppMessage(data.app);
    const call = waiting.get(data.id);
    if (call) {
      if (data.progress) return call.progress?.(data.progress);
      waiting.delete(data.id);
      if (data.error) call.reject(Object.assign(new Error(String(data.error.message).slice(0, 500)), { name: String(data.error.name) }));
      else call.resolve(data.result);
      return;
    }
    if (!EVENTS.has(data.event)) return;
    if (data.event === 'load') client.api = client.field = null;
    if (data.event === 'api') {
      const known = METHODS.filter((name) => data.methods?.includes?.(name));
      client.api = known.length ? Object.fromEntries(known.map((method) => [method, (...args) => client.call('app', { method, args })])) : null;
    }
    if (data.event === 'field') client.field = data.field && { id: data.field.id, label: String(data.field.label).slice(0, 60) };
    frame.dispatchEvent(new CustomEvent('craft-' + data.event, { bubbles: true, detail: String(data.message || '').slice(0, 300) }));
  }
  window.addEventListener('message', receive);
  return client;
}

// Resolves once the page is there, see start() in craft/host.js.
export function whenReady(frame) {
  return new Promise((resolve, reject) => {
    const unreachable = () => finish(() => reject(new Error('Die Adresse für Craft-Apps antwortet nicht. Prüfe deine Internetverbindung.')));
    const timer = setTimeout(unreachable, 45000);
    let lost, tries = 0;
    const alive = () => { clearTimeout(lost); frame.removeEventListener('load', watch); };
    const finish = (run) => { clearTimeout(timer); alive(); run(); };
    // A cut connection leaves an error page behind, which never says anything.
    function watch() {
      clearTimeout(lost);
      lost = setTimeout(() => {
        if (!frame.isConnected) return finish(() => {});
        if (++tries > 4) return unreachable();
        frame.src = frame.src;
      }, 4000);
    }
    frame.addEventListener('load', watch);
    frame.addEventListener('craft-alive', alive, { once: true });
    const done = (run) => (event) => finish(() => run(event));
    frame.addEventListener('craft-ready', done(resolve), { once: true });
    frame.addEventListener('craft-missing', done(() => reject(Object.assign(new Error('Die App ist hier nicht mehr gespeichert.'), { name: 'NotInstalled' }))), { once: true });
    frame.addEventListener('craft-failed', done((event) => reject(new Error(event.detail))), { once: true });
  });
}

// One page without an app, out of sight, for installing, removing and measuring.
let manager = null;
export async function craftStore(call, args, options) {
  if (!manager?.frame.isConnected) {
    manager?.client.close();
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Craft-Apps';
    frame.sandbox = 'allow-scripts allow-same-origin';
    const client = connect(frame);
    frame.src = craftPage();
    document.body.append(frame);
    manager = { frame, client, ready: whenReady(frame) };
  }
  const current = manager;
  try {
    await current.ready;
  } catch (error) {
    // The next attempt starts afresh.
    if (manager === current) manager = null;
    current.client.close();
    current.frame.remove();
    throw error;
  }
  return current.client.call(call, args, options);
}
