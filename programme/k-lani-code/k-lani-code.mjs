// K-LANI Code: a TypeScript and AssemblyScript editor for K-LANI Desktop.
// Installed through an installation guide. It runs in the desktop's sandbox
// without network access. Monaco, the TypeScript worker and the AssemblyScript
// compiler arrive as "parts" (local blob URLs) loaded from npm at install time.
// Desktop functions are only available through "host", limited to what the
// user granted when installing.

const STYLE = ".klc { color-scheme: dark; font: 13px system-ui, system-ui, sans-serif; --line: #313640; --mint: #78ebc8; color: #e3e7ed; background: #181b22; } * { box-sizing: border-box; } .klc { position: fixed; inset: 0; display: flex; flex-direction: column; overflow: hidden; } header, footer, .console-title, nav { display: flex; align-items: center; } header { padding: 8px 12px; gap: 4px; flex-wrap: wrap; border-bottom: 1px solid var(--line); background: #20242e; } .grow { flex: 1; } header svg { fill: none; stroke: currentColor; stroke-width: 1.6; width: 18px; vertical-align: middle; } header button, aside button, nav button, dialog button, .console-title button { color: inherit; background: none; border: 0; border-radius: 6px; cursor: pointer; padding: 7px 10px; font: 500 12px system-ui, sans-serif; } header button:hover, aside button:hover, nav button:hover, .console-title button:hover, dialog button:hover { background: #ffffff12; } button:disabled { opacity: 0.55; cursor: default; } #run, #create { background: var(--mint); color: #08251f; font-weight: 650; } #run.stop { background: #ff9698; color: #350e18; } #assist { color: var(--mint); } #build { background: #353c4a; margin-inline: 4px; } main { flex: 1; min-height: 0; display: grid; grid-template-columns: 198px minmax(0, 1fr); } main.collapsed { grid-template-columns: minmax(0, 1fr); } main.collapsed aside { display: none; } aside { padding: 4px 9px 14px; display: flex; flex-direction: column; border-right: 1px solid var(--line); overflow: auto; background: #181b22; } aside button { text-align: left; width: 100%; display: flex; gap: 9px; align-items: center; overflow: hidden; white-space: nowrap; flex: none; } aside button.active { background: #2c3545; } aside p, aside a { margin: 4px 9px 9px; font-size: 11px; color: #95a5b8; overflow-wrap: anywhere; } h2 { font-size: 10px; font-weight: 650; text-transform: uppercase; letter-spacing: 0.1em; color: #a6b0c2; margin: 16px 9px 8px; } b { font-size: 10px; background: #307ac3; color: #fff; padding: 3px; border-radius: 4px; min-width: 20px; text-align: center; } b.wasm { background: #7750e6; } section { min-height: 0; display: grid; grid-template-rows: 38px minmax(0, 1fr) clamp(120px, 24vh, 195px); background: #1e1e1e; } nav { background: #171a21; overflow: auto; scrollbar-width: thin; } .tab { height: 100%; display: flex; align-items: center; background: #20242b; border-right: 1px solid #13151b; border-top: 2px solid transparent; } .tab.active { background: #1e1e1e; border-top-color: var(--mint); } .tab button { display: flex; align-items: center; gap: 8px; white-space: nowrap; } .tab button.close { font-size: 16px; padding: 3px 7px; margin-right: 6px; } #editor { min-width: 0; min-height: 0; } .console { display: flex; flex-direction: column; border-top: 1px solid #424750; overflow: hidden; background: #171b22; } .console-title { gap: 16px; padding: 4px 14px; border-bottom: 1px solid var(--line); } .console-title h2 { color: #d5dde6; margin: 0; } #progress { flex: 1; font-size: 11px; color: var(--mint); } #progress.error { color: #ffa5a1; } #log { margin: 0; padding: 12px 16px; flex: 1; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font: 13px/1.6 monospace; } footer { padding: 5px 13px; background: #103e43; color: #c2f6ec; gap: 17px; font-size: 11px; min-height: 25px; } footer span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } dialog { background: #242934; color: #eef6ff; border: 1px solid #49516a; border-radius: 14px; width: min(355px, 95vw); padding: 22px; } dialog::backdrop { background: #0007; } dialog h3 { margin: 0 0 14px; } dialog input, dialog select { width: 100%; font: inherit; margin-bottom: 10px; padding: 10px; background: #171b22; border-radius: 7px; border: 1px solid #465267; } dialog form div { text-align: right; } #feedback { font-size: 12px; color: #ffaea3; } @media (max-width: 680px) { main { grid-template-columns: 135px minmax(0, 1fr); } header { gap: 2px; padding: 5px; } header button { padding: 6px 7px; font-size: 11px; } .console-title { gap: 6px; } aside { padding-inline: 3px; } } #generate{margin-top:9px;background:#1a3b3b;color:var(--mint);border:1px solid #285655;padding:10px 8px;white-space:normal} #generate:hover{background:#21504b} #save-program{background:#353c4a} .grid-tag{background:#147945} ";

