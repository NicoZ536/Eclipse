# Szene und Welt (Paket E1)

Zwei Module, ein Datenbestand: `src/editor/modules/scene` (Anfasser, Objekte, Erstellen) und `src/editor/modules/world` (Fenster „Welt“). Alles, was man damit ändert, steht im Projekt und wirkt sofort im laufenden Spiel.

## Bedienung

| Was | Wie |
|---|---|
| Werkzeug wählen | Q Auswählen, W Verschieben, E Drehen, R Größe, Y alles zugleich; auch in der Leiste links |
| Weitere Werkzeuge | links in Gruppen (Hilfen, Welt, Figuren, Aussehen); das Schild unten beschriftet die Leiste |
| Symbole im Bild | Umschalt+O blendet alle ein und aus, einzeln unter Ansicht › Symbole |
| Verschieben | Pfeil = eine Achse, Quadrat = Ebene, Mitte oder das gewählte Objekt selbst = frei am Boden |
| Einrasten | G an und aus, Strg während des Ziehens kehrt es um. Schrittweiten: Ansicht › Einrasten |
| Achsen | X wechselt zwischen Welt, eigenen und Blickachsen; auch in der Leiste oben links im Bild |
| Kamera, genaue Zahlen | Leiste und Würfel im Bild, Zahl tippen beim Ziehen: [werkstatt-g3.md](werkstatt-g3.md) |
| Mehrere wählen | Umschalt oder Strg + Klick, Gummiband im Leeren, Strg+A, Umschalt+S = alle gleichen |
| Kopieren beim Ziehen | mit gedrückter Strg-Taste losziehen |
| Auf den Boden setzen | Ende |
| Schieben | Pfeiltasten, ein Rasterschritt in die Richtung, die man im Bild sieht; mit Umschalt ein Zehntel |
| Gruppieren | Strg+G, auflösen Strg+Umschalt+G; umhängen durch Ziehen in der Hierarchie |
| Ausrichten, verteilen | Objekt › Anordnen, auch im Kontextmenü |
| Erstellen | Rechtsklick ins Bild › Hier erstellen, Menü Objekt › Erstellen oder aus dem Fenster „Welt“ ins Bild ziehen |
| Einfügen | Strg+V setzt an die Stelle des Zeigers, auch in einer anderen Szene |
| Durch eine Kamera sehen | Alt+C; Kamera aus dem jetzigen Blick: Strg+Umschalt+C |
| Requisiten platzieren | Umschalt+P, Gelände: Umschalt+B, Esc legt den Pinsel weg |

Esc bricht jedes Ziehen ab. Jeder Handgriff ist genau ein Schritt im Verlauf.

**Ausblenden** heißt unsichtbar, aber noch im Weg. **Deaktivieren** heißt: im Spiel gar nicht da. **Sperren** schützt vor Klick, Ziehen und Löschen. **Ebenen** blenden und sperren viele Objekte gemeinsam. Dinge der Karte lassen sich jederzeit mit „Original wiederherstellen“ zurückholen.

**Figuren** der laufenden Welt lassen sich genauso umbenennen, ausblenden, sperren, deaktivieren, kopieren, gruppieren, einer Ebene zuordnen und an ein Objekt hängen: Sie gehen dann mit ihm mit. Das gilt bis zum Neustart der Szene. Einen Gegner macht *Fest auf der Karte behalten* im Kontextmenü zum Spawnpunkt, der im Projekt bleibt.

**Weiterarbeiten.** Änderungen an einer gewürfelten Karte gehören zu ihrem Startwert. Die Hierarchie ohne Szene, *Szene starten* und *Szene › Weiterarbeiten an* nennen alle Szenen, die das Projekt verändert, und starten genau diese Karte.

### Eigene Objekte

Gruppe, Requisite, Grundkörper (Würfel, Kugel, Zylinder, Kegel, Rampe, Fläche, eigenes Modell), Licht (Punkt, Scheinwerfer, Richtung), Kamera, Auslöser, Kollisionskörper, Spawnpunkt, Klangquelle, Partikel, Pfad mit Wegpunkten.

- **Aus „Dateien“** gezogen werden Requisiten, Gegner, Klänge, Partikelbilder und eigene Modelle zu solchen Objekten; Tabelle in [klang-assets.md](klang-assets.md), *Dauerhaft platzieren*.
- **Klangquelle:** durchgehend oder, mit *Alle*, in Abständen. Auch eigene Aufnahmen aus „Dateien“ stehen zur Wahl.
- **Eigenes Modell:** Grundkörper mit eigenem Netz. *Größe* ist sein Maß in Metern; aufhalten kann er nur als Quader dieser Größe.
- **Figuren der laufenden Szene** gehören nicht zum Projekt. Wer einen Gegner der Karte verschiebt, löscht, verdoppelt oder einfügt, liest das einmal; *Fest auf der Karte behalten* (Rechtsklick oder Inspektor) macht einen Spawnpunkt daraus.

