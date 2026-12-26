# Schachsalon

Spiele gegen Stockfish 19 Lite oder zu zweit am selben Brett und online. Nutze auf Wunsch die Schachuhr und entdecke die Ideen hinter den Zügen.

[**Spielszene als GIF** · 6,6 s](bilder/spiel.gif) · [Vorher und nachher](PROMPT.md#bildvergleich) · [Steuerung](PROMPT.md#bedienung) · [Architektur](docs/ARCHITEKTUR.md)

**[Jetzt im Browser spielen](https://godmodeai2025.github.io/schachsalon/)** · Allein oder zu zweit

[![Titelbild von Schachsalon](vorschau.jpg)](https://godmodeai2025.github.io/schachsalon/)

## Gegen Stockfish spielen

1. Wähle **Gegen Computer**. Du spielst Weiß. **Stockfish 19 Lite** spielt Schwarz. Auf dem Handy steht **Spielstärke** unter dem Brett.
2. Wähle **Einstieg**, **Geübt**, **Stark** oder **Sehr stark**. Zu Beginn ist *Geübt* eingestellt. Du darfst vor jedem eigenen Zug wechseln. Die Stufen entsprechen keinen festen Elo-Zahlen.
3. Wenn du mit Zeit spielen möchtest, stelle die **Schachuhr** vor dem Start oder vor dem ersten Zug am Brett ein. Sie läuft auch beim Ändern der Stufe weiter.

Die kleinere WebAssembly-Fassung rechnet lokal. Nach dem Speichern der HTML-Datei kannst du ohne Internet spielen. **Browser testen** prüft im Menü, ob die Engine einen legalen Zug berechnen kann. Falls sie ausfällt, zeigt der Schachsalon **Ersatz aktiv** und spielt mit dem einfachen Gegner weiter. Bei der nächsten Partie versucht er es wieder mit Stockfish. In Partien zwischen Menschen bleibt die Engine aus.

**PGN speichern** nennt Stockfish als Gegner, wenn die Engine alle schwarzen Züge ausgeführt hat. Bei einem Wechsel des Gegners während der Partie bleibt der Eintrag *Computer*. Den [Quellcode mit Bewertungsnetz, die Lizenz und die Bauanleitung](docs/stockfish/README.md) findest du im Projekt. Die Engine steht unter der GNU GPL Version 3.

## Ton und Bewegung

Holz und Filz begleiten die Figuren. Ein Schlag, die Rochade, eine Umwandlung und ein Schachgebot haben eigene Klänge. Im Startbild schwebt Staub im Sonnenlicht.

Der Lautsprecher im Spielmenü schaltet den Ton in diesem Tab ein und aus. Zu Beginn ist er aus. Mit dem Pausensymbol hältst du die Hintergrundanimation an. Bei aktivierter Systemeinstellung „Bewegung reduzieren“ bleibt das Startbild ruhig.

## Einen Raum eröffnen

1. Wähle **Raum erstellen** und gib deinen Spielnamen ein.
2. Wähle auf Wunsch unter **Schachuhr** die Bedenkzeit. Entscheide dich für **Direkt** oder **Relay** und öffne den Raum. Lass den Host-Tab offen und das Gerät wach.
3. Teile den Link, den QR-Code oder den Raumcode privat. Gäste öffnen den Link oder wählen **Mit Code beitreten**. Erst **Beitreten** startet die Verbindung.
4. Spielt ihr mit Uhr, bestätigt dein Gast im Warteraum die Bedenkzeit. Dann klickst du auf **Partie starten**. Die Uhr von Weiß läuft sofort.
5. Für eine Revanche stimmen nach dem Ende beide zu. Die Uhren starten mit derselben Einstellung von vorn.

**Direkt** verwendet WebRTC. PeerJS Cloud und Google STUN vermitteln die Verbindung. Wer einen eigenen TURN-Server betreibt, kann ihn optional eintragen. Kommt keine Verbindung zustande, schließt der Host den Raum und erstellt mit **Relay** einen neuen. Die neue Einladung enthält eine längere Adresse. Am bequemsten ist der Link. Für Relay benötigt ihr WebAssembly und einen erreichbaren öffentlichen Dienst von n0.

## Schach entdecken

Die **Zugliste** zeigt jede Zugnummer mit den Zügen von Weiß und Schwarz nebeneinander. Der jüngste Zug ist hervorgehoben. Unter **Alle anzeigen** wechselst du zwischen deutschen und internationalen Figurenkürzeln. Die PGN-Datei verwendet stets die internationalen Zeichen. Bei einer Zeitpartie steht die verbleibende Zeit der ziehenden Seite unter ihrem Zug. **Beide Zeiten nach jedem Zug** zeigt die vollständige Zeitfolge.

Mit **Brett drehen** änderst du nur deine Ansicht. Die Figuren bleiben beim Drehen aufrecht. Wenn du auf deinem Gerät weniger Bewegung eingestellt hast, wechselt die Ansicht sofort.

**Schach entdecken** öffnet sieben Beispiele. Wähle eine Stellung und wechsle zwischen **Vorher** und **Nachher**. Der Pfeil zeigt den Zug. Die markierten Felder helfen dir, das Motiv zu erkennen.

Bei einer Partie **ohne Uhr** erklärt der **Zugkommentar** den zuletzt gespielten Zug. Probiere 1. e4 e5 2. Sf3 Sc6 3. Lc4. Jetzt erkennst du die Italienische Partie und erfährst, warum der Läufer auf c4 interessant ist. Die Schaltfläche **Am Brett ansehen** führt zur Zugfolge. Du kannst auch den gewünschten Zug in der Liste auswählen. Auf einem zweiten Brett siehst du die Stellung und gelangst über **Zurück zur Zugliste** wieder zum passenden Eintrag. Deine Partie bleibt unverändert. Den Kommentar kannst du in deinem Tab ausschalten.

Mit laufender Schachuhr sind die Erklärungen erst nach Partieende verfügbar. Das hält die Analyse aus dem Zeitspiel heraus. Die App bewertet keine Spielstärke und schlägt keine nächsten Züge vor.

Die Eröffnungssuche vergleicht die gespielte Stellung mit 3.865 Positionen aus [Lichess chess-openings](https://github.com/lichess-org/chess-openings), einschließlich möglicher Zugumstellungen. Manche Varianten behalten ihren internationalen Namen. Eigene Regeln markieren beispielsweise Gabeln, Fesselungen, Spieße, Abzugsschach und besondere Züge. Das sind Hinweise auf Muster. Ob eine Kombination wirklich gewinnt, musst du selbst beurteilen. Auch offline funktioniert die Analyse.

## Mit Schachuhr spielen

Auf der Startseite ist die **Schachuhr** zunächst **aus**. Öffne **Schachuhr einstellen**. Wähle eine der zehn Vorgaben oder stelle unter **Eigene Bedenkzeit** 5 Sekunden bis 180 Minuten je Seite und 0 bis 60 Sekunden Zuschlag ein. **Übernehmen** gilt auch für **Am Gerät** und **Gegen Computer**. Online gilt die Einstellung des Hosts für den ganzen Raum.

Lokal kannst du auch direkt über dem Brett **Schachuhr einschalten** wählen. Wähle die Bedenkzeit und dann **Mit Uhr starten**. Hast du schon gezogen, kannst du dort eine **Neue Partie mit Uhr** beginnen. Erst die Bestätigung ersetzt die bisherige Partie. Speichere sie vorher bei Bedarf als PGN. Einen Zeitwechsel innerhalb einer laufenden Partie gibt es nicht.

| Einstellung | Zeit pro Seite | Nach jedem eigenen Zug, wenn es weitergeht |
| --- | --- | --- |
| 5 + 0 | 5 Minuten | Kein Zuschlag |
| 3 + 2 | 3 Minuten und 2 Sekunden zum Start | 2 Sekunden mehr |
| 15 + 10 | 15 Minuten und 10 Sekunden zum Start | 10 Sekunden mehr |

Der erste Fischer-Zuschlag gehört schon zum ersten Zug. So beschreibt es das [FIDE-Schiedsrichterhandbuch, Abschnitt 6.3.2](https://arbiters.fide.com/wp-content/uploads/Publications/Manual/Arbiters_Manual_2025.pdf#page=31).

- Über dem Brett siehst du beide Restzeiten. Der Pfeil zeigt, welche Uhr läuft. Unter zehn Sekunden siehst du Zehntelsekunden.
- Nur ein vollständiger legaler Zug wechselt die Uhr. Bei der Bauernumwandlung zählt die Figurenwahl zur Bedenkzeit. Regeln, Zugliste und Remisangebote halten die Uhr nicht an.
- Online zählt der Eingang beim Host. Plane bei langsamer Verbindung etwas Zeit für die Übertragung ein. Beide Anzeigen gleichen sich laufend ab.
- Läuft deine Zeit ab, gewinnt die Gegenseite, sofern sie durch irgendeine legale Zugfolge mattsetzen könnte. Andernfalls endet die Partie remis. Ist ein Matt für beide Seiten ausgeschlossen, endet die Partie schon in dieser Stellung.
- Unter **Züge → Alle anzeigen** findest du beide Restzeiten nach jedem Halbzug. **PGN speichern** exportiert auch die Bedenkzeit und Zeitstempel zur Partieanalyse.

Die Uhr orientiert sich an den [FIDE-Regeln für Online-Schach, Artikel 3 bis 5 und 11.4](https://handbook.fide.com/chapter/OnlineChessRegulations). Der Schachsalon ist für private Partien gedacht. [Wie die Zeitentscheidung zustande kommt und welche Grenzen es gibt](docs/ARCHITEKTUR.md#schachuhr).

## Am selben Gerät und offline

Speichere auf der Spielseite unter **Regeln → Ohne Internet spielen** die HTML-Datei oder lade `index.html` aus diesem Repository. Öffne sie im aktuellen Browser und wähle **Am Gerät** oder **Gegen Computer**. Du brauchst weder ein Konto noch eine Installation. Das Titelbild, die Schriften, die Regeln und der Computergegner stecken in der Datei. Das separate Vorschaubild dient zum Teilen des Links.

Ziehe Figuren oder wähle Start und Ziel. Mit **Brett drehen** wechselst du die Perspektive. Über **PGN speichern** erhältst du eine Datei für die Analyse. Enthalten sind die sichtbaren Spielnamen und der Zugverlauf.

Tab führt ins Spielfeld. Mit den Pfeiltasten navigierst du über die Felder. Ein weiterer Tab verlässt das Brett. Enter und Leertaste bestätigen. Escape schließt Dialoge. Der Ton ist am Anfang aus.

## Spielregeln

### Schachmatt gewinnt

Weiß beginnt. Wähle eine Figur und dann eines der markierten Ziele oder ziehe sie dorthin. Ein König im Schach muss in Sicherheit gebracht werden. Hat er keinen legalen Ausweg, ist die Partie vorbei.

### Figuren bewegen

Der König geht einen Schritt, die Dame beliebig weit gerade oder diagonal. Türme ziehen gerade, Läufer diagonal. Nur der Springer überspringt Figuren, zwei Felder in einer Richtung und eines quer.

### Bauern und Umwandlung

Ein Bauer zieht ein Feld vorwärts, vom Start aus auch zwei. Er schlägt schräg vorwärts. Einen benachbarten Bauern kannst du direkt nach dessen Doppelschritt auf dem übersprungenen Feld en passant schlagen. Auf der letzten Reihe wählst du Dame, Turm, Läufer oder Springer.

### Rochade

Ziehe den König zwei Felder zum Turm. Beide müssen noch ungezogen und der Weg frei sein. Der König darf dabei weder im Schach stehen noch ein bedrohtes Feld überqueren oder betreten.

### Remis und Notation

Patt, zu wenig Material, dreimal dieselbe Stellung und 50 volle Züge ohne Bauernzug oder Schlag beenden die Partie automatisch remis. Online kannst du ein Remis anbieten. PGN speichert alle Züge in internationaler Schachnotation für die Analyse.

## Nach einem Tab-Absturz

1. Der Host öffnet dieselbe Seite im selben Browserprofil. Bei der heruntergeladenen Datei verwende den ursprünglichen Speicherort.
2. Unter **Partie fortsetzen** oder **Gesicherte Partien** wählt der Host die passende Sicherung und dann **Fortsetzen**. Das funktioniert auch im lokalen Spiel.
3. Im Direktspiel gilt die bisherige Einladung weiter. Bei Relay teilt der Host den neuen Link über **Raum**. Die Gäste verwenden **Mit Code beitreten** in ihren bisherigen Tabs. Eigene TURN-Zugangsdaten gibst du bei Bedarf erneut ein.

Ab Spielbeginn speichert der Host bestätigte Stände in der lokalen IndexedDB. Der Warteraum und eine gerade erst ausgewählte Aktion gehören nicht dazu. Bei einem Speicherfehler beachte den Hinweis auf dem Bildschirm. Solange dein Browser die Partie nur im Arbeitsspeicher hält, gibt es keine Absturzsicherung.

**Die Uhr läuft während der Unterbrechung weiter.** Die vergangene Zeit geht vom Konto der am Zug befindlichen Seite ab. Ändere die Systemzeit währenddessen nicht. Bei Zeitüberschreitung gilt die reguläre Ergebnisprüfung.

Die Sicherung enthält Spielnamen, Spielstand und die reservierten Plätze. Wer das Browserprofil nutzen kann, kann die Partie aufrufen. **Zum Menü** mit bestätigtem Verlassen beendet die Partie und entfernt ihre Sicherung. Einzelne gespeicherte Partien lassen sich nach Rückfrage löschen. Löschen der Website-Daten oder Verlust des Geräts kann alle Stände entfernen. Es gibt keine Sicherung auf einem Server.

## Verbindung und Datenschutz

Wenn die Verbindung des Gasts ausfällt, pausiert eine Partie ohne Uhr. **Mit Uhr läuft die Zeit weiter.** Der Gast kann im selben Tab erneut verbinden oder in diesem Tab mit derselben Einladung zurückkehren. Der Host hält den aktuellen Stand einschließlich eines zwischenzeitlichen Ergebnisses bereit. Ein geschlossener Host-Tab unterbricht die Verbindung. Anschließend kann der Host die gesicherte Partie fortsetzen.

Im Menü **Browser testen** kannst du Grafik, lokale Mattprüfung und Datenübertragung prüfen. Ob die Geräte in zwei verschiedenen Netzen einander erreichen, zeigt erst die gemeinsame Partie.

[Technik, Grenzen und WebMCP](docs/ARCHITEKTUR.md) · [Prüfungen ausführen](docs/TESTS.md) · [Hinweise zu eingebetteten Komponenten](THIRD_PARTY.txt)

## Quellen und Lizenzen

Über **Quellen & Lizenzen** findest du die Lizenztexte auch in der heruntergeladenen HTML-Datei. Das [Quellenverzeichnis](docs/QUELLEN.md) trennt eingebettete Bestandteile, Referenzen, Dienste und Prüfwerkzeuge. Die [Testanleitung](docs/TESTS.md) erklärt die Prüfungen zur Wiederherstellung und zur Offline-Ansicht.
