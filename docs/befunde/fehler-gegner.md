# Fehlersuche: Gegner und Hauptleute

Bereich: alle 57 normalen Gegner und die elf Hauptleute. Auftrag: `fehlersuche-auftrag.md`. Die beiden Tabellen sind aus dem Code erzeugt, es fehlt also keine Figur und keine Fähigkeit.

**Nachgeprüft** heißt: Dieselbe Session hat Bild oder Messung nach der Änderung wiederholt. Den Haken einer zweiten Session (Regel 5) trägt noch keine Zeile.

## Womit geprüft

| Kürzel | Was |
|---|---|
| B | Bögen der Prüfseite, vier Seiten, jede Fähigkeit an fünf Zeitpunkten ums Auslösen, dazu Taumeln und Tod |
| G | Bögen für Gang, Lauf, Erscheinen, Taumeln und Tod, je fünf Zeitpunkte von zwei Seiten; Hauptleute auch Auftritt und Phasenwechsel |
| S | Stufen Mittel und Niedrig in der Reihe, dazu der Kopf groß von fünf Seiten in Hoch |
| L | Im laufenden Spiel (Valtheris, Spielkamera, Mittel): jede Fähigkeit spät im Ausholen und beim Treffer, Hauptleute in beiden Phasen, 295 Szenen |
| M | Messung in der Simulation: Held auf einem Raster von Plätzen, wann angesagt, wann getroffen (`tests/ai.flaechen.test.ts`) |
| W | Wege auf echten Karten: elf Gebiete, je drei Startwerte, 54 bis 126 Wege je Gebiet; dazu `tests/ai.nav.test.ts` |

## Gefunden und behoben

| Nr. | Was | Ursache | Behoben |
|---|---|---|---|
| G1 | Laden, Schild und Spiegel fuhren beim Bücken und Zuschlagen durch die Beine | Die Haltung kannte die Breite des Schilds nicht | `anim/shield.ts` hält ihn vor den Beinen; der Laden schlägt mit der Unterkante vorn auf (99ecaaa, 0e3e66e). 60 Läufe mit zufälligem Beginn: Schild höchstens 0,146 unter dem Boden (Grenze 0,17), Laden steckt höchstens zu 3 % der Zeit (Grenze 60 %) |
| G2 | Wärmedieb: dunkler Schlitz im Umhang | Das dunkle Unterkleid stößt beim Zurücklehnen durch | Es trägt dort die Farbe des Umhangs |
| G3 | Schellenträger: braune und dunkle Flecken im Überwurf, auch im Lauf | Gewichte beider Schichten verschieden, dazu eingebackener Schatten der unteren | Gewichte angeglichen, Farbe und Schatten der unteren Schicht angepasst (0f1ba53) |
| G4 | Schanzgräber: Pfähle durch die Schulterplatten | Die Pfähle hingen an den Armen | Sie hängen an der Brust (605f285, 5fccae1); ein Splitter an der linken Kappe ist weg |
| G5 | Prielaal: beiger Fleck auf dem Rücken | Füllkörper ganz in Bauchfarbe ragte heraus | Unten Bauch, oben Rücken, unter der Haut (605f285) |
| G6 | Verfluchter Ritter, Kettenwerfer: violette Kleckse | Farbreste der Vorlage | Umgefärbt (605f285, 3931bd4); alle Gegnerdateien nach demselben Ton durchsucht, sonst nirgends störend |
| G7 | Nebelhexe: Riss im Rock wirkte wie ein Loch | Heller Unterrock hinter dem Spalt | In der Rockfarbe (605f285) |
| G8 | Warnflächen länger, kürzer, schmaler oder später als der Treffer | Von Hand gesetzte Maße | Aus der gemessenen Reichweite gesetzt, Test für alle Fähigkeiten (85e34b6). Auf dem alten Stand schlagen 34 Fälle fehl |
| G9 | Krabbe traf nur 4 von 7 m, Möwe doppelt und mit Lücken | Einzelne Treffer statt eines Laufs | Beide laufen über `chargeTick` (85e34b6) |
| G10 | Kettenwerfer und Sturmmöwe warteten endlos hinter Ecken | Sie kreisten auf 6 m, herumgelaufen wird erst unter 5 m | Beide gehen ohne Sicht näher heran, Test je Fall (cc04bd4, f3f4d3f) |
| G11 | Ein verschwundener Gegner blieb als Geist stehen, solange die Figur eines neuen noch lud | `stage.ts` verglich die Zahl der Figuren mit der Zahl der Akteure; die war zufällig gleich | Zählt jetzt, wer wirklich eine Figur hat; Test in `figures.late.test.ts` (0e3e66e) |
| G12 | Nachgebesserte Modelldateien verloren harte Kanten und Innenseiten | `nachbessern.mjs` legte Punkte verschiedener Richtung zusammen und verwarf Innenseiten | Punkte bleiben getrennt; Hinweis auf `rueckseiten.mjs` im Kopf des Werkzeugs; sechs Dateien neu erzeugt (3931bd4) |
| G13 | Bilder der fünf Zwischengegner veraltet, Rabe und Spieß angeschnitten | Vor dem Modelltausch aufgenommen | Neu aufgenommen (8284864); mehr Bilder liegen nicht in `public/gegner` |

G12 betraf auch frühere Läufe von `nachbessern.mjs`. Ob andere Figuren dadurch weichere Kanten haben, ist nicht geprüft, siehe „Für andere Bereiche“.

![Behobene Figuren nach der Änderung](fehler-gegner-figuren.jpg)

![Warnflächen im laufenden Spiel, je spät im Ausholen und beim Treffer](fehler-gegner-flaechen.jpg)

## Figuren

