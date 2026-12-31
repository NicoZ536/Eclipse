# Optimierung, Runde 4, P10: Messblatt

Zweig `claude/leistung-p10`, Ausgangsstand `fd28d23` (Fassung 89). Gemessen in Chromium und WebKitGTK 2.52, beide ohne Grafikkarte auf vier Kernen. **Auf einem iPhone ist hier nichts geprüft.**

## Kurzfassung
1. **Niemand hält die Probe mehr für einen Fehler.** Vorher steht da, was gleich geschieht und wie lange es dauert, währenddessen ein Hinweis mit Rest-Sekunden und „Abbrechen“, danach „Alles wieder da“.
2. **Die Probe misst jetzt fein genug.** Sie zeichnet jedes Bild ein-, zwei- und dreimal und liest die Kosten aus dem Anstieg. Bekannte Zusatzlasten von 0,5 bis 32 ms kommen in beiden Kernen auf höchstens 1 ms genau heraus.
3. **Der Bericht trennt sauber:** Sekunden der Probe zählen weder zu Hängern noch zu Minuten, jeder Hänger nennt Ort und Auslöser, die 30 längsten bleiben stehen, und die Bildabstände zeigen, wer Bilder auslässt.
4. **Der sparsame Weg zur Grafik ist entfernt**, samt dem Vergleich, der viermal den Grafikkontext wegnahm.

