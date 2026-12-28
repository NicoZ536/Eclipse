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
| Klippenlinde | Ausguck der Familie unter dem alten Baum | Linde |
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

Über 250.000 Dreiecken liegt weiterhin der Endstand mit allen Geretteten (bis 306.000 hinter dem Feuer). Dort zählen vor allem die Figuren; der Vorher-Wert dafür fehlt.

## Gemeinsame Dateien

Keine geändert. Alles liegt in `src/sim/world/gen/hub_*.ts` und `src/sim/world/hub.ts`; neu ist `e2e/zuflucht.mjs`.

## Geprüft

| Prüfung | Etappe 1 |
|---|---|
| `npx tsc --noEmit` | in Ordnung |
| `core.exact`, `world.same`, `world.overlap`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, `laden`, alle Tests der Zuflucht | 186 bestanden, 3 übersprungen (Vollmessungen, die nur auf Anforderung laufen) |
| `node e2e/karten-gleich.mjs` | 878 Karten, 0 verschieden |
| `node e2e/stationen.mjs pc` | alle Stationen in Ordnung; danach bricht der Rundgang durch alle Reiter ab, siehe unten |

**Offen, nicht aus diesem Umbau:** `stationen.mjs pc` wartet im Rundgang durch alle Reiter vergeblich darauf, dass ein Reiter stillsteht. Es trifft jedes Mal einen anderen (`sanctuary/works`, `archive/records`) und ebenso den unveränderten Stand des gemeinsamen Zweigs (`archive/works`). Der Teil „jeder Reiter, Öffnungszeit, Aufbruch“ ist deshalb hier ungeprüft.
