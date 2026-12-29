# Fehlersuche P1: Die vier Helden mit aller Ausrüstung

Vergleichsstand vor der Arbeit: `9cb81dd`. Die Spalte „nachgeprüft“ hat Session N1 ausgefüllt, siehe Abschnitt „Nachprüfung“.

## Prüfliste

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Zeichen, alle 763 Grundformen | `tools/bilder/stuecke.mjs zeichen`, 15 Bögen | F1 | `imported/table.ts` | N1 ja, alle 763 im Bild |
| Boden, alle 640 mit eigener Gestalt | `stuecke.mjs boden`, 18 Bögen, zwei Drehungen | F2 | `fx/loot.ts`, `fx/lootGear.ts` | N1 ja, alle 640 im Bild |
| Boden, 123 ohne eigene Gestalt | im Spiel, je Art eine von 23 Ersatzformen | keiner | – | N1 ja, alle 19 benutzten Ersatzformen im echten Zeichner |
| Figur, 57 Trachten × 4 Helden, Stand | `tracht.mjs`, fünf Ansichten | F3, F4, F5, F7 | siehe Funde | N1 ja, 228 Trachten, 8 Seiten |
| Figur, dieselben Trachten im Lauf | `tracht.mjs --clip run`, ein Augenblick, fünf Ansichten | keiner mehr | – | N1 ja, 7 Bewegungen gemischt; Rauchmäntel in Lauf, Rolle, Schlag, Jubel (N7) |
| Rüstungs- und Waffenstufen 0–5, 12 Waffenarten | Aufstellung, eine Ansicht | keiner | – | N1 ja, 48 Aufstellungen von vorn, hinten, Spielansicht |
| 12 Waffenarten × alle Fähigkeiten und 15 Zustände | Bewegungsbögen von vorn und hinten, verkleinert zusammengestellt | F6, F9–F13 | siehe Funde | N1 ja, Bild und Messung (N5, N6) |
| Griff, zweite Hand, Waffe im Leib: 205 Waffen, 127 Nebenhände × alle Bewegungen | Messung, jetzt `figures.griff.stuecke.*`; zweite Runde: Nebenhände mit jeder Waffenart | 29 Werte über der Grenze | F14, L1 | N1 ja, Messung neu: 682 Prüfungen grün |
| Spielerfarben, 4 Sätze × 4 Helden | Aufstellung vorn und hinten | keiner | – | N1 ja, Bild |
| Umhänge, Haar, Schal | Bögen, `figures.stofflagen`, `figures.cloth*`, `figures.hair` | F6–F13 | `anim/chains.ts` u. a. | N1 ja, mit Funden N1–N3 |
| Gesichter Arkanistin und Schattenläufer | `gesichter.mjs`, Nahstufe | F15 | `tools/modelle/nachbessern.mjs` | N1 ja, Nahstufe von fünf Seiten |
| Ruhegesten, je drei | Bogen, eine Ansicht | keiner | – | N1 ja, Bild |
| Netzstufen niedrig, mittel, hoch | Spielkamera, nur aus der Ferne; dazu `figures.durchblick` | keiner | – | N1 teilweise: Nah- und Mittelstufe im Bild, hohe Stufe in Spielansicht; niedrige nur Test |
| 40 Klassenfähigkeiten, alle Waffenschläge, 7 Sonderfähigkeiten je Held mit Effekt | im Spiel ausgelöst, sechs Augenblicke, eine Blickrichtung | F16 | `fx/slashes.ts` | N1 ja: alle 40 Klassenfähigkeiten im echten Zeichner, je drei Augenblicke; Waffenschläge nur in der Vorschau; die 7 Sonderfähigkeiten offen |
| Wanken, Benommen, Deckung, Parade, Rolle, Niedergehen, Aufstehen, Jubel im Spiel (offen aus A1) | im Spiel, eine Waffenart je Held | keiner | – | N1 ja, in der Vorschau alle 12 Waffenarten; im Spiel offen |

## Funde

| Nr. | Was | Ursache | behoben in | Test | nachgeprüft (N1) |
|---|---|---|---|---|---|
| F1 | Fünf Ringe als Zeichen unkenntlich (`judge`, `fleet`, `digger`, `trader`, `vigil`) | Modelldatei zu fein | zurück zum Bauplan, `imported/table.ts` | `ui.umrisse`, `items` | ja, Bild |
| F2 | Paare und Schwert mit Schild am Boden doppelt oder nur eine Hand; Helmzier lose und riesig | Gegenstück wurde zweimal gezeichnet, Dateien ohne ihren Aufbau | `fx/loot.ts`, `fx/lootGear.ts`, `data/items/arsenal.ts` | `items.zeichen` | ja, Bild |
| F3 | Stern auf Umhang und Bahn gerissen, geknittert | grobe Zerlegung des Aufnähers | `core/sculpt.ts` `patch` | `figures.heroes` | ja, Bild; auch 47 andere Figuren |
| F4 | Rauchmäntel standen als Klotz ab, Schal steckte darin | starrer Sitz | `gear/frames.ts` `back`, `gear/wear.ts`, `models/shade.ts` | `figures.sitz`, `figures.durchblick.beute` | ja, mit Fund N7 |
| F5 | Phiolen am Gürtel ein Leuchtfleck | keine Kanten dazwischen | `looks/offhands.ts` | – | ja, Bild |
| F6 | Schal schlug bei schnellen Hieben über die Kapuze (Fassung 78) | Kette ohne Obergrenze | `models/shade.ts` | `figures.stofflagen` | ja, Bild |
| F7 | Wächter: Schenkel und Beinschutz durch die vordere Bahn; Ferse durch den Umhang | falsche Außenrichtung; Stiefel fehlten im Körpermodell | `models/guardian.ts` | `figures.stofflagen` | Bahn ja; Ferse war offen, Fund N2 |
| F8 | Seelenrufer: Stiefelzier durch den Rock, Gurt und Robe durch den Umhang, Buch im Schnabel | Abstände | `models/soulcaller.ts`, `gear/frames.ts` | `figures.sitz` | ja, Bild |
| F9 | Haar der Arkanistin stach durch den Umhang und umgekehrt | Lagen kannten einander nicht | `anim/chains.ts` `lie` | `figures.stofflagen` | ja, mit Fund N3 |
| F10 | Gefallene: Umhang stand wie ein Brett, Haar bis 1,2 m im Boden | Formkraft auch im Liegen | `anim/chains.ts`, nur Helden, Begleiter, Bewohner | `figures.stofflagen` | ja, Bild |
| F11 | Stabende stieß durch Rücken und Umhang | Umhang wich nur dem Körper aus | `anim/chains.ts` `rod`, `figure.ts` | `figures.stofflagen` | ja, Bild, auch bei Bewohnern |
| F12 | Fersen des Seelenrufers im Ausfall durch den Umhang | Punkt zwischen zwei Gelenken | `anim/chains.ts` `seat` | – | ja, Bild und Test `figures.fersen` |
| F13 | Benommen lag der lange Stab quer im Rücken | gemeinsame Haltung aller Waffen | `anim/clips.ts` `STUN_STAFF` | `figures.griff` | ja, Bild |
| F14 | Totemkopf und Fährmannsstab in der Kapuze, Kettenbuch in der Robe, große Schilde in der Brust | Haltung in Wanken und Knien | `models/soulcaller.ts`, `anim/clips.ts` | `figures.griff.stuecke.*` | ja, Bild und Messung |
| F15 | Äußeres Brauenende der Arkanistin stand bis 8 mm ab | Zug folgte der Schläfe nicht | `tools/modelle/nachbessern.mjs` (`cling`), beide Modelldateien | – | ja, Nahstufe |
| F16 | Schweif der Rundumklinge gerade abgeschnitten | volle Kreise liefen an der Naht nicht aus | `fx/slashes.ts` | – | ja, Bild (`blade_storm`) |

Eigene Rückschritte, vom vollen Testlauf gefunden und behoben: Rauchmäntel ohne Innenseite (Loch von vorn), offener Saum bei `film_keeper_s`, Fährmannsstab benommen in der Kapuze.

## Zweite Runde (Rückmeldung des Leads)

