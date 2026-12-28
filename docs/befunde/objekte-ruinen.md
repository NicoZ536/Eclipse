# Objekte: Ruinen, Lager und Kleinteile (O2)

Zweig `claude/objekte-ruinen`, Obergrenze 1240 Credits, je Satz 40.

## Stand nach dem Direktvergleich (28.12.2026)

Von den 56 eingebauten Stücken bleiben **fünf** als Modell, 51 gehen zurück auf den Bauplan. Grundlage: jedes Stück an derselben Stelle im Spiel, Bauplan | sparsame Fassung (höchstens 1,1- bis 1,45-fache Dreiecke) | bisherige Fassung, iPhone quer in hoher Qualität; Grenzfälle zusätzlich in 1600 × 900.

| Bleibt | Bauplan | bisher | jetzt | Warum |
|---|---|---|---|---|
| urn/2 | 336 | 1600 | 436 | offene Mündung von oben erkennbar |
| urn/3 | 312 | 1599 | 401 | Scherben und Ton klar lesbar statt grauer Splitter |
| bones/2 | 580 | 2400 | 754 | Stierschädel mit dunklen Hörnern |
| statue/2 | 1814 | 3596 | 2348 | Speer und Schild bilden eine klare Silhouette |
| altar/0 | 1332 | 3039 | 1737 | Tuch in Gebietsfarbe, Schale als Blickfang |

- **Bauplan klar besser:** crate/1+2, barrel/2+3, bridge_rail/1, rubble/0+1+3, pillar_broken/1–3, coffin/0, statue/1, statue_broken/0–2, stairs/0+1, table/0–2, feast/0, cart/0, woodpile/0, cask/0, bones/0, bones/1, statue_giant/0+1.
- **Gleichwertig, Modell teurer:** crate/0+3, bridge_rail/0, rubble/2, gravestone/1–4, pillar/1+2, coffin/1, well/1, arch/0+1, bookshelf/0+1, altar/1, urn/1, skull_pile/0, candles/0–2.
- Sparsame und bisherige Fassung sind in der Spielansicht nicht zu unterscheiden.
- `well` heißt jetzt `well/0`: Der Eintrag galt sonst auch für well/1, das wieder den eingefallenen Bauplan zeigt.
- Mein früheres Urteil stützte sich vor allem auf die vergrößerte Vorschau und auf die mittlere Dreieckszahl, die das Spiel bei Requisiten nicht benutzt.

Bilder: `objekte-ruinen-vergleich-1.jpg`, `objekte-ruinen-vergleich-2.jpg` (iPhone), `objekte-ruinen-vergleich-pc.jpg`, `objekte-ruinen-bleiben.jpg` (Endstand). Für crate, barrel und bridge_rail gilt das PC-Bild; urn, bones, skull_pile und candles stehen dort nur in Auswahl.

**Zeichenlast** (`rand.mjs`, vier Stellen, vorher = alle 56 Modelle in bisheriger Fassung):

| Karte | Dreiecke vorher | nachher | | Aufrufe vorher | nachher |
|---|---|---|---|---|---|
| Zuflucht | 899.191 | 721.158 | −20 % | 226 | 228 |
| Wald | 722.467 | 685.207 | −5 % | 181 | 182 |
| Valtheris | 672.998 | 579.513 | −14 % | 131 | 130 |

Tests: Typprüfung sauber, 285 Tests grün (tests/modelle, laden, render.leaks). Beim Messen lief ein Start von Valtheris in die Zeitgrenze, während zwei Läufe gleichzeitig rechneten; drei weitere Starts derselben Fassung luden normal.

Die folgenden Abschnitte beschreiben den Weg bis zum Einbau; „eingebaut“ meint dort den damaligen Stand.

## Credits

| Satz | Inhalt | Credits | Stand |
|---|---|---|---|
| set_ru_o01_1 | crate/0, crate/1, crate/3, barrel/2, barrel/3 | 40 | eingebaut |
| set_ru_o02_1 | bridge_rail/0, bridge_rail/1 | 40 | eingebaut |
| set_ru_o03_1 | bones/0–2, skull_pile/0 | 40 | eingebaut |
| set_ru_o04_1 | rubble/0–3, blocks/0 | 40 | Fehlversuch: hohe Türme statt Haufen |
| set_ru_o05_1 | pillar/1, pillar/2, pillar_broken/2 (obelisk/0 verworfen) | 40 | eingebaut |
| set_ru_o06_1 | gravestone/1–4 | 40 | eingebaut |
| set_ru_o07_1 | candles/0–2, urn/1–3 | 40 | eingebaut |
| set_ru_o08_1 | statue/1, statue/2, statue_broken/0 (statue_broken/1 verworfen) | 40 | eingebaut |
| set_ru_o09_1 | statue_giant/0, statue_giant/1 | 40 | eingebaut |
| set_ru_o10_1 | arch/0, arch/1 | 40 | eingebaut |
| set_ru_o11_1 | wall_ruin/0–3 | 40 | Fehlversuch: schmale Türme |
| set_ru_o12_1 | coffin/0–2 | 40 | Fehlversuch: stehen aufrecht |
| set_ru_o13_1 | table/0–2, feast/0 | 40 | eingebaut |
| set_ru_o04_2 | rubble/0–3 | 40 | eingebaut |
| set_ru_o11_2 | wall_ruin/0–3 | 40 | Fehlversuch: sechsmal so lang wie hoch, winzige Steine |
| set_ru_o12_2 | coffin/0, coffin/1 (coffin/2 verworfen: Öffnung nicht erkennbar) | 40 | eingebaut |
| set_ru_o14_1 | pillar_broken/1, pillar_broken/3 (Bogen ganz statt halb, Obelisk ohne Runen: verworfen) | 40 | eingebaut |
| set_ru_o15_1 | bookshelf/0, bookshelf/1 (bookshelf/2 verworfen: ganz schief) | 40 | eingebaut |
| set_ru_o16_1 | altar/0, altar/1, stairs/0, stairs/1 | 40 | eingebaut |
| set_ru_o17_1 | cart/0 (cart/1 und Schlitten verworfen) | 40 | eingebaut |
| set_ru_o18_1 | crate/2 (Zelte verworfen: hinten offen, durchsichtig) | 40 | eingebaut |
| set_ru_o19_1 | house_ruin/0, house_ruin/1 | 40 | verworfen: Dach im Spiel struppig, Bauplan klarer |
| set_ru_o20_1 | tower_ruin/0, tower_ruin/1 | 40 | verworfen: kaum Ruine, Steine verschwimmen |
| set_ru_o21_1 | well/1, woodpile/0, cask/0 (anvil verworfen: glühendes Eisen fehlt) | 40 | eingebaut |
| set_ru_o22_1 | statue_broken/1, statue_broken/2 (Bruchbögen verworfen: Steine in der Durchfahrt) | 40 | eingebaut |

