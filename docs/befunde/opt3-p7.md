# Optimierung, Runde 3, P7: Kampfanzeige, Kartenanfang, Müllabfuhr in WebKit

Zweig `claude/leistung-p7`, verglichen mit dem gemeinsamen Zweig `877d7a97` (Fassung 88 mit P1 bis P6). Gemessen in WebKitGTK 2.52.6 und Chromium auf demselben Prüfrechner (vier Kerne, keine Grafikkarte). **Auf einem iPhone ist nichts gemessen.**

## Kurzfassung
1. **Kampfanzeige in WebKit rund ein Drittel billiger:** im Gefecht 2,21 → 1,49 ms je Bild, Stil und Anordnung 2,16 → 1,77 ms. Zusammen fehlen damit gut 1,1 ms je Bild.
2. **Das längste Bild nach dem Laden ist deutlich kürzer:** Zuflucht 73 → 46 ms, Wald 78 → 51 ms, beim Loslaufen 96 → 60 ms.
3. **Bilder über 8 ms in den ersten zehn Sekunden:** im Wald 113 → 52, beim Loslaufen 272 → 161. In der Zuflucht ist der Unterschied klein (127 → 110). **Das p99 sinkt nicht belegbar.**
4. **Müllabfuhr: Ursache gefunden, nichts zu holen.** Die Pausen kommen nicht von der Müllmenge, sondern von der Buchhaltung über den übersetzten Programmcode.
5. **Bild:** In WebKit gleich bis auf die Streuung. In Chromium weichen einzelne Kantenpunkte der kleinen Karte um höchstens 7 von 255 ab. Die Karte darf außerdem ein Bild lang um weniger als einen halben Leinwandpunkt nachhängen.

## Zahlen

**Eingeschwungen**, `e2e/hauptfaden.mjs`, jede Fassung zweimal im Wechsel, beide Werte, ms je Bild:

| WebKit | Anzeige vorher | nachher | Stil vorher | nachher | Hauptfaden (CPU) vorher | nachher |
|---|---|---|---|---|---|---|
| Gefecht | 2,14 / 2,28 | 1,54 / 1,44 | 2,13 / 2,19 | 1,80 / 1,73 | 14,4 / 14,9 | 13,3 / 12,7 |
| Boss | 0,95 / 0,94 | 0,72 / 0,67 | 0,85 / 0,93 | 0,82 / 0,75 | 5,9 / 6,1 | 5,5 / 5,2 |
| Lauf | 0,58 / 0,62 | 0,53 / 0,47 | 0,42 / 0,45 | 0,42 / 0,40 | 3,5 / 3,8 | 3,6 / 3,4 |
| Zuflucht, Wald | kein Unterschied | | | | | |

| Chromium | Anzeige vorher | nachher | Stil vorher | nachher |
|---|---|---|---|---|
| Gefecht | 0,88 / 0,89 | 0,71 / 0,67 | 0,97 / 1,05 | 0,94 / 0,95 |
| Boss | 0,34 / 0,41 | 0,33 / 0,37 | 0,49 / 0,56 | 0,51 / 0,49 |
| Lauf | 0,24 / 0,24 | 0,21 / 0,21 | 0,17 / 0,17 | 0,17 / 0,16 |

Das Verhältnis WebKit zu Chromium in der Anzeige fällt im Gefecht von 2,5 auf 2,2. Bei Dichte 3 überschneiden sich die Werte (vorher 1,33 / 1,75, nachher 1,45 / 1,17): Dort ist nur die Richtung zu sehen, kein belegter Gewinn. Die gesamte Bildzeit schwankt von Seite zu Seite um rund 10 %, darum steht sie hier nicht als Gewinn.

**Die ersten zehn Sekunden**, `--anfang 10 --echt`: unveränderte Ankunft, Bildtakt des Browsers, gezählt ab dem Aufgehen des Ladebilds. WebKit, je vier Läufe im Wechsel, Mitte (Spanne), ms. „Vorher“ ist hier der Ausgangsstand dieses Zweigs, noch ohne die letzten Nachträge von P5.

