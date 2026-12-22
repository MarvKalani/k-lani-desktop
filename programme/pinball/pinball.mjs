// Nova Drive Pinball for K-LANI Desktop.
// Classic tall vertical scrolling arcade pinball with 4 distinct table layouts
// (Nova Drive, Turbo Overdrive, Crypt of Shadows, Nitro Motocross with fire rings),
// bespoke playfield artwork, 3D acrylic plastics, elevated wireform ramps,
// standup targets, mystery kickouts, Hurry-Up jackpots, true 128x32 amber LED DMD,
// race / crypt / stunt-ring mechanics, multi-ball wizard modes, exact 24-degree
// tangent inlanes, authoritative flippers, physical spring plunger, temporary 4s TILT,
// multi-genre Jukebox (12 tracks + custom MP3 import), customizable keys, gamepad & highscores,
// aimable flippers, a goal line that always names the next shot, rivals and medals.
// Pure ESM, zero external dependencies, zero <form> tags (sandbox="allow-scripts" safe).

const STYLE = `
.pb-root{--bg:#060711;--panel:#0f1428;--line:#2a355b;--ink:#f2f5ff;--soft:#95a8d4;--amber:#ffaa22;--amber2:#ffd97d;--cyan:#39e5ff;--mag:#ff47a3;--ok:#3ee58d;position:fixed;inset:0;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 0%,#241c58 0%,#0c1028 48%,#04050c 100%);color:var(--ink);font:13px system-ui,sans-serif;user-select:none;overflow:hidden;color-scheme:dark}
.pb-root *{box-sizing:border-box}
.pb-root [hidden]{display:none!important}
.pb-head{flex:none;display:flex;align-items:center;gap:6px;padding:6px 10px;background:linear-gradient(180deg,#181d38,#0b0e1f);border-bottom:1px solid #303e6b;box-shadow:0 2px 12px rgba(0,0,0,.5)}
.pb-brand{font-weight:900;letter-spacing:.1em;text-transform:uppercase;font-size:12px;background:linear-gradient(90deg,#ffd97d,#39e5ff);-webkit-background-clip:text;background-clip:text;color:transparent;margin-right:auto;white-space:nowrap}
.pb-btn{font:650 12px system-ui,sans-serif;color:var(--ink);background:linear-gradient(180deg,#202a4e,#131932);border:1px solid #3b4e82;border-radius:6px;padding:5px 9px;cursor:pointer;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.1)}
.pb-btn:hover{background:linear-gradient(180deg,#2c3a6a,#1a2346);border-color:#5f7dc9}
.pb-btn:focus-visible{outline:2px solid var(--cyan);outline-offset:1px}
.pb-btn.on{background:linear-gradient(180deg,#194466,#102944);border-color:var(--cyan);color:var(--cyan)}
.pb-btn.pri{background:linear-gradient(180deg,#ffbf47,#d96b00);border-color:#ffe299;color:#1b0c00;font-weight:800;box-shadow:0 2px 10px rgba(255,160,30,.38)}
.pb-btn.pri:hover{filter:brightness(1.08)}
.pb-stage{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 10px 6px;gap:6px;position:relative}
.pb-cabinet{height:100%;max-height:100%;max-width:100%;width:fit-content;display:flex;flex-direction:column;align-items:stretch;background:linear-gradient(90deg,#252d4e 0%,#0b0e1e 4%,#0b0e1e 96%,#252d4e 100%);border:2px solid #4d63a1;border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,.84),0 0 42px rgba(57,229,255,.16),inset 0 0 0 1px rgba(255,255,255,.12);overflow:hidden;position:relative}
.pb-dmd-wrap{flex:none;width:100%;padding:6px 8px 5px;background:linear-gradient(180deg,#1e243c,#0c1020);border-bottom:2px solid #3f4c75;display:flex;flex-direction:column;align-items:center;gap:4px}
.pb-dmd{width:100%;max-width:480px;aspect-ratio:4/1;display:block;border-radius:5px;border:2px solid #63441b;background:#100801;box-shadow:inset 0 0 18px rgba(0,0,0,.92),0 0 16px rgba(255,148,20,.2)}
.pb-goal{width:100%;max-width:480px;min-height:19px;font:750 12px/1.25 system-ui,sans-serif;text-align:center;color:#fff3cf;background:#080c1c;border:1px solid #39487a;border-radius:5px;padding:2px 8px}
.pb-goal.hurry{color:#1b0c00;background:#ffc14a;border-color:#ffe7ad}
.pb-medals{font-size:11px;letter-spacing:.12em;color:#3b4977}
.pb-medals b{color:#ffd97d;font-weight:400}
.pb-near{color:#ffd97d!important;font-weight:700}
.pb-missions{width:100%;max-width:480px;display:flex;gap:5px;justify-content:center;align-items:center}
.pb-star{flex:1;font:800 9.5px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.04em;text-align:center;padding:2px 4px;border-radius:4px;border:1px solid #2a3458;background:#0a0e1d;color:#5f709c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-star.active{color:#120800;background:linear-gradient(180deg,#ffe08a,#ff9b19);border-color:#fff2bd;box-shadow:0 0 10px rgba(255,170,34,.6)}
.pb-star.done{color:#eafff3;background:linear-gradient(180deg,#199962,#0f6640);border-color:#6bffbc;box-shadow:0 0 8px rgba(62,229,141,.38)}
.pb-canvas-wrap{flex:1;min-height:0;min-width:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(90deg,#151b32 0%,#060814 14%,#060814 86%,#151b32 100%);position:relative;overflow:hidden}
.pb-canvas{height:100%;width:auto;max-width:100%;max-height:100%;object-fit:contain;display:block;touch-action:none}
.pb-touch{flex:none;width:100%;max-width:496px;display:grid;grid-template-columns:1.1fr .7fr .85fr 1.1fr;gap:6px;padding:0 2px}
.pb-pad{font:800 12px system-ui,sans-serif;color:var(--ink);background:linear-gradient(180deg,#1e2849,#10162c);border:1px solid #3c4f86;border-radius:8px;padding:8px 6px;cursor:pointer;touch-action:none;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.pb-pad:active,.pb-pad.held{background:linear-gradient(180deg,#2c4b85,#19315e);border-color:var(--cyan);color:var(--cyan);box-shadow:0 0 12px rgba(57,229,255,.4)}
.pb-pad.plunge{background:linear-gradient(180deg,#442d10,#241707);border-color:#a57128;color:var(--amber2)}
.pb-pad.plunge:active,.pb-pad.plunge.held{background:linear-gradient(180deg,#6e4511,#3d2405);border-color:#ffe499;box-shadow:0 0 12px rgba(255,180,40,.45)}
.pb-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;background:rgba(5,7,18,.74);backdrop-filter:blur(3px);text-align:center;gap:8px;z-index:10;overflow:auto}
.pb-card{width:min(380px,100%);max-height:100%;overflow:auto;background:rgba(15,20,42,.95);border:1px solid #4c62a0;border-radius:14px;padding:14px 16px;box-shadow:0 24px 60px rgba(0,0,0,.72),0 0 32px rgba(255,71,163,.18);display:flex;flex-direction:column;gap:8px}
.pb-card h2{margin:0;font-size:21px;font-weight:900;letter-spacing:.06em;background:linear-gradient(90deg,#ffe08a,#ff7ac0,#39e5ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.pb-card p{margin:0;color:var(--soft);line-height:1.45;font-size:12.5px}
.pb-card .pb-big{font:900 26px ui-monospace,monospace;color:#ffd97d;letter-spacing:.06em}
.pb-keys{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;text-align:left;font-size:12px;color:#dbe6ff;margin:4px 0}
.pb-keys kbd{font:700 11px ui-monospace,monospace;background:#1f2c52;border:1px solid #48619e;border-radius:4px;padding:1px 6px;color:var(--amber2);white-space:nowrap}
.pb-card.wide{width:min(430px,100%)}
.pb-remap{display:flex;flex-direction:column;gap:6px;text-align:left}
.pb-remap-row{display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;font-size:12px;color:#dbe6ff}
.pb-keybind{font:700 11px ui-monospace,monospace;color:var(--amber2);background:#121933;border:1px solid #48619e;border-radius:6px;padding:5px 9px;cursor:pointer;min-width:118px;max-width:210px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-keybind:hover{border-color:var(--cyan);color:#fff}
.pb-keybind.listening{border-color:#ffd97d;background:#3a2709;color:#ffe699;box-shadow:0 0 12px rgba(255,190,60,.45)}
.pb-keyadd{font:800 13px system-ui,sans-serif;color:var(--cyan);background:#11223d;border:1px solid #355f8f;border-radius:6px;width:26px;height:26px;padding:0;cursor:pointer;line-height:1}
.pb-keyadd:hover{background:#193560;border-color:var(--cyan)}
.pb-row-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.pb-card.lobby{width:min(490px,100%);padding:13px 14px}
.pb-tables{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.pb-tcard{display:flex;flex-direction:column;gap:3px;padding:5px;border-radius:9px;border:2px solid #2e3e6e;background:#0a0f22;cursor:pointer;color:var(--ink);text-align:center;transition:transform .12s,border-color .12s,box-shadow .12s}
.pb-tcard:hover{border-color:#6888d4;transform:translateY(-1px)}
.pb-tcard.active{border-color:var(--accent,var(--cyan));box-shadow:0 0 16px rgba(57,229,255,.35);background:#121a3a}
.pb-tthumb{width:100%;aspect-ratio:3/4;border-radius:5px;display:block;background:#070a18}
.pb-tname{font:900 9.2px ui-monospace,monospace;letter-spacing:.03em;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-ttag{font:600 8px system-ui,sans-serif;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-thigh{font:700 9.2px ui-monospace,monospace;color:var(--amber2)}
.pb-sliders{display:flex;flex-direction:column;gap:10px;text-align:left}
.pb-srow{display:flex;flex-direction:column;gap:4px}
.pb-shead{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#dbe6ff}
.pb-sval{font:800 11.5px ui-monospace,monospace;color:var(--amber2)}
.pb-range{width:100%;accent-color:#39e5ff;cursor:pointer}
.pb-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.pb-juke{display:flex;flex-direction:column;gap:6px;text-align:left;padding:8px 9px;background:#080d1c;border:1px solid #2b3a66;border-radius:10px}
.pb-juke-top{display:flex;align-items:center;gap:6px}
.pb-juke-now{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.pb-juke-title{font:800 11.5px system-ui,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb-juke-meta{font:700 9.5px ui-monospace,monospace;color:var(--cyan)}
.pb-genres{display:flex;gap:4px;flex-wrap:wrap}
.pb-genre{font:700 10px system-ui,sans-serif;padding:3px 7px;border-radius:99px;border:1px solid #30416e;background:#101730;color:var(--soft);cursor:pointer}
.pb-genre:hover{border-color:#5d7dc7;color:#fff}
.pb-genre.active{background:rgba(57,229,255,.16);border-color:var(--cyan);color:var(--cyan)}
.pb-tracks{display:flex;flex-direction:column;gap:4px;max-height:118px;overflow:auto;padding-right:2px}
.pb-trow{display:flex;gap:5px;align-items:center}
.pb-trow .pb-tplay{flex:1}
.pb-trow.off .pb-tplay{opacity:.48;text-decoration:line-through}
.pb-tdel{font:800 10px system-ui,sans-serif;padding:4px 6px;border-radius:6px;border:1px solid #6b3040;background:#24111a;color:#ff8b9d;cursor:pointer}
.pb-tdel:hover{background:#3d1928;border-color:#ff5d77}
.pb-juke-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.pb-file-in{display:none}
.pb-tplay{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;padding:4px 8px;border-radius:6px;border:1px solid #26345c;background:#0f162c;color:#dbe6ff;font:650 11px system-ui,sans-serif;cursor:pointer;text-align:left}
.pb-tplay:hover{border-color:#5676bf;background:#172244}
.pb-tplay.active{border-color:var(--cyan);background:#122a47;color:#fff}
.pb-tplay-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pb-tplay-tag{font:700 9px ui-monospace,monospace;color:var(--amber2);white-space:nowrap}
.pb-ttog{font:750 10px system-ui,sans-serif;padding:4px 7px;border-radius:6px;border:1px solid #344775;background:#121933;color:#95a8d4;cursor:pointer;min-width:38px}
.pb-ttog.on{background:#12382b;border-color:#3ee58d;color:#7dffbd}
.pb-head{gap:4px;padding:6px 8px}
.pb-btn{padding:5px 7px;font-size:11.5px}
.pb-scores{display:grid;grid-template-columns:28px 54px 1fr;gap:4px 8px;font:700 12.5px ui-monospace,monospace;text-align:left;padding:9px 12px;background:#080c19;border:1px solid #2b3a66;border-radius:8px;color:#dbe6ff}
.pb-scores .hi{color:var(--amber2)}
.pb-scores .sc{text-align:right;color:var(--cyan)}
.pb-hs-form{display:flex;gap:8px;justify-content:center;align-items:center}
.pb-hs-input{width:92px;text-align:center;text-transform:uppercase;font:900 20px ui-monospace,monospace;letter-spacing:.22em;padding:7px;border-radius:7px;border:2px solid var(--amber);background:#090d1c;color:var(--amber2)}
.pb-hs-input:focus{outline:none;border-color:var(--cyan);box-shadow:0 0 12px rgba(57,229,255,.35)}
.pb-foot{flex:none;display:flex;justify-content:space-between;align-items:center;padding:3px 10px;font-size:11px;color:var(--soft);background:rgba(7,9,18,.95);border-top:1px solid #202a49}
.pb-status{color:#b6c6ec}
.pb-status.ok{color:var(--ok)}
.pb-status.bad{color:#ff8b9d}
@media(hover:hover) and (pointer:fine){.pb-touch{display:none}}
@media(min-width:720px) and (min-aspect-ratio:11/10){
  .pb-stage{padding:4px 8px;gap:4px}
  .pb-cabinet{flex-direction:row-reverse;height:100%;max-width:100%;width:auto}
  .pb-dmd-wrap{width:clamp(210px,28vw,310px);height:100%;justify-content:flex-start;padding:10px;gap:10px;border-bottom:0;border-left:2px solid #3f4c75}
  .pb-dmd{max-width:100%;width:100%}
  .pb-missions{max-width:100%;width:100%;flex-wrap:wrap}
  .pb-canvas-wrap{flex:1 1 auto;height:100%;width:auto;min-width:0}
  .pb-canvas{height:100%;width:auto;max-width:100%;max-height:100%}
}
@media(max-width:719px),(max-aspect-ratio:109/100){
  .pb-stage{padding:3px 4px;gap:4px}
  .pb-dmd-wrap{padding:4px 6px 3px;gap:3px}
  .pb-dmd{max-height:clamp(42px,11vh,84px);width:auto;max-width:100%}
  .pb-star{font-size:8px;padding:1px 3px}
}
@media(max-height:640px){
  .pb-head{padding:3px 6px;gap:4px}
  .pb-btn{padding:4px 6px;font-size:11px}
  .pb-foot{display:none}
  .pb-pad{padding:6px 4px;font-size:11px}
}
@media(min-width:720px) and (max-height:660px){
  .pb-card.wide{width:min(700px,100%);padding:12px 14px;gap:8px}
  .pb-card.wide .pb-sliders{display:grid;grid-template-columns:230px 1fr;gap:8px 14px;align-items:start}
  .pb-card.wide .pb-shead:has(+ .pb-juke){display:none}
  .pb-card.wide .pb-juke{grid-column:2;grid-row:1 / span 4}
  .pb-card.wide .pb-srow,.pb-card.wide .pb-seg{grid-column:1}
  .pb-card.wide .pb-tracks{max-height:130px}
}
@media(max-width:480px){.pb-brand{display:none}.pb-pad{padding:8px 4px;font-size:11px}.pb-star{font-size:8px;padding:2px}}
`;

const TRANSLATIONS = {
  en: {
    "Neues Spiel": "New game",
    "Nochmal spielen": "Play again",
    "Tisch wählen und losspielen": "Choose a table and play",
    "TILT! Flipper gleich wieder frei": "TILT! Flippers are back in a moment",
    "Skill-Shot: Mit den Flippern das goldene Licht verschieben": "Skill shot: move the golden light with the flippers",
    "HURRY-UP einlösen, schnell!": "Cash in the HURRY-UP, quick!",
    "Burgtor zerstören: noch {0} Treffer": "Destroy the castle gate: {0} hits left",
    "Rampen und Boxenstopp: SUPER-JACKPOT": "Ramps and pit stop: SUPER JACKPOT",
    "SUPER-JACKPOT: {0} treffen": "SUPER JACKPOT: hit the {0}",
    "JACKPOT: {0} treffen": "JACKPOT: hit the {0}",
    "Kugel einschließen: {0} ({1}/3)": "Lock the ball: {0} ({1}/3)",
    "Platz {0}: Rampen abwechselnd treffen, 2 Plätze auf einmal": "Place {0}: alternate the ramps to pass 2 cars at once",
    "Feuerringe zünden: {0} von 3": "Light the fire rings: {0} of 3",
    "Tor offen: {0} treffen, Siegel brechen": "Gate open: hit the {0}, break a seal",
    "Mission starten: {0} treffen": "Start a mission: hit the {0}",
    "Bumper treffen: noch {0}": "Hit the bumpers: {0} left",
    "Rampe oder Orbit: noch {0}": "Ramp or orbit: {0} left",
    "Zielscheiben abräumen: noch {0}": "Knock down targets: {0} left",
    "Rampen, Orbit oder Kern: noch {0}": "Ramps, orbit or core: {0} left",
    "Nova-Kern treffen: noch {0}": "Hit the nova core: {0} left",
    "Nova-Kern": "nova core",
    "Boxenstopp": "pit stop",
    "Sarg": "coffin",
    "Stunt-Loch": "stunt hole",
    "Nur noch {0} Punkte bis {1}": "Only {0} points short of {1}",
    "Medaillen: Bronze, Silber, Gold und Meistermodus": "Medals: bronze, silver, gold and wizard mode",
    "So zielst du: Triffst du die Kugel nahe am Drehpunkt, fliegt sie zur eigenen Seite. An der Flipperspitze fliegt sie auf die andere Seite. Leuchtende Pfeile zeigen das nächste Ziel.": "How to aim: hit the ball near the pivot and it flies to the same side. At the tip of the flipper it flies across the table. Glowing arrows show the next target.",
    "Pause": "Pause",
    "Weiter": "Resume",
    "Musik": "Music",
    "Ton": "Sound",
    "Audio": "Audio",
    "Tische": "Tables",
    "Spielen": "Play",
    "Tisch wählen": "Choose table",
    "Audio & Kamera": "Audio & Camera",
    "Musik-Lautstärke": "Music volume",
    "Effekte-Lautstärke": "Effects volume",
    "Kamera": "Camera",
    "Scroll-Kamera": "Scroll camera",
    "Gesamter Tisch": "Full table",
    "Jukebox": "Jukebox",
    "Nächster Track": "Next track",
    "Vorheriger Track": "Previous track",
    "Auto-Wechsel": "Auto-advance",
    "Alle": "All",
    "Eigene": "Custom",
    "Alle Tracks deaktiviert": "All tracks disabled",
    "Eigenes MP3 laden …": "Load custom MP3 …",
    "Eigene MP3": "Custom MP3",
    "Track entfernen": "Remove track",
    "Keine gültige Audiodatei.": "Not a valid audio file.",
    "An": "On",
    "Aus": "Off",
    "Einstellungen gespeichert.": "Settings saved.",
    "Musik an": "Music on",
    "Musik aus": "Music off",
    "Effekte an": "Effects on",
    "Effekte aus": "Effects off",
    "Hilfe": "Help",
    "Tasten": "Keys",
    "Tastenbelegung": "Key bindings",
    "Klicke auf eine Aktion und drücke die gewünschte Taste (Esc bricht ab).": "Click an action and press the desired key (Esc cancels).",
    "Taste drücken …": "Press a key …",
    "Weitere Taste hinzufügen": "Add another key",
    "Standard": "Defaults",
    "Rütteln links": "Nudge left",
    "Rütteln vorne": "Nudge forward",
    "Rütteln rechts": "Nudge right",
    "Tastenbelegung gespeichert.": "Key bindings saved.",
    "Tastenbelegung zurückgesetzt.": "Key bindings reset to defaults.",
    "Tasten anpassen": "Customize keys",
    "Schließen": "Close",
    "Steuerung": "Controls",
    "Linker Flipper": "Left flipper",
    "Rechter + oberer Flipper": "Right + upper flipper",
    "Abziehen (halten & loslassen)": "Plunger (hold & release)",
    "Rütteln / Nudge": "Nudge table",
    "Starten": "Start",
    "Links": "Left",
    "Rechts": "Right",
    "Rütteln": "Nudge",
    "Abzug": "Launch",
    "Drücke Enter oder tippe auf „Neues Spiel“.": "Press Enter or click “New game”.",
    "Neuer Highscore!": "New high score!",
    "Gib deine 3 Buchstaben ein:": "Enter your 3 initials:",
    "Speichern": "Save",
    "Bestenliste": "High scores",
    "Pausiert": "Paused",
    "Lokal gespeichert im Ordner „Pinball“.": "Saved locally in the “Pinball” folder.",
    "Highscore lokal gespeichert.": "High score saved locally.",
    "Speichern fehlgeschlagen.": "Save failed.",
    "Highscores gelten in dieser Sitzung (Ordner nicht freigegeben).": "High scores apply to this session only (folder not permitted).",
    "Starte Missionen im Nova-Kern (5 Missionen → SUPERNOVA!), triff die Hyper-Rampe für Kombos, N-O-V für Bonus, D-R-I-V für LOCK & Kickback, A-C-E für Extra-Ball.": "Start missions in the Nova Core (5 missions → SUPERNOVA!), shoot the Hyper Ramp for combos, N-O-V for bonus, D-R-I-V for LOCK & kickback, A-C-E for extra ball.",
  },
  fr: {
    "Neues Spiel": "Nouvelle partie",
    "Nochmal spielen": "Rejouer",
    "Tisch wählen und losspielen": "Choisis une table et joue",
    "TILT! Flipper gleich wieder frei": "TILT ! Les flippers reviennent vite",
    "Skill-Shot: Mit den Flippern das goldene Licht verschieben": "Skill shot : déplace la lumière dorée avec les flippers",
    "HURRY-UP einlösen, schnell!": "Encaisse le HURRY-UP, vite !",
    "Burgtor zerstören: noch {0} Treffer": "Détruis la porte : encore {0} coups",
    "Rampen und Boxenstopp: SUPER-JACKPOT": "Rampes et stand : SUPER JACKPOT",
    "SUPER-JACKPOT: {0} treffen": "SUPER JACKPOT : vise {0}",
    "JACKPOT: {0} treffen": "JACKPOT : vise {0}",
    "Kugel einschließen: {0} ({1}/3)": "Verrouille la bille : {0} ({1}/3)",
    "Platz {0}: Rampen abwechselnd treffen, 2 Plätze auf einmal": "Place {0} : alterne les rampes pour doubler 2 voitures",
    "Feuerringe zünden: {0} von 3": "Allume les anneaux de feu : {0} sur 3",
    "Tor offen: {0} treffen, Siegel brechen": "Porte ouverte : vise {0}, brise un sceau",
    "Mission starten: {0} treffen": "Lance une mission : vise {0}",
    "Bumper treffen: noch {0}": "Touche les bumpers : encore {0}",
    "Rampe oder Orbit: noch {0}": "Rampe ou orbite : encore {0}",
    "Zielscheiben abräumen: noch {0}": "Abats les cibles : encore {0}",
    "Rampen, Orbit oder Kern: noch {0}": "Rampes, orbite ou noyau : encore {0}",
    "Nova-Kern treffen: noch {0}": "Vise le noyau Nova : encore {0}",
    "Nova-Kern": "le noyau Nova",
    "Boxenstopp": "le stand",
    "Sarg": "le cercueil",
    "Stunt-Loch": "le trou à cascades",
    "Nur noch {0} Punkte bis {1}": "Plus que {0} points jusqu’à {1}",
    "Medaillen: Bronze, Silber, Gold und Meistermodus": "Médailles : bronze, argent, or et mode ultime",
    "So zielst du: Triffst du die Kugel nahe am Drehpunkt, fliegt sie zur eigenen Seite. An der Flipperspitze fliegt sie auf die andere Seite. Leuchtende Pfeile zeigen das nächste Ziel.": "Pour viser : près de l’axe du flipper, la bille part du même côté. À la pointe, elle traverse la table. Les flèches lumineuses montrent la prochaine cible.",
    "Pause": "Pause",
    "Weiter": "Reprendre",
    "Musik": "Musique",
    "Ton": "Son",
    "Audio": "Audio",
    "Tische": "Tables",
    "Spielen": "Jouer",
    "Tisch wählen": "Choisir une table",
    "Audio & Kamera": "Audio et caméra",
    "Musik-Lautstärke": "Volume musique",
    "Effekte-Lautstärke": "Volume effets",
    "Kamera": "Caméra",
    "Scroll-Kamera": "Caméra défilante",
    "Gesamter Tisch": "Table entière",
    "Jukebox": "Jukebox",
    "Nächster Track": "Piste suivante",
    "Vorheriger Track": "Piste précédente",
    "Auto-Wechsel": "Enchaîner",
    "Alle": "Tous",
    "Eigene": "Perso",
    "Alle Tracks deaktiviert": "Toutes les pistes désactivées",
    "Eigenes MP3 laden …": "Charger un MP3 …",
    "Eigene MP3": "MP3 perso",
    "Track entfernen": "Supprimer la piste",
    "Keine gültige Audiodatei.": "Fichier audio invalide.",
    "An": "Oui",
    "Aus": "Non",
    "Einstellungen gespeichert.": "Paramètres enregistrés.",
    "Musik an": "Musique activée",
    "Musik aus": "Musique coupée",
    "Effekte an": "Effets activés",
    "Effekte aus": "Effets coupés",
    "Hilfe": "Aide",
    "Tasten": "Touches",
    "Tastenbelegung": "Configuration des touches",
    "Klicke auf eine Aktion und drücke die gewünschte Taste (Esc bricht ab).": "Clique sur une action puis appuie sur la touche souhaitée (Échap annule).",
    "Taste drücken …": "Appuie sur une touche …",
    "Weitere Taste hinzufügen": "Ajouter une autre touche",
    "Standard": "Par défaut",
    "Rütteln links": "Secouer à gauche",
    "Rütteln vorne": "Secouer devant",
    "Rütteln rechts": "Secouer à droite",
    "Tastenbelegung gespeichert.": "Touches enregistrées.",
    "Tastenbelegung zurückgesetzt.": "Touches réinitialisées.",
    "Tasten anpassen": "Personnaliser les touches",
    "Schließen": "Fermer",
    "Steuerung": "Commandes",
    "Linker Flipper": "Flipper gauche",
    "Rechter + oberer Flipper": "Flipper droit + haut",
    "Abziehen (halten & loslassen)": "Lanceur (maintenir et relâcher)",
    "Rütteln / Nudge": "Secouer la table",
    "Starten": "Démarrer",
    "Links": "Gauche",
    "Rechts": "Droite",
    "Rütteln": "Secouer",
    "Abzug": "Lancer",
    "Drücke Enter oder tippe auf „Neues Spiel“.": "Appuie sur Entrée ou clique sur « Nouvelle partie ».",
    "Neuer Highscore!": "Nouveau record !",
    "Gib deine 3 Buchstaben ein:": "Saisis tes 3 initiales :",
    "Speichern": "Enregistrer",
    "Bestenliste": "Meilleurs scores",
    "Pausiert": "En pause",
    "Lokal gespeichert im Ordner „Pinball“.": "Enregistré localement dans le dossier « Pinball ».",
    "Highscore lokal gespeichert.": "Record enregistré localement.",
    "Speichern fehlgeschlagen.": "Échec de l’enregistrement.",
    "Highscores gelten in dieser Sitzung (Ordner nicht freigegeben).": "Les scores ne sont gardés que pour cette session (dossier non autorisé).",
    "Starte Missionen im Nova-Kern (5 Missionen → SUPERNOVA!), triff die Hyper-Rampe für Kombos, N-O-V für Bonus, D-R-I-V für LOCK & Kickback, A-C-E für Extra-Ball.": "Lance les missions dans le noyau Nova (5 missions → SUPERNOVA !), vise l’Hyper-Rampe pour les combos, N-O-V pour le bonus, D-R-I-V pour LOCK et kickback, A-C-E pour bille bonus.",
  },
  es: {
    "Neues Spiel": "Nueva partida",
    "Nochmal spielen": "Jugar otra vez",
    "Tisch wählen und losspielen": "Elige una mesa y juega",
    "TILT! Flipper gleich wieder frei": "¡TILT! Los flippers vuelven enseguida",
    "Skill-Shot: Mit den Flippern das goldene Licht verschieben": "Skill shot: mueve la luz dorada con los flippers",
    "HURRY-UP einlösen, schnell!": "¡Cobra el HURRY-UP, rápido!",
    "Burgtor zerstören: noch {0} Treffer": "Destruye la puerta: faltan {0} golpes",
    "Rampen und Boxenstopp: SUPER-JACKPOT": "Rampas y box: SUPER JACKPOT",
    "SUPER-JACKPOT: {0} treffen": "SUPER JACKPOT: apunta y dispara, {0}",
    "JACKPOT: {0} treffen": "JACKPOT: apunta y dispara, {0}",
    "Kugel einschließen: {0} ({1}/3)": "Bloquea la bola: {0} ({1}/3)",
    "Platz {0}: Rampen abwechselnd treffen, 2 Plätze auf einmal": "Puesto {0}: alterna las rampas y adelanta a 2",
    "Feuerringe zünden: {0} von 3": "Enciende los aros de fuego: {0} de 3",
    "Tor offen: {0} treffen, Siegel brechen": "Puerta abierta: {0}, rompe un sello",
    "Mission starten: {0} treffen": "Inicia una misión: {0}",
    "Bumper treffen: noch {0}": "Golpea los bumpers: faltan {0}",
    "Rampe oder Orbit: noch {0}": "Rampa u órbita: faltan {0}",
    "Zielscheiben abräumen: noch {0}": "Derriba los blancos: faltan {0}",
    "Rampen, Orbit oder Kern: noch {0}": "Rampas, órbita o núcleo: faltan {0}",
    "Nova-Kern treffen: noch {0}": "Dispara al núcleo Nova: faltan {0}",
    "Nova-Kern": "el núcleo Nova",
    "Boxenstopp": "el box",
    "Sarg": "el ataúd",
    "Stunt-Loch": "el hoyo acrobático",
    "Nur noch {0} Punkte bis {1}": "Solo faltan {0} puntos para {1}",
    "Medaillen: Bronze, Silber, Gold und Meistermodus": "Medallas: bronce, plata, oro y modo maestro",
    "So zielst du: Triffst du die Kugel nahe am Drehpunkt, fliegt sie zur eigenen Seite. An der Flipperspitze fliegt sie auf die andere Seite. Leuchtende Pfeile zeigen das nächste Ziel.": "Cómo apuntar: cerca del eje del flipper, la bola sale hacia el mismo lado. En la punta cruza la mesa. Las flechas luminosas muestran el siguiente objetivo.",
    "Pause": "Pausa",
    "Weiter": "Continuar",
    "Musik": "Música",
    "Ton": "Sonido",
    "Audio": "Audio",
    "Tische": "Mesas",
    "Spielen": "Jugar",
    "Tisch wählen": "Elegir mesa",
    "Audio & Kamera": "Audio y cámara",
    "Musik-Lautstärke": "Volumen música",
    "Effekte-Lautstärke": "Volumen efectos",
    "Kamera": "Cámara",
    "Scroll-Kamera": "Cámara con scroll",
    "Gesamter Tisch": "Mesa completa",
    "Jukebox": "Jukebox",
    "Nächster Track": "Siguiente pista",
    "Vorheriger Track": "Pista anterior",
    "Auto-Wechsel": "Auto-cambio",
    "Alle": "Todos",
    "Eigene": "Propias",
    "Alle Tracks deaktiviert": "Todas las pistas desactivadas",
    "Eigenes MP3 laden …": "Cargar MP3 propio …",
    "Eigene MP3": "MP3 propio",
    "Track entfernen": "Eliminar pista",
    "Keine gültige Audiodatei.": "Archivo de audio no válido.",
    "An": "Sí",
    "Aus": "No",
    "Einstellungen gespeichert.": "Ajustes guardados.",
    "Musik an": "Música activada",
    "Musik aus": "Música silenciada",
    "Effekte an": "Efectos activados",
    "Effekte aus": "Efectos silenciados",
    "Hilfe": "Ayuda",
    "Tasten": "Teclas",
    "Tastenbelegung": "Asignación de teclas",
    "Klicke auf eine Aktion und drücke die gewünschte Taste (Esc bricht ab).": "Haz clic en una acción y pulsa la tecla deseada (Esc cancela).",
    "Taste drücken …": "Pulsa una tecla …",
    "Weitere Taste hinzufügen": "Añadir otra tecla",
    "Standard": "Predeterminado",
    "Rütteln links": "Golpear izquierda",
    "Rütteln vorne": "Golpear arriba",
    "Rütteln rechts": "Golpear derecha",
    "Tastenbelegung gespeichert.": "Teclas guardadas.",
    "Tastenbelegung zurückgesetzt.": "Teclas restablecidas.",
    "Tasten anpassen": "Personalizar teclas",
    "Schließen": "Cerrar",
    "Steuerung": "Controles",
    "Linker Flipper": "Flipper izquierdo",
    "Rechter + oberer Flipper": "Flipper derecho + superior",
    "Abziehen (halten & loslassen)": "Lanzador (mantener y soltar)",
    "Rütteln / Nudge": "Golpear mesa",
    "Starten": "Iniciar",
    "Links": "Izquierda",
    "Rechts": "Derecha",
    "Rütteln": "Golpear",
    "Abzug": "Lanzar",
    "Drücke Enter oder tippe auf „Neues Spiel“.": "Pulsa Intro o haz clic en «Nueva partida».",
    "Neuer Highscore!": "¡Nuevo récord!",
    "Gib deine 3 Buchstaben ein:": "Introduce tus 3 iniciales:",
    "Speichern": "Guardar",
    "Bestenliste": "Mejores puntuaciones",
    "Pausiert": "En pausa",
    "Lokal gespeichert im Ordner „Pinball“.": "Guardado localmente en la carpeta «Pinball».",
    "Highscore lokal gespeichert.": "Récord guardado localmente.",
    "Speichern fehlgeschlagen.": "Error al guardar.",
    "Highscores gelten in dieser Sitzung (Ordner nicht freigegeben).": "Los récords solo duran esta sesión (carpeta no permitida).",
    "Starte Missionen im Nova-Kern (5 Missionen → SUPERNOVA!), triff die Hyper-Rampe für Kombos, N-O-V für Bonus, D-R-I-V für LOCK & Kickback, A-C-E für Extra-Ball.": "Inicia misiones en el núcleo Nova (5 misiones → ¡SUPERNOVA!), dispara a la Hiper-Rampa para combos, N-O-V para bonus, D-R-I-V para LOCK y kickback, A-C-E para bola extra.",
  },
};

// ============================================================================
// Table geometry, physics constants & missions (exported for Node unit tests)
// ============================================================================

const W = 480;
const H = 1160;
const VIEW_H = 800;
const R = 11;
const GRAVITY = 760;
const MAX_SPEED = 1780;
const SUBSTEPS = 8;
const SHOOTER_X = 432;
const SHOOTER_CENTER = 449;
const SHOOTER_REST_Y = 1050;
const SHOOTER_FLOOR_Y = 1124;
const MULT_LEVELS = [1, 2, 3, 5, 8];

function splineFromCtrl(ctrl) {
  const pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const t = s / segs;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push([x, y]);
    }
  }
  pts.push(ctrl[ctrl.length - 1]);
  return pts;
}

export function plungerHeadY(game) {
  return SHOOTER_REST_Y + R + (game.plungerCharge || 0) * 52 - (game.plungerRelease || 0) * 18;
}

function archPoints(cx, cy, rx, ry, startAngle, endAngle, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / steps;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

function polylineSegments(pts, restitution = 0.5, tag = 'wall') {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], restitution, tag });
  }
  return segs;
}

