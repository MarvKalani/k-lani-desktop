// "Prüfen lassen": what public services know about the parts of a program.
// Asked only when the user clicks. The result is a hint, never an approval.
import { projectKeys } from './source.js';
import { persist } from '../network.js';

function node(tag, cls = '', text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}
const day = (date) => new Date(date).toLocaleDateString(document.documentElement.lang || 'de', { dateStyle: 'medium' });

// [state, text] for one project; "bad" and "warn" come first.
export function findings(project, now = Date.now()) {
  const list = [], add = (state, text) => list.push([state, text]);
  if (project.malware?.length) add('bad', 'Als Schadsoftware gemeldet: ' + project.malware.join(', '));
  if (project.holes?.length) add('warn', 'Bekannte Sicherheitslücken in dieser Version: ' + project.holes.length);
  if (project.deprecated) add('warn', 'Vom Herausgeber als veraltet markiert.');
  if (project.published && now - Date.parse(project.published) < 7 * 24 * 3600 * 1000) add('warn', 'Diese Version ist keine Woche alt. Neue Schadsoftware wird oft erst nach Tagen gemeldet.');
  if (project.malware && !project.malware.length && !project.holes.length) add('good', 'Keine Meldung zu dieser Version bekannt.');
  if (project.proof) add(project.bundled ? 'info' : 'good', 'Für das npm-Paket liegt ein Herkunftsnachweis vor.');
  else if (project.published) add('info', 'Für das npm-Paket liegt kein Herkunftsnachweis vor.');
  // The bytes that run were built by esm.sh from the package, nobody vouches for them.
  if (project.bundled) add('info', 'Geladen wird ein daraus erzeugtes Bundle von esm.sh. Die Angaben gelten für das Paket, nicht für das Bundle.');
  if (project.kind !== 'npm') add('info', 'Für dieses Projekt gibt es keine Meldestelle wie bei npm.');
  if (project.published) add('info', 'Veröffentlicht am ' + day(project.published));
  if (project.stars != null) add('info', 'Sterne bei GitHub: ' + project.stars.toLocaleString(document.documentElement?.lang || 'de'));
  if (project.score != null) add('info', 'Pflege des Projekts laut OpenSSF: ' + project.score.toLocaleString(document.documentElement?.lang || 'de') + ' von 10');
  else if (project.kind === 'github' && !project.missing.length) add('info', 'Keine Angaben zur Pflege des Projekts bekannt.');
  if (project.missing?.length) add('warn', 'Nicht alle Dienste haben geantwortet.');
  return list;
}
function links(project) {
  const out = [];
  if (project.kind === 'npm' && project.version) {
    if (project.malware?.length || project.holes?.length) out.push(['OSV', 'https://osv.dev/list?ecosystem=npm&q=' + encodeURIComponent(project.name)]);
    out.push(['deps.dev', 'https://deps.dev/npm/' + encodeURIComponent(project.name) + '/' + encodeURIComponent(project.version)]);
  }
  if (project.repo) out.push(['GitHub', 'https://github.com/' + project.repo]);
  return out;
}
function anchor(label, href) {
  const a = node('a', 'check-link', label + ' ↗');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

// The first npm package that was loaded in another version than the one looked up.
export function otherVersion(projects, files) {
  for (const { source, version } of files) {
    const key = projectKeys(source).at(-1);
    const found = (projects || []).filter((project) => project.kind === 'npm' && 'npm:' + project.name.toLowerCase() === key);
    if (version && found.length && !found.some((project) => project.version === version)) return found[0].name + ' ' + version;
  }
  return null;
}

// files: [{ source, version?, hash? }], the main file first. Afterwards "projects"
// of the element holds what was looked up.
export function checkView(files) {
  const box = node('div', 'check'), button = node('button', 'win-btn', 'Prüfen lassen'), result = node('div');
  button.type = 'button';
  result.setAttribute('role', 'status');
  // Nothing loaded yet: the newest version is looked up, which may change until then.
  const early = !files[0].hash;
  button.onclick = async () => {
    button.disabled = true;
    result.replaceChildren(node('p', 'check-note', 'Frage öffentliche Dienste …'));
    try {
      const query = new URLSearchParams();
      for (const { source, version } of files) {
        query.append('source', source);
        query.append('version', version || '');
      }
      const answer = await persist(async () => (await fetch('/api/check?' + query, { headers: { 'X-Desktop-Import': '1' }, cache: 'no-store' })).text());
      let found = {};
      try { found = JSON.parse(answer); } catch { /* reported below */ }
      const { projects, skipped, error } = found;
      if (!projects) throw new Error(error || 'Die Prüfung ist gerade nicht möglich.');
      box.projects = projects;
      result.replaceChildren(...projects.map((project) => {
        const part = node('section', 'check-project'), title = node('b', '', project.name + (project.version ? ' ' + project.version : '')), list = node('ul');
        title.translate = false;
        list.append(...findings(project).map(([state, text]) => node('li', 'is-' + state, text)));
        part.append(title, list, ...links(project).map(([label, href]) => anchor(label, href)));
        return part;
      }));
      if (early) result.prepend(node('p', 'check-note', 'Vorläufige Prüfung der neuesten Version. Geladen ist noch nichts.'));
      if (skipped?.length) result.append(node('p', 'check-note', 'Nicht geprüfte Bestandteile: ' + skipped.join(', ')));
      const hash = files[0].hash;
      if (hash) result.append(anchor('Hauptdatei bei VirusTotal nachsehen', 'https://www.virustotal.com/gui/file/' + hash));
      result.append(node('p', 'check-note', 'Quellen: OSV, deps.dev und OpenSSF Scorecard. Das ist ein Hinweis, keine Garantie. Neue Schadsoftware kennt dort oft noch niemand.'));
    } catch (error) {
      result.replaceChildren(node('p', 'check-note is-bad', navigator.onLine ? error.message : 'Die Prüfung braucht Internet.'));
    } finally {
      button.disabled = false;
    }
  };
  box.append(button, result);
  return box;
}
export const filesOf = (entry) => {
  const guide = entry.recipe || entry;
  const parts = entry.hash ? Object.values(entry.parts || {}) : Object.values(guide.parts || {}).map((source) => ({ source }));
  return [{ source: entry.source, version: entry.version, hash: entry.hash }, ...parts];
};
