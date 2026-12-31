# Optimierung, Runde 3, P6: JavaScriptCore, der Rechenkern von Safari

Zweig `claude/leistung-p6`, Ausgangsstand `e128b77c` (Fassung 87), P4 und P5 eingemischt. Gemessen in WebKitGTK 2.52.6 und Chromium auf demselben Prüfrechner (vier Kerne, keine Grafikkarte). **Auf einem iPhone ist nichts gemessen.** JavaScriptCore ist derselbe wie in Safari, Prozessor, Grafik und Prozessaufteilung sind es nicht.

## Kurzfassung
1. **Die Helfer für Karten und Requisiten liefen in WebKit nie.** Ein Fehler von WebKit ließ sie bei der ersten Karte ausfallen, danach baute die Seite alles selbst auf dem Hauptfaden. Behoben im Bau. In Safari auf dem iPhone ist das sehr wahrscheinlich genauso, geprüft ist es dort nicht.
2. **Die ersten zehn Sekunden im Wald sind beim Loslaufen 11 bis 13 % leichter** (9,4 auf 8,2 ms je Bild, zweiter Lauf 11,5 auf 10,2). Das Vorzeichnen der Landkarte kopierte in WebKit bei jedem Strich das ganze Blatt.
3. **In die Zuflucht geht es in WebKit rund 12 % schneller** (6,97 auf 6,15 s, je drei Läufe ohne Überschneidung), weil der Netzbau dort besser übersetzt wird. In den Wald ist kein Unterschied belegt.
4. **Im eingeschwungenen Bild ist nichts gewonnen.** P1 bis P5 sind dort in WebKit nicht messbar, meine Änderungen auch nicht. WebKit braucht je Bild das 1,1- bis 1,8-Fache von Chromium (ohne den Film), breit verteilt; nur die Anzeige fällt mit dem 2,3-Fachen auf.
5. **Für das iPhone heißt das:** Laden und Ankommen sollten merklich ruhiger werden. Dass es im langen Gefecht kühler bleibt, folgt aus diesen Zahlen nicht.

## Der Ausfall der Helfer
Karten und Requisiten entstehen in Helfern neben dem Hauptfaden. Sie laden je Gebiet ein Teil nach, und dieses Teil bindet die Startdatei des Helfers ein. WebKit führt die Startdatei dann **ein zweites Mal** aus; mit zwei Dateien von zusammen sechs Zeilen ist das nachgestellt. Das Teil meldet sich bei der falschen Kopie an, der Helfer bricht ab („Teil des Kartenbaus meldet sich nicht an“), und das Spiel weicht still auf den Hauptfaden aus. Darum fiel es nie auf.

Jetzt besteht die Startdatei nur noch aus dem Aufruf eines Kerns, und die Teile binden den Kern ein (`workerLayers` in `tools/bau.ts`, auch für den Editor; übernommen ist die Fassung aus `fehler-webkit.md`, die denselben Fehler über die Aufteilung des Bauwerkzeugs löst). Der Name der Startdatei ändert sich dabei, sonst nähme der Browser die alte aus dem Zwischenspeicher. `tests/laden.test.ts` wacht darüber.

| WebKit, zwei Läufe | vorher | nachher |
|---|---|---|
| Kartenhelfer | ausgefallen, jedes Mal | arbeitet |
| Requisitenhelfer | nie gestartet | arbeitet |
| Stillstand über 50 ms hinaus, Weg in die Zuflucht | 1205 und 1915 ms | 1131 und 1256 ms |
| Stillstand über 50 ms hinaus, Weg in den Wald | 577 und 616 ms | 381 und 402 ms |

Der Gewinn wächst, wenn man am Titel oder am Feuer verweilt: Dann liegt die Karte schon bereit.

## WebKit und Chromium im selben Bild
`e2e/hauptfaden.mjs`: gebautes Spiel, gleicher Startwert, gleiche Welt (Fingerabdruck in beiden Browsern gleich), Zeichenaufrufe stumm, 600 Bilder nach 600 zum Einschwingen. Mittel je Bild in ms, „alt“ ist Fassung 85, „neu“ der Stand mit P1 bis P5 und den Helfern.

