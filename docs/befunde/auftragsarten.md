# Auftragsarten: Gruppen und Bilder

Stand 24.12.2026. Gemessen mit Bots auf den echten Aufträgen und Schauplätzen der Kapitel, je Auftrag ein Level über seiner Etappe, zwölf Startwerte je Art, Gebiet und Gruppengröße, zusammen 2460 Läufe je Stand. Allein begleitet ein Heiler, Gruppen spielen ohne Begleiter. „Stürze“ gelten je Kopf und Lauf, „EP“ je Kopf und Lauf. Bei 48 bis 60 Läufen je Feld schwankt eine Quote um rund vier Punkte.

Nachmessen:

```
N=12 PART=1/4 npx vite-node tests/quests.groups.ts > messung.csv    # KIND, REGION, SIZE, FROM grenzen ein
node tests/quests.groups.sum.mjs messung.csv [gebiet]
```

## Nachher (auf Fassung 39)

| Art | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- |
| Boss | 97 % (58/60), 4,3 min, 0,1 Stürze, 3161 EP | 93 % (56/60), 4,3 min, 0,2 Stürze, 2903 EP | 100 % (60/60), 4,2 min, 0,1 Stürze, 3169 EP | 100 % (60/60), 4,3 min, 0,0 Stürze, 3279 EP | 95 % (57/60), 5,1 min, 0,3 Stürze, 3025 EP |
| Dunkle Stunde | 94 % (45/48), 5,6 min, 0,1 Stürze, 2863 EP | 92 % (44/48), 4,4 min, 0,1 Stürze, 2095 EP | 98 % (47/48), 4,0 min, 0,0 Stürze, 2128 EP | 98 % (47/48), 4,3 min, 0,1 Stürze, 2556 EP | 96 % (46/48), 4,1 min, 0,1 Stürze, 2377 EP |
| Geleit | 92 % (44/48), 5,2 min, 0,1 Stürze, 2521 EP | 96 % (46/48), 4,3 min, 0,1 Stürze, 2007 EP | 96 % (46/48), 4,2 min, 0,1 Stürze, 2276 EP | 94 % (45/48), 4,4 min, 0,1 Stürze, 2520 EP | 96 % (46/48), 4,3 min, 0,1 Stürze, 2502 EP |
| Befreien | 100 % (60/60), 4,4 min, 0,1 Stürze, 1859 EP | 95 % (57/60), 3,7 min, 0,1 Stürze, 1518 EP | 98 % (59/60), 3,6 min, 0,1 Stürze, 1665 EP | 100 % (60/60), 3,6 min, 0,1 Stürze, 1814 EP | 100 % (60/60), 3,6 min, 0,0 Stürze, 1862 EP |
| Feuer halten | 96 % (46/48), 4,7 min, 0,1 Stürze, 2820 EP | 100 % (48/48), 3,6 min, 0,0 Stürze, 2108 EP | 94 % (45/48), 3,6 min, 0,1 Stürze, 2312 EP | 90 % (43/48), 3,6 min, 0,2 Stürze, 2559 EP | 94 % (45/48), 3,6 min, 0,1 Stürze, 2582 EP |
| Jagd | 98 % (59/60), 3,2 min, 0,0 Stürze, 1287 EP | 100 % (60/60), 2,8 min, 0,0 Stürze, 1131 EP | 100 % (60/60), 2,7 min, 0,0 Stürze, 1209 EP | 98 % (59/60), 2,7 min, 0,0 Stürze, 1305 EP | 98 % (59/60), 2,8 min, 0,0 Stürze, 1292 EP |
| Bergen | 94 % (45/48), 6,6 min, 0,1 Stürze, 2637 EP | 98 % (47/48), 5,5 min, 0,0 Stürze, 2030 EP | 96 % (46/48), 5,5 min, 0,1 Stürze, 2320 EP | 100 % (48/48), 5,7 min, 0,1 Stürze, 2590 EP | 94 % (45/48), 5,4 min, 0,1 Stürze, 2539 EP |
| Siegel | 95 % (57/60), 4,4 min, 0,2 Stürze, 2218 EP | 97 % (58/60), 3,9 min, 0,0 Stürze, 1877 EP | 97 % (58/60), 3,7 min, 0,1 Stürze, 2057 EP | 93 % (56/60), 3,6 min, 0,2 Stürze, 2111 EP | 93 % (56/60), 3,5 min, 0,2 Stürze, 2010 EP |
| Spuren | 93 % (56/60), 4,4 min, 0,1 Stürze, 2094 EP | 97 % (58/60), 3,5 min, 0,0 Stürze, 1641 EP, 1 fest | 97 % (58/60), 3,5 min, 0,1 Stürze, 1884 EP | 97 % (58/60), 3,6 min, 0,1 Stürze, 2054 EP | 95 % (57/60), 3,6 min, 0,2 Stürze, 2133 EP |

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
- **Kleinere Trupps in Aufträgen** (`aid` in `src/sim/party.ts`): zu zweit bis 36 %, zu dritt bis 28 %, zu viert bis 14 % weniger, voll ab Gebietslevel 16, davor anteilig. Wiederholen sich Klassen, kommt bis zu 35 % dazu (viermal dieselbe). Gilt für jeden Kampf eines Auftrags. Freie Expeditionen und Einzelne sind unverändert.
- **Heilung zwischen den Wellen** für Gruppen bei Spuren, Befreien, Siegeln und Bergen; längere Pausen zwischen Verfolgern bei Bergen und Dunkler Stunde.
- **Siegel zu viert:** noch einmal 15 % kleinere Trupps, in den späten Gebieten eine Elite statt mehrerer.
- **Boss:** Wiederholen sich Klassen, erscheinen nach jedem Sechstel seines Lebens zwei Seelenlichter je Spieler. Die Bosse selbst sind unverändert.
- **Erfahrung:** Wer mit wiederholten Klassen spielt, bekommt je Gegner entsprechend mehr. Je Lauf bleibt es so etwa gleich viel wie allein; zu zweit rund ein Fünftel weniger, bei rund einem Fünftel kürzeren Läufen.
- **Geleit:** Die begleitete Figur konnte in einer Engstelle endlos zappeln. Jetzt schließt sie nach 4 s Gehzeit ohne Fortschritt auf und meidet die Stelle, an die sie nicht herankam.

