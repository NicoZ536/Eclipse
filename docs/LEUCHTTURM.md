# Die Wüste am Leuchtturm – Arbeitsblatt für Etappe 4

Verbindlich für alle, die an E4 bauen. Stil: `GRAFIKSTIL.md` Zeile „Die vergessene Wüste“ (Sand, Messing, Leinen; Dünen mit Rippeln, versandete Quader,
Grüfte, Archive; Türkis und Gold). Koronakante Türkis. Rot nur an Angriffen. Keine Umfärbungen vorhandener Figuren, keine Platzhalter.
Kennungen: Gebiet `lightsands`, Boss `light_keeper`, Zwischenboss `chain_marshal`, Rohstoff `sunglass` (Sonnenglas). Schalter: `LIGHT_READY` in `data/stages.ts`.

## Ort und Geschichte
Südlich von allem liegt eine Wüste, in der es noch dunkel ist: Ein Rest der Kette hält hier die Nacht fest, und nur ein Leuchtturm gibt Licht. Oben wohnt
**Nesrin, die Lichtwärterin**. Vor hundert Jahren bat Karhaz sie um Hilfe: Seine Tochter friere, er wolle ein warmes Zimmer für sie. Nesrin zeigte ihm, wie man
Sonnenlicht mit Spiegeln einfängt. Er hat damit die Sonne angekettet. Im Turm brennt das letzte Sonnenlicht von damals. Karhaz' Hauptmann **Kasimir**
will es holen und daraus mit seinem Glied eine neue Kette beginnen. Deshalb hält Nesrin jeden für einen Dieb, auch die Helden.
- **Warum jetzt:** Kasimir ist der letzte Hauptmann (nach elf Gliedern vom Jagdbrett). Und nur Nesrin weiß, wie die Kette am Himmel festgemacht ist.
- **Danach:** Nesrin glaubt den Helden, erzählt die Wahrheit, schenkt Reesa einen Funken Tageslicht und schleift den Helden einen **Handspiegel**.
- **Führt weiter (E5):** Die Kette hängt oben an einem großen Nagel. Solange er hält, wächst sie jede Nacht nach. (Erst zeigen, wenn E5 freigeschaltet ist.)
Man sieht überall: Hier haben Leute am Licht gewohnt (Zelte und Brunnen, die alle zum Turm zeigen, blinde Spiegel, Grüfte mit Lampen, eine Schreibstube voller Bauzeichnungen).

## Regel: das Leuchtfeuer
Der Turm steht am hinteren Rand der Karte, am Fuß liegt die Bossarena. Sein Strahl ist ein Lichtstreifen, der sich gleichmäßig um den Turm dreht und über die Karte streicht.
- Zustand (übertragen): `state.run.beam = { x, z, a, w, held }`: Turm, Blickwinkel in rad, Drehung in rad/s, Restzeit einer Kurbel. Der Strahl **pendelt** über den Bogen, in dem die Karte liegt (plus 12° je Seite), hin und zurück; ein Weg dauert etwa 16 s. Er wird mit dem Abstand breiter: halbe Breite `beamHalf(d) = 3 + 0,04 d` m.
- **Schatten:** Hohe Steine (`Interactable`/Requisite `wind_stone`, Radius ab 1,1 m) werfen einen Schatten vom Turm weg, 9 m lang, so breit wie der Stein. Auch Wände schützen.
- **Helden im Strahl:** `heat` steigt in fünf Stufen (eine Stufe in etwa 0,7 s), im Schatten und im Dunkeln fällt sie in 6 s auf null. Ab Stufe 3 langsamere Ausdauer, Stufe 5: 3 % Leben je s, tötet nie allein.
- **Gegner im Strahl:** `dazzled`, solange sie im Licht stehen und 2 s danach: 30 % mehr Schaden, 25 % langsamer. Ausnahmen stehen bei den Gegnern.
- **Kurbel** (`crank`, je Kampf- und Siegelraum eine, 1 s halten): Der Strahl schwenkt zügig auf die Raummitte und bleibt 9 s dort. Danach 20 s Pause für alle Kurbeln.
- Lager und Start liegen in festem Schatten (Zeltplane), dort trifft der Strahl niemanden. In der Bossarena steuert der Boss den Strahl.

