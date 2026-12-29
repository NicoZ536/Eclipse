# Notizen für die große Optimierung

Sammelstelle bis zum Beginn. Ziel: auf dem iPhone 15 Pro dauerhaft flüssig, ohne dass es heiß wird, ohne sichtbaren Bildverlust. Zuerst Recherche in verlässlichen Quellen, dann messen, dann ändern, dann wieder messen, so lange es noch etwas bringt. Grundlage: `leistung-viele.md`.

## Messen
- Am Gerät: `?messen`, 15 bis 20 Minuten mit wildem Kampf. Im Prüfbrowser ohne Grafikkarte sind nur Rechenzeit, Aufrufe und Dreiecke aussagekräftig.

## Verdacht und offene Messungen
- Zuflucht mit vollem Gepäck und epischer Ausrüstung: lange Bildlücken ohne Rechenlast im Hauptfaden (Prüfbrowser, 72 und 73 gleich).
- Übungsplatz: einmal ein Rechenblock von 3 bis 5 s.
- Requisiten: nahe Stufe teils zwei- bis viermal so groß wie der frühere Bauplan (Liste in `objekte-natur.md`); O2 und O5 senken das gerade.
- Laubzeichnung rechnet je Bildpunkt anders als früher, am Gerät nicht gemessen.
- Heiligtum: Schattierung behaltener Bauplanteile entstand beim Laden auf dem Hauptfaden; seit der Rückkehr zum Bauplan voraussichtlich erledigt, prüfen.
- Helden: rund 4 µs mehr Rechenzeit je Figur seit den neuen Ausweichverfahren.
- Helden, Stoffketten (N1, `tools/modelle/rechenzeit.mjs`, µs je Figur und Bild im Prüfrechner, vor P1 / P1 / jetzt): Arkanistin 50–52 / 69–74 / 64, Seelenrufer 43 / 51–61 / 45–53, Wächter 38–39 / 42–46 / 41–44, Schattenläufer 45 / 46 / 45. Vorgerechnete Hindernisse statt Rechnung je Glied brachten rund die Hälfte des Zuwachses zurück; Rest: Haar über Umhang, Stabende, Ferse.
- Film „Die Laterne“ quer kurz 263.992 Dreiecke.
- Archiv mit 161 MB: Ladezeit prüfen.
- 30-Bilder-Hänger und Streifen am iPhone nach wilden Kämpfen: Ursache nie am Gerät bestätigt.
- Serverspeicher: nach Fassung 73 rund 306 MiB statt 217 MiB kurz nach dem Start, ohne Änderung am Servercode.
- Tote Knochen: Figuren mit Modelldatei rechnen und laden noch die Stoff- und Haarketten ihres alten gezeichneten Körpers mit, an denen kein Netz mehr hängt (Lichthüter 80 von 134, Frostpflegerin rund 80 von 129, Orakel rund 75 von 136 Knochen). Alle Figuren zählen, unbenutzte Ketten beim Bauen weglassen (Kinder und in `life`/`extra` angesprochene Knochen beachten). Zugleich prüfen, ob langes Haar dieser Figuren überhaupt noch schwingt.

## Recherche, erster Teil (29.12., nach Fassung 79)
Gelesen im Original: Apple „Tailor your apps for Apple GPUs and tile-based deferred rendering“ und der Vortrag WWDC20 10632 (das letzte Drittel nur als Zusammenfassung). Beide beschreiben Metal, die Übertragung auf WebGL ist unsere Folgerung. Die WebKit-Fehlerliste und MDN sind aus der Arbeitsumgebung nicht erreichbar, dazu liegen nur Suchauszüge vor.

**Drosselung durch Safari (Suchauszüge)**
- Stromsparmodus: Bildtakt fest 30 (WebKit 168837, 215745). Vom Spiel aus nicht zu umgehen.
- Hitze: WebKit streckt bei Hitzedruck Zeitgeber; eine Einstellung senkt zusätzlich den Bildtakt (Änderung 984773 zu 284586). Ob sie auf dem iPhone eingeschaltet ist, ist offen. Passt zum gemeldeten Bild „wie auf 30 begrenzt, bleibt so nach wildem Kampf“, belegt ist es nicht. Am Gerät mit `?messen` klären: Bildtakt fällt auf 30, obwohl die Rechenzeit klein bleibt.
- Safari zeichnet ab Werk mit rund 60 (Schalter „Prefer Page Rendering Updates near 60fps“), 120 nur bei ausgeschaltetem Schalter. Folgerung: 60 ist das Ziel für die Dauerlast; bei 120 verdoppelt sich die Last, Wärme beachten.
- `powerPreference: 'high-performance'` war auf dem iPhone mit eingebauter Kantenglättung sehr langsam (WebKit 276959, seit August 2024 als behoben geführt). Wir nutzen `antialias: false`. Trotzdem am Gerät gegen `default` messen, vor allem Wärme.

