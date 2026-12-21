// K-LANI DirectorySize for K-LANI Desktop: shows what fills a folder. The tree,
// the rings and the explanations are computed by the Rust core of the native
// program (directorysize.wasm, built from src/lib.rs). The browser hands over
// names, sizes and dates only; no file is read, changed or deleted.
const STYLE = `
.d{--ink:#20242c;--soft:#5d6573;--line:#d9dde4;--bar:#f6f7f9;--paper:#fff;--hover:#eef3f2;--main:#1d7d74;--mute:#b9bec7;position:fixed;inset:0;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:var(--ink);background:var(--paper);color-scheme:light}
@media(prefers-color-scheme:dark){.d{--ink:#e7eaee;--soft:#a4acb8;--line:#343a44;--bar:#20242b;--paper:#181b21;--hover:#262c34;--main:#3a9e94;--mute:#4c535e;color-scheme:dark}}
.d button{font:inherit;color:inherit;background:none;border:0;border-radius:6px;cursor:pointer}
.d button:focus-visible{outline:2px solid var(--main);outline-offset:1px}
.d [hidden]{display:none!important}
.d>header{display:flex;gap:8px;align-items:center;padding:8px 10px;background:var(--bar);border-bottom:1px solid var(--line)}
.d .pick{flex:none;padding:6px 12px;background:#1d7d74;color:#fff;font-weight:550}.d .pick:hover{background:#166a62}
.d nav{flex:1;min-width:0;display:flex;align-items:center;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
.d nav button{padding:5px 7px}.d nav button:hover{background:var(--hover)}.d nav button:last-of-type{font-weight:650}.d nav i{color:var(--soft);font-style:normal}
.d>main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(220px,1fr) minmax(300px,1.15fr)}
.d .chart{min-height:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:8px}
.d svg{width:100%;height:100%;max-height:520px;min-height:0;flex:1}
.d path{stroke:var(--paper);stroke-width:.7;transition:opacity .12s}.d path.go{cursor:pointer}.d svg.on path:not(.hot){opacity:.42}
.d .hole{fill:var(--paper);cursor:pointer}.d svg text{text-anchor:middle;fill:var(--ink);font-size:13px;font-weight:650;pointer-events:none}.d svg text.small{font-size:8px;font-weight:400;fill:var(--soft)}
.d .side{min-height:0;min-width:0;display:flex;flex-direction:column;border-left:1px solid var(--line)}
.d .tabs{display:flex;gap:4px;padding:8px 10px 0;border-bottom:1px solid var(--line)}
.d .tabs button{padding:6px 10px;border-radius:6px 6px 0 0;border-bottom:2px solid transparent;color:var(--soft)}.d .tabs [aria-selected=true]{color:var(--ink);border-color:var(--main);font-weight:600}
.d .list{flex:1;overflow:auto;padding:6px}
.d .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;width:100%;text-align:left;padding:7px 8px;position:relative}
.d button.row:hover{background:var(--hover)}
.d .row b{font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d .row span{font-variant-numeric:tabular-nums}
.d .row small{color:var(--soft);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.d .row small:last-of-type{text-align:right}
.d .row hr{grid-column:1/-1;margin:3px 0 0;height:4px;border:0;border-radius:2px;background:linear-gradient(90deg,var(--c,var(--main)) var(--w),var(--line) 0)}
.d .tag{display:inline-block;margin-left:7px;padding:1px 6px;border-radius:9px;font-size:11px;font-weight:500;background:#e9c46a55}.d .tag.keep{background:#d1495b44}.d .tag.go{background:#3a9e9444}
.d .about{margin:8px 10px;padding:9px 11px;border:1px solid var(--line);border-radius:8px;background:var(--bar);line-height:1.45}.d .about p{margin:3px 0 0;color:var(--soft)}
.d>footer{padding:6px 12px;border-top:1px solid var(--line);background:var(--bar);color:var(--soft);line-height:1.45}.d>footer.bad{color:#c2413a}
.d .start{flex:1;overflow:auto;display:grid;place-content:center;justify-items:center;text-align:center;gap:10px;padding:24px}.d .start h1{font-size:20px;margin:0}.d .start p{margin:0;max-width:430px;line-height:1.55;color:var(--soft)}.d .start .pick{padding:9px 20px;font-size:14px}
.d .note{padding:8px;color:var(--soft)}
@media(max-width:620px){.d>main{grid-template-columns:1fr;grid-template-rows:minmax(150px,38%) 1fr}.d .side{border-left:0;border-top:1px solid var(--line)}.d .chart{padding:8px}}`;
const TRANSLATIONS = {
  en: { "Ordner wählen …": "Choose folder …", "Was belegt den Platz?": "What takes up the space?", "Wähle einen Ordner. Die größten Einträge stehen zuerst.": "Choose a folder. The largest items come first.",
    "Der Browser spricht dabei von „Hochladen“. Es wird nichts übertragen: Das Programm hat kein Netzwerk und liest nur Namen, Größen und Daten.": "Your browser calls this “uploading”. Nothing is transferred: the program has no network and reads only names, sizes and dates.",
    "Ganze Laufwerke scannen und aufräumen kann das kostenlose Programm für Windows, macOS und Linux: github.com/MarvKalani/k-lani-directorysize": "To scan whole drives and clean up, use the free program for Windows, macOS and Linux: github.com/MarvKalani/k-lani-directorysize",
    "Inhalt": "Contents", "Größte Dateien": "Largest files", "Dateitypen": "File types", "Ansicht": "View", "Ordnerpfad": "Folder path",
    "Dateien werden gelesen … {0}": "Reading files … {0}", "Der Ordner enthält keine Dateien.": "The folder contains no files.", "Ohne Endung": "No extension",
    "{0} Dateien": "{0} files", "1 Datei": "1 file", "Dateigrößen, der belegte Platz auf dem Laufwerk kann abweichen": "File sizes, the space used on the drive may differ", "{0} Ordner": "{0} folders", "1 Ordner": "1 folder",
    "{0} weitere kleinere Einträge": "{0} more smaller items", "Kleinere Einträge": "Smaller items", "Eine Ebene nach oben": "One level up", "Bestandteil fehlt. Bitte neu installieren.": "A component is missing. Please reinstall.",
    "Größenverteilung. Dieselben Einträge stehen in der Liste.": "Size distribution. The same items are in the list." },
  fr: { "Ordner wählen …": "Choisir un dossier …", "Was belegt den Platz?": "Qu’est-ce qui prend de la place ?", "Wähle einen Ordner. Die größten Einträge stehen zuerst.": "Choisissez un dossier. Les plus gros éléments viennent en premier.",
    "Der Browser spricht dabei von „Hochladen“. Es wird nichts übertragen: Das Programm hat kein Netzwerk und liest nur Namen, Größen und Daten.": "Le navigateur parle d’« importer ». Rien n’est transmis : le programme n’a pas de réseau et ne lit que les noms, tailles et dates.",
    "Ganze Laufwerke scannen und aufräumen kann das kostenlose Programm für Windows, macOS und Linux: github.com/MarvKalani/k-lani-directorysize": "Pour analyser des disques entiers et faire le ménage, utilisez le programme gratuit pour Windows, macOS et Linux : github.com/MarvKalani/k-lani-directorysize",
    "Inhalt": "Contenu", "Größte Dateien": "Plus gros fichiers", "Dateitypen": "Types de fichiers", "Ansicht": "Affichage", "Ordnerpfad": "Chemin du dossier",
    "Dateien werden gelesen … {0}": "Lecture des fichiers … {0}", "Der Ordner enthält keine Dateien.": "Le dossier ne contient aucun fichier.", "Ohne Endung": "Sans extension",
    "{0} Dateien": "{0} fichiers", "1 Datei": "1 fichier", "Dateigrößen, der belegte Platz auf dem Laufwerk kann abweichen": "Tailles des fichiers, l’espace occupé sur le disque peut différer", "{0} Ordner": "{0} dossiers", "1 Ordner": "1 dossier",
    "{0} weitere kleinere Einträge": "{0} autres éléments plus petits", "Kleinere Einträge": "Éléments plus petits", "Eine Ebene nach oben": "Un niveau plus haut", "Bestandteil fehlt. Bitte neu installieren.": "Un composant manque. Veuillez réinstaller.",
    "Größenverteilung. Dieselben Einträge stehen in der Liste.": "Répartition des tailles. Les mêmes éléments figurent dans la liste." },
  es: { "Ordner wählen …": "Elegir carpeta …", "Was belegt den Platz?": "¿Qué ocupa el espacio?", "Wähle einen Ordner. Die größten Einträge stehen zuerst.": "Elige una carpeta. Los elementos más grandes aparecen primero.",
    "Der Browser spricht dabei von „Hochladen“. Es wird nichts übertragen: Das Programm hat kein Netzwerk und liest nur Namen, Größen und Daten.": "El navegador lo llama «subir». No se transfiere nada: el programa no tiene red y solo lee nombres, tamaños y fechas.",
    "Ganze Laufwerke scannen und aufräumen kann das kostenlose Programm für Windows, macOS und Linux: github.com/MarvKalani/k-lani-directorysize": "Para analizar unidades completas y liberar espacio, usa el programa gratuito para Windows, macOS y Linux: github.com/MarvKalani/k-lani-directorysize",
    "Inhalt": "Contenido", "Größte Dateien": "Archivos más grandes", "Dateitypen": "Tipos de archivo", "Ansicht": "Vista", "Ordnerpfad": "Ruta de la carpeta",
    "Dateien werden gelesen … {0}": "Leyendo archivos … {0}", "Der Ordner enthält keine Dateien.": "La carpeta no contiene archivos.", "Ohne Endung": "Sin extensión",
    "{0} Dateien": "{0} archivos", "1 Datei": "1 archivo", "Dateigrößen, der belegte Platz auf dem Laufwerk kann abweichen": "Tamaños de archivo, el espacio ocupado en la unidad puede variar", "{0} Ordner": "{0} carpetas", "1 Ordner": "1 carpeta",
    "{0} weitere kleinere Einträge": "{0} elementos más pequeños", "Kleinere Einträge": "Elementos más pequeños", "Eine Ebene nach oben": "Un nivel arriba", "Bestandteil fehlt. Bitte neu installieren.": "Falta un componente. Vuelve a instalarlo.",
    "Größenverteilung. Dieselben Einträge stehen in der Liste.": "Distribución de tamaños. Los mismos elementos están en la lista." },
};
// Colours of the native program; depth changes the lightness, not the hue.
const INKS = [[58, 158, 148], [221, 163, 83], [105, 148, 193], [207, 117, 89], [153, 170, 104], [166, 130, 170], [95, 169, 189], [185, 143, 111]];
const PAPER = [241, 238, 216], WIDTHS = [1, 0.85, 0.72, 0.6, 0.5, 0.42], HOLE = 0.34, RADIUS = 98, LIMIT = 200;

