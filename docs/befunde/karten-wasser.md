# Karten am Wasser: Versunkenes Heiligtum und Nebelmeer (K3)

Zweig `claude/karten-wasser`. Auftrag: `karten-auftrag.md`. Maßstab ist die Spielansicht auf dem iPhone quer (852 × 393).

## Was vorher auffiel (alle 48 Auftragskarten, jeder Raum in Spielansicht)
1. Die Räume waren gut gedacht, aber am Rand eingerichtet: Bei 12–17 m Halbmesser zeigt das Handy nur 13 m zur Seite, 9 m nach hinten und 7 m nach vorn. Zu sehen war vor allem leeres Pflaster.
2. Kanten am Wasser waren ausgefranst: Der Boden verwirft jede Grenze um bis zu 1,3 m. Für Sand ist das richtig, für Kai, Steg und Deck falsch.
3. Fast alles Wasser im Raum war flach und begehbar. Es gab keine Tiefe, keine Engstelle und keinen Damm.
4. Im Nebelmeer zog sich die Platte der Flut als goldene Zickzacklinie durchs offene Wasser.

## Gemeinsame Mittel (nur `sanctum` und `mistsea`, sonst bleibt alles gleich)
| Was | Wo |
|---|---|
| Kaimauer am tiefen Wasser, Deckbalken mit Pfählen an Holz, flache Schwelle um Becken im Pflaster, Randbohle an Holz auf Land | neu: `render/environment/borders/quay.ts`, eingehängt in `borders.ts`, `borders/water.ts` |
| Wasserlinie und Holzkante ohne Verwerfung | `render/environment/ground.ts` (`builtEdges`, `crisp`) |
| Rand der Flutplatte taucht über 3 m sanft ab, die goldene Zickzacklinie ist weg | `render/environment/liquids.ts` (`tideSheet`) |
| Bildmaße, gemauerte Becken, Moos in Fugen | `gen/regions/sanctum_own.ts` (`view`, `pane`, `basin`, `mossy`) |
| Kurzschrift für Räume: Böden, Becken und Dinge als kurze Texte in Bildmaßen (rechts, hinten) | neu: `gen/regions/wasser_kit.ts` (`ground`, `things`), `yard` in `sanctum_own.ts`, `spot` in `mistsea_kit.ts` |

`ground` sorgt selbst dafür, dass tiefes Wasser Laufwegen und der Mitte ausweicht und nie kleiner als 2,7 m halb wird. Bleibt zu wenig davon übrig, entfällt das Becken.

Alle Stücke liegen auf der Linie, an der man ohnehin anstößt; die Schwellen im Raum sind höchstens 8 cm hoch. Keine neuen Materialien.

## Fertige Karten

### `sanctum_sluices` Auf der Schleusentreppe
Vom Hafenbecken Kammer um Kammer den Hang hinauf, immer geradeaus im Bild; zwischen den Kammern Bögen mit Ketten.
| Raum | Der Ort in einem Satz | Kampf |
|---|---|---|
| Unterwasser der Schleuse | Alter Hafen mit zwei Becken, Kahn und Lastkran | Start, ruhig |
| Vorbecken | Links das volle Becken, rechts ein zerbrochener Kahn im Flachen | Damm in der Mitte |
| Erste Kammer | Zwei Wasserräder drehen sich in ihren Becken und heben das Tor | Ziel zwischen Becken und Wand |
| Wehr der Fischer | Vier Becken, dazwischen nur Bretter | Kreuz aus Stegen, kein Ausweichen zur Seite |
| Zweite Kammer | Überflutete Säulen und die Pegelsäule | Flut im Takt, Podeste |
| Oberes Wehr | Rast am Becken mit Zelt und Geländer | Lager |
| Großes Schleusentor | Zwei Riesenräder in ihren Becken, dahinter Ketten | breite Bühne, die Welle kommt von hinten |
| Hütte des Wärters | Pfahlhaus mit eigenem Anleger | Schatz |

