# Missionen: Messung und Zusammenführung (V9)

Alle 117 Aufträge haben ihren eigenen Abschnitt und erfüllen die Regeln 1 bis 6 aus `docs/MISSIONEN.md`; `tests/missions.shape.test.ts` verlangt das für jeden. Bogen aller Karten: `missionen-v9-bogen.jpg` (alle im selben Maßstab, keine rot umrandet).

## Werkzeuge
- `npx vitest run tests/missions.shape.test.ts`: Regeln 1 bis 6, Mängel im Klartext.
- `npx vitest run tests/missions.saves.test.ts`: Stände und halb gespielte Läufe aus Fassung 44.
- `node e2e/missionen.mjs bogen.png --region woods`: alle Karten im selben Maßstab, Mängel rot umrandet.
- `CLS=shade SEED=1 SAVE=stand-shade npx vite-node tests/quests.career.ts`: ganze Laufbahn. `KIT=stand SEEDS=1,2 npx vite-node tests/missions.play.ts`: jeder Auftrag einzeln mit dieser Ausrüstung.

## Vorher und nachher
| | vorher (Fassung 44) | nachher |
|---|---|---|
| Karten | drei Grundrisse je Gebiet, geteilt | 117 eigene |
| Längster Tragweg einer Last | 243 m | 41 m gelaufen, 5 bis 16 m Luftlinie zum Wagen |
| Längste Strecke ohne Ereignis, Median je Lauf | 81 m | 47 m |
| Gelaufener Weg im Mittel, samt Kampf | 1.268 m | 1.066 m |
| Gewonnene Einzelläufe | 184 von 234 | 231 von 234 |
| Aufträge ohne Sieg in zwei Läufen | 14 | 0 |
| Menschenzeit frei / Geschichte / Boss | 10,8 / 10,9 / 10,6 min | 8,7 / 9,5 / 11,3 min |

**Einschränkung des Vergleichs:** Vorher spielte der Bot mit Grundausrüstung, nachher mit der Ausrüstung aus gemessenen Laufbahnen; die Zahl der Siege ist darum nicht direkt vergleichbar. Die Strecke ohne Ereignis zählt nachher auch Rast, Fundstücke, Schalter und Meldungen der Abläufe als Ereignis, vorher nicht. Im Grundriss sind es überall höchstens 40 m, der Rest sind Umwege des Bots.

## Spielzeit bis zum Durchspielen: 24,4 Stunden
Vier ganze Laufbahnen mit dem Schlusstempo auf den neuen Karten (`tests/quests.career.ts`), Zuflucht und Anfang eingerechnet:

| Klasse | Wälder | Valtheris | Heiligtum | Aschelande | Zitadelle | Gesamt (Std.) | vor dem Umbau | Niederlagen | Level am Ende |
|---|---|---|---|---|---|---|---|---|---|
| Wächter | 2,3 | 6,2 | 6,0 | 6,4 | 6,7 | 27,6 | 27,7 | 0 | 25 |
| Arkanist | 2,1 | 5,0 | 5,1 | 5,6 | 5,9 | 23,8 | 24,1 | 2 | 25 |
| Schattenläufer | 2,2 | 5,1 | 5,0 | 5,2 | 5,3 | 22,8 | 23,7 | 0 | 25 |
| Seelenrufer | 2,2 | 5,2 | 5,2 | 5,5 | 5,5 | 23,6 | 24,8 | 0 | 25 |
| **Mittel** | 2,2 | 5,4 | 5,3 | 5,7 | 5,9 | **24,4** | 25,1 | | |

Kein Lauf blieb hängen. Im Mittel dauert ein freier Auftrag 8,7 Minuten (Ziel 6 bis 9), ein Schritt der Geschichte 8,5 (Ziel 8 bis 12). Der Wächter liegt im Ziel, die drei anderen knapp darunter (0,2 bis 1,2 Stunden). Je Klasse ist es eine Laufbahn, und kein Mensch ist gemessen: Bot-Minuten sind mit denselben Annahmen wie vor dem Umbau in Menschenzeit umgerechnet.

