import {documentRef} from './recent.js';
import { deleteAppCapabilities, getCapabilitiesMap, getWorkspaceRootHandle, listDirectory, readFileBytes, saveAppCapabilities, writeFileBytes } from './opfs.js';

const CAPABILITIES_HINT = 'Die Befehle dieser Version sind noch nicht bekannt. Starte die App mit desktop_launch_app und frage danach desktop_get_app_capabilities ab.';

function normalizePathSegments(rawPath, { expectFile = false } = {}) {
  const parts = String(rawPath || '')
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s && s !== '.' && s !== '..');
  if (expectFile) {
    if (parts.length === 0) throw new Error('Dateiname darf nicht leer sein.');
    return { dirSegments: parts.slice(0, -1), fileName: parts[parts.length - 1] };
  }
  return { dirSegments: parts, fileName: null };
}

function summarizeCommands(rawCmds) {
  const arr = Array.isArray(rawCmds)
    ? rawCmds
    : Array.isArray(rawCmds?.commands)
      ? rawCmds.commands
      : [];

  const categoriesSet = new Set();
  const commands = [];
  for (const item of arr) {
    if (!item || typeof item.id !== 'string') continue;
    const loc = typeof item.location === 'string' ? item.location.trim() : '';
    if (loc) categoriesSet.add(loc);
    const paramsStr = typeof item.params === 'string' ? item.params : JSON.stringify(item.params || {});
    commands.push({
      id: item.id,
      label: String(item.label || item.id),
      location: loc,
      params: paramsStr.length > 360 ? `${paramsStr.slice(0, 357)}…` : paramsStr,
      enabled: item.enabled !== false,
      shortcut: String(item.shortcut || ''),
    });
  }
  return { commands, categories: [...categoriesSet] };
}

export async function readCapabilities(appId, installedTag, api, hasHostBridge = false) {
  const base = {
    appId,
    installedTag: installedTag || 'unbekannt',
    scannedAt: new Date().toISOString(),
    hasWebApi: false,
    hasHostBridge: Boolean(hasHostBridge),
    commandCount: 0,
    categories: [],
    commands: [],
    supportsDocInspect: false,
    supportsUiInspect: false,
    supportsScreenshot: false,
  };
  if (!api || typeof api.commands !== 'function') return base;

  const rawCmds = await api.commands();
  const { commands, categories } = summarizeCommands(rawCmds);
  return {
    ...base,
    hasWebApi: true,
    commandCount: commands.length,
    categories,
    commands,
    supportsDocInspect: typeof api.docInspect === 'function',
    supportsUiInspect: typeof api.uiInspect === 'function',
    supportsScreenshot: typeof api.screenshot === 'function',
  };
}