## Gegner (Material: Sand, Messing, Leinen, Glas, Knochen)
| ID | Name | Gestalt | Kampf und Bezug zum Licht | Bewegungen |
|---|---|---|---|---|
| `dune_walker` | Wüstengänger | ausgetrockneter Reisender in Leinenbinden, breiter Strohhut, Wasserkrug am Seil, Stock | Grundgegner, zwei Schläge; im Licht deckt er die Augen ab und verfehlt | attack1, attack2, guard |
| `sand_jackal` | Sandschakal | hager, große Ohren, Messingring um den Hals, Knochenmaske | Rudel, springt aus dem Dunkeln an, meidet den Strahl | attack1, leap, roar |
| `glass_beetle` | Glaskäfer | hüfthoher Käfer, Rückenpanzer aus trübem Glas, sechs Beine | gepanzert; trifft ihn der Strahl, bricht er ihn und schießt nach 1 s drei Lichtbahnen (Warnfläche); danach ist der Panzer 4 s offen | attack1, cast, dash |
| `mirror_bearer` | Spiegelträger | Verlorener mit mannshohem Messingspiegel als Schild, Kurzspeer | wirft Geschosse von vorn zurück; dreht den Spiegel ins Licht und blendet eine Bahn vor sich | thrust, guard, cast |
| `lamp_moth` | Lichtmotte | große Motte, staubige Flügel mit Augen, schwebt | umkreist das Licht; im Strahl **stärker** statt schwächer (Ausnahme), streut Staub, der langsam macht | cast, dash, leap |
| `oil_carrier` | Ölträger | gebeugt unter zwei Tonkrügen am Joch, Schöpfkelle | wirft Öllachen; berührt der Strahl eine Lache, brennt sie 5 s | throw, attack1 |
| `tomb_guard` | Gruftwächter | steinerner Riese aus versandeten Quadern, Schakalkopf aus Messing, zweihändige Sichel | schwer, versiegelt; steht starr im Dunkeln (50 % weniger Schaden), erwacht im Licht ganz | slam, sweep, roar |
Karhaz' Soldaten aus E3 kommen in Kasimirs Siegelraum dazu.

## Bosse
- `chain_marshal` **Kasimir, der Kettenführer** (Zwischenboss, Hauptmann Nr. 12, scale 1.9): Feldherr im Staubmantel über schwarzem Panzer, um den linken Arm die halbfertige
  neue Kette, daran ein leuchtendes Glasgefäß mit gestohlenem Licht. Zwei Phasen. Er lenkt das Licht aus dem Gefäß als kleinen Strahl; die Kette greift und zieht. In Phase 2 zerspringt das Gefäß.
  Wer ihn mit der Kurbel ins große Licht stellt, füllt das Gefäß zu voll: Es platzt, er taumelt. Bewegungen: sweep, thrust, throw, castGround, channel, slam, roar, stagger, death.
- `light_keeper` **Nesrin, die Lichtwärterin** (scale 2.2): große, sehr alte Frau, aufrecht, ganz in hellem Leinen mit Messingspiegeln am Mantel, Augenbinde, hinter ihr ein Kranz aus
  sechs drehbaren Spiegeln; in der Hand ein langer Haken zum Stellen der Linsen. Freundliche, müde Stimme, kein Zorn. Drei Phasen:
  1 sie prüft: einzelne Lichtbahnen aus ihren Spiegeln; vier `wind_stone` in der Arena geben Schatten. 2 sie dreht den Turm selbst: Der große Strahl kreist durch die Arena, Steine
  zerbrechen nach dem dritten Mal. 3 sie öffnet die Linse, die Arena wird hell, nur wandernde Schatten der Spiegel schützen.
  **Regelprobe:** Drei Standspiegel (`stand_mirror`, drehen durch Halten) am Rand. Wer zwei so stellt, dass der große Strahl Nesrin trifft, blendet sie: 6 s verwundbar.
  Bewegungen: sweep, castGround, castUp, channel, summon, throw, slam, stagger, death. Am Ende nimmt sie die Binde ab und setzt sich.

