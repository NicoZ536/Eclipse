# Optimierung, Runde 3, P4: Zeichenschleife und Grafikaufrufe

> **Nachtrag (P10):** Der sparsame Weg ist wieder entfernt, samt `?sammeln`, `--sammeln` und Wege-Vergleich: Am iPhone war sein Unterschied kleiner als die Streuung, siehe `opt4-p10.md`. Der Bericht bleibt als Beleg stehen.

Zweig `claude/leistung-p4`, Ausgangsstand `08124137` (Fassung 87), dazu der Hauptzweig bis `bc300c1d`. Gemessen im Prüfbrowser (Chromium, vier Kerne, keine Grafikkarte). **Auf einem iPhone oder in Safari wurde nichts gemessen.**

## Kurzfassung
1. **Für Spieler ändert sich nichts.** Der neue Weg halbiert zwar die Aufrufe an die Grafik, bringt im Prüfbrowser aber keinen klaren Zeitgewinn. Er ist darum aus, wird auch nicht geladen und lässt sich mit `?sammeln` einschalten.
2. **Aufrufe:** im Gefecht 471 statt 1060 je Bild, in der Zuflucht 304 statt 554, im Wald 187 statt 331. In Safari geht jeder davon als eigene Nachricht an einen anderen Prozess.
3. **Rechenzeit in Chrome:** im Grafikprozess etwas weniger, im Hauptfaden etwas mehr, zusammen kein klarer Gewinn. Beim Laden dauert ein Schritt 10 bis 20 ms länger.
4. **Entscheiden kann das nur das iPhone.** Die Grafikprobe unter `?messen` misst jetzt beide Wege nacheinander an derselben Szene und schreibt sie nebeneinander in den Bericht.
5. **Sonst war wenig zu holen:** Szenenbaum, Sortieren und Schattendurchgang sind schon knapp. Vier weitere Ideen brachten nichts oder änderten das Bild und sind wieder draußen.

## Wohin Aufrufe und Zeit gehen
Aufrufe je Bild (`e2e/bildlast.mjs`, iPhone quer, Mittel, gezählt über 15 Bilder):

| | Zuflucht | Wald | Gefecht | Boss (Wald) |
|---|---|---|---|---|
| alle | 548 | 331 | 1060 | 908 |
| Festwerte (`uniform*`) | 202 | 38 | 506 | 410 |
| `bindTexture` + `activeTexture` | 98 | 122 | 157 | 148 |
| `bindVertexArray` | 54 | 24 | 79 | 66 |
| Zeichnen (ohne Mehrfachaufrufe) | 59 | 25 | 82 | 72 |
| `useProgram` | 26 | 19 | 37 | 39 |
| Schalter (`enable`, `disable`) und Ausschnitt | 32 | 27 | 59 | 35 |
| `bindFramebuffer` | 18 | 19 | 18 | 19 |

Unter den Festwerten war keiner überflüssig: Three.js merkt sich je Programm, was es zuletzt gesetzt hat. Es sind so viele, weil jedes Programm Licht, Kamera und Nebel selbst bekommt (im Gefecht rund 250, davon 125 für Lichter) und jede Figur eigene Matrizen, Farben und Zeiten mitbringt (rund 235).

Rechenzeit des Hauptfadens fürs Zeichnen, ms je Bild (Profil des Ausgangsstands, je ein Lauf, samt allem darunter; die Zeilen überschneiden sich):

| | Zuflucht | Wald | Gefecht | Boss (Wald) |
|---|---|---|---|---|
| Zeichnen gesamt | 0,617 | 0,314 | 0,927 | 0,923 |
| Programm und Festwerte setzen (`setProgram`) | 0,230 | 0,126 | 0,380 | 0,396 |
| Schattendurchgang | 0,119 | 0,043 | 0,098 | 0,122 |
| Szenenbaum durchgehen (`projectObject`) | 0,094 | 0,040 | 0,130 | 0,124 |
| Matrizen (`updateMatrixWorld`) | 0,040 | 0,012 | 0,033 | 0,036 |

Der größte Posten ist das Setzen von Programm und Festwerten. Ein einzelner Brocken steckt nicht darin, es sind viele kleine Vergleiche.