| | Zuflucht vorher | nachher | Wald vorher | nachher | Lauf vorher | nachher |
|---|---|---|---|---|---|---|
| längstes Bild | 72,6 (66,9–73,4) | 45,8 (40,1–49,8) | 77,9 (74,1–79,5) | 51,3 (42,3–52,0) | 96,3 (81,0–103,1) | 60,2 (53,1–69,8) |
| p99 | 17,9 (16,4–18,3) | 17,8 (15,0–18,3) | 15,6 (14,6–17,0) | 13,0 (11,5–16,8) | 21,1 (18,5–22,1) | 19,8 (17,2–21,7) |
| p95 | 11,9 (11,3–12,2) | 11,4 (11,0–11,6) | 10,7 (10,1–11,7) | 8,8 (7,6–9,5) | 14,8 (13,3–16,4) | 11,5 (10,8–12,1) |
| Mittel | 7,1 (6,8–7,4) | 6,8 (6,7–7,0) | 6,1 (5,4–6,5) | 5,2 (4,2–5,5) | 8,9 (8,3–9,9) | 7,5 (7,4–7,7) |
| Bilder über 8 ms | 127 (124–142) | 110 (99–121) | 113 (85–152) | 52 (24–81) | 272 (239–331) | 161 (141–161) |
| geladen nach | 5884 (5607–6164) | 5976 (5754–5979) | 6327 (5939–6358) | 6634 (5831–6756) | 6418 (6228–7036) | 6658 (6152–7034) |

Die Ladezeit liegt in der Mitte 0,1 bis 0,3 s höher, die Spannen überschneiden sich ganz. Ein Teil davon ist zu erwarten: Rund 40 bis 50 ms Arbeit sind vom ersten sichtbaren Bild hinter das Ladebild gewandert.

**Dasselbe in Chromium**, Basis gegen Endstand, je vier Läufe. Der Browser zeichnet dort ungebremst mehrere hundert Bilder je Sekunde, darum sind nur das längste Bild und die Zahl langer Bilder brauchbar:

| | Zuflucht vorher | nachher | Wald vorher | nachher |
|---|---|---|---|---|
| längstes Bild | 44,9 (40,2–69,5) | 29,5 (27,1–64,7) | 39,0 (33,5–48,9) | 19,0 (12,6–19,3) |
| Bilder über 8 ms | 42 (22–54) | 21 (16–24) | 17 (15–40) | 9 (6–16) |
| geladen nach | 4084 (3733–4711) | 3979 (3820–4655) | 3889 (3787–4622) | 3776 (3649–3852) |

In der Zuflucht überschneiden sich die Spannen, im Wald nicht beim längsten Bild.

## Wohin die Zeit ging
- **Erzwungene Zwischenrechnungen** gibt es kaum noch: 0,09 je Bild (`--zugriffe`). Die 10 bis 17 Neuberechnungen je Bild aus P5 treten im Gefecht dieses Messstands nicht auf.
- **Stil:** rund 40 Schreibzugriffe je Bild, fast alle an Schadenszahlen und Lebensleisten. Mit den Symbolen von WebKit war zu sehen, dass jedes bewegte Element für Regeln mitzahlte, die ihm nichts bringen: zwei Pseudoelemente je Element, eine Schriftangabe mit `!important`, Kurzschreibweisen mit Variablen.
- **`--say-x`, `--say-y`, `--say-w` an der Wurzel:** Jede Änderung ließ den Stil der ganzen Oberfläche neu rechnen, **12 ms** in WebKit und 3 ms in Chromium. Selten, aber genau dann, wenn eine Bossleiste erscheint.
- **Kleine Karte:** Die Abzeichen als SVG machten nur rund 1 % des Hauptfadens aus, weniger als vermutet. Teuer war, dass die Leinwand in jedem Bild neu entstand.
- **Kartenanfang:** Im Wald steckten die meisten langen Bilder der ersten fünf Sekunden im Bau der Bodenstücke für die Beute (7 bis 12 ms je Stück). Das erste Bild war das längste, weil die Welt bis zu sieben Schritte auf einmal nachholte und Welt und Anzeige dort zum ersten Mal liefen.

