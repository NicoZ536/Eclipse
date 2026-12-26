# Das Land im Morgen – Arbeitsblatt für Etappe 8

Verbindlich für alle, die an E8 bauen. Geschichte: `INHALTE.md`, Abschnitt 3, E8. Texte: `SCHREIBSTIL.md` und `GESCHICHTE.md`. Aussehen: `GRAFIKSTIL.md`.
Schalter: `ON.morning` in `src/data/stages.ts`, bleibt bis zur Abnahme aus. Neue Dateien statt Umbauten, Verträge nur ergänzen.

## Geschichte in fünf Sätzen
Karhaz hatte im Osten ein Sommerhaus, in dem seine Tochter Linn jeden Sommer verbracht hat. Albrecht, sein Haushofmeister, führte dort das Haus. Er hat in jenem
Winter entschieden, bei Schnee loszufahren, und so den Schlitten in den Sturm geschickt, in dem Linn erfroren ist. Seit die Sonne wieder scheint, kommen Verlorene
von überall in dieses Tal, denn im Licht erinnern sie sich, wer sie waren, und finden Ruhe. Albrecht will sich nicht erinnern, darum lässt er überall Tücher
aufhängen und die Läden schließen.

- **Reesa** will noch einmal einen ganzen Sonnenaufgang sehen. Vor hundert Jahren stand sie als Kind auf einem Hügel (`ANFANG.md`). Hier ist er am schönsten.
- **Wendel**, ein Hirte (lebt, etwa 60, aus den Hügeln hinter dem Nebel), hat die Verlorenen ins Tal wandern sehen. Er kommt danach mit einem Schaf in die Zuflucht.
- **Mechthild**, die Weberin (Zwischenboss), webt die Tücher. Albrecht hat ihr gesagt, dass die Toten im Licht für immer verschwinden. Sie will alle beschützen.
  Sie merkt am Ende, dass das Licht nicht wehtut und man darin nur einschläft.
- **Albrecht** erinnert sich am Ende. Er sagt: „Ich habe gesagt, fahrt los. Das Wetter hält. Es war mein Fehler.“ Dann setzt er sich in die Sonne.
- **Linns Laterne** aus der Frostkrone wird im Garten des Sommerhauses abgestellt, denn es ist hell genug. (Der Gegenstand der Helden bleibt nutzbar: Sie behalten
  eine zweite, die Brannoc nachgebaut hat.)

## Die Regel: Licht und Schatten
Beginn vor Sonnenaufgang (`state.run.sun` = 0). Die Sonne steigt mit der Zeit und mit jedem geöffneten Platz (bis 1).
- **Tuch** (`sun_cloth`, state 0 hängt, 1 heruntergerissen): 0,8 s halten. Danach liegt dort für den Rest des Laufs ein heller Kreis, r 5,5 m, der mit der Sonne bis 8 m wächst.
- **Laden** (`sun_shutter`, state 0 zu, 1 offen): 0,5 s halten. Ein Lichtstreifen fällt in Blickrichtung des Ladens, 12 m lang, 4 m breit, wächst mit der Sonne bis 16 m.
- Helle Plätze sind Zonen der Umgebung mit Schlagwort `daylight`, Look `daylight_pool` (Kreis) oder `daylight_beam` (Rechteck). Sie bleiben für immer hell, außer ein
  Gegner hängt sie zu (nur Mechthild, Albrecht und der Kerzenlöscher können das; sie legen eine Zone `shade_cloth` darüber, die man wieder zerreißt).
- **Helden im Licht:** Zustand `daylit`, 1,2 % des maximalen Lebens je Sekunde.
- **Verlorene im Licht:** Zustand `sunstruck`: erleiden 25 % mehr Schaden, verursachen 25 % weniger. Unter 25 % Leben legen sie sich hin und ruhen: Das zählt als Sieg mit voller
  Beute und als `run.rested`. Wer im Licht an einem Schlag fällt, zählt ebenso. Nicht für Eliten, Zwischenbosse und Bosse.
- **Verlorene im Schatten:** Zustand `shaded`: verursachen 15 % mehr, erleiden 15 % weniger Schaden. Auch Eliten und Bosse. Gilt nur, solange es im Raum etwas zu öffnen gibt
  oder gab; Wege sind neutral.

## Kennungen
Gebiet `morningland`, Rohstoff `dawnamber` (Morgenbernstein), Boss `house_steward` (Albrecht), Zwischenboss `cloth_weaver` (Mechthild), Bewohner `guest_shepherd` (Wendel).