## Alter und sparsamer Weg
**Aufrufe je Bild** (Mittel; `node e2e/bildlast.mjs auf … --sammeln`):

| | alle, alter Weg | alle, sparsam | Festwerte, alter Weg | Festwerte, sparsam |
|---|---|---|---|---|
| Zuflucht | 554 | 304 | 202 | 69 |
| Wald | 331 | 187 | 38 | 38 |
| Lauf im Wald | 531 | 248 | 161 | 48 |
| Gefecht | 1060 | 471 | 506 | 98 |
| Boss Wald | 916 | 408 | 410 | 83 |
| Boss Valtheris | 888 | 413 | 399 | 83 |
| Boss Heiligtum | 863 | 383 | 393 | 79 |
| Boss Aschelande | 871 | 394 | 392 | 76 |
| Boss Zitadelle | 880 | 394 | 403 | 80 |
| Boss Frostkrone | 952 | 440 | 417 | 89 |
| Boss Lichtsand | 910 | 411 | 399 | 83 |
| Boss Kette | 895 | 420 | 419 | 94 |
| Boss Nebelmeer | 899 | 415 | 401 | 82 |
| Boss Unterstadt | 877 | 392 | 389 | 81 |
| Boss Morgenland | 873 | 426 | 344 | 87 |
| Film | 395 | 293 | 89 | 46 |

Zwei Läufe desselben Wegs weichen um bis zu 8 Aufrufe voneinander ab, darum stehen oben in der Aufteilung zum Teil andere Summen.

Auf Hoch sind es im Gefecht 492 statt 1207, in der Zuflucht 309 statt 611.

**Rechenzeit fürs Zeichnen, ms je Bild** (`node e2e/bildlast.mjs zeit <baum> <baum> --sammeln`: beide Wege im selben Browser im Wechsel, 24 Abschnitte zu 40 Bildern, drei Läufe; angegeben ist die Spanne der drei Mitten):

| | Hauptfaden, alter Weg | Hauptfaden, sparsam | Grafikprozess, alter Weg | Grafikprozess, sparsam |
|---|---|---|---|---|
| Zuflucht | 0,53–0,67 | 0,57–0,69 | 0,13–0,23 | 0,12–0,21 |
| Wald | 0,24–0,31 | 0,27–0,33 | 0,07–0,12 | 0,06–0,10 |
| Gefecht | 0,83–1,03 | 0,92–1,07 | 0,31–0,43 | 0,26–0,38 |
| Boss (Wald) | 0,74–0,99 | 0,79–1,01 | 0,29–0,45 | 0,22–0,37 |

Innerhalb eines Laufs war der Hauptfaden mit dem sparsamen Weg jedes Mal langsamer, um 0,02 bis 0,10 ms, der Grafikprozess gleich schnell oder bis 0,08 ms schneller. Beides zusammengezählt war nur der Boss in allen drei Läufen schneller, um 0,01 bis 0,06 ms.

Ein Weg gegen sich selbst weicht dabei um unter 1 % ab. Im Hauptfaden steckt nur das Zeichnen, im Grafikprozess das Entgegennehmen aller Aufrufe eines Bildes. Gezeichnet wird bei beidem nicht.

**Laden** (`takt.mjs`, Mittel, Mitte aus fünf Läufen, dahinter die Spanne):

| | alter Weg | sparsamer Weg |
|---|---|---|
| Zuflucht gesamt | 2518 ms (2401–2684) | 2581 ms (2455–2924) |
| Zuflucht, längste Blockade | 84 ms (74–108) | 101 ms (87–106) |
| Wald gesamt | 2222 ms (1916–2260) | 2166 ms (1994–2242) |
| Wald, längste Blockade | 0 ms (0–50) | 53 ms (0–59) |

Das Umschreiben kostet rund 0,5 ms je Programm. „0“ heißt: keine Aufgabe über 50 ms. Beides entfällt, solange der Weg aus ist.

