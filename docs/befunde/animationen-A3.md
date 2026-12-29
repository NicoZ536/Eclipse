# Paket A3: Bewegungen der fünf Bosse und fünf Zwischengegner

Auftrag: `animationen-auftrag.md`. Vergleichsstand ist 0840b95e. Zeiten, Reichweiten, Warnflächen und Treffer der Simulation sind unverändert; geändert wurde nur, wie sich die Figuren bewegen.

Bögen (je Paar links vorher, rechts nachher; zwei Angriffe je Figur von 0,5 s vor bis 0,5 s nach dem Treffer): `animationen-A3-bosse.jpg`, `animationen-A3-zwischengegner.jpg`. Laufendes Spiel: `animationen-A3-spiel.jpg`.

## Bewegungsidee je Figur

**Hohler Hirsch.** Jeder Stoß wird in der Hinterhand geboren und läuft über Schulter und Hals ins Geweih, das zuletzt und am schnellsten kommt. Im Nebel windet er sich tief und schlangengleich, in der dritten Phase laufen Krämpfe durch den Leib und ein Vorderlauf bricht ein.

**Gefallener Wächter.** Ein Berg aus Rüstung, der sein Schwert als Stütze benutzt: Die Klinge steckt senkrecht im Boden, und er bewegt sich an ihr. Später zieht ihn erst der Schatten, dann hält er nur noch mit gebrochener Haltung stand.

**Ertrunkenes Orakel.** Sie steht nicht, sie treibt: Der ganze Leib läuft wie eine Welle durch, die Hände kommen als Letztes an. In der zweiten Phase bewegt sie sich wie ihr Spiegelbild, in der dritten hängt sie am Auge wie eine Puppe.

**Aschefürst.** Der Hammer ist zu schwer für ihn und zieht ihn in echte Schritte, beim Aufschlag prallt er zurück. In Phase 2 pumpt er seine Esse vor jedem Schlag wie einen Blasebalg, in Phase 3 ist er krumm und erschöpft, die Hand am offenen Ofen.

**Herz der Eclipse.** Die Scheibe hat Gewicht: Sie holt den Leib in langen Bögen nach und sackt nach jedem Ausbruch ab. In Phase 2 zerren zwei Willen an den Armen, in Phase 3 reißt der Leib auseinander.

**Rabenjäger.** Ein großer Vogel in Menschengestalt: Er duckt sich in drei Rucken, der Kopf hackt mit, nach dem Schlag hüpft er zurück. In Phase 2 steht er aufgerichtet, schlägt mit dem Federmantel und stößt aus dem Sprung herab.

**Mauerhauptmann.** Er ist ein Stück Mauer: Jede Bewegung geht um das Gewicht des Setzschilds, der im Pflaster stehen bleibt. In Phase 2 gibt er die Deckung auf, der Schild reißt zur Seite und er drängt vor.

**Kettenschmied.** Ein massiger Ringer, der Hammer und Haken als Gegengewichte von Bein zu Bein schaukelt. Glühend trägt er den Hammer erhoben, schnauft und zieht ihn im vollen Bogen von hinten unten hoch.

**Hohepriester.** Ebbe und Flut in einem alten Leib: Er lehnt sich weit zurück, wiegt und verneigt sich in den Zauber. In Phase 2 wird daraus Wahn, der Kopf zittert, der freie Arm steht im Himmel.

**Kettenmeister.** Er schlägt nicht, er lässt Gewichte schwingen: Sie ziehen ihn nach dem Wurf mit und pendeln in den Händen aus. In Phase 2 hängen die Arme weit draußen, und die ganze Drehung wirft die Kette.

## Was geändert wurde

