# Passt das Bild zur Handlung? (Paket Q9)

Zweig `claude/fehlersuche-q9`, Ausgangsstand `659a2e2` (Fassung 103). Anlass: Ein Käfig schwebte ohne Halt über dem Holzfäller (`winch`, mit Fassung 103 behoben). Gesucht wurde dieselbe Fehlerart überall: technisch richtig, aber das Bild passt nicht zu dem, was gerade geschieht.

## Werkzeug

`node e2e/handlung.mjs <ordner> alle|<gebiet>|<auftrag>|<art>|<ablauf> [--nur]`: Ein Bot spielt jeden Auftrag im echten Spiel durch. Je Ziel entstehen fünf Bilder, dazu Ende, Portal und alle Ziele, wie sie zurückbleiben, alles auf einem Bogen je Auftrag.

| Spalte | Zeigt |
|---|---|
| an | vor dem ersten Kampf |
| läuft | das Ziel, während sein Ablauf läuft |
| Ding | worum es gerade geht: Dieb, Hebel, Falle, Nest, Verbündeter. „Ding vorab“: vor dem Kampf aufgenommen, weil der Ablauf zu schnell vorbei war |
| fertig | gleich nach dem Abschluss |
| danach | 2,4 s später |
| letzte Zeile | Ende, Portal nach 2,5 s, alle Ziele zuletzt |

Grenzen: Der Bot ist stark und unverwundbar, damit auch späte Kapitel fertig werden. Kampfschwierigkeit sagt er also nicht aus. Zu sehen ist die Blickrichtung der Spielkamera, nicht jede Zwischenstellung.

## Funde und Korrekturen

