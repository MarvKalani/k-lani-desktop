// The window with the earlier versions of one file.
import { workspace } from './workspace.js';
import { documentRef } from './recent.js';
import { formatBytes, formatDate, problemText } from './apps.js';
import { listDirectory, newFilesIn, readFileBytes, restoreVersion, writeFileBytes } from './opfs.js';
import { LIMITS, diffLines, keepNow, readVersion, removeVersion, setNote, switchFile, textOf, versionsOf } from './versions.js';

const PICTURES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', bmp: 'image/bmp' };

function el(tag, cls = '', text = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
function button(text, run, cls = '') {
  const node = el('button', 'win-btn win-btn-sm ' + cls, text);
  node.type = 'button';
  node.onclick = run;
  return node;
}
// Text of the user: never translated.
function own(tag, text, cls = '') {
  const node = el(tag, cls, text);
  node.translate = false;
  return node;
}

export function renderVersions(container, { root, path, name }, ctx) {
  const pc = root === workspace.active ? root : null, picture = PICTURES[name.split('.').pop().toLowerCase()];
  const shell = el('div', 'versions-shell'), head = el('div', 'versions-head'), body = el('div', 'versions-body');
  const label = el('label', 'versions-switch'), box = el('input'), caption = el('span', '', 'Frühere Versionen behalten');
  box.type = 'checkbox';
  label.append(box, caption);
  const hint = el('p', 'muted-line'), status = el('p', 'versions-status'), list = el('ol', 'versions-list'), view = el('div', 'versions-view');
  status.setAttribute('role', 'status');
  list.setAttribute('aria-label', 'Versionen');
  view.tabIndex = 0;
  const foot = el('div', 'versions-foot'), space = el('span', 'muted-line');
  const keepBtn = button('Jetzt festhalten …', () => attempt(async () => {
    const note = await ctx.askPromptDialog('Version festhalten', 'Notiz, damit du sie wiederfindest:', formatDate(Date.now()));
    if (note === null) return;
    await keepNow(root, path, name, note || formatDate(Date.now()));
    status.textContent = 'Festgehalten. Versionen mit Notiz werden nicht automatisch entfernt.';
  }), 'win-btn-primary');
  const clear = button('Alle Versionen dieser Datei löschen …', () => attempt(async () => {
    if (!await ctx.askConfirmDialog('Versionen löschen?', 'Alle früheren Versionen von „' + name + '“ werden gelöscht. Die Datei selbst bleibt.', { ok: 'Versionen löschen' })) return;
    await removeVersion(root, path, name);
    show();
  }), 'win-btn-danger');
  head.append(label, keepBtn);
  foot.append(space, clear);
  body.append(list, view);
  shell.append(head, hint, status, body, foot);
  container.replaceChildren(shell);

  let picked = null, pictureUrl = '', shown = 0;
  function show(...nodes) {
    shown++;
    if (pictureUrl) URL.revokeObjectURL(pictureUrl);
    pictureUrl = '';
    if (!nodes.length) picked = null;
    view.replaceChildren(...(nodes.length ? nodes : [el('p', 'muted-line', 'Wähle links eine Version aus.')]));
    view.scrollTop = 0;
  }
  async function attempt(run) {
    status.textContent = '';
    try { await run(); } catch (error) { status.textContent = problemText(error); }
    await refresh();
  }
  // The copy is an ordinary file of its own, programs save back into it.
  function sourceOf(copy, size) {
    const confirmed = new Set([copy]);
    return {
      name: copy, size, ref: documentRef(root, path, copy),
      read: () => readFileBytes(root, path, copy),
      async saveBack(target, bytes) {
        workspace.assertAttached(pc);
        const saved = target || copy;
        if (!confirmed.has(saved)) await ctx.confirmSaveAs(root, path, saved, ctx);
        confirmed.add(saved);
        await writeFileBytes(root, path, saved, bytes);
        ctx.notifyExplorerRefresh();
        return saved;
      },
    };
  }
  const present = () => readFileBytes(root, path, name);

  async function open(version) {
    picked = version.id;
    mark();
    show(el('p', 'muted-line', 'Wird geladen …'));
    const turn = shown, bytes = await readVersion(version), text = picture ? null : textOf(bytes);
    if (turn !== shown) return; // another version was chosen meanwhile
    const actions = el('div', 'versions-actions'), content = el('div', 'versions-content');
    const plain = () => { const pre = own('pre', text); content.replaceChildren(pre); };
    if (text !== null) {
      const compare = button('Mit jetzt vergleichen', async () => {
        const on = compare.getAttribute('aria-pressed') !== 'true';
        compare.setAttribute('aria-pressed', String(on));
        if (!on) return plain();
        try {
          const now = textOf(await present());
          if (now === null) throw new Error('Die jetzige Datei ist kein Text.');
          content.replaceChildren(comparison(diffLines(text, now)));
        } catch (error) { status.textContent = problemText(error); }
      });
      compare.setAttribute('aria-pressed', 'false');
      actions.append(compare);
    }
    actions.append(
      button('Als Kopie öffnen', () => attempt(async () => {
        workspace.assertAttached(pc);
        const place = newFilesIn(root, path, () => workspace.assertAttached(pc)), dot = name.lastIndexOf('.');
        const stamp = new Date(version.time - new Date(version.time).getTimezoneOffset() * 60_000).toISOString().slice(0, 16).replace('T', ' ').replace(':', '-');
        const copy = await place.free((dot > 0 ? name.slice(0, dot) : name) + ' (' + stamp + ')' + (dot > 0 ? name.slice(dot) : ''));
        await place.write([copy], bytes);
        ctx.notifyExplorerRefresh();
        status.textContent = '„' + copy + '“ wurde angelegt.';
        await ctx.openFile(sourceOf(copy, bytes.byteLength));
      })),
      button('Wiederherstellen …', () => attempt(async () => {
        if (!await ctx.askConfirmDialog('Version wiederherstellen?', '„' + name + '“ bekommt wieder den Inhalt vom ' + formatDate(version.time) +
          '. Der jetzige Stand wird vorher als Version behalten. Ist die Datei gerade in einem Programm geöffnet, schließe sie dort zuerst.', { ok: 'Wiederherstellen' })) return;
        workspace.assertAttached(pc);
        await restoreVersion(root, path, name, version);
        ctx.notifyExplorerRefresh();
        show();
        status.textContent = 'Wiederhergestellt. Der vorherige Stand steht jetzt ganz oben in der Liste.';
      }), 'win-btn-primary'),
      button('Notiz …', () => attempt(async () => {
        const note = await ctx.askPromptDialog('Notiz zur Version', 'Versionen mit Notiz werden nicht automatisch entfernt. Leer lassen, um die Notiz zu entfernen.', version.note || '');
        if (note === null) return;
        await setNote(root, path, name, version.id, note);
        version.note = note;
      })),
      button('Löschen …', () => attempt(async () => {
        if (!await ctx.askConfirmDialog('Version löschen?', 'Die Version vom ' + formatDate(version.time) + ' wird gelöscht. Die Datei selbst bleibt.', { ok: 'Version löschen' })) return;
        await removeVersion(root, path, name, version.id);
        show();
      }), 'win-btn-danger'));
    show(actions, content);
    if (picture) {
      const img = el('img');
      img.alt = '';
      img.src = pictureUrl = URL.createObjectURL(new Blob([bytes], { type: picture }));
      content.append(img);
    } else if (text !== null) plain();
    else content.append(el('p', 'muted-line', 'Für diesen Dateityp gibt es hier keine Vorschau. „Als Kopie öffnen“ zeigt die Version im passenden Programm.'));
  }
  function comparison(rows) {
    if (rows.every(([kind]) => kind === ' ')) return el('p', 'muted-line', 'Kein Unterschied zum jetzigen Stand.');
    const wrap = el('div'), legend = el('p', 'muted-line', 'Rot (−): nur in dieser Version · Grün (+): erst im jetzigen Stand'), pre = own('pre', '', 'versions-diff');
    // Only the surroundings of a change are shown.
    const near = rows.map(() => false);
    rows.forEach(([kind], i) => { if (kind !== ' ') for (let k = Math.max(0, i - 3); k <= Math.min(rows.length - 1, i + 3); k++) near[k] = true; });
    rows.forEach(([kind, line], i) => {
      if (near[i]) pre.append(el('span', kind === '-' ? 'is-old' : kind === '+' ? 'is-new' : '', (kind === '-' ? '−' : kind) + ' ' + line + '\n'));
      else if (!i || near[i - 1]) pre.append(el('span', 'is-gap', '⋯\n'));
    });
    wrap.append(legend, pre);
    return wrap;
  }
  function mark() {
    for (const node of list.querySelectorAll('button')) node.setAttribute('aria-pressed', String(node.dataset.id === picked));
  }

  let running = Promise.resolve();
  function refresh() {
    running = running.then(draw).catch((error) => {
      hint.textContent = problemText(error);
      keepBtn.disabled = box.disabled = true;
    });
    return running;
  }
  async function draw() {
    const data = await versionsOf(root, path, name);
    const there = (await listDirectory(root, path)).find((entry) => entry.kind === 'file' && entry.name === name);
    box.checked = data.on;
    box.disabled = keepBtn.disabled = !there;
    hint.textContent = !there ? 'Die Datei gibt es unter diesem Namen nicht mehr.' : there.size > LIMITS.file ? 'Die Datei ist zu groß für Versionen.' : data.problem ? 'Letzte Version nicht behalten: ' + data.problem
      : data.on && data.folder ? 'Eingeschaltet über den Ordner.' : data.on ? 'Beim Speichern bleibt der vorherige Stand erhalten, bei schnell aufeinanderfolgendem Speichern höchstens alle fünf Minuten einer.'
        : 'Ausgeschaltet. Beim Speichern wird der vorherige Stand ersetzt.';
    hint.classList.toggle('is-problem', !there || there.size > LIMITS.file || !!data.problem);
    const focused = list.contains(document.activeElement) && document.activeElement.dataset.id;
    list.replaceChildren(...data.list.map((version) => {
      const item = el('li'), node = el('button', 'versions-item');
      node.type = 'button';
      node.dataset.id = version.id;
      node.append(own('strong', formatDate(version.time)), own('small', formatBytes(version.size)));
      if (version.note) node.append(own('span', version.note, 'versions-note'));
      node.onclick = () => { status.textContent = ''; open(version).catch((error) => { status.textContent = problemText(error); }); };
      item.append(node);
      return item;
    }));
    if (!data.list.length) list.append(el('li', 'muted-line', 'Noch keine früheren Versionen.'));
    mark();
    if (focused) list.querySelector('[data-id="' + focused + '"]')?.focus();
    space.textContent = 'Alle Versionen zusammen: ' + formatBytes(data.used) + ' von ' + formatBytes(data.limit);
    clear.hidden = !data.list.length;
  }
  box.addEventListener('change', () => attempt(() => switchFile(root, path, name, box.checked)));
  show();
  refresh();
  return { refresh, cleanup: () => { shown++; if (pictureUrl) URL.revokeObjectURL(pictureUrl); } };
}
