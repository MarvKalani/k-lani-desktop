// K-LANI Code Translator for K-LANI Desktop: source code on the left, a reading
// aid in another language on the right. The translation runs in the unchanged
// module of https://code-translator.k-lani.com (code-translator.wasm), the
// editor is Monaco from npm.
// Required Notice: Copyright Marvin Kalani (https://code-translator.k-lani.com)
// PolyForm Noncommercial License 1.0.0, see LICENSE.md in this folder.
const STYLE = `
.ct{position:fixed;inset:0;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:#dfe5ec;background:#0d1015;color-scheme:dark}
.ct button,.ct select{font:inherit;color:inherit;background:#1a2029;border:1px solid #323b47;border-radius:6px;padding:6px 10px;cursor:pointer}
.ct button:hover,.ct select:hover{background:#252d38}.ct button.main{background:#b94a08;border-color:#b94a08;color:#fff}.ct button.main:hover{background:#a34106}
.ct :is(button,select,input):focus-visible{outline:2px solid #ff7417;outline-offset:1px}.ct button:disabled{opacity:.45;cursor:default}
.ct>header{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:#141920;border-bottom:1px solid #28303b}
.ct>header>span{flex:1}.ct label{display:flex;align-items:center;gap:6px;color:#a8b2be}
.ct>main{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#28303b}
.ct section{min-width:0;min-height:0;display:flex;flex-direction:column;background:#0d1015}
.ct section>div:first-child{display:flex;align-items:center;gap:8px;padding:7px 10px;color:#a8b2be}
.ct section select{min-width:0;max-width:100%}.ct section b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.ct .code{flex:1;min-height:0}
.ct .hit{background:#ff741733;border-radius:2px}.ct .issue{background:#ffc52922}
.ct ul{margin:0;padding:4px 10px;max-height:96px;overflow:auto;list-style:none;background:#141920;border-top:1px solid #28303b}
.ct li button{background:none;border:0;padding:3px 0;text-align:left;color:#ffd166}.ct [hidden]{display:none!important}
.ct>footer{display:flex;flex-wrap:wrap;gap:2px 14px;padding:6px 10px;background:#141920;border-top:1px solid #28303b;color:#a8b2be}.ct footer output{flex:1;min-width:180px}.ct footer output.bad{color:#ff9d8f}
@media(max-width:640px){.ct>main{grid-template-columns:1fr;grid-template-rows:1fr 1fr}.ct>header>span{display:none}}`;
const TRANSLATIONS = {
  en: { "Neu": "New", "Öffnen": "Open", "Beispiel": "Example", "Ergebnis kopieren": "Copy result", "Ergebnis speichern": "Save result", "Cursor verbinden": "Link cursors", "Quelltext": "Source code", "Lesbar als": "Readable as",
    "Erklärung auf Deutsch": "Explanation in German", "Erklärung auf Englisch": "Explanation in English", "Lesehilfe, keine fertige Portierung. Vor dem Einsatz prüfen.": "A reading aid, not a finished port. Check it before use.",
    "Frei für nichtkommerzielle Nutzung. Firmenlizenz: code-translator.k-lani.com": "Free for noncommercial use. Business licence: code-translator.k-lani.com",
    "Code eingeben oder eine Datei öffnen.": "Enter code or open a file.", "Übersetzt.": "Translated.", "{0} Hinweise zum Ergebnis": "{0} notes on the result", "1 Hinweis zum Ergebnis": "1 note on the result",
    "Der Quelltext ist zu lang (höchstens 100.000 Bytes).": "The source code is too long (100,000 bytes at most).", "Dieser Quelltext lässt sich nicht übersetzen.": "This source code cannot be translated.", "Kopiert.": "Copied.", "Bitte mit Strg + C kopieren.": "Please copy with Ctrl + C.",
    "Gespeichert: {0}": "Saved: {0}", "Geöffnet: {0}": "Opened: {0}", "Diese Dateiart kennt der Translator nicht. Bitte die Sprache links wählen.": "The translator does not know this file type. Please choose the language on the left.",
    "Quelltext ersetzen?": "Replace the source code?", "Deine Änderungen am Quelltext gehen verloren.": "Your changes to the source code will be lost.", "Bestandteil fehlt. Bitte neu installieren.": "A component is missing. Please reinstall." },
  fr: { "Neu": "Nouveau", "Öffnen": "Ouvrir", "Beispiel": "Exemple", "Ergebnis kopieren": "Copier le résultat", "Ergebnis speichern": "Enregistrer le résultat", "Cursor verbinden": "Lier les curseurs", "Quelltext": "Code source", "Lesbar als": "Lisible en",
    "Erklärung auf Deutsch": "Explication en allemand", "Erklärung auf Englisch": "Explication en anglais", "Lesehilfe, keine fertige Portierung. Vor dem Einsatz prüfen.": "Une aide à la lecture, pas un portage fini. À vérifier avant usage.",
    "Frei für nichtkommerzielle Nutzung. Firmenlizenz: code-translator.k-lani.com": "Gratuit pour un usage non commercial. Licence professionnelle : code-translator.k-lani.com",
    "Code eingeben oder eine Datei öffnen.": "Saisissez du code ou ouvrez un fichier.", "Übersetzt.": "Traduit.", "{0} Hinweise zum Ergebnis": "{0} remarques sur le résultat", "1 Hinweis zum Ergebnis": "1 remarque sur le résultat",
    "Der Quelltext ist zu lang (höchstens 100.000 Bytes).": "Le code source est trop long (100 000 octets maximum).", "Dieser Quelltext lässt sich nicht übersetzen.": "Ce code source ne peut pas être traduit.", "Kopiert.": "Copié.", "Bitte mit Strg + C kopieren.": "Copiez avec Ctrl + C.",
    "Gespeichert: {0}": "Enregistré : {0}", "Geöffnet: {0}": "Ouvert : {0}", "Diese Dateiart kennt der Translator nicht. Bitte die Sprache links wählen.": "Le traducteur ne connaît pas ce type de fichier. Choisissez le langage à gauche.",
    "Quelltext ersetzen?": "Remplacer le code source ?", "Deine Änderungen am Quelltext gehen verloren.": "Vos modifications du code source seront perdues.", "Bestandteil fehlt. Bitte neu installieren.": "Un composant manque. Veuillez réinstaller." },
  es: { "Neu": "Nuevo", "Öffnen": "Abrir", "Beispiel": "Ejemplo", "Ergebnis kopieren": "Copiar resultado", "Ergebnis speichern": "Guardar resultado", "Cursor verbinden": "Vincular cursores", "Quelltext": "Código fuente", "Lesbar als": "Legible como",
    "Erklärung auf Deutsch": "Explicación en alemán", "Erklärung auf Englisch": "Explicación en inglés", "Lesehilfe, keine fertige Portierung. Vor dem Einsatz prüfen.": "Una ayuda de lectura, no una adaptación terminada. Revísala antes de usarla.",
    "Frei für nichtkommerzielle Nutzung. Firmenlizenz: code-translator.k-lani.com": "Gratis para uso no comercial. Licencia para empresas: code-translator.k-lani.com",
    "Code eingeben oder eine Datei öffnen.": "Escribe código o abre un archivo.", "Übersetzt.": "Traducido.", "{0} Hinweise zum Ergebnis": "{0} avisos sobre el resultado", "1 Hinweis zum Ergebnis": "1 aviso sobre el resultado",
    "Der Quelltext ist zu lang (höchstens 100.000 Bytes).": "El código fuente es demasiado largo (100.000 bytes como máximo).", "Dieser Quelltext lässt sich nicht übersetzen.": "Este código fuente no se puede traducir.", "Kopiert.": "Copiado.", "Bitte mit Strg + C kopieren.": "Copia con Ctrl + C.",
    "Gespeichert: {0}": "Guardado: {0}", "Geöffnet: {0}": "Abierto: {0}", "Diese Dateiart kennt der Translator nicht. Bitte die Sprache links wählen.": "El traductor no conoce este tipo de archivo. Elige el lenguaje a la izquierda.",
    "Quelltext ersetzen?": "¿Reemplazar el código fuente?", "Deine Änderungen am Quelltext gehen verloren.": "Se perderán tus cambios en el código fuente.", "Bestandteil fehlt. Bitte neu installieren.": "Falta un componente. Vuelve a instalarlo." },
};
// Number in the module, name, name in Monaco, file extensions (the first one for saving).
const LANGUAGES = [
  [0, 'C', 'cpp', 'c h'], [1, 'C++', 'cpp', 'cpp cc cxx hpp hh'], [2, 'C#', 'csharp', 'cs'], [3, 'Elixir', 'elixir', 'ex exs'], [4, 'Erlang', '', 'erl hrl'], [5, 'Go', 'go', 'go'],
  [6, 'Java', 'java', 'java'], [7, 'JavaScript', 'javascript', 'js mjs cjs jsx'], [8, 'Kotlin', 'kotlin', 'kt kts'], [9, 'PHP', 'php', 'php'], [10, 'Python', 'python', 'py'], [11, 'Ruby', 'ruby', 'rb'],
  [12, 'Rust', 'rust', 'rs'], [13, 'Swift', 'swift', 'swift'], [14, 'TypeScript', 'typescript', 'ts mts cts tsx'], [15, 'VB.NET', 'vb', 'vb'], [16, 'Zig', '', 'zig'],
].map(([id, name, monaco, files]) => ({ id, name, monaco, files: files.split(' ') }));
const TARGETS = [...LANGUAGES, { id: 17, name: 'Erklärung auf Deutsch', files: ['txt'] }, { id: 18, name: 'Erklärung auf Englisch', files: ['txt'] }];
const EXAMPLES = {
  0: "// Calculate an invoice total and apply a prepaid discount.\ndouble calculate_invoice_total(double net_total, double tax_rate, int is_prepaid) {\n    double tax = net_total * tax_rate / 100.0;\n    double total = net_total + tax;\n\n    if (is_prepaid) {\n        total -= 10.0;\n    }\n\n    return total;\n}",
  1: "// Calculate an invoice total and apply a prepaid discount.\ndouble calculateInvoiceTotal(double netTotal, double taxRate, bool isPrepaid) {\n    const double tax = netTotal * taxRate / 100.0;\n    double total = netTotal + tax;\n\n    if (isPrepaid) {\n        total -= 10.0;\n    }\n\n    return total;\n}",
  2: "// Calculate an invoice total and apply a prepaid discount.\npublic static decimal CalculateInvoiceTotal(decimal netTotal, decimal taxRate, bool isPrepaid)\n{\n    decimal tax = netTotal * taxRate / 100m;\n    decimal total = netTotal + tax;\n\n    if (isPrepaid)\n        total -= 10m;\n\n    return total;\n}",
  3: "defmodule Invoice do\n  # Calculate an invoice total and apply a prepaid discount.\n  def calculate_total(net_total, tax_rate, is_prepaid) do\n    tax = net_total * tax_rate / 100\n    total = net_total + tax\n\n    if is_prepaid do\n      total - 10\n    else\n      total\n    end\n  end\nend",
  4: "-module(invoice).\n-export([calculate_total/3]).\n\n% Calculate an invoice total and apply a prepaid discount.\ncalculate_total(NetTotal, TaxRate, IsPrepaid) ->\n    Tax = NetTotal * TaxRate / 100,\n    Total = NetTotal + Tax,\n    case IsPrepaid of\n        true -> Total - 10;\n        false -> Total\n    end.",
  5: "// CalculateInvoiceTotal calculates tax and applies a prepaid discount.\nfunc CalculateInvoiceTotal(netTotal float64, taxRate float64, isPrepaid bool) float64 {\n    tax := netTotal * taxRate / 100\n    total := netTotal + tax\n\n    if isPrepaid {\n        total -= 10\n    }\n\n    return total\n}",
  6: "// Calculate an invoice total and apply a prepaid discount.\npublic static double calculateInvoiceTotal(double netTotal, double taxRate, boolean isPrepaid) {\n    double tax = netTotal * taxRate / 100.0;\n    double total = netTotal + tax;\n\n    if (isPrepaid) {\n        total -= 10.0;\n    }\n\n    return total;\n}",
  7: "// Calculate an invoice total and apply a prepaid discount.\nfunction calculateInvoiceTotal(netTotal, taxRate, isPrepaid) {\n    const tax = netTotal * taxRate / 100;\n    let total = netTotal + tax;\n\n    if (isPrepaid) {\n        total -= 10;\n    }\n\n    return total;\n}",
  8: "// Calculate an invoice total and apply a prepaid discount.\nfun calculateInvoiceTotal(netTotal: Double, taxRate: Double, isPrepaid: Boolean): Double {\n    val tax = netTotal * taxRate / 100.0\n    var total = netTotal + tax\n\n    if (isPrepaid) {\n        total -= 10.0\n    }\n\n    return total\n}",
  9: "<?php\n\n// Calculate an invoice total and apply a prepaid discount.\nfunction calculateInvoiceTotal(float $netTotal, float $taxRate, bool $isPrepaid): float {\n    $tax = $netTotal * $taxRate / 100.0;\n    $total = $netTotal + $tax;\n\n    if ($isPrepaid) {\n        $total -= 10.0;\n    }\n\n    return $total;\n}",
  10: "# Calculate an invoice total and apply a prepaid discount.\ndef calculate_invoice_total(net_total: float, tax_rate: float, is_prepaid: bool) -> float:\n    tax = net_total * tax_rate / 100.0\n    total = net_total + tax\n\n    if is_prepaid:\n        total -= 10.0\n\n    return total",
  11: "# Calculate an invoice total and apply a prepaid discount.\ndef calculate_invoice_total(net_total, tax_rate, is_prepaid)\n  tax = net_total * tax_rate / 100.0\n  total = net_total + tax\n\n  if is_prepaid\n    total -= 10.0\n  end\n\n  total\nend",
  12: "/// Calculate an invoice total and apply a prepaid discount.\npub fn calculate_invoice_total(net_total: f64, tax_rate: f64, is_prepaid: bool) -> f64 {\n    let tax = net_total * tax_rate / 100.0;\n    let mut total = net_total + tax;\n\n    if is_prepaid {\n        total -= 10.0;\n    }\n\n    total\n}",
  13: "// Calculate an invoice total and apply a prepaid discount.\nfunc calculateInvoiceTotal(netTotal: Double, taxRate: Double, isPrepaid: Bool) -> Double {\n    let tax = netTotal * taxRate / 100.0\n    var total = netTotal + tax\n\n    if isPrepaid {\n        total -= 10.0\n    }\n\n    return total\n}",
  14: "// Calculate an invoice total and apply a prepaid discount.\nfunction calculateInvoiceTotal(netTotal: number, taxRate: number, isPrepaid: boolean): number {\n    const tax = netTotal * taxRate / 100;\n    let total = netTotal + tax;\n\n    if (isPrepaid) {\n        total -= 10;\n    }\n\n    return total;\n}",
  15: "' Calculate an invoice total and apply a prepaid discount.\nPublic Shared Function CalculateInvoiceTotal(\n    netTotal As Decimal,\n    taxRate As Decimal,\n    isPrepaid As Boolean\n) As Decimal\n    Dim tax As Decimal = netTotal * taxRate / 100D\n    Dim total As Decimal = netTotal + tax\n\n    If isPrepaid Then\n        total -= 10D\n    End If\n\n    Return total\nEnd Function",
  16: "// Calculate an invoice total and apply a prepaid discount.\nfn calculateInvoiceTotal(netTotal: f64, taxRate: f64, isPrepaid: bool) f64 {\n    const tax = netTotal * taxRate / 100.0;\n    var total = netTotal + tax;\n\n    if (isPrepaid) {\n        total -= 10.0;\n    }\n\n    return total;\n}",
};

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function loadCore(address) {
  const { instance } = await WebAssembly.instantiate(await (await fetch(address)).arrayBuffer());
  const core = instance.exports, encoder = new TextEncoder(), decoder = new TextDecoder();
  return (source, from, to) => {
    const bytes = encoder.encode(source);
    if (bytes.length > 100000) throw Error('Der Quelltext ist zu lang (höchstens 100.000 Bytes).');
    const input = core.klt_allocate(bytes.length);
    new Uint8Array(core.memory.buffer, input, bytes.length).set(bytes);
    const output = core.klt_translate(input, bytes.length, from, to), length = core.klt_output_length();
    try {
      if (core.klt_output_status() !== 0) throw Error('Dieser Quelltext lässt sich nicht übersetzen.');
      const result = JSON.parse(decoder.decode(new Uint8Array(core.memory.buffer, output, length)));
      if (result.schemaVersion !== 1 || typeof result.output !== 'string') throw Error('Dieser Quelltext lässt sich nicht übersetzen.');
      return { output: result.output, mappings: result.mappings ?? [], notes: result.diagnostics ?? [] };
    } finally {
      core.klt_deallocate(input, bytes.length);
      core.klt_free_output(output, length);
    }
  };
}

