# Gegenstände: letzter Durchgang

Stand: 28.12.2026. Verglichen sind alle 249 Waffen und Nebenhände, die ein Modell hatten. **108 behalten ihr Modell, 141 stehen wieder beim Bauplan.** Keine neuen Modelle, keine Credits.

**Beim Zusammenführen:** `table.ts` und die Umrisse sind wie bisher nicht im Zweig. `node tools/modelle/gegenstand.mjs tabelle`, danach `node tools/modelle/umrisse.mjs`. Bis dahin nennt die Tabelle Dateien, die es nicht mehr gibt.

## 1. Verfeinerte Baupläne

Links vorher, rechts nachher: ![Baupläne](items-rest-bauplaene.jpg)

| Stück | Dreiecke vorher | nachher | | Neu |
|---|---|---|---|---|
| `w_hammer_rootmaul` Wurzelhammer | 522 | 646 | +24 % | Steinbrocken und Moos am Kopf |
| `w_shortsword_cutlass` Entermesser | 556 | 640 | +15 % | dunkler Klingenrücken, gefasster Ansatz, Muschelkorb |
| `w_runefocus_tidewheel` Gezeitenrad | 280 | 294 | +5 % | breite Wogen mit überschlagendem Kamm statt dünner Haken |
| `w_cursedbook_bark` Rindenkodex | 440 | 564 | +28 % | Borkenrand, Zweiggabel, Buchrücken |
| `w_cursedbook_hide` Hautbuch | 624 | 804 | +29 % | zweiter Lederton am Rand, Naht |
| `w_cursedbook_ledger` Schuldbuch | 374 | 434 | +16 % | dunkler Rand, Messingrücken |
| `w_cursedbook_shellbook` Muschelbrevier | 466 | 562 | +21 % | Muschelrand in Grünspan, Buchrücken |
| `w_cursedbook_chained` Kettenbuch | 1020 | 1264 | +24 % | Stahlrand, Querbeschläge, Schloss |
| `w_cursedbook_embers` Brandschrift | 388 | 440 | +13 % | glühend kupferner Zackenrand um dunkles Feld |
| `w_cursedbook_wings` Fledermausbuch | 558 | 698 | +25 % | dunkle Flughaut, Armknochen |
| `w_cursedbook_songbook` Liederbuch der Amme | 1242 | 1366 | +10 % | dunkler Rand, vier statt zwei Ecken, Buchrücken |
| `w_sword_shield_shutterward` Ladenwehr | 804 | 876 | +9 % | Rahmen in zweitem Holzton, Fugen (nur der Schild; die Klinge hat ein Modell) |
| `w_hammer_grainflail` Dreschflegel | 764 | 864 | +13 % | Maserung an Stiel und Schwengel |
| `w_shortsword_cellarkey` Speicherschlüssel | 720 | 836 | +16 % | Stein im Kleeblatt, dunkle Kerben im Bart, Rille im Schaft |
| `u_horizon` Horizont | 900 | 1024 | +14 % | dunkle Klingenwurzel, Hohlkehlen, Querstück durch den Ring |

Die Bodenstücke hätten damit im Mittel 502 Dreiecke gehabt, die Prüfung erlaubt 500. Schriftzeilen und andere Platten unter 2,2 cm Breite haben am Boden deshalb keine Fase mehr (`lootGear.ts`): Mittel jetzt 498, vorher 499. Alt und neu nebeneinander sind nicht zu unterscheiden.

## 2. Nachtwächterlaterne und Richterzepter

Das Laternenmodell gehört zur Nachtwächterlaterne (`w_staff_nightwatch`) und liegt jetzt dort. Der Krummstab mit Leuchtstein passt nicht zum Richterzepter; dessen Bauplan (goldene Krone mit Kugel) trifft den Namen besser und gilt wieder. Kein reiner Tausch also: Das Krummstabmodell entfällt.

## 3. Krähenstab und Glockenjoch

Beide zurück beim Bauplan: Schnabel und Flügel beziehungsweise Joch mit zwei Glocken sind im Zeichen und in der Hand sofort zu erkennen. Beim Modell verschmolz beides zu einer Fläche, ein anderer Blickwinkel hätte daran nichts geändert.

Links Bauplan, rechts Modell (wo keines mehr ist: noch einmal der Bauplan): ![Stäbe](items-rest-staebe.jpg)

## 4. Vergleich Bauplan gegen Modell

Werkzeug: `node tools/modelle/gegenueber.mjs <ziel> [kennung …]` zeigt links den Bauplan, rechts das Modell: Zeichen groß und in echter Größe, Figur aus der Spielkamera und schräg von vorn, dazu die Dreiecke. Behaltene Modelle: [Bogen 1](items-rest-modelle-1.jpg), [Bogen 2](items-rest-modelle-2.jpg).

Maßstab war: Erkennt man das Stück am Namen, und unterscheidet es sich von seinen Geschwistern? Häufige Gründe für den Rückweg:

