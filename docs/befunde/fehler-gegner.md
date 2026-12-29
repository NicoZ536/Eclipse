# Fehlersuche: Gegner und Hauptleute

Bereich: alle 57 normalen Gegner und die elf Hauptleute. Auftrag: `fehlersuche-auftrag.md`. Die beiden Tabellen sind aus dem Code erzeugt, es fehlt also keine Figur und keine Fähigkeit.

**Nachgeprüft:** Bis zur Nachprüfung hatte dieselbe Session Bild oder Messung nach der Änderung wiederholt. Der Haken „✓ N3“ stammt von einer zweiten, unabhängigen Session mit eigenen Bildern, Winkeln, Zeitpunkten und Startwerten. Ihre Funde stehen unten unter „Nachprüfung“.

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
| `anchor_hauler` Ankerträger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `ash_shaman` Aschenschamane | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `beam_carrier` Balkenträger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `bell_bearer` Schellenträger | B, G, S, L, W | G3 braune und dunkle Flecken im Überwurf beim Bücken und Laufen | 99ecaaa, 0f1ba53, 3931bd4 | ✓ N3: Bild |
| `bell_footman` Glockendiener | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `candle_snuffer` Kerzenlöscher | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `cap_banner` Gerlind, die Fahnenträgerin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_chainer` Bodo, der Kettenknecht | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_drummer` Tjark, der Trommler | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_ferryman` Imke, die Flößerin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_houndmaster` Rurik, der Hundeführer | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_powder` Alma, die Sprengmeisterin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_quarter` Ottmar, der Quartiermeister | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_shield` Baldur, der Schildherr | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd, F10 Augen |
| `cap_surgeon` Doktor Veit, der Feldscher | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_twins` Hanno, der Doppelgänger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cap_watcher` Selma, die Turmwache | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, Jagd |
| `cave_bat` Stollenfledermaus | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `cellar_dweller` Kellerbewohner | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `colossus` Koloss | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `creek_eel` Prielaal | B, G, S, L, W | G5 beiger Fleck auf Rücken und Flanke | 605f285 | ✓ N3: Bild |
| `crown_archer` Zinnenwache | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `cursed_knight` Verfluchter Ritter | B, G, S, L, W | G6 violette Kleckse im Schurz (offen aus figuren-gegner.md) | 605f285, 3931bd4 | ✓ N3: Bild, F2 Augen, F6 Nase |
| `drowned` Ertrunkener | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `dune_walker` Wüstengänger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `eclipse_acolyte` Eclipse-Akolyth | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, F2 Augen, F4 Robensaum, F6 Maske |
| `ember_fiend` Glutteufel | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `fog_singer` Nebelsängerin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `frost_weaver` Frostweberin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `glacier` Eisriese | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `glass_beetle` Glaskäfer | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `ice_hound` Schlittenhund | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `lamp_moth` Lichtmotte | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, F2 Augen, F5 Augenlicht verdeckt |
| `link_crawler` Kettenwurm | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `link_mender` Flickgeselle | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `lost` Verlorener | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `lure_fisher` Irrlichtfischer | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `mirror_bearer` Spiegelträger | B, G, S, L, W | G1 Spiegel fuhr beim Bücken durch die Beine | 99ecaaa | ✓ N3: Bild |
| `mist_witch` Nebelhexe | B, G, S, L, W | G7 Riss im Rock wirkte wie ein Loch (offen aus figuren-gegner.md) | 605f285, 3931bd4 | ✓ N3: Bild, F4 Rocksaum, F9 Durchblick |
| `night_moth` Nachtfalter | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `oil_carrier` Ölträger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `rime_walker` Schneegänger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `ruin_archer` Ruinenschütze | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sand_jackal` Sandschakal | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `scarecrow` Vogelscheuche | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `shadeling` Schattling | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `shadow_hunter` Schattenjäger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `shell_crab` Panzerkrabbe | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `shutter_guard` Ladenträger | B, G, S, L, W | G1 Laden fuhr beim Zuschlagen durch die Beine | 99ecaaa | ✓ N3: Bild |
| `snow_lurker` Schneegräber | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sol_crossbow` Armbrustschütze | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sol_drum` Trommlerin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sol_hook` Kettenwerfer | B, G, S, L, W | G6 violette Kleckse auf Ärmel und Wappenrock; G10 wartete endlos hinter Ecken | 3931bd4, cc04bd4, f3f4d3f | ✓ N3: Bild |
| `sol_medic` Feldhelfer | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sol_pike` Pikenier | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `sol_sapper` Schanzgräber | B, G, S, L, W | G4 Pfähle stießen durch die Schulterplatten | 605f285, 3931bd4, 5fccae1 | ✓ N3: Bild |
| `sol_shield` Schildknecht | B, G, S, L, W | G1 Schild fuhr beim Bücken durch die Beine | 99ecaaa | ✓ N3: Bild |
| `soul_eater` Seelenfresser | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `storm_gull` Sturmmöwe | B, G, S, L, W | G10 kreiste endlos hinter Ecken | cc04bd4 | ✓ N3: Bild |
| `thorn_beast` Dornenbestie | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `tide_priest` Gezeitenpriester | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, F4 Robensaum |
| `tomb_guard` Gruftwächter | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `tunnel_digger` Stollengräber | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `veil_walker` Tuchgänger | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `wall_listener` Horcherin | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `war_hound` Kriegshund | B, G, S, L, W | kein Fund | – | ✓ N3: Bild |
| `warmth_thief` Wärmedieb | B, G, S, L, W | G2 dunkler Schlitz im Umhang beim Zurücklehnen | 99ecaaa, 3931bd4 | ✓ N3: Bild |
| `wreck_sailor` Ertrunkener Matrose | B, G, S, L, W | kein Fund | – | ✓ N3: Bild, F1 linkes Auge, F2 Augen in groben Stufen |

## Fähigkeiten

