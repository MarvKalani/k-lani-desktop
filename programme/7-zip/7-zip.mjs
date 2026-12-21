// 7-Zip for K-LANI Desktop: a window around the original 7-Zip command line,
// compiled to WebAssembly (npm package 7z-wasm, named as parts in guide.json).
const STYLE = `
.z{position:fixed;inset:0;display:flex;flex-direction:column;font:13px system-ui,sans-serif;color:#20242c;background:#f6f7f9;color-scheme:light}
.z *{box-sizing:border-box}
.z header{display:flex;gap:6px;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #d9dde4;background:#fff}
.z button{font:inherit;color:inherit;padding:6px 11px;border:1px solid #cfd4dd;border-radius:6px;background:#fff;cursor:pointer}
.z button:hover:not(:disabled){background:#eef2fb}.z button:disabled{opacity:.45;cursor:default}
.z button.main{background:#2f5bd0;border-color:#2f5bd0;color:#fff}.z button.main:hover:not(:disabled){background:#274db3}
.z .path{display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid #e3e6ec}
.z .path span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.z .list{flex:1;overflow:auto;background:#fff;outline-offset:-2px}
.z table{width:100%;border-collapse:collapse}
.z th{position:sticky;top:0;background:#f1f3f7;text-align:left;font-weight:600}
.z th,.z td{padding:6px 10px;border-bottom:1px solid #eef0f4;white-space:nowrap}
.z td:nth-child(2){width:100%;max-width:0;overflow:hidden;text-overflow:ellipsis}
.z .num{text-align:right;font-variant-numeric:tabular-nums}
.z tbody tr{cursor:default}.z tbody tr:hover{background:#f3f6fd}
.z td button{border:0;padding:0;background:none;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.z .empty{display:grid;place-content:center;justify-items:center;gap:12px;height:100%;color:#5d6573;text-align:center;padding:20px}
.z.over .list{box-shadow:inset 0 0 0 3px #2f5bd0}
.z footer{display:flex;gap:10px;align-items:center;min-height:36px;padding:5px 10px;border-top:1px solid #d9dde4}
.z footer output{flex:1}.z footer .bad{color:#b3261e}
.z dialog{border:1px solid #cfd4dd;border-radius:10px;padding:18px;width:min(400px,92vw);color:inherit;background:#fff}
.z dialog::backdrop{background:#0005}
.z dialog h2{margin:0 0 12px;font-size:15px}
.z label{display:grid;gap:4px;margin:0 0 10px}.z label.check{display:flex;align-items:center;gap:8px}
.z input:not([type=checkbox]),.z select{font:inherit;width:100%;padding:6px 8px;border:1px solid #cfd4dd;border-radius:6px;background:#fff;color:inherit}
.z [hidden]{display:none!important}
.z .staged{border:1px solid #d9dde4;border-radius:6px;background:#f8f9fb;padding:8px;margin:0 0 10px;max-height:140px;overflow:auto}
.z .staged-empty{color:#5d6573;font-size:12px;text-align:center;padding:8px 4px}
.z .staged-row{display:flex;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #eef0f4;font-size:12px}
.z .staged-row:last-child{border-bottom:0}
.z .staged-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.z .staged-size{color:#5d6573;font-variant-numeric:tabular-nums}
.z .staged-rm{border:0;padding:1px 6px;background:none;color:#b3261e;font-weight:700}
.z .pick-row{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
.z .row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}`;

// Runs one 7-Zip command in its own worker. The command line keeps state, so
// every command gets a fresh instance; stopping is simply ending the worker.
function commandWorker() {
  self.onmessage = async ({ data: { lib, wasm, args, files, collect } }) => {
    try {
      const { default: SevenZip } = await import(lib);
      const out = [], err = [];
      const z = await SevenZip({ wasmBinary: new Uint8Array(wasm), locateFile: (n) => n, print: (l) => out.push(l), printErr: (l) => err.push(l), stdin: () => null });
      const mkdirs = (dir) => {
        let path = '';
        for (const part of dir.split('/').filter(Boolean)) {
          path += '/' + part;
          if (!z.FS.analyzePath(path).exists) z.FS.mkdir(path);
        }
      };
      mkdirs('/in');
      mkdirs('/out');
      for (const file of files) {
        const full = '/in/' + file.path;
        mkdirs(full.slice(0, full.lastIndexOf('/')));
        z.FS.writeFile(full, file.bytes);
        file.bytes = null;
      }
      z.FS.chdir('/in');
      let code;
      try { code = z.callMain(args) ?? 0; } catch (e) { if (typeof e?.status !== 'number') throw e; code = e.status; }
      const result = [];
      const walk = (dir, rel) => {
        for (const name of z.FS.readdir(dir)) {
          if (name === '.' || name === '..') continue;
          const full = dir + '/' + name, path = rel ? rel + '/' + name : name;
          const mode = z.FS.lstat(full).mode;
          if (z.FS.isLink(mode)) continue;
          if (z.FS.isDir(mode)) walk(full, path);
          else { result.push({ path, bytes: z.FS.readFile(full) }); z.FS.unlink(full); }
        }
      };
      if (collect) walk('/out', '');
      postMessage({ code, out: out.join('\n'), err: err.join('\n'), files: result }, result.map((f) => f.bytes.buffer));
    } catch (e) {
      postMessage({ failed: String(e?.message || e) });
    }
  };
}

