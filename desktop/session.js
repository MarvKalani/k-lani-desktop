import { dropOfflineCopy, showDecision } from './offline.js';

// The server is authoritative whenever it can be reached. Without internet the
// desktop keeps running from its offline copy, which logging out removes.
// A page restored from history stays hidden until rechecked.
//
// Locking takes effect on this device at once, in every tab. What the server has
// not confirmed yet is remembered here and made up for, also after a restart.
const LOCKED = 'desktop-locked';
const remember = (on) => {
  try {
    if (on) localStorage.setItem(LOCKED, Date.now());
    else localStorage.removeItem(LOCKED);
  } catch {
    // storage may be blocked
  }
};
// When this device was locked, or null.
const remembered = () => {
  try {
    return localStorage.getItem(LOCKED);
  } catch {
    return null;
  }
};
// Somebody who logged in after the locking is meant to get in. The age of the
// session counts, so the clocks of server and device need not agree. In case of
// doubt the login counts as earlier, and the device stays locked.
async function loggedInSince(time) {
  const asked = Date.now();
  try {
    const response = await fetch('/api/session', { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
    const { age } = response.ok ? await response.json() : {};
    return Number.isFinite(age) && asked - age * 1000 > Number(time);
  } catch {
    return false;
  }
}

// Ends the session: 'done', 'offline' or 'refused'.
async function logout() {
  try {
    const answer = await fetch('/logout', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000) });
    return answer.status === 204 ? 'done' : 'refused';
  } catch {
    return 'offline';
  }
}

// confirmLogout asks and writes drafts. unsaved(offline) writes drafts and tells
// whether something would be lost.
export async function watchSession(confirmLogout, unsaved) {
  const button = document.getElementById('logout');
  const screen = document.getElementById('lock-screen'), note = document.getElementById('lock-note'), again = document.getElementById('lock-again');
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('desktop-session') : null;
  let timer, offline = false, locked = false, ending = false;

  function leave() {
    document.documentElement.hidden = true;
    location.replace('/');
  }
  function say(text, retry = true) {
    note.textContent = text;
    again.hidden = !retry;
  }
  async function finish() {
    if (ending) return;
    ending = true;
    say('Sitzung wird beendet …', false);
    const dropped = () => dropOfflineCopy().then(() => true, () => false);
    let clean = await dropped();
    const result = await logout();
    // The copy may have been filled again by a page that was just loading.
    if (result === 'done') clean = await dropped();
    ending = false;
    if (result === 'done' && clean) {
      remember(false);
      return leave();
    }
    say(!clean ? 'Dieses Gerät ist gesperrt, aber die Offline-Kopie ließ sich nicht löschen. Bitte versuche es erneut.'
      : result === 'offline' ? 'Dieses Gerät ist gesperrt. Die Abmeldung beim Server wird nachgeholt, sobald du wieder online bist.'
        : 'Dieses Gerät ist gesperrt. Der Server hat die Abmeldung aber nicht bestätigt. Bitte versuche es erneut.');
  }
  function lock() {
    if (locked) return finish();
    locked = true;
    clearTimeout(timer);
    if (remembered() === null) remember(true);
    document.documentElement.dataset.locked = '';
    screen.hidden = false;
    document.documentElement.hidden = false;
    // Running programs end here, not only out of sight.
    for (const frame of document.querySelectorAll('iframe')) frame.remove();
    return finish();
  }

  async function check() {
    if (locked) return finish();
    let session;
    try {
      const response = await fetch('/api/session', {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401 || response.status === 403) {
        // The session ran out: drafts are written first, the rest is up to the user.
        if (!(await unsaved(offline))) return leave();
        document.documentElement.hidden = false;
        showDecision('Die Sitzung ist abgelaufen. Speichere deine Änderungen und melde dich dann neu an.', 'Neu anmelden', leave);
        return true;
      }
      if (!response.ok) throw new Error();
      session = await response.json();
    } catch {
      // No connection or a fault of the server: neither ends the session.
      offline = true;
      if (!locked) document.documentElement.hidden = false;
      return true;
    }
    offline = false;
    if (session.local) {
      button.hidden = true;
    } else {
      if (!(session.remaining > 0)) return leave();
      clearTimeout(timer);
      timer = setTimeout(check, session.remaining * 1000 + 1000);
    }
    document.documentElement.hidden = false;
    return true;
  }
  again.onclick = finish;
  if (channel) channel.onmessage = lock;
  window.addEventListener('pagehide', () => {
    document.documentElement.hidden = true;
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) check();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
  window.addEventListener('online', check);
  button.onclick = async () => {
    if (!(await confirmLogout())) return;
    channel?.postMessage('lock');
    await lock();
  };
  if (remembered() !== null) {
    if (!(await loggedInSince(remembered()))) {
      await lock();
      return false;
    }
    remember(false);
    delete document.documentElement.dataset.locked;
  }
  return check();
}
