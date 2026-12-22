// The platform only knows *how* to install: a list of installation guides
// (the public list below, any public URL or pasted JSON), a downloader and a sandboxed
// runner. Programs themselves always come from third-party sources.
import {list,remove,storeModule,readModule,loadSource,loadGuide,loadPart,withPolyfills} from './store.js';
import {validateRecipe,acceptsFile,acceptsSelection,describePermissions,listPermissions,guideText} from './recipe.js';
import {besideGuide,blockedReason,guideAddress,listedGuide} from './source.js';
import {checkView,filesOf,otherVersion} from './check.js';
import {browserState} from '../browser.js';
import {formatSize} from '../storage.js';
import {sha256Hex} from '../zip.js';
import {getLanguage,t} from '../i18n.js';
import {programLogo} from '../program-logos.js';
import {ownIcon,setOwnIcon} from '../own-icons.js';

function node(tag,cls='',text=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
}
function btn(label,fn,cls=''){
  const el=node('button','ext-button '+cls,label);el.type='button';el.onclick=fn;return el;
}
function field(name,value='',placeholder=''){
  const el=node('input','win-input');
  el.setAttribute('aria-label',name);el.value=value;el.placeholder=placeholder;el.autocomplete='off';el.spellcheck=false;return el;
}
function line(label,control){
  const el=node('label','ext-field',label);el.append(control);return el;
}
export function iconUrl(item){
  const colors=['#3466ba','#0b816c','#b04938','#774aba','#a36a19','#326b82'];
  const text=/^[a-zA-Z0-9_>+.-]{1,3}$/.test(item.icon)?item.icon:'APP';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="12" fill="'+(colors[item.color]||colors[0])+'"/><text x="24" y="30" text-anchor="middle" fill="white" font-size="16" font-family="sans-serif" font-weight="bold">'+text+'</text></svg>');
}
// Address of the symbol for docks and title bars: the choice of the user, then the logo.
const chosenIcon=item=>item.recipe&&ownIcon('program:'+item.id);
export function symbolUrl(item){
  const own=chosenIcon(item),file=programLogo(item)?.file;
  return own?own:file?'/assets/program-logos/'+file:iconUrl(item);
}
export function catalogIcon(item,className=''){
  const img=node('img',className);
  img.alt='';img.draggable=false;
  const own=chosenIcon(item),file=programLogo(item)?.file;
  if(own){img.src=own;return img;}
  if(!file){img.src=iconUrl(item);return img;}
  img.classList.add('program-logo');
  img.addEventListener('error',()=>{
    img.classList.remove('program-logo');
    img.src=iconUrl(item);
  },{once:true});
  img.src='/assets/program-logos/'+file;
  return img;
}
const plain=({color,...guide})=>JSON.stringify(guide);
const sameGuide=(a,b)=>!!a&&!!b&&plain(a)===plain(b);
// Names and descriptions come from the guide, together with their translations.
const local=(recipe,text='')=>guideText(recipe,getLanguage(),text);
function describeStart(r){
  if(!r.start)return 'Startart · Modul: exportierte Funktionen mit JSON-Argumenten aufrufen.';
  if(r.start.page)return 'Startart · Vollständiges Programm in einer HTML-Datei'+(r.open?' · Dateien '+r.open.accept:'')+'.';
  let text='Startart · Programm: '+(r.start.new?'new ':'')+r.start.export+'('+JSON.stringify(r.start.args).slice(1,-1)+')';
  if(r.open)text+=' · Dateien '+r.open.accept+' über '+r.open.call+'()';
  return text;
}
// The list lives in the public repository, so new programs need no deployment.
const LIST='https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/liste.json';
let catalogLoading=null,catalogFresh=false;
async function catalog(){
  return catalogLoading??=(async()=>{
    const json=await loadGuide(LIST).catch(e=>{throw Error('Programmliste nicht erreichbar. '+(e.message||''));});
    const apps=[];
    for(const entry of json.apps||[]){try{apps.push(validateRecipe(entry));}catch{}}
    const guides=apps.map((guide,i)=>({...guide,color:i%6}));
    try{localStorage.setItem(KEPT,JSON.stringify({time:Date.now(),apps:guides.map(({color,...guide})=>guide),blocked:Array.isArray(json.blocked)?json.blocked:[]}));}catch{}
    catalogFresh=true;
    return guides;
  })().finally(()=>{catalogLoading=null;});
}
// "Alle Apps" shows the list from the last visit at once and renews it when it is old.
const KEPT='desktop-program-list';
export function keptPrograms(){
  try{
    const {time,apps}=JSON.parse(localStorage.getItem(KEPT));
    return {fresh:Date.now()-time<10*60000&&time<=Date.now(),guides:apps.map((guide,i)=>({...validateRecipe(guide),color:i%6}))};
  }catch{return {fresh:false,guides:[]};}
}
// Programs taken out of circulation, as of the last time the list was loaded.
function refuseBlocked(files){
  let blocked=[];
  try{blocked=JSON.parse(localStorage.getItem(KEPT))?.blocked||[];}catch{}
  const reason=blockedReason(files,blocked);
  if(reason!==null)throw Error('Dieses Programm ist gesperrt. Grund: '+reason);
}
// "wait" limits how long a start is held up; launch() then checks a late list.
async function ensureBlocked(files,wait){
  refuseBlocked(files);
  if(!catalogFresh&&(typeof navigator==='undefined'||navigator.onLine!==false)){
    const loading=catalog().catch(()=>{});
    let timer;
    await (wait?Promise.race([loading,new Promise(done=>{timer=setTimeout(done,wait);})]):loading);
    clearTimeout(timer);
    refuseBlocked(files);
  }
}
export {catalog,list as installedPrograms,local as localText};
const changed=()=>document.dispatchEvent(new Event('desktop-programs'));
// Records from earlier versions (built-in editor, program packages) can only be removed.
export const isLegacy=row=>!row.recipe||!!row.appHash;
export const isProgram=row=>!isLegacy(row)&&!!row.recipe.start;