| Nr. | Was | Lösung | gesichert durch | nachgeprüft (N1) |
|---|---|---|---|---|
| L1 | Zwölf Waffen über der Messgrenze | Haltungen einzeln angepasst: `run_r` und Zauber der Stäbe, Rolle beidhändig je Waffenart, Wiederbeleben, Banner der Wacht, Wurf mit Stab, Sturz | `figures.griff.stuecke.*`: jedes Stück in jeder Bewegung | N1 ja, Messung neu: 682 Prüfungen grün |
| L2 | `o_shroud_net`, `_pelt`, `_torn` | dicht von allen Seiten, alle sieben Rauchmäntel; diese drei sitzen starr und stehen darum weiter etwas ab | `figures.durchblick.beute` | ja, mit Fund N7 |
| L5 | Trachten in Rolle, Angriff, Jubel; Nahstufe | alle 57 je Held in einem Augenblick je Bewegung angesehen, fünf Ansichten aufgenommen, zwei davon vergrößert geprüft; Nahstufe an Kopf und Brust | – | ja, Bild; Nebenhände: ja, Messung, 682 Prüfungen grün |
| L5 | Nebenhände mit der zweiten und dritten Waffenart | gemessen; dabei acht Laternen, Glocken und Urnen mit Totem gefunden (Benommen) und behoben | `figures.griff.stuecke.*` | ja, Bild; Nebenhände: ja, Messung, 682 Prüfungen grün |
| L6 | Rückenstücke des Wächters | alle 27 werden gezeichnet: Der Strahlenkranz rückt darüber und dahinter, der Umhang darunter durch, Schild und Feldzeichen weichen aus | Bild, Stand und Lauf | ja, Bild in Trachten |
| L8 | Schal des Schattenläufers über der Kapuze | **mein Irrtum:** Vergrößert und gemessen bleibt er im Lauf mit allen drei Waffenarten darunter. Der höchste Wert sind 3 cm in `dance_of_darkness`. Nichts geändert | `figures.stofflagen`, alle Waffen und Bewegungen | ja: Anlaufen, Anhalten, Wende, Rolle, Schläge |
| neu | Arkanistin: Im Ausweichsprung lag das Haar in 295 von 624 Bildern unter dem Umhang | Haar darf so schnell und so flach liegen wie der fliegende Umhang; jetzt 17 von 624, höchstens 4 Bilder am Stück | `figures.stofflagen` | ja, Test `figures.stofflagen` |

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

Z = Zeichen angesehen · B = am Boden angesehen · E = am Boden über die Ersatzform seiner Art geprüft · S = an der Figur im Stand · L = an der Figur im Lauf · T = trägt die Grundform der Rüstungs- oder Waffenstufe, über die Stufen geprüft · M = in allen Bewegungen gemessen. Ringe und Amulette sind an der Figur nicht zu sehen. Letzte Spalte, von N1 selbst angesehen oder gemessen: Z und B wie oben (Stücke ohne eigene Gestalt über ihre Ersatzform) · F = an einer Figur in Bewegung aus acht Richtungen · T und M wie oben.