Ansage und Treffer nach dem Stand im Code, Längen in m. „Keine“ heißt: Die Fähigkeit trifft nicht selbst, wirkt über ein sichtbares Geschoss oder über eine Zone, die sich mit ihrer eigenen Form ankündigt.

| Fähigkeit | Figur | Ausholen (s) | Warnfläche | Treffer nach dem Auslösen (s) | Geprüft | Befund (alter Wert) | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|---|---|---|
| `ah_throw` Anker werfen | Ankerträger | 1,15 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ah_slam` Ankerschlag | Ankerträger | 1,15 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ah_sweep` Kette schwingen | Ankerträger | 0,95 | Kegel 4,5 m, 2,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ah_drag` Anker heranreißen | Ankerträger | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `as_rally` Aschetanz | Aschenschamane | 1,1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `as_pool` Glutkreis | Aschenschamane | 0,55 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `as_embers` Glutfächer | Aschenschamane | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `bc_ram` Die Decke bebt | Balkenträger | 1,2 | Kreis 2,8 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bc_sweep` Balken schwingen | Balkenträger | 1,05 | Kegel 5,2 m, 3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bc_hurl` Mauerbrocken | Balkenträger | 1,15 | Bahn 16,3×1,8 | – | B, L, M | G8 Fläche zu kurz (13) | 85e34b6 | ✓ N3: Bild, Messung |
| `bb_toll` Sturmgeläut | Schellenträger | 1,1 | keine | – | B, L, M | G8 erster Ring zu früh scharf (0,4 s) | 85e34b6 | ✓ N3: Bild |
| `bb_yoke` Jochstoß | Schellenträger | 0,5 | Kegel 2,4 m, 1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bb_wave` Schallwelle | Schellenträger | 0,85 | Bahn 13,2×1,6 | – | B, L, M | G8 Fläche zu kurz (11) | 85e34b6 | ✓ N3: Bild, Messung |
| `bf_ring` Zum Dienst läuten | Glockendiener | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `bf_board` Klingelbrett | Glockendiener | 0,5 | Kegel 2,1 m, 1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bf_chime` Schriller Ton | Glockendiener | 0,6 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ks_snuff` Licht löschen | Kerzenlöscher | 2,4 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ks_wax` Heißes Wachs | Kerzenlöscher | 0,6 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ks_smoke` Rauchkugeln | Kerzenlöscher | 0,85 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ks_pole` Lange Stange | Kerzenlöscher | 0,75 | Bahn 5,8×0,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_pole` Mit der Spitze stoßen | Gerlind, die Fahnenträgerin | 0,9 | Bahn 6,8×1,6 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_wave` Fahne schwenken | Gerlind, die Fahnenträgerin | 1,05 | Kreis 5 | 0,1 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_plant` Fahne einrammen | Gerlind, die Fahnenträgerin | 1 | Kreis 2,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_sabre` Säbelhiebe | Gerlind, die Fahnenträgerin | 0,8 | Kegel 4,4 m, 1,9 | 0,1 / 0,4 | B, L, M | G8 Kegel deckte Nachbarbahn nicht | 85e34b6 | ✓ N3: Bild, Messung |
| `gl_pennant` Wimpel werfen | Gerlind, die Fahnenträgerin | 0,85 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `gl_vault` Stabsprung | Gerlind, die Fahnenträgerin | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `kn_swing` Ketten schwingen | Bodo, der Kettenknecht | 0,95 | Kegel 5,2 m, 2,6 | 0,05 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `kn_lash` Beide Ketten | Bodo, der Kettenknecht | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `kn_shackle` Zusammenketten | Bodo, der Kettenknecht | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `kn_haul` Einholen | Bodo, der Kettenknecht | 0,95 | Bahn 10×1,8 | 0,05 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `kn_charge` Losrennen | Bodo, der Kettenknecht | 1,05 | Bahn 12,3×3 | – | B, L, M | G8 Fläche zu kurz (11,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `kn_stomp` Aufstampfen | Bodo, der Kettenknecht | 1,05 | Kreis 3,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tj_mallet` Schlägelhieb | Tjark, der Trommler | 0,85 | Kegel 3,9 m, 2 | 0,04 / 0,45 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tj_belly` Bauchstoß | Tjark, der Trommler | 0,9 | Bahn 5,7×4,4 | 0,3 | B, L, M | G8 traf seitlich ohne Ansage (6,4×2,6); F3 Treffer war ein Kreis, jetzt so breit wie die Bahn | 85e34b6, 81e08dc3 | ✓ N3: Bild, Messung |
| `tj_roll` Trommelwirbel | Tjark, der Trommler | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tj_throw` Schlägel werfen | Tjark, der Trommler | 0,9 | Bahn 15,8×1 | – | B, L, M | G8 Fläche zu kurz (13×1,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `tj_march` Im Gleichschritt | Tjark, der Trommler | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `im_pole` Stakstange stoßen | Imke, die Flößerin | 0,85 | Bahn 6,4×1,6 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `im_sweep` Vom Floß fegen | Imke, die Flößerin | 0,95 | Kegel 4,9 m, 3,2 | 0,05 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `im_anchor` Anker auswerfen | Imke, die Flößerin | 1 | Bahn 12×2,8 | 0,04 | B, L, M | F3 Treffer 2,2 m bei 2,8 m Fläche; jetzt beide 2,8 m | 81e08dc3 | ✓ N3: Bild, Messung |
| `im_haul` Anker einholen | Imke, die Flößerin | 0,9 | Bahn 12×2,2 | 0,05 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `im_glide` Leinen los | Imke, die Flößerin | 0,95 | Bahn 16×2,6 | – | B, L, M | G8 Fläche zu kurz (15,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `im_tide` Bugwelle | Imke, die Flößerin | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `rk_leash` Leine knallen | Rurik, der Hundeführer | 0,85 | Bahn 8×1,5 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `rk_three` Drei Leinen | Rurik, der Hundeführer | 0,95 | Kegel 5 m, 2,6 | 0,03 / 0,2 / 0,37 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `rk_whistle` Der Meute pfeifen | Rurik, der Hundeführer | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `rk_fetch` Fass! | Rurik, der Hundeführer | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `rk_snare` Leine werfen | Rurik, der Hundeführer | 0,9 | Bahn 15×0,9 | – | B, L, M | G8 Fläche zu kurz (13×1) | 85e34b6 | ✓ N3: Bild, Messung |
| `rk_run` Mit der Meute rennen | Rurik, der Hundeführer | 0,95 | Bahn 12,8×2,4 | – | B, L, M | G8 Fläche zu kurz (12,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `ap_poke` Zündstab stoßen | Alma, die Sprengmeisterin | 0,8 | Bahn 4,4×1,5 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ap_barrel` Fass hinstellen | Alma, die Sprengmeisterin | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ap_crackers` Knallfrösche | Alma, die Sprengmeisterin | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ap_fuse` Lange Lunte | Alma, die Sprengmeisterin | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ap_hop` Kleine Ladung | Alma, die Sprengmeisterin | 0,8 | Kreis 2,8 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ap_roll` Fass anrollen | Alma, die Sprengmeisterin | 0,85 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ot_keys` Schlüsselbund schwingen | Ottmar, der Quartiermeister | 0,85 | Kegel 4,8 m, 2,5 | 0,05 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ot_ladle` Schöpfkelle | Ottmar, der Quartiermeister | 1 | Kreis 2,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ot_belly` Bauchplatscher | Ottmar, der Quartiermeister | 0,95 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ot_stores` Vorräte werfen | Ottmar, der Quartiermeister | 0,85 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ot_tumble` Rollender Pelz | Ottmar, der Quartiermeister | 1 | Bahn 11,2×3 | – | B, L, M | G8 Fläche zu kurz (10,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `ot_dress` Neue Pelze anziehen | Ottmar, der Quartiermeister | 1,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `bd_bash` Schildstoß | Baldur, der Schildherr | 0,85 | Kegel 4 m, 1,5 | 0,08 | B, L, M | G8 Kegel zu kurz | 85e34b6 | ✓ N3: Bild, Messung |
| `bd_gate` Tor zuschlagen | Baldur, der Schildherr | 1,15 | Bahn 5×3,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bd_ram` Das Tor einrennen | Baldur, der Schildherr | 1,1 | Bahn 19,4×3,4 | – | B, L, M | G8 Fläche zu kurz (18,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `bd_shove` Kurzer Anlauf | Baldur, der Schildherr | 0,9 | Bahn 11,4×3,4 | – | B, L, M | G8 Fläche zu kurz (10,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `bd_swing` Schild herumreißen | Baldur, der Schildherr | 1,15 | Kreis 3,7 | 0,1 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `bd_planks` Bretter werfen | Baldur, der Schildherr | 0,9 | Kegel 9 m, 1 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | ✓ N3: Bild, Messung |
| `vt_scalpel` Saubere Schnitte | Doktor Veit, der Feldscher | 0,8 | Kegel 4,2 m, 1,5 | 0,1 / 0,4 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vt_saw` Knochensäge | Doktor Veit, der Feldscher | 1,1 | Bahn 6,1×1,9 | 0,24 | B, L, M | G8 Fläche zu lang (6,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `vt_syringe` Spritzen werfen | Doktor Veit, der Feldscher | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `vt_ether` Schlafmittel | Doktor Veit, der Feldscher | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `vt_flasks` Medizin aufstellen | Doktor Veit, der Feldscher | 1,2 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `vt_step` Abstand, bitte | Doktor Veit, der Feldscher | 0,45 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ha_lunge` Ausfall | Hanno, der Doppelgänger | 0,8 | Bahn 6×1,4 | 0,18 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | ✓ N3: Bild, Messung |
| `ha_bow` Tiefe Verbeugung | Hanno, der Doppelgänger | 0,85 | Kegel 4,4 m, 2,4 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ha_shards` Scherbenwurf | Hanno, der Doppelgänger | 0,85 | Kegel 4 m, 1,3 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | ✓ N3: Bild, Messung |
| `ha_split` Drei Hannos | Hanno, der Doppelgänger | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ha_feint` Dreifacher Stich | Hanno, der Doppelgänger | 0,9 | Bahn 6,2×1,4 | 0,25 | B, L, M | G8 Fläche zu lang (6,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `ha_swap` Hinter dir | Hanno, der Doppelgänger | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tw_aim` Anlegen und zielen | Selma, die Turmwache | 2,2 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tw_snap` Zweiter Bolzen | Selma, die Turmwache | 1,2 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tw_volley` Bolzenfächer | Selma, die Turmwache | 0,85 | Kegel 4,5 m, 1,5 | – | B, L, M | G8 Fächer zu schmal | 85e34b6 | ✓ N3: Bild, Messung |
| `tw_butt` Kolbenstoß | Selma, die Turmwache | 0,8 | Kegel 3,4 m, 1,9 | 0,04 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tw_shift` Stellung wechseln | Selma, die Turmwache | 0,8 | Kreis 2 | – | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tw_baskets` Schanzkörbe aufstellen | Selma, die Turmwache | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `cb_swoop` Sturzflug | Stollenfledermaus | 0,6 | Bahn 6,1×1,1 | 0,24 | B, L, M | G8 Fläche zu lang (6,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `cb_bite` Biss | Stollenfledermaus | 0,45 | Kegel 1,9 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `cd_clutch` Festklammern | Kellerbewohner | 0,8 | Kegel 2,6 m, 1,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `cd_grope` Tastender Hieb | Kellerbewohner | 0,55 | Kegel 2,4 m, 1,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `co_quake` Beben | Koloss | 1,4 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `co_slam` Zermalmen | Koloss | 1,15 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `co_sweep` Fegender Arm | Koloss | 0,95 | Kegel 4,6 m, 2,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `co_boulder` Felswurf | Koloss | 1,1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ee_dive` Abtauchen | Prielaal | 0,5 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ee_bite` Zuschnappen | Prielaal | 0,5 | Kegel 2,8 m, 1,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ee_burst` Hervorschießen | Prielaal | 0,85 | Kreis 2,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wa_icicles` Schuss ins Vordach | Zinnenwache | 0,7 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `wa_volley` Dreifacher Bolzen | Zinnenwache | 0,85 | Kegel 6 m, 0,7 | – | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wa_butt` Kolbenstoß | Zinnenwache | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wa_bolt` Eisbolzen | Zinnenwache | 1 | Bahn 16×0,56 | – | B, L, M | G8 Fläche zu kurz (15 breit 0,5) | 85e34b6 | ✓ N3: Bild, Messung |
| `ck_judgement` Urteil | Verfluchter Ritter | 1,05 | Bahn 4,8×1,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ck_bash` Schildschlag | Verfluchter Ritter | 0,55 | Kegel 2,4 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ck_cleave` Weiter Schwung | Verfluchter Ritter | 0,7 | Kegel 3,2 m, 2,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `dr_grab` Nasser Griff | Ertrunkener | 0,7 | Bahn 3,2×1,2 | 0,12 | B, L, M | G8 Fläche zu lang (3,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `dr_spew` Schwallwasser | Ertrunkener | 0,85 | Kegel 4,8 m, 1,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `dr_slam` Schwerer Arm | Ertrunkener | 0,6 | Kegel 2,3 m, 1,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `dw_staff` Stockhieb | Wüstengänger | 0,6 | Kegel 2,5 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `dw_crook` Stock von oben | Wüstengänger | 0,85 | Bahn 3,3×0,8 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `dw_shade` Augen zuhalten | Wüstengänger | 0,5 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ea_beam` Eclipse-Strahl | Eclipse-Akolyth | 1,05 | Bahn 12×1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ea_rifts` Rissreihe | Eclipse-Akolyth | 0,7 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ea_blink` Faltschritt | Eclipse-Akolyth | 0,45 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ea_orb` Finsterniskugel | Eclipse-Akolyth | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ef_detonate` Selbstzündung | Glutteufel | 1 | Kreis 3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ef_dash` Glutsprung | Glutteufel | 0,55 | Bahn 5,6×1,4 | – | B, L, M | G8 Fläche schmaler als der Treffer (1,1) | 85e34b6 | ✓ N3: Bild, Messung |
| `ef_slash` Glutklaue | Glutteufel | 0,45 | Kegel 1,9 m, 1,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `fs_song` Lied im Nebel | Nebelsängerin | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `fs_veil` Schleier | Nebelsängerin | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `fs_wisp` Kalter Hauch | Nebelsängerin | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `we_snuff` Feuer ersticken | Frostweberin | 2 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `we_shell` Eiskleid | Frostweberin | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `we_threads` Gespannte Fäden | Frostweberin | 0,6 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `we_needle` Eisnadel | Frostweberin | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `gl_slam` Eisbruch | Eisriese | 1,2 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_sweep` Weiter Arm | Eisriese | 1 | Kegel 4,8 m, 2,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gl_roll` Schneekugel | Eisriese | 1,15 | Bahn 16,1×2 | – | B, L, M | G8 Fläche zu kurz (13) | 85e34b6 | ✓ N3: Bild, Messung |
| `gb_pincer` Zangenbiss | Glaskäfer | 0,75 | Kegel 2,9 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `gb_rush` Panzerstoß | Glaskäfer | 0,85 | Bahn 5,6×1,7 | 0,3 | B, L, M | G8 Fläche zu lang (5,9) | 85e34b6 | ✓ N3: Bild, Messung |
| `gb_prism` Licht brechen | Glaskäfer | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ih_howl` Geheul | Schlittenhund | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ih_pounce` Niederreißen | Schlittenhund | 0,6 | Bahn 6,1×1,4 | 0,26 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | ✓ N3: Bild, Messung |
| `ih_bite` Biss | Schlittenhund | 0,45 | Kegel 2,2 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `lm_dust` Flügelstaub | Lichtmotte | 0,7 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `lm_dive` Sturzflug | Lichtmotte | 0,65 | Bahn 6,1×1,3 | 0,26 | B, L, M | G8 Fläche zu lang (6,4) | 85e34b6 | ✓ N3: Bild, Messung |
| `crawler_spring` Schnellen | Kettenwurm | 0,95 | Bahn 8,9×1,9 | – | B, L, M | G8 Fläche zu kurz (8,8×1,4) | 85e34b6 | ✓ N3: Bild, Messung |
| `crawler_lash` Peitschen | Kettenwurm | 0,5 | Kegel 2,4 m, 2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `mender_rivet` Glühende Niete | Flickgeselle | 0,7 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mender_weld` Panzerblech anschweißen | Flickgeselle | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mender_wrench` Schraubenschlüssel | Flickgeselle | 0,5 | Kegel 2,3 m, 1,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `mender_fix` Bolzen festdrehen | Flickgeselle | 0,5 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `lost_claw` Klauenhieb | Verlorener | 0,5 | Kegel 2,2 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `lost_lunge` Verzweifelter Sprung | Verlorener | 0,65 | Bahn 4,3×1,5 | 0,18 | B, L, M | G8 Fläche zu lang (4,8) | 85e34b6 | ✓ N3: Bild, Messung |
| `lf_cast` Köder auswerfen | Irrlichtfischer | 0,7 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `lf_whip` Angelhaken | Irrlichtfischer | 0,7 | Bahn 6×0,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `lf_slip` Wegrutschen | Irrlichtfischer | 0,45 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mi_flash` Mit dem Spiegel blenden | Spiegelträger | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mi_spear` Speerstoß | Spiegelträger | 0,7 | Bahn 3,4×1,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `mw_call` Schattlinge rufen | Nebelhexe | 1,3 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mw_hex` Hexenkreis | Nebelhexe | 0,5 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mw_mist` Nebelschritt | Nebelhexe | 0,45 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `mw_bolt` Nebelpfeil | Nebelhexe | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `nm_dust` Staubiger Vorbeiflug | Nachtfalter | 0,6 | Bahn 7×1,4 | – | B, L, M | G8 Fläche zu lang (7,2×1,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `nm_dive` Sturzflug | Nachtfalter | 0,65 | Bahn 6,5×1,3 | 0,28 | B, L, M | G8 Fläche zu lang (6,8) | 85e34b6 | ✓ N3: Bild, Messung |
| `nm_sting` Rüsselstich | Nachtfalter | 0,45 | Kegel 2 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `oc_ladle` Schöpfkelle | Ölträger | 0,6 | Kegel 2,6 m, 1,8 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `oc_throw` Öl werfen | Ölträger | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `rw_crush` Schwerer Arm | Schneegänger | 0,95 | Bahn 3,5×1,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `rw_wedge` Eiskeil | Schneegänger | 0,6 | Kegel 2,4 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ra_volley` Pfeilregen | Ruinenschütze | 0,6 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `ra_kick` Tritt | Ruinenschütze | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ra_shot` Gezielter Schuss | Ruinenschütze | 0,85 | Bahn 13,7×0,56 | – | B, L, M | G8 Fläche zu kurz (13×0,5) | 85e34b6 | ✓ N3: Bild, Messung |
| `sj_howl` Heulen | Sandschakal | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `sj_leap` Sprung aus dem Dunkeln | Sandschakal | 0,6 | Bahn 5,4×1,4 | 0,24 | B, L, M | G8 Fläche zu lang (5,6) | 85e34b6 | ✓ N3: Bild, Messung |
| `sj_bite` Biss | Sandschakal | 0,45 | Kegel 2,2 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vs_slam` Mit beiden Armen | Vogelscheuche | 1,2 | Kreis 2,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vs_sweep` Balken schwingen | Vogelscheuche | 1 | Kegel 4,9 m, 2,8 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vs_crows` Krähen werfen | Vogelscheuche | 0,95 | Kegel 4 m, 1,1 | – | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sl_scratch` Kratzen | Schattling | 0,45 | Kegel 1,7 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sl_leap` Anspringen | Schattling | 0,5 | Bahn 3,5×1,1 | 0,16 | B, L, M | G8 Fläche zu lang (4) | 85e34b6 | ✓ N3: Bild, Messung |
| `sh_slash` Schattenschnitt | Schattenjäger | 0,45 | Kegel 3 m, 1,7 | 0 / 0,26 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sh_backstab` Rückenstich | Schattenjäger | 0,5 | Bahn 2,6×1,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sh_shadowstep` Schattenschritt | Schattenjäger | 0,55 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `sc_slam` Scherenschlag | Panzerkrabbe | 1 | Kreis 2,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sc_scuttle` Seitenlauf | Panzerkrabbe | 0,7 | Bahn 7,6×2 | – | B, L, M | G9 traf nur die ersten 4 von 7 m | 85e34b6 | ✓ N3: Bild, Messung |
| `sc_pinch` Zukneifen | Panzerkrabbe | 0,6 | Kegel 2,9 m, 1,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ld_crush` Laden niederschlagen | Ladenträger | 1,05 | Bahn 4,2×2,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ld_shove` Laden vorstoßen | Ladenträger | 0,6 | Bahn 2,8×2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sn_dive` Eingraben | Schneegräber | 0,55 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `sn_claw` Grabkralle | Schneegräber | 0,5 | Kegel 2,4 m, 2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sn_erupt` Aufbrechen | Schneegräber | 0,85 | Kreis 2,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `xbow_kick` Tritt | Armbrustschütze | 0,45 | Kegel 2,1 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `xbow_bolt` Schwerer Bolzen | Armbrustschütze | 1,4 | Bahn 15×0,56 | – | B, L, M | G8 Fläche zu kurz (14) | 85e34b6 | ✓ N3: Bild, Messung |
| `xbow_reload` Armbrust spannen | Armbrustschütze | 0,45 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `drum_march` Marschtakt | Trommlerin | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `drum_boom` Paukenschlag | Trommlerin | 0,85 | Kegel 4 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `hook_throw` Haken werfen | Kettenwerfer | 0,8 | Bahn 11,6×0,8 | – | B, L, M | G8 Fläche zu kurz (10,4) | 85e34b6 | ✓ N3: Bild, Messung |
| `hook_lash` Kettenhieb | Kettenwerfer | 0,6 | Kegel 3 m, 2,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `medic_raise` Aufrichten | Feldhelfer | 0,5 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `medic_salve` Verband anlegen | Feldhelfer | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `medic_knife` Knochensäge | Feldhelfer | 0,5 | Kegel 2,1 m, 1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `pike_lunge` Ausfall | Pikenier | 0,9 | Bahn 6,9×1 | 0,2 | B, L, M | G8 Fläche zu lang (7,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `pike_shaft` Schaftstoß | Pikenier | 0,45 | Kegel 2,2 m, 1,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `pike_thrust` Langer Stich | Pikenier | 0,65 | Bahn 4,8×0,9 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sapper_stakes` Pfähle einschlagen | Schanzgräber | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `sapper_hammer` Rammhammer | Schanzgräber | 1,1 | Kreis 2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sapper_spade` Schaufelhieb | Schanzgräber | 0,75 | Kegel 3 m, 2,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `shield_edge` Schildkante | Schildknecht | 0,95 | Bahn 3,2×1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `shield_shove` Schildstoß | Schildknecht | 0,6 | Kegel 2,5 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `se_drain` Seelensog | Seelenfresser | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `se_burst` Hungerstoß | Seelenfresser | 0,85 | Kreis 3,1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `se_bite` Seelenbiss | Seelenfresser | 0,5 | Kegel 2,2 m, 1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `sg_cry` Kreischen | Sturmmöwe | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `sg_dive` Sturzflug | Sturmmöwe | 0,75 | Bahn 9,4×1,3 | – | B, L, M | G9 traf in der Mitte doppelt, ließ Lücken | 85e34b6 | ✓ N3: Bild, Messung |
| `sg_peck` Schnabelhieb | Sturmmöwe | 0,45 | Kegel 2,1 m, 1,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tb_charge` Dornensturm | Dornenbestie | 0,9 | Bahn 10,8×1,8 | – | B, L, M | G8 Fläche zu lang (11,2) | 85e34b6 | ✓ N3: Bild, Messung |
| `tb_spikes` Dornensalve | Dornenbestie | 0,7 | Kegel 7,4 m, 1,25 | – | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tb_bite` Dornenbiss | Dornenbestie | 0,45 | Kegel 2,4 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tp_mend` Gezeitensegen | Gezeitenpriester | 1,1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tp_veil` Wasserschleier | Gezeitenpriester | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tp_wave` Brandungsstoß | Gezeitenpriester | 0,85 | Bahn 6×3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tp_bolt` Salzlanze | Gezeitenpriester | 0,8 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tg_wake` Erwachen | Gruftwächter | 1 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `tg_slam` Sichel in den Boden | Gruftwächter | 1,25 | Kreis 2,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `tg_scythe` Weite Sichel | Gruftwächter | 1,1 | Kegel 4,9 m, 2,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `td_dive` Eingraben | Stollengräber | 0,6 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `td_shovel` Erde ins Gesicht | Stollengräber | 0,6 | Kegel 4,8 m, 1 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `td_pick` Spitzhacke | Stollengräber | 0,85 | Bahn 3,2×1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `td_erupt` Hervorbrechen | Stollengräber | 0,85 | Kreis 2,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vk_smother` Unter das Tuch ziehen | Tuchgänger | 0,95 | Kreis 1,7 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `vk_grasp` Zugreifen | Tuchgänger | 0,55 | Kegel 2,3 m, 1,5 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wl_shriek` „Da sind sie!“ | Horcherin | 1,7 | Kreis 3,4 | – | B, L, M | G8 nur 0,12 s Vorwarnung | 85e34b6 | ✓ N3: Bild, Messung |
| `wl_throw` Blechnapf | Horcherin | 0,75 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `wl_poke` Trichterhieb | Horcherin | 0,45 | Kegel 2,2 m, 1,2 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `hound_heel` Fersenbiss | Kriegshund | 0,5 | Bahn 3,1×1,1 | 0,16 | B, L, M | G8 Fläche zu lang (3,7) | 85e34b6 | ✓ N3: Bild, Messung |
| `hound_snap` Zuschnappen | Kriegshund | 0,45 | Kegel 2 m, 1,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wt_flare` Gestohlene Glut | Wärmedieb | 0,95 | Kreis 3,3 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `wt_sap` Wärme stehlen | Wärmedieb | 0,9 | keine | – | B, L, M | kein Fund | – | ✓ N3: Bild |
| `wt_grab` Klamme Finger | Wärmedieb | 0,5 | Kegel 2,2 m, 1,4 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |
| `ws_hook` Enterhaken | Ertrunkener Matrose | 0,85 | Bahn 10×0,8 | – | B, L, M | G8 Fläche zu kurz (9) | 85e34b6 | ✓ N3: Bild, Messung |
| `ws_slash` Entermesser | Ertrunkener Matrose | 0,5 | Kegel 2,4 m, 1,6 | 0 | B, L, M | kein Fund | – | ✓ N3: Bild, Messung |

68 Figuren, 230 Fähigkeiten.

## Tests auf dem Endstand der ersten Session

`npx tsc --noEmit` ohne Fehler. Jede Datei einzeln gelaufen: alle KI-, Boss-, Jagd- und Auftragstests samt `sim.speed`, alle `figures.*` und `modelle.*`, `render.motion`, `render.fx*`, `render.stage`, `render.visible`, `render.kosten` und `laden`. Nach der letzten Änderung (Schanzgräber) nur die Dateien wiederholt, die ihn prüfen. Übrige Tests (Oberfläche, Ton, Netz, Karten) liefen hier nicht.

## Bewusst so belassen

- (überholt, siehe F3) Sprungangriffe trafen in der Mitte der Bahn nicht, obwohl die Fläche dort rot war.
- Fächer zeigen nur die Richtung, die Geschosse fliegen sichtbar weiter.
- (überholt, siehe F3) `im_anchor`: Fläche und Treffer sind jetzt beide 2,8 m breit.
- Hauptleute verlassen ihren Kampfplatz nicht. In der Wegprüfung „stehen“ sie deshalb.
- Ölträger: Der schwarze Punkt unter dem Krug ist ein fallender Tropfen.
- (überholt, siehe F1) Ertrunkener Matrose: Das linke Auge sitzt frei in der Höhle.

## Nicht prüfbar

- Echte Telefone und Zuspiel über das Netz: hier nicht vorhanden.
- 60 und 120 Bilder je Sekunde mit bloßem Auge: Hier rechnet kein Grafikchip. Ruckfreiheit messen nur die Tests der Bewegung.

## Für andere Bereiche

- **Bosse:** Die Rammläufe über `chargeTick` haben vermutlich auch zu kurze Warnbahnen: `wk_dash`, `wb_ram`, `sg_drive`, `bo_rush`, `bw_slide`, `to_charge`, vielleicht auch Ofenwärter, Netzmeister, Schneewärter und `fg_shadowrush`. Nach der Formel fehlen vorn 0,5 bis 0,8 m (Sprung + 0,6 · Radius + Breite). Messbar mit `tests/ai.flaechen.kit.ts`, nicht nachgemessen.
- **Bosse:** `al_blind` (Fußrutschen) und `fc_fogstep` (Futter blitzt auf) stehen in `animationen-A6.md` noch offen.
- **Helden, Bewohner, Bosse (G12, auf dem gemeinsamen Stand nachgemessen):** 13 Dateien haben 1.500 bis 3.000 Kantenpunkte verloren, ihre harten Kanten sind rund: `arcanist`, `fleet_captain`, `npc_guest_chainforge`, `npc_guest_lodge`, `npc_guest_shepherd`, `npc_kid`, `npc_lore`, `npc_merchant`, `npc_swantje`, `npc_woodcutter`, `npc_woodcutter1`, `npc_woodcutter2`, `npc_ysolde`. Sie wurden mit der alten Fassung von `nachbessern.mjs` bearbeitet (Beispiel `npc_ysolde`: 9.435 → 6.595 verschiedene Punkte). Abhilfe: Datei aus dem Stand davor holen, die Schritte mit der heutigen Fassung wiederholen, zuletzt `rueckseiten.mjs`.
- **Erledigt (F8), Wegfindung für Helden und Begleiter:** Im Versunkenen Heiligtum (Auftrag `sanctum_copper`, Startwert 303) zeigt das mittlere Wegnetz aus einer Nische bei 35,5/118,5 durch die Mauer. Das kleine Netz und `detour` kennen den Weg. Gegner und Begleiter lösen sich im Spiel mit `detour`, der Testspieler jetzt mit dem kleinen Netz.

## Für den Lead

- **Rot auf dem gemeinsamen Stand** (Hauptzweig, eingemischt am 29.12.; dieser Zweig weicht davon nur beim Schanzgräber und in diesem Protokoll ab):
  - `figures.durchblick.beute.a` bis `.e`: sieben Umhänge zeigen Löcher von 189 bis 332 cm² (Grenze überschritten in allen drei Stufen): `o_shroud_leaf`, `_torn`, `_scales`, `_sheet`, `_raven`, `_net`, `_pelt`. Der Test nennt `rueckseiten.mjs --beute`.
  - `figures.durchblick.e`: `film_keeper_s`, 292 cm² in Bewegung (Nahdatei).
  - `ai.doors.a`, Wärter `belfry`: Mit der Regel dauert der Kampf 240,8 s, erlaubt sind 220,1 s.
  - `ai.doors.a` und `figures.durchblick.e` waren vor dem Einmischen hier grün.
- Kettenteile und Würfe der KI ändern den Ablauf ganzer Testläufe. Der Fall 303 oben trat erst durch einen anderen Kampfverlauf auf; auf dem Hauptzweig gelingt er. 30 Läufe mit verschiedenen Startwerten: alle gewonnen.
- Der Testspieler (`tests/world.bot.ts`) wurde erweitert, keine Grenze verändert.

## Nachprüfung

Zweite Session (N3). Alle 68 Figuren von acht Seiten im Stand und im Lauf, Hände von sechs Seiten, Köpfe aus sechs Winkeln in allen drei Netzstufen; alle 230 Fähigkeiten, Taumeln und Tod je zu sieben Zeitpunkten; Hauptleute zusätzlich in Phase 2, beim Phasenwechsel und im Tod bis 3,6 s; Warnflächen Punkt für Punkt gegen die Treffer gerechnet (rot gezeigt, aber nie getroffen, und umgekehrt); Wege auf 36 Karten, rund 11.000 Stück; alle elf Jagden vom Brett bis zum Kettenglied im echten Spiel (Telefonansicht 852 × 393), mit Phase 2, Flucht und Tod.

| Nr. | Was | Ursache | Behoben |
|---|---|---|---|
| F1 | Ertrunkener Matrose: linkes Auge am Rand der Höhle | Die Vorlage setzte das Leuchten an den Rand der Höhle | Neu gezeichnet, mittig in der Höhle (749445da) |
| F2 | Bei 24 Gegnern schrumpften die leuchtenden Augen in der mittleren und fernen Netzstufe, teils bis auf nichts. Das Telefon zeigt fast nur diese beiden Stufen | Das Vergröbern warf die kleinen Augendreiecke weg oder ließ die gröbere Haut davor stehen | Augen aus dem vollen Netz in jede Stufe übernommen, knapp vor der Haut (Werkzeug `marks`, 749445da; beim zerlegten Ritter hinten geschlossen, bcd863f9). Test `modelle.augen.test.ts`, 25 Fehlschläge auf dem alten Stand |
| F3 | Sprünge trafen in der Mitte ihrer roten Bahn nicht, bei mehr als zwölf Fähigkeiten; `im_anchor` und `tj_belly` trafen schmaler als angesagt | Der Treffer zählte nur am Landeplatz, die Bahn zeigte den ganzen Weg | Wer beim Sprung überlaufen wird, wird getroffen (`passed` in `combat/actions.ts`); Anker 2,8 m, Bauchstoß so breit wie die Bahn (81e08dc3). Test „trifft auf der ganzen gezeigten Bahn“. Übrig sind höchstens fünf Randpunkte je Fähigkeit |
| F4 | Nebelhexe, Gezeitenpriester, Akolythin: Der Saum der langen Gewänder klappte je nach Startwert um bis zu 137° um | Die Stoffketten endeten 18 bis 54 cm unter dem Boden und knickten beim Aufsetzen | Kettenspitzen auf 5 cm über dem Boden, bei der Hexe 9 cm (Werkzeug `hem`, 242cc5b2). Test `figures.saum.test.ts`, drei Fehlschläge auf dem alten Stand |
| F5 | Lichtmotte: Von nah war ein Auge schwarz | Die Augenhöhle lag doppelt, die Tuschehülle der Kehrseite stand vor dem Leuchten | Kehrseite entfernt (Werkzeug `single`, 9ad26cfa), Test in `modelle.augen.test.ts` |
| F6 | Bunte Kleckse an der Maske der Akolythin, violetter Fleck auf der Nase des Verfluchten Ritters, heller Splitter in der Brust der Lichtmotte | Farbreste der Vorlage | Umgefärbt (242cc5b2, 9ad26cfa) |
| F7 | Die Jagdprüfung `e2e/jagd.mjs` brach am Brett und an der ersten Spur ab | Das Brett hat inzwischen eine Vorseite, der Segen erscheint später als die feste Wartezeit | Skript nachgeführt (9ad26cfa); am Spiel lag es nicht |
| F8 | Wegnetz: Mittelgroße Gegner blieben in engen Taschen stehen oder liefen gegen die Mauerecke, so im Heiligtum bei 35,5/118,5 | Außerhalb ihres Netzes gab es für sie keine Route und keinen geprüften Umweg | Letzter Ausweg über das kleine Netz (`snug` in `ai/nav.ts`, bbde5290). In der Nische hängen bei 0,5 m Halbmesser noch 3 von 204 Startplätzen (vorher 180), bei 0,55 m 7 von 200 (vorher 178). Test in `ai.nav.test.ts` |
| F9 | Nebelhexe: Im Fallen sah man je nach Zufall durch den Rock hindurch | `rueckseiten.mjs` rechnete jeden Durchgang mit demselben Zufall und übersah seltene Falten | 48 Durchgänge mit eigenem Startwert (1bbbcc00); danach bei 19 Startwerten keine offene Stelle, vorher bei elf von 19 (über 100 cm²) |
| F10 | Baldur: Das Weiß der Augen lief über die Wangen, die Pupillen klebten am Rand | Farbkleckse der Vorlage | Haut gesäubert, Augen gezeichnet (1094d252) |

![Augen des Verfluchten Ritters in der Spielstufe: oben vorher, unten nachher](fehler-gegner-augen.jpg)

### Tests der Nachprüfung

`npx tsc --noEmit` ohne Fehler. Auf dem gemeinsamen Stand (Zielzweig eingemischt) 171 Dateien mit 5.727 Tests: KI, Kampf, Bosse, Jagden, Aufträge, Figuren, Modelle, `render.kosten`, `render.fx`, `laden`. 5.724 grün; die drei roten schlagen auf dem Zielzweig ohne diese Änderungen genauso fehl und stehen unten bei den anderen Bereichen. Keine Grenze verändert, kein Test abgeschaltet.

### Offen

- Wegnetz: Ab 0,6 m Halbmesser ist die Lücke derselben Nische schlicht zu eng, solche Gegner bleiben darin stehen. Auf heutigen Karten kam der Fall nicht mehr vor. Über alle Karten hängen rund 0,1 % der Wege, so viele wie vorher.
- Gezeitenpriester: Bei einzelnen Startwerten knickt eine Bahn am Saum noch leicht (unter der Testgrenze von 75°), im Bild unauffällig.
- Prielaal: Seine Augen blieben, wie sie sind. Mehr Dreiecke lässt die Grenze der Datei nicht zu, und sie schrumpfen kaum.

### Für andere Bereiche (Nachprüfung)

- **Bosse, Bewohner:** Dieselbe Ursache wie F4 steckt in weiteren Figuren mit bodenlangem Stoff: `high_priest` (Spitze 59 cm unter dem Boden), `chain_master`, `light_keeper`, `soulcaller`, `councilman`, `npc_osric`, `house_steward`, `drowned_oracle`, `npc_maera`. Abhilfe: Eintrag `hem` in `nachbesserungen.mjs`, danach `rueckseiten.mjs`.
- **Bosse, Bewohner:** Ob ihre Augen in den groben Stufen schrumpfen (F2), ist nicht gemessen. Abhilfe wäre `marks`.
- **Bosse, roter Test auf dem gemeinsamen Stand:** `figures.durchblick.e.test.ts`, `fleet_captain`: 163 cm² offen in Bewegung (Grenze 150). Schon auf dem Zielzweig ohne diese Änderungen so, vermutlich dieselbe Ursache wie F9. Abhilfe: Eintrag in `MORE` in `rueckseiten.mjs`, dann das Werkzeug für ihn neu laufen lassen.
- **Bosse, roter Test auf dem gemeinsamen Stand:** `figures.seabosses.test.ts`, `fc_fogstep` reicht beim Auslösen nur 1,27 m vor, verlangt sind mehr als 1,5 m. Ebenso auf dem Zielzweig ohne diese Änderungen.
- **Karten, roter Test auf dem gemeinsamen Stand:** `missions.citadel.test.ts`, `cit_crystals`: Umriss zu 0,6988 gleich, verlangt sind mehr als 0,7. Ebenso auf dem Zielzweig ohne diese Änderungen.
- **Oberfläche:** Im Kampf mit Hauptleuten liegt „Kein Weg zurück“ über Ansagen („Baldur stellt seinen Schild quer!“). Hinweise laufen in der Warteschlange auch nach dem Sieg weiter: „Imke wirft den Anker und dreht sich um!“ erschien, als sie schon besiegt war. Gesehen im langsamen Prüfbrowser, 852 × 393.

### Für den Lead (Nachprüfung)

- Schanzgräber (`sol_sapper`), beide Hinweise erledigt: Der neuere Stand 5fccae12 reicht und ist hier wie auf dem Zielzweig drin. `modelle.spannung` und `figures.durchblick` sind grün; bei 20 Startwerten höchstens 80 cm² offen in Bewegung (Grenze 150). Ein neuer Lauf von `rueckseiten.mjs` ist nicht nötig.
- F3 macht Sprünge etwas gefährlicher: Wer in der roten Bahn stehen bleibt, wird jetzt wirklich getroffen. Fächer und Geschosse zeigen weiter nur die Richtung.
