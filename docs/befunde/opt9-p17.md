# Optimierung, Runde 9, P17: Zuflucht, Hall, Boss und Heimkehr, lange Läufe

Zweig `claude/leistung-p17`, Ausgangsstand für alle Vergleiche: `e4ac563c` (Fassung 95). Gemessen in WebKitGTK 2.52 und Chromium auf einem Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.** Alle Zahlen sind Rechenzeit dieses Rechners, keine Bildraten eines Telefons.

## 1. Kurzfassung
1. **Die bisherigen Messungen kannten nur die leere Zuflucht.** Nach der Geschichte stehen dort 18 Leute zum Ansprechen und rund 17 im Hintergrund. Ein Bild kostete dort gut doppelt so viel wie am Anfang, und beim Betreten stand das Spiel meist einmal 140 bis 400 ms still. Jetzt: längstes Bild 30 bis 45 ms, bei gleich langem Laden.
2. **Zuflucht mit 16 Personen:** 8,5 → 6,3 ms je Bild, zu viert 7,3 → 5,6 ms, in der Zeit nach der Ankunft, in der früher noch vorgebaut wurde.
3. **Heimkehr nach dem ersten Boss:** längstes sichtbares Bild 498 → 223 ms (Spannen 473–554 und 182–227), am Schnitt vom Kapitelfilm ins Spiel.
4. **Hall:** Das Einsetzen kostet in WebKit 7 bis 21 ms je Raum, zwei- bis dreimal je Ort, also mehr als angenommen. Es liegt jetzt vollständig hinter dem Ladebild. Der Klang ist unverändert.
5. **Nicht besser geworden:** die ersten Sekunden der leeren Zuflucht (neuer Spielstand), der Ruck von 30 bis 40 ms beim Tod des Bosses und der Auftritt des Bosses.

## 2. Ursachen
**Zugezogene.** Gerettete, Tarik, Swantje und Onno, dazu Ecken, Jagdbrett und Hafen stellt die Simulation erst mit ihrem ersten Schritt hin. Figuren und Gegenstände entstanden deshalb alle im ersten Bild. Dasselbe galt für die Leute im Hintergrund, sobald ihre Dateien noch unterwegs waren.

**Hinter einem Film fiel die Generalprobe aus.** Nach dem ersten Boss baut sich die Zuflucht hinter dem Kapitelfilm auf. Dort übersprang das Spiel die Probe des ersten Bildes. Außerdem galt beim ersten Bild noch die nahe Kamera des Films, also trugen Held und Begleiter ihr feinstes Netz.

**Vorbau für alle Gebiete.** Mit allen elf Gebieten rechnete er rund 40 s lang in jedes Bild hinein, zusammen 4,1 s Rechenzeit, auch für Gebiete, in die an diesem Abend niemand geht.

**Blick voraus.** Die Frage „Welcher Auftrag käme in jedem Gebiet?“ las je Gebiet die Stände aller Kapitel, bei elf Gebieten über hundertmal in einem Bild.

**Nahmodelle.** Geht man auf jemanden zu, entsteht sein feines Modell in Schritten. Lag die Datei inzwischen wieder gepackt, entpackte der nächste Schritt sie am Stück (bis 60 ms).

