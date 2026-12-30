# Film „Einfach“, Paket F2: Kamera und Figuren

Zwei Karten nach `simple/contract.ts`: `cameraCard` (`simple/camera.ts`) und `castCard` (`simple/cast.ts`). Beide laufen in jedem Rahmen, der `CardTools` liefert, und schalten beim Öffnen das Anfassen im Bild ein, beim Schließen wieder aus.

## Bedienung

**Kamera.** Vier Fragen: Wen zeigt sie? Wie nah? Von wo? Was macht sie (mit Stärke)? Jeder Klick ist sofort im Bild und ein Schritt im Verlauf; eine Bewegung wird einmal vorgespielt. Oder: an einer freien Stelle im Bild ziehen, Mausrad für näher und weiter, dann „Kamera von hier“. „Nur der Anfang“ und „Nur das Ende“ setzen die beiden Enden der Fahrt einzeln.

**Figuren.** Anklicken wählt (goldener Ring, Name), Ziehen stellt um, der goldene Knopf am Ring dreht. In der Karte: „Geht hierhin“ und Klick ins Bild, „Schaut zu …“ (Figur, Kamera, Stelle), „Macht …“ mit Vorschau an der Figur selbst beim Darüberfahren, Größe, ausblenden, entfernen. Der Ablauf darunter nennt der Reihe nach, was sie tut; jede Zeile lässt sich streichen. Gegenstände und Lampen ebenso, mit weniger Reglern.

## Wie es rechnet

| Datei | Aufgabe |
| --- | --- |
| `simple/plan.ts` | aus `ShotPlan` und Messung wird eine Fahrt, quer und hochkant; Nachziehen; „Kamera von hier“ |
| `simple/deeds.ts` | hinstellen, drehen, gehen, schauen, machen, ausblenden als Schlüssel am Film; Wegsuche |
| `simple/stagehand.ts` | verbindet beides mit dem Editor: messen, rechnen, ein Schritt im Verlauf |
| `game/survey.ts`, `game/solid.ts` | echte Maße jeder Figur in ihrer Haltung, fester Raum als Dreiecke |
| `game/grab.ts` | Ring, Name, Drehknopf, Zielmarke |
| `src/pack/motion/lead.ts` | führt Darsteller des Schauplatzes auf eigenen Füßen |

- **Messen:** Die Einstellung läuft einmal ohne Bild durch. Festgehalten wird alle 0,17 s, wo jeder steht, wie groß er in seiner Haltung ist und wo sein Kopf sitzt (Helm, Krone und Ohren zählen dazu; Waffen, Umhang und wehendes Haar nicht). Die Messung entsteht, sobald Ruhe ist.
- **Bildausschnitt:** Der gewünschte Teil samt Kopf passt immer zwischen die Balken, vom Tablet bis zum schmalen Telefon.
- **Geweih:** Bei Hirschen gilt der Schädel als Kopf. „Halb“ zeigt das Geweih noch ganz, „Nah“ und „Gesicht“ dürfen seine Spitzen anschneiden; sonst käme man dem Tier nie nahe.
- **Freier Platz:** Ist die Sicht verstellt oder der Platz besetzt, probiert die Rechnung seitliche, höhere und nähere Stellen, die nächstliegende zuerst. Die Karte sagt es, wenn die Kamera danebensteht oder nirgends freie Sicht hat.
- **Unterwegs:** „Folgt der Figur“ hält Abstand, „Steht still“ ist ein Stativ, das nachsieht; alle anderen Bewegungen gehen mit.

## Neue Daten im Film (alles zusätzlich, alte Projekte bleiben gleich)

- `CutDoc.plan`: Wahl der Karte und Kennzeichen der daraus gerechneten Fahrt. Passt das Kennzeichen nicht mehr zur Fahrt, wurde sie von Hand geändert: Die Karte zeigt „eigene Kamerafahrt“ und ersetzt sie nur auf Klick. Das Spiel liest `plan` nicht.
- `RoleDoc.walk`: Ein Darsteller des Schauplatzes geht seinen Weg mit eigenen Schritten. Ohne dieses Zeichen wird er wie bisher nur verschoben.

## Entscheidungen

- „Alle“ meint Figuren; ein Gegenstand lässt sich einzeln zeigen.
- Beim Ziehen einer Figur steht die Kamera; sie zieht erst beim Loslassen nach. Sonst liefe das Bild unter der Maus davon.
- Umstellen gilt ab diesem Bild. Frühere bleiben, spätere übernehmen die neue Lage, bis dort etwas anderes steht.
- „Geht“, „Schaut“ und „Macht“ beginnen am Abspielkopf. Bleibt dort keine Sekunde mehr, geht die Figur am Anfang des Bildes los.
- Anhaltendes (reden, Deckung, liegen, zusammenbrechen) hält bis zum Ende des Bildes oder bis etwas Neues kommt.
- Solange der Film steht, heben sich in „Einfach“ die Blenden: Viele Filme beginnen im Schwarzen, und dort sähe man nicht, was man hinstellt. Beim Abspielen und in „Genau“ sind sie da.
- Den Schauplatz selbst (Bäume, Zäune) kann man in „Einfach“ nicht versehentlich verschieben; das bleibt „Genau“.
- Kuschel und Gizmo: keine Kampf- und Schmerzbewegungen, kein Ausblenden, Größe nur in ihren Grenzen; `forbidden` und `forbiddenRole` prüfen weiter jeden Schritt.