![Schleusentreppe vorher und nachher](karten-wasser-schleusen.jpg)

Bot allein, vorher → nachher (Startwerte 1 und 2): 7,4 → 6,9 min und 4,7 → 4,3 min; längste Strecke ohne Ereignis 66 → 33 m und 54 → 46 m. Je Spielansicht 27–35 Zeichenaufrufe und höchstens 171.000 Dreiecke (vorher 26–32 und 140.000).

### Alle übrigen Auftragskarten: 33 im Heiligtum, 15 im Nebelmeer
Jeder Raum in einem Satz: [`karten-wasser-raeume.md`](karten-wasser-raeume.md). Jeder Raum hat jetzt eine Sache, die ihn erklärt, und sie steht dort, wo das Handy sie zeigt: hinten in der Mitte oder seitlich bis 9 m.

**Heiligtum** (links vorher, rechts nachher): Kehre des Blinden Königs, Hof der Wachablösung, Insel der Hellen Glocke, Gang der Seepocken, Becken der Schläfer, Laderaum
![Heiligtum, erster Bogen](karten-wasser-heiligtum1.jpg)
Saal der Seestücke, Anleger der Fähre, Große Salzpfanne, Rosenrondell, Speisesaal der Priester, Kammer der Gefrorenen
![Heiligtum, zweiter Bogen](karten-wasser-heiligtum2.jpg)
**Nebelmeer**: Die blaue Kammer, Kran über der Kielgrube, Feuerstelle über dem Meer, Das erste Dillbeet, Der große Muschelhügel, Die Reihe der fünf Gesichter
![Nebelmeer](karten-wasser-nebelmeer.jpg)

### Spielen mit den Robotern (Minuten, Startwert 1; ✗ = verloren; gemessen vor den neuen Gegnerplätzen des Hauptzweigs)
Im Schnitt über alle 49 Karten: allein 5,5 → 5,4 min, zu viert 3,1 → 3,2 min. Je Lauf spielt der Bot ohne Unterbrechung durch, hängen geblieben ist keiner.

<details><summary>Alle Karten</summary>