Verbraucht: 1000 von 1240.

## Bestellungen

Keine offen. 240 Credits bleiben als Rest unverbraucht.

## Erfahrungen

- Der Generator stellt die Stücke gern in zwei Reihen hintereinander oder übereinander. Dafür gibt es im Umwandler `crop` (Kasten der GLB in Anteilen).
- In einer Reihe wird alles so hoch wie möglich: Breites und Niedriges wird dabei zum Turm. Solche Stücke „in two rows of two“ oder „one below the other“ bestellen und „tower, vertical shape“ ausschließen.
- Kantiges aus Brettern und Quadern wird mit wenigen Farben klar: `colors` 4–5, `specks` 60–300, `crease` 40, nah 2400–3400 Dreiecke. (Überholt: Das Spiel nutzt bei Requisiten die nahe Stufe.)
- Fassreifen kommen farblich zu nah am Holz: als Kasten mit `metal` festlegen.
- Kerzenwachs: `paint` in warmem Creme mit `surf: plain`, sonst wirkt es wie Stein.
- Wie breit Stücke werden, hängt von der Zahl der Reihen ab: zwei Reihen etwa 2:1, drei etwa 3,5:1, vier etwa 6:1.
- Kerzen: Höhe ohne Flamme angeben (`height`), Flammen auf die gemessenen Spitzen setzen.
- Zu schmale Bögen vertragen `stretch` bis 1,95: Pfeiler und Rundung bekommen dadurch erst die Maße des Bauplans.
- `shift` (neu im Umwandler) setzt ein Teil einzeln um, etwa einen schwebenden Balken (rubble/2).
- Große Gebäude lohnen sich nicht: In der Vorschau schön, aus der Spielkamera ist der Bauplan mit einzelnen Brettern und Quadern klarer.
- `squash` knapp über dem Hals macht aus einer ganzen Statue eine kopflose ohne Loch (statue_giant/1).

## Beim Bauplan

- obelisk/0, obelisk/2: Das neue Stück trägt Runen nur auf einer Seite, die alten wandern leuchtend über alle vier.
- wall_ruin/0–3: zwei Fehlversuche, der Bauplan ist klar und billig.
- tent/0–2: Die neuen sind hinten offen und wehen nicht.
- coffin/2, bookshelf/2, cart/1, sled/0+1: Zustand (offen, umgekippt, leer/beladen) im neuen Stück nicht erkennbar oder nicht zusammenpassend.
- house_ruin/0+1, tower_ruin/0+1: Bretter und Quader großer Bauten gehen bei der erlaubten Dreieckszahl verloren.
- arch_broken/0+1: Die Durchfahrt muss frei bleiben.
- anvil/0–3: Das glühende Eisen gehört zur Schmiede.
- woodpile/1, cask/1, skull_pile/1, gatehouse, fence, hen, easel, boat, blocks, weapon_rack: nicht erzeugt.
- banner, banner_torn, campfire, cage, lamp_line, bunting, laundry, nets, path_sign: Bewegung, Feuer oder dünne Stäbe hängen daran.

## Offen

- feast/0 trägt keine Kerzen mehr (bisher zwei kleine Flammen).

## Prüfung

Insgesamt 56 Stücke eingebaut, alle in der Vorschau von vier Seiten in Wald, Frostkrone und Aschelande. In der Spielansicht (`szene.mjs`, dazu Karten mit vorgegebenem Startwert in Valtheris) gesehen: Stücke aus allen eingebauten Sätzen, darunter Altäre, Sarkophage, Treppen, Königsstatuen, Brunnen und zerbrochene Statuen. Nicht im Spiel gesehen: woodpile/0, cask/0, feast/0. Typprüfung sauber, 260 Tests grün (tests/modelle, laden, render.leaks) mit erzeugter Tabelle.