async function loadEditor(parts) {
  self.MonacoEnvironment = { getWorker: () => new Worker(parts['editor-worker'], { type: 'module' }) };
  document.head.append(el('link', { rel: 'stylesheet', href: parts['monaco-css'] }));
  const monaco = await import(parts.monaco), ready = new Map();
  // Only the colours of a language are used. Under a name of their own, TypeScript
  // and JavaScript do not start Monaco's compiler, which would report false errors.
  const language = (name) => {
    if (!name) return Promise.resolve('plaintext');
    if (!ready.has(name)) ready.set(name, (async () => {
      const id = 'klt-' + name;
      monaco.languages.register({ id });
      try {
        const loaded = await monaco.languages.getLanguages().find((x) => x.id === name && x.loader)?.loader();
        if (!loaded?.language) return 'plaintext';
        monaco.languages.setMonarchTokensProvider(id, loaded.language);
        if (loaded.conf) monaco.languages.setLanguageConfiguration(id, loaded.conf);
        return id;
      } catch { return 'plaintext'; }
    })());
    return ready.get(name);
  };
  return { monaco, language };
}

// The smallest translated range around the cursor, or the first one in its line.
function nearest(mappings, side, line, character) {
  const size = (r) => (r.end.line - r.start.line) * 10000 + r.end.character - r.start.character;
  const usable = mappings.filter((m) => m.sourceRange && m.targetRange);
  const around = usable.filter(({ [side]: r }) => (r.start.line < line || (r.start.line === line && r.start.character <= character)) && (r.end.line > line || (r.end.line === line && r.end.character >= character)));
  const found = around.length ? around : usable.filter(({ [side]: r }) => r.start.line === line);
  return found.sort((a, b) => size(a[side]) - size(b[side]))[0];
}

