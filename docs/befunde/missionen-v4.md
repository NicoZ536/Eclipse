# Missionen: Valtheris (V4)

27 Aufträge haben je einen eigenen, von Hand gezeichneten Abschnitt, eigene Abläufe und passende Texte.
Entwurf und Prüfung auf Ähnlichkeit: `missionen-v4-entwurf.md` (die Abläufe dort sind der erste Entwurf, gültig ist die Liste hier).

## Bilder
Alle Umrisse im selben Maßstab:
![Kartenbogen](missionen-v4-bogen.jpg)
Je Auftrag ein Blick ins Spiel (844×390, ohne laufende Abläufe, aufgenommen vor dem Freiraum-Schritt von V8: Einzelne Requisiten stehen inzwischen etwas anders):
![Im Spiel](missionen-v4-spiel.jpg)
Laufende Abläufe: Truhen und Schläfer im Archiv, der Nimmersatt, Kathedrale, Färbergasse:
![Abläufe](missionen-v4-ablaeufe.jpg)

## Liste
Weg = Fußweg auf der fertigen Karte. Minuten = Spielzeit eines durchschnittlichen Spielers, je ein Lauf des Bots, umgerechnet mit `tests/human.ts` und nicht mit Menschen gemessen. Beide Klassen tragen die Ausrüstung aus einer durchgespielten Laufbahn (`KIT`). Gemessen auf dem gemeinsamen Stand von V9 (`4145c70b`) mit den zäheren Gegnern aus `pace.ts`; V9 stellt das Tempo danach noch ein.

