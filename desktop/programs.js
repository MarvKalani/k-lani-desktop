import { planActions } from './action-plan.js';
export { planActions };
import { savedPrograms, changeProgram } from './opfs.js';

const tools = { wordcraft: 'WordCraft', gridcraft: 'GridCraft' };
export const programGuide = [
  'Generate a complete runnable single-file TypeScript program for K-LANI Desktop. No imports, DOM, filesystem or network. Use export function main(): void { ... }.',
  'The global desktop API queues actions for user confirmation AFTER the program exits. These synchronous methods return void. No reads or arbitrary API calls.',
  'desktop.word.create(text: string) creates a new WordCraft document with plain text. Use this by default for documents.',
  'desktop.word.insert(text: string) types into an already open WordCraft document. Only if explicitly requested.',
  'desktop.grid.create(rows: (string | number)[][]) creates a new GridCraft sheet with literal values. No formulas, tabs or newlines in cells. Calculate in TypeScript.',
  'desktop.open(appId: string) launches an installed app. No need before create(). Max 12 actions. console.log prints to the local output.',
].join('\n');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function setupPrograms({
  state,
  systems,
  openProgram,
  launchCraftApp,
  launchSystemApp,
  focusWindow,
  confirm,
  ask,
}) {
  let programs = [],
    running = false;
  const list = document.getElementById('my-programs');
  const menu = document.getElementById('start-menu');
  const catalog = () => [
    ...systems,
    ...state.catalog.filter((a) => a.webSupported),
  ];
  const available = () => catalog().filter((a) => a.kind === 'system' || state.installed[a.id]);
  function button(label, title, fn) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.onclick = fn;
    return button;
  }
  function launch(program, run) {
    menu.hidePopover?.();
    openProgram(program, run);
  }
  function render() {
    list.replaceChildren(
      ...programs.map((program) => {
        const row = document.createElement('div');
        row.className = 'program-row';
        const play = button('▶  ' + program.name, program.name + ' starten', () => launch(program, true));
        const edit = button('Bearbeiten', program.name + ' bearbeiten', () => launch(program, false));
        const remove = button('×', program.name + ' entfernen', async () => {
          menu.hidePopover?.();
          if (
            !(await confirm(
              'Programm entfernen?',
              '„' +
                program.name +
                '“ aus der lokalen Programmliste entfernen? Separat gespeicherte Dateien bleiben erhalten.',
            ))
          )
            return;
          try {
            programs = await changeProgram(program.name, null, program.revision);
            render();
          } catch (e) {
            alert(e.message);
          }
        });
        row.append(play, edit, remove);
        return row;
      }),
    );
  }
  async function refresh() {
    programs = await savedPrograms();
    render();
  }
  const entries = () => programs.map((program) => ({ name: program.name, run: () => launch(program, true) }));
  async function save(name, source) {
    if (typeof source !== 'string' || !source.trim() || source.length > 150000)
      throw Error('Programm leer oder größer als 150.000 Zeichen.');
    const chosen = (await ask('Als Programm speichern', 'Name unter Apps → Eigene Programme', name))?.trim();
    if (!chosen) return;
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ._()-]{0,47}$/u.test(chosen))
      throw Error('Wähle einen Namen mit bis zu 48 Zeichen ohne Sonderzeichen.');
    await refresh();
    const old = programs.find((p) => p.name === chosen);
    if (old && !(await confirm('Programm ersetzen?', 'Gespeicherte Version von „' + chosen + '“ ersetzen?')))
      return;
    programs = await changeProgram(chosen, source, old?.revision);
    render();
    return programs[0];
  }

  function windowFor(id) {
    const windows = [...state.windows.values()].filter((w) => w.appId === id);
    if (windows.length > 1) throw Error('Bitte nur ein Fenster von ' + tools[id] + ' geöffnet lassen.');
    return windows[0];
  }
  async function perform(name, actions) {
    if (running) throw Error('Ein anderes Programm wartet noch auf Freigabe.');
    const plan = planActions(actions, available());
    const m = document.modelContext || navigator.modelContext;
    const native = !!(m?.getTools && m?.executeTool);
    const targets = new Map();
    for (const step of plan) {
      if (step.type === 'open') continue;
      if (!state.installed[step.id]) throw Error('Bitte zuerst ' + tools[step.id] + ' im App-Center installieren.');
      const win = windowFor(step.id);
      if (
        step.type === 'word.insert' &&
        !win &&
        !plan.slice(0, plan.indexOf(step)).some((s) => s.type === 'word.create')
      )
        throw Error('Öffne zuerst ein WordCraft-Dokument.');
      if (win) targets.set(step.id, win);
    }
    const route = native ? 'WebMCP' : 'Lokale App-Schnittstelle';
    running = true;
    try {
      const lines = plan.map((step, i) => i + 1 + '. ' + step.label + (step.text ? '\n' + step.text : ''));
      if (
        !(await confirm(
          'Programm ausführen?',
          name + ' · ' + route + '\n\n' + lines.join('\n\n') + '\n\nNur für diesen Lauf erlauben?',
        ))
      )
        return 'Abgebrochen · Keine App-Aktion ausgeführt.';
      const tool = async (name) => (await m.getTools()).find((t) => t.name === name && t.source === window);
      for (const step of plan) {
        const id = step.id;
        let win = windowFor(id);
        if (targets.has(id) && targets.get(id) !== win) throw Error('Zielfenster hat sich geändert.');
        if (win) focusWindow(win.id);
        else if (native) {
          const launcher = await tool('desktop_launch_app');
          if (!launcher) throw Error('WebMCP-Launcher nicht verfügbar.');
          await m.executeTool(launcher, { appId: id });
          win = windowFor(id);
        } else if (id.startsWith('sys-')) launchSystemApp(id);
        else win = await launchCraftApp(id);
        if (step.type === 'open') continue;
        if (!win) throw Error('App konnte nicht geöffnet werden.');
        targets.set(id, win);
        let api, registered;
        for (let i = 0; i < 160; i++) {
          if (windowFor(id) !== win) throw Error('Zielfenster geschlossen.');
          api = win.craft?.api;
          if (api?.execute && (!native || (registered = await tool(id + '_run')))) break;
          await wait(125);
        }
        if (!api?.execute || (native && !registered)) throw Error('App noch nicht bereit. Bitte erneut starten.');
        const invoke = async (input) => {
          if (windowFor(id) !== win) throw Error('Zielfenster gewechselt.');
          if (!native)
            return input.action === 'uiInspect' ? api.uiInspect() : api.execute(input.command, input.params);
          const data = await m.executeTool(registered, input);
          return typeof data === 'string' ? JSON.parse(data) : data;
        };
        const exec = (command, params = {}) => invoke({ action: 'execute', command, params });
        const ui = await invoke({ action: 'uiInspect' });
        if (ui.dialogs?.length || ui.dialog || ui.message)
          throw Error('Zuerst den Dialog in ' + tools[id] + ' schließen.');
        if (step.type !== 'word.insert') {
          await exec('file.new');
          win.fileToOpen = null;
          win.onHostSave = null;
          win.setTitle(tools[id]);
          if (ui.ui?.backstage || ui.backstage)
            await exec('ui.backstage', id === 'wordcraft' ? { value: false } : { page: 'close' });
        } else if (ui.ui?.backstage) throw Error('WordCraft im Bearbeitungsmodus öffnen.');
        if (id === 'wordcraft') await exec('text.insert', { text: step.text, paragraphs: true });
        else await exec('edit.paste', { at: 'A1', text: step.text });
        win.refreshFiles?.();
      }
      return route + ' · ' + plan.length + (plan.length === 1 ? ' Aktion ausgeführt.' : ' Aktionen ausgeführt.');
    } finally {
      running = false;
    }
  }
  return { save, perform, catalog, refresh, entries };
}
