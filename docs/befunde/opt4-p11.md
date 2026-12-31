# Optimierung, Runde 4, P11: Grafikzeit und Aussetzer beim ersten Zeichnen

Grundlage: `iphone-messung-1.md` (iPhone 15 Pro, Safari). **Auf einem echten iPhone ist nichts geprüft.** Alle Zahlen sind gezählt oder aus den Quelltexten von ANGLE und WebKit gerechnet, keine ist eine gemessene Grafikzeit am Gerät. Was nur dort zu klären ist, steht in Abschnitt 7.

## 1. Kurzfassung
- **Speicherverkehr je Bild: 77,8 → 51,5 MB geschrieben (−34 %)**, in jeder Szene. Die geglättete Tiefe samt Stencil verlässt den Grafikchip nicht mehr. Die Kontur liest die Entfernung jetzt aus dem Alphakanal des Farbbilds.
- **Die Fragment-Arbeit ist unverändert** (Wald 1424 → 1428 Befehle je Bildpunkt). Gespart ist Bandbreite, keine Rechnung. Ob das unter 16 ms führt, zeigt erst das Gerät; eine Zahl in Millisekunden wäre geraten.
- **Aussetzer: Ursache mit hoher Wahrscheinlichkeit gefunden.** Nach einem verlorenen Grafikkontext wurde nichts neu vorgewärmt, 22 Zeichenzustände entstanden mitten im Kampf. Jetzt 0. Dazu kommt eine Obergrenze in ANGLE: Ab 96 Zuständen wirft es die 32 am längsten unbenutzten weg.
- **Kontextverlust:** Wiederhergestellt wird über mehrere Bilder hinter einer Blende. Danach steht Bildpunkt für Bildpunkt dasselbe Bild da.
- **Bild:** 28 Szenen vorher und nachher verglichen. Linien, Gold und Flächen haben denselben Stil, einzelne Kantenpunkte liegen anders. Zwei echte Fehler fielen dabei auf und sind behoben (Abschnitt 5).

## 2. Der Bildaufbau
iPhone 15 Pro quer, Stufe Mittel, Wald, 1917 × 884, zweifache Kantenglättung. Reihenfolge wie im Bild, MB = in den Speicher geschrieben. Die Zahlen liefert `e2e/bildlast.mjs` (Dreiecke und Aufrufe: Mittel über 15 Bilder).

| # | Durchgang | Ziel | Aufrufe | Dreiecke | geladen | MB vorher | MB nachher |
|---|---|---|---|---|---|---|---|
| 1 | Schatten | 1024², Tiefe 24 → **16 Bit** | 4 | 21 000 | nein | 4,00 | 2,00 |
| 2 | Szene, 2 Proben | RGBA16F, Tiefe 24 + Stencil 8 | 16 | 72 000 | nein | 42,02 | 25,86 |
| 3 | Auflösen | RGBA16F, vorher auch Tiefe | – | – | nein | 21,01 | 12,93 |
| 4–8 | Leuchthof hinab | 1/2 bis 1/32, R11G11B10F | 5 | 5 | nein | 2,15 | 2,15 |
| 9–12 | Leuchthof hinauf | 1/16 bis 1/2 | 4 | 4 | nein | 2,14 | 2,14 |
| 13 | Schlussbild mit Kontur | Leinwand RGBA8 | 1 | 1 | nein | 6,46 | 6,46 |
| | **Summe** | | | | **0** | **77,78** | **51,54** |

Beim Auflösen liest der Chip die Proben wieder ein: rechnerisch rund 40,7 → 25,9 MB, Tiefenformat wie in ANGLE unter Metal angenommen. Auf dem Mac/PC (Stufe Hoch, größeres Bild) sinkt das Schreiben von 157,7 auf 100,3 MB, in WebKit bei `quer` von 62,3 auf 41,2 MB.

