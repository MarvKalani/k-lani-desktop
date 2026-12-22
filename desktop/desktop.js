import { getLanguage, locale, setLanguage, startLanguage, t } from './i18n.js';
import { VERSION } from './version.js';
import { persist } from './network.js';
import { setupAccess } from './access.js';
import { setupAssistant } from './assistant.js';
import {formatSize, spaceLabel, packageSize, checkSpace} from './storage.js';
import { setupVoice } from './voice.js';
import { acceptsDrop } from './craft-files.js';
import { connect, craftPage, whenReady } from './craft-host.js';
import { attachFilePage, documentRef, forgetRecents, remember, renderRecent, resolveDocument } from './recent.js';
import { watchSession } from './session.js';
import { workspace } from './workspace.js';
import {
  formatBytes,
  confirmSaveAs,
  renderCalculatorApp,
  renderExplorerApp,
  renderImageViewerApp,
  renderNotesApp,
} from './apps.js';
import { FALLBACK_CATALOG, FILE_ASSOCIATIONS, loadOfficialCatalog } from './catalog.js';
import { linkSource } from './extras/source.js';
import { changeIcon, setOwnIcon, withOwnIcon } from './own-icons.js';
import { renderLegalApp } from './legal.js';
import { offerInstallation, offerUpdates, showDecision } from './offline.js';
import {
  ensureDemoWorkspace,
  eraseAllLocalBrowserStorage,
  fetchLatestReleaseMeta,
  forgetApp,
  getCapabilitiesMap,
  getInstalledAppsMap,
  getReleaseCacheMap,
  getStorageEstimate,
  installAppFromGitHub,
  listDirectory,
  newFilesIn,
  readFileBytes,
  removeFormerApps,
  saveAppCapabilities,
  uninstallApp,
  writeFileBytes,
  getWorkspaceRootHandle,
} from './opfs.js';
import { initWebMcpController, readCapabilities } from './webmcp.js';

// System tools.
function svgIcon(bg, fg, pathMarkup) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">` +
    `<rect x="3" y="3" width="42" height="42" rx="10" fill="${bg}"/>` +
    `<g fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${pathMarkup}</g>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SYSTEM_APPS = [
  {
    id: 'sys-explorer',
    name: 'Dateien',
    kind: 'system',
    tagline: 'Lokale Dateien (OPFS / PC-Ordner)',
    iconUrl: './assets/files.svg',
  },
  {
    id: 'sys-notes',
    name: 'Notizen',
    kind: 'system',
    tagline: 'Lokaler Text- & Notizeditor',
    iconUrl: './assets/notes.svg',
  },
  {
    id: 'sys-calc',
    name: 'Taschenrechner',
    kind: 'system',
    tagline: 'Standard-Rechner mit Verlauf',
    iconUrl: './assets/calc.svg',
  },
  {
    id: 'sys-settings',
    name: 'App-Center',
    kind: 'system',
    tagline: 'Installieren, aktualisieren, entfernen',
    iconUrl: './assets/apps.svg',
  },
  {
    id: 'sys-legal',
    name: 'Recht & Info',
    kind: 'system',
    tagline: 'Impressum, Datenschutz & Lizenzen',
    iconUrl: svgIcon('#0f766e', '#ffffff', '<path d="M24 11v26M14 17h20M11 26l4-9 4 9a4 4 0 0 1-8 0zM29 26l4-9 4 9a4 4 0 0 1-8 0zM18 37h12"/>'),
  },
].map(withOwnIcon);

// Native Popover API is Baseline Widely Available; avoid any third-party CDN script loads.

const state = {
  catalog: [],
  installed: {},
  releases: {},
  capabilities: {},
  windows: new Map(), // winId -> window metadata
  nextWinSeq: 1,
  topZ: 10,
  focusedWinId: null,
  theme: localStorage.getItem('klani-desktop-theme') || 'system',
  explorerRefreshes: new Set(),
  calCursor: new Date(),
};

const windowLayerEl = document.getElementById('window-layer');
const taskbarWindowsEl = document.getElementById('taskbar-windows');
const menuAnchorEl = document.getElementById('desktop-menu-anchor');
const contextMenuEl = document.getElementById('icon-context-menu');
const contextListEl = document.getElementById('icon-context-list');
const startMenuEl = document.getElementById('start-menu');
const startSearchEl = document.getElementById('start-search');
const startPinnedEl = document.getElementById('start-pinned');
const startStorageInfoEl = document.getElementById('start-storage-info');
const trayAppsStatusEl = document.getElementById('tray-apps-status');

// Apply persisted theme early.
function applyTheme(mode) {
  state.theme = mode;
  localStorage.setItem('klani-desktop-theme', mode);
  if (mode === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', mode);
  }
}
applyTheme(state.theme);

// ============================================================================
// Service Worker Registration (keeps the desktop for starting without internet)
// ============================================================================

let swTrustedPolicy = null;
function getTrustedSwScriptUrl() {
  if (window.trustedTypes && typeof window.trustedTypes.createPolicy === 'function') {
    if (!swTrustedPolicy) {
      swTrustedPolicy = window.trustedTypes.createPolicy('klani-sw', {
        createScriptURL: (url) => {
          if (url === '/sw.js') return url;
          throw new TypeError(`Nicht freigegebene Service-Worker-URL: ${url}`);
        },
      });
    }
    return swTrustedPolicy.createScriptURL('/sw.js');
  }
  return '/sw.js';
}

let workerReady;
function ensureServiceWorkerReady() {
  workerReady ||= registerWorker().catch(error=>{workerReady=null;throw error;});
  return workerReady;
}
async function registerWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Dieser Browser unterstützt keine Service Worker.');
  }
  const register = () => navigator.serviceWorker.register(getTrustedSwScriptUrl(), { scope: '/', updateViaCache: 'none' });
  const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // Its two files may get lost on the way as well.
  const registration = await register().catch(() => later(1000).then(register)).catch(() => later(4000).then(register));
  await navigator.serviceWorker.ready;
  // Looking for a new version fails silently when the connection is cut, so ask again.
  if (navigator.serviceWorker.controller) persist(() => registration.update()).catch(() => {});
  offerUpdates(registration, () => !state.windows.size || askConfirmDialog('Desktop neu laden?',
    'Alle offenen Fenster werden geschlossen. Speichere vorher deine Änderungen.'));
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 1200);
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }
}

// ============================================================================
// Native Modal Dialog Helpers (<dialog> + returnValue reset)
// ============================================================================

// One question at a time: a second one waits instead of replacing the first.
// "translated" texts were put together in the language of the user already.
let questions = Promise.resolve();
function askConfirmDialog(title, message, { ok = 'Bestätigen', translated = false, choices = [], choicesTitle = '' } = {}) {
  const ask = () => new Promise((resolve) => {
    const dlg = byId('confirm-dialog');
    const texts = [byId('confirm-dialog-title'), byId('confirm-dialog-msg')];
    for (const el of texts) el.translate = !translated;
    texts[0].textContent = title;
    texts[1].textContent = message;
    byId('confirm-dialog-ok').textContent = ok;
    // Single choices, all on at first. The answer then names those switched off.
    const boxes = choices.map(([key, text]) => {
      const label = document.createElement('label'), box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = true;
      box.value = key;
      label.append(box, text);
      return label;
    });
    const heading = document.createElement('strong');
    heading.textContent = choicesTitle;
    byId('confirm-dialog-choices').replaceChildren(...(boxes.length ? [heading, ...boxes] : []));
    dlg.returnValue = '';
    dlg.addEventListener('close', () => {
      const val = dlg.returnValue;
      dlg.returnValue = '';
      const unchecked = boxes.map((label) => label.firstChild).filter((box) => !box.checked).map((box) => box.value);
      resolve(val === 'ok' && (boxes.length ? { unchecked } : true));
    }, { once: true });
    dlg.showModal();
  });
  const answer = questions.then(ask);
  questions = answer.catch(() => {});
  return answer;
}

function askPromptDialog(title, label, defaultValue = '') {
  const dlg = document.getElementById('prompt-dialog');
  const input = document.getElementById('prompt-dialog-input');
  document.getElementById('prompt-dialog-title').textContent = title;
  document.getElementById('prompt-dialog-label').textContent = label;
  input.value = t(defaultValue);
  // Not a submit button, or Enter in the field would press it.
  dlg.querySelector('[value="cancel"]').onclick = () => dlg.close('cancel');
  let resolve;
  const promise = new Promise(done=>{resolve=done;});
  dlg.returnValue = '';
  dlg.addEventListener(
    'close',
    () => {
      const val = dlg.returnValue === 'ok' ? input.value.trim() : null;
      dlg.returnValue = '';
      resolve(val);
    },
    { once: true },
  );
  dlg.showModal();
  input.select();
  return promise;
}

function askOpenWithDialog(fileName, appId) {
  const app = state.catalog.find((a) => a.id === appId);
  const dlg = document.getElementById('openwith-dialog');
  document.getElementById('openwith-dialog-title').textContent = `Passende WASM-App: ${app?.name || appId}`;
  document.getElementById('openwith-dialog-msg').textContent =
    `„${fileName}“ ist ${app?.name || appId} zugeordnet. Die App ist noch nicht im lokalen Speicher installiert. Jetzt direkt von GitHub in deinen Browser-OPFS laden?`;
  let resolve;
  const promise = new Promise(done=>{resolve=done;});
  dlg.returnValue = '';
  dlg.addEventListener(
    'close',
    () => {
      const val = dlg.returnValue || 'cancel';
      dlg.returnValue = '';
      resolve(val);
    },
    { once: true },
  );
  dlg.showModal();
  return promise;
}

function openAppDetailsDialog(app) {
  const inst = state.installed[app.id];
  const rel = state.releases[app.repo];
  const cap = state.capabilities[app.id];

  let webMcpLabel = '—';
  if (inst) {
    if (cap && cap.installedTag === inst.installedTag) {
      webMcpLabel = cap.hasWebApi
        ? `${cap.installedTag}: ${cap.commandCount} Befehle erkannt (craft-web-api ✓)`
        : `${cap.installedTag}: Keine Page-API (window.${app.id}) in dieser Version`;
    } else {
      webMcpLabel = 'Wird beim ersten Start dieser Version erkannt';
    }
  }

  const rows = [
    ['Quelle (GitHub)', `https://github.com/${app.repo}`],
    ['Web-WASM verfügbar', app.webSupported ? 'Ja (offizielles Release-ZIP)' : 'Nein (aktuell kein Web-WASM-Build)'],
    ['Installiert im OPFS', inst ? `Ja (${inst.installedTag})` : 'Nein'],
    ['GitHub Latest', rel?.tag || (app.webSupported ? 'Noch nicht geprüft' : '—')],
    ['WebMCP / Page-API', webMcpLabel],
    ['SHA-256 (ZIP)', inst ? `${inst.sha256}${inst.sha256Verified ? ' (gegen SHA256SUMS.txt geprüft ✓)' : ''}` : '—'],
    ['Lokale Größe', inst ? `${formatBytes(inst.totalBytes)} (${inst.fileCount} Dateien)` : '—'],
    ['Installiert am', inst ? new Date(inst.installedAt).toLocaleString(locale()) : '—'],
  ];

  showDetailsDialog(`${app.name} — Eigenschaften`, app.iconUrl, app.name, app.tagline, rows);
}