## Nachher je Gebiet

| Art und Gebiet | allein | zu zweit | zu dritt | zu viert | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- |
| Boss · Aschelande | 92 % (11/12), 5,1 min, 0,1 Stürze, 3760 EP | 83 % (10/12), 4,8 min, 0,3 Stürze, 3156 EP | 100 % (12/12), 4,6 min, 0,0 Stürze, 3697 EP | 100 % (12/12), 4,8 min, 0,1 Stürze, 4015 EP | 92 % (11/12), 5,6 min, 0,5 Stürze, 3772 EP |
| Boss · Zitadelle | 100 % (12/12), 4,2 min, 0,0 Stürze, 6201 EP | 92 % (11/12), 4,6 min, 0,3 Stürze, 5565 EP | 100 % (12/12), 4,5 min, 0,2 Stürze, 6101 EP | 100 % (12/12), 4,5 min, 0,1 Stürze, 6224 EP | 83 % (10/12), 5,3 min, 0,5 Stürze, 5278 EP |
| Boss · Heiligtum | 100 % (12/12), 3,9 min, 0,0 Stürze, 3048 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 2942 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 3062 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 3095 EP | 100 % (12/12), 5,0 min, 0,0 Stürze, 3041 EP |
| Boss · Valtheris | 92 % (11/12), 4,2 min, 0,2 Stürze, 1782 EP | 92 % (11/12), 4,2 min, 0,3 Stürze, 1781 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 1907 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 1976 EP | 100 % (12/12), 4,9 min, 0,3 Stürze, 1962 EP |
| Boss · Wälder | 100 % (12/12), 4,4 min, 0,0 Stürze, 1016 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1072 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 1076 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 1083 EP | 100 % (12/12), 4,9 min, 0,0 Stürze, 1069 EP |
| Dunkle Stunde · Aschelande | 83 % (10/12), 5,2 min, 0,2 Stürze, 3080 EP | 83 % (10/12), 3,8 min, 0,3 Stürze, 1959 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 2151 EP | 100 % (12/12), 4,2 min, 0,2 Stürze, 2977 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 2413 EP |
| Dunkle Stunde · Zitadelle | 100 % (12/12), 5,4 min, 0,0 Stürze, 3562 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 2567 EP | 100 % (12/12), 3,8 min, 0,1 Stürze, 2504 EP | 92 % (11/12), 4,4 min, 0,2 Stürze, 2955 EP | 92 % (11/12), 3,9 min, 0,2 Stürze, 2767 EP |
| Dunkle Stunde · Heiligtum | 92 % (11/12), 5,9 min, 0,1 Stürze, 2885 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 2166 EP | 92 % (11/12), 4,2 min, 0,1 Stürze, 2219 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 2587 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 2572 EP |
| Dunkle Stunde · Valtheris | 100 % (12/12), 5,9 min, 0,0 Stürze, 1927 EP | 83 % (10/12), 5,0 min, 0,3 Stürze, 1687 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 1638 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1703 EP | 92 % (11/12), 4,8 min, 0,2 Stürze, 1757 EP |
| Geleit · Aschelande | 75 % (9/12), 4,7 min, 0,3 Stürze, 2683 EP | 92 % (11/12), 3,9 min, 0,1 Stürze, 1949 EP | 100 % (12/12), 3,8 min, 0,1 Stürze, 2353 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 2808 EP | 83 % (10/12), 3,9 min, 0,2 Stürze, 2547 EP |
| Geleit · Zitadelle | 100 % (12/12), 5,0 min, 0,0 Stürze, 3171 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 2317 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 2598 EP | 92 % (11/12), 4,2 min, 0,1 Stürze, 2799 EP | 100 % (12/12), 4,2 min, 0,0 Stürze, 3158 EP |
| Geleit · Heiligtum | 100 % (12/12), 4,8 min, 0,0 Stürze, 2421 EP | 100 % (12/12), 3,9 min, 0,0 Stürze, 2012 EP | 92 % (11/12), 4,1 min, 0,1 Stürze, 2255 EP | 92 % (11/12), 4,3 min, 0,1 Stürze, 2523 EP | 100 % (12/12), 4,1 min, 0,0 Stürze, 2396 EP |
| Geleit · Valtheris | 92 % (11/12), 6,1 min, 0,0 Stürze, 1810 EP | 92 % (11/12), 5,4 min, 0,2 Stürze, 1751 EP | 92 % (11/12), 5,1 min, 0,1 Stürze, 1900 EP | 92 % (11/12), 5,1 min, 0,2 Stürze, 1951 EP | 100 % (12/12), 4,8 min, 0,0 Stürze, 1908 EP |
| Befreien · Aschelande | 100 % (12/12), 4,8 min, 0,3 Stürze, 2603 EP | 92 % (11/12), 3,6 min, 0,1 Stürze, 1811 EP | 100 % (12/12), 3,7 min, 0,1 Stürze, 2188 EP | 100 % (12/12), 3,6 min, 0,3 Stürze, 2398 EP | 100 % (12/12), 3,5 min, 0,1 Stürze, 2411 EP |
| Befreien · Zitadelle | 100 % (12/12), 4,0 min, 0,1 Stürze, 2593 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 2007 EP | 92 % (11/12), 3,3 min, 0,1 Stürze, 2063 EP | 100 % (12/12), 3,3 min, 0,0 Stürze, 2422 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 2618 EP |
| Befreien · Heiligtum | 100 % (12/12), 4,1 min, 0,0 Stürze, 1818 EP | 92 % (11/12), 3,5 min, 0,1 Stürze, 1481 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 1678 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 1875 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 1885 EP |
| Befreien · Valtheris | 100 % (12/12), 5,3 min, 0,0 Stürze, 1457 EP | 92 % (11/12), 4,7 min, 0,1 Stürze, 1404 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1475 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1474 EP | 100 % (12/12), 4,3 min, 0,0 Stürze, 1470 EP |
| Befreien · Wälder | 100 % (12/12), 3,5 min, 0,0 Stürze, 824 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 887 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 920 EP | 100 % (12/12), 3,0 min, 0,0 Stürze, 901 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 927 EP |
| Feuer halten · Aschelande | 83 % (10/12), 4,6 min, 0,4 Stürze, 3220 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 2171 EP | 92 % (11/12), 3,2 min, 0,2 Stürze, 2363 EP | 92 % (11/12), 3,2 min, 0,3 Stürze, 2765 EP | 100 % (12/12), 3,2 min, 0,1 Stürze, 2950 EP |
| Feuer halten · Zitadelle | 100 % (12/12), 4,4 min, 0,1 Stürze, 3220 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 2173 EP | 83 % (10/12), 3,0 min, 0,2 Stürze, 2364 EP | 75 % (9/12), 3,4 min, 0,4 Stürze, 2702 EP | 92 % (11/12), 3,3 min, 0,1 Stürze, 2766 EP |
| Feuer halten · Heiligtum | 100 % (12/12), 4,6 min, 0,0 Stürze, 2695 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 2150 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 2437 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 2709 EP | 100 % (12/12), 3,8 min, 0,0 Stürze, 2649 EP |
| Feuer halten · Valtheris | 100 % (12/12), 5,2 min, 0,1 Stürze, 2147 EP | 100 % (12/12), 4,4 min, 0,0 Stürze, 1938 EP | 100 % (12/12), 4,0 min, 0,0 Stürze, 2086 EP | 92 % (11/12), 4,0 min, 0,2 Stürze, 2061 EP | 83 % (10/12), 4,2 min, 0,3 Stürze, 1962 EP |
| Jagd · Aschelande | 92 % (11/12), 3,0 min, 0,1 Stürze, 1659 EP | 100 % (12/12), 2,6 min, 0,0 Stürze, 1340 EP | 100 % (12/12), 2,5 min, 0,0 Stürze, 1434 EP | 92 % (11/12), 2,5 min, 0,2 Stürze, 1591 EP | 92 % (11/12), 2,4 min, 0,1 Stürze, 1594 EP |
| Jagd · Zitadelle | 100 % (12/12), 2,8 min, 0,0 Stürze, 1524 EP | 100 % (12/12), 2,4 min, 0,0 Stürze, 1212 EP | 100 % (12/12), 2,1 min, 0,0 Stürze, 1307 EP | 100 % (12/12), 2,3 min, 0,0 Stürze, 1533 EP | 100 % (12/12), 2,4 min, 0,1 Stürze, 1511 EP |
| Jagd · Heiligtum | 100 % (12/12), 3,3 min, 0,0 Stürze, 1374 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 1184 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 1280 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 1403 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 1372 EP |
| Jagd · Valtheris | 100 % (12/12), 3,4 min, 0,0 Stürze, 1002 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 978 EP | 100 % (12/12), 3,1 min, 0,1 Stürze, 1052 EP | 100 % (12/12), 2,9 min, 0,0 Stürze, 1061 EP | 100 % (12/12), 3,3 min, 0,0 Stürze, 1025 EP |
| Jagd · Wälder | 100 % (12/12), 3,4 min, 0,0 Stürze, 874 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 942 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 970 EP | 100 % (12/12), 2,8 min, 0,0 Stürze, 938 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 960 EP |
| Bergen · Aschelande | 92 % (11/12), 7,0 min, 0,1 Stürze, 2968 EP | 100 % (12/12), 5,7 min, 0,1 Stürze, 2170 EP | 92 % (11/12), 5,7 min, 0,1 Stürze, 2419 EP | 100 % (12/12), 5,9 min, 0,2 Stürze, 2891 EP | 100 % (12/12), 5,5 min, 0,0 Stürze, 2880 EP |
| Bergen · Zitadelle | 83 % (10/12), 6,3 min, 0,3 Stürze, 3220 EP | 100 % (12/12), 5,0 min, 0,0 Stürze, 2337 EP | 92 % (11/12), 5,1 min, 0,1 Stürze, 2675 EP | 100 % (12/12), 5,0 min, 0,1 Stürze, 3014 EP | 100 % (12/12), 5,0 min, 0,0 Stürze, 3173 EP |
| Bergen · Heiligtum | 100 % (12/12), 6,0 min, 0,0 Stürze, 2631 EP | 100 % (12/12), 4,8 min, 0,0 Stürze, 2021 EP | 100 % (12/12), 5,1 min, 0,2 Stürze, 2447 EP | 100 % (12/12), 5,1 min, 0,0 Stürze, 2610 EP | 100 % (12/12), 5,0 min, 0,1 Stürze, 2550 EP |
| Bergen · Valtheris | 100 % (12/12), 7,2 min, 0,0 Stürze, 1728 EP | 92 % (11/12), 6,5 min, 0,1 Stürze, 1590 EP | 100 % (12/12), 6,1 min, 0,0 Stürze, 1739 EP | 100 % (12/12), 6,5 min, 0,1 Stürze, 1847 EP | 75 % (9/12), 6,5 min, 0,4 Stürze, 1554 EP |
| Siegel · Aschelande | 92 % (11/12), 4,3 min, 0,5 Stürze, 2653 EP | 92 % (11/12), 3,5 min, 0,1 Stürze, 1986 EP | 92 % (11/12), 3,2 min, 0,2 Stürze, 2245 EP | 83 % (10/12), 3,5 min, 0,3 Stürze, 2448 EP | 83 % (10/12), 3,2 min, 0,5 Stürze, 2385 EP |
| Siegel · Zitadelle | 92 % (11/12), 4,5 min, 0,2 Stürze, 3203 EP | 92 % (11/12), 3,7 min, 0,1 Stürze, 2398 EP | 100 % (12/12), 3,5 min, 0,0 Stürze, 2746 EP | 100 % (12/12), 3,5 min, 0,2 Stürze, 2862 EP | 92 % (11/12), 3,4 min, 0,2 Stürze, 2897 EP |
| Siegel · Heiligtum | 100 % (12/12), 4,4 min, 0,0 Stürze, 2358 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 2022 EP | 100 % (12/12), 3,5 min, 0,1 Stürze, 2145 EP | 92 % (11/12), 3,6 min, 0,2 Stürze, 2277 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 2072 EP |
| Siegel · Valtheris | 92 % (11/12), 5,1 min, 0,3 Stürze, 1802 EP | 100 % (12/12), 4,8 min, 0,0 Stürze, 1795 EP | 92 % (11/12), 4,6 min, 0,1 Stürze, 1925 EP | 92 % (11/12), 4,3 min, 0,2 Stürze, 1881 EP | 92 % (11/12), 4,1 min, 0,2 Stürze, 1613 EP |
| Siegel · Wälder | 100 % (12/12), 3,8 min, 0,0 Stürze, 1075 EP | 100 % (12/12), 3,7 min, 0,0 Stürze, 1186 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 1223 EP | 100 % (12/12), 3,2 min, 0,0 Stürze, 1089 EP | 100 % (12/12), 3,3 min, 0,0 Stürze, 1083 EP |
| Spuren · Aschelande | 83 % (10/12), 4,3 min, 0,2 Stürze, 2724 EP | 100 % (12/12), 3,1 min, 0,0 Stürze, 1945 EP | 100 % (12/12), 3,2 min, 0,1 Stürze, 2348 EP | 100 % (12/12), 3,2 min, 0,2 Stürze, 2688 EP | 100 % (12/12), 3,1 min, 0,1 Stürze, 2777 EP |
| Spuren · Zitadelle | 92 % (11/12), 4,3 min, 0,2 Stürze, 3050 EP | 92 % (11/12), 3,2 min, 0,0 Stürze, 2028 EP, 1 fest | 92 % (11/12), 3,5 min, 0,2 Stürze, 2488 EP | 83 % (10/12), 3,6 min, 0,3 Stürze, 2623 EP | 83 % (10/12), 3,8 min, 0,3 Stürze, 2984 EP |
| Spuren · Heiligtum | 100 % (12/12), 4,0 min, 0,1 Stürze, 2109 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1784 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1981 EP | 100 % (12/12), 3,6 min, 0,0 Stürze, 2214 EP | 92 % (11/12), 3,5 min, 0,2 Stürze, 2100 EP |
| Spuren · Valtheris | 92 % (11/12), 5,5 min, 0,1 Stürze, 1640 EP | 92 % (11/12), 4,4 min, 0,1 Stürze, 1454 EP | 92 % (11/12), 4,1 min, 0,1 Stürze, 1540 EP | 100 % (12/12), 4,2 min, 0,1 Stürze, 1710 EP | 100 % (12/12), 4,1 min, 0,2 Stürze, 1726 EP |
| Spuren · Wälder | 100 % (12/12), 3,8 min, 0,0 Stürze, 949 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 991 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1062 EP | 100 % (12/12), 3,3 min, 0,0 Stürze, 1036 EP | 100 % (12/12), 3,4 min, 0,0 Stürze, 1076 EP |