const MARKUP = `
<header>
  <button id="explore" title="Dateileiste ein- oder ausblenden" aria-label="Dateileiste">
    <svg viewBox="0 0 20 20"><rect x="2" y="3" width="16" height="14" rx="2" /><path d="M7 3v14" /></svg>
  </button>
  <button id="new">+ Neu</button><button id="open">Öffnen</button><button id="save" title="Strg + S">Speichern</button>
  <div class="grow"></div>
  <button id="save-program" title="Als eigenes Programm in Meine Programme speichern">Als Programm</button>
  <button id="assist">✧ K-LANI Link</button>
  <button id="build" title="Kompilieren und herunterladen">↓ <span id="format">.js</span></button>
  <button id="run" title="F5">▶ Starten</button>
</header>
<main>
  <aside>
    <button id="generate">✧ KI-Programm erstellen</button>
    <h2>Arbeitsbereich</h2>
    <p id="place"></p>
    <div id="files" translate="no"></div>
    <h2>WebMCP-Beispiele</h2>
    <button id="word-sample"><b>W</b> Brief erstellen</button>
    <button id="grid-sample"><b class="grid-tag">G</b> Budget erstellen</button>
    <h2>Beispiele</h2>
    <button id="sample-ts"><b>TS</b> TypeScript</button>
    <button id="sample-as"><b class="wasm">W</b> WebAssembly</button>
    <div class="grow"></div>
    <p id="versions"></p>
  </aside>
  <section>
    <nav id="tabs" translate="no"></nav>
    <div id="editor" translate="no"></div>
    <div class="console">
      <div class="console-title">
        <h2>Ausgabe</h2>
        <span id="progress" role="status">Lade Editor …</span><button id="clear">Leeren</button>
      </div>
      <pre id="log" tabindex="0" translate="no"></pre>
    </div>
  </section>
</main>
<footer><span id="status">K-LANI Code</span><span class="grow"></span><span id="cursor"></span><span id="lang">TypeScript</span></footer>
<dialog id="new-dialog">
  <form method="dialog">
    <h3>Neue Datei</h3>
    <select id="type" aria-label="Sprache">
      <option value=".ts">TypeScript → JavaScript</option>
      <option value=".as.ts">AssemblyScript → WebAssembly</option>
    </select>
    <input id="filename" placeholder="Dateiname" aria-label="Dateiname" maxlength="96" value="programm" autofocus />
    <p id="feedback"></p>
    <div><button value="cancel">Abbrechen</button><button id="create" value="create">Anlegen</button></div>
  </form>
</dialog>`;

const DESKTOP_TYPES = `
declare const desktop: {
  /** Installierte App öffnen, z. B. sys-calc */
  open(appId: string): void;
  word: {
    /** Neues WordCraft-Dokument anlegen und Text schreiben */
    create(text: string): void;
    /** Text an der aktuellen Position einfügen */
    insert(text: string): void;
  };
  grid: {
    /** Neue Tabelle aus Zeilen ohne Formeln erzeugen */
    create(rows: (string | number)[][]): void;
  };
};
/** @deprecated Früherer Name, bitte desktop verwenden. */
declare const craft: typeof desktop;
`;

const sampleTs = `// Mit F5 ausführen. Die Ausgabe erscheint unten.
type Produkt = { name: string; preis: number };

const produkte: Produkt[] = [
  { name: "Kaffee", preis: 3.5 },
  { name: "Kuchen", preis: 4.2 },
];

const summe = produkte.reduce((wert, p) => wert + p.preis, 0);
console.log("Summe:", summe.toFixed(2), "EUR");
`;
const sampleAs = `// AssemblyScript kompiliert direkt zu WebAssembly.
export function quadrat(x: i32): i32 {
  return x * x;
}

// Der Test ruft main() ohne Argumente auf.
export function main(): i32 {
  return quadrat(7);
}
`;
const letter = String.raw`// F5 zeigt die Vorschau. Erst nach Freigabe schreibt WordCraft.
export function main(): void {
  const heute = new Date().toLocaleDateString("de-DE");
  const text = [
    "Wochenbericht · " + heute,
    "",
    "Ergebnisse",
    "• ",
    "",
    "Nächste Schritte",
    "• ",
  ];
  desktop.word.create(text.join("\n"));
}
`;
const budget = `// Zahlen im Code berechnen und in GridCraft eintragen.
export function main(): void {
  const posten: [string, number][] = [
    ["Hardware", 850],
    ["Software", 120],
    ["Büro", 240],
  ];
  const summe = posten.reduce((s, p) => s + p[1], 0);
  desktop.grid.create([
    ["Bereich", "Kosten in EUR"],
    ...posten,
    ["Summe", summe],
  ]);
}
`;

// Runs compiled user code in a separate worker: no access to the editor, the
// host functions or the page. Actions are only queued and returned at the end.
function runtime() {
  const send = postMessage.bind(self);
  const actions = [];
  const queue = (type) => (value) => {
    if (actions.length >= 12) throw Error('Maximal 12 Aktionen erlaubt.');
    actions.push({ type, value });
  };
  self.desktop = Object.freeze({
    open: queue('open'),
    word: Object.freeze({ create: queue('word.create'), insert: queue('word.insert') }),
    grid: Object.freeze({ create: queue('grid.create') }),
  });
  // Programs saved before the rename still call the old global name.
  self.craft = self.desktop;
  const describe = (value) => {
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value) ?? String(value);
    } catch {
      return String(value);
    }
  };
  for (const name of ['log', 'info', 'warn', 'error', 'debug']) {
    console[name] = (...items) => send({ line: items.map(describe).join(' ').slice(0, 8000) });
  }
  self.onmessage = async ({ data }) => {
    try {
      if (data.binary) {
        const module = await WebAssembly.compile(data.binary);
        const exports = WebAssembly.Module.exports(module);
        console.log('Exporte · ' + exports.map((e) => e.name).join(', '));
        if (exports.some((e) => e.kind === 'function' && e.name === 'main')) {
          const instance = await WebAssembly.instantiate(module, {
            env: {
              abort() {
                throw Error('WASM-Abbruch');
              },
            },
          });
          console.log('main() →', instance.exports.main());
        }
      } else {
        const source = URL.createObjectURL(new Blob([data.js], { type: 'text/javascript' }));
        const mod = await import(source);
        if (typeof mod.main === 'function') {
          const result = await mod.main();
          if (result !== undefined) console.log('main() →', result);
        }
      }
      send({ done: true, actions });
    } catch (error) {
      send({ error: String(error) });
    }
  };
}

