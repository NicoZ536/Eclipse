# Einzelstücke und Sets im Kampf

Gemessen mit Bots (`tests/loot.trial.bench.ts`): gewachsener Held aus der Laufbahn, überall Episches seines Levels auf +3, dazu das Stück mit und ohne seine Wirkung. Zwei Bosse passend zum Fundort (Level 11, 15, 19 oder 25) und ein Auftrag des Gebiets, Mittel über alle Klassen, die das Stück tragen. Schaden zählt den Helden und seine Beschworenen. „±“ ist der Standardfehler. Zähigkeit: wie viel weniger Leben er gegen die Bosse je Sekunde verliert, nur grob (±10 bis 50).

„Jetzt“ steht nur bei angeglichenen Stücken. Werte unter etwa 3 % gegen Bosse und 8 % im Auftrag sind vom Zufall nicht zu trennen. Stücke, die Sprint, Block, Parade, Trank oder wenig Leben brauchen, spielt der Bot nicht aus.

| Stück | Bestand | Bosse, % | Auftrag, % | Zähigkeit, % | Bosse jetzt | Auftrag jetzt | Zähigkeit jetzt |
|---|---|---|---|---|---|---|---|
| Königsbrecher | alt | +30 ± 1 | +13 ± 3 | −1 | – | – | – |
| Nadel und Faden | neu | +37 ± 2 | +9 ± 4 | +10 | +21 ± 2 | +10 ± 4 | +7 |
| Das letzte Glied (mythisch) | neu | +23 ± 1 | +14 ± 4 | +8 | +17 ± 1 | +11 ± 3 | +8 |
| Haube des Richters | neu | +21 ± 1 | +6 ± 4 | +6 | +17 ± 1 | +11 ± 3 | +5 |
| Halbe Finsternis (Set) | neu | +18 ± 1 | +18 ± 3 | +1 | +15 ± 1 | +11 ± 3 | +4 |
| Horizont | neu | +12 ± 2 | +14 ± 8 | −6 | – | – | – |
| Echoklinge | alt | +16 ± 1 | +9 ± 2 | −1 | – | – | – |
| Zweiter Mond | neu | +2 ± 2 | +20 ± 5 | −1 | – | – | – |
| Stimme der Tiefe (mythisch) | neu | +7 ± 1 | +15 ± 3 | +2 | – | – | – |
| Sturmkrone | alt | +13 ± 1 | +9 ± 4 | +7 | – | – | – |
| Stille Robe | neu | +14 ± 1 | +7 ± 3 | +2 | – | – | – |
| Stab der Flut | neu | +15 ± 1 | +6 ± 7 | +20 | – | – | – |
| Hohler Stern | neu | +12 ± 2 | +7 ± 9 | −4 | – | – | – |
| Geliehene Hände | neu | +9 ± 1 | +9 ± 3 | −7 | – | – | – |
| Geflickter Himmel | neu | +9 ± 1 | +9 ± 4 | 0 | – | – | – |
| Gebete der Ertrunkenen (Set) | neu | +19 ± 1 | +12 ± 2 | +10 | +13 ± 1 | +4 ± 3 | +2 |
| Entzündete Krone | neu | +8 ± 2 | +9 ± 10 | −2 | – | – | – |
| Uhrwerk des Himmels | neu | +5 ± 2 | +12 ± 7 | +7 | – | – | – |
| Mondlose Jagd (Set) | alt | +8 ± 1 | +9 ± 3 | +5 | – | – | – |
| Zwei Schatten, ein Licht (mythisch) | neu | +11 ± 1 | +6 ± 4 | +15 | – | – | – |
| Kette des Aschefürsten (Set) | neu | +6 ± 1 | +10 ± 4 | +2 | – | – | – |
| Totengeläut | neu | +8 ± 2 | +8 ± 8 | −17 | – | – | – |
| Der Einsatz | neu | +9 ± 1 | +7 ± 3 | +21 | – | – | – |
| Zwillingsschicksal | alt | +10 ± 1 | +6 ± 3 | −3 | – | – | – |
| Auge der Eclipse | alt | +8 ± 1 | +7 ± 4 | +11 | – | – | – |
| Der lange Marsch | neu | +7 ± 1 | +8 ± 3 | −5 | – | – | – |
| Herz des gefallenen Königs | alt | +6 ± 1 | +8 ± 3 | −1 | – | – | – |
| Der Hunger | alt | +1 ± 1 | +13 ± 3 | −6 | – | – | – |
| Schleier der tausend Schatten | alt | +5 ± 1 | +8 ± 3 | −2 | – | – | – |
| Das offene Auge | neu | +7 ± 1 | +5 ± 5 | −2 | – | – | – |
| Schleppe der Ertrunkenen | neu | +6 ± 1 | +5 ± 3 | −2 | – | – | – |
| Stiefel der namenlosen Straße | alt | +5 ± 1 | +6 ± 3 | −6 | – | – | – |
| Schlackenhände | neu | +8 ± 1 | +3 ± 5 | +2 | – | – | – |
| Sternenschritte | neu | +2 ± 1 | +9 ± 6 | +6 | – | – | – |
| Fährmannsstab | neu | +3 ± 1 | −1 ± 6 | +8 | +4 ± 1 | +6 ± 3 | +16 |
| Das letzte Wort | neu | +8 ± 2 | +2 ± 4 | −20 | – | – | – |
| Totengräberzunft (Set) | neu | +1 ± 1 | 0 ± 3 | +2 | 0 ± 1 | +10 ± 2 | +2 |
| Glutschwur | alt | 0 ± 1 | +9 ± 3 | +8 | – | – | – |
| Handschuhe des Gauklers | neu | +1 ± 1 | +8 ± 2 | +8 | – | – | – |
| Ambosslied | neu | +7 ± 2 | +2 ± 7 | −4 | – | – | – |
| Straße ohne Ende (Set) | neu | +2 ± 1 | +7 ± 3 | 0 | – | – | – |
| Wurzelgriff | neu | +1 ± 1 | +7 ± 7 | −4 | – | – | – |
| Schwarze Sonne (mythisch) | neu | +10 ± 1 | −2 ± 4 | +3 | – | – | – |
| Hasensprung | neu | +1 ± 1 | +7 ± 4 | 0 | – | – | – |
| Ungeschriebener Name | neu | −1 ± 2 | +9 ± 4 | −1 | – | – | – |
| Trommel der Ahnen | neu | +5 ± 2 | +3 ± 6 | +2 | – | – | – |
| Leeres Medaillon | neu | +3 ± 1 | +5 ± 2 | 0 | – | – | – |
| Stimmen unter der Asche (Set) | alt | +4 ± 1 | +3 ± 3 | +2 | – | – | – |
| Leerenherz (mythisch) | alt | +1 ± 1 | +6 ± 3 | −5 | – | – | – |
| Kette des Fürsten | neu | 0 ± 1 | +2 ± 5 | −3 | +1 ± 1 | +6 ± 4 | 0 |
| Die Ungebrochene Sonne (mythisch) | alt | −1 ± 1 | +7 ± 3 | +6 | – | – | – |
| Brombeerpanzer | neu | +1 ± 1 | −1 ± 4 | +4 | +4 ± 1 | +2 ± 3 | +5 |
| Lange Schuld | neu | +2 ± 2 | −5 ± 8 | +5 | +4 ± 1 | +2 ± 7 | −3 |
| Glutschurz | neu | +1 ± 1 | 0 ± 5 | +7 | +1 ± 1 | +5 ± 4 | +7 |
| Chor der Gräber | alt | 0 ± 1 | +5 ± 3 | −4 | – | – | – |
| Aschekranz | neu | 0 ± 1 | +1 ± 4 | −2 | +1 ± 1 | +4 ± 4 | +2 |
| Eichenschwur | neu | 0 ± 2 | +5 ± 3 | −6 | – | – | – |
| Wacht am Königstor (Set) | neu | +1 ± 1 | +4 ± 4 | +6 | – | – | – |
| Eid der Letzten Mauer (Set) | alt | −1 ± 1 | +6 ± 3 | +22 | – | – | – |
| Herz des Ofens | neu | +5 ± 1 | −1 ± 6 | −3 | – | – | – |
| Griff des letzten Winters | alt | +1 ± 1 | +2 ± 3 | +3 | – | – | – |
| Der Erste Schatten (mythisch) | alt | +1 ± 1 | +2 ± 7 | 0 | – | – | – |
| Perlenmantel | neu | −1 ± 1 | +4 ± 3 | +32 | – | – | – |
| Letzte Kohle | neu | 0 ± 1 | +3 ± 4 | +3 | 0 ± 1 | +2 ± 3 | +2 |
| Giftregister | neu | −1 ± 2 | +2 ± 3 | −8 | – | – | – |
| Rauchspiegel | neu | +2 ± 3 | −1 ± 5 | +10 | – | – | – |
| Geborgte Stunde | neu | +7 ± 2 | −6 ± 14 | +14 | – | – | – |
| Gefrorene Träne | neu | −1 ± 1 | 0 ± 3 | 0 | 0 ± 1 | 0 ± 2 | +7 |
| Die Letzte Wache | alt | −1 ± 1 | +1 ± 3 | −1 | – | – | – |
| Rücken an Rücken (Set) | neu | 0 ± 1 | −1 ± 3 | +31 | – | – | – |
| Flutkrone | neu | 0 ± 1 | +1 ± 3 | −1 | 0 ± 1 | 0 ± 2 | −4 |
| Pestfaden | alt | −1 ± 1 | 0 ± 2 | −5 | – | – | – |
| Last des Steinernen Pilgers | alt | 0 ± 1 | −1 ± 3 | −2 | – | – | – |
| Grabgänger | neu | 0 ± 1 | 0 ± 3 | −5 | +1 ± 1 | −2 ± 3 | −4 |
| Das halbe Tor | neu | 0 ± 1 | −1 ± 6 | +10 | – | – | – |
| Das Weiße Herz (mythisch) | neu | 0 ± 1 | −1 ± 3 | +50 | – | – | – |
| Blutmondsiegel | alt | 0 ± 1 | −2 ± 3 | −1 | – | – | – |
| Spiegelbollwerk | alt | −1 ± 1 | −1 ± 2 | −2 | – | – | – |
| Seelenanker | alt | 0 ± 1 | −2 ± 3 | −1 | – | – | – |
| Laterne der Namen | neu | +1 ± 2 | −6 ± 3 | −5 | – | – | – |
| Fährte des Weißen Hirsches (Set) | neu | −2 ± 1 | −4 ± 5 | 0 | – | – | – |
| Versprechen des Königs (mythisch) | neu | 0 ± 1 | −6 ± 4 | +5 | – | – | – |
| Krone des Weißen Hirsches | neu | −1 ± 1 | −8 ± 3 | −2 | – | – | – |
| Lebende Rinde | neu | 0 ± 1 | +3 ± 8 | +114 | −2 ± 2 | −10 ± 7 | +18 |