## Geändert
**A) Anzeige**
- `ui/hud/minimap.ts`: Klassenzeichen als Pfade statt SVG. Der runde Ausschnitt gilt nur noch für Zeichen am Rand. Verschiebungen unter 0,45 Leinwandpunkten dürfen ein Bild warten, alles Größere und jeder neue Punkt kommt sofort.
- `ui/styles/hud.css`, `base.css`: Schrift und Tuscherand der Zahlen stehen am Elternteil, Balkenfarben in der Langform, keine Pseudoelemente für Zahlen, Tafeln und Balken. `tests/ui.styles.test.ts` wacht darüber.
- `numbers.ts`, `plates.ts`: Die feste Ausrichtung steht als `translate` im Stil, der veränderliche Teil ist kürzer (Schreiben halb so teuer).
- `hud.ts`: `--say-*` nur noch an den Teilen, die sie lesen. `pointers.ts`: Randmarken blenden nicht mehr im selben Bild ein und aus.

**B) Kartenanfang**
- `render/fx/gear.worker.ts` mit `gear.ts`, `lootPieces.ts`, `geo/packed.ts`: Ein Helfer baut die Bodenstücke samt Detailstufen. Ohne Helfer, nach einem Fehler oder mit ausgetauschten Modellen baut die Seite wie bisher. `tools/bau.ts` lässt diesem Helfer die Bausteine der Ausrüstung.
- `App.frame`: Nach dem Ladebild beginnt die Welt mit einem gewöhnlichen Schritt. Allein startet sie damit bis zu 0,1 s später.
- `LocalSession.rehearse`: Hinter dem Ladebild rechnet eine Wegwerfwelt vier Schritte. Die echte Welt bleibt unberührt (`tests/app.test.ts`).
- `hud.ts`: ein Bild der Anzeige mit Zeitschritt 0 hinter dem Ladebild, ohne Titel, Hinweise und Funde.
- `imported/format.ts`, `lids.ts`, `build.ts`: Lesen der Modelldateien und Lidhaut in kleineren Schritten, ohne Zwischenobjekte.

`src/sim`, `src/contracts` und alle Grenzen in Tests sind unverändert.

## C) Müllabfuhr
- In V8 entstehen im Kampf 59 KB echte Objekte je Bild, breit verteilt. Der größte stetige Posten hat rund 4 KB.
- In WebKit durchsucht eine kleine Runde nur etwa 1 MB, hält aber meist 8 bis 15 ms an, vereinzelt bis 46. Nach den Stichproben steckt der größte Teil in `CodeBlock::finalizeUnconditionally`: JavaScriptCore geht dabei den übersetzten Code aller lebenden Funktionen durch. Das hängt an der Größe des laufenden Programms. Es erklärt auch, warum die Pausen im Gefecht länger sind als im Stehen: Dort sind mehr Funktionen in Gebrauch.
- Weniger Müll macht die Pausen seltener, nicht kürzer. Wer in WebKit wie viel anlegt, ließ sich nicht trennen: Zwei gleiche Messabschnitte ergaben 739 und 367 KB je Bild. Darum habe ich hier nichts umgebaut.

## Verworfen
- **Gegnerpunkte der Karte gesammelt zeichnen:** 1,67 statt 1,68 ms, dafür andere Kantenpunkte.
- **Klassenzeichen als fertige Bildchen:** müssten auf Viertelpunkte runden; Pfade sind in WebKit punktgenau.
- **`overflow:clip` oder `position:absolute` für `#ui`:** Nach dem Profil hätte es 10 % des Stils sparen können, in echten Bildern war kein Gewinn zu messen.
- **Andere `contain`- und `will-change`-Angaben, `.engrave` oder Schildbalken ausblenden:** alles in der Streuung.
- **Gefallene (`anim/lie.ts`) müllfrei machen:** siehe C, lohnt nicht.

