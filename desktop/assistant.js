const endpoint = 'http://127.0.0.1:24249';
// The only contract with k-lani-link: its local adapter speaks this protocol.
export const LINK_PROTOCOL = 1;
export function checkProtocol(result) {
  if (result?.protocol === LINK_PROTOCOL) return;
  throw Error(
    typeof result?.protocol === 'number' && result.protocol > LINK_PROTOCOL
      ? 'Der Adapter ist neuer als dieser Desktop. Seite neu laden oder einen passenden Adapter verwenden.'
      : 'Der Adapter ist zu alt. Bitte die aktuelle Version von k-lani-link verwenden.',
  );
}
export function setupAssistant({ state, focusWindow, launchCraftApp, installAppById }) {
  const get = (id) => document.getElementById('ai-' + id);
  const dialog = get('dialog'),
    code = get('code'),
    prompt = get('prompt'),
    draft = get('draft'),
    model = get('model'),
    status = get('status');
  let codeTarget = null;
  let session = '',
    controller = null,
    target = null;
  function wordWindow() {
    const windows = [...state.windows.values()].filter((w) => w.appId === 'wordcraft');
    if (windows.length > 1) throw Error('Bitte nur ein WordCraft-Fenster geöffnet lassen.');
    return windows[0];
  }
  async function call(path, secret, body, signal) {
    const r = await fetch(endpoint + path, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal,
      headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.status === 401) {
      session = '';
      throw Error('Kopplung ungültig oder abgelaufen. Adapter neu starten.');
    }
    if (!r.ok) throw Error('Keine Antwort vom Modell. Prüfe die Verbindung in k-lani-link.');
    return r.json();
  }
  function update() {
    const busy = !!controller;
    document.dispatchEvent(new CustomEvent('desktop-link', { detail: !!session }));
    get('pairing').hidden = !!session;
    get('connected').hidden = !session;
    get('pair').disabled = busy || !code.value.trim();
    get('send').disabled = busy || !session || !prompt.value.trim();
    get('insert').disabled = busy || !draft.value.trim();
    get('insert').textContent = codeTarget
      ? codeTarget.program
        ? 'Im Editor öffnen'
        : codeTarget.selection
          ? 'Auswahl ersetzen'
          : 'Code übernehmen'
      : target
        ? 'In WordCraft einfügen'
        : 'WordCraft starten';
    get('share').disabled = busy;
    get('cancel').hidden = !busy;
    for (const input of [prompt, model, draft, code, get('target')]) input.disabled = busy;
  }
  async function run(task) {
    if (controller) return;
    const current = (controller = new AbortController());
    update();
    try {
      await task(current.signal);
    } catch (e) {
      status.textContent = current.signal.aborted
        ? 'Abgebrochen.'
        : e instanceof TypeError
          ? 'Adapter nicht erreichbar. Starte link-adapter.mjs und erlaube den lokalen Netzwerkzugriff.'
          : e.message;
    } finally {
      if (controller === current) controller = null;
      update();
    }
  }
  const wordPlaceholder = prompt.placeholder;
  function configure(context) {
    codeTarget = context;
    get('context').hidden = !context || !!context.program;
    get('program-info').hidden = !context?.program;
    get('send').textContent = context?.program ? 'Programm erstellen' : 'Entwurf erstellen';
    get('target').hidden = get('target-label').hidden = !!context;
    get('share').checked = false;
    get('source').textContent = context?.text || '';
    prompt.placeholder = context ? 'Was soll der Code machen?' : wordPlaceholder;
    get('title').textContent = context ? 'K-LANI Link · ' + context.name : 'K-LANI Link';
  }
  let previousDraft;
  get('trigger').onclick = () => {
    configure(null);
    target = null;
    try {
      target = wordWindow();
    } catch (e) {
      status.textContent = e.message;
    }
    const dest = get('target');
    dest.value = 'new';
    dest.options[1].disabled = !target;
    dest.options[1].textContent = target ? target.title : 'Kein Dokument geöffnet';
    if (!session) status.textContent = 'Modell verbinden oder einen eigenen Entwurf einfügen.';
    if (session) status.textContent = 'Verbunden · Nur der Auftrag wird gesendet.';
    update();
    dialog.showModal();
  };
  code.oninput = prompt.oninput = draft.oninput = update;
  get('pair').onclick = () =>
    run(async (signal) => {
      status.textContent = 'Frage verfügbare Modelle ab …';
      const result = await call('/pair', code.value.trim(), {}, signal);
      if (signal.aborted) return;
      checkProtocol(result);
      session = result.token;
      code.value = '';
      model.replaceChildren(...result.models.map((id) => new Option(id, id)));
      status.textContent = 'Verbunden · Nur der Auftrag wird gesendet.';
      get('connected').hidden = false;
    });
  get('disconnect').onclick = () => {
    controller?.abort();
    if (session) call('/disconnect', session, {}).catch(() => {});
    session = '';
    previousDraft = null;
    model.replaceChildren();
    prompt.value = draft.value = '';
    status.textContent = 'Verbindung getrennt.';
    update();
  };
  get('cancel').onclick = () => controller?.abort();
  get('send').onclick = () =>
    run(async (signal) => {
      status.textContent = 'Das Modell schreibt …';
      let instruction = prompt.value;
      if (codeTarget) {
        instruction =
          'Return only ' +
          codeTarget.language +
          ' code without Markdown fences. ' +
          (codeTarget.selection ? 'Replace only the selected snippet. ' : 'Return a complete single file. ') +
          instruction;
        if (codeTarget.guide) instruction = codeTarget.guide + '\n' + instruction;
        if (get('share').checked) instruction += '\n\nSource:\n' + codeTarget.text;
      }
      if (instruction.length > 10000)
        throw Error('Auftrag und Quelltext sind zu lang. Bitte eine kleinere Auswahl verwenden.');
      const result = await call('/draft', session, { model: model.value, prompt: instruction }, signal);
      if (signal.aborted) return;
      draft.value = codeTarget ? result.text.replace(/^\s*```[^\n]*\n([\s\S]*?)\n```\s*$/, '$1') : result.text;
      status.textContent = 'Entwurf prüfen und bei Bedarf bearbeiten.';
    });
  get('insert').onclick = () =>
    run(async (signal) => {
      if (codeTarget) {
        codeTarget.apply(draft.value);
        dialog.close();
        return;
      }
      const m = document.modelContext || navigator.modelContext;
      const newDocument = get('target').value === 'new';
      const win = wordWindow();
      if (target && win !== target) throw Error('Das Zielfenster hat sich geändert. Bitte erneut öffnen.');
      if (!win) {
        dialog.close();
        if (state.installed.wordcraft) await launchCraftApp('wordcraft');
        else await installAppById('wordcraft', { autoLaunch: true });
        target = wordWindow();
        if (target) {
          get('target').value = 'new';
          get('target').options[1].disabled = false;
          get('target').options[1].textContent = target.title;
          status.textContent = 'Sobald WordCraft bereit ist, das Einfügen bestätigen.';
          dialog.showModal();
        }
        return;
      }
      const native = m?.getTools && m?.executeTool;
      const tool = native && (await m.getTools()).find((t) => t.name === 'wordcraft_run' && t.source === window);
      const api = win.craft?.api;
      if (!api?.execute || (native && !tool))
        throw Error('WordCraft ist noch nicht bereit. Bitte erneut versuchen.');
      const invoke = async (input) => {
        if (signal.aborted || wordWindow() !== win) throw Error('Ziel nicht mehr verfügbar.');
        if (!tool) return input.action === 'uiInspect' ? api.uiInspect() : api.execute(input.command, input.params);
        const result = await m.executeTool(tool, input, { signal });
        return typeof result === 'string' ? JSON.parse(result) : result;
      };
      const ui = await invoke({ action: 'uiInspect' });
      if (ui.dialogs?.length) throw Error('Schließe zunächst den Dialog in WordCraft.');
      const execute = (command, params = {}) => invoke({ action: 'execute', command, params });
      if (newDocument) {
        await execute('file.new');
        win.fileToOpen = null;
        win.onHostSave = null;
        win.setTitle('WordCraft');
      } else if (ui.ui?.backstage) throw Error('Öffne erst das Dokument im Editor oder wähle „Neues Dokument“.');
      if (ui.ui?.backstage) await execute('ui.backstage', { value: false });
      await execute('text.insert', { text: draft.value, paragraphs: true });
      win.refreshFiles?.();
      draft.value = prompt.value = '';
      focusWindow(win.id);
      dialog.close();
      win.iframe.focus();
    });
  get('close').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (!dialog.open) controller?.abort();
    if (codeTarget && !dialog.open) {
      codeTarget.cancel?.();
      [prompt.value, draft.value] = previousDraft || ['', ''];
      previousDraft = null;
      configure(null);
    }
    code.value = '';
  };
  window.addEventListener('pagehide', () => {
    controller?.abort();
    session = '';
    previousDraft = null;
    code.value = prompt.value = draft.value = '';
  });

  // Returns false when the dialog is busy; "cancel" runs when it closes.
  return (context) => {
    if (controller || dialog.open) return false;
    previousDraft = [prompt.value, draft.value];
    configure(context);
    get('share-label').textContent =
      (context.selection ? 'Auswahl' : 'Datei') + ' mitsenden · ' + context.text.length + ' Zeichen';
    prompt.value = draft.value = '';
    if (context.program) {
      get('title').textContent = 'KI-Programm erstellen';
      prompt.placeholder = 'Erstelle einen Wochenbericht mit dem heutigen Datum in WordCraft.';
      status.textContent =
        'Dein Auftrag wird mit der Beschreibung der erlaubten Aktionen und den öffentlichen App-IDs gesendet.';
    } else status.textContent = 'Quelltext wird nur bei gesetztem Häkchen übertragen.';
    update();
    dialog.showModal();
    if (session) prompt.focus();
  };
}