| Szene | WebKit alt | WebKit neu | Chromium alt | Chromium neu | p99 WebKit alt / neu |
|---|---|---|---|---|---|
| Gefecht (4 Helden, 24 Gegner, Boss) | 9,23 | 9,50 | 7,61 | 6,73 | 18,1 / 18,9 |
| Boss | 4,34 | 4,46 | 2,52 | 2,57 | 11,9 / 14,2 |
| Zuflucht | 3,05 | 3,27 | 3,01 | 2,84 | 6,2 / 7,0 |
| Wald | 2,22 | 2,18 | 1,29 | 1,27 | 7,4 / 6,9 |
| Lauf | 3,23 | 3,27 | 1,58 | 1,82 | 8,3 / 7,1 |
| Film „Die Laterne“ | 0,81 | 1,11 | 1,33 | 1,41 | 3,7 / 3,5 |

Dazu kommen Stil und Anordnung, im Gefecht 2,0 ms in WebKit und 1,0 ms in Chromium. Malen und Zusammensetzen sind nicht enthalten.

**Streuung:** Derselbe Stand gegen sich selbst im Wald: 1,91 und 1,86 ms. Zwischen zwei Läufen schwankt der Rechner stärker (Gefecht 8,4 bis 10,6 ms), darum gelten nur Werte aus demselben Lauf. Je Szene ist es ein Lauf mit einem Paar: Unterschiede unter rund 10 % sagen nichts. Der Film lief in WebKit womöglich nicht an derselben Stelle wie in Chromium, seine Zeile ist nur innerhalb eines Browsers vergleichbar.

**Teile im Gefecht, ms (neu):**

| | WebKit | Chromium | Verhältnis |
|---|---|---|---|
| Zeichnen (Three.js samt Aufrufen) | 2,65 | 1,96 | 1,4 |
| Figuren | 2,15 | 1,95 | 1,1 |
| Anzeige | 1,92 | 0,83 | 2,3 |
| Spielkern | 1,02 | 0,81 | 1,3 |
| Übrige Szene | 0,77 | 0,53 | 1,5 |
| Effekte | 0,48 | 0,34 | 1,4 |

Die Anzeige ist der einzige Teil, der deutlich aus der Reihe fällt.

## Was die Runden P1 bis P5 in WebKit wert sind
- **P1** (Zeichenzustände, Schärferegler, Leinwand) betrifft die Grafik. Dieser Messstand sieht davon nichts.
- **P2** (Stoff): In Chromium ist das Gefecht 12 % schneller, in WebKit gleich schnell. Die Endlosschleife aus Übersetzen und Verwerfen gab es nur in V8.
- **P2 und P3** (Arbeit verteilen): Die ersten zehn Sekunden einer Karte werden in WebKit im Mittel etwas teurer, denn die Vorarbeit liegt jetzt dort. Das längste Bild schwankt zu stark für eine Aussage.
- **P4** (Aufrufe sammeln): Zeichnen 3,03 gegen 2,95 ms, also gleich. Alle Aufrufe außer dem Zeichnen selbst kosten in WebKitGTK rund 0,8 ms je Bild. Auf dem iPhone gehen sie an einen anderen Prozess, das bildet dieser Messstand nicht ab. P4 hat den Weg inzwischen ab Werk ausgeschaltet.
- **P5** (Speicher): nicht einzeln gemessen.

## Ist in JavaScriptCore etwas auffällig teurer?
Stichproben mit dem eingebauten Messer, Gefecht nach 2400 Bildern: 44 % in der schnellsten Stufe, 18 % in der mittleren, 14 % noch in der langsamen, 24 % in eingebauten Aufrufen (WebGL, Leinwand).