function showDetailsDialog(title, icon, name, tagline, rows) {
  byId('details-dialog-title').textContent = title;
  setIcon(byId('details-dialog-icon'), icon);
  byId('details-dialog-name').textContent = name;
  byId('details-dialog-tagline').textContent = tagline || '';
  byId('details-dialog-list').replaceChildren(...rows.flatMap(([label, value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;
    if (/^https:\/\/\S+$/.test(value)) {
      const link = document.createElement('a');
      link.href = link.textContent = value;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      dd.append(link);
    } else dd.textContent = value;
    return [dt, dd];
  }));
  const dlg = byId('details-dialog');
  byId('details-dialog-check').replaceChildren();
  dlg.returnValue = '';
  if (!dlg.open) dlg.showModal();
}
// Where a listed or installed program comes from and what it may do.
async function openProgramDetails(item, entry) {
  startMenuEl.hidePopover?.();
  const { listPermissions } = await import('./extras/recipe.js');
  const guide = entry.recipe || entry, rights = guide.format ? listPermissions(guide) : [];
  showDetailsDialog(item.name + ' — Eigenschaften', item.iconUrl, item.name, item.detail, [
    ['Quelle', item.origin || '—'],
    ['Autor', item.by || '—'],
    ['Lizenz', item.license || 'Lizenz bei der Quelle prüfen'],
    ...(item.logo ? [['Logo', item.logo]] : []),
    ['Freigaben', rights.length ? rights.map(([key, text]) => (entry.denied?.includes(key) ? '✕ ' + t('Abgelehnt') + ' · ' : '') + t(text)).join('\n') : 'Keine. Das Programm sieht nur, was du ihm selbst übergibst.'],
    ['Installiert', item.installed ? item.version + ' · ' + formatSize(item.bytes) : 'Nein'],
    ...Object.entries(entry.parts && item.installed ? entry.parts : {}).map(([name, part]) => ['Bestandteil ' + name, part.version + ' · ' + formatSize(part.bytes)]),
    ...(entry.hash ? [['SHA-256', entry.hash]] : []),
  ]);
  if (guide.format) {
    const { checkView, filesOf } = await import('./extras/check.js');
    byId('details-dialog-check').replaceChildren(checkView(filesOf(entry)));
  }
}

// ============================================================================
// In-App Explorer Picker & Choose-App Dialogs
// ============================================================================

const pickerCtrl = {
  rootHandle: null,
  sourceLabel: 'OPFS',
  path: [],
  selectedFile: null,
  resolve: null,
};

async function renderPickerDirectory() {
  if (!pickerCtrl.rootHandle) {
    pickerCtrl.rootHandle = await getWorkspaceRootHandle();
    pickerCtrl.sourceLabel = 'OPFS';
  }
  const listEl = document.getElementById('pick-file-list');
  const pathEl = document.getElementById('pick-file-path');
  const upBtn = document.getElementById('pick-file-up');
  const confirmBtn = document.getElementById('pick-file-confirm');
  const toggleBtn = document.getElementById('pick-file-source-toggle');

  toggleBtn.hidden = !workspace.active;
  document.querySelector('.picker-quick-row').hidden = pickerCtrl.rootHandle === workspace.active;
  if (workspace.active) {
    toggleBtn.textContent =
      pickerCtrl.rootHandle === workspace.active ? 'Zu OPFS wechseln' : `Zu PC: ${workspace.active.name}`;
  }

  const items = await listDirectory(pickerCtrl.rootHandle, pickerCtrl.path);
  items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name, locale(), { numeric: true, sensitivity: 'base' });
  });

  pickerCtrl.selectedFile = null;
  confirmBtn.disabled = true;
  upBtn.disabled = pickerCtrl.path.length === 0;
  pathEl.textContent = `${pickerCtrl.sourceLabel} › ${pickerCtrl.path.length ? pickerCtrl.path.join(' › ') : 'Stammverzeichnis'}`;

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted-line';
    empty.style.padding = '12px';
    empty.textContent = 'Dieser Ordner ist leer.';
    listEl.replaceChildren(empty);
    return;
  }

  const rows = items.map((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-row';
    btn.setAttribute('role', 'option');

    const name = document.createElement('span');
    name.translate = false;
    name.textContent = `${item.kind === 'directory' ? '📁' : '📄'} ${item.name}`;

    const meta = document.createElement('span');
    meta.className = 'picker-row-meta';
    meta.textContent = item.kind === 'directory' ? 'Ordner' : formatBytes(item.size);

    btn.append(name, meta);
    btn.addEventListener('click', async () => {
      if (item.kind === 'directory') {
        pickerCtrl.path = [...pickerCtrl.path, item.name];
        await renderPickerDirectory();
        return;
      }
      listEl.querySelectorAll('.picker-row.is-selected').forEach((r) => r.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      pickerCtrl.selectedFile = item.name;
      confirmBtn.disabled = false;
    });
    btn.addEventListener('dblclick', () => {
      if (item.kind === 'file') {
        pickerCtrl.selectedFile = item.name;
        document.getElementById('pick-file-dialog').close('ok');
      }
    });
    return btn;
  });

  listEl.replaceChildren(...rows);
}

(function wirePickerDialogOnce() {
  const dlg = document.getElementById('pick-file-dialog');
  document.getElementById('pick-file-up').addEventListener('click', async () => {
    if (pickerCtrl.path.length === 0) return;
    pickerCtrl.path = pickerCtrl.path.slice(0, -1);
    await renderPickerDirectory();
  });
  document.getElementById('pick-file-source-toggle').addEventListener('click', async () => {
    if (!workspace.active) return;
    if (pickerCtrl.rootHandle === workspace.active) {
      pickerCtrl.rootHandle = await getWorkspaceRootHandle();
      pickerCtrl.sourceLabel = 'OPFS';
    } else {
      pickerCtrl.rootHandle = workspace.active;
      pickerCtrl.sourceLabel = `PC: ${workspace.active.name}`;
    }
    pickerCtrl.path = [];
    await renderPickerDirectory();
  });
  dlg.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      pickerCtrl.rootHandle = await getWorkspaceRootHandle();
      pickerCtrl.sourceLabel = 'OPFS';
      const seg = btn.dataset.quick;
      pickerCtrl.path = seg ? [seg] : [];
      await renderPickerDirectory();
    });
  });
  dlg.addEventListener('close', async () => {
    const val = dlg.returnValue;
    dlg.returnValue = '';
    const res = pickerCtrl.resolve;
    pickerCtrl.resolve = null;
    if (!res) return;
    if (val === 'ok' && pickerCtrl.selectedFile) {
      const ref = documentRef(pickerCtrl.rootHandle,pickerCtrl.path,pickerCtrl.selectedFile);
      try {
        res(await resolveDocument(ref,appContext));
      } catch {
        res(null);
      }
    } else {
      res(null);
    }
  });
})();

async function openExplorerFilePickerDialog(app) {
  const appName = app.name;
  const dlg = document.getElementById('pick-file-dialog');
  document.getElementById('pick-file-title').textContent = `Datei in ${appName} öffnen`;
  pickerCtrl.rootHandle = workspace.active || await getWorkspaceRootHandle();
  pickerCtrl.sourceLabel = workspace.active?.name || 'OPFS';
  pickerCtrl.path = workspace.active ? [] : ['Dokumente'];
  await renderPickerDirectory().catch(async () => {
    pickerCtrl.path = [];
    await renderPickerDirectory();
  });
  let resolve;
  const promise = new Promise(done=>{resolve=done;});
  pickerCtrl.resolve = resolve;
  renderRecent(byId('picker-recent'),app,async ref=>{
    const picked=await resolveDocument(ref,appContext);
    pickerCtrl.resolve=null;
    dlg.close();
    resolve(picked);
  });
  dlg.returnValue = '';
  dlg.showModal();
  return promise;
}

// ============================================================================
// Which program opens a file? One answer for double click, "Mit…" and the menu.
// ============================================================================

const PLAIN_TEXT_FILE = /\.(txt|log)$/i;
const MARKDOWN_FILE = /\.(md|markdown)$/i;
const IMAGE_FILE = /\.(png|jpe?g|webp|svg)$/i;
const extensionOf = (name) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() || '';
const OPEN_WITH = 'desktop-open-with';
function openWithChoices() {
  try { return JSON.parse(localStorage.getItem(OPEN_WITH)) || {}; } catch { return {}; }
}
function craftHandler(app) {
  return {
    key: app.id, name: app.name, detail: app.tagline, iconUrl: app.iconUrl,
    open: async (source) => launchCraftApp(app.id, { fileToOpen: { name: source.name, bytes: await source.read(), ref: source.ref }, onHostSave: source.saveBack }),
  };
}
// source: { name, size, read(), saveBack, ref, beside }. "exact" programs are
// made for this kind of file, "others" may still be chosen by hand.
async function handlersFor(name) {
  const exact = [], others = [];
  const assigned = FILE_ASSOCIATIONS[extensionOf(name)];
  const assignedInstalled = Boolean(assigned && state.installed[assigned]);
  const notes = {
    key: 'sys-notes', name: 'Notizen', detail: 'Als Text bearbeiten', iconUrl: './assets/notes.svg',
    async open(source) {
      let text;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(await source.read());
        if (text.includes('\0')) throw new Error();
      } catch { throw new Error('Keine UTF-8-Textdatei. Wähle über „Mit…“ eine passende App.'); }
      appContext.openNotesForFile(source.name, text, source.saveBack);
    },
  };
  (PLAIN_TEXT_FILE.test(name) || (MARKDOWN_FILE.test(name) && !assignedInstalled) ? exact : others).push(notes);
  if (IMAGE_FILE.test(name)) (assignedInstalled ? others : exact).push({
    key: 'viewer', name: 'Bildvorschau', detail: 'Bild ansehen', iconUrl: './assets/files.svg',
    open: async (source) => appContext.openBuiltinImageViewer(source.name, await source.read(), FILE_ASSOCIATIONS[extensionOf(source.name)]),
  });
  for (const app of state.catalog) if (state.installed[app.id]) (app.id === assigned ? exact : others).push(craftHandler(app));
  const { programsFor, launch, symbolUrl, localText } = await import('./extras/library.js');
  for (const row of await programsFor(name).catch(() => [])) exact.push({
    key: 'program:' + row.id, name: localText(row.recipe, row.name), detail: localText(row.recipe, row.recipe.description), iconUrl: symbolUrl(row),
    async open(source) {
      if (source.size > row.recipe.open.maxBytes) throw new Error('Datei größer als ' + formatSize(row.recipe.open.maxBytes) + '.');
      await launch(row, extrasContext(), { name: source.name, bytes: await source.read(), saveCallback: source.saveBack, beside: source.beside });
    },
  });
  return { exact, others };
}
async function openFile(source) {
  const { exact, others } = await handlersFor(source.name), all = [...exact, ...others];
  const chosen = all.find((h) => h.key === openWithChoices()[extensionOf(source.name)]);
  if (chosen) return chosen.open(source);
  // Text stays with the built-in notes, whatever is installed later.
  if (PLAIN_TEXT_FILE.test(source.name) || exact.length === 1) return exact[0].open(source);
  if (exact.length) return chooseHandler(source);
  const assigned = state.catalog.find((app) => app.id === FILE_ASSOCIATIONS[extensionOf(source.name)]);
  if (assigned?.webSupported) {
    const answer = await askOpenWithDialog(source.name, assigned.id);
    if (answer === 'install') return await installAppById(assigned.id, { autoClose: true }) ? craftHandler(assigned).open(source) : undefined;
    if (answer !== 'builtin') return;
  }
  return others.find((h) => h.key === 'sys-notes').open(source);
}
async function chooseHandler(source) {
  const { exact, others } = await handlersFor(source.name);
  const dlg = byId('choose-app-dialog'), extension = extensionOf(source.name), always = byId('choose-app-always');
  byId('choose-app-msg').textContent = `Womit möchtest du „${source.name}“ öffnen?`;
  byId('choose-app-always-row').hidden = !extension;
  byId('choose-app-always-label').textContent = `Für .${extension}-Dateien immer verwenden`;
  always.checked = !!openWithChoices()[extension];
  const handler = await new Promise((resolve) => {
    byId('choose-app-list').replaceChildren(...[...exact, ...others].map((h) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'start-app-row';
      const img = document.createElement('img');
      setIcon(img, h.iconUrl);
      const label = document.createElement('span'), detail = document.createElement('small');
      label.textContent = h.name;
      detail.textContent = h.detail || '';
      label.append(detail);
      btn.append(img, label);
      btn.onclick = () => { resolve(h); dlg.close(); };
      return btn;
    }));
    dlg.addEventListener('close', () => resolve(null), { once: true });
    dlg.showModal();
  });
  if (!handler) return;
  if (extension) {
    const choices = openWithChoices();
    if (always.checked) choices[extension] = handler.key; else delete choices[extension];
    localStorage.setItem(OPEN_WITH, JSON.stringify(choices));
  }
  return handler.open(source);
}