| Kennung | Name | Platz | geprüft | Befund | nachgeprüft (N1) |
|---|---|---|---|---|---|
| `w_sword_shield_1` | Wehrklinge | weapon | Z E T M | ohne Befund | Z B T M |
| `w_sword_shield_2` | Rittergarnitur | weapon | Z E T M | ohne Befund | Z B T M |
| `w_sword_shield_3` | Königswehr | weapon | Z E T M | ohne Befund | Z B T M |
| `w_hammer_1` | Steinhammer | weapon | Z E T M | ohne Befund | Z B T M |
| `w_hammer_2` | Kriegshammer | weapon | Z E T M | ohne Befund | Z B T M |
| `w_hammer_3` | Glockenbrecher | weapon | Z E T M | ohne Befund | Z B T M |
| `w_greatsword_1` | Großschwert | weapon | Z E T M | ohne Befund | Z B T M |
| `w_greatsword_2` | Richtschwert | weapon | Z E T M | ohne Befund | Z B T M |
| `w_greatsword_3` | Bannerschwert | weapon | Z E T M | ohne Befund | Z B T M |
| `w_daggers_1` | Doppeldolche | weapon | Z E T M | ohne Befund | Z B T M |
| `w_daggers_2` | Stilette | weapon | Z E T M | ohne Befund | Z B T M |
| `w_daggers_3` | Zwillingsfänge | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shortsword_1` | Kurzschwert | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shortsword_2` | Fechtklinge | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shortsword_3` | Meuchelschwert | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shadowblades_1` | Schattenklingen | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shadowblades_2` | Nachtklingen | weapon | Z E T M | ohne Befund | Z B T M |
| `w_shadowblades_3` | Finsternisklingen | weapon | Z E T M | ohne Befund | Z B T M |
| `w_staff_1` | Eschenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_staff_2` | Runenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_staff_3` | Sternenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_runefocus_1` | Runenfokus | weapon | Z E T M | ohne Befund | Z B T M |
| `w_runefocus_2` | Siegelfokus | weapon | Z E T M | ohne Befund | Z B T M |
| `w_runefocus_3` | Orakelfokus | weapon | Z E T M | ohne Befund | Z B T M |
| `w_crystal_1` | Rohkristall | weapon | Z E T M | ohne Befund | Z B T M |
| `w_crystal_2` | Prismenkristall | weapon | Z E T M | ohne Befund | Z B T M |
| `w_crystal_3` | Seelenkristall | weapon | Z E T M | ohne Befund | Z B T M |
| `w_soulstaff_1` | Knochenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_soulstaff_2` | Seelenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_soulstaff_3` | Ahnenstab | weapon | Z E T M | ohne Befund | Z B T M |
| `w_totem_1` | Holztotem | weapon | Z E T M | ohne Befund | Z B T M |
| `w_totem_2` | Geistertotem | weapon | Z E T M | ohne Befund | Z B T M |
| `w_totem_3` | Urtotem | weapon | Z E T M | ohne Befund | Z B T M |
| `w_cursedbook_1` | Totenbuch | weapon | Z E T M | ohne Befund | Z B T M |
| `w_cursedbook_2` | Fluchbuch | weapon | Z E T M | ohne Befund | Z B T M |
| `w_cursedbook_3` | Schwarzbuch | weapon | Z E T M | ohne Befund | Z B T M |
| `o_shield_1` | Holzschild | offhand | Z E T M | ohne Befund | Z B T M |
| `o_shield_2` | Turmschild | offhand | Z E T M | ohne Befund | Z B T M |
| `o_shield_3` | Wappenschild | offhand | Z E T M | ohne Befund | Z B T M |
| `o_horn_1` | Rufhorn | offhand | Z E T M | ohne Befund | Z B T M |
| `o_horn_2` | Kriegshorn | offhand | Z E T M | ohne Befund | Z B T M |
| `o_horn_3` | Heerhorn | offhand | Z E T M | ohne Befund | Z B T M |
| `o_vials_1` | Giftphiolen | offhand | Z E T M | ohne Befund | Z B T M |
| `o_vials_2` | Natternphiolen | offhand | Z E T M | ohne Befund | Z B T M |
| `o_vials_3` | Witwenphiolen | offhand | Z E T M | ohne Befund | Z B T M |
| `o_cloak_1` | Rauchmantel | offhand | Z E T M | ohne Befund | Z B T M |
| `o_cloak_2` | Nebelmantel | offhand | Z E T M | ohne Befund | Z B T M |
| `o_cloak_3` | Nachtmantel | offhand | Z E T M | ohne Befund | Z B T M |
| `o_tome_1` | Foliant | offhand | Z E T M | ohne Befund | Z B T M |
| `o_tome_2` | Runenfoliant | offhand | Z E T M | ohne Befund | Z B T M |
| `o_tome_3` | Sternenfoliant | offhand | Z E T M | ohne Befund | Z B T M |
| `o_ward_1` | Schutzrune | offhand | Z E T M | ohne Befund | Z B T M |
| `o_ward_2` | Bannrune | offhand | Z E T M | ohne Befund | Z B T M |
| `o_ward_3` | Ewigkeitsrune | offhand | Z E T M | ohne Befund | Z B T M |
| `o_lantern_1` | Laterne | offhand | Z E T M | ohne Befund | Z B T M |
| `o_lantern_2` | Seelenlaterne | offhand | Z E T M | ohne Befund | Z B T M |
| `o_lantern_3` | Ahnenlaterne | offhand | Z E T M | ohne Befund | Z B T M |
| `o_charm_1` | Knochentalisman | offhand | Z E T M | ohne Befund | Z B T M |
| `o_charm_2` | Schädeltalisman | offhand | Z E T M | ohne Befund | Z B T M |
| `o_charm_3` | Totentalisman | offhand | Z E T M | ohne Befund | Z B T M |
| `a_helm_heavy_1` | Eisenhelm | helm | Z E T | ohne Befund | Z B T |
| `a_helm_heavy_2` | Visierhelm | helm | Z E T | ohne Befund | Z B T |
| `a_helm_heavy_3` | Kronhelm | helm | Z E T | ohne Befund | Z B T |
| `a_helm_light_1` | Lederkappe | helm | Z E T | ohne Befund | Z B T |
| `a_helm_light_2` | Jägerhaube | helm | Z E T | ohne Befund | Z B T |
| `a_helm_light_3` | Nachthaube | helm | Z E T | ohne Befund | Z B T |
| `a_helm_cloth_1` | Kapuze | helm | Z E T | ohne Befund | Z B T |
| `a_helm_cloth_2` | Runenkapuze | helm | Z E T | ohne Befund | Z B T |
| `a_helm_cloth_3` | Seherhaube | helm | Z E T | ohne Befund | Z B T |
| `a_chest_heavy_1` | Kettenhemd | chest | Z E T | ohne Befund | Z B T |
| `a_chest_heavy_2` | Plattenpanzer | chest | Z E T | ohne Befund | Z B T |
| `a_chest_heavy_3` | Königsharnisch | chest | Z E T | ohne Befund | Z B T |
| `a_chest_light_1` | Lederwams | chest | Z E T | ohne Befund | Z B T |
| `a_chest_light_2` | Schuppenwams | chest | Z E T | ohne Befund | Z B T |
| `a_chest_light_3` | Schattenwams | chest | Z E T | ohne Befund | Z B T |
| `a_chest_cloth_1` | Wollrobe | chest | Z E T | ohne Befund | Z B T |
| `a_chest_cloth_2` | Runenrobe | chest | Z E T | ohne Befund | Z B T |
| `a_chest_cloth_3` | Sternenrobe | chest | Z E T | ohne Befund | Z B T |
| `a_gloves_heavy_1` | Eisenfäuste | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_heavy_2` | Panzerhandschuhe | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_heavy_3` | Kampfgreifen | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_light_1` | Lederhandschuhe | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_light_2` | Jägergriffe | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_light_3` | Klauengriffe | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_cloth_1` | Stoffbinden | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_cloth_2` | Runenbinden | gloves | Z E T | ohne Befund | Z B T |
| `a_gloves_cloth_3` | Weihebinden | gloves | Z E T | ohne Befund | Z B T |
| `a_legs_heavy_1` | Kettenbeinlinge | legs | Z E T | ohne Befund | Z B T |
| `a_legs_heavy_2` | Beinschienen | legs | Z E T | ohne Befund | Z B T |
| `a_legs_heavy_3` | Schlachtschienen | legs | Z E T | ohne Befund | Z B T |
| `a_legs_light_1` | Lederhosen | legs | Z E T | ohne Befund | Z B T |
| `a_legs_light_2` | Schuppenhosen | legs | Z E T | ohne Befund | Z B T |
| `a_legs_light_3` | Pirschhosen | legs | Z E T | ohne Befund | Z B T |
| `a_legs_cloth_1` | Wickelbeinkleider | legs | Z E T | ohne Befund | Z B T |
| `a_legs_cloth_2` | Runenbeinkleider | legs | Z E T | ohne Befund | Z B T |
| `a_legs_cloth_3` | Sternenbeinkleider | legs | Z E T | ohne Befund | Z B T |
| `a_boots_heavy_1` | Eisenstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_heavy_2` | Panzerstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_heavy_3` | Sturmstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_light_1` | Lederstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_light_2` | Läuferstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_light_3` | Schleichstiefel | boots | Z E T | ohne Befund | Z B T |
| `a_boots_cloth_1` | Pilgerschuhe | boots | Z E T | ohne Befund | Z B T |
| `a_boots_cloth_2` | Runenschuhe | boots | Z E T | ohne Befund | Z B T |
| `a_boots_cloth_3` | Wolkenschuhe | boots | Z E T | ohne Befund | Z B T |
| `j_amulet_life_1` | Knochenanhänger | amulet | Z E | ohne Befund | Z B |
| `j_amulet_life_2` | Blutstein | amulet | Z E | ohne Befund | Z B |
| `j_amulet_life_3` | Herzstein | amulet | Z E | ohne Befund | Z B |
| `j_amulet_might_1` | Klauenkette | amulet | Z E | ohne Befund | Z B |
| `j_amulet_might_2` | Siegelkette | amulet | Z E | ohne Befund | Z B |
| `j_amulet_might_3` | Kronkette | amulet | Z E | ohne Befund | Z B |
| `j_amulet_mind_1` | Mondanhänger | amulet | Z E | ohne Befund | Z B |
| `j_amulet_mind_2` | Runenanhänger | amulet | Z E | ohne Befund | Z B |
| `j_amulet_mind_3` | Sternenanhänger | amulet | Z E | ohne Befund | Z B |
| `j_ring_edge_1` | Kupferring | ring | Z E | ohne Befund | Z B |
| `j_ring_edge_2` | Dornenring | ring | Z E | ohne Befund | Z B |
| `j_ring_edge_3` | Blutring | ring | Z E | ohne Befund | Z B |
| `j_ring_ward_1` | Eisenring | ring | Z E | ohne Befund | Z B |
| `j_ring_ward_2` | Bannring | ring | Z E | ohne Befund | Z B |
| `j_ring_ward_3` | Schwurring | ring | Z E | ohne Befund | Z B |
| `j_ring_flow_1` | Silberring | ring | Z E | ohne Befund | Z B |
| `j_ring_flow_2` | Mondring | ring | Z E | ohne Befund | Z B |
| `j_ring_flow_3` | Seelenring | ring | Z E | ohne Befund | Z B |
| `w_sword_shield_thornguard` | Dornhut | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_antlerward` | Geweihwehr | weapon | Z B S L M | kniend in der Brust → behoben (F14) | Z B F M |
| `w_sword_shield_gatewatch` | Torwacht | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_tideward` | Gezeitenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_chainmaster` | Kettenmeister | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_coronaedge` | Kranzklinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_journeyman` | Gesellenstück | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_sword_shield_caravaner` | Karawanensäbel | weapon | Z B S L M | kniend in der Brust → behoben (F14) | Z B F M |
| `w_sword_shield_cryptblade` | Gruftklinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_hammer_rootmaul` | Wurzelhammer | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_antlermaul` | Schaufelgeweih | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_wallbreaker` | Mauerbrecher | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_anchor` | Ankerhammer | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_conch` | Muschelramme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_emberkiln` | Glutmeiler | weapon | Z B S L M | war über der Grenze (sp_ward, sp_soulbell, sp_mirror 12,5 cm) → behoben (L1) | Z B F M |
| `w_hammer_anvil` | Ambosshammer | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_prismram` | Kristallramme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_hammer_skullram` | Schädelramme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_briar` | Dornenrücken | weapon | Z B S L M | war über der Grenze (revive 15,6 cm) → behoben (L1) | Z B F M |
| `w_greatsword_judge` | Urteil | weapon | Z B S L M | war über der Grenze (run_b 12,5 cm) → behoben (L1) | Z B F M |
| `w_greatsword_kingguard` | Wächterschwert | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_tideturner` | Tidenwender | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_chainsplitter` | Kettensprenger | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_obsidianfang` | Glasfürst | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_noonblade` | Mittagsschwert | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_sawback` | Sägerücken | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_doubletooth` | Doppelzahn | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_daggers_barkthorns` | Rindendorne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_staghorns` | Hornmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_courtpins` | Gerichtsnadeln | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_eelteeth` | Aalzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_slagfangs` | Schlackenzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_noonshards` | Splitterpaar | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_ringknives` | Ringmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_forks` | Gabelklingen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_daggers_graverobbers` | Grabräuberzwillinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shortsword_wolfsong` | Wolfszunge | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_herald` | Heroldsdegen | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_oathbreaker` | Eidbruch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_eelspine` | Grätenklinge | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_sirenblade` | Sirenenkuss | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_linkcutter` | Gliedschneider | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_nightnoon` | Halbschatten | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_duelist` | Duellrapier | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shortsword_cutlass` | Entermesser | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shadowblades_moonsickles` | Sichelmonde | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_antlerhooks` | Geweihhaken | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_mourners` | Klageschwestern | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_undertow` | Unterströmung | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_cinderwings` | Rußschwingen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_tyrantclaws` | Fürstenkrallen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_voidpair` | Leerenzwillinge | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_fans` | Klingenfächer | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_gravewhisper` | Grabflüstern | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_staff_wispfork` | Irrlichtgabel | weapon | Z B S L M | war über der Grenze (death 15,6 · starfall, absolute_zero 12,5 · sky_tear 11,9 cm) → behoben (L1) | Z B F M |
| `w_staff_staghead` | Hirschstab | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) | Z B F M |
| `w_staff_nightwatch` | Nachtwächterlaterne | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_staff_sceptre` | Richterzepter | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_staff_trident` | Tempeldreizack | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_staff_wavecrook` | Wellenstab | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) | Z B F M |
| `w_staff_firebasket` | Feuerkorbstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_staff_starfinder` | Sternsucher | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) | Z B F M |
| `w_staff_shardwreath` | Splitterkranz | weapon | Z B S L M | war über der Grenze (run_r 12,5 cm) → behoben (L1) | Z B F M |
| `w_runefocus_rosewood` | Rosenholzfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_gate` | Torfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_seal` | Großsiegel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_tidewheel` | Gezeitenrad | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_nautilus` | Nautilusfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_cog` | Zahnradfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_furnaceeye` | Ofenauge | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_brokensun` | Zerbrochene Sonne | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_lattice` | Splitterkompass | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_acorn` | Eichelkristall | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_thorncage` | Dornkäfig | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_crownjewel` | Kronjuwel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_keystone` | Schlussstein | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_pearl` | Abgrundperle | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_icicle` | Ewiger Zapfen | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_emberheart` | Schlackenherz | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_geode` | Geode | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_hourglass` | Stundenkristall | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_crow` | Krähenstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_wreath` | Kranzstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_yoke` | Glockenjoch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_kingskull` | Königsschädel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_jelly` | Quallenlicht | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_fan` | Korallenstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_urn` | Urnenträger | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_spine` | Wirbelstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_moon` | Totenmondstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_stag` | Hirschtotem | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_bark` | Rindengesicht | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_bust` | Königsbüste | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_hands` | Betende Hände | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_fish` | Fischgötze | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_spiral` | Schneckentotem | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_furnace` | Essegötze | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) | Z B F M |
| `w_totem_drum` | Aschetrommel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_idol` | Kristallgötze | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_bark` | Rindenkodex | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_hide` | Hautbuch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_ledger` | Schuldbuch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_tablets` | Gesetzestafeln | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_shellbook` | Muschelbrevier | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_scroll` | Klagerolle | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_chained` | Kettenbuch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_embers` | Brandschrift | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_wings` | Fledermausbuch | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_sword_shield_floeward` | Schollenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_hammer_glacierram` | Gletscherramme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_sledgerunner` | Kufenschwert | weapon | Z B S L M | war über der Grenze (dodge zweite Hand 5,2 cm) → behoben (L1) | Z B F M |
| `w_daggers_iciclepair` | Zapfenpaar | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shortsword_icesaw` | Eissäge | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shadowblades_jinglesickles` | Schellensicheln | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_staff_snowstar` | Schneesternstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_musicwork` | Spieluhrfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_lampglass` | Laternenglas | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_jinglering` | Schellenstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_winterdoll` | Winterpuppe | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) | Z B F M |
| `w_cursedbook_songbook` | Liederbuch der Amme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_sword_shield_mirrorguard` | Spiegelwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_hammer_tombram` | Gruftramme | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_sunglass` | Glasklinge | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_daggers_jackalteeth` | Schakalzähne | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shortsword_khopesh` | Sichelschwert | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shadowblades_mothwings` | Mottenflügel | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_staff_lenshook` | Linsenhaken | weapon | Z B S L M | war über der Grenze (run_r 15,0 cm) → behoben (L1) | Z B F M |
| `w_runefocus_lens` | Brennglas | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_scarab` | Glasskarabäus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_sunsail` | Sonnensegel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_jackal` | Schakalgötze | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_chainplan` | Bauplan der Kette | weapon | Z B S L M | kniend in der Robe → behoben (F14) | Z B F M |
| `w_hammer_piledriver` | Rammpfahl | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_captainsaber` | Kapitänssäbel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_daggers_oysterknives` | Austernmesser | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shadowblades_boathooks` | Bootshaken | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_staff_lighthouse` | Leuchtturmstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_shipwheel` | Steuerradfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_bellbuoy` | Bojenstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_figurehead` | Galionsfigur | weapon | Z B S L M | Kopf in der Kapuze beim Wanken → behoben (F14) | Z B F M |
| `w_sword_shield_shutterward` | Ladenwehr | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_hammer_grainflail` | Dreschflegel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_greatsword_warscythe` | Kriegssense | weapon | Z B S L M | war über der Grenze (dodge zweite Hand 8,2 cm) → behoben (L1) | Z B F M |
| `w_daggers_clothespegs` | Klammerdolche | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_shortsword_cellarkey` | Speicherschlüssel | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_shadowblades_hedgeshears` | Heckenschere | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `w_staff_candelabra` | Sechsarmiger Leuchter | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_runefocus_sundial` | Sonnenuhrfokus | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_crystal_amberdrop` | Ährenbernstein | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_soulstaff_beeskep` | Bienenkorbstab | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_totem_strawman` | Strohmann | weapon | Z B S L M | ohne Befund | Z B F M |
| `w_cursedbook_household` | Haushaltsbuch | weapon | Z B S L M | ohne Befund | Z B F M |
| `o_shield_barkface` | Rindenschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_antler` | Geweihschild | offhand | Z B S L M | kniend in der Brust → behoben (F14) | Z B F M |
| `o_shield_gate` | Torflügel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_king` | Königsschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_shell` | Riesenmuschel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_slag` | Schlackenschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_corona` | Strahlenschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_buckler` | Faustschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_masterwork` | Brannocs Bollwerk | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_coffin` | Sargdeckel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_warhorn_stag` | Brunfthorn | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_warhorn_ram` | Widderhorn | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_warhorn_conch` | Meerhorn | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_banner_tails` | Königsbanner | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_banner_torn` | Zerrissenes Banner | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_banner_dusk` | Banner der letzten Stunde | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_relic_gable` | Knochenschrein | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_relic_dome` | Glutschrein | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_poison_spore` | Sporenphiolen | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) | Z B F M |
| `o_poison_eel` | Aalgift | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) | Z B F M |
| `o_poison_ember` | Flüssige Glut | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) | Z B F M |
| `o_poison_courtly` | Höfisches Gift | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) | Z B F M |
| `o_shroud_leaf` | Laubumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) | Z B F M |
| `o_shroud_torn` | Bettlermantel | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) | Z B F M |
| `o_shroud_scales` | Schuppenumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) | Z B F M |
| `o_shroud_raven` | Rabenumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) | Z B F M |
| `o_knives_thorn` | Dornwürfe | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_knives_leaf` | Messergurt | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_knives_star` | Wurfsterne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_knives_shard` | Splitterwürfe | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_tool_grapple` | Enterhaken | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_tool_claws` | Handkrallen | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_tool_whip` | Dornpeitsche | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_mask_fox` | Fuchsmaske | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_mask_moon` | Mondmaske | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_mask_smile` | Lachende Maske | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_moss` | Mooskodex | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_law` | Gesetzbuch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_tide` | Tidenbuch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_cinder` | Zunderbuch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_eye` | Buch der Augen | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_wardstone_menhir` | Hinkelstein | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_wardstone_ring` | Steinring | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_wardstone_cross` | Grabzeichen | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_wardstone_tile` | Tempelfliese | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_nest` | Nestkugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_claw` | Klauenkugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_wave` | Wellenkugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_chain` | Kettenkugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_rings` | Ringkugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_device_astrolabe` | Astrolabium | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_device_hourglass` | Sanduhr | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_device_quill` | Feder und Tinte | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_device_mirror` | Handspiegel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_antler` | Geweihlaterne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_crown` | Kronleuchte | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_shell` | Muschellampe | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_miner` | Grubenlampe | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_spire` | Turmlicht | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_jaw` | Kieferknochen | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_stag` | Hirschfetisch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_bundle` | Knochenbündel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_eye` | Augenfetisch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_star` | Sternfetisch | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_hand` | Leichenglocke | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_twin` | Zwillingsglocken | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_shell` | Nebelglocke | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_cage` | Käfigglocke | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_urn_tall` | Ahnenurne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_urn_ash` | Aschenurne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_urn_skull` | Schädelurne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_urn_canopic` | Wächterurne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_sledge` | Schlittenbug | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_warhorn_ice` | Eishorn | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shroud_pelt` | Pelzumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) | Z B F M |
| `o_tool_crampons` | Steigeisen | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_snow` | Schneekugel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_device_musicbox` | Spieldose | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_sledge` | Schlittenlaterne | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_sleigh` | Schlittengeläut | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_banner_caravan` | Karawanenwimpel | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_poison_oil` | Ölkrüge | offhand | Z B S L M | Flaschen verschmolzen → behoben (F5) | Z B F M |
| `o_device_sextant` | Winkelmesser | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_lamp_tower` | Kleiner Leuchtturm | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_porthole` | Bullaugenschild | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shroud_net` | Netzumhang | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; Datei sitzt starr (L2) | Z B F M |
| `o_device_spyglass` | Runas Fernrohr | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_bottle` | Flaschenpost | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shield_tray` | Silbertablett | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_banner_sheet` | Bettlaken | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_shroud_sheet` | Leintuch | offhand | Z B S L M | stand ab, Schal darin → Bauplan liegt an; behoben (F4) | Z B F M |
| `o_mask_moth` | Faltermaske | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_codex_herbal` | Herbarium | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_orb_honey` | Honigglas | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_fetish_corn` | Kornpuppe | offhand | Z B S L M | ohne Befund | Z B F M |
| `o_bell_desk` | Tischglocke | offhand | Z B S L M | ohne Befund | Z B F M |
| `a_helm_bark` | Borkenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_bark` | Wurzelharnisch | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_bark` | Rindenfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_bark` | Stammschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_bark` | Wurzelstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_stag` | Geweihhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_stag` | Hirschlederwams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_stag` | Fährtengriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_stag` | Pirschgamaschen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_stag` | Moosstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_fernwitch` | Reisigkrone | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_fernwitch` | Nebelgewand | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_fernwitch` | Efeubinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_fernwitch` | Farnrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_fernwitch` | Waldläufersandalen | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_leaf` | Blätterkapuze | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_leaf` | Laubmantel | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_leaf` | Moosbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_leaf` | Laubschurz | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_leaf` | Moosschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_rampart` | Zinnenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_rampart` | Mauerpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_rampart` | Torwächterfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_rampart` | Quaderschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_rampart` | Torstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_courier` | Botenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_courier` | Botenrock | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_courier` | Botengriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_courier` | Botenhosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_courier` | Botenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_court` | Gerichtsmitra | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_court` | Richterrobe | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_court` | Siegelstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_court` | Amtsrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_court` | Archivsandalen | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_mourner` | Trauerschleier | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_mourner` | Klagegewand | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_mourner` | Klagebinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_mourner` | Trauerschleppe | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_mourner` | Grabgängerschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_banner` | Geborstene Krone | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_banner` | Bannerharnisch | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_banner` | Bannerfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_banner` | Bannerschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_banner` | Bannerstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_shell` | Muschelhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_shell` | Schalenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_shell` | Krustenfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_shell` | Schalenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_shell` | Tiefenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_eel` | Flossenhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_eel` | Aalhautwams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_eel` | Flossengriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_eel` | Aalhauthosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_eel` | Flossenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_coral` | Korallenkrone | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_coral` | Korallenrobe | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_coral` | Perlenstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_coral` | Gezeitenrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_coral` | Lagunenschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_kelp` | Tanghaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_kelp` | Tangmantel | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_kelp` | Tangbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_kelp` | Algenschurz | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_kelp` | Schlickschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_kiln` | Schlothelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_kiln` | Essepanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_kiln` | Schmelzerfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_kiln` | Schlackenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_kiln` | Glutstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_goad` | Widderhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_goad` | Kettenwams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_goad` | Kettengriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_goad` | Kettenhosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_goad` | Sporenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_tinder` | Flammenhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_tinder` | Zunderrobe | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_tinder` | Funkenstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_tinder` | Zunderrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_tinder` | Kohlensandalen | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_cinder` | Kerzenkrone | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_cinder` | Aschengewand | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_cinder` | Aschenbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_cinder` | Rußschurz | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_cinder` | Aschenschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_tyrant` | Fürstenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_tyrant` | Fürstenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_tyrant` | Fürstenfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_tyrant` | Fürstenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_tyrant` | Fürstenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_noon` | Strahlenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_noon` | Sonnenharnisch | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_noon` | Sonnenfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_noon` | Sonnenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_noon` | Sonnenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_crescent` | Sichelhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_crescent` | Halbmondwams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_crescent` | Splittergriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_crescent` | Splitterhosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_crescent` | Splitterstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_prism` | Splitterkrone | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_prism` | Kristallrobe | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_prism` | Kristallstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_prism` | Schweberock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_prism` | Kristallschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_vigil` | Augenreif | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_vigil` | Nachtwachengewand | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_vigil` | Nachtwachenbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_vigil` | Nachtwachenschurz | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_vigil` | Nachtwachenschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_mercenary` | Söldnerhelm | helm | Z B S L | Zier am Boden lose und riesig → behoben (F2) | Z B F |
| `a_chest_mercenary` | Söldnerharnisch | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_mercenary` | Söldnerfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_mercenary` | Söldnerschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_mercenary` | Söldnerstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_drover` | Reisehut | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_drover` | Fuhrmannswams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_drover` | Fuhrmannsgriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_drover` | Reithosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_drover` | Reitstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_merchant` | Turban | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_merchant` | Händlerkaftan | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_merchant` | Händlerstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_merchant` | Pluderhosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_merchant` | Schnabelschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_smith` | Schweißmaske | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_smith` | Schmiedepanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_smith` | Hammerfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_smith` | Schmiedeschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_smith` | Nagelstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_apprentice` | Schutzbrille | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_apprentice` | Lederschürze | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_apprentice` | Arbeitshandschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_apprentice` | Arbeitshosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_apprentice` | Arbeitsstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_crypt` | Totenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_crypt` | Gruftharnisch | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_crypt` | Gruftfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_crypt` | Gruftschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_crypt` | Gruftstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_raven` | Rabenhaube | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_raven` | Rabenwams | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_raven` | Rabengriffe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_raven` | Rabenhosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_raven` | Rabenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_patchwork` | Kopftuch | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_patchwork` | Flickenmantel | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_patchwork` | Flickenbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_patchwork` | Flickenrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_patchwork` | Flickenschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_rimeguard` | Zackenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_rimeguard` | Zinnenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_rimeguard` | Reiffäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_rimeguard` | Firnschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_rimeguard` | Wintersilberstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_iceweave` | Eisschleier | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_iceweave` | Eisgewebe | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_iceweave` | Pelzfäustlinge | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_iceweave` | Schneerock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_iceweave` | Filzstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_dunes` | Strohhut | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_dunes` | Leinenhemd | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_dunes` | Leinenbinden | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_dunes` | Beinwickel | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_dunes` | Sandstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_hull` | Bughelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_hull` | Plankenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_hull` | Tauwerkfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_hull` | Plankenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_hull` | Seestiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_sailcloth` | Südwester | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_sailcloth` | Segelmantel | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_sailcloth` | Netzstulpen | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_sailcloth` | Segelrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_sailcloth` | Bootsschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_shutter` | Wetterhahnhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_shutter` | Ladenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_shutter` | Lattenfäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_shutter` | Bretterschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_shutter` | Holzschuhe | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_livery` | Dienerperücke | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_livery` | Livree | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_livery` | Weiße Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_livery` | Kniehosen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_livery` | Schnallenschuhe | boots | Z B S L | ohne Befund | Z B F |
| `j_amulet_acorn` | Eichelanhänger | amulet | Z B | ohne Befund | Z B |
| `j_amulet_thorncollar` | Dornenkette | amulet | Z B | ohne Befund | Z B |
| `j_amulet_fang` | Wolfszahn | amulet | Z B | ohne Befund | Z B |
| `j_amulet_stagheart` | Hirschherz | amulet | Z B | ohne Befund | Z B |
| `j_amulet_citykey` | Stadtschlüssel | amulet | Z B | ohne Befund | Z B |
| `j_amulet_oathcoin` | Schwurmünze | amulet | Z B | ohne Befund | Z B |
| `j_amulet_mourning` | Trauermedaillon | amulet | Z B | ohne Befund | Z B |
| `j_amulet_guardorder` | Wächterorden | amulet | Z B | ohne Befund | Z B |
| `j_amulet_tidetear` | Tidenträne | amulet | Z B | ohne Befund | Z B |
| `j_amulet_pearlstring` | Perlenschnur | amulet | Z B | ohne Befund | Z B |
| `j_amulet_shellcoin` | Muschelmünze | amulet | Z B | ohne Befund | Z B |
| `j_amulet_oracleeye` | Orakelauge | amulet | Z B | ohne Befund | Z B |
| `j_amulet_emberglass` | Glutphiole | amulet | Z B | ohne Befund | Z B |
| `j_amulet_chainlink` | Kettenglied | amulet | Z B | ohne Befund | Z B |
| `j_amulet_coalheart` | Kohlenherz | amulet | Z B | ohne Befund | Z B |
| `j_amulet_princeseal` | Fürstensiegel | amulet | Z B | ohne Befund | Z B |
| `j_amulet_noonstar` | Mittagsstern | amulet | Z B | ohne Befund | Z B |
| `j_amulet_darkmoon` | Dunkelmond | amulet | Z B | ohne Befund | Z B |
| `j_amulet_prismcage` | Prismenkäfig | amulet | Z B | ohne Befund | Z B |
| `j_amulet_heartshard` | Splitter des Herzens | amulet | Z B | ohne Befund | Z B |
| `j_amulet_compass` | Reisekompass | amulet | Z B | ohne Befund | Z B |
| `j_amulet_scent` | Duftfläschchen | amulet | Z B | ohne Befund | Z B |
| `j_amulet_fairlady` | Damenbildnis | amulet | Z B | ohne Befund | Z B |
| `j_amulet_collier` | Sternencollier | amulet | Z B | ohne Befund | Z B |
| `j_amulet_nail` | Glücksnagel | amulet | Z B | ohne Befund | Z B |
| `j_amulet_plumb` | Schmiedelot | amulet | Z B | ohne Befund | Z B |
| `j_amulet_skullcharm` | Schädelkette | amulet | Z B | ohne Befund | Z B |
| `j_amulet_ravenclaw` | Rabenkralle | amulet | Z B | ohne Befund | Z B |
| `j_amulet_gravecoin` | Fährpfennig | amulet | Z B | ohne Befund | Z B |
| `j_amulet_firefly` | Glühwürmchenglas | amulet | Z B | ohne Befund | Z B |
| `j_amulet_snowdrop` | Schneeglöckchen | amulet | Z B | ohne Befund | Z B |
| `j_amulet_windkey` | Aufziehschlüssel | amulet | Z B | ohne Befund | Z B |
| `j_amulet_scarab` | Skarabäus | amulet | Z B | ohne Befund | Z B |
| `j_amulet_amber` | Bernsteinanhänger | amulet | Z B | ohne Befund | Z B |
| `j_amulet_whistle` | Bootsmannspfeife | amulet | Z B | ohne Befund | Z B |
| `j_amulet_appleblossom` | Apfelblüte | amulet | Z B | ohne Befund | Z B |
| `j_amulet_pocketwatch` | Taschenuhr | amulet | Z B | ohne Befund | Z B |
| `j_ring_root` | Wurzelring | ring | Z B | ohne Befund | Z B |
| `j_ring_bramble` | Brombeerring | ring | Z B | ohne Befund | Z B |
| `j_ring_hunter` | Jägerring | ring | Z B | ohne Befund | Z B |
| `j_ring_stagseal` | Hirschsiegel | ring | Z B | ohne Befund | Z B |
| `j_ring_dew` | Tauring | ring | Z B | ohne Befund | Z B |
| `j_ring_citizen` | Bürgerring | ring | Z B | ohne Befund | Z B |
| `j_ring_judge` | Richterring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) | Z B |
| `j_ring_widow` | Witwenring | ring | Z B | ohne Befund | Z B |
| `j_ring_kings` | Königsring | ring | Z B | ohne Befund | Z B |
| `j_ring_pearl` | Perlring | ring | Z B | ohne Befund | Z B |
| `j_ring_eel` | Aalring | ring | Z B | ohne Befund | Z B |
| `j_ring_drowned` | Ring der Ertrunkenen | ring | Z B | ohne Befund | Z B |
| `j_ring_oracle` | Orakelring | ring | Z B | ohne Befund | Z B |
| `j_ring_link` | Gliederring | ring | Z B | ohne Befund | Z B |
| `j_ring_ember` | Glutring | ring | Z B | ohne Befund | Z B |
| `j_ring_slag` | Schlackenring | ring | Z B | ohne Befund | Z B |
| `j_ring_tyrant` | Fürstenring | ring | Z B | ohne Befund | Z B |
| `j_ring_corona` | Koronaring | ring | Z B | ohne Befund | Z B |
| `j_ring_umbra` | Umbraring | ring | Z B | ohne Befund | Z B |
| `j_ring_prism` | Prismenring | ring | Z B | ohne Befund | Z B |
| `j_ring_vigil` | Ring der Nachtwache | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) | Z B |
| `j_ring_trader` | Händlerring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) | Z B |
| `j_ring_dancer` | Tänzerring | ring | Z B | ohne Befund | Z B |
| `j_ring_gambler` | Spielerring | ring | Z B | ohne Befund | Z B |
| `j_ring_envoy` | Gesandtenring | ring | Z B | ohne Befund | Z B |
| `j_ring_rivet` | Nietenring | ring | Z B | ohne Befund | Z B |
| `j_ring_weld` | Schweißring | ring | Z B | ohne Befund | Z B |
| `j_ring_bone` | Knochenring | ring | Z B | ohne Befund | Z B |
| `j_ring_thief` | Diebesring | ring | Z B | ohne Befund | Z B |
| `j_ring_gravedigger` | Totengräberring | ring | Z B | ohne Befund | Z B |
| `j_ring_rime` | Reifring | ring | Z B | ohne Befund | Z B |
| `j_ring_lamplight` | Laternenring | ring | Z B | ohne Befund | Z B |
| `j_ring_burnglass` | Linsenring | ring | Z B | ohne Befund | Z B |
| `j_ring_knot` | Knotenring | ring | Z B | ohne Befund | Z B |
| `j_ring_fleet` | Flottenring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) | Z B |
| `j_ring_wheat` | Ährenring | ring | Z B | ohne Befund | Z B |
| `j_ring_button` | Livreeknopf | ring | Z B | ohne Befund | Z B |
| `u_oak_oath` | Eichenschwur | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `u_death_knell` | Totengeläut | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_horizon` | Horizont | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_anvil_song` | Ambosslied | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_long_debt` | Lange Schuld | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_needle_thread` | Nadel und Faden | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `u_last_word` | Das letzte Wort | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_second_moon` | Zweiter Mond | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `u_kindled_crown` | Entzündete Krone | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_flood_staff` | Stab der Flut | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_clockwork` | Uhrwerk des Himmels | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_hollow_star` | Hohler Stern | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_ferryman` | Fährmannsstab | weapon | Z B S L M | war über der Grenze (sp_firebomb, sp_frostflask, sp_smoke 11,9 cm (Benommen, Wanken behoben: F14)) → behoben (L1) | Z B F M |
| `u_ancestor_drum` | Trommel der Ahnen | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_unwritten_name` | Ungeschriebener Name | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_half_gate` | Das halbe Tor | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_living_bark` | Lebende Rinde | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_smoke_mirror` | Rauchspiegel | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_venom_ledger` | Giftregister | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_borrowed_hour` | Geborgte Stunde | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_name_lantern` | Laterne der Namen | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_kings_promise` | Versprechen des Königs | offhand | Z B S L M | ohne Befund | Z B F M |
| `u_white_antlers` | Krone des Weißen Hirsches | helm | Z B S L | ohne Befund | Z B F |
| `u_judges_hood` | Haube des Richters | helm | Z B S L | ohne Befund | Z B F |
| `u_flood_crown` | Flutkrone | helm | Z B S L | ohne Befund | Z B F |
| `u_ashen_wreath` | Aschekranz | helm | Z B S L | ohne Befund | Z B F |
| `u_open_eye` | Das offene Auge | helm | Z B S L | ohne Befund | Z B F |
| `u_deep_voice` | Stimme der Tiefe | helm | Z B S L | ohne Befund | Z B F |
| `u_bramble_mail` | Brombeerpanzer | chest | Z B S L | ohne Befund | Z B F |
| `u_quiet_robe` | Stille Robe | chest | Z B S L | ohne Befund | Z B F |
| `u_pearl_coat` | Perlenmantel | chest | Z B S L | ohne Befund | Z B F |
| `u_oven_heart` | Herz des Ofens | chest | Z B S L | ohne Befund | Z B F |
| `u_mended_sky` | Geflickter Himmel | chest | Z B S L | ohne Befund | Z B F |
| `u_white_heart` | Das Weiße Herz | chest | Z B S L | ohne Befund | Z B F |
| `u_juggler` | Handschuhe des Gauklers | gloves | Z B S L | ohne Befund | Z B F |
| `u_root_grip` | Wurzelgriff | gloves | Z B S L | ohne Befund | Z B F |
| `u_slag_hands` | Schlackenhände | gloves | Z B S L | ohne Befund | Z B F |
| `u_borrowed_hands` | Geliehene Hände | gloves | Z B S L | ohne Befund | Z B F |
| `u_final_link` | Das letzte Glied | gloves | Z B S L | ohne Befund | Z B F |
| `u_long_march` | Der lange Marsch | legs | Z B S L | ohne Befund | Z B F |
| `u_drowned_train` | Schleppe der Ertrunkenen | legs | Z B S L | ohne Befund | Z B F |
| `u_ember_apron` | Glutschurz | legs | Z B S L | ohne Befund | Z B F |
| `u_hare_leap` | Hasensprung | boots | Z B S L | ohne Befund | Z B F |
| `u_star_steps` | Sternenschritte | boots | Z B S L | ohne Befund | Z B F |
| `u_gravewalker` | Grabgänger | boots | Z B S L | ohne Befund | Z B F |
| `u_black_sun` | Schwarze Sonne | boots | Z B S L | ohne Befund | Z B F |
| `u_empty_locket` | Leeres Medaillon | amulet | Z B | ohne Befund | Z B |
| `u_frozen_tear` | Gefrorene Träne | amulet | Z B | ohne Befund | Z B |
| `u_tyrants_chain` | Kette des Fürsten | amulet | Z B | ohne Befund | Z B |
| `u_wager` | Der Einsatz | ring | Z B | ohne Befund | Z B |
| `u_last_coal` | Letzte Kohle | ring | Z B | ohne Befund | Z B |
| `u_two_shadows` | Zwei Schatten, ein Licht | ring | Z B | ohne Befund | Z B |
| `u_snow_shovel` | Halvars Schaufel | weapon | Z B S L M | ohne Befund | Z B F M |
| `u_sledge_runners` | Schlittenkufen | boots | Z B S L | ohne Befund | Z B F |
| `u_lullaby` | Eddas Spieluhr | amulet | Z B | ohne Befund | Z B |
| `u_millrun` | Mahlgang | boots | Z B S L | ohne Befund | Z B F |
| `u_bear_trap` | Fangeisen | gloves | Z B S L | ohne Befund | Z B F |
| `u_snuffer` | Kerzenlöscher | helm | Z B S L | ohne Befund | Z B F |
| `u_clapper` | Klöppel der Stadtglocke | amulet | Z B | ohne Befund | Z B |
| `u_ladle` | Schürze mit Kelle | legs | Z B S L | ohne Befund | Z B F |
| `u_harpoon` | Harpunenspitze | amulet | Z B | ohne Befund | Z B |
| `u_hammer_beat` | Hammertakt | ring | Z B | ohne Befund | Z B |
| `u_smoke_kettle` | Rauchkessel | chest | Z B S L | ohne Befund | Z B F |
| `u_marshal_chain` | Kasimirs Kette | gloves | Z B S L | ohne Befund | Z B F |
| `u_nesrin_lens` | Nesrins Linse | amulet | Z B | ohne Befund | Z B |
| `u_last_daylight` | Das letzte Tageslicht | helm | Z B S L | ohne Befund | Z B F |
| `u_cast_net` | Sönkes Wurfnetz | gloves | Z B S L | ohne Befund | Z B F |
| `u_coast_fires` | Küstenfeuer | ring | Z B | ohne Befund | Z B |
| `u_captains_coat` | Runas Segeltuchmantel | chest | Z B S L | ohne Befund | Z B F |
| `u_shuttle` | Mechthilds Schiffchen | weapon | Z B S L M | lag doppelt oder nur mit einer Hand am Boden → behoben (F2) | Z B F M |
| `u_straw_hat` | Strohhut mit Loch | helm | Z B S L | ohne Befund | Z B F |
| `u_key_bunch` | Albrechts Schlüsselbund | ring | Z B | ohne Befund | Z B |
| `s_white_trail_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_white_trail_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_white_trail_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_white_trail_boots` | Stiefel | boots | Z B S L | ohne Befund | Z B F |
| `s_kings_gate_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_kings_gate_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_kings_gate_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_kings_gate_ring` | Ring | ring | Z B | ohne Befund | Z B |
| `s_drowned_prayers_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_drowned_prayers_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_drowned_prayers_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `s_drowned_prayers_ring` | Ring | ring | Z B | ohne Befund | Z B |
| `s_ash_chain_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_ash_chain_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_ash_chain_boots` | Stiefel | boots | Z B S L | ohne Befund | Z B F |
| `s_ash_chain_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `s_half_dark_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_half_dark_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_half_dark_boots` | Stiefel | boots | Z B S L | ohne Befund | Z B F |
| `s_half_dark_ring` | Ring | ring | Z B | ohne Befund | Z B |
| `s_gravediggers_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_gravediggers_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_gravediggers_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_gravediggers_boots` | Stiefel | boots | Z B S L | ohne Befund | Z B F |
| `s_endless_road_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_endless_road_boots` | Stiefel | boots | Z B S L | ohne Befund | Z B F |
| `s_endless_road_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `s_endless_road_ring` | Ring | ring | Z B | ohne Befund | Z B |
| `s_back_to_back_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_back_to_back_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_back_to_back_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_back_to_back_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `s_sledge_ride_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_sledge_ride_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_sledge_ride_legs` | Beinkleider | legs | Z B S L | ohne Befund | Z B F |
| `s_sledge_ride_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `s_lampwrights_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_lampwrights_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_lampwrights_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_lampwrights_ring` | Ring | ring | Z B | ohne Befund | Z B |
| `s_summer_garden_helm` | Haube | helm | Z B S L | ohne Befund | Z B F |
| `s_summer_garden_chest` | Mantel | chest | Z B S L | ohne Befund | Z B F |
| `s_summer_garden_gloves` | Handschuhe | gloves | Z B S L | ohne Befund | Z B F |
| `s_summer_garden_amulet` | Anhänger | amulet | Z B | ohne Befund | Z B |
| `a_helm_delver` | Grubenhelm | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_delver` | Grubenpanzer | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_delver` | Grabefäuste | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_delver` | Stollenschienen | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_delver` | Grubenstiefel | boots | Z B S L | ohne Befund | Z B F |
| `a_helm_quietfolk` | Augentuch | helm | Z B S L | ohne Befund | Z B F |
| `a_chest_quietfolk` | Deckenmantel | chest | Z B S L | ohne Befund | Z B F |
| `a_gloves_quietfolk` | Tastfäustlinge | gloves | Z B S L | ohne Befund | Z B F |
| `a_legs_quietfolk` | Deckenrock | legs | Z B S L | ohne Befund | Z B F |
| `a_boots_quietfolk` | Leisetreter | boots | Z B S L | ohne Befund | Z B F |
| `j_amulet_cellarkey` | Kellerschlüssel | amulet | Z B | ohne Befund | Z B |
| `j_amulet_lastcandle` | Letzte Kerze | amulet | Z B | ohne Befund | Z B |
| `j_ring_digger` | Gräberring | ring | Z B | Modelldatei als Zeichen unleserlich → zurück zum Bauplan (F1) | Z B |
| `j_ring_toll` | Glockenring | ring | Z B | ohne Befund | Z B |
| `u_felt_soles` | Filzsohlen | boots | Z B S L | ohne Befund | Z B F |
| `u_crier_hat` | Wenzels Federhut | helm | Z B S L | ohne Befund | Z B F |
| `u_key_ring` | Osrics Schlüsselbund | amulet | Z B | ohne Befund | Z B |

