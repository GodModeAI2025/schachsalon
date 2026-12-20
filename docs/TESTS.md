# Schachsalon prüfen

Zum Spielen reicht die HTML-Datei. Die Tests unten nutzen Node.js 22 oder neuer und für Browserläufe Playwright. Führe sie im Projektordner aus.

## Regeln ohne Browser

```sh
node --test tests/rules.cjs
```

Der Test liest die tatsächlich ausgelieferten Regeln aus der HTML-Datei.

## Offline und Mehrspieler mit lokaler Vermittlung

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
node tests/verify.cjs chromium
node tests/verify.cjs webkit
node tests/multiplayer.cjs
```

Die Installation benötigt ein Netz. Die Bedienproben laufen danach über lokale Dateien. `verify.cjs` verwendet je Browser 1360, 390 und 320 CSS-Pixel Breite. Das kleinste Profil schaltet WebGL 2 ab. Geprüft werden unter anderem Regeln, Eingabeprüfung, Browser-Test, Spielzüge, Computergegner und Neustart. Im Offline-Lauf müssen externe Anfragen ausbleiben.

`multiplayer.cjs` öffnet zwei getrennte Browserkontexte. Der Standardlauf ersetzt die externe Vermittlung durch einen lokalen Nachrichtenaustausch im Testprozess und lässt die externen ICE-Server weg. Die eigentlichen Spielaktionen nehmen den echten WebRTC-Datenkanal. Es folgen ein abgelehntes Remis, ein Matt und eine Revanche.

Der Test liest die sichtbaren Zugangebote eines Gastes noch im selben Klick aus. Während die Bestätigung aussteht, dürfen keine alten Ziele aktiv sein. Die Zuganzeige nennt die gesendete Aktion und die Spielfläche meldet `aria-busy`. Nach der Bestätigung geht die Partie weiter.

## Optional mit externem Verbindungsdienst

Nur mit einer Verbindung zum Internet und neutralen Testnamen ausführen. Die folgenden Tests verwenden erst einen gemeinsamen WebRTC-Raum, dann einen separaten Relay-Raum mit WebKit.

```sh
node tests/multiplayer.cjs --direct
node tests/multiplayer.cjs --relay --webkit
```

Mit der zusätzlichen Option `--pages` wird bei jedem Aufruf die öffentliche Spielseite geladen und mit dem lokalen HTML verglichen. Dazu muss dieselbe Version bereits veröffentlicht sein. Der Test erzeugt flüchtige Räume. Er prüft mehrere Browserkontexte auf demselben Rechner. Andere Netze und echte Mobilgeräte erfordern eigene Proben.

## Zu zweit an verschiedenen Orten

Öffnet den veröffentlichten Link auf verschiedenen Geräten. Verwendet möglichst WLAN und Mobilfunk. Teilt die Einladung privat. Vergleicht nach jeder Aktion den Spielverlauf. Lasst einen Gast kurz aussteigen und im selben Tab wieder beitreten. Prüft Pause, Platzzuordnung und das Ende durch den Host. Falls „Direkt“ nicht zustande kommt, wiederholt die Probe mit einem neuen Relay-Raum.
