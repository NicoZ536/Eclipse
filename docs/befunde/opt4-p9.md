# Optimierung, Runde 4, P9: Bildtakt und Schärfe auf dem iPhone

Grundlage: `iphone-messung-1.md` (iPhone 15 Pro, Safari). Alles hier ist gerechnet oder aus diesen Rohdaten nachgespielt. **Auf einem echten iPhone ist nichts geprüft.**

## Kurzfassung
- **Takt:** Aus Weckrufen ohne Raster entsteht keine Rate mehr. Telefone kennen höchstens 120 Hz, auf einer 60-Hz-Anzeige fällt nie ein Weckruf aus.
- **Der falsche Takt kostete weniger Bilder als vermutet:** in der Nachstellung im Mittel 0 bis 9 %, je nach Streuung, im schlimmsten Lauf 15 %. Die 45 bis 57 Bilder der Messung erklärt er also nicht; die kommen von 17 bis 26 ms Grafikzeit.
- **Schärfe:** Sie kam in der Messung nicht zurück, weil die Wartezeit von 30 s nicht ablief: Während der Grafikproben stand die Uhr des Reglers. Der falsche Takt war daran nicht beteiligt, der Regler rechnet mit echten Bildabständen. Jetzt läuft die Uhr weiter, und belegte Luft hebt die Wartezeit auf.
- **45 bis 57 Bilder** werden gleichmäßiger, nicht mehr: Die Bewegung je Bild schwankt nicht mehr mit jedem Weckruf. 60 Bilder gibt es bei dieser Last nur mit weniger Grafikarbeit.

## 1. Takterkennung
**Ursache.** Der Pacer suchte in jeder halben Sekunde die Rate, zu der die Weckrufe am besten passen, und nahm sie ab einer Übereinstimmung von 0,35. Bei nur rund 23 Weckrufen ohne Raster erreicht der Zufall diesen Wert ständig für irgendeine von 14 Raten. „Schneller“ galt sofort.

**Behebung** (`src/render/pacing.ts`)
- Das Raster muss gemessen an der Zahl der Weckrufe deutlich sein (Rayleigh-Test, Zufall rund 1:3000 je Rate und Fenster).
- Weckrufe im Abstand der Rate müssen vorkommen, wenigstens jeder fünfte. Ist das Raster makellos, genügt einer; am Rechner auch zwei Abstände, die sich um genau einen Takt unterscheiden (240 Hz unter Last).
- Eine schnellere, noch nie gesehene Rate braucht zwei Fenster in Folge. Eine schon bekannte gilt sofort.
- Telefone: nur 30, 60, 80, 90 und 120 Hz. Gemeint sind iPhones, andere Telefone erkennt das Spiel nicht als solche.
- Im Zweifel bleibt der bisherige Takt. Solange dessen Raster nicht zu sehen ist, wird jeder Weckruf gezeichnet, auch mit „für diese Karte 60“.

**Nachweis.** Pacer allein, je 39 Zufallsfolgen zu 60 s, ganze Millisekunden, Startwerte unbekannt, 60 und 120 Hz:

| Weckrufe | erkannt vorher | gezeichnet vorher | erkannt jetzt | gezeichnet jetzt |
|---|---|---|---|---|
| alle 21,5 ms, bis 8 ms spät | 240/1, 240/4, 180/1, 180/3 … | 98,7 % (schlechtester Lauf 97,5) | bisheriger Takt | 100 % |
| alle 21,5 ms, bis 5 ms spät | 240/4, 240/1, 180/1 … | 100 % | bisheriger Takt | 100 % |
| alle 19 ms, bis 8 ms spät | 240/4, 240/1, 180/3 … | 91,4 % (schlechtester Lauf 85,3) | bisheriger Takt | 100 % |
| frei 17 bis 26 ms | 90, 48, 165/1, 50 … | 100 % | bisheriger Takt | 100 % |
| frei um 21 ms | 50, 48, 90 … | 100 % | bisheriger Takt | 100 % |

