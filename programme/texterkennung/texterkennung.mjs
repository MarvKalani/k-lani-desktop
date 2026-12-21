// Text recognition for K-LANI Desktop: a window around tesseract.js. Engine and
// language data are named as parts in guide.json and run without any network.
const STYLE = `
.o{position:fixed;inset:0;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:#20242c;background:#f6f7f9;color-scheme:light}
.o *{box-sizing:border-box}
.o header,.o footer{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;background:#fff;border-bottom:1px solid #d9dde4}
.o footer{border:0;border-top:1px solid #d9dde4;min-height:38px}
.o button,.o select{font:inherit;color:inherit;padding:6px 11px;border:1px solid #cfd4dd;border-radius:6px;background:#fff;cursor:pointer}
.o button:hover:not(:disabled){background:#eef2fb}.o button:disabled{opacity:.45;cursor:default}
.o button.main{background:#2f5bd0;border-color:#2f5bd0;color:#fff}.o button.main:hover:not(:disabled){background:#274db3}
.o .grow{flex:1}
.o main{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr}
.o .image{display:grid;place-items:center;overflow:auto;padding:12px;border-right:1px solid #d9dde4;color:#5d6573;text-align:center}
.o .image img{max-width:100%;max-height:100%;object-fit:contain;background:#fff;box-shadow:0 1px 6px #0003}
.o.over .image{box-shadow:inset 0 0 0 3px #2f5bd0}
.o textarea{width:100%;height:100%;resize:none;border:0;padding:14px;font:14px/1.5 system-ui,sans-serif;color:inherit;background:#fff;outline-offset:-2px}
.o progress{width:140px}.o .bad{color:#b3261e}
.o [hidden]{display:none!important}
@media(max-width:560px){.o main{grid-template:1fr 1fr/1fr}.o .image{border:0;border-bottom:1px solid #d9dde4}}`;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const PHASES = { 'loading tesseract core': 'Lade Texterkennung', 'loading language traineddata': 'Lade Sprache', 'recognizing text': 'Erkenne Text' };

const TRANSLATIONS = {
  en: {
    "Lade Texterkennung …": "Loading text recognition …",
    "Lade Sprache …": "Loading language …",
    "Erkenne Text …": "Recognizing text …",
    "Bild hierher ziehen, mit Strg + V einfügen oder oben öffnen.": "Drag an image here, paste it with Ctrl + V or open one above.",
    "Der erkannte Text erscheint hier und lässt sich bearbeiten.": "The recognized text appears here and can be edited.",
    "Erkannter Text": "Recognized text",
    "Sprache": "Language",
    "Deutsch": "German",
    "Englisch": "English",
    "Deutsch + Englisch": "German + English",
    "Kopieren": "Copy",
    "Text kopiert.": "Text copied.",
    "Bitte mit Strg + C kopieren.": "Please copy with Ctrl + C.",
    "Speichern": "Save",
    "Herunterladen": "Download",
    "Heruntergeladen.": "Downloaded.",
    "Download abgebrochen.": "Download cancelled.",
    "Bild öffnen": "Open image",
    "Vom PC öffnen": "Open from PC",
    "„{0}“ neben dem Bild gespeichert.": "“{0}” saved next to the image.",
    "„{0}“ im Ordner „{1}“ gespeichert.": "“{0}” saved in the folder “{1}”.",
    "Texterkennung: {0}": "Text recognition: {0}",
    "Dieses Bildformat kann der Browser nicht lesen.": "The browser cannot read this image format.",
    "Bereite Texterkennung vor …": "Preparing text recognition …",
    "Fertig · Sicherheit {0} %": "Done · Confidence {0} %",
    "Kein Text gefunden.": "No text found.",
    "Bereit. Bilder bleiben auf diesem Gerät.": "Ready. Images stay on this device.",
  },
  fr: {
    "Lade Texterkennung …": "Chargement de la reconnaissance …",
    "Lade Sprache …": "Chargement de la langue …",
    "Erkenne Text …": "Reconnaissance du texte …",
    "Bild hierher ziehen, mit Strg + V einfügen oder oben öffnen.": "Glissez une image ici, collez-la avec Ctrl + V ou ouvrez-en une en haut.",
    "Der erkannte Text erscheint hier und lässt sich bearbeiten.": "Le texte reconnu apparaît ici et peut être modifié.",
    "Erkannter Text": "Texte reconnu",
    "Sprache": "Langue",
    "Deutsch": "Allemand",
    "Englisch": "Anglais",
    "Deutsch + Englisch": "Allemand + anglais",
    "Kopieren": "Copier",
    "Text kopiert.": "Texte copié.",
    "Bitte mit Strg + C kopieren.": "Copiez avec Ctrl + C.",
    "Speichern": "Enregistrer",
    "Herunterladen": "Télécharger",
    "Heruntergeladen.": "Téléchargé.",
    "Download abgebrochen.": "Téléchargement annulé.",
    "Bild öffnen": "Ouvrir une image",
    "Vom PC öffnen": "Ouvrir depuis le PC",
    "„{0}“ neben dem Bild gespeichert.": "« {0} » enregistré à côté de l’image.",
    "„{0}“ im Ordner „{1}“ gespeichert.": "« {0} » enregistré dans le dossier « {1} ».",
    "Texterkennung: {0}": "Reconnaissance de texte : {0}",
    "Dieses Bildformat kann der Browser nicht lesen.": "Le navigateur ne peut pas lire ce format d’image.",
    "Bereite Texterkennung vor …": "Préparation de la reconnaissance …",
    "Fertig · Sicherheit {0} %": "Terminé · Fiabilité {0} %",
    "Kein Text gefunden.": "Aucun texte trouvé.",
    "Bereit. Bilder bleiben auf diesem Gerät.": "Prêt. Les images restent sur cet appareil.",
  },
  es: {
    "Lade Texterkennung …": "Cargando el reconocimiento …",
    "Lade Sprache …": "Cargando el idioma …",
    "Erkenne Text …": "Reconociendo el texto …",
    "Bild hierher ziehen, mit Strg + V einfügen oder oben öffnen.": "Arrastra una imagen aquí, pégala con Ctrl + V o ábrela arriba.",
    "Der erkannte Text erscheint hier und lässt sich bearbeiten.": "El texto reconocido aparece aquí y se puede editar.",
    "Erkannter Text": "Texto reconocido",
    "Sprache": "Idioma",
    "Deutsch": "Alemán",
    "Englisch": "Inglés",
    "Deutsch + Englisch": "Alemán + inglés",
    "Kopieren": "Copiar",
    "Text kopiert.": "Texto copiado.",
    "Bitte mit Strg + C kopieren.": "Copia con Ctrl + C.",
    "Speichern": "Guardar",
    "Herunterladen": "Descargar",
    "Heruntergeladen.": "Descargado.",
    "Download abgebrochen.": "Descarga cancelada.",
    "Bild öffnen": "Abrir imagen",
    "Vom PC öffnen": "Abrir desde el PC",
    "„{0}“ neben dem Bild gespeichert.": "«{0}» guardado junto a la imagen.",
    "„{0}“ im Ordner „{1}“ gespeichert.": "«{0}» guardado en la carpeta «{1}».",
    "Texterkennung: {0}": "Reconocimiento de texto: {0}",
    "Dieses Bildformat kann der Browser nicht lesen.": "El navegador no puede leer este formato de imagen.",
    "Bereite Texterkennung vor …": "Preparando el reconocimiento …",
    "Fertig · Sicherheit {0} %": "Listo · Fiabilidad {0} %",
    "Kein Text gefunden.": "No se ha encontrado texto.",
    "Bereit. Bilder bleiben auf diesem Gerät.": "Listo. Las imágenes se quedan en este dispositivo.",
  },
};