| Karte | allein vorher | nachher | zu viert vorher | nachher |
|---|---|---|---|---|
| `ash_corals` | 6,9 | 8,1 | 2,6 | 2,4 |
| `ash_netman` | 5,2 | 5,3 | 2,2 | 2,0 |
| `cit_divers` | 4,6 | 4,8 | 3,4 | 3,2 |
| `sanctum_altars` | 5,1 | 4,3 | 2,2 | 2,4 |
| `sanctum_bells` | 4,7 | 4,6 | 2,4 ✗ | 2,8 |
| `sanctum_blackwater` | 6,7 | 7,8 | 2,2 | 2,2 |
| `sanctum_blankets` | 7,4 | 6,9 | 3,1 | 3,1 |
| `sanctum_boat` | 5,4 | 7,7 | 2,7 | 2,9 |
| `sanctum_brother` | 4,3 | 3,5 | 3,1 | 3,0 |
| `sanctum_cook` | 2,2 | 2,4 | 1,3 | 1,8 |
| `sanctum_copper` | 6,2 | 6,1 | 3,7 | 3,7 |
| `sanctum_crystals` | 4,5 | 3,8 | 2,8 | 2,9 |
| `sanctum_ferryman` | 2,1 | 2,3 | 1,9 | 1,7 |
| `sanctum_fishers` | 3,0 | 3,2 | 2,4 | 2,5 |
| `sanctum_liar` | 4,9 | 7,0 | 1,8 | 1,7 |
| `sanctum_notebooks` | 7,7 | 8,8 | 3,4 | 3,7 |
| `sanctum_oracle` | 4,3 | 4,1 | 3,8 | 4,2 |
| `sanctum_organ` | 2,0 | 3,4 | 2,3 | 2,5 |
| `sanctum_painters` | 5,5 | 5,1 | 2,8 | 2,8 |
| `sanctum_pearls` | 7,0 | 6,9 | 2,9 | 2,6 |
| `sanctum_pilgrims` | 4,1 | 4,0 | 3,5 | 2,9 |
| `sanctum_priest` | 4,2 | 2,7 | 2,4 | 1,9 |
| `sanctum_salt` | 6,3 | 6,1 | 2,6 | 2,8 |
| `sanctum_seamarks` | 3,8 | 3,6 | 2,7 | 2,6 |
| `sanctum_shell` | 3,6 | 3,1 | 1,6 | 1,8 |
| `sanctum_sluices` | 5,1 | 5,0 | 3,4 | 3,6 |
| `sanctum_stars` | 5,7 | 5,3 | 2,2 | 2,4 |
| `sanctum_talla` | 5,1 | 4,3 | 2,9 | 2,6 |
| `sanctum_visit` | 3,6 | 3,8 | 2,8 | 2,9 |
| `sanctum_water` | 7,6 | 8,0 | 3,1 | 3,8 |
| `sanctum_wedding` | 3,0 | 3,0 | 2,3 | 2,3 |
| `sanctum_wells` | 6,5 | 7,6 | 2,7 | 3,3 |
| `sands_polishing` | 9,3 | 8,5 | 4,0 | 3,9 |
| `sea_amber` | 11,0 | 8,7 | 4,2 | 3,5 |
| `sea_beacon` | 8,0 | 8,0 | 4,1 | 4,2 |
| `sea_bells` | 5,7 | 5,2 | 4,5 | 4,6 |
| `sea_bottles` | 3,4 | 3,1 | 2,9 | 2,8 |
| `sea_charts` | 5,0 | 5,5 ✗ | 4,6 | 4,8 |
| `sea_crab` | 5,3 | 4,6 | 2,4 | 2,7 |
| `sea_dark` | 7,9 | 8,0 | 3,7 | 4,5 |
| `sea_dill` | 9,5 | 8,5 | 3,6 | 3,6 |
| `sea_families` | 2,9 | 3,1 | 2,9 | 2,9 |
| `sea_hearts` | 7,2 | 5,9 | 4,2 | 4,2 |
| `sea_keel` | 5,3 | 5,5 | 5,5 | 6,0 |
| `sea_lures` | 3,8 | 3,5 | 3,5 | 3,3 |
| `sea_nephews` | 3,7 | 3,8 | 3,4 | 3,5 |
| `sea_net` | 8,8 | 8,1 | 3,9 | 4,0 |
| `sea_pilot` | 6,9 | 6,8 | 4,4 | 4,7 |
| `sea_runa` | 7,6 | 7,4 | 5,8 | 5,8 |

</details>

Ein einzelner Lauf schwankt stark. Auffällige Karten habe ich deshalb allein mit weiteren Startwerten gespielt und nachgebessert, wo es wirklich schwerer geworden war:
| Karte | Startwerte | Befund | Maßnahme |
|---|---|---|---|
| `sands_polishing` | 1–6 | 2 Niederlagen, vorher keine | Riff und Muscheln an den Rand, tiefes Becken am Ende flach: 6 von 6 Siegen, Ø 7,7 min (vorher 7,5) |
| `sea_dark` | 1–6 | 1 Niederlage, vorher keine | je ein Abgrund weniger in zwei Kampfräumen: 6 von 6 Siegen, Ø 6,7 min wie vorher |
| `sanctum_wells` | 1–6 | 1 Niederlage, vorher keine | Brunnenbecken an den Rand: 6 von 6 Siegen, Ø 5,0 min (vorher 4,4) |
| `sanctum_shell` | 1–6 | mit den neuen Gegnerplätzen des Hauptzweigs 1 Niederlage | tiefe Löcher im Schlussraum flach: 6 von 6 Siegen |
| `sea_keel` | 1–6 | mit den neuen Gegnerplätzen kam ein Ertrunkener dem Helden auf dem kippenden Deck zu nah | Deck freigeräumt: 6 von 6 Siegen |
| `sea_charts` | 1–6 | 2 Niederlagen wie vorher | keine, der Schlusskampf ist allein schon immer knapp |
| `sanctum_boat`, `sanctum_liar`, `sanctum_organ` | 1–4 | Zeiten mal kürzer, mal länger, alles gewonnen | keine |

