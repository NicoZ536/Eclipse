# Auftragsarten: Gruppen und Bilder

Stand 24.12.2026. Gemessen mit Bots auf den echten Aufträgen und Schauplätzen der Kapitel, je Auftrag ein Level über seiner Etappe, zwölf Startwerte je Art, Gebiet und Gruppengröße, zusammen 2460 Läufe je Stand. Allein begleitet ein Heiler, Gruppen spielen ohne Begleiter. „Stürze“ gelten je Kopf und Lauf, „EP“ je Kopf und Lauf. Bei 48 bis 60 Läufen je Feld schwankt eine Quote um rund vier Punkte.

Nachmessen:

```
N=12 PART=1/4 npx vite-node tests/quests.groups.ts > messung.csv    # KIND, REGION, SIZE, FROM grenzen ein
node tests/quests.groups.sum.mjs messung.csv [gebiet]
```

## Nachher

| Art | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- |
| Boss | 97 % (58/60), 4,3 min, 0,1 Stürze, 3165 EP | 95 % (57/60), 4,3 min, 0,1 Stürze, 2942 EP | 100 % (60/60), 4,3 min, 0,0 Stürze, 3194 EP | 100 % (60/60), 4,3 min, 0,0 Stürze, 3305 EP | 97 % (58/60), 5,2 min, 0,3 Stürze, 3079 EP |
| Dunkle Stunde | 98 % (47/48), 5,9 min, 0,1 Stürze, 3029 EP | 96 % (46/48), 4,4 min, 0,1 Stürze, 2119 EP | 98 % (47/48), 4,2 min, 0,1 Stürze, 2320 EP | 94 % (45/48), 4,4 min, 0,2 Stürze, 2658 EP | 94 % (45/48), 4,5 min, 0,2 Stürze, 2663 EP |
| Geleit | 96 % (46/48), 5,1 min, 0,1 Stürze, 2532 EP | 100 % (48/48), 4,3 min, 0,0 Stürze, 2040 EP | 98 % (47/48), 4,3 min, 0,1 Stürze, 2447 EP | 100 % (48/48), 4,5 min, 0,1 Stürze, 2707 EP | 92 % (44/48), 4,4 min, 0,1 Stürze, 2548 EP |
| Befreien | 97 % (58/60), 4,4 min, 0,1 Stürze, 1830 EP | 98 % (59/60), 3,7 min, 0,1 Stürze, 1542 EP | 98 % (59/60), 3,6 min, 0,1 Stürze, 1708 EP | 98 % (59/60), 3,6 min, 0,1 Stürze, 1834 EP | 97 % (58/60), 3,5 min, 0,1 Stürze, 1810 EP |
| Feuer halten | 94 % (45/48), 4,7 min, 0,1 Stürze, 2744 EP | 100 % (48/48), 3,6 min, 0,0 Stürze, 2113 EP | 92 % (44/48), 3,7 min, 0,1 Stürze, 2405 EP | 92 % (44/48), 3,7 min, 0,2 Stürze, 2699 EP | 96 % (46/48), 3,8 min, 0,1 Stürze, 2714 EP |
| Jagd | 97 % (58/60), 3,2 min, 0,0 Stürze, 1270 EP | 100 % (60/60), 2,8 min, 0,0 Stürze, 1133 EP | 97 % (58/60), 2,7 min, 0,1 Stürze, 1231 EP | 100 % (60/60), 2,7 min, 0,0 Stürze, 1315 EP | 98 % (59/60), 2,8 min, 0,1 Stürze, 1335 EP |
| Bergen | 96 % (46/48), 6,6 min, 0,1 Stürze, 2654 EP | 100 % (48/48), 5,5 min, 0,0 Stürze, 2017 EP | 96 % (46/48), 5,5 min, 0,1 Stürze, 2372 EP | 100 % (48/48), 5,6 min, 0,1 Stürze, 2581 EP | 98 % (47/48), 5,4 min, 0,1 Stürze, 2648 EP |
| Siegel | 95 % (57/60), 4,5 min, 0,2 Stürze, 2214 EP | 93 % (56/60), 3,9 min, 0,1 Stürze, 1865 EP | 93 % (56/60), 3,9 min, 0,2 Stürze, 2158 EP | 97 % (58/60), 3,6 min, 0,1 Stürze, 2130 EP | 95 % (57/60), 3,6 min, 0,1 Stürze, 2075 EP |
| Spuren | 92 % (55/60), 4,4 min, 0,1 Stürze, 2068 EP | 93 % (56/60), 3,5 min, 0,1 Stürze, 1652 EP, 1 fest | 98 % (59/60), 3,6 min, 0,1 Stürze, 1949 EP | 97 % (58/60), 3,6 min, 0,2 Stürze, 2085 EP | 97 % (58/60), 3,6 min, 0,1 Stürze, 2173 EP |

