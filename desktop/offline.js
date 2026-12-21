// Start without internet: the page's side of the offline copy kept by sw.js.

// After logging out or erasing everything, starting needs the login again.
export async function dropOfflineCopy() {
  if (!globalThis.caches) return;
  for (const name of await caches.keys()) if (name.startsWith('desktop-')) await caches.delete(name);
}

// A message that stays until the user decides.
export function showDecision(text, label, run) {
  const notice = document.getElementById('decision-notice');
  notice.querySelector('span').textContent = text;
  const [yes, later] = notice.querySelectorAll('button');
  yes.textContent = label;
  yes.onclick = run;
  later.onclick = () => { notice.hidden = true; };
  notice.hidden = false;
}

// A new version waits until the user agrees, or until no desktop is open any more.
export function offerUpdates(registration, mayReload) {
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('desktop-version') : null;
  const open = () => showDecision('Eine neue Version des Desktops ist bereit.', 'Neu laden', async () => {
    if (!(await mayReload())) return;
    const next = registration.waiting;
    if (!next) return location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      channel?.postMessage('new');
      location.reload();
    }, { once: true });
    next.postMessage('activate');
  });
  // Another window switched the version; this one still runs the former one.
  if (channel) channel.onmessage = open;
  const watch = (next) => next?.addEventListener('statechange', () => {
    // The very first worker passes through this state as well, but does not wait.
    if (next.state === 'installed') setTimeout(() => registration.waiting === next && open(), 500);
  });
  if (registration.waiting && navigator.serviceWorker.controller) open();
  watch(registration.installing);
  registration.addEventListener('updatefound', () => watch(registration.installing));
  const fill = () => navigator.serviceWorker.controller?.postMessage('fill');
  navigator.serviceWorker.addEventListener('controllerchange', fill);
  fill();
  let checked = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - checked < 30 * 60000) return;
    checked = Date.now();
    registration.update().catch(() => {});
  });
}

// Chrome and Edge offer the installation through this event, others in their menu.
export function offerInstallation(button) {
  let offer = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', () => { button.hidden = true; });
  button.onclick = async () => {
    const current = offer;
    offer = null;
    button.hidden = true;
    await current?.prompt();
  };
}
