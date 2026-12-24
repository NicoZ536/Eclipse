# Paket W7: Frostkrone, erste vier Schritte der Geschichte und zwei Rückwege

Grundlage `claude/eclipse-j-inhalte` (73f5fb71). In `MISSIONEN.md` hieß das Paket V7. Damit hat jeder Auftrag im Spiel seinen eigenen Abschnitt.

## Geliefert
| Auftrag | Ort | Umriss | Abläufe | Höhepunkt |
|---|---|---|---|---|
| frost_flags | Fahnengrat | Schleife über den Grat bis zum Joch | sleepers, runner, winch | Der Sturm fährt in die drei Fahnen und weht die Verlorenen vom Berg |
| frost_pass | Halvars Schneewälle | Blitz zwischen Felswänden | thaw, lure, guard (Halvar) | Halvar läuft voraus und schiebt die Verlorenen von der Straße |
| frost_gate | Torzwinger | gemauerte Höfe, hinten das Burgtor | clues, levers, duel | Der Schlüssel klemmt, der Torwächter zerrt daran |
| frost_things | Kinderflügel | vom Treppenhaus außen herum in den Spielhof | ally, thaw, runner | Edda zündet mit jeder Welle ein Feuer im Hof an |
| frost_resin (Wälder) | Windbruch am Harzhang | Bogen den Hang hinauf | falling, lure, duel | Harzholz brennt im Schneegestöber und hält Gegner fern |
| frost_stones (Aschelande) | Steinbruch der warmen Steine | Stufen hinunter, am Gleis hinaus | quench, winch, ore_cart | Die Verlorenen wärmen sich am Karren die Füße |

- Dateien: Räume `regions/frostcrown_story.ts`, `woods_places/land.ts`, `ashlands_look3.ts`; Höhepunkte `quests/moments/frostcrown_story.ts`.
- Texte geändert, wo sich der Ablauf geändert hat. Kennungen sind gleich geblieben.
- Der Torwächter hat 12 % mehr Leben und schlägt 15 % schwächer zu: Der Kampf war zu kurz, mit mehr Leben allein aber zu hart.
- Die Ausnahme für die Frostkrone in `missions.shape` ist weg. `meta.sections` prüft das Kapitel jetzt mit. Dort genügen für die Frostkrone wie für die Wälder zwei Angebote statt drei, weil sie nur sieben freie Aufträge hat.

![Karten](missionen-w7-karten.jpg)
![Ziele im Spiel](missionen-w7-spiel.jpg)

## Geprüft
- Mit Etappe 1: `missions.shape`, `world.overlap` (Grenze null), `core.exact`, `world.same`, `missions.saves`, `meta.sections`. Volle Suite über die CI.
- Jeder Raum im Spiel angesehen, quer und hoch, dazu jedes Ziel quer. Alle Höhepunkte im Botlauf ausgelöst; im Bild angesehen nur der von `frost_pass`.
- Bot mit Ausrüstung aus vier gespielten Laufbahnen, alle vier Klassen, umgerechnet auf Menschenzeit:

| Auftrag | Siege | Minuten | Ziel |
|---|---|---|---|
| frost_flags | 12 von 12 | 8,3 | 8–12 |
| frost_pass | 12 von 12 | 8,1 | 8–12 |
| frost_gate | 32 von 32 | 7,8 | 8–12 |
| frost_things | 12 von 12 | 8,7 | 8–12 |
| frost_resin | 12 von 12 | 8,3 | 6–9 |
| frost_stones | 12 von 12 | 9,1 | 6–9 |

- In den vier Laufbahnen selbst (Zwischenstand vor den letzten Änderungen) ging `frost_gate` einmal und `frost_pass` einmal verloren.
- Gruppen zu zweit, dritt und viert: je Auftrag ein Lauf, 17 von 18 gewonnen. Verloren ging `frost_gate` zu zweit, vor der Abschwächung. Danach gewannen dort zwei Zweiergruppen 9 von 10 Läufen.

## Offen
- `frost_gate` liegt knapp unter, `frost_stones` knapp über der Zielzeit.
- Der Grundriss hält die 40 m ohne Ereignis ein. Der Bot läuft samt Umwegen in Nebenräume und beim Verfolgen der Beute trotzdem Strecken von meist 40 bis 75 m, in einzelnen Läufen gut 100 m.
- Bei `frost_things` lief er mit der letzten Kiste einmal 31 m statt höchstens 25 m, weil der Dieb weit weg fiel. In den anderen elf Läufen waren es höchstens 22 m.
- Höhepunkte ziehen beim Umzug auf den Server nicht mit, sie beginnen dort neu.
- Mit Menschen ist nichts gemessen.
