// Generated from the other files of the desktop, see README.md.
document.documentElement.dataset.started = '';

// zip.js
var CRC_TABLE = (() => {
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
function computeCrc32(bytes) {
  let crc = 4294967295;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
var ZIP_LIMITS = { files: 1e4, bytes: 1024 ** 3, path: 1024, depth: 32 };
function checkEntries(entries) {
  if (entries.length > ZIP_LIMITS.files) throw new Error("Das Web-Paket enthält zu viele Dateien.");
  const names = /* @__PURE__ */ new Set();
  let total = 0;
  for (const { rawName, method, compSize, uncompSize } of entries) {
    const parts = rawName.split("/");
    if (rawName.length > ZIP_LIMITS.path || parts.length > ZIP_LIMITS.depth || parts.some((part) => !part || part === "." || part === ".."))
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
  const entries = readDirectory(bytes, view, cdOffset, totalEntries).filter((entry) => !entry.rawName.endsWith("/"));
  checkEntries(entries);
  return { bytes, view, entries };
}
function readDirectory(bytes, view, cursor, totalEntries) {
  const decoder = new TextDecoder("utf-8");
  const entries = [];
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
    const rawName = decoder.decode(nameBytes);
    cursor += 46 + nameLen + extraLen + commentLen;
    entries.push({
      rawName,
      method,
      crc32,
      compSize,
      uncompSize,
      localHeaderOffset
    });
  }
  return entries;
}
async function extractZipEntries(arrayBuffer, onEntryProgress, onFile, directory) {
  const { bytes, view, entries } = directory || parseZipCentralDirectory(arrayBuffer);
  const firstSegments = new Set(entries.map((e) => e.rawName.split("/")[0]).filter(Boolean));
  const stripPrefix = firstSegments.size === 1 && entries.every((e) => e.rawName.includes("/")) ? `${[...firstSegments][0]}/` : "";
  const extracted = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const lho = entry.localHeaderOffset;
    if (view.getUint32(lho, true) !== 67324752) {
      throw new Error(`Ungültiger Local File Header für ${entry.rawName}`);
    }
    const localNameLen = view.getUint16(lho + 26, true);
    const localExtraLen = view.getUint16(lho + 28, true);
    const dataStart = lho + 30 + localNameLen + localExtraLen;
    const compSlice = bytes.subarray(dataStart, dataStart + entry.compSize);
    let outBytes;
    if (entry.method === 0) {
      outBytes = compSlice.slice();
    } else if (entry.method === 8) {
      outBytes = await inflateRaw(compSlice, entry.uncompSize, entry.rawName);
    } else {
      throw new Error(`Nicht unterstützte ZIP-Kompressionsmethode (${entry.method}) in ${entry.rawName}`);
    }
    if (outBytes.length !== entry.uncompSize) {
      throw new Error(`Größenfehler nach Entpacken von ${entry.rawName}`);
    }
    if (computeCrc32(outBytes) !== entry.crc32) {
      throw new Error(`CRC32-Prüfsummenfehler bei ${entry.rawName}`);
    }
    const relPath = stripPrefix && entry.rawName.startsWith(stripPrefix) ? entry.rawName.slice(stripPrefix.length) : entry.rawName;
    if (onFile) await onFile(relPath, outBytes);
    else extracted.push({ path: relPath, bytes: outBytes });
    if (onEntryProgress) {
      onEntryProgress(i + 1, entries.length, relPath);
    }
  }
  return extracted;
}

// space.js
async function estimateStorage(storage = navigator.storage) {
  let usage = null, quota = null, opfs = false;
  try {
    const estimate = await storage?.estimate?.();
    if (Number.isFinite(estimate?.usage) && estimate.usage >= 0) usage = estimate.usage;
    if (Number.isFinite(estimate?.quota) && estimate.quota >= 0) quota = estimate.quota;
  } catch {
  }
  try {
    opfs = !!await storage?.getDirectory?.();
  } catch {
  }
  return { usage, quota, free: quota === null || usage === null ? null : Math.max(0, quota - usage), opfs };
}
async function probeSpace(bytes, storage = navigator.storage) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 300 * 1024 * 1024) return false;
  const dir = await storage.getDirectory();
  const id2 = "desktop-space-" + Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  let file, stream;
  try {
    file = await dir.getFileHandle(id2, { create: true });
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
    if (file) await dir.removeEntry(id2);
  }
}