## Gegner (Material: Leinen, Wachs, altes Holz, Stroh, Livree; helle Knochenmaske oder heller Lesepunkt)
| ID | Name | Gestalt | Kampf und Bewegungen |
|---|---|---|---|
| `veil_walker` | Tuchgänger | Verlorener, der sich ein großes Leintuch über Kopf und Schultern gezogen hat, um durchs Licht zu kommen; nur Maske und Hände schauen heraus | Grundgegner. Sein Tuch schützt ihn vor dem Licht, bis man es ihm mit einem schweren Treffer herunterreißt (Schild `shield`). attack1, slam |
| `shutter_guard` | Ladenträger | breiter Hausknecht, trägt einen Fensterladen mit Beschlägen als Schild vor sich | Deckt die Vorderseite. Im Licht lässt er den Laden sinken. guard, thrust, slam |
| `night_moth` | Nachtfalter | hüfthoher Falter, pelzig, blasse Augenflecken auf den Flügeln, Staub rieselt | Fliegt in Schwärmen, sticht im Sturzflug. Meidet Licht: Im Licht fliegt er davon. attack1, leap, dash |
| `candle_snuffer` | Kerzenlöscher | dürrer Diener in Livree mit sehr langer Stange, am Ende ein Löschhütchen; Wachs tropft über das Gesicht | Fernkämpfer: Stange stößt weit, Rauchkugeln. Hängt einmal je Kampf einen hellen Platz wieder zu. thrust, cast, castGround |
| `bell_footman` | Glockendiener | kleiner, steifer Diener, ein Brett mit sechs Klingeln vor der Brust, spitzer Kragen | Läutet: Andere Verlorene greifen schneller an (`haste`). Zuerst besiegen. channel, castUp, attack1 |
| `scarecrow` | Vogelscheuche | drei Meter hoch, Balkenkreuz im Rücken, Strohbündel, Hut, Sack als Gesicht, Krähe auf dem Arm | Steht still im Feld, bis man nah ist. Schwere Schwinger, wirft Krähen. sweep, slam, throw, spawn |

## Bosse
- **`cloth_weaver` Mechthild, die Weberin** (scale 1.7, etwa 4 m, Siegelraum): alte Frau, vier Arme aus Webstuhlholz auf dem Rücken, zwischen ihnen spannt sich ein halbfertiges
  Tuch wie Flügel, Weberschiffchen als Waffe, Spinnrocken am Gürtel. Zwei Phasen (0,5). Der Raum hat vier Tücher. Sie wirft Fadenbahnen, spannt Fäden (Linien am Boden, die bremsen),
  schleudert das Schiffchen hin und zurück und hängt helle Plätze wieder zu. Steht sie im Licht, verliert sie Haltung doppelt so schnell.
  sweep, throw, castGround, channel, summon, roar, stagger, death.
- **`house_steward` Albrecht, der Haushofmeister** (scale 2.2, etwa 5,5 m): sehr groß, hager, tadelloser schwarzer Frack mit Goldknöpfen, weißer Backenbart, Kerzenleuchter mit sechs
  schwarzen Kerzen als Waffe, riesiger Schlüsselbund; hinter ihm schleift ein Vorhang als Umhang. Drei Phasen (0,66 / 0,33). Arena: Wintergarten des Sommerhauses, Kreis r 17, vier hohe
  Fenster (`sun_shutter`, `data.arena`) im Kreuz am Rand und vier Tücher (`sun_cloth`, `data.arena`) dazwischen.
  1 höflich und ordentlich: gibt Anweisungen, schickt Diener, schließt Fenster. 2 Haar und Frack zerzaust, reißt Vorhänge an sich, wirft den Schlüsselbund.
  3 er hält sich die Augen zu und schlägt blind um sich; jetzt lassen sich die Fenster nicht mehr schließen. Je mehr hell ist, desto schwächer ist er; sind alle acht Plätze hell,
  kniet er 6 s lang (danach schließt er in Phase 1 und 2 vier davon wieder).
  sweep, thrust, slam, throw, castUp, castGround, summon, roar, stagger, death.

## Karte
Zwei Grundrisse in `layouts.ts`, Bausteine in `gen/regions/morningland*.ts`: Tal im Osten, Felder, Obstwiesen, Bleiche mit Wäscheleinen, Mühlbach, Kapelle, Dorf, Sommerhaus mit Garten.
Je Kampf- und Siegelraum zwei bis vier Dinge zum Öffnen, zusammen etwa zwei Drittel des Raums hell; auf langen Wegen je eines. Nie hinter Hindernissen, immer mit 1,2 m freiem Platz davor.
`thing('sun_cloth', …, { prompt: 'Tuch herunterreißen', hold: 0.8, radius: 0.9, state: 0 })`, `thing('sun_shutter', …, { prompt: 'Laden öffnen', hold: 0.5, radius: 0.9, state: 0 })`,
`rot` eines Ladens zeigt dahin, wohin das Licht fällt.
Neue Requisiten: `cloth_line`, `wheat`, `haystack`, `apple_tree`, `flower_bed`, `farmhouse`, `sun_gate`, `garden_bench`, `loom`, `long_table`, `greenhouse_wall`, `sundial`.
Neuer Boden: `GROUND.field` (Acker und Stoppelfeld).