| Nr. | Was zu sehen war | Ursache | Korrektur | Commit |
|---|---|---|---|---|
| 1 | Zerstörte Altäre, Siegel, Öfen, Kristalle standen danach unversehrt da | Das Ziel kannte nur „benutzt“, kein Ergebnis | `data/quests/after.ts` sagt je Auftrag, was bleibt; `objects/aftermath.ts` zeichnet Trümmer und Scherben | b3d60c6 | b3d60c6 | b3d60c6 |
| 2 | Mitgenommenes blieb liegen, aufgebrochene Kisten blieben zu, heruntergerissene Banner hingen weiter, gelöschte Feuer brannten | wie 1 | weg, offen und leer, am Boden, kalt. Was weg ist, hält auch niemanden mehr auf (`sim/colliders.ts`) | b3d60c6 | b3d60c6 | b3d60c6 |
| 3 | Der Dieb rannte mit leeren Händen, die Beute stand noch an ihrem Platz | Die Beute war ein unsichtbar hohes Beiding | Er trägt das Ziel auf dem Rücken und lässt es fallen, wo er fällt (`beats/runner.ts`) | b3d60c6 | b3d60c6 | b3d60c6 |
| 4 | Feuer, die man erst anzünden soll, brannten schon; angezündete gingen aus | Schalter hatten nur einen Zustand | Feuer unter den Schaltern kennen „anzünden“ und „löschen“ (`mode: 'douse'`) | b3d60c6 | b3d60c6 | b3d60c6 |
| 5 | Schlafende Wächter standen | Die Haltung war „benommen“ | Sie liegen und atmen; wo der Text es sagt, stehen sie starr oder beten. Wer liegt, dreht sich so, dass er nicht durch Kiste oder Wand ragt | b3d60c6, 3138f20 | b3d60c6, 3138f20 | b3d60c6, 3138f20 |
| 6 | Kettenglieder und Masten steckten beim Kurbeln im Boden oder hingen an nichts | Alles benutzte denselben Schacht | eigene Spielarten: Kettenglied an zwei Seilen, Mast aus dem Schnee, Riss nur aus dem Schacht | b3d60c6 | b3d60c6 | b3d60c6 |
| 7 | Nach dem Kurbeln blieb ein schwarzes Loch offen, geöffnete Kisten standen darüber | Der Schacht blieb, wie er war | Bohlen schließen ihn, sobald die Last oben ist | 447d498, 4b9094b | 447d498, 4b9094b | 447d498, 4b9094b |
| 8 | „Kiste aus dem Bach“, „Käfig im Kanal“, „Sack im Tümpel“: trockener Holzschacht an Land | wie 6 | Wasserstelle mit Steinen (`mode: 'pool'`) | 4b9094b | 4b9094b | 4b9094b |
| 9 | Ausgelöste Fallen und zerschlagene Nester standen unversehrt da | Dinge der Abläufe hatten kein Ende | Trümmer wie bei 1 | b3d60c6 | b3d60c6 | b3d60c6 |
| 10 | Fahnen, die man aufstellen soll, standen schon | kein Zustand „liegt“ | `mark.raise`: liegt, bis man sie aufrichtet | b3d60c6 | b3d60c6 | b3d60c6 |
| 11 | Gegenstand und Text widersprachen sich: Brennholz war eine Kiste, das Zahnrad ein vier Meter hohes Räderwerk, das Holztier eine Urne, die Uhr ein Obelisk, „Kette“ ein Hebel, „Hebel“ ein Seilpoller, „Kohlenkiste“ ein Sarg, „Schlüssel“ eine Kiste | Ersatzmodelle aus der Anfangszeit, Vorgaben des Gebiets ungeprüft übernommen | richtige Modelle (neu: `cogwheel`, Schlüsselbund) oder Text angepasst | 447d498, 4b9094b, 2599cb7 | 447d498, 4b9094b, 2599cb7 | 447d498, 4b9094b, 2599cb7 |
| 12 | Kerzenwände, Pulte, Regale, Steine zeigten der Kamera den Rücken | Drehung des Raums übernommen | `sim/world/quests/facing.ts` wendet Schauseiten zur Kamera | 447d498, 91f5a7f | 447d498, 91f5a7f | 447d498, 91f5a7f |
| 13 | Die Perle blieb in der Muschel, obwohl man sie nahm | wie 1 | Muschel leer | b3d60c6 | b3d60c6 | b3d60c6 |
| 14 | „Glüht noch“ war nicht zu sehen | kein Zustand | Glut, die mit jedem Guss abnimmt (`quench`) | b3d60c6 | b3d60c6 | b3d60c6 |
| 15 | Schnee auf Dingen außerhalb der Frostkrone | Modell immer verschneit | getaute Fassung auch für Ziele | b3d60c6 | b3d60c6 | b3d60c6 |
| 16 | Falsche Käfige und Kisten öffneten sich von selbst | Endzustand galt für alle | nur, wenn jemand nachgesehen hat | ff58465 | ff58465 | ff58465 |
| 17 | Dunkle Stunde: An Riss 2 und 3 lief kein Ablauf. Ein Riss ließ sich schließen, während er noch im Schacht steckte | Nach dem ersten Riss gilt der Auftrag als erfüllt, und das beendete alle Abläufe | Abläufe enden erst, wenn alle Risse zu sind (`sim/world/quests/beats.ts`) | 447d498, 76c3d2d | 447d498, 76c3d2d | 447d498, 76c3d2d |
| 18 | „Ein Gitter sperrt die Kiste ab“, „Heißer Dampf versperrt die Kiste“: Nichts davon war da | Der Text beschrieb etwas, das niemand gebaut hatte | `acts.cover`: Gitter, das im Boden versinkt, oder Dampf, der verfliegt | 2599cb7 | 2599cb7 | 2599cb7 |
| 19 | „Mauer lockern“ an einem Kettenpfeiler, „Stamm lösen“ ohne Seil | eine Vorgabe für alle Sperren | je Sperre das passende Ding: Seil, lose Steine, Kristall, Kette | 4b9094b, 2599cb7 | 4b9094b, 2599cb7 | 4b9094b, 2599cb7 |
| 20 | Lohntruhe dicht an offener Kiste, ihre Ecke steckte darin | zu kleiner Freiraum | so viel Platz, wie die Truhe lang ist | 6544b7f | 6544b7f | 6544b7f |
| 21 | Der große Grabstein stand 0,8 m (als Ziel 1,4 m) vor seinem eigenen Körper, das Licht zum Lesen leuchtete ins Leere; ebenso der Säulenstumpf (0,45 m) | Das gelieferte Modell ist mittig in die Maße des alten gesetzt, die nach einer Seite weiter reichen | `props/imported.ts` rückt beide zurück; alle 100 gelieferten Requisiten nachgemessen | 54b5562 | 54b5562 | 54b5562 |
| 22 | „Die Decke bröckelt“, „Das Dach gibt nach“, „Der Glockenstuhl bricht“: Wassersäulen schossen aus dem Boden. Herabfallende Netze waren Wasser, rutschende Kohlen und Felsen Glut | Vorgabe des Gebiets | je Auftrag das Richtige: Steine, Zapfen, Netze; Kronleuchter, Masten, Statuen und Äste, für die es kein Bild gibt, heißen jetzt Steine | 54b5562 | 54b5562 | 54b5562 |
| 23 | Jagdfallen: Aus Falltür, Käfig und Säule schlug Feuer oder ein Felsbrocken | ein Effekt für alles | Bretter splittern, Schloss schnappt zu, Glut aus dem Ofen (`SPRUNG` in `beats/kit.ts`) | 54b5562 | 54b5562 | 54b5562 |
| 24 | Wäscheleinen und Laternenketten liefen quer durch Ziele | Schmuck des Gebiets lag auf dem Platz des Ziels | Leinen versetzt (`gen/regions`); `tests/quests.lines.test.ts` prüft alle Karten | 897ee68 |
| 25 | Die Lohntruhe stand im Wagen oder im Zugtier | Ihr Platz kannte Wagen nicht | `chestSpot` weicht aus | 6544b7f |
| 26 | „Der Schlot kippt als Brücke“, es fiel aber eine Zugbrücke | ein Modell für alle Brücken in den Aschelanden | Schlot als Brücke (`gateModels.ts`) | 6544b7f |
| 27 | Verschüttete Brunnen waren offen und voll Wasser, der Wüstenbrunnen stand von Anfang an offen | kein Zustand „verschüttet“ | `mark.buried`: Schutthügel, der beim Freilegen verschwindet | 6544b7f, 10a2ff9 |
| 28 | Versprochene Gitter fehlten (Arsenal, Bücher, Gästebuch, Schilde, Farben) | wie 18 | `cover: grate` | 6544b7f, c6a6338 |
| 29 | Uhren waren Obelisken | Ersatzmodell | Sonnenuhr | 2599cb7 |
| 30 | Geöffnete Schatzkisten blieben zu; das Regal mit den Linsen verschwand, statt stehen zu bleiben | Endzustand falsch zugeordnet | `open` und `stays` in `after.ts` | b3d60c6, 91f5a7f |
| 31 | Das „schlafende Publikum“ des Nachtpredigers war er selbst | Der Ablauf legt nur den Gesuchten schlafen | Text: Er schläft über seiner eigenen Predigt ein | 9b3d7df |
| 32 | „Eiswand“ vor einer Ziegelmauer, „Baumstumpf“ aus Dornen | Text und Sperre getrennt gepflegt | Texte an die Sperre angepasst | 9b3d7df |
| 33 | Schneewälle kaum zu sehen; was im Boden steckt, steckte in glattem Boden | Maß und Erdhügel fehlten | größer, dazu Hügel aus Schnee oder Sand (`sunk`) | bc8d9fc |
| 34 | Der Eisschlitten war ein Karren mit Rädern | ein Wagenmodell für alles | Schlitten auf Kufen | 3328f6f |
| 35 | Harzholz unverändert, obwohl man es abschlug | wie 1 | abgehackte Wurzel | dcc8fe4 |
| 36 | Zugedeckte Meiler standen offen | wie 1 | Deckel aus Erde | 415a1ea |
| 37 | Angeheizte Öfen blieben innen dunkel | Das Licht saß nur daneben | Feuer im Ofenloch | 1767f2a |
| 38 | Finns Holzbär und Holzente waren Hunde | ein Modell für alle Spielzeuge | `form`: eigene Modelle | e80f865 |
| 39 | Geputzte Spiegel glänzten nicht | wie 1 | Glanz nach dem Putzen | 10a2ff9 |
| 40 | „Das Schloss glüht“, es glühte nicht | kein Zustand | `cover: heat`: kühlt mit jedem Hebel ab | c6a6338 |
| 41 | Bei der Spurensuche sah das Echte anders aus als das Falsche, man fand es ohne Spur (Kettenwerkstatt, falsche Laternen, Familie Lindner, Gerlinds Fahne, Veits Krug, Jorids Stein) | Ziel und falsche Dinge stehen an zwei Stellen im Text | `acts.target`; ein Test vergleicht beide | 7b0f0d4, 8712b09 |
| 42 | Fischer und Familien warteten unsichtbar hinter dem Laternenpfahl, und es war nur einer | Sie standen genau auf dem Pfahl | zwei je Laterne, neben dem Pfahl | d8f902e |
| 43 | Für das Signalfeuer trug man einen ganzen Holzschuppen fort | `woodpile` ist ein Schuppen | Brennholzstapel | 4dca5a2 |
| 44 | Kutsche, Kupferkiste, Luke, Aushang, Betten, Wasseruhr, Archivlaterne, Kettenkäfig, rutschende Felsen: Wort und Ding verschieden | Texte ohne Blick aufs Bild geschrieben | Wortlaut angepasst | 76c3d2d, 897ee68, 7f27afc, 1dc224c |
| 45 | Flaschenpost war ein Tonkrug | Ersatzmodell | Flasche mit Brief und Korken, echte wie leere | 9df37a3 |
| 46 | „Alle Laternen sind aus“, sie leuchteten weiter, und über Ziel 3 hing eine zweite Leine | Es verschwanden nur Flammen, nicht das leuchtende Glas | Gelöschtes verliert jedes Leuchten; zweite Leine durch Wäsche ersetzt; Test | 82b047c |
| 47 | Möwen-, Krebs-, Pfoten-, Schleif-, Honig-, Harz-, Mehl-, Papier-, Farbspuren und Holzspäne waren Schuhabdrücke | Es gab nur eine Spur | `acts.trace` mit 13 Formen; Test vergleicht Text und Spur | 5d70b82 |
| 48 | Auch Flüchtende hinterließen nur Schuhabdrücke: Vogelscheuche (Stroh), Lampenfresser (Öl), Bestien, Ringfresser (Eisenkrümel), Hauptleute (Rost, Würste, Schleifspur) | eine Spur für alle | `track` je Jagd; Test | abfc274, 5cfb964 |
| 49 | Aufgestemmte Kellerluken blieben zu. Die Tanten „hinter der Tür“ standen davor | wie 1 | offene Tür mit Treppe; die Tanten warten dahinter | 5d2095c |
| 50 | Im Tageslicht (Land im Morgen) verschwand alles Flache: Strohmatten waren weg, vom Käfig blieb ein schwebender Ring | Das Lichtbild gab so viel Helligkeit dazu, dass alles darunter Papierweiß wurde | Fläche und Striche deutlich zurückgenommen, Saum wie bisher; Boden und Matten bleiben lesbar. Der Käfigboden ist weiter blass, siehe Offen | abfc274, bd1d0e7 |
| 51 | Bodo, Egil und Wenzel waren dreimal derselbe kleine Wicht | Für frühere Gegner suchte das Spiel nur `npc_…`, fand nichts, wartete nicht auf ihr Figurenpaket und nahm den Ersatz | `folkModel` und `modelIdOf` kennen auch Gegnerfiguren; Test | 5cfb964 |
| 52 | Wer „unter dem Tuch“ sitzt, stand sichtbar davor | Platz vor statt hinter dem Ziel | hinter dem Tuch und unsichtbar, bis es fällt | 5cfb964, 3644a22 |
| 53 | Rosenstöcke waren zwei Meter breite Baumwurzeln | Ersatzmodell | Rosenstock; auch der Dieb trägt ihn | 5cfb964 |
| 54 | „Tür zur Vorratskammer zugefroren“, es gibt keine Tür; „Spiegel zerbrechen“ an Kristallen | wie 44 | Wortlaut angepasst | 8712b09 |
| 55 | Großen Zielen fehlte der Körper (Schneewall, Kellertür), Eis und Kerzen steckten in ihnen | Ihr Platz war schon vergeben, als sie gesetzt wurden. Gefunden durch die Kartentests nach Fund 33 | mehr freier Raum darum; Eiszapfen richten sich nach der Größe des Ziels | 3a6fd3d, ff06ccc, bd1d0e7 |
| 56 | Der dritte Gefangene kämpfte draußen und saß zugleich im Käfig | Helfer und Gefangener trugen denselben Namen | Helfer heißen Nachbar, Lehrling, Kutscher, Glasbrenner, bester Späher | ab8d4e9 |

