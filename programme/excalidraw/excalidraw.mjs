// Excalidraw for K-LANI Desktop: a small frame with open, save and export.
// Excalidraw, React and the styles are parts named in the guide and come
// unchanged from their own sources.
const STYLE = `
.x{position:fixed;inset:0;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:#20242c;background:#fff;color-scheme:light}
.x>header{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;background:#f6f7f9;border-bottom:1px solid #d9dde4}
.x>header button{font:inherit;color:inherit;padding:6px 11px;border:1px solid #cfd4dd;border-radius:6px;background:#fff;cursor:pointer}
.x>header button:hover{background:#eeedfd}.x>header button.main{background:#5b57d1;border-color:#5b57d1;color:#fff}
.x>header output{flex:1;min-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#5d6573}
.x>header output.bad{color:#b3261e}
.x>main{flex:1;min-height:0;position:relative}`;
const TRANSLATIONS = {
  en: { "Neu": "New", "Öffnen": "Open", "Speichern": "Save", "Bild herunterladen": "Download image", "Ohne Namen": "Untitled", "Nicht gespeichert.": "Not saved.", "Gespeichert: {0}": "Saved: {0}", "Geöffnet: {0}": "Opened: {0}",
    "Mermaid ist hier nicht enthalten.": "Mermaid is not included here.", "Das ist keine Excalidraw-Zeichnung.": "This is not an Excalidraw drawing.", "Die Zeichnung ist noch leer.": "The drawing is still empty.",
    "Änderungen verwerfen?": "Discard changes?", "Die aktuelle Zeichnung ist nicht gespeichert.": "The current drawing is not saved." },
  fr: { "Neu": "Nouveau", "Öffnen": "Ouvrir", "Speichern": "Enregistrer", "Bild herunterladen": "Télécharger l’image", "Ohne Namen": "Sans nom", "Nicht gespeichert.": "Non enregistré.", "Gespeichert: {0}": "Enregistré : {0}", "Geöffnet: {0}": "Ouvert : {0}",
    "Mermaid ist hier nicht enthalten.": "Mermaid n’est pas inclus ici.", "Das ist keine Excalidraw-Zeichnung.": "Ce n’est pas un dessin Excalidraw.", "Die Zeichnung ist noch leer.": "Le dessin est encore vide.",
    "Änderungen verwerfen?": "Abandonner les modifications ?", "Die aktuelle Zeichnung ist nicht gespeichert.": "Le dessin actuel n’est pas enregistré." },
  es: { "Neu": "Nuevo", "Öffnen": "Abrir", "Speichern": "Guardar", "Bild herunterladen": "Descargar imagen", "Ohne Namen": "Sin nombre", "Nicht gespeichert.": "No guardado.", "Gespeichert: {0}": "Guardado: {0}", "Geöffnet: {0}": "Abierto: {0}",
    "Mermaid ist hier nicht enthalten.": "Mermaid no está incluido aquí.", "Das ist keine Excalidraw-Zeichnung.": "Esto no es un dibujo de Excalidraw.", "Die Zeichnung ist noch leer.": "El dibujo todavía está vacío.",
    "Änderungen verwerfen?": "¿Descartar los cambios?", "Die aktuelle Zeichnung ist nicht gespeichert.": "El dibujo actual no está guardado." },
};
const LANGUAGES = { de: 'de-DE', en: 'en', fr: 'fr-FR', es: 'es-ES' };

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// This edition of Excalidraw expects Obsidian around it and refuses to edit text
// without. The answers here are "nothing special", so it uses its own defaults.
function connect(lib) {
  if (!lib.configureObsidianExcalidrawHost) return;
  const known = {
    attachInlineLinkSuggester: () => ({ close() {} }),
    getMermaid: async () => { throw Error('Mermaid ist hier nicht enthalten.'); },
    canInlineFont: undefined,
  };
  for (let version = 1; version <= 50; version++) {
    const answers = { ...known, protocolVersion: version };
    const obsidian = new Proxy(answers, { get: (own, name) => (name in own ? own[name] : () => undefined) });
    // It names no version it accepts, it only rejects the others.
    try { lib.configureObsidianExcalidrawHost(obsidian); return; } catch { /* try the next one */ }
  }
}

async function load(parts) {
  for (const name of ['excalidraw', 'styles', 'react', 'react-dom']) if (!parts[name]) throw Error('Bestandteil ' + name + ' fehlt. Bitte neu installieren.');
  // React may exist only once, so react-dom gets the installed copy.
  const text = await (await fetch(parts['react-dom'])).text();
  const linked = text.replace(/"\/react@[^"]+"/g, JSON.stringify(parts.react));
  const address = URL.createObjectURL(new Blob([linked], { type: 'text/javascript' }));
  const React = await import(parts.react);
  const ReactDOM = await import(address);
  URL.revokeObjectURL(address);
  const jsx = (type, props, key) => React.createElement(type, key === undefined ? props : { ...props, key });
  const modules = { react: React, 'react-dom': ReactDOM, 'react-dom/client': ReactDOM, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: React.Fragment } };
  // The build expects React as a global and by its CommonJS names.
  self.React = React.default ?? React;
  self.ReactDOM = ReactDOM.default ?? ReactDOM;
  self.ReactJSXRuntime = modules['react/jsx-runtime'];
  self.require = (name) => {
    if (!Object.hasOwn(modules, name)) throw Error('Excalidraw benötigt einen weiteren Bestandteil: ' + name);
    return modules[name];
  };
  self.process ??= { env: { NODE_ENV: 'production' } };
  // Fonts that are not installed fall back to those of the system.
  self.EXCALIDRAW_ASSET_PATH = 'https://installed.invalid/';
  document.head.append(el('link', { rel: 'stylesheet', href: parts.styles }));
  let problem = '';
  const failed = (event) => { problem ||= ' (' + event.message + ')'; };
  addEventListener('error', failed);
  await new Promise((resolve, reject) => {
    document.head.append(el('script', { src: parts.excalidraw, onload: resolve, onerror: () => reject(Error('Excalidraw lässt sich nicht laden.')) }));
  });
  removeEventListener('error', failed);
  if (!self.ExcalidrawLib?.Excalidraw) throw Error('Excalidraw passt nicht mehr zu dieser Anleitung' + problem + '.');
  connect(self.ExcalidrawLib);
  return { React, ReactDOM, lib: self.ExcalidrawLib };
}

