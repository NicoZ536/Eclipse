# Haar und Stoff der Bosse, Wärter, Hauptleute und Zwischengegner

Stand 29.12.2026, Zweig `claude/haar-bosse`. Gewöhnliche Gegner, Begleiter und Bewohner bearbeitet Sitzung H2.

## Ursache

Beim Umwandeln standen Röcke, Umhänge und Haar in den Angaben unter `without`: Die Datei hängte sie an Beine, Brust und Kopf. Die Ketten des Bauplans waren da, bewegten aber keinen Punkt. Betroffen waren alle Figuren dieses Bereichs außer vier (gefallener Wächter, Mauerhauptmann, Flottenkapitänin, Quartiermeister). Mäntel und Fahnen, die der Bauplan neben der Datei zeichnet (Späherin, Ausrufer, Bannerträgerin, Hausverwalter, Netz des Bootswärters), schwangen schon vorher.

## Lösung

- **`hang`** in `tools/modelle/nachbesserungen.mjs`, gerechnet in `tools/modelle/behang.mjs`: wählt Stoff oder Haar nach Farbe, Kasten und Knochen, rückt die Ketten an das Netz (`fit` in der Datei, das Netz bleibt, wie es ist) und verteilt die Anteile zwischen Nachbarbahnen und Gliedern. Beine unter dem Stoff bleiben an den Beinen.
- **Reihenfolge je Figur:** `nachbessern` → `entspannen` → `nachbessern` (Borten folgen dem entspannten Stoff) → `bedecken --duenn` → `rueckseiten`. Zerlegte Figuren (Aschetyrann, Müller) ohne `entspannen` und `bedecken`. `hang` läuft je Datei nur einmal (Merker `hung`): Wer Angaben ändert, beginnt mit der Datei vor dem Nachbinden (Stand `70b2a712`).
- **`under`**, ebenfalls in `behang.mjs`: Beinflächen, die in Ruhe dicht unter einer Bahn liegen, nehmen deren Farbe an. Drückt sich im Ausfall ein Knie durch, sieht man Stoff statt eines dunklen Flecks. Genutzt bei Bannerträgerin, Sprengmeister, Müller, Jäger, Bootsmann, Schmied und Arnulf; Schmiedewärterin und Kesselwärter färben dasselbe über Kasten und Farbe.
- **`shed`**, ebenfalls in `behang.mjs`: Doppelter Stoff verliert sein Futter, `rueckseiten` legt die Innenseite danach genau auf die Außenlage. Das Futter stand in der mittleren und fernen Netzstufe vor der gröberen Außenlage, sobald der Stoff schwang: beim Müller große dunkle Dreiecke am hinteren Saum. In der Nahstufe war das nicht zu sehen. Gemessen je Haltung über alle Figuren; Müller 591 → 27 cm² in der mittleren Stufe, Schmiedewärterin 493 → 15. Genutzt bei Müller, Schmiede-, Kessel-, Boots-, Jagdhütten- und Schneewärter, Bannerträgerin, Feldscher, Zwillingen und ihrem Spiegelbild, Kettenmeister. Bei geschlossenen Roben (Orakel, Nebelläuterin, Hohepriester, Badewärterin, Sonnenfinsternis) half es nicht und blieb weg.
- **`rueckseiten.mjs` und die Durchblickmessung** lesen die Dreiecke in Baufolge (`madeOrder`). Seit `core/order.ts` sie für die Grafikkarte umordnet, landeten neu gerechnete Innenseiten auf falschen Dreiecken. Wer das Werkzeug zwischen dieser Umstellung und dieser Korrektur benutzt hat, muss es für die Figur noch einmal laufen lassen.
- **Nachgang an drei Figuren:** Müller: Der Schlitz unten links kam von Hosenflächen, deren Ecken halb am Rock hingen; sie tragen jetzt dessen Farbe, der Rock hat überall eine Innenseite (`WHOLE`) und mehr Abstand zum Bein. Weberin: Das viereckige Bortenstück war ein Buckel der Vorlage und ist geglättet; die Bahnen enden höher (`low: 0.2`), der Saum schlägt nicht mehr um. Kettenträger: Der helle Strich im Rücken war keine Lücke, sondern die waagerechte Oberkante des Gurts im Kantenlicht; die Stufe ist abgeflacht.
- **Messung `holes` in `tools/modelle/deckung.ts`** (Test „nirgends sieht man durch die Figur hindurch“) las nur die Hauptliste und hielt jede Innenseite aus `rueckseiten.mjs` für ein Loch, obwohl das Spiel sie zeichnet. Sie zählt `lining` jetzt mit, die Grenze von 1,5 Promille ist unverändert. Gegenprobe ohne Innenseiten: Schmiedewärterin 18,6, Spiegelbild 36,7. Mit ihnen liegen alle zwölf Figuren ohne Futter unter 0,9. Schmiedewärterin, Bannerträgerin, Kettenmeister und Feldscher tragen dafür wie der Müller am ganzen Rock eine Innenseite.
- **Fransen am Webrahmen** halten jetzt Abstand zum Rock, die äußerste weicht nach vorn aus.
- **Abstand zum Bein (`pad`)** größer bei Schmiede-, Kessel-, Bade- und Bootswärter, Kettenträger, Schildträger und Hohepriester.
- **`bedecken.mjs`** nimmt mit `--duenn` keine verdeckten Flächen mehr weg (im Schritt klafften dort Löcher), dünnt nur aus. Es behält jetzt die Feinheit der Datei (vorher rutschten gezeichnete Pupillen), bearbeitet auch die Nahdatei und hält die Grenze von 150 kB ein.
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