function buildTableGeometry(spec) {
  const DY = H - 900; // +260 px tall lower-playfield expansion!
  const arch = archPoints(242, 200, 224, 182, Math.PI, Math.PI * 2, 32);
  const restRad = (24 * Math.PI) / 180;
  const sin24 = Math.sin(restRad);
  const cos24 = Math.cos(restRad);
  const tan24 = Math.tan(restRad);

  const lfDef = spec.lowerFlippers?.[0] || { x: 132, y: 768 + DY, length: 80, rBase: 11, rTip: 7.5 };
  const rfDef = spec.lowerFlippers?.[1] || { x: 318, y: 768 + DY, length: 80, rBase: 11, rTip: 7.5 };

  const inlaneEndLeftX = lfDef.x + lfDef.rBase * sin24;
  const inlaneEndRightX = rfDef.x - rfDef.rBase * sin24;
  const inlaneEndLeftY = lfDef.y - lfDef.rBase * cos24;
  const inlaneEndRightY = rfDef.y - rfDef.rBase * cos24;
  const inlaneTopY = 616 + DY;
  const inlaneBottomLeftY = inlaneEndLeftY - (inlaneEndLeftX - 54) * tan24;
  const inlaneBottomRightY = inlaneEndRightY - (396 - inlaneEndRightX) * tan24;

  const rolloverDividers = spec.rolloverDividers ?? [
    [148, 104, 148, 156],
    [197, 104, 197, 156],
    [247, 104, 247, 156],
    [296, 104, 296, 156],
  ];

  const slings = Array.isArray(spec.slings)
    ? spec.slings
    : [
        [[90, 588 + DY], [90, 686 + DY], [144, 718 + DY]],
        [[360, 588 + DY], [360, 686 + DY], [306, 718 + DY]],
      ];
  const slingSegments = slings.flatMap((tri, idx) => [
    { x1: tri[0][0], y1: tri[0][1], x2: tri[1][0], y2: tri[1][1], restitution: 0.45, tag: 'sling-back' },
    { x1: tri[1][0], y1: tri[1][1], x2: tri[2][0], y2: tri[2][1], restitution: 0.32, tag: 'sling-back' },
    { x1: tri[0][0], y1: tri[0][1], x2: tri[2][0], y2: tri[2][1], restitution: 1.0, tag: 'sling', slingId: idx, kick: 640 },
  ]);
  const slingPosts = slings.flatMap((tri) => tri.map(([x, y]) => ({ x, y, r: 6 })));

  const segments = [
    ...polylineSegments(arch, 0.42, 'rail'),
    { x1: 18, y1: 200, x2: 18, y2: 736 + DY, restitution: 0.45, tag: 'wall' },
    { x1: 466, y1: 200, x2: 466, y2: 874 + DY, restitution: 0.32, tag: 'wall' },
    { x1: SHOOTER_X, y1: 236, x2: SHOOTER_X, y2: 874 + DY, restitution: 0.45, tag: 'wall' },
    { x1: SHOOTER_X, y1: SHOOTER_FLOOR_Y, x2: 466, y2: SHOOTER_FLOOR_Y, restitution: 0.12, tag: 'floor' },
    { x1: 18, y1: 132, x2: 52, y2: 86, restitution: 0.4, tag: 'rail' },
    // Top rollover dividers
    ...rolloverDividers.map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2, restitution: 0.46, tag: 'divider' })),
    ...spec.extraSegments,
    // Lower apron drain ramps
    { x1: 18, y1: 736 + DY, x2: 162, y2: 858 + DY, restitution: 0.18, tag: 'apron' },
    { x1: SHOOTER_X, y1: 736 + DY, x2: 288, y2: 858 + DY, restitution: 0.18, tag: 'apron' },
    // Exact 24-degree tangent inlanes aligned to top surface of flippers (zero pivot hop!)
    { x1: 54, y1: inlaneTopY, x2: 54, y2: inlaneBottomLeftY, restitution: 0.28, tag: 'guide' },
    { x1: 54, y1: inlaneBottomLeftY, x2: inlaneEndLeftX, y2: inlaneEndLeftY, restitution: 0.04, tag: 'inlane' },
    { x1: 396, y1: inlaneTopY, x2: 396, y2: inlaneBottomRightY, restitution: 0.28, tag: 'guide' },
    { x1: 396, y1: inlaneBottomRightY, x2: inlaneEndRightX, y2: inlaneEndRightY, restitution: 0.04, tag: 'inlane' },
    // Side deflectors into outlanes/inlanes
    { x1: 18, y1: 526 + DY, x2: 46, y2: 572 + DY, restitution: 0.38, tag: 'rubber' },
    { x1: 432, y1: 526 + DY, x2: 404, y2: 572 + DY, restitution: 0.38, tag: 'rubber' },
    ...slingSegments,
    // Closes the pocket between the pivot of an upper flipper and the wall.
    ...(spec.upperFlippers || []).map((f) => ({ x1: f.x, y1: f.y, x2: f.side === 'left' ? 18 : SHOOTER_X, y2: f.y + 36, restitution: 0.3, tag: 'guide' })),
  ];

  const posts = [
    ...rolloverDividers.flatMap(([x1, y1, x2, y2]) => [{ x: x1, y: y1, r: 5 }, { x: x2, y: y2, r: 5 }]),
    ...spec.extraPosts,
    { x: 54, y: inlaneTopY, r: 5 }, { x: 396, y: inlaneTopY, r: 5 },
    ...slingPosts,
    { x: 46, y: 572 + DY, r: 5 }, { x: 404, y: 572 + DY, r: 5 },
  ];

  const upperFlippers = Array.isArray(spec.upperFlippers)
    ? spec.upperFlippers
    : spec.upperFlipper ? [spec.upperFlipper] : [];

  const flippers = [
    {
      id: 'left', side: 'left', x: lfDef.x, y: lfDef.y, length: lfDef.length, rBase: lfDef.rBase, rTip: lfDef.rTip,
      restAngle: restRad, activeAngle: (-30 * Math.PI) / 180, speedUp: 26, speedDown: 15,
    },
    {
      id: 'right', side: 'right', x: rfDef.x, y: rfDef.y, length: rfDef.length, rBase: rfDef.rBase, rTip: rfDef.rTip,
      restAngle: Math.PI - restRad, activeAngle: Math.PI + (30 * Math.PI) / 180, speedUp: 26, speedDown: 15,
    },
    ...upperFlippers,
  ];

  const rawRamps = Array.isArray(spec.ramps)
    ? spec.ramps
    : spec.rampGate
      ? [{ id: 0, gate: spec.rampGate, ctrl: spec.rampCtrl, exitVel: spec.rampExitVel, label: spec.rampLabel, color: spec.rampColor }]
      : [];
  const ramps = rawRamps.map((r, i) => ({
    id: r.id ?? i,
    gate: r.gate,
    path: splineFromCtrl(r.ctrl),
    exitVel: r.exitVel,
    label: r.label || 'RAMP!',
    color: r.color || null,
    fireRingId: r.fireRingId ?? -1,
  }));

  const spinners = Array.isArray(spec.spinners)
    ? spec.spinners.map((sp, i) => ({ id: i, ...sp }))
    : [{ id: 0, x1: 20, y1: 318, x2: 68, y2: 318, cx: 44, cy: 318, label: 'HYPER ORBIT' }];

  let drivIdx = 0;
  let aceIdx = 0;
  const dropTargets = spec.dropTargets.map((t) => ({
    ...t,
    bankIdx: t.bank === 'driv' ? drivIdx++ : aceIdx++,
  }));

  const standupTargets = (spec.standupTargets || []).map((st, i) => ({ id: i, ...st }));
  const fireRings = (spec.fireRings || []).map((fr, i) => ({ id: i, ...fr }));

  return {
    W, H, VIEW_H, R, DY,
    shooterX: SHOOTER_X, shooterCenter: SHOOTER_CENTER, shooterRestY: SHOOTER_REST_Y,
    segments, posts,
    bumpers: spec.bumpers,
    gargoylePosts: spec.gargoylePosts || [],
    centerPost: spec.centerPost || { x: 225, y: 1064, r: 7, alwaysUp: false },
    captiveBall: spec.captiveBall || null,
    castleGate: spec.castleGate || null,
    turntable: spec.turntable || null,
    apronTheme: spec.apronTheme || 'classic',
    centerDial: spec.centerDial || 'mission',
    rollovers: spec.rollovers,
    dropTargets,
    standupTargets,
    mysteryHole: spec.mysteryHole || null,
    fireRings,
    saucer: spec.saucer,
    saucerKick: spec.saucerKick,
    ramps,
    rampGate: ramps[0]?.gate ?? null,
    rampPath: ramps[0]?.path ?? null,
    rampExitVel: ramps[0]?.exitVel ?? null,
    rampLabel: ramps[0]?.label ?? '',
    spinners,
    spinner: spinners[0],
    bashToy: spec.bashToy || null,
    magnet: spec.magnet || null,
    kickback: { x: 36, y: 702 + DY, r: 15 },
    oneWayGate: { x1: SHOOTER_X, y1: 238, x2: 420, y2: 120 },
    topLeftDiverter: spec.topLeftDiverter || { x1: 116, y1: 52, x2: 146, y2: 102 },
    flippers,
    slings,
    plastics: spec.plastics,
    labels: spec.labels,
    arrows: spec.arrows,
    missionCoords: spec.missionCoords,
    bankNames: spec.bankNames,
    standupName: spec.standupName || 'BONUS',
    cardLeft: spec.cardLeft || null,
    cardRight: spec.cardRight,
  };
}

export const TABLES = [
  {
    id: 'nova',
    mode: 'mission',
    name: 'NOVA DRIVE',
    tagline: 'Space Rave · 134 BPM',
    accent: '#39e5ff',
    accent2: '#ff47a3',
    accent3: '#ffaa22',
    artPart: 'art-nova',
    musicPart: 'music-nova',
    musicLoopSec: 28.656,
    skillShotLane: 1,
    wizardName: 'SUPERNOVA!!',
    saucerLabel: 'NOVA',
    helpText: 'Hoher Weltraum-Tisch! Missionen im Nova-Kern (5 → SUPERNOVA!), Hyper- und Warp-Rampe, oberer Nebula-Bumper-Cluster, N-O-V-A Standup-Bank für HURRY-UP, Warp-Mystery-Loch für Sofort-Boni & Multiball!',
    missions: [
      { id: 0, code: 'MTR', name: 'METEOR STORM', target: 7, time: 45, reward: 75000, color: '#39e5ff', hint: 'HIT BUMPERS' },
      { id: 1, code: 'RMP', name: 'HYPER RAMP', target: 2, time: 45, reward: 100000, color: '#ff47a3', hint: 'SHOOT RAMP' },
      { id: 2, code: 'SHD', name: 'SHIELD BREAK', target: 4, time: 50, reward: 125000, color: '#63a4ff', hint: 'DROP TARGETS' },
      { id: 3, code: 'WRP', name: 'WARP RUSH', target: 3, time: 45, reward: 175000, color: '#ffd670', hint: 'MAJOR SHOTS' },
      { id: 4, code: 'MEL', name: 'CORE MELTDOWN', target: 2, time: 45, reward: 250000, color: '#ff5d47', hint: 'SHOOT NOVA' },
    ],
    defaultScores: [
      { name: 'KLA', score: 10000000 },
      { name: 'NVA', score: 5000000 },
      { name: 'ARC', score: 2500000 },
      { name: 'G50', score: 1200000 },
      { name: 'PIN', score: 500000 },
    ],
    geometry: buildTableGeometry({
      extraSegments: [
        { x1: 72, y1: 208, x2: 72, y2: 374, restitution: 0.48, tag: 'rail' },
        { x1: 72, y1: 208, x2: 96, y2: 178, restitution: 0.48, tag: 'rail' },
        { x1: 432, y1: 236, x2: 394, y2: 282, restitution: 0.45, tag: 'rail' },
        { x1: 432, y1: 528, x2: 402, y2: 590, restitution: 0.25, tag: 'guide' },
        { x1: 394, y1: 282, x2: 416, y2: 382, restitution: 0.45, tag: 'wall' },
      ],
      extraPosts: [{ x: 72, y: 374, r: 5 }, { x: 96, y: 178, r: 5 }],
      bumpers: [
        { id: 0, x: 186, y: 236, r: 24, kick: 700, points: 2000, color: '#39e5ff' },
        { id: 1, x: 288, y: 230, r: 24, kick: 700, points: 2000, color: '#ff47a3' },
        { id: 2, x: 236, y: 318, r: 24, kick: 720, points: 2000, color: '#ffaa22' },
        { id: 3, x: 332, y: 318, r: 21, kick: 720, points: 2500, color: '#7dffbd' },
      ],
      rollovers: [
        { id: 0, label: 'N', x: 172.5, y: 130, r: 14 },
        { id: 1, label: 'O', x: 222, y: 130, r: 14 },
        { id: 2, label: 'V', x: 271.5, y: 130, r: 14 },
      ],
      dropTargets: [
        { id: 0, bank: 'driv', label: 'D', x1: 78, y1: 228, x2: 78, y2: 254, color: '#39e5ff' },
        { id: 1, bank: 'driv', label: 'R', x1: 78, y1: 262, x2: 78, y2: 288, color: '#39e5ff' },
        { id: 2, bank: 'driv', label: 'I', x1: 78, y1: 296, x2: 78, y2: 322, color: '#39e5ff' },
        { id: 3, bank: 'driv', label: 'V', x1: 78, y1: 330, x2: 78, y2: 356, color: '#39e5ff' },
        { id: 4, bank: 'ace', label: 'A', x1: 382, y1: 286, x2: 389, y2: 312, color: '#ff47a3' },
        { id: 5, bank: 'ace', label: 'C', x1: 391, y1: 320, x2: 398, y2: 346, color: '#ff47a3' },
        { id: 6, bank: 'ace', label: 'E', x1: 400, y1: 354, x2: 407, y2: 380, color: '#ff47a3' },
      ],
      standupTargets: [
        { label: 'N', x1: 26, y1: 540, x2: 26, y2: 572, color: '#39e5ff', points: 6000 },
        { label: 'O', x1: 26, y1: 582, x2: 26, y2: 614, color: '#39e5ff', points: 6000 },
        { label: 'V', x1: 424, y1: 650, x2: 424, y2: 682, color: '#ff47a3', points: 6000 },
        { label: 'A', x1: 424, y1: 692, x2: 424, y2: 724, color: '#ff47a3', points: 6000 },
      ],
      standupName: 'N-O-V-A',
      mysteryHole: { x: 336, y: 588, r: 17, label: 'WARP', color: '#ffd670' },
      saucer: { x: 118, y: 404, r: 19 },
      saucerKick: { vxMin: 290, vxSpread: 140, vy: 320 },
      ramps: [
        {
          id: 0,
          gate: { x: 152, y: 468, rx: 30, ry: 20 },
          ctrl: [[148, 464], [122, 310], [82, 152], [40, 126], [32, 260], [36, 520], [52, 740], [72, 910]],
          exitVel: { vx: 28, vy: 210 },
          label: 'HYPER RAMP!',
          color: '#ff47a3',
        },
        {
          id: 1,
          gate: { x: 312, y: 468, rx: 30, ry: 20 },
          ctrl: [[312, 468], [342, 318], [374, 190], [412, 176], [414, 310], [410, 560], [396, 750], [378, 910]],
          exitVel: { vx: -28, vy: 210 },
          label: 'WARP RAMP!',
          color: '#39e5ff',
        },
      ],
      upperFlippers: [
        {
          id: 'upperRight', side: 'right', x: 402, y: 590, length: 66, rBase: 9.5, rTip: 6.5,
          restAngle: ((180 - 32) * Math.PI) / 180, activeAngle: ((180 + 26) * Math.PI) / 180, speedUp: 26, speedDown: 15,
        },
      ],
      plastics: [
        { pts: [[432, 236], [394, 282], [416, 382], [432, 408]], colors: ['rgba(255,71,163,0.42)', 'rgba(38,16,74,0.82)'], accent: '#ff9ed1', standoffs: [[422, 254], [420, 388]] },
        { pts: [[18, 786], [46, 832], [46, 868], [18, 858]], colors: ['rgba(57,229,255,0.38)', 'rgba(14,32,76,0.82)'], accent: '#a3f4ff', standoffs: [[26, 804], [38, 856]] },
        { pts: [[432, 786], [404, 832], [404, 868], [432, 858]], colors: ['rgba(255,170,34,0.38)', 'rgba(54,24,10,0.82)'], accent: '#ffe08a', standoffs: [[424, 804], [412, 856]] },
      ],
      labels: [
        ['D-R-I-V', 102, 214, '#7bf5ff'],
        ['A-C-E', 376, 272, '#ff9ed1'],
        ['HYPER RAMP', 162, 502, '#ffe08a'],
        ['WARP RAMP', 312, 502, '#7bf5ff'],
        ['WARP MYSTERY', 336, 558, '#ffd670'],
        ['ORBIT', 44, 360, '#7bf5ff'],
      ],
      arrows: {
        saucer: [128, 464, -0.35],
        ramp: [168, 526, -0.25],
        ramp2: [296, 526, 0.25],
        orbit: [44, 396, 0],
        bump: [236, 384, 0],
        bank: [108, 292, -Math.PI / 2],
      },
      missionCoords: [[146, 784], [182, 808], [225, 818], [268, 808], [304, 784]],
      bankNames: { left: 'D-R-I-V', right: 'A-C-E' },
      cardLeft: ['HIT NOVA: 1-5', 'WARP: MYSTERY!', 'N-O-V-A: HURRY', 'ALL 5: NOVA!'],
      cardRight: ['D-R-I-V: LOCK', 'A-C-E: EXTRA', 'N-O-V: BONUS', '3 LOCKS = 3X!'],
    }),
  },
  {
    id: 'turbo',
    mode: 'race',
    name: 'TURBO OVERDRIVE',
    tagline: 'Hard Acid · 140 BPM',
    accent: '#ff7b29',
    accent2: '#00f0ff',
    accent3: '#ff2f92',
    artPart: 'art-turbo',
    musicPart: 'music-turbo',
    musicLoopSec: 27.429,
    skillShotLane: 1,
    wizardName: 'REDLINE!!',
    saucerLabel: 'PIT',
    helpText: 'Hoher Renn-Tisch ohne Pflicht-Missionen! Überhole von P8 auf P1! Twin X-Rampen für Doppel-Überholen, Captive Nitro Ball (+60 KM/H), T-U-R-B-O Standups für HURRY-UP, Pit-Stop-Mystery-Loch. Bei P1: REDLINE!! (4-Ball 2×).',
    missions: [
      { id: 0, code: 'P7', name: 'POS 7', target: 1, time: 99, reward: 50000, color: '#ff7b29', hint: 'OVERTAKE!' },
      { id: 1, code: 'P5', name: 'POS 5', target: 1, time: 99, reward: 75000, color: '#ff9d2e', hint: 'X-RAMPS!' },
      { id: 2, code: 'P3', name: 'POS 3', target: 1, time: 99, reward: 110000, color: '#ffd670', hint: 'PODIUM!' },
      { id: 3, code: 'P2', name: 'POS 2', target: 1, time: 99, reward: 160000, color: '#00f0ff', hint: 'ALMOST P1!' },
      { id: 4, code: 'P1', name: 'POLE P1', target: 1, time: 99, reward: 260000, color: '#ff2f92', hint: 'REDLINE!!' },
    ],
    defaultScores: [
      { name: 'TRB', score: 80000000 },
      { name: 'N2O', score: 40000000 },
      { name: 'A40', score: 20000000 },
      { name: 'OUT', score: 8000000 },
      { name: 'RPM', score: 3000000 },
    ],
    geometry: buildTableGeometry({
      apronTheme: 'racing',
      centerDial: 'speedo',
      slings: [
        [[360, 848], [360, 946], [306, 978]],
      ],
      centerPost: { x: 225, y: 1064, r: 7, alwaysUp: false },
      captiveBall: { x: 342, restY: 298, minY: 234, maxY: 312, r: 10.5, targetY: 224 },
      rolloverDividers: [
        [130, 102, 130, 154],
        [175, 102, 175, 154],
        [221, 102, 221, 154],
        [267, 102, 267, 154],
        [312, 102, 312, 154],
      ],
      extraSegments: [
        { x1: 72, y1: 210, x2: 72, y2: 356, restitution: 0.48, tag: 'rail' },
        { x1: 72, y1: 210, x2: 96, y2: 184, restitution: 0.48, tag: 'rail' },
        { x1: 18, y1: 526, x2: 56, y2: 586, restitution: 0.25, tag: 'guide' },
        { x1: 329, y1: 220, x2: 329, y2: 304, restitution: 0.45, tag: 'rail' },
        { x1: 355, y1: 220, x2: 355, y2: 304, restitution: 0.45, tag: 'rail' },
        { x1: 329, y1: 220, x2: 355, y2: 220, restitution: 0.55, tag: 'rail' },
        { x1: 378, y1: 342, x2: 378, y2: 432, restitution: 0.48, tag: 'rail' },
      ],
      extraPosts: [
        { x: 72, y: 356, r: 5 }, { x: 96, y: 184, r: 5 },
        { x: 329, y: 304, r: 4.5 }, { x: 355, y: 304, r: 4.5 },
        { x: 378, y: 342, r: 5 }, { x: 378, y: 432, r: 5 },
      ],
      bumpers: [
        { id: 0, x: 148, y: 232, r: 19, kick: 720, points: 2000, color: '#ff7b29' },
        { id: 1, x: 202, y: 204, r: 19, kick: 720, points: 2000, color: '#00f0ff' },
        { id: 2, x: 190, y: 316, r: 20, kick: 720, points: 2500, color: '#ff2f92' },
      ],
      rollovers: [
        { id: 0, label: 'S', x: 152, y: 126, r: 13 },
        { id: 1, label: 'P', x: 198, y: 126, r: 13 },
        { id: 2, label: 'E', x: 244, y: 126, r: 13 },
        { id: 3, label: 'D', x: 290, y: 126, r: 13 },
      ],
      dropTargets: [
        { id: 0, bank: 'driv', label: 'N', x1: 78, y1: 228, x2: 78, y2: 256, color: '#00f0ff' },
        { id: 1, bank: 'driv', label: 'O', x1: 78, y1: 266, x2: 78, y2: 294, color: '#00f0ff' },
        { id: 2, bank: 'driv', label: 'S', x1: 78, y1: 304, x2: 78, y2: 332, color: '#00f0ff' },
        { id: 3, bank: 'ace', label: 'G', x1: 372, y1: 348, x2: 372, y2: 372, color: '#ff7b29' },
        { id: 4, bank: 'ace', label: 'E', x1: 372, y1: 378, x2: 372, y2: 402, color: '#ff7b29' },
        { id: 5, bank: 'ace', label: 'R', x1: 372, y1: 408, x2: 372, y2: 430, color: '#ff7b29' },
      ],
      standupTargets: [
        { label: 'T', x1: 26, y1: 650, x2: 26, y2: 678, color: '#ff7b29', points: 6500 },
        { label: 'U', x1: 26, y1: 688, x2: 26, y2: 716, color: '#ff7b29', points: 6500 },
        { label: 'R', x1: 424, y1: 580, x2: 424, y2: 608, color: '#00f0ff', points: 6500 },
        { label: 'B', x1: 424, y1: 618, x2: 424, y2: 646, color: '#00f0ff', points: 6500 },
        { label: 'O', x1: 424, y1: 656, x2: 424, y2: 684, color: '#ff2f92', points: 6500 },
      ],
      standupName: 'T-U-R-B-O',
      mysteryHole: { x: 112, y: 672, r: 17, label: 'BOOST', color: '#00f0ff' },
      saucer: { x: 258, y: 250, r: 19 },
      saucerKick: { vxMin: -320, vxSpread: 220, vy: 320 },
      ramps: [
        {
          id: 0,
          gate: { x: 142, y: 420, rx: 30, ry: 20 },
          ctrl: [[142, 420], [176, 308], [248, 224], [346, 174], [404, 214], [412, 470], [398, 720], [378, 910]],
          exitVel: { vx: -28, vy: 210 },
          label: 'LEFT X-RAMP!',
          color: '#ff7b29',
        },
        {
          id: 1,
          gate: { x: 308, y: 420, rx: 30, ry: 20 },
          ctrl: [[308, 420], [274, 308], [202, 224], [104, 174], [46, 214], [38, 470], [52, 720], [72, 910]],
          exitVel: { vx: 28, vy: 210 },
          label: 'RIGHT X-RAMP!',
          color: '#00f0ff',
        },
      ],
      spinners: [
        { x1: 20, y1: 318, x2: 68, y2: 318, cx: 44, cy: 318, label: 'TURBO ORBIT L' },
        { x1: 382, y1: 318, x2: 430, y2: 318, cx: 406, cy: 318, label: 'TURBO ORBIT R' },
      ],
      upperFlippers: [
        {
          id: 'upperLeft', side: 'left', x: 56, y: 586, length: 64, rBase: 9.5, rTip: 6.5,
          restAngle: (32 * Math.PI) / 180, activeAngle: (-26 * Math.PI) / 180, speedUp: 26, speedDown: 15,
        },
      ],
      plastics: [
        { pts: [[18, 786], [46, 832], [46, 868], [18, 858]], colors: ['rgba(0,240,255,0.38)', 'rgba(14,28,72,0.84)'], accent: '#9df9ff', standoffs: [[26, 804], [38, 856]] },
        { pts: [[432, 786], [404, 832], [404, 868], [432, 858]], colors: ['rgba(255,47,146,0.38)', 'rgba(52,14,44,0.84)'], accent: '#ff96c7', standoffs: [[424, 804], [412, 856]] },
      ],
      labels: [
        ['N-O-S', 102, 212, '#7df9ff'],
        ['G-E-R', 350, 356, '#ffba80'],
        ['CAPTIVE', 342, 208, '#ff7b29'],
        ['X-RAMP L', 142, 464, '#ffba80'],
        ['X-RAMP R', 308, 464, '#7df9ff'],
        ['MYSTERY', 112, 642, '#00f0ff'],
        ['SPIN L', 44, 358, '#00f0ff'],
        ['SPIN R', 406, 358, '#ff7b29'],
      ],
      arrows: {
        saucer: [258, 300, 0],
        ramp: [142, 486, -0.2],
        ramp2: [308, 486, 0.2],
        orbit: [44, 396, 0],
        orbit2: [406, 396, 0],
      },
      missionCoords: [[146, 784], [182, 806], [225, 816], [268, 806], [304, 784]],
      bankNames: { left: 'N-O-S', right: 'G-E-R' },
      cardLeft: ['CAPTIVE: +60 KMH', 'ALT L/R: 2X PASS', 'T-U-R-B-O: HURRY', 'P1 = REDLINE!!'],
      cardRight: ['N-O-S: LOCK', 'G-E-R: EXTRA', 'S-P-E-D: BONUS', '3 LOCKS = 3X!'],
    }),
  },
  {
    id: 'crypt',
    mode: 'crypt',
    name: 'CRYPT OF SHADOWS',
    tagline: 'Dark Berlin · 128 BPM',
    accent: '#2ef5a0',
    accent2: '#b366ff',
    accent3: '#ff4265',
    artPart: 'art-crypt',
    musicPart: 'music-crypt',
    musicLoopSec: 30.0,
    skillShotLane: 0,
    wizardName: 'BLOOD MOON!',
    saucerLabel: 'COFFIN',
    helpText: 'Hohe Gothic-Arena ohne Rampen & Slingshots mit 4 Flippern! Zerstöre das Burgtor (4 Treffer), nutze Drehscheibe & Blutmagnet, C-R-Y-P-T Standups für HURRY-UP, Krypta-Mystery-Loch! 5 Siegel = BLOOD MOON! (4-Ball 2×).',
    missions: [
      { id: 0, code: 'I', name: 'FIRST SEAL', target: 1, time: 99, reward: 65000, color: '#2ef5a0', hint: 'BREAK GATE' },
      { id: 1, code: 'II', name: 'SECOND SEAL', target: 1, time: 99, reward: 85000, color: '#45d4ff', hint: 'COFFIN!' },
      { id: 2, code: 'III', name: 'THIRD SEAL', target: 1, time: 99, reward: 115000, color: '#b366ff', hint: 'TURNTABLE!' },
      { id: 3, code: 'IV', name: 'FOURTH SEAL', target: 1, time: 99, reward: 165000, color: '#ff4265', hint: 'MIDNIGHT!' },
      { id: 4, code: 'XII', name: 'MIDNIGHT', target: 1, time: 99, reward: 280000, color: '#ffd670', hint: 'BLOOD MOON!' },
    ],
    defaultScores: [
      { name: 'VMP', score: 60000000 },
      { name: 'HEX', score: 30000000 },
      { name: 'RIP', score: 12000000 },
      { name: 'DRK', score: 4000000 },
      { name: 'BAT', score: 1000000 },
    ],
    geometry: buildTableGeometry({
      apronTheme: 'gothic',
      centerDial: 'clock',
      slings: [],
      gargoylePosts: [
        { id: 0, x: 106, y: 910, r: 17, kick: 680, points: 2500, color: '#2ef5a0' },
        { id: 1, x: 344, y: 910, r: 17, kick: 680, points: 2500, color: '#b366ff' },
      ],
      lowerFlippers: [
        { x: 124, y: 1034, length: 82, rBase: 11.5, rTip: 7.5 },
        { x: 326, y: 1034, length: 82, rBase: 11.5, rTip: 7.5 },
      ],
      centerPost: { x: 225, y: 1066, r: 7, alwaysUp: false },
      castleGate: { x1: 176, y: 204, x2: 274, maxHp: 4 },
      turntable: { x: 225, y: 454, r: 48, omega: 3.6, accel: 460 },
      rolloverDividers: [
        [132, 104, 132, 156],
        [180, 104, 180, 156],
        [270, 104, 270, 156],
        [318, 104, 318, 156],
      ],
      extraSegments: [
        { x1: 72, y1: 208, x2: 72, y2: 360, restitution: 0.48, tag: 'rail' },
        { x1: 72, y1: 208, x2: 96, y2: 180, restitution: 0.48, tag: 'rail' },
        { x1: 18, y1: 564, x2: 54, y2: 620, restitution: 0.25, tag: 'guide' },
        { x1: 394, y1: 272, x2: 404, y2: 374, restitution: 0.48, tag: 'wall' },
        { x1: 432, y1: 236, x2: 394, y2: 272, restitution: 0.45, tag: 'rail' },
        { x1: 432, y1: 564, x2: 396, y2: 620, restitution: 0.25, tag: 'guide' },
      ],
      extraPosts: [
        { x: 72, y: 360, r: 5 }, { x: 96, y: 180, r: 5 },
        { x: 394, y: 272, r: 5 }, { x: 404, y: 374, r: 5 },
        { x: 176, y: 204, r: 7 }, { x: 274, y: 204, r: 7 },
      ],
      bumpers: [
        { id: 0, x: 136, y: 268, r: 22, kick: 710, points: 2200, color: '#2ef5a0' },
        { id: 1, x: 314, y: 268, r: 22, kick: 710, points: 2200, color: '#b366ff' },
        { id: 2, x: 338, y: 512, r: 21, kick: 720, points: 2500, color: '#ff4265' },
      ],
      rollovers: [
        { id: 0, label: 'D', x: 156, y: 136, r: 14 },
        { id: 1, label: 'M', x: 294, y: 136, r: 14 },
      ],
      dropTargets: [
        { id: 0, bank: 'driv', label: 'C', x1: 78, y1: 236, x2: 78, y2: 264, color: '#2ef5a0' },
        { id: 1, bank: 'driv', label: 'R', x1: 78, y1: 273, x2: 78, y2: 301, color: '#2ef5a0' },
        { id: 2, bank: 'driv', label: 'Y', x1: 78, y1: 310, x2: 78, y2: 338, color: '#2ef5a0' },
        { id: 3, bank: 'ace', label: 'P', x1: 384, y1: 288, x2: 388, y2: 318, color: '#b366ff' },
        { id: 4, bank: 'ace', label: 'T', x1: 389, y1: 326, x2: 392, y2: 356, color: '#b366ff' },
      ],
      standupTargets: [
        { label: 'C', x1: 26, y1: 688, x2: 26, y2: 716, color: '#2ef5a0', points: 6500 },
        { label: 'R', x1: 26, y1: 726, x2: 26, y2: 754, color: '#2ef5a0', points: 6500 },
        { label: 'Y', x1: 424, y1: 660, x2: 424, y2: 688, color: '#b366ff', points: 6500 },
        { label: 'P', x1: 424, y1: 698, x2: 424, y2: 726, color: '#b366ff', points: 6500 },
        { label: 'T', x1: 424, y1: 736, x2: 424, y2: 764, color: '#ff4265', points: 6500 },
      ],
      standupName: 'C-R-Y-P-T',
      mysteryHole: { x: 112, y: 540, r: 17, label: 'CRYPT', color: '#b366ff' },
      saucer: { x: 225, y: 144, r: 19 },
      saucerKick: { vxMin: -140, vxSpread: 280, vy: 300 },
      ramps: [],
      magnet: { x: 225, y: 454, r: 96, strength: 460 },
      spinners: [
        { x1: 20, y1: 318, x2: 68, y2: 318, cx: 44, cy: 318, label: 'CRYPT ORBIT' },
      ],
      upperFlippers: [
        {
          id: 'upperLeft', side: 'left', x: 54, y: 620, length: 60, rBase: 9.5, rTip: 6.5,
          restAngle: (32 * Math.PI) / 180, activeAngle: (-26 * Math.PI) / 180, speedUp: 26, speedDown: 15,
        },
        {
          id: 'upperRight', side: 'right', x: 396, y: 620, length: 60, rBase: 9.5, rTip: 6.5,
          restAngle: ((180 - 32) * Math.PI) / 180, activeAngle: ((180 + 26) * Math.PI) / 180, speedUp: 26, speedDown: 15,
        },
      ],
      plastics: [
        { pts: [[432, 236], [394, 272], [404, 374], [432, 434]], colors: ['rgba(179,102,255,0.42)', 'rgba(28,14,48,0.86)'], accent: '#d8b4ff', standoffs: [[422, 254], [418, 412]] },
        { pts: [[18, 786], [46, 832], [46, 868], [18, 858]], colors: ['rgba(46,245,160,0.34)', 'rgba(12,34,30,0.86)'], accent: '#9effd3', standoffs: [[26, 804], [38, 856]] },
        { pts: [[432, 786], [404, 832], [404, 868], [432, 858]], colors: ['rgba(255,66,101,0.36)', 'rgba(48,14,24,0.86)'], accent: '#ff9eb0', standoffs: [[424, 804], [412, 856]] },
      ],
      labels: [
        ['C-R-Y', 102, 218, '#9effd3'],
        ['P-T', 368, 276, '#d8b4ff'],
        ['COFFIN', 225, 178, '#ff9eb0'],
        ['CRYPT MYSTERY', 112, 510, '#b366ff'],
        ['ORBIT', 44, 358, '#2ef5a0'],
      ],
      arrows: {
        saucer: [225, 240, 0],
        orbit: [44, 396, 0],
        bank: [108, 290, -Math.PI / 2],
      },
      missionCoords: [[146, 784], [182, 806], [225, 816], [268, 806], [304, 784]],
      bankNames: { left: 'C-R-Y', right: 'P-T' },
      cardLeft: ['SMASH GATE 4X:', 'OPEN COFFIN', 'C-R-Y-P-T: HURRY', '5 SEALS = MOON!'],
      cardRight: ['NO SLINGSHOTS!', 'GARGOYLE POSTS', '4 FLIPPERS', 'SHIELD POST'],
    }),
  },
  {
    id: 'moto',
    mode: 'stunt',
    name: 'NITRO MOTOCROSS',
    tagline: 'Hard Rock · 142 BPM',
    accent: '#ff6a1a',
    accent2: '#ffd038',
    accent3: '#39e5ff',
    artPart: 'art-moto',
    musicPart: 'music-moto',
    musicLoopSec: 27.042,
    skillShotLane: 1,
    wizardName: 'MEGA JUMP!!',
    saucerLabel: 'STUNT',
    helpText: 'Stadium-Stunt-Tisch mit 3 brennenden FEUERRINGEN! Schieß durch alle 3 Feuerringe oder über die Twin-Jump-Rampen für MEGA JUMP (3-Ball-Pyro-Multiball + FEVER 2×)! Pyro-Fass, N-I-T-R-O Standups & Stunt-Mystery-Loch!',
    missions: [
      { id: 0, code: 'R1', name: 'FIRE RING 1', target: 1, time: 99, reward: 50000, color: '#ff6a1a', hint: 'LEFT RING' },
      { id: 1, code: 'R2', name: 'FIRE RING 2', target: 1, time: 99, reward: 65000, color: '#ffd038', hint: 'TOP RING' },
      { id: 2, code: 'R3', name: 'FIRE RING 3', target: 1, time: 99, reward: 80000, color: '#ff4233', hint: 'RIGHT RING' },
      { id: 3, code: 'AIR', name: 'BACKFLIP', target: 1, time: 99, reward: 120000, color: '#39e5ff', hint: 'STUNT RAMP!' },
      { id: 4, code: 'FMX', name: 'MEGA JUMP', target: 1, time: 99, reward: 250000, color: '#ffd670', hint: 'ALL 3 RINGS!' },
    ],
    defaultScores: [
      { name: 'FMX', score: 80000000 },
      { name: 'PYR', score: 40000000 },
      { name: 'JMP', score: 20000000 },
      { name: 'MX1', score: 10000000 },
      { name: 'DIR', score: 4000000 },
    ],
    geometry: buildTableGeometry({
      apronTheme: 'moto',
      centerDial: 'stunt',
      rolloverDividers: [
        [148, 102, 148, 152],
        [197, 102, 197, 152],
        [247, 102, 247, 152],
        [296, 102, 296, 152],
      ],
      extraSegments: [
        { x1: 72, y1: 214, x2: 72, y2: 366, restitution: 0.48, tag: 'rail' },
        { x1: 72, y1: 214, x2: 96, y2: 186, restitution: 0.48, tag: 'rail' },
        { x1: 382, y1: 214, x2: 382, y2: 366, restitution: 0.48, tag: 'rail' },
        { x1: 382, y1: 214, x2: 358, y2: 186, restitution: 0.48, tag: 'rail' },
        { x1: 432, y1: 620, x2: 396, y2: 682, restitution: 0.25, tag: 'guide' },
      ],
      extraPosts: [
        { x: 72, y: 366, r: 5 }, { x: 96, y: 186, r: 5 },
        { x: 382, y: 366, r: 5 }, { x: 358, y: 186, r: 5 },
      ],
      // 4 Washboard "Whoops" Bumpers above the Fire Rings!
      bumpers: [
        { id: 0, x: 136, y: 216, r: 19, kick: 720, points: 2200, color: '#ff6a1a' },
        { id: 1, x: 200, y: 198, r: 19, kick: 720, points: 2200, color: '#ffd038' },
        { id: 2, x: 274, y: 198, r: 19, kick: 720, points: 2200, color: '#ff4233' },
        { id: 3, x: 338, y: 216, r: 19, kick: 720, points: 2200, color: '#39e5ff' },
      ],
      // 3 BLAZING FIRE RINGS aligned to the painted playfield halos!
      fireRings: [
        { x: 148, y: 377, r: 30, label: 'RING 1', color: '#ff6a1a' },
        { x: 238, y: 310, r: 32, label: 'RING 2', color: '#ffd038' },
        { x: 327, y: 377, r: 30, label: 'RING 3', color: '#ff4233' },
      ],
      // Pyro Barrel Bash Target right beneath the center Fire Ring!
      bashToy: { x: 238, y: 504, r: 22, kick: 720, hitsPerSeal: 3, label: 'PYRO' },
      rollovers: [
        { id: 0, label: 'F', x: 172.5, y: 126, r: 14 },
        { id: 1, label: 'M', x: 222, y: 126, r: 14 },
        { id: 2, label: 'X', x: 271.5, y: 126, r: 14 },
      ],
      dropTargets: [
        { id: 0, bank: 'driv', label: 'F', x1: 78, y1: 236, x2: 78, y2: 266, color: '#ff6a1a' },
        { id: 1, bank: 'driv', label: 'M', x1: 78, y1: 276, x2: 78, y2: 306, color: '#ffd038' },
        { id: 2, bank: 'driv', label: 'X', x1: 78, y1: 316, x2: 78, y2: 346, color: '#ff4233' },
        { id: 3, bank: 'ace', label: 'A', x1: 376, y1: 236, x2: 376, y2: 266, color: '#ffd038' },
        { id: 4, bank: 'ace', label: 'I', x1: 376, y1: 276, x2: 376, y2: 306, color: '#39e5ff' },
        { id: 5, bank: 'ace', label: 'R', x1: 376, y1: 316, x2: 376, y2: 346, color: '#ff6a1a' },
      ],
      standupTargets: [
        { label: 'N', x1: 26, y1: 580, x2: 26, y2: 608, color: '#ff6a1a', points: 7000 },
        { label: 'I', x1: 26, y1: 618, x2: 26, y2: 646, color: '#ffd038', points: 7000 },
        { label: 'T', x1: 26, y1: 656, x2: 26, y2: 684, color: '#ff4233', points: 7000 },
        { label: 'R', x1: 424, y1: 486, x2: 424, y2: 514, color: '#39e5ff', points: 7000 },
        { label: 'O', x1: 424, y1: 524, x2: 424, y2: 552, color: '#ffd038', points: 7000 },
      ],
      standupName: 'N-I-T-R-O',
      mysteryHole: { x: 344, y: 632, r: 17, label: 'STUNT', color: '#39e5ff' },
      saucer: { x: 108, y: 626, r: 19 },
      saucerKick: { vxMin: 240, vxSpread: 140, vy: 320 },
      ramps: [
        {
          id: 0,
          fireRingId: 0,
          gate: { x: 120, y: 526, rx: 30, ry: 20 },
          ctrl: [[120, 526], [148, 377], [116, 224], [58, 160], [34, 290], [38, 540], [54, 750], [72, 910]],
          exitVel: { vx: 28, vy: 210 },
          label: 'FMX JUMP!',
          color: '#ff6a1a',
        },
        {
          id: 1,
          fireRingId: 2,
          gate: { x: 332, y: 526, rx: 30, ry: 20 },
          ctrl: [[332, 526], [327, 377], [358, 224], [400, 178], [412, 310], [410, 560], [396, 750], [378, 910]],
          exitVel: { vx: -28, vy: 210 },
          label: 'BACKFLIP!',
          color: '#ffd038',
        },
      ],
      spinners: [
        { x1: 20, y1: 318, x2: 68, y2: 318, cx: 44, cy: 318, label: 'NITRO ORBIT L' },
        { x1: 382, y1: 318, x2: 430, y2: 318, cx: 406, cy: 318, label: 'NITRO ORBIT R' },
      ],
      upperFlippers: [
        {
          id: 'upperRight', side: 'right', x: 396, y: 682, length: 64, rBase: 9.5, rTip: 6.5,
          restAngle: ((180 - 32) * Math.PI) / 180, activeAngle: ((180 + 26) * Math.PI) / 180, speedUp: 26, speedDown: 15,
        },
      ],
      plastics: [
        { pts: [[18, 786], [46, 832], [46, 868], [18, 858]], colors: ['rgba(255,106,26,0.42)', 'rgba(54,18,8,0.86)'], accent: '#ffd038', standoffs: [[26, 804], [38, 856]] },
        { pts: [[432, 786], [404, 832], [404, 868], [432, 858]], colors: ['rgba(255,66,51,0.42)', 'rgba(48,14,14,0.86)'], accent: '#ff9e7a', standoffs: [[424, 804], [412, 856]] },
      ],
      labels: [
        ['F-M-X', 94, 362, '#ffd038'],
        ['A-I-R', 358, 362, '#7df9ff'],
        ['FMX JUMP', 120, 566, '#ff9e52'],
        ['BACKFLIP', 332, 566, '#ffd038'],
        ['PYRO', 238, 540, '#ff6a1a'],
        ['STUNT MYSTERY', 344, 602, '#39e5ff'],
      ],
      arrows: {
        saucer: [108, 668, 0],
        ramp: [120, 588, -0.18],
        ramp2: [332, 588, 0.18],
        orbit: [44, 396, 0],
        orbit2: [406, 396, 0],
        bash: [238, 562, 0],
      },
      missionCoords: [[146, 784], [182, 806], [225, 816], [268, 806], [304, 784]],
      bankNames: { left: 'F-M-X', right: 'A-I-R' },
      cardLeft: ['3 FIRE RINGS =', 'MEGA JUMP 3-BALL', 'PYRO: +1 RING', 'N-I-T-R-O: HURRY'],
      cardRight: ['FMX & BACKFLIP', 'WHOOPS BUMPERS', 'MYSTERY: BONUS', 'FEVER 2X PYRO!'],
    }),
  },
];

