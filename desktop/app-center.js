// App-Center: every component that can be installed, in one place. Programs,
// Craft apps and modules come from the same list as "Alle Apps" (launcher.js).
import {formatSize,spaceLabel} from './storage.js';
import {addMissingExamples,clearAllInstalledApps,deleteAllOwnFiles,getStorageEstimate,testCraftSpace} from './opfs.js';
import {t} from './i18n.js';

const KINDS={program:'Programm',craft:'Craft-App',module:'Baustein'};
const GROUPS=[['craft','Craft-Apps'],['program','Erweiterungen'],['module','Bausteine für Entwicklung']];
const INTRO={
  discover:'Alles, was du installieren kannst. Programme und Anleitungen stammen von ihren Autorinnen und Autoren, K-LANI stellt nur die Installation bereit. Vor jeder Installation siehst du Quelle und Freigaben, erst danach wird das Programm geladen.',
  installed:'Das liegt in deinem Browserprofil. Start und Update erfolgen nur auf deine Auswahl.',
  updates:'Die Prüfung vergleicht jede Installation mit ihrer Quelle. Vor jedem Update wirst du gefragt.',
};

function el(tag,cls='',text=''){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
}
function button(label,run,cls=''){
  const node=el('button','win-btn '+cls,label);
  node.type='button';node.onclick=run;return node;
}

