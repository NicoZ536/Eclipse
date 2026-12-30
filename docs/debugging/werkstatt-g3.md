# Bild, Kamera, Anfasser (Paket G3)

Jedes Bild im Editor bewegt sich gleich: Szene, Animationsbühne, Film und jede weitere Bühne. Ein gemeinsamer Anfasser verschiebt, dreht und vergrößert überall.

## Kamera

**Leiste unten im Bild.** Drei Griffe zum Halten und Ziehen: *Verschieben*, *Drehen*, *Näher, weiter*. Daneben *Auswahl zeigen*, *Alles zeigen*, *Zurück* und *Mehr*. Wer die Kamera anfasst, bekommt sie von selbst frei, auch im Film. Dann steht links neben der Leiste golden *Spielkamera* oder *Filmkamera*: Ein Klick führt dorthin zurück. Beim ersten Mal erklärt ein kurzer Hinweis die Griffe, danach nie wieder.

| Eingabe | Wirkung |
| --- | --- |
| Zwei Finger streichen | Bild verschieben |
| Umschalt oder Option + zwei Finger | drehen und kippen |
| Spreizen und kneifen | heran und zurück, zur Stelle unter den Fingern |
| Mausrad | heran und zurück, zur Stelle unter der Maus |
| Mittlere Taste, oder Leertaste halten und ziehen | verschieben |
| Rechte Taste | umsehen, dazu W A S D und Q E |
| Alt oder Option + linke Taste | drehen, mit Umschalt verschieben |
| Pfeiltasten | Bild schieben; ist etwas gewählt, das Gewählte. Umschalt: feiner |
| F, Umschalt+F, Umschalt+V | Auswahl zeigen, alles zeigen, zurück |
| Alt+1 bis Alt+6, Alt+0 | vorn, hinten, links, rechts, oben, unten; ohne Tiefe |

Im Film sitzt die Leiste rechts unten, damit Figur und Untertitel frei bleiben.

**Würfel oben rechts.** Eine Fläche anklicken stellt den Blick gerade, am Würfel ziehen dreht. *Ohne Tiefe* zeigt alles gleich groß wie auf einem Plan. *Seiten* nennt dieselben Blicke als Menü.

**Mehr.** Ansichten merken (je Karte, Figur und Film), Eingabegerät, Tempo, Richtung beim Heranholen, Leiste ausblenden. Alles steht auch unter *Ansicht › Kamera und Anfasser* und in den Vorlieben.

## Anfasser

- Pfeil = eine Achse, Quadrat = Ebene, Ring = Drehung mit Winkelbogen, Würfel = Größe, Mitte = frei am Boden oder alles gleichmäßig.
- Neben der Maus stehen Weg, Winkel oder Faktor und der neue Wert. **Alt** zieht zehnmal feiner, **Strg** (Mac: Cmd) rastet ein oder löst.
- **Zahl tippen** während des Ziehens setzt den genauen Wert: Komma, Minus, Rücktaste; Tab geht bei Ebenen zur zweiten Achse. Eingabe oder Loslassen übernimmt, Esc bricht ab.
- Leiste oben links: Achsen *Eigene*, *Welt*, *Blick* (Taste X in der Szene), Raster und Winkel, Regler *Empfindlichkeit* von 10 bis 150 %. Alles gemerkt; Doppelklick auf den Regler stellt 100 % ein.
- Pfeiltasten: in der Szene ein Rasterschritt, am Knochen 1 cm oder 1°, im Film 5 cm, mit Umschalt ein Zehntel. Die Richtung gilt, wie man sie im Bild sieht.

## Gemessen

Weg am Pfeil eines Knochens in Millimetern bei 1 / 5 / 20 Bildpunkten Mausweg, Fenster 1180 × 640 (das Bild ist dort nur 236 Punkte hoch), Empfindlichkeit 100 %:

| Figur | ganze Figur im Bild | halb so weit weg | ganz nah |
| --- | --- | --- | --- |
| Wächter | 19,7 / 98,6 / 394 | 9,9 / 49,3 / 197 | 3,0 / 14,8 / 59,1 |
| Kuschel | 6,9 / 34,3 / 137 | 3,4 / 17,1 / 68,6 | 1,0 / 5,1 / 20,6 |
| Verlorener | 12,1 / 60,3 / 241 | 6,0 / 30,1 / 121 | 1,8 / 9,0 / 36,2 |
| Hohler Hirsch (Boss) | 56,8 / 284 / 1137 | 28,4 / 142 / 568 | 8,5 / 42,6 / 171 |

Jeder Ring dreht bei 1 / 5 / 20 Bildpunkten um höchstens 0,9° / 4,7° / 18,8°, gleich bei welcher Figur und welchem Abstand. Mit Alt ist alles ein Zehntel. Im größeren Bild und näher am Knochen wird der Weg entsprechend kleiner.

**Sprünge.** 90 Blicke (auch genau waagerecht, von oben und 15 cm vor dem Knochen), jeder erreichbare Griff, dazu Wege quer durch die Mitte: Jedes Ziehen beginnt bei null, kein Bildpunkt bewegt mehr als das Dreifache des Mauswegs. Ein Griff, der fast genau zum Auge zeigt, verschwindet, statt unberechenbar zu werden. Bei verkleinertem Bild und bei 125 % Browserzoom bleiben die Griffe mindestens zehn sichtbare Punkte breit.

## Schnittstellen

