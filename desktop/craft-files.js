// Some published web packages only consume File objects via eframe's drop handler.
// The parent never passes a filesystem handle, just the selected file's contents.
const dropApps = new Set([
  'photocraft',
  'designcraft',
  'effectcraft',
  'soundcraft',
  'materialcraft',
  'texturecraft',
  'craft-anything',
  'notecraft',
  'solidcraft',
]);

export function acceptsDrop(id) {
  return dropApps.has(id);
}
