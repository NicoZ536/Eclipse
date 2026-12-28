# Karten K5: Zitadelle, Kette, Frostkrone

Zweig `claude/karten-hoehe`. Auftrag: `karten-auftrag.md`. Bilder je Karte: oben vorher, unten nachher, echte Spielansicht 852×393.

## Befund vorher
Alle 54 Auftragskarten sind in jedem Raum aufgenommen (`e2e/station.mjs`, je 852×393). Überall dasselbe:
1. **Räume sind Scheiben.** Die Kamera zeigt rund 26 × 16 m. Räume mit 11 bis 17 m Radius füllen das Bild mit Boden, die Einrichtung steht am Rand außerhalb.
2. **Ein Belag, ein Umriss.** Auf der Kette ist jedes „Glied“ eine runde Fläche mit gelbem Pflaster. Man erkennt nicht, dass man auf einer Kette steht.
3. **Kaum Tiefe.** Der Abgrund ist nur am Bildrand zu ahnen, die Schluchten der Frostkrone sieht man fast nie.
4. **Kante unscharf.** Bruchplatten und Boden haben dieselbe Farbe.

## Entscheidungen
- **Tiefe entsteht im Bild, nicht in der Regel.** Die Lauffläche bleibt eben (Simulation, Zielen und Zonen rechnen flach). Höhe zeigen Durchbrüche in den Platten, die Kette unter den Stegen, Wolken und das Tal.
- **Klare Kante.** Begehbares endet immer an einem hellen, leicht erhöhten Rand: Eisen mit Nieten, Bohlen oder Mauer. Was tiefer liegt, ist dunkler und liegt mindestens 2 m darunter.
- **Räume werden in Bildachsen gezeichnet** (rechts, unten), damit Hauptgruppe und Durchblick wirklich im Bild sind.
- **Durchbrüche statt Hindernisse:** Der Kampf läuft um eine Öffnung herum. Wege bleiben mindestens 4 m breit, das prüft der Wegenachweis.

- **Löcher gehören an den Rand der Kampffläche.** Gemessen an `frost_heralds`: Mit Löchern mitten im Raum gewann der Roboter allein nur 2 von 5 Läufen, weil Fernkämpfer darüber hinwegschießen und der Held nicht herankommt. Mit Löchern am Rand 5 von 5, wie die alte Fassung.
- **Leitidee Frostkrone:** Berg hinten, Tal vorn. Die Burg ist zur Talseite aufgebrochen wie ein Puppenhaus.
- **Leitidee Zitadelle:** Dem Palast ist die Vorderseite weggebrochen, hinten stehen noch Mauern und Möbel. Alles gibt es zweimal, einmal heil und einmal zerbrochen (am deutlichsten in `cit_mirrors` und `cit_gate`).
- **Bodenmuster ab 1,5 m Breite:** Schmalere Linien verschwimmen im Bodennetz zu Flecken.

- **Weitere Startwerte** gegen Zufall, allein mit Begleiterin, gewonnene Läufe alt / neu: `cit_clocks` (1 bis 4) 2 / 4, `cit_diary` (1 bis 4) 3 / 4, `frost_giant` (1 bis 5) 3 / 3.

- **Hinweise aus der Abnahme von `chain_home`:** Öffnungen der Kette haben jetzt drei Ränder (stahlblaues Eisen, aufgebrochen mit fehlenden Stücken, braune Bohlen); welcher es ist, hängt am Ort. Beläge wechseln von Raum zu Raum.
- **Nichts bleibt in Löchern:** Alle 54 Auftragskarten zu viert mit dem Roboter gespielt (`BOT=4`, bis 239 Beutestücke zugleich). Kein Held, Begleiter oder Gegner stand länger als zwei Sekunden im Gesperrten. Auf `cit_dark` und `frost_shovels` schwebte je ein Rohstoff über einem Loch: Der Sog beim Aufsammeln zieht ihn über die Öffnung, wenn der Held weiterläuft. Auf `cit_dark` nachverfolgt: Beim Sieg wird er gutgeschrieben.

