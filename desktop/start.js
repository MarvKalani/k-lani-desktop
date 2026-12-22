// Generated from the other files of the desktop, see README.md.
document.documentElement.dataset.started = '';
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// i18n.js
function pickLanguage(saved, preferred = []) {
  if (Object.hasOwn(LANGUAGES, saved ?? "")) return saved;
  for (const tag of preferred) {
    const code = String(tag).slice(0, 2).toLowerCase();
    if (Object.hasOwn(LANGUAGES, code)) return code;
  }
  return "en";
}
function createTranslator(texts) {
  const exact = /* @__PURE__ */ new Map(), patterns = [], cache = /* @__PURE__ */ new Map();
  for (const [from, to] of Object.entries(texts)) {
    if (!/\{\d\}/.test(from)) {
      exact.set(from, to);
      continue;
    }
    const order = [], quoted = new Set([...from.matchAll(/„\{(\d)\}/g)].map((m) => m[1]));
    const source = from.split(/(\{\d\})/).map((part) => {
      if (!/^\{\d\}$/.test(part)) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      order.push(part[1]);
      return "([^]+?)";
    }).join("");
    patterns.push({ test: new RegExp("^" + source + "$"), order, quoted, to, weight: from.replace(/\{\d\}/g, "").length });
  }
  patterns.sort((a, b) => b.weight - a.weight);
  function find(text3) {
    if (exact.has(text3)) return exact.get(text3);
    for (const { test, order, quoted, to } of patterns) {
      const match = test.exec(text3);
      if (!match) continue;
      return to.replace(/\{(\d)\}/g, (_, n) => {
        const value = match[order.indexOf(n) + 1];
        if (quoted.has(n)) return value;
        const counted = /^\d[\d.,]* \p{L}+$/u.test(value);
        return exact.get(value) ?? ((counted || value.includes(" · ")) && find(value) || value);
      });
    }
    for (const separator of [" · ", ": ", " — ", "\n"]) {
      if (!text3.includes(separator)) continue;
      const parts2 = text3.split(separator), done = parts2.map((part) => find(part) ?? part);
      if (done.some((part, i) => part !== parts2[i])) return done.join(separator);
    }
    const lead = /^([\d.,]+|[^\p{L}\p{N}\s]+) (.+)$/su.exec(text3);
    const rest = lead && find(lead[2]);
    return rest ? lead[1] + " " + rest : void 0;
  }
  return (text3) => {
    const core = text3.trim().replace(/\s+/g, " ");
    if (core.length < 2 || core.length > 2e3 || !/\p{L}/u.test(core)) return text3;
    let found = cache.get(core);
    if (found === void 0) {
      found = find(core) ?? null;
      if (cache.size > 3e3) cache.clear();
      cache.set(core, found);
    }
    return found === null ? text3 : text3.match(/^\s*/)[0] + found + text3.match(/\s*$/)[0];
  };
}
function apply(holder, current, write2) {
  const from = holder && current === holder.to ? holder.from : current;
  const to = translate(from);
  if (to !== current) write2(to);
  return { from, to };
}
function visitText(node4) {
  const known3 = originals.get(node4);
  if (known3 && node4.data === known3.to && known3.by === translate) return;
  if (node4.parentElement?.closest(KEEP)) return;
  originals.set(node4, { ...apply(known3, node4.data, (to) => {
    node4.data = to;
  }), by: translate });
}
function visitAttributes(element) {
  if (element.closest('[translate="no"]')) return;
  for (const name of ATTRIBUTES) {
    const current = element.getAttribute(name);
    if (!current) continue;
    const known3 = attributes.get(element) || {};
    if (known3[name] && known3[name].to === current && known3[name].by === translate) continue;
    known3[name] = { ...apply(known3[name], current, (to) => element.setAttribute(name, to)), by: translate };
    attributes.set(element, known3);
  }
}
function visit(node4) {
  if (node4.nodeType === Node.TEXT_NODE) return visitText(node4);
  if (node4.nodeType !== Node.ELEMENT_NODE) return;
  visitAttributes(node4);
  const walker = document.createTreeWalker(node4, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeType === Node.TEXT_NODE) visitText(walker.currentNode);
    else visitAttributes(walker.currentNode);
  }
}
function observe() {
  observer ??= new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes) {
      if (type === "characterData") visitText(target);
      else if (type === "attributes") visitAttributes(target);
      else addedNodes.forEach(visit);
    }
  });
  observer.disconnect();
  if (translating)
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES
    });
}
function useTexts(code, texts) {
  language = code;
  translate = texts ? createTranslator(texts) : (text3) => text3;
  translating = !!texts;
  document.documentElement.lang = code;
  observe();
  visit(document.documentElement);
}
async function setLanguage(next, { save: save3 = true } = {}) {
  if (!Object.hasOwn(LANGUAGES, next)) return;
  let texts = null;
  if (next !== "de") {
    for (let n = 1; !texts; n++) {
      try {
        const response = await fetch("./lang/" + next + ".json");
        if (!response.ok) throw Error("Sprache konnte nicht geladen werden.");
        texts = await response.json();
      } catch (error) {
        if (n === 4) throw error;
        await new Promise((resolve) => setTimeout(resolve, 250 * n));
      }
    }
  }
  useTexts(next, texts);
  if (save3) localStorage.setItem(KEY, next);
  document.dispatchEvent(new CustomEvent("desktop-language", { detail: next }));
}
function browserLanguages() {
  return [...navigator.languages || [], navigator.language].filter(Boolean);
}
async function startLanguage() {
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
  }
  try {
    const wanted = pickLanguage(saved, browserLanguages());
    if (wanted !== "de") await setLanguage(wanted, { save: false });
  } catch {
  } finally {
    delete document.documentElement.dataset.translating;
  }
}
var LANGUAGES, LOCALES, KEY, ATTRIBUTES, KEEP, language, translate, translating, observer, originals, attributes, getLanguage, locale, t;
var init_i18n = __esm({
  "i18n.js"() {
    LANGUAGES = { de: "Deutsch", en: "English", fr: "Français", es: "Español" };
    LOCALES = { de: "de-DE", en: "en-GB", fr: "fr-FR", es: "es-ES" };
    KEY = "desktop-language";
    ATTRIBUTES = ["title", "aria-label", "placeholder", "data-label", "alt", "label"];
    KEEP = '[translate="no"],textarea,code,script,style,[contenteditable="true"]';
    language = "de";
    translate = (text3) => text3;
    translating = false;
    observer = null;
    originals = /* @__PURE__ */ new WeakMap();
    attributes = /* @__PURE__ */ new WeakMap();
    getLanguage = () => language;
    locale = () => LOCALES[language];
    t = (text3) => translate(text3);
  }
});

// version.js
var VERSION;
var init_version = __esm({
  "version.js"() {
    VERSION = "26.12.22.4";
  }
});

// network.js
async function persist(run, { tries = 6, signal } = {}) {
  for (let n = 1; ; n++) {
    try {
      return await run();
    } catch (error) {
      signal?.throwIfAborted();
      if (!lost(error)) throw error;
      if (n >= tries) throw interrupted(error);
      await pause(wait(n), signal);
    }
  }
}
async function download(address, { signal, limit = Infinity, onProgress, idle = 3e4, tries = 6, size = 0 } = {}) {
  let bytes = null, chunks = [], loaded = 0, total = 0, fruitless = 0;
  const restart = () => {
    bytes = null;
    chunks = [];
    loaded = total = 0;
  };
  for (; ; ) {
    const before = loaded, stalled = new AbortController();
    let timer2, delay = 0;
    const alive = () => {
      clearTimeout(timer2);
      timer2 = setTimeout(() => stalled.abort(new TypeError("stalled")), idle);
    };
    try {
      alive();
      const answer = await fetch(address, {
        cache: "no-store",
        headers: loaded ? { Range: `bytes=${loaded}-` } : {},
        signal: signal ? AbortSignal.any([signal, stalled.signal]) : stalled.signal
      });
      if (!answer.ok) {
        const refused = new Error("Download fehlgeschlagen: " + ((await answer.json().catch(() => null))?.error || "HTTP " + answer.status));
        const again = answer.status >= 500 || loaded && answer.status === 429;
        if (!again || fruitless >= 2) throw refused;
        if (answer.status === 429) delay = 15e3;
        throw new TypeError("HTTP " + answer.status);
      }
      const range = /^bytes (\d+)-\d+\/(\d+)$/.exec(answer.headers.get("content-range") || "");
      if (answer.status === 206) {
        if (!range || Number(range[1]) !== loaded || Number(range[2]) !== total) {
          restart();
          throw new TypeError("range");
        }
      } else {
        restart();
        total = Number(answer.headers.get("content-length")) || size;
        if (total > limit) throw new Error("Der Download ist größer als erlaubt.");
        if (total) bytes = new Uint8Array(total);
      }
      const reader = answer.body.getReader();
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        alive();
        if (loaded + value.byteLength > (bytes ? total : limit)) {
          await reader.cancel().catch(() => {
          });
          throw new Error("Der Download ist größer als erlaubt.");
        }
        if (bytes) bytes.set(value, loaded);
        else chunks.push(value);
        loaded += value.byteLength;
        onProgress?.(loaded, total);
      }
      if (loaded < total) throw new TypeError("incomplete");
      return bytes ? bytes.buffer : await new Blob(chunks).arrayBuffer();
    } catch (error) {
      signal?.throwIfAborted();
      if (!lost(error)) throw error;
      if (!total) restart();
      fruitless = loaded > before ? 0 : fruitless + 1;
      if (fruitless >= tries) throw interrupted(error);
      clearTimeout(timer2);
      await pause(delay || wait(fruitless), signal);
    } finally {
      clearTimeout(timer2);
    }
  }
}
var INTERRUPTED, lost, interrupted, pause, wait;
var init_network = __esm({
  "network.js"() {
    INTERRUPTED = "Die Verbindung wurde mehrmals unterbrochen. Prüfe dein Netz und versuche es noch einmal.";
    lost = (error) => error instanceof TypeError || error?.name === "NetworkError";
    interrupted = (cause) => Object.assign(new Error(INTERRUPTED, { cause }), { interrupted: true });
    pause = (ms, signal) => new Promise((resolve, reject) => {
      const stop = () => {
        clearTimeout(timer2);
        reject(signal.reason);
      };
      const timer2 = setTimeout(() => {
        signal?.removeEventListener("abort", stop);
        resolve();
      }, ms);
      signal?.addEventListener("abort", stop, { once: true });
    });
    wait = (n) => Math.min(250 * 2 ** n, 4e3) + Math.random() * 250;
  }
});

// browser.js
function detectBrowser(ua, brands = [], mobile = /Mobi|Android/.test(ua)) {
  const brand = (name) => brands.find((b) => b.brand === name)?.version;
  const from = (pattern) => ua.match(pattern)?.[1];
  if (/CriOS|FxiOS|EdgiOS|OPT\//.test(ua)) return null;
  const known3 = [
    ["Edge", mobile ? null : "edge", brand("Microsoft Edge") || from(/Edg\/(\d+)/)],
    ["Opera", mobile ? null : "opera", brand("Opera") || from(/OPR\/(\d+)/)],
    ["Samsung Internet", "samsunginternet_android", brand("Samsung Internet") || from(/SamsungBrowser\/(\d+(?:\.\d+)?)/)],
    ["Brave", mobile ? "chrome_android" : "chrome", brand("Brave")],
    ["Chrome", mobile ? "chrome_android" : "chrome", brand("Google Chrome") || !brands.length && from(/Chrome\/(\d+)/)],
    ["Firefox", mobile ? "firefox_android" : "firefox", from(/Firefox\/(\d+)/)],
    ["Safari", /iPhone|iPad/.test(ua) ? "safari_ios" : "safari", !/Chrome|Android/.test(ua) && from(/Version\/(\d+(?:\.\d+)?)[\d.]* (?:Mobile\/\w+ )?Safari/)]
  ].find(([, , version]) => version);
  return known3 ? { name: known3[0], key: known3[1], version: known3[2] } : null;
}
function compare(a, b) {
  const [x, y] = [parts(a), parts(b)];
  return x[0] - y[0] || (x[1] || 0) - (y[1] || 0);
}
function judgeBrowser(browser, releases, now = Date.now()) {
  const release = browser?.key && releases?.[browser.key];
  if (!release) return null;
  if (compare(browser.version, release.version) >= 0) return "current";
  if (release.esr?.some((version) => parts(version)[0] === parts(browser.version)[0])) return "current";
  const fresh = now - Date.parse(release.date) < 14 * DAY;
  return fresh && release.previous && compare(browser.version, release.previous) >= 0 ? "new" : "old";
}
function how(browser) {
  if (browser.key === "safari_ios") return "Einstellungen des Geräts, dann „Allgemein“ und „Softwareupdate“.";
  if (browser.key === "safari") return "Systemeinstellungen, dann „Allgemein“ und „Softwareupdate“.";
  if (browser.key?.endsWith("_android")) return "Im App-Store des Geräts nach einem Update suchen.";
  return HOW[browser.name] || "Öffne im Menü des Browsers die Informationen über den Browser.";
}
function browserState() {
  return asked ??= (async () => {
    const browser = detectBrowser(navigator.userAgent, navigator.userAgentData?.brands, navigator.userAgentData?.mobile);
    if (!browser) return null;
    const response = await fetch("/api/browsers", { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const releases = await response.json(), state2 = judgeBrowser(browser, releases);
    return state2 && { ...browser, state: state2, latest: releases[browser.key].version, how: how(browser) };
  })().catch(() => {
    asked = null;
    return null;
  });
}
var DAY, parts, HOW, asked;
var init_browser = __esm({
  "browser.js"() {
    DAY = 24 * 3600 * 1e3;
    parts = (version) => version.split(".").map(Number);
    HOW = {
      Chrome: "Menü mit den drei Punkten, dann „Hilfe“ und „Über Google Chrome“.",
      Edge: "Menü mit den drei Punkten, dann „Hilfe und Feedback“ und „Infos zu Microsoft Edge“.",
      Firefox: "Menü mit den drei Strichen, dann „Hilfe“ und „Über Firefox“."
    };
  }
});

// zip.js
function computeCrc32(bytes) {
  let crc = 4294967295;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
async function sha256Hex(arrayBuffer) {
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, "0")).join("");
}
function parseSha256Sums(text3, targetAssetName) {
  const lines2 = text3.split(/\r?\n/);
  for (const line2 of lines2) {
    const trimmed = line2.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (!match) continue;
    const [, hex, filename] = match;
    if (filename.trim() === targetAssetName || filename.trim().endsWith(`/${targetAssetName}`)) {
      return hex.toLowerCase();
    }
  }
  return null;
}
function checkEntries(entries2) {
  if (entries2.length > ZIP_LIMITS.files) throw new Error("Das Web-Paket enthält zu viele Dateien.");
  const names = /* @__PURE__ */ new Set();
  let total = 0;
  for (const { rawName, method, compSize, uncompSize } of entries2) {
    const parts2 = rawName.split("/");
    if (rawName.length > ZIP_LIMITS.path || parts2.length > ZIP_LIMITS.depth || parts2.some((part) => !part || part === "." || part === ".."))
      throw new Error("Ungültiger Pfad im Web-Paket.");
    const name = rawName.normalize("NFC");
    if (names.has(name)) throw new Error("Das Web-Paket enthält eine Datei doppelt.");
    names.add(name);
    if (method === 0 && compSize !== uncompSize) throw new Error(`Größenfehler nach Entpacken von ${rawName}`);
    total += uncompSize;
    if (total > ZIP_LIMITS.bytes) throw new Error("Das Web-Paket ist entpackt zu groß.");
  }
}
async function inflateRaw(compressedBytes, size, name) {
  if (!("DecompressionStream" in globalThis)) {
    throw new Error("Dieser Browser unterstützt kein DecompressionStream.");
  }
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
  const reader = stream.getReader();
  const out = new Uint8Array(size);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > size) {
      await reader.cancel().catch(() => {
      });
      throw new Error(`Größenfehler nach Entpacken von ${name}`);
    }
    out.set(value, length);
    length += value.length;
  }
  return out.subarray(0, length);
}
function parseZipCentralDirectory(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 101010256) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("Ungültiges ZIP-Archiv: End-of-Central-Directory fehlt.");
  }
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset === 4294967295 || totalEntries === 65535) {
    throw new Error("Zip64-Archive werden in diesem MVP nicht unterstützt.");
  }
  const entries2 = readDirectory(bytes, view, cdOffset, totalEntries).filter((entry) => !entry.rawName.endsWith("/"));
  checkEntries(entries2);
  return { bytes, view, entries: entries2 };
}
function readDirectory(bytes, view, cursor, totalEntries) {
  const decoder2 = new TextDecoder("utf-8");
  const entries2 = [];
  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 33639248) {
      throw new Error("Beschädigtes ZIP Central Directory.");
    }
    const method = view.getUint16(cursor + 10, true);
    const crc32 = view.getUint32(cursor + 16, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + nameLen);
    const rawName = decoder2.decode(nameBytes);
    cursor += 46 + nameLen + extraLen + commentLen;
    entries2.push({
      rawName,
      method,
      crc32,
      compSize,
      uncompSize,
      localHeaderOffset
    });
  }
  return entries2;
}
async function openZip(blob) {
  const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - 65557)).arrayBuffer()), ends = new DataView(tail.buffer);
  let at = tail.length - 22;
  while (at >= 0 && ends.getUint32(at, true) !== 101010256) at--;
  if (at < 0) throw new Error("Das ist keine vollständige ZIP-Datei.");
  const count = ends.getUint16(at + 10, true), size = ends.getUint32(at + 12, true), start = ends.getUint32(at + 16, true);
  if (count === 65535 || start === 4294967295) throw new Error("Diese ZIP-Datei ist zu groß.");
  const part = new Uint8Array(await blob.slice(start, start + size).arrayBuffer());
  const entries2 = readDirectory(part, new DataView(part.buffer), 0, count);
  return {
    entries: entries2,
    async read(entry) {
      const damaged = () => new Error(`„${entry.rawName}“ ist in der ZIP-Datei beschädigt.`);
      const head = new DataView(await blob.slice(entry.localHeaderOffset, entry.localHeaderOffset + 30).arrayBuffer());
      if (head.byteLength < 30 || head.getUint32(0, true) !== 67324752) throw damaged();
      const from = entry.localHeaderOffset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
      const data2 = new Uint8Array(await blob.slice(from, from + entry.compSize).arrayBuffer());
      if (data2.length !== entry.compSize || entry.uncompSize > data2.length * 1040 + 1024 || ![0, 8].includes(entry.method)) throw damaged();
      const bytes = entry.method ? await inflateRaw(data2, entry.uncompSize, entry.rawName).catch(() => {
        throw damaged();
      }) : data2;
      if (bytes.length !== entry.uncompSize || computeCrc32(bytes) !== entry.crc32) throw damaged();
      return bytes;
    }
  };
}
async function deflateRaw(bytes) {
  try {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  } catch {
    return null;
  }
}
function createZip(limits = { bytes: 4294967295, files: 65535 }) {
  const parts2 = [], central = [];
  let offset = 0, size = 0;
  function put2(name, method, crc, body, length, time) {
    const file = new TextEncoder().encode(name), d = new Date(time);
    const day2 = d.getFullYear() < 1980 ? 33 : d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    const clock2 = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1;
    if (central.length / 2 + 1 >= limits.files || offset + size + body.length + 2 * file.length + 200 >= limits.bytes)
      throw new Error("Zu viel für eine ZIP-Datei: höchstens 4 GB und 65.000 Dateien.");
    const fields = (view, at) => {
      view.setUint16(at, 20, true);
      view.setUint16(at + 2, 2048, true);
      view.setUint16(at + 4, method, true);
      view.setUint16(at + 6, clock2, true);
      view.setUint16(at + 8, day2, true);
      view.setUint32(at + 10, crc, true);
      view.setUint32(at + 14, body.length, true);
      view.setUint32(at + 18, length, true);
      view.setUint16(at + 22, file.length, true);
    };
    const head = new DataView(new ArrayBuffer(30)), entry = new DataView(new ArrayBuffer(46));
    head.setUint32(0, 67324752, true);
    fields(head, 4);
    entry.setUint32(0, 33639248, true);
    entry.setUint16(4, 20, true);
    fields(entry, 6);
    if (name.endsWith("/")) entry.setUint32(38, 16, true);
    entry.setUint32(42, offset, true);
    parts2.push(new Blob([head, file, body]));
    central.push(entry, file);
    offset += 30 + file.length + body.length;
    size += 46 + file.length;
  }
  return {
    async add(name, bytes, time = Date.now()) {
      const small = bytes.length && !PACKED.test(name) ? await deflateRaw(bytes) : null;
      const packed = small && small.length < bytes.length;
      put2(name, packed ? 8 : 0, computeCrc32(bytes), packed ? small : bytes, bytes.length, time);
    },
    folder: (name) => put2(name + "/", 0, 0, new Uint8Array(), 0, Date.now()),
    finish() {
      const end = new DataView(new ArrayBuffer(22)), count = central.length / 2;
      end.setUint32(0, 101010256, true);
      end.setUint16(8, count, true);
      end.setUint16(10, count, true);
      end.setUint32(12, size, true);
      end.setUint32(16, offset, true);
      return new Blob([...parts2, ...central, end], { type: "application/zip" });
    }
  };
}
var CRC_TABLE, ZIP_LIMITS, PACKED;
var init_zip = __esm({
  "zip.js"() {
    CRC_TABLE = (() => {
      const table = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) !== 0 ? 3988292384 ^ c >>> 1 : c >>> 1;
        }
        table[i] = c >>> 0;
      }
      return table;
    })();
    ZIP_LIMITS = { files: 1e4, bytes: 1024 ** 3, path: 1024, depth: 32 };
    PACKED = /\.(?:zip|7z|gz|rar|docx|xlsx|pptx|odt|ods|odp|jpe?g|png|webp|avif|gif|mp[34]|m4a|webm|ogg|mov|mkv)$/i;
  }
});

// versions.js
function exclusive(run) {
  if (globalThis.navigator?.locks) return navigator.locks.request("desktop-versions", run);
  const result = queue.then(run);
  queue = result.catch(() => {
  });
  return result;
}
async function load() {
  const handle = await (await folder())?.getFileHandle("index.json").catch(missing);
  if (!handle) return structuredClone(NONE);
  const index = JSON.parse(await (await handle.getFile()).text());
  if (!index?.files || !index.folders) throw new Error("Die Liste der Versionen ist nicht lesbar.");
  return index;
}
async function write(dir, name, data2) {
  const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await stream.write(data2);
  await stream.close();
}
async function save(index) {
  await write(await folder(true), "index.json", JSON.stringify(index));
  await sweep(index);
}
async function sweep(index) {
  const data2 = await (await folder(true)).getDirectoryHandle("data", { create: true });
  const used = new Set(Object.values(index.files).flatMap((file) => file.list.map((version) => version.hash)));
  const names = [];
  for await (const name of data2.keys()) if (!used.has(name)) names.push(name);
  for (const name of names) await data2.removeEntry(name);
}
async function keyOf(root, path, name) {
  let place = connected(root);
  if (!place) {
    const own2 = await (await storage()).getDirectoryHandle("workspace").catch(missing);
    if (!own2 || !await root.isSameEntry(own2)) return null;
    place = "opfs";
  }
  return [place, ...path, name].join("/");
}
function usedBytes(index) {
  const sizes = /* @__PURE__ */ new Map();
  for (const { list: list2 } of Object.values(index.files)) for (const { hash, size } of list2) sizes.set(hash, size);
  return [...sizes.values()].reduce((sum, size) => sum + size, 0);
}
function prune(index, fresh, limits = LIMITS) {
  for (const file of Object.values(index.files)) {
    let plain2 = 0;
    file.list = file.list.filter((version) => version.note || version.id === fresh || ++plain2 < limits.count);
  }
  const old = Object.values(index.files).flatMap((file) => file.list.map((version) => ({ file, version }))).filter(({ version }) => !version.note && version.id !== fresh).sort((a, b) => a.version.at - b.version.at);
  while (usedBytes(index) > limits.total) {
    const next = old.shift();
    if (!next) throw new Error("Der Platz für Versionen ist voll. Lösche Versionen, die du nicht mehr brauchst.");
    next.file.list = next.file.list.filter((version) => version !== next.version);
  }
}
function worthKeeping({ lastModified, size }, newSize, newest, now = Date.now()) {
  return now - lastModified >= REST || !newest || now - newest.at >= STEP || newSize < size / 2;
}
async function fileOf(root, path, name) {
  let dir = root;
  for (const part of path) dir = await dir.getDirectoryHandle(part);
  return (await dir.getFileHandle(name)).getFile();
}
async function keep(index, key3, file, note2 = "") {
  if (file.size > LIMITS.file) throw new Error("Die Datei ist zu groß für Versionen.");
  const bytes = await file.arrayBuffer(), hash = await sha256Hex(bytes), { list: list2 } = entryOf(index, key3);
  if (list2[0]?.hash === hash) {
    if (!note2) return false;
    list2[0].note = note2;
    await save(index);
    return true;
  }
  const { quota = 0, usage = 0 } = await navigator.storage.estimate?.() || {};
  if (quota && quota - usage < file.size * 2 + 10 * 1024 * 1024) throw new Error("Nicht genug Speicherplatz.");
  const version = { id: crypto.randomUUID(), hash, size: file.size, time: file.lastModified, at: Date.now(), ...note2 && { note: note2 } };
  list2.unshift(version);
  prune(index, version.id);
  const data2 = await (await folder(true)).getDirectoryHandle("data", { create: true });
  const there = await data2.getFileHandle(hash).then((handle) => handle.getFile(), missing);
  if (there?.size !== file.size) await write(data2, hash, bytes);
  await save(index);
  return true;
}
async function beforeWrite(root, path, name, bytes, { always = false } = {}) {
  let key3;
  try {
    if (!await folder()) return;
    key3 = await keyOf(root, path, name);
    if (!key3) return;
    await exclusive(async () => {
      const index = await load();
      if (!isOn(index, key3)) return;
      const file = await fileOf(root, path, name).catch(missing);
      if (!file?.size || !always && !worthKeeping(file, bytes.byteLength ?? bytes.length, index.files[key3]?.list[0])) return;
      const fresh = new Uint8Array(await file.arrayBuffer()), next = new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
      if (fresh.length === next.length && fresh.every((byte, i) => byte === next[i])) return;
      await keep(index, key3, file);
      problems.delete(key3);
    });
  } catch (error) {
    if (key3) problems.set(key3, error.message);
  }
}
async function afterRename(root, path, from, to) {
  try {
    if (!await folder()) return;
    const [old, next] = [await keyOf(root, path, from), await keyOf(root, path, to)];
    if (!old) return;
    await exclusive(async () => {
      const index = await load(), file = index.files[old];
      if (!file) return;
      const target = entryOf(index, next);
      target.list = [...file.list, ...target.list].sort((a, b) => b.at - a.at);
      if (file.on !== void 0) target.on = file.on;
      delete index.files[old];
      await save(index);
    });
  } catch (error) {
    console.warn("Versionen nicht umbenannt", error);
  }
}
async function drop(match) {
  if (!await folder()) return;
  await exclusive(async () => {
    const index = await load();
    let found = false;
    for (const part of [index.files, index.folders]) for (const key3 of Object.keys(part)) if (match(key3)) {
      delete part[key3];
      found = true;
    }
    if (found) await save(index);
  });
}
async function forget(root, path, name) {
  if (!await folder()) return;
  const key3 = await keyOf(root, path, name);
  if (key3) await drop((other) => other === key3 || other.startsWith(key3 + "/"));
}
async function hasPlace(place) {
  const index = await load();
  return [...Object.keys(index.files), ...Object.keys(index.folders)].some((key3) => key3 === place || key3.startsWith(place + "/"));
}
async function countVersions(root, path, name) {
  if (!await folder()) return 0;
  const key3 = await keyOf(root, path, name), index = await load();
  return Object.entries(index.files).filter(([other]) => key3 && (other === key3 || other.startsWith(key3 + "/"))).reduce((sum, [, file]) => sum + file.list.length, 0);
}
async function versionSpace() {
  const index = await load();
  return { count: Object.values(index.files).reduce((sum, file) => sum + file.list.length, 0), used: usedBytes(index), limit: LIMITS.total };
}
async function versionsOf(root, path, name) {
  const key3 = await keyOf(root, path, name);
  if (!key3) throw new Error("Für diesen Ort gibt es keine Versionen.");
  const index = await load(), file = index.files[key3];
  return { on: isOn(index, key3), folder: folderOn(index, key3), list: file?.list || [], used: usedBytes(index), limit: LIMITS.total, problem: problems.get(key3) || "" };
}
async function folderState(root, path, name) {
  const key3 = await keyOf(root, path, name), index = await load();
  return { possible: !!key3, on: !!key3 && !!index.folders[key3], above: !!key3 && folderOn(index, key3) };
}
async function keepNow(root, path, name, note2 = "") {
  const key3 = await keyOf(root, path, name);
  if (!key3) throw new Error("Für diesen Ort gibt es keine Versionen.");
  const file = await fileOf(root, path, name);
  const kept = await exclusive(async () => keep(await load(), key3, file, note2.slice(0, 200)));
  problems.delete(key3);
  return kept;
}
async function readVersion(version) {
  const data2 = await (await folder())?.getDirectoryHandle("data");
  const bytes = await (await (await data2.getFileHandle(version.hash)).getFile()).arrayBuffer();
  if (await sha256Hex(bytes) !== version.hash) throw new Error("Diese Version ist beschädigt.");
  return bytes;
}
async function exportVersions(place) {
  const index = await load(), own2 = (part) => Object.entries(part).filter(([key3]) => key3.startsWith(place + "/")).map(([key3, value]) => [key3.slice(place.length + 1), value]);
  return { files: Object.fromEntries(own2(index.files)), folders: own2(index.folders).map(([key3]) => key3) };
}
function textOf(bytes) {
  if (bytes.byteLength > 1024 * 1024) return null;
  try {
    const text3 = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return text3.includes("\0") ? null : text3;
  } catch {
    return null;
  }
}
function diffLines(before, after) {
  const a = before.split(/\r?\n/), b = after.split(/\r?\n/);
  let start = 0, end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const x = a.slice(start, a.length - end), y = b.slice(start, b.length - end), rows = a.slice(0, start).map((line2) => [" ", line2]);
  const width = y.length + 1;
  if (x.length * y.length > 4e6) rows.push(...x.map((line2) => ["-", line2]), ...y.map((line2) => ["+", line2]));
  else {
    const common = new Uint32Array((x.length + 1) * width);
    for (let i2 = x.length - 1; i2 >= 0; i2--) for (let j2 = y.length - 1; j2 >= 0; j2--)
      common[i2 * width + j2] = x[i2] === y[j2] ? common[(i2 + 1) * width + j2 + 1] + 1 : Math.max(common[(i2 + 1) * width + j2], common[i2 * width + j2 + 1]);
    let i = 0, j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) {
        rows.push([" ", x[i++]]);
        j++;
      } else if (i < x.length && (j === y.length || common[(i + 1) * width + j] >= common[i * width + j + 1])) rows.push(["-", x[i++]]);
      else rows.push(["+", y[j++]]);
    }
  }
  return rows.concat(a.slice(a.length - end).map((line2) => [" ", line2]));
}
var FOLDER, LIMITS, REST, STEP, connected, setConnected, problems, NONE, missing, queue, storage, folder, parents, folderOn, isOn, entryOf, tidy, forgetPlace, forgetAll, change, switchFile, switchFolder, setNote, removeVersion, importVersions;
var init_versions = __esm({
  "versions.js"() {
    init_zip();
    FOLDER = "versions";
    LIMITS = {
      total: 300 * 1024 * 1024,
      // all versions together
      file: 75 * 1024 * 1024,
      // one version
      count: 50
      // per file, versions with a note come on top
    };
    REST = 6e4;
    STEP = 5 * 6e4;
    connected = () => null;
    setConnected = (find) => {
      connected = find;
    };
    problems = /* @__PURE__ */ new Map();
    NONE = { files: {}, folders: {} };
    missing = (error) => {
      if (error.name !== "NotFoundError") throw error;
      return null;
    };
    queue = Promise.resolve();
    storage = () => navigator.storage.getDirectory();
    folder = async (create = false) => (await storage()).getDirectoryHandle(FOLDER, { create }).catch(create ? void 0 : missing);
    parents = (key3) => key3.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"));
    folderOn = (index, key3) => parents(key3).some((parent) => index.folders[parent]);
    isOn = (index, key3) => index.files[key3]?.on ?? folderOn(index, key3);
    entryOf = (index, key3) => index.files[key3] ||= { list: [] };
    tidy = (index, key3) => {
      const file = index.files[key3];
      if (file && file.on === void 0 && !file.list.length) delete index.files[key3];
    };
    forgetPlace = (place) => drop((key3) => key3 === place || key3.startsWith(place + "/"));
    forgetAll = () => exclusive(async () => {
      await (await storage()).removeEntry(FOLDER, { recursive: true }).catch(missing);
      problems.clear();
    });
    change = (root, path, name, run) => exclusive(async () => {
      const key3 = await keyOf(root, path, name);
      if (!key3) throw new Error("Für diesen Ort gibt es keine Versionen.");
      const index = await load();
      if (await run(index, key3) === false) return false;
      tidy(index, key3);
      await save(index);
      return true;
    });
    switchFile = (root, path, name, on) => change(root, path, name, (index, key3) => {
      const file = entryOf(index, key3);
      if (on === folderOn(index, key3)) delete file.on;
      else file.on = on;
    });
    switchFolder = (root, path, name, on) => change(root, path, name, (index, key3) => {
      if (on) index.folders[key3] = true;
      else delete index.folders[key3];
    });
    setNote = (root, path, name, id, note2) => change(root, path, name, (index, key3) => {
      const version = index.files[key3]?.list.find((one) => one.id === id);
      if (!version) return false;
      if (note2) version.note = note2.slice(0, 200);
      else delete version.note;
    });
    removeVersion = (root, path, name, id) => change(root, path, name, (index, key3) => {
      const file = entryOf(index, key3);
      file.list = file.list.filter((version) => !id || version.id !== id);
      if (!id) file.list = [];
    });
    importVersions = (place, files, folders, read) => exclusive(async () => {
      const index = await load(), data2 = await (await folder(true)).getDirectoryHandle("data", { create: true });
      let added = 0;
      for (const key3 of folders) index.folders[place + "/" + key3] = true;
      for (const [key3, { on, list: list2 }] of files) {
        const file = entryOf(index, place + "/" + key3);
        if (on !== void 0 && file.on === void 0) file.on = on;
        for (const version of list2) {
          if (file.list.some((one) => one.hash === version.hash && one.time === version.time)) continue;
          if (!await data2.getFileHandle(version.hash).catch(missing)) {
            const bytes = await read(version.hash);
            if (await sha256Hex(bytes) !== version.hash) throw new Error("Diese Version ist beschädigt.");
            await write(data2, version.hash, bytes);
          }
          file.list.push({ ...version, id: crypto.randomUUID() });
          added++;
        }
        file.list.sort((a, b) => b.at - a.at);
        tidy(index, place + "/" + key3);
      }
      prune(index);
      await save(index);
      return added;
    });
  }
});

// workspace.js
function preference(action2, handle, name = "desktop-workspace", key3 = "root") {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("folders");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction("folders", action2 === "get" ? "readonly" : "readwrite");
        const store2 = tx.objectStore("folders");
        const request = action2 === "put" ? store2.put(handle, key3) : store2[action2](key3);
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
async function keepKnown(folder2) {
  const rows = [];
  for (const row of [...await known(), folder2]) {
    if (row.id && row.handle && !rows.some((other) => other.id === row.id) && await hasPlace(row.id).catch(() => true)) rows.push(row);
  }
  await preference("put", rows, void 0, "known");
}
async function knownId(handle) {
  for (const row of await known()) if (await row.handle.isSameEntry(handle)) return row.id;
  return null;
}
var mode, known, changed, workspace;
var init_workspace = __esm({
  "workspace.js"() {
    init_versions();
    mode = { mode: "readwrite" };
    known = async () => await preference("get", null, void 0, "known").catch(() => null) || [];
    changed = () => document.dispatchEvent(new Event("desktop-access"));
    workspace = {
      supported: typeof window.showDirectoryPicker === "function",
      saved: null,
      id: null,
      active: null,
      async restore() {
        if (!this.supported) return;
        let data2 = await preference("get");
        if (!data2 && (await indexedDB.databases?.())?.some((db) => db.name === "craft-workspace")) {
          data2 = await preference("get", null, "craft-workspace").catch(() => null);
          if (data2) await preference("put", data2);
          indexedDB.deleteDatabase("craft-workspace");
        }
        this.saved = data2?.handle || data2 || null;
        if (this.saved) {
          this.id = data2.id || crypto.randomUUID();
          if (!data2.id) await preference("put", { id: this.id, handle: this.saved });
        }
        if (this.saved && await this.saved.queryPermission(mode) === "granted") this.active = this.saved;
        changed();
      },
      async choose() {
        const handle = await window.showDirectoryPicker({ ...mode, id: "desktop-workspace" });
        if (await handle.queryPermission(mode) !== "granted") return false;
        const id = this.saved && await this.saved.isSameEntry(handle) ? this.id : await knownId(handle) || crypto.randomUUID();
        if (this.saved && id !== this.id) await keepKnown({ id: this.id, handle: this.saved });
        await preference("put", { id, handle });
        this.id = id;
        this.saved = this.active = handle;
        changed();
        return true;
      },
      async reconnect() {
        if (!this.saved || await this.saved.requestPermission(mode) !== "granted") return false;
        this.active = this.saved;
        changed();
        return true;
      },
      // "completely" also drops the references kept for earlier versions.
      async forget(completely = false) {
        if (completely) await preference("delete", null, void 0, "known");
        else if (this.saved) await keepKnown({ id: this.id, handle: this.saved });
        await preference("delete");
        this.active = this.saved = this.id = null;
        changed();
      },
      // True if the browser has taken the permission back since.
      async verify() {
        const folder2 = this.active;
        if (!folder2 || await folder2.queryPermission(mode) === "granted" || this.active !== folder2) return false;
        this.active = null;
        changed();
        return true;
      },
      forgetKnown: () => preference("delete", null, void 0, "known"),
      assertAttached(handle) {
        if (handle && handle !== this.active) throw new Error("Der Arbeitsordner ist nicht mehr verbunden.");
      }
    };
    setConnected((root) => root && (root === workspace.active || root === workspace.saved) ? workspace.id : null);
  }
});

// space.js
async function estimateStorage(storage2 = navigator.storage) {
  let usage = null, quota = null, opfs = false;
  try {
    const estimate = await storage2?.estimate?.();
    if (Number.isFinite(estimate?.usage) && estimate.usage >= 0) usage = estimate.usage;
    if (Number.isFinite(estimate?.quota) && estimate.quota >= 0) quota = estimate.quota;
  } catch {
  }
  try {
    opfs = !!await storage2?.getDirectory?.();
  } catch {
  }
  return { usage, quota, free: quota === null || usage === null ? null : Math.max(0, quota - usage), opfs };
}
async function probeSpace(bytes, storage2 = navigator.storage) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 300 * 1024 * 1024) return false;
  const dir = await storage2.getDirectory();
  const id = "desktop-space-" + Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  let file, stream;
  try {
    file = await dir.getFileHandle(id, { create: true });
    if (typeof file.createWritable !== "function") return false;
    stream = await file.createWritable();
    if (typeof stream.truncate !== "function") return false;
    await stream.truncate(bytes);
    return true;
  } catch (error) {
    if (error.name === "NotSupportedError") return false;
    throw error;
  } finally {
    if (stream) await stream.abort().catch(() => {
    });
    if (file) await dir.removeEntry(id);
  }
}
var init_space = __esm({
  "space.js"() {
  }
});

// storage.js
function packageSize(id, tag, sha) {
  const size = packages.get(id);
  if (!size || tag && size.tag !== tag || sha && size.sha !== sha) return null;
  return size.bytes;
}
function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return "unbekannt";
  if (bytes <= 0) return "0 B";
  const power = Math.min(4, Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024))));
  return (bytes / 1024 ** power).toLocaleString(locale(), { maximumFractionDigits: 1 }) + " " + ["B", "KiB", "MiB", "GiB", "TiB"][power];
}
function spaceLabel(est) {
  if (!est.opfs) return "OPFS nicht verfügbar";
  return est.free === null ? "Freier Speicher unbekannt" : "ca. " + formatSize(est.free) + " frei";
}
function storageMessage(est, bytes) {
  if (!est.opfs)
    return "Dieser Browser gibt keinen lokalen Dateispeicher (OPFS) frei. Die App kann nicht installiert werden.";
  if (est.free !== null && bytes > est.free)
    return "Zu wenig Browserspeicher. Benötigt werden " + formatSize(bytes) + ", geschätzt frei sind " + formatSize(est.free) + ". Es fehlen etwa " + formatSize(bytes - est.free) + ".";
  return "";
}
function checkSpace(est, bytes) {
  const error = storageMessage(est, bytes);
  if (error) throw new DOMException(error, est.opfs ? "QuotaExceededError" : "NotSupportedError");
}
async function testSpace(bytes, storage2 = navigator.storage, probe = probeSpace) {
  try {
    return await probe(bytes, storage2);
  } catch (error) {
    if (error.name !== "QuotaExceededError") throw error;
    throw new DOMException(
      "Der Browser hat den Platztest für " + formatSize(bytes) + " abgelehnt. Die Speicheranzeige kann zu hoch sein.",
      "QuotaExceededError"
    );
  }
}
var packages;
var init_storage = __esm({
  "storage.js"() {
    init_i18n();
    init_space();
    packages = /* @__PURE__ */ new Map([
      [
        "cadcraft",
        { tag: "v0.22.1", bytes: 50630207, sha: "822b417c3f4b176cdff55dbd35748d801ac70863cdfaf99ae61c6c3df490267c" }
      ],
      [
        "craft-anything",
        { tag: "v0.7.0", bytes: 6573726, sha: "3138e0beded43946368a98e5d270c4201b67fbc0a61f4312cd0782fba27e91c3" }
      ],
      [
        "deckcraft",
        { tag: "v0.20.0", bytes: 38893336, sha: "43df09982a8472b7abf3519b9018c049f3b5024e77f7983ed7fd9644860e0551" }
      ],
      [
        "designcraft",
        { tag: "v0.22.0", bytes: 78445853, sha: "8c7359147ee37299e06c3b3a1bac14bdae28abe1f69f6c0a05522358959ddaa9" }
      ],
      [
        "effectcraft",
        { tag: "v0.26.0", bytes: 96434181, sha: "90a61a506926a33ea283c4949bbb3eb0856373e91dae989dd5ce2b213e663c9a" }
      ],
      [
        "figcraft",
        { tag: "v0.21.0", bytes: 15239565, sha: "d67f3efca648206a0c986edb2a23f1fecb8cab4ec7539682abadf1acdad20be9" }
      ],
      [
        "filmcraft",
        { tag: "v0.21.1", bytes: 70345015, sha: "76ac2218397c3a1452dd3b9c7f434be1040820e9d4eff0d6c25f272276200854" }
      ],
      [
        "gridcraft",
        { tag: "v0.20.0", bytes: 39146095, sha: "0ae1cc078775c692fcdb1f034367024d56f41cd143d9e47086f1b63796f07e4e" }
      ],
      [
        "lightcraft",
        { tag: "v0.23.0", bytes: 131846676, sha: "faacfa9880e271130ddb2fa7f732a0fa5c9a10ce9cabe1b9aa8b193b4e60ed27" }
      ],
      [
        "materialcraft",
        { tag: "v0.5.0", bytes: 30777817, sha: "fe7f3c7295f7ab709702c5c8f23beee7b68eafdf06e73d55208fc29d7fa57120" }
      ],
      [
        "notecraft",
        { tag: "v0.0.37", bytes: 149973169, sha: "1c1fa912c477c976eb5e7af6ccc58d3664294e81cc788f8e03f131ec0fa1df2e" }
      ],
      [
        "pdfcraft",
        { tag: "v0.23.2", bytes: 132668647, sha: "b5e754838b000e4ad1633cfe9f73b268a3a1dc905ffcfbfdbadd530c9358dedb" }
      ],
      [
        "photocraft",
        { tag: "v0.24.6", bytes: 35289270, sha: "70021a1f6c209a2aed6f408faa65baafe6c84981c2ad9200513ebeefaa9348d8" }
      ],
      [
        "solidcraft",
        { tag: "v0.66.0", bytes: 285158593, sha: "fd40bef1e3bd9c71467a5a931bca9f6ee3ae75f2c34eb4144920028d4e1a9ab3" }
      ],
      [
        "soundcraft",
        { tag: "v0.21.0", bytes: 31649302, sha: "ab702786b24d2fcfde729825b606500f7ff602bd5c41552599e052a82eadd4e7" }
      ],
      [
        "texturecraft",
        { tag: "v0.7.3", bytes: 12294116, sha: "ea71c7c287b6677c04d00c2b74957206679dc54454273330f79855cc144280d0" }
      ],
      [
        "vectorcraft",
        { tag: "v0.26.0", bytes: 238898368, sha: "e02b4f871be322cf8b634d0313b03250b70da66842007a679680e0968c0fbadd" }
      ],
      [
        "wordcraft",
        { tag: "v0.21.0", bytes: 127581451, sha: "56bb1f196094694004d5439115df44375d40f852d810f1506e2b443fa4451b3f" }
      ]
    ]);
  }
});

// origins.js
var protocol, hostname, port, local, beside, craftOrigin, desktopOrigin;
var init_origins = __esm({
  "origins.js"() {
    ({ protocol, hostname, port } = globalThis.location || {});
    local = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
    beside = (step) => protocol + "//" + hostname + ":" + (Number(port) + step);
    craftOrigin = local ? beside(1) : "https://craft.apps.k-lani.com";
    desktopOrigin = local ? beside(-1) : "https://desktop.k-lani.com";
  }
});

// craft-host.js
function connect(frame, onAppMessage = () => {
}) {
  const waiting = /* @__PURE__ */ new Map();
  let last = 0;
  const post = (message, transfer = []) => frame.contentWindow?.postMessage(message, craftOrigin, transfer);
  const client = {
    api: null,
    // methods of the running app, each a call to the other address
    field: null,
    // { id, label } of the text field with the cursor
    call: (call, args2, { transfer = [], progress } = {}) => new Promise((resolve, reject) => {
      const id = ++last;
      waiting.set(id, { resolve, reject, progress });
      if (!frame.isConnected) return client.close();
      post({ call, id, args: args2 }, transfer);
    }),
    toApp: (app, transfer) => post({ app }, transfer),
    close() {
      window.removeEventListener("message", receive);
      for (const { reject } of waiting.values()) reject(new Error("Das Fenster wurde geschlossen."));
      waiting.clear();
      client.api = client.field = null;
    }
  };
  function receive({ source, origin, data: data2 }) {
    if (!frame.isConnected || source !== frame.contentWindow || origin !== craftOrigin || !data2) return;
    if (data2.app) return onAppMessage(data2.app);
    const call = waiting.get(data2.id);
    if (call) {
      if (data2.progress) return call.progress?.(data2.progress);
      waiting.delete(data2.id);
      if (data2.error) call.reject(Object.assign(new Error(String(data2.error.message).slice(0, 500)), { name: String(data2.error.name) }));
      else call.resolve(data2.result);
      return;
    }
    if (!EVENTS.has(data2.event)) return;
    if (data2.event === "load") client.api = client.field = null;
    if (data2.event === "api") {
      const known3 = METHODS.filter((name) => data2.methods?.includes?.(name));
      client.api = known3.length ? Object.fromEntries(known3.map((method) => [method, (...args2) => client.call("app", { method, args: args2 })])) : null;
    }
    if (data2.event === "field") client.field = data2.field && { id: data2.field.id, label: String(data2.field.label).slice(0, 60) };
    frame.dispatchEvent(new CustomEvent("craft-" + data2.event, { bubbles: true, detail: String(data2.message || "").slice(0, 300) }));
  }
  window.addEventListener("message", receive);
  return client;
}
function whenReady(frame) {
  return new Promise((resolve, reject) => {
    const unreachable2 = () => finish(() => reject(new Error("Die Adresse für Craft-Apps antwortet nicht. Prüfe deine Internetverbindung.")));
    const timer2 = setTimeout(unreachable2, 45e3);
    let lost2, tries = 0;
    const alive = () => {
      clearTimeout(lost2);
      frame.removeEventListener("load", watch);
    };
    const finish = (run) => {
      clearTimeout(timer2);
      alive();
      run();
    };
    function watch() {
      clearTimeout(lost2);
      lost2 = setTimeout(() => {
        if (!frame.isConnected) return finish(() => {
        });
        if (++tries > 4) return unreachable2();
        frame.src = frame.src;
      }, 4e3);
    }
    frame.addEventListener("load", watch);
    frame.addEventListener("craft-alive", alive, { once: true });
    const done = (run) => (event) => finish(() => run(event));
    frame.addEventListener("craft-ready", done(resolve), { once: true });
    frame.addEventListener("craft-missing", done(() => reject(Object.assign(new Error("Die App ist hier nicht mehr gespeichert."), { name: "NotInstalled" }))), { once: true });
    frame.addEventListener("craft-failed", done((event) => reject(new Error(event.detail))), { once: true });
  });
}
async function craftStore(call, args2, options) {
  if (!manager?.frame.isConnected) {
    manager?.client.close();
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Craft-Apps";
    frame.sandbox = "allow-scripts allow-same-origin";
    const client = connect(frame);
    frame.src = craftPage();
    document.body.append(frame);
    manager = { frame, client, ready: whenReady(frame) };
  }
  const current = manager;
  try {
    await current.ready;
  } catch (error) {
    if (manager === current) manager = null;
    current.client.close();
    current.frame.remove();
    throw error;
  }
  return current.client.call(call, args2, options);
}
var METHODS, EVENTS, craftPage, manager;
var init_craft_host = __esm({
  "craft-host.js"() {
    init_origins();
    METHODS = ["commands", "execute", "uiInspect", "docInspect", "screenshot", "request"];
    EVENTS = /* @__PURE__ */ new Set(["alive", "load", "api", "field", "pointerdown", "pointerup", "keyup", "drop", "focusin", "open-file", "voice-key", "escape", "missing", "failed", "ready"]);
    craftPage = (id) => craftOrigin + "/host.html" + (id ? "?app=" + encodeURIComponent(id) : "");
    manager = null;
  }
});

// offline.js
async function dropOfflineCopy() {
  if (!globalThis.caches) return;
  for (const name of await caches.keys()) if (name.startsWith("desktop-")) await caches.delete(name);
}
function showDecision(text3, label, run) {
  const notice2 = document.getElementById("decision-notice");
  notice2.querySelector("span").textContent = text3;
  const [yes, later] = notice2.querySelectorAll("button");
  yes.textContent = label;
  yes.onclick = run;
  later.onclick = () => {
    notice2.hidden = true;
  };
  notice2.hidden = false;
}
function offerUpdates(registration, mayReload) {
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("desktop-version") : null;
  const open = () => showDecision("Eine neue Version des Desktops ist bereit.", "Neu laden", async () => {
    if (!await mayReload()) return;
    const next = registration.waiting;
    if (!next) return location.reload();
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      channel?.postMessage("new");
      location.reload();
    }, { once: true });
    next.postMessage("activate");
  });
  if (channel) channel.onmessage = open;
  const watch = (next) => next?.addEventListener("statechange", () => {
    if (next.state === "installed") setTimeout(() => registration.waiting === next && open(), 500);
  });
  if (registration.waiting && navigator.serviceWorker.controller) open();
  watch(registration.installing);
  registration.addEventListener("updatefound", () => watch(registration.installing));
  const fill = () => navigator.serviceWorker.controller?.postMessage("fill");
  navigator.serviceWorker.addEventListener("controllerchange", fill);
  fill();
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || Date.now() - checked < 30 * 6e4) return;
    checked = Date.now();
    registration.update().catch(() => {
    });
  });
}
function offerInstallation(button3) {
  let offer = null;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event;
    button3.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    button3.hidden = true;
  });
  button3.onclick = async () => {
    const current = offer;
    offer = null;
    button3.hidden = true;
    await current?.prompt();
  };
}
var init_offline = __esm({
  "offline.js"() {
  }
});

// opfs.js
async function getRoot() {
  return navigator.storage.getDirectory();
}
async function ensureDirPath(baseDir, segments) {
  let cur = baseDir;
  for (const seg of segments) {
    if (!seg || seg === "." || seg === "..") continue;
    cur = await cur.getDirectoryHandle(seg, { create: true });
  }
  return cur;
}
async function getDirPathIfExists(baseDir, segments) {
  let cur = baseDir;
  for (const seg of segments) {
    if (!seg || seg === "." || seg === "..") continue;
    cur = await cur.getDirectoryHandle(seg, { create: false });
  }
  return cur;
}
async function readJsonMeta(filename, fallback, strict = false) {
  try {
    const root = await getRoot();
    const metaDir = await root.getDirectoryHandle(META_DIR, { create: true });
    const fh = await metaDir.getFileHandle(filename);
    const file = await fh.getFile();
    return JSON.parse(await file.text());
  } catch (error) {
    if (strict && error.name !== "NotFoundError") throw error;
    return fallback;
  }
}
async function writeJsonMeta(filename, data2) {
  const root = await getRoot();
  const metaDir = await root.getDirectoryHandle(META_DIR, { create: true });
  const fh = await metaDir.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  await writable.write(JSON.stringify(data2, null, 2));
  await writable.close();
}
async function getInstalledAppsMap() {
  return readJsonMeta(INSTALLED_META_FILE, {});
}
async function getReleaseCacheMap() {
  return readJsonMeta(RELEASE_CACHE_FILE, {});
}
async function getCapabilitiesMap() {
  return readJsonMeta(CAPABILITIES_META_FILE, {});
}
async function saveAppCapabilities(appId, entry) {
  const map = await getCapabilitiesMap();
  map[appId] = entry;
  await writeJsonMeta(CAPABILITIES_META_FILE, map);
  return map;
}
async function deleteAppCapabilities(appId) {
  const map = await getCapabilitiesMap();
  if (appId in map) {
    delete map[appId];
    await writeJsonMeta(CAPABILITIES_META_FILE, map);
  }
  return map;
}
async function fetchLatestReleaseMeta(repo, { forceRefresh = false, signal } = {}) {
  const cache = await getReleaseCacheMap();
  const existing = cache[repo];
  const ONE_HOUR = 60 * 60 * 1e3;
  if (!forceRefresh && existing && Date.now() - existing.checkedAt < ONE_HOUR) {
    return existing;
  }
  const { resp, text: text3 } = await persist(async () => {
    const resp2 = await fetch(`/api/release-latest?repo=${encodeURIComponent(repo)}${forceRefresh ? "&refresh=1" : ""}`, {
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15e3)]) : AbortSignal.timeout(15e3)
    });
    const text4 = await resp2.text();
    if (resp2.status >= 500) throw new TypeError("HTTP " + resp2.status);
    return { resp: resp2, text: text4 };
  }, { signal, tries: 4 });
  let json = {};
  try {
    json = JSON.parse(text3);
  } catch {
  }
  if (!resp.ok) {
    throw new Error(json.error || `HTTP ${resp.status}`);
  }
  const entry = { ...json, checkedAt: Date.now() };
  cache[repo] = entry;
  await writeJsonMeta(RELEASE_CACHE_FILE, cache);
  return entry;
}
function serializeApps(work) {
  return navigator.locks?.request ? navigator.locks.request("craft-app-install", work) : work();
}
function installAppFromGitHub(app, releaseInfo, onStage, signal) {
  return serializeApps(() => installPackage(app, releaseInfo, onStage, signal));
}
async function installPackage(app, releaseInfo, onStage, signal) {
  signal?.throwIfAborted();
  if (!releaseInfo?.webAssetUrl || !releaseInfo?.webAssetName) {
    throw new Error(`${app.name} bietet aktuell kein offizielles Web-WASM-Paket auf GitHub.`);
  }
  onStage?.({ stage: "sha", message: "Lade SHA256SUMS.txt von GitHub…", progress: 0.05 });
  let expectedSha = null;
  if (releaseInfo.webAssetDigest && releaseInfo.webAssetDigest.startsWith("sha256:")) {
    expectedSha = releaseInfo.webAssetDigest.slice("sha256:".length).toLowerCase();
  }
  if (!expectedSha && releaseInfo.sha256SumsUrl) {
    const sums = await fetchPackage(releaseInfo.sha256SumsUrl, null, signal);
    expectedSha = parseSha256Sums(decoder.decode(sums), releaseInfo.webAssetName);
  }
  if (!/^[a-f0-9]{64}$/.test(expectedSha || "")) {
    throw new Error("Keine gültige SHA-256-Prüfsumme verfügbar. Installation gestoppt.");
  }
  const capacity = async (bytes) => {
    const est = await craftStore("estimate");
    onStage?.({ stage: "space", est, bytes });
    checkSpace(est, bytes);
    if (bytes) await testCraftSpace(bytes);
  };
  const known3 = packageSize(app.id, releaseInfo.tag, expectedSha);
  await capacity(known3);
  onStage?.({
    stage: "download",
    message: `Lade ${releaseInfo.webAssetName} von GitHub…`,
    progress: 0.1,
    loaded: 0,
    total: releaseInfo.webAssetSize || 0
  });
  const zipBuffer = await fetchPackage(releaseInfo.webAssetUrl, (loaded, total) => {
    const denom = total || releaseInfo.webAssetSize || 40 * 1024 * 1024;
    const ratio = Math.min(0.65, 0.1 + 0.55 * (loaded / denom));
    onStage?.({
      stage: "download",
      message: `Lade ${releaseInfo.webAssetName}…`,
      progress: ratio,
      loaded,
      total: denom
    });
  }, signal);
  signal?.throwIfAborted();
  onStage?.({ stage: "verify", message: "Prüfe SHA-256 Prüfsumme im Browser…", progress: 0.68 });
  const actualSha = await sha256Hex(zipBuffer);
  if (actualSha !== expectedSha) {
    throw new Error(`SHA-256 Abweichung! Erwartet ${expectedSha.slice(0, 12)}…, erhalten ${actualSha.slice(0, 12)}…`);
  }
  const directory = parseZipCentralDirectory(zipBuffer);
  const totalBytes = directory.entries.reduce((n, entry) => n + entry.uncompSize, 0);
  if (totalBytes !== known3) await capacity(totalBytes);
  await craftStore("install", { id: app.id, data: zipBuffer }, {
    transfer: [zipBuffer],
    progress: ({ done, total }) => onStage?.({
      stage: "store",
      message: `Entpacke und speichere Datei ${done} von ${total} …`,
      progress: 0.72 + 0.26 * done / total
    })
  });
  const record = {
    id: app.id,
    name: app.name,
    repo: app.repo,
    installedTag: releaseInfo.tag,
    assetName: releaseInfo.webAssetName,
    sourceUrl: releaseInfo.webAssetUrl,
    releaseUrl: releaseInfo.releaseUrl,
    sha256: actualSha,
    sha256Verified: Boolean(expectedSha),
    installedAt: (/* @__PURE__ */ new Date()).toISOString(),
    totalBytes,
    fileCount: directory.entries.length,
    separate: true
  };
  await writeJsonMeta(INSTALLED_META_FILE, { ...await readJsonMeta(INSTALLED_META_FILE, {}, true), [app.id]: record });
  onStage?.({ stage: "done", message: `${app.name} ${releaseInfo.tag} lokal installiert!`, progress: 1 });
  return record;
}
function forgetApp(appId) {
  return serializeApps(async () => {
    const map = await readJsonMeta(INSTALLED_META_FILE, {}, true);
    delete map[appId];
    await writeJsonMeta(INSTALLED_META_FILE, map);
  });
}
async function uninstallApp(appId) {
  await craftStore("remove", { id: appId });
  await forgetApp(appId);
}
function removeFormerApps() {
  return serializeApps(async () => {
    const map = await getInstalledAppsMap(), former = Object.keys(map).filter((id) => !map[id].separate);
    if (former.length) {
      const capabilities = await getCapabilitiesMap();
      for (const id of former) delete capabilities[id];
      await writeJsonMeta(CAPABILITIES_META_FILE, capabilities);
      await writeJsonMeta(INSTALLED_META_FILE, Object.fromEntries(Object.entries(map).filter(([id]) => !former.includes(id))));
    }
    await removeIfThere(await getRoot(), APPS_ROOT);
    return former.map((id) => map[id].name || id);
  });
}
async function removeIfThere(dir, name) {
  try {
    await dir.removeEntry(name, { recursive: true });
  } catch (error) {
    if (error.name !== "NotFoundError") throw error;
  }
}
async function clearAllInstalledApps() {
  await craftStore("remove", {});
  await serializeApps(() => writeJsonMeta(INSTALLED_META_FILE, {}));
}
async function eraseAllLocalBrowserStorage() {
  const root = await getRoot(), left = /* @__PURE__ */ new Set();
  const attempt = async (label, run) => {
    try {
      await run();
    } catch {
      left.add(label);
    }
  };
  await attempt("Offline-Kopie", dropOfflineCopy);
  await attempt("Craft-Apps", () => craftStore("erase"));
  for (const [name, label] of [
    [APPS_ROOT, "Craft-Apps"],
    [META_DIR, "Programme"],
    [WORKSPACE_ROOT, "Eigene Dateien"],
    ["desktop-wall.webp", "Hintergrundbild"],
    ["desktop-extras", "Programme"],
    ["craft-extras", "Programme"]
  ])
    await attempt(label, () => removeIfThere(root, name));
  await attempt("Frühere Versionen", forgetAll);
  await attempt("Einstellungen", () => {
    for (const key3 of OWN_SETTINGS) localStorage.removeItem(key3);
  });
  return [...left];
}
async function getStorageEstimate() {
  const [est, map] = [await estimateStorage(), await getInstalledAppsMap()];
  const apps = Object.values(map).reduce((sum, app) => sum + (app.totalBytes || 0), 0);
  return est.usage === null ? est : { ...est, usage: est.usage + apps };
}
async function writeExamples(wsDir, onlyMissing) {
  let added = 0;
  for (const [relPath, content] of Object.entries(DEMO_FILES)) {
    const parts2 = relPath.split("/"), name = parts2.pop();
    const parent = await ensureDirPath(wsDir, parts2);
    if (onlyMissing) {
      const there = await parent.getFileHandle(name).then(() => true, (e) => {
        if (e.name === "NotFoundError") return false;
        if (e.name === "TypeMismatchError") return true;
        throw e;
      });
      if (there) continue;
    }
    const writable = await (await parent.getFileHandle(name, { create: true })).createWritable();
    await writable.write(encoder.encode(content));
    await writable.close();
    added++;
  }
  return added;
}
async function ensureDemoWorkspace() {
  const wsDir = await getWorkspaceRootHandle();
  for await (const _ of wsDir.values()) return;
  await writeExamples(wsDir, false);
}
async function deleteAllOwnFiles() {
  const root = await getRoot();
  await root.removeEntry(WORKSPACE_ROOT, { recursive: true }).catch((e) => {
    if (e.name !== "NotFoundError") throw e;
  });
  await getWorkspaceRootHandle();
  await forgetPlace("opfs");
}
async function listDirectory(baseRootHandle, pathSegments = []) {
  const targetDir = pathSegments.length ? await getDirPathIfExists(baseRootHandle, pathSegments) : baseRootHandle;
  const items = [];
  for await (const [name, handle] of targetDir.entries()) {
    if (handle.kind === "directory") {
      items.push({ name, kind: "directory", size: 0, lastModified: 0 });
    } else {
      const file = await handle.getFile();
      items.push({
        name,
        kind: "file",
        size: file.size,
        lastModified: file.lastModified || 0
      });
    }
  }
  return items;
}
async function getWorkspaceRootHandle() {
  const root = await getRoot();
  return root.getDirectoryHandle(WORKSPACE_ROOT, { create: true });
}
async function readFileBytes(baseRootHandle, pathSegments, filename) {
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  const fh = await dir.getFileHandle(filename);
  const file = await fh.getFile();
  return file.arrayBuffer();
}
async function writeFileBytes(baseRootHandle, pathSegments, filename, bytes, { always = false } = {}) {
  const cleanName = filename.replace(/[\\/]/g, "_").slice(0, 255) || "unbenannt.bin";
  await beforeWrite(baseRootHandle, pathSegments, cleanName, bytes, { always });
  const dir = await ensureDirPath(baseRootHandle, pathSegments);
  const fh = await dir.getFileHandle(cleanName, { create: true });
  const writable = await fh.createWritable();
  await writable.write(bytes);
  await writable.close();
  return cleanName;
}
function newFilesIn(baseRootHandle, pathSegments, check = () => {
}) {
  const reserved = /* @__PURE__ */ new Set();
  return {
    async free(name) {
      check();
      const taken = new Set(reserved);
      const items = await listDirectory(baseRootHandle, pathSegments).catch((error) => {
        if (error.name === "NotFoundError") return [];
        throw error;
      });
      for (const item of items) taken.add(item.name.toLowerCase());
      const dot = name.lastIndexOf(".");
      const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
      let result = name;
      for (let i = 2; taken.has(result.toLowerCase()) || reserved.has(result.toLowerCase()); i++) result = `${stem} (${i})${ext}`;
      reserved.add(result.toLowerCase());
      return result;
    },
    async write(path, bytes) {
      check();
      await writeFileBytes(baseRootHandle, [...pathSegments, ...path.slice(0, -1)], path.at(-1), bytes);
    }
  };
}
async function readSelection(baseRootHandle, pathSegments, items, maxBytes) {
  const files = [];
  let total = 0;
  async function visit2(path, item) {
    const inner = [...path, item.name];
    if (item.kind === "directory") {
      for (const child of await listDirectory(baseRootHandle, [...pathSegments, ...inner])) await visit2(inner, child);
      return;
    }
    total += item.size;
    if (total > maxBytes) throw new Error("Auswahl zu groß (höchstens " + Math.floor(maxBytes / 1048576) + " MiB).");
    if (files.length >= 5e3) throw new Error("Höchstens 5000 Dateien auf einmal.");
    files.push({ name: item.name, path: inner.join("/"), bytes: await readFileBytes(baseRootHandle, [...pathSegments, ...path], item.name) });
  }
  for (const item of items) await visit2([], item);
  return files;
}
async function createFolder(baseRootHandle, pathSegments, folderName2) {
  const cleanName = folderName2.replace(/[\\/]/g, "_").trim();
  if (!cleanName) throw new Error("Ordnername darf nicht leer sein.");
  const dir = await ensureDirPath(baseRootHandle, pathSegments);
  await dir.getDirectoryHandle(cleanName, { create: true });
  return cleanName;
}
async function deleteEntry(baseRootHandle, pathSegments, name) {
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  await dir.removeEntry(name, { recursive: true });
  await forget(baseRootHandle, pathSegments, name);
}
async function restoreVersion(baseRootHandle, pathSegments, name, version) {
  const bytes = await readVersion(version);
  await keepNow(baseRootHandle, pathSegments, name).catch((error) => {
    if (error.name !== "NotFoundError") throw error;
  });
  await writeFileBytes(baseRootHandle, pathSegments, name, bytes);
}
async function renameFileEntry(baseRootHandle, pathSegments, oldName, newName) {
  const cleanNew = newName.replace(/[\\/]/g, "_").trim();
  if (!cleanNew || cleanNew === oldName) return oldName;
  const dir = await getDirPathIfExists(baseRootHandle, pathSegments);
  const oldFh = await dir.getFileHandle(oldName);
  const file = await oldFh.getFile();
  const buf = await file.arrayBuffer();
  const write2 = async (name) => {
    const writable = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await writable.write(buf);
    await writable.close();
  };
  const plain2 = (name) => name.normalize().toLowerCase();
  if (plain2(cleanNew) === plain2(oldName)) {
    const copy = `umbenennen-${crypto.randomUUID().slice(0, 8)}-${cleanNew.slice(-200)}`;
    try {
      await write2(copy);
      await dir.removeEntry(oldName);
    } catch (error) {
      await dir.removeEntry(copy).catch(() => {
      });
      throw error;
    }
    try {
      await write2(cleanNew);
    } catch {
      throw new Error(`Umbenennen abgebrochen. Der Inhalt liegt in „${copy}“.`);
    }
    await dir.removeEntry(copy);
    await afterRename(baseRootHandle, pathSegments, oldName, cleanNew);
    return cleanNew;
  }
  await beforeWrite(baseRootHandle, pathSegments, cleanNew, buf, { always: true });
  await write2(cleanNew);
  await dir.removeEntry(oldName);
  await afterRename(baseRootHandle, pathSegments, oldName, cleanNew);
  return cleanNew;
}
async function savedPrograms() {
  const rows = await readJsonMeta("programs.json", [], true);
  if (!Array.isArray(rows)) throw Error("Programmliste nicht lesbar.");
  return rows;
}
async function changeProgram(name, source, previous) {
  return serializeApps(async () => {
    const rows = await savedPrograms();
    const old = rows.find((p) => p.name === name);
    if (old?.revision !== previous) throw Error("Programm wurde inzwischen geändert. Bitte neu laden.");
    const next = rows.filter((p) => p.name !== name);
    if (source !== null) next.unshift({ name, source, revision: crypto.randomUUID() });
    await writeJsonMeta("programs.json", next);
    return next;
  });
}
var APPS_ROOT, META_DIR, WORKSPACE_ROOT, INSTALLED_META_FILE, RELEASE_CACHE_FILE, CAPABILITIES_META_FILE, encoder, decoder, MAX_DOWNLOAD, fetchPackage, OWN_SETTINGS, testCraftSpace, DEMO_FILES, addMissingExamples;
var init_opfs = __esm({
  "opfs.js"() {
    init_storage();
    init_network();
    init_offline();
    init_craft_host();
    init_versions();
    init_zip();
    APPS_ROOT = "craft-apps";
    META_DIR = "craft-meta";
    WORKSPACE_ROOT = "workspace";
    INSTALLED_META_FILE = "installed.json";
    RELEASE_CACHE_FILE = "release-cache.json";
    CAPABILITIES_META_FILE = "webmcp-capabilities.json";
    encoder = new TextEncoder();
    decoder = new TextDecoder();
    MAX_DOWNLOAD = 300 * 1024 * 1024;
    fetchPackage = (target, onProgress, signal) => download("/api/proxy?url=" + encodeURIComponent(target), { signal, onProgress, limit: MAX_DOWNLOAD });
    OWN_SETTINGS = [
      "klani-desktop-theme",
      "desktop-language",
      "desktop-wall-v1",
      "desktop-clock",
      "desktop-voice-engine",
      "desktop-webmcp",
      "desktop-recent-v1",
      "desktop-open-with",
      "desktop-program-list",
      "desktop-dock",
      "desktop-dock-pins",
      "desktop-dock-hidden",
      "desktop-icons",
      "desktop-backup",
      "craft-clock",
      "craft-voice-engine",
      "craft-recent-v1"
    ];
    testCraftSpace = (bytes) => testSpace(bytes, null, (size) => craftStore("probe", size));
    DEMO_FILES = {
      "Dokumente/Willkommen.txt": "Willkommen im K-LANI Desktop!\n\nAlle Programme auf diesem Desktop lädst du auf Wunsch direkt von den offiziellen GitHub-Releases in deinen lokalen Browser-Speicher (OPFS).\nDer Server speichert weder deine WASMs noch deine Dokumente.\n\nTipps:\n- Klicke im Dock auf eine App oder suche sie mit Strg + K. Beim ersten Start prüft der Desktop das Paket per SHA-256.\n- Rechtsklick auf ein App-Icon: Öffnen, Update prüfen, Deinstallieren oder SHA-256-Eigenschaften ansehen.\n- Im Explorer kannst du lokale Dateien ansehen, hochladen oder in installierten Craft-WASMs öffnen!\n",
      "Dokumente/Projekt-Idee.md": "# K-LANI Desktop\n\n- **Prinzip:** Leichtgewichtige Web-Shell + lokaler OPFS-Speicher\n- **Quellen:** Ausschließlich Original-Releases von GitHub (`latest` + `SHA256SUMS.txt`)\n- **Nächster Ausbau:** Direktes P2P-Ordner-Senden & -Empfangen aus `peer2.download`\n",
      "Dokumente/Beispiel-Brief.rtf": "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Segoe UI;}}\\f0\\fs24 \\b K-LANI WASM Desktop - Beispiel-Dokument\\b0\\par\\par Dieses RTF-Dokument liegt lokal im Browser-OPFS und laesst sich direkt in WordCraft (WASM) oeffnen, bearbeiten und wieder zurueckspeichern.\\par}",
      "Tabellen/Haushaltsplan.csv": "Kategorie,Posten,Monatlich_EUR,Notiz\nInfrastruktur,VPS Mini-Relay,4.50,Nur zustandsloser CORS-Stream\nSpeicher,Browser OPFS,0.00,Lokal im Browser des Nutzers\nSoftware,WordCraft & GridCraft,0.00,MIT / Apache-2.0 Rust WASM\nTransfer,Peer2Download,0.00,WebRTC P2P geplant\n",
      "Bilder/Beispiel-Grafik.svg": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0078d4"/><stop offset="100%" stop-color="#00b7c3"/></linearGradient></defs><rect width="360" height="200" rx="18" fill="url(#g)"/><circle cx="95" cy="100" r="44" fill="#ffffff" fill-opacity="0.22"/><rect x="160" y="64" width="150" height="72" rx="12" fill="#ffffff" fill-opacity="0.9"/><text x="235" y="106" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="#0f172a">WASM Demo</text></svg>',
      "Notizen/Schnellnotiz.txt": "Mein erster Arbeitsbereich\n- GridCraft & WordCraft testen\n- SVG in VectorCraft öffnen\n- Mit Strg + K weitere Apps finden\n"
    };
    addMissingExamples = async () => writeExamples(await getWorkspaceRootHandle(), true);
  }
});

// recent.js
function documentRef(root, path, name) {
  const pc = root && root === workspace.active;
  return { folder: pc ? workspace.id : "opfs", source: pc ? root.name : "Browser", path: [...path], name };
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
  return Array.isArray(items) ? items.filter(
    (item) => item && valid(item.name) && Array.isArray(item.path) && item.path.every(valid) && (item.folder === "opfs" || workspace.id && workspace.id === item.folder)
  ) : [];
}
function store(appId, items) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...historyMap(), [appId]: items.slice(0, max) }));
  } catch {
  }
}
function forgetRecents(folder2) {
  if (!folder2) return localStorage.removeItem(key);
  const map = historyMap();
  for (const id of Object.keys(map)) map[id] = map[id].filter((item) => item.folder !== folder2);
  localStorage.setItem(key, JSON.stringify(map));
}
function remember(appId, ref) {
  if (!ref || !valid(ref.name)) return;
  const items = entries(appId).filter((x) => identity(x) !== identity(ref));
  store(appId, [{ ...ref, time: Date.now() }, ...items]);
}
async function importLegacy(appId, names) {
  if (historyMap()[appId]) return;
  const items = entries(appId);
  const missing3 = new Set(names.filter((name) => valid(name) && !items.some((x) => x.name === name)).slice(0, max));
  if (!missing3.size) return;
  const root = await getWorkspaceRootHandle();
  const matches2 = /* @__PURE__ */ new Map();
  const queue2 = [[]];
  for (let i = 0; i < queue2.length && i < 100; i++) {
    const dir = queue2[i];
    for (const entry of await listDirectory(root, dir).catch(() => [])) {
      if (entry.kind === "directory") queue2.push([...dir, entry.name]);
      else if (missing3.has(entry.name))
        matches2.set(entry.name, matches2.has(entry.name) ? null : documentRef(root, dir, entry.name));
    }
  }
  if (!historyMap()[appId]) store(appId, [...missing3].map((name) => matches2.get(name)).filter(Boolean));
}
async function resolveDocument(ref, ctx) {
  const pc = ref.folder !== "opfs";
  if (pc && (!workspace.id || workspace.id !== ref.folder)) throw new Error("Arbeitsordner getrennt.");
  if (pc && !workspace.active && !await workspace.reconnect()) throw new Error("Kein Zugriff auf den Arbeitsordner.");
  const root = pc ? workspace.active : await getWorkspaceRootHandle();
  const bytes = await readFileBytes(root, ref.path, ref.name);
  const confirmed = /* @__PURE__ */ new Set([ref.name]);
  return {
    name: ref.name,
    bytes,
    ref,
    saveCallback: async (name, data2) => {
      if (pc) workspace.assertAttached(root);
      const target = name || ref.name;
      if (!confirmed.has(target)) await ctx.confirmSaveAs(root, ref.path, target, ctx);
      confirmed.add(target);
      const saved = await writeFileBytes(root, ref.path, target, data2);
      ctx.notifyExplorerRefresh();
      return saved;
    }
  };
}
function el(tag, cls, text3) {
  const node4 = document.createElement(tag);
  node4.className = cls;
  if (text3) node4.textContent = text3;
  return node4;
}
function action(text3, fn, cls = "win-btn") {
  const button3 = el("button", cls, text3);
  button3.type = "button";
  button3.onclick = fn;
  return button3;
}
function renderRecent(container, app, onOpen, emptyHint = false) {
  const items = entries(app.id);
  container.replaceChildren();
  container.hidden = !items.length && !emptyHint;
  const heading = el("div", "recent-heading", "Zuletzt verwendet");
  if (items.length)
    heading.append(
      action(
        "Liste leeren",
        () => {
          store(app.id, []);
          renderRecent(container, app, onOpen, emptyHint);
        },
        "clear-recent"
      )
    );
  container.append(heading);
  if (!items.length)
    container.append(
      el("p", "muted-line", "Hier erscheinen Dateien, die du mit " + app.name + " öffnest oder speicherst.")
    );
  for (const item of items) {
    const row = el("div", "recent-entry");
    const button3 = action(
      "",
      async () => {
        button3.disabled = true;
        try {
          await onOpen(item);
        } catch (err) {
          note2.textContent = err.name === "NotFoundError" ? "Datei wurde verschoben oder gelöscht." : "Öffnen fehlgeschlagen. Prüfe den Ordnerzugriff.";
          note2.classList.add("recent-error");
        } finally {
          button3.disabled = false;
        }
      },
      "recent-file"
    );
    const icon2 = el("img", "");
    icon2.src = app.iconUrl;
    icon2.alt = "";
    const title = el("span", "", item.name);
    const note2 = el("small", "", [item.source, ...item.path].join(" › "));
    title.append(note2);
    button3.append(icon2, title);
    if (item.time)
      button3.append(
        el("time", "", new Date(item.time).toLocaleDateString(locale(), { day: "numeric", month: "short" }))
      );
    const remove2 = action(
      "×",
      () => {
        store(
          app.id,
          entries(app.id).filter((e) => identity(e) !== identity(item))
        );
        renderRecent(container, app, onOpen, emptyHint);
      },
      "remove-recent"
    );
    remove2.setAttribute("aria-label", item.name + " aus dem Verlauf entfernen");
    row.append(button3, remove2);
    container.append(row);
  }
}
function historyPanel(win, app, pick, openRecent) {
  const panel2 = el("section", "history-panel");
  panel2.setAttribute("aria-label", "Verlauf in " + app.name);
  panel2.hidden = true;
  const toggle = action("Verlauf", () => show(panel2.hidden), "win-title-action history-toggle");
  toggle.title = app.name + " · Zuletzt verwendet";
  toggle.setAttribute("aria-expanded", "false");
  const header = el("header", "", app.name);
  const close = action("×", () => show(false), "remove-recent");
  close.setAttribute("aria-label", "Verlauf schließen");
  header.append(close);
  const list2 = el("div", "recent-list");
  const browse = action(
    "Datei öffnen",
    () => {
      show(false);
      pick();
    },
    "win-btn win-btn-primary"
  );
  panel2.append(header, list2, browse);
  const picker = win.el.querySelector(".win-title-action");
  picker.before(toggle);
  picker.addEventListener("click", () => show(false));
  win.content.insertBefore(panel2, win.shield);
  function show(visible) {
    panel2.hidden = !visible;
    toggle.setAttribute("aria-expanded", String(visible));
    if (visible) {
      renderRecent(
        list2,
        app,
        async (ref) => {
          await openRecent(ref);
          show(false);
        },
        true
      );
      close.focus({ preventScroll: true });
    }
  }
  panel2.onkeydown = (e) => {
    if (e.key === "Escape") {
      show(false);
      toggle.focus();
    }
  };
  win.iframe.addEventListener("craft-pointerdown", () => show(false));
  return show;
}
function bindHistoryShortcut(win, app, show) {
  const iframe = win.iframe;
  const shortcut = action("Verlauf", () => show(true), "history-shortcut");
  shortcut.hidden = true;
  win.content.insertBefore(shortcut, win.shield);
  let timer2, disposed = false, version = 0;
  async function measure() {
    const api = win.craft.api;
    const current = ++version;
    if (!api?.request || disposed) return;
    try {
      const result = await api.request("ui.elements", { prefix: "header.discord" });
      if (disposed || version !== current) return;
      const item = (result?.elements || result)?.find((el5) => el5.id === "header.discord");
      if (!item?.rect) {
        shortcut.hidden = true;
        return;
      }
      const [x, y, w, h] = item.rect;
      if (![x, y, w, h].every(Number.isFinite) || w < 35 || h < 12) return;
      const state2 = await api.request("ui.inspect", {});
      if (disposed || version !== current) return;
      const scale = state2?.window?.[0] > 0 ? iframe.clientWidth / state2.window[0] : 1;
      Object.assign(shortcut.style, {
        left: x * scale - 1 + "px",
        top: y * scale - 1 + "px",
        width: w * scale + 2 + "px",
        height: h * scale + 2 + "px"
      });
      shortcut.hidden = false;
    } catch {
      shortcut.hidden = true;
    }
  }
  function update() {
    clearTimeout(timer2);
    timer2 = setTimeout(measure, 150);
  }
  const resize = new ResizeObserver(update);
  resize.observe(iframe);
  for (const type of ["craft-pointerup", "craft-api"]) iframe.addEventListener(type, update);
  win.refreshFiles = update;
  win.cleanup = () => {
    disposed = true;
    clearTimeout(timer2);
    resize.disconnect();
  };
}
function attachFilePage(win, app, openPicker, openRecent) {
  const word = app.id === "wordcraft";
  const grid = app.id === "gridcraft";
  const deck = app.id === "deckcraft";
  const cad = app.id === "cadcraft";
  const fig = app.id === "figcraft";
  const supported = word || grid || deck || cad || fig;
  const showHistory = historyPanel(win, app, openPicker, openRecent);
  const iframe = win.iframe;
  const panel2 = el("section", "craft-file-page " + app.id);
  panel2.hidden = true;
  panel2.setAttribute("aria-label", "Dateien in " + app.name);
  win.content.insertBefore(panel2, win.shield);
  let page = null, stopped = false, pending2 = false, again = false, timer2, settled;
  const api = () => win.craft.api;
  function schedule(ms = 60) {
    if (stopped || !supported) return;
    clearTimeout(timer2);
    timer2 = setTimeout(inspect, ms);
  }
  function refresh2() {
    if (stopped || !supported) return;
    schedule();
    clearTimeout(settled);
    settled = setTimeout(inspect, 360);
  }
  async function inspect() {
    if (stopped || !supported || !iframe.isConnected) return;
    if (pending2) {
      again = true;
      return;
    }
    pending2 = true;
    try {
      if (!api()?.uiInspect) return;
      const state2 = await api().uiInspect();
      if (stopped) return;
      let active;
      let names = state2.ui?.recent || [];
      let left = word ? 200 : deck ? 160 : 196;
      let top = word ? 0 : 38;
      let zoom = word ? state2.scale || 1 : deck ? state2.ui?.uiScale || 1 : (state2.ui?.interfaceScale || 100) / 100;
      if (word) active = state2.ui?.backstage && !state2.dialogs?.length && state2.ui.backstagePage;
      else if (cad) {
        if (state2.session?.documents?.length === 0 && !state2.closePrompt && !state2.view && !state2.ui?.dialog)
          active = "open";
        names = state2.ui?.recentFiles || [];
        left = 300;
        top = 82;
      } else if (fig) {
        if ((state2.home || state2.tabs?.length === 0) && state2.homeSection === "recents" && !state2.dialog && !state2.homeProjects?.dialog && !state2.homeSearch)
          active = "home";
        names = state2.homeRecents?.files || [];
        left = 240;
        top = 40;
      } else active = !state2.message && !state2.dialog && state2.backstage;
      const next = ["home", "open"].includes(active) && iframe.clientWidth - left * zoom > 180 ? active : null;
      panel2.style.left = Math.round(left * zoom) + "px";
      panel2.style.top = Math.round(top * zoom) + "px";
      if (next === page) return;
      page = next;
      panel2.hidden = !page;
      if (!page) return;
      const navigate = async (id, params) => {
        await api().execute(id, params);
        if (id === "file.new") {
          if (deck) await api().execute("app.backstage", { on: false });
          else if (word || grid) await api().execute("ui.backstage", word ? { value: false } : { page: "close" });
          win.fileToOpen = null;
          win.onHostSave = null;
          win.setTitle(app.name);
        }
        iframe.focus();
        refresh2();
      };
      const title = el("h2", "", next === "open" ? "Öffnen" : "Start");
      const actions = el("div", "file-page-actions");
      actions.append(action("Datei öffnen", openPicker, "win-btn win-btn-primary"));
      if (page === "home") {
        const label = word ? "Leeres Dokument" : deck ? "Leere Präsentation" : fig ? "Neue Designdatei" : "Leere Arbeitsmappe";
        actions.append(action(label, () => navigate("file.new", {})));
        if (fig) actions.append(action("Neues Whiteboard", () => navigate("file.newBoard", {})));
        else
          actions.append(
            action("Vorlagen", () => navigate(deck ? "app.backstage" : "ui.backstage", { value: true, page: "new" }))
          );
      }
      const list2 = el("div", "recent-list");
      panel2.replaceChildren(title, actions);
      if (page === "home" && word) {
        const templates = el("div", "craft-templates");
        for (const [id, label] of [
          ["letter", "Brief"],
          ["resume", "Lebenslauf"],
          ["sample", "Studio-Handbuch"],
          ["report", "Bericht"]
        ]) {
          const btn2 = action(label, () => navigate("file.new", { template: id }), "template-choice");
          const preview = el("span", "template-art " + id);
          preview.setAttribute("aria-hidden", "true");
          btn2.prepend(preview);
          templates.append(btn2);
        }
        panel2.append(templates);
      }
      panel2.append(list2);
      await importLegacy(app.id, Array.isArray(names) ? names : []);
      if (!stopped) renderRecent(list2, app, openRecent, true);
    } catch {
      page = null;
      panel2.hidden = true;
    } finally {
      pending2 = false;
      if (again) {
        again = false;
        schedule();
      }
    }
  }
  panel2.addEventListener("keydown", async (e) => {
    if (e.key === "Escape" && (word || grid || deck)) {
      if (deck) await api().execute("app.backstage", { on: false });
      else await api().execute("ui.backstage", word ? { value: false } : { page: "close" });
      iframe.focus();
      refresh2();
    }
  });
  iframe.addEventListener("craft-open-file", () => openPicker());
  if (supported) for (const type of ["craft-load", "craft-pointerup", "craft-keyup", "craft-drop"]) iframe.addEventListener(type, refresh2);
  win.refreshFiles = refresh2;
  win.updateRecent = () => {
    if (!panel2.hidden && panel2.querySelector(".recent-list"))
      renderRecent(panel2.querySelector(".recent-list"), app, openRecent, true);
  };
  const sizeObserver = supported ? new ResizeObserver(refresh2) : null;
  sizeObserver?.observe(iframe);
  win.cleanup = () => {
    sizeObserver?.disconnect();
    stopped = true;
    clearTimeout(timer2);
    clearTimeout(settled);
  };
  if (app.id === "filmcraft" || app.id === "effectcraft") bindHistoryShortcut(win, app, showHistory);
}
var key, max, valid, identity;
var init_recent = __esm({
  "recent.js"() {
    init_opfs();
    init_workspace();
    init_i18n();
    key = "desktop-recent-v1";
    max = 12;
    valid = (name) => typeof name === "string" && name !== "." && name !== ".." && !!name && !/[\\/]/.test(name);
    identity = (item) => JSON.stringify([item.folder, ...item.path, item.name]);
  }
});

// apps.js
function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** i;
  return `${val >= 10 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}
function problemText(error) {
  if (error.name === "TypeError" && /name/i.test(error.message)) return "Dieser Name ist nicht erlaubt.";
  return {
    TypeMismatchError: "Der Name ist bereits durch eine Datei oder einen Ordner belegt.",
    NotFoundError: "Nicht gefunden. Der Eintrag wurde verschoben oder gelöscht.",
    NotAllowedError: "Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.",
    QuotaExceededError: "Nicht genug Speicherplatz.",
    NoModificationAllowedError: "Die Datei wird gerade an anderer Stelle verwendet."
  }[error.name] || error.message;
}
function formatDate(ts) {
  if (!ts) return "—";
  return new Intl.DateTimeFormat(locale(), {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(ts));
}
async function targetExists(root, path, name) {
  if (!name || /[\\/]/.test(name) || name.length > 255) throw new Error("Ungültiger Dateiname.");
  const items = await listDirectory(root, path).catch((err) => {
    if (err.name === "NotFoundError") return [];
    throw err;
  });
  return items.some((entry) => entry.name.toLowerCase() === name.toLowerCase());
}
async function confirmSaveAs(root, path, name, ctx) {
  if (await targetExists(root, path, name) && !await ctx.askConfirmDialog("Datei ersetzen?", "„" + name + "“ ist bereits vorhanden. Überschreiben?")) {
    throw new Error("Speichern abgebrochen.");
  }
}
function getExt(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}
function getFileTypeLabel(item) {
  if (item.kind === "directory") return "Dateiordner";
  const ext = getExt(item.name);
  if (!ext) return "Datei";
  return `${ext.toUpperCase()}-Datei`;
}
function renderExplorerApp(container, ctx) {
  const state2 = {
    sourceLabel: "Browser",
    rootHandle: null,
    path: [],
    items: [],
    selected: null,
    filter: "",
    sortCol: 0,
    sortDir: "ascending"
  };
  const rootEl = document.createElement("div");
  rootEl.className = "explorer-shell";
  const toolbar = document.createElement("div");
  toolbar.className = "explorer-toolbar";
  const upBtn = document.createElement("button");
  upBtn.type = "button";
  upBtn.className = "win-btn";
  upBtn.textContent = "↑ Hoch";
  const pathDisplay = document.createElement("div");
  pathDisplay.className = "explorer-path";
  pathDisplay.translate = false;
  pathDisplay.setAttribute("role", "status");
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "win-input explorer-search";
  searchInput.placeholder = "Ordner durchsuchen…";
  searchInput.setAttribute("aria-label", "Dateien im aktuellen Ordner filtern");
  const newFolderBtn = document.createElement("button");
  newFolderBtn.type = "button";
  newFolderBtn.className = "win-btn";
  newFolderBtn.textContent = "+ Ordner";
  const newFileBtn = document.createElement("button");
  newFileBtn.type = "button";
  newFileBtn.className = "win-btn";
  newFileBtn.textContent = "+ Datei";
  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.className = "win-btn";
  uploadBtn.textContent = "Hochladen";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.multiple = true;
  fileInput.hidden = true;
  const mountLocalBtn = document.createElement("button");
  mountLocalBtn.type = "button";
  mountLocalBtn.className = "win-btn";
  mountLocalBtn.textContent = "Ordner verbinden";
  mountLocalBtn.classList.add("win-btn-primary");
  mountLocalBtn.hidden = !workspace.supported;
  const locationBar = document.createElement("div");
  locationBar.className = "location-bar";
  const locationInfo = document.createElement("span");
  locationInfo.setAttribute("role", "status");
  const resumeBtn = document.createElement("button");
  const detachBtn = document.createElement("button");
  resumeBtn.className = detachBtn.className = "win-btn";
  detachBtn.textContent = "Trennen";
  locationBar.append(locationInfo, resumeBtn, mountLocalBtn, detachBtn);
  const refreshBtn = document.createElement("button");
  refreshBtn.type = "button";
  refreshBtn.className = "win-btn";
  refreshBtn.textContent = "↻";
  refreshBtn.setAttribute("aria-label", "Aktualisieren");
  const newBtn = document.createElement("button");
  newBtn.type = "button";
  newBtn.className = "win-btn win-btn-primary explorer-new";
  newBtn.textContent = "＋ Neu";
  newBtn.addEventListener("click", () => {
    const box = newBtn.getBoundingClientRect();
    ctx.showFileMenu([
      { label: "Neue Textdatei", run: () => newFileBtn.click() },
      { label: "Neuer Ordner", run: () => newFolderBtn.click() },
      { label: "Hochladen", run: () => uploadBtn.click() },
      { label: "Aktualisieren", run: () => refreshBtn.click() }
    ], box.left, box.bottom);
  });
  upBtn.classList.add("explorer-up");
  for (const btn2 of [newFolderBtn, newFileBtn, uploadBtn, refreshBtn]) btn2.classList.add("explorer-wide");
  toolbar.append(upBtn, pathDisplay, searchInput, newFolderBtn, newFileBtn, uploadBtn, refreshBtn, newBtn, fileInput);
  const body = document.createElement("div");
  body.className = "explorer-body";
  const sidebar = document.createElement("nav");
  sidebar.className = "explorer-sidebar";
  sidebar.setAttribute("aria-label", "Schnellzugriff");
  const mainPane = document.createElement("div");
  mainPane.className = "explorer-main";
  const tableScroll = document.createElement("div");
  tableScroll.className = "explorer-table-wrap";
  tableScroll.setAttribute("role", "region");
  tableScroll.setAttribute("aria-label", "Dateiliste");
  tableScroll.tabIndex = 0;
  const table = document.createElement("table");
  table.className = "win-table";
  table.id = `explorer-table-${Math.random().toString(36).slice(2, 8)}`;
  const caption = document.createElement("caption");
  caption.className = "visually-hidden";
  caption.textContent = "Dateien und Ordner im aktuellen Arbeitsverzeichnis";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const cols = [
    { label: "Name", type: "text" },
    { label: "Typ", type: "text" },
    { label: "Größe", type: "number" },
    { label: "Geändert", type: "number" },
    { label: "Aktionen", type: "none" }
  ];
  cols.forEach((col, idx) => {
    const th = document.createElement("th");
    th.scope = "col";
    if (col.type !== "none") {
      th.dataset.type = col.type;
      if (idx === 0) th.setAttribute("aria-sort", "ascending");
      const btn2 = document.createElement("button");
      btn2.type = "button";
      btn2.setAttribute("commandfor", table.id);
      btn2.setAttribute("command", "--sort");
      btn2.setAttribute("aria-description", "Sortierbar");
      btn2.textContent = col.label;
      th.appendChild(btn2);
    } else {
      th.textContent = col.label;
    }
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  const tbody = document.createElement("tbody");
  table.append(caption, thead, tbody);
  tableScroll.appendChild(table);
  const statusLine = document.createElement("div");
  statusLine.className = "explorer-statusbar";
  const sortLiveStatus = document.createElement("span");
  sortLiveStatus.className = "visually-hidden";
  sortLiveStatus.setAttribute("role", "status");
  const infoText = document.createElement("span");
  infoText.setAttribute("role", "status");
  const doneBtn = document.createElement("button");
  doneBtn.type = "button";
  doneBtn.className = "win-btn win-btn-sm";
  doneBtn.textContent = "Fertig";
  doneBtn.hidden = true;
  doneBtn.addEventListener("click", () => setSelecting(false));
  statusLine.append(infoText, doneBtn, sortLiveStatus);
  mainPane.append(tableScroll, statusLine);
  body.append(sidebar, mainPane);
  rootEl.append(locationBar, toolbar, body);
  container.replaceChildren(rootEl);
  const collator = new Intl.Collator(locale(), { numeric: true, sensitivity: "base" });
  function renderLocation() {
    const { saved, active, supported } = workspace;
    mountLocalBtn.textContent = saved ? "Ordner wechseln" : "Ordner verbinden";
    resumeBtn.hidden = !saved || state2.rootHandle === active;
    resumeBtn.textContent = active ? "Zum Arbeitsordner" : "Erneut verbinden";
    detachBtn.hidden = !saved;
    locationInfo.textContent = !supported ? "Lokaler Browserspeicher · Ordnerzugriff benötigt Chrome oder Edge." : active ? "Arbeitsordner · " + active.name : saved ? "Zugriff bestätigen · " + saved.name : "Eigenen Arbeitsordner auf diesem Gerät merken";
  }
  function renderSidebar() {
    const quickLinks = [
      { label: "Browserspeicher", path: [], opfs: true },
      { label: "📄 Dokumente", path: ["Dokumente"], opfs: true },
      { label: "📊 Tabellen", path: ["Tabellen"], opfs: true },
      { label: "🖼️ Bilder", path: ["Bilder"], opfs: true },
      { label: "📝 Notizen", path: ["Notizen"], opfs: true }
    ];
    const nodes = [];
    const heading = document.createElement("div");
    heading.className = "explorer-side-title";
    heading.textContent = "Schnellzugriff";
    nodes.push(heading);
    for (const q of quickLinks) {
      const btn2 = document.createElement("button");
      btn2.type = "button";
      btn2.className = "explorer-side-btn";
      btn2.textContent = q.label;
      btn2.translate = !q.path.length;
      btn2.addEventListener("click", async () => {
        state2.rootHandle = await getWorkspaceRootHandle();
        state2.sourceLabel = "Browser";
        state2.path = [...q.path];
        await reload();
      });
      nodes.push(btn2);
    }
    const appsHeading = document.createElement("div");
    appsHeading.className = "explorer-side-title";
    appsHeading.textContent = "Installierte Apps";
    nodes.push(appsHeading);
    const installed = ctx.installedItems();
    if (!installed.length) {
      const empty = document.createElement("p");
      empty.className = "explorer-side-hint";
      empty.textContent = "Noch keine App installiert.";
      nodes.push(empty);
    } else {
      for (const item of installed) {
        const btn2 = document.createElement("button");
        btn2.type = "button";
        btn2.className = "explorer-side-btn";
        btn2.textContent = item.version ? `▶ ${item.name} (${item.version})` : `▶ ${item.name}`;
        btn2.addEventListener("click", item.run);
        nodes.push(btn2);
      }
    }
    sidebar.replaceChildren(...nodes);
  }
  function applySortRows() {
    const rows = [...tbody.rows];
    const factor = state2.sortDir === "ascending" ? 1 : -1;
    rows.sort((a, b) => {
      const aDir = a.dataset.kind === "directory" ? 0 : 1;
      const bDir = b.dataset.kind === "directory" ? 0 : 1;
      if (aDir !== bDir) return aDir - bDir;
      const cellA = a.cells[state2.sortCol];
      const cellB = b.cells[state2.sortCol];
      const valA = cellA.dataset.value ?? cellA.textContent.trim();
      const valB = cellB.dataset.value ?? cellB.textContent.trim();
      const colType = thead.rows[0].cells[state2.sortCol].dataset.type;
      return factor * (colType === "number" ? Number(valA) - Number(valB) : collator.compare(valA, valB));
    });
    for (const row of rows) {
      if (typeof tbody.moveBefore === "function") tbody.moveBefore(row, null);
      else tbody.appendChild(row);
    }
  }
  function handleSortButton(button3) {
    const th = button3.closest("th");
    const nextDir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const h of thead.rows[0].cells) h.removeAttribute("aria-sort");
    th.setAttribute("aria-sort", nextDir);
    state2.sortCol = th.cellIndex;
    state2.sortDir = nextDir;
    applySortRows();
    sortLiveStatus.textContent = `Sortiert nach ${button3.textContent.trim()}, ${nextDir}`;
  }
  table.addEventListener("command", (ev) => {
    if (ev.command === "--sort" && ev.source) handleSortButton(ev.source);
  });
  if (!("commandForElement" in HTMLButtonElement.prototype)) {
    thead.querySelectorAll('button[command="--sort"]').forEach((btn2) => {
      btn2.addEventListener("click", () => handleSortButton(btn2));
    });
  }
  function fileSource(name) {
    const root = state2.rootHandle;
    const pc = root === workspace.active ? root : null;
    const path = [...state2.path];
    const confirmed = /* @__PURE__ */ new Set([name]);
    return {
      ref: documentRef(root, path, name),
      read: () => readFileBytes(root, path, name),
      async saveBack(newName, bytes) {
        workspace.assertAttached(pc);
        const target = newName || name;
        if (!confirmed.has(target)) await confirmSaveAs(root, path, target, ctx);
        confirmed.add(target);
        await writeFileBytes(root, path, target, bytes);
        ctx.notifyExplorerRefresh();
        return target;
      },
      beside: besideHere(root, path, pc)
    };
  }
  function besideHere(root, path, pc) {
    const place = newFilesIn(root, path, () => workspace.assertAttached(pc));
    let timer2;
    return {
      free: place.free,
      async write(target, bytes) {
        await place.write(target, bytes);
        clearTimeout(timer2);
        timer2 = setTimeout(() => ctx.notifyExplorerRefresh(), 300);
      }
    };
  }
  function selectRow(tr, item, { toggle = false, range = false } = {}) {
    const rows = [...tbody.rows];
    if (range && state2.anchorRow?.isConnected) {
      const [from, to] = [rows.indexOf(state2.anchorRow), rows.indexOf(tr)].sort((a, b) => a - b);
      rows.forEach((row, i) => row.classList.toggle("is-selected", i >= from && i <= to));
    } else {
      if (!toggle) for (const row of rows) row.classList.remove("is-selected");
      tr.classList.toggle("is-selected", toggle ? void 0 : true);
      state2.anchorRow = tr;
    }
    for (const row of rows) row.setAttribute("aria-selected", String(row.classList.contains("is-selected")));
    state2.selected = item;
  }
  const selection = () => [...tbody.rows].filter((row) => row.classList.contains("is-selected")).map((row) => state2.items.find((item) => item.name === row.dataset.name)).filter(Boolean);
  async function openRowMenu(e, tr, item) {
    e.preventDefault();
    if (!tr.classList.contains("is-selected")) selectRow(tr, item);
    const items = selection();
    const box = (e.currentTarget === tr ? tr : e.currentTarget).getBoundingClientRect();
    const [x, y] = e.clientX || e.clientY ? [e.clientX, e.clientY] : [box.left + 40, box.bottom];
    const root = state2.rootHandle, path = [...state2.path], pc = root === workspace.active ? root : null;
    const single = items.length === 1 && item.kind === "file";
    const lone = items.length === 1 && item.kind === "directory";
    const [programs, handlers, versions] = await Promise.all([
      ctx.programMenu(items).catch(() => []),
      single ? ctx.handlersFor(item.name).then((h) => h.exact).catch(() => []) : [],
      lone ? folderState(root, path, item.name).catch(() => null) : null
    ]);
    const row = (cls) => tr.querySelector('[data-action="' + cls + '"]');
    const entries2 = [];
    if (items.length === 1) entries2.push({ label: "Öffnen", run: () => openItem(item) });
    for (const handler of handlers) entries2.push({ label: "Mit " + handler.name + " öffnen", run: async () => {
      try {
        await ctx.openFileWith(handler, sourceOf(item));
      } catch (error) {
        infoText.textContent = error.message;
      }
    } });
    for (const entry of programs) {
      entries2.push({ label: entry.label, run: async () => {
        try {
          infoText.textContent = "Wird an " + entry.item.name + " übergeben …";
          const files = await readSelection(root, path, items, entry.maxBytes);
          const beside2 = besideHere(root, path, pc);
          await ctx.runProgramMenu(entry, files.map((f, i) => ({ ...f, beside: i ? void 0 : beside2 })));
          infoText.textContent = "";
        } catch (error) {
          infoText.textContent = error.message;
        }
      } });
    }
    if (items.length === 1) {
      entries2.push(null);
      if (item.kind === "file") {
        entries2.push({ label: "Mit anderer App öffnen …", run: () => row("with").click() });
        entries2.push({ label: "Herunterladen", run: () => row("download").click() });
        entries2.push({ label: "Umbenennen …", run: () => row("rename").click() });
        entries2.push({ label: "Frühere Versionen …", run: () => ctx.openVersions({ root, path, name: item.name }) });
      }
      if (versions?.possible && !versions.above) entries2.push({
        label: versions.on ? "Versionen im Ordner ausschalten" : "Versionen im Ordner einschalten",
        run: () => switchVersions(root, path, item.name, !versions.on)
      });
      entries2.push({ label: "Löschen …", run: () => row("delete").click() });
    }
    if (narrow() && !state2.selecting && state2.items.length > 1) entries2.push(null, { label: "Mehrere auswählen", run: () => setSelecting(true) });
    if (!entries2.length) entries2.push({ label: "Keine Aktion für diese Auswahl", run: () => {
    } });
    ctx.showFileMenu(entries2, x, y);
  }
  async function switchVersions(root, path, name, on) {
    try {
      if (!await ctx.askConfirmDialog(on ? "Frühere Versionen behalten?" : "Keine neuen Versionen mehr?", on ? "Beim Speichern einer Datei in „" + name + "“ und allen Unterordnern bleibt der vorherige Stand in diesem Browser erhalten. Du findest ihn über das Menü der Datei unter „Frühere Versionen“." : "Für Dateien in „" + name + "“ werden keine neuen Versionen mehr behalten. Die vorhandenen bleiben.", { ok: on ? "Einschalten" : "Ausschalten" })) return;
      await switchFolder(root, path, name, on);
      ctx.notifyExplorerRefresh();
    } catch (error) {
      showProblem(problemText(error));
    }
  }
  const sourceOf = (item) => ({ ...fileSource(item.name), name: item.name, size: item.size });
  async function openItem(item) {
    try {
      if (item.kind === "directory") {
        state2.path = [...state2.path, item.name];
        await reload();
      } else await ctx.openFile(sourceOf(item));
    } catch (error) {
      infoText.textContent = error.message;
    }
  }
  const narrow = () => rootEl.clientWidth <= 560;
  function setSelecting(on) {
    state2.selecting = on;
    doneBtn.hidden = !on;
    if (!on) for (const row of tbody.rows) {
      row.classList.remove("is-selected");
      row.setAttribute("aria-selected", "false");
    }
    showCount();
  }
  let problem = "", problemTimer;
  function showProblem(text3) {
    clearTimeout(problemTimer);
    problem = text3;
    if (text3) problemTimer = setTimeout(() => showProblem(""), 1e4);
    showCount();
  }
  async function attempt(action2) {
    showProblem("");
    try {
      if (await action2() === false) return;
    } catch (error) {
      showProblem(problemText(error));
    }
    await reload().catch((error) => showProblem(problemText(error)));
  }
  function showCount() {
    if (problem) {
      infoText.textContent = problem;
      return;
    }
    if (state2.selecting) {
      infoText.textContent = selection().length + " ausgewählt · Aktionen über ⋯";
      return;
    }
    const count = tbody.rows.length;
    infoText.textContent = `${count} ${count === 1 ? "Element" : "Elemente"} · ${state2.rootHandle === workspace.active ? "Auf diesem Gerät" : "Im Browser"}`;
  }
  function renderRows() {
    const query = state2.filter.trim().toLowerCase();
    const visible = state2.items.filter((it) => !query || it.name.toLowerCase().includes(query));
    const trs = visible.map((item) => {
      const tr = document.createElement("tr");
      tr.dataset.kind = item.kind;
      tr.dataset.name = item.name;
      tr.tabIndex = 0;
      const tdName = document.createElement("td");
      tdName.dataset.value = item.name;
      const iconSpan = document.createElement("span");
      iconSpan.setAttribute("aria-hidden", "true");
      iconSpan.textContent = item.kind === "directory" ? "📁 " : "📄 ";
      if (item.kind === "directory") {
        iconSpan.textContent = "";
        iconSpan.className = "row-folder";
      }
      const nameSpan = document.createElement("button");
      nameSpan.type = "button";
      nameSpan.className = "row-name";
      nameSpan.tabIndex = -1;
      nameSpan.textContent = item.name;
      nameSpan.translate = false;
      nameSpan.addEventListener("click", (e) => {
        if (!narrow() || state2.selecting || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.stopPropagation();
        openItem(item);
      });
      tdName.append(iconSpan, nameSpan);
      const tdType = document.createElement("td");
      tdType.textContent = getFileTypeLabel(item);
      const tdSize = document.createElement("td");
      tdSize.dataset.value = String(item.size || 0);
      tdSize.textContent = item.kind === "directory" ? "—" : formatBytes(item.size);
      const tdDate = document.createElement("td");
      tdDate.dataset.value = String(item.lastModified || 0);
      tdDate.textContent = formatDate(item.lastModified);
      const tdActions = document.createElement("td");
      tdActions.className = "explorer-row-actions";
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "win-btn win-btn-sm";
      openBtn.textContent = "Öffnen";
      openBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openItem(item);
      });
      const openWithBtn = document.createElement("button");
      openWithBtn.type = "button";
      openWithBtn.className = "win-btn win-btn-sm";
      openWithBtn.dataset.action = "with";
      openWithBtn.textContent = "Mit…";
      openWithBtn.title = "Mit installierter App öffnen";
      openWithBtn.hidden = item.kind === "directory";
      openWithBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        ctx.chooseHandler(sourceOf(item)).catch((error) => {
          infoText.textContent = error.message;
        });
      });
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "win-btn win-btn-sm";
      dlBtn.dataset.action = "download";
      dlBtn.textContent = "↓";
      dlBtn.title = "Herunterladen";
      dlBtn.setAttribute("aria-label", `${item.name} herunterladen`);
      dlBtn.hidden = item.kind === "directory";
      dlBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        attempt(async () => {
          const buf = await readFileBytes(state2.rootHandle, state2.path, item.name);
          const blobUrl = URL.createObjectURL(new Blob([buf]));
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = item.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 2e3);
          return false;
        });
      });
      const renBtn = document.createElement("button");
      renBtn.type = "button";
      renBtn.className = "win-btn win-btn-sm";
      renBtn.dataset.action = "rename";
      renBtn.textContent = "Umben.";
      renBtn.hidden = item.kind === "directory";
      renBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        attempt(async () => {
          const nextName = (await ctx.askPromptDialog("Datei umbenennen", "Neuer Dateiname:", item.name))?.trim();
          if (!nextName || nextName === item.name || !await allowWrite(nextName, item.name)) return false;
          await renameFileEntry(state2.rootHandle, state2.path, item.name, nextName);
          ctx.notifyExplorerRefresh();
        });
      });
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "win-btn win-btn-sm win-btn-danger";
      delBtn.dataset.action = "delete";
      delBtn.textContent = "Löschen";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        attempt(async () => {
          if (!await ctx.askConfirmDialog("Eintrag löschen?", `„${item.name}“ wirklich aus dem lokalen Speicher entfernen?` + versionWarning(await countVersions(state2.rootHandle, state2.path, item.name).catch(() => 0)))) return false;
          await deleteEntry(state2.rootHandle, state2.path, item.name);
          ctx.notifyExplorerRefresh();
        });
      });
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "win-btn win-btn-sm row-more";
      moreBtn.textContent = "⋯";
      moreBtn.setAttribute("aria-label", "Aktionen für " + item.name);
      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openRowMenu(e, tr, item);
      });
      tdActions.append(openBtn, openWithBtn, dlBtn, renBtn, delBtn, moreBtn);
      tr.append(tdName, tdType, tdSize, tdDate, tdActions);
      tr.addEventListener("click", (e) => {
        selectRow(tr, item, { toggle: state2.selecting || e.ctrlKey || e.metaKey, range: e.shiftKey });
        if (state2.selecting) showCount();
      });
      tr.addEventListener("contextmenu", (e) => openRowMenu(e, tr, item));
      tr.addEventListener("dblclick", (e) => {
        if (!e.target.closest(".explorer-row-actions")) openItem(item);
      });
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target === tr) openItem(item);
      });
      return tr;
    });
    tbody.replaceChildren(...trs);
    applySortRows();
    pathDisplay.textContent = [state2.sourceLabel, ...state2.path].join(" › ");
    upBtn.disabled = state2.path.length === 0;
    rootEl.classList.toggle("in-folder", state2.path.length > 0);
    setSelecting(false);
  }
  async function reload() {
    if (state2.folder && state2.folder !== workspace.active && state2.rootHandle === state2.folder) state2.rootHandle = null;
    if (!state2.rootHandle) {
      state2.folder = workspace.active;
      state2.rootHandle = state2.folder || await getWorkspaceRootHandle();
      state2.sourceLabel = workspace.active?.name || "Browser";
      state2.path = [];
    }
    try {
      state2.items = await listDirectory(state2.rootHandle, state2.path);
    } catch (error) {
      if (state2.rootHandle !== workspace.active) throw error;
      workspace.active = null;
      document.dispatchEvent(new Event("desktop-access"));
      state2.rootHandle = null;
      await reload();
      locationInfo.textContent = "Arbeitsordner nicht erreichbar. Bitte erneut verbinden.";
      return;
    }
    renderLocation();
    renderSidebar();
    renderRows();
  }
  upBtn.addEventListener("click", async () => {
    if (state2.path.length === 0) return;
    state2.path = state2.path.slice(0, -1);
    await reload();
  });
  searchInput.addEventListener("input", () => {
    state2.filter = searchInput.value;
    renderRows();
  });
  newFolderBtn.addEventListener("click", () => attempt(async () => {
    const name = (await ctx.askPromptDialog("Neuer Ordner", "Ordnername:", "Neuer Ordner"))?.trim();
    if (!name) return false;
    if (state2.items.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) throw new Error("„" + name + "“ ist bereits vorhanden.");
    await createFolder(state2.rootHandle, state2.path, name);
  }));
  async function allowWrite(name, own2) {
    if (!name || /[\\/]/.test(name) || name.length > 255) throw new Error("Dieser Name ist nicht erlaubt.");
    const taken = state2.items.filter((entry) => entry.name !== own2 && entry.name.toLowerCase() === name.toLowerCase());
    if (taken.some((entry) => entry.kind === "directory")) throw new Error("„" + name + "“ ist bereits vorhanden.");
    return !taken.length || ctx.askConfirmDialog("Datei ersetzen?", "„" + name + "“ ist bereits vorhanden. Überschreiben?");
  }
  newFileBtn.addEventListener("click", () => attempt(async () => {
    const name = await ctx.askPromptDialog("Neue Textdatei", "Dateiname:", "Dokument.txt");
    if (!name || !await allowWrite(name)) return false;
    await writeFileBytes(state2.rootHandle, state2.path, name, new TextEncoder().encode(""));
  }));
  const addFiles = (files) => attempt(async () => {
    const root = state2.rootHandle, path = [...state2.path], failed = [];
    let reason;
    for (const f of files) {
      try {
        if (!await allowWrite(f.name)) continue;
        const bytes = await f.arrayBuffer().catch(() => {
          throw new Error("Nicht lesbar. Ganze Ordner lassen sich nicht hochladen.");
        });
        await writeFileBytes(root, path, f.name, bytes, { always: true });
      } catch (error) {
        failed.push(f.name);
        reason ??= error;
      }
    }
    if (failed.length) throw new Error("Nicht gespeichert: „" + failed.join("“, „") + "“ · " + problemText(reason));
  });
  uploadBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const files = [...fileInput.files || []];
    fileInput.value = "";
    addFiles(files);
  });
  async function connect2(action2) {
    try {
      if (await action2() === false) {
        locationInfo.textContent = "Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.";
        return;
      }
      state2.rootHandle = null;
      state2.filter = searchInput.value = "";
      await reload();
    } catch (error) {
      if (error.name !== "AbortError") locationInfo.textContent = "Ordnerverbindung fehlgeschlagen: " + error.message;
    }
  }
  mountLocalBtn.onclick = () => connect2(() => workspace.choose());
  resumeBtn.onclick = () => connect2(() => workspace.active || workspace.reconnect());
  detachBtn.onclick = () => connect2(async () => {
    const id = workspace.id;
    await workspace.forget();
    if (id) forgetRecents(id);
  });
  refreshBtn.addEventListener("click", reload);
  tableScroll.addEventListener("dragover", (e) => {
    e.preventDefault();
    tableScroll.classList.add("is-dragover");
  });
  tableScroll.addEventListener("dragleave", () => tableScroll.classList.remove("is-dragover"));
  tableScroll.addEventListener("drop", (e) => {
    e.preventDefault();
    tableScroll.classList.remove("is-dragover");
    addFiles([...e.dataTransfer?.files || []]);
  });
  reload();
  return { refresh: reload, refreshSidebar: renderSidebar };
}
function renderCalculatorApp(container) {
  const wrap = document.createElement("div");
  wrap.className = "calc-shell";
  wrap.tabIndex = 0;
  let current = "0";
  let expr = "";
  let acc = null;
  let op = null;
  let resetNext = false;
  let memory = 0;
  const history2 = [];
  const exprEl = document.createElement("div");
  exprEl.className = "calc-expr";
  const dispEl = document.createElement("div");
  dispEl.className = "calc-display";
  dispEl.textContent = "0";
  const memRow = document.createElement("div");
  memRow.className = "calc-mem-row";
  const memBadge = document.createElement("span");
  memBadge.className = "calc-mem-badge";
  memBadge.textContent = "";
  const keypad = document.createElement("div");
  keypad.className = "calc-grid";
  const histBox = document.createElement("aside");
  histBox.className = "calc-history";
  const histTitle = document.createElement("div");
  histTitle.className = "calc-hist-title";
  histTitle.textContent = "Verlauf";
  const histList = document.createElement("ul");
  histList.className = "calc-hist-list";
  histBox.append(histTitle, histList);
  function updateScreen() {
    dispEl.textContent = current.replace(".", ",");
    exprEl.textContent = expr;
    memBadge.textContent = memory !== 0 ? `M = ${String(memory).replace(".", ",")}` : "";
  }
  function pushHistory(line2, res) {
    history2.unshift({ line: line2, res });
    if (history2.length > 20) history2.pop();
    const items = history2.map((h) => {
      const li = document.createElement("li");
      const btn2 = document.createElement("button");
      btn2.type = "button";
      btn2.className = "calc-hist-item";
      btn2.textContent = `${h.line} = ${String(h.res).replace(".", ",")}`;
      btn2.addEventListener("click", () => {
        current = String(h.res);
        resetNext = true;
        updateScreen();
      });
      li.appendChild(btn2);
      return li;
    });
    histList.replaceChildren(...items);
  }
  function compute(a, b, operator) {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "*") return a * b;
    if (operator === "/") return b === 0 ? NaN : a / b;
    return b;
  }
  function formatNum(num) {
    if (!Number.isFinite(num)) return "Fehler";
    return String(Number(num.toPrecision(12)));
  }
  function press(key3) {
    if (/^[0-9]$/.test(key3)) {
      if (resetNext || current === "0" || current === "Fehler") {
        current = key3;
        resetNext = false;
      } else {
        current += key3;
      }
      updateScreen();
      return;
    }
    if (key3 === "," || key3 === ".") {
      if (resetNext || current === "Fehler") {
        current = "0.";
        resetNext = false;
      } else if (!current.includes(".")) {
        current += ".";
      }
      updateScreen();
      return;
    }
    if (key3 === "Backspace") {
      if (resetNext || current === "Fehler") return;
      current = current.length > 1 ? current.slice(0, -1) : "0";
      updateScreen();
      return;
    }
    if (key3 === "CE") {
      current = "0";
      updateScreen();
      return;
    }
    if (key3 === "C" || key3 === "Escape") {
      current = "0";
      expr = "";
      acc = null;
      op = null;
      resetNext = false;
      updateScreen();
      return;
    }
    if (key3 === "±") {
      if (current !== "0" && current !== "Fehler") {
        current = current.startsWith("-") ? current.slice(1) : `-${current}`;
      }
      updateScreen();
      return;
    }
    const curVal = Number(current);
    if (key3 === "√x") {
      const res = curVal < 0 ? NaN : Math.sqrt(curVal);
      pushHistory(`√(${current})`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key3 === "x²") {
      const res = curVal * curVal;
      pushHistory(`(${current})²`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key3 === "1/x") {
      const res = curVal === 0 ? NaN : 1 / curVal;
      pushHistory(`1/(${current})`, formatNum(res));
      current = formatNum(res);
      resetNext = true;
      updateScreen();
      return;
    }
    if (key3 === "%") {
      if (acc !== null && op) {
        current = formatNum(acc * curVal / 100);
      } else {
        current = formatNum(curVal / 100);
      }
      updateScreen();
      return;
    }
    if (["+", "-", "*", "/"].includes(key3)) {
      if (acc !== null && op && !resetNext) {
        acc = compute(acc, curVal, op);
        current = formatNum(acc);
      } else {
        acc = curVal;
      }
      op = key3;
      const sym = { "+": "+", "-": "−", "*": "×", "/": "÷" }[op];
      expr = `${formatNum(acc)} ${sym}`;
      resetNext = true;
      updateScreen();
      return;
    }
    if (key3 === "=" || key3 === "Enter") {
      if (acc !== null && op) {
        const sym = { "+": "+", "-": "−", "*": "×", "/": "÷" }[op];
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
    ["MC", () => {
      memory = 0;
      updateScreen();
    }],
    ["MR", () => {
      current = formatNum(memory);
      resetNext = true;
      updateScreen();
    }],
    ["M+", () => {
      memory += Number(current) || 0;
      updateScreen();
    }],
    ["M-", () => {
      memory -= Number(current) || 0;
      updateScreen();
    }]
  ];
  for (const [label, fn] of memButtons) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "calc-mem-btn";
    b.textContent = label;
    b.addEventListener("click", fn);
    memRow.appendChild(b);
  }
  memRow.appendChild(memBadge);
  const keys = [
    ["%", "%"],
    ["CE", "CE"],
    ["C", "C"],
    ["⌫", "Backspace"],
    ["1/x", "1/x"],
    ["x²", "x²"],
    ["√x", "√x"],
    ["÷", "/"],
    ["7", "7"],
    ["8", "8"],
    ["9", "9"],
    ["×", "*"],
    ["4", "4"],
    ["5", "5"],
    ["6", "6"],
    ["−", "-"],
    ["1", "1"],
    ["2", "2"],
    ["3", "3"],
    ["+", "+"],
    ["±", "±"],
    ["0", "0"],
    [",", ","],
    ["=", "="]
  ];
  for (const [label, code] of keys) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `calc-key${code === "=" ? " calc-key-eq" : ""}`;
    b.textContent = label;
    b.addEventListener("click", () => press(code));
    keypad.appendChild(b);
  }
  wrap.addEventListener("keydown", (e) => {
    if (/^[0-9+\-*/.,=%]$/.test(e.key) || ["Enter", "Backspace", "Escape"].includes(e.key)) {
      e.preventDefault();
      press(e.key);
    }
  });
  const leftCol = document.createElement("div");
  leftCol.className = "calc-main";
  leftCol.append(exprEl, dispEl, memRow, keypad);
  wrap.append(leftCol, histBox);
  container.replaceChildren(wrap);
}
function renderNotesApp(container, ctx, initialFile = null, win = null) {
  const shell = document.createElement("div");
  shell.className = "notes-shell";
  const sidebar = document.createElement("div");
  sidebar.className = "notes-sidebar";
  const sideHeader = document.createElement("div");
  sideHeader.className = "notes-side-header";
  const newBtn = document.createElement("button");
  newBtn.type = "button";
  newBtn.className = "win-btn win-btn-primary";
  newBtn.textContent = "+ Neue Notiz";
  sideHeader.appendChild(newBtn);
  const noteList = document.createElement("div");
  noteList.className = "notes-list";
  sidebar.append(sideHeader, noteList);
  const editorPane = document.createElement("div");
  editorPane.className = "notes-editor-pane";
  const topBar = document.createElement("div");
  topBar.className = "notes-topbar";
  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.className = "win-input notes-title-input";
  titleInput.setAttribute("aria-label", "Dateiname der Notiz");
  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "win-btn win-btn-primary";
  saveBtn.textContent = "Speichern";
  const exportBtn = document.createElement("button");
  exportBtn.type = "button";
  exportBtn.className = "win-btn";
  exportBtn.textContent = "Export (.txt)";
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "win-btn win-btn-danger";
  deleteBtn.textContent = "Löschen";
  topBar.append(titleInput, saveBtn, exportBtn, deleteBtn);
  const textarea = document.createElement("textarea");
  textarea.className = "notes-textarea";
  textarea.setAttribute("aria-label", "Notizinhalt");
  textarea.placeholder = "Schreibe hier deine Notizen – lokal gespeichert in OPFS…";
  const footer = document.createElement("div");
  footer.className = "notes-footer";
  const stats = document.createElement("span");
  const stateText = document.createElement("span");
  stateText.setAttribute("role", "status");
  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "win-btn win-btn-sm";
  retryBtn.textContent = "Erneut versuchen";
  footer.append(stats, stateText, retryBtn);
  editorPane.append(topBar, textarea, footer);
  shell.append(sidebar, editorPane);
  container.replaceChildren(shell);
  const notesFolder = workspace.active;
  if (!initialFile && notesFolder) {
    titleInput.title = "Arbeitsordner · " + notesFolder.name + "/Notizen";
  }
  if (notesFolder) textarea.placeholder = "Neue Notiz in „" + notesFolder.name + "/Notizen“";
  const notesRoot = async () => {
    workspace.assertAttached(notesFolder);
    return notesFolder || getWorkspaceRootHandle();
  };
  const makeDoc = (name, title, text3 = "", save3 = null) => ({ name, title, text: text3, save: save3, revision: 0, written: 0, queue: Promise.resolve(), error: "" });
  let doc = makeDoc(null, "Schnellnotiz.txt");
  let autosaveTimer = null;
  function updateStatus() {
    const words = doc.text.trim() ? doc.text.trim().split(/\s+/).length : 0;
    stats.textContent = `${words} Wörter · ${doc.text.length} Zeichen`;
    const dirty = doc.revision !== doc.written, renamed = doc.name && doc.title.trim() !== doc.name;
    stateText.textContent = doc.error ? doc.error : dirty ? "Speichert …" : renamed ? "Neuer Name · „Speichern“ legt die Datei an" : !doc.name ? "" : doc.save ? "Gespeichert" : notesFolder ? "Gespeichert im Arbeitsordner" : "Gespeichert im Browser";
    retryBtn.hidden = !doc.error;
    deleteBtn.disabled = !doc.name || !!doc.save;
    footer.classList.toggle("is-error", !!doc.error);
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
      return (await listDirectory(await notesRoot(), ["Notizen"])).filter((file) => file.kind === "file" && /\.(txt|md)$/i.test(file.name));
    } catch (err) {
      if (err.name === "NotFoundError") return [];
      throw err;
    }
  }
  async function readNote(name) {
    const bytes = await readFileBytes(await notesRoot(), ["Notizen"], name);
    return makeDoc(name, name, new TextDecoder().decode(bytes));
  }
  async function refreshNotesList() {
    const files = await noteFiles();
    noteList.replaceChildren(...files.map((f) => {
      const isActive = f.name === doc.name && !doc.save;
      const row = document.createElement("div");
      row.className = `notes-item${isActive ? " is-active" : ""}`;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `notes-item-btn${isActive ? " is-active" : ""}`;
      b.textContent = f.name;
      b.translate = false;
      b.addEventListener("click", () => switchTo(() => readNote(f.name)));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "notes-item-del";
      del.textContent = "×";
      del.setAttribute("aria-label", "Notiz löschen");
      del.title = "Löschen";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteNote(f.name);
      });
      row.append(b, del);
      return row;
    }));
  }
  async function put2(target, chosen) {
    if (!chosen && target.revision === target.written) return;
    const revision = target.revision, title = target.title.trim() || "Notiz.txt";
    const name = chosen || !target.name ? title : target.name;
    const bytes = new TextEncoder().encode(target.text);
    let written = name;
    if (target.save) written = await target.save(name, bytes) || name;
    else {
      const root = await notesRoot();
      if (name !== target.name) {
        if (chosen) await confirmSaveAs(root, ["Notizen"], name, ctx);
        else if (await targetExists(root, ["Notizen"], name))
          throw new Error("Name bereits vergeben");
      }
      written = await writeFileBytes(root, ["Notizen"], name, bytes);
    }
    target.name = written;
    if (target.title.trim() === title || !target.title.trim()) target.title = written;
    target.written = revision;
    if (target === doc && titleInput.value !== doc.title && document.activeElement !== titleInput) titleInput.value = doc.title;
    ctx.notifyExplorerRefresh();
  }
  function store2(target, chosen = false) {
    clearTimeout(autosaveTimer);
    const run = target.queue.then(async () => {
      try {
        await put2(target, chosen);
        target.error = "";
      } catch (err) {
        target.error = "Speichern fehlgeschlagen · " + (err?.message || err);
      }
      if (target === doc) updateStatus();
      await refreshNotesList().catch(() => {
      });
      return !target.error;
    });
    target.queue = run;
    return run;
  }
  async function flush() {
    const current = doc;
    while (current.revision !== current.written) if (!await store2(current)) return false;
    await current.queue;
    return current.revision === current.written;
  }
  let switching = null;
  function switchTo(load3) {
    return switching ||= (async () => {
      if (!await flush() && !await ctx.askConfirmDialog(
        "Entwurf verwerfen?",
        "Die letzte Änderung an „" + doc.title + "“ ist nicht gespeichert.",
        { ok: "Entwurf verwerfen" }
      )) return;
      show(await load3());
      await refreshNotesList();
    })().catch((err) => {
      doc.error = err?.message || String(err);
      updateStatus();
    }).finally(() => {
      switching = null;
    });
  }
  function deleteNote(name) {
    if (!name || switching) return;
    return switching ||= (async () => {
      if (!await ctx.askConfirmDialog("Notiz löschen?", "„" + name + "“ wirklich löschen?" + versionWarning(await countVersions(await notesRoot(), ["Notizen"], name).catch(() => 0)), { ok: "Löschen" })) return;
      const active = doc.name === name && !doc.save;
      if (active) {
        clearTimeout(autosaveTimer);
        await doc.queue.catch(() => {
        });
      }
      await deleteEntry(await notesRoot(), ["Notizen"], name);
      ctx.notifyExplorerRefresh();
      if (active) {
        const remaining = await noteFiles();
        show(remaining[0] ? await readNote(remaining[0].name) : makeDoc(null, "Schnellnotiz.txt"));
      }
      await refreshNotesList();
    })().catch((err) => {
      doc.error = "Löschen fehlgeschlagen · " + (err?.message || err);
      updateStatus();
    }).finally(() => {
      switching = null;
    });
  }
  newBtn.addEventListener("click", () => switchTo(() => {
    const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", "-").replace(/:/g, "");
    return makeDoc(null, `Notiz-${stamp}.txt`);
  }).then(() => textarea.focus()));
  saveBtn.addEventListener("click", () => store2(doc, true));
  deleteBtn.addEventListener("click", () => {
    if (doc.name && !doc.save) deleteNote(doc.name);
  });
  retryBtn.addEventListener("click", () => store2(doc, true));
  exportBtn.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([textarea.value], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = titleInput.value || "Notiz.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2e3);
  });
  titleInput.addEventListener("input", () => {
    doc.title = titleInput.value;
    updateStatus();
  });
  textarea.addEventListener("input", () => {
    doc.text = textarea.value;
    doc.revision++;
    updateStatus();
    clearTimeout(autosaveTimer);
    const target = doc;
    autosaveTimer = setTimeout(() => store2(target), 600);
  });
  const leaving = () => {
    if (document.visibilityState === "hidden") flush();
  };
  document.addEventListener("visibilitychange", leaving);
  if (win) {
    win.flush = flush;
    win.cleanup = () => {
      clearTimeout(autosaveTimer);
      document.removeEventListener("visibilitychange", leaving);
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
  })().catch((err) => {
    doc.error = err?.message || String(err);
    updateStatus();
  });
}
function renderImageViewerApp(container, fileName2, bytes, assocAppId, ctx) {
  const wrap = document.createElement("div");
  wrap.className = "viewer-shell";
  const bar = document.createElement("div");
  bar.className = "viewer-bar";
  const title = document.createElement("span");
  title.textContent = `${fileName2} (${formatBytes(bytes.byteLength)})`;
  bar.appendChild(title);
  if (assocAppId) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "win-btn win-btn-primary";
    editBtn.textContent = `In ${ctx.getCatalog().find((a) => a.id === assocAppId)?.name || assocAppId} öffnen`;
    editBtn.addEventListener("click", async () => {
      const installed = ctx.getInstalledMap();
      if (!installed[assocAppId]) {
        const ok = await ctx.installAppById(assocAppId);
        if (!ok) return;
      }
      ctx.launchCraftApp(assocAppId, { fileToOpen: { name: fileName2, bytes } });
    });
    bar.appendChild(editBtn);
  }
  const stage = document.createElement("div");
  stage.className = "viewer-stage";
  const ext = getExt(fileName2);
  const mime = ext === "svg" ? "image/svg+xml" : `image/${ext === "jpg" ? "jpeg" : ext}`;
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const img = document.createElement("img");
  img.src = url;
  img.alt = fileName2;
  img.className = "viewer-img";
  stage.appendChild(img);
  wrap.append(bar, stage);
  container.replaceChildren(wrap);
  return () => URL.revokeObjectURL(url);
}
var versionWarning;
var init_apps = __esm({
  "apps.js"() {
    init_recent();
    init_i18n();
    init_workspace();
    init_versions();
    init_opfs();
    versionWarning = (count) => count ? "\nFrühere Versionen, die mit gelöscht werden: " + count : "";
  }
});

// extras/source.js
function linkSource(value) {
  if (typeof value !== "string" || value.length > 300) return null;
  const source = value.trim();
  if (source.startsWith("github:")) return repoName.test(source.slice(7)) ? "https://github.com/" + source.slice(7) : null;
  if (source.startsWith("npm:")) return packageName.test(source.slice(4)) ? source : null;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && hosts.has(url.host) && !url.username && !url.password && !url.search && !url.hash ? source : null;
  } catch {
    return null;
  }
}
function guideAddress(source) {
  const repo = source.match(/^https:\/\/github\.com\/([^/]+\/[^/]+?)\/?$/)?.[1];
  if (repo && repoName.test(repo)) return "https://raw.githubusercontent.com/" + repo + "/HEAD/" + GUIDE_FILE;
  const name = source.match(/^npm:(.+)$/)?.[1] || source.match(/^https:\/\/(?:www\.)?npmjs\.com\/package\/((?:@[^/]+\/)?[^/]+)\/?$/)?.[1];
  return name && packageName.test(name) ? "https://cdn.jsdelivr.net/npm/" + name + "/" + GUIDE_FILE : null;
}
function projectKeys(source) {
  const npm = (name2) => "npm:" + name2.toLowerCase();
  const pair = source.match(/^npm:((?:@[^/>@]+\/)?[^/>@]+)>((?:@[^/>@]+\/)?[^/>@]+)\//);
  if (pair) return [npm(pair[1]), npm(pair[2])];
  const url = source.match(/^https:\/\/([^/]+)\/(.+)$/);
  if (!url) return [npm(source.replace(/^npm:/, "").match(/^(?:@[^/]+\/)?[^/@]+/)?.[0] || "")];
  const [, host, path] = url;
  if (["github.com", "raw.githubusercontent.com"].includes(host)) return ["github:" + path.split("/").slice(0, 2).join("/").toLowerCase()];
  if (host === "gist.githubusercontent.com") return ["gist:" + path.split("/").slice(0, 2).join("/").toLowerCase()];
  const name = path.replace(/^(?:npm|package)\//, "").match(/^(?:@[^/]+\/)?[^/@]+/)?.[0];
  return name ? [npm(name)] : [];
}
function listedGuide(source, guides) {
  const exact = guides.find((guide2) => guide2.source === source);
  if (exact) return exact;
  const key3 = projectKeys(source)[0];
  const same2 = key3 ? guides.filter((guide2) => projectKeys(guide2.source)[0] === key3) : [];
  return same2.length === 1 ? same2[0] : null;
}
function blockedReason(files, blocked = []) {
  for (const { source, version } of files) {
    const keys = projectKeys(source);
    const wide = keys.flatMap((key3) => key3.startsWith("npm:") ? [key3] : [key3, key3.split("/")[0]]);
    const hit = blocked.find((entry) => wide.includes(String(entry?.source).toLowerCase()) && (!entry.versions || entry.versions.includes(version)));
    if (hit) return String(hit.reason || "ohne Angabe").slice(0, 200);
  }
  return null;
}
function besideGuide(guide2, address) {
  const full = (source) => typeof source === "string" && source.startsWith("./") ? new URL(source, address).href : source;
  if (!guide2 || typeof guide2 !== "object") return guide2;
  const out = { ...guide2, source: full(guide2.source) };
  if (guide2.parts && typeof guide2.parts === "object" && !Array.isArray(guide2.parts))
    out.parts = Object.fromEntries(Object.entries(guide2.parts).map(([name, source]) => [name, full(source)]));
  return out;
}
var repoName, packageName, hosts, GUIDE_FILE;
var init_source = __esm({
  "extras/source.js"() {
    repoName = /^[A-Za-z0-9_][\w.-]*\/[A-Za-z0-9_][\w.-]*$/;
    packageName = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:@[\w.-]+)?$/i;
    hosts = /* @__PURE__ */ new Set(["github.com", "raw.githubusercontent.com", "gist.githubusercontent.com", "npmjs.com", "www.npmjs.com", "cdn.jsdelivr.net", "esm.sh"]);
    GUIDE_FILE = "k-lani-desktop.json";
  }
});

// own-icons.js
function load2() {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(KEY2)) || {});
    return new Map(saved.filter(([, url]) => typeof url === "string" && /^data:image\/(?:webp|png);base64,/.test(url)));
  } catch {
    return /* @__PURE__ */ new Map();
  }
}
function setOwnIcon(key3, url) {
  const next = new Map(icons);
  if (url) next.set(key3, url);
  else if (!next.delete(key3)) return;
  localStorage.setItem(KEY2, JSON.stringify(Object.fromEntries(next)));
  icons = next;
  changed2();
}
async function scaled(file) {
  const address = URL.createObjectURL(file), img = new Image();
  try {
    img.src = address;
    await img.decode();
    const width = img.naturalWidth || SIZE, height = img.naturalHeight || SIZE, scale = SIZE / Math.max(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const pen = canvas.getContext("2d");
    pen.imageSmoothingQuality = "high";
    pen.drawImage(img, (SIZE - width * scale) / 2, (SIZE - height * scale) / 2, width * scale, height * scale);
    return canvas.toDataURL("image/webp", 0.92);
  } catch {
    throw new Error("Das Bild lässt sich nicht lesen. Nimm PNG, JPG, WebP, SVG oder ICO.");
  } finally {
    URL.revokeObjectURL(address);
  }
}
function changeIcon(key3, name, current) {
  const dialog = byId("icon-dialog"), input = byId("icon-dialog-file"), note2 = byId("icon-dialog-note"), original = byId("icon-dialog-original");
  const show = () => {
    byId("icon-dialog-image").src = current();
    original.hidden = !ownIcon(key3);
  };
  const use = async (file) => {
    note2.textContent = "";
    try {
      if (!file) throw new Error("Das ist kein Bild.");
      const url = await scaled(file);
      try {
        setOwnIcon(key3, url);
      } catch {
        throw new Error("Kein Platz mehr für eigene Symbole.");
      }
      note2.textContent = "Symbol geändert.";
      show();
    } catch (error) {
      note2.textContent = error.message;
    }
  };
  const image = (list2) => [...list2 || []].find((file) => file.type.startsWith("image/") || /\.ico$/i.test(file.name));
  byId("icon-dialog-name").textContent = name;
  note2.textContent = "";
  input.value = "";
  input.onchange = () => input.files.length && use(image(input.files));
  byId("icon-dialog-choose").onclick = () => input.click();
  original.onclick = () => {
    setOwnIcon(key3, null);
    note2.textContent = "Original wiederhergestellt.";
    show();
    byId("icon-dialog-choose").focus();
  };
  dialog.onpaste = (event) => {
    event.preventDefault();
    use(image(event.clipboardData.files));
  };
  dialog.ondragover = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  dialog.ondrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    use(image(event.dataTransfer.files));
  };
  show();
  dialog.showModal();
}
var KEY2, SIZE, byId, icons, changed2, ownIcon, withOwnIcon;
var init_own_icons = __esm({
  "own-icons.js"() {
    KEY2 = "desktop-icons";
    SIZE = 128;
    byId = (id) => document.getElementById(id);
    icons = load2();
    changed2 = () => document.dispatchEvent(new Event("desktop-icons"));
    addEventListener("storage", (event) => {
      if (event.key !== KEY2 && event.key !== null) return;
      icons = load2();
      changed2();
    });
    ownIcon = (key3) => icons.get(key3);
    withOwnIcon = (app) => ({ ...app, get iconUrl() {
      return ownIcon(app.id) || app.iconUrl;
    } });
  }
});

// extras/recipe.js
var recipe_exports = {};
__export(recipe_exports, {
  PERMISSIONS: () => PERMISSIONS,
  PLACEHOLDERS: () => PLACEHOLDERS,
  acceptsFile: () => acceptsFile,
  acceptsSelection: () => acceptsSelection,
  describePermissions: () => describePermissions,
  guideText: () => guideText,
  listPermissions: () => listPermissions,
  memberName: () => memberName,
  validateRecipe: () => validateRecipe
});
function fail(text3) {
  throw Error("Installationsanleitung: " + text3);
}
function text(value, max2, field2, required = false) {
  if ((value === void 0 || value === "") && !required) return void 0;
  if (typeof value !== "string" || !value.trim() || value.length > max2) fail(field2 + " fehlt oder ist zu lang.");
  return value.trim();
}
function memberName(value, field2) {
  if (typeof value !== "string" || !member.test(value) || forbidden.has(value)) fail(field2 + " ist kein gültiger Name.");
  return value;
}
function data(value, depth = 0) {
  if (depth > 4) fail("Argumente zu tief verschachtelt.");
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.length > 400) fail("Argument zu lang.");
    if (value.startsWith("$") && !PLACEHOLDERS.includes(value)) fail("Unbekannter Platzhalter " + value.slice(0, 20) + ".");
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 16) fail("Zu viele Argumente.");
    return value.map((v) => data(v, depth + 1));
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length > 24) fail("Zu viele Optionen.");
    const out = {};
    for (const key3 of keys) out[memberName(key3, "Option")] = data(value[key3], depth + 1);
    return out;
  }
  fail("Nur JSON-Werte sind erlaubt.");
}
function args(value) {
  if (value === void 0) return [];
  if (!Array.isArray(value)) fail("args muss eine Liste sein.");
  return data(value);
}
function validateRecipe(input) {
  const r = typeof input === "string" ? JSON.parse(input) : input;
  if (!r || typeof r !== "object" || Array.isArray(r)) fail("kein JSON-Objekt.");
  if (JSON.stringify(r).length > 16e3) fail("zu groß.");
  if (r.format !== 1) fail('nur "format": 1 wird unterstützt.');
  for (const key3 of Object.keys(r)) if (!known2.has(key3)) fail("unbekanntes Feld " + key3.slice(0, 30) + ".");
  const out = {
    format: 1,
    name: text(r.name, 72, "name", true),
    category: text(r.category, 40, "category") || "Weitere",
    icon: text(r.icon, 3, "icon") || "APP",
    description: text(r.description, 240, "description"),
    author: text(r.author, 80, "author"),
    license: text(r.license, 75, "license"),
    source: text(r.source, 600, "source", true),
    hint: text(r.hint, 400, "hint")
  };
  if (r.homepage !== void 0) {
    const url = new URL(text(r.homepage, 300, "homepage"));
    if (url.protocol !== "https:" || url.username || url.password) fail("homepage muss https sein.");
    out.homepage = url.href;
  }
  if (r.background !== void 0) {
    if (typeof r.background !== "string" || !/^#[0-9a-f]{3,8}$/i.test(r.background)) fail("background muss eine Hex-Farbe sein.");
    out.background = r.background;
  }
  if (r.start !== void 0) {
    const s = r.start;
    if (!s || typeof s !== "object" || Array.isArray(s)) fail("start muss ein Objekt sein.");
    if (s.page === true) {
      for (const key3 of Object.keys(s)) if (key3 !== "page" && key3 !== "storage") fail("start.page kennt nur storage.");
      for (const key3 of ["resize", "stop", "menu", "parts"]) if (r[key3] !== void 0) fail(key3 + " gibt es nicht bei start.page.");
      out.start = { page: true };
      if (s.storage !== void 0) {
        const entries2 = s.storage && typeof s.storage === "object" && !Array.isArray(s.storage) ? Object.entries(s.storage) : [];
        if (!entries2.length || entries2.length > 8 || entries2.some(([key3, value]) => !member.test(key3) || forbidden.has(key3) || typeof value !== "string" || value.length > 2e3))
          fail("start.storage: 1 bis 8 Texte.");
        out.start.storage = Object.fromEntries(entries2);
      }
    } else out.start = { export: memberName(s.export ?? "default", "start.export"), new: s.new === true, args: args(s.args) };
  }
  if (r.open !== void 0) {
    const o = r.open;
    if (!out.start) fail("open braucht start.");
    if (!o || typeof o !== "object") fail("open muss ein Objekt sein.");
    const accept = text(o.accept, 300, "open.accept", true);
    if (!extensions.test(accept)) fail('open.accept wie ".nes,.zip" angeben.');
    const maxBytes = o.maxBytes ?? 32 * 1024 * 1024;
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX) fail("open.maxBytes höchstens 512 MiB.");
    if (out.start.page) {
      if (o.call !== void 0 || o.args !== void 0) fail("open kennt bei start.page nur accept und maxBytes.");
      out.open = { accept, maxBytes };
    } else out.open = { accept, maxBytes, call: memberName(o.call, "open.call"), args: args(o.args ?? ["$bytes"]) };
  }
  if (r.menu !== void 0) {
    if (!out.start) fail("menu braucht start.");
    if (!Array.isArray(r.menu) || !r.menu.length || r.menu.length > 6) fail("menu: 1 bis 6 Einträge.");
    out.menu = r.menu.map((m) => {
      if (!m || typeof m !== "object" || Array.isArray(m)) fail("menu: Eintrag muss ein Objekt sein.");
      const accept = text(m.accept, 300, "menu.accept", true);
      if (accept !== "*" && !extensions.test(accept)) fail('menu.accept wie ".zip,.7z" oder "*" angeben.');
      return {
        label: text(m.label, 48, "menu.label", true),
        accept,
        multiple: m.multiple === true,
        folders: m.folders === true,
        call: memberName(m.call, "menu.call"),
        args: args(m.args ?? ["$files"])
      };
    });
  }
  for (const key3 of ["resize", "stop"]) {
    if (r[key3] !== void 0) {
      if (!out.start) fail(key3 + " braucht start.");
      out[key3] = memberName(r[key3], key3);
    }
  }
  if (r.window !== void 0) {
    const w = r.window;
    if (!out.start) fail("window braucht start.");
    if (!w || typeof w !== "object" || Array.isArray(w)) fail("window muss ein Objekt sein.");
    for (const key3 of Object.keys(w)) if (key3 !== "width" && key3 !== "height") fail("window kennt nur width und height.");
    const size = (v, min, max2) => {
      if (v === void 0) return void 0;
      if (!Number.isInteger(v) || v < min || v > max2) fail("window: Größe zwischen " + min + " und " + max2 + ".");
      return v;
    };
    out.window = { width: size(w.width, 320, 1600), height: size(w.height, 240, 1e3) };
    for (const key3 of ["width", "height"]) if (out.window[key3] === void 0) delete out.window[key3];
  }
  if (r.parts !== void 0) {
    const p = r.parts;
    if (!out.start) fail("parts braucht start.");
    if (!p || typeof p !== "object" || Array.isArray(p)) fail("parts muss ein Objekt sein.");
    const names = Object.keys(p);
    if (!names.length || names.length > 16) fail("parts: 1 bis 16 Bestandteile.");
    out.parts = {};
    for (const name of names) {
      if (!partName.test(name)) fail("Bestandteil " + name.slice(0, 32) + " ist kein gültiger Name.");
      out.parts[name] = text(p[name], 600, "parts." + name, true);
    }
  }
  if (r.permissions !== void 0) {
    const p = r.permissions;
    if (!out.start) fail("permissions braucht start.");
    if (!p || typeof p !== "object" || Array.isArray(p)) fail("permissions muss ein Objekt sein.");
    out.permissions = {};
    for (const key3 of Object.keys(p)) {
      if (!Object.hasOwn(PERMISSIONS, key3)) fail("unbekannte Freigabe " + key3.slice(0, 30) + ".");
      if (key3 === "folder") {
        if (typeof p.folder !== "string" || !folderName.test(p.folder)) fail("permissions.folder ist kein gültiger Ordnername.");
        out.permissions.folder = p.folder;
      } else if (p[key3] === true) out.permissions[key3] = true;
      else if (p[key3] !== false) fail("permissions." + key3 + " muss true oder false sein.");
    }
  }
  if (r.translations !== void 0) {
    const all = r.translations;
    if (!all || typeof all !== "object" || Array.isArray(all)) fail("translations muss ein Objekt sein.");
    out.translations = {};
    for (const [code, texts] of Object.entries(all)) {
      if (!/^[a-z]{2}$/.test(code) || !texts || typeof texts !== "object" || Array.isArray(texts)) fail('translations: je Sprache ein Objekt, zum Beispiel "en".');
      out.translations[code] = Object.fromEntries(Object.entries(texts).map(([from, to]) => [from, text(to, 400, "translations." + code, true)]));
    }
  }
  if (r.warnings !== void 0 && typeof r.warnings !== "boolean") fail("warnings muss true oder false sein.");
  for (const key3 of Object.keys(out)) if (out[key3] === void 0) delete out[key3];
  return out;
}
function guideText(recipe, language2, value) {
  const texts = recipe?.translations?.[language2];
  return texts && Object.hasOwn(texts, value) ? texts[value] : value;
}
function listPermissions(recipe) {
  const p = recipe.permissions || {};
  return Object.keys(PERMISSIONS).filter((key3) => p[key3]).map((key3) => [key3, PERMISSIONS[key3](p[key3])]);
}
function describePermissions(recipe) {
  return listPermissions(recipe).map(([, text3]) => text3);
}
function acceptsFile(recipe, name) {
  return matches(recipe.open.accept, name);
}
function acceptsSelection(entry, items) {
  return items.length > 0 && (entry.multiple || items.length === 1) && items.every((item) => item.kind === "directory" ? entry.folders : entry.accept === "*" || matches(entry.accept, item.name));
}
var PLACEHOLDERS, PERMISSIONS, partName, folderName, member, forbidden, MAX, extensions, known2, matches;
var init_recipe = __esm({
  "extras/recipe.js"() {
    PLACEHOLDERS = ["$screen", "$bytes", "$name", "$file", "$files", "$parts", "$host"];
    PERMISSIONS = {
      folder: (name) => "Lesen und Schreiben im Ordner „" + name + "“ deiner Dateien, Dateien zum Öffnen auswählen lassen",
      beside: () => "Neue Dateien und Ordner neben Dateien anlegen, die du damit öffnest (nichts wird überschrieben)",
      download: () => "Dateien zum Herunterladen anbieten (du bestätigst jeden Download)",
      assistant: () => "Den K-LANI-Link-Assistenten fragen (du übernimmst jede Antwort selbst)",
      apps: () => "Eigene Programme in „Meine Programme“ speichern und Brief- oder Tabellen-Apps mit deiner Freigabe befüllen"
    };
    partName = /^[a-z][a-z0-9-]{0,31}$/;
    folderName = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,39}$/u;
    member = /^[A-Za-z_$][\w$]{0,63}$/;
    forbidden = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype", "then"]);
    MAX = 512 * 1024 * 1024;
    extensions = /^\.[a-z0-9]{1,10}(?:,\s*\.[a-z0-9]{1,10})*$/i;
    known2 = /* @__PURE__ */ new Set([
      "format",
      "name",
      "category",
      "icon",
      "description",
      "author",
      "homepage",
      "license",
      "source",
      "start",
      "open",
      "resize",
      "stop",
      "hint",
      "background",
      "parts",
      "permissions",
      "window",
      "menu",
      "translations",
      "warnings"
    ]);
    matches = (accept, name) => accept.split(",").some((ext) => name.toLowerCase().endsWith(ext.trim().toLowerCase()));
  }
});

// extras/check.js
var check_exports = {};
__export(check_exports, {
  checkView: () => checkView,
  filesOf: () => filesOf,
  findings: () => findings,
  otherVersion: () => otherVersion
});
function node2(tag, cls = "", text3 = "") {
  const el5 = document.createElement(tag);
  el5.className = cls;
  el5.textContent = text3;
  return el5;
}
function findings(project, now = Date.now()) {
  const list2 = [], add = (state2, text3) => list2.push([state2, text3]);
  if (project.malware?.length) add("bad", "Als Schadsoftware gemeldet: " + project.malware.join(", "));
  if (project.holes?.length) add("warn", "Bekannte Sicherheitslücken in dieser Version: " + project.holes.length);
  if (project.deprecated) add("warn", "Vom Herausgeber als veraltet markiert.");
  if (project.published && now - Date.parse(project.published) < 7 * 24 * 3600 * 1e3) add("warn", "Diese Version ist keine Woche alt. Neue Schadsoftware wird oft erst nach Tagen gemeldet.");
  if (project.malware && !project.malware.length && !project.holes.length) add("good", "Keine Meldung zu dieser Version bekannt.");
  if (project.proof) add(project.bundled ? "info" : "good", "Für das npm-Paket liegt ein Herkunftsnachweis vor.");
  else if (project.published) add("info", "Für das npm-Paket liegt kein Herkunftsnachweis vor.");
  if (project.bundled) add("info", "Geladen wird ein daraus erzeugtes Bundle von esm.sh. Die Angaben gelten für das Paket, nicht für das Bundle.");
  if (project.kind !== "npm") add("info", "Für dieses Projekt gibt es keine Meldestelle wie bei npm.");
  if (project.published) add("info", "Veröffentlicht am " + day(project.published));
  if (project.stars != null) add("info", "Sterne bei GitHub: " + project.stars.toLocaleString(document.documentElement?.lang || "de"));
  if (project.score != null) add("info", "Pflege des Projekts laut OpenSSF: " + project.score.toLocaleString(document.documentElement?.lang || "de") + " von 10");
  else if (project.kind === "github" && !project.missing.length) add("info", "Keine Angaben zur Pflege des Projekts bekannt.");
  if (project.missing?.length) add("warn", "Nicht alle Dienste haben geantwortet.");
  return list2;
}
function links(project) {
  const out = [];
  if (project.kind === "npm" && project.version) {
    if (project.malware?.length || project.holes?.length) out.push(["OSV", "https://osv.dev/list?ecosystem=npm&q=" + encodeURIComponent(project.name)]);
    out.push(["deps.dev", "https://deps.dev/npm/" + encodeURIComponent(project.name) + "/" + encodeURIComponent(project.version)]);
  }
  if (project.repo) out.push(["GitHub", "https://github.com/" + project.repo]);
  return out;
}
function anchor(label, href) {
  const a = node2("a", "check-link", label + " ↗");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function otherVersion(projects, files) {
  for (const { source, version } of files) {
    const key3 = projectKeys(source).at(-1);
    const found = (projects || []).filter((project) => project.kind === "npm" && "npm:" + project.name.toLowerCase() === key3);
    if (version && found.length && !found.some((project) => project.version === version)) return found[0].name + " " + version;
  }
  return null;
}
function checkView(files) {
  const box = node2("div", "check"), button3 = node2("button", "win-btn", "Prüfen lassen"), result = node2("div");
  button3.type = "button";
  result.setAttribute("role", "status");
  const early = !files[0].hash;
  button3.onclick = async () => {
    button3.disabled = true;
    result.replaceChildren(node2("p", "check-note", "Frage öffentliche Dienste …"));
    try {
      const query = new URLSearchParams();
      for (const { source, version } of files) {
        query.append("source", source);
        query.append("version", version || "");
      }
      const answer = await persist(async () => (await fetch("/api/check?" + query, { headers: { "X-Desktop-Import": "1" }, cache: "no-store" })).text());
      let found = {};
      try {
        found = JSON.parse(answer);
      } catch {
      }
      const { projects, skipped, error } = found;
      if (!projects) throw new Error(error || "Die Prüfung ist gerade nicht möglich.");
      box.projects = projects;
      result.replaceChildren(...projects.map((project) => {
        const part = node2("section", "check-project"), title = node2("b", "", project.name + (project.version ? " " + project.version : "")), list2 = node2("ul");
        title.translate = false;
        list2.append(...findings(project).map(([state2, text3]) => node2("li", "is-" + state2, text3)));
        part.append(title, list2, ...links(project).map(([label, href]) => anchor(label, href)));
        return part;
      }));
      if (early) result.prepend(node2("p", "check-note", "Vorläufige Prüfung der neuesten Version. Geladen ist noch nichts."));
      if (skipped?.length) result.append(node2("p", "check-note", "Nicht geprüfte Bestandteile: " + skipped.join(", ")));
      const hash = files[0].hash;
      if (hash) result.append(anchor("Hauptdatei bei VirusTotal nachsehen", "https://www.virustotal.com/gui/file/" + hash));
      result.append(node2("p", "check-note", "Quellen: OSV, deps.dev und OpenSSF Scorecard. Das ist ein Hinweis, keine Garantie. Neue Schadsoftware kennt dort oft noch niemand."));
    } catch (error) {
      result.replaceChildren(node2("p", "check-note is-bad", navigator.onLine ? error.message : "Die Prüfung braucht Internet."));
    } finally {
      button3.disabled = false;
    }
  };
  box.append(button3, result);
  return box;
}
var day, filesOf;
var init_check = __esm({
  "extras/check.js"() {
    init_source();
    init_network();
    day = (date) => new Date(date).toLocaleDateString(document.documentElement.lang || "de", { dateStyle: "medium" });
    filesOf = (entry) => {
      const guide2 = entry.recipe || entry;
      const parts2 = entry.hash ? Object.values(entry.parts || {}) : Object.values(guide2.parts || {}).map((source) => ({ source }));
      return [{ source: entry.source, version: entry.version, hash: entry.hash }, ...parts2];
    };
  }
});

// extras/store.js
async function copyDir(from, to) {
  for await (const [name, entry] of from.entries()) {
    if (entry.kind === "directory") await copyDir(entry, await to.getDirectoryHandle(name, { create: true }));
    else await put(to, name, await entry.getFile());
  }
}
function migrate(root) {
  return moved ??= lockName("desktop-extras-move", async () => {
    const old = await root.getDirectoryHandle("craft-extras").catch(() => null);
    if (!old) return;
    const fresh = await root.getDirectoryHandle("desktop-extras").catch(() => null);
    if (fresh && await fresh.getFileHandle("index.json").catch(() => null)) {
      await root.removeEntry("craft-extras", { recursive: true });
      return;
    }
    if (fresh) await root.removeEntry("desktop-extras", { recursive: true });
    const next = await root.getDirectoryHandle("desktop-extras", { create: true });
    for await (const [name, entry] of old.entries()) if (name !== "index.json") {
      if (entry.kind === "directory") await copyDir(entry, await next.getDirectoryHandle(name, { create: true }));
      else await put(next, name, await entry.getFile());
    }
    const index = await old.getFileHandle("index.json").catch(() => null);
    if (index) await put(next, "index.json", await index.getFile());
    await root.removeEntry("craft-extras", { recursive: true });
  }).catch((error) => {
    moved = null;
    throw error;
  });
}
async function base() {
  const root = await navigator.storage.getDirectory();
  await migrate(root);
  return root.getDirectoryHandle("desktop-extras", { create: true });
}
async function put(dir, name, data2) {
  const file = await dir.getFileHandle(name, { create: true });
  const sink = await file.createWritable();
  try {
    await sink.write(data2);
    await sink.close();
  } catch (error) {
    await sink.abort().catch(() => {
    });
    throw error;
  }
}
async function list() {
  const root = await base();
  try {
    const json = await (await (await root.getFileHandle("index.json")).getFile()).text();
    const rows = JSON.parse(json);
    if (!Array.isArray(rows) || rows.some((r) => !r || !/^[a-f0-9-]{36}$/.test(r.folder))) throw Error("Modulliste nicht lesbar.");
    return rows;
  } catch (error) {
    if (error.name === "NotFoundError") return [];
    throw error;
  }
}
async function change2(row, old, fill) {
  return lock(async () => {
    const root = await base(), rows = await list();
    const before = rows.find((item) => item.id === (row || old).id);
    if (before?.folder !== old?.folder) throw Error("Bibliothek geändert. Bitte erneut öffnen.");
    const next = rows.filter((item) => item.id !== (row || old).id);
    if (row) {
      if (next.some((item) => item.source === row.source)) throw Error("Diese Quelle ist schon in deiner Bibliothek.");
      checkSpace(await estimateStorage(), row.bytes);
      await testSpace(row.bytes);
      row.folder = crypto.randomUUID();
      next.splice(old ? rows.indexOf(before) : 0, 0, row);
    }
    try {
      if (row) await fill(await root.getDirectoryHandle(row.folder, { create: true }));
      await put(root, "index.json", JSON.stringify(next));
    } catch (error) {
      if (row) await root.removeEntry(row.folder, { recursive: true }).catch(() => {
      });
      throw error;
    }
    if (old) await root.removeEntry(old.folder, { recursive: true });
    return next;
  });
}
function remove(row) {
  return change2(null, row);
}
function storeModule(meta, data2, old, parts2 = {}) {
  const info = {};
  let bytes = data2.byteLength;
  for (const [name, part] of Object.entries(parts2)) {
    const { source, version, hash, type, license } = part.meta;
    info[name] = { source, version, hash, type, license, bytes: part.data.byteLength };
    bytes += part.data.byteLength;
  }
  const row = { ...meta, id: old?.id || crypto.randomUUID(), bytes, main: data2.byteLength, parts: Object.keys(info).length ? info : void 0 };
  return change2(row, old, async (dir) => {
    await put(dir, "payload", data2);
    for (const [name, part] of Object.entries(parts2)) await put(dir, "part-" + name, part.data);
  });
}
async function readModule(meta) {
  if (meta.appHash || !meta.recipe) throw Error("Ältere Installation. Bitte entfernen und neu installieren.");
  const dir = await (await base()).getDirectoryHandle(meta.folder);
  const read = async (file, size, hash) => {
    const bytes2 = await (await (await dir.getFileHandle(file)).getFile()).arrayBuffer();
    if (bytes2.byteLength !== size || await sha256Hex(bytes2) !== hash) throw Error("Prüfsumme geändert. Bitte erneut installieren.");
    return bytes2;
  };
  const bytes = await read("payload", meta.main ?? meta.bytes, meta.hash);
  const parts2 = {};
  for (const [name, part] of Object.entries(meta.parts || {})) parts2[name] = { type: part.type, bytes: await read("part-" + name, part.bytes, part.hash) };
  return { bytes, parts: parts2 };
}
async function loadGuide(url) {
  const response = await loadSource(url);
  if (!response.guide) throw Error("Unter dieser Adresse liegt keine Installationsanleitung.");
  return response.guide;
}
async function loadSource(source) {
  if (!source || source.length > 600 || /[?#%\\\s]/.test(source) || /^https?:\/\/[^/]*@/i.test(source)) throw Error("Nur öffentliche Quellen ohne Parameter und Zugangsdaten verwenden.");
  const { r, data: data2 } = await persist(async () => {
    const r2 = await fetch("/api/component?source=" + encodeURIComponent(source), {
      headers: { "X-Desktop-Import": "1" },
      cache: "no-store",
      signal: AbortSignal.timeout(6e4)
    });
    return { r: r2, data: await r2.arrayBuffer() };
  });
  const json = () => JSON.parse(new TextDecoder().decode(data2));
  if (!r.ok) {
    let reason;
    try {
      reason = json().error;
    } catch {
    }
    throw Error(reason || "Quelle nicht verfügbar (HTTP " + r.status + ").");
  }
  if (r.headers.get("content-type")?.includes("application/json")) return json();
  const meta = JSON.parse(decodeURIComponent(r.headers.get("x-module-info")));
  if (!data2.byteLength || data2.byteLength > 32 * 1024 * 1024) throw Error("Leere oder zu große Datei.");
  const hash = await sha256Hex(data2);
  if (meta.digest && meta.digest !== "sha256:" + hash) throw Error("Die GitHub-Prüfsumme stimmt nicht überein.");
  if (meta.type === "wasm") {
    if (!WebAssembly.validate(data2)) throw Error("Kein gültiges WebAssembly-Modul.");
  } else {
    const start = new TextDecoder().decode(data2.slice(0, 512));
    const html = /^\s*<(?:!doctype|html)/i.test(start);
    if (meta.type === "page") {
      if (!html) throw Error("Keine HTML-Datei.");
    } else if (html || meta.type !== "data" && start.includes("\0")) throw Error(meta.type === "data" ? "Webseite statt Datendatei erhalten." : "Keine JavaScript-Datei.");
  }
  return { meta: { ...meta, source, hash }, data: data2 };
}
async function loadPart(source) {
  const loaded = await loadSource(source);
  if (loaded.guide || loaded.files) throw Error("Bestandteil " + source.slice(0, 80) + " ist keine einzelne Datei.");
  return withPolyfills(loaded);
}
async function withPolyfills(loaded) {
  if (loaded.meta?.type !== "js") return loaded;
  const text3 = new TextDecoder().decode(loaded.data);
  if (!text3.includes('"/node/')) return loaded;
  const cache = polyfills, seen = /* @__PURE__ */ new Set();
  async function inline(code, depth) {
    if (depth > 5) throw Error("Zu tief verschachtelte Polyfills.");
    for (const [, , path] of code.matchAll(nodeImport)) {
      seen.add(path);
      if (cache.has(path)) continue;
      cache.set(path, null);
      const dep = await loadSource("https://esm.sh" + path);
      let inner;
      try {
        inner = await inline(new TextDecoder().decode(dep.data), depth + 1);
      } catch (error) {
        cache.delete(path);
        throw error;
      }
      const b64 = btoa(Array.from(new TextEncoder().encode(inner), (c) => String.fromCharCode(c)).join(""));
      cache.set(path, "data:text/javascript;base64," + b64);
    }
    return code.replace(nodeImport, (_, kw, path) => {
      if (!cache.get(path)) throw Error("Zyklische Polyfills.");
      return kw + ' "' + cache.get(path) + '"';
    });
  }
  const data2 = new TextEncoder().encode(await inline(text3, 0)).buffer;
  return { meta: { ...loaded.meta, hash: await sha256Hex(data2), inlined: [...seen] }, data: data2 };
}
var moved, lockName, lock, nodeImport, polyfills;
var init_store = __esm({
  "extras/store.js"() {
    init_storage();
    init_zip();
    init_network();
    lockName = (name, fn) => navigator.locks?.request ? navigator.locks.request(name, fn) : fn();
    lock = (fn) => lockName("desktop-extras", fn);
    nodeImport = /(from|import)\s*"(\/node\/[a-z0-9_]{1,40}\.mjs)"/g;
    polyfills = /* @__PURE__ */ new Map();
  }
});

// program-logos.js
function programLogo(item) {
  if (item.recipe && !item.catalog) return;
  const guide2 = item.recipe || item;
  const logo = Object.hasOwn(logos, guide2.name) && logos[guide2.name];
  return guide2.format === 1 && logo && logo.source === guide2.source ? logo : void 0;
}
var program, logos;
var init_program_logos = __esm({
  "program-logos.js"() {
    program = (path) => `https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/${path}`;
    logos = {
      "Code Translator": { source: program("code-translator/code-translator.mjs"), file: "code-translator.png" },
      DirectorySize: { source: program("directorysize/directorysize.mjs"), file: "directorysize.svg" },
      "7-Zip": { source: program("7-zip/7-zip.mjs"), file: "7-zip.ico" },
      Tesseract: { source: program("texterkennung/texterkennung.mjs"), file: "tesseract.js.png" },
      "Nova Drive Pinball": { source: program("pinball/pinball.mjs"), file: "pinball.png" },
      Excalidraw: { source: program("excalidraw/excalidraw.mjs"), file: "excalidraw.svg" }
    };
  }
});

// extras/library.js
var library_exports = {};
__export(library_exports, {
  addForm: () => addForm,
  catalog: () => catalog,
  catalogIcon: () => catalogIcon,
  iconUrl: () => iconUrl,
  installedPrograms: () => list,
  isLegacy: () => isLegacy,
  isProgram: () => isProgram,
  keptPrograms: () => keptPrograms,
  launch: () => launch,
  localText: () => local2,
  menuFor: () => menuFor,
  programsFor: () => programsFor,
  removeInstalled: () => removeInstalled,
  symbolUrl: () => symbolUrl,
  updateInstalled: () => updateInstalled
});
function node3(tag, cls = "", text3 = "") {
  const el5 = document.createElement(tag);
  el5.className = cls;
  el5.textContent = text3;
  return el5;
}
function btn(label, fn, cls = "") {
  const el5 = node3("button", "ext-button " + cls, label);
  el5.type = "button";
  el5.onclick = fn;
  return el5;
}
function field(name, value = "", placeholder = "") {
  const el5 = node3("input", "win-input");
  el5.setAttribute("aria-label", name);
  el5.value = value;
  el5.placeholder = placeholder;
  el5.autocomplete = "off";
  el5.spellcheck = false;
  return el5;
}
function line(label, control) {
  const el5 = node3("label", "ext-field", label);
  el5.append(control);
  return el5;
}
function iconUrl(item) {
  const colors = ["#3466ba", "#0b816c", "#b04938", "#774aba", "#a36a19", "#326b82"];
  const text3 = /^[a-zA-Z0-9_>+.-]{1,3}$/.test(item.icon) ? item.icon : "APP";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="12" fill="' + (colors[item.color] || colors[0]) + '"/><text x="24" y="30" text-anchor="middle" fill="white" font-size="16" font-family="sans-serif" font-weight="bold">' + text3 + "</text></svg>");
}
function symbolUrl(item) {
  const own2 = chosenIcon(item), file = programLogo(item)?.file;
  return own2 ? own2 : file ? "/assets/program-logos/" + file : iconUrl(item);
}
function catalogIcon(item, className = "") {
  const img = node3("img", className);
  img.alt = "";
  img.draggable = false;
  const own2 = chosenIcon(item), file = programLogo(item)?.file;
  if (own2) {
    img.src = own2;
    return img;
  }
  if (!file) {
    img.src = iconUrl(item);
    return img;
  }
  img.classList.add("program-logo");
  img.addEventListener("error", () => {
    img.classList.remove("program-logo");
    img.src = iconUrl(item);
  }, { once: true });
  img.src = "/assets/program-logos/" + file;
  return img;
}
function describeStart(r) {
  if (!r.start) return "Startart · Modul: exportierte Funktionen mit JSON-Argumenten aufrufen.";
  if (r.start.page) return "Startart · Vollständiges Programm in einer HTML-Datei" + (r.open ? " · Dateien " + r.open.accept : "") + ".";
  let text3 = "Startart · Programm: " + (r.start.new ? "new " : "") + r.start.export + "(" + JSON.stringify(r.start.args).slice(1, -1) + ")";
  if (r.open) text3 += " · Dateien " + r.open.accept + " über " + r.open.call + "()";
  return text3;
}
async function catalog() {
  return catalogLoading ??= (async () => {
    const json = await loadGuide(LIST).catch((e) => {
      throw Error("Programmliste nicht erreichbar. " + (e.message || ""));
    });
    const apps = [];
    for (const entry of json.apps || []) {
      try {
        apps.push(validateRecipe(entry));
      } catch {
      }
    }
    const guides = apps.map((guide2, i) => ({ ...guide2, color: i % 6 }));
    try {
      localStorage.setItem(KEPT, JSON.stringify({ time: Date.now(), apps: guides.map(({ color: color2, ...guide2 }) => guide2), blocked: Array.isArray(json.blocked) ? json.blocked : [] }));
    } catch {
    }
    catalogFresh = true;
    return guides;
  })().finally(() => {
    catalogLoading = null;
  });
}
function keptPrograms() {
  try {
    const { time, apps } = JSON.parse(localStorage.getItem(KEPT));
    return { fresh: Date.now() - time < 10 * 6e4 && time <= Date.now(), guides: apps.map((guide2, i) => ({ ...validateRecipe(guide2), color: i % 6 })) };
  } catch {
    return { fresh: false, guides: [] };
  }
}
function refuseBlocked(files) {
  let blocked = [];
  try {
    blocked = JSON.parse(localStorage.getItem(KEPT))?.blocked || [];
  } catch {
  }
  const reason = blockedReason(files, blocked);
  if (reason !== null) throw Error("Dieses Programm ist gesperrt. Grund: " + reason);
}
async function ensureBlocked(files, wait3) {
  refuseBlocked(files);
  if (!catalogFresh && (typeof navigator === "undefined" || navigator.onLine !== false)) {
    const loading = catalog().catch(() => {
    });
    let timer2;
    await (wait3 ? Promise.race([loading, new Promise((done) => {
      timer2 = setTimeout(done, wait3);
    })]) : loading);
    clearTimeout(timer2);
    refuseBlocked(files);
  }
}
async function acquire(guide2, step, loaded) {
  await ensureBlocked(filesOf(guide2));
  const { meta, data: data2 } = await withPolyfills(loaded || await loadSource(guide2.source));
  if (guide2.start && meta.type !== (guide2.start.page ? "page" : "js")) throw Error("Die Quelle passt nicht zur Startart der Anleitung.");
  const parts2 = {};
  let total = data2.byteLength;
  for (const [part, source] of Object.entries(guide2.parts || {})) {
    step("Lade Bestandteil " + part + " …");
    parts2[part] = await loadPart(source);
    total += parts2[part].data.byteLength;
    if (total > MAX_TOTAL) throw Error("Das Programm ist zusammen größer als 192 MiB.");
  }
  refuseBlocked([meta, ...Object.values(parts2).map((p) => p.meta)]);
  return { meta, data: data2, parts: parts2, total };
}
function unchanged(old, guide2, { meta, parts: parts2 }) {
  return old.hash === meta.hash && sameGuide(old.recipe, guide2) && Object.keys(parts2).length === Object.keys(old.parts || {}).length && Object.entries(parts2).every(([k, p]) => old.parts[k]?.hash === p.meta.hash);
}
async function updateInstalled(row, ctx, step = () => {
}, guides = null) {
  step("Update wird geprüft …");
  await ensureBlocked(filesOf(row));
  let guide2 = row.recipe;
  if (row.guideUrl) guide2 = validateRecipe(besideGuide(await loadGuide(row.guideUrl), row.guideUrl));
  else if (row.catalog) {
    const { color: color2, ...listed } = (guides || await catalog()).find((g) => g.name === row.recipe.name) || guide2;
    guide2 = listed;
  }
  const got = await acquire(guide2, step);
  if (unchanged(row, guide2, got)) return false;
  const before = new Set(describePermissions(row.recipe)), refused = row.denied || [];
  const added = listPermissions(guide2).filter(([key3, text3]) => !before.has(text3) && !refused.includes(key3));
  const parts2 = Object.entries(got.parts).filter(([k, p]) => row.parts?.[k]?.hash !== p.meta.hash).map(([k, p]) => "• " + k + " · " + (row.parts?.[k] ? row.parts[k].version + " → " : "") + p.meta.version);
  const label = local2(guide2, row.name);
  const answer = await ctx.confirm(
    t(label + " aktualisieren?"),
    lines([
      row.version + " → " + got.meta.version + " · " + formatSize(got.total),
      guide2.source !== row.recipe.source && t("Neue Quelle") + ": " + guide2.source,
      ...parts2.length ? ["", t("Neue Bestandteile"), ...parts2] : [],
      "",
      t("Ein offenes Fenster des Programms wird geschlossen. Eigene Dateien bleiben erhalten.")
    ]),
    { ok: "Jetzt aktualisieren", translated: true, choices: added, choicesTitle: "Neue Freigaben" }
  );
  if (!answer) return null;
  if (!await closeProgram(row.id)) return null;
  const denied = [...refused, ...answer.unchecked || []];
  await storeModule({ ...got.meta, recipe: guide2, denied: denied.length ? denied : void 0, guideUrl: row.guideUrl, catalog: row.catalog, custom: row.custom, category: guide2.category, color: row.color, name: row.name, icon: row.icon }, got.data, row, got.parts);
  changed3();
  return true;
}
async function removeInstalled(row, ctx) {
  const label = local2(row.recipe, row.name);
  if (!await ctx.confirm("Programm entfernen?", label + " aus dem Browserspeicher entfernen? Eigene Dateien bleiben erhalten.", { ok: "Entfernen" })) return false;
  if (!await closeProgram(row.id)) return false;
  await remove(row);
  setOwnIcon("program:" + row.id, null);
  changed3();
  return true;
}
function useStyles() {
  if (document.getElementById("extras-style")) return;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/extras/library.css";
  css.id = "extras-style";
  document.head.append(css);
}
function addForm(host, ctx, { sample, done, leave }) {
  useStyles();
  let busy = false;
  const entry = node3("form", "ext-form"), review = node3("div"), notice2 = node3("p", "ext-status");
  notice2.setAttribute("role", "status");
  notice2.hidden = true;
  function status(text3 = "", error = false, show = error) {
    notice2.textContent = text3;
    notice2.hidden = !text3;
    notice2.classList.toggle("error", error);
    if (show) notice2.scrollIntoView({ block: "nearest" });
  }
  function job(fn) {
    return async () => {
      if (busy) return;
      busy = true;
      host.setAttribute("aria-busy", "true");
      try {
        await fn();
      } catch (e) {
        status(e.message || "Aktion fehlgeschlagen.", true);
      } finally {
        busy = false;
        host.removeAttribute("aria-busy");
      }
    };
  }
  let tell = null;
  const settle = (row) => {
    const answer = tell;
    tell = null;
    answer?.(row);
  };
  const back = () => {
    review.replaceChildren();
    entry.hidden = false;
    status();
    settle(null);
  };
  const draft = node3("textarea", "win-input");
  draft.rows = 6;
  draft.required = true;
  draft.maxLength = 16e3;
  draft.spellcheck = false;
  draft.setAttribute("aria-label", "Adresse oder Installationsanleitung");
  draft.placeholder = "https://…/anleitung.json, npm-Paketname, GitHub-Link oder die Anleitung als JSON";
  const submit = btn("Quelle laden", null, "primary");
  submit.type = "submit";
  entry.append(
    node3("p", "ext-intro", "Füge eine Installationsanleitung (JSON) ein oder verlinke sie, zum Beispiel als GitHub- oder Gist-Raw-Link. Alternativ eine direkte Quelle: npm-Paket, GitHub-Repository oder .js-, .mjs- und .wasm-Datei. Keine Tokens oder privaten URLs eingeben."),
    line("Adresse oder Anleitung", draft),
    submit
  );
  const examples = node3("div", "ext-examples");
  examples.append(node3("strong", "", "Beispiel"), btn("Beispielanleitung einsetzen", () => {
    const guide2 = sample();
    if (!guide2) return status("Programmliste wird geladen …");
    const { color: color2, ...clean } = guide2;
    draft.value = JSON.stringify(clean, null, 2);
    draft.focus();
  }));
  entry.append(examples, node3("p", "ext-muted", "Format 1: name, category, source und optional start, open, resize, stop, hint. Die Anleitung ist reine Beschreibung ohne Code. Der Abruf läuft über Cloudflare, höchstens 32 MiB je Datei."));
  entry.onsubmit = (e) => {
    e.preventDefault();
    job(() => fromInput(draft.value.trim()))();
  };
  host.append(entry, review, notice2);
  async function fromInput(value) {
    if (value.startsWith("{")) return inspect(validateRecipe(value), {});
    await ensureBlocked([{ source: value }]);
    if (/^https:\/\/\S+\.json$/i.test(value)) {
      status("Lade Installationsanleitung …");
      return inspect(validateRecipe(besideGuide(await loadGuide(value), value)), { guideUrl: value });
    }
    const own2 = guideAddress(value);
    if (own2) {
      status("Suche die Installationsanleitung …");
      const guide2 = await loadGuide(own2).catch(() => null);
      if (guide2) return inspect(validateRecipe(besideGuide(guide2, own2)), { guideUrl: own2 });
    }
    return inspect(validateRecipe({ format: 1, name: value.split(/[/:]/).filter(Boolean).pop().slice(0, 72), source: value }), { custom: true });
  }
  async function inspect(guide2, { guideUrl, custom }) {
    await ensureBlocked(filesOf(guide2));
    status("Lade die Quelle …");
    const response = await loadSource(guide2.source);
    status();
    if (response.guide) return inspect(validateRecipe(besideGuide(response.guide, guide2.source)), { guideUrl: guide2.source });
    if (response.files) {
      review.replaceChildren(node3("strong", "ext-label", "Datei auswählen"), node3("p", "ext-intro", "Einzelne Datei aus dem aktuellen Standardbranch. Dateien mit lokalen Abhängigkeiten benötigen ein Bundle."));
      for (const file of response.files) review.append(btn(file.path + " · " + formatSize(file.size), job(() => inspect({ ...guide2, source: file.source }, { guideUrl, custom })), "ext-file"));
      entry.hidden = true;
      return;
    }
    const got = await acquire(guide2, status, response);
    status();
    present(guide2, { guideUrl, custom, got });
  }
  function present(guide2, { guideUrl, custom, listed, linked, got }) {
    const { meta, parts: parts2 = {} } = got || {};
    const form = node3("form", "ext-form");
    if (linked) form.append(node3("p", "ext-warn", "Du hast einen Installationslink geöffnet. Erst „Installieren“ lädt das Programm. Prüfe die Quelle und die Freigaben."));
    const name = field("Name", guide2.name);
    name.maxLength = 72;
    name.required = true;
    const icon2 = field("Symbol", guide2.icon);
    icon2.maxLength = 3;
    icon2.required = true;
    let color2 = listed ? guide2.color || 0 : 0;
    const facts = node3("p", "ext-intro", [guide2.author && "Laut Anleitung von " + local2(guide2, guide2.author), guide2.source, meta?.version, got && formatSize(got.total), meta?.license || guide2.license || "Lizenz bei der Quelle prüfen"].filter(Boolean).join(" · "));
    const shortFacts = [guide2.author && "Laut Anleitung von " + local2(guide2, guide2.author), meta?.license || guide2.license || "Lizenz bei der Quelle prüfen"].filter(Boolean).join(" · ");
    if (listed) {
      const title = node3("div", "ext-title"), text3 = node3("div");
      const heading = node3("h2", "", local2(guide2, guide2.name) + " installieren?");
      heading.tabIndex = -1;
      text3.append(heading, node3("p", "", local2(guide2, guide2.description)));
      if (shortFacts) text3.append(node3("div", "ext-meta", shortFacts));
      title.append(catalogIcon(guide2, "ext-title-icon"), text3);
      form.append(title);
    } else {
      const colors = node3("div", "ext-filters");
      for (let i = 0; i < 6; i++) {
        const b = btn("", null, "ext-color-" + i + " ext-pick");
        b.title = "Farbe " + (i + 1);
        b.setAttribute("aria-label", b.title);
        b.classList.toggle("chosen", color2 === i);
        b.onclick = () => {
          color2 = i;
          for (const choice of colors.children) choice.classList.toggle("chosen", choice === b);
        };
        colors.append(b);
      }
      const row = node3("div", "ext-actions");
      row.append(line("Name", name), line("Symbol", icon2));
      form.append(facts, row, colors);
    }
    let mode3 = null;
    if (custom && meta?.type === "js") {
      mode3 = node3("select", "win-input");
      mode3.add(new Option("Modul · Funktionen mit JSON aufrufen", "module"));
      mode3.add(new Option("Web-App · mount(element) aufrufen", "ui"));
      mode3.value = guide2.start ? "ui" : "module";
      form.append(line("Startart", mode3));
    }
    const rights = listPermissions(guide2), choices = /* @__PURE__ */ new Map();
    const permissionList = node3("div", "ext-rights");
    for (const [key3, text3] of rights) {
      const label = node3("label"), box = node3("input");
      box.type = "checkbox";
      box.checked = true;
      box.onchange = () => exposure?.();
      label.append(box, node3("span", "", text3));
      choices.set(key3, box);
      permissionList.append(label);
    }
    const allowed = (key3) => !!guide2.permissions?.[key3] && choices.get(key3).checked;
    if (rights.length) {
      form.append(
        node3("strong", "ext-label", "Das möchte dieses Programm"),
        permissionList,
        node3("p", "ext-muted ext-rights-note", "Was du abwählst, bekommt es nicht. Teile des Programms funktionieren dann vielleicht nicht.")
      );
    } else {
      const none = node3("p", "ext-muted ext-rights-none");
      none.append(node3("strong", "", "Freigaben"), " · ", node3("span", "", "Keine. Das Programm sieht nur, was du ihm selbst übergibst."));
      form.append(none);
    }
    const actions = node3("div", "ext-actions ext-actions-primary");
    const submit2 = btn(guide2.start ? "Installieren und öffnen" : "Installieren", null, "primary");
    submit2.type = "submit";
    if (!listed) {
      const consent = node3("label", "ext-consent"), sure = node3("input");
      sure.type = "checkbox";
      sure.required = true;
      submit2.disabled = true;
      sure.onchange = () => {
        submit2.disabled = !sure.checked;
      };
      consent.append(sure, node3("span", "", "Ich kenne die Quelle, vertraue ihr und installiere das Programm auf eigene Verantwortung."));
      form.append(
        node3("strong", "ext-label", "Bist du sicher?"),
        node3("p", "ext-muted", "Diese Quelle hast du selbst eingegeben. Das Programm wird nicht über die Programmliste des Desktops angeboten."),
        consent
      );
    }
    actions.append(submit2, btn("Abbrechen", () => {
      back();
      if (listed) leave?.();
    }));
    if (listed) actions.append(node3("span", "ext-hint", "Getrennt vom Desktop, ohne Netzwerk."));
    const outdated = node3("p", "ext-warn");
    outdated.hidden = true;
    browserState().then((browser) => {
      if (browser?.state !== "old") return;
      outdated.textContent = "Dein Browser ist veraltet. Aktualisiere ihn, bevor du fremde Programme ausprobierst. Der Schutz um die Programme ist nur so gut wie der Browser.";
      outdated.hidden = false;
    });
    const details = node3("details", "ext-more ext-details");
    details.append(node3("summary", "", "Details, Quelle & Prüfung"));
    const detailsBody = node3("div", "ext-details-body");
    if (listed) detailsBody.append(facts);
    if (guideUrl) detailsBody.append(node3("div", "ext-hash", "Anleitung · " + guideUrl));
    if (got) detailsBody.append(node3("div", "ext-hash", "SHA-256 · " + meta.hash));
    if (Object.keys(parts2).length) {
      const listing = node3("ul", "ext-parts");
      for (const [part, p] of Object.entries(parts2)) {
        listing.append(node3("li", "", part + " · " + p.meta.name + " " + p.meta.version + " · " + formatSize(p.data.byteLength) + (p.meta.license ? " · " + p.meta.license : "")));
      }
      detailsBody.append(node3("strong", "ext-label", "Bestandteile, direkt von ihren Quellen"), listing);
    } else if (!got && guide2.parts) {
      const listing = node3("ul", "ext-parts");
      for (const [part, source] of Object.entries(guide2.parts)) listing.append(node3("li", "", part + " · " + source));
      detailsBody.append(node3("strong", "ext-label", "Bestandteile, direkt von ihren Quellen"), listing);
    }
    const reachable = node3("div", "ext-exposed");
    detailsBody.append(node3("strong", "ext-label", "Das ist auf deinem Gerät gerade freigegeben"), reachable);
    const exposure = ctx.access?.(reachable, (kind) => {
      if (kind === "folder" && allowed("folder")) return t("Dieses Programm käme darin an den Unterordner „" + guide2.permissions.folder + "“.");
      if (kind === "folder" && allowed("beside")) return t("Dieses Programm käme darin nur neben Dateien, die du damit öffnest.");
      if (kind === "link" && allowed("assistant")) return t("Dieses Programm könnte darüber Fragen stellen, du übernimmst jede Antwort selbst.");
      return t("Dieses Programm kommt nicht daran.");
    });
    if (!mode3) detailsBody.append(node3("p", "ext-muted", describeStart(guide2)));
    const loadedFiles = (x) => [x.meta, ...Object.values(x.parts).map((p) => p.meta)];
    let check = checkView(got ? loadedFiles(got) : filesOf(guide2));
    detailsBody.append(
      node3("strong", "ext-label", "Unsicher?"),
      check,
      node3("p", "ext-warn", "Programm und Anleitung stammen von Dritten. K-LANI prüft keine Inhalte. Die Prüfsumme kennzeichnet nur den Download. Das Programm läuft getrennt vom Desktop ohne Netzwerk und ohne Anmeldung, mit Zugriff nur auf die oben genannten Freigaben.")
    );
    details.append(detailsBody);
    form.append(actions, outdated, details);
    form.onsubmit = (e) => {
      e.preventDefault();
      job(async () => {
        if (!name.value.trim() || !icon2.value.trim()) throw Error("Bitte Name und Symbol angeben.");
        let recipe = guide2;
        if (mode3) recipe = validateRecipe({ ...guide2, start: mode3.value === "ui" ? { export: "mount", args: ["$screen"] } : void 0 });
        const { color: _, ...clean } = recipe;
        if (!got) {
          status("Wird geladen …");
          const loaded = await acquire(guide2, status);
          if (!form.isConnected) return;
          const other = otherVersion(check.projects, loadedFiles(loaded));
          got = loaded;
          if (other) {
            const fresh = checkView(loadedFiles(got));
            check.replaceWith(fresh);
            check = fresh;
            details.open = true;
            throw Error("Geprüft wurde eine andere Version als die geladene: " + other + ". Lass noch einmal prüfen oder installiere sie so.");
          }
        }
        status("Speichere im Browser …");
        const denied = [...choices].filter(([, box]) => !box.checked).map(([key3]) => key3);
        const record = { ...got.meta, recipe: clean, denied: denied.length ? denied : void 0, guideUrl, catalog: !!listed, custom: !!custom, category: clean.category, color: color2, name: name.value.trim(), icon: icon2.value.trim() };
        await storeModule(record, got.data, null, got.parts);
        changed3();
        const answer = tell;
        tell = null;
        if (!listed) draft.value = "";
        back();
        const row = (await list()).find((item) => item.source === record.source && item.name === record.name && item.hash === record.hash);
        await done(local2(recipe, record.name), row);
        answer?.(row);
      })();
    };
    review.replaceChildren(form);
    entry.hidden = true;
    if (listed) {
      form.querySelector("h2").focus({ preventScroll: true });
      form.scrollIntoView({ block: "start" });
    }
  }
  async function presentListed(guide2, linked) {
    await ensureBlocked(filesOf(guide2));
    if ((await list()).some((row) => row.source === guide2.source && row.recipe?.name === guide2.name)) {
      status("„" + local2(guide2, guide2.name) + "“ ist schon installiert.", false, true);
      return false;
    }
    status();
    present(guide2, { listed: true, linked });
    return true;
  }
  return {
    focus: () => {
      if (!entry.hidden) draft.focus();
    },
    // From an installation link: only programs of the list, shown for review. Nothing is
    // loaded from any other address, and nothing is installed by the link.
    open(source) {
      if (busy) return;
      back();
      return job(async () => {
        status("Programmliste wird geladen …");
        const guide2 = listedGuide(source, await catalog());
        if (!guide2) throw Error("Dieser Link führt zu einem Programm, das nicht in der Programmliste steht. Links öffnen nur Programme aus der Liste. Es wurde nichts geladen.");
        await presentListed(guide2, true);
      })();
    },
    // From the list itself: the same review. Resolves with the installed row or null.
    review(guide2) {
      if (busy) return Promise.resolve(null);
      back();
      return new Promise((resolve) => {
        tell = resolve;
        job(async () => {
          let shown = false;
          try {
            shown = await presentListed(guide2, false);
          } finally {
            if (!shown) settle(null);
          }
        })();
      });
    }
  };
}
async function launch(item, ctx, file = null, chosen = null) {
  const files = filesOf(item);
  refuseBlocked(files);
  useStyles();
  const recipe = item.recipe, program2 = !!recipe.start && (item.type === "js" || item.type === "page");
  const win = ctx.createWindow({ title: local2(recipe, item.name) + " · Extern", iconUrl: symbolUrl(item), width: recipe.window?.width || 760, height: recipe.window?.height || (program2 ? 620 : 525), singletonKey: "program:" + item.id });
  if (win.initialized) {
    if (file) win.openFile?.(file);
    if (chosen) win.openMenu?.(chosen);
    return win;
  }
  win.initialized = true;
  running.set(item.id, win);
  const forget2 = () => {
    if (running.get(item.id) === win) running.delete(item.id);
  };
  win.cleanup = forget2;
  const early = [];
  win.openFile = (f) => early.push(() => win.openFile(f));
  win.openMenu = (c) => early.push(() => win.openMenu(c));
  const loading = node3("div", "ext-info", "Lade Programm …");
  loading.setAttribute("role", "status");
  win.content.append(loading);
  let data2, parts2;
  try {
    await ensureBlocked(files, 5e3);
    ({ bytes: data2, parts: parts2 } = await readModule(item));
    refuseBlocked(files);
  } catch (error) {
    await win.requestClose();
    throw error;
  }
  if (!win.el.isConnected) return win;
  loading.remove();
  const label = () => local2(recipe, item.name), about = () => label() + " · " + item.version + " · Extern · Getrennt vom Desktop, ohne Netzwerk";
  const shell = node3("div", "ext-runtime"), info = node3("div", "ext-info", about());
  const stage = node3("div", "ext-stage"), bar = node3("div", "ext-actions"), log = node3("pre", "ext-output", "Lade Programm …");
  shell.append(info, bar, log, stage);
  win.content.append(shell);
  const frame = node3("iframe", "ext-frame");
  frame.title = label();
  frame.sandbox = "allow-scripts";
  frame.allow = "microphone 'none'; camera 'none'; display-capture 'none'; geolocation 'none'; gamepad *";
  const fn = node3("select", "win-input"), args2 = field("JSON-Argumente", "[]");
  fn.setAttribute("aria-label", "Funktion");
  fn.translate = false;
  args2.maxLength = 24e3;
  let timer2, started = false, mounted = false, refused = false;
  const pending2 = [];
  const opened = /* @__PURE__ */ new Map();
  const granted = Object.fromEntries(Object.entries(recipe.permissions || {}).filter(([key3]) => !item.denied?.includes(key3)));
  const run = btn("Ausführen", () => {
    try {
      const input = JSON.parse(args2.value);
      if (!Array.isArray(input)) throw Error();
      log.textContent = "";
      run.disabled = true;
      frame.contentWindow.postMessage({ fn: fn.value, args: input }, "*");
      watch();
    } catch {
      log.textContent = "Argumente als JSON-Liste angeben, z. B. [2, 3].";
    }
  }, "primary");
  run.disabled = true;
  function remember3(f) {
    if (typeof f.saveCallback !== "function" && !f.beside) return null;
    const id = crypto.randomUUID();
    opened.set(id, { name: f.name, save: f.saveCallback, beside: f.beside });
    return id;
  }
  function deliver(f) {
    if (!mounted) {
      pending2.push(() => deliver(f));
      return;
    }
    const id = remember3(f);
    const bytes = f.bytes instanceof ArrayBuffer ? f.bytes.slice(0) : new Uint8Array(f.bytes).slice().buffer;
    frame.contentWindow.postMessage({ file: { name: f.name, bytes, id, run: f.run === true } }, "*", [bytes]);
  }
  win.openFile = (f) => {
    if (!recipe.open) {
      info.textContent = "Dieses Programm öffnet keine Dateien.";
      return;
    }
    if (!acceptsFile(recipe, f.name)) {
      info.textContent = "Dateityp wird nicht unterstützt (" + recipe.open.accept + ").";
      return;
    }
    deliver(f);
  };
  win.openMenu = (c) => {
    if (!mounted) {
      pending2.push(() => win.openMenu(c));
      return;
    }
    const files2 = c.files.map((f) => ({ name: f.name, path: f.path || f.name, bytes: new Uint8Array(f.bytes).slice().buffer, id: remember3({ name: f.name, beside: f.beside }) }));
    frame.contentWindow.postMessage({ menu: c.menu, files: files2 }, "*", files2.map((f) => f.bytes));
  };
  let answered = null;
  if (recipe.start?.page) win.flush = async () => {
    if (!mounted || !frame.isConnected) return;
    const open = await new Promise((resolve) => {
      answered = resolve;
      setTimeout(() => resolve(win.dirty), 1500);
      frame.contentWindow.postMessage({ closing: true }, "*");
    });
    answered = null;
    win.setDirty(open);
  };
  const batches = /* @__PURE__ */ new Map();
  let openFile2;
  if (!program2) bar.append(line("Funktion", fn), line("Argumente · JSON", args2), run);
  else if (recipe.open && !granted.folder) {
    const picker = node3("input");
    picker.type = "file";
    picker.accept = recipe.open.accept;
    picker.hidden = true;
    openFile2 = btn("Datei öffnen …", () => picker.click(), "primary");
    openFile2.disabled = true;
    picker.onchange = async () => {
      const picked = picker.files[0];
      picker.value = "";
      if (!picked || !mounted) return;
      if (picked.size > recipe.open.maxBytes) {
        info.textContent = "Datei größer als " + formatSize(recipe.open.maxBytes) + ".";
        return;
      }
      win.openFile({ name: picked.name, bytes: await picked.arrayBuffer() });
    };
    bar.append(openFile2, picker);
  }
  bar.hidden = !bar.children.length;
  async function answer(method, input) {
    const a = Array.isArray(input) ? input : [];
    const need = (key3) => {
      if (!granted[key3]) throw Error("Diese Freigabe hat das Programm nicht.");
    };
    const host = ctx.host;
    switch (method) {
      case "dirty":
        win.setDirty?.(a[0] === true);
        return true;
      // Titles always name the program, so it cannot imitate desktop dialogs.
      case "confirm":
        return !!await ctx.confirm(label() + " · " + (shortText(a[0], 100) || "Frage"), shortText(a[1], 800));
      case "saveFile": {
        const target = opened.get(a[0]);
        if (!target?.save) throw Error("Diese Datei wurde nicht über den Desktop geöffnet.");
        if (!granted.folder && !await ctx.confirm("Datei überschreiben?", label() + " möchte „" + target.name + "“ speichern und die bisherige Fassung ersetzen.", { ok: "Überschreiben" })) return false;
        await target.save(target.name, asBytes(a[1]));
        return true;
      }
      case "new.begin": {
        let place;
        if (a[0] === null) {
          need("folder");
          place = await host.folder(granted.folder).place();
        } else {
          need("beside");
          place = opened.get(a[0])?.beside;
        }
        if (!place) throw Error("Neben dieser Datei kann nichts angelegt werden.");
        const id = crypto.randomUUID();
        batches.set(id, { place, names: /* @__PURE__ */ new Map() });
        return id;
      }
      case "new.write": {
        const batch = batches.get(a[0]);
        if (!batch) throw Error("Unbekannter Vorgang.");
        if (!validPath(a[1])) throw Error("Ungültiger Dateiname: " + shortText(a[1], 80));
        const bytes = asBytes(a[2]), [top, ...rest] = a[1].split("/");
        if (!batch.names.has(top)) batch.names.set(top, batch.place.free(top));
        const path = [await batch.names.get(top), ...rest];
        await batch.place.write(path, bytes);
        return path.join("/");
      }
      case "files.list":
        need("folder");
        return host.folder(granted.folder).list();
      case "files.read":
        need("folder");
        if (!validName(a[0])) throw Error("Ungültiger Dateiname.");
        return host.folder(granted.folder).read(a[0]);
      case "files.write":
        need("folder");
        if (!validName(a[0])) throw Error("Ungültiger Dateiname.");
        await host.folder(granted.folder).write(a[0], asBytes(a[1]), a[2]?.replace === true);
        return true;
      case "files.pick": {
        need("folder");
        const picked = await host.pick(item.name);
        if (!picked) return null;
        return { name: picked.name, bytes: new Uint8Array(picked.bytes), id: remember3(picked) };
      }
      case "download": {
        need("download");
        if (!validName(a[0])) throw Error("Ungültiger Dateiname.");
        const bytes = asBytes(a[1]);
        if (!await ctx.confirm("Datei herunterladen?", label() + " möchte „" + a[0] + "“ (" + formatSize(bytes.byteLength) + ") herunterladen.", { ok: "Herunterladen" })) return false;
        const type = typeof a[2] === "string" && /^[a-z]+\/[a-z0-9.+-]+$/i.test(a[2]) ? a[2] : "application/octet-stream";
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([bytes], { type }));
        link.download = a[0];
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 3e4);
        return true;
      }
      case "assistant": {
        need("assistant");
        const c = a[0] && typeof a[0] === "object" ? a[0] : {};
        return host.assistant({
          name: shortText(c.name, 110) || item.name,
          language: shortText(c.language, 40) || "TypeScript",
          text: shortText(c.text, 6e4),
          selection: c.selection === true,
          program: c.program === true,
          apps: !!granted.apps
        }, win);
      }
      case "apps.perform":
        need("apps");
        if (!Array.isArray(a[1])) throw Error("Aktionen fehlen.");
        return host.apps.perform(shortText(a[0], 110), a[1].slice(0, 12));
      case "apps.save":
        need("apps");
        return host.apps.save(shortText(a[0], 72), shortText(a[1], 2e5));
      default:
        throw Error("Unbekannte Anfrage.");
    }
  }
  function watch() {
    clearTimeout(timer2);
    timer2 = setTimeout(() => {
      log.hidden = false;
      log.textContent = "Zeitlimit erreicht. Bitte neu öffnen.";
      frame.remove();
    }, program2 ? 45e3 : 14e3);
  }
  async function message(e) {
    if (e.source !== frame.contentWindow || e.origin !== "null" || !frame.isConnected) return;
    const msg = e.data;
    if (msg?.ready && !started) {
      started = true;
      const transfer = [data2, ...Object.values(parts2).map((p) => p.bytes)];
      const i18n = await fetch("/i18n.js").then((r) => r.ok ? r.text() : "").catch(() => "");
      frame.contentWindow.postMessage({ type: item.type, bytes: data2, recipe: recipe.hint ? { ...recipe, hint: local2(recipe, recipe.hint) } : recipe, parts: parts2, i18n, language: getLanguage() }, "*", transfer);
      return;
    }
    if (msg?.host && program2 && mounted !== null) {
      const { id, method, args: input } = msg.host;
      if (!Number.isSafeInteger(id) || typeof method !== "string") return;
      answer(method, input).then(
        (result) => frame.contentWindow?.postMessage({ hostReply: { id, result } }, "*"),
        (error) => frame.contentWindow?.postMessage({ hostReply: { id, error: shortText(error?.message || "Abgelehnt.", 300) } }, "*")
      );
      return;
    }
    if (msg?.mounted && program2) {
      clearTimeout(timer2);
      mounted = true;
      log.hidden = true;
      if (openFile2) openFile2.disabled = false;
      for (const next of pending2.splice(0)) next();
      if (!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) frame.focus();
      return;
    }
    if (typeof msg?.handed === "string" && program2) {
      info.textContent = label() + " · Übergeben: " + msg.handed.slice(0, 120);
      if (recipe.start.page && recipe.hint) info.append(" · ", node3("span", "", local2(recipe, recipe.hint)));
      frame.focus();
      return;
    }
    if (typeof msg?.unsavedChanges === "boolean" && program2) {
      answered?.(msg.unsavedChanges);
      return;
    }
    if (msg?.unsaved === true && program2) {
      info.textContent = label() + " · Nicht gespeichert";
      return;
    }
    if (msg?.stored === true && program2) {
      info.textContent = label() + " · Gespeichert";
      return;
    }
    if (typeof msg?.opened === "string" && program2) {
      info.textContent = label() + " · " + msg.opened.slice(0, 120) + " · Extern";
      frame.focus();
      return;
    }
    if (typeof msg?.error === "string" && mounted) {
      info.textContent = "Fehler · " + msg.error.slice(0, 300);
      return;
    }
    if (Array.isArray(msg?.names) && !program2) {
      clearTimeout(timer2);
      const names = msg.names.filter((n) => typeof n === "string" && n.length <= 120).slice(0, 400);
      for (const name of names) fn.add(new Option(name, name));
      if (names.includes("main")) fn.value = "main";
      else if (names.includes("default")) fn.value = "default";
      run.disabled = !names.length;
      log.textContent = names.length ? names.length + " Funktionen verfügbar. Funktion auswählen und Argumente als JSON-Liste übergeben." : "Keine direkt aufrufbaren Funktionen exportiert.";
    }
    if (typeof msg?.log === "string" && log.textContent.length < 28e3) log.textContent += msg.log.slice(0, 2e3) + "\n";
    if (typeof msg?.result === "string") {
      clearTimeout(timer2);
      run.disabled = false;
      log.textContent += msg.result.slice(0, 25e3);
    }
    if (typeof msg?.error === "string") {
      clearTimeout(timer2);
      log.hidden = false;
      log.textContent = "Fehler · " + msg.error.slice(0, 500) + "\nDie Installationsanleitung passt eventuell nicht zur Quelle.";
      run.disabled = !fn.options.length;
    }
  }
  window.addEventListener("message", message);
  const switched = () => {
    win.setTitle(label() + " · Extern");
    info.textContent = about();
    if (mounted) frame.contentWindow?.postMessage({ language: getLanguage() }, "*");
  };
  document.addEventListener("desktop-language", switched);
  win.cleanup = () => {
    forget2();
    clearTimeout(timer2);
    window.removeEventListener("message", message);
    document.removeEventListener("desktop-language", switched);
    opened.clear();
    batches.clear();
  };
  stage.hidden = !program2;
  watch();
  if (!catalogFresh) catalogLoading?.then(() => {
    try {
      refuseBlocked(files);
    } catch (error) {
      refused = true;
      clearTimeout(timer2);
      frame.remove();
      win.setDirty?.(false);
      bar.hidden = true;
      log.hidden = false;
      log.textContent = error.message;
    }
  }, () => {
  });
  let reloads = 0;
  frame.addEventListener("load", () => setTimeout(() => {
    if (!started && frame.isConnected && reloads++ < 3) frame.src = frame.src;
  }, 2500));
  runnerAddress().then((address) => {
    if (win.el.isConnected && !refused) {
      frame.src = address;
      stage.append(frame);
    }
  });
  if (file) win.openFile(file);
  if (chosen) win.openMenu(chosen);
  for (const next of early) next();
  return win;
}
function runnerAddress() {
  runner ||= (async () => {
    const page = await fetch("/extras/runner.html");
    if (!page.ok) throw Error();
    return "/extras/runner.html?v=" + (await sha256Hex(await page.arrayBuffer())).slice(0, 16);
  })().catch(() => {
    runner = null;
    return "/extras/runner.html";
  });
  return runner;
}
async function programsFor(name) {
  return (await list()).reverse().filter((row) => isProgram(row) && row.recipe.open && acceptsFile(row.recipe, name));
}
async function menuFor(items) {
  const out = [];
  for (const row of await list()) {
    if (!isProgram(row)) continue;
    (row.recipe.menu || []).forEach((entry, menu) => {
      if (acceptsSelection(entry, items)) out.push({ item: row, label: local2(row.recipe, row.name) + " · " + local2(row.recipe, entry.label), menu, maxBytes: 512 * 1024 * 1024 });
    });
  }
  return out;
}
var chosenIcon, plain, sameGuide, local2, LIST, catalogLoading, catalogFresh, KEPT, changed3, isLegacy, isProgram, MAX_TOTAL, closeProgram, lines, validName, validPath, asBytes, shortText, running, runner;
var init_library = __esm({
  "extras/library.js"() {
    init_store();
    init_recipe();
    init_source();
    init_check();
    init_browser();
    init_storage();
    init_zip();
    init_i18n();
    init_program_logos();
    init_own_icons();
    chosenIcon = (item) => item.recipe && ownIcon("program:" + item.id);
    plain = ({ color: color2, ...guide2 }) => JSON.stringify(guide2);
    sameGuide = (a, b) => !!a && !!b && plain(a) === plain(b);
    local2 = (recipe, text3 = "") => guideText(recipe, getLanguage(), text3);
    LIST = "https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/liste.json";
    catalogLoading = null;
    catalogFresh = false;
    KEPT = "desktop-program-list";
    changed3 = () => document.dispatchEvent(new Event("desktop-programs"));
    isLegacy = (row) => !row.recipe || !!row.appHash;
    isProgram = (row) => !isLegacy(row) && !!row.recipe.start;
    MAX_TOTAL = 192 * 1024 * 1024;
    closeProgram = async (id) => {
      const win = running.get(id);
      return !win || await win.requestClose();
    };
    lines = (items) => items.filter((x) => x !== false && x !== void 0).join("\n");
    validName = (name) => typeof name === "string" && name.length > 0 && name.length <= 110 && !/[\\/\x00-\x1f:*?"<>|]/.test(name) && name !== "." && name !== "..";
    validPath = (path) => typeof path === "string" && path.length <= 900 && path.split("/").length <= 24 && path.split("/").every(validName);
    asBytes = (value) => {
      if (!(value instanceof Uint8Array) && !(value instanceof ArrayBuffer)) throw Error("Inhalt muss aus Bytes bestehen.");
      const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
      if (bytes.byteLength > 512 * 1024 * 1024) throw Error("Datei größer als 512 MiB.");
      return bytes;
    };
    shortText = (value, max2) => String(value ?? "").slice(0, max2);
    running = /* @__PURE__ */ new Map();
  }
});

// versions-window.js
var versions_window_exports = {};
__export(versions_window_exports, {
  renderVersions: () => renderVersions
});
function el3(tag, cls = "", text3 = "") {
  const node4 = document.createElement(tag);
  if (cls) node4.className = cls;
  if (text3) node4.textContent = text3;
  return node4;
}
function button(text3, run, cls = "") {
  const node4 = el3("button", "win-btn win-btn-sm " + cls, text3);
  node4.type = "button";
  node4.onclick = run;
  return node4;
}
function own(tag, text3, cls = "") {
  const node4 = el3(tag, cls, text3);
  node4.translate = false;
  return node4;
}
function renderVersions(container, { root, path, name }, ctx) {
  const pc = root === workspace.active ? root : null, picture = PICTURES[name.split(".").pop().toLowerCase()];
  const shell = el3("div", "versions-shell"), head = el3("div", "versions-head"), body = el3("div", "versions-body");
  const label = el3("label", "versions-switch"), box = el3("input"), caption = el3("span", "", "Frühere Versionen behalten");
  box.type = "checkbox";
  label.append(box, caption);
  const hint = el3("p", "muted-line"), status = el3("p", "versions-status"), list2 = el3("ol", "versions-list"), view = el3("div", "versions-view");
  status.setAttribute("role", "status");
  list2.setAttribute("aria-label", "Versionen");
  view.tabIndex = 0;
  const foot = el3("div", "versions-foot"), space = el3("span", "muted-line");
  const keepBtn = button("Jetzt festhalten …", () => attempt(async () => {
    const note2 = await ctx.askPromptDialog("Version festhalten", "Notiz, damit du sie wiederfindest:", formatDate(Date.now()));
    if (note2 === null) return;
    await keepNow(root, path, name, note2 || formatDate(Date.now()));
    status.textContent = "Festgehalten. Versionen mit Notiz werden nicht automatisch entfernt.";
  }), "win-btn-primary");
  const clear = button("Alle Versionen dieser Datei löschen …", () => attempt(async () => {
    if (!await ctx.askConfirmDialog("Versionen löschen?", "Alle früheren Versionen von „" + name + "“ werden gelöscht. Die Datei selbst bleibt.", { ok: "Versionen löschen" })) return;
    await removeVersion(root, path, name);
    show();
  }), "win-btn-danger");
  head.append(label, keepBtn);
  foot.append(space, clear);
  body.append(list2, view);
  shell.append(head, hint, status, body, foot);
  container.replaceChildren(shell);
  let picked = null, pictureUrl = "", shown = 0;
  function show(...nodes) {
    shown++;
    if (pictureUrl) URL.revokeObjectURL(pictureUrl);
    pictureUrl = "";
    if (!nodes.length) picked = null;
    view.replaceChildren(...nodes.length ? nodes : [el3("p", "muted-line", "Wähle links eine Version aus.")]);
    view.scrollTop = 0;
  }
  async function attempt(run) {
    status.textContent = "";
    try {
      await run();
    } catch (error) {
      status.textContent = problemText(error);
    }
    await refresh2();
  }
  function sourceOf(copy, size) {
    const confirmed = /* @__PURE__ */ new Set([copy]);
    return {
      name: copy,
      size,
      ref: documentRef(root, path, copy),
      read: () => readFileBytes(root, path, copy),
      async saveBack(target, bytes) {
        workspace.assertAttached(pc);
        const saved = target || copy;
        if (!confirmed.has(saved)) await ctx.confirmSaveAs(root, path, saved, ctx);
        confirmed.add(saved);
        await writeFileBytes(root, path, saved, bytes);
        ctx.notifyExplorerRefresh();
        return saved;
      }
    };
  }
  const present = () => readFileBytes(root, path, name);
  async function open(version) {
    picked = version.id;
    mark();
    show(el3("p", "muted-line", "Wird geladen …"));
    const turn = shown, bytes = await readVersion(version), text3 = picture ? null : textOf(bytes);
    if (turn !== shown) return;
    const actions = el3("div", "versions-actions"), content = el3("div", "versions-content");
    const plain2 = () => {
      const pre = own("pre", text3);
      content.replaceChildren(pre);
    };
    if (text3 !== null) {
      const compare2 = button("Mit jetzt vergleichen", async () => {
        const on = compare2.getAttribute("aria-pressed") !== "true";
        compare2.setAttribute("aria-pressed", String(on));
        if (!on) return plain2();
        try {
          const now = textOf(await present());
          if (now === null) throw new Error("Die jetzige Datei ist kein Text.");
          content.replaceChildren(comparison(diffLines(text3, now)));
        } catch (error) {
          status.textContent = problemText(error);
        }
      });
      compare2.setAttribute("aria-pressed", "false");
      actions.append(compare2);
    }
    actions.append(
      button("Als Kopie öffnen", () => attempt(async () => {
        workspace.assertAttached(pc);
        const place = newFilesIn(root, path, () => workspace.assertAttached(pc)), dot = name.lastIndexOf(".");
        const stamp = new Date(version.time - new Date(version.time).getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace("T", " ").replace(":", "-");
        const copy = await place.free((dot > 0 ? name.slice(0, dot) : name) + " (" + stamp + ")" + (dot > 0 ? name.slice(dot) : ""));
        await place.write([copy], bytes);
        ctx.notifyExplorerRefresh();
        status.textContent = "„" + copy + "“ wurde angelegt.";
        await ctx.openFile(sourceOf(copy, bytes.byteLength));
      })),
      button("Wiederherstellen …", () => attempt(async () => {
        if (!await ctx.askConfirmDialog("Version wiederherstellen?", "„" + name + "“ bekommt wieder den Inhalt vom " + formatDate(version.time) + ". Der jetzige Stand wird vorher als Version behalten. Ist die Datei gerade in einem Programm geöffnet, schließe sie dort zuerst.", { ok: "Wiederherstellen" })) return;
        workspace.assertAttached(pc);
        await restoreVersion(root, path, name, version);
        ctx.notifyExplorerRefresh();
        show();
        status.textContent = "Wiederhergestellt. Der vorherige Stand steht jetzt ganz oben in der Liste.";
      }), "win-btn-primary"),
      button("Notiz …", () => attempt(async () => {
        const note2 = await ctx.askPromptDialog("Notiz zur Version", "Versionen mit Notiz werden nicht automatisch entfernt. Leer lassen, um die Notiz zu entfernen.", version.note || "");
        if (note2 === null) return;
        await setNote(root, path, name, version.id, note2);
        version.note = note2;
      })),
      button("Löschen …", () => attempt(async () => {
        if (!await ctx.askConfirmDialog("Version löschen?", "Die Version vom " + formatDate(version.time) + " wird gelöscht. Die Datei selbst bleibt.", { ok: "Version löschen" })) return;
        await removeVersion(root, path, name, version.id);
        show();
      }), "win-btn-danger")
    );
    show(actions, content);
    if (picture) {
      const img = el3("img");
      img.alt = "";
      img.src = pictureUrl = URL.createObjectURL(new Blob([bytes], { type: picture }));
      content.append(img);
    } else if (text3 !== null) plain2();
    else content.append(el3("p", "muted-line", "Für diesen Dateityp gibt es hier keine Vorschau. „Als Kopie öffnen“ zeigt die Version im passenden Programm."));
  }
  function comparison(rows) {
    if (rows.every(([kind]) => kind === " ")) return el3("p", "muted-line", "Kein Unterschied zum jetzigen Stand.");
    const wrap = el3("div"), legend = el3("p", "muted-line", "Rot (−): nur in dieser Version · Grün (+): erst im jetzigen Stand"), pre = own("pre", "", "versions-diff");
    const near = rows.map(() => false);
    rows.forEach(([kind], i) => {
      if (kind !== " ") for (let k = Math.max(0, i - 3); k <= Math.min(rows.length - 1, i + 3); k++) near[k] = true;
    });
    rows.forEach(([kind, line2], i) => {
      if (near[i]) pre.append(el3("span", kind === "-" ? "is-old" : kind === "+" ? "is-new" : "", (kind === "-" ? "−" : kind) + " " + line2 + "\n"));
      else if (!i || near[i - 1]) pre.append(el3("span", "is-gap", "⋯\n"));
    });
    wrap.append(legend, pre);
    return wrap;
  }
  function mark() {
    for (const node4 of list2.querySelectorAll("button")) node4.setAttribute("aria-pressed", String(node4.dataset.id === picked));
  }
  let running2 = Promise.resolve();
  function refresh2() {
    running2 = running2.then(draw2).catch((error) => {
      hint.textContent = problemText(error);
      keepBtn.disabled = box.disabled = true;
    });
    return running2;
  }
  async function draw2() {
    const data2 = await versionsOf(root, path, name);
    const there = (await listDirectory(root, path)).find((entry) => entry.kind === "file" && entry.name === name);
    box.checked = data2.on;
    box.disabled = keepBtn.disabled = !there;
    hint.textContent = !there ? "Die Datei gibt es unter diesem Namen nicht mehr." : there.size > LIMITS.file ? "Die Datei ist zu groß für Versionen." : data2.problem ? "Letzte Version nicht behalten: " + data2.problem : data2.on && data2.folder ? "Eingeschaltet über den Ordner." : data2.on ? "Beim Speichern bleibt der vorherige Stand erhalten, bei schnell aufeinanderfolgendem Speichern höchstens alle fünf Minuten einer." : "Ausgeschaltet. Beim Speichern wird der vorherige Stand ersetzt.";
    hint.classList.toggle("is-problem", !there || there.size > LIMITS.file || !!data2.problem);
    const focused = list2.contains(document.activeElement) && document.activeElement.dataset.id;
    list2.replaceChildren(...data2.list.map((version) => {
      const item = el3("li"), node4 = el3("button", "versions-item");
      node4.type = "button";
      node4.dataset.id = version.id;
      node4.append(own("strong", formatDate(version.time)), own("small", formatBytes(version.size)));
      if (version.note) node4.append(own("span", version.note, "versions-note"));
      node4.onclick = () => {
        status.textContent = "";
        open(version).catch((error) => {
          status.textContent = problemText(error);
        });
      };
      item.append(node4);
      return item;
    }));
    if (!data2.list.length) list2.append(el3("li", "muted-line", "Noch keine früheren Versionen."));
    mark();
    if (focused) list2.querySelector('[data-id="' + focused + '"]')?.focus();
    space.textContent = "Alle Versionen zusammen: " + formatBytes(data2.used) + " von " + formatBytes(data2.limit);
    clear.hidden = !data2.list.length;
  }
  box.addEventListener("change", () => attempt(() => switchFile(root, path, name, box.checked)));
  show();
  refresh2();
  return { refresh: refresh2, cleanup: () => {
    shown++;
    if (pictureUrl) URL.revokeObjectURL(pictureUrl);
  } };
}
var PICTURES;
var init_versions_window = __esm({
  "versions-window.js"() {
    init_workspace();
    init_recent();
    init_apps();
    init_opfs();
    init_versions();
    PICTURES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", avif: "image/avif", bmp: "image/bmp" };
  }
});

// backup.js
var backup_exports = {};
__export(backup_exports, {
  createBackup: () => createBackup,
  openBackup: () => openBackup,
  restoreBackup: () => restoreBackup
});
async function handleAt(root, path) {
  let dir = root;
  for (const part of path) dir = await dir.getDirectoryHandle(part);
  return dir;
}
async function readFile(dir, name) {
  for (let again = true; ; again = false) {
    try {
      const file = await (await dir.getFileHandle(name)).getFile();
      return { bytes: new Uint8Array(await file.arrayBuffer()), time: file.lastModified };
    } catch (error) {
      if (!again) throw new Error("„" + name + "“ ist nicht lesbar. Die Sicherung wurde abgebrochen.", { cause: error });
    }
  }
}
async function createBackup({ installed = [], onProgress = () => {
} } = {}) {
  const root = await getWorkspaceRootHandle(), zip = createZip(), files = [], folders = [];
  async function visit2(path) {
    const items = await listDirectory(root, path);
    if (path.length && !items.length) folders.push(path);
    for (const item of items) {
      if (item.kind === "directory") await visit2([...path, item.name]);
      else files.push([...path, item.name]);
    }
  }
  await visit2([]);
  for (const path of folders) zip.folder(FILES + path.join("/"));
  let bytes = 0, done = 0;
  for (const path of files) {
    onProgress("files", done++, files.length);
    const file = await readFile(await handleAt(root, path.slice(0, -1)), path.at(-1));
    await zip.add(FILES + path.join("/"), file.bytes, file.time);
    bytes += file.bytes.length;
  }
  const history2 = await exportVersions("opfs"), stored = /* @__PURE__ */ new Set();
  let versions = 0;
  for (const file of Object.values(history2.files)) {
    const list2 = [];
    for (const { hash, size, time, at, note: note2 } of file.list) {
      if (!stored.has(hash)) {
        const content = await readVersion({ hash }).catch(() => null);
        if (!content) continue;
        await zip.add(VERSIONS + "daten/" + hash, new Uint8Array(content), time);
        stored.add(hash);
      }
      list2.push({ hash, size, time, at, ...note2 && { note: note2 } });
      versions++;
    }
    file.list = list2;
  }
  if (versions || history2.folders.length || Object.keys(history2.files).length) await zip.add(VERSIONS + "liste.json", encode(history2));
  const programs = (await savedPrograms()).map(({ name, source }) => ({ name, source })), settings = {};
  for (const key3 of KEYS) {
    const value = localStorage.getItem(key3);
    if (value !== null) settings[key3] = value;
  }
  await zip.add(SETTINGS, encode({ settings, programs }));
  const wall = await (await navigator.storage.getDirectory()).getFileHandle(WALL_FILE).catch(missing2);
  if (wall) await zip.add(WALL, new Uint8Array(await (await wall.getFile()).arrayBuffer()));
  await zip.add(ABOUT, encode({ format: 1, created: (/* @__PURE__ */ new Date()).toISOString(), desktop: VERSION, files: files.length, bytes, versions, programs: programs.length, installed }));
  const blob = zip.finish(), check = await openZip(blob);
  for (const [i, entry] of check.entries.entries()) {
    onProgress("check", i, check.entries.length);
    await check.read(entry);
  }
  return { blob, files: files.length, versions };
}
async function openBackup(blob) {
  const zip = await openZip(blob), byName = new Map(zip.entries.map((entry) => [entry.rawName, entry]));
  const json = async (name) => {
    const entry = byName.get(name);
    if (!entry) return null;
    try {
      return parse(await zip.read(entry));
    } catch {
      throw new Error("„" + name + "“ ist in der ZIP-Datei beschädigt.");
    }
  };
  const about = await json(ABOUT);
  if (!number(about?.format)) throw new Error("Das ist keine Sicherung des K-LANI Desktops.");
  if (about.format !== 1) throw new Error("Diese Sicherung stammt aus einer neueren Version des Desktops.");
  const files = [], folders = [];
  for (const entry of zip.entries) {
    if (!entry.rawName.startsWith(FILES)) continue;
    const isFolder = entry.rawName.endsWith("/"), path = entry.rawName.slice(FILES.length, isFolder ? -1 : void 0).split("/");
    if (isFolder && path.length === 1 && !path[0]) continue;
    if (!goodPath(path)) throw new Error("Die Sicherung enthält einen ungültigen Dateinamen.");
    if (isFolder) folders.push(path);
    else files.push({ path, entry });
  }
  const list2 = await json(VERSIONS + "liste.json"), versions = { files: [], folders: [], count: 0 };
  for (const [key3, file] of Object.entries(list2?.files || {})) {
    if (!goodPath(key3.split("/")) || !Array.isArray(file?.list)) continue;
    const good = file.list.filter((one) => /^[0-9a-f]{64}$/.test(one?.hash) && byName.has(VERSIONS + "daten/" + one.hash) && number(one.size) && number(one.time) && number(one.at)).map(({ hash, time, at, note: note2 }) => ({ hash, size: byName.get(VERSIONS + "daten/" + hash).uncompSize, time, at, ...note2 && text2(note2, 200) && { note: note2 } }));
    versions.files.push([key3, { list: good, ...typeof file.on === "boolean" && { on: file.on } }]);
    versions.count += good.length;
  }
  if (Array.isArray(list2?.folders)) versions.folders = list2.folders.filter((key3) => text2(key3, 5e3) && goodPath(key3.split("/")));
  const more = await json(SETTINGS) || {};
  const settings = Object.fromEntries(KEYS.filter((key3) => text2(more.settings?.[key3], 2e6)).map((key3) => [key3, more.settings[key3]]));
  const programs = (Array.isArray(more.programs) ? more.programs : []).filter((one) => text2(one?.name, 48) && /^[\p{L}\p{N}][\p{L}\p{N} ._()-]{0,47}$/u.test(one.name) && text2(one.source, 15e4) && one.source.trim()).map(({ name, source }) => ({ name, source }));
  return {
    created: Date.parse(about.created) || 0,
    files,
    folders,
    versions,
    settings,
    programs,
    installed: (Array.isArray(about.installed) ? about.installed : []).filter((name) => text2(name, 80)).slice(0, 100),
    bytes: files.reduce((sum, { entry }) => sum + entry.uncompSize, 0),
    wall: byName.get(WALL) || null,
    read: zip.read,
    readVersion: (hash) => zip.read(byName.get(VERSIONS + "daten/" + hash))
  };
}
function freeName(name, taken) {
  const dot = name.lastIndexOf("."), [stem, end] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  for (let i = 1; ; i++) {
    const mark = i === 1 ? " (Sicherung)" : " (Sicherung " + i + ")", next = stem.slice(0, 255 - mark.length - end.length) + mark + end;
    if (!taken(next)) return next;
  }
}
async function restoreBackup(backup, parts2, onProgress = () => {
}) {
  const result = { added: 0, same: 0, copies: 0, failed: [], versions: 0, versionProblem: "", programs: 0, settings: false };
  const root = await getWorkspaceRootHandle();
  if (parts2.files) {
    const need = backup.bytes + (parts2.versions ? backup.versions.files.reduce((sum, [, file]) => sum + file.list.reduce((all, one) => all + one.size, 0), 0) : 0);
    const { quota = 0, usage = 0 } = await navigator.storage.estimate?.() || {};
    if (quota && quota - usage < need) throw new Error("Nicht genug Speicherplatz.");
    for (const path of backup.folders) await createFolder(root, path.slice(0, -1), path.at(-1)).catch(() => result.failed.push(path.join("/")));
    const moved2 = /* @__PURE__ */ new Map();
    for (const [i, { path, entry }] of backup.files.entries()) {
      onProgress("restore", i, backup.files.length);
      const name = path.join("/"), dir = path.slice(0, -1);
      try {
        const bytes = await backup.read(entry), here = await listDirectory(root, dir).catch((error) => missing2(error) || []);
        const present = here.find((item) => item.name === path.at(-1));
        let target = path.at(-1);
        if (present?.kind === "file" && same(new Uint8Array(await (await (await (await handleAt(root, dir)).getFileHandle(target)).getFile()).arrayBuffer()), bytes)) result.same++;
        else {
          const taken = (other) => here.some((item) => item.name.toLowerCase() === other.toLowerCase());
          if (taken(target)) {
            target = freeName(target, taken);
            result.copies++;
          } else result.added++;
          await writeFileBytes(root, dir, target, bytes);
        }
        moved2.set(name, [...dir, target].join("/"));
      } catch (error) {
        if (error.name === "QuotaExceededError") throw error;
        result.failed.push(name);
      }
    }
    if (parts2.versions) {
      const files = backup.versions.files.filter(([key3]) => moved2.has(key3)).map(([key3, file]) => [moved2.get(key3), file]);
      if (files.length || backup.versions.folders.length) {
        try {
          result.versions = await importVersions("opfs", files, backup.versions.folders, backup.readVersion);
        } catch (error) {
          result.versionProblem = error.message;
        }
      }
    }
  }
  if (parts2.programs) {
    for (const { name, source } of backup.programs) {
      const rows = await savedPrograms(), old = rows.find((row) => row.name === name);
      if (old?.source === source) continue;
      let free = name;
      for (let i = 2; rows.some((row) => row.name === free); i++) free = name.slice(0, 40) + " (" + i + ")";
      await changeProgram(free, source);
      result.programs++;
    }
  }
  if (parts2.settings) {
    for (const [key3, value] of Object.entries(backup.settings)) localStorage.setItem(key3, value);
    if (backup.wall && backup.wall.uncompSize <= 16 * 1024 * 1024) {
      const stream = await (await (await navigator.storage.getDirectory()).getFileHandle(WALL_FILE, { create: true })).createWritable();
      await stream.write(await backup.read(backup.wall));
      await stream.close();
    }
    result.settings = true;
  }
  return result;
}
var FILES, VERSIONS, ABOUT, SETTINGS, WALL, WALL_FILE, KEYS, encode, parse, missing2, text2, number, goodPath, same;
var init_backup = __esm({
  "backup.js"() {
    init_version();
    init_zip();
    init_versions();
    init_opfs();
    FILES = "Dateien/";
    VERSIONS = "Versionen/";
    ABOUT = "sicherung.json";
    SETTINGS = "Einstellungen/einstellungen.json";
    WALL = "Einstellungen/hintergrund.webp";
    WALL_FILE = "desktop-wall.webp";
    KEYS = ["klani-desktop-theme", "desktop-language", "desktop-wall-v1", "desktop-clock", "desktop-open-with", "desktop-dock-pins", "desktop-dock-hidden", "desktop-icons"];
    encode = (value) => new TextEncoder().encode(JSON.stringify(value, null, 1));
    parse = (bytes) => JSON.parse(new TextDecoder().decode(bytes));
    missing2 = (error) => {
      if (error.name !== "NotFoundError") throw error;
      return null;
    };
    text2 = (value, max2) => typeof value === "string" && value.length <= max2;
    number = (value) => Number.isFinite(value) && value >= 0;
    goodPath = (path) => path.length > 0 && path.length <= 64 && path.every((part) => part && part !== "." && part !== ".." && part.length <= 255 && !/[\\/\0]/.test(part));
    same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);
  }
});

// app-center.js
var app_center_exports = {};
__export(app_center_exports, {
  renderAppCenter: () => renderAppCenter
});
function el4(tag, cls = "", text3 = "") {
  const node4 = document.createElement(tag);
  if (cls) node4.className = cls;
  if (text3) node4.textContent = text3;
  return node4;
}
function button2(label, run, cls = "") {
  const node4 = el4("button", "win-btn " + cls, label);
  node4.type = "button";
  node4.onclick = run;
  return node4;
}
function renderAppCenter(container, ctx) {
  const { launcher: launcher2 } = ctx;
  let section = "discover", kind = "all", form = null, space = { opfs: true, quota: null, usage: null, free: null };
  const shell = el4("div", "center-shell"), head = el4("div", "center-head"), tabs = el4("div", "center-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Bereiche");
  const tabOf = {};
  for (const [id, label] of [["discover", "Entdecken"], ["installed", "Installiert"], ["updates", "Updates"], ["add", "＋ Hinzufügen"]]) {
    const tab = el4("button", "center-tab", label);
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.onclick = () => show(id);
    tab.dataset.section = id;
    tab.id = "center-tab-" + id;
    tab.setAttribute("aria-controls", "center-panel");
    tabOf[id] = tab;
    tabs.append(tab);
  }
  tabs.addEventListener("keydown", (event) => {
    const buttons = Object.values(tabOf);
    const i = buttons.indexOf(event.target);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    const tab = buttons[(next + buttons.length) % buttons.length];
    show(tab.dataset.section, false);
    tab.focus();
  });
  const search = el4("input", "win-input");
  search.type = "search";
  search.placeholder = "App-Center durchsuchen";
  search.setAttribute("aria-label", search.placeholder);
  search.oninput = () => render2();
  head.append(tabs, search);
  const body = el4("div", "center-body"), intro = el4("p", "center-intro"), bar = el4("div", "center-bar"), list2 = el4("div", "center-list"), add = el4("div", "center-add");
  body.id = "center-panel";
  body.setAttribute("role", "tabpanel");
  const filters = el4("div", "center-filters");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Art");
  for (const [id, label] of [["all", "Alle"], ...GROUPS]) {
    const chip = button2(label, () => {
      kind = id;
      render2();
    }, "win-btn-sm");
    chip.dataset.kind = id;
    filters.append(chip);
  }
  const check = button2("Updates prüfen", async () => {
    check.disabled = true;
    try {
      await launcher2.updateAll();
    } finally {
      check.disabled = false;
      render2();
    }
  }, "win-btn-primary");
  bar.append(filters, check);
  add.hidden = true;
  body.append(intro, bar, list2, add);
  const report = el4("section", "storage-report"), free = el4("strong"), used = el4("span"), meter = el4("progress");
  meter.setAttribute("aria-label", "Anteil belegter Browserspeicher");
  report.append(free, used, button2("Neu messen", () => measure(), "win-btn-sm"), meter);
  const settings = el4("details", "center-settings"), row = el4("div", "settings-theme-row"), files = el4("div", "settings-theme-row");
  row.append(
    el4("span", "", "Design"),
    ...[["system", "System"], ["dark", "Dunkel"], ["light", "Hell"]].map(([mode3, label]) => button2(label, () => ctx.setTheme(mode3), "win-btn-sm")),
    button2("Rechtliches", () => ctx.openLegalWindow("licenses"), "win-btn-sm")
  );
  const note2 = el4("span", "center-note");
  note2.setAttribute("role", "status");
  const guarded = (run) => async () => {
    try {
      await run();
    } catch (error) {
      note2.textContent = error.message;
    }
  };
  files.append(
    button2("Beispieldateien ergänzen", guarded(async () => {
      const added = await addMissingExamples();
      note2.textContent = added ? added + (added === 1 ? " Beispieldatei ergänzt." : " Beispieldateien ergänzt.") : "Alle Beispieldateien sind vorhanden.";
      ctx.notifyExplorerRefresh();
    }), "win-btn-sm"),
    button2("Alle Craft-Apps entfernen", guarded(async () => {
      if (!await ctx.askConfirmDialog("Alle Craft-Apps entfernen?", "Alle installierten Craft-Apps werden aus deinem Browser entfernt. Deine Dateien bleiben erhalten.", { ok: "Craft-Apps entfernen" })) return;
      if (!await ctx.closeWindows((win) => win.appId)) return;
      await clearAllInstalledApps();
      await ctx.syncState();
      note2.textContent = "Alle Craft-Apps wurden entfernt.";
    }), "win-btn-sm"),
    button2("Alle eigenen Dateien löschen …", guarded(async () => {
      if (!await ctx.askConfirmDialog(
        "Alle eigenen Dateien und Notizen im Browser löschen?",
        "Gelöscht wird alles, was du unter „Dateien“ im Browserspeicher abgelegt hast, auch Notizen und Dateien deiner Programme, samt früheren Versionen. Das lässt sich nicht rückgängig machen. Ein verbundener Ordner auf deinem Gerät bleibt unberührt.",
        { ok: "Dateien endgültig löschen" }
      )) return;
      if (!await ctx.closeWindows((win) => win.singletonKey !== "settings")) return;
      await deleteAllOwnFiles();
      note2.textContent = "Alle eigenen Dateien und Notizen im Browser wurden gelöscht.";
      ctx.notifyExplorerRefresh();
    }), "win-btn-sm win-btn-danger"),
    button2("Alle früheren Versionen löschen …", guarded(async () => {
      const { count, used: used2 } = await versionSpace().catch(() => ({ count: null }));
      if (count === 0) {
        note2.textContent = "Es gibt keine früheren Versionen.";
        return;
      }
      if (!await ctx.askConfirmDialog(
        "Alle früheren Versionen löschen?",
        (count ? "Belegter Platz: " + formatSize(used2) + "\n" : "") + "Die Dateien selbst bleiben. Ordner und Dateien, für die Versionen eingeschaltet sind, werden ausgeschaltet.",
        { ok: "Versionen löschen" }
      )) return;
      await forgetAll();
      await workspace.forgetKnown().catch(() => {
      });
      note2.textContent = "Alle früheren Versionen wurden gelöscht.";
      ctx.notifyExplorerRefresh();
      measure().catch(() => {
      });
    }), "win-btn-sm win-btn-danger"),
    note2
  );
  settings.append(el4("summary", "", "Einstellungen"), row, backupRow(), files);
  settings.addEventListener("toggle", () => {
    if (settings.open && shell.scrollHeight > shell.clientHeight)
      settings.scrollIntoView({ block: "nearest" });
  });
  shell.append(head, body, report, settings);
  container.replaceChildren(shell);
  function backupRow() {
    const row2 = el4("div", "settings-theme-row backup-row"), state2 = el4("p", "center-note"), chooser2 = el4("input"), last = el4("span", "center-note");
    state2.setAttribute("role", "status");
    chooser2.type = "file";
    chooser2.accept = ".zip,application/zip";
    chooser2.hidden = true;
    const showLast = () => {
      const time = Number(localStorage.getItem("desktop-backup"));
      last.textContent = time ? "Zuletzt erstellt: " + formatDate(time) : "Noch keine Sicherung erstellt.";
    };
    const busy = async (run) => {
      create.disabled = restore2.disabled = true;
      try {
        await run();
      } catch (error) {
        state2.textContent = error.name === "QuotaExceededError" ? "Nicht genug Speicherplatz." : error.message;
      } finally {
        create.disabled = restore2.disabled = false;
      }
    };
    const steps = { files: "Dateien werden gesichert", check: "Sicherung wird geprüft", restore: "Dateien werden eingespielt" };
    let shown = 0;
    const progress = (step, done, all) => {
      if (done && performance.now() - shown < 200) return;
      shown = performance.now();
      state2.textContent = steps[step] + " · " + done + "/" + all;
    };
    const create = button2("Sicherung herunterladen", () => busy(async () => {
      state2.textContent = "Sicherung wird erstellt …";
      const { createBackup: createBackup2 } = await Promise.resolve().then(() => (init_backup(), backup_exports));
      const made = await createBackup2({ installed: launcher2.items().filter((x) => x.installed && x.name).map((x) => x.name), onProgress: progress });
      const link = el4("a"), day2 = /* @__PURE__ */ new Date(), two = (n) => String(n).padStart(2, "0");
      link.href = URL.createObjectURL(made.blob);
      link.download = "K-LANI-Sicherung-" + [day2.getFullYear(), two(day2.getMonth() + 1), two(day2.getDate())].join("-") + ".zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 12e4);
      localStorage.setItem("desktop-backup", String(Date.now()));
      showLast();
      state2.textContent = "Sicherung erstellt und geprüft · Dateien: " + made.files + " · Frühere Versionen: " + made.versions + " · " + formatSize(made.blob.size) + " · Sieh nach, ob sie in deinen Downloads liegt.";
    }), "win-btn-sm win-btn-primary");
    const restore2 = button2("Sicherung einspielen …", () => {
      chooser2.value = "";
      chooser2.click();
    }, "win-btn-sm");
    chooser2.onchange = () => chooser2.files[0] && busy(async () => {
      state2.textContent = "Sicherung wird gelesen …";
      const { openBackup: openBackup2, restoreBackup: restoreBackup2 } = await Promise.resolve().then(() => (init_backup(), backup_exports));
      const backup = await openBackup2(chooser2.files[0]), choices = [];
      if (backup.files.length || backup.folders.length) choices.push(["files", "Dateien und Notizen: " + backup.files.length]);
      if (backup.versions.count || backup.versions.files.length || backup.versions.folders.length) choices.push(["versions", "Frühere Versionen dazu: " + backup.versions.count]);
      if (backup.programs.length) choices.push(["programs", "Eigene Programme: " + backup.programs.length]);
      if (Object.keys(backup.settings).length) choices.push(["settings", "Einstellungen, ersetzt die jetzigen"]);
      if (!choices.length) throw new Error("Die Sicherung ist leer.");
      state2.textContent = "";
      const answer = await ctx.askConfirmDialog(
        "Sicherung einspielen?",
        "Sicherung vom " + formatDate(backup.created) + ". Vorhandene Dateien werden nie ersetzt: Gibt es eine Datei schon mit anderem Inhalt, kommt die gesicherte als „… (Sicherung)“ daneben.",
        { ok: "Einspielen", choices, choicesTitle: "Was soll eingespielt werden?" }
      );
      if (!answer) return;
      const parts2 = Object.fromEntries(choices.map(([key3]) => [key3, !answer.unchecked.includes(key3)]));
      let result;
      try {
        result = await restoreBackup2(backup, parts2, progress);
      } finally {
        ctx.notifyExplorerRefresh();
        measure().catch(() => {
        });
      }
      const have = new Set(launcher2.items().filter((x) => x.installed).map((x) => x.name)), gone = backup.installed.filter((name) => !have.has(name));
      const lines2 = ["Sicherung eingespielt"];
      if (parts2.files) lines2.push("Neu: " + result.added, "Schon vorhanden: " + result.same, "Als Kopie daneben: " + result.copies);
      if (parts2.files && parts2.versions) lines2.push(result.versionProblem ? "Versionen nicht eingespielt: " + result.versionProblem : "Frühere Versionen: " + result.versions);
      if (result.programs) lines2.push("Eigene Programme: " + result.programs);
      state2.replaceChildren(el4("span", "", lines2.join(" · ")));
      const names = (label, all) => {
        const line2 = el4("span", "", label + " "), list3 = el4("span", "", all.slice(0, 20).join(", ") + (all.length > 20 ? " …" : ""));
        list3.translate = false;
        state2.append(el4("br"), line2, list3);
      };
      if (result.failed.length) names("Nicht eingespielt:", result.failed);
      if (gone.length) names("Damals installiert, bitte bei Bedarf neu installieren:", gone);
      if ((result.settings || result.programs) && await ctx.askConfirmDialog("Desktop neu laden?", "Einstellungen und eigene Programme erscheinen erst nach dem Neuladen.", { ok: "Neu laden" }) && await ctx.closeWindows((win) => win.singletonKey !== "settings")) location.reload();
    });
    showLast();
    row2.append(
      el4("span", "", "Sicherung"),
      create,
      restore2,
      last,
      chooser2,
      el4("p", "backup-about", "Eine ZIP-Datei mit deinen Dateien, Notizen, früheren Versionen, eigenen Programmen und Einstellungen aus diesem Browser. Nicht dabei: verbundene Ordner, installierte Programme und was Craft-Apps selbst speichern. Die ZIP-Datei ist nicht verschlüsselt."),
      state2
    );
    return row2;
  }
  async function measure() {
    free.textContent = "Speicher wird geprüft …";
    space = await getStorageEstimate();
    free.textContent = spaceLabel(space);
    used.textContent = !space.opfs ? "Dieser Browser erlaubt keine lokalen Installationen." : space.free === null ? "Der Browser meldet kein Speicherlimit." : formatSize(space.usage) + " von " + formatSize(space.quota) + " belegt · Schätzung für diese Website";
    meter.hidden = !space.opfs || space.free === null;
    meter.max = space.quota || 1;
    meter.value = space.usage || 0;
    report.classList.toggle("is-low", !space.opfs || space.free !== null && space.free < 32 * 1024 * 1024);
    render2();
  }
  function spaceTest(item) {
    const test = el4("button", "space-test", "Platz testen");
    test.type = "button";
    test.title = "Kurz eine leere Testdatei in dieser Größe anlegen und sofort entfernen";
    test.setAttribute("aria-label", "Platz für " + item.name + " testen");
    test.onclick = async () => {
      test.disabled = true;
      test.textContent = "Teste …";
      try {
        test.textContent = await testCraftSpace(item.needs) ? "Platztest bestanden" : "Test nicht verfügbar";
      } catch (error) {
        test.textContent = error.name === "QuotaExceededError" ? "Zu wenig Platz" : "Test fehlgeschlagen";
        test.classList.add("space-warning");
      } finally {
        test.disabled = false;
      }
    };
    return test;
  }
  function entry(item) {
    const card = el4("article", "center-row"), text3 = el4("div", "center-text"), name = el4("button", "center-name", item.name), actions = el4("div", "center-actions");
    card.dataset.key = item.key;
    name.type = "button";
    name.title = "Details öffnen";
    name.onclick = item.details;
    const size = item.installed ? item.bytes && formatSize(item.bytes) : item.needs && "≈ " + formatSize(item.needs);
    const meta = el4("small", "center-meta", [KINDS[item.kind], item.category, item.by, item.version, size].filter(Boolean).join(" · "));
    text3.append(name, el4("p", "", item.detail), meta);
    if (!item.installed && item.kind === "craft" && item.needs) {
      if (space.free !== null && item.needs > space.free) meta.append(" · ", el4("span", "space-warning", "Zu wenig Platz"));
      meta.append(" · ", spaceTest(item));
    }
    if (item.home) {
      const link = el4("a", "center-link", "Quelle ↗");
      link.href = item.home;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      meta.append(" · ", link);
    }
    if (item.access) text3.append(el4("small", "center-meta center-access", item.access));
    if (item.update) actions.append(button2(item.latest ? "Auf " + item.latest + " aktualisieren" : "Aktualisieren", item.refresh, "win-btn-primary"));
    actions.append(button2(item.available === false ? "Details" : item.action, item.run, item.installed || item.available === false ? "" : "win-btn-primary"));
    if (item.installed && item.action !== "Entfernen") actions.append(button2("Entfernen", item.remove, "win-btn-danger"));
    if (item.menu) {
      const more = button2("⋯", (event) => {
        const r = more.getBoundingClientRect();
        item.menu(event.clientX || r.left, event.clientY || r.bottom, more);
      }, "center-more");
      more.setAttribute("aria-label", "Aktionen für " + item.name);
      actions.append(more);
    }
    const icon2 = item.icon();
    icon2.classList.add("center-icon");
    card.append(icon2, text3, actions);
    return card;
  }
  function render2() {
    const all = launcher2.items(), installed = all.filter((x) => x.installed), updates = installed.filter((x) => x.update);
    tabOf.installed.textContent = "Installiert · " + installed.length;
    tabOf.updates.textContent = updates.length ? "Updates · " + updates.length : "Updates";
    for (const [id, tab] of Object.entries(tabOf)) {
      tab.setAttribute("aria-selected", String(id === section));
      tab.tabIndex = id === section ? 0 : -1;
    }
    body.setAttribute("aria-labelledby", tabOf[section].id);
    const adding = section === "add";
    add.hidden = !adding;
    search.hidden = intro.hidden = bar.hidden = list2.hidden = adding;
    if (adding) return;
    intro.textContent = INTRO[section];
    const hasModules = all.some((x) => x.kind === "module");
    if (!hasModules && kind === "module") kind = "all";
    filters.hidden = section === "updates";
    check.hidden = section === "discover";
    check.disabled = !installed.some((x) => x.check);
    for (const chip of filters.children) {
      chip.hidden = chip.dataset.kind === "module" && !hasModules;
      chip.setAttribute("aria-pressed", String(chip.dataset.kind === kind));
    }
    const q = search.value.trim().toLowerCase();
    const shown = (section === "discover" ? all : section === "installed" ? installed : updates).filter((x) => section === "updates" || kind === "all" || x.kind === kind).filter((x) => !q || [x.name, x.detail, t(x.detail || ""), x.by, x.category, t(x.category || ""), ...x.words].some((w) => w?.toLowerCase().includes(q)));
    const top = body.scrollTop, nodes = [], at = list2.contains(document.activeElement) && document.activeElement;
    const spot = at && [at.closest("[data-key]")?.dataset.key, [...at.closest("[data-key]")?.querySelectorAll("button,a") || []].indexOf(at)];
    for (const [id, label] of GROUPS) {
      const part = shown.filter((x) => x.kind === id);
      if (part.length) nodes.push(el4("h3", "center-group", label), ...part.map(entry));
    }
    if (section === "discover" && !all.some((x) => x.kind === "program" && !x.installed) && (launcher2.loading() || launcher2.problem()))
      nodes.unshift(el4("p", "center-empty", launcher2.problem() || "Programmliste wird geladen …"));
    if (!nodes.length) nodes.push(el4("p", "center-empty", q || section === "installed" && installed.length ? "Kein Treffer." : section === "installed" ? "Noch nichts installiert. Unter „Entdecken“ findest du alle Programme." : section === "updates" ? "Keine offenen Updates. „Updates prüfen“ sucht nach neuen Versionen." : "Keine Einträge."));
    list2.replaceChildren(...nodes);
    body.scrollTop = top;
    if (spot) [...list2.children].find((row2) => row2.dataset.key === spot[0])?.querySelectorAll("button,a")[spot[1]]?.focus({ preventScroll: true });
  }
  function show(next, focusField = true) {
    if (!Object.hasOwn(tabOf, next)) return;
    if (next !== section) {
      section = next;
      search.value = "";
      render2();
      body.scrollTop = 0;
      shell.scrollTop = 0;
    }
    if (next !== "add") return;
    if (form) return form.then((f) => {
      if (focusField && section === next) f?.focus();
      return f;
    });
    return form = Promise.resolve().then(() => (init_library(), library_exports)).then(({ addForm: addForm2 }) => addForm2(add, ctx.extras(), { sample: launcher2.sample, leave: () => show("discover"), done: async (name, row2) => {
      show("installed");
      ctx.notify(name + " installiert", 4e3);
      if (row2?.recipe?.start) await launcher2.open(row2);
    } })).then((f) => {
      if (focusField && section === next) f.focus();
      return f;
    }, (error) => {
      form = null;
      add.textContent = error.message;
    });
  }
  launcher2.opened();
  render2();
  measure().catch(() => {
  });
  const stock = () => launcher2.items().filter((x) => x.installed).map((x) => x.key + x.bytes).join();
  let known3 = stock();
  function refresh2() {
    const next = stock();
    if (next === known3) return render2();
    known3 = next;
    render2();
    measure().catch(() => {
    });
  }
  return { refresh: refresh2, measure, show, setSearch(q) {
    show("discover", false);
    search.value = q || "";
    render2();
  }, install: (source) => show("add", false).then((f) => f?.open(source)), review: (guide2) => show("add", false).then((f) => f?.review(guide2) ?? null) };
}
var KINDS, GROUPS, INTRO;
var init_app_center = __esm({
  "app-center.js"() {
    init_storage();
    init_versions();
    init_workspace();
    init_opfs();
    init_i18n();
    init_apps();
    KINDS = { program: "Programm", craft: "Craft-App", module: "Baustein" };
    GROUPS = [["craft", "Craft-Apps"], ["program", "Erweiterungen"], ["module", "Bausteine für Entwicklung"]];
    INTRO = {
      discover: "Alles, was du installieren kannst. Programme und Anleitungen stammen von ihren Autorinnen und Autoren, K-LANI stellt nur die Installation bereit. Vor jeder Installation siehst du Quelle und Freigaben, erst danach wird das Programm geladen.",
      installed: "Das liegt in deinem Browserprofil. Start und Update erfolgen nur auf deine Auswahl.",
      updates: "Die Prüfung vergleicht jede Installation mit ihrer Quelle. Vor jedem Update wirst du gefragt."
    };
  }
});

// extras/launcher.js
var launcher_exports = {};
__export(launcher_exports, {
  setupLauncher: () => setupLauncher
});
function setupLauncher({ systems, crafts, openSystem, refreshCrafts, updateCraft, ownPrograms: ownPrograms2, hideMenu, notify, menu, menuItem, separator, context, dock: dock2, openCenter: openCenter2, showDetails }) {
  let rows = [], { fresh, guides } = keptPrograms(), busy = "", problem = "", loading = null;
  const waiting = /* @__PURE__ */ new Set();
  const search = byId2("start-search"), results = byId2("start-results");
  const guideOf = (x) => x.recipe || x;
  const nameOf = (x) => local2(guideOf(x), x.name);
  const textOf2 = (x, key3) => local2(guideOf(x), guideOf(x)[key3]);
  const changed4 = () => document.dispatchEvent(new Event("desktop-items"));
  async function job(name, fn) {
    if (busy) {
      notify(t(busy + " wird noch bearbeitet."), 4e3);
      return;
    }
    busy = name;
    hideMenu();
    try {
      return await fn((text3) => notify(name + " · " + t(text3)));
    } catch (error) {
      notify(name + " · " + t(error.message || "Aktion fehlgeschlagen."), 9e3);
    } finally {
      busy = "";
    }
  }
  const open = (row) => {
    hideMenu();
    return launch(row, context()).catch((error) => notify(t(error.message), 7e3));
  };
  const install = async (guide2) => {
    hideMenu();
    return (await openCenter2("add"))?.center?.review(guide2);
  };
  async function newest(row, step, list2) {
    const done = await updateInstalled(row, context(), step, list2);
    if (done === null) waiting.add(row.id);
    else waiting.delete(row.id);
    changed4();
    return done;
  }
  function extension(guide2, row) {
    const x = row || guide2, legacy = !!row && isLegacy(row), start = row ? isProgram(row) : !!guide2.start, kind = legacy || start ? "program" : "module";
    const listed = guideOf(guide2 || row), home = listed.homepage;
    const item = {
      key: row ? "program:" + row.id : "guide:" + guide2.source + " " + guide2.name,
      kind,
      name: row ? nameOf(row) : nameOf(guide2),
      detail: legacy ? "Bitte neu installieren" : local2(listed, listed.description) || listed.source,
      category: local2(listed, listed.category),
      by: local2(listed, listed.author),
      license: listed.license,
      home,
      origin: listed.source,
      logo: programLogo(x)?.link,
      access: legacy ? "" : ((list2) => list2.length ? "Abgeschottet, fragt nach Freigaben: " + list2.length : "Abgeschottet, ohne Freigaben")(listPermissions(listed)),
      words: [x.name, listed.description, listed.category, listed.author],
      installed: !!row,
      legacy,
      version: row?.version,
      bytes: row?.bytes,
      update: !!row && waiting.has(row.id),
      dockable: !!row && start,
      icon: () => catalogIcon(x),
      iconUrl: symbolUrl(x),
      action: row ? legacy ? "Entfernen" : "Öffnen" : "Installieren",
      run: () => row ? legacy ? item.remove() : open(row) : install(guide2),
      details: () => showDetails(item, row || guide2)
    };
    if (row) {
      item.remove = () => job(item.name, async () => {
        if (await removeInstalled(row, context())) {
          waiting.delete(row.id);
          notify(item.name + " entfernt.", 4e3);
        }
      });
      if (!legacy) {
        item.check = (step, list2) => newest(row, step, list2);
        item.refresh = () => job(item.name, async (step) => {
          const done = await newest(row, step);
          notify(done === null ? item.name + " · " + t("Update übersprungen") : item.name + (done ? " wurde aktualisiert." : " ist aktuell."), 5e3);
        });
      }
      item.menu = (x2, y, anchor2) => menu([
        ...legacy ? [] : [menuItem("Öffnen", false, item.run), menuItem("Update prüfen", false, item.refresh)],
        ...item.dockable ? [menuItem(dock2.shows(item.key) ? "Aus der Leiste nehmen" : "In der Leiste zeigen", false, () => dock2.toggle(item.key))] : [],
        ...legacy ? [] : [menuItem("Symbol ändern …", false, () => {
          hideMenu();
          changeIcon(item.key, item.name, () => symbolUrl(row));
        })],
        menuItem("Details", false, item.details),
        ...home ? [menuItem("Quelle öffnen", false, () => window.open(home, "_blank", "noopener,noreferrer"))] : [],
        separator(),
        menuItem("Entfernen", false, item.remove)
      ], x2, y, anchor2);
    }
    return item;
  }
  function items() {
    const used = /* @__PURE__ */ new Set(), own2 = [...rows].reverse().map((row) => {
      const guide2 = guides.find((g) => g.source === row.source && g.name === row.recipe?.name);
      if (guide2) used.add(guide2);
      return extension(guide2, row);
    });
    const all = [...own2, ...guides.filter((g) => !used.has(g)).map((g) => extension(g, null))];
    return [...crafts(), ...all.filter((x) => x.kind === "program"), ...all.filter((x) => x.kind === "module")];
  }
  async function updateAll() {
    const current = items().filter((x) => x.installed && x.check);
    if (!current.length) return;
    await job(t("Updates"), async (step) => {
      const count = { done: 0, skipped: 0, failed: 0 };
      let list2 = null;
      try {
        list2 = await renew();
      } catch {
      }
      if (current.some((x) => x.kind === "craft")) await refreshCrafts().catch(() => {
      });
      for (const { key: key3 } of current) {
        const item = items().find((x) => x.key === key3);
        if (!item) continue;
        step(item.name + " wird geprüft …");
        try {
          const result = await item.check(() => {
          }, list2);
          if (result) count.done++;
          else if (result === null) count.skipped++;
        } catch (error) {
          count.failed++;
          console.warn(item.name, error);
        }
      }
      const parts2 = [[count.done, "aktualisiert"], [count.skipped, "übersprungen"], [count.failed, "fehlgeschlagen"]].filter(([n]) => n).map(([n, word]) => n + " " + t(word));
      notify(parts2.join(" · ") || "Alles ist aktuell.", 7e3);
    });
  }
  function button3(label, fn, cls = "") {
    const el5 = document.createElement("button");
    el5.type = "button";
    el5.className = cls;
    el5.textContent = label;
    el5.onclick = fn;
    return el5;
  }
  function more(item) {
    const el5 = button3("⋯", (event) => {
      const r = el5.getBoundingClientRect();
      item.menu(event.clientX || r.left, event.clientY || r.bottom, el5);
    }, "start-ext-more");
    el5.setAttribute("aria-label", "Aktionen für " + item.name);
    return el5;
  }
  function card(item) {
    const box = document.createElement("div"), main = button3("", item.run, "start-ext-main");
    box.className = "start-ext" + (item.installed ? " installed" : "");
    const label = document.createElement("span"), detail = document.createElement("small");
    label.textContent = item.name;
    detail.textContent = item.update ? "Update verfügbar" : item.detail;
    label.append(detail);
    main.append(item.icon(), label);
    main.title = item.detail;
    box.append(main, button3(item.action, item.run, "win-btn" + (item.installed ? "" : " win-btn-primary")));
    if (item.menu) {
      box.append(more(item));
      box.oncontextmenu = (event) => {
        event.preventDefault();
        item.menu(event.clientX, event.clientY, box.lastChild);
      };
    }
    return box;
  }
  function render2() {
    const all = items(), mine = all.filter((x) => x.installed && x.kind !== "module");
    byId2("start-mine-section").hidden = !mine.length;
    byId2("start-mine").replaceChildren(...mine.map(card));
    renderCreate();
    renderResults();
  }
  const editor = () => guides.find((g) => g.permissions?.apps && g.open?.accept.split(",").some((x) => x.trim() === ".ts"));
  const canCreate = () => rows.some((row) => isProgram(row) && row.recipe.permissions?.apps && row.recipe.open?.accept.split(",").some((x) => x.trim() === ".ts"));
  function renderCreate() {
    const el5 = byId2("create-program"), guide2 = !canCreate() && editor();
    byId2("start-own-row").hidden = !canCreate() && !ownPrograms2().length;
    el5.textContent = guide2 ? nameOf(guide2) + " installieren …" : "✧ Mit KI erstellen";
    el5.title = guide2 ? "Eigene Programme brauchen einen installierten Editor." : "";
  }
  let hits = [], chosen = 0;
  function find(query) {
    const all = [
      ...systems.map((s) => ({ name: s.name, detail: s.tagline, words: [s.tagline], action: "Öffnen", icon: () => Object.assign(document.createElement("img"), { src: s.iconUrl, alt: "" }), run: () => {
        hideMenu();
        openSystem(s.id);
      } })),
      ...ownPrograms2().map((p) => ({ name: p.name, detail: "Eigenes Programm", words: [], action: "Starten", own: true, icon: () => Object.assign(document.createElement("span"), { className: "start-own-icon", textContent: "▶" }), run: p.run })),
      ...items().filter((x) => x.installed)
    ];
    const rank = (x) => {
      const names = [x.name, t(x.name)].map((n) => n.toLowerCase());
      if (names.includes(query)) return 0;
      if (names.some((n) => n.startsWith(query))) return 1;
      if (names.some((n) => n.includes(query))) return 2;
      return [x.detail, t(x.detail || ""), x.by, x.category, ...x.words].some((w) => w?.toLowerCase().includes(query)) ? 3 : 9;
    };
    return all.map((x) => [rank(x), x]).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0] || Number(!!b[1].installed) - Number(!!a[1].installed)).map(([, x]) => x);
  }
  function choose(n) {
    chosen = n;
    results.querySelectorAll("[role=option]").forEach((el5, i) => {
      el5.setAttribute("aria-selected", String(i === n));
      if (i === n) {
        search.setAttribute("aria-activedescendant", el5.id);
        el5.scrollIntoView({ block: "nearest" });
      }
    });
    if (!hits.length) search.removeAttribute("aria-activedescendant");
  }
  function renderResults() {
    const query = search.value.trim().toLowerCase();
    byId2("start-home").hidden = !!query;
    results.hidden = !query;
    search.setAttribute("aria-expanded", String(!!query));
    if (!query) {
      hits = [];
      search.removeAttribute("aria-activedescendant");
      return;
    }
    hits = find(query).slice(0, 40);
    byId2("start-count").textContent = hits.length === 1 ? "1 Treffer" : hits.length + " Treffer";
    byId2("start-empty").hidden = !!hits.length;
    byId2("start-hits").replaceChildren(...hits.map((item, i) => {
      const el5 = document.createElement("div");
      el5.id = "start-hit-" + i;
      el5.className = "start-hit";
      el5.setAttribute("role", "option");
      const label = document.createElement("span"), detail = document.createElement("small"), action2 = document.createElement("span");
      label.textContent = item.name;
      if (item.own) label.translate = false;
      detail.textContent = item.detail || "";
      label.append(detail);
      action2.className = "start-hit-action";
      action2.textContent = item.available === false ? "Details" : item.action;
      el5.append(item.icon(), label, action2);
      el5.onclick = () => item.run();
      el5.onpointermove = () => {
        if (chosen !== i) choose(i);
      };
      if (item.menu) el5.oncontextmenu = (event) => {
        event.preventDefault();
        item.menu(event.clientX, event.clientY, el5);
      };
      return el5;
    }));
    choose(0);
  }
  const clear = () => {
    search.value = "";
    renderResults();
    search.focus();
  };
  search.addEventListener("input", renderResults);
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      event.stopPropagation();
      clear();
      return;
    }
    if (!hits.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      choose((chosen + step + hits.length) % hits.length);
    } else if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      hits[chosen]?.run();
    }
  });
  byId2("start-clear").onclick = clear;
  byId2("start-open-center").onclick = () => {
    const q = search.value.trim();
    hideMenu();
    openCenter2("discover", q);
  };
  async function refresh2() {
    rows = await list();
    render2();
    changed4();
    return rows;
  }
  function renew() {
    return loading ??= catalog().then(
      (next) => {
        guides = next;
        fresh = true;
        problem = "";
        setTimeout(() => {
          fresh = false;
        }, 10 * 6e4);
        return next;
      },
      (error) => {
        problem = error.message;
        throw error;
      }
    ).finally(() => {
      loading = null;
      render2();
      changed4();
    });
  }
  function opened() {
    render2();
    if (!fresh) renew().catch(() => {
    });
  }
  document.addEventListener("desktop-language", () => {
    render2();
    changed4();
  });
  return {
    refresh: refresh2,
    render: render2,
    opened,
    updateAll,
    open,
    items,
    canCreate,
    problem: () => problem,
    loading: () => !guides.length && !problem,
    sample: () => guides.find((g) => g.open),
    installEditor: () => {
      const guide2 = editor();
      return guide2 ? install(guide2) : openCenter2("discover");
    }
  };
}
var byId2;
var init_launcher = __esm({
  "extras/launcher.js"() {
    init_i18n();
    init_recipe();
    init_program_logos();
    init_own_icons();
    init_library();
    byId2 = (id) => document.getElementById(id);
  }
});

// action-plan.js
function cleanText(text3) {
  if (typeof text3 !== "string" || !text3.trim() || text3.length > 16e3 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/u.test(text3))
    throw Error("Ungültiger oder zu langer Text.");
  return text3;
}
function planActions(actions, apps) {
  if (!Array.isArray(actions) || !actions.length || actions.length > 12)
    throw Error("Pro Lauf sind 1 bis 12 Aktionen erlaubt.");
  const result = [];
  for (const item of actions) {
    if (item?.type === "open") {
      const app = apps.find((a) => a.id === item.value);
      if (!app) throw Error("Unbekannte oder nicht installierte App.");
      result.push({ type: "open", id: app.id, label: app.name + " öffnen" });
    } else if (item?.type === "word.create" || item?.type === "word.insert") {
      const text3 = cleanText(item.value);
      result.push({
        type: item.type,
        id: "wordcraft",
        text: text3,
        label: item.type === "word.create" ? "WordCraft · Neues Dokument" : "WordCraft · An der aktuellen Position einfügen"
      });
    } else if (item?.type === "grid.create") {
      const rows = item.value;
      if (!Array.isArray(rows) || !rows.length || rows.length > 200)
        throw Error("Eine Tabelle braucht 1 bis 200 Zeilen.");
      const text3 = cleanText(
        rows.map((row) => {
          if (!Array.isArray(row) || !row.length || row.length > 40) throw Error("Ungültige Spaltenzahl.");
          return row.map((value) => {
            if (Number.isFinite(value)) return String(value);
            if (typeof value !== "string" || /[\t\n\r]/.test(value) || /^\s*[=+@-]/.test(value))
              throw Error("Nur Text und Zahlen ohne Formeln in Tabellen erlaubt.");
            return value;
          }).join("	");
        }).join("\n")
      );
      result.push({ type: item.type, id: "gridcraft", text: text3, label: "GridCraft · Neue Tabelle ab A1" });
    } else throw Error("Diese Aktion ist nicht freigegeben.");
  }
  if (result.reduce((n, r) => n + (r.text?.length || 0), 0) > 24e3) throw Error("Zu viel Text für einen Lauf.");
  return result;
}
var init_action_plan = __esm({
  "action-plan.js"() {
  }
});

// programs.js
var programs_exports = {};
__export(programs_exports, {
  planActions: () => planActions,
  programGuide: () => programGuide,
  setupPrograms: () => setupPrograms
});
function setupPrograms({
  state: state2,
  systems,
  openProgram,
  launchCraftApp: launchCraftApp2,
  launchSystemApp: launchSystemApp2,
  focusWindow: focusWindow2,
  confirm,
  ask
}) {
  let programs = [], running2 = false;
  const list2 = document.getElementById("my-programs");
  const menu = document.getElementById("start-menu");
  const catalog2 = () => [
    ...systems,
    ...state2.catalog.filter((a) => a.webSupported)
  ];
  const available = () => catalog2().filter((a) => a.kind === "system" || state2.installed[a.id]);
  function button3(label, title, fn) {
    const button4 = document.createElement("button");
    button4.type = "button";
    button4.textContent = label;
    button4.title = title;
    button4.setAttribute("aria-label", title);
    button4.onclick = fn;
    return button4;
  }
  function launch2(program2, run) {
    menu.hidePopover?.();
    openProgram(program2, run);
  }
  function render2() {
    list2.replaceChildren(
      ...programs.map((program2) => {
        const row = document.createElement("div");
        row.className = "program-row";
        const play = button3("▶  " + program2.name, program2.name + " starten", () => launch2(program2, true));
        const edit = button3("Bearbeiten", program2.name + " bearbeiten", () => launch2(program2, false));
        const remove2 = button3("×", program2.name + " entfernen", async () => {
          menu.hidePopover?.();
          if (!await confirm(
            "Programm entfernen?",
            "„" + program2.name + "“ aus der lokalen Programmliste entfernen? Separat gespeicherte Dateien bleiben erhalten."
          ))
            return;
          try {
            programs = await changeProgram(program2.name, null, program2.revision);
            render2();
          } catch (e) {
            alert(e.message);
          }
        });
        row.append(play, edit, remove2);
        return row;
      })
    );
  }
  async function refresh2() {
    programs = await savedPrograms();
    render2();
  }
  const entries2 = () => programs.map((program2) => ({ name: program2.name, run: () => launch2(program2, true) }));
  async function save3(name, source) {
    if (typeof source !== "string" || !source.trim() || source.length > 15e4)
      throw Error("Programm leer oder größer als 150.000 Zeichen.");
    const chosen = (await ask("Als Programm speichern", "Name unter Apps → Eigene Programme", name))?.trim();
    if (!chosen) return;
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ._()-]{0,47}$/u.test(chosen))
      throw Error("Wähle einen Namen mit bis zu 48 Zeichen ohne Sonderzeichen.");
    await refresh2();
    const old = programs.find((p) => p.name === chosen);
    if (old && !await confirm("Programm ersetzen?", "Gespeicherte Version von „" + chosen + "“ ersetzen?"))
      return;
    programs = await changeProgram(chosen, source, old?.revision);
    render2();
    return programs[0];
  }
  function windowFor(id) {
    const windows2 = [...state2.windows.values()].filter((w) => w.appId === id);
    if (windows2.length > 1) throw Error("Bitte nur ein Fenster von " + tools[id] + " geöffnet lassen.");
    return windows2[0];
  }
  async function perform(name, actions) {
    if (running2) throw Error("Ein anderes Programm wartet noch auf Freigabe.");
    const plan = planActions(actions, available());
    const m = document.modelContext || navigator.modelContext;
    const native = !!(m?.getTools && m?.executeTool);
    const targets = /* @__PURE__ */ new Map();
    for (const step of plan) {
      if (step.type === "open") continue;
      if (!state2.installed[step.id]) throw Error("Bitte zuerst " + tools[step.id] + " im App-Center installieren.");
      const win = windowFor(step.id);
      if (step.type === "word.insert" && !win && !plan.slice(0, plan.indexOf(step)).some((s) => s.type === "word.create"))
        throw Error("Öffne zuerst ein WordCraft-Dokument.");
      if (win) targets.set(step.id, win);
    }
    const route = native ? "WebMCP" : "Lokale App-Schnittstelle";
    running2 = true;
    try {
      const lines2 = plan.map((step, i) => i + 1 + ". " + step.label + (step.text ? "\n" + step.text : ""));
      if (!await confirm(
        "Programm ausführen?",
        name + " · " + route + "\n\n" + lines2.join("\n\n") + "\n\nNur für diesen Lauf erlauben?"
      ))
        return "Abgebrochen · Keine App-Aktion ausgeführt.";
      const tool = async (name2) => (await m.getTools()).find((t2) => t2.name === name2 && t2.source === window);
      for (const step of plan) {
        const id = step.id;
        let win = windowFor(id);
        if (targets.has(id) && targets.get(id) !== win) throw Error("Zielfenster hat sich geändert.");
        if (win) focusWindow2(win.id);
        else if (native) {
          const launcher2 = await tool("desktop_launch_app");
          if (!launcher2) throw Error("WebMCP-Launcher nicht verfügbar.");
          await m.executeTool(launcher2, { appId: id });
          win = windowFor(id);
        } else if (id.startsWith("sys-")) launchSystemApp2(id);
        else win = await launchCraftApp2(id);
        if (step.type === "open") continue;
        if (!win) throw Error("App konnte nicht geöffnet werden.");
        targets.set(id, win);
        let api, registered;
        for (let i = 0; i < 160; i++) {
          if (windowFor(id) !== win) throw Error("Zielfenster geschlossen.");
          api = win.craft?.api;
          if (api?.execute && (!native || (registered = await tool(id + "_run")))) break;
          await wait2(125);
        }
        if (!api?.execute || native && !registered) throw Error("App noch nicht bereit. Bitte erneut starten.");
        const invoke = async (input) => {
          if (windowFor(id) !== win) throw Error("Zielfenster gewechselt.");
          if (!native)
            return input.action === "uiInspect" ? api.uiInspect() : api.execute(input.command, input.params);
          const data2 = await m.executeTool(registered, input);
          return typeof data2 === "string" ? JSON.parse(data2) : data2;
        };
        const exec = (command, params = {}) => invoke({ action: "execute", command, params });
        const ui = await invoke({ action: "uiInspect" });
        if (ui.dialogs?.length || ui.dialog || ui.message)
          throw Error("Zuerst den Dialog in " + tools[id] + " schließen.");
        if (step.type !== "word.insert") {
          await exec("file.new");
          win.fileToOpen = null;
          win.onHostSave = null;
          win.setTitle(tools[id]);
          if (ui.ui?.backstage || ui.backstage)
            await exec("ui.backstage", id === "wordcraft" ? { value: false } : { page: "close" });
        } else if (ui.ui?.backstage) throw Error("WordCraft im Bearbeitungsmodus öffnen.");
        if (id === "wordcraft") await exec("text.insert", { text: step.text, paragraphs: true });
        else await exec("edit.paste", { at: "A1", text: step.text });
        win.refreshFiles?.();
      }
      return route + " · " + plan.length + (plan.length === 1 ? " Aktion ausgeführt." : " Aktionen ausgeführt.");
    } finally {
      running2 = false;
    }
  }
  return { save: save3, perform, catalog: catalog2, refresh: refresh2, entries: entries2 };
}
var tools, programGuide, wait2;
var init_programs = __esm({
  "programs.js"() {
    init_action_plan();
    init_opfs();
    tools = { wordcraft: "WordCraft", gridcraft: "GridCraft" };
    programGuide = [
      "Generate a complete runnable single-file TypeScript program for K-LANI Desktop. No imports, DOM, filesystem or network. Use export function main(): void { ... }.",
      "The global desktop API queues actions for user confirmation AFTER the program exits. These synchronous methods return void. No reads or arbitrary API calls.",
      "desktop.word.create(text: string) creates a new WordCraft document with plain text. Use this by default for documents.",
      "desktop.word.insert(text: string) types into an already open WordCraft document. Only if explicitly requested.",
      "desktop.grid.create(rows: (string | number)[][]) creates a new GridCraft sheet with literal values. No formulas, tabs or newlines in cells. Calculate in TypeScript.",
      "desktop.open(appId: string) launches an installed app. No need before create(). Max 12 actions. console.log prints to the local output."
    ].join("\n");
    wait2 = (ms) => new Promise((r) => setTimeout(r, ms));
  }
});

// nordlicht.js
var nordlicht_exports = {};
__export(nordlicht_exports, {
  polarLake: () => polarLake
});
function polarLake(canvas, rose) {
  const tau = 2 * Math.PI, { sin, cos, pow } = Math;
  const w = canvas.width, h = canvas.height, shore = Math.floor(h * 0.693);
  const frame = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  let seed = 85432;
  const rand = () => (seed = 16807 * seed % 2147483647) / 2147483647;
  const layer2 = (width = w, height = shore) => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return c.getContext("2d", { willReadFrequently: true });
  };
  const gradient = (c, a, b, colors) => {
    const g = c.createLinearGradient(0, a, 0, b);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  };
  function glow(c, x, y, r, colour) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, colour.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const sky = layer2(), coast = layer2(), delta = layer2(w, h - shore), ctx = layer2();
  sky.fillStyle = gradient(sky, 0, shore, rose ? ["#080e30", "#221946", "#6b346e", "#eb8782", "#ffc586"] : ["#030922", "#071a3a", "#0d3964", "#3168a4", "#ce9faa"]);
  sky.fillRect(0, 0, w, shore);
  const scale = Math.min(w, h);
  glow(sky, w * 0.63, shore, scale * 0.37, rose ? "#ffda9960" : "#beafff61");
  for (let i = 0; i < w * shore / 285; i++) {
    const x = rand() * w, y = rand() * shore * 0.84, r = pow(rand(), 7) * 1.02 + 0.26;
    sky.globalAlpha = (0.4 + rand() * 0.54) * (1 - y / shore);
    sky.fillStyle = rand() < 0.8 ? "#dceaff" : "#ffe5cd";
    sky.beginPath();
    sky.arc(x, y, r, 0, tau);
    sky.fill();
    if (r > 1.17) glow(sky, x, y, r * 5, "#85c5ff77");
  }
  sky.globalAlpha = 1;
  const mx = w * 0.808, my = h * 0.216, mr = scale * 0.026;
  glow(sky, mx, my, mr * 5, "#a2d4ff39");
  glow(sky, mx, my, mr * 1.6, "#ffe9cc44");
  const moon = layer2(Math.ceil(mr * 3), Math.ceil(mr * 3));
  moon.fillStyle = "#ffefd6";
  moon.beginPath();
  moon.arc(mr * 1.5, mr * 1.5, mr, 0, tau);
  moon.fill();
  moon.globalCompositeOperation = "destination-out";
  moon.beginPath();
  moon.arc(mr * 1.19, mr * 1.2, mr, 0, tau);
  moon.fill();
  sky.drawImage(moon.canvas, mx - 1.5 * mr, my - 1.5 * mr);
  function ridge(profile, rough) {
    const y = new Float32Array(w + 1);
    function edge(a, b) {
      if (b - a < 2) return;
      const m = a + b >> 1;
      y[m] = (y[a] + y[b]) * 0.5 + (rand() - 0.5) * rough * pow((b - a) / w, 0.81) * h;
      edge(a, m);
      edge(m, b);
    }
    const xx = (i) => Math.round(profile[i][0] * w);
    profile.forEach((pt, i) => {
      y[xx(i)] = pt[1] * h;
      if (i) edge(xx(i - 1), xx(i));
    });
    return y;
  }
  function mountain(profile, high, low, lit, rough) {
    const ys = ridge(profile, rough);
    const top = Math.min(...ys);
    coast.fillStyle = gradient(coast, top, shore, [high, low]);
    coast.beginPath();
    coast.moveTo(0, shore);
    for (let x = 0; x < w; x++) coast.lineTo(x, ys[x]);
    coast.lineTo(w, shore);
    coast.closePath();
    coast.fill();
    if (lit) {
      coast.save();
      coast.clip();
      const depth = shore - top;
      for (let x = 1; x < w; x++) {
        const slope = (ys[Math.min(x + 5, w)] - ys[Math.max(x - 5, 0)]) / 10;
        const ice = Math.max(0, 1 - (ys[x] - top) / (0.64 * depth));
        const side = x < w * 0.55 ? 1 : -1;
        const len = (0.07 + 0.45 * ice) * depth * (0.38 + 0.35 * rand() + 0.17 * sin(x * 0.13) + 0.1 * sin(x * 0.35));
        coast.globalAlpha = Math.min(0.92, (0.06 + Math.max(0, side * slope)) * (0.13 + 0.45 * ice));
        coast.fillStyle = lit;
        coast.beginPath();
        coast.moveTo(x, ys[x] - 0.8);
        coast.lineTo(x + 2, ys[x + 1] - 0.8);
        for (let i = 1; i <= 5; i++) {
          const drop2 = len * i / 5;
          coast.lineTo(x - side * drop2 * (0.52 + 0.16 * sin(0.052 * x + i * 0.85) + 0.13 * rand()), ys[x] + drop2);
        }
        coast.fill();
      }
      coast.restore();
    }
    return ys;
  }
  mountain(
    [[0, 0.43], [0.17, 0.54], [0.28, 0.445], [0.41, 0.56], [0.49, 0.505], [0.59, 0.589], [0.73, 0.45], [0.8, 0.52], [1, 0.398]],
    rose ? "#a75477" : "#586496",
    rose ? "#ffb582" : "#e0adb6",
    "#ffe8d9",
    0.48
  );
  mountain(
    [[0, 0.487], [0.09, 0.42], [0.153, 0.467], [0.18, 0.44], [0.36, 0.584], [0.45, 0.54], [0.56, 0.64], [0.71, 0.548], [0.825, 0.42], [0.89, 0.48], [1, 0.37]],
    rose ? "#533166" : "#1a3762",
    rose ? "#ac627e" : "#758cbe",
    rose ? "#ffd3ac" : "#c6daff",
    0.53
  );
  mountain(
    [[0, 0.49], [0.15, 0.554], [0.3, 0.62], [0.46, 0.65], [0.55, 0.666], [0.7, 0.636], [0.86, 0.55], [1, 0.5]],
    rose ? "#38234c" : "#152950",
    rose ? "#69346a" : "#3c5a88",
    null,
    0.25
  );
  const slopes = mountain(
    [[0, 0.53], [0.08, 0.57], [0.2, 0.608], [0.38, 0.68], [0.5, 0.69], [0.63, 0.678], [0.8, 0.638], [0.95, 0.58], [1, 0.54]],
    "#091834",
    rose ? "#371e42" : "#152f53",
    null,
    0.16
  );
  function pine(c, x, y, size, ink) {
    c.fillStyle = ink;
    c.fillRect(x - size * 0.014, y - size, size * 0.028, size);
    for (let i = 0; i < 12; i++) {
      const span = size * (0.018 + i * 0.014) * (0.66 + rand() * 0.52), t2 = y - size + i * size * 0.062;
      c.beginPath();
      c.moveTo(x, t2);
      c.lineTo(x - span, t2 + size * 0.22);
      c.lineTo(x, t2 + size * 0.17);
      c.lineTo(x + span, t2 + size * 0.21);
      c.fill();
    }
  }
  for (let x = 0; x < w; x += 1 + rand() * 2) pine(coast, x, slopes[Math.floor(x)] + 1, 2 + rand() * h * 0.018 * Math.abs(x / w - 0.5) * 2, "#0d203c");
  for (let i = 0; i < 108; i++) {
    const x = (i < 72 ? 0.722 : 0.28) * w + (rand() + rand() - 1) * 0.095 * w;
    const y = shore - rand() * Math.max(1, shore - slopes[Math.floor(x)]) * 0.47;
    const r = rand() * 1.12 + 0.32;
    glow(coast, x, y, 6 * r, "#ff934848");
    coast.fillStyle = i % 3 ? "#ffc181" : "#ffedcb";
    coast.fillRect(x, y, r * 1.4, r);
  }
  for (const side of [0, 1]) {
    const limit = w * (side ? 0.19 : 0.25);
    for (let x = 0; x < limit; x++) {
      const u = x / limit, px = side ? w - x - 1 : x, y = h * (0.042 + 0.14 * pow(1 - u, 1.3) + 8e-3 * sin(12 * u + side));
      const size = (1 - u) * (0.03 + 0.14 * rand()) * h;
      const ink = "#050f24";
      coast.fillStyle = ink;
      coast.fillRect(px, shore - y * 0.32, 1, y * 0.32);
      if (rand() < 0.38) pine(coast, px, shore - y * 0.15, size, ink);
    }
  }
  function curtain(base2, mid, tip) {
    const tex = layer2(1, 400);
    const g = tex.createLinearGradient(0, 0, 0, 400);
    for (const [at, col] of [[0, tip + "00"], [0.32, tip + "22"], [0.58, mid + "55"], [0.75, mid + "97"], [0.85, base2 + "d5"], [0.87, base2 + "98"], [0.89, base2 + "32"], [0.96, mid + "08"], [1, mid + "00"]]) g.addColorStop(at, col);
    tex.fillStyle = g;
    tex.fillRect(0, 0, 1, 400);
    const data3 = tex.getImageData(0, 0, 1, 400).data;
    const rgb = new Float32Array(data3.length);
    for (let i = 0; i < rgb.length; i += 4) for (let k = 0; k < 3; k++) rgb[i + k] = data3[i + k] * data3[i + 3] / 255;
    return rgb;
  }
  const emerald = rose ? curtain("#ffb183", "#ec4469", "#eb4ace") : curtain("#48ff81", "#04ed75", "#0886be");
  const violet = rose ? curtain("#fe5e99", "#c337a3", "#873aff") : curtain("#61acfa", "#7843e2", "#8a26bf");
  const lake = h - shore;
  delta.fillStyle = gradient(delta, 0, lake, ["#030f2636", "#04142f8c", "#021026ec"]);
  delta.fillRect(0, 0, w, lake);
  for (let i = 0; i < w * lake / 26; i++) {
    const x = rand() * w, y = rand() * lake, s = y / lake;
    delta.fillStyle = rand() < 0.6 ? "#010b222e" : "#89cdff0f";
    delta.fillRect(x, y, rand() * (2 + 28 * s), 0.3 + rand());
  }
  const skyPixels = sky.getImageData(0, 0, w, shore), skyBase = skyPixels.data.slice();
  const data2 = skyPixels.data;
  return function draw2(seconds) {
    const t2 = seconds * 0.16;
    data2.set(skyBase);
    for (let k = 0; k < 3; k++) {
      const colors = k === 1 ? emerald : violet;
      for (let x = 0; x < w; x++) {
        const u = x / w, a = u * 9 + 1.6 * k + 0.54 * sin(t2 * 0.71 + k);
        const fold = sin(a + 0.48 * sin(2 * a + t2) + 0.13 * sin(5 * a - t2));
        const edge = 0.326 + 0.056 * k + 0.085 * fold + 0.027 * sin(2 * a + t2 * 0.5) + 0.058 * sin(6 * u - 1.4 + t2 * 0.6) + 0.02 * sin(18 * u + t2 * 1.3);
        const length = (0.37 + 0.14 * sin(6 * u + 2 * k + t2) + 0.035 * sin(a * 8 - t2 * 2) + 0.052 * pow(sin(x * 19.42 + k), 2)) * h;
        const strands = 0.77 + 0.09 * sin(72 * a + 5 * t2) + 0.1 * cos(17 * a - 2 * t2) + 0.04 * cos(219 * a + t2);
        const density = (0.57 + 0.36 * cos(1.48 * a + t2) + 0.07 * sin(19 * a + t2)) * (k === 1 ? 1.12 : 0.64);
        const light = density * strands, top = edge * h - 0.86 * length;
        const end = Math.min(shore, top + length), step = 400 / length;
        for (let y = Math.max(0, Math.ceil(top)), i = (y * w + x) * 4; y < end; y++, i += w * 4) {
          const j = Math.floor((y - top) * step) * 4;
          data2[i] += colors[j] * light;
          data2[i + 1] += colors[j + 1] * light;
          data2[i + 2] += colors[j + 2] * light;
        }
      }
    }
    ctx.putImageData(skyPixels, 0, 0);
    ctx.drawImage(coast.canvas, 0, 0);
    frame.drawImage(ctx.canvas, 0, 0);
    for (let y = 0; y < lake; y++) {
      const v = y / lake, swell = sin(y * 11.47 + t2 * 2) + sin(y * 2.7 - t2 * 1.5) + 0.4 * sin(y * 82.4);
      const sy = Math.min(shore - 1, Math.floor(shore - y * 1.34 + swell * (1 + v * 5)));
      const dx = swell * (0.6 + 7 * v);
      frame.drawImage(ctx.canvas, 0, sy, w, 1, -17 + dx, shore + y, w + 34, 1);
    }
    frame.drawImage(delta.canvas, 0, shore);
  };
}
var init_nordlicht = __esm({
  "nordlicht.js"() {
  }
});

// desktop.js
init_i18n();
init_version();
init_network();

// access.js
init_browser();
init_workspace();
var ICONS = {
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3",
  link: "M9 15 15 9M10.5 6.5 13 4a5 5 0 0 1 7 7l-2.5 2.5M13.5 17.5 11 20a5 5 0 0 1-7-7l2.5-2.5",
  agent: "M10 3c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8ZM19 2v5m-2.5-2.5h5",
  shield: "M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6Z"
};
var SLASH = "M3 3 21 21";
function icon(name, crossed = false) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of crossed ? [ICONS[name], SLASH] : [ICONS[name]]) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}
function node(tag, className, text3) {
  const el5 = document.createElement(tag);
  if (className) el5.className = className;
  if (text3) el5.textContent = text3;
  return el5;
}
var speech = window.SpeechRecognition || window.webkitSpeechRecognition;
var apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && /^Apple/.test(navigator.vendor);
var standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
var agents = typeof (document.modelContext || navigator.modelContext)?.registerTool === "function";
var ABILITIES = [
  ["Ordner auf dem Gerät verbinden", workspace.supported, "Geht in Chrome und Edge."],
  ["Spracheingabe", !!speech, "Geht in Chrome, Edge und Safari, in Firefox ab Version 160 am Computer."],
  [
    "Spracheingabe ohne Anbieter, nur auf dem Gerät",
    typeof speech?.available === "function" && "processLocally" in speech.prototype,
    "Geht in aktuellen Versionen von Chrome und Firefox am Computer."
  ],
  ["Als App installieren", standalone || apple || "onbeforeinstallprompt" in window, "Geht in Chrome, Edge und Safari."],
  ["Start ohne Internet", "serviceWorker" in navigator && "caches" in window, "Geht in allen aktuellen Browsern, aber oft nicht im privaten Fenster."],
  ["Werkzeuge für KI-Agenten (WebMCP)", agents, "Geht bisher nur in Chrome mit eingeschalteter WebMCP-Vorschau."]
];
function guide() {
  if (apple) return [
    "Auf dem Mac: Öffne in Safari „Einstellungen“, dann „Websites“ und „Mikrofon“.",
    "Auf iPhone und iPad: Öffne das Seitenmenü neben der Adresse und dann die Website-Einstellungen.",
    "Stelle das Mikrofon für desktop.k-lani.com auf „Ablehnen“."
  ];
  if (/Firefox\//.test(navigator.userAgent)) return [
    "Klicke links neben der Adresse auf das Symbol für die Berechtigungen.",
    "Entferne dort die Erlaubnis für das Mikrofon."
  ];
  return [
    standalone ? "Öffne oben im App-Fenster das Menü mit den drei Punkten und dann die App-Info." : "Klicke links neben der Adresse auf das Symbol für die Website-Informationen.",
    "Öffne „Website-Einstellungen“.",
    "Stelle „Dateibearbeitung“, „Mikrofon“ und den Zugriff auf das lokale Netzwerk auf „Blockieren“. Einzelne Ordner kannst du dort auch entfernen."
  ];
}
function setupAccess({ detachFolder, folderChanged: folderChanged2, agentTools, setAgents }) {
  const byId4 = (id) => document.getElementById(id);
  const trigger = byId4("access-trigger"), panel2 = byId4("access"), rows = byId4("access-rows");
  const voice = byId4("voice-trigger");
  let microphone = "", linked = false, problem = "";
  byId4("access-abilities").replaceChildren(...ABILITIES.map(([name, works, where]) => {
    const row2 = node("div", "access-row" + (works ? "" : " is-missing")), text3 = node("div");
    const mark = node("span", "access-mark", works ? "✓" : "✕");
    mark.setAttribute("role", "img");
    mark.setAttribute("aria-label", works ? "Verfügbar" : "Nicht verfügbar");
    text3.append(node("b", "", name));
    if (!works) text3.append(node("span", "", where));
    row2.append(mark, text3);
    return row2;
  }));
  byId4("access-guide").replaceChildren(...guide().map((step) => node("li", "", step)));
  voice.classList.toggle("is-missing", !speech);
  let outdated = false;
  browserState().then((browser) => {
    if (!browser) return;
    const { name, version, state: state2, latest, how: how2 } = browser, el5 = node("div", "access-row"), text3 = node("div");
    outdated = state2 === "old";
    const title = node("b", "", name + " " + version);
    title.translate = false;
    el5.append(node("span", "access-mark" + (outdated ? " is-old" : ""), outdated ? "!" : "✓"), text3);
    text3.append(title, node("span", "", state2 === "current" ? "Auf dem aktuellen Stand." : state2 === "new" ? "Die nächste Version ist gerade erschienen: " + latest : "Veraltet, aktuell ist " + latest + ". Alte Versionen haben oft bekannte Sicherheitslücken."));
    if (state2 !== "current") text3.append(node("span", "access-how", "So aktualisierst du:"), node("span", "", how2));
    byId4("access-browser").replaceChildren(el5);
    byId4("access-browser").hidden = false;
    render2();
  });
  function row(name, live, title, detail, ...actions) {
    const el5 = node("div", "access-row" + (live ? " is-live" : "")), text3 = node("div");
    el5.dataset.kind = name;
    text3.append(node("b", "", title), node("span", "", detail));
    const buttons = node("div", "access-actions");
    buttons.append(...actions.map(([label, run]) => {
      const button3 = node("button", "win-btn", label);
      button3.type = "button";
      button3.onclick = async () => {
        problem = "";
        try {
          if (await run() === false) problem = "Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.";
        } catch (error) {
          if (error.name !== "AbortError") problem = "Das hat nicht geklappt. Bitte versuche es erneut.";
        }
        render2();
      };
      return button3;
    }));
    el5.append(icon(name), text3);
    if (actions.length) el5.append(buttons);
    return el5;
  }
  const openGuide = () => {
    byId4("access-more").open = true;
    byId4("access-more").scrollIntoView({ block: "nearest" });
  };
  const mirrors = /* @__PURE__ */ new Map();
  function mirror(el5) {
    const live = [...rows.children].filter((item) => item.classList.contains("is-live") && mirrors.get(el5)(item.dataset.kind));
    el5.replaceChildren(...live.map((item, i) => {
      const copy = item.cloneNode(true);
      copy.querySelector("div").append(" ", node("span", "access-note", mirrors.get(el5)(item.dataset.kind)));
      copy.querySelectorAll("button").forEach((button3, n) => {
        const original = item.querySelectorAll("button")[n];
        button3.onclick = () => {
          if (item.dataset.kind === "mic") trigger.click();
          original.click();
        };
      });
      return copy;
    }));
    if (!live.length) el5.append(node("p", "", "Nichts. Kein Ordner, kein Mikrofon, kein K-LANI Link."));
  }
  function show(el5, note2) {
    mirrors.set(el5, (kind) => kind === "agent" ? "" : note2(kind));
    const update = () => mirror(el5);
    update();
    return update;
  }
  function render2() {
    const { active, saved, supported } = workspace;
    const list2 = [];
    if (active) list2.push(row("folder", true, active.name, "Lesen und Schreiben in diesem Ordner auf deinem Gerät, samt Unterordnern.", ["Trennen", detachFolder]));
    else if (saved) list2.push(row(
      "folder",
      false,
      saved.name,
      "Ordner gemerkt, zurzeit ohne Zugriff.",
      ["Erneut verbinden", async () => await workspace.reconnect() && folderChanged2()],
      ["Vergessen", detachFolder]
    ));
    else list2.push(row(
      "folder",
      false,
      "Ordner",
      supported ? "Kein Ordner auf deinem Gerät verbunden." : "Dieser Browser kann keine Ordner verbinden. Geht in Chrome und Edge.",
      ...supported ? [["Ordner verbinden", async () => await workspace.choose() && folderChanged2()]] : []
    ));
    list2.push(row(
      "mic",
      microphone === "granted",
      "Mikrofon",
      microphone === "granted" ? "Erlaubt. Der Desktop hört nur zu, während du diktierst." : microphone === "denied" ? "Im Browser gesperrt." : speech ? "Der Browser fragt beim ersten Diktat." : "Dieser Browser bietet keine Spracheingabe.",
      ...microphone === "granted" ? [["So abschalten", openGuide]] : []
    ));
    list2.push(row(
      "link",
      linked,
      "K-LANI Link",
      linked ? "Verbunden mit dem Programm auf diesem Rechner (127.0.0.1)." : "Nicht mit einem Programm auf diesem Rechner verbunden.",
      ...linked ? [["Trennen", () => byId4("ai-disconnect").click()]] : []
    ));
    const tools2 = agentTools();
    if (agents) list2.push(row(
      "agent",
      tools2 > 0,
      "KI-Agent des Browsers",
      tools2 > 0 ? "Eingeschaltet. Er darf Dateien im Browserspeicher lesen und schreiben, Programme starten, Craft-Apps installieren, entfernen und steuern." : "Ausgeschaltet. Nach dem Einschalten darf er Dateien im Browserspeicher lesen und schreiben, Programme starten, Craft-Apps installieren, entfernen und steuern.",
      tools2 > 0 ? ["Ausschalten", () => setAgents(false)] : ["Einschalten", () => setAgents(true)]
    ));
    if (active || saved) list2[0].querySelector("b").translate = false;
    rows.replaceChildren(...list2);
    for (const el5 of mirrors.keys()) el5.isConnected ? mirror(el5) : mirrors.delete(el5);
    byId4("access-problem").textContent = problem;
    byId4("access-problem").hidden = !problem;
    const chips = [];
    const chip = (name, className, label, text3) => {
      const el5 = node("span", "access-chip " + className);
      el5.append(icon(name, className === "is-missing"));
      if (text3) {
        const title = node("span", "access-name", text3);
        title.translate = false;
        el5.append(title);
      }
      el5.title = label;
      chips.push(el5);
    };
    if (active) chip("folder", "is-live", "Zugriff auf einen Ordner deines Geräts", active.name);
    if (linked) chip("link", "is-live", "K-LANI Link ist verbunden");
    if (microphone === "granted") chip("mic", "is-live", "Mikrofon ist erlaubt");
    if (saved && !active) chip("folder", "is-waiting", "Ordner gemerkt, zurzeit ohne Zugriff.");
    if (!supported) chip("folder", "is-missing", "Dieser Browser kann keine Ordner verbinden. Geht in Chrome und Edge.");
    if (outdated) chip("shield", "is-waiting", "Dein Browser ist veraltet. Bitte aktualisieren.");
    if (!chips.length) chip("shield", "", "Kein Ordner, kein Mikrofon und kein K-LANI Link freigegeben");
    trigger.replaceChildren(...chips);
  }
  async function check() {
    if (await workspace.verify()) await folderChanged2();
    render2();
  }
  navigator.permissions?.query({ name: "microphone" }).then((status) => {
    const update = () => {
      microphone = status.state;
      render2();
    };
    status.onchange = update;
    update();
  }).catch(() => {
  });
  document.addEventListener("desktop-access", render2);
  document.addEventListener("desktop-link", (event) => {
    linked = event.detail;
    render2();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check().catch(() => {
    });
  });
  panel2.addEventListener("toggle", (event) => {
    if (event.newState === "open") check().catch(() => {
    });
    else {
      problem = "";
      byId4("access-more").open = false;
    }
  });
  render2();
  return { show };
}

// assistant.js
var endpoint = "http://127.0.0.1:24249";
var LINK_PROTOCOL = 1;
function checkProtocol(result) {
  if (result?.protocol === LINK_PROTOCOL) return;
  throw Error(
    typeof result?.protocol === "number" && result.protocol > LINK_PROTOCOL ? "Der Adapter ist neuer als dieser Desktop. Seite neu laden oder einen passenden Adapter verwenden." : "Der Adapter ist zu alt. Bitte die aktuelle Version von k-lani-link verwenden."
  );
}
function setupAssistant({ state: state2, focusWindow: focusWindow2, launchCraftApp: launchCraftApp2, installAppById: installAppById2 }) {
  const get2 = (id) => document.getElementById("ai-" + id);
  const dialog = get2("dialog"), code = get2("code"), prompt = get2("prompt"), draft = get2("draft"), model = get2("model"), status = get2("status");
  let codeTarget = null;
  let session = "", controller = null, target = null;
  function wordWindow() {
    const windows2 = [...state2.windows.values()].filter((w) => w.appId === "wordcraft");
    if (windows2.length > 1) throw Error("Bitte nur ein WordCraft-Fenster geöffnet lassen.");
    return windows2[0];
  }
  async function call(path, secret, body, signal) {
    const r = await fetch(endpoint + path, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal,
      headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (r.status === 401) {
      session = "";
      throw Error("Kopplung ungültig oder abgelaufen. Adapter neu starten.");
    }
    if (!r.ok) throw Error("Keine Antwort vom Modell. Prüfe die Verbindung in k-lani-link.");
    return r.json();
  }
  function update() {
    const busy = !!controller;
    document.dispatchEvent(new CustomEvent("desktop-link", { detail: !!session }));
    get2("pairing").hidden = !!session;
    get2("connected").hidden = !session;
    get2("pair").disabled = busy || !code.value.trim();
    get2("send").disabled = busy || !session || !prompt.value.trim();
    get2("insert").disabled = busy || !draft.value.trim();
    get2("insert").textContent = codeTarget ? codeTarget.program ? "Im Editor öffnen" : codeTarget.selection ? "Auswahl ersetzen" : "Code übernehmen" : target ? "In WordCraft einfügen" : "WordCraft starten";
    get2("share").disabled = busy;
    get2("cancel").hidden = !busy;
    for (const input of [prompt, model, draft, code, get2("target")]) input.disabled = busy;
  }
  async function run(task) {
    if (controller) return;
    const current = controller = new AbortController();
    update();
    try {
      await task(current.signal);
    } catch (e) {
      status.textContent = current.signal.aborted ? "Abgebrochen." : e instanceof TypeError ? "Adapter nicht erreichbar. Starte link-adapter.mjs und erlaube den lokalen Netzwerkzugriff." : e.message;
    } finally {
      if (controller === current) controller = null;
      update();
    }
  }
  const wordPlaceholder = prompt.placeholder;
  function configure(context) {
    codeTarget = context;
    get2("context").hidden = !context || !!context.program;
    get2("program-info").hidden = !context?.program;
    get2("send").textContent = context?.program ? "Programm erstellen" : "Entwurf erstellen";
    get2("target").hidden = get2("target-label").hidden = !!context;
    get2("share").checked = false;
    get2("source").textContent = context?.text || "";
    prompt.placeholder = context ? "Was soll der Code machen?" : wordPlaceholder;
    get2("title").textContent = context ? "K-LANI Link · " + context.name : "K-LANI Link";
  }
  let previousDraft;
  get2("trigger").onclick = () => {
    configure(null);
    target = null;
    try {
      target = wordWindow();
    } catch (e) {
      status.textContent = e.message;
    }
    const dest = get2("target");
    dest.value = "new";
    dest.options[1].disabled = !target;
    dest.options[1].textContent = target ? target.title : "Kein Dokument geöffnet";
    if (!session) status.textContent = "Modell verbinden oder einen eigenen Entwurf einfügen.";
    if (session) status.textContent = "Verbunden · Nur der Auftrag wird gesendet.";
    update();
    dialog.showModal();
  };
  code.oninput = prompt.oninput = draft.oninput = update;
  get2("pair").onclick = () => run(async (signal) => {
    status.textContent = "Frage verfügbare Modelle ab …";
    const result = await call("/pair", code.value.trim(), {}, signal);
    if (signal.aborted) return;
    checkProtocol(result);
    session = result.token;
    code.value = "";
    model.replaceChildren(...result.models.map((id) => new Option(id, id)));
    status.textContent = "Verbunden · Nur der Auftrag wird gesendet.";
    get2("connected").hidden = false;
  });
  get2("disconnect").onclick = () => {
    controller?.abort();
    if (session) call("/disconnect", session, {}).catch(() => {
    });
    session = "";
    previousDraft = null;
    model.replaceChildren();
    prompt.value = draft.value = "";
    status.textContent = "Verbindung getrennt.";
    update();
  };
  get2("cancel").onclick = () => controller?.abort();
  get2("send").onclick = () => run(async (signal) => {
    status.textContent = "Das Modell schreibt …";
    let instruction = prompt.value;
    if (codeTarget) {
      instruction = "Return only " + codeTarget.language + " code without Markdown fences. " + (codeTarget.selection ? "Replace only the selected snippet. " : "Return a complete single file. ") + instruction;
      if (codeTarget.guide) instruction = codeTarget.guide + "\n" + instruction;
      if (get2("share").checked) instruction += "\n\nSource:\n" + codeTarget.text;
    }
    if (instruction.length > 1e4)
      throw Error("Auftrag und Quelltext sind zu lang. Bitte eine kleinere Auswahl verwenden.");
    const result = await call("/draft", session, { model: model.value, prompt: instruction }, signal);
    if (signal.aborted) return;
    draft.value = codeTarget ? result.text.replace(/^\s*```[^\n]*\n([\s\S]*?)\n```\s*$/, "$1") : result.text;
    status.textContent = "Entwurf prüfen und bei Bedarf bearbeiten.";
  });
  get2("insert").onclick = () => run(async (signal) => {
    if (codeTarget) {
      codeTarget.apply(draft.value);
      dialog.close();
      return;
    }
    const m = document.modelContext || navigator.modelContext;
    const newDocument = get2("target").value === "new";
    const win = wordWindow();
    if (target && win !== target) throw Error("Das Zielfenster hat sich geändert. Bitte erneut öffnen.");
    if (!win) {
      dialog.close();
      if (state2.installed.wordcraft) await launchCraftApp2("wordcraft");
      else await installAppById2("wordcraft", { autoLaunch: true });
      target = wordWindow();
      if (target) {
        get2("target").value = "new";
        get2("target").options[1].disabled = false;
        get2("target").options[1].textContent = target.title;
        status.textContent = "Sobald WordCraft bereit ist, das Einfügen bestätigen.";
        dialog.showModal();
      }
      return;
    }
    const native = m?.getTools && m?.executeTool;
    const tool = native && (await m.getTools()).find((t2) => t2.name === "wordcraft_run" && t2.source === window);
    const api = win.craft?.api;
    if (!api?.execute || native && !tool)
      throw Error("WordCraft ist noch nicht bereit. Bitte erneut versuchen.");
    const invoke = async (input) => {
      if (signal.aborted || wordWindow() !== win) throw Error("Ziel nicht mehr verfügbar.");
      if (!tool) return input.action === "uiInspect" ? api.uiInspect() : api.execute(input.command, input.params);
      const result = await m.executeTool(tool, input, { signal });
      return typeof result === "string" ? JSON.parse(result) : result;
    };
    const ui = await invoke({ action: "uiInspect" });
    if (ui.dialogs?.length) throw Error("Schließe zunächst den Dialog in WordCraft.");
    const execute = (command, params = {}) => invoke({ action: "execute", command, params });
    if (newDocument) {
      await execute("file.new");
      win.fileToOpen = null;
      win.onHostSave = null;
      win.setTitle("WordCraft");
    } else if (ui.ui?.backstage) throw Error("Öffne erst das Dokument im Editor oder wähle „Neues Dokument“.");
    if (ui.ui?.backstage) await execute("ui.backstage", { value: false });
    await execute("text.insert", { text: draft.value, paragraphs: true });
    win.refreshFiles?.();
    draft.value = prompt.value = "";
    focusWindow2(win.id);
    dialog.close();
    win.iframe.focus();
  });
  get2("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (!dialog.open) controller?.abort();
    if (codeTarget && !dialog.open) {
      codeTarget.cancel?.();
      [prompt.value, draft.value] = previousDraft || ["", ""];
      previousDraft = null;
      configure(null);
    }
    code.value = "";
  };
  window.addEventListener("pagehide", () => {
    controller?.abort();
    session = "";
    previousDraft = null;
    code.value = prompt.value = draft.value = "";
  });
  return (context) => {
    if (controller || dialog.open) return false;
    previousDraft = [prompt.value, draft.value];
    configure(context);
    get2("share-label").textContent = (context.selection ? "Auswahl" : "Datei") + " mitsenden · " + context.text.length + " Zeichen";
    prompt.value = draft.value = "";
    if (context.program) {
      get2("title").textContent = "KI-Programm erstellen";
      prompt.placeholder = "Erstelle einen Wochenbericht mit dem heutigen Datum in WordCraft.";
      status.textContent = "Dein Auftrag wird mit der Beschreibung der erlaubten Aktionen und den öffentlichen App-IDs gesendet.";
    } else status.textContent = "Quelltext wird nur bei gesetztem Häkchen übertragen.";
    update();
    dialog.showModal();
    if (session) prompt.focus();
  };
}

// desktop.js
init_storage();

// field-target.js
function spacing(before, text3, after = "") {
  const left = before && !/[\s(„«\[\-\/]$/u.test(before) && !/^[\s.,;:!?…)\]]/u.test(text3) ? " " : "";
  const right = after && /^[\p{L}\p{N}]/u.test(after) && !/\s$/u.test(text3) ? " " : "";
  return left + text3 + right;
}
function fieldTarget(field2) {
  if (!field2?.matches || !field2.getClientRects().length || field2.closest("[inert]")) return null;
  if (field2.matches("input,textarea") && (field2.matches("#ai-code, [readonly], [disabled]") || !field2.matches(
    'textarea,input[type="text"],input:not([type]),input[type="search"],input[type="tel"],input[type="url"]'
  ) || /password|one-time-code|cc-/.test(field2.autocomplete)))
    return null;
  const doc = field2.ownerDocument;
  const valid2 = () => field2.isConnected && !field2.disabled && !field2.readOnly && field2.getClientRects().length > 0 && doc.activeElement === field2;
  const label = field2.closest(".notes-shell") ? "Notizen" : field2.getAttribute("aria-label") || "Textfeld";
  if (field2.matches("textarea,input") && field2.selectionStart != null) {
    const from = field2.selectionStart, to = field2.selectionEnd;
    return {
      label,
      valid: valid2,
      restore() {
        if (field2.isConnected) this.focus();
      },
      focus() {
        field2.focus({ preventScroll: true });
        field2.setSelectionRange(from, to);
      },
      write(text3) {
        if (!valid2()) throw Error("Textfeld nicht mehr aktiv.");
        const start = field2.selectionStart, end = field2.selectionEnd;
        const phrase = spacing(field2.value.slice(0, start), text3, field2.value.slice(end));
        if (field2.maxLength >= 0 && field2.value.length - (end - start) + phrase.length > field2.maxLength)
          throw Error("Das Textfeld ist voll.");
        if (!doc.execCommand?.("insertText", false, phrase)) {
          field2.setRangeText(phrase, start, end, "end");
          field2.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    };
  }
  if (field2.isContentEditable) {
    const selection = doc.getSelection();
    if (!selection?.rangeCount || !field2.contains(selection.anchorNode)) return null;
    const range = selection.getRangeAt(0).cloneRange();
    let previous = "";
    return {
      label,
      valid: valid2,
      restore() {
        if (field2.isConnected) this.focus();
      },
      focus() {
        field2.focus({ preventScroll: true });
        selection.removeAllRanges();
        selection.addRange(range);
      },
      write(text3) {
        if (!valid2() || !field2.contains(selection.anchorNode) || !doc.execCommand("insertText", false, spacing(previous, text3)))
          throw Error("Text konnte nicht eingefügt werden.");
        previous = text3;
      }
    };
  }
  return null;
}

// dictation.js
function readSpeech(results, committed) {
  const finals = [], interim = [];
  for (let i = committed; i < results.length; i++) {
    const result = results[i];
    const text3 = result[0].transcript.trim();
    if (result.isFinal && i === committed + finals.length) finals.push(text3);
    else interim.push(text3);
  }
  return { count: committed + finals.length, text: finals.filter(Boolean).join(" "), interim: interim.join(" ") };
}
function dictationTarget(state2, insertWord, fallbackEl = null) {
  const active = document.activeElement;
  const frame = active?.matches("iframe.win-iframe") ? active : null;
  const win = frame ? [...state2.windows.values()].find((w) => w.iframe === frame) : state2.windows.get(state2.focusedWinId);
  const isWord = win?.appId === "wordcraft" && !win.el.classList.contains("is-minimized");
  if (isWord && (frame || active === document.body || active?.closest(".win-titlebar,.craft-file-page,#voice-trigger"))) {
    const api = win.craft?.api;
    if (!api?.execute) return null;
    const valid2 = () => state2.windows.get(win.id) === win && !win.el.classList.contains("is-minimized") && win.craft.api === api && document.activeElement === win.iframe;
    let previous = "", documentId;
    return {
      label: "WordCraft",
      async focus() {
        win.iframe.focus();
        const info = await api.uiInspect();
        if (info.dialogs?.length || !valid2()) throw Error("Wähle die Schreibposition im WordCraft-Dokument.");
        documentId = info.document;
      },
      valid: valid2,
      async write(text3) {
        const info = await api.uiInspect();
        if (!valid2() || info.document !== documentId || info.dialogs?.length)
          throw Error("Das Dokument hat sich geändert. Diktat beendet.");
        await insertWord(win, spacing(previous, text3));
        if (!previous) documentId = (await api.uiInspect()).document;
        previous = text3;
      }
    };
  }
  if (!frame) {
    const direct = fieldTarget(active);
    if (direct) return direct;
    const canFallback = fallbackEl?.isConnected && !fallbackEl.closest?.(".win-window.is-minimized") && (!active || active === document.body || active.closest?.(".menubar,#voice-trigger,#dictation-stop,#dictation-bar"));
    if (canFallback) {
      const remembered2 = fieldTarget(fallbackEl);
      if (remembered2) {
        const restoreFocus = () => fallbackEl.focus({ preventScroll: true });
        return {
          ...remembered2,
          focus: () => {
            restoreFocus();
            remembered2.focus?.();
          },
          restore: () => {
            if (fallbackEl.isConnected) restoreFocus();
          }
        };
      }
    }
    return null;
  }
  const craft = win?.craft, field2 = craft?.field;
  if (!field2) return null;
  const focus = () => {
    frame.focus();
    return craft.call("focusField");
  };
  return {
    label: field2.label,
    valid: () => document.activeElement === frame && craft.field?.id === field2.id,
    restore: () => frame.isConnected && focus().catch(() => {
    }),
    focus,
    write: (text3) => craft.call("writeField", text3)
  };
}

// voice.js
init_i18n();
var spoken = () => ({ langs: [locale()], processLocally: true });
var normalized = (text3) => text3.trim().toLocaleLowerCase().replace(/[.!?]+$/, "").replace(/[\s-]/g, "");
var desktopCommands = new Set(
  [
    "Desktop zeigen",
    "Schreibtisch zeigen",
    "Alle Fenster minimieren",
    "Show desktop",
    "Minimize all windows",
    "Afficher le bureau",
    "Réduire toutes les fenêtres",
    "Mostrar el escritorio",
    "Minimizar todas las ventanas"
  ].map(normalized)
);
function matchCommand(text3, programs) {
  const cmd = normalized(text3);
  if (desktopCommands.has(cmd))
    return { action: "desktop", label: "Alle Fenster minimieren" };
  const verb = cmd.match(/^(?:öffne|starte|zeige|open|start|launch|show|ouvrir|ouvre|ouvrez|démarrer|démarre|lancer|lance|abrir|abre|iniciar|inicia)(.+)$/) || cmd.match(/^(.+?)(?:öffnen|starten)$/);
  if (!verb) return null;
  const name = verb[1] === "rechner" ? "taschenrechner" : verb[1];
  const program2 = programs.find((p) => normalized(p.name) === name || normalized(t(p.name)) === name);
  return program2 ? { action: "open", id: program2.id, label: t(program2.name) + " öffnen" } : null;
}
function setupVoice({ state: state2, systems, launchSystemApp: launchSystemApp2, launchCraftApp: launchCraftApp2, focusWindow: focusWindow2 }) {
  const part = (id) => document.getElementById("voice-" + id);
  const dialog = document.getElementById("voice");
  const preview = part("preview"), status = part("state"), apply2 = part("apply"), record = part("record"), pack = part("pack");
  const commands = part("command"), dictate = part("dictate"), destination = part("document");
  const engine = part("engine"), permission = part("permission");
  const nativeSpeech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const localSpeech = [window.SpeechRecognition, window.webkitSpeechRecognition].find(
    (Ctor) => typeof Ctor?.available === "function" && "processLocally" in Ctor.prototype
  );
  engine.options[0].disabled = !localSpeech;
  engine.options[1].disabled = !nativeSpeech;
  let mode3, session, timer2, generation = 0, busy = false;
  const trigger = part("trigger"), options = part("options");
  const bar = document.getElementById("dictation-bar");
  const stopButton = document.getElementById("dictation-stop");
  const hint = document.getElementById("dictation-state");
  let direct = null, hideTimer, lastFieldEl = null;
  const preference2 = "desktop-voice-engine";
  let preferred = localStorage.getItem(preference2);
  function showBar(message, live = false) {
    clearTimeout(hideTimer);
    const parent = document.querySelector("dialog[open]") || document.body;
    if (bar.parentElement !== parent) parent.append(bar);
    bar.hidden = false;
    hint.textContent = message;
    stopButton.hidden = !live;
    bar.classList.toggle("is-live", live);
    if (bar.showPopover && !bar.matches(":popover-open")) bar.showPopover();
    if (!live)
      hideTimer = setTimeout(() => {
        bar.hidePopover?.();
        bar.hidden = true;
      }, 3500);
  }
  function finishDirect(message) {
    direct = null;
    trigger.setAttribute("aria-pressed", "false");
    options.disabled = false;
    showBar(message);
  }
  function interrupt(message = "Diktat abgebrochen.") {
    if (permission.open) permission.close();
    cancel();
    if (direct) finishDirect(message);
  }
  async function toggleDirect(reported = false) {
    if (dialog.open || busy || permission.open) return;
    if (session) {
      start();
      return;
    }
    if (direct) {
      interrupt();
      return;
    }
    const field2 = dictationTarget(state2, insert, lastFieldEl);
    if (!field2) {
      showBar("Zuerst ein Textfeld oder WordCraft auswählen.");
      return;
    }
    if (!nativeSpeech) {
      showBar("Spracheingabe geht in diesem Browser nicht. Nutze Chrome, Edge, Safari oder auf dem iPad das Mikrofon der Tastatur.");
      return;
    }
    const request = direct = { field: field2, committed: 0, writes: Promise.resolve() };
    options.disabled = true;
    let localReady = false;
    if (preferred !== "browser" && localSpeech) {
      try {
        localReady = await localSpeech.available(spoken()) === "available";
      } catch {
      }
    }
    if (direct !== request) return;
    if (!localReady && preferred === "local") {
      finishDirect("Lokales Deutsch fehlt. Sprachpaket über den Pfeil am Mikrofon laden.");
      return;
    }
    if (localReady && reported) {
      finishDirect("Zum Diktieren in dieser App das Mikrofon anklicken.");
      return;
    }
    engine.value = localReady ? "local" : "browser";
    start();
  }
  function hotkey(event) {
    if (!event.isTrusted || event.isComposing) return;
    if (event.key === "Escape" && direct && !permission.open) {
      event.preventDefault();
      event.stopImmediatePropagation();
      interrupt();
      return;
    }
    if (event.code !== "Space" || !event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) toggleDirect();
  }
  const moved2 = () => interrupt("Schreibposition gewechselt. Diktat beendet.");
  window.addEventListener("keydown", hotkey, true);
  window.addEventListener("focusin", (event) => {
    if (fieldTarget(event.target)) lastFieldEl = event.target;
  }, true);
  for (const type of ["focusin", "craft-focusin", "craft-field"])
    window.addEventListener(type, () => {
      if (direct && session && !permission.open && !direct.field.valid()) moved2();
    }, true);
  for (const type of ["pointerdown", "craft-pointerdown"])
    window.addEventListener(type, (event) => {
      if (direct && !permission.open && !trigger.contains(event.target) && !bar.contains(event.target)) moved2();
    }, true);
  window.addEventListener("craft-escape", () => {
    if (direct && !permission.open) interrupt();
  });
  window.addEventListener("craft-voice-key", () => toggleDirect(true));
  for (const btn2 of [trigger, stopButton]) {
    let touchDown = null;
    let lastTouchAt = 0;
    btn2.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (event.pointerType === "touch" || event.pointerType === "pen") {
        touchDown = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    });
    btn2.addEventListener("pointercancel", () => {
      touchDown = null;
    });
    btn2.addEventListener("pointerup", (event) => {
      if (!touchDown || event.pointerId !== touchDown.id) return;
      const dist = Math.hypot(event.clientX - touchDown.x, event.clientY - touchDown.y);
      touchDown = null;
      if (event.isTrusted && dist <= 18) {
        lastTouchAt = performance.now();
        event.preventDefault();
        toggleDirect();
      }
    });
    btn2.onclick = (e) => {
      if (performance.now() - lastTouchAt < 450) {
        e.preventDefault();
        return;
      }
      if (e.isTrusted) toggleDirect();
    };
  }
  function decline() {
    permission.close();
    if (direct) {
      direct.field.restore?.();
      finishDirect("Keine Aufnahme gestartet.");
    }
  }
  permission.addEventListener("cancel", (event) => {
    event.preventDefault();
    decline();
  });
  const target = () => state2.windows.get(destination.value);
  const command = () => matchCommand(preview.value, [...systems, ...state2.catalog.filter((a) => state2.installed[a.id])]);
  function update() {
    const writing = mode3 === "dictate";
    const action2 = writing ? null : command();
    const current = target();
    apply2.textContent = writing ? "Einfügen" : "Ausführen";
    apply2.disabled = busy || !!session || !preview.value.trim() || !(writing ? current : action2);
    part("effect").textContent = writing ? current ? "Einfügen in „" + current.title + "“" : "Öffne zuerst WordCraft oder Notizen." : action2?.label || (preview.value.trim() ? "Unbekannter Befehl oder App nicht installiert." : "");
    record.disabled = busy || !session && writing && !current;
    record.textContent = session ? "Aufnahme stoppen" : "Aufnahme starten";
    record.classList.toggle("recording", !!session);
    for (const input of [commands, dictate, destination, preview, engine]) input.disabled = busy || !!session;
  }
  function select(next) {
    if (mode3 !== next) preview.value = "";
    mode3 = next;
    const writing = mode3 === "dictate";
    commands.setAttribute("aria-pressed", String(!writing));
    dictate.setAttribute("aria-pressed", String(writing));
    destination.hidden = !writing || !destination.options.length;
    part("help").textContent = writing ? "Nach Bestätigung wird der Text an der Schreibposition eingefügt. Ist in WordCraft kein Dokument geöffnet, entsteht ein neues." : "Zum Beispiel „Öffne Dateien“, „Starte WordCraft“ oder „Schreibtisch zeigen“. Es werden nur installierte Programme gestartet.";
    update();
  }
  async function check(install = false) {
    const seq = ++generation;
    record.hidden = pack.hidden = true;
    const local3 = engine.value === "local";
    part("privacy").textContent = local3 ? "Nur lokale Erkennung. Der Browser verarbeitet deine Stimme auf dem Gerät. Es gibt keinen automatischen Wechsel zum Onlinedienst." : "Dein Browser kann die Aufnahme an einen Onlinedienst senden, in Chrome ggf. an Google. Wir fragen vor jedem Start nach.";
    if (!nativeSpeech) {
      status.textContent = "Spracheingabe geht in diesem Browser nicht. Nutze Chrome, Edge, Safari oder auf dem iPad das Mikrofon der Tastatur.";
      return;
    }
    if (!local3) {
      record.hidden = false;
      status.textContent = "Mikrofon aus · Kein lokales Sprachpaket nötig.";
      return;
    }
    const Speech = localSpeech;
    if (!Speech) {
      status.textContent = "Auf diesem Gerät ist nur die Browser-Erkennung möglich.";
      return;
    }
    status.textContent = install ? "Sprachpaket wird geladen …" : "Prüfe das deutsche Sprachpaket …";
    try {
      if (install) await Speech.install(spoken());
      const state3 = await Speech.available(spoken());
      if (seq !== generation || !dialog.open) return;
      if (state3 === "available") {
        record.hidden = false;
        status.textContent = "Bereit. Das Mikrofon ist aus.";
      } else if ((state3 === "downloadable" || state3 === "downloading") && Speech.install) {
        status.textContent = "Der Browser benötigt ein deutsches Sprachpaket. Beim Download bleibt das Mikrofon aus.";
        pack.hidden = false;
      } else status.textContent = "Deutsch ist lokal nicht verfügbar. Du kannst oben die Browser-Erkennung wählen.";
    } catch {
      if (seq === generation) status.textContent = "Sprachpaket nicht verfügbar. Bitte prüfe die Browsereinstellungen.";
    }
  }
  function cancel() {
    clearTimeout(timer2);
    const previous = session;
    session = null;
    previous?.abort();
    update();
  }
  function start(approved = false) {
    if (session) {
      session.stop();
      status.textContent = "Aufnahme wird beendet …";
      return;
    }
    const live = direct;
    if (document.hidden || !live && (record.disabled || record.hidden || !dialog.open)) return;
    const local3 = engine.value === "local";
    if (!local3 && !approved) {
      part("where").textContent = live ? "Direktes Diktat · " + live.field.label + " · Erkannter Text wird sofort eingefügt." : "Du prüfst das Ergebnis vor der Übernahme.";
      permission.showModal();
      return;
    }
    try {
      const Speech = local3 ? localSpeech : nativeSpeech;
      const mic = new Speech();
      mic.lang = locale();
      if (local3) {
        mic.processLocally = true;
        if (mic.processLocally !== true) throw new Error();
      } else if ("processLocally" in mic) mic.processLocally = false;
      mic.interimResults = true;
      mic.continuous = !!live || mode3 === "dictate";
      const initial = mode3 === "dictate" ? preview.value.trim() : "";
      session = mic;
      if (live) {
        trigger.setAttribute("aria-pressed", "true");
        const label = (local3 ? "Lokal" : "Browser") + " · " + live.field.label;
        live.label = label;
        live.writes = Promise.resolve(live.field.focus()).catch((err) => {
          if (direct === live) interrupt(err.message);
        });
        showBar(label + " · Bitte sprechen …", true);
      }
      mic.onresult = (e) => {
        if (mic !== session) return;
        if (live) {
          if (direct !== live) return;
          const part2 = readSpeech(e.results, live.committed);
          live.committed = part2.count;
          showBar(live.label + " · " + (part2.interim || "Hört zu …"), true);
          if (part2.text)
            live.writes = live.writes.then(async () => {
              if (direct !== live) return;
              if (!live.field.valid()) throw Error("Schreibposition gewechselt. Diktat beendet.");
              await live.field.write(part2.text);
            }).catch((err) => {
              if (direct === live) interrupt(err.message || "Einfügen fehlgeschlagen.");
            });
          return;
        }
        preview.value = [initial, ...Array.from(e.results, (r) => r[0].transcript.trim())].filter(Boolean).join(" ");
        update();
      };
      mic.onerror = (e) => {
        if (mic !== session) return;
        cancel();
        status.textContent = {
          "not-allowed": "Mikrofonzugriff wurde nicht erlaubt.",
          "no-speech": "Keine Sprache erkannt. Bitte erneut versuchen.",
          "audio-capture": "Kein Mikrofon verfügbar.",
          "language-not-supported": local3 ? "Das deutsche Sprachpaket ist nicht verfügbar." : "Deutsch ist in diesem Browser nicht verfügbar.",
          "service-not-allowed": "Der Browser hat den Spracherkennungsdienst blockiert.",
          network: "Die Browser-Erkennung konnte den Dienst nicht erreichen."
        }[e.error] || "Die Erkennung wurde beendet. Das Mikrofon ist aus.";
        if (live && direct === live) finishDirect(status.textContent);
      };
      mic.onend = async () => {
        if (mic !== session) return;
        session = null;
        clearTimeout(timer2);
        if (live) {
          await live.writes;
          if (direct === live) finishDirect(live.committed ? "Diktat beendet." : "Keine Sprache erkannt.");
        } else status.textContent = "Aufnahme beendet. Prüfe die Vorschau.";
        update();
      };
      mic.start();
      status.textContent = (local3 ? "Lokale Aufnahme" : "Browser-Aufnahme · ggf. online") + " · höchstens 45 Sekunden";
      timer2 = setTimeout(() => {
        if (session === mic) mic.stop();
      }, 45e3);
      update();
    } catch {
      cancel();
      status.textContent = "Die Spracherkennung konnte nicht starten. Prüfe die Browserberechtigungen.";
      if (live && direct === live) finishDirect(status.textContent);
    }
  }
  async function insert(win, text3) {
    const note2 = win.content.querySelector(".notes-textarea");
    if (note2) {
      note2.setRangeText(text3, note2.selectionStart, note2.selectionEnd, "end");
      note2.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const api = win.craft?.api;
    if (!api?.execute) throw new Error();
    const current = await api.uiInspect();
    if (current.dialogs?.length) throw new Error();
    if (current.ui?.backstage) await api.execute("ui.backstage", { value: false });
    try {
      await api.execute("text.insert", { text: text3, paragraphs: true });
    } catch (error) {
      if (!/no document is open|kein Dokument geöffnet/i.test(error.message)) throw error;
      await api.execute("file.new", {});
      await api.execute("ui.backstage", { value: false });
      win.fileToOpen = null;
      win.onHostSave = null;
      win.setTitle("WordCraft");
      await api.execute("text.insert", { text: text3, paragraphs: true });
    }
    win.refreshFiles?.();
  }
  apply2.onclick = async () => {
    if (apply2.disabled || busy || session) return;
    busy = true;
    update();
    try {
      if (mode3 === "dictate") {
        const win = target();
        if (!win) throw new Error();
        focusWindow2(win.id);
        await insert(win, preview.value);
        dialog.close();
        (win.iframe || win.content.querySelector(".notes-textarea")).focus();
      } else {
        const result = command();
        if (!result) return;
        dialog.close();
        if (result.action === "desktop") {
          if ([...state2.windows.values()].some((win) => !win.el.classList.contains("is-minimized")))
            document.getElementById("show-desktop").click();
        } else if (result.id.startsWith("sys-")) launchSystemApp2(result.id);
        else {
          const existing = [...state2.windows.values()].find((w) => w.appId === result.id);
          if (existing) focusWindow2(existing.id);
          else await launchCraftApp2(result.id);
        }
      }
    } catch {
      status.textContent = "Ziel nicht bereit. Bitte prüfe das Dokument und versuche es erneut.";
    } finally {
      busy = false;
      update();
    }
  };
  options.onclick = () => {
    if (direct || session) return;
    destination.replaceChildren();
    for (const win of state2.windows.values()) {
      if (win.appId === "wordcraft" || win.content.querySelector(".notes-textarea")) {
        const option = new Option(win.title, win.id);
        destination.add(option);
        option.selected = win.id === state2.focusedWinId;
      }
    }
    preview.value = "";
    select(destination.selectedOptions.length && destination.value === state2.focusedWinId ? "dictate" : "command");
    engine.value = preferred || (localSpeech ? "local" : nativeSpeech ? "browser" : "local");
    dialog.showModal();
    check();
  };
  engine.onchange = () => {
    if (!session) {
      preferred = engine.value;
      localStorage.setItem(preference2, preferred);
      check();
    }
  };
  part("decline").onclick = decline;
  part("accept").onclick = (e) => {
    if (!e.isTrusted || !permission.open || engine.value !== "browser" || session) return;
    permission.close();
    start(true);
  };
  pack.onclick = (event) => {
    if (event.isTrusted && engine.value === "local" && !session) {
      preferred = "local";
      localStorage.setItem(preference2, preferred);
      check(true);
    }
  };
  record.onclick = (event) => {
    if (event.isTrusted) start();
  };
  commands.onclick = () => select("command");
  dictate.onclick = () => select("dictate");
  destination.onchange = preview.oninput = update;
  part("cancel").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    generation++;
    if (permission.open) permission.close();
    cancel();
    preview.value = "";
    destination.replaceChildren();
    part("effect").textContent = "";
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && direct) interrupt("Diktat beim Tabwechsel beendet.");
    if (document.hidden && permission.open) permission.close();
    if (document.hidden && session) {
      cancel();
      status.textContent = "Aufnahme beim Tabwechsel beendet.";
    }
  });
  window.addEventListener("pagehide", () => {
    if (dialog.open) dialog.close();
    if (direct) interrupt();
    else cancel();
  });
}

// craft-files.js
var dropApps = /* @__PURE__ */ new Set([
  "photocraft",
  "designcraft",
  "effectcraft",
  "soundcraft",
  "materialcraft",
  "texturecraft",
  "craft-anything",
  "notecraft",
  "solidcraft"
]);
function acceptsDrop(id) {
  return dropApps.has(id);
}

// desktop.js
init_craft_host();
init_recent();

// session.js
init_offline();
var LOCKED = "desktop-locked";
var remember2 = (on) => {
  try {
    if (on) localStorage.setItem(LOCKED, Date.now());
    else localStorage.removeItem(LOCKED);
  } catch {
  }
};
var remembered = () => {
  try {
    return localStorage.getItem(LOCKED);
  } catch {
    return null;
  }
};
async function loggedInSince(time) {
  const asked2 = Date.now();
  try {
    const response = await fetch("/api/session", { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8e3) });
    const { age } = response.ok ? await response.json() : {};
    return Number.isFinite(age) && asked2 - age * 1e3 > Number(time);
  } catch {
    return false;
  }
}
async function logout() {
  try {
    const answer = await fetch("/logout", { method: "POST", redirect: "error", signal: AbortSignal.timeout(8e3) });
    return answer.status === 204 ? "done" : "refused";
  } catch {
    return "offline";
  }
}
async function watchSession(confirmLogout, unsaved) {
  const button3 = document.getElementById("logout");
  const screen = document.getElementById("lock-screen"), note2 = document.getElementById("lock-note"), again = document.getElementById("lock-again");
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("desktop-session") : null;
  let timer2, offline = false, locked = false, ending = false;
  function leave() {
    document.documentElement.hidden = true;
    location.replace("/");
  }
  function say(text3, retry = true) {
    note2.textContent = text3;
    again.hidden = !retry;
  }
  async function finish() {
    if (ending) return;
    ending = true;
    say("Sitzung wird beendet …", false);
    const dropped = () => dropOfflineCopy().then(() => true, () => false);
    let clean = await dropped();
    const result = await logout();
    if (result === "done") clean = await dropped();
    ending = false;
    if (result === "done" && clean) {
      remember2(false);
      return leave();
    }
    say(!clean ? "Dieses Gerät ist gesperrt, aber die Offline-Kopie ließ sich nicht löschen. Bitte versuche es erneut." : result === "offline" ? "Dieses Gerät ist gesperrt. Die Abmeldung beim Server wird nachgeholt, sobald du wieder online bist." : "Dieses Gerät ist gesperrt. Der Server hat die Abmeldung aber nicht bestätigt. Bitte versuche es erneut.");
  }
  function lock2() {
    if (locked) return finish();
    locked = true;
    clearTimeout(timer2);
    if (remembered() === null) remember2(true);
    document.documentElement.dataset.locked = "";
    screen.hidden = false;
    document.documentElement.hidden = false;
    for (const frame of document.querySelectorAll("iframe")) frame.remove();
    return finish();
  }
  async function check() {
    if (locked) return finish();
    let session;
    try {
      const response = await fetch("/api/session", {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8e3)
      });
      if (response.status === 401 || response.status === 403) {
        if (!await unsaved(offline)) return leave();
        document.documentElement.hidden = false;
        showDecision("Die Sitzung ist abgelaufen. Speichere deine Änderungen und melde dich dann neu an.", "Neu anmelden", leave);
        return true;
      }
      if (!response.ok) throw new Error();
      session = await response.json();
    } catch {
      offline = true;
      if (!locked) document.documentElement.hidden = false;
      return true;
    }
    offline = false;
    if (session.local) {
      button3.hidden = true;
    } else {
      if (!(session.remaining > 0)) return leave();
      clearTimeout(timer2);
      timer2 = setTimeout(check, session.remaining * 1e3 + 1e3);
    }
    document.documentElement.hidden = false;
    return true;
  }
  again.onclick = finish;
  if (channel) channel.onmessage = lock2;
  window.addEventListener("pagehide", () => {
    document.documentElement.hidden = true;
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) check();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  window.addEventListener("online", check);
  button3.onclick = async () => {
    if (!await confirmLogout()) return;
    channel?.postMessage("lock");
    await lock2();
  };
  if (remembered() !== null) {
    if (!await loggedInSince(remembered())) {
      await lock2();
      return false;
    }
    remember2(false);
    delete document.documentElement.dataset.locked;
  }
  return check();
}

// desktop.js
init_workspace();
init_apps();

// catalog.js
var CATALOG_TOML_URL = "./catalog.toml";
var CUSTOM_ICON_OVERRIDES = {
  // Upstream Craft Anything icon is not MIT/Apache-2.0 licensed, so we supply an original SVG icon.
  "craft-anything": "./assets/app-icons/craft-anything.svg"
};
var KNOWN_LOCAL_ICONS = /* @__PURE__ */ new Map([
  ["wordcraft", "./assets/app-icons/wordcraft-96505c7153c1b8a7e0cf0f90353fae669f4ed9de5524ba50ba99af79003cff43.png"],
  ["gridcraft", "./assets/app-icons/gridcraft-01ef35442b8d466b52068fda67ab740309321c8bc813b62b9207dfc4116208e7.png"],
  ["pdfcraft", "./assets/app-icons/pdfcraft-1933bbeaea290497facd328e917dafcc433d0c0caa9f1e207aa45ac1e430898c.png"],
  ["deckcraft", "./assets/app-icons/deckcraft-1bf98b43bb0b21cb038ce063e71b9922e7f48c10d5b99afd046aa6c30642ca69.png"],
  ["photocraft", "./assets/app-icons/photocraft-f1afe9ccdb125a34089babecb6c1533f3fbf41ddffe81e0856f158c5b5fb9389.png"],
  ["vectorcraft", "./assets/app-icons/vectorcraft-47f2061e3683ba8e7241c4783ca02207d29dfef0a7c94cd0eb8ea0a88dfc0b1e.png"],
  ["lightcraft", "./assets/app-icons/lightcraft-a1fc54a714b769fa627eb44b0dcc1230e5fc3643890fd3504811b4c05c4a913a.png"],
  ["figcraft", "./assets/app-icons/figcraft-13d5236adb30c2bd4ff3eb7bcb7bb5a70d8de2ef36a81a5ffaf43ea171c7f51b.png"],
  ["designcraft", "./assets/app-icons/designcraft-0895763da92947cb6b1d38a018a6c7ffcda1cbb714a58f2e9bc08e0e2a2b94b4.png"],
  ["filmcraft", "./assets/app-icons/filmcraft-7ca8adb57a34d1f4bff8c7e976ac5fe73e69a89b4268d15b3b861c7e51c45a74.png"],
  ["effectcraft", "./assets/app-icons/effectcraft-4ad7caa4f43b4cbf3bcddda0ed23e471d392efbe8d0b4ce18107b5849f20dd2d.png"],
  ["soundcraft", "./assets/app-icons/soundcraft-0e7f4f83d82f5539530f62f85ccf8717dcc00c6d25a3dba57e2a65111e3b248b.png"],
  ["cadcraft", "./assets/app-icons/cadcraft-c126ff5030d0a0f3e63f039bae81ca63ba71230da2e6fca54e08df1119ea3443.png"],
  ["solidcraft", "./assets/app-icons/solidcraft-46e019499579b2f477228021dd91b187303921da5d4cd14f1002a10976cf0475.png"],
  ["texturecraft", "./assets/app-icons/texturecraft-ac629a038a215a13d86172286142502b6efd17618869652050f291d9745346d2.png"],
  ["materialcraft", "./assets/app-icons/materialcraft-2844f2a4cf2b1d06c7eeaec8bddf13c69a0a1c3356e6767e8e97eb6b540a2c7c.png"],
  ["notecraft", "./assets/app-icons/notecraft-d0f570ddb8d9509760631a429bd14b2fa9ebc71bbfeb8321d6d11747cf4676c9.png"],
  ["craft-anything", "./assets/app-icons/craft-anything.svg"],
  ["anicraft", "./assets/app-icons/anicraft-e6754980d8a2a4acd429f6e3e3ba5569c4a761a45102a81d7edc0ef35210ce47.png"],
  ["mailcraft", "./assets/app-icons/mailcraft-dd0e62a27b0066ae5f461d5f829cfa143b49ca6a1b9dc9b47686818edd664bf7.png"],
  ["loopcraft", "./assets/app-icons/loopcraft-76e9603dc07b83c35d99e4a0e54d31ee6a0dd0272756421ef60b3e8c4b1c83ac.png"],
  ["stencilcraft", "./assets/app-icons/stencilcraft-fd5c87367d12c6146d5620afcdd195f8c05dfedffbb4648457966dfb4566ab20.png"]
]);
function resolveLocalIcon(id, rawUrl) {
  if (CUSTOM_ICON_OVERRIDES[id]) return CUSTOM_ICON_OVERRIDES[id];
  if (KNOWN_LOCAL_ICONS.has(id)) return KNOWN_LOCAL_ICONS.get(id);
  const fname = rawUrl ? rawUrl.split("/").pop() : "";
  return fname && /^[a-z0-9_.-]+\.(png|svg)$/i.test(fname) ? `./assets/app-icons/${fname}` : "./assets/app-icons/craft-anything.svg";
}
var FALLBACK_CATALOG = [
  { id: "wordcraft", name: "WordCraft", repo: "storytold/wordcraft", license: "MIT OR Apache-2.0", tagline: "Textverarbeitung & Dokumente", iconUrl: KNOWN_LOCAL_ICONS.get("wordcraft"), webSupported: true, color: [41, 98, 255] },
  { id: "gridcraft", name: "GridCraft", repo: "storytold/gridcraft", license: "MIT OR Apache-2.0", tagline: "Tabellenkalkulation & Daten", iconUrl: KNOWN_LOCAL_ICONS.get("gridcraft"), webSupported: true, color: [33, 150, 83] },
  { id: "pdfcraft", name: "PdfCraft", repo: "storytold/pdfcraft", license: "MIT OR Apache-2.0", tagline: "PDFs lesen, ordnen & schützen", iconUrl: KNOWN_LOCAL_ICONS.get("pdfcraft"), webSupported: true, color: [220, 53, 69] },
  { id: "deckcraft", name: "DeckCraft", repo: "storytold/deckcraft", license: "MIT OR Apache-2.0", tagline: "Präsentationen & Folien", iconUrl: KNOWN_LOCAL_ICONS.get("deckcraft"), webSupported: true, color: [217, 119, 6] },
  { id: "photocraft", name: "PhotoCraft", repo: "storytold/photocraft", license: "MIT OR Apache-2.0", tagline: "Bildbearbeitung & Ebenen", iconUrl: KNOWN_LOCAL_ICONS.get("photocraft"), webSupported: true, color: [47, 123, 245] },
  { id: "vectorcraft", name: "VectorCraft", repo: "storytold/vectorcraft", license: "MIT OR Apache-2.0", tagline: "Vektor-Illustration & SVG", iconUrl: KNOWN_LOCAL_ICONS.get("vectorcraft"), webSupported: true, color: [232, 87, 63] },
  { id: "lightcraft", name: "LightCraft", repo: "storytold/lightcraft", license: "MIT OR Apache-2.0", tagline: "Fotobibliothek & RAW-Entwicklung", iconUrl: KNOWN_LOCAL_ICONS.get("lightcraft"), webSupported: true, color: [59, 130, 246] },
  { id: "figcraft", name: "FigCraft", repo: "storytold/figcraft", license: "MIT OR Apache-2.0", tagline: "Interface-Design & Prototyping", iconUrl: KNOWN_LOCAL_ICONS.get("figcraft"), webSupported: true, color: [168, 85, 247] },
  { id: "designcraft", name: "DesignCraft", repo: "storytold/designcraft", license: "MIT OR Apache-2.0", tagline: "Seitenlayout & Publishing", iconUrl: KNOWN_LOCAL_ICONS.get("designcraft"), webSupported: true, color: [219, 39, 119] },
  { id: "filmcraft", name: "FilmCraft", repo: "storytold/filmcraft", license: "MIT OR Apache-2.0", tagline: "Videoschnitt, Farbe & Ton", iconUrl: KNOWN_LOCAL_ICONS.get("filmcraft"), webSupported: true, color: [139, 92, 246] },
  { id: "effectcraft", name: "EffectCraft", repo: "storytold/effectcraft", license: "MIT OR Apache-2.0", tagline: "Motion Graphics & Compositing", iconUrl: KNOWN_LOCAL_ICONS.get("effectcraft"), webSupported: true, color: [124, 58, 237] },
  { id: "soundcraft", name: "SoundCraft", repo: "storytold/soundcraft", license: "MIT OR Apache-2.0", tagline: "Audio-DAW, Aufnahme & Mix", iconUrl: KNOWN_LOCAL_ICONS.get("soundcraft"), webSupported: true, color: [14, 165, 233] },
  { id: "cadcraft", name: "CADCraft", repo: "storytold/cadcraft", license: "MIT OR Apache-2.0", tagline: "2D/3D CAD & Konstruktion", iconUrl: KNOWN_LOCAL_ICONS.get("cadcraft"), webSupported: true, color: [16, 185, 129] },
  { id: "solidcraft", name: "SolidCraft", repo: "tangency-labs/solidcraft", license: "MIT OR Apache-2.0", tagline: "Parametrisches 3D-CAD", iconUrl: KNOWN_LOCAL_ICONS.get("solidcraft"), webSupported: true, color: [20, 184, 166] },
  { id: "texturecraft", name: "TextureCraft", repo: "storytold/texturecraft", license: "MIT OR Apache-2.0", tagline: "3D-Texturmalerei", iconUrl: KNOWN_LOCAL_ICONS.get("texturecraft"), webSupported: true, color: [245, 158, 11] },
  { id: "materialcraft", name: "MaterialCraft", repo: "storytold/materialcraft", license: "MIT OR Apache-2.0", tagline: "Prozedurales Materialdesign", iconUrl: KNOWN_LOCAL_ICONS.get("materialcraft"), webSupported: true, color: [234, 88, 12] },
  { id: "notecraft", name: "NoteCraft", repo: "AlienTechSoftware/notecraft", license: "MIT OR Apache-2.0 (Icon: MIT)", tagline: "Notizbücher & Canvas-Seiten", iconUrl: KNOWN_LOCAL_ICONS.get("notecraft"), webSupported: true, color: [59, 130, 246] },
  { id: "craft-anything", name: "Craft Anything", repo: "storytold/craft-anything", license: "MIT OR Apache-2.0 (eigenes Platzhalter-Icon)", tagline: "Software verstehen & nachbauen", iconUrl: KNOWN_LOCAL_ICONS.get("craft-anything"), webSupported: true, color: [99, 102, 241] },
  { id: "anicraft", name: "AniCraft", repo: "storytold/anicraft", license: "MIT OR Apache-2.0", tagline: "2D-Vektoranimation (kein Web-Release)", iconUrl: KNOWN_LOCAL_ICONS.get("anicraft"), webSupported: false, color: [100, 116, 139] },
  { id: "mailcraft", name: "MailCraft", repo: "UCSLabs/mailcraft", license: "MIT OR Apache-2.0", tagline: "E-Mail & Kalender (kein Web-Release)", iconUrl: KNOWN_LOCAL_ICONS.get("mailcraft"), webSupported: false, color: [100, 116, 139] },
  { id: "loopcraft", name: "LoopCraft", repo: "storytold/loopcraft", license: "MIT OR Apache-2.0", tagline: "Pattern-Musikstudio (kein Release)", iconUrl: KNOWN_LOCAL_ICONS.get("loopcraft"), webSupported: false, color: [100, 116, 139] },
  { id: "stencilcraft", name: "StencilCraft", repo: "storytold/stencilcraft", license: "MIT OR Apache-2.0", tagline: "Schneide-/Laser-Studio (kein Release)", iconUrl: KNOWN_LOCAL_ICONS.get("stencilcraft"), webSupported: false, color: [100, 116, 139] }
];
var FILE_ASSOCIATIONS = {
  docx: "wordcraft",
  odt: "wordcraft",
  rtf: "wordcraft",
  doc: "wordcraft",
  tex: "wordcraft",
  xlsx: "gridcraft",
  csv: "gridcraft",
  tsv: "gridcraft",
  ods: "gridcraft",
  pdf: "pdfcraft",
  pptx: "deckcraft",
  psd: "photocraft",
  psb: "photocraft",
  png: "photocraft",
  jpg: "photocraft",
  jpeg: "photocraft",
  webp: "photocraft",
  svg: "vectorcraft",
  wav: "soundcraft",
  mp3: "soundcraft",
  ogg: "soundcraft",
  dxf: "cadcraft",
  step: "solidcraft",
  stp: "solidcraft",
  md: "notecraft",
  markdown: "notecraft",
  one: "notecraft",
  figcraft: "figcraft",
  fig: "figcraft",
  dng: "lightcraft",
  cr2: "lightcraft",
  arw: "lightcraft",
  nef: "lightcraft",
  raf: "lightcraft",
  rw2: "lightcraft",
  pef: "lightcraft",
  orf: "lightcraft",
  mp4: "filmcraft",
  mov: "filmcraft",
  webm: "filmcraft",
  mkv: "filmcraft"
};
function parseCatalogToml(tomlText) {
  const apps = [];
  let current = null;
  let inDetails = false;
  for (const rawLine of tomlText.split(/\r?\n/)) {
    const line2 = rawLine.trim();
    if (!line2 || line2.startsWith("#")) continue;
    if (line2 === "[[apps]]") {
      if (current && current.id) apps.push(current);
      current = { color: [59, 130, 246], webSupported: false, license: "MIT OR Apache-2.0" };
      inDetails = false;
      continue;
    }
    if (!current) continue;
    if (line2.startsWith("[")) {
      inDetails = line2 === "[apps.details]";
      continue;
    }
    const eqIdx = line2.indexOf("=");
    if (eqIdx < 0) continue;
    const key3 = line2.slice(0, eqIdx).trim();
    const val = line2.slice(eqIdx + 1).trim();
    const unquote = (s) => {
      if (s.startsWith('"') && s.endsWith('"') || s.startsWith("'") && s.endsWith("'")) {
        return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n");
      }
      return s;
    };
    if (!inDetails) {
      if (key3 === "id") current.id = unquote(val);
      else if (key3 === "name") current.name = unquote(val);
      else if (key3 === "repo") current.repo = unquote(val);
      else if (key3 === "tagline") current.tagline = unquote(val);
      else if (key3 === "website") current.website = unquote(val);
      else if (key3 === "publisher") current.publisher = unquote(val);
      else if (key3 === "icon_sha256") current.iconSha256 = unquote(val);
      else if (key3 === "icon_url") {
        current.rawIconUrl = unquote(val);
      } else if (key3 === "color") {
        const nums = val.replace(/[\[\]]/g, "").split(",").map((n) => Number(n.trim())).filter(Number.isFinite);
        if (nums.length === 3) current.color = nums;
      }
    } else if (key3 === "platforms") {
      const platforms = unquote(val);
      current.platforms = platforms;
      current.webSupported = /\bweb\b/i.test(platforms);
    } else if (key3 === "headline") {
      current.headline = unquote(val);
    } else if (key3 === "about") {
      current.about = unquote(val);
    }
  }
  if (current && current.id) apps.push(current);
  return apps.map((app) => {
    const fb = FALLBACK_CATALOG.find((x) => x.id === app.id);
    return {
      ...app,
      tagline: fb?.tagline || app.tagline,
      license: fb?.license || app.license,
      iconUrl: resolveLocalIcon(app.id, app.rawIconUrl)
    };
  });
}
async function loadOfficialCatalog() {
  try {
    const resp = await fetch(CATALOG_TOML_URL, { signal: AbortSignal.timeout(8e3) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text3 = await resp.text();
    const parsed = parseCatalogToml(text3);
    if (parsed.length > 0) {
      const noWebIds = /* @__PURE__ */ new Set(["anicraft", "mailcraft", "loopcraft", "stencilcraft"]);
      return parsed.map((app) => ({
        ...app,
        webSupported: noWebIds.has(app.id) ? false : Boolean(app.webSupported)
      }));
    }
  } catch {
  }
  return structuredClone(FALLBACK_CATALOG);
}

// desktop.js
init_source();
init_own_icons();

// legal.js
init_storage();
init_apps();
init_opfs();
function el2(tag, className, text3) {
  const node4 = document.createElement(tag);
  if (className) node4.className = className;
  if (text3 !== void 0) node4.textContent = text3;
  return node4;
}
function externalLink(href, text3) {
  const a = document.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = text3;
  return a;
}
function renderLegalApp(container, ctx, initialTab = "impressum") {
  const shell = el2("div", "legal-shell");
  const tablist = el2("div", "legal-tablist");
  tablist.setAttribute("focusgroup", "tablist nomemory");
  tablist.setAttribute("aria-label", "Rechtliche Informationen und Lizenzen");
  const tabsMeta = [
    { id: "impressum", label: "Impressum (§ 5 DDG)" },
    { id: "privacy", label: "Datenschutz (DSGVO / TDDDG)" },
    { id: "licenses", label: "Lizenzen, Marken & Haftung" }
  ];
  const tabButtons = /* @__PURE__ */ new Map();
  const panels = /* @__PURE__ */ new Map();
  function selectTab(tabId, { focus = false } = {}) {
    for (const meta of tabsMeta) {
      const btn2 = tabButtons.get(meta.id);
      const panel2 = panels.get(meta.id);
      const active = meta.id === tabId;
      btn2.setAttribute("aria-selected", String(active));
      btn2.toggleAttribute("focusgroupstart", active);
      if (active) {
        panel2.removeAttribute("hidden");
        panel2.tabIndex = 0;
      } else {
        panel2.setAttribute("hidden", "until-found");
        panel2.removeAttribute("tabindex");
      }
      if (!("focusGroup" in HTMLElement.prototype)) {
        btn2.setAttribute("role", "tab");
        btn2.tabIndex = active ? 0 : -1;
      }
    }
    if (focus) {
      const activeBtn = tabButtons.get(tabId);
      activeBtn?.focus();
      activeBtn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  for (const meta of tabsMeta) {
    const btn2 = el2("button", "legal-tab", meta.label);
    btn2.type = "button";
    btn2.id = `legal-tab-${meta.id}`;
    btn2.setAttribute("aria-selected", String(meta.id === initialTab));
    if (meta.id === initialTab) btn2.setAttribute("focusgroupstart", "");
    btn2.addEventListener("click", () => selectTab(meta.id));
    if ("focusGroup" in HTMLElement.prototype) {
      btn2.addEventListener("focus", () => selectTab(meta.id));
    }
    tabButtons.set(meta.id, btn2);
    tablist.appendChild(btn2);
    const panel2 = el2("div", "legal-panel");
    panel2.setAttribute("role", "tabpanel");
    panel2.setAttribute("aria-labelledby", btn2.id);
    if (meta.id !== initialTab) panel2.setAttribute("hidden", "until-found");
    else panel2.tabIndex = 0;
    panel2.addEventListener("beforematch", () => selectTab(meta.id));
    panels.set(meta.id, panel2);
  }
  if (!("focusGroup" in HTMLElement.prototype)) {
    tablist.setAttribute("role", "tablist");
    tablist.addEventListener("keydown", (e) => {
      const ids = tabsMeta.map((m) => m.id);
      const curId = ids.find((id) => tabButtons.get(id) === document.activeElement);
      if (!curId) return;
      const idx = ids.indexOf(curId);
      let nextIdx = idx;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % ids.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + ids.length) % ids.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = ids.length - 1;
      else return;
      e.preventDefault();
      selectTab(ids[nextIdx], { focus: true });
    });
  }
  const impInner = el2("div", "legal-panel-inner");
  const impHeading = el2("h2", null, "Impressum (Angaben gemäß § 5 DDG)");
  const impWarn = el2("div", "legal-banner-warn");
  impWarn.hidden = true;
  const impDl = el2("dl", "legal-dl");
  const impBrandNote = el2("div", "legal-callout");
  impBrandNote.append(
    el2("strong", null, "Unabhängigkeits- & Markenhinweis"),
    el2(
      "p",
      null,
      "Dieser Browser-Desktop ist ein unabhängiges Vorführprojekt von K-LANI. Es handelt sich um kein offizielles Angebot und es besteht keinerlei Partnerschaft, Sponsoring, Unterstützung oder Zertifizierung durch das ArtCraft Team / Learning Machines LLC, AlienTech Software, Tangency Labs oder Microsoft."
    )
  );
  impInner.append(impHeading, impWarn, impDl, impBrandNote);
  panels.get("impressum").appendChild(impInner);
  const privInner = el2("div", "legal-panel-inner");
  privInner.appendChild(el2("h2", null, "Datenschutzerklärung (DSGVO & TDDDG)"));
  const privSummary = el2("div", "legal-callout");
  privSummary.append(
    el2("strong", null, "Lokale Daten und geschützter Zugang"),
    el2(
      "p",
      null,
      "Cloudflare Turnstile schützt die Anmeldung. Das technisch notwendige Cookie __Host-desktop hält die Sitzung bis zu vier Stunden offen. Beim Abmelden bleiben lokal gespeicherte Dateien und Apps im Browserprofil erhalten."
    )
  );
  const voiceInfo = el2("p", "muted-line");
  voiceInfo.append("Bei Nutzung der optionalen Browser-Spracherkennung in Chrome kann Google die Audiodaten verarbeiten. ", externalLink("https://policies.google.com/privacy?hl=de", "Datenschutzerklärung von Google"));
  privSummary.append(voiceInfo);
  privInner.appendChild(privSummary);
  const privSections = [
    {
      title: "1. Verantwortlicher",
      body: "Verantwortlich für die Datenverarbeitung auf dieser Webseite ist der im Tab „Impressum (§ 5 DDG)“ genannte Betreiber (Art. 4 Nr. 7 DSGVO)."
    },
    {
      title: "2. Server-Logfiles beim Aufruf der Seite (Art. 6 Abs. 1 lit. f DSGVO)",
      body: "Wird vom Server geladen…",
      id: "privacy-hosting-note"
    },
    {
      title: "3. Lokale Speicherung im Browser (§ 25 Abs. 2 Nr. 2 TDDDG)",
      body: "Die Anwendung nutzt den lokalen Speicher deines Browsers für folgende Funktionen.\n• Origin Private File System (OPFS): Speichert ausschließlich lokal auf deinem Gerät Versions- und Prüfsummen-Angaben zu installierten Craft-Apps („craft-meta“), installierte Erweiterungen („desktop-extras“), deinen lokalen Beispiel-/Arbeitsordner („workspace“) sowie ein selbst gewähltes Hintergrundbild. Schaltest du für Dateien oder Ordner frühere Versionen ein, liegen auch diese dort („versions“), bis du sie löschst.\n• Craft-Apps laufen auf einer eigenen Adresse (craft.apps.k-lani.com), getrennt vom Desktop und deinen Dateien. Dort speichert dein Browser die installierten Pakete („craft-apps“) und was die Apps selbst ablegen, etwa Einstellungen. Eine App erhält nur Dateien, die du mit ihr öffnest.\n• Service Worker (/sw.js): Hält den Desktop für den Start ohne Internet bereit. Auf der Adresse der Craft-Apps liefert er die installierten Pakete aus dem Speicher deines Browsers, ohne Dokumente an einen Server zu übertragen.\n• Offline-Kopie (Cache Storage): Hält die Dateien des Desktops selbst bereit, damit er auch ohne Internet startet, auch nach Ablauf der Sitzung. „Sperren“ löscht diese Kopie. Den Start ohne Internet erlaubt dann erst eine neue Anmeldung.\n• Optionale WebMCP-Schnittstelle (document.modelContext), standardmäßig ausgeschaltet: Erst wenn du sie im Zugriffsbereich einschaltest und dein Browser WebMCP unterstützt, werden Desktop- und installierte App-Befehle ausschließlich lokal im Browser für deinen KI-Agenten registriert und Versionsfähigkeiten lokal in „craft-meta/webmcp-capabilities.json“ zwischengespeichert.\n• Arbeitsordner: Wenn du einen Ordner verbindest, merkt sich der Browser in IndexedDB den Verweis auf den Ordner. Öffnen und Speichern ändern die Originaldateien auf dem Gerät. „Trennen“ entfernt den Verweis, die Dateien bleiben auf dem Gerät. Gibt es zu Dateien des Ordners frühere Versionen, bleibt ein Verweis ohne Zugriffsrecht, bis du die Versionen löschst. Zugriffsrechte kannst du zusätzlich in den Website-Einstellungen widerrufen.\n• Sicherung: „Sicherung herunterladen“ erstellt auf deinem Gerät eine unverschlüsselte ZIP-Datei mit deinen Dateien, früheren Versionen, eigenen Programmen und Einstellungen. Sie wird nicht an einen Server übertragen. Im LocalStorage bleibt nur der Zeitpunkt der letzten Sicherung.\n• K-LANI Link ist optional. Beim Verbinden ruft der lokale Adapter die Modellliste ab. Erst mit „Entwurf erstellen“ geht der eingegebene Auftrag über k-lani-link an den gewählten Modellrechner. In K-LANI Code erhält das Modell auch die Beschreibung der erlaubten Befehle und die IDs aus dem Katalog. Bei der Codebearbeitung wird der markierte Quelltext oder die aktive Datei nur bei gesetztem Häkchen angehängt. Dessen Betreiber kann den Inhalt verarbeiten. Bitte prüfe vorab, wem du vertraust. Der Desktop sendet keine Dokumente automatisch. Der Einmalcode gilt fünf Minuten und der Verbindungszugang bis zu einer Stunde.\n• Eigene Programme werden als TypeScript-Quelltext im Browserprofil gespeichert. Das Entfernen unter „Apps“ löscht die gespeicherte Programmversion. Separat gespeicherte Dateien bleiben erhalten.\n• Spracheingabe ist freiwillig. Im lokalen Modus verarbeitet dein Gerät die Sprache. Für Deutsch kann ein Sprachpaket nötig sein. Im optionalen Browsermodus kann dein Browser deine Stimme und Äußerungen bereits während der Aufnahme zur Verarbeitung an seinen Anbieter senden, bei Chrome etwa an Google. Das geschieht nur nach deiner gesonderten Bestätigung für die jeweilige Aufnahme. Du kannst die Aufnahme jederzeit stoppen. Für die Verarbeitung durch den jeweiligen Anbieter gelten dessen Datenschutzhinweise. Der Desktop speichert kein Audio. Im Direktdiktat landet der erkannte Text sofort im aktiven Textfeld oder Dokument und kann automatisch gespeichert werden. Im Vorschaumodus wird Text erst nach Bestätigung eingefügt. Die Mikrofonberechtigung lässt sich in den Website-Einstellungen widerrufen.\n• LocalStorage enthält die Sprache des Desktops (beim ersten Besuch aus der Browsersprache übernommen, sonst Englisch), die Wahl der Spracherkennung, die Darstellungseinstellungen samt Hintergrund, die Auswahl in der Leiste, gemerkte Programme für Dateitypen, eine Kopie der öffentlichen Programmliste, nach „Sperren“ bis zur bestätigten Abmeldung einen Merker dafür, App-Einstellungen und pro App bis zu zwölf zuletzt verwendete Dateinamen mit relativen Ordnern. „Liste leeren“ entfernt den Verlauf des Desktops. Die Dateien bleiben erhalten.\nRechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs. 1 lit. b / f DSGVO (technisch zwingend erforderlich für den lokalen Betrieb; keine Profilbildung durch den Desktop)."
    },
    {
      title: "4. Aktiver Download von GitHub-Releases & externe Links",
      body: "Cloudflare liefert den Katalog und die App-Symbole aus. Bei der Installation einer Craft-App oder bei der Updateprüfung ruft ein Cloudflare Worker die offiziellen Pakete oder Versionsdaten von GitHub ab. Beim Öffnen von „Alle Apps“ oder des App-Centers und, wenn Programme installiert sind, beim Start holt er, höchstens alle zehn Minuten, die Programmliste von GitHub, bei Installation und Updateprüfung die gewählten Programme von GitHub, npm, jsDelivr oder esm.sh. Dein Browser prüft den SHA-256-Wert des Downloads vor der Installation. Dein Browser baut dabei keine direkte Verbindung zu GitHub auf. Erst wenn du bewusst auf einen externen Link (z. B. „GitHub-Repository öffnen“) klickst, öffnet dein Browser die jeweilige Drittseite in einem neuen Tab. Beim Start fragt der Worker außerdem bei GitHub nach den aktuellen Browser-Versionen, der Vergleich mit deinem Browser geschieht nur auf deinem Gerät. Wenn du auf „Prüfen lassen“ klickst, fragt er OSV, deps.dev (beide von Google) und npm nach Name und Version des Programms. Angaben über dich oder deinen Browser gibt er dabei nicht weiter. Der Link zu VirusTotal öffnet deren Seite mit der Prüfsumme der Datei erst, wenn du ihn anklickst."
    },
    {
      title: "5. Deine Rechte & sofortige Löschung lokaler Browserdaten",
      body: "Du hast nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20), Widerspruch (Art. 21) sowie Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO). Alle lokal in diesem Browser gespeicherten Daten kannst du jederzeit selbst per Klick vollständig entfernen:"
    }
  ];
  let hostingNotePara = null;
  for (const sec of privSections) {
    privInner.appendChild(el2("h3", null, sec.title));
    const p = el2("p", "legal-preline", sec.body);
    if (sec.id === "privacy-hosting-note") hostingNotePara = p;
    privInner.appendChild(p);
  }
  const storageStatus = el2("p", "muted-line", "Aktuelle lokale Browser-Nutzung wird ermittelt…");
  const actionsRow = el2("div", "legal-actions-row");
  const clearAllBtn = el2("button", "win-btn win-btn-danger", "Alle lokalen Browserdaten (Dateien, Programme, Einstellungen) sofort löschen");
  clearAllBtn.type = "button";
  clearAllBtn.addEventListener("click", async () => {
    const ok = await ctx.askConfirmDialog(
      "Alle lokalen Browserdaten löschen?",
      "Dadurch werden alle installierten Craft-Apps samt ihrer eigenen Einstellungen, deine OPFS-Arbeitsbereichsdateien samt früheren Versionen, der Release-Cache und alle Einstellungen des Desktops aus diesem Browser gelöscht."
    );
    if (!ok) return;
    await ctx.eraseAllBrowserData();
    const est = await getStorageEstimate();
    storageStatus.textContent = "Lokale Daten gelöscht · " + spaceLabel(est);
  });
  actionsRow.appendChild(clearAllBtn);
  privInner.append(storageStatus, actionsRow);
  panels.get("privacy").appendChild(privInner);
  const licInner = el2("div", "legal-panel-inner");
  licInner.appendChild(el2("h2", null, "Open-Source-Lizenzen, Marken & Haftung"));
  const ownLicense = el2("p");
  ownLicense.append(
    "Made with Marvin Kalani's ",
    externalLink("https://desktop.k-lani.com/", "desktop.k-lani.com"),
    " · ",
    externalLink("https://github.com/MarvKalani/k-lani-desktop/blob/main/LICENSE", "Apache License 2.0"),
    " · ",
    externalLink("https://github.com/MarvKalani/k-lani-desktop/blob/main/NOTICE", "NOTICE")
  );
  const asIs = el2("div", "legal-callout");
  asIs.append(el2("strong", null, "Ohne Gewähr („AS IS“)"), el2(
    "p",
    null,
    "Diese kostenlose Webseite, der Desktop und die Installationsanleitungen werden so bereitgestellt, wie sie sind. Du nutzt sie auf eigenes Risiko. Es gibt keine Zusage, dass sie fehlerfrei, verfügbar oder für einen bestimmten Zweck geeignet sind. Installierte Programme stammen von ihren jeweiligen Anbietern, deren Inhalte prüft K-LANI nicht. Halte von wichtigen Dateien eine Sicherung."
  ), el2(
    "p",
    null,
    "Soweit gesetzlich zulässig, ist die Haftung für Schäden ausgeschlossen, auch für verlorene Daten. Unberührt bleibt die Haftung bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit sowie nach dem Produkthaftungsgesetz."
  ));
  licInner.append(ownLicense, asIs);
  licInner.appendChild(
    el2(
      "p",
      "legal-preline",
      "• Die bereitgestellten WebAssembly-Anwendungen sind eigenständige Open-Source-Drittprojekte (überwiegend dual-lizenziert unter MIT License oder Apache License 2.0).\n• Der Desktop prüft die heruntergeladenen Originalarchive per SHA-256. Bei der Ausführung ergänzt der Desktop die HTML-Seite um lokale Funktionen, darunter den Dateiverlauf und die Anpassung von Community-Links. Die gespeicherten WASM-Dateien bleiben unverändert. Eingebettete Drittkomponenten (z. B. Schriftarten unter SIL Open Font License, Wörterbücher, Einzelbibliotheken) sind in den jeweiligen Upstream-Dateien NOTICE und ATTRIBUTION.md ausgewiesen.\n• Marken & Icons: Produkt- und Projektnamen gehören den jeweiligen Urhebern bzw. dem ArtCraft Team (docs/brand/LICENSE-brand.txt). Die verwendeten App-Icons stammen unverändert aus storytold/craft-launcher-assets (MIT OR Apache-2.0 bzw. MIT für NoteCraft); das nicht unter MIT/Apache-2.0 stehende Raben-Icon von „Craft Anything“ wird nicht verwendet, sondern durch ein eigenes neutrales SVG ersetzt."
    )
  );
  const localAttrNote = el2("p", "muted-line");
  localAttrNote.append(
    document.createTextNode("Lokale Upstream-Lizenzdokumentation im Paket: "),
    externalLink("./assets/app-icons/ICON-LICENSES.txt", "Lizenzen der 21 App-Symbole"),
    document.createTextNode(" · "),
    externalLink("./assets/app-icons/UPSTREAM-ATTRIBUTION.md", "Herkunft der Symbole"),
    document.createTextNode(" · "),
    externalLink("./assets/program-logos/ATTRIBUTION.md", "Programmlogos · Quellen und Lizenzen"),
    document.createTextNode(" · "),
    externalLink("./assets/app-icons/LICENSE-NoteCraft-Icon.txt", "LICENSE-NoteCraft-Icon.txt"),
    document.createTextNode(" · "),
    externalLink("./assets/LICENSE-Inter.txt", "Inter (SIL Open Font License)")
  );
  licInner.appendChild(localAttrNote);
  const noteLicenses = el2("p", "muted-line", "NoteCraft 0.0.37 · ");
  for (const name of ["LICENSE-MIT", "LICENSE-APACHE", "NOTICE", "ATTRIBUTION.md"]) {
    if (noteLicenses.children.length) noteLicenses.append(" · ");
    noteLicenses.append(externalLink("./assets/licenses/notecraft-0.0.37/" + name + ".txt", name));
  }
  licInner.append(noteLicenses);
  const tableWrap = el2("div", "legal-table-wrap");
  const table = el2("table", "win-table");
  const thead = document.createElement("thead");
  const htr = document.createElement("tr");
  for (const h of ["Anwendung", "Lizenz", "Repository & Upstream-Hinweise"]) {
    const th = el2("th", null, h);
    th.scope = "col";
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  const tbody = document.createElement("tbody");
  const installed = ctx.getInstalledMap();
  for (const app of ctx.getCatalog()) {
    const tr = document.createElement("tr");
    const tdApp = el2("td", null, app.name);
    const tdLic = el2("td", null, app.license || "MIT OR Apache-2.0");
    const tdLinks = el2("td", "legal-links-cell");
    const version = encodeURIComponent(installed[app.id]?.installedTag || "main");
    tdLinks.append(
      externalLink(`https://github.com/${app.repo}`, app.repo),
      document.createTextNode(" · "),
      externalLink(`https://github.com/${app.repo}/blob/${version}/LICENSE-MIT`, "MIT"),
      document.createTextNode(" · "),
      externalLink(`https://github.com/${app.repo}/blob/${version}/NOTICE`, "NOTICE"),
      document.createTextNode(" · "),
      externalLink(`https://github.com/${app.repo}/blob/${version}/LICENSE-APACHE`, "Apache-2.0")
    );
    tr.append(tdApp, tdLic, tdLinks);
    tbody.appendChild(tr);
  }
  table.append(thead, tbody);
  tableWrap.appendChild(table);
  licInner.appendChild(tableWrap);
  panels.get("licenses").appendChild(licInner);
  for (const panel2 of panels.values()) panel2.translate = false;
  const note2 = el2("p", "legal-language muted-line", "Die Rechtstexte gelten in der deutschen Fassung.");
  shell.append(tablist, note2, panels.get("impressum"), panels.get("privacy"), panels.get("licenses"));
  container.replaceChildren(shell);
  (async () => {
    try {
      const resp = await fetch("/api/site-info", { signal: AbortSignal.timeout(8e3) });
      if (resp.ok) {
        const info = await resp.json();
        if (!info.configured) {
          impWarn.hidden = false;
          impWarn.textContent = `Hinweis für den Betreiber: Es sind noch Platzhalter hinterlegt. Bitte vor dem Live-Gang auf ${info.domain} eine site-config.json (siehe site-config.example.json) oder die Umgebungsvariablen IMPRESSUM_* setzen.`;
        }
        const imp = info.impressum || {};
        const rows = [
          ["Diensteanbieter", imp.name],
          imp.representative ? ["Vertretungsberechtigt", imp.representative] : null,
          ["Anschrift", [imp.street, imp.city, imp.country].filter(Boolean).join(", ")],
          ["E-Mail", imp.email],
          imp.phone ? ["Telefon", imp.phone] : null,
          imp.vatId ? ["USt-IdNr.", imp.vatId] : null,
          imp.responsibleMStV ? ["Verantwortlich (§ 18 Abs. 2 MStV)", imp.responsibleMStV] : null,
          ["Domain / Instanz", info.domain]
        ].filter(Boolean);
        const dlNodes = [];
        for (const [k, v] of rows) {
          dlNodes.push(el2("dt", null, k), el2("dd", null, v));
        }
        impDl.replaceChildren(...dlNodes);
        if (hostingNotePara && info.privacy?.hostingNote) {
          hostingNotePara.textContent = info.privacy.hostingNote;
        }
      }
    } catch {
    }
    const est = await getStorageEstimate();
    storageStatus.textContent = spaceLabel(est);
  })();
  return { selectTab };
}

// desktop.js
init_offline();
init_opfs();

// webmcp.js
init_recent();
init_opfs();
var CAPABILITIES_HINT = "Die Befehle dieser Version sind noch nicht bekannt. Starte die App mit desktop_launch_app und frage danach desktop_get_app_capabilities ab.";
function normalizePathSegments(rawPath, { expectFile = false } = {}) {
  const parts2 = String(rawPath || "").split("/").map((s) => s.trim()).filter((s) => s && s !== "." && s !== "..");
  if (expectFile) {
    if (parts2.length === 0) throw new Error("Dateiname darf nicht leer sein.");
    return { dirSegments: parts2.slice(0, -1), fileName: parts2[parts2.length - 1] };
  }
  return { dirSegments: parts2, fileName: null };
}
function summarizeCommands(rawCmds) {
  const arr = Array.isArray(rawCmds) ? rawCmds : Array.isArray(rawCmds?.commands) ? rawCmds.commands : [];
  const categoriesSet = /* @__PURE__ */ new Set();
  const commands = [];
  for (const item of arr) {
    if (!item || typeof item.id !== "string") continue;
    const loc = typeof item.location === "string" ? item.location.trim() : "";
    if (loc) categoriesSet.add(loc);
    const paramsStr = typeof item.params === "string" ? item.params : JSON.stringify(item.params || {});
    commands.push({
      id: item.id,
      label: String(item.label || item.id),
      location: loc,
      params: paramsStr.length > 360 ? `${paramsStr.slice(0, 357)}…` : paramsStr,
      enabled: item.enabled !== false,
      shortcut: String(item.shortcut || "")
    });
  }
  return { commands, categories: [...categoriesSet] };
}
async function readCapabilities(appId, installedTag, api, hasHostBridge = false) {
  const base2 = {
    appId,
    installedTag: installedTag || "unbekannt",
    scannedAt: (/* @__PURE__ */ new Date()).toISOString(),
    hasWebApi: false,
    hasHostBridge: Boolean(hasHostBridge),
    commandCount: 0,
    categories: [],
    commands: [],
    supportsDocInspect: false,
    supportsUiInspect: false,
    supportsScreenshot: false
  };
  if (!api || typeof api.commands !== "function") return base2;
  const rawCmds = await api.commands();
  const { commands, categories } = summarizeCommands(rawCmds);
  return {
    ...base2,
    hasWebApi: true,
    commandCount: commands.length,
    categories,
    commands,
    supportsDocInspect: typeof api.docInspect === "function",
    supportsUiInspect: typeof api.uiInspect === "function",
    supportsScreenshot: typeof api.screenshot === "function"
  };
}
function initWebMcpController(host) {
  const modelContext = document.modelContext || navigator.modelContext;
  const hasNativeWebMcp = typeof modelContext?.registerTool === "function";
  let toolCount = 0;
  let activeAbort = null;
  let syncQueue = Promise.resolve();
  async function ensureAppProbed(appId, { force = false } = {}) {
    const app = host.getCatalog().find((a) => a.id === appId);
    const inst = host.getInstalledMap()[appId];
    if (!app || !inst) return null;
    if (!force) {
      const cached = host.getCapabilitiesMapState()[appId];
      if (cached && cached.installedTag === inst.installedTag) {
        return cached;
      }
    }
    const openWin = host.findOpenAppWindow(appId);
    const api = openWin?.installedTag === inst.installedTag ? openWin.craft?.api : null;
    if (api?.commands) {
      const cap = await readCapabilities(appId, inst.installedTag, api, openWin.hasHostBridge);
      if (cap.commandCount > 0) {
        await saveAppCapabilities(appId, cap);
        await host.reloadCapabilitiesAndSync();
        return cap;
      }
    }
    return null;
  }
  async function ensureRunningCraftApi(appId, fileToOpen = null) {
    const inst = host.getInstalledMap()[appId];
    if (!inst) {
      throw new Error(`App "${appId}" ist nicht lokal im OPFS installiert. Bitte zuerst mit desktop_install_app installieren.`);
    }
    let win = host.findOpenAppWindow(appId);
    if (!win || fileToOpen) {
      win = await host.launchCraftAppAndWait(appId, fileToOpen ? { fileToOpen } : {});
    } else {
      host.focusWindow(win.id);
    }
    const start = Date.now();
    while (Date.now() - start < 15e3) {
      const api = win.craft?.api;
      if (api && typeof api.commands === "function") {
        const cached = host.getCapabilitiesMapState()[appId];
        if (win.installedTag === inst.installedTag && cached?.installedTag !== inst.installedTag) {
          const cap = await readCapabilities(appId, inst.installedTag, api, true);
          await saveAppCapabilities(appId, cap);
          await host.reloadCapabilitiesAndSync();
        }
        return { win, api };
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`"${appId}" (${inst.installedTag}) stellt aktuell keine JavaScript-/WebMCP-Befehls-API (window.${appId}) bereit.`);
  }
  async function registerAllToolsInternal() {
    if (!hasNativeWebMcp) return;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
      await Promise.resolve();
    }
    if (localStorage.getItem("desktop-webmcp") !== "on") {
      toolCount = 0;
      return;
    }
    const ac = new AbortController();
    activeAbort = ac;
    toolCount = 0;
    const regOpts = { signal: ac.signal };
    const catalog2 = host.getCatalog();
    const installed = host.getInstalledMap();
    const releases = host.getReleaseCache();
    const caps = host.getCapabilitiesMapState();
    const safeReg = async (toolDef) => {
      if (ac.signal.aborted) return;
      await modelContext.registerTool(toolDef, regOpts);
      toolCount++;
    };
    await safeReg({
      name: "desktop_list_apps",
      description: "Listet alle verfügbaren Katalog-Apps samt Installationsstatus, installierter Version, GitHub-Latest-Cache und erkannten WebMCP-Fähigkeiten auf.",
      inputSchema: { type: "object", properties: {} },
      async execute() {
        const curCatalog = host.getCatalog();
        const curInst = host.getInstalledMap();
        const curRel = host.getReleaseCache();
        const curCaps = host.getCapabilitiesMapState();
        return curCatalog.map((app) => {
          const inst = curInst[app.id];
          const rel = curRel[app.repo];
          const cap = curCaps[app.id];
          return {
            id: app.id,
            name: app.name,
            repo: app.repo,
            webSupported: Boolean(app.webSupported),
            installed: Boolean(inst),
            installedTag: inst?.installedTag || null,
            latestCachedTag: rel?.tag || null,
            hasUpdate: Boolean(inst && rel?.tag && rel.tag !== inst.installedTag),
            webApiDiscovered: Boolean(cap && cap.installedTag === inst?.installedTag),
            hasWebApi: Boolean(cap?.hasWebApi),
            commandCount: cap?.commandCount || 0,
            hasHostBridge: Boolean(cap?.hasHostBridge)
          };
        });
      }
    });
    await safeReg({
      name: "desktop_check_updates",
      description: "Prüft auf GitHub die neuesten Releases aller WebAssembly-Apps im Katalog.",
      inputSchema: { type: "object", properties: {} },
      async execute() {
        await host.checkAllUpdates();
        const curInst = host.getInstalledMap();
        const curRel = host.getReleaseCache();
        return host.getCatalog().filter((a) => a.webSupported).map((a) => ({
          id: a.id,
          installedTag: curInst[a.id]?.installedTag || null,
          latestTag: curRel[a.repo]?.tag || null,
          hasUpdate: Boolean(curInst[a.id] && curRel[a.repo]?.tag && curRel[a.repo].tag !== curInst[a.id].installedTag)
        }));
      }
    });
    await safeReg({
      name: "desktop_install_app",
      description: "Installiert oder aktualisiert eine Web-App direkt von den offiziellen GitHub-Releases (SHA-256-geprüft) in den lokalen Browser-OPFS ohne sie zu starten. Befehle einer neuen Version sind nach dem ersten Start mit desktop_launch_app bekannt.",
      inputSchema: {
        type: "object",
        properties: {
          appId: { type: "string", description: 'App-ID aus desktop_list_apps, z. B. "wordcraft", "gridcraft", "photocraft".' },
          forceRefresh: { type: "boolean", description: "Optional: Erzwingt frische GitHub-Release-Abfrage." }
        },
        required: ["appId"]
      },
      async execute(raw) {
        const appId = raw?.appId;
        const ok = await host.installAppById(appId, {
          forceRefresh: Boolean(raw?.forceRefresh),
          autoLaunch: false,
          autoClose: true
        });
        if (!ok) {
          throw new Error(`Installation von "${appId}" abgebrochen oder fehlgeschlagen.`);
        }
        const inst = host.getInstalledMap()[appId];
        const cap = await ensureAppProbed(appId, { force: false });
        return {
          installed: true,
          appId,
          installedTag: inst?.installedTag || null,
          sha256Verified: Boolean(inst?.sha256Verified),
          totalBytes: inst?.totalBytes || 0,
          note: cap ? void 0 : CAPABILITIES_HINT,
          capabilities: cap ? {
            hasWebApi: cap.hasWebApi,
            hasHostBridge: cap.hasHostBridge,
            commandCount: cap.commandCount,
            categories: cap.categories,
            supportsDocInspect: cap.supportsDocInspect,
            supportsUiInspect: cap.supportsUiInspect
          } : null
        };
      }
    });
    await safeReg({
      name: "desktop_uninstall_app",
      description: "Deinstalliert eine installierte WASM-App aus dem lokalen Browser-OPFS (nach Nutzerbestätigung im Dialog).",
      inputSchema: {
        type: "object",
        properties: {
          appId: { type: "string" }
        },
        required: ["appId"]
      },
      async execute(raw) {
        const appId = raw?.appId;
        await host.uninstallAppById(appId);
        return {
          uninstalled: !host.getInstalledMap()[appId],
          appId
        };
      }
    });
    await safeReg({
      name: "desktop_launch_app",
      description: 'Startet ein System-Tool ("sys-explorer", "sys-notes", "sys-calc", "sys-settings", "sys-legal") oder eine installierte WASM-App und öffnet optional eine Datei aus dem OPFS-Arbeitsbereich.',
      inputSchema: {
        type: "object",
        properties: {
          appId: { type: "string", description: "App-ID oder System-ID." },
          filePath: { type: "string", description: 'Optionaler Dateipfad im OPFS-Arbeitsbereich, z. B. "Dokumente/Beispiel-Brief.rtf".' }
        },
        required: ["appId"]
      },
      async execute(raw) {
        const appId = raw?.appId;
        if (String(appId).startsWith("sys-")) {
          host.launchSystemApp(appId);
          return { launched: appId, kind: "system" };
        }
        let fileToOpen = null;
        let saveCallback = null;
        if (raw?.filePath) {
          const { dirSegments, fileName: fileName2 } = normalizePathSegments(raw.filePath, { expectFile: true });
          const ws = await getWorkspaceRootHandle();
          const bytes = await readFileBytes(ws, dirSegments, fileName2);
          fileToOpen = { name: fileName2, bytes, ref: documentRef(ws, dirSegments, fileName2) };
          saveCallback = async (newName, outBytes) => {
            const finalName = newName || fileName2;
            await writeFileBytes(ws, dirSegments, finalName, outBytes);
            host.notifyExplorerRefresh();
            return finalName;
          };
        }
        const win = await host.launchCraftAppAndWait(appId, { fileToOpen, onHostSave: saveCallback });
        const inst = host.getInstalledMap()[appId];
        return {
          launched: appId,
          installedTag: inst?.installedTag || null,
          title: win.title
        };
      }
    });
    await safeReg({
      name: "desktop_files_list",
      description: 'Listet Dateien und Ordner im lokalen Browser-OPFS-Arbeitsbereich ("workspace/") auf.',
      inputSchema: {
        type: "object",
        properties: {
          folder: { type: "string", description: 'Optionaler Unterordner, z. B. "Dokumente" oder "Tabellen". Leer für Stammverzeichnis.' }
        }
      },
      async execute(raw) {
        const { dirSegments } = normalizePathSegments(raw?.folder || "");
        const ws = await getWorkspaceRootHandle();
        return listDirectory(ws, dirSegments);
      }
    });
    await safeReg({
      name: "desktop_files_read",
      description: 'Liest eine Textdatei aus dem lokalen OPFS-Arbeitsbereich ("workspace/").',
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: 'Pfad im Arbeitsbereich, z. B. "Dokumente/Willkommen.txt".' }
        },
        required: ["path"]
      },
      async execute(raw) {
        const { dirSegments, fileName: fileName2 } = normalizePathSegments(raw?.path, { expectFile: true });
        const ws = await getWorkspaceRootHandle();
        const bytes = await readFileBytes(ws, dirSegments, fileName2);
        return {
          path: [...dirSegments, fileName2].join("/"),
          size: bytes.byteLength,
          text: new TextDecoder().decode(bytes)
        };
      }
    });
    await safeReg({
      name: "desktop_files_write",
      description: "Schreibt oder aktualisiert eine Textdatei im lokalen OPFS-Arbeitsbereich (fragt beim Überschreiben existierender Dateien nach Bestätigung).",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: 'Zielpfad, z. B. "Dokumente/Entwurf.txt".' },
          content: { type: "string", description: "Zu speichernder UTF-8-Textinhalt." }
        },
        required: ["path", "content"]
      },
      async execute(raw) {
        const { dirSegments, fileName: fileName2 } = normalizePathSegments(raw?.path, { expectFile: true });
        const ws = await getWorkspaceRootHandle();
        const existing = await listDirectory(ws, dirSegments).catch(() => []);
        if (existing.some((item) => item.name === fileName2 && item.kind === "file")) {
          const ok = await host.askConfirmDialog(
            "Datei überschreiben (WebMCP)?",
            `Ein KI-Agent möchte die bestehende Datei „${[...dirSegments, fileName2].join("/")}“ im OPFS überschreiben. Zulassen?`
          );
          if (!ok) return { written: false, cancelled: true };
        }
        const savedName = await writeFileBytes(ws, dirSegments, fileName2, new TextEncoder().encode(String(raw?.content ?? "")), { always: true });
        host.notifyExplorerRefresh();
        return { written: true, path: [...dirSegments, savedName].join("/") };
      }
    });
    await safeReg({
      name: "desktop_get_app_capabilities",
      description: "Ermittelt oder liest die konkreten Fähigkeiten (Web-API-Befehle, Kategorien, Host-Bridge) genau der aktuell installierten Version einer App. Startet die App nicht: Nach Installation oder Update zuerst desktop_launch_app aufrufen.",
      inputSchema: {
        type: "object",
        properties: {
          appId: { type: "string" },
          forceRescan: { type: "boolean", description: "Optional: Liest die Befehle neu aus dem geöffneten App-Fenster." }
        },
        required: ["appId"]
      },
      async execute(raw) {
        const inst = host.getInstalledMap()[raw?.appId];
        if (!inst) {
          throw new Error(`App "${raw?.appId}" ist nicht installiert.`);
        }
        const cap = await ensureAppProbed(raw.appId, { force: Boolean(raw.forceRescan) });
        if (!cap) return { appId: raw.appId, installedTag: inst.installedTag, scannedAt: null, note: CAPABILITIES_HINT };
        return {
          appId: cap.appId,
          installedTag: cap.installedTag,
          scannedAt: cap.scannedAt,
          hasWebApi: cap.hasWebApi,
          hasHostBridge: cap.hasHostBridge,
          commandCount: cap.commandCount,
          categories: cap.categories,
          supportsDocInspect: cap.supportsDocInspect,
          supportsUiInspect: cap.supportsUiInspect,
          sampleCommands: cap.commands.slice(0, 20)
        };
      }
    });
    for (const app of catalog2) {
      const inst = installed[app.id];
      const cap = caps[app.id];
      if (!inst || !cap || cap.installedTag !== inst.installedTag || !cap.hasWebApi) continue;
      const toolName = `${app.id.replace(/[^a-z0-9_]/gi, "_")}_run`;
      const topCats = cap.categories.slice(0, 8).join(", ");
      const actions = ["search_commands", "execute"];
      if (cap.supportsDocInspect) actions.push("docInspect");
      if (cap.supportsUiInspect) actions.push("uiInspect");
      await safeReg({
        name: toolName,
        description: `Steuert ${app.name} (${inst.installedTag}, ${cap.commandCount} erkannte Befehle${topCats ? `; Kategorien u. a.: ${topCats}` : ""}). Nutze action="search_commands" um aktuelle Befehls-IDs und Parameter dieser Version zu finden, "execute" zum Ausführen${cap.supportsDocInspect ? ', "docInspect" zum Lesen des Dokumentinhalts' : ""}${cap.supportsUiInspect ? ', "uiInspect" für UI-Status' : ""}.`,
        inputSchema: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: actions,
              description: "Aktion für die installierte App-Version."
            },
            query: {
              type: "string",
              description: 'Suchbegriff für action="search_commands" (z. B. "bold", "table", "file.new").'
            },
            category: {
              type: "string",
              description: 'Optionaler Kategorie-/Location-Filter für action="search_commands".'
            },
            command: {
              type: "string",
              description: 'Exakte Befehls-ID für action="execute" (z. B. "file.new", "text.insert").'
            },
            params: {
              type: "object",
              description: 'Parameter-Objekt für action="execute" gemäß search_commands.'
            }
          },
          required: ["action"]
        },
        async execute(raw) {
          const action2 = raw?.action;
          const curCap = host.getCapabilitiesMapState()[app.id];
          if (action2 === "search_commands") {
            const q = String(raw?.query || "").trim().toLowerCase();
            const catFilter = String(raw?.category || "").trim().toLowerCase();
            let list2 = curCap?.commands || [];
            const live = host.findOpenAppWindow(app.id)?.craft?.api;
            if (live?.commands) {
              try {
                const liveSummary = summarizeCommands(await live.commands());
                list2 = liveSummary.commands;
              } catch {
              }
            }
            const filtered = list2.filter((c) => {
              const matchesQuery = !q || c.id.toLowerCase().includes(q) || c.label.toLowerCase().includes(q) || c.location.toLowerCase().includes(q);
              const matchesCat = !catFilter || c.location.toLowerCase().includes(catFilter);
              return matchesQuery && matchesCat;
            });
            return {
              appId: app.id,
              installedTag: inst.installedTag,
              totalCommands: list2.length,
              matchCount: filtered.length,
              matches: filtered.slice(0, 35)
            };
          }
          const { win, api } = await ensureRunningCraftApi(app.id);
          if (action2 === "docInspect") return api.docInspect();
          if (action2 === "uiInspect") return api.uiInspect();
          if (action2 === "execute") {
            if (!raw?.command) throw new Error('Parameter "command" fehlt.');
            const execRes = await api.execute(raw.command, raw.params || {});
            if (!/^(ui\.backstage|file\.(info|options|recover|properties|protect|versions|compatibility|share)|tools\.customize)/i.test(raw.command)) {
              try {
                const uiState = typeof api.uiInspect === "function" ? await api.uiInspect() : null;
                if (uiState?.ui?.backstage && typeof api.request === "function") {
                  await api.request("ui.key", { key: "Escape" }).catch(() => {
                  });
                }
              } catch {
              }
            }
            win.refreshFiles?.();
            return execRes;
          }
          throw new Error(`Unbekannte Aktion: ${action2}`);
        }
      });
    }
  }
  function syncTools2() {
    syncQueue = syncQueue.then(() => registerAllToolsInternal()).catch(() => {
    });
    return syncQueue;
  }
  async function onAppUninstalled(appId) {
    await deleteAppCapabilities(appId);
    await host.reloadCapabilitiesAndSync();
  }
  return {
    supported: hasNativeWebMcp,
    get toolCount() {
      return toolCount;
    },
    syncTools: syncTools2,
    onAppUninstalled
  };
}

// desktop.js
function svgIcon(bg, fg, pathMarkup) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect x="3" y="3" width="42" height="42" rx="10" fill="${bg}"/><g fill="none" stroke="${fg}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${pathMarkup}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
var SYSTEM_APPS = [
  {
    id: "sys-explorer",
    name: "Dateien",
    kind: "system",
    tagline: "Lokale Dateien (OPFS / PC-Ordner)",
    iconUrl: "./assets/files.svg"
  },
  {
    id: "sys-notes",
    name: "Notizen",
    kind: "system",
    tagline: "Lokaler Text- & Notizeditor",
    iconUrl: "./assets/notes.svg"
  },
  {
    id: "sys-calc",
    name: "Taschenrechner",
    kind: "system",
    tagline: "Standard-Rechner mit Verlauf",
    iconUrl: "./assets/calc.svg"
  },
  {
    id: "sys-settings",
    name: "App-Center",
    kind: "system",
    tagline: "Installieren, aktualisieren, entfernen",
    iconUrl: "./assets/apps.svg"
  },
  {
    id: "sys-legal",
    name: "Recht & Info",
    kind: "system",
    tagline: "Impressum, Datenschutz & Lizenzen",
    iconUrl: svgIcon("#0f766e", "#ffffff", '<path d="M24 11v26M14 17h20M11 26l4-9 4 9a4 4 0 0 1-8 0zM29 26l4-9 4 9a4 4 0 0 1-8 0zM18 37h12"/>')
  }
].map(withOwnIcon);
var state = {
  catalog: [],
  installed: {},
  releases: {},
  capabilities: {},
  windows: /* @__PURE__ */ new Map(),
  // winId -> window metadata
  nextWinSeq: 1,
  topZ: 10,
  focusedWinId: null,
  theme: localStorage.getItem("klani-desktop-theme") || "system",
  explorerRefreshes: /* @__PURE__ */ new Set(),
  calCursor: /* @__PURE__ */ new Date()
};
var windowLayerEl = document.getElementById("window-layer");
var taskbarWindowsEl = document.getElementById("taskbar-windows");
var menuAnchorEl = document.getElementById("desktop-menu-anchor");
var contextMenuEl = document.getElementById("icon-context-menu");
var contextListEl = document.getElementById("icon-context-list");
var startMenuEl = document.getElementById("start-menu");
var startSearchEl = document.getElementById("start-search");
var startPinnedEl = document.getElementById("start-pinned");
var startStorageInfoEl = document.getElementById("start-storage-info");
var trayAppsStatusEl = document.getElementById("tray-apps-status");
function applyTheme(mode3) {
  state.theme = mode3;
  localStorage.setItem("klani-desktop-theme", mode3);
  if (mode3 === "system") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", mode3);
  }
}
applyTheme(state.theme);
var swTrustedPolicy = null;
function getTrustedSwScriptUrl() {
  if (window.trustedTypes && typeof window.trustedTypes.createPolicy === "function") {
    if (!swTrustedPolicy) {
      swTrustedPolicy = window.trustedTypes.createPolicy("klani-sw", {
        createScriptURL: (url) => {
          if (url === "/sw.js") return url;
          throw new TypeError(`Nicht freigegebene Service-Worker-URL: ${url}`);
        }
      });
    }
    return swTrustedPolicy.createScriptURL("/sw.js");
  }
  return "/sw.js";
}
var workerReady;
function ensureServiceWorkerReady() {
  workerReady ||= registerWorker().catch((error) => {
    workerReady = null;
    throw error;
  });
  return workerReady;
}
async function registerWorker() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Dieser Browser unterstützt keine Service Worker.");
  }
  const register = () => navigator.serviceWorker.register(getTrustedSwScriptUrl(), { scope: "/", updateViaCache: "none" });
  const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const registration = await register().catch(() => later(1e3).then(register)).catch(() => later(4e3).then(register));
  await navigator.serviceWorker.ready;
  if (navigator.serviceWorker.controller) persist(() => registration.update()).catch(() => {
  });
  offerUpdates(registration, () => !state.windows.size || askConfirmDialog(
    "Desktop neu laden?",
    "Alle offenen Fenster werden geschlossen. Speichere vorher deine Änderungen."
  ));
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      const timer2 = setTimeout(resolve, 1200);
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {
          clearTimeout(timer2);
          resolve();
        },
        { once: true }
      );
    });
  }
}
var questions = Promise.resolve();
function askConfirmDialog(title, message, { ok = "Bestätigen", translated = false, choices = [], choicesTitle = "" } = {}) {
  const ask = () => new Promise((resolve) => {
    const dlg = byId3("confirm-dialog");
    const texts = [byId3("confirm-dialog-title"), byId3("confirm-dialog-msg")];
    for (const el5 of texts) el5.translate = !translated;
    texts[0].textContent = title;
    texts[1].textContent = message;
    byId3("confirm-dialog-ok").textContent = ok;
    const boxes = choices.map(([key3, text3]) => {
      const label = document.createElement("label"), box = document.createElement("input");
      box.type = "checkbox";
      box.checked = true;
      box.value = key3;
      label.append(box, text3);
      return label;
    });
    const heading = document.createElement("strong");
    heading.textContent = choicesTitle;
    byId3("confirm-dialog-choices").replaceChildren(...boxes.length ? [heading, ...boxes] : []);
    dlg.returnValue = "";
    dlg.addEventListener("close", () => {
      const val = dlg.returnValue;
      dlg.returnValue = "";
      const unchecked = boxes.map((label) => label.firstChild).filter((box) => !box.checked).map((box) => box.value);
      resolve(val === "ok" && (boxes.length ? { unchecked } : true));
    }, { once: true });
    dlg.showModal();
  });
  const answer = questions.then(ask);
  questions = answer.catch(() => {
  });
  return answer;
}
function askPromptDialog(title, label, defaultValue = "") {
  const dlg = document.getElementById("prompt-dialog");
  const input = document.getElementById("prompt-dialog-input");
  document.getElementById("prompt-dialog-title").textContent = title;
  document.getElementById("prompt-dialog-label").textContent = label;
  input.value = t(defaultValue);
  dlg.querySelector('[value="cancel"]').onclick = () => dlg.close("cancel");
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  dlg.returnValue = "";
  dlg.addEventListener(
    "close",
    () => {
      const val = dlg.returnValue === "ok" ? input.value.trim() : null;
      dlg.returnValue = "";
      resolve(val);
    },
    { once: true }
  );
  dlg.showModal();
  input.select();
  return promise;
}
function askOpenWithDialog(fileName2, appId) {
  const app = state.catalog.find((a) => a.id === appId);
  const dlg = document.getElementById("openwith-dialog");
  document.getElementById("openwith-dialog-title").textContent = `Passende WASM-App: ${app?.name || appId}`;
  document.getElementById("openwith-dialog-msg").textContent = `„${fileName2}“ ist ${app?.name || appId} zugeordnet. Die App ist noch nicht im lokalen Speicher installiert. Jetzt direkt von GitHub in deinen Browser-OPFS laden?`;
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  dlg.returnValue = "";
  dlg.addEventListener(
    "close",
    () => {
      const val = dlg.returnValue || "cancel";
      dlg.returnValue = "";
      resolve(val);
    },
    { once: true }
  );
  dlg.showModal();
  return promise;
}
function openAppDetailsDialog(app) {
  const inst = state.installed[app.id];
  const rel = state.releases[app.repo];
  const cap = state.capabilities[app.id];
  let webMcpLabel = "—";
  if (inst) {
    if (cap && cap.installedTag === inst.installedTag) {
      webMcpLabel = cap.hasWebApi ? `${cap.installedTag}: ${cap.commandCount} Befehle erkannt (craft-web-api ✓)` : `${cap.installedTag}: Keine Page-API (window.${app.id}) in dieser Version`;
    } else {
      webMcpLabel = "Wird beim ersten Start dieser Version erkannt";
    }
  }
  const rows = [
    ["Quelle (GitHub)", `https://github.com/${app.repo}`],
    ["Web-WASM verfügbar", app.webSupported ? "Ja (offizielles Release-ZIP)" : "Nein (aktuell kein Web-WASM-Build)"],
    ["Installiert im OPFS", inst ? `Ja (${inst.installedTag})` : "Nein"],
    ["GitHub Latest", rel?.tag || (app.webSupported ? "Noch nicht geprüft" : "—")],
    ["WebMCP / Page-API", webMcpLabel],
    ["SHA-256 (ZIP)", inst ? `${inst.sha256}${inst.sha256Verified ? " (gegen SHA256SUMS.txt geprüft ✓)" : ""}` : "—"],
    ["Lokale Größe", inst ? `${formatBytes(inst.totalBytes)} (${inst.fileCount} Dateien)` : "—"],
    ["Installiert am", inst ? new Date(inst.installedAt).toLocaleString(locale()) : "—"]
  ];
  showDetailsDialog(`${app.name} — Eigenschaften`, app.iconUrl, app.name, app.tagline, rows);
}
function showDetailsDialog(title, icon2, name, tagline, rows) {
  byId3("details-dialog-title").textContent = title;
  setIcon(byId3("details-dialog-icon"), icon2);
  byId3("details-dialog-name").textContent = name;
  byId3("details-dialog-tagline").textContent = tagline || "";
  byId3("details-dialog-list").replaceChildren(...rows.flatMap(([label, value]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = label;
    if (/^https:\/\/\S+$/.test(value)) {
      const link = document.createElement("a");
      link.href = link.textContent = value;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      dd.append(link);
    } else dd.textContent = value;
    return [dt, dd];
  }));
  const dlg = byId3("details-dialog");
  byId3("details-dialog-check").replaceChildren();
  dlg.returnValue = "";
  if (!dlg.open) dlg.showModal();
}
async function openProgramDetails(item, entry) {
  startMenuEl.hidePopover?.();
  const { listPermissions: listPermissions2 } = await Promise.resolve().then(() => (init_recipe(), recipe_exports));
  const guide2 = entry.recipe || entry, rights = guide2.format ? listPermissions2(guide2) : [];
  showDetailsDialog(item.name + " — Eigenschaften", item.iconUrl, item.name, item.detail, [
    ["Quelle", item.origin || "—"],
    ["Autor", item.by || "—"],
    ["Lizenz", item.license || "Lizenz bei der Quelle prüfen"],
    ...item.logo ? [["Logo", item.logo]] : [],
    ["Freigaben", rights.length ? rights.map(([key3, text3]) => (entry.denied?.includes(key3) ? "✕ " + t("Abgelehnt") + " · " : "") + t(text3)).join("\n") : "Keine. Das Programm sieht nur, was du ihm selbst übergibst."],
    ["Installiert", item.installed ? item.version + " · " + formatSize(item.bytes) : "Nein"],
    ...Object.entries(entry.parts && item.installed ? entry.parts : {}).map(([name, part]) => ["Bestandteil " + name, part.version + " · " + formatSize(part.bytes)]),
    ...entry.hash ? [["SHA-256", entry.hash]] : []
  ]);
  if (guide2.format) {
    const { checkView: checkView2, filesOf: filesOf2 } = await Promise.resolve().then(() => (init_check(), check_exports));
    byId3("details-dialog-check").replaceChildren(checkView2(filesOf2(entry)));
  }
}
var pickerCtrl = {
  rootHandle: null,
  sourceLabel: "OPFS",
  path: [],
  selectedFile: null,
  resolve: null
};
async function renderPickerDirectory() {
  if (!pickerCtrl.rootHandle) {
    pickerCtrl.rootHandle = await getWorkspaceRootHandle();
    pickerCtrl.sourceLabel = "OPFS";
  }
  const listEl = document.getElementById("pick-file-list");
  const pathEl = document.getElementById("pick-file-path");
  const upBtn = document.getElementById("pick-file-up");
  const confirmBtn = document.getElementById("pick-file-confirm");
  const toggleBtn = document.getElementById("pick-file-source-toggle");
  toggleBtn.hidden = !workspace.active;
  document.querySelector(".picker-quick-row").hidden = pickerCtrl.rootHandle === workspace.active;
  if (workspace.active) {
    toggleBtn.textContent = pickerCtrl.rootHandle === workspace.active ? "Zu OPFS wechseln" : `Zu PC: ${workspace.active.name}`;
  }
  const items = await listDirectory(pickerCtrl.rootHandle, pickerCtrl.path);
  items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name, locale(), { numeric: true, sensitivity: "base" });
  });
  pickerCtrl.selectedFile = null;
  confirmBtn.disabled = true;
  upBtn.disabled = pickerCtrl.path.length === 0;
  pathEl.textContent = `${pickerCtrl.sourceLabel} › ${pickerCtrl.path.length ? pickerCtrl.path.join(" › ") : "Stammverzeichnis"}`;
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted-line";
    empty.style.padding = "12px";
    empty.textContent = "Dieser Ordner ist leer.";
    listEl.replaceChildren(empty);
    return;
  }
  const rows = items.map((item) => {
    const btn2 = document.createElement("button");
    btn2.type = "button";
    btn2.className = "picker-row";
    btn2.setAttribute("role", "option");
    const name = document.createElement("span");
    name.translate = false;
    name.textContent = `${item.kind === "directory" ? "📁" : "📄"} ${item.name}`;
    const meta = document.createElement("span");
    meta.className = "picker-row-meta";
    meta.textContent = item.kind === "directory" ? "Ordner" : formatBytes(item.size);
    btn2.append(name, meta);
    btn2.addEventListener("click", async () => {
      if (item.kind === "directory") {
        pickerCtrl.path = [...pickerCtrl.path, item.name];
        await renderPickerDirectory();
        return;
      }
      listEl.querySelectorAll(".picker-row.is-selected").forEach((r) => r.classList.remove("is-selected"));
      btn2.classList.add("is-selected");
      pickerCtrl.selectedFile = item.name;
      confirmBtn.disabled = false;
    });
    btn2.addEventListener("dblclick", () => {
      if (item.kind === "file") {
        pickerCtrl.selectedFile = item.name;
        document.getElementById("pick-file-dialog").close("ok");
      }
    });
    return btn2;
  });
  listEl.replaceChildren(...rows);
}
(function wirePickerDialogOnce() {
  const dlg = document.getElementById("pick-file-dialog");
  document.getElementById("pick-file-up").addEventListener("click", async () => {
    if (pickerCtrl.path.length === 0) return;
    pickerCtrl.path = pickerCtrl.path.slice(0, -1);
    await renderPickerDirectory();
  });
  document.getElementById("pick-file-source-toggle").addEventListener("click", async () => {
    if (!workspace.active) return;
    if (pickerCtrl.rootHandle === workspace.active) {
      pickerCtrl.rootHandle = await getWorkspaceRootHandle();
      pickerCtrl.sourceLabel = "OPFS";
    } else {
      pickerCtrl.rootHandle = workspace.active;
      pickerCtrl.sourceLabel = `PC: ${workspace.active.name}`;
    }
    pickerCtrl.path = [];
    await renderPickerDirectory();
  });
  dlg.querySelectorAll("[data-quick]").forEach((btn2) => {
    btn2.addEventListener("click", async () => {
      pickerCtrl.rootHandle = await getWorkspaceRootHandle();
      pickerCtrl.sourceLabel = "OPFS";
      const seg = btn2.dataset.quick;
      pickerCtrl.path = seg ? [seg] : [];
      await renderPickerDirectory();
    });
  });
  dlg.addEventListener("close", async () => {
    const val = dlg.returnValue;
    dlg.returnValue = "";
    const res = pickerCtrl.resolve;
    pickerCtrl.resolve = null;
    if (!res) return;
    if (val === "ok" && pickerCtrl.selectedFile) {
      const ref = documentRef(pickerCtrl.rootHandle, pickerCtrl.path, pickerCtrl.selectedFile);
      try {
        res(await resolveDocument(ref, appContext));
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
  const dlg = document.getElementById("pick-file-dialog");
  document.getElementById("pick-file-title").textContent = `Datei in ${appName} öffnen`;
  pickerCtrl.rootHandle = workspace.active || await getWorkspaceRootHandle();
  pickerCtrl.sourceLabel = workspace.active?.name || "OPFS";
  pickerCtrl.path = workspace.active ? [] : ["Dokumente"];
  await renderPickerDirectory().catch(async () => {
    pickerCtrl.path = [];
    await renderPickerDirectory();
  });
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  pickerCtrl.resolve = resolve;
  renderRecent(byId3("picker-recent"), app, async (ref) => {
    const picked = await resolveDocument(ref, appContext);
    pickerCtrl.resolve = null;
    dlg.close();
    resolve(picked);
  });
  dlg.returnValue = "";
  dlg.showModal();
  return promise;
}
var PLAIN_TEXT_FILE = /\.(txt|log)$/i;
var MARKDOWN_FILE = /\.(md|markdown)$/i;
var IMAGE_FILE = /\.(png|jpe?g|webp|svg)$/i;
var extensionOf = (name) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() || "";
var OPEN_WITH = "desktop-open-with";
function openWithChoices() {
  try {
    return JSON.parse(localStorage.getItem(OPEN_WITH)) || {};
  } catch {
    return {};
  }
}
function craftHandler(app) {
  return {
    key: app.id,
    name: app.name,
    detail: app.tagline,
    iconUrl: app.iconUrl,
    open: async (source) => launchCraftApp(app.id, { fileToOpen: { name: source.name, bytes: await source.read(), ref: source.ref }, onHostSave: source.saveBack })
  };
}
async function handlersFor(name) {
  const exact = [], others = [];
  const assigned = FILE_ASSOCIATIONS[extensionOf(name)];
  const assignedInstalled = Boolean(assigned && state.installed[assigned]);
  const notes = {
    key: "sys-notes",
    name: "Notizen",
    detail: "Als Text bearbeiten",
    iconUrl: "./assets/notes.svg",
    async open(source) {
      let text3;
      try {
        text3 = new TextDecoder("utf-8", { fatal: true }).decode(await source.read());
        if (text3.includes("\0")) throw new Error();
      } catch {
        throw new Error("Keine UTF-8-Textdatei. Wähle über „Mit…“ eine passende App.");
      }
      appContext.openNotesForFile(source.name, text3, source.saveBack);
    }
  };
  (PLAIN_TEXT_FILE.test(name) || MARKDOWN_FILE.test(name) && !assignedInstalled ? exact : others).push(notes);
  if (IMAGE_FILE.test(name)) (assignedInstalled ? others : exact).push({
    key: "viewer",
    name: "Bildvorschau",
    detail: "Bild ansehen",
    iconUrl: "./assets/files.svg",
    open: async (source) => appContext.openBuiltinImageViewer(source.name, await source.read(), FILE_ASSOCIATIONS[extensionOf(source.name)])
  });
  for (const app of state.catalog) if (state.installed[app.id]) (app.id === assigned ? exact : others).push(craftHandler(app));
  const { programsFor: programsFor2, launch: launch2, symbolUrl: symbolUrl2, localText } = await Promise.resolve().then(() => (init_library(), library_exports));
  for (const row of await programsFor2(name).catch(() => [])) exact.push({
    key: "program:" + row.id,
    name: localText(row.recipe, row.name),
    detail: localText(row.recipe, row.recipe.description),
    iconUrl: symbolUrl2(row),
    async open(source) {
      if (source.size > row.recipe.open.maxBytes) throw new Error("Datei größer als " + formatSize(row.recipe.open.maxBytes) + ".");
      await launch2(row, extrasContext(), { name: source.name, bytes: await source.read(), saveCallback: source.saveBack, beside: source.beside });
    }
  });
  return { exact, others };
}
async function openFile(source) {
  const { exact, others } = await handlersFor(source.name), all = [...exact, ...others];
  const chosen = all.find((h) => h.key === openWithChoices()[extensionOf(source.name)]);
  if (chosen) return chosen.open(source);
  if (PLAIN_TEXT_FILE.test(source.name) || exact.length === 1) return exact[0].open(source);
  if (exact.length) return chooseHandler(source);
  const assigned = state.catalog.find((app) => app.id === FILE_ASSOCIATIONS[extensionOf(source.name)]);
  if (assigned?.webSupported) {
    const answer = await askOpenWithDialog(source.name, assigned.id);
    if (answer === "install") return await installAppById(assigned.id, { autoClose: true }) ? craftHandler(assigned).open(source) : void 0;
    if (answer !== "builtin") return;
  }
  return others.find((h) => h.key === "sys-notes").open(source);
}
async function chooseHandler(source) {
  const { exact, others } = await handlersFor(source.name);
  const dlg = byId3("choose-app-dialog"), extension = extensionOf(source.name), always = byId3("choose-app-always");
  byId3("choose-app-msg").textContent = `Womit möchtest du „${source.name}“ öffnen?`;
  byId3("choose-app-always-row").hidden = !extension;
  byId3("choose-app-always-label").textContent = `Für .${extension}-Dateien immer verwenden`;
  always.checked = !!openWithChoices()[extension];
  const handler = await new Promise((resolve) => {
    byId3("choose-app-list").replaceChildren(...[...exact, ...others].map((h) => {
      const btn2 = document.createElement("button");
      btn2.type = "button";
      btn2.className = "start-app-row";
      const img = document.createElement("img");
      setIcon(img, h.iconUrl);
      const label = document.createElement("span"), detail = document.createElement("small");
      label.textContent = h.name;
      detail.textContent = h.detail || "";
      label.append(detail);
      btn2.append(img, label);
      btn2.onclick = () => {
        resolve(h);
        dlg.close();
      };
      return btn2;
    }));
    dlg.addEventListener("close", () => resolve(null), { once: true });
    dlg.showModal();
  });
  if (!handler) return;
  if (extension) {
    const choices = openWithChoices();
    if (always.checked) choices[extension] = handler.key;
    else delete choices[extension];
    localStorage.setItem(OPEN_WITH, JSON.stringify(choices));
  }
  return handler.open(source);
}
async function installAppById(appId, { forceRefresh = false, autoLaunch = false, autoClose = false } = {}) {
  const app = state.catalog.find((a) => a.id === appId);
  if (!app) return false;
  if (!programsReady) {
    activate(app);
    return false;
  }
  if (!app.webSupported) {
    openAppDetailsDialog(app);
    return false;
  }
  const dlg = document.getElementById("install-dialog");
  if (dlg.open) return false;
  if (!state.installed[app.id] && !await askConfirmDialog(
    t(app.name + " installieren?"),
    [
      t("Craft-Apps laufen getrennt vom Desktop. Die App erhält nur Dateien, die du mit ihr öffnest. An Daten, die andere Craft-Apps selbst speichern, kommt sie technisch heran."),
      t("Herausgeber") + ": github.com/" + app.repo,
      t("Geprüft wird nur, ob das Paket zur Prüfsumme seiner Veröffentlichung bei GitHub passt, nicht was die App tut.")
    ].join("\n\n"),
    { ok: "Vertrauen und installieren", translated: true }
  )) return false;
  const titleEl = document.getElementById("install-dialog-title");
  const iconEl = document.getElementById("install-dialog-icon");
  const nameEl = document.getElementById("install-dialog-name");
  const repoEl = document.getElementById("install-dialog-repo");
  const statusEl = document.getElementById("install-dialog-status");
  const progressEl = document.getElementById("install-dialog-progress");
  const bytesEl = document.getElementById("install-dialog-bytes");
  const closeBtn = document.getElementById("install-dialog-close");
  const space = byId3("install-space");
  const reportSpace = (est, size) => {
    space.textContent = spaceLabel(est) + " · " + (size ? "App entpackt " + formatSize(size) : "Größe wird geprüft");
    space.classList.toggle("is-low", !est.opfs || est.free !== null && size > est.free);
  };
  space.textContent = "Freien Browserspeicher prüfen …";
  space.classList.remove("is-low");
  const isUpdate = Boolean(state.installed[app.id]);
  titleEl.textContent = isUpdate ? `${app.name} aktualisieren` : `${app.name} installieren`;
  iconEl.src = app.iconUrl;
  nameEl.textContent = app.name;
  repoEl.textContent = `github.com/${app.repo}`;
  statusEl.textContent = "Prüfe neuestes Release auf GitHub…";
  progressEl.hidden = false;
  progressEl.value = 3;
  bytesEl.textContent = "";
  const stop = new AbortController();
  const cancel = (event) => {
    event.preventDefault();
    closeBtn.disabled = true;
    stop.abort();
  };
  const settle = () => {
    closeBtn.removeEventListener("click", cancel);
    closeBtn.textContent = "Schließen";
    closeBtn.disabled = false;
    closeBtn.focus();
  };
  closeBtn.textContent = "Abbrechen";
  closeBtn.disabled = false;
  closeBtn.addEventListener("click", cancel);
  closeBtn.onkeydown = (event) => {
    if (event.repeat) event.preventDefault();
  };
  dlg.returnValue = "";
  dlg.showModal();
  try {
    const initial = await getStorageEstimate();
    reportSpace(initial, packageSize(app.id, state.releases[app.repo]?.tag));
    checkSpace(initial, null);
    if (!("serviceWorker" in navigator)) throw new Error("Dieser Browser unterstützt keine Service Worker.");
    if (typeof DecompressionStream !== "function") throw new Error("Dieser Browser kann keine ZIP-Dateien entpacken.");
    try {
      new DecompressionStream("deflate-raw");
    } catch {
      throw new Error("Der Browser unterstützt das benötigte ZIP-Format nicht (deflate-raw).");
    }
    const rel = await fetchLatestReleaseMeta(app.repo, { forceRefresh, signal: stop.signal });
    state.releases = await getReleaseCacheMap();
    if (!rel.webAssetUrl) {
      throw new Error(`Im aktuellen Release (${rel.tag || "?"}) von ${app.repo} liegt kein *-web-*.zip vor.`);
    }
    const record = await installAppFromGitHub(app, rel, (ev) => {
      if (ev.stage === "space") {
        reportSpace(ev.est, ev.bytes);
        return;
      }
      statusEl.textContent = ev.message;
      progressEl.value = Math.round((ev.progress || 0) * 100);
      if (ev.loaded !== void 0 && ev.total) {
        bytesEl.textContent = `${formatBytes(ev.loaded)} / ${formatBytes(ev.total)}`;
      }
      if (ev.stage === "verify") closeBtn.disabled = true;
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
    if (stop.signal.aborted) {
      dlg.close();
      return null;
    }
    progressEl.hidden = true;
    if (err.name === "QuotaExceededError") {
      space.classList.add("is-low");
      statusEl.textContent = /^(Zu wenig Browserspeicher|Der Browser hat den Platztest)/.test(err.message) ? err.message : "Der Browser hat das Speichern wegen Platzmangels abgelehnt. Das tatsächliche Limit kann kleiner sein als gemeldet.";
      bytesEl.textContent = "Im App-Center kannst du ungenutzte Apps entfernen. Ein verbundener Ordner vergrößert das Browserlimit nicht.";
    } else {
      statusEl.textContent = err?.message || "Installation fehlgeschlagen.";
      bytesEl.textContent = "";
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
    { ok: "Deinstallieren" }
  );
  if (!ok || !await closeWindows((win) => win.appId === appId)) return;
  try {
    await uninstallApp(appId);
  } catch (error) {
    notifyStartup(error.message, 6e3);
    return;
  }
  setOwnIcon(appId, null);
  await webMcpCtrl.onAppUninstalled(appId);
  await syncState();
}
var unreachable = /* @__PURE__ */ new Set();
var checkInstalledUpdates = () => checkAllUpdates((app) => state.installed[app.id]);
async function checkAllUpdates(filter = () => true) {
  for (const app of state.catalog) {
    if (!app.webSupported || !filter(app)) continue;
    unreachable.delete(app.id);
    try {
      await fetchLatestReleaseMeta(app.repo, { forceRefresh: true });
    } catch {
      unreachable.add(app.id);
    }
  }
  await syncState();
}
var enterOnOpen = /* @__PURE__ */ new WeakSet();
if (!("focusGroup" in HTMLElement.prototype)) {
  contextListEl.setAttribute("role", "menu");
  contextListEl.addEventListener(
    "keydown",
    (event) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      const items = [...contextListEl.querySelectorAll("button:not(:disabled)")];
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (idx + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      items[next].focus({ preventScroll: true });
    },
    true
  );
}
contextMenuEl.addEventListener("toggle", (e) => {
  if (e.newState === "open" && enterOnOpen.has(contextMenuEl)) {
    enterOnOpen.delete(contextMenuEl);
    const first = contextListEl.querySelector("button:not(:disabled)");
    first?.focus();
  }
});
function buildMenuItem(label, disabled, onSelect) {
  const btn2 = document.createElement("button");
  btn2.type = "button";
  if (!("focusGroup" in HTMLElement.prototype)) btn2.setAttribute("role", "menuitem");
  btn2.textContent = label;
  btn2.disabled = disabled;
  btn2.addEventListener("click", () => {
    contextMenuEl.hidePopover?.();
    onSelect();
  });
  return btn2;
}
var iconEntry = (key3, item) => buildMenuItem("Symbol ändern …", false, () => {
  startMenuEl.hidePopover?.();
  changeIcon(key3, item.name, () => item.iconUrl);
});
function openItemContextMenu(item, clientX, clientY, anchorEl = null) {
  const items = [];
  if (item.kind === "system") {
    items.push(buildMenuItem("Öffnen", false, () => launchSystemApp(item.id)), iconEntry(item.id, item));
  } else {
    const inst = state.installed[item.id];
    const rel = state.releases[item.repo];
    const hasUpdate = Boolean(inst && rel?.tag && rel.tag !== inst.installedTag);
    if (inst) {
      items.push(buildMenuItem("▶ Ausführen (WASM)", false, () => launchCraftApp(item.id)));
      items.push(
        buildMenuItem(
          hasUpdate ? `⬆ Auf ${rel.tag} aktualisieren` : "↻ Neu installieren / reparieren",
          false,
          () => installAppById(item.id, { forceRefresh: true })
        )
      );
      items.push(buildMenuItem("🔍 Nach GitHub-Update suchen", false, async () => {
        await fetchLatestReleaseMeta(item.repo, { forceRefresh: true });
        await syncState();
        openAppDetailsDialog(item);
      }));
      const sep = document.createElement("hr");
      sep.setAttribute("aria-hidden", "true");
      items.push(sep);
      items.push(buildMenuItem("🗑 Deinstallieren (aus OPFS löschen)", false, () => uninstallAppById(item.id)));
    } else if (item.webSupported) {
      items.push(
        buildMenuItem("⬇ Von GitHub laden & installieren", false, () => installAppById(item.id, { autoLaunch: false }))
      );
      items.push(
        buildMenuItem("⬇ Installieren & sofort starten", false, () => installAppById(item.id, { autoLaunch: true }))
      );
    } else {
      items.push(buildMenuItem("Kein Web-WASM-Release auf GitHub", true, () => {
      }));
    }
    const sep2 = document.createElement("hr");
    sep2.setAttribute("aria-hidden", "true");
    items.push(sep2);
    if (inst || dock.shows(item.id))
      items.push(buildMenuItem(dock.shows(item.id) ? "Aus der Leiste nehmen" : "In der Leiste zeigen", false, () => dock.toggle(item.id)));
    if (inst) items.push(iconEntry(item.id, item));
    items.push(buildMenuItem("ℹ Eigenschaften & SHA-256", false, () => openAppDetailsDialog(item)));
    items.push(buildMenuItem("↗ GitHub-Repository öffnen", false, () => {
      window.open(`https://github.com/${item.repo}`, "_blank", "noopener,noreferrer");
    }));
  }
  showMenu(items, clientX, clientY, anchorEl);
}
function showMenu(items, clientX, clientY, anchorEl = null) {
  delete contextMenuEl.dataset.winMenu;
  contextListEl.replaceChildren(...items);
  enterOnOpen.add(contextMenuEl);
  const source = anchorEl || menuAnchorEl;
  if (CSS.supports("anchor-name: --a")) {
    if (!anchorEl) {
      menuAnchorEl.style.left = `${clientX}px`;
      menuAnchorEl.style.top = `${clientY}px`;
    }
    contextMenuEl.style.removeProperty("left");
    contextMenuEl.style.removeProperty("top");
  } else {
    const rect = anchorEl ? anchorEl.getBoundingClientRect() : { left: clientX, bottom: clientY };
    const x = Math.min(window.innerWidth - 240, Math.max(8, rect.left));
    const y = Math.min(window.innerHeight - 260, Math.max(8, rect.bottom));
    contextMenuEl.style.left = `${x}px`;
    contextMenuEl.style.top = `${y}px`;
  }
  contextMenuEl.showPopover({ source });
}
var byId3 = (id) => document.getElementById(id);
var suggested = Array.from(byId3("dock-pins").children, (btn2) => btn2.dataset.appId);
var pinned = [...suggested];
var launcher = null;
var DOCK_MAX = 12;
var storedKeys = (name) => {
  try {
    const list2 = JSON.parse(localStorage.getItem(name));
    return Array.isArray(list2) ? list2 : [];
  } catch {
    return [];
  }
};
var dockHidden = new Set(storedKeys("desktop-dock-hidden"));
var dockPins = storedKeys("desktop-dock-pins");
var dockKey = (win) => win.appId || (win.singletonKey?.startsWith("program:") ? win.singletonKey : null);
var dock = {
  shows: (key3) => pinned.includes(key3),
  toggle(key3) {
    const visible = pinned.includes(key3);
    dockPins = dockPins.filter((other) => other !== key3);
    if (visible) dockHidden.add(key3);
    else {
      dockHidden.delete(key3);
      dockPins = [...dockPins, key3].slice(-DOCK_MAX);
    }
    localStorage.setItem("desktop-dock-hidden", JSON.stringify([...dockHidden]));
    localStorage.setItem("desktop-dock-pins", JSON.stringify(dockPins));
    renderDock();
  }
};
function setIcon(img, url) {
  img.alt = "";
  img.draggable = false;
  img.classList.toggle("program-logo", url.startsWith("/assets/program-logos/"));
  img.src = url;
}
function dockButton(key3, name, iconUrl2) {
  const button3 = document.createElement("button");
  button3.className = "dock-item";
  button3.dataset.label = name;
  button3.setAttribute("aria-label", name);
  const img = document.createElement("img");
  setIcon(img, iconUrl2);
  button3.append(img);
  if (!key3.startsWith("program:")) button3.dataset.appId = key3;
  return button3;
}
function renderDock() {
  const items = launcher?.items() ?? [];
  const own2 = items.filter((item) => item.installed && (item.dockable || item.kind === "craft"));
  const suggesting = !own2.length;
  const order = (item) => {
    const i = dockPins.indexOf(item.key);
    return i < 0 ? DOCK_MAX : i;
  };
  const entries2 = suggesting ? suggested.map((id) => items.find((item) => item.key === id)).filter((item) => item && !dockHidden.has(item.key)) : own2.filter((item) => !dockHidden.has(item.key)).sort((a, b) => order(a) - order(b)).slice(0, DOCK_MAX);
  pinned = entries2.map((item) => item.key);
  byId3("dock-pins").replaceChildren(...entries2.map((item) => {
    const button3 = dockButton(item.key, suggesting ? item.name + " · Installieren" : item.name, item.iconUrl);
    button3.classList.toggle("suggested", suggesting);
    button3.onclick = () => {
      const win = [...state.windows.values()].reverse().find((w) => dockKey(w) === item.key);
      if (win) toggleWindow(win);
      else item.run();
    };
    button3.oncontextmenu = (event) => {
      event.preventDefault();
      item.menu(event.clientX, event.clientY, button3);
    };
    return button3;
  }));
  if (suggesting) localStorage.removeItem("desktop-dock");
  else localStorage.setItem("desktop-dock", "own");
  delete document.documentElement.dataset.dock;
  renderTaskbarWindows();
}
function craftItems() {
  const crafts = state.catalog.map((app) => {
    const inst = state.installed[app.id], latest = state.releases[app.repo]?.tag;
    const update = Boolean(inst && latest && latest !== inst.installedTag);
    return {
      key: app.id,
      kind: "craft",
      name: app.name,
      detail: app.tagline,
      by: app.repo,
      home: "https://github.com/" + app.repo,
      words: [app.repo],
      installed: !!inst,
      available: !!inst || app.webSupported,
      version: inst?.installedTag,
      latest,
      update,
      access: "Getrennt vom Desktop, erhält nur geöffnete Dateien",
      bytes: inst?.totalBytes,
      needs: app.webSupported ? packageSize(app.id, latest) : null,
      at: String(inst?.installedAt || ""),
      iconUrl: app.iconUrl,
      icon: () => {
        const img = document.createElement("img");
        setIcon(img, app.iconUrl);
        return img;
      },
      action: inst ? "Öffnen" : app.webSupported ? "Installieren" : "Details",
      run: () => {
        startMenuEl.hidePopover?.();
        activate(app);
      },
      menu: (x, y, anchor2) => openItemContextMenu(app, x, y, anchor2),
      details: () => {
        startMenuEl.hidePopover?.();
        openAppDetailsDialog(app);
      },
      remove: () => uninstallAppById(app.id),
      refresh: () => installAppById(app.id, { forceRefresh: true }),
      // Part of "Updates prüfen": true, false or null like updateInstalled().
      check: !inst ? void 0 : async () => {
        const next = state.releases[app.repo]?.tag;
        if (!next || unreachable.has(app.id)) throw new Error("Version nicht erreichbar.");
        if (next === inst.installedTag) return false;
        if (!await askConfirmDialog(t(app.name + " aktualisieren?"), inst.installedTag + " → " + next, { ok: "Jetzt aktualisieren", translated: true })) return null;
        const done = await installAppById(app.id, { forceRefresh: true, autoClose: true });
        if (done === false) throw new Error("Update fehlgeschlagen.");
        return done;
      }
    };
  });
  return crafts.sort((a, b) => Number(b.installed) - Number(a.installed) || a.at.localeCompare(b.at) || Number(b.available) - Number(a.available) || a.name.localeCompare(b.name));
}
function renderCounts() {
  if (!launcher) return;
  const installed = launcher.items().filter((item) => item.installed);
  const crafts = installed.filter((item) => item.kind === "craft").length, others = installed.length - crafts;
  const updates = installed.filter((item) => item.update).length;
  trayAppsStatusEl.textContent = [
    crafts + (crafts === 1 ? " Craft-App" : " Craft-Apps"),
    others + (others === 1 ? " Erweiterung" : " Erweiterungen"),
    updates && updates + (updates === 1 ? " Update" : " Updates")
  ].filter(Boolean).join(" · ");
}
var programsReady = false;
var queuedProgram = null;
var notice = byId3("boot-notice");
var noticeTimer;
function notifyStartup(message, timeout = 0) {
  clearTimeout(noticeTimer);
  notice.hidden = !message;
  notice.textContent = message;
  if (timeout) noticeTimer = setTimeout(() => {
    notice.hidden = true;
  }, timeout);
}
function activate(item) {
  if (item.kind === "system") return launchSystemApp(item.id);
  if (!programsReady) {
    queuedProgram = item.id;
    notifyStartup(item.name + " wird vorbereitet …");
    return;
  }
  if (state.installed[item.id]) launchCraftApp(item.id).catch((err) => notifyStartup(err.message, 5e3));
  else if (item.webSupported) installAppById(item.id, { autoLaunch: true });
  else openAppDetailsDialog(item);
}
function bindLauncher(button3, item, style) {
  button3.addEventListener("click", () => {
    startMenuEl.hidePopover?.();
    if (style === "dock-item") {
      const current = [...state.windows.values()].reverse().find((w) => w.appId === item.id);
      if (current) return toggleWindow(current);
    }
    activate(item);
  });
  button3.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    openItemContextMenu(item, event.clientX, event.clientY, button3);
  });
}
function appButton(item, style, subtitle) {
  const button3 = document.createElement("button");
  button3.className = style;
  button3.dataset.appId = item.id;
  const img = document.createElement("img");
  img.src = item.iconUrl;
  img.alt = "";
  img.draggable = false;
  const label = document.createElement("span");
  label.textContent = item.name;
  if (subtitle) {
    const detail = document.createElement("small");
    detail.textContent = subtitle;
    label.append(detail);
  }
  button3.append(img, label);
  bindLauncher(button3, item, style);
  return button3;
}
function bindDesktop() {
  for (const button3 of document.querySelectorAll("#desktop-icons button, #dock-pins button")) {
    const item = [...SYSTEM_APPS, ...state.catalog].find((a) => a.id === button3.dataset.appId);
    if (item) bindLauncher(button3, item, button3.className);
  }
}
function renderStartMenu() {
  startPinnedEl.replaceChildren(...SYSTEM_APPS.filter((app) => app.id !== "sys-legal").map((app) => appButton(app, "start-pinned-btn")));
  launcher?.render();
}
function syncMaximizedState() {
  const hasMax = [...state.windows.values()].some(
    (w) => w.el.classList.contains("is-maximized") && !w.el.classList.contains("is-minimized")
  );
  document.body.classList.toggle("has-maximized-window", hasMax);
}
function focusWindow(winId) {
  const target = state.windows.get(winId);
  if (!target) return;
  if (state.focusedWinId === winId && !target.el.classList.contains("is-minimized")) return;
  state.focusedWinId = winId;
  state.topZ += 1;
  for (const [id, win] of state.windows.entries()) {
    win.el.classList.toggle("is-focused", id === winId);
    if (id === winId) {
      win.el.classList.remove("is-minimized");
      win.el.style.zIndex = String(state.topZ);
    }
  }
  syncMaximizedState();
  renderTaskbarWindows();
}
function toggleWindow(win) {
  if (state.focusedWinId === win.id && !win.el.classList.contains("is-minimized")) {
    win.el.classList.add("is-minimized");
    state.focusedWinId = null;
    syncMaximizedState();
    renderTaskbarWindows();
  } else focusWindow(win.id);
}
function renderTaskbarWindows() {
  const list2 = [];
  const extra = [];
  const visible = [...state.windows.values()].filter((w) => !w.el.classList.contains("is-minimized"));
  byId3("show-desktop").textContent = visible.length || !state.windows.size ? "Schreibtisch zeigen" : "Fenster einblenden";
  byId3("show-desktop").disabled = !state.windows.size;
  byId3("tile-windows").disabled = state.windows.size < 2;
  [...byId3("dock-pins").children].forEach((button3, i) => {
    button3.classList.toggle("running", [...state.windows.values()].some((win) => dockKey(win) === pinned[i]));
    button3.classList.toggle("active", visible.some((win) => win.id === state.focusedWinId && dockKey(win) === pinned[i]));
  });
  for (const [winId, win] of state.windows) {
    const isActive = state.focusedWinId === winId && visible.includes(win);
    const label = (win.dirty ? "• " : "") + win.title;
    const menuButton = document.createElement("button");
    menuButton.textContent = label;
    menuButton.onclick = () => focusWindow(winId);
    list2.push(menuButton);
    const key3 = dockKey(win);
    if (key3 && pinned.includes(key3) && [...state.windows.values()].filter((w) => dockKey(w) === key3).length === 1) continue;
    const button3 = document.createElement("button");
    button3.className = "dock-item running" + (isActive ? " active" : "");
    button3.dataset.label = label;
    const img = document.createElement("img");
    setIcon(img, win.iconUrl);
    img.alt = label;
    button3.append(img);
    button3.onclick = () => toggleWindow(win);
    extra.push(button3);
  }
  byId3("window-list").replaceChildren(...list2);
  taskbarWindowsEl.replaceChildren(...extra);
}
function arrangeWindows() {
  const count = state.windows.size;
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const width = windowLayerEl.clientWidth / columns;
  const height = windowLayerEl.clientHeight / rows;
  let i = 0;
  for (const win of state.windows.values()) {
    win.el.classList.remove("is-minimized", "is-maximized");
    Object.assign(win.el.style, {
      left: i % columns * width + "px",
      top: Math.floor(i / columns) * height + "px",
      width: width + "px",
      height: height + "px"
    });
    i++;
  }
  syncMaximizedState();
  renderTaskbarWindows();
}
function fitWindows() {
  for (const { el: el5 } of state.windows.values()) {
    const width = Math.min(parseFloat(el5.style.width), windowLayerEl.clientWidth);
    const height = Math.min(parseFloat(el5.style.height), windowLayerEl.clientHeight);
    el5.style.width = width + "px";
    el5.style.height = height + "px";
    el5.style.left = Math.max(0, Math.min(parseFloat(el5.style.left), windowLayerEl.clientWidth - width)) + "px";
    el5.style.top = Math.max(0, Math.min(parseFloat(el5.style.top), windowLayerEl.clientHeight - height)) + "px";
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
async function mayClose(win) {
  await win.flush?.();
  return !win.dirty || askConfirmDialog(
    "Ungespeicherte Änderungen",
    `„${win.title}“ enthält ungespeicherte Änderungen. Fenster trotzdem schließen?`,
    { ok: "Trotzdem schließen" }
  );
}
async function requestCloseWindow(winId) {
  const win = state.windows.get(winId);
  if (!win) return true;
  return win.closing ||= mayClose(win).then((ok) => {
    if (ok) closeWindowForce(winId);
    return ok;
  }).finally(() => {
    win.closing = null;
  });
}
async function closeWindows(filter) {
  const wins = [...state.windows.values()].filter(filter);
  for (const win of wins) if (!await mayClose(win)) return false;
  for (const win of wins) closeWindowForce(win.id);
  return true;
}
function createWindow({ title, iconUrl: iconUrl2, iconKey = null, appId = null, width = 820, height = 560, singletonKey = null, onPickExplorerFile = null }) {
  if (singletonKey) {
    for (const [existingId, existing] of state.windows.entries()) {
      if (existing.singletonKey === singletonKey) {
        focusWindow(existingId);
        return existing;
      }
    }
  }
  const winId = `win-${state.nextWinSeq++}`;
  const offset = state.windows.size % 5 * 22;
  const maxW = windowLayerEl.clientWidth;
  const maxH = windowLayerEl.clientHeight;
  const w = Math.min(width, maxW - 20);
  const h = Math.min(height, maxH - 20);
  const x = Math.min(maxW - w - 10, (maxW - w) / 2 + offset);
  const y = Math.min(maxH - h - 10, (maxH - h) / 2 + offset);
  const el5 = document.createElement("section");
  el5.className = "win-window";
  el5.setAttribute("aria-label", title);
  el5.style.left = `${x}px`;
  el5.style.top = `${y}px`;
  el5.style.width = `${w}px`;
  el5.style.height = `${h}px`;
  const titlebar = document.createElement("header");
  titlebar.className = "win-titlebar";
  const icon2 = document.createElement("img");
  icon2.className = "win-title-icon";
  icon2.alt = "";
  icon2.draggable = false;
  setIcon(icon2, iconUrl2);
  const iconBtn = document.createElement("button");
  iconBtn.type = "button";
  iconBtn.className = "win-title-icon-btn";
  iconBtn.setAttribute("aria-label", "Fenstermenü");
  iconBtn.append(icon2);
  const titleSpan = document.createElement("span");
  titleSpan.className = "win-title-text";
  titleSpan.textContent = title;
  const controls = document.createElement("div");
  controls.className = "win-title-controls";
  const svgNode = (tag, attrs) => {
    const node4 = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node4.setAttribute(k, v);
    return node4;
  };
  const ctrlSvg = (cls, ...shapes) => {
    const svg = svgNode("svg", { viewBox: "0 0 12 12", width: "12", height: "12", "aria-hidden": "true" });
    svg.setAttribute("class", cls ? `win-ctrl-svg ${cls}` : "win-ctrl-svg");
    svg.append(...shapes);
    return svg;
  };
  const onTitleButton = (btn2, fn) => {
    let down = null;
    let lastTouchAt = 0;
    btn2.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        down = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
    });
    btn2.addEventListener("pointercancel", () => {
      down = null;
    });
    btn2.addEventListener("pointerup", (e) => {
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
    btn2.addEventListener("click", (e) => {
      e.stopPropagation();
      if (performance.now() - lastTouchAt < 500) {
        e.preventDefault();
        return;
      }
      fn(e);
    });
  };
  const minimizeWindow = () => {
    el5.classList.add("is-minimized");
    state.focusedWinId = null;
    syncMaximizedState();
    renderTaskbarWindows();
  };
  const toggleMaximize = () => {
    el5.classList.toggle("is-maximized");
    syncMaximizedState();
  };
  const closeThisWindow = () => {
    requestCloseWindow(winId).catch((err) => notifyStartup(err.message, 6e3));
  };
  onTitleButton(iconBtn, () => {
    if (contextMenuEl.matches?.(":popover-open") && contextMenuEl.dataset.winMenu === winId) {
      contextMenuEl.hidePopover?.();
      return;
    }
    const sep = document.createElement("hr");
    sep.setAttribute("aria-hidden", "true");
    const items = [
      buildMenuItem(el5.classList.contains("is-maximized") ? "Wiederherstellen" : "Maximieren", false, toggleMaximize),
      buildMenuItem("Minimieren", false, minimizeWindow),
      sep,
      buildMenuItem("Schließen", false, closeThisWindow)
    ];
    const r = iconBtn.getBoundingClientRect();
    showMenu(items, r.left, r.bottom, iconBtn);
    contextMenuEl.dataset.winMenu = winId;
  });
  iconBtn.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    contextMenuEl.hidePopover?.();
    closeThisWindow();
  });
  const minBtn = document.createElement("button");
  minBtn.type = "button";
  minBtn.className = "win-ctrl-btn is-min";
  minBtn.setAttribute("aria-label", "Minimieren");
  minBtn.append(ctrlSvg("", svgNode("line", {
    x1: "2",
    y1: "6.5",
    x2: "10",
    y2: "6.5",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round"
  })));
  onTitleButton(minBtn, minimizeWindow);
  const maxBtn = document.createElement("button");
  maxBtn.type = "button";
  maxBtn.className = "win-ctrl-btn is-max";
  maxBtn.setAttribute("aria-label", "Maximieren");
  maxBtn.append(
    ctrlSvg("icon-max", svgNode("rect", {
      x: "2",
      y: "2",
      width: "8",
      height: "8",
      rx: "1.2",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.4"
    })),
    ctrlSvg(
      "icon-restore",
      svgNode("rect", {
        x: "2",
        y: "3.5",
        width: "6.5",
        height: "6.5",
        rx: "1",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.35"
      }),
      svgNode("path", {
        d: "M4.2 3.5V2.5a1 1 0 0 1 1-1h4.3a1 1 0 0 1 1 1v4.3a1 1 0 0 1-1 1H8.5",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.35"
      })
    )
  );
  onTitleButton(maxBtn, toggleMaximize);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "win-ctrl-btn is-close";
  closeBtn.setAttribute("aria-label", "Schließen");
  closeBtn.append(ctrlSvg("", svgNode("path", {
    d: "M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round"
  })));
  onTitleButton(closeBtn, closeThisWindow);
  controls.append(minBtn, maxBtn, closeBtn);
  if (onPickExplorerFile) {
    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "win-title-action";
    pickBtn.textContent = "Datei öffnen";
    pickBtn.title = "Datei aus dem Desktop-Explorer direkt in dieses Fenster laden";
    pickBtn.setAttribute("aria-label", "Datei aus Explorer in dieses Fenster laden");
    onTitleButton(pickBtn, onPickExplorerFile);
    titlebar.append(iconBtn, titleSpan, pickBtn, controls);
  } else {
    titlebar.append(iconBtn, titleSpan, controls);
  }
  const content = document.createElement("div");
  content.className = "win-content";
  const shield = document.createElement("div");
  shield.className = "win-iframe-shield";
  content.appendChild(shield);
  const resizeHandle = document.createElement("div");
  resizeHandle.className = "win-resize-handle";
  el5.append(titlebar, content, resizeHandle);
  windowLayerEl.appendChild(el5);
  const record = {
    id: winId,
    appId,
    singletonKey,
    title,
    iconUrl: iconUrl2,
    iconKey,
    el: el5,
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
    }
  };
  state.windows.set(winId, record);
  el5.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".win-ctrl-btn")) focusWindow(winId);
  });
  titlebar.addEventListener("dblclick", (e) => {
    if (!e.target.closest("button")) {
      el5.classList.toggle("is-maximized");
      syncMaximizedState();
    }
  });
  titlebar.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button") || el5.classList.contains("is-maximized")) return;
    try {
      titlebar.setPointerCapture(e.pointerId);
    } catch {
    }
    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = parseFloat(el5.style.left) || 0;
    const origTop = parseFloat(el5.style.top) || 0;
    let dragging = false;
    const onMove = (ev) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        dragging = true;
        windowLayerEl.classList.add("is-dragging");
      }
      const nl = Math.max(-el5.offsetWidth + 90, Math.min(window.innerWidth - 90, origLeft + (ev.clientX - startX)));
      const nt = Math.max(0, Math.min(windowLayerEl.clientHeight - 44, origTop + (ev.clientY - startY)));
      el5.style.left = `${nl}px`;
      el5.style.top = `${nt}px`;
    };
    const onUp = () => {
      windowLayerEl.classList.remove("is-dragging");
      titlebar.removeEventListener("pointermove", onMove);
      titlebar.removeEventListener("pointerup", onUp);
      titlebar.removeEventListener("pointercancel", onUp);
      titlebar.removeEventListener("lostpointercapture", onUp);
    };
    titlebar.addEventListener("pointermove", onMove);
    titlebar.addEventListener("pointerup", onUp);
    titlebar.addEventListener("pointercancel", onUp);
    titlebar.addEventListener("lostpointercapture", onUp);
  });
  resizeHandle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    try {
      resizeHandle.setPointerCapture(e.pointerId);
    } catch {
    }
    windowLayerEl.classList.add("is-dragging");
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = el5.offsetWidth;
    const origH = el5.offsetHeight;
    const onMove = (ev) => {
      el5.style.width = `${Math.min(windowLayerEl.clientWidth - el5.offsetLeft, Math.max(320, origW + ev.clientX - startX))}px`;
      el5.style.height = `${Math.min(windowLayerEl.clientHeight - el5.offsetTop, Math.max(240, origH + ev.clientY - startY))}px`;
    };
    const onUp = () => {
      windowLayerEl.classList.remove("is-dragging");
      resizeHandle.removeEventListener("pointermove", onMove);
      resizeHandle.removeEventListener("pointerup", onUp);
      resizeHandle.removeEventListener("pointercancel", onUp);
      resizeHandle.removeEventListener("lostpointercapture", onUp);
    };
    resizeHandle.addEventListener("pointermove", onMove);
    resizeHandle.addEventListener("pointerup", onUp);
    resizeHandle.addEventListener("pointercancel", onUp);
    resizeHandle.addEventListener("lostpointercapture", onUp);
  });
  focusWindow(winId);
  return record;
}
var appContext = {
  confirmSaveAs,
  getCatalog: () => state.catalog,
  getInstalledMap: () => state.installed,
  installedItems: () => (launcher?.items() ?? craftItems()).filter((item) => item.installed && !item.legacy),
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
  openLegalWindow: (tabId = "impressum") => launchSystemApp("sys-legal", { tabId }),
  eraseAllBrowserData: async () => {
    for (const winId of [...state.windows.keys()]) closeWindowForce(winId);
    forgetRecents();
    await workspace.forget(true).catch(() => {
    });
    for (; ; ) {
      const left = await eraseAllLocalBrowserStorage();
      if (!left.length) break;
      if (!await askConfirmDialog(t("Nicht alles wurde gelöscht"), t("Das ist noch da:") + "\n" + left.map((name) => "• " + t(name)).join("\n") + "\n\n" + t("Schließe andere Tabs mit dem Desktop und versuche es erneut."), { ok: "Erneut versuchen", translated: true })) break;
    }
    applyTheme("system");
    showClock(true);
    location.reload();
  },
  notifyExplorerRefresh: () => {
    for (const fn of state.explorerRefreshes) fn().catch(() => {
    });
  },
  // Right-click menu of the explorer. Programs add entries only while installed.
  showFileMenu: (entries2, x, y) => showMenu(entries2.map((entry) => {
    if (entry) return buildMenuItem(entry.label, false, entry.run);
    const sep = document.createElement("hr");
    sep.setAttribute("aria-hidden", "true");
    return sep;
  }), x, y),
  programMenu: async (items) => (await Promise.resolve().then(() => (init_library(), library_exports))).menuFor(items),
  runProgramMenu: async (entry, files) => {
    const { launch: launch2 } = await Promise.resolve().then(() => (init_library(), library_exports));
    return launch2(entry.item, extrasContext(), null, { menu: entry.menu, files });
  },
  openNotesForFile: (name, text3, saveCallback) => {
    const sys = SYSTEM_APPS.find((s) => s.id === "sys-notes");
    const win = createWindow({ title: `Notizen — ${name}`, iconUrl: sys.iconUrl, iconKey: sys.id, width: 720, height: 500 });
    renderNotesApp(win.content, appContext, { name, text: text3, saveCallback }, win);
  },
  openVersions: async (file) => {
    const { renderVersions: renderVersions2 } = await Promise.resolve().then(() => (init_versions_window(), versions_window_exports));
    const win = createWindow({ title: `Versionen — ${file.name}`, iconUrl: SYSTEM_APPS[0].iconUrl, iconKey: SYSTEM_APPS[0].id, width: 760, height: 520 });
    const api = renderVersions2(win.content, file, appContext);
    state.explorerRefreshes.add(api.refresh);
    win.cleanup = () => {
      state.explorerRefreshes.delete(api.refresh);
      api.cleanup();
    };
  },
  openBuiltinImageViewer: (name, bytes, assocAppId) => {
    const win = createWindow({ title: `Bildvorschau — ${name}`, iconUrl: SYSTEM_APPS[0].iconUrl, iconKey: SYSTEM_APPS[0].id, width: 680, height: 500 });
    win.cleanup = renderImageViewerApp(win.content, name, bytes, assocAppId, appContext);
  }
};
async function openCenter(section = "discover", query = "") {
  startMenuEl.hidePopover?.();
  const sys = SYSTEM_APPS.find((s) => s.id === "sys-settings");
  const win = createWindow({ title: sys.name, iconUrl: sys.iconUrl, iconKey: sys.id, width: 920, height: 640, singletonKey: "settings" });
  win.wanted = section;
  if (win.center) {
    if (query) win.center.setSearch(query);
    else win.center.show(section);
    return win;
  }
  if (win.initialized) return win;
  win.initialized = true;
  const message = document.createElement("div");
  message.className = "app-opening";
  message.textContent = "App-Center wird geladen …";
  win.content.append(message);
  try {
    const [{ renderAppCenter: renderAppCenter2 }] = await Promise.all([Promise.resolve().then(() => (init_app_center(), app_center_exports)), launcherReady]);
    if (!state.windows.has(win.id)) return;
    win.center = renderAppCenter2(win.content, { ...appContext, launcher, extras: extrasContext, notify: notifyStartup });
    win.refreshSettings = win.center.refresh;
    if (query) win.center.setSearch(query);
    else win.center.show(win.wanted);
  } catch (err) {
    message.textContent = err.message;
    win.initialized = false;
  }
  return win;
}
byId3("extensions-all").onclick = () => openCenter("discover");
var ownPrograms = () => [];
var launcherReady = Promise.resolve().then(() => (init_launcher(), launcher_exports)).then(({ setupLauncher: setupLauncher2 }) => {
  launcher = setupLauncher2({
    systems: SYSTEM_APPS,
    crafts: craftItems,
    openSystem: launchSystemApp,
    ownPrograms: () => ownPrograms(),
    refreshCrafts: checkInstalledUpdates,
    showDetails: openProgramDetails,
    openCenter,
    hideMenu: () => startMenuEl.hidePopover?.(),
    notify: notifyStartup,
    menu: showMenu,
    menuItem: buildMenuItem,
    dock,
    separator: () => {
      const hr = document.createElement("hr");
      hr.setAttribute("aria-hidden", "true");
      return hr;
    },
    context: extrasContext
  });
});
document.addEventListener("desktop-programs", () => launcherReady.then(() => launcher.refresh()).catch(() => {
}));
function renderIcons() {
  for (const button3 of document.querySelectorAll("#desktop-icons button")) {
    const item = SYSTEM_APPS.find((app) => app.id === button3.dataset.appId);
    if (item) button3.querySelector("img").src = item.iconUrl;
  }
  for (const win of state.windows.values()) {
    const key3 = win.iconKey ?? dockKey(win);
    const item = [...SYSTEM_APPS, ...launcher?.items() ?? []].find((entry) => (entry.key ?? entry.id) === key3);
    if (!item) continue;
    win.iconUrl = item.iconUrl;
    setIcon(win.el.querySelector(".win-title-icon"), win.iconUrl);
  }
}
document.addEventListener("desktop-icons", () => {
  renderStartMenu();
  renderIcons();
  document.dispatchEvent(new Event("desktop-items"));
});
document.addEventListener("desktop-items", () => {
  if (!programsReady) return;
  renderDock();
  renderCounts();
  for (const win of state.windows.values()) {
    win.refreshSettings?.();
    win.refreshSidebar?.();
  }
});
startMenuEl.addEventListener("toggle", (event) => {
  if (event.newState === "open") launcherReady.then(() => launcher.opened()).catch(() => {
  });
});
async function storageRoot() {
  const ready = await workspaceReady;
  const folder2 = workspace.active;
  const root = folder2 || (ready ? await getWorkspaceRootHandle() : null);
  if (!root) throw Error("Speicher nicht verfügbar.");
  workspace.assertAttached(folder2);
  return root;
}
var refreshTimer;
function refreshing(place) {
  return { free: place.free, async write(path, bytes) {
    await place.write(path, bytes);
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => appContext.notifyExplorerRefresh(), 300);
  } };
}
function programFolder(name) {
  return {
    async list() {
      const root = await storageRoot();
      try {
        const dir = await root.getDirectoryHandle(name);
        const names = [];
        for await (const entry of dir.values()) if (entry.kind === "file") names.push(entry.name);
        return names.sort();
      } catch (e) {
        if (e.name === "NotFoundError") return [];
        throw e;
      }
    },
    async read(file) {
      return new Uint8Array(await readFileBytes(await storageRoot(), [name], file));
    },
    async write(file, bytes, replace) {
      const root = await storageRoot();
      if (!replace) await confirmSaveAs(root, [name], file, appContext);
      await writeFileBytes(root, [name], file, bytes);
      appContext.notifyExplorerRefresh();
    },
    async place() {
      return refreshing(newFilesIn(await storageRoot(), [name]));
    }
  };
}
var programHost = {
  folder: programFolder,
  pick: (appName) => openExplorerFilePickerDialog({ name: appName }),
  assistant: (context, win) => loadPrograms().then(({ programs, programGuide: programGuide2 }) => new Promise((resolve) => {
    const shown = showCodeAssistant({
      ...context,
      guide: context.language === "TypeScript" && context.apps ? programGuide2 + "\nKnown app IDs (installation required): " + programs.catalog().map((a) => a.id).join(", ") : "",
      apply: (text3) => {
        if (state.windows.has(win.id)) focusWindow(win.id);
        resolve(text3);
      },
      cancel: () => resolve(null)
    });
    if (shown === false) resolve(null);
  })),
  apps: {
    perform: (name, actions) => loadPrograms().then(({ programs }) => programs.perform(name, actions)),
    save: (name, source) => loadPrograms().then(async ({ programs }) => {
      const stored = await programs.save(name, source);
      return stored ? { name: stored.name } : null;
    })
  }
};
function extrasContext() {
  return { createWindow, confirm: askConfirmDialog, ensureServiceWorkerReady, host: programHost, access: deviceAccess.show };
}
async function openProgramSource(program2, run) {
  const file = program2 ? { name: program2.name + ".ts", bytes: new TextEncoder().encode(program2.source), run } : null;
  const { programsFor: programsFor2, launch: launch2 } = await Promise.resolve().then(() => (init_library(), library_exports));
  let item = (await programsFor2("programm.ts")).find((row) => row.recipe.permissions?.apps);
  if (!item) {
    await launcherReady;
    item = await launcher.installEditor();
    if (!item || !file) return;
  }
  await launch2(item, extrasContext(), file);
}
function launchSystemApp(sysId, opts = {}) {
  const sys = SYSTEM_APPS.find((s) => s.id === sysId);
  if (!sys) return;
  if (sysId === "sys-explorer") {
    const win = createWindow({ title: "Dateien", iconUrl: sys.iconUrl, iconKey: sys.id, width: 880, height: 560, singletonKey: "explorer" });
    if (!win.initialized) {
      win.initialized = true;
      win.content.append("Ordner wird geöffnet …");
      workspaceReady.then((ready) => {
        if (!state.windows.has(win.id)) return;
        if (!ready) {
          win.content.textContent = "Der Browser hat keinen lokalen Dateispeicher freigegeben.";
          return;
        }
        const api = renderExplorerApp(win.content, appContext);
        state.explorerRefreshes.add(api.refresh);
        win.refreshSidebar = api.refreshSidebar;
        win.cleanup = () => state.explorerRefreshes.delete(api.refresh);
      });
    }
    return;
  }
  if (sysId === "sys-calc") {
    const win = createWindow({ title: "Taschenrechner", iconUrl: sys.iconUrl, iconKey: sys.id, width: 520, height: 470, singletonKey: "calc" });
    if (!win.initialized) {
      win.initialized = true;
      renderCalculatorApp(win.content);
    }
    return;
  }
  if (sysId === "sys-notes") {
    const win = createWindow({ title: "Notizen", iconUrl: sys.iconUrl, iconKey: sys.id, width: 720, height: 500, singletonKey: "notes" });
    if (!win.initialized) {
      win.initialized = true;
      win.content.append("Notizen werden geöffnet …");
      workspaceReady.then((ready) => {
        if (!state.windows.has(win.id)) return;
        if (ready) renderNotesApp(win.content, appContext, null, win);
        else win.content.textContent = "Keine lokale Speicherung verfügbar.";
      });
    }
    return;
  }
  if (sysId === "sys-settings") return openCenter();
  if (sysId === "sys-legal") {
    const targetTab = opts.tabId || "impressum";
    const win = createWindow({
      title: "Impressum, Datenschutz & Lizenzen",
      iconUrl: sys.iconUrl,
      iconKey: sys.id,
      width: 860,
      height: 590,
      singletonKey: "legal"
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
  async function pick(ref = null) {
    if (win.dirty && !await askConfirmDialog(
      "Ungespeicherte Änderungen",
      "Es gibt ungespeicherte Änderungen. Trotzdem eine andere Datei öffnen?"
    )) return;
    if (byId3("pick-file-dialog").open) return;
    const picked = ref ? await resolveDocument(ref, appContext) : await openExplorerFilePickerDialog(app);
    win.updateRecent?.();
    if (!picked || !state.windows.has(win.id)) return;
    win.fileToOpen = { name: picked.name, bytes: picked.bytes, ref: picked.ref };
    win.onHostSave = picked.saveCallback;
    win.setDirty(false);
    win.setTitle(app.name + " — " + picked.name);
    if (win.hasHostBridge || acceptsDrop(appId)) await sendDocument(win);
  }
  const win = createWindow({
    title,
    iconUrl: app.iconUrl,
    appId,
    width: Math.min(1080, window.innerWidth - 60),
    height: Math.min(720, window.innerHeight - 96),
    onPickExplorerFile: () => pick()
  });
  const splash = document.createElement("div");
  splash.className = "app-opening";
  splash.setAttribute("role", "status");
  const appIcon = document.createElement("img");
  appIcon.src = app.iconUrl;
  appIcon.alt = "";
  splash.append(appIcon, app.name + " wird gestartet …");
  win.content.append(splash);
  win.hostPrefix = appId;
  win.installedTag = inst.installedTag;
  win.fileToOpen = fileToOpen;
  win.onHostSave = onHostSave;
  const iframe = document.createElement("iframe");
  iframe.className = "win-iframe";
  iframe.title = title;
  iframe.src = craftPage(appId);
  iframe.allow = "fullscreen; clipboard-read; clipboard-write";
  iframe.sandbox = "allow-scripts allow-same-origin allow-downloads allow-popups";
  win.iframe = iframe;
  win.craft = connect(iframe, (message) => fromApp(win, message));
  iframe.addEventListener("craft-load", () => {
    splash.remove();
    if (acceptsDrop(appId) && win.fileToOpen && !win.hasHostBridge) sendDocument(win);
  }, { once: true });
  attachFilePage(win, app, () => pick(), (ref) => pick(ref));
  whenReady(iframe).catch(async (error) => {
    if (!state.windows.has(win.id)) return;
    closeWindowForce(win.id);
    if (error.name !== "NotInstalled") return notifyStartup(error.message, 8e3);
    await forgetApp(appId);
    await syncState();
    if (await installAppById(appId, { autoClose: true })) await launchCraftApp(appId, { fileToOpen, onHostSave });
  });
  iframe.addEventListener("craft-api", () => learnCommands(win).catch(() => {
  }));
  setTimeout(async () => {
    if (!state.windows.has(win.id) || win.craft.api || state.capabilities[appId]?.installedTag === inst.installedTag) return;
    await saveAppCapabilities(appId, await readCapabilities(appId, inst.installedTag, null));
    state.capabilities = await getCapabilitiesMap();
  }, 6e4);
  win.content.insertBefore(iframe, win.content.firstChild);
  return win;
}
async function learnCommands(win) {
  const { appId, installedTag } = win, cached = state.capabilities[appId];
  if (!win.craft.api?.commands) return;
  win.refreshFiles();
  if (win.learning || cached?.installedTag === installedTag && cached.hasWebApi) return;
  win.learning = true;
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
async function sendDocument(win) {
  const doc = win.fileToOpen;
  if (!doc || win.sending === doc || win.sent === doc) return;
  win.sending = doc;
  try {
    if (win.hasHostBridge) {
      const copy = doc.bytes.slice(0);
      win.craft.toApp({ type: win.hostPrefix + ":open", name: doc.name, bytes: copy }, [copy]);
    } else if (!acceptsDrop(win.appId) || !await win.craft.call("drop", { name: doc.name, bytes: doc.bytes }).catch(() => false)) {
      if (win.iframe.isConnected) await askConfirmDialog("Dateiübernahme nicht verfügbar", "Die App hat keine Datei angenommen. Warte, bis sie gestartet ist, und versuche es erneut.");
      return;
    }
    if (!win.iframe.isConnected || doc !== win.fileToOpen) return;
    win.sent = doc;
    remember(win.appId, doc.ref);
    win.iframe.focus();
    win.refreshFiles();
    win.updateRecent?.();
  } finally {
    if (win.sending === doc) win.sending = null;
  }
}
async function fromApp(targetWin, data2) {
  const [, appPrefix, kind] = /^([a-z0-9-]{1,40}):([a-z]+)$/i.exec(data2?.type) || [];
  if (!kind || !state.windows.has(targetWin.id)) return;
  if (kind === "ready") {
    targetWin.hostPrefix = appPrefix;
    targetWin.hasHostBridge = true;
    targetWin.craft.toApp({ type: `${appPrefix}:host`, version: "1", export: true });
    if (targetWin.fileToOpen) sendDocument(targetWin);
    else targetWin.refreshFiles();
    return;
  }
  if (kind === "dirty") {
    targetWin.setDirty(data2.dirty);
    return;
  }
  if (kind === "save") {
    try {
      const savedName = String(data2.name || targetWin.fileToOpen?.name || `${appPrefix}-dokument.bin`).replace(/[\\/]/g, "_").slice(0, 255);
      const isExport = Boolean(data2.export) || targetWin.appId === "wordcraft" && !data2.saveAs && /\.(pdf|png|txt|md)$/i.test(savedName);
      let ref = targetWin.fileToOpen?.ref;
      if (targetWin.onHostSave) {
        await targetWin.onHostSave(savedName, data2.bytes);
      } else {
        const pc = workspace.active;
        if (pc && !await askConfirmDialog(
          "Im Arbeitsordner speichern?",
          "„" + savedName + "“ in „" + pc.name + "“ speichern? Eine gleichnamige Datei wird ersetzt."
        )) {
          throw new Error("Speichern abgebrochen.");
        }
        workspace.assertAttached(pc);
        const ws = pc || await getWorkspaceRootHandle();
        const path = pc ? [] : [targetWin.appId === "gridcraft" ? "Tabellen" : "Dokumente"];
        const own2 = targetWin.ownFiles ||= /* @__PURE__ */ new Set();
        if (!pc && !own2.has(savedName)) await confirmSaveAs(ws, path, savedName, appContext);
        own2.add(savedName);
        await writeFileBytes(ws, path, savedName, data2.bytes);
        ref = documentRef(ws, path, savedName);
        appContext.notifyExplorerRefresh();
      }
      if (!isExport) {
        if (ref) {
          ref = { ...ref, name: savedName };
          remember(targetWin.appId, ref);
        }
        targetWin.fileToOpen = { name: savedName, bytes: data2.bytes, ref };
        targetWin.setDirty(false);
        targetWin.setTitle(`${state.catalog.find((a) => a.id === targetWin.appId)?.name || appPrefix} — ${savedName}`);
      }
      if (data2.id !== void 0) {
        targetWin.craft.toApp({ type: `${appPrefix}:saved`, id: data2.id });
      }
    } catch (err) {
      if (err?.message === "Speichern abgebrochen.") return;
      await askConfirmDialog("Speicherfehler", `Datei konnte nicht in den lokalen Speicher geschrieben werden: ${err?.message || err}`);
    }
    return;
  }
  if (kind === "failed") {
    await askConfirmDialog(`${appPrefix} Fehler`, String(data2.error || "Unbekannter Fehler in der WASM-App.").slice(0, 1e3));
  }
}
function renderCalendarFlyout() {
  const cursor = state.calCursor;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const now = /* @__PURE__ */ new Date();
  document.getElementById("cal-month-label").textContent = new Intl.DateTimeFormat(locale(), {
    month: "long",
    year: "numeric"
  }).format(cursor);
  const grid = document.getElementById("cal-grid");
  const nodes = [];
  for (let d = 1; d <= 7; d++) {
    const el5 = document.createElement("div");
    el5.className = "cal-head";
    el5.textContent = new Date(2024, 0, d).toLocaleDateString(locale(), { weekday: "short" }).slice(0, 2);
    nodes.push(el5);
  }
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < offset; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day is-empty";
    empty.textContent = "";
    nodes.push(empty);
  }
  for (let day2 = 1; day2 <= daysInMonth; day2++) {
    const el5 = document.createElement("div");
    const isToday = day2 === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    el5.className = `cal-day${isToday ? " is-today" : ""}`;
    el5.textContent = String(day2);
    nodes.push(el5);
  }
  grid.replaceChildren(...nodes);
}
function updateClock() {
  const now = /* @__PURE__ */ new Date();
  const timeStr = new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit" }).format(now);
  const timeFull = new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now);
  const dateShort = new Intl.DateTimeFormat(locale(), { weekday: "short", day: "numeric", month: "short" }).format(now);
  const dateLong = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  byId3("clock-time").textContent = timeStr;
  byId3("clock-date").textContent = dateLong;
  byId3("tray-time").textContent = timeStr;
  document.getElementById("tray-date").textContent = dateShort;
  document.getElementById("cal-time-large").textContent = timeFull;
  document.getElementById("cal-date-full").textContent = dateLong;
}
var webMcpCtrl = initWebMcpController({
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
    for (const fn of state.explorerRefreshes) fn().catch(() => {
    });
  }
});
async function syncState() {
  [state.installed, state.releases, state.capabilities] = await Promise.all([
    getInstalledAppsMap(),
    getReleaseCacheMap(),
    getCapabilitiesMap()
  ]);
  renderCounts();
  byId3("tray-storage").textContent = "Speicher wird geprüft …";
  getStorageEstimate().then((est) => {
    byId3("tray-storage").textContent = spaceLabel(est);
    startStorageInfoEl.textContent = spaceLabel(est);
  });
  if (programsReady) renderDock();
  else renderTaskbarWindows();
  renderStartMenu();
  for (const win of state.windows.values()) {
    win.refreshSettings?.();
  }
  for (const fn of state.explorerRefreshes) fn().catch(() => {
  });
  syncTools();
}
async function syncTools() {
  await webMcpCtrl.syncTools();
  if (webMcpCtrl.supported) byId3("webmcp").textContent = webMcpCtrl.toolCount ? "WebMCP · " + webMcpCtrl.toolCount + " Werkzeuge" : localStorage.getItem("desktop-webmcp") !== "on" ? "WebMCP ausgeschaltet" : "WebMCP konnte nicht starten";
  document.dispatchEvent(new Event("desktop-access"));
}
offerInstallation(document.getElementById("install-desktop"));
document.getElementById("tray-updates-btn").addEventListener("click", () => launchSystemApp("sys-settings"));
document.getElementById("tray-impressum-btn").addEventListener("click", () => launchSystemApp("sys-legal", { tabId: "impressum" }));
document.getElementById("tray-privacy-btn").addEventListener("click", () => launchSystemApp("sys-legal", { tabId: "privacy" }));
document.getElementById("tray-theme-btn").addEventListener("click", () => {
  const isCurrentlyDark = state.theme === "dark" || state.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(isCurrentlyDark ? "light" : "dark");
});
document.getElementById("cal-prev").addEventListener("click", () => {
  state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() - 1, 1);
  renderCalendarFlyout();
});
document.getElementById("cal-next").addEventListener("click", () => {
  state.calCursor = new Date(state.calCursor.getFullYear(), state.calCursor.getMonth() + 1, 1);
  renderCalendarFlyout();
});
for (const el5 of document.querySelectorAll("[data-open]")) {
  el5.onclick = () => launchSystemApp(el5.dataset.open);
}
for (const menu of document.querySelectorAll(".menu-panel")) {
  menu.addEventListener("click", (event) => {
    if (menu.id !== "access" && event.target.closest("button")) menu.hidePopover();
  });
}
byId3("show-desktop").onclick = () => {
  const hide = [...state.windows.values()].some((w) => !w.el.classList.contains("is-minimized"));
  for (const win of state.windows.values()) win.el.classList.toggle("is-minimized", hide);
  syncMaximizedState();
  renderTaskbarWindows();
};
byId3("tile-windows").onclick = arrangeWindows;
window.addEventListener("resize", fitWindows);
byId3("fullscreen").hidden = !document.fullscreenEnabled;
byId3("fullscreen").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "Vollbild beenden" : "Vollbild";
  byId3("fullscreen").setAttribute("aria-label", label);
  byId3("fullscreen").title = label;
});
function showClock(enabled) {
  byId3("clock").hidden = !enabled;
  byId3("toggle-clock").textContent = enabled ? "Uhr ausblenden" : "Uhr einblenden";
}
showClock(localStorage.getItem("desktop-clock") !== "off");
byId3("toggle-clock").onclick = () => {
  showClock(byId3("clock").hidden);
  localStorage.setItem("desktop-clock", byId3("clock").hidden ? "off" : "on");
};
startMenuEl.addEventListener("toggle", (e) => {
  if (e.newState === "open") {
    startSearchEl.value = "";
    renderStartMenu();
    startSearchEl.focus();
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog:modal")) {
    e.preventDefault();
    startMenuEl.togglePopover();
  }
});
var wasm = typeof WebAssembly !== "undefined";
byId3("runtime-light").classList.toggle("ok", wasm);
byId3("runtime").textContent = wasm ? "WebAssembly verfügbar" : "WebAssembly nicht verfügbar";
byId3("webmcp").textContent = webMcpCtrl.supported ? "WebMCP wird gestartet…" : "WebMCP im Browser nicht verfügbar";
var languageSelect = byId3("language");
languageSelect.addEventListener(
  "change",
  () => setLanguage(languageSelect.value).catch((error) => {
    languageSelect.value = getLanguage();
    notifyStartup(error.message, 6e3);
  })
);
document.addEventListener("desktop-language", () => {
  languageSelect.value = getLanguage();
  updateClock();
  renderCalendarFlyout();
});
startLanguage();
updateClock();
setInterval(updateClock, 1e3);
renderCalendarFlyout();
state.catalog = FALLBACK_CATALOG.map(withOwnIcon);
bindDesktop();
renderStartMenu();
var programLoader;
function loadPrograms() {
  return programLoader ||= Promise.resolve().then(() => (init_programs(), programs_exports)).then(({ setupPrograms: setupPrograms2, programGuide: programGuide2 }) => {
    const programs = setupPrograms2({ state, systems: SYSTEM_APPS, openProgram: (program2, run) => openProgramSource(program2, run).catch((e) => notifyStartup(e.message, 6e3)), launchCraftApp, launchSystemApp, focusWindow, confirm: askConfirmDialog, ask: askPromptDialog });
    return { programs, programGuide: programGuide2 };
  }).catch((err) => {
    programLoader = null;
    throw err;
  });
}
byId3("create-program").onclick = () => {
  startMenuEl.hidePopover?.();
  openProgramSource(null, false).catch((e) => notifyStartup(e.message, 6e3));
};
startMenuEl.addEventListener("toggle", (event) => {
  if (event.newState === "open") loadPrograms().then(async ({ programs }) => {
    ownPrograms = programs.entries;
    await programs.refresh();
    launcher?.render();
  }).catch(() => {
    byId3("my-programs").textContent = "Programme nicht verfügbar.";
  });
});
var showCodeAssistant = setupAssistant({ state, focusWindow, launchCraftApp, installAppById });
setupVoice({ state, systems: SYSTEM_APPS, launchSystemApp, launchCraftApp, focusWindow });
var folderChanged = async () => {
  for (const fn of state.explorerRefreshes) await fn().catch(() => {
  });
  return true;
};
var deviceAccess = setupAccess({
  folderChanged,
  detachFolder: async () => {
    const id = workspace.id;
    await workspace.forget();
    if (id) forgetRecents(id);
    await folderChanged();
  },
  agentTools: () => webMcpCtrl.toolCount,
  setAgents: async (on) => {
    localStorage.setItem("desktop-webmcp", on ? "on" : "off");
    await syncTools();
  }
});
var workspaceReady = Promise.all([workspace.restore().catch(() => {
}), ensureDemoWorkspace()]).then(() => true).catch(() => false);
var writeDrafts = () => Promise.allSettled([...state.windows.values()].map((win) => win.flush?.()));
var authenticated = watchSession(async () => {
  await writeDrafts();
  return !state.windows.size || askConfirmDialog(
    "Sperren und abmelden?",
    "Alle offenen Fenster werden geschlossen. Speichere vorher deine Änderungen.",
    { ok: "Sperren" }
  );
}, async (offline) => {
  await writeDrafts();
  return offline ? state.windows.size > 0 : [...state.windows.values()].some((win) => win.dirty);
});
document.dispatchEvent(new Event("desktop-ready"));
var pending = document.body.dataset.pending;
delete document.body.dataset.pending;
if (pending) {
  notifyStartup("");
  const item = [...SYSTEM_APPS, ...state.catalog].find((a) => a.id === pending);
  if (item) activate(item);
  else if (pending !== "voice-trigger") byId3(pending)?.click();
  else notifyStartup("Das Mikrofon ist bereit. Zum Diktieren erneut antippen.", 3500);
}
ensureServiceWorkerReady().catch(() => {
});
loadOfficialCatalog().then((catalog2) => {
  state.catalog = catalog2.map(withOwnIcon);
  renderStartMenu();
  if (programsReady) syncTools();
});
byId3("version").textContent = VERSION;
var installLink = new URLSearchParams(location.search).get("install");
if (installLink !== null) history.replaceState(null, "", "/");
async function openInstallLink() {
  const source = linkSource(installLink);
  if (!source) return notifyStartup("Dieser Installationslink ist ungültig. Links öffnen nur Programme aus der Programmliste.", 8e3);
  const win = await openCenter("add");
  await win?.center?.install(source);
}
(async function boot() {
  if (!await authenticated) return;
  const former = await removeFormerApps().catch(() => []);
  if (former.length) showDecision("Craft-Apps laufen jetzt getrennt vom Desktop. Bitte einmal neu installieren: " + former.join(", ") + ". Deine Dateien sind noch da.", "App-Center öffnen", () => {
    byId3("decision-notice").hidden = true;
    openCenter("discover");
  });
  await syncState();
  programsReady = true;
  await launcherReady;
  await launcher.refresh().catch(() => {
    renderDock();
    renderCounts();
  });
  const app = state.catalog.find((a) => a.id === queuedProgram);
  queuedProgram = null;
  notifyStartup("");
  if (app) activate(app);
  if (launcher.items().some((item) => item.installed && item.kind !== "craft")) launcher.opened();
  const ready = await workspaceReady;
  if (installLink !== null) return await openInstallLink();
  if (!state.windows.size && !app) {
    if (!ready) launchSystemApp("sys-settings");
    else if (workspace.saved && !workspace.active) launchSystemApp("sys-explorer");
  }
})().catch((error) => {
  delete document.documentElement.dataset.dock;
  byId3("runtime-light").classList.remove("ok");
  notifyStartup("Start fehlgeschlagen. Bitte neu laden. " + error.message);
});

// hintergrund.js
var get = (id) => document.getElementById(id);
var panel = get("wall-picker");
var layer = get("wall-layer");
var chooser = get("wall-file");
var color = get("wall-color");
var motion = get("wall-motion");
var key2 = "desktop-wall-v1";
var fileName = "desktop-wall.webp";
var reduce = matchMedia("(prefers-reduced-motion: reduce)");
var prefs = {};
try {
  prefs = JSON.parse(localStorage.getItem(key2)) || {};
} catch {
}
var mode2 = ["lake", "polar", "rose", "color", "photo"].includes(prefs.mode) ? prefs.mode : "lake";
if (/^#[0-9a-f]{6}$/i.test(prefs.color)) color.value = prefs.color;
var moving = prefs.moving !== false;
var photo = null;
var draw;
var painting = 0;
var timer;
var resizeTimer;
var clock = 4;
var animated = () => mode2 === "polar" || mode2 === "rose";
var note = (message) => {
  get("wall-message").textContent = message;
};
var save2 = () => {
  try {
    localStorage.setItem(key2, JSON.stringify({ mode: mode2, color: color.value, moving }));
  } catch {
    note("Auswahl nur für dieses Fenster gespeichert.");
  }
};
function playback() {
  clearTimeout(timer);
  motion.disabled = reduce.matches;
  motion.checked = moving && !reduce.matches;
  get("wall-reduced").hidden = !(animated() && reduce.matches);
  const covered = [...document.querySelectorAll(".win-window:not(.is-minimized)")].some((win) => win.classList.contains("is-maximized") || win.offsetWidth >= innerWidth - 2 && win.offsetHeight >= innerHeight - 130);
  if (!draw || !motion.checked || document.hidden || covered) return;
  let last = performance.now();
  function frame() {
    const now = performance.now();
    clock += Math.min(0.25, (now - last) / 1e3);
    last = now;
    draw(clock);
    timer = setTimeout(frame, Math.max(50, 84 - (performance.now() - now)));
  }
  timer = setTimeout(frame, 84);
}
async function render() {
  const request = ++painting;
  draw = null;
  playback();
  document.body.dataset.wall = mode2;
  for (const button3 of panel.querySelectorAll("[data-wall]"))
    button3.setAttribute("aria-pressed", String(button3.dataset.wall === mode2));
  get("wall-local").hidden = !photo;
  motion.parentElement.hidden = !animated();
  layer.hidden = mode2 === "lake";
  layer.width = layer.height = 1;
  if (mode2 === "color") {
    const [r, g, b] = color.value.slice(1).match(/../g).map((x) => parseInt(x, 16));
    document.body.dataset.ink = r * 0.299 + g * 0.587 + b * 0.114 > 144 ? "dark" : "light";
    const ctx = layer.getContext("2d");
    ctx.fillStyle = color.value;
    ctx.fillRect(0, 0, 1, 1);
  } else if (mode2 === "photo" && photo) {
    layer.width = photo.width;
    layer.height = photo.height;
    layer.getContext("2d").drawImage(photo, 0, 0);
  } else if (animated()) {
    const { polarLake: polarLake2 } = await Promise.resolve().then(() => (init_nordlicht(), nordlicht_exports));
    if (painting !== request) return;
    const scale = Math.min(1.5, devicePixelRatio, 1440 / innerWidth, 1080 / innerHeight);
    layer.width = Math.max(2, Math.round(innerWidth * scale));
    layer.height = Math.max(2, Math.round(innerHeight * scale));
    draw = polarLake2(layer, mode2 === "rose");
    draw(clock);
    playback();
  }
}
function refresh() {
  render().catch(() => {
    layer.hidden = true;
    note("Hintergrund nicht verfügbar.");
  });
}
function setMode(next) {
  mode2 = next;
  note("Die Auswahl bleibt in diesem Browser.");
  save2();
  refresh();
}
for (const button3 of panel.querySelectorAll("[data-wall]")) button3.onclick = () => setMode(button3.dataset.wall);
motion.onchange = () => {
  moving = motion.checked;
  save2();
  playback();
};
color.oninput = () => setMode("color");
reduce.addEventListener("change", playback);
document.addEventListener("visibilitychange", playback);
var windows = get("window-layer");
if (windows) new MutationObserver((records) => {
  if (draw && records.some((record) => record.target === windows || record.target.classList?.contains("win-window"))) playback();
}).observe(windows, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (animated()) refresh();
  }, 150);
});
get("desktop-stage")?.addEventListener("contextmenu", (event) => {
  if (event.target !== event.currentTarget && event.target.id !== "desktop-icons") return;
  event.preventDefault();
  panel.showPopover();
});
get("wall-browse").onclick = () => chooser.click();
chooser.onchange = async () => {
  const file = chooser.files[0];
  chooser.value = "";
  if (!file) return;
  if (!["image/jpeg", "image/webp", "image/avif", "image/png"].includes(file.type) || file.size > 16 * 1024 * 1024) {
    note("PNG, JPEG, WebP oder AVIF bis 16 MiB wählen.");
    return;
  }
  const browse = get("wall-browse");
  browse.disabled = true;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 2560 / Math.max(image.width, image.height));
    const buffer = document.createElement("canvas");
    buffer.width = Math.max(1, Math.round(image.width * scale));
    buffer.height = Math.max(1, Math.round(image.height * scale));
    buffer.getContext("2d").drawImage(image, 0, 0, buffer.width, buffer.height);
    image.close();
    const blob = await new Promise((resolve) => buffer.toBlob(resolve, "image/webp", 0.9));
    if (!blob) throw Error();
    let stored = false;
    try {
      const root = await navigator.storage.getDirectory();
      const handle = await root.getFileHandle(fileName, { create: true });
      const stream = await handle.createWritable();
      try {
        await stream.write(blob);
        await stream.close();
        stored = true;
      } catch (err) {
        await stream.abort().catch(() => {
        });
        throw err;
      }
    } catch {
    }
    photo?.close();
    photo = await createImageBitmap(blob);
    if (stored) setMode("photo");
    else {
      mode2 = "photo";
      refresh();
      note("Auswahl nur für dieses Fenster gespeichert.");
    }
  } catch {
    note("Hintergrund nicht verfügbar.");
  } finally {
    browse.disabled = false;
  }
};
get("wall-remove").onclick = async () => {
  try {
    if (navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(fileName).catch((e) => {
        if (e.name !== "NotFoundError") throw e;
      });
    }
    photo?.close();
    photo = null;
    setMode(mode2 === "photo" ? "lake" : mode2);
  } catch {
    note("Bild konnte nicht entfernt werden.");
  }
};
async function restore() {
  if (mode2 !== "photo") refresh();
  try {
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(fileName)).getFile();
    const restored = await createImageBitmap(file);
    if (photo) restored.close();
    else photo = restored;
    get("wall-local").hidden = false;
  } catch {
    if (mode2 === "photo") mode2 = "lake";
  }
  if (mode2 === "photo" || !painting) refresh();
}
restore();
