# Haar und Stoff der Bosse, Wärter, Hauptleute und Zwischengegner

Stand 29.12.2026, Zweig `claude/haar-bosse`. Gewöhnliche Gegner, Begleiter und Bewohner bearbeitet Sitzung H2.

## Ursache

Beim Umwandeln standen Röcke, Umhänge und Haar in den Angaben unter `without`: Die Datei hängte sie an Beine, Brust und Kopf. Die Ketten des Bauplans waren da, bewegten aber keinen Punkt. Betroffen waren alle Figuren dieses Bereichs außer vier (gefallener Wächter, Mauerhauptmann, Flottenkapitänin, Quartiermeister). Mäntel und Fahnen, die der Bauplan neben der Datei zeichnet (Späherin, Ausrufer, Bannerträgerin, Hausverwalter, Netz des Bootswärters), schwangen schon vorher.

## Lösung

- **`hang`** in `tools/modelle/nachbesserungen.mjs`, gerechnet in `tools/modelle/behang.mjs`: wählt Stoff oder Haar nach Farbe, Kasten und Knochen, rückt die Ketten an das Netz (`fit` in der Datei, das Netz bleibt, wie es ist) und verteilt die Anteile zwischen Nachbarbahnen und Gliedern. Beine unter dem Stoff bleiben an den Beinen.
- **Reihenfolge je Figur:** `nachbessern` → `entspannen` → `nachbessern` (Borten folgen dem entspannten Stoff) → `bedecken` → `rueckseiten`. Zerlegte Figuren (Aschetyrann, Müller) ohne `entspannen` und `bedecken`. `hang` läuft je Datei nur einmal (Merker `hung`): Wer Angaben ändert, beginnt mit der Datei vor dem Nachbinden (Stand `70b2a712`).
- **`bedecken.mjs`** behält jetzt die Feinheit der Datei (vorher rutschten gezeichnete Pupillen), bearbeitet auch die Nahdatei und hält die Grenze von 150 kB ein.
- **Zählen:** `node tools/modelle/ketten.mjs <kennung …>` nennt je Kette Fläche und Fläche am letzten Glied.
- **Dauertest:** `tests/figures.ketten.bosse.test.ts`. Ausnahmen stehen dort einzeln mit Grund.

Neue Ketten im Bauplan: Bart (Aschetyrann, Bootswärter, Jäger, Netzmeister, Schneewärter), Zopf (Badewärterin), zwei Zöpfe (Frostamme), Rückenbahn des Schurzes (Schmied). Dafür haben Frostamme und Orakel je Rockbahn ein Glied weniger; alle Figuren bleiben unter 128 Knochen (Orakel vorher 136, Frostamme 129).

## Je Figur

