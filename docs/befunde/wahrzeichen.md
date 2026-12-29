# Objekte O6: Wahrzeichen für die neuen Karten

Zweig `claude/objekte-wahrzeichen`. Auftrag: `wahrzeichen-auftrag.md`.

## Bestellungen

- `set_wz_a_1.glb` = `01a2bfe7-f3d4-7a19-a820-12f6538443f2`
- `set_wz_b_1.glb` = `01a2bfeb-2102-73fc-8ad3-f88f0f394a00`
- `set_wz_c_1.glb` = `01a2bfed-7e15-79b3-96d6-62ad73717b68`

## Kassenbuch (Obergrenze 240)

| Satz | Inhalt, von links nach rechts | Credits |
|---|---|---|
| `set_wz_a_1` | Druckerpresse, Weinpresse, Kesselpauken, Richterstuhl, Brotofen | 40 |
| `set_wz_b_1` | großer Nagel, Kohleturm, Salzberg, Vogelscheuche, Gedenkstein | 40 |
| `set_wz_c_1` | Esel stehend, Esel liegend, Kutsche, Lesepult, Holzhund mit Schuhen | 40 |

Summe: 120. Die Vorschaubilder des Generators liegen auf einem Host, den diese Umgebung sperrt. Exportiert ist darum ohne Vorschau; beurteilt wird die gelieferte Datei.

## Schritt 1: Baupläne in Teilen

**Befund:** Die Baupläne der Requisiten stecken nicht in `worldParts`, sondern in einem gemeinsamen Nachbarpaket (124,8 kB), weil auch die Filme sie brauchen. `worldParts` wächst durch neue Arten also nicht. Geladen wurden trotzdem immer alle.

**Lösung:** `src/render/props/plans.ts` teilt die Baupläne in Teile (`parts/plan_*.ts`) und fragt nach den Arten, die auf der fertigen Karte stehen, nicht nach dem Gebiet. Die Gebiete leihen sich fast alles voneinander (Gebälk des Nebelmeers steht in sieben anderen Gebieten), eine Liste je Gebiet wäre bei jeder neuen Karte falsch geworden.

- `environmentSteps` wartet vor dem Aufbau auf die Teile dieser Karte. Kommt einer nicht, gilt derselbe Weg wie bei der Spielwelt: `Late`, bis 90 s, dann die bekannte Meldung.
- Steht die Karte, kommen die übrigen Teile nebenher. Ab der zweiten Karte wartet niemand mehr.
- Der Requisitenhelfer holt seine Teile selbst. Fehlt einer, liefert er nichts, und die Seite baut wie bisher.
- `findDef` wirft, wenn ein Bauplan nicht geladen ist. Ein Ding kann so nicht still wegbleiben.
- Filme binden ihre Teile fest ein.
- Was erst im Lauf hingestellt wird (Ecken der Geretteten, Dinge der Abläufe), erscheint, sobald sein Teil da ist.

**Dabei gefunden:** Sieben Aufträge zeichnen Zieldinge aus Teilen, die unter den Requisiten der Karte nicht vorkommen (`gearwork` in `woods_cutters`, `valtheris_ore`, `valtheris_post`, `ash_couriers`, `frost_heralds`, `sea_nephews`; `plinth` in `ash_corals`). `plansFor` liest darum auch `data.look`.

**Dauertests:** `render.plans.test.ts` und `render.plans.quests.test.ts` bauen jede Karte (alle Gebiete mit acht Startwerten, Türen, früher Morgen, Zuflucht in jedem Ausbau, erste Mission, jeder Auftrag an jedem Schauplatz) und vergleichen, was der Aufbau anfasst, mit dem, was `plansFor` nennt. `laden.test.ts` prüft den gebauten Helfer auch in der Wüste und in `ash_corals` und mit einem fehlenden Teil.

| kB, gepackt | vorher | nachher |
|---|---|---|
| Baupläne, die jede Karte lädt | 124,8 | 89,0 |
| Teile je Karte | – | 4,2 bis 11,9 je Teil, zusammen 46,0 |
| `worldParts` (Grenze 380) | 378,7 | 378,9 |
| Requisitenhelfer, zuerst (Grenze 375) | 319,4 | 285,9 |
