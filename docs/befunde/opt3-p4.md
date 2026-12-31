# Optimierung, Runde 3, P4: Zeichenschleife und Grafikaufrufe

Zweig `claude/leistung-p4`, Ausgangsstand `08124137` (Fassung 87). Gemessen im Prüfbrowser (Chromium, vier Kerne, keine Grafikkarte). **Auf einem iPhone oder in Safari wurde nichts gemessen.**

## Kurzfassung
1. **Weniger als die Hälfte der Aufrufe:** Im Gefecht gibt das Spiel je Bild @G1@ statt 1060 Aufrufe an die Grafik, in der Zuflucht @H1@ statt 548, im Wald @W1@ statt 331. In Safari ist jeder davon eine eigene Nachricht an einen anderen Prozess.
2. **Die Rechenzeit in Chrome bleibt gleich:** Chromes Grafikprozess braucht im Gefecht 11 bis 18 % weniger (rund 0,04 bis 0,08 ms je Bild), der Hauptfaden dafür bis zu 0,09 ms mehr. Unterm Strich ist in Chrome nichts gewonnen und nichts verloren.
3. **Ob das iPhone davon kühler bleibt, ist offen.** Dort sollten Aufrufe teurer sein als hier, belegt ist es nicht. Darum gibt es den Schalter `?einzeln`: Er stellt den alten Weg wieder her, im selben Bau, zum direkten Vergleich am Gerät.
4. **Das Bild ist gleich:** @BILD@
5. **Sonst war wenig zu holen:** Szenenbaum, Sortieren und Schattendurchgang kosten zusammen rund 0,3 ms und sind schon knapp gehalten. Zwei weitere Ideen brachten nichts und sind wieder draußen.

## Wohin Aufrufe und Zeit vorher gingen
Aufrufe je Bild (`e2e/bildlast.mjs`, iPhone quer, Mittel, gezählt über 15 Bilder):

| | Zuflucht | Wald | Gefecht | Boss (Wald) |
|---|---|---|---|---|
| alle | 548 | 331 | 1060 | 908 |
| Festwerte (`uniform*`) | 202 | 38 | 506 | 410 |
| `bindTexture` + `activeTexture` | 98 | 122 | 157 | 148 |
| `bindVertexArray` | 54 | 24 | 79 | 66 |
| Zeichnen | 59 | 25 | 82 | 72 |
| `useProgram` | 26 | 19 | 37 | 39 |
| Schalter (`enable`, `disable`) und Ausschnitt | 32 | 27 | 59 | 35 |
| `bindFramebuffer` | 18 | 19 | 18 | 19 |

Unter den Festwerten war keiner überflüssig: Three.js merkt sich je Programm, was es zuletzt gesetzt hat. Es sind so viele, weil jedes Programm Licht, Kamera und Nebel selbst bekommt (im Gefecht rund 250, davon 125 für Lichter) und jede Figur eigene Matrizen, Farben und Zeiten mitbringt (rund 235).

Rechenzeit des Hauptfadens fürs Zeichnen, ms je Bild (Profil, samt allem darunter; die Zeilen überschneiden sich):

@PROFIL@

Der größte Posten ist überall das Setzen von Programm und Festwerten. Ein einzelner Brocken steckt nicht darin, es sind viele kleine Vergleiche.

## Vorher und nachher
**Aufrufe je Bild** (gezählt, nicht gestoppt; nach dem Umbau an der wirklichen Grenze zu WebGL):

@TABELLE@

**Rechenzeit fürs Zeichnen, ms je Bild** (`node e2e/bildlast.mjs zeit <alt> <neu>`: beide Fassungen im selben Browser im Wechsel, 24 Abschnitte zu 40 Bildern, drei Läufe; angegeben ist die Spanne der drei Mitten):

@ZEIT@

Eine Fassung gegen sich selbst weicht dabei um unter 1 % ab. Im Hauptfaden steckt nur das Zeichnen, im Grafikprozess das Entgegennehmen aller Aufrufe eines Bildes. Gezeichnet wird bei beidem nicht.

**Laden** (`takt.mjs`, Mittel, Mitte aus fünf Läufen, dahinter die Spanne):

| | vorher | nachher |
|---|---|---|
| Zuflucht gesamt | 2518 ms (2401–2684) | 2581 ms (2455–2924) |
| Zuflucht, längste Blockade | 84 ms (74–108) | 101 ms (87–106) |
| Wald gesamt | 2222 ms (1916–2260) | 2166 ms (1994–2242) |
| Wald, längste Blockade | 0 ms (0–50) | 53 ms (0–59) |

Der Umbau der Schattierer kostet rund 0,5 ms je Programm. Hinter dem Ladebild steht darum ein Schritt rund 10 bis 20 ms länger, die Gesamtzeit liegt in der Streuung. „0“ heißt: keine Aufgabe über 50 ms.

