# Karten im Wald: Anfangsmission, Aufträge, Türen

Auftrag: `docs/befunde/karten-auftrag.md`, Teil K1. Zweig `claude/karten-wald`. Bilder: links vorher, rechts nachher, echte Spielansicht auf dem iPhone quer (852×393).

## Werkzeug
`node e2e/orte.mjs <ordner> woods_fog,prolog` hält jeden Raum in der Spielansicht fest, mit `--weg 14` den Laufweg als Bilderreihe, mit `--size 1600x900` für den PC. Jedes Bild wird gerechnet statt abgewartet: rund zwei Sekunden je Bild. Unter jedem Bild stehen Zeichenaufrufe und Dreiecke. Dafür kennt die Entwicklungsseite `environment.html` jetzt `&scene=prolog`.

## 1. Die alte Straße (Anfangsmission) – fertig

| Ort | Was er ist | Wahrzeichen | Kampf und Weg |
|---|---|---|---|
| Die alte Straße | der letzte Torbogen, dahinter beginnt die Wildnis | Torbogen über der Straße, dahinter eine Laterne | man geht hindurch: Der Bogen steht schon vom Start aus am oberen Bildrand |
| Der umgestürzte Karren | ein Handelszug, der hier steckenblieb | beladener Wagen, Gepäck im Wassergraben | der erste Verlorene steht am Graben auf |
| Die Hohlgasse | Räubernest in der Felswand | Wachturm über der Gasse | eng, der Schildträger lässt sich nicht umgehen |
| Die Senke am Wegkreuz | überschwemmter Wegfriedhof | Kapelle ohne Dach mit betender Figur | Wasser nur noch an den Seiten, die Mitte ist frei zum Ausweichen |
| Die Brücke am Totenbach | Übergang mit zwei steinernen Wächtern | die Wächter, einer ohne Kopf | schmal, Schützen gegenüber |
| Das alte Rasthaus | ein Gasthof, aus dem alle fort sind | ganzes Haus mit Dach und hellen Fenstern | Ruhe: Brunnen, Feuer, Tisch |
| Der Hof | gepflasterter Wirtschaftshof | Stallruine mit Stroh | freier Platz für den Pulk |
| Der alte Sonnenschrein | Platz der Sonnenhüter | großer Bogen, zwei Flügelfiguren, Boden als Strahlenkranz | Segen |
| Der Windbruch | Schneise eines Sturms, alle Stämme liegen gleich | der große gefallene Stamm | Hinterhalt; die Mitte liegt nicht mehr im Schatten eines Baums |
| Die Wegkreuzung | Rast am Meilenstein | hoher Meilenstein, zerbrochener Schlagbaum | Trampelpfad links, Straße geradeaus |
| Die Straßensperre | Wagenburg vor dem Straßentor | Torhaus hinter der Sperre, Wagen ringsum | gepflasterter Kampfplatz, Feuer hinten |
| Das Versteck am Hang | Lager eines Fellhändlers | Zelt | Truhe |

Das Pflaster läuft jetzt über alle Plätze durch und führt so ohne Pfeil. Vor den Wahrzeichen stehen keine Bäume mehr.

![Die alte Straße, vorher und nachher](karten-wald-strasse.jpg)

**Entscheidungen:** Lage der Orte, Sperren, Rastpunkte, Auslöser und alle Dinge zum Benutzen sind unverändert, damit Film, Mission und Spielstände passen. Das Torhaus hinter der Sperre sieht man auf dem Telefon erst nahe an den Wagen.

**Geprüft:** `prolog.map`, `prolog`, `prolog.app` (Mission mit allen Klassen gespielt), `world.overlap`, `world.same`, `core.exact`, `laden`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, Gleichheit Browser und Dienst (3 Karten, 0 verschieden). Höchstlast je Bild 39 Aufrufe und rund 199.000 Dreiecke (vorher 40 und 205.000).

**Angepasster Test:** In `world.boxes` steckt die Probe-Truhe jetzt in der Wand des neuen Rasthauses statt in der Ruine; die Grenzen sind gleich.

## Gemeinsame Dateien
Geändert nur additiv: `src/render/dev/main.ts` (Entwicklungsseite).