export async function start(screen, parts, host) {
  for (const name of ['tesseract', 'worker', 'core', 'deu', 'eng']) if (!parts[name]) throw Error('Bestandteil ' + name + ' fehlt. Bitte neu installieren.');
  const { default: Tesseract } = await import(parts.tesseract);
  let engine = null, engineLanguage = '', current = null, job = 0, preview = '';

  const status = el('output', { className: 'grow' }), bar = el('progress', { max: 1, value: 0, hidden: true });
  const image = el('div', { className: 'image' }, 'Bild hierher ziehen, mit Strg + V einfügen oder oben öffnen.');
  const text = el('textarea', { placeholder: 'Der erkannte Text erscheint hier und lässt sich bearbeiten.', spellcheck: false, ariaLabel: 'Erkannter Text' });
  const language = el('select', { ariaLabel: 'Sprache' }, new Option('Deutsch', 'deu'), new Option('Englisch', 'eng'), new Option('Deutsch + Englisch', 'deu+eng'));
  const picker = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const button = (label, action, cls = '') => el('button', { textContent: label, className: cls, onclick: () => guard(action) });
  const copy = button('Kopieren', () => {
    text.focus();
    text.select();
    // The clipboard API is off in the sandbox; the classic command works after a click.
    say(document.execCommand('copy') ? 'Text kopiert.' : 'Bitte mit Strg + C kopieren.');
  });
  const save = button('Speichern', store, 'main');
  const download = button('Herunterladen', async () => say(await host.download(fileName(), bytes(), 'text/plain') ? 'Heruntergeladen.' : 'Download abgebrochen.'));
  const root = el('div', { className: 'o' }, el('style', { textContent: STYLE }),
    el('header', {},
      ...(host.files ? [button('Bild öffnen', async () => { const f = await host.files.pick(); if (f) await open(f); })] : []),
      button('Vom PC öffnen', () => picker.click()), language, el('span', { className: 'grow' }), copy,
      ...(host.download ? [download] : []), ...(host.newFiles ? [save] : [])),
    el('main', {}, image, text), el('footer', {}, status, bar), picker);
  screen.replaceChildren(root);
  host.translate?.(TRANSLATIONS);

  const say = (message, bad = false) => { status.textContent = message; status.classList.toggle('bad', bad); };
  const sync = () => { copy.disabled = save.disabled = download.disabled = !text.value.trim(); };
  async function guard(action) {
    try { await action(); } catch (e) { bar.hidden = true; say(e?.message || String(e), true); }
  }
  const bytes = () => new TextEncoder().encode(text.value);
  const fileName = () => (current?.name || 'Text').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 100) + '.txt';
  async function store() {
    let out, place = 'neben dem Bild';
    if (current?.id) out = await host.newFiles(current.id).catch(() => null);
    if (!out) { out = await host.newFiles(null); place = 'im Ordner „' + host.files.folder + '“'; }
    say('„' + await out.write(fileName(), bytes()) + '“ ' + place + ' gespeichert.');
  }

  // One engine per language choice, kept for the next image.
  async function ready(wanted) {
    if (engine && engineLanguage === wanted) return engine;
    await engine?.terminate();
    engine = null;
    // tesseract.js requests "<langPath>/deu.traineddata.gz"; answer from the
    // installed parts. (Passing the data directly fails in version 7: it then
    // uses the data as the language name.)
    const boot = 'const parts=' + JSON.stringify({ deu: parts.deu, eng: parts.eng }) + ',load=self.fetch.bind(self);' +
      'self.fetch=(url,options)=>load(parts[/([a-z]+)\\.traineddata\\.gz$/.exec(url)?.[1]]||url,options);importScripts(' + JSON.stringify(parts.worker) + ');';
    const workerPath = URL.createObjectURL(new Blob([boot], { type: 'text/javascript' }));
    try {
      engine = await new Promise((resolve, reject) => {
        Tesseract.createWorker(wanted, 1, {
          workerPath, workerBlobURL: false, cacheMethod: 'none', langPath: 'https://installed.invalid',
          // Only an address that ends in "js" is taken as a file.
          corePath: parts.core + '#core.js',
          logger: ({ status: phase, progress }) => {
            if (!PHASES[phase]) return;
            say(PHASES[phase] + ' …');
            bar.hidden = false;
            bar.value = progress || 0;
          },
          // Errors while loading a language only arrive here.
          errorHandler: (e) => reject(Error('Texterkennung: ' + String(e?.message || e).slice(0, 200))),
        }).then(resolve, reject);
      });
    } finally { URL.revokeObjectURL(workerPath); }
    engineLanguage = wanted;
    return engine;
  }

  async function open(file) {
    const mine = ++job;
    // Decoding in the browser covers all its formats and applies photo rotation.
    const bitmap = await createImageBitmap(new Blob([file.bytes])).catch(() => { throw Error('Dieses Bildformat kann der Browser nicht lesen.'); });
    // Small screenshots are recognized far better when enlarged.
    const scale = Math.min(Math.max(1, Math.min(3, 1600 / bitmap.width)), 5000 / Math.max(bitmap.width, bitmap.height));
    const canvas = el('canvas', { width: Math.max(1, Math.round(bitmap.width * scale)), height: Math.max(1, Math.round(bitmap.height * scale)) });
    const paint = canvas.getContext('2d');
    paint.fillStyle = '#fff';
    paint.fillRect(0, 0, canvas.width, canvas.height);
    paint.imageSmoothingQuality = 'high';
    paint.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const picture = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    current = { name: file.name, id: file.id ?? null, picture };
    URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(picture);
    image.replaceChildren(el('img', { src: preview, alt: file.name, translate: false }));
    if (mine === job) await recognize();
  }
  async function recognize() {
    const mine = ++job;
    text.value = '';
    sync();
    say('Bereite Texterkennung vor …');
    const { data } = await (await ready(language.value)).recognize(current.picture);
    if (mine !== job) return;
    text.value = data.text.trim();
    bar.hidden = true;
    sync();
    say(text.value ? 'Fertig · Sicherheit ' + Math.round(data.confidence) + ' %' : 'Kein Text gefunden.');
  }

  const read = async (f) => ({ name: f.name || 'Bild.png', bytes: new Uint8Array(await f.arrayBuffer()), id: null });
  const take = (files) => { const f = [...files].find((x) => x.type.startsWith('image/')); if (f) guard(async () => open(await read(f))); };
  picker.onchange = () => { take(picker.files); picker.value = ''; };
  language.onchange = () => { if (current) guard(recognize); };
  text.oninput = sync;
  addEventListener('paste', (e) => { if (e.clipboardData.files.length) { e.preventDefault(); take(e.clipboardData.files); } });
  root.ondragover = (e) => { e.preventDefault(); root.classList.add('over'); };
  root.ondragleave = () => root.classList.remove('over');
  root.ondrop = (e) => { e.preventDefault(); root.classList.remove('over'); take(e.dataTransfer.files); };
  sync();
  say('Bereit. Bilder bleiben auf diesem Gerät.');
  return { open: (file) => guard(() => open(file)) };
}