// ============================================================================
// Install / Update / Uninstall Flow (Live from GitHub -> Browser OPFS)
// ============================================================================

async function installAppById(appId, { forceRefresh = false, autoLaunch = false, autoClose = false } = {}) {
  const app = state.catalog.find((a) => a.id === appId);
  if (!app) return false;
  if (!programsReady) {activate(app);return false;}
  if (!app.webSupported) {
    openAppDetailsDialog(app);
    return false;
  }

  const dlg = document.getElementById('install-dialog');
  if(dlg.open) return false;
  if(!state.installed[app.id] && !await askConfirmDialog(t(app.name+' installieren?'),
    [t('Craft-Apps laufen getrennt vom Desktop. Die App erhält nur Dateien, die du mit ihr öffnest. An Daten, die andere Craft-Apps selbst speichern, kommt sie technisch heran.'),
      t('Herausgeber')+': github.com/'+app.repo,
      t('Geprüft wird nur, ob das Paket zur Prüfsumme seiner Veröffentlichung bei GitHub passt, nicht was die App tut.')].join('\n\n'),
    {ok:'Vertrauen und installieren',translated:true})) return false;
  const titleEl = document.getElementById('install-dialog-title');
  const iconEl = document.getElementById('install-dialog-icon');
  const nameEl = document.getElementById('install-dialog-name');
  const repoEl = document.getElementById('install-dialog-repo');
  const statusEl = document.getElementById('install-dialog-status');
  const progressEl = document.getElementById('install-dialog-progress');
  const bytesEl = document.getElementById('install-dialog-bytes');
  const closeBtn = document.getElementById('install-dialog-close');

  const space=byId('install-space');
  const reportSpace=(est,size)=>{
    space.textContent=spaceLabel(est)+' · '+(size?'App entpackt '+formatSize(size):'Größe wird geprüft');
    space.classList.toggle('is-low',!est.opfs || (est.free!==null && size>est.free));
  };
  space.textContent='Freien Browserspeicher prüfen …';
  space.classList.remove('is-low');
  const isUpdate = Boolean(state.installed[app.id]);
  titleEl.textContent = isUpdate ? `${app.name} aktualisieren` : `${app.name} installieren`;
  iconEl.src = app.iconUrl;
  nameEl.textContent = app.name;
  repoEl.textContent = `github.com/${app.repo}`;
  statusEl.textContent = 'Prüfe neuestes Release auf GitHub…';
  progressEl.hidden=false;
  progressEl.value = 3;
  bytesEl.textContent = '';
  // Until the download is complete the button cancels it, afterwards the app is unpacked.
  const stop = new AbortController();
  const cancel = (event) => { event.preventDefault(); closeBtn.disabled = true; stop.abort(); };
  const settle = () => { closeBtn.removeEventListener('click', cancel); closeBtn.textContent = 'Schließen'; closeBtn.disabled = false; closeBtn.focus(); };
  closeBtn.textContent = 'Abbrechen';
  closeBtn.disabled = false;
  closeBtn.addEventListener('click', cancel);
  // The Enter key that started the installation may still be held down.
  closeBtn.onkeydown = (event) => { if (event.repeat) event.preventDefault(); };

  dlg.returnValue = '';
  dlg.showModal();

  try {
    const initial=await getStorageEstimate();
    reportSpace(initial,packageSize(app.id,state.releases[app.repo]?.tag));
    checkSpace(initial,null);
    if(!('serviceWorker' in navigator)) throw new Error('Dieser Browser unterstützt keine Service Worker.');
    if(typeof DecompressionStream!=='function') throw new Error('Dieser Browser kann keine ZIP-Dateien entpacken.');
    try {new DecompressionStream('deflate-raw');}
    catch {throw new Error('Der Browser unterstützt das benötigte ZIP-Format nicht (deflate-raw).');}
    const rel = await fetchLatestReleaseMeta(app.repo, { forceRefresh, signal: stop.signal });
    state.releases = await getReleaseCacheMap();
    if (!rel.webAssetUrl) {
      throw new Error(`Im aktuellen Release (${rel.tag || '?'}) von ${app.repo} liegt kein *-web-*.zip vor.`);
    }

    const record = await installAppFromGitHub(app, rel, (ev) => {
      if(ev.stage==='space'){reportSpace(ev.est,ev.bytes);return;}
      statusEl.textContent = ev.message;
      progressEl.value = Math.round((ev.progress || 0) * 100);
      if (ev.loaded !== undefined && ev.total) {
        bytesEl.textContent = `${formatBytes(ev.loaded)} / ${formatBytes(ev.total)}`;
      }
      if (ev.stage === 'verify') closeBtn.disabled = true;
    }, stop.signal);

    await syncState();
    bytesEl.textContent = `SHA-256: ${record.sha256.slice(0, 24)}… · Lokal gespeichert (${formatBytes(record.totalBytes)})`;
    settle();

    if (autoLaunch) {
      dlg.close();
      await launchCraftApp(app.id);
    } else if (autoClose) {
      dlg.close();
    }
    return true;
  } catch (err) {
    settle();
    if (stop.signal.aborted) { dlg.close(); return null; }
    progressEl.hidden=true;
    if (err.name==='QuotaExceededError') {
      space.classList.add('is-low');
      statusEl.textContent = /^(Zu wenig Browserspeicher|Der Browser hat den Platztest)/.test(err.message)?err.message:
        'Der Browser hat das Speichern wegen Platzmangels abgelehnt. Das tatsächliche Limit kann kleiner sein als gemeldet.';
      bytesEl.textContent = 'Im App-Center kannst du ungenutzte Apps entfernen. Ein verbundener Ordner vergrößert das Browserlimit nicht.';
    } else {
      statusEl.textContent = err?.message || 'Installation fehlgeschlagen.';
      bytesEl.textContent = '';
    }
    return false;
  }
}

async function uninstallAppById(appId) {
  const app = state.catalog.find((a) => a.id === appId);
  if (!app) return;
  const ok = await askConfirmDialog(
    `${app.name} deinstallieren?`,
    `Alle lokal gespeicherten WASM-Dateien von ${app.name} werden aus deinem Browser-OPFS entfernt. Deine Dokumente im Explorer bleiben erhalten.`,
    { ok: 'Deinstallieren' },
  );
  if (!ok || !await closeWindows((win) => win.appId === appId)) return;
  try { await uninstallApp(appId); }
  catch (error) { notifyStartup(error.message, 6000); return; }
  setOwnIcon(appId, null);
  await webMcpCtrl.onAppUninstalled(appId);
  await syncState();
}

const unreachable = new Set(); // apps whose last check failed
const checkInstalledUpdates = () => checkAllUpdates((app) => state.installed[app.id]);
async function checkAllUpdates(filter = () => true) {
  for (const app of state.catalog) {
    if (!app.webSupported || !filter(app)) continue;
    unreachable.delete(app.id);
    try {
      await fetchLatestReleaseMeta(app.repo, { forceRefresh: true });
    } catch {
      // Keep existing cache entry on transient errors.
      unreachable.add(app.id);
    }
  }
  await syncState();
}

// ============================================================================
// Context Menu (Modern Web Guidance: Popover + Anchor Positioning + Fallback)
// ============================================================================

const enterOnOpen = new WeakSet();

if (!('focusGroup' in HTMLElement.prototype)) {
  contextListEl.setAttribute('role', 'menu');
  contextListEl.addEventListener(
    'keydown',
    (event) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...contextListEl.querySelectorAll('button:not(:disabled)')];
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? items.length - 1
            : (idx + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      items[next].focus({ preventScroll: true });
    },
    true,
  );
}

contextMenuEl.addEventListener('toggle', (e) => {
  if (e.newState === 'open' && enterOnOpen.has(contextMenuEl)) {
    enterOnOpen.delete(contextMenuEl);
    const first = contextListEl.querySelector('button:not(:disabled)');
    first?.focus();
  }
});

function buildMenuItem(label, disabled, onSelect) {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (!('focusGroup' in HTMLElement.prototype)) btn.setAttribute('role', 'menuitem');
  btn.textContent = label;
  btn.disabled = disabled;
  btn.addEventListener('click', () => {
    contextMenuEl.hidePopover?.();
    onSelect();
  });
  return btn;
}

const iconEntry = (key, item) => buildMenuItem('Symbol ändern …', false, () => {
  startMenuEl.hidePopover?.();
  changeIcon(key, item.name, () => item.iconUrl);
});

function openItemContextMenu(item, clientX, clientY, anchorEl = null) {
  const items = [];

  if (item.kind === 'system') {
    items.push(buildMenuItem('Öffnen', false, () => launchSystemApp(item.id)), iconEntry(item.id, item));
  } else {
    const inst = state.installed[item.id];
    const rel = state.releases[item.repo];
    const hasUpdate = Boolean(inst && rel?.tag && rel.tag !== inst.installedTag);

    if (inst) {
      items.push(buildMenuItem('▶ Ausführen (WASM)', false, () => launchCraftApp(item.id)));
      items.push(
        buildMenuItem(
          hasUpdate ? `⬆ Auf ${rel.tag} aktualisieren` : '↻ Neu installieren / reparieren',
          false,
          () => installAppById(item.id, { forceRefresh: true }),
        ),
      );
      items.push(buildMenuItem('🔍 Nach GitHub-Update suchen', false, async () => {
        await fetchLatestReleaseMeta(item.repo, { forceRefresh: true });
        await syncState();
        openAppDetailsDialog(item);
      }));
      const sep = document.createElement('hr');
      sep.setAttribute('aria-hidden', 'true');
      items.push(sep);
      items.push(buildMenuItem('🗑 Deinstallieren (aus OPFS löschen)', false, () => uninstallAppById(item.id)));
    } else if (item.webSupported) {
      items.push(
        buildMenuItem('⬇ Von GitHub laden & installieren', false, () => installAppById(item.id, { autoLaunch: false })),
      );
      items.push(
        buildMenuItem('⬇ Installieren & sofort starten', false, () => installAppById(item.id, { autoLaunch: true })),
      );
    } else {
      items.push(buildMenuItem('Kein Web-WASM-Release auf GitHub', true, () => {}));
    }

    const sep2 = document.createElement('hr');
    sep2.setAttribute('aria-hidden', 'true');
    items.push(sep2);
    if (inst || dock.shows(item.id))
      items.push(buildMenuItem(dock.shows(item.id) ? 'Aus der Leiste nehmen' : 'In der Leiste zeigen', false, () => dock.toggle(item.id)));
    if (inst) items.push(iconEntry(item.id, item));
    items.push(buildMenuItem('ℹ Eigenschaften & SHA-256', false, () => openAppDetailsDialog(item)));
    items.push(buildMenuItem('↗ GitHub-Repository öffnen', false, () => {
      window.open(`https://github.com/${item.repo}`, '_blank', 'noopener,noreferrer');
    }));
  }

  showMenu(items, clientX, clientY, anchorEl);
}