export function getTable(id) {
  return TABLES.find((t) => t.id === id) || TABLES[0];
}

export const TABLE = TABLES[0].geometry;
export const MISSIONS = TABLES[0].missions;

function defaultInput() {
  return { left: false, right: false, plunger: false };
}

function makeBall(x = SHOOTER_CENTER, y = SHOOTER_REST_Y, inPlay = false, rolloverCount = 4) {
  return {
    x, y, vx: 0, vy: 0, inPlay,
    lockedTimer: 0, stuckTimer: 0,
    rampActive: false, rampId: -1, rampProgress: 0, rampCooldown: 0,
    rolloverCooldown: Array(Math.max(4, rolloverCount)).fill(0), spinnerCooldown: 0,
    fireRingCooldown: [0, 0, 0],
    trail: [],
  };
}

export function createGame({ started = true, tableId = 'nova' } = {}) {
  const cfg = getTable(tableId);
  const geom = cfg.geometry;
  const drivCount = geom.dropTargets.filter((t) => t.bank === 'driv').length;
  const aceCount = geom.dropTargets.filter((t) => t.bank === 'ace').length;
  return {
    tableId: cfg.id,
    started,
    gameOver: false,
    paused: false,
    score: 0,
    ballNumber: 1,
    totalBalls: 3,
    extraBalls: 0,
    extraBallsWon: 0,
    bumperChain: 0,
    bumperChainTimer: 0,
    wizardRuns: 0,
    rankBonus: 1,
    baseBonus: 0,
    bonusCounting: false,
    bonusTimer: 0,
    bonusStep: 2500,
    bonusAwarded: 0,
    bonusTotal: 0,
    bonusTicks: 0,
    bonusSkipReady: false,
    rings: [],
    hitStop: 0,
    feverTimer: 0,
    flasherDomes: [0, 0, 0, 0],
    multiplierIdx: 0,
    lanes: Array(geom.rollovers.length).fill(false),
    skillShotLane: cfg.skillShotLane ?? 0,
    skillShotTimer: 0,
    ballSaveTimer: 0,
    drivDown: Array(drivCount).fill(false),
    aceDown: Array(aceCount).fill(false),
    aceClears: 0,
    // Universal instant-action scoring (all 4 tables!)
    standupLit: geom.standupTargets.map(() => false),
    standupFlash: geom.standupTargets.map(() => 0),
    mysteryCooldown: 0,
    mysteryFlash: 0,
    mysteryCount: 0,
    hurryUpTimer: 0,
    hurryUpValue: 0,
    // Stunt / Fire-Ring mode (Nitro Motocross)
    fireRingsLit: geom.fireRings.map(() => false),
    fireRingsFlash: geom.fireRings.map(() => 0),
    fireRingHeat: geom.fireRings.map(() => 0),
    stuntRank: 1,
    lockLit: false,
    lockHits: 0,
    locksCount: 0,
    multiball: false,
    supernova: false,
    jackpotValue: 100000,
    kickbackLit: true,
    comboCount: 0,
    comboTimer: 0,
    missionsCompleted: [false, false, false, false, false],
    activeMission: null,
    missionCooldown: 0,
    // Race mode (Turbo Overdrive)
    racePos: 8,
    speedKmh: 120,
    gear: 1,
    overtakeCharge: 0,
    lastRampId: -1,
    captiveY: geom.captiveBall ? geom.captiveBall.restY : 0,
    captiveVy: 0,
    captiveFlash: 0,
    captiveCooldown: 0,
    // Crypt mode (Crypt of Shadows)
    bashHits: 0,
    bashFlash: 0,
    magnetTimer: 0,
    clockHour: 7,
    gateHp: geom.castleGate ? geom.castleGate.maxHp : 0,
    gateMaxHp: geom.castleGate ? geom.castleGate.maxHp : 0,
    gateOpen: !geom.castleGate,
    gateFlash: 0,
    turntableAngle: 0,
    centerPostTimer: 0,
    gargoyleFlash: geom.gargoylePosts.map(() => 0),
    // Multi-spinner state (index 0 synced to legacy spinnerAngle/spinnerVel)
    spinnerAngles: geom.spinners.map(() => 0),
    spinnerVels: geom.spinners.map(() => 0),
    spinnerAngle: 0,
    spinnerVel: 0,
    plungerCharge: 0,
    plungerCharging: false,
    plungerRelease: 0,
    tiltMeter: 0,
    tiltWarnings: 0,
    tilted: false,
    tiltTimer: 0,
    nudgeCooldown: 0,
    shakeX: 0, shakeY: 0, shakePower: 0,
    giDim: 0,
    flasherColor: cfg.accent,
    flasherAlpha: 0,
    time: 0,
    cameraY: H - VIEW_H,
    flipperState: geom.flippers.map((f) => ({ angle: f.restAngle, omega: 0 })),
    bumperFlash: geom.bumpers.map(() => 0),
    slingFlash: [0, 0],
    kickbackFlash: 0,
    saucerFlash: 0,
    rampFlash: 0,
    particles: [],
    popups: [],
    banner: started ? 'BALL 1' : cfg.name.slice(0, 14),
    bannerSub: started ? 'HOLD SPACE' : 'PLAY PINBALL',
    bannerTimer: started ? 2.4 : 0,
    prevInput: defaultInput(),
    balls: started ? [makeBall(SHOOTER_CENTER, SHOOTER_REST_Y, false, geom.rollovers.length)] : [],
    pendingServe: 0,
    serveDelay: 0,
    saucerCooldown: 0,
    events: [],
  };
}

function emit(game, type, data = {}) {
  game.events.push({ type, ...data });
}

function showBanner(game, text, sub = '', duration = 1.9) {
  game.banner = text;
  game.bannerSub = sub;
  game.bannerTimer = duration;
}

function addPopup(game, x, y, text, color = '#ffd97d', scale = 1) {
  game.popups.push({ x, y, text, color, life: 1.05, maxLife: 1.05, scale });
  if (game.popups.length > 16) game.popups.shift();
}

function triggerFlasher(game, color, dim = 0.22) {
  game.flasherColor = color;
  game.flasherAlpha = 0.95;
  game.giDim = Math.max(game.giDim, dim);
  if (game.flasherDomes) {
    game.flasherDomes[0] = 1;
    game.flasherDomes[1] = 1;
    game.flasherDomes[2] = 0.85;
    game.flasherDomes[3] = 0.85;
  }
}

function spawnRing(game, x, y, color, maxR = 72, width = 4) {
  if (!game.rings) game.rings = [];
  game.rings.push({ x, y, r: 8, maxR, color, width, life: 0.36, maxLife: 0.36 });
  if (game.rings.length > 24) game.rings.shift();
}

function spawnBurst(game, x, y, color, count = 14, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const s = speed * (0.42 + Math.random() * 0.72);
    game.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.32 + Math.random() * 0.32, maxLife: 0.64, color,
    });
  }
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}

function shake(game, amount) {
  game.shakePower = Math.max(game.shakePower, Math.min(14, amount));
}

function addScore(game, pts, bonusAdd = 0) {
  // Fever and the wizard mode do not multiply each other.
  const rankFactor = game.rankBonus * (game.supernova || game.feverTimer > 0 ? 2 : 1);
  game.score += Math.round(pts * rankFactor);
  game.baseBonus += Math.round(bonusAdd);
}

// Extra balls stay special: two a game, after that they are worth points.
const MAX_EXTRA_BALLS = 2;
const MAX_BALLS = 4;
function awardExtraBall(game, x, y, sub) {
  if (game.extraBallsWon >= MAX_EXTRA_BALLS) {
    addScore(game, 50000, 0);
    showBanner(game, 'BIG BONUS!', '+50,000', 2.2);
    addPopup(game, x, y, '+50,000!', '#ffd670', 1.3);
    emit(game, 'bankComplete');
    return;
  }
  game.extraBallsWon += 1;
  game.extraBalls += 1;
  showBanner(game, 'EXTRA BALL!', sub, 2.5);
  addPopup(game, x, y, 'EXTRA BALL!', '#ffd670', 1.35);
  emit(game, 'extraBall');
}

// What to shoot next, for the goal line and the lit shots on the table. "shots"
// are named after the parts of the table; "text" is translated by the caller.
export function currentGoal(game) {
  const cfg = getTable(game.tableId);
  const G = cfg.geometry;
  const ramps = G.ramps.map((ramp) => 'ramp' + ramp.id);
  const orbits = G.spinners.map((spinner) => 'orbit' + spinner.id);
  const target = { nova: 'Nova-Kern', turbo: 'Boxenstopp', crypt: 'Sarg', moto: 'Stunt-Loch' }[cfg.id];
  if (!game.started || game.gameOver) return { text: '', shots: [] };
  if (game.tilted) return { text: 'TILT! Flipper gleich wieder frei', shots: [] };
  if (!game.balls.some((ball) => ball.inPlay)) {
    return { text: 'Skill-Shot: Mit den Flippern das goldene Licht verschieben', shots: ['skill'] };
  }
  // The gate blocks the coffin, so it comes first, also during a hurry-up.
  if (cfg.mode === 'crypt' && !game.gateOpen) return { text: `Burgtor zerstören: noch ${game.gateHp} Treffer`, shots: ['gate'] };
  if (game.hurryUpTimer > 0) return { text: 'HURRY-UP einlösen, schnell!', shots: [...ramps, 'saucer'], hurry: game.hurryUpTimer / 12 };
  if (game.supernova) {
    return cfg.mode === 'race'
      ? { text: 'Rampen und Boxenstopp: SUPER-JACKPOT', shots: [...ramps, 'saucer'] }
      : { text: `SUPER-JACKPOT: ${target} treffen`, shots: ['saucer'] };
  }
  if (game.multiball) return { text: `JACKPOT: ${target} treffen`, shots: ['saucer'] };
  if (game.lockLit) return { text: `Kugel einschließen: ${target} (${game.locksCount}/3)`, shots: ['saucer'] };
  if (cfg.mode === 'race') {
    const next = game.lastRampId < 0 ? ramps : ramps.filter((name) => name !== 'ramp' + game.lastRampId);
    return { text: `Platz ${game.racePos}: Rampen abwechselnd treffen, 2 Plätze auf einmal`, shots: next };
  }
  if (cfg.mode === 'stunt') {
    const open = game.fireRingsLit.flatMap((lit, id) => (lit ? [] : ['ring' + id]));
    return { text: `Feuerringe zünden: ${3 - open.length} von 3`, shots: open };
  }
  if (cfg.mode === 'crypt') return { text: `Tor offen: ${target} treffen, Siegel brechen`, shots: ['saucer'] };
  const mission = game.activeMission;
  if (!mission) return { text: `Mission starten: ${target} treffen`, shots: ['saucer'] };
  const left = mission.shotsLeft;
  return [
    { text: `Bumper treffen: noch ${left}`, shots: ['bumpers'] },
    { text: `Rampe oder Orbit: noch ${left}`, shots: [...ramps, ...orbits] },
    { text: `Zielscheiben abräumen: noch ${left}`, shots: ['bank'] },
    { text: `Rampen, Orbit oder Kern: noch ${left}`, shots: [...ramps, ...orbits, 'saucer'] },
    { text: `Nova-Kern treffen: noch ${left}`, shots: ['saucer'] },
  ][mission.id];
}

function shiftLanes(game, dir) {
  // Right after the launch the flippers move the lit skill lane.
  if (game.skillShotTimer > 0 || !game.balls.some((ball) => ball.inPlay)) {
    game.skillShotLane = (game.skillShotLane + dir + game.lanes.length) % game.lanes.length;
  }
  const n = game.lanes.length;
  if (n < 2) return;
  game.lanes = dir > 0
    ? [game.lanes[n - 1], ...game.lanes.slice(0, n - 1)]
    : [...game.lanes.slice(1), game.lanes[0]];
  emit(game, 'laneShift');
}

function overtakeRival(game, count = 1, x = 225, y = 360) {
  if (game.supernova || game.tilted) return;
  const prevPos = game.racePos;
  game.racePos = Math.max(1, game.racePos - count);
  if (game.racePos === prevPos) return;
  const pts = count >= 2 ? 45000 : 22000;
  addScore(game, pts, 4500 * count);
  const thresholds = [7, 5, 3, 2, 1];
  thresholds.forEach((p, idx) => { if (game.racePos <= p) game.missionsCompleted[idx] = true; });
  triggerFlasher(game, count >= 2 ? '#00f0ff' : '#ff7b29', 0.32);
  shake(game, count >= 2 ? 7 : 5);
  showBanner(game, count >= 2 ? 'DOUBLE PASS!' : `OVERTAKE P${game.racePos}`, `${game.speedKmh} KMH · G${game.gear}`, 2.1);
  addPopup(game, x, y - 16, count >= 2 ? `2X PASS! P${game.racePos}` : `P${game.racePos}!`, '#00f0ff');
  emit(game, 'missionClear', { id: 8 - game.racePos, reward: pts });
  if (game.racePos === 1) startSupernova(game);
}

function addTurboSpeed(game, kmh, chargeAdd = 0, x = 225, y = 320) {
  if (game.tilted) return;
  game.speedKmh = Math.min(360, game.speedKmh + kmh);
  game.gear = Math.min(6, 1 + Math.floor((game.speedKmh - 100) / 45));
  if (chargeAdd > 0 && !game.supernova) {
    // Every new race is harder to win than the last one.
    game.overtakeCharge += chargeAdd / (2 + game.wizardRuns);
    if (game.overtakeCharge >= 100) {
      game.overtakeCharge -= 100;
      overtakeRival(game, 1, x, y);
    }
  }
}

function breakCryptSeal(game, x = 225, y = 326) {
  if (game.supernova || game.tilted) return;
  const idx = game.missionsCompleted.findIndex((done) => !done);
  if (idx < 0) return;
  game.missionsCompleted[idx] = true;
  game.clockHour = Math.min(12, 8 + idx);
  game.magnetTimer = Math.max(game.magnetTimer, 4.5);
  const pts = 65000 + idx * 15000;
  addScore(game, pts, 6000);
  triggerFlasher(game, '#2ef5a0', 0.36);
  shake(game, 7);
  game.hitStop = 0.032;
  spawnRing(game, x, y, '#2ef5a0', 110, 5.5);
  spawnBurst(game, x, y, '#2ef5a0', 22, 310);
  showBanner(game, `SEAL ${idx + 1}/5!`, `${game.clockHour}:00 · MAGNET!`, 2.3);
  addPopup(game, x, y - 24, `SEAL ${idx + 1} BROKEN`, '#2ef5a0');
  emit(game, 'missionClear', { id: idx, reward: pts });
  if (game.missionsCompleted.every(Boolean)) startSupernova(game);
}

function triggerCombo(game, basePts, label, x = 225, y = 440) {
  game.comboCount = game.comboTimer > 0 ? Math.min(6, game.comboCount + 1) : 1;
  game.comboTimer = 5.5;
  const mult = game.comboCount;
  const pts = basePts * mult;
  addScore(game, pts, 1800);
  if (mult >= 4) {
    const firstFever = game.feverTimer <= 0;
    game.feverTimer = Math.max(game.feverTimer, 10);
    if (firstFever) {
      triggerFlasher(game, '#ffd670', 0.36);
      shake(game, 7.5);
      spawnRing(game, x, y, '#ffd670', 135, 6);
      spawnBurst(game, x, y, '#ffd670', 24, 320);
      showBanner(game, 'FEVER 2X!', `COMBO ${mult}X`, 2.0);
      addPopup(game, x, y - 22, 'FEVER 2X!', '#ffd670', 1.35);
      emit(game, 'combo', { count: mult });
      return;
    }
  }
  if (mult >= 2) {
    showBanner(game, `COMBO ${mult}X!`, label, 1.5);
    addPopup(game, x, y, `${mult}X +${pts.toLocaleString('en-US')}`, '#ffd97d', 1.15);
    emit(game, 'combo', { count: mult });
  }
}

function startNextMission(game) {
  if (game.activeMission || game.supernova || game.missionCooldown > 0) return false;
  const nextIdx = game.missionsCompleted.findIndex((done) => !done);
  if (nextIdx < 0) {
    startSupernova(game);
    return true;
  }
  const m = getTable(game.tableId).missions[nextIdx];
  game.activeMission = {
    id: m.id, code: m.code, name: m.name, hint: m.hint, color: m.color,
    shotsLeft: m.target, shotsTotal: m.target, timer: m.time, maxTimer: m.time, reward: m.reward,
  };
  triggerFlasher(game, m.color, 0.3);
  showBanner(game, m.name, `${m.hint} ${m.target}X`, 2.4);
  addPopup(game, 225, 420, m.name, m.color);
  emit(game, 'missionStart', { id: m.id });
  if (m.id === 3) {
    game.multiball = true;
    game.ballSaveTimer = Math.max(game.ballSaveTimer, 10);
    game.pendingServe += 1;
    game.serveDelay = 0.45;
  }
  return true;
}

function startSupernova(game) {
  game.supernova = true;
  game.wizardRuns += 1;
  game.multiball = true;
  game.activeMission = null;
  game.ballSaveTimer = Math.max(game.ballSaveTimer, 15);
  const toServe = Math.max(1, 4 - game.balls.length);
  game.pendingServe += toServe;
  game.serveDelay = 0.4;
  addScore(game, 150000, 20000);
  triggerFlasher(game, '#ffd670', 0.45);
  shake(game, 11);
  game.hitStop = 0.04;
  spawnRing(game, 225, 420, '#ffd670', 190, 7);
  spawnBurst(game, 225, 420, '#ffd670', 30, 360);
  const wiz = getTable(game.tableId).wizardName;
  showBanner(game, wiz, '4-BALL 2X SCORE', 3.4);
  addPopup(game, 225, 400, wiz, '#ffd670');
  emit(game, 'supernova');
}

export function advanceMission(game, kind, x = 225, y = 400) {
  const m = game.activeMission;
  if (!m || game.tilted) return false;
  const hitMatch =
    (m.id === 0 && kind === 'bumper') ||
    (m.id === 1 && (kind === 'ramp' || kind === 'orbit')) ||
    (m.id === 2 && kind === 'target') ||
    (m.id === 3 && (kind === 'ramp' || kind === 'orbit' || kind === 'saucer' || kind === 'lane')) ||
    (m.id === 4 && kind === 'saucer');
  if (!hitMatch) return false;

  m.shotsLeft = Math.max(0, m.shotsLeft - 1);
  if (m.id === 4) m.timer = Math.min(m.maxTimer, m.timer + 8);
  const hitPts = m.id === 4 ? 20000 : m.id === 1 ? 15000 : m.id === 3 ? 12000 : m.id === 2 ? 6000 : 4000;
  addScore(game, hitPts, 1500);
  addPopup(game, x, y - 16, `+${hitPts.toLocaleString('en-US')}`, m.color);

  if (m.shotsLeft === 0) {
    game.missionsCompleted[m.id] = true;
    const reward = m.reward;
    game.activeMission = null;
    game.missionCooldown = 2.0;
    addScore(game, reward, 8000);
    if (m.id === 2) game.kickbackLit = true;
    triggerFlasher(game, '#3ee58d', 0.38);
    shake(game, 6.5);
    spawnBurst(game, x, y, m.color, 20, 300);
    showBanner(game, 'MISSION CLEAR!', `+${reward.toLocaleString('en-US')}`, 2.5);
    addPopup(game, 225, 400, `CLEAR +${reward.toLocaleString('en-US')}`, '#3ee58d');
    emit(game, 'missionClear', { id: m.id, reward });
    if (game.missionsCompleted.every(Boolean)) startSupernova(game);
  }
  return true;
}

export function nudgeGame(game, dx, dy = -0.35) {
  if (!game.started || game.gameOver || game.paused || game.tilted || game.nudgeCooldown > 0) return false;
  game.nudgeCooldown = 0.22;
  const mag = Math.hypot(dx, dy) || 1;
  const nx = dx / mag;
  const ny = dy / mag;
  for (const ball of game.balls) {
    if (ball.inPlay && ball.lockedTimer <= 0 && !ball.rampActive) {
      ball.vx += nx * 165;
      ball.vy += ny * 125;
    }
  }
  shake(game, 6.5);
  game.tiltMeter += 1.05;
  emit(game, 'nudge');
  if (game.tiltMeter >= 2.85) {
    game.tilted = true;
    game.tiltTimer = 4.0;
    game.tiltWarnings = 3;
    showBanner(game, 'TILT! 4S', 'FLIPPERS OFF', 4.0);
    triggerFlasher(game, '#ff3355', 0.42);
    emit(game, 'tilt');
  } else if (game.tiltMeter >= 1.75) {
    game.tiltWarnings = 2;
    showBanner(game, 'DANGER!!', 'CAREFUL', 1.2);
    emit(game, 'danger');
  } else if (game.tiltMeter >= 0.9) {
    game.tiltWarnings = Math.max(game.tiltWarnings, 1);
    showBanner(game, 'DANGER!', '', 0.95);
    emit(game, 'danger');
  }
  return true;
}

function collideSegment(ball, seg, game, onHit) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return false;
  const t = Math.max(0, Math.min(1, ((ball.x - seg.x1) * dx + (ball.y - seg.y1) * dy) / lenSq));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  const rx = ball.x - cx;
  const ry = ball.y - cy;
  const distSq = rx * rx + ry * ry;
  if (distSq >= R * R) return false;
  let nx, ny, dist;
  if (distSq < 1e-8) {
    const len = Math.sqrt(lenSq);
    nx = -dy / len;
    ny = dx / len;
    dist = 0;
  } else {
    dist = Math.sqrt(distSq);
    nx = rx / dist;
    ny = ry / dist;
  }
  ball.x += nx * (R - dist + 0.06);
  ball.y += ny * (R - dist + 0.06);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const rest = seg.restitution ?? 0.45;
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
    if (seg.kick && !game.tilted && vn < -45) {
      ball.vx += nx * seg.kick;
      ball.vy += ny * seg.kick;
      onHit?.(cx, cy, nx, ny, true);
    } else if (vn < -120) {
      onHit?.(cx, cy, nx, ny, false);
    }
    return true;
  }
  return false;
}

function collideCircle(ball, cx, cy, cr, restitution = 0.5, kick = 0) {
  const rx = ball.x - cx;
  const ry = ball.y - cy;
  const minDist = R + cr;
  const distSq = rx * rx + ry * ry;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;
  const dist = Math.sqrt(distSq);
  const nx = rx / dist;
  const ny = ry / dist;
  ball.x += nx * (minDist - dist + 0.08);
  ball.y += ny * (minDist - dist + 0.08);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  if (kick > 0) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const targetSpeed = Math.max(speed, kick);
    if (vn < 0) {
      ball.vx = nx * targetSpeed + (ball.vx - nx * (ball.vx * nx + ball.vy * ny)) * 0.25;
      ball.vy = ny * targetSpeed + (ball.vy - ny * (ball.vx * nx + ball.vy * ny)) * 0.25;
    } else {
      ball.vx += nx * kick * 0.7;
      ball.vy += ny * kick * 0.7;
    }
  }
  return true;
}

function collideFlipper(ball, flipper, fState, game) {
  // A struck ball is gone; the bat still swinging behind it must not bend the shot.
  if (game.time < (ball.struckUntil || 0)) return false;
  const cos = Math.cos(fState.angle);
  const sin = Math.sin(fState.angle);
  const tx = flipper.x + cos * flipper.length;
  const ty = flipper.y + sin * flipper.length;
  const dx = tx - flipper.x;
  const dy = ty - flipper.y;
  const lenSq = dx * dx + dy * dy;
  const u = Math.max(0, Math.min(1, ((ball.x - flipper.x) * dx + (ball.y - flipper.y) * dy) / lenSq));
  const cx = flipper.x + dx * u;
  const cy = flipper.y + dy * u;
  const fRad = flipper.rBase + (flipper.rTip - flipper.rBase) * u;
  const minDist = R + fRad;
  const rx = ball.x - cx;
  const ry = ball.y - cy;
  const distSq = rx * rx + ry * ry;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;

  const dist = Math.sqrt(distSq);
  const nx = rx / dist;
  const ny = ry / dist;
  ball.x += nx * (minDist - dist + 0.08);
  ball.y += ny * (minDist - dist + 0.08);

  const leverX = cx - flipper.x;
  const leverY = cy - flipper.y;
  const svx = -fState.omega * leverY;
  const svy = fState.omega * leverX;

  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const rvn = rvx * nx + rvy * ny;

  const swingingUp =
    (flipper.side === 'left' && fState.omega < -1) ||
    (flipper.side === 'right' && fState.omega > 1);
  const heldUp =
    Math.abs(fState.omega) < 0.5 &&
    Math.abs(fState.angle - flipper.activeAngle) < 0.06;

  if (swingingUp && ny < 0.25) {
    // Where the ball sits on the bat decides where it goes: near the pivot it flies
    // back over the own side, at the tip across the table. The same spot always gives
    // the same shot, so aiming can be learned. A fast ball still carries some of its way.
    const reach = Math.max(0, Math.min(1, (u - 0.12) / 0.83));
    const across = ((-14 + 39 * reach) * Math.PI) / 180;
    const power = flipper.id === 'left' || flipper.id === 'right' ? 1290 + 170 * reach : 980 + 160 * reach;
    const dir = flipper.side === 'left' ? 1 : -1;
    const carried = Math.max(-70, Math.min(70, ball.vx * 0.09));
    ball.vx = dir * Math.sin(across) * power + carried;
    ball.vy = -Math.cos(across) * power;
    ball.struckUntil = game.time + 0.09;
    emit(game, 'flipperHit');
    return true;
  }

  if (rvn < 0) {
    const rest = heldUp ? 0.15 : 0.06;
    ball.vx -= (1 + rest) * rvn * nx;
    ball.vy -= (1 + rest) * rvn * ny;
    if (heldUp) {
      // Smooth cradling damping when player holds flipper up to trap the ball
      const txN = -ny;
      const tyN = nx;
      const vt = ball.vx * txN + ball.vy * tyN;
      ball.vx -= txN * vt * 0.08;
      ball.vy -= tyN * vt * 0.08;
    }
  }
  return true;
}

function samplePolyline(pts, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(scaled));
  const f = scaled - i;
  return {
    x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
    y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
  };
}

function serveBall(game, autoLaunch = false) {
  const G = getTable(game.tableId).geometry;
  const b = makeBall(SHOOTER_CENTER, SHOOTER_REST_Y, false, G.rollovers.length);
  if (autoLaunch) {
    b.vy = -1500 - Math.random() * 90;
    b.vx = -6;
    emit(game, 'plunger', { power: 0.92 });
  }
  game.balls.push(b);
  return b;
}

function launchFromPlunger(game, ball, power) {
  const clamped = Math.max(0.28, Math.min(1, power));
  ball.vy = -(1310 + clamped * 370);
  ball.vx = -4 - clamped * 8;
  game.skillShotTimer = 4.5;
  // The post between the flippers helps for the first moments of each ball.
  game.centerPostTimer = Math.max(game.centerPostTimer, 20);
  if (game.ballSaveTimer <= 0 && !game.multiball) game.ballSaveTimer = 12.0;
  emit(game, 'plunger', { power: clamped });
}

function startHurryUp(game, x = 225, y = 500, startValue = 100000) {
  if (game.tilted) return;
  game.hurryUpTimer = 12.0;
  game.hurryUpValue = Math.max(game.hurryUpValue, startValue);
  triggerFlasher(game, '#ffd670', 0.28);
  spawnRing(game, x, y, '#ffd670', 110, 5);
  showBanner(game, 'HURRY-UP!', `${game.hurryUpValue.toLocaleString('en-US')} PTS`, 2.0);
  addPopup(game, x, y - 16, 'HURRY-UP 100K!', '#ffd670', 1.25);
  emit(game, 'lockLit');
}

