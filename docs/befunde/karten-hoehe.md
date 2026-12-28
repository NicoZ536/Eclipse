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

## Gemeinsame Dateien (nur ergänzt)
| Datei | Was |
|---|---|
| `render/environment/borders/heights.ts` (neu) | Eisen- und Bohlenrand, große Kette unter den Stegen, Wolkenbänke, winziges Tal |
| `render/environment/borders/abyss.ts` | ruft das für `skychain` und `frostcrown` auf; andere Gebiete unverändert |
| `render/environment/field.ts` | Abgrund der Kette fällt sofort steil ab (dünne Platten), nur `skychain` |
| `render/environment/theme.ts` | Kette: Eisenboden kühler, Pflaster weniger gelb |
| `render/environment/cover.ts`, `gen/mingle.ts` | neue Randstücke zählen als Boden |
| `gen/regions/heights_kit.ts` (neu) | Räume in Bildachsen, Durchbrüche, Formen; für alle Karten-Sessions nutzbar |
| `gen/regions/citadel_halls.ts` | `Hall` kann gedreht werden; ohne Angabe wie bisher |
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
### Kette (12 von 12)
Alle mit Startwert 5 bis zum Sieg gespielt, allein mit Begleiterin und zu viert (Wächter, Schatten, Arkanist, Seelenrufer). Bot-Minuten; auf Menschenzeit umgerechnet liegen alle zwischen 7 und 13 Minuten. Der Weg im Grundriss ist unverändert, darum auch die Lauflänge. Vergleichswerte vorher nur bei `chain_home` gemessen.

| Karte | allein (min) | zu viert (min) |
|---|---|---|
| chain_home | 4,4 → 4,9 | 3,6 → 3,1 |
| chain_tracks | 6,7 | 3,6 |
| chain_frauke | 7,0 | 4,7 |
| chain_foreman | 6,6 | 3,0 |
| chain_letters | 6,8 | 4,1 |
| chain_nail | 5,0 | 2,2 |
| chain_break | 6,1 | 3,1 |
| chain_crew | 8,1 | 3,7 |
| chain_night | 6,8 | 2,7 |
| chain_rivets | 7,1 | 3,4 |
| chain_worm | 6,4 | 4,4 |
| chain_lanterns | 5,3 | 4,2 |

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

Zeichenlast in allen Räumen 852×393 auf `high`: höchstens 49 Aufrufe und 145.000 Dreiecke (Grenze 150 / 250.000).

**Der endlose Aufstieg** (freie Kettenkarte) hat Eisenrand, Tiefe und Kette unter den Stegen bekommen, aber keine neuen Durchbrüche: Mit Schlitzen fehlte Platz für Karren, Bolzen und Halteringe (`tests/world.climb*` schlug an). Die Funktion geht vor.

## Wünsche nach Wahrzeichen (nicht erzeugt)
- **Der große Nagel** (`chain_home`, `chain_nail`): geschmiedeter Vierkantnagel, 6 m dick, mindestens 12 m hoch sichtbar, darum gewickelt drei Kettenwindungen, am Schaft Hammerspuren und das Zeichen Hammer und Sonne. Zurzeit steht dort ein Obelisk auf einem Mauersockel.
