# Projektauftrag für Schachsalon

Spiele eine Partie am Brett oder gegen den Schachcomputer. Gib vor dem Absetzen einer Figur eine klare Rückmeldung zu den legalen Feldern. Erhalte Regeln, Spielstände und vorhandene Spielarten. Nutze die bestehende Darstellung und Eingabesteuerung. Zeige die nächste Aktion vor dem Auslösen und gib nach der Eingabe eine sichtbare Rückmeldung.

## Bedienung

Tab zum Brett · Pfeile bewegen · Enter oder Leertaste bestätigen

Figur und Zielfeld antippen oder die Figur auf ein markiertes Ziel ziehen. Am oberen Rand stehen die möglichen Felder.

## Was sich im Spiel gezeigt hat

Die Vorschau fragt dieselben erlaubten Züge ab wie das Absetzen. Ein Abbruch hebt die Vorschau auf. Gedrehte Bretter behalten die korrekten Koordinaten.

Ein breiter Lichtreflex läuft über die Marmoradern. Kontaktschatten setzen die Figuren aufs Brett. Markierungen unterscheiden den letzten Zug vom aktuellen Ziel.

## Wiederholbare Prüfung

Prüfe auch das Querformat mit der Safari-Leiste und dem Displayausschnitt auf beiden Seiten. Der Platz für Zeitwahl, Hilfe und Projektlink bleibt in beiden Drehrichtungen erhalten.

Das Brett zweimal drehen. f2–f3, e7–e5, g2–g4 und Dd8–h4 spielen. Das Matt und den letzten Zug im Protokoll prüfen.

Mit eingerichteter Testumgebung laufen `node tests/verify.cjs chromium`, `node tests/verify.cjs webkit`, `node tests/multiplayer.cjs`. Die [Architektur](docs/ARCHITEKTUR.md) nennt die verwendeten Bausteine und die Grenzen der Prüfung.

## Bildvergleich

Bild 4 von 12 im selben Ablauf. [Spielszene als GIF ansehen](bilder/spiel.gif).

| Vorher | Nachher |
| --- | --- |
| ![Schachsalon vor der Änderung](bilder/steuerung-vorher.jpg) | ![Schachsalon nach der Änderung](bilder/steuerung-nachher.jpg) |
