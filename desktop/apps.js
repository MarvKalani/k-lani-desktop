import {documentRef,forgetRecents} from './recent.js';
import { locale } from './i18n.js';
import { workspace } from './workspace.js';
import { countVersions, folderState, switchFolder } from './versions.js';
import {
  createFolder,
  deleteEntry,
  getWorkspaceRootHandle,
  listDirectory,
  newFilesIn,
  readFileBytes,
  readSelection,
  renameFileEntry,
  writeFileBytes,
} from './opfs.js';

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** i;
  return `${val >= 10 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

// Why the browser refused a file action, in plain words.
export function problemText(error) {
  if (error.name === 'TypeError' && /name/i.test(error.message)) return 'Dieser Name ist nicht erlaubt.';
  return {
    TypeMismatchError: 'Der Name ist bereits durch eine Datei oder einen Ordner belegt.',
    NotFoundError: 'Nicht gefunden. Der Eintrag wurde verschoben oder gelöscht.',
    NotAllowedError: 'Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.',
    QuotaExceededError: 'Nicht genug Speicherplatz.',
    NoModificationAllowedError: 'Die Datei wird gerade an anderer Stelle verwendet.',
  }[error.name] || error.message;
}

const versionWarning = (count) => (count ? '\nFrühere Versionen, die mit gelöscht werden: ' + count : '');

export function formatDate(ts) {
  if (!ts) return '—';
  return new Intl.DateTimeFormat(locale(), {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(ts));
}

// Use the full target directory for name checks, regardless of the visible filter.
async function targetExists(root, path, name) {
  if (!name || /[\\/]/.test(name) || name.length>255) throw new Error('Ungültiger Dateiname.');
  const items = await listDirectory(root,path).catch(err=>{
    if (err.name==='NotFoundError') return [];
    throw err;
  });
  return items.some(entry => entry.name.toLowerCase() === name.toLowerCase());
}

export async function confirmSaveAs(root,path,name,ctx) {
  if (await targetExists(root, path, name) &&
      !await ctx.askConfirmDialog('Datei ersetzen?', '„' + name + '“ ist bereits vorhanden. Überschreiben?')) {
    throw new Error('Speichern abgebrochen.');
  }
}

function getExt(name) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function getFileTypeLabel(item) {
  if (item.kind === 'directory') return 'Dateiordner';
  const ext = getExt(item.name);
  if (!ext) return 'Datei';
  return `${ext.toUpperCase()}-Datei`;
}

// ============================================================================
// 1. Windows Explorer
// ============================================================================

export function renderExplorerApp(container, ctx) {
  const state = {
    sourceLabel: 'Browser',
    rootHandle: null,
    path: [],
    items: [],
    selected: null,
    filter: '',
    sortCol: 0,
    sortDir: 'ascending',
  };

  const rootEl = document.createElement('div');
  rootEl.className = 'explorer-shell';

  const toolbar = document.createElement('div');
  toolbar.className = 'explorer-toolbar';

  const upBtn = document.createElement('button');
  upBtn.type = 'button';
  upBtn.className = 'win-btn';
  upBtn.textContent = '↑ Hoch';

  const pathDisplay = document.createElement('div');
  pathDisplay.className = 'explorer-path';
  pathDisplay.translate = false;
  pathDisplay.setAttribute('role', 'status');

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'win-input explorer-search';
  searchInput.placeholder = 'Ordner durchsuchen…';
  searchInput.setAttribute('aria-label', 'Dateien im aktuellen Ordner filtern');

  const newFolderBtn = document.createElement('button');
  newFolderBtn.type = 'button';
  newFolderBtn.className = 'win-btn';
  newFolderBtn.textContent = '+ Ordner';

  const newFileBtn = document.createElement('button');
  newFileBtn.type = 'button';
  newFileBtn.className = 'win-btn';
  newFileBtn.textContent = '+ Datei';

  const uploadBtn = document.createElement('button');
  uploadBtn.type = 'button';
  uploadBtn.className = 'win-btn';
  uploadBtn.textContent = 'Hochladen';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.multiple = true;
  fileInput.hidden = true;

  const mountLocalBtn = document.createElement('button');
  mountLocalBtn.type = 'button';
  mountLocalBtn.className = 'win-btn';
  mountLocalBtn.textContent = 'Ordner verbinden';
  mountLocalBtn.classList.add('win-btn-primary');
  mountLocalBtn.hidden = !workspace.supported;
  const locationBar = document.createElement('div');
  locationBar.className = 'location-bar';
  const locationInfo = document.createElement('span');
  locationInfo.setAttribute('role','status');
  const resumeBtn = document.createElement('button');
  const detachBtn = document.createElement('button');
  resumeBtn.className = detachBtn.className = 'win-btn';
  detachBtn.textContent = 'Trennen';
  locationBar.append(locationInfo,resumeBtn,mountLocalBtn,detachBtn);

  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.className = 'win-btn';
  refreshBtn.textContent = '↻';
  refreshBtn.setAttribute('aria-label', 'Aktualisieren');

  const newBtn = document.createElement('button');
  newBtn.type = 'button';
  newBtn.className = 'win-btn win-btn-primary explorer-new';
  newBtn.textContent = '＋ Neu';
  newBtn.addEventListener('click', () => {
    const box = newBtn.getBoundingClientRect();
    ctx.showFileMenu([
      { label: 'Neue Textdatei', run: () => newFileBtn.click() },
      { label: 'Neuer Ordner', run: () => newFolderBtn.click() },
      { label: 'Hochladen', run: () => uploadBtn.click() },
      { label: 'Aktualisieren', run: () => refreshBtn.click() },
    ], box.left, box.bottom);
  });
  upBtn.classList.add('explorer-up');
  for (const btn of [newFolderBtn, newFileBtn, uploadBtn, refreshBtn]) btn.classList.add('explorer-wide');

  toolbar.append(upBtn, pathDisplay, searchInput, newFolderBtn, newFileBtn, uploadBtn, refreshBtn, newBtn, fileInput);

  const body = document.createElement('div');
  body.className = 'explorer-body';

  const sidebar = document.createElement('nav');
  sidebar.className = 'explorer-sidebar';
  sidebar.setAttribute('aria-label', 'Schnellzugriff');

  const mainPane = document.createElement('div');
  mainPane.className = 'explorer-main';

  const tableScroll = document.createElement('div');
  tableScroll.className = 'explorer-table-wrap';
  tableScroll.setAttribute('role', 'region');
  tableScroll.setAttribute('aria-label', 'Dateiliste');
  tableScroll.tabIndex = 0;

  const table = document.createElement('table');
  table.className = 'win-table';
  table.id = `explorer-table-${Math.random().toString(36).slice(2, 8)}`;

  const caption = document.createElement('caption');
  caption.className = 'visually-hidden';
  caption.textContent = 'Dateien und Ordner im aktuellen Arbeitsverzeichnis';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const cols = [
    { label: 'Name', type: 'text' },
    { label: 'Typ', type: 'text' },
    { label: 'Größe', type: 'number' },
    { label: 'Geändert', type: 'number' },
    { label: 'Aktionen', type: 'none' },
  ];

  cols.forEach((col, idx) => {
    const th = document.createElement('th');
    th.scope = 'col';
    if (col.type !== 'none') {
      th.dataset.type = col.type;
      if (idx === 0) th.setAttribute('aria-sort', 'ascending');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('commandfor', table.id);
      btn.setAttribute('command', '--sort');
      btn.setAttribute('aria-description', 'Sortierbar');
      btn.textContent = col.label;
      th.appendChild(btn);
    } else {
      th.textContent = col.label;
    }
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);

  const tbody = document.createElement('tbody');
  table.append(caption, thead, tbody);
  tableScroll.appendChild(table);

  const statusLine = document.createElement('div');
  statusLine.className = 'explorer-statusbar';
  const sortLiveStatus = document.createElement('span');
  sortLiveStatus.className = 'visually-hidden';
  sortLiveStatus.setAttribute('role', 'status');
  const infoText = document.createElement('span');
  infoText.setAttribute('role', 'status');
  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'win-btn win-btn-sm';
  doneBtn.textContent = 'Fertig';
  doneBtn.hidden = true;
  doneBtn.addEventListener('click', () => setSelecting(false));
  statusLine.append(infoText, doneBtn, sortLiveStatus);

  mainPane.append(tableScroll, statusLine);
  body.append(sidebar, mainPane);
  rootEl.append(locationBar,toolbar, body);
  container.replaceChildren(rootEl);

  const collator = new Intl.Collator(locale(), { numeric: true, sensitivity: 'base' });

  function renderLocation() {
    const {saved,active,supported} = workspace;
    mountLocalBtn.textContent = saved ? 'Ordner wechseln' : 'Ordner verbinden';
    resumeBtn.hidden = !saved || state.rootHandle === active;
    resumeBtn.textContent = active ? 'Zum Arbeitsordner' : 'Erneut verbinden';
    detachBtn.hidden = !saved;
    locationInfo.textContent = !supported ? 'Lokaler Browserspeicher · Ordnerzugriff benötigt Chrome oder Edge.'
      : active ? 'Arbeitsordner · ' + active.name
      : saved ? 'Zugriff bestätigen · ' + saved.name
      : 'Eigenen Arbeitsordner auf diesem Gerät merken';
  }

  function renderSidebar() {
    const quickLinks = [
      { label: 'Browserspeicher', path: [], opfs: true },
      { label: '📄 Dokumente', path: ['Dokumente'], opfs: true },
      { label: '📊 Tabellen', path: ['Tabellen'], opfs: true },
      { label: '🖼️ Bilder', path: ['Bilder'], opfs: true },
      { label: '📝 Notizen', path: ['Notizen'], opfs: true },
    ];
    const nodes = [];
    const heading = document.createElement('div');
    heading.className = 'explorer-side-title';
    heading.textContent = 'Schnellzugriff';
    nodes.push(heading);

    for (const q of quickLinks) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'explorer-side-btn';
      btn.textContent = q.label;
      // These are real folder names.
      btn.translate = !q.path.length;
      btn.addEventListener('click', async () => {
        state.rootHandle = await getWorkspaceRootHandle();
        state.sourceLabel = 'Browser';
        state.path = [...q.path];
        await reload();
      });
      nodes.push(btn);
    }

    const appsHeading = document.createElement('div');
    appsHeading.className = 'explorer-side-title';
    appsHeading.textContent = 'Installierte Apps';
    nodes.push(appsHeading);

    const installed = ctx.installedItems();
    if (!installed.length) {
      const empty = document.createElement('p');
      empty.className = 'explorer-side-hint';
      empty.textContent = 'Noch keine App installiert.';
      nodes.push(empty);
    } else {
      for (const item of installed) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'explorer-side-btn';
        btn.textContent = item.version ? `▶ ${item.name} (${item.version})` : `▶ ${item.name}`;
        btn.addEventListener('click', item.run);
        nodes.push(btn);
      }
    }

    sidebar.replaceChildren(...nodes);
  }

  function applySortRows() {
    const rows = [...tbody.rows];
    const factor = state.sortDir === 'ascending' ? 1 : -1;
    rows.sort((a, b) => {
      const aDir = a.dataset.kind === 'directory' ? 0 : 1;
      const bDir = b.dataset.kind === 'directory' ? 0 : 1;
      if (aDir !== bDir) return aDir - bDir;
      const cellA = a.cells[state.sortCol];
      const cellB = b.cells[state.sortCol];
      const valA = cellA.dataset.value ?? cellA.textContent.trim();
      const valB = cellB.dataset.value ?? cellB.textContent.trim();
      const colType = thead.rows[0].cells[state.sortCol].dataset.type;
      return factor * (colType === 'number' ? Number(valA) - Number(valB) : collator.compare(valA, valB));
    });
    for (const row of rows) {
      if (typeof tbody.moveBefore === 'function') tbody.moveBefore(row, null);
      else tbody.appendChild(row);
    }
  }

  function handleSortButton(button) {
    const th = button.closest('th');
    const nextDir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const h of thead.rows[0].cells) h.removeAttribute('aria-sort');
    th.setAttribute('aria-sort', nextDir);
    state.sortCol = th.cellIndex;
    state.sortDir = nextDir;
    applySortRows();
    sortLiveStatus.textContent = `Sortiert nach ${button.textContent.trim()}, ${nextDir}`;
  }

  table.addEventListener('command', (ev) => {
    if (ev.command === '--sort' && ev.source) handleSortButton(ev.source);
  });
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    thead.querySelectorAll('button[command="--sort"]').forEach((btn) => {
      btn.addEventListener('click', () => handleSortButton(btn));
    });
  }

  function fileSource(name) {
    // Bind saves to the actual origin of the document, even after navigation.
    const root = state.rootHandle;
    const pc = root === workspace.active ? root : null;
    const path = [...state.path];
    const confirmed = new Set([name]);
    return {
      ref: documentRef(root,path,name),
      read: () => readFileBytes(root,path,name),
      async saveBack(newName,bytes) {
        workspace.assertAttached(pc);
        const target = newName || name;
        if (!confirmed.has(target)) await confirmSaveAs(root,path,target,ctx);
        confirmed.add(target);
        await writeFileBytes(root,path,target,bytes);
        ctx.notifyExplorerRefresh();
        return target;
      },
      beside: besideHere(root,path,pc),
    };
  }

  // Lets a program put new files into the folder a file was opened from.
  function besideHere(root,path,pc) {
    const place = newFilesIn(root,path,() => workspace.assertAttached(pc));
    let timer;
    return {
      free: place.free,
      async write(target,bytes) {
        await place.write(target,bytes);
        clearTimeout(timer);
        timer = setTimeout(() => ctx.notifyExplorerRefresh(),300);
      },
    };
  }

  function selectRow(tr, item, { toggle = false, range = false } = {}) {
    const rows = [...tbody.rows];
    if (range && state.anchorRow?.isConnected) {
      const [from,to] = [rows.indexOf(state.anchorRow),rows.indexOf(tr)].sort((a,b) => a-b);
      rows.forEach((row,i) => row.classList.toggle('is-selected',i>=from && i<=to));
    } else {
      if (!toggle) for (const row of rows) row.classList.remove('is-selected');
      tr.classList.toggle('is-selected',toggle ? undefined : true);
      state.anchorRow = tr;
    }
    for (const row of rows) row.setAttribute('aria-selected',String(row.classList.contains('is-selected')));
    state.selected = item;
  }
  const selection = () => [...tbody.rows].filter((row) => row.classList.contains('is-selected'))
    .map((row) => state.items.find((item) => item.name === row.dataset.name)).filter(Boolean);

  async function openRowMenu(e, tr, item) {
    e.preventDefault();
    if (!tr.classList.contains('is-selected')) selectRow(tr,item);
    const items = selection();
    const box = (e.currentTarget === tr ? tr : e.currentTarget).getBoundingClientRect();
    const [x,y] = e.clientX || e.clientY ? [e.clientX,e.clientY] : [box.left+40,box.bottom];
    const root = state.rootHandle, path = [...state.path], pc = root === workspace.active ? root : null;
    const single = items.length === 1 && item.kind === 'file';
    const lone = items.length === 1 && item.kind === 'directory';
    const [programs, handlers, versions] = await Promise.all([
      ctx.programMenu(items).catch(() => []),
      single ? ctx.handlersFor(item.name).then((h) => h.exact).catch(() => []) : [],
      lone ? folderState(root,path,item.name).catch(() => null) : null,
    ]);
    const row = (cls) => tr.querySelector('[data-action="' + cls + '"]');
    const entries = [];
    if (items.length === 1) entries.push({ label: 'Öffnen', run: () => openItem(item) });
    for (const handler of handlers) entries.push({ label: 'Mit ' + handler.name + ' öffnen', run: async () => {
      try { await ctx.openFileWith(handler, sourceOf(item)); } catch (error) { infoText.textContent = error.message; }
    } });
    for (const entry of programs) {
      entries.push({ label: entry.label, run: async () => {
        try {
          infoText.textContent = 'Wird an ' + entry.item.name + ' übergeben …';
          const files = await readSelection(root,path,items,entry.maxBytes);
          const beside = besideHere(root,path,pc);
          await ctx.runProgramMenu(entry,files.map((f,i) => ({ ...f, beside: i ? undefined : beside })));
          infoText.textContent = '';
        } catch (error) { infoText.textContent = error.message; }
      } });
    }
    if (items.length === 1) {
      entries.push(null);
      if (item.kind === 'file') {
        entries.push({ label: 'Mit anderer App öffnen …', run: () => row('with').click() });
        entries.push({ label: 'Herunterladen', run: () => row('download').click() });
        entries.push({ label: 'Umbenennen …', run: () => row('rename').click() });
        entries.push({ label: 'Frühere Versionen …', run: () => ctx.openVersions({ root, path, name: item.name }) });
      }
      if (versions?.possible && !versions.above) entries.push({
        label: versions.on ? 'Versionen im Ordner ausschalten' : 'Versionen im Ordner einschalten',
        run: () => switchVersions(root, path, item.name, !versions.on),
      });
      entries.push({ label: 'Löschen …', run: () => row('delete').click() });
    }
    if (narrow() && !state.selecting && state.items.length > 1) entries.push(null, { label: 'Mehrere auswählen', run: () => setSelecting(true) });
    if (!entries.length) entries.push({ label: 'Keine Aktion für diese Auswahl', run: () => {} });
    ctx.showFileMenu(entries,x,y);
  }

  async function switchVersions(root, path, name, on) {
    try {
      if (!await ctx.askConfirmDialog(on ? 'Frühere Versionen behalten?' : 'Keine neuen Versionen mehr?', on
        ? 'Beim Speichern einer Datei in „' + name + '“ und allen Unterordnern bleibt der vorherige Stand in diesem Browser erhalten. Du findest ihn über das Menü der Datei unter „Frühere Versionen“.'
        : 'Für Dateien in „' + name + '“ werden keine neuen Versionen mehr behalten. Die vorhandenen bleiben.', { ok: on ? 'Einschalten' : 'Ausschalten' })) return;
      await switchFolder(root, path, name, on);
      ctx.notifyExplorerRefresh();
    } catch (error) { showProblem(problemText(error)); }
  }

  const sourceOf = (item) => ({ ...fileSource(item.name), name: item.name, size: item.size });
  async function openItem(item) {
    try {
      if (item.kind === 'directory') {
        state.path = [...state.path, item.name];
        await reload();
      } else await ctx.openFile(sourceOf(item));
    } catch (error) { infoText.textContent = error.message; }
  }

  // Same limit as the container query in styles.css.
  const narrow = () => rootEl.clientWidth <= 560;
  function setSelecting(on) {
    state.selecting = on;
    doneBtn.hidden = !on;
    if (!on) for (const row of tbody.rows) { row.classList.remove('is-selected'); row.setAttribute('aria-selected', 'false'); }
    showCount();
  }
  // A failed action stays readable for a while, even if the list is refreshed.
  let problem = '', problemTimer;
  function showProblem(text) {
    clearTimeout(problemTimer);
    problem = text;
    if (text) problemTimer = setTimeout(() => showProblem(''), 10000);
    showCount();
  }
  // Runs a file action, shows why it failed and renews the list. An action that
  // changed nothing returns false.
  async function attempt(action) {
    showProblem('');
    try {
      if (await action() === false) return;
    } catch (error) { showProblem(problemText(error)); }
    await reload().catch((error) => showProblem(problemText(error)));
  }
  function showCount() {
    if (problem) {
      infoText.textContent = problem;
      return;
    }
    if (state.selecting) {
      infoText.textContent = selection().length + ' ausgewählt · Aktionen über ⋯';
      return;
    }
    const count = tbody.rows.length;
    infoText.textContent = `${count} ${count === 1 ? 'Element' : 'Elemente'} · ${state.rootHandle === workspace.active ? 'Auf diesem Gerät' : 'Im Browser'}`;
  }

  function renderRows() {
    const query = state.filter.trim().toLowerCase();
    const visible = state.items.filter((it) => !query || it.name.toLowerCase().includes(query));

    const trs = visible.map((item) => {
      const tr = document.createElement('tr');
      tr.dataset.kind = item.kind;
      tr.dataset.name = item.name;
      tr.tabIndex = 0;

      const tdName = document.createElement('td');
      tdName.dataset.value = item.name;
      const iconSpan = document.createElement('span');
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = item.kind === 'directory' ? '📁 ' : '📄 ';
      if (item.kind === 'directory') {
        iconSpan.textContent = '';
        iconSpan.className = 'row-folder';
      }
      // In narrow windows the name opens the entry; wide rows open on double click.
      const nameSpan = document.createElement('button');
      nameSpan.type = 'button';
      nameSpan.className = 'row-name';
      nameSpan.tabIndex = -1;
      nameSpan.textContent = item.name;
      nameSpan.translate = false;
      nameSpan.addEventListener('click', (e) => {
        if (!narrow() || state.selecting || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.stopPropagation();
        openItem(item);
      });
      tdName.append(iconSpan, nameSpan);

      const tdType = document.createElement('td');
      tdType.textContent = getFileTypeLabel(item);

      const tdSize = document.createElement('td');
      tdSize.dataset.value = String(item.size || 0);
      tdSize.textContent = item.kind === 'directory' ? '—' : formatBytes(item.size);

      const tdDate = document.createElement('td');
      tdDate.dataset.value = String(item.lastModified || 0);
      tdDate.textContent = formatDate(item.lastModified);

      const tdActions = document.createElement('td');
      tdActions.className = 'explorer-row-actions';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'win-btn win-btn-sm';
      openBtn.textContent = 'Öffnen';
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openItem(item);
      });

      const openWithBtn = document.createElement('button');
      openWithBtn.type = 'button';
      openWithBtn.className = 'win-btn win-btn-sm';
      openWithBtn.dataset.action = 'with';
      openWithBtn.textContent = 'Mit…';
      openWithBtn.title = 'Mit installierter App öffnen';
      openWithBtn.hidden = item.kind === 'directory';
      openWithBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.chooseHandler(sourceOf(item)).catch((error) => { infoText.textContent = error.message; });
      });

      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'win-btn win-btn-sm';
      dlBtn.dataset.action = 'download';
      dlBtn.textContent = '↓';
      dlBtn.title = 'Herunterladen';
      dlBtn.setAttribute('aria-label', `${item.name} herunterladen`);
      dlBtn.hidden = item.kind === 'directory';
      dlBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        attempt(async () => {
          const buf = await readFileBytes(state.rootHandle, state.path, item.name);
          const blobUrl = URL.createObjectURL(new Blob([buf]));
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = item.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
          return false;
        });
      });

      const renBtn = document.createElement('button');
      renBtn.type = 'button';
      renBtn.className = 'win-btn win-btn-sm';
      renBtn.dataset.action = 'rename';
      renBtn.textContent = 'Umben.';
      renBtn.hidden = item.kind === 'directory';
      renBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        attempt(async () => {
          const nextName = (await ctx.askPromptDialog('Datei umbenennen', 'Neuer Dateiname:', item.name))?.trim();
          if (!nextName || nextName === item.name || !await allowWrite(nextName, item.name)) return false;
          await renameFileEntry(state.rootHandle, state.path, item.name, nextName);
          ctx.notifyExplorerRefresh();
        });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'win-btn win-btn-sm win-btn-danger';
      delBtn.dataset.action = 'delete';
      delBtn.textContent = 'Löschen';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        attempt(async () => {
          if (!await ctx.askConfirmDialog('Eintrag löschen?', `„${item.name}“ wirklich aus dem lokalen Speicher entfernen?` +
            versionWarning(await countVersions(state.rootHandle, state.path, item.name).catch(() => 0)))) return false;
          await deleteEntry(state.rootHandle, state.path, item.name);
          ctx.notifyExplorerRefresh();
        });
      });

      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'win-btn win-btn-sm row-more';
      moreBtn.textContent = '⋯';
      moreBtn.setAttribute('aria-label', 'Aktionen für ' + item.name);
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRowMenu(e, tr, item);
      });

      tdActions.append(openBtn, openWithBtn, dlBtn, renBtn, delBtn, moreBtn);
      tr.append(tdName, tdType, tdSize, tdDate, tdActions);

      tr.addEventListener('click', (e) => {
        selectRow(tr,item,{ toggle: state.selecting || e.ctrlKey || e.metaKey, range: e.shiftKey });
        if (state.selecting) showCount();
      });
      tr.addEventListener('contextmenu', (e) => openRowMenu(e,tr,item));
      tr.addEventListener('dblclick', (e) => { if (!e.target.closest('.explorer-row-actions')) openItem(item); });
      // Buttons inside the row handle Enter themselves.
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === tr) openItem(item); });
      return tr;
    });

    tbody.replaceChildren(...trs);
    applySortRows();
    pathDisplay.textContent = [state.sourceLabel,...state.path].join(' › ');
    upBtn.disabled = state.path.length === 0;
    rootEl.classList.toggle('in-folder', state.path.length > 0);
    setSelecting(false);
  }

  async function reload() {
    // The folder was disconnected or changed elsewhere.
    if (state.folder && state.folder !== workspace.active && state.rootHandle === state.folder) state.rootHandle = null;
    if (!state.rootHandle) {
      state.folder = workspace.active;
      state.rootHandle = state.folder || await getWorkspaceRootHandle();
      state.sourceLabel = workspace.active?.name || 'Browser';
      state.path = [];
    }
    try {
      state.items = await listDirectory(state.rootHandle, state.path);
    } catch (error) {
      if (state.rootHandle !== workspace.active) throw error;
      workspace.active = null;
      document.dispatchEvent(new Event('desktop-access'));
      state.rootHandle = null;
      await reload();
      locationInfo.textContent = 'Arbeitsordner nicht erreichbar. Bitte erneut verbinden.';
      return;
    }
    renderLocation();
    renderSidebar();
    renderRows();
  }

  upBtn.addEventListener('click', async () => {
    if (state.path.length === 0) return;
    state.path = state.path.slice(0, -1);
    await reload();
  });

  searchInput.addEventListener('input', () => {
    state.filter = searchInput.value;
    renderRows();
  });

  newFolderBtn.addEventListener('click', () => attempt(async () => {
    const name = (await ctx.askPromptDialog('Neuer Ordner', 'Ordnername:', 'Neuer Ordner'))?.trim();
    if (!name) return false;
    if (state.items.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) throw new Error('„' + name + '“ ist bereits vorhanden.');
    await createFolder(state.rootHandle, state.path, name);
  }));

  // "own" is the entry being renamed, it does not stand in its own way.
  async function allowWrite(name, own) {
    if (!name || /[\\/]/.test(name) || name.length > 255) throw new Error('Dieser Name ist nicht erlaubt.');
    const taken = state.items.filter((entry) => entry.name !== own && entry.name.toLowerCase() === name.toLowerCase());
    if (taken.some((entry) => entry.kind === 'directory')) throw new Error('„' + name + '“ ist bereits vorhanden.');
    return !taken.length ||
      ctx.askConfirmDialog('Datei ersetzen?', '„' + name + '“ ist bereits vorhanden. Überschreiben?');
  }
  newFileBtn.addEventListener('click', () => attempt(async () => {
    const name = await ctx.askPromptDialog('Neue Textdatei', 'Dateiname:', 'Dokument.txt');
    if (!name || !await allowWrite(name)) return false;
    await writeFileBytes(state.rootHandle, state.path, name, new TextEncoder().encode(''));
  }));

  // One unreadable file does not stop the others.
  const addFiles = (files) => attempt(async () => {
    const root = state.rootHandle, path = [...state.path], failed = [];
    let reason;
    for (const f of files) {
      try {
        if (!await allowWrite(f.name)) continue;
        const bytes = await f.arrayBuffer().catch(() => { throw new Error('Nicht lesbar. Ganze Ordner lassen sich nicht hochladen.'); });
        await writeFileBytes(root, path, f.name, bytes, { always: true });
      } catch (error) {
        failed.push(f.name);
        reason ??= error;
      }
    }
    if (failed.length) throw new Error('Nicht gespeichert: „' + failed.join('“, „') + '“ · ' + problemText(reason));
  });
  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const files = [...fileInput.files || []];
    fileInput.value = '';
    addFiles(files);
  });

  async function connect(action) {
    try {
      if (await action() === false) {
        locationInfo.textContent = 'Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.';
        return;
      }
      state.rootHandle = null;
      state.filter = searchInput.value = '';
      await reload();
    } catch (error) {
      if (error.name !== 'AbortError') locationInfo.textContent = 'Ordnerverbindung fehlgeschlagen: ' + error.message;
    }
  }
  mountLocalBtn.onclick = () => connect(() => workspace.choose());
  resumeBtn.onclick = () => connect(() => workspace.active || workspace.reconnect());
  detachBtn.onclick = () => connect(async () => {
    const id=workspace.id;
    await workspace.forget();
    if(id) forgetRecents(id);
  });

  refreshBtn.addEventListener('click', reload);

  // Drag & drop files from host OS into Explorer.
  tableScroll.addEventListener('dragover', (e) => {
    e.preventDefault();
    tableScroll.classList.add('is-dragover');
  });
  tableScroll.addEventListener('dragleave', () => tableScroll.classList.remove('is-dragover'));
  tableScroll.addEventListener('drop', (e) => {
    e.preventDefault();
    tableScroll.classList.remove('is-dragover');
    addFiles([...e.dataTransfer?.files || []]);
  });

  reload();
  return { refresh: reload, refreshSidebar: renderSidebar };
}

// ============================================================================
// 2. Windows-Stil Taschenrechner
// ============================================================================

export function renderCalculatorApp(container) {
  const wrap = document.createElement('div');
  wrap.className = 'calc-shell';
  wrap.tabIndex = 0;

  let current = '0';
  let expr = '';
  let acc = null;
  let op = null;
  let resetNext = false;
  let memory = 0;
  const history = [];

  const exprEl = document.createElement('div');
  exprEl.className = 'calc-expr';
  const dispEl = document.createElement('div');
  dispEl.className = 'calc-display';
  dispEl.textContent = '0';

  const memRow = document.createElement('div');
  memRow.className = 'calc-mem-row';
  const memBadge = document.createElement('span');
  memBadge.className = 'calc-mem-badge';
  memBadge.textContent = '';

  const keypad = document.createElement('div');
  keypad.className = 'calc-grid';

  const histBox = document.createElement('aside');
  histBox.className = 'calc-history';
  const histTitle = document.createElement('div');
  histTitle.className = 'calc-hist-title';
  histTitle.textContent = 'Verlauf';
  const histList = document.createElement('ul');
  histList.className = 'calc-hist-list';
  histBox.append(histTitle, histList);

  function updateScreen() {
    dispEl.textContent = current.replace('.', ',');
    exprEl.textContent = expr;
    memBadge.textContent = memory !== 0 ? `M = ${String(memory).replace('.', ',')}` : '';
  }

  function pushHistory(line, res) {
    history.unshift({ line, res });
    if (history.length > 20) history.pop();
    const items = history.map((h) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-hist-item';
      btn.textContent = `${h.line} = ${String(h.res).replace('.', ',')}`;
      btn.addEventListener('click', () => {
        current = String(h.res);
        resetNext = true;
        updateScreen();
      });
      li.appendChild(btn);
      return li;
    });
    histList.replaceChildren(...items);
  }

  function compute(a, b, operator) {
    if (operator === '+') return a + b;
    if (operator === '-') return a - b;
    if (operator === '*') return a * b;
    if (operator === '/') return b === 0 ? NaN : a / b;
    return b;
  }

  function formatNum(num) {
    if (!Number.isFinite(num)) return 'Fehler';
    return String(Number(num.toPrecision(12)));
  }

  function press(key) {
    if (/^[0-9]$/.test(key)) {
      if (resetNext || current === '0' || current === 'Fehler') {
        current = key;
        resetNext = false;
      } else {
        current += key;
      }
      updateScreen();
      return;
    }
    if (key === ',' || key === '.') {
      if (resetNext || current === 'Fehler') {
        current = '0.';
        resetNext = false;
      } else if (!current.includes('.')) {
        current += '.';
      }
      updateScreen();
      return;
    }
    if (key === 'Backspace') {
      if (resetNext || current === 'Fehler') return;
      current = current.length > 1 ? current.slice(0, -1) : '0';
      updateScreen();
      return;
    }
    if (key === 'CE') {
      current = '0';
      updateScreen();
      return;
    }
    if (key === 'C' || key === 'Escape') {
      current = '0';
      expr = '';
      acc = null;
      op = null;
      resetNext = false;
      updateScreen();
      return;
    }
    if (key === '±') {
      if (current !== '0' && current !== 'Fehler') {
        current = current.startsWith('-') ? current.slice(1) : `-${current}`;
      }
      updateScreen();
      return;
    }
    const curVal = Number(current);
    if (key === '√x') {
      const res = curVal < 0 ? NaN : Math.sqrt(curVal);
      pushHistory(`√(${current})`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key === 'x²') {
      const res = curVal * curVal;
      pushHistory(`(${current})²`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key === '1/x') {
      const res = curVal === 0 ? NaN : 1 / curVal;
      pushHistory(`1/(${current})`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key === '%') {
      if (acc !== null && op) {
        current = formatNum((acc * curVal) / 100);
      } else {
        current = formatNum(curVal / 100);
      }
      updateScreen();
      return;
    }
    if (['+', '-', '*', '/'].includes(key)) {
      if (acc !== null && op && !resetNext) {
        acc = compute(acc, curVal, op);
        current = formatNum(acc);
      } else {
        acc = curVal;
      }
      op = key;
      const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[op];
      expr = `${formatNum(acc)} ${sym}`;
      resetNext = true;
      updateScreen();
      return;
    }
    if (key === '=' || key === 'Enter') {
      if (acc !== null && op) {
        const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[op];
        const result = compute(acc, curVal, op);
        const formatted = formatNum(result);
        pushHistory(`${formatNum(acc)} ${sym} ${formatNum(curVal)}`, formatted);
        expr = `${formatNum(acc)} ${sym} ${formatNum(curVal)} =`;
        current = formatted;
        acc = null;
        op = null;
        resetNext = true;
        updateScreen();
      }
    }
  }

  const memButtons = [
    ['MC', () => { memory = 0; updateScreen(); }],
    ['MR', () => { current = formatNum(memory); resetNext = true; updateScreen(); }],
    ['M+', () => { memory += Number(current) || 0; updateScreen(); }],
    ['M-', () => { memory -= Number(current) || 0; updateScreen(); }],
  ];
  for (const [label, fn] of memButtons) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'calc-mem-btn';
    b.textContent = label;
    b.addEventListener('click', fn);
    memRow.appendChild(b);
  }
  memRow.appendChild(memBadge);

  const keys = [
    ['%', '%'], ['CE', 'CE'], ['C', 'C'], ['⌫', 'Backspace'],
    ['1/x', '1/x'], ['x²', 'x²'], ['√x', '√x'], ['÷', '/'],
    ['7', '7'], ['8', '8'], ['9', '9'], ['×', '*'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['−', '-'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'],
    ['±', '±'], ['0', '0'], [',', ','], ['=', '='],
  ];
  for (const [label, code] of keys) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `calc-key${code === '=' ? ' calc-key-eq' : ''}`;
    b.textContent = label;
    b.addEventListener('click', () => press(code));
    keypad.appendChild(b);
  }

  wrap.addEventListener('keydown', (e) => {
    if (/^[0-9+\-*/.,=%]$/.test(e.key) || ['Enter', 'Backspace', 'Escape'].includes(e.key)) {
      e.preventDefault();
      press(e.key);
    }
  });

  const leftCol = document.createElement('div');
  leftCol.className = 'calc-main';
  leftCol.append(exprEl, dispEl, memRow, keypad);
  wrap.append(leftCol, histBox);
  container.replaceChildren(wrap);
}

// ============================================================================
// 3. Notizen / Editor (speichert direkt in OPFS/Notizen oder auf geöffnete Datei)
// ============================================================================

export function renderNotesApp(container, ctx, initialFile = null, win = null) {
  const shell = document.createElement('div');
  shell.className = 'notes-shell';

  const sidebar = document.createElement('div');
  sidebar.className = 'notes-sidebar';
  const sideHeader = document.createElement('div');
  sideHeader.className = 'notes-side-header';
  const newBtn = document.createElement('button');
  newBtn.type = 'button';
  newBtn.className = 'win-btn win-btn-primary';
  newBtn.textContent = '+ Neue Notiz';
  sideHeader.appendChild(newBtn);

  const noteList = document.createElement('div');
  noteList.className = 'notes-list';
  sidebar.append(sideHeader, noteList);

  const editorPane = document.createElement('div');
  editorPane.className = 'notes-editor-pane';
  const topBar = document.createElement('div');
  topBar.className = 'notes-topbar';
  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'win-input notes-title-input';
  titleInput.setAttribute('aria-label', 'Dateiname der Notiz');

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'win-btn win-btn-primary';
  saveBtn.textContent = 'Speichern';

  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.className = 'win-btn';
  exportBtn.textContent = 'Export (.txt)';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'win-btn win-btn-danger';
  deleteBtn.textContent = 'Löschen';

  topBar.append(titleInput, saveBtn, exportBtn, deleteBtn);

  const textarea = document.createElement('textarea');
  textarea.className = 'notes-textarea';
  textarea.setAttribute('aria-label', 'Notizinhalt');
  textarea.placeholder = 'Schreibe hier deine Notizen – lokal gespeichert in OPFS…';

  const footer = document.createElement('div');
  footer.className = 'notes-footer';
  const stats = document.createElement('span');
  const stateText = document.createElement('span');
  stateText.setAttribute('role', 'status');
  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'win-btn win-btn-sm';
  retryBtn.textContent = 'Erneut versuchen';
  footer.append(stats, stateText, retryBtn);
  editorPane.append(topBar, textarea, footer);

  shell.append(sidebar, editorPane);
  container.replaceChildren(shell);

  const notesFolder = workspace.active;
  if (!initialFile && notesFolder) {
    titleInput.title = 'Arbeitsordner · ' + notesFolder.name + '/Notizen';
  }
  if (notesFolder) textarea.placeholder = 'Neue Notiz in „' + notesFolder.name + '/Notizen“';
  const notesRoot = async () => {
    workspace.assertAttached(notesFolder);
    return notesFolder || getWorkspaceRootHandle();
  };

  // One object per open document. "name" is the confirmed target; the title
  // field only becomes the target through "Speichern". Every change counts
  // "revision" up, and a document is clean once the last one is written.
  const makeDoc = (name, title, text = '', save = null) =>
    ({ name, title, text, save, revision: 0, written: 0, queue: Promise.resolve(), error: '' });
  let doc = makeDoc(null, 'Schnellnotiz.txt');
  let autosaveTimer = null;

  function updateStatus() {
    const words = doc.text.trim() ? doc.text.trim().split(/\s+/).length : 0;
    stats.textContent = `${words} Wörter · ${doc.text.length} Zeichen`;
    const dirty = doc.revision !== doc.written, renamed = doc.name && doc.title.trim() !== doc.name;
    stateText.textContent = doc.error ? doc.error
      : dirty ? 'Speichert …'
      : renamed ? 'Neuer Name · „Speichern“ legt die Datei an'
      : !doc.name ? '' : doc.save ? 'Gespeichert' : notesFolder ? 'Gespeichert im Arbeitsordner' : 'Gespeichert im Browser';
    retryBtn.hidden = !doc.error;
    deleteBtn.disabled = !doc.name || !!doc.save;
    footer.classList.toggle('is-error', !!doc.error);
    if (win && win.dirty !== dirty) win.setDirty(dirty);
  }
  function show(next) {
    doc = next;
    titleInput.value = doc.title;
    textarea.value = doc.text;
    updateStatus();
  }

  async function noteFiles() {
    try {
      return (await listDirectory(await notesRoot(), ['Notizen'])).filter(file=>file.kind==='file' && /\.(txt|md)$/i.test(file.name));
    } catch (err) {
      if (err.name === 'NotFoundError') return [];
      throw err;
    }
  }
  async function readNote(name) {
    const bytes = await readFileBytes(await notesRoot(), ['Notizen'], name);
    return makeDoc(name, name, new TextDecoder().decode(bytes));
  }
  async function refreshNotesList() {
    const files = await noteFiles();
    noteList.replaceChildren(...files.map((f) => {
      const isActive = f.name === doc.name && !doc.save;
      const row = document.createElement('div');
      row.className = `notes-item${isActive ? ' is-active' : ''}`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `notes-item-btn${isActive ? ' is-active' : ''}`;
      b.textContent = f.name;
      b.translate = false;
      b.addEventListener('click', () => switchTo(() => readNote(f.name)));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'notes-item-del';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Notiz löschen');
      del.title = 'Löschen';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteNote(f.name);
      });
      row.append(b, del);
      return row;
    }));
  }

  // Writes the newest text of one document. Without "chosen" only the
  // confirmed target or a free name is used; nothing is replaced unasked.
  async function put(target, chosen) {
    if (!chosen && target.revision === target.written) return;
    const revision = target.revision, title = target.title.trim() || 'Notiz.txt';
    const name = chosen || !target.name ? title : target.name;
    const bytes = new TextEncoder().encode(target.text);
    let written = name;
    if (target.save) written = await target.save(name, bytes) || name;
    else {
      const root = await notesRoot();
      if (name !== target.name) {
        if (chosen) await confirmSaveAs(root, ['Notizen'], name, ctx);
        else if (await targetExists(root, ['Notizen'], name))
          throw new Error('Name bereits vergeben');
      }
      written = await writeFileBytes(root, ['Notizen'], name, bytes);
    }
    target.name = written;
    if (target.title.trim() === title || !target.title.trim()) target.title = written;
    target.written = revision;
    if (target === doc && titleInput.value !== doc.title && document.activeElement !== titleInput) titleInput.value = doc.title;
    ctx.notifyExplorerRefresh();
  }
  // Writes to the same document run one after the other.
  function store(target, chosen = false) {
    clearTimeout(autosaveTimer);
    const run = target.queue.then(async () => {
      try {
        await put(target, chosen);
        target.error = '';
      } catch (err) {
        target.error = 'Speichern fehlgeschlagen · ' + (err?.message || err);
      }
      if (target === doc) updateStatus();
      await refreshNotesList().catch(() => {});
      return !target.error;
    });
    target.queue = run;
    return run;
  }
  // Waits until everything typed so far is written.
  async function flush() {
    const current = doc;
    while (current.revision !== current.written) if (!await store(current)) return false;
    await current.queue;
    return current.revision === current.written;
  }
  let switching = null;
  function switchTo(load) {
    return switching ||= (async () => {
      if (!await flush() && !await ctx.askConfirmDialog('Entwurf verwerfen?',
        'Die letzte Änderung an „' + doc.title + '“ ist nicht gespeichert.', { ok: 'Entwurf verwerfen' })) return;
      show(await load());
      await refreshNotesList();
    })().catch((err) => { doc.error = err?.message || String(err); updateStatus(); }).finally(() => { switching = null; });
  }

  function deleteNote(name) {
    if (!name || switching) return;
    return switching ||= (async () => {
      if (!await ctx.askConfirmDialog('Notiz löschen?', '„' + name + '“ wirklich löschen?' +
        versionWarning(await countVersions(await notesRoot(), ['Notizen'], name).catch(() => 0)), { ok: 'Löschen' })) return;
      const active = doc.name === name && !doc.save;
      if (active) {
        clearTimeout(autosaveTimer);
        await doc.queue.catch(() => {});
      }
      await deleteEntry(await notesRoot(), ['Notizen'], name);
      ctx.notifyExplorerRefresh();
      if (active) {
        const remaining = await noteFiles();
        show(remaining[0] ? await readNote(remaining[0].name) : makeDoc(null, 'Schnellnotiz.txt'));
      }
      await refreshNotesList();
    })().catch((err) => {
      doc.error = 'Löschen fehlgeschlagen · ' + (err?.message || err);
      updateStatus();
    }).finally(() => { switching = null; });
  }

  newBtn.addEventListener('click', () => switchTo(() => {
    const stamp = new Date().toISOString().slice(0,19).replace('T','-').replace(/:/g,'');
    return makeDoc(null, `Notiz-${stamp}.txt`);
  }).then(() => textarea.focus()));
  saveBtn.addEventListener('click', () => store(doc, true));
  deleteBtn.addEventListener('click', () => {
    if (doc.name && !doc.save) deleteNote(doc.name);
  });
  retryBtn.addEventListener('click', () => store(doc, true));
  exportBtn.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([textarea.value], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = titleInput.value || 'Notiz.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  titleInput.addEventListener('input', () => {
    doc.title = titleInput.value;
    updateStatus();
  });
  textarea.addEventListener('input', () => {
    doc.text = textarea.value;
    doc.revision++;
    updateStatus();
    clearTimeout(autosaveTimer);
    const target = doc;
    autosaveTimer = setTimeout(() => store(target), 600);
  });
  const leaving = () => { if (document.visibilityState === 'hidden') flush(); };
  document.addEventListener('visibilitychange', leaving);

  if (win) {
    win.flush = flush;
    win.cleanup = () => {
      clearTimeout(autosaveTimer);
      document.removeEventListener('visibilitychange', leaving);
    };
  }

  (async () => {
    if (initialFile) show(makeDoc(initialFile.name, initialFile.name, initialFile.text, initialFile.saveCallback));
    else {
      updateStatus();
      const first = (await noteFiles())[0], before = doc;
      if (first) {
        const loaded = await readNote(first.name);
        if (doc === before && !doc.revision) show(loaded);
      } else show(doc);
    }
    await refreshNotesList();
  })().catch(err => {
    doc.error = err?.message || String(err);
    updateStatus();
  });
}

// ============================================================================
// 4. Bild-Vorschau
// ============================================================================

export function renderImageViewerApp(container, fileName, bytes, assocAppId, ctx) {
  const wrap = document.createElement('div');
  wrap.className = 'viewer-shell';

  const bar = document.createElement('div');
  bar.className = 'viewer-bar';
  const title = document.createElement('span');
  title.textContent = `${fileName} (${formatBytes(bytes.byteLength)})`;
  bar.appendChild(title);

  if (assocAppId) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'win-btn win-btn-primary';
    editBtn.textContent = `In ${ctx.getCatalog().find((a) => a.id === assocAppId)?.name || assocAppId} öffnen`;
    editBtn.addEventListener('click', async () => {
      const installed = ctx.getInstalledMap();
      if (!installed[assocAppId]) {
        const ok = await ctx.installAppById(assocAppId);
        if (!ok) return;
      }
      ctx.launchCraftApp(assocAppId, { fileToOpen: { name: fileName, bytes } });
    });
    bar.appendChild(editBtn);
  }

  const stage = document.createElement('div');
  stage.className = 'viewer-stage';
  const ext = getExt(fileName);
  const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const img = document.createElement('img');
  img.src = url;
  img.alt = fileName;
  img.className = 'viewer-img';
  stage.appendChild(img);

  wrap.append(bar, stage);
  container.replaceChildren(wrap);
  return () => URL.revokeObjectURL(url);
}
