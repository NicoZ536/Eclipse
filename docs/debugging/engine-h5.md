# Eigene Spiele und Spielrahmen (Paket H5)

Der Editor baut jetzt auch ganz andere Spiele: Name, Figur, Dinge, Spielfelder, Regeln, Menüs, Steuerung, Kamera, Texte, Ausgabe als fertiges Paket. Dieselben Fenster ergänzen Eclipse. Alles entsteht mit der Maus; Code kommt nirgends vor.

## Bedienung

**Neues Spiel:** Startseite oder „Projekt → Neues Spiel …“. Sechs Vorlagen, alle vollständig spielbar: Ganz leer, Action von oben (auch zu zweit), Sammelspiel, Hindernislauf von der Seite, Rätselraum, Turmverteidigung. Danach zeigt der Editor nur Fenster, die zu einem eigenen Spiel passen; „Projekt → Zurück zu Eclipse“ führt zurück; Ungespeichertes lässt sich dabei gleich sichern.

| Fenster | Was es tut |
|---|---|
| **Spielfeld** | Dinge ins Bild ziehen, verschieben, drehen (R), verdoppeln (Strg+D), verbinden (Hebel → Tor), Wege legen, Spielfelder ordnen. „Ausprobieren“ (F5) startet sofort, „Von Anfang an“ mit Titelbild. Änderungen gelten im laufenden Spiel. |
| **Ding** | Aussehen (19 Formen oder eigenes Modell), Körper, Leben, Bewegung, Schießen und Verhalten als Karten („Lässt sich einsammeln“, „Druckplatte“, „Bauplatz“ …) |
| **Regeln** | Karten für Leben, Zeit, Ziel, Punkte, Wellen, Bestwert, Ohne Kampf …, eigene Werte (auf Wunsch gemerkt), Figur, Spielerzahl, Name, Symbol und Farben |
| **Menüs bauen** | Bausteine in die Vorschau ziehen; Computer, Telefon quer und Tablet stehen nebeneinander. Werte mit `{punkte}`, Bedingungen, eigenes Aussehen für das Telefon, Übergänge, Klänge. Titel, Ladebild, Pause, Einstellungen, Gewonnen und Verloren sind solche Fenster. |
| **Bewegungen** | Eigene Bewegungen für Figur und Dinge: im Bild am Arm, Bein, Kopf oder Körper ziehen, Haltungen auf der Zeitleiste ordnen, sechs Anfänge. „Wann … das tut“ legt sie auf Stehen, Laufen, Luft, Schlag, Schuss oder Treffer; der Baustein „Bewegung abspielen“ zeigt sie auf Zuruf. |
| **Steuerung** | Tasten, Maus, Gamepad, Fingertasten; eigene Aktionen; fünf Kameraarten mit allen Werten |
| **Texte und Sprachen** | Jede Zeile suchen und ändern, ein Wort in vielen Zeilen auf einmal ersetzen (mit Vorschau), Sprachen anlegen, „Fehlt noch“ zeigen, Tabelle ausgeben und einlesen |
| **Ausgeben** | Prüft das Spiel und packt ein ZIP, das auf jeder einfachen Webseite und per Doppelklick läuft |

Jede Karte zeigt unter „Was passiert genau?“ ihren Ablauf. **„Als Blaupause anpassen“** macht daraus eine eigene Blaupause, „Karte wiederherstellen“ geht zurück. Es laufen nur Blaupausen, auch hinter den Karten.

**In Eclipse** ergänzen dieselben Fenster das vorhandene Spiel: Regelkarten gelten auf Reisen (nicht in der Zuflucht), eigene Fenster liegen über dem Spiel, neue Tasten gelten für alle, die ihre nicht selbst geändert haben, die Sprache steht oben in den Einstellungen. Vorhandene Menüs öffnet „Vorhandene Menüs …“ im Fenster „Oberfläche“.

## Was ohne Code geht und was nicht

**Geht:** Spiele mit einer Figur (oder bis zu vier an einem Gerät) in 3D von oben, schräg, seitlich, von hinten oder mit fester Kamera; Sammeln, Kämpfen, Schießen, Springen, Schieben, Schalter, Türen, Schlüssel, Wellen, Türme, Händler, Gespräche, Portale, Rückkehrpunkte; mehrere Spielfelder; eigene Modelle, Bilder und Klänge; Bestwerte; mehrere Sprachen.