| Figur | Geprüft womit | Befund | Behoben in | Nachgeprüft |
|---|---|---|---|---|
| `anchor_hauler` Ankerträger | B, G, S, L, W | kein Fund | – | – |
| `ash_shaman` Aschenschamane | B, G, S, L, W | kein Fund | – | – |
| `beam_carrier` Balkenträger | B, G, S, L, W | kein Fund | – | – |
| `bell_bearer` Schellenträger | B, G, S, L, W | G3 braune und dunkle Flecken im Überwurf beim Bücken und Laufen | 99ecaaa, 0f1ba53, 3931bd4 | Bild |
| `bell_footman` Glockendiener | B, G, S, L, W | kein Fund | – | – |
| `candle_snuffer` Kerzenlöscher | B, G, S, L, W | kein Fund | – | – |
| `cap_banner` Gerlind, die Fahnenträgerin | B, G, S, L, W | kein Fund | – | – |
| `cap_chainer` Bodo, der Kettenknecht | B, G, S, L, W | kein Fund | – | – |
| `cap_drummer` Tjark, der Trommler | B, G, S, L, W | kein Fund | – | – |
| `cap_ferryman` Imke, die Flößerin | B, G, S, L, W | kein Fund | – | – |
| `cap_houndmaster` Rurik, der Hundeführer | B, G, S, L, W | kein Fund | – | – |
| `cap_powder` Alma, die Sprengmeisterin | B, G, S, L, W | kein Fund | – | – |
| `cap_quarter` Ottmar, der Quartiermeister | B, G, S, L, W | kein Fund | – | – |
| `cap_shield` Baldur, der Schildherr | B, G, S, L, W | kein Fund | – | – |
| `cap_surgeon` Doktor Veit, der Feldscher | B, G, S, L, W | kein Fund | – | – |
| `cap_twins` Hanno, der Doppelgänger | B, G, S, L, W | kein Fund | – | – |
| `cap_watcher` Selma, die Turmwache | B, G, S, L, W | kein Fund | – | – |
| `cave_bat` Stollenfledermaus | B, G, S, L, W | kein Fund | – | – |
| `cellar_dweller` Kellerbewohner | B, G, S, L, W | kein Fund | – | – |
| `colossus` Koloss | B, G, S, L, W | kein Fund | – | – |
| `creek_eel` Prielaal | B, G, S, L, W | G5 beiger Fleck auf Rücken und Flanke | 605f285 | Bild |
| `crown_archer` Zinnenwache | B, G, S, L, W | kein Fund | – | – |
| `cursed_knight` Verfluchter Ritter | B, G, S, L, W | G6 violette Kleckse im Schurz (offen aus figuren-gegner.md) | 605f285, 3931bd4 | Bild |
| `drowned` Ertrunkener | B, G, S, L, W | kein Fund | – | – |
| `dune_walker` Wüstengänger | B, G, S, L, W | kein Fund | – | – |
| `eclipse_acolyte` Eclipse-Akolyth | B, G, S, L, W | kein Fund | – | – |
| `ember_fiend` Glutteufel | B, G, S, L, W | kein Fund | – | – |
| `fog_singer` Nebelsängerin | B, G, S, L, W | kein Fund | – | – |
| `frost_weaver` Frostweberin | B, G, S, L, W | kein Fund | – | – |
| `glacier` Eisriese | B, G, S, L, W | kein Fund | – | – |
| `glass_beetle` Glaskäfer | B, G, S, L, W | kein Fund | – | – |
| `ice_hound` Schlittenhund | B, G, S, L, W | kein Fund | – | – |
| `lamp_moth` Lichtmotte | B, G, S, L, W | kein Fund | – | – |
| `link_crawler` Kettenwurm | B, G, S, L, W | kein Fund | – | – |
| `link_mender` Flickgeselle | B, G, S, L, W | kein Fund | – | – |
| `lost` Verlorener | B, G, S, L, W | kein Fund | – | – |
| `lure_fisher` Irrlichtfischer | B, G, S, L, W | kein Fund | – | – |
| `mirror_bearer` Spiegelträger | B, G, S, L, W | G1 Spiegel fuhr beim Bücken durch die Beine | 99ecaaa | Bild |
| `mist_witch` Nebelhexe | B, G, S, L, W | G7 Riss im Rock wirkte wie ein Loch (offen aus figuren-gegner.md) | 605f285, 3931bd4 | Bild |
| `night_moth` Nachtfalter | B, G, S, L, W | kein Fund | – | – |
| `oil_carrier` Ölträger | B, G, S, L, W | kein Fund | – | – |
| `rime_walker` Schneegänger | B, G, S, L, W | kein Fund | – | – |
| `ruin_archer` Ruinenschütze | B, G, S, L, W | kein Fund | – | – |
| `sand_jackal` Sandschakal | B, G, S, L, W | kein Fund | – | – |
| `scarecrow` Vogelscheuche | B, G, S, L, W | kein Fund | – | – |
| `shadeling` Schattling | B, G, S, L, W | kein Fund | – | – |
| `shadow_hunter` Schattenjäger | B, G, S, L, W | kein Fund | – | – |
| `shell_crab` Panzerkrabbe | B, G, S, L, W | kein Fund | – | – |
| `shutter_guard` Ladenträger | B, G, S, L, W | G1 Laden fuhr beim Zuschlagen durch die Beine | 99ecaaa | Bild |
| `snow_lurker` Schneegräber | B, G, S, L, W | kein Fund | – | – |
| `sol_crossbow` Armbrustschütze | B, G, S, L, W | kein Fund | – | – |
| `sol_drum` Trommlerin | B, G, S, L, W | kein Fund | – | – |
| `sol_hook` Kettenwerfer | B, G, S, L, W | G6 violette Kleckse auf Ärmel und Wappenrock; G10 wartete endlos hinter Ecken | 3931bd4, cc04bd4, f3f4d3f | Bild, Test |
| `sol_medic` Feldhelfer | B, G, S, L, W | kein Fund | – | – |
| `sol_pike` Pikenier | B, G, S, L, W | kein Fund | – | – |
| `sol_sapper` Schanzgräber | B, G, S, L, W | G4 Pfähle stießen durch die Schulterplatten | 605f285, 3931bd4, 5fccae1 | Bild |
| `sol_shield` Schildknecht | B, G, S, L, W | G1 Schild fuhr beim Bücken durch die Beine | 99ecaaa | Bild |
| `soul_eater` Seelenfresser | B, G, S, L, W | kein Fund | – | – |
| `storm_gull` Sturmmöwe | B, G, S, L, W | G10 kreiste endlos hinter Ecken | cc04bd4 | Bild, Test |
| `thorn_beast` Dornenbestie | B, G, S, L, W | kein Fund | – | – |
| `tide_priest` Gezeitenpriester | B, G, S, L, W | kein Fund | – | – |
| `tomb_guard` Gruftwächter | B, G, S, L, W | kein Fund | – | – |
| `tunnel_digger` Stollengräber | B, G, S, L, W | kein Fund | – | – |
| `veil_walker` Tuchgänger | B, G, S, L, W | kein Fund | – | – |
| `wall_listener` Horcherin | B, G, S, L, W | kein Fund | – | – |
| `war_hound` Kriegshund | B, G, S, L, W | kein Fund | – | – |
| `warmth_thief` Wärmedieb | B, G, S, L, W | G2 dunkler Schlitz im Umhang beim Zurücklehnen | 99ecaaa, 3931bd4 | Bild |
| `wreck_sailor` Ertrunkener Matrose | B, G, S, L, W | kein Fund | – | – |

## Fähigkeiten

