import { getWorkspaceRootHandle, listDirectory, readFileBytes, writeFileBytes } from './opfs.js';
import { workspace } from './workspace.js';
import { locale } from './i18n.js';

const key = 'desktop-recent-v1';
const max = 12;
const valid = (name) => typeof name === 'string' && name !== '.' && name !== '..' && !!name && !/[\\/]/.test(name);
const identity = (item) => JSON.stringify([item.folder, ...item.path, item.name]);

export function documentRef(root, path, name) {
  const pc = root && root === workspace.active;
  return { folder: pc ? workspace.id : 'opfs', source: pc ? root.name : 'Browser', path: [...path], name };
}

function historyMap() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function entries(appId) {
  const items = historyMap()[appId];
  return Array.isArray(items)
    ? items.filter(
        (item) =>
          item &&
          valid(item.name) &&
          Array.isArray(item.path) &&
          item.path.every(valid) &&
          (item.folder === 'opfs' || (workspace.id && workspace.id === item.folder)),
      )
    : [];
}

function store(appId, items) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...historyMap(), [appId]: items.slice(0, max) }));
  } catch {
    /* Saving a file must still work when localStorage is full. */
  }
}

export function forgetRecents(folder) {
  if (!folder) return localStorage.removeItem(key);
  const map = historyMap();
  for (const id of Object.keys(map)) map[id] = map[id].filter((item) => item.folder !== folder);
  localStorage.setItem(key, JSON.stringify(map));
}

export function remember(appId, ref) {
  if (!ref || !valid(ref.name)) return;
  const items = entries(appId).filter((x) => identity(x) !== identity(ref));
  store(appId, [{ ...ref, time: Date.now() }, ...items]);
}

// Import only unambiguous matches in the browser workspace. A filename alone
// never grants access to a file in a linked directory.
async function importLegacy(appId, names) {
  if (historyMap()[appId]) return;
  const items = entries(appId);
  const missing = new Set(names.filter((name) => valid(name) && !items.some((x) => x.name === name)).slice(0, max));
  if (!missing.size) return;
  const root = await getWorkspaceRootHandle();
  const matches = new Map();
  const queue = [[]];
  for (let i = 0; i < queue.length && i < 100; i++) {
    const dir = queue[i];
    for (const entry of await listDirectory(root, dir).catch(() => [])) {
      if (entry.kind === 'directory') queue.push([...dir, entry.name]);
      else if (missing.has(entry.name))
        matches.set(entry.name, matches.has(entry.name) ? null : documentRef(root, dir, entry.name));
    }
  }
  if (!historyMap()[appId]) store(appId, [...missing].map((name) => matches.get(name)).filter(Boolean));
}

export async function resolveDocument(ref, ctx) {
  const pc = ref.folder !== 'opfs';
  if (pc && (!workspace.id || workspace.id !== ref.folder)) throw new Error('Arbeitsordner getrennt.');
  if (pc && !workspace.active && !(await workspace.reconnect())) throw new Error('Kein Zugriff auf den Arbeitsordner.');
  const root = pc ? workspace.active : await getWorkspaceRootHandle();
  const bytes = await readFileBytes(root, ref.path, ref.name);
  const confirmed = new Set([ref.name]);
  return {
    name: ref.name,
    bytes,
    ref,
    saveCallback: async (name, data) => {
      if (pc) workspace.assertAttached(root);
      const target = name || ref.name;
      if (!confirmed.has(target)) await ctx.confirmSaveAs(root, ref.path, target, ctx);
      confirmed.add(target);
      const saved = await writeFileBytes(root, ref.path, target, data);
      ctx.notifyExplorerRefresh();
      return saved;
    },
  };
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function action(text, fn, cls = 'win-btn') {
  const button = el('button', cls, text);
  button.type = 'button';
  button.onclick = fn;
  return button;
}

export function renderRecent(container, app, onOpen, emptyHint = false) {
  const items = entries(app.id);
  container.replaceChildren();
  container.hidden = !items.length && !emptyHint;
  const heading = el('div', 'recent-heading', 'Zuletzt verwendet');
  if (items.length)
    heading.append(
      action(
        'Liste leeren',
        () => {
          store(app.id, []);
          renderRecent(container, app, onOpen, emptyHint);
        },
        'clear-recent',
      ),
    );
  container.append(heading);
  if (!items.length)
    container.append(
      el('p', 'muted-line', 'Hier erscheinen Dateien, die du mit ' + app.name + ' öffnest oder speicherst.'),
    );
  for (const item of items) {
    const row = el('div', 'recent-entry');
    const button = action(
      '',
      async () => {
        button.disabled = true;
        try {
          await onOpen(item);
        } catch (err) {
          note.textContent =
            err.name === 'NotFoundError'
              ? 'Datei wurde verschoben oder gelöscht.'
              : 'Öffnen fehlgeschlagen. Prüfe den Ordnerzugriff.';
          note.classList.add('recent-error');
        } finally {
          button.disabled = false;
        }
      },
      'recent-file',
    );
    const icon = el('img', '');
    icon.src = app.iconUrl;
    icon.alt = '';
    const title = el('span', '', item.name);
    const note = el('small', '', [item.source, ...item.path].join(' › '));
    title.append(note);
    button.append(icon, title);
    if (item.time)
      button.append(
        el('time', '', new Date(item.time).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })),
      );
    const remove = action(
      '×',
      () => {
        store(
          app.id,
          entries(app.id).filter((e) => identity(e) !== identity(item)),
        );
        renderRecent(container, app, onOpen, emptyHint);
      },
      'remove-recent',
    );
    remove.setAttribute('aria-label', item.name + ' aus dem Verlauf entfernen');
    row.append(button, remove);
    container.append(row);
  }
}

