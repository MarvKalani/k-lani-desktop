# DirectorySize

Zeigt im Browser, was einen Ordner füllt: Ringe, größte Einträge, größte Dateien und Dateitypen, dazu kurze Erklärungen zu bekannten Ordnern.

Baum, Summen und Erklärungen rechnet der Rust-Kern von [K-LANI DirectorySize](https://github.com/MarvKalani/k-lani-directorysize) (`dirsize-core`), hier als WebAssembly. Der Browser übergibt nur Namen, Größen und Daten. Nichts wird gelesen, geändert, gelöscht oder übertragen.

Grenzen im Browser: nur ausgewählte Ordner, Dateigrößen statt belegtem Platz, leere Ordner fehlen, Hardlinks zählen mehrfach. Ganze Laufwerke scannen, Duplikate finden und aufräumen kann das [Programm für Windows, macOS und Linux](https://github.com/MarvKalani/k-lani-directorysize#download).

## Bauen

```sh
cargo test
RUSTFLAGS="--remap-path-prefix=$HOME=~" cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/directorysize_web.wasm directorysize.wasm
```

Lizenz des Kerns: MIT oder Apache-2.0, Copyright Marvin Kalani.