**Stellwerte** (`src/data/pace.ts`): `foeHp` 1,5 → 2,2, `foes` 1,2 → 1,25, dazu `ease` 0,65 für das Heiligtum. Der kürzere Weg wird also vor allem durch zähere Gegner ausgeglichen. Mehr Gegner (`foes` 1,7) war verworfen: Im Heiligtum riefen sich Hexen und Priester gegenseitig Verstärkung, der Wächter kam nicht mehr durch. `foeHp` 2,4 war ebenfalls verworfen: Es bringt nur 0,2 Stunden, aber ein schwach ausgerüsteter Held gewann in der Aschelande nur noch 3 von 8 Läufen (mit 2,2 sind es 7 von 8).

## Je Auftrag nach dem Umbau
Zwei Läufe je Auftrag, vier Klassen im Wechsel. „Mensch“ ist umgerechnet (`tests/human.ts`), nicht mit Menschen gemessen; Zeiten nur aus gewonnenen Läufen. „Leer“ und „Last“ sind der größere der beiden Werte. Die Einzelläufe entstanden vor dem letzten Feinschliff am Tempo (danach wurde nur das Heiligtum etwas leichter). „Laufbahn“ ist das Mittel aus den vier ganzen Laufbahnen mit dem Schlusstempo, in Klammern Siege von Läufen; ein Strich heißt, dass dort niemand den Auftrag gewählt hat. Die Spalte „Auffällig“ gehört zu den Einzelläufen.

