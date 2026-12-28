# Helden, Begleiter, Bewohner und Filmfiguren: Griff, Haltung und Netz

Stand 28.12. Grundlage sind die echten Modelle aus `src/render/imported`.

## Wie geprüft wurde

- **Gemessen** (`tests/figures.griff.*`, Messstand `figures.griff.kit.ts`): jede Klasse mit jeder Waffenart in 18 Grundbewegungen und allen Fähigkeiten samt Sondergegenständen; alle 332 Kombinationen aus Klasse und eigenem Waffen- oder Nebenhandstück in Stand, Lauf, Wache, Betäubung und den ersten Angriffen; Begleiter mit Kampf, Fähigkeiten und Gesten; alle Bewohner und Gäste samt Spielarten (72 Kennungen) mit Gang, Gesten, Dank, Schreck und Tagwerk.
- **Von Auge** (Vorschau `figures.html`, vergrößert): jede Figur einzeln im Stand rundum, in der ersten Ruhegeste und im Porträt mit den Netzen der Gesprächskamera. Helden mit allen zwölf Waffenarten in je vier bis sechs Fähigkeiten sowie mit verstauter Waffe. Filmfiguren in Standbildern aller zwölf Filme.
- **Grenzen der Messung:** Waffe im Leib höchstens 10 cm, im Knien, Wanken und Fallen an den Beinen 16 cm (Gewand über dem Bein), zweite Hand höchstens 5 cm vom Schaft, Handgelenk höchstens 78°, kein Sprung über 165 rad/s. Gezählt wird, was sechs Bilder anhält. Der eigene Oberarm der Waffenhand zählt nicht, weil Ärmel und Schulterstücke dort anliegen. Liegt eine Figur tot, dürfen Schildrand und Totemkopf bis 16 cm einsinken.

## Ursachen, die mehrere Figuren betrafen

| Gesehen | Ursache | Behoben | Nachgeprüft |
|---|---|---|---|
| Schwarze Flecken und Streifen an Schultern und Kragen, schwebende Stücke am Hals (Ragna, Swantje, Talla, Maera, Händler, Renn und sieben weitere) | Keine Farbe, sondern offene Schnittkanten: Beim Umwandeln wurde der Kopf abgetrennt, das Netz blieb offen | `tools/modelle/nachbessern.mjs` schließt die Ränder in Spiel- und Nahdatei und entfernt lose Splitter | Zählung offener Kanten vorher und nachher, Bild |
| Arme schlagen in einem Bild um 180° um (Osric, Händler) | Bei ungleich langem Ober- und Unterarm kippte die Drehachse, sobald ein Knochen quer zur Linie Schulter–Hand stand | `twoBone` dreht die Achse je Knochen mit | Messung: 754 → unter 165 rad/s |
| Werkzeug fährt bei Dank, Erleichterung und Schreck durch Beine und Arme | Gesten bewegten auch volle Hände | `laden` in `anim/folk.ts`: Volle Hände behalten ihre Haltung, mit beiden Händen am Gerät fällt die Verbeugung klein aus | Messung: bis 31 cm → höchstens 10 cm |
| Waffen im eigenen Körper, zweite Hand neben dem Schaft | Haltungen für einen Nennkörper, Modelle sind breiter oder kürzer | Ein gemeinsames Verfahren mit den Gegnern: `weaponOut`, `handOut` und `layHands` in `anim/biped.ts` weichen dem gemessenen Leib und dem Boden aus, `meet` führt beide Hände an den Schaft. Für Leute zählen Harnisch und Rock voll (`folk` in `anim/bulk.ts`) | Messung |
| Lange Einzelstücke stecken im Boden | Reichweite galt für die Grundform | Spitze zählt aus dem Netz | Messung |

## Helden

| Figur | Gesehen und gefunden | Behoben |
|---|---|---|
| Wächter | Zehn Fähigkeiten nennen ihre Klasse nicht und fehlten in der ersten Messung. Danach: zweite Hand bei Ruf und Ansturm bis 9,8 cm neben dem Schaft, Handgelenk beim Hammerstoß 98°, Arm springt im Schmetterschlag. Das blaue Vordertuch liegt über der Beinrüstung, kein Schnitt mehr zu sehen | Ruf löst die zweite Hand, Ansturm, Stoß und Schmetterschlag neu geführt; Großschwert wird im Lauf neben der Schulter getragen |
| Schatten | Rolle ließ Füße gleiten; gekreuzte Klingen in Wache und Parade sind gewollt | Füße in der Rolle angezogen |
| Arkanist | Haar stand nach gebückten Zaubern senkrecht über dem Kopf; Fokus und Kristall blieben beim Streicheln in der Hand; im Liegen zitterte der Stoff. Die hellen „Risse“ am Saum sind das goldene Kantenlicht auf Falten: Ohne diesen Umriss sind sie weg, das Netz ist dort geschlossen | Haar wird von der Brust statt vom Hinterkopf abgedrängt; Fokus und Kristall schweben hinter der Schulter; Saum rutscht langsam nach |
| Seelenrufer | Totem durch den Kopf, Buch beim Taumeln im Leib, Buch blieb beim Streicheln in der Hand | Totem einhändig und neben dem Kopf, eigene Haltung beim Taumeln, Buch schwebt hinter der Schulter |

