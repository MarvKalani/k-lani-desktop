// Runs before the app in its own frame. Keep the verified package in OPFS unchanged.
(() => {
  const app = location.pathname.split('/')[2];
  const discord = (value) => {
    try {
      return /(^|\.)(discord\.gg|discord(app)?\.com|discord\.me)$/i.test(new URL(value, location.href).hostname);
    } catch {
      return false;
    }
  };
  const open = window.open.bind(window);
  window.open = (url, ...args) => (discord(url) ? null : open(url, ...args));
  document.addEventListener(
    'click',
    (e) => {
      if (discord(e.target.closest?.('a')?.href)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  function hideLinks(node) {
    if (node.nodeType !== 1) return;
    if (node.matches('a[href]') && discord(node.href)) node.hidden = true;
    for (const a of node.querySelectorAll('a[href]')) if (discord(a.href)) a.hidden = true;
  }
  new MutationObserver((records) => {
    for (const r of records) for (const node of r.addedNodes) hideLinks(node);
  }).observe(document, { subtree: true, childList: true });
  try {
    if (app === 'solidcraft') {
      const prefs = JSON.parse(localStorage.getItem('solidcraft.prefs') || '{}');
      prefs.preferences ||= {};
      if (prefs.preferences.show_discord_button !== false) {
        prefs.preferences.show_discord_button = false;
        localStorage.setItem('solidcraft.prefs', JSON.stringify(prefs));
      }
    }
    const key = app + '/config.toml';
    const current = localStorage.getItem(key);
    if (current) {
      const updated = current.replace(/^(showDiscord|showCommunity)\s*=\s*true\s*$/gm, '$1 = false');
      if (current !== updated) localStorage.setItem(key, updated);
    } else if (app === 'wordcraft' && !localStorage.getItem('wordcraft.ui')) {
      localStorage.setItem(key, 'schema_version = 1\nshowDiscord = false\n');
    }
    for (const key of [app + '.ui', app + '.prefs']) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const updated = raw.replace(
        /("(?:showDiscord|showCommunity|show_discord|showDiscordButton|show_discord_button)"\s*:\s*)true/g,
        '$1false',
      );
      if (raw !== updated) localStorage.setItem(key, updated);
    }
  } catch {
    /* Optional display preferences are not required to run an app. */
  }
})();
