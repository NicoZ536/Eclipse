# Fehlersuche: das ganze Spiel noch einmal durchgespielt (Paket Q5)

Zweig `claude/fehler-q5`, Grundlage Fassung 95. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| 1 | Jeder Bosskampf, allein ohne stehenden Begleiter oder wenn die ganze Gruppe zugleich fällt | **Fiel der letzte Held im selben Schritt wie der Boss, galt der gewonnene Kampf als Niederlage** | Die Niederlage wurde vor der Regie geprüft, der Sieg erst danach erkannt | Erst die Regie, dann die Frage, ob noch jemand steht (`updateDefeat`). Der Sieg richtet die Gefallenen wie vorgesehen auf; gilt ebenso für Auftragsende und Türen | `tests/world.lastblow.test.ts`, scheiterte vorher |
| 2 | Heiligtum, „sanctum_altars“, allein | **Programmfehler, wenn der Held am Boden lag, während sein Begleiter das letzte Siegel brach** | Der Höhepunkt suchte einen stehenden Helden und fand keinen | Jeder Höhepunkt wartet, bis wieder jemand steht (`quests/moments.ts`) | `tests/quests.downed.test.ts`, scheiterte vorher |
| 3 | Nach Sieg und Portal, in den drei Sekunden bis zur Abrechnung | Der Held konnte noch getroffen werden und umfallen; das zählte als Sturz, und durch den Gang ging es mit 40 % Leben weiter | Gegner kämpften weiter, Schaden galt weiter | Nach dem Sieg nehmen Helden keinen Schaden mehr (`damage.ts`) | `tests/world.lastblow.test.ts`, vorher nachgestellt |
| 4 | Bossansage am oberen Rand (Telefon und PC) | Beim Ausblenden lag die Tafel kurz auf Bossleiste, Zuständen und Ortstitel | Sie blendete erst aus, als die Leiste schon kam | Sie ist fort, bevor die Leiste erscheint (`INTRO_FADE`) | `tests/ui.intro.test.ts` |
| 5 | Volles Gepäck | Die Warnung „Dein Gepäck ist übervoll“ blieb aus, wenn zwei Funde zugleich über die Grenze führten oder es schon vorher darüber war | Verglichen wurde auf genau ein Stück zu viel | Einmal je Lauf, sobald die Grenze überschritten ist (`BagWatch`) | `tests/ui.bagwatch.test.ts` |
| 6 | Bosskampf im Nebelmeer, PC | Eine Meldung lag bis zu 0,3 s auf der Gezeitenanzeige | Bekommt der Boss einen Zustand, rückt alles unter seiner Leiste tiefer; neu vermessen wurde erst bei der nächsten Runde | Kommt oder geht eine Zeile unter der Leiste, wird sofort neu vermessen (`boss.ts`) | kein eigener Test, Bild vorher; danach in 30 weiteren Bildern desselben Bosses am Telefon nicht mehr gesehen |
| 7 | Nachruf auf einen Boss, heller Boden (Albrecht, Nebelmeer) | Helle Schrift auf hellem Boden, schlecht zu lesen | kein Grund hinter dem Text | dunkler Grund wie bei den Meldungen (`hud.css`) | Bild vorher und nachher (Runa) |
| 8 | Fähigkeiten am PC | Abklingzeit zeigte kurz „0,0“ | auf Zehntel gerundet | nie unter „0,1“ | `tests/ui.hud.test.ts` |
| 9 | Abrechnung nach kurzem gemeinsamem Lauf | „Du spielst jetzt mit Nyx.“ erschien erst auf der Abrechnung | Meldungen, die auf einen Platz warten, gingen auf den nächsten Bildschirm mit | Begrüßungen entfallen mit dem Ende der Mission, Abschiede und Störungen bleiben | `tests/ui.social.test.ts` |
| 10 | Einsteigerhinweise am Telefon | „Halte unten ‚Truhe öffnen‘ gedrückt“ stand weiter da, obwohl die Taste fort war | Der Hinweis lief seine volle Zeit | Er geht mit dem Ding, das er nennt; wer ihn kaum lesen konnte, sieht ihn beim nächsten wieder | `tests/ui.hint.interact.test.ts` |
| 11 | Pause am Telefon, Schrift 1,3 | Das Ortsschild verdeckte den eigenen Helden ganz | Schild liegt auf dem Bild | Streifen über dem Bild wie schon bei 283 Punkten (`crowded`) | `e2e/groesse.mjs --finger`, Bild |
| 12 | Segenswahl bei 283 Punkten mit Tastatur | Die Tastenziffer lag auf dem Zeichen | beides links oben | Ziffer rechts | Bild |
| 13 | **Kleines Fenster am PC (800 × 600, 1024 × 500), Schrift 1,3** | Pause und Gepäck fielen übereinander: Knöpfe auf Knöpfen, Werte und Lagerbild nicht zu sehen | Die Schrift wuchs ohne Rücksicht auf die Fenstergröße | Sie wächst nur, soweit das Fenster sie trägt (`core/rem.ts`). Tablets, Telefone und Fenster ab etwa 1130 × 740 bleiben, wie sie waren | `tests/ui.rem.test.ts`, `e2e/groesse.mjs` |
| 14 | Dasselbe auch bei normaler Schrift | „Filter“ auf „Schmuck“, „Weiter“ auf „Zum Titel“, Ortsschild auf den Zahlen; im schmalen hohen Fenster Bossname auf dem Gefährten | Spalten zu breit | eigene Regeln für Fenster unter 960 Punkten (`bag.css`, `talk.css`, `hud.css`) | `e2e/groesse.mjs` |