Ansage und Treffer nach dem Stand im Code, Längen in m. „Keine“ heißt: Die Fähigkeit trifft nicht selbst, wirkt über ein sichtbares Geschoss oder über eine Zone, die sich mit ihrer eigenen Form ankündigt.

| Fähigkeit | Figur | Ausholen (s) | Warnfläche | Treffer nach dem Auslösen (s) | Geprüft | Befund (alter Wert) | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|---|---|---|
| `ah_throw` Anker werfen | Ankerträger | 1,15 | keine | – | B, L, M | kein Fund | – | – |
| `ah_slam` Ankerschlag | Ankerträger | 1,15 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | – |
| `ah_sweep` Kette schwingen | Ankerträger | 0,95 | Kegel 4,5 m, 2,7 | 0 | B, L, M | kein Fund | – | – |
| `ah_drag` Anker heranreißen | Ankerträger | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `as_rally` Aschetanz | Aschenschamane | 1,1 | keine | – | B, L, M | kein Fund | – | – |
| `as_pool` Glutkreis | Aschenschamane | 0,55 | keine | – | B, L, M | kein Fund | – | – |
| `as_embers` Glutfächer | Aschenschamane | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `bc_ram` Die Decke bebt | Balkenträger | 1,2 | Kreis 2,8 | 0 | B, L, M | kein Fund | – | – |
| `bc_sweep` Balken schwingen | Balkenträger | 1,05 | Kegel 5,2 m, 3 | 0 | B, L, M | kein Fund | – | – |
| `bc_hurl` Mauerbrocken | Balkenträger | 1,15 | Bahn 16,3×1,8 | – | B, L, M | G8 Fläche zu kurz (13) | 85e34b6 | Messung, Bild |
| `bb_toll` Sturmgeläut | Schellenträger | 1,1 | keine | – | B, L, M | G8 erster Ring zu früh scharf (0,4 s) | 85e34b6 | Messung, Bild |
| `bb_yoke` Jochstoß | Schellenträger | 0,5 | Kegel 2,4 m, 1,4 | 0 | B, L, M | kein Fund | – | – |
| `bb_wave` Schallwelle | Schellenträger | 0,85 | Bahn 13,2×1,6 | – | B, L, M | G8 Fläche zu kurz (11) | 85e34b6 | Messung, Bild |
| `bf_ring` Zum Dienst läuten | Glockendiener | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `bf_board` Klingelbrett | Glockendiener | 0,5 | Kegel 2,1 m, 1,4 | 0 | B, L, M | kein Fund | – | – |
| `bf_chime` Schriller Ton | Glockendiener | 0,6 | keine | – | B, L, M | kein Fund | – | – |
| `ks_snuff` Licht löschen | Kerzenlöscher | 2,4 | keine | – | B, L, M | kein Fund | – | – |
| `ks_wax` Heißes Wachs | Kerzenlöscher | 0,6 | keine | – | B, L, M | kein Fund | – | – |
| `ks_smoke` Rauchkugeln | Kerzenlöscher | 0,85 | keine | – | B, L, M | kein Fund | – | – |
| `ks_pole` Lange Stange | Kerzenlöscher | 0,75 | Bahn 5,8×0,9 | 0 | B, L, M | kein Fund | – | – |
| `gl_pole` Mit der Spitze stoßen | Gerlind, die Fahnenträgerin | 0,9 | Bahn 6,8×1,6 | 0,04 | B, L, M | kein Fund | – | – |
| `gl_wave` Fahne schwenken | Gerlind, die Fahnenträgerin | 1,05 | Kreis 5 | 0,1 | B, L, M | kein Fund | – | – |
| `gl_plant` Fahne einrammen | Gerlind, die Fahnenträgerin | 1 | Kreis 2,4 | 0 | B, L, M | kein Fund | – | – |
| `gl_sabre` Säbelhiebe | Gerlind, die Fahnenträgerin | 0,8 | Kegel 4,4 m, 1,9 | 0,1 / 0,4 | B, L, M | G8 Kegel deckte Nachbarbahn nicht | 85e34b6 | Messung, Bild |
| `gl_pennant` Wimpel werfen | Gerlind, die Fahnenträgerin | 0,85 | keine | – | B, L, M | kein Fund | – | – |
| `gl_vault` Stabsprung | Gerlind, die Fahnenträgerin | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `kn_swing` Ketten schwingen | Bodo, der Kettenknecht | 0,95 | Kegel 5,2 m, 2,6 | 0,05 | B, L, M | kein Fund | – | – |
| `kn_lash` Beide Ketten | Bodo, der Kettenknecht | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `kn_shackle` Zusammenketten | Bodo, der Kettenknecht | 1 | keine | – | B, L, M | kein Fund | – | – |
| `kn_haul` Einholen | Bodo, der Kettenknecht | 0,95 | Bahn 10×1,8 | 0,05 | B, L, M | kein Fund | – | – |
| `kn_charge` Losrennen | Bodo, der Kettenknecht | 1,05 | Bahn 12,3×3 | – | B, L, M | G8 Fläche zu kurz (11,6) | 85e34b6 | Messung, Bild |
| `kn_stomp` Aufstampfen | Bodo, der Kettenknecht | 1,05 | Kreis 3,2 | 0 | B, L, M | kein Fund | – | – |
| `tj_mallet` Schlägelhieb | Tjark, der Trommler | 0,85 | Kegel 3,9 m, 2 | 0,04 / 0,45 | B, L, M | kein Fund | – | – |
| `tj_belly` Bauchstoß | Tjark, der Trommler | 0,9 | Bahn 5,7×4,4 | 0,3 | B, L, M | G8 traf seitlich ohne Ansage (6,4×2,6) | 85e34b6 | Messung, Bild |
| `tj_roll` Trommelwirbel | Tjark, der Trommler | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `tj_throw` Schlägel werfen | Tjark, der Trommler | 0,9 | Bahn 15,8×1 | – | B, L, M | G8 Fläche zu kurz (13×1,2) | 85e34b6 | Messung, Bild |
| `tj_march` Im Gleichschritt | Tjark, der Trommler | 1 | keine | – | B, L, M | kein Fund | – | – |
| `im_pole` Stakstange stoßen | Imke, die Flößerin | 0,85 | Bahn 6,4×1,6 | 0,04 | B, L, M | kein Fund | – | – |
| `im_sweep` Vom Floß fegen | Imke, die Flößerin | 0,95 | Kegel 4,9 m, 3,2 | 0,05 | B, L, M | kein Fund | – | – |
| `im_anchor` Anker auswerfen | Imke, die Flößerin | 1 | Bahn 12×2,8 | 0,04 | B, L, M | kein Fund | – | – |
| `im_haul` Anker einholen | Imke, die Flößerin | 0,9 | Bahn 12×2,2 | 0,05 | B, L, M | kein Fund | – | – |
| `im_glide` Leinen los | Imke, die Flößerin | 0,95 | Bahn 16×2,6 | – | B, L, M | G8 Fläche zu kurz (15,2) | 85e34b6 | Messung, Bild |
| `im_tide` Bugwelle | Imke, die Flößerin | 1 | keine | – | B, L, M | kein Fund | – | – |
| `rk_leash` Leine knallen | Rurik, der Hundeführer | 0,85 | Bahn 8×1,5 | 0,04 | B, L, M | kein Fund | – | – |
| `rk_three` Drei Leinen | Rurik, der Hundeführer | 0,95 | Kegel 5 m, 2,6 | 0,03 / 0,2 / 0,37 | B, L, M | kein Fund | – | – |
| `rk_whistle` Der Meute pfeifen | Rurik, der Hundeführer | 1 | keine | – | B, L, M | kein Fund | – | – |
| `rk_fetch` Fass! | Rurik, der Hundeführer | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `rk_snare` Leine werfen | Rurik, der Hundeführer | 0,9 | Bahn 15×0,9 | – | B, L, M | G8 Fläche zu kurz (13×1) | 85e34b6 | Messung, Bild |
| `rk_run` Mit der Meute rennen | Rurik, der Hundeführer | 0,95 | Bahn 12,8×2,4 | – | B, L, M | G8 Fläche zu kurz (12,2) | 85e34b6 | Messung, Bild |
| `ap_poke` Zündstab stoßen | Alma, die Sprengmeisterin | 0,8 | Bahn 4,4×1,5 | 0,04 | B, L, M | kein Fund | – | – |
| `ap_barrel` Fass hinstellen | Alma, die Sprengmeisterin | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `ap_crackers` Knallfrösche | Alma, die Sprengmeisterin | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `ap_fuse` Lange Lunte | Alma, die Sprengmeisterin | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `ap_hop` Kleine Ladung | Alma, die Sprengmeisterin | 0,8 | Kreis 2,8 | 0 | B, L, M | kein Fund | – | – |
| `ap_roll` Fass anrollen | Alma, die Sprengmeisterin | 0,85 | keine | – | B, L, M | kein Fund | – | – |
| `ot_keys` Schlüsselbund schwingen | Ottmar, der Quartiermeister | 0,85 | Kegel 4,8 m, 2,5 | 0,05 | B, L, M | kein Fund | – | – |
| `ot_ladle` Schöpfkelle | Ottmar, der Quartiermeister | 1 | Kreis 2,2 | 0 | B, L, M | kein Fund | – | – |
| `ot_belly` Bauchplatscher | Ottmar, der Quartiermeister | 0,95 | keine | – | B, L, M | kein Fund | – | – |
| `ot_stores` Vorräte werfen | Ottmar, der Quartiermeister | 0,85 | keine | – | B, L, M | kein Fund | – | – |
| `ot_tumble` Rollender Pelz | Ottmar, der Quartiermeister | 1 | Bahn 11,2×3 | – | B, L, M | G8 Fläche zu kurz (10,6) | 85e34b6 | Messung, Bild |
| `ot_dress` Neue Pelze anziehen | Ottmar, der Quartiermeister | 1,8 | keine | – | B, L, M | kein Fund | – | – |
| `bd_bash` Schildstoß | Baldur, der Schildherr | 0,85 | Kegel 4 m, 1,5 | 0,08 | B, L, M | G8 Kegel zu kurz | 85e34b6 | Messung, Bild |
| `bd_gate` Tor zuschlagen | Baldur, der Schildherr | 1,15 | Bahn 5×3,4 | 0 | B, L, M | kein Fund | – | – |
| `bd_ram` Das Tor einrennen | Baldur, der Schildherr | 1,1 | Bahn 19,4×3,4 | – | B, L, M | G8 Fläche zu kurz (18,6) | 85e34b6 | Messung, Bild |
| `bd_shove` Kurzer Anlauf | Baldur, der Schildherr | 0,9 | Bahn 11,4×3,4 | – | B, L, M | G8 Fläche zu kurz (10,6) | 85e34b6 | Messung, Bild |
| `bd_swing` Schild herumreißen | Baldur, der Schildherr | 1,15 | Kreis 3,7 | 0,1 | B, L, M | kein Fund | – | – |
| `bd_planks` Bretter werfen | Baldur, der Schildherr | 0,9 | Kegel 9 m, 1 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | Messung, Bild |
| `vt_scalpel` Saubere Schnitte | Doktor Veit, der Feldscher | 0,8 | Kegel 4,2 m, 1,5 | 0,1 / 0,4 | B, L, M | kein Fund | – | – |
| `vt_saw` Knochensäge | Doktor Veit, der Feldscher | 1,1 | Bahn 6,1×1,9 | 0,24 | B, L, M | G8 Fläche zu lang (6,6) | 85e34b6 | Messung, Bild |
| `vt_syringe` Spritzen werfen | Doktor Veit, der Feldscher | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `vt_ether` Schlafmittel | Doktor Veit, der Feldscher | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `vt_flasks` Medizin aufstellen | Doktor Veit, der Feldscher | 1,2 | keine | – | B, L, M | kein Fund | – | – |
| `vt_step` Abstand, bitte | Doktor Veit, der Feldscher | 0,45 | keine | – | B, L, M | kein Fund | – | – |
| `ha_lunge` Ausfall | Hanno, der Doppelgänger | 0,8 | Bahn 6×1,4 | 0,18 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | Messung, Bild |
| `ha_bow` Tiefe Verbeugung | Hanno, der Doppelgänger | 0,85 | Kegel 4,4 m, 2,4 | 0,04 | B, L, M | kein Fund | – | – |
| `ha_shards` Scherbenwurf | Hanno, der Doppelgänger | 0,85 | Kegel 4 m, 1,3 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | Messung, Bild |
| `ha_split` Drei Hannos | Hanno, der Doppelgänger | 1 | keine | – | B, L, M | kein Fund | – | – |
| `ha_feint` Dreifacher Stich | Hanno, der Doppelgänger | 0,9 | Bahn 6,2×1,4 | 0,25 | B, L, M | G8 Fläche zu lang (6,6) | 85e34b6 | Messung, Bild |
| `ha_swap` Hinter dir | Hanno, der Doppelgänger | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `tw_aim` Anlegen und zielen | Selma, die Turmwache | 2,2 | keine | – | B, L, M | kein Fund | – | – |
| `tw_snap` Zweiter Bolzen | Selma, die Turmwache | 1,2 | keine | – | B, L, M | kein Fund | – | – |
| `tw_volley` Bolzenfächer | Selma, die Turmwache | 0,85 | Kegel 4,5 m, 1,5 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | Messung, Bild |
| `tw_butt` Kolbenstoß | Selma, die Turmwache | 0,8 | Kegel 3,4 m, 1,9 | 0,04 | B, L, M | kein Fund | – | – |
| `tw_shift` Stellung wechseln | Selma, die Turmwache | 0,8 | Kreis 2 | – | B, L, M | kein Fund | – | – |
| `tw_baskets` Schanzkörbe aufstellen | Selma, die Turmwache | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `cb_swoop` Sturzflug | Stollenfledermaus | 0,6 | Bahn 6,1×1,1 | 0,24 | B, L, M | G8 Fläche zu lang (6,2) | 85e34b6 | Messung, Bild |
| `cb_bite` Biss | Stollenfledermaus | 0,45 | Kegel 1,9 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `cd_clutch` Festklammern | Kellerbewohner | 0,8 | Kegel 2,6 m, 1,2 | 0 | B, L, M | kein Fund | – | – |
| `cd_grope` Tastender Hieb | Kellerbewohner | 0,55 | Kegel 2,4 m, 1,9 | 0 | B, L, M | kein Fund | – | – |
| `co_quake` Beben | Koloss | 1,4 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | – |
| `co_slam` Zermalmen | Koloss | 1,15 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | – |
| `co_sweep` Fegender Arm | Koloss | 0,95 | Kegel 4,6 m, 2,7 | 0 | B, L, M | kein Fund | – | – |
| `co_boulder` Felswurf | Koloss | 1,1 | keine | – | B, L, M | kein Fund | – | – |
| `ee_dive` Abtauchen | Prielaal | 0,5 | keine | – | B, L, M | kein Fund | – | – |
| `ee_bite` Zuschnappen | Prielaal | 0,5 | Kegel 2,8 m, 1,1 | 0 | B, L, M | kein Fund | – | – |
| `ee_burst` Hervorschießen | Prielaal | 0,85 | Kreis 2,4 | 0 | B, L, M | kein Fund | – | – |
| `wa_icicles` Schuss ins Vordach | Zinnenwache | 0,7 | keine | – | B, L, M | kein Fund | – | – |
| `wa_volley` Dreifacher Bolzen | Zinnenwache | 0,85 | Kegel 6 m, 0,7 | – | B, L, M | kein Fund | – | – |
| `wa_butt` Kolbenstoß | Zinnenwache | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `wa_bolt` Eisbolzen | Zinnenwache | 1 | Bahn 16×0,56 | – | B, L, M | G8 Fläche zu kurz (15 breit 0,5) | 85e34b6 | Messung, Bild |
| `ck_judgement` Urteil | Verfluchter Ritter | 1,05 | Bahn 4,8×1,7 | 0 | B, L, M | kein Fund | – | – |
| `ck_bash` Schildschlag | Verfluchter Ritter | 0,55 | Kegel 2,4 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `ck_cleave` Weiter Schwung | Verfluchter Ritter | 0,7 | Kegel 3,2 m, 2,6 | 0 | B, L, M | kein Fund | – | – |
| `dr_grab` Nasser Griff | Ertrunkener | 0,7 | Bahn 3,2×1,2 | 0,12 | B, L, M | G8 Fläche zu lang (3,6) | 85e34b6 | Messung, Bild |
| `dr_spew` Schwallwasser | Ertrunkener | 0,85 | Kegel 4,8 m, 1,1 | 0 | B, L, M | kein Fund | – | – |
| `dr_slam` Schwerer Arm | Ertrunkener | 0,6 | Kegel 2,3 m, 1,7 | 0 | B, L, M | kein Fund | – | – |
| `dw_staff` Stockhieb | Wüstengänger | 0,6 | Kegel 2,5 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `dw_crook` Stock von oben | Wüstengänger | 0,85 | Bahn 3,3×0,8 | 0 | B, L, M | kein Fund | – | – |
| `dw_shade` Augen zuhalten | Wüstengänger | 0,5 | keine | – | B, L, M | kein Fund | – | – |
| `ea_beam` Eclipse-Strahl | Eclipse-Akolyth | 1,05 | Bahn 12×1,3 | 0 | B, L, M | kein Fund | – | – |
| `ea_rifts` Rissreihe | Eclipse-Akolyth | 0,7 | keine | – | B, L, M | kein Fund | – | – |
| `ea_blink` Faltschritt | Eclipse-Akolyth | 0,45 | keine | – | B, L, M | kein Fund | – | – |
| `ea_orb` Finsterniskugel | Eclipse-Akolyth | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `ef_detonate` Selbstzündung | Glutteufel | 1 | Kreis 3 | 0 | B, L, M | kein Fund | – | – |
| `ef_dash` Glutsprung | Glutteufel | 0,55 | Bahn 5,6×1,4 | – | B, L, M | G8 Fläche schmaler als der Treffer (1,1) | 85e34b6 | Messung, Bild |
| `ef_slash` Glutklaue | Glutteufel | 0,45 | Kegel 1,9 m, 1,6 | 0 | B, L, M | kein Fund | – | – |
| `fs_song` Lied im Nebel | Nebelsängerin | 1 | keine | – | B, L, M | kein Fund | – | – |
| `fs_veil` Schleier | Nebelsängerin | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `fs_wisp` Kalter Hauch | Nebelsängerin | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `we_snuff` Feuer ersticken | Frostweberin | 2 | keine | – | B, L, M | kein Fund | – | – |
| `we_shell` Eiskleid | Frostweberin | 1 | keine | – | B, L, M | kein Fund | – | – |
| `we_threads` Gespannte Fäden | Frostweberin | 0,6 | keine | – | B, L, M | kein Fund | – | – |
| `we_needle` Eisnadel | Frostweberin | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `gl_slam` Eisbruch | Eisriese | 1,2 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | – |
| `gl_sweep` Weiter Arm | Eisriese | 1 | Kegel 4,8 m, 2,6 | 0 | B, L, M | kein Fund | – | – |
| `gl_roll` Schneekugel | Eisriese | 1,15 | Bahn 16,1×2 | – | B, L, M | G8 Fläche zu kurz (13) | 85e34b6 | Messung, Bild |
| `gb_pincer` Zangenbiss | Glaskäfer | 0,75 | Kegel 2,9 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `gb_rush` Panzerstoß | Glaskäfer | 0,85 | Bahn 5,6×1,7 | 0,3 | B, L, M | G8 Fläche zu lang (5,9) | 85e34b6 | Messung, Bild |
| `gb_prism` Licht brechen | Glaskäfer | 1 | keine | – | B, L, M | kein Fund | – | – |
| `ih_howl` Geheul | Schlittenhund | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `ih_pounce` Niederreißen | Schlittenhund | 0,6 | Bahn 6,1×1,4 | 0,26 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | Messung, Bild |
| `ih_bite` Biss | Schlittenhund | 0,45 | Kegel 2,2 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `lm_dust` Flügelstaub | Lichtmotte | 0,7 | keine | – | B, L, M | kein Fund | – | – |
| `lm_dive` Sturzflug | Lichtmotte | 0,65 | Bahn 6,1×1,3 | 0,26 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | Messung, Bild |
| `crawler_spring` Schnellen | Kettenwurm | 0,95 | Bahn 8,9×1,9 | – | B, L, M | G8 Fläche zu kurz (8,8×1,4) | 85e34b6 | Messung, Bild |
| `crawler_lash` Peitschen | Kettenwurm | 0,5 | Kegel 2,4 m, 2 | 0 | B, L, M | kein Fund | – | – |
| `mender_rivet` Glühende Niete | Flickgeselle | 0,7 | keine | – | B, L, M | kein Fund | – | – |
| `mender_weld` Panzerblech anschweißen | Flickgeselle | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `mender_wrench` Schraubenschlüssel | Flickgeselle | 0,5 | Kegel 2,3 m, 1,7 | 0 | B, L, M | kein Fund | – | – |
| `mender_fix` Bolzen festdrehen | Flickgeselle | 0,5 | keine | – | B, L, M | kein Fund | – | – |
| `lost_claw` Klauenhieb | Verlorener | 0,5 | Kegel 2,2 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `lost_lunge` Verzweifelter Sprung | Verlorener | 0,65 | Bahn 4,3×1,5 | 0,18 | B, L, M | G8 Fläche zu lang (4,8) | 85e34b6 | Messung, Bild |
| `lf_cast` Köder auswerfen | Irrlichtfischer | 0,7 | keine | – | B, L, M | kein Fund | – | – |
| `lf_whip` Angelhaken | Irrlichtfischer | 0,7 | Bahn 6×0,9 | 0 | B, L, M | kein Fund | – | – |
| `lf_slip` Wegrutschen | Irrlichtfischer | 0,45 | keine | – | B, L, M | kein Fund | – | – |
| `mi_flash` Mit dem Spiegel blenden | Spiegelträger | 1 | keine | – | B, L, M | kein Fund | – | – |
| `mi_spear` Speerstoß | Spiegelträger | 0,7 | Bahn 3,4×1,1 | 0 | B, L, M | kein Fund | – | – |
| `mw_call` Schattlinge rufen | Nebelhexe | 1,3 | keine | – | B, L, M | kein Fund | – | – |
| `mw_hex` Hexenkreis | Nebelhexe | 0,5 | keine | – | B, L, M | kein Fund | – | – |
| `mw_mist` Nebelschritt | Nebelhexe | 0,45 | keine | – | B, L, M | kein Fund | – | – |
| `mw_bolt` Nebelpfeil | Nebelhexe | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `nm_dust` Staubiger Vorbeiflug | Nachtfalter | 0,6 | Bahn 7×1,4 | – | B, L, M | G8 Fläche zu lang (7,2×1,2) | 85e34b6 | Messung, Bild |
| `nm_dive` Sturzflug | Nachtfalter | 0,65 | Bahn 6,5×1,3 | 0,28 | B, L, M | G8 Fläche zu lang (6,8) | 85e34b6 | Messung, Bild |
| `nm_sting` Rüsselstich | Nachtfalter | 0,45 | Kegel 2 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `oc_ladle` Schöpfkelle | Ölträger | 0,6 | Kegel 2,6 m, 1,8 | 0 | B, L, M | kein Fund | – | – |
| `oc_throw` Öl werfen | Ölträger | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `rw_crush` Schwerer Arm | Schneegänger | 0,95 | Bahn 3,5×1,6 | 0 | B, L, M | kein Fund | – | – |
| `rw_wedge` Eiskeil | Schneegänger | 0,6 | Kegel 2,4 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `ra_volley` Pfeilregen | Ruinenschütze | 0,6 | keine | – | B, L, M | kein Fund | – | – |
| `ra_kick` Tritt | Ruinenschütze | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `ra_shot` Gezielter Schuss | Ruinenschütze | 0,85 | Bahn 13,7×0,56 | – | B, L, M | G8 Fläche zu kurz (13×0,5) | 85e34b6 | Messung, Bild |
| `sj_howl` Heulen | Sandschakal | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `sj_leap` Sprung aus dem Dunkeln | Sandschakal | 0,6 | Bahn 5,4×1,4 | 0,24 | B, L, M | G8 Fläche zu lang (5,6) | 85e34b6 | Messung, Bild |
| `sj_bite` Biss | Sandschakal | 0,45 | Kegel 2,2 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `vs_slam` Mit beiden Armen | Vogelscheuche | 1,2 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | – |
| `vs_sweep` Balken schwingen | Vogelscheuche | 1 | Kegel 4,9 m, 2,8 | 0 | B, L, M | kein Fund | – | – |
| `vs_crows` Krähen werfen | Vogelscheuche | 0,95 | Kegel 4 m, 1,1 | – | B, L, M | kein Fund | – | – |
| `sl_scratch` Kratzen | Schattling | 0,45 | Kegel 1,7 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `sl_leap` Anspringen | Schattling | 0,5 | Bahn 3,5×1,1 | 0,16 | B, L, M | G8 Fläche zu lang (4) | 85e34b6 | Messung, Bild |
| `sh_slash` Schattenschnitt | Schattenjäger | 0,45 | Kegel 3 m, 1,7 | 0 / 0,26 | B, L, M | kein Fund | – | – |
| `sh_backstab` Rückenstich | Schattenjäger | 0,5 | Bahn 2,6×1,1 | 0 | B, L, M | kein Fund | – | – |
| `sh_shadowstep` Schattenschritt | Schattenjäger | 0,55 | keine | – | B, L, M | kein Fund | – | – |
| `sc_slam` Scherenschlag | Panzerkrabbe | 1 | Kreis 2,1 | 0 | B, L, M | kein Fund | – | – |
| `sc_scuttle` Seitenlauf | Panzerkrabbe | 0,7 | Bahn 7,6×2 | – | B, L, M | G9 traf nur die ersten 4 von 7 m | 85e34b6 | Messung, Bild |
| `sc_pinch` Zukneifen | Panzerkrabbe | 0,6 | Kegel 2,9 m, 1,2 | 0 | B, L, M | kein Fund | – | – |
| `ld_crush` Laden niederschlagen | Ladenträger | 1,05 | Bahn 4,2×2,2 | 0 | B, L, M | kein Fund | – | – |
| `ld_shove` Laden vorstoßen | Ladenträger | 0,6 | Bahn 2,8×2 | 0 | B, L, M | kein Fund | – | – |
| `sn_dive` Eingraben | Schneegräber | 0,55 | keine | – | B, L, M | kein Fund | – | – |
| `sn_claw` Grabkralle | Schneegräber | 0,5 | Kegel 2,4 m, 2 | 0 | B, L, M | kein Fund | – | – |
| `sn_erupt` Aufbrechen | Schneegräber | 0,85 | Kreis 2,5 | 0 | B, L, M | kein Fund | – | – |
| `xbow_kick` Tritt | Armbrustschütze | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `xbow_bolt` Schwerer Bolzen | Armbrustschütze | 1,4 | Bahn 15×0,56 | – | B, L, M | G8 Fläche zu kurz (14) | 85e34b6 | Messung, Bild |
| `xbow_reload` Armbrust spannen | Armbrustschütze | 0,45 | keine | – | B, L, M | kein Fund | – | – |
| `drum_march` Marschtakt | Trommlerin | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `drum_boom` Paukenschlag | Trommlerin | 0,85 | Kegel 4 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `hook_throw` Haken werfen | Kettenwerfer | 0,8 | Bahn 11,6×0,8 | – | B, L, M | G8 Fläche zu kurz (10,4) | 85e34b6 | Messung, Bild |
| `hook_lash` Kettenhieb | Kettenwerfer | 0,6 | Kegel 3 m, 2,2 | 0 | B, L, M | kein Fund | – | – |
| `medic_raise` Aufrichten | Feldhelfer | 0,5 | keine | – | B, L, M | kein Fund | – | – |
| `medic_salve` Verband anlegen | Feldhelfer | 1 | keine | – | B, L, M | kein Fund | – | – |
| `medic_knife` Knochensäge | Feldhelfer | 0,5 | Kegel 2,1 m, 1,4 | 0 | B, L, M | kein Fund | – | – |
| `pike_lunge` Ausfall | Pikenier | 0,9 | Bahn 6,9×1 | 0,2 | B, L, M | G8 Fläche zu lang (7,2) | 85e34b6 | Messung, Bild |
| `pike_shaft` Schaftstoß | Pikenier | 0,45 | Kegel 2,2 m, 1,7 | 0 | B, L, M | kein Fund | – | – |
| `pike_thrust` Langer Stich | Pikenier | 0,65 | Bahn 4,8×0,9 | 0 | B, L, M | kein Fund | – | – |
| `sapper_stakes` Pfähle einschlagen | Schanzgräber | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `sapper_hammer` Rammhammer | Schanzgräber | 1,1 | Kreis 2 | 0 | B, L, M | kein Fund | – | – |
| `sapper_spade` Schaufelhieb | Schanzgräber | 0,75 | Kegel 3 m, 2,3 | 0 | B, L, M | kein Fund | – | – |
| `shield_edge` Schildkante | Schildknecht | 0,95 | Bahn 3,2×1,5 | 0 | B, L, M | kein Fund | – | – |
| `shield_shove` Schildstoß | Schildknecht | 0,6 | Kegel 2,5 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `se_drain` Seelensog | Seelenfresser | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `se_burst` Hungerstoß | Seelenfresser | 0,85 | Kreis 3,1 | 0 | B, L, M | kein Fund | – | – |
| `se_bite` Seelenbiss | Seelenfresser | 0,5 | Kegel 2,2 m, 1,4 | 0 | B, L, M | kein Fund | – | – |
| `sg_cry` Kreischen | Sturmmöwe | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `sg_dive` Sturzflug | Sturmmöwe | 0,75 | Bahn 9,4×1,3 | – | B, L, M | G9 traf in der Mitte doppelt, ließ Lücken | 85e34b6 | Messung, Bild |
| `sg_peck` Schnabelhieb | Sturmmöwe | 0,45 | Kegel 2,1 m, 1,2 | 0 | B, L, M | kein Fund | – | – |
| `tb_charge` Dornensturm | Dornenbestie | 0,9 | Bahn 10,8×1,8 | – | B, L, M | G8 Fläche zu lang (11,2) | 85e34b6 | Messung, Bild |
| `tb_spikes` Dornensalve | Dornenbestie | 0,7 | Kegel 7,4 m, 1,25 | – | B, L, M | kein Fund | – | – |
| `tb_bite` Dornenbiss | Dornenbestie | 0,45 | Kegel 2,4 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `tp_mend` Gezeitensegen | Gezeitenpriester | 1,1 | keine | – | B, L, M | kein Fund | – | – |
| `tp_veil` Wasserschleier | Gezeitenpriester | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `tp_wave` Brandungsstoß | Gezeitenpriester | 0,85 | Bahn 6×3 | 0 | B, L, M | kein Fund | – | – |
| `tp_bolt` Salzlanze | Gezeitenpriester | 0,8 | keine | – | B, L, M | kein Fund | – | – |
| `tg_wake` Erwachen | Gruftwächter | 1 | keine | – | B, L, M | kein Fund | – | – |
| `tg_slam` Sichel in den Boden | Gruftwächter | 1,25 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | – |
| `tg_scythe` Weite Sichel | Gruftwächter | 1,1 | Kegel 4,9 m, 2,5 | 0 | B, L, M | kein Fund | – | – |
| `td_dive` Eingraben | Stollengräber | 0,6 | keine | – | B, L, M | kein Fund | – | – |
| `td_shovel` Erde ins Gesicht | Stollengräber | 0,6 | Kegel 4,8 m, 1 | 0 | B, L, M | kein Fund | – | – |
| `td_pick` Spitzhacke | Stollengräber | 0,85 | Bahn 3,2×1,4 | 0 | B, L, M | kein Fund | – | – |
| `td_erupt` Hervorbrechen | Stollengräber | 0,85 | Kreis 2,5 | 0 | B, L, M | kein Fund | – | – |
| `vk_smother` Unter das Tuch ziehen | Tuchgänger | 0,95 | Kreis 1,7 | 0 | B, L, M | kein Fund | – | – |
| `vk_grasp` Zugreifen | Tuchgänger | 0,55 | Kegel 2,3 m, 1,5 | 0 | B, L, M | kein Fund | – | – |
| `wl_shriek` „Da sind sie!“ | Horcherin | 1,7 | Kreis 3,4 | – | B, L, M | G8 nur 0,12 s Vorwarnung | 85e34b6 | Messung, Bild |
| `wl_throw` Blechnapf | Horcherin | 0,75 | keine | – | B, L, M | kein Fund | – | – |
| `wl_poke` Trichterhieb | Horcherin | 0,45 | Kegel 2,2 m, 1,2 | 0 | B, L, M | kein Fund | – | – |
| `hound_heel` Fersenbiss | Kriegshund | 0,5 | Bahn 3,1×1,1 | 0,16 | B, L, M | G8 Fläche zu lang (3,7) | 85e34b6 | Messung, Bild |
| `hound_snap` Zuschnappen | Kriegshund | 0,45 | Kegel 2 m, 1,3 | 0 | B, L, M | kein Fund | – | – |
| `wt_flare` Gestohlene Glut | Wärmedieb | 0,95 | Kreis 3,3 | 0 | B, L, M | kein Fund | – | – |
| `wt_sap` Wärme stehlen | Wärmedieb | 0,9 | keine | – | B, L, M | kein Fund | – | – |
| `wt_grab` Klamme Finger | Wärmedieb | 0,5 | Kegel 2,2 m, 1,4 | 0 | B, L, M | kein Fund | – | – |
| `ws_hook` Enterhaken | Ertrunkener Matrose | 0,85 | Bahn 10×0,8 | – | B, L, M | G8 Fläche zu kurz (9) | 85e34b6 | Messung, Bild |
| `ws_slash` Entermesser | Ertrunkener Matrose | 0,5 | Kegel 2,4 m, 1,6 | 0 | B, L, M | kein Fund | – | – |