## Stil
Vor Sonnenaufgang: Taubenblau und Pflaume mit warmem Rand im Osten. Mit der Sonne: Pfirsich, Weizengold, Salbeigrün. Koronakante Gold. Kein Rot außer an Angriffen.
Das Bild wird während des Laufs heller; helle Plätze sind Papierweiß mit goldenem Rand und schrägen Strahlen, sodass man sie auf einen Blick erkennt.

## Danach: Die alten Gebiete am frühen Morgen
Nach dem Sieg über Albrecht kann man am Portal für jedes Gebiet der Haupthandlung „Am frühen Morgen“ wählen (`MapSpec.early`). Dann gilt dort die Regel dieses Gebiets:
Zusätzliche Tücher hängen in den Kampf- und Siegelräumen, ein Teil der Gegner sind Gegner aus dem Tal, und der Lauf hat eine Morgenaufgabe (`run.early`): ruhen lassen, Tücher
herunterreißen oder vor dem vollen Sonnenaufgang beim Boss sein. Level wie das Gebiet, mindestens zwei unter den Helden.

## Das Kapitel
Das Tal ist ein ganzes Kapitel: fünf Abschnitte und Albrecht, 16 Aufträge, 15 Läufe bis zum Ende. Aufbau, Messwerte und Prüfung: `docs/befunde/kapitel-morgenland.md`.

| Was | Wo |
|---|---|
| Aufträge, Texte, Belohnungen | `src/data/chapters/morningland.ts` |
| Grundrisse `q_morning_*` | `src/sim/world/gen/sections/morningland.ts` |
| Räume | `src/sim/world/gen/regions/morningland_story.ts`, `morningland_free.ts`; Bausatz `morningland_kit.ts` hängt in jeden Kampf- und Zielraum Tücher oder Läden |
| Rückwege Aschelande und Wälder | `gen/regions/ashlands_look_morning.ts`, `woods_places/morning.ts` |
| Morgenzug | `src/data/quests/dawn.ts` |
| Höhepunkte | `src/data/quests/moments/morningland.ts` |
| Rastplatz am Start, Garten nach Albrecht | `src/sim/world/morningEnd.ts` |
| Schlussfilm `m_close` | `src/film/morning.ts`, Kulisse `src/render/film/sets/garden.ts` |

**Eigene Abläufe an den Zielen**
- **Hell machen** (`beats/daybreak.ts`): Alle Tücher und Läden im Raum müssen zugleich offen sein. Ein Tuchträger hängt sie wieder zu; jeder Treffer unterbricht ihn.
- **Zur Ruhe bringen** (`beats/lull.ts`): Wer im Schatten fällt, steht einmal wieder auf. Wer im Licht fällt, schläft ein und bleibt liegen.
- **Morgenzug:** Der Träger mit der Laterne geht voran, solange jemand bei ihm ist. Unterwegs fliegen Tücher über das Licht, an jedem Halt wartet ein anderer Ablauf. Mit jedem, der mitgeht, wird der helle Kreis größer.

**Wo Albrechts Regel geübt wird**
| Bei Albrecht | geübt in |
|---|---|
| alle acht Plätze zugleich hell | Wohin gehen sie alle? · Linns Laterne geht nach Hause · Wer läutet da die ganze Nacht? |
| er hängt Plätze wieder zu, ein Treffer unterbricht | derselbe Ablauf, dort macht es der Tuchträger |
| im Licht kämpfen, dort ist er schwach | Zweihundertzwölf Tücher · Drei Stellen ohne Morgen · Maera schläft aus |

**Der Schluss:** Hat Albrecht Ruhe gefunden, kommen Halvar, Edda und Berta zu ihm in den Wintergarten. Alle vier stehen beim Gespräch sichtbar da, daneben Linns Laterne.
Beim Heimkehren läuft der Film `m_close`: Leute aus allen Kapiteln sehen auf dem Hügel zu, wie die Sonne aufgeht. In der Zuflucht setzt man sich danach zu Reesa ans Feuer und sieht den
letzten Sonnenaufgang, den Linn erlebt hat (`vision_sunrise`).
Jede wichtige Person im Hof hat danach ein letztes Gespräch. Aufträge, Morgenrunden und alles andere bleiben offen.