## 3. Änderungen
| | Änderung | Wo |
|---|---|---|
| 1 | Zugezogene entstehen in Schritten hinter dem Ladebild | `render/stage.ts` (`settlers`) |
| 2 | Eine Probewelt sagt vorher, was der erste Schritt hinstellt; es wird vorab gebaut. Die echte Welt bleibt unberührt | `LocalSession.foresee`, `GameSession.soon`, `environment/interactables.ts` |
| 3 | Leute im Hintergrund entstehen in Schritten und immer in der dafür vorgesehenen Feinheit (siehe Abschnitt 5) | `environment/folk.ts`, `figures/index.ts` |
| 4 | Generalprobe auch hinter einem Film, mit der Kamera der Welt statt der des Films | `Renderer.dressing` |
| 5 | Vorbau: 1 statt 2 ms je Bild, auf Mittel und Niedrig ungefragt nur die zwei wahrscheinlichsten Gebiete. Die übrigen hinter einem bildfüllenden Fenster (6 ms, dort zeichnet niemand) oder auf Wahl am Portal | `render/stage.ts`, `App.likely` |
| 6 | Kapitelstände je Blick voraus nur einmal lesen | `meta/chapters.ts` (`atOnce`) |
| 7 | Nahmodelle vor dem Bau in Schritten entpacken | `figures/index.ts` (`closeShape`) |
| 8 | Hall rechnet und sitzt hinter dem Ladebild | `audio/reverb.ts` (`ahead`) |
| 9 | Standbild des Helden und Film „Die Kater“: ruhende Netze nebenher statt am Stück entpacken | `render/still.ts`, `film/sets/h_kater.ts` |

`src/sim` ist unverändert. `src/contracts` hat nur zwei freiwillige Ergänzungen (`GameSession.soon`, `AudioApi.surround`).

## 4. Vorher und nachher
Mitte (kleinster bis größter Lauf), ms. Der Prüfrechner war je nach Tageszeit verschieden schnell, vergleichbar sind nur Werte derselben Zeile. Die Fassungen liefen immer im Wechsel.

**Die ersten zehn Sekunden** (`hauptfaden.mjs --anfang 10 --echt --titel 6`, WebKit)

| | späte Zuflucht, je 6 Läufe | | neuer Spielstand, je 4 Läufe | |
|---|---|---|---|---|
| | vorher | nachher | vorher | nachher |
| längstes sichtbares Bild | 164 (141–403) | 36 (30–45) | 35 (26–53) | 39 (32–63) |
| längstes Bild hinter dem Ladebild | 333 (0–434) | 63 (57–64) | 47 (0–59) | 47 (0–47) |
| Mittel | 12,1 (11,7–12,6) | 10,8 (10,2–10,9) | 7,7 (7,2–8,3) | 7,7 (6,8–8,0) |
| p99 | 30,4 (25,9–31,3) | 25,9 (22,3–28,3) | 20,9 (16,6–23,6) | 18,2 (16,9–21,4) |
| Bilder über 8 ms | 536 (461–555) | 414 (352–450) | 166 (138–210) | 159 (101–207) |
| Ladebild geht auf nach | 9852 (8692–10103) | 9276 (9002–9985) | 6539 (6052–6784) | 6655 (6073–6716) |

Bei neuem Spielstand gibt es keinen belegten Gewinn.

**Dauerlast** (`hauptfaden.mjs --szene …`, WebKit, 600 Bilder nach 40 s Vorlauf, beide Fassungen nebeneinander, gleicher Fingerabdruck der Welt, je ein Lauf)

| Zuflucht nach der Geschichte | vorher: Mittel / p99 | nachher |
|---|---|---|
| allein | 6,4 / 12,8 | 5,5 / 8,1 |
| zu viert (drei Mitspieler) | 7,3 / 11,7 | 5,6 / 8,4 |
| 16 Personen (15 Besucher) | 8,5 / 13,8 | 6,3 / 10,5 |

Der Gewinn ist der Vorbau, der vorher noch lief. Nach 40 s ist er auch im alten Stand zu Ende, danach sind beide gleich schnell. Dazu kommen zu viert rund 1,0 und mit 16 Personen 1,4 ms für Stil und Anordnung der Namensschilder (Abschnitt 7).

**Vorbau in der späten Zuflucht** (ein Lauf): Vorher rechnete er 39 Abschnitte zu 60 Bildern lang, zusammen 4,1 s. Jetzt entstehen ungefragt zwei Gebiete mit zusammen 1,3 s.

**Aufbruch** (Zuflucht 8 s, Portal auf, Gebiet wählen, 2,5 s, los; WebKit, je drei Läufe), ms bis zum Bild: Zitadelle 4425 / 4600 / 5159 → 3263 / 4301 / 5025, Morgenland 7547 / 6961 / 7183 → 6768 / 6302 / 7586. Dass nicht mehr alles vorgebaut ist, kostet hier also nichts.

