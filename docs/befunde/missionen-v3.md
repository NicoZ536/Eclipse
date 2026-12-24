# Missionen V3: Wälder

Zweig `claude/eclipse-v3-waelder`. Vertrag: `docs/MISSIONEN.md`.

## Alle 23 Abschnitte
Umriss = Verlauf des Hauptwegs von oben. Kein Paar teilt Ort **und** Umriss; Aufträge derselben Art im selben Kapitel haben verschiedene Folgen.

| Auftrag | Art | Ort | Umland und Boden | Umriss | Abläufe | Höhepunkt |
|---|---|---|---|---|---|---|
| woods_fog | Spuren, Geschichte | Am Nebelgraben | Wald, quer ein Abgrund | Bogen, dann über die Schlucht | clues, bridge, ally | Der zweite Wegstein lässt einen Riesenbaum als Brücke über den Abgrund stürzen |
| woods_cutters | Befreiung, Geschichte | Im großen Kahlschlag | Stümpfe, Erde, Holzstapel | Hufeisen, sehr weite Plätze | sleepers, lure, winch | Der letzte Käfig hängt am Holzkran |
| woods_hunter | Jagd, Geschichte | Im Rabenhorst | toter Wald, enge Felsgräben | Blitz | lure, falling, duel | Er tritt in seine eigene Falle |
| woods_thorns | Siegel, Geschichte | In der Dornenhecke | Dornen, verderbter Boden | Schnecke nach innen, gerade hinaus | nest, levers, duel | Die Hecke verdorrt und gibt einen geraden Fluchtweg frei |
| woods_stag | Boss | Auf der Geweihlichtung | bleicher Hain, Prozessionsweg | Geweih: ein Stamm, zwei Stangen | – | Links schützt der Wald, rechts macht er stark |
| woods_letters | Spuren | Im Kiesbett des Totenbachs | der Bach ist der Weg | Schlangenlinie im Wasser | ally, sleepers, runner | Der Biberdamm bricht, die Welle spült die Verfolger weg |
| woods_herbs | Geleit | Im alten Klostergarten | Mauern, rechteckige Höfe | Kreuzgang: hinunter, unten herum, wieder hinauf | sleepers, nest, clues | Maera wirft Schlafkraut in die Luft, alle Gegner gähnen mit |
| woods_wagon | Befreiung | An der Furt | breiter Fluss, Insel | über zwei Flussarme | runner, bridge, duel | Die Zollbrücke kracht über den Fluss, das Maultier galoppiert durch die Gegner |
| woods_flour | Bergung | An der Mühle am Totenbach | Karrenweg am Mühlbach, Teich | sanfte Welle zum Mühlhof | winch, nest, lure | Mehlstaub in der Scheune brennt mit einer Stichflamme ab |
| woods_scouts | Befreiung | Auf dem alten Grenzwall | Grat, beidseits Abgrund, Türme | gerade Kante | levers, falling, ally | Auf die Signalfeuer antwortet der Nachbarturm mit Pfeilen |
| woods_graves | Feuer halten | Auf dem Friedhof am Hang | Grabreihen, Gitter, Terrassen | drei Stufen hangauf | sleepers, clues, nest | Drei Grabhügel brechen auf, während das Feuer brennt |
| woods_roots | Siegel | An der kranken Quelle | Faulbruch, Bach in der Mitte | Zickzack über den Bach | falling, nest, winch | Das alte Wehr spült die letzte Wurzel frei |
| woods_greymaw | Jagd | Auf den Winterweiden | offene Felder, Zäune, Scheune | weite Koppeln | bridge, lure, duel | Sie bricht durch die Scheunenwand; am Ende rennt eine Schafherde sie um |
| woods_piper | Jagd | Im Moor mit den Stegen | schwarzes Wasser, Inseln | Haken über Stege | clues, sleepers, nest | Drei Nebelfrauen singen, nur eine ist echt |
| valtheris_carpenters | Befreiung | Am Floßplatz | Seeufer, Stege, Balkenlager | vom Ufer hinaus auf den See | winch, levers, ally | Der Käfig schwebt am Kran über dem See |
| valtheris_honey | Spuren | Im Obsthof des Imkers | Baumreihen, Hecken, Bienenkörbe | rechtwinklige Schlange | runner, clues, swarm | Umgestoßene Bienenkörbe: Der Schwarm jagt von Gegner zu Gegner |
| valtheris_ambush | Siegel | An der Straße der Neuen | gepflasterte Straße, Lager | Z | sleepers, lure, falling | Die neuen Leute kommen den Helden mit Fackeln entgegen |
| valtheris_post | Spuren | Am Rand der Klamm | Rundweg um einen Abgrund | offenes C | falling, sleepers, winch | Die Postkutsche hängt über der Klamm und muss hochgekurbelt werden |
| valtheris_poacher | Jagd | In den Wolfshöhlen | Fels, runde Kammern | verschlungene Höhlen | ally, sleepers, duel | Der Wilderer schläft in seiner Höhle; am Ende beißen ihn seine Hunde |
| sanctum_resin | Spuren | Im hohlen Riesen | Ring um einen Riesenstamm | Ring, zuletzt hinein | nest, clues, duel | Im hohlen Stamm tropft Harz, die Gegner kleben fest |
| sanctum_mushrooms | Befreiung | Im Pilzgrund | leuchtende Pilze, Moos | verschachtelte Mulden | clues, sleepers, spores | Schlafpilze schläfern jeden Gegner ein, der hineinläuft |
| ash_colliers | Befreiung | Auf dem Köhlerplatz | Asche, Meiler, verkohlte Bäume | Zacken von Meiler zu Meiler | levers, falling, nest | Die Köhler reißen den letzten Meiler auf, die Glut fegt über den Platz |
| cit_forest | Siegel | Wo der Wald zerbricht | Schollen im Abgrund | eckige Schollen | bridge, nest, duel | Jeder geschlossene Riss hebt eine Scholle aus der Tiefe |
## Bilder
![Kartenbogen: 23 Umrisse mit Hauptweg](missionen-v3-karten.jpg)

