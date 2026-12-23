# Beute: Bestand und Bauweise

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

## Bestand jetzt

| | vorher | jetzt |
|---|---|---|
| Waffen | 36 | 156, dreizehn je Waffenart |
| Nebenhände | 24 | 104, sechsundzwanzig je Klasse |
| Rüstung | 45 | 205, zweiunddreißig neue Familien zu fünf Teilen |
| Schmuck | 18 | 82 |
| Einzelstücke | 21 | 84, davon 10 mythisch |
| Set-Teile | 12 | 48 in zwölf Sets |
| **Zusammen** | **156** | **679** |

Davon gehören 41 zur Frostkrone (12 Waffen, 8 Nebenhände, 10 Rüstungsteile, 4 Schmuckstücke, 3 Einzelstücke, 4 Set-Teile) und 8 Einzelstücke zu den vereisten Türen.

## Bauweise

1. **Ein Bauplan, drei Bilder.** Jedes neue Stück hat einen Bauplan (`ItemLook`, reine Zahlen, `src/data/items/looks`). Daraus entstehen das Modell an der Figur (`render/figures/gear`), das Stück am Boden (`render/fx/lootGear.ts`) und das Zeichen in der Tasche (`ui/icons/gear.ts`, Name `gear:<baseId>`).
   - **Kolorierte Motive** auf 96×96 liefert `wareArt(baseId, mythisch)` in `ui/icons/ware.ts` ohne Rahmen und Grund. `motif()` in `ui/panels/wares/draw.ts` nimmt die gezeichneten Bilder des alten Bestands, sonst dieses. Einzelstücke und Set-Teile sind in `wareStudies.ts` von Hand komponiert (Werkzeug: `wareTools.ts`). `tests/ui.wares.test.ts` misst auf 60 Bildpunkten, dass keine zwei gleich aussehen, mit und ohne Farbe.
2. **Rüstungsfamilien** beschreiben Helmzier, Schultern, Brust, Hände, Beine und Füße einzeln; jedes getragene Teil ist zu sehen. Die Grundgestalt der Klasse bleibt erkennbar.
3. **Fundorte** (`from`, Liste in `sources.ts`): Der alte Bestand fällt überall. Neues fällt nur an seinem Ort, dort aber bevorzugt. `generateItem` erfährt den Ort über `at`; ohne `at` gibt es nur den alten Bestand. `ItemInfo.origin` nennt den Ort für die Anzeige.
4. **Werte:** Die Quelldatei nennt nur eine Mischung, `make.ts` bringt sie auf die gemeinsame Gesamtmenge. Kosten je Wert gleichen aus, was er im Vergleich bringt; an Rüstung und Ringen ist Angriff teurer. Spätere Fundorte geben bis zu 6 % mehr.
5. **Einzelstücke und Sets** haben eine eigene Wirkung (`data/effects/relics.ts`, `relics2.ts`, `relics3.ts`, `sets.ts`) und einen festen Fundort. Mythisches kommt ab Gegenstandslevel 24.

| Fundort | ab Level Gebiet / Boss | Stoffe und Zeichen |
|---|---|---|
| Verlorene Wälder, Hohler Hirsch | 1 / 2 | Mondholz, Geweih, Moos, Dornen |
| Valtheris, Gefallener Wächter | 5 / 6 | Schiefer, Altgold, Königswappen |
| Versunkenes Heiligtum, Orakel | 9 / 10 | Grünspan, Koralle, Perlen, Muscheln |
| Aschelande, Aschefürst | 13 / 14 | Basalt, Kupfer, Glutglas, Kettenglieder |
| Zitadelle, Herz der Eclipse | 17 / 18 | bleicher Stein, Kristall, Korona |
| Frostkrone, Edda | 21 / 22 | Reif, Wintersilber, Pelz, Schlittenkufen, Schellen, Spieluhr, Laternenglas |
| Vereiste Türen | 21 | Stoffe des Gebiets und des Wärters, dazu das Eis jenes Winters |
| Truhen · Händler · Schmiede | 3 · 2 (Ausbau 2: 10) · 2 (Ausbau 2: 10) | Reisegut, Handelsware, Brannocs Arbeit |

