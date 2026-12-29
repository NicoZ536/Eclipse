# Freie Expeditionen und große Seekarte (K7)

Zweig `claude/karten-frei`, Ausgangsstand `cc397874`. Auftrag: `karten-auftrag.md`. Bilder: links vorher, rechts nachher, gleicher Startwert, echte Spielansicht 852 × 393.

## 1. Was vorher auffiel
- **Zitadelle:** Fast jeder Raum war dieselbe helle Scholle mit etwas Violett am Rand.
- **Heiligtum:** gute Becken, aber wenige Orte. Zwei Startwerte zeigten an jeder vierten bis fünften Stelle denselben Ort.
- **Frostkrone:** graue Plätze im Schnee, ringsum gleich hohe Felsen, keine Kante und keine Tiefe.
- **Nebelmeer:** runde Inselräume mit einer Bretterscheibe oder kahlem Sand in der Mitte.

## 2. Wie es jetzt geht
Jedes Gebiet hält einen **Vorrat gezeichneter Orte** bereit, aus dem der Startwert zieht (`gen/regions/free_kit.ts`):
- **Mischen:** Der Vorrat wird je Startwert gemischt. Zwei Orte derselben Bauart folgen möglichst nie aufeinander.
- **Passend zum Platz:** Aus den nächsten sechs Karten des Stapels kommt der Ort, dessen Wahrzeichen am wenigsten in einem Ausgang stünde. Dafür darf er auch spiegelverkehrt gebaut werden.
- **Umriss:** Jeder Ort bringt seinen eigenen mit. Becken und Löcher weichen den Wegen aus; bliebe nur ein Rest davon, entfallen sie.
- **Führung:** Der Hauptweg läuft als helle Spur durch jeden Ort, an jeder Mündung steht hinten ein Licht.
- **Wahrzeichen:** Musste es einem Weg weichen, kommt ein anderes an die nächste gute Stelle im Bild. Dabei ist zuerst dran, was auf dieser Karte noch nicht steht.

| Gebiet | Vorrat | Orte in 40 bis 110 Karten, vorher → nachher | gleicher Ort an gleicher Stelle, zwei Startwerte |
|---|---|---|---|
| Heiligtum | `sanctum_free.ts`, 14 Orte nur hier, sonst aus den Aufträgen | 23 → 78 | 23 % → 5 bis 6 % |
| Zitadelle | `citadel_pool.ts`, 16 Orte nur hier | 25 → 97 | 25 % → 5 bis 6 % |
| Frostkrone | `frostcrown_pool.ts`, 19 Orte nur hier | 29 → 83 | 20 % → 7 bis 9 % |
| Nebelmeer | `gen/sea/pool.ts`, 22 Orte nur hier | 54 → 84 | 17 % → 12 bis 13 % |

Vorher über 40, nachher über 60 bis 110 Startwerte gezählt (`tests/karten.frei.ts`).

**Frostkrone zusätzlich:** Der Berg liegt hinten, vorn fällt es ins Tal (`slope`). Wege laufen am Hang entlang, mit Geländer an der Kante.

**Nebelmeer zusätzlich:** je Insel ein Grundriss mehr (drei statt zwei, Runas Wacht zwei statt einer), eigene Umrisse und eigener Boden je Ort. Findet keine Sandbank Platz, wird derselbe Startwert neu gezogen.

### Bilder
Heiligtum
![Heiligtum](karten-frei-sanctum.jpg)
Zitadelle
![Zitadelle](karten-frei-citadel.jpg)
Frostkrone
![Frostkrone](karten-frei-frostcrown.jpg)
Nebelmeer
![Nebelmeer](karten-frei-mistsea.jpg)

## 3. Entscheidungen und Annahmen
- **Bleiben, wie sie sind:** Orakelbecken, Auge der Zitadelle, Schlittenhof, Halvars Pass und Runas Deck. Regeln und Bosskämpfe hängen an ihrer Fläche. Halvars Pass und die Arenen haben K3 und K5 schon so entschieden.
- **Alte Aufträge** (Kennungen `s_…`, `z_…`, `f_…` in Spielständen) spielen weiter auf ihren alten Karten. Darum steht der alte Vorrat noch in den Gebietsdateien.
- **Grundrisse** der drei Landgebiete sind unverändert, Raumnummern und Merker damit auch.
- **Gesches Platz** (Glockenriff) braucht Felsen: Nur hinter ihnen ist man vor ihrem großen Schlag sicher. Es stehen jetzt immer mindestens vier, dafür gibt es einen neuen Test.
- **Offene Mitte** gibt es auf der Seekarte nicht: Dort muss die Raummitte begehbar sein.

## 4. Auffälligkeiten
### `cit_treasure`: im jetzigen Stand nicht mehr da
Der Roboter gewinnt allein **20 von 20** Läufen (vier Klassen, Startwerte 1 bis 5, Ø 6,9 min). Auch der Lauf aus dem Bericht von K5 (Startwert 5, Wächter) endet jetzt mit einem Sieg nach 8,6 min. K5 hat vor dem Einmischen der neuen Gegnerplätze gemessen; das ist die wahrscheinliche Ursache, geprüft habe ich sie nicht. Am Auftrag ist nichts geändert.