| Figur | hing vorher | schwingt jetzt | bleibt bewusst fest |
|---|---|---|---|
| hollow_stag | nichts | Mähne beidseits, Brustfell als Bart, Moos an Flanken und Hüfte, Schwanz | Geweih und Schädel sind ein Stück |
| drowned_oracle, mirror_image | Fangarme | Kleid, langes Haar am Rücken, weite Ärmel | – |
| chain_father, npc_arnulf | Kette am Handgelenk | Schurz vorn und hinten, Bart | – |
| chain_daughter | Zopf nur am ersten Glied | Schürze, Zopf bis zur Spitze | – |
| chain_marshal | nichts | Mantelschöße | kurzer Schulterkragen, Hutfeder |
| chain_master | Robe nur oben | Robe bis zum Saum | – |
| chain_smith | Hakenkette | Schürze | – |
| light_keeper | nichts | Kleid | kinnlanges Haar |
| eclipse_heart | nichts | Kleid mit Zipfeln | – |
| ash_tyrant | Lendentuch | Lederschurz hinten, Bart | – |
| fallen_guardian, wall_captain | Lendentuch | unverändert | Rüstung ohne Umhang, Federbusch |
| fleet_captain | Mantel | unverändert | Haar bis zum Kinn: Die Vorlage hat keinen Zopf |
| fog_ringer | Haar zum Teil | Kleid, untere Hälfte des langen Haars | obere Haarhälfte liegt am Rücken an |
| frost_nurse | Kinderdecke | Glockenrock samt Borte, beide Zöpfe | Schultertuch |
| high_priest | nichts | Robe | Kragen und Überwurf auf den Armen |
| raven_hunter | nichts | zerfetzter Rocksaum | Federkragen |
| archive_warden | Löschhütchen | Robe samt Enden der Stola | – |
| bath_warden | nichts | Kleid mit Schürze, Handtuch vorn und hinten, Pferdeschwanz | – |
| belfry_warden | Glockenseil | Stofflatz | Beinplatten, kurzer Bart |
| boat_warden | Netz | Ölmantel, Bart | – |
| forge_warden | nichts | Mantel | kurzes Haar unter dem Helm |
| kiln_warden | nichts | Schürze und Kittel | Schulterkragen |
| lodge_warden | Köder | Mantel, Bart | Fell am Rücken; einen Schweif hat die Vorlage nicht |
| mill_warden | nichts | Rock | Beutel am Gürtel |
| snow_warden | Laterne, Wimpel | Rock, Bart | Fellkragen mit Schnee |
| town_crier | Mantel | gezackter Rock | – |
| councilman | nichts | Robe mit Pelzsaum | Bart liegt auf dem Pelzkragen, Ärmelstulpen |
| house_steward | Vorhang | Frackschöße | – |
| cloth_weaver | Fransen | Rock | Schultertuch, Haube |
| net_master | Netze | Mantel, Bart | – |
| wreck_bosun | nichts | Schürze, Zipfel des Kopftuchs | kurzer Bart |
| cap_banner | Fahne | Rock, Zopf auf der Schulter | – |
| cap_chainer | Kettenstücke am Joch | Schurz | – |
| cap_drummer | nichts | Saum des Waffenrocks | Schnurrbart |
| cap_ferryman | Tangumhang | beide Zöpfe, gedämpft | Hemdschoß |
| cap_houndmaster | Fell, Leinen | Rock | Haarkamm steht ab |
| cap_powder | nichts | Schürze | kurzes Haar |
| cap_shield | nichts | Waffenrock | – |
| cap_surgeon | nichts | Schürze rundum | – |
| cap_twins, twin_image | Hutfeder | Rockschöße beider Farben | – |
| cap_watcher | Umhang | Rock | Haar unter der Kapuze |

## Geprüft

Jede Figur in Ruhe, Gang, zwei Angriffen, Taumeln und Sturz von vorn, seitlich und hinten; Hirsch, Schmied und Orakel zusätzlich vergrößert mit sechs Bildern je Bewegung. Erst dabei gefunden und behoben: Hosen vor dem Schurz (Schmied, Bootsmann), zackende Borte der Frostamme, falsch verteilte Rockbahnen, verrutschte Pupillen, offene Innenseiten bei Orakel, Jäger und Aschetyrann. Es rechnen nur Ketten, an denen etwas hängt (`anim/worn.ts`).

## Offen

- **bath_warden:** Im letzten Bild des Sturzes blitzt vor der Schürze kurz ein kleiner Splitter des eingeklappten Eises aus Phase 2 auf.
- **forge_warden, bath_warden:** Beim weiten Schritt nach hinten steht der Stiefel kurz am Saum heraus.

- **hollow_stag, Test `bosses.a` (hs_kick):** Der Tritt trifft laut Test zu ungenau. Das war schon auf dem Ausgangsstand `70b2a712` so.
- **cap_ferryman:** Die Zöpfe sind in der Vorlage mit dem Hemd verwachsen. Sie schwingen deshalb nur zu gut einem Drittel mit, sonst zögen sich Fäden.
- **cap_quarter:** Der Bauplan hat keine Ketten; die drei Pelze bewegt er über eigene Knochen. Sie wirken schwer und schwingen kaum. Nicht Teil dieses Auftrags.
- **npc_osric, npc_frauke:** Dieselben Personen wie councilman und chain_daughter, aber Dateien von H2. Damit beide gleich schwingen, dieselben `hang`-Einträge übernehmen.
