# Eigene Augen und eigener Mund für jede Figur mit sichtbarem Gesicht

Wunsch des Auftraggebers, wörtlich: „bei den ganzen charakteren welche dialog haben und/oder in filmsequenzen sind entferne diese punktaugen und gib allen individuelle augen so wie reesa zum beispiel hat“ · „wichtig ist dass die augen induviduell sind und nicht bei jedem gleich sondern passend zum charakter genauso wie der mund“ · „mach das ganze natürlich nur bei den charakteren wo man den mund bzw die augen tatsächlich sieht … wenn zb einer einen helm auf hat … da natürlich nicht“.

## Ergebnis je Figur
- Keine Punktaugen, keine aufgemalten Augenflecken: Weiß, Iris in eigener Farbe, Pupille, Lichtpunkt, Lid mit Wimpernlinie, bei Bedarf Tränensack, Wimpern, Fältchen.
- Form, Größe, Neigung, Farbe, Lidstand, Mundform, Lippenfülle, Lächeln und Miene folgen dem **Charakter** (Texte in `src/data`, Kopfkommentar des Bauplans lesen). Zwei Figuren nebeneinander dürfen nie dieselben Augen haben. Müde, streng, verschmitzt, scheu, gutmütig: Man soll es am Gesicht ablesen.
- Lebendig: blinzelt, blickt umher, lächelt, bewegt beim Sprechen den Mund.
- Leuchtende Augen von Geistern und Bossen dürfen leuchten, brauchen aber Form, Iris und Lid statt einer leeren Scheibe, wo ein Menschengesicht zu sehen ist. Masken, Schädel, geschlossene Helme, Augenbinden, leere Kapuzen bleiben, wie sie sind. Ist nur der Mund oder nur ein Auge sichtbar, bekommt nur das neue Züge.
- Die Menschen bleiben würdevoll; keine Karikatur, keine Puppe. Der Stil des Spiels (Kupferstich, klare Flächen) bleibt.

## Weg
Muster: `npc_corvin` und `npc_berta` in `tools/modelle/nachbesserungen.mjs`, Bausteine `eyes`, `lips` in `tools/modelle/gesicht.mjs` (Kommentare lesen), Umsetzung `draw` in `tools/modelle/nachbessern.mjs`.
1. Bauplan: braucht Mimikknochen und eine Miene. Steht `faceBones`/`live` schon darin, nichts tun. Sonst `lively(modell, { seed, smile, beam, lids, brows, tilt, gaze })` aus `src/render/figures/parts/character.ts` um das fertige Modell legen (Beispiel `mood` in `npcs_freed.ts`). `seed` je Figur anders, sonst blinzeln alle zugleich.
2. Lage der alten Augen und des Mundes: `node tools/modelle/nachbessern.mjs --inseln <name>` nennt Farbflächen mit Ort (x, y, z in Metern des Modells). Knopfaugen liegen meist bei ±x auf gleicher Höhe.
3. Alte Augen, alten Mund mit `{ from: [Farben], to: Hautfarbe, box }` überdecken. Brauen bleiben, wenn sie gut sind. Kerben der alten Züge vorher mit `{ ease: 10–14, box }` glätten.
4. `{ draw: [...eyes(...), ...lips(...)] }` anhängen. Links und rechts dürfen über `{ left, right }` leicht abweichen. Farbtöne müssen innerhalb der Figur eindeutig sein. Lippen im Spiellicht dunkler als gedacht: hell genug wählen. Unter einem Bart `up`/`low` klein; ist der Mund ganz vom Bart verdeckt, keinen zeichnen.
5. `node tools/modelle/nachbessern.mjs <name>` ändert `data/` und `close/`. **Vor jedem neuen Versuch beide Dateien mit `git checkout <ausgangsstand> -- …` zurückholen**, der Lauf arbeitet auf dem fertigen Netz. Ein zweiter Lauf muss „nichts zu tun“ melden. `data` höchstens 150 kB.
6. Zerlegte Figuren danach mit `node tools/modelle/zerlegen.mjs <name>` neu zerlegen (Liste in `docs/befunde/figuren-module.md`).
7. Figuren mit gezeichnetem Kopf im Bauplan (`fineFace`) haben schon Augen und Mund: dort die Angaben in `FaceBuild`/`eyes`/`mouth` je Figur unterscheiden, danach Modelldatei neu umrechnen, falls sich Knochenlagen ändern. **Reesa (`npc_veyra`) nicht anfassen.** Kuschel und Gizmo auch nicht.

## Prüfen (Pflicht, selbst und vergrößert)
- `npx vite --port 5405 &`, dann `FIG_URL=http://127.0.0.1:5405 node tools/bilder/gesichter.mjs <ordner> <id …> [--hoehe 0.27] [--winkel -0.8,-0.4,0,0.4,0.8]`: sechs Zeilen (Ruhe, Lider halb, Lider zu, Seitenblick, Lächeln, Sprechen). Jede Zeile ansehen, danach Ausschnitte mit `--hoehe 0.14`. Suchen nach: Haut, die durch Weiß oder Iris sticht; Iris durch das geschlossene Lid; Lid, das von der Seite absteht; Lücken in den Zähnen; Reste der alten Augen; Schielen; Mund schief zur Nase; Zacken an den Lippen.
- Dann im Spiel, wie es der Spieler sieht: Gesprächskamera bzw. Filmbild, falls die Figur dort vorkommt, und mittlere Netzstufe (`net=near`).
- `npx vitest run tests/figures.blick tests/modelle tests/figures.alle tests/figures.sitz` und `npx tsc --noEmit`. Der Dauertest `figures.blick` prüft Iris vor Weiß und Lid vor Iris in allen Blicken; Grenze nicht aufweichen. Rote Fälle deiner Figuren gehören dir.
- Menü-Bildnis jeder geänderten Figur neu zeichnen (`node src/ui/dev/portraits.mjs <kennung …>`, Zwischengegner `node tools/bilder/gegner.mjs`) und ansehen.
- Rund um das Gesicht darf sonst nichts anders aussehen als vorher.

## Regeln
Nur auf dem eigenen Zweig arbeiten und pushen, in kleinen Schritten; keine anderen Figuren ändern. Verbesserungen an gemeinsamen Werkzeugen (`gesicht.mjs`, `nachbessern.mjs`, `fineface.ts`) nur abwärtsverträglich und im Bericht nennen. Nichts in Tripo, ElevenLabs oder Suno erzeugen. Kein `main`, kein Zugriff auf den Server, kein PR. Spieltexte Deutsch, Kommentare knapp auf Deutsch. Bericht nach `docs/befunde/gesichter-<paket>.md`: je Figur ein Satz (Charakter → Augen, Mund), was offen ist, ehrlich.
