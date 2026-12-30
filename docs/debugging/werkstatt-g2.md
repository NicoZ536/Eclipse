# Figuren im Film einzeln animieren (G2)

## Bedienung
- **Öffnen:** Film öffnen, Figur im Bild anklicken, „Bewegen“. „Gesicht“ und „In die Hand“ stehen daneben. Es geht mit eigenen Figuren und mit den Darstellern der eingebauten Filme. Die Taste B, „<Name> bewegen“ in „Einfach“ und „Figur animieren“ in „Genau“ führen an dieselbe Stelle. „Fertig“ oder „Zurück zum Film“ schließt.
- **Haltung:** Kopf, Rumpf, Arm, Bein oder Waffe im Bild ziehen. Ellbogen und Knie beugen sich mit. Jede Änderung wird ein Schlüssel am Abspielkopf. Genaue Winkel stehen unter „Körper“.
- **Lage:** „Zusatz“ liegt über der laufenden Bewegung (der Kopf dreht sich, die Beine gehen weiter). „Eigene Haltung“ ersetzt sie. „Film“ gibt es bei eingebauten Darstellern und ändert die Schlüssel des Films. Ein- und Ausblenden gilt je Abschnitt oder je Körperteil, „Hier enden lassen“ beendet den Abschnitt.
- **Gesicht:** Überfahren zeigt eine Stimmung an der Figur, ein Klick hält sie fest. Brauen, Lider, Mund und Blickziel (Punkt, Figur, Kamera) lassen sich einzeln stellen.
- **Hände:** „Neuer Gegenstand …“ gibt etwas in die Hand, „Weiterreichen …“ gibt es der nächsten Figur, „Ablegen“ lässt es liegen.
- **Bewegungen:** Aus der Liste auf die Zeitleiste ziehen, dann kürzen, schneller machen, überblenden, wiederholen oder als einzelne Haltungen einfügen. „Als eigene Bewegung speichern …“ legt sie im Fenster „Animation“ ab.
- **Zeitleiste der Figur:** Haltungen, aufgeklappt je Körperteil, dazu Mimik, Gegenstände, Weg und Bewegungen. Verschieben, Strecken, Kopieren auf andere Figuren, Spiegeln, Löschen.
- **Schlüssel der eingebauten Filme:** In „Genau“ stehen Gang, Drehung, Haltungen sowie Licht und Stimmung jeder Einstellung als wenige Schlüssel in der Zeitleiste und lassen sich sofort verschieben. Kamerapunkte bleiben auf der Spur „Kamera“.
- **Freistellen:** „Rest blass“, „Nur die Figur“, „Um die Figur schauen“. „Filmkamera“ führt mit einem Klick zurück.
- **Tasten in der Ansicht der Figur:** K hält die Haltung fest, R dreht, V verschiebt, C wechselt die Kamera, F rückt die Figur ins Bild, Strg+C und Strg+V kopieren.

## Entscheidungen
- **Unverändert heißt gleich.** Übernommene Verläufe speichern den abgelesenen Stand mit. Es wirkt nur der Unterschied dazu, Atem und kleine Regungen bleiben. Wer nichts ändert, speichert nichts.
- **Ablesen im Hintergrund:** Eine zweite, nie gezeichnete Bühne spielt den Film im Leerlauf durch und legt wenige gemeinsame Haltungen fest (`keyfit` aus G1). Der Film im Bild steht dabei still.
- **Gehende:** Beine und Arme schwingen im Takt des Wegs. Sie erscheinen nicht als Haltungen, lassen sich aber im Bild ziehen.
- **Kuschel und Gizmo** bleiben geschützt, wie bisher über `forbidden` und `forbiddenRole`.
- **Gefallener Wächter:** Der Boss in „Aufbruch zum Gefallenen Wächter“ hieß im Editor „Wache“ und trägt jetzt seinen Namen.

## Dateien
- **Neu:** `cutscene/pose/**`, `pack/shape/poses.ts` (Daten und Prüfung), `pack/motion/limbs.ts` (Haltung, Mimik), `pack/motion/air.ts` (Licht).
- **Abspielen, geteilt mit dem Spiel:** `pack/shape/cutscenes.ts` (Rollen, Bewegungen und Licht erweitert), `pack/motion/troupe.ts`, `reels.ts`, `clips.ts`, `subject.ts`, `lead.ts`, `speech.ts`. Alle Felder sind freiwillig, alte Pakete gelten weiter.
- **F1 und F2, Einhängepunkte:** `panel.ts` (Zeilen, Eigenschaften, Knöpfe), `editor.ts` (`desk`, `live`), `model.ts` (Weiterleitung eigener Zeilen), `index.ts` (Befehle), `game.ts` (Anfassen, Ablesen).
- **Dabei in F2s `game.ts` behoben:** Animationen wirkten bei eingebauten Darstellern nicht. Übernommene Darsteller liefen nach großer Drehung rückwärts. Das Anklicken nimmt jetzt das nächste Gelenk. „Winterhof“ brach beim Auflisten der Teile ab.
- **Eingemischt:** F1, F2, F3 und G1. In `clips.ts` war dabei ein Konflikt zu lösen.

## Grenzen
- Die eigene Mimik eingebauter Darsteller wird nicht als Schlüssel abgelesen. Sie lässt sich nur überschreiben; „Ab hier wieder das eigene Gesicht“ gibt sie zurück.
- Eine Bewegung aus der Liste ersetzt bei eingebauten Darstellern das Spiel des Films für ihre Dauer.
- Teilen geht auch bei schon geänderten Schlüsseln, sie bleiben bei ihrer Zeit. Nicht geprüft ist, danach nur eine der beiden Hälften umzustellen.
- Beim erneuten Durchspielen setzt der Editor die Beine Gehender anders, auch ohne jede Änderung. Gemessen am Hirsch, war vorher schon so.
- Die Umstellung auf G3s neue Anfasser ist nur mit der Typprüfung geprüft, nicht im Browser. G3 ist nicht eingemischt: In `viewport.ts` und `ways.ts` streiten sich F1/F2 und G3.
