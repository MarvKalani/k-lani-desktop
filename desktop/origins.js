// Two addresses: the desktop with the files of the user, and the one where Craft
// apps run. The browser keeps them apart. Locally the next port stands for it.
const { protocol, hostname, port } = globalThis.location || {};
const local = /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
const beside = (step) => protocol + '//' + hostname + ':' + (Number(port) + step);

export const craftOrigin = local ? beside(1) : 'https://craft.apps.k-lani.com';
export const desktopOrigin = local ? beside(-1) : 'https://desktop.k-lani.com';