function cashHurryUp(game, x = 225, y = 400) {
  if (game.hurryUpTimer <= 0 || game.hurryUpValue <= 0 || game.tilted) return 0;
  const pts = Math.round(game.hurryUpValue / 500) * 500;
  game.hurryUpTimer = 0;
  game.hurryUpValue = 0;
  addScore(game, pts, 8000);
  triggerFlasher(game, '#ffd670', 0.42);
  shake(game, 9);
  game.hitStop = 0.035;
  spawnRing(game, x, y, '#ffd670', 155, 6.5);
  spawnBurst(game, x, y, '#ffd670', 26, 340);
  showBanner(game, 'HURRY JACKPOT!', `+${pts.toLocaleString('en-US')}`, 2.4);
  addPopup(game, x, y - 24, `HURRY +${pts.toLocaleString('en-US')}`, '#ffd670', 1.35);
  emit(game, 'jackpot', { value: pts });
  return pts;
}

export function igniteFireRing(game, ringId, x = 238, y = 340) {
  const cfg = getTable(game.tableId);
  const ring = cfg.geometry.fireRings?.[ringId];
  if (!ring || game.tilted) return false;
  const alreadyLit = game.supernova || Boolean(game.fireRingsLit[ringId]);
  const needed = 1 + Math.min(3, game.wizardRuns);
  if (!alreadyLit) {
    game.fireRingHeat[ringId] += 1;
    if (game.fireRingHeat[ringId] < needed) {
      game.fireRingsFlash[ringId] = 0.7;
      addScore(game, 9000, 1500);
      spawnBurst(game, x, y, '#ff6a1a', 14, 260);
      addPopup(game, x, y - 18, `HEAT ${game.fireRingHeat[ringId]}/${needed}`, '#ff9e52', 1.15);
      emit(game, 'fireRing', { id: ringId });
      return true;
    }
  }
  if (!game.supernova) game.fireRingsLit[ringId] = true;
  game.fireRingsFlash[ringId] = 1;
  game.missionsCompleted[ringId] = true;
  const pts = (alreadyLit ? 10000 : 18000) * game.stuntRank;
  addScore(game, pts, 4000);
  spawnBurst(game, x, y, '#ff6a1a', 22, 330);
  spawnBurst(game, x, y, '#ffd038', 14, 240);
  spawnRing(game, x, y, '#ff6a1a', 108, 6);
  shake(game, 6.5);
  triggerFlasher(game, '#ff6a1a', 0.28);
  emit(game, 'fireRing', { id: ringId });

  if (game.fireRingsLit.length > 0 && game.fireRingsLit.every(Boolean)) {
    game.fireRingsLit.fill(false);
    game.fireRingHeat.fill(0);
    game.stuntRank = Math.min(3, game.stuntRank + 1);
    game.wizardRuns += 1;
    game.missionsCompleted = [true, true, true, true, true];
    game.feverTimer = Math.max(game.feverTimer, 18);
    game.multiball = true;
    game.supernova = true;
    game.ballSaveTimer = Math.max(game.ballSaveTimer, 15);
    const toServe = Math.max(2, 3 - game.balls.length);
    game.pendingServe += toServe;
    game.serveDelay = 0.4;
    addScore(game, 100000, 15000);
    game.hitStop = 0.042;
    triggerFlasher(game, '#ffd038', 0.48);
    shake(game, 12);
    spawnRing(game, 238, 340, '#ffd038', 210, 8);
    showBanner(game, 'MEGA JUMP!!', '3-BALL FEVER 2X', 3.4);
    addPopup(game, 238, 320, 'MEGA JUMP +100K!', '#ffd038', 1.4);
    emit(game, 'supernova');
    return true;
  }

  const litCount = game.fireRingsLit.filter(Boolean).length;
  if (!alreadyLit) {
    showBanner(game, `${ring.label} LIT!`, `${litCount}/${game.fireRingsLit.length} TO MEGA JUMP`, 1.9);
    addPopup(game, x, y - 20, `${ring.label} +${pts.toLocaleString('en-US')}`, '#ffd038', 1.2);
  } else {
    addPopup(game, x, y - 16, `PYRO +${pts.toLocaleString('en-US')}`, '#ff9e52');
  }
  cashHurryUp(game, x, y);
  return true;
}

function handleMysteryHole(game, ball) {
  const cfg = getTable(game.tableId);
  const mh = cfg.geometry.mysteryHole;
  if (!mh || game.mysteryCooldown > 0 || ball.lockedTimer > 0) return;
  if (Math.hypot(ball.x - mh.x, ball.y - mh.y) > mh.r + 4) return;

  ball.x = mh.x;
  ball.y = mh.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.lockedTimer = 0.55;
  game.mysteryFlash = 1;
  game.mysteryCooldown = 2.6;
  const awardIdx = game.mysteryCount % 6;
  game.mysteryCount += 1;
  spawnBurst(game, mh.x, mh.y, mh.color, 22, 310);
  spawnRing(game, mh.x, mh.y, mh.color, 98, 5.5);
  triggerFlasher(game, mh.color, 0.34);
  shake(game, 7);

  if (awardIdx === 0) {
    addScore(game, 75000, 8000);
    showBanner(game, 'MYSTERY AWARD!', '+75,000 PTS', 2.2);
    addPopup(game, mh.x, mh.y - 20, '+75,000!', '#ffd670', 1.3);
    emit(game, 'jackpot', { value: 75000 });
  } else if (awardIdx === 1) {
    game.multiball = true;
    game.ballSaveTimer = Math.max(game.ballSaveTimer, 12);
    game.pendingServe += 1;
    game.serveDelay = 0.45;
    addScore(game, 25000, 5000);
    showBanner(game, 'MYSTERY!', '2-BALL MULTIBALL', 2.4);
    addPopup(game, mh.x, mh.y - 20, '2-BALL!', '#ff47a3', 1.3);
    emit(game, 'multiball');
  } else if (awardIdx === 2) {
    game.feverTimer = Math.max(game.feverTimer, 15);
    addScore(game, 30000, 5000);
    showBanner(game, 'MYSTERY!', 'FEVER 2X (15S)', 2.2);
    addPopup(game, mh.x, mh.y - 20, 'FEVER 2X!', '#ffd670', 1.3);
    emit(game, 'combo', { count: 4 });
  } else if (awardIdx === 3) {
    game.ballSaveTimer = Math.max(game.ballSaveTimer, 15);
    game.kickbackLit = true;
    addScore(game, 20000, 4000);
    showBanner(game, 'MYSTERY!', 'BALL SAVE 15S', 2.1);
    addPopup(game, mh.x, mh.y - 20, 'SAVE 15S!', '#3ee58d', 1.25);
    emit(game, 'ballSave');
  } else if (awardIdx === 4) {
    startHurryUp(game, mh.x, mh.y, 120000);
  } else {
    addScore(game, 35000, 6000);
    awardExtraBall(game, mh.x, mh.y - 20, 'MYSTERY AWARD');
  }
}

function handleSaucer(game, ball) {
  const cfg = getTable(game.tableId);
  const s = cfg.geometry.saucer;
  if (game.saucerCooldown > 0 || ball.lockedTimer > 0) return;
  const dist = Math.hypot(ball.x - s.x, ball.y - s.y);
  if (dist > s.r + 3) return;

  ball.x = s.x;
  ball.y = s.y;
  ball.vx = 0;
  ball.vy = 0;
  ball.lockedTimer = 0.72;
  game.saucerFlash = 1;
  game.saucerCooldown = 1.25;
  spawnBurst(game, s.x, s.y, cfg.accent, 20, 290);
  spawnRing(game, s.x, s.y, cfg.accent, 88, 4.5);

  cashHurryUp(game, s.x, s.y);

  if (game.supernova) {
    const sj = 250000;
    addScore(game, sj, 20000);
    triggerFlasher(game, '#ffd670', 0.45);
    shake(game, 10);
    game.hitStop = 0.036;
    spawnRing(game, s.x, s.y, '#ffd670', 160, 7);
    showBanner(game, 'SUPER JACKPOT!', '250,000', 2.8);
    addPopup(game, s.x + 28, s.y + 18, 'SUPER +250K!', '#ffd670', 1.4);
    emit(game, 'jackpot', { value: sj });
    return;
  }

  if (game.multiball) {
    const jp = game.jackpotValue;
    game.jackpotValue = Math.min(250000, game.jackpotValue + 25000);
    addScore(game, jp, 10000);
    triggerFlasher(game, '#ffd670', 0.35);
    game.hitStop = 0.032;
    spawnRing(game, s.x, s.y, '#ffd670', 135, 6);
    showBanner(game, 'JACKPOT!!', jp.toLocaleString('en-US'), 2.4);
    addPopup(game, s.x + 24, s.y + 16, `JP +${jp.toLocaleString('en-US')}`, '#ffd670', 1.3);
    shake(game, 8);
    emit(game, 'jackpot', { value: jp });
    advanceMission(game, 'saucer', s.x, s.y);
    return;
  }

  if (cfg.mode === 'mission' && game.activeMission && (game.activeMission.id === 3 || game.activeMission.id === 4)) {
    advanceMission(game, 'saucer', s.x, s.y);
    return;
  }

  if (game.lockLit) {
    game.locksCount += 1;
    game.lockLit = false;
    game.lockHits = 0;
    if (game.locksCount >= 3) {
      game.multiball = true;
      game.locksCount = 0;
      game.ballSaveTimer = Math.max(game.ballSaveTimer, 11);
      game.pendingServe += 2;
      game.serveDelay = 0.5;
      addScore(game, 50000, 12000);
      triggerFlasher(game, cfg.accent2, 0.45);
      game.hitStop = 0.036;
      spawnRing(game, s.x, s.y, cfg.accent2, 150, 6.5);
      showBanner(game, 'MULTIBALL!!', `${cfg.saucerLabel} OPEN`, 2.8);
      addPopup(game, s.x + 20, s.y + 16, 'MULTIBALL!', cfg.accent2, 1.35);
      shake(game, 9.5);
      emit(game, 'multiball');
    } else {
      addScore(game, 25000, 6000);
      triggerFlasher(game, cfg.accent, 0.3);
      game.hitStop = 0.028;
      spawnRing(game, s.x, s.y, cfg.accent, 115, 5);
      showBanner(game, `BALL ${game.locksCount} LOCKED`, game.locksCount === 2 ? 'ONE MORE!' : `SHOOT ${cfg.saucerLabel}`, 2.2);
      addPopup(game, s.x + 20, s.y + 16, `LOCK ${game.locksCount}`, cfg.accent, 1.2);
      emit(game, 'lock', { count: game.locksCount });
      game.pendingServe += 1;
      game.serveDelay = 0.85;
      ball._removeAfterLock = true;
    }
    return;
  }

  if (cfg.mode === 'stunt') {
    addScore(game, 15000, 4000);
    const unlit = game.fireRingsLit.findIndex((x) => !x);
    if (unlit >= 0) {
      igniteFireRing(game, unlit, cfg.geometry.fireRings[unlit].x, cfg.geometry.fireRings[unlit].y);
    } else {
      showBanner(game, 'STUNT HOLE!', '+15,000', 1.6);
      emit(game, 'saucer');
    }
    return;
  }

  if (cfg.mode === 'race') {
    addScore(game, 10000, 3000);
    addTurboSpeed(game, 30, 100, s.x, s.y);
    game.lockHits += 1;
    if (game.lockHits >= 2) {
      game.lockLit = true;
      game.lockHits = 0;
      showBanner(game, 'LOCK LIT!', 'SHOOT PIT STOP', 2.0);
      emit(game, 'lockLit');
    } else {
      emit(game, 'saucer');
    }
    return;
  }

  if (cfg.mode === 'crypt') {
    addScore(game, 12000, 3500);
    breakCryptSeal(game, s.x, s.y);
    game.centerPostTimer = Math.max(game.centerPostTimer, 10);
    if (!game.supernova && cfg.geometry.castleGate) {
      game.gateOpen = false;
      game.gateHp = cfg.geometry.castleGate.maxHp;
    }
    game.lockHits += 1;
    if (game.lockHits >= 2) {
      game.lockLit = true;
      game.lockHits = 0;
      if (!game.supernova) showBanner(game, 'LOCK LIT!', 'SHOOT COFFIN', 2.0);
      emit(game, 'lockLit');
    } else {
      emit(game, 'saucer');
    }
    return;
  }

  if (!game.activeMission) {
    addScore(game, 5000, 2000);
    if (startNextMission(game)) return;
  }

  game.lockHits += 1;
  addScore(game, 5000, 2000);
  addPopup(game, s.x + 24, s.y, '+5,000', cfg.accent);
  if (game.lockHits >= 2) {
    game.lockLit = true;
    game.lockHits = 0;
    showBanner(game, 'LOCK LIT!', `SHOOT ${cfg.saucerLabel}`, 2.0);
    emit(game, 'lockLit');
  } else {
    showBanner(game, `${cfg.saucerLabel} CORE`, '+5,000', 1.3);
    emit(game, 'saucer');
  }
}

function resetWizardState(game) {
  const cfg = getTable(game.tableId);
  game.supernova = false;
  game.missionsCompleted = [false, false, false, false, false];
  game.rankBonus = Math.min(2, game.rankBonus + 1);
  if (cfg.mode === 'race') {
    game.racePos = 8;
    game.speedKmh = 120;
    game.gear = 1;
    game.overtakeCharge = 0;
    game.lastRampId = -1;
  } else if (cfg.mode === 'stunt') {
    game.fireRingsLit.fill(false);
    game.bashHits = 0;
  } else if (cfg.mode === 'crypt') {
    game.bashHits = 0;
    game.clockHour = 7;
    game.magnetTimer = 0;
    if (cfg.geometry.castleGate) {
      game.gateOpen = false;
      game.gateHp = cfg.geometry.castleGate.maxHp;
    }
  }
}

function handleDrain(game, index) {
  game.balls.splice(index, 1);
  if (game.balls.length > 0) {
    if ((game.multiball || game.supernova) && game.balls.length === 1) {
      if (game.supernova) {
        resetWizardState(game);
        showBanner(game, `RANK ${game.rankBonus}X!`, 'RESET', 2.4);
      } else {
        showBanner(game, 'SINGLE BALL', '', 1.2);
      }
      game.multiball = false;
      game.jackpotValue = 100000;
    }
    emit(game, 'drain');
    return;
  }
  game.multiball = false;
  if (game.supernova) resetWizardState(game);

  if (game.ballSaveTimer > 0 && !game.tilted) {
    showBanner(game, 'BALL SAVED!', 'SHOOT AGAIN', 1.9);
    serveBall(game, false);
    game.ballSaveTimer = 0;
    triggerFlasher(game, '#3ee58d', 0.25);
    emit(game, 'ballSave');
    return;
  }

  emit(game, 'drain');
  if (game.tilted || game.baseBonus <= 0) finishBall(game);
  else {
    const mult = MULT_LEVELS[game.multiplierIdx];
    game.bonusCounting = true;
    game.bonusTotal = game.baseBonus * mult;
    game.bonusAwarded = 0;
    game.bonusTicks = 0;
    game.bonusStep = Math.max(2500, Math.ceil(game.baseBonus / 16));
    game.bonusTimer = 0.08;
    game.bonusSkipReady = false;
    showBanner(game, `BONUS ${mult}X`, `${game.bonusTotal.toLocaleString('en-US')}`, 1.2);
  }
}

function finishBall(game) {
  const G = getTable(game.tableId).geometry;
  game.bonusCounting = false;
  game.baseBonus = 0;
  game.bonusAwarded = 0;
  game.bonusTotal = 0;
  game.bonusTicks = 0;
  game.feverTimer = 0;
  game.activeMission = null;
  game.tilted = false;
  game.tiltTimer = 0;
  game.tiltMeter = 0;
  game.tiltWarnings = 0;
  game.hurryUpTimer = 0;
  game.hurryUpValue = 0;
  game.comboCount = 0;
  game.comboTimer = 0;
  game.ballSaveTimer = 0;
  game.magnetTimer = 0;
  game.centerPostTimer = 0;
  game.bashFlash = 0;
  game.kickbackLit = true;
  if (game.extraBalls > 0) {
    game.extraBalls -= 1;
    serveBall(game, false);
    showBanner(game, 'SHOOT AGAIN', 'EXTRA BALL', 2.2);
    emit(game, 'extraBall');
    return;
  }
  if (game.ballNumber >= game.totalBalls) {
    game.gameOver = true;
    showBanner(game, 'GAME OVER', String(game.score), 0);
    emit(game, 'gameOver', { score: game.score });
  } else {
    game.ballNumber += 1;
    game.multiplierIdx = 0;
    game.lanes = Array(G.rollovers.length).fill(false);
    serveBall(game, false);
    showBanner(game, `BALL ${game.ballNumber}`, 'HOLD SPACE', 2.0);
  }
}

export function stepGame(game, dtRaw, inputRaw = defaultInput()) {
  game.events = [];
  if (!game.started || game.paused || game.gameOver) {
    game.time += Math.min(0.05, Math.max(0, dtRaw));
    return game;
  }

  const dt = Math.min(0.04, Math.max(0.0001, dtRaw));
  game.time += dt;
  const input = {
    left: Boolean(inputRaw.left) && !game.tilted,
    right: Boolean(inputRaw.right) && !game.tilted,
    plunger: Boolean(inputRaw.plunger),
  };

  if (input.left && !game.prevInput.left) {
    shiftLanes(game, -1);
    emit(game, 'flipperUp');
  } else if (!input.left && game.prevInput.left) {
    emit(game, 'flipperDown');
  }
  if (input.right && !game.prevInput.right) {
    shiftLanes(game, 1);
    emit(game, 'flipperUp');
  } else if (!input.right && game.prevInput.right) {
    emit(game, 'flipperDown');
  }

  const headY = plungerHeadY(game);
  const shooterBall = game.balls.find(
    (b) => !b.inPlay && b.x >= SHOOTER_X && Math.abs(b.y + R - headY) < 22,
  );
  if (input.plunger && shooterBall) {
    game.plungerCharging = true;
    game.plungerCharge = Math.min(1, game.plungerCharge + dt * 1.15);
  } else if (game.plungerCharging && !input.plunger) {
    const power = game.plungerCharge;
    game.plungerCharging = false;
    game.plungerCharge = 0;
    game.plungerRelease = 1;
    if (shooterBall) launchFromPlunger(game, shooterBall, power);
  } else if (!input.plunger) {
    game.plungerCharge = Math.max(0, game.plungerCharge - dt * 5);
  }
  game.prevInput = input;

  if (game.bannerTimer > 0) game.bannerTimer = Math.max(0, game.bannerTimer - dt);
  if (game.skillShotTimer > 0) game.skillShotTimer = Math.max(0, game.skillShotTimer - dt);
  if (game.ballSaveTimer > 0) game.ballSaveTimer = Math.max(0, game.ballSaveTimer - dt);
  if (game.missionCooldown > 0) game.missionCooldown = Math.max(0, game.missionCooldown - dt);
  if (game.comboTimer > 0) {
    game.comboTimer = Math.max(0, game.comboTimer - dt);
    if (game.comboTimer === 0) game.comboCount = 0;
  }
  if (game.feverTimer > 0) game.feverTimer = Math.max(0, game.feverTimer - dt);
  if (game.bumperChainTimer > 0) game.bumperChainTimer = Math.max(0, game.bumperChainTimer - dt);
  if (game.hitStop > 0) {
    game.hitStop = Math.max(0, game.hitStop - dt);
    return game;
  }
  if (game.activeMission) {
    game.activeMission.timer -= dt;
    if (game.activeMission.timer <= 0) {
      showBanner(game, 'TIME OUT', game.activeMission.name, 1.9);
      game.activeMission = null;
      game.missionCooldown = 1.5;
      emit(game, 'missionFail');
    }
  }
  if (game.saucerCooldown > 0) game.saucerCooldown = Math.max(0, game.saucerCooldown - dt);
  if (game.mysteryCooldown > 0) game.mysteryCooldown = Math.max(0, game.mysteryCooldown - dt);
  if (game.hurryUpTimer > 0) {
    game.hurryUpTimer = Math.max(0, game.hurryUpTimer - dt);
    game.hurryUpValue = Math.max(25000, Math.round(25000 + (game.hurryUpTimer / 12) * 75000));
    if (game.hurryUpTimer === 0) game.hurryUpValue = 0;
  }
  if (game.nudgeCooldown > 0) game.nudgeCooldown = Math.max(0, game.nudgeCooldown - dt);
  if (game.tilted) {
    game.tiltTimer = Math.max(0, (game.tiltTimer || 0) - dt);
    if (game.tiltTimer <= 0) {
      game.tilted = false;
      game.tiltMeter = 0;
      game.tiltWarnings = 0;
      showBanner(game, 'FLIPPERS ACTIVE!', 'PLAY ON!', 1.3);
      triggerFlasher(game, '#3ee58d', 0.22);
      emit(game, 'tiltRecover');
    } else if (game.bannerTimer <= 0.1 || Math.floor((game.tiltTimer + dt) * 1) !== Math.floor(game.tiltTimer * 1)) {
      showBanner(game, `TILT! ${Math.ceil(game.tiltTimer)}S`, 'FLIPPERS OFF', 0.9);
    }
  } else {
    game.tiltMeter = Math.max(0, game.tiltMeter - dt * 0.36);
    if (game.tiltMeter < 0.4) game.tiltWarnings = 0;
  }

  game.plungerRelease = Math.max(0, game.plungerRelease - dt * 7);
  game.saucerFlash = Math.max(0, game.saucerFlash - dt * 2.8);
  game.mysteryFlash = Math.max(0, game.mysteryFlash - dt * 2.8);
  game.rampFlash = Math.max(0, game.rampFlash - dt * 2.4);
  for (let i = 0; i < game.standupFlash.length; i++) game.standupFlash[i] = Math.max(0, game.standupFlash[i] - dt * 4.5);
  for (let i = 0; i < game.fireRingsFlash.length; i++) game.fireRingsFlash[i] = Math.max(0, game.fireRingsFlash[i] - dt * 3.0);
  game.kickbackFlash = Math.max(0, game.kickbackFlash - dt * 3.5);
  game.bashFlash = Math.max(0, game.bashFlash - dt * 3.5);
  game.captiveFlash = Math.max(0, game.captiveFlash - dt * 3.5);
  game.captiveCooldown = Math.max(0, game.captiveCooldown - dt);
  game.gateFlash = Math.max(0, game.gateFlash - dt * 3.8);
  if (game.centerPostTimer > 0) game.centerPostTimer = Math.max(0, game.centerPostTimer - dt);
  if (game.magnetTimer > 0) game.magnetTimer = Math.max(0, game.magnetTimer - dt);
  game.flasherAlpha = Math.max(0, game.flasherAlpha - dt * 2.2);
  game.giDim = Math.max(0, game.giDim - dt * 1.4);
  if (game.flasherDomes) {
    for (let i = 0; i < game.flasherDomes.length; i++) game.flasherDomes[i] = Math.max(0, game.flasherDomes[i] - dt * 2.8);
  }
  if (game.rings) {
    for (let i = game.rings.length - 1; i >= 0; i--) {
      const rg = game.rings[i];
      rg.life -= dt;
      const prog = 1 - Math.max(0, rg.life) / rg.maxLife;
      rg.r = 8 + (rg.maxR - 8) * (1 - Math.pow(1 - prog, 2.2));
      if (rg.life <= 0) game.rings.splice(i, 1);
    }
  }
  for (let i = 0; i < game.bumperFlash.length; i++) game.bumperFlash[i] = Math.max(0, game.bumperFlash[i] - dt * 4.5);
  for (let i = 0; i < game.gargoyleFlash.length; i++) game.gargoyleFlash[i] = Math.max(0, game.gargoyleFlash[i] - dt * 4.5);
  game.slingFlash[0] = Math.max(0, game.slingFlash[0] - dt * 5.5);
  game.slingFlash[1] = Math.max(0, game.slingFlash[1] - dt * 5.5);

  const curCfg = getTable(game.tableId);
  if (curCfg.mode === 'race' && game.started && !game.supernova && game.speedKmh > 120) {
    game.speedKmh = Math.max(120, game.speedKmh - dt * 3.8);
    game.gear = Math.min(6, 1 + Math.floor((game.speedKmh - 100) / 45));
  }
  if (curCfg.geometry.turntable) {
    const ttDir = game.magnetTimer > 0 || game.supernova ? -1.8 : 1;
    game.turntableAngle += curCfg.geometry.turntable.omega * ttDir * dt;
  }

  for (let i = 0; i < game.spinnerAngles.length; i++) {
    game.spinnerAngles[i] += game.spinnerVels[i] * dt;
    game.spinnerVels[i] *= Math.pow(0.28, dt);
  }
  game.spinnerAngle = game.spinnerAngles[0] || 0;
  game.spinnerVel = game.spinnerVels[0] || 0;

  if (game.shakePower > 0.05) {
    game.shakeX = (Math.random() * 2 - 1) * game.shakePower;
    game.shakeY = (Math.random() * 2 - 1) * game.shakePower;
    game.shakePower *= Math.pow(0.015, dt);
  } else {
    game.shakeX = 0;
    game.shakeY = 0;
    game.shakePower = 0;
  }

  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.y -= 34 * dt;
    pop.life -= dt;
    if (pop.life <= 0) game.popups.splice(i, 1);
  }

  if (game.bonusCounting) {
    const mult = MULT_LEVELS[game.multiplierIdx];
    if (!input.left && !input.right && !input.plunger) game.bonusSkipReady = true;
    if (game.bonusSkipReady && ((input.left && input.right) || input.plunger)) {
      if (game.baseBonus > 0) {
        game.score += game.baseBonus * mult;
        game.bonusAwarded = game.bonusTotal;
        game.baseBonus = 0;
      }
      triggerFlasher(game, '#ffd670', 0.35);
      spawnRing(game, 225, 450, '#ffd670', 180, 6.5);
      showBanner(game, `BONUS ${mult}X`, `+${game.bonusAwarded.toLocaleString('en-US')}`, 0.9);
      emit(game, 'bonusComplete');
      finishBall(game);
      return game;
    }
    game.bonusTimer -= dt;
    if (game.bonusTimer <= 0) {
      const step = Math.min(game.baseBonus, Math.max(2500, game.bonusStep || 2500));
      if (step > 0) {
        game.baseBonus -= step;
        game.score += step * mult;
        game.bonusAwarded += step * mult;
        game.bonusTicks += 1;
        game.bonusTimer = 0.045;
        showBanner(game, `BONUS ${mult}X`, `+${game.bonusAwarded.toLocaleString('en-US')}`, 0.6);
        emit(game, 'bonusTick', { step: game.bonusTicks });
      } else {
        triggerFlasher(game, '#ffd670', 0.32);
        emit(game, 'bonusComplete');
        finishBall(game);
      }
    }
    return game;
  }

  // There is always something to do: the next mission starts by itself.
  if (
    curCfg.mode === 'mission' && !game.activeMission && !game.multiball && !game.lockLit && !game.tilted &&
    game.missionCooldown <= 0 && game.balls.some((ball) => ball.inPlay && ball.lockedTimer <= 0 && ball.y > 200)
  ) startNextMission(game);

  if (game.pendingServe > 0) {
    game.serveDelay -= dt;
    if (game.serveDelay <= 0) {
      game.pendingServe -= 1;
      game.serveDelay = 0.65;
      if (game.balls.length < MAX_BALLS) serveBall(game, true);
      else game.pendingServe = 0;
    }
  }

  const cfg = getTable(game.tableId);
  const G = cfg.geometry;
  const h = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    const currentHeadY = plungerHeadY(game);

    for (let i = 0; i < G.flippers.length; i++) {
      const f = G.flippers[i];
      const st = game.flipperState[i];
      const wantUp = f.side === 'left' ? input.left : input.right;
      const target = wantUp ? f.activeAngle : f.restAngle;
      const diff = target - st.angle;
      const speed = wantUp ? f.speedUp : f.speedDown;
      const maxStep = speed * h;
      if (Math.abs(diff) <= maxStep) {
        st.omega = diff / h;
        st.angle = target;
      } else {
        const move = Math.sign(diff) * maxStep;
        st.omega = move / h;
        st.angle += move;
      }
    }

    for (let bi = game.balls.length - 1; bi >= 0; bi--) {
      const ball = game.balls[bi];
      if (ball.rampCooldown > 0) ball.rampCooldown = Math.max(0, ball.rampCooldown - h);

      if (ball.rampActive) {
        const ramp = G.ramps[ball.rampId] || G.ramps[0];
        if (!ramp) {
          ball.rampActive = false;
          ball.rampId = -1;
          ball.rampProgress = 0;
        } else {
          ball.rampProgress += h * 0.82;
          if (ball.rampProgress >= 1) {
            const end = ramp.path[ramp.path.length - 1];
            ball.x = end[0];
            ball.y = end[1];
            ball.vx = ramp.exitVel.vx;
            ball.vy = ramp.exitVel.vy;
            ball.rampActive = false;
            ball.rampId = -1;
            ball.rampProgress = 0;
            ball.rampCooldown = 1.1;
            addPopup(game, end[0] + (end[0] < 225 ? 18 : -18), end[1] - 12, 'FEED!', cfg.accent);
          } else {
            const pt = samplePolyline(ramp.path, ball.rampProgress);
            ball.x = pt.x;
            ball.y = pt.y;
            ball.vx = 0;
            ball.vy = 0;
          }
          continue;
        }
      }

      if (ball.lockedTimer > 0) {
        ball.lockedTimer -= h;
        if (ball.lockedTimer <= 0) {
          if (ball._removeAfterLock) {
            game.balls.splice(bi, 1);
            continue;
          }
          ball.vx = G.saucerKick.vxMin + Math.random() * G.saucerKick.vxSpread;
          ball.vy = G.saucerKick.vy;
          emit(game, 'saucerKick');
        }
        continue;
      }

      ball.vy += GRAVITY * h;
      // Blood Magnet vortex / Spinning Pentagram Turntable (Crypt of Shadows)
      if (G.turntable && !game.tilted && ball.inPlay) {
        const tdx = ball.x - G.turntable.x;
        const tdy = ball.y - G.turntable.y;
        const tdist = Math.hypot(tdx, tdy);
        if (tdist < G.turntable.r && tdist > 2) {
          const dir = game.magnetTimer > 0 || game.supernova ? -1.6 : 1;
          const tx = -tdy / tdist;
          const ty = tdx / tdist;
          const acc = G.turntable.accel * dir * h;
          ball.vx += tx * acc;
          ball.vy += ty * acc;
        }
      }
      const magnetActive = G.magnet && !game.tilted && ball.inPlay && (game.magnetTimer > 0 || (game.supernova && Math.sin(game.time * 2.2) > 0));
      if (magnetActive) {
        const mdx = G.magnet.x - ball.x;
        const mdy = G.magnet.y - ball.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < G.magnet.r && mdist > 6) {
          const falloff = 1 - mdist / G.magnet.r;
          const pull = falloff * G.magnet.strength * h;
          const nx = mdx / mdist;
          const ny = mdy / mdist;
          ball.vx += (nx + -ny * 0.45) * pull;
          ball.vy += (ny + nx * 0.45) * pull;
        }
      }
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > MAX_SPEED) {
        const k = MAX_SPEED / speed;
        ball.vx *= k;
        ball.vy *= k;
      }
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;

      // Hard physical plunger head support in shooter lane (keeps ball seated flush while pulling back!)
      if (!ball.inPlay && ball.x >= SHOOTER_X) {
        if (ball.y + R > currentHeadY || (game.plungerCharging && ball.vy >= -5 && currentHeadY - (ball.y + R) < 6)) {
          ball.y = currentHeadY - R;
          if (ball.vy > 0) ball.vy = 0;
          ball.vx *= 0.85;
        }
      }

      if (!ball.inPlay && ball.x < SHOOTER_X - R) {
        ball.inPlay = true;
      }

      if (ball.x < 18 + R) { ball.x = 18 + R; if (ball.vx < 0) ball.vx = -ball.vx * 0.45; }
      if (ball.x > 466 - R) { ball.x = 466 - R; if (ball.vx > 0) ball.vx = -ball.vx * 0.45; }
      if (ball.y < 18 + R) { ball.y = 18 + R; if (ball.vy < 0) ball.vy = -ball.vy * 0.45; }

      if (ball.inPlay) {
        collideSegment(ball, { ...G.oneWayGate, restitution: 0.45 }, game);
      }

      if (ball.vx < 40 && ball.y < 120) {
        collideSegment(ball, { ...G.topLeftDiverter, restitution: 0.16 }, game);
      }

      for (const seg of G.segments) {
        collideSegment(ball, seg, game, (cx, cy, _nx, _ny, kicked) => {
          if (seg.tag === 'sling' && kicked) {
            game.slingFlash[seg.slingId] = 1;
            addScore(game, game.multiball ? 1000 : 500, 150);
            spawnBurst(game, cx, cy, '#ff47a3', 12, 230);
            spawnRing(game, cx, cy, '#ff47a3', 48, 3.2);
            shake(game, 3.6);
            emit(game, 'sling');
          }
        });
      }

      for (const post of G.posts) {
        collideCircle(ball, post.x, post.y, post.r, 0.48);
      }

      // Center Saver / Necromancer Shield Post — ALWAYS drops during TILT so the ball can never lock!
      if (G.centerPost && !game.tilted && (G.centerPost.alwaysUp || game.centerPostTimer > 0)) {
        collideCircle(ball, G.centerPost.x, G.centerPost.y, G.centerPost.r, 0.72, 160);
      }

      // Gargoyle Kick-Posts (Crypt of Shadows — replace slingshots!)
      for (const gp of G.gargoylePosts) {
        if (collideCircle(ball, gp.x, gp.y, gp.r, 0.9, game.tilted ? 0 : gp.kick)) {
          if (!game.tilted) {
            game.gargoyleFlash[gp.id] = 1;
            addScore(game, gp.points, 350);
            spawnBurst(game, gp.x, gp.y, gp.color, 14, 270);
            spawnRing(game, gp.x, gp.y, gp.color, 58, 3.8);
            shake(game, 4.6);
            emit(game, 'sling');
          }
        }
      }

      // Destructible Iron Castle Gate (Crypt of Shadows)
      if (G.castleGate && !game.gateOpen) {
        const cg = G.castleGate;
        collideSegment(ball, { x1: cg.x1, y1: cg.y, x2: cg.x2, y2: cg.y, restitution: 0.78 }, game, (cx, cy) => {
          if (game.tilted) return;
          game.gateHp = Math.max(0, game.gateHp - 1);
          game.gateFlash = 1;
          addScore(game, 7500, 1500);
          spawnBurst(game, cx, cy, '#ff4265', 18, 290);
          spawnRing(game, cx, cy, '#ff4265', 68, 4.5);
          shake(game, 7);
          emit(game, 'bumper', { id: 1 });
          if (game.gateHp <= 0) {
            game.gateOpen = true;
            game.magnetTimer = Math.max(game.magnetTimer, 5);
            game.centerPostTimer = Math.max(game.centerPostTimer, 10);
            game.hitStop = 0.036;
            addScore(game, 35000, 5000);
            triggerFlasher(game, '#2ef5a0', 0.35);
            spawnRing(game, 225, cg.y, '#2ef5a0', 140, 6.5);
            showBanner(game, 'GATE SHATTERED!', 'SHOOT COFFIN!', 2.5);
            addPopup(game, 225, cg.y - 12, 'GATE OPEN!', '#2ef5a0');
            emit(game, 'bankComplete');
          } else {
            addPopup(game, 225, cg.y - 12, `GATE ${game.gateHp}/${game.gateMaxHp}`, '#ff4265');
            showBanner(game, 'GATE HIT!', `${game.gateHp} LEFT`, 1.2);
          }
        });
      }

      // Captive Ball Nitro Channel (Turbo Overdrive)
      if (G.captiveBall) {
        const cb = G.captiveBall;
        const dx = cb.x - ball.x;
        const dy = game.captiveY - ball.y;
        const minD = R + cb.r;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD && dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          const overlap = minD - d;
          ball.x -= nx * overlap;
          ball.y -= ny * overlap;
          const rvy = ball.vy - game.captiveVy;
          if (rvy * ny > 0 || ball.vy < 0) {
            game.captiveVy = Math.min(-340, ball.vy * 1.18 - 180);
            ball.vy = Math.abs(ball.vy) * 0.45 + 160;
            ball.vx *= 0.85;
            game.captiveFlash = 0.7;
            emit(game, 'target');
          }
        }
      }

      for (const dtgt of G.dropTargets) {
        const down = dtgt.bank === 'driv' ? game.drivDown[dtgt.bankIdx] : game.aceDown[dtgt.bankIdx];
        if (down) continue;
        collideSegment(ball, { x1: dtgt.x1, y1: dtgt.y1, x2: dtgt.x2, y2: dtgt.y2, restitution: 0.72 }, game, () => {
          if (dtgt.bank === 'driv') {
            game.drivDown[dtgt.bankIdx] = true;
            addScore(game, 2500, 1000);
            spawnBurst(game, (dtgt.x1 + dtgt.x2) / 2, (dtgt.y1 + dtgt.y2) / 2, dtgt.color, 9, 220);
            emit(game, 'target');
            if (cfg.mode === 'race') addTurboSpeed(game, 12, 22, dtgt.x1 + 16, (dtgt.y1 + dtgt.y2) / 2);
            advanceMission(game, 'target', dtgt.x1 + 16, (dtgt.y1 + dtgt.y2) / 2);
            if (game.drivDown.every(Boolean)) {
              game.drivDown.fill(false);
              game.lockLit = true;
              game.kickbackLit = true;
              addScore(game, 15000, 4000);
              triggerFlasher(game, cfg.accent, 0.25);
              showBanner(game, `${G.bankNames.left} DONE!`, 'LOCK, POST, KICK', 2.2);
              addPopup(game, 128, 286, 'LOCK LIT!', cfg.accent);
              shake(game, 4.5);
              emit(game, 'bankComplete');
              game.centerPostTimer = Math.max(game.centerPostTimer, 15);
              if (cfg.mode === 'crypt') {
                game.magnetTimer = Math.max(game.magnetTimer, 4.0);
                game.centerPostTimer = Math.max(game.centerPostTimer, 10);
                if (G.castleGate && !game.gateOpen) {
                  game.gateHp = Math.max(0, game.gateHp - 2);
                  game.gateFlash = 1;
                  if (game.gateHp <= 0) {
                    game.gateOpen = true;
                    showBanner(game, 'GATE SHATTERED!', 'SHOOT COFFIN!', 2.4);
                  }
                }
              } else if (cfg.mode === 'mission' && !game.activeMission) {
                startNextMission(game);
              }
            }
          } else {
            game.aceDown[dtgt.bankIdx] = true;
            addScore(game, 3000, 1200);
            spawnBurst(game, (dtgt.x1 + dtgt.x2) / 2, (dtgt.y1 + dtgt.y2) / 2, dtgt.color, 9, 220);
            emit(game, 'target');
            if (cfg.mode === 'race') addTurboSpeed(game, 12, 22, dtgt.x1 - 16, (dtgt.y1 + dtgt.y2) / 2);
            advanceMission(game, 'target', dtgt.x1 - 16, (dtgt.y1 + dtgt.y2) / 2);
            if (game.aceDown.every(Boolean)) {
              game.aceDown.fill(false);
              game.aceClears += 1;
              game.jackpotValue = Math.min(250000, game.jackpotValue + 25000);
              if (game.aceClears % 2 === 0) {
                awardExtraBall(game, 345, 326, `${G.bankNames.right} COMPLETE`);
              } else {
                showBanner(game, `${G.bankNames.right} DONE!`, 'JACKPOT +25K', 2.0);
                addPopup(game, 355, 326, 'JP +25K', cfg.accent2);
                emit(game, 'bankComplete');
              }
              addScore(game, 12000, 3500);
              triggerFlasher(game, cfg.accent2, 0.25);
              shake(game, 4.5);
              if (cfg.mode === 'crypt') {
                game.magnetTimer = Math.max(game.magnetTimer, 4.0);
                game.centerPostTimer = Math.max(game.centerPostTimer, 10);
                if (G.castleGate && !game.gateOpen) {
                  game.gateHp = Math.max(0, game.gateHp - 2);
                  game.gateFlash = 1;
                  if (game.gateHp <= 0) {
                    game.gateOpen = true;
                    showBanner(game, 'GATE SHATTERED!', 'SHOOT COFFIN!', 2.4);
                  }
                }
              }
            }
          }
        });
      }

      // Glowing Standup Targets (instant action scoring + HURRY-UP on bank clear!)
      for (const st of G.standupTargets) {
        collideSegment(ball, { x1: st.x1, y1: st.y1, x2: st.x2, y2: st.y2, restitution: 0.76 }, game, (cx, cy) => {
          if (game.tilted) return;
          game.standupFlash[st.id] = 1;
          const wasLit = game.standupLit[st.id];
          game.standupLit[st.id] = true;
          const pts = st.points || 6000;
          addScore(game, pts, 1400);
          spawnBurst(game, cx, cy, st.color, 11, 250);
          spawnRing(game, cx, cy, st.color, 52, 3.6);
          shake(game, 3.6);
          emit(game, 'target');
          if (!wasLit && game.standupLit.every(Boolean)) {
            game.standupLit.fill(false);
            game.multiplierIdx = Math.min(MULT_LEVELS.length - 1, game.multiplierIdx + 1);
            addScore(game, 35000, 6000);
            startHurryUp(game, 225, 480, 100000);
          } else if (!wasLit) {
            addPopup(game, cx + (cx < 225 ? 24 : -24), cy - 8, `${st.label} +${(pts / 1000).toFixed(0)}K`, st.color);
          }
        });
      }

      if (G.bashToy) {
        const bt = G.bashToy;
        if (collideCircle(ball, bt.x, bt.y, bt.r, 0.85, game.tilted ? 0 : bt.kick)) {
          if (!game.tilted) {
            game.bashFlash = 1;
            game.bashHits += 1;
            const isPyro = cfg.mode === 'stunt';
            addScore(game, isPyro ? 8000 : 6000, 1500);
            spawnBurst(game, bt.x, bt.y, isPyro ? '#ff6a1a' : '#2ef5a0', 18, 290);
            spawnRing(game, bt.x, bt.y, isPyro ? '#ffd038' : '#2ef5a0', 76, 4.5);
            shake(game, 6.5);
            emit(game, 'bumper', { id: 2 });
            const mod = game.bashHits % bt.hitsPerSeal;
            if (mod === 0) {
              if (isPyro) {
                addScore(game, 50000, 8000);
                const unlit = game.fireRingsLit.findIndex((x) => !x);
                if (unlit >= 0) {
                  igniteFireRing(game, unlit, G.fireRings[unlit].x, G.fireRings[unlit].y);
                } else {
                  showBanner(game, 'PYRO BOOM!', '+50,000', 1.8);
                  emit(game, 'bankComplete');
                }
              } else {
                breakCryptSeal(game, bt.x, bt.y);
              }
            } else {
              addPopup(game, bt.x, bt.y - bt.r - 6, `${bt.label || 'SKULL'} ${mod}/${bt.hitsPerSeal}`, isPyro ? '#ffd038' : '#2ef5a0');
              showBanner(game, isPyro ? 'PYRO HIT!' : 'SKULL HIT!', `${bt.hitsPerSeal - mod} LEFT`, 1.2);
            }
          }
        }
      }

      // Blazing Fire Rings (Nitro Motocross)
      if (G.fireRings.length && ball.inPlay && !game.tilted) {
        for (const ring of G.fireRings) {
          const cd = ball.fireRingCooldown?.[ring.id] || 0;
          if (cd > 0) {
            ball.fireRingCooldown[ring.id] = Math.max(0, cd - h);
            continue;
          }
          if (Math.hypot(ball.x - ring.x, ball.y - ring.y) < ring.r + R * 0.65) {
            if (!ball.fireRingCooldown) ball.fireRingCooldown = [];
            ball.fireRingCooldown[ring.id] = 1.2;
            igniteFireRing(game, ring.id, ring.x, ring.y);
          }
        }
      }

      for (const bump of G.bumpers) {
        if (collideCircle(ball, bump.x, bump.y, bump.r, 0.85, game.tilted ? 0 : bump.kick)) {
          if (!game.tilted) {
            game.bumperFlash[bump.id] = 1;
            game.bumperChain = game.bumperChainTimer > 0 ? Math.min(12, game.bumperChain + 1) : 1;
            game.bumperChainTimer = 1.6;
            const pts = (game.multiball ? bump.points * 2 : bump.points) + (game.bumperChain - 1) * 250;
            if (game.bumperChain === 8) {
              addScore(game, 20000, 2000);
              addPopup(game, bump.x, bump.y - bump.r - 10, 'BUMPER FRENZY +20K!', '#ffd670', 1.25);
              emit(game, 'combo', { count: 4 });
            }
            addScore(game, pts, 300);
            spawnBurst(game, bump.x, bump.y, bump.color, 14, 290);
            spawnRing(game, bump.x, bump.y, bump.color, 64, 3.8);
            shake(game, 4.4);
            emit(game, 'bumper', { id: bump.id, chain: game.bumperChain });
            if (cfg.mode === 'race') addTurboSpeed(game, 12, 16, bump.x, bump.y);
            advanceMission(game, 'bumper', bump.x, bump.y);
          }
        }
      }

      for (let i = 0; i < G.flippers.length; i++) {
        collideFlipper(ball, G.flippers[i], game.flipperState[i], game);
      }

      let enteredRamp = false;
      for (const ramp of G.ramps) {
        if (
          ball.inPlay &&
          !ball.rampActive &&
          ball.rampCooldown <= 0 &&
          ball.vy < -260 &&
          Math.abs(ball.x - ramp.gate.x) < ramp.gate.rx &&
          Math.abs(ball.y - ramp.gate.y) < ramp.gate.ry
        ) {
          ball.rampActive = true;
          ball.rampId = ramp.id;
          ball.rampProgress = 0;
          ball.trail = [];
          game.rampFlash = 1;
          const inTime = game.comboTimer > 0;
          triggerCombo(game, 8000, ramp.label, ramp.gate.x, ramp.gate.y - 20);
          cashHurryUp(game, ramp.gate.x, ramp.gate.y);
          if (ramp.fireRingId >= 0) {
            game.missionsCompleted[3] = true;
            igniteFireRing(game, ramp.fireRingId, G.fireRings[ramp.fireRingId]?.x || ramp.gate.x, G.fireRings[ramp.fireRingId]?.y || ramp.gate.y);
          }
          if (cfg.mode === 'race') {
            addTurboSpeed(game, 42, 0, ramp.gate.x, ramp.gate.y);
            const isCross = game.lastRampId >= 0 && game.lastRampId !== ramp.id;
            game.lastRampId = ramp.id;
            if (game.supernova) {
              addScore(game, 50000, 8000);
              showBanner(game, 'SUPER CROSS!', '+50,000', 2.0);
              addPopup(game, ramp.gate.x, ramp.gate.y - 24, 'CROSS +50K!', '#ffd670');
            } else {
              // The other ramp in time passes two cars at once.
              overtakeRival(game, isCross && inTime ? 2 : 1, ramp.gate.x, ramp.gate.y);
            }
          } else if (game.comboCount < 2) {
            showBanner(game, ramp.label, '+8,000', 1.6);
            addPopup(game, ramp.gate.x + 12, ramp.gate.y - 16, 'RAMP +8K!', ramp.color || cfg.accent2);
          }
          triggerFlasher(game, ramp.color || cfg.accent2, 0.2);
          spawnRing(game, ramp.gate.x, ramp.gate.y, ramp.color || cfg.accent2, 86, 4.8);
          emit(game, 'ramp');
          advanceMission(game, 'ramp', ramp.gate.x, ramp.gate.y);
          enteredRamp = true;
          break;
        }
      }
      if (enteredRamp) continue;

      for (const lane of G.rollovers) {
        ball.rolloverCooldown[lane.id] = Math.max(0, ball.rolloverCooldown[lane.id] - h);
        if (ball.rolloverCooldown[lane.id] <= 0 && Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r + 4) {
          ball.rolloverCooldown[lane.id] = 0.65;
          if (!game.tilted) {
            if (game.skillShotTimer > 0 && lane.id === game.skillShotLane) {
              game.skillShotTimer = 0;
              addScore(game, 40000, 5000);
              showBanner(game, 'SKILL SHOT!', '+40,000', 2.1);
              addPopup(game, lane.x, lane.y, 'SKILL +40K!', '#ffd670');
              triggerFlasher(game, '#ffd670', 0.28);
              spawnBurst(game, lane.x, lane.y, '#ffd670', 16, 260);
              emit(game, 'skillShot');
            }
            if (!game.lanes[lane.id]) {
              game.lanes[lane.id] = true;
              addScore(game, 2000, 500);
              emit(game, 'lane');
              advanceMission(game, 'lane', lane.x, lane.y);
              if (game.lanes.every(Boolean)) {
                game.lanes = Array(G.rollovers.length).fill(false);
                game.multiplierIdx = Math.min(MULT_LEVELS.length - 1, game.multiplierIdx + 1);
                addScore(game, 10000, 3000);
                showBanner(game, `${MULT_LEVELS[game.multiplierIdx]}X BONUS`, 'LANES COMPLETE', 2.0);
                addPopup(game, 222, 152, `${MULT_LEVELS[game.multiplierIdx]}X BONUS!`, '#ffaa22');
                emit(game, 'multiplier', { value: MULT_LEVELS[game.multiplierIdx] });
              }
            }
          }
        }
      }

      ball.spinnerCooldown = Math.max(0, ball.spinnerCooldown - h);
      if (ball.spinnerCooldown <= 0 && Math.abs(ball.vy) > 160) {
        for (const sp of G.spinners) {
          if (ball.x > sp.x1 && ball.x < sp.x2 && Math.abs(ball.y - sp.cy) < 12) {
            ball.spinnerCooldown = 0.35;
            if (!game.tilted) {
              const sv = Math.sign(ball.vy) * Math.min(34, Math.abs(ball.vy) / 28);
              game.spinnerVels[sp.id] = sv;
              if (sp.id === 0) game.spinnerVel = sv;
              triggerCombo(game, 2200, sp.label || 'ORBIT', sp.cx, sp.cy - 18);
              if (cfg.mode === 'race') addTurboSpeed(game, 16, 28, sp.cx, sp.cy);
              emit(game, 'spinner');
              advanceMission(game, 'orbit', sp.cx, sp.cy);
            }
            break;
          }
        }
      }

      if (ball.inPlay && !game.tilted) {
        handleSaucer(game, ball);
        handleMysteryHole(game, ball);
      }

      if (
        game.kickbackLit &&
        !game.tilted &&
        Math.hypot(ball.x - G.kickback.x, ball.y - G.kickback.y) < G.kickback.r + R &&
        ball.vy > 0
      ) {
        game.kickbackLit = false;
        game.kickbackFlash = 1;
        ball.vy = -980;
        ball.vx = 20;
        addScore(game, 5000, 1000);
        showBanner(game, 'KICKBACK!', 'SAVED', 1.6);
        addPopup(game, G.kickback.x + 28, G.kickback.y - 20, 'KICKBACK!', '#3ee58d');
        spawnBurst(game, G.kickback.x, G.kickback.y, '#3ee58d', 12, 240);
        shake(game, 5);
        emit(game, 'kickback');
      }

      if (ball.y > H - 28 && ball.x < SHOOTER_X) {
        handleDrain(game, bi);
      }
    }

    // Captive ball vertical channel dynamics (Turbo Overdrive)
    if (G.captiveBall) {
      const cb = G.captiveBall;
      game.captiveVy += GRAVITY * 0.9 * h;
      game.captiveY += game.captiveVy * h;
      if (game.captiveY <= cb.minY) {
        game.captiveY = cb.minY;
        if (game.captiveVy < -140 && game.captiveCooldown <= 0 && !game.tilted) {
          game.captiveCooldown = 0.35;
          game.captiveFlash = 1;
          addScore(game, 20000, 4500);
          addTurboSpeed(game, 60, 80, cb.x, cb.minY);
          spawnBurst(game, cb.x, cb.targetY, '#ff7b29', 16, 280);
          triggerFlasher(game, '#ff7b29', 0.28);
          shake(game, 6);
          addPopup(game, cb.x, cb.minY - 10, 'NITRO +60!', '#ffd670');
          emit(game, 'bumper', { id: 0 });
        }
        game.captiveVy = Math.abs(game.captiveVy) * 0.45;
      }
      if (game.captiveY >= cb.maxY) {
        game.captiveY = cb.maxY;
        if (game.captiveVy > 0) game.captiveVy = -game.captiveVy * 0.25;
      }
    }

    for (let i = 0; i < game.balls.length; i++) {
      for (let j = i + 1; j < game.balls.length; j++) {
        const a = game.balls[i];
        const b = game.balls[j];
        if (a.lockedTimer > 0 || b.lockedTimer > 0 || a.rampActive || b.rampActive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minD = R * 2;
        if (distSq < minD * minD && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = vn * 0.9;
            a.vx += nx * imp;
            a.vy += ny * imp;
            b.vx -= nx * imp;
            b.vy -= ny * imp;
          }
        }
      }
    }
  }

  for (const ball of game.balls) {
    if (ball.lockedTimer <= 0) {
      ball.trail.push({ x: ball.x, y: ball.y, elevated: ball.rampActive });
      if (ball.trail.length > 8) ball.trail.shift();
      if (ball.inPlay && !ball.rampActive && Math.hypot(ball.vx, ball.vy) < 18) {
        // Don't kick a ball that the player is intentionally cradling on a raised flipper
        const cradling = !game.tilted && (input.left || input.right) && G.flippers.some((f) => {
          const held = f.side === 'left' ? input.left : input.right;
          return held && Math.hypot(ball.x - f.x, ball.y - f.y) < f.length + 24;
        });
        if (!cradling) {
          ball.stuckTimer += dt;
          if (ball.stuckTimer > 1.8) {
            ball.stuckTimer = 0;
            ball.vx += ball.x < 225 ? 210 : -210;
            ball.vy -= 300;
          }
        } else {
          ball.stuckTimer = 0;
        }
      } else {
        ball.stuckTimer = 0;
      }
    }
  }

  // Velocity look-ahead camera so flippers are always clearly in view before ball arrives
  let focusY = H - 240;
  if (game.balls.length) {
    const active = game.balls.filter((b) => b.inPlay);
    const chosen = active.length
      ? active.reduce((best, b) => (b.y > best.y ? b : best), active[0])
      : game.balls[0];
    focusY = chosen.y + Math.max(-70, Math.min(130, chosen.vy * 0.16));
  }
  const targetCam = Math.max(0, Math.min(H - VIEW_H, focusY - VIEW_H * 0.56));
  game.cameraY += (targetCam - game.cameraY) * (1 - Math.pow(0.0005, dt));

  return game;
}

