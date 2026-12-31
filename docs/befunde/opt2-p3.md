# Zweite Runde, P3: Laden, Kartenbau, Speicher, langer Betrieb

Zweig `claude/leistung-p3`, Ausgangswert `d42422b1` (Fassung 85). Gemessen im Prüfbrowser (Chromium, vier Kerne, Softwaregrafik, gezeichnet wird dabei nicht). **Am echten iPhone und in Safari ist nichts davon gemessen.**

## Kurzfassung
1. **Der Speicher der Seite war das größte Problem:** Nach 22 Gebietswechseln lagen bis zu 490 MB Rohfelder in der Seite, auf dem Grafikchip brauchte das Spiel nur rund 50 MB; jetzt sind es höchstens @ROH@ MB, bei gleichem Bild.
2. **Auf dem Grafikchip blieb bei jedem Gebietswechsel etwas liegen** (rund 37 Puffer), jetzt nichts mehr.
3. **Hinter dem Ladebild steht in Wald, Valtheris, Zitadelle, Frostkrone, Kette, Unterstadt, Morgenland und Heiligtum fast nichts mehr länger als 50 ms still**, vorher bis 216 ms; die Zuflucht liegt weiter bei rund 100 ms.
4. **Zwischengegner aus Aufträgen hielten das Bild beim Auftritt rund 50 ms an**, sie sind jetzt vorher gebaut; und wer einige Sekunden auf dem Titel bleibt, kommt rund 0,5 s schneller in die Zuflucht.
5. **Alle 16 Vergleichsbilder** (Zuflucht, elf Gebiete, Gefecht, zwei Bosse, Film) **sind bildpunktgleich.**

## Vorher und nachher

**Speicher** (`node e2e/speicher.mjs --runden 2`, mittlere Stufe, alle elf Gebiete zweimal, nach erzwungener Müllabfuhr, MB, je ein Lauf)

| | vorher | nachher |
|---|---|---|
@SPEICHER@

„Rohfelder“ sind Netze, Karten, ausgepackte Dateien und Klänge. Der belegte Speicher ist der von Chromium samt Helfern; Safari legt anders an, vergleichen lassen sich nur die beiden Fassungen.

**Längste Blockade und Gesamtzeit beim Betreten, ms** (`takt.mjs`, mittlere Stufe, Median aus drei Läufen, dahinter die Spanne, alt und neu abwechselnd; 0 heißt: keine Aufgabe über 50 ms)

| Ort | Blockade vorher | nachher | gesamt vorher | nachher |
|---|---|---|---|---|
@TAKT@

Der erste Film läuft in beiden Fassungen gleich (69 und 87 ms, je ein Lauf). Nach diesen Läufen kamen noch zwei Schritte dazu: die Flutfläche des Nebelmeers in Teilen und das schnellere Glätten der Ufer.

**Weitere Werte**

| Was | vorher | nachher | Womit |
|---|---|---|---|
| Zuflucht nach 9 s auf dem Titel, ms, vier Läufe | 1894 (1504–2869) | 1364 (1340–2345) | eigener Messstand |
| Auftritt des Kettenschmieds, längstes Bild der Figurenbühne, ms | 60 | 4 | eigener Messstand |
| Grafikpuffer am Feuer, Zahl nach fünf kurzen Besuchen | 651 auf 741 | 639, gleichbleibend | eigener Messstand |
| 685 Modelldateien auspacken, ms | 3149 | 2214 | Node, bitgleich |
| Geländefeld je Karte, ms | 64 | 24 | Node, 24 Karten, bitgleich |
| Uferlinien je Karte, ms | 23 | 13 | Node, 24 Karten, bitgleich |

@SPIEL@

## Die Ursachen
1. **Ausgepackte Modelldateien blieben für immer liegen.** Ausgepackt belegt eine Datei das Sechsfache, gebraucht wird sie nur, solange daraus Netze entstehen (62 MB nach einem Gebiet, wachsend).
2. **Ein versteckter Halter.** Die Bewegungen einer Figur (`life`, `extra`) sind Funktionen im selben Rahmen wie ihr Baukasten. Solange das Modell im Vorrat lag, hielten sie dessen Arbeitsfelder und noch einmal die ausgepackte Datei fest (rund 55 MB).
3. **Das volle Netz jeder Figur.** Es dient als Vorlage für den Schatten und erscheint nur, wenn die Kamera ganz nah ist. Es lag für alle vorgebauten Gegner bereit (78 MB bei 86 Figuren).
4. **Three.js gibt nur frei, was es kennt.** Vorab hinaufgeladene Netze, die bis zum Verlassen nie ins Bild kamen, meldet es nie bei sich an; `dispose()` lief ins Leere.
5. **Probefiguren in einem Rutsch und doppelt.** Beim Betreten entstanden alle Probefiguren in einer Aufgabe, und sechs kleine Bosse zusätzlich in einer Detailstufe, die im Spiel nie vorkommt.
6. **Zwischengegner standen in keinem Aufgebot.** Was der Auftrag mitbringt, entstand erst beim Auftritt.

