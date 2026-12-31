# Optimierung, Runde 2, P2: Rechenzeit des Prozessors

Zweig `claude/leistung-p2`, Ausgangsstand `d42422b1` (Fassung 85). Gemessen im Prüfbrowser (Chromium, vier Kerne, keine Grafikkarte). **Auf einem iPhone oder in Safari wurde nichts gemessen.**

## Kurzfassung
1. Die Stoffrechnung der Figuren blieb in Chrome je nach Seitenaufruf in einer Endlosschleife aus Übersetzen und Verwerfen hängen und kostete dann rund 1,5 ms je Bild zu viel; das ist behoben, betrifft aber V8, also PC und Android, und auf dem iPhone ist davon kein Gewinn belegt.
2. Nach dem Betreten einer Karte rechneten mehrere Vorarbeiten im selben Bild; jetzt wechseln sie sich ab, und im Wald sinkt die Zahl der Bilder über 8 ms in den ersten fünf Sekunden von 58 auf 16.
3. Große Bauschritte der Figuren sind geteilt, alle Netze kommen bitgleich heraus.
4. Die Anzeige misst ihre Plätze vor dem Schreiben statt danach und verschiebt keine unsichtbaren Zahlen mehr.
5. Danach verteilt sich die Last breit, einen einzelnen großen Posten gibt es im Gefecht nicht mehr; ob das iPhone dauerhaft flüssig und kühl bleibt, muss das Gerät zeigen.

## Vorher und nachher
Gefecht: vier Helden, bis 24 Gegner, Boss. Beide Fassungen rechnen denselben Kampf (gleicher Fingerabdruck der Welt), je Bild und Teil zählt der kleinste Wert aus zwei Seiten. Der Rechner war bei diesem Lauf langsam: Verhältnisse gelten, absolute Zeiten nicht.

| | vorher | nachher | Womit |
|---|---|---|---|
| Gefecht, Rechenzeit je Bild, Mittel | 9,37 ms | 7,28 ms | `gefecht.mjs A B A B --bilder 750` |
| p95 / p99 | 13,9 / 17,3 ms | 10,9 / 13,3 ms | ebenso |
| Bilder über 8 ms von 750 | 496 | 194 | ebenso |
| davon Figuren | 3,81 ms | 2,10 ms | ebenso |
| davon Anzeige | 0,96 ms | 0,86 ms | ebenso |
| Stoff (`swing`, `advance`, `settle`) im schlechten Fall | 1,36 bis 1,67 ms | 0,13 bis 0,18 ms | Profil |
| Wald, erste 5 s: Bilder über 8 / 12 / 16 ms | 58 / 18 / 6 | 16 / 3 / 2 | `betreten.mjs`, Mitte aus drei Läufen |
| Zuflucht, erste 5 s: Bilder über 8 / 12 / 16 ms | 120 / 38 / 15 | 63 / 18 / 6 | ebenso |

**Einordnung:** Der Gewinn im Gefecht ist fast ganz der Stoff, und beide alten Seiten dieses Laufs steckten in der Schleife. Trat sie nicht auf (eine von drei Seiten im einen, eine von zwei im anderen Profil), war die alte Fassung dort genauso schnell. Der übrige Gewinn liegt bei wenigen Prozent und damit nahe am Rauschen.

**Preis:** Die Vorarbeit verteilt sich auf mehr Bilder. Im Wald steigt das mittlere Bild der ersten fünf Sekunden darum von 2,7 auf 4,6 ms. Bodenstücke mit eigener Gestalt liegen etwas später bereit; bis dahin vertritt sie wie bisher das Modell ihrer Art.

## Geändert
- **Stoff** (`figures/anim/chains.ts`): Die vier Schnittwerte lagen in einem gemeinsamen Konstantenobjekt. Den Verwerfungen nach (`--trace-deopt`: „Insufficient type feedback for generic named access“ beim Lesen von `tune.stiff` und `tune.damping`, 257- und 235-mal in einem Lauf) kam V8 davon nicht los. Jetzt stehen sie in einem eigenen Zahlenfeld. Warum das Objekt für V8 unbrauchbar wird, ist eine Vermutung (veraltete interne Form), dass die Schleife weg ist, ist gemessen.
- **Vorarbeit reihum** (`src/core/turns.ts`): Figurennetze, Nahstufen, Bodenstücke und Landkarte fragen, ob sie in diesem Bild dran sind. Unaufschiebbares geht vor. Ein Bodenstück entsteht in zwei Schritten, sein Stapel in einem eigenen Bild.
- **Figurenbau** (`imported/build.ts`, `imported/lids.ts`): Lidhaut (bis 28 ms am Stück), Einfärben und Hüllen geben zwischendurch das Bild frei.
- **Anzeige** (`ui/hud/hud.ts`, `numbers.ts`, `core/dom.ts`): Die Platzmessung erzwang nach Ereignissen einen Umbruch (rund 2 ms im teuersten Bild). Sie läuft jetzt zu Beginn des nächsten Bildes. Ein gutes Drittel der Schadenszahlen ist im Gedränge unsichtbar und wird nicht mehr verschoben. Der Merkspeicher baut keine Schlüssel mehr zusammen.
- **Sichtfenster** (`occluders.ts`, `sightCut.ts`): Entferntes scheidet vor dem Schnitt aus, die Häufchenprüfung rechnet mit flachen Zahlen.
- **Werkzeuge:** `e2e/gefecht.mjs` (zwei Fassungen im selben Kampf, teuerste Bilder, Grafikaufrufe), `e2e/betreten.mjs` (erste Sekunden einer Karte), `tools/modelle/fingerabdruck.mjs` (Netze bitgleich?).

