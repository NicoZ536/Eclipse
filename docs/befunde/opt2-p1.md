# Optimierung, Runde 2, P1: Grafikchip und Bildtakt

Zweig `claude/leistung-p1`. Ausgangsstand für alle Vergleiche: `d42422b1` (Fassung 85). **Auf einem echten iPhone ist nichts gemessen.** Zahlen sind gezählt oder gerechnet; was Safari daraus macht, ist im Quelltext von WebKit und ANGLE (Hauptzweig, gelesen am 30.12.2026) nachgelesen.

## Kurzfassung
1. **Ruckler beim ersten Auftreten:** Mitten im Spiel legte Metal je Gebiet noch 1 bis 5 neue Zeichenzustände an, obwohl alle Schattierer längst übersetzt waren; jetzt sind es 0 in allen dreizehn Messläufen.
2. **Schwere Kämpfe auf warmem Gerät:** Der Schärferegler vergaß nach jedem Kampf alles und ließ den nächsten wieder stocken; im gerechneten 20-Minuten-Lauf sinkt die holprige Zeit an einer 60-Hz-Anzeige je nach Last um 44 bis 74 % (bei 120 Hz um 11 bis 62 %), die mittlere Schärfe um höchstens 3 von 100 Punkten.
3. **Zusammensetzen der Seite:** Safari behandelte die Leinwand als durchscheinend und mischte in jedem Bild den ganzen Schirm mit der leeren Seite dahinter; sie ist jetzt undurchsichtig.
4. **Das Bild ist gleich:** 19 von 19 verglichenen Szenen sind Bildpunkt für Bildpunkt unverändert, in der Zuflucht und allen elf Gebieten.
5. **Neu ist eine Messung fürs Gerät:** `?messen` hat den Knopf „Grafikprobe“, der in 30 Sekunden zeigt, was Schatten, Leuchthof, Figuren und Bildpunkte auf dem iPhone wirklich kosten; davon hängt ab, was sich als Nächstes lohnt.

## Vorher und nachher
**Neue Zeichenzustände mitten im Spiel** (`node e2e/umlauf.mjs --shader`: je Gebiet alle Gegner, der Boss mit allen Phasen, alle Fähigkeiten aller Klassen; iPhone, Mittel)

| Gebiet | vorher | nachher |
|---|---|---|
| Wälder | 4 bis 5 (zwei Läufe) | 0 |
| Valtheris | 5 | 0 |
| Heiligtum | 3 | 0 |
| Aschelande | 1 | 0 |
| Zitadelle | 4 | 0 |
| Frostkrone | 1 | 0 |
| Lichtsand | 5 | 0 |
| Himmelskette, Nebelmeer, Unterstadt | nicht gemessen | 0 |
| Wälder auf Hoch, Aschelande auf Niedrig | nicht gemessen | 0 |
| drei ganze Aufträge samt Fenstern | nicht gemessen | 0 (dazu 5 in sofort gestarteten Filmen, siehe Offen) |

**Zwanzig Minuten auf einem Telefon, das warm wird** (gerechnet, `tests/render.heat.test.ts`: Grafikzeit steigt binnen zehn Minuten um 35 %, Kampf und Ruhe im Wechsel, Mittel über drei Kampflängen und drei Zufallsfolgen). „Holprig“ sind Sekunden mit weniger als 55 Bildern.

| Grafikzeit Ruhe / Kampf, kaltes Gerät | holprig, 60 Hz | holprig, 120 Hz | mittlere Schärfe, 60 Hz |
|---|---|---|---|
| 6 / 10 ms | 0 → 0 s | 0 → 0 s | 1,00 → 1,00 |
| 7 / 12 ms | 317 → 96 s | 262 → 234 s | 1,00 → 0,98 |
| 7 / 13 ms | 95 → 49 s | 86 → 38 s | 0,98 → 0,97 |
| 8 / 14 ms | 129 → 68 s | 144 → 55 s | 0,95 → 0,94 |
| 8 / 15 ms | 399 → 103 s | 310 → 193 s | 0,94 → 0,91 |
| 9 / 16 ms | 160 → 74 s | 179 → 68 s | 0,90 → 0,89 |
| 12 / 14 ms | 292 → 133 s | 343 → 246 s | 0,94 → 0,93 |
| 13 / 14,5 ms | 173 → 97 s | 177 → 77 s | 0,92 → 0,91 |
| 10 / 18 ms | 451 → 427 s | 461 → 420 s | 0,91 → 0,91 |