## Gemeinsame Dateien (nur ergänzt)
| Datei | Was |
|---|---|
| `render/environment/borders/heights.ts` (neu) | Eisen- und Bohlenrand, große Kette unter den Stegen, Wolkenbänke, winziges Tal |
| `render/environment/borders/abyss.ts` | ruft das für `skychain` und `frostcrown` auf; andere Gebiete unverändert |
| `render/environment/field.ts` | Abgrund fällt sofort steil ab, nur `skychain`, `frostcrown`, `citadel`: Sonst sehen Löcher wie flache Mulden aus. Liegende Ketten (`chain_link`, Spielart 1) bleiben über Löchern auf Bodenhöhe |
| `render/environment/theme.ts` | Kette: Eisenboden kühler, Pflaster weniger gelb. Zitadelle: `moss` pflaumenfarben (Teppich), `path` golden (Einlegearbeit) |
| `render/environment/cover.ts`, `gen/mingle.ts` | neue Randstücke zählen als Boden |
| `gen/regions/heights_kit.ts` (neu) | Räume in Bildachsen, Durchbrüche, Formen; für alle Karten-Sessions nutzbar |
| `gen/regions/citadel_halls.ts` | `Hall` kann gedreht werden; ohne Angabe wie bisher |
| `tools/bau.ts` | Der Requisitenhelfer lädt keine Shader-Bausteine von three mehr: 733 → 704 kB (Grenze 730, unverändert). Sechs Gebiete vor und nach der Änderung im gebauten Helfer verglichen, gleiche Ausgabe |
| `e2e/station.mjs`, `e2e/ansicht.mjs`, `tests/karten.pruefen.ts` (neu) | Bildstation und Schnellprüfung je Auftrag |

## Raumplan
Je Raum: was der Ort ist, und was den Kampf dort besonders macht. **Fett** = Wahrzeichen der Karte.

### Kette
- **chain_tracks** S Hinterhof der Zitadelle, die Mauer bricht ab · A Riss quer durch den Hof, ein Steg darüber · B Windenhof, zwei Schächte · C halbmondförmiges Gerüst um das geflickte Glied · D erstes echtes Glied, Durchblick in der Mitte · E **offenes, glühendes Ende der Kette**, zwei Arme ins Nichts.
- **chain_frauke** S Kohlentor mit Rutsche · A drei Kühlbecken in Reihe, Stege dazwischen · B Hammergang, schmal zwischen zwei Schächten · C Schleifhalle, Rad in der Mitte · D Blasebälge links und rechts eines Feuergrabens · E **Fraukes Amboss auf einer runden Insel im Glutring** · X halbrunder Balkon nach Osten.
- **chain_foreman** S Stechuhr am Gerüst · A Gerüst mit Schacht für den Kran · B Glied mit zwei Öffnungen · K Käfigzimmer · C Appellplatz mit Rednerpult · D Laufgang um einen Schacht · E **Podest mit Glocke**, ringsum ein Graben.
- **chain_letters** S Briefkasten am Weg · A Annahme: Theke teilt den Raum · B langes Glied, Schlitz in der Mitte · C **Fächersaal mit Mittelgang** · D verrostetes Glied mit Löchern · E Kammer voller Säcke · X Rampe mit zwei Ladeluken.
- **chain_home** S Turmstumpf, das erste Glied ist noch im Mauerwerk verankert · A Gräber im Bogen um die Öffnung · B zwei Balken im Wind, dazwischen ein Schlitz · C Rad mit Nabe und Speichen · D zwei Ringe ineinander, links ein Aussichtsbalkon · E Querträger mit Räderwerk und Kettenschächten · X **Balkon um den Schaft des Nagels**.
- **chain_nail** S Rand des Nagels · A Eisenlager mit Kranschacht · B Hammerplatz um ein Loch · L Arnulfs Stube · C letzter Rastplatz als Halbmond · X **Kopf des Nagels**, freie runde Arena mit Glutring.
- **chain_break** S alter Aufzug mit offenem Schacht · A Kohlenbrett · K Zelt der Nachtschicht · B Glied im Wind · C umgewehter Unterstand · E **Rastplatz um die Feuerstelle**, drei Buchten.
- **chain_crew** S Waschplatz · A Schlafsaal, Betten in Reihen · B kurzes Glied · C zweiter Schlafsaal, Gang in der Mitte · D Pausenbalkon · E Werkbänke mit Kettenschacht · X **Tor zur Freiheit** am Räderwerk.
- **chain_night** S letzte Laterne · A Glied ohne Schatten, dunkler Kern · K blinder Fleck · B Lager der Lampenwärter · C ausgehöhltes Glied, großes Loch · D Lampenfriedhof · E **schwarzer Splitter im gesprungenen Glied**.
- **chain_rivets** S Warenannahme · A Regalgassen · B Rollgang zwischen zwei Luken · C Regalgassen quer · D leeres Fach, der Boden fehlt halb · E **Sortierrad des goldenen Ausschusses** · X Lastenhof mit Kranluke.
- **chain_worm** S Warnschild am heilen Glied · A angenagter Rand · B enger Fraßgang · C Höhle mit Bisslöchern · D Rast am Karren · E **Nest: Ringwall mit drei Gängen**.
- **chain_lanterns** S Steg · A untere Kanzel, dreieckig · B Seilbrücke, zwei schmale Bahnen · K Vogelnest · C mittlere Kanzel, sichelförmig · D schaukelndes Glied · E **höchste Kanzel mit Mast**, fünf Spitzen.

