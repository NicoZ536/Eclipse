# Passt das Bild zur Handlung? (Paket Q9)

@OFFEN@

Zweig `claude/fehlersuche-q9`, Ausgangsstand `659a2e2` (Fassung 103). Anlass: Ein Käfig schwebte ohne Halt über dem Holzfäller (`winch`, mit Fassung 103 behoben). Gesucht wurde dieselbe Fehlerart überall: technisch richtig, aber das Bild passt nicht zu dem, was gerade geschieht.

## Werkzeug

`node e2e/handlung.mjs <ordner> alle|<gebiet>|<auftrag>|<art>|<ablauf> [--nur]`: Ein Bot spielt jeden Auftrag im echten Spiel durch. Je Ziel entstehen fünf Bilder, dazu Ende, Portal und alle Ziele, wie sie zurückbleiben, alles auf einem Bogen je Auftrag.

| Spalte | Zeigt |
|---|---|
| an | vor dem ersten Kampf |
| läuft | das Ziel, während sein Ablauf läuft |
| Ding | worum es gerade geht: Dieb, Hebel, Falle, Nest, Verbündeter. „Ding vorab“: vor dem Kampf aufgenommen, weil der Ablauf zu schnell vorbei war |
| fertig | gleich nach dem Abschluss |
| danach | 2,4 s später |
| letzte Zeile | Ende, Portal nach 2,5 s, alle Ziele zuletzt |

Grenzen: Der Bot ist stark und unverwundbar, damit auch späte Kapitel fertig werden. Kampfschwierigkeit sagt er also nicht aus. Zu sehen ist die Blickrichtung der Spielkamera, nicht jede Zwischenstellung.

## Funde und Korrekturen

