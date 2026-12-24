# Missionen V7: Zitadelle

Zwanzig Aufträge, zwanzig eigene Abschnitte. Vertrag: `docs/MISSIONEN.md`, Höhepunkte stehen dort unter „Zitadelle“.
Bilder: alle Umrisse mit Weg in `missionen-v7-karten.jpg`, je Auftrag ein Raum in `missionen-v7-raeume.jpg`, Handy hoch und quer in `missionen-v7-handy.jpg`.

## Entwurf aller zwanzig
Weg = Start über alle Ziele bis zum Ende im Grundriss. Umland = was zwischen den Räumen liegt.

| Auftrag | Ort | Umriss | Umland | Weg | Abläufe | Wahrzeichen |
|---|---|---|---|---|---|---|
| cit_gate | Torhof der drei Schlösser | pendelt auf einer Achse zum Tor | Mauern | 172 m | levers, winch, guard | großes Tor mit zwei Riesen |
| cit_diary | Bibliothek der Sonnenhüter | drei Säle, dann über Eck | Mauern | 184 m | clues, sleepers, lure | Kuppelsaal mit Sonnenmosaik |
| cit_master | Kettenbrücken | fünf Plattformen im Bogen | Abgrund | 196 m | lure, bridge, duel | gefangene Sonne in der Mitte |
| cit_tower | Nordturm | eckige Spirale nach innen | Mauern | 260 m | winch, falling, levers | Schacht mit der großen Kette |
| cit_anchors | Ankerplattform | selbst ein Anker | Abgrund | 184 m | lure, levers, bridge | riesiger Anker neben der Plattform |
| cit_heart | Weg zum Herzen | Schlangenlinie aus Sternzacken | Abgrund | 194 m | Bossweg | das Auge |
| cit_seeds | Gewächshäuser | Rechteckwelle | kahler Wald | 193 m | nest, winch, runner | Beete in Reihen |
| cit_iron | gerissene Kette | schräge Kette aus Ringen | Abgrund | 151 m | falling, winch, duel | Kettenglieder mit Loch in der Mitte |
| cit_clocks | Uhrwerkhalle | Zifferblatt, der Zeiger führt hinein | Abgrund | 196 m | levers, clues, nest | Bodenuhr auf zwölf nach fünf |
| cit_heralds | Kerkertreppe | Stufen | Fels | 189 m | sleepers, winch, duel | Käfigaufzug |
| cit_band | Festsaal | Hufeisen | Mauern | 176 m | sleepers, ally, lure | Tanzboden mit Bühne |
| cit_beacon | Außenbastionen | Sägezahn aus Fünfecken | Abgrund, Tal | 161 m | falling, runner, guard | Signalturm |
| cit_dark | Kreuzgang | rechteckiger Rundweg | Mauern, Abgrund innen | 193 m | nest, falling, duel | eingestürzter Garten |
| cit_crystals | Kristallgrotte | Blitz | Fels | 192 m | falling, clues, nest | mannshohe Kristalle |
| cit_poison | Sudhaus | Waben dicht an dicht | Mauern, Kesselsee | 159 m | runner, lure, nest | großer Kessel |
| cit_altars | Nachtkapelle | Kirche mit Querhaus | Mauern | 202 m | sleepers, clues, ally | Chor mit schwarzem Splitter |
| cit_knight | Turnierplatz | gerade Achse, jeder Platz breiter | Ruinen | 135 m | ally, falling, duel | Turnierbahn mit Tribünen |
| cit_preacher | Rund der Zuhörer | Bögen um eine Kanzel | Fels | 160 m | sleepers, clues, duel | Kanzel zwischen zwei Riesen |
| cit_prowler | über den Dächern | kleine Dächer kreuz und quer | Abgrund | 224 m | clues, runner, duel | Schornsteine, Wäscheleinen |
| cit_lanterns | Laternengang | eine lange Galerie | stilles Wasser | 131 m | ally, sleepers, falling | zwei verwachsene Rundräume |

