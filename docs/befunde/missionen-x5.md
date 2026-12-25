# Missionen: 7 neue Aufträge für das Versunkene Heiligtum (X5)

Grund: Bis zum Durchspielen sind es gemessen 24,4 Stunden, gewünscht sind rund 30. Vertrag: `docs/MISSIONEN.md`, Vorbild: `missionen-v5.md`.

## Entwurf
Freie Aufträge stehen in jeder der fünf Etappen zur Wahl. Kein Text setzt darum voraus, dass die Treppe trocken, der Oberpriester besiegt oder das Tor offen ist.

| Auftrag | Person | Grund | Ort und Umriss | Art | Abläufe | Höhepunkt |
|---|---|---|---|---|---|---|
| `sanctum_wedding` | Reesa | Ein Paar wollte in der Kapelle seiner Großeltern heiraten und sitzt samt Trauzeugin in Käfigen | Kapellengarten, Herz | Befreiung | ally, runner, duel | Die beiden geben sich mitten im Kampf das Jawort |
| `sanctum_organ` | Maera | Eine Wasserorgel heult jede Nacht bis in den Hof, niemand schläft | Orgelsaal, Trichter: jede Kammer größer als die davor | Siegel | clues, winch, flood | Ohne Luft drückt das Wasser in die Pfeifen, Fontänen schleudern die Verfolger hoch |
| `sanctum_blankets` | Talla | Die Neuen schlafen auf dem blanken Boden | Pilgerherberge, Kamm: Flur mit Schlafsälen | Bergung | runner, sleepers, winch | Die Wäscheleinen reißen, Angreifer tappen unter nassen Laken herum |
| `sanctum_wells` | Corvin | Er will die Münzen aus drei Wunschbrunnen zählen und traut es niemandem sonst zu | Brunnengarten, S aus Terrassen | Geleit | clues, whirl, nest | Corvin wirft seinen ganzen Beutel hin, und die Gegner sammeln Münzen auf |
| `sanctum_cook` | Brannoc | Ein toter Koch lockt Reisende mit Brotduft in seine Küche, Brannoc wäre fast hineingegangen | Tempelküche, enger Block um den Lichthof | Jagd | levers, bridge, lure | Der Koch kostet seine eigene Suppe, und ihm wird schlecht |
| `sanctum_salt` | Reesa | Ohne Salz verdirbt das Fleisch für den ganzen Hof | Salzgärten, Schachbrett aus weißen Becken | Feuer halten | ally, falling, guard | Das Salz ist fertig: Über den gestreuten Kreis kommt kein Toter |
| `sanctum_stars` | Ysolde | Drei Risse verschlucken die gemalten Sterne, die sie abzeichnen will | Sternensaal, Rundweg unter der Kuppel | Dunkle Stunde | levers, lure, falling | Die geretteten Sterne lösen sich von der Decke und fallen auf die Gegner |

**Auf Ähnlichkeit geprüft.** Sieben verschiedene Arten, sieben Folgen, die es im Kapitel noch nicht gibt. Verworfen: ein Badehaus (steht schon hinter einer der Türen), ein Orgelstoß, der alle umwirft (wie die große Glocke), ein Harpunier in der eigenen Leine (wie der Netzfischer), Tinte aus der Färberei (wie die Farbbottiche in Valtheris).

## Geliefert
- Texte: `src/data/chapters/sanctum.ts` (Vorrat, hinten angehängt), Grundrisse: `gen/sections/sanctum.ts`, Räume und Umland: `gen/regions/sanctum_places5.ts`, Höhepunkte: `quests/moments/sanctum.ts`.
- Neuer benannter Gegner: `temple_cook`, der Tempelkoch.
- Bestehende Aufträge, Kennungen, `pace.ts` und Spielstände sind unverändert. Wie viele Aufträge eine Etappe verlangt, stellt eine andere Session ein.

![Karten](missionen-x5-karten.jpg)
Quer: Traualtar, Orgelkammer, Trockenplatz, Wunschbrunnen, große Küche, Salzbecken, Sternenkuppel.
![Im Spiel, quer](missionen-x5-spiel.jpg)
Hochformat (393×852): Tempelküche, Wasserorgel, Kapellengarten.
![Im Spiel, hoch](missionen-x5-hoch.jpg)