Alle neuen Grundformen mit einem Satz zur Silhouette stehen in `docs/BEUTE-FORMEN.md`.

## Vereiste Türen

Jeder Wärter hat ein legendäres Einzelstück für alle Klassen, dessen Wirkung an die Regel seines Ortes erinnert. Das Feld `door` in `legendaryIds.ts` nennt die Tür; `rollItem` reicht sie an `generateItem` weiter, solange die Gruppe drinnen ist. Ein legendärer Fund dort ist zu 60 % das Stück dieses Wärters (`WARDEN_SHARE`), beim Fall des Wärters ebenso wie in der Truhe danach. Wie oft Legendäres fällt, ändert sich nicht.

| Tür | Stück | Erinnert an |
|---|---|---|
| Mühle | Mahlgang (Füße) | den Boden, der alle mitträgt |
| Jägerhaus | Fangeisen (Hände) | die Bärenfallen |
| Archiv | Kerzenlöscher (Kopf) | wer im Dunkeln steht, ist nicht zu treffen |
| Glockenturm | Klöppel der Stadtglocke (Amulett) | die Glocke, die erstarren lässt |
| Badehaus | Schürze mit Kelle (Beine) | das steigende Wasser |
| Bootshaus | Harpunenspitze (Amulett) | die Leine des Harpuniers |
| Kettenschmiede | Hammertakt (Ring) | die Fallhämmer im Takt |
| Köhlerhütte | Rauchkessel (Brust) | den Rauch, in dem der Wärter stark ist |

Frostkrone und Türen haben eigene Fundorte. Sind die Etappen ausgeschaltet (`data/stages.ts`), betritt niemand diese Orte, und die Stücke tauchen nirgends auf: Händler, Schmiede und alte Gebiete würfeln nur aus ihren eigenen Fundorten (`tests/meta.arsenal.test.ts`). Eigene Fallen und Hämmer tragen eigene Flächennamen (`set_trap`, `beat_hammer`), damit die Regeln der Räume sie nicht mitzählen.

## Ein Stück hinzufügen

- **Grundform:** eine Zeile in `arsenal.ts` (Waffen), `sidearms.ts` (Nebenhände), `wardrobe.ts` (Rüstungsfamilie) oder `jewelry.ts`: Kennung, Name, Geschlecht, Fundort, Mischung, Bauplan.
- **Einzelstück:** Grundform in `relics.ts`, Eintrag mit `from` und `base` in `legendaryIds.ts`, Motiv in `wareStudies.ts`, Verhalten in `data/effects`, Effektname in `render/fx/recipes/named.ts`, Klang in `audio/gifts.ts`, Beweis in `tests/combat.relics.test.ts`. Soll die Zier eines Rüstungsteils auch am Boden und im Zeichen stehen, bekommt `worn` sie als letzte Angabe (`shown`).
- **Bilderbögen:** `docs/befunde/beute-motive.jpg`, `beute-einzelstuecke.jpg`, `beute-figuren.jpg`, `beute-quer.jpg`, `beute-hoch.jpg`, `beute-pc.jpg` (`node e2e/beute.mjs <Ordner>`; `nur=messen` misst das erste Öffnen eines Gepäcks mit 200 Stücken).
- **Prüfen:** `tests/meta.arsenal.test.ts` verlangt eigenen Namen, eigene Form, eigenes Zeichen, Bodenmodell, Fundort, faire Werte und Dreieckszahl. Ansehen: `figures.html?id=guardian&weapon=hammer&gear=weapon:w_hammer_emberkiln,helm:a_helm_kiln`.

## Zusagen

- Alte Spielstände laden unverändert. Kein altes Stück ändert Kennung, Name oder Werte (Fingerabdruck im Test).
- `src/sim` bleibt deterministisch. `look.gear` ist freiwillig; fehlt es, sieht die Figur aus wie bisher.
- **Leistung:** Die Dreieckszahlen der Stufen gelten weiter. Bodenmodelle entstehen in Schritten von 2 ms, bis dahin liegt das Artmodell; Zeichen entstehen bei Bedarf. Der Arbeiter für die Landschaft lädt die Baupläne nicht.
- Menge der Funde, Preise, Glück und Zahl der Prägungen bleiben, wie sie sind.
