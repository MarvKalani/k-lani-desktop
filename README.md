# K-LANI Desktop

Ein Desktop, der komplett im Browser läuft: Fenster, Dateien, Notizen, die Craft-Apps und Programme, die du bei Bedarf installierst, aktualisierst und wieder entfernst. Deine Dateien bleiben auf deinem Gerät.

Adresse: [desktop.k-lani.com](https://desktop.k-lani.com/) (derzeit mit Zugangspasswort)

| Ordner | Inhalt |
| --- | --- |
| [desktop](desktop) | Die Oberfläche, so wie sie im Browser ankommt: HTML, CSS und JavaScript ohne Build |
| [testseite](testseite) | Testseite, die Entwickler für ihr eigenes Projekt selbst veröffentlichen |
| [programme](programme) | Liste der installierbaren Programme mit ihren Installationsanleitungen |

Der Desktop enthält keine Programme. Er weiß nur, **wie** man sie installiert, und holt sie bei der Installation in der neuesten Version direkt von ihrer Quelle. Wie stark sie danach abgeschottet sind, hängt von der Art ab:

- **Programme aus dem Ordner [programme](programme)** laufen abgeschottet, ohne Netzwerk und nur mit den Freigaben, denen du zugestimmt hast.
- **Frühere Versionen** sind auf Wunsch dabei: Für einzelne Dateien oder ganze Ordner eingeschaltet, bleibt beim Speichern der vorherige Stand im Browser erhalten. Über das Menü der Datei lässt er sich ansehen, vergleichen und wiederherstellen. Bis zu 50 Versionen je Datei und 300 MB insgesamt, Versionen mit Notiz bleiben.
- **Sicherung:** Das App-Center packt unter „Einstellungen“ Dateien, Notizen, frühere Versionen, eigene Programme und Einstellungen in eine gewöhnliche ZIP-Datei und spielt sie wieder ein. Vorhandene Dateien werden dabei nie ersetzt. Die ZIP-Datei ist nicht verschlüsselt. Nicht enthalten sind verbundene Ordner, installierte Programme und was Craft-Apps selbst speichern.
- **Craft-Apps** laufen auf einer eigenen Adresse, getrennt vom Desktop. Sie erhalten nur Dateien, die du mit ihnen öffnest. Untereinander sind sie nicht getrennt: Was eine Craft-App selbst speichert, könnte eine andere technisch lesen. Installiere sie nur, wenn du ihrem Herausgeber vertraust. Der Desktop fragt vor der ersten Installation danach. Die Installation prüft, ob das Paket zur Prüfsumme des GitHub-Releases passt, aber nicht, was die App tut. Ausgeführt wird sie erst, wenn ihr Fenster aufgeht, bei einer Installation aus dem Startmenü direkt danach.

Oben links unter „Desktop“ steht die Version als Jahr.Monat.Tag der Veröffentlichung, zum Beispiel 26.12.20. Weitere Veröffentlichungen am selben Tag heißen 26.12.20.2, 26.12.20.3 und so weiter. So ist sie auf jedem Screenshot zu sehen.

**Sperren** schließt alle Programme und wirkt sofort in allen Tabs. Deine Dateien bleiben im Browser. Einmal angemeldet, startet der Desktop bis dahin auch ohne Internet, und im Kontrollzentrum lässt er sich als App installieren (Chrome und Edge, auf iPhone und iPad über „Zum Home-Bildschirm“). [desktop/sw.js](desktop/sw.js) listet dafür alle Dateien mit Prüfsumme und wird aus [desktop/offline-worker.js](desktop/offline-worker.js) erzeugt, nicht von Hand geändert. Ebenso [desktop/start.js](desktop/start.js): Es fasst alle Module zusammen, damit der Start mit wenigen Anfragen auskommt. Bricht ein Netz Verbindungen ab, fordert die Seite verlorene Dateien erneut an.

Die Oberfläche gibt es auf Deutsch, Englisch, Französisch und Spanisch. Beim ersten Besuch gilt die Sprache des Browsers, sonst Englisch. Die Wahl wird gemerkt, umstellen lässt sie sich im Kontrollzentrum oben rechts. Die Texte liegen in [desktop/lang](desktop/lang), je Sprache eine Datei.

Ein Programm vorschlagen: siehe [programme/README.md](programme/README.md).

Dein eigenes Projekt mit einem Link zum Ausprobieren anbieten (auch Rust und WebAssembly): auf deiner eigenen Seite: [testseite/README.md](testseite/README.md), als Link in den Desktop: [programme/TRY-LINK.md](programme/TRY-LINK.md) (beides Englisch).

## Lizenz

[Apache License 2.0](LICENSE), Copyright 2026 Marvin Kalani. Du darfst den Code nutzen, verändern und weitergeben. Dabei musst du den Hinweis aus [NOTICE](NOTICE) mitführen, der so beginnt:

> Made with Marvin Kalani's [desktop.k-lani.com](https://desktop.k-lani.com/)

**Ohne Gewähr („AS IS“):** Der Desktop und die Anleitungen werden so bereitgestellt, wie sie sind. Du nutzt sie auf eigenes Risiko. Soweit gesetzlich zulässig, gibt es keine Gewährleistung und keine Haftung für Schäden, auch nicht für verlorene Daten (Abschnitte 7 und 8 der [Lizenz](LICENSE)). Halte von wichtigen Dateien eine Sicherung.

Ausnahme: [programme/code-translator](programme/code-translator) steht unter der [PolyForm Noncommercial License](programme/code-translator/LICENSE.md), also frei nur für nichtkommerzielle Nutzung.

Programme, Namen und Symbole Dritter gehören ihren jeweiligen Urhebern. Lizenztexte zu mitgelieferten Symbolen und Schriften liegen in [desktop/assets](desktop/assets).