### `cit_dark`: lag am Spiel, nicht an der Karte
Ein Lauf im 20-Sekunden-Takt mitgeschrieben zeigt drei Ursachen, die sich gegenseitig verstärken:
1. **Die Gefahr stieg weiter, während man am ersten Riss kämpfte.** Wer wenig Schaden macht, braucht für die drei Brutkerne 3 bis 8 Minuten und stand dann schon bei Gefahr 3 bis 7. Damit wurden alle weiteren Trupps stärker.
2. **Rudel kamen ohne Pause.** Sobald höchstens einer übrig war, kam nach 15 Sekunden das nächste.
3. **Verfluchte Ritter in den Rudeln.** Drei Schildträger beschäftigen einen einzelnen Wächter gut 100 Sekunden.

Geändert in `src/data/quests/dark.ts`, **nur allein und zu zweit**: Die Uhr läuft im Kampf um einen Riss auf ein Viertel, nach jedem Rudel sind 12 Sekunden Ruhe, und Schildträger kommen nur noch mit den Trupps am Riss. Ab drei Spielern ist alles wie vorher. Das gilt für alle Aufträge der Art „Dunkle Stunde“.

| `cit_dark` allein, 4 Klassen, Startwerte 1 bis 6 | vorher | nachher |
|---|---|---|
| Siege | 11 von 24 | 17 von 24 |
| Ø Dauer der Siege | 12,6 min | 11,0 min |

Andere Aufträge der Art, vier Klassen, Startwerte 1 und 2: `frost_dark` 8 von 8 (vorher 7), `sea_dark` 8 von 8 (vorher 7), `chain_night` 7 von 8 (vorher 8). Bei `chain_night` deshalb mit Wächter und Seelenruferin über Startwerte 1 bis 8 nachgemessen: vorher und nachher je 15 von 16 Siegen, Ø 6,2 → 5,0 min.

Der Roboter schließt immer alle drei Risse. Der Auftrag ist schon nach dem ersten erfüllt; wer dann heimgeht, hat gewonnen. Ein Teil bleibt am Roboter: Er schlägt auf den nächsten Gegner statt gezielt auf die Brutkerne.

## 5. Gespielt mit den Robotern
Vier Klassen allein (Startwerte 4 bis 7) und zu viert (4 bis 6), passendes Level je Gebiet, Ø Minuten der Siege:

| Freie Expedition | allein vorher | nachher | zu viert vorher | nachher |
|---|---|---|---|---|
| Heiligtum | 5,1 | 5,1 | 4,9 | 4,9 |
| Zitadelle | 6,5 | 6,3 | 6,5 | 6,3 |
| Frostkrone | 8,4 | 8,5 | 7,7 | 7,7 |
| Nebelmeer | 11,0 | 12,2 | 11,2 | 12,3 |

Alle 76 Läufe vorher und alle 76 nachher gewonnen, keiner blieb hängen. In einer früheren Runde ging eine Fahrt im Nebelmeer verloren (Wächter, Startwert 1).

Danach kamen noch kleine Änderungen an Ortswahl, Wahrzeichen und Gesches Platz dazu. Darum auf dem Endstand noch einmal allein, Stufe 30, Startwerte 4 bis 7:
- **Zitadelle:** 16 von 16 Siegen, Ø 5,1 min.
- **Nebelmeer:** 16 von 16 Siegen, Ø 13,6 min statt vorher 11,9 min (gleiche Stufe). Die Fahrt dauert also rund 14 % länger. Vermutlich liegt es an den zusätzlichen Inselgrundrissen; im Einzelnen nachgemessen ist das nicht.
- **Heiligtum und Frostkrone** sind auf dem Endstand nicht noch einmal gespielt, zu viert auch die anderen beiden nicht.

## 6. Zeichenlast (852 × 393, `high`, ganze Karten)
| | Aufrufe Ø / höchstens vorher | nachher | Tsd. Dreiecke Ø / höchstens vorher | nachher |
|---|---|---|---|---|
| Heiligtum | 31 / 37 | 30 / 37 | 111 / 134 | 98 / 139 |
| Zitadelle | 31 / 40 | 30 / 37 | 122 / 150 | 111 / 143 |
| Frostkrone | 32 / 39 | 34 / 39 | 155 / 210 | 157 / 198 |
| Nebelmeer | 33 / 43 | 34 / 43 | 91 / 137 | 91 / 132 |

