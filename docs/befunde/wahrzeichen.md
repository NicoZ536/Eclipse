# Objekte O6: Wahrzeichen für die neuen Karten

Zweig `claude/objekte-wahrzeichen`. Auftrag: `wahrzeichen-auftrag.md`.

## Bestellungen

- `set_wz_a_1.glb` = `01a2bfe7-f3d4-7a19-a820-12f6538443f2`
- `set_wz_b_1.glb` = `01a2bfeb-2102-73fc-8ad3-f88f0f394a00`
- `set_wz_c_1.glb` = `01a2bfed-7e15-79b3-96d6-62ad73717b68`

## Kassenbuch (Obergrenze 240)

| Satz | Inhalt, von links nach rechts | Credits |
|---|---|---|
| `set_wz_a_1` | Druckerpresse, Weinpresse, Kesselpauken, Richterstuhl, Brotofen | 40 |
| `set_wz_b_1` | großer Nagel, Kohleturm, Salzberg, Vogelscheuche, Gedenkstein | 40 |
| `set_wz_c_1` | Esel stehend, Esel liegend, Kutsche, Lesepult, Holzhund mit Schuhen | 40 |

Summe: 120. Die Vorschaubilder des Generators liegen auf einem Host, den diese Umgebung sperrt. Exportiert ist darum ohne Vorschau; beurteilt wird die gelieferte Datei.

## Schritt 1: Baupläne in Teilen

**Befund:** Die Baupläne der Requisiten stecken nicht in `worldParts`, sondern in einem gemeinsamen Nachbarpaket (124,8 kB), weil auch die Filme sie brauchen. `worldParts` wächst durch neue Arten also nicht. Geladen wurden trotzdem immer alle.

**Lösung:** `src/render/props/plans.ts` teilt die Baupläne in Teile (`parts/plan_*.ts`) und fragt nach den Arten, die auf der fertigen Karte stehen, nicht nach dem Gebiet. Die Gebiete leihen sich fast alles voneinander (Gebälk des Nebelmeers steht in sieben anderen Gebieten), eine Liste je Gebiet wäre bei jeder neuen Karte falsch geworden.

- `environmentSteps` wartet vor dem Aufbau auf die Teile dieser Karte. Kommt einer nicht, gilt derselbe Weg wie bei der Spielwelt: `Late`, bis 90 s, dann die bekannte Meldung.
- Steht die Karte, kommen die übrigen Teile nebenher. Ab der zweiten Karte wartet niemand mehr.
- Der Requisitenhelfer holt seine Teile selbst. Fehlt einer, liefert er nichts, und die Seite baut wie bisher.
- `findDef` wirft, wenn ein Bauplan nicht geladen ist. Ein Ding kann so nicht still wegbleiben.
- Filme binden ihre Teile fest ein.
- Was erst im Lauf hingestellt wird (Ecken der Geretteten, Dinge der Abläufe), erscheint, sobald sein Teil da ist.

**Dabei gefunden:** Sieben Aufträge zeichnen Zieldinge aus Teilen, die unter den Requisiten der Karte nicht vorkommen (`gearwork` in `woods_cutters`, `valtheris_ore`, `valtheris_post`, `ash_couriers`, `frost_heralds`, `sea_nephews`; `plinth` in `ash_corals`). `plansFor` liest darum auch `data.look`.

**Dauertests:** `render.plans.test.ts` und `render.plans.quests.test.ts` bauen jede Karte (alle Gebiete mit acht Startwerten, Türen, früher Morgen, Zuflucht in jedem Ausbau, erste Mission, jeder Auftrag an jedem Schauplatz) und vergleichen, was der Aufbau anfasst, mit dem, was `plansFor` nennt. `laden.test.ts` prüft den gebauten Helfer auch in der Wüste und in `ash_corals` und mit einem fehlenden Teil.

