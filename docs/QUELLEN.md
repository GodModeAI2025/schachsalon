# Schachsalon · Quellen und Lizenzen

Die Schaltfläche **Quellen & Lizenzen** öffnet die Hinweise direkt in der HTML-Datei. Der Aufruf lädt keine Ressourcen nach. Links zu den Originalquellen führen aus der Anwendung heraus.

## Eigenes Projekt

Für den eigenen Spielcode und die eigens erstellte Gestaltung wird hier keine neue Lizenz erteilt. Die folgenden Bedingungen beziehen sich jeweils auf die bezeichnete Komponente. Das Spielbild steckt in der HTML-Datei. Das Vorschaubild zum Teilen liegt separat im Repository.

Startanimation und Spielklänge sind eigene Arbeiten. Die Grafik entsteht mit Canvas 2D, die Klänge mit Web Audio. Dafür sind keine fremden Tonaufnahmen, Musikstücke oder Animationsbibliotheken eingebunden.

## Schachengine

- [Stockfish 19](https://github.com/official-stockfish/Stockfish/tree/sf_19) von Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott und weiteren Mitwirkenden. [GNU GPL Version 3](stockfish/COPYING.txt).
- [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2) von Nathan Rugg, © 2026 Chess.com, LLC. Der Schachsalon enthält `stockfish-19-lite-single.js` und `stockfish-19-lite-single.wasm` mit dem kleinen Bewertungsnetz `nn-61e7af4bb97d.nnue` von [Chris Bao (sscg13)](https://github.com/sscg13/Stockfish/tree/sf19-1mb). Beide Programmdateien entsprechen unverändert dem Release.
- [Quellpaket einschließlich NNUE-Netz](stockfish/stockfish-19-lite-source.tar.gz), [Lader des Workers](stockfish/loader.js), [Bauanleitung und Prüfsummen](stockfish/README.md). Der Lader ist eine eigene Ergänzung unter GPL-3.0-only. Für die Hilfsprogramme im Quellpaket außerhalb der Engine gilt die dort dokumentierte MIT-Lizenz. Die Lizenz der Schachengine bleibt vom übrigen Quellenverzeichnis unberührt.

## Enthaltene Quellen

| Quelle | Lizenz | Verwendung |
| --- | --- | --- |
| [Lichess · chess-openings](https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074) | CC0-1.0 | 3.865 Eröffnungsstellungen mit ECO-Codes. Für die Offline-Suche sind die Stellungen vereinheitlicht und viele Namen ins Deutsche übertragen. |
| [chess.js 1.4.0](https://github.com/jhlywa/chess.js) | BSD-2-Clause | Jeff Hlywa und Mitwirkende. Prüft Züge und erzeugt die Notation. |
| [CHA-Solver 3.0.0](https://github.com/miguel-ambrona/chasolver) | MIT | Miguel Ambrona. Prüft bei Zeitablauf die Mattmöglichkeit. |
| [chess 3.2.0](https://github.com/jordanbray/chess) | MIT | Jordan Bray. Rust-Bibliothek für die Mattprüfung. Die weiteren Pakete des Moduls stehen in den Lizenztexten. |
| [@fontsource-variable/fraunces 5.3.2](https://fontsource.org/fonts/fraunces) | OFL-1.1 | Lokal eingebettete Schrift im Format WOFF2, lateinischer Zeichensatz. |
| [@fontsource-variable/manrope 5.3.2](https://fontsource.org/fonts/manrope) | OFL-1.1 | Lokal eingebettete Schrift im Format WOFF2, lateinischer Zeichensatz. |
| [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) | MIT | Kazuhiko Arase. Erstellt den QR-Code für die Einladung im Browser. |
| [@daviroo/iroh-web 0.1.2](https://github.com/daviroo/iroh-web/tree/718afeaff2f108cd4cd65779bbb99257afb572ad) | MIT oder Apache-2.0 | David Borthwick. Für Relay-Räume ist die Browser-Anbindung mit WebAssembly eingebettet. Hier gilt die MIT-Option. |

Die Dateien a.tsv bis e.tsv stammen aus dem oben verlinkten [CC0-Datensatz](https://github.com/lichess-org/chess-openings/blob/48a8c0e733facfdc9a3723fe882e51ec28014074/COPYING.txt). [build.py](../tools/openings/build.py) prüft beim Aufbau die fünf SHA-256-Werte. Die [deutschen Bezeichnungen](../tools/openings/families.tsv), Erläuterungen und Erkennungsregeln sind projektspezifisch. Der Spielbetrieb benötigt kein Eröffnungs-API. Das Python-Paket zur Vorbereitung ist kein Bestandteil der Seite.

Das lokale Modul für die Mattmöglichkeit wird mit [Cargo.lock](../tools/mate/Cargo.lock) und [embed.py](../tools/mate/embed.py) erstellt. Die Lizenztexte für die beteiligten Pakete sind gesammelt im Abschnitt **Schachuhr** von THIRD_PARTY.txt enthalten.

Die [Komponententexte](../THIRD_PARTY.txt) sind in der Seite unter dem Bezeichner `third-party` enthalten. Die [Relay-Hinweise](RELAY-NOTICES.txt) listen zusätzlich 254 mögliche Rust-Pakete des zugehörigen Quellstands vor Optimierung auf. In der Seite ist dieser Anhang gzip-komprimiert. Die Liste ist keine Messung des finalen Maschinencodes.

## Zeichen und externe Dienste

Das GitHub-Zeichen verlinkt auf das jeweilige Repository. GitHub und das GitHub-Logo sind Marken von GitHub, Inc. [GitHub Brand Toolkit](https://brand.github.com/foundations/logo).

- [PeerJS Cloud](https://peerjs.com/) · Vermittlung beim Verbindungsaufbau. Der Browser spricht das Protokoll direkt. Das PeerJS-Clientpaket ist hier nicht eingebettet. Google STUN und optional ein eigener TURN-Dienst helfen beim Verbinden.
- [n0 Relay](https://docs.iroh.computer/concepts/security-privacy) · Nur bei Wahl der Relay-Verbindung. Für den Betrieb gelten die eigenen Bedingungen des Anbieters.

## Orientierung, Formate und Schnittstellen

Die folgenden Projekte dienen als Referenzen für Aufbau, Gestaltung und Prüfung. Die genannten Lizenzen betreffen die jeweiligen Vorlagen. Sie werden hier getrennt von mitgelieferten Komponenten aufgeführt.

- [Echo](https://github.com/GodModeAI2025/Echo/blob/main/LICENSE) · MIT
- [CollaborationDraw](https://github.com/GodModeAI2025/CollaborationDraw/blob/main/LICENSE) · Apache-2.0
- [Apple Design Skill · Dick Wu](https://github.com/dickwu/apple-design-skill/blob/main/LICENSE) · MIT
- [Apple Design · Emil Kowalski](https://github.com/emilkowalski/skills/blob/main/LICENSE) · MIT

Technische und fachliche Referenzen. Die Links führen zu den jeweiligen Herausgebern. Die Dokumente und ihre Originaltexte sind keine mitgelieferten Bibliotheken.

- [WebRTC](https://www.w3.org/TR/webrtc/)
- [WebGL 2](https://registry.khronos.org/webgl/specs/latest/2.0/)
- [FIDE · Spielregeln](https://handbook.fide.com/chapter/E012023)
- [FIDE · Online-Schach](https://handbook.fide.com/chapter/OnlineChessRegulations)
- [Lichess · Taktische Motive](https://lichess.org/training/themes)
- [Offene Spiele](https://schach.de/de/page/schacheroffnungen-offene-spiele)
- [Sizilianische Verteidigung](https://lichess.org/opening/Sicilian_Defense)
- [Schäfermatt](https://www.chess.com/de/terms/schafermatt)
- [Narrenmatt](https://www.chess.com/de/terms/narrenmatt)
- [Fegatello-Variante](https://de.wikipedia.org/wiki/Fegatello-Variante)
- [WebMCP · Entwurf](https://webmachinelearning.github.io/webmcp/)

- [Web Audio API](https://www.w3.org/TR/webaudio/)
- [Canvas 2D](https://html.spec.whatwg.org/multipage/canvas.html)

## Entwicklung und Nachprüfung

Die folgenden Werkzeuge werden separat installiert. Ihre Lizenzen beziehen sich auf die Werkzeuge. Für die Benutzung der HTML-Datei ist keine Installation nötig.

- [axe-core](https://github.com/dequelabs/axe-core) · MPL-2.0
- [Playwright](https://github.com/microsoft/playwright) · Apache-2.0
- [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) · MIT und separate Komponententexte
- [chess 1.11.2 für Python](https://pypi.org/project/chess/1.11.2/) · GPL-3.0-or-later, nur zum Vorbereiten der Stellungsdaten
- [Rust / Cargo](https://github.com/rust-lang/rust) · MIT oder Apache-2.0, siehe auch die Komponententexte zum WebAssembly-Modul

Zum Prüfen der lokalen Ansicht siehe [Browser- und Funktionstests](TESTS.md).
