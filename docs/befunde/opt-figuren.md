# Optimierung L2: Figuren

Zweig `claude/opt-figuren`. Ausgangsstand für alle Vergleiche: `d013a777` (Fassung 80 samt Nachträgen). Hier gibt es keine Grafikkarte: Grafikarbeit ist gezählt, nicht gestoppt. Zeiten gelten für den Prüfrechner (vier Kerne, Node und Chromium).

## Kurz
- **Fehler gefunden und behoben:** Zu dritt und zu viert zeichneten sich in jedem Bild zwei Figuren doppelt, beide in der teuren Fassung mit `discard`. Der Boss stand dadurch dauerhaft im Pünktchenraster da. Jetzt steht er sauber, und die Überblendung ist wieder für echte Wechsel frei.
- **Eckpunkte:** 43 % weniger Befehle je Eckpunkt im Bild, 44 % weniger im Schatten, höchstens zwei statt acht Ganzzahlteilungen, im Mittel gut halb so viele Texturzugriffe. Dazu ein Drittel weniger gerechnete Eckpunkte im Schatten.
- **Bildpunkte:** Goldkante und Schattenabfrage standen auf Mittel im Shader und wurden am Ende mit null malgenommen. Sie sind heraus; Glanz und Glut rechnet nur noch, wer Metall oder Leuchtendes trägt.
- **Tote Knochen** kosten viel weniger als vermutet: Gerechnet werden ihre Ketten schon lange nicht mehr. Der Umbau lohnt nicht (Abschnitt 4).
- Haltung und Stoff brauchen für 30 Figuren im Gefecht rund 0,8 ms je Bild, breit verteilt über Dutzende Funktionen. Daran ist nichts geändert, die Knochen kommen zahlengleich heraus.

## 1. Ausgangswert
| | |
|---|---|
| Gefecht zu viert am echten Dienst, Rechenzeit je Bild p50 / p95 (zwei Läufe) | 4,8 / 7,5 bis 7,8 ms |
| davon Figuren bewegen (Profil) | 17 % |
| davon Zeichnen in Three.js, alles zusammen | 34 % |
| Haltung und Stoff, 30 Figuren im gemischten Gefecht ohne Grafik | 0,79 ms (bestes Achtel), 0,81 ms (Mitte) |
| nach Teilen: Arme und Beine / Stoff / Ablauf und Clips | 22 / 22 / 14 % |
| Figuren im Hauptbild: Aufrufe, Werte je Figur, davon nötig (Lage, Knochenplatz, Uhr) | 23, 7, 4 |
| Neue Figur aufstellen, Modell liegt bereit | 0,05 bis 0,2 ms, erstes Bild dazu 0,03 bis 0,18 ms |
| Figurennetze eines Gebiets (Wald, 20 Modelle) | 36,6 MB: voll 17,2, Spielansicht 11,0, fern 7,5, Schatten 0,9 |
| Anteil der Figuren am Bild im Gefecht | rund 5 bis 6 % der Bildpunkte (geschätzt am Standbild) |

## 2. Geändert

### 2.1 Zwei Netze ineinander, dauernd (`stage.ts`, `guests.ts`, `figure.ts`)
Zu dritt und zu viert gibt die Bühne den hinteren Figuren das Netz der Gruppe. Sie setzte es jedes Bild selbst ein, die Figur wählte im nächsten Bild ihr eigenes und begann eine Überblendung. Davon gibt es höchstens zwei zugleich, und beide waren ständig belegt: Zwei Figuren zeichneten dauernd zwei Netze ineinander, alle echten Wechsel mussten warten. Dasselbe Muster gab es bei den Besuchern der Zuflucht. Jetzt nennt die Bühne der Figur ihr Netz (`lend`), und gewechselt wird an einer Stelle.

| Gefecht zu viert, 20 s | vorher | jetzt |
|---|---|---|
| Figuren in Überblendung je Bild | 1,97 | 0,20 |
| Figuren mit `discard` je Bild | 3,54 | 1,77 |

