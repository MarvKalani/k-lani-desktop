// Zero-dependency browser ZIP reader & SHA-256 verifier using native WebCrypto and DecompressionStream.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export async function sha256Hex(arrayBuffer) {
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function parseSha256Sums(text, targetAssetName) {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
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

// The largest known app unpacks to 288 MB, the most files in one are 107.
export const ZIP_LIMITS = { files: 10_000, bytes: 1024 ** 3, path: 1024, depth: 32 };

function checkEntries(entries) {
  if (entries.length > ZIP_LIMITS.files) throw new Error('Das Web-Paket enthält zu viele Dateien.');
  const names = new Set();
  let total = 0;
  for (const { rawName, method, compSize, uncompSize } of entries) {
    const parts = rawName.split('/');
    if (rawName.length > ZIP_LIMITS.path || parts.length > ZIP_LIMITS.depth || parts.some((part) => !part || part === '.' || part === '..'))
      throw new Error('Ungültiger Pfad im Web-Paket.');
    const name = rawName.normalize('NFC');
    if (names.has(name)) throw new Error('Das Web-Paket enthält eine Datei doppelt.');
    names.add(name);
    if (method === 0 && compSize !== uncompSize) throw new Error(`Größenfehler nach Entpacken von ${rawName}`);
    total += uncompSize;
    if (total > ZIP_LIMITS.bytes) throw new Error('Das Web-Paket ist entpackt zu groß.');
  }
}

// Stops as soon as more comes out than the directory announced.
async function inflateRaw(compressedBytes, size, name) {
  if (!('DecompressionStream' in globalThis)) {
    throw new Error('Dieser Browser unterstützt kein DecompressionStream.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
  const reader = stream.getReader();
  const out = new Uint8Array(size);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > size) {
      await reader.cancel().catch(() => {});
      throw new Error(`Größenfehler nach Entpacken von ${name}`);
    }
    out.set(value, length);
    length += value.length;
  }
  return out.subarray(0, length);
}

export function parseZipCentralDirectory(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);

  // Locate End of Central Directory record (0x06054b50).
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Ungültiges ZIP-Archiv: End-of-Central-Directory fehlt.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset === 0xffffffff || totalEntries === 0xffff) {
    throw new Error('Zip64-Archive werden in diesem MVP nicht unterstützt.');
  }

  const entries = readDirectory(bytes, view, cdOffset, totalEntries).filter((entry) => !entry.rawName.endsWith('/'));
  checkEntries(entries);
  return { bytes, view, entries };
}

function readDirectory(bytes, view, cursor, totalEntries) {
  const decoder = new TextDecoder('utf-8');
  const entries = [];
  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error('Beschädigtes ZIP Central Directory.');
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
      localHeaderOffset,
    });
  }
  return entries;
}

export async function extractZipEntries(arrayBuffer, onEntryProgress, onFile, directory) {
  const { bytes, view, entries } = directory || parseZipCentralDirectory(arrayBuffer);

  // Strip shared top-level folder prefix (e.g. "gridcraft-web-0.20.0/").
  const firstSegments = new Set(entries.map((e) => e.rawName.split('/')[0]).filter(Boolean));
  const stripPrefix =
    firstSegments.size === 1 && entries.every((e) => e.rawName.includes('/')) ? `${[...firstSegments][0]}/` : '';

  const extracted = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const lho = entry.localHeaderOffset;
    if (view.getUint32(lho, true) !== 0x04034b50) {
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

    const relPath =
      stripPrefix && entry.rawName.startsWith(stripPrefix) ? entry.rawName.slice(stripPrefix.length) : entry.rawName;

    if (onFile) await onFile(relPath, outBytes);
    else extracted.push({ path: relPath, bytes: outBytes });
    if (onEntryProgress) {
      onEntryProgress(i + 1, entries.length, relPath);
    }
  }

  return extracted;
}