**Bewertung für kachelnde Chips**
| Frage | Befund |
|---|---|
| Unnötiges Laden | Keines. Jeder Durchgang löscht zuerst, auch die Leinwand. |
| Unnötiges Speichern | Tiefe und Stencil der Szene: **behoben**. Die geglättete Farbe muss gespeichert werden: ANGLE löst in WebGL über einen eigenen Durchgang auf, das Auflösen in der Kachel (`EXT_multisampled_render_to_texture`) bietet WebKit nicht an. |
| Tiefe nur für die Kontur | Ja, sie war der einzige Leser. **Ersetzt** durch die Entfernung im Alpha. |
| Leuchthof | 9 Durchgänge, zusammen 4,3 MB und je Bildpunkt wenige Befehle. Kaum etwas zu holen. |
| Schatten je Bild | 4 Aufrufe, nötig für laufende Figuren. Tiefe halbiert. |
| Überzeichnen | Deckendes rechnet dank Reihenfolge und Hidden Surface Removal 0,99-mal je Bildpunkt. Durchscheinendes: Wald 0,49, Boss 0,93, Gefecht 1,55. |
| Lange Shader | Boden und Welt rund 1100 bis 1270 Befehle, Figuren 1200. Wald 1424 Befehle je Bildpunkt, Boss 7162, Gefecht 8553, dort vor allem durch die Bodenzonen. Der Zähler rechnet alle Zweige mit, tatsächlich läuft einer. |
| `discard` | Nur bei offenen Sichtfenstern, zerfallenden Figuren und Pflanzenmasken. Schon früher eingegrenzt. |
| `mediump` | Wirkungslos: ANGLE gibt unter Metal kein `half` aus. |
| Punktlichter | Die Rechnung steigt für ferne Lichter früh aus. |

## 3. Was Teil A ändert
**Entfernung im Alpha** (`src/render/core/viewDepth.ts`)
- Alpha des Szenenbilds trug nur eine Kennung. Jetzt steht dort `1/gl_FragCoord.w`, die Entfernung in Metern. 16 Bit Gleitkomma sind bei 30 m auf 1,6 cm genau, die Kontur reagiert ab etwa 18 cm.
- Alpha wird genau dann geschrieben, wenn auch Tiefe geschrieben wird. Das entscheidet eine Hülle um den Grafikkontext, weil Three.js keine eigene Maske für Alpha kennt.
- Vor dem Auflösen werden Tiefe **und** Stencil verworfen. Einzeln übergeht ANGLE den Befehl.
- Stoffe, die mischen und zugleich Tiefe schreiben (Geister, Fotos am Holzschild), brauchen Alpha als Deckung. Ein letzter Zug trägt bei ihnen nur die Entfernung nach: ein Aufruf und ein Zustand mehr je Geist, bei ganzen Geistern nur für den Rand.

**Kontur** (`src/render/post.ts`): Geglättete Kantenpunkte liegen jetzt in der Mitte zwischen zwei Flächen. Dieser Punkt trägt die Linie selbst, dafür entfällt sie auf seiner fernen Seite. So bleibt sie zwei Punkte breit.

**Schattenkarte** mit 16 statt 24 Bit Tiefe. In den Bildern ist kein Unterschied zu sehen.

## 4. Teil B: Aussetzer
**Wie Safari zeichnet.** Zu jeder Verbindung aus Programm, Netzaufbau, Mischart und Zielformat baut ANGLE einen Zeichenzustand, und zwar beim ersten Zeichnen. Der Vorrat ist begrenzt: `kMaxPipelines = 128`, `kGCLimit = 32`. Bei 96 Einträgen wird auf 64 geräumt. Das gilt in allen geprüften Zweigen, von Safari 17 bis heute.