**Apple-Grafik (kachelweise, verdeckte Flächen fallen weg)**
1. Je Durchgang alles zu Beginn löschen, am Ende nur speichern, was später gelesen wird. Prüfen: Tiefe und Stencil des Hauptbilds, Stufen des Leuchthofs, Schattenkarte.
2. Durchgänge zusammenlegen, jeder kostet Laden und Speichern der ganzen Fläche. Prüfen: Leuchthof (verkleinern und aufsummieren) mit weniger Stufen bei gleichem Bild.
3. Reihenfolge: erst deckend, dann alles mit `discard`, zuletzt durchscheinend. Deckende Netze dürfen im Shader kein `discard` enthalten, auch kein ungenutztes. Prüfen: `figures/core/material.ts`, `environment/objects/materials.ts`, `core/world.ts` – das betrifft fast alles im Bild und ist der erste Kandidat.
4. Deckende Netze untereinander nach Material statt nach Entfernung sortieren; ein Tiefendurchgang vorab lohnt nicht.
5. Mehrfachabtastung im selben Durchgang auflösen (so gebaut, Speichern der Einzelwerte ist abgeschaltet).
6. Halbe Genauigkeit für Farben, Normalen und Schraffur, wo das Bild gleich bleibt (nur aus der Zusammenfassung, daher messen).
7. Puffer, die gerade gezeichnet werden, nicht im selben Bild überschreiben (Knochentextur, Teilchen): zwei oder drei im Wechsel, Wartezeit messen.

**Noch zu recherchieren:** Kosten von Knochenfiguren in three.js, Zusammenfassen gleicher Figuren, Texturformate und Speicher am iPhone, Pausen beim ersten Zeichnen eines Shaders, Müllabfuhr in Safari.

## Recherche, zweiter Teil (29.12.)

Nur Suchergebnisse, die Seiten selbst sind noch nicht ganz gelesen. Alles davon vor der Umsetzung bei uns messen.