export async function start(screen, parts, host) {
  const { React, ReactDOM, lib } = await load(parts);
  let api = null, current = null, saved = null, dirty = false;
  const status = el('output'), stage = el('main', { translate: false });
  const say = (message, bad = false) => { status.textContent = message; status.classList.toggle('bad', bad); };
  const button = (label, action, cls = '') => el('button', { textContent: label, className: cls, onclick: () => guard(action) });
  async function guard(action) {
    try { await action(); } catch (e) { say(e?.message || String(e), true); }
  }
  screen.replaceChildren(el('div', { className: 'x' }, el('style', { textContent: STYLE }), el('header', {},
    button('Neu', fresh), button('Öffnen', async () => { const f = await host.files.pick(); if (f) await open(f); }),
    button('Speichern', save, 'main'), button('Bild herunterladen', picture), status), stage));
  host.translate?.(TRANSLATIONS);

  const version = () => lib.getSceneVersion(api.getSceneElementsIncludingDeleted());
  function mark(value) {
    if (value !== dirty) { dirty = value; host.dirty(value); }
  }
  // "at" is the version that was written; anything drawn since stays unsaved.
  const settled = (at = version()) => { saved = at; mark(version() !== at); };
  const keep = async () => !dirty || await host.confirm('Änderungen verwerfen?', 'Die aktuelle Zeichnung ist nicht gespeichert.');
  async function fresh() {
    if (!await keep()) return;
    api.resetScene();
    current = null;
    settled();
    say('Ohne Namen');
  }
  // View that shows the whole drawing, at most at its real size.
  function centred(elements) {
    if (!elements.length) return {};
    const { clientWidth: width, clientHeight: height } = stage;
    const [left, top, right, bottom] = lib.getCommonBounds(elements);
    const zoom = Math.max(0.1, Math.min(1, (width - 80) / (right - left || 1), (height - 160) / (bottom - top || 1)));
    return { zoom: { value: zoom }, scrollX: width / 2 / zoom - (left + right) / 2, scrollY: height / 2 / zoom - (top + bottom) / 2 };
  }
  async function open(file) {
    let scene;
    try { scene = JSON.parse(new TextDecoder().decode(file.bytes)); } catch { /* reported below */ }
    if (scene?.type !== 'excalidraw' || !Array.isArray(scene.elements)) throw Error('Das ist keine Excalidraw-Zeichnung.');
    if (!await keep()) return;
    const elements = lib.restoreElements(scene.elements, null);
    api.addFiles(Object.values(scene.files || {}));
    api.updateScene({ elements, appState: { viewBackgroundColor: lib.restoreAppState(scene.appState, null).viewBackgroundColor, ...centred(elements) } });
    api.history.clear();
    current = { id: file.id ?? null, name: file.name };
    settled();
    say('Geöffnet: ' + file.name);
  }
  async function save() {
    const at = version();
    const bytes = new TextEncoder().encode(lib.serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), 'local'));
    if (current?.id) { if (!await host.saveFile(current.id, bytes)) throw Error('Nicht gespeichert.'); }
    else if (current) await host.files.write(current.name, bytes, { replace: true });
    else {
      const out = await host.newFiles(null);
      current = { id: null, name: await out.write('Zeichnung.excalidraw', bytes) };
    }
    settled(at);
    say('Gespeichert: ' + current.name);
  }
  async function picture() {
    const elements = api.getSceneElements();
    if (!elements.length) throw Error('Die Zeichnung ist noch leer.');
    const blob = await lib.exportToBlob({ elements, appState: api.getAppState(), files: api.getFiles(), mimeType: 'image/png', exportPadding: 16 });
    await host.download((current?.name || 'Zeichnung').replace(/\.excalidraw$/i, '') + '.png', new Uint8Array(await blob.arrayBuffer()), 'image/png');
  }

  const root = ReactDOM.createRoot(stage);
  const ready = new Promise((resolve) => {
    const props = {
      // The name of this property changed between releases.
      excalidrawAPI: (value) => { if (value) { api = value; resolve(); } },
      onExcalidrawAPI: (value) => { if (value) { api = value; resolve(); } },
      onChange: () => { if (api && saved !== null) mark(version() !== saved); },
      UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false, export: false, saveAsImage: false } },
      // Shortcuts keep working after a click on the buttons above.
      autoFocus: true, handleKeyboardGlobally: true,
    };
    const draw = () => root.render(React.createElement(lib.Excalidraw, { ...props, langCode: LANGUAGES[host.language] || 'en' }));
    host.onLanguage(draw);
    draw();
  });
  await ready;
  settled();
  say('Ohne Namen');
  return { open: (file) => guard(() => open(file)), stop: () => root.unmount() };
}