| kB, gepackt | vorher | nachher |
|---|---|---|
| Baupläne, die jede Karte lädt | 124,8 | 89,0 |
| Teile je Karte | – | 4,2 bis 11,9 je Teil, zusammen 46,0 |
| `worldParts` (Grenze 380) | 378,7 | 378,9 |
| Requisitenhelfer, zuerst (Grenze 375) | 319,4 | 285,9 |

## Schritt 2: Baukasten-Stücke

26 neue Arten (29 Spielarten), jede mit Bauplan, Umriss, Körper und Standort. Sie liegen in drei neuen Teilen (`plan_city`, `plan_waste`, `plan_home`), geladen wird nur, was auf der Karte steht.

| Art | Dreiecke | Steht in |
|---|---|---|
| `printing_press` | 2.014 | Druckerei, Halle der großen Presse |
| `wine_press` | 2.542 | Kelterhof |
| `kettledrums` | 2.324 | Tjarks Probenraum |
| `judge_seat` | 1.868 | Gericht, großer Saal |
| `stage_arch` 0 / 1 | 2.776 / 2.386 | Theater, Puppenbühne / Felsentheater |
| `portcullis` | 2.722 | Tor am inneren Gitter |
| `palanquin`, `gallows` | 1.866, 1.628 | freie Karte Valtheris |
| `coal_tower` | 2.598 | Kohleturm |
| `salt_hill` | 828 | zwischen den Salzbergen |
| `donkey` 0 / 1 | 1.518 / 1.878 | Karawanserei; Kopf nickt, Ohren zucken, Schweif pendelt |
| `toll_gate` | 5.484 | Alte Zollstraße |
| `dome_ribs` | 3.866 | Sternwarte |
| `tower_door` | 5.062 | Nesrins Arena, am Fuß des Leuchtturms |
| `ship_hull` | 4.030 | zwischen den Kielen |
| `veiled_mirror` | 1.403 | Nesrins Haus, Putzkammer |
| `bread_oven` | 2.363 | Backhaus, Küche der Zuflucht (ab Ausbau 1, vorher Schutt) |
| `memorial_stone` | 1.038 | Friedhof der Zuflucht |
| `grand_lectern` | 1.382 | Halle der Zuflucht |
| `scarecrow_post` 0 / 1 | 1.650 / 1.666 | der leere Pfahl / Reserve mit Vogelscheuche |
| `coach`, `toy_dog`, `hammock` | 2.654, 1.426, 1.188 | Land im Morgen; Hängematte auch in der Himmelskette |
| `great_nail` | 5.944 | unter dem großen Nagel, letzter Rastplatz |
| `cargo_basket` | 1.677 | freie Karte Himmelskette |
| `trapdoor` | 2.364 | freie Karte Unterstadt |

**Beim Ansehen gefunden und behoben**

- Presse, Richterstuhl, Bühnen, Pauken und Pfahl standen so weit hinten, dass der Bildrand sie abschnitt. Jetzt etwa 5 bis 7 m hinter der Raummitte.
- Der Nagel am letzten Rastplatz stand über dem Abgrund und sackte 16 m ab. Er steht nun auf der Plattform.
- Der Gedenkstein versperrte in der Zuflucht den Durchgang zu den hinteren Gräbern, der Ofen die Lücke zwischen Kiste und Säcken. Beide umgestellt; dafür entfielen zwei namenlose Grabsteine.
- Esel zu hell, Schaufel auf dem Salzberg las sich als loses „T“ (entfernt).
- Sechs Baupläne lagen über dem Budget von 2.800 Dreiecken und wurden erleichtert.

**Geänderte gemeinsame Dateien:** `room.ts` (`FIXED`), `canvas.ts` (`COLLIDE`, `OPENWORK`, `LOW`), `mingle.ts`, `quests/mark.ts`, `chapters/citadel.ts` (`cit_bread` zeigt den Ofen), `hub_dress.ts`, `hub_body.ts`, `e2e/orte.mjs` (`--rooms` nimmt auch Namensteile). Körper bestehender Arten sind unverändert.

