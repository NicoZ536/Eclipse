# G6: Teile einer Figur unabhängig bewegen

Schwert, Schild, Hut, Umhang, Kette oder ein Stück der Haut hängen nicht mehr fest an der Figur. Woran ein Teil hängt, hat jetzt eine Zeit. Dieselbe Bedienung gibt es im Animation Editor, im Film, in der Werkstatt und an Figuren der Szene.

## Bedienung

1. **Teil anklicken**, im Bild oder in der Liste „Teile“ (Bild und Name, kleine Stücke zugeklappt).
2. **Schalter im Bild**, drei Worte:
   - **Bewegt sich mit der Hand** (sonst „mit dem Körper“ oder „mit dem Teil“): Das Teil geht mit. Liegt es frei, holt die Hand es ab.
   - **Bleibt, wo es ist**: Es steht im Raum, was die Figur auch tut.
   - **Hand folgt**: Am Teil ziehen, Hand und Arm gehen mit. Reicht der Arm nicht, beugt sich der Rumpf; was dann noch fehlt, steht als Meldung daneben.
3. Daneben: **Geben an** (rechte, linke, beide Hände, Körperteil, anderes Teil, andere Figur im Film, frei), **Boden** (stecken oder legen), Verschieben, Drehen, Größe, **Mehr** (ausblenden, umbenennen, austauschen, anderer Figur geben, als Gegenstand ablegen, wie im Spiel).

| Ort | Weg dorthin | Gilt |
|---|---|---|
| Animation Editor | Teil im Bild anklicken | ab dem Abspielkopf, Zeile „Teile“ auf der Zeitleiste |
| Film | Figur wählen, „Teile“ | ab dem Abspielkopf, Zeile „Teile“ der Figur |
| Werkstatt | Figur öffnen, Karte „Teile“ | immer, für jede Figur dieser Art |
| Szene | Figur wählen, „Teile bewegen …“ | immer, für jede Figur dieser Art |

Bei Bewohnern der Karte führt „Teile bewegen …“ in die Werkstatt.

## Entscheidungen

- **Beim Wechsel bleibt das Teil, wo es ist.** Der neue Halt übernimmt seine wirkliche Lage in diesem Augenblick. Im Animation Editor hält derselbe Schritt die Haltung mit fest (Loslassen, Übergeben, Abstellen, Greifen, Zugreifen). So verschiebt eine spätere Änderung der Hand das abgelegte Teil nicht.
- **Rechnung nach allen Bewegungen, vor Stoff und Haar.** Waffen und Stücke an eigenen Knochen bewegen sich samt allem, was daran hängt. Stücke der Haut bekommen erst beim Lösen ein eigenes Netz; Körper und Stück werden an der Naht geschlossen. Wer nichts ändert, behält die Netze und die Haltungen des Spiels.
- **Der Kopf ist kein Teil.** Haar, Hut und Helm lassen sich abnehmen, das Gesicht bleibt.
- **Zu große fremde Modelle** schrumpfen beim Austauschen auf das Maß des Teils.
- **Im Kampf zählt weiter der Treffer des Spiels.** Ist die Waffe beim Treffer woanders, steht das neben dem Bild.
- **Kuschel, Gizmo und das Holzschild:** kein Lösen, Schneiden, Austauschen, Anhängen; gesperrt in Oberfläche, Rechnung und Prüfung fremder Dateien.

## Grenzen