**Geht nicht oder nur grob:**
- Zusammenspiel über das Netz in eigenen Spielen. Es gibt nur Mitspieler am selben Gerät.
- Körper sind gerade Kästen: keine Schrägen, kein Gelände, keine Fahrzeuge, keine Ketten, kein Wasser. Gedrehte Dinge stoßen mit dem Kasten, der sie umschließt.
- Verfolger gehen um Hindernisse herum (`src/pack/game/ways.ts`, bis 24 m um das Ziel). Sie springen nicht und meiden keine Abgründe.
- Animationen aus einer GLB-Datei laufen von selbst (Namen wie Idle, Walk, Jump) und lassen sich im Fenster „Bewegungen“ zuordnen. Ihre Knochen einzeln zu stellen geht nicht; das können nur die eingebaute Figur und der Körper eines Dings.
- Filme, Partikel, Wetter und die Fenster für Material und Film gehören zu Eclipse.
- Musik: drei eingebaute Stücke oder eine eigene Datei, für das ganze Spiel und auf Wunsch je Spielfeld (`Level.music`); beim Wechsel blendet sie weich über.
- Zu mehreren (`GameData.each`): Punkte und Leben je Person, Felder `{name1}`, `{punkte1}`, `{leben1}`, `{hp1}`, `{siege1}`, dazu `{sieger}` und `{spieler}`. Wer gewinnt, legt die Karte „Wer zuerst am Ziel ist, gewinnt“ oder der Baustein „Sieger bestimmen“ fest.
- `Block.phoneText`: Wortlaut für Telefon und Finger.
- Der Verlauf fragt `valueNames` (`src/editor/core/naming.ts`) nach deutschen Namen; ohne Namen zeigt er keinen Wert.
- Kein Spielstand mitten im Spielfeld. Gemerkt werden Werte.
- Eclipse: Übersetzt wird, was in der Oberfläche steht. Texte, die das Bild selbst zeichnet, sowie Sprachaufnahmen bleiben deutsch. Zusammengesetzte Sätze stehen in ihren Teilen im Verzeichnis.
- Eclipse: „Neu beginnen“ setzt Werte zurück und stellt alle an den Startplatz; die Karte bleibt. Mit eigener Kamera entfallen Nahaufnahmen in Gesprächen und der Blick auf Bosse.
- Ein eigenes Spiel lässt sich nicht in Eclipse einspielen; die Prüfung lehnt es ab.

## Wo der Kern fest an Eclipse hing

- **Blaupausen** holten über Bausteine und Verweise rund 230 Dateien des Spiels herein. Jetzt fragt der Ablauf nur an einer Stelle nach (`src/pack/scripting/realm.ts`); Eclipse und eigene Spiele melden sich dort an.
- **`World`, `Renderer`, `App`** setzen Klassen, Kapitel, Zuflucht, Beute und Konten voraus (350 bis 520 Dateien). Sie zu zerlegen hätte das bestehende Spiel gefährdet. Eigene Spiele laufen darum auf einem kleinen Kern (`src/pack/game`, 26 Dateien): fester Schritt von 60 Hz, eigene Physik, eigener Zufall, gleiche Eingaben ergeben gleiche Spiele.
- **Eingaben:** `World.command` kannte keine freien Aktionen. Neu ist der Befehl `act`. Er wirkt nur mit laufenden Blaupausen, wird auf dem Spielserver geprüft und ist auf 40 je Sekunde und Spieler begrenzt.
- **Editor:** Fenster, Menüs und Anleitungen setzten eine laufende Szene voraus. `Dock.only` blendet aus, was nicht passt; das Blaupausen-Fenster bekommt seine Bausteine über `modules/scripting/realm.ts`.

## Entscheidungen

1. Eigener Kern statt Umbau von `World`: Eclipse bleibt ohne neuen Inhalt Bit für Bit gleich.
2. Karten sind Vorlagen für Blaupausen, keine zweite Technik.
3. Die Vorschau im Editor ist das Programm, das auch im ZIP steckt.
4. Neue Tasten in Eclipse stehen nicht im Spielstand. Wer seine Taste selbst belegt hat, behält sie.
5. Werte mit „merken“ liegen in Eclipse im Spielstand jedes Mitspielers. Es gilt der höchste.
6. Geschützte Namen stehen im Paketprogramm nur als Prüfsummen. Texte mit ihnen fehlen im Verzeichnis, lassen sich nicht einlesen und verhindern die Ausgabe.

## Sicherheit

Kein `eval`, kein Zugriff aufs Netz, keine neue Serverroute. Jeder Abschnitt und jedes Paket wird ganz geprüft, bevor es läuft; Bilder kommen nur eingebettet durch. Tabellen: Zeilen, die wie eine Formel beginnen, bekommen ein Hochkomma. Die Befehle `game.new`, `game.newScript`, `game.play`, `game.playAll` und `game.export` sind für fremde Dateien gesperrt.

## Prüfungen

- `tests/game.templates.test.ts`: jede Vorlage ohne Bild bis zum Ende gespielt, gleiche Eingaben ergeben gleiche Welten. `game.ausgabe`: Inhalt und ZIP. `game.eclipse`: Regeln, Tasten und Umzug auf den Spielserver. `game.dateien`: böswillige Dateien, Tabellen, Verzeichnis.
- `e2e/editor-engine-h5.mjs` mit echter Maus und echten Tasten: Fenster bauen, Taste, Kamera, Regel, Blaupause; alle fünf spielbaren Vorlagen bis zum Sieg, die leere läuft; Texte und Tabelle; ändern, ausgeben und das ZIP in einem frischen Browser auf einer einfachen Webseite gewinnen, dazu auf dem Telefon mit Fingern; Eclipse; 1180 × 640.
- Vorhandene Tests der Bereiche Editor, Pakete, Oberfläche, Programm, Server und Ladezeit, Typprüfung und Bau.

Gefunden und behoben: eine Tabelle mit vielen Lücken hielt den Übersetzer an; nach verborgener Zeit lief die Uhr des Spiels rückwärts; die Tastenabfrage hörte zu spät hin.

**Nicht geprüft:** echtes Gamepad, echtes Telefon, eigene Fenster und Tasten zu mehreren über das Netz (nur Regeln und Umzug im Test), Firefox und Safari.