Ähnlichkeit geprüft: Jeder Umriss kommt einmal vor, und wo zwei verwandt sind (Torhof und Bastionen pendeln beide), unterscheiden sich Umland, Boden und Raumform. V9s Vergleich der Umrisse schlägt bei keinem Paar an.

## Was gebaut wurde
- `gen/sections/citadel.ts`: die Grundrisse. Sie werden nicht gespiegelt oder gedreht, damit Tore, Altäre und Bühnen hinten im Bild stehen.
- `gen/regions/citadel_halls.ts` (Werkzeug), `citadel_story.ts`, `citadel_free.ts`, `citadel_free2.ts`: über hundert Räume, keiner kommt zweimal vor. Je Abschnitt eigenes Umland, eigene Wege, eigener Boden.
- `sim/world/quests/moments.ts` und `data/quests/moments/citadel.ts`: zwanzig Höhepunkte. Sie laufen neben dem Auftrag her und können ihn nicht blockieren.
- `data/chapters/citadel.ts`: Texte und Angaben zu den Abläufen.
- `e2e/abschnitt.mjs`: Bilder aus jedem Raum eines Auftrags, mit Zahl der Zeichenaufrufe und Dreiecke.
- Eigene Abläufe brauchte es nicht, die zwölf von V2 reichen.

## Geprüft
- `tests/missions.shape.test.ts` (V9): alle zwanzig ohne Mangel.
- `tests/missions.citadel.test.ts` (neu): Räume einmalig, gleiche Karte bei gleichem Startwert, nichts steckt ineinander (V8s Messung am gezeichneten Modell), alle Höhepunkte laufen durch.
- Im Browser angesehen (`e2e/abschnitt.mjs`): alle Räume von 18 Aufträgen, bei `cit_prowler` und `cit_lanterns` je drei bis vier Räume. Danach bekamen einige Räume kräftigere Böden; davon sind die wichtigsten noch einmal angesehen. Stichproben im Hochformat 390 × 844 und quer 844 × 390. 26 bis 63 Zeichenaufrufe und 38.000 bis 113.000 Dreiecke in 132 Bildern (Grenze 150 und 250.000), Stufe Mittel, ohne Grafikkarte und meist ohne Kampf.
- Der Bot hat jeden Auftrag mit zwei Startwerten allein mit Begleiter gespielt, auf Menschenzeit umgerechnet:

| Auftrag | Ort | Art | Mensch (min) | Ziel | Bot (min) | Weg (m) | Leer (m) | Last (m) | Stürze | Siege | Auffällig |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cit_gate | citadel | hold | 12.1 | 8–12 | 7.9 | 1523 | 55 | – | 1.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_diary | citadel | escort | 8.7 | 8–12 | 5.0 | 589 | 84 | – | 0.0 | 2/2 | Leerlauf |
| cit_master | citadel | hunt | 7.4 | 8–12 | 4.0 | 706 | 62 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| cit_tower | citadel | free | 13.9 | 8–12 | 9.2 | 1610 | 56 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_anchors | citadel | seals | 10.6 | 8–12 | 7.0 | 899 | 50 | – | 1.0 | 1/2 | 1× verloren |
| cit_heart | citadel | boss | 10.2 | 8–12 | 7.1 | 673 | 83 | – | 1.0 | 2/2 | Leerlauf |
| cit_seeds | citadel | salvage | 13.1 | 6–9 | 9.0 | 1445 | 43 | 10 | 0.0 | 2/2 | zu lang |
| cit_iron | citadel | traces | 11.3 | 6–9 | 7.9 | 1794 | 69 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_clocks | citadel | traces | 11.4 | 6–9 | 7.5 | 1101 | 47 | – | 0.5 | 1/2 | zu lang, 1× verloren |
| cit_heralds | citadel | free | 8.9 | 6–9 | 4.8 | 497 | 49 | – | 0.0 | 2/2 |  |
| cit_band | citadel | free | 7.8 | 6–9 | 4.2 | 662 | 61 | – | 0.0 | 2/2 | Leerlauf |
| cit_beacon | citadel | hold | 14.1 | 6–9 | 9.6 | 2285 | 50 | – | 0.0 | 2/2 | zu lang |
| cit_dark | citadel | dark | – | 6–9 | 0.0 | 884 | 65 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| cit_crystals | citadel | seals | 8.9 | 6–9 | 5.4 | 503 | 38 | – | 0.0 | 2/2 |  |
| cit_poison | citadel | seals | 10.8 | 6–9 | 7.3 | 1259 | 37 | – | 0.0 | 2/2 | zu lang |
| cit_altars | citadel | seals | 9.7 | 6–9 | 6.4 | 1496 | 43 | – | 0.0 | 2/2 | zu lang |
| cit_knight | citadel | hunt | 6.5 | 6–9 | 3.3 | 550 | 45 | – | 0.0 | 2/2 |  |
| cit_preacher | citadel | hunt | 7.8 | 6–9 | 4.7 | 418 | 56 | – | 0.5 | 2/2 | Leerlauf |
| cit_prowler | citadel | hunt | 9.1 | 6–9 | 4.5 | 726 | 69 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_lanterns | citadel | traces | 8.7 | 6–9 | 5.6 | 971 | 42 | – | 0.5 | 2/2 |  |