**Ursache 1, Kontextverlust.** Der Wege-Vergleich der Messung gab am iPhone viermal den Kontext ab. Danach übersetzte das Spiel nur, was gerade gezeichnet wurde. Nachgestellt entstanden 22 Zustände mitten im Kampf, meist samt Programm. Dazu passt der Bericht vom Gerät: 26 bis 40 Programme statt rund 67. Dass genau dies die 119 und 537 ms waren, ist damit gut belegt, aber nicht am Gerät bewiesen.

**Ursache 2, voller Vorrat.** Nach Zuflucht und Mission lagen 93 bis 95 Zustände im Vorrat. Ein Film brachte ihn über 96, danach fehlten bis zu 32.

**Ursache 3, Lücken im Vorwärmen.** Stapel zeichneten beim Vorwärmen im Schattendurchgang nichts, weil ihr eigener Haken übergangen wurde. Nach dem Anfangsfilm fehlten drei Zustände.

**Behebung** (`warm.ts`, `core/warm.ts`, `core/ship.ts`, `Renderer.ts`)
- Vorgewärmt wird mit Probefiguren in der echten Szene, samt Schattenhaken der Stapel.
- Nach einem Kontextverlust entstehen zuerst Texturen, Nachbearbeitung und alles Sichtbare, verteilt auf mehrere Bilder. Die Leinwand liegt dabei dunkel und blendet in 0,35 s auf. Der Rest folgt nebenher. Im Einzelspiel ruht das Spiel so lange.
- Hat sich die Zahl der Programme geändert, etwa nach einem Film, frischt sich der Vorrat in ruhigen Bildern auf: nie im Kampf, höchstens alle 5 s, und nicht während einer Grafikprobe.

**Werkzeug** `e2e/zustaende.mjs`: hält jeden Zustand fest, der nach dem Ladebild erstmals gezeichnet wird, und bildet den Vorrat von ANGLE nach. Danach zeigen alle Gegner des Gebiets, der Boss und alle vier Klassen jeden Angriff (68 bis 83 je Lauf).

| Weg | neu nach dem Ladebild, vorher | nachher |
|---|---|---|
| Wald nach Kontextverlust | 22 | 0 (70 hinter der Blende und nebenher, 127 Bilder im Prüfrechner) |
| Anfangsfilm → erste Mission im Wald | 3 | 0 |
| Film `k_woods`, zurück in den Kampf | 1 im Kampf | 0 (6 in ruhigen Bildern aufgefrischt) |
| Wald, Unterstadt, Nebelmeer | 0 | 0 |
| `valtheris`, `sanctum`, `ashlands`, `citadel`, `lightsands`, `skychain`, `morningland` | nicht gemessen | 0 |
| Zwei Aufträge am Stück (Wald, Valtheris) mit Beute, Segen, allen Fenstern und drei Filmen | nicht gemessen | 0 |
| Frostkrone, vorher jedes Fenster einmal | 0 | 0 |

Vorrat jetzt: Titel 20, Zuflucht 91, Mission 94 bis 95 von 96. Eine Mission allein braucht 72 bis 73. Es ist also knapp: **Ein oder zwei neue Stoffe lösen das Räumen aus.** Das Auffrischen fängt es ab, `zustaende.mjs` zeigt es an.

Ausnahme `lightsands` (Wüste am Leuchtturm): Dort kommen beim Laden 17 statt 3 oder 4 Zustände hinzu, der Vorrat wird einmal geräumt und 8 Zustände entstehen erneut. Alles davon liegt noch hinter dem Ladebild, es kostet also Ladezeit, keinen Aussetzer.

**Kontextverlust als Bild** (`e2e/kontextverlust.mjs` am fertigen Bau): im Spiel, mitten im Laden und in Ruhe mit Figuren jeweils 0 abweichende Werte. Das Skript hielt den Bildtakt an und stößt die verteilte Arbeit jetzt selbst an; verglichen wird wie zuvor Punkt für Punkt.

