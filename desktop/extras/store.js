import {estimateStorage,checkSpace,testSpace} from '../storage.js';
import {sha256Hex} from '../zip.js';
import {persist} from '../network.js';

async function copyDir(from,to){
  for await(const [name,entry] of from.entries()){
    if(entry.kind==='directory')await copyDir(entry,await to.getDirectoryHandle(name,{create:true}));
    else await put(to,name,await entry.getFile());
  }
}
// One-time move from the folder of the former platform name. A copy that
// stopped halfway is redone, because index.json is written last.
let moved;
function migrate(root){
  return moved??=lockName('desktop-extras-move',async()=>{
    const old=await root.getDirectoryHandle('craft-extras').catch(()=>null);
    if(!old)return;
    const fresh=await root.getDirectoryHandle('desktop-extras').catch(()=>null);
    if(fresh&&await fresh.getFileHandle('index.json').catch(()=>null)){await root.removeEntry('craft-extras',{recursive:true});return;}
    if(fresh)await root.removeEntry('desktop-extras',{recursive:true});
    const next=await root.getDirectoryHandle('desktop-extras',{create:true});
    for await(const [name,entry] of old.entries())if(name!=='index.json'){
      if(entry.kind==='directory')await copyDir(entry,await next.getDirectoryHandle(name,{create:true}));
      else await put(next,name,await entry.getFile());
    }
    const index=await old.getFileHandle('index.json').catch(()=>null);
    if(index)await put(next,'index.json',await index.getFile());
    await root.removeEntry('craft-extras',{recursive:true});
  }).catch(error=>{moved=null;throw error;});
}
async function base(){
  const root=await navigator.storage.getDirectory();
  await migrate(root);
  return root.getDirectoryHandle('desktop-extras',{create:true});
}
async function put(dir,name,data){
  const file=await dir.getFileHandle(name,{create:true});
  const sink=await file.createWritable();
  try{await sink.write(data);await sink.close();}
  catch(error){await sink.abort().catch(()=>{});throw error;}
}
export async function list(){
  const root=await base();
  try {
    const json=await(await(await root.getFileHandle('index.json')).getFile()).text();
    const rows=JSON.parse(json);
    if(!Array.isArray(rows) || rows.some(r=>!r || !/^[a-f0-9-]{36}$/.test(r.folder)))throw Error('Modulliste nicht lesbar.');
    return rows;
  }catch(error){if(error.name==='NotFoundError')return [];throw error;}
}
const lockName=(name,fn)=>navigator.locks?.request?navigator.locks.request(name,fn):fn();
const lock=fn=>lockName('desktop-extras',fn);
async function change(row,old,fill){
  return lock(async()=>{
    const root=await base(), rows=await list();
    const before=rows.find(item=>item.id===(row||old).id);
    if(before?.folder!==old?.folder)throw Error('Bibliothek geändert. Bitte erneut öffnen.');
    const next=rows.filter(item=>item.id!==(row||old).id);
    if(row){
      if(next.some(item=>item.source===row.source))throw Error('Diese Quelle ist schon in deiner Bibliothek.');
      checkSpace(await estimateStorage(),row.bytes);
      await testSpace(row.bytes);
      row.folder=crypto.randomUUID();
      // An update keeps its place, so nothing else in the desktop moves.
      next.splice(old?rows.indexOf(before):0,0,row);
    }
    try{
      if(row)await fill(await root.getDirectoryHandle(row.folder,{create:true}));
      await put(root,'index.json',JSON.stringify(next));
    }catch(error){
      if(row)await root.removeEntry(row.folder,{recursive:true}).catch(()=>{});
      throw error;
    }
    if(old)await root.removeEntry(old.folder,{recursive:true});
    return next;
  });
}
export function remove(row){return change(null,row);}
// One install = the main file ("payload") plus optional named parts.
export function storeModule(meta,data,old,parts={}){
  const info={};
  let bytes=data.byteLength;
  for(const [name,part] of Object.entries(parts)){
    const {source,version,hash,type,license}=part.meta;
    info[name]={source,version,hash,type,license,bytes:part.data.byteLength};
    bytes+=part.data.byteLength;
  }
  const row={...meta,id:old?.id||crypto.randomUUID(),bytes,main:data.byteLength,parts:Object.keys(info).length?info:undefined};
  return change(row,old,async dir=>{
    await put(dir,'payload',data);
    for(const [name,part] of Object.entries(parts))await put(dir,'part-'+name,part.data);
  });
}
export async function readModule(meta){
  if(meta.appHash||!meta.recipe)throw Error('Ältere Installation. Bitte entfernen und neu installieren.');
  const dir=await(await base()).getDirectoryHandle(meta.folder);
  const read=async(file,size,hash)=>{
    const bytes=await(await(await dir.getFileHandle(file)).getFile()).arrayBuffer();
    if(bytes.byteLength!==size || await sha256Hex(bytes)!==hash)throw Error('Prüfsumme geändert. Bitte erneut installieren.');
    return bytes;
  };
  const bytes=await read('payload',meta.main??meta.bytes,meta.hash);
  const parts={};
  for(const [name,part] of Object.entries(meta.parts||{}))parts[name]={type:part.type,bytes:await read('part-'+name,part.bytes,part.hash)};
  return {bytes,parts};
}
// A guide may live at any public address; it is fetched like a component,
// but must be small JSON. It is validated by the caller.
export async function loadGuide(url){
  const response=await loadSource(url);
  if(!response.guide)throw Error('Unter dieser Adresse liegt keine Installationsanleitung.');
  return response.guide;
}