function showMenu(items, clientX, clientY, anchorEl = null) {
  delete contextMenuEl.dataset.winMenu;
  contextListEl.replaceChildren(...items);
  enterOnOpen.add(contextMenuEl);

  const source = anchorEl || menuAnchorEl;
  if (CSS.supports('anchor-name: --a')) {
    if (!anchorEl) {
      menuAnchorEl.style.left = `${clientX}px`;
      menuAnchorEl.style.top = `${clientY}px`;
    }
    contextMenuEl.style.removeProperty('left');
    contextMenuEl.style.removeProperty('top');
  } else {
    const rect = anchorEl ? anchorEl.getBoundingClientRect() : { left: clientX, bottom: clientY };
    const x = Math.min(window.innerWidth - 240, Math.max(8, rect.left));
    const y = Math.min(window.innerHeight - 260, Math.max(8, rect.bottom));
    contextMenuEl.style.left = `${x}px`;
    contextMenuEl.style.top = `${y}px`;
  }
  contextMenuEl.showPopover({ source });
}

// ============================================================================
// Desktop Icon Grid & Start Menu Rendering
// ============================================================================

const byId = id => document.getElementById(id);
// As long as nothing is installed the dock shows suggestions. From the first
// installation on it shows the user's own programs: what was pinned by hand
// first, then the rest in the order of installation.
const suggested = Array.from(byId('dock-pins').children,btn=>btn.dataset.appId);
let pinned = [...suggested], launcher = null;
const DOCK_MAX = 12;
const storedKeys = name => {try{const list=JSON.parse(localStorage.getItem(name));return Array.isArray(list)?list:[];}catch{return [];}};
const dockHidden = new Set(storedKeys('desktop-dock-hidden'));
let dockPins = storedKeys('desktop-dock-pins');
const dockKey = win => win.appId || (win.singletonKey?.startsWith('program:') ? win.singletonKey : null);
const dock = {
  shows: key => pinned.includes(key),
  toggle(key) {
    const visible = pinned.includes(key);
    dockPins = dockPins.filter(other => other !== key);
    if (visible) dockHidden.add(key);
    else {
      // A new pin is always visible, even if the dock is full.
      dockHidden.delete(key);
      dockPins = [...dockPins, key].slice(-DOCK_MAX);
    }
    localStorage.setItem('desktop-dock-hidden', JSON.stringify([...dockHidden]));
    localStorage.setItem('desktop-dock-pins', JSON.stringify(dockPins));
    renderDock();
  },
};
// Logos are drawn for light backgrounds.
function setIcon(img, url) {
  img.alt = '';
  img.draggable = false;
  img.classList.toggle('program-logo', url.startsWith('/assets/program-logos/'));
  img.src = url;
}
function dockButton(key, name, iconUrl) {
  const button = document.createElement('button');
  button.className = 'dock-item';
  button.dataset.label = name;
  button.setAttribute('aria-label', name);
  const img = document.createElement('img');
  setIcon(img, iconUrl);
  button.append(img);
  if (!key.startsWith('program:')) button.dataset.appId = key;
  return button;
}
function renderDock() {
  const items = launcher?.items() ?? [];
  const own = items.filter(item => item.installed && (item.dockable || item.kind === 'craft'));
  const suggesting = !own.length;
  const order = item => { const i = dockPins.indexOf(item.key); return i < 0 ? DOCK_MAX : i; };
  const entries = suggesting
    ? suggested.map(id => items.find(item => item.key === id)).filter(item => item && !dockHidden.has(item.key))
    : own.filter(item => !dockHidden.has(item.key)).sort((a,b) => order(a) - order(b)).slice(0, DOCK_MAX);
  pinned = entries.map(item => item.key);
  byId('dock-pins').replaceChildren(...entries.map(item => {
    const button = dockButton(item.key, suggesting ? item.name + ' · Installieren' : item.name, item.iconUrl);
    button.classList.toggle('suggested', suggesting);
    button.onclick = () => {
      const win = [...state.windows.values()].reverse().find(w => dockKey(w) === item.key);
      if (win) toggleWindow(win); else item.run();
    };
    button.oncontextmenu = event => {
      event.preventDefault();
      item.menu(event.clientX, event.clientY, button);
    };
    return button;
  }));
  if (suggesting) localStorage.removeItem('desktop-dock'); else localStorage.setItem('desktop-dock', 'own');
  delete document.documentElement.dataset.dock;
  renderTaskbarWindows();
}
// Craft apps as entries of the shared list in extras/launcher.js.
function craftItems() {
  const crafts = state.catalog.map(app => {
    const inst = state.installed[app.id], latest = state.releases[app.repo]?.tag;
    const update = Boolean(inst && latest && latest !== inst.installedTag);
    return {
      key: app.id, kind: 'craft', name: app.name, detail: app.tagline, by: app.repo, home: 'https://github.com/' + app.repo, words: [app.repo],
      installed: !!inst, available: !!inst || app.webSupported, version: inst?.installedTag, latest, update,
      access: 'Getrennt vom Desktop, erhält nur geöffnete Dateien',
      bytes: inst?.totalBytes, needs: app.webSupported ? packageSize(app.id, latest) : null, at: String(inst?.installedAt || ''),
      iconUrl: app.iconUrl,
      icon: () => { const img = document.createElement('img'); setIcon(img, app.iconUrl); return img; },
      action: inst ? 'Öffnen' : app.webSupported ? 'Installieren' : 'Details',
      run: () => { startMenuEl.hidePopover?.(); activate(app); },
      menu: (x, y, anchor) => openItemContextMenu(app, x, y, anchor),
      details: () => { startMenuEl.hidePopover?.(); openAppDetailsDialog(app); },
      remove: () => uninstallAppById(app.id),
      refresh: () => installAppById(app.id, { forceRefresh: true }),
      // Part of "Updates prüfen": true, false or null like updateInstalled().
      check: !inst ? undefined : async () => {
        const next = state.releases[app.repo]?.tag;
        if (!next || unreachable.has(app.id)) throw new Error('Version nicht erreichbar.');
        if (next === inst.installedTag) return false;
        if (!await askConfirmDialog(t(app.name + ' aktualisieren?'), inst.installedTag + ' → ' + next, { ok: 'Jetzt aktualisieren', translated: true })) return null;
        const done = await installAppById(app.id, { forceRefresh: true, autoClose: true });
        if (done === false) throw new Error('Update fehlgeschlagen.');
        return done;
      },
    };
  });
  // Own apps by age, the others by name; without a web version at the end.
  return crafts.sort((a, b) => Number(b.installed) - Number(a.installed) || a.at.localeCompare(b.at) ||
    Number(b.available) - Number(a.available) || a.name.localeCompare(b.name));
}
function renderCounts() {
  if (!launcher) return;
  const installed = launcher.items().filter(item => item.installed);
  const crafts = installed.filter(item => item.kind === 'craft').length, others = installed.length - crafts;
  const updates = installed.filter(item => item.update).length;
  trayAppsStatusEl.textContent = [crafts + (crafts === 1 ? ' Craft-App' : ' Craft-Apps'), others + (others === 1 ? ' Erweiterung' : ' Erweiterungen'),
    updates && updates + (updates === 1 ? ' Update' : ' Updates')].filter(Boolean).join(' · ');
}
let programsReady=false;
let queuedProgram=null;
const notice=byId('boot-notice');
let noticeTimer;
function notifyStartup(message,timeout=0) {
  clearTimeout(noticeTimer);
  notice.hidden=!message;
  notice.textContent=message;
  if(timeout)noticeTimer=setTimeout(()=>{notice.hidden=true;},timeout);
}
function activate(item) {
  if (item.kind === 'system') return launchSystemApp(item.id);
  if (!programsReady) {
    queuedProgram=item.id;
    notifyStartup(item.name+' wird vorbereitet …');
    return;
  }
  if (state.installed[item.id]) launchCraftApp(item.id).catch(err=>notifyStartup(err.message,5000));
  else if (item.webSupported) installAppById(item.id, {autoLaunch:true});
  else openAppDetailsDialog(item);
}

function bindLauncher(button,item,style) {
  button.addEventListener('click', () => {
    startMenuEl.hidePopover?.();
    if (style === 'dock-item') {
      const current = [...state.windows.values()].reverse().find(w=>w.appId===item.id);
      if (current) return toggleWindow(current);
    }
    activate(item);
  });
  button.addEventListener('contextmenu', event => {
    event.preventDefault();
    openItemContextMenu(item, event.clientX, event.clientY, button);
  });
}

function appButton(item, style, subtitle) {
  const button = document.createElement('button');
  button.className = style;
  button.dataset.appId = item.id;
  const img = document.createElement('img');
  img.src = item.iconUrl;
  img.alt = '';
  img.draggable = false;
  const label = document.createElement('span');
  label.textContent = item.name;
  if (subtitle) {
    const detail = document.createElement('small');
    detail.textContent = subtitle;
    label.append(detail);
  }
  button.append(img,label);
  bindLauncher(button,item,style);
  return button;
}

function bindDesktop() {
  for(const button of document.querySelectorAll('#desktop-icons button, #dock-pins button')){
    const item=[...SYSTEM_APPS,...state.catalog].find(a=>a.id===button.dataset.appId);
    if(item) bindLauncher(button,item,button.className);
  }
}

function renderStartMenu() {
  // Legal information stays in the help menu and in the search.
  startPinnedEl.replaceChildren(...SYSTEM_APPS.filter(app => app.id !== 'sys-legal').map(app=>appButton(app,'start-pinned-btn')));
  launcher?.render();
}

// ============================================================================
// Window Manager (Drag, Resize, Minimize, Maximize, Taskbar, craft-web-host)
// ============================================================================

function syncMaximizedState() {
  const hasMax = [...state.windows.values()].some(
    (w) => w.el.classList.contains('is-maximized') && !w.el.classList.contains('is-minimized'),
  );
  document.body.classList.toggle('has-maximized-window', hasMax);
}

function focusWindow(winId) {
  const target = state.windows.get(winId);
  if (!target) return;
  if (state.focusedWinId === winId && !target.el.classList.contains('is-minimized')) return;
  state.focusedWinId = winId;
  state.topZ += 1;
  for (const [id, win] of state.windows.entries()) {
    win.el.classList.toggle('is-focused', id === winId);
    if (id === winId) {
      win.el.classList.remove('is-minimized');
      win.el.style.zIndex = String(state.topZ);
    }
  }
  syncMaximizedState();
  renderTaskbarWindows();
}

function toggleWindow(win) {
  if (state.focusedWinId === win.id && !win.el.classList.contains('is-minimized')) {
    win.el.classList.add('is-minimized');
    state.focusedWinId = null;
    syncMaximizedState();
    renderTaskbarWindows();
  } else focusWindow(win.id);
}