## Regeln, die jetzt Tests prüfen

- `tests/quests.after.test.ts`: Jeder Auftrag, bei dem etwas genommen, zerstört oder gelöscht wird, sagt, was bleibt. Für Zerstörtes gibt es Trümmer, Gelöschtes leuchtet nicht, Kiste und Brennholz sehen so aus, Spuren passen zum Text, Echtes gleicht dem Falschen daneben, Abgeholte haben ihre eigene Gestalt, der Dieb trägt die Beute, Schlafende liegen.
- `tests/quests.lines.test.ts`: Keine Leine läuft durch ein Ziel, die Lohntruhe steht frei.
- `tests/quests.hoist.test.ts`: Lasten, Schächte und Wasserstellen.

## Prüfstand

Typprüfung und Build fehlerfrei. Alle Testdateien mit allen Kapiteln (`VITE_ETAPPEN=alle`) gelaufen: 14 738 bestanden. Zwei Fehlschläge bei den Hauptmannsjagden, beide behoben und einzeln nachgeprüft. Ein neuer Stand von `main` lag nicht vor (`659a2e2`).

## Nebenbei

Der Kartenhelfer lag durch die neuen Tabellen 1,1 kB über seiner Grenze (`tests/laden.test.ts`, 185 kB). Spuren, Tore und Endzustände der Ziele kommen jetzt mit dem Teil der Abschnitte (`sim/world/quests/trails.ts`, `gen/parts/map_sections.ts`); die Grenze blieb, wie sie war.