68 Figuren, 230 Fähigkeiten.

## Tests auf dem Endstand

`npx tsc --noEmit` ohne Fehler. Jede Datei einzeln gelaufen: alle KI-, Boss-, Jagd- und Auftragstests samt `sim.speed`, alle `figures.*` und `modelle.*`, `render.motion`, `render.fx*`, `render.stage`, `render.visible`, `render.kosten` und `laden`. Nach der letzten Änderung (Schanzgräber) nur die Dateien wiederholt, die ihn prüfen. Übrige Tests (Oberfläche, Ton, Netz, Karten) liefen hier nicht.

## Bewusst so belassen

- Sprungangriffe treffen seitlich Stehende in der Mitte der Bahn nicht. Das geht zugunsten des Spielers.
- Fächer zeigen nur die Richtung, die Geschosse fliegen sichtbar weiter.
- `im_anchor`: Die Fläche ist 2,8 m breit, der Anker trifft auf 2,2 m. Die nasse Bahn danach ist 2,8 m breit.
- Hauptleute verlassen ihren Kampfplatz nicht. In der Wegprüfung „stehen“ sie deshalb.
- Ölträger: Der schwarze Punkt unter dem Krug ist ein fallender Tropfen.
- Ertrunkener Matrose: Von ganz nah sitzt das linke Auge am Rand der Höhle, in der Spielansicht sind beide zu sehen.

