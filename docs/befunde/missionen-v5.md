# Missionen: Das Versunkene Heiligtum (V5)

24 Aufträge haben je einen eigenen, von Hand gezeichneten Abschnitt, eigene Abläufe an jedem Ziel, einen eigenen Höhepunkt und passende Texte. Vertrag: `docs/MISSIONEN.md`.

- Grundrisse: `src/sim/world/gen/sections/sanctum.ts`
- Raumbausteine und Umland: `src/sim/world/gen/regions/sanctum_own.ts` (Bausatz) und `sanctum_places*.ts` (Orte)
- Höhepunkte: `src/data/quests/moments/sanctum.ts`
- Zwei eigene Abläufe: `flood` (die Flut steigt im Takt, trocken bleibt man nur auf den hellen Podesten, Gegner reißt sie mit) und `whirl` (Strudel in der Raummitte, in den man Gegner stößt)
- Neues Requisit: `giant_clam`, eine offene Riesenmuschel für die Perlengrotte

## Bilder
Alle Umrisse im selben Maßstab. S = Start, 1 bis 3 = Ziele, E = Ende, B = Boss:
![Kartenbogen](missionen-v5-karten.jpg)
Je Auftrag ein Blick ins Spiel (852×393, Stufe „low“, ohne laufenden Kampf):
![Im Spiel, quer](missionen-v5-spiel.jpg)
Hochformat (393×852): Säulensaal, Glocken im See, Kanzel des Lügners:
![Im Spiel, hoch](missionen-v5-hoch.jpg)

## Liste
Weg = Fußweg auf der fertigen Karte. Mensch = Spielzeit eines durchschnittlichen Spielers, aus Bot-Läufen umgerechnet (`tests/missions.play.ts`, zwei Startwerte, wechselnde Klassen), nicht mit Menschen gemessen. Ziel des Vertrags: 6–9 min frei, 8–12 min Geschichte.

| Auftrag | Ort | Umriss | Wahrzeichen | Abläufe | Höhepunkt | Weg (m) | Mensch (min) |
|---|---|---|---|---|---|---|---|
| `sanctum_sluices` | Schleusentreppe | gerade Leiter aus Kammern, schräg nach oben | Schleusen mit Ketten, zwei Kanäle | winch, flood, bridge | Das große Tor bricht, die Welle reißt die letzten Ertrunkenen mit | 202 | 7,8 |
| `sanctum_brother` | Große Treppe | Zickzack aus vier Läufen | Könige an den Kehren | clues, sleepers, guard | Joren singt, und die Ertrunkenen legen sich hin | 322 | 8,7 |
| `sanctum_priest` | Säulensaal der Tempelwache | Winkel: Vorhalle, dann Langhaus mit Querschiff | Säulenreihen, Thron | lure, levers, duel | Die steinernen Wachen steigen von den Sockeln | 164 | 7,3 |
| `sanctum_notebooks` | Kreuzgang der Schüler | offenes Rechteck um einen Garten | Garten, Regale und Pulte | sleepers, clues, runner | Elins Seele liest vor, die Angreifer bleiben stehen und hören zu | 285 | 17,1 |
| `sanctum_bells` | Glockenturm im See | Bogen um einen See | Glockenturm am Weg, Glocken auf jeder Insel | levers, nest, falling | Die große Glocke antwortet und wirft alle Verfolger um | 229 | 7,6 |
| `sanctum_oracle` | Allee der Stimmen | Schlüsselloch: Allee, runde Arena | Masken und Bögen | – (Boss) | Das Orakel sagt jede Gruppe an, bevor sie auftaucht | 121 | 7,9 |
| `sanctum_pearls` | Perlengrotte | C aus Grotten im Fels | offene Riesenmuscheln | clues, runner, whirl | Die Riesenmuschel zieht die Gegner an und klappt zu | 206 | 10,8 |
| `sanctum_water` | Trockene Zisterne | Schnecke nach innen | leeres Becken, Mauerringe | sleepers, falling, guard | Der letzte Krug tropft, die Verlorenen rutschen in den Pfützen aus | 274 | 15,0 |
| `sanctum_fishers` | Gesunkenes Schiff | Schiffsrumpf, spitz zulaufend | Spanten, Masten, Ladekran | lure, winch, ally | Der Käfig reißt sich los und fegt über das Deck | 162 | 6,8 |
| `sanctum_pilgrims` | Pilgersteg | Stege mit Knicken von Insel zu Insel | Gebetsinseln, Laternen | sleepers, flood, runner | Die Pilger beten, ihr Lichtkreis schützt euch | 204 | 9,3 |
| `sanctum_painters` | Galerie der Bilder | Mäander aus Gängen | Staffeleien, bemalte Wände | clues, duel, levers | Ein gemalter Ritter steigt aus der Wand und hilft | 248 | 9,9 |
| `sanctum_altars` | Unterkirche | Kleeblatt aus drei Apsiden | Altäre, Särge | nest, sleepers, whirl | Alle Särge gehen gleichzeitig auf | 230 | 8,9 |
| `sanctum_crystals` | Blaue Kluft | Blitz durch den Fels | haushohe Kristalle | falling, lure, duel | Der letzte Kristall splittert und reißt die anderen mit | 222 | 8,2 |
| `sanctum_ferryman` | Fährkai | Kai am Strom, am Ende ein Floß | Hütten, Floß | lure, bridge, flood | Kampf auf dem Floß, das zu beiden Seiten kippt | 167 | 6,8 |
| `sanctum_liar` | Kanzel des Lügners | Halbrund, dann Haken in die Gruft | Kanzel, Bänke | ally, clues, duel | Seine Zuhörer glauben ihm nicht mehr und helfen euch | 170 | 11,4 |
| `sanctum_shell` | Muschelbank | eine breite Bucht | Walgerippe, Priele | sleepers, falling, whirl | Der Riese rollt durch seine eigenen Leute | 132 | 6,5 |
| `sanctum_visit` | Gezeitenrad | Rad mit Speiche und halbem Reif | Runensteine, Obelisk | levers, sleepers, falling | Ysolde liest laut vor, die Runen treffen die Gegner | 227 | 5,5 |
| `sanctum_boat` | Landzunge | langer Haken im offenen Wasser | Feuerschale an der Spitze | runner, nest, guard | Corvins Boot rammt den Steg und wirft die Angreifer um | 167 | 9,5 |
| `sanctum_copper` | Eingestürztes Dach | Winkel aus zwei Hallen | Dachbalken, gestürzter König | winch, falling, lure | Der letzte Dachbalken fällt auf die Angreifer | 173 | 10,7 |
| `sanctum_blackwater` | Schwarzes Becken | geschlossener Ring | schwarzes Wasser, Monolith | nest, guard, duel | Für jeden Helden steigt sein eigener Schatten auf | 192 | 14,1 |
| `sanctum_talla` | Letzte Barrikade | Keil, der enger wird | Barrikaden, Banner | duel, lure, ally | Jonna, Pell und Oda stehen auf und kämpfen mit | 162 | 9,4 |
| `ash_corals` | Korallengarten | Ast mit Knospen | Korallenbeete in Teichen | nest, flood, clues | Die Heilkorallen blühen auf und schließen Wunden | 136 | 11,9 |
| `ash_netman` | Pfahldorf | eckige Plattformen im Zickzack | Pfahlhütten, Netze | falling, runner, lure | Der Netzfischer verfängt sich im eigenen Netz | 194 | 8,2 |
| `cit_divers` | Taucherglocken | Perlenkette, offen wie ein V | Glocken an Ketten | levers, winch, flood | Die Kammer läuft voll, nur unter der Glocke ist es trocken | 248 | 10,6 |