## Offen und nicht geprüft

- **Nicht angesehen:** Haupt- und Zwischenbosse nur am Ende, nicht Angriff für Angriff. Andere Auslosungen (Spurenseite, Platz der falschen Dinge) nur über Tests, nicht im Bild. Zu zweit und auf dem Handy wurde nicht eigens geschaut.
- **Blasen und Staub** verdecken auf manchem Bild „fertig“ das Ziel, weil der Bot gerade zuschlägt. Dort zählen „danach“ und „zuletzt“.
- **Meermann Sönke** (`sea_net`) bleibt nach dem Sieg stehen, bis ihn seine Söhne holen. Das gehört zur Geschichte; ob er danach wirklich verschwindet, ist nicht nachgesehen.
- **Baumstämme im Boot** (`sea_keel`) liegen quer und ragen über den Rand. Das ist für lange Stämme vertretbar und so geblieben.
- **Kerzen im Priel** (`sea_lures`): Bei Flut steht ein Leuchter im flachen Wasser und brennt weiter.
- **Seekarten** (`sea_charts`): Auf dem Pult bleibt ein aufgeschlagenes Buch, nachdem man die Karte eingesteckt hat.
- **Käfige im Tageslicht** (`morning_witness`): Der dunkle Boden eines offenen Käfigs bleibt im hellen Platz blass, weil das Lichtbild alles bis etwa Kniehöhe überdeckt. Weniger Höhe ließe Bodenwellen durch das Licht stechen.
- **Schwierigkeit:** An Riss 2 und 3 der Dunklen Stunde laufen die Abläufe jetzt erst wirklich (Fund 17). Als Ausgleich kommen solange weniger Gegner. Ob das für echte Spieler ausgewogen ist, sagt der Bot nicht.


## Angesehene Aufträge und Ziele

Je Ziel alle Zustände der Tabelle oben. Genannt ist der Ablauf am Ziel; `guard` heißt: Wächter und danach die Auftragsart selbst.

### Wald: 14

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Die verschwundenen Holzfäller (`woods_cutters`) | free | sleepers | lure | winch |
| Mehl für den Hof (`woods_flour`) | salvage | winch | nest | lure |
| Die Wegsteine (`woods_fog`) | traces | clues | bridge | ally |
| Unruhige Gräber (`woods_graves`) | hold | sleepers | clues | nest |
| Graumähne (`woods_greymaw`) | hunt | bridge | lure | duel |
| Kräuter für Maera (`woods_herbs`) | escort | sleepers | nest | clues |
| Der Rabenjäger (`woods_hunter`) | hunt | lure | falling | duel |
| Der verlorene Postsack (`woods_letters`) | traces | ally | sleepers | runner |
| Die Nebelfrau (`woods_piper`) | hunt | clues | sleepers | nest |
| Faule Wurzeln (`woods_roots`) | seals | falling | nest | winch |
| Tallas Späher (`woods_scouts`) | free | levers | falling | ally |
| Der Hohle Hirsch (`woods_stag`) | boss | Bosskampf | – | – |
| Die Dornensiegel (`woods_thorns`) | seals | nest | levers | duel |
| Die gefangenen Fuhrleute (`woods_wagon`) | free | runner | bridge | duel |

