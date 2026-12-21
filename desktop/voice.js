import { dictationTarget, readSpeech } from './dictation.js';
import { fieldTarget } from './field-target.js';
import { locale, t } from './i18n.js';
// Browser-managed recognition requires an explicit confirmation for every start.
const spoken = () => ({ langs: [locale()], processLocally: true });
const normalized = (text) =>
  text
    .trim()
    .toLocaleLowerCase()
    .replace(/[.!?]+$/, '')
    .replace(/[\s-]/g, '');

const desktopCommands = new Set(
  ['Desktop zeigen', 'Schreibtisch zeigen', 'Alle Fenster minimieren', 'Show desktop', 'Minimize all windows',
    'Afficher le bureau', 'Réduire toutes les fenêtres', 'Mostrar el escritorio', 'Minimizar todas las ventanas'].map(normalized),
);

export function matchCommand(text, programs) {
  const cmd = normalized(text);
  if (desktopCommands.has(cmd))
    return { action: 'desktop', label: 'Alle Fenster minimieren' };
  const verb =
    cmd.match(/^(?:öffne|starte|zeige|open|start|launch|show|ouvrir|ouvre|ouvrez|démarrer|démarre|lancer|lance|abrir|abre|iniciar|inicia)(.+)$/) ||
    cmd.match(/^(.+?)(?:öffnen|starten)$/);
  if (!verb) return null;
  const name = verb[1] === 'rechner' ? 'taschenrechner' : verb[1];
  const program = programs.find((p) => normalized(p.name) === name || normalized(t(p.name)) === name);
  return program ? { action: 'open', id: program.id, label: t(program.name) + ' öffnen' } : null;
}

