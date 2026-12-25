# Die Frostkrone – Arbeitsblatt für Etappe 1

Verbindlich für alle, die an E1 bauen. Stil: `GRAFIKSTIL.md` Zeile „Frostkrone“ (Schneeblau, Stahl, Silber; Schnee, Eisflächen mit Rissen,
Zinnen, Königsstatuen; Eisblau, einzelne Feuer). Koronakante hier Eisblau statt Gold. Kein Rot, keine Umfärbungen, keine Platzhalter.

## Ort und Geschichte
Eine Burg hoch am Pass, verschneit seit hundert Jahren. Der Winter, in dem Linn erfror, ist hier nie zu Ende gegangen. Linn war mit ihrer Amme
Edda im Schlitten unterwegs von Karhaz in die Winterburg, denn nur dort gab es noch Brennholz. Im Schneesturm blieb er stehen. Edda ging Holz holen und kam zu spät zurück. Seitdem trägt sie alles
Feuer der Burg in ihre Laterne, weil sie glaubt, das Kind friere noch. Halvar räumt den Pass für einen Schlitten, der nie kommt.
Überall sieht man: Hier wurde auf jemanden gewartet (gedeckte Tische unter Schnee, Fackeln entlang der Auffahrt, ein Kinderzimmer, der leere Schlitten).

## Regel
Fern von Feuer steigt „Kälte“ in fünf Stufen. An brennenden Feuerschalen (`firebowl`, state 0 kalt, 1 brennt) taut man auf und kämpft danach eine
Weile stärker. Radius der Wärme 5 m. Gegner können Schalen löschen.

## Gegner (Material: Eis, Raureif, Stahl, Fell, Knochenmaske)
| ID | Name | Gestalt | Bewegungen, die die Simulation spielt |
|---|---|---|---|
| `rime_walker` | Schneegänger | erfrorener Reisender, vornübergebeugt gegen den Wind, Schal und Mantel zu Eis erstarrt, Reisebündel auf dem Rücken, ein Arm zum Eiskeil gefroren | attack1, slam |
| `ice_hound` | Schlittenhund | Vierbeiner, zottig, zerrissenes Zuggeschirr mit Schelle, Eiszapfen im Fell, Knochenmaske als Schnauze | attack1, leap, roar |
| `snow_lurker` | Schneegräber | flach, breit, lange Grabschaufeln als Vorderarme, Buckel voll Schnee; taucht ab (`actor.y` bis −2) und bricht hervor | attack1, slam, dash, spawn |
| `crown_archer` | Zinnenwache | Wächter der Burg in Stahl und blauem Waffenrock, große Armbrust, Helm mit Zackenkrone, gefrorener Umhang | bow, thrust |
| `frost_weaver` | Frostweberin | hoch, schmal, Kleid wie gefrorener Wasserfall, trägt einen Webrahmen aus Eiszapfen wie einen Kragen, lange Finger | cast, castUp, castGround, channel |
| `warmth_thief` | Wärmedieb | dürr, frierend zusammengekrümmt, in viele gestohlene Decken gewickelt, im offenen Brustkorb glimmt gestohlene Glut | attack1, channel, roar, dash |
| `glacier` | Eisriese | Koloss aus Gletschereis und Fels, auf der Schulter wächst eine verschneite Tanne, ein Arm größer | slam, sweep, throw, roar |

## Bosse
- `snow_warden` **Halvar, der Schneeräumer** (Zwischenboss, scale 1.9, etwa 4,5 m): bärenhafter Mann in Fellen und altem Dienstpanzer, vereister Bart,
  Laterne am Gürtel (Blickfang), riesige beschlagene Schneeschaufel. Zwei Phasen; in Phase 2 bricht das Eis vom Panzer, Dampf steigt auf.
  Bewegungen: sweep, thrust (Schaufel flach nach vorn, schiebt), dash (rennt mit der Schaufel wie ein Schneepflug), slam, throw (Schaufelladung), roar, stagger, death.
