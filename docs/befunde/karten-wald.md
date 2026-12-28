# Karten im Wald: Anfangsmission, Aufträge, Türen

Auftrag: `docs/befunde/karten-auftrag.md`, Teil K1. Zweig `claude/karten-wald`. Bilder: links vorher, rechts nachher, echte Spielansicht auf dem iPhone quer (852×393).

## Zweite Runde (Rückmeldung des Leads: „zu vorsichtig“)

Die Bögen unten zeigen den Stand nach dieser Runde.

- **Gelände** (`woods_places/relief.ts`): Siebzehn Formen schneiden vom Rand bis nah an die Mitte: Bachlauf mit Trittsteinen, Teich, Halbinsel zwischen zwei Wassern, Felsnase, Hohlweg, Kluft, Waldzungen, Mosaikplatz, Karrenplatz, Laubstreifen, Äcker mit Graben, Sumpf, Steinbruch, Brandplatz, kranke Adern, Terrasse, Bretterboden. Start-, Kampf- und Zielräume der Aufträge haben eine feste Form, innerhalb eines Auftrags wiederholt sie sich möglichst nicht. Ausgenommen sind einige Räume mit eigener Bauart, etwa das Floß und der Stamm des Riesen, sowie Lager, Schatzräume, der Kampfplatz des Hirsches und die Räume direkt vor den Türen.
- **Mitte:** Jede Form bringt ihren Boden und niedrige Deckung am Rand der freien Fläche mit. Laufwege und Kampfmitte bleiben frei.
- **Helligkeit:** Wege aus Erde und Moos sind in den Aufträgen jetzt hell. Auf der alten Straße säumt dunkles Moos das helle Pflaster statt violettem Lehm.
- **Alte Straße:** Tümpel vor dem Tor, Wassergraben am Karren, Abbruch in der Hohlgasse, Damm durch die geflutete Senke, eingestürzter Keller im Hof, Spiegelteich am Schrein, Wasserloch im Windbruch, Weiher an der Wegscheide, weggebrochene Straße vor der Sperre.
- **Startplätze der Gegner:** `world.spawns` a, b und c bestehen auf allen Karten.

## Werkzeug
`node e2e/orte.mjs <ordner> woods_fog,prolog` hält jeden Raum in der Spielansicht fest, mit `--weg 14` den Laufweg als Bilderreihe, mit `--size 1600x900` für den PC. Jedes Bild wird gerechnet statt abgewartet: rund zwei Sekunden je Bild. Unter jedem Bild stehen Zeichenaufrufe und Dreiecke. Dafür kennt die Entwicklungsseite `environment.html` jetzt `&scene=prolog`.

## 1. Die alte Straße (Anfangsmission) – fertig

| Ort | Was er ist | Wahrzeichen | Kampf und Weg |
|---|---|---|---|
| Die alte Straße | der letzte Torbogen, dahinter beginnt die Wildnis | Torbogen über der Straße, dahinter eine Laterne | man geht hindurch: Der Bogen steht schon vom Start aus am oberen Bildrand |
| Der umgestürzte Karren | ein Handelszug, der hier steckenblieb | beladener Wagen, Gepäck im Wassergraben | der erste Verlorene steht am Graben auf |
| Die Hohlgasse | Räubernest in der Felswand | Wachturm über der Gasse | eng, der Schildträger lässt sich nicht umgehen |
| Die Senke am Wegkreuz | überschwemmter Wegfriedhof | Kapelle ohne Dach mit betender Figur | Wasser nur noch an den Seiten, die Mitte ist frei zum Ausweichen |
| Die Brücke am Totenbach | Übergang mit zwei steinernen Wächtern | die Wächter, einer ohne Kopf | schmal, Schützen gegenüber |
| Das alte Rasthaus | ein Gasthof, aus dem alle fort sind | ganzes Haus mit Dach und hellen Fenstern | Ruhe: Brunnen, Feuer, Tisch |
| Der Hof | gepflasterter Wirtschaftshof | Stallruine mit Stroh | freier Platz für den Pulk |
| Der alte Sonnenschrein | Platz der Sonnenhüter | großer Bogen, zwei Flügelfiguren, Boden als Strahlenkranz | Segen |
| Der Windbruch | Schneise eines Sturms, alle Stämme liegen gleich | der große gefallene Stamm | Hinterhalt; die Mitte liegt nicht mehr im Schatten eines Baums |
| Die Wegkreuzung | Rast am Meilenstein | hoher Meilenstein, zerbrochener Schlagbaum | Trampelpfad links, Straße geradeaus |
| Die Straßensperre | Wagenburg vor dem Straßentor | Torhaus hinter der Sperre, Wagen ringsum | gepflasterter Kampfplatz, Feuer hinten |
| Das Versteck am Hang | Lager eines Fellhändlers | Zelt | Truhe |