export async function start(screen, parts, host) {
  for (const name of ['core', 'monaco', 'monaco-css', 'editor-worker']) if (!parts[name]) throw Error('Bestandteil fehlt. Bitte neu installieren.');
  const [translate, { monaco, language }] = await Promise.all([loadCore(parts.core), loadEditor(parts)]);
  const t = (text, ...values) => values.reduce((s, v, i) => s.replace('{' + i + '}', v), host.t(text));
  let file = null, clean = '', result = null, timer, following = false;

  const status = el('output'), notes = el('ul', { hidden: true, translate: false }), title = el('b', { translate: false });
  const choice = (list, label) => {
    const select = el('select', {}, ...list.map((x) => el('option', { value: x.id, textContent: x.name, ...(x.id < 17 ? { translate: false } : {}) })));
    select.setAttribute('aria-label', label);
    return select;
  };
  const from = choice(LANGUAGES, 'Quelltext'), to = choice(TARGETS, 'Lesbar als');
  const follow = el('input', { type: 'checkbox', checked: true });
  const left = el('div', { className: 'code', translate: false }), right = el('div', { className: 'code', translate: false });
  const button = (label, action, cls = '') => el('button', { type: 'button', textContent: label, className: cls, onclick: () => guard(action) });
  const copy = button('Ergebnis kopieren', copyResult), save = button('Ergebnis speichern', saveResult, 'main');
  screen.replaceChildren(el('div', { className: 'ct' }, el('style', { textContent: STYLE }),
    el('header', {}, button('Neu', () => replace('', null)), button('Öffnen', async () => { const f = await host.files.pick(); if (f) await open(f); }), button('Beispiel', example), el('span'),
      el('label', {}, follow, el('span', { textContent: 'Cursor verbinden' })), copy, save),
    el('main', {}, el('section', {}, el('div', {}, from, title), left), el('section', {}, el('div', {}, to), right)), notes,
    el('footer', {}, status, el('span', { textContent: 'Lesehilfe, keine fertige Portierung. Vor dem Einsatz prüfen.' }), el('span', { textContent: 'Frei für nichtkommerzielle Nutzung. Firmenlizenz: code-translator.k-lani.com' }))));
  host.translate?.(TRANSLATIONS);

  const say = (text, bad = false) => { status.translate = false; status.textContent = text; status.classList.toggle('bad', bad); };
  async function guard(action) {
    try { await action(); } catch (e) { say(t(e?.message || String(e)), true); }
  }
  const options = { theme: 'vs-dark', fontSize: 13, lineHeight: 21, automaticLayout: true, minimap: { enabled: false }, scrollBeyondLastLine: false, padding: { top: 10 }, stickyScroll: { enabled: false }, lineNumbersMinChars: 3, fontFamily: '"Cascadia Code", "Liberation Mono", monospace' };
  const source = monaco.editor.create(left, { ...options, value: '', language: 'plaintext', ariaLabel: t('Quelltext') });
  const target = monaco.editor.create(right, { ...options, value: '', language: 'plaintext', readOnly: true, domReadOnly: true, ariaLabel: t('Lesbar als') });
  const marks = [source.createDecorationsCollection(), target.createDecorationsCollection()];
  const issues = [source.createDecorationsCollection(), target.createDecorationsCollection()];
  const range = (r) => new monaco.Range(r.start.line + 1, r.start.character + 1, r.end.line + 1, r.end.character + 1);
  const current = (list, select) => list.find((x) => x.id === Number(select.value));

  async function colours() {
    const [a, b] = await Promise.all([language(current(LANGUAGES, from).monaco), language(current(TARGETS, to).monaco)]);
    monaco.editor.setModelLanguage(source.getModel(), a);
    monaco.editor.setModelLanguage(target.getModel(), b);
    target.updateOptions({ wordWrap: Number(to.value) > 16 ? 'on' : 'off' });
  }
  function run() {
    clearTimeout(timer);
    marks.forEach((m) => m.clear());
    issues.forEach((m) => m.clear());
    result = null;
    let text = '', message = t('Code eingeben oder eine Datei öffnen.'), bad = false;
    if (source.getValue().trim()) {
      try {
        result = translate(source.getValue(), Number(from.value), Number(to.value));
        text = result.output;
        const count = result.notes.length;
        message = !count ? t('Übersetzt.') : count === 1 ? t('1 Hinweis zum Ergebnis') : t('{0} Hinweise zum Ergebnis', count);
      } catch (error) { message = t(error.message); bad = true; }
    }
    target.setValue(text);
    copy.disabled = save.disabled = !result;
    const list = result?.notes ?? [];
    notes.hidden = !list.length;
    notes.replaceChildren(...list.slice(0, 100).map((note) => el('li', {}, el('button', { type: 'button', textContent: (note.sourceRange ? note.sourceRange.start.line + 1 + ': ' : '') + note.message, onclick: () => {
      for (const [editor, r] of [[source, note.sourceRange], [target, note.targetRange]]) if (r) editor.revealRangeInCenter(range(r));
      if (note.sourceRange) { source.setPosition({ lineNumber: note.sourceRange.start.line + 1, column: note.sourceRange.start.character + 1 }); source.focus(); }
    } }))));
    issues[0].set(list.filter((x) => x.sourceRange).map((x) => ({ range: range(x.sourceRange), options: { className: 'issue', isWholeLine: true } })));
    issues[1].set(list.filter((x) => x.targetRange).map((x) => ({ range: range(x.targetRange), options: { className: 'issue', isWholeLine: true } })));
    say(message, bad);
  }
  function connect(own, other, side, opposite) {
    own.onDidChangeCursorPosition(({ position }) => {
      if (following || !result || !own.hasTextFocus()) return;
      const hit = follow.checked && nearest(result.mappings, side, position.lineNumber - 1, position.column - 1);
      if (!hit) { marks.forEach((m) => m.clear()); return; }
      following = true;
      const at = own === source ? 0 : 1;
      marks[at].set([{ range: range(hit[side]), options: { inlineClassName: 'hit' } }]);
      marks[1 - at].set([{ range: range(hit[opposite]), options: { inlineClassName: 'hit' } }]);
      other.revealRangeInCenterIfOutsideViewport(range(hit[opposite]));
      following = false;
    });
  }
  connect(source, target, 'sourceRange', 'targetRange');
  connect(target, source, 'targetRange', 'sourceRange');

  // The result can always be made again, so only own changes to the source count.
  const changed = () => source.getValue() !== clean;
  source.onDidChangeModelContent(() => { host.dirty(changed()); clearTimeout(timer); timer = setTimeout(run, 180); });
  async function replace(text, next, id) {
    if (changed() && !await host.confirm('Quelltext ersetzen?', 'Deine Änderungen am Quelltext gehen verloren.')) return false;
    clean = text.replace(/\r\n?/g, '\n');
    file = next;
    title.textContent = next?.name ?? '';
    if (id !== undefined) from.value = id;
    if (from.value === to.value) to.value = from.value === '10' ? '14' : '10';
    source.setValue(clean);
    host.dirty(false);
    run();
    await colours();
    return true;
  }
  function example() { return replace(EXAMPLES[from.value], null); }
  async function open(next) {
    const ending = next.name.split('.').pop().toLowerCase(), found = LANGUAGES.find((x) => x.files.includes(ending));
    if (!await replace(new TextDecoder().decode(next.bytes), { id: next.id ?? null, name: next.name }, found?.id)) return;
    if (!found) say(t('Diese Dateiart kennt der Translator nicht. Bitte die Sprache links wählen.'), true);
    else if (result && !result.notes.length) say(t('Geöffnet: {0}', next.name));
  }
  function copyResult() {
    // The clipboard API is off in the sandbox; the classic command works after a click.
    const box = el('textarea', { value: result.output, readOnly: true });
    screen.append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    if (!done) { target.focus(); target.setSelection(target.getModel().getFullModelRange()); }
    say(t(done ? 'Kopiert.' : 'Bitte mit Strg + C kopieren.'));
  }
  async function saveResult() {
    const ending = current(TARGETS, to).files[0], base = (file?.name ?? 'Code').replace(/\.[^.]+$/, '');
    const out = await host.newFiles(file?.id ?? null);
    say(t('Gespeichert: {0}', await out.write(base + '.' + ending, new TextEncoder().encode(result.output))));
  }
  from.onchange = () => {
    // An untouched example follows the language.
    if (!file && !changed() && Object.values(EXAMPLES).includes(clean)) return guard(example);
    run();
    return guard(colours);
  };
  to.onchange = () => { run(); guard(colours); };
  host.onLanguage?.(() => run());
  from.value = 12;
  to.value = host.language === 'de' ? 17 : host.language === 'en' ? 18 : 10;
  await example();
  return { open: (next) => guard(() => open(next)), stop: () => { source.dispose(); target.dispose(); } };
}