## Gleiches Bild
- **3D-Szenen**, `bildlast.mjs`, Chromium, iPhone quer, Mittel: Zuflucht, Wald, Lauf, Gefecht, zwei Bosse, Nebelmeer, Film: 8 von 8 bildpunktgleich. In WebKit habe ich die 3D-Szenen nicht verglichen; am Zeichnen ist nichts geändert.
- **Netze:** Bodenstücke in WebKit und Chromium Feld für Feld gleich, alle Modelldateien und jede Lidhaut bytegleich mit der alten Rechnung, 187 Figuren mit gleichem Fingerabdruck.
- **Anzeige**, `anzeige-gleich.mjs`, derselbe Kampf, neue Fassung ohne das Warten der Karte. WebKit im Telefonformat: Gefecht, Boss und Zuflucht gleich, sonst einzelne Kartenpunkte um höchstens 6 Stufen, weil die alte Karte Schritte unter einem Viertelpunkt ausließ. Chromium: Karte höchstens 7 Stufen. Was darüber hinaus abweicht (Tasten mit Abklingzeit, Zahlen), tut es auch zwischen zwei alten Seiten.
- **Das Warten der Karte** ist ein echter Unterschied: Ein Zeichen kann ein Bild lang (17 ms) weniger als einen halben Leinwandpunkt zurückliegen, auf dem iPhone rund ein Fünftel eines Bildschirmpunkts. Ich halte das für unsichtbar. Wer es nicht will, setzt `SMALL` in `minimap.ts` auf 0,25; damit entfällt mehr als die Hälfte des Gewinns der Anzeige.
- **WebKitGTK:** Liest man die Leinwand der Karte zurück, liegt das Land manchmal versetzt, auch in der alten Fassung. Auf den Bildschirmaufnahmen ist nichts davon zu sehen.
- `e2e/anzeige.mjs` (iPhone und PC, normale und große Schrift): in Ordnung. „pc-gross“ meldet gelegentlich eine zu kurz gezeigte Nachricht, auch in der Basis.

## Geprüft
`npx tsc --noEmit` sauber. Volle Testreihe auf dem Endstand: 611 Dateien, 14.280 Tests bestanden, 8 ausgelassen (schon vorher so angelegt), keiner fehlgeschlagen. Kein bestehender Test abgeschwächt. Neu: `tests/render.gear.test.ts` (Helfer liefert dieselben Netze, Ersatz bei Ausfall), zwei Fälle zur Ankunft in `tests/app.test.ts`, einer in `tests/ui.styles.test.ts`.

## Offen
- **Nur das iPhone kann zeigen**, was davon ankommt. Aufrufe an die Leinwand gehen dort an einen anderen Prozess, das bildet dieser Messstand nicht ab.
- **p99 der Zuflucht:** Übrig sind Bauschritte der Figuren, vor allem das Formen der Ausrüstung aus dem Bauplan (`withoutBody`, 4 bis 11 ms am Stück). Teilen hieße, die Baupläne aller Figuren umzuschreiben.
- **Bild 0** braucht noch 40 bis 60 ms, davon rund 15 für die Anzeige: Beim Aufgehen des Ladebilds wird ihr Stil einmal fällig.
- **Stil im Gefecht** bleibt in WebKit fast doppelt so teuer wie in Chromium. Weiter geht es nur mit weniger bewegten Elementen.

## Am Gerät
1. Fassung 88 und diesen Stand nacheinander: in die Zuflucht, dann in den Wald und sofort loslaufen. Das Ladebild sollte weicher aufgehen, die ersten Sekunden ruhiger laufen.
2. Beim Laufen auf die kleine Karte achten: Sie darf nicht ruckeln.
3. Mit `?messen` zu viert kämpfen und den Bericht kopieren: `Oberfläche` vergleichen.

## Werkzeuge
- `hauptfaden.mjs`: `--zugriffe` (was die Anzeige je Bild schreibt und was Umbrüche erzwingt), `--anfang 10 [--echt] [--laeufe 4] [--einzeln]` (die ersten Sekunden samt teuersten Bildern), `--dichte 3`.
- `node e2e/anzeige-gleich.mjs <alt> <neu> [--kern webkit|chromium]`: die Anzeige zweier Bauten im selben Kampf Punkt für Punkt.
- WebKit mit Namen statt Adressen: Paket `libwebkit2gtk-4.1-0-dbgsym` von ddebs.ubuntu.com auspacken, nach `/usr/lib/debug` legen, dann `perf record --call-graph fp`.