**Blick voraus** in der späten Zuflucht, ms je Lauf: 18,0 / 9,8 / 10,7 / 6,7 und 16,5 / 9,2 / 13,4 / 8,8 → 7,8 / 2,2 (ein Lauf; was unter 2 ms blieb, wird nicht genannt).

**Bosskampf bis Rückkehr** (`bosskampf.mjs`, Wald, WebKit, je drei Läufe), längstes Bild

| | vorher | nachher |
|---|---|---|
| Ankunft | 37 (31–48) | 35 (32–46) |
| Auftritt des Bosses | 40 (33–48) | 36 (35–44) |
| Phasenwechsel (1 und 2) | 18 (12–20) | 16 (13–18) |
| Tod des Bosses | 39 (38–46) | 41 (39–48) |
| „Sieg“ im Bild | 18 (13–18) | 14 (14–17) |
| Abrechnung | 61 (50–65) | 52 (52–59) |
| Kapitelfilm | 183 (171–204) | 201 (161–248) |
| **Zuflucht** | **498 (473–554)** | **223 (182–227)** |
| Zuflucht, p99 | 85 (76–137) | 58 (32–73) |

Nur die Zuflucht ist belegt besser. Im Film „Die Kater“ packte der alte Stand beim Zudecken zwei Netze mit 3,5 MB am Stück aus (in Chromium 76 ms für dieses Bild), jetzt keines mehr. Seine größten Hänger liegen noch davor, solange die Kulisse entsteht.

**Hall einsetzen** (`hall.mjs`)

| | vorher | nachher |
|---|---|---|
| WebKit, je Raum | 9 bis 33 ms, 9 von 10 im sichtbaren Spiel | 8 bis 22 ms, 12 von 12 hinter dem Ladebild |
| Chromium, je Raum | 4 bis 11 ms, 5 von 5 im sichtbaren Spiel | 5 bis 17 ms, 5 von 5 hinter dem Ladebild |

In WebKit blieb der Tonkontext hier ohne Nutzergeste angehalten; der Aufruf kostet trotzdem diese Zeit. Hinter einem Film ohne Ladebild gilt der bisherige Weg.

**Speicher** (`speicher.mjs`, Wald und Zitadelle, ein Lauf), MB: nach langer Rast am Feuer RSS 516 → 458, Heap 68,5 → 59,1, Rohfelder 136 → 108. Höchste Spitze 851 → 832.

## 5. Gleiches Bild
| Kern | Umfang | Ergebnis |
|---|---|---|
| Chromium, iPhone quer bei doppelter Dichte, Mittel | Zuflucht, Wald, Lauf, Gefecht, Bosse in Wald und Heiligtum, Nebelmeer, Himmelskette, Film | 9 von 9 bildpunktgleich |
| WebKit, 852 × 355 | Zuflucht, Wald, Gefecht, Boss Wald, Nebelmeer, Film | 6 von 6 bytegleich |
| Chromium, bewohnte Zuflucht an vier Orten, ohne die Leute | neu: `zuflucht-gegen.mjs` | 4 von 4 bildpunktgleich |
| WebKit, bewohnte Zuflucht an drei Orten, ohne die Leute | ebenso | 3 von 3 bildpunktgleich |

- **Die Leute selbst** lassen sich nicht punktweise vergleichen: Ihre Haltung beginnt an einer zufälligen Stelle. Neunfach vergrößert angesehen, kein Unterschied außer der Haltung.
- **Eine Änderung am Netz:** Leute im Hintergrund trugen beim ersten Besuch ein etwas feineres Netz als vorgesehen und beim zweiten das vorgesehene. Jetzt tragen sie immer das vorgesehene, 0 bis 8 % weniger Dreiecke.
- **Hall:** Ein Test rechnet die Räume mit und ohne Vorarbeit und vergleicht sie Wert für Wert. Er ist jetzt schon beim ersten Bild da statt kurz danach.
- **Nicht geprüft:** Hochformat, Stufe Hoch, der Film „Die Kater“ im Bildvergleich.