### Frostkrone
- **frost_flags** S Hütte am Hang · A Lager am Grat, links fällt es ab · B Steinmännchen auf schmalem Rücken · K Schutzhöhle · C Diebesnest im Turmstumpf · D Windkamm zwischen zwei Abstürzen · E **Fahnenmast am Joch**, Blick ins Tal.
- **frost_pass** S Stall · A vereister Wall · B Karren an der Kante · C Straßenlager · D verschobene Reisende · E **Halvars geräumter Platz** · X Vorplatz der Burg.
- **frost_gate** S Straßenende · A Spiegelhof mit Eiswänden · K Schlüsselkammer · B Wachengang · C gefrorener Zwinger · D unter dem Wehrgang · E **Burgtor über dem Graben**, Zugbrücke.
- **frost_things** S Treppenhaus um einen Schacht · A Wäschekammer · B Ammenflur · C Lernzimmer mit Schneehaufen durchs Dach · D Spielzeugflur · E **Linns Kinderzimmer** · X Spielhof unter Eddas Turm.
- **frost_sled** Startplatz, drei Kehren mit Hangkante, Schaufler, Mauerweg, **Hoftor**.
- **frost_soup** S Suppenküche · A–D Knicke des Grabens, je mit anderer Schauflergruppe · E **Hof der Schaufler**.
- **frost_edda** S Auffahrt · A Königsspalier · B vereister Bogen am Hang · C Kutscherrast · L Bucht · X **Schlittenhof** (Arena bleibt frei).
- **frost_heralds** S Aufstieg · A Schließerstube · B Zinnen, beiderseits Tiefe · C Käfig am Kran über dem Schacht · D Wehrgang mit Bresche · E **Verlies im Eis** · X Schneetor.
- **frost_shovels** S unterstes Feld · A Holzlager · K Schlafplatz · B geräumte Bahn · C Scheune im Eis · E **Feuerplatz am Hang**.
- **frost_ice** S Kellertreppe · A Eiskammer mit Pfeilern · B Sägegang · C tropfendes Gewölbe · D Weinkeller · E Schacht unter dem Brunnen · X **zugefrorener Brunnenhof**.
- **frost_bells** S Futterplatz · A Hundehof mit Boxen · B Schlittenschuppen · K Knochenplatz · C Schlafplatz der Meute · D Übungsbahn als Oval · E **Hof des Leithundes**.
- **frost_giant** S Kuhweide · A Brückenkopf · B erster Pfeiler · C **Sitzplatz des Riesen mitten auf der Brücke** · D zweiter Pfeiler · E Eishöhle.
- **frost_dark** Rundweg um die **Schwarze Nadel**: S letzte Laterne · A bröckelnder Rand · B Führerhütte · C Schattennest · D stehen gebliebene Wanderer · E Riss im Eis.
- **frost_guestbook** S Garderobe · A Lesesaal · B Regalgassen · K Buchbinderei · C eingeschneiter Saal · D Galerie über dem Hof · E **Bücherturm, rund um einen Schacht** · X Gästesaal.

