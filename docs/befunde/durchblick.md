# Durchblick: Figuren und Ausrüstung von allen Seiten geschlossen

Anlass: „Manche Objekte kann man aus anderen Blickwinkeln durchsehen.“ Das gemeldete Schild der Begleiter war schon mit Fassung 75 behoben; hier folgt alles Übrige.

![Vorher (links) und nachher (rechts)](durchblick.jpg)

Bild: links vorher, rechts nachher. Kammerverwalter (Kelle, Mantel), Ausrufer (Glocke), Sprengmeisterin (Fassböden), dazu der schon geschlossene Begleiter. Die Vorschau zeigt Löcher schwarz, weil dort die Tuschehülle durchscheint; im Spiel sieht man an dieser Stelle den Hintergrund.

## Ursache

Figuren samt Waffe und Rüstung zeichnen nur Vorderseiten. Das spart die Hälfte der Füllarbeit und trägt den Tuscherand, verzeiht aber keine Schale ohne Innenseite. Requisiten, Gebäude, Pflanzen und Beute am Boden zeichnen beide Seiten; dort gibt es das Problem nicht.

Gefunden wurden sechs Arten:

| Art | Beispiele | Behebung |
|---|---|---|
| Offene Schale aus dem 3D-Generator (Kapuze, Rock, Ärmel, Panzer) | Ausrufer, Schattenklinge, Prielaal | Innenseite in der Modelldatei, `rueckseiten.mjs` |
| Platte, Ring oder Röhre im Bauplan ohne `inner` | Kelle, Glocken, Schulterstücke, Armschiene, Finsternisherz | `inner` am Bauteil |
| Falscher Drehsinn: von der richtigen Seite unsichtbar | Iris des Ertrunkenen Orakels, Schnittflächen der Sonnenscherben, Fassböden des Pulverträgers | Drehsinn berichtigt |
| Tuch mit Vorder- und Rückseite in verschiedenem Abstand | Umhänge, Fransen, Banner | beide Seiten teilen dieselben Punkte |
| Klingen und Bänder, deren Schneide offen blieb | Schwerter, Speere | Schneide geschlossen |
| Fernstufe: Beim Ausdünnen verlor eine Platte ihren Rand oder ihre Rückseite | Umhänge, Schilde, Runentafeln der Arkanistin | gemeinsame Randpunkte, Flaches wird nicht mehr einseitig |

## Messgerät

`node tools/modelle/durchblick.mjs [kennung …] [--beute]` rastert jede Netzstufe aus 30 Richtungen (ringsum je 10 aus drei Höhen: Gespräch, halb, Spielansicht) und sucht die größte zusammenhängende Stelle, an der die vorderste Fläche ihre Rückseite zeigt.

- Gemessen wird in der **Standhaltung des Spiels**, nicht in der Ruhelage der Datei. Dazu zehn Haltungen in Bewegung: Lauf, Angriff, schwerer Schlag, Zauber, Taumeln, Tod.
- Liegt höchstens 1 cm (Fernstufe: 2,5 cm, ein Bildpunkt) hinter der offenen Stelle eine Vorderseite, zählt sie nicht: Dort ist kein Loch zu sehen. Am Bild geprüft.
- Vorher und nachher sind mit demselben Gerät gemessen: Fassung 75 gegen Fassung 76 mit geschlossenen Rückseiten. Der Mehraufwand an Dreiecken stammt aus dem Vergleich ohne die übrigen Änderungen der Fassung 76.

## Ergebnis

231 Figuren: Helden mit jeder Waffenart in den Rüstungsstufen 0, 3 und 5, Begleiter, Bewohner, Gegner, Hauptleute, Wärter, Bosse, Filmfiguren. Je Figur zählt die schlechteste Netzstufe.

| | vorher | nachher |
|---|---|---|
| Figuren mit offener Stelle ab 300 cm², Stand | 42 | 0 |
| ab 200 cm² | 68 | 0 |
| ab 100 cm² | 107 | 0 |
| ab 60 cm² | 132 | 6 (alle Fernstufe, höchstens 66) |
| größte Stelle, Stand | 887 cm² | 66 cm² |
| Mittel je Figur, Stand | 151 cm² | 17 cm² |
| ab 300 cm², in Bewegung | 62 | 0 |
| größte Stelle, in Bewegung | 1809 cm² | 139 cm² |
| Mittel je Figur, in Bewegung | 225 cm² | 35 cm² |

Die größten Funde im Stand (cm²):