**Änderungen an der Simulation (`src/sim`):** Nr. 1 (`World.ts`, `combat/downed.ts`), Nr. 2 (`world/quests/moments.ts`), Nr. 3 (`combat/damage.ts`). Alle drei rechnen ohne DOM, Zufall und Uhr und gelten im Browser und im Dienst gleich. Nr. 1 verschiebt nur, wann im Schritt nach der Niederlage gefragt wird.

## Geprüft

**Ohne Bild, mit dem Laufbot**

| Was | Umfang | Ergebnis |
|---|---|---|
| Hauptreise vom neuen Spielstand bis zum Herz der Eclipse, mit erspielter Ausrüstung | alle vier Klassen, je 147 Aufträge | alle geschafft, keine Niederlage, kein Hänger |
| Jeder Auftrag der neun Kapitel ab der Aschelande | 708 Läufe, vier Klassen, neue Startwerte, mit gestellter Ausrüstung | kein Hänger, kein Programmfehler. In 30 Läufen fiel der Held: Seelenrufer 13, Schattenläufer 9, Wächter 6, Arkanist 2 |
| Aufträge mit Besuch jedes Raums | rund 1.300 Läufe, darunter Wald, Valtheris und Heiligtum vollständig | Fund 2. Die übrigen Hänger lagen am Bot, der beim Rundgang in versperrte Räume wollte oder nicht rudern kann; einen Fall davon habe ich im Bot behoben |
| Störlauf: Helden und Begleiter stürzen, Verbindungen reißen ab, jemand geht oder kommt dazu, jeweils zufällig | rund 1.160 Läufe allein, zu zweit, zu dritt und zu viert: Aufträge, Jagden, freie Expeditionen samt Ereignissen | kein Programmfehler, kein Auftrag ohne Ende. Die freie Seefahrt kann er nicht |
| Kapitel „Die Kette hinauf“ mit erspieltem Schattenläufer | alle zwölf Aufträge | geschafft |

**Mit Bild** (Chromium, Grafik auf dem Prozessor). Der Bot spielt ohne Bild vor, fotografiert wird Ankunft, Kampf, Ziel, jede Bossphase, Ende, Portal und Abrechnung (`e2e/augen.mjs`):

- 852 × 393: Hirsch, Wächter, Orakel, Karhaz, Herz der Eclipse, Edda.
- 1600 × 900: Nesrin, Arnulf, Runa, Osric, Albrecht.
- 852 × 283: Runa, Ulf im Jägerhaus, der Torwächter.
- Ende des ersten Kapitels: Dornensiegel, Vorfilm, Hirsch, Abrechnung mit neuem Gebiet, danach die Gespräche aller Bewohner.
- Neues Spiel bis zum Portal: Anfangsfilm, erste Mission, Film „Laterne“, Talla und Brannoc, mit dem Schattenläufer bei 852 × 393 (`prolog.mjs`).
- Neues Spiel, erste Mission (übersprungen), erste Gespräche, die ersten drei Aufträge und Neuladen mit echten Tipps (`kapitellauf.mjs`).

**Mit echten Fenstern am eigenen Dienst**