### Valtheris: 34

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Der Weg zu uns (`valtheris_ambush`) | seals | sleepers | lure | falling |
| Risse im Aquädukt (`valtheris_aqueduct`) | dark | ally | levers | lure |
| Karhaz’ Banner (`valtheris_banners`) | seals | ally | nest | runner |
| Ein Licht für Verirrte (`valtheris_beacon`) | hold | runner | ally | guard |
| Drei Brüder und ein Esel (`valtheris_brothers`) | free | winch | ally | bridge |
| Ein Lager in der Stadt (`valtheris_camp`) | traces | sleepers | nest | ally |
| Balken für den Hof (`valtheris_carpenters`) | free | winch | levers | ally |
| Die Stadtchronik (`valtheris_chronicle`) | salvage | clues | sleepers | winch |
| Corvins Kasse (`valtheris_corvin`) | traces | clues | runner | lure |
| Der tote Richter (`valtheris_court`) | seals | falling | ally | duel |
| Vierzig Leute vor dem Tor (`valtheris_gate`) | hold | levers | sleepers | guard |
| Der Koloss (`valtheris_giant`) | hunt | bridge | lure | duel |
| Der Nimmersatt (`valtheris_glutton`) | hunt | sleepers | nest | duel |
| Der Gefallene Wächter (`valtheris_guardian`) | boss | Bosskampf | – | – |
| Honig gegen Husten (`valtheris_honey`) | traces | runner | clues | swarm |
| Der Kerkermeister (`valtheris_jailer`) | hunt | levers | ally | duel |
| Ritter ohne Schlaf (`valtheris_knights`) | seals | sleepers | duel | levers |
| Ein Portal am Marktplatz (`valtheris_market`) | hold | clues | winch | guard |
| Steine für die Hofmauer (`valtheris_masons`) | free | falling | levers | bridge |
| Drei vergessene Namen (`valtheris_names`) | traces | sleepers | clues | duel |
| Erz für Brannoc (`valtheris_ore`) | traces | lure | falling | winch |
| Der Wilderer (`valtheris_poacher`) | hunt | ally | sleepers | duel |
| Post für den Hof (`valtheris_post`) | traces | falling | sleepers | winch |
| Buchstaben aus Blei (`valtheris_printers`) | escort | runner | lure | winch |
| Risse im Boden (`valtheris_rifts`) | dark | nest | falling | duel |
| Die Torsiegel (`valtheris_seals`) | seals | levers | falling | duel |
| Schilde für den Sandplatz (`valtheris_shields`) | salvage | levers | lure | duel |
| Seife für alle (`valtheris_soap`) | salvage | levers | clues | duel |
| Die letzte Vorstellung (`valtheris_theatre`) | hunt | falling | clues | levers |
| Brannoc sucht Werkzeug (`valtheris_tools`) | escort | lure | nest | duel |
| Elf Kinder, ein Holzpferd (`valtheris_toys`) | traces | sleepers | bridge | nest |
| Corvins Kundschaft (`valtheris_traders`) | free | clues | runner | lure |
| Die Mauerhauptfrau (`valtheris_wall`) | hunt | falling | levers | duel |
| Ein sehr alter Jahrgang (`valtheris_wine`) | salvage | winch | runner | sleepers |

### Heiligtum: 34

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Altäre in der Tiefe (`sanctum_altars`) | seals | nest | sleepers | whirl |
| Die drei Glocken (`sanctum_bells`) | seals | levers | nest | falling |
| Schwarzes Wasser (`sanctum_blackwater`) | dark | nest | guard | duel |
| Decken für die Neuen (`sanctum_blankets`) | salvage | runner | sleepers | winch |
| Corvins Lieferung (`sanctum_boat`) | hold | runner | nest | guard |
| Drei Bücher über Wasser (`sanctum_books`) | traces | sleepers | falling | runner |
| Der rote Schal (`sanctum_brother`) | escort | clues | sleepers | guard |
| Der Duft von frischem Brot (`sanctum_cook`) | hunt | levers | bridge | lure |
| Ein Dach für die Schmiede (`sanctum_copper`) | salvage | winch | falling | lure |
| Eiskalte Kristalle (`sanctum_crystals`) | seals | falling | lure | duel |
| Der Fährmann (`sanctum_ferryman`) | hunt | lure | bridge | flood |
| Das leere Boot (`sanctum_fishers`) | free | lure | winch | ally |
| Der Totengräber (`sanctum_gravedigger`) | hunt | clues | nest | duel |
| Der falsche Priester (`sanctum_liar`) | hunt | ally | clues | duel |
| Gefahr am Marktplatz (`sanctum_market`) | seals | nest | falling | lure |
| Nur kurz Pilze sammeln (`sanctum_mushrooms`) | free | clues | sleepers | spores |
| Elins Hefte (`sanctum_notebooks`) | salvage | sleepers | clues | runner |
| Das Ertrunkene Orakel (`sanctum_oracle`) | boss | Bosskampf | – | – |
| Die Orgel, die nie schläft (`sanctum_organ`) | seals | clues | winch | flood |
| Ysoldes Zeichner (`sanctum_painters`) | free | clues | duel | levers |
| Verkauft ist verkauft (`sanctum_pearls`) | traces | clues | runner | whirl |
| Sie wollten nur beten (`sanctum_pilgrims`) | free | sleepers | flood | runner |
| Der Oberpriester (`sanctum_priest`) | hunt | lure | levers | duel |
| Harz für das Boot (`sanctum_resin`) | traces | nest | clues | duel |
| Salz für den Winter (`sanctum_salt`) | hold | ally | falling | guard |
| Drei Feuer für die Boote (`sanctum_seamarks`) | escort | lure | flood | duel |
| Der Muschelriese (`sanctum_shell`) | hunt | sleepers | falling | whirl |
| Die alten Schleusen (`sanctum_sluices`) | traces | winch | flood | bridge |
| Der gemalte Himmel (`sanctum_stars`) | dark | levers | lure | falling |
| Tallas alte Schüler (`sanctum_talla`) | traces | duel | lure | ally |
| Ysoldes großer Ausflug (`sanctum_visit`) | escort | levers | sleepers | falling |
| Wasser für die Toten (`sanctum_water`) | traces | sleepers | falling | guard |
| Ein Paar für die Kapelle (`sanctum_wedding`) | free | ally | runner | duel |
| Corvin zählt nach (`sanctum_wells`) | escort | clues | whirl | nest |

