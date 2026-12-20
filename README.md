# Schachsalon

Eine Partie zu zweit. Mit Zeit zum Nachdenken und allen Zügen zum Nachspielen.

**[Jetzt im Browser spielen](https://godmodeai2025.github.io/schachsalon/)** · Für zwei Personen einschließlich Host

[![Titelbild von Schachsalon](vorschau.jpg)](https://godmodeai2025.github.io/schachsalon/)

## Einen Raum eröffnen

1. Wähle **Raum erstellen** und gib deinen Spielnamen ein.
2. Wähle **Direkt** oder **Relay** und öffne den Raum. Lass den Host-Tab offen.
3. Teile den Link, den QR-Code oder den Raumcode privat. Gäste öffnen den Link oder wählen **Mit Code beitreten**. Erst **Beitreten** startet die Verbindung.
4. Sobald alle Plätze besetzt sind, klickst du auf **Partie starten**. Für eine Revanche stimmen nach dem Ende alle zu.

**Direkt** verwendet WebRTC. PeerJS Cloud und Google STUN vermitteln die Verbindung. Wer einen eigenen TURN-Server betreibt, kann ihn optional eintragen. Kommt keine Verbindung zustande, schließt der Host den Raum und erstellt mit **Relay** einen neuen. Die neue Einladung enthält eine längere Adresse. Am bequemsten ist der Link. Für Relay benötigt ihr WebAssembly und einen erreichbaren öffentlichen Dienst von n0.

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

Wenn die Verbindung ausfällt, pausiert die Runde. Der Gast kann im selben Tab erneut verbinden oder mit derselben Einladung zurückkehren. Bleibt ein Platz leer, kann der Host die Runde beenden und den Warteraum neu öffnen. Wird der Host-Tab geschlossen oder neu geladen, endet der Raum. Die Partie wird nicht dauerhaft gespeichert.

Im Menü **Browser testen** kannst du Grafik und lokale Datenübertragung prüfen. Ob die Geräte in zwei verschiedenen Netzen einander erreichen, zeigt erst die gemeinsame Partie.

[Technik, Grenzen und WebMCP](docs/ARCHITEKTUR.md) · [Prüfungen ausführen](docs/TESTS.md) · [Hinweise zu eingebetteten Komponenten](THIRD_PARTY.txt)
