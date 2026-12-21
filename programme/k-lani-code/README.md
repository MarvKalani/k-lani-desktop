# K-LANI Code

TypeScript- und AssemblyScript-Editor für den K-LANI Desktop, installierbar unter **Apps → Erweiterungen**.

- `src/code.js` und `src/code.css` bilden das Programm. `node build.mjs` erzeugt daraus `k-lani-code.mjs`, ein einzelnes ES-Modul von etwa 30 KB.
- Monaco, TypeScript und AssemblyScript kommen direkt von npm. Die Adressen stehen in [liste.json](../liste.json).
- Freigaben: der Ordner „Code“, Downloads, K-LANI Link und Meine Programme/App-Aktionen.
- Schnittstelle: `start(screen, parts, host)` liefert `{open(file)}`. `host` enthält nur die gewährten Funktionen.
