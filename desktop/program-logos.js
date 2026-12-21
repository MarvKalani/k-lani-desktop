// Only catalog identities can use the bundled logos. See the upstream notices
// in assets/program-logos/ATTRIBUTION.md.
const program = (path) => `https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/${path}`;

const logos = {
  'Code Translator': { source: program('code-translator/code-translator.mjs'), file: 'code-translator.png' },
  DirectorySize: { source: program('directorysize/directorysize.mjs'), file: 'directorysize.svg' },
  '7-Zip': { source: program('7-zip/7-zip.mjs'), file: '7-zip.ico' },
  Tesseract: { source: program('texterkennung/texterkennung.mjs'), file: 'tesseract.js.png' },
  'Nova Drive Pinball': { source: program('pinball/pinball.mjs'), file: 'pinball.png' },
  Excalidraw: { source: program('excalidraw/excalidraw.mjs'), file: 'excalidraw.svg' },
};

export function programLogo(item) {
  if (item.recipe && !item.catalog) return;
  const guide = item.recipe || item;
  const logo = Object.hasOwn(logos, guide.name) && logos[guide.name];
  return guide.format === 1 && logo && logo.source === guide.source ? logo : undefined;
}