### Zweiter Durchgang (nach Fassung 74)

Alle zwölf Waffenarten von Auge: sämtliche Fähigkeiten, Rolle, Sterben und Betäubung aus vier Blickrichtungen; die Gürtelgeräte je Held mit einer Waffe. Dazu die Arkanistin mit Rückenteil in Ruhe, Lauf und gebückt.

| Held | Gefunden | Behoben |
|---|---|---|
| Seelenrufer | Der hintere Stiefel stieß im Lauf durch den Umhang, der Gürtel ebenso; mit dem Fluchbuch auch die rechte Hand | Die Stiefel zählen als Körper, der Umhang hält mehr Abstand, die Hand bleibt davor. Geprüft an zwölf Trachten zu drei Zeitpunkten |
| Wächter | Hammerstiel streifte beim Ausholen und Aufprall den Harnisch, bei zwei Stücken bis 15 cm | Die Waffenhand holt seitlich an der Hüfte aus; die Ausnahme im Test ist gestrichen |
| Wächter | Horn der Beinplatten `a_legs_goad` ragte durch die Frontbahn | am Stück gekürzt |
| Arkanistin | Langes Haar stieg bei Bodenzaubern senkrecht auf und fiel langsam | Es steigt kaum über die Waagerechte und fällt schneller |

### Dritter Durchgang: Nahrundgang

Alle vier Helden nah rundum: Kopf, Gürtel mit Händen und Stiefel in Ruhe, Oberkörper im Lauf, je acht Winkel (Stufe 3), dazu Gesichter in Spiel- und Gesprächslicht.

| Held | Gefunden | Behoben |
|---|---|---|
| Arkanistin | Vordere Strähne stand wie ein geknicktes Rohr ab: Die Modelldatei schob ihre Gelenke auf alte, zu weite Maße | Eigene Kette mit sieben Gliedern, von der Schläfe über Kragen und Brust; über Brustrüstungen 4 cm weiter vorn |
| Arkanistin | Augen, Brauen und Mund waren verwaschene Flecken | Sauber gezeichnet: Lidstrich, Iris, Pupille, Glanzlicht, in allen Netzstufen und der Nahdatei |
| Arkanistin | Fäden und Goldsplitter am hinteren Saum des Schulterkragens | Kante wie vorn |
| Wächter | Blaue und schwarze Reste auf der Helmkuppel, Sehschlitz aus Lichtflecken | Reine Stahlkuppel; zwei klare Schlitze mit dunkler Fassung |
| Seelenrufer | Ausgefranstes Augenlicht, Gürtelknoten stach hinten durch den Umhang | Runde Seelenlichter, Knoten flacher |
| Schattenläufer | Dunkle Splitter auf der Maske | umgefärbt |
| Wächter | Bei Hammer und Großschwert ließ die zweite Hand los, sobald die Waffe über den Kopf ging, beim Hammer auch im Lauf: bis 96 cm neben dem Schaft | Der Ellbogen geht um den Kopf herum, und die Waffe kommt der zweiten Hand stetig entgegen. Eigene beidhändige Rufgeste. Der Test misst jetzt den Abstand zur Schaftachse in jedem beidhändigen Moment (`zweite_los`, höchstens 6 cm) |
| Arkanistin | Vordere Enden des Flügelkragens standen als Goldstäbe ab | Der Kragen läuft flach auf dem Mantel aus |

### Vierter Durchgang: Filme, Schattenläufer und Seelenrufer in Bewegung

Alle zwölf Filme im Abstand von zwei bis vier Sekunden, mit voller Gruppe und wechselnden Helden. Schattenläufer und Seelenrufer nah in acht Winkeln: stehend, laufend, im Schlag, mit allen Waffenarten.

| Wo | Gefunden | Behoben |
|---|---|---|
| Film `f_sands` | Der Seelenrufer verdeckte Nesrin mit seinen Hörnern | Die Gruppe steht neben ihr, quer und hoch geprüft |
| Seelenrufer | Hose und Schaft stachen im Lauf hell durch die Robe, Anhänger steckten im Stoff, Splitter auf der Maske | Beine in Robenfarbe, Anhänger weiter außen, Splitter umgefärbt |
| Schattenläufer | Dunkle Beinflächen stachen durch die Lederschöße | Schöße mit vier statt zwei Gliedern und mehr Abstand |
| Arkanistin | Fokus und Kristall steckten im Knien und Hocken bis 15,6 cm im Gewand | Volle Hände bleiben über dem Knie |
| Wächter | Hammerschaft ging beim Ausholen durch den Strahlenkranz | Er hebt ihn steil vor dem Kopf |