function renderTaskbarWindows() {
  const list = [];
  const extra = [];
  const visible = [...state.windows.values()].filter(w=>!w.el.classList.contains('is-minimized'));
  byId('show-desktop').textContent = visible.length || !state.windows.size ? 'Schreibtisch zeigen' : 'Fenster einblenden';
  byId('show-desktop').disabled = !state.windows.size;
  byId('tile-windows').disabled = state.windows.size < 2;
  [...byId('dock-pins').children].forEach((button,i) => {
    button.classList.toggle('running',[...state.windows.values()].some(win=>dockKey(win)===pinned[i]));
    button.classList.toggle('active',visible.some(win=>win.id===state.focusedWinId && dockKey(win)===pinned[i]));
  });
  for (const [winId, win] of state.windows) {
    const isActive = state.focusedWinId === winId && visible.includes(win);
    const label = (win.dirty ? '• ' : '') + win.title;
    const menuButton = document.createElement('button');
    menuButton.textContent = label;
    menuButton.onclick = () => focusWindow(winId);
    list.push(menuButton);
    const key = dockKey(win);
    if (key && pinned.includes(key) && [...state.windows.values()].filter(w=>dockKey(w)===key).length === 1) continue;

    const button = document.createElement('button');
    button.className = 'dock-item running' + (isActive ? ' active' : '');
    button.dataset.label = label;
    const img = document.createElement('img');
    setIcon(img, win.iconUrl);
    img.alt = label;
    button.append(img);
    button.onclick = () => toggleWindow(win);
    extra.push(button);
  }
  byId('window-list').replaceChildren(...list);
  taskbarWindowsEl.replaceChildren(...extra);
}

function arrangeWindows() {
  const count = state.windows.size;
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count/columns);
  const width = windowLayerEl.clientWidth/columns;
  const height = windowLayerEl.clientHeight/rows;
  let i = 0;
  for (const win of state.windows.values()) {
    win.el.classList.remove('is-minimized','is-maximized');
    Object.assign(win.el.style, {
      left: (i%columns)*width + 'px', top: Math.floor(i/columns)*height + 'px',
      width:width+'px',height:height+'px',
    });
    i++;
  }
  syncMaximizedState();
  renderTaskbarWindows();
}

function fitWindows() {
  for (const {el} of state.windows.values()) {
    const width = Math.min(parseFloat(el.style.width),windowLayerEl.clientWidth);
    const height = Math.min(parseFloat(el.style.height),windowLayerEl.clientHeight);
    el.style.width = width+'px';
    el.style.height = height+'px';
    el.style.left = Math.max(0,Math.min(parseFloat(el.style.left),windowLayerEl.clientWidth-width))+'px';
    el.style.top = Math.max(0,Math.min(parseFloat(el.style.top),windowLayerEl.clientHeight-height))+'px';
  }
}

function closeWindowForce(winId) {
  const win = state.windows.get(winId);
  if (!win) return;
  win.cleanup?.();
  win.craft?.close();
  win.el.remove();
  state.windows.delete(winId);
  if (state.focusedWinId === winId) state.focusedWinId = null;
  syncMaximizedState();
  renderTaskbarWindows();
}

// Writes what is still pending and asks about the rest. False: keep the window.
async function mayClose(win) {
  await win.flush?.();
  return !win.dirty || askConfirmDialog('Ungespeicherte Änderungen',
    `„${win.title}“ enthält ungespeicherte Änderungen. Fenster trotzdem schließen?`, { ok: 'Trotzdem schließen' });
}
// True once the window is closed, false if the user wants to keep it.
async function requestCloseWindow(winId) {
  const win = state.windows.get(winId);
  if (!win) return true;
  return win.closing ||= mayClose(win).then((ok) => {
    if (ok) closeWindowForce(winId);
    return ok;
  }).finally(() => { win.closing = null; });
}
// Several windows: all have to agree before the first one closes.
async function closeWindows(filter) {
  const wins = [...state.windows.values()].filter(filter);
  for (const win of wins) if (!await mayClose(win)) return false;
  for (const win of wins) closeWindowForce(win.id);
  return true;
}

function createWindow({ title, iconUrl, iconKey = null, appId = null, width = 820, height = 560, singletonKey = null, onPickExplorerFile = null }) {
  if (singletonKey) {
    for (const [existingId, existing] of state.windows.entries()) {
      if (existing.singletonKey === singletonKey) {
        focusWindow(existingId);
        return existing;
      }
    }
  }

  const winId = `win-${state.nextWinSeq++}`;
  const offset = (state.windows.size % 5) * 22;
  const maxW = windowLayerEl.clientWidth;
  const maxH = windowLayerEl.clientHeight;
  const w = Math.min(width, maxW - 20);
  const h = Math.min(height, maxH - 20);
  const x = Math.min(maxW - w - 10, (maxW - w)/2 + offset);
  const y = Math.min(maxH - h - 10, (maxH - h)/2 + offset);

  const el = document.createElement('section');
  el.className = 'win-window';
  el.setAttribute('aria-label', title);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;

  const titlebar = document.createElement('header');
  titlebar.className = 'win-titlebar';

  const icon = document.createElement('img');
  icon.className = 'win-title-icon';
  icon.alt = '';
  icon.draggable = false;
  setIcon(icon, iconUrl);

  const iconBtn = document.createElement('button');
  iconBtn.type = 'button';
  iconBtn.className = 'win-title-icon-btn';
  iconBtn.setAttribute('aria-label', 'Fenstermenü');
  iconBtn.append(icon);

  const titleSpan = document.createElement('span');
  titleSpan.className = 'win-title-text';
  titleSpan.textContent = title;

  const controls = document.createElement('div');
  controls.className = 'win-title-controls';

  const svgNode = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const ctrlSvg = (cls, ...shapes) => {
    const svg = svgNode('svg', { viewBox: '0 0 12 12', width: '12', height: '12', 'aria-hidden': 'true' });
    svg.setAttribute('class', cls ? `win-ctrl-svg ${cls}` : 'win-ctrl-svg');
    svg.append(...shapes);
    return svg;
  };
  const onTitleButton = (btn, fn) => {
    let down = null;
    let lastTouchAt = 0;
    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        down = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
    });
    btn.addEventListener('pointercancel', () => { down = null; });
    btn.addEventListener('pointerup', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (dist <= 18) {
        lastTouchAt = performance.now();
        e.preventDefault();
        e.stopPropagation();
        fn(e);
      }
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastTouchAt < 500) {
        e.preventDefault();
        return;
      }
      fn(e);
    });
  };

  const minimizeWindow = () => {
    el.classList.add('is-minimized');
    state.focusedWinId = null;
    syncMaximizedState();
    renderTaskbarWindows();
  };
  const toggleMaximize = () => {
    el.classList.toggle('is-maximized');
    syncMaximizedState();
  };
  const closeThisWindow = () => {
    requestCloseWindow(winId).catch((err) => notifyStartup(err.message, 6000));
  };

  onTitleButton(iconBtn, () => {
    if (contextMenuEl.matches?.(':popover-open') && contextMenuEl.dataset.winMenu === winId) {
      contextMenuEl.hidePopover?.();
      return;
    }
    const sep = document.createElement('hr');
    sep.setAttribute('aria-hidden', 'true');
    const items = [
      buildMenuItem(el.classList.contains('is-maximized') ? 'Wiederherstellen' : 'Maximieren', false, toggleMaximize),
      buildMenuItem('Minimieren', false, minimizeWindow),
      sep,
      buildMenuItem('Schließen', false, closeThisWindow),
    ];
    const r = iconBtn.getBoundingClientRect();
    showMenu(items, r.left, r.bottom, iconBtn);
    contextMenuEl.dataset.winMenu = winId;
  });
  iconBtn.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    contextMenuEl.hidePopover?.();
    closeThisWindow();
  });

  const minBtn = document.createElement('button');
  minBtn.type = 'button';
  minBtn.className = 'win-ctrl-btn is-min';
  minBtn.setAttribute('aria-label', 'Minimieren');
  minBtn.append(ctrlSvg('', svgNode('line', {
    x1: '2', y1: '6.5', x2: '10', y2: '6.5',
    stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round',
  })));
  onTitleButton(minBtn, minimizeWindow);

  const maxBtn = document.createElement('button');
  maxBtn.type = 'button';
  maxBtn.className = 'win-ctrl-btn is-max';
  maxBtn.setAttribute('aria-label', 'Maximieren');
  maxBtn.append(
    ctrlSvg('icon-max', svgNode('rect', {
      x: '2', y: '2', width: '8', height: '8', rx: '1.2',
      fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4',
    })),
    ctrlSvg('icon-restore',
      svgNode('rect', {
        x: '2', y: '3.5', width: '6.5', height: '6.5', rx: '1',
        fill: 'none', stroke: 'currentColor', 'stroke-width': '1.35',
      }),
      svgNode('path', {
        d: 'M4.2 3.5V2.5a1 1 0 0 1 1-1h4.3a1 1 0 0 1 1 1v4.3a1 1 0 0 1-1 1H8.5',
        fill: 'none', stroke: 'currentColor', 'stroke-width': '1.35',
      }),
    ),
  );
  onTitleButton(maxBtn, toggleMaximize);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'win-ctrl-btn is-close';
  closeBtn.setAttribute('aria-label', 'Schließen');
  closeBtn.append(ctrlSvg('', svgNode('path', {
    d: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
    stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round',
  })));
  onTitleButton(closeBtn, closeThisWindow);

  controls.append(minBtn, maxBtn, closeBtn);
  if (onPickExplorerFile) {
    const pickBtn = document.createElement('button');
    pickBtn.type = 'button';
    pickBtn.className = 'win-title-action';
    pickBtn.textContent = 'Datei öffnen';
    pickBtn.title = 'Datei aus dem Desktop-Explorer direkt in dieses Fenster laden';
    pickBtn.setAttribute('aria-label', 'Datei aus Explorer in dieses Fenster laden');
    onTitleButton(pickBtn, onPickExplorerFile);
    titlebar.append(iconBtn, titleSpan, pickBtn, controls);
  } else {
    titlebar.append(iconBtn, titleSpan, controls);
  }

  const content = document.createElement('div');
  content.className = 'win-content';

  const shield = document.createElement('div');
  shield.className = 'win-iframe-shield';
  content.appendChild(shield);

  const resizeHandle = document.createElement('div');
  resizeHandle.className = 'win-resize-handle';

  el.append(titlebar, content, resizeHandle);
  windowLayerEl.appendChild(el);

  const record = {
    id: winId,
    appId,
    singletonKey,
    title,
    iconUrl,
    iconKey,
    el,
    titleSpan,
    content,
    shield,
    iframe: null,
    dirty: false,
    fileToOpen: null,
    onHostSave: null,
    cleanup: null,
    flush: null,
    requestClose: () => requestCloseWindow(winId),
    setDirty(val) {
      this.dirty = Boolean(val);
      this.titleSpan.textContent = this.dirty ? `• ${this.title}` : this.title;
      renderTaskbarWindows();
    },
    setTitle(nextTitle) {
      this.title = nextTitle;
      this.titleSpan.textContent = this.dirty ? `• ${this.title}` : this.title;
      renderTaskbarWindows();
    },
  };
  state.windows.set(winId, record);

  el.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.win-ctrl-btn')) focusWindow(winId);
  });
  titlebar.addEventListener('dblclick', (e) => {
    if (!e.target.closest('button')) {
      el.classList.toggle('is-maximized');
      syncMaximizedState();
    }
  });

  // Pointer drag on titlebar
  titlebar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button') || el.classList.contains('is-maximized')) return;
    try { titlebar.setPointerCapture(e.pointerId); } catch {}
    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = parseFloat(el.style.left) || 0;
    const origTop = parseFloat(el.style.top) || 0;
    let dragging = false;

    const onMove = (ev) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        dragging = true;
        windowLayerEl.classList.add('is-dragging');
      }
      const nl = Math.max(-el.offsetWidth + 90, Math.min(window.innerWidth - 90, origLeft + (ev.clientX - startX)));
      const nt = Math.max(0, Math.min(windowLayerEl.clientHeight - 44, origTop + (ev.clientY - startY)));
      el.style.left = `${nl}px`;
      el.style.top = `${nt}px`;
    };
    const onUp = () => {
      windowLayerEl.classList.remove('is-dragging');
      titlebar.removeEventListener('pointermove', onMove);
      titlebar.removeEventListener('pointerup', onUp);
      titlebar.removeEventListener('pointercancel', onUp);
      titlebar.removeEventListener('lostpointercapture', onUp);
    };
    titlebar.addEventListener('pointermove', onMove);
    titlebar.addEventListener('pointerup', onUp);
    titlebar.addEventListener('pointercancel', onUp);
    titlebar.addEventListener('lostpointercapture', onUp);
  });

  // Pointer resize on bottom-right corner
  resizeHandle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    try { resizeHandle.setPointerCapture(e.pointerId); } catch {}
    windowLayerEl.classList.add('is-dragging');
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = el.offsetWidth;
    const origH = el.offsetHeight;

    const onMove = (ev) => {
      el.style.width = `${Math.min(windowLayerEl.clientWidth-el.offsetLeft,Math.max(320,origW+ev.clientX-startX))}px`;
      el.style.height = `${Math.min(windowLayerEl.clientHeight-el.offsetTop,Math.max(240,origH+ev.clientY-startY))}px`;
    };
    const onUp = () => {
      windowLayerEl.classList.remove('is-dragging');
      resizeHandle.removeEventListener('pointermove', onMove);
      resizeHandle.removeEventListener('pointerup', onUp);
      resizeHandle.removeEventListener('pointercancel', onUp);
      resizeHandle.removeEventListener('lostpointercapture', onUp);
    };
    resizeHandle.addEventListener('pointermove', onMove);
    resizeHandle.addEventListener('pointerup', onUp);
    resizeHandle.addEventListener('pointercancel', onUp);
    resizeHandle.addEventListener('lostpointercapture', onUp);
  });

  focusWindow(winId);
  return record;
}

