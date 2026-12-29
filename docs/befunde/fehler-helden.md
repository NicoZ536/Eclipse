# Fehlersuche P1: Die vier Helden mit aller Ausrüstung

Vergleichsstand vor der Arbeit: `9cb81dd`. „Nachgeprüft“ heißt hier: von derselben Session mit demselben Bild oder derselben Messung. Den Haken einer zweiten Session (Ablauf, Schritt 5) gibt es noch nicht.

## Prüfliste

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Zeichen, alle 763 Grundformen | `tools/bilder/stuecke.mjs zeichen`, 15 Bögen | F1 | `imported/table.ts` | ja, Bild |
| Boden, alle 640 mit eigener Gestalt | `stuecke.mjs boden`, 18 Bögen, zwei Drehungen | F2 | `fx/loot.ts`, `fx/lootGear.ts` | ja, Bild und Test `items.zeichen` |
| Boden, 123 ohne eigene Gestalt | im Spiel, je Art eine von 23 Ersatzformen | keiner | – | – |
| Figur, 57 Trachten × 4 Helden, Stand | `tracht.mjs`, fünf Ansichten | F3, F4, F5, F7 | siehe Funde | ja, Bild |
| Figur, dieselben Trachten im Lauf | `tracht.mjs --clip run`, ein Augenblick, fünf Ansichten | keiner mehr | – | – |
| Rüstungs- und Waffenstufen 0–5, 12 Waffenarten | Aufstellung, eine Ansicht | keiner | – | – |
| 12 Waffenarten × alle Fähigkeiten und 15 Zustände | Bewegungsbögen von vorn und hinten, verkleinert zusammengestellt | F6, F9–F13 | siehe Funde | ja, Bild |
| Griff, zweite Hand, Waffe im Leib: 205 Waffen, 127 Nebenhände × alle Bewegungen | Messung, jetzt `figures.griff.stuecke.*`; zweite Runde: Nebenhände mit jeder Waffenart | 29 Werte über der Grenze | F14, L1 | ja, Dauertest über alle Stücke |
| Spielerfarben, 4 Sätze × 4 Helden | Aufstellung vorn und hinten | keiner | – | – |
| Umhänge, Haar, Schal | Bögen, `figures.stofflagen`, `figures.cloth*`, `figures.hair` | F6–F13 | `anim/chains.ts` u. a. | ja |
| Gesichter Arkanistin und Schattenläufer | `gesichter.mjs`, Nahstufe | F15 | `tools/modelle/nachbessern.mjs` | ja, Bild |
| Ruhegesten, je drei | Bogen, eine Ansicht | keiner | – | – |
| Netzstufen niedrig, mittel, hoch | Spielkamera, nur aus der Ferne; dazu `figures.durchblick` | keiner | – | – |
| 40 Klassenfähigkeiten, alle Waffenschläge, 7 Sonderfähigkeiten je Held mit Effekt | im Spiel ausgelöst, sechs Augenblicke, eine Blickrichtung | F16 | `fx/slashes.ts` | ja, Bild |
| Wanken, Benommen, Deckung, Parade, Rolle, Niedergehen, Aufstehen, Jubel im Spiel (offen aus A1) | im Spiel, eine Waffenart je Held | keiner | – | – |

## Funde

| Nr. | Was | Ursache | behoben in | Test |
|---|---|---|---|---|
| F1 | Fünf Ringe als Zeichen unkenntlich (`judge`, `fleet`, `digger`, `trader`, `vigil`) | Modelldatei zu fein | zurück zum Bauplan, `imported/table.ts` | `ui.umrisse`, `items` |
| F2 | Paare und Schwert mit Schild am Boden doppelt oder nur eine Hand; Helmzier lose und riesig | Gegenstück wurde zweimal gezeichnet, Dateien ohne ihren Aufbau | `fx/loot.ts`, `fx/lootGear.ts`, `data/items/arsenal.ts` | `items.zeichen` |
| F3 | Stern auf Umhang und Bahn gerissen, geknittert | grobe Zerlegung des Aufnähers | `core/sculpt.ts` `patch` | `figures.heroes` |
| F4 | Rauchmäntel standen als Klotz ab, Schal steckte darin | starrer Sitz | `gear/frames.ts` `back`, `gear/wear.ts`, `models/shade.ts` | `figures.sitz`, `figures.durchblick.beute` |
| F5 | Phiolen am Gürtel ein Leuchtfleck | keine Kanten dazwischen | `looks/offhands.ts` | – |
| F6 | Schal schlug bei schnellen Hieben über die Kapuze (Fassung 78) | Kette ohne Obergrenze | `models/shade.ts` | `figures.stofflagen` |
| F7 | Wächter: Schenkel und Beinschutz durch die vordere Bahn; Ferse durch den Umhang | falsche Außenrichtung; Stiefel fehlten im Körpermodell | `models/guardian.ts` | `figures.stofflagen` |
| F8 | Seelenrufer: Stiefelzier durch den Rock, Gurt und Robe durch den Umhang, Buch im Schnabel | Abstände | `models/soulcaller.ts`, `gear/frames.ts` | `figures.sitz` |
| F9 | Haar der Arkanistin stach durch den Umhang und umgekehrt | Lagen kannten einander nicht | `anim/chains.ts` `lie` | `figures.stofflagen` |
| F10 | Gefallene: Umhang stand wie ein Brett, Haar bis 1,2 m im Boden | Formkraft auch im Liegen | `anim/chains.ts`, nur Helden, Begleiter, Bewohner | `figures.stofflagen` |
| F11 | Stabende stieß durch Rücken und Umhang | Umhang wich nur dem Körper aus | `anim/chains.ts` `rod`, `figure.ts` | `figures.stofflagen` |
| F12 | Fersen des Seelenrufers im Ausfall durch den Umhang | Punkt zwischen zwei Gelenken | `anim/chains.ts` `seat` | – |
| F13 | Benommen lag der lange Stab quer im Rücken | gemeinsame Haltung aller Waffen | `anim/clips.ts` `STUN_STAFF` | `figures.griff` |
| F14 | Totemkopf und Fährmannsstab in der Kapuze, Kettenbuch in der Robe, große Schilde in der Brust | Haltung in Wanken und Knien | `models/soulcaller.ts`, `anim/clips.ts` | `figures.griff.stuecke.*` |
| F15 | Äußeres Brauenende der Arkanistin stand bis 8 mm ab | Zug folgte der Schläfe nicht | `tools/modelle/nachbessern.mjs` (`cling`), beide Modelldateien | – |
| F16 | Schweif der Rundumklinge gerade abgeschnitten | volle Kreise liefen an der Naht nicht aus | `fx/slashes.ts` | – |

Eigene Rückschritte, vom vollen Testlauf gefunden und behoben: Rauchmäntel ohne Innenseite (Loch von vorn), offener Saum bei `film_keeper_s`, Fährmannsstab benommen in der Kapuze.

## Zweite Runde (Rückmeldung des Leads)

| Nr. | Was | Lösung | gesichert durch |
|---|---|---|---|
| L1 | Zwölf Waffen über der Messgrenze | Haltungen einzeln angepasst: `run_r` und Zauber der Stäbe, Rolle beidhändig je Waffenart, Wiederbeleben, Banner der Wacht, Wurf mit Stab, Sturz | `figures.griff.stuecke.*`: jedes Stück in jeder Bewegung |
| L2 | `o_shroud_net`, `_pelt`, `_torn` | dicht von allen Seiten, alle sieben Rauchmäntel; diese drei sitzen starr und stehen darum weiter etwas ab | `figures.durchblick.beute` |
| L5 | Trachten in Rolle, Angriff, Jubel; Nahstufe | alle 57 je Held in einem Augenblick je Bewegung angesehen, fünf Ansichten aufgenommen, zwei davon vergrößert geprüft; Nahstufe an Kopf und Brust | – |
| L5 | Nebenhände mit der zweiten und dritten Waffenart | gemessen; dabei acht Laternen, Glocken und Urnen mit Totem gefunden (Benommen) und behoben | `figures.griff.stuecke.*` |
| L6 | Rückenstücke des Wächters | alle 27 werden gezeichnet: Der Strahlenkranz rückt darüber und dahinter, der Umhang darunter durch, Schild und Feldzeichen weichen aus | Bild, Stand und Lauf |
| L8 | Schal des Schattenläufers über der Kapuze | **mein Irrtum:** Vergrößert und gemessen bleibt er im Lauf mit allen drei Waffenarten darunter. Der höchste Wert sind 3 cm in `dance_of_darkness`. Nichts geändert | `figures.stofflagen`, alle Waffen und Bewegungen |
| neu | Arkanistin: Im Ausweichsprung lag das Haar in 295 von 624 Bildern unter dem Umhang | Haar darf so schnell und so flach liegen wie der fliegende Umhang; jetzt 17 von 624, höchstens 4 Bilder am Stück | `figures.stofflagen` |

## Offen, für den Lead

- **L3, Rechenzeit** (µs je Bild und Figur im Lauf, Vergleichsstand → jetzt): Arkanistin rund 25 → 38, Seelenrufer 22 → 27, Wächter 22 → 25, Schattenläufer im Rahmen der Streuung. Vom Lead angenommen, steht in `leistung-notizen.md`.
- **L4** „Unerschütterlich“ dauert in der Simulation 0,13 s, die Haltung bleibt ein kurzer Ruck.
- **L7** `j_ring_vigil` steht nicht auf der Streichliste in `items-schmuck.md`, zurückgestellt nach Ansicht; vom Lead angenommen.
- **Nicht geprüft:** 120 Bilder je Sekunde im Bild, Telefon, Mehrspielermodus; Trachten in Bewegung nur in je einem Augenblick.