// The title-bar history is available even when an app has no inspection API.
// Do not guess canvas coordinates for tools that don't publish their layout.
function historyPanel(win, app, pick, openRecent) {
  const panel = el('section', 'history-panel');
  panel.setAttribute('aria-label', 'Verlauf in ' + app.name);
  panel.hidden = true;
  const toggle = action('Verlauf', () => show(panel.hidden), 'win-title-action history-toggle');
  toggle.title = app.name + ' · Zuletzt verwendet';
  toggle.setAttribute('aria-expanded', 'false');
  const header = el('header', '', app.name);
  const close = action('×', () => show(false), 'remove-recent');
  close.setAttribute('aria-label', 'Verlauf schließen');
  header.append(close);
  const list = el('div', 'recent-list');
  const browse = action(
    'Datei öffnen',
    () => {
      show(false);
      pick();
    },
    'win-btn win-btn-primary',
  );
  panel.append(header, list, browse);
  const picker = win.el.querySelector('.win-title-action');
  picker.before(toggle);
  picker.addEventListener('click', () => show(false));
  win.content.insertBefore(panel, win.shield);
  function show(visible) {
    panel.hidden = !visible;
    toggle.setAttribute('aria-expanded', String(visible));
    if (visible) {
      renderRecent(
        list,
        app,
        async (ref) => {
          await openRecent(ref);
          show(false);
        },
        true,
      );
      close.focus({ preventScroll: true });
    }
  }
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      show(false);
      toggle.focus();
    }
  };
  win.iframe.addEventListener('craft-pointerdown', () => show(false));
  return show;
}

// The editing apps expose the actual bounds of their community button. Keep
// its replacement tied to the widget, even after resizing or changing scale.
function bindHistoryShortcut(win, app, show) {
  const iframe = win.iframe;
  const shortcut = action('Verlauf', () => show(true), 'history-shortcut');
  shortcut.hidden = true;
  win.content.insertBefore(shortcut, win.shield);
  let timer,
    disposed = false,
    version = 0;
  async function measure() {
    const api = win.craft.api;
    const current = ++version;
    if (!api?.request || disposed) return;
    try {
      const result = await api.request('ui.elements', { prefix: 'header.discord' });
      if (disposed || version !== current) return;
      const item = (result?.elements || result)?.find((el) => el.id === 'header.discord');
      if (!item?.rect) {
        shortcut.hidden = true;
        return;
      }
      const [x, y, w, h] = item.rect;
      if (![x, y, w, h].every(Number.isFinite) || w < 35 || h < 12) return;
      const state = await api.request('ui.inspect', {});
      if (disposed || version !== current) return;
      const scale = state?.window?.[0] > 0 ? iframe.clientWidth / state.window[0] : 1;
      Object.assign(shortcut.style, {
        left: x * scale - 1 + 'px',
        top: y * scale - 1 + 'px',
        width: w * scale + 2 + 'px',
        height: h * scale + 2 + 'px',
      });
      shortcut.hidden = false;
    } catch {
      shortcut.hidden = true;
    }
  }
  function update() {
    clearTimeout(timer);
    timer = setTimeout(measure, 150);
  }
  const resize = new ResizeObserver(update);
  resize.observe(iframe);
  for (const type of ['craft-pointerup', 'craft-api']) iframe.addEventListener(type, update);
  win.refreshFiles = update;
  win.cleanup = () => {
    disposed = true;
    clearTimeout(timer);
    resize.disconnect();
  };
}

