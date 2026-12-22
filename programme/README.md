# Programme für den K-LANI Desktop

[liste.json](liste.json) ist die Programmliste, die der Desktop unter **Alle Apps** und im **App-Center** zeigt. Jeder Eintrag ist eine Installationsanleitung: reine Daten, kein Code. Der Desktop liest die Liste direkt von hier.

## Immer die neueste Version

Die Liste nennt keine Versionen. Installation und **Update prüfen** holen jeweils den neuesten Stand von der Quelle. Vor dem Update siehst du, was sich ändert, und entscheidest über neue Freigaben einzeln, und die alte Fassung bleibt, bis du zustimmst. **Entfernen** löscht das Programm, deine Dateien bleiben.

## Ein Programm vorschlagen

Einen Eintrag in `liste.json` ergänzen und als Pull Request schicken. Zum Ausprobieren dieselbe Anleitung im Desktop unter **App-Center → Hinzufügen** einfügen. Beispiel:

```json
{
  "format": 1,
  "name": "NES-Emulator",
  "category": "Spiele",
  "icon": "NES",
  "source": "npm:jsnes",
  "start": { "export": "Browser", "new": true, "args": [{ "container": "$screen" }] },
  "open": { "accept": ".nes", "call": "loadROM", "args": ["$bytes"] }
}
```

| Feld | Bedeutung |
| --- | --- |
| `source` | Adresse des Programms: npm-Paket, GitHub-, jsDelivr- oder esm.sh-Datei |
| `parts` | Bis zu 16 weitere Dateien (JS, WASM, CSS, Daten) mit eigener Adresse, je Datei höchstens 32 MiB, zusammen mit `source` 192 MiB. `npm:a>b/datei.js` nimmt `b` in der Fassung, die `a` selbst verlangt |
| `start` | Funktion oder Klasse, die das Programm startet. Ohne `start` zeigt der Desktop nur die exportierten Funktionen. `{ "page": true }` startet ein vollständiges Programm in einer HTML-Datei, `storage` daneben gibt dessen eigene Einstellungen vor |
| `open` | Dateiendungen und Methode zum Öffnen von Dateien |
| `menu` | Einträge im Rechtsklick-Menü des Datei-Explorers, solange das Programm installiert ist |
| `permissions` | Freigaben, die vor der Installation angezeigt werden: `folder`, `beside`, `download`, `assistant`, `apps` |
| `translations` | Texte der Anleitung in anderen Sprachen: `{ "en": { "Originaltext": "Translation" } }` für Name, Beschreibung, Kategorie, Autor, Hinweis und Menüeinträge |
| `warnings` | Nur für die [selbst veröffentlichte Testseite](../testseite/README.md): `false` schaltet dort Warnungen und Browserprüfung sichtbar ab. Im Desktop ohne Wirkung |
| `name`, `category`, `icon`, `description`, `author`, `license`, `homepage` | Angaben für die Liste |

Die genauen Regeln stehen in [recipe.js](../desktop/extras/recipe.js).

### Sprache des Desktops

Programme mit `$host` als Argument kennen die Sprache des Desktops:

- `host.language` ist `de`, `en`, `fr` oder `es`.
- `host.onLanguage(fn)` meldet, wenn die Sprache umgestellt wird.
- `host.translate({ en: { "Datei öffnen": "Open file" }, fr: { … } })` übersetzt deutsche Texte im Fenster und hält sie beim Umstellen aktuell. Elemente mit `translate="no"` bleiben unverändert. `host.t(text)` übersetzt einen einzelnen Text.

## Ein Programm sperren

`blocked` in [liste.json](liste.json) ist die Notbremse. Was dort steht, lässt sich weder installieren noch starten, auch wenn es schon installiert ist. Der Desktop liest die Liste beim Start und beim Öffnen des Startmenüs neu, höchstens alle zehn Minuten. Ohne Internet gilt der letzte bekannte Stand.

```json
"blocked": [
  { "source": "npm:paket", "versions": ["1.2.3"], "reason": "Schadcode in dieser Version" },
  { "source": "github:name/projekt", "reason": "Gefälschte Anmeldeseite" }
]
```

