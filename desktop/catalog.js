// Same-origin Craft catalog loader: serves locally bundled catalog metadata and open-source icons
// without triggering unsolicited third-party network requests on page load.

export const CATALOG_TOML_URL = './catalog.toml';

const CUSTOM_ICON_OVERRIDES = {
  // Upstream Craft Anything icon is not MIT/Apache-2.0 licensed, so we supply an original SVG icon.
  'craft-anything': './assets/app-icons/craft-anything.svg',
};

const KNOWN_LOCAL_ICONS = new Map([
  ['wordcraft', './assets/app-icons/wordcraft-96505c7153c1b8a7e0cf0f90353fae669f4ed9de5524ba50ba99af79003cff43.png'],
  ['gridcraft', './assets/app-icons/gridcraft-01ef35442b8d466b52068fda67ab740309321c8bc813b62b9207dfc4116208e7.png'],
  ['pdfcraft', './assets/app-icons/pdfcraft-1933bbeaea290497facd328e917dafcc433d0c0caa9f1e207aa45ac1e430898c.png'],
  ['deckcraft', './assets/app-icons/deckcraft-1bf98b43bb0b21cb038ce063e71b9922e7f48c10d5b99afd046aa6c30642ca69.png'],
  ['photocraft', './assets/app-icons/photocraft-f1afe9ccdb125a34089babecb6c1533f3fbf41ddffe81e0856f158c5b5fb9389.png'],
  ['vectorcraft', './assets/app-icons/vectorcraft-47f2061e3683ba8e7241c4783ca02207d29dfef0a7c94cd0eb8ea0a88dfc0b1e.png'],
  ['lightcraft', './assets/app-icons/lightcraft-a1fc54a714b769fa627eb44b0dcc1230e5fc3643890fd3504811b4c05c4a913a.png'],
  ['figcraft', './assets/app-icons/figcraft-13d5236adb30c2bd4ff3eb7bcb7bb5a70d8de2ef36a81a5ffaf43ea171c7f51b.png'],
  ['designcraft', './assets/app-icons/designcraft-0895763da92947cb6b1d38a018a6c7ffcda1cbb714a58f2e9bc08e0e2a2b94b4.png'],
  ['filmcraft', './assets/app-icons/filmcraft-7ca8adb57a34d1f4bff8c7e976ac5fe73e69a89b4268d15b3b861c7e51c45a74.png'],
  ['effectcraft', './assets/app-icons/effectcraft-4ad7caa4f43b4cbf3bcddda0ed23e471d392efbe8d0b4ce18107b5849f20dd2d.png'],
  ['soundcraft', './assets/app-icons/soundcraft-0e7f4f83d82f5539530f62f85ccf8717dcc00c6d25a3dba57e2a65111e3b248b.png'],
  ['cadcraft', './assets/app-icons/cadcraft-c126ff5030d0a0f3e63f039bae81ca63ba71230da2e6fca54e08df1119ea3443.png'],
  ['solidcraft', './assets/app-icons/solidcraft-46e019499579b2f477228021dd91b187303921da5d4cd14f1002a10976cf0475.png'],
  ['texturecraft', './assets/app-icons/texturecraft-ac629a038a215a13d86172286142502b6efd17618869652050f291d9745346d2.png'],
  ['materialcraft', './assets/app-icons/materialcraft-2844f2a4cf2b1d06c7eeaec8bddf13c69a0a1c3356e6767e8e97eb6b540a2c7c.png'],
  ['notecraft', './assets/app-icons/notecraft-d0f570ddb8d9509760631a429bd14b2fa9ebc71bbfeb8321d6d11747cf4676c9.png'],
  ['craft-anything', './assets/app-icons/craft-anything.svg'],
  ['anicraft', './assets/app-icons/anicraft-e6754980d8a2a4acd429f6e3e3ba5569c4a761a45102a81d7edc0ef35210ce47.png'],
  ['mailcraft', './assets/app-icons/mailcraft-dd0e62a27b0066ae5f461d5f829cfa143b49ca6a1b9dc9b47686818edd664bf7.png'],
  ['loopcraft', './assets/app-icons/loopcraft-76e9603dc07b83c35d99e4a0e54d31ee6a0dd0272756421ef60b3e8c4b1c83ac.png'],
  ['stencilcraft', './assets/app-icons/stencilcraft-fd5c87367d12c6146d5620afcdd195f8c05dfedffbb4648457966dfb4566ab20.png'],
]);