## Geändert
- **Sammelliste** (`src/render/lean/uniformPack.ts`): Beim Verbinden eines Programms wandern alle Fließkommawerte in eine Liste `uPack[n]`. Was Three.js setzt, landet im Speicher, vor dem Zeichnen geht das Geänderte am Stück hinüber. Lässt sich ein umgeschriebenes Programm nicht verbinden, entsteht es aus dem ursprünglichen Text neu, und der Bericht der Grafikprobe nennt es.
- **Zustände erst beim Zeichnen** (`src/render/lean/stateTrim.ts`): Eine Textur behält ihren Platz über alle Programme. Netz, Schalter und Ausschnitt gehen erst hinüber, wenn etwas gezeichnet oder gelöscht wird, und nur, wenn sie dann anders sind.
- **Schalter** (`src/render/lean/way.ts`): ab Werk aus. `?sammeln` lädt beides nach (eigene Datei, 16 kB); der Titel wächst nur um die Abfrage der Adresse.
- **Grafikprobe** (`src/app/wege.ts`, `messen.ts`): nach den bisherigen Teilen beide Wege in der Folge A B B A, je vier Sekunden Einschwingen und sechs Sekunden Messen. Vor jedem Abschnitt gibt das Spiel den Grafikkontext ab und holt ihn zurück, wie bei Speichernot auf iOS. So entstehen alle Programme neu, die Szene bleibt dieselbe, und kein Neuladen ist nötig. Der Bericht enthält weder Namen noch Konto.
- **Werkzeuge:** `bildlast.mjs` nennt Festwerte nach Namen, schreibt mit `--ablauf` alle Aufrufe eines Bildes auf und stoppt mit `zeit` das Zeichnen. `gefecht.mjs --aufrufe` zählt an der wirklichen Grenze zu WebGL. `--sammeln` gibt es bei `bildlast`, `umlauf` und `kontextverlust`.
- `src/sim`, `src/contracts`, Stil und bestehende Grenzen sind unverändert.

## Warum kein gemeinsamer Puffer (UBO)
Er nähme die rund 250 Aufrufe für Licht, Kamera und Nebel weg. Fast jedes Netz setzt aber daneben eigene Werte, also bliebe mindestens ein weiterer Aufruf je Netz, und in genau dem fahren bei der Sammelliste auch die gemeinsamen Werte mit. Gebaut und gemessen habe ich ihn deshalb nicht.

## Verworfen
- **Gleiche Figurennetze hintereinander zeichnen:** sparte 2 bis 16 Netzwechsel, aber beim Boss im Wald wichen 163 Bildpunkte ab (höchstens 24 Stufen).
- **Matrizen nur bei Bewegung rechnen:** 0,027 statt 0,029 ms in der Zuflucht. Der Vergleich kostet so viel wie die Rechnung.
- **Festwerte an Three.js vorbei in die Liste schreiben:** kein Gewinn.
- **Texturplätze nach Zeit vergeben:** Im Gefecht gibt es mehr Texturen als die 32 Plätze, immer in derselben Folge. Nach Zeit verdrängt gab es 26 Wechsel je Bild, nach Häufigkeit 7.

## Geprüft und gelassen
- **Figuren als Instanzen:** Im Gefecht teilen sich 23 Figuren neun Netze. Das sparte höchstens rund 40 Aufrufe, verlangte aber, alle Zustände einer Figur (Farbe, Treffer, Auflösen) im Shader nachzuschlagen. Nur geschätzt, nicht gebaut. Im Schattendurchgang geschieht es schon.
- **Szenenbaum:** 270 Knoten in der Zuflucht, 217 im Gefecht, siehe Tabelle oben.
- **Schattendurchgang:** 11 Aufrufe im Gefecht, nur Werfer, deren Schatten das Bild erreicht.

## Nachgelesen
- **WebKit** (`RemoteGraphicsContextGLProxyFunctionsGenerated.cpp`): Jeder Aufruf wird einzeln an den Grafikprozess verschickt. `WebGLProgram.cpp` kennt auch Stellen innerhalb einer Liste (`uPack[17]`); fehlten sie in einer älteren Fassung, geht die Liste von Anfang an hinüber.
- **ANGLE auf Metal** (`ProgramExecutableMtl.mm`, `mtl_common.h`): Ändert sich ein Festwert, geht ohnehin der ganze Block des Programms in den Zeichenbefehl, bis 4 KB unmittelbar. Die größte Liste im Gefecht hat 1,6 KB, die Grenze steht im Code. Es gibt 32 Texturplätze.
- **Three.js** r188 (`WebGLRenderer.js`, `WebGLUniforms.js`, `WebGLState.js`).