Höhepunkte: gestreutes Salz, Jawort am Altar, nasse Laken, fallende Sterne.
![Höhepunkte](missionen-x5-hoehepunkte.jpg)

## Gemessen
Weg = Fußweg auf der fertigen Karte. Mensch = aus Bot-Läufen umgerechnet, nicht mit Menschen gemessen (`tests/human.ts`): vier Klassen mit je zwei Startwerten und Grundausrüstung. Deckung = Ähnlichkeit mit dem nächsten Umriss im Heiligtum (Grenze 0,6).

| Auftrag | Weg (m) | Deckung | Mensch im Mittel (min) | kürzester bis längster Lauf | Siege |
|---|---|---|---|---|---|
| `sanctum_wedding` | 227 | 0,35 | 9,4 | 7,0–12,9 | 8/8 |
| `sanctum_organ` | 141 | 0,53 | 8,1 | 5,8–10,1 | 8/8 |
| `sanctum_blankets` | 165 | 0,31 | 10,7 | 8,4–12,8 | 8/8 |
| `sanctum_wells` | 239 | 0,34 | 9,4 | 7,0–12,8 | 8/8 |
| `sanctum_cook` | 163 | 0,42 | 7,3 | 5,6–9,1 | 8/8 |
| `sanctum_salt` | 151 | 0,42 | 10,7 | 7,1–14,7 | 8/8 |
| `sanctum_stars` | 193 | 0,43 | 9,0 | 7,2–13,6 | 8/8 |

## Geprüft
- `missions.shape`, `missions.sanctum`, `missions.saves`, `core.exact`, `world.same`, `world.quests.dress`, die Kapitelprüfungen und ein Drittel der Auftragskarten aus `world.overlap` lokal grün; den Rest prüft die CI.
- Nichts steckt ineinander: alle sieben Karten mit drei Startwerten am gezeichneten Modell gemessen, 0 Treffer.
- Jeder Höhepunkt ist in jedem der 56 gewerteten Läufe gekommen.
- Jeder der 51 Räume quer angesehen, drei davon auch hoch. Sechs Höhepunkte im laufenden Spiel angesehen, der des Tempelkochs fehlt (die Aufnahme kam zu früh).
- Zwei Läufe mit der ersten Fassung gingen bei `sanctum_stars` verloren, einer bei `sanctum_cook`. Danach hat der Koch weniger Leben und Fässer statt Brutkernen, und die fallenden Sterne helfen länger und heilen ein wenig.

## Offen
- **Spielzeit:** Vier Aufträge liegen im Mittel über 9 Minuten, am weitesten `sanctum_blankets` und `sanctum_salt` (10,7). Der Hüter braucht am längsten, wie bei den vorhandenen Aufträgen. In ganzen Laufbahnen war die Ausrüstung bisher besser und die Zeit meist kürzer; mit diesen Aufträgen ist das noch nicht gemessen.
- **Dunkle Stunde:** Wer in der Sternenkuppel nach dem ersten Riss heimkehrt, sieht den Höhepunkt nicht. So ist es auch beim Schwarzen Becken.
- **Nicht geprüft:** Spiel mit Menschen, auf einem echten Telefon und eigens zu mehreren (dafür gelten die allgemeinen Prüfungen).
- **Hinweis für andere Gebiete:** Die Böden ab `snow` in `GROUND` zeichnet das Grundspiel als Holzdielen, solange die Etappen gesperrt sind. In Kapitelkarten nur Beläge bis `wood` benutzen.
- **V2 (Brut, `src/data/quests/beats/nest.ts`), für alle Gebiete geändert:** Die Kerne riefen unbegrenzt schnell nach. Ein Beschwörer allein brauchte dadurch bei `sanctum_market` 13 Minuten für die drei Särge; aufgefallen ist es, weil die neuen Aufträge Klasse und Startwert in `world.chapter3` verschieben. Nach zwei Minuten rufen die Kerne jetzt immer seltener. Übliche Kämpfe (20 bis 110 s) ändern sich nicht, derselbe Lauf dauert 8,8 statt über 20 Minuten.