## Vorher (Fassung 38)

| Art | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- |
| Boss | 97 % (58/60), 4,3 min, 0,1 Stürze | 90 % (54/60), 4,5 min, 0,2 Stürze | 97 % (58/60), 4,4 min, 0,1 Stürze | 100 % (60/60), 4,3 min, 0,0 Stürze | 77 % (46/60), 5,3 min, 0,8 Stürze |
| Dunkle Stunde | 98 % (47/48), 5,9 min, 0,1 Stürze | 79 % (38/48), 5,1 min, 0,3 Stürze | 96 % (46/48), 4,5 min, 0,1 Stürze | 85 % (41/48), 4,2 min, 0,2 Stürze | 69 % (33/48), 5,1 min, 0,6 Stürze |
| Geleit | 94 % (45/48), 5,2 min, 0,1 Stürze | 81 % (39/48), 5,2 min, 0,2 Stürze | 90 % (43/48), 5,0 min, 0,2 Stürze | 96 % (46/48), 4,7 min, 0,1 Stürze | 81 % (39/48), 5,7 min, 0,4 Stürze |
| Befreien | 97 % (58/60), 4,4 min, 0,1 Stürze | 85 % (51/60), 4,1 min, 0,2 Stürze | 85 % (51/60), 3,9 min, 0,2 Stürze | 92 % (55/60), 3,7 min, 0,2 Stürze | 90 % (54/60), 4,1 min, 0,3 Stürze |
| Feuer halten | 94 % (45/48), 4,7 min, 0,1 Stürze | 88 % (42/48), 4,2 min, 0,2 Stürze | 90 % (43/48), 3,8 min, 0,2 Stürze | 96 % (46/48), 3,6 min, 0,1 Stürze | 73 % (35/48), 4,4 min, 0,5 Stürze |
| Jagd | 97 % (58/60), 3,2 min, 0,0 Stürze | 92 % (55/60), 3,1 min, 0,1 Stürze | 97 % (58/60), 2,8 min, 0,1 Stürze | 97 % (58/60), 2,7 min, 0,1 Stürze | 88 % (53/60), 3,2 min, 0,2 Stürze |
| Bergen | 96 % (46/48), 6,6 min, 0,1 Stürze | 77 % (37/48), 6,3 min, 0,3 Stürze | 92 % (44/48), 6,2 min, 0,2 Stürze | 92 % (44/48), 6,0 min, 0,3 Stürze | 75 % (36/48), 6,5 min, 0,4 Stürze |
| Siegel | 95 % (57/60), 4,5 min, 0,2 Stürze | 73 % (44/60), 4,5 min, 0,3 Stürze | 72 % (43/60), 4,3 min, 0,4 Stürze | 82 % (49/60), 4,0 min, 0,4 Stürze | 60 % (36/60), 4,7 min, 0,7 Stürze |
| Spuren | 92 % (55/60), 4,4 min, 0,1 Stürze | 80 % (48/60), 4,1 min, 0,2 Stürze | 77 % (46/60), 3,9 min, 0,4 Stürze | 87 % (52/60), 3,8 min, 0,3 Stürze | 72 % (43/60), 4,4 min, 0,4 Stürze |

## Was sich geändert hat