### Zitadelle
- **cit_gate** S Vorwerk · A, C Schlosstürme mit runden Sockeln über einem Graben · B Wachhof · D Fallgitterhof · X **großes Tor** hinter einer Brücke.
- **cit_diary** S Pforte · F Schreibstube · A Regalgassen · B Saal der Leeren Bücher, der Boden bricht auf · D **Kuppelsaal mit Sonnenmosaik** · E Turmtreppe.
- **cit_master** S Kettensteg · A Lasten über Luken · B Zwinger · C Gegengewicht im Schacht · D Aufseher · E **gefesselte Sonne**.
- **cit_tower** S Turmfuß · A Seilkammer · B, D, F Winden mit offenem Kettenschacht an je anderer Seite · C Wendelstiege · G Kettenfenster · E **Kettenschacht**.
- **cit_anchors** S oberer Ring · A erster Bolzen · B Schaft mit Schlitz · C **Ankerkrone** · D lose Platte · E Armspitze · L gerissene Halterung.
- **cit_heart** S Sternrand · A Wartende · B Schlachtfeld · C Rast · D Haus der Sonnenhüter · X **das Auge** (Arena bleibt).
- **cit_seeds** Glashäuser mit je eigenem Beetmuster, D Setzkästen, E **Palmenhaus**. · **cit_iron** Glieder mit Durchblick, E **Bruchstelle**. · **cit_clocks** Zahnräder als Plattformen, X **Zifferblatt mit Zeiger**. · **cit_heralds** Kerkerabsätze über einem Schacht, C **Käfigaufzug**.
- **cit_band** A, C Umkleiden · B **Tanzboden mit Orchestergraben** · E Hinterausgang. · **cit_beacon** Bastionen mit Zinnen und Ausguck, X **Signalturm**. · **cit_dark** Kreuzgang um den **eingestürzten Garten**, den man von jeder Seite sieht. · **cit_crystals** Spalten mit Felsrippen, D **großer Kristall**.
- **cit_poison** Waben mit Bottichen, E **Kessel**. · **cit_altars** Schiff mit Säulen, D **Chor mit schwarzem Splitter**. · **cit_knight** Knappenlager, Übungsring, X **Turnierbahn mit Schranke**. · **cit_preacher** Bankreihen im Halbrund, X **Kanzel**.
- **cit_prowler** Dächer mit First und Kamin, dazwischen Gassenschluchten, X **großes Dach**. · **cit_lanterns** Galerie über Wasser, X **Doppelrund**. · **cit_blankets** Schlafsäle mit Bettreihen, E **Kleiderkammer**. · **cit_bread** Vorratsräume, X **Backofen**.
- **cit_treasure** Gewölbe mit Gittern, D **Ringkammer**. · **cit_bride** Heckengänge, E **Traualtar**. · **cit_telescope** Sternplattformen, D **großes Fernrohr**. · **cit_novices** Eishöhlen mit Wasserlöchern, C **Eisbruch**. · **cit_puppets** Hinterbühne, X **Bühne mit Versenkung**. · **cit_mirrors** Spiegelreihen, E **Saal der zwei Hälften**.