## Nachprüfung

Session N1, unabhängig vom ersten Durchgang. Vergleichsstände: `9cb81dd` (vor P1) und der Stand von P1. Eingemischt sind `kind-ptolemy-tos089`, `nach-bosse` und `nach-leute`; danach wurde neu gemessen.

### Neue Funde, alle behoben

| Nr. | Was | Ursache | behoben in | Commit | gesichert durch |
|---|---|---|---|---|---|
| N1 | Bodenlanger Saum klappte um: Seelenrufer (Kettenspitze 39 cm unter dem Boden, Bahn 13 cm), Arkanistin (14 cm), Begleiterin Seraphe (7 cm). Wächter und Schattenläufer haben den Fehler nicht | Kette endet unter dem Boden, das letzte Glied muss sich umlegen | `nachbesserungen.mjs` (`hem`), Modelldateien neu, danach `rueckseiten.mjs` | `5a581b00` und davor | `figures.saum` |
| N2 | Hinterer Stiefel trat durch den Umhang: Wächter bis 40 cm über 5 Bilder (`earthsplitter`), 15 cm (`challenge`), Arkanistin 12 cm (Rolle) | Stoff durfte nicht schneller ausweichen, als er fällt | `anim/chains.ts` | `6c28b0dd` | `figures.fersen`: höchstens 2 Bilder, unter 20 cm |
| N3 | Haar der Arkanistin knüllte sich beim Zauberschwung in der Luft | Rückschritt aus F9: Haar legte sich auf einen Umhang, der längst zur Seite geschwungen war | `anim/chains.ts` | `1da15bf3` | `figures.stofflagen`, `figures.hair` |
| N4 | Blaues Dreieck am Hinterkopf des Wächters | Farbrest der Vorlage | `nachbesserungen.mjs` | `edccea16` | Bild |
| N5 | Zweihandwaffen des Wächters sprangen in Rolle und Taumeln bis 24 cm hin und her | Die Suche nach der freien Lage wechselte von Bild zu Bild die Seite des Leibs | `anim/biped.ts` (`FLIP`, `STICK`) | `174b682d`, `76a39419`, `4b460a1c` | `figures.griff*`, Messung unten |
| N6 | „Absoluter Nullpunkt“ hatte 24 % Höchsttempo verloren (57 → 43 m/s) | neue Stabhaltung aus dem ersten Durchgang | `anim/casts_arcanist.ts` | `edccea16` | Messung: 52 bis 53 m/s, Stab bleibt frei |
| N7 | Schuppen-, Raben-, Laub- und Lakenmantel: Im verdrehten Schlag stieß der Rücken als schwarzer Keil durchs Tuch | Jede Ecke des groben Tuchs hing an eigenen Knochen | `gear/frames.ts` `back`: hängt starr am Brustkorb wie die drei modellierten Mäntel, Schuppen liegen auf | `4a5cf257` | Bild, `figures.mantel`, `figures.durchblick.beute` |