// One program with all its parts; each file is limited to 32 MiB by the server.
const MAX_TOTAL=192*1024*1024;
// Downloads the main file and all parts a guide names. "step" reports progress.
async function acquire(guide,step,loaded){
  await ensureBlocked(filesOf(guide));
  const {meta,data}=await withPolyfills(loaded||await loadSource(guide.source));
  if(guide.start&&meta.type!==(guide.start.page?'page':'js'))throw Error('Die Quelle passt nicht zur Startart der Anleitung.');
  const parts={};
  let total=data.byteLength;
  for(const [part,source] of Object.entries(guide.parts||{})){
    step('Lade Bestandteil '+part+' …');
    parts[part]=await loadPart(source);
    total+=parts[part].data.byteLength;
    if(total>MAX_TOTAL)throw Error('Das Programm ist zusammen größer als 192 MiB.');
  }
  refuseBlocked([meta,...Object.values(parts).map(p=>p.meta)]);
  return {meta,data,parts,total};
}
function unchanged(old,guide,{meta,parts}){
  return old.hash===meta.hash&&sameGuide(old.recipe,guide)&&Object.keys(parts).length===Object.keys(old.parts||{}).length&&
    Object.entries(parts).every(([k,p])=>old.parts[k]?.hash===p.meta.hash);
}
// Asks the window of a program to close. False if the user wants to keep it.
const closeProgram=async id=>{const win=running.get(id);return !win||await win.requestClose();};
const lines=items=>items.filter(x=>x!==false&&x!==undefined).join('\n');

// Newest state of an installed program, the only comparison for all updates.
// "guides" is the list if it was already loaded for this run. New permissions,
// sources and parts are shown first. Returns true after an update, false if
// nothing is new and null if the user declined.
export async function updateInstalled(row,ctx,step=()=>{},guides=null){
  step('Update wird geprüft …');
  await ensureBlocked(filesOf(row));
  let guide=row.recipe;
  if(row.guideUrl)guide=validateRecipe(besideGuide(await loadGuide(row.guideUrl),row.guideUrl));
  else if(row.catalog){const {color,...listed}=(guides||await catalog()).find(g=>g.name===row.recipe.name)||guide;guide=listed;}
  const got=await acquire(guide,step);
  if(unchanged(row,guide,got))return false;
  // A refused permission stays refused, a new or changed one is asked for.
  const before=new Set(describePermissions(row.recipe)),refused=row.denied||[];
  const added=listPermissions(guide).filter(([key,text])=>!before.has(text)&&!refused.includes(key));
  const parts=Object.entries(got.parts).filter(([k,p])=>row.parts?.[k]?.hash!==p.meta.hash)
    .map(([k,p])=>'• '+k+' · '+(row.parts?.[k]?row.parts[k].version+' → ':'')+p.meta.version);
  const label=local(guide,row.name);
  const answer=await ctx.confirm(t(label+' aktualisieren?'),lines([row.version+' → '+got.meta.version+' · '+formatSize(got.total),
    guide.source!==row.recipe.source&&t('Neue Quelle')+': '+guide.source,
    ...(parts.length?['',t('Neue Bestandteile'),...parts]:[]),
    '',t('Ein offenes Fenster des Programms wird geschlossen. Eigene Dateien bleiben erhalten.')]),
    {ok:'Jetzt aktualisieren',translated:true,choices:added,choicesTitle:'Neue Freigaben'});
  if(!answer)return null;
  if(!await closeProgram(row.id))return null;
  const denied=[...refused,...(answer.unchecked||[])];
  await storeModule({...got.meta,recipe:guide,denied:denied.length?denied:undefined,guideUrl:row.guideUrl,catalog:row.catalog,custom:row.custom,category:guide.category,color:row.color,name:row.name,icon:row.icon},got.data,row,got.parts);
  changed();
  return true;
}
export async function removeInstalled(row,ctx){
  const label=local(row.recipe,row.name);
  if(!await ctx.confirm('Programm entfernen?',label+' aus dem Browserspeicher entfernen? Eigene Dateien bleiben erhalten.',{ok:'Entfernen'}))return false;
  if(!await closeProgram(row.id))return false;
  await remove(row);setOwnIcon('program:'+row.id,null);changed();
  return true;
}