- Ein **Auslöser** reagiert auf Betreten, Verlassen oder Aufenthalt und kann eine Meldung zeigen, einen Spawnpunkt starten, ein Tor bewegen, heilen, verletzen, versetzen, einen Klang spielen, auf eine Kamera umschalten und das Bild erschüttern.
- Ein **Spawnpunkt** nennt Gegnerart, Anzahl, Level, Elite, Wellen und Pause. Unter *Werte* bekommen seine Gegner eigenes Leben, eigenen Schaden, Tempo und Rüstung; geleert gilt wieder die Art samt Level, Schwierigkeit und Gruppengröße. Änderungen wirken sofort, auch bei angehaltenem Spiel. Ein Klick auf den Gegner im Bild wählt den Spawnpunkt, denn nur dessen Werte bleiben; *Seine Figur wählen* führt zur lebenden Figur. Er beginnt sofort, bei Annäherung, durch einen Auslöser oder nach einem anderen Spawnpunkt. Mit einem Pfad gehen seine Gegner Streife, bis sie einen Helden bemerken.
- Beide lassen sich im Inspektor von Hand auslösen und zurücksetzen.

### Benutzbares und Tore

Rechtsklick › *Hier erstellen › Benutzbares* oder die Palette im Fenster „Welt“. Alles wirkt sofort im laufenden Spiel und steht nach dem Neustart genauso da.

- **Truhe** (vier Güten), **Schrein** (Segen), **Feuerstelle**, **Rohstoff** (Art, Menge), **Aufzeichnung**, **Zerbrechliches**, **Heimkehr-Portal**, **Person** (Gestalt und Text).
- **Händler und Ereignisse** stellt der Kartenbau mit Stand, Requisiten und Regeln auf. Zur Wahl steht, was in das Gebiet passt.
- **Schalter** (einmal oder hin und her) und **Schlüssel** öffnen Tore und Truhen. *Löst dazu aus* startet einen Auslöser, sobald das Ding benutzt wurde: Meldung, Gegner, Klang, Kamera, weiteres Tor.
- **Tor**: passt sich beim Setzen quer in den Durchgang ein. Es öffnet sich, sobald ein Raum geräumt oder ein Spawnpunkt besiegt ist, durch Schalter, Schlüssel, Auslöser oder Skript, oder als Geheimwand durch Untersuchen. Ein offenes Tor kann beim Kampf in einem Raum zufallen.
- Truhen, Schreine, Tore und alles andere **der Karte** steht in der Hierarchie (Auslöser, Gebäude, Bewohner) und lässt sich genauso verschieben, umstellen, entfernen und wiederherstellen.
- *Ausprobieren* im Inspektor: Tor öffnen oder schließen, Ding wieder unbenutzt hinstellen. Das ändert das Projekt nicht.
- Ausgeblendetes Benutzbares und ausgeblendete Tore sind nicht da; unsichtbar, aber benutzbar gibt es nicht.

### Räume

- **Neuer Raum**: Rechtsklick › *Hier erstellen › Raum mit Durchgang*. Liegt die Stelle in einem Raum, sucht sich der neue daneben Platz im Fels. Er öffnet das Gelände, gräbt sich einen Durchgang zum nächsten oder gewählten Raum und wird mit den Bausteinen des Gebiets eingerichtet. Reicht er über den Ost- oder Südrand hinaus, wächst die Karte mit.
- *Art* bestimmt, was darin steht: Schatz, Schrein, Lager, Händler, Ereignis, Rätsel, Elite mit Siegel, Boss … *Einrichtung* wählt einen bestimmten Baustein, *Anders einrichten* den nächsten Entwurf. *Form*, *Rand*, Größe, Drehung und *Verlauf* des Durchgangs (über einen eigenen Pfad) lassen sich vorgeben.
- **Räume der Karte**: Halbmesser und Lage ändern den Boden mit (abschaltbar), *Einrichtung* räumt den Raum aus und richtet ihn neu ein.
- **Begegnung**: wie im Spiel, keine Gegner, Wache, Hinterhalt oder Arena mit Toren; dazu Wellen, Gegnerart und Anzahl oder gemischte Trupps mit Stärke, Eliten, Truhe und Segen als Lohn. *Begegnung auf Anfang* räumt auf und lässt sie neu beginnen.
- Die Wegprüfung meldet neue Räume und Dinge, zu denen kein Weg führt, und Arenen, deren Tore nicht dicht schließen.