## Fertige Karten
Gespielt mit dem Spielroboter (`tests/karten.pruefen.ts`, Startwert 5): allein mit Begleiterin und zu viert, je alte → neue Fassung, Angaben in Bot-Minuten. Die Grundrisse sind unverändert, darum bleibt die Lauflänge gleich. Einzelne Läufe schwanken um ein bis zwei Minuten. Aufrufe und Dreiecke: höchster Wert aller Räume, 852×393, `high`, alt → neu.

### Kette (12 von 12)
Auf Menschenzeit umgerechnet: 7,1 bis 12,5 Minuten.

| Karte | allein | zu viert | Aufrufe | Tsd. Dreiecke |
|---|---|---|---|---|
| chain_home | 4,4 → 4,9 | 3,6 → 3,1 | 48 → 48 | 134 → 134 |
| chain_tracks | 6,6 → 6,7 | 3,7 → 3,6 | 62 → 62 | 191 → 190 |
| chain_frauke | 5,9 → 7,1 | 4,2 → 4,7 | 50 → 50 | 160 → 128 |
| chain_foreman | 5,7 → 6,8 | 3,0 → 3,0 | 45 → 43 | 117 → 112 |
| chain_letters | 6,6 → 6,8 | 3,6 → 4,1 | 47 → 51 | 140 → 154 |
| chain_nail | 5,1 → 5,0 | 4,0 → 4,2 | 33 → 32 | 125 → 110 |
| chain_break | 6,4 → 6,1 | 3,1 → 3,1 | 49 → 49 | 129 → 117 |
| chain_crew | 5,5 → 6,6 | 3,4 → 3,7 | 45 → 53 | 169 → 136 |
| chain_night | 5,9 → 8,1 | 4,0 → 2,7 | 49 → 50 | 128 → 125 |
| chain_rivets | 7,1 → 7,0 | 3,6 → 3,4 | 49 → 46 | 168 → 150 |
| chain_worm | 5,0 → 5,3 | 2,3 → 2,2 | 44 → 44 | 132 → 108 |
| chain_lanterns | 8,7 → 6,4 | 3,9 → 4,4 | 48 → 49 | 118 → 110 |

Zeichenlast 852×393 auf `high`, 80 Räume gemessen: höchstens 62 Aufrufe und 189.889 Dreiecke (Grenze 150 / 250.000).

`chain_home`
![chain_home](karten-hoehe-chain_home.jpg)

`chain_tracks`
![chain_tracks](karten-hoehe-chain_tracks.jpg)

`chain_frauke`
![chain_frauke](karten-hoehe-chain_frauke.jpg)

`chain_foreman`
![chain_foreman](karten-hoehe-chain_foreman.jpg)

`chain_letters`
![chain_letters](karten-hoehe-chain_letters.jpg)

`chain_nail`
![chain_nail](karten-hoehe-chain_nail.jpg)

`chain_break`
![chain_break](karten-hoehe-chain_break.jpg)

`chain_crew`
![chain_crew](karten-hoehe-chain_crew.jpg)

`chain_night`
![chain_night](karten-hoehe-chain_night.jpg)

`chain_rivets`
![chain_rivets](karten-hoehe-chain_rivets.jpg)

`chain_worm`
![chain_worm](karten-hoehe-chain_worm.jpg)

`chain_lanterns`
![chain_lanterns](karten-hoehe-chain_lanterns.jpg)

### Frostkrone (14 von 14)
Auf Menschenzeit umgerechnet: 7,9 bis 13,3 Minuten.