## Was geändert ist
- `render/imported/loader.ts`: Dateien liegen gepackt bereit; ausgepackte Felder gehen acht Sekunden nach dem letzten Zugriff. Wer sie danach braucht, packt in Schritten neu aus, ohne Netz.
- `render/figures/core/sculpt.ts`: Der Baukasten lässt nach dem Backen alles los.
- `render/figures/core/solid.ts`: Gegner anderer Gebiete behalten kein volles Netz. Nach der Ankunft in ihrem Gebiet entsteht es in Scheiben neu. Bewohner, Helden und Begleiter behalten es.
- `render/core/ship.ts` (`enrol`, `recall`): Hochgeladenes wird angemeldet, halb Hochgeladenes beim Kartenwechsel zurückgenommen.
- `render/questCast.ts`, `render/stage.ts`: Aufgebot des Auftrags; Probefiguren einzeln und in der richtigen Stufe. Wer nur vielleicht kommt, entsteht nach der Ankunft.
- `render/Renderer.ts`: Effekte entstehen in der ruhigen Zeit auf dem Titel.
- `render/imported/format.ts`, `render/environment/{field,liquids}.ts`, `borders/quay.ts`: dieselben Rechnungen ohne Zwischenobjekte; Flutfläche in Schritten.
- `src/sim`, `server`, `src/contracts` und alle Grenzen in Tests sind unverändert.

## Kartenbau
Nichts geändert. `walkMask` macht nach der ersten Runde noch rund 7 % des Kartenbaus aus (1,3 von 17,9 s über 108 Karten samt Wegenetz), der Rest verteilt sich auf viele kleine Posten. Alles läuft im Helfer neben dem Hauptfaden. Ein Zwischenspeicher brächte wenige Millisekunden je Karte und das Risiko einer abweichenden Karte.

## „Titel nach Neuladen im Augenblick der Ankunft“
Kein Rückschritt gefunden. Alt und neu sind gleich, und der Wert hängt an der Reihenfolge der Messung: Kommt der Ort als erster in einem frischen Prüfbrowser dran, sind es 1100 bis 1490 ms, später im selben Browser 556 bis 670 ms. In der Seite selbst gemessen steht der Titel nach dem Neuladen in 0,7 bis 1,0 s, gleich ob sofort nach der Ankunft oder sechs Sekunden später.

## Verworfen
- **Requisitenpakete freigeben, wenn die Seite verdeckt wird:** nur rund 12 MB, dafür Neubau bei jeder Rückkehr.
- **Felder der drei Netzstufen teilen:** Die Punkte der Stufen liegen durch das Auftragen dünner Stellen nicht am selben Ort, das Bild wäre nicht gleich.
- **Zwischenspeicher für `walkMask`:** siehe oben.
- **Kleinere Zahlenformate für Knochengewichte und Richtungen:** brächte grob geschätzt weitere 15 bis 25 MB, ändert aber Felder, die viele Stellen unmittelbar lesen. Nicht gemessen, bei Bedarf eine eigene Aufgabe.

## Offen und Grenzen
- **iPhone und Safari sind ungemessen.** Ob Safari bei der alten Menge wirklich abbrach, ist nicht belegt.
- Der belegte Speicher in Chromium wächst in den ersten elf Gebieten weiter, weil jedes Gebiet eigene Figuren und Programme mitbringt; in der zweiten Runde steht er fast still.
- In der Zuflucht bleiben 60 bis 110 ms: das Bild des Holzschilds (ein einziger Aufruf, siehe `opt-laden.md`) und der Aufbau der Anzeige im ersten Bild. Beides liegt hinter dem Ladebild.
- Der Abschnitt „Boss“ von `ruckler.mjs` scheitert wie schon vor dieser Runde.

## Geprüft
@PRUEFUNG@

## Am Gerät
1. Spiel mit `?messen` öffnen, alle elf Gebiete nacheinander betreten und jeweils sofort heimkehren, dann noch einmal. Die Seite darf dabei nie von selbst neu laden. Bericht kopieren: Die Zahl der Netze am Feuer soll in der zweiten Runde nicht mehr steigen.
2. Wer einen Mac hat: Safari, Entwickler, iPhone, Zeitleisten, „Speicher“ einschalten und denselben Weg gehen. Mit Fassung 85 vergleichen.
3. Zehn Minuten kämpfen, in eine andere App wechseln, fünf Minuten warten, zurückkehren. Das Spiel soll dort stehen, wo es war.
4. Den Auftrag „Der Kettenschmied“ (Aschelande) spielen: Sein Auftritt darf nicht ruckeln.

## Werkzeuge
- `node e2e/speicher.mjs` (neu): Speicher je Ort samt Spitze; `--inhalt 40` nennt die Halter der größten Rohfelder, `--verlauf` den Speicher alle 250 ms.
- `takt.mjs --summe 40` (neu): die Funktionen mit der meisten Zeit vom Aufbruch bis zur Ankunft. `takt.mjs` und `ladespur.mjs` erreichen jetzt alle elf Gebiete.
- `bildlast.mjs --szenen gebiet:mistsea` (neu): jedes Gebiet als Vergleichsbild.

## Quellen
Three.js 0.188 in `node_modules`: `WebGLGeometries.js`, `WebGLObjects.js`, `WebGLRenderer.js` (`projectObject`). Safaris Speichergrenze habe ich nicht nachgeschlagen.
