# Karten K6: die Zuflucht „Die Letzte Glut“

Zweig `claude/karten-zuflucht`. Auftrag: `docs/befunde/karten-auftrag.md`. Stand je Etappe unten.

## Ausgangslage

Aufgenommen mit dem neuen Werkzeug `e2e/zuflucht.mjs` in der echten Spielansicht (852×393, 1600×900): 18 Orte, Ausbau 0 bis 3, Kapitel 0 bis 5 und der Endstand mit allen Geretteten.

- Der Platz war rundum mit Einzelstücken belegt: Kiste, Fass, Urne, Stamm. Nichts davon ergab einen Ort.
- Ausbau 2 und 3 sahen am Start fast gleich aus. Vorn beherrschten zwei bemooste Stämme das Bild.
- Eine Laternenleine hing ab Kapitel 4 quer durch den Vordergrund.
- Auf der Zeltwiese lagen bis zum Tageslicht vier Paar Stämme in Reih und Glied: Platzhalter der späteren Festtafel, die niemand deuten konnte.

## Ein Satz je Ort

| Ort | Was er ist | Wahrzeichen |
|---|---|---|
| Rund um das Feuer | Wohnzimmer der Zuflucht: Hier sitzt, isst und wartet man | das große Feuer |
| Küche (vorn links) | Kessel über dem Kochfeuer, später eine lange gedeckte Tafel | Kessel und weiße Tafel |
| Sitzrunde (vorn rechts) | wo man sitzt und dem Feuer zusieht: erst Stämme, dann Bänke mit Kissen vor Blumenbeeten | Bänke |
| Brunnen (hinten) | Rest der alten Hofmauer mit Wasserstelle | Mauer und Brunnen |
| Standbild (links) | stilles Gedenken zwischen Platz und Archiv, mit Steinbank und Blumen | Statue |
| Weg der Aufbrechenden | feierlicher Säulengang zum Portal | Portal |
| Schmiedehof | rußiger Arbeitshof, immer mit Glut | Esse |
| Acker der Fortgegangenen | kleiner Friedhof am Rand, je länger bewohnt, desto mehr Kerzen und Blumen | Grabsteine am Gitter |
| Halle der losen Seiten | Bibliothek ohne Dach, in der wieder gelesen wird | Turm des Archivs |
| Stiller Weiher | Ort zum Leisewerden, Heiligtum und Altar der vier Wege am Wasser | Heiligtum |
| Krämergasse | enge Marktgasse, in der es mit jedem Ausbau mehr zu kaufen gibt | Corvins Stand |
| Zeltwiese | Schlafplatz der Heimkehrer, Holzplatz, am Ende die Festwiese | Zelte um ein Feuer |
| Sandplatz | offener Übungsplatz am See | Tallas Tribüne |
| Klippenlinde | Ausguck der Familie unter dem alten Baum | Linde und Schaukel |
| Alter Steg | Anleger, erst verlassen, später Fischerhafen | Steg und schwarze Sonne im See |

## Etappe 1: Feuer und Startpunkt

![Vorher links, nachher rechts](karten-zuflucht-1.jpg)

| Ausbau | Was man jetzt sieht |
|---|---|
| 0 | gefällte Stämme als Sitze und Bauholz, kein Kochfeuer, Moos im Pflaster |
| 1 | Der Kessel hängt über dem Kochfeuer |
| 2 | Lange Tafel, Bänke mit Kissen, erste Beete, Steinbank am Standbild; das Pflaster wächst über den alten Bordring hinaus |
| 3 | Mehr Beete, Steinlaternen am Rand, der ganze Platz ist gepflastert |

Dazu:
- **Der Brunnen war nie da.** Er stand im Bauplan, passte aber um wenige Zentimeter nicht zwischen Wand und Weg und fiel ohne Meldung weg, ebenso zwei Zelte. Jetzt stehen der Brunnen und ein rundes Zelt auf jeder Stufe.
- Der Karren steht nicht mehr mitten auf der Uferwiese, sondern an ihrem Rand.
- Die Laternenleine aus Kapitel 4 hängt jetzt zwischen Zeltwiese und Gasse und lässt den Vordergrund frei.
- Die Strohmatte des Glöckners war mit fast 4 m die größte Fläche im Bild. Sie ist jetzt gut 2 m groß.
- Wer im Lauf der Geschichte einzieht, steht nicht mehr im Farn (`GUEST_SPOTS` in `hub_sites.ts`).

## Etappe 2: die übrigen Orte

![Vorher links, nachher rechts](karten-zuflucht-2.jpg)

