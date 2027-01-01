# G5 Umfang: Vergleich mit großen Engines, Effekte, Lücken

Der Editor wurde dafür selbst bedient (Startseite, Menüs, Suche mit Alltagswörtern) und mit Unity, Unreal und Godot verglichen. Aufgenommen ist nur, was diesem Spiel nützt. ✓ = war da, ◐ = war da, aber kaum zu finden, ✗ = fehlte. Rechts steht, was dieses Paket daraus gemacht hat.

| Funktion | vorher | jetzt |
| --- | --- | --- |
| Szene, Hierarchie, Inspektor, Physik, KI, Klang, Material, Messwerte | ✓ | unverändert |
| Effekt-Editor (Partikel) | ✗ | Anordnung „Effekte“: alle Effekte des Spiels und eigene in Schichten |
| Vorlagen mit Verbindung (Prefabs) | ✗ | Fenster „Vorlagen“ |
| Mehrere Objekte zugleich ändern | ◐ | Inspektor zeigt gemeinsame Felder, Ungleiches heißt „verschieden“ |
| Musik je Gebiet und Lage, Übergänge | ◐ (nur Probe von Hand) | Klang › Musik, „Musik festlegen“ |
| Lichtstimmung je Raum | ✗ | Welt › Stimmung, „Nur dieser Raum“ |
| Messen im Bild | ✗ | Umschalt+L: Strecke, Kreis, Fläche, Laufzeit |
| Zwei Stände vergleichen | ◐ (nur Text) | zusätzlich als Bild nebeneinander mit Schieber |
| Hilfe am Bedienelement | ✗ | „Was ist das?“, Umschalt+F1 |
| Ebenen, Sperren, gemerkte Prüfszenen, Gegner aus Bausteinen | ◐ | unverändert, jetzt über Suche in Alltagswörtern zu finden |
| Animation, Film, Kamera, Anfasser, Objektwerkstatt | – | gehören G1–G4 und F1–F3, hier nur notiert |

## Bedienung

- **Effekte**: links Vorlage oder Spieleffekt anklicken, er läuft auf leerer Bühne mit Figur in Schleife. Unten Schichten mit Zeitachse, rechts alle Regler. „Einsetzen“ bringt ihn an eine Fähigkeit oder in die Szene; Animation, Film und Skript bieten ihn in ihren Listen an. „Zeit messen“ misst wirklich, statt zu schätzen.
- **Vorlagen**: Auswahl › „Vorlage aus der Auswahl“. Jede Änderung an einer Stelle gilt für alle; einzelne Abweichungen bleiben und lassen sich zurücknehmen.
- **Musik**: Klang › Musik › „Musik festlegen“: je Gebiet, Zuflucht und Titelbild ein Stück oder Stille für Ruhe, Kampf, Boss und danach, dazu Pegel und Übergang. Die Zustände darüber spielen es sofort zur Probe.
- **Raumstimmung**: Raum wählen, „Nur dieser Raum“ oder alle dieser Art; beim Betreten blendet sie ein.

Alles liegt im Projekt (Abschnitt `effects`, dazu `scene.templates`, `environment.rooms` und `sounds.music`), ist rückgängig zu machen und lässt sich einspielen. Alte Projekte öffnen unverändert.

## Entscheidungen

- Fähigkeiten, Waffen, Gespräche und Aufträge waren hier schon gebaut (Stand `3c9cc813`). Seit H3 und H4 sie umfassender bauen, sind sie wieder heraus, damit es je Sache nur eine Fassung gibt.
- Eigene Effekte schneiden mit, was das Spiel zeichnet, statt es nachzubauen. Dadurch bleiben Stil und Teilchengrenzen dieselben.
- Bestehende Fenster blieben, wo sie waren; neue Wege kamen auf die Startseite und in die Suche.

## Grenzen

- Bodenflächen und Geschosse gibt es seit E4 als eigene Schichten (Vorlage „Feuerkugel“). Sie sind reines Bild: Die Regeln sehen sie nicht, im Film fehlen sie. Zugleich höchstens 16 Flächen und 16 Geschosse aus eigenen Effekten.
- Was das Spiel selbst aus laufendem Zustand zeichnet (Flächen und Geschosse einer Fähigkeit, Zeichen am Körper, Ladeleuchten), lässt sich nicht in Schichten zerlegen. Höchstens 700 Teilchen je Auslösung. Im Film ohne große Zeichnungen und Zusatzlicht.
- Festgelegte Musik ändert nicht die Tonart der Akzente; die bleibt die des Gebiets. Eingeführte Stücke haben keine Kampfschichten.
- Trefferbilder von Geschossen gehören zur Fähigkeit, die in den 2,5 s davor eingesetzt wurde.
- Gemessene Zeiten gelten nur für diesen Rechner.
- Raumstimmung ändert Licht, Nebel und Farben, nicht Wetter, Bewuchs oder Boden.

## Lücken, die zu H1–H5 gehören

| Paket | Fehlt beim Vergleich mit großen Engines |
| --- | --- |
| H1 | „Objekt benutzt“ mit einem Objekt, das es auf der Karte nicht gibt, reagiert auf jedes Objekt; leer und unbekannt müssen sich unterscheiden |
| H2 | Zwei Personen am selben Projekt, Zusammenführen ihrer Änderungen |
| H3 | Trefferbild eines Geschosses eindeutig seiner Fähigkeit zuordnen, damit eigene Effekte dort genau sitzen |
| H4 | Personen und Gespräche für jede gewürfelte Karte; neue Dinge stehen zuerst nur auf ihrer einen |
| H5 | Musik und Lichtstimmung auch für Menüs, Tasten je Projekt |

## Prüfungen

- Eigener Lauf `e2e/editor-werkstatt-g5.mjs`: neun Teile mit echter Maus, je mit Rückgängig, Speichern und Neuladen, wo der Teil etwas ändert, bei 1180×640 und 1440×820 bestanden. `e2e/editor-g5-einspielen.mjs`: Inhalt eingespielt, gebaut, allein und zu zweit im normalen Spiel gespielt, mit `--leeren` spurlos entfernt.
- Bestehende Läufe Animation, Physik und KI, Szene, Klang, Skripte, Bedienung und Startseitenwege bestehen auf dem gemeinsamen Stand. In `editor-bedienung` stehen jetzt neun kleine Wege statt sieben (Gegenstand aus G4, Effekt aus G5). Die Suche stellt ein Fenster nach vorn, wenn eines seiner Alltagswörter ganz getippt wird.
- Das normale Spiel ist gebaut auf das Byte so groß wie vorher.

## Geänderte fremde Dateien

Alle Änderungen sind klein und nur ergänzend; am Spiel selbst keine. Inhaltspaket: `src/pack/shape/{scene,cutscenes,environment,sounds}.ts`, `src/pack/view/{environment,sounds}.ts`, `src/pack/view/scene/looks.ts`, `src/pack/view/sound/engine.ts`, `src/pack/motion/troupe.ts`. Editor: `core/fields.ts`, `ui/{fieldlist,picker}.ts`, `ui/editor.css`, `main.ts`, `shell/{panels,palette,words,ways,layouts,viewport}.ts`, Module `scene`, `world`, `audio`, `animation`, `cutscene`, `scripting` (Auswahl eigener Effekte, Raumstimmung, Musik). `viewport.ts`: Ein Klick ins Bild gibt dem Spiel die Tasten zurück; vorher blieben sie nach einem Ausflug in ein Fenster aus.