### Messwerte

- **Schwung** gegen `9cb81dd`, alle 91 Handlungen: Höchsttempo im Mittel 56,0 → 56,2 m/s, Anteil des Ausholens 41 % → 41 %, Ruck 55,7 → 55,6, auffällig 57 → 57. Einzelne Höchstwerte schwanken, weil Schläge ihre Fassung würfeln (`greatsword_l1` 83 oder 98 m/s, in beiden Ständen).
- **Zittern** der Waffen, Summe aller Hin-und-her-Ausschläge über 510 Läufe: 3,7 → 3,3 m, Wächter 1,5 → 1,1 m (jeweils ohne und mit N5).
- **Rechenzeit**, µs je Figur und Bild auf dieser Maschine (`tools/modelle/rechenzeit.mjs`, neu), vor P1 / P1 / jetzt: Arkanistin 50–52 / 69–74 / 64, Seelenrufer 43 / 51–61 / 45–53, Wächter 38–39 / 42–46 / 41–44, Schattenläufer 45 / 46 / 45. Ursache waren die Hindernisse unter Umhang und Haar, die je Glied neu gerechnet wurden; sie werden jetzt einmal je Bild vorgerechnet. Der Umbau selbst liefert auf die letzte Stelle dieselbe Bewegung. Ganz zurück geht es nicht: Der Rest sind Stab, Ferse und Haarlage, also F9, F11, F12 und N2.
- **Tests** nach der letzten Einmischung: Griff 682, Sitz und Mäntel 72, übrige Figuren, Gegenstände und Bosswaffen 1648, alle grün; `npx tsc --noEmit` sauber. `figures.durchblick` samt Beute lief zuletzt nach N7 grün, danach kamen nur Änderungen an Haltungen und Bewegungen.