**Ladezeit** (WebKit, je 3 Läufe im Wechsel, Mitte und Spanne in Sekunden): Titel 2,0 (1,8–2,9) → 2,2 (1,6–2,7), Zuflucht 12,8 (11,6–16,4) → 12,9 (12,0–14,5), Wald 6,6 (6,4–10,8) → 7,0 (6,5–8,1). Die Unterschiede liegen innerhalb der Streuung.

## 5. Bildabnahme
Beide Stände mit gleicher Uhr und gleichem Zufall, iPhone quer, Mittel: alle elf Gebiete, je mit Boss, dazu Zuflucht am Morgen und unter der schwarzen Sonne, erste Mission bei Nacht, Lauf durch den Wald, Gefecht, Film. Zusätzlich WebKit (Wald, Boss, Zuflucht, Film) und Stufe Hoch am Rechner (Wald, Boss). Die Fenster mit der größten Abweichung wurden je Szene berechnet und eine Auswahl davon aus allen Bereichen drei- bis fünffach vergrößert nebeneinander angesehen.

- Ruhige Szenen: 0,45 bis 1,7 % der Punkte weichen um mehr als 40 von 255 ab, nur an Konturen. Die mittlere Helligkeit ändert sich um höchstens 0,25 von 255.
- Bosse und Gefecht: 0,8 bis 2,4 %, größtenteils andere Haltung einzelner Figuren und Funken.
- Film: 3,6 %, die meisten Konturen je Fläche.
- WebKit: gleiches Ergebnis, keine Schattiererfehler. Das Holzschild und die Kater wurden aus der Nähe geprüft, alle sechs Fotos lassen sich abnehmen und zurückhängen (Fingertipps). Am kleinen Schild ist der Goldrand einen Bildpunkt kräftiger.

**Zwei eigene Fehler, in der Abnahme gefunden und behoben**
1. Geistern fehlte die dunkle Außenlinie. Ihr Rand mischt, seine Entfernung ging verloren. `e2e/bildlast.mjs` meldet solche Stoffe jetzt als Fehler, dazu ein Test.
2. Streifend gesehener Boden verlor im Film Goldflächen, weil die Kontur gleichmäßige Schrägen für geglättete Kanten hielt.

## 6. Verworfen
| Idee | Grund |
|---|---|
| Kantenglättung weglassen | Sichtbare Zacken; beim Umschalten doppelte Zustände |
| Szene in R11G11B10F (4 statt 8 Byte) | Alpha fehlt dann, ein zweites Ziel wöge es auf |
| Leuchthof zusammenlegen | Spart höchstens wenige MB, verändert das Leuchten |
| Bodenzonen auf viele Shader aufteilen | Je Bildpunkt läuft ohnehin nur ein Zweig; rund 45 Zustände mehr sprengen den Vorrat |
| Tiefenvorlauf | Deckendes ist schon bei 0,99; doppelte Eckpunktarbeit |
| `mediump` | Wirkungslos, siehe oben |
| Stencil abschaffen | Trägt die Kontur im Sichtfenster und kostet seit dem Verwerfen keinen Speicherverkehr |
| Schatten nur jedes zweite Bild | Zieht Laufenden sichtbar nach |

## 7. Offen, nur am iPhone zu klären
1. Wie viele Millisekunden die 26 MB weniger ausmachen, und ob das Ziel unter 16 ms erreicht ist. Bleibt es darüber, liegt der Rest in den Shadern von Boden, Welt und Bodenzonen.
2. Ob Metal das Verwerfen wirklich als „nicht speichern“ ausführt. Der Quelltext sagt ja; sicher zeigt es nur ein Mitschnitt mit den Werkzeugen von Xcode.
3. Ob die Aussetzer von 119 und 537 ms verschwunden sind.
4. Wie lange die Wiederherstellung dunkel bleibt.
5. Ob `1/gl_FragCoord.w` und die 16-Bit-Schattenkarte dort ebenso saubere Kanten geben.

Nicht geprüft: Hochformat im Bildvergleich. In den Aufträgen kamen 12 Beutestücke und 5 Segen vor, nicht jede Art davon.

