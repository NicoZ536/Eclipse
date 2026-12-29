# Optimierung L3: Welt und Effekte

Zweig `claude/opt-welt`. Ausgangsstand für alle Vergleiche: `d013a777` (Fassung 80 samt Nachträgen). Kein iPhone und keine Grafikkarte waren beteiligt: Gezählt ist Arbeit, keine Bildrate.

## Kurz
- **Zeichenbefehle aus Stapeln: 40 bis 72 % weniger, je nach Szene.** Bisher zählten wir einen Stapel als einen Aufruf. Safari macht daraus je Ding einen eigenen Befehl an die Grafikkarte. Gleiche Dinge teilen sich jetzt einen.
- **Nichts mehr gezeichnet, was ganz neben dem Bild steht:** im Mittel über alle Karten 8 % weniger Dreiecke der Umgebung.
- **Filmschauplätze:** Gras und Steine sind ein Aufruf je Art statt eines je Bodenfeld.
- **Das Bild ist gleich.** Wo etwas abweicht, sind es höchstens elf einzelne Bildpunkte von 1,7 Millionen (siehe „Bildvergleich“).
- **Offen:** Was die gesparten Befehle auf dem Gerät bringen, lässt sich hier nicht messen (siehe „Am Gerät“).

## Der wichtigste Fund
`WEBGL_multi_draw` ist auf dem iPhone kein Sparaufruf. Im Quelltext von ANGLE, über das Safari zeichnet, ist er eine Schleife: Für jeden Abschnitt setzt sie die Nummer des Abschnitts als Festwert und ruft den normalen Zeichenbefehl auf (`MULTI_DRAW_BLOCK` in [renderer_utils.cpp](https://github.com/google/angle/blob/main/src/libANGLE/renderer/renderer_utils.cpp), von `ContextMtl::multiDrawElements` in [ContextMtl.mm](https://github.com/google/angle/blob/main/src/libANGLE/renderer/metal/ContextMtl.mm) benutzt). Aus „30 Aufrufen“ im ruhigen Wald wurden so rund 200 echte Befehle, beim Boss in Valtheris rund 330.

Gelesen ist der Hauptzweig von ANGLE am 29.12.2026. Welchen Stand die Safari-Fassung auf dem Gerät enthält, ist nicht geprüft.

## Was geändert ist
| | Änderung | Wo |
|---|---|---|
| 1 | Dinge mit derselben Dreiecksliste gehen als Exemplare eines Abschnitts hinüber (`multiDrawElementsInstancedWEBGL`). Gilt für Requisiten, ihre Schatten, benutzbare Dinge und die Körper der Effekte | `core/drawRuns.ts`, `environment/sieve.ts`, `fx/zonesGl.ts` |
| 2 | Liegt die Hüllkugel eines stehenden Dings auf dem Bildrand, zählt seine wirkliche Ausdehnung samt Wind und Bewegung. Für Bild und Schatten getrennt | `Gate` in `environment/sieve.ts` |
| 3 | Gras, Ähren und Steine der Filme: ein Netz je Art, in den Puffer kommt nur, was im Bild liegt | `film/flock.ts`, `film/stage.ts` |
| 4 | Kommentare in Shadertexten werden nicht mehr ausgeliefert | `tools/bau.ts`, `vite.config.ts` |
| 5 | Das Bild des Holzschilds (2304 Punkte breit, rund 14 MB mit Verkleinerungen) geht vor dem Bild auf die Grafikkarte statt mitten im Durchgang. Aussehen unverändert | `objects/keepsakeKinds.ts` |

## Vorher und nachher
**Echte Befehle aus Stapeln je Bild** (`teilaufrufe` in `e2e/bildlast.mjs`, iPhone quer, Mittel):

| Szene | vorher | nachher | | Dreiecke im ganzen Bild |
|---|---|---|---|---|
| Wald, ruhig | 169 | 99 | −41 % | 95.299 → 93.433 |
| Zuflucht, voll ausgebaut | 161 | 89 | −45 % | 151.405 → 141.174 |
| Gefecht zu viert, 22 Gegner | 195 | 111 | −43 % | 227.535 → 225.980 |
| Boss Wald | 234 | 124 | −47 % | 230.780 → 228.681 |
| Boss Valtheris | 254 | 118 | −53 % | 223.891 → 223.263 |
| Boss Heiligtum | 160 | 63 | −61 % | 178.485 → 178.472 |
| Boss Aschelande | 232 | 90 | −61 % | 169.683 → 169.487 |
| Boss Zitadelle | 185 | 52 | −72 % | 204.581 → 203.952 |

Am PC auf Hoch (1920 × 1080) sind es in fünf Szenen 43 bis 56 % weniger.

**Alle Karten** (`node src/render/dev/befehle.mjs`, Mittel über alle Räume, Mittel über elf Gebiete und zwei Ausbaustufen der Zuflucht):

| Umgebung je Bild | vorher | nachher |
|---|---|---|
| Befehle im Bild, bei Stapeln je Ding | 101 | 58 |
| Befehle im Schatten | 57 | 26 |
| Dreiecke im Bild | 61.570 | 56.832 |
| Dreiecke im Schatten | 15.137 | 14.048 |
| Dinge ganz außerhalb des Bilds | 9,5 | 0,8 |

**Filme** (`filmvergleich.mjs`, 19 Filme zu je drei Zeitpunkten). Weniger wird es dort, wo Gras, Ähren oder Steine stehen:

| Film, Zeitpunkt | Aufrufe | Dreiecke |
|---|---|---|
| Die Kette, 9 s | 60 → 25 | 165.674 → 134.409 |
| Die Laterne, 12 s | 96 → 77 | 169.787 → 158.066 |
| Kapitel 1 bis 3, 9 s | 69 bis 71 → 58 bis 60 | rund 167.000 → 165.000 |
| Schlussfilm, 18 s | 31 → 22 | 101.052 → 65.724 |
| Ende der Kette, 9 s | 43 → 36 | 176.399 → 124.319 |

**Rechenzeit:** Die Auswahl kostet je Bild etwa gleich viel wie vorher: 0,08 ms gegen 0,08 bis 0,09 ms ohne das genaue Vermessen (Wald, im Lauf, Prüfrechner). Sie legt dabei keinen Speicher mehr an, den die Müllabfuhr einsammeln müsste.

**Laden:** Die Weltdatei liegt wieder unter ihrer Grenze von 380 kB. Vorher war dort nur 0,5 kB frei. Kommentare in Shadertexten werden jetzt beim Bauen entfernt (`shaderPlain` in `tools/bau.ts`), allein in dieser Datei 15 kB unkomprimiert.

**Kartenwechsel:** Nach zwei Runden durch Zuflucht, Wald, Zitadelle und Frostkrone sind Netze, Texturen, Programme und Speicher auf die Nachkommastelle gleich wie im Ausgangsstand.

## Bildvergleich
Verglichen gegen `d013a777`, Punkt für Punkt, mit festem Startwert und angehaltener Zeit.

| Was | Ergebnis |
|---|---|
| Neun Szenen, iPhone quer, Mittel (`e2e/bildlast.mjs`) | vier gleich, sonst 2 bis 11 von 1,69 Mio. Punkten |
| Fünf Szenen, 1920 × 1080, Hoch | vier Szenen gleich oder 1 bis 5 Punkte; in der Zuflucht nur das Schildbild, das in einem der Läufe noch nicht geladen war |
| Lauf mit Zoomfahrt in fünf Gebieten, 65 Bilder | 44 gleich, sonst höchstens 20 Punkte |
| Lichtsand, Nebelmeer, Morgenland, 1920 × 1080, Hoch | sechs Bilder, größte Abweichung 11 von 255 |
| 19 Filme, 57 Bilder bei einfacher Dichte | alle gleich |

Die Abweichungen sind einzelne Punkte an Stoßkanten, an denen zwei Dinge genau gleich tief liegen: Dort gewinnt, wer zuletzt gezeichnet wird, und die Reihenfolge ist jetzt eine andere. Die stärksten Stellen sind achtfach vergrößert angesehen, ein Unterschied ist nicht zu erkennen. Am Bildrand fehlt nichts.

**Nicht verglichen:** Mittel bei 1920 × 1080, Hoch auf dem iPhone, Türräume und einzelne Aufträge. Sie benutzen denselben Weg wie die geprüften Karten.

**Tests und Lauf:** `npx tsc --noEmit` sauber. `tests/render.*`, `world.overlap`, `world.same`, `core.exact`, `film.*`, `modelle.laden` und `laden` grün. Der ausgelieferte Bau läuft im Browser ohne Fehlermeldung vom Titel über den ersten Film bis in die erste Mission. Neu ist `tests/render.runs.test.ts`; `tests/render.tiles.test.ts` prüft zusätzlich, dass die genaue Auswahl nichts weglässt, was einen Punkt im Bild hat.

## Gemessen und nicht geändert
- **Bodenshader:** Er ist im Softwarerenderer mit 40 bis 65 % der größte Posten, davon 57 % das Lesen der Bodentextur. Das Verhältnis ist nicht übertragbar, denn eine Grafikkarte liest Texturen mit eigenen Einheiten. Inkdruck, Lichtkarte, Schatten, Lampen, Arena und Wasser einzeln auszubauen, brachte je höchstens 4 %, also Rauschen. Ohne Bildverlust war nichts zu holen.
- **Unter dem Boden:** Kein Ding liegt ganz unter der Erde. In der Zitadelle liegen aber 38 % und in der Frostkrone 19 % der gezeichneten Requisitendreiecke unter dem Gelände, vor allem Abbruchkanten (`be_edge`) und Brückengeländer (`bridge_rail`). Das kostet nur Eckpunktarbeit. Ein Zuschnitt je Aufstellort müsste beim Laden jeden Punkt jedes Dings gegen das Gelände prüfen; der Nutzen wäre auf dem Gerät nicht messbar.
- **Zuflucht:** Benutzbare Dinge zeichnen sich dort einzeln. Betroffen sind nur rund vier Aufrufe im Bild und fünf im Schatten, der Rest sind Bewohner.
- **Bereiche des Bodens nachladen:** Die Dreiecksliste von Gelände und Wasser geht beim Gehen erst im Durchgang hinüber. ANGLE bricht ihn dafür nicht ab (`putDataInNewBufferAndStartUsingNewBuffer` in [BufferMtl.mm](https://github.com/google/angle/blob/main/src/libANGLE/renderer/metal/BufferMtl.mm)), Three.js bietet keinen Weg davor.
- **Speichermüll der Effekte:** rund 11 KB je Bild im Gefecht, fast nur Zahlenkästchen, die es nur in Chrome gibt.
- **Überdeckung der Effekte** im Gedränge der Aschelande: 2,2 Bildflächen gerechnet, 1,4 sichtbar. Bodenzonen und Warnflächen sind schon eng, der Rest ist einzeln klein.

## Für andere Bereiche
- **L1, halbe Genauigkeit:** ANGLE übersetzt für Metal keine halbe Genauigkeit; `mediump` kommt in [EmitMetal.cpp](https://github.com/google/angle/blob/main/src/compiler/translator/msl/EmitMetal.cpp) nur bei `tanh` vor. Punkt 6 der Apple-Liste in `leistung-notizen.md` bringt in Safari also nichts.
- **L1, Zusammenführen:** In `Renderer.ts` stoßen beide Zweige in denselben zwei Zeilen zusammen. Richtig ist beides: `tuneContext(gl); … installShadowPass(gl); installShadowOnly(gl); installDrawRuns(gl);`, beim Anlegen und nach einem Kontextverlust.
- **L4, Bau:** `shaderPlain` steht in `tools/bau.ts` und in der Plugin-Liste von `tests/laden.test.ts`, weil der Test dort mit einer eigenen Kopie der Liste baut. Zum Prüfen in der Entwicklung: `SHADER_PLAIN=1`.
- **L2 und L4, Speicher:** Eingelesene Modelldateien bleiben nach dem Bau im Speicher (`files` in `imported/index.ts`, `Late.now`); nur die Nahmodelle werden losgelassen. Auf der Entwicklungsseite, die alle Dateien lädt, sind das rund 140 von 236 MB. Im Spiel kommen sie nach und nach dazu, wie viel es dort wird, ist nicht gemessen.
- **L2:** `aufrufe` allein reicht nicht zum Vergleichen, dazu gehört `teilaufrufe`.

## Für den Lead
- **Schwalben im Land im Morgen fliegen nie.** In `environment/weather.ts` prüft der Shader zweimal auf Art 9 (Sandkorn); die Schwalbe hat Nummer 10 und wird als Splitter gezeichnet. Nicht geändert, weil es das Bild ändert. Behebung: beide zweiten Abfragen `vM==9` auf `vM==10`.
- **Schildbild:** Es belegt rund ein Viertel des Texturspeichers der Zuflucht, auch wenn niemand davorsteht. Eine kleinere Fassung für die Ferne wäre möglich, der Platz sollte aber bleiben, wie er ist.
- **Messwerkzeug:** Das Schildbild kommt nach dem Laden über das Netz. Ein Vergleichslauf der Zuflucht kann es einmal zeigen und einmal nicht; ein Unterschied nur auf dem Schild ist deshalb kein Fehler.

## Am Gerät
1. Fassung 80 und den neuen Stand je einmal mit `?messen` öffnen, gleiche Helligkeit, Gerät vorher abgekühlt.
2. Boss in Valtheris, danach fünf Minuten Wald. Dort sind die meisten Befehle entfallen.
3. Vergleichen: Rechenzeit „Zeichnen“ und Bildrate in den letzten zwei Minuten. Sinkt „Zeichnen“ nicht, liegt die Last bei den Bildpunkten, und weiteres Sparen an Befehlen lohnt nicht.
4. Auf fehlende oder an falscher Stelle stehende Requisiten achten: Der neue Weg benutzt eine Erweiterung, die bisher nicht lief.

## Werkzeuge
- `node src/render/dev/befehle.mjs [--karten woods,hub3] [--teile]`: echte Befehle, Dreiecke, Netzspeicher und Rechenzeit der Umgebung, alle Karten in rund zwei Minuten, ohne Browser.
- `node src/render/dev/filmvergleich.mjs --baum alt,neu --filme laterne,k_woods`: Filme vorher und nachher, Aufrufe, Dreiecke und Abweichung.
- `--geraet iphone` und `--geraet hd` in `src/render/dev/vergleich.mjs`.