### Angesehen

- 228 Trachten (57 je Held) in sieben Bewegungen aus acht Richtungen; jedes der 537 eigenen Rüstungs-, Waffen- und Nebenhandstücke kommt darin vor. Je Stück ist das ein Augenblick, nicht jede Bewegung an jedem Körper.
- Alle Schlagketten der zwölf Waffenarten von vorn und hinten, alle Fähigkeiten, zehn seltene Bewegungen, Rolle, Taumeln, Sturz, Ruhegesten, Farbsätze, Stufen 0 bis 5.
- Schal des Schattenläufers beim Anlaufen, Anhalten, Wenden, seitwärts, rückwärts und aus der Rolle.
- Nahstufe von Kopf, Rumpf und Händen der Helden und der Köpfe der vier Begleiter, gezeichnet wie in der Zuflucht.
- 47 andere Figuren mit geändertem Umhang, Stab oder Aufnäher (Gegner, Hauptleute, Bewohner, Begleiter) in Stand, Lauf, Schlag, Zauber und Treffer: kein Schaden.

### Weiter offen

- N2: Der Stiefel berührt den Umhang noch für ein bis zwei Bilder, höchstens 18,6 cm.
- N5: `crystal_l3` (19 cm) und `blade_storm` (18 cm) zeigen im Messwert schnelle Richtungswechsel, gleich stark wie vor P1. Im Bild sind es Drehschläge, kein Zittern.
- Der Schal des Schattenläufers kommt durch das Tuch der Rauchmäntel, statt darüber zu liegen. Von hinten zu sehen, stört kaum, war vorher ebenso.
- **Nicht geprüft:** die sieben Sonderfähigkeiten und die Waffenschläge samt Effekt im Spiel, 120 Bilder je Sekunde im Bild, Telefon, Mehrspielermodus, Zuflucht und Inventar im laufenden Spiel (nur mit demselben Netz und derselben Umrissart in der Vorschau).

### Für andere Bereiche (N1)

- Vorschau `figures.html` mit `nah=1` und der Umrissart `hull`: Das Augenlicht des Seelenrufers wirkt zerschnitten. Diese Verbindung kommt im Spiel nicht vor, dort ist das Auge ganz. Wer Nahbilder prüft, nimmt `outline=depth`.
- Die drei roten Tests der Gegner aus dem ersten Durchgang sind auf dem heutigen Stand grün.

### Für den Lead (N1)

- L4 und L7 unverändert, keine Messung dazu.
- Rechenzeit: Arkanistin bleibt rund 13 µs über dem Stand vor P1. Weniger ginge nur mit Verzicht auf eine der Korrekturen oder mit einem Umbau der Stoffketten; notiert in `leistung-notizen.md`.
- `tests/bosses.waffe.pruefung.ts` (N4): Der letzte Stand prüft nicht mehr, ob die Waffe im Treffer unten in der Fläche ist; das sind 43 Prüfungen weniger. Ob das so gewollt ist, bitte mit N4 klären.