function resolveLocalIcon(id, rawUrl) {
  if (CUSTOM_ICON_OVERRIDES[id]) return CUSTOM_ICON_OVERRIDES[id];
  if (KNOWN_LOCAL_ICONS.has(id)) return KNOWN_LOCAL_ICONS.get(id);
  const fname = rawUrl ? rawUrl.split('/').pop() : '';
  return fname && /^[a-z0-9_.-]+\.(png|svg)$/i.test(fname) ? `./assets/app-icons/${fname}` : './assets/app-icons/craft-anything.svg';
}

export const FALLBACK_CATALOG = [
  { id: 'wordcraft', name: 'WordCraft', repo: 'storytold/wordcraft', license: 'MIT OR Apache-2.0', tagline: 'Textverarbeitung & Dokumente', iconUrl: KNOWN_LOCAL_ICONS.get('wordcraft'), webSupported: true, color: [41, 98, 255] },
  { id: 'gridcraft', name: 'GridCraft', repo: 'storytold/gridcraft', license: 'MIT OR Apache-2.0', tagline: 'Tabellenkalkulation & Daten', iconUrl: KNOWN_LOCAL_ICONS.get('gridcraft'), webSupported: true, color: [33, 150, 83] },
  { id: 'pdfcraft', name: 'PdfCraft', repo: 'storytold/pdfcraft', license: 'MIT OR Apache-2.0', tagline: 'PDFs lesen, ordnen & schützen', iconUrl: KNOWN_LOCAL_ICONS.get('pdfcraft'), webSupported: true, color: [220, 53, 69] },
  { id: 'deckcraft', name: 'DeckCraft', repo: 'storytold/deckcraft', license: 'MIT OR Apache-2.0', tagline: 'Präsentationen & Folien', iconUrl: KNOWN_LOCAL_ICONS.get('deckcraft'), webSupported: true, color: [217, 119, 6] },
  { id: 'photocraft', name: 'PhotoCraft', repo: 'storytold/photocraft', license: 'MIT OR Apache-2.0', tagline: 'Bildbearbeitung & Ebenen', iconUrl: KNOWN_LOCAL_ICONS.get('photocraft'), webSupported: true, color: [47, 123, 245] },
  { id: 'vectorcraft', name: 'VectorCraft', repo: 'storytold/vectorcraft', license: 'MIT OR Apache-2.0', tagline: 'Vektor-Illustration & SVG', iconUrl: KNOWN_LOCAL_ICONS.get('vectorcraft'), webSupported: true, color: [232, 87, 63] },
  { id: 'lightcraft', name: 'LightCraft', repo: 'storytold/lightcraft', license: 'MIT OR Apache-2.0', tagline: 'Fotobibliothek & RAW-Entwicklung', iconUrl: KNOWN_LOCAL_ICONS.get('lightcraft'), webSupported: true, color: [59, 130, 246] },
  { id: 'figcraft', name: 'FigCraft', repo: 'storytold/figcraft', license: 'MIT OR Apache-2.0', tagline: 'Interface-Design & Prototyping', iconUrl: KNOWN_LOCAL_ICONS.get('figcraft'), webSupported: true, color: [168, 85, 247] },
  { id: 'designcraft', name: 'DesignCraft', repo: 'storytold/designcraft', license: 'MIT OR Apache-2.0', tagline: 'Seitenlayout & Publishing', iconUrl: KNOWN_LOCAL_ICONS.get('designcraft'), webSupported: true, color: [219, 39, 119] },
  { id: 'filmcraft', name: 'FilmCraft', repo: 'storytold/filmcraft', license: 'MIT OR Apache-2.0', tagline: 'Videoschnitt, Farbe & Ton', iconUrl: KNOWN_LOCAL_ICONS.get('filmcraft'), webSupported: true, color: [139, 92, 246] },
  { id: 'effectcraft', name: 'EffectCraft', repo: 'storytold/effectcraft', license: 'MIT OR Apache-2.0', tagline: 'Motion Graphics & Compositing', iconUrl: KNOWN_LOCAL_ICONS.get('effectcraft'), webSupported: true, color: [124, 58, 237] },
  { id: 'soundcraft', name: 'SoundCraft', repo: 'storytold/soundcraft', license: 'MIT OR Apache-2.0', tagline: 'Audio-DAW, Aufnahme & Mix', iconUrl: KNOWN_LOCAL_ICONS.get('soundcraft'), webSupported: true, color: [14, 165, 233] },
  { id: 'cadcraft', name: 'CADCraft', repo: 'storytold/cadcraft', license: 'MIT OR Apache-2.0', tagline: '2D/3D CAD & Konstruktion', iconUrl: KNOWN_LOCAL_ICONS.get('cadcraft'), webSupported: true, color: [16, 185, 129] },
  { id: 'solidcraft', name: 'SolidCraft', repo: 'tangency-labs/solidcraft', license: 'MIT OR Apache-2.0', tagline: 'Parametrisches 3D-CAD', iconUrl: KNOWN_LOCAL_ICONS.get('solidcraft'), webSupported: true, color: [20, 184, 166] },
  { id: 'texturecraft', name: 'TextureCraft', repo: 'storytold/texturecraft', license: 'MIT OR Apache-2.0', tagline: '3D-Texturmalerei', iconUrl: KNOWN_LOCAL_ICONS.get('texturecraft'), webSupported: true, color: [245, 158, 11] },
  { id: 'materialcraft', name: 'MaterialCraft', repo: 'storytold/materialcraft', license: 'MIT OR Apache-2.0', tagline: 'Prozedurales Materialdesign', iconUrl: KNOWN_LOCAL_ICONS.get('materialcraft'), webSupported: true, color: [234, 88, 12] },
  { id: 'notecraft', name: 'NoteCraft', repo: 'AlienTechSoftware/notecraft', license: 'MIT OR Apache-2.0 (Icon: MIT)', tagline: 'Notizbücher & Canvas-Seiten', iconUrl: KNOWN_LOCAL_ICONS.get('notecraft'), webSupported: true, color: [59, 130, 246] },
  { id: 'craft-anything', name: 'Craft Anything', repo: 'storytold/craft-anything', license: 'MIT OR Apache-2.0 (eigenes Platzhalter-Icon)', tagline: 'Software verstehen & nachbauen', iconUrl: KNOWN_LOCAL_ICONS.get('craft-anything'), webSupported: true, color: [99, 102, 241] },
  { id: 'anicraft', name: 'AniCraft', repo: 'storytold/anicraft', license: 'MIT OR Apache-2.0', tagline: '2D-Vektoranimation (kein Web-Release)', iconUrl: KNOWN_LOCAL_ICONS.get('anicraft'), webSupported: false, color: [100, 116, 139] },
  { id: 'mailcraft', name: 'MailCraft', repo: 'UCSLabs/mailcraft', license: 'MIT OR Apache-2.0', tagline: 'E-Mail & Kalender (kein Web-Release)', iconUrl: KNOWN_LOCAL_ICONS.get('mailcraft'), webSupported: false, color: [100, 116, 139] },
  { id: 'loopcraft', name: 'LoopCraft', repo: 'storytold/loopcraft', license: 'MIT OR Apache-2.0', tagline: 'Pattern-Musikstudio (kein Release)', iconUrl: KNOWN_LOCAL_ICONS.get('loopcraft'), webSupported: false, color: [100, 116, 139] },
  { id: 'stencilcraft', name: 'StencilCraft', repo: 'storytold/stencilcraft', license: 'MIT OR Apache-2.0', tagline: 'Schneide-/Laser-Studio (kein Release)', iconUrl: KNOWN_LOCAL_ICONS.get('stencilcraft'), webSupported: false, color: [100, 116, 139] },
];