- **Klingen:** Die Modelle sind fast alle gerade, breite Schwerter. Welle, Säge, Doppelklinge, Haken, Degen und das Leuchten der Hohlkehle ab hoher Seltenheit gingen verloren.
- **Schwebende Foki und Kristalle:** Der Kern ist in Spielgröße ein dunkler Fleck, der Bauplan zeigt eine klare Form mit Leuchtpunkt.
- **Hämmer, Stäbe, Totems:** Kopf ohne Merkmal (Klotz, Keule, Kugel) oder so dick, dass er die Figur verdeckt.
- **Nebenhände am Gürtel:** Einzelteile (Phiolen, Messer, Glocken) verschmolzen.

Die Auswahl ist ein Urteil nach Ansicht. Wer ein Stück anders sieht: Datei und Satzeintrag aus der Geschichte zurückholen, dann `tabelle` und `umrisse`.

### Zurück beim Bauplan (Dreiecke Bauplan / Modell, Paare beide Hände)

- **`o_banner_`** sheet 362/899
- **`o_bell_`** cage 580/895, shell 370/899, twin 700/900
- **`o_codex_`** cinder 228/896, herbal 568/900, law 442/900, moss 414/990
- **`o_device_`** astrolabe 694/900, musicbox 1220/900, spyglass 644/900
- **`o_fetish_`** corn 1594/891, star 808/900
- **`o_knives_`** leaf 700/900, shard 564/900, thorn 564/900
- **`o_lamp_`** tower 824/898
- **`o_orb_`** chain 566/899, claw 398/900, honey 762/900, rings 478/899
- **`o_poison_`** courtly 464/895, eel 528/900, ember 284/900, spore 454/899
- **`o_relic_`** dome 462/900, gable 414/899
- **`o_shield_`** corona 1370/900, gate 390/898, masterwork 502/899, porthole 760/900, sledge 676/900, tray 1550/900
- **`o_shroud_`** raven 396/899, sheet 352/900
- **`o_tool_`** claws 220/899, crampons 562/900, whip 380/900
- **`o_urn_`** tall 496/900
- **`o_wardstone_`** ring 384/900
- **`o_warhorn_`** stag 320/899
- **`u_`** anvil_song 994/900, clockwork 784/896, death_knell 1164/900, flood_staff 696/900, half_gate 244/900, hollow_star 504/900, kindled_crown 692/900, last_word 502/900, long_debt 1566/1118, name_lantern 600/896, needle_thread 568/1798, oak_oath 1308/1800, smoke_mirror 260/897, unwritten_name 780/899
- **`w_crystal_`** amberdrop 454/899, crownjewel 220/900, emberheart 176/900, icicle 228/900, keystone 108/900, pearl 272/900, thorncage 326/900
- **`w_cursedbook_`** chainplan 1360/900, scroll 444/900, tablets 404/900
- **`w_daggers_`** clothespegs 548/1796, courtpins 840/1800, eelteeth 1056/1800, iciclepair 1048/1800, ringknives 756/1800, slagfangs 1060/1800
- **`w_greatsword_`** chainsplitter 826/900, doubletooth 614/899, judge 340/1098, kingguard 518/900, noonblade 884/900, obsidianfang 478/900, sawback 556/900, sledgerunner 620/900, sunglass 664/1110, tideturner 928/900
- **`w_hammer_`** anchor 580/900, antlermaul 672/900, anvil 504/900, conch 656/900, glacierram 634/900, piledriver 1182/900, skullram 626/900, tombram 736/900, wallbreaker 664/899
- **`w_runefocus_`** brokensun 590/900, cog 476/898, gate 334/900, lattice 332/900, musicwork 1006/899, nautilus 542/899, seal 446/899, shipwheel 736/899, sundial 624/898
- **`w_shadowblades_`** boathooks 1020/1800, cinderwings 1060/1800, gravewhisper 1052/1800, hedgeshears 620/1800, jinglesickles 1940/1798, mothwings 1172/1800, undertow 1556/1800, voidpair 988/1800
- **`w_shortsword_`** duelist 356/900, herald 420/900, icesaw 484/900, linkcutter 858/900, oathbreaker 550/900, sirenblade 454/900, wolfsong 604/900
- **`w_soulstaff_`** beeskep 1090/900, bellbuoy 956/898, crow 626/900, fan 632/896, jelly 564/900, jinglering 1928/900, spine 1352/900, sunsail 1514/900, urn 600/900, yoke 622/894
- **`w_staff_`** candelabra 1110/900, lighthouse 940/899, sceptre 614/900, snowstar 1116/900
- **`w_sword_shield_`** caravaner 716/1800, coronaedge 1722/1800, floeward 864/1799, journeyman 484/1800, mirrorguard 1330/1799, thornguard 1050/1800, tideward 910/1799
- **`w_totem_`** bark 444/899, figurehead 972/896, hands 660/900, idol 464/900, spiral 660/900, strawman 936/900

### Modell behalten (Dreiecke Bauplan / Modell in der Spielansicht)