| Karte | allein | zu viert | Aufrufe | Tsd. Dreiecke |
|---|---|---|---|---|
| frost_flags | 10,7 → 8,8 | 4,0 → 3,9 | 49 → 64 | 184 → 199 |
| frost_pass | 7,1 → 7,2 | 4,5 → 4,1 | 60 → 61 | 195 → 216 |
| frost_gate | 8,2 → 7,3 | 2,8 → 3,3 | 50 → 48 | 220 → 215 |
| frost_things | 8,5 → 7,9 | 4,3 → 3,8 | 48 → 52 | 197 → 201 |
| frost_sled | 7,0 → 8,6 | 4,4 → 4,1 | 43 → 46 | 170 → 184 |
| frost_soup | 6,6 → 6,7 | 3,4 → 3,4 | 77 → 80 | 245 → 198 |
| frost_edda | 7,0 → 6,9 | 5,0 → 5,4 | 37 → 38 | 185 → 175 |
| frost_heralds | 6,3 → 5,8 | 3,7 → 4,0 | 60 → 75 | 194 → 180 |
| frost_shovels | 7,7 → 9,1 | 3,8 → 3,4 | 60 → 60 | 187 → 181 |
| frost_ice | 7,6 → 6,9 | 4,3 → 3,8 | 56 → 52 | 238 → 190 |
| frost_bells | 6,4 → 6,0 | 3,7 → 3,0 | 57 → 64 | 167 → 186 |
| frost_giant | 5,5 → 5,4 | 2,5 → 2,5 | 53 → 54 | 201 → 212 |
| frost_dark | 6,3 → 7,1 | 3,0 → 2,8 | 53 → 71 | 184 → 189 |
| frost_guestbook | 5,1 → 4,7 | 3,4 → 2,8 | 55 → 49 | 205 → 188 |

Zeichenlast 852×393 auf `high`, 94 Räume gemessen: höchstens 80 Aufrufe und 215.692 Dreiecke (Grenze 150 / 250.000).

`frost_flags`
![frost_flags](karten-hoehe-frost_flags.jpg)

`frost_pass`
![frost_pass](karten-hoehe-frost_pass.jpg)

`frost_gate`
![frost_gate](karten-hoehe-frost_gate.jpg)

`frost_things`
![frost_things](karten-hoehe-frost_things.jpg)

`frost_sled`
![frost_sled](karten-hoehe-frost_sled.jpg)

`frost_soup`
![frost_soup](karten-hoehe-frost_soup.jpg)

`frost_edda`
![frost_edda](karten-hoehe-frost_edda.jpg)

`frost_heralds`
![frost_heralds](karten-hoehe-frost_heralds.jpg)

`frost_shovels`
![frost_shovels](karten-hoehe-frost_shovels.jpg)

`frost_ice`
![frost_ice](karten-hoehe-frost_ice.jpg)

`frost_bells`
![frost_bells](karten-hoehe-frost_bells.jpg)

`frost_giant`
![frost_giant](karten-hoehe-frost_giant.jpg)

`frost_dark`
![frost_dark](karten-hoehe-frost_dark.jpg)

`frost_guestbook`
![frost_guestbook](karten-hoehe-frost_guestbook.jpg)

### Zitadelle (28 von 28)
Auf Menschenzeit umgerechnet: 7,9 bis 24,2 Minuten.

