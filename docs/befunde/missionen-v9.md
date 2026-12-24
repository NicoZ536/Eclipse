# Missionen: Messung und Zusammenführung (V9)

## Werkzeuge
- `npx vitest run tests/missions.shape.test.ts`: Regeln 1 bis 6 für jeden Auftrag mit eigenem Abschnitt `q_<auftrag>`, Mängel im Klartext.
- `node e2e/missionen.mjs bogen.png --region woods --eigen`: alle Karten im selben Maßstab, Mängel rot umrandet.
- `SEEDS=1,2 OWN=1 REGION=woods npx vite-node tests/missions.play.ts`: Spielzeit, Laufweg, Leerlauf und Tragweg je Auftrag.

## Ausgangsstand vor dem Umbau (Fassung 44)
Zwei Läufe je Auftrag auf dem ersten alten Schauplatz, Bot mit der Übung eines durchschnittlichen Spielers, zwei Level über dem Auftrag und ohne Ausrüstung aus einem Spielstand. „Mensch“ ist umgerechnet (`tests/human.ts`), nicht mit Menschen gemessen; Zeiten nur aus gewonnenen Läufen. „Leer“ ist die längste Strecke ohne Gegner, Fund oder Fortschritt, Ausweichen und Umwege des Bots zählen mit.