Vorher (alte Ausschnitte, `missionen-v9.md`): Saatgut 16,1 Minuten mit 191 m Tragweg, Kette 19,5 Minuten, Signalfeuer 20,8 Minuten; Anker, Uhren, Laternen und Dunkle Stunde wurden nie gewonnen.

## Angepasste Prüfungen
- `chapters.guide.test.ts`: Geleit endet am Ausgang vorn, die Bergung spricht vom Wagen (neue Sätze von V1). Die Prüfung der Wellenzeile läuft mit `guard`, weil ein Ablauf seine eigene Zeile führt.
- `quests.escort.stop.test.ts`: ohne Abläufe, dort geht es nur um den Haltepunkt.
- `world.quests.test.ts`, `missions.shape.test.ts`: gemalte Fußspuren müssen nicht erreichbar sein.
- `meta.chapters.late.test.ts`: Fassung von V4, dazu „mindestens drei Grundrisse“.

## Offen
- **V1, Bergung:** Fällt eine Last neben einen Händler oder eine Truhe, kann die Taste das andere Objekt greifen. Der Bot blieb so einmal in `cit_seeds` hängen (Startwert 202, als dort noch ein Nebenraum lag). Der Raum ist jetzt ein Kampfraum, der Fall bleibt grundsätzlich möglich.
- **V2, Balance:** `cit_dark` verliert der Bot weiterhin beide Male, wie vorher; er geht nach dem ersten Riss nicht heim. `lure` macht Gegner 45 % zäher, daran scheiterte ein Lauf in `cit_anchors` gleich am ersten Ziel.
- **Spielzeit:** Einige freie Aufträge liegen über neun Minuten, der Kettenmeister unter acht. Das hängt an Wellenzahl und Jagd, nicht am Weg.
- **Leerlauf:** Der Bot misst stellenweise mehr als 50 m ohne Ereignis, weil er Funde abseits holt. Im Grundriss sind es überall höchstens 40 m.
- **Fremde Prüfungen, die auf diesem Zweig noch rot sind (7):** `world.valtheris.test.ts` (`valtheris_traders`, `valtheris_giant`: nichts steckt ineinander) und fünf Kämpfe gegen Gesche in `ai.boss.sea.test.ts` (Absturz in `bodiesOf`, `sim/colliders.ts`). Dieselben sieben scheitern auch auf V9s Zweig ohne die Zitadelle; auf V8s Zweig ist der Bosstest grün. Sie kamen mit der Mischung.
- **Die Messung** oben stammt von vor dem Einmischen der neuesten Stände von V1, V2 und V8.
- **Nicht geprüft:** echtes iPhone, Spiel zu zweit bis viert im Browser, Bildrate im Kampf.