## Nicht prüfbar

- Echte Telefone und Zuspiel über das Netz: hier nicht vorhanden.
- 60 und 120 Bilder je Sekunde mit bloßem Auge: Hier rechnet kein Grafikchip. Ruckfreiheit messen nur die Tests der Bewegung.

## Für andere Bereiche

- **Bosse:** Die Rammläufe über `chargeTick` haben vermutlich auch zu kurze Warnbahnen: `wk_dash`, `wb_ram`, `sg_drive`, `bo_rush`, `bw_slide`, `to_charge`, vielleicht auch Ofenwärter, Netzmeister, Schneewärter und `fg_shadowrush`. Nach der Formel fehlen vorn 0,5 bis 0,8 m (Sprung + 0,6 · Radius + Breite). Messbar mit `tests/ai.flaechen.kit.ts`, nicht nachgemessen.
- **Bosse:** `al_blind` (Fußrutschen) und `fc_fogstep` (Futter blitzt auf) stehen in `animationen-A6.md` noch offen.
- **Erledigt, Helden, Bewohner, Bosse (G12):** Auf dem zweiten gemeinsamen Stand liegen zwölf der Dateien höchstens 6 % unter der alten Punktzahl. Nur `npc_ysolde` hat noch 14 % weniger (9.389 → 8.062); ob das Absicht ist, bleibt zu prüfen. Zuvor gemessen: 13 Dateien haben 1.500 bis 3.000 Kantenpunkte verloren, ihre harten Kanten sind rund: `arcanist`, `fleet_captain`, `npc_guest_chainforge`, `npc_guest_lodge`, `npc_guest_shepherd`, `npc_kid`, `npc_lore`, `npc_merchant`, `npc_swantje`, `npc_woodcutter`, `npc_woodcutter1`, `npc_woodcutter2`, `npc_ysolde`. Sie wurden mit der alten Fassung von `nachbessern.mjs` bearbeitet (Beispiel `npc_ysolde`: 9.435 → 6.595 verschiedene Punkte). Abhilfe: Datei aus dem Stand davor holen, die Schritte mit der heutigen Fassung wiederholen, zuletzt `rueckseiten.mjs`.
- **Wegfindung für Helden und Begleiter:** Im Versunkenen Heiligtum (Auftrag `sanctum_copper`, Startwert 303) zeigt das mittlere Wegnetz aus einer Nische bei 35,5/118,5 durch die Mauer. Das kleine Netz und `detour` kennen den Weg. Gegner und Begleiter lösen sich im Spiel mit `detour`, der Testspieler jetzt mit dem kleinen Netz.