| Karte | allein | zu viert | Aufrufe | Tsd. Dreiecke |
|---|---|---|---|---|
| cit_gate | 17,5 → 14,5 | 4,5 → 4,2 | 41 → 36 | 131 → 145 |
| cit_diary | 7,6 → 8,4 (verloren) | 2,9 → 2,9 | 51 → 53 | 173 → 193 |
| cit_master | 4,5 → 5,5 | 2,3 → 2,3 | 54 → 54 | 150 → 150 |
| cit_tower | 12,8 → 10,5 | 4,2 → 4,4 | 43 → 45 | 145 → 153 |
| cit_anchors | 9,9 → 11,0 | 3,5 → 3,3 | 61 → 54 | 158 → 161 |
| cit_heart | 7,9 → 14,1 | 4,8 → 5,2 | 49 → 49 | 149 → 156 |
| cit_seeds | 14,8 → 14,4 | 3,9 → 3,5 | 52 → 56 | 166 → 192 |
| cit_iron | 7,3 (verloren) → 8,9 | 3,8 → 3,1 | 43 → 50 | 120 → 125 |
| cit_clocks | 12,5 → 10,4 (verloren) | 3,6 → 4,0 | 55 → 61 | 144 → 177 |
| cit_heralds | 7,2 → 6,3 | 3,3 → 3,0 | 44 → 47 | 150 → 169 |
| cit_band | 5,0 → 7,8 | 2,9 → 2,8 | 55 → 60 | 196 → 199 |
| cit_beacon | 13,2 → 13,9 | 3,6 → 3,1 | 51 → 55 | 126 → 142 |
| cit_dark | 25,0 (abgebrochen) → 17,9 | 4,2 → 4,0 | 57 → 58 | 149 → 159 |
| cit_crystals | 9,0 → 9,8 | 3,3 → 2,9 | 65 → 80 | 169 → 195 |
| cit_poison | 10,8 → 11,2 | 2,9 → 3,0 | 54 → 57 | 141 → 170 |
| cit_altars | 10,0 → 9,1 | 3,4 → 3,4 | 50 → 47 | 128 → 150 |
| cit_knight | 5,6 → 5,2 | 2,0 → 2,1 | 48 → 52 | 215 → 213 |
| cit_preacher | 7,1 → 6,3 | 2,1 → 2,1 | 44 → 46 | 142 → 160 |
| cit_prowler | 6,2 → 6,6 | 2,4 → 2,4 | 45 → 45 | 142 → 149 |
| cit_lanterns | 10,2 → 8,3 | 3,2 → 3,1 | 53 → 51 | 132 → 131 |
| cit_blankets | 12,6 → 9,3 | 3,8 → 3,7 | 56 → 58 | 139 → 153 |
| cit_bread | 9,2 → 8,8 | 2,7 → 2,7 | 54 → 53 | 180 → 211 |
| cit_treasure | 5,1 (verloren) → 8,4 (verloren) | 3,1 → 3,0 | 58 → 60 | 159 → 163 |
| cit_bride | 8,6 → 10,4 | 3,4 → 3,6 | 49 → 60 | 194 → 217 |
| cit_telescope | 9,1 → 11,2 | 3,4 → 3,9 | 45 → 45 | 145 → 156 |
| cit_novices | 6,7 → 6,9 | 3,6 → 3,2 | 61 → 65 | 87 → 102 |
| cit_puppets | 6,4 → 7,2 | 2,5 → 2,7 | 46 → 48 | 114 → 144 |
| cit_mirrors | 16,5 → 13,0 | 2,8 → 3,1 | 46 → 80 | 125 → 187 |

Zeichenlast 852×393 auf `high`, 175 Räume gemessen: höchstens 80 Aufrufe und 216.690 Dreiecke (Grenze 150 / 250.000).

`cit_gate`
![cit_gate](karten-hoehe-cit_gate.jpg)

`cit_diary`
![cit_diary](karten-hoehe-cit_diary.jpg)

`cit_master`
![cit_master](karten-hoehe-cit_master.jpg)

`cit_tower`
![cit_tower](karten-hoehe-cit_tower.jpg)

`cit_anchors`
![cit_anchors](karten-hoehe-cit_anchors.jpg)

`cit_heart`
![cit_heart](karten-hoehe-cit_heart.jpg)

`cit_seeds`
![cit_seeds](karten-hoehe-cit_seeds.jpg)

`cit_iron`
![cit_iron](karten-hoehe-cit_iron.jpg)

`cit_clocks`
![cit_clocks](karten-hoehe-cit_clocks.jpg)

`cit_heralds`
![cit_heralds](karten-hoehe-cit_heralds.jpg)

`cit_band`
![cit_band](karten-hoehe-cit_band.jpg)

`cit_beacon`
![cit_beacon](karten-hoehe-cit_beacon.jpg)

`cit_dark`
![cit_dark](karten-hoehe-cit_dark.jpg)

`cit_crystals`
![cit_crystals](karten-hoehe-cit_crystals.jpg)

`cit_poison`
![cit_poison](karten-hoehe-cit_poison.jpg)

`cit_altars`
![cit_altars](karten-hoehe-cit_altars.jpg)

`cit_knight`
![cit_knight](karten-hoehe-cit_knight.jpg)

`cit_preacher`
![cit_preacher](karten-hoehe-cit_preacher.jpg)