| Ort | Neu ab Ausbau |
|---|---|
| Klippenlinde | 1: Schaukel unter dem Baum, 2: Bank mit Blick auf den See. Die Wäscheleine der Familie stand mit der Kante zur Kamera und war nur ein Strich; jetzt sieht man die Wäsche |
| Halle der losen Seiten | 1: Stapel geborgener Bände, 2: Lesepult zwischen den Säulen |
| Krämergasse | 1: Mehlsäcke bei den Auslagen, 2 und 3: Beete am Zaun; dafür weniger Kisten und Fässer |
| Zeltwiese | 0: Holzplatz mit Stapeln statt vier Paar einzelner Stämme, 2: Beet am runden Zelt |
| Stiller Weiher | 2 und 3: Beete am Ufer |
| Acker der Fortgegangenen | 2 und 3: Blumen zwischen den Gräbern |
| Uferwiese | 2: Bank statt Stamm |
| Schmiedehof | 2: zweites Kohlebecken statt einer Laterne |

Weg der Aufbrechenden, Sandplatz und Alter Steg habe ich angesehen und so gelassen: Sie lesen sich schon als eigene Orte, und die Sichtachse zum Portal und die Übungsfläche sollen frei bleiben.

## Etappe 3: Boden und bewohnte Rückseiten

Nach dem Hinweis des Leads aus der ersten Abnahme. Links Etappe 2, rechts Etappe 3.

![Links Etappe 2, rechts Etappe 3](karten-zuflucht-3.jpg)

- **Wege:** Auf den Nebenwegen und neu vom Platz zum Steg liegen Plattenstücke mit Lücken auf festgetretener Erde. Das Pflaster des Platzes greift in Zungen zu Küche, Bänken, Brunnen und Zelt aus, dazwischen bleibt Wiese.
- **Höfe:** Bohlenboden an den Waffenständern der Schmiede und vor den Regalen, Asche um den Amboss, eine ausgetretene Bahn an den Übungspuppen.
- **Rückseiten:** Mit den Kapiteln 2, 3 und 4 stehen hinter Gasse, Markt und Halle Häuser der Zugezogenen, unerreichbar und ohne Körper.
- **Kleines:** Heuhaufen für die Zugtiere, Bienenkorb an der Wiese.
- **Verworfen:** eine Wäscheleine zwischen Bänken und Zelten, sie verdeckte am Start ein Beet.
- **Nicht umgesetzt:** Geländestufen. Sie würden die Laufflächen ändern, die für alle Spieler gleich bleiben müssen, und gehören deshalb vorher abgesprochen. Vordächer bräuchten neue Objekte.

## Entscheidungen

- **Vier Orte statt Streuung.** Was keinem Ort diente, ist entfallen: vier Fässer, zwei Kisten, ein Waffenständer. Das deckt auch den Aufwand für das Neue.
- **Körper bleiben für alle gleich.** Neues Festes steht auf jeder Stufe als gleich großer ärmlicher Vorläufer da: Stamm statt Bank, Bauholz statt Tafel, Stumpf statt Kochfeuer (`POOR` in `hub_body.ts`).
- **Der Innenkreis bleibt leer.** Bis 8 m um das Feuer kommt nichts dazu, dort stehen bis zu 16 Spieler.
- **Felle am Feuer verworfen.** Sie hoben sich vom Boden nicht ab.
- **Platz der Kater und Schild unverändert.** Ein neuer Test hält für alle 24 Stände fest, dass dort kein Ding dazukommt, kein neues Licht hinfällt, der Boden gleich bleibt und kein hoher Schatten darauf liegt. Das Kochfeuer leuchtet deshalb nur 6,5 m weit.

## Leistung

Ausbau 2, Kapitel 3, 852×393, Stufe `high`, gleiche Standorte. Teils kommt der Gewinn aus sparsameren Objekten, die ich mit dem gemeinsamen Zweig übernommen habe.

| Ort | vorher | nachher |
|---|---|---|
| Startpunkt | 56 Aufrufe, 162.888 Dreiecke | 56 Aufrufe, 147.499 Dreiecke |
| Hinter dem Feuer | 49 Aufrufe, 251.873 Dreiecke | 53 Aufrufe, 249.929 Dreiecke |
| Krämergasse | 60 Aufrufe, 255.884 Dreiecke | 57 Aufrufe, 235.404 Dreiecke |
| Zeltwiese | 52 Aufrufe, 217.861 Dreiecke | 54 Aufrufe, 215.382 Dreiecke |
| Halle der losen Seiten | 40 Aufrufe, 250.765 Dreiecke | 39 Aufrufe, 258.649 Dreiecke |
| Klippenlinde | 47 Aufrufe, 206.089 Dreiecke | 46 Aufrufe, 196.546 Dreiecke |

Die Halle liegt 3 % über dem Vorher-Wert und damit über der Grenze von 250.000; ob das an meinen Bücherstapeln oder an den neuen Bäumen aus dem gemeinsamen Zweig liegt, habe ich nicht getrennt gemessen. Ebenfalls darüber liegt der Endstand mit allen Geretteten (bis 306.000 hinter dem Feuer). Dort zählen vor allem die Figuren; der Vorher-Wert dafür fehlt.