Der Rest sind Auftritte und zerfallende Gegner. Test: `tests/render.stage.test.ts` (schlägt mit dem alten Ablauf an: 60 statt 0). Bild, links vorher, rechts jetzt: `opt-figuren/netzwechsel.jpg`.

### 2.2 Knochen im Shader (`core/bonePalette.ts`)
Three.js holt je Eckpunkt vier ganze Matrizen, sucht für jede Spalte und Zeile mit zwei Ganzzahlteilungen und multipliziert Punkt und Normale einzeln durch. Bei uns liegt jede Figur in einer Zeile der Knochentextur und jede Matrix hat drei Zeilen. Also: einmal die Zeile suchen, die drei Zeilen nach Gewicht mischen, danach je drei Skalarprodukte. Gewichte ohne Anteil holen nichts (rund die Hälfte aller Punkte hängt an einem einzigen Knochen).

### 2.3 Nur rechnen, was man sieht (`core/material.ts`)
- **Goldkante:** Im Spiel zeichnet sie auf allen Stufen der Kantenpass. Der Figurenshader rechnete seine eigene trotzdem aus und nahm sie mit null mal. Jetzt steht sie nur im Shader, wo sie gebraucht wird (Standbilder und Werkstatt).
- **Schattenabfrage:** Auf Mittel empfangen Figuren keinen Schatten. Abfrage, Matrix und Durchreichung sind dort heraus, auf Hoch bleiben sie.
- **Glanzbänder und Glut** nur auf Metall und Leuchtendem. Anteil der Dreiecke mit Metall: 0 % (Verlorener, Nebelhexe) bis 67 % (Wächter), mit Glut 0 bis 40 %.

| gezählt am fertigen Shader, optimiert mit `spirv-opt` | vorher | jetzt |
|---|---|---|
| Eckpunkt, Figur: Befehle / Texturzugriffe / Ganzzahlteilungen | 291 / 12 / 8 | 166 / 3 bis 12 / 2 |
| Eckpunkt, Schatten einer Figur | 169 / 12 / 8 | 95 / 3 bis 12 / 2 |
| Eckpunkt, Rudelschatten | 206 / 20 / 8 | 120 / 8 bis 17 / 2 |
| Bildpunkt, Figur: Befehle / Ableitungen / Texturzugriffe | 1294 / 12 / 5 | 1196 / 10 / 0 |

Ein Matrixprodukt zählt hier als ein Befehl; der wahre Abstand beim Eckpunkt ist größer. Beim Bildpunkt sind alle Zweige mitgezählt (Fell, Farbsatz, Punktraster); durchlaufen wird je Bildpunkt nur ein kleiner Teil davon, der Gewinn ist dort verhältnismäßig größer.

### 2.4 Folge der Dreiecke (`core/order.ts`)
Grafikkarten merken sich die zuletzt gerechneten Eckpunkte. Die Dreiecke jedes Netzes stehen jetzt so, dass Nachbarn aufeinander folgen. Form und Punkte bleiben: Fingerabdruck aller Netze von 195 Figuren gleich, auch der Schatten- und Gruppennetze, die weiter aus der alten Folge entstehen (`madeOrder`).

| gerechnete Eckpunkte je Dreieck, Merkspeicher 16 / 32 | vorher | jetzt | kleinstmöglich |
|---|---|---|---|
| Schatten | 1,04 / 0,88 | 0,68 / 0,62 | 0,48 |
| Spielansicht | 1,50 / 1,42 | 1,36 / 1,33 | 1,31 |
| fern | 1,56 / 1,49 | 1,43 / 1,41 | 1,40 |
| voll | 1,49 / 1,41 | 1,34 / 1,31 | 1,28 |

Preis: rund 2 ms mehr Bauzeit je Modell beim Laden (alle 195 zusammen 5,0 → 5,4 s), in Schritten.