## Behobene ältere Fehler

- Die Größe einer hinzugefügten Figur wirkte im Film nicht: Die Figur setzte ihren Maßstab bei jedem Bild zurück. Bosse stehen jetzt so groß da wie im Spiel.
- Figuren, die von der Kamera weg schauen, lasen ihre Richtung falsch und gingen seitwärts.

## Änderungen außerhalb der eigenen Dateien

`src/pack/shape/cutscenes.ts` (`plan`, `walk` samt Prüfung), `src/pack/motion/troupe.ts` und `reels.ts` (Führen, Vorschau, die beiden Fehler oben), `src/pack/motion/subject.ts` (`lengthOf`), `cutscene/index.ts` (`window.__film`, nur beim Entwickeln). `panel.ts` ist unverändert.

## Zusammenspiel im gemeinsamen Rahmen

- **Eine Bühne, eine Arbeit:** Vermessen (F2) und Vorschaubilder (F1) spielen dieselbe Bühne durch, nie zugleich. Vermessen geht vor. Beide arbeiten hinter dem Standbild von F1; was die Karten solange fragen, gilt so, wie es davor war.
- **Bedienung bricht beides ab** (`drop`), auch Umsehen und Ziehen. Wer auf eine Messung wartet, bekommt sie danach, die Vorschaubilder machen ebenfalls weiter. Erst wenn der Film schließt, gehen Wartende leer aus (`giveUp`).
- **Vorlagen (F3)** schreiben ihren `ShotPlan` jetzt als `plan` an die Einstellung: Die Karte „Kamera“ zeigt die Wahl, und die Kamera zieht nach. Ab der ersten Änderung rechnet `plan.ts` statt `shoot.ts`; der Blick kann sich dabei etwas verschieben.
- **Genaues Ziehen:** Figuren folgen der Maus am Boden entlang, begrenzt mit `view.hold`; mit gehaltener Alt-Taste zehnmal feiner, auf wenige Zentimeter. „Kamera von hier“ braucht keine Taste.

## Geprüft

- `tests/editor.film-einfach-f2.test.ts` (26): Kopf ganz im Bild für Kind, Held, Boss, Hirsch und Kater bei jeder Nähe, Seite und Bewegung, quer und hochkant auf fünf Bildformaten; Wände, Ecken, Hang, Decke, Zimmer, Nebenmann; Laufende; Stufen der Nähe; alle Handlungen; Plan speichern, laden, nachziehen.
- `tests/pack.film-einfach-f2.test.ts` (4): Führen eines Darstellers im echten Filmsystem und Freigeben danach, Größe, Blickrichtung, Maße echter Figuren, Vorschau.
- `node e2e/editor-film-f2.mjs [karte|figur|dazu|teil|sicht|merken|schmal|zugleich]` mit echter Maus im echten Rahmen, samt Rückgängig, Speichern und Neuladen.
- `node e2e/editor-film-f2.mjs bogen:<Figur>[:hoch]` zeichnet jede Nähe × jede Seite auf einen Bogen (`BILDER=<Ordner>`). Angesehen: `guardian`, `npc_kid`, `ash_tyrant`, `hollow_stag`, `war_hound` quer; `npc_kid`, `ash_tyrant`, `hollow_stag` hochkant.
- Unverändert grün: alle Tests `editor.*` und `pack.*`, dazu `node e2e/editor-animation.mjs film`, `dreh`, `teile`, `runde` und `einsatz`, jeder Teil für sich. `film` und `teile` in einem gemeinsamen Aufruf stören einander schon im Ausgangsstand.

## Grenzen

- Die Kulissen des Spiels sind nur zu der Seite ausgebaut, die ihr Film zeigt. Von der Gegenseite sieht man ihre Rückseiten.
- In sehr engen Räumen gibt es Seiten ohne freie Sicht; die Karte sagt das.
- Sitzende oder tragende Darsteller des Schauplatzes stehen auf, sobald sie gehen oder etwas machen; was sie in der Hand halten, bleibt darin.
- Gemessen wird auf dem Rechner in Echtzeit je Einstellung einmal; bei langen Einstellungen mit vielen Figuren vergeht dabei ein Augenblick.
