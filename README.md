# Schachsalon

Spielt zu zweit mit oder ohne Schachuhr. Die Züge und Bedenkzeiten könnt ihr für die Analyse speichern.

**[Jetzt im Browser spielen](https://godmodeai2025.github.io/schachsalon/)** · Für zwei Personen einschließlich Host

[![Titelbild von Schachsalon](vorschau.jpg)](https://godmodeai2025.github.io/schachsalon/)

## Einen Raum eröffnen

1. Wähle **Raum erstellen** und gib deinen Spielnamen ein.
2. Wähle auf Wunsch unter **Schachuhr** die Bedenkzeit. Entscheide dich für **Direkt** oder **Relay** und öffne den Raum. Lass den Host-Tab offen und das Gerät wach.
3. Teile den Link, den QR-Code oder den Raumcode privat. Gäste öffnen den Link oder wählen **Mit Code beitreten**. Erst **Beitreten** startet die Verbindung.
4. Spielt ihr mit Uhr, bestätigt dein Gast im Warteraum die Bedenkzeit. Dann klickst du auf **Partie starten**. Die Uhr von Weiß läuft sofort.
5. Für eine Revanche stimmen nach dem Ende beide zu. Die Uhren starten mit derselben Einstellung von vorn.

**Direkt** verwendet WebRTC. PeerJS Cloud und Google STUN vermitteln die Verbindung. Wer einen eigenen TURN-Server betreibt, kann ihn optional eintragen. Kommt keine Verbindung zustande, schließt der Host den Raum und erstellt mit **Relay** einen neuen. Die neue Einladung enthält eine längere Adresse. Am bequemsten ist der Link. Für Relay benötigt ihr WebAssembly und einen erreichbaren öffentlichen Dienst von n0.

## Mit Schachuhr spielen

Auf der Startseite ist die **Schachuhr** zunächst **aus**. Wähle eine der zehn Vorgaben oder stelle unter **Eigene Bedenkzeit** 5 Sekunden bis 180 Minuten je Seite und 0 bis 60 Sekunden Zuschlag ein. **Übernehmen** gilt auch für **Am Gerät** und **Gegen Computer**. Online gilt die Einstellung des Hosts für den ganzen Raum.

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

## Verbindung und Datenschutz

Wenn die Verbindung des Gasts ausfällt, pausiert eine Partie ohne Uhr. **Mit Uhr läuft die Zeit weiter.** Der Gast kann im selben Tab erneut verbinden oder in diesem Tab mit derselben Einladung zurückkehren. Der Host hält den aktuellen Stand einschließlich eines zwischenzeitlichen Ergebnisses bereit. Wird der Host-Tab geschlossen oder neu geladen, endet der Raum. Die Partie wird nicht dauerhaft gespeichert.

Im Menü **Browser testen** kannst du Grafik, lokale Mattprüfung und Datenübertragung prüfen. Ob die Geräte in zwei verschiedenen Netzen einander erreichen, zeigt erst die gemeinsame Partie.

[Technik, Grenzen und WebMCP](docs/ARCHITEKTUR.md) · [Prüfungen ausführen](docs/TESTS.md) · [Hinweise zu eingebetteten Komponenten](THIRD_PARTY.txt)