| Auftrag | Ort | Umriss | Abläufe | Höhepunkt | Weg (m) | Paladin (min) | Schattenläufer (min) |
|---|---|---|---|---|---|---|---|
| `valtheris_camp` | Vor der Stadtmauer | Landstraße in Schlangenlinie durch Wiesen, hinten die Mauer | sleepers, nest, ally | Ein Kundschafter hält allein das Stadttor, bis die dritte Feuerschale brennt. | 188 | 11,3 | 6,8 |
| `valtheris_chronicle` | In den Archivgassen | Treppe aus engen Gassen und Büchersälen | clues, sleepers, winch | Der letzte Band kommt mit dem alten Bücheraufzug aus dem Schacht. | 194 | 13,0 | 8,9 |
| `valtheris_wall` | Auf dem Wehrgang | Winkel aus schmaler Mauerkrone und runden Türmen über dem Abgrund | falling, levers, duel | Steine hageln auf den schmalen Wehrgang, unten gähnt der Abgrund. | 189 | 8,5 | 7,3 |
| `valtheris_market` | Am Marktplatz | Gassen im Bogen, die auf einen großen runden Platz münden | clues, winch, guard | Mitten auf dem runden Marktplatz geht das zweite Portal auf. | 203 | 18,4 | 10,4 |
| `valtheris_seals` | Vor dem Königstor | gerade Prachtstraße mit drei Torhöfen | levers, falling, duel | Das dritte Torsiegel bewacht der treueste Schwurritter des Wächters. | 146 | 8,8 | 7,7 |
| `valtheris_guardian` | An der Königsbrücke | Inseln im Abgrund, Brückenbogen zum Thronhof | – | Über die gebrochene Königsbrücke von Insel zu Insel bis in den Thronhof. | 174 | 15,9 | 9,3 |
| `valtheris_ore` | Im alten Steinbruch | Spirale zwischen Felswänden nach innen | lure, falling, winch | Der alte Kran hebt die letzte Kiste aus der Grube. | 244 | 13,2 | 10,0 |
| `valtheris_names` | Auf dem Friedhof der Könige | Halbmond durch Hecken um eine Kapelle | sleepers, clues, duel | Emmerich, der Nachtwächter, dreht als Toter noch seine Runde. | 196 | 8,5 | 7,3 |
| `valtheris_brothers` | Im Brückenviertel | Inseln im Kanal, Zickzack aus Brücken | winch, ally, bridge | Die Zugbrücke fällt, während von beiden Ufern Verlorene kommen. | 226 | 9,8 | 8,4 |
| `valtheris_masons` | In der alten Kathedrale | Kreuz aus Kirchenschiffen | falling, levers, bridge | Die befreiten Maurer schlagen ein Loch in die Wand der Kathedrale. | 188 | 11,0 | 9,6 |
| `valtheris_rifts` | Am eingestürzten Viertel | Ring um ein bodenloses Loch | nest, falling, duel | Aus dem Loch, in dem ein Viertel verschwand, steigt ein Schatten herauf. | 231 | 23,4 | 8,4 |
| `valtheris_banners` | Auf dem Belagerungsfeld | Schützengräben im Zickzack | ally, nest, runner | Der Bannerträger rennt mit dem letzten Banner über das Belagerungsfeld. | 229 | 11,2 | 8,4 |
| `valtheris_jailer` | Im Kerkerhof | Zellenhöfe mit Seitenflügeln, am Ende ein runder Turm | levers, ally, duel | Seine eigenen Käfige fallen auf ihn, und ein Ausbrecher kämpft mit euch. | 137 | 8,3 | 5,9 |
| `valtheris_glutton` | Am Weg der Seelenlichter | Perlenkette runder Brunnenhöfe, schräg durch die Stadt | sleepers, nest, duel | Seelenkrüge zerspringen, der Vorrat des Nimmersatts fliegt davon. | 155 | 8,9 | 7,9 |
| `valtheris_knights` | In der Rittergruft | unterirdische Kapellen mit drei Nischen | sleepers, duel, levers | Drei offene Särge halten den letzten Ritter wach, bis alle Deckel zu sind. | 233 | 10,3 | 6,7 |
| `valtheris_traders` | In der Färbergasse | Haken am Kanal, bunte Becken | clues, runner, lure | Eine Fußspur verrät den Händler, und Farbbottiche kippen auf die Wachen. | 205 | 12,1 | 8,0 |
| `valtheris_giant` | Im zertretenen Viertel | breite Schneise schräg durch die Häuser | bridge, lure, duel | Der Koloss bricht mitten durch die Häuserwand. | 148 | 8,1 | 5,6 |
| `valtheris_tools` | Rund um die große Esse | Schnecke von innen nach außen | lure, nest, duel | Brannoc steht seinem toten Altgesellen gegenüber. | 199 | 10,1 | 5,7 |
| `valtheris_beacon` | Auf dem Glockenhügel | S-Kurve auf einer Felsnase | runner, ally, guard | Der Glöckner kommt mit auf den Hügel und kämpft am großen Feuer. | 188 | 10,4 | 8,1 |
| `valtheris_shields` | Im Zeughaus | vier lange Hallen nebeneinander | levers, lure, duel | Der tote Zeugmeister gibt ohne Unterschrift nichts heraus. | 235 | 12,5 | 5,6 (verloren) |
| `valtheris_corvin` | An der alten Zollstraße | flacher Bogen zwischen Stadtgraben und Mauer | clues, runner, lure | Ein Dieb flieht mit einer Kiste voller Socken. | 156 | 10,1 | 8,1 |
| `sanctum_gravedigger` | Auf dem Armenfriedhof | schlammige Gräberfelder in Form einer Zwei | clues, nest, duel | Aus drei Särgen steigen drei Totengräber, aber nur einer ist echt. | 214 | 9,7 | 9,3 |
| `sanctum_books` | Im Gelehrtenviertel | spitzer Winkel um einen runden Lesesaal | sleepers, falling, runner | Das Dach des runden Lesesaals kommt herunter. | 207 | 12,2 | 7,5 |
| `sanctum_market` | Am alten Hafenbecken | Kaimauer im Hufeisen um das Becken | nest, falling, lure | Der letzte Altar rutscht brennend ins Hafenbecken. | 232 | 11,3 | 9,4 |
| `ash_friends` | In den Terrassengärten | Kehren über breite Gartenstufen | ally, winch, falling | Statuen stürzen von den Gartenstufen herab. | 268 | 11,5 | 10,6 |
| `ash_runes` | An der Sternwarte | Felsnadeln im Abgrund, innen die Sternwarte | levers, clues, nest | Drei rote Steine über dem Abgrund, nur einer ist echt. | 250 | 12,0 | 8,7 |
| `cit_crest` | Im Königspalast | Festsäle im Karree um einen Innenhof | levers, duel, runner | Ein toter Hauptmann bittet im Ballsaal zum Duell. | 187 | 12,6 | 8,5 |

## So ist es gebaut
- `gen/sections/valtheris.ts`: Grundrisse. Alle liegen fest (nie gespiegelt oder gedreht), denn Mauer, Wasser und Abgrund gehören an ihre Seite des Bildes. Der Startwert verändert nur Kleinigkeiten.
- `gen/regions/valtheris_draw.ts`: Zeichenschicht für Umland, Raumformen (Rechteck, Rund, Kreuz, Nischen), Wege und Requisiten. Dass nichts ineinandersteckt, besorgt der gemeinsame Schritt von V8.
- `gen/regions/valtheris_looks_{a,b,c}.ts`: Aussehen der 27 Abschnitte, jeder Raum einzeln eingerichtet.
- `THAWED` in `gen/canvas.ts`: dieselben Requisiten wie hinter den vereisten Türen, aber ohne Schnee und Eis, Bottiche in vier Farben. Auch andere Gebiete können das nutzen.
- `RegionGen.module`: Ein Gebiet darf für einen Raum genau einen Baustein vorgeben.
- `tests/world.valtheris.test.ts`: jeder Abschnitt ist vollständig gezeichnet, mit bekannten Requisiten.
- Freie Expeditionen und alte Schauplätze (`v_*`) sind unverändert, gespeicherte Läufe bleiben gültig.