Jede Figur in Ruhe, Gang, zwei Angriffen, Taumeln und Sturz von vorn, seitlich und hinten; Hirsch, Schmied und Orakel zusätzlich vergrößert mit sechs Bildern je Bewegung. Erst dabei gefunden und behoben: Hosen vor dem Schurz (Schmied, Bootsmann), zackende Borte der Frostamme, durchstoßende Knie, das Eisdreieck der Badewärterin, das gezogene Dreieck im Schurz des Kettenträgers, die im Sturz zu schmal zusammensinkende Robe des Hohepriesters, falsch verteilte Rockbahnen, verrutschte Pupillen, offene Innenseiten bei Orakel, Jäger und Aschetyrann. Es rechnen nur Ketten, an denen etwas hängt (`anim/worn.ts`).

## Offen

- **bath_warden:** Beim weiten Schritt schaut der hintere Schuh kurz seitlich am Saum heraus. Das eingeklappte Eis aus Phase 2 liegt jetzt hinter dem Rock und zieht sich nicht mehr auseinander.
- **boat_warden:** Beim Ausholen zum ersten Angriff scheint am linken Knie ein handgroßes Stück Hose durch den offenen Mantel. Umfärben half nicht: Von vorn bekam die Hose gelbe Streifen.
- **high_priest:** Im Sturz drückt von hinten ein Zipfel des Ärmels als kleiner Punkt durch die Robe.
- **hollow_stag, Test `bosses.a` (hs_kick):** Der Tritt trifft laut Test zu ungenau. Das war schon auf dem Ausgangsstand `70b2a712` so.
- **cap_ferryman:** Die Zöpfe sind in der Vorlage mit dem Hemd verwachsen. Sie schwingen deshalb nur zu gut einem Drittel mit, sonst zögen sich Fäden.
- **cap_quarter:** Der Bauplan hat keine Ketten; die drei Pelze bewegt er über eigene Knochen. Sie wirken schwer und schwingen kaum. Nicht Teil dieses Auftrags.
- **npc_osric, npc_frauke:** Dieselben Personen wie councilman und chain_daughter, aber Dateien von H2. Damit beide gleich schwingen, dieselben `hang`-Einträge übernehmen.
