// Languages of the desktop. German is the source text in the code; every other
// language is one file, lang/<code>.json, that maps German texts to its own.
// The page is translated as it is built, so no other module needs to know.
// Names of files and anything inside translate="no" stay as they are.
export const LANGUAGES = { de: 'Deutsch', en: 'English', fr: 'Français', es: 'Español' };
const LOCALES = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };
const KEY = 'desktop-language';
const ATTRIBUTES = ['title', 'aria-label', 'placeholder', 'data-label', 'alt', 'label'];
const KEEP = '[translate="no"],textarea,code,script,style,[contenteditable="true"]';

// The choice of the user, else the language of the browser, else English.
export function pickLanguage(saved, preferred = []) {
  if (Object.hasOwn(LANGUAGES, saved ?? '')) return saved;
  for (const tag of preferred) {
    const code = String(tag).slice(0, 2).toLowerCase();
    if (Object.hasOwn(LANGUAGES, code)) return code;
  }
  return 'en';
}

// "„{0}“ ersetzen?" matches any name at {0}. Longer texts win over shorter ones.
export function createTranslator(texts) {
  const exact = new Map(), patterns = [], cache = new Map();
  for (const [from, to] of Object.entries(texts)) {
    if (!/\{\d\}/.test(from)) { exact.set(from, to); continue; }
    const order = [], quoted = new Set([...from.matchAll(/„\{(\d)\}/g)].map((m) => m[1]));
    const source = from.split(/(\{\d\})/).map((part) => {
      if (!/^\{\d\}$/.test(part)) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      order.push(part[1]);
      return '([^]+?)';
    }).join('');
    patterns.push({ test: new RegExp('^' + source + '$'), order, quoted, to, weight: from.replace(/\{\d\}/g, '').length });
  }
  patterns.sort((a, b) => b.weight - a.weight);
  function find(text) {
    if (exact.has(text)) return exact.get(text);
    for (const { test, order, quoted, to } of patterns) {
      const match = test.exec(text);
      if (!match) continue;
      return to.replace(/\{(\d)\}/g, (_, n) => {
        const value = match[order.indexOf(n) + 1];
        // Quoted values are names the user chose; others may be our own words.
        if (quoted.has(n)) return value;
        const counted = /^\d[\d.,]* \p{L}+$/u.test(value); // "9 Dateien"
        return exact.get(value) ?? ((counted || value.includes(' · ')) && find(value) || value);
      });
    }
    // Texts put together from several parts: "12,4 GB frei · App entpackt 3 MB".
    for (const separator of [' · ', ': ', ' — ', '\n']) {
      if (!text.includes(separator)) continue;
      const parts = text.split(separator), done = parts.map((part) => find(part) ?? part);
      if (done.some((part, i) => part !== parts[i])) return done.join(separator);
    }
    const lead = /^([\d.,]+|[^\p{L}\p{N}\s]+) (.+)$/su.exec(text);
    const rest = lead && find(lead[2]);
    return rest ? lead[1] + ' ' + rest : undefined;
  }
  return (text) => {
    const core = text.trim().replace(/\s+/g, ' ');
    if (core.length < 2 || core.length > 2000 || !/\p{L}/u.test(core)) return text;
    let found = cache.get(core);
    if (found === undefined) {
      found = find(core) ?? null;
      if (cache.size > 3000) cache.clear();
      cache.set(core, found);
    }
    return found === null ? text : text.match(/^\s*/)[0] + found + text.match(/\s*$/)[0];
  };
}

let language = 'de', translate = (text) => text, translating = false, observer = null;
const originals = new WeakMap(); // text node -> { from, to }
const attributes = new WeakMap(); // element -> { name: { from, to } }

export const getLanguage = () => language;
export const locale = () => LOCALES[language];
export const t = (text) => translate(text);

function apply(holder, current, write) {
  // Text we did not write ourselves is new source text.
  const from = holder && current === holder.to ? holder.from : current;
  const to = translate(from);
  if (to !== current) write(to);
  return { from, to };
}
function visitText(node) {
  const known = originals.get(node);
  if (known && node.data === known.to && known.by === translate) return;
  if (node.parentElement?.closest(KEEP)) return;
  originals.set(node, { ...apply(known, node.data, (to) => { node.data = to; }), by: translate });
}
function visitAttributes(element) {
  if (element.closest('[translate="no"]')) return;
  for (const name of ATTRIBUTES) {
    const current = element.getAttribute(name);
    if (!current) continue;
    const known = attributes.get(element) || {};
    if (known[name] && known[name].to === current && known[name].by === translate) continue;
    known[name] = { ...apply(known[name], current, (to) => element.setAttribute(name, to)), by: translate };
    attributes.set(element, known);
  }
}
function visit(node) {
  if (node.nodeType === Node.TEXT_NODE) return visitText(node);
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  visitAttributes(node);
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeType === Node.TEXT_NODE) visitText(walker.currentNode);
    else visitAttributes(walker.currentNode);
  }
}
function observe() {
  observer ??= new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes) {
      if (type === 'characterData') visitText(target);
      else if (type === 'attributes') visitAttributes(target);
      else addedNodes.forEach(visit);
    }
  });
  observer.disconnect();
  if (translating)
    observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES,
    });
}

// Translates the whole document from German with these texts (null: German).
// Installed programs use this too, through host.translate() in runner.html.
export function useTexts(code, texts) {
  language = code;
  translate = texts ? createTranslator(texts) : (text) => text;
  translating = !!texts;
  document.documentElement.lang = code;
  observe();
  visit(document.documentElement);
}

export async function setLanguage(next, { save = true } = {}) {
  if (!Object.hasOwn(LANGUAGES, next)) return;
  let texts = null;
  if (next !== 'de') {
    // Again if the network cuts the connection.
    for (let n = 1; !texts; n++) {
      try {
        const response = await fetch('./lang/' + next + '.json');
        if (!response.ok) throw Error('Sprache konnte nicht geladen werden.');
        texts = await response.json();
      } catch (error) {
        if (n === 4) throw error;
        await new Promise((resolve) => setTimeout(resolve, 250 * n));
      }
    }
  }
  useTexts(next, texts);
  if (save) localStorage.setItem(KEY, next);
  document.dispatchEvent(new CustomEvent('desktop-language', { detail: next }));
}

function browserLanguages() {
  return [...(navigator.languages || []), navigator.language].filter(Boolean);
}

export async function startLanguage() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage may be blocked */ }
  try {
    const wanted = pickLanguage(saved, browserLanguages());
    if (wanted !== 'de') await setLanguage(wanted, { save: false });
  } catch { /* German stays usable */ } finally {
    delete document.documentElement.dataset.translating;
  }
}
