# Schachsalon prüfen

Zum Spielen reicht die HTML-Datei. Die Tests unten nutzen Node.js 22 oder neuer und für Browserläufe Playwright. Führe sie im Projektordner aus.

## Stockfish im Browser

```sh
python3 tools/stockfish.py --check
node tests/stockfish.cjs chromium
node tests/stockfish.cjs webkit
node tests/stockfish.cjs firefox
```

Mit `--pages` hinter dem Browsernamen läuft dasselbe Programm auf der veröffentlichten Seite. Es vergleicht die geladene Datei mit `index.html`. Lokal arbeitet der Test ohne Netz. Firefox liefert beim Dateistart keine HTTP-Antwort. Dort prüft der Test zusätzlich zur lokalen Datei die eingebetteten Engine-Daten.

Die Tests beobachten die echte Kommunikation des Workers. Sie prüfen den lokalen Browser-Test, das Spiel ohne Engine zu zweit, die UCI-Kennung, alle vier Stufen bei 320 und 1.290 Pixeln, legale Antworten und Uhrgrenzen. Die heruntergeladene PGN wird erneut eingelesen. Stellung und Gegner müssen mit der gesicherten Partie übereinstimmen. Eine Revanche verwendet einen neuen Worker und eine eigene Zugliste.

Getrennte Testprofile blockieren den Worker, liefern einen illegalen Zug, halten die Suchanfrage zurück oder stören erst die zweite Antwort. Diese Proben prüfen den sichtbaren Ersatzgegner, die Beschriftung gemischter Partien und das Verlassen während der Suche. Eine weitere Probe unterbricht einen ausstehenden Computerzug mit `Page.crash` in Chromium oder durch Schließen des Tabs in WebKit und Firefox. Nach dem Fortsetzen muss die richtige Stufe genau einmal auf den letzten Zug antworten. Die Versuche messen weder eine Elo-Zahl noch das Verhalten auf echten Mobilgeräten.

[Anleitung zum Nachbau der Engine](stockfish/README.md)

## Regeln ohne Browser

```sh
node --test tests/rules.cjs tests/clock.cjs
```

Die Tests lesen Regeln, Uhr und Mattprüfung direkt aus der HTML-Datei. Geprüft werden unter anderem die erste Gutschrift, ein Zug bei einer Millisekunde Restzeit und genau bei null, Schachmatt, Remis, Rochade, en passant, Umwandlung, tote Stellungen, einseitige Mattmöglichkeit, unplausible Zeitdaten und das erneute Einlesen der PGN.