| Lauf | Ergebnis |
|---|---|
| `gesamt`: Konto, zweites Gerät, gemeinsamer Sieg, Neustart des Dienstes | bestanden |
| `coop`: bis vier Geräte, Abriss, genau eine Buchung | bestanden |
| `dinge-zuzweit`: alle 14 Teile | bestanden. Der Teil „fassung“ suchte noch den alten Wortlaut „Hauptmenü“, der Prüflauf ist angepasst |
| `randfaelle`: Abriss im Bosskampf, in der Segenswahl, beim Sieg; verdeckte Seite | bestanden |
| `miteinander`: zu viert, volle Zuflucht | bestanden |
| `filme-gemeinsam`: zwei, drei, verdeckt und hochkant | bestanden. Im langen Lauf riss einmal eine Zeitmessung (Film lief beim zweiten Gerät langsamer als erwartet), allein wiederholt bestand sie |

**Seltene Lagen:** Fenstergröße im Kampf, im Gepäck, in der Pause und in der Segenswahl je sechsmal gewechselt, mit Schrift 1,3, weniger Bewegung, hohem Kontrast und ohne Ton (`e2e/groesse.mjs`, Finger und Maus). Gamepad nachgestellt, Tastatur und Maus, volles Gepäck (`shots.mjs`). Wildes Tippen in Zuflucht und Wald, zwölf Runden (`tippen.mjs`). Sieg und Sturz zugleich: Funde 1 bis 3.

**Offene Punkte aus `fehler-mehrspieler.md`, Abschnitt 7:** Die dort genannten sieben gescheiterten Tests bestehen heute alle. An den drei Abwägungen für die Leitung (Funkloch über 0,75 s, Schutz bei Trennung, Kettenblitz auf ein älteres Bild) ist nichts geändert.

## Offen und ungeprüft

- Nicht im Bild gesehen: die meisten freien Aufträge und Ereignisräume, die Bosse der übrigen sieben Türen, die Hauptleute vom Jagdbrett, die freien Aufstiege, die Einzelheiten der 21 Filme. Ihre Regeln laufen in den Läufen ohne Bild mit.
- Kein Boss wurde in allen drei Bildschirmgrößen angesehen.
- Im Zeitraffer bleiben Sprechtexte und Meldungen länger stehen als im Spiel. Ob sie im echten Takt richtig abgelöst werden, sagen diese Bilder nicht.
- Seelenrufer verlieren mit gestellter Ausrüstung in späten Etappen öfter als die anderen. Mit erspielter Ausrüstung war in der Hauptgeschichte nichts davon zu sehen. Nicht geändert, das ist eine Frage der Balance.
- Im schmalen hohen Fenster am PC (600 × 800) liegt ein Zustandszeichen auf der Zeile eines Fundes, und bei 800 × 600 verdeckt das Ortsschild der Pause weiter den Kopf des Helden. So belassen.
- Anfangsfilm und erste Mission im Bild nur mit dem Schattenläufer und nur bei 852 × 393 gesehen.
- Echte Geräte, Safari und Firefox: in diesem Paket nicht geprüft.

## Werkzeuge

| Lauf | Zweck |
|---|---|
| `e2e/augen.mjs <ordner> <aufträge>` | ein Auftrag von der Ankunft bis zur Abrechnung in rund 30 Bildern, etwa anderthalb Minuten |
| `e2e/groesse.mjs <ordner> [--finger]` | Fenstergröße mitten im Spiel, mit allen Hilfen zugleich |
| `tests/quests.stoerung.ts` | Störlauf; `PARTY`, `SEEDS`, `PART`, `FREI=1`, `JAGD=1` |

## Abschlussprüfung

- `npm run build` (mit Typprüfung): ohne Fehler, auf dem Endstand.
- `tests/laden.test.ts`: 26 bestanden, auf dem Endstand, Grenzen unverändert.
- Alle Oberflächentests und die neuen Tests zu Sieg und Sturz: 39 Dateien, 506 Tests bestanden, auf dem Endstand.
- Größerer Lauf mit 143 Testdateien und 2.987 Tests: bestanden, aber vor dem letzten Umzug der Stilregeln. Die volle Reihe läuft in der CI, ihr Ergebnis habe ich nicht abgewartet.
- `e2e/groesse.mjs` nach dem Umzug: keine Überlappung mehr gemeldet.
