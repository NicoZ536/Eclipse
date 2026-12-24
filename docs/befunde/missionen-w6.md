# Paket W6: Frostkrone, freie Aufträge und Wunsch

Grundlage `claude/eclipse-j-inhalte` (9c630c36 eingemischt). Grundrisse in `gen/sections/frostcrown.ts`, Räume in `regions/frostcrown_free.ts`, Höhepunkte in `quests/moments/frostcrown_free.ts`.

## Liste
| Auftrag | Ort | Umriss | Abläufe | Höhepunkt |
|---|---|---|---|---|
| frost_heralds | Wehrmauer der Zinnenwache | Zinnen, hinauf und hinunter | runner, winch, thaw | Die Boten treten eine Schneewehe auf die Wachen los |
| frost_shovels | Schaufler am Pass | Fragezeichen um den Hof | runner, thaw, guard | Nach jeder Welle findet ein Schaufler zum Feuer |
| frost_ice | Eiskeller der Winterburg | eckige Schnecke | clues, falling, lure | Eine Kiste kegelt die Burgwache um |
| frost_bells | alter Hundezwinger | weite Höfe im Zickzack | clues, sleepers, duel | Linns alte Schlittenhunde jagen die wilde Meute |
| frost_giant | große Eisbrücke | Pfeiler quer über die Schlucht | falling, bridge, duel | Sein größter Schneeball rollt zu ihm zurück |
| frost_dark | Schwarze Nadel | enger Rundweg | falling, nest, thaw | Ein warmer Sonnenstrahl wandert voraus |
| frost_guestbook | Bibliothek der Winterburg | Säle als Treppe | sleepers, thaw, levers | Ysolde liest die Gästeliste vor, erfrorene Gäste leuchten auf |

**Eigener Ablauf `thaw` (Auftauen):** Das Ziel ist festgefroren. Drei echte Feuerschalen im Raum tauen es auf, je mehr brennen, desto schneller. Der Wind bläst aus, wo niemand steht. Die Schalen wärmen zugleich die Helden. Ohne Gegner geht es dreimal so schnell.

![Karten](missionen-w6-karten.jpg)
![Im Spiel](missionen-w6-spiel.jpg)

## Geprüft
- Messlatte und Überschneidungen (Grenze null) grün, Überschneidungen mit drei Startwerten. Jeder Raum im Spiel angesehen, quer; ein Auftrag auch hoch.
- **Bot mit Ausrüstung aus gespielten Laufbahnen,** vier Klassen: Jeder Auftrag wurde von jeder Klasse gewonnen. Dabei hat der Prüfbot gelernt, beim Auftauen die Schalen anzuzünden.

| Auftrag | Siege | umgerechnete Minuten |
|---|---|---|
| frost_heralds | 11 von 12 | 9,3 |
| frost_shovels | 12 von 12 | 9,4 |
| frost_ice | 11 von 12 | 10,0 |
| frost_bells | 11 von 12 | 7,1 |
| frost_giant (nach Entschärfung) | 20 von 24 | 8,1 (davor gemessen) |
| frost_dark | 21 von 24 | 8,5 |
| frost_guestbook | 12 von 12 | 7,9 |
| zum Vergleich `frost_sled` | 10 von 12 | 10,5 |

- Nach dem Einmischen von J noch einmal je zwölf Läufe: giant 9, heralds 11, dark 12, ice 12 Siege.
- Der Brückenriese war mit 5 von 12 zu hart. Jetzt gibt es einen Rastplatz auf dem zweiten Pfeiler und schwächere Schneebälle, und der zurückrollende Ball trifft ihn früher und härter.
- Zu dritt und zu viert: je ein Lauf, alle gewonnen bis auf `frost_bells` zu viert; sechs weitere Läufe dort gewonnen. Alle Höhepunkte ausgelöst.

## Offen
- `frost_heralds`, `frost_shovels` und `frost_ice` liegen mit 9,3 bis 10,0 Minuten knapp über dem Ziel (6 bis 9). Mit Menschen ist nichts gemessen.
- Mit Grundausrüstung verliert der Bot etwa jeden fünften Lauf.
- Höhepunkte ziehen beim Umzug auf den Server nicht mit, sie beginnen dort neu.
- Ausnahmen für die Frostkrone in `missions.shape` und `meta.sections` bleiben, bis J und V7 fertig sind.