// ============================================================================
// Multi-Genre Jukebox Catalog & Web Audio Engine (electro-mechanical solenoids + 6 MP3 loops)
// ============================================================================

export const TRACK_GENRES = ['Alle', 'Techno', 'Hard Rock', 'Rock', 'Trance', 'Cyberpunk', 'Synthwave', 'Drum & Bass', 'Funk', 'Eurobeat', 'Jazz', 'Eigene'];

export const TRACKS = [
  { id: 'techno-nova', title: 'Nova Space Rave', genre: 'Techno', bpm: 134, part: 'music-nova', fallbackPart: 'music', loopSec: 28.656, tableId: 'nova' },
  { id: 'techno-turbo', title: 'Overdrive Acid', genre: 'Techno', bpm: 140, part: 'music-turbo', loopSec: 27.429, tableId: 'turbo' },
  { id: 'techno-crypt', title: 'Dark Berlin Crypt', genre: 'Techno', bpm: 128, part: 'music-crypt', loopSec: 30.0, tableId: 'crypt' },
  { id: 'hard-rock', title: 'Fire Ring Anthem', genre: 'Hard Rock', bpm: 142, part: 'music-moto', loopSec: 27.042, tableId: 'moto' },
  { id: 'rock', title: 'Arcade Metal', genre: 'Rock', bpm: 136, part: 'music-rock', loopSec: 28.235 },
  { id: 'trance', title: 'Euphoric Horizon', genre: 'Trance', bpm: 138, part: 'music-trance', loopSec: 27.826 },
  { id: 'cyberpunk', title: 'Neon Overlord', genre: 'Cyberpunk', bpm: 124, part: 'music-cyber', loopSec: 30.968 },
  { id: 'synthwave', title: 'Midnight Highway', genre: 'Synthwave', bpm: 118, part: 'music-synthwave', loopSec: 32.542 },
  { id: 'dnb', title: 'Hyper Breakbeat', genre: 'Drum & Bass', bpm: 172, part: 'music-dnb', loopSec: 22.325 },
  { id: 'funk', title: 'Neon Arcade Funk', genre: 'Funk', bpm: 116, part: 'music-funk', loopSec: 33.103 },
  { id: 'eurobeat', title: 'Turbo Eurobeat', genre: 'Eurobeat', bpm: 158, part: 'music-eurobeat', loopSec: 24.304 },
  { id: 'swing', title: 'Midnight Jazz Swing', genre: 'Jazz', bpm: 126, part: 'music-swing', loopSec: 30.476 },
];

export function nextEnabledTrackId(currentId, disabledTracks = [], genre = 'Alle', dir = 1, extraTracks = []) {
  const disabled = new Set(Array.isArray(disabledTracks) ? disabledTracks : []);
  const allTracks = Array.isArray(extraTracks) && extraTracks.length ? [...TRACKS, ...extraTracks] : TRACKS;
  const genrePool = allTracks.filter((t) => genre === 'Alle' || t.genre === genre);
  const searchOrder = genrePool.some((t) => !disabled.has(t.id)) ? genrePool : allTracks;
  if (!searchOrder.some((t) => !disabled.has(t.id))) return null;
  const startIdx = searchOrder.findIndex((t) => t.id === currentId);
  const base = startIdx < 0 ? (dir > 0 ? -1 : 0) : startIdx;
  for (let step = 1; step <= searchOrder.length; step++) {
    const idx = (base + dir * step + searchOrder.length * 2) % searchOrder.length;
    if (!disabled.has(searchOrder[idx].id)) return searchOrder[idx].id;
  }
  return null;
}

export function prevEnabledTrackId(currentId, disabledTracks = [], genre = 'Alle', extraTracks = []) {
  return nextEnabledTrackId(currentId, disabledTracks, genre, -1, extraTracks);
}

function createAudio() {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let comp = null;
  let verbSend = null;
  let noiseBuf = null;
  let musicGain = null;
  const trackRaw = new Map();
  const trackBuffers = new Map();
  const trackDecoding = new Set();
  let activeTrackId = 'techno-nova';
  let playingTrackId = null;
  let musicSrc = null;
  let musicTimer = null;
  let trackEndTimer = null;
  let autoAdvance = true;
  let onAutoNextCb = null;
  let sfxOn = true;
  let musicOn = true;
  let sfxVol = 0.85;
  let musicVol = 0.72;
  let getStateFn = null;
  let duckUntil = 0;

  function makeImpulse(ac, duration = 0.34, decay = 4.2) {
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (ac.sampleRate * 0.008)));
        const raw = (Math.random() * 2 - 1) * env;
        lp += (raw - lp) * 0.36;
        data[i] = lp;
      }
    }
    return buf;
  }

  function makeNoise(ac, dur = 0.6) {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;
      master = ctx.createGain();
      master.gain.value = 0.94;
      master.connect(comp);
      comp.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxOn ? sfxVol : 0.0001;
      sfxGain.connect(master);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 220;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 4800;
      const conv = ctx.createConvolver();
      conv.buffer = makeImpulse(ctx, 0.34, 4.0);
      verbSend = ctx.createGain();
      verbSend.gain.value = 0.22;
      verbSend.connect(hp);
      hp.connect(lp);
      lp.connect(conv);
      conv.connect(sfxGain);

      noiseBuf = makeNoise(ctx, 0.6);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.0001;
      musicGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    ensureTrackReady(activeTrackId);
    return ctx;
  }

  function ensureTrackReady(id) {
    if (!ctx || !trackRaw.has(id)) return;
    if (trackBuffers.has(id)) {
      if (id === activeTrackId && playingTrackId !== id) spawnMusicLoop(id);
      return;
    }
    if (trackDecoding.has(id)) return;
    trackDecoding.add(id);
    const { buf } = trackRaw.get(id);
    ctx.decodeAudioData(buf.slice(0))
      .then((decoded) => {
        trackBuffers.set(id, decoded);
        trackDecoding.delete(id);
        if (id === activeTrackId) spawnMusicLoop(id);
      })
      .catch(() => { trackDecoding.delete(id); });
  }

  function clearTrackEndTimer() {
    if (trackEndTimer) { clearTimeout(trackEndTimer); trackEndTimer = null; }
  }

  function spawnMusicLoop(id) {
    if (!ctx) return;
    clearTrackEndTimer();
    if (!id) {
      if (musicSrc) { try { musicSrc.stop(); } catch {} musicSrc = null; }
      playingTrackId = null;
      return;
    }
    const decoded = trackBuffers.get(id);
    const entry = trackRaw.get(id);
    if (!decoded) return;
    if (musicSrc) { try { musicSrc.stop(); } catch {} musicSrc = null; }
    const src = ctx.createBufferSource();
    src.buffer = decoded;
    src.loop = true;
    const isFullCustom = !entry?.loopSec || entry.loopSec <= 0;
    const pad = isFullCustom ? 0 : 0.025;
    const loopLen = isFullCustom
      ? Math.max(0.5, decoded.duration)
      : Math.min(Math.max(1, decoded.duration - pad * 2), entry.loopSec);
    src.loopStart = pad;
    src.loopEnd = Math.min(decoded.duration, pad + loopLen);
    src.connect(musicGain);
    src.start(0, pad);
    musicSrc = src;
    playingTrackId = id;
    if (autoAdvance && onAutoNextCb && !isFullCustom) {
      trackEndTimer = setTimeout(() => {
        if (autoAdvance && activeTrackId === id && playingTrackId === id) onAutoNextCb?.();
      }, Math.max(8000, Math.round(loopLen * 2000)));
    }
    updateMusicMix();
  }

  function updateMusicMix() {
    if (!ctx || !musicGain) return;
    const g = getStateFn ? getStateFn() : null;
    const hasTrack = Boolean(activeTrackId);
    const playing = hasTrack && musicOn && ctx.state === 'running' && (!g || (g.started && !g.paused && !g.gameOver && !g.tilted));
    const ducked = ctx.currentTime < duckUntil;
    const base = musicVol * 0.48;
    const target = !hasTrack || !musicOn || musicVol <= 0.001 ? 0.0001 : playing ? (ducked ? base * 0.42 : base) : base * 0.28;
    musicGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    if (musicSrc && g) {
      const rate = g.supernova ? 1.06 : g.multiball ? 1.03 : 1.0;
      musicSrc.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.25);
    }
  }

  function duck(sec = 0.7) {
    if (!ctx) return;
    duckUntil = Math.max(duckUntil, ctx.currentTime + sec);
    updateMusicMix();
  }

  // Warm filtered oscillator voice (never raw harsh square/sawtooth!)
  function voice(freq, dur, {
    type = 'triangle', vol = 0.1, slideTo = null, delay = 0,
    attack = 0.006, cutoff = 2600, q = 1.0, wet = 0.25,
  } = {}) {
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), now + dur);

    const flt = ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, now);
    flt.Q.value = q;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(flt);
    flt.connect(gain);
    gain.connect(sfxGain || master);
    if (wet > 0 && verbSend) {
      const send = ac.createGain();
      send.gain.value = wet;
      gain.connect(send);
      send.connect(verbSend);
    }
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  // Filtered mechanical noise burst (solenoid clacks, rubber thumps, rail whoosh)
  function burst(dur, { vol = 0.08, freq = 1400, q = 1.4, type = 'bandpass', delay = 0, slideTo = null, wet = 0.08 } = {}) {
    const ac = ensure();
    if (!ac || !noiseBuf) return;
    const now = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, now);
    if (slideTo) flt.frequency.exponentialRampToValueAtTime(Math.max(60, slideTo), now + dur);
    flt.Q.value = q;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(sfxGain || master);
    if (wet > 0 && verbSend) {
      const send = ac.createGain();
      send.gain.value = wet;
      gain.connect(send);
      send.connect(verbSend);
    }
    src.start(now, Math.random() * 0.2, dur + 0.03);
  }

  // Lush warm chime / brass fanfare chord helper
  function chord(notes, { step = 0.055, dur = 0.34, vol = 0.075, type = 'triangle', cutoff = 2800, wet = 0.55 } = {}) {
    notes.forEach((f, i) => {
      voice(f, dur, { type, vol, cutoff, delay: i * step, wet });
      voice(f * 2, dur * 0.65, { type: 'sine', vol: vol * 0.32, cutoff: 4200, delay: i * step, wet: wet * 1.1 });
    });
  }

  function playEvent(ev) {
    if (!sfxOn) return;
    switch (ev.type) {
      case 'flipperUp':
        // Authentic Williams solenoid clack + deep cabinet coil thwack
        burst(0.022, { vol: 0.16, freq: 1450, q: 1.6, wet: 0.06 });
        burst(0.010, { vol: 0.09, freq: 3800, q: 2.2, wet: 0.02 });
        voice(88, 0.052, { type: 'triangle', vol: 0.22, slideTo: 34, cutoff: 420, wet: 0.04 });
        break;
      case 'flipperDown':
        burst(0.016, { vol: 0.075, freq: 920, q: 1.4, wet: 0.03 });
        voice(68, 0.035, { type: 'sine', vol: 0.1, slideTo: 32, cutoff: 260, wet: 0 });
        break;
      case 'flipperHit':
        burst(0.024, { vol: 0.14, freq: 2100, q: 1.2, wet: 0.08 });
        voice(175, 0.055, { type: 'triangle', vol: 0.18, slideTo: 72, cutoff: 750, wet: 0.05 });
        break;
      case 'bumper': {
        const bells = [659.25, 830.61, 987.77]; // E5, G#5, B5
        const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
        const f = ev.chain > 1 ? 523.25 * Math.pow(2, scale[Math.min(scale.length, ev.chain) - 1] / 12) : bells[(ev.id || 0) % bells.length];
        voice(142, 0.095, { type: 'sine', vol: 0.32, slideTo: 42, cutoff: 520, wet: 0.08 });
        burst(0.024, { vol: 0.16, freq: 1900, q: 1.8, wet: 0.14 });
        voice(f, 0.24, { type: 'triangle', vol: 0.09, cutoff: 3200, wet: 0.45 });
        voice(f * 1.5, 0.14, { type: 'sine', vol: 0.04, cutoff: 3800, wet: 0.5 });
        break;
      }
      case 'sling':
        voice(170, 0.085, { type: 'triangle', vol: 0.26, slideTo: 52, cutoff: 620, wet: 0.07 });
        burst(0.04, { vol: 0.16, freq: 1850, q: 1.3, wet: 0.1 });
        break;
      case 'ramp':
        duck(0.65);
        chord([523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.048, dur: 0.34, vol: 0.065, cutoff: 3400, wet: 0.65 });
        burst(0.36, { vol: 0.05, freq: 1100, slideTo: 4200, q: 2.2, wet: 0.4 });
        break;
      case 'target':
        burst(0.020, { vol: 0.13, freq: 2400, q: 1.6, wet: 0.08 });
        voice(587.33, 0.11, { type: 'triangle', vol: 0.09, slideTo: 880, cutoff: 2600, wet: 0.28 });
        break;
      case 'bankComplete':
        duck(0.7);
        chord([523.25, 659.25, 783.99, 1046.5], { step: 0.055, dur: 0.42, vol: 0.08, cutoff: 3000, wet: 0.6 });
        break;
      case 'rival':
        duck(0.8);
        chord([659.25, 830.61, 987.77, 1318.5], { step: 0.05, dur: 0.5, vol: 0.09, cutoff: 3600, wet: 0.65 });
        break;
      case 'missionStart':
        duck(1.0);
        chord([293.66, 369.99, 440, 587.33, 739.99], { step: 0.07, dur: 0.55, vol: 0.085, type: 'sawtooth', cutoff: 1450, wet: 0.65 });
        break;
      case 'missionClear':
        duck(1.1);
        chord([523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.06, dur: 0.55, vol: 0.09, cutoff: 3200, wet: 0.7 });
        break;
      case 'missionFail':
        duck(0.7);
        chord([329.63, 277.18, 220], { step: 0.11, dur: 0.36, vol: 0.085, cutoff: 1400, wet: 0.45 });
        break;
      case 'supernova':
        duck(1.5);
        chord([261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.055, dur: 0.75, vol: 0.085, type: 'sawtooth', cutoff: 1900, wet: 0.8 });
        voice(65, 0.45, { type: 'sine', vol: 0.25, slideTo: 36, cutoff: 260, wet: 0.2 });
        break;
      case 'lane':
        voice(880, 0.2, { type: 'sine', vol: 0.075, slideTo: 987.77, cutoff: 3800, wet: 0.45 });
        voice(1318.5, 0.14, { type: 'sine', vol: 0.032, wet: 0.5 });
        break;
      case 'laneShift':
        burst(0.010, { vol: 0.03, freq: 3400, q: 3.0, wet: 0 });
        break;
      case 'spinner':
        burst(0.015, { vol: 0.065, freq: 3200, q: 2.6, wet: 0.06 });
        voice(1046.5, 0.04, { type: 'sine', vol: 0.028, slideTo: 1320, wet: 0.15 });
        break;
      case 'multiplier':
        duck(0.65);
        chord([440, 554.37, 659.25, 880], { step: 0.065, dur: 0.4, vol: 0.08, cutoff: 2800, wet: 0.55 });
        break;
      case 'skillShot':
        duck(0.9);
        chord([587.33, 739.99, 880, 1174.66], { step: 0.065, dur: 0.5, vol: 0.085, cutoff: 3200, wet: 0.65 });
        break;
      case 'plunger':
        // Authentic spring twang + steel shooter lane launch
        burst(0.11, { vol: 0.13, freq: 720, slideTo: 2400, q: 1.5, wet: 0.15 });
        voice(102, 0.19, { type: 'triangle', vol: 0.18, slideTo: 290, cutoff: 950, wet: 0.12 });
        break;
      case 'saucer':
        voice(196, 0.24, { type: 'sine', vol: 0.11, slideTo: 494, cutoff: 1400, wet: 0.35 });
        burst(0.03, { vol: 0.08, freq: 1100, q: 2.0, wet: 0.1 });
        break;
      case 'saucerKick':
        voice(145, 0.09, { type: 'sine', vol: 0.24, slideTo: 48, cutoff: 420, wet: 0.08 });
        burst(0.045, { vol: 0.15, freq: 1350, q: 1.5, wet: 0.1 });
        break;
      case 'lockLit':
        duck(0.65);
        chord([392, 493.88, 587.33], { step: 0.08, dur: 0.42, vol: 0.08, cutoff: 2600, wet: 0.55 });
        break;
      case 'lock':
        duck(0.9);
        chord([261.63, 392, 523.25, 659.25], { step: 0.075, dur: 0.55, vol: 0.085, type: 'sawtooth', cutoff: 1550, wet: 0.65 });
        break;
      case 'multiball':
        duck(1.2);
        chord([261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5], { step: 0.06, dur: 0.62, vol: 0.085, type: 'sawtooth', cutoff: 1750, wet: 0.72 });
        break;
      case 'jackpot':
        duck(1.1);
        chord([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], { step: 0.055, dur: 0.55, vol: 0.085, cutoff: 3400, wet: 0.75 });
        break;
      case 'kickback':
        voice(130, 0.16, { type: 'triangle', vol: 0.2, slideTo: 520, cutoff: 1600, wet: 0.22 });
        burst(0.06, { vol: 0.12, freq: 1400, slideTo: 2900, q: 1.5, wet: 0.14 });
        break;
      case 'ballSave':
        chord([440, 587.33, 880], { step: 0.07, dur: 0.36, vol: 0.08, cutoff: 2800, wet: 0.5 });
        break;
      case 'extraBall':
        duck(1.0);
        chord([523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.07, dur: 0.5, vol: 0.085, cutoff: 3200, wet: 0.65 });
        break;
      case 'combo':
        voice(587.33 + (ev.count || 2) * 90, 0.18, { type: 'triangle', vol: 0.08, slideTo: 880 + (ev.count || 2) * 90, cutoff: 3000, wet: 0.45 });
        break;
      case 'nudge':
        burst(0.075, { vol: 0.2, freq: 240, type: 'lowpass', q: 1.1, wet: 0.06 });
        voice(74, 0.085, { type: 'sine', vol: 0.18, slideTo: 36, cutoff: 220, wet: 0 });
        break;
      case 'danger':
        voice(170, 0.16, { type: 'triangle', vol: 0.11, slideTo: 120, cutoff: 600, wet: 0.2 });
        break;
      case 'tilt':
        duck(1.0);
        voice(108, 0.62, { type: 'sawtooth', vol: 0.11, slideTo: 58, cutoff: 420, wet: 0.3 });
        break;
      case 'tiltRecover':
        burst(0.024, { vol: 0.12, freq: 1800, q: 1.8, wet: 0.08 });
        chord([440, 554.37, 659.25], { step: 0.045, dur: 0.24, vol: 0.075, cutoff: 3000, wet: 0.45 });
        break;
      case 'fireRing':
        duck(0.75);
        burst(0.42, { vol: 0.22, freq: 420, slideTo: 1850, q: 1.1, type: 'bandpass', wet: 0.45 });
        chord([293.66, 440, 587.33, 880], { step: 0.045, dur: 0.42, vol: 0.08, type: 'sawtooth', cutoff: 2100, wet: 0.55 });
        break;
      case 'drain':
        voice(240, 0.34, { type: 'triangle', vol: 0.11, slideTo: 78, cutoff: 820, wet: 0.32 });
        break;
      case 'bonusTick': {
        const pitch = 523.25 * Math.pow(2, ((ev.step || 1) % 10) / 10);
        voice(pitch, 0.055, { type: 'triangle', vol: 0.065, slideTo: pitch * 1.08, cutoff: 3600, wet: 0.28 });
        break;
      }
      case 'bonusComplete':
        duck(0.75);
        chord([523.25, 659.25, 783.99, 1046.5], { step: 0.05, dur: 0.46, vol: 0.095, cutoff: 3400, wet: 0.65 });
        break;
      case 'gameOver':
        duck(1.2);
        chord([392, 349.23, 329.63, 261.63], { step: 0.14, dur: 0.55, vol: 0.085, cutoff: 1700, wet: 0.6 });
        break;
    }
  }

  function startMusic(getState) {
    getStateFn = getState;
    if (musicTimer) return;
    musicTimer = setInterval(updateMusicMix, 180);
  }

  return {
    unlock: ensure,
    registerTrack(id, buf, loopSec = null) {
      trackRaw.set(id, { buf, loopSec });
      trackBuffers.delete(id);
      if (ctx && id === activeTrackId) ensureTrackReady(id);
    },
    unregisterTrack(id) {
      trackRaw.delete(id);
      trackBuffers.delete(id);
      trackDecoding.delete(id);
      if (playingTrackId === id) {
        clearTrackEndTimer();
        if (musicSrc) { try { musicSrc.stop(); } catch {} musicSrc = null; }
        playingTrackId = null;
      }
      if (activeTrackId === id) activeTrackId = null;
    },
    async decodeCustom(buf) {
      const ac = ensure();
      if (!ac) return false;
      try {
        await ac.decodeAudioData(buf.slice(0));
        return true;
      } catch {
        return false;
      }
    },
    selectTrack(id) {
      activeTrackId = id || null;
      if (!activeTrackId) {
        clearTrackEndTimer();
        if (musicSrc) { try { musicSrc.stop(); } catch {} musicSrc = null; }
        playingTrackId = null;
        updateMusicMix();
        return;
      }
      if (ctx) ensureTrackReady(activeTrackId);
    },
    getActiveTrackId: () => activeTrackId,
    setAutoAdvance(v) {
      autoAdvance = Boolean(v);
      if (!autoAdvance) clearTrackEndTimer();
      else if (playingTrackId && onAutoNextCb) spawnMusicLoop(playingTrackId);
    },
    onAutoNext(cb) { onAutoNextCb = typeof cb === 'function' ? cb : null; },
    playEvent,
    previewSfx() {
      if (!sfxOn || sfxVol <= 0.001) return;
      voice(659.25, 0.09, { type: 'triangle', vol: 0.14, cutoff: 2800, wet: 0.25 });
    },
    startMusic,
    setSfx(v) {
      sfxOn = Boolean(v);
      if (ctx && sfxGain) sfxGain.gain.setTargetAtTime(sfxOn ? sfxVol : 0.0001, ctx.currentTime, 0.03);
    },
    setMusic(v) { musicOn = Boolean(v); updateMusicMix(); },
    setSfxVolume(v) {
      sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
      if (ctx && sfxGain && sfxOn) sfxGain.gain.setTargetAtTime(Math.max(0.0001, sfxVol), ctx.currentTime, 0.03);
    },
    setMusicVolume(v) {
      musicVol = Math.max(0, Math.min(1, Number(v) || 0));
      updateMusicMix();
    },
    isSfx: () => sfxOn,
    isMusic: () => musicOn,
    getSfxVolume: () => sfxVol,
    getMusicVolume: () => musicVol,
    close() {
      clearTrackEndTimer();
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      if (musicSrc) { try { musicSrc.stop(); } catch {} musicSrc = null; }
      playingTrackId = null;
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    },
  };
}