- **`o_banner_`** dusk 870/599, tails 248/599, torn 286/595
- **`o_bell_`** desk 666/599, hand 380/600
- **`o_codex_`** eye 354/599
- **`o_device_`** hourglass 300/600, mirror 278/599, quill 204/600, sextant 798/599
- **`o_fetish_`** bottle 648/599, bundle 208/598, eye 954/600, jaw 500/600, stag 446/600
- **`o_knives_`** star 422/600
- **`o_lamp_`** antler 532/598, crown 560/600, miner 416/600, shell 482/598, sledge 772/599, spire 458/598
- **`o_mask_`** fox 256/599, moon 332/599, moth 596/598, smile 194/600
- **`o_orb_`** nest 620/597, snow 710/600, wave 190/600
- **`o_shield_`** antler 792/917, coffin 282/900, king 234/900, shell 296/899, slag 408/898
- **`o_shroud_`** net 886/600, pelt 1296/599, torn 492/600
- **`o_tool_`** grapple 290/600
- **`o_urn_`** ash 350/598, canopic 678/598, skull 246/600
- **`o_wardstone_`** cross 248/599, menhir 320/600, tile 282/600
- **`o_warhorn_`** ice 558/600, ram 342/600
- **`u_`** ancestor_drum 1132/898, borrowed_hour 764/599, ferryman 742/968, kings_promise 1064/908, living_bark 288/900, second_moon 1256/1798, shuttle 908/1798, snow_shovel 942/900, venom_ledger 640/600
- **`w_crystal_`** acorn 282/900, geode 292/900, hourglass 282/899, lampglass 408/899, scarab 542/898
- **`w_cursedbook_`** household 692/900
- **`w_daggers_`** barkthorns 1156/1788, forks 868/1800, graverobbers 676/1800, jackalteeth 972/1800, noonshards 1064/1800, oysterknives 736/1800, staghorns 784/1800
- **`w_greatsword_`** briar 772/900, captainsaber 920/900, warscythe 578/900
- **`w_hammer_`** emberkiln 928/900, prismram 520/900
- **`w_runefocus_`** furnaceeye 414/900, lens 900/899, rosewood 192/899
- **`w_shadowblades_`** antlerhooks 1064/1798, fans 820/1800, moonsickles 1108/1796, mourners 996/1800, tyrantclaws 1420/1800
- **`w_shortsword_`** eelspine 874/900, khopesh 834/900, nightnoon 442/900
- **`w_soulstaff_`** kingskull 588/900, moon 464/899, wreath 798/900
- **`w_staff_`** firebasket 766/900, lenshook 862/900, nightwatch 520/900, shardwreath 646/900, staghead 734/900, starfinder 928/899, trident 536/900, wavecrook 562/900, wispfork 584/900
- **`w_sword_shield_`** antlerward 1244/1799, chainmaster 1480/1798, cryptblade 812/1798, gatewatch 740/1799, shutterward 876/899
- **`w_totem_`** bust 702/900, drum 644/900, fish 596/897, furnace 652/899, jackal 882/900, stag 628/899, winterdoll 1174/900

43 Nebenhände, die klein am Gürtel, am Kopf oder schwebend getragen werden, haben jetzt 600 statt 900 Dreiecke in der Spielansicht und 300 statt 400 in der Ferne; in den Bögen ist kein Unterschied zu sehen. Waffen und Schilde bleiben bei rund 900 je Hand. Darüber: `u_ferryman` 968, `o_shield_antler` 917, `u_kings_promise` 908.

## 5. Griff

`tests/figures.griff` hat drei Fälle gefunden, die in den Bildern nicht auffielen:

- `w_greatsword_captainsaber`, `u_snow_shovel`: Der Bauplan dringt bei schweren Schlägen 11 bis 16 cm in den Rumpf. Beide behalten deshalb ihr gut erkennbares Modell.
- `w_hammer_grainflail`: Mein dickerer Schwengel ließ die Waffe im Lauf 47° pendeln. Maserung und Nägel liegen jetzt flach an, wieder 24° wie zuvor.

Kufenschwert, Tidenwender, Karawanensäbel, Wirbelstab, Sonnensegel und die neue Nachtwächterlaterne von vier Seiten. Die ersten fünf stehen nach dem Vergleich beim Bauplan, geprüft ist also dessen Griff: Hand am Griff, Schild am Unterarm, nichts schwebt oder steckt im Körper. Die Griffe der verworfenen Modelle sind nicht einzeln untersucht. ![Griff](items-rest-griff.jpg)

## Geprüft

- `tsc`, `tests/modelle`, `tests/figures.griff` (Helden, Stücke, Leute), `tests/figures.sitz`, `tests/laden`, `tests/meta.arsenal`, dazu `items`, `ui.wares`, `ui.umrisse`, `render.fx`, `figures.worn`: ohne Fehler, mit frisch erzeugter Tabelle und Umrissen.
- `tests/modelle.laden.test.ts` nahm `w_greatsword_judge` als Beispiel für ein Stück mit Modell. Das hat keines mehr, dort steht jetzt `w_greatsword_briar`; die Prüfung ist dieselbe.
- Nebenhände am Gürtel des Wächters (Hörner) verdeckt in den Bögen der Schild; beurteilt ist dort das Zeichen.
- Nicht geprüft: das laufende Spiel nach dieser Änderung.