function colour(family, depth = 0, folder = true) {
  if (family < 0) return 'var(--mute)';
  const tint = depth * 0.085 + (folder ? 0 : 0.13);
  return 'rgb(' + INKS[family % INKS.length].map((c, i) => Math.round(c + (PAPER[i] - c) * tint)).join(' ') + ')';
}
function band(depth, levels) {
  const scale = (1 - HOLE) / WIDTHS.slice(0, levels).reduce((a, b) => a + b);
  const inner = HOLE + WIDTHS.slice(0, depth).reduce((a, b) => a + b, 0) * scale;
  return [inner * RADIUS, (inner + WIDTHS[depth] * scale) * RADIUS];
}
function sector(from, to, inner, outer) {
  if (to - from > 6.2825) to = from + 6.2825;
  const at = (angle, r) => (r * Math.sin(angle)).toFixed(2) + ' ' + (-r * Math.cos(angle)).toFixed(2), wide = to - from > Math.PI ? 1 : 0;
  return `M${at(from, outer)}A${outer} ${outer} 0 ${wide} 1 ${at(to, outer)}L${at(to, inner)}A${inner} ${inner} 0 ${wide} 0 ${at(from, inner)}Z`;
}
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function draw(tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text) node.textContent = text;
  return node;
}

async function load(address) {
  if (!address) throw Error('Bestandteil fehlt. Bitte neu installieren.');
  const { instance } = await WebAssembly.instantiate(await (await fetch(address)).arrayBuffer());
  const core = instance.exports, encoder = new TextEncoder(), decoder = new TextDecoder();
  const give = (text) => {
    const bytes = encoder.encode(text), at = core.input(bytes.length);
    new Uint8Array(core.memory.buffer, at, bytes.length).set(bytes);
  };
  return {
    begin(name) { give(name); core.begin(); },
    add(list) { give(list); return core.add(); },
    show(folder, german) {
      if (!core.show(folder, LIMIT, german ? 1 : 0)) return null;
      return JSON.parse(decoder.decode(new Uint8Array(core.memory.buffer, core.output(), core.output_length())));
    },
  };
}