Die letzte Zeile ist nicht zu retten: Warm braucht der Kampf 24 ms, und die kleinste erlaubte Schärfe (drei Viertel) spart davon zu wenig. Das Modell ist eine Annahme über das Gerät. Es zeigt, wie der Regler sich verhält, nicht wie viele Bilder das iPhone schafft.

**Arbeit je Bild** (`e2e/bildlast.mjs`): Durchgänge, Zeichenaufrufe, Dreiecke und Speicherverkehr sind unverändert; `wartet` bleibt überall 0.

## Rangliste und Ergebnis
| | Ansatzpunkt | Befund | Ergebnis |
|---|---|---|---|
| 1 | Zeichenzustände | Metal braucht je Verbindung aus Programm, Feldern des Netzes, Mischart und Ziel einen eigenen Zustand. ANGLE legt ihn beim ersten Zeichnen an und wartet darauf (`PipelineCache::getRenderPipeline`). Die Vertreter beim Vorwärmen trugen andere Felder als die echten Netze: Den Weltdingen fehlten die der Detailstufen, der Rudelschatten hatte Knochennummern als Kommazahl statt als Byte. | Vertreter angeglichen (`geo/primer.ts`, `sightContour.ts`, `figures/core/herd.ts`), Test wacht darüber |
| 2 | Schärferegler | siehe unten | `quality.ts` |
| 3 | Leinwand | WebKit meldet sie nur mit `alpha: false` als undurchsichtig (`RemoteGraphicsContextGLProxyCocoa.mm`). Three.js fordert immer `alpha: true`. Beim Löschen und Zeichnen kostet das unter Metal nichts: Gelöscht wird weiter am Anfang des Durchgangs, nur der Alphakanal bleibt vom Schreiben ausgenommen. | `solidContext` in `core/context.ts` |
| 4 | Fehlende Gerätezahlen | Alle Runden bisher mussten schätzen, wo die Grafikzeit bleibt. | Grafikprobe (`render/trial.ts`, `app/messen.ts`) |

Betroffen von Punkt 1 waren gerade die auffälligen Augenblicke: der erste Schritt hinter einen Baum (Kontur des Sichtfensters, zwei Zustände auf einmal), die ersten beiden gleichen Gegner nebeneinander und Dinge, die sich einzeln zeichnen.

### Was der Regler jetzt anders macht
- **Kampf und Ruhe haben getrennte Gedächtnisse.** Nach dem Kampf gilt wieder, was davor galt; seine Dauer zählt nicht auf die Wartezeiten der Ruhe. Vorher löschte jedes Kampfende alles, und ein Gerät, das schon in Ruhe an der Grenze lief, pendelte nach jedem Kampf.
- **Der zweite schwere Kampf einer Karte** senkt nach einer schlechten Sekunde statt nach vieren und gleich auf den Faktor, der zuletzt reichte. Die Ruhe dazwischen bleibt bei voller Schärfe.
- **Knapp daneben zählt:** 50 bis 55 Bilder im Kampf führen nach vier Sekunden zu einem Versuch statt nach zehn, und eine flüssige Sekunde dazwischen setzt den Zähler nicht mehr auf null.
- **Behobener Fehler:** Meldet Safari das Warten auf die Grafikeinheit als Rechenzeit, hob der Regler die Schärfe unter Überlast an, bevor sein fälliger Senkversuch lief, und pendelte danach.
- Unverändert: höchstens drei Schritte, nie unter drei Viertel, bei genug Luft gar keine Änderung. Alle 65 bisherigen Prüfungen und die 1728 Fälle von `TAKT=1` bestehen ohne Anpassung.