- **Kraftkette und Schritte.** Jede Figur hat eine eigene Reihenfolge der Glieder statt der gemeinsamen Tafel, und die Füße setzen zwischen zwei Standplätzen ab und auf, statt zu gleiten.
- **Ausklang.** Nach dem Schlag setzt sich der Leib in drei abklingenden Wellen: Hüfte, Brust, Kopf.
- **Spätere Phasen.** Bisher spielte jede Phase dieselben Bewegungen. Jetzt gibt es je Phase eine eigene Überlagerung für alle Angriffe, eigene Schlüssel für die wichtigsten und einen eigenen Stand.
- **Steckende Waffen.** Schwert des Wächters und Setzschild des Hauptmanns lagen nach dem Aufschlag flach neben der Figur. Das Schwert steckt jetzt wirklich, der Schild steht, auch im Taumeln und im Tod: Der Hauptmann stirbt kniend dahinter.
- **Richtschlag** des Wächters landet nach vorn in seiner Bahn, vorher schlug er seitlich daneben.
- **Zweiter Durchgang** nach der Durchsicht aller zehn, für die fünf schwächsten Bewegungen: Sauhatz (zwei Scheinangriffe im Ausholen, vorher fast starr), Fangeisen (Wurf aus der Hüfte statt aus dem Handgelenk), Verfolgungsfeuer (Speerhaltung über der Schulter und Ausfallschritt statt Fingerzeig), großer Zeiger (weiter Bogen mit Gewichtsverlagerung), Leerenstrahlen (die Scheibe dreht mit den Strahlen weiter).

### Gemeinsame Dateien, nur additiv

| Datei | Neue Angabe | Vorgabe |
| --- | --- | --- |
| `anim/weight.ts` | `lead` (eigener Vorsprung der Glieder), `feet` (Standplätze, daraus echte Schritte) | ohne Angabe wie bisher |
| `anim/biped.ts` | `stake` (so tief darf eine Waffe im Boden stecken) | 0 |
| `figure.ts` | Bewegungen unter `id@2`, `id@3` für spätere Phasen | fehlen sie, gilt `id` |
| `tools/modelle/schwung.*` | Umgebungsvariable `PHASE` misst spätere Phasen | Phase 1 |

Neu: `models/bosses_stage.ts` mit den Bausteinen (Phasen, Ausklang, steckende Waffe, Neigung, Kettenwirbel).

## Messwerte

`node tools/modelle/schwung.mjs`, Phase 1, 85 Handlungen aller zehn Figuren.

| Befund des Messwerkzeugs | vorher | nachher |
| --- | --- | --- |
| ohne Befund | 16 | 36 |
| Fuß gleitet (über 9 cm) | 22 | 12 |
| kein Ausklang | 24 | 13 |
| Hüfte führt nicht | 34 | 31 |
| Ruck | 17 | 16 |
| starr | 2 | 3 |

| Figur | Ausholen (Anteil der Körperhöhe) | Fußgleiten im Mittel | Nachschwingen |
| --- | --- | --- | --- |
| Hirsch | 39 → 41 % | 0,0 → 0,0 cm | 0,48 → 0,47 |
| Wächter | 70 → 67 % | 19,7 → 14,1 cm | 0,33 → 0,28 |
| Orakel | 51 → 59 % | 4,8 → 3,3 cm | 0,35 → 0,27 |
| Aschefürst | 55 → 56 % | 20,9 → 5,4 cm | 0,39 → 0,44 |
| Herz | 51 → 53 % | 0,5 → 1,4 cm | 0,27 → 0,24 |
| Rabenjäger | 48 → 47 % | 5,7 → 3,8 cm | 0,10 → 0,09 |
| Mauerhauptmann | 38 → 44 % | 4,7 → 3,2 cm | 0,09 → 0,15 |
| Kettenschmied | 62 → 62 % | 5,8 → 3,5 cm | 0,14 → 0,16 |
| Hohepriester | 33 → 43 % | 5,5 → 7,2 cm | 0,10 → 0,18 |
| Kettenmeister | 40 → 46 % | 8,8 → 5,2 cm | 0,14 → 0,22 |

Das Werkzeug wählt bei mehreren Fassungen zufällig eine, einzelne Zeilen schwanken deshalb von Lauf zu Lauf. Das Nachschwingen misst nur die 0,3 s nach Ende der Handlung. Beim Hirsch erreicht das Geweih im Stoß rund 51 statt 35 m/s, im Hochwurf rund 54 statt 41 m/s.