Start 120 Hz: In der ersten halben Sekunde nach dem Umschlag können noch ein bis zwei Weckrufe ausfallen, danach keiner. Der neue Testblock „Weckrufe ohne Raster“ in `tests/render.pace.test.ts` fällt mit dem alten Code in 9 von 13 Tests durch.

Rechner: 60, 120, 144, 165 und 240 Hz werden mit genauen und mit ganzen Millisekunden erkannt, 144 und 240 Hz auch unter 14 ms Last.

## 2. Schärfe
**Warum sie nicht zurückkam.** Die Zeilen des Berichts, dem alten Regler vorgespielt (vier Zufallsfolgen):
- Er senkt bei Sekunde 130, wie am Gerät, und steigt bei 146 bis 156 wieder (am Gerät 143). Dort wird es sofort wieder zu schwer (24 ms, 42 bis 47 Bilder), der Schritt scheitert.
- Danach wartet er 30 s seiner eigenen Zeit. Die stand während der Proben still: Bei Sekunde 240 waren erst 73 vergangen, nötig waren rund 94; am Ende des Berichts 77.
- „Knapp daneben“ war nicht der Grund. Der falsche Takt auch nicht: Der Regler bekommt die echten Abstände, und ausgelassene Weckrufe waren selten.

**Zweiter Mangel, in der Rechnung gefunden.** Nach gescheiterten Schritten verdoppelte sich die Wartezeit bis auf fünf Minuten. Wurde die Szene ohne Kampfende leichter, blieb das Bild so lange unscharf.

**Behebung** (`src/render/quality.ts`)
- Wartezeiten laufen auch, während nicht geurteilt wird (Fenster, Laden, Probe).
- Fünf gemessene Grafikzeiten belegen Luft, wenn auch der nächste Schritt in den Takt passt. Dann entfällt die Wartezeit. Die Messung enthält alles Warten davor, überschätzt die Arbeit also; der Schluss ist vorsichtig. Dafür wird bei gesenkter Schärfe einmal je Sekunde gemessen.
- Höchstens zwei statt fünf Minuten Wartezeit nach gescheiterten Schritten.
- Eine Senkung bleibt nur, wenn die Bilder danach wenigstens 4 % schneller kommen.

**Nachweis.** iPhone-Modell (geweckt wird, sobald die Grafikeinheit nachkommt), 10 Folgen je Zeile, Lastdauer 60 bis 300 s, Anteil der Bildpunkte an der Grafikzeit 35 und 60 %. Sekunden bis zur vollen Schärfe:

| Last danach | vorher Median | vorher längstens | jetzt Median | jetzt längstens |
|---|---|---|---|---|
| 20 → 9 ms | 43–188 | 196 | 2–8 | 9 |
| 20 → 12 ms | 43–188 | 196 | 7–65 | 112 |
| 22 → 9 ms | 7–194 | 196 | 7–9 | 9 |
| 24 → 11 ms | 5–193 | 197 | 5–13 | 16 |
| 20 ± 5 → 10 ms | 0–176 | 291 | 0–13 | 14 |

- Bei wechselnder schwerer Last über zehn Minuten: mittlere Schärfe 0,900 → 0,929 und 0,853 → 0,925, dafür 0,1 und 0,3 Bilder weniger und mehr Änderungen (38 → 45 und 18 → 39).
- Bei gleich bleibender Last von 18 bis 26 ms: gleiche Bildrate (±0,1), in zehn Minuten ein Versuch nach oben mehr (12 → 14 Änderungen).

**Verworfen:** Einzelne knappe Sekunden zu verzeihen brachte die Schärfe nicht schneller zurück, verlängerte aber die Erholung in 4 von 96 schweren Fällen.

## 3. 45 bis 57 Bilder bei 20 ms Grafikzeit
Mehr Bilder gibt der Takt nicht her: Jeder Weckruf wird gezeichnet, geweckt wird erst, wenn die Grafikeinheit nachkommt. Bilder zurückzuhalten hieße weniger Bilder, an einer 60-Hz-Anzeige am Ende 30. Beides ist nicht eingebaut.