### 2.5 Kleines
- Schattennetze tragen keine Normalen mehr, der Durchgang braucht sie nicht.
- Reicht die gemeinsame Knochentextur nicht (168 Blöcke; gezählt: Zuflucht zu viert 88, dazu bis zu 15 Besucher), bekommt eine Figur eine eigene Textur. Auch die geht jetzt vor dem Bild hinüber statt mitten im Durchgang.

## 3. Vorher und nachher
Mit `e2e/bildlast.mjs`, je Bild, iPhone auf Mittel:

| | Aufrufe | Dreiecke in Tausend | Werte an die Grafik | Texturwechsel | abweichende Bildpunkte |
|---|---|---|---|---|---|
| Zuflucht | 61 → 61 | 151 → 151 | 213 → 200 | gleich | 1, um eine Stufe |
| Wald, ruhig | 30 → 30 | 95 → 95 | gleich | 80 → 78 | 0 |
| Gefecht zu viert | 88,7 → 88,6 | 228 → 231 | 564 → 534 | 104 → 102 | 0,22 % |
| Boss Wald | 76,7 → 75,7 | 231 → 227 | 458 → 432 | 94 → 92 | 0,94 % |
| Boss Valtheris | 77,5 → 76,6 | 224 → 220 | 441 → 418 | 85 → 83 | 1,64 % |
| Boss Heiligtum | 71,7 → 70,8 | 178 → 173 | 431 → 403 | 88 → 84 | 1,42 % |
| Boss Aschelande | 69,7 → 68,9 | 170 → 168 | 431 → 409 | 90 → 88 | 1,17 % |
| Boss Zitadelle | 71,7 → 70,7 | 205 → 199 | 450 → 425 | 86 → 84 | 0,87 % |
| Film „Die Laterne“ | 96 → 96 | 170 → 170 | gleich | gleich | 24 Punkte, 3 davon sichtbar |

**Woher die Abweichungen kommen.** Alle Szenen zu viert habe ich vergrößert angesehen: Es ist überall das verschwundene Pünktchenraster aus 2.1 (Boss und eine zweite Figur). Vor dieser einen Änderung wichen Gefecht und Boss Wald um 13 und 22 Punkte ab, reine Rundung an Kanten. Zusätzlich verglichen: iPhone auf Hoch, PC auf Mittel und Hoch (Zuflucht, Gefecht, Boss Wald), dasselbe Bild.

**Falscher Alarm beim Holzschild:** Auf Hoch fehlten in manchen Aufnahmen der Zuflucht die Fotos auf dem Schild. Das Werkzeug nimmt auf, bevor `schild.webp` geladen ist. Wartet man vier Sekunden, sind sie in beiden Ständen da, und es weicht ein Bildpunkt ab.

**Im Gefecht nicht weniger Aufrufe und etwas mehr Dreiecke und Hochladen:** Das Zählfenster ist eine halbe Sekunde lang. Weil die Überblendung frei ist, finden darin jetzt Netzwechsel statt, die vorher hängen blieben. Über 20 s gezählt siehe 2.1.

**Rechenzeit:** Haltung und Stoff, 30 Figuren, abwechselnd je dreimal gemessen: 0,85 bis 0,87 ms vorher, 0,85 bis 0,88 ms jetzt (Mitte), also unverändert; die Summe aller Knochenlagen stimmt auf die letzte Stelle überein. Die Einsparung liegt bei der Grafikkarte und bei Safaris Grafikschicht, beide misst dieser Rechner nicht.

**Prüfungen:** `npx tsc --noEmit` sauber; `figures.*`, `modelle.*`, `render.*`, `film.*`: 145 Dateien, 4132 Tests bestanden. Neu: `figures.reihenfolge.test.ts`, je ein Fall in `render.stage` und `render.frame`. Angepasst ohne neue Grenzen: `figures.build` gibt der nachgebauten Vorlage den Vermerk der alten Dreiecksfolge mit, `figures.griff.kit` liest in dieser Folge.