| Auftrag | Ort | Art | Mensch (min) | Ziel | Bot (min) | Weg (m) | Leer (m) | Last (m) | Stürze | Siege | Auffällig |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ash_couriers (alt) | ashlands | free | 13.3 | 8–12 | 8.6 | 1752 | 118 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_sled (alt) | ashlands | salvage | 16.3 | 8–12 | 11.3 | 1823 | 129 | 172 | 0.5 | 1/2 | zu lang, Leerlauf, Tragweg, 1× verloren |
| ash_smith (alt) | ashlands | hunt | 8.6 | 8–12 | 4.0 | 726 | 118 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| ash_links (alt) | ashlands | seals | 9.4 | 8–12 | 5.7 | 522 | 96 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| ash_fires (alt) | ashlands | traces | 12.0 | 8–12 | 7.9 | 1017 | 106 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| ash_karhaz (alt) | ashlands | boss | 20.5 | 8–12 | 15.2 | 1741 | 105 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_wells (alt) | ashlands | traces | – | 6–9 | 0.0 | 838 | 115 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| ash_glass (alt) | ashlands | traces | 8.9 | 6–9 | 5.0 | 645 | 74 | – | 0.0 | 2/2 | Leerlauf |
| ash_signal (alt) | ashlands | hold | 12.3 | 6–9 | 8.1 | 1465 | 125 | – | 1.0 | 2/2 | zu lang, Leerlauf |
| ash_pay (alt) | ashlands | salvage | – | 6–9 | 0.0 | 1648 | 107 | 123 | 1.0 | 0/2 | Leerlauf, Tragweg, 2× verloren |
| ash_glaziers (alt) | ashlands | free | – | 6–9 | 0.0 | 539 | 89 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| ash_siblings (alt) | ashlands | free | 11.1 | 6–9 | 5.8 | 717 | 59 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_blessing (alt) | ashlands | escort | 13.0 | 6–9 | 8.6 | 1679 | 123 | – | 0.0 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_dark (alt) | ashlands | dark | – | 6–9 | 0.0 | 1181 | 78 | – | 1.5 | 0/2 | Leerlauf, 2× verloren |
| ash_arsenal (alt) | ashlands | seals | – | 6–9 | 0.0 | 676 | 78 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| ash_vents (alt) | ashlands | seals | 12.3 | 6–9 | 7.8 | 836 | 82 | – | 1.0 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_urns (alt) | ashlands | seals | 10.1 | 6–9 | 5.5 | 1246 | 151 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_tusk (alt) | ashlands | hunt | 11.5 | 6–9 | 7.6 | 1348 | 141 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_caller (alt) | ashlands | hunt | 7.3 | 6–9 | 2.5 | 353 | 54 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| ash_giant (alt) | ashlands | hunt | 8.7 | 6–9 | 4.7 | 607 | 70 | – | 0.0 | 2/2 | Leerlauf |
| ash_hammer (alt) | ashlands | traces | 14.1 | 6–9 | 9.8 | 1601 | 68 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_beast (alt) | ashlands | hunt | – | 6–9 | 0.0 | 1034 | 118 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| cit_coal (alt) | ashlands | traces | 10.0 | 6–9 | 6.2 | 987 | 74 | – | 2.0 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_gate (alt) | citadel | hold | 12.4 | 8–12 | 8.3 | 1650 | 90 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| cit_diary (alt) | citadel | escort | 11.7 | 8–12 | 7.8 | 868 | 86 | – | 0.5 | 2/2 | Leerlauf |
| cit_master (alt) | citadel | hunt | 7.9 | 8–12 | 3.4 | 575 | 101 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| cit_tower (alt) | citadel | free | 12.2 | 8–12 | 7.9 | 1901 | 121 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_anchors (alt) | citadel | seals | – | 8–12 | 0.0 | 1217 | 107 | – | 1.5 | 0/2 | Leerlauf, 2× verloren |
| cit_heart (alt) | citadel | boss | 8.1 | 8–12 | 5.4 | 595 | 143 | – | 2.0 | 1/2 | Leerlauf, 1× verloren |
| cit_seeds (alt) | citadel | salvage | 16.1 | 6–9 | 12.2 | 2080 | 134 | 191 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| cit_iron (alt) | citadel | traces | 19.5 | 6–9 | 14.0 | 2065 | 79 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_clocks (alt) | citadel | traces | – | 6–9 | 0.0 | 1264 | 79 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| cit_heralds (alt) | citadel | free | 8.8 | 6–9 | 5.1 | 601 | 67 | – | 0.0 | 2/2 | Leerlauf |
| cit_band (alt) | citadel | free | 12.4 | 6–9 | 8.1 | 1495 | 93 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_beacon (alt) | citadel | hold | 20.8 | 6–9 | 15.0 | 2714 | 90 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| cit_dark (alt) | citadel | dark | – | 6–9 | 0.0 | 1110 | 72 | – | 1.5 | 0/2 | Leerlauf, 2× verloren |
| cit_crystals (alt) | citadel | seals | 12.6 | 6–9 | 8.7 | 772 | 86 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| cit_poison (alt) | citadel | seals | 12.3 | 6–9 | 8.4 | 1445 | 80 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_altars (alt) | citadel | seals | 14.1 | 6–9 | 10.2 | 2351 | 63 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| cit_knight (alt) | citadel | hunt | 7.0 | 6–9 | 3.6 | 678 | 102 | – | 0.0 | 2/2 | Leerlauf |
| cit_preacher (alt) | citadel | hunt | 7.4 | 6–9 | 4.1 | 443 | 125 | – | 0.0 | 2/2 | Leerlauf |
| cit_prowler (alt) | citadel | hunt | 9.9 | 6–9 | 6.3 | 1179 | 110 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_lanterns (alt) | citadel | traces | – | 6–9 | 0.0 | 1008 | 86 | – | 2.0 | 0/2 | Leerlauf, 2× verloren |
| sanctum_sluices (alt) | sanctum | traces | 12.3 | 8–12 | 7.0 | 1327 | 111 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_brother (alt) | sanctum | escort | 10.7 | 8–12 | 6.9 | 711 | 89 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_priest (alt) | sanctum | hunt | 8.1 | 8–12 | 4.7 | 874 | 105 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_notebooks (alt) | sanctum | salvage | 22.3 | 8–12 | 17.7 | 2882 | 115 | 166 | 0.5 | 1/2 | zu lang, Leerlauf, Tragweg, 1× verloren |
| sanctum_bells (alt) | sanctum | seals | 8.9 | 8–12 | 5.3 | 1004 | 70 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| sanctum_oracle (alt) | sanctum | boss | 8.8 | 8–12 | 6.0 | 494 | 92 | – | 0.5 | 2/2 | Leerlauf |
| sanctum_pearls (alt) | sanctum | traces | 14.1 | 6–9 | 10.3 | 1817 | 82 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_water (alt) | sanctum | traces | – | 6–9 | 0.0 | 2210 | 84 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| sanctum_fishers (alt) | sanctum | free | 11.9 | 6–9 | 6.4 | 1447 | 107 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_pilgrims (alt) | sanctum | free | 8.9 | 6–9 | 4.9 | 544 | 75 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_painters (alt) | sanctum | free | 13.3 | 6–9 | 8.1 | 1447 | 82 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_altars (alt) | sanctum | seals | 19.4 | 6–9 | 14.3 | 3567 | 88 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| sanctum_crystals (alt) | sanctum | seals | 12.3 | 6–9 | 7.3 | 1502 | 106 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_ferryman (alt) | sanctum | hunt | 7.5 | 6–9 | 4.2 | 433 | 69 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_liar (alt) | sanctum | hunt | 18.3 | 6–9 | 13.8 | 2509 | 65 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_shell (alt) | sanctum | hunt | 10.5 | 6–9 | 7.0 | 1279 | 124 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| sanctum_visit (alt) | sanctum | escort | 10.1 | 6–9 | 6.3 | 1217 | 74 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_boat (alt) | sanctum | hold | 10.4 | 6–9 | 6.5 | 576 | 106 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_copper (alt) | sanctum | salvage | 15.6 | 6–9 | 11.6 | 1979 | 106 | 130 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| sanctum_blackwater (alt) | sanctum | dark | – | 6–9 | 0.0 | 3911 | 89 | – | 0.5 | 0/2 | Leerlauf, 2× verloren |
| sanctum_talla (alt) | sanctum | traces | 11.1 | 6–9 | 7.1 | 646 | 86 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_corals (alt) | sanctum | traces | 12.1 | 6–9 | 7.9 | 1097 | 51 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_netman (alt) | sanctum | hunt | 10.8 | 6–9 | 7.1 | 1761 | 79 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_divers (alt) | sanctum | free | 10.9 | 6–9 | 6.8 | 735 | 91 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_camp (alt) | valtheris | traces | 11.0 | 8–12 | 7.2 | 1394 | 114 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_chronicle (alt) | valtheris | salvage | 12.8 | 8–12 | 9.1 | 2095 | 141 | 186 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| valtheris_wall (alt) | valtheris | hunt | 6.6 | 8–12 | 2.6 | 555 | 87 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| valtheris_market (alt) | valtheris | hold | 11.4 | 8–12 | 6.5 | 724 | 110 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_seals (alt) | valtheris | seals | 14.9 | 8–12 | 10.3 | 2249 | 92 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_guardian (alt) | valtheris | boss | 9.8 | 8–12 | 6.5 | 1082 | 70 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_ore (alt) | valtheris | traces | 8.6 | 6–9 | 4.8 | 789 | 53 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| valtheris_names (alt) | valtheris | traces | 8.3 | 6–9 | 4.8 | 740 | 106 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_brothers (alt) | valtheris | free | 12.0 | 6–9 | 7.1 | 1442 | 117 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_masons (alt) | valtheris | free | 12.9 | 6–9 | 8.4 | 2163 | 64 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_rifts (alt) | valtheris | dark | 10.7 | 6–9 | 5.2 | 910 | 96 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| valtheris_banners (alt) | valtheris | seals | 10.3 | 6–9 | 6.0 | 902 | 96 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_jailer (alt) | valtheris | hunt | 8.3 | 6–9 | 4.3 | 926 | 83 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_glutton (alt) | valtheris | hunt | 10.3 | 6–9 | 5.8 | 1551 | 134 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_knights (alt) | valtheris | seals | 9.6 | 6–9 | 5.9 | 1480 | 107 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_traders (alt) | valtheris | free | 8.7 | 6–9 | 4.3 | 629 | 68 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_giant (alt) | valtheris | hunt | 9.3 | 6–9 | 4.7 | 975 | 174 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_tools (alt) | valtheris | escort | 11.2 | 6–9 | 7.4 | 1905 | 90 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_beacon (alt) | valtheris | hold | 11.3 | 6–9 | 6.9 | 1312 | 97 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_shields (alt) | valtheris | salvage | 11.4 | 6–9 | 7.1 | 924 | 138 | 161 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| valtheris_corvin (alt) | valtheris | traces | – | 6–9 | 0.0 | 1787 | 97 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| sanctum_gravedigger (alt) | valtheris | hunt | 8.1 | 6–9 | 4.2 | 825 | 84 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_books (alt) | valtheris | traces | 14.4 | 6–9 | 10.1 | 2582 | 116 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_market (alt) | valtheris | seals | 14.9 | 6–9 | 10.0 | 1840 | 74 | – | 0.5 | 1/2 | zu lang, Leerlauf, 1× verloren |
| ash_friends (alt) | valtheris | free | 11.6 | 6–9 | 7.0 | 1545 | 82 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| ash_runes (alt) | valtheris | seals | 12.1 | 6–9 | 7.9 | 1218 | 82 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_crest (alt) | valtheris | traces | – | 6–9 | 0.0 | 3413 | 108 | – | 1.0 | 0/2 | Leerlauf, 2× verloren |
| woods_fog (alt) | woods | traces | 6.8 | 8–12 | 3.0 | 660 | 115 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| woods_cutters (alt) | woods | free | 8.1 | 8–12 | 3.8 | 699 | 136 | – | 0.0 | 2/2 | Leerlauf |
| woods_hunter (alt) | woods | hunt | 8.5 | 8–12 | 4.0 | 784 | 64 | – | 0.0 | 2/2 | Leerlauf |
| woods_thorns (alt) | woods | seals | 9.9 | 8–12 | 5.9 | 1567 | 89 | – | 0.0 | 2/2 | Leerlauf |
| woods_stag (alt) | woods | boss | 9.4 | 8–12 | 5.2 | 931 | 74 | – | 0.0 | 2/2 | Leerlauf |
| woods_letters (alt) | woods | traces | 6.1 | 6–9 | 2.5 | 402 | 52 | – | 0.0 | 2/2 | Leerlauf |
| woods_herbs (alt) | woods | escort | 9.6 | 6–9 | 5.4 | 1155 | 90 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| woods_wagon (alt) | woods | free | 8.2 | 6–9 | 3.8 | 954 | 60 | – | 0.0 | 2/2 | Leerlauf |
| woods_flour (alt) | woods | salvage | 11.3 | 6–9 | 7.1 | 1509 | 156 | 243 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| woods_scouts (alt) | woods | free | 7.5 | 6–9 | 3.5 | 607 | 59 | – | 0.0 | 2/2 | Leerlauf |
| woods_graves (alt) | woods | hold | 8.6 | 6–9 | 4.6 | 961 | 94 | – | 0.0 | 2/2 | Leerlauf |
| woods_roots (alt) | woods | seals | 8.9 | 6–9 | 5.2 | 1423 | 170 | – | 0.0 | 2/2 | Leerlauf |
| woods_greymaw (alt) | woods | hunt | 5.6 | 6–9 | 2.2 | 502 | 84 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| woods_piper (alt) | woods | hunt | 6.9 | 6–9 | 3.3 | 524 | 92 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_carpenters (alt) | woods | free | 9.9 | 6–9 | 5.5 | 1234 | 83 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_honey (alt) | woods | traces | 10.3 | 6–9 | 6.4 | 1652 | 190 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_ambush (alt) | woods | seals | 8.4 | 6–9 | 4.5 | 1032 | 52 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_post (alt) | woods | traces | 8.6 | 6–9 | 4.3 | 680 | 96 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_poacher (alt) | woods | hunt | 7.7 | 6–9 | 4.2 | 846 | 83 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_resin (alt) | woods | traces | 10.6 | 6–9 | 6.3 | 1570 | 173 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_mushrooms (alt) | woods | free | 9.1 | 6–9 | 4.9 | 809 | 96 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_colliers (alt) | woods | free | 12.1 | 6–9 | 7.2 | 1469 | 141 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_forest (alt) | woods | seals | 11.5 | 6–9 | 7.1 | 1500 | 96 | – | 0.0 | 2/2 | zu lang, Leerlauf |