export const FILE_ASSOCIATIONS = {
  docx: 'wordcraft',
  odt: 'wordcraft',
  rtf: 'wordcraft',
  doc: 'wordcraft',
  tex: 'wordcraft',
  xlsx: 'gridcraft',
  csv: 'gridcraft',
  tsv: 'gridcraft',
  ods: 'gridcraft',
  pdf: 'pdfcraft',
  pptx: 'deckcraft',
  psd: 'photocraft',
  psb: 'photocraft',
  png: 'photocraft',
  jpg: 'photocraft',
  jpeg: 'photocraft',
  webp: 'photocraft',
  svg: 'vectorcraft',
  wav: 'soundcraft',
  mp3: 'soundcraft',
  ogg: 'soundcraft',
  dxf: 'cadcraft',
  step: 'solidcraft',
  stp: 'solidcraft',
  md: 'notecraft',
  markdown: 'notecraft',
  one: 'notecraft',
  figcraft: 'figcraft',
  fig: 'figcraft',
  dng: 'lightcraft',
  cr2: 'lightcraft',
  arw: 'lightcraft',
  nef: 'lightcraft',
  raf: 'lightcraft',
  rw2: 'lightcraft',
  pef: 'lightcraft',
  orf: 'lightcraft',
  mp4: 'filmcraft',
  mov: 'filmcraft',
  webm: 'filmcraft',
  mkv: 'filmcraft',
};