## Für andere Bereiche

- `Sculpt.patch` (F3) zeichnet auch Aufnäher anderer Figuren. Deren Tests sind grün, angesehen habe ich sie nicht.
- `anim/chains.ts`: `rod` gilt für Begleiter und Bewohner mit Stäben ab 30 cm Überstand, `seat` für jeden Umhang, dessen erste Kapsel der Rumpf ist, also auch bei Gegnern und Bossen (P2–P4). Tests grün, Bilder nicht angesehen.
- `slashes.ts` (F16) ändert auch volle Kreise der Gegner.
- Im Hauptzweig (Stand der letzten Einmischung, ohne meine Änderungen nachgemessen) sind drei Tests rot, alle bei Gegnern: `figures.durchblick.e` für `fleet_captain` (161 cm² offene Rückseite) und `mist_witch` (239 cm²), dazu `figures.seabosses`: `fc_fogstep` reicht im Bild der Auslösung nur 1,27 statt 1,5 nach vorn (P3/P4).

## Alle 763 Stücke

Z = Zeichen angesehen · B = am Boden angesehen · E = am Boden über die Ersatzform seiner Art geprüft · S = an der Figur im Stand · L = an der Figur im Lauf · T = trägt die Grundform der Rüstungs- oder Waffenstufe, über die Stufen geprüft · M = in allen Bewegungen gemessen. Ringe und Amulette sind an der Figur nicht zu sehen.