Das Pflaster läuft jetzt über alle Plätze durch und führt so ohne Pfeil. Vor den Wahrzeichen stehen keine Bäume mehr.

![Die alte Straße, vorher und nachher](karten-wald-strasse.jpg)

**Entscheidungen:** Lage der Orte, Sperren, Rastpunkte, Auslöser und alle Dinge zum Benutzen sind unverändert, damit Film, Mission und Spielstände passen. Das Torhaus hinter der Sperre sieht man auf dem Telefon erst nahe an den Wagen.

**Geprüft:** `prolog.map`, `prolog`, `prolog.app` (Mission mit allen Klassen gespielt), `world.overlap`, `world.same`, `core.exact`, `laden`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, Gleichheit Browser und Dienst (3 Karten, 0 verschieden). 

**Angepasster Test:** In `world.boxes` steckt die Probe-Truhe jetzt in der Wand des neuen Rasthauses statt in der Ruine; die Grenzen sind gleich.

## 2. Aufträge im Wald

**Warum es vorher nach Streuung aussah:** Szenen lagen in beliebiger Richtung an der Wand, blickten zur Raummitte statt zur Kamera und standen oft außerhalb des Bildes. Danach setzte ein allgemeiner Schritt noch einen großen Baum in fast jeden Raum.

**Was jetzt gilt** (`woods_places/kit.ts`, `compose`): Jeder Raum ist ein Bild. Das Wahrzeichen steht hinten, so nah hinter der freien Mitte, dass man es von dort sieht, und blickt zur Kamera. Die zweite Szene steht rechts, die dritte links, vorn liegt nur Niedriges. Szenen meiden Laufwege, Wasser und fremde Räume. Vor Wahrzeichen stehen keine Bäume, und beim Aufräumen weicht das Übrige ihnen, nicht umgekehrt. Die Kulissen stehen in `woods_places/sets.ts` (rund 70). Requisiten mit Schnee tauen außerhalb des Türen-Kapitels von selbst.