// Opens a ZIP without loading it as a whole: read(entry) fetches one file and
// checks it. Names ending in "/" are folders.
export async function openZip(blob) {
  const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - 65557)).arrayBuffer()), ends = new DataView(tail.buffer);
  let at = tail.length - 22;
  while (at >= 0 && ends.getUint32(at, true) !== 0x06054b50) at--;
  if (at < 0) throw new Error('Das ist keine vollständige ZIP-Datei.');
  const count = ends.getUint16(at + 10, true), size = ends.getUint32(at + 12, true), start = ends.getUint32(at + 16, true);
  if (count === 0xffff || start === 0xffffffff) throw new Error('Diese ZIP-Datei ist zu groß.');
  const part = new Uint8Array(await blob.slice(start, start + size).arrayBuffer());
  const entries = readDirectory(part, new DataView(part.buffer), 0, count);
  return {
    entries,
    async read(entry) {
      const damaged = () => new Error(`„${entry.rawName}“ ist in der ZIP-Datei beschädigt.`);
      const head = new DataView(await blob.slice(entry.localHeaderOffset, entry.localHeaderOffset + 30).arrayBuffer());
      if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw damaged();
      const from = entry.localHeaderOffset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
      const data = new Uint8Array(await blob.slice(from, from + entry.compSize).arrayBuffer());
      // Deflate cannot shrink further than to about 1/1032.
      if (data.length !== entry.compSize || entry.uncompSize > data.length * 1040 + 1024 || ![0, 8].includes(entry.method)) throw damaged();
      const bytes = entry.method ? await inflateRaw(data, entry.uncompSize, entry.rawName).catch(() => { throw damaged(); }) : data;
      if (bytes.length !== entry.uncompSize || computeCrc32(bytes) !== entry.crc32) throw damaged();
      return bytes;
    },
  };
}

const PACKED = /\.(?:zip|7z|gz|rar|docx|xlsx|pptx|odt|ods|odp|jpe?g|png|webp|avif|gif|mp[34]|m4a|webm|ogg|mov|mkv)$/i;
async function deflateRaw(bytes) {
  try {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  } catch { return null; } // not every browser can do this, files are stored as they are then
}
// Builds a ZIP file by file. Finished files go into blobs, which the browser may
// keep on disk, so only one file at a time has to fit into memory.
export function createZip(limits = { bytes: 0xffffffff, files: 0xffff }) {
  const parts = [], central = [];
  let offset = 0, size = 0;
  function put(name, method, crc, body, length, time) {
    const file = new TextEncoder().encode(name), d = new Date(time);
    const day = d.getFullYear() < 1980 ? 33 : ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const clock = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    if (central.length / 2 + 1 >= limits.files || offset + size + body.length + 2 * file.length + 200 >= limits.bytes)
      throw new Error('Zu viel für eine ZIP-Datei: höchstens 4 GB und 65.000 Dateien.');
    const fields = (view, at) => {
      view.setUint16(at, 20, true);
      view.setUint16(at + 2, 0x0800, true); // names are UTF-8
      view.setUint16(at + 4, method, true);
      view.setUint16(at + 6, clock, true);
      view.setUint16(at + 8, day, true);
      view.setUint32(at + 10, crc, true);
      view.setUint32(at + 14, body.length, true);
      view.setUint32(at + 18, length, true);
      view.setUint16(at + 22, file.length, true);
    };
    const head = new DataView(new ArrayBuffer(30)), entry = new DataView(new ArrayBuffer(46));
    head.setUint32(0, 0x04034b50, true);
    fields(head, 4);
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    fields(entry, 6);
    if (name.endsWith('/')) entry.setUint32(38, 0x10, true);
    entry.setUint32(42, offset, true);
    parts.push(new Blob([head, file, body]));
    central.push(entry, file);
    offset += 30 + file.length + body.length;
    size += 46 + file.length;
  }
  return {
    async add(name, bytes, time = Date.now()) {
      const small = bytes.length && !PACKED.test(name) ? await deflateRaw(bytes) : null;
      const packed = small && small.length < bytes.length;
      put(name, packed ? 8 : 0, computeCrc32(bytes), packed ? small : bytes, bytes.length, time);
    },
    folder: (name) => put(name + '/', 0, 0, new Uint8Array(), 0, Date.now()),
    finish() {
      const end = new DataView(new ArrayBuffer(22)), count = central.length / 2;
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, count, true);
      end.setUint16(10, count, true);
      end.setUint32(12, size, true);
      end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, end], { type: 'application/zip' });
    },
  };
}
