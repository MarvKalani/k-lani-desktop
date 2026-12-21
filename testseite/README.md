# Publish your own test page

One file puts your web program into a sandbox, on your own site. No password, no account, no K-LANI server involved. You publish it, so you are responsible for it.

1. Copy [index.html](index.html) into your project.
2. Put `k-lani-desktop.json` next to it:

```json
{
  "format": 1,
  "name": "Hello Rust",
  "author": "Ada",
  "description": "A tiny Rust program.",
  "source": "./desktop.mjs",
  "parts": { "glue": "./pkg/hello_desktop.js", "core": "./pkg/hello_desktop_bg.wasm" },
  "start": { "export": "start", "args": ["$screen", "$parts"] }
}
```

The same file works in K-LANI Desktop when someone enters the address of your project there. [Links into the desktop](../programme/TRY-LINK.md) only open programs from its list.

3. Publish both with GitHub Pages: **Settings → Pages → Deploy from a branch**. Your page is then at `https://you.github.io/project/`.
4. Link to it:

```markdown
[![Try it in a sandbox](https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/testseite/try.svg)](https://you.github.io/project/)
```

A complete Rust example with the files named above is in [TRY-LINK.md](../programme/TRY-LINK.md#rust-example).

## What visitors get

Nothing of your program is loaded before they press **Start**. It then runs on an opaque origin: no network, no cookies, no storage of the site, no folders, microphone or camera, and it cannot leave its frame. Visitors may hand over a single file if your guide has `open`, and confirm every download.

## Switching the warnings off

On your own page you decide. With `"warnings": false` in `k-lani-desktop.json` the page no longer checks whether the browser is out of date and leaves out the safety notes. Visitors always see that you switched them off. The sandbox and the question before each download stay on. In K-LANI Desktop itself the setting has no effect.

## Limits

- `source` and `parts` are files of your site (`./file.js`), or addresses at `raw.githubusercontent.com` and `cdn.jsdelivr.net`. `npm:…` and esm.sh do not work here, bundle those parts yourself.
- 32 MiB per file, up to 16 parts, no threads (`SharedArrayBuffer`).
- Of `$host` only `download`, `confirm` and `dirty` are available.

The sandbox is as good as the browser of the visitor, so the page warns if that browser is out of date. It limits what a program can reach, it does not make it trustworthy. Do not use the name or logo of K-LANI as if we had reviewed your program.

[Apache License 2.0](../LICENSE), without warranty. `index.html` is generated, please do not edit the sandbox part. The footer shows the version of your copy. It does not update itself: fetch the file again from time to time, so that you get improvements of the sandbox.