**Rechenzeit**, 30 gleiche Figuren mit ihren eigenen Angriffen, bester von vier Läufen, alt und neu abwechselnd, in ms je Bild:

| Figur | vorher | nachher |
| --- | --- | --- |
| Hirsch | 0,650 | 0,600 |
| Wächter | 0,744 | 0,759 |
| Orakel | 1,260 | 1,234 |
| Aschefürst (zwei Messreihen) | 0,912 / 0,966 | 0,999 / 0,932 |
| Herz | 1,088 | 0,998 |
| Rabenjäger | 0,942 | 0,954 |
| Mauerhauptmann | 0,784 | 0,762 |
| Kettenschmied | 0,526 | 0,478 |
| Hohepriester | 0,813 | 0,794 |
| Kettenmeister | 1,006 | 0,984 |

Dieselbe Fassung schwankt zwischen zwei Messreihen um bis zu 7 %. Innerhalb dieser Schwankung ist keine Figur teurer geworden; ein genauerer Beleg ist mit diesem Messstand nicht möglich. Der Kettenmeister war zunächst 4 % teurer, weil sein Stand alle Knochen drehte; das ist behoben. Nach der Messung kamen nur noch geänderte Zahlen im Ausklang und im Vorsprung der Hüfte dazu. Gemessen wurde Phase 1.

**Paketgröße:** `pack_lords` 83,7 kB von 85 (Grenze unverändert). Für weitere eigene Bewegungen ist darin kaum noch Platz.

**Prüfungen auf dem Endstand:** `tsc --noEmit` ohne Fehler; `tests/figures`, `tests/render.motion`, `tests/modelle.spannung`, `tests/laden`: 2594 bestanden, 0 Fehler. Kein Test wurde geändert.

## Was im laufenden Spiel angesehen wurde

Jede der zehn Figuren in einem echten Kampf gegen Held und Gefährten, die Handlungen wählte die Spielsteuerung selbst: Auftritt, drei Handlungen der ersten Phase, Phasenwechsel und drei Handlungen danach, jeweils kurz nach dem Treffer (`animationen-A3-spiel.jpg`). Schlagfläche und Waffe liegen dort in der Warnfläche, keine Seitenfehler. Die Bilder entstanden vor der letzten Feinabstimmung des Ausklangs.

Einschränkungen: Die fünf großen Bosse standen dafür im Kampfraum des Rabenjägers, nicht in ihrer eigenen Arena. Angesehen wurden einzelne Bilder, kein flüssiger Film. Die dritte Phase und das Sterben habe ich nur in der Figurenschau gesehen, nicht im Spiel. Auf einem Telefon wurde nichts geprüft.

## Offen

- **Fußgleiten** bleibt messbar bei Schattensturm (62 cm, gleitender Sturmlauf, wie vorher), Sprung des Aschefürsten (17 cm, wie vorher), Kettenwirbel (16 cm, Drehung), Finstersichel (16 statt 37 cm) und Fegen des Aschefürsten in Phase 3 (rund 20 cm, Drehung um die eigene Achse). Beim Verschwinden gleiten Orakel (33 cm, vorher 48) und Wächter (7 bis 34 cm je nach zufälliger Fassung, die gedrehte gab es schon vorher).
- **Hüfte führt nicht** bei 31 Handlungen. Ein Teil davon sind Sprünge, Läufe und Beschwörungen ohne Schlag; bei den übrigen kommt die Hüfte weniger als 20 ms vor der Waffe oder erst danach.
- **Rucke** beim Aufschlag schwerer Waffen (Hammer, Schwert, Hufe) sind geblieben.
- **Rabenjäger und Schmied** klingen im Messwert weiter knapp aus (0,07 bis 0,13), obwohl Hüpfer und Nachsetzen zu sehen sind.
- **Taumeln, Auftritt und Tod** der Zwischengegner wurden durchgesehen; größer geändert sind sie nur beim Hauptmann (Schild) und im Gebet des Priesters. In Phase 2 haben dort 12 der 30 Angriffe eigene Schlüssel, bei den übrigen nur die gemeinsame Überlagerung.
