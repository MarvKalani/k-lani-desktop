// Addresses of installation links and of the guide a project brings along.
// Only the form is checked here; the server accepts npm, GitHub, jsDelivr,
// esm.sh and Gists and nothing else.
const repoName = /^[A-Za-z0-9_][\w.-]*\/[A-Za-z0-9_][\w.-]*$/;
const packageName = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:@[\w.-]+)?$/i;
const hosts = new Set(['github.com', 'raw.githubusercontent.com', 'gist.githubusercontent.com', 'npmjs.com', 'www.npmjs.com', 'cdn.jsdelivr.net', 'esm.sh']);
export const GUIDE_FILE = 'k-lani-desktop.json';

// "github:name/project", "npm:package" or a full address. Null if it is none.
export function linkSource(value) {
  if (typeof value !== 'string' || value.length > 300) return null;
  const source = value.trim();
  if (source.startsWith('github:')) return repoName.test(source.slice(7)) ? 'https://github.com/' + source.slice(7) : null;
  if (source.startsWith('npm:')) return packageName.test(source.slice(4)) ? source : null;
  try {
    const url = new URL(source);
    return url.protocol === 'https:' && hosts.has(url.host) && !url.username && !url.password && !url.search && !url.hash ? source : null;
  } catch {
    return null;
  }
}

// Where a project may explain its own installation, so that its plain address is enough.
export function guideAddress(source) {
  const repo = source.match(/^https:\/\/github\.com\/([^/]+\/[^/]+?)\/?$/)?.[1];
  if (repo && repoName.test(repo)) return 'https://raw.githubusercontent.com/' + repo + '/HEAD/' + GUIDE_FILE;
  const name = source.match(/^npm:(.+)$/)?.[1] || source.match(/^https:\/\/(?:www\.)?npmjs\.com\/package\/((?:@[^/]+\/)?[^/]+)\/?$/)?.[1];
  return name && packageName.test(name) ? 'https://cdn.jsdelivr.net/npm/' + name + '/' + GUIDE_FILE : null;
}

// The projects behind an address: "npm:name", "github:owner/project" or "gist:owner/id".
export function projectKeys(source) {
  const npm = (name) => 'npm:' + name.toLowerCase();
  const pair = source.match(/^npm:((?:@[^/>@]+\/)?[^/>@]+)>((?:@[^/>@]+\/)?[^/>@]+)\//);
  if (pair) return [npm(pair[1]), npm(pair[2])];
  const url = source.match(/^https:\/\/([^/]+)\/(.+)$/);
  if (!url) return [npm(source.replace(/^npm:/, '').match(/^(?:@[^/]+\/)?[^/@]+/)?.[0] || '')];
  const [, host, path] = url;
  if (['github.com', 'raw.githubusercontent.com'].includes(host)) return ['github:' + path.split('/').slice(0, 2).join('/').toLowerCase()];
  if (host === 'gist.githubusercontent.com') return ['gist:' + path.split('/').slice(0, 2).join('/').toLowerCase()];
  const name = path.replace(/^(?:npm|package)\//, '').match(/^(?:@[^/]+\/)?[^/@]+/)?.[0];
  return name ? [npm(name)] : [];
}
// The entry of the program list an installation link means: the same address, or
// the only program of that project. Links to anything else open nothing.
export function listedGuide(source, guides) {
  const exact = guides.find((guide) => guide.source === source);
  if (exact) return exact;
  const key = projectKeys(source)[0];
  const same = key ? guides.filter((guide) => projectKeys(guide.source)[0] === key) : [];
  return same.length === 1 ? same[0] : null;
}
// The reason if one of the addresses is on the block list of the program list.
// A block names a project, everything of one owner ("github:owner") or single versions.
export function blockedReason(files, blocked = []) {
  for (const { source, version } of files) {
    const keys = projectKeys(source);
    const wide = keys.flatMap((key) => (key.startsWith('npm:') ? [key] : [key, key.split('/')[0]]));
    const hit = blocked.find((entry) => wide.includes(String(entry?.source).toLowerCase()) && (!entry.versions || entry.versions.includes(version)));
    if (hit) return String(hit.reason || 'ohne Angabe').slice(0, 200);
  }
  return null;
}

// A guide may name files next to itself as "./file.js", so that the same guide
// works in the desktop and on a page the project publishes itself.
export function besideGuide(guide, address) {
  const full = (source) => (typeof source === 'string' && source.startsWith('./') ? new URL(source, address).href : source);
  if (!guide || typeof guide !== 'object') return guide;
  const out = { ...guide, source: full(guide.source) };
  if (guide.parts && typeof guide.parts === 'object' && !Array.isArray(guide.parts))
    out.parts = Object.fromEntries(Object.entries(guide.parts).map(([name, source]) => [name, full(source)]));
  return out;
}