- `frost_nurse` **Edda, die Amme** (scale 2.3, etwa 5,5 m): alte Frau mit Haube und bleichem, freundlichem Gesicht, weiter Winterrock wie eine Glocke, Schultertuch,
  über einem Arm die leere Kinderdecke, in der anderen Hand ein Stab mit großer Laterne voll gestohlenen Feuers (einzige große Lichtquelle). Drei Phasen:
  1 ordentlich und ruhig; 2 Haube fort, Haar und Rock wehen im Sturm, Eis wächst am Saum; 3 sie presst die Decke an sich, die Laterne ist aufgebrochen, Feuer schlägt heraus.
  Bewegungen: sweep (Laterne schwingen), slam (Stab aufstoßen), castGround, castUp, channel (Wiegenlied), summon (ruft die Hunde), throw, roar, stagger, death.

## Kapitel
Fünf Abschnitte bis zu Edda, danach freie Expeditionen: `docs/befunde/kapitel-frostkrone.md`. Aufträge in `src/data/chapters/frostcrown.ts`, Gespräche in `src/data/story/chapters/frostcrown.ts`.
**Schlittenzug** (`src/data/quests/sled.ts`): Der Ofen ist ein wandernder Wärmekreis (Zone `sled_stove`, Schlagwort `warmth`). Was der Schlitten zeigt (Glut, Holz, wer zieht), steht in seinen `data`-Feldern.
**Belohnungen** wirken in `src/sim/world/cold.ts` (`PERK`): Stiefel, Handschuhe, Zunder, Schal, Suppe.

## Karte
Bausteine: siehe `gen/regions/types.ts`; `mini` ist der Siegelraum von Halvar. Feuerschalen: Start 1 (brennt), je Kampf- und Siegelraum 1 bis 2 (kalt), Lager 0,
auf langen Hauptwegen je eine, Bossarena genau 4 bei 0,62 r im Kreuz mit `data: { arena: true }`.
`thing('firebowl', …, { prompt: 'Feuer entzünden', hold: 1, radius: 0.9, state: 0 })`.
Neue Böden: `GROUND.snow` (Fläche), `GROUND.ice` (gefrorene Teiche, Bossarena). Neue Requisiten: `ice_spire`, `snow_drift`, `sledge`, `frozen_traveler`, `frozen_fountain`, `firewood`.

## Filme
Drehbuch und Kamera: `src/film/frost.ts` · Schauplatz: `src/render/film/sets/pass.ts` · wann: `src/app/chapterFilm.ts`. Technik und Regeln wie in `docs/KAPITELFILME.md`; keine Stimme, nur vorhandene Klänge.

**Auftakt `f_open` (24 s)** folgt auf Reesas Bitte (`talk_veyra_frostway`) und führt zurück in die Zuflucht. Er gehört dem, der das Gespräch geführt hat; im Raum spielen die anderen weiter.
| Bild | Text |
|---|---|
| Alle an der Mauer, der Blick geht zum weißen Pass | „Überall im Land wird es warm.“ „Nur oben am Pass schneit es weiter.“ |
| Die Gruppe steigt durch den Sturm zur Burg hinauf | „Dort steht die Frostkrone.“ „Sie ist die Winterburg von Karhaz.“ |
| Der leere Schlitten, daneben erlischt das letzte Feuer | „Jemand löscht dort jedes Feuer.“ |
| Edda dreht sich um, die große Laterne in der Hand | „Es ist Edda, Linns Amme.“ „Sie glaubt, dass Linn noch immer friert.“ |

**Abschluss `f_close` (23 s)** kommt nach dem Ergebnis, wenn Edda für jemanden in der Gruppe zum ersten Mal gefallen ist (`run.firstWin`); alle sehen ihn.
| Bild | Text |
|---|---|
| Edda senkt den Kopf, ein Funke wandert in Linns Laterne | „Linns Schlitten ist da. Edda muss kein Feuer mehr holen.“ „Sie schenkt euch die Laterne, die einmal Linn gehört hat.“ |
| Feuer um Feuer geht an, die Fenster leuchten, der Himmel wird hell | „In der Frostkrone brennt wieder Licht.“ „Der Schneesturm hört auf, zum ersten Mal seit hundert Jahren.“ |
| Vor der Hofmauer schmelzen die Schneefelder | „Auch vor eurer Mauer schmilzt der letzte Schnee.“ „Der Winter, in dem Linn erfroren ist, ist endlich vorbei.“ |