| Verdacht | Befund |
|---|---|
| Funktionen, die immer wieder neu übersetzt werden | im Kampf keine; nur beim Laden (Stufenbau zwölfmal, zusammen 220 ms im Hintergrund), behoben |
| Große Funktionen bleiben unübersetzt | nein, sie brauchen nur lange, bis sie an der Reihe sind; das macht den Anfang jeder Karte teuer |
| Map, Set, Auffächern, Closures | kein Posten über 0,5 % |
| `Math.hypot` | ein echter Aufruf statt einer Rechnung; im Netzbau 4 % der Ladezeit, dort ersetzt |
| `WeakMap` | verlängert jede Pause der Müllabfuhr (100.000 Einträge: 6,6 statt 1 ms); das Spiel hält nur rund 2600, also unkritisch |
| Müllabfuhr | rund 0,2 MB je Bild. Pausen im Gefecht 8 bis 13 ms alle 100 bis 200 Bilder, einmal 35 ms; steht das Spiel, sind es 1,5 bis 5 ms |

Die Pausen der Müllabfuhr sind auf diesem Rechner sichtbar lang. Warum sie im Gefecht länger dauern, habe ich nicht geklärt; ein einzelner Verursacher des Mülls war nicht zu finden.

## Geändert
- `tools/bau.ts`, `vite.config.ts`, `vite.editor.config.ts`: Helfer mit eigenem Kern.
- `src/render/geo/Geo.ts`: Die Umgebungsverdeckung rechnet in zwei kleinen Funktionen auf Zahlenfeldern, mit einer Tabelle für die Strahlen; gleiche Ecken werden ohne Textschlüssel erkannt.
- `src/render/geo/stages.ts`, `src/render/imported/{format,build,lids}.ts`: Punktwerte einmal ausgepackt, `hypot3` statt `Math.hypot`.
- `src/ui/hud/mapsheet.ts`: kein Abgreifen beim Vorzeichnen, wenn der Browser von Apple stammt. In Chromium bleibt es, dort hat es seinen Zweck. Das fertige Blatt ist in WebKit bytegleich.
- `src/sim`, `src/contracts` und alle Grenzen in Tests sind unverändert.

**Netzbau ohne Browser** (`tools/messen/netzbau.ts`, alle Requisiten in drei Gebieten, zwei Läufe):

| | vorher | nachher |
|---|---|---|
| JavaScriptCore, Bauen | 6824 und 6960 ms | 5851 und 6266 ms |
| JavaScriptCore, Stufen | 5212 und 5340 ms | 4972 und 5120 ms |
| V8, Bauen | 7706 und 7752 ms | 6199 ms (ein Lauf) |
| Fingerabdruck der Netze | je Browser | gleich |

## Laden
`e2e/ladezeit.mjs`, frische Seite, je drei Läufe, Mitte (Spanne) in ms. „Vorher“ enthält schon die reparierten Helfer, der Unterschied ist also allein der Netzbau.

| | WebKit vorher | WebKit nachher | Chromium vorher | Chromium nachher |
|---|---|---|---|---|
| Titel | 1206 (1117–1207) | 1142 (1106–1156) | 774 (740–844) | 729 (714–765) |
| Zuflucht | 6965 (6448–7120) | 6148 (5835–6160) | 4489 (4314–4834) | 3978 (3940–4228) |
| Wald | 3203 (3202–3828) | 3067 (2997–3130) | 2688 (2342–2804) | 2630 (2474–2704) |
| längster Stillstand Zuflucht | 683 (682–734) | 614 (564–633) | 130 (117–166) | 142 (135–144) |

Die langen Stillstände in WebKit sind **kein Rechnen des Spiels**: Dessen längster Block dauert beim Weg in die Zuflucht 59 ms. Die 670 ms steckten laut `perf` in der Software-Grafik dieses Rechners, die beiden am Titel (rund 420 und 580 ms) im Einlesen und Übersetzen des Programms.