## 4. Geprüft und gelassen
- **Tote Knochen.** Gezählt über 195 Figuren: 9437 Knochen, davon 6118 an einem Netz; 1996 der übrigen gehören zu Ketten ohne Netz. Spitzenreiter: Lichthüter 66 von 118 tote Kettenknochen, Orakel 62 von 136, Frostpflegerin 36 von 129. Gerechnet werden diese Ketten schon heute nicht (`anim/worn.ts`), auch nicht mitgeführt. Es bleiben ihre Matrizen und ihr Platz in der Textur: alle Matrizen zusammen sind 2,7 % der Figurenrechnung, die toten davon rund 5 µs je Bild im ganzen Gefecht, dazu grob ein Drittel von 70 KB Hochladen. Dafür müsste jedes Netz andere Knochennummern tragen als Skelett, Bewegungen, Film und rund dreißig Prüfungen, und ein übersehenes Netz stünde als Klumpen im Bild. Das steht in keinem Verhältnis.
- **Gleiche Gegner in einem Aufruf** (Hauptbild). Würde von rund 23 Aufrufen etwa zehn sparen. Farben, Blitz, Umriss, Uhr und Farbsatz sind je Figur verschieden und müssten aus einer Textur je Bildpunkt gelesen werden: Rechenzeit gespart, Grafikzeit bezahlt. Im Schatten, wo es keine Farben gibt, ist es längst so.
- **Kleinere Zahlenformate für Normalen, Farben und Gewichte.** 72 → 56 Byte je Punkt, also gut ein Fünftel weniger Netzspeicher (im Wald rund 8 MB). Rundet aber Normalen und Farben, aus denen Lichtkanten entstehen, und macht die Netze für alles, was sie auf dem Hauptprozessor liest, unhandlicher. Bandbreite ist nicht der Engpass. Bei Speichernot der nächste Kandidat.
- **Haltung seltener rechnen.** Geschieht schon, wo es niemand sieht: außerhalb des Bildes jedes vierte Bild, jenseits von 20 m jedes zweite, bei 120 Hz in der hinteren Reihe. Mehr sähe man.
- **Neuanlagen je Bild.** V8 legt im Gefecht 140 KB je Bild an, fast alles einzelne Kommazahlen beim Funktionsaufruf (`weaponOut`, `solveArm`). Safaris JavaScript speichert Kommazahlen ohne eigenes Objekt, dort fällt das weg.
- **Neue Figur:** 0,1 bis 0,4 ms einschließlich erstem Bild, kein Ruckler.
- **Zustände je Figur:** Lage, Blickmatrix, Normalenmatrix und Knochenplatz sind je Figur nötig, dazu die Uhr. Alles andere geht nur bei Änderung hinüber.