const PACKED_TAR = /\.(?:tgz|tbz2?|txz|tzst|tar\.(?:gz|bz2|xz|zst|lzma))$/i;
const stem = (name) => (PACKED_TAR.test(name) ? name.replace(PACKED_TAR, '') : name.replace(/(.)\.[^.]+$/, '$1')) || 'Archiv';
const short = (n) => n.toLocaleString(document.documentElement.lang || 'de', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const size = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? short(n / 1024) + ' KB' : short(n / 1048576) + ' MB');
const count = (n) => n + (n === 1 ? ' Datei' : ' Dateien');
// Archives may contain names the desktop refuses, or paths that point outside.
const cleanPath = (path) => path.split(/[\\/]/).filter((p) => p && p !== '.' && p !== '..')
  .map((p) => {
    const safe = p.replace(/[\x00-\x1f:*?"<>|]/g, '_');
    if (safe.length <= 110) return safe;
    const ext = /\.[^.]{1,12}$/.exec(safe)?.[0] || '';
    return safe.slice(0, 110 - ext.length) + ext;
  }).join('/');
class WrongPassword extends Error {}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const TRANSLATIONS = {
  en: {
    "Abbrechen": "Cancel",
    "Eine Ebene höher": "Up one level",
    "Alles entpacken": "Extract all",
    "Auswahl entpacken": "Extract selection",
    "Auswahl herunterladen": "Download selection",
    "Archiv öffnen": "Open archive",
    "Vom PC öffnen": "Open from PC",
    "Neues Archiv …": "New archive …",
    "7-Zip arbeitet noch. Bitte warten oder abbrechen.": "7-Zip is still working. Please wait or cancel.",
    "Abgebrochen.": "Cancelled.",
    "7-Zip konnte nicht starten.": "7-Zip could not start.",
    "Zu wenig Arbeitsspeicher für dieses Archiv.": "Not enough memory for this archive.",
    "Falsches Passwort.": "Wrong password.",
    "Das ist kein Archiv, das 7-Zip lesen kann.": "This is not an archive 7-Zip can read.",
    "7-Zip meldet: {0}": "7-Zip reports: {0}",
    "Fehler {0}": "Error {0}",
    "Das Passwort passt nicht. Noch einmal:": "The password does not match. Try again:",
    "Dieses Archiv ist verschlüsselt. Passwort:": "This archive is encrypted. Password:",
    "Weiter": "Continue",
    "Lese {0} …": "Reading {0} …",
    "{0} Datei": "{0} file",
    "{0} Dateien": "{0} files",
    "{0} entpackt": "{0} unpacked",
    "Kein Ordner zum Speichern freigegeben.": "No folder allowed for saving.",
    "Entpacke {0} …": "Extracting {0} …",
    "Nichts zu entpacken.": "Nothing to extract.",
    "Schreibe {0} von {1} …": "Writing {0} of {1} …",
    "{0} entpackt: „{1}“ neben dem Original.": "{0} extracted: “{1}” next to the original.",
    "{0} entpackt: „{1}“ im Ordner „{2}“.": "{0} extracted: “{1}” in the folder “{2}”.",
    "Download abgebrochen.": "Download cancelled.",
    "{0} heruntergeladen.": "{0} downloaded.",
    "7z · kleinste Dateien": "7z · smallest files",
    "ZIP · überall lesbar": "ZIP · readable everywhere",
    "TAR · ohne Kompression": "TAR · no compression",
    "Schnell": "Fast",
    "Normal": "Normal",
    "Maximal": "Maximum",
    "„{0}“ packen": "Pack “{0}”",
    "{0} packen": "Pack {0}",
    "Name": "Name",
    "Format": "Format",
    "Kompression": "Compression",
    "Passwort (optional)": "Password (optional)",
    "Mit Passwort auch Dateinamen verschlüsseln (nur 7z)": "With a password, encrypt file names too (7z only)",
    "Packen": "Pack",
    "Packe {0} …": "Packing {0} …",
    "„{0}“ neben dem Original gespeichert": "“{0}” saved next to the original",
    "„{0}“ im Ordner „{1}“ gespeichert": "“{0}” saved in the folder “{1}”",
    "Kein Archiv geöffnet": "No archive open",
    "Archiv hierher ziehen oder oben öffnen.": "Drag an archive here or open one above.",
    "Im Datei-Explorer geht es auch per Rechtsklick.": "In the file explorer a right-click works too.",
    "Alle auswählen": "Select all",
    "{0} auswählen": "Select {0}",
    "Größe": "Size",
    "Geändert": "Modified",
    "Bereit.": "Ready.",
    "Neues Archiv": "New archive",
    "Dateien im Archiv": "Files in archive",
    "Noch keine Dateien hinzugefügt.": "No files added yet.",
    "Vom Desktop hinzufügen": "Add from Desktop",
    "Vom PC hinzufügen": "Add from PC",
    "Entfernen": "Remove",
    "Erstellen": "Create",
  },
  fr: {
    "Abbrechen": "Annuler",
    "Eine Ebene höher": "Niveau supérieur",
    "Alles entpacken": "Tout extraire",
    "Auswahl entpacken": "Extraire la sélection",
    "Auswahl herunterladen": "Télécharger la sélection",
    "Archiv öffnen": "Ouvrir une archive",
    "Vom PC öffnen": "Ouvrir depuis le PC",
    "Neues Archiv …": "Nouvelle archive …",
    "7-Zip arbeitet noch. Bitte warten oder abbrechen.": "7-Zip travaille encore. Patientez ou annulez.",
    "Abgebrochen.": "Annulé.",
    "7-Zip konnte nicht starten.": "7-Zip n’a pas pu démarrer.",
    "Zu wenig Arbeitsspeicher für dieses Archiv.": "Mémoire insuffisante pour cette archive.",
    "Falsches Passwort.": "Mot de passe incorrect.",
    "Das ist kein Archiv, das 7-Zip lesen kann.": "Ce n’est pas une archive lisible par 7-Zip.",
    "7-Zip meldet: {0}": "7-Zip signale : {0}",
    "Fehler {0}": "Erreur {0}",
    "Das Passwort passt nicht. Noch einmal:": "Le mot de passe est incorrect. Réessayez :",
    "Dieses Archiv ist verschlüsselt. Passwort:": "Cette archive est chiffrée. Mot de passe :",
    "Weiter": "Continuer",
    "Lese {0} …": "Lecture de {0} …",
    "{0} Datei": "{0} fichier",
    "{0} Dateien": "{0} fichiers",
    "{0} entpackt": "{0} décompressés",
    "Kein Ordner zum Speichern freigegeben.": "Aucun dossier autorisé pour l’enregistrement.",
    "Entpacke {0} …": "Extraction de {0} …",
    "Nichts zu entpacken.": "Rien à extraire.",
    "Schreibe {0} von {1} …": "Écriture {0} sur {1} …",
    "{0} entpackt: „{1}“ neben dem Original.": "{0} extraits : « {1} » à côté de l’original.",
    "{0} entpackt: „{1}“ im Ordner „{2}“.": "{0} extraits : « {1} » dans le dossier « {2} ».",
    "Download abgebrochen.": "Téléchargement annulé.",
    "{0} heruntergeladen.": "{0} téléchargés.",
    "7z · kleinste Dateien": "7z · fichiers les plus petits",
    "ZIP · überall lesbar": "ZIP · lisible partout",
    "TAR · ohne Kompression": "TAR · sans compression",
    "Schnell": "Rapide",
    "Normal": "Normale",
    "Maximal": "Maximale",
    "„{0}“ packen": "Compresser « {0} »",
    "{0} packen": "Compresser {0}",
    "Name": "Nom",
    "Format": "Format",
    "Kompression": "Compression",
    "Passwort (optional)": "Mot de passe (facultatif)",
    "Mit Passwort auch Dateinamen verschlüsseln (nur 7z)": "Avec mot de passe, chiffrer aussi les noms de fichiers (7z seulement)",
    "Packen": "Compresser",
    "Packe {0} …": "Compression de {0} …",
    "„{0}“ neben dem Original gespeichert": "« {0} » enregistré à côté de l’original",
    "„{0}“ im Ordner „{1}“ gespeichert": "« {0} » enregistré dans le dossier « {1} »",
    "Kein Archiv geöffnet": "Aucune archive ouverte",
    "Archiv hierher ziehen oder oben öffnen.": "Glissez une archive ici ou ouvrez-en une en haut.",
    "Im Datei-Explorer geht es auch per Rechtsklick.": "Dans l’explorateur, un clic droit fonctionne aussi.",
    "Alle auswählen": "Tout sélectionner",
    "{0} auswählen": "Sélectionner {0}",
    "Größe": "Taille",
    "Geändert": "Modifié",
    "Bereit.": "Prêt.",
    "Neues Archiv": "Nouvelle archive",
    "Dateien im Archiv": "Fichiers dans l’archive",
    "Noch keine Dateien hinzugefügt.": "Aucun fichier ajouté pour l’instant.",
    "Vom Desktop hinzufügen": "Ajouter depuis le bureau",
    "Vom PC hinzufügen": "Ajouter depuis le PC",
    "Entfernen": "Retirer",
    "Erstellen": "Créer",
  },
  es: {
    "Abbrechen": "Cancelar",
    "Eine Ebene höher": "Subir un nivel",
    "Alles entpacken": "Extraer todo",
    "Auswahl entpacken": "Extraer selección",
    "Auswahl herunterladen": "Descargar selección",
    "Archiv öffnen": "Abrir archivo",
    "Vom PC öffnen": "Abrir desde el PC",
    "Neues Archiv …": "Nuevo archivo …",
    "7-Zip arbeitet noch. Bitte warten oder abbrechen.": "7-Zip sigue trabajando. Espera o cancela.",
    "Abgebrochen.": "Cancelado.",
    "7-Zip konnte nicht starten.": "7-Zip no se ha podido iniciar.",
    "Zu wenig Arbeitsspeicher für dieses Archiv.": "Memoria insuficiente para este archivo.",
    "Falsches Passwort.": "Contraseña incorrecta.",
    "Das ist kein Archiv, das 7-Zip lesen kann.": "No es un archivo que 7-Zip pueda leer.",
    "7-Zip meldet: {0}": "7-Zip informa: {0}",
    "Fehler {0}": "Error {0}",
    "Das Passwort passt nicht. Noch einmal:": "La contraseña no coincide. Inténtalo de nuevo:",
    "Dieses Archiv ist verschlüsselt. Passwort:": "Este archivo está cifrado. Contraseña:",
    "Weiter": "Continuar",
    "Lese {0} …": "Leyendo {0} …",
    "{0} Datei": "{0} archivo",
    "{0} Dateien": "{0} archivos",
    "{0} entpackt": "{0} descomprimidos",
    "Kein Ordner zum Speichern freigegeben.": "No hay ninguna carpeta permitida para guardar.",
    "Entpacke {0} …": "Extrayendo {0} …",
    "Nichts zu entpacken.": "Nada que extraer.",
    "Schreibe {0} von {1} …": "Escribiendo {0} de {1} …",
    "{0} entpackt: „{1}“ neben dem Original.": "{0} extraídos: «{1}» junto al original.",
    "{0} entpackt: „{1}“ im Ordner „{2}“.": "{0} extraídos: «{1}» en la carpeta «{2}».",
    "Download abgebrochen.": "Descarga cancelada.",
    "{0} heruntergeladen.": "{0} descargados.",
    "7z · kleinste Dateien": "7z · archivos más pequeños",
    "ZIP · überall lesbar": "ZIP · legible en todas partes",
    "TAR · ohne Kompression": "TAR · sin compresión",
    "Schnell": "Rápida",
    "Normal": "Normal",
    "Maximal": "Máxima",
    "„{0}“ packen": "Comprimir «{0}»",
    "{0} packen": "Comprimir {0}",
    "Name": "Nombre",
    "Format": "Formato",
    "Kompression": "Compresión",
    "Passwort (optional)": "Contraseña (opcional)",
    "Mit Passwort auch Dateinamen verschlüsseln (nur 7z)": "Con contraseña, cifrar también los nombres (solo 7z)",
    "Packen": "Comprimir",
    "Packe {0} …": "Comprimiendo {0} …",
    "„{0}“ neben dem Original gespeichert": "«{0}» guardado junto al original",
    "„{0}“ im Ordner „{1}“ gespeichert": "«{0}» guardado en la carpeta «{1}»",
    "Kein Archiv geöffnet": "Ningún archivo abierto",
    "Archiv hierher ziehen oder oben öffnen.": "Arrastra un archivo aquí o ábrelo arriba.",
    "Im Datei-Explorer geht es auch per Rechtsklick.": "En el explorador también funciona el clic derecho.",
    "Alle auswählen": "Seleccionar todo",
    "{0} auswählen": "Seleccionar {0}",
    "Größe": "Tamaño",
    "Geändert": "Modificado",
    "Bereit.": "Listo.",
    "Neues Archiv": "Nuevo archivo",
    "Dateien im Archiv": "Archivos en el paquete",
    "Noch keine Dateien hinzugefügt.": "Aún no se han añadido archivos.",
    "Vom Desktop hinzufügen": "Añadir desde el escritorio",
    "Vom PC hinzufügen": "Añadir desde el PC",
    "Entfernen": "Quitar",
    "Erstellen": "Crear",
  },
};

export async function start(screen, parts, host) {
  if (!parts.sevenzip || !parts['sevenzip-wasm']) throw Error('Bestandteile fehlen. Bitte neu installieren.');
  const wasm = await (await fetch(parts['sevenzip-wasm'])).arrayBuffer();
  let archive = null; // { name, inner, bytes, id, entries, password, dir }
  let running = false;

  const status = el('output'), stop = el('button', { textContent: 'Abbrechen', hidden: true });
  const list = el('div', { className: 'list', tabIndex: 0 }), where = el('span'), up = el('button', { textContent: '↑', title: 'Eine Ebene höher' });
  const button = (label, action, cls = '') => el('button', { textContent: label, className: cls, onclick: () => guard(action) });
  const pickArchive = el('input', { type: 'file', hidden: true }), pickFiles = el('input', { type: 'file', multiple: true, hidden: true });
  const all = button('Alles entpacken', () => extract(archive), 'main');
  const some = button('Auswahl entpacken', () => extract(archive, selected()));
  const save = button('Auswahl herunterladen', download);
  const root = el('div', { className: 'z' },
    el('style', { textContent: STYLE }),
    el('header', {},
      ...(host.files ? [button('Archiv öffnen', async () => { const f = await host.files.pick(); if (f) await open(f); })] : []),
      button('Vom PC öffnen', () => pickArchive.click()),
      button('Neues Archiv …', () => add([])), all, some, ...(host.download ? [save] : [])),
    el('div', { className: 'path' }, up, where), list,
    el('footer', {}, status, stop), pickArchive, pickFiles);
  screen.replaceChildren(root);
  host.translate?.(TRANSLATIONS);

  const say = (text, bad = false) => { status.textContent = text; status.className = bad ? 'bad' : ''; };
  async function guard(action) {
    try { await action(); } catch (e) { say(e?.message || String(e), e?.message !== 'Abgebrochen.'); }
  }
  // verb: 7-Zip command; names come after "--" so they are never read as options.
  function run(verb, options, names, files, collect = false) {
    if (running) throw Error('7-Zip arbeitet noch. Bitte warten oder abbrechen.');
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob(['(' + commandWorker + ')()'], { type: 'text/javascript' }));
      const worker = new Worker(url);
      const done = (settle) => { worker.terminate(); URL.revokeObjectURL(url); running = false; stop.hidden = true; sync(); settle(); };
      running = true;
      stop.hidden = false;
      sync();
      stop.onclick = () => done(() => reject(Error('Abgebrochen.')));
      worker.onerror = (e) => done(() => reject(Error(e.message || '7-Zip konnte nicht starten.')));
      worker.onmessage = ({ data }) => done(() => {
        if (data.failed) return reject(Error(/memory|allocation/i.test(data.failed) ? 'Zu wenig Arbeitsspeicher für dieses Archiv.' : data.failed));
        const text = data.err + '\n' + data.out;
        // 1 is a warning, everything above means the command did not succeed.
        if (data.code > 1) {
          if (/Wrong password/i.test(text)) return reject(new WrongPassword('Falsches Passwort.'));
          const line = text.split('\n').map((l) => l.trim()).find((l) => /error|cannot|can not|unsupported/i.test(l) && !/^errors?:/i.test(l));
          return reject(Error(/as archive/i.test(text) ? 'Das ist kein Archiv, das 7-Zip lesen kann.' : '7-Zip meldet: ' + (line || 'Fehler ' + data.code).slice(0, 200)));
        }
        resolve(data);
      });
      worker.postMessage({ lib: parts.sevenzip, wasm, args: [verb, '-y', '-bd', '-bsp0', ...options, '--', ...names], files, collect });
    });
  }

  function ask(title, fields, action) {
    return new Promise((resolve) => {
      const dialog = el('dialog');
      const rows = fields.map(([label, field]) => (field.type === 'checkbox' ? el('label', { className: 'check' }, field, label) : el('label', {}, label, field)));
      const close = (ok) => { dialog.close(); dialog.remove(); resolve(ok); };
      dialog.append(el('h2', { textContent: title }), ...rows,
        el('div', { className: 'row' }, el('button', { textContent: 'Abbrechen', onclick: () => close(false) }),
          el('button', { textContent: action, className: 'main', onclick: () => close(true) })));
      dialog.oncancel = (e) => { e.preventDefault(); close(false); };
      dialog.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); close(true); } };
      root.append(dialog);
      dialog.showModal();
      fields[0][1].focus();
    });
  }
  // Repeats a step and asks for the password as long as 7-Zip rejects it.
  async function withPassword(target, step) {
    for (;;) {
      try { return await step(target.password); } catch (e) {
        if (!(e instanceof WrongPassword)) throw e;
        const input = el('input', { type: 'password', autocomplete: 'off' });
        const label = target.password ? 'Das Passwort passt nicht. Noch einmal:' : 'Dieses Archiv ist verschlüsselt. Passwort:';
        if (!await ask(target.name, [[label, input]], 'Weiter')) throw Error('Abgebrochen.');
        target.password = input.value;
      }
    }
  }
  const asInput = (target) => [{ path: target.inner, bytes: target.bytes }];

  async function open(file) {
    const target = { name: file.name, bytes: file.bytes, id: file.id ?? null, dir: '', password: file.password || '', inner: cleanPath(file.name) || 'archiv' };
    say('Lese ' + target.name + ' …');
    // .tar.gz and friends are two archives in one; show the inner one.
    if (PACKED_TAR.test(file.name)) {
      const { files } = await run('x', ['-p', '-o/out'], [target.inner], asInput(target), true);
      if (files.length === 1) Object.assign(target, { bytes: files[0].bytes, inner: 'archiv.tar' });
    }
    const { out } = await withPassword(target, (pw) => run('l', ['-slt', '-ba', '-p' + pw], [target.inner], asInput(target)));
    target.entries = out.split(/\n\s*\n/).map((block) => {
      const get = (key) => new RegExp('^' + key + ' = (.*)$', 'm').exec(block)?.[1]?.trim() ?? '';
      // A lone .gz may not know the name of its content.
      const path = get('Path').replace(/\\/g, '/').replace(/^(?:\.?\/)+/, ''), unnamed = !path && /^Size = /m.test(block);
      return { path: unnamed ? stem(target.name) : path, unnamed, folder: get('Folder') === '+' || /^D/.test(get('Attributes')),
        size: Number(get('Size')) || 0, date: get('Modified').slice(0, 16), locked: get('Encrypted') === '+' };
    }).filter((e) => e.path && e.path !== '.');
    archive = target;
    render();
    const files = target.entries.filter((e) => !e.folder);
    say(count(files.length) + ' · ' + size(files.reduce((n, e) => n + e.size, 0)) + ' entpackt');
  }

  // -spd: names are taken literally, "*" in a file name is no wildcard.
  const unpack = async (target, names = []) => (await withPassword(target, (pw) =>
    run('x', ['-p' + pw, '-o/out', '-spd'], [target.inner, ...names], asInput(target), true))).files;

  // Next to the archive if it came from the explorer, otherwise into the own folder.
  async function destination(id) {
    if (id) { try { return { out: await host.newFiles(id), text: 'neben dem Original' }; } catch { /* no folder behind this file */ } }
    if (!host.files) throw Error('Kein Ordner zum Speichern freigegeben.');
    return { out: await host.newFiles(null), text: 'im Ordner „' + host.files.folder + '“' };
  }
  async function extract(target, names) {
    say('Entpacke ' + target.name + ' …');
    const files = await unpack(target, names);
    if (!files.length) throw Error('Nichts zu entpacken.');
    const paths = files.map((f) => cleanPath(f.path));
    // Several items at the top level go into one folder named after the archive.
    const prefix = new Set(paths.map((p) => p.split('/')[0])).size > 1 ? cleanPath(stem(target.name)) + '/' : '';
    const { out, text } = await destination(target.id);
    let first = '';
    for (let i = 0; i < files.length; i++) {
      if (i % 20 === 0) say('Schreibe ' + (i + 1) + ' von ' + files.length + ' …');
      const written = await out.write(prefix + paths[i], files[i].bytes);
      first ||= String(written).split('/')[0];
    }
    say(count(files.length) + ' entpackt: „' + first + '“ ' + text + '.');
  }
  const selected = () => [...list.querySelectorAll('tbody input:checked')].map((c) => c.value);
  async function download() {
    const files = await unpack(archive, selected());
    for (const f of files) if (!await host.download(cleanPath(f.path).split('/').pop(), f.bytes)) return say('Download abgebrochen.');
    say(count(files.length) + ' heruntergeladen.');
  }

  async function add(initialFiles = []) {
    const staged = initialFiles.map((f) => ({ name: f.name, path: f.path || f.name, bytes: f.bytes, id: f.id ?? null }));
    let nameEdited = false;
    const defaultName = () => {
      if (!staged.length) return 'Archiv';
      const tops = [...new Set(staged.map((f) => f.path.split('/')[0]))];
      return tops.length > 1 ? 'Archiv' : staged[0].path.includes('/') ? tops[0] : stem(tops[0]);
    };
    const select = (options, value) => el('select', {}, ...options.map(([v, t]) => new Option(t, v, false, v === value)));
    const name = el('input', { value: defaultName(), oninput: () => { nameEdited = true; } });
    const format = select([['7z', '7z · kleinste Dateien'], ['zip', 'ZIP · überall lesbar'], ['tar', 'TAR · ohne Kompression']], '7z');
    const level = select([['1', 'Schnell'], ['5', 'Normal'], ['9', 'Maximal']], '5');
    const password = el('input', { type: 'password', autocomplete: 'new-password' });
    const hide = el('input', { type: 'checkbox', checked: true });
    format.onchange = () => { level.disabled = password.disabled = format.value === 'tar'; hide.disabled = format.value !== '7z'; };

    const title = !initialFiles.length
      ? 'Neues Archiv'
      : initialFiles.length === 1 ? '„' + initialFiles[0].name + '“ packen' : count(initialFiles.length) + ' packen';
    const okLabel = initialFiles.length ? 'Packen' : 'Erstellen';
    const stagedBox = el('div', { className: 'staged' });
    const okBtn = el('button', { type: 'button', textContent: okLabel, className: 'main' });

    const renderStaged = () => {
      okBtn.disabled = staged.length === 0;
      if (!staged.length) {
        stagedBox.replaceChildren(el('div', { className: 'staged-empty', textContent: 'Noch keine Dateien hinzugefügt.' }));
        return;
      }
      stagedBox.replaceChildren(...staged.map((f, idx) => {
        const rm = el('button', {
          type: 'button', className: 'staged-rm', textContent: '×', title: 'Entfernen',
          onclick: () => { staged.splice(idx, 1); if (!nameEdited) name.value = defaultName(); renderStaged(); },
        });
        rm.setAttribute('aria-label', 'Entfernen');
        return el('div', { className: 'staged-row' },
          el('span', { className: 'staged-name', translate: 'no', textContent: f.path }),
          el('span', { className: 'staged-size', translate: 'no', textContent: size(f.bytes.length) }),
          rm);
      }));
    };
    const pushFiles = (incoming) => {
      const seen = new Set(staged.map((f) => f.path));
      for (const f of incoming) {
        if (!f || seen.has(f.path || f.name)) continue;
        seen.add(f.path || f.name);
        staged.push({ name: f.name, path: f.path || f.name, bytes: f.bytes, id: f.id ?? null });
      }
      if (!nameEdited) name.value = defaultName();
      renderStaged();
    };

    const pickRow = el('div', { className: 'pick-row' },
      ...(host.files ? [el('button', {
        type: 'button', textContent: 'Vom Desktop hinzufügen',
        onclick: () => guard(async () => { const f = await host.files.pick(); if (f) pushFiles([{ name: f.name, path: f.name, bytes: new Uint8Array(f.bytes), id: f.id ?? null }]); }),
      })] : []),
      el('button', { type: 'button', textContent: 'Vom PC hinzufügen', onclick: () => pickFiles.click() }));

    renderStaged();
    const ok = await new Promise((resolve) => {
      const dialog = el('dialog');
      const close = (result) => {
        pickFiles.onchange = null;
        dialog.close();
        dialog.remove();
        resolve(result);
      };
      pickFiles.onchange = () => guard(async () => {
        const picked = await Promise.all([...pickFiles.files].map(read));
        pickFiles.value = '';
        pushFiles(picked);
      });
      okBtn.onclick = () => { if (staged.length) close(true); };
      dialog.append(
        el('h2', { textContent: title }),
        el('label', {}, 'Dateien im Archiv', stagedBox),
        pickRow,
        el('label', {}, 'Name', name),
        el('label', {}, 'Format', format),
        el('label', {}, 'Kompression', level),
        el('label', {}, 'Passwort (optional)', password),
        el('label', { className: 'check' }, hide, 'Mit Passwort auch Dateinamen verschlüsseln (nur 7z)'),
        el('div', { className: 'row' },
          el('button', { type: 'button', textContent: 'Abbrechen', onclick: () => close(false) }),
          okBtn));
      dialog.oncancel = (e) => { e.preventDefault(); close(false); };
      dialog.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('input') && staged.length) { e.preventDefault(); close(true); } };
      dialog.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); };
      dialog.ondrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dropped = [...(e.dataTransfer?.files || [])];
        if (dropped.length) guard(async () => pushFiles(await Promise.all(dropped.map(read))));
      };
      root.append(dialog);
      dialog.showModal();
      name.focus();
    });
    if (!ok || !staged.length) return say('Abgebrochen.');

    const tops = [...new Set(staged.map((f) => f.path.split('/')[0]))];
    const kind = format.value, options = ['-t' + kind];
    if (kind !== 'tar') options.push('-mx=' + level.value);
    if (kind !== 'tar' && password.value) options.push('-p' + password.value, ...(kind === 'zip' ? ['-mem=AES256'] : hide.checked ? ['-mhe=on'] : []));
    say('Packe ' + count(staged.length) + ' …');
    const total = staged.reduce((n, f) => n + f.bytes.length, 0);
    const { files: [made] } = await run('a', options, ['/out/archiv.' + kind, ...tops], staged.map((f) => ({ path: f.path, bytes: f.bytes })), true);
    const base = cleanPath(name.value.replace(/[\\/]/g, '_')).replace(/\.(?:7z|zip|tar)$/i, '') || 'Archiv';
    const { out, text } = await destination(staged[0].id);
    const written = String(await out.write(base + '.' + kind, made.bytes));
    await open({ name: written, bytes: made.bytes, id: staged[0].id, password: kind === 'tar' ? '' : password.value });
    say('„' + written + '“ ' + text + ' gespeichert · ' + size(total) + ' → ' + size(made.bytes.length));
  }

  function sync() {
    for (const b of root.querySelectorAll('header button')) b.disabled = running;
    all.disabled = running || !archive;
    some.disabled = save.disabled = running || !selected().length;
    up.disabled = !archive?.dir;
  }
  function render() {
    if (!archive) {
      where.translate = true;
      where.textContent = 'Kein Archiv geöffnet';
      list.replaceChildren(el('div', { className: 'empty' }, 'Archiv hierher ziehen oder oben öffnen.', el('span', { textContent: 'Im Datei-Explorer geht es auch per Rechtsklick.' })));
      return sync();
    }
    const base = archive.dir ? archive.dir + '/' : '', rows = new Map();
    for (const e of archive.entries) {
      if (!e.path.startsWith(base)) continue;
      const [name, ...rest] = e.path.slice(base.length).split('/');
      if (!name) continue;
      const row = rows.get(name) || { name, path: base + name, folder: false, size: 0, date: '' };
      if (rest.length || e.folder) row.folder = true;
      if (!rest.length) Object.assign(row, { date: e.date, locked: e.locked, unnamed: e.unnamed });
      row.size += e.size;
      rows.set(name, row);
    }
    where.translate = false;
    where.textContent = [archive.name, ...archive.dir.split('/').filter(Boolean)].join(' › ');
    const sorted = [...rows.values()].sort((a, b) => b.folder - a.folder || a.name.localeCompare(b.name, host.language || 'de', { numeric: true }));
    const everything = el('input', { type: 'checkbox', ariaLabel: 'Alle auswählen', onchange: () => {
      for (const c of list.querySelectorAll('tbody input:not(:disabled)')) c.checked = everything.checked;
      sync();
    } });
    list.replaceChildren(el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, everything), el('th', { textContent: 'Name' }), el('th', { className: 'num', textContent: 'Größe' }), el('th', { textContent: 'Geändert' }))),
      el('tbody', {}, ...sorted.map((row) => {
        const enter = () => { archive.dir = row.path; render(); };
        const check = el('input', { type: 'checkbox', value: row.path, ariaLabel: row.name + ' auswählen', disabled: !!row.unnamed, onchange: sync });
        const label = (row.folder ? '📁 ' : '📄 ') + row.name + (row.locked ? ' 🔒' : '');
        return el('tr', { ondblclick: row.folder ? enter : null }, el('td', {}, check),
          el('td', { title: row.name, translate: false }, row.folder ? el('button', { textContent: label, onclick: enter }) : label),
          el('td', { className: 'num', textContent: size(row.size) }), el('td', { textContent: row.date }));
      }))));
    sync();
  }

  up.onclick = () => { archive.dir = archive.dir.split('/').slice(0, -1).join('/'); render(); };
  const read = async (f) => ({ name: f.name, path: f.name, bytes: new Uint8Array(await f.arrayBuffer()), id: null });
  pickArchive.onchange = () => guard(async () => { const f = pickArchive.files[0]; if (f) await open(await read(f)); pickArchive.value = ''; });
  root.ondragover = (e) => { e.preventDefault(); root.classList.add('over'); };
  root.ondragleave = () => root.classList.remove('over');
  root.ondrop = (e) => {
    e.preventDefault();
    root.classList.remove('over');
    const f = e.dataTransfer.files[0];
    if (f) guard(async () => open(await read(f)));
  };
  render();
  say('Bereit.');
  return {
    open: (file) => guard(() => open(file)),
    extractHere: (files) => guard(async () => { await open(files[0]); await extract(archive); }),
    add: (files) => guard(() => add(files)),
  };
}