- Farbflächen der Haut enden an Dreieckskanten. Haben Stoff und Körper dieselbe Farbe, kann der Rand leicht zackig sein.
- Aus einer berechneten Bewegung werden mit der ersten Änderung Haltungen (G1). Sie treffen das Original auf wenige Millimeter; am Wechsel selbst wird die gemessene Haltung genau festgehalten.
- Wer im Film eine Figur bearbeitet, sieht sie bis zum Abspielen ohne zufällige kleine Gesten. Nur so zeigt dieselbe Filmzeit immer dieselbe Haltung.
- Gibt eine Figur ein Teil an eine andere, wandert es in einer Viertelsekunde hinüber. Die Hände bringt man selbst zueinander.
- „Hand folgt“ gibt es nur bei Zweibeinern mit Händen; bei Vierbeinern erscheint es gar nicht. Geprüft und so belassen: Es lässt eine zweite Hand einem gehaltenen Teil nachgreifen, ein Lauf würde dabei vom Boden gezogen. Ein Teil an Maul, Kopf oder Pfote hängt „Geben an → Körperteil“ an.

## Aufbau

`src/pack/shape/parts.ts` (Daten, Prüfung) · `src/pack/motion/parts/` (finden, schneiden, rechnen, fremde Modelle) · `src/pack/view/parts.ts` (wirkt im Spiel) · `src/editor/modules/parts/` (Oberfläche für alle vier Orte).

**Berührte fremde Dateien**

- Kern: `pack/motion/{clips,subject,troupe}.ts`, `pack/shape/{clips,poses,objects}.ts`, `pack/view/{objects,objects/sources}.ts`
- Animation (G1): `editor.ts`, `game.ts`, `game/handles.ts`, `model.ts`, `panel.ts`, `poses.ts`, neu `parts.ts`
- Film (G2): `game.ts`, `game/pose.ts`, `pose/{desk,model,view}.ts`, neu `pose/parts.ts`
- Werkstatt (G4): `figures.ts`, `game.ts`, `index.ts`, neu `parts.ts`
- `editor/shell/words.ts`

**Unterwegs behoben:** Das Nachrechnen eines Films zeigte dieselbe Stelle jedes Mal bis zu einigen Zentimetern anders, weil ungesehene Figuren nur jedes vierte Bild rechneten. Jetzt rechnen dabei alle jedes Bild und beginnen gleich. Das betrifft nur den Editor.

## Prüfungen

- **Rechenlauf über alle Figuren** (195 Prüfungen, `tests/pack.parts.alle.*`): Unveränderte Teile lassen jede Bewegung Bild für Bild gleich; beim Lösen und Greifen kein Sprung über 1 mm und 0,1 Grad.
- **Tests:** Editor 569, Pack und Ladegrenzen 263, Figuren 3420 (dieser lange Lauf vor den letzten Zusammenführungen; seither änderte dort nur `crowns.ts` etwas, dessen Tests bestehen). Neu: `pack.parts.test.ts`, `editor.werkstatt-g6.test.ts`.
- **`e2e/editor-werkstatt-g6.mjs`** mit echter Maus: Talla im Animation Editor und im Film (wählen, lösen, Hand heben, andere Hand, Boden, greifen, andere Figur, Rückgängig, Speichern, Neuladen), Figur eines eingebauten Films, Werkstatt, Wirkung im Spiel, Szene. Dazu Wächter, Schatten, Arkanistin, Jäger, Bewohner, Kettenboss, zwei Waffen, Schild, Hirsch, Schnitte und Kater. Bilder von vorn, hinten und in Bewegung angesehen, auch bei 1180 × 640.
- `editor:einspielen` übernimmt Teile und Schlüssel.
- Prüfläufe von G1 bis G4 und Animation bestehen bis auf die Punkte unten. G3, G4 und Animation liefen vor der letzten Änderung am Nachrechnen der Filme.

**Früher offen, nicht aus G6, inzwischen erledigt** (am 1.1. einzeln gelaufen, alle ohne Fehler): `werkstatt-g2 kette` 8, `werkstatt-g1 umfang` 16, `film-f1 leiste` 30 Prüfungen, `bedienung` alle Teile. `kette` braucht ohne Grafikkarte gut drei Minuten.

Einmal unter Last gescheitert, einzeln wiederholt in Ordnung: `werkstatt-g2 haende`, `werkstatt-g4 neu` und `figur`.