### Aschelande: 34

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Schwerter für die Toten (`ash_arsenal`) | seals | levers | duel | nest |
| Verbände für Maera (`ash_bandages`) | traces | sleepers | clues | duel |
| Maera geht mit (`ash_blessing`) | escort | sleepers | clues | ally |
| Eine Mauer zu viel (`ash_bricks`) | seals | ore_cart | quench | nest |
| Der Glutrufer (`ash_caller`) | hunt | clues | falling | duel |
| Corvins Karawane (`ash_caravan`) | dark | lure | levers | ally |
| Wein für die Wunden (`ash_cellar`) | salvage | nest | winch | clues |
| Keine Kohle mehr (`ash_colliers`) | free | levers | falling | nest |
| Salbe gegen Brandwunden (`ash_corals`) | traces | nest | flood | clues |
| Die Boten in der Asche (`ash_couriers`) | free | sleepers | ally | winch |
| Die dunkle Stunde (`ash_dark`) | dark | nest | falling | duel |
| Die Schmiedefeuer (`ash_fires`) | traces | levers | quench | duel |
| Brannocs alte Freunde (`ash_friends`) | free | ally | winch | falling |
| Der Schlackenriese (`ash_giant`) | hunt | ore_cart | falling | duel |
| Glas für die Laternen (`ash_glass`) | traces | sleepers | falling | runner |
| Die Glassucher (`ash_glaziers`) | free | ally | clues | lure |
| Der Hammer des Urgroßvaters (`ash_hammer`) | traces | clues | levers | guard |
| Der Hofnarr (`ash_jester`) | hunt | runner | clues | levers |
| Fürst Karhaz (`ash_karhaz`) | boss | Bosskampf | – | – |
| Die glühenden Kettenglieder (`ash_links`) | seals | winch | quench | falling |
| Der Netzfischer (`ash_netman`) | hunt | falling | runner | lure |
| Der vergessene Lohn (`ash_pay`) | salvage | levers | lure | ore_cart |
| Die roten Steine (`ash_runes`) | seals | levers | clues | nest |
| Die Salzsieder (`ash_salt`) | free | winch | falling | sleepers |
| Der alte Bauernhof (`ash_siblings`) | free | sleepers | runner | nest |
| Ein Feuer für die Verirrten (`ash_signal`) | hold | sleepers | runner | guard |
| Linns Schlitten (`ash_sled`) | salvage | clues | runner | falling |
| Der Kettenschmied (`ash_smith`) | hunt | lure | levers | duel |
| Das große Fernrohr (`ash_telescope`) | hold | levers | falling | guard |
| Corvins Schatzkarte (`ash_treasure`) | escort | clues | bridge | duel |
| Rostzahn (`ash_tusk`) | hunt | falling | bridge | lure |
| Die Seelen in den Urnen (`ash_urns`) | seals | clues | nest | ally |
| Die Ascheschlote (`ash_vents`) | seals | falling | lure | bridge |
| Die verschütteten Brunnen (`ash_wells`) | traces | clues | winch | nest |

### Zitadelle: 33

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Gebete um die Nacht (`cit_altars`) | seals | sleepers | clues | ally |
| Die Anker der Kette (`cit_anchors`) | seals | lure | levers | bridge |
| Die Musik ist weg (`cit_band`) | free | sleepers | ally | lure |
| Ein Zeichen für das Tal (`cit_beacon`) | hold | falling | runner | guard |
| Die Aschebestie (`cit_beast`) | hunt | sleepers | lure | duel |
| Decken für alle (`cit_blankets`) | salvage | sleepers | runner | lure |
| Brot für den Hof (`cit_bread`) | hold | clues | lure | guard |
| Hochzeit im Irrgarten (`cit_bride`) | escort | bridge | nest | ally |
| Zwölf nach fünf (`cit_clocks`) | traces | levers | clues | nest |
| Die heißeste Kohle (`cit_coal`) | traces | falling | runner | lure |
| Bilder für Ysoldes Buch (`cit_crest`) | traces | levers | duel | runner |
| Die dunklen Kristalle (`cit_crystals`) | seals | falling | clues | nest |
| Die dunkelste Stunde (`cit_dark`) | dark | nest | falling | duel |
| Das Dienstbuch der Sonnenhüter (`cit_diary`) | escort | clues | sleepers | lure |
| Drei Taucher (`cit_divers`) | free | levers | winch | flood |
| Risse im Wald (`cit_forest`) | seals | bridge | nest | duel |
| Das Tor der Splitter (`cit_gate`) | hold | levers | winch | guard |
| Das Herz der Eclipse (`cit_heart`) | boss | Bosskampf | – | – |
| Schon wieder die Boten (`cit_heralds`) | free | sleepers | winch | duel |
| Eisen aus der Kette (`cit_iron`) | traces | falling | winch | duel |
| Der Schwarze Ritter (`cit_knight`) | hunt | ally | falling | duel |
| Reesas Laternen (`cit_lanterns`) | traces | ally | sleepers | falling |
| Der Kettenmeister (`cit_master`) | hunt | lure | bridge | duel |
| Der Spiegelsaal (`cit_mirrors`) | dark | clues | levers | lure |
| Drei wollen nicht mehr (`cit_novices`) | free | lure | falling | bridge |
| Gift für unseren Brunnen (`cit_poison`) | seals | runner | lure | nest |
| Der Nachtprediger (`cit_preacher`) | hunt | sleepers | clues | duel |
| Der Schleicher (`cit_prowler`) | hunt | clues | runner | duel |
| Die falsche Talla (`cit_puppets`) | hunt | levers | nest | clues |
| Saatgut für morgen (`cit_seeds`) | salvage | nest | winch | runner |
| Ein Fernrohr für Ysolde (`cit_telescope`) | salvage | winch | clues | falling |
| Die Winden im Nordturm (`cit_tower`) | free | winch | falling | levers |
| Zweihundert Eheringe (`cit_treasure`) | escort | levers | runner | duel |