- **Shaderpausen:** Safari meldet `KHR_parallel_shader_compile`, ein WebKit-Fehlerbericht von 2023 sagt aber, dass das Übersetzen trotzdem blockiert ([WebKit 251514](https://www2.webkit.org/show_bug.cgi?id=251514)). Ob das heute noch gilt, ist offen. Folge: sich nicht auf `compileAsync` ([three.js 19752](https://github.com/mrdoob/three.js/pull/19752)) verlassen, sondern alle Shader hinter dem Ladebild einmal wirklich zeichnen und die Zahl der Varianten klein halten.
- **Uniform-Puffer unter Metal:** Mehrere Berichte über langsames `bufferSubData` auf dem iPhone, vor allem bei großen Puffern ([WebKit 228012](https://bugs.webkit.org/show_bug.cgi?id=228012), [Babylon-Forum](https://forum.babylonjs.com/t/high-cpu-usage-in-buffersubdata-on-safari-v5-32-1/35730)). Zu prüfen: was wir je Bild hochladen (Knochentextur, Instanzen, Teilchen), nur geänderte Bereiche, Größe nie ändern, Puffer im Wechsel.
- **Knochenfiguren:** three.js fasst Figuren mit Knochen nicht von selbst zusammen; üblich sind Knochentextur und weniger Knochen in der Ferne ([three.js-Forum](https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196), [mit Fernstufen](https://discourse.threejs.org/t/animated-instanced-skinned-meshes-gltf/41958)). Die Knochentextur haben wir. Zu messen: gleiche Gegner in einem Aufruf zeichnen, Fernstufen mit weniger Knochen.
- **Texturen:** GPU-eigene Formate brauchen laut [Don McCurdy](https://www.donmccurdy.com/2024/02/11/web-texture-formats/) etwa ein Viertel bis ein Achtel des Speichers und sparen das Entpacken. Zuerst zählen, wie viel Texturspeicher wir überhaupt haben; unsere Figuren tragen Farbe an den Punkten, der Gewinn kann klein sein.
- **Müllabfuhr:** Safaris Speicherbereinigung läuft nebenher, Pausen laut WebKit meist um 1 ms ([Riptide](https://webkit.org/blog/7122/)). Einzelne lange Aussetzer kommen also eher von Shadern, Laden oder Hochladen. Neuanlagen je Bild trotzdem messen.
- **Hitze:** Das iPhone 15 Pro drosselt bei Dauerlast früh ([Notebookcheck](https://www.notebookcheck.net/Severe-Apple-iPhone-15-Pro-Max-thermal-throttling-reported-as-A17-Pro-appears-to-push-surface-temperatures-to-48-C-during-gaming.753143.0.html)). Auflösung und Bildrate gemeinsam regeln, bevor das Gerät drosselt ([Netmarble](https://developer.android.com/stories/games/netmarble-got-adpf)). Ziel ist deutlich Luft im Bildbudget, nicht knapp 16 ms. Gemessen werden muss über 20 bis 30 Minuten, nicht nur am Anfang.

## Recherche, dritter Teil (29.12.)

Ganz gelesen: [MDN, WebGL best practices](https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/webgl_api/webgl_best_practices/index.md) (über GitHub erreichbar, ohne Datum). Zum größten Teil gelesen: [three.js 19752](https://github.com/mrdoob/three.js/pull/19752) (gemischt am 14.10.2023, r158). Von hier aus gesperrt und weiter **nur als Suchauszug bekannt**: three.js-Forum, Babylon-Forum, donmccurdy.com, webkit.org.

Steht bei MDN, bei uns zu prüfen:
- `invalidateFramebuffer`, sobald Tiefe, Stencil oder Mehrfachabtastung nicht mehr gebraucht werden, ausdrücklich für kachelweise zeichnende Mobilgrafik. Passt zu Punkt 1 und 5 der Apple-Liste oben: nachsehen, wo three.js das von selbst tut und wo nicht.
- Stencil nur anfordern, wenn er benutzt wird: Auf Apple-Grafik liegt er als 8 Bit zusätzlich zu 32 Bit Tiefe.
- Im laufenden Bild nichts zurückfragen (`getError`, `getParameter`, `checkFramebufferStatus`, `readPixels`): schon einfache Abfragen können 1 ms kosten. Einmal im Kampf alle Aufrufe mitzählen.
- Übersetzungsstand eines Shaders nur abfragen, wenn das Verbinden scheitert (three.js: `debug.checkShaderErrors` in der Auslieferung aus).
- Hochladen von Texturen und Puffern vor dem Zeichnen bündeln, nicht zwischen zwei Durchgängen.
- `alpha: false` ist auf manchen Plattformen teuer; stattdessen Deckkraft 1 schreiben. Am Gerät gegeneinander messen.
- Verkleinerte Texturen brauchen Mipmaps (ein Drittel mehr Speicher), sonst leidet der Texturzwischenspeicher.
- Gleitkommatexturen verlangen auf iOS `highp sampler2D`. Das begrenzt Punkt 6 der Apple-Liste: Knochentextur bleibt `highp`.

Aus three.js 19752: Vorab übersetzen hilft nur, wenn der Zustand beim Übersetzen dem beim Zeichnen gleicht (Lichter, Schatten, Ziel). Gemessen wurden dort 49 ms Blockade vorher, unter 2 ms danach, nicht auf Safari.
- Stofflagen der Helden (`anim/chains.ts`: `lie`, `raise`, `rod`, `seat`): Haar über dem Umhang und Stab unter ihm kosten im Lauf rund 13 µs je Bild bei der Arkanistin, 5 beim Seelenrufer, 3 beim Wächter. Den größten Teil macht `lie`, es läuft zweimal je Bild. Einmal weniger prüfen ließ das Haar im Knien zittern (`figures.clothbody`).

## Kartenbau (29.12., vor Fassung 80)
- Die Nachlese der Fehlersuche hat den Kartenbau um 40–100 % verlängert (je Karte 0,1–0,2 s im Hintergrundhelfer). Füllläufe, Begehbarkeit, Wege und Tümpel rechnen jetzt ohne Zwischenlisten: 15–20 % schneller, Karten bitgleich (Fingerabdruck über 133 Karten).
- Offen für die Optimierung: `walkMask` wird je Karte rund zehnmal für dasselbe Gelände gerechnet (Geländeteil je Halbmesser zwischenspeichern), `close` in `outline.ts`, Speicherabfall.
- Der Spielschritt selbst ist gleich schnell wie in Fassung 79 (Botläufe in vier Gebieten).
