// The authenticated HTML already contains the launcher buttons. Remember an
// early click while the module graph is loading, without starting an install.
(() => {
  // One-time move of settings saved under the former platform name.
  try {
    for (const name of ['clock', 'voice-engine', 'recent-v1']) {
      const old = localStorage.getItem('craft-' + name);
      if (old === null) continue;
      if (localStorage.getItem('desktop-' + name) === null) localStorage.setItem('desktop-' + name, old);
      localStorage.removeItem('craft-' + name);
    }
  } catch {
    // storage may be blocked
  }
  // Same choice as in i18n.js. Wait for the texts instead of flashing German.
  const root = document.documentElement;
  const known = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };
  let language = null;
  try {
    language = localStorage.getItem('desktop-language');
  } catch {
    // storage may be blocked
  }
  if (!Object.hasOwn(known, language ?? ''))
    language = [...(navigator.languages || []), navigator.language].filter(Boolean).map((tag) => String(tag).slice(0, 2).toLowerCase()).find((code) => Object.hasOwn(known, code)) || 'en';
  if (language !== 'de') {
    root.dataset.translating = '';
    setTimeout(() => delete root.dataset.translating, 2500);
  }
  const now = new Date();
  const time = now.toLocaleTimeString(known[language], { hour: '2-digit', minute: '2-digit' });
  for (const id of ['clock-time', 'tray-time']) document.getElementById(id).textContent = time;
  document.getElementById('clock-date').textContent = now.toLocaleDateString(known[language], { dateStyle: 'full' });
  document.getElementById('tray-date').textContent = now.toLocaleDateString(known[language], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  document.getElementById('clock').hidden = localStorage.getItem('desktop-clock') === 'off';
  const theme = localStorage.getItem('klani-desktop-theme');
  if (theme && theme !== 'system') document.documentElement.dataset.theme = theme;
  // Own programs replace the suggestions in the dock; do not flash the latter.
  if (localStorage.getItem('desktop-dock') === 'own') root.dataset.dock = 'own';
  // Symbols chosen by the user, see own-icons.js.
  try {
    const own = JSON.parse(localStorage.getItem('desktop-icons')) || {};
    for (const button of document.querySelectorAll('#desktop-icons button')) {
      const url = Object.hasOwn(own, button.dataset.appId) && own[button.dataset.appId];
      if (/^data:image\/(?:webp|png);base64,/.test(url)) button.querySelector('img').src = url;
    }
  } catch {
    // storage may be blocked
  }
  // Locked, but not yet logged out at the server, see session.js.
  if (localStorage.getItem('desktop-locked') !== null) root.dataset.locked = '';
  const notice = document.getElementById('boot-notice');
  function earlyClick(event) {
    const button = event.target.closest(
      'button[data-app-id],button[data-open],#voice-trigger,#voice-options,#ai-trigger,#logout',
    );
    if (!button) return;
    document.body.dataset.pending = button.dataset.appId || button.dataset.open || button.id;
    notice.textContent =
      (button.getAttribute('aria-label') || button.textContent.trim() || 'Desktop') + ' wird vorbereitet …';
    notice.hidden = false;
  }
  document.addEventListener('click', earlyClick);
  document.addEventListener('desktop-ready', () => document.removeEventListener('click', earlyClick), { once: true });
})();