## 5. Quellen
- three.js r188 in `node_modules`: `WebGLTextures.updateTexture`, `WebGLAttributes`, `ShaderChunk/skinning_*` (gelesen).
- [WWDC20 10632, Optimize Metal Performance for Apple silicon](https://developer.apple.com/videos/play/wwdc2020/10632/) (Abschrift): Eckpunkte laufen gleichzeitig mit den Bildpunkten des vorigen Durchgangs, ihre Kosten verschwinden oft dahinter. Darum ist der Gewinn bei Eckpunkten vor allem Wärme und Luft im Schattendurchgang, nicht Bildrate.
- [meshoptimizer](https://github.com/zeux/meshoptimizer/blob/master/README.md) (gelesen): Dreiecksfolge lohnt auf allen Grafikkarten, ein fester Merkspeicher von 16 ist die empfohlene Annahme, auch Schattennetze sollen geordnet werden. Umordnen gegen Überdeckung bringt auf Apple nichts, darum unterlassen. Das Verfahren selbst stammt aus Sander, Nehab, Barczak 2007; die Arbeit war von hier nicht erreichbar.
- ANGLE in WebKit, `main` am 29.12. ([DisplayMtl.mm](https://github.com/WebKit/WebKit/blob/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/DisplayMtl.mm), [TextureMtl.mm](https://github.com/WebKit/WebKit/blob/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/TextureMtl.mm), gelesen): siehe unten.

## Für andere Bereiche
- **Zusammenführen mit L1:** In `figures/core/material.ts` kollidiert die letzte Zeile von `createFigureMaterial`. Beides gehört hinein: `return { material, u, kit, cut(on) { if (on !== cut) { cut = on; setTurn(material, on ? TURN.cut : TURN.whole); material.needsUpdate = true; } } };`
- **L1, `e2e/bildlast.mjs`:** vor der Aufnahme der Zuflucht auf nachgeladene Bilder warten, sonst fehlt zufällig die Schrift auf dem Holzschild.
- **Texturen überschreiben, die gerade gezeichnet werden (L1, L3, Verdacht 7 der Apple-Liste):** ANGLE kann dabei auf die Grafikkarte warten (`Texture::replaceRegion` → `waitUntilCompleted`). In WebKits Fassung ist das ausgeschaltet: `alwaysPreferStagedTextureUploads` steht fest auf `true`, jede Übertragung geht über einen Zwischenpuffer. Drei Texturen im Wechsel brauchen wir also nicht. Dafür legt **jeder** Aufruf einen neuen Puffer an: Zahl der Übertragungen senken, nicht ihre Größe. Ob das ausgelieferte Safari genau diesen Stand hat, ist nicht belegt.
- **Dieselbe Stelle:** Der Zwischenpuffer wird vor den laufenden Durchgang gelegt, solange dieser die Textur noch nicht benutzt hat. Unterbrochen wird der Durchgang nur, wenn sie darin schon vorkam.
- **L1, Schattenabfrage:** Wer auf Mittel keinen Schatten empfängt, trägt die Abfrage trotzdem im Shader. `#undef USE_SHADOWMAP` am Anfang beider Texte nimmt sie samt Durchreichung heraus, das Bild bleibt gleich.
- **L3:** `core/order.ts` arbeitet mit jedem Dreiecksindex, auch für Requisiten und Bewuchs.
- Geändert außerhalb des Bereichs: `src/render/stage.ts` und `guests.ts` (Netz der Gruppe über `lend`), `src/render/warm.ts` (Träger mit Knochentextur in einer Zeile), `src/render/style/engraving.ts` (eine Zeile im unbenutzten `outlineMaterial`).

## Für den Lead
- **Haar und Bärte, die nicht schwingen**, weil in der Modelldatei nichts an ihrer Kette hängt: `chain_father`, `npc_arnulf` (Bart), `cap_watcher`, `cap_banner`, `cap_ferryman`, `sol_drum`, `forge_warden`, `wreck_bosun`, `fleet_captain` (Zopf), `drowned` (Tang), `ember_fiend`, `hollow_stag` (Mähne, Bart, Behang), `lodge_warden` (Schweif), `drowned_oracle` und `mirror_image` (langes Haar). Insgesamt haben 55 von 127 Figuren mit Ketten im Bauplan keine einzige, die am Netz noch etwas bewegt, etwa Lichthüter, Kettenmarschall und Finsternisherz. Die Ketten stehen bereit; es fehlt nur die Bindung in der Datei. Ob das im Spielbild auffällt, ist nicht angesehen.
- Der Griffprüfung (`figures.griff.kit.ts`) fehlt Auflösung: Sie tastet Waffen in Baufolge ab und behält je 2,5 cm den ersten Punkt. In anderer Folge meldet sie beim Stab `w_soulstaff_wreath` im Sturz 12,5 cm im Leib statt unter 10. Die Haltung ist dieselbe wie in Fassung 80. Sie liest weiter in Baufolge; der Stab verdient einen Blick.

## Am Gerät
Zu viert ein Gefecht im Wald, `?messen`, je fünf Minuten Fassung 80 und dieser Stand, Gerät dazwischen abkühlen lassen: Bildtakt, Rechenzeit und ob die Schärfe gesenkt wird. Dabei den Boss ansehen: Er darf an Fell und Geweih kein Pünktchenraster zeigen.
