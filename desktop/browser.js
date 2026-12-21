// Is this browser up to date? The sandbox around installed programs is only as
// good as the browser. Current versions come from Mozilla's compatibility data.
const DAY = 24 * 3600 * 1000;

// "brands" is navigator.userAgentData.brands, missing in Firefox and Safari.
export function detectBrowser(ua, brands = [], mobile = /Mobi|Android/.test(ua)) {
  const brand = (name) => brands.find((b) => b.brand === name)?.version;
  const from = (pattern) => ua.match(pattern)?.[1];
  // Chrome, Firefox and Edge on iPhone and iPad run on the engine of the system.
  if (/CriOS|FxiOS|EdgiOS|OPT\//.test(ua)) return null;
  const known = [
    ['Edge', mobile ? null : 'edge', brand('Microsoft Edge') || from(/Edg\/(\d+)/)],
    ['Opera', mobile ? null : 'opera', brand('Opera') || from(/OPR\/(\d+)/)],
    ['Samsung Internet', 'samsunginternet_android', brand('Samsung Internet') || from(/SamsungBrowser\/(\d+(?:\.\d+)?)/)],
    ['Brave', mobile ? 'chrome_android' : 'chrome', brand('Brave')],
    ['Chrome', mobile ? 'chrome_android' : 'chrome', brand('Google Chrome') || (!brands.length && from(/Chrome\/(\d+)/))],
    ['Firefox', mobile ? 'firefox_android' : 'firefox', from(/Firefox\/(\d+)/)],
    ['Safari', /iPhone|iPad/.test(ua) ? 'safari_ios' : 'safari', !/Chrome|Android/.test(ua) && from(/Version\/(\d+(?:\.\d+)?)[\d.]* (?:Mobile\/\w+ )?Safari/)],
  ].find(([, , version]) => version);
  return known ? { name: known[0], key: known[1], version: known[2] } : null;
}
const parts = (version) => version.split('.').map(Number);
function compare(a, b) {
  const [x, y] = [parts(a), parts(b)];
  return x[0] - y[0] || (x[1] || 0) - (y[1] || 0);
}
// "current", "new" (the next version only just appeared), "old" or null (unknown).
export function judgeBrowser(browser, releases, now = Date.now()) {
  const release = browser?.key && releases?.[browser.key];
  if (!release) return null;
  if (compare(browser.version, release.version) >= 0) return 'current';
  if (release.esr?.some((version) => parts(version)[0] === parts(browser.version)[0])) return 'current';
  const fresh = now - Date.parse(release.date) < 14 * DAY;
  return fresh && release.previous && compare(browser.version, release.previous) >= 0 ? 'new' : 'old';
}
const HOW = {
  Chrome: 'Menü mit den drei Punkten, dann „Hilfe“ und „Über Google Chrome“.',
  Edge: 'Menü mit den drei Punkten, dann „Hilfe und Feedback“ und „Infos zu Microsoft Edge“.',
  Firefox: 'Menü mit den drei Strichen, dann „Hilfe“ und „Über Firefox“.',
};
function how(browser) {
  if (browser.key === 'safari_ios') return 'Einstellungen des Geräts, dann „Allgemein“ und „Softwareupdate“.';
  if (browser.key === 'safari') return 'Systemeinstellungen, dann „Allgemein“ und „Softwareupdate“.';
  if (browser.key?.endsWith('_android')) return 'Im App-Store des Geräts nach einem Update suchen.';
  return HOW[browser.name] || 'Öffne im Menü des Browsers die Informationen über den Browser.';
}

// { name, version, state, latest, how }; asked once per visit, null if unknown.
let asked;
export function browserState() {
  return asked ??= (async () => {
    const browser = detectBrowser(navigator.userAgent, navigator.userAgentData?.brands, navigator.userAgentData?.mobile);
    if (!browser) return null;
    const response = await fetch('/api/browsers', { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const releases = await response.json(), state = judgeBrowser(browser, releases);
    return state && { ...browser, state, latest: releases[browser.key].version, how: how(browser) };
  })().catch(() => { asked = null; return null; });
}