| Auftrag | Ort | Art | Mensch (min) | Laufbahn (min) | Ziel | Bot (min) | Weg (m) | Leer (m) | Last (m) | Stürze | Siege | Auffällig |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ash_couriers | ashlands | free | 9.6 | 8.8 (4/4) | 8–12 | 5.6 | 1291 | 39 | – | 0.0 | 2/2 |  |
| ash_sled | ashlands | salvage | 10.1 | 9.4 (4/4) | 8–12 | 6.2 | 1565 | 38 | 14 | 0.0 | 2/2 |  |
| ash_smith | ashlands | hunt | 6.8 | 7.6 (4/4) | 8–12 | 3.4 | 591 | 56 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| ash_links | ashlands | seals | 8.3 | 10.1 (4/4) | 8–12 | 4.7 | 911 | 65 | – | 0.5 | 1/2 | Leerlauf, 1× verloren |
| ash_fires | ashlands | traces | 10.7 | 9.1 (4/4) | 8–12 | 7.0 | 1700 | 88 | – | 0.0 | 2/2 | Leerlauf |
| ash_karhaz | ashlands | boss | 7.2 | 7.8 (4/4) | 8–12 | 4.7 | 979 | 86 | – | 0.5 | 1/2 | zu kurz, Leerlauf, 1× verloren |
| ash_wells | ashlands | traces | 9.0 | 10.9 (4/4) | 6–9 | 5.5 | 958 | 41 | – | 0.0 | 2/2 |  |
| ash_glass | ashlands | traces | 9.8 | 10.5 (3/3) | 6–9 | 5.9 | 1143 | 47 | – | 0.0 | 2/2 | zu lang |
| ash_signal | ashlands | hold | 13.2 | 9.4 (8/8) | 6–9 | 9.1 | 2056 | 56 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_pay | ashlands | salvage | 11.0 | 11.2 (4/4) | 6–9 | 6.6 | 1752 | 32 | 8 | 0.0 | 2/2 | zu lang |
| ash_glaziers | ashlands | free | 7.7 | 8.8 (4/4) | 6–9 | 3.9 | 812 | 62 | – | 0.0 | 2/2 | Leerlauf |
| ash_siblings | ashlands | free | 7.7 | 9.1 (4/4) | 6–9 | 4.1 | 652 | 53 | – | 0.0 | 2/2 | Leerlauf |
| ash_blessing | ashlands | escort | 10.1 | 8.4 (4/4) | 6–9 | 6.3 | 1474 | 61 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_dark | ashlands | dark | 11.6 | 10.4 (5/5) | 6–9 | 7.3 | 1842 | 78 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_arsenal | ashlands | seals | 6.8 | 9.4 (1/1) | 6–9 | 3.4 | 697 | 81 | – | 0.0 | 2/2 | Leerlauf |
| ash_vents | ashlands | seals | 7.3 | 9.1 (4/4) | 6–9 | 4.1 | 704 | 36 | – | 0.0 | 2/2 |  |
| ash_urns | ashlands | seals | 11.9 | 9.9 (3/4) | 6–9 | 8.1 | 1875 | 66 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_tusk | ashlands | hunt | 6.5 | 6.8 (4/4) | 6–9 | 3.3 | 914 | 51 | – | 0.0 | 2/2 | Leerlauf |
| ash_caller | ashlands | hunt | 6.0 | 7.2 (4/4) | 6–9 | 2.7 | 610 | 49 | – | 0.0 | 2/2 | zu kurz |
| ash_giant | ashlands | hunt | 7.0 | 7.7 (4/4) | 6–9 | 3.5 | 718 | 55 | – | 0.0 | 2/2 | Leerlauf |
| ash_hammer | ashlands | traces | 9.8 | 9.8 (4/4) | 6–9 | 6.3 | 1720 | 45 | – | 0.0 | 2/2 | zu lang |
| cit_beast | ashlands | hunt | 7.0 | 7.6 (4/4) | 6–9 | 3.7 | 938 | 18 | – | 0.0 | 2/2 |  |
| cit_coal | ashlands | traces | 9.0 | 9.1 (4/4) | 6–9 | 5.4 | 1073 | 42 | – | 0.0 | 2/2 |  |
| cit_gate | citadel | hold | 12.8 | 13.7 (4/4) | 8–12 | 8.4 | 1350 | 69 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_diary | citadel | escort | 8.3 | 7.9 (4/4) | 8–12 | 4.8 | 761 | 57 | – | 0.0 | 2/2 | Leerlauf |
| cit_master | citadel | hunt | 6.8 | 7.6 (4/4) | 8–12 | 3.3 | 738 | 42 | – | 0.0 | 2/2 | zu kurz |
| cit_tower | citadel | free | 12.2 | 11.2 (4/4) | 8–12 | 7.6 | 1832 | 115 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_anchors | citadel | seals | 10.3 | 9.2 (4/4) | 8–12 | 6.9 | 926 | 38 | – | 0.5 | 1/2 | 1× verloren |
| cit_heart | citadel | boss | 12.0 | 9.3 (4/4) | 8–12 | 8.8 | 970 | 36 | – | 0.0 | 2/2 |  |
| cit_seeds | citadel | salvage | 11.5 | 12.1 (8/8) | 6–9 | 7.2 | 1578 | 38 | 24 | 0.0 | 2/2 | zu lang |
| cit_iron | citadel | traces | 9.8 | 10.4 (4/4) | 6–9 | 6.6 | 1600 | 54 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| cit_clocks | citadel | traces | 10.9 | 10.7 (4/4) | 6–9 | 7.3 | 1051 | 41 | – | 0.0 | 2/2 | zu lang |
| cit_heralds | citadel | free | 8.4 | 8.4 (7/7) | 6–9 | 4.6 | 602 | 49 | – | 0.0 | 2/2 |  |
| cit_band | citadel | free | 7.5 | 6.9 (3/3) | 6–9 | 3.6 | 882 | 61 | – | 0.0 | 2/2 | Leerlauf |
| cit_beacon | citadel | hold | 12.6 | 11.6 (5/5) | 6–9 | 8.4 | 2066 | 46 | – | 0.0 | 2/2 | zu lang |
| cit_dark | citadel | dark | 13.7 | 13.7 (3/4) | 6–9 | 8.6 | 1273 | 74 | – | 0.5 | 2/2 | zu lang, Leerlauf |
| cit_crystals | citadel | seals | 8.5 | 7.9 (4/4) | 6–9 | 5.1 | 659 | 38 | – | 0.0 | 2/2 |  |
| cit_poison | citadel | seals | 10.8 | 8.1 (4/4) | 6–9 | 7.1 | 1671 | 32 | – | 0.0 | 2/2 | zu lang |
| cit_altars | citadel | seals | 8.6 | 9.9 (4/4) | 6–9 | 5.3 | 1211 | 41 | – | 0.0 | 2/2 |  |
| cit_knight | citadel | hunt | 6.3 | 6.6 (4/4) | 6–9 | 3.2 | 549 | 43 | – | 0.0 | 2/2 |  |
| cit_preacher | citadel | hunt | 7.7 | 6.8 (1/1) | 6–9 | 4.3 | 626 | 53 | – | 0.0 | 2/2 | Leerlauf |
| cit_prowler | citadel | hunt | 8.3 | 8.1 (4/4) | 6–9 | 3.8 | 891 | 63 | – | 0.0 | 2/2 | Leerlauf |
| cit_lanterns | citadel | traces | 8.8 | 9.6 (4/4) | 6–9 | 5.5 | 801 | 40 | – | 0.0 | 2/2 |  |
| sanctum_sluices | sanctum | traces | 9.8 | 9.3 (4/4) | 8–12 | 6.1 | 1127 | 65 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_brother | sanctum | escort | 9.5 | 8.8 (4/4) | 8–12 | 5.9 | 969 | 57 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_priest | sanctum | hunt | 8.1 | 5.8 (4/4) | 8–12 | 4.5 | 954 | 52 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_notebooks | sanctum | salvage | 15.2 | 8.9 (4/4) | 8–12 | 10.8 | 2588 | 59 | 31 | 0.0 | 2/2 | zu lang, Leerlauf, Tragweg |
| sanctum_bells | sanctum | seals | 10.9 | 7.2 (4/4) | 8–12 | 7.3 | 1180 | 58 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_oracle | sanctum | boss | 13.6 | 9.1 (4/4) | 8–12 | 9.9 | 1224 | 54 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_pearls | sanctum | traces | 10.0 | 7.7 (4/4) | 6–9 | 6.3 | 1347 | 71 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_water | sanctum | traces | 12.6 | 9.3 (4/4) | 6–9 | 8.8 | 2099 | 113 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_fishers | sanctum | free | 7.5 | 7.0 (4/4) | 6–9 | 4.0 | 622 | 41 | – | 0.0 | 2/2 |  |
| sanctum_pilgrims | sanctum | free | 9.8 | 7.6 (4/4) | 6–9 | 5.6 | 796 | 40 | – | 0.0 | 2/2 | zu lang |
| sanctum_painters | sanctum | free | 9.7 | – | 6–9 | 5.8 | 1299 | 66 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_altars | sanctum | seals | 8.8 | 6.5 (4/4) | 6–9 | 5.3 | 1233 | 87 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_crystals | sanctum | seals | 8.3 | 8.2 (4/4) | 6–9 | 4.7 | 770 | 77 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_ferryman | sanctum | hunt | 6.2 | 5.8 (4/4) | 6–9 | 3.0 | 488 | 62 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_liar | sanctum | hunt | 10.4 | 7.2 (4/4) | 6–9 | 6.3 | 1357 | 63 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_shell | sanctum | hunt | 6.5 | 6.5 (4/4) | 6–9 | 3.4 | 586 | 53 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_visit | sanctum | escort | 6.6 | 6.0 (4/4) | 6–9 | 3.5 | 696 | 55 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_boat | sanctum | hold | 10.8 | 10.3 (8/8) | 6–9 | 7.0 | 863 | 72 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_copper | sanctum | salvage | 10.1 | 8.7 (4/4) | 6–9 | 6.2 | 1334 | 31 | 41 | 0.0 | 2/2 | zu lang, Tragweg |
| sanctum_blackwater | sanctum | dark | 9.5 | 8.3 (4/4) | 6–9 | 5.3 | 1189 | 55 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_talla | sanctum | traces | 9.6 | 8.9 (4/4) | 6–9 | 6.0 | 832 | 68 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_corals | sanctum | traces | 12.1 | 7.6 (4/4) | 6–9 | 8.4 | 1816 | 35 | – | 0.0 | 2/2 | zu lang |
| ash_netman | sanctum | hunt | 7.9 | 6.8 (4/4) | 6–9 | 4.3 | 1048 | 73 | – | 0.0 | 2/2 | Leerlauf |
| cit_divers | sanctum | free | 9.7 | 9.0 (4/4) | 6–9 | 5.6 | 851 | 77 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_camp | valtheris | traces | 8.9 | 6.9 (4/4) | 8–12 | 5.5 | 1292 | 50 | – | 0.0 | 2/2 |  |
| valtheris_chronicle | valtheris | salvage | 11.0 | 9.3 (4/4) | 8–12 | 7.0 | 1691 | 34 | 26 | 0.0 | 2/2 | Tragweg |
| valtheris_wall | valtheris | hunt | 6.8 | 6.7 (4/4) | 8–12 | 3.3 | 652 | 52 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| valtheris_market | valtheris | hold | 11.7 | 10.2 (4/4) | 8–12 | 7.8 | 1407 | 79 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_seals | valtheris | seals | 8.8 | 6.8 (4/4) | 8–12 | 5.5 | 1240 | 39 | – | 0.0 | 2/2 |  |
| valtheris_guardian | valtheris | boss | 12.4 | 7.5 (4/4) | 8–12 | 9.2 | 1688 | 49 | – | 0.0 | 2/2 | zu lang |
| valtheris_ore | valtheris | traces | 9.5 | 10.0 (4/4) | 6–9 | 6.0 | 1050 | 52 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_names | valtheris | traces | 6.6 | 7.9 (4/4) | 6–9 | 3.5 | 652 | 75 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_brothers | valtheris | free | 9.0 | 8.0 (4/4) | 6–9 | 5.1 | 1191 | 92 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_masons | valtheris | free | 9.8 | 9.2 (8/8) | 6–9 | 5.3 | 1285 | 73 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_rifts | valtheris | dark | 9.8 | 13.2 (4/4) | 6–9 | 5.5 | 951 | 65 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| valtheris_banners | valtheris | seals | 8.4 | 9.2 (4/4) | 6–9 | 5.1 | 875 | 45 | – | 0.0 | 2/2 |  |
| valtheris_jailer | valtheris | hunt | 7.3 | – | 6–9 | 4.0 | 1011 | 63 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_glutton | valtheris | hunt | 7.5 | 8.5 (4/4) | 6–9 | 4.3 | 986 | 45 | – | 0.0 | 2/2 |  |
| valtheris_knights | valtheris | seals | 6.8 | 8.7 (4/4) | 6–9 | 3.8 | 733 | 46 | – | 0.0 | 2/2 |  |
| valtheris_traders | valtheris | free | 8.3 | 8.5 (4/4) | 6–9 | 4.3 | 806 | 54 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_giant | valtheris | hunt | 6.5 | 6.1 (4/4) | 6–9 | 3.3 | 758 | 39 | – | 0.0 | 2/2 |  |
| valtheris_tools | valtheris | escort | 6.9 | 6.7 (4/4) | 6–9 | 4.0 | 882 | 54 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_beacon | valtheris | hold | 7.8 | 9.7 (4/4) | 6–9 | 4.1 | 707 | 64 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_shields | valtheris | salvage | 9.4 | 9.3 (4/4) | 6–9 | 5.7 | 1005 | 41 | 10 | 0.0 | 2/2 | zu lang |
| valtheris_corvin | valtheris | traces | 9.3 | 8.9 (4/4) | 6–9 | 5.8 | 1445 | 36 | – | 0.0 | 2/2 | zu lang |
| sanctum_gravedigger | valtheris | hunt | 10.1 | 10.3 (4/4) | 6–9 | 6.3 | 1470 | 70 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_books | valtheris | traces | 10.2 | 11.9 (4/4) | 6–9 | 6.8 | 1703 | 98 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| sanctum_market | valtheris | seals | 8.8 | 10.3 (4/4) | 6–9 | 5.3 | 905 | 45 | – | 0.0 | 2/2 |  |
| ash_friends | valtheris | free | 9.6 | 11.0 (4/4) | 6–9 | 5.6 | 1243 | 75 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| ash_runes | valtheris | seals | 8.4 | 10.4 (4/4) | 6–9 | 5.1 | 920 | 63 | – | 0.0 | 2/2 | Leerlauf |
| cit_crest | valtheris | traces | 9.1 | 9.8 (4/4) | 6–9 | 5.9 | 1537 | 55 | – | 0.0 | 2/2 | zu lang, Leerlauf |
| woods_fog | woods | traces | 7.2 | 7.6 (4/4) | 8–12 | 3.6 | 778 | 64 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| woods_cutters | woods | free | 7.7 | 7.6 (4/4) | 8–12 | 3.6 | 599 | 130 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| woods_hunter | woods | hunt | 7.3 | 6.5 (4/4) | 8–12 | 3.6 | 738 | 70 | – | 0.0 | 2/2 | zu kurz, Leerlauf |
| woods_thorns | woods | seals | 9.2 | 7.5 (4/4) | 8–12 | 5.4 | 1272 | 101 | – | 0.0 | 2/2 | Leerlauf |
| woods_stag | woods | boss | 9.2 | 7.8 (4/4) | 8–12 | 6.0 | 931 | 47 | – | 0.0 | 2/2 |  |
| woods_letters | woods | traces | 6.4 | – | 6–9 | 3.1 | 424 | 48 | – | 0.0 | 2/2 |  |
| woods_herbs | woods | escort | 7.4 | 6.7 (4/4) | 6–9 | 4.1 | 752 | 62 | – | 0.0 | 2/2 | Leerlauf |
| woods_wagon | woods | free | 7.2 | – | 6–9 | 3.7 | 879 | 74 | – | 0.0 | 2/2 | Leerlauf |
| woods_flour | woods | salvage | 7.3 | 7.1 (4/4) | 6–9 | 3.6 | 665 | 37 | 28 | 0.0 | 2/2 | Tragweg |
| woods_scouts | woods | free | 6.7 | 6.8 (4/4) | 6–9 | 3.0 | 419 | 45 | – | 0.0 | 2/2 |  |
| woods_graves | woods | hold | 8.1 | 6.5 (4/4) | 6–9 | 4.2 | 788 | 56 | – | 0.0 | 2/2 | Leerlauf |
| woods_roots | woods | seals | 7.6 | 6.2 (4/4) | 6–9 | 4.1 | 1022 | 72 | – | 0.0 | 2/2 | Leerlauf |
| woods_greymaw | woods | hunt | 5.8 | 5.7 (4/4) | 6–9 | 2.5 | 571 | 38 | – | 0.0 | 2/2 | zu kurz |
| woods_piper | woods | hunt | 7.1 | – | 6–9 | 3.6 | 461 | 48 | – | 0.0 | 2/2 |  |
| valtheris_carpenters | woods | free | 7.3 | 6.6 (4/4) | 6–9 | 3.6 | 814 | 43 | – | 0.0 | 2/2 |  |
| valtheris_honey | woods | traces | 8.4 | 8.6 (4/4) | 6–9 | 5.0 | 1222 | 73 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_ambush | woods | seals | 6.7 | 7.0 (4/4) | 6–9 | 3.5 | 730 | 56 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_post | woods | traces | 8.1 | 8.5 (4/4) | 6–9 | 4.6 | 904 | 51 | – | 0.0 | 2/2 | Leerlauf |
| valtheris_poacher | woods | hunt | 7.0 | 5.9 (4/4) | 6–9 | 3.5 | 740 | 51 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_resin | woods | traces | 8.0 | 8.6 (4/4) | 6–9 | 4.6 | 825 | 57 | – | 0.0 | 2/2 | Leerlauf |
| sanctum_mushrooms | woods | free | 7.3 | 7.9 (4/4) | 6–9 | 3.5 | 604 | 64 | – | 0.0 | 2/2 | Leerlauf |
| ash_colliers | woods | free | 8.7 | 7.6 (4/4) | 6–9 | 5.1 | 1137 | 64 | – | 0.0 | 2/2 | Leerlauf |
| cit_forest | woods | seals | 8.3 | 8.1 (4/4) | 6–9 | 5.0 | 1097 | 46 | – | 0.0 | 2/2 |  |

