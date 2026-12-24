# Restpunkte der Menüs

Stand: aufgesetzt auf Fassung 39. Gemessen mit `src/ui/dev/panels.mjs` (`PRUEFEN=1`) über alle Fenster in hoch (393 × 660), quer (852 × 393), pc (1440 × 900), lap (1280 × 720) und tab (820 × 1180), jeweils mit Schrift 1,0. Mit Schrift 1,3 in hoch, quer, pc und tab. Die Bilder sind durchgesehen, dazu Gepäck und Charakter aller vier Klassen am PC sowie Archiv, Portal, Schmiede und Trainingsplatz mit eingeschalteten Kapiteln. Vom neuen Freundesfenster sind vier Ansichten am PC und Tablet angesehen, nicht alle.

Bilder, links vorher, rechts nachher: [quer](menues-rest-quer.jpg) · [PC](menues-rest-pc.jpg) · [Tablet](menues-rest-tablet.jpg). Die Helden tragen in manchen Paaren andere Stücke, weil die Zustände im Bilderbogen aufeinander aufbauen.

## 1. Tippflächen

| Knopf | vorher am PC und Tablet | jetzt |
| --- | --- | --- |
| Schließen, Zeichenknöpfe, Karte | 42 × 42 | 44 × 44 |
| Knöpfe, ruhige Knöpfe (Leeren, Zurücksetzen, ¼ ½) | 36 bis 41 hoch | 44 |
| Auswahl nach Seltenheit, Filter im Gepäck | 34 bis 39 hoch, Edelsteine 36 breit | 44 |
| Punkte je Tipp, Einstellungen, Schwierigkeit, Reiter | 39 bis 41 | 44 |
| Attribut erhöhen, Platz wählen, Vorräte, Schieber, Schalter, Tasten | 37 bis 41 | 44 |

Die Höhen stehen jetzt in den Grundregeln und gelten auf jedem Gerät. Vorher galten sie nur für Telefon und Finger. Die Messung findet am PC und Tablet keine kleinere Fläche mehr.

Eine Meldung bleibt, und zwar mit Absicht: Mit Schrift 1,3 hochkant schrumpft das Rad der Seelenlichter über dem offenen Blatt auf 32 px je Licht. Dort nimmt es keine Tipps an (`pointer-events:none`), geblättert wird mit den Pfeilen am Blatt. So war es schon vorher.

## 2. Umschmieden quer mit Schrift 1,3

Zu sehen war eine Eigenschaft, jetzt sind es zwei ganze und die dritte zum größten Teil. Bei wenig Höhe weicht das Feuerbild, die Kosten stehen in einer Zeile ohne Vorrat dahinter, und die Güte rückt neben die Spanne. Am Tablet mit Schrift 1,3 gilt dasselbe, dort sind drei zu sehen.

## 3. Waffenkopf der Heldenfigur

Das Standbild war mit 480 × 768 zu schmal, und eine Maske blendete beide Ränder aus. Es ist jetzt 640 × 768 groß und ohne Maske. Die Figur bleibt gleich groß, die Waffe ragt über ihr Feld hinaus. Gilt auch im Gepäck.

## 4. „Level 17“ am Tablet

„Level 17“ und die Erfahrung brechen nicht mehr in sich um. Reicht der Platz nicht, steht die Erfahrung darunter.

## 5. Durchsicht aller Fenster

- **Kopfzeile:** Sie richtet sich nach ihrer eigenen Breite. Erst weichen die Zeichen der Reiter und der dritte Vorrat, dann der Titel, zuletzt bekommen die Reiter eine eigene Zeile. Vorher lagen sie mit Schrift 1,3 unter Vorrat und Schließen. Quer passt „Ausbau“ wieder neben den Vorrat.
- **Fähigkeiten am Tablet, Schrift 1,3:** Die Liste war auf wenige Buchstaben zusammengedrückt. Das Blatt steht jetzt unter Belegung und Liste, auch mit Schrift 1,0.
- **Werte, Schrift 1,3:** Die „+1“-Knöpfe verdecken die Namen der Attribute nicht mehr.
- **Talente:** „Erschütterung“ läuft nicht mehr in die Punktzahl.
- **Stationen am Tablet, Schrift 1,3:** Der Ausbau lief in die Liste. Die Bühne ist höher, Zitat und „Jetzt“ weichen bei Enge.
- **Wegweiser und Einstellungen am Tablet:** Alle Reiter passen nebeneinander. Vorher war „Reise“ halb weggerollt.
- **Portal:** Schilder wachsen mit der Karte statt mit der Schrift. Am Tablet verdeckte das Versunkene Heiligtum die Ruinen von Valtheris so, dass sie sich in der Mitte nicht antippen ließen. Die vier Schwierigkeiten und der Rohstoff sind nicht mehr abgeschnitten.
- **Gepäck:** „Alles Schwächere auswählen“ ist ganz zu lesen. Lange Namen werden getrennt („Schatten-zorn“ statt „Schattenzo-rn“).
- **Zerlegen:** „Stand der Letzten Mauer und 19 weitere“ statt eines abgeschnittenen zweiten Namens.
- **Tausch quer, Schrift 1,3:** „Tauschen“ ragt nicht mehr in die Liste.
- **Einladung am Tablet, Schrift 1,3:** Name und Text der Karte waren auf einzelne Buchstaben zusammengedrückt, die Karte ist jetzt breit genug.

Kleine Kehrseite: Die Filter im Gepäck brauchen am PC durch die größeren Knöpfe etwas mehr Höhe.

## Prüfungen

- Typprüfung, ganze Testreihe und Build laufen durch. `e2e/inventar.mjs` und `e2e/menues.mjs` bestehen.
- `e2e/stationen.mjs` ist in diesem Prüfcontainer unzuverlässig: Der Browser hängt zeitweise mehrere Sekunden, die Probe bricht dann an wechselnden Stellen mit Zeitüberschreitung ab. Auf dem unveränderten Stand scheiterten 5 von 6 Läufen, auf dem neuen alle 5. Mit derselben Probe und nur längerer Wartezeit (60 statt 8 Sekunden) besteht der neue Stand vollständig in hoch, quer und pc. An der Probe im Repo ist nichts geändert.
- Einige Zustände im Bilderbogen melden „GESCHEITERT“, obwohl das Spiel stimmt: Zwischengegner im Archiv brauchen `KAPITEL=1`, `smithy-werte` und `smithy-ausbau` gibt es nur in bestimmten Formen, und bei `bag-angelegt` und `hero-gelernt` ist die Handlung im selben Spielstand schon erledigt.
- `panels.mjs` nennt je Fenster jetzt bis zu 60 statt 14 Funde.
- Nicht geprüft: echte Geräte. Alle Angaben stammen aus Chromium.