`cit_prowler`
![cit_prowler](karten-hoehe-cit_prowler.jpg)

`cit_lanterns`
![cit_lanterns](karten-hoehe-cit_lanterns.jpg)

`cit_blankets`
![cit_blankets](karten-hoehe-cit_blankets.jpg)

`cit_bread`
![cit_bread](karten-hoehe-cit_bread.jpg)

`cit_treasure`
![cit_treasure](karten-hoehe-cit_treasure.jpg)

`cit_bride`
![cit_bride](karten-hoehe-cit_bride.jpg)

`cit_telescope`
![cit_telescope](karten-hoehe-cit_telescope.jpg)

`cit_novices`
![cit_novices](karten-hoehe-cit_novices.jpg)

`cit_puppets`
![cit_puppets](karten-hoehe-cit_puppets.jpg)

`cit_mirrors`
![cit_mirrors](karten-hoehe-cit_mirrors.jpg)

### Jagden (3 von 3)
| Karte | Aufrufe | Tsd. Dreiecke |
|---|---|---|
| hunt_watcher | 59 → 53 | 163 → 160 |
| hunt_twins | 53 → 58 | 146 → 163 |
| hunt_quarter | 60 → 49 | 219 → 189 |

`hunt_watcher` und `hunt_twins` in der Zitadelle, `hunt_quarter` in der Frostkrone. Gespielt über `tests/world.hunts.play.test.ts`, ohne Zeitvergleich alt/neu.

Zeichenlast 852×393 auf `high`, 19 Räume gemessen: höchstens 58 Aufrufe und 188.827 Dreiecke. Ottmars Stube lag zuerst bei 256.710 Dreiecken und ist darum schlanker eingerichtet.

`hunt_watcher`
![hunt_watcher](karten-hoehe-hunt_watcher.jpg)

`hunt_twins`
![hunt_twins](karten-hoehe-hunt_twins.jpg)

`hunt_quarter`
![hunt_quarter](karten-hoehe-hunt_quarter.jpg)

**Der endlose Aufstieg** (freie Kettenkarte) hat Eisenrand, Tiefe und Kette unter den Stegen bekommen, aber keine neuen Durchbrüche: Mit Schlitzen fehlte Platz für Karren, Bolzen und Halteringe (`tests/world.climb*` schlug an). Die Funktion geht vor.

## Wünsche nach Wahrzeichen (nicht erzeugt)
- **Der große Nagel** (`chain_home`, `chain_nail`): geschmiedeter Vierkantnagel, 6 m dick, mindestens 12 m hoch sichtbar, darum gewickelt drei Kettenwindungen, am Schaft Hammerspuren und das Zeichen Hammer und Sonne. Zurzeit steht dort ein Obelisk auf einem Mauersockel.
- **Das große Fernrohr** (`cit_telescope`): Messingrohr auf drehbarem Gestell, 5 m lang, Linse gesprungen. Zurzeit steht dort ein Mast zwischen zwei Räderwerken.
- **Bühnenvorhang** (`cit_puppets`): gerafftes Tuch in Pflaume und Gold, 6 m breit, mit Zugseil und Balken. Zurzeit hängen dort Banner dicht an dicht.

## Offen
- `cit_treasure`: Der Roboter verliert allein in der alten wie in der neuen Fassung, zu viert gewinnt er. Die Ursache ist nicht untersucht.
- `cit_dark`: Allein braucht der Roboter 17,9 Minuten (alte Fassung: nach 25 Minuten abgebrochen), zu viert 4,0. Warum allein so lange, ist nicht untersucht.
- Die freien Expeditionen in Zitadelle und Frostkrone haben nur den steilen Abgrund (Zitadelle auch die Bodenfarben) bekommen. Je ein Startwert ist Raum für Raum angesehen und in Ordnung; umgebaut sind sie nicht.
- 1600×900 ist nur als Stichprobe angesehen: `cit_gate`, `cit_mirrors`, `frost_gate`, `hunt_watcher`.
