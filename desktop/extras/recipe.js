// Installation guide ("Installationsanleitung"), format 1. Pure data: where a
// program comes from and how the generic runner starts it. Never code.
//
// {
//   "format": 1, "name": "…", "category": "…", "icon": "ABC", "description": "…",
//   "author": "…", "homepage": "https://…", "license": "…",
//   "source": "npm:paket | https://github.com/… | https://cdn.jsdelivr.net/npm/paket/datei.js",
//   "start":  { "export": "Name", "new": true, "args": [{ "container": "$screen" }] },
//   "open":   { "accept": ".ext", "maxBytes": 8388608, "call": "method", "args": ["$bytes"] },
//   "resize": "method", "stop": "method", "hint": "Text", "background": "#111",
//   "menu":   [{ "label": "Hier entpacken", "accept": ".zip", "multiple": true, "folders": false,
//                "call": "method", "args": ["$files"] }],
//   "parts":  { "name": "address of an additional file (JS, WASM, CSS, data)" },
//   "permissions": { "folder": "Code", "beside": true, "download": true, "assistant": true, "apps": true },
//   "window": { "width": 1100, "height": 720 },
//   "translations": { "en": { "German or original text of this guide": "Translation" } }
// }
// A complete program in one HTML file: "start": { "page": true }, optional "open"
// with "accept" only (the file is dropped onto the page). "storage" next to
// "page" presets its local storage, for settings the program itself offers.
// Without "start" the runner lists exported functions (module mode).
// Placeholders: $screen (element), $bytes (Uint8Array), $name (file name),
// $file ({name, bytes, id, run}), $parts (name -> local blob URL),
// $files (list of $file with "path", chosen in the file explorer),
// $host (desktop functions, only those granted in "permissions").
// "menu" entries appear in the file explorer while the program is installed.

export const PLACEHOLDERS = ['$screen', '$bytes', '$name', '$file', '$files', '$parts', '$host'];
// What a program may ask the desktop for. The user sees this before installing.
export const PERMISSIONS = {
  folder: (name) => 'Lesen und Schreiben im Ordner „' + name + '“ deiner Dateien, Dateien zum Öffnen auswählen lassen',
  beside: () => 'Neue Dateien und Ordner neben Dateien anlegen, die du damit öffnest (nichts wird überschrieben)',
  download: () => 'Dateien zum Herunterladen anbieten (du bestätigst jeden Download)',
  assistant: () => 'Den K-LANI-Link-Assistenten fragen (du übernimmst jede Antwort selbst)',
  apps: () => 'Eigene Programme in „Meine Programme“ speichern und Brief- oder Tabellen-Apps mit deiner Freigabe befüllen',
};
const partName = /^[a-z][a-z0-9-]{0,31}$/;
const folderName = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,39}$/u;
const member = /^[A-Za-z_$][\w$]{0,63}$/;
const forbidden = new Set(['__proto__', 'constructor', 'prototype', 'then']);
// Files stay on the device; this only protects the memory of the browser.
const MAX = 512 * 1024 * 1024;
const extensions = /^\.[a-z0-9]{1,10}(?:,\s*\.[a-z0-9]{1,10})*$/i;

function fail(text) {
  throw Error('Installationsanleitung: ' + text);
}
function text(value, max, field, required = false) {
  if ((value === undefined || value === '') && !required) return undefined;
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(field + ' fehlt oder ist zu lang.');
  return value.trim();
}
export function memberName(value, field) {
  if (typeof value !== 'string' || !member.test(value) || forbidden.has(value)) fail(field + ' ist kein gültiger Name.');
  return value;
}
// JSON values only. Strings starting with "$" must be a known placeholder.
function data(value, depth = 0) {
  if (depth > 4) fail('Argumente zu tief verschachtelt.');
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value.length > 400) fail('Argument zu lang.');
    if (value.startsWith('$') && !PLACEHOLDERS.includes(value)) fail('Unbekannter Platzhalter ' + value.slice(0, 20) + '.');
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 16) fail('Zu viele Argumente.');
    return value.map((v) => data(v, depth + 1));
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length > 24) fail('Zu viele Optionen.');
    const out = {};
    for (const key of keys) out[memberName(key, 'Option')] = data(value[key], depth + 1);
    return out;
  }
  fail('Nur JSON-Werte sind erlaubt.');
}
function args(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail('args muss eine Liste sein.');
  return data(value);
}
const known = new Set(['format', 'name', 'category', 'icon', 'description', 'author', 'homepage', 'license',
  'source', 'start', 'open', 'resize', 'stop', 'hint', 'background', 'parts', 'permissions', 'window', 'menu', 'translations', 'warnings']);