// Shared context passed into built-in Windows apps
const appContext = {
  confirmSaveAs,
  getCatalog: () => state.catalog,
  getInstalledMap: () => state.installed,
  installedItems: () => (launcher?.items() ?? craftItems()).filter(item => item.installed && !item.legacy),
  getReleaseCache: () => state.releases,
  getCapabilitiesMap: () => state.capabilities,
  syncState,
  installAppById,
  uninstallAppById,
  checkAllUpdates,
  launchCraftApp,
  openAppDetailsDialog,
  askConfirmDialog,
  askPromptDialog,
  handlersFor,
  openFile,
  chooseHandler,
  openFileWith: (handler, source) => handler.open(source),
  closeWindows,
  setTheme: applyTheme,
  openLegalWindow: (tabId = 'impressum') => launchSystemApp('sys-legal', { tabId }),
  eraseAllBrowserData: async () => {
    // Open windows could write again right after the deletion.
    for (const winId of [...state.windows.keys()]) closeWindowForce(winId);
    forgetRecents();
    // A problem here must not stop the deletion itself.
    await workspace.forget(true).catch(() => {});
    for (;;) {
      const left = await eraseAllLocalBrowserStorage();
      if (!left.length) break;
      if (!await askConfirmDialog(t('Nicht alles wurde gelöscht'), t('Das ist noch da:') + '\n' + left.map((name) => '• ' + t(name)).join('\n') + '\n\n' +
        t('Schließe andere Tabs mit dem Desktop und versuche es erneut.'), { ok: 'Erneut versuchen', translated: true })) break;
    }
    applyTheme('system');
    showClock(true);
    location.reload();
  },
  notifyExplorerRefresh: () => {
    for (const fn of state.explorerRefreshes) fn().catch(() => {});
  },
  // Right-click menu of the explorer. Programs add entries only while installed.
  showFileMenu: (entries, x, y) => showMenu(entries.map((entry) => {
    if (entry) return buildMenuItem(entry.label, false, entry.run);
    const sep = document.createElement('hr');
    sep.setAttribute('aria-hidden', 'true');
    return sep;
  }), x, y),
  programMenu: async (items) => (await import('./extras/library.js')).menuFor(items),
  runProgramMenu: async (entry, files) => {
    const { launch } = await import('./extras/library.js');
    return launch(entry.item, extrasContext(), null, { menu: entry.menu, files });
  },
  openNotesForFile: (name, text, saveCallback) => {
    const sys = SYSTEM_APPS.find((s) => s.id === 'sys-notes');
    const win = createWindow({ title: `Notizen — ${name}`, iconUrl: sys.iconUrl, iconKey: sys.id, width: 720, height: 500 });
    renderNotesApp(win.content, appContext, { name, text, saveCallback }, win);
  },
  openVersions: async (file) => {
    const { renderVersions } = await import('./versions-window.js');
    const win = createWindow({ title: `Versionen — ${file.name}`, iconUrl: SYSTEM_APPS[0].iconUrl, iconKey: SYSTEM_APPS[0].id, width: 760, height: 520 });
    const api = renderVersions(win.content, file, appContext);
    state.explorerRefreshes.add(api.refresh);
    win.cleanup = () => { state.explorerRefreshes.delete(api.refresh); api.cleanup(); };
  },
  openBuiltinImageViewer: (name, bytes, assocAppId) => {
    const win = createWindow({ title: `Bildvorschau — ${name}`, iconUrl: SYSTEM_APPS[0].iconUrl, iconKey: SYSTEM_APPS[0].id, width: 680, height: 500 });
    win.cleanup = renderImageViewerApp(win.content, name, bytes, assocAppId, appContext);
  },
};

// The App-Center opens at the wanted section, also when it is open already.
async function openCenter(section='discover',query=''){
  startMenuEl.hidePopover?.();
  const sys=SYSTEM_APPS.find(s=>s.id==='sys-settings');
  const win=createWindow({title:sys.name,iconUrl:sys.iconUrl,iconKey:sys.id,width:920,height:640,singletonKey:'settings'});
  win.wanted=section;
  if(win.center){if(query)win.center.setSearch(query);else win.center.show(section);return win;}
  if(win.initialized)return win;
  win.initialized=true;
  const message=document.createElement('div');
  message.className='app-opening';
  message.textContent='App-Center wird geladen …';
  win.content.append(message);
  try{
    const [{renderAppCenter}]=await Promise.all([import('./app-center.js'),launcherReady]);
    if(!state.windows.has(win.id))return;
    win.center=renderAppCenter(win.content,{...appContext,launcher,extras:extrasContext,notify:notifyStartup});
    win.refreshSettings=win.center.refresh;
    if(query)win.center.setSearch(query);else win.center.show(win.wanted);
  }catch(err){message.textContent=err.message;win.initialized=false;}
  return win;
}
byId('extensions-all').onclick=()=>openCenter('discover');
let ownPrograms=()=>[];
const launcherReady=import('./extras/launcher.js').then(({setupLauncher})=>{
  launcher=setupLauncher({
    systems:SYSTEM_APPS,crafts:craftItems,openSystem:launchSystemApp,ownPrograms:()=>ownPrograms(),
    refreshCrafts:checkInstalledUpdates,showDetails:openProgramDetails,openCenter,
    hideMenu:()=>startMenuEl.hidePopover?.(),notify:notifyStartup,menu:showMenu,menuItem:buildMenuItem,dock,
    separator:()=>{const hr=document.createElement('hr');hr.setAttribute('aria-hidden','true');return hr;},
    context:extrasContext,
  });
});
document.addEventListener('desktop-programs',()=>launcherReady.then(()=>launcher.refresh()).catch(()=>{}));
// A symbol was exchanged: desktop, dock, menus and open windows follow.
function renderIcons() {
  for (const button of document.querySelectorAll('#desktop-icons button')) {
    const item = SYSTEM_APPS.find(app => app.id === button.dataset.appId);
    if (item) button.querySelector('img').src = item.iconUrl;
  }
  for (const win of state.windows.values()) {
    const key = win.iconKey ?? dockKey(win);
    const item = [...SYSTEM_APPS, ...(launcher?.items() ?? [])].find(entry => (entry.key ?? entry.id) === key);
    if (!item) continue;
    win.iconUrl = item.iconUrl;
    setIcon(win.el.querySelector('.win-title-icon'), win.iconUrl);
  }
}
document.addEventListener('desktop-icons',()=>{
  renderStartMenu();
  renderIcons();
  document.dispatchEvent(new Event('desktop-items'));
});
document.addEventListener('desktop-items',()=>{
  if(!programsReady)return;
  renderDock();
  renderCounts();
  for (const win of state.windows.values()) {
    win.refreshSettings?.();
    win.refreshSidebar?.();
  }
});
startMenuEl.addEventListener('toggle',event=>{if(event.newState==='open')launcherReady.then(()=>launcher.opened()).catch(()=>{});});

// Desktop functions an installed program may request. The library checks each
// request against the permissions the user granted when installing.
async function storageRoot(){
  const ready=await workspaceReady;
  const folder=workspace.active;
  const root=folder||(ready?await getWorkspaceRootHandle():null);
  if(!root)throw Error('Speicher nicht verfügbar.');
  workspace.assertAttached(folder);
  return root;
}
let refreshTimer;
function refreshing(place){
  return {free:place.free,async write(path,bytes){
    await place.write(path,bytes);
    clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>appContext.notifyExplorerRefresh(),300);
  }};
}
function programFolder(name){
  return {
    async list(){
      const root=await storageRoot();
      try{
        const dir=await root.getDirectoryHandle(name);
        const names=[];
        for await(const entry of dir.values())if(entry.kind==='file')names.push(entry.name);
        return names.sort();
      }catch(e){if(e.name==='NotFoundError')return [];throw e;}
    },
    async read(file){return new Uint8Array(await readFileBytes(await storageRoot(),[name],file));},
    async write(file,bytes,replace){
      const root=await storageRoot();
      if(!replace)await confirmSaveAs(root,[name],file,appContext);
      await writeFileBytes(root,[name],file,bytes);
      appContext.notifyExplorerRefresh();
    },
    async place(){return refreshing(newFilesIn(await storageRoot(),[name]));},
  };
}
const programHost={
  folder:programFolder,
  pick:appName=>openExplorerFilePickerDialog({name:appName}),
  assistant:(context,win)=>loadPrograms().then(({programs,programGuide})=>new Promise(resolve=>{
    const shown=showCodeAssistant({...context,
      guide:context.language==='TypeScript'&&context.apps?programGuide+'\nKnown app IDs (installation required): '+programs.catalog().map(a=>a.id).join(', '):'',
      apply:text=>{if(state.windows.has(win.id))focusWindow(win.id);resolve(text);},
      cancel:()=>resolve(null)});
    if(shown===false)resolve(null);
  })),
  apps:{
    perform:(name,actions)=>loadPrograms().then(({programs})=>programs.perform(name,actions)),
    save:(name,source)=>loadPrograms().then(async({programs})=>{const stored=await programs.save(name,source);return stored?{name:stored.name}:null;}),
  },
};
function extrasContext(){
  return {createWindow,confirm:askConfirmDialog,ensureServiceWorkerReady,host:programHost,access:deviceAccess.show};
}
// "Meine Programme" are TypeScript sources; an installed program for .ts runs them.
async function openProgramSource(program,run){
  const file=program?{name:program.name+'.ts',bytes:new TextEncoder().encode(program.source),run}:null;
  const {programsFor,launch}=await import('./extras/library.js');
  // Other programs open .ts files too, only an editor may run them.
  let item=(await programsFor('programm.ts')).find(row=>row.recipe.permissions?.apps);
  if(!item){
    // Installing opens the editor already; only a chosen program is handed over.
    await launcherReady;
    item=await launcher.installEditor();
    if(!item||!file)return;
  }
  await launch(item,extrasContext(),file);
}