### Türen-Kapitel im Heiligtum (`doors_bath`, `doors_boathouse`, `doors_stove`, `doors_couriers`)
Flutbecken, Strudelloch, Zwischen den Booten, Badeofen, Halle der langen Zapfen (links vorher, rechts nachher):
![Türen vorher und nachher](karten-wasser-tueren.jpg)

Gespielt gegen den Hauptzweig (mit den neuen Gegnerplätzen). Zu viert (Startwert 1): Bad 7,1 → 7,0, Bootshaus 7,8 → 6,3, Ofen 4,1 → 4,2, Boten 3,8 → 3,6 min.
| Karte | Siege allein vorher | nachher | Startwerte |
|---|---|---|---|
| `doors_bath` | 3 von 3 | 3 von 3 | 1–3 |
| `doors_couriers` | 3 von 3 | 3 von 3 | 1–3 |
| `doors_boathouse` | 13 von 14 | 12 von 14 | 1–14 |
| `doors_stove` | 9 von 14 | 13 von 14 | 1–14 |

Lehre daraus: Entscheidend ist, wo die Zielmarke steht. Rückt sie zu nah an die Mitte, fehlt dem Helden hinter dem Ziel der Platz zum Ausweichen.

### Zweiter Durchgang: Räume mit offener Mitte
Hinweis des Leads nach der ersten Abnahme: mutiger formen, Tiefe in die Mitte. 41 Räume haben jetzt ein tiefes Becken oder einen Abgrund in der Mitte, fast immer mit einem eigenen großen Wahrzeichen darin. Der Weg führt außen herum. Liste in `karten-wasser-raeume.md`, Kurzschrift: Form `c`, z. B. `Bc 0 0 3 2.8` (setzt auch `core`).

Die Figur im Becken stellt nur das Kamerawerkzeug dorthin. Gang der Seepocken, Oberer Ring, Großer Prospekt, Beinhaus, Terrasse der Wartenden, Feld der Blaslöcher, Die nassen Stufen, Die Netzflicker:
![Offene Mitte, vorher und nachher](karten-wasser-mitte.jpg)

Gespielt auf den 41 Karten gegen den Hauptzweig d4042dc6: allein (Startwerte 1 und 2) 80 → 78 von 82 Siegen bei Ø 5,4 min vorher und nachher; zu viert 41 von 41 Siegen. Verloren gingen nachher `doors_boathouse` (zweimal), `cit_divers` und `sea_nephews` (je einmal), vorher `ash_corals` und `ash_netman`.

In 17 dieser Räume liegt der Zielpunkt genau in der Raummitte. Dort sitzt das Becken gut 2 m weiter hinten, damit der Punkt erreichbar bleibt (Umrissregel 2). Danach nochmals gespielt: allein 31 von 32, zu viert 16 von 16 Siegen auf den 16 betroffenen Karten.

`sea_nephews` und `cit_divers` zusätzlich mit den Startwerten 1 und 3–6: 8 von 10 Siegen, vorher 9 von 10, gleiche Zeit.

Nicht möglich war die offene Mitte, wo das Boot mitten im Raum anlegt (`Das erste Wachboot`, `Die Insel der Möwennester`, `Die alte Landungsstelle`) und in zwei zu engen Räumen (`Insel der Vergessenen`, `Mitteldeck`): Dort räumt die Endprüfung des Kartenbaus sonst die Einrichtung ab.

