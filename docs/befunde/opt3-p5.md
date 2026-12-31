# Dritte Runde, P5: Arbeitsspeicher, Anzeige im Kampf, Ankunft in der Zuflucht

Zweig `claude/leistung-p5`, Ausgangswert `08124137` (Fassung 87). Gemessen im Prüfbrowser (Chromium, vier Kerne, Softwaregrafik, gezeichnet wird dabei nicht). **Am iPhone und in Safari ist nichts davon gemessen.** Der Rechner war an diesem Tag unterschiedlich schnell: Zeiten sind darum nur zwischen Läufen verglichen, in denen sich alte und neue Fassung abwechselten.

## Kurzfassung
1. **Rohfelder in der Seite: am Feuer nach 22 Gebietswechseln 166 statt 294 MB, höchster Einzelwert 219 statt 335 MB.** In den Gebieten liegt der mittlere Wert bei 175 MB. Unter 200 MB bleibt das Spiel damit meist, aber nicht immer: 3 von 46 Messpunkten in zwei Runden lagen darüber (202, 210 und 219).
2. **Der Weg:** Netze, die gerade niemand liest, liegen gepackt im Speicher. Ein Zugriff bekommt dieselben Zahlen wie vorher.
3. **Anzeige im Kampf: keine wirksame Verbesserung gefunden, die das Aussehen nicht ändert.** Die 2 bis 3 ms aus P2 waren aber zu hoch gemessen. Mit Daumentasten sind es rund 1,4 ms je Bild.
4. **Ankunft in der Zuflucht:** längste Blockade im Mittel 77 statt 95 ms. Das Bild des Holzschilds bleibt ein Aufruf von rund 50 ms, steht jetzt aber allein.
5. **Bild gleich:** 15 von 15 Szenen am iPhone (mittel) und PC (hoch) bildpunktgleich.

## Vorher und nachher

**Speicher** (`node e2e/speicher.mjs --runden 2`, mittlere Stufe, alle elf Gebiete zweimal, nach erzwungener Müllabfuhr, MB, je ein Lauf)

| | vorher | nachher |
|---|---|---|
| Rohfelder am Feuer nach 22 Wechseln | 294 | 166 |
| Rohfelder in den Gebieten, höchster Wert | 335 | 219 |
| Rohfelder in den Gebieten, mittlerer Wert (Spanne) | 312 (266–335) | 175 (167–219) |
| Rohfelder am Feuer, Verlauf nach dem 1., 11. und 22. Wechsel | 259, 294, 294 | 156, 169, 166 |
| JavaScript-Heap, höchster Wert | 86 | 87 |
| Belegter Speicher der Seite, höchster Wert | 1133 | 983 |
| Belegter Speicher, Spitze | 1388 | 1267 |
| Grafikpuffer im Gebiet, höchster Wert | 50 | 49 |
| Zahl der Grafikpuffer am Feuer | 639 | 639 |

Der belegte Speicher ist der von Chromium samt Helfern und schwankt stark: Die Spitze lag in drei neuen Läufen, zwei davon auf Zwischenständen, bei 1267, 1355 und 1380 MB. Ein Gewinn bei der Spitze ist damit nicht belegt. Safari legt anders an.

**Wer die Felder hielt** (Abbild am Feuer nach einer Runde, 288 MB)

| Halter | MB vorher | Was daraus wurde |
|---|---|---|
| Figurennetze (nah, fern, voll) | 95 | gepackt, rund 40 |
| Klänge | 40 | unverändert, siehe „Geprüft und gelassen“ |
| Gebackene Bewegungen, bisher als „ohne Halter“ geführt | 37 | 4 bis 7 |
| Requisiten: Vorlagen und abgeleitete Fassungen | 37 | gepackt; das Gebiet, in dem man steht, bleibt ausgepackt |
| Stapel der Umgebung (dieselben Punkte noch einmal) | 16 | teilen sich die Felder mit den Vorlagen |
| Modelldateien, gepackt / ausgepackt | 15 / 12 | 14 / unter 2 |

**Ankunft und Laden**

| | vorher | nachher |
|---|---|---|
| Zuflucht, längste Blockade, ms (`ladespur.mjs`, je acht Läufe im Wechsel) | 95 (84–98) | 77 (69–92) |
| Aufgabe mit dem Bild des Holzschilds, ms (vier Läufe) | 77 (75–87) | 52 (51–77) |
| Zuflucht betreten, gesamt, ms (`takt.mjs`, je fünf Läufe im Wechsel) | 2826 (2627–3007) | 2713 (2614–2979) |
| Wald | 2370 (2307–2478) | 2382 (2173–2513) |
| Valtheris | 1460 (1433–1630) | 1521 (1447–1553) |
| Zitadelle | 1389 (1305–1481) | 1487 (1360–1793) |
| Nebelmeer | 1715 (1565–1761) | 1887 (1711–2185) |