function launchSystemApp(sysId, opts = {}) {
  const sys = SYSTEM_APPS.find((s) => s.id === sysId);
  if (!sys) return;

  if (sysId === 'sys-explorer') {
    const win = createWindow({ title: 'Dateien', iconUrl: sys.iconUrl, iconKey: sys.id, width: 880, height: 560, singletonKey: 'explorer' });
    if (!win.initialized) {
      win.initialized = true;
      win.content.append('Ordner wird geöffnet …');
      workspaceReady.then(ready=>{
        if(!state.windows.has(win.id))return;
        if(!ready){win.content.textContent='Der Browser hat keinen lokalen Dateispeicher freigegeben.';return;}
        const api = renderExplorerApp(win.content, appContext);
        state.explorerRefreshes.add(api.refresh);
        win.refreshSidebar = api.refreshSidebar;
        win.cleanup = () => state.explorerRefreshes.delete(api.refresh);
      });
    }
    return;
  }

  if (sysId === 'sys-calc') {
    const win = createWindow({ title: 'Taschenrechner', iconUrl: sys.iconUrl, iconKey: sys.id, width: 520, height: 470, singletonKey: 'calc' });
    if (!win.initialized) {
      win.initialized = true;
      renderCalculatorApp(win.content);
    }
    return;
  }

  if (sysId === 'sys-notes') {
    const win = createWindow({ title: 'Notizen', iconUrl: sys.iconUrl, iconKey: sys.id, width: 720, height: 500, singletonKey: 'notes' });
    if (!win.initialized) {
      win.initialized = true;
      win.content.append('Notizen werden geöffnet …');
      workspaceReady.then(ready=>{
        if(!state.windows.has(win.id))return;
        if(ready)renderNotesApp(win.content,appContext,null,win);
        else win.content.textContent='Keine lokale Speicherung verfügbar.';
      });
    }
    return;
  }

  if (sysId === 'sys-settings') return openCenter();

  if (sysId === 'sys-legal') {
    const targetTab = opts.tabId || 'impressum';
    const win = createWindow({
      title: 'Impressum, Datenschutz & Lizenzen',
      iconUrl: sys.iconUrl, iconKey: sys.id,
      width: 860,
      height: 590,
      singletonKey: 'legal',
    });
    if (!win.initialized) {
      win.initialized = true;
      win.legalApi = renderLegalApp(win.content, appContext, targetTab);
    } else {
      win.legalApi?.selectTab(targetTab);
    }
  }
}

async function launchCraftApp(appId, { fileToOpen = null, onHostSave = null } = {}) {
  const app = state.catalog.find((a) => a.id === appId);
  const inst = state.installed[appId];
  if (!app || !inst) return;

  const title = fileToOpen ? `${app.name} — ${fileToOpen.name}` : `${app.name} (${inst.installedTag})`;
  async function pick(ref=null) {
    if (win.dirty && !await askConfirmDialog('Ungespeicherte Änderungen',
      'Es gibt ungespeicherte Änderungen. Trotzdem eine andere Datei öffnen?')) return;
    if (byId('pick-file-dialog').open) return;
    const picked = ref ? await resolveDocument(ref,appContext) : await openExplorerFilePickerDialog(app);
    win.updateRecent?.();
    if (!picked || !state.windows.has(win.id)) return;
    win.fileToOpen = {name:picked.name,bytes:picked.bytes,ref:picked.ref};
    win.onHostSave = picked.saveCallback;
    win.setDirty(false);
    win.setTitle(app.name+' — '+picked.name);
    if(win.hasHostBridge || acceptsDrop(appId)) await sendDocument(win);
  }
  const win = createWindow({
    title,
    iconUrl: app.iconUrl,
    appId,
    width: Math.min(1080, window.innerWidth - 60),
    height: Math.min(720, window.innerHeight - 96),
    onPickExplorerFile: () => pick(),
  });
  const splash=document.createElement('div');
  splash.className='app-opening';
  splash.setAttribute('role','status');
  const appIcon=document.createElement('img');
  appIcon.src=app.iconUrl;
  appIcon.alt='';
  splash.append(appIcon,app.name+' wird gestartet …');
  win.content.append(splash);
  win.hostPrefix = appId;
  win.installedTag = inst.installedTag;
  win.fileToOpen = fileToOpen;
  win.onHostSave = onHostSave;

  const iframe = document.createElement('iframe');
  iframe.className = 'win-iframe';
  iframe.title = title;
  // The app runs on an address of its own, see craft/host.js.
  iframe.src = craftPage(appId);
  iframe.allow = 'fullscreen; clipboard-read; clipboard-write';
  iframe.sandbox = 'allow-scripts allow-same-origin allow-downloads allow-popups';

  win.iframe = iframe;
  win.craft = connect(iframe, (message) => fromApp(win, message));
  iframe.addEventListener('craft-load', () => {
    splash.remove();
    if (acceptsDrop(appId) && win.fileToOpen && !win.hasHostBridge) sendDocument(win);
  }, { once: true });
  attachFilePage(win,app,()=>pick(),ref=>pick(ref));
  whenReady(iframe).catch(async (error) => {
    if (!state.windows.has(win.id)) return;
    closeWindowForce(win.id);
    if (error.name !== 'NotInstalled') return notifyStartup(error.message, 8000);
    // The browser may clear the storage of one address and keep the other.
    await forgetApp(appId);
    await syncState();
    if (await installAppById(appId, { autoClose: true })) await launchCraftApp(appId, { fileToOpen, onHostSave });
  });
  iframe.addEventListener('craft-api', () => learnCommands(win).catch(() => {}));
  // Some apps have no commands at all. Remember that too, the details show it.
  setTimeout(async () => {
    if (!state.windows.has(win.id) || win.craft.api || state.capabilities[appId]?.installedTag === inst.installedTag) return;
    await saveAppCapabilities(appId, await readCapabilities(appId, inst.installedTag, null));
    state.capabilities = await getCapabilitiesMap();
  }, 60000);
  win.content.insertBefore(iframe, win.content.firstChild);

  return win;
}

// Installing runs no app code: the commands are read here, from the window the user opened.
async function learnCommands(win) {
  const { appId, installedTag } = win, cached = state.capabilities[appId];
  if (!win.craft.api?.commands) return;
  win.refreshFiles();
  if (win.learning || cached?.installedTag === installedTag && cached.hasWebApi) return;
  win.learning = true;
  // The app may still be starting and report no commands yet.
  for (let attempt = 0; attempt < 40 && state.windows.has(win.id); attempt++) {
    const found = await readCapabilities(appId, installedTag, win.craft.api, win.hasHostBridge).catch(() => null);
    if (found?.commandCount > 0) {
      await saveAppCapabilities(appId, found);
      state.capabilities = await getCapabilitiesMap();
      await syncTools();
      for (const w of state.windows.values()) w.refreshSettings?.();
      return;
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  win.learning = false;
}

// ============================================================================
// Documents to and from a Craft app (its own protocol, craft-web-host)
// ============================================================================

async function sendDocument(win) {
  const doc = win.fileToOpen;
  if (!doc || win.sending === doc || win.sent === doc) return;
  win.sending=doc;
  try {
    if (win.hasHostBridge) {
      const copy=doc.bytes.slice(0);
      win.craft.toApp({type:win.hostPrefix+':open',name:doc.name,bytes:copy},[copy]);
    } else if (!acceptsDrop(win.appId) || !await win.craft.call('drop',{name:doc.name,bytes:doc.bytes}).catch(()=>false)) {
      if(win.iframe.isConnected) await askConfirmDialog('Dateiübernahme nicht verfügbar','Die App hat keine Datei angenommen. Warte, bis sie gestartet ist, und versuche es erneut.');
      return;
    }
    if (!win.iframe.isConnected || doc !== win.fileToOpen) return;
    win.sent=doc;
    remember(win.appId,doc.ref);
    win.iframe.focus();
    win.refreshFiles();
    win.updateRecent?.();
  } finally { if(win.sending===doc) win.sending=null; }
}

// Whatever an app sends is untrusted: it may only save through here.
async function fromApp(targetWin, data) {
  const [, appPrefix, kind] = /^([a-z0-9-]{1,40}):([a-z]+)$/i.exec(data?.type) || [];
  if (!kind || !state.windows.has(targetWin.id)) return;

  if (kind === 'ready') {
    targetWin.hostPrefix = appPrefix;
    targetWin.hasHostBridge = true;
    targetWin.craft.toApp({ type: `${appPrefix}:host`, version: '1', export: true });
    if (targetWin.fileToOpen) sendDocument(targetWin);
    else targetWin.refreshFiles();
    return;
  }

  if (kind === 'dirty') {
    targetWin.setDirty(data.dirty);
    return;
  }

  if (kind === 'save') {
    try {
      const savedName = String(data.name || targetWin.fileToOpen?.name || `${appPrefix}-dokument.bin`).replace(/[\\/]/g, '_').slice(0, 255);
      const isExport = Boolean(data.export) || (targetWin.appId==='wordcraft' && !data.saveAs &&
        /\.(pdf|png|txt|md)$/i.test(savedName));
      let ref=targetWin.fileToOpen?.ref;
      if (targetWin.onHostSave) {
        await targetWin.onHostSave(savedName, data.bytes);
      } else {
        const pc = workspace.active;
        if (pc && !await askConfirmDialog('Im Arbeitsordner speichern?',
          '„' + savedName + '“ in „' + pc.name + '“ speichern? Eine gleichnamige Datei wird ersetzt.')) {
          throw new Error('Speichern abgebrochen.');
        }
        workspace.assertAttached(pc);
        const ws = pc || await getWorkspaceRootHandle();
        const path=pc?[]:[targetWin.appId==='gridcraft'?'Tabellen':'Dokumente'];
        // Only files this window has saved before are replaced without asking.
        const own = targetWin.ownFiles ||= new Set();
        if (!pc && !own.has(savedName)) await confirmSaveAs(ws, path, savedName, appContext);
        own.add(savedName);
        await writeFileBytes(ws,path,savedName,data.bytes);
        ref=documentRef(ws,path,savedName);
        appContext.notifyExplorerRefresh();
      }
      if (!isExport) {
        if(ref) {
          ref={...ref,name:savedName};
          remember(targetWin.appId,ref);
        }
        targetWin.fileToOpen = { name: savedName, bytes: data.bytes,ref };
        targetWin.setDirty(false);
        targetWin.setTitle(`${state.catalog.find((a) => a.id === targetWin.appId)?.name || appPrefix} — ${savedName}`);
      }
      if (data.id !== undefined) {
        targetWin.craft.toApp({ type: `${appPrefix}:saved`, id: data.id });
      }
    } catch (err) {
      if (err?.message === 'Speichern abgebrochen.') return;
      await askConfirmDialog('Speicherfehler', `Datei konnte nicht in den lokalen Speicher geschrieben werden: ${err?.message || err}`);
    }
    return;
  }

  if (kind === 'failed') {
    await askConfirmDialog(`${appPrefix} Fehler`, String(data.error || 'Unbekannter Fehler in der WASM-App.').slice(0, 1000));
  }
}

// ============================================================================
// Calendar Flyout & Live Clock
// ============================================================================

function renderCalendarFlyout() {
  const cursor = state.calCursor;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const now = new Date();
  document.getElementById('cal-month-label').textContent = new Intl.DateTimeFormat(locale(), {
    month: 'long',
    year: 'numeric',
  }).format(cursor);

  const grid = document.getElementById('cal-grid');
  const nodes = [];
  for (let d = 1; d <= 7; d++) {
    const el = document.createElement('div');
    el.className = 'cal-head';
    // 1 January 2024 was a Monday.
    el.textContent = new Date(2024, 0, d).toLocaleDateString(locale(), { weekday: 'short' }).slice(0, 2);
    nodes.push(el);
  }
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < offset; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day is-empty';
    empty.textContent = '';
    nodes.push(empty);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const el = document.createElement('div');
    const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    el.className = `cal-day${isToday ? ' is-today' : ''}`;
    el.textContent = String(day);
    nodes.push(el);
  }
  grid.replaceChildren(...nodes);
}

function updateClock() {
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(now);
  const timeFull = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
  const dateShort = new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short' }).format(now);
  const dateLong = new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);

  byId('clock-time').textContent = timeStr;
  byId('clock-date').textContent = dateLong;
  byId('tray-time').textContent = timeStr;
  document.getElementById('tray-date').textContent = dateShort;
  document.getElementById('cal-time-large').textContent = timeFull;
  document.getElementById('cal-date-full').textContent = dateLong;
}