## Funde für andere
- **P5, kleine Karte** (`ui/hud/minimap.ts`): Leinwandaufrufe kosten im Gefecht rund 12 % der Rechenzeit, der größte Einzelposten in WebKit. `badge` zeichnet je Gefährte ein SVG, das WebKit jedes Mal neu rastert. Als fertige Bildchen (je Größe und Viertelpunkt eines) sparte ein Versuch 0,14 ms je Bild, nur in der Gruppe, ein Lauf. Nicht übernommen. Auf dem iPhone rastert ein anderer Prozess, der Anteil kann dort ein anderer sein.
- **P5, Stil und Anordnung:** 2 ms je Bild im Gefecht, doppelt so viel wie in Chromium.
- **Q1:** Seitenfehler „Teil des Kartenbaus meldet sich nicht an“ in WebKit ist mit diesem Zweig behoben.

## Bild und Prüfungen
- **Chromium** (`bildlast.mjs auf/gegen`, iPhone quer, Mittel, gegen `e128b77c`): 10 von 10 Szenen bildpunktgleich (Zuflucht, Wald, Lauf, Gefecht, fünf Bosse, Film).
- **WebKit** (`webkit-szenen.mjs`): 6 von 6 gleich (Zuflucht, Wald, Lauf, Gefecht, Boss im Wald, Film). Im ersten Durchgang wich die Zuflucht ab, weil das Bild des Holzschilds noch nicht geladen war; das Werkzeug wartet jetzt darauf, wie `bildlast.mjs`.
- Nicht verglichen: Hochformat, Niedrig und Hoch, PC, die Bosse der späteren Gebiete.
- **Tests:** Typprüfung sauber. Volle Testreihe in acht Abschnitten: 14.270 bestanden, 8 ausgelassen, keiner fehlgeschlagen, darin `tests/laden.test.ts` mit einem neuen Fall. Ein erster Lauf am Stück war am Zeitlimit abgebrochen. Kein bestehender Test und keine Grenze geändert. `npm run build` läuft durch.
- Der Stand enthält P4 und P5 bis `cf4848c7`; was danach auf diesen Zweigen und auf `claude/kind-ptolemy-tos089` dazukam, ist nicht eingemischt.

## Was offen bleibt
- Ob die Helfer in Safari auf dem iPhone vorher wirklich ausfielen und jetzt laufen, zeigt nur das Gerät.
- Der Anfang jeder Karte bleibt in WebKit die schwächste Stelle: 5 bis 11 ms je Bild in den ersten zehn Sekunden gegen 2 bis 4 danach, im Gefecht rund 20 gegen 9. Übersetzung und Nachbau fallen zusammen. Der nächste Ansatz wäre, die Vorarbeit weiter in die Helfer zu verlegen.
- Malen, Zusammensetzen und Grafik sind in WebKitGTK nicht aussagekräftig.

## Am Gerät
1. Spiel öffnen, zehn Sekunden am Titel warten, in die Zuflucht, dort zehn Sekunden stehen, dann in den Wald und sofort loslaufen. Mit Fassung 87 vergleichen: Der Einstieg sollte kürzer, das Loslaufen ruhiger sein.
2. Mit einem Mac: Safari, Entwickler, iPhone, Konsole. Der Fehler „Teil des Kartenbaus meldet sich nicht an“ darf nicht mehr erscheinen.

## Werkzeuge
- `node e2e/hauptfaden.mjs <bau> [andererBau] --kern webkit|chromium --szene gefecht`: Zeit je Teil, mehrere Stände im Wechsel, `--stumm alles` für den Preis der Aufrufe, `--profil ordner` für Stichproben (Auswertung: `e2e/hauptfaden-profil.mjs`).
- `node e2e/ladezeit.mjs <bau> [andererBau]`: Laden, Stillstände, Zustand der Helfer.
- `npx vite build -c tools/messen/netzbau.config.ts`, dann `jsc` oder `node` mit `/tmp/netzbau/netzbau.js`. `jsc` kommt aus dem Paket `libjavascriptcoregtk-bin`.
- WebKit rundet die Uhr auf 1 ms. Die Messstände liefern die Seite abgeschottet aus (COOP und COEP), dann sind es 0,02 ms.