const TRANSLATIONS = {
  en: {
    "Dateileiste ein- oder ausblenden": "Show or hide the file bar",
    "Dateileiste": "File bar",
    "+ Neu": "+ New",
    "Öffnen": "Open",
    "Strg + S": "Ctrl + S",
    "Speichern": "Save",
    "Als eigenes Programm in Meine Programme speichern": "Save as your own program in My programs",
    "Als Programm": "As program",
    "Kompilieren und herunterladen": "Compile and download",
    "▶ Starten": "▶ Run",
    "■ Stopp": "■ Stop",
    "✧ KI-Programm erstellen": "✧ Create AI program",
    "Arbeitsbereich": "Workspace",
    "WebMCP-Beispiele": "WebMCP examples",
    "Brief erstellen": "Create a letter",
    "Budget erstellen": "Create a budget",
    "Beispiele": "Examples",
    "Ausgabe": "Output",
    "Lade Editor …": "Loading editor …",
    "Leeren": "Clear",
    "Neue Datei": "New file",
    "Sprache": "Language",
    "Dateiname": "File name",
    "Abbrechen": "Cancel",
    "Anlegen": "Create",
    "Maximal 12 Aktionen erlaubt.": "At most 12 actions are allowed.",
    "Exporte · {0}": "Exports · {0}",
    "Fehler": "Error",
    "{0} wurde bei der Installation nicht freigegeben.": "{0}: not allowed at installation.",
    "Der Ordnerzugriff": "Folder access",
    "Der Dateizugriff": "File access",
    "Das Befüllen von Apps": "Filling in apps",
    "Der Assistent": "The assistant",
    "Das Speichern als Programm": "Saving as a program",
    "Herunterladen": "Download",
    "Datei schließen?": "Close file?",
    "{0} enthält ungespeicherte Änderungen. Verwerfen?": "{0} has unsaved changes. Discard them?",
    "{0} schließen": "Close {0}",
    "Geöffnete Datei · {0}": "Opened file · {0}",
    "Bitte eine Datei mit der Endung .ts oder .as.ts wählen.": "Please choose a file ending in .ts or .as.ts.",
    "Die Datei ist in einem anderen Tab geöffnet. Schließe ihn vor dem Speichern.": "The file is open in another tab. Close it before saving.",
    "Gespeichert · {0}": "Saved · {0}",
    "Zeitlimit beim Kompilieren erreicht.": "Time limit reached while compiling.",
    "AssemblyScript konnte nicht geladen werden.": "AssemblyScript could not be loaded.",
    "Gestoppt.": "Stopped.",
    "Gestoppt": "Stopped",
    "Keine JavaScript-Ausgabe. Prüfe die Datei.": "No JavaScript output. Check the file.",
    "Zeitlimit von 5 Sekunden erreicht.": "Time limit of 5 seconds reached.",
    "Ausgabelimit erreicht.": "Output limit reached.",
    "Fehler in der Ausführung.": "Error while running.",
    "Kompiliere {0} …": "Compiling {0} …",
    "Datei geändert. Bitte erneut starten.": "File changed. Please run again.",
    "Datei geändert. Bitte neu starten.": "File changed. Please run again.",
    "Datei geändert. Bitte erneut anfragen.": "File changed. Please ask again.",
    "Datei geändert. Bitte erneut speichern.": "File changed. Please save again.",
    "Download gestartet": "Download started",
    "Download abgebrochen": "Download cancelled",
    "Läuft …": "Running …",
    "Aktionen prüfen …": "Checking actions …",
    "Erfolgreich ausgeführt": "Finished successfully",
    "Vorschlag übernommen · Strg + Z zum Rückgängigmachen": "Suggestion applied · Ctrl + Z to undo",
    "Prüfen · F5 zum Starten · „Als Programm“ zum Speichern": "Review · F5 to run · “As program” to save",
    "Für ein Desktop-Programm bitte TypeScript verwenden.": "Please use TypeScript for a desktop program.",
    "Prüfe Programm …": "Checking program …",
    "Speichern abgebrochen": "Saving cancelled",
    "Speichern abgebrochen.": "Saving cancelled.",
    "Gespeichert unter Meine Programme → {0}": "Saved under My programs → {0}",
    "Ordner „{0}“": "Folder “{0}”",
    "Ohne Ordnerzugriff": "No folder access",
    "Monaco, TypeScript und AssemblyScript von npm": "Monaco, TypeScript and AssemblyScript from npm",
    "Ungültiger oder bereits vergebener Name.": "Invalid name or name already in use.",
    "Zeile {0}, Spalte {1}": "Line {0}, column {1}",
    "Bereit": "Ready",
    "F5 startet die aktuelle Datei. Strg + S speichert den Quelltext.": "F5 runs the current file. Ctrl + S saves the source code.",
    "Für WebAssembly links das Beispiel „WebAssembly“ wählen.": "For WebAssembly choose the example “WebAssembly” on the left.",
    "Bitte eine .ts-Datei öffnen.": "Please open a .ts file.",
    "Ein Programm läuft bereits.": "A program is already running.",
    "Diese Datei hat ungespeicherte Änderungen. Bitte zuerst speichern.": "This file has unsaved changes. Please save it first.",
  },
  fr: {
    "Dateileiste ein- oder ausblenden": "Afficher ou masquer la barre de fichiers",
    "Dateileiste": "Barre de fichiers",
    "+ Neu": "+ Nouveau",
    "Öffnen": "Ouvrir",
    "Strg + S": "Ctrl + S",
    "Speichern": "Enregistrer",
    "Als eigenes Programm in Meine Programme speichern": "Enregistrer comme programme dans Mes programmes",
    "Als Programm": "Comme programme",
    "Kompilieren und herunterladen": "Compiler et télécharger",
    "▶ Starten": "▶ Exécuter",
    "■ Stopp": "■ Arrêter",
    "✧ KI-Programm erstellen": "✧ Créer un programme avec l’IA",
    "Arbeitsbereich": "Espace de travail",
    "WebMCP-Beispiele": "Exemples WebMCP",
    "Brief erstellen": "Créer une lettre",
    "Budget erstellen": "Créer un budget",
    "Beispiele": "Exemples",
    "Ausgabe": "Sortie",
    "Lade Editor …": "Chargement de l’éditeur …",
    "Leeren": "Vider",
    "Neue Datei": "Nouveau fichier",
    "Sprache": "Langage",
    "Dateiname": "Nom du fichier",
    "Abbrechen": "Annuler",
    "Anlegen": "Créer",
    "Maximal 12 Aktionen erlaubt.": "12 actions au maximum.",
    "Exporte · {0}": "Exports · {0}",
    "Fehler": "Erreur",
    "{0} wurde bei der Installation nicht freigegeben.": "{0} : non autorisé à l’installation.",
    "Der Ordnerzugriff": "Accès au dossier",
    "Der Dateizugriff": "Accès aux fichiers",
    "Das Befüllen von Apps": "Remplissage des applications",
    "Der Assistent": "L’assistant",
    "Das Speichern als Programm": "Enregistrement comme programme",
    "Herunterladen": "Téléchargement",
    "Datei schließen?": "Fermer le fichier ?",
    "{0} enthält ungespeicherte Änderungen. Verwerfen?": "{0} contient des modifications non enregistrées. Les abandonner ?",
    "{0} schließen": "Fermer {0}",
    "Geöffnete Datei · {0}": "Fichier ouvert · {0}",
    "Bitte eine Datei mit der Endung .ts oder .as.ts wählen.": "Choisissez un fichier .ts ou .as.ts.",
    "Die Datei ist in einem anderen Tab geöffnet. Schließe ihn vor dem Speichern.": "Le fichier est ouvert dans un autre onglet. Fermez-le avant d’enregistrer.",
    "Gespeichert · {0}": "Enregistré · {0}",
    "Zeitlimit beim Kompilieren erreicht.": "Délai de compilation dépassé.",
    "AssemblyScript konnte nicht geladen werden.": "AssemblyScript n’a pas pu être chargé.",
    "Gestoppt.": "Arrêté.",
    "Gestoppt": "Arrêté",
    "Keine JavaScript-Ausgabe. Prüfe die Datei.": "Aucune sortie JavaScript. Vérifiez le fichier.",
    "Zeitlimit von 5 Sekunden erreicht.": "Limite de 5 secondes atteinte.",
    "Ausgabelimit erreicht.": "Limite de sortie atteinte.",
    "Fehler in der Ausführung.": "Erreur d’exécution.",
    "Kompiliere {0} …": "Compilation de {0} …",
    "Datei geändert. Bitte erneut starten.": "Fichier modifié. Relancez.",
    "Datei geändert. Bitte neu starten.": "Fichier modifié. Relancez.",
    "Datei geändert. Bitte erneut anfragen.": "Fichier modifié. Refaites la demande.",
    "Datei geändert. Bitte erneut speichern.": "Fichier modifié. Enregistrez à nouveau.",
    "Download gestartet": "Téléchargement démarré",
    "Download abgebrochen": "Téléchargement annulé",
    "Läuft …": "En cours …",
    "Aktionen prüfen …": "Vérification des actions …",
    "Erfolgreich ausgeführt": "Exécuté avec succès",
    "Vorschlag übernommen · Strg + Z zum Rückgängigmachen": "Suggestion appliquée · Ctrl + Z pour annuler",
    "Prüfen · F5 zum Starten · „Als Programm“ zum Speichern": "Vérifiez · F5 pour exécuter · « Comme programme » pour enregistrer",
    "Für ein Desktop-Programm bitte TypeScript verwenden.": "Utilisez TypeScript pour un programme du bureau.",
    "Prüfe Programm …": "Vérification du programme …",
    "Speichern abgebrochen": "Enregistrement annulé",
    "Speichern abgebrochen.": "Enregistrement annulé.",
    "Gespeichert unter Meine Programme → {0}": "Enregistré dans Mes programmes → {0}",
    "Ordner „{0}“": "Dossier « {0} »",
    "Ohne Ordnerzugriff": "Sans accès au dossier",
    "Monaco, TypeScript und AssemblyScript von npm": "Monaco, TypeScript et AssemblyScript depuis npm",
    "Ungültiger oder bereits vergebener Name.": "Nom non valide ou déjà utilisé.",
    "Zeile {0}, Spalte {1}": "Ligne {0}, colonne {1}",
    "Bereit": "Prêt",
    "F5 startet die aktuelle Datei. Strg + S speichert den Quelltext.": "F5 exécute le fichier actuel. Ctrl + S enregistre le code source.",
    "Für WebAssembly links das Beispiel „WebAssembly“ wählen.": "Pour WebAssembly, choisissez l’exemple « WebAssembly » à gauche.",
    "Bitte eine .ts-Datei öffnen.": "Ouvrez un fichier .ts.",
    "Ein Programm läuft bereits.": "Un programme est déjà en cours.",
    "Diese Datei hat ungespeicherte Änderungen. Bitte zuerst speichern.": "Ce fichier contient des modifications non enregistrées. Enregistrez-le d’abord.",
  },
  es: {
    "Dateileiste ein- oder ausblenden": "Mostrar u ocultar la barra de archivos",
    "Dateileiste": "Barra de archivos",
    "+ Neu": "+ Nuevo",
    "Öffnen": "Abrir",
    "Strg + S": "Ctrl + S",
    "Speichern": "Guardar",
    "Als eigenes Programm in Meine Programme speichern": "Guardar como programa propio en Mis programas",
    "Als Programm": "Como programa",
    "Kompilieren und herunterladen": "Compilar y descargar",
    "▶ Starten": "▶ Ejecutar",
    "■ Stopp": "■ Detener",
    "✧ KI-Programm erstellen": "✧ Crear programa con IA",
    "Arbeitsbereich": "Espacio de trabajo",
    "WebMCP-Beispiele": "Ejemplos de WebMCP",
    "Brief erstellen": "Crear una carta",
    "Budget erstellen": "Crear un presupuesto",
    "Beispiele": "Ejemplos",
    "Ausgabe": "Salida",
    "Lade Editor …": "Cargando el editor …",
    "Leeren": "Vaciar",
    "Neue Datei": "Archivo nuevo",
    "Sprache": "Lenguaje",
    "Dateiname": "Nombre del archivo",
    "Abbrechen": "Cancelar",
    "Anlegen": "Crear",
    "Maximal 12 Aktionen erlaubt.": "Se permiten 12 acciones como máximo.",
    "Exporte · {0}": "Exportaciones · {0}",
    "Fehler": "Error",
    "{0} wurde bei der Installation nicht freigegeben.": "{0}: no permitido al instalar.",
    "Der Ordnerzugriff": "Acceso a la carpeta",
    "Der Dateizugriff": "Acceso a los archivos",
    "Das Befüllen von Apps": "Rellenar aplicaciones",
    "Der Assistent": "El asistente",
    "Das Speichern als Programm": "Guardar como programa",
    "Herunterladen": "Descarga",
    "Datei schließen?": "¿Cerrar el archivo?",
    "{0} enthält ungespeicherte Änderungen. Verwerfen?": "{0} tiene cambios sin guardar. ¿Descartarlos?",
    "{0} schließen": "Cerrar {0}",
    "Geöffnete Datei · {0}": "Archivo abierto · {0}",
    "Bitte eine Datei mit der Endung .ts oder .as.ts wählen.": "Elige un archivo .ts o .as.ts.",
    "Die Datei ist in einem anderen Tab geöffnet. Schließe ihn vor dem Speichern.": "El archivo está abierto en otra pestaña. Ciérrala antes de guardar.",
    "Gespeichert · {0}": "Guardado · {0}",
    "Zeitlimit beim Kompilieren erreicht.": "Tiempo de compilación agotado.",
    "AssemblyScript konnte nicht geladen werden.": "No se ha podido cargar AssemblyScript.",
    "Gestoppt.": "Detenido.",
    "Gestoppt": "Detenido",
    "Keine JavaScript-Ausgabe. Prüfe die Datei.": "Sin salida de JavaScript. Revisa el archivo.",
    "Zeitlimit von 5 Sekunden erreicht.": "Límite de 5 segundos alcanzado.",
    "Ausgabelimit erreicht.": "Límite de salida alcanzado.",
    "Fehler in der Ausführung.": "Error de ejecución.",
    "Kompiliere {0} …": "Compilando {0} …",
    "Datei geändert. Bitte erneut starten.": "Archivo modificado. Vuelve a ejecutar.",
    "Datei geändert. Bitte neu starten.": "Archivo modificado. Vuelve a ejecutar.",
    "Datei geändert. Bitte erneut anfragen.": "Archivo modificado. Vuelve a preguntar.",
    "Datei geändert. Bitte erneut speichern.": "Archivo modificado. Vuelve a guardar.",
    "Download gestartet": "Descarga iniciada",
    "Download abgebrochen": "Descarga cancelada",
    "Läuft …": "Ejecutando …",
    "Aktionen prüfen …": "Comprobando acciones …",
    "Erfolgreich ausgeführt": "Ejecutado correctamente",
    "Vorschlag übernommen · Strg + Z zum Rückgängigmachen": "Sugerencia aplicada · Ctrl + Z para deshacer",
    "Prüfen · F5 zum Starten · „Als Programm“ zum Speichern": "Revisa · F5 para ejecutar · «Como programa» para guardar",
    "Für ein Desktop-Programm bitte TypeScript verwenden.": "Usa TypeScript para un programa de escritorio.",
    "Prüfe Programm …": "Comprobando el programa …",
    "Speichern abgebrochen": "Guardado cancelado",
    "Speichern abgebrochen.": "Guardado cancelado.",
    "Gespeichert unter Meine Programme → {0}": "Guardado en Mis programas → {0}",
    "Ordner „{0}“": "Carpeta «{0}»",
    "Ohne Ordnerzugriff": "Sin acceso a la carpeta",
    "Monaco, TypeScript und AssemblyScript von npm": "Monaco, TypeScript y AssemblyScript desde npm",
    "Ungültiger oder bereits vergebener Name.": "Nombre no válido o ya en uso.",
    "Zeile {0}, Spalte {1}": "Línea {0}, columna {1}",
    "Bereit": "Listo",
    "F5 startet die aktuelle Datei. Strg + S speichert den Quelltext.": "F5 ejecuta el archivo actual. Ctrl + S guarda el código fuente.",
    "Für WebAssembly links das Beispiel „WebAssembly“ wählen.": "Para WebAssembly, elige el ejemplo «WebAssembly» a la izquierda.",
    "Bitte eine .ts-Datei öffnen.": "Abre un archivo .ts.",
    "Ein Programm läuft bereits.": "Ya hay un programa en ejecución.",
    "Diese Datei hat ungespeicherte Änderungen. Bitte zuerst speichern.": "Este archivo tiene cambios sin guardar. Guárdalo primero.",
  },
};