### Eigene leere Karten

Strg+Alt+N oder *Szene › Eigene Karten*: Name, Aussehen (Gebiet), Größe, Boden, Umgebung, ganze Fläche oder nur ein Startraum. Die Karte startet sofort und gehört zum Projekt. Im selben Menü lässt sie sich starten, einstellen, kopieren und löschen; auch *Szene auswählen* führt sie auf. Solange kein Boss- oder Siegelraum darauf steht, hat sie kein Ziel und kein Ende.

### Fenster „Welt“

- **Objekte**: alle Requisiten und Gebäude mit Vorschaubild, Suche und Kategorien. Einzeln setzen, mit dem Pinsel streuen (Radius, Dichte, Abstand, Abweichung von Größe und Drehung), Radiergummi.
- **Gelände**: 16 Bodenarten, sieben Hindernisse, Begehbar machen, Original. Runder und eckiger Pinsel, Rechteck, Füllen. „Bereich aufziehen“ legt Auslöser, Kollision oder Gegner in der gezogenen Größe an.
- **Licht**: Vorlagen, Tageszeit als Regler oder als laufender Tag, danach jeder Wert einzeln: Sonne samt Höhe und Richtung, Schatten, Umgebungslicht, Nebel, Wetter, Bildfarben, Bewuchs, Wasser, Bodenfarben.
- **Prüfen**: nennt Räume und Dinge, die durch eine Änderung vom Start aus nicht mehr zu Fuß erreichbar sind. Die Prüfung läuft nach jeder Änderung von selbst und warnt bei neuen Funden.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `src/pack/shape/scene.ts` | Form der Daten, Arten eigener Objekte (`MADE`: daraus entstehen Menü, Inspektor und Prüfung), Vererbung von Zuständen |
| `src/pack/sim/scene/work.ts` | Urfassung der Karte, Neuaufbau der geänderten, Wege und Körper verwerfen |
| `src/pack/sim/scene/place.ts` | trägt Änderungen in die Karte ein |
| `src/pack/sim/scene/bodies.ts`, `play.ts` | Kollisionskörper; Auslöser, Spawnpunkte, Streife |
| `src/pack/sim/scene/worth.ts` | eigene Werte der Gegner eines Spawnpunkts |
| `src/pack/sim/scene/things.ts`, `fights.ts` | Benutzbares bauen, mit der laufenden Welt abgleichen, Schalter, Schlüssel und Personen; eigene Begegnungen |
| `src/pack/sim/scene/rooms.ts`, `yard.ts`, `blank.ts` | Räume, Durchgänge und Tore mit den Bausteinen des Kartenbaus auf einer fertigen Karte; Werkbank dafür; leere Karte |
| `src/pack/sim/terrain.ts`, `src/pack/view/environment.ts` | Zellen; Farbwelt |
| `src/pack/view/scene.ts`, `scene/looks.ts` | Grundkörper, Scheinwerfer, Partikel, Klang, Kamerablick |
| `src/pack/view/scene/models.ts` | Netze eigener Modelle: je Datei einmal gelesen, auf 1 m gebracht |
| `src/pack/motion/sounds.ts` | leiht der Klangmaschine eigene Aufnahmen, für Filme und für die Karte |
| `src/editor/modules/scene/place.ts` | stellt auf, was aus „Dateien“ kommt |
| `modules/scene/store.ts` | einzige Stelle, die den Abschnitt `scene` ändert |
| `modules/scene/sources.ts` | Objektquellen `prop`, `light`, `gate`, `room`, `use`, `spot`, `made` und ihre Felder |
| `modules/scene/maps.ts` | eigene leere Karten |
| `modules/scene/edited.ts` | geänderte Szenen eines Projekts finden und starten |
| `modules/entities/live.ts` | Angaben zu Figuren: Ebene, Sperre, Elternobjekt |
| `modules/scene/math.ts` | Rechnungen der Anfasser, ohne Bild |
| `modules/scene/game/*` | im Spielrahmen: Anfasser, Symbole, Gummiband, Pinsel, Vorschaubilder, Nachbau |

**Urfassung.** Beim ersten Eingriff wird die erzeugte Karte gesichert. Jede Änderung baut die laufende Karte neu aus Urfassung und Projekt; Zurücknehmen ist deshalb derselbe Weg wie Ändern. Die Welt bekommt dabei ein neues Kartenobjekt, wodurch alle Zwischenspeicher je Karte von selbst verfallen. Die Wegfindung folgt 20 Schritte nach der letzten Änderung.