**Tests:** In `render.environment.test.ts` zählt der Vertrag jetzt 205 statt 179 Arten. Fünf Bauwerke (`toll_gate`, `dome_ribs`, `tower_door`, `ship_hull`, `great_nail`) stehen in der vorhandenen Liste der Großbauten (6.500 Dreiecke). Die Zahlen der Grenzen sind unverändert.

**Schon vorher rot, nicht von diesem Zweig:** `world.early.test.ts`, Wälder: „expected 814 to be less than or equal to 812“. Derselbe Fehler kommt im Ausgangsstand `34b47dcc`.

Ebenso `world.lightsands.test.ts` (Startwert 538495, „Kamm der verwehten Karren“: ein Windstein statt zwei) und `world.overlap.quests.a.test.ts` (`sands_well`: Stein im Karren, 28 l). Beide scheitern im Ausgangsstand mit derselben Meldung.

## Prüfungen (Stand vor den Generator-Sätzen)

- `tsc` sauber, Bau gelingt. Alle 129 Testdateien `modelle`, `laden`, `render`, `world`, `overlap`, `missions`, `quests`, `core.exact` gelaufen: rot sind nur die drei oben genannten. Was an diesem Zweig lag, ist behoben und einzeln erneut gelaufen.
- `karten-gleich.mjs`: 878 Karten in Node und Browser gleich, 0 Abweichungen.
- `nachladen.mjs` mit 10 Mbit und 60 ms: alle elf Gebiete, Zuflucht, Tür und Prolog kommen an, kalt wie warm; Wüste und Aschelande auch, wenn jeder Teil einmal abreißt.
- Neue Teile gepackt (gzip): `plan_city` 5,4 kB, `plan_waste` 6,8 kB, `plan_home` 7,7 kB. `worldParts` bleibt unter der Grenze von 380 kB, der Requisitenhelfer unter 375 kB (Maß des Tests).
- Spielansicht 852×393 für jeden Standort, 1600×900 als Stichprobe an sieben Orten. In der Himmelskette sind Zeichenaufrufe (28) nach dem Versetzen des Nagels unverändert.

## Satz a: umgerechnet, verglichen, nicht eingebaut

Geliefert mit Blick nach +x, die Reihe steht leicht im Bogen. Pauke, Richterstuhl und eine kleine Trommel sind zu einem Teil verwachsen. Alle fünf Stücke wurden umgerechnet, eingefärbt und mit `duell.mjs` in Valtheris gegen den Bauplan gestellt. Der Bauplan bleibt überall:

| Stück | Dreiecke Modell (nah / Spiel / fern) | Datei | Warum der Bauplan bleibt |
|---|---|---|---|
| Druckerpresse | 2.000 / 1.500 / 450 | rund 29 kB | Modell schmal, im Schatten fast schwarz; Farbwalze, Hebel und bedruckter Bogen des Bauplans fehlen |
| Weinpresse | 3.126 / 1.899 / 480 | 45,9 kB | liest sich als Brunnen: Fass ohne Rinne, Most und Lattenkorb; Querholz wird zu Zacken |
| Kesselpauken | 3.440 / 2.195 / 500 | 53,5 kB | andere Trommel (Fell zur Seite statt Kesselpauke), nach dem Schnitt Splitter in der Luft |
| Richterstuhl | 1.998 / 1.500 / 449 | 26,3 kB | nur ein Stuhl, der Bauplan zeigt Podest und Richtertisch; Reste der verwachsenen Trommel am Schnitt |
| Brotofen | 1.998 / 1.500 / 450 | 24,1 kB | am knappsten; Sockel und Schattenseite sehr dunkel, Brote, Schieber und offener Schornstein fehlen |

Tabelle und Umrisse bleiben dadurch unverändert, im Repo liegt nichts von diesem Satz.

## Offen

- `set_wz_b_1` und `set_wz_c_1`: noch nicht geliefert. Verbraucht bleiben 120 Credits.
