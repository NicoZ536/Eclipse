# G5 Umfang: Vergleich mit großen Engines, Effekte, Lücken

Der Editor wurde dafür selbst bedient (Startseite, Menüs, Suche mit Alltagswörtern) und mit Unity, Unreal und Godot verglichen. Aufgenommen ist nur, was diesem Spiel nützt. ✓ = war da, ◐ = war da, aber kaum zu finden, ✗ = fehlte. Rechts steht, was dieses Paket daraus gemacht hat.

| Funktion | vorher | jetzt |
| --- | --- | --- |
| Szene, Hierarchie, Inspektor, Physik, KI, Klang, Material, Messwerte | ✓ | unverändert |
| Effekt-Editor (Partikel) | ✗ | Anordnung „Effekte“: alle Effekte des Spiels und eigene in Schichten |
| Vorlagen mit Verbindung (Prefabs) | ✗ | Fenster „Vorlagen“ |
| Mehrere Objekte zugleich ändern | ◐ | Inspektor zeigt gemeinsame Felder, Ungleiches heißt „verschieden“ |
| Fähigkeiten und Waffen | ✗ (nur Zahlen) | Fenster „Fähigkeiten“ mit Waffen und Schlägen |
| Gespräche und Aufträge mit Verzweigung | ✗ (nur einzelner Skriptbaustein) | Fenster „Gespräche und Aufträge“ |
| Lichtstimmung je Raum | ✗ | Welt › Stimmung, „Nur dieser Raum“ |
| Messen im Bild | ✗ | Umschalt+L: Strecke, Kreis, Fläche, Laufzeit |
| Zwei Stände vergleichen | ◐ (nur Text) | zusätzlich als Bild nebeneinander mit Schieber |
| Hilfe am Bedienelement | ✗ | „Was ist das?“, Umschalt+F1 |
| Ebenen, Sperren, gemerkte Prüfszenen, Gegner aus Bausteinen | ◐ | unverändert, jetzt über Suche in Alltagswörtern zu finden |
| Animation, Film, Kamera, Anfasser, Objektwerkstatt | – | gehören G1–G4 und F1–F3, hier nur notiert |

## Bedienung

- **Effekte**: links Vorlage oder Spieleffekt anklicken, er läuft auf leerer Bühne mit Figur in Schleife. Unten Schichten mit Zeitachse, rechts alle Regler. „Einsetzen“ bringt ihn an eine Fähigkeit oder in die Szene; Animation, Film und Skript bieten ihn in ihren Listen an. „Zeit messen“ misst wirklich, statt zu schätzen.
- **Vorlagen**: Auswahl › „Vorlage aus der Auswahl“. Jede Änderung an einer Stelle gilt für alle; einzelne Abweichungen bleiben und lassen sich zurücknehmen.
- **Fähigkeiten und Waffen**: Vorlage wählen, Bausteine ändern, „Jetzt auslösen“, „Auf Platz 1 legen“, F5.
- **Gespräche und Aufträge**: Texte stehen direkt im Baum. Der Knopf hinter jeder Antwort sagt, wie es weitergeht; „Folge“ beginnt Aufträge, setzt Merker, gibt Beute, ruft Gegner, öffnet Tore, spielt Filme. Ein Schritt kann mehrere Wege haben, jeder mit eigenem Ausgang. Der Schritt, der im Spiel gerade läuft, leuchtet. Was fehlt, steht rot an seiner Stelle und verhindert das Einspielen.
- **Raumstimmung**: Raum wählen, „Nur dieser Raum“ oder alle dieser Art; beim Betreten blendet sie ein.

Alles liegt im Projekt (Abschnitte `effects`, `skills`, `story`, dazu `scene.templates` und `environment.rooms`), ist rückgängig zu machen und lässt sich einspielen. Alte Projekte öffnen unverändert.

## Entscheidungen

- Gespräche und Aufträge werden in visuelle Skripte übersetzt (`src/pack/scripting/story.ts`). So gelten sie auch auf dem Spielserver, und beide Seiten hören dieselben Signale. Neue Skriptbausteine dafür: „Auftrag anzeigen“, „Steht im Bereich?“; „Gespräch“ kennt nun Sprecher und „nur einer“.
- Eigene Effekte schneiden mit, was das Spiel zeichnet, statt es nachzubauen. Dadurch bleiben Stil und Teilchengrenzen dieselben.
- Bestehende Fenster blieben, wo sie waren; neue Wege kamen auf die Startseite und in die Suche.

## Grenzen

- Effekte aus laufendem Zustand (Bodenflächen, Geschosse, Zeichen am Körper, Ladeleuchten) sind nicht in Schichten zerlegbar. Höchstens 700 Teilchen je Auslösung. Im Film ohne große Zeichnungen und Zusatzlicht.
- Trefferbilder von Geschossen gehören zur Fähigkeit, die in den 2,5 s davor eingesetzt wurde.
- Schläge gelten je Waffenart, nicht je einzelner Waffe. Gemessene Zeiten gelten nur für diesen Rechner.
- Raumstimmung ändert Licht, Nebel und Farben, nicht Wetter, Bewuchs oder Boden.
- Aufträge und Merker gelten je Lauf, nicht darüber hinaus. Höchstens drei Antworten je Zeile. Ändert man eine Geschichte, beginnt sie in der laufenden Szene von vorn. Personen stehen wie jedes Objekt zuerst nur auf ihrer Karte; für jede gewürfelte Karte im Inspektor „Gilt für“ umstellen.

## Prüfungen

- Eigener Lauf `e2e/editor-werkstatt-g5.mjs`: zwölf Teile mit echter Maus, je mit Rückgängig, Speichern und Neuladen, wo der Teil etwas ändert, bei 1180×640 und 1440×820 bestanden. `e2e/editor-g5-einspielen.mjs`: Inhalt eingespielt, gebaut, allein und zu zweit im normalen Spiel gespielt, mit `--leeren` spurlos entfernt.
- Bestehende Läufe Animation, Spiel, Klang, Skripte, Bedienung und alle Wege der Startseite bestanden. In `editor-bedienung` steigt die Zahl der kleinen Wege von sieben auf zehn, in `editor-wege` kamen die drei neuen dazu.
- `editor-physik-ki` (2) und `editor-szene` (4) melden Abweichungen beim Ziehen mit Anfassern. Der Stand vor diesem Paket meldet genau dieselben sechs; sie gehören zum neuen Ziehen (G3).
- Das normale Spiel ist gebaut auf das Byte so groß wie vorher.

## Geänderte fremde Dateien

Alle Änderungen sind klein und nur ergänzend. Spiel: `src/data/items/bases.ts` (vorhandene Konstante `byId` exportiert), `src/contracts/sim.ts` (Ereignis `script` kennt `task`). Inhaltspaket: `src/pack/shape/{scene,cutscenes,environment}.ts`, `src/pack/view/{environment,scripts}.ts`, `src/pack/view/scene/looks.ts`, `src/pack/motion/troupe.ts`, `src/pack/sim/scripts.ts`, `src/pack/scripting/{nodes,links}.ts`. Editor: `core/fields.ts`, `ui/{fieldlist,picker}.ts`, `ui/editor.css`, `main.ts`, `shell/{panels,words,ways,layouts,viewport}.ts`, Module `scene`, `world`, `animation`, `cutscene`, `scripting` (jeweils nur die Auswahl eigener Effekte oder die Raumstimmung). `viewport.ts`: Ein Klick ins Bild gibt dem Spiel die Tasten zurück; vorher blieben sie nach einem Ausflug in ein Fenster aus.

