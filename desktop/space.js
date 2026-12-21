// Measuring the storage of one address, without any texts.

// Quota is shared with other browser storage on this origin. Some TV browsers
// expose OPFS but no estimate, some provide neither. Unknown is not zero.
export async function estimateStorage(storage = navigator.storage) {
  let usage = null,
    quota = null,
    opfs = false;
  try {
    const estimate = await storage?.estimate?.();
    if (Number.isFinite(estimate?.usage) && estimate.usage >= 0) usage = estimate.usage;
    if (Number.isFinite(estimate?.quota) && estimate.quota >= 0) quota = estimate.quota;
  } catch {
    /* The browser need not expose the quota. */
  }
  try {
    opfs = !!(await storage?.getDirectory?.());
  } catch {
    /* Disabled or unavailable. */
  }
  return { usage, quota, free: quota === null || usage === null ? null : Math.max(0, quota - usage), opfs };
}

// A browser may mask the real quota. Request the app's exact size on a new,
// empty scratch file and abort the write. Never fill the disk to find a limit.
export async function probeSpace(bytes, storage = navigator.storage) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 300 * 1024 * 1024) return false;
  const dir = await storage.getDirectory();
  const id = 'desktop-space-' + Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  let file, stream;
  try {
    file = await dir.getFileHandle(id, { create: true });
    if (typeof file.createWritable !== 'function') return false;
    stream = await file.createWritable();
    if (typeof stream.truncate !== 'function') return false;
    await stream.truncate(bytes);
    return true;
  } catch (error) {
    if (error.name === 'NotSupportedError') return false;
    throw error;
  } finally {
    if (stream) await stream.abort().catch(() => {});
    if (file) await dir.removeEntry(id);
  }
}
