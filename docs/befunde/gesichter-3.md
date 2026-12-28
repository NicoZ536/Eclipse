# Eigene Gesichter, Paket 3: Bosse, Wärter und Hauptleute

Stand 28.12. 29 Figurendateien haben eigene Augen, einen eigenen Mund oder beides und eine lebendige Miene: Sie blinzeln, blicken umher und bewegen den Mund beim Sprechen und bei gebrüllten Fähigkeiten.

![Alle Gesichter in Ruhe](gesichter-3.jpg)

## Je Figur

| Figur | Charakter → Augen und Mund |
|---|---|
| `house_steward`, `npc_albrecht` | pflichtbewusst und traurig → graublaue, nach außen sinkende Augen, müde Lider, Tränensäcke; schmaler, beherrschter Mund. Eine Datei, als Bewohner lächelt er eher |
| `frost_nurse` | freundlich, voller Sorge → große sanfte Augen mit hellem Frostschein; weicher Mund, feine Brauen |
| `snow_warden` | grober, treuer Dienstmann → schmale eisblaue Augen unter schweren Lidern; verkniffener Mund im Bart |
| `fleet_captain` | tot und noch im Dienst → gerader Blick aus seegrünem Licht; blasser, fester Mund, feine Brauen |
| `light_keeper` | uralt, vom Licht fast blind → blassgoldene Iris, helle Pupille, messingbraune Lidkante; stiller Mund |
| `ash_tyrant` | Herr der Esse → Glut in Iris und Augenweiß, zornig geneigt; harter Mund im Bart |
| `drowned_oracle`, `mirror_image` | Augenbinde bleibt → blaugrüne, einen Spalt offene Lippen |
| `cloth_weaver` | kurzsichtig über dem Webrahmen → kleine violettgraue Augen hinter der Brille; schmaler Mund |
| `chain_marshal` | kalt berechnender Feldherr → schmale stahlgraue Augen; herabgezogener Mund unter dem Schnurrbart |
| `town_crier` | ruft ohne Pause → runde grüne Augen, weit offen; der Mund steht offen |
| `net_master` | sucht seine Söhne → große traurige graublaue Augen; müder Mund im Bart |
| `wreck_bosun` | zerschlägt Boote aus Wut und Angst → harte olivgrüne Augen; gebleckte Zähne |
| `fog_ringer` | hört nur noch den Klang → hohle Augen mit bleichem Licht, kleine Iris; Mund einen Spalt offen |
| `mill_warden` | listiger Eintreiber mit Eis im Blick → halb geschlossene hellblaue Augen; schiefer, höhnischer Mund |
| `bath_warden` | streng → petrolblaue Augen unter geraden Lidern; voller, gespitzter Mund |
| `boat_warden` | wettergegerbt → schmale tiefblaue Augen; trockener Mund im Bart |
| `belfry_warden` | taub, starrt aus dem Helmschatten → kupferbraune Augen; Mund liegt ganz unter dem Bart |
| `forge_warden` | unnachgiebig → glutbraune Augen; aufeinandergepresster Mund |
| `lodge_warden` | lauert unter dem Wolfsschädel → schmale moosgrüne Augen, die viel wandern; Mund liegt unter dem Bart |
| `cap_houndmaster` | hager, wachsam → schmale hellgraue Wolfsaugen, neue Brauen; dünner Mund |
| `cap_banner` | stolz → kornblumenblaue, steil geschnittene Augen; harter, gerader Mund |
| `cap_drummer` | selbstgefällig → kleine schwarzbraune Augen in dicken Wangen; vorgeschobene Unterlippe |
| `cap_ferryman` | rücksichtslos, selbstsicher → meergrüne Augen; breites, schiefes Grinsen |
| `cap_powder` | Schutzbrille bleibt → verwegenes Grinsen mit Zähnen |
| `cap_chainer` | betrogen und müde → hängende, dunkeloliven Augen; der Mund zieht nach unten |
| `cap_watcher` | zielt, warnt niemanden → gelbe Falkenaugen; kleiner, verschlossener Mund |
| `cap_twins`, `twin_image` | elegant, überlegen → nur die freie Seite: tiefblaues Auge mit Wimpern, spöttisch gehobener Mundwinkel |
| `cap_quarter` | satt und missgünstig → verschlagene goldbraune Augen; satter Mund im Bart |

**Halvars eines Auge** war nicht gewollt: Weder Texte noch Bauplan erzählen von einem blinden Auge, das andere war ein grauer Farbfleck der Vorlage. Er hat jetzt zwei.