| Auftrag | Räume, je ein Satz |
|---|---|
| Die Wegsteine | *Irrkreis*: Baum voller Laternen, jede von einem, der nicht mehr hinausfand. *Nebelmulde*: Räuberlager am Weiher. *Rand des Grabens*: der Riesenbaum, der gleich fällt. *Wurzelteller*: der gebrochene Riese. *Stille Steine*: Steinkreis. *Letzter Wegstein*: versunkene Tempelfront. |
| Die verschwundenen Holzfäller | *Holzfällerweg*: Balkentor. *Erster Schlag*: ein Stumpf so breit wie ein Haus. *Lager der Wächter*: Zelte ums Feuer. *Stapelplatz*: Stämme in Reihen, an denen man Gegner lockt. *Holzkran*: der Kran mit hängender Last. *Schleifspur*: Riesenstamm auf zerbrochenem Wagen. *Sägeplatz*: Sägemühle mit Bretterboden. *Letzte Kiefer*: der eine Baum, den niemand fällte. |
| Der Rabenjäger | *Letzte Warnung*: Käfige am Banner. *Erster Köder*: Käfigbaum. *Fallenplatz*: Fellgestelle zwischen Fallen. *Ansitz*: Wachturm über dem Graben. *Schießgasse*: Bresche in der Mauer. *Gasse der Käfige*: riesiger Schädel. *Rabenturm*: Turm mit Feuerschalen, Platz für den Endkampf. |
| Die Dornensiegel | *Nest*: verschlungener Ritter. *Dornengang*: überwachsene Riesenfigur. *Drei Steine*: Säulengang. *Verschluckte Mauer*: Torhaus in Dornen. *Herz der Hecke*: der Baum, aus dem alles wächst. *Vor der Hecke*: Steintor ins Freie. |
| Der Hohle Hirsch | *Hirschtor*: Geweihschädel am Weg. *Wo sich der Weg teilt*: Götterbild. *Linke Stange*: Gerippe mit Kerzen. *Rechte Stange*: versunkener Tempel. *Opfergaben* und *Umgestürzte Götter*: Altar und gestürzter Turm. |
| Der verlorene Postsack | *Kiesbank*: Fischerhütte. *Biberdamm*: Damm aus zwei Stämmen quer im Bach. Die übrigen Kiesbänke liegen als Inseln im flachen Wasser. |
| Kräuter für Maera | *Hof der Schläfer*: ruhende Riesenfigur zwischen Bänken. *Kreuzgang*: Kirchenschiff ohne Dach. *Verwildertes Beet*: Sonnenuhr in Blumen. *Glashaus*: stehende Glaswände. *Gartentor*: Brunnen im Bogen. |
| Die gefangenen Fuhrleute | *Überfallener Wagen*: zwei geplünderte Wagen. *Insel*: Wegkapelle. *Zollhaus*: Torhaus mit Schlagbaum. *Lagerhütten*: Scheune. *Anleger*: Pfahlhaus mit Kran. |
| Mehl für den Hof | *Kiste im Bach*: Kran am Ufer. *Kornspeicher*: aufgebrochene Scheune. *Mehlscheune*: Scheune voller Säcke. *Mühlhof*: Mühle mit Mahlwerk. |
| Tallas Späher | *Signalturm*, *Bresche*, *Wachstube*, *Hoher Turm*, *Ende des Walls*: fünf verschiedene Bauten auf demselben Grenzwall, jeder an seinem Umriss zu erkennen. |
| Unruhige Gräber | *Unterste Reihe*: Engel über den Steinen. *Vergessene Reihe*: frisch aufgeworfene Gräber. *Mittlere Reihe*: offene Gruft. *Grabhügel*: drei Eingänge. |
| Faule Wurzeln | *Trüber Bach*: vergifteter Brunnen. *Fauler Regen*: kranker Baum. *Tümpel*: tote Weiden im Wasser. *Brutwurzel*: Wurzelfaust. *Weiden*: Bootswrack. *Wehr*: das große Rad. *Quelle*: Baum, aus dessen Fuß das Wasser tritt. |
| Graumähne | *Umgerannte Zäune* und *Acker*: Spur der Verwüstung in eine Richtung. *Scheune*: das Loch in der Wand. *Fallgrubenweide*: Heuhaufen. *Letzte Weide*: der bedrohte Hof. |
| Die Nebelfrau | *Lichterinsel*: Kerzenbaum. *Wo drei singen*: drei steinerne Frauen. *Schläferinsel*: offene Gräber. *Halber Kahn*: Wrack. *Haus der Nebelfrau*: Pfahlhütte im Wasser. |

![Aufträge im Wald, vorher und nachher](karten-wald-auftraege.jpg)

### Spätere Kapitel und Rückwege im Wald

| Auftrag | Räume |
|---|---|
| Floßplatz | Kran am Ufer, Schleuse mit Rad, großes Floß im See, Bootshaus |
| Obsthof | Bienengarten unterm Apfelbaum, Mosterei mit Riesenfass, Heuwiese, Blumenwiese mit Sonnenuhr, Imkerhof |
| Straße der Neuen | Räuberlager, Meilenstein mit Schlagbaum, Fässerhof, Felssturz, Steintor |
| Klamm | Felssturz mit Wagen, Turmruine am Sims, Räuberlager, Kutsche am Kran über der Tiefe |
| Wolfshöhlen | Fallenhof, Schädelhöhle, Gerippe am Wasser, Käfigbaum, Wohnhöhle mit Herd |
| Hohler Riese | Harzbaum, Wurzelbögen, Pilzstamm, Quelle im Spalt; im Stamm glimmt jetzt Harz |
| Pilzgrund | Käfigbaum, Pilzthron, Schlafmulde, Laternenbaum, einzelne Kiefer am Rand |
| Köhlerplatz | Köhlerhütte, Meilerreihe, der große Meiler, ausgebranntes Haus: vier Räume, die vorher alle gleich aussahen |
| Wo der Wald zerbricht | Splitter im Boden, Tempel auf der Scholle, zerrissenes Haus, Torhaus in Dornen, Hof auf festem Boden |
| Windbruch am Harzhang | Felssturz, Sturmschneise, Siederhütte, angezapfte Bäume, der große Harzbaum |
| Hang des Drechslers, Froschmoos, Wilde Rosen | je Raum ein eigenes Wahrzeichen aus demselben Baukasten: Sägegrube mit Kran, Beerenkarren, tote Weiden, Rosenfigur, Rosenmauer |


![Spätere Kapitel, Türen und Rückwege, vorher und nachher](karten-wald-spaeter.jpg)

## 3. Türen im Wald