// These apps render their File pages on a canvas. Their web binaries cannot
// reopen desktop paths. Keep the native navigation rail and replace the page
// body only while their own control API reports Home or Open.
export function attachFilePage(win, app, openPicker, openRecent) {
  const word = app.id === 'wordcraft';
  const grid = app.id === 'gridcraft';
  const deck = app.id === 'deckcraft';
  const cad = app.id === 'cadcraft';
  const fig = app.id === 'figcraft';
  const supported = word || grid || deck || cad || fig;
  const showHistory = historyPanel(win, app, openPicker, openRecent);
  const iframe = win.iframe;
  const panel = el('section', 'craft-file-page ' + app.id);
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Dateien in ' + app.name);
  win.content.insertBefore(panel, win.shield);
  let page = null,
    stopped = false,
    pending = false,
    again = false,
    timer,
    settled;
  const api = () => win.craft.api;
  function schedule(ms = 60) {
    if (stopped || !supported) return;
    clearTimeout(timer);
    timer = setTimeout(inspect, ms);
  }
  function refresh() {
    if (stopped || !supported) return;
    schedule();
    clearTimeout(settled);
    settled = setTimeout(inspect, 360);
  }
  async function inspect() {
    if (stopped || !supported || !iframe.isConnected) return;
    if (pending) {
      again = true;
      return;
    }
    pending = true;
    try {
      if (!api()?.uiInspect) return;
      const state = await api().uiInspect();
      if (stopped) return;
      let active;
      let names = state.ui?.recent || [];
      let left = word ? 200 : deck ? 160 : 196;
      let top = word ? 0 : 38;
      let zoom = word ? state.scale || 1 : deck ? state.ui?.uiScale || 1 : (state.ui?.interfaceScale || 100) / 100;
      if (word) active = state.ui?.backstage && !state.dialogs?.length && state.ui.backstagePage;
      else if (cad) {
        if (state.session?.documents?.length === 0 && !state.closePrompt && !state.view && !state.ui?.dialog)
          active = 'open';
        names = state.ui?.recentFiles || [];
        left = 300;
        top = 82;
      } else if (fig) {
        if (
          (state.home || state.tabs?.length === 0) &&
          state.homeSection === 'recents' &&
          !state.dialog &&
          !state.homeProjects?.dialog &&
          !state.homeSearch
        )
          active = 'home';
        names = state.homeRecents?.files || [];
        left = 240;
        top = 40;
      } else active = !state.message && !state.dialog && state.backstage;
      const next = ['home', 'open'].includes(active) && iframe.clientWidth - left * zoom > 180 ? active : null;
      panel.style.left = Math.round(left * zoom) + 'px';
      panel.style.top = Math.round(top * zoom) + 'px';
      if (next === page) return;
      page = next;
      panel.hidden = !page;
      if (!page) return;
      const navigate = async (id, params) => {
        await api().execute(id, params);
        if (id === 'file.new') {
          if (deck) await api().execute('app.backstage', { on: false });
          else if (word || grid) await api().execute('ui.backstage', word ? { value: false } : { page: 'close' });
          win.fileToOpen = null;
          win.onHostSave = null;
          win.setTitle(app.name);
        }
        iframe.focus();
        refresh();
      };
      const title = el('h2', '', next === 'open' ? 'Öffnen' : 'Start');
      const actions = el('div', 'file-page-actions');
      actions.append(action('Datei öffnen', openPicker, 'win-btn win-btn-primary'));
      if (page === 'home') {
        const label = word
          ? 'Leeres Dokument'
          : deck
            ? 'Leere Präsentation'
            : fig
              ? 'Neue Designdatei'
              : 'Leere Arbeitsmappe';
        actions.append(action(label, () => navigate('file.new', {})));
        if (fig) actions.append(action('Neues Whiteboard', () => navigate('file.newBoard', {})));
        else
          actions.append(
            action('Vorlagen', () => navigate(deck ? 'app.backstage' : 'ui.backstage', { value: true, page: 'new' })),
          );
      }
      const list = el('div', 'recent-list');
      panel.replaceChildren(title, actions);
      if (page === 'home' && word) {
        const templates = el('div', 'craft-templates');
        for (const [id, label] of [
          ['letter', 'Brief'],
          ['resume', 'Lebenslauf'],
          ['sample', 'Studio-Handbuch'],
          ['report', 'Bericht'],
        ]) {
          const btn = action(label, () => navigate('file.new', { template: id }), 'template-choice');
          const preview = el('span', 'template-art ' + id);
          preview.setAttribute('aria-hidden', 'true');
          btn.prepend(preview);
          templates.append(btn);
        }
        panel.append(templates);
      }
      panel.append(list);
      await importLegacy(app.id, Array.isArray(names) ? names : []);
      if (!stopped) renderRecent(list, app, openRecent, true);
    } catch {
      page = null;
      panel.hidden = true;
    } finally {
      pending = false;
      if (again) {
        again = false;
        schedule();
      }
    }
  }

  panel.addEventListener('keydown', async (e) => {
    if (e.key === 'Escape' && (word || grid || deck)) {
      if (deck) await api().execute('app.backstage', { on: false });
      else await api().execute('ui.backstage', word ? { value: false } : { page: 'close' });
      iframe.focus();
      refresh();
    }
  });
  iframe.addEventListener('craft-open-file', () => openPicker());
  if (supported) for (const type of ['craft-load', 'craft-pointerup', 'craft-keyup', 'craft-drop']) iframe.addEventListener(type, refresh);
  win.refreshFiles = refresh;
  win.updateRecent = () => {
    if (!panel.hidden && panel.querySelector('.recent-list'))
      renderRecent(panel.querySelector('.recent-list'), app, openRecent, true);
  };
  const sizeObserver = supported ? new ResizeObserver(refresh) : null;
  sizeObserver?.observe(iframe);
  win.cleanup = () => {
    sizeObserver?.disconnect();
    stopped = true;
    clearTimeout(timer);
    clearTimeout(settled);
  };
  if (app.id === 'filmcraft' || app.id === 'effectcraft') bindHistoryShortcut(win, app, showHistory);
}