## Warum die alte Probe viermal 14,0 ms ergab
- WebKit frischt den Stand eines `fenceSync` höchstens einmal je eingereihter Aufgabe auf: `updateCache` kehrt vorher sofort zurück ([WebGLSync.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/canvas/WebGLSync.cpp)). Warten im Aufruf geht nicht, die erlaubte Wartezeit ist 0 ([WebGL2RenderingContext.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/canvas/WebGL2RenderingContext.cpp)).
- Fertig heißt unter Metal: Der ganze Befehlspuffer ist erledigt ([SyncMtl.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/SyncMtl.mm)).
- `performance.now()` geht ohne abgeschottete Seite in ganzen Millisekunden ([Performance.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/page/Performance.cpp)).
- Dazu fragte das Spiel nur alle 3 ms nach. Der Median solcher Stufen ist selbst eine Stufe. Das passt zu 7,0 und 14,0; am Gerät bewiesen ist es nicht.
- Zeitabfragen der Grafikeinheit (`EXT_disjoint_timer_query`) führt die [Übersicht der Web-Funktionen](https://web-platform-dx.github.io/web-features-explorer/features/ext-disjoint-timer-query) für Safari als fehlend. Im Quelltext hängen sie an einem Schalter, dessen Voreinstellung ich nicht nachlesen konnte.

## Die neue Messung (`src/render/trial.ts`)
- Reihen aus sechs Bildern mit 1, 2, 3, 3, 2, 1 Durchgängen. Umweg, Warten und Uhr kosten jedes Bild einmal und fallen aus dem Anstieg heraus.
- Gewartet wird, indem ein Bildpunkt der Leinwand zurückgelesen wird, vor und nach den Durchgängen.
- **Takt des Grafikchips:** Apple beschreibt, dass das System den Leistungszustand selbst ändert und das Messungen verschiebt; fest einstellen lässt er sich nur mit Xcode ([Optimizing GPU performance](https://developer.apple.com/documentation/xcode/optimizing-gpu-performance), [WWDC21, 10157](https://developer.apple.com/videos/play/wwdc2021/10157/)). Darum wechselt die Zahl der Durchgänge von Bild zu Bild: Der Chip sieht für alle dieselbe Last. Die Probe misst also bei höherer Last als das Spiel; im Spiel kann ein Bild wegen niedrigeren Takts länger dauern.
- Jeder Teil kommt auf dem Hin- und auf dem Rückweg dran (12 Abschnitte zu 3,2 s, zusammen 38,4 s).
- Mittel ohne das kleinste und größte Viertel, dazu eine Unsicherheit von rund 95 %. Geht ein Unterschied darin unter, steht „nicht messbar“. Mit gleich teuren Teilen nachgerechnet: falscher Alarm in 3,5 bis 5,3 % der Fälle.
- Braucht der Prozessor für einen Durchgang so lange wie die Grafik, steht das dabei. Weniger als vier Reihen ergeben „zu wenige Messungen“ statt einer Zahl.
- Spalten: `fest` = kostet jedes Bild einmal; `krumm` nahe 0 = der dritte Durchgang kostet so viel wie der zweite.

### Nachweis mit bekannter Last
`node e2e/probe-genau.mjs`, auch mit `KERN=webkit`. In der Waldszene, durch den echten Renderer samt Nachbearbeitung, kommt eine Fläche mit einstellbarer Rechenlast dazu. „Bekannt“ ist ohne die Probe gestoppt: gewöhnliche Bilder mit und ohne Fläche im Wechsel. Die Uhr der Probe geht künstlich in ganzen Millisekunden. ms je Durchgang:

| Last | Chromium bekannt | gefunden | WebKit bekannt | gefunden |
|---|---|---|---|---|
| 0 | 0,5 ± 7,2 | 1,3 | 0,8 ± 1,1 | 0,7 |
| 12 | 4,1 ± 0,4 | 4,4 | 1,8 ± 0,4 | 0,8 |
| 40 | 11,5 ± 0,5 | 10,5 | 4,7 ± 0,3 | 4,7 |
| 120 | 31,9 ± 0,8 | 31,5 | 13,3 ± 0,5 | 12,4 |

- Grundpreis dabei rund 14 ms (Chromium) und 5,5 ms (WebKit). Die Landschaft war beim Zeichnen ausgeblendet: Auf dem Prozessor kostet sie 100 ms je Durchgang. Mit voller Landschaft wich die Probe bis zu 5 ms ab, also 5 % des Durchgangs.
- Ein erster Maßstab (24 gegen 4 Flächen in einem Durchgang) lag in WebKit um 0,7 bis 1,6 ms unter der Probe. Er enthält den festen Preis der ersten Fläche nicht; der zweite Maßstab bestätigte den höheren Wert.
- Belegt ist damit das Verfahren, nicht das Verhalten eines kachelnden Grafikchips.

## Geändert
- **Ansage und Hinweis** (`src/app/messen.ts`, `TrialView`): Starten, Abbrechen, Rest-Sekunden, Schlussmeldung. Eine zweite Probe ist doppelt gesperrt, in der Oberfläche und in `graphicsTrial`. Geht die Seite in den Hintergrund, verliert sie den Grafikkontext oder wechselt der Ort, bricht die Probe von selbst ab und nennt den Grund.
- **Bericht:** Kopf mit Fassung (Nummer der Patchnotes), Tab oder Homebildschirm, Einstellung der Bildrate. Ort „Probe“; dazu zählt auch die halbe Sekunde danach, in der die Bildziele neu entstehen.
- **„ohne Bild“** wird aufgeteilt in Seite im Hintergrund, Kontextverlust, Laden und Stillstand (keine Weckrufe). Liefen die Weckrufe weiter, steht „Grund unbekannt“.
- **Hänger:** die letzten 60 und die 30 längsten, je mit Zeit, Dauer, Rechenzeit, Teilen, Ort und Auslöser (`src/render/causes.ts`). Gezählt werden neue Programme mit Namen, Texturen und Netze mit Anzahl und Größe, Bildziele, Kartenaufbau, Wechsel der Stufe, Laden, Kontextverlust. Ein Auslöser heißt: geschah in derselben Zeit. Bewiesen ist die Ursache damit nicht. Wurde nichts gezählt, steht „unbekannt“.
- **Fehler im alten Bericht behoben:** Rechenzeit und Teile eines Hängers stammten von zwei verschiedenen Bildern. Daher stand „121 ms, Rechnen 304“ ohne Teile neben „320 ms, Zeichnen 302“.
- **Bildabstände** (`src/render/beats.ts`): Anteile um 8, 17, 25, 33, 50 ms und mehr, einmal roh vom Weckruf, einmal von Bild zu Bild, nur im freien Spiel.
- **Messblatt** beginnt eingeklappt und verdeckt dann 0,59 % der Fläche bei 852 × 283. Eingeklappt schreibt es nichts auf die Seite. Während der Probe ruht auch die eigene Messung der Grafikzeit.
- **„Leistungsbericht kopieren“ in den Einstellungen** gibt es weiter ohne `?messen`; dafür führt der Renderer den schlichten Schreiber wie bisher. Mit Messblatt kopiert der Knopf den ausführlichen Bericht.
- **Der Bildtakt ruht während der Probe.** Sonst hätten ihre absichtlich schweren Bilder ein Telefon danach für die ganze Karte auf 60 festlegen können.
- **Abbrechen** greift schon beim Aufsetzen des Fingers: Bei sehr schweren Bildern würde aus dem Tipp sonst ein langer Druck ohne Klick.
- `src/contracts/app.ts`: nur Ergänzungen (`TrialDraw`, `PerfState`, `PerfLog`, je ein weiterer freiwilliger Parameter an `trial` und `probe`).

## Entfernt
`src/render/lean/` (`stateTrim.ts`, `uniformPack.ts`, `way.ts`), `src/app/wege.ts`, der Schalter `?sammeln`, `--sammeln` in `bildlast`, `umlauf` und `kontextverlust`, `tests/render.pack.test.ts` und die Tests des Wege-Vergleichs. Grund: Am iPhone war der Unterschied (−1,0 ms) kleiner als der Abstand der beiden A-Abschnitte (8 und 11 ms), dazu wich das Bild in WebKit an 482 Punkten ab, und der Vergleich nahm viermal das Bild weg. Sonst hing nichts davon ab.

## Bilder
Bei 852 × 283 vergrößert angesehen, in beiden Kernen: Ansage, Hinweis mit Rest-Sekunden, Schlussmeldung. Alles lesbar, kein Text abgeschnitten; während der Probe überdeckt der Hinweis die Auftragszeile oben. Chromium, Wald: `opt4-p10-hinweis.jpg`.

## Geprüft
- `tsc` und Bau sauber. **Volle Testreihe** vor dem Einmischen von P9: 610 Dateien, 14.277 Tests grün, 8 übersprungen (schon vorher so). Nach dem Einmischen die 82 Dateien, die Renderer, Bildtakt, Schärfe, Messblatt und Laden berühren: 1.790 Tests grün. Die volle Reihe lief danach nicht noch einmal (rund eine Stunde).
- **`e2e/messblatt.mjs --probe`** nach dem Einmischen in Chromium und WebKit bestanden: Ansage, Abbruch, gesperrter zweiter Start, Rest-Sekunden, Bericht, keine Hänger aus der Probe. Dauer der ganzen Probe 38,9 s und 39,0 s. Unmittelbar vor und nach jeder Probe stimmen Bildziele, Schärfe, Stufe, Schatten, Leuchthof, sichtbare Figuren und Taktgeber überein.
- Im Prüfbrowser ist das Spiel zu langsam für Ergebnisse je Teil: Dort steht zu Recht „zu wenige Messungen“. Zahlen liefert der eigene Nachweis oben.
- **Ohne `?messen`:** nichts vom Messblatt geladen, kein Aufruf umgeleitet, keine Zeitmarken (`tests/laden.test.ts`, `messblatt.mjs`). Größengrenzen unverändert.
- **Gleiches Bild:** sechs Szenen (Zuflucht, Wald, Lauf, Gefecht, Boss im Wald, Film) in Chromium gegen den Ausgangsstand, vor dem Einmischen von P9: Bildpunkt für Bildpunkt gleich. In WebKit nicht verglichen.
- **Kontextverlust** im Spiel und beim Laden: danach dasselbe Bild (`kontextverlust.mjs`).

## Offen
- **Alles am Gerät:** ob Safaris Zurücklesen eines Bildpunkts dort so verlässlich wartet wie hier, wie genau die Probe auf einem Apple-Chip ist, Wärme, Homebildschirm.
- Wie oft Safari weckt, war nur aus Fehlermeldungen Dritter zu lesen (etwa [WebKit 173434](https://bugs.webkit.org/show_bug.cgi?id=173434)). Das beantworten die Bildabstände im nächsten Bericht.
- Neue Programme werden beim Anlegen gezählt. Übersetzt der Treiber erst beim ersten Zeichnen, kann der Hänger ein Bild später kommen und als „unbekannt“ erscheinen.

## Am Gerät
Stromsparmodus aus, Helligkeit fest, nicht am Ladekabel.
1. Seite mit `?messen` öffnen, eine Mission im Wald beginnen, fünf Minuten spielen, darin ein Kampf.
2. An einen ruhigen Ort stellen, „Messen“ antippen, dann „Grafikprobe“ und „Starten“. Rund 40 Sekunden nichts tun.
3. Bei „Alles wieder da“ wieder „Messen“ antippen, „Bericht kopieren“, Text schicken.

Lesen: In „Bildabstände“ steht unter „Weckrufe roh“, ob Safari um 8 oder um 17 ms weckt. Weckt es um 8 und gezeichnet wird um 17, lässt das Spiel Bilder aus. In der Probe zählt die letzte Spalte.