| Nr. | Was zu sehen war | Ursache | Korrektur |
|---|---|---|---|
| 1 | Zerstörte Altäre, Siegel, Öfen, Kristalle standen danach unversehrt da | Das Ziel kannte nur „benutzt“, kein Ergebnis | `data/quests/after.ts` sagt je Auftrag, was bleibt; `objects/aftermath.ts` zeichnet Trümmer und Scherben |
| 2 | Mitgenommenes blieb liegen, aufgebrochene Kisten blieben zu, heruntergerissene Banner hingen weiter, gelöschte Feuer brannten | wie 1 | weg, offen und leer, am Boden, kalt. Was weg ist, hält auch niemanden mehr auf (`sim/colliders.ts`) |
| 3 | Der Dieb rannte mit leeren Händen, die Beute stand noch an ihrem Platz | Die Beute war ein unsichtbar hohes Beiding | Er trägt das Ziel auf dem Rücken und lässt es fallen, wo er fällt (`beats/runner.ts`) |
| 4 | Feuer, die man erst anzünden soll, brannten schon; angezündete gingen aus | Schalter hatten nur einen Zustand | Feuer unter den Schaltern kennen „anzünden“ und „löschen“ (`mode: 'douse'`) |
| 5 | Schlafende Wächter standen | Die Haltung war „benommen“ | Sie liegen und atmen; wo der Text es sagt, stehen sie starr oder beten. Wer liegt, dreht sich so, dass er nicht durch Kiste oder Wand ragt |
| 6 | Kettenglieder und Masten steckten beim Kurbeln im Boden oder hingen an nichts | Alles benutzte denselben Schacht | eigene Spielarten: Kettenglied an zwei Seilen, Mast aus dem Schnee, Riss nur aus dem Schacht |
| 7 | Nach dem Kurbeln blieb ein schwarzes Loch offen, geöffnete Kisten standen darüber | Der Schacht blieb, wie er war | Bohlen schließen ihn, sobald die Last oben ist |
| 8 | „Kiste aus dem Bach“, „Käfig im Kanal“, „Sack im Tümpel“: trockener Holzschacht an Land | wie 6 | Wasserstelle mit Steinen (`mode: 'pool'`) |
| 9 | Ausgelöste Fallen und zerschlagene Nester standen unversehrt da | Dinge der Abläufe hatten kein Ende | Trümmer wie bei 1 |
| 10 | Fahnen, die man aufstellen soll, standen schon | kein Zustand „liegt“ | `mark.raise`: liegt, bis man sie aufrichtet |
| 11 | Gegenstand und Text widersprachen sich: Brennholz war eine Kiste, das Zahnrad ein vier Meter hohes Räderwerk, das Holztier eine Urne, die Uhr ein Obelisk, „Kette“ ein Hebel, „Hebel“ ein Seilpoller, „Kohlenkiste“ ein Sarg, „Schlüssel“ eine Kiste | Ersatzmodelle aus der Anfangszeit, Vorgaben des Gebiets ungeprüft übernommen | richtige Modelle (neu: `cogwheel`, Schlüsselbund) oder Text angepasst |
| 12 | Kerzenwände, Pulte, Regale, Steine zeigten der Kamera den Rücken | Drehung des Raums übernommen | `sim/world/quests/facing.ts` wendet Schauseiten zur Kamera |
| 13 | Die Perle blieb in der Muschel, obwohl man sie nahm | wie 1 | Muschel leer |
| 14 | „Glüht noch“ war nicht zu sehen | kein Zustand | Glut, die mit jedem Guss abnimmt (`quench`) |
| 15 | Schnee auf Dingen außerhalb der Frostkrone | Modell immer verschneit | getaute Fassung auch für Ziele |
| 16 | Falsche Käfige und Kisten öffneten sich von selbst | Endzustand galt für alle | nur, wenn jemand nachgesehen hat |
| 17 | Dunkle Stunde: An Riss 2 und 3 lief kein Ablauf. Ein Riss ließ sich schließen, während er noch im Schacht steckte | Nach dem ersten Riss gilt der Auftrag als erfüllt, und das beendete alle Abläufe | Abläufe enden erst, wenn alle Risse zu sind (`sim/world/quests/beats.ts`) |
| 18 | „Ein Gitter sperrt die Kiste ab“, „Heißer Dampf versperrt die Kiste“: Nichts davon war da | Der Text beschrieb etwas, das niemand gebaut hatte | `acts.cover`: Gitter, das im Boden versinkt, oder Dampf, der verfliegt |
| 19 | „Mauer lockern“ an einem Kettenpfeiler, „Stamm lösen“ ohne Seil | eine Vorgabe für alle Sperren | je Sperre das passende Ding: Seil, lose Steine, Kristall, Kette |
| 20 | Lohntruhe dicht an offener Kiste, ihre Ecke steckte darin | zu kleiner Freiraum | so viel Platz, wie die Truhe lang ist |
| 21 | Der große Grabstein stand 0,8 m (als Ziel 1,4 m) vor seinem eigenen Körper, das Licht zum Lesen leuchtete ins Leere; ebenso der Säulenstumpf (0,45 m) | Das gelieferte Modell ist mittig in die Maße des alten gesetzt, die nach einer Seite weiter reichen | `props/imported.ts` rückt beide zurück; alle 100 gelieferten Requisiten nachgemessen |
| 22 | „Die Decke bröckelt“, „Das Dach gibt nach“, „Der Glockenstuhl bricht“: Wassersäulen schossen aus dem Boden. Herabfallende Netze waren Wasser, rutschende Kohlen und Felsen Glut | Vorgabe des Gebiets | je Auftrag das Richtige: Steine, Zapfen, Netze; Kronleuchter, Masten, Statuen und Äste, für die es kein Bild gibt, heißen jetzt Steine |
| 23 | Jagdfallen: Aus Falltür, Käfig und Säule schlug Feuer oder ein Felsbrocken | ein Effekt für alles | Bretter splittern, Schloss schnappt zu, Glut aus dem Ofen (`SPRUNG` in `beats/kit.ts`) |