export function setupVoice({ state, systems, launchSystemApp, launchCraftApp, focusWindow }) {
  const part = (id) => document.getElementById('voice-' + id);
  const dialog = document.getElementById('voice');
  const preview = part('preview'),
    status = part('state'),
    apply = part('apply'),
    record = part('record'),
    pack = part('pack');
  const commands = part('command'),
    dictate = part('dictate'),
    destination = part('document');
  const engine = part('engine'),
    permission = part('permission');
  const nativeSpeech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const localSpeech = [window.SpeechRecognition, window.webkitSpeechRecognition].find(
    (Ctor) => typeof Ctor?.available === 'function' && 'processLocally' in Ctor.prototype,
  );
  engine.options[0].disabled = !localSpeech;
  engine.options[1].disabled = !nativeSpeech;
  let mode,
    session,
    timer,
    generation = 0,
    busy = false;
  const trigger = part('trigger'),
    options = part('options');
  const bar = document.getElementById('dictation-bar');
  const stopButton = document.getElementById('dictation-stop');
  const hint = document.getElementById('dictation-state');
  let direct = null,
    hideTimer,
    lastFieldEl = null;
  const preference = 'desktop-voice-engine';
  let preferred = localStorage.getItem(preference);
  function showBar(message, live = false) {
    clearTimeout(hideTimer);
    const parent = document.querySelector('dialog[open]') || document.body;
    if (bar.parentElement !== parent) parent.append(bar);
    bar.hidden = false;
    hint.textContent = message;
    stopButton.hidden = !live;
    bar.classList.toggle('is-live', live);
    if (bar.showPopover && !bar.matches(':popover-open')) bar.showPopover();
    if (!live)
      hideTimer = setTimeout(() => {
        bar.hidePopover?.();
        bar.hidden = true;
      }, 3500);
  }
  function finishDirect(message) {
    direct = null;
    trigger.setAttribute('aria-pressed', 'false');
    options.disabled = false;
    showBar(message);
  }
  function interrupt(message = 'Diktat abgebrochen.') {
    if (permission.open) permission.close();
    cancel();
    if (direct) finishDirect(message);
  }
  // An app could report a key nobody pressed: then recording needs a click in the desktop.
  async function toggleDirect(reported = false) {
    if (dialog.open || busy || permission.open) return;
    if (session) {
      start();
      return;
    }
    if (direct) {
      interrupt();
      return;
    }
    const field = dictationTarget(state, insert, lastFieldEl);
    if (!field) {
      showBar('Zuerst ein Textfeld oder WordCraft auswählen.');
      return;
    }
    if (!nativeSpeech) {
      showBar('Spracheingabe geht in diesem Browser nicht. Nutze Chrome, Edge, Safari oder auf dem iPad das Mikrofon der Tastatur.');
      return;
    }
    const request = (direct = { field, committed: 0, writes: Promise.resolve() });
    options.disabled = true;
    let localReady = false;
    if (preferred !== 'browser' && localSpeech) {
      try {
        localReady = (await localSpeech.available(spoken())) === 'available';
      } catch {}
    }
    if (direct !== request) return;
    if (!localReady && preferred === 'local') {
      finishDirect('Lokales Deutsch fehlt. Sprachpaket über den Pfeil am Mikrofon laden.');
      return;
    }
    if (localReady && reported) {
      finishDirect('Zum Diktieren in dieser App das Mikrofon anklicken.');
      return;
    }
    engine.value = localReady ? 'local' : 'browser';
    start();
  }
  function hotkey(event) {
    if (!event.isTrusted || event.isComposing) return;
    if (event.key === 'Escape' && direct && !permission.open) {
      event.preventDefault();
      event.stopImmediatePropagation();
      interrupt();
      return;
    }
    if (event.code !== 'Space' || !event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) toggleDirect();
  }
  const moved = () => interrupt('Schreibposition gewechselt. Diktat beendet.');
  window.addEventListener('keydown', hotkey, true);
  window.addEventListener('focusin', (event) => {
    if (fieldTarget(event.target)) lastFieldEl = event.target;
  }, true);
  // Craft apps report the same from their own address, see craft-host.js.
  for (const type of ['focusin', 'craft-focusin', 'craft-field'])
    window.addEventListener(type, () => {
      if (direct && session && !permission.open && !direct.field.valid()) moved();
    }, true);
  for (const type of ['pointerdown', 'craft-pointerdown'])
    window.addEventListener(type, (event) => {
      if (direct && !permission.open && !trigger.contains(event.target) && !bar.contains(event.target)) moved();
    }, true);
  window.addEventListener('craft-escape', () => { if (direct && !permission.open) interrupt(); });
  window.addEventListener('craft-voice-key', () => toggleDirect(true));
  for (const btn of [trigger, stopButton]) {
    let touchDown = null;
    let lastTouchAt = 0;
    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        touchDown = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    });
    btn.addEventListener('pointercancel', () => { touchDown = null; });
    btn.addEventListener('pointerup', (event) => {
      if (!touchDown || event.pointerId !== touchDown.id) return;
      const dist = Math.hypot(event.clientX - touchDown.x, event.clientY - touchDown.y);
      touchDown = null;
      if (event.isTrusted && dist <= 18) {
        lastTouchAt = performance.now();
        event.preventDefault();
        toggleDirect();
      }
    });
    btn.onclick = (e) => {
      if (performance.now() - lastTouchAt < 450) {
        e.preventDefault();
        return;
      }
      if (e.isTrusted) toggleDirect();
    };
  }
  function decline() {
    permission.close();
    if (direct) {
      direct.field.restore?.();
      finishDirect('Keine Aufnahme gestartet.');
    }
  }
  permission.addEventListener('cancel', (event) => {
    event.preventDefault();
    decline();
  });

  const target = () => state.windows.get(destination.value);
  const command = () =>
    matchCommand(preview.value, [...systems, ...state.catalog.filter((a) => state.installed[a.id])]);

  function update() {
    const writing = mode === 'dictate';
    const action = writing ? null : command();
    const current = target();
    apply.textContent = writing ? 'Einfügen' : 'Ausführen';
    apply.disabled = busy || !!session || !preview.value.trim() || !(writing ? current : action);
    part('effect').textContent = writing
      ? current
        ? 'Einfügen in „' + current.title + '“'
        : 'Öffne zuerst WordCraft oder Notizen.'
      : action?.label || (preview.value.trim() ? 'Unbekannter Befehl oder App nicht installiert.' : '');
    record.disabled = busy || (!session && writing && !current);
    record.textContent = session ? 'Aufnahme stoppen' : 'Aufnahme starten';
    record.classList.toggle('recording', !!session);
    for (const input of [commands, dictate, destination, preview, engine]) input.disabled = busy || !!session;
  }
  function select(next) {
    if (mode !== next) preview.value = '';
    mode = next;
    const writing = mode === 'dictate';
    commands.setAttribute('aria-pressed', String(!writing));
    dictate.setAttribute('aria-pressed', String(writing));
    destination.hidden = !writing || !destination.options.length;
    part('help').textContent = writing
      ? 'Nach Bestätigung wird der Text an der Schreibposition eingefügt. Ist in WordCraft kein Dokument geöffnet, entsteht ein neues.'
      : 'Zum Beispiel „Öffne Dateien“, „Starte WordCraft“ oder „Schreibtisch zeigen“. Es werden nur installierte Programme gestartet.';
    update();
  }

  async function check(install = false) {
    const seq = ++generation;
    record.hidden = pack.hidden = true;
    const local = engine.value === 'local';
    part('privacy').textContent = local
      ? 'Nur lokale Erkennung. Der Browser verarbeitet deine Stimme auf dem Gerät. Es gibt keinen automatischen Wechsel zum Onlinedienst.'
      : 'Dein Browser kann die Aufnahme an einen Onlinedienst senden, in Chrome ggf. an Google. Wir fragen vor jedem Start nach.';
    if (!nativeSpeech) {
      status.textContent = 'Spracheingabe geht in diesem Browser nicht. Nutze Chrome, Edge, Safari oder auf dem iPad das Mikrofon der Tastatur.';
      return;
    }
    if (!local) {
      record.hidden = false;
      status.textContent = 'Mikrofon aus · Kein lokales Sprachpaket nötig.';
      return;
    }
    const Speech = localSpeech;
    if (!Speech) {
      status.textContent = 'Auf diesem Gerät ist nur die Browser-Erkennung möglich.';
      return;
    }
    status.textContent = install ? 'Sprachpaket wird geladen …' : 'Prüfe das deutsche Sprachpaket …';
    try {
      if (install) await Speech.install(spoken());
      const state = await Speech.available(spoken());
      if (seq !== generation || !dialog.open) return;
      if (state === 'available') {
        record.hidden = false;
        status.textContent = 'Bereit. Das Mikrofon ist aus.';
      } else if ((state === 'downloadable' || state === 'downloading') && Speech.install) {
        status.textContent = 'Der Browser benötigt ein deutsches Sprachpaket. Beim Download bleibt das Mikrofon aus.';
        pack.hidden = false;
      } else status.textContent = 'Deutsch ist lokal nicht verfügbar. Du kannst oben die Browser-Erkennung wählen.';
    } catch {
      if (seq === generation) status.textContent = 'Sprachpaket nicht verfügbar. Bitte prüfe die Browsereinstellungen.';
    }
  }

  function cancel() {
    clearTimeout(timer);
    const previous = session;
    session = null;
    previous?.abort();
    update();
  }

  function start(approved = false) {
    if (session) {
      session.stop();
      status.textContent = 'Aufnahme wird beendet …';
      return;
    }
    const live = direct;
    if (document.hidden || (!live && (record.disabled || record.hidden || !dialog.open))) return;
    const local = engine.value === 'local';
    if (!local && !approved) {
      part('where').textContent = live
        ? 'Direktes Diktat · ' + live.field.label + ' · Erkannter Text wird sofort eingefügt.'
        : 'Du prüfst das Ergebnis vor der Übernahme.';
      permission.showModal();
      return;
    }
    try {
      const Speech = local ? localSpeech : nativeSpeech;
      const mic = new Speech();
      mic.lang = locale();
      if (local) {
        mic.processLocally = true;
        if (mic.processLocally !== true) throw new Error();
      } else if ('processLocally' in mic) mic.processLocally = false;
      mic.interimResults = true;
      mic.continuous = !!live || mode === 'dictate';
      const initial = mode === 'dictate' ? preview.value.trim() : '';
      session = mic;
      if (live) {
        trigger.setAttribute('aria-pressed', 'true');
        const label = (local ? 'Lokal' : 'Browser') + ' · ' + live.field.label;
        live.label = label;
        live.writes = Promise.resolve(live.field.focus()).catch((err) => {
          if (direct === live) interrupt(err.message);
        });
        showBar(label + ' · Bitte sprechen …', true);
      }
      mic.onresult = (e) => {
        if (mic !== session) return;
        if (live) {
          if (direct !== live) return;
          const part = readSpeech(e.results, live.committed);
          live.committed = part.count;
          showBar(live.label + ' · ' + (part.interim || 'Hört zu …'), true);
          if (part.text)
            live.writes = live.writes
              .then(async () => {
                if (direct !== live) return;
                if (!live.field.valid()) throw Error('Schreibposition gewechselt. Diktat beendet.');
                await live.field.write(part.text);
              })
              .catch((err) => {
                if (direct === live) interrupt(err.message || 'Einfügen fehlgeschlagen.');
              });
          return;
        }
        preview.value = [initial, ...Array.from(e.results, (r) => r[0].transcript.trim())].filter(Boolean).join(' ');
        update();
      };
      mic.onerror = (e) => {
        if (mic !== session) return;
        cancel();
        status.textContent =
          {
            'not-allowed': 'Mikrofonzugriff wurde nicht erlaubt.',
            'no-speech': 'Keine Sprache erkannt. Bitte erneut versuchen.',
            'audio-capture': 'Kein Mikrofon verfügbar.',
            'language-not-supported': local
              ? 'Das deutsche Sprachpaket ist nicht verfügbar.'
              : 'Deutsch ist in diesem Browser nicht verfügbar.',
            'service-not-allowed': 'Der Browser hat den Spracherkennungsdienst blockiert.',
            network: 'Die Browser-Erkennung konnte den Dienst nicht erreichen.',
          }[e.error] || 'Die Erkennung wurde beendet. Das Mikrofon ist aus.';
        if (live && direct === live) finishDirect(status.textContent);
      };
      mic.onend = async () => {
        if (mic !== session) return;
        session = null;
        clearTimeout(timer);
        if (live) {
          await live.writes;
          if (direct === live) finishDirect(live.committed ? 'Diktat beendet.' : 'Keine Sprache erkannt.');
        } else status.textContent = 'Aufnahme beendet. Prüfe die Vorschau.';
        update();
      };
      mic.start();
      status.textContent = (local ? 'Lokale Aufnahme' : 'Browser-Aufnahme · ggf. online') + ' · höchstens 45 Sekunden';
      timer = setTimeout(() => {
        if (session === mic) mic.stop();
      }, 45000);
      update();
    } catch {
      cancel();
      status.textContent = 'Die Spracherkennung konnte nicht starten. Prüfe die Browserberechtigungen.';
      if (live && direct === live) finishDirect(status.textContent);
    }
  }

  async function insert(win, text) {
    const note = win.content.querySelector('.notes-textarea');
    if (note) {
      note.setRangeText(text, note.selectionStart, note.selectionEnd, 'end');
      note.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const api = win.craft?.api;
    if (!api?.execute) throw new Error();
    const current = await api.uiInspect();
    if (current.dialogs?.length) throw new Error();
    if (current.ui?.backstage) await api.execute('ui.backstage', { value: false });
    try {
      await api.execute('text.insert', { text, paragraphs: true });
    } catch (error) {
      // The welcome screen may report a placeholder Document1 even if no editor exists.
      if (!/no document is open|kein Dokument geöffnet/i.test(error.message)) throw error;
      await api.execute('file.new', {});
      await api.execute('ui.backstage', { value: false });
      win.fileToOpen = null;
      win.onHostSave = null;
      win.setTitle('WordCraft');
      await api.execute('text.insert', { text, paragraphs: true });
    }
    win.refreshFiles?.();
  }
  apply.onclick = async () => {
    if (apply.disabled || busy || session) return;
    busy = true;
    update();
    try {
      if (mode === 'dictate') {
        const win = target();
        if (!win) throw new Error();
        focusWindow(win.id);
        await insert(win, preview.value);
        dialog.close();
        (win.iframe || win.content.querySelector('.notes-textarea')).focus();
      } else {
        const result = command();
        if (!result) return;
        dialog.close();
        if (result.action === 'desktop') {
          if ([...state.windows.values()].some((win) => !win.el.classList.contains('is-minimized')))
            document.getElementById('show-desktop').click();
        } else if (result.id.startsWith('sys-')) launchSystemApp(result.id);
        else {
          const existing = [...state.windows.values()].find((w) => w.appId === result.id);
          if (existing) focusWindow(existing.id);
          else await launchCraftApp(result.id);
        }
      }
    } catch {
      status.textContent = 'Ziel nicht bereit. Bitte prüfe das Dokument und versuche es erneut.';
    } finally {
      busy = false;
      update();
    }
  };
  options.onclick = () => {
    if (direct || session) return;
    destination.replaceChildren();
    for (const win of state.windows.values()) {
      if (win.appId === 'wordcraft' || win.content.querySelector('.notes-textarea')) {
        const option = new Option(win.title, win.id);
        destination.add(option);
        option.selected = win.id === state.focusedWinId;
      }
    }
    preview.value = '';
    select(destination.selectedOptions.length && destination.value === state.focusedWinId ? 'dictate' : 'command');
    engine.value = preferred || (localSpeech ? 'local' : nativeSpeech ? 'browser' : 'local');
    dialog.showModal();
    check();
  };
  engine.onchange = () => {
    if (!session) {
      preferred = engine.value;
      localStorage.setItem(preference, preferred);
      check();
    }
  };
  part('decline').onclick = decline;
  part('accept').onclick = (e) => {
    if (!e.isTrusted || !permission.open || engine.value !== 'browser' || session) return;
    permission.close();
    start(true);
  };
  pack.onclick = (event) => {
    if (event.isTrusted && engine.value === 'local' && !session) {
      preferred = 'local';
      localStorage.setItem(preference, preferred);
      check(true);
    }
  };
  record.onclick = (event) => {
    if (event.isTrusted) start();
  };
  commands.onclick = () => select('command');
  dictate.onclick = () => select('dictate');
  destination.onchange = preview.oninput = update;
  part('cancel').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    generation++;
    if (permission.open) permission.close();
    cancel();
    preview.value = '';
    destination.replaceChildren();
    part('effect').textContent = '';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && direct) interrupt('Diktat beim Tabwechsel beendet.');
    if (document.hidden && permission.open) permission.close();
    if (document.hidden && session) {
      cancel();
      status.textContent = 'Aufnahme beim Tabwechsel beendet.';
    }
  });
  window.addEventListener('pagehide', () => {
    if (dialog.open) dialog.close();
    if (direct) interrupt();
    else cancel();
  });
}
