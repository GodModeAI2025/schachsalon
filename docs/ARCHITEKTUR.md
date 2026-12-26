# Schachsalon im Browser

Die spielbare Datei ist `index.html`. Sie lädt keine Bibliotheken, Schriften oder Grafikdateien nach. Das Brett kombiniert eine WebGL-2-Fläche mit fokussierbaren HTML-Schaltflächen und eigenen Vektorgrafiken. Wenn kein WebGL-Kontext aufgebaut werden kann oder er verloren geht, bleibt das Spielfeld in CSS sichtbar. Der Computergegner nutzt einen Web Worker. Der Browser kann bei blockierten Workern im Hauptfenster rechnen.

## Rollen und Abgleich

Ein Host hält den verbindlichen Spielstand in seinem Tab. Gäste schicken einzelne Aktionen mit Runde und Versionsnummer. Der Host prüft Sitzplatz und Zugrecht und sendet den bestätigten Stand zurück. Eine lokale Kennung im Sitzungsspeicher erlaubt dem gleichen Tab die Rückkehr, sofern der Browser Sitzungsspeicher zulässt. Ein neuer Tab oder ein anderes Geräteprofil hat diese Kennung üblicherweise nicht. In einem laufenden Spiel kann niemand einen zusätzlichen Platz einnehmen.