## Bildvergleich
Gegen `d42422b1`, Punkt für Punkt, fester Startwert, angehaltene Zeit (`e2e/bildlast.mjs`). Weil nichts abweicht, gab es nichts zu vergrößern.

| Was | Ergebnis |
|---|---|
| iPhone quer, Mittel: Zuflucht, Wald in Ruhe, Lauf durch den Wald, Gefecht zu viert, Bosse in Wäldern, Valtheris, Heiligtum, Aschelande, Zitadelle, Film „Die Laterne“ | 10 von 10 gleich |
| iPhone quer, Mittel: Bosse in Frostkrone, Lichtsand, Himmelskette, Nebelmeer, Unterstadt, Land im Morgen | 6 von 6 gleich |
| 1920 × 1080, Hoch: Zuflucht, Wald, Gefecht | 3 von 3 gleich |

Nicht verglichen: Hochformat, Hoch auf dem iPhone, Niedrig. Die Änderungen hängen dort an denselben Stellen. Ein weicheres Bild kann es nur geben, wo der Schärferegler wegen Überlast senkt, wie bisher.

## Prüfungen
Typprüfung sauber. Volle Testsuite: 13.947 bestanden, 8 ausgelassen (schon vorher so angelegt), keiner fehlgeschlagen. Neu: `tests/render.heat.test.ts`, je zwei Fälle in `render.warm` und `app.messen`. Kein bestehender Test wurde geändert, keine Grenze angehoben.

## Geprüft und nicht geändert
- **Kantenglättung ohne Zwischenspeichern der Einzelwerte:** Der größte Posten im Speicherverkehr (42 von 78 MB je Bild geschrieben, danach noch einmal gelesen). Metal könnte im Durchgang auflösen, doch die nötige Erweiterung `EXT_multisampled_render_to_texture` hat ANGLE, WebKit reicht sie nicht an Webseiten weiter (Liste in `WebGL2RenderingContext.cpp`). Auch die eingebaute Glättung der Leinwand löst getrennt auf.
- **Halb so breites Farbformat (11/11/10 Bit) für die Szene:** Sparte grob ein Fünftel des Verkehrs, rundet aber auf 1,5 % je Stufe und hat kein Alpha, an dem Rauch, Funken und Sichtfenster ihre Kennung tragen. Streifen in Nebel und Nacht wären zu erwarten. Nicht gebaut.
- **Schattierer:** Boden 1509, Welt 1098, Figuren 1201 Rechenbefehle über alle Zweige (Wald). Kein Posten ragt heraus; das bestätigt den Befund der ersten Runde.
- **Rechenzeit des Zeichnens:** 1,4 ms je Bild im Gefecht zu viert (Prüfrechner, Mitte), verteilt auf viele kleine Posten; der größte in Three.js ist `setProgram` mit 0,15 ms.
- **Schildbild (14 MB samt Verkleinerungen):** Im Spielbild reicht eine viel kleinere Stufe. Die volle müsste dann aber beim Herantreten auf die Grafikkarte, rund 10 MB auf einen Schlag, und das wäre genau die Art Ruckler, die Punkt 1 beseitigt. Der Speicher ist nicht der Engpass, darum bleibt es beim Laden mit der Karte.
- **Böden der späteren Gebiete:** Die Bodentextur hält immer alle 16 Schichten (rund 21 MB), auch wo nur elf gebraucht werden. Bedarfsweises Anlegen sparte rund 7 MB, müsste beim ersten späteren Gebiet aber alle Schichten neu backen. Für das Laden (P3) abzuwägen.
- **Vorsorglich weniger Schärfe gleich zu Kampfbeginn:** nähme auch die eine holprige Sekunde weg, machte aber leichte Kämpfe grundlos weicher.
- **Oberfläche über dem Spielbild:** keine Unschärfefilter und keine Mischarten im CSS, nichts zu holen.

