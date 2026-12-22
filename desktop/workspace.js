// A structured clone of the directory handle stays in this browser profile.
// App packages and demo data have separate OPFS roots and never use this handle.
import { hasPlace, setConnected } from './versions.js';
const mode = { mode: 'readwrite' };
function preference(action, handle, name = 'desktop-workspace', key = 'root') {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('folders');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('folders', action === 'get' ? 'readonly' : 'readwrite');
        const store = tx.objectStore('folders');
        const request = action === 'put' ? store.put(handle, key) : store[action](key);
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}

// Folders used before whose files still have earlier versions. Only the reference
// is kept, without access, so that the versions are found when it is chosen again.
const known = async () => await preference('get', null, undefined, 'known').catch(() => null) || [];
async function keepKnown(folder) {
  const rows = [];
  for (const row of [...await known(), folder]) {
    if (row.id && row.handle && !rows.some((other) => other.id === row.id) && await hasPlace(row.id).catch(() => true)) rows.push(row);
  }
  await preference('put', rows, undefined, 'known');
}
async function knownId(handle) {
  for (const row of await known()) if (await row.handle.isSameEntry(handle)) return row.id;
  return null;
}

const changed = () => document.dispatchEvent(new Event('desktop-access'));

export const workspace = {
  supported: typeof window.showDirectoryPicker === 'function',
  saved: null,
  id: null,
  active: null,
  async restore() {
    if (!this.supported) return;
    let data = await preference('get');
    if (!data && (await indexedDB.databases?.())?.some((db) => db.name === 'craft-workspace')) {
      // One-time move from the database of the former platform name.
      data = await preference('get', null, 'craft-workspace').catch(() => null);
      if (data) await preference('put', data);
      indexedDB.deleteDatabase('craft-workspace');
    }
    this.saved = data?.handle || data || null;
    if (this.saved) {
      this.id = data.id || crypto.randomUUID();
      if (!data.id) await preference('put', {id:this.id,handle:this.saved});
    }
    if (this.saved && (await this.saved.queryPermission(mode)) === 'granted') this.active = this.saved;
    changed();
  },
  async choose() {
    const handle = await window.showDirectoryPicker({ ...mode, id: 'desktop-workspace' });
    if ((await handle.queryPermission(mode)) !== 'granted') return false;
    const id = this.saved && await this.saved.isSameEntry(handle) ? this.id : await knownId(handle) || crypto.randomUUID();
    if (this.saved && id !== this.id) await keepKnown({ id: this.id, handle: this.saved });
    await preference('put', {id,handle});
    this.id = id;
    this.saved = this.active = handle;
    changed();
    return true;
  },
  async reconnect() {
    if (!this.saved || (await this.saved.requestPermission(mode)) !== 'granted') return false;
    this.active = this.saved;
    changed();
    return true;
  },
  // "completely" also drops the references kept for earlier versions.
  async forget(completely = false) {
    if (completely) await preference('delete', null, undefined, 'known');
    else if (this.saved) await keepKnown({ id: this.id, handle: this.saved });
    await preference('delete');
    this.active = this.saved = this.id = null;
    changed();
  },
  // True if the browser has taken the permission back since.
  async verify() {
    const folder = this.active;
    if (!folder || (await folder.queryPermission(mode)) === 'granted' || this.active !== folder) return false;
    this.active = null;
    changed();
    return true;
  },
  forgetKnown: () => preference('delete', null, undefined, 'known'),
  assertAttached(handle) {
    if (handle && handle !== this.active) throw new Error('Der Arbeitsordner ist nicht mehr verbunden.');
  },
};

setConnected((root) => (root && (root === workspace.active || root === workspace.saved) ? workspace.id : null));