## Auffälliges und Gründe
- **Aufträge ohne Sieg:** keiner. In den Einzelläufen ging je einer von zweien bei `ash_links`, `ash_karhaz` und `cit_anchors` verloren, in den Laufbahnen je einer bei `ash_urns` und `cit_dark`. Das ist die gewollte Gefahr der späten Gebiete.
- **Länger als das Ziel** (Laufbahn): `cit_dark` 13,7 und `valtheris_rifts` 13,2, weil die Dunkle Stunde drei Risse nacheinander hat und man nach jedem heim darf. `cit_gate` 13,7 (dreimal halten), `cit_seeds` 12,1, `sanctum_books` 11,9, `cit_beacon` 11,6.
- **Kürzer als das Ziel** (Laufbahn): `woods_greymaw` 5,7, `sanctum_ferryman` 5,8 und einige Jagden in Wäldern, Valtheris und Heiligtum bei 6 bis 7. Der Bot findet die Beute sofort, ein Mensch sucht länger. Mehr Leben für die Beute hätte vor allem Neulinge getroffen.
- **Strecke ohne Ereignis über 40 m:** Auf der Karte liegt kein Abschnitt darüber, das prüft `missions.shape.test.ts`. Der Bot läuft trotzdem im Mittel 47 m, höchstens 130 m (`woods_cutters`), weil er kreist, ausweicht und zur Rast zurückgeht.
- **Tragweg über 25 m:** Beim Aufheben ist die Ablage 5 bis 16 m entfernt. Gemessen wurden bis 41 m (`sanctum_copper`), wenn der Bot mit der Last Angriffen ausweicht.

