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
  const decoder = new TextDecoder('utf-8');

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

  const entries = [];
  let cursor = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) {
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

    if (rawName.endsWith('/')) continue;
    entries.push({
      rawName,
      method,
      crc32,
      compSize,
      uncompSize,
      localHeaderOffset,
    });
  }
  checkEntries(entries);
  return { bytes, view, entries };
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