## 8. Prüfstand
- **Volle Testreihe** auf dem Stand vor dem letzten Einmischen: 613 Dateien, 14 307 Tests grün, 8 übersprungen, **1 rot**: `figures.durchblick.f`, `npc_lost_soul`, 202 cm² offene Stelle in Bewegung (Grenze 150).
  - Das liegt am Modell, nicht an P11: Mit 16 Startwerten des Zufalls gemessen, liegt der Ausgangsstand `fd28d23` 11-mal über der Grenze, der Stand mit P11 8-mal. Das zusätzliche Netz der Geister verschiebt nur, welche Bewegung der Test trifft.
  - Das Modell ist inzwischen im gemeinsamen Zweig behoben (`d65c9ea`), Grenze und Test blieben unverändert.
- **Nach dem Einmischen** von `332acc9` (P8 und P11 zusammen): Typprüfung sauber, Bau erfolgreich, 60 Testdateien zu Laden, Grafik, Vorrat und App mit 721 Tests grün. Die volle Reihe lief auf diesem Stand nicht noch einmal.
- Ebenfalls danach: Kontextverlust im Spiel 0 abweichende Werte; `zustaende.mjs --verlust` und `--weg anfang` 0; dazu die sieben Gebiete und die Aufträge aus Abschnitt 4. Die Bildvergleiche stammen von davor.
- **Endstand**, mit `e27fd22` eingemischt: Typprüfung sauber, Bau erfolgreich, alle Testdateien zu Figuren, Grafik, Laden, Vorrat und App mit 4305 Tests grün, `npc_lost_soul` eingeschlossen. Kontextverlust im Spiel erneut 0 abweichende Werte, `zustaende.mjs --verlust` erneut 0 neue Zustände. Auch hier lief die volle Reihe nicht noch einmal.
- `umlauf.mjs --shader --laeufe 2 --sek 420` nennt jetzt Beute und Segen je Auftrag. Zustände, die ein Film hinter seiner schwarzen Fläche baut, zählen dort nicht mehr als sichtbar, die eigene Gegenprobe ebenso wenig.

## 9. Quellen
**Apple**
- [Tailor your apps for Apple GPUs and tile-based deferred rendering](https://developer.apple.com/documentation/metal/tailor-your-apps-for-apple-gpus-and-tile-based-deferred-rendering): Laden und Speichern vermeiden, Tiefe nicht speichern.
- [Optimize Metal Performance for Apple silicon Macs, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10632/) und [Optimize Metal apps and games with GPU counters, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10603/)
- [Harness Apple GPUs with Metal, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10602/): Hidden Surface Removal, Reihenfolge deckend, `discard`, durchscheinend.
- [Porting your Metal code to Apple silicon](https://developer.apple.com/documentation/apple-silicon/porting-your-metal-code-to-apple-silicon)
- [Target and optimize GPU binaries with Metal 3, WWDC22](https://developer.apple.com/videos/play/wwdc2022/10102/): Zustände, die erst beim Zeichnen entstehen, erzeugen Ruckler.

**ANGLE in WebKit** (Unterordner von `Source/ThirdParty/ANGLE/src/libANGLE`)
- [mtl_pipeline_cache.h](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/mtl_pipeline_cache.h) und [mtl_pipeline_cache.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/mtl_pipeline_cache.mm): Schlüssel und Grenze des Vorrats
- [SizedMRUCache.h](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/SizedMRUCache.h): Räumen auf 64
- [FrameBufferMtl.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/FrameBufferMtl.mm) und [Framebuffer.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/Framebuffer.cpp): Verwerfen, Auflösen, Laden und Speichern
- [mtl_format_table_autogen.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/mtl_format_table_autogen.mm): Tiefenformate auf Apple-Chips

`webkit.org`, `bugs.webkit.org` und `developer.mozilla.org` waren von hier nicht erreichbar.