export function initWebMcpController(host) {
  const modelContext = document.modelContext || navigator.modelContext;
  const hasNativeWebMcp = typeof modelContext?.registerTool === 'function';
  let toolCount = 0;

  let activeAbort = null;
  let syncQueue = Promise.resolve();

  // Reads the commands from an open window. No app ever runs out of sight.
  async function ensureAppProbed(appId, { force = false } = {}) {
    const app = host.getCatalog().find((a) => a.id === appId);
    const inst = host.getInstalledMap()[appId];
    if (!app || !inst) return null;

    if (!force) {
      const cached = host.getCapabilitiesMapState()[appId];
      if (cached && cached.installedTag === inst.installedTag) {
        return cached;
      }
    }
    // After an update an open window still runs the previous version.
    const openWin = host.findOpenAppWindow(appId);
    const api = openWin?.installedTag === inst.installedTag ? openWin.craft?.api : null;
    if (api?.commands) {
      const cap = await readCapabilities(appId, inst.installedTag, api, openWin.hasHostBridge);
      if (cap.commandCount > 0) {
        await saveAppCapabilities(appId, cap);
        await host.reloadCapabilitiesAndSync();
        return cap;
      }
    }
    return null;
  }

  async function ensureRunningCraftApi(appId, fileToOpen = null) {
    const inst = host.getInstalledMap()[appId];
    if (!inst) {
      throw new Error(`App "${appId}" ist nicht lokal im OPFS installiert. Bitte zuerst mit desktop_install_app installieren.`);
    }
    let win = host.findOpenAppWindow(appId);
    if (!win || fileToOpen) {
      win = await host.launchCraftAppAndWait(appId, fileToOpen ? { fileToOpen } : {});
    } else {
      host.focusWindow(win.id);
    }

    const start = Date.now();
    while (Date.now() - start < 15_000) {
      const api = win.craft?.api;
      if (api && typeof api.commands === 'function') {
        const cached = host.getCapabilitiesMapState()[appId];
        if (win.installedTag === inst.installedTag && cached?.installedTag !== inst.installedTag) {
          const cap = await readCapabilities(appId, inst.installedTag, api, true);
          await saveAppCapabilities(appId, cap);
          await host.reloadCapabilitiesAndSync();
        }
        return { win, api };
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`"${appId}" (${inst.installedTag}) stellt aktuell keine JavaScript-/WebMCP-Befehls-API (window.${appId}) bereit.`);
  }

  async function registerAllToolsInternal() {
    if (!hasNativeWebMcp) return;

    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
      await Promise.resolve();
    }
    if (localStorage.getItem('desktop-webmcp') !== 'on') {
      toolCount = 0;
      return;
    }

    const ac = new AbortController();
    activeAbort = ac;
    toolCount = 0;
    const regOpts = { signal: ac.signal };

    const catalog = host.getCatalog();
    const installed = host.getInstalledMap();
    const releases = host.getReleaseCache();
    const caps = host.getCapabilitiesMapState();

    const safeReg = async (toolDef) => {
      if (ac.signal.aborted) return;
      await modelContext.registerTool(toolDef, regOpts);
      toolCount++;
    };

    await safeReg({
      name: 'desktop_list_apps',
      description: 'Listet alle verfügbaren Katalog-Apps samt Installationsstatus, installierter Version, GitHub-Latest-Cache und erkannten WebMCP-Fähigkeiten auf.',
      inputSchema: { type: 'object', properties: {} },
      async execute() {
        const curCatalog = host.getCatalog();
        const curInst = host.getInstalledMap();
        const curRel = host.getReleaseCache();
        const curCaps = host.getCapabilitiesMapState();
        return curCatalog.map((app) => {
          const inst = curInst[app.id];
          const rel = curRel[app.repo];
          const cap = curCaps[app.id];
          return {
            id: app.id,
            name: app.name,
            repo: app.repo,
            webSupported: Boolean(app.webSupported),
            installed: Boolean(inst),
            installedTag: inst?.installedTag || null,
            latestCachedTag: rel?.tag || null,
            hasUpdate: Boolean(inst && rel?.tag && rel.tag !== inst.installedTag),
            webApiDiscovered: Boolean(cap && cap.installedTag === inst?.installedTag),
            hasWebApi: Boolean(cap?.hasWebApi),
            commandCount: cap?.commandCount || 0,
            hasHostBridge: Boolean(cap?.hasHostBridge),
          };
        });
      },
    });

    await safeReg({
      name: 'desktop_check_updates',
      description: 'Prüft auf GitHub die neuesten Releases aller WebAssembly-Apps im Katalog.',
      inputSchema: { type: 'object', properties: {} },
      async execute() {
        await host.checkAllUpdates();
        const curInst = host.getInstalledMap();
        const curRel = host.getReleaseCache();
        return host.getCatalog()
          .filter((a) => a.webSupported)
          .map((a) => ({
            id: a.id,
            installedTag: curInst[a.id]?.installedTag || null,
            latestTag: curRel[a.repo]?.tag || null,
            hasUpdate: Boolean(curInst[a.id] && curRel[a.repo]?.tag && curRel[a.repo].tag !== curInst[a.id].installedTag),
          }));
      },
    });

    await safeReg({
      name: 'desktop_install_app',
      description:
        'Installiert oder aktualisiert eine Web-App direkt von den offiziellen GitHub-Releases (SHA-256-geprüft) in den lokalen Browser-OPFS ohne sie zu starten. Befehle einer neuen Version sind nach dem ersten Start mit desktop_launch_app bekannt.',
      inputSchema: {
        type: 'object',
        properties: {
          appId: { type: 'string', description: 'App-ID aus desktop_list_apps, z. B. "wordcraft", "gridcraft", "photocraft".' },
          forceRefresh: { type: 'boolean', description: 'Optional: Erzwingt frische GitHub-Release-Abfrage.' },
        },
        required: ['appId'],
      },
      async execute(raw) {
        const appId = raw?.appId;
        const ok = await host.installAppById(appId, {
          forceRefresh: Boolean(raw?.forceRefresh),
          autoLaunch: false,
          autoClose: true,
        });
        if (!ok) {
          throw new Error(`Installation von "${appId}" abgebrochen oder fehlgeschlagen.`);
        }
        const inst = host.getInstalledMap()[appId];
        const cap = await ensureAppProbed(appId, { force: false });
        return {
          installed: true,
          appId,
          installedTag: inst?.installedTag || null,
          sha256Verified: Boolean(inst?.sha256Verified),
          totalBytes: inst?.totalBytes || 0,
          note: cap ? undefined : CAPABILITIES_HINT,
          capabilities: cap
            ? {
                hasWebApi: cap.hasWebApi,
                hasHostBridge: cap.hasHostBridge,
                commandCount: cap.commandCount,
                categories: cap.categories,
                supportsDocInspect: cap.supportsDocInspect,
                supportsUiInspect: cap.supportsUiInspect,
              }
            : null,
        };
      },
    });

    await safeReg({
      name: 'desktop_uninstall_app',
      description: 'Deinstalliert eine installierte WASM-App aus dem lokalen Browser-OPFS (nach Nutzerbestätigung im Dialog).',
      inputSchema: {
        type: 'object',
        properties: {
          appId: { type: 'string' },
        },
        required: ['appId'],
      },
      async execute(raw) {
        const appId = raw?.appId;
        await host.uninstallAppById(appId);
        return {
          uninstalled: !host.getInstalledMap()[appId],
          appId,
        };
      },
    });

    await safeReg({
      name: 'desktop_launch_app',
      description: 'Startet ein System-Tool ("sys-explorer", "sys-notes", "sys-calc", "sys-settings", "sys-legal") oder eine installierte WASM-App und öffnet optional eine Datei aus dem OPFS-Arbeitsbereich.',
      inputSchema: {
        type: 'object',
        properties: {
          appId: { type: 'string', description: 'App-ID oder System-ID.' },
          filePath: { type: 'string', description: 'Optionaler Dateipfad im OPFS-Arbeitsbereich, z. B. "Dokumente/Beispiel-Brief.rtf".' },
        },
        required: ['appId'],
      },
      async execute(raw) {
        const appId = raw?.appId;
        if (String(appId).startsWith('sys-')) {
          host.launchSystemApp(appId);
          return { launched: appId, kind: 'system' };
        }
        let fileToOpen = null;
        let saveCallback = null;
        if (raw?.filePath) {
          const { dirSegments, fileName } = normalizePathSegments(raw.filePath, { expectFile: true });
          const ws = await getWorkspaceRootHandle();
          const bytes = await readFileBytes(ws, dirSegments, fileName);
          fileToOpen = { name: fileName, bytes,ref:documentRef(ws,dirSegments,fileName) };
          saveCallback = async (newName, outBytes) => {
            const finalName = newName || fileName;
            await writeFileBytes(ws, dirSegments, finalName, outBytes);
            host.notifyExplorerRefresh();
            return finalName;
          };
        }
        const win = await host.launchCraftAppAndWait(appId, { fileToOpen, onHostSave: saveCallback });
        const inst = host.getInstalledMap()[appId];
        return {
          launched: appId,
          installedTag: inst?.installedTag || null,
          title: win.title,
        };
      },
    });

    await safeReg({
      name: 'desktop_files_list',
      description: 'Listet Dateien und Ordner im lokalen Browser-OPFS-Arbeitsbereich ("workspace/") auf.',
      inputSchema: {
        type: 'object',
        properties: {
          folder: { type: 'string', description: 'Optionaler Unterordner, z. B. "Dokumente" oder "Tabellen". Leer für Stammverzeichnis.' },
        },
      },
      async execute(raw) {
        const { dirSegments } = normalizePathSegments(raw?.folder || '');
        const ws = await getWorkspaceRootHandle();
        return listDirectory(ws, dirSegments);
      },
    });

    await safeReg({
      name: 'desktop_files_read',
      description: 'Liest eine Textdatei aus dem lokalen OPFS-Arbeitsbereich ("workspace/").',
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Pfad im Arbeitsbereich, z. B. "Dokumente/Willkommen.txt".' },
        },
        required: ['path'],
      },
      async execute(raw) {
        const { dirSegments, fileName } = normalizePathSegments(raw?.path, { expectFile: true });
        const ws = await getWorkspaceRootHandle();
        const bytes = await readFileBytes(ws, dirSegments, fileName);
        return {
          path: [...dirSegments, fileName].join('/'),
          size: bytes.byteLength,
          text: new TextDecoder().decode(bytes),
        };
      },
    });

    await safeReg({
      name: 'desktop_files_write',
      description: 'Schreibt oder aktualisiert eine Textdatei im lokalen OPFS-Arbeitsbereich (fragt beim Überschreiben existierender Dateien nach Bestätigung).',
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Zielpfad, z. B. "Dokumente/Entwurf.txt".' },
          content: { type: 'string', description: 'Zu speichernder UTF-8-Textinhalt.' },
        },
        required: ['path', 'content'],
      },
      async execute(raw) {
        const { dirSegments, fileName } = normalizePathSegments(raw?.path, { expectFile: true });
        const ws = await getWorkspaceRootHandle();
        const existing = await listDirectory(ws, dirSegments).catch(() => []);
        if (existing.some((item) => item.name === fileName && item.kind === 'file')) {
          const ok = await host.askConfirmDialog(
            'Datei überschreiben (WebMCP)?',
            `Ein KI-Agent möchte die bestehende Datei „${[...dirSegments, fileName].join('/')}“ im OPFS überschreiben. Zulassen?`,
          );
          if (!ok) return { written: false, cancelled: true };
        }
        const savedName = await writeFileBytes(ws, dirSegments, fileName, new TextEncoder().encode(String(raw?.content ?? '')), { always: true });
        host.notifyExplorerRefresh();
        return { written: true, path: [...dirSegments, savedName].join('/') };
      },
    });

    await safeReg({
      name: 'desktop_get_app_capabilities',
      description:
        'Ermittelt oder liest die konkreten Fähigkeiten (Web-API-Befehle, Kategorien, Host-Bridge) genau der aktuell installierten Version einer App. Startet die App nicht: Nach Installation oder Update zuerst desktop_launch_app aufrufen.',
      inputSchema: {
        type: 'object',
        properties: {
          appId: { type: 'string' },
          forceRescan: { type: 'boolean', description: 'Optional: Liest die Befehle neu aus dem geöffneten App-Fenster.' },
        },
        required: ['appId'],
      },
      async execute(raw) {
        const inst = host.getInstalledMap()[raw?.appId];
        if (!inst) {
          throw new Error(`App "${raw?.appId}" ist nicht installiert.`);
        }
        const cap = await ensureAppProbed(raw.appId, { force: Boolean(raw.forceRescan) });
        if (!cap) return { appId: raw.appId, installedTag: inst.installedTag, scannedAt: null, note: CAPABILITIES_HINT };
        return {
          appId: cap.appId,
          installedTag: cap.installedTag,
          scannedAt: cap.scannedAt,
          hasWebApi: cap.hasWebApi,
          hasHostBridge: cap.hasHostBridge,
          commandCount: cap.commandCount,
          categories: cap.categories,
          supportsDocInspect: cap.supportsDocInspect,
          supportsUiInspect: cap.supportsUiInspect,
          sampleCommands: cap.commands.slice(0, 20),
        };
      },
    });

    // Dynamic per-app remote-control tools updated whenever an app is installed, updated, or uninstalled.
    for (const app of catalog) {
      const inst = installed[app.id];
      const cap = caps[app.id];
      if (!inst || !cap || cap.installedTag !== inst.installedTag || !cap.hasWebApi) continue;

      const toolName = `${app.id.replace(/[^a-z0-9_]/gi, '_')}_run`;
      const topCats = cap.categories.slice(0, 8).join(', ');
      const actions = ['search_commands', 'execute'];
      if (cap.supportsDocInspect) actions.push('docInspect');
      if (cap.supportsUiInspect) actions.push('uiInspect');

      await safeReg({
        name: toolName,
        description:
          `Steuert ${app.name} (${inst.installedTag}, ${cap.commandCount} erkannte Befehle${topCats ? `; Kategorien u. a.: ${topCats}` : ''}). ` +
          `Nutze action="search_commands" um aktuelle Befehls-IDs und Parameter dieser Version zu finden, "execute" zum Ausführen` +
          `${cap.supportsDocInspect ? ', "docInspect" zum Lesen des Dokumentinhalts' : ''}${cap.supportsUiInspect ? ', "uiInspect" für UI-Status' : ''}.`,
        inputSchema: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: actions,
              description: 'Aktion für die installierte App-Version.',
            },
            query: {
              type: 'string',
              description: 'Suchbegriff für action="search_commands" (z. B. "bold", "table", "file.new").',
            },
            category: {
              type: 'string',
              description: 'Optionaler Kategorie-/Location-Filter für action="search_commands".',
            },
            command: {
              type: 'string',
              description: 'Exakte Befehls-ID für action="execute" (z. B. "file.new", "text.insert").',
            },
            params: {
              type: 'object',
              description: 'Parameter-Objekt für action="execute" gemäß search_commands.',
            },
          },
          required: ['action'],
        },
        async execute(raw) {
          const action = raw?.action;
          const curCap = host.getCapabilitiesMapState()[app.id];
          if (action === 'search_commands') {
            const q = String(raw?.query || '').trim().toLowerCase();
            const catFilter = String(raw?.category || '').trim().toLowerCase();
            let list = curCap?.commands || [];
            // If window is currently running, read live enabled states if available.
            const live = host.findOpenAppWindow(app.id)?.craft?.api;
            if (live?.commands) {
              try {
                const liveSummary = summarizeCommands(await live.commands());
                list = liveSummary.commands;
              } catch {
                // Keep cached commands
              }
            }
            const filtered = list.filter((c) => {
              const matchesQuery =
                !q ||
                c.id.toLowerCase().includes(q) ||
                c.label.toLowerCase().includes(q) ||
                c.location.toLowerCase().includes(q);
              const matchesCat = !catFilter || c.location.toLowerCase().includes(catFilter);
              return matchesQuery && matchesCat;
            });
            return {
              appId: app.id,
              installedTag: inst.installedTag,
              totalCommands: list.length,
              matchCount: filtered.length,
              matches: filtered.slice(0, 35),
            };
          }

          const { win,api } = await ensureRunningCraftApi(app.id);
          if (action === 'docInspect') return api.docInspect();
          if (action === 'uiInspect') return api.uiInspect();
          if (action === 'execute') {
            if (!raw?.command) throw new Error('Parameter "command" fehlt.');
            const execRes = await api.execute(raw.command, raw.params || {});
            // Dismiss backstage/welcome screen via Craft's control API so document edits appear live.
            if (!/^(ui\.backstage|file\.(info|options|recover|properties|protect|versions|compatibility|share)|tools\.customize)/i.test(raw.command)) {
              try {
                const uiState = typeof api.uiInspect === 'function' ? await api.uiInspect() : null;
                if (uiState?.ui?.backstage && typeof api.request === 'function') {
                  await api.request('ui.key', { key: 'Escape' }).catch(() => {});
                }
              } catch {
                // ignore optional backstage dismissal failure
              }
            }
            win.refreshFiles?.();
            return execRes;
          }
          throw new Error(`Unbekannte Aktion: ${action}`);
        },
      });
    }
  }

  function syncTools() {
    syncQueue = syncQueue
      .then(() => registerAllToolsInternal())
      .catch(() => {});
    return syncQueue;
  }

  async function onAppUninstalled(appId) {
    await deleteAppCapabilities(appId);
    await host.reloadCapabilitiesAndSync();
  }

  return {
    supported: hasNativeWebMcp,
    get toolCount() { return toolCount; },
    syncTools,
    onAppUninstalled,
  };
}