### Frostkrone: 16

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Schellen für den Schlitten (`frost_bells`) | traces | clues | sleepers | duel |
| Nacht über dem Pass (`frost_dark`) | dark | falling | nest | thaw |
| Edda, die Amme (`frost_edda`) | boss | Bosskampf | – | – |
| Fahnen im Schnee (`frost_flags`) | traces | sleepers | runner | winch |
| Der Torwächter (`frost_gate`) | hunt | clues | levers | duel |
| Der Brückenriese (`frost_giant`) | hunt | falling | bridge | duel |
| Das Burgbuch (`frost_guestbook`) | escort | sleepers | thaw | levers |
| Schon wieder dieselben drei (`frost_heralds`) | free | runner | winch | thaw |
| Eis für den Sommer (`frost_ice`) | salvage | clues | falling | lure |
| Der Mann mit der Schaufel (`frost_pass`) | seals | thaw | lure | guard |
| Holz, das im Schnee brennt (`frost_resin`) | traces | falling | lure | duel |
| Ein Feuer für die Schaufler (`frost_shovels`) | hold | runner | thaw | guard |
| Der Schlitten kommt an (`frost_sled`) | sled | falling | winch | duel |
| Suppe bergauf (`frost_soup`) | sled | ally | nest | sleepers |
| Warme Füße (`frost_stones`) | salvage | quench | winch | ore_cart |
| Linns Sachen (`frost_things`) | salvage | ally | thaw | runner |

### Türen (Nebenorte): 16

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Wer löscht hier das Licht? (`doors_archive`) | door | nest | levers | ally |
| Der gestohlene Ofen (`doors_bath`) | door | flood | clues | duel |
| Wo jemand zurückklopft (`doors_belfry`) | door | falling | duel | winch |
| Kein Boot verlässt den Steg (`doors_boathouse`) | door | whirl | runner | bridge |
| Umzug mit Büchern (`doors_books`) | salvage | levers | nest | falling |
| Kein Feierabend (`doors_chainforge`) | door | ore_cart | quench | lure |
| Der Brennholzeintreiber (`doors_collector`) | hunt | clues | lure | duel |
| Zum vierten Mal dieselben drei (`doors_couriers`) | free | whirl | winch | runner |
| Der alte Sauerteig (`doors_dough`) | escort | spores | sleepers | swarm |
| Wo Rauch ist (`doors_kiln`) | door | nest | falling | levers |
| Ragnas elf Glieder (`doors_links`) | seals | quench | falling | ore_cart |
| Die geschwärzte Zeile (`doors_lodge`) | door | lure | sleepers | duel |
| Licht in der Mühle (`doors_mill`) | door | clues | runner | winch |
| Die Nacht im Färberviertel (`doors_night`) | dark | clues | winch | nest |
| Heißes Wasser für alle (`doors_stove`) | hold | flood | runner | guard |
| Finns Holztiere (`doors_toys`) | traces | sleepers | clues | runner |

### Lichtwüste: 16

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Reste der Kette (`sands_chains`) | seals | relay | nest | quench |
| Drei Farben für Jorid (`sands_colors`) | traces | levers | clues | falling |
| Dunkler als dunkel (`sands_dark`) | dark | nest | falling | clues |
| Griffe für die Kurbeln (`sands_handles`) | salvage | swarm | winch | lure |
| Die Lampenmacher (`sands_lampers`) | free | winch | levers | duel |
| Nesrins Lampen (`sands_lamps`) | salvage | nest | clues | shade |
| Der letzte Hauptmann (`sands_marshal`) | seals | lure | bridge | guard |
| Die drei großen Spiegel (`sands_mirrors`) | light | winch | duel | relay |
| Der Lampenfresser (`sands_moth`) | hunt | lure | clues | duel |
| Nesrin, die Lichtwärterin (`sands_nesrin`) | boss | Bosskampf | – | – |
| Tarik putzt Spiegel (`sands_polish`) | escort | winch | shade | lure |
| Pulver für blinde Spiegel (`sands_polishing`) | traces | flood | whirl | clues |
| Die Händler ohne Lampe (`sands_traders`) | free | clues | bridge | sleepers |
| Kasimirs Spur (`sands_trail`) | traces | sleepers | shade | runner |
| Licht für sieben Dörfer (`sands_village`) | light | guard | clues | nest |
| Wasser für die Reisenden (`sands_well`) | hold | runner | sleepers | guard |

### Himmelskette: 13

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Pause ist Pflicht (`chain_break`) | hold | runner | falling | guard |
| Drei, die Feierabend wollten (`chain_crew`) | free | levers | sleepers | winch |
| Der Mann mit dem Zettel (`chain_foreman`) | hunt | sleepers | nest | duel |
| Die Schmiedin am Amboss (`chain_frauke`) | seals | levers | falling | guard |
| Brannoc steigt hinauf (`chain_home`) | escort | sleepers | duel | winch |
| Laternen für ganz oben (`chain_lanterns`) | traces | falling | ally | levers |
| Nicht zugestellt (`chain_letters`) | salvage | clues | bridge | ally |
| Arnulf am großen Nagel (`chain_nail`) | boss | Bosskampf | – | – |
| Hinter dem Mondschein (`chain_night`) | dark | clues | nest | falling |
| Goldene Nieten (`chain_rivets`) | salvage | ore_cart | winch | runner |
| Wer flickt da oben? (`chain_tracks`) | traces | lure | runner | quench |
| So breit ist kein Fluss (`chain_workshop`) | escort | nest | clues | bridge |
| Der Ringfresser (`chain_worm`) | hunt | bridge | lure | duel |

