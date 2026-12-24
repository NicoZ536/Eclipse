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
| `sanctum_sluices` | Schleusentreppe | gerade Leiter aus Kammern, schräg nach oben | Schleusen mit Ketten, zwei Kanäle | winch, flood, bridge | Das große Tor bricht, die Welle reißt die letzten Ertrunkenen mit | 202 | 9,3 |
| `sanctum_brother` | Große Treppe | Zickzack aus vier Läufen | Könige an den Kehren | clues, sleepers, guard | Joren singt, und die Ertrunkenen legen sich hin | 322 | 9,4 |
| `sanctum_priest` | Säulensaal der Tempelwache | Winkel: Vorhalle, dann Langhaus mit Querschiff | Säulenreihen, Thron | lure, levers, duel | Die steinernen Wachen steigen von den Sockeln | 164 | 8,4 |
| `sanctum_notebooks` | Kreuzgang der Schüler | offenes Rechteck um einen Garten | Garten, Regale und Pulte | sleepers, clues, runner | Elins Seele liest vor, die Angreifer bleiben stehen und hören zu | 285 | 15,1 |
| `sanctum_bells` | Glockenturm im See | Bogen um einen See | Glockenturm am Weg, Glocken auf jeder Insel | levers, nest, falling | Die große Glocke antwortet und wirft alle Verfolger um | 229 | 8,2 |
| `sanctum_oracle` | Allee der Stimmen | Schlüsselloch: Allee, runde Arena | Masken und Bögen | – (Boss) | Das Orakel sagt jede Gruppe an, bevor sie auftaucht | 121 | 9,2 |
| `sanctum_pearls` | Perlengrotte | C aus Grotten im Fels | offene Riesenmuscheln | clues, runner, whirl | Die Riesenmuschel zieht die Gegner an und klappt zu | 206 | 11,3 |
| `sanctum_water` | Trockene Zisterne | Schnecke nach innen | leeres Becken, Mauerringe | sleepers, falling, guard | Der letzte Krug tropft, die Verlorenen rutschen in den Pfützen aus | 274 | 13,3 |
| `sanctum_fishers` | Gesunkenes Schiff | Schiffsrumpf, spitz zulaufend | Spanten, Masten, Ladekran | lure, winch, ally | Der Käfig reißt sich los und fegt über das Deck | 162 | 7,5 |
| `sanctum_pilgrims` | Pilgersteg | Stege mit Knicken von Insel zu Insel | Gebetsinseln, Laternen | sleepers, flood, runner | Die Pilger beten, ihr Lichtkreis schützt euch | 204 | 8,8 |
| `sanctum_painters` | Galerie der Bilder | Mäander aus Gängen | Staffeleien, bemalte Wände | clues, duel, levers | Ein gemalter Ritter steigt aus der Wand und hilft | 248 | 10,5 |
| `sanctum_altars` | Unterkirche | Kleeblatt aus drei Apsiden | Altäre, Särge | nest, sleepers, whirl | Alle Särge gehen gleichzeitig auf | 230 | 9,9 |
| `sanctum_crystals` | Blaue Kluft | Blitz durch den Fels | haushohe Kristalle | falling, lure, duel | Der letzte Kristall splittert und reißt die anderen mit | 222 | 8,9 |
| `sanctum_ferryman` | Fährkai | Kai am Strom, am Ende ein Floß | Hütten, Floß | lure, bridge, flood | Kampf auf dem Floß, das zu beiden Seiten kippt | 167 | 6,1 |
| `sanctum_liar` | Kanzel des Lügners | Halbrund, dann Haken in die Gruft | Kanzel, Bänke | ally, clues, duel | Seine Zuhörer glauben ihm nicht mehr und helfen euch | 170 | 12,1 |
| `sanctum_shell` | Muschelbank | eine breite Bucht | Walgerippe, Priele | sleepers, falling, whirl | Der Riese rollt durch seine eigenen Leute | 132 | 7,2 |
| `sanctum_visit` | Gezeitenrad | Rad mit Speiche und halbem Reif | Runensteine, Obelisk | levers, sleepers, falling | Ysolde liest laut vor, die Runen treffen die Gegner | 227 | 7,1 |
| `sanctum_boat` | Landzunge | langer Haken im offenen Wasser | Feuerschale an der Spitze | runner, nest, guard | Corvins Boot rammt den Steg und wirft die Angreifer um | 167 | 11,9 |
| `sanctum_copper` | Eingestürztes Dach | Winkel aus zwei Hallen | Dachbalken, gestürzter König | winch, falling, lure | Der letzte Dachbalken fällt auf die Angreifer | 173 | 11,3 |
| `sanctum_blackwater` | Schwarzes Becken | geschlossener Ring | schwarzes Wasser, Monolith | nest, guard, duel | Für jeden Helden steigt sein eigener Schatten auf | 192 | 12,4 |
| `sanctum_talla` | Letzte Barrikade | Keil, der enger wird | Barrikaden, Banner | duel, lure, ally | Jonna, Pell und Oda stehen auf und kämpfen mit | 162 | 8,4 |
| `ash_corals` | Korallengarten | Ast mit Knospen | Korallenbeete in Teichen | nest, flood, clues | Die Heilkorallen blühen auf und schließen Wunden | 136 | 15,1 |
| `ash_netman` | Pfahldorf | eckige Plattformen im Zickzack | Pfahlhütten, Netze | falling, runner, lure | Der Netzfischer verfängt sich im eigenen Netz | 194 | 12,5 |
| `cit_divers` | Taucherglocken | Perlenkette, offen wie ein V | Glocken an Ketten | levers, winch, flood | Die Kammer läuft voll, nur unter der Glocke ist es trocken | 248 | 9,4 |