## Gemeinsame Dateien

Keine geändert. Alles liegt in `src/sim/world/gen/hub_*.ts` und `src/sim/world/hub.ts`; neu ist `e2e/zuflucht.mjs`.

## Geprüft

| Prüfung | Etappe 1 | Etappe 2 |
|---|---|---|
| `npx tsc --noEmit` | in Ordnung | in Ordnung |
| `core.exact`, `world.same`, `world.overlap`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, `laden`, alle Tests der Zuflucht | 186 bestanden, 3 übersprungen (Vollmessungen, die nur auf Anforderung laufen) | 187 bestanden, 3 übersprungen |
| `node e2e/karten-gleich.mjs` | 878 Karten, 0 verschieden | 878 Karten, 0 verschieden |
| `node e2e/stationen.mjs pc` | alle Stationen in Ordnung; danach bricht der Rundgang durch alle Reiter ab, siehe unten | alle Stationen in Ordnung, derselbe Abbruch danach (`smithy/works`) |

Etappe 3: `tsc`, dieselben Tests (187 bestanden, 3 übersprungen) und `karten-gleich` (878 Karten, 0 verschieden) in Ordnung. `stationen.mjs pc` lief diesmal vollständig durch, samt Reitern, Öffnungszeiten und Aufbruch.

Dazu angesehen:
- **Gespräche:** Alle sechs Bewohner in der Nahansicht (Ausbau 3, Kapitel 4, 852×393). Jedes Gesicht ist frei, der Hintergrund ist jeweils der eigene Ort.
- **Ausbau:** Schmiede im laufenden Spiel von 0 auf 1 gebaut. Sie stand nach dem kurzen Neuaufbau da, hier ohne Grafikkarte nach knapp 5 s, und der Held blieb an seinem Platz.

**Stille Orte ohne Aufzeichnung:** Eingesteckte Aufzeichnungen verschwinden jetzt samt Sockel. Friedhof, Linde und Steg habe ich mit allen Aufzeichnungen gelesen angesehen (`e2e/zuflucht.mjs … --gelesen`, Ausbau 0 und 3). Keiner braucht einen Ersatz: Grabsteine, Schaukel und Bank sowie der Steg selbst tragen den Ort.

**Wackelt:** `stationen.mjs pc` brach in Etappe 1 und 2 im Rundgang durch die Reiter ab, jedes Mal an einer anderen Stelle (`sanctuary/works`, `archive/records`, `smithy/works`) und ebenso auf dem gemeinsamen Zweig ohne meinen Umbau (`archive/works`). In Etappe 3, nach dessen neuem Stand und ohne andere Last, lief es durch. Die Ursache habe ich nicht untersucht. Nach dem Einmischen von 13b7e4e2 scheiterte der erste Lauf einmal daran, dass die Karte noch keinen Auftragstext zeigte; der zweite lief ohne Änderung vollständig durch. `tsc`, 187 Tests der Etappen und `karten-gleich` (878, 0 verschieden) sind auf diesem Stand in Ordnung.

**Weitere Grenzen:**
- Auf dem PC-Format (1600×900) habe ich nur den Startpunkt verglichen, die übrigen Orte nur im iPhone-Format. Auf einem echten Gerät wurde nicht gespielt.
- Mit 16 Spielern gleichzeitig wurde nicht geprüft. Gesichert ist nur, dass Körper und freie Flächen auf jeder Stufe gleich sind und der Innenkreis frei bleibt.
- Friedhof und Halle ändern sich nur wenig. Mehr Eigenart käme dort aus neuen Objekten (unten).
- Vom Platz aus sieht man einen einzelnen Ausbau nicht: Küche und Bänke folgen dem Durchschnitt aller Gebäude, wie schon vorher.

## Wünsche nach neuen Wahrzeichen

Nichts davon ist erzeugt, der Lead teilt zu.

1. **Gemauerter Brotofen** für die Küche: runde Lehmkuppel, Holzklappe, glühende Öffnung nach vorn, etwa 1,8 m breit und 1,6 m hoch, drei Zustände (kalt und gesprungen, geflickt, in Betrieb mit Broten auf dem Sims).
2. **Gedenkstein der Fortgegangenen** für den Friedhof: schlanke Stele von 2,2 m mit eingeritzten Namen und einer Ablage für Kerzen, damit der Acker ein Wahrzeichen hat.
3. **Großes Lesepult mit aufgeschlagenem Buch** und zwei Hockern für die Halle, etwa 2 m breit, damit ihre Mitte einen Grund hat.
4. **Schindeldach für den Brunnen in besserem Zustand** als zweite Spielart: Er sieht heute auf jeder Stufe gleich verfallen aus.