**Der Preis:** Valtheris, Zitadelle und Nebelmeer brauchen im Mittel 60 bis 170 ms länger, ohne längere Blockaden (höchstens 92 statt 99 ms). Woher das kommt, ist nicht nachgewiesen; auf das Auspacken gewartet wird dort nicht. Bei der Rückkehr in die Zuflucht wartet der Aufbau rund 90 ms darauf. Sie dauert jetzt rund 610 ms, einen Vergleich mit vorher gibt es dafür nicht.

**Anzeige im Gefecht** (`gefecht.mjs --finger --anzeige --dichte 3`, vier Helden, 24 Gegner, Boss, ein Lauf)

| | ms je Bild |
|---|---|
| Stil (rund 40 Elemente) | 0,62 |
| Umbruch | 0,12 |
| Malen und Ebenen | 0,67 |

**Rechenzeit je Bild im selben Gefecht:** gleich. Zwei Vergleiche mit P4 allein: 7,09 zu 7,36 und 7,23 zu 6,76 ms.

Speicher- und Zeitwerte stammen vom Stand vor dem letzten Einmischen. Danach stichprobenweise wiederholt: drei Gebiete, höchster Wert 187 MB.

## Was geändert ist
- **Ruhende Netze** (`render/core/rest.ts`, Umsetzung in `render/rest/`): Liest rund fünf Sekunden lang niemand die Felder eines Netzes, packt ein Helfer sie verlustfrei, Figuren auf rund 35 %. Erst danach geht das Original.
  - Wer `array` liest, bekommt dieselben Zahlen; ist das Netz gerade nur gepackt da, wird es auf der Stelle ausgepackt (einige ms).
  - Wer es vorher weiß, lässt nebenher auspacken: Figuren und Requisiten des nächsten Gebiets, jedes Hochladen.
  - Ändert jemand ein Feld und meldet es (`needsUpdate`), wird neu gepackt. Setzt jemand eigene Felder ein, ist das Netz wieder ein gewöhnliches.
  - Während eine Karte entsteht, wird nur ausgepackt. Ohne Helfer bleibt alles wie bisher.
- **Bewegungen** (`figures/anim/pose.ts`, `clips.ts`): Von 44 Kanälen je Bewegung steht ein großer Teil still und liegt nur noch einmal da. Wer ein Gebiet verlässt, lässt die Bewegungen seiner Gegner los. Beim nächsten Besuch entstehen sie in Scheiben neu, wie beim ersten.
- **Stapel** (`core/uploads.ts`, `shareFields`): Vorlagen sind Ausschnitte aus den Feldern des Stapels.
- **Modelldateien** (`imported/loader.ts`, `props/imported.ts`): Vorsorglich geholte Dateien bleiben gepackt. Beim Wiederkommen wird keine Requisitendatei mehr ausgepackt, deren Netz schon steht.
- **Waffenumriss** (`figures/anim/bulk.ts`): Eine Funktion für am Boden liegende Waffen hielt je getragener Figur das ganze Netz fest. Sie hat jetzt eigene, kleine Felder. Der erste Versuch wirkte nur im unverkleinerten Bau, weil das Bauwerkzeug die Hilfsfunktion wieder einsetzte (35 MB Unterschied). Speicher darum immer am ausgelieferten Bau messen.
- **Ankunft** (`Renderer.ts`, `ui/hud/hud.ts`): Das Bild des Schilds geht in einem eigenen Schritt hinüber, der erste Aufbau der Anzeige verteilt sich auf die beiden Bilder hinter dem Ladebild.
- **Titelgröße:** 1495,1 kB bei erlaubten 1500. Die Umsetzung des Packens lädt erst nach dem Titel.
- `src/sim`, `src/contracts`, `server`, das Stylesheet und der Grafikstil sind unverändert.

## Verworfen
- **Regeln der Form `:is(.a,.b)` beim Bauen aufteilen:** Der Browser prüft sie gegen jedes Element (rund 180 Versuche je Element). Aufgeteilt kein messbarer Gewinn (0,83 zu 0,81 ms).
- **`box-sizing` nicht mehr für `::before` und `::after` setzen:** kein Gewinn (0,74 zu 0,74 ms).
- **Übergang der Lebensleisten, `will-change` der Zahlen und den Trefferrand weglassen:** kein Unterschied außerhalb der Streuung.
- **Eckplatten zu weniger Ebenen zusammenlegen:** nicht umgesetzt. Ganz ohne die Eckplatten sänke das Malen um rund 0,3 ms; zusammengelegt würde die Schrift womöglich anders geglättet.
- **Netze nach dem Hochladen ganz wegwerfen und nach einem Kontextverlust neu bauen:** Der Neubau aller Figuren und Requisiten fiele genau in den Augenblick, in dem iOS der Speicher fehlt.
- **Bild des Schilds als `ImageBitmap`:** wie in `opt-laden.md`, in Safari ungeprüft.

## Geprüft und gelassen
- **Klänge (rund 40 MB):** keine doppelten Puffer gefunden. Die Obergrenzen je Posten aus früheren Runden gelten.
- **Karten- und Bodenfelder verlassener Gebiete:** nichts Nennenswertes übrig (Kartenpakete zusammen 1,3 MB).
- **Auspacken auf der Stelle:** In zwei Runden über alle Gebiete dreimal, jeweils beim Aufbau einer Karte. In drei Minuten Expedition kein einziges Mal, in der Zuflucht zweimal, wenn der Held dicht an jemanden herantritt (673 und 798 KB).