Die Wege zu Mühle, Jägerhaus, Vorratskeller und Holzlager sind neu gebaut (`woods_places/doors.ts`): Schrottplatz mit großem Zahnrad, Gunnars Pfandlager im Zelt, Dreschplatz vor der Scheune, Ulfs Fallenlager, Fuchsbau unter dem Wurzelbaum, Möbelberge der Sammlerin. Hier bleibt der Schnee liegen. Im letzten Raum vor einer Tür stehen die Szenen nur rechts und links: Hinten sitzt die Tür. **Die Orte hinter den Türen** (Mühle und Jägerhaus) sind Kampfräume mit festen Regeln und Punkten und bleiben, wie sie sind.

## 4. Freie Expeditionen

Die Kampf- und Siegelräume nutzen dieselbe Anordnung (`pose`): Szenen blicken zur Kamera und stehen im Bild. Grundrisse, Bach, Boss- und Nebenräume sind unverändert.

## 5. Unterwegs

An den Wegen zwischen den Räumen liegt jetzt in allen Aufträgen, in denen Wald den Weg säumt, je Strecke eine kleine Station: liegengebliebener Wagen, Brunnen, Säulenrest, Pilzring, Käfige oder Grabsteine. Vorher gab es das nur bei den Wegsteinen. Geprüft als Bilderreihe alle 18 m am Kahlschlag und auf den Weiden. In Aufträgen mit Wasser, Klippen, Ruinen oder Abgrund ringsum bleiben die Wege wie bisher.

## Entscheidungen

- **Lage der Räume, Wege, Raumkennungen und Marken bleiben**, nur die Umrisse der Räume sind neu. Alte Spielstände laufen weiter.
- **Holzstapel, Säcke, Boote und Riesenpilze** hatten keinen Körper, man lief hindurch. In den Waldorten stößt man jetzt an.
- **Der Kampfplatz des Hohlen Hirsches** bleibt beim Alten: Er hatte schon ein klares Bild.
- **Die alte Fassung blieb**, wo die neue Anordnung nichts brachte: Kreuzgang, Grabhügel, das große Floß.

## Prüfung

- **Karten:** Wege, Umwege, Überschneidungen, Truhen, Kollision, Türen, Startplätze, Anfangsmission und Titelgröße: 312 Tests bestanden.
- **Gespielt mit Spielrobotern, allein und zu viert, samt Zeitgrenzen:** 1132 bestanden, 3 ausgefallen: `world.quests.kinds` (Portal statt Feuer, Valtheris), `world.quests.late` (`ash_links`, Aschelande) und `missions.four` (`cit_mirrors`, Zitadelle). Alle drei fallen auf dem Hauptzweig (13b7e4e) ohne diese Änderungen genauso aus. Kein Waldauftrag ist ausgefallen.
- **Browser gegen Dienst:** 314 Karten, 0 verschieden.
- **Bilder:** jeder Raum im Telefonformat. Auf dem PC (1600×900) wurden die alte Straße und zwölf Räume angesehen, aber vor der zweiten Runde.
- **Last:** höchstens 42 Aufrufe und 239417 Dreiecke je Bild.

## Noch offen

- Das Torhaus in der Straßensperre ist auf dem Telefon nur aus der Nähe zu sehen (siehe Wunsch 2).

## Wünsche an den Generator (Zuteilung durch den Lead)

1. **Riesenbaum, liegend, mit Wurzelteller** (12 m): Heute bilden ihn zwei vergrößerte Stämme und Wurzeln. Er kommt in fünf Aufträgen und im Windbruch vor.
2. **Straßentor mit Wagenburg** (10 m breit, 4 m hoch): Endkampf der Anfangsmission. Das hohe Torhaus dahinter passt auf dem Telefon nicht ganz ins Bild.
3. **Wassermühle mit Rad am Haus** (7 m): Mühlhof und Türen-Kapitel; heute Haus und Zahnrad getrennt.
4. **Biberdamm** (6 m) für den Postsack.
5. **Holzkran mit hängendem Stamm oder Käfig** (5 m, breite Form): Der jetzige Kran ist von oben sehr schmal.

## Gemeinsame Dateien
Geändert nur additiv: `src/render/dev/main.ts` (Entwicklungsseite), `gen/canvas.ts` (`held`: Wahrzeichen, die beim Aufräumen stehen bleiben), `gen/validate.ts` (reicht `held` durch), `gen/regions/shared.ts` (`landmark` kennt die Spielart, `focus` kann Räume auslassen). Ohne `held` ändert sich für andere Gebiete nichts.
