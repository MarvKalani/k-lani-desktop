import { fieldTarget, spacing } from './field-target.js';

export { spacing };

// Recognition events contain all prior results, plus interim guesses which may change.
export function readSpeech(results, committed) {
  const finals = [],
    interim = [];
  for (let i = committed; i < results.length; i++) {
    const result = results[i];
    const text = result[0].transcript.trim();
    if (result.isFinal && i === committed + finals.length) finals.push(text);
    else interim.push(text);
  }
  return { count: committed + finals.length, text: finals.filter(Boolean).join(' '), interim: interim.join(' ') };
}

export function dictationTarget(state, insertWord, fallbackEl = null) {
  const active = document.activeElement;
  const frame = active?.matches('iframe.win-iframe') ? active : null;
  const win = frame
    ? [...state.windows.values()].find((w) => w.iframe === frame)
    : state.windows.get(state.focusedWinId);
  const isWord = win?.appId === 'wordcraft' && !win.el.classList.contains('is-minimized');
  // A canvas app may focus a hidden IME input. WordCraft maintains its own text
  // selection across focus changes and uses its document API instead of that input.
  if (
    isWord &&
    (frame || active === document.body || active?.closest('.win-titlebar,.craft-file-page,#voice-trigger'))
  ) {
    const api = win.craft?.api;
    if (!api?.execute) return null;
    const valid = () =>
      state.windows.get(win.id) === win &&
      !win.el.classList.contains('is-minimized') &&
      win.craft.api === api &&
      document.activeElement === win.iframe;
    let previous = '',
      documentId;
    return {
      label: 'WordCraft',
      async focus() {
        win.iframe.focus();
        const info = await api.uiInspect();
        if (info.dialogs?.length || !valid()) throw Error('Wähle die Schreibposition im WordCraft-Dokument.');
        documentId = info.document;
      },
      valid,
      async write(text) {
        const info = await api.uiInspect();
        if (!valid() || info.document !== documentId || info.dialogs?.length)
          throw Error('Das Dokument hat sich geändert. Diktat beendet.');
        await insertWord(win, spacing(previous, text));
        if (!previous) documentId = (await api.uiInspect()).document;
        previous = text;
      },
    };
  }
  if (!frame) {
    const direct = fieldTarget(active);
    if (direct) return direct;
    const canFallback =
      fallbackEl?.isConnected &&
      !fallbackEl.closest?.('.win-window.is-minimized') &&
      (!active || active === document.body || active.closest?.('.menubar,#voice-trigger,#dictation-stop,#dictation-bar'));
    if (canFallback) {
      const remembered = fieldTarget(fallbackEl);
      if (remembered) {
        const restoreFocus = () => fallbackEl.focus({ preventScroll: true });
        return {
          ...remembered,
          focus: () => {
            restoreFocus();
            remembered.focus?.();
          },
          restore: () => {
            if (fallbackEl.isConnected) restoreFocus();
          },
        };
      }
    }
    return null;
  }
  // A field inside an app: the page around the app writes into it.
  const craft = win?.craft, field = craft?.field;
  if (!field) return null;
  const focus = () => {
    frame.focus();
    return craft.call('focusField');
  };
  return {
    label: field.label,
    valid: () => document.activeElement === frame && craft.field?.id === field.id,
    restore: () => frame.isConnected && focus().catch(() => {}),
    focus,
    write: (text) => craft.call('writeField', text),
  };
}
