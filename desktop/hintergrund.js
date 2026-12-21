// Display choices live only in this browser profile. The default stays the original lake.
const get = id => document.getElementById(id);
const panel = get('wall-picker'), layer = get('wall-layer');
const chooser = get('wall-file'), color = get('wall-color'), motion = get('wall-motion');
const key = 'desktop-wall-v1', fileName = 'desktop-wall.webp';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
let mode = ['lake','polar','rose','color','photo'].includes(prefs.mode) ? prefs.mode : 'lake';
if (/^#[0-9a-f]{6}$/i.test(prefs.color)) color.value = prefs.color;
let moving = prefs.moving !== false, photo = null, draw, painting = 0, timer, resizeTimer;
let clock = 4;
const animated = () => mode === 'polar' || mode === 'rose';
const note = message => { get('wall-message').textContent = message; };
const save = () => {
  try { localStorage.setItem(key,JSON.stringify({mode,color:color.value,moving})); }
  catch { note('Auswahl nur für dieses Fenster gespeichert.'); }
};
function playback() {
  clearTimeout(timer);
  motion.disabled = reduce.matches;
  motion.checked = moving && !reduce.matches;
  get('wall-reduced').hidden = !(animated() && reduce.matches);
  const covered = [...document.querySelectorAll('.win-window:not(.is-minimized)')].some(win =>
    win.classList.contains('is-maximized') || (win.offsetWidth >= innerWidth - 2 && win.offsetHeight >= innerHeight - 130));
  if (!draw || !motion.checked || document.hidden || covered) return;
  let last = performance.now();
  function frame() {
    const now = performance.now();
    clock += Math.min(.25,(now-last)/1000);
    last = now;
    draw(clock);
    timer = setTimeout(frame, Math.max(50,84-(performance.now()-now)));
  }
  timer = setTimeout(frame,84);
}
async function render() {
  const request = ++painting;
  draw = null;
  playback();
  document.body.dataset.wall = mode;
  for (const button of panel.querySelectorAll('[data-wall]'))
    button.setAttribute('aria-pressed',String(button.dataset.wall === mode));
  get('wall-local').hidden = !photo;
  motion.parentElement.hidden = !animated();
  layer.hidden = mode === 'lake';
  layer.width = layer.height = 1;
  if (mode === 'color') {
    const [r,g,b] = color.value.slice(1).match(/../g).map(x=>parseInt(x,16));
    document.body.dataset.ink = r*.299+g*.587+b*.114 > 144 ? 'dark' : 'light';
    const ctx = layer.getContext('2d');
    ctx.fillStyle = color.value;
    ctx.fillRect(0,0,1,1);
  } else if (mode === 'photo' && photo) {
    layer.width = photo.width;
    layer.height = photo.height;
    layer.getContext('2d').drawImage(photo,0,0);
  } else if (animated()) {
    const {polarLake} = await import('./nordlicht.js');
    if (painting !== request) return;
    const scale = Math.min(1.5,devicePixelRatio,1440/innerWidth,1080/innerHeight);
    layer.width = Math.max(2,Math.round(innerWidth*scale));
    layer.height = Math.max(2,Math.round(innerHeight*scale));
    draw = polarLake(layer,mode==='rose');
    draw(clock);
    playback();
  }
}
function refresh() {
  render().catch(() => { layer.hidden=true; note('Hintergrund nicht verfügbar.'); });
}
function setMode(next) {
  mode = next;
  note('Die Auswahl bleibt in diesem Browser.');
  save();
  refresh();
}
for (const button of panel.querySelectorAll('[data-wall]')) button.onclick = () => setMode(button.dataset.wall);
motion.onchange = () => { moving = motion.checked; save(); playback(); };
color.oninput = () => setMode('color');
reduce.addEventListener('change',playback);
document.addEventListener('visibilitychange',playback);
const windows = get('window-layer');
if (windows) new MutationObserver(records => {
  if (draw && records.some(record=>record.target === windows || record.target.classList?.contains('win-window'))) playback();
}).observe(windows,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
window.addEventListener('resize',() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if(animated()) refresh(); },150);
});
get('desktop-stage')?.addEventListener('contextmenu',event => {
  if (event.target !== event.currentTarget && event.target.id !== 'desktop-icons') return;
  event.preventDefault();
  panel.showPopover();
});
get('wall-browse').onclick = () => chooser.click();
chooser.onchange = async () => {
  const file = chooser.files[0];
  chooser.value = '';
  if (!file) return;
  if (!['image/jpeg','image/webp','image/avif','image/png'].includes(file.type) || file.size > 16*1024*1024) {
    note('PNG, JPEG, WebP oder AVIF bis 16 MiB wählen.');
    return;
  }
  const browse = get('wall-browse');
  browse.disabled = true;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1,2560/Math.max(image.width,image.height));
    const buffer = document.createElement('canvas');
    buffer.width = Math.max(1, Math.round(image.width*scale));
    buffer.height = Math.max(1, Math.round(image.height*scale));
    buffer.getContext('2d').drawImage(image,0,0,buffer.width,buffer.height);
    image.close();
    const blob = await new Promise(resolve=>buffer.toBlob(resolve,'image/webp',.9));
    if (!blob) throw Error();
    let stored = false;
    try {
      const root = await navigator.storage.getDirectory();
      const handle = await root.getFileHandle(fileName,{create:true});
      const stream = await handle.createWritable();
      try { await stream.write(blob); await stream.close(); stored = true; }
      catch (err) { await stream.abort().catch(()=>{}); throw err; }
    } catch { /* Still offer an in-memory preview. */ }
    photo?.close();
    photo = await createImageBitmap(blob);
    if (stored) setMode('photo');
    else {
      mode='photo';
      refresh();
      note('Auswahl nur für dieses Fenster gespeichert.');
    }
  } catch { note('Hintergrund nicht verfügbar.'); }
  finally { browse.disabled=false; }
};
get('wall-remove').onclick = async () => {
  try {
    if (navigator.storage?.getDirectory) {
      const root=await navigator.storage.getDirectory();
      await root.removeEntry(fileName).catch(e=>{if(e.name!=='NotFoundError')throw e;});
    }
    photo?.close();
    photo = null;
    setMode(mode==='photo'?'lake':mode);
  } catch { note('Bild konnte nicht entfernt werden.'); }
};
async function restore() {
  if (mode !== 'photo') refresh();
  try {
    const root=await navigator.storage.getDirectory();
    const file=await (await root.getFileHandle(fileName)).getFile();
    const restored=await createImageBitmap(file);
    if (photo) restored.close(); else photo=restored;
    get('wall-local').hidden=false;
  } catch { if (mode==='photo') mode='lake'; }
  if (mode==='photo' || !painting) refresh();
}
restore();