Die Simulation (`src/sim`) ist nicht angefasst.

## Verworfen
- Unsichtbare Schadenszahlen ganz aus dem Baum nehmen (`display`): kein Gewinn.
- Weit entfernte Haut bei der Lidrechnung ohne Exponentialfunktion: kein Gewinn.

## Geprüft und gelassen
- **Simulation:** 0,6 bis 0,8 ms je Bild, breit verteilt. Spitzen bis rund 4 ms fallen auf Bilder, in denen vieles zugleich stirbt und Beute entsteht.
- **`solveArm`** braucht vereinzelt 1 bis 2 ms: keine lange Schleife im Code, vermutlich Neuübersetzung, wenn ein Zweig zum ersten Mal läuft.
- **Müll:** 51 KB echte Objekte je Bild, wie in Runde 1 unkritisch.
- **Hinter Fenstern** (Telefon): kein Zeichenaufruf, rund 20 bis 55 ms Rechnen je Sekunde; ein Wert von 145 beim ersten Öffnen in der Zuflucht.
- **Takt von Simulation und Bild:** nur gelesen, nicht gemessen und nicht geändert. Schwankt die Schrittweite um 1/60 s, können null oder zwei Schritte auf ein Bild fallen; die Bewegung wird dazwischen überblendet.

## Gleiches Bild
- `bildlast.mjs`, iPhone quer auf Mittel, 15 Szenen (Zuflucht, Wald, Gefecht, Boss in allen elf Gebieten, Film): alle Bildpunkt für Bildpunkt gleich. Hohe Stufe und PC nicht verglichen.
- Oberfläche im laufenden Gefecht, zehn Aufnahmen bei Dichte 3, je zwei alte und zwei neue Seiten: neun gleich. In der zehnten weichen 1038 Bildpunkte ab, ebenso viele und an derselben Stelle auch zwischen den beiden alten Seiten.
- 187 Figurennetze und 29 Lidhäute: Fingerabdruck gleich.

## Offen
- **Grafikaufrufe:** rund 1120 je Bild im Gefecht, davon etwa 100 für Lichtwerte, die jedes Programm einzeln bekommt. Ein gemeinsamer Puffer spart sie, greift aber in die Schattierer ein (P1).
- **Arbeit des Browsers** (Stil, Umbruch, Malen): in Chrome 2 bis 3 ms je Bild, unverändert. Safari rechnet hier anders, erst dort messen.
- Das allererste Bild einer Karte dauert weiter 20 bis 60 ms (Landkarte, Anzeige, Ton).
- Zu mehreren am echten Dienst nur der Ausgangswert (Mitte 6,2, p95 9,0 ms), kein Vergleich danach.

**Prüfungen:** `npx tsc --noEmit` sauber. Volle Testreihe: 596 Dateien, 13941 Tests bestanden, 8 übersprungen (vorhandene Bedingungen in den Tests, etwa fehlender Webserver oder Läufe nur auf Wunsch; an bestehenden Tests ist nichts geändert). Neu: `tests/render.sightcut.test.ts`.

## Am Gerät
Fassung 85 und dieser Stand nacheinander, dasselbe iPhone, gleiche Helligkeit, Stromsparmodus aus, dazwischen abkühlen lassen.
1. Seite mit `?messen` öffnen und einen Wald allein beginnen. Die ersten fünf Sekunden beobachten: längstes Bild notieren. Dasselbe in der Zuflucht.
2. Zu viert (oder allein mit vielen Gegnern) 15 Minuten kämpfen, „Bericht kopieren“. Vergleichen: Bilder je Sekunde, `Figuren`, `Oberfläche`, und ob „gebremst“ erscheint.
3. Fünf Minuten das Gepäck offen lassen: Das Gerät sollte abkühlen.
4. Bleiben die Zeiten klein und fällt der Takt trotzdem auf 30, bremst das System oder die Grafik, nicht die Rechenzeit.