export async function start(screen, parts, host) {
  const core = await load(parts.core);
  const t = (text, ...values) => values.reduce((s, v, i) => s.replace('{' + i + '}', v), host.t(text));
  let folder = 0, view = null, tab = 'items', busy = false;

  const chooser = el('input', { type: 'file', multiple: true, hidden: true, webkitdirectory: true });
  const pick = () => { if (!busy) chooser.click(); };
  const trail = el('nav'), status = el('footer'), list = el('div', { className: 'list' }), about = el('div', { className: 'about', translate: false, hidden: true });
  status.setAttribute('role', 'status');
  trail.setAttribute('aria-label', 'Ordnerpfad');
  const rings = draw('svg', { viewBox: '-100 -100 200 200', role: 'img', 'aria-label': 'Größenverteilung. Dieselben Einträge stehen in der Liste.' });
  const tabs = [['items', 'Inhalt'], ['largest', 'Größte Dateien'], ['types', 'Dateitypen']].map(([id, label]) => {
    const button = el('button', { type: 'button', textContent: label, onclick: () => { tab = id; renderList(); } });
    button.setAttribute('role', 'tab');
    button.dataset.tab = id;
    return button;
  });
  const bar = el('div', { className: 'tabs' }, ...tabs);
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Ansicht');
  bar.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(tabs.findIndex((x) => x.dataset.tab === tab) + step + tabs.length) % tabs.length];
    next.click();
    next.focus();
  };
  const result = el('main', { hidden: true }, el('div', { className: 'chart' }, rings), el('div', { className: 'side' }, bar, about, list));
  const welcome = el('section', { className: 'start' }, el('h1', { textContent: 'Was belegt den Platz?' }),
    el('p', { textContent: 'Wähle einen Ordner. Die größten Einträge stehen zuerst.' }),
    el('button', { type: 'button', className: 'pick', textContent: 'Ordner wählen …', onclick: pick }),
    el('p', { textContent: 'Der Browser spricht dabei von „Hochladen“. Es wird nichts übertragen: Das Programm hat kein Netzwerk und liest nur Namen, Größen und Daten.' }),
    el('p', { textContent: 'Ganze Laufwerke scannen und aufräumen kann das kostenlose Programm für Windows, macOS und Linux: github.com/MarvKalani/k-lani-directorysize' }));
  const head = el('header', { hidden: true }, el('button', { type: 'button', className: 'pick', textContent: 'Ordner wählen …', onclick: pick }), trail);
  status.hidden = true;
  screen.replaceChildren(el('div', { className: 'd' }, el('style', { textContent: STYLE }), head, welcome, result, status, chooser));
  host.translate?.(TRANSLATIONS);

  const number = (n) => n.toLocaleString(host.language);
  function bytes(n) {
    const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
    let unit = 0;
    while (n >= 1024 && unit < units.length - 1) { n /= 1024; unit++; }
    const digits = !unit ? 0 : n >= 100 ? 1 : 2;
    return n.toLocaleString(host.language, { minimumFractionDigits: digits, maximumFractionDigits: digits }) + ' ' + units[unit];
  }
  const share = (n) => view.trail.at(-1).size ? n / view.trail.at(-1).size : 0;
  const percent = (n) => share(n).toLocaleString(host.language, { style: 'percent', maximumFractionDigits: 1 });
  const files = (n) => n === 1 ? t('1 Datei') : t('{0} Dateien', number(n));
  // Own texts are ready made here, so the window's translator must leave them alone.
  const fixed = (tag, text, props = {}) => el(tag, { textContent: text, translate: false, ...props });

  function say(text, bad = false) {
    status.hidden = !text;
    status.translate = false;
    status.textContent = text;
    status.classList.toggle('bad', bad);
  }
  function go(id) {
    const next = core.show(id, host.language === 'de');
    if (!next) return;
    folder = id;
    view = next;
    renderTrail();
    renderRings();
    renderList();
    const here = view.trail.at(-1);
    say([files(here.files), here.folders === 1 ? t('1 Ordner') : t('{0} Ordner', number(here.folders)), t('Dateigrößen, der belegte Platz auf dem Laufwerk kann abweichen')].join(' · '));
  }
  function renderTrail() {
    trail.replaceChildren(...view.trail.flatMap((x, i) => [...(i ? [fixed('i', '›')] : []),
      fixed('button', x.name, { type: 'button', onclick: () => go(x.id) })]));
    trail.scrollLeft = trail.scrollWidth;
  }
  function renderRings() {
    const here = view.trail.at(-1), up = view.trail.at(-2), levels = Math.max(1, ...view.rings.map((x) => x[1] + 1));
    const title = draw('text', { y: -1 }), detail = draw('text', { y: 11, class: 'small' });
    const label = (size, name) => { title.textContent = bytes(size); detail.textContent = name.length > 17 ? name.slice(0, 16) + '…' : name; };
    const hole = draw('circle', { r: HOLE * RADIUS - 1, class: 'hole' });
    if (up) {
      hole.append(draw('title', {}, t('Eine Ebene nach oben')));
      hole.onclick = () => go(up.id);
    } else hole.style.cursor = 'default';
    const arcs = view.rings.map(([id, depth, from, to, size, family, dir, name]) => {
      const path = draw('path', { d: sector(from, to, ...band(depth, levels)), fill: colour(family, depth, !!dir), ...(dir ? { class: 'go' } : {}) });
      // A hovered arc lights up together with everything inside and around it.
      path.onpointerenter = () => {
        rings.classList.add('on');
        arcs.forEach(([other, d, a, b]) => {
          const inside = (x, y, u, v) => x >= u - 1e-4 && y <= v + 1e-4;
          other.classList.toggle('hot', d >= depth ? inside(a, b, from, to) : inside(from, to, a, b));
        });
        label(size, id < 0 ? t('Kleinere Einträge') : name);
      };
      if (dir) path.onclick = () => go(id);
      return [path, depth, from, to];
    });
    rings.onpointerleave = () => { rings.classList.remove('on'); label(here.size, here.name); };
    label(here.size, here.name);
    rings.replaceChildren(...arcs.map(([path]) => path), hole, title, detail);
  }
  function row(item, options) {
    const props = { className: 'row', translate: false, ...(options.run ? { type: 'button', onclick: options.run } : {}) };
    const name = el('b', { textContent: options.name ?? item.name, title: options.title ?? item.name });
    if (item.about) name.append(el('i', { className: 'tag ' + item.about.verdict, textContent: item.about.label, title: item.about.what + ' ' + item.about.how, style: 'font-style:normal' }));
    const line = el('hr');
    line.style.setProperty('--w', (share(item.size) * 100).toFixed(2) + '%');
    if (options.colour) line.style.setProperty('--c', options.colour);
    return el(options.run ? 'button' : 'div', props, name, el('span', { textContent: bytes(item.size) }),
      el('small', { textContent: options.detail }), el('small', { textContent: percent(item.size) }), line);
  }
  function renderList() {
    for (const button of tabs) {
      const on = button.dataset.tab === tab;
      button.setAttribute('aria-selected', String(on));
      button.tabIndex = on ? 0 : -1;
    }
    about.hidden = !view.about;
    if (view.about) about.replaceChildren(el('strong', { textContent: view.about.label }), el('p', { textContent: view.about.what }), el('p', { textContent: view.about.how }));
    const day = (seconds) => seconds > 0 ? new Date(seconds * 1000).toLocaleDateString(host.language) : '';
    const families = new Map(view.rings.filter((x) => !x[1] && x[0] >= 0).map((x) => [x[0], x[5]]));
    let rows;
    if (tab === 'items') {
      rows = view.items.map((x) => row(x, { name: (x.dir ? '📁 ' : '') + x.name, detail: x.dir ? files(x.files) : day(x.time), run: x.dir && (() => go(x.id)), colour: colour(families.get(x.id) ?? -1) }));
      if (view.count > view.items.length) rows.push(fixed('p', t('{0} weitere kleinere Einträge', number(view.count - view.items.length)), { className: 'note' }));
    } else if (tab === 'largest') rows = view.largest.map((x) => row(x, { title: (x.path ? x.path + '/' : '') + x.name, detail: [x.path, day(x.time)].filter(Boolean).join(' · '), run: x.parent !== folder && (() => { tab = 'items'; go(x.parent); }) }));
    else rows = view.types.map((x) => row(x, { name: x.name ? '.' + x.name : t('Ohne Endung'), detail: files(x.files) }));
    list.replaceChildren(...rows);
    list.scrollTop = 0;
  }

  chooser.onchange = async () => {
    const chosen = [...chooser.files];
    chooser.value = '';
    if (!chosen.length) { say(t('Der Ordner enthält keine Dateien.'), true); return; }
    busy = true;
    try {
      const path = (file) => file.webkitRelativePath || file.name, root = path(chosen[0]).split('/')[0];
      core.begin(root);
      for (let i = 0; i < chosen.length; i += 4000) {
        core.add(chosen.slice(i, i + 4000).map((f) => path(f).slice(root.length + 1) + '\0' + f.size + '\0' + Math.floor(f.lastModified / 1000) + '\0').join(''));
        say(t('Dateien werden gelesen … {0}', number(Math.min(i + 4000, chosen.length)) + ' / ' + number(chosen.length)));
        await new Promise((resolve) => setTimeout(resolve));
      }
      welcome.hidden = true;
      head.hidden = result.hidden = false;
      tab = 'items';
      go(0);
    } catch (error) { say(error?.message || String(error), true); }
    finally { busy = false; }
  };
  host.onLanguage?.(() => { if (view) go(folder); });
  return { stop() {} };
}