## Für den Lead

- **Erledigt:** Auf dem ersten gemeinsamen Stand waren die folgenden Tests rot, auf dem zweiten (64 Commits später) sind sie alle grün. (Damals galt: dieser Zweig weicht davon nur beim Schanzgräber und in diesem Protokoll ab.)
  - `figures.durchblick.beute.a` bis `.e`: sieben Umhänge zeigen Löcher von 189 bis 332 cm² (Grenze überschritten in allen drei Stufen): `o_shroud_leaf`, `_torn`, `_scales`, `_sheet`, `_raven`, `_net`, `_pelt`. Der Test nennt `rueckseiten.mjs --beute`.
  - `figures.durchblick.e`: `film_keeper_s`, 292 cm² in Bewegung (Nahdatei).
  - `ai.doors.a`, Wärter `belfry`: Mit der Regel dauert der Kampf 240,8 s, erlaubt sind 220,1 s.
  - `ai.doors.a` und `figures.durchblick.e` waren vor dem Einmischen hier grün.
- Kettenteile und Würfe der KI ändern den Ablauf ganzer Testläufe. Der Fall 303 oben trat erst durch einen anderen Kampfverlauf auf; auf dem Hauptzweig gelingt er. 30 Läufe mit verschiedenen Startwerten: alle gewonnen.
- Der Testspieler (`tests/world.bot.ts`) wurde erweitert, keine Grenze verändert.
- Es fehlt die Nachprüfung durch eine zweite Session.