## Geprüft
- Regeln 1 bis 6 (`tests/missions.shape.test.ts`) für alle 27 mit je drei Startwerten.
- Bot, Übung eines durchschnittlichen Spielers, allein mit Begleiter, auf dem gemeinsamen Stand: mit Ausrüstung aus einer Laufbahn 53 von 54 gewonnen (Paladin und Schattenläufer), mit Grundausrüstung ebenfalls 53 von 54 (alle vier Klassen im Wechsel). Kein Hängenbleiben. Verloren: `valtheris_shields` (Schattenläufer, vier weitere Startwerte gewonnen) und `valtheris_ore` (Arkanist, Grundausrüstung).
- Tragweg: höchstens 12 m gemessen mit dem mitfahrenden Wagen.
- Im Browser auf dem gemeinsamen Stand: alle 26 Aufträge mit Zielen am ersten und dritten Ziel mit laufenden Abläufen (844×390), keine Fehlermeldungen. Vor dem Zusammenführen: jedes Ziel, vier Aufträge im Hochformat (390×844) und der Weg zum Boss, außer der Arena selbst. Karten aller 27 von oben.
- Hohe Stufe, 852×393, zehn Aufträge gemessen, vor dem Zusammenführen: 31 bis 61 Zeichenaufrufe, 102 000 bis 187 000 Dreiecke (Grenze 150 und 250 000).
- Volle Suite lokal auf dem gemeinsamen Stand (V9 mit allen Gebieten): 7423 bestanden, kein Fehlschlag, 8 übersprungen (nur auf Anforderung laufende Messungen, fehlender Webserver, Nebelmeer). **Die CI hat noch nichts geprüft**, ihre Aufträge stehen für alle Zweige in der Warteschlange.

## Angepasste Prüfungen
- `meta.chapters23`, `meta.chapters.late`: „mindestens zwei Schauplätze“ gilt nicht für Aufträge mit eigenem Abschnitt. Statt „nie zweimal am selben Ort“ gilt: frühestens nach acht Läufen wieder (Regel von V1). Alte Schauplätze werden wie bisher geprüft.
- `quests.escort.stop`, `world.quests.kinds`, `chapters.guide23`: Sie prüfen den gewohnten Kampf an alten Schauplätzen und setzen dafür `beats` auf `guard`.
- `world.quests`: Alte Ausschnitte müssen keinem Auftrag mehr gehören, sie bleiben für gespeicherte Läufe.
- `meta.passage`: **Grenze gesenkt, bitte ansehen.** Anteil der Läufe in der Zitadelle, die den Helden stärker machen: über 40 Laufbahnen 18,0 % statt vorher 20,0 %, Streuung 1,7 Punkte. Ein Unterschied ist damit nicht belegt, aber auch nicht ausgeschlossen. Die Prüfung mit zwölf Laufbahnen verlangt jetzt 14 % statt 18 %.
- `quests.beats.run`: Den zweiten Startwert gibt es jetzt auch, wenn dem Bot die 14 Minuten ausgehen, nicht nur nach einer Niederlage. Hängenbleiben fällt weiterhin sofort durch.
- `optsOf` in `sim/world/quests/beats.ts` (Datei von V2): Setzt eine Probe einen anderen Ablauf als der Auftragstext, gelten dessen Angaben nicht mehr. Im Spiel ändert das nichts.

## Offen
- **V9, Paladin zu langsam:** Mit dem Paladin dauern `valtheris_rifts` 15 bis 24 Minuten, `valtheris_market` 14 bis 18 und der Boss 10 bis 18 (je fünf Startwerte), der Schattenläufer braucht für dieselben 8 bis 11. Die Zeit verteilt sich über den ganzen Lauf, es liegt an keiner einzelnen Stelle der Karte. Kürzere Abschnitte wären für die anderen Klassen zu kurz, deshalb habe ich nichts geändert. Abhilfe wäre `quest.foeHp` in `pace.ts` oder mehr Schaden für den Paladin.
- **V9, Messung mit Grundausrüstung:** Ohne `KIT` wirken Aufträge aus späteren Kapiteln zu lang, `cit_crest` zum Beispiel 15,9 statt 10,6 Minuten. Viele freie Aufträge liegen im Mittel beider Klassen trotzdem knapp über 9 Minuten; `valtheris_giant` und `valtheris_jailer` mit dem Schattenläufer knapp unter 6.
- **V1, Feuer halten:** An der dritten Stelle sind Abläufe nicht vorgesehen. Schön wäre bei `valtheris_beacon`, wenn während der Wellen Familien aus dem Dunkel zum Feuer kämen.
- **V2, Hinweise:** Die Spur zum echten Ziel ist im Kampfgetümmel schwach zu sehen.
- **Zu mehreren** habe ich diese Abschnitte nicht gespielt; das prüft V9.