Gelesen am 31.12.2026 auf dem Hauptzweig. Welchen Stand das iPhone trägt, ist nicht bekannt.

## Gleiches Bild
- **Chromium, sparsamer Weg gegen den Hauptzweig:** 26 von 26 Szenen Bildpunkt für Bildpunkt gleich. Mittel, iPhone quer: Zuflucht, Wald, Lauf, Gefecht, Bosse in allen elf Gebieten, Film. Hoch, iPhone quer: Zuflucht, Wald, Gefecht, zwei Bosse, Film. Hoch, 1920 × 1080: Zuflucht, Wald, Gefecht, Boss.
- **WebKit, sparsamer Weg: nicht gleich.** Gemeldet vom Lead, von mir nicht nachgestellt (WebKitGTK 2.52, Zwischenstand dieses Zweigs): Im Wald weichen 482 von 302.460 Bildpunkten ab, höchstens 84 Stufen, einzelne Punkte an Rändern von Bodenflächen. Der alte Weg gegen sich selbst war dort gleich. Im Gefecht brauchten beide 138 ms je Bild; WebGL läuft dort im selben Prozess, über Safaris Nachrichten sagt das nichts.
- **Chromium, ab Werk gegen den Hauptzweig:** dieselben 26 von 26 Szenen gleich.

## Geprüft
- `tsc` sauber. Volle Testreihe: 607 Dateien, 14.241 Tests grün, 8 übersprungen (schon vorher so, keiner davon von hier). Danach kamen nur dieser Bericht und zwei Prüfwerkzeuge aus dem Hauptzweig dazu.
- Kontextverlust im Spiel und beim Laden: mit beiden Wegen danach bildgleich.
- Sparsamer Weg in allen elf Gebieten mit allen Gegnern, Bossen und Angriffen: dabei nichts mitten im Spiel übersetzt, kein neuer Zeichenzustand. Vor dem Durchgang meldet das Werkzeug einen Zustand (`MeshBasicMaterial`, `normal`); im Wald gegengeprüft, der alte Weg meldet denselben.
- Grafikprobe im gebauten Spiel (`messblatt.mjs --probe`): beide Wege gemessen, kein Programm zurückgefallen.
- Der Titel enthält nichts aus `src/render/lean`, die Größengrenzen sind unverändert.

## Offen
- **Wirkung am iPhone.** Spart der sparsame Weg dort messbar Zeit, kann er zum Standard werden; vorher wäre die Abweichung in WebKit zu klären. Spart er nichts, gehört `src/render/lean` gelöscht.
- Ein Einmischen von P5 (`146b09a8`) ging ohne Konflikt, gemeinsam gemessen ist nichts.
- Weniger Aufrufe als jetzt mit `?sammeln` gibt es nur mit weniger Netzen: Von 471 im Gefecht sind rund 80 Zeichnen, 80 Festwerte und 77 Netzwechsel.

## Am Gerät
Stromsparmodus aus, Helligkeit fest, nicht am Ladekabel.
1. Seite mit `?messen` öffnen, eine Mission im Wald beginnen und an einer Stelle ohne Gegner stehen bleiben.
2. „Grafikprobe“ antippen und rund anderthalb Minuten nichts tun. Zwischendurch wird das Bild viermal kurz schwarz, das gehört dazu. Bleibt es schwarz, die Seite neu laden.
3. Steht „Probe fertig“ da, „Bericht kopieren“ antippen und den Text schicken.

So liest man den Abschnitt „Zwei Wege zur Grafik“: Entscheidend ist die Zeile „B gegen A“. Negative Zahlen bei „Grafik ms“ und „Zeichnen ms“ heißen, der sparsame Weg ist schneller. Schwanken die beiden Abschnitte desselben Wegs untereinander stärker als dieser Unterschied, sagt die Messung nichts. Steht hinter „Programme mit ursprünglichem Text“ etwas anderes als „keine“, bitte mitschicken.