**Bild.** Sofort verschwindet das alte Stück aus seinem Stapel und das neue steht als einzelnes Netz da. Danach baut `Redraw` mit demselben Code wie beim Betreten die Umgebung neu, höchstens 7 ms je Bild, und tauscht sie am Ende aus. Der goldene Balken am oberen Bildrand zeigt, dass er läuft. Das Spiel hält dafür nicht an.

**Hierarchie.** Zugeklappte Zweige zählen nur; Zeilen entstehen beim Aufklappen. Gleiche Dinge stehen ab 20 Einträgen in Unterordnern.

## Projektabschnitte

```
scene        { scenes: { "<szene>": { changed: { "<ref>": Werte }, made: { "<id>": Objekt }, about: { "<ref>": Name, Gruppe, Ebene … } } }, layers }
terrain      { scenes: { "<szene>": { "x,z": Bodenart + 16 × Füllung } } }
environment  { scenes: { "<gebiet>[/<auftrag>][#<startwert>]": { Feld: Wert } } }
```

Eine eigene leere Karte ist eine Szene mit einem Startwert ab 900000001 und dem Eintrag `blank`; er ersetzt die gewürfelte Karte als Urfassung. Eine Szene heißt `woods`, `woods/<auftrag>` oder mit Startwert `woods#7`. Dinge der Karte erkennt man an Art und ursprünglicher Lage: `prop:tree_pine@12.50,40.25`. Beides gilt zusammen, das Genauere gewinnt je Feld.

`view/scene.ts` hat die eigene Kennung `scene.view` und keine Daten: Es zeigt, was `sim/scene.ts` in die Karte gelegt hat. Ein Lader des Inhaltspakets muss beide Dateien anmelden, dazu `pack.map` vor dem Bau der Welt aufrufen und `pack.enter` danach.

## Grenzen

- **Karten sind jedes Mal anders.** Außer in der Zuflucht legt jeder Startwert Räume und Requisiten neu. Änderungen an Dingen der Karte und am Gelände gelten deshalb nur für den Startwert, auf dem sie entstanden; auf anderen finden sie ihr Ziel nicht und bleiben ohne Wirkung. Was auf jeder Karte stehen soll, sind eigene Objekte mit „jede Karte dieser Szene“: Sie hängen an Start, Boss oder einem Raum.
- Requisiten kennt das Spiel nur mit Lage am Boden, Drehung um die Hochachse und einer Größe. Mehr bietet der Editor dort nicht an.
- Kollision ist flach. Grundkörper halten auf, wo sie zwischen Knie und Kopf im Weg sind; geneigte zählen mit ihrem Umkreis. Man kann auf nichts hinaufsteigen.
- Scheinwerfer und Richtungslicht werfen keine Schatten; Schatten kommen nur von der Sonne. Das erste solche Licht einer Szene lässt die Grafikkarte einmal kurz neu übersetzen.
- Karten wachsen nur nach Osten und Süden (bis 320 m), sonst verschöben sich alle Koordinaten. Im Westen und Norden braucht ein neuer Raum Platz innerhalb der Karte.
- Meer (Nebelmeer) und Himmelskette stehen für eigene leere Karten nicht zur Wahl: Ihre Regeln brauchen Boote, Gezeiten oder Kettenglieder. Neue Räume gehen auch dort; im freien Nebelmeer ohne Bausteine.
- Eine geänderte Raumart ohne neue Einrichtung ändert nur Kämpfe und Kartenzeichen, nicht, was im Raum steht.
- Ziele von Aufträgen, Rätselplatten und Türen der Karte lassen sich verschieben und entfernen, aber nicht kopieren: Ihr Ablauf hängt am Auftrag.
- Klangquellen hört man am Ort der Spielfigur, nicht an der freien Kamera. Der Browser gibt den Klang erst nach einem Klick frei.
- Entdeckte Flächen der Übersichtskarte beginnen nach einer Änderung an der Karte neu.
- Geprüft wurde ohne echte Grafikkarte (SwiftShader), auf der Stufe „niedrig“ und stichprobenhaft „mittel“.

## Geprüft

- `tests/pack.scene.test.ts`, `tests/editor.scene.test.ts`: Karte auf jedem Gerät gleich, live gleich wie beim Neustart, Zurücknehmen ergibt die Urfassung, Kollision, Wege, Wellen, Auslöser, Anfasser, Namen aller Requisiten, Prüfung fremder Daten.
- `node e2e/editor-szene.mjs [Ordner] [Teil …]` bedient mit echter Maus und Tastatur und liest die Wirkung aus dem laufenden Spiel: `greifen auswahl objekte benutzbar raeume karte palette gelaende luft regeln neustart`.
- 3000 gewählte Objekte: verschieben, gruppieren, verdoppeln, löschen je unter 160 ms im Prüfrechner.