| Figur | Stufe | vorher | nachher |
|---|---|---|---|
| Sprengmeisterin `cap_powder` | nah | 887 | 10 |
| Kammerverwalter `cap_quarter` | nah | 852 | 46 |
| `bath_warden` | fern | 655 | 66 |
| Schattenklinge, Stufe 5 | fern | 608 | 14 |
| `fallen_guardian` | fern | 582 | 19 |
| Arkanistin, Stufe 5 | fern | 569 | 56 |
| Prielaal `creek_eel` | Spielbild | 538 | 30 |
| `sol_shield` | fern | 508 | 62 |
| `cloth_weaver` | fern | 471 | 28 |
| Seelenrufer mit Fluchbuch, Stufe 0 | fern | 399 | 59 |
| Wächter mit Großschwert, Stufe 5 | fern | 371 | 15 |

**Gegenstände:** Von 763 Einträgen haben 640 eine eigene Gestalt; alle wurden getragen gemessen. Auffällig waren Schädelurne (355, jetzt 58 cm²) und Honigkugel (221, jetzt 52), dazu kleinere Stellen an Mittagshelm, Spieluhr, Schlittenschild und Ankerhammer. Honigkugel, Spieluhr, Schlittenschild und Ankerhammer trägt Fassung 76 wieder nach Bauplan, der ist geschlossen. Jetzt liegt im Spielbild keiner über 60 cm². Am Boden zeichnet `lootGear.ts` beide Seiten, dort ist nichts offen.

**Kosten:** im Mittel 0,5 % mehr Dreiecke je Figur (nah 0,4, Spielbild 0,6, mittel 0,5, fern 0,4). Keine zusätzlichen Zeichenaufrufe, kein neuer Stoff, kein `discard`, kein beidseitiges Zeichnen. Einzelne liegen über 3 %, weil sie fast ganz aus Tuch oder Schalen bestehen: das kleine `war_banner` 16 %, `npc_ysolde`, `cap_banner`, `bell_bearer`, `creek_eel`, `cap_drummer`, `film_keeper_s` und `mist_witch` 6 bis 8 %, sieben weitere bis 4,4 %. Alle bestehenden Obergrenzen halten.

## Was der Schritt für Modelldateien tut

`node tools/modelle/rueckseiten.mjs [name …]` legt vorhandene Innenseiten ab, misst das bloße Netz und gibt nur den wirklich von außen sichtbaren Dreiecken eine Innenseite: dieselben Orte und Hautgewichte, umgekehrter Drehsinn und umgekehrte Normalen, Farbe des Nachbarn, dunkler beleuchtet. Diese Dreiecke stehen in der Datei getrennt (`lining`), bekommen keine Tuschehülle und zählen nicht als Außenhaut. Der Schritt ist beliebig oft wiederholbar und kommt **zuletzt**, nach Umwandeln, Händen, Entspannen, Bedecken, Nachbessern und Zerlegen.

- `creek_eel` besteht aus losen Blättern. Damit er unter seinem Deckel bleibt, wurde sein Netz zugleich etwas gröber (`SLIM`).
- Beim Maultier zählen Stellen erst ab 40 Bildpunkten (`LATER`): Sie liegen unter den Hufen, und Innenseiten dort rissen die Beinprüfung.

## Dauertest

`tests/figures.durchblick.{a–h}.test.ts` (Figuren) und `…beute.{a–f}.test.ts` (getragene Gegenstände), je rund 50 Sekunden. Grenzen: 60 cm² im Stand, Fernstufe 75, in Bewegung 150. Es gibt **keine Ausnahmen**; `KNOWN` im Kit ist leer.

## Was bewusst bleibt

- **Kater Kuschel und Gizmo** nur gemessen, nicht geändert: im Stand höchstens 7 und 5 cm², in Bewegung 16 und 25. Sie sind dicht und vom Test ausgenommen.
- Stellen unter den Grenzen, meist schmale Streifen unter Säumen und in der Fernstufe. Sie zu schließen kostete mehr Dreiecke, als man sieht.
- Gegenstände misst der Test ohne die Nahstufe (dort liegen dieselben Netze) und nur im Stand.

## Nebenbei behoben

Mit der ersten Etappe lag das ausgedünnte Tuch zu dicht an seiner Tuschehülle. Bei farbigem Umriss konnten dadurch dunkle Flecken auf Umhängen erscheinen. Die Hülle der Tuchlagen rückt jetzt weiter nach außen (`AIRY` in `core/sculpt.ts`).

Die Leibmaße, nach denen Hände und Waffen dem Körper ausweichen (`anim/bulk.ts`), gelten jetzt auf volle 5 mm. Vorher ließ schon ein um 0,1 mm verschobener Saumpunkt die zweite Hand am Dreschflegel zwischen 2,5 und 5,3 cm Abstand springen. Das Ausweichverfahren selbst (`weaponOut` in `anim/biped.ts`) bleibt so empfindlich; wer es überarbeitet, findet hier den Prüffall `w_hammer_grainflail`, dritter Hieb.

Der Spiegelträger hält seinen Schild in der Wache etwas höher und weiter vorn. Er steckte dort zu lange im Unterschenkel; eine gröbere Stichprobe hatte das bisher verdeckt.
