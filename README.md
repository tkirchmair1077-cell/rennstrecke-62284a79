# Rennstrecke

Statisches Lernspiel für Mathematik der 2. Klasse nach Lehrplan 21. Sechs Strecken: Plus und Minus bis 100, Zahlenmauern, Zehner und Einer, Franken und Rappen, Einmaleins 2/5/10, Uhrzeit. Das Thema ist ein Mountainbike-Rennen mit Punkten, Trikots und einem Podest. Ein Rennen mit allen Aufgaben richtig gibt das Regenbogentrikot. Jede Strecke hat eine Bergetappe mit 15 Aufgaben, die steiler werden. Mehr als 85 Prozent gibt das gepunktete Bergtrikot. Le Tour mischt 25 knifflige Aufgaben aus allen Strecken: über 75 Prozent Platz 3, über 80 Prozent Platz 2, über 90 Prozent Platz 1 mit Gelbem Trikot und gelbem Helm.

Kein Konto, keine Auswertung, keine Schrift und kein Skript von einem CDN. Der Fortschritt bleibt im Browser dieses Geräts (`localStorage`). In der Elternansicht lässt er sich als JSON-Datei sichern und wieder laden.

## Start

Die Dateien liegen im Wurzelverzeichnis. Lokal:

```bash
python3 -m http.server 8080
```

Dann die Seite im Browser öffnen. Auf dem iPad: Teilen, dann «Zum Home-Bildschirm». So läuft das Spiel ohne Adressleiste und bleibt offline verfügbar. Ein Service Worker speichert die Dateien nach dem ersten Laden.

## Elternansicht

Das Zahnrad lange drücken und `12 + 7` rechnen. Dort siehst du Genauigkeit pro Übung, Schwachstellen, Rennen und Zeit, kannst einen Schwerpunkt setzen und den Fortschritt sichern. Auf den Strecken stehen Training und Rennen in Prozent: über 85 % grün, 70 % bis 85 % gelb, unter 70 % rot. Bergetappen zählen zum Rennen. Alte Spielstände ohne diese Prozentwerte werden aus den bisherigen Antworten, Übungszählern, Rennen, Bergetappen und Le-Tour-Runden ergänzt. In der Auswertung zeigt jede Strecke die letzten Trainings und Rennen mit Datum, Anzahl und Prozent. Gemischte Runden zählen nur mit den Aufgaben dieser Strecke. Bergetappen sind extra beschriftet. Jede Strecke hat Stufen. Stufe 1 ist der bisherige Inhalt. Die nächste Stufe geht auf, wenn 7 der letzten 8 Aufgaben stimmen. In der Elternansicht lässt sich die Stufe auch von Hand setzen.

## Tests

```bash
node --test tests/*.test.js
```

Die Prüfungen decken die Aufgabengeneratoren ab, besonders Geld, Stellenwert, Zahlenmauern und die Antwortkontrolle.

## Datenschutz

`robots.txt` sperrt alle Crawler. Die Seite setzt `noindex, nofollow`. Es gibt keine Namen, Fotos oder Schulangaben. Ein Spitzname bleibt nur auf dem Gerät.

## GitHub Pages

Branch `main`, Ordner `/` (Root). Die Datei `.nojekyll` liegt bei, damit Pages die Dateien unverändert ausliefert.