// Programs also start from the explorer, without the library being open.
function useStyles(){
  if(document.getElementById('extras-style'))return;
  const css=document.createElement('link');css.rel='stylesheet';css.href='/extras/library.css';css.id='extras-style';
  document.head.append(css);
}
// "Hinzufügen" in the App-Center: an address or a pasted guide, then a review
// of everything it would install. The typed text stays until it is installed.
export function addForm(host,ctx,{sample,done,leave}){
  useStyles();
  let busy=false;
  const entry=node('form','ext-form'),review=node('div'),notice=node('p','ext-status');
  notice.setAttribute('role','status');notice.hidden=true;
  function status(text='',error=false,show=error){
    notice.textContent=text;notice.hidden=!text;notice.classList.toggle('error',error);
    // It stands below the form and would otherwise stay out of sight.
    if(show)notice.scrollIntoView({block:'nearest'});
  }
  function job(fn){
    return async()=>{
      if(busy)return;
      busy=true;host.setAttribute('aria-busy','true');
      try{await fn();}catch(e){status(e.message||'Aktion fehlgeschlagen.',true);}
      finally{busy=false;host.removeAttribute('aria-busy');}
    };
  }
  // Whoever asked for a listed program learns how it ended: the installed row or null.
  let tell=null;
  const settle=row=>{const answer=tell;tell=null;answer?.(row);};
  const back=()=>{review.replaceChildren();entry.hidden=false;status();settle(null);};
  const draft=node('textarea','win-input');draft.rows=6;draft.required=true;draft.maxLength=16000;draft.spellcheck=false;
  draft.setAttribute('aria-label','Adresse oder Installationsanleitung');
  draft.placeholder='https://…/anleitung.json, npm-Paketname, GitHub-Link oder die Anleitung als JSON';
  const submit=btn('Quelle laden',null,'primary');submit.type='submit';
  entry.append(node('p','ext-intro','Füge eine Installationsanleitung (JSON) ein oder verlinke sie, zum Beispiel als GitHub- oder Gist-Raw-Link. Alternativ eine direkte Quelle: npm-Paket, GitHub-Repository oder .js-, .mjs- und .wasm-Datei. Keine Tokens oder privaten URLs eingeben.'),
    line('Adresse oder Anleitung',draft),submit);
  const examples=node('div','ext-examples');
  examples.append(node('strong','','Beispiel'),btn('Beispielanleitung einsetzen',()=>{
    const guide=sample();
    if(!guide)return status('Programmliste wird geladen …');
    const {color,...clean}=guide;draft.value=JSON.stringify(clean,null,2);draft.focus();
  }));
  entry.append(examples,node('p','ext-muted','Format 1: name, category, source und optional start, open, resize, stop, hint. Die Anleitung ist reine Beschreibung ohne Code. Der Abruf läuft über Cloudflare, höchstens 32 MiB je Datei.'));
  entry.onsubmit=e=>{e.preventDefault();job(()=>fromInput(draft.value.trim()))();};
  host.append(entry,review,notice);
  async function fromInput(value){
    if(value.startsWith('{'))return inspect(validateRecipe(value),{});
    await ensureBlocked([{source:value}]);
    if(/^https:\/\/\S+\.json$/i.test(value)){
      status('Lade Installationsanleitung …');
      return inspect(validateRecipe(besideGuide(await loadGuide(value),value)),{guideUrl:value});
    }
    // A project may bring its own guide; its plain address is enough then.
    const own=guideAddress(value);
    if(own){
      status('Suche die Installationsanleitung …');
      const guide=await loadGuide(own).catch(()=>null);
      if(guide)return inspect(validateRecipe(besideGuide(guide,own)),{guideUrl:own});
    }
    // A bare source: the user chooses name and start mode before installing.
    return inspect(validateRecipe({format:1,name:value.split(/[/:]/).filter(Boolean).pop().slice(0,72),source:value}),{custom:true});
  }
  // An address of the user has to be loaded before anything can be said about it.
  async function inspect(guide,{guideUrl,custom}){
    await ensureBlocked(filesOf(guide));
    status('Lade die Quelle …');
    const response=await loadSource(guide.source);
    status();
    if(response.guide)return inspect(validateRecipe(besideGuide(response.guide,guide.source)),{guideUrl:guide.source});
    if(response.files){
      review.replaceChildren(node('strong','ext-label','Datei auswählen'),node('p','ext-intro','Einzelne Datei aus dem aktuellen Standardbranch. Dateien mit lokalen Abhängigkeiten benötigen ein Bundle.'));
      for(const file of response.files)review.append(btn(file.path+' · '+formatSize(file.size),job(()=>inspect({...guide,source:file.source},{guideUrl,custom})),'ext-file'));
      entry.hidden=true;return;
    }
    const got=await acquire(guide,status,response);
    status();
    present(guide,{guideUrl,custom,got});
  }
  // The one review for every way to a program. Listed programs are shown from their
  // guide; nothing of them is loaded before "Installieren".
  function present(guide,{guideUrl,custom,listed,linked,got}){
    const {meta,parts={}}=got||{};
    const form=node('form','ext-form');
    if(linked)form.append(node('p','ext-warn','Du hast einen Installationslink geöffnet. Erst „Installieren“ lädt das Programm. Prüfe die Quelle und die Freigaben.'));
    const name=field('Name',guide.name);name.maxLength=72;name.required=true;
    const icon=field('Symbol',guide.icon);icon.maxLength=3;icon.required=true;
    let color=listed?guide.color||0:0;
    const facts=node('p','ext-intro',[guide.author&&'Laut Anleitung von '+local(guide,guide.author),guide.source,meta?.version,got&&formatSize(got.total),meta?.license||guide.license||'Lizenz bei der Quelle prüfen'].filter(Boolean).join(' · '));
    const shortFacts=[guide.author&&'Laut Anleitung von '+local(guide,guide.author),meta?.license||guide.license||'Lizenz bei der Quelle prüfen'].filter(Boolean).join(' · ');
    if(listed){
      const title=node('div','ext-title'),text=node('div');
      const heading=node('h2','',local(guide,guide.name)+' installieren?');
      heading.tabIndex=-1;
      text.append(heading,node('p','',local(guide,guide.description)));
      if(shortFacts)text.append(node('div','ext-meta',shortFacts));
      title.append(catalogIcon(guide,'ext-title-icon'),text);
      form.append(title);
    }else{
      const colors=node('div','ext-filters');
      for(let i=0;i<6;i++){
        const b=btn('',null,'ext-color-'+i+' ext-pick');b.title='Farbe '+(i+1);b.setAttribute('aria-label',b.title);
        b.classList.toggle('chosen',color===i);
        b.onclick=()=>{color=i;for(const choice of colors.children)choice.classList.toggle('chosen',choice===b);};colors.append(b);
      }
      const row=node('div','ext-actions');row.append(line('Name',name),line('Symbol',icon));
      form.append(facts,row,colors);
    }
    let mode=null;
    if(custom&&meta?.type==='js'){
      mode=node('select','win-input');
      mode.add(new Option('Modul · Funktionen mit JSON aufrufen','module'));
      mode.add(new Option('Web-App · mount(element) aufrufen','ui'));
      mode.value=guide.start?'ui':'module';
      form.append(line('Startart',mode));
    }
    // What the program asks for; everything can be refused one by one.
    const rights=listPermissions(guide),choices=new Map();
    const permissionList=node('div','ext-rights');
    for(const [key,text] of rights){
      const label=node('label'),box=node('input');box.type='checkbox';box.checked=true;box.onchange=()=>exposure?.();
      label.append(box,node('span','',text));choices.set(key,box);permissionList.append(label);
    }
    const allowed=key=>!!guide.permissions?.[key]&&choices.get(key).checked;
    if(rights.length){
      form.append(node('strong','ext-label','Das möchte dieses Programm'),permissionList,
        node('p','ext-muted ext-rights-note','Was du abwählst, bekommt es nicht. Teile des Programms funktionieren dann vielleicht nicht.'));
    }else{
      const none=node('p','ext-muted ext-rights-none');
      none.append(node('strong','','Freigaben'),' · ',node('span','','Keine. Das Programm sieht nur, was du ihm selbst übergibst.'));
      form.append(none);
    }
    // Whatever is not in the program list was chosen by the user alone, who has to say so.
    const actions=node('div','ext-actions ext-actions-primary');
    const submit=btn(guide.start?'Installieren und öffnen':'Installieren',null,'primary');submit.type='submit';
    if(!listed){
      const consent=node('label','ext-consent'),sure=node('input');
      sure.type='checkbox';sure.required=true;submit.disabled=true;
      sure.onchange=()=>{submit.disabled=!sure.checked;};
      consent.append(sure,node('span','','Ich kenne die Quelle, vertraue ihr und installiere das Programm auf eigene Verantwortung.'));
      form.append(node('strong','ext-label','Bist du sicher?'),
        node('p','ext-muted','Diese Quelle hast du selbst eingegeben. Das Programm wird nicht über die Programmliste des Desktops angeboten.'),consent);
    }
    actions.append(submit,btn('Abbrechen',()=>{back();if(listed)leave?.();}));
    if(listed)actions.append(node('span','ext-hint','Getrennt vom Desktop, ohne Netzwerk.'));
    const outdated=node('p','ext-warn');outdated.hidden=true;
    browserState().then(browser=>{
      if(browser?.state!=='old')return;
      outdated.textContent='Dein Browser ist veraltet. Aktualisiere ihn, bevor du fremde Programme ausprobierst. Der Schutz um die Programme ist nur so gut wie der Browser.';
      outdated.hidden=false;
    });
    // Verbose technical details, current device access, and optional security check stay tucked away.
    const details=node('details','ext-more ext-details');
    details.append(node('summary','','Details, Quelle & Prüfung'));
    const detailsBody=node('div','ext-details-body');
    if(listed)detailsBody.append(facts);
    if(guideUrl)detailsBody.append(node('div','ext-hash','Anleitung · '+guideUrl));
    if(got)detailsBody.append(node('div','ext-hash','SHA-256 · '+meta.hash));
    if(Object.keys(parts).length){
      const listing=node('ul','ext-parts');
      for(const [part,p] of Object.entries(parts)){
        listing.append(node('li','',part+' · '+p.meta.name+' '+p.meta.version+' · '+formatSize(p.data.byteLength)+(p.meta.license?' · '+p.meta.license:'')));
      }
      detailsBody.append(node('strong','ext-label','Bestandteile, direkt von ihren Quellen'),listing);
    }else if(!got&&guide.parts){
      const listing=node('ul','ext-parts');
      for(const [part,source] of Object.entries(guide.parts))listing.append(node('li','',part+' · '+source));
      detailsBody.append(node('strong','ext-label','Bestandteile, direkt von ihren Quellen'),listing);
    }
    // What the desktop itself can reach right now, to be ended on the spot.
    const reachable=node('div','ext-exposed');
    detailsBody.append(node('strong','ext-label','Das ist auf deinem Gerät gerade freigegeben'),reachable);
    const exposure=ctx.access?.(reachable,kind=>{
      if(kind==='folder'&&allowed('folder'))return t('Dieses Programm käme darin an den Unterordner „'+guide.permissions.folder+'“.');
      if(kind==='folder'&&allowed('beside'))return t('Dieses Programm käme darin nur neben Dateien, die du damit öffnest.');
      if(kind==='link'&&allowed('assistant'))return t('Dieses Programm könnte darüber Fragen stellen, du übernimmst jede Antwort selbst.');
      return t('Dieses Programm kommt nicht daran.');
    });
    if(!mode)detailsBody.append(node('p','ext-muted',describeStart(guide)));
    const loadedFiles=x=>[x.meta,...Object.values(x.parts).map(p=>p.meta)];
    let check=checkView(got?loadedFiles(got):filesOf(guide));
    detailsBody.append(node('strong','ext-label','Unsicher?'),check,
      node('p','ext-warn','Programm und Anleitung stammen von Dritten. K-LANI prüft keine Inhalte. Die Prüfsumme kennzeichnet nur den Download. Das Programm läuft getrennt vom Desktop ohne Netzwerk und ohne Anmeldung, mit Zugriff nur auf die oben genannten Freigaben.'));
    details.append(detailsBody);
    form.append(actions,outdated,details);
    form.onsubmit=e=>{e.preventDefault();job(async()=>{
      if(!name.value.trim()||!icon.value.trim())throw Error('Bitte Name und Symbol angeben.');
      let recipe=guide;
      if(mode)recipe=validateRecipe({...guide,start:mode.value==='ui'?{export:'mount',args:['$screen']}:undefined});
      const {color:_,...clean}=recipe;
      if(!got){
        status('Wird geladen …');
        const loaded=await acquire(guide,status);
        if(!form.isConnected)return;
        const other=otherVersion(check.projects,loadedFiles(loaded));
        got=loaded;
        if(other){
          const fresh=checkView(loadedFiles(got));
          check.replaceWith(fresh);check=fresh;
          details.open=true;
          throw Error('Geprüft wurde eine andere Version als die geladene: '+other+'. Lass noch einmal prüfen oder installiere sie so.');
        }
      }
      status('Speichere im Browser …');
      const denied=[...choices].filter(([,box])=>!box.checked).map(([key])=>key);
      const record={...got.meta,recipe:clean,denied:denied.length?denied:undefined,guideUrl,catalog:!!listed,custom:!!custom,category:clean.category,color,name:name.value.trim(),icon:icon.value.trim()};
      await storeModule(record,got.data,null,got.parts);changed();
      const answer=tell;tell=null;
      if(!listed)draft.value='';
      back();
      const row=(await list()).find(item=>item.source===record.source&&item.name===record.name&&item.hash===record.hash);
      await done(local(recipe,record.name),row);
      answer?.(row);
    })();};
    review.replaceChildren(form);entry.hidden=true;
    if(listed){form.querySelector('h2').focus({preventScroll:true});form.scrollIntoView({block:'start'});}
  }
  // False if there is nothing to review, because it is installed already.
  async function presentListed(guide,linked){
    await ensureBlocked(filesOf(guide));
    if((await list()).some(row=>row.source===guide.source&&row.recipe?.name===guide.name)){
      status('„'+local(guide,guide.name)+'“ ist schon installiert.',false,true);return false;
    }
    status();
    present(guide,{listed:true,linked});
    return true;
  }
  return {focus:()=>{if(!entry.hidden)draft.focus();},
    // From an installation link: only programs of the list, shown for review. Nothing is
    // loaded from any other address, and nothing is installed by the link.
    open(source){
      if(busy)return;
      back();
      return job(async()=>{
        status('Programmliste wird geladen …');
        const guide=listedGuide(source,await catalog());
        if(!guide)throw Error('Dieser Link führt zu einem Programm, das nicht in der Programmliste steht. Links öffnen nur Programme aus der Liste. Es wurde nichts geladen.');
        await presentListed(guide,true);
      })();
    },
    // From the list itself: the same review. Resolves with the installed row or null.
    review(guide){
      if(busy)return Promise.resolve(null);
      back();
      return new Promise(resolve=>{
        tell=resolve;
        job(async()=>{let shown=false;try{shown=await presentListed(guide,false);}finally{if(!shown)settle(null);}})();
      });
    }};
}