export function validateRecipe(input) {
  const r = typeof input === 'string' ? JSON.parse(input) : input;
  if (!r || typeof r !== 'object' || Array.isArray(r)) fail('kein JSON-Objekt.');
  if (JSON.stringify(r).length > 16000) fail('zu groß.');
  if (r.format !== 1) fail('nur "format": 1 wird unterstützt.');
  for (const key of Object.keys(r)) if (!known.has(key)) fail('unbekanntes Feld ' + key.slice(0, 30) + '.');
  const out = {
    format: 1,
    name: text(r.name, 72, 'name', true),
    category: text(r.category, 40, 'category') || 'Weitere',
    icon: text(r.icon, 3, 'icon') || 'APP',
    description: text(r.description, 240, 'description'),
    author: text(r.author, 80, 'author'),
    license: text(r.license, 75, 'license'),
    source: text(r.source, 600, 'source', true),
    hint: text(r.hint, 400, 'hint'),
  };
  if (r.homepage !== undefined) {
    const url = new URL(text(r.homepage, 300, 'homepage'));
    if (url.protocol !== 'https:' || url.username || url.password) fail('homepage muss https sein.');
    out.homepage = url.href;
  }
  if (r.background !== undefined) {
    if (typeof r.background !== 'string' || !/^#[0-9a-f]{3,8}$/i.test(r.background)) fail('background muss eine Hex-Farbe sein.');
    out.background = r.background;
  }
  if (r.start !== undefined) {
    const s = r.start;
    if (!s || typeof s !== 'object' || Array.isArray(s)) fail('start muss ein Objekt sein.');
    if (s.page === true) {
      for (const key of Object.keys(s)) if (key !== 'page' && key !== 'storage') fail('start.page kennt nur storage.');
      for (const key of ['resize', 'stop', 'menu', 'parts']) if (r[key] !== undefined) fail(key + ' gibt es nicht bei start.page.');
      out.start = { page: true };
      if (s.storage !== undefined) {
        const entries = s.storage && typeof s.storage === 'object' && !Array.isArray(s.storage) ? Object.entries(s.storage) : [];
        if (!entries.length || entries.length > 8 || entries.some(([key, value]) => !member.test(key) || forbidden.has(key) || typeof value !== 'string' || value.length > 2000))
          fail('start.storage: 1 bis 8 Texte.');
        out.start.storage = Object.fromEntries(entries);
      }
    } else out.start = { export: memberName(s.export ?? 'default', 'start.export'), new: s.new === true, args: args(s.args) };
  }
  if (r.open !== undefined) {
    const o = r.open;
    if (!out.start) fail('open braucht start.');
    if (!o || typeof o !== 'object') fail('open muss ein Objekt sein.');
    const accept = text(o.accept, 300, 'open.accept', true);
    if (!extensions.test(accept)) fail('open.accept wie ".nes,.zip" angeben.');
    const maxBytes = o.maxBytes ?? 32 * 1024 * 1024;
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX) fail('open.maxBytes höchstens 512 MiB.');
    if (out.start.page) {
      if (o.call !== undefined || o.args !== undefined) fail('open kennt bei start.page nur accept und maxBytes.');
      out.open = { accept, maxBytes };
    } else out.open = { accept, maxBytes, call: memberName(o.call, 'open.call'), args: args(o.args ?? ['$bytes']) };
  }
  if (r.menu !== undefined) {
    if (!out.start) fail('menu braucht start.');
    if (!Array.isArray(r.menu) || !r.menu.length || r.menu.length > 6) fail('menu: 1 bis 6 Einträge.');
    out.menu = r.menu.map((m) => {
      if (!m || typeof m !== 'object' || Array.isArray(m)) fail('menu: Eintrag muss ein Objekt sein.');
      const accept = text(m.accept, 300, 'menu.accept', true);
      if (accept !== '*' && !extensions.test(accept)) fail('menu.accept wie ".zip,.7z" oder "*" angeben.');
      return { label: text(m.label, 48, 'menu.label', true), accept, multiple: m.multiple === true, folders: m.folders === true,
        call: memberName(m.call, 'menu.call'), args: args(m.args ?? ['$files']) };
    });
  }
  for (const key of ['resize', 'stop']) {
    if (r[key] !== undefined) {
      if (!out.start) fail(key + ' braucht start.');
      out[key] = memberName(r[key], key);
    }
  }
  if (r.window !== undefined) {
    const w = r.window;
    if (!out.start) fail('window braucht start.');
    if (!w || typeof w !== 'object' || Array.isArray(w)) fail('window muss ein Objekt sein.');
    for (const key of Object.keys(w)) if (key !== 'width' && key !== 'height') fail('window kennt nur width und height.');
    const size = (v, min, max) => {
      if (v === undefined) return undefined;
      if (!Number.isInteger(v) || v < min || v > max) fail('window: Größe zwischen ' + min + ' und ' + max + '.');
      return v;
    };
    out.window = { width: size(w.width, 320, 1600), height: size(w.height, 240, 1000) };
    for (const key of ['width', 'height']) if (out.window[key] === undefined) delete out.window[key];
  }
  if (r.parts !== undefined) {
    const p = r.parts;
    if (!out.start) fail('parts braucht start.');
    if (!p || typeof p !== 'object' || Array.isArray(p)) fail('parts muss ein Objekt sein.');
    const names = Object.keys(p);
    if (!names.length || names.length > 16) fail('parts: 1 bis 16 Bestandteile.');
    out.parts = {};
    for (const name of names) {
      if (!partName.test(name)) fail('Bestandteil ' + name.slice(0, 32) + ' ist kein gültiger Name.');
      out.parts[name] = text(p[name], 600, 'parts.' + name, true);
    }
  }
  if (r.permissions !== undefined) {
    const p = r.permissions;
    if (!out.start) fail('permissions braucht start.');
    if (!p || typeof p !== 'object' || Array.isArray(p)) fail('permissions muss ein Objekt sein.');
    out.permissions = {};
    for (const key of Object.keys(p)) {
      if (!Object.hasOwn(PERMISSIONS, key)) fail('unbekannte Freigabe ' + key.slice(0, 30) + '.');
      if (key === 'folder') {
        if (typeof p.folder !== 'string' || !folderName.test(p.folder)) fail('permissions.folder ist kein gültiger Ordnername.');
        out.permissions.folder = p.folder;
      } else if (p[key] === true) out.permissions[key] = true;
      else if (p[key] !== false) fail('permissions.' + key + ' muss true oder false sein.');
    }
  }
  if (r.translations !== undefined) {
    const all = r.translations;
    if (!all || typeof all !== 'object' || Array.isArray(all)) fail('translations muss ein Objekt sein.');
    out.translations = {};
    for (const [code, texts] of Object.entries(all)) {
      if (!/^[a-z]{2}$/.test(code) || !texts || typeof texts !== 'object' || Array.isArray(texts)) fail('translations: je Sprache ein Objekt, zum Beispiel "en".');
      out.translations[code] = Object.fromEntries(Object.entries(texts).map(([from, to]) => [from, text(to, 400, 'translations.' + code, true)]));
    }
  }
  // Only for the test page a project publishes itself. The desktop always shows its warnings.
  if (r.warnings !== undefined && typeof r.warnings !== 'boolean') fail('warnings muss true oder false sein.');
  for (const key of Object.keys(out)) if (out[key] === undefined) delete out[key];
  return out;
}

// A text of the guide in the language of the desktop, if the guide brings one.
export function guideText(recipe, language, value) {
  const texts = recipe?.translations?.[language];
  return texts && Object.hasOwn(texts, value) ? texts[value] : value;
}

// Single permissions, so that each can be refused: [key, text].
export function listPermissions(recipe) {
  const p = recipe.permissions || {};
  return Object.keys(PERMISSIONS).filter((key) => p[key]).map((key) => [key, PERMISSIONS[key](p[key])]);
}
export function describePermissions(recipe) {
  return listPermissions(recipe).map(([, text]) => text);
}

const matches = (accept, name) => accept.split(',').some((ext) => name.toLowerCase().endsWith(ext.trim().toLowerCase()));
export function acceptsFile(recipe, name) {
  return matches(recipe.open.accept, name);
}
// items: [{ name, kind: 'file' | 'directory' }] as selected in the explorer.
export function acceptsSelection(entry, items) {
  return items.length > 0 && (entry.multiple || items.length === 1) &&
    items.every((item) => (item.kind === 'directory' ? entry.folders : entry.accept === '*' || matches(entry.accept, item.name)));
}