function parseCatalogToml(tomlText) {
  const apps = [];
  let current = null;
  let inDetails = false;

  for (const rawLine of tomlText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line === '[[apps]]') {
      if (current && current.id) apps.push(current);
      current = { color: [59, 130, 246], webSupported: false, license: 'MIT OR Apache-2.0' };
      inDetails = false;
      continue;
    }

    if (!current) continue;
    if (line.startsWith('[')) {
      inDetails = line === '[apps.details]';
      continue;
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx < 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();

    const unquote = (s) => {
      if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
        return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
      }
      return s;
    };

    if (!inDetails) {
      if (key === 'id') current.id = unquote(val);
      else if (key === 'name') current.name = unquote(val);
      else if (key === 'repo') current.repo = unquote(val);
      else if (key === 'tagline') current.tagline = unquote(val);
      else if (key === 'website') current.website = unquote(val);
      else if (key === 'publisher') current.publisher = unquote(val);
      else if (key === 'icon_sha256') current.iconSha256 = unquote(val);
      else if (key === 'icon_url') {
        current.rawIconUrl = unquote(val);
      } else if (key === 'color') {
        const nums = val.replace(/[\[\]]/g, '').split(',').map((n) => Number(n.trim())).filter(Number.isFinite);
        if (nums.length === 3) current.color = nums;
      }
    } else if (key === 'platforms') {
      const platforms = unquote(val);
      current.platforms = platforms;
      current.webSupported = /\bweb\b/i.test(platforms);
    } else if (key === 'headline') {
      current.headline = unquote(val);
    } else if (key === 'about') {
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
      iconUrl: resolveLocalIcon(app.id, app.rawIconUrl),
    };
  });
}

export async function loadOfficialCatalog() {
  try {
    const resp = await fetch(CATALOG_TOML_URL, { signal: AbortSignal.timeout(8_000) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    const parsed = parseCatalogToml(text);
    if (parsed.length > 0) {
      const noWebIds = new Set(['anicraft', 'mailcraft', 'loopcraft', 'stencilcraft']);
      return parsed.map((app) => ({
        ...app,
        webSupported: noWebIds.has(app.id) ? false : Boolean(app.webSupported),
      }));
    }
  } catch {
    // Fall back to embedded catalog metadata.
  }
  return structuredClone(FALLBACK_CATALOG);
}
