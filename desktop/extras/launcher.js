// Everything the desktop can start or install as one list: installed programs,
// the public program list and the Craft apps ("crafts"). "Alle Apps", the
// App-Center, the dock and the control centre all read items() from here.
import {t} from '../i18n.js';
import {listPermissions} from './recipe.js';
import {programLogo} from '../program-logos.js';
import {changeIcon} from '../own-icons.js';
import {catalog,keptPrograms,installedPrograms,isLegacy,isProgram,localText,catalogIcon,symbolUrl,updateInstalled,removeInstalled,launch} from './library.js';

const byId=id=>document.getElementById(id);
export function setupLauncher({systems,crafts,openSystem,refreshCrafts,updateCraft,ownPrograms,hideMenu,notify,menu,menuItem,separator,context,dock,openCenter,showDetails}){
  let rows=[],{fresh,guides}=keptPrograms(),busy='',problem='',loading=null;
  // Updates that were found but not installed: id -> true.
  const waiting=new Set();
  const search=byId('start-search'),results=byId('start-results');
  const guideOf=x=>x.recipe||x;
  const nameOf=x=>localText(guideOf(x),x.name);
  const textOf=(x,key)=>localText(guideOf(x),guideOf(x)[key]);
  const changed=()=>document.dispatchEvent(new Event('desktop-items'));

  // One change at a time. Dialogs close the menu, so progress shows on the desktop.
  async function job(name,fn){
    if(busy){notify(t(busy+' wird noch bearbeitet.'),4000);return;}
    busy=name;hideMenu();
    try{return await fn(text=>notify(name+' · '+t(text)));}
    catch(error){notify(name+' · '+t(error.message||'Aktion fehlgeschlagen.'),9000);}
    finally{busy='';}
  }
  const open=row=>{hideMenu();return launch(row,context()).catch(error=>notify(t(error.message),7000));};
  // Catalogue, search and links lead to the same review in the App-Center.
  const install=async guide=>{hideMenu();return (await openCenter('add'))?.center?.review(guide);};
  async function newest(row,step,list){
    const done=await updateInstalled(row,context(),step,list);
    if(done===null)waiting.add(row.id);else waiting.delete(row.id);
    changed();
    return done;
  }

  function extension(guide,row){
    const x=row||guide,legacy=!!row&&isLegacy(row),start=row?isProgram(row):!!guide.start,kind=legacy||start?'program':'module';
    const listed=guideOf(guide||row),home=listed.homepage;
    const item={
      key:row?'program:'+row.id:'guide:'+guide.source+' '+guide.name,kind,name:row?nameOf(row):nameOf(guide),
      detail:legacy?'Bitte neu installieren':localText(listed,listed.description)||listed.source,
      category:localText(listed,listed.category),by:localText(listed,listed.author),license:listed.license,home,origin:listed.source,
      logo:programLogo(x)?.link,
      access:legacy?'':(list=>list.length?'Abgeschottet, fragt nach Freigaben: '+list.length:'Abgeschottet, ohne Freigaben')(listPermissions(listed)),
      words:[x.name,listed.description,listed.category,listed.author],
      installed:!!row,legacy,version:row?.version,bytes:row?.bytes,update:!!row&&waiting.has(row.id),dockable:!!row&&start,
      icon:()=>catalogIcon(x),iconUrl:symbolUrl(x),
      action:row?legacy?'Entfernen':'Öffnen':'Installieren',
      run:()=>row?legacy?item.remove():open(row):install(guide),
      details:()=>showDetails(item,row||guide),
    };
    if(row){
      item.remove=()=>job(item.name,async()=>{if(await removeInstalled(row,context())){waiting.delete(row.id);notify(item.name+' entfernt.',4000);}});
      if(!legacy){
        item.check=(step,list)=>newest(row,step,list);
        item.refresh=()=>job(item.name,async step=>{
          const done=await newest(row,step);
          notify(done===null?item.name+' · '+t('Update übersprungen'):item.name+(done?' wurde aktualisiert.':' ist aktuell.'),5000);
        });
      }
      item.menu=(x,y,anchor)=>menu([
        ...(legacy?[]:[menuItem('Öffnen',false,item.run),menuItem('Update prüfen',false,item.refresh)]),
        ...(item.dockable?[menuItem(dock.shows(item.key)?'Aus der Leiste nehmen':'In der Leiste zeigen',false,()=>dock.toggle(item.key))]:[]),
        ...(legacy?[]:[menuItem('Symbol ändern …',false,()=>{hideMenu();changeIcon(item.key,item.name,()=>symbolUrl(row));})]),
        menuItem('Details',false,item.details),
        ...(home?[menuItem('Quelle öffnen',false,()=>window.open(home,'_blank','noopener,noreferrer'))]:[]),
        separator(),menuItem('Entfernen',false,item.remove),
      ],x,y,anchor);
    }
    return item;
  }
  // Craft apps first, then installed and listed programs, then modules.
  function items(){
    const used=new Set(),own=[...rows].reverse().map(row=>{
      const guide=guides.find(g=>g.source===row.source&&g.name===row.recipe?.name);
      if(guide)used.add(guide);
      return extension(guide,row);
    });
    const all=[...own,...guides.filter(g=>!used.has(g)).map(g=>extension(g,null))];
    return [...crafts(),...all.filter(x=>x.kind==='program'),...all.filter(x=>x.kind==='module')];
  }

  // Newest state of everything installed. Each result is counted on its own.
  async function updateAll(){
    const current=items().filter(x=>x.installed&&x.check);
    if(!current.length)return;
    await job(t('Updates'),async step=>{
      const count={done:0,skipped:0,failed:0};
      let list=null;
      try{list=await renew();}catch{/* each program reports its own problem */}
      if(current.some(x=>x.kind==='craft'))await refreshCrafts().catch(()=>{});
      for(const {key} of current){
        const item=items().find(x=>x.key===key);
        if(!item)continue;
        step(item.name+' wird geprüft …');
        try{
          const result=await item.check(()=>{},list);
          if(result)count.done++;else if(result===null)count.skipped++;
        }catch(error){count.failed++;console.warn(item.name,error);}
      }
      const parts=[[count.done,'aktualisiert'],[count.skipped,'übersprungen'],[count.failed,'fehlgeschlagen']]
        .filter(([n])=>n).map(([n,word])=>n+' '+t(word));
      notify(parts.join(' · ')||'Alles ist aktuell.',7000);
    });
  }

  function button(label,fn,cls=''){
    const el=document.createElement('button');
    el.type='button';el.className=cls;el.textContent=label;el.onclick=fn;return el;
  }
  function more(item){
    const el=button('⋯',event=>{const r=el.getBoundingClientRect();item.menu(event.clientX||r.left,event.clientY||r.bottom,el);},'start-ext-more');
    el.setAttribute('aria-label','Aktionen für '+item.name);
    return el;
  }
  function card(item){
    const box=document.createElement('div'),main=button('',item.run,'start-ext-main');
    box.className='start-ext'+(item.installed?' installed':'');
    const label=document.createElement('span'),detail=document.createElement('small');
    label.textContent=item.name;detail.textContent=item.update?'Update verfügbar':item.detail;
    label.append(detail);main.append(item.icon(),label);main.title=item.detail;
    box.append(main,button(item.action,item.run,'win-btn'+(item.installed?'':' win-btn-primary')));
    if(item.menu){
      box.append(more(item));
      box.oncontextmenu=event=>{event.preventDefault();item.menu(event.clientX,event.clientY,box.lastChild);};
    }
    return box;
  }
  function render(){
    const all=items(),mine=all.filter(x=>x.installed&&x.kind!=='module');
    byId('start-mine-section').hidden=!mine.length;
    byId('start-mine').replaceChildren(...mine.map(card));
    renderCreate();
    renderResults();
  }
  // "Mit KI erstellen" needs an installed editor for TypeScript programs.
  const editor=()=>guides.find(g=>g.permissions?.apps&&g.open?.accept.split(',').some(x=>x.trim()==='.ts'));
  const canCreate=()=>rows.some(row=>isProgram(row)&&row.recipe.permissions?.apps&&row.recipe.open?.accept.split(',').some(x=>x.trim()==='.ts'));
  function renderCreate(){
    const el=byId('create-program'),guide=!canCreate()&&editor();
    // Without own programs the editor is already offered right below.
    byId('start-own-row').hidden=!canCreate()&&!ownPrograms().length;
    el.textContent=guide?nameOf(guide)+' installieren …':'✧ Mit KI erstellen';
    el.title=guide?'Eigene Programme brauchen einen installierten Editor.':'';
  }

  // Search: one list of hits. Arrows move the choice, Enter runs what the row says.
  let hits=[],chosen=0;
  function find(query){
    const all=[
      ...systems.map(s=>({name:s.name,detail:s.tagline,words:[s.tagline],action:'Öffnen',icon:()=>Object.assign(document.createElement('img'),{src:s.iconUrl,alt:''}),run:()=>{hideMenu();openSystem(s.id);}})),
      ...ownPrograms().map(p=>({name:p.name,detail:'Eigenes Programm',words:[],action:'Starten',own:true,icon:()=>Object.assign(document.createElement('span'),{className:'start-own-icon',textContent:'▶'}),run:p.run})),
      ...items().filter(x=>x.installed),
    ];
    const rank=x=>{
      const names=[x.name,t(x.name)].map(n=>n.toLowerCase());
      if(names.includes(query))return 0;
      if(names.some(n=>n.startsWith(query)))return 1;
      if(names.some(n=>n.includes(query)))return 2;
      return [x.detail,t(x.detail||''),x.by,x.category,...x.words].some(w=>w?.toLowerCase().includes(query))?3:9;
    };
    return all.map(x=>[rank(x),x]).filter(([n])=>n<9)
      .sort((a,b)=>a[0]-b[0]||Number(!!b[1].installed)-Number(!!a[1].installed)).map(([,x])=>x);
  }
  function choose(n){
    chosen=n;
    results.querySelectorAll('[role=option]').forEach((el,i)=>{
      el.setAttribute('aria-selected',String(i===n));
      if(i===n){search.setAttribute('aria-activedescendant',el.id);el.scrollIntoView({block:'nearest'});}
    });
    if(!hits.length)search.removeAttribute('aria-activedescendant');
  }
  function renderResults(){
    const query=search.value.trim().toLowerCase();
    byId('start-home').hidden=!!query;results.hidden=!query;
    search.setAttribute('aria-expanded',String(!!query));
    if(!query){hits=[];search.removeAttribute('aria-activedescendant');return;}
    hits=find(query).slice(0,40);
    byId('start-count').textContent=hits.length===1?'1 Treffer':hits.length+' Treffer';
    byId('start-empty').hidden=!!hits.length;
    byId('start-hits').replaceChildren(...hits.map((item,i)=>{
      const el=document.createElement('div');
      el.id='start-hit-'+i;el.className='start-hit';el.setAttribute('role','option');
      const label=document.createElement('span'),detail=document.createElement('small'),action=document.createElement('span');
      label.textContent=item.name;if(item.own)label.translate=false;
      detail.textContent=item.detail||'';label.append(detail);
      action.className='start-hit-action';action.textContent=item.available===false?'Details':item.action;
      el.append(item.icon(),label,action);
      el.onclick=()=>item.run();
      el.onpointermove=()=>{if(chosen!==i)choose(i);};
      if(item.menu)el.oncontextmenu=event=>{event.preventDefault();item.menu(event.clientX,event.clientY,el);};
      return el;
    }));
    choose(0);
  }
  const clear=()=>{search.value='';renderResults();search.focus();};
  search.addEventListener('input',renderResults);
  search.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&search.value){event.preventDefault();event.stopPropagation();clear();return;}
    if(!hits.length)return;
    const step={ArrowDown:1,ArrowUp:-1}[event.key];
    if(step){event.preventDefault();choose((chosen+step+hits.length)%hits.length);}
    else if(event.key==='Enter'&&!event.isComposing){event.preventDefault();hits[chosen]?.run();}
  });
  byId('start-clear').onclick=clear;
  byId('start-open-center').onclick=()=>{const q=search.value.trim();hideMenu();openCenter('discover',q);};

  async function refresh(){rows=await installedPrograms();render();changed();return rows;}
  function renew(){
    return loading??=catalog().then(next=>{guides=next;fresh=true;problem='';setTimeout(()=>{fresh=false;},10*60000);return next;},
      error=>{problem=error.message;throw error;}).finally(()=>{loading=null;render();changed();});
  }
  // Called when the menu or the App-Center opens. The list is renewed at most every ten minutes.
  function opened(){
    render();
    if(!fresh)renew().catch(()=>{});
  }
  document.addEventListener('desktop-language',()=>{render();changed();});
  return {refresh,render,opened,updateAll,open,items,canCreate,
    problem:()=>problem,loading:()=>!guides.length&&!problem,
    sample:()=>guides.find(g=>g.open),
    installEditor:()=>{const guide=editor();return guide?install(guide):openCenter('discover');},
  };
}