## Geändert
- **Ein Aufruf für alle Festwerte eines Netzes** (`src/render/core/uniformPack.ts`): Beim Verbinden eines Programms wandern alle Fließkommawerte in eine Liste `uPack[n]`. Was Three.js setzt, landet nur im Speicher, vor dem Zeichnen geht das Geänderte am Stück hinüber. Die Zahlen sind bitgleich, Three.js und unsere Shader bleiben, wie sie sind.
- **Zustände erst beim Zeichnen** (`src/render/core/stateTrim.ts`): Eine Textur behält ihren Platz über alle Programme, statt je Bild ein Dutzend Mal umzuziehen. Netz, Schalter und Ausschnitt gehen erst hinüber, wenn etwas gezeichnet oder gelöscht wird, und nur, wenn sie dann anders sind als zuletzt.
- **Schalter** `?einzeln` in der Adresse (`core/context.ts`): beides aus.
- **Werkzeuge:** `bildlast.mjs` nennt Festwerte nach Namen, schreibt mit `--ablauf` alle Aufrufe eines Bildes auf und stoppt mit `zeit` das Zeichnen zweier Fassungen. `gefecht.mjs --aufrufe` zählt jetzt an der wirklichen Grenze zu WebGL.
- `src/sim`, `src/contracts`, Stil, Tests und Grenzen sind unverändert. Neu: `tests/render.pack.test.ts`.

## Warum kein gemeinsamer Puffer (UBO)
Er nähme die rund 250 Aufrufe für Licht, Kamera und Nebel weg. Fast jedes Netz setzt aber daneben eigene Werte, also bliebe mindestens ein weiterer Aufruf je Netz, und in genau dem fahren die gemeinsamen Werte jetzt mit. Der Puffer müsste außerdem je Durchgang neu hinaufgeladen werden. Gebaut und gemessen habe ich ihn deshalb nicht.

## Verworfen
- **Gleiche Figurennetze hintereinander zeichnen:** sparte 2 bis 16 Netzwechsel, aber beim Boss im Wald wichen 163 Bildpunkte ab (höchstens 24 Stufen).
- **Matrizen nur bei Bewegung rechnen:** 0,027 statt 0,029 ms in der Zuflucht. Der Vergleich kostet so viel wie die Rechnung.
- **Festwerte an Three.js vorbei in die Liste schreiben:** kein Gewinn.
- **Texturplätze nach Zeit vergeben:** Im Gefecht gibt es mehr Texturen als die 32 Plätze, immer in derselben Folge. Nach Zeit verdrängt traf es stets die nächste (26 Wechsel je Bild), nach Häufigkeit sind es 7.

## Geprüft und gelassen
- **Figuren als Instanzen:** Im Gefecht teilen sich 23 Figuren neun Netze. Das sparte höchstens rund 40 von @G1@ Aufrufen, verlangte aber, alle Zustände einer Figur (Farbe, Treffer, Auflösen) im Shader je Eckpunkt nachzuschlagen. Nur geschätzt, nicht gebaut. Im Schattendurchgang geschieht es schon.
- **Szenenbaum:** 270 Knoten in der Zuflucht, 217 im Gefecht. Durchgehen und Prüfen kostet rund 0,1 ms.
- **Schattendurchgang:** 11 Aufrufe im Gefecht, nur Werfer, deren Schatten das Bild erreicht.
- **Nachbearbeitung:** zehn Aufrufe, 0,03 ms.

## Nachgelesen
- **WebKit** (`RemoteGraphicsContextGLProxyFunctionsGenerated.cpp`): Jeder Aufruf wird einzeln an den Grafikprozess verschickt. `WebGLProgram.cpp` kennt auch die Stellen innerhalb einer Liste (`uPack[17]`); fehlten sie in einer älteren Fassung, geht die Liste von Anfang an hinüber.
- **ANGLE auf Metal** (`ProgramExecutableMtl.mm`, `mtl_common.h`): Ändert sich ein Festwert, geht ohnehin der ganze Block des Programms in den Zeichenbefehl, bis 4 KB unmittelbar. Die größte Liste im Gefecht hat 1,6 KB, die Grenze steht im Code. Es gibt 32 Texturplätze.
- **Three.js** r188 (`WebGLRenderer.js`, `WebGLUniforms.js`, `WebGLState.js`).

Gelesen am 31.12.2026 auf dem Hauptzweig. Welchen Stand das iPhone trägt, ist nicht bekannt.

## Geprüft
@GEPRUEFT@

## Offen
- **Wirkung am iPhone:** Chrome zeigt nur, dass weniger ankommt. Ob Safari dadurch weniger Zeit oder Strom braucht, muss die Messung unten zeigen. Bringt sie nichts, lassen sich beide Teile mit einer Zeile in `solidContext` abschalten.
- Stand mit P5 zusammen: Einmischen geht ohne Konflikt (`146b09a8`), gemeinsam gemessen ist nichts.
- Von den übrigen Aufrufen im Gefecht sind rund 80 Zeichnen, 80 Festwerte und 77 Netzwechsel. Weniger wird es nur mit weniger Netzen.

## Am Gerät
Stromsparmodus aus, Helligkeit fest, dazwischen abkühlen lassen.
1. Seite mit `?messen` öffnen, zu viert oder mit vielen Gegnern zehn Minuten im Wald kämpfen, „Bericht kopieren“.
2. Dasselbe mit `?messen&einzeln`.
3. Vergleichen: „Zeichnen“ in „Teile“, „Grafik ms“, Bilder je Sekunde, und wann „gebremst“ erscheint. Der erste Lauf sollte in „Zeichnen“ kürzer sein.
4. Das Bild einmal in beiden Fassungen ansehen: Zuflucht, Gefecht, Boss. Fehlt oder flackert etwas nur ohne `einzeln`, bitte melden.