`zustaende.mjs`: nach dem Ladebild 0 neue Zeichenzustände, Vorrat höchstens 95 von 96.

## 6. Lange Läufe
`dauerlauf.mjs`, 32 Minuten in Echtzeit, Chromium: acht Expeditionen in fünf Gebieten mit Boss oder Abbruch nach fünf Minuten, dazwischen die Zuflucht mit allen Fenstern. Stand in der Zuflucht nach Müllabfuhr:

| Besuch | 2 | 4 | 6 | 9 |
|---|---|---|---|---|
| JS-Speicher (MB) | 82,4 | 85,8 | 88,3 | 88,2 |
| Rohfelder (MB) | 190 | 188 | 188 | 186 |
| Netze | 117 | 118 | 118 | 120 |
| Texturen / Programme | 43 / 87 | 43 / 88 | 43 / 88 | 43 / 88 |
| Szenenknoten | 233 | 233 | 233 | 233 |
| Zuhörer | 293 | 293 | 295 | 294 |
| Tonknoten | 122 | 122 | 130 | 126 |
| Knoten im Dokument | 3143 | 3393 | 3520 | 3836 |
| Grafikpuffer (Anzahl / MB) | 679 / 34 | 687 / 35 | 704 / 35 | 760 / 36 |
| Rechenzeit je Bild, Mitte / p99 | 4,7 / 14,7 | 4,6 / 13,5 | 4,9 / 11,0 | 4,5 / 9,5 |

- **Nichts wächst ohne Ende, die Rechenzeit steigt nicht.** Der JS-Speicher steht ab der sechsten Runde.
- Knoten im Dokument wachsen mit dem Gepäck (0 → 31 Gegenstände).
- Grafikpuffer: 81 mehr, zusammen rund 1 MB. In gezielten Wiederholungen (sechs- bis siebenmal Gebiet und zurück, dazu Kampf, Boss oder Fenster) blieb ihre Zahl genau gleich. Ich halte es für volle Vorräte, belegt ist die Herkunft nicht.
- **Fenster offen:** `leerlauf.mjs` in Zuflucht und Wald: 0 Zeichenaufrufe hinter jedem bildfüllenden Fenster, keine unsichtbare Endlosbewegung, Rechnen 24 bis 56 ms je Sekunde. Hinter dem ersten Fenster nach der Ankunft mehr, dort läuft der Vorbau.
- **Seite im Hintergrund:** Der Bildtakt ruht, der einzige eigene Sekundentakt (`main.ts`) kehrt sofort um, der Ton hält an. Nachgelesen, nicht gemessen.
- **Wärme** lässt sich hier nicht messen. Weniger wurde die Rechenarbeit nach der Ankunft: 1,3 statt 4,1 s Vorbau, solange niemand ein Fenster öffnet.

## 7. Verworfen
| Idee | Ergebnis |
|---|---|
| Bewohner, die sich kaum regen, nur jedes zweite oder dritte Bild rechnen (Abweichung höchstens 2 mm) | Gebaut und gemessen: Sie regen sich fast immer, gespart wurden rund 10 % ihrer Haltungen |
| Probekampf hinter dem Ladebild: Der Boss tritt in einer Probewelt auf und fällt | Auftritt im Spielkern 9 → 5 ms, das längste Bild blieb gleich (Tod 33–37 → 33–65) |
| Geschichte nach dem Bosstod erst ein Bild später melden | Zusammen mit dem vorigen gemessen, kein Gewinn |
| Filmkulissen je Art einen Schattierer in Auftrag geben | 162–246 → 184–198 ms, nicht zu trennen. Der große Brocken liegt vor dem Filmstart im Dunkeln |
| Namensschilder mit `contain` und `will-change` | 1,39 → 1,30 bis 1,36 ms, Spannen überlappen. Jedes wandernde Schild kostet WebKit rund 0,1 ms |
| Haut der Gefallenen auch für Bewohner vorab | 30 ms je Figur und damit gut 0,5 s längeres Laden. Sie fallen nie |