### Nebelmeer: 17

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Schon ausgepreist (`sea_amber`) | salvage | nest | lure | clues |
| Das dritte Feuer (`sea_beacon`) | hold | clues | fog | guard |
| Die Nebelglocken (`sea_bells`) | seals | levers | falling | guard |
| Flaschenpost (`sea_bottles`) | traces | clues | tilt | runner |
| Wohin das Wasser fließt (`sea_charts`) | traces | flood | clues | whirl |
| Der alte Zwicker (`sea_crab`) | hunt | lure | falling | duel |
| Nacht über dem Riff (`sea_dark`) | dark | nest | fog | falling |
| Einmal nicht nur Hering (`sea_dill`) | escort | guard | nest | sleepers |
| Umzug mit Hühnern (`sea_families`) | pilot | ally | runner | sleepers |
| Elskes Herzen (`sea_hearts`) | traces | tilt | clues | winch |
| Holz für die Heimfahrt (`sea_keel`) | salvage | tilt | winch | runner |
| Falsche Laternen (`sea_lures`) | seals | clues | fog | lure |
| Onnos Neffen (`sea_nephews`) | free | winch | sleepers | lure |
| Der Netzmeister (`sea_net`) | hunt | lure | bridge | nest |
| Lichter im Nebel (`sea_pilot`) | pilot | clues | winch | fog |
| Kapitänin Runa (`sea_runa`) | boss | Bosskampf | – | – |
| Stoff für neue Segel (`sea_sailmakers`) | free | levers | sleepers | bridge |

### Unterstadt: 16

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Fledermäuse in den Glocken (`cellar_bats`) | seals | nest | hush | levers |
| Der Balkendieb (`cellar_beams`) | hunt | falling | bridge | duel |
| Wer hat die Essensglocke? (`cellar_bell`) | hunt | sleepers | lure | duel |
| Der lauteste Mann der Stadt (`cellar_crier`) | seals | winch | lure | guard |
| Wo keine Kerze brennt (`cellar_dark`) | dark | nest | falling | levers |
| Besuch für Familie Lindner (`cellar_family`) | bell | clues | runner | duel |
| Akten, Akten, Akten (`cellar_files`) | salvage | levers | nest | sleepers |
| Frische Luft (`cellar_hatches`) | traces | lure | winch | clues |
| Drei Türen quietschen (`cellar_hinges`) | traces | nest | hush | runner |
| Dreimal kurz (`cellar_knocks`) | traces | clues | sleepers | hush |
| Urgroßvaters Schlösser (`cellar_locks`) | escort | levers | rush | winch |
| Moos unter den Sohlen (`cellar_moss`) | salvage | sleepers | spores | winch |
| Osric, der Ratsherr (`cellar_osric`) | boss | Bosskampf | – | – |
| Frisches Brot (`cellar_oven`) | hold | runner | rush | guard |
| Dreimal dieselbe Karte (`cellar_seekers`) | free | falling | clues | winch |
| Alle an die Hand (`cellar_walk`) | bell | sleepers | bridge | ally |

### Land im Morgen: 16

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Albrecht, der Haushofmeister (`morning_albrecht`) | boss | Bosskampf | – | – |
| Äpfel für alle (`morning_apples`) | salvage | swarm | levers | runner |
| Ein Feuer auf dem Hügel (`morning_beacon`) | hold | nest | winch | guard |
| Die Morgenglocke (`morning_bell`) | hold | bridge | lure | guard |
| Wer läutet da die ganze Nacht? (`morning_bells`) | seals | lure | levers | daybreak |
| Drei Stellen ohne Morgen (`morning_dark`) | dark | nest | lull | falling |
| Das Glas für Linns Zimmer (`morning_glass`) | salvage | quench | falling | winch |
| Linns Laterne geht nach Hause (`morning_lantern`) | dawn | lull | daybreak | duel |
| Zweihundertzwölf Tücher (`morning_looms`) | seals | levers | lull | guard |
| Die Namen auf den Steinen (`morning_names`) | traces | levers | clues | ally |
| Maera schläft aus (`morning_nap`) | escort | clues | sleepers | lull |
| Rosen für den Garten (`morning_roses`) | traces | spores | nest | runner |
| Die Vogelscheuche läuft weg (`morning_scarecrow`) | hunt | lure | falling | duel |
| Drei, die nicht schlafen können (`morning_sleepless`) | dawn | winch | runner | sleepers |
| Wohin gehen sie alle? (`morning_trail`) | traces | sleepers | clues | daybreak |
| Drei, die sich erinnern (`morning_witness`) | free | runner | nest | winch |

### Hauptmannsjagden: 12

| Auftrag | Art | Ziel 1 | Ziel 2 | Ziel 3 |
|---|---|---|---|---|
| Jubeln auf Befehl (`hunt_banner`) | captain | clues | bridge | falling |
| Der Stärkste von allen (`hunt_chainer`) | captain | ore_cart | winch | falling |
| Zweitausend im Takt (`hunt_drummer`) | captain | nest | lure | levers |
| Drei Boote im Weg (`hunt_ferryman`) | captain | flood | whirl | lure |
| Der Mann mit den Hunden (`hunt_houndmaster`) | captain | sleepers | levers | lure |
| Dorthin, wo ich damals stand (`hunt_last`) | escort | clues | winch | duel |
| Vorsicht. Wirklich. (`hunt_powder`) | captain | falling | bridge | lure |
| Angeblich leer (`hunt_quarter`) | captain | thaw | winch | lure |
| Ein Tor als Schild (`hunt_shield`) | captain | winch | lure | levers |
| Der Doktor lässt niemanden schlafen (`hunt_surgeon`) | captain | clues | levers | spores |
| Wer lügt am schönsten? (`hunt_twins`) | captain | ally | bridge | levers |
| Ein Auge über allem (`hunt_watcher`) | captain | runner | bridge | falling |