// ============================================================================
// True 128x32 Amber LED Dot-Matrix Display (5x7 bitmap font)
// ============================================================================

const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const DMD_W = 128;
const DMD_H = 32;
const dmdBuffer = new Uint8Array(DMD_W * DMD_H);

function dmdClear() { dmdBuffer.fill(0); }
function dmdPixel(x, y, val = 3) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || ix >= DMD_W || iy < 0 || iy >= DMD_H) return;
  const idx = iy * DMD_W + ix;
  if (val > dmdBuffer[idx]) dmdBuffer[idx] = val;
}
function dmdText(text, cx, topY, scale = 1, bright = 3, align = 'center') {
  const s = String(text).toUpperCase();
  const charW = 6 * scale;
  const totalW = s.length * charW - scale;
  let startX = align === 'left' ? cx : align === 'right' ? cx - totalW : cx - Math.floor(totalW / 2);
  for (let i = 0; i < s.length; i++) {
    const glyph = FONT_5X7[s[i]] || FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) dmdPixel(startX + c * scale + sx, topY + r * scale + sy, bright);
          }
        }
      }
    }
    startX += charW;
  }
}

function drawDmd(ctx, game, highScore, rival = null) {
  dmdClear();
  const scoreStr = String(game.score).padStart(8, '0');
  const multStr = `${MULT_LEVELS[game.multiplierIdx]}X`;
  const showingBanner = game.bannerTimer > 0 || !game.started || game.gameOver || game.paused;

  if (showingBanner) {
    const title = game.paused ? 'PAUSED' : game.banner || 'NOVA DRIVE';
    const sub = game.paused ? scoreStr : game.bannerSub || `HI ${String(highScore).padStart(8, '0')}`;
    const pulse = !game.started || Math.sin(game.time * 14) > -0.3;
    dmdText(title.slice(0, 14), 64, 5, title.length <= 10 ? 2 : 1, pulse ? 3 : 2);
    dmdText(sub.slice(0, 20), 64, 22, 1, 3);
  } else if (game.activeMission && Math.floor(game.time * 0.9) % 2 === 1) {
    const m = game.activeMission;
    dmdText(m.name.slice(0, 20), 64, 3, 1, 3);
    dmdText(`${m.hint} ${m.shotsLeft}`, 64, 13, 1, 2);
    const frac = Math.max(0, Math.min(1, m.timer / m.maxTimer));
    const fillW = Math.round(108 * frac);
    for (let x = 10; x < 118; x++) {
      dmdPixel(x, 25, 1);
      dmdPixel(x, 28, 1);
      if (x - 10 < fillW) {
        dmdPixel(x, 26, 3);
        dmdPixel(x, 27, 3);
      }
    }
  } else {
    const cfg = getTable(game.tableId);
    if (game.hurryUpTimer > 0 && Math.floor(game.time * 4) % 2 === 0) {
      dmdText('HURRY-UP!', 3, 2, 1, 3, 'left');
      dmdText(`${Math.round(game.hurryUpValue / 1000)}K`, 125, 2, 1, 3, 'right');
    } else if (cfg.mode === 'race') {
      dmdText(`POS ${game.racePos}`, 3, 2, 1, 2, 'left');
      dmdText(`${game.speedKmh}KMH`, 64, 2, 1, 3, 'center');
      dmdText(game.supernova ? 'RED!' : `G${game.gear}`, 125, 2, 1, game.supernova ? 3 : 2, 'right');
    } else if (cfg.mode === 'stunt') {
      const lit = game.fireRingsLit.filter(Boolean).length;
      dmdText(`RINGS ${lit}/3`, 3, 2, 1, 3, 'left');
      dmdText(game.supernova ? 'MEGA!' : `STUNT ${game.stuntRank}X`, 125, 2, 1, game.supernova ? 3 : 2, 'right');
    } else if (cfg.mode === 'crypt') {
      const done = game.missionsCompleted.filter(Boolean).length;
      if (game.magnetTimer > 0) {
        dmdText('BLOOD MAGNET!', 64, 2, 1, 3, 'center');
      } else {
        dmdText(`SEALS ${done}/5`, 3, 2, 1, 2, 'left');
        dmdText(game.supernova ? 'MOON!' : `${game.clockHour}:00`, 125, 2, 1, game.supernova ? 3 : 2, 'right');
      }
    } else {
      dmdText(`B${game.ballNumber}/${game.totalBalls}`, 3, 2, 1, 2, 'left');
      dmdText(`M:${multStr}`, 40, 2, 1, 2, 'left');
      dmdText(
        game.supernova ? 'NOVA!' : game.multiball ? 'MULTI' : `L:${game.locksCount}/3`,
        125, 2, 1, game.multiball || game.supernova ? 3 : 2, 'right',
      );
    }
    dmdText(scoreStr, 64, 10, 2, 3);
    if (rival?.next) dmdText(`${rival.next.name} -${(rival.next.score - game.score).toLocaleString('en-US')}`, 64, 25, 1, 2);
    else dmdText(rival ? 'YOU LEAD!' : `HI ${String(highScore).padStart(8, '0')}`, 64, 25, 1, 2);
  }
  // Big moments: the panel flashes once, rays burst from the middle.
  if (game.dmdFx > 0) {
    const age = 1 - game.dmdFx;
    // One short flash only: quick flicker can harm sensitive players.
    if (age < 0.12) for (let i = 0; i < dmdBuffer.length; i++) dmdBuffer[i] = 3 - dmdBuffer[i];
    for (let k = 0; k < 22; k++) {
      const a = k * 2.399;
      const d = 14 + age * (60 + (k % 5) * 12);
      for (let tail = 0; tail < 5; tail++) dmdPixel(Math.round(64 + Math.cos(a) * (d - tail)), Math.round(16 + Math.sin(a) * (d - tail) * 0.55), tail < 2 ? 3 : 2);
    }
  }

  ctx.fillStyle = '#0d0601';
  ctx.fillRect(0, 0, 512, 128);
  const colors = ['#241104', '#9c4c08', '#ff8c12', '#ffdc6b'];
  for (let y = 0; y < DMD_H; y++) {
    for (let x = 0; x < DMD_W; x++) {
      const v = dmdBuffer[y * DMD_W + x];
      ctx.fillStyle = colors[v];
      ctx.beginPath();
      ctx.arc(x * 4 + 2, y * 4 + 2, v === 0 ? 1.15 : v === 3 ? 1.55 : 1.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ============================================================================
// Layered Hardware-Over-Artwork Renderer (bespoke Nano Banana playfield!)
// ============================================================================

function drawStandoff(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.arc(x + 1.5, y + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5edff';
  ctx.strokeStyle = '#4e608e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#253152';
  ctx.beginPath();
  ctx.arc(x, y, 1.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlastic(ctx, pts, gradColors, accent, standoffs) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
  g.addColorStop(0, gradColors[0]);
  g.addColorStop(1, gradColors[1]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(pts[0][0] - 20, pts[0][1]);
  ctx.lineTo(pts[0][0] + 22, pts[0][1]);
  ctx.lineTo(pts[2][0] - 12, pts[2][1] + 20);
  ctx.lineTo(pts[2][0] - 54, pts[2][1] + 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  for (const [sx, sy] of standoffs) drawStandoff(ctx, sx, sy);
}

function renderBackdropCanvas(artBitmap, tableCfg = TABLES[0]) {
  const G = tableCfg.geometry;
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);

  // Fill outer frame with brushed arcade cabinet side wood/metal sheen
  const cabBg = ctx.createLinearGradient(0, 0, W, 0);
  cabBg.addColorStop(0, '#1c2444');
  cabBg.addColorStop(0.05, '#0b0e1e');
  cabBg.addColorStop(0.5, '#070914');
  cabBg.addColorStop(0.95, '#0b0e1e');
  cabBg.addColorStop(1, '#1c2444');
  ctx.fillStyle = cabBg;
  ctx.fillRect(0, 0, W, H);

  // Clip painted artwork inside the table dome arch
  ctx.save();
  ctx.beginPath();
  const arch = archPoints(242, 200, 224, 182, Math.PI, Math.PI * 2, 32);
  ctx.moveTo(18, H);
  ctx.lineTo(18, 200);
  for (const [x, y] of arch) ctx.lineTo(x, y);
  ctx.lineTo(466, H);
  ctx.closePath();
  ctx.clip();

  if (artBitmap) {
    // Draw bespoke hand-painted playfield edge-to-edge on tall H=1160 canvas!
    ctx.drawImage(artBitmap, 18, 18, 448, H - 38);
    // Subtle dark vignette around edges for hardware contrast
    const vig = ctx.createRadialGradient(225, H * 0.48, 140, 225, H * 0.49, 540);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,7,18,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(18, 18, 448, H - 18);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#19194a');
    bg.addColorStop(0.5, '#28174f');
    bg.addColorStop(1, '#090b1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Darkened shooter lane track with calibrated SKILL gauge (label clear of coils)
  ctx.fillStyle = 'rgba(4,6,18,0.72)';
  ctx.fillRect(SHOOTER_X, 236, 466 - SHOOTER_X, H - 236);
  for (let g = 0; g <= 10; g++) {
    const gy = SHOOTER_REST_Y + R + g * 5.2;
    const isSkill = g === 7 || g === 8;
    ctx.strokeStyle = isSkill ? '#ffd670' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = isSkill ? 2.4 : 1;
    ctx.beginPath();
    ctx.moveTo(SHOOTER_X + 2, gy);
    ctx.lineTo(SHOOTER_X + (isSkill ? 9 : 6), gy);
    ctx.moveTo(466 - 2, gy);
    ctx.lineTo(466 - (isSkill ? 9 : 6), gy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,14,28,0.92)';
  ctx.fillRect(SHOOTER_X + 4, SHOOTER_FLOOR_Y + 3, 26, 11);
  ctx.fillStyle = '#ffd670';
  ctx.font = '900 7px ui-monospace,monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SKILL', SHOOTER_CENTER, SHOOTER_FLOOR_Y + 11);
  ctx.restore();

  // Translucent 3D acrylic table plastics mounted on standoffs
  for (const pl of G.plastics) drawPlastic(ctx, pl.pts, pl.colors, pl.accent, pl.standoffs);

  // Clean crisp painted labels with subtle pill backings so they pop over artwork
  const drawPillLabel = (text, x, y, color) => {
    ctx.save();
    ctx.font = '900 7.5px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = 'rgba(6,9,22,0.82)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 6, w, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  };
  for (const [txt, lx, ly, lcol] of G.labels) drawPillLabel(txt, lx, ly, lcol);

  // Brushed chrome/steel rails with cast drop shadows
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of G.segments) {
    if (seg.tag === 'sling' || seg.tag === 'sling-back' || seg.tag === 'apron') continue;
    ctx.strokeStyle = 'rgba(0,0,0,0.58)';
    ctx.lineWidth = seg.tag === 'rail' || seg.tag === 'wall' ? 8.5 : 6.5;
    ctx.beginPath();
    ctx.moveTo(seg.x1 + 1.5, seg.y1 + 2.8);
    ctx.lineTo(seg.x2 + 1.5, seg.y2 + 2.8);
    ctx.stroke();

    ctx.strokeStyle = seg.tag === 'inlane' ? '#4de5ff' : seg.tag === 'funnel' ? '#ffd670' : '#95addf';
    ctx.lineWidth = seg.tag === 'rail' || seg.tag === 'wall' ? 5.2 : 4.2;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }

  // Painted steel lower apron with per-table theme & mini rule cards
  const aY = 736 + G.DY;
  const aBot = 858 + G.DY;
  const apronGrad = ctx.createLinearGradient(0, aY, 0, H);
  if (G.apronTheme === 'racing') {
    apronGrad.addColorStop(0, '#441a33');
    apronGrad.addColorStop(0.45, '#1a0c1b');
    apronGrad.addColorStop(1, '#09040b');
  } else if (G.apronTheme === 'moto') {
    apronGrad.addColorStop(0, '#4d1e0c');
    apronGrad.addColorStop(0.45, '#1e0d08');
    apronGrad.addColorStop(1, '#090504');
  } else if (G.apronTheme === 'gothic') {
    apronGrad.addColorStop(0, '#2c131d');
    apronGrad.addColorStop(0.5, '#120b14');
    apronGrad.addColorStop(1, '#060408');
  } else {
    apronGrad.addColorStop(0, '#2e385e');
    apronGrad.addColorStop(0.5, '#12172c');
    apronGrad.addColorStop(1, '#070a15');
  }
  ctx.fillStyle = apronGrad;
  ctx.beginPath();
  ctx.moveTo(18, aY); ctx.lineTo(162, aBot); ctx.lineTo(162, H); ctx.lineTo(18, H); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(SHOOTER_X, aY); ctx.lineTo(288, aBot); ctx.lineTo(288, H); ctx.lineTo(SHOOTER_X, H); ctx.closePath();
  ctx.fill();

  // Checkered / hazard stripes for Turbo & Motocross aprons
  if (G.apronTheme === 'racing' || G.apronTheme === 'moto') {
    ctx.fillStyle = G.apronTheme === 'moto' ? 'rgba(255,208,56,0.28)' : 'rgba(255,123,41,0.28)';
    for (let k = 0; k < 6; k++) {
      ctx.fillRect(22 + k * 14, aY + 60 + (k % 2) * 8, 12, 8);
      ctx.fillRect(344 + k * 14, aY + 60 + ((k + 1) % 2) * 8, 12, 8);
    }
  }

  // Apron trim (per-table color!)
  ctx.strokeStyle = G.apronTheme === 'racing' ? '#ff7b29' : G.apronTheme === 'moto' ? '#ffd038' : G.apronTheme === 'gothic' ? '#ff4265' : '#ffd670';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, aY); ctx.lineTo(162, aBot);
  ctx.moveTo(SHOOTER_X, aY); ctx.lineTo(288, aBot);
  ctx.stroke();

  // Mini instruction cards
  ctx.save();
  ctx.translate(26, 816 + G.DY);
  ctx.fillStyle = 'rgba(10,14,28,0.92)';
  ctx.strokeStyle = '#6c85c4';
  ctx.lineWidth = 1.2;
  ctx.fillRect(0, 0, 88, 56);
  ctx.strokeRect(0, 0, 88, 56);
  ctx.fillStyle = tableCfg.accent3;
  ctx.font = '900 7.2px ui-monospace,monospace';
  ctx.fillText(tableCfg.name.slice(0, 14), 5, 11);
  ctx.fillStyle = '#d2e0ff';
  ctx.font = '700 6.2px ui-monospace,monospace';
  if (G.cardLeft && G.cardLeft.length >= 4) {
    ctx.fillText(G.cardLeft[0], 5, 22);
    ctx.fillText(G.cardLeft[1], 5, 31);
    ctx.fillText(G.cardLeft[2], 5, 41);
    ctx.fillStyle = tableCfg.accent2;
    ctx.fillText(G.cardLeft[3], 5, 50);
  } else {
    ctx.fillText('HIT ' + tableCfg.saucerLabel + ' SAUCER', 5, 22);
    ctx.fillText('TO START 1-5', 5, 31);
    ctx.fillText('ALL 5 LIGHT', 5, 41);
    ctx.fillStyle = tableCfg.accent2;
    ctx.fillText(tableCfg.wizardName.slice(0, 13), 5, 50);
  }
  ctx.restore();

  ctx.save();
  ctx.translate(336, 816 + G.DY);
  ctx.fillStyle = 'rgba(10,14,28,0.92)';
  ctx.strokeStyle = '#6c85c4';
  ctx.lineWidth = 1.2;
  ctx.fillRect(0, 0, 88, 56);
  ctx.strokeRect(0, 0, 88, 56);
  ctx.fillStyle = tableCfg.accent;
  ctx.font = '900 7.5px ui-monospace,monospace';
  ctx.fillText('MULTIBALL', 5, 11);
  ctx.fillStyle = '#d2e0ff';
  ctx.font = '700 6.2px ui-monospace,monospace';
  ctx.fillText(G.cardRight[0], 5, 22);
  ctx.fillText(G.cardRight[1], 5, 31);
  ctx.fillText(G.cardRight[2], 5, 41);
  ctx.fillStyle = '#3ee58d';
  ctx.fillText(G.cardRight[3], 5, 50);
  ctx.restore();

  return c;
}

function drawShotArrow(ctx, x, y, angle, lit, color, pulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14 + pulse * 10;
  }
  ctx.fillStyle = lit ? color : 'rgba(15,22,48,0.55)';
  ctx.strokeStyle = lit ? '#ffffff' : 'rgba(190,210,255,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(10, 6);
  ctx.lineTo(4, 6);
  ctx.lineTo(4, 13);
  ctx.lineTo(-4, 13);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawInsert(ctx, x, y, r, label, lit, color = '#ffd670', pulse = 0) {
  ctx.save();
  if (lit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 2, x, y, r * (2.2 + pulse * 0.5));
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = lit ? color : 'rgba(16,22,46,0.72)';
  ctx.strokeStyle = lit ? '#ffffff' : 'rgba(155,180,235,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (label) {
    ctx.fillStyle = lit ? '#160b00' : '#c6d6ff';
    ctx.font = '900 9px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
  }
  ctx.restore();
}

function drawFlipper(ctx, f, angle) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(angle);

  ctx.save();
  ctx.translate(2, 5);
  ctx.fillStyle = 'rgba(0,0,0,.58)';
  ctx.beginPath();
  ctx.arc(0, 0, f.rBase, Math.PI / 2, -Math.PI / 2);
  ctx.arc(f.length, 0, f.rTip, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ff2f73';
  ctx.beginPath();
  ctx.arc(0, 0, f.rBase, Math.PI / 2, -Math.PI / 2);
  ctx.arc(f.length, 0, f.rTip, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(0, -f.rBase, 0, f.rBase);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#e2ebff');
  grad.addColorStop(1, '#6880b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, f.rBase - 2.8, Math.PI / 2, -Math.PI / 2);
  ctx.arc(f.length, 0, f.rTip - 2.1, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffaa22';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(f.length - 6, 0);
  ctx.stroke();

  ctx.fillStyle = '#0e162e';
  ctx.beginPath();
  ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dbe6ff';
  ctx.beginPath();
  ctx.arc(-1, -1, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWireformRamp(ctx, game, cfg) {
  const G = cfg.geometry;
  if (!G.ramps || !G.ramps.length) return;
  for (const ramp of G.ramps) {
    const pts = ramp.path;
    const accent = ramp.color || cfg.accent2;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(0,0,0,0.48)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + 5, pts[0][1] + 9);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + 5, pts[i][1] + 9);
    ctx.stroke();

    const deckColor = game.rampFlash > 0.1 || game.activeMission?.id === 1
      ? 'rgba(255,71,163,0.32)'
      : ramp.id === 1 ? 'rgba(0,240,255,0.18)' : 'rgba(255,140,40,0.16)';
    ctx.strokeStyle = deckColor;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();

    for (const offset of [-8.5, 8.5]) {
      ctx.strokeStyle = ramp.id === 1 ? '#6cd4eb' : '#96a8cf';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[Math.min(pts.length - 1, i + 1)];
        const dx = p1[0] - p0[0];
        const dy = p1[1] - p0[1];
        const len = Math.hypot(dx, dy) || 1;
        const rx = pts[i][0] + (-dy / len) * offset;
        const ry = pts[i][1] + (dx / len) * offset;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(ramp.gate.x, ramp.gate.y);
    ctx.strokeStyle = game.rampFlash > 0.1 ? '#ffd670' : accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 19, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();

    // Animated LED energy chase along ramp rails
    const chaseSpeed = game.rampFlash > 0.1 || game.feverTimer > 0 || game.activeMission?.id === 1 ? 5.2 : 2.1;
    const chaseCount = 5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < chaseCount; k++) {
      const f = ((game.time * chaseSpeed + k / chaseCount) % 1) * (pts.length - 1);
      const idx = Math.floor(f);
      const frac = f - idx;
      const p0 = pts[idx];
      const p1 = pts[Math.min(pts.length - 1, idx + 1)];
      const lx = p0[0] + (p1[0] - p0[0]) * frac;
      const ly = p0[1] + (p1[1] - p0[1]) * frac;
      const lg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 9);
      lg.addColorStop(0, '#ffffff');
      lg.addColorStop(0.4, game.feverTimer > 0 ? '#ffd670' : accent);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }
}

function drawBall(ctx, ball, game) {
  const scale = ball.rampActive ? 1.18 : 1;
  const r = R * scale;
  const shadowOff = ball.rampActive ? 11 : 3.5;
  const speed = Math.hypot(ball.vx || 0, ball.vy || 0);
  const trailColor = game.supernova || game.feverTimer > 0
    ? '#ffd670'
    : game.multiball || game.comboCount >= 2
      ? '#ff47a3'
      : '#39e5ff';

  if (ball.trail.length > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const f = (i + 1) / ball.trail.length;
      const tr = (pt.elevated ? R * 0.95 : R * 0.85) * (0.35 + f * 0.72);
      const boost = Math.min(1, 0.35 + speed / 680);
      ctx.globalAlpha = f * f * 0.55 * boost;
      ctx.fillStyle = trailColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, tr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dynamic under-ball glow halo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowR = r * (1.85 + Math.min(0.9, speed / 700));
  const halo = ctx.createRadialGradient(ball.x, ball.y, r * 0.25, ball.x, ball.y, glowR);
  halo.addColorStop(0, trailColor);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = game.supernova || game.feverTimer > 0 ? 0.52 : 0.28;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.arc(ball.x + shadowOff * 0.7, ball.y + shadowOff, r, 0, Math.PI * 2);
  ctx.fill();

  const bg = ctx.createRadialGradient(ball.x - r * 0.36, ball.y - r * 0.36, 1.4, ball.x, ball.y, r);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.45, '#e8f1ff');
  bg.addColorStop(0.82, '#6d82b5');
  bg.addColorStop(1, '#1b2442');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Shows on the table where the next shot has to go: light running from the
// flippers to the target and a ring around it.
function drawGoalShots(ctx, game, G, cfg, t) {
  const goal = currentGoal(game);
  const spots = [];
  const middle = (list) => [list.reduce((sum, o) => sum + (o.x ?? (o.x1 + o.x2) / 2), 0) / list.length, list.reduce((sum, o) => sum + (o.y ?? (o.y1 + o.y2) / 2), 0) / list.length];
  for (const name of goal.shots) {
    const id = Number(name.at(-1));
    if (name.startsWith('ramp')) spots.push([G.ramps[id].gate.x, G.ramps[id].gate.y, 27]);
    else if (name.startsWith('orbit')) spots.push([G.spinners[id].cx, G.spinners[id].cy + 26, 20]);
    else if (name.startsWith('ring')) spots.push([G.fireRings[id].x, G.fireRings[id].y, G.fireRings[id].r + 8]);
    else if (name === 'saucer') spots.push([G.saucer.x, G.saucer.y, G.saucer.r + 9]);
    else if (name === 'gate') spots.push([225, G.castleGate.y + 14, 34]);
    else if (name === 'bumpers') spots.push([...middle(G.bumpers), 70]);
    else if (name === 'bank') for (const bank of ['driv', 'ace']) spots.push([...middle(G.dropTargets.filter((d) => d.bank === bank)), 44]);
  }
  if (!spots.length) return;
  const color = goal.hurry ? '#ffd670' : game.supernova || game.multiball ? '#ffd670' : game.activeMission?.color || cfg.accent;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [x, y, r] of spots) {
    const beat = 0.5 + 0.5 * Math.sin(t * (goal.hurry ? 14 : 7));
    ctx.globalAlpha = 0.45 + beat * 0.45;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + beat * 5, 0, Math.PI * 2);
    ctx.stroke();
    const fromX = 225 + (225 - x) * 0.32;
    const fromY = 985;
    const length = Math.hypot(x - fromX, y - fromY);
    const dx = (x - fromX) / length;
    const dy = (y - fromY) / length;
    for (let d = (t * 260) % 62; d < length - r - 10; d += 62) {
      const cx = fromX + dx * d;
      const cy = fromY + dy * d;
      ctx.globalAlpha = Math.min(0.55, (d / length) * 0.7) / Math.sqrt(spots.length);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - dx * 9 - dy * 9, cy - dy * 9 + dx * 9);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - dx * 9 + dy * 9, cy - dy * 9 - dx * 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPlayfield(ctx, backdrop, game, fullView = false) {
  const cfg = getTable(game.tableId);
  const G = cfg.geometry;
  const viewH = fullView ? H : VIEW_H;
  const camY = fullView ? 0 : game.cameraY;
  ctx.clearRect(0, 0, W, viewH);
  ctx.save();
  ctx.translate(game.shakeX, -camY + game.shakeY);
  ctx.drawImage(backdrop, 0, 0, W, H);

  const attract = !game.started;
  const t = game.time;
  const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
  const m = game.activeMission;

  // Spinning Pentagram Turntable (Crypt of Shadows)
  if (G.turntable) {
    const tt = G.turntable;
    const hot = game.magnetTimer > 0 || game.supernova;
    ctx.save();
    ctx.translate(tt.x, tt.y);
    ctx.rotate(game.turntableAngle);
    ctx.fillStyle = hot ? 'rgba(68,14,42,0.72)' : 'rgba(18,16,34,0.74)';
    ctx.strokeStyle = hot ? '#ff4265' : '#2ef5a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, tt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 5-pointed rotating rune star
    ctx.strokeStyle = hot ? '#ffd670' : '#b366ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 5; k++) {
      const a = -Math.PI / 2 + ((k * 2) % 5) * ((Math.PI * 2) / 5);
      const px = Math.cos(a) * (tt.r - 8);
      const py = Math.sin(a) * (tt.r - 8);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // Directional arrows around rim
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.fillStyle = hot ? '#ff4265' : '#2ef5a0';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (tt.r - 3), Math.sin(a) * (tt.r - 3), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Blood Magnet Vortex (Crypt of Shadows)
  if (G.magnet) {
    const mg = G.magnet;
    const active = attract || game.magnetTimer > 0 || (game.supernova && Math.sin(t * 2.2) > 0);
    ctx.save();
    ctx.translate(mg.x, mg.y);
    if (active) {
      ctx.globalCompositeOperation = 'lighter';
      const spin = t * 4.5;
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k % 2 === 0 ? '#2ef5a0' : '#b366ff';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.3 + pulse * 0.25;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + k * 16, spin + k * 1.4, spin + k * 1.4 + Math.PI * 0.72);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.16 + pulse * 0.12;
      const vg = ctx.createRadialGradient(0, 0, 6, 0, 0, mg.r);
      vg.addColorStop(0, '#2ef5a0');
      vg.addColorStop(0.55, '#b366ff');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(0, 0, mg.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Destructible Iron Castle Gate (Crypt of Shadows)
  if (G.castleGate) {
    const cg = G.castleGate;
    ctx.save();
    // Stone tower bases
    for (const px of [cg.x1, cg.x2]) {
      ctx.fillStyle = '#332d42';
      ctx.strokeStyle = '#9aa0bd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, cg.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (!game.gateOpen) {
      const dmgFrac = 1 - game.gateHp / Math.max(1, game.gateMaxHp);
      ctx.strokeStyle = game.gateFlash > 0.15 ? '#ffffff' : dmgFrac > 0.5 ? '#ff4265' : '#9ba6c8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cg.x1, cg.y);
      ctx.lineTo(cg.x2, cg.y);
      ctx.stroke();
      // Portcullis iron crossbars
      for (let i = 1; i <= 5; i++) {
        const bx = cg.x1 + ((cg.x2 - cg.x1) * i) / 6;
        ctx.strokeStyle = '#1b1d2e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx, cg.y - 6);
        ctx.lineTo(bx, cg.y + 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd670';
      ctx.font = '900 7px ui-monospace,monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`GATE ${game.gateHp}/${game.gateMaxHp}`, 225, cg.y + 16);
    } else {
      ctx.fillStyle = '#2ef5a0';
      ctx.font = '900 7.5px ui-monospace,monospace';
      ctx.textAlign = 'center';
      ctx.fillText('OPEN!', 225, cg.y + 14);
    }
    ctx.restore();
  }

  if (!attract) drawGoalShots(ctx, game, G, cfg, t);

  // Dynamic mission-guiding shot arrows (only arrows defined for this table!)
  const goal = new Set(currentGoal(game).shots);
  const arrowSaucer = attract ? pulse > 0.5 : goal.has('saucer');
  const arrowRamp = attract ? Math.sin(t * 6 + 1) > 0 : goal.has('ramp0') || goal.has('ring0');
  const arrowRamp2 = attract ? Math.sin(t * 6 + 1) > 0 : goal.has('ramp1') || goal.has('ring2');
  const arrowOrbit = attract ? Math.sin(t * 6 + 2) > 0 : goal.has('orbit0');
  const arrowBump = attract ? pulse > 0.3 : goal.has('bumpers');
  const arrowBank = attract ? Math.sin(t * 6 + 3) > 0 : goal.has('bank');
  const arrowBash = attract ? pulse > 0.35 : goal.has('ring1');

  if (G.arrows.saucer) drawShotArrow(ctx, G.arrows.saucer[0], G.arrows.saucer[1], G.arrows.saucer[2], arrowSaucer, game.supernova ? '#ffd670' : game.lockLit ? cfg.accent2 : cfg.accent, pulse);
  if (G.arrows.ramp) drawShotArrow(ctx, G.arrows.ramp[0], G.arrows.ramp[1], G.arrows.ramp[2], arrowRamp, cfg.accent, pulse);
  if (G.arrows.ramp2) drawShotArrow(ctx, G.arrows.ramp2[0], G.arrows.ramp2[1], G.arrows.ramp2[2], arrowRamp2, cfg.accent2, pulse);
  if (G.arrows.orbit) drawShotArrow(ctx, G.arrows.orbit[0], G.arrows.orbit[1], G.arrows.orbit[2], arrowOrbit, cfg.accent, pulse);
  if (G.arrows.orbit2) drawShotArrow(ctx, G.arrows.orbit2[0], G.arrows.orbit2[1], G.arrows.orbit2[2], arrowOrbit, cfg.accent2, pulse);
  if (G.arrows.bump) drawShotArrow(ctx, G.arrows.bump[0], G.arrows.bump[1], G.arrows.bump[2], arrowBump, cfg.accent, pulse);
  if (G.arrows.bank) drawShotArrow(ctx, G.arrows.bank[0], G.arrows.bank[1], G.arrows.bank[2], arrowBank, cfg.accent3, pulse);
  if (G.arrows.bash) drawShotArrow(ctx, G.arrows.bash[0], G.arrows.bash[1], G.arrows.bash[2], arrowBash, '#2ef5a0', pulse);

  // Distinct per-table center dial (mission arc / live Speedometer / Midnight Clock / Stunt Fire Rings)
  if (G.centerDial === 'stunt') {
    const cx = 225, cy = 876;
    const litCount = game.fireRingsLit.filter(Boolean).length;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(20,8,4,0.88)';
    ctx.strokeStyle = game.supernova ? '#ffd038' : '#ff6a1a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 3 miniature fire ring status arcs
    for (let i = 0; i < 3; i++) {
      const a0 = -Math.PI / 2 + i * ((Math.PI * 2) / 3) + 0.14;
      const a1 = -Math.PI / 2 + (i + 1) * ((Math.PI * 2) / 3) - 0.14;
      const lit = game.fireRingsLit[i] || game.supernova || (attract && Math.floor(t * 4) % 3 === i);
      ctx.strokeStyle = lit ? '#ffd038' : 'rgba(255,106,26,0.32)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(0, 0, 33, a0, a1);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd038';
    ctx.font = '900 10px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(game.supernova ? 'MEGA!' : `${litCount}/3`, 0, -2);
    ctx.fillStyle = '#ff9e52';
    ctx.font = '800 7px ui-monospace,monospace';
    ctx.fillText(`STUNT ${game.stuntRank}X`, 0, 12);
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const [sx, sy] = G.missionCoords[i];
      const done = game.missionsCompleted[i];
      drawInsert(ctx, sx, sy, 10.5, cfg.missions[i].code, done || (attract && Math.floor(t * 5) % 5 === i) || game.supernova, done ? '#ffd038' : cfg.missions[i].color, pulse);
    }
  } else if (G.centerDial === 'speedo') {
    const cx = 225, cy = 626 + G.DY;
    const kmh = attract ? 120 + Math.round((0.5 + 0.5 * Math.sin(t * 2.2)) * 240) : game.speedKmh;
    const frac = Math.max(0, Math.min(1, (kmh - 120) / 240));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(10,6,20,0.86)';
    ctx.strokeStyle = '#ff7b29';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 48, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // RPM/Speed arc
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 38, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();
    ctx.strokeStyle = frac > 0.78 ? '#ff2f92' : frac > 0.45 ? '#ffd670' : '#00f0ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 38, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * frac));
    ctx.stroke();
    // Needle
    const na = Math.PI * (0.85 + 1.3 * frac);
    ctx.strokeStyle = '#ff2f92';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(na) * 32, Math.sin(na) * 32);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 10px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${kmh}`, 0, -8);
    ctx.fillStyle = '#ffd670';
    ctx.font = '800 6.5px ui-monospace,monospace';
    ctx.fillText(`G${game.gear} · P${game.racePos}`, 0, 10);
    ctx.restore();
    // Checkered P7..P1 LED strip right above speedo
    for (let i = 0; i < 5; i++) {
      const done = game.missionsCompleted[i];
      const lx = 155 + i * 35;
      drawInsert(ctx, lx, 558 + G.DY, 10.5, cfg.missions[i].code, done || (attract && Math.floor(t * 5) % 5 === i) || game.supernova, done ? '#3ee58d' : cfg.missions[i].color, pulse);
    }
  } else if (G.centerDial === 'clock') {
    const cx = 225, cy = 616 + G.DY;
    const sealsDone = game.missionsCompleted.filter(Boolean).length;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(12,6,18,0.88)';
    ctx.strokeStyle = game.supernova ? '#ff4265' : '#b366ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const roman = ['XII', 'I', 'II', 'III', 'IV', 'V'];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const done = i === 0 ? game.supernova : game.missionsCompleted[i - 1];
      ctx.fillStyle = done ? '#2ef5a0' : '#b9a6d4';
      ctx.font = '800 7.5px ui-serif,serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(roman[i], Math.cos(a) * 32, Math.sin(a) * 32);
    }
    // Clock hand advancing from 7:00 toward XII
    const ha = -Math.PI / 2 + ((sealsDone + (game.supernova ? 1 : 0)) / 5) * Math.PI * 2;
    ctx.strokeStyle = '#ff4265';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ha) * 23, Math.sin(ha) * 23);
    ctx.stroke();
    ctx.fillStyle = '#ffd670';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Classic 5-Star Mission Arc (Nova Drive)
    for (let i = 0; i < 5; i++) {
      const [sx, sy] = G.missionCoords[i];
      const done = game.missionsCompleted[i];
      const active = m?.id === i;
      const lit = done || (active && pulse > 0.35) || (attract && Math.floor(t * 5) % 5 === i) || game.supernova;
      drawInsert(ctx, sx, sy, 12, cfg.missions[i].code, lit, done ? '#3ee58d' : cfg.missions[i].color, pulse);
    }
    // Multiplier row
    MULT_LEVELS.slice(1).forEach((mv, idx) => {
      const x = 171 + idx * 36;
      const y = 636 + G.DY;
      const lit = attract ? Math.floor(t * 5) % 4 === idx : game.multiplierIdx >= idx + 1;
      drawInsert(ctx, x, y, 12.5, `${mv}X`, lit, '#ffaa22', pulse);
    });
  }

  // Blazing Animated Fire Rings (Nitro Motocross)
  for (const ring of G.fireRings) {
    const lit = game.fireRingsLit[ring.id] || game.supernova;
    const fl = game.fireRingsFlash[ring.id] || 0;
    const rr = ring.r + fl * 6;
    ctx.save();
    ctx.translate(ring.x, ring.y);
    // Fiery outer glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(0, 0, rr * 0.4, 0, 0, rr * 2.05);
    fg.addColorStop(0, lit ? '#ffd038' : ring.color);
    fg.addColorStop(0.55, lit ? 'rgba(255,106,26,0.55)' : 'rgba(255,80,20,0.28)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = lit ? 0.88 : 0.52 + pulse * 0.16;
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, 0, rr * 2.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Roaring flickering flame tongues around the hoop!
    const tongues = 16;
    for (let k = 0; k < tongues; k++) {
      const a = (k * Math.PI * 2) / tongues + Math.sin(t * 8 + k) * 0.08;
      const flicker = 0.65 + 0.35 * Math.sin(t * (14 + (k % 5) * 3) + k * 2.1 + ring.id);
      const len = (lit ? 16 : 11) * flicker + fl * 10;
      const bx = Math.cos(a) * rr;
      const by = Math.sin(a) * rr;
      const tx = Math.cos(a) * (rr + len);
      const ty = Math.sin(a) * (rr + len);
      const px = -Math.sin(a) * 5.2;
      const py = Math.cos(a) * 5.2;
      ctx.fillStyle = k % 2 === 0 ? (lit ? '#fff2a6' : '#ffd038') : '#ff4d1a';
      ctx.beginPath();
      ctx.moveTo(bx + px, by + py);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx - px, by - py);
      ctx.closePath();
      ctx.fill();
    }
    // Steel burning hoop
    ctx.strokeStyle = lit ? '#ffffff' : '#ffd038';
    ctx.lineWidth = lit ? 5.5 : 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = lit ? '#fff8cc' : '#ffd038';
    ctx.font = '900 7.5px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lit ? 'LIT!' : ring.label, 0, rr + 14);
    ctx.restore();
  }

  // Ball Save & Kickback inserts
  const saveLit = attract
    ? Math.sin(t * 5) > 0
    : game.ballSaveTimer > 0 && (game.ballSaveTimer > 3 || Math.sin(t * 16) > 0);
  drawInsert(ctx, 225, 694 + G.DY, 15, 'SAVE', saveLit, '#3ee58d', pulse);
  drawInsert(
    ctx, G.kickback.x, G.kickback.y, 13, 'KICK',
    game.kickbackLit || game.kickbackFlash > 0.1 || (attract && Math.sin(t * 3) > 0),
    '#3ee58d', pulse,
  );

  // Mission / Lock Saucer
  const s = G.saucer;
  ctx.save();
  if (game.lockLit || game.multiball || game.supernova || !m || game.saucerFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r * 2.3);
    sg.addColorStop(0, game.supernova ? '#ffd670' : game.lockLit ? cfg.accent2 : cfg.accent);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.globalAlpha = 0.55 + pulse * 0.25;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#070b18';
  ctx.strokeStyle = game.saucerFlash > 0.2 ? '#fff' : game.supernova ? '#ffd670' : game.lockLit ? cfg.accent2 : cfg.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = game.supernova ? '#ffd670' : '#ffffff';
  ctx.font = '800 7.2px ui-monospace,monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.supernova ? 'SUPER' : game.multiball ? 'JACK' : game.lockLit ? 'LOCK' : cfg.saucerLabel.slice(0, 6), s.x, s.y + 3);
  ctx.restore();

  // One-way gates
  ctx.strokeStyle = 'rgba(255,214,112,.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(G.oneWayGate.x1, G.oneWayGate.y1);
  ctx.lineTo(G.oneWayGate.x2, G.oneWayGate.y2);
  ctx.moveTo(G.topLeftDiverter.x1, G.topLeftDiverter.y1);
  ctx.lineTo(G.topLeftDiverter.x2, G.topLeftDiverter.y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbit Spinners (supports 1 or 2+ spinners!)
  for (const sp of G.spinners) {
    const ang = game.spinnerAngles[sp.id] || 0;
    const vel = game.spinnerVels[sp.id] || 0;
    ctx.save();
    ctx.translate(sp.cx, sp.cy);
    const scaleY = Math.max(0.18, Math.abs(Math.cos(ang)));
    ctx.fillStyle = Math.abs(vel) > 1 ? '#ffd670' : '#e4eeff';
    ctx.fillRect(-18, -5 * scaleY, 36, 10 * scaleY);
    ctx.strokeStyle = sp.id === 1 ? cfg.accent : cfg.accent2;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-18, -5 * scaleY, 36, 10 * scaleY);
    ctx.restore();
  }

  // Drop Targets
  for (const dtgt of G.dropTargets) {
    const down = dtgt.bank === 'driv' ? game.drivDown[dtgt.bankIdx] : game.aceDown[dtgt.bankIdx];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = down ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = down ? 5 : 11;
    ctx.beginPath();
    ctx.moveTo(dtgt.x1 + 1, dtgt.y1 + 2);
    ctx.lineTo(dtgt.x2 + 1, dtgt.y2 + 2);
    ctx.stroke();
    ctx.strokeStyle = down ? 'rgba(255,255,255,0.16)' : dtgt.color;
    ctx.lineWidth = down ? 3 : 8.5;
    ctx.beginPath();
    ctx.moveTo(dtgt.x1, dtgt.y1);
    ctx.lineTo(dtgt.x2, dtgt.y2);
    ctx.stroke();
    if (!down) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dtgt.x1, dtgt.y1);
      ctx.lineTo(dtgt.x2, dtgt.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bash Toy: Armored Skull (Crypt) OR Flaming Pyro Barrel (Nitro Motocross)
  if (G.bashToy) {
    const bt = G.bashToy;
    const isPyro = cfg.mode === 'stunt';
    const fl = game.bashFlash;
    const br = bt.r + fl * 5;
    const segDone = game.bashHits % bt.hitsPerSeal;
    ctx.save();
    ctx.translate(bt.x, bt.y);
    if (fl > 0.05 || attract) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, br * 2.1);
      sg.addColorStop(0, isPyro ? '#ffd038' : fl > 0.2 ? '#ff4265' : '#2ef5a0');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.globalAlpha = fl > 0.05 ? 0.85 : 0.34 + pulse * 0.16;
      ctx.beginPath();
      ctx.arc(0, 0, br * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Segmented seal / fuse ring
    for (let k = 0; k < bt.hitsPerSeal; k++) {
      const a0 = -Math.PI / 2 + (k * Math.PI * 2) / bt.hitsPerSeal + 0.12;
      const a1 = -Math.PI / 2 + ((k + 1) * Math.PI * 2) / bt.hitsPerSeal - 0.12;
      ctx.strokeStyle = k < segDone || fl > 0.2 ? (isPyro ? '#ffd038' : '#2ef5a0') : (isPyro ? 'rgba(255,106,26,0.45)' : 'rgba(179,102,255,0.45)');
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, br + 6, a0, a1);
      ctx.stroke();
    }
    if (isPyro) {
      // Steel hazard-striped Pyro Nitro Barrel cap
      const bg = ctx.createRadialGradient(-5, -6, 2, 0, 0, br);
      bg.addColorStop(0, fl > 0.2 ? '#ffffff' : '#ffae42');
      bg.addColorStop(0.55, '#c93312');
      bg.addColorStop(1, '#3b0e05');
      ctx.fillStyle = bg;
      ctx.strokeStyle = fl > 0.2 ? '#ffffff' : '#ffd038';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd038';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7, 2);
      ctx.lineTo(2, 2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, -1);
      ctx.lineTo(-2, -1);
      ctx.closePath();
      ctx.fill();
    } else {
      // Dark armored skull medallion
      const skg = ctx.createRadialGradient(-6, -8, 2, 0, 0, br);
      skg.addColorStop(0, fl > 0.2 ? '#ffffff' : '#dce6f5');
      skg.addColorStop(0.55, '#3b425c');
      skg.addColorStop(1, '#121320');
      ctx.fillStyle = skg;
      ctx.strokeStyle = fl > 0.2 ? '#ff4265' : '#2ef5a0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing eye sockets
      ctx.fillStyle = fl > 0.15 ? '#ff4265' : '#2ef5a0';
      ctx.beginPath();
      ctx.arc(-8.5, -4, 4.6, 0, Math.PI * 2);
      ctx.arc(8.5, -4, 4.6, 0, Math.PI * 2);
      ctx.fill();
      // Nose + jaw bars
      ctx.fillStyle = '#0d0e1a';
      ctx.beginPath();
      ctx.moveTo(0, 1); ctx.lineTo(-3.2, 6); ctx.lineTo(3.2, 6); ctx.closePath();
      ctx.fill();
      for (let tx = -7.5; tx <= 7.5; tx += 5) {
        ctx.fillStyle = '#dbe6ff';
        ctx.fillRect(tx - 1.5, 10, 3, 6.5);
      }
    }
    ctx.restore();
  }

  // Pop Bumpers
  for (const bump of G.bumpers) {
    const flash = game.bumperFlash[bump.id];
    const br = bump.r + flash * 4.5;
    ctx.save();
    if (flash > 0.05 || (attract && Math.floor(t * 6) % Math.max(1, G.bumpers.length) === bump.id)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createRadialGradient(bump.x, bump.y, 4, bump.x, bump.y, br * 2.3);
      bg.addColorStop(0, bump.color);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(bump.x, bump.y, br * 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.arc(bump.x + 2, bump.y + 4, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash > 0.2 ? '#ffffff' : bump.color;
    ctx.beginPath();
    ctx.arc(bump.x, bump.y, br, 0, Math.PI * 2);
    ctx.fill();
    const cap = ctx.createRadialGradient(bump.x - 5, bump.y - 6, 2, bump.x, bump.y, br - 4);
    cap.addColorStop(0, '#ffffff');
    cap.addColorStop(0.55, '#2b396b');
    cap.addColorStop(1, '#0e1530');
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(bump.x, bump.y, br - 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bump.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(bump.x, bump.y, br - 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = flash > 0.2 ? '#ffe08a' : '#fff';
    ctx.beginPath();
    ctx.arc(bump.x, bump.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Illustrated slingshots with taut white rubbers & standoffs (0, 1, or 2!)
  G.slings.forEach((tri, idx) => {
    const fl = game.slingFlash[idx];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.58)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(tri[0][0], tri[0][1]);
    ctx.lineTo(tri[1][0], tri[1][1]);
    ctx.lineTo(tri[2][0], tri[2][1]);
    ctx.closePath();
    const sg = ctx.createLinearGradient(tri[0][0], tri[0][1], tri[2][0], tri[2][1]);
    sg.addColorStop(0, fl > 0.15 ? '#ffe08a' : idx === 0 ? cfg.accent : cfg.accent2);
    sg.addColorStop(1, fl > 0.15 ? cfg.accent2 : '#1b2048');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = fl > 0.15 ? '#ffffff' : '#ffebcc';
    ctx.lineWidth = 4.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    for (const [px, py] of tri) drawStandoff(ctx, px, py);
  });

  // Gargoyle Kick-Posts (Crypt of Shadows — replace slingshots!)
  for (const gp of G.gargoylePosts) {
    const fl = game.gargoyleFlash[gp.id] || 0;
    const gr = gp.r + fl * 4;
    ctx.save();
    ctx.translate(gp.x, gp.y);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(2, 4, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fl > 0.15 ? '#ffffff' : '#2b243b';
    ctx.strokeStyle = fl > 0.15 ? '#ffd670' : gp.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing inner eyes
    ctx.fillStyle = gp.color;
    ctx.beginPath();
    ctx.arc(-5, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Mystery Kickout Hole (instant random arcade prizes!)
  if (G.mysteryHole) {
    const mh = G.mysteryHole;
    ctx.save();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mg = ctx.createRadialGradient(mh.x, mh.y, 2, mh.x, mh.y, mh.r * 2.2);
    mg.addColorStop(0, mh.color);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.globalAlpha = 0.45 + pulse * 0.35 + game.mysteryFlash * 0.3;
    ctx.beginPath();
    ctx.arc(mh.x, mh.y, mh.r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#080b18';
    ctx.strokeStyle = game.mysteryFlash > 0.2 ? '#ffffff' : mh.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(mh.x, mh.y, mh.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = mh.color;
    ctx.font = '900 12px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', mh.x, mh.y + 0.5);
    ctx.restore();
  }

  // Glowing Standup Targets
  for (const st of G.standupTargets) {
    const lit = game.standupLit[st.id];
    const fl = game.standupFlash[st.id] || 0;
    ctx.save();
    ctx.lineCap = 'round';
    if (lit || fl > 0.1 || attract) {
      ctx.shadowColor = st.color;
      ctx.shadowBlur = lit ? 14 : fl > 0.1 ? 18 : 6;
    }
    ctx.strokeStyle = fl > 0.2 ? '#ffffff' : lit ? '#ffd670' : st.color;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(st.x1, st.y1);
    ctx.lineTo(st.x2, st.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(st.x1, st.y1);
    ctx.lineTo(st.x2, st.y2);
    ctx.stroke();
    ctx.restore();
  }

  // Rollover lanes (supports 2, 3, or 4 lanes)
  for (const lane of G.rollovers) {
    const lit = attract
      ? Math.floor(t * 4) % G.rollovers.length === lane.id
      : game.lanes[lane.id] || ((game.skillShotTimer > 0 || !game.balls.some((b) => b.inPlay)) && lane.id === game.skillShotLane && pulse > 0.3);
    const col = (game.skillShotTimer > 0 || !game.balls.some((b) => b.inPlay)) && lane.id === game.skillShotLane ? '#ffd670' : cfg.accent;
    drawInsert(ctx, lane.x, lane.y, lane.r - 1, lane.label, lit, col, pulse);
  }

  // Center Saver / Necromancer Shield Post (visually retracts on TILT!)
  if (G.centerPost) {
    const cp = G.centerPost;
    const up = !game.tilted && (cp.alwaysUp || game.centerPostTimer > 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, up ? cp.r + 1 : cp.r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = up ? (cp.alwaysUp ? '#ff7b29' : '#2ef5a0') : 'rgba(18,22,40,0.45)';
    ctx.fill();
    ctx.strokeStyle = up ? '#ffffff' : game.tilted ? '#ff3355' : 'rgba(160,180,220,0.35)';
    ctx.lineWidth = up ? 2.4 : 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Captive Ball Nitro Channel (Turbo Overdrive)
  if (G.captiveBall) {
    const cb = G.captiveBall;
    ctx.save();
    // Glowing Nitro target pad at top of channel
    ctx.fillStyle = game.captiveFlash > 0.15 ? '#ffffff' : '#ff7b29';
    ctx.fillRect(cb.x - 11, cb.targetY - 4, 22, 7);
    // Shiny captive steel ball
    const bg = ctx.createRadialGradient(cb.x - 3.5, game.captiveY - 3.5, 1.2, cb.x, game.captiveY, cb.r);
    bg.addColorStop(0, '#fff5dd');
    bg.addColorStop(0.5, '#ffaa44');
    bg.addColorStop(1, '#4a1b00');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cb.x, game.captiveY, cb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd670';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // Physical spring plunger
  const headY = plungerHeadY(game);
  ctx.save();
  ctx.strokeStyle = '#d3dff9';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  const coils = 8;
  const springBottom = SHOOTER_FLOOR_Y - 1;
  for (let i = 0; i <= coils; i++) {
    const cy = headY + 7 + ((springBottom - (headY + 7)) * i) / coils;
    const cx = SHOOTER_CENTER + (i % 2 === 0 ? -7.5 : 7.5);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  const capGrad = ctx.createLinearGradient(SHOOTER_CENTER - 11, headY, SHOOTER_CENTER + 11, headY);
  capGrad.addColorStop(0, '#c27800');
  capGrad.addColorStop(0.5, '#ffe699');
  capGrad.addColorStop(1, '#9e5c00');
  ctx.fillStyle = capGrad;
  ctx.fillRect(SHOOTER_CENTER - 11, headY, 22, 8);
  ctx.strokeStyle = '#261400';
  ctx.lineWidth = 1;
  ctx.strokeRect(SHOOTER_CENTER - 11, headY, 22, 8);

  if (game.started && !game.gameOver && game.balls.some((b) => !b.inPlay && b.x >= SHOOTER_X && Math.abs(b.y + R - headY) < 20)) {
    ctx.fillStyle = pulse > 0.35 ? '#ffd97d' : '#ff8c12';
    ctx.font = '900 8px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SPACE', SHOOTER_CENTER, headY - 38 - pulse * 4);
    ctx.fillText('▼', SHOOTER_CENTER, headY - 28 - pulse * 2);
  }
  ctx.restore();

  for (const p of G.posts) drawStandoff(ctx, p.x, p.y);
  for (let i = 0; i < G.flippers.length; i++) drawFlipper(ctx, G.flippers[i], game.flipperState[i].angle);
  for (const ball of game.balls) if (!ball.rampActive) drawBall(ctx, ball, game);

  drawWireformRamp(ctx, game, cfg);
  for (const ball of game.balls) if (ball.rampActive) drawBall(ctx, ball, game);

  // Expanding additive shockwave rings
  if (game.rings && game.rings.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const rg of game.rings) {
      const alpha = Math.max(0, rg.life / rg.maxLife);
      ctx.globalAlpha = alpha * 0.88;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, rg.width * alpha);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Velocity-aligned incandescent spark streaks with bright white core
  if (game.particles.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const p of game.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const tailX = p.x - p.vx * 0.036;
      const tailY = p.y - p.vy * 0.036;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo((tailX + p.x) * 0.5, (tailY + p.y) * 0.5);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const pop of game.popups) {
    const f = Math.max(0, pop.life / pop.maxLife);
    const bounce = f > 0.8 ? 1 + (1 - f) * 1.4 : 1;
    const sc = (pop.scale || 1) * bounce;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f * 1.4);
    ctx.translate(pop.x, pop.y);
    ctx.scale(sc, sc);
    ctx.font = '900 13px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = pop.color;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#070a18';
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }

  if (game.giDim > 0.01) {
    ctx.fillStyle = `rgba(4,6,18,${game.giDim})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (game.flasherAlpha > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = game.flasherAlpha * 0.32;
    const fg = ctx.createRadialGradient(225, 360, 12, 225, 360, 360);
    fg.addColorStop(0, game.flasherColor);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 4-corner volumetric cabinet flasher domes
  if (game.flasherDomes) {
    const corners = [[28, 120], [456, 120], [28, H - 180], [456, H - 180]];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    corners.forEach(([dx, dy], idx) => {
      const a = game.flasherDomes[idx] || 0;
      if (a <= 0.03) return;
      const dg = ctx.createRadialGradient(dx, dy, 4, dx, dy, 165);
      dg.addColorStop(0, '#ffffff');
      dg.addColorStop(0.22, game.flasherColor);
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = a * 0.42;
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(dx, dy, 165, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Pulsing golden neon frame during FEVER 2X / Supernova
  if (game.feverTimer > 0 || game.supernova) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = game.supernova ? '#ff47a3' : '#ffd670';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.25 + pulse * 0.35;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.restore();
  }

  ctx.restore();

  // Subtle diagonal glass sheen
  ctx.save();
  const glass = ctx.createLinearGradient(0, 0, W, VIEW_H * 0.6);
  glass.addColorStop(0, 'rgba(255,255,255,0.06)');
  glass.addColorStop(0.28, 'rgba(255,255,255,0.02)');
  glass.addColorStop(0.32, 'rgba(255,255,255,0)');
  glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, W, viewH);
  ctx.restore();

  // Live Playfield COMBO / FEVER 2X HUD badge
  if (game.comboCount >= 2 || game.feverTimer > 0) {
    const isFever = game.feverTimer > 0;
    const label = isFever ? `FEVER 2X · ${game.comboCount}X` : `COMBO ${game.comboCount}X`;
    const frac = isFever ? Math.min(1, game.feverTimer / 10) : Math.min(1, game.comboTimer / 5.5);
    ctx.save();
    ctx.translate(28, 18);
    ctx.fillStyle = 'rgba(8,10,24,0.88)';
    ctx.strokeStyle = isFever ? '#ffd670' : '#ff47a3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(0, 0, 126, 28, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isFever ? '#ffd670' : '#ff7ac0';
    ctx.font = '900 10.5px ui-monospace,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 63, 13.5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(8, 19, 110, 4);
    ctx.fillStyle = isFever ? '#ffd670' : '#39e5ff';
    ctx.fillRect(8, 19, Math.round(110 * frac), 4);
    ctx.restore();
  }
}

// ============================================================================
// Customizable Controls (default includes Left/Right Ctrl!)
// ============================================================================

export const DEFAULT_CONTROLS = {
  left: ['ControlLeft', 'ArrowLeft', 'ShiftLeft', 'KeyZ', 'KeyY'],
  right: ['ControlRight', 'ArrowRight', 'ShiftRight', 'KeyM', 'Slash'],
  plunger: ['Space', 'ArrowDown'],
  nudgeLeft: ['KeyA'],
  nudgeUp: ['ArrowUp'],
  nudgeRight: ['KeyD'],
};

const CONTROL_KEYS = ['left', 'right', 'plunger', 'nudgeLeft', 'nudgeUp', 'nudgeRight'];
const SAFE_KEY_CODE = /^[A-Za-z][A-Za-z0-9]{0,24}$/;

export function normalizeControls(raw) {
  const out = {};
  for (const action of CONTROL_KEYS) {
    const arr = Array.isArray(raw?.[action]) ? raw[action] : null;
    const valid = arr
      ? [...new Set(arr.filter((c) => typeof c === 'string' && SAFE_KEY_CODE.test(c)))].slice(0, 5)
      : [];
    out[action] = valid.length ? valid : [...DEFAULT_CONTROLS[action]];
  }
  return out;
}

export function bindControlKey(controls, action, code, { add = false } = {}) {
  const next = normalizeControls(controls);
  if (!CONTROL_KEYS.includes(action) || typeof code !== 'string' || !SAFE_KEY_CODE.test(code)) return next;
  // Remove conflicting bindings from other actions unless it would leave them empty
  for (const other of CONTROL_KEYS) {
    if (other === action) continue;
    const filtered = next[other].filter((c) => c !== code);
    if (filtered.length > 0) next[other] = filtered;
  }
  if (add) {
    if (!next[action].includes(code)) {
      next[action] = [...next[action], code].slice(0, 5);
    }
  } else {
    next[action] = [code];
  }
  return next;
}

export function formatKeyCode(code, lang = 'de') {
  const de = lang === 'de';
  const map = {
    ControlLeft: de ? 'Strg L' : 'Ctrl L',
    ControlRight: de ? 'Strg R' : 'Ctrl R',
    ShiftLeft: 'Shift L',
    ShiftRight: 'Shift R',
    AltLeft: 'Alt L',
    AltRight: 'Alt R',
    MetaLeft: 'Meta L',
    MetaRight: 'Meta R',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Space',
    Slash: '/',
    Backslash: '\\',
    Comma: ',',
    Period: '.',
    Semicolon: ';',
    Quote: "'",
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Enter: 'Enter',
    Tab: 'Tab',
  };
  if (Object.hasOwn(map, code)) return map[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return code;
}

// ============================================================================
// Highscore storage (optional host.files folder permission)
// ============================================================================

export const DEFAULT_SETTINGS = {
  musicVol: 0.72,
  sfxVol: 0.85,
  musicOn: true,
  sfxOn: true,
  camera: 'scroll',
  tableId: 'nova',
  trackId: 'techno-nova',
  disabledTracks: [],
  autoAdvance: true,
};

export function normalizeSettings(raw) {
  const clamp01 = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fb;
  };
  const validTrackIds = new Set(TRACKS.map((t) => t.id));
  const disabledTracks = Array.isArray(raw?.disabledTracks)
    ? [...new Set(raw.disabledTracks.filter((id) => validTrackIds.has(id)))]
    : [];
  const rawTrack = raw?.trackId;
  const trackId = rawTrack === null ? null : validTrackIds.has(rawTrack) ? rawTrack : DEFAULT_SETTINGS.trackId;
  return {
    musicVol: clamp01(raw?.musicVol, DEFAULT_SETTINGS.musicVol),
    sfxVol: clamp01(raw?.sfxVol, DEFAULT_SETTINGS.sfxVol),
    musicOn: typeof raw?.musicOn === 'boolean' ? raw.musicOn : DEFAULT_SETTINGS.musicOn,
    sfxOn: typeof raw?.sfxOn === 'boolean' ? raw.sfxOn : DEFAULT_SETTINGS.sfxOn,
    camera: raw?.camera === 'full' ? 'full' : 'scroll',
    tableId: TABLES.some((t) => t.id === raw?.tableId) ? raw.tableId : 'nova',
    trackId,
    disabledTracks,
    autoAdvance: typeof raw?.autoAdvance === 'boolean' ? raw.autoAdvance : DEFAULT_SETTINGS.autoAdvance,
  };
}

function cleanScores(raw, fallback) {
  if (!Array.isArray(raw)) return [...fallback];
  const valid = raw
    .filter((e) => e && typeof e.name === 'string' && Number.isFinite(e.score))
    .map((e) => ({
      name: e.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'AAA',
      score: Math.max(0, Math.round(e.score)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return valid.length ? valid : [...fallback];
}

// Medals of a table: gold, silver and bronze follow the built-in rivals.
export function medalsFor(tableId, entry) {
  const rivals = getTable(tableId).defaultScores;
  const best = entry?.best || 0;
  return [best >= rivals[3].score, best >= rivals[2].score, best >= rivals[0].score, (entry?.wizard || 0) > 0];
}
export function cleanProgress(raw) {
  const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
  return Object.fromEntries(TABLES.map((t) => [t.id, { best: count(raw?.[t.id]?.best), wizard: count(raw?.[t.id]?.wizard), games: count(raw?.[t.id]?.games) }]));
}
// The next name on the list above the running score, and the place reached so far.
export function rivalFor(scores, score) {
  const above = scores.filter((entry) => entry.score > score);
  return { next: above.at(-1) || null, place: above.length + 1 };
}

export function cleanAllScores(raw) {
  const out = {};
  if (Array.isArray(raw)) {
    // Migrate legacy single-table array cleanly into Nova Drive
    for (const t of TABLES) out[t.id] = t.id === 'nova' ? cleanScores(raw, t.defaultScores) : [...t.defaultScores];
    return out;
  }
  for (const t of TABLES) out[t.id] = cleanScores(raw?.[t.id], t.defaultScores);
  return out;
}

// ============================================================================
// Runtime entry points for K-LANI Desktop
// ============================================================================

let teardown = null;

export function stop() {
  teardown?.();
  teardown = null;
}

export async function start(screen, parts, host) {
  stop();
  host.translate?.(TRANSLATIONS);

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.append(style);

  const el = (tag, props = {}, ...children) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...children);
    return n;
  };

  let allScores = cleanAllScores(null);
  let progress = cleanProgress(null);
  let place = 6;
  let shownGoal = null;
  let controls = normalizeControls(DEFAULT_CONTROLS);
  let settings = normalizeSettings(DEFAULT_SETTINGS);
  const canPersist = Boolean(host?.files);
  if (canPersist) {
    try {
      const bytes = await host.files.read('highscores-2.json');
      allScores = cleanAllScores(JSON.parse(new TextDecoder().decode(bytes)));
    } catch { allScores = cleanAllScores(null); }
    try {
      progress = cleanProgress(JSON.parse(new TextDecoder().decode(await host.files.read('progress.json'))));
    } catch { /* first game */ }
    try {
      const cBytes = await host.files.read('controls.json');
      controls = normalizeControls(JSON.parse(new TextDecoder().decode(cBytes)));
    } catch { controls = normalizeControls(DEFAULT_CONTROLS); }
    try {
      const sBytes = await host.files.read('settings.json');
      settings = normalizeSettings(JSON.parse(new TextDecoder().decode(sBytes)));
    } catch { settings = normalizeSettings(DEFAULT_SETTINGS); }
  }

  const artBitmaps = new Map();
  const backdrops = new Map();
  const loadArtModule = async (url, fallbackUrl) => {
    const target = url || fallbackUrl;
    if (!target) return null;
    try {
      const mod = await import(target);
      if (typeof mod?.BASE64 === 'string') {
        const bin = atob(mod.BASE64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return await createImageBitmap(new Blob([bytes], { type: mod.MIME || 'image/webp' }));
      }
    } catch {
      try {
        const buf = await (await fetch(target)).arrayBuffer();
        return await createImageBitmap(new Blob([buf], { type: 'image/webp' }));
      } catch { return null; }
    }
    return null;
  };
  await Promise.all(TABLES.map(async (t) => {
    const bmp = await loadArtModule(parts?.[t.artPart], t.id === 'nova' ? parts?.art : null);
    if (bmp) artBitmaps.set(t.id, bmp);
  }));

  const getBackdrop = (tableId) => {
    if (!backdrops.has(tableId)) backdrops.set(tableId, renderBackdropCanvas(artBitmaps.get(tableId) || null, getTable(tableId)));
    return backdrops.get(tableId);
  };

  const audio = createAudio();
  audio.setMusicVolume(settings.musicVol);
  audio.setSfxVolume(settings.sfxVol);
  audio.setMusic(settings.musicOn);
  audio.setSfx(settings.sfxOn);
  audio.setAutoAdvance(settings.autoAdvance);

  await Promise.all(TRACKS.map(async (tr) => {
    const mUrl = parts?.[tr.part] || (tr.fallbackPart ? parts?.[tr.fallbackPart] : null);
    if (!mUrl) return;
    try {
      const mMod = await import(mUrl);
      if (typeof mMod?.BASE64 === 'string') {
        const bin = atob(mMod.BASE64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        audio.registerTrack(tr.id, bytes.buffer, tr.loopSec);
      }
    } catch { /* optional soundtrack */ }
  }));

  let selectedTableId = settings.tableId;
  let selectedGenre = 'Alle';
  let customTracks = [];
  const allTracks = () => [...TRACKS, ...customTracks];
  if (settings.trackId && settings.disabledTracks.includes(settings.trackId)) {
    settings.trackId = nextEnabledTrackId(settings.trackId, settings.disabledTracks, 'Alle', 1, customTracks);
  }
  audio.selectTrack(settings.trackId);
  let game = createGame({ started: false, tableId: selectedTableId });
  const input = defaultInput();
  let rafId = null;
  let lastTs = 0;
  let slow = 0;
  let touched = false;
  const buzz = (ms) => { if (touched) navigator.vibrate?.(ms); };
  let helpOpen = false;
  let controlsOpen = false;
  let audioOpen = false;
  let tablesOpen = false;
  let listening = null;
  let hsPromptOpen = false;
  let prevGamepads = { left: false, right: false, plunger: false, start: false };

  const currentScores = () => allScores[game.tableId] || [];
  const getTrackMeta = (id) => allTracks().find((t) => t.id === id) || null;
  const playTrack = (id, { silent = false } = {}) => {
    if (id && settings.disabledTracks.includes(id)) {
      settings.disabledTracks = settings.disabledTracks.filter((x) => x !== id);
    }
    const meta = getTrackMeta(id);
    settings.trackId = id || null;
    audio.selectTrack(settings.trackId);
    if (!silent && (!meta || !meta.custom)) saveSettings(true);
    if (audioOpen) renderOverlay();
  };
  const stepTrack = (dir = 1) => {
    const nxt = nextEnabledTrackId(settings.trackId, settings.disabledTracks, selectedGenre, dir, customTracks);
    playTrack(nxt);
  };
  audio.onAutoNext(() => {
    if (!settings.autoAdvance || !settings.musicOn) return;
    const enabledCount = allTracks().filter((t) => !settings.disabledTracks.includes(t.id)).length;
    if (enabledCount < 2) return;
    stepTrack(1);
  });

  const brandEl = el('span', { className: 'pb-brand', translate: 'no', textContent: getTable(selectedTableId).name });
  const newBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Spielen' });
  const tablesBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Tische' });
  const pauseBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Pause' });
  const skipBtn = el('button', { type: 'button', className: 'pb-btn', title: 'Nächster Track', textContent: '⏭' });
  skipBtn.setAttribute('aria-label', 'Nächster Track');
  const audioBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Audio' });
  const keysBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Tasten' });
  const helpBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Hilfe' });

  const header = el('header', { className: 'pb-head' }, brandEl, newBtn, tablesBtn, pauseBtn, skipBtn, audioBtn, keysBtn, helpBtn);

  const dmd = el('canvas', { className: 'pb-dmd', width: 512, height: 128 });
  const canvas = el('canvas', { className: 'pb-canvas', width: W, height: settings.camera === 'full' ? H : VIEW_H });
  const dmdCtx = dmd.getContext('2d');
  const ctx = canvas.getContext('2d');

  const missionBadges = Array.from({ length: 5 }, (_, i) =>
    el('span', { className: 'pb-star', translate: 'no', textContent: getTable(selectedTableId).missions[i].code }),
  );
  const missionBar = el('div', { className: 'pb-missions' }, ...missionBadges);

  const goalLine = el('div', { className: 'pb-goal' });
  goalLine.setAttribute('role', 'status');
  const overlay = el('div', { className: 'pb-overlay' });
  const cabinet = el(
    'div', { className: 'pb-cabinet' },
    el('div', { className: 'pb-dmd-wrap' }, dmd, goalLine, missionBar),
    el('div', { className: 'pb-canvas-wrap' }, canvas),
  );

  const padLeft = el('button', { type: 'button', className: 'pb-pad', textContent: '◀ Links' });
  const padNudge = el('button', { type: 'button', className: 'pb-pad', textContent: 'Rütteln' });
  const padPlunge = el('button', { type: 'button', className: 'pb-pad plunge', textContent: 'Abzug' });
  const padRight = el('button', { type: 'button', className: 'pb-pad', textContent: 'Rechts ▶' });
  const touchBar = el('div', { className: 'pb-touch' }, padLeft, padNudge, padPlunge, padRight);

  const statusText = el('span', {
    className: 'pb-status',
    textContent: canPersist
      ? 'Lokal gespeichert im Ordner „Pinball“.'
      : 'Highscores gelten in dieser Sitzung (Ordner nicht freigegeben).',
  });
  const langCode = () => host?.language || document.documentElement.lang || 'de';
  const formatActionKeys = (action, limit = 5) =>
    controls[action].slice(0, limit).map((c) => formatKeyCode(c, langCode())).join(' / ');
  const footerKeys = el('span', { translate: 'no' });
  const updateFooterKeys = () => {
    footerKeys.textContent = `${formatActionKeys('left', 2)} · ${formatActionKeys('right', 2)} · ${formatActionKeys('plunger', 1)}`;
  };
  updateFooterKeys();
  const foot = el('footer', { className: 'pb-foot' }, statusText, footerKeys);

  const root = el('div', { className: 'pb-root' }, header, el('div', { className: 'pb-stage' }, cabinet, touchBar, overlay), foot);
  screen.replaceChildren(root);

  function setStatus(text, kind = '') {
    statusText.textContent = text;
    statusText.className = `pb-status ${kind}`.trim();
  }

  async function saveScores() {
    if (!canPersist) return false;
    try {
      await host.files.write('highscores-2.json', new TextEncoder().encode(JSON.stringify(allScores, null, 2)), { replace: true });
      setStatus('Highscore lokal gespeichert.', 'ok');
      return true;
    } catch {
      setStatus('Speichern fehlgeschlagen.', 'bad');
      return false;
    }
  }

  async function saveProgress() {
    const entry = progress[game.tableId];
    entry.best = Math.max(entry.best, game.score);
    entry.wizard += game.wizardRuns;
    entry.games += 1;
    if (!canPersist) return;
    try {
      await host.files.write('progress.json', new TextEncoder().encode(JSON.stringify(progress, null, 2)), { replace: true });
    } catch { setStatus('Speichern fehlgeschlagen.', 'bad'); }
  }

  // The goal in words. Names and numbers are filled in after translating.
  function updateGoal() {
    const goal = currentGoal(game);
    if (shownGoal !== goal.text) {
      shownGoal = goal.text;
      goalLine.textContent = goal.text || 'Tisch wählen und losspielen';
    }
    goalLine.classList.toggle('hurry', Boolean(goal.hurry));
  }

  // Passing a name on the list is announced while playing.
  function updateRival() {
    const now = rivalFor(currentScores(), game.score);
    if (game.started && !game.gameOver && now.place < place) {
      const beaten = currentScores()[now.place - 1];
      showBanner(game, now.place === 1 ? 'NEW LEADER!' : `PLACE ${now.place}!`, beaten ? `${beaten.name} BEATEN` : '', 2.2);
      game.dmdFx = 1;
      audio.playEvent({ type: 'rival' });
    }
    if (game.started) place = Math.min(place, now.place);
    return now;
  }

  async function saveControls(msg = 'Tastenbelegung gespeichert.') {
    updateFooterKeys();
    if (!canPersist) return false;
    try {
      await host.files.write('controls.json', new TextEncoder().encode(JSON.stringify(controls, null, 2)), { replace: true });
      setStatus(msg, 'ok');
      return true;
    } catch {
      setStatus('Speichern fehlgeschlagen.', 'bad');
      return false;
    }
  }

  async function saveSettings(silent = false) {
    if (!canPersist) return false;
    try {
      await host.files.write('settings.json', new TextEncoder().encode(JSON.stringify(settings, null, 2)), { replace: true });
      if (!silent) setStatus('Einstellungen gespeichert.', 'ok');
      return true;
    } catch { return false; }
  }

  // Draws in the real pixels of the screen, so the table stays sharp in large windows.
  function applyCamera() {
    const viewH = settings.camera === 'full' ? H : VIEW_H;
    const shown = canvas.getBoundingClientRect().height * (window.devicePixelRatio || 1);
    const scale = Math.max(1, Math.min(2, Math.ceil((shown / viewH) * 8) / 8));
    if (canvas.width !== Math.round(W * scale) || canvas.height !== Math.round(viewH * scale)) {
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(viewH * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  window.addEventListener('resize', applyCamera);

  function selectTable(tableId) {
    if (!TABLES.some((t) => t.id === tableId)) return;
    selectedTableId = tableId;
    settings.tableId = tableId;
    brandEl.textContent = getTable(tableId).name;
    // Follow the table's signature track only if the user is on a table-default track
    const curMeta = getTrackMeta(settings.trackId);
    const sigTrack = TRACKS.find((tr) => tr.tableId === tableId);
    if (sigTrack && (!curMeta || curMeta.tableId) && !settings.disabledTracks.includes(sigTrack.id)) {
      settings.trackId = sigTrack.id;
      audio.selectTrack(sigTrack.id);
    }
    if (!game.started || game.gameOver) {
      game = createGame({ started: false, tableId });
    }
    updateMissionBar();
    saveSettings(true);
    renderOverlay();
  }

  function updateMissionBar() {
    const cfg = getTable(game.tableId);
    for (let i = 0; i < 5; i++) {
      const badge = missionBadges[i];
      badge.textContent = cfg.missions[i].code;
      badge.className = 'pb-star' + (game.missionsCompleted[i] ? ' done' : game.activeMission?.id === i ? ' active' : '');
    }
  }

  function scoreTableEl() {
    const grid = el('div', { className: 'pb-scores', translate: 'no' });
    currentScores().forEach((entry, idx) => {
      const cls = idx === 0 ? 'hi' : '';
      grid.append(
        el('span', { className: cls, textContent: `${idx + 1}.` }),
        el('span', { className: cls, textContent: entry.name }),
        el('span', { className: 'sc', textContent: entry.score.toLocaleString('en-US') }),
      );
    });
    return grid;
  }

  function medalRow(tableId) {
    const row = el('span', { className: 'pb-medals', title: 'Medaillen: Bronze, Silber, Gold und Meistermodus' });
    medalsFor(tableId, progress[tableId]).forEach((won, i) => {
      const sign = i === 3 ? '♛' : '★';
      row.append(won ? el('b', { translate: 'no', textContent: sign }) : el('span', { translate: 'no', textContent: sign }));
    });
    return row;
  }

  function makeTableGrid() {
    const grid = el('div', { className: 'pb-tables' });
    for (const t of TABLES) {
      const card = el('button', {
        type: 'button',
        className: `pb-tcard${selectedTableId === t.id ? ' active' : ''}`,
      });
      card.style.setProperty('--accent', t.accent);
      const thumb = el('canvas', { className: 'pb-tthumb', width: 120, height: 150 });
      const tctx = thumb.getContext('2d');
      const bmp = artBitmaps.get(t.id);
      if (bmp) tctx.drawImage(bmp, 0, 0, 120, 150);
      else {
        const g = tctx.createLinearGradient(0, 0, 0, 150);
        g.addColorStop(0, t.accent); g.addColorStop(1, '#090b1d');
        tctx.fillStyle = g; tctx.fillRect(0, 0, 120, 150);
      }
      const hi = allScores[t.id]?.[0]?.score || 0;
      card.append(
        thumb,
        el('span', { className: 'pb-tname', translate: 'no', textContent: t.name }),
        el('span', { className: 'pb-ttag', translate: 'no', textContent: t.tagline }),
        el('span', { className: 'pb-thigh', translate: 'no', textContent: hi.toLocaleString('en-US') }),
        medalRow(t.id),
      );
      card.onclick = () => selectTable(t.id);
      card.ondblclick = () => { selectTable(t.id); startNewGame(); };
      grid.append(card);
    }
    return grid;
  }

  function renderOverlay() {
    if (hsPromptOpen) {
      const field = el('input', {
        type: 'text', className: 'pb-hs-input', maxLength: 3, value: 'KLA', autocomplete: 'off', spellcheck: false,
      });
      const saveBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Speichern' });
      const submitHighscore = async () => {
        saveBtn.disabled = true;
        const initials = field.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'AAA';
        const cfg = getTable(game.tableId);
        allScores[cfg.id] = cleanScores([...allScores[cfg.id], { name: initials, score: game.score }], cfg.defaultScores);
        await saveScores();
        hsPromptOpen = false;
        renderOverlay();
      };
      saveBtn.addEventListener('click', submitHighscore);
      field.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); submitHighscore(); }
      });
      const box = el('div', { className: 'pb-hs-form' }, field, saveBtn);
      overlay.replaceChildren(
        el(
          'div', { className: 'pb-card' },
          el('h2', { textContent: 'Neuer Highscore!' }),
          el('p', { className: 'pb-big', textContent: game.score.toLocaleString('en-US') }),
          el('p', { textContent: 'Gib deine 3 Buchstaben ein:' }),
          box,
        ),
      );
      overlay.hidden = false;
      setTimeout(() => { field.focus(); field.select(); }, 30);
      return;
    }

    if (audioOpen) {
      const mPct = el('span', { className: 'pb-sval', translate: 'no', textContent: `${Math.round(settings.musicVol * 100)}%` });
      const mRange = el('input', { type: 'range', className: 'pb-range', min: '0', max: '100', value: String(Math.round(settings.musicVol * 100)) });
      mRange.oninput = () => {
        audio.unlock();
        settings.musicVol = Number(mRange.value) / 100;
        mPct.textContent = `${mRange.value}%`;
        audio.setMusicVolume(settings.musicVol);
      };
      mRange.onchange = () => saveSettings();
      const mToggle = el('button', {
        type: 'button',
        className: `pb-btn${settings.musicOn ? ' on' : ''}`,
        textContent: settings.musicOn ? 'Musik an' : 'Musik aus',
      });
      mToggle.onclick = () => {
        audio.unlock();
        settings.musicOn = !settings.musicOn;
        audio.setMusic(settings.musicOn);
        saveSettings(true);
        renderOverlay();
      };

      const sPct = el('span', { className: 'pb-sval', translate: 'no', textContent: `${Math.round(settings.sfxVol * 100)}%` });
      const sRange = el('input', { type: 'range', className: 'pb-range', min: '0', max: '100', value: String(Math.round(settings.sfxVol * 100)) });
      sRange.oninput = () => {
        audio.unlock();
        settings.sfxVol = Number(sRange.value) / 100;
        sPct.textContent = `${sRange.value}%`;
        audio.setSfxVolume(settings.sfxVol);
      };
      sRange.onchange = () => { audio.previewSfx(); saveSettings(); };
      const sToggle = el('button', {
        type: 'button',
        className: `pb-btn${settings.sfxOn ? ' on' : ''}`,
        textContent: settings.sfxOn ? 'Effekte an' : 'Effekte aus',
      });
      sToggle.onclick = () => {
        audio.unlock();
        settings.sfxOn = !settings.sfxOn;
        audio.setSfx(settings.sfxOn);
        if (settings.sfxOn) audio.previewSfx();
        saveSettings(true);
        renderOverlay();
      };

      const camScrollBtn = el('button', {
        type: 'button',
        className: `pb-btn${settings.camera === 'scroll' ? ' on' : ''}`,
        textContent: 'Scroll-Kamera',
      });
      camScrollBtn.onclick = () => { settings.camera = 'scroll'; applyCamera(); saveSettings(); renderOverlay(); };
      const camFullBtn = el('button', {
        type: 'button',
        className: `pb-btn${settings.camera === 'full' ? ' on' : ''}`,
        textContent: 'Gesamter Tisch',
      });
      camFullBtn.onclick = () => { settings.camera = 'full'; applyCamera(); saveSettings(); renderOverlay(); };

      // Multi-genre Jukebox panel
      const curMeta = getTrackMeta(settings.trackId);
      const prevTrBtn = el('button', { type: 'button', className: 'pb-btn', title: 'Vorheriger Track', textContent: '⏮' });
      prevTrBtn.setAttribute('aria-label', 'Vorheriger Track');
      prevTrBtn.onclick = () => { audio.unlock(); stepTrack(-1); };
      const nextTrBtn = el('button', { type: 'button', className: 'pb-btn', title: 'Nächster Track', textContent: '⏭' });
      nextTrBtn.setAttribute('aria-label', 'Nächster Track');
      nextTrBtn.onclick = () => { audio.unlock(); stepTrack(1); };
      const autoBtn = el('button', {
        type: 'button',
        className: `pb-btn${settings.autoAdvance ? ' on' : ''}`,
        textContent: 'Auto-Wechsel',
      });
      autoBtn.onclick = () => {
        settings.autoAdvance = !settings.autoAdvance;
        audio.setAutoAdvance(settings.autoAdvance);
        saveSettings(true);
        renderOverlay();
      };
      const genreRow = el('div', { className: 'pb-genres' }, ...TRACK_GENRES.map((g) => {
        const gb = el('button', {
          type: 'button',
          className: `pb-genre${selectedGenre === g ? ' active' : ''}`,
          translate: g === 'Alle' || g === 'Eigene' ? 'yes' : 'no',
          textContent: g,
        });
        gb.onclick = () => { selectedGenre = g; renderOverlay(); };
        return gb;
      }));
      const visibleTracks = allTracks().filter((tr) => selectedGenre === 'Alle' || tr.genre === selectedGenre);
      const trackList = el('div', { className: 'pb-tracks' }, ...visibleTracks.map((tr) => {
        const isDisabled = settings.disabledTracks.includes(tr.id);
        const isCurrent = settings.trackId === tr.id && !isDisabled;
        const pBtn = el('button', {
          type: 'button',
          className: `pb-tplay${isCurrent ? ' active' : ''}`,
          translate: 'no',
        },
        el('span', { className: 'pb-tplay-name', textContent: `${isCurrent ? '▶ ' : ''}${tr.title}` }),
        el('span', { className: 'pb-tplay-tag', textContent: tr.custom ? 'MP3' : `${tr.genre} · ${tr.bpm}` }));
        pBtn.onclick = () => { audio.unlock(); playTrack(tr.id); };

        const togBtn = el('button', {
          type: 'button',
          className: `pb-ttog${!isDisabled ? ' on' : ''}`,
          textContent: isDisabled ? 'Aus' : 'An',
        });
        togBtn.onclick = () => {
          audio.unlock();
          if (isDisabled) {
            settings.disabledTracks = settings.disabledTracks.filter((x) => x !== tr.id);
            if (!settings.trackId) playTrack(tr.id);
            else { if (!tr.custom) saveSettings(true); renderOverlay(); }
          } else {
            settings.disabledTracks = [...settings.disabledTracks, tr.id];
            if (settings.trackId === tr.id) {
              const nxt = nextEnabledTrackId(tr.id, settings.disabledTracks, selectedGenre, 1, customTracks);
              settings.trackId = nxt;
              audio.selectTrack(nxt);
            }
            saveSettings(true);
            renderOverlay();
          }
        };
        const rowChildren = [pBtn, togBtn];
        if (tr.custom) {
          const delBtn = el('button', { type: 'button', className: 'pb-tdel', title: 'Track entfernen', textContent: '✕' });
          delBtn.setAttribute('aria-label', 'Track entfernen');
          delBtn.onclick = () => {
            audio.unregisterTrack(tr.id);
            customTracks = customTracks.filter((x) => x.id !== tr.id);
            settings.disabledTracks = settings.disabledTracks.filter((x) => x !== tr.id);
            if (settings.trackId === tr.id) {
              const nxt = nextEnabledTrackId(null, settings.disabledTracks, 'Alle', 1, customTracks);
              settings.trackId = nxt;
              audio.selectTrack(nxt);
            }
            renderOverlay();
          };
          rowChildren.push(delBtn);
        }
        return el('div', { className: `pb-trow${isDisabled ? ' off' : ''}` }, ...rowChildren);
      }));

      const fileInput = el('input', {
        type: 'file',
        className: 'pb-file-in',
        accept: 'audio/*,.mp3,.wav,.ogg,.m4a,.flac',
        multiple: true,
      });
      fileInput.onchange = async () => {
        const files = [...(fileInput.files || [])];
        if (!files.length) return;
        audio.unlock();
        let firstLoadedId = null;
        for (const f of files) {
          try {
            const buf = await f.arrayBuffer();
            const ok = await audio.decodeCustom(buf);
            if (!ok) {
              setStatus('Keine gültige Audiodatei.', 'bad');
              continue;
            }
            const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            const title = f.name.replace(/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i, '').slice(0, 32) || f.name;
            audio.registerTrack(id, buf, null);
            customTracks.push({ id, title, genre: 'Eigene', bpm: 0, custom: true });
            if (!firstLoadedId) firstLoadedId = id;
          } catch {
            setStatus('Keine gültige Audiodatei.', 'bad');
          }
        }
        if (firstLoadedId) {
          selectedGenre = 'Eigene';
          playTrack(firstLoadedId, { silent: true });
        } else {
          renderOverlay();
        }
      };
      const loadMp3Btn = el('button', { type: 'button', className: 'pb-btn on', textContent: 'Eigenes MP3 laden …' });
      loadMp3Btn.onclick = () => fileInput.click();

      const jukeBox = el('div', { className: 'pb-juke' },
        el('div', { className: 'pb-juke-top' },
          el('div', { className: 'pb-juke-now' },
            el('span', { className: 'pb-juke-title', translate: curMeta ? 'no' : 'yes', textContent: curMeta ? curMeta.title : 'Alle Tracks deaktiviert' }),
            el('span', { className: 'pb-juke-meta', translate: 'no', textContent: curMeta ? (curMeta.custom ? 'MP3' : `${curMeta.genre} · ${curMeta.bpm} BPM`) : '—' }),
          ),
          prevTrBtn,
          nextTrBtn,
        ),
        genreRow,
        trackList,
        el('div', { className: 'pb-juke-acts' }, autoBtn, loadMp3Btn),
        fileInput,
      );

      const closeBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Schließen' });
      closeBtn.onclick = () => { audioOpen = false; renderOverlay(); };

      overlay.replaceChildren(
        el(
          'div', { className: 'pb-card wide' },
          el('h2', { textContent: 'Audio & Kamera' }),
          el('div', { className: 'pb-sliders' },
            el('div', { className: 'pb-srow' },
              el('div', { className: 'pb-shead' }, el('span', { textContent: 'Musik-Lautstärke' }), mPct),
              mRange,
            ),
            el('div', { className: 'pb-srow' },
              el('div', { className: 'pb-shead' }, el('span', { textContent: 'Effekte-Lautstärke' }), sPct),
              sRange,
            ),
            el('div', { className: 'pb-seg' }, mToggle, sToggle),
            el('div', { className: 'pb-shead' }, el('span', { textContent: 'Jukebox' })),
            jukeBox,
            el('div', { className: 'pb-srow' },
              el('div', { className: 'pb-shead' }, el('span', { textContent: 'Kamera' })),
              el('div', { className: 'pb-seg' }, camScrollBtn, camFullBtn),
            ),
          ),
          closeBtn,
        ),
      );
      overlay.hidden = false;
      return;
    }

    if (controlsOpen) {
      const actions = [
        ['left', 'Linker Flipper'],
        ['right', 'Rechter + oberer Flipper'],
        ['plunger', 'Abziehen (halten & loslassen)'],
        ['nudgeLeft', 'Rütteln links'],
        ['nudgeUp', 'Rütteln vorne'],
        ['nudgeRight', 'Rütteln rechts'],
      ];
      const listEl = el('div', { className: 'pb-remap' });
      for (const [action, label] of actions) {
        const isListening = listening?.action === action;
        const bindBtn = el('button', {
          type: 'button',
          className: `pb-keybind${isListening ? ' listening' : ''}`,
          translate: isListening ? 'yes' : 'no',
          textContent: isListening ? 'Taste drücken …' : formatActionKeys(action),
        });
        bindBtn.onclick = () => { listening = { action, add: false }; renderOverlay(); };
        const addBtn = el('button', {
          type: 'button', className: 'pb-keyadd', translate: 'no', title: 'Weitere Taste hinzufügen', textContent: '+',
        });
        addBtn.setAttribute('aria-label', 'Weitere Taste hinzufügen');
        addBtn.onclick = () => { listening = { action, add: true }; renderOverlay(); };
        listEl.append(el('div', { className: 'pb-remap-row' }, el('span', { textContent: label }), bindBtn, addBtn));
      }
      const resetBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Standard' });
      resetBtn.onclick = async () => {
        listening = null;
        controls = normalizeControls(DEFAULT_CONTROLS);
        await saveControls('Tastenbelegung zurückgesetzt.');
        renderOverlay();
      };
      const closeBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Schließen' });
      closeBtn.onclick = () => { listening = null; controlsOpen = false; renderOverlay(); };
      overlay.replaceChildren(
        el(
          'div', { className: 'pb-card wide' },
          el('h2', { textContent: 'Tastenbelegung' }),
          el('p', { textContent: 'Klicke auf eine Aktion und drücke die gewünschte Taste (Esc bricht ab).' }),
          listEl,
          el('div', { className: 'pb-row-btns' }, resetBtn, closeBtn),
        ),
      );
      overlay.hidden = false;
      return;
    }

    if (helpOpen) {
      const cfg = getTable(game.tableId);
      const customBtn = el('button', { type: 'button', className: 'pb-btn', textContent: 'Tasten anpassen' });
      customBtn.onclick = () => { helpOpen = false; controlsOpen = true; listening = null; renderOverlay(); };
      const closeBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Schließen' });
      closeBtn.onclick = () => { helpOpen = false; renderOverlay(); };
      const keys = el('div', { className: 'pb-keys' });
      [
        [formatActionKeys('left'), 'Linker Flipper'],
        [formatActionKeys('right'), 'Rechter + oberer Flipper'],
        [formatActionKeys('plunger'), 'Abziehen (halten & loslassen)'],
        [`${formatActionKeys('nudgeLeft', 1)} / ${formatActionKeys('nudgeUp', 1)} / ${formatActionKeys('nudgeRight', 1)}`, 'Rütteln / Nudge'],
        ['P', 'Pause'],
        ['Enter', 'Starten'],
      ].forEach(([k, label]) => keys.append(el('kbd', { translate: 'no', textContent: k }), el('span', { textContent: label })));
      overlay.replaceChildren(
        el(
          'div', { className: 'pb-card wide' },
          el('h2', { textContent: 'Steuerung' }),
          keys,
          el('p', { textContent: 'So zielst du: Triffst du die Kugel nahe am Drehpunkt, fliegt sie zur eigenen Seite. An der Flipperspitze fliegt sie auf die andere Seite. Leuchtende Pfeile zeigen das nächste Ziel.' }),
          el('p', { translate: 'no', textContent: cfg.helpText }),
          el('div', { className: 'pb-row-btns' }, customBtn, closeBtn),
        ),
      );
      overlay.hidden = false;
      return;
    }

    if (tablesOpen || !game.started || game.gameOver) {
      const cfg = getTable(selectedTableId);
      const playBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: game.gameOver ? 'Nochmal spielen' : 'Spielen' });
      playBtn.onclick = startNewGame;
      const closeBtn = tablesOpen && game.started && !game.gameOver
        ? el('button', { type: 'button', className: 'pb-btn', textContent: 'Weiter' })
        : null;
      if (closeBtn) closeBtn.onclick = () => { tablesOpen = false; if (game.paused) togglePause(); else renderOverlay(); };
      overlay.replaceChildren(
        el(
          'div', { className: 'pb-card lobby' },
          el('h2', { translate: 'no', textContent: game.gameOver ? 'GAME OVER' : cfg.name }),
          ...(game.gameOver ? [
            el('p', { className: 'pb-big', textContent: game.score.toLocaleString('en-US') }),
            ...(rivalFor(currentScores(), game.score).next
              ? [el('p', { className: 'pb-near', textContent: `Nur noch ${(rivalFor(currentScores(), game.score).next.score - game.score).toLocaleString('en-US')} Punkte bis ${rivalFor(currentScores(), game.score).next.name}` })]
              : []),
          ] : []),
          makeTableGrid(),
          el('div', {}, el('p', { textContent: 'Bestenliste' }), scoreTableEl()),
          el('div', { className: 'pb-row-btns' }, playBtn, ...(closeBtn ? [closeBtn] : [])),
        ),
      );
      overlay.hidden = false;
      return;
    }

    if (game.paused) {
      const resumeBtn = el('button', { type: 'button', className: 'pb-btn pri', textContent: 'Weiter' });
      resumeBtn.onclick = togglePause;
      overlay.replaceChildren(el('div', { className: 'pb-card' }, el('h2', { textContent: 'Pausiert' }), resumeBtn));
      overlay.hidden = false;
      return;
    }

    overlay.hidden = true;
  }

  function closeModals() {
    helpOpen = false;
    controlsOpen = false;
    audioOpen = false;
    tablesOpen = false;
    listening = null;
  }

  function pauseIfActive() {
    if (game.started && !game.gameOver && !game.paused) {
      game.paused = true;
      pauseBtn.textContent = 'Weiter';
    }
  }

  function startNewGame() {
    audio.unlock();
    closeModals();
    hsPromptOpen = false;
    brandEl.textContent = getTable(selectedTableId).name;
    game = createGame({ started: true, tableId: selectedTableId });
    place = 6;
    pauseBtn.textContent = 'Pause';
    updateMissionBar();
    renderOverlay();
  }

  function togglePause() {
    if (!game.started || game.gameOver) return;
    game.paused = !game.paused;
    if (!game.paused) closeModals();
    pauseBtn.textContent = game.paused ? 'Weiter' : 'Pause';
    renderOverlay();
  }

  newBtn.onclick = startNewGame;
  pauseBtn.onclick = togglePause;
  skipBtn.onclick = () => {
    audio.unlock();
    stepTrack(1);
  };
  tablesBtn.onclick = () => {
    const next = !tablesOpen;
    closeModals();
    tablesOpen = next;
    if (tablesOpen) pauseIfActive();
    renderOverlay();
  };
  audioBtn.onclick = () => {
    audio.unlock();
    const next = !audioOpen;
    closeModals();
    audioOpen = next;
    if (audioOpen) pauseIfActive();
    renderOverlay();
  };
  keysBtn.onclick = () => {
    const next = !controlsOpen;
    closeModals();
    controlsOpen = next;
    if (controlsOpen) pauseIfActive();
    renderOverlay();
  };
  helpBtn.onclick = () => {
    const next = !helpOpen;
    closeModals();
    helpOpen = next;
    if (helpOpen) pauseIfActive();
    renderOverlay();
  };

  function bindHold(btn, key) {
    const down = (e) => {
      touched = e.pointerType === 'touch';
      e.preventDefault();
      audio.unlock();
      if (!game.started || game.gameOver) return;
      input[key] = true;
      btn.classList.add('held');
    };
    const up = (e) => {
      e.preventDefault();
      input[key] = false;
      btn.classList.remove('held');
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  }
  bindHold(padLeft, 'left');
  bindHold(padRight, 'right');
  bindHold(padPlunge, 'plunger');
  padNudge.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    nudgeGame(game, (Math.random() - 0.5) * 1.4, -0.8);
  });

  // Direct mouse/touch plunger pull inside the shooter lane on the canvas!
  let canvasPlunging = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (!game.started || game.gameOver) return;
    const rect = canvas.getBoundingClientRect();
    const tx = ((e.clientX - rect.left) / rect.width) * W;
    if (tx >= SHOOTER_X - 8) {
      audio.unlock();
      canvasPlunging = true;
      input.plunger = true;
      padPlunge.classList.add('held');
    } else if (e.pointerType === 'touch') {
      e.preventDefault();
      audio.unlock();
      touched = true;
      const side = tx < W / 2 ? 'left' : 'right';
      fingers.set(e.pointerId, side);
      input[side] = true;
    }
  });
  const fingers = new Map();
  const endCanvasPlunge = (e) => {
    const side = fingers.get(e.pointerId);
    if (side) {
      fingers.delete(e.pointerId);
      input[side] = [...fingers.values()].includes(side);
    }
    if (!canvasPlunging) return;
    canvasPlunging = false;
    input.plunger = false;
    padPlunge.classList.remove('held');
  };
  window.addEventListener('pointerup', endCanvasPlunge);
  window.addEventListener('pointercancel', endCanvasPlunge);

  function releaseAllInputs() {
    input.left = false;
    input.right = false;
    input.plunger = false;
    canvasPlunging = false;
    fingers.clear();
    padLeft.classList.remove('held');
    padRight.classList.remove('held');
    padPlunge.classList.remove('held');
  }

  function onKeyDown(e) {
    if (hsPromptOpen) return;
    const code = e.code;
    if (listening) {
      e.preventDefault();
      e.stopPropagation();
      const target = listening;
      listening = null;
      if (code !== 'Escape' && SAFE_KEY_CODE.test(code)) {
        controls = bindControlKey(controls, target.action, code, { add: target.add });
        saveControls();
      }
      renderOverlay();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !['ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight'].includes(code)) return;
    audio.unlock();
    if (controlsOpen || audioOpen || tablesOpen) {
      if (code === 'Escape') { closeModals(); renderOverlay(); }
      else if (code === 'Enter' && tablesOpen) startNewGame();
      return;
    }
    if (
      controls.left.includes(code) || controls.right.includes(code) ||
      controls.plunger.includes(code) || controls.nudgeLeft.includes(code) ||
      controls.nudgeUp.includes(code) || controls.nudgeRight.includes(code)
    ) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(code)) e.preventDefault();
    }
    if (controls.left.includes(code)) {
      input.left = true;
      padLeft.classList.add('held');
    } else if (controls.right.includes(code)) {
      input.right = true;
      padRight.classList.add('held');
    } else if (controls.plunger.includes(code)) {
      if (!game.started || game.gameOver) startNewGame();
      else {
        input.plunger = true;
        padPlunge.classList.add('held');
      }
    } else if (controls.nudgeUp.includes(code) && !e.repeat) nudgeGame(game, 0, -1);
    else if (controls.nudgeLeft.includes(code) && !e.repeat) nudgeGame(game, -1, -0.45);
    else if (controls.nudgeRight.includes(code) && !e.repeat) nudgeGame(game, 1, -0.45);
    else if (code === 'KeyP' && !e.repeat) togglePause();
    else if (code === 'KeyN' && !e.repeat) stepTrack(1);
    else if (code === 'Enter' && !e.repeat && (!game.started || game.gameOver)) startNewGame();
  }

  function onKeyUp(e) {
    const code = e.code;
    if (controls.left.includes(code)) { input.left = false; padLeft.classList.remove('held'); }
    if (controls.right.includes(code)) { input.right = false; padRight.classList.remove('held'); }
    if (controls.plunger.includes(code)) { input.plunger = false; padPlunge.classList.remove('held'); }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAllInputs);

  function readGamepad() {
    const pads = navigator.getGamepads?.() || [];
    const gp = pads.find(Boolean);
    if (!gp) return null;
    const left = Boolean(gp.buttons[4]?.pressed || gp.buttons[6]?.pressed || gp.buttons[14]?.pressed);
    const right = Boolean(gp.buttons[5]?.pressed || gp.buttons[7]?.pressed || gp.buttons[15]?.pressed);
    const plunger = Boolean(gp.buttons[0]?.pressed || gp.buttons[13]?.pressed);
    const startBtn = Boolean(gp.buttons[9]?.pressed);
    if (startBtn && !prevGamepads.start && (!game.started || game.gameOver)) startNewGame();
    prevGamepads = { left, right, plunger, start: startBtn };
    return { left, right, plunger };
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.035, (ts - lastTs) / 1000);
    lastTs = ts;

    const gp = readGamepad();
    const merged = {
      left: input.left || Boolean(gp?.left),
      right: input.right || Boolean(gp?.right),
      plunger: input.plunger || Boolean(gp?.plunger),
    };

    // Big moments run in slow motion for a heartbeat.
    slow = Math.max(0, slow - dt);
    stepGame(game, slow > 0 ? dt * 0.35 : dt, merged);
    if (game.dmdFx > 0) game.dmdFx = Math.max(0, game.dmdFx - dt * 1.4);
    for (const ev of game.events) {
      audio.playEvent(ev);
      if (['jackpot', 'supernova', 'multiball', 'skillShot', 'extraBall'].includes(ev.type)) game.dmdFx = 1;
      if (ev.type === 'supernova') slow = 0.7;
      else if (ev.type === 'jackpot') slow = 0.28;
      if (ev.type === 'flipperHit') buzz(8);
      else if (ev.type === 'bumper' || ev.type === 'sling') buzz(12);
      else if (ev.type === 'jackpot' || ev.type === 'supernova' || ev.type === 'tilt') buzz(60);
      if (ev.type === 'gameOver') {
        const list = currentScores();
        const minTop = list.length < 5 ? 0 : list[list.length - 1].score;
        if (ev.score > minTop) hsPromptOpen = true;
        saveProgress();
        renderOverlay();
      }
    }

    updateMissionBar();
    updateGoal();
    const rival = updateRival();
    drawPlayfield(ctx, getBackdrop(game.tableId), game, settings.camera === 'full');
    drawDmd(dmdCtx, game, currentScores()[0]?.score || 0, rival);
    rafId = requestAnimationFrame(loop);
  }

  audio.startMusic(() => game);
  updateMissionBar();
  renderOverlay();
  applyCamera();
  rafId = requestAnimationFrame(loop);

  teardown = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', releaseAllInputs);
    window.removeEventListener('resize', applyCamera);
    window.removeEventListener('pointerup', endCanvasPlunge);
    window.removeEventListener('pointercancel', endCanvasPlunge);
    audio.close();
    for (const bmp of artBitmaps.values()) bmp?.close?.();
    style.remove();
  };
}