**Ähnlichkeit.** Alle 24 Umrisse wurden paarweise verglichen: kein Paar überdeckt sich mehr als 0,52 (Grenze der Prüfung 0,6). Holz über Wasser gibt es dreimal, jeweils anders: schmale Stege mit weiter Sicht (Pilger), eng stehende Hütten (Pfahldorf), breiter Kai mit festem Land auf einer Seite (Fähre). Gleiche Art im Kapitel hat nie dieselbe Folge der Abläufe.

## Geprüft
- **Regeln am Grundriss** (`tests/missions.shape.test.ts`): alle 24 ohne Mangel, auch im Kartenbogen (`e2e/missionen.mjs`) keine rote Umrandung.
- **Abläufe und Höhepunkte** (`tests/missions.sanctum.test.ts`): Flut, Strudel, Pfeil bei getragener Last, vollständige Angaben aller 24 Aufträge, vier ganze Durchläufe.
- **Nichts steckt ineinander:** alle 24 Karten mit zwei Startwerten am gezeichneten Modell gemessen, 0 Treffer.
- **Im Browser gesehen:** alle 24 Karten von oben und beim Spielen quer (852×393), dazu Stichproben hoch (393×852) und klein (640×360).
- **Leistung** (Stufe „low“): 14 bis 27 Zeichenaufrufe, 27 bis 75 Tsd. Dreiecke je Bild.
- **Volle Suite, lokal:** 7423 Prüfungen grün, 8 übersprungen (nur auf Anforderung).
- **Bot:** alle 24 Aufträge bis zum Portal gespielt, jeder Höhepunkt ist gekommen.

## Offen
- **Spielzeit.** Alle Aufträge der Geschichte liegen im Ziel, nur `sanctum_notebooks` dauert mit 15 Minuten zu lang. Von den 18 freien liegen sieben im Ziel, elf darüber, am weitesten `ash_corals` (15,1), `sanctum_water` (13,3), `ash_netman` (12,5) und `sanctum_blackwater` (12,4). Das liegt vor allem am Hüter: Mit ihm läuft der Bot ein Vielfaches des Wegs und braucht zwei- bis viermal so lange wie mit einem Fernkämpfer.
- **Siege.** 47 von 48 Bot-Läufen gewonnen, verloren ging einer bei `sanctum_water`.
- **Leerlauf.** Die Regelprüfung am Grundriss ist grün. Gemessen läuft der Bot trotzdem in den meisten Aufträgen 50 bis 90 m ohne Gegner, Fund oder Fortschritt, bei `sanctum_brother` 100 m, bei `sanctum_water` 111 m und bei `sanctum_altars` 126 m.
- **Mit Menschen und auf einem echten iPhone** wurde nichts gespielt.

## Notizen an andere Pakete
- **V1 (Wagen, `src/sim/world/quests/index.ts`):** Das Portal zum Heimkehren konnte so nah am Wagen entstehen, dass der Held am Wagen hängen blieb. `exitSpot` hält jetzt über 5 m Abstand.
- **V2 (Abläufe, `src/sim/world/quests/beats.ts`):** Bei `clues` in einer Bergung zeigte der Pfeil auf die Truhe, die man gerade trägt. `beatAim` gibt in dem Fall nichts mehr vor.
- **V2/V8 (Freiraum):** Dinge der Abläufe (Fässer, Kristalle, Kisten) fehlten im Freiraum und steckten in Farn und Schilf, ebenso die nachträglich gesetzten Tore der Abläufe. Beide zählen jetzt mit (`gen/outline.ts`, `gen/room.ts`, `generator.ts`).
- **V9 (Tempo):** Zwei Heiler und zwei Hexen im selben Raum hielten sich gegenseitig am Leben, einzelne Läufe endeten nie. Die Grenze „ein Heiler, ein Beschwörer“ gilt darum jetzt beim Erscheinen jeder Welle, auch über Wellen und Verstärkung hinweg (`thin` in `encounters.ts` statt in `crew.ts`). Der Zuschlag auf das Leben der Gegner zählt im Heiligtum nur zu 65 % (`ease` in `pace.ts`).
- **V9 (Werkzeug):** `tests/missions.play.ts` startete nicht mehr (Konstante zu spät angelegt), behoben.
- **V6 (Aschelande):** Zwei Höhepunkte riefen Effekte, die es nicht gibt (`collapse`, `erupt`), die Lichter am Weg `light_drop`. Ersetzt durch vorhandene.
- **Gemeinsame Dateien, nur ergänzt:** `Layout.via` (gezeichneter Verlauf eines Wegs), `RegionGen.module` und `RoomModule.mark` (Baustein und fester Platz des Ziels je Raum, Wortlaut wie bei V4).
- `tests/meta.chapters23.test.ts`: Rückwege haben nur noch einen Ort und kommen nicht sofort wieder. Die Erwartung „in jedem Lauf einer“ gilt darum je Etappe (jetzt in der Fassung von V3).