| Wer | nimmt |
| --- | --- |
| Neue Bühne im Bild des Spiels (G4) | `kit.view.hub = Mitte`, beim Schließen `null`. Leiste, Würfel, Trackpad und Tasten gelten dann von selbst. `kit.view.scope = 'buehne:<name>'` trennt gemerkte Ansichten |
| Bild mit eigener Leinwand | `Eye` aus `shell/navigate/eye.ts` erfüllen und `navigation(host, eye, …)` rufen; Rad und Kneifen an `nav.roll` und `nav.gesture` geben |
| Eigene Dinge anfassen | `Gizmo` mit eigenem `GizmoHost` und Art `'shape'`, oder `Grip` (`show`, `hit`, `grab`, `pull`, `say`, `release`) und sich als `kit.view.grip` eintragen: Damit gelten Zahleneingabe, Achsenwahl und Pfeiltasten |
| Knochen und Rollen (G2) | `Handles` wie bisher. Neu und freiwillig in `Frame`: `own` (eigene Achsen, erst damit steht *Eigene* beim Verschieben im Film zur Wahl) und `free` (Mitte zieht frei) |
| Werkzeuge, die die Stelle unter der Maus meinen | `exact: true` am `ViewTool`: Pinsel, Gummiband, Punkte am Boden |

`Gizmo`, `GizmoHost`, `Handles`, `HandleHost` und `View` sind nur ergänzt. Rechnung ohne Bild: `core/flight.ts` (Kamera), `game/grip.ts` (Anfasser), `shell/navigate/wheel.ts` (Rad oder Trackpad).

## Entscheidungen

- **Rad oder Trackpad** entscheidet das erste Ereignis einer Geste, danach bleibt es dabei. Eine Magic Mouse zählt als Trackpad; wer damit heranholen will, stellt *Maus* ein.
- **Ohne Tiefe** ist ein sehr enger Bildwinkel von weit weg (4°), keine echte Parallelansicht: So bleiben Tuschestil, Schatten und Filmkamera unverändert. In der Szene fällt dabei weg, was weiter vorn steht, als das Bild hoch ist.
- **Drehen** kreist um die Auswahl, wenn sie im Bild ist, sonst um die Bildmitte. Die Stelle bleibt dabei stehen, statt in die Mitte zu springen.
- **Alles zeigen** meint in der Szene Held, Figuren, Benutzbares und Eigenes im Umkreis von 34 m. Die ganze Karte verschwände im Nebel.
- **Leertaste** im Bild wartet auf das Loslassen: getippt spielt sie ab, gehalten und gezogen schiebt sie.
- **Strg** kopiert nur, wenn man damit losgezogen ist. Erst unterwegs gedrückt, kehrt es das Einrasten um; vorher entstand dabei eine Kopie.
- Ein Ring folgt der Maus, je Bildpunkt aber nie viel weiter als ein Bildpunkt auf dem Ring. Schräg gesehen bleibt er etwas zurück, dafür dreht nichts weg.

## Kleine Änderungen an fremden Dateien

`scene/index.ts` und `options.ts` (Achsenwahl, Pfeiltasten nach Blick), `scene/game/tools.ts`, `physics/game.ts`, `ai/game.ts` (`exact`), `settings/index.ts` (Vorlieben), `core/prefs.ts`, `game/gate.ts` (Kneifen in Safari), `main.ts` (Menü, Tastenübersicht), `shell/commands.ts`, `shell/ways.ts` (Rundgang), `ui/icons.ts`. `cutscene/game.ts` ist unberührt.

## Grenzen

- Trackpad und Safari sind mit nachgestellten Ereignissen geprüft, nicht an einem echten MacBook.
- Der Film nennt beim Verschieben einer Figur noch keine eigenen Achsen; *Eigene* fehlt dort, bis `Frame.own` gesetzt wird.
- Mehrere gewählte Objekte haben keine gemeinsamen eigenen Achsen und drehen nur um die Hochachse.
- Unter 1000 × 600 Bildpunkten öffnet der Editor wie bisher nicht; das betrifft auch starken Browserzoom.

## Geprüft

- `tests/editor.werkstatt-g3.test.ts`: Kamera, Erkennung von Rad und Trackpad, Ansichten, Vorlieben, Anfasser ohne Browser. Alle Editor-Tests (478) und `npm run typecheck` sind grün.
- `node e2e/editor-werkstatt-g3.mjs [Ordner] [szene|eingabe|knochen|mass|film|klein]` mit echter Maus, Rad-, Finger- und Kneif-Ereignissen, bei 1180 × 640 und 1440 × 820; Bilder vergrößert angesehen.
- `editor-szene` (alle 23 Teile), `editor-animation` (alle Teile einzeln), `editor-bedienung`, `editor-physik-ki`: ohne Fehler. Drei Prüfungen in `editor-szene greifen` und zwei in `editor-physik-ki` schlugen schon vor diesem Paket fehl (Strg unterwegs, versetzter Punkt am Boden) und sind mit behoben.
- `editor-bedienung` prüft im Rundgang jetzt zusätzlich den neuen Schritt *Bild bewegen*; keine Prüfung ist entfallen.
- Nach dem Einmischen des gemeinsamen Stands (F1, F2, F3) erneut geprüft. Die Schwelle von vier Bildpunkten wird vom ersten Schritt abgezogen, statt ihn ganz zu verschlucken (`beyond` in `core/flight.ts`, mit Test und Browserprüfung). Offen aus dem gemeinsamen Stand: `editor-animation dreh` und `runde` sowie drei Teile von `editor-film-f1` suchen noch das alte Fenster „Leere Bühne“, das F3 ersetzt hat; ohne diesen Zweig scheitern sie genauso. Außerdem bleibt nach dem Umschalten von „Einfach“ auf „Genau“ `CutPart.simple` an, bis der Film neu geöffnet wird: Die Kamerafahrt fehlt so lange im Bild.
