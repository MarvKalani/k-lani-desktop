// For packages that only take files dropped onto them, see acceptsDrop in craft-files.js.
const types = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  gif: 'image/gif',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  mp4: 'video/mp4',
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
};

export async function dropDocument(iframe, doc) {
  const child = iframe.contentWindow;
  const file = new child.File([doc.bytes], doc.name, {
    type: types[doc.name.split('.').pop().toLowerCase()] || 'application/octet-stream',
  });
  const dataTransfer = new child.DataTransfer();
  dataTransfer.items.add(file);
  // Wait for eframe to subscribe. A processed drop always prevents the default event.
  for (let i = 0; i < 100 && iframe.isConnected; i++) {
    const canvas = child.document.querySelector('canvas');
    if (canvas && canvas.width > 0) {
      const options = { bubbles: true, cancelable: true, dataTransfer, clientX: 5, clientY: 5 };
      const ready = !canvas.dispatchEvent(new child.DragEvent('dragover', options));
      if (ready) return !canvas.dispatchEvent(new child.DragEvent('drop', options));
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return false;
}