// ============================================================================
// Sync State & Boot Sequence
// ============================================================================

const webMcpCtrl = initWebMcpController({
  getCatalog: () => state.catalog,
  getInstalledMap: () => state.installed,
  getReleaseCache: () => state.releases,
  getCapabilitiesMapState: () => state.capabilities,
  ensureServiceWorkerReady,
  installAppById,
  uninstallAppById,
  checkAllUpdates,
  launchSystemApp,
  launchCraftAppAndWait: launchCraftApp,
  focusWindow,
  askConfirmDialog,
  findOpenAppWindow: (appId) => {
    for (const win of state.windows.values()) {
      if (win.appId === appId) return win;
    }
    return null;
  },
  reloadCapabilitiesAndSync: async () => {
    state.capabilities = await getCapabilitiesMap();
    await syncTools();
    for (const win of state.windows.values()) {
      win.refreshSettings?.();
    }
  },
  notifyExplorerRefresh: () => {
    for (const fn of state.explorerRefreshes) fn().catch(() => {});
  },
});

async function syncState() {
  [state.installed,state.releases,state.capabilities] = await Promise.all([
    getInstalledAppsMap(),getReleaseCacheMap(),getCapabilitiesMap()
  ]);

  renderCounts();
  byId('tray-storage').textContent='Speicher wird geprüft …';
  getStorageEstimate().then(est=>{
    byId('tray-storage').textContent=spaceLabel(est);
    startStorageInfoEl.textContent=spaceLabel(est);
  });

  if (programsReady) renderDock();
  else renderTaskbarWindows();
  renderStartMenu();
  for (const win of state.windows.values()) {
    win.refreshSettings?.();
  }
  for (const fn of state.explorerRefreshes) fn().catch(() => {});
  syncTools();
}

async function syncTools() {
  await webMcpCtrl.syncTools();
  if (webMcpCtrl.supported) byId('webmcp').textContent = webMcpCtrl.toolCount
    ? 'WebMCP · ' + webMcpCtrl.toolCount + ' Werkzeuge'
    : localStorage.getItem('desktop-webmcp') !== 'on' ? 'WebMCP ausgeschaltet' : 'WebMCP konnte nicht starten';
  document.dispatchEvent(new Event('desktop-access'));
}

// Wire global UI triggers
offerInstallation(document.getElementById('install-desktop'));
document.getElementById('tray-updates-btn').addEventListener('click', () => launchSystemApp('sys-settings'));
document.getElementById('tray-impressum-btn').addEventListener('click', () => launchSystemApp('sys-legal', { tabId: 'impressum' }));
document.getElementById('tray-privacy-btn').addEventListener('click', () => launchSystemApp('sys-legal', { tabId: 'privacy' }));
document.getElementById('tray-theme-btn').addEventListener('click', () => {
  const isCurrentlyDark =
    state.theme === 'dark' ||
    (state.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyTheme(isCurrentlyDark ? 'light' : 'dark');
});

document.getElementById('cal-prev').addEventListener('click', () => {
  state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() - 1, 1);
  renderCalendarFlyout();
});
document.getElementById('cal-next').addEventListener('click', () => {
  state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() + 1, 1);
  renderCalendarFlyout();
});

for (const el of document.querySelectorAll('[data-open]')) {
  el.onclick = () => launchSystemApp(el.dataset.open);
}
for (const menu of document.querySelectorAll('.menu-panel')) {
  menu.addEventListener('click', event => {
    // The access list stays open and shows what each button changed.
    if (menu.id !== 'access' && event.target.closest('button')) menu.hidePopover();
  });
}
byId('show-desktop').onclick = () => {
  const hide = [...state.windows.values()].some(w=>!w.el.classList.contains('is-minimized'));
  for (const win of state.windows.values()) win.el.classList.toggle('is-minimized', hide);
  syncMaximizedState();
  renderTaskbarWindows();
};
byId('tile-windows').onclick = arrangeWindows;
window.addEventListener('resize', fitWindows);
byId('fullscreen').hidden = !document.fullscreenEnabled;
byId('fullscreen').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild';
  byId('fullscreen').setAttribute('aria-label',label);
  byId('fullscreen').title = label;
});
function showClock(enabled) {
  byId('clock').hidden = !enabled;
  byId('toggle-clock').textContent = enabled ? 'Uhr ausblenden' : 'Uhr einblenden';
}
showClock(localStorage.getItem('desktop-clock') !== 'off');
byId('toggle-clock').onclick = () => {
  showClock(byId('clock').hidden);
  localStorage.setItem('desktop-clock',byId('clock').hidden ? 'off' : 'on');
};
startMenuEl.addEventListener('toggle', e => {
  if (e.newState === 'open') {
    startSearchEl.value = '';
    renderStartMenu();
    startSearchEl.focus();
  }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog:modal')) {
    e.preventDefault();
    startMenuEl.togglePopover();
  }
});
const wasm = typeof WebAssembly !== 'undefined';
byId('runtime-light').classList.toggle('ok',wasm);
byId('runtime').textContent = wasm ? 'WebAssembly verfügbar' : 'WebAssembly nicht verfügbar';
byId('webmcp').textContent = webMcpCtrl.supported ? 'WebMCP wird gestartet…' : 'WebMCP im Browser nicht verfügbar';

const languageSelect = byId('language');
languageSelect.addEventListener('change', () =>
  setLanguage(languageSelect.value).catch((error) => {
    languageSelect.value = getLanguage();
    notifyStartup(error.message, 6000);
  }),
);
document.addEventListener('desktop-language', () => {
  languageSelect.value = getLanguage();
  updateClock();
  renderCalendarFlyout();
});
startLanguage();
updateClock();
setInterval(updateClock, 1000);
renderCalendarFlyout();

// No browser quota checks, network updates or demo writes on the first-paint path.
state.catalog=FALLBACK_CATALOG.map(withOwnIcon);
bindDesktop();
renderStartMenu();
let programLoader;
function loadPrograms(){
  return programLoader ||= import('./programs.js').then(({setupPrograms,programGuide})=>{
    const programs=setupPrograms({state,systems:SYSTEM_APPS,openProgram:(program,run)=>openProgramSource(program,run).catch(e=>notifyStartup(e.message,6000)),launchCraftApp,launchSystemApp,focusWindow,confirm:askConfirmDialog,ask:askPromptDialog});
    return {programs,programGuide};
  }).catch(err=>{programLoader=null;throw err;});
}
byId('create-program').onclick=()=>{startMenuEl.hidePopover?.();openProgramSource(null,false).catch(e=>notifyStartup(e.message,6000));};
startMenuEl.addEventListener('toggle',event=>{
  if(event.newState==='open')loadPrograms().then(async({programs})=>{ownPrograms=programs.entries;await programs.refresh();launcher?.render();}).catch(()=>{byId('my-programs').textContent='Programme nicht verfügbar.';});
});
const showCodeAssistant=setupAssistant({state,focusWindow,launchCraftApp,installAppById});
setupVoice({state,systems:SYSTEM_APPS,launchSystemApp,launchCraftApp,focusWindow});
const folderChanged=async()=>{for(const fn of state.explorerRefreshes)await fn().catch(()=>{});return true;};
const deviceAccess=setupAccess({
  folderChanged,
  detachFolder:async()=>{
    const id=workspace.id;
    await workspace.forget();
    if(id)forgetRecents(id);
    await folderChanged();
  },
  agentTools:()=>webMcpCtrl.toolCount,
  setAgents:async on=>{
    localStorage.setItem('desktop-webmcp',on?'on':'off');
    await syncTools();
  },
});
const workspaceReady=Promise.all([workspace.restore().catch(()=>{}),ensureDemoWorkspace()])
  .then(()=>true).catch(()=>false);
const writeDrafts=()=>Promise.allSettled([...state.windows.values()].map(win=>win.flush?.()));
const authenticated=watchSession(async()=>{
  await writeDrafts();
  return !state.windows.size || askConfirmDialog('Sperren und abmelden?',
    'Alle offenen Fenster werden geschlossen. Speichere vorher deine Änderungen.',{ok:'Sperren'});
},async offline=>{
  await writeDrafts();
  return offline?state.windows.size>0:[...state.windows.values()].some(win=>win.dirty);
});
document.dispatchEvent(new Event('desktop-ready'));
const pending=document.body.dataset.pending;
delete document.body.dataset.pending;
if(pending){
  notifyStartup('');
  const item=[...SYSTEM_APPS,...state.catalog].find(a=>a.id===pending);
  if(item)activate(item);
  else if(pending!=='voice-trigger')byId(pending)?.click();
  else notifyStartup('Das Mikrofon ist bereit. Zum Diktieren erneut antippen.',3500);
}
ensureServiceWorkerReady().catch(()=>{});
loadOfficialCatalog().then(catalog=>{
  state.catalog=catalog.map(withOwnIcon);
  renderStartMenu();
  if(programsReady)syncTools();
});
byId('version').textContent=VERSION;
// ?install=… opens the review of a program. Nothing is installed by a link alone.
const installLink=new URLSearchParams(location.search).get('install');
if(installLink!==null)history.replaceState(null,'','/');
async function openInstallLink(){
  const source=linkSource(installLink);
  if(!source)return notifyStartup('Dieser Installationslink ist ungültig. Links öffnen nur Programme aus der Programmliste.',8000);
  const win=await openCenter('add');
  await win?.center?.install(source);
}
(async function boot() {
  if(!await authenticated)return;
  const former=await removeFormerApps().catch(()=>[]);
  if(former.length)showDecision('Craft-Apps laufen jetzt getrennt vom Desktop. Bitte einmal neu installieren: '+former.join(', ')+'. Deine Dateien sind noch da.','App-Center öffnen',()=>{
    byId('decision-notice').hidden=true;
    openCenter('discover');
  });
  await syncState();
  // Extensions and dock follow the stored installations.
  programsReady=true;
  await launcherReady;
  await launcher.refresh().catch(()=>{renderDock();renderCounts();});
  const app=state.catalog.find(a=>a.id===queuedProgram);
  queuedProgram=null;
  notifyStartup('');
  if(app) activate(app);
  // Blocks in the program list also reach programs that are only started from the dock.
  if(launcher.items().some(item=>item.installed&&item.kind!=='craft'))launcher.opened();
  const ready=await workspaceReady;
  if(installLink!==null)return await openInstallLink();
  if(!state.windows.size && !app) {
    if(!ready)launchSystemApp('sys-settings');
    else if(workspace.saved && !workspace.active)launchSystemApp('sys-explorer');
  }
})().catch(error=>{
  delete document.documentElement.dataset.dock;
  byId('runtime-light').classList.remove('ok');
  notifyStartup('Start fehlgeschlagen. Bitte neu laden. '+error.message);
});