## Offen
- Wie lange ein Zeichenzustand auf dem iPhone braucht, ist nicht bekannt, nur dass ANGLE darauf wartet.
- Filme, die ohne Vorbau sofort starten, übersetzen beim Aufbau noch (fünf Zustände im Messlauf). Im Spiel werden sie vorgebaut; ob das immer rechtzeitig fertig ist, habe ich nicht geprüft.
- Mit 120 Hz bleibt ein Rest: Kommt weniger als jedes siebte Bild zu spät, wertet der Regler das als Ruckler und nicht als Last.
- Was die Punkte 1 und 3 am Gerät bringen, zeigt erst die Messung unten.

## Messanleitung am Gerät
Stromsparmodus aus, Helligkeit fest, Gerät abgekühlt, nicht am Ladekabel. Adresse mit `?messen` öffnen.
1. **Grafikprobe, kalt:** eine Mission im Wald beginnen, an einer Stelle ohne Gegner stehen bleiben, „Grafikprobe“ antippen und rund 30 Sekunden nichts tun, bis „Probe fertig“ dasteht.
2. **Dauerlauf:** 15 bis 20 Minuten spielen, darin mindestens vier große Kämpfe auf derselben Karte.
3. **Grafikprobe, warm:** noch einmal wie unter 1.
4. „Bericht kopieren“ antippen und den Text schicken. Er enthält keine Namen und kein Konto.

So liest man ihn:
- „halb so viele Bildpunkte“ spart viel: Es liegt an den Bildpunkten, also Schattierer und Glättung. Spart es wenig: Eckpunkte, Durchgänge oder der Weg durch Safari.
- „leere Szene“ braucht schon mehrere ms: Das ist der Grundaufwand von Safari samt Nachbearbeitung; an der Welt weiter zu sparen, hilft dann kaum.
- Warm deutlich länger als kalt: Das Gerät drosselt. Dann zählt jede eingesparte Arbeit doppelt.
- „Hänger“ mit kleiner Rechenzeit in „Teile“: Der Grafikprozess hat gewartet. Beim ersten Gegner einer Art sollte das nicht mehr vorkommen.

## Werkzeuge
- `node e2e/umlauf.mjs --shader [--regionen woods] [--q high]`: neue Schattierer und neue Zeichenzustände mitten im Spiel, mit Netz und Unterschied. Mit `--laeufe 3 --sek 45` in ganzen Aufträgen. Eine Region dauert rund eine Minute.
- `node e2e/messblatt.mjs bild.png --probe`: prüft Messblatt und Grafikprobe im gebauten Spiel.
- `e2e/bildlast.mjs` wartet jetzt auf das Bild des Holzschilds (vorher Fehlalarm in der Zuflucht) und nennt mit `zeig` die größten Texturen.

## Für andere Bereiche
- **P2:** `src/render/figures/core/herd.ts` hat eine geänderte Zeile (Vertreter des Rudelschattens). Neue Netzfelder bei Figuren oder Dingen gehören auch in ihre Vertreter; `tests/render.warm.test.ts` schlägt sonst an.
- **P2 und P3:** Im Gefecht laufen noch Modelle durch `readTriangles`, `decodeSteps` und `pointNormals` (`imported/format.ts`), allein die ersten beiden 0,15 ms je Bild im Mittel, also nachgeladene Netze mitten im Kampf (Entwicklungsseite, `dev/profil.mjs`).
- **P3:** Böden der späteren Gebiete, siehe oben.

## Quellen
WebKit (`main`): `WebGL2RenderingContext.cpp`, `GraphicsContextGLCocoa.mm`, `RemoteGraphicsContextGLProxyCocoa.mm`; ANGLE darin: `mtl_pipeline_cache.mm`, `mtl_state_cache.h`, `ContextMtl.mm`, `FrameBufferMtl.mm`, `ProgramExecutableMtl.mm`, `VertexArrayMtl.mm`, `IOSurfaceSurfaceMtl.mm`. Three.js r188 in `node_modules`: `WebGLRenderer.js`. Welchen Stand das iPhone des Auftraggebers trägt, ist nicht bekannt.