**Ähnlichkeit.** Alle 24 Umrisse wurden paarweise verglichen: kein Paar überdeckt sich mehr als 0,52 (Grenze der Prüfung 0,6). Holz über Wasser gibt es dreimal, jeweils anders: schmale Stege mit weiter Sicht (Pilger), eng stehende Hütten (Pfahldorf), breiter Kai mit festem Land auf einer Seite (Fähre). Gleiche Art im Kapitel hat nie dieselbe Folge der Abläufe.

## Geprüft
@@PRUEF@@

## Offen
- **Spielzeit.** Die Bot-Zeiten schwanken stark mit der Klasse. Mit dem Hüter dauern dieselben Aufträge zwei- bis viermal so lange wie mit einem Fernkämpfer; der Bot läuft dabei ein Vielfaches des Wegs (bis über 4 km im Kampf). Das zieht `sanctum_notebooks`, `sanctum_water`, `sanctum_blackwater` und `ash_corals` im Mittel über das Ziel. Knapp zu kurz sind `sanctum_sluices`, `sanctum_priest`, `sanctum_bells`, `sanctum_oracle` und `sanctum_visit`. Gegen den Stand vor dem Umbau sind die gemessenen langen Aufträge trotzdem deutlich kürzer (`sanctum_altars` 19,4 → 8,9, `sanctum_liar` 18,3 → 11,4).
- **Verlorene Bot-Läufe.** Je einer von zwei bei `sanctum_sluices`, `sanctum_water`, `sanctum_visit` und `cit_divers`. Der Bot starb dort im Kampf, der jeweils andere Startwert gewinnt.
- **Leerlauf.** Die Regelprüfung am Grundriss ist grün. Gemessen läuft der Bot in fast allen Aufträgen 50 bis 90 m ohne Gegner, Fund oder Fortschritt, bei `sanctum_water` 110 m und bei `sanctum_altars` 127 m.
- **Mit Menschen und auf einem echten iPhone** wurde nichts gespielt.

## Notizen an andere Pakete
- **V1 (Wagen, `src/sim/world/quests/index.ts`):** Das Portal zum Heimkehren konnte so nah am Wagen entstehen, dass der Held am Wagen hängen blieb. `exitSpot` hält jetzt über 5 m Abstand.
- **V2 (Abläufe, `src/sim/world/quests/beats.ts`):** Bei `clues` in einer Bergung zeigte der Pfeil auf die Truhe, die man gerade trägt. `beatAim` gibt in dem Fall nichts mehr vor.
- **V2/V8 (Freiraum):** Dinge der Abläufe (Fässer, Kristalle, Kisten) fehlten im Freiraum und steckten in Farn und Schilf, ebenso die nachträglich gesetzten Tore der Abläufe. Beide zählen jetzt mit (`gen/outline.ts`, `gen/room.ts`, `generator.ts`).
- **V6 (Aschelande):** Zwei Höhepunkte riefen Effekte, die es nicht gibt (`collapse`, `erupt`), die Lichter am Weg `light_drop`. Ersetzt durch vorhandene.
- **Gemeinsame Dateien, nur ergänzt:** `Layout.via` (gezeichneter Verlauf eines Wegs), `RegionGen.module` und `RoomModule.mark` (Baustein und fester Platz des Ziels je Raum, Wortlaut wie bei V4).
- `tests/meta.chapters23.test.ts`: Rückwege haben nur noch einen Ort und kommen nicht sofort wieder. Die Erwartung „in jedem Lauf einer“ gilt darum je Etappe (jetzt in der Fassung von V3).