**Unverändert, weil kein Menschengesicht zu sehen ist:** `cap_shield` (Topfhelm), `cap_surgeon` (leuchtende Brille, Bart ohne Mund), `chain_smith`, `chain_master`, `high_priest`, `wall_captain`, `raven_hunter`, `kiln_warden`, `archive_warden` (Helme, Masken, leere Kapuzen), `hollow_stag`, `fallen_guardian`, `eclipse_heart`, `shadow_hunter`, `shutter_guard`, `bell_footman` (Masken und Schädel), `bell_bearer` (Tuch vor dem Gesicht).

**Nicht hier:** Osric (`councilman`), Frauke (`chain_daughter`) und Arnulf (`chain_father`). Paket 1 zeichnet Bewohner und Boss aus einer gemeinsamen Vorlage, damit eine Person ein Gesicht behält. Meine Fassungen sind zurückgenommen.

## Wo es steht

- `tools/modelle/gesichter-bosse.mjs`: alle Angaben, eingebunden in `nachbesserungen.mjs`
- `src/render/figures/models/faces.ts`: Mienen je Figur, in den Figurenpaketen um die fertigen Modelle gelegt. Runa und Gesche hatten ihre Miene schon im Bauplan; bei Runa sind Lidstand und Zeitversatz geändert.

## Änderungen an gemeinsamen Werkzeugen

Alle abwärtsverträglich; schon gezeichnete Figuren bleiben, wie sie sind.

- `nachbessern.mjs`: `from: '*'` mit `keep` überdeckt alle Farben eines Kastens; `slim` nimmt dem Körper Dreiecke; `deep` und `rise` für steile Augenhöhlen; Nase und Schnurrbart, die mehr als 3 cm über einem Zug stehen, heben ihn nicht mehr an; `LAGE=1` nennt den Abstand zur Haut. Wird die Spieldatei zu groß, versucht der Lauf gröbere Schritte (0,4 bis 0,6 mm). Das Zeichnen ist deutlich schneller.
- `gesicht.mjs`: `n` für weniger Punkte, `shine` für leuchtendes Augenweiß.
- `character.ts`: `live` öffnet bei `roar` und `shout` den Mund. Das gilt für alle Figuren mit lebendiger Miene.

Die Pakete 1, 2 und 4 ändern dieselben Dateien. Beim Zusammenführen sind dort Konflikte zu erwarten.

## Dateigröße

`ash_tyrant` (149,8 kB) und `snow_warden` (150,0 kB) liegen dicht an der Grenze von 150 kB. Dafür gibt der Körper von Karhaz 1350 von 6583 Dreiecken ab, der von Halvar 260 von 5639, der Kopf keines. Bei Karhaz ist im Vergleich aus vier Richtungen kein Unterschied zu sehen; Halvars Körper ist nicht einzeln verglichen. Die zerlegten Figuren `ash_tyrant` und `mill_warden` mussten nicht neu zerlegt werden: Der Lauf arbeitet auf der zerlegten Datei und lässt die Schnitte stehen.

## Geprüft

- Jedes Gesicht vergrößert in Ruhe aus drei Winkeln, mit geschlossenen Lidern, lächelnd und sprechend; dazu Phase 2.
- Filmbilder: Nesrin (`f_sands`), Edda (`f_close`), Albrecht, Edda und Halvar auf der Bank (`m_close`).
- Spielkamera im Kampf: sechs Bosse und Hauptleute ins Waldgebiet gesetzt, keine Fehler. Von schräg oben verdecken Hüte und Kronen die meisten Gesichter; frei zu sehen war Gunnars.
- Mittlere Netzstufe für 16 der Figuren; 28 Menü-Bildnisse neu gezeichnet und angesehen.
- `tsc` ohne Fehler. Figuren- und Modelltests: 931 von 937 grün.
- Ein zweiter Lauf von `nachbessern.mjs` meldet für alle Figuren „nichts zu tun“.

## Offen

- **Sechs rote Fälle in `figures.blick`**: `c_hunter`, `npc_merchant`, `npc_arnulf`, `npc_frauke`, `chain_father`, `chain_daughter`. Dieselben sechs sind schon im Ausgangsstand rot und gehören zu den anderen Paketen.
- Gunnar: Bei vollem Lächeln ist die untere Kante der Zähne unruhig. Im Spiel lächelt er höchstens zu 60 %, dort fällt es kaum auf.
- Halvar und Hakon: Vom Mund ist unter dem Schnurrbart nur ein Teil zu sehen.
- Karhaz im Film (`k_ashlands`) ist in den geprüften Bildern nicht zu sehen; `film_karhaz` gehört zu Paket 4.
- Im laufenden Kampf nur Stichproben (siehe oben); die übrigen Figuren sind in Vorschau und Bildnis geprüft.