// field-target.js
function spacing(before, text, after = "") {
  const left = before && !/[\s(„«\[\-\/]$/u.test(before) && !/^[\s.,;:!?…)\]]/u.test(text) ? " " : "";
  const right = after && /^[\p{L}\p{N}]/u.test(after) && !/\s$/u.test(text) ? " " : "";
  return left + text + right;
}
function fieldTarget(field2) {
  if (!field2?.matches || !field2.getClientRects().length || field2.closest("[inert]")) return null;
  if (field2.matches("input,textarea") && (field2.matches("#ai-code, [readonly], [disabled]") || !field2.matches(
    'textarea,input[type="text"],input:not([type]),input[type="search"],input[type="tel"],input[type="url"]'
  ) || /password|one-time-code|cc-/.test(field2.autocomplete)))
    return null;
  const doc = field2.ownerDocument;
  const valid = () => field2.isConnected && !field2.disabled && !field2.readOnly && field2.getClientRects().length > 0 && doc.activeElement === field2;
  const label = field2.closest(".notes-shell") ? "Notizen" : field2.getAttribute("aria-label") || "Textfeld";
  if (field2.matches("textarea,input") && field2.selectionStart != null) {
    const from = field2.selectionStart, to = field2.selectionEnd;
    return {
      label,
      valid,
      restore() {
        if (field2.isConnected) this.focus();
      },
      focus() {
        field2.focus({ preventScroll: true });
        field2.setSelectionRange(from, to);
      },
      write(text) {
        if (!valid()) throw Error("Textfeld nicht mehr aktiv.");
        const start2 = field2.selectionStart, end = field2.selectionEnd;
        const phrase = spacing(field2.value.slice(0, start2), text, field2.value.slice(end));
        if (field2.maxLength >= 0 && field2.value.length - (end - start2) + phrase.length > field2.maxLength)
          throw Error("Das Textfeld ist voll.");
        if (!doc.execCommand?.("insertText", false, phrase)) {
          field2.setRangeText(phrase, start2, end, "end");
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
      valid,
      restore() {
        if (field2.isConnected) this.focus();
      },
      focus() {
        field2.focus({ preventScroll: true });
        selection.removeAllRanges();
        selection.addRange(range);
      },
      write(text) {
        if (!valid() || !field2.contains(selection.anchorNode) || !doc.execCommand("insertText", false, spacing(previous, text)))
          throw Error("Text konnte nicht eingefügt werden.");
        previous = text;
      }
    };
  }
  return null;
}

// craft/drop.js
var types = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  gif: "image/gif",
  tif: "image/tiff",
  tiff: "image/tiff",
  wav: "audio/wav",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  mp4: "video/mp4",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown"
};
async function dropDocument(iframe, doc) {
  const child = iframe.contentWindow;
  const file = new child.File([doc.bytes], doc.name, {
    type: types[doc.name.split(".").pop().toLowerCase()] || "application/octet-stream"
  });
  const dataTransfer = new child.DataTransfer();
  dataTransfer.items.add(file);
  for (let i = 0; i < 100 && iframe.isConnected; i++) {
    const canvas = child.document.querySelector("canvas");
    if (canvas && canvas.width > 0) {
      const options = { bubbles: true, cancelable: true, dataTransfer, clientX: 5, clientY: 5 };
      const ready = !canvas.dispatchEvent(new child.DragEvent("dragover", options));
      if (ready) return !canvas.dispatchEvent(new child.DragEvent("drop", options));
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return false;
}

// origins.js
var { protocol, hostname, port } = globalThis.location || {};
var local = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
var beside = (step) => protocol + "//" + hostname + ":" + (Number(port) + step);
var craftOrigin = local ? beside(1) : "https://craft.apps.k-lani.com";
var desktopOrigin = local ? beside(-1) : "https://desktop.k-lani.com";

// craft/host.js
var tell = (message, transfer = []) => parent.postMessage(message, desktopOrigin, transfer);
var VALID_ID = /^[a-z0-9-]{1,60}$/;
var APPS = "craft-apps";
var META = "craft-meta";
var LIST = "installed.json";
var missing = (error) => {
  if (error.name !== "NotFoundError") throw error;
};
async function write(dir, name, data) {
  const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
  try {
    await stream.write(data);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {
    });
    throw error;
  }
}
async function installed() {
  const root = await navigator.storage.getDirectory();
  try {
    return JSON.parse(await (await (await (await root.getDirectoryHandle(META)).getFileHandle(LIST)).getFile()).text());
  } catch (error) {
    missing(error);
    return {};
  }
}
async function publish(map) {
  const root = await navigator.storage.getDirectory();
  await write(await root.getDirectoryHandle(META, { create: true }), LIST, JSON.stringify(map));
}
async function readOpfsPath(appDir, normalizedPath) {
  const parts = normalizedPath.split("/").filter((seg) => seg && seg !== "." && seg !== "..");
  if (parts.length === 0) parts.push("index.html");
  let dir = appDir;
  for (let i = 0; i < parts.length - 1; i++) dir = await dir.getDirectoryHandle(parts[i]);
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1]);
  return fileHandle.getFile();
}
async function readOpfsAppFile(appId, relPath) {
  if (!VALID_ID.test(appId)) throw Object.assign(new Error("Ungültige App."), { name: "NotFoundError" });
  const root = await navigator.storage.getDirectory();
  const appsDir = await root.getDirectoryHandle(APPS);
  const meta = await root.getDirectoryHandle(META);
  const map = JSON.parse(await (await readOpfsPath(meta, LIST)).text());
  if (!Object.hasOwn(map, appId)) throw Object.assign(new Error("Nicht installiert"), { name: "NotFoundError" });
  const appDir = await appsDir.getDirectoryHandle(map[appId].alternate ? "_alternate_" + appId : appId);
  const normalized = (relPath || "index.html").replace(/^\/+/, "") || "index.html";
  try {
    return await readOpfsPath(appDir, normalized);
  } catch (err) {
    const snippetsIdx = normalized.indexOf("/snippets/");
    if (snippetsIdx >= 0) return readOpfsPath(appDir, normalized.slice(snippetsIdx + 1));
    throw err;
  }
}
var alone = (work) => navigator.locks?.request ? navigator.locks.request("craft-apps", work) : work();
var install = ({ id: id2, data }, progress) => alone(async () => {
  if (!VALID_ID.test(id2)) throw new Error("Ungültige App.");
  const apps = await (await navigator.storage.getDirectory()).getDirectoryHandle(APPS, { create: true });
  const map = await installed(), old = map[id2];
  const alternate = !!old && !old.alternate, name = (alternate ? "_alternate_" : "") + id2;
  await apps.removeEntry(name, { recursive: true }).catch(missing);
  const target2 = await apps.getDirectoryHandle(name, { create: true });
  let hasIndex = false;
  try {
    await extractZipEntries(data, (done, total) => progress({ done, total }), async (path, bytes) => {
      const parts = path.split("/");
      if (parts.some((part) => !part || part === "." || part === "..")) throw new Error("Ungültiger Pfad im Web-Paket.");
      let dir = target2;
      for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
      await write(dir, parts.at(-1), bytes);
      if (path === "index.html") hasIndex = true;
    });
    if (!hasIndex) throw new Error("Entpacktes Archiv enthält keine index.html.");
    await publish({ ...map, [id2]: { alternate } });
  } catch (error) {
    await apps.removeEntry(name, { recursive: true }).catch(() => {
    });
    throw error;
  }
  if (old) await apps.removeEntry((old.alternate ? "_alternate_" : "") + id2, { recursive: true }).catch(() => {
  });
});
var remove = ({ id: id2 }) => alone(async () => {
  const map = id2 ? await installed() : {}, root = await navigator.storage.getDirectory();
  delete map[id2];
  await publish(map);
  if (!id2) return root.removeEntry(APPS, { recursive: true }).catch(missing);
  const apps = await root.getDirectoryHandle(APPS, { create: true });
  for (const name of [id2, "_alternate_" + id2]) await apps.removeEntry(name, { recursive: true }).catch(missing);
});
var erase = () => alone(async () => {
  const root = await navigator.storage.getDirectory();
  await publish({});
  const names = [];
  for await (const name of root.keys()) if (name !== META) names.push(name);
  for (const name of names) await root.removeEntry(name, { recursive: true });
  await root.removeEntry(META, { recursive: true });
  localStorage.clear();
  sessionStorage.clear();
  for (const { name } of await indexedDB.databases?.() || []) {
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = resolve;
      request.onerror = request.onblocked = () => reject(new Error("Noch in Benutzung."));
    });
  }
  for (const name of await caches.keys()) await caches.delete(name);
});
var METHODS = ["commands", "execute", "uiInspect", "docInspect", "screenshot", "request"];
var id = null;
var frame = null;
var api = null;
var methods = "";
var field = null;
var reported = null;
var target = null;
var fields = 0;
function look() {
  const found = frame.contentWindow?.[id];
  const names = METHODS.filter((name) => typeof found?.[name] === "function");
  if (found === api && names.join() === methods) return;
  api = found;
  methods = names.join();
  tell({ event: "api", methods: names });
}
function lookField() {
  const active = frame.contentDocument?.activeElement;
  const label = active && fieldTarget(active)?.label;
  if (label && active === field) return;
  field = label ? active : null;
  const next = label ? { id: ++fields, label } : null;
  if (next || reported) tell({ event: "field", field: next });
  reported = next;
}
function watchApp() {
  const child = frame.contentWindow;
  for (const type of ["pointerdown", "pointerup", "keyup", "drop", "focusin"]) {
    child.addEventListener(type, () => tell({ event: type }), true);
  }
  for (const type of ["focusin", "focusout", "pointerup", "keyup"]) child.addEventListener(type, () => setTimeout(lookField), true);
  child.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "o" && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      tell({ event: "open-file" });
    } else if (event.code === "Space" && event.ctrlKey && event.altKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) tell({ event: "voice-key" });
    } else if (event.key === "Escape") tell({ event: "escape" });
  }, true);
}
function openApp() {
  const options = new URLSearchParams({ host: "parent" });
  if (id === "figcraft" || id === "pdfcraft") options.set("control", "1");
  frame = document.createElement("iframe");
  frame.allow = "fullscreen; clipboard-read; clipboard-write; microphone 'none'; camera 'none'";
  frame.src = "/local-apps/" + id + "/index.html?" + options;
  frame.addEventListener("load", () => {
    api = null;
    methods = "";
    watchApp();
    tell({ event: "load" });
    look();
  });
  document.body.append(frame);
  setInterval(look, 250);
  window.addEventListener("focus", () => setTimeout(() => frame.contentWindow.focus()));
}
var calls = {
  estimate: () => estimateStorage(),
  probe: (bytes) => probeSpace(bytes),
  install,
  remove,
  erase,
  async app({ method, args }) {
    if (!METHODS.includes(method) || typeof api?.[method] !== "function") throw new Error("Die App ist nicht bereit.");
    return api[method](...args);
  },
  drop: (doc) => dropDocument(frame, doc),
  focusField() {
    target = fieldTarget(frame.contentDocument.activeElement);
    frame.contentWindow.focus();
    target?.focus();
  },
  writeField(text) {
    if (!target?.valid()) throw new Error("Textfeld nicht mehr aktiv.");
    target.write(text);
  }
};
async function answer({ call, id: number, args }) {
  let reply;
  try {
    if (!Object.hasOwn(calls, call)) throw new Error("Unbekannter Aufruf.");
    reply = { id: number, result: await calls[call](args, (progress) => tell({ id: number, progress })) };
  } catch (error) {
    reply = { id: number, error: { name: String(error?.name || "Error"), message: String(error?.message || error) } };
  }
  try {
    tell(reply);
  } catch {
    tell({ ...reply, result: JSON.parse(JSON.stringify(reply.result ?? null)) });
  }
}
window.addEventListener("message", ({ source, origin, data }) => {
  if (source === parent && origin === desktopOrigin) {
    if (typeof data?.call === "string") answer(data);
    else if (data?.app && frame) frame.contentWindow.postMessage(data.app, location.origin);
  } else if (frame && source === frame.contentWindow && origin === location.origin && typeof data?.type === "string") {
    tell({ app: data });
  }
});
navigator.serviceWorker?.addEventListener("message", async (event) => {
  const { type, appId, relPath } = event.data || {};
  const port2 = event.ports?.[0];
  if (type !== "craft-read-file" || !port2) return;
  if (typeof appId !== "string" || !VALID_ID.test(appId) || typeof relPath !== "string") {
    port2.postMessage({ ok: false, name: "TypeError", message: "Ungültige Anfrage." });
    return;
  }
  try {
    const file = await readOpfsAppFile(appId, relPath);
    const bytes = await file.arrayBuffer();
    port2.postMessage({ ok: true, bytes }, [bytes]);
  } catch (error) {
    port2.postMessage({ ok: false, name: String(error?.name || "Error"), message: String(error?.message || error) });
  }
});
async function start() {
  if (!("serviceWorker" in navigator)) throw new Error("Dieser Browser unterstützt keine Service Worker.");
  const register = () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reg = await register().catch(() => later(500).then(register)).catch(() => later(2e3).then(register)).catch(() => later(4e3).then(register));
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener("controllerchange", done);
        resolve();
      };
      const timer = setTimeout(done, 2500);
      navigator.serviceWorker.addEventListener("controllerchange", done, { once: true });
      reg.active?.postMessage({ type: "craft-claim" });
    });
  }
  const wanted = new URLSearchParams(location.search).get("app");
  if (wanted) {
    if (!VALID_ID.test(wanted) || !(await installed())[wanted]) return tell({ event: "missing" });
    id = wanted;
    openApp();
  }
  tell({ event: "ready" });
}
if (parent === window) location.replace(desktopOrigin);
else start().catch((error) => tell({ event: "failed", message: String(error?.message || error) }));