## 7. PC-Ansicht 1600 × 900
Heiligtum, Zitadelle und Frostkrone ganz (Startwert 4), Nebelmeer auch ganz; die drei Landgebiete teils vor den letzten kleinen Änderungen an der Ortswahl. Dabei gefunden und behoben:
- **Nebelmeer:** Löcher ins Leere stießen ans Meer, und die Wasserfläche endete dort ausgefranst (fünf Orte). Auf der Seekarte ist jetzt jedes Loch tiefes Wasser, über 60 Startwerte nachgezählt. Denselben Fehler hatte die Auftragskarte `sea_lures` („Wo der Nebel wohnt“); dort ist aus dem Loch ein Becken geworden.
- **Zitadelle:** Der Obelisk in der „Sternwarte ohne Himmel“ verdeckte den Kampf und ist jetzt niedriger.

Dazu je drei Räume aus Wald, Valtheris, Aschelande, Wüste, Kette, Land im Morgen und Unterstadt: keine Fehler gefunden.

**Hinweis:** Die freien Expeditionen dieser sieben Gebiete sind nicht Teil dieses Auftrags und haben weiter die alte Bauart mit viel ruhiger Fläche in der Mitte, am deutlichsten Kette und Land im Morgen. Der Baukasten `free_kit` lässt sich dort genauso einsetzen.

## 8. Geprüft
**Grün auf dem Endstand**
- `npx tsc --noEmit`, `laden` (Grenzen unverändert) und `core.exact`.
- `node e2e/karten-gleich.mjs`: 314 Karten (Startwert 7) in Node und Chromium gleich; kurz davor 596 Karten mit Startwerten 7 und 11.
- Alle Auftragskarten waren bitgleich zum Ausgangsstand (Startwerte 7 und 23, dazu vier alte Kennungen). Danach wurde nur `sea_lures` geändert (Abschnitt 7): 8 von 8 Siegen mit den Robotern.
- `tests/karten.frei.ts`, 61 Startwerte je Gebiet: alles erreichbar, nichts undicht. Die Zitadelle ist nach der letzten Änderung noch einmal gelaufen.

**Voller Testlauf** (119 Dateien: `world`, `party`, `quests`, `missions`, `ai`, `stages.carry`, `laden`, `core.exact` und Verwandte): 3385 grün, 5 rot, 4 übersprungen (schon vorher so). Danach kamen noch der niedrigere Obelisk, das Wasser statt der Löcher und der berichtigte Umzugstest dazu. Die davon berührten Dateien liefen noch einmal: grün bis auf die zwei bekannten in `quests.exit`. Der volle Lauf wurde nicht wiederholt.

**Vier Tests bleiben rot. Sie sind es im Ausgangsstand `cc397874` genauso**, dort einzeln nachgeprüft:
- `quests.exit`: `valtheris_rifts` (5,17 statt unter 5) und `cellar_dark` (7,81 statt unter 5), Weg vom letzten Riss zum Portal
- `ai.doors.a`: „zu 1“ (117,4 s statt unter 117)
- `world.wagon`: „lure,bridge,runner“

**Fünfter Test, behoben:** `stages.carry` im Nebelmeer. Der Test gab dem neuen Lauf nur die Geschichte vom Beginn des alten mit. Im Spiel lädt `App.handOver` den Spielstand vorher hoch, der Server liest daraus. Der Test macht das jetzt auch; geändert ist nur der Nachbau, keine Erwartung.

**Geänderte Prüfung in `ai.nav`:** Startwert 9010 der Zitadelle hatte mit den neuen Karten die gesuchte Engstelle nicht mehr. Dafür stehen jetzt 9001, 9109 und 9203. Mit dem alten Wegesucher schlagen sie nachweislich fehl.

**Nicht geprüft:** echte Telefone, Spiel zu viert über den Server auf den neuen Karten.

## 9. Werkzeuge
- `GEBIET=sanctum VON=1 BIS=60 npx vite-node tests/karten.frei.ts`: Wege, Erreichbarkeit, Dichtheit, Vielfalt und Bauzeit vieler freier Karten.
- `WAS=cit_dark,frei:sanctum KLASSEN=guardian,shade VON=1 BIS=6 [ZU=4] npx vite-node tests/karten.viele.ts`: Roboter über viele Startwerte und Klassen.

## 10. Gemeinsame Dateien (nur ergänzt)
| Datei | Was |
|---|---|
| `regions/wasser_kit.ts`, `sanctum_own.ts`, `heights_kit.ts` | Orte lassen sich spiegeln; in freien Karten weichen Löcher den Wegen aus. Für Aufträge ändert sich nichts |
| `regions/frostcrown_scenes.ts` | Feuerschalen am Weg dürfen in freien Karten über dem Abgrund stehen |
| `gen/sea/water.ts` (neu) | Anleger und Fahrwasser aus `sea/index.ts` herausgelöst, damit sich Vorrat und Bootsstrecken nicht gegenseitig einbinden |
| `src/sim/world/api.ts` | Truhen aus Kämpfen liegen auf ganzen Zentimetern, sonst verrutschten sie beim Umzug auf den Server |
| `src/sim/world/director.ts` | Der Wegweiser kennt im Nebelmeer den Raum auch, solange ein Signalfeuer wartet; vorher konnte er dort stehen bleiben |
| `tests/stages.carry.test.ts`, `tests/ai.nav.test.ts` | siehe Abschnitt 8 |