`tools/modelle/nachbessern.mjs` kann dafür Gesichtszüge aufs Netz legen (`draw`, Formen in `gesicht.mjs`) und Überstände zurücknehmen (`shorten`, `flat`).

Die Prüfung hielt das Innere des weiten Rocks der Archivarin für ihren Unterarm (31 cm „Tiefe“). Was weiter als 16 cm von der Armachse liegt, zählt jetzt zum Rumpf.

## Begleiter

| Figur | Gefunden | Behoben |
|---|---|---|
| Aldric | Schild in Arm und Kopf bei Gesten, Schwert beim Wachen durch das kniende Bein | Schild bleibt vorn, Schwert zeigt nach vorn |
| Ilvara | Stück Robe hing am falschen Schienbein und löste sich bis 23 cm; Schriftrolle im Umhang; grauer Fleck auf der Schulter | neu angebunden, Rolle hängt frei an der Hüfte, Fleck umgefärbt |
| Renn | Kragenreste, gelbgrüne Flecken am Ellbogen, Bogen beim Ausweichen 19 cm im Boden | Kragen geschlossen, umgefärbt, unteres Bogenende bleibt über dem Boden |
| Seraphe | Offene Kanten an Schultern und Nacken | geschlossen |

## Bewohner und Gäste

| Figur | Gefunden | Behoben |
|---|---|---|
| Brannoc | Schläge verfehlten den Amboss. Der Hammer liegt in Ruhegesten an seiner eigenen Schulter an, das passt im Bild | Schläge am Modell neu vermessen |
| Ysolde | Dunkler Ring unter dem Dutt; offener Halsrand | Ring in Haarfarbe, Rand geschlossen |
| Maera | Offener Kragen | geschlossen |
| Talla | Zopfspitze hing am Arm, Schulter offen, rötlicher Fleck, Handgelenk 85° beim Vorführen des Hiebs | neu angebunden, geschlossen, umgefärbt, sie greift um |
| Reesa | Laterne im Rock; ein Kragenpunkt am Kopf | Laterne weiter vorn getragen, Punkt an der Brust. Der abgenommene Kopf ist unverändert, der verdeckte Halsrand geschlossen |
| Händler | Lücke am Schaltuch, loser Splitter | geschlossen, entfernt |
| Verlorene Seele | Ärmelspitzen hingen an den Beinen und lösten sich bis 63 cm | an die Unterarme gebunden |
| Osric | Arme schlugen um | siehe oben |
| Berta | Dunkle Flecken auf Kleid und Mieder, Nudelholz in den Beinen | umgefärbt, siehe oben |
| Greta | Nudelholz in den Beinen. Die Augenbinde gehört zu ihr | siehe oben |
| Swantje | Offene Schultern, Hautsplitter am Hals | geschlossen, entfernt |
| Müller | Graue Flecken auf der Hose | umgefärbt |
| Hilke | Hand fuhr durch den Bücherturm | Hand greift daneben |
| Peer | Planke durch Unterarm und Hand, ockerfarbene Streifen auf der Hose | klemmt jetzt unter dem Arm, umgefärbt |
| Ragna, Mirja, Jorid und die Köhlerin | Offene Kanten an Hals und Schultern | geschlossen |
| Maultier | Rötliche Innenseite eines Hinterbeins | umgefärbt |
| Joren | sitzt mit Absicht und läuft nie | nichts zu tun |
| Holzfäller | Helle „Risse“ am Hemd sind Kantenlicht, das Netz ist geschlossen | nichts zu tun |
| Corvin, Tarik, Onno, Jost, Glöckner, Schäfer, Frauke, Arnulf, Albrecht, Lore, das Kind, der Namenlose | kein Fehler, der über den Grenzen liegt | nichts zu tun |

## Filmfiguren

| Figur | Gefunden | Behoben |
|---|---|---|
| Karhaz | Trug seine Tochter mit schlaff herabhängenden Händen | Handflächen liegen unter Kopf und Knien, die rechte löst sich zum Schwur |
| Mädchen, Linn, Sonnenhüter | Hände unauffällig | nichts zu tun |

## Offen

- Rechenzeit gegen Fassung 73, je Figur und Bild: Helden rund 4 µs mehr, Gegner bis 5 µs weniger. Zwei engere Vorprüfungen der Waffen lieferten dieselben Haltungen, brachten aber keine messbare Zeit.
- Jorids rechte Hand schreibt auf der Tafel, Ysoldes im Buch: Diese Berührung ist gewollt und wird nicht gezählt.