export function renderAppCenter(container,ctx){
  const {launcher}=ctx;
  let section='discover',kind='all',form=null,space={opfs:true,quota:null,usage:null,free:null};

  const shell=el('div','center-shell'),head=el('div','center-head'),tabs=el('div','center-tabs');
  tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Bereiche');
  const tabOf={};
  for(const [id,label] of [['discover','Entdecken'],['installed','Installiert'],['updates','Updates'],['add','＋ Hinzufügen']]){
    const tab=el('button','center-tab',label);
    tab.type='button';tab.setAttribute('role','tab');tab.onclick=()=>show(id);tab.dataset.section=id;
    tab.id = 'center-tab-' + id;
    tab.setAttribute('aria-controls', 'center-panel');
    tabOf[id]=tab;tabs.append(tab);
  }
  tabs.addEventListener('keydown', event => {
    const buttons = Object.values(tabOf);
    const i = buttons.indexOf(event.target);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    const tab = buttons[(next + buttons.length) % buttons.length];
    show(tab.dataset.section, false);
    tab.focus();
  });
  const search=el('input','win-input');
  search.type='search';search.placeholder='App-Center durchsuchen';search.setAttribute('aria-label',search.placeholder);
  search.oninput=()=>render();
  head.append(tabs,search);

  const body=el('div','center-body'),intro=el('p','center-intro'),bar=el('div','center-bar'),list=el('div','center-list'),add=el('div','center-add');
  body.id = 'center-panel';
  body.setAttribute('role','tabpanel');
  const filters=el('div','center-filters');
  filters.setAttribute('role','group');filters.setAttribute('aria-label','Art');
  for(const [id,label] of [['all','Alle'],...GROUPS]){
    const chip=button(label,()=>{kind=id;render();},'win-btn-sm');
    chip.dataset.kind=id;filters.append(chip);
  }
  const check=button('Updates prüfen',async()=>{
    check.disabled=true;
    try{await launcher.updateAll();}finally{check.disabled=false;render();}
  },'win-btn-primary');
  bar.append(filters,check);
  add.hidden=true;
  body.append(intro,bar,list,add);

  // Storage and settings.
  const report=el('section','storage-report'),free=el('strong'),used=el('span'),meter=el('progress');
  meter.setAttribute('aria-label','Anteil belegter Browserspeicher');
  report.append(free,used,button('Neu messen',()=>measure(),'win-btn-sm'),meter);
  const settings=el('details','center-settings'),row=el('div','settings-theme-row'),files=el('div','settings-theme-row');
  row.append(el('span','','Design'),...[['system','System'],['dark','Dunkel'],['light','Hell']].map(([mode,label])=>button(label,()=>ctx.setTheme(mode),'win-btn-sm')),
    button('Rechtliches',()=>ctx.openLegalWindow('licenses'),'win-btn-sm'));
  const note=el('span','center-note');
  note.setAttribute('role','status');
  const guarded=run=>async()=>{try{await run();}catch(error){note.textContent=error.message;}};
  files.append(
    button('Beispieldateien ergänzen',guarded(async()=>{
      const added=await addMissingExamples();
      note.textContent=added?added+(added===1?' Beispieldatei ergänzt.':' Beispieldateien ergänzt.'):'Alle Beispieldateien sind vorhanden.';
      ctx.notifyExplorerRefresh();
    }),'win-btn-sm'),
    button('Alle Craft-Apps entfernen',guarded(async()=>{
      if(!await ctx.askConfirmDialog('Alle Craft-Apps entfernen?','Alle installierten Craft-Apps werden aus deinem Browser entfernt. Deine Dateien bleiben erhalten.',{ok:'Craft-Apps entfernen'}))return;
      if(!await ctx.closeWindows(win=>win.appId))return;
      await clearAllInstalledApps();
      await ctx.syncState();
      note.textContent='Alle Craft-Apps wurden entfernt.';
    }),'win-btn-sm'),
    button('Alle eigenen Dateien löschen …',guarded(async()=>{
      if(!await ctx.askConfirmDialog('Alle eigenen Dateien und Notizen im Browser löschen?',
        'Gelöscht wird alles, was du unter „Dateien“ im Browserspeicher abgelegt hast, auch Notizen und Dateien deiner Programme. Das lässt sich nicht rückgängig machen. Ein verbundener Ordner auf deinem Gerät bleibt unberührt.',{ok:'Dateien endgültig löschen'}))return;
      if(!await ctx.closeWindows(win=>win.singletonKey!=='settings'))return;
      await deleteAllOwnFiles();
      note.textContent='Alle eigenen Dateien und Notizen im Browser wurden gelöscht.';
      ctx.notifyExplorerRefresh();
    }),'win-btn-sm win-btn-danger'),note);
  settings.append(el('summary','','Einstellungen'),row,files);
  settings.addEventListener('toggle', () => {
    if (settings.open && shell.scrollHeight > shell.clientHeight)
      settings.scrollIntoView({block:'nearest'});
  });
  shell.append(head,body,report,settings);
  container.replaceChildren(shell);

  async function measure(){
    free.textContent='Speicher wird geprüft …';
    space=await getStorageEstimate();
    free.textContent=spaceLabel(space);
    used.textContent=!space.opfs?'Dieser Browser erlaubt keine lokalen Installationen.':space.free===null?'Der Browser meldet kein Speicherlimit.':
      formatSize(space.usage)+' von '+formatSize(space.quota)+' belegt · Schätzung für diese Website';
    meter.hidden=!space.opfs||space.free===null;
    meter.max=space.quota||1;meter.value=space.usage||0;
    report.classList.toggle('is-low',!space.opfs||space.free!==null&&space.free<32*1024*1024);
    // The hints about missing space in the list depend on this.
    render();
  }

  function spaceTest(item){
    const test=el('button','space-test','Platz testen');
    test.type='button';test.title='Kurz eine leere Testdatei in dieser Größe anlegen und sofort entfernen';
    test.setAttribute('aria-label','Platz für '+item.name+' testen');
    test.onclick=async()=>{
      test.disabled=true;test.textContent='Teste …';
      try{test.textContent=await testCraftSpace(item.needs)?'Platztest bestanden':'Test nicht verfügbar';}
      catch(error){test.textContent=error.name==='QuotaExceededError'?'Zu wenig Platz':'Test fehlgeschlagen';test.classList.add('space-warning');}
      finally{test.disabled=false;}
    };
    return test;
  }
  function entry(item){
    const card=el('article','center-row'),text=el('div','center-text'),name=el('button','center-name',item.name),actions=el('div','center-actions');
    card.dataset.key=item.key;
    name.type='button';name.title='Details öffnen';name.onclick=item.details;
    const size=item.installed?item.bytes&&formatSize(item.bytes):item.needs&&'≈ '+formatSize(item.needs);
    const meta=el('small','center-meta',[KINDS[item.kind],item.category,item.by,item.version,size].filter(Boolean).join(' · '));
    text.append(name,el('p','',item.detail),meta);
    if(!item.installed&&item.kind==='craft'&&item.needs){
      if(space.free!==null&&item.needs>space.free)meta.append(' · ',el('span','space-warning','Zu wenig Platz'));
      meta.append(' · ',spaceTest(item));
    }
    if(item.home){
      const link=el('a','center-link','Quelle ↗');
      link.href=item.home;link.target='_blank';link.rel='noopener noreferrer';
      meta.append(' · ',link);
    }
    // What it may reach matters more here than version or licence, those are in the details.
    if(item.access)text.append(el('small','center-meta center-access',item.access));
    if(item.update)actions.append(button(item.latest?'Auf '+item.latest+' aktualisieren':'Aktualisieren',item.refresh,'win-btn-primary'));
    actions.append(button(item.available===false?'Details':item.action,item.run,item.installed||item.available===false?'':'win-btn-primary'));
    if(item.installed&&item.action!=='Entfernen')actions.append(button('Entfernen',item.remove,'win-btn-danger'));
    if(item.menu){
      const more=button('⋯',event=>{const r=more.getBoundingClientRect();item.menu(event.clientX||r.left,event.clientY||r.bottom,more);},'center-more');
      more.setAttribute('aria-label','Aktionen für '+item.name);actions.append(more);
    }
    const icon=item.icon();
    icon.classList.add('center-icon');
    card.append(icon,text,actions);
    return card;
  }
  function render(){
    const all=launcher.items(),installed=all.filter(x=>x.installed),updates=installed.filter(x=>x.update);
    tabOf.installed.textContent='Installiert · '+installed.length;
    tabOf.updates.textContent=updates.length?'Updates · '+updates.length:'Updates';
    for (const [id,tab] of Object.entries(tabOf)) {
      tab.setAttribute('aria-selected', String(id===section));
      tab.tabIndex = id===section ? 0 : -1;
    }
    body.setAttribute('aria-labelledby', tabOf[section].id);
    const adding=section==='add';
    add.hidden=!adding;search.hidden=intro.hidden=bar.hidden=list.hidden=adding;
    if(adding)return;
    intro.textContent=INTRO[section];
    const hasModules=all.some(x=>x.kind==='module');
    if(!hasModules&&kind==='module')kind='all';
    filters.hidden=section==='updates';check.hidden=section==='discover';
    check.disabled=!installed.some(x=>x.check);
    for(const chip of filters.children){
      chip.hidden=chip.dataset.kind==='module'&&!hasModules;
      chip.setAttribute('aria-pressed',String(chip.dataset.kind===kind));
    }
    const q=search.value.trim().toLowerCase();
    const shown=(section==='discover'?all:section==='installed'?installed:updates)
      .filter(x=>section==='updates'||kind==='all'||x.kind===kind)
      .filter(x=>!q||[x.name,x.detail,t(x.detail||''),x.by,x.category,t(x.category||''),...x.words].some(w=>w?.toLowerCase().includes(q)));
    const top=body.scrollTop,nodes=[],at=list.contains(document.activeElement)&&document.activeElement;
    const spot=at&&[at.closest('[data-key]')?.dataset.key,[...at.closest('[data-key]')?.querySelectorAll('button,a')||[]].indexOf(at)];
    for(const [id,label] of GROUPS){
      const part=shown.filter(x=>x.kind===id);
      if(part.length)nodes.push(el('h3','center-group',label),...part.map(entry));
    }
    if(section==='discover'&&!all.some(x=>x.kind==='program'&&!x.installed)&&(launcher.loading()||launcher.problem()))
      nodes.unshift(el('p','center-empty',launcher.problem()||'Programmliste wird geladen …'));
    if(!nodes.length)nodes.push(el('p','center-empty',q || (section==='installed' && installed.length) ? 'Kein Treffer.':section==='installed'?'Noch nichts installiert. Unter „Entdecken“ findest du alle Programme.'
      :section==='updates'?'Keine offenen Updates. „Updates prüfen“ sucht nach neuen Versionen.':'Keine Einträge.'));
    list.replaceChildren(...nodes);
    body.scrollTop=top;
    if(spot)[...list.children].find(row=>row.dataset.key===spot[0])?.querySelectorAll('button,a')[spot[1]]?.focus({preventScroll:true});
  }
  // Switching keeps the address form and what was typed there.
  function show(next, focusField=true){
    if(!Object.hasOwn(tabOf,next))return;
    if(next!==section){section=next;search.value='';render();body.scrollTop=0;shell.scrollTop=0;}
    if(next!=='add')return;
    if(form)return form.then(f=>{if(focusField && section===next)f?.focus();return f;});
    return form=import('./extras/library.js').then(({addForm})=>addForm(add,ctx.extras(),{sample:launcher.sample,leave:()=>show('discover'),done:async(name,row)=>{
      show('installed');
      ctx.notify(name+' installiert',4000);
      if(row?.recipe?.start)await launcher.open(row);
    }})).then(f=>{if(focusField && section===next)f.focus();return f;},error=>{form=null;add.textContent=error.message;});
  }
  launcher.opened();
  render();
  measure().catch(()=>{});
  // Installing and removing changes the free space.
  const stock=()=>launcher.items().filter(x=>x.installed).map(x=>x.key+x.bytes).join();
  let known=stock();
  function refresh(){
    const next=stock();
    if(next===known)return render();
    known=next;render();measure().catch(()=>{});
  }
  return {refresh,measure,show,setSearch(q){show('discover',false);search.value=q||'';render();},install:source=>show('add',false).then(f=>f?.open(source)),review:guide=>show('add',false).then(f=>f?.review(guide)??null)};
}
