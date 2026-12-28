# Gesichter, Paket 1

Auftrag: `gesichter-auftrag.md`. Alle Figuren dieses Pakets haben eigene Augen mit Weiß, Iris, Pupille, Glanzlicht, Lid und Wimpernlinie. Sie blinzeln, blicken umher, und wo ein Mund zu sehen ist, lächelt und spricht er.

| Figur | Charakter | Augen | Mund |
|---|---|---|---|
| `npc_brannoc` | brummig, ehrlich, beschämt über die Familie | tiefliegend, kantig, stahlblau unter schwerem Lid | schmal und fest geschlossen, in den Bart gesetzt; das helle Hautstück um den alten Mund ist jetzt Bart |
| `npc_onno` | Fischer und Koch, lacht gern | rund, seegrün, halb gesenktes Lid | vom Schnauzbart verdeckt, darum keiner |
| `npc_tarik` | jung, fröhlich, neugierig | groß und offen, warmes Braun | breites Lachen mit Zähnen, ein Winkel höher |
| `npc_joren` | Maeras toter Bruder, traurig, sitzt mit gesenktem Kopf | blasses Blaugrau, äußere Winkel fallen, Tränensäcke | schmal, Winkel nach unten, aschfahl wie die Haut |
| `npc_osric`, `councilman` | ängstlich, müde von Reue | weit offen, kleine graugrüne Iris, fallende Winkel, Tränensäcke | schmal zwischen Schnauz- und Kinnbart |
| `npc_frauke`, `chain_daughter` | junge Schmiedin, fest und wach | Mandelform, Bernstein, zwei Wimpern | geschwungen, mit Amorbogen |
| `npc_arnulf`, `chain_father` | ihr Vater, seit hundert Jahren am Amboss | schmal, matter Bernstein (wie die Tochter), Tränensäcke | vom Bart verdeckt, darum keiner |
| `npc_greta` | Bäckerin, warm und resolut | Augenbinde bleibt | voll und herzlich, ein Winkel höher |
| `npc_merchant` | höflicher Händler mit Witz | Goldbraun statt Oliv, außen fallend, halb gesenktes Lid, keine Wimpern mehr | etwas schmalere Lippen |
| `npc_lost_soul` | Geist | unverändert: Es ist eine Totenmaske mit leeren Höhlen, kein Gesicht | – |

Dieselbe Person hat in beiden Dateien dieselben Angaben (`OSRIC`, `FRAUKE`, `arnulf` in `nachbesserungen.mjs`); nur die Stimmung im Bauplan unterscheidet Boss und Bewohner. `npc_frauke` und `chain_daughter` sind nur nachgebessert, nicht neu umgewandelt.

Neue Mimik im Bauplan: Tarik, Joren, Osric (beide Fassungen), Greta. Bei Arnulf und dem Händler ist der Lidstand angepasst.

## Gemeinsame Werkzeuge (alle Zusätze freiwillig, alte Angaben gelten weiter)

- `nachbessern.mjs`
  - Suche nach der Haut unter den Zügen läuft über ein Raster: rund zehnmal schneller, Ergebnis an Arnulfs Nahdatei bytegleich geprüft.
  - Gleiche Farbflächen und Punkte werden vor dem Schreiben zusammengelegt. Das spart 6 bis 14 kB je Spieldatei ohne Unterschied im Bild; ohne das hätte Frauke 150 kB überschritten.
  - `{ clear, box }` hellt eingebackene Schatten alter Züge auf.
  - Lider dürfen weiter vortreten (17,5 statt 10,5 mm). Vorher stach bei Onno im Nahnetz die Iris durch das geschlossene Lid.
  - Wer nebenher Dateien änderte, bekam manchmal „keine Mimikknochen“ gemeldet; behoben.
- `gesicht.mjs`: Die Zahnreihe nutzt dieselben Spalten wie die Mundhöhle, damit keine dunklen Lücken in den Zähnen stehen. Neu `bite` für weit offene Münder.
- `fineface.ts`: `FaceBuild` kennt zusätzlich `eyeTilt`, `bare` (ohne Wimpern) und `lidOut`.

Corvin und Berta sind nicht neu gerechnet. Wandelt man sie neu um, wirken die Änderungen an Zähnen und Lidern auch bei ihnen; dann bitte neu ansehen.

## Geprüft

- Vergrößert in der Nahstufe: Ruhe, Lider halb und zu, Seitenblick, Lächeln, Sprechen, je aus mehreren Winkeln. Onno zusätzlich in Großaufnahme, weil sein Kopf in der Vorlage stark gedreht ist.
- Mittlere Netzstufe (`net=near`) im weichen Gesprächslicht für Brannoc, Onno, Tarik, Joren, Frauke, Arnulf.
- Im Spiel: Gesprächskamera bei Brannoc und Tarik; Filmbilder `m_close` (Greta, Frauke, Tarik, Brannoc) und `f_sands` (Tarik).
- `figures.blick`: alle Figuren dieses Pakets grün, auch gegen die Nahdateien (einmalig mit einer Abwandlung des Tests).
- `tests/modelle`, `tests/figures.alle`, `tests/figures.sitz` und `tsc` grün. Ein zweiter Lauf von `nachbessern.mjs` meldet überall „nichts zu tun“.
- Bildnisse neu: Brannoc, Onno, Ratsherr, Frauke, Arnulf. Die übrigen Figuren haben keines.

## Offen

- Nicht in der Gesprächskamera angesehen: Onno, Joren, Osric, Frauke, Arnulf, Greta, Wanderhändler, ebenso die drei Bosse im Kampf. Für sie gilt die Prüfung in der Figurenschau.
- `figures.blick` bleibt bei `c_hunter` rot (Weiß vor der Iris). Das war vor diesem Paket schon so und gehört nicht dazu.
- Bei ganz seitlichem Blick (Stufe 1, im Spiel höchstens etwa die Hälfte) reicht Onnos Iris bis an den Rand des Auges.
- Der Lidstand auf den Bildnissen ist Zufall. Wer sie neu zeichnet, sollte auf einen Lidschlag achten und notfalls wiederholen.
- Keine dieser Figuren gehört zu den 13 zerlegten, darum war kein `zerlegen.mjs` nötig.