## Offline und Mehrspieler mit lokaler Vermittlung

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit firefox
node tests/verify.cjs chromium
node tests/verify.cjs webkit
node tests/multiplayer.cjs
```

Die Installation benötigt ein Netz. Die Bedienproben laufen danach über lokale Dateien. `verify.cjs` verwendet je Browser 1360, 390 und 320 CSS-Pixel Breite. Das kleinste Profil schaltet WebGL 2 ab. Geprüft werden unter anderem Regeln, Eingabeprüfung, Browser-Test, Spielzüge, Computergegner und Neustart. Im Offline-Lauf müssen externe Anfragen ausbleiben.

`multiplayer.cjs` öffnet zwei getrennte Browserkontexte. Der Standardlauf ersetzt die externe Vermittlung durch einen lokalen Nachrichtenaustausch im Testprozess und lässt die externen ICE-Server weg. Die eigentlichen Spielaktionen nehmen den echten WebRTC-Datenkanal. Es folgen ein abgelehntes Remis, ein Matt und eine Revanche.

Der Test liest die sichtbaren Zugangebote eines Gastes noch im selben Klick aus. Während die Bestätigung aussteht, dürfen keine alten Ziele aktiv sein. Die Zuganzeige nennt die gesendete Aktion und die Spielfläche meldet `aria-busy`. Nach der Bestätigung geht die Partie weiter.

## Schachuhr mit lokaler Vermittlung

```sh
node tests/timed-ui.cjs chromium
node tests/timed-ui.cjs webkit
node tests/timed-ui.cjs firefox
node tests/multiplayer.cjs --clock
node tests/multiplayer.cjs --clock --lag --skew
node tests/multiplayer.cjs --clock --reconnect --skew
node tests/multiplayer.cjs --clock --away
node tests/multiplayer.cjs --clock --late
node tests/multiplayer.cjs --clock --bare
```

`timed-ui.cjs` bedient die Uhr bei 1360, 390 und 320 Pixeln. Chromium und WebKit simulieren Touch in den beiden schmalen Profilen. Firefox verwendet Mausklicks. Die Tests wechseln alle Vorgaben durch, prüfen eigene Eingaben, tatsächliche Züge, die Umwandlung, die Revanche, Computerzüge und das Abschalten der Uhr. Eine simulierte Verzögerung prüft die Entscheidung trotz verspätetem Timer. Zwei weitere Profile blenden jeweils WebAssembly oder Gzip-Unterstützung aus und spielen anschließend ohne Uhr.

`tests/timed-room.cjs` wird vom Mehrspielertest mit `--clock` eingebunden. Zwei getrennte Browserkontexte prüfen die Bestätigung vor dem Start, die laufende Seite, Zeitstände, Remisangebote und die tatsächlich heruntergeladenen PGN-Dateien. Die stehenden Uhren müssen exakt übereinstimmen. Für zwei zeitversetzte Ablesungen der laufenden Uhr toleriert der Test bis zu 200 ms einschließlich Anzeigeintervall und Testlaufzeit. Das ist keine Gutschrift für Züge.

| Schalter | Zusätzliche Probe |
| --- | --- |
| `--preset` | Vorgabe 3 + 2, Rochade, Aufgabe und Abgleich der sieben PGN-Zeiten mit den Uhren. Bei gemeinsamer Systemuhr vergleicht der Test die ersten drei sichtbaren Sekundenwechsel in beiden Browsern. |
| `--lag` | Der Test hält Pakete pro Richtung 90 ms zurück. |
| `--skew` | Beim Gast weichen die Systemzeit um zwei Tage und der Ursprung der Zeitmessung um vier Stunden ab. |
| `--reconnect` | Der Gast lädt den Tab neu und kehrt bei laufender Uhr zurück. Nach dem vereinbarten Remis folgt eine Revanche. |
| `--away` | Der Gast kehrt erst nach Zeitablauf zurück und erhält das Ergebnis. |
| `--late` | Der erste Gastzug trifft nach 6,2 Sekunden bei 5 Sekunden Bedenkzeit ein und darf weder auf dem Brett noch im Export stehen. |
| `--bare` | Nach 32 Halbzügen samt Umwandlung hat Schwarz nur noch den König. Weiß überschreitet die Zeit. Beide sehen Remis. Die geöffnete Zugliste wird während gegnerischer Züge geprüft. |

## Optional mit externem Verbindungsdienst

Nur mit einer Verbindung zum Internet und neutralen Testnamen ausführen. Die folgenden Tests verwenden erst einen gemeinsamen WebRTC-Raum, dann einen separaten Relay-Raum mit WebKit.

```sh
node tests/multiplayer.cjs --direct
node tests/multiplayer.cjs --relay --webkit
node tests/multiplayer.cjs --clock --preset --direct
node tests/multiplayer.cjs --clock --direct --mixed
node tests/multiplayer.cjs --clock --direct --mixed --webkit
node tests/multiplayer.cjs --clock --relay --webkit
node tests/multiplayer.cjs --clock --reconnect --direct
node tests/multiplayer.cjs --clock --bare --relay --webkit
```

`--mixed` nutzt für den Gast die jeweils andere Browser-Engine. `--lag` und `--late` sind ausschließlich für die lokale Vermittlung vorgesehen. Mit der zusätzlichen Option `--pages` wird bei jedem Aufruf die öffentliche Spielseite geladen und mit dem lokalen HTML verglichen. Dazu muss dieselbe Version bereits veröffentlicht sein. Der Test erzeugt flüchtige Räume. Er prüft mehrere Browserkontexte auf demselben Rechner. Andere Netze und echte Mobilgeräte erfordern eigene Proben.

## Zu zweit an verschiedenen Orten

Öffnet den veröffentlichten Link auf verschiedenen Geräten. Verwendet möglichst WLAN und Mobilfunk. Teilt die Einladung privat. Vergleicht nach jeder Aktion den Spielverlauf. Lasst einen Gast kurz aussteigen und im selben Tab wieder beitreten. Prüft bei ausgeschalteter Uhr die Pause und bei eingeschalteter Uhr die fortlaufende Zeit. Vergleicht nach Rückkehr die Platzzuordnung und die exportierten Zugzeiten. Schließt den Raum vom Host aus. Falls „Direkt“ nicht zustande kommt, wiederholt die Probe mit einem neuen Relay-Raum.

## Lokale Mattprüfung neu bauen

Nur für Änderungen an der eingebetteten Mattprüfung werden Python ab 3.11 und eine Rust-Installation mit Cargo und rustup benötigt. Zum Spielen ist dieser Schritt überflüssig.

```sh
rustup target add wasm32-unknown-unknown
python3 tools/mate/embed.py
node --test tests/clock.cjs
```

Das Skript baut mit `tools/mate/Cargo.lock` in einem temporären Verzeichnis und ersetzt den komprimierten Block `mate-wasm` in `index.html`. Es gibt die SHA-256-Prüfsumme des unkomprimierten Moduls aus. Beim ersten Build werden die Rust-Abhängigkeiten geladen. Bei Änderungen der Abhängigkeiten auch die Lizenzhinweise in `THIRD_PARTY.txt` und im HTML aktualisieren.

## Wiederherstellung prüfen

Die Browserläufe verwenden Wegwerfprofile. Der lokale Test umfasst gemeinsames Spiel und Spiel gegen den Computer, Fortsetzen, Löschabbruch, Bestätigung, unlesbare Version und gesperrten Speicher. Chromium beendet den Renderer über `Page.crash`. WebKit schließt den Tab kontrolliert.

```sh
node tests/local-recovery.cjs chromium
node tests/local-recovery.cjs webkit
node tests/multiplayer.cjs --recover
node tests/multiplayer.cjs --recover --pending
node tests/multiplayer.cjs --recover --write-failure
node tests/multiplayer.cjs --concurrent-rematch
node tests/multiplayer.cjs --recover --time
node tests/multiplayer.cjs --recover --flag
```

Der Mehrspielertest prüft nach einer bestätigten Aktion den Absturz des Host-Tabs, Wiederherstellung im gleichen Browserprofil, die Sperre gegen einen zweiten Host und die Fortsetzung mit den ursprünglichen Gästen. Bei einer blockierten Datenbank bleibt der letzte bestätigte Stand maßgeblich. Eine gesonderte Probe bricht die nächste Transaktion absichtlich ab. Der Revanchetest überlappt die Zusagen bei verzögerter Speicherung. Standardmäßig ersetzt der Test die Vermittlung durch einen lokalen Signalaustausch. Für eine Prüfung mit öffentlichen Diensten ausschließlich fiktive Namen und frische Räume verwenden. `--direct` beziehungsweise `--relay` aktiviert die externen Dienste. `--pages` lädt die veröffentlichte Seite und vergleicht ihre Bytes mit der lokalen Datei.

## Zugliste, Brettdrehung und Eröffnungsdaten

`scoresheet.cjs` überprüft in vier Bildschirmgrößen die Seitenwahl, Markierungen, Bewegungseinstellungen, Restzeit und Bedienung der Uhr direkt am Brett. Es öffnet fünf Stellungen aus der Zugliste und kontrolliert Rückkehr, Wechsel der Figurenkürzel, echte PGN-Downloads und das Abbrechen einer neuen Partie. In einer laufenden Zeitpartie ist der Zugriff auf die Analyse gesperrt.

```sh
node tests/scoresheet.cjs chromium
node tests/scoresheet.cjs webkit
node tests/commentary.cjs
node tests/commentary-ui.cjs chromium
node tests/commentary-ui.cjs webkit
node tests/multiplayer.cjs --commentary
node tests/multiplayer.cjs --commentary --mixed
```

Die Tests vergleichen Eröffnungsstellungen, Zugumstellungen, Taktikmotive, Rückblenden und Beispiele. Sie prüfen auch, dass die laufende Zeitpartie keine Kommentare anbietet und dass sich das echte Brett beim Nachspielen nicht ändert.

Mit Python 3 und `chess==1.11.2` prüft `python3 tools/openings/build.py --check` die eingebetteten Daten gegen den festgelegten öffentlichen Quellstand. Für eine Offline-Prüfung `--data-dir /pfad/zum/datensatz` angeben. Der Ordner muss die fünf unveränderten Dateien `a.tsv` bis `e.tsv` enthalten. Die Prüfsummen stehen im Werkzeug.

## Quellen und Lizenztexte prüfen

Die beiden folgenden Läufe öffnen die Offline-Ansicht mit Touch beziehungsweise Tastatur, vergleichen die aufgeklappten Texte mit den Projektdateien und prüfen Escape, Fokusrückkehr und Linkziel. Das externe Ziel wird lokal abgefangen. Mit `--pages` als letztem Argument prüft der Test die öffentliche Seite und vergleicht die HTML-Datei byteweise.

```sh
node tests/licenses.cjs chromium
node tests/licenses.cjs webkit
```

## Startbild und Klänge

Diese Programme akzeptieren zusätzlich `--pages` für die veröffentlichte Fassung. Sie vergleichen die HTML-Datei vor dem Test mit dem lokalen Stand.

```sh
node tests/welcome.cjs chromium
node tests/welcome.cjs webkit
node tests/sound.cjs chromium
node tests/sound.cjs webkit
```

Der Startbildtest misst veränderte Bildpunkte, Tab- und Touchbedienung sowie das Anhalten in Dialogen, im Spiel und bei Bewegungsreduktion. Der Klangtest prüft alle erzeugten Stereopuffer, misst das Signal bei echten Spielaktionen vor der Audioausgabe und prüft das Stummschalten. Physische Lautsprecher sind damit nicht geprüft.

`node tests/multiplayer.cjs --mixed` spielt mit Chromium als Host und WebKit als Gast. Die umgekehrte Rollenverteilung erfordert zusätzlich `--webkit`. Der Test vergleicht die tatsächlich verwendeten Browser. Ohne `--direct` oder `--relay` bleibt die Vermittlung lokal.