## Spielstände aus Fassung 44
`tests/missions.saves.test.ts` lädt echte Stände aus Fassung 44 (`tests/staende/fassung44.json`). Figur, Vorräte, Kapitel und Beute bleiben gleich, ein halb gespielter Lauf wird abgerechnet, alte Schauplätze bleiben spielbar. Dabei behoben: Der angefangene Erfahrungsbalken verlor beim Laden einen Punkt.

## Im Browser gespielt
Gespielt hat der Laufbot über die echte Oberfläche (Portal, Gespräche, Segen, Ergebnis), Bilder und Texte sind angesehen.
- **iPhone hoch (393×852):** Kapitel 1 ganz, vom ersten Auftrag bis Graumaul und zum Hirsch.
- **iPhone quer (852×393):** Heiligtum, Etappe 4 ganz bis „Elins Hefte“. **PC (1280×720, Maus):** Zitadelle, letzte Etappe bis „Die Anker der Kette“. Beide nach 25 Minuten beendet, der Boss dieser Kapitel ist im Browser also nicht gespielt.
- **Zu zweit und zu viert am echten Spielserver** (`e2e/kapitel-gemeinsam.mjs`): mitten im Lauf dazukommen, verlassen, zu viert mit Verbindungsabbruch; auf `woods_flour`, `woods_cutters`, `valtheris_wall`, `sanctum_visit`, `ash_links` und `cit_gate`: 14 von 14 Fällen bestanden. Dazu `e2e/miteinander.mjs` mit vier Browsern (hoch, quer, zwei PC): keine Befunde.
- Keine Seitenfehler. Verloren gingen nur Läufe mit Startausrüstung auf Level 13 und 23, das ist in diesem Werkzeug so vorgesehen.
- Klein und offen: Die Meldung „Portal auf …“ liegt auf der Reisekarte kurz über der Beschriftung „Verschlossen“.