Der Host prüft jeden Zug auf Grundlage der aktuellen FEN-Stellung mit [chess.js](https://github.com/jhlywa/chess.js). Die Zugliste enthält SAN. Der Export baut die Partie aus den bestätigten Zügen auf. Dreifache Wiederholung und die 50-Züge-Regel führen in dieser Freizeitvariante automatisch zum Remis. Es gibt keine Wertungszahl.

Die Teilnehmer vertrauen dem Browser des Hosts. Für eine private Runde sollte der Code vertraulich bleiben. Einladungen gehören nicht in öffentliche Beiträge oder Fehlerberichte.

## Schachuhr

Der Host legt beim Öffnen des Raums eine feste Bedenkzeit fest. Der Gast bestätigt sie vor dem Start. Eine ältere Spielversion kann einem Raum ohne Uhr beitreten. Fehlt bei der Anmeldung die Protokollkennung `timeVersion: 1`, weist ein Raum mit Uhr auf die aktuelle Version hin und hält den Platz frei. Bei einem Abbruch im Warteraum verfällt die Bestätigung. Bei einer Revanche stimmen beide dem neuen Start unter gleichen Bedingungen zu.

### Zug und Zeit

Der Host misst mit `performance.now()` in ganzen Millisekunden. Für die Zugentscheidung zählen der zuletzt bestätigte Zeitstand und der Eingang beim Host. Ein Gast sendet einen Spielzug ohne Zeitgutschrift. Die Netzlaufzeit wird nicht abgezogen. Sobald die Frist erreicht ist, gilt die Zeitüberschreitung auch dann, wenn der Browser einen Timer verspätet ausführt. Eine Auswahl, eine angefangene Umwandlung oder ein illegaler Zug ändert die Uhr nicht. Die Zeit der lokalen Regelprüfung geht zulasten keiner Seite.

Beide Seiten beginnen mit Grundzeit plus erstem Fischer-Zuschlag. Weiß läuft zuerst. Ein rechtzeitig abgeschlossener Zug erhält den Zuschlag für den nächsten Zug, sofern die Partie weitergeht. Ein gegnerischer Zug lehnt ein offenes Remisangebot ab. Das Ergebnis hält beide Uhren an. Die Zugliste rekonstruiert beide Restzeiten aus dem Startwert und einem neuen Wert je Halbzug. In der PGN stehen `TimeControl` in Sekunden, nach jedem Zug die Restzeit der ziehenden Seite als `[%clk h:mm:ss.mmm]` und bei einem Zeitverlust `Termination "time forfeit"`.

### Abgleich und Unterbrechungen

Der Host sendet bei jeder Änderung die Version, beide Restzeiten zum Zugbeginn, Zugrecht, Zugbeginn und seinen Sendezeitpunkt. Der Gast schätzt die Differenz der beiden lokalen Zeitachsen über mehrere Hin- und Rückwege. Er verwendet die kürzeste gemessene Laufzeit der letzten 12,5 Sekunden. Nach dem Start folgen kurze Messabstände und danach alle 2,5 Sekunden eine neue Probe. Bei Rückkehr zum Tab startet die Messung erneut. Die Anzeige berechnet sich jeweils aus der Frist. Die Bildwiederholrate ändert sie nicht. Ungleich lange Übertragungswege und gedrosselte Tabs können kurzzeitig unterschiedliche Anzeigen verursachen.

Bei einer Trennung läuft die Uhr beim Host weiter. Der Gast sieht bis zur Rückkehr eine Schätzung, danach den verbindlichen Spielstand. Der Host muss seinen Tab offen halten und den Ruhezustand vermeiden. Beim Wiederanlauf nach einem Tab-Ausfall wird die Zeit der Unterbrechung berücksichtigt. Bewusstes Verlassen beendet die Partie. Es gibt keinen externen Schiedsrichter und keine Turnierzulassung.

### Entscheidung bei Zeitüberschreitung

Das Spiel prüft, ob die Gegenseite durch irgendeine legale Zugfolge mattsetzen könnte. Auch eine Zugfolge mit Hilfe des Gegners zählt. Bei ausgeschlossener Mattmöglichkeit gibt es Remis. Stellungen ohne Mattmöglichkeit für beide Seiten beenden die Partie mit Uhr schon vor dem Zeitablauf.

Die Mattprüfung nutzt [CHA-Solver](https://github.com/miguel-ambrona/chasolver) über ein lokal eingebettetes WebAssembly-Modul. Es prüft die vom Host aus legalen Zügen erzeugte FEN-Stellung. Falls die Suche ausnahmsweise keine Entscheidung liefert, zeigt das Spiel **Stellung prüfen** und lässt das PGN-Ergebnis mit `*` offen. Vor dem Aktivieren der Uhr prüft der Host das Modul mit zwei bekannten Ergebnissen. Bei fehlender Unterstützung bleibt das Spiel ohne Uhr verfügbar.

Grundlagen sind die [FIDE-Regeln für Online-Schach, insbesondere Artikel 3, 4, 5 und 11.4](https://handbook.fide.com/chapter/OnlineChessRegulations) und das [FIDE-Schiedsrichterhandbuch zum ersten Fischer-Zuschlag, Abschnitt 6.3.2](https://arbiters.fide.com/wp-content/uploads/Publications/Manual/Arbiters_Manual_2025.pdf#page=31). Die Zeitwahl umfasst eine Periode mit optionalem Fischer-Zuschlag. Mehrere Turnierperioden oder eine verzögerte Zeitmessung sind nicht vorgesehen.

## Lokaler Computergegner

Nur der Modus **Gegen Computer** startet einen UCI-Prozess für die Partie. Ein separater Worker liest die [Einzelthread-Fassung von Stockfish 19 Lite](stockfish/README.md) aus zwei eingebetteten Dateien. Der Lader versorgt den Worker aus dem Arbeitsspeicher. Es gibt keine Anfrage an einen Engine-Dienst und keine Abhängigkeit von `SharedArrayBuffer`. Die Unterstützung für WebAssembly, SIMD und den Browser-Worker wird durch Ausführen der Engine geprüft. Der freiwillige Test im Startmenü verwendet einen eigenen kurzlebigen Worker und die Grundstellung.

Nach der UCI-Kennung prüft die App `readyok`, begrenzt die Hashtabelle auf 8 MiB und übergibt den vollständigen legalen Zugverlauf in Koordinatenschreibweise. Dazu baut sie die Folge aus den gespeicherten SAN-Zügen wieder auf. Nur ein legaler Zug aus `bestmove` für die laufende Partie, Runde und Revision kann übernommen werden. Die Schachuhr prüft den Eingang beim Host. Veraltete Suchergebnisse werden verworfen. Ein Wechsel der Runde oder das Ende der Partie beendet den Worker.

| Stufe | UCI Skill Level | Höchsttiefe | Suchzeit bis zu |
| --- | ---: | ---: | ---: |
| Einstieg | 0 | 3 | 180 ms |
| Geübt | 5 | 7 | 350 ms |
| Stark | 12 | 13 | 650 ms |
| Sehr stark | 20 | 28 | 1.100 ms |

Mit Schachuhr wird die angeforderte Suchzeit zusätzlich auf 4,2 Prozent der verbleibenden Bedenkzeit begrenzt, mindestens eine Millisekunde. Die tatsächliche Laufzeit hängt vom Gerät ab. Die Uhr entscheidet auch dann, wenn die Engine verspätet antwortet. Zum Anzeigen der Stufe speichert die App die Auswahl zusammen mit der Partie. Das Fortsetzen nach einem Abbruch lädt die letzte bestätigte Stellung und startet eine eventuell ausstehende Berechnung von vorn.

Bei einem Startfehler, einem Stillstand oder einer ungültigen Antwort wechselt die App erkennbar zum einfachen Gegner. Das gilt bis zum Ende der laufenden Partie. Die PGN-Ausgabe unterscheidet reine Stockfish-Partien, den einfachen Gegner und gemischte Partien. Der Zugkommentar und WebMCP erhalten keinen Suchverlauf, keine Bewertung und keine Zugempfehlung von Stockfish.

## Was das Gerät verlässt

- Beim Aufruf von GitHub Pages erhält GitHub die übliche Seitenanfrage. Einladungen tragen den Code im URL-Fragment `#raum=`. Er gehört nicht zur HTTP-Anfrage der Seite. Das Teilen der vollständigen Adresse gibt den Code weiter.
- Erst nach **Raum öffnen** oder **Beitreten** startet die Online-Verbindung. Ein Direkt-Raum nutzt die [PeerJS-Vermittlung](https://peerjs.com/server/getting-started), Google STUN und gegebenenfalls den selbst gewählten TURN-Dienst. Bei WebRTC können Gegenstellen und beteiligte Dienste IP-Adressen sehen. Optionale TURN-Zugangsdaten werden für die Verbindung im Tab verwendet und nicht in die Einladung geschrieben.
- Im Relay-Modus wird das mitgelieferte iroh-Modul geladen. Der öffentliche [n0-Relay-Dienst](https://docs.iroh.computer/concepts/security-privacy) vermittelt verschlüsselte Daten und kann Verbindungsmetadaten wie IP-Adresse, Zeitpunkt und Datenmenge sehen. Die öffentlichen Dienste können ausfallen. Sie sind für private Freizeitrunden mit unvertraulichen Spielnamen vorgesehen.
- Die Mitspielenden sehen Namen, Zugrecht, Spielzüge, gegebenenfalls Bedenkzeiten und Ergebnisse. Das Spiel benötigt weder Mikrofon noch Kamera. Das Einlesen eines QR-Codes geschieht auf dem Gerät des Gasts.
- Der lokale Browser-Test eröffnet zwei WebRTC-Endpunkte ohne externe ICE-Server, prüft die Mattmöglichkeit in einer Teststellung für beide Seiten, lädt das integrierte Relay-Modul und prüft das Zeichnen des Bretts. Ein ausbleibender lokaler Test schließt Verbindungen mit einer anderen Browser-Engine nicht aus.

## WebMCP

Mit [WebMCP](https://webmachinelearning.github.io/webmcp/) können kompatible Browser einer Assistenz gezielt benannte Werkzeuge anbieten. Schachsalon registriert ausschließlich `get_game_status` ohne Parameter. Das Werkzeug gibt Spielname, Phase, Platzanzahl, belegte Plätze und die Seite am Zug aus. Es liefert keine Spielnamen von Personen, keine Einladung und keine Brettdaten. Es darf keine Spielzüge auslösen.

Öffne **WebMCP** auf der Startseite. Wenn das Werkzeug dort angemeldet ist, frage deinen passenden Browser-Assistenten beispielsweise „Frage get_game_status ab. Wie viele Plätze sind besetzt und wer ist am Zug?“. Bei Browsern mit einer Vorschau hilft die [Testanleitung von Chrome](https://developer.chrome.com/docs/ai/webmcp?hl=de#local_webmcp).

## Wiederanlauf des Hosts

Der Host sichert den vollständigen Spielstand in `schachsalon-partien-v1`, Objektspeicher `partien`. Eine Transaktion ersetzt genau einen Stand. Die App fordert strikte Dauerhaftigkeit an, sofern der Browser die Option unterstützt. Sie wartet auf den Abschluss der Transaktion, bevor sie die betreffende Revision an die Gäste sendet. Solange die erste Sicherung nicht möglich ist, weist ein sichtbarer Hinweis auf den Betrieb im Arbeitsspeicher hin. Schlägt eine spätere Aktualisierung fehl, wird die Partie unterbrochen und der vorherige Stand bleibt zur Prüfung verfügbar.

Web Locks sperren jede laufende Sicherung für andere Tabs. Ohne diese API gilt ein erneuerter Besitzvermerk mit 30 Sekunden Laufzeit. Beim Schreiben wird der Besitz innerhalb der Transaktion geprüft. Beim Fortsetzen prüft die App Format, Phase, Sitzplatz und Zustand. Eine unlesbare Kopie bleibt zur bewussten Löschung erhalten. Der Host baut neue Verbindungen auf, die ursprünglichen Plätze werden über die Anmeldedaten aus den Gast-Tabs zugeordnet. Die Gäste erhalten weiterhin nur ihre jeweilige Ansicht.

Die Sicherung enthält vertrauliche Raum- und Sitzdaten. Ein Browserprofil ist eine Vertrauensgrenze. WebRTC-Zustand, offene Verbindungen und TURN-Passwörter werden nicht gesichert. Eine Sicherung auf demselben Gerät schützt nur, solange der Browser die Website-Daten behält.

## Lokale Zugkommentare

Die App rekonstruiert die Stellung aus den SAN-Zügen und gleicht Brett, Zugrecht, Rochaderechte und eine legal nutzbare En-passant-Möglichkeit ab. Das [Eröffnungswerkzeug](../tools/openings/build.py) prüft die fünf Originaldateien vor der Umwandlung. Die deutsche Bezeichnung und ein Hinweis auf ein taktisches Motiv entstehen lokal. Die Kommentare sind weder Bestandteil des Netzprotokolls noch der PGN-Datei. Ein Wechsel zu älteren Zügen ändert den Spielstand nicht.

Beim Wiederherstellen rekonstruiert chess.js die Partie und vergleicht die FEN. Die App zählt die bis zur Speicherung bereits verbrauchte Bedenkzeit und die seitdem vergangene reale Zeit einmal. Danach verwendet sie wieder die monotone Zeit des neuen Tabs. Eine Sicherung mit laufender Uhr und einem Sicherungszeitpunkt in der Zukunft wird abgelehnt. Die Berechnung setzt eine korrekte Systemuhr voraus und bietet keinen Schutz vor Manipulation am Host.

## Grafik und Steuerung · 26. Dezember 2026

Der Platz für Zeitwahl, Hilfe und Projektlink bleibt in beiden Drehrichtungen erhalten. Safari grenzt die Breite direkt auf den sicheren Bereich ein. Bei der Prüfung im iPhone-Simulator blieben dadurch 734 von 852 CSS-Pixeln für die Seite. Die Größenregeln gehen von dieser nutzbaren Breite aus.

HTML-Schaltflächen halten den Tastaturfokus auf dem Brett. Die Vorschau liest den Regelzustand und ändert ihn erst bei einer bestätigten Aktion. Der Hintergrund bleibt von der Trefferfläche getrennt.

Die Vorschau fragt dieselben erlaubten Züge ab wie das Absetzen. Ein Abbruch hebt die Vorschau auf. Gedrehte Bretter behalten die korrekten Koordinaten.

Die Umsetzung liegt in [`index.html`](../index.html), [`tests/verify.cjs`](../tests/verify.cjs).

Die [Vergleichsbilder und die Prüfschritte](../PROMPT.md#bildvergleich) gehören zur Dokumentation. Das Spiel lädt das GIF nie. Die Tests öffneten die HTML-Datei lokal und über HTTP in Chromium, Firefox und WebKit. Die schmale Ansicht ist eine Simulation.

Die Hinweise aus [Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) und [GameDev Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) wurden für die Reihenfolge der Prüfung genutzt. Erst eine Spielaktion ausführen, dann Eingabe und Rückmeldung getrennt beurteilen. Die vorhandenen Browserprüfungen übernehmen die Wiederholung. Dafür braucht die Spielseite keinen zusätzlichen Dienst.