### Zeichenlast Nebelmeer (alle 87 Räume, 852 × 393, `high`)
Zeichenaufrufe Ø 31 → 32, höchstens 42 → 42. Dreiecke Ø 106.000 → 109.000, höchstens 163.000 → 161.000. Im Schnitt also rund 2 % mehr, der schwerste Raum ist etwas leichter als vorher. Im Heiligtum fehlt ein vollständiger Vergleich, die dort zuletzt gemessenen Räume lagen bei höchstens 38 Aufrufen und 200.000 Dreiecken (PC-Ansicht).

## Prüfungen der Etappe 1
`tsc`, `world.overlap` samt `quests.a–c`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, `world.same`, `world.sea`, `world.generator`, `world.quests`, `world.quests.dress`, `core.exact`, `render.environment`, `render.visible`, `laden`, `missions.shape`, `missions.sanctum`, `chapter.sea.legs`: grün. `karten-gleich.mjs --start 7`: 314 Karten, 0 verschieden.

## Prüfungen des Endstands (mit eingearbeitetem Hauptzweig)
Dieselbe Liste wie in Etappe 1, dazu `world.spawns.a–c`, `world.spawns.live` und `world.lore`: alles grün bis auf die eine Größengrenze unten. `karten-gleich.mjs --start 7`: 314 Karten, 0 verschieden. Alle Räume im Handyformat angesehen, die PC-Ansicht (1600 × 900) nur in Stichproben (Schleusentreppe, Salzgärten, Rosenrondell, Fischmarkt, überfluteter Steg).

## Entscheidungen
- Tiefes Wasser weicht den Laufwegen aus (`block` achtet auf die Wege). Nur in den Räumen mit offener Mitte führt der Weg außen herum, das sind je Raum wenige Meter mehr.
- Das Orakelbecken und Runas Deck sind unverändert: Sie waren schon klar gebaut und sind auf den Bosskampf abgestimmt.
- Tiefe Becken im Nebelmeer tragen keine festen Dinge aus Treibholz, damit das Boot-Modul sie nicht für Klippen im Fahrwasser hält.
- Die Kanten gelten vorerst nur in meinen Gebieten. Schalter: `BUILT` in `borders/quay.ts`; andere Gebiete mit Kais oder Stegen können sich dort eintragen.

## Wünsche und Hinweise an den Lead
- **Größengrenzen:** `worldParts` stand vor meiner Arbeit bei 378,1 von 380 kB, der Kartenhelfer bei 412,3 von 430 kB. Jetzt sind es mit dem Hauptzweig zusammen 379,9 und 422,7 kB, `props.worker` 731,0 von 730 kB. **Damit ist `laden` › „Helfer: Karten und Requisiten“ derzeit rot.** Der Lead lässt das vorübergehend zu, bis `claude/karten-nachladen` die Helfer je Gebiet teilt; die Grenze ist unverändert. Alle Kartentexte stecken in beiden Helfern. Weil die Türen `props.worker` auf 730,2 kB gebracht hatten, entfernt `workerPlain` (`tools/bau.ts`) jetzt die übrig gebliebenen Bauhinweise `@__PURE__` aus den fertigen Helfern (−0,3 kB, ohne Wirkung zur Laufzeit). Vorschlag: GLSL-Kommentare beim Bauen entfernen und im Helfer weglassen, was Karten nicht brauchen.
- **Wahrzeichen (nicht erzeugt):** ein echtes Schleusentor (zwei hohe Flügel aus Holz und Eisen in Steinpfosten, 8 m breit), bisher aus Rädern und Kettenpfeilern gebaut.
- **Nachrichten an den Lead** kann diese Session nicht zustellen (Sperre: Gerät nicht als vertraut bestätigt). Stand und Prüfungen stehen deshalb hier.

## Offen
- Freie Expeditionen im Heiligtum (`LAYOUTS` in `sanctum.ts`) und die große Seekarte (`gen/sea`): Dort wirken bisher nur die neuen Wasser- und Holzkanten, die Räume selbst sind nicht umgebaut.