| Kennung | Name | Platz | geprüft | Befund |
|---|---|---|---|---|
| `w_sword_shield_1` | Wehrklinge | weapon | Z E T M | ohne Befund |
| `w_sword_shield_2` | Rittergarnitur | weapon | Z E T M | ohne Befund |
| `w_sword_shield_3` | Königswehr | weapon | Z E T M | ohne Befund |
| `w_hammer_1` | Steinhammer | weapon | Z E T M | ohne Befund |
| `w_hammer_2` | Kriegshammer | weapon | Z E T M | ohne Befund |
| `w_hammer_3` | Glockenbrecher | weapon | Z E T M | ohne Befund |
| `w_greatsword_1` | Großschwert | weapon | Z E T M | ohne Befund |
| `w_greatsword_2` | Richtschwert | weapon | Z E T M | ohne Befund |
| `w_greatsword_3` | Bannerschwert | weapon | Z E T M | ohne Befund |
| `w_daggers_1` | Doppeldolche | weapon | Z E T M | ohne Befund |
| `w_daggers_2` | Stilette | weapon | Z E T M | ohne Befund |
| `w_daggers_3` | Zwillingsfänge | weapon | Z E T M | ohne Befund |
| `w_shortsword_1` | Kurzschwert | weapon | Z E T M | ohne Befund |
| `w_shortsword_2` | Fechtklinge | weapon | Z E T M | ohne Befund |
| `w_shortsword_3` | Meuchelschwert | weapon | Z E T M | ohne Befund |
| `w_shadowblades_1` | Schattenklingen | weapon | Z E T M | ohne Befund |
| `w_shadowblades_2` | Nachtklingen | weapon | Z E T M | ohne Befund |
| `w_shadowblades_3` | Finsternisklingen | weapon | Z E T M | ohne Befund |
| `w_staff_1` | Eschenstab | weapon | Z E T M | ohne Befund |
| `w_staff_2` | Runenstab | weapon | Z E T M | ohne Befund |
| `w_staff_3` | Sternenstab | weapon | Z E T M | ohne Befund |
| `w_runefocus_1` | Runenfokus | weapon | Z E T M | ohne Befund |
| `w_runefocus_2` | Siegelfokus | weapon | Z E T M | ohne Befund |
| `w_runefocus_3` | Orakelfokus | weapon | Z E T M | ohne Befund |
| `w_crystal_1` | Rohkristall | weapon | Z E T M | ohne Befund |
| `w_crystal_2` | Prismenkristall | weapon | Z E T M | ohne Befund |
| `w_crystal_3` | Seelenkristall | weapon | Z E T M | ohne Befund |
| `w_soulstaff_1` | Knochenstab | weapon | Z E T M | ohne Befund |
| `w_soulstaff_2` | Seelenstab | weapon | Z E T M | ohne Befund |
| `w_soulstaff_3` | Ahnenstab | weapon | Z E T M | ohne Befund |
| `w_totem_1` | Holztotem | weapon | Z E T M | ohne Befund |
| `w_totem_2` | Geistertotem | weapon | Z E T M | ohne Befund |
| `w_totem_3` | Urtotem | weapon | Z E T M | ohne Befund |
| `w_cursedbook_1` | Totenbuch | weapon | Z E T M | ohne Befund |
| `w_cursedbook_2` | Fluchbuch | weapon | Z E T M | ohne Befund |
| `w_cursedbook_3` | Schwarzbuch | weapon | Z E T M | ohne Befund |
| `o_shield_1` | Holzschild | offhand | Z E T M | ohne Befund |
| `o_shield_2` | Turmschild | offhand | Z E T M | ohne Befund |
| `o_shield_3` | Wappenschild | offhand | Z E T M | ohne Befund |
| `o_horn_1` | Rufhorn | offhand | Z E T M | ohne Befund |
| `o_horn_2` | Kriegshorn | offhand | Z E T M | ohne Befund |
| `o_horn_3` | Heerhorn | offhand | Z E T M | ohne Befund |
| `o_vials_1` | Giftphiolen | offhand | Z E T M | ohne Befund |
| `o_vials_2` | Natternphiolen | offhand | Z E T M | ohne Befund |
| `o_vials_3` | Witwenphiolen | offhand | Z E T M | ohne Befund |
| `o_cloak_1` | Rauchmantel | offhand | Z E T M | ohne Befund |
| `o_cloak_2` | Nebelmantel | offhand | Z E T M | ohne Befund |
| `o_cloak_3` | Nachtmantel | offhand | Z E T M | ohne Befund |
| `o_tome_1` | Foliant | offhand | Z E T M | ohne Befund |
| `o_tome_2` | Runenfoliant | offhand | Z E T M | ohne Befund |
| `o_tome_3` | Sternenfoliant | offhand | Z E T M | ohne Befund |
| `o_ward_1` | Schutzrune | offhand | Z E T M | ohne Befund |
| `o_ward_2` | Bannrune | offhand | Z E T M | ohne Befund |
| `o_ward_3` | Ewigkeitsrune | offhand | Z E T M | ohne Befund |
| `o_lantern_1` | Laterne | offhand | Z E T M | ohne Befund |
| `o_lantern_2` | Seelenlaterne | offhand | Z E T M | ohne Befund |
| `o_lantern_3` | Ahnenlaterne | offhand | Z E T M | ohne Befund |
| `o_charm_1` | Knochentalisman | offhand | Z E T M | ohne Befund |
| `o_charm_2` | Schädeltalisman | offhand | Z E T M | ohne Befund |
| `o_charm_3` | Totentalisman | offhand | Z E T M | ohne Befund |
| `a_helm_heavy_1` | Eisenhelm | helm | Z E T | ohne Befund |
| `a_helm_heavy_2` | Visierhelm | helm | Z E T | ohne Befund |
| `a_helm_heavy_3` | Kronhelm | helm | Z E T | ohne Befund |
| `a_helm_light_1` | Lederkappe | helm | Z E T | ohne Befund |
| `a_helm_light_2` | Jägerhaube | helm | Z E T | ohne Befund |
| `a_helm_light_3` | Nachthaube | helm | Z E T | ohne Befund |
| `a_helm_cloth_1` | Kapuze | helm | Z E T | ohne Befund |
| `a_helm_cloth_2` | Runenkapuze | helm | Z E T | ohne Befund |
| `a_helm_cloth_3` | Seherhaube | helm | Z E T | ohne Befund |
| `a_chest_heavy_1` | Kettenhemd | chest | Z E T | ohne Befund |
| `a_chest_heavy_2` | Plattenpanzer | chest | Z E T | ohne Befund |
| `a_chest_heavy_3` | Königsharnisch | chest | Z E T | ohne Befund |
| `a_chest_light_1` | Lederwams | chest | Z E T | ohne Befund |
| `a_chest_light_2` | Schuppenwams | chest | Z E T | ohne Befund |
| `a_chest_light_3` | Schattenwams | chest | Z E T | ohne Befund |
| `a_chest_cloth_1` | Wollrobe | chest | Z E T | ohne Befund |
| `a_chest_cloth_2` | Runenrobe | chest | Z E T | ohne Befund |
| `a_chest_cloth_3` | Sternenrobe | chest | Z E T | ohne Befund |
| `a_gloves_heavy_1` | Eisenfäuste | gloves | Z E T | ohne Befund |
| `a_gloves_heavy_2` | Panzerhandschuhe | gloves | Z E T | ohne Befund |
| `a_gloves_heavy_3` | Kampfgreifen | gloves | Z E T | ohne Befund |
| `a_gloves_light_1` | Lederhandschuhe | gloves | Z E T | ohne Befund |
| `a_gloves_light_2` | Jägergriffe | gloves | Z E T | ohne Befund |
| `a_gloves_light_3` | Klauengriffe | gloves | Z E T | ohne Befund |
| `a_gloves_cloth_1` | Stoffbinden | gloves | Z E T | ohne Befund |
| `a_gloves_cloth_2` | Runenbinden | gloves | Z E T | ohne Befund |
| `a_gloves_cloth_3` | Weihebinden | gloves | Z E T | ohne Befund |
| `a_legs_heavy_1` | Kettenbeinlinge | legs | Z E T | ohne Befund |
| `a_legs_heavy_2` | Beinschienen | legs | Z E T | ohne Befund |
| `a_legs_heavy_3` | Schlachtschienen | legs | Z E T | ohne Befund |
| `a_legs_light_1` | Lederhosen | legs | Z E T | ohne Befund |
| `a_legs_light_2` | Schuppenhosen | legs | Z E T | ohne Befund |
| `a_legs_light_3` | Pirschhosen | legs | Z E T | ohne Befund |
| `a_legs_cloth_1` | Wickelbeinkleider | legs | Z E T | ohne Befund |
| `a_legs_cloth_2` | Runenbeinkleider | legs | Z E T | ohne Befund |
| `a_legs_cloth_3` | Sternenbeinkleider | legs | Z E T | ohne Befund |
| `a_boots_heavy_1` | Eisenstiefel | boots | Z E T | ohne Befund |
| `a_boots_heavy_2` | Panzerstiefel | boots | Z E T | ohne Befund |
| `a_boots_heavy_3` | Sturmstiefel | boots | Z E T | ohne Befund |
| `a_boots_light_1` | Lederstiefel | boots | Z E T | ohne Befund |
| `a_boots_light_2` | Läuferstiefel | boots | Z E T | ohne Befund |
| `a_boots_light_3` | Schleichstiefel | boots | Z E T | ohne Befund |
| `a_boots_cloth_1` | Pilgerschuhe | boots | Z E T | ohne Befund |
| `a_boots_cloth_2` | Runenschuhe | boots | Z E T | ohne Befund |
| `a_boots_cloth_3` | Wolkenschuhe | boots | Z E T | ohne Befund |
| `j_amulet_life_1` | Knochenanhänger | amulet | Z E | ohne Befund |
| `j_amulet_life_2` | Blutstein | amulet | Z E | ohne Befund |
| `j_amulet_life_3` | Herzstein | amulet | Z E | ohne Befund |
| `j_amulet_might_1` | Klauenkette | amulet | Z E | ohne Befund |
| `j_amulet_might_2` | Siegelkette | amulet | Z E | ohne Befund |
| `j_amulet_might_3` | Kronkette | amulet | Z E | ohne Befund |
| `j_amulet_mind_1` | Mondanhänger | amulet | Z E | ohne Befund |
| `j_amulet_mind_2` | Runenanhänger | amulet | Z E | ohne Befund |
| `j_amulet_mind_3` | Sternenanhänger | amulet | Z E | ohne Befund |
| `j_ring_edge_1` | Kupferring | ring | Z E | ohne Befund |
| `j_ring_edge_2` | Dornenring | ring | Z E | ohne Befund |
| `j_ring_edge_3` | Blutring | ring | Z E | ohne Befund |
| `j_ring_ward_1` | Eisenring | ring | Z E | ohne Befund |
| `j_ring_ward_2` | Bannring | ring | Z E | ohne Befund |
| `j_ring_ward_3` | Schwurring | ring | Z E | ohne Befund |
| `j_ring_flow_1` | Silberring | ring | Z E | ohne Befund |
| `j_ring_flow_2` | Mondring | ring | Z E | ohne Befund |
| `j_ring_flow_3` | Seelenring | ring | Z E | ohne Befund |
| `w_sword_shield_thornguard` | Dornhut | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_antlerward` | Geweihwehr | weapon | Z B S L M | kniend in der Brust → behoben (F14) |
| `w_sword_shield_gatewatch` | Torwacht | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_tideward` | Gezeitenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_chainmaster` | Kettenmeister | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_coronaedge` | Kranzklinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_journeyman` | Gesellenstück | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_sword_shield_caravaner` | Karawanensäbel | weapon | Z B S L M | kniend in der Brust → behoben (F14) |
| `w_sword_shield_cryptblade` | Gruftklinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_hammer_rootmaul` | Wurzelhammer | weapon | Z B S L M | ohne Befund |
| `w_hammer_antlermaul` | Schaufelgeweih | weapon | Z B S L M | ohne Befund |
| `w_hammer_wallbreaker` | Mauerbrecher | weapon | Z B S L M | ohne Befund |
| `w_hammer_anchor` | Ankerhammer | weapon | Z B S L M | ohne Befund |
| `w_hammer_conch` | Muschelramme | weapon | Z B S L M | ohne Befund |
| `w_hammer_emberkiln` | Glutmeiler | weapon | Z B S L M | war über der Grenze (sp_ward, sp_soulbell, sp_mirror 12,5 cm) → behoben (L1) |
| `w_hammer_anvil` | Ambosshammer | weapon | Z B S L M | ohne Befund |
| `w_hammer_prismram` | Kristallramme | weapon | Z B S L M | ohne Befund |
| `w_hammer_skullram` | Schädelramme | weapon | Z B S L M | ohne Befund |
| `w_greatsword_briar` | Dornenrücken | weapon | Z B S L M | war über der Grenze (revive 15,6 cm) → behoben (L1) |
| `w_greatsword_judge` | Urteil | weapon | Z B S L M | war über der Grenze (run_b 12,5 cm) → behoben (L1) |
| `w_greatsword_kingguard` | Wächterschwert | weapon | Z B S L M | ohne Befund |
| `w_greatsword_tideturner` | Tidenwender | weapon | Z B S L M | ohne Befund |
| `w_greatsword_chainsplitter` | Kettensprenger | weapon | Z B S L M | ohne Befund |
| `w_greatsword_obsidianfang` | Glasfürst | weapon | Z B S L M | ohne Befund |
| `w_greatsword_noonblade` | Mittagsschwert | weapon | Z B S L M | ohne Befund |
| `w_greatsword_sawback` | Sägerücken | weapon | Z B S L M | ohne Befund |
| `w_greatsword_doubletooth` | Doppelzahn | weapon | Z B S L M | ohne Befund |
| `w_daggers_barkthorns` | Rindendorne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_staghorns` | Hornmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_courtpins` | Gerichtsnadeln | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_eelteeth` | Aalzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_slagfangs` | Schlackenzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_noonshards` | Splitterpaar | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_ringknives` | Ringmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_forks` | Gabelklingen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_daggers_graverobbers` | Grabräuberzwillinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shortsword_wolfsong` | Wolfszunge | weapon | Z B S L M | ohne Befund |
| `w_shortsword_herald` | Heroldsdegen | weapon | Z B S L M | ohne Befund |
| `w_shortsword_oathbreaker` | Eidbruch | weapon | Z B S L M | ohne Befund |
| `w_shortsword_eelspine` | Grätenklinge | weapon | Z B S L M | ohne Befund |
| `w_shortsword_sirenblade` | Sirenenkuss | weapon | Z B S L M | ohne Befund |
| `w_shortsword_linkcutter` | Gliedschneider | weapon | Z B S L M | ohne Befund |
| `w_shortsword_nightnoon` | Halbschatten | weapon | Z B S L M | ohne Befund |
| `w_shortsword_duelist` | Duellrapier | weapon | Z B S L M | ohne Befund |
| `w_shortsword_cutlass` | Entermesser | weapon | Z B S L M | ohne Befund |
| `w_shadowblades_moonsickles` | Sichelmonde | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_antlerhooks` | Geweihhaken | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_mourners` | Klageschwestern | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_undertow` | Unterströmung | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_cinderwings` | Rußschwingen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_tyrantclaws` | Fürstenkrallen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_voidpair` | Leerenzwillinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_fans` | Klingenfächer | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_gravewhisper` | Grabflüstern | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_staff_wispfork` | Irrlichtgabel | weapon | Z B S L M | war über der Grenze (death 15,6 · starfall, absolute_zero 12,5 · sky_tear 11,9 cm) → behoben (L1) |
| `w_staff_staghead` | Hirschstab | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) |
| `w_staff_nightwatch` | Nachtwächterlaterne | weapon | Z B S L M | ohne Befund |
| `w_staff_sceptre` | Richterzepter | weapon | Z B S L M | ohne Befund |
| `w_staff_trident` | Tempeldreizack | weapon | Z B S L M | ohne Befund |
| `w_staff_wavecrook` | Wellenstab | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) |
| `w_staff_firebasket` | Feuerkorbstab | weapon | Z B S L M | ohne Befund |
| `w_staff_starfinder` | Sternsucher | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) |
| `w_staff_shardwreath` | Splitterkranz | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) |
| `w_runefocus_rosewood` | Rosenholzfokus | weapon | Z B S L M | ohne Befund |
| `w_runefocus_gate` | Torfokus | weapon | Z B S L M | ohne Befund |
| `w_runefocus_seal` | Großsiegel | weapon | Z B S L M | ohne Befund |
| `w_runefocus_tidewheel` | Gezeitenrad | weapon | Z B S L M | ohne Befund |
| `w_runefocus_nautilus` | Nautilusfokus | weapon | Z B S L M | ohne Befund |
| `w_runefocus_cog` | Zahnradfokus | weapon | Z B S L M | ohne Befund |
| `w_runefocus_furnaceeye` | Ofenauge | weapon | Z B S L M | ohne Befund |
| `w_runefocus_brokensun` | Zerbrochene Sonne | weapon | Z B S L M | ohne Befund |
| `w_runefocus_lattice` | Splitterkompass | weapon | Z B S L M | ohne Befund |
| `w_crystal_acorn` | Eichelkristall | weapon | Z B S L M | ohne Befund |
| `w_crystal_thorncage` | Dornkäfig | weapon | Z B S L M | ohne Befund |
| `w_crystal_crownjewel` | Kronjuwel | weapon | Z B S L M | ohne Befund |
| `w_crystal_keystone` | Schlussstein | weapon | Z B S L M | ohne Befund |
| `w_crystal_pearl` | Abgrundperle | weapon | Z B S L M | ohne Befund |
| `w_crystal_icicle` | Ewiger Zapfen | weapon | Z B S L M | ohne Befund |
| `w_crystal_emberheart` | Schlackenherz | weapon | Z B S L M | ohne Befund |
| `w_crystal_geode` | Geode | weapon | Z B S L M | ohne Befund |
| `w_crystal_hourglass` | Stundenkristall | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_crow` | Krähenstab | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_wreath` | Kranzstab | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_yoke` | Glockenjoch | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_kingskull` | Königsschädel | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_jelly` | Quallenlicht | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_fan` | Korallenstab | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_urn` | Urnenträger | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_spine` | Wirbelstab | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_moon` | Totenmondstab | weapon | Z B S L M | ohne Befund |
| `w_totem_stag` | Hirschtotem | weapon | Z B S L M | ohne Befund |
| `w_totem_bark` | Rindengesicht | weapon | Z B S L M | ohne Befund |
| `w_totem_bust` | Königsbüste | weapon | Z B S L M | ohne Befund |
| `w_totem_hands` | Betende Hände | weapon | Z B S L M | ohne Befund |
| `w_totem_fish` | Fischgötze | weapon | Z B S L M | ohne Befund |
| `w_totem_spiral` | Schneckentotem | weapon | Z B S L M | ohne Befund |
| `w_totem_furnace` | Essegötze | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) |
| `w_totem_drum` | Aschetrommel | weapon | Z B S L M | ohne Befund |
| `w_totem_idol` | Kristallgötze | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_bark` | Rindenkodex | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_hide` | Hautbuch | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_ledger` | Schuldbuch | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_tablets` | Gesetzestafeln | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_shellbook` | Muschelbrevier | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_scroll` | Klagerolle | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_chained` | Kettenbuch | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_embers` | Brandschrift | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_wings` | Fledermausbuch | weapon | Z B S L M | ohne Befund |
| `w_sword_shield_floeward` | Schollenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_hammer_glacierram` | Gletscherramme | weapon | Z B S L M | ohne Befund |
| `w_greatsword_sledgerunner` | Kufenschwert | weapon | Z B S L M | war über der Grenze (dodge zweite Hand 5,2 cm) → behoben (L1) |
| `w_daggers_iciclepair` | Zapfenpaar | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shortsword_icesaw` | Eissäge | weapon | Z B S L M | ohne Befund |
| `w_shadowblades_jinglesickles` | Schellensicheln | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_staff_snowstar` | Schneesternstab | weapon | Z B S L M | ohne Befund |
| `w_runefocus_musicwork` | Spieluhrfokus | weapon | Z B S L M | ohne Befund |
| `w_crystal_lampglass` | Laternenglas | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_jinglering` | Schellenstab | weapon | Z B S L M | ohne Befund |
| `w_totem_winterdoll` | Winterpuppe | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) |
| `w_cursedbook_songbook` | Liederbuch der Amme | weapon | Z B S L M | ohne Befund |
| `w_sword_shield_mirrorguard` | Spiegelwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_hammer_tombram` | Gruftramme | weapon | Z B S L M | ohne Befund |
| `w_greatsword_sunglass` | Glasklinge | weapon | Z B S L M | ohne Befund |
| `w_daggers_jackalteeth` | Schakalzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shortsword_khopesh` | Sichelschwert | weapon | Z B S L M | ohne Befund |
| `w_shadowblades_mothwings` | Mottenflügel | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_staff_lenshook` | Linsenhaken | weapon | Z B S L M | war über der Grenze (run_r 15,0 cm) → behoben (L1) |
| `w_runefocus_lens` | Brennglas | weapon | Z B S L M | ohne Befund |
| `w_crystal_scarab` | Glasskarabäus | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_sunsail` | Sonnensegel | weapon | Z B S L M | ohne Befund |
| `w_totem_jackal` | Schakalgötze | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_chainplan` | Bauplan der Kette | weapon | Z B S L M | kniend in der Robe → behoben (F14) |
| `w_hammer_piledriver` | Rammpfahl | weapon | Z B S L M | ohne Befund |
| `w_greatsword_captainsaber` | Kapitänssäbel | weapon | Z B S L M | ohne Befund |
| `w_daggers_oysterknives` | Austernmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shadowblades_boathooks` | Bootshaken | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_staff_lighthouse` | Leuchtturmstab | weapon | Z B S L M | ohne Befund |
| `w_runefocus_shipwheel` | Steuerradfokus | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_bellbuoy` | Bojenstab | weapon | Z B S L M | ohne Befund |
| `w_totem_figurehead` | Galionsfigur | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) |
| `w_sword_shield_shutterward` | Ladenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_hammer_grainflail` | Dreschflegel | weapon | Z B S L M | ohne Befund |
| `w_greatsword_warscythe` | Kriegssense | weapon | Z B S L M | war über der Grenze (dodge zweite Hand 8,2 cm) → behoben (L1) |
| `w_daggers_clothespegs` | Klammerdolche | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_shortsword_cellarkey` | Speicherschlüssel | weapon | Z B S L M | ohne Befund |
| `w_shadowblades_hedgeshears` | Heckenschere | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `w_staff_candelabra` | Sechsarmiger Leuchter | weapon | Z B S L M | ohne Befund |
| `w_runefocus_sundial` | Sonnenuhrfokus | weapon | Z B S L M | ohne Befund |
| `w_crystal_amberdrop` | Ährenbernstein | weapon | Z B S L M | ohne Befund |
| `w_soulstaff_beeskep` | Bienenkorbstab | weapon | Z B S L M | ohne Befund |
| `w_totem_strawman` | Strohmann | weapon | Z B S L M | ohne Befund |
| `w_cursedbook_household` | Haushaltsbuch | weapon | Z B S L M | ohne Befund |
| `o_shield_barkface` | Rindenschild | offhand | Z B S L M | ohne Befund |
| `o_shield_antler` | Geweihschild | offhand | Z B S L M | kniend in der Brust → behoben (F14) |
| `o_shield_gate` | Torflügel | offhand | Z B S L M | ohne Befund |
| `o_shield_king` | Königsschild | offhand | Z B S L M | ohne Befund |
| `o_shield_shell` | Riesenmuschel | offhand | Z B S L M | ohne Befund |
| `o_shield_slag` | Schlackenschild | offhand | Z B S L M | ohne Befund |
| `o_shield_corona` | Strahlenschild | offhand | Z B S L M | ohne Befund |
| `o_shield_buckler` | Faustschild | offhand | Z B S L M | ohne Befund |
| `o_shield_masterwork` | Brannocs Bollwerk | offhand | Z B S L M | ohne Befund |
| `o_shield_coffin` | Sargdeckel | offhand | Z B S L M | ohne Befund |
| `o_warhorn_stag` | Brunfthorn | offhand | Z B S L M | ohne Befund |
| `o_warhorn_ram` | Widderhorn | offhand | Z B S L M | ohne Befund |
| `o_warhorn_conch` | Meerhorn | offhand | Z B S L M | ohne Befund |
| `o_banner_tails` | Königsbanner | offhand | Z B S L M | ohne Befund |
| `o_banner_torn` | Zerrissenes Banner | offhand | Z B S L M | ohne Befund |
| `o_banner_dusk` | Banner der letzten Stunde | offhand | Z B S L M | ohne Befund |
| `o_relic_gable` | Knochenschrein | offhand | Z B S L M | ohne Befund |
| `o_relic_dome` | Glutschrein | offhand | Z B S L M | ohne Befund |
| `o_poison_spore` | Sporenphiolen | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) |
| `o_poison_eel` | Aalgift | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) |
| `o_poison_ember` | Flüssige Glut | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) |
| `o_poison_courtly` | Höfisches Gift | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) |
| `o_shroud_leaf` | Laubumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) |
| `o_shroud_torn` | Bettlermantel | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) |
| `o_shroud_scales` | Schuppenumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) |
| `o_shroud_raven` | Rabenumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) |
| `o_knives_thorn` | Dornwürfe | offhand | Z B S L M | ohne Befund |
| `o_knives_leaf` | Messergurt | offhand | Z B S L M | ohne Befund |
| `o_knives_star` | Wurfsterne | offhand | Z B S L M | ohne Befund |
| `o_knives_shard` | Splitterwürfe | offhand | Z B S L M | ohne Befund |
| `o_tool_grapple` | Enterhaken | offhand | Z B S L M | ohne Befund |
| `o_tool_claws` | Handkrallen | offhand | Z B S L M | ohne Befund |
| `o_tool_whip` | Dornpeitsche | offhand | Z B S L M | ohne Befund |
| `o_mask_fox` | Fuchsmaske | offhand | Z B S L M | ohne Befund |
| `o_mask_moon` | Mondmaske | offhand | Z B S L M | ohne Befund |
| `o_mask_smile` | Lachende Maske | offhand | Z B S L M | ohne Befund |
| `o_codex_moss` | Mooskodex | offhand | Z B S L M | ohne Befund |
| `o_codex_law` | Gesetzbuch | offhand | Z B S L M | ohne Befund |
| `o_codex_tide` | Tidenbuch | offhand | Z B S L M | ohne Befund |
| `o_codex_cinder` | Zunderbuch | offhand | Z B S L M | ohne Befund |
| `o_codex_eye` | Buch der Augen | offhand | Z B S L M | ohne Befund |
| `o_wardstone_menhir` | Hinkelstein | offhand | Z B S L M | ohne Befund |
| `o_wardstone_ring` | Steinring | offhand | Z B S L M | ohne Befund |
| `o_wardstone_cross` | Grabzeichen | offhand | Z B S L M | ohne Befund |
| `o_wardstone_tile` | Tempelfliese | offhand | Z B S L M | ohne Befund |
| `o_orb_nest` | Nestkugel | offhand | Z B S L M | ohne Befund |
| `o_orb_claw` | Klauenkugel | offhand | Z B S L M | ohne Befund |
| `o_orb_wave` | Wellenkugel | offhand | Z B S L M | ohne Befund |
| `o_orb_chain` | Kettenkugel | offhand | Z B S L M | ohne Befund |
| `o_orb_rings` | Ringkugel | offhand | Z B S L M | ohne Befund |
| `o_device_astrolabe` | Astrolabium | offhand | Z B S L M | ohne Befund |
| `o_device_hourglass` | Sanduhr | offhand | Z B S L M | ohne Befund |
| `o_device_quill` | Feder und Tinte | offhand | Z B S L M | ohne Befund |
| `o_device_mirror` | Handspiegel | offhand | Z B S L M | ohne Befund |
| `o_lamp_antler` | Geweihlaterne | offhand | Z B S L M | ohne Befund |
| `o_lamp_crown` | Kronleuchte | offhand | Z B S L M | ohne Befund |
| `o_lamp_shell` | Muschellampe | offhand | Z B S L M | ohne Befund |
| `o_lamp_miner` | Grubenlampe | offhand | Z B S L M | ohne Befund |
| `o_lamp_spire` | Turmlicht | offhand | Z B S L M | ohne Befund |
| `o_fetish_jaw` | Kieferknochen | offhand | Z B S L M | ohne Befund |
| `o_fetish_stag` | Hirschfetisch | offhand | Z B S L M | ohne Befund |
| `o_fetish_bundle` | Knochenbündel | offhand | Z B S L M | ohne Befund |
| `o_fetish_eye` | Augenfetisch | offhand | Z B S L M | ohne Befund |
| `o_fetish_star` | Sternfetisch | offhand | Z B S L M | ohne Befund |
| `o_bell_hand` | Leichenglocke | offhand | Z B S L M | ohne Befund |
| `o_bell_twin` | Zwillingsglocken | offhand | Z B S L M | ohne Befund |
| `o_bell_shell` | Nebelglocke | offhand | Z B S L M | ohne Befund |
| `o_bell_cage` | Käfigglocke | offhand | Z B S L M | ohne Befund |
| `o_urn_tall` | Ahnenurne | offhand | Z B S L M | ohne Befund |
| `o_urn_ash` | Aschenurne | offhand | Z B S L M | ohne Befund |
| `o_urn_skull` | Schädelurne | offhand | Z B S L M | ohne Befund |
| `o_urn_canopic` | Wächterurne | offhand | Z B S L M | ohne Befund |
| `o_shield_sledge` | Schlittenbug | offhand | Z B S L M | ohne Befund |
| `o_warhorn_ice` | Eishorn | offhand | Z B S L M | ohne Befund |
| `o_shroud_pelt` | Pelzumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) |
| `o_tool_crampons` | Steigeisen | offhand | Z B S L M | ohne Befund |
| `o_orb_snow` | Schneekugel | offhand | Z B S L M | ohne Befund |
| `o_device_musicbox` | Spieldose | offhand | Z B S L M | ohne Befund |
| `o_lamp_sledge` | Schlittenlaterne | offhand | Z B S L M | ohne Befund |
| `o_bell_sleigh` | Schlittengeläut | offhand | Z B S L M | ohne Befund |
| `o_banner_caravan` | Karawanenwimpel | offhand | Z B S L M | ohne Befund |
| `o_poison_oil` | Ölkrüge | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) |
| `o_device_sextant` | Winkelmesser | offhand | Z B S L M | ohne Befund |
| `o_lamp_tower` | Kleiner Leuchtturm | offhand | Z B S L M | ohne Befund |
| `o_shield_porthole` | Bullaugenschild | offhand | Z B S L M | ohne Befund |
| `o_shroud_net` | Netzumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) |
| `o_device_spyglass` | Runas Fernrohr | offhand | Z B S L M | ohne Befund |
| `o_fetish_bottle` | Flaschenpost | offhand | Z B S L M | ohne Befund |
| `o_shield_tray` | Silbertablett | offhand | Z B S L M | ohne Befund |
| `o_banner_sheet` | Bettlaken | offhand | Z B S L M | ohne Befund |
| `o_shroud_sheet` | Leintuch | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) |
| `o_mask_moth` | Faltermaske | offhand | Z B S L M | ohne Befund |
| `o_codex_herbal` | Herbarium | offhand | Z B S L M | ohne Befund |
| `o_orb_honey` | Honigglas | offhand | Z B S L M | ohne Befund |
| `o_fetish_corn` | Kornpuppe | offhand | Z B S L M | ohne Befund |
| `o_bell_desk` | Tischglocke | offhand | Z B S L M | ohne Befund |
| `a_helm_bark` | Borkenhelm | helm | Z B S L | ohne Befund |
| `a_chest_bark` | Wurzelharnisch | chest | Z B S L | ohne Befund |
| `a_gloves_bark` | Rindenfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_bark` | Stammschienen | legs | Z B S L | ohne Befund |
| `a_boots_bark` | Wurzelstiefel | boots | Z B S L | ohne Befund |
| `a_helm_stag` | Geweihhaube | helm | Z B S L | ohne Befund |
| `a_chest_stag` | Hirschlederwams | chest | Z B S L | ohne Befund |
| `a_gloves_stag` | Fährtengriffe | gloves | Z B S L | ohne Befund |
| `a_legs_stag` | Pirschgamaschen | legs | Z B S L | ohne Befund |
| `a_boots_stag` | Moosstiefel | boots | Z B S L | ohne Befund |
| `a_helm_fernwitch` | Reisigkrone | helm | Z B S L | ohne Befund |
| `a_chest_fernwitch` | Nebelgewand | chest | Z B S L | ohne Befund |
| `a_gloves_fernwitch` | Efeubinden | gloves | Z B S L | ohne Befund |
| `a_legs_fernwitch` | Farnrock | legs | Z B S L | ohne Befund |
| `a_boots_fernwitch` | Waldläufersandalen | boots | Z B S L | ohne Befund |
| `a_helm_leaf` | Blätterkapuze | helm | Z B S L | ohne Befund |
| `a_chest_leaf` | Laubmantel | chest | Z B S L | ohne Befund |
| `a_gloves_leaf` | Moosbinden | gloves | Z B S L | ohne Befund |
| `a_legs_leaf` | Laubschurz | legs | Z B S L | ohne Befund |
| `a_boots_leaf` | Moosschuhe | boots | Z B S L | ohne Befund |
| `a_helm_rampart` | Zinnenhelm | helm | Z B S L | ohne Befund |
| `a_chest_rampart` | Mauerpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_rampart` | Torwächterfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_rampart` | Quaderschienen | legs | Z B S L | ohne Befund |
| `a_boots_rampart` | Torstiefel | boots | Z B S L | ohne Befund |
| `a_helm_courier` | Botenhelm | helm | Z B S L | ohne Befund |
| `a_chest_courier` | Botenrock | chest | Z B S L | ohne Befund |
| `a_gloves_courier` | Botengriffe | gloves | Z B S L | ohne Befund |
| `a_legs_courier` | Botenhosen | legs | Z B S L | ohne Befund |
| `a_boots_courier` | Botenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_court` | Gerichtsmitra | helm | Z B S L | ohne Befund |
| `a_chest_court` | Richterrobe | chest | Z B S L | ohne Befund |
| `a_gloves_court` | Siegelstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_court` | Amtsrock | legs | Z B S L | ohne Befund |
| `a_boots_court` | Archivsandalen | boots | Z B S L | ohne Befund |
| `a_helm_mourner` | Trauerschleier | helm | Z B S L | ohne Befund |
| `a_chest_mourner` | Klagegewand | chest | Z B S L | ohne Befund |
| `a_gloves_mourner` | Klagebinden | gloves | Z B S L | ohne Befund |
| `a_legs_mourner` | Trauerschleppe | legs | Z B S L | ohne Befund |
| `a_boots_mourner` | Grabgängerschuhe | boots | Z B S L | ohne Befund |
| `a_helm_banner` | Geborstene Krone | helm | Z B S L | ohne Befund |
| `a_chest_banner` | Bannerharnisch | chest | Z B S L | ohne Befund |
| `a_gloves_banner` | Bannerfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_banner` | Bannerschienen | legs | Z B S L | ohne Befund |
| `a_boots_banner` | Bannerstiefel | boots | Z B S L | ohne Befund |
| `a_helm_shell` | Muschelhelm | helm | Z B S L | ohne Befund |
| `a_chest_shell` | Schalenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_shell` | Krustenfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_shell` | Schalenschienen | legs | Z B S L | ohne Befund |
| `a_boots_shell` | Tiefenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_eel` | Flossenhaube | helm | Z B S L | ohne Befund |
| `a_chest_eel` | Aalhautwams | chest | Z B S L | ohne Befund |
| `a_gloves_eel` | Flossengriffe | gloves | Z B S L | ohne Befund |
| `a_legs_eel` | Aalhauthosen | legs | Z B S L | ohne Befund |
| `a_boots_eel` | Flossenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_coral` | Korallenkrone | helm | Z B S L | ohne Befund |
| `a_chest_coral` | Korallenrobe | chest | Z B S L | ohne Befund |
| `a_gloves_coral` | Perlenstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_coral` | Gezeitenrock | legs | Z B S L | ohne Befund |
| `a_boots_coral` | Lagunenschuhe | boots | Z B S L | ohne Befund |
| `a_helm_kelp` | Tanghaube | helm | Z B S L | ohne Befund |
| `a_chest_kelp` | Tangmantel | chest | Z B S L | ohne Befund |
| `a_gloves_kelp` | Tangbinden | gloves | Z B S L | ohne Befund |
| `a_legs_kelp` | Algenschurz | legs | Z B S L | ohne Befund |
| `a_boots_kelp` | Schlickschuhe | boots | Z B S L | ohne Befund |
| `a_helm_kiln` | Schlothelm | helm | Z B S L | ohne Befund |
| `a_chest_kiln` | Essepanzer | chest | Z B S L | ohne Befund |
| `a_gloves_kiln` | Schmelzerfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_kiln` | Schlackenschienen | legs | Z B S L | ohne Befund |
| `a_boots_kiln` | Glutstiefel | boots | Z B S L | ohne Befund |
| `a_helm_goad` | Widderhaube | helm | Z B S L | ohne Befund |
| `a_chest_goad` | Kettenwams | chest | Z B S L | ohne Befund |
| `a_gloves_goad` | Kettengriffe | gloves | Z B S L | ohne Befund |
| `a_legs_goad` | Kettenhosen | legs | Z B S L | ohne Befund |
| `a_boots_goad` | Sporenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_tinder` | Flammenhaube | helm | Z B S L | ohne Befund |
| `a_chest_tinder` | Zunderrobe | chest | Z B S L | ohne Befund |
| `a_gloves_tinder` | Funkenstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_tinder` | Zunderrock | legs | Z B S L | ohne Befund |
| `a_boots_tinder` | Kohlensandalen | boots | Z B S L | ohne Befund |
| `a_helm_cinder` | Kerzenkrone | helm | Z B S L | ohne Befund |
| `a_chest_cinder` | Aschengewand | chest | Z B S L | ohne Befund |
| `a_gloves_cinder` | Aschenbinden | gloves | Z B S L | ohne Befund |
| `a_legs_cinder` | Rußschurz | legs | Z B S L | ohne Befund |
| `a_boots_cinder` | Aschenschuhe | boots | Z B S L | ohne Befund |
| `a_helm_tyrant` | Fürstenhelm | helm | Z B S L | ohne Befund |
| `a_chest_tyrant` | Fürstenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_tyrant` | Fürstenfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_tyrant` | Fürstenschienen | legs | Z B S L | ohne Befund |
| `a_boots_tyrant` | Fürstenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_noon` | Strahlenhelm | helm | Z B S L | ohne Befund |
| `a_chest_noon` | Sonnenharnisch | chest | Z B S L | ohne Befund |
| `a_gloves_noon` | Sonnenfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_noon` | Sonnenschienen | legs | Z B S L | ohne Befund |
| `a_boots_noon` | Sonnenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_crescent` | Sichelhaube | helm | Z B S L | ohne Befund |
| `a_chest_crescent` | Halbmondwams | chest | Z B S L | ohne Befund |
| `a_gloves_crescent` | Splittergriffe | gloves | Z B S L | ohne Befund |
| `a_legs_crescent` | Splitterhosen | legs | Z B S L | ohne Befund |
| `a_boots_crescent` | Splitterstiefel | boots | Z B S L | ohne Befund |
| `a_helm_prism` | Splitterkrone | helm | Z B S L | ohne Befund |
| `a_chest_prism` | Kristallrobe | chest | Z B S L | ohne Befund |
| `a_gloves_prism` | Kristallstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_prism` | Schweberock | legs | Z B S L | ohne Befund |
| `a_boots_prism` | Kristallschuhe | boots | Z B S L | ohne Befund |
| `a_helm_vigil` | Augenreif | helm | Z B S L | ohne Befund |
| `a_chest_vigil` | Nachtwachengewand | chest | Z B S L | ohne Befund |
| `a_gloves_vigil` | Nachtwachenbinden | gloves | Z B S L | ohne Befund |
| `a_legs_vigil` | Nachtwachenschurz | legs | Z B S L | ohne Befund |
| `a_boots_vigil` | Nachtwachenschuhe | boots | Z B S L | ohne Befund |
| `a_helm_mercenary` | Söldnerhelm | helm | Z B S L | Zier am Boden lose und riesig → behoben (F2) |
| `a_chest_mercenary` | Söldnerharnisch | chest | Z B S L | ohne Befund |
| `a_gloves_mercenary` | Söldnerfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_mercenary` | Söldnerschienen | legs | Z B S L | ohne Befund |
| `a_boots_mercenary` | Söldnerstiefel | boots | Z B S L | ohne Befund |
| `a_helm_drover` | Reisehut | helm | Z B S L | ohne Befund |
| `a_chest_drover` | Fuhrmannswams | chest | Z B S L | ohne Befund |
| `a_gloves_drover` | Fuhrmannsgriffe | gloves | Z B S L | ohne Befund |
| `a_legs_drover` | Reithosen | legs | Z B S L | ohne Befund |
| `a_boots_drover` | Reitstiefel | boots | Z B S L | ohne Befund |
| `a_helm_merchant` | Turban | helm | Z B S L | ohne Befund |
| `a_chest_merchant` | Händlerkaftan | chest | Z B S L | ohne Befund |
| `a_gloves_merchant` | Händlerstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_merchant` | Pluderhosen | legs | Z B S L | ohne Befund |
| `a_boots_merchant` | Schnabelschuhe | boots | Z B S L | ohne Befund |
| `a_helm_smith` | Schweißmaske | helm | Z B S L | ohne Befund |
| `a_chest_smith` | Schmiedepanzer | chest | Z B S L | ohne Befund |
| `a_gloves_smith` | Hammerfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_smith` | Schmiedeschienen | legs | Z B S L | ohne Befund |
| `a_boots_smith` | Nagelstiefel | boots | Z B S L | ohne Befund |
| `a_helm_apprentice` | Schutzbrille | helm | Z B S L | ohne Befund |
| `a_chest_apprentice` | Lederschürze | chest | Z B S L | ohne Befund |
| `a_gloves_apprentice` | Arbeitshandschuhe | gloves | Z B S L | ohne Befund |
| `a_legs_apprentice` | Arbeitshosen | legs | Z B S L | ohne Befund |
| `a_boots_apprentice` | Arbeitsstiefel | boots | Z B S L | ohne Befund |
| `a_helm_crypt` | Totenhelm | helm | Z B S L | ohne Befund |
| `a_chest_crypt` | Gruftharnisch | chest | Z B S L | ohne Befund |
| `a_gloves_crypt` | Gruftfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_crypt` | Gruftschienen | legs | Z B S L | ohne Befund |
| `a_boots_crypt` | Gruftstiefel | boots | Z B S L | ohne Befund |
| `a_helm_raven` | Rabenhaube | helm | Z B S L | ohne Befund |
| `a_chest_raven` | Rabenwams | chest | Z B S L | ohne Befund |
| `a_gloves_raven` | Rabengriffe | gloves | Z B S L | ohne Befund |
| `a_legs_raven` | Rabenhosen | legs | Z B S L | ohne Befund |
| `a_boots_raven` | Rabenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_patchwork` | Kopftuch | helm | Z B S L | ohne Befund |
| `a_chest_patchwork` | Flickenmantel | chest | Z B S L | ohne Befund |
| `a_gloves_patchwork` | Flickenbinden | gloves | Z B S L | ohne Befund |
| `a_legs_patchwork` | Flickenrock | legs | Z B S L | ohne Befund |
| `a_boots_patchwork` | Flickenschuhe | boots | Z B S L | ohne Befund |
| `a_helm_rimeguard` | Zackenhelm | helm | Z B S L | ohne Befund |
| `a_chest_rimeguard` | Zinnenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_rimeguard` | Reiffäuste | gloves | Z B S L | ohne Befund |
| `a_legs_rimeguard` | Firnschienen | legs | Z B S L | ohne Befund |
| `a_boots_rimeguard` | Wintersilberstiefel | boots | Z B S L | ohne Befund |
| `a_helm_iceweave` | Eisschleier | helm | Z B S L | ohne Befund |
| `a_chest_iceweave` | Eisgewebe | chest | Z B S L | ohne Befund |
| `a_gloves_iceweave` | Pelzfäustlinge | gloves | Z B S L | ohne Befund |
| `a_legs_iceweave` | Schneerock | legs | Z B S L | ohne Befund |
| `a_boots_iceweave` | Filzstiefel | boots | Z B S L | ohne Befund |
| `a_helm_dunes` | Strohhut | helm | Z B S L | ohne Befund |
| `a_chest_dunes` | Leinenhemd | chest | Z B S L | ohne Befund |
| `a_gloves_dunes` | Leinenbinden | gloves | Z B S L | ohne Befund |
| `a_legs_dunes` | Beinwickel | legs | Z B S L | ohne Befund |
| `a_boots_dunes` | Sandstiefel | boots | Z B S L | ohne Befund |
| `a_helm_hull` | Bughelm | helm | Z B S L | ohne Befund |
| `a_chest_hull` | Plankenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_hull` | Tauwerkfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_hull` | Plankenschienen | legs | Z B S L | ohne Befund |
| `a_boots_hull` | Seestiefel | boots | Z B S L | ohne Befund |
| `a_helm_sailcloth` | Südwester | helm | Z B S L | ohne Befund |
| `a_chest_sailcloth` | Segelmantel | chest | Z B S L | ohne Befund |
| `a_gloves_sailcloth` | Netzstulpen | gloves | Z B S L | ohne Befund |
| `a_legs_sailcloth` | Segelrock | legs | Z B S L | ohne Befund |
| `a_boots_sailcloth` | Bootsschuhe | boots | Z B S L | ohne Befund |
| `a_helm_shutter` | Wetterhahnhelm | helm | Z B S L | ohne Befund |
| `a_chest_shutter` | Ladenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_shutter` | Lattenfäuste | gloves | Z B S L | ohne Befund |
| `a_legs_shutter` | Bretterschienen | legs | Z B S L | ohne Befund |
| `a_boots_shutter` | Holzschuhe | boots | Z B S L | ohne Befund |
| `a_helm_livery` | Dienerperücke | helm | Z B S L | ohne Befund |
| `a_chest_livery` | Livree | chest | Z B S L | ohne Befund |
| `a_gloves_livery` | Weiße Handschuhe | gloves | Z B S L | ohne Befund |
| `a_legs_livery` | Kniehosen | legs | Z B S L | ohne Befund |
| `a_boots_livery` | Schnallenschuhe | boots | Z B S L | ohne Befund |
| `j_amulet_acorn` | Eichelanhänger | amulet | Z B | ohne Befund |
| `j_amulet_thorncollar` | Dornenkette | amulet | Z B | ohne Befund |
| `j_amulet_fang` | Wolfszahn | amulet | Z B | ohne Befund |
| `j_amulet_stagheart` | Hirschherz | amulet | Z B | ohne Befund |
| `j_amulet_citykey` | Stadtschlüssel | amulet | Z B | ohne Befund |
| `j_amulet_oathcoin` | Schwurmünze | amulet | Z B | ohne Befund |
| `j_amulet_mourning` | Trauermedaillon | amulet | Z B | ohne Befund |
| `j_amulet_guardorder` | Wächterorden | amulet | Z B | ohne Befund |
| `j_amulet_tidetear` | Tidenträne | amulet | Z B | ohne Befund |
| `j_amulet_pearlstring` | Perlenschnur | amulet | Z B | ohne Befund |
| `j_amulet_shellcoin` | Muschelmünze | amulet | Z B | ohne Befund |
| `j_amulet_oracleeye` | Orakelauge | amulet | Z B | ohne Befund |
| `j_amulet_emberglass` | Glutphiole | amulet | Z B | ohne Befund |
| `j_amulet_chainlink` | Kettenglied | amulet | Z B | ohne Befund |
| `j_amulet_coalheart` | Kohlenherz | amulet | Z B | ohne Befund |
| `j_amulet_princeseal` | Fürstensiegel | amulet | Z B | ohne Befund |
| `j_amulet_noonstar` | Mittagsstern | amulet | Z B | ohne Befund |
| `j_amulet_darkmoon` | Dunkelmond | amulet | Z B | ohne Befund |
| `j_amulet_prismcage` | Prismenkäfig | amulet | Z B | ohne Befund |
| `j_amulet_heartshard` | Splitter des Herzens | amulet | Z B | ohne Befund |
| `j_amulet_compass` | Reisekompass | amulet | Z B | ohne Befund |
| `j_amulet_scent` | Duftfläschchen | amulet | Z B | ohne Befund |
| `j_amulet_fairlady` | Damenbildnis | amulet | Z B | ohne Befund |
| `j_amulet_collier` | Sternencollier | amulet | Z B | ohne Befund |
| `j_amulet_nail` | Glücksnagel | amulet | Z B | ohne Befund |
| `j_amulet_plumb` | Schmiedelot | amulet | Z B | ohne Befund |
| `j_amulet_skullcharm` | Schädelkette | amulet | Z B | ohne Befund |
| `j_amulet_ravenclaw` | Rabenkralle | amulet | Z B | ohne Befund |
| `j_amulet_gravecoin` | Fährpfennig | amulet | Z B | ohne Befund |
| `j_amulet_firefly` | Glühwürmchenglas | amulet | Z B | ohne Befund |
| `j_amulet_snowdrop` | Schneeglöckchen | amulet | Z B | ohne Befund |
| `j_amulet_windkey` | Aufziehschlüssel | amulet | Z B | ohne Befund |
| `j_amulet_scarab` | Skarabäus | amulet | Z B | ohne Befund |
| `j_amulet_amber` | Bernsteinanhänger | amulet | Z B | ohne Befund |
| `j_amulet_whistle` | Bootsmannspfeife | amulet | Z B | ohne Befund |
| `j_amulet_appleblossom` | Apfelblüte | amulet | Z B | ohne Befund |
| `j_amulet_pocketwatch` | Taschenuhr | amulet | Z B | ohne Befund |
| `j_ring_root` | Wurzelring | ring | Z B | ohne Befund |
| `j_ring_bramble` | Brombeerring | ring | Z B | ohne Befund |
| `j_ring_hunter` | Jägerring | ring | Z B | ohne Befund |
| `j_ring_stagseal` | Hirschsiegel | ring | Z B | ohne Befund |
| `j_ring_dew` | Tauring | ring | Z B | ohne Befund |
| `j_ring_citizen` | Bürgerring | ring | Z B | ohne Befund |
| `j_ring_judge` | Richterring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) |
| `j_ring_widow` | Witwenring | ring | Z B | ohne Befund |
| `j_ring_kings` | Königsring | ring | Z B | ohne Befund |
| `j_ring_pearl` | Perlring | ring | Z B | ohne Befund |
| `j_ring_eel` | Aalring | ring | Z B | ohne Befund |
| `j_ring_drowned` | Ring der Ertrunkenen | ring | Z B | ohne Befund |
| `j_ring_oracle` | Orakelring | ring | Z B | ohne Befund |
| `j_ring_link` | Gliederring | ring | Z B | ohne Befund |
| `j_ring_ember` | Glutring | ring | Z B | ohne Befund |
| `j_ring_slag` | Schlackenring | ring | Z B | ohne Befund |
| `j_ring_tyrant` | Fürstenring | ring | Z B | ohne Befund |
| `j_ring_corona` | Koronaring | ring | Z B | ohne Befund |
| `j_ring_umbra` | Umbraring | ring | Z B | ohne Befund |
| `j_ring_prism` | Prismenring | ring | Z B | ohne Befund |
| `j_ring_vigil` | Ring der Nachtwache | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) |
| `j_ring_trader` | Händlerring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) |
| `j_ring_dancer` | Tänzerring | ring | Z B | ohne Befund |
| `j_ring_gambler` | Spielerring | ring | Z B | ohne Befund |
| `j_ring_envoy` | Gesandtenring | ring | Z B | ohne Befund |
| `j_ring_rivet` | Nietenring | ring | Z B | ohne Befund |
| `j_ring_weld` | Schweißring | ring | Z B | ohne Befund |
| `j_ring_bone` | Knochenring | ring | Z B | ohne Befund |
| `j_ring_thief` | Diebesring | ring | Z B | ohne Befund |
| `j_ring_gravedigger` | Totengräberring | ring | Z B | ohne Befund |
| `j_ring_rime` | Reifring | ring | Z B | ohne Befund |
| `j_ring_lamplight` | Laternenring | ring | Z B | ohne Befund |
| `j_ring_burnglass` | Linsenring | ring | Z B | ohne Befund |
| `j_ring_knot` | Knotenring | ring | Z B | ohne Befund |
| `j_ring_fleet` | Flottenring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) |
| `j_ring_wheat` | Ährenring | ring | Z B | ohne Befund |
| `j_ring_button` | Livreeknopf | ring | Z B | ohne Befund |
| `u_oak_oath` | Eichenschwur | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `u_death_knell` | Totengeläut | weapon | Z B S L M | ohne Befund |
| `u_horizon` | Horizont | weapon | Z B S L M | ohne Befund |
| `u_anvil_song` | Ambosslied | weapon | Z B S L M | ohne Befund |
| `u_long_debt` | Lange Schuld | weapon | Z B S L M | ohne Befund |
| `u_needle_thread` | Nadel und Faden | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `u_last_word` | Das letzte Wort | weapon | Z B S L M | ohne Befund |
| `u_second_moon` | Zweiter Mond | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `u_kindled_crown` | Entzündete Krone | weapon | Z B S L M | ohne Befund |
| `u_flood_staff` | Stab der Flut | weapon | Z B S L M | ohne Befund |
| `u_clockwork` | Uhrwerk des Himmels | weapon | Z B S L M | ohne Befund |
| `u_hollow_star` | Hohler Stern | weapon | Z B S L M | ohne Befund |
| `u_ferryman` | Fährmannsstab | weapon | Z B S L M | war über der Grenze (sp_firebomb, sp_frostflask, sp_smoke 11,9 cm (Benommen, Wanken behoben: F14)) → behoben (L1) |
| `u_ancestor_drum` | Trommel der Ahnen | weapon | Z B S L M | ohne Befund |
| `u_unwritten_name` | Ungeschriebener Name | weapon | Z B S L M | ohne Befund |
| `u_half_gate` | Das halbe Tor | offhand | Z B S L M | ohne Befund |
| `u_living_bark` | Lebende Rinde | offhand | Z B S L M | ohne Befund |
| `u_smoke_mirror` | Rauchspiegel | offhand | Z B S L M | ohne Befund |
| `u_venom_ledger` | Giftregister | offhand | Z B S L M | ohne Befund |
| `u_borrowed_hour` | Geborgte Stunde | offhand | Z B S L M | ohne Befund |
| `u_name_lantern` | Laterne der Namen | offhand | Z B S L M | ohne Befund |
| `u_kings_promise` | Versprechen des Königs | offhand | Z B S L M | ohne Befund |
| `u_white_antlers` | Krone des Weißen Hirsches | helm | Z B S L | ohne Befund |
| `u_judges_hood` | Haube des Richters | helm | Z B S L | ohne Befund |
| `u_flood_crown` | Flutkrone | helm | Z B S L | ohne Befund |
| `u_ashen_wreath` | Aschekranz | helm | Z B S L | ohne Befund |
| `u_open_eye` | Das offene Auge | helm | Z B S L | ohne Befund |
| `u_deep_voice` | Stimme der Tiefe | helm | Z B S L | ohne Befund |
| `u_bramble_mail` | Brombeerpanzer | chest | Z B S L | ohne Befund |
| `u_quiet_robe` | Stille Robe | chest | Z B S L | ohne Befund |
| `u_pearl_coat` | Perlenmantel | chest | Z B S L | ohne Befund |
| `u_oven_heart` | Herz des Ofens | chest | Z B S L | ohne Befund |
| `u_mended_sky` | Geflickter Himmel | chest | Z B S L | ohne Befund |
| `u_white_heart` | Das Weiße Herz | chest | Z B S L | ohne Befund |
| `u_juggler` | Handschuhe des Gauklers | gloves | Z B S L | ohne Befund |
| `u_root_grip` | Wurzelgriff | gloves | Z B S L | ohne Befund |
| `u_slag_hands` | Schlackenhände | gloves | Z B S L | ohne Befund |
| `u_borrowed_hands` | Geliehene Hände | gloves | Z B S L | ohne Befund |
| `u_final_link` | Das letzte Glied | gloves | Z B S L | ohne Befund |
| `u_long_march` | Der lange Marsch | legs | Z B S L | ohne Befund |
| `u_drowned_train` | Schleppe der Ertrunkenen | legs | Z B S L | ohne Befund |
| `u_ember_apron` | Glutschurz | legs | Z B S L | ohne Befund |
| `u_hare_leap` | Hasensprung | boots | Z B S L | ohne Befund |
| `u_star_steps` | Sternenschritte | boots | Z B S L | ohne Befund |
| `u_gravewalker` | Grabgänger | boots | Z B S L | ohne Befund |
| `u_black_sun` | Schwarze Sonne | boots | Z B S L | ohne Befund |
| `u_empty_locket` | Leeres Medaillon | amulet | Z B | ohne Befund |
| `u_frozen_tear` | Gefrorene Träne | amulet | Z B | ohne Befund |
| `u_tyrants_chain` | Kette des Fürsten | amulet | Z B | ohne Befund |
| `u_wager` | Der Einsatz | ring | Z B | ohne Befund |
| `u_last_coal` | Letzte Kohle | ring | Z B | ohne Befund |
| `u_two_shadows` | Zwei Schatten, ein Licht | ring | Z B | ohne Befund |
| `u_snow_shovel` | Halvars Schaufel | weapon | Z B S L M | ohne Befund |
| `u_sledge_runners` | Schlittenkufen | boots | Z B S L | ohne Befund |
| `u_lullaby` | Eddas Spieluhr | amulet | Z B | ohne Befund |
| `u_millrun` | Mahlgang | boots | Z B S L | ohne Befund |
| `u_bear_trap` | Fangeisen | gloves | Z B S L | ohne Befund |
| `u_snuffer` | Kerzenlöscher | helm | Z B S L | ohne Befund |
| `u_clapper` | Klöppel der Stadtglocke | amulet | Z B | ohne Befund |
| `u_ladle` | Schürze mit Kelle | legs | Z B S L | ohne Befund |
| `u_harpoon` | Harpunenspitze | amulet | Z B | ohne Befund |
| `u_hammer_beat` | Hammertakt | ring | Z B | ohne Befund |
| `u_smoke_kettle` | Rauchkessel | chest | Z B S L | ohne Befund |
| `u_marshal_chain` | Kasimirs Kette | gloves | Z B S L | ohne Befund |
| `u_nesrin_lens` | Nesrins Linse | amulet | Z B | ohne Befund |
| `u_last_daylight` | Das letzte Tageslicht | helm | Z B S L | ohne Befund |
| `u_cast_net` | Sönkes Wurfnetz | gloves | Z B S L | ohne Befund |
| `u_coast_fires` | Küstenfeuer | ring | Z B | ohne Befund |
| `u_captains_coat` | Runas Segeltuchmantel | chest | Z B S L | ohne Befund |
| `u_shuttle` | Mechthilds Schiffchen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) |
| `u_straw_hat` | Strohhut mit Loch | helm | Z B S L | ohne Befund |
| `u_key_bunch` | Albrechts Schlüsselbund | ring | Z B | ohne Befund |
| `s_white_trail_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_white_trail_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_white_trail_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_white_trail_boots` | Stiefel | boots | Z B S L | ohne Befund |
| `s_kings_gate_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_kings_gate_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_kings_gate_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_kings_gate_ring` | Ring | ring | Z B | ohne Befund |
| `s_drowned_prayers_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_drowned_prayers_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_drowned_prayers_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `s_drowned_prayers_ring` | Ring | ring | Z B | ohne Befund |
| `s_ash_chain_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_ash_chain_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_ash_chain_boots` | Stiefel | boots | Z B S L | ohne Befund |
| `s_ash_chain_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `s_half_dark_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_half_dark_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_half_dark_boots` | Stiefel | boots | Z B S L | ohne Befund |
| `s_half_dark_ring` | Ring | ring | Z B | ohne Befund |
| `s_gravediggers_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_gravediggers_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_gravediggers_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_gravediggers_boots` | Stiefel | boots | Z B S L | ohne Befund |
| `s_endless_road_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_endless_road_boots` | Stiefel | boots | Z B S L | ohne Befund |
| `s_endless_road_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `s_endless_road_ring` | Ring | ring | Z B | ohne Befund |
| `s_back_to_back_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_back_to_back_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_back_to_back_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_back_to_back_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `s_sledge_ride_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_sledge_ride_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_sledge_ride_legs` | Beinkleider | legs | Z B S L | ohne Befund |
| `s_sledge_ride_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `s_lampwrights_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_lampwrights_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_lampwrights_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_lampwrights_ring` | Ring | ring | Z B | ohne Befund |
| `s_summer_garden_helm` | Haube | helm | Z B S L | ohne Befund |
| `s_summer_garden_chest` | Mantel | chest | Z B S L | ohne Befund |
| `s_summer_garden_gloves` | Handschuhe | gloves | Z B S L | ohne Befund |
| `s_summer_garden_amulet` | Anhänger | amulet | Z B | ohne Befund |
| `a_helm_delver` | Grubenhelm | helm | Z B S L | ohne Befund |
| `a_chest_delver` | Grubenpanzer | chest | Z B S L | ohne Befund |
| `a_gloves_delver` | Grabefäuste | gloves | Z B S L | ohne Befund |
| `a_legs_delver` | Stollenschienen | legs | Z B S L | ohne Befund |
| `a_boots_delver` | Grubenstiefel | boots | Z B S L | ohne Befund |
| `a_helm_quietfolk` | Augentuch | helm | Z B S L | ohne Befund |
| `a_chest_quietfolk` | Deckenmantel | chest | Z B S L | ohne Befund |
| `a_gloves_quietfolk` | Tastfäustlinge | gloves | Z B S L | ohne Befund |
| `a_legs_quietfolk` | Deckenrock | legs | Z B S L | ohne Befund |
| `a_boots_quietfolk` | Leisetreter | boots | Z B S L | ohne Befund |
| `j_amulet_cellarkey` | Kellerschlüssel | amulet | Z B | ohne Befund |
| `j_amulet_lastcandle` | Letzte Kerze | amulet | Z B | ohne Befund |
| `j_ring_digger` | Gräberring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) |
| `j_ring_toll` | Glockenring | ring | Z B | ohne Befund |
| `u_felt_soles` | Filzsohlen | boots | Z B S L | ohne Befund |
| `u_crier_hat` | Wenzels Federhut | helm | Z B S L | ohne Befund |
| `u_key_ring` | Osrics Schlüsselbund | amulet | Z B | ohne Befund |
