import { locale } from './i18n.js';
import { estimateStorage, probeSpace } from './space.js';

export { estimateStorage };
// Expanded sizes measured after SHA-256 verification. Never substitute the compressed
// download size for disk space. Release data is only a hint until ZIP verification.
const packages = new Map([
  [
    'cadcraft',
    { tag: 'v0.22.1', bytes: 50630207, sha: '822b417c3f4b176cdff55dbd35748d801ac70863cdfaf99ae61c6c3df490267c' },
  ],
  [
    'craft-anything',
    { tag: 'v0.7.0', bytes: 6573726, sha: '3138e0beded43946368a98e5d270c4201b67fbc0a61f4312cd0782fba27e91c3' },
  ],
  [
    'deckcraft',
    { tag: 'v0.20.0', bytes: 38893336, sha: '43df09982a8472b7abf3519b9018c049f3b5024e77f7983ed7fd9644860e0551' },
  ],
  [
    'designcraft',
    { tag: 'v0.22.0', bytes: 78445853, sha: '8c7359147ee37299e06c3b3a1bac14bdae28abe1f69f6c0a05522358959ddaa9' },
  ],
  [
    'effectcraft',
    { tag: 'v0.26.0', bytes: 96434181, sha: '90a61a506926a33ea283c4949bbb3eb0856373e91dae989dd5ce2b213e663c9a' },
  ],
  [
    'figcraft',
    { tag: 'v0.21.0', bytes: 15239565, sha: 'd67f3efca648206a0c986edb2a23f1fecb8cab4ec7539682abadf1acdad20be9' },
  ],
  [
    'filmcraft',
    { tag: 'v0.21.1', bytes: 70345015, sha: '76ac2218397c3a1452dd3b9c7f434be1040820e9d4eff0d6c25f272276200854' },
  ],
  [
    'gridcraft',
    { tag: 'v0.20.0', bytes: 39146095, sha: '0ae1cc078775c692fcdb1f034367024d56f41cd143d9e47086f1b63796f07e4e' },
  ],
  [
    'lightcraft',
    { tag: 'v0.23.0', bytes: 131846676, sha: 'faacfa9880e271130ddb2fa7f732a0fa5c9a10ce9cabe1b9aa8b193b4e60ed27' },
  ],
  [
    'materialcraft',
    { tag: 'v0.5.0', bytes: 30777817, sha: 'fe7f3c7295f7ab709702c5c8f23beee7b68eafdf06e73d55208fc29d7fa57120' },
  ],
  [
    'notecraft',
    { tag: 'v0.0.37', bytes: 149973169, sha: '1c1fa912c477c976eb5e7af6ccc58d3664294e81cc788f8e03f131ec0fa1df2e' },
  ],
  [
    'pdfcraft',
    { tag: 'v0.23.2', bytes: 132668647, sha: 'b5e754838b000e4ad1633cfe9f73b268a3a1dc905ffcfbfdbadd530c9358dedb' },
  ],
  [
    'photocraft',
    { tag: 'v0.24.6', bytes: 35289270, sha: '70021a1f6c209a2aed6f408faa65baafe6c84981c2ad9200513ebeefaa9348d8' },
  ],
  [
    'solidcraft',
    { tag: 'v0.66.0', bytes: 285158593, sha: 'fd40bef1e3bd9c71467a5a931bca9f6ee3ae75f2c34eb4144920028d4e1a9ab3' },
  ],
  [
    'soundcraft',
    { tag: 'v0.21.0', bytes: 31649302, sha: 'ab702786b24d2fcfde729825b606500f7ff602bd5c41552599e052a82eadd4e7' },
  ],
  [
    'texturecraft',
    { tag: 'v0.7.3', bytes: 12294116, sha: 'ea71c7c287b6677c04d00c2b74957206679dc54454273330f79855cc144280d0' },
  ],
  [
    'vectorcraft',
    { tag: 'v0.26.0', bytes: 238898368, sha: 'e02b4f871be322cf8b634d0313b03250b70da66842007a679680e0968c0fbadd' },
  ],
  [
    'wordcraft',
    { tag: 'v0.21.0', bytes: 127581451, sha: '56bb1f196094694004d5439115df44375d40f852d810f1506e2b443fa4451b3f' },
  ],
]);

export function packageSize(id, tag, sha) {
  const size = packages.get(id);
  if (!size || (tag && size.tag !== tag) || (sha && size.sha !== sha)) return null;
  return size.bytes;
}

export function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return 'unbekannt';
  if (bytes <= 0) return '0 B';
  const power = Math.min(4, Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024))));
  return (
    (bytes / 1024 ** power).toLocaleString(locale(), { maximumFractionDigits: 1 }) +
    ' ' +
    ['B', 'KiB', 'MiB', 'GiB', 'TiB'][power]
  );
}

export function spaceLabel(est) {
  if (!est.opfs) return 'OPFS nicht verfügbar';
  return est.free === null ? 'Freier Speicher unbekannt' : 'ca. ' + formatSize(est.free) + ' frei';
}

export function storageMessage(est, bytes) {
  if (!est.opfs)
    return 'Dieser Browser gibt keinen lokalen Dateispeicher (OPFS) frei. Die App kann nicht installiert werden.';
  if (est.free !== null && bytes > est.free)
    return (
      'Zu wenig Browserspeicher. Benötigt werden ' +
      formatSize(bytes) +
      ', geschätzt frei sind ' +
      formatSize(est.free) +
      '. Es fehlen etwa ' +
      formatSize(bytes - est.free) +
      '.'
    );
  return '';
}

export function checkSpace(est, bytes) {
  const error = storageMessage(est, bytes);
  if (error) throw new DOMException(error, est.opfs ? 'QuotaExceededError' : 'NotSupportedError');
}

// Asks for the exact size, see probeSpace. "probe" can also ask another address.
export async function testSpace(bytes, storage = navigator.storage, probe = probeSpace) {
  try {
    return await probe(bytes, storage);
  } catch (error) {
    if (error.name !== 'QuotaExceededError') throw error;
    throw new DOMException(
      'Der Browser hat den Platztest für ' + formatSize(bytes) + ' abgelehnt. Die Speicheranzeige kann zu hoch sein.',
      'QuotaExceededError',
    );
  }
}