export async function start(screen, parts, host = {}) {
  for (const name of ['monaco', 'monaco-css', 'ts-worker', 'editor-worker', 'asc']) {
    if (typeof parts?.[name] !== 'string') throw Error('Bestandteil ' + name + ' fehlt in der Installationsanleitung.');
  }
  const style = document.createElement('style');
  style.textContent = STYLE;
  const monacoStyle = document.createElement('link');
  monacoStyle.rel = 'stylesheet';
  monacoStyle.href = parts['monaco-css'];
  document.head.append(monacoStyle, style);
  const root = document.createElement('div');
  root.className = 'klc';
  root.innerHTML = MARKUP;
  screen.replaceChildren(root);
  const $ = (id) => root.querySelector('#' + id);
  host.translate?.(TRANSLATIONS);
  // For texts outside the translated window: the output and questions of the desktop.
  const t = host.t || ((text) => text);

  self.MonacoEnvironment = {
    getWorker(_, label) {
      return new Worker(parts[label === 'typescript' || label === 'javascript' ? 'ts-worker' : 'editor-worker'], {
        type: 'module',
      });
    },
  };
  const monaco = await import(parts.monaco);
  const ts = monaco.typescript;
  monaco.languages.register({ id: 'assemblyscript' });
  try {
    // Reuse Monaco's TypeScript highlighting for AssemblyScript, without diagnostics.
    const tsLang = monaco.languages.getLanguages().find((l) => l.id === 'typescript');
    const loaded = typeof tsLang?.loader === 'function' ? await tsLang.loader() : null;
    if (loaded?.language) monaco.languages.setMonarchTokensProvider('assemblyscript', loaded.language);
    if (loaded?.conf) monaco.languages.setLanguageConfiguration('assemblyscript', loaded.conf);
  } catch {}
  ts.typescriptDefaults.setCompilerOptions({
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    strict: true,
    allowNonTsExtensions: true,
    moduleDetection: 3,
    noEmitOnError: true,
  });
  ts.typescriptDefaults.addExtraLib(DESKTOP_TYPES, 'file:///types/desktop.d.ts');
  const editor = monaco.editor.create($('editor'), {
    model: null,
    theme: 'vs-dark',
    fontSize: 14,
    lineHeight: 22,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    padding: { top: 15 },
    fontFamily: '"Cascadia Code", "Liberation Mono", monospace',
    tabSize: 2,
    wordWrap: 'on',
  });

  const files = new Map();
  let current,
    buildId = 0,
    busy = false,
    cancelTask = () => {},
    sequence = 0;
  const assembly = (name) => /\.as\.ts$/i.test(name);
  const lang = (name) => (assembly(name) ? 'AssemblyScript' : 'TypeScript');
  const valid = (name) =>
    !!name && !/[\\/\x00-\x1f:*?"<>|]/.test(name) && name.length <= 110 && /.+\.ts$/i.test(name) && !/\.d\.ts$/i.test(name);
  const decode = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const write = (line) => {
    $('log').textContent += line + '\n';
    $('log').scrollTop = $('log').scrollHeight;
  };
  const message = (text, error = false) => {
    $('progress').textContent = text;
    $('progress').classList.toggle('error', error);
  };
  const report = (error) => {
    message('Fehler', true);
    write(t(error?.message || String(error)));
  };
  const allowed = (feature, label) => {
    if (!feature) throw Error(label + ' wurde bei der Installation nicht freigegeben.');
    return feature;
  };
  const confirm = (title, text) => (host.confirm ? host.confirm(t(title), t(text)) : Promise.resolve(window.confirm(t(text))));
  const folder = host.files;

  function button(label, fn, cls = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.onclick = () => Promise.resolve().then(fn).catch(report);
    return b;
  }
  function icon(name) {
    const b = document.createElement('b');
    b.className = assembly(name) ? 'wasm' : '';
    b.textContent = assembly(name) ? 'W' : 'TS';
    return b;
  }
  function renderTabs() {
    host.dirty?.([...files.values()].some((f) => f.dirty)).catch(() => {});
    $('tabs').replaceChildren(
      ...Array.from(files.values(), (file) => {
        const row = document.createElement('div');
        row.className = 'tab' + (current === file ? ' active' : '');
        const title = button(file.name + (file.dirty ? ' •' : ''), () => select(file));
        title.prepend(icon(file.name));
        const close = button(
          '×',
          async () => {
            if (file.dirty && !(await confirm('Datei schließen?', file.name + ' enthält ungespeicherte Änderungen. Verwerfen?')))
              return;
            files.delete(file.key);
            if (current === file) {
              current = null;
              if (files.size) select([...files.values()].at(-1));
              else example(false);
            }
            file.model.dispose();
            renderTabs();
          },
          'close',
        );
        close.setAttribute('aria-label', t(file.name + ' schließen'));
        row.append(title, close);
        return row;
      }),
    );
    root.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest' });
  }
  function select(file) {
    if (current !== file) {
      if (current) current.view = editor.saveViewState();
      current = file;
      editor.setModel(file.model);
      if (file.view) editor.restoreViewState(file.view);
      $('format').textContent = assembly(file.name) ? '.wasm' : '.js';
      $('lang').textContent = lang(file.name);
      $('status').textContent = file.external ? 'Geöffnete Datei · ' + file.name : (folder?.folder || 'Code') + ' / ' + file.name;
      renderTabs();
    }
    editor.focus();
  }
  function add(name, source, save = null, key = name, dirty = false, external = false) {
    if (!valid(name)) throw Error('Bitte eine Datei mit der Endung .ts oder .as.ts wählen.');
    if (files.has(key)) return select(files.get(key));
    const uri = monaco.Uri.from({ scheme: 'file', path: '/code/' + ++sequence + '/' + name });
    const model = monaco.editor.createModel(source, assembly(name) ? 'assemblyscript' : 'typescript', uri);
    const file = { key, name, model, save, external, dirty, saved: dirty ? null : model.getAlternativeVersionId() };
    files.set(key, file);
    model.onDidChangeContent(() => {
      const next = model.getAlternativeVersionId() !== file.saved;
      if (file.dirty !== next) {
        file.dirty = next;
        renderTabs();
      }
    });
    select(file);
  }
  function example(wasm) {
    const name = wasm ? 'quadrat.as.ts' : 'start.ts';
    add(name, wasm ? sampleAs : sampleTs, null, 'sample:' + name);
  }
  const saveTo = (name, first) => (bytes) => allowed(folder, 'Der Ordnerzugriff').write(name, bytes, { replace: !first });
  async function refresh() {
    if (!folder) return;
    const names = await folder.list();
    $('files').replaceChildren(
      ...names
        .filter(valid)
        .sort()
        .map((name) => {
          const b = button(
            name,
            async () => {
              if (files.has(name)) return select(files.get(name));
              add(name, decode(await folder.read(name)), saveTo(name, false));
            },
            current?.key === name ? 'active' : '',
          );
          b.prepend(icon(name));
          b.title = name;
          return b;
        }),
    );
  }
  async function save() {
    const file = current;
    if (!file.external && files.has(file.name) && files.get(file.name) !== file)
      throw Error('Die Datei ist in einem anderen Tab geöffnet. Schließe ihn vor dem Speichern.');
    const version = file.model.getAlternativeVersionId();
    const data = new TextEncoder().encode(file.model.getValue());
    if (file.save) await file.save(data);
    else {
      await saveTo(file.name, true)(data);
      file.save = saveTo(file.name, false);
      if (!files.has(file.name)) {
        files.delete(file.key);
        file.key = file.name;
        files.set(file.key, file);
      }
    }
    file.saved = version;
    file.dirty = file.model.getAlternativeVersionId() !== version;
    renderTabs();
    await refresh();
    message('Gespeichert · ' + file.name);
  }
  function compileAssembly(source) {
    return new Promise((resolve, reject) => {
      const code =
        'import * as m from ' +
        JSON.stringify(parts.asc) +
        ';const asc=m.default||m;self.onmessage=async({data})=>{try{const out=await asc.compileString(data,{runtime:"stub",optimizeLevel:2});' +
        'if(out.error||!out.binary)throw Error(out.stderr.toString()||String(out.error));self.postMessage({binary:out.binary},[out.binary.buffer]);}' +
        'catch(error){self.postMessage({error:error.message});}};self.postMessage({ready:true});';
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      const worker = new Worker(url, { type: 'module' });
      const timer = setTimeout(() => finish(null, 'Zeitlimit beim Kompilieren erreicht.'), 60000);
      function finish(value, error) {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        if (error) reject(Error(error));
        else resolve(value);
      }
      worker.onmessage = (e) => {
        if (e.data.ready) worker.postMessage(source);
        else finish(e.data.binary, e.data.error);
      };
      worker.onerror = (e) => finish(null, e.message || 'AssemblyScript konnte nicht geladen werden.');
      cancelTask = () => finish(null, 'Gestoppt.');
    });
  }
  async function compileTs(file) {
    const service = await (await ts.getTypeScriptWorker())(file.model.uri);
    const uri = file.model.uri.toString();
    const problems = [...(await service.getSyntacticDiagnostics(uri)), ...(await service.getSemanticDiagnostics(uri))];
    if (problems.length) {
      throw Error(
        problems
          .slice(0, 20)
          .map((p) => {
            const pos = file.model.getPositionAt(p.start || 0);
            return file.name + ' (' + pos.lineNumber + ',' + pos.column + '): ' + (p.messageText.messageText || p.messageText);
          })
          .join('\n'),
      );
    }
    const output = await service.getEmitOutput(uri);
    const js = output.outputFiles.find((f) => f.name.endsWith('.js'));
    if (!js) throw Error('Keine JavaScript-Ausgabe. Prüfe die Datei.');
    return js.text;
  }
  function execute(payload) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob(['(' + runtime.toString() + ')()'], { type: 'text/javascript' }));
      const worker = new Worker(url);
      let lines = 0;
      const timer = setTimeout(() => finish('Zeitlimit von 5 Sekunden erreicht.'), 5000);
      function finish(error, actions) {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        if (error) reject(Error(error));
        else resolve(actions);
      }
      worker.onmessage = ({ data }) => {
        if (typeof data?.line === 'string') {
          if (++lines > 120) return finish('Ausgabelimit erreicht.');
          write(data.line.slice(0, 8000));
        } else if (data?.error) finish(String(data.error).slice(0, 2000));
        else if (data?.done === true) finish(null, data.actions);
      };
      worker.onerror = (event) => finish(event.message || 'Fehler in der Ausführung.');
      cancelTask = () => finish('Gestoppt.');
      worker.postMessage(payload);
    });
  }
  function setBusy(next) {
    busy = next;
    $('run').textContent = busy ? '■ Stopp' : '▶ Starten';
    $('run').classList.toggle('stop', busy);
    $('build').disabled = busy;
  }
  async function build(download = false) {
    if (busy) {
      buildId++;
      cancelTask();
      setBusy(false);
      message('Gestoppt');
      return;
    }
    const file = current,
      wasm = assembly(file.name),
      id = ++buildId,
      version = file.model.getVersionId();
    setBusy(true);
    cancelTask = () => {};
    $('log').textContent = '';
    message('Kompiliere ' + lang(file.name) + ' …');
    try {
      const code = wasm ? await compileAssembly(file.model.getValue()) : await compileTs(file);
      if (id !== buildId) return;
      if (file !== current || version !== file.model.getVersionId()) throw Error('Datei geändert. Bitte erneut starten.');
      const filename = file.name.replace(/(\.as)?\.ts$/i, wasm ? '.wasm' : '.js');
      const bytes = typeof code === 'string' ? new TextEncoder().encode(code) : code;
      write(filename + ' · ' + bytes.byteLength.toLocaleString(host.language || 'de') + ' Bytes');
      if (download) {
        const done = await allowed(host.download, 'Herunterladen')(filename, bytes, wasm ? 'application/wasm' : 'text/javascript');
        message(done ? 'Download gestartet' : 'Download abgebrochen');
      } else {
        message('Läuft …');
        const actions = await execute(wasm ? { binary: code } : { js: code });
        if (id !== buildId) return;
        if (actions?.length) {
          if (file !== current || version !== file.model.getVersionId()) throw Error('Datei geändert. Bitte neu starten.');
          message('Aktionen prüfen …');
          $('run').disabled = true;
          try {
            const result = await allowed(host.apps, 'Das Befüllen von Apps').perform(file.name, actions);
            write(t(result));
            message(result);
          } finally {
            $('run').disabled = false;
          }
        } else message('Erfolgreich ausgeführt');
      }
    } catch (error) {
      if (id === buildId) report(error);
    } finally {
      if (id === buildId) setBusy(false);
    }
  }
  async function suggest() {
    const ask = allowed(host.assistant, 'Der Assistent');
    const file = current,
      model = file.model,
      version = model.getVersionId();
    const selected = editor.getSelection();
    const range = selected.isEmpty() ? model.getFullModelRange() : selected;
    const replacement = await ask({
      name: file.name,
      language: lang(file.name),
      text: model.getValueInRange(range),
      selection: !selected.isEmpty(),
    });
    if (typeof replacement !== 'string') return;
    if (file !== current || model.isDisposed() || model.getVersionId() !== version)
      throw Error('Datei geändert. Bitte erneut anfragen.');
    editor.pushUndoStop();
    editor.executeEdits('link', [{ range, text: replacement, forceMoveMarkers: true }]);
    editor.pushUndoStop();
    message('Vorschlag übernommen · Strg + Z zum Rückgängigmachen');
    editor.focus();
  }
  async function generate() {
    const ask = allowed(host.assistant, 'Der Assistent');
    const source = await ask({ program: true, name: 'Neues Programm', language: 'TypeScript', selection: false, text: '' });
    if (typeof source !== 'string') return;
    const name = 'Programm-' + ++sequence + '.ts';
    add(name, source, null, 'generated:' + sequence, true);
    message('Prüfen · F5 zum Starten · „Als Programm“ zum Speichern');
  }
  async function pin() {
    if (busy) return;
    const apps = allowed(host.apps, 'Das Speichern als Programm');
    const file = current;
    if (assembly(file.name)) throw Error('Für ein Desktop-Programm bitte TypeScript verwenden.');
    const version = file.model.getVersionId(),
      source = file.model.getValue();
    message('Prüfe Programm …');
    await compileTs(file);
    if (current !== file || version !== file.model.getVersionId()) throw Error('Datei geändert. Bitte erneut speichern.');
    const stored = await apps.save(file.programName || file.name.slice(0, -3), source);
    if (!stored) return message('Speichern abgebrochen');
    file.programName = stored.name;
    if (!file.save && (file.key.startsWith('generated:') || file.key.startsWith('program:'))) {
      file.saved = file.model.getAlternativeVersionId();
      file.dirty = false;
      renderTabs();
    }
    message('Gespeichert unter Meine Programme → ' + stored.name);
  }
  // A file the user opened on the desktop. Only those with an id can be saved back.
  function openExternal(file) {
    const text = decode(file.bytes);
    const save = file.id
      ? async (bytes) => {
          if ((await host.saveFile(file.id, bytes)) === false) throw Error('Speichern abgebrochen.');
        }
      : null;
    add(file.name, text, save, file.id ? 'external:' + file.id : 'program:' + file.name, false, !!file.id);
    if (!file.id) current.programName = file.name.replace(/\.ts$/i, '');
  }

  $('place').textContent = folder ? 'Ordner „' + folder.folder + '“' : 'Ohne Ordnerzugriff';
  $('versions').textContent = 'Monaco, TypeScript und AssemblyScript von npm';
  $('open').onclick = () =>
    Promise.resolve()
      .then(() => allowed(folder, 'Der Dateizugriff').pick())
      .then((file) => {
        if (file) openExternal(file);
      })
      .catch(report);
  $('save').onclick = () => save().catch(report);
  $('generate').onclick = () => generate().catch(report);
  $('save-program').onclick = () => pin().catch(report);
  $('word-sample').onclick = () => add('Wochenbericht.ts', letter, null, 'sample:letter');
  $('grid-sample').onclick = () => add('Budget.ts', budget, null, 'sample:budget');
  $('sample-ts').onclick = () => example(false);
  $('sample-as').onclick = () => example(true);
  $('build').onclick = () => build(true);
  $('run').onclick = () => build();
  $('assist').onclick = () => suggest().catch(report);
  $('clear').onclick = () => {
    $('log').textContent = '';
  };
  $('explore').onclick = () => root.querySelector('main').classList.toggle('collapsed');
  if (innerWidth < 660) root.querySelector('main').classList.add('collapsed');
  for (const [id, feature] of [
    ['open', folder],
    ['assist', host.assistant],
    ['generate', host.assistant],
    ['save-program', host.apps],
    ['build', host.download],
  ])
    if (!feature) $(id).hidden = true;
  const dialog = $('new-dialog');
  $('new').onclick = () => {
    $('feedback').textContent = '';
    dialog.showModal();
    $('filename').select();
  };
  dialog.querySelector('form').onsubmit = (event) => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault();
    const name =
      $('filename')
        .value.trim()
        .replace(/(\.as)?\.ts$/i, '') + $('type').value;
    if (!valid(name) || files.has(name) || [...$('files').children].some((el) => el.title === name)) {
      $('feedback').textContent = 'Ungültiger oder bereits vergebener Name.';
      return;
    }
    dialog.close();
    add(name, assembly(name) ? 'export function main(): i32 {\n  return 42;\n}\n' : 'console.log("Hallo K-LANI Desktop!");\n', null, name, true);
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F5') {
        e.preventDefault();
        build();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save().catch(report);
      }
    },
    true,
  );
  editor.onDidChangeCursorPosition((e) => {
    $('cursor').textContent = 'Zeile ' + e.position.lineNumber + ', Spalte ' + e.position.column;
  });
  example(false);
  message('Bereit');
  write(t('F5 startet die aktuelle Datei. Strg + S speichert den Quelltext.') + '\n' + t('Für WebAssembly links das Beispiel „WebAssembly“ wählen.'));
  refresh().catch(report);

  return {
    // Called by the runner for files opened on the desktop ("open" in the guide).
    async open(file) {
      if (!file?.bytes || !valid(file.name)) throw Error('Bitte eine .ts-Datei öffnen.');
      if (busy) throw Error('Ein Programm läuft bereits.');
      const key = file.id ? 'external:' + file.id : 'program:' + file.name;
      if (files.get(key)?.dirty) throw Error('Diese Datei hat ungespeicherte Änderungen. Bitte zuerst speichern.');
      openExternal(file);
      if (file.run) await build();
    },
  };
}