- **Ursache:** Nicht die Zahl der Spieler allein, sondern fehlende Heilung. Schon zu zweit ging es schlechter als allein, mit viermal derselben Klasse am schlechtesten, am deutlichsten bei der Klinge und in Aschelanden und Zitadelle.
- **Kleinere Trupps in Aufträgen** (`aid` in `src/sim/party.ts`): zu zweit bis 36 %, zu dritt bis 24 %, zu viert bis 12 % weniger, voll ab Gebietslevel 16, davor anteilig. Wiederholen sich Klassen, kommt bis zu 35 % dazu (viermal dieselbe). Gilt für jeden Kampf eines Auftrags. Freie Expeditionen und Einzelne sind unverändert.
- **Heilung zwischen den Wellen** für Gruppen bei Spuren, Befreien, Siegeln und Bergen; längere Pausen zwischen Verfolgern bei Bergen und Dunkler Stunde.
- **Siegel zu viert:** noch einmal 15 % kleinere Trupps, in den späten Gebieten eine Elite statt mehrerer.
- **Boss:** Wiederholen sich Klassen, erscheinen nach jedem Sechstel seines Lebens zwei Seelenlichter je Spieler. Die Bosse selbst sind unverändert.
- **Erfahrung:** Wer mit wiederholten Klassen spielt, bekommt je Gegner entsprechend mehr. Je Lauf bleibt es so etwa gleich viel wie allein; zu zweit rund ein Fünftel weniger, bei rund einem Fünftel kürzeren Läufen.
- **Geleit:** Die begleitete Figur konnte in einer Engstelle endlos zappeln. Jetzt schließt sie nach 5 s Gehzeit ohne Fortschritt auf.

## Nachher je Gebiet

