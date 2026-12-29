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
| Nebelmeer | `gen/sea/pool.ts`, 22 Orte nur hier | 54 → 84 | 17 % → 13 % |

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

Der Roboter schließt immer alle drei Risse. Der Auftrag ist schon nach dem ersten erfüllt; wer dann heimgeht, hat gewonnen. Ein Teil bleibt am Roboter: Er schlägt auf den nächsten Gegner statt gezielt auf die Brutkerne.

## 5. Gespielt mit den Robotern
Vier Klassen allein (Startwerte 4 bis 7) und zu viert (4 bis 6), passendes Level je Gebiet, Ø Minuten der Siege:

| Freie Expedition | allein vorher | nachher | zu viert vorher | nachher |
|---|---|---|---|---|
| Heiligtum | 5,1 | 5,1 | 4,9 | 4,9 |
| Zitadelle | 6,5 | 6,3 | 6,5 | 6,3 |
| Frostkrone | 8,4 | 8,5 | 7,7 | 7,7 |
| Nebelmeer | 11,0 | 12,2 | 11,2 | 12,3 |

Alle 76 Läufe vorher und alle 76 nachher gewonnen, keiner blieb hängen. Danach kamen noch kleine Änderungen an der Auswahl der Orte, an Wahrzeichen und an Gesches Platz dazu; sie sind nur mit den Tests geprüft. In einer früheren Runde ging eine Fahrt im Nebelmeer verloren (Wächter, Startwert 1).

## 6. Zeichenlast (852 × 393, `high`, ganze Karten)
| | Aufrufe Ø / höchstens vorher | nachher | Tsd. Dreiecke Ø / höchstens vorher | nachher |
|---|---|---|---|---|
| Heiligtum | 31 / 37 | 30 / 37 | 111 / 134 | 98 / 139 |
| Zitadelle | 31 / 40 | 30 / 37 | 122 / 150 | 111 / 143 |
| Frostkrone | 32 / 39 | 34 / 39 | 155 / 210 | 157 / 198 |
| Nebelmeer | 33 / 43 | 34 / 43 | 91 / 137 | 91 / 132 |

## 7. PC-Ansicht 1600 × 900
Heiligtum, Zitadelle und Frostkrone ganz (Startwert 4), vom Nebelmeer die zweite Hälfte der Karte (Wrackstrand und Runas Wacht). Dazu je drei Räume aus Wald, Valtheris, Aschelande, Wüste, Kette, Land im Morgen und Unterstadt: keine Fehler gefunden.

**Hinweis:** Die freien Expeditionen dieser sieben Gebiete sind nicht Teil dieses Auftrags und haben weiter die alte Bauart mit viel ruhiger Fläche in der Mitte, am deutlichsten Kette und Land im Morgen. Der Baukasten `free_kit` lässt sich dort genauso einsetzen.

## 8. Geprüft
@@PRUEF@@

## 9. Werkzeuge
- `GEBIET=sanctum VON=1 BIS=60 npx vite-node tests/karten.frei.ts`: Wege, Erreichbarkeit, Dichtheit, Vielfalt und Bauzeit vieler freier Karten.
- `WAS=cit_dark,frei:sanctum KLASSEN=guardian,shade VON=1 BIS=6 [ZU=4] npx vite-node tests/karten.viele.ts`: Roboter über viele Startwerte und Klassen.

## 10. Gemeinsame Dateien (nur ergänzt)
| Datei | Was |
|---|---|
| `regions/wasser_kit.ts`, `sanctum_own.ts`, `heights_kit.ts` | Orte lassen sich spiegeln; in freien Karten weichen Löcher den Wegen aus. Für Aufträge ändert sich nichts |
| `regions/frostcrown_scenes.ts` | Feuerschalen am Weg dürfen in freien Karten über dem Abgrund stehen |
| `gen/sea/water.ts` (neu) | Anleger und Fahrwasser aus `sea/index.ts` herausgelöst, damit sich Vorrat und Bootsstrecken nicht gegenseitig einbinden |