S = Start, 1 bis 3 = Ziele, E = Ende, B = Boss. Blau ist Wasser. Erzeugt mit `node e2e/missionen.mjs`.

![Spielansicht: ein Platz je Auftrag](missionen-v3-spiel.jpg)

Echter Browser, Qualität „mittel“, 852×393. Ein einzelnes Bild: `node src/render/dev/shot.mjs ziel --real --quest woods_fog --q medium --size 852x393 110,90:1.2`.

## Neu gebaut
- **23 Orte** in `src/sim/world/gen/regions/woods_places/`: Umland, Weg, Plätze und Wahrzeichen sind je Auftrag von Hand gesetzt, nichts wird gedreht oder gespiegelt. Jeder Weg führt nur nach vorn, das Heimportal steht am letzten Ziel.
- **Zwei eigene Abläufe:** `swarm` (Bienenkörbe umstoßen, der Schwarm jagt von Gegner zu Gegner) und `spores` (Schlafpilze schläfern ein, wer hineinläuft).
- **23 Höhepunkte** in `src/data/quests/moments/woods.ts`, Texte (`why`, `goal`, `found`, `then`, `won`) passend zu Ort und Ablauf.
- **Sperre `giant`:** Ein Riesenbaum steht am Rand der Kluft und stürzt als Brücke hinüber.

## Geprüft
| Was | Ergebnis |
|---|---|
| Kartenregeln (`e2e/missionen.mjs`, `tests/missions.shape.test.ts`) | alle 23 Karten ohne Verstoß |
| Bot allein mit der Übung eines durchschnittlichen Spielers, fünf Startwerte (`tests/missions.play.ts`) | 115 von 115 Läufen gewonnen, kein Hängenbleiben |
| Bot zu viert, Startwert 303 | 23 von 23 gewonnen, kein Sturz, höchstens 20 Gegner zugleich, Rechenzeit je Schritt bis 0,38 ms |
| Dauer, umgerechnet auf einen Menschen (`tests/human.ts`) | Tabelle unten |
| Browser, alle 23 Orte | keine Fehler, höchstens rund 50 Drawcalls und 144 000 Dreiecke (Grenze 150 und 250 000) |
| Spiel mit Oberfläche | hoch 393×852 (`woods_fog`), quer 852×393 (`woods_cutters`, `woods_piper`) |
| Abläufe im Bild | Baumsturz, Bienen, Schlafpilze, Käfig am Kran, drei Nebelfrauen |
| Laden (`e2e/leitung.mjs`): Titel, Zuflucht, Wald | geht, auch ohne Kartenhelfer und mit abgerissenen Abrufen |
| Nichts steckt ineinander (`tests/world.overlap.test.ts`) | bestanden |

### Dauer in Minuten
Mittel aus fünf Läufen, umgerechnet, mit Grundausrüstung statt Fundstücken.