| Art und Gebiet | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- |
| Boss · Aschelande | 92 % (11/12), 5,1 min, 0,1 Stürze, 3760 EP | 92 % (11/12), 4,7 min, 0,2 Stürze, 3353 EP | 100 % (12/12), 4,8 min, 0,1 Stürze, 3793 EP | 100 % (12/12), 4,7 min, 0,1 Stürze, 3998 EP | 100 % (12/12), 5,6 min, 0,2 Stürze, 3959 EP |
| Boss · Zitadelle | 100 % (12/12), 4,2 min, 0,0 Stürze, 6219 EP | 92 % (11/12), 4,6 min, 0,3 Stürze, 5565 EP | 100 % (12/12), 4,5 min, 0,1 Stürze, 6149 EP | 100 % (12/12), 4,5 min, 0,1 Stürze, 6287 EP | 83 % (10/12), 5,5 min, 0,7 Stürze, 5339 EP |
| Boss · Heiligtum | 100 % (12/12), 3,9 min, 0,0 Stürze, 3048 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 2942 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 3046 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 3116 EP | 100 % (12/12), 5,1 min, 0,1 Stürze, 3065 EP |
| Boss · Valtheris | 92 % (11/12), 4,2 min, 0,2 Stürze, 1787 EP | 92 % (11/12), 4,1 min, 0,3 Stürze, 1778 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 1908 EP | 100 % (12/12), 4,1 min, 0,0 Stürze, 2038 EP | 100 % (12/12), 4,9 min, 0,3 Stürze, 1962 EP |
| Boss · Wälder | 100 % (12/12), 4,4 min, 0,0 Stürze, 1013 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1072 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1076 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 1087 EP | 100 % (12/12), 5,0 min, 0,0 Stürze, 1071 EP |
| Dunkle Stunde · Aschelande | 100 % (12/12), 5,6 min, 0,3 Stürze, 3514 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 2246 EP | 100 % (12/12), 4,1 min, 0,0 Stürze, 2603 EP | 92 % (11/12), 4,2 min, 0,2 Stürze, 3043 EP | 92 % (11/12), 4,0 min, 0,2 Stürze, 2999 EP |
| Dunkle Stunde · Zitadelle | 92 % (11/12), 6,1 min, 0,1 Stürze, 3791 EP | 92 % (11/12), 4,0 min, 0,1 Stürze, 2284 EP | 100 % (12/12), 3,9 min, 0,1 Stürze, 2601 EP | 92 % (11/12), 4,4 min, 0,2 Stürze, 3218 EP | 92 % (11/12), 4,5 min, 0,3 Stürze, 3313 EP |
| Dunkle Stunde · Heiligtum | 100 % (12/12), 5,9 min, 0,0 Stürze, 2861 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 2279 EP | 92 % (11/12), 4,5 min, 0,1 Stürze, 2393 EP | 100 % (12/12), 4,5 min, 0,0 Stürze, 2750 EP | 92 % (11/12), 4,7 min, 0,1 Stürze, 2596 EP |
| Dunkle Stunde · Valtheris | 100 % (12/12), 6,1 min, 0,0 Stürze, 1949 EP | 92 % (11/12), 5,1 min, 0,1 Stürze, 1668 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 1685 EP | 92 % (11/12), 4,3 min, 0,2 Stürze, 1620 EP | 100 % (12/12), 4,7 min, 0,0 Stürze, 1743 EP |
| Geleit · Aschelande | 83 % (10/12), 4,8 min, 0,1 Stürze, 2703 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 2057 EP | 100 % (12/12), 3,9 min, 0,1 Stürze, 2529 EP | 100 % (12/12), 4,2 min, 0,1 Stürze, 2884 EP | 83 % (10/12), 3,9 min, 0,2 Stürze, 2634 EP |
| Geleit · Zitadelle | 100 % (12/12), 5,0 min, 0,3 Stürze, 3175 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 2322 EP | 100 % (12/12), 4,1 min, 0,1 Stürze, 2844 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 3266 EP | 92 % (11/12), 4,3 min, 0,1 Stürze, 3202 EP |
| Geleit · Heiligtum | 100 % (12/12), 4,9 min, 0,0 Stürze, 2439 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 1986 EP | 92 % (11/12), 4,2 min, 0,3 Stürze, 2424 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 2638 EP | 92 % (11/12), 4,1 min, 0,2 Stürze, 2380 EP |
| Geleit · Valtheris | 100 % (12/12), 5,9 min, 0,0 Stürze, 1811 EP | 100 % (12/12), 5,2 min, 0,0 Stürze, 1795 EP | 100 % (12/12), 5,1 min, 0,0 Stürze, 1991 EP | 100 % (12/12), 5,1 min, 0,1 Stürze, 2042 EP | 100 % (12/12), 5,1 min, 0,0 Stürze, 1975 EP |
| Befreien · Aschelande | 92 % (11/12), 4,9 min, 0,2 Stürze, 2509 EP | 92 % (11/12), 3,7 min, 0,2 Stürze, 1823 EP | 100 % (12/12), 3,6 min, 0,1 Stürze, 2207 EP | 100 % (12/12), 3,6 min, 0,1 Stürze, 2471 EP | 92 % (11/12), 3,5 min, 0,2 Stürze, 2314 EP |
| Befreien · Zitadelle | 100 % (12/12), 4,1 min, 0,1 Stürze, 2601 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1967 EP | 92 % (11/12), 3,3 min, 0,1 Stürze, 2173 EP | 92 % (11/12), 3,5 min, 0,2 Stürze, 2352 EP | 92 % (11/12), 3,3 min, 0,3 Stürze, 2475 EP |
| Befreien · Heiligtum | 92 % (11/12), 4,1 min, 0,1 Stürze, 1787 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 1582 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 1733 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 1915 EP | 100 % (12/12), 3,5 min, 0,1 Stürze, 1885 EP |
| Befreien · Valtheris | 100 % (12/12), 5,2 min, 0,1 Stürze, 1432 EP | 100 % (12/12), 4,7 min, 0,0 Stürze, 1449 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 1508 EP | 100 % (12/12), 4,3 min, 0,1 Stürze, 1533 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 1453 EP |
| Befreien · Wälder | 100 % (12/12), 3,5 min, 0,0 Stürze, 824 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 888 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 917 EP | 100 % (12/12), 3,0 min, 0,0 Stürze, 901 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 925 EP |
| Feuer halten · Aschelande | 100 % (12/12), 4,2 min, 0,0 Stürze, 3257 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 2181 EP | 83 % (10/12), 3,3 min, 0,3 Stürze, 2472 EP | 83 % (10/12), 3,4 min, 0,4 Stürze, 2993 EP | 100 % (12/12), 3,3 min, 0,1 Stürze, 3010 EP |
| Feuer halten · Zitadelle | 75 % (9/12), 4,4 min, 0,4 Stürze, 2894 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 2172 EP | 92 % (11/12), 3,4 min, 0,1 Stürze, 2516 EP | 92 % (11/12), 3,6 min, 0,3 Stürze, 2935 EP | 92 % (11/12), 3,5 min, 0,2 Stürze, 2916 EP |
| Feuer halten · Heiligtum | 100 % (12/12), 4,7 min, 0,0 Stürze, 2658 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 2131 EP | 92 % (11/12), 3,8 min, 0,1 Stürze, 2462 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 2775 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 2753 EP |
| Feuer halten · Valtheris | 100 % (12/12), 5,4 min, 0,0 Stürze, 2167 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 1967 EP | 100 % (12/12), 4,1 min, 0,0 Stürze, 2171 EP | 92 % (11/12), 4,1 min, 0,3 Stürze, 2092 EP | 92 % (11/12), 4,5 min, 0,1 Stürze, 2175 EP |
| Jagd · Aschelande | 92 % (11/12), 2,9 min, 0,1 Stürze, 1615 EP | 100 % (12/12), 2,6 min, 0,0 Stürze, 1336 EP | 92 % (11/12), 2,5 min, 0,1 Stürze, 1482 EP | 100 % (12/12), 2,4 min, 0,0 Stürze, 1655 EP | 92 % (11/12), 2,7 min, 0,3 Stürze, 1725 EP |
| Jagd · Zitadelle | 100 % (12/12), 2,8 min, 0,0 Stürze, 1532 EP | 100 % (12/12), 2,4 min, 0,0 Stürze, 1208 EP | 92 % (11/12), 2,2 min, 0,1 Stürze, 1364 EP | 100 % (12/12), 2,3 min, 0,0 Stürze, 1491 EP | 100 % (12/12), 2,4 min, 0,0 Stürze, 1565 EP |
| Jagd · Heiligtum | 92 % (11/12), 3,6 min, 0,1 Stürze, 1337 EP | 100 % (12/12), 2,9 min, 0,0 Stürze, 1201 EP | 100 % (12/12), 2,7 min, 0,0 Stürze, 1311 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 1392 EP | 100 % (12/12), 2,9 min, 0,0 Stürze, 1384 EP |
| Jagd · Valtheris | 100 % (12/12), 3,3 min, 0,0 Stürze, 994 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 977 EP | 100 % (12/12), 2,9 min, 0,0 Stürze, 1030 EP | 100 % (12/12), 3,0 min, 0,1 Stürze, 1090 EP | 100 % (12/12), 3,0 min, 0,0 Stürze, 1028 EP |
| Jagd · Wälder | 100 % (12/12), 3,4 min, 0,0 Stürze, 873 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 943 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 968 EP | 100 % (12/12), 2,9 min, 0,0 Stürze, 949 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 974 EP |
| Bergen · Aschelande | 92 % (11/12), 7,0 min, 0,1 Stürze, 2937 EP | 100 % (12/12), 5,7 min, 0,1 Stürze, 2192 EP | 83 % (10/12), 5,5 min, 0,3 Stürze, 2404 EP | 100 % (12/12), 5,8 min, 0,2 Stürze, 2883 EP | 92 % (11/12), 5,5 min, 0,4 Stürze, 2991 EP |
| Bergen · Zitadelle | 92 % (11/12), 6,6 min, 0,2 Stürze, 3378 EP | 100 % (12/12), 5,0 min, 0,0 Stürze, 2287 EP | 100 % (12/12), 5,2 min, 0,0 Stürze, 2920 EP | 100 % (12/12), 5,2 min, 0,0 Stürze, 3094 EP | 100 % (12/12), 5,1 min, 0,0 Stürze, 3367 EP |
| Bergen · Heiligtum | 100 % (12/12), 5,8 min, 0,0 Stürze, 2562 EP | 100 % (12/12), 4,7 min, 0,0 Stürze, 1961 EP | 100 % (12/12), 4,9 min, 0,0 Stürze, 2327 EP | 100 % (12/12), 5,1 min, 0,1 Stürze, 2515 EP | 100 % (12/12), 4,9 min, 0,0 Stürze, 2482 EP |
| Bergen · Valtheris | 100 % (12/12), 7,1 min, 0,0 Stürze, 1739 EP | 100 % (12/12), 6,4 min, 0,0 Stürze, 1627 EP | 100 % (12/12), 6,5 min, 0,0 Stürze, 1838 EP | 100 % (12/12), 6,3 min, 0,0 Stürze, 1832 EP | 100 % (12/12), 6,1 min, 0,1 Stürze, 1752 EP |
| Siegel · Aschelande | 92 % (11/12), 4,3 min, 0,4 Stürze, 2663 EP | 92 % (11/12), 3,6 min, 0,1 Stürze, 1990 EP | 92 % (11/12), 3,5 min, 0,2 Stürze, 2434 EP | 92 % (11/12), 3,2 min, 0,2 Stürze, 2463 EP | 92 % (11/12), 3,3 min, 0,2 Stürze, 2500 EP |
| Siegel · Zitadelle | 83 % (10/12), 4,7 min, 0,3 Stürze, 3135 EP | 92 % (11/12), 3,7 min, 0,1 Stürze, 2379 EP | 92 % (11/12), 3,7 min, 0,1 Stürze, 2867 EP | 92 % (11/12), 3,5 min, 0,1 Stürze, 2846 EP | 92 % (11/12), 3,4 min, 0,1 Stürze, 2909 EP |
| Siegel · Heiligtum | 100 % (12/12), 4,4 min, 0,0 Stürze, 2385 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 2036 EP | 83 % (10/12), 3,8 min, 0,2 Stürze, 2207 EP | 100 % (12/12), 3,7 min, 0,1 Stürze, 2339 EP | 92 % (11/12), 3,7 min, 0,1 Stürze, 2181 EP |
| Siegel · Valtheris | 100 % (12/12), 5,4 min, 0,1 Stürze, 1811 EP | 83 % (10/12), 4,8 min, 0,3 Stürze, 1734 EP | 100 % (12/12), 4,9 min, 0,2 Stürze, 2053 EP | 100 % (12/12), 4,3 min, 0,1 Stürze, 1916 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 1704 EP |
| Siegel · Wälder | 100 % (12/12), 3,8 min, 0,0 Stürze, 1077 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 1186 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 1228 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 1088 EP | 100 % (12/12), 3,3 min, 0,0 Stürze, 1083 EP |
| Spuren · Aschelande | 83 % (10/12), 4,3 min, 0,2 Stürze, 2760 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 1996 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 2451 EP | 92 % (11/12), 3,1 min, 0,4 Stürze, 2621 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 2813 EP |
| Spuren · Zitadelle | 92 % (11/12), 4,4 min, 0,1 Stürze, 3020 EP | 83 % (10/12), 3,3 min, 0,1 Stürze, 2055 EP, 1 fest | 100 % (12/12), 3,5 min, 0,1 Stürze, 2650 EP | 92 % (11/12), 3,6 min, 0,2 Stürze, 2793 EP | 100 % (12/12), 3,5 min, 0,1 Stürze, 3021 EP |
| Spuren · Heiligtum | 100 % (12/12), 4,3 min, 0,0 Stürze, 2104 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1783 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 2042 EP | 100 % (12/12), 3,6 min, 0,1 Stürze, 2232 EP | 92 % (11/12), 3,6 min, 0,2 Stürze, 2184 EP |
| Spuren · Valtheris | 83 % (10/12), 5,2 min, 0,2 Stürze, 1508 EP | 83 % (10/12), 4,4 min, 0,2 Stürze, 1435 EP | 92 % (11/12), 4,2 min, 0,2 Stürze, 1541 EP | 100 % (12/12), 4,2 min, 0,1 Stürze, 1740 EP | 92 % (11/12), 4,2 min, 0,2 Stürze, 1733 EP |
| Spuren · Wälder | 100 % (12/12), 3,8 min, 0,0 Stürze, 949 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 991 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1060 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 1038 EP | 100 % (12/12), 3,5 min, 0,1 Stürze, 1112 EP |