`versions` ist freiwillig und gilt für npm. `github:name` sperrt alles von einem Konto. Wer Schreibrechte hat, ändert die Datei direkt auf GitHub, alle anderen schlagen eine Änderung als Pull Request vor. Einen Missbrauch meldet man als [Issue](https://github.com/MarvKalani/k-lani-desktop/issues).

**Prüfen lassen** in den Details eines Programms fragt auf Wunsch OSV, deps.dev und OpenSSF Scorecard nach Bekanntem. Ist noch nichts geladen, gilt die Auskunft der gerade neuesten Version und heißt „Vorläufige Prüfung“. Das ist ein Hinweis, keine Freigabe durch K-LANI.

## Programme verlinken

Ein Link öffnet ein Programm **aus dieser Liste** direkt im Desktop. Hinter `?install=` steht seine `source`:

```markdown
[![Try in K-LANI Desktop](https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/try.svg)](https://desktop.k-lani.com/?install=https://raw.githubusercontent.com/MarvKalani/k-lani-desktop/main/programme/pinball/pinball.mjs)
```

Vor der Installation sieht man Quelle und gewünschte Freigaben, kann jede einzeln abwählen und bestehende Zugriffe auf das Gerät trennen. Vorher läuft nichts. Links zu allem anderen laden nichts.

Wer ein Projekt ohne Eintrag zeigen möchte, veröffentlicht die [Testseite](../testseite/README.md) selbst, zum Beispiel über GitHub Pages. Ausführlich und mit Rust-Beispiel: [TRY-LINK.md](TRY-LINK.md) (Englisch).

## Eigene Adressen

Unter **App-Center → Hinzufügen** kann jeder selbst ein npm-Paket, ein GitHub-Projekt oder eine Anleitung eingeben. Vor der Installation muss man bestätigen, dass man die Quelle kennt, ihr vertraut und auf eigene Verantwortung installiert.

## Symbole

Wem ein Symbol nicht gefällt, der tauscht es über **Rechtsklick → Symbol ändern …** gegen ein eigenes Bild. Es bleibt im Browser des Nutzers, der auch selbst klärt, ob er es verwenden darf. Auswahl oder Sammlung gibt es hier nicht.

## Oberflächen von K-LANI

Manche Open-Source-Programme haben keine eigene Oberfläche für den Browser. Für diese liegt hier ein kleines Fenster, das Programm selbst kommt weiterhin von npm:

| Ordner | Programm | Von npm |
| --- | --- | --- |
| [7-zip](7-zip) | Archive öffnen, entpacken und packen | `7z-wasm` |
| [texterkennung](texterkennung) | Text aus Bildern, Deutsch und Englisch | `tesseract.js`, `tesseract.js-core`, Sprachdaten |
| [k-lani-code](k-lani-code) | TypeScript- und AssemblyScript-Editor | `monaco-editor`, `assemblyscript` |
| [excalidraw](excalidraw) | Whiteboard und Skizzen | `@zsviczian/excalidraw`, `react`, `react-dom` |

Eigene Programme von K-LANI mit Rust-Kern als WebAssembly:

| Ordner | Programm | Lizenz |
| --- | --- | --- |
| [code-translator](code-translator) | Quelltext in einer anderen Sprache oder als Erklärung lesen | **PolyForm Noncommercial**, für Firmen kostenpflichtig |
| [directorysize](directorysize) | Zeigen, was einen Ordner füllt | MIT oder Apache-2.0 |

Eigenes Programm ohne weitere Bestandteile: [tipptrainer](tipptrainer). Er bringt die Finger einzeln an ihren Platz und führt dann je Lektion etwa zwei neue Tasten ein, die häufigsten zuerst. Was danebengeht, wird sofort öfter wiederholt. Deutsch, Englisch, Französisch und Spanisch haben je eine eigene Tastatur und eine eigene Reihenfolge, jeder Finger hat seine Farbe. Für Entwickler folgen Klammern, Operatoren und ganze Codezeilen, mit den Wegen über AltGr unter Windows und Linux oder über die Wahltaste am Mac.

Ebenfalls enthalten: [pinball](pinball) (**Nova Drive Pinball**), ein Arcade-Flipperspiel mit 4 komplett unterschiedlichen hohen Tischen (Nova Drive, Turbo Overdrive mit Captive Ball & Tacho, Crypt of Shadows ohne Rampen mit zerstörbarem Burgtor & Drehscheibe, Nitro Motocross mit brennenden Feuerringen & Stunt-Rampen), LED-Dot-Matrix-Anzeige, Multiball, 12-Track-Jukebox (Techno, Hard Rock, Rock, Trance, Cyberpunk, Synthwave, Drum & Bass, Funk, Eurobeat, Jazz) samt eigenem MP3-Import, Gamepad-Unterstützung, anpassbarer Tastenbelegung und lokalen Highscores. Eine Zielzeile und leuchtende Pfeile zeigen immer den nächsten Schuss, dazu kommen Rivalen aus der Bestenliste und Medaillen je Tisch.

Herkunft laut Autor: Programmcode, Klänge und alle 12 Musikstücke sind selbst erstellt, die Musik mit eigenen Synthesizer-Programmen. Die vier Tischbilder und das Symbol stammen aus einem KI-Bildgenerator (Nano Banana).