| Aufträge | Mittel je Auftrag | Ziel |
|---|---|---|
| Geschichte: hunter, fog, thorns, cutters | 6,5 · 7,1 · 7,2 · 7,8 | 8 bis 12 |
| Boss: stag | 7,1 | wie Geschichte |
| Frei, im Ziel: scouts, letters, herbs, wagon, flour, piper, carpenters, poacher, roots, graves, ambush, post, mushrooms | 6,0 bis 8,9 | 6 bis 9 |
| Frei, zu kurz: greymaw | 5,4 | 6 bis 9 |
| Frei, zu lang: honey, resin, colliers, cit_forest | 10,0 · 11,0 · 11,6 · 14,3 | 6 bis 9 |

Geprüft wurde im Emulator und mit dem Bot, nicht auf einem echten iPhone und nicht von Menschen.

## Fehler außerhalb der Wälder, hier behoben
- **Kartenrand ohne Schnee:** Gewürfelte Spielarten (0 bis 999) galten ab 60 als „aufgetaut“. Der Rand jeder Karte verlor dadurch Eis und wurde doppelt gebaut. `THAWED` liegt jetzt bei 1020, und V9 lässt es nur noch für Vereistes gelten.
- **Dinge der Abläufe steckten in Bäumen:** Sie zählen beim Auseinanderrücken jetzt mit (Änderung aus V5 übernommen).
- **Lorenstoß unsichtbar:** `ore_cart` sendete einen Effekt, der nur ein Ausholen kennt. Jetzt `gate_slam` (Fassung aus V6).
- **Auftragswahl:** Die Art des Hauptauftrags steht in der Liste nie vorn (`src/meta/chapters.ts`).
- **Kluft unter Zugbrücke und Riesenbaum:** war ein violettes Rechteck, jetzt dunkel und beim Baum mit gezackter Kante.
- **Titel zu schwer:** Mit den Karten aller fünf Gebiete lud der Titel 1.596 statt höchstens 1.500 kB. Der Kartenbau kommt jetzt nur noch aus dem Helfer (`src/sim/world/maker.ts`), der Titel wiegt 1.450 kB. Fällt der Helfer aus, holt der Browser den Kartenbau nach.
- **Helfer zu schwer:** Gespräche der Bewohner und Höhepunkte fallen dort weg. Karten 453 auf 403 kB, Requisiten 741 auf 691 kB. Ein neuer Test vergleicht die Karten des gebauten Helfers mit denen des Spielservers.
- **Zitadelle:** acht zu lange Begründungen durch die gekürzten Fassungen aus V7 ersetzt.

## Geänderte Erwartungen in Tests
- `missions.shape`, `world.quests`: Fußspuren sind nur ein Bild am Boden und zählen nicht als Ziel; frühere Schauplätze ohne Auftrag müssen nicht mehr gebraucht werden.
- `quests.escort.stop`, `world.quests.kinds`, `chapters.guide*`: Wo nur Weg oder Wellenzeile geprüft wird, sind die Abläufe ausgeschaltet.
- `meta.chapters23`: Je Etappe genau ein Rückweg in ein früheres Gebiet.
- `render.fx`: Requisiten der Abläufe als Namen eingetragen, die keine Zonen sind.
- `world.valtheris`: Was sich berühren darf, steht jetzt nur noch in `gen/mingle`; gezählt wird, was man sieht.
- `ash.missions`, `ai.boss.sea`: Der Lorentest hält den Helden am Leben, weil er nur die Lore prüft. Den Felsen im Bosstest fehlte die Spielart.
- Prüfbot (`tests/world.bot.ts`): Beim Schleichen hielt er sich für festgeklemmt und wackelte endlos (`woods_piper`, ein Startwert). Sein Freiwackeln endet jetzt nach vier Sekunden.

## Offen
- **Vier Rückkehr-Aufträge zu lang** (`valtheris_honey`, `sanctum_resin`, `ash_colliers`, `cit_forest`). Die Wege sind nicht länger als bei den anderen. Die Zeit entsteht im Kampf, nachgesehen an `cit_forest`: Auf den hohen Leveln wächst das Gegnerleben, der Bot trägt aber nur Grundausrüstung. Bitte in V9 mit Ausrüstung aus einem Spielstand messen (`KIT=stand`), bevor an den Karten gekürzt wird.
- **Geschichte etwas zu kurz:** 6,5 bis 7,8 statt 8 bis 12 min. Bitte mit Menschen messen, bevor verlängert wird.
- **CI auf GitHub:** Die Läufe warten dort seit Stunden auf freie Rechner. Maßgeblich ist der Lauf zum letzten Commit dieses Zweigs.
- **Bedarf an V2:** Ein eigenes `call` erscheint bei `ally` und `runner` doppelt; in den Wäldern bleibt es dort weg.
- **Bedarf an V2:** `falling` kennt kein eigenes Element und keinen eigenen Einschlag; Glut und Steine sehen im Aufprall gleich aus.