const validName=name=>typeof name==='string'&&name.length>0&&name.length<=110&&!/[\\/\x00-\x1f:*?"<>|]/.test(name)&&name!=='.'&&name!=='..';
const validPath=path=>typeof path==='string'&&path.length<=900&&path.split('/').length<=24&&path.split('/').every(validName);
const asBytes=value=>{
  if(!(value instanceof Uint8Array)&&!(value instanceof ArrayBuffer))throw Error('Inhalt muss aus Bytes bestehen.');
  const bytes=value instanceof Uint8Array?value:new Uint8Array(value);
  if(bytes.byteLength>512*1024*1024)throw Error('Datei größer als 512 MiB.');
  return bytes;
};
const shortText=(value,max)=>String(value??'').slice(0,max);

// Opens an installed program in its own window, or brings it to the front.
// "file" ({name, bytes, saveCallback, run}) is handed over once it is ready.
// Windows by installation, however they were opened, to close them on update or removal.
const running=new Map();
// chosen: {menu: index, files} for an explorer menu entry of the program.
export async function launch(item,ctx,file=null,chosen=null){
  const files=filesOf(item);
  refuseBlocked(files);
  useStyles();
  const recipe=item.recipe,program=!!recipe.start&&(item.type==='js'||item.type==='page');
  const win=ctx.createWindow({title:local(recipe,item.name)+' · Extern',iconUrl:symbolUrl(item),width:recipe.window?.width||760,height:recipe.window?.height||(program?620:525),singletonKey:'program:'+item.id});
  if(win.initialized){
    if(file)win.openFile?.(file);
    if(chosen)win.openMenu?.(chosen);
    return win;
  }
  win.initialized=true;running.set(item.id,win);
  // Only this window's own entry; a newer window may have taken its place.
  const forget=()=>{if(running.get(item.id)===win)running.delete(item.id);};
  win.cleanup=forget;
  // Files handed over while the program is still loading are kept for it.
  const early=[];
  win.openFile=f=>early.push(()=>win.openFile(f));
  win.openMenu=c=>early.push(()=>win.openMenu(c));
  const loading=node('div','ext-info','Lade Programm …');
  loading.setAttribute('role','status');win.content.append(loading);
  let data,parts;
  try{
    await ensureBlocked(files,5000);
    ({bytes:data,parts}=await readModule(item));
    refuseBlocked(files);
  }catch(error){await win.requestClose();throw error;}
  if(!win.el.isConnected)return win;
  loading.remove();
  const label=()=>local(recipe,item.name),about=()=>label()+' · '+item.version+' · Extern · Getrennt vom Desktop, ohne Netzwerk';
  const shell=node('div','ext-runtime'),info=node('div','ext-info',about());
  const stage=node('div','ext-stage'),bar=node('div','ext-actions'),log=node('pre','ext-output','Lade Programm …');
  shell.append(info,bar,log,stage);win.content.append(shell);
  const frame=node('iframe','ext-frame');frame.title=label();frame.sandbox='allow-scripts';
  frame.allow="microphone 'none'; camera 'none'; display-capture 'none'; geolocation 'none'; gamepad *";
  const fn=node('select','win-input'),args=field('JSON-Argumente','[]');
  fn.setAttribute('aria-label','Funktion');fn.translate=false;args.maxLength=24000;
  let timer,started=false,mounted=false,refused=false;
  const pending=[];
  const opened=new Map();
  const granted=Object.fromEntries(Object.entries(recipe.permissions||{}).filter(([key])=>!item.denied?.includes(key)));
  const run=btn('Ausführen',()=>{
    try{
      const input=JSON.parse(args.value);
      if(!Array.isArray(input))throw Error();
      log.textContent='';run.disabled=true;
      frame.contentWindow.postMessage({fn:fn.value,args:input},'*');watch();
    }catch{log.textContent='Argumente als JSON-Liste angeben, z. B. [2, 3].';}
  },'primary');
  run.disabled=true;
  // Hands one file to the program. Only files the user opened can be saved back.
  function remember(f){
    if(typeof f.saveCallback!=='function'&&!f.beside)return null;
    const id=crypto.randomUUID();
    opened.set(id,{name:f.name,save:f.saveCallback,beside:f.beside});
    return id;
  }
  function deliver(f){
    if(!mounted){pending.push(()=>deliver(f));return;}
    const id=remember(f);
    const bytes=f.bytes instanceof ArrayBuffer?f.bytes.slice(0):new Uint8Array(f.bytes).slice().buffer;
    frame.contentWindow.postMessage({file:{name:f.name,bytes,id,run:f.run===true}},'*',[bytes]);
  }
  win.openFile=f=>{
    if(!recipe.open){info.textContent='Dieses Programm öffnet keine Dateien.';return;}
    if(!acceptsFile(recipe,f.name)){info.textContent='Dateityp wird nicht unterstützt ('+recipe.open.accept+').';return;}
    deliver(f);
  };
  // Menu entries may add files beside the chosen ones, but never save over them.
  win.openMenu=c=>{
    if(!mounted){pending.push(()=>win.openMenu(c));return;}
    const files=c.files.map(f=>({name:f.name,path:f.path||f.name,bytes:new Uint8Array(f.bytes).slice().buffer,id:remember({name:f.name,beside:f.beside})}));
    frame.contentWindow.postMessage({menu:c.menu,files},'*',files.map(f=>f.bytes));
  };
  // A complete page is asked before its window closes, as a browser would do.
  let answered=null;
  if(recipe.start?.page)win.flush=async()=>{
    if(!mounted||!frame.isConnected)return;
    const open=await new Promise(resolve=>{
      answered=resolve;setTimeout(()=>resolve(win.dirty),1500);
      frame.contentWindow.postMessage({closing:true},'*');
    });
    answered=null;win.setDirty(open);
  };
  // Each batch maps its top-level names to free names once, so nothing is overwritten.
  const batches=new Map();
  let openFile;
  if(!program)bar.append(line('Funktion',fn),line('Argumente · JSON',args),run);
  else if(recipe.open&&!granted.folder){
    // The user picks one file; only its bytes are handed to the sandbox.
    const picker=node('input');picker.type='file';picker.accept=recipe.open.accept;picker.hidden=true;
    openFile=btn('Datei öffnen …',()=>picker.click(),'primary');openFile.disabled=true;
    picker.onchange=async()=>{
      const picked=picker.files[0];picker.value='';
      if(!picked||!mounted)return;
      if(picked.size>recipe.open.maxBytes){info.textContent='Datei größer als '+formatSize(recipe.open.maxBytes)+'.';return;}
      win.openFile({name:picked.name,bytes:await picked.arrayBuffer()});
    };
    bar.append(openFile,picker);
  }
  bar.hidden=!bar.children.length;
  // Requests from the program. Everything is checked here, outside the sandbox.
  async function answer(method,input){
    const a=Array.isArray(input)?input:[];
    const need=key=>{if(!granted[key])throw Error('Diese Freigabe hat das Programm nicht.');};
    const host=ctx.host;
    switch(method){
      case 'dirty':win.setDirty?.(a[0]===true);return true;
      // Titles always name the program, so it cannot imitate desktop dialogs.
      case 'confirm':return !!await ctx.confirm(label()+' · '+(shortText(a[0],100)||'Frage'),shortText(a[1],800));
      case 'saveFile':{
        const target=opened.get(a[0]);
        if(!target?.save)throw Error('Diese Datei wurde nicht über den Desktop geöffnet.');
        // Without the folder permission every overwrite is confirmed by the user.
        if(!granted.folder&&!await ctx.confirm('Datei überschreiben?',label()+' möchte „'+target.name+'“ speichern und die bisherige Fassung ersetzen.',{ok:'Überschreiben'}))return false;
        await target.save(target.name,asBytes(a[1]));return true;
      }
      case 'new.begin':{
        let place;
        if(a[0]===null){need('folder');place=await host.folder(granted.folder).place();}
        else{need('beside');place=opened.get(a[0])?.beside;}
        if(!place)throw Error('Neben dieser Datei kann nichts angelegt werden.');
        const id=crypto.randomUUID();batches.set(id,{place,names:new Map()});return id;
      }
      case 'new.write':{
        const batch=batches.get(a[0]);
        if(!batch)throw Error('Unbekannter Vorgang.');
        if(!validPath(a[1]))throw Error('Ungültiger Dateiname: '+shortText(a[1],80));
        const bytes=asBytes(a[2]),[top,...rest]=a[1].split('/');
        if(!batch.names.has(top))batch.names.set(top,batch.place.free(top));
        const path=[await batch.names.get(top),...rest];
        await batch.place.write(path,bytes);return path.join('/');
      }
      case 'files.list':need('folder');return host.folder(granted.folder).list();
      case 'files.read':need('folder');if(!validName(a[0]))throw Error('Ungültiger Dateiname.');return host.folder(granted.folder).read(a[0]);
      case 'files.write':need('folder');if(!validName(a[0]))throw Error('Ungültiger Dateiname.');
        await host.folder(granted.folder).write(a[0],asBytes(a[1]),a[2]?.replace===true);return true;
      case 'files.pick':{
        need('folder');
        const picked=await host.pick(item.name);
        if(!picked)return null;
        return {name:picked.name,bytes:new Uint8Array(picked.bytes),id:remember(picked)};
      }
      case 'download':{
        need('download');
        if(!validName(a[0]))throw Error('Ungültiger Dateiname.');
        const bytes=asBytes(a[1]);
        if(!await ctx.confirm('Datei herunterladen?',label()+' möchte „'+a[0]+'“ ('+formatSize(bytes.byteLength)+') herunterladen.',{ok:'Herunterladen'}))return false;
        const type=typeof a[2]==='string'&&/^[a-z]+\/[a-z0-9.+-]+$/i.test(a[2])?a[2]:'application/octet-stream';
        const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([bytes],{type}));link.download=a[0];link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);return true;
      }
      case 'assistant':{
        need('assistant');
        const c=a[0]&&typeof a[0]==='object'?a[0]:{};
        return host.assistant({name:shortText(c.name,110)||item.name,language:shortText(c.language,40)||'TypeScript',
          text:shortText(c.text,60000),selection:c.selection===true,program:c.program===true,apps:!!granted.apps},win);
      }
      case 'apps.perform':need('apps');if(!Array.isArray(a[1]))throw Error('Aktionen fehlen.');return host.apps.perform(shortText(a[0],110),a[1].slice(0,12));
      case 'apps.save':need('apps');return host.apps.save(shortText(a[0],72),shortText(a[1],200000));
      default:throw Error('Unbekannte Anfrage.');
    }
  }
  function watch(){clearTimeout(timer);timer=setTimeout(()=>{log.hidden=false;log.textContent='Zeitlimit erreicht. Bitte neu öffnen.';frame.remove();},program?45000:14000);}
  async function message(e){
    if(e.source!==frame.contentWindow||e.origin!=='null'||!frame.isConnected)return;
    const msg=e.data;
    if(msg?.ready && !started){
      started=true;
      const transfer=[data,...Object.values(parts).map(p=>p.bytes)];
      // The sandbox has no network, so it gets the translator as text.
      const i18n=await fetch('/i18n.js').then(r=>r.ok?r.text():'').catch(()=>'');
      frame.contentWindow.postMessage({type:item.type,bytes:data,recipe:recipe.hint?{...recipe,hint:local(recipe,recipe.hint)}:recipe,parts,i18n,language:getLanguage()},'*',transfer);
      return;
    }
    if(msg?.host&&program&&mounted!==null){
      const {id,method,args:input}=msg.host;
      if(!Number.isSafeInteger(id)||typeof method!=='string')return;
      answer(method,input).then(result=>frame.contentWindow?.postMessage({hostReply:{id,result}},'*'),
        error=>frame.contentWindow?.postMessage({hostReply:{id,error:shortText(error?.message||'Abgelehnt.',300)}},'*'));
      return;
    }
    if(msg?.mounted && program){
      clearTimeout(timer);mounted=true;log.hidden=true;if(openFile)openFile.disabled=false;
      for(const next of pending.splice(0))next();
      // Ready to type at once, unless the user is typing in the desktop itself.
      if(!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))frame.focus();
      return;
    }
    // A complete page gives no answer, so the desktop cannot know if it took the file.
    if(typeof msg?.handed==='string' && program){
      info.textContent=label()+' · Übergeben: '+msg.handed.slice(0,120);
      if(recipe.start.page&&recipe.hint)info.append(' · ',node('span','',local(recipe,recipe.hint)));
      frame.focus();return;
    }
    if(typeof msg?.unsavedChanges==='boolean' && program){answered?.(msg.unsavedChanges);return;}
    if(msg?.unsaved===true && program){info.textContent=label()+' · Nicht gespeichert';return;}
    if(msg?.stored===true && program){info.textContent=label()+' · Gespeichert';return;}
    if(typeof msg?.opened==='string' && program){
      info.textContent=label()+' · '+msg.opened.slice(0,120)+' · Extern';frame.focus();return;
    }
    if(typeof msg?.error==='string' && mounted){info.textContent='Fehler · '+msg.error.slice(0,300);return;}
    if(Array.isArray(msg?.names)&&!program){
      clearTimeout(timer);
      const names=msg.names.filter(n=>typeof n==='string'&&n.length<=120).slice(0,400);
      for(const name of names)fn.add(new Option(name,name));
      if(names.includes('main'))fn.value='main';else if(names.includes('default'))fn.value='default';
      run.disabled=!names.length;
      log.textContent=names.length?names.length+' Funktionen verfügbar. Funktion auswählen und Argumente als JSON-Liste übergeben.':'Keine direkt aufrufbaren Funktionen exportiert.';
    }
    if(typeof msg?.log==='string'&&log.textContent.length<28000)log.textContent+=msg.log.slice(0,2000)+'\n';
    if(typeof msg?.result==='string'){
      clearTimeout(timer);run.disabled=false;log.textContent+=msg.result.slice(0,25000);
    }
    if(typeof msg?.error==='string'){
      clearTimeout(timer);log.hidden=false;log.textContent='Fehler · '+msg.error.slice(0,500)+'\nDie Installationsanleitung passt eventuell nicht zur Quelle.';
      run.disabled=!fn.options.length;
    }
  }
  window.addEventListener('message',message);
  const switched=()=>{
    win.setTitle(label()+' · Extern');info.textContent=about();
    if(mounted)frame.contentWindow?.postMessage({language:getLanguage()},'*');
  };
  document.addEventListener('desktop-language',switched);
  win.cleanup=()=>{forget();clearTimeout(timer);window.removeEventListener('message',message);document.removeEventListener('desktop-language',switched);opened.clear();batches.clear();};
  stage.hidden=!program;watch();
  // The list arrived after the start: a blocked program is stopped at once.
  if(!catalogFresh)catalogLoading?.then(()=>{
    try{refuseBlocked(files);}
    catch(error){refused=true;clearTimeout(timer);frame.remove();win.setDirty?.(false);bar.hidden=true;log.hidden=false;log.textContent=error.message;}
  },()=>{});
  // A cut connection leaves an error page in the frame, which never answers.
  let reloads=0;
  frame.addEventListener('load',()=>setTimeout(()=>{
    if(!started&&frame.isConnected&&reloads++<3)frame.src=frame.src;
  },2500));
  runnerAddress().then(address=>{if(win.el.isConnected&&!refused){frame.src=address;stage.append(frame);}});
  if(file)win.openFile(file);
  if(chosen)win.openMenu(chosen);
  for(const next of early)next();
  return win;
}

// The service worker cannot answer for a sandboxed frame. Under an address with its
// checksum the browser itself may keep the page, so programs also open offline.
let runner;
function runnerAddress(){
  runner||=(async()=>{
    const page=await fetch('/extras/runner.html');
    if(!page.ok)throw Error();
    return '/extras/runner.html?v='+(await sha256Hex(await page.arrayBuffer())).slice(0,16);
  })().catch(()=>{runner=null;return '/extras/runner.html';});
  return runner;
}

// Installed programs that accept a file of this name, the oldest first, so that
// a new program never takes the place of another.
export async function programsFor(name){
  return (await list()).reverse().filter(row=>isProgram(row)&&row.recipe.open&&acceptsFile(row.recipe,name));
}

// Extra commands of installed programs for files selected in the explorer.
export async function menuFor(items){
  const out=[];
  for(const row of await list()){
    if(!isProgram(row))continue;
    (row.recipe.menu||[]).forEach((entry,menu)=>{if(acceptsSelection(entry,items))out.push({item:row,label:local(row.recipe,row.name)+' · '+local(row.recipe,entry.label),menu,maxBytes:512*1024*1024});});
  }
  return out;
}