## Bilder

`auftragsarten-hoch.jpg` und `auftragsarten-quer.jpg`: jede Art mittendrin. Neu aufnehmen mit `node e2e/auftragsarten.mjs <ordner>`.

| Mangel | Behoben |
| --- | --- |
| Bei Geleit und Feuer halten stand über dem, was gefährdet ist, weder Name noch Leben | Türkise Leiste mit Namen, immer sichtbar, unter 35 % rot |
| Das „Portal“ am Marktplatz war nur ein Stein | Am Boden kreist ein Wirbel, so groß wie sein Leben (`keep.portal`) |
| Im Siegelkampf fehlte, wie viele Siegel noch offen sind | „Überlebt – Welle 2 von 3 · Torsiegel 1/3“ |
| Zielorte beim Geleit, getragene Lasten und ein erloschenes Feuer trugen den violetten Ring für „versiegelt“ | Gold oder gar kein Ring |
| Beim Bergen verschwanden verladene Lasten im Karren | Sie liegen sichtbar obenauf; der Karren leuchtet, solange jemand trägt |
| Linns Kisten kamen auf einen Karren | Eigener Schlitten (`cart: { look: 'sled', … }` im Auftragstext) |

## Offen

- `cit_iron` auf `z_ketten`, Startwert 1000, zu zweit: Eine Fähigkeit setzt den Wächter in eine Nische hinter Requisiten (93,5 / 32,0). Der Bot kommt nicht heraus; ein Mensch könnte zurückspringen. Kein Fehler der Auftragsart, sondern der Karte.
