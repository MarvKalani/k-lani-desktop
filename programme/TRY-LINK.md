# Let people try your project

Two ways, with the same small guide file:

| Way | For | Who publishes |
| --- | --- | --- |
| [Your own test page](../testseite/README.md) | Any project, at once, without password | You, for example with GitHub Pages |
| A link into [K-LANI Desktop](https://desktop.k-lani.com/) | Programs in our [program list](liste.json) | You suggest the entry, we decide |

Links into the desktop only open programs from the list. A link to anything else loads nothing.

## 1. Describe your project in `k-lani-desktop.json`

```json
{
  "format": 1,
  "name": "Hello Rust",
  "category": "Demo",
  "icon": "RS",
  "source": "./desktop.mjs",
  "parts": {
    "glue": "./pkg/hello_desktop.js",
    "core": "./pkg/hello_desktop_bg.wasm"
  },
  "start": { "export": "start", "args": ["$screen", "$parts"] }
}
```

It is plain data, never code. `./file.js` is a file next to the guide, `https://…` works as well. All fields are described in [README.md](README.md) (German) and [recipe.js](../desktop/extras/recipe.js).

## 2. Publish your own test page

Put [index.html](../testseite/index.html) next to the guide and turn on GitHub Pages. The steps are in [testseite/README.md](../testseite/README.md).

## 3. Or get listed and link into the desktop

Add your guide to [liste.json](liste.json) with full addresses instead of `./…` and send a pull request. Once it is in the list, this link opens it:

```markdown
[![Try in K-LANI Desktop](https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/try.svg)](https://desktop.k-lani.com/?install=npm:package)
```

Use the `source` of your entry after `?install=`. `npm:package` or `github:you/project` is enough if the list has exactly one program of that project. Before anything runs, visitors see where it comes from, what it asks for and what is currently shared on their device. They can refuse each permission. The desktop currently asks for an access password, the link survives the login.

Being listed is a courtesy, not a review or an endorsement, and an entry can be removed at any time.

## Trying it in the desktop yourself

Under **App-Center → Hinzufügen** (Add) anyone can enter an npm package, a GitHub project or a guide themselves. The desktop then asks them to confirm that they know and trust the source.

## What runs

| Written in | What the guide names |
| --- | --- |
| JavaScript | One ES module or one complete HTML file |
| TypeScript | The compiled JavaScript, bundled into one file |
| Rust | `wasm-bindgen --target web`, see below |
| C, C++, Zig, AssemblyScript, … | A `.wasm` file plus the JavaScript that starts it |
| C# | Only if the build ends in one HTML file, or in JavaScript and `.wasm` files listed as `parts`. A normal Blazor build loads many files on its own and does not start. Untested |

Limits: 32 MiB per file, 192 MiB per program, up to 16 parts, no network, no threads (`SharedArrayBuffer`), no cookies or storage of its own. Files are read and saved through `$host`, if the visitor allows it.

## Rust example

`src/lib.rs`

```rust
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn run(screen: &web_sys::HtmlElement) {
    screen.set_inner_text("Hello from Rust");
}
```

`desktop.mjs`

```js
export async function start(screen, parts) {
  const app = await import(parts.glue);
  await app.default({ module_or_path: parts.core });
  app.run(screen);
}
```

`Cargo.toml` needs `crate-type = ["cdylib"]`, `wasm-bindgen`, and `web-sys` with the feature `HtmlElement`. The `wasm-bindgen` command line tool must have exactly the same version as the crate. Build and commit the result:

```bash
cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target web --no-typescript --out-dir pkg target/wasm32-unknown-unknown/release/hello_desktop.wasm
```

K-LANI does not review programs, listed or not. The sandbox limits what they can reach, it does not make them trustworthy.