Besser wird die Bewegung: Ohne Raster folgte die Schrittweite jedem verfrühten oder verspäteten Weckruf. Jetzt folgt sie dem Mittel, der Rest fließt über die nächsten Bilder nach, ein Hänger zählt sofort ganz. Die Welt weicht dabei höchstens 40 ms von der Uhr ab.

| Last, Anzeige | Schritt schwankt je Bild, vorher → jetzt | Abweichung von der Anzeige, vorher → jetzt |
|---|---|---|
| 18 ms, 60 Hz | 1,91 → 0,26 ms | 5,38 → 5,02 ms |
| 20 ms, 60 Hz | 0,35 → 0,37 ms | 6,83 → 6,82 ms |
| 22 ms, 60 Hz | 2,95 → 0,51 ms | 8,46 → 7,89 ms |
| 26 ms, 60 Hz | 1,97 → 0,39 ms | 8,62 → 8,28 ms |
| 22 ms, 120 Hz | 2,95 → 0,51 ms | 5,31 → 4,36 ms |

Bei genau 20 ms war es schon vorher gut, weil der alte Code dort zufällig passende 50 Hz annahm.

## 4. Die 1728 Fälle
`TAKT=1`: vorher und jetzt 0 langsame Fälle. Mit der einen eingebauten Zufallsfolge weichen einzelne Fälle ab: Bilder in Ruhe 12 höher, keiner tiefer; danach 22 höher, 6 tiefer; im Kampf 10 tiefer, keiner höher (Mittel 38,56 → 38,54, größte Abweichung 44 → 36 bei 120 Hz und voller Unruhe). Ob das Streuung ist, klärt derselbe Vergleich über acht Zufallsfolgen (576 Fälle mit Unruhe):

| Mittel | vorher | jetzt | Fälle schlechter | besser |
|---|---|---|---|---|
| Bilder in Ruhe | 59,403 | 59,402 | 0 | 0 |
| Bilder im Kampf | 38,642 | 38,642 | 0 | 0 |
| Bilder danach | 59,487 | 59,487 | 0 | 0 |
| Sekunden bis zur Erholung | 1,412 | 1,378 | 0 | 4 |
| Schärfe danach | 0,949 | 0,949 | 0 | 0 |

„Schlechter“ heißt: mehr als 1 Bild in Ruhe, 1,5 Bilder im Kampf oder danach, 3 s oder 0,03 Schärfe. Dieselbe Rechnung mit den Einstellungen eines Telefons, nur für die Takterkennung: ebenfalls kein Fall schlechter, 5 besser.

## Geprüft
- `npx tsc --noEmit` und `npm run build`: ohne Fehler.
- Volle Testreihe: 611 Dateien und 14.298 Tests bestanden, 1 Datei und 8 Tests übersprungen (nicht von diesem Paket). Kein bestehender Test und keine Größengrenze wurde geändert.
- Prüfbrowser ohne Grafikkarte, Karte Wald: Das Spiel startet und zeichnet. Die einzige Fehlermeldung ist der fehlende Spielserver. Über die Bildrate am iPhone sagt das nichts.

## Offen
- **Am Gerät zu klären:** ob das iPhone jetzt gleichmäßig läuft und die Schärfe zurückkommt. Im nächsten Messblatt sollte „Anzeige Hz“ nur noch 0, 30, 60, 80, 90 oder 120 zeigen.
- **60 Bilder bei dieser Last sind damit nicht erreicht.** Bei 24 ms Grafikzeit bleiben auch mit drei Viertel Schärfe 50 bis 55 Bilder. Nötig ist weniger Grafikarbeit je Bild.
- 120 Bilder: Die Messung zeigt keine Weckrufe mit 120 Hz und keine Reserve dafür. Der Weg dorthin ist unverändert.
- Der Anteil der Bildpunkte an der Grafikzeit ist aus der Messung nur geschätzt, weil die Probe zu wenig unterschied („halb so viele Bildpunkte“: 14,0 wie das volle Bild).
