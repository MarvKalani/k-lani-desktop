// What the desktop can reach outside the browser, how to end it, and what this
// browser cannot do. Only real states are shown, read again on every opening.
import { browserState } from './browser.js';
import { workspace } from './workspace.js';

const ICONS = {
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3',
  link: 'M9 15 15 9M10.5 6.5 13 4a5 5 0 0 1 7 7l-2.5 2.5M13.5 17.5 11 20a5 5 0 0 1-7-7l2.5-2.5',
  agent: 'M10 3c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8ZM19 2v5m-2.5-2.5h5',
  shield: 'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6Z',
};
const SLASH = 'M3 3 21 21';
function icon(name, crossed = false) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of crossed ? [ICONS[name], SLASH] : [ICONS[name]]) {
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

const speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && /^Apple/.test(navigator.vendor);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const agents = typeof (document.modelContext || navigator.modelContext)?.registerTool === 'function';

// Where else it works: MDN browser compatibility data, December 2026.
const ABILITIES = [
  ['Ordner auf dem Gerät verbinden', workspace.supported, 'Geht in Chrome und Edge.'],
  ['Spracheingabe', !!speech, 'Geht in Chrome, Edge und Safari, in Firefox ab Version 160 am Computer.'],
  ['Spracheingabe ohne Anbieter, nur auf dem Gerät', typeof speech?.available === 'function' && 'processLocally' in speech.prototype,
    'Geht in aktuellen Versionen von Chrome und Firefox am Computer.'],
  ['Als App installieren', standalone || apple || 'onbeforeinstallprompt' in window, 'Geht in Chrome, Edge und Safari.'],
  ['Start ohne Internet', 'serviceWorker' in navigator && 'caches' in window, 'Geht in allen aktuellen Browsern, aber oft nicht im privaten Fenster.'],
  ['Werkzeuge für KI-Agenten (WebMCP)', agents, 'Geht bisher nur in Chrome mit eingeschalteter WebMCP-Vorschau.'],
];

function guide() {
  if (apple) return [
    'Auf dem Mac: Öffne in Safari „Einstellungen“, dann „Websites“ und „Mikrofon“.',
    'Auf iPhone und iPad: Öffne das Seitenmenü neben der Adresse und dann die Website-Einstellungen.',
    'Stelle das Mikrofon für desktop.k-lani.com auf „Ablehnen“.',
  ];
  if (/Firefox\//.test(navigator.userAgent)) return [
    'Klicke links neben der Adresse auf das Symbol für die Berechtigungen.',
    'Entferne dort die Erlaubnis für das Mikrofon.',
  ];
  return [
    standalone ? 'Öffne oben im App-Fenster das Menü mit den drei Punkten und dann die App-Info.'
      : 'Klicke links neben der Adresse auf das Symbol für die Website-Informationen.',
    'Öffne „Website-Einstellungen“.',
    'Stelle „Dateibearbeitung“, „Mikrofon“ und den Zugriff auf das lokale Netzwerk auf „Blockieren“. Einzelne Ordner kannst du dort auch entfernen.',
  ];
}

export function setupAccess({ detachFolder, folderChanged, agentTools, setAgents }) {
  const byId = (id) => document.getElementById(id);
  const trigger = byId('access-trigger'), panel = byId('access'), rows = byId('access-rows');
  const voice = byId('voice-trigger');
  let microphone = '', linked = false, problem = '';

  byId('access-abilities').replaceChildren(...ABILITIES.map(([name, works, where]) => {
    const row = node('div', 'access-row' + (works ? '' : ' is-missing')), text = node('div');
    const mark = node('span', 'access-mark', works ? '✓' : '✕');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', works ? 'Verfügbar' : 'Nicht verfügbar');
    text.append(node('b', '', name));
    if (!works) text.append(node('span', '', where));
    row.append(mark, text);
    return row;
  }));
  byId('access-guide').replaceChildren(...guide().map((step) => node('li', '', step)));
  voice.classList.toggle('is-missing', !speech);

  // Up to date or not, as a row here and, if old, in the bar.
  let outdated = false;
  browserState().then((browser) => {
    if (!browser) return;
    const { name, version, state, latest, how } = browser, el = node('div', 'access-row'), text = node('div');
    outdated = state === 'old';
    const title = node('b', '', name + ' ' + version);
    title.translate = false;
    el.append(node('span', 'access-mark' + (outdated ? ' is-old' : ''), outdated ? '!' : '✓'), text);
    text.append(title, node('span', '', state === 'current' ? 'Auf dem aktuellen Stand.'
      : state === 'new' ? 'Die nächste Version ist gerade erschienen: ' + latest
        : 'Veraltet, aktuell ist ' + latest + '. Alte Versionen haben oft bekannte Sicherheitslücken.'));
    if (state !== 'current') text.append(node('span', 'access-how', 'So aktualisierst du:'), node('span', '', how));
    byId('access-browser').replaceChildren(el);
    byId('access-browser').hidden = false;
    render();
  });

  function row(name, live, title, detail, ...actions) {
    const el = node('div', 'access-row' + (live ? ' is-live' : '')), text = node('div');
    el.dataset.kind = name;
    text.append(node('b', '', title), node('span', '', detail));
    const buttons = node('div', 'access-actions');
    buttons.append(...actions.map(([label, run]) => {
      const button = node('button', 'win-btn', label);
      button.type = 'button';
      button.onclick = async () => {
        problem = '';
        try {
          if ((await run()) === false) problem = 'Kein Schreibzugriff. Bitte erteile die Berechtigung erneut.';
        } catch (error) {
          if (error.name !== 'AbortError') problem = 'Das hat nicht geklappt. Bitte versuche es erneut.';
        }
        render();
      };
      return button;
    }));
    el.append(icon(name), text);
    if (actions.length) el.append(buttons);
    return el;
  }
  const openGuide = () => {
    byId('access-more').open = true;
    byId('access-more').scrollIntoView({ block: 'nearest' });
  };

  // Live accesses for other places, such as the review before an installation.
  // "note" adds what each one means there. Returns a function to renew the list.
  const mirrors = new Map();
  function mirror(el) {
    const live = [...rows.children].filter((item) => item.classList.contains('is-live') && mirrors.get(el)(item.dataset.kind));
    el.replaceChildren(...live.map((item, i) => {
      const copy = item.cloneNode(true);
      copy.querySelector('div').append(' ', node('span', 'access-note', mirrors.get(el)(item.dataset.kind)));
      copy.querySelectorAll('button').forEach((button, n) => {
        const original = item.querySelectorAll('button')[n];
        button.onclick = () => {
          if (item.dataset.kind === 'mic') trigger.click();
          original.click();
        };
      });
      return copy;
    }));
    if (!live.length) el.append(node('p', '', 'Nichts. Kein Ordner, kein Mikrofon, kein K-LANI Link.'));
  }
  function show(el, note) {
    mirrors.set(el, (kind) => (kind === 'agent' ? '' : note(kind)));
    const update = () => mirror(el);
    update();
    return update;
  }

  function render() {
    const { active, saved, supported } = workspace;
    const list = [];
    if (active) list.push(row('folder', true, active.name, 'Lesen und Schreiben in diesem Ordner auf deinem Gerät, samt Unterordnern.', ['Trennen', detachFolder]));
    else if (saved) list.push(row('folder', false, saved.name, 'Ordner gemerkt, zurzeit ohne Zugriff.',
      ['Erneut verbinden', async () => (await workspace.reconnect()) && folderChanged()], ['Vergessen', detachFolder]));
    else list.push(row('folder', false, 'Ordner', supported ? 'Kein Ordner auf deinem Gerät verbunden.' : 'Dieser Browser kann keine Ordner verbinden. Geht in Chrome und Edge.',
      ...(supported ? [['Ordner verbinden', async () => (await workspace.choose()) && folderChanged()]] : [])));
    list.push(row('mic', microphone === 'granted', 'Mikrofon',
      microphone === 'granted' ? 'Erlaubt. Der Desktop hört nur zu, während du diktierst.'
        : microphone === 'denied' ? 'Im Browser gesperrt.'
          : speech ? 'Der Browser fragt beim ersten Diktat.' : 'Dieser Browser bietet keine Spracheingabe.',
      ...(microphone === 'granted' ? [['So abschalten', openGuide]] : [])));
    list.push(row('link', linked, 'K-LANI Link', linked ? 'Verbunden mit dem Programm auf diesem Rechner (127.0.0.1).' : 'Nicht mit einem Programm auf diesem Rechner verbunden.',
      ...(linked ? [['Trennen', () => byId('ai-disconnect').click()]] : [])));
    const tools = agentTools();
    if (agents) list.push(row('agent', tools > 0, 'KI-Agent des Browsers',
      tools > 0 ? 'Eingeschaltet. Er darf Dateien im Browserspeicher lesen und schreiben, Programme starten, Craft-Apps installieren, entfernen und steuern.'
        : 'Ausgeschaltet. Nach dem Einschalten darf er Dateien im Browserspeicher lesen und schreiben, Programme starten, Craft-Apps installieren, entfernen und steuern.',
      tools > 0 ? ['Ausschalten', () => setAgents(false)] : ['Einschalten', () => setAgents(true)]));
    if (active || saved) list[0].querySelector('b').translate = false; // a real name
    rows.replaceChildren(...list);
    for (const el of mirrors.keys()) el.isConnected ? mirror(el) : mirrors.delete(el);
    byId('access-problem').textContent = problem;
    byId('access-problem').hidden = !problem;

    // The bar names what is reachable right now, then what is missing.
    const chips = [];
    const chip = (name, className, label, text) => {
      const el = node('span', 'access-chip ' + className);
      el.append(icon(name, className === 'is-missing'));
      if (text) {
        const title = node('span', 'access-name', text);
        title.translate = false;
        el.append(title);
      }
      el.title = label;
      chips.push(el);
    };
    if (active) chip('folder', 'is-live', 'Zugriff auf einen Ordner deines Geräts', active.name);
    if (linked) chip('link', 'is-live', 'K-LANI Link ist verbunden');
    if (microphone === 'granted') chip('mic', 'is-live', 'Mikrofon ist erlaubt');
    if (saved && !active) chip('folder', 'is-waiting', 'Ordner gemerkt, zurzeit ohne Zugriff.');
    if (!supported) chip('folder', 'is-missing', 'Dieser Browser kann keine Ordner verbinden. Geht in Chrome und Edge.');
    if (outdated) chip('shield', 'is-waiting', 'Dein Browser ist veraltet. Bitte aktualisieren.');
    if (!chips.length) chip('shield', '', 'Kein Ordner, kein Mikrofon und kein K-LANI Link freigegeben');
    trigger.replaceChildren(...chips);
  }

  // A permission withdrawn in the browser settings shows up here as well.
  async function check() {
    if (await workspace.verify()) await folderChanged();
    render();
  }
  navigator.permissions?.query({ name: 'microphone' }).then((status) => {
    const update = () => { microphone = status.state; render(); };
    status.onchange = update;
    update();
  }).catch(() => {});
  document.addEventListener('desktop-access', render);
  document.addEventListener('desktop-link', (event) => { linked = event.detail; render(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check().catch(() => {}); });
  panel.addEventListener('toggle', (event) => {
    if (event.newState === 'open') check().catch(() => {});
    else { problem = ''; byId('access-more').open = false; }
  });
  render();
  return { show };
}