export async function loadSource(source){
  if(!source || source.length>600 || /[?#%\\\s]/.test(source) || /^https?:\/\/[^/]*@/i.test(source))throw Error('Nur öffentliche Quellen ohne Parameter und Zugangsdaten verwenden.');
  const {r,data}=await persist(async()=>{
    const r=await fetch('/api/component?source='+encodeURIComponent(source),{
      headers:{'X-Desktop-Import':'1'},cache:'no-store',signal:AbortSignal.timeout(60000)
    });
    return {r,data:await r.arrayBuffer()};
  });
  const json=()=>JSON.parse(new TextDecoder().decode(data));
  if(!r.ok){
    let reason;try{reason=json().error;}catch{}
    throw Error(reason||'Quelle nicht verfügbar (HTTP '+r.status+').');
  }
  if(r.headers.get('content-type')?.includes('application/json'))return json();
  const meta=JSON.parse(decodeURIComponent(r.headers.get('x-module-info')));
  if(!data.byteLength || data.byteLength>32*1024*1024)throw Error('Leere oder zu große Datei.');
  const hash=await sha256Hex(data);
  if(meta.digest && meta.digest!=='sha256:'+hash)throw Error('Die GitHub-Prüfsumme stimmt nicht überein.');
  if(meta.type==='wasm'){
    if(!WebAssembly.validate(data))throw Error('Kein gültiges WebAssembly-Modul.');
  }else{
    const start=new TextDecoder().decode(data.slice(0,512));
    const html=/^\s*<(?:!doctype|html)/i.test(start);
    if(meta.type==='page'){if(!html)throw Error('Keine HTML-Datei.');}
    else if(html||(meta.type!=='data'&&start.includes('\0')))throw Error(meta.type==='data'?'Webseite statt Datendatei erhalten.':'Keine JavaScript-Datei.');
  }
  return {meta:{...meta,source,hash},data};
}
// esm.sh bundles may import esm.sh's small Node polyfills ("/node/process.mjs").
// The sandbox has no network, so they are inlined as data: URLs at install time.
const nodeImport=/(from|import)\s*"(\/node\/[a-z0-9_]{1,40}\.mjs)"/g;
// Shared by all parts of one page session: each polyfill is fetched once.
const polyfills=new Map();
export async function loadPart(source){
  const loaded=await loadSource(source);
  if(loaded.guide||loaded.files)throw Error('Bestandteil '+source.slice(0,80)+' ist keine einzelne Datei.');
  return withPolyfills(loaded);
}
export async function withPolyfills(loaded){
  if(loaded.meta?.type!=='js')return loaded;
  const text=new TextDecoder().decode(loaded.data);
  if(!text.includes('"/node/'))return loaded;
  const cache=polyfills,seen=new Set();
  async function inline(code,depth){
    if(depth>5)throw Error('Zu tief verschachtelte Polyfills.');
    for(const [, ,path] of code.matchAll(nodeImport)){
      seen.add(path);
      if(cache.has(path))continue;
      cache.set(path,null);
      const dep=await loadSource('https://esm.sh'+path);
      let inner;
      try{inner=await inline(new TextDecoder().decode(dep.data),depth+1);}
      catch(error){cache.delete(path);throw error;}
      const b64=btoa(Array.from(new TextEncoder().encode(inner),c=>String.fromCharCode(c)).join(''));
      cache.set(path,'data:text/javascript;base64,'+b64);
    }
    return code.replace(nodeImport,(_,kw,path)=>{
      if(!cache.get(path))throw Error('Zyklische Polyfills.');
      return kw+' "'+cache.get(path)+'"';
    });
  }
  const data=new TextEncoder().encode(await inline(text,0)).buffer;
  return {meta:{...loaded.meta,hash:await sha256Hex(data),inlined:[...seen]},data};
}