## Karte
Bausteine wie bei `frostcrown` (`gen/regions/types.ts`): zwei Grundrisse, mindestens 42 Räume/Bausteine insgesamt, `mini` = Kasimirs Siegelraum. Neue Böden `GROUND.sand` (Dünen, Rippel) und
`GROUND.slab` (versandete Platten). Neue Requisiten: `wind_stone`, `dune_tent`, `well`, `blind_mirror`, `buried_colossus`, `brass_lamp`, `drafting_table`. Je Kampfraum 2 bis 4 `wind_stone`, nie so, dass sie Wege sperren.
Rätsel und Ereignisse: 1 Spiegelreihe (drei `blind_mirror` drehen, das Licht öffnet eine Gruft), 2 Karawane im Dunkeln (Begleiten von Lampe zu Lampe),
3 Der Brunnen (Wasser senkt die Hitze, Verlorene kommen), 4 Die Schreibstube (Karhaz' Briefe an Nesrin), 5 Mottenlicht (eine Laterne gegen Motten halten),
6 Das Zelt der Lampenmacher (Tausch gegen Sonnenglas), 7 Der Hohlweg (Strahl abwarten), 8 Das schlafende Standbild (weckt einen Gruftwächter mit Truhe),
9 Kasimirs Vorräte, 10 Der Kettenrest (haltet das Licht darauf, bis er bricht), 11 Nesrins alter Steg.

## Freischaltung, Lohn, Danach
Zugang: `links_11` und Jorids Gespräch `talk_jorid_done`. Level `LIGHT.level` (nach der Frostkrone). Nach Kasimir: zwölftes Glied (`links_12`), Brannoc gießt den Klöppel für Anselms Glocke, sie läutet in der
Zuflucht. Nach Nesrin: Reesa bekommt den Funken, Ysolde schreibt auf, wie die Kette gemacht wurde. Der Handspiegel ist ein Spezialgegenstand wie Linns Laterne: wirft 4 s lang ein Licht nach vorn (Bahn 12 × 2 m),
blendet Gegner (`dazzled`), Verlorene bis Eliten taumeln; Abklingzeit 24 s. Bewohner neu: **Nesrins Enkelschüler Tarik**, der Lampenmacher, zieht in den Hof.

## Das Kapitel (15 Läufe)
Aufträge und Texte: `src/data/chapters/lightsands.ts`, Grundrisse `src/sim/world/gen/sections/lightsands.ts`, Räume `gen/regions/lightsands_{story,free}.ts` und `sands_sanctum.ts`, `woods_places/sands.ts`, Höhepunkte `src/data/quests/moments/lightsands.ts`. Bericht und Messwerte: `befunde/kapitel-wueste.md`.
- **Ablauf:** Kasimirs Spur → die Lampenmacher → die drei großen Spiegel → der letzte Hauptmann → Nesrins Lampen → Nesrin. Dazwischen 0, 2, 2, 2 und 3 freie Aufträge zur Wahl (`CHAPTER_QUESTS`).
- **Auftragsart „Licht fangen“** (`src/data/quests/light.ts`): Drei Spiegel wollen mit Turmlicht gefüllt werden, jeder ist anders geschützt. Kurbel (`winch`): voll, sobald die Kurbel durch ist. Zweikampf (`duel`): Der Spiegeldieb fängt das Licht ab. Umlenken (`relay`): zwei kleine Spiegel und eine Kurbel. Ohne Ablauf: Licht herholen und den Platz davor freihalten.
- **Neue Abläufe:** `shade`, der wandernde Schatten eines Segels unter stehendem Strahl (die Regel aus Nesrins dritter Phase), und `relay`, Licht umlenken (die Regelprobe aus ihrer Arena).
- **Härte:** `QUEST_GRIT.lightsands` in `src/data/stages.ts`, für Rückwege `back`, für Boss und Zwischenboss `boss`.
- **Belohnung je Abschnitt** (`src/sim/world/sands.ts`): ein Trank mehr, langsamere Hitze, längeres Kurbellicht, mehr Schaden an Geblendeten, schnelleres Abkühlen. Wirkt nur in der Wüste und nur bei dem, der sie hat.
- **Sichtbarer Fortschritt:** Am Start jedes Auftrags steht je geschafftem Schritt eine brennende Lampe, die sechste nach Nesrin.
