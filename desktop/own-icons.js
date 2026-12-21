// Symbols the user puts in place of the original ones. The desktop offers no
// pictures of its own for this: the user picks a file, pastes or drops one.
// It is scaled down, kept in this browser only and never sent anywhere.
const KEY = 'desktop-icons';
const SIZE = 128;
const byId = (id) => document.getElementById(id);

function load() {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(KEY)) || {});
    return new Map(saved.filter(([, url]) => typeof url === 'string' && /^data:image\/(?:webp|png);base64,/.test(url)));
  } catch {
    return new Map();
  }
}
let icons = load();
const changed = () => document.dispatchEvent(new Event('desktop-icons'));
addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return;
  icons = load();
  changed();
});

export const ownIcon = (key) => icons.get(key);
// A copy of the app whose symbol follows the choice of the user.
export const withOwnIcon = (app) => ({ ...app, get iconUrl() { return ownIcon(app.id) || app.iconUrl; } });

export function setOwnIcon(key, url) {
  const next = new Map(icons);
  if (url) next.set(key, url);
  else if (!next.delete(key)) return;
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(next)));
  icons = next;
  changed();
}

// Drawing the picture again leaves only its pixels: no scripts, no metadata.
async function scaled(file) {
  const address = URL.createObjectURL(file), img = new Image();
  try {
    img.src = address;
    await img.decode();
    const width = img.naturalWidth || SIZE, height = img.naturalHeight || SIZE, scale = SIZE / Math.max(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const pen = canvas.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(img, (SIZE - width * scale) / 2, (SIZE - height * scale) / 2, width * scale, height * scale);
    return canvas.toDataURL('image/webp', 0.92);
  } catch {
    throw new Error('Das Bild lässt sich nicht lesen. Nimm PNG, JPG, WebP, SVG oder ICO.');
  } finally {
    URL.revokeObjectURL(address);
  }
}

// "current" returns the address of the symbol that is shown right now.
export function changeIcon(key, name, current) {
  const dialog = byId('icon-dialog'), input = byId('icon-dialog-file'), note = byId('icon-dialog-note'), original = byId('icon-dialog-original');
  const show = () => {
    byId('icon-dialog-image').src = current();
    original.hidden = !ownIcon(key);
  };
  const use = async (file) => {
    note.textContent = '';
    try {
      if (!file) throw new Error('Das ist kein Bild.');
      const url = await scaled(file);
      try { setOwnIcon(key, url); } catch { throw new Error('Kein Platz mehr für eigene Symbole.'); }
      note.textContent = 'Symbol geändert.';
      show();
    } catch (error) {
      note.textContent = error.message;
    }
  };
  const image = (list) => [...(list || [])].find((file) => file.type.startsWith('image/') || /\.ico$/i.test(file.name));
  byId('icon-dialog-name').textContent = name;
  note.textContent = '';
  input.value = '';
  input.onchange = () => input.files.length && use(image(input.files));
  byId('icon-dialog-choose').onclick = () => input.click();
  original.onclick = () => {
    setOwnIcon(key, null);
    note.textContent = 'Original wiederhergestellt.';
    show();
    byId('icon-dialog-choose').focus();
  };
  dialog.onpaste = (event) => { event.preventDefault(); use(image(event.clipboardData.files)); };
  dialog.ondragover = (event) => { event.preventDefault(); event.stopPropagation(); };
  dialog.ondrop = (event) => { event.preventDefault(); event.stopPropagation(); use(image(event.dataTransfer.files)); };
  show();
  dialog.showModal();
}