## Unterwegs behoben
- `nest`: Wer zurückwich, bekam endlos Nachschub. Jetzt zählen alle lebenden Gerufenen.
- Dunkle Stunde: Verfolger kamen, bevor die ersten besiegt waren, darunter Heiler und Brocken.
- Kurbel (`winch`): dreht schneller, solange niemand angreift.
- Rückwege in frühere Gebiete kommen je Kapitel nur einmal.
- `woods_herbs`, `ash_dark` und `cit_heralds` neu gezeichnet, `valtheris_honey` mit eigener Folge: Sie glichen anderen Aufträgen.
- Effekte in Höhepunkten, die es nicht gab.
- Der Prüfbot schlich an Schläfern vorbei, während ihn wache Gegner minutenlang angriffen (`sanctum_shell` bis zu 14 Minuten). Jetzt wehrt er sich nach zehn Sekunden. Die Zeiten oben entstanden davor, einzelne Aufträge mit Schläfern sind also eher etwas kürzer.

## Offen
- **Kein Mensch gemessen.** Alle Zeiten sind umgerechnete Bot-Minuten.
- **Level am Ende der Geschichte 25 statt 28:** Auf den kürzeren Karten stehen weniger Gegner, und Erfahrung gibt es je Gegner. Die Siege leiden nicht darunter, die Kurve blieb auftragsgemäß unverändert.
- **Spielzeit am unteren Rand:** Mittel 24,4 Stunden, Schattenläufer 22,8. Mehr Zähigkeit trifft schwach Ausgerüstete zu hart; der nächste saubere Hebel sind zusätzliche Aufträge mit eigenen Karten.
- **Grenze zwischen Gebieten bei 70 %:** Zwei Umrisse aus verschiedenen Gebieten gelten erst ab 70 % Deckung als gleich, im selben Gebiet ab 60 %. Bei 60 % hätten Paare angeschlagen, die nebeneinander deutlich verschieden aussehen.
- **Wiederholungen:** Beim Durchspielen kommt je Kapitel ab Valtheris ein Auftrag ein zweites Mal vor, in der Zitadelle zwei; zusammen 5 von 115 Läufen. Der Vorrat an freien Aufträgen reicht genau bis kurz vor den Boss.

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
