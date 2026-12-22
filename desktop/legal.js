import { spaceLabel } from './storage.js';
import { formatBytes } from './apps.js';
import { getStorageEstimate } from './opfs.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function externalLink(href, text) {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = text;
  return a;
}

export function renderLegalApp(container, ctx, initialTab = 'impressum') {
  const shell = el('div', 'legal-shell');

  const tablist = el('div', 'legal-tablist');
  tablist.setAttribute('focusgroup', 'tablist nomemory');
  tablist.setAttribute('aria-label', 'Rechtliche Informationen und Lizenzen');

  const tabsMeta = [
    { id: 'impressum', label: 'Impressum (§ 5 DDG)' },
    { id: 'privacy', label: 'Datenschutz (DSGVO / TDDDG)' },
    { id: 'licenses', label: 'Lizenzen, Marken & Haftung' },
  ];

  const tabButtons = new Map();
  const panels = new Map();

  function selectTab(tabId, { focus = false } = {}) {
    for (const meta of tabsMeta) {
      const btn = tabButtons.get(meta.id);
      const panel = panels.get(meta.id);
      const active = meta.id === tabId;
      btn.setAttribute('aria-selected', String(active));
      btn.toggleAttribute('focusgroupstart', active);
      if (active) {
        panel.removeAttribute('hidden');
        panel.tabIndex = 0;
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.removeAttribute('tabindex');
      }
      if (!('focusGroup' in HTMLElement.prototype)) {
        btn.setAttribute('role', 'tab');
        btn.tabIndex = active ? 0 : -1;
      }
    }
    if (focus) {
      const activeBtn = tabButtons.get(tabId);
      activeBtn?.focus();
      activeBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  for (const meta of tabsMeta) {
    const btn = el('button', 'legal-tab', meta.label);
    btn.type = 'button';
    btn.id = `legal-tab-${meta.id}`;
    btn.setAttribute('aria-selected', String(meta.id === initialTab));
    if (meta.id === initialTab) btn.setAttribute('focusgroupstart', '');
    btn.addEventListener('click', () => selectTab(meta.id));
    if ('focusGroup' in HTMLElement.prototype) {
      btn.addEventListener('focus', () => selectTab(meta.id));
    }
    tabButtons.set(meta.id, btn);
    tablist.appendChild(btn);

    const panel = el('div', 'legal-panel');
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', btn.id);
    if (meta.id !== initialTab) panel.setAttribute('hidden', 'until-found');
    else panel.tabIndex = 0;
    panel.addEventListener('beforematch', () => selectTab(meta.id));
    panels.set(meta.id, panel);
  }

  // Fallback keyboard navigation for browsers without native focusgroup
  if (!('focusGroup' in HTMLElement.prototype)) {
    tablist.setAttribute('role', 'tablist');
    tablist.addEventListener('keydown', (e) => {
      const ids = tabsMeta.map((m) => m.id);
      const curId = ids.find((id) => tabButtons.get(id) === document.activeElement);
      if (!curId) return;
      const idx = ids.indexOf(curId);
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % ids.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + ids.length) % ids.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = ids.length - 1;
      else return;
      e.preventDefault();
      selectTab(ids[nextIdx], { focus: true });
    });
  }

  // --------------------------------------------------------------------------
  // Tab 1: Impressum (§ 5 DDG / § 18 MStV)
  // --------------------------------------------------------------------------
  const impInner = el('div', 'legal-panel-inner');
  const impHeading = el('h2', null, 'Impressum (Angaben gemäß § 5 DDG)');
  const impWarn = el('div', 'legal-banner-warn');
  impWarn.hidden = true;
  const impDl = el('dl', 'legal-dl');
  const impBrandNote = el('div', 'legal-callout');
  impBrandNote.append(
    el('strong', null, 'Unabhängigkeits- & Markenhinweis'),
    el(
      'p',
      null,
      'Dieser Browser-Desktop ist ein unabhängiges Vorführprojekt von K-LANI. Es handelt sich um kein offizielles Angebot und es besteht keinerlei Partnerschaft, Sponsoring, Unterstützung oder Zertifizierung durch das ArtCraft Team / Learning Machines LLC, AlienTech Software, Tangency Labs oder Microsoft.',
    ),
  );
  impInner.append(impHeading, impWarn, impDl, impBrandNote);
  panels.get('impressum').appendChild(impInner);

  // --------------------------------------------------------------------------
  // Tab 2: Datenschutzerklärung (DSGVO / TDDDG)
  // --------------------------------------------------------------------------
  const privInner = el('div', 'legal-panel-inner');
  privInner.appendChild(el('h2', null, 'Datenschutzerklärung (DSGVO & TDDDG)'));

  const privSummary = el('div', 'legal-callout');
  privSummary.append(
    el('strong', null, 'Lokale Daten und geschützter Zugang'),
    el(
      'p',
      null,
      'Cloudflare Turnstile schützt die Anmeldung. Das technisch notwendige Cookie __Host-desktop hält die Sitzung bis zu vier Stunden offen. Beim Abmelden bleiben lokal gespeicherte Dateien und Apps im Browserprofil erhalten.',
    ),
  );
  const voiceInfo = el('p','muted-line');
  voiceInfo.append('Bei Nutzung der optionalen Browser-Spracherkennung in Chrome kann Google die Audiodaten verarbeiten. ',externalLink('https://policies.google.com/privacy?hl=de','Datenschutzerklärung von Google'));
  privSummary.append(voiceInfo);
  privInner.appendChild(privSummary);

  const privSections = [
    {
      title: '1. Verantwortlicher',
      body: 'Verantwortlich für die Datenverarbeitung auf dieser Webseite ist der im Tab „Impressum (§ 5 DDG)“ genannte Betreiber (Art. 4 Nr. 7 DSGVO).',
    },
    {
      title: '2. Server-Logfiles beim Aufruf der Seite (Art. 6 Abs. 1 lit. f DSGVO)',
      body: 'Wird vom Server geladen…',
      id: 'privacy-hosting-note',
    },
    {
      title: '3. Lokale Speicherung im Browser (§ 25 Abs. 2 Nr. 2 TDDDG)',
      body:
        'Die Anwendung nutzt den lokalen Speicher deines Browsers für folgende Funktionen.\n' +
        '• Origin Private File System (OPFS): Speichert ausschließlich lokal auf deinem Gerät Versions- und Prüfsummen-Angaben zu installierten Craft-Apps („craft-meta“), installierte Erweiterungen („desktop-extras“), deinen lokalen Beispiel-/Arbeitsordner („workspace“) sowie ein selbst gewähltes Hintergrundbild. Schaltest du für Dateien oder Ordner frühere Versionen ein, liegen auch diese dort („versions“), bis du sie löschst.\n' +
        '• Craft-Apps laufen auf einer eigenen Adresse (craft.apps.k-lani.com), getrennt vom Desktop und deinen Dateien. Dort speichert dein Browser die installierten Pakete („craft-apps“) und was die Apps selbst ablegen, etwa Einstellungen. Eine App erhält nur Dateien, die du mit ihr öffnest.\n' +
        '• Service Worker (/sw.js): Hält den Desktop für den Start ohne Internet bereit. Auf der Adresse der Craft-Apps liefert er die installierten Pakete aus dem Speicher deines Browsers, ohne Dokumente an einen Server zu übertragen.\n' +
        '• Offline-Kopie (Cache Storage): Hält die Dateien des Desktops selbst bereit, damit er auch ohne Internet startet, auch nach Ablauf der Sitzung. „Sperren“ löscht diese Kopie. Den Start ohne Internet erlaubt dann erst eine neue Anmeldung.\n' +
        '• Optionale WebMCP-Schnittstelle (document.modelContext), standardmäßig ausgeschaltet: Erst wenn du sie im Zugriffsbereich einschaltest und dein Browser WebMCP unterstützt, werden Desktop- und installierte App-Befehle ausschließlich lokal im Browser für deinen KI-Agenten registriert und Versionsfähigkeiten lokal in „craft-meta/webmcp-capabilities.json“ zwischengespeichert.\n' +
        '• Arbeitsordner: Wenn du einen Ordner verbindest, merkt sich der Browser in IndexedDB den Verweis auf den Ordner. Öffnen und Speichern ändern die Originaldateien auf dem Gerät. „Trennen“ entfernt den Verweis, die Dateien bleiben auf dem Gerät. Gibt es zu Dateien des Ordners frühere Versionen, bleibt ein Verweis ohne Zugriffsrecht, bis du die Versionen löschst. Zugriffsrechte kannst du zusätzlich in den Website-Einstellungen widerrufen.\n' +
        '• Sicherung: „Sicherung herunterladen“ erstellt auf deinem Gerät eine unverschlüsselte ZIP-Datei mit deinen Dateien, früheren Versionen, eigenen Programmen und Einstellungen. Sie wird nicht an einen Server übertragen. Im LocalStorage bleibt nur der Zeitpunkt der letzten Sicherung.\n' +
        '• K-LANI Link ist optional. Beim Verbinden ruft der lokale Adapter die Modellliste ab. Erst mit „Entwurf erstellen“ geht der eingegebene Auftrag über k-lani-link an den gewählten Modellrechner. In K-LANI Code erhält das Modell auch die Beschreibung der erlaubten Befehle und die IDs aus dem Katalog. Bei der Codebearbeitung wird der markierte Quelltext oder die aktive Datei nur bei gesetztem Häkchen angehängt. Dessen Betreiber kann den Inhalt verarbeiten. Bitte prüfe vorab, wem du vertraust. Der Desktop sendet keine Dokumente automatisch. Der Einmalcode gilt fünf Minuten und der Verbindungszugang bis zu einer Stunde.\n' +
        '• Eigene Programme werden als TypeScript-Quelltext im Browserprofil gespeichert. Das Entfernen unter „Apps“ löscht die gespeicherte Programmversion. Separat gespeicherte Dateien bleiben erhalten.\n' +
        '• Spracheingabe ist freiwillig. Im lokalen Modus verarbeitet dein Gerät die Sprache. Für Deutsch kann ein Sprachpaket nötig sein. Im optionalen Browsermodus kann dein Browser deine Stimme und Äußerungen bereits während der Aufnahme zur Verarbeitung an seinen Anbieter senden, bei Chrome etwa an Google. Das geschieht nur nach deiner gesonderten Bestätigung für die jeweilige Aufnahme. Du kannst die Aufnahme jederzeit stoppen. Für die Verarbeitung durch den jeweiligen Anbieter gelten dessen Datenschutzhinweise. Der Desktop speichert kein Audio. Im Direktdiktat landet der erkannte Text sofort im aktiven Textfeld oder Dokument und kann automatisch gespeichert werden. Im Vorschaumodus wird Text erst nach Bestätigung eingefügt. Die Mikrofonberechtigung lässt sich in den Website-Einstellungen widerrufen.\n' +
        '• LocalStorage enthält die Sprache des Desktops (beim ersten Besuch aus der Browsersprache übernommen, sonst Englisch), die Wahl der Spracherkennung, die Darstellungseinstellungen samt Hintergrund, die Auswahl in der Leiste, gemerkte Programme für Dateitypen, eine Kopie der öffentlichen Programmliste, nach „Sperren“ bis zur bestätigten Abmeldung einen Merker dafür, App-Einstellungen und pro App bis zu zwölf zuletzt verwendete Dateinamen mit relativen Ordnern. „Liste leeren“ entfernt den Verlauf des Desktops. Die Dateien bleiben erhalten.\n' +
        'Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs. 1 lit. b / f DSGVO (technisch zwingend erforderlich für den lokalen Betrieb; keine Profilbildung durch den Desktop).',
    },
    {
      title: '4. Aktiver Download von GitHub-Releases & externe Links',
      body:
        'Cloudflare liefert den Katalog und die App-Symbole aus. Bei der Installation einer Craft-App oder bei der Updateprüfung ruft ein Cloudflare Worker die offiziellen Pakete oder Versionsdaten von GitHub ab. Beim Öffnen von „Alle Apps“ oder des App-Centers und, wenn Programme installiert sind, beim Start holt er, höchstens alle zehn Minuten, die Programmliste von GitHub, bei Installation und Updateprüfung die gewählten Programme von GitHub, npm, jsDelivr oder esm.sh. Dein Browser prüft den SHA-256-Wert des Downloads vor der Installation. Dein Browser baut dabei keine direkte Verbindung zu GitHub auf. Erst wenn du bewusst auf einen externen Link (z. B. „GitHub-Repository öffnen“) klickst, öffnet dein Browser die jeweilige Drittseite in einem neuen Tab. Beim Start fragt der Worker außerdem bei GitHub nach den aktuellen Browser-Versionen, der Vergleich mit deinem Browser geschieht nur auf deinem Gerät. Wenn du auf „Prüfen lassen“ klickst, fragt er OSV, deps.dev (beide von Google) und npm nach Name und Version des Programms. Angaben über dich oder deinen Browser gibt er dabei nicht weiter. Der Link zu VirusTotal öffnet deren Seite mit der Prüfsumme der Datei erst, wenn du ihn anklickst.',
    },
    {
      title: '5. Deine Rechte & sofortige Löschung lokaler Browserdaten',
      body:
        'Du hast nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20), Widerspruch (Art. 21) sowie Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO). Alle lokal in diesem Browser gespeicherten Daten kannst du jederzeit selbst per Klick vollständig entfernen:',
    },
  ];

  let hostingNotePara = null;
  for (const sec of privSections) {
    privInner.appendChild(el('h3', null, sec.title));
    const p = el('p', 'legal-preline', sec.body);
    if (sec.id === 'privacy-hosting-note') hostingNotePara = p;
    privInner.appendChild(p);
  }

  const storageStatus = el('p', 'muted-line', 'Aktuelle lokale Browser-Nutzung wird ermittelt…');
  const actionsRow = el('div', 'legal-actions-row');
  const clearAllBtn = el('button', 'win-btn win-btn-danger', 'Alle lokalen Browserdaten (Dateien, Programme, Einstellungen) sofort löschen');
  clearAllBtn.type = 'button';
  clearAllBtn.addEventListener('click', async () => {
    const ok = await ctx.askConfirmDialog(
      'Alle lokalen Browserdaten löschen?',
      'Dadurch werden alle installierten Craft-Apps samt ihrer eigenen Einstellungen, deine OPFS-Arbeitsbereichsdateien samt früheren Versionen, der Release-Cache und alle Einstellungen des Desktops aus diesem Browser gelöscht.',
    );
    if (!ok) return;
    await ctx.eraseAllBrowserData();
    const est = await getStorageEstimate();
    storageStatus.textContent = 'Lokale Daten gelöscht · '+spaceLabel(est);
  });
  actionsRow.appendChild(clearAllBtn);
  privInner.append(storageStatus, actionsRow);
  panels.get('privacy').appendChild(privInner);

  // --------------------------------------------------------------------------
  // Tab 3: Open-Source-Lizenzen, Marken & Haftung
  // --------------------------------------------------------------------------
  const licInner = el('div', 'legal-panel-inner');
  licInner.appendChild(el('h2', null, 'Open-Source-Lizenzen, Marken & Haftung'));
  const ownLicense = el('p');
  ownLicense.append('Made with Marvin Kalani\'s ', externalLink('https://desktop.k-lani.com/', 'desktop.k-lani.com'), ' · ',
    externalLink('https://github.com/MarvKalani/k-lani-desktop/blob/main/LICENSE', 'Apache License 2.0'), ' · ',
    externalLink('https://github.com/MarvKalani/k-lani-desktop/blob/main/NOTICE', 'NOTICE'));
  const asIs = el('div', 'legal-callout');
  asIs.append(el('strong', null, 'Ohne Gewähr („AS IS“)'), el('p', null,
    'Diese kostenlose Webseite, der Desktop und die Installationsanleitungen werden so bereitgestellt, wie sie sind. Du nutzt sie auf eigenes Risiko. Es gibt keine Zusage, dass sie fehlerfrei, verfügbar oder für einen bestimmten Zweck geeignet sind. Installierte Programme stammen von ihren jeweiligen Anbietern, deren Inhalte prüft K-LANI nicht. Halte von wichtigen Dateien eine Sicherung.'), el('p', null,
    'Soweit gesetzlich zulässig, ist die Haftung für Schäden ausgeschlossen, auch für verlorene Daten. Unberührt bleibt die Haftung bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit sowie nach dem Produkthaftungsgesetz.'));
  licInner.append(ownLicense, asIs);
  licInner.appendChild(
    el(
      'p',
      'legal-preline',
      '• Die bereitgestellten WebAssembly-Anwendungen sind eigenständige Open-Source-Drittprojekte (überwiegend dual-lizenziert unter MIT License oder Apache License 2.0).\n' +
        '• Der Desktop prüft die heruntergeladenen Originalarchive per SHA-256. Bei der Ausführung ergänzt der Desktop die HTML-Seite um lokale Funktionen, darunter den Dateiverlauf und die Anpassung von Community-Links. Die gespeicherten WASM-Dateien bleiben unverändert. Eingebettete Drittkomponenten (z. B. Schriftarten unter SIL Open Font License, Wörterbücher, Einzelbibliotheken) sind in den jeweiligen Upstream-Dateien NOTICE und ATTRIBUTION.md ausgewiesen.\n' +
        '• Marken & Icons: Produkt- und Projektnamen gehören den jeweiligen Urhebern bzw. dem ArtCraft Team (docs/brand/LICENSE-brand.txt). Die verwendeten App-Icons stammen unverändert aus storytold/craft-launcher-assets (MIT OR Apache-2.0 bzw. MIT für NoteCraft); das nicht unter MIT/Apache-2.0 stehende Raben-Icon von „Craft Anything“ wird nicht verwendet, sondern durch ein eigenes neutrales SVG ersetzt.',
    ),
  );

  const localAttrNote = el('p', 'muted-line');
  localAttrNote.append(
    document.createTextNode('Lokale Upstream-Lizenzdokumentation im Paket: '),
    externalLink('./assets/app-icons/ICON-LICENSES.txt', 'Lizenzen der 21 App-Symbole'),
    document.createTextNode(' · '),
    externalLink('./assets/app-icons/UPSTREAM-ATTRIBUTION.md', 'Herkunft der Symbole'),
    document.createTextNode(' · '),
    externalLink('./assets/program-logos/ATTRIBUTION.md', 'Programmlogos · Quellen und Lizenzen'),
    document.createTextNode(' · '),
    externalLink('./assets/app-icons/LICENSE-NoteCraft-Icon.txt', 'LICENSE-NoteCraft-Icon.txt'),
    document.createTextNode(' · '),
    externalLink('./assets/LICENSE-Inter.txt', 'Inter (SIL Open Font License)'),
  );
  licInner.appendChild(localAttrNote);
  const noteLicenses = el('p','muted-line','NoteCraft 0.0.37 · ');
  for(const name of ['LICENSE-MIT','LICENSE-APACHE','NOTICE','ATTRIBUTION.md']){
    if(noteLicenses.children.length) noteLicenses.append(' · ');
    noteLicenses.append(externalLink('./assets/licenses/notecraft-0.0.37/'+name+'.txt',name));
  }
  licInner.append(noteLicenses);

  const tableWrap = el('div', 'legal-table-wrap');
  const table = el('table', 'win-table');
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const h of ['Anwendung', 'Lizenz', 'Repository & Upstream-Hinweise']) {
    const th = el('th', null, h);
    th.scope = 'col';
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  const tbody = document.createElement('tbody');
  const installed = ctx.getInstalledMap();
  for (const app of ctx.getCatalog()) {
    const tr = document.createElement('tr');
    const tdApp = el('td', null, app.name);
    const tdLic = el('td', null, app.license || 'MIT OR Apache-2.0');
    const tdLinks = el('td', 'legal-links-cell');
    const version=encodeURIComponent(installed[app.id]?.installedTag || 'main');
    tdLinks.append(
      externalLink(`https://github.com/${app.repo}`, app.repo),
      document.createTextNode(' · '),
      externalLink(`https://github.com/${app.repo}/blob/${version}/LICENSE-MIT`, 'MIT'),
      document.createTextNode(' · '),
      externalLink(`https://github.com/${app.repo}/blob/${version}/NOTICE`, 'NOTICE'),
      document.createTextNode(' · '),
      externalLink(`https://github.com/${app.repo}/blob/${version}/LICENSE-APACHE`, 'Apache-2.0'),
    );
    tr.append(tdApp, tdLic, tdLinks);
    tbody.appendChild(tr);
  }
  table.append(thead, tbody);
  tableWrap.appendChild(table);
  licInner.appendChild(tableWrap);
  panels.get('licenses').appendChild(licInner);

  for (const panel of panels.values()) panel.translate = false;
  const note = el('p', 'legal-language muted-line', 'Die Rechtstexte gelten in der deutschen Fassung.');
  shell.append(tablist, note, panels.get('impressum'), panels.get('privacy'), panels.get('licenses'));
  container.replaceChildren(shell);

  // Load dynamic site-info & current OPFS estimate
  (async () => {
    try {
      const resp = await fetch('/api/site-info', { signal: AbortSignal.timeout(8_000) });
      if (resp.ok) {
        const info = await resp.json();
        if (!info.configured) {
          impWarn.hidden = false;
          impWarn.textContent =
            'Hinweis für den Betreiber: Es sind noch Platzhalter hinterlegt. Bitte vor dem Live-Gang auf ' +
            `${info.domain} eine site-config.json (siehe site-config.example.json) oder die Umgebungsvariablen IMPRESSUM_* setzen.`;
        }
        const imp = info.impressum || {};
        const rows = [
          ['Diensteanbieter', imp.name],
          imp.representative ? ['Vertretungsberechtigt', imp.representative] : null,
          ['Anschrift', [imp.street, imp.city, imp.country].filter(Boolean).join(', ')],
          ['E-Mail', imp.email],
          imp.phone ? ['Telefon', imp.phone] : null,
          imp.vatId ? ['USt-IdNr.', imp.vatId] : null,
          imp.responsibleMStV ? ['Verantwortlich (§ 18 Abs. 2 MStV)', imp.responsibleMStV] : null,
          ['Domain / Instanz', info.domain],
        ].filter(Boolean);

        const dlNodes = [];
        for (const [k, v] of rows) {
          dlNodes.push(el('dt', null, k), el('dd', null, v));
        }
        impDl.replaceChildren(...dlNodes);
        if (hostingNotePara && info.privacy?.hostingNote) {
          hostingNotePara.textContent = info.privacy.hostingNote;
        }
      }
    } catch {
      // Keep graceful static fallback if offline
    }
    const est = await getStorageEstimate();
    storageStatus.textContent = spaceLabel(est);
  })();

  return { selectTab };
}