## 8. Offen
1. **iPhone:** alles. Ein neuer Gerätebericht fehlt weiter.
2. **Neuer Spielstand, erste zwei Sekunden:** rund 10 ms je Bild, weil der Browser den Programmtext noch nicht übersetzt hat (38 % der Proben in der langsamen Stufe „Baseline“). Jede Vorarbeit dagegen verlängerte das Ladebild.
3. **Tod (rund 40 ms) und Auftritt (rund 36 ms) des Bosses:** je ein Bild, verteilt auf Anzeige, Spielkern, Effekte und Ausgangsportal. Kein einzelner Verursacher.
4. **Schnitt vom Kapitelfilm in die Zuflucht:** noch rund 0,2 s. Der größte Teil ist das Übersetzen der Schattierer für das Standbild des Helden.
5. **Im Dauerbetrieb** teilen sich in der späten Zuflucht Zeichnen (2,3 ms) und die Haltung der Bewohner (1,6 ms) die Zeit. Beides ist in früheren Runden schon ausgefeilt.

## 9. Am Gerät prüfen
1. Mit weit fortgeschrittenem Spielstand vom Titel ans Feuer: Das Ladebild soll weich aufgehen und danach nichts stocken.
2. Den Wald bis zum Hohlen Hirsch spielen, den Kapitelfilm ansehen und auf den Moment achten, in dem die Zuflucht erscheint.
3. Mit `?messen` zehn Minuten in der Zuflucht stehen: Spalte „Rechnen“ und ob das Gerät warm wird.
4. Mit Ton in die Zuflucht und in den Wald: kein Ruck in den ersten zwei Sekunden.

## 10. Werkzeuge
- **Repariert:** `ruckler.mjs` läuft durch Boss und Heimkehr. Der Testspieler gab auf, sobald ihm der Boss davonsprang, und die Heimkehr wartete den Kapitelfilm nicht ab. `dauerlauf.mjs` brach beim Start ab.
- `hauptfaden.mjs --szene spaet,voll,gruppe`: Zuflucht nach der Geschichte, allein, mit 15 Besuchern, mit drei Mitspielern.
- `bosskampf.mjs`: vom Aufbruch bis zurück ans Feuer, jedes Bild nach Abschnitten, auch in WebKit.
- `hall.mjs`: wann und wie lange der Hall einsetzt.
- `zuflucht-gegen.mjs`: Bildvergleich der bewohnten Zuflucht zweier Bauten. `bildlast.mjs` kennt nur die Karte.

## 11. Prüfstand
- Typprüfung und `npm run build` (Spiel und Editor) sauber.
- Auf dem Endstand des Programms: 238 Testdateien, 5677 Tests bestanden, 2 ausgelassen (schon vorher so angelegt), keiner fehlgeschlagen. Das sind `app`, `figures`, `render`, `film`, `audio`, `laden`, `meta`, `vorrat` und `stages.doorschapter`. Die Tests der Oberfläche (`ui`) liefen nur auf einem Zwischenstand, ebenfalls ohne Fehler. **Die volle Reihe habe ich hier nicht laufen lassen**, sie läuft in der CI.
- Keine Grenze angehoben, kein Test gelockert oder übersprungen.
- **Neue Tests:** `audio.reverb` (gleiche Räume mit und ohne Vorarbeit, alter Hall klingt weiter), dazu je einer oder zwei in `app` (Vorhersage der Probewelt stimmt genau, echte Welt unberührt), `render.stage` (nur zwei Gebiete ungefragt, Zugezogene in Schritten), `render.stock` (vorab Gebautes bleibt dasselbe Objekt oder verschwindet) und `stages.doorschapter` (gesammelte Abfrage gleich der einzelnen).