## Offen
- **iPhone und Safari sind ungemessen.** Das Packen braucht `CompressionStream` (nach meiner Kenntnis ab Safari 16.4); fehlt es, bleibt der Speicher wie vorher.
- **Einzelne Spitzen über 200 MB** kurz nach der Ankunft: Dann liegen altes und neues Gebiet zugleich da. Wenige Sekunden später sind es rund 170.
- **Der Rest ist breit verteilt:** Figuren rund 45, Klänge 40, Requisiten 25, Modelldateien 14 MB. Weiter hinunter käme man vor allem mit weniger vorgebauten Gebieten, das kostete Ladezeit.
- **Bild des Schilds:** rund 40 der 50 ms sind das Entpacken im Browser, nicht teilbar.
- Der Abschnitt „Boss“ von `ruckler.mjs` scheitert wie schon vorher.

## Geprüft
- **Tests:** Typprüfung sauber. Volle Testreihe auf dem Endstand: 611 Dateien, 14.275 Tests bestanden, 8 ausgelassen (schon vorher so angelegt). `render.steps` lief dabei einzeln nach, weil die Datei im Gesamtlauf noch Konfliktmarken trug. Neu: `render.rest` (Ruhen, Aufwachen, Änderungen, Fehler des Helfers), `figures.raster` (Posen bitgleich).
  - **Angepasst:** `render.steps`, „räumt Halbfertiges weg“, hier wie im Hauptzweig: Der erste Aufbau packt jetzt Modelldateien in eigenen Schritten aus (2930 statt 2805), gezählt wird darum am zweiten. Alle Prüfungen darin sind geblieben.
- **Bild:** `bildlast.mjs gegen`. iPhone quer, mittel: Zuflucht, Wald, Lauf, Nebelmeer, Himmelskette, Unterstadt, Gefecht, Bosse in Wald, Heiligtum und Zitadelle, Film. PC, hoch: Zuflucht, Wald, Gefecht, Boss im Heiligtum. Alle bildpunktgleich. Nach dem letzten Einmischen acht iPhone-Szenen noch einmal gegen den Ausgangswert: sieben gleich. Beim Boss im Wald weichen 193 Punkte am Widerrist des Hohlen Hirschs ab, das ist die dort beauftragte Änderung seines Modells aus dem Hauptzweig (`c540d253`).
- **Oberfläche:** Zuflucht und Wald bei Dichte 3: 8 und 53 von 3 Millionen Bildpunkten anders, alle im pulsierenden Zeichen der Minikarte. Zwei alte Läufe unterscheiden sich dort ebenso (15 und 20).
- **Kontextverlust:** im Spiel, im Laden und neu auch mit gepackten Netzen samt Figuren (43 MB gepackt) bildpunktgleich.
- **Packen:** rund 64.000 Durchgänge mit Zufallsdaten gegen `zlib`, Byte für Byte gleich.
- **Editor:** Szene (248 Prüfungen) und Animation (20) in Ordnung. Material: dreimal 14 von 14; in einem Lauf davor schlug „Einfärbung wirkt am Helden“ fehl, vermutlich zu früh abgelesen.
- **Ruckler:** eine Minute Expedition, eine Aufgabe über 12 ms (21 ms, Sichtfenster), im Ausgangsstand ebenfalls eine (19 ms).

## Am Gerät
1. Spiel mit `?messen` öffnen, alle elf Gebiete nacheinander betreten und jeweils sofort heimkehren, dann noch einmal. Die Seite darf nie von selbst neu laden.
2. Wer einen Mac hat: Safari, Entwickler, iPhone, Zeitleisten, „Speicher“, denselben Weg gehen und mit Fassung 87 vergleichen.
3. Zehn Minuten kämpfen, in eine andere App wechseln, fünf Minuten warten, zurückkehren: Umgebung und Figuren müssen vollständig dastehen.
4. In der Zuflucht zügig an Bewohner herantreten: Es darf nicht ruckeln.
5. Die Ankunft in der Zuflucht mit Fassung 87 vergleichen: Sie darf nicht spürbar länger dauern.

## Werkzeuge
- `speicher.mjs`: nennt auch Halter über WeakMaps (vorher „ohne Halter“), `--halt woods` untersucht ein Gebiet statt des Feuers, `--eilig` zeigt, wer ruhende Netze unangekündigt brauchte.
- `gefecht.mjs`: `--finger` misst mit Daumentasten, `--anzeige` nennt Schreibvorgänge, Stilrechnungen und Ebenen. Die Browserarbeit zählt jetzt nur noch während des Kampfs: Zwischen den Messabschnitten liefen leere Bilder mit, dadurch waren frühere Werte zu hoch.
- `kontextverlust.mjs`: dritter Fall „ruhe“.

## Quellen
Three.js 0.188 in `node_modules` (`WebGLAttributes.js`, `BatchedMesh.js`), RFC 1951.
