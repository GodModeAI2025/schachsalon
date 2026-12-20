# Schachsalon im Browser

Die spielbare Datei ist `index.html`. Sie lädt keine Bibliotheken, Schriften oder Grafikdateien nach. Das Brett kombiniert eine WebGL-2-Fläche mit fokussierbaren HTML-Schaltflächen und eigenen Vektorgrafiken. Wenn kein WebGL-Kontext aufgebaut werden kann oder er verloren geht, bleibt das Spielfeld in CSS sichtbar. Der Computergegner nutzt einen Web Worker. Der Browser kann bei blockierten Workern im Hauptfenster rechnen.

## Rollen und Abgleich

Ein Host hält den verbindlichen Spielstand in seinem Tab. Gäste schicken einzelne Aktionen mit Runde und Versionsnummer. Der Host prüft Sitzplatz und Zugrecht und sendet den bestätigten Stand zurück. Eine lokale Kennung im Sitzungsspeicher erlaubt dem gleichen Tab die Rückkehr, sofern der Browser Sitzungsspeicher zulässt. Ein neuer Tab oder ein anderes Geräteprofil hat diese Kennung üblicherweise nicht. In einem laufenden Spiel kann niemand einen zusätzlichen Platz einnehmen.

Der Host prüft jeden Zug auf Grundlage der aktuellen FEN-Stellung mit [chess.js](https://github.com/jhlywa/chess.js). Die Zugliste enthält SAN. Der Export baut die Partie aus den bestätigten Zügen auf. Dreifache Wiederholung und die 50-Züge-Regel führen in dieser Freizeitvariante automatisch zum Remis. Es gibt keine Schachuhr und keine Wertungszahl.

Die Teilnehmer vertrauen dem Browser des Hosts. Für eine private Runde sollte der Code vertraulich bleiben. Einladungen gehören nicht in öffentliche Beiträge oder Fehlerberichte.

## Was das Gerät verlässt

- Beim Aufruf von GitHub Pages erhält GitHub die übliche Seitenanfrage. Einladungen tragen den Code im URL-Fragment `#raum=`. Er gehört nicht zur HTTP-Anfrage der Seite. Das Teilen der vollständigen Adresse gibt den Code weiter.
- Erst nach **Raum öffnen** oder **Beitreten** startet die Online-Verbindung. Ein Direkt-Raum nutzt die [PeerJS-Vermittlung](https://peerjs.com/server/getting-started), Google STUN und gegebenenfalls den selbst gewählten TURN-Dienst. Bei WebRTC können Gegenstellen und beteiligte Dienste IP-Adressen sehen. Optionale TURN-Zugangsdaten werden für die Verbindung im Tab verwendet und nicht in die Einladung geschrieben.
- Im Relay-Modus wird das mitgelieferte iroh-Modul geladen. Der öffentliche [n0-Relay-Dienst](https://docs.iroh.computer/deployment/security-privacy) vermittelt verschlüsselte Daten und kann Verbindungsmetadaten wie IP-Adresse, Zeitpunkt und Datenmenge sehen. Die öffentlichen Dienste können ausfallen. Sie sind für private Freizeitrunden mit unvertraulichen Spielnamen vorgesehen.
- Die Mitspielenden sehen Namen, Zugrecht, Spielzüge und Ergebnisse. Das Spiel benötigt weder Mikrofon noch Kamera. Das Einlesen eines QR-Codes geschieht auf dem Gerät des Gasts.
- Der lokale Browser-Test eröffnet zwei WebRTC-Endpunkte ohne externe ICE-Server, lädt das integrierte Relay-Modul und prüft das Zeichnen des Bretts. Ein ausbleibender lokaler Test schließt Verbindungen mit einer anderen Browser-Engine nicht aus.

## WebMCP

Mit [WebMCP](https://webmachinelearning.github.io/webmcp/) können kompatible Browser einer Assistenz gezielt benannte Werkzeuge anbieten. Schachsalon registriert ausschließlich `get_game_status` ohne Parameter. Das Werkzeug gibt Spielname, Phase, Platzanzahl, belegte Plätze und die Seite am Zug aus. Es liefert keine Spielnamen von Personen, keine Einladung und keine Brettdaten. Es darf keine Spielzüge auslösen.

Öffne **WebMCP** auf der Startseite. Wenn das Werkzeug dort angemeldet ist, frage deinen passenden Browser-Assistenten beispielsweise „Frage get_game_status ab. Wie viele Plätze sind besetzt und wer ist am Zug?“. Bei Browsern mit einer Vorschau hilft die [Testanleitung von Chrome](https://developer.chrome.com/docs/ai/webmcp?hl=de#local_webmcp).