## Bilder

`auftragsarten-hoch.jpg` und `auftragsarten-quer.jpg`: jede Art mittendrin. Neu aufnehmen mit `node e2e/auftragsarten.mjs <ordner>`.

| Mangel | Behoben |
| --- | --- |
| Bei Geleit und Feuer halten stand über dem, was gefährdet ist, weder Name noch Leben | Türkise Leiste mit Namen, immer sichtbar, unter 35 % rot |
| Das „Portal“ am Marktplatz war nur ein Stein | Neben dem Stein steht ein offenes Portal, solange er hält (aus Fassung 39 übernommen) |
| Im Siegelkampf fehlte, wie viele Siegel noch offen sind | „Überlebt – Welle 2 von 3 · Torsiegel 1/3“ |
| Zielorte beim Geleit, getragene Lasten und ein erloschenes Feuer trugen den violetten Ring für „versiegelt“ | Gold oder gar kein Ring |
| Beim Bergen verschwanden verladene Lasten im Karren | Sie liegen sichtbar obenauf; der Karren leuchtet, solange jemand trägt |
| Linns Kisten kamen auf einen Karren | Eigener Schlitten (`cart: { look: 'sled', … }` im Auftragstext) |

## Offen

- `cit_iron` auf `z_ketten`, Startwert 1000, zu zweit: Eine Fähigkeit setzt den Wächter in eine Nische hinter Requisiten (93,5 / 32,0). Der Bot kommt nicht heraus; ein Mensch könnte zurückspringen. Kein Fehler der Auftragsart, sondern der Karte.
