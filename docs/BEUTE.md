# Beute: Bestand, Plan und Bauweise

## Bestand vor der Erweiterung (gezählt am 23.12.2026)

| Platz | Aufteilung | Stücke |
|---|---|---|
| Waffen | 12 Waffenarten (je Klasse 3) × 3 Güteklassen | 36 |
| Nebenhände | je Klasse 2 Arten × 3 Güteklassen | 24 |
| Rüstung | 5 Plätze × 3 Gewichte (schwer, leicht, Gewand) × 3 Güteklassen | 45 |
| Schmuck | 3 Amulette und 3 Ringe × 3 Güteklassen | 18 |
| **Grundformen** | | **123** |
| Einzelstücke | 18 legendäre, 3 mythische (Waffe 4, Nebenhand 2, Kopf 2, Brust 2, Hände 2, Beine 3, Füße 1, Amulett 3, Ring 2) | 21 |
| Sets | 3 Sets mit je 4 Teilen | 12 |
| **Zusammen** | | **156** |

- **Seltenheit:** Jede Grundform gibt es von gewöhnlich bis episch. Legendäres ist ein Einzelstück oder Set-Teil auf einer Grundform.
- **Gebiet:** keines. Alles fällt überall, die Güteklasse folgt nur dem Gegenstandslevel (1, 10, 21).
- **Aussehen:** An der Figur unterscheiden nur Waffenart und Seltenheit (Waffe, Brust). Kopf, Hände, Beine, Füße, Nebenhand und Schmuck ändern nichts. Am Boden 17 Modelle, in der Tasche 26 Zeichen.

## Ziel

| | vorher | nachher (mindestens) |
|---|---|---|
| Waffen | 36 | 144, neun neue je Waffenart |
| Nebenhände | 24 | 96 |
| Rüstung | 45 | 195, dreißig neue Familien zu fünf Teilen |
| Schmuck | 18 | 78 |
| Einzelstücke | 21 | 69 |
| Set-Teile | 12 | 44 (elf Sets) |
| **Zusammen** | **156** | **626** |

## Bauweise

1. **Ein Bauplan, drei Bilder.** Jedes neue Stück hat einen Bauplan aus Bauteilen (`src/data/items/looks`): Klinge, Parier, Knauf, Kopf, Zier und so weiter, als reine Zahlen. Daraus entstehen das Modell an der Figur, das Stück am Boden und das Zeichen in der Tasche. So passen alle drei immer zusammen.
2. **Rüstungsfamilien** beschreiben Helmzier, Schultern, Brust, Hände, Beine und Füße einzeln. Man sieht also jedes getragene Teil. Die Grundgestalt der Klasse (Paladin, Schatten, Arkanistin, Nekromant) bleibt erkennbar.
3. **Fundorte** stehen am Stück (`from`): Gebiet, Boss, Truhe, Händler, Schmiede oder überall. Der alte Bestand bleibt überall zu finden. Was aus einem Gebiet kommt, besteht auch aus dessen Stoffen.
4. **Werte:** Jede Grundform hat dieselbe Gesamtmenge an Grundwerten, aber eine eigene Mischung. Spätere Gebiete geben bis zu 6 % mehr. Seltenheit und Gegenstandslevel wirken wie bisher, Prägungen bleiben unverändert.
5. **Einzelstücke** haben je eine eigene Wirkung, die das Spiel verändert, und einen festen Fundort. Mythisches kommt erst ab Gegenstandslevel 24.

| Fundort | Level | Stoffe und Zeichen |
|---|---|---|
| Verlorene Wälder, Hohler Hirsch | 1 | Mondholz, Geweih, Moos, Dornen |
| Valtheris, Gefallener Wächter | 6 | Schiefer, Altgold, Königswappen |
| Versunkenes Heiligtum, Orakel | 11 | Grünspan, Koralle, Perlen, Muscheln |
| Aschelande, Karhaz | 16 | Basalt, Kupfer, Glutglas, Kettenglieder |
| Zitadelle, Herz der Eclipse | 21 | bleicher Stein, Kristall, Korona |
| Truhen, Händler, Schmiede | ab 1 | Reisegut, Handelsware, Brannocs Arbeit |

## Zusagen

- Alte Spielstände laden unverändert. Kein Stück verschwindet, keine Kennung und kein Wert ändert sich.
- `src/sim` bleibt deterministisch. Das neue Feld `look.gear` (Kennungen der getragenen Teile) ist freiwillig; fehlt es, sieht die Figur aus wie bisher.
- Leistung: Die Dreieckszahlen der Stufen gelten weiter. Bodenmodelle eines Gebiets entstehen beim Laden, Zeichen erst bei Bedarf.
- Menge der Funde, Preise und Glück bleiben, wie sie sind.
