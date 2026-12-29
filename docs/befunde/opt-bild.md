# Optimierung L1: Bildaufbau

Zweig `claude/opt-bild`. Ausgangsstand für alle Vergleiche: `d013a777` (Fassung 80 samt Nachträgen).

## Messwerkzeug für alle Bereiche: `e2e/bildlast.mjs`

```
node e2e/bildlast.mjs auf /tmp/vorher                      # zehn Szenen, iPhone quer auf Mittel: Bild (.png) und Zahlen (.json)
node e2e/bildlast.mjs auf /tmp/nachher                     # nach der Änderung
node e2e/bildlast.mjs gegen /tmp/vorher /tmp/nachher       # Bildpunkt für Bildpunkt und Zahl für Zahl; Differenzbilder in /tmp/nachher/unterschied
node e2e/bildlast.mjs zeig /tmp/nachher gefecht            # Durchgänge, Hochladen und Programme einer Szene
```

- Szenen (`--szenen`): `hub` (Zuflucht), `woods`, `lauf` (90 Bilder quer durch den Wald), `gefecht` (vier Helden, 22 Gegner), `boss:woods`, `boss:valtheris`, `boss:sanctum`, `boss:ashlands`, `boss:citadel` (jedes andere Gebiet geht auch), `film` („Die Laterne“).
- Geräte: `--geraet iphone` (852x393, Dichte 3, als iPhone 15 Pro erkannt) oder `pc` (1920x1080); `--q medium|high`; `--alle` nimmt beide Geräte in beiden Stufen. Für die Abnahme `--alle`, unterwegs genügt der Standard.
- Anderer Stand: `git worktree add ../alt <stand> && ln -s $PWD/node_modules ../alt/node_modules`, dann `--baum ../alt`.
- **`wartet` muss 0 bleiben:** So oft je Bild zwänge ein Hochladen den Grafikprozess von Safari, auf die Grafikeinheit zu warten.
- Nur Zahlen: `--nur zahl`. Quelltexte der benutzten Shader: `--shader`, danach zählt `node e2e/bildlast/shader.mjs <ordner> [szene]` ihre Rechenbefehle. Reihenfolge der Aufrufe: `--folge`.
- Dauer: rund vier Minuten für alle zehn Szenen, eine Szene unter einer Minute. Höchstens zwei Läufe zugleich.
- Wiederholbar: Zwei Läufe desselben Standes waren in allen neun damaligen Szenen bildgleich, und alle Zahlen stimmten überein.
- Gezählt wird Arbeit, keine Zeit. „Laden“ und „speichern“ sind gerechnet, wie ein kachelnder Grafikchip arbeitet: Was zu Beginn eines Durchgangs nicht gelöscht ist, wird geladen, was danach nicht verworfen ist, gespeichert.
- Spalte `mittenImDurchgang` beim Hochladen: Dieser Puffer geht erst hinüber, während schon gezeichnet wird. Bei Texturen, die in diesem Bild schon benutzt wurden, unterbricht das den Durchgang. Vorher hochladen, siehe `src/render/core/uploads.ts`.

## Kurz
- **Kein Warten mehr auf die Grafikeinheit:** Beim Laufen musste Safaris Grafikprozess 0,54-mal je Bild warten, bis die Grafikeinheit alles davor fertig hatte, also rund 32-mal je Sekunde. Im Kampf auf der Stelle war es 0,2-mal je Bild. Vorbereiten und Zeichnen liefen dann nacheinander statt nebeneinander. Ursache waren Indexlisten, deren Teilstücke nicht auf 4 Byte ausgerichtet waren. Jetzt kommt das in keiner Szene mehr vor.
- **Weniger Speicherverkehr:** Je Bild entfallen auf dem iPhone rechnerisch 27,5 von 105 MB, die der Grafikchip nur lud, um sie sofort zu überschreiben.
- **Hinter Fenstern ruht die Welt:** Tasche, Held, Karte, Läden und alle anderen Fenster füllen das Telefon lückenlos. Dahinter wurde trotzdem mit vollem Bildtakt gezeichnet, jetzt einmal je Sekunde.
- **120 Bilder nur mit Reserve:** Ein Telefon bleibt auch im schweren Gefecht bei 120, solange die gemessene Zeit reicht. Sonst läuft die ganze Karte gleichmäßig mit 60. Betroffen ist nur, wer in Safari 120 eigens eingeschaltet hat. Siehe „Bildtakt auf dem Telefon“.
- **Bild unverändert:** Alle Vergleiche sind bildpunktgleich (Abschnitt „Abnahme“).
- **30 Bilder nach wildem Kampf:** Das Spiel begrenzt an einer 60-Hz-Anzeige nie selbst auf 30. Einrasten kann es trotzdem, siehe „Die 30 Bilder“.
- **Nichts davon ist auf einem iPhone gemessen.** Alle Zahlen sind gezählte oder gerechnete Arbeit. Wie Safari damit umgeht, ist im Quelltext von ANGLE und WebKit (Stand 29.12.) nachgelesen. Das iPhone kann eine ältere Fassung haben.

## Rangliste und Ergebnis
| | Ansatzpunkt | Befund | Ergebnis |
|---|---|---|---|
| 1 | Hochladen von Teilstücken | Sind Anfang oder Länge nicht durch 4 Byte teilbar, schreibt ANGLE auf Apple-Chips unmittelbar in den Puffer. Es wartet dafür auf die Grafikeinheit und beendet den laufenden Durchgang. | auf das Raster erweitert (`core/context.ts`), Listen mit gerader Länge (`tileSheet.ts`, `sightCut.ts`) |
| 2 | Laden der Puffer | Das Auflösen der Kantenglättung ist auf Metal ein eigener Durchgang, der Farbe, Tiefe und Stencil seines Ziels erst lädt. Auch die Leinwand wurde vor dem Schlussbild geladen. | gelöscht statt geladen (`core/context.ts`, `post.ts`) |
| 3 | Bilder, die niemand sieht | Welt hinter bildschirmfüllenden Fenstern und hinter dem Dreh-Schild | ruht (`Renderer.cover`, `UI.look`) |
| 4 | Bildtakt | Auf 120-Hz-Anzeigen wechselte das Telefon mit jedem schweren Kampf zwischen 120 und 60 | nach Reserve, je Karte gleichmäßig (`pacing.ts`, `reserve.ts`) |
| 5 | `flat`-Werte in den Effekt-Shadern | WebGL nimmt den letzten Eckpunkt, Metal nur den ersten: ANGLE baut dafür eigene Indexlisten in einem Rechendurchgang | auf den ersten Eckpunkt gestellt (`core/context.ts`) |
| 6 | Turmlicht im Weltshader | nur in der Wüste am Leuchtturm gebraucht, stand aber überall in jedem Welt- und Bodenshader | nur noch dort. Welt 1530 → 1257 Befehle und 12 → 9 Texturzugriffe, Boden 1957 → 1685 und 30 → 27, über alle Zweige gezählt. Gerechnet wurde es auch vorher nur dort; kleiner wird vor allem, was übersetzt werden muss. |
| 7 | Goldkante im Figurenshader | für jeden Bildpunkt gerechnet, dann mit 0 malgenommen, weil die Nachbearbeitung sie zeichnet | übersprungen, 32 von 1406 Befehlen |
| 8 | Reihenfolge | Sterbende und überblendende Figuren (mit `discard`) standen zwischen heilen | kommen nach den heilen (`core/order.ts`) |

## Vorher und nachher
Je Bild, iPhone quer auf Mittel (1917x884 Bildpunkte, zweifache Kantenglättung). Vorher = `d013a777`. Durchgänge (13), Zeichenaufrufe und Dreiecke sind in allen Szenen unverändert.

| Szene | Warten auf die Grafikeinheit | Laden MB | Speichern MB (letztes Bild) | Programmwechsel | Texturwechsel | alle Aufrufe an die Grafik | Zeichenaufrufe | Dreiecke in Tausend |
|---|---|---|---|---|---|---|---|---|
| Zuflucht | 0 | 27,5 → 0 | 77,8 | 25 | 62 → 58 | 560 → 556 | 61 | 151 |
| Wald, ruhig | 0 | 27,5 → 0 | 77,8 | 19 | 80 → 74 | 341 → 333 | 30 | 95 |
| Wald, Lauf | 0,54 → 0 | 27,5 → 0 | 77,8 | 21 | 80 → 73 | 544 → 534 | 39 | 101 |
| Gefecht zu viert, 22 Gegner | 0,2 → 0 | 27,5 → 0 | 77,8 | 39 → 37 | 100 → 94 | 1104 → 1093 | 88 | 223 |
| Boss Wald | 0 | 27,5 → 0 | 77,8 | 41 → 39 | 98 → 91 | 959 → 948 | 76 | 232 |
| Boss Valtheris | 0,13 → 0 | 27,5 → 0 | 77,8 | 40 → 38 | 84 → 79 | 916 → 908 | 77 | 221 |
| Boss Heiligtum | 0,2 → 0 | 27,5 → 0 | 119,8 → 77,8 | 37 → 35 | 86 → 79 | 902 → 890 | 73 | 177 |
| Boss Aschelande | 0,07 → 0 | 27,5 → 0 | 77,8 | 40 → 38 | 88 → 81 | 903 → 891 | 69 | 168 |
| Boss Zitadelle | 0,27 → 0 | 27,5 → 0 | 77,8 | 41 → 39 | 85 → 80 | 915 → 907 | 71 | 202 |
| Film „Die Laterne“ | 0 | 27,5 → 0 | 77,8 | 13 | 25 | 420 → 424 | 96 | 170 |

Hinter einem Fenster auf dem Telefon: 1 gezeichnetes Bild je Sekunde statt des vollen Bildtakts, bei allen 16 Fenstern (`node e2e/verdeckt.mjs`).

## Abnahme
- **Bildvergleich, alle Geräte und Stufen:** neun Szenen, iPhone und 1920x1080, Mittel und Hoch: 36 von 36 bildpunktgleich (Stand `695797d1`).
- **Bildvergleich, Endstand:** zehn Szenen iPhone Mittel und vier Szenen 1920x1080 Hoch: 14 von 14 bildpunktgleich. Dazu der Boss in der Wüste am Leuchtturm, das einzige Gebiet mit Turmlicht: gleich (Stand `ad4f35cf`).
- **Erster Eckpunkt für `flat`:** Der Prüfbrowser kennt die Erweiterung nicht, der Bildvergleich sagt darüber also nichts. Geprüft ist es anders: Beginnen die Dreiecke der 17 betroffenen Netze mit einer anderen Ecke (`--ecke`), weichen 0, 1 und 10 Bildpunkte um eine Stufe ab, das ist Rundung.
- **Kontextverlust:** nach Verlust und Wiederherstellung dasselbe Bild.
- **Tests:** ganze Suite grün, 12.327 bestanden, 8 ausgelassen (schon vorher so angelegt). Typprüfung und Bau sauber.

## Geprüft und nicht geändert
- **`discard`,** der erste Kandidat der Notizen, war schon erledigt: In heilen Figuren und Dingen kommt es nicht vor. Es steht nur in Fassungen zum Auflösen, im offenen Sichtfenster, im Wassersaum und in Effekten.
- **Mehrfachabtastung verwerfen:** Three.js verwirft sie nur auf Oculus-Browsern. Auf dem iPhone hülfe es auch von Hand nicht: ANGLE liest beim Auflösen die gespeicherten Einzelwerte, sie müssen also in den Speicher.
- **Stencil verwerfen:** ANGLE verwirft ihn bei gemeinsamer Tiefe nicht allein, und je nach Fassung gälte danach auch die Tiefe als leer. Daraus entsteht die Kontur. Zu gefährlich für rechnerisch 5 MB je Bild.
- **Halbe Genauigkeit (`mediump`):** ANGLE gibt auf Metal keinen `half`-Typ aus. Auf dem iPhone brächte es nichts.
- **Hochladen von Texturen:** ANGLE kopiert über einen Zwischenpuffer und wartet nicht auf die Grafikeinheit. Der Durchgang bricht nur ab, wenn die Textur in diesem Bild schon benutzt wurde. Unsere Listen gehen vorher hinüber (`core/uploads.ts`).
- **Leuchthof:** Neun kleine Durchgänge schreiben zusammen 4,3 MB. Weniger Stufen änderten das Bild.
- **Aufrufe an die Grafik:** Im Gefecht 1.093 je Bild, davon 88 Zeichenaufrufe. Darin steckt nichts Großes mehr.
- **Schattenkarte zwischenspeichern:** Die Kamera bewegt sich im Spiel fast immer, die Karte müsste dann doch neu entstehen. Ein Durchgang hat 4 bis 18 Aufrufe.
- **Aufgeschnittene Dinge und Wassersaum hinter die Figuren stellen:** versucht und zurückgenommen. Durch Geister wäre danach anderes zu sehen, in `boss:woods` wichen 146 Punkte ab.
- **Schärfe nach gemessener Grafikzeit vorsorglich senken:** nicht gebaut. Safari bietet nur die Zeit bis zur Fertigmeldung, und die wächst auch, wenn die Grafikeinheit bei wenig Last heruntertaktet. Der Regler senkte dann ohne Not die Schärfe. Erst die Messung unten zeigt, ob das Signal taugt.

## Die 30 Bilder
- **Begrenzt das Spiel selbst?** Nein, jedenfalls nicht an einer 60-Hz-Anzeige. `Pacer` teilt nur Anzeigen über 60 Hz und nie unter rund 58 Bilder. Bei einem Takt von 30 zeichnet er jeden davon.
- **Begrenzt Safari?** Im Stromsparmodus halbiert WebKit den Takt, bei 60 also auf 30. Für Hitze gibt es denselben Schritt, er hängt aber an `RespondToThermalPressureAggressively`, und das ist im Quelltext ab Werk aus. Ob Safari es auf dem iPhone einschaltet, steht dort nicht.
- **Kann es einrasten?** Im Modell ja. Schafft die Grafikeinheit im Kampf keine 60, fällt das Bild auf 30 und sie hat Pausen. Taktet sie daraufhin herunter, reicht der niedrige Takt auch nach dem Kampf nicht mehr für 60, sie bleibt aber zu wenig ausgelastet, um wieder hochzutakten. Mit 9 ms Ruhelast: vorher 60 Bilder, danach ohne Regler dauerhaft 30. Der vorhandene Regler (kurzer Versuch mit weniger Bildpunkten gleich nach dem Kampf) löst das in den meisten gerechneten Fällen. In einzelnen blieb es bei 30, dort aber auch ohne Kampf davor.
- **Was am ehesten dahintersteckt:** das Warten aus Punkt 1. Solange die Kamera sich bewegt, addieren sich das Vorbereiten im Grafikprozess und das Zeichnen. Passt beides nur nebeneinander in 16,7 ms, fällt das Bild auf 30. Das ist ein Schluss aus dem Quelltext, kein Messwert vom Gerät.
- Das Modell zum Einrasten nimmt an, wie iOS taktet. Weniger Arbeit je Bild macht es in jedem Fall unwahrscheinlicher.

## Bildtakt auf dem Telefon
Gilt nur für Anzeigen über 60 Hz und die Einstellung „Auto“. „60“ geht immer vor.
- **Genug Reserve:** Es bleibt bei 120, auch im schweren Gefecht.
- **Zu wenig:** Braucht das mittlere Bild über acht Sekunden mehr als die halbe Taktzeit zum Rechnen (4,2 ms) oder mehr als drei Viertel zum Zeichnen (6,3 ms), oder verfehlt das Bild anhaltend den Takt, gilt 60 bis zum Ende der Karte. Beim Betreten und Verlassen eines Kampfs wechselt nichts.
- **Erwärmung:** Braucht dieselbe Art Szene nach mindestens zwei Minuten 30 % und wenigstens 0,8 ms länger zum Zeichnen als am Anfang, geht es ebenso auf 60, in der Rechnung bevor ein Bild den Takt verfehlt.
- **Zurück auf 120** nur mit der nächsten Karte. Hielt eine Mission die 120 nicht, beginnt die nächste gleich mit 60, bei wiederholtem Scheitern die nächsten zwei, vier, acht. So fällt der Wechsel nicht in jede Mission.
- **Unter 60** nur, wenn das System selbst bremst.
- Beim Zeichnen gilt drei Viertel statt der Hälfte, weil Safari nur die Fertigmeldung samt Umweg über den Grafikprozess liefert. Mit der Hälfte fiele das Bild womöglich ohne Not auf 60. Der richtige Wert zeigt sich erst am Gerät (Spalte „Grafik ms“ mit `?messen`).
- Gemessen wird einmal je Sekunde und nur, solange es über den Takt entscheidet.
- Geprüft in `tests/render.reserve.test.ts`, mit einem gerechneten Telefon.

## Der Auflösungsregler
- Unverändert ist, wie er senkt und zurückkehrt. Seine Regeln sind durch Tests festgelegt, und die Modellrechnung gab keinen Anlass, daran zu drehen.
- „Vorher verhindern“ heißt hier: weniger Arbeit je Bild (Punkte 1, 2, 5), keine Bilder, die niemand sieht (3), und ein doppelter Bildtakt nur mit Reserve (4). Das wirkt immer und ist nie zu sehen.
- Ein Regler, der nach gemessener Wärme vorsorgt, braucht ein Signal vom Gerät. Dafür schreibt das Messblatt jetzt jede Sekunde die Grafikzeit mit, nicht nur in stockenden Bildern.

## Am Gerät
Mit `?messen` öffnen, 15 bis 20 Minuten spielen, darin ein wilder Kampf und danach zwei Minuten ruhig stehen. Dann „Bericht kopieren“. Der Stromsparmodus muss aus sein. Am besten einmal mit dem alten und einmal mit dem neuen Stand, Gerät dazwischen abkühlen lassen.
1. **Bilder je Sekunde beim Laufen**, alt gegen neu: Das zeigt, was das Warten gekostet hat.
2. **30 Bilder nach dem Kampf:** Steht „Anzeige Hz“ auf 30 und „Grafik ms“ ist klein, bremst das System. Ist „Grafik ms“ höher als an derselben Stelle vor dem Kampf, taktet die Grafikeinheit niedriger, durch Wärme oder weil sie eingerastet ist. Hilft es, die Karte zu wechseln oder kurz ein Fenster zu öffnen, war es das Einrasten.
3. **Wärme im Menü:** fünf Minuten in der Tasche stehen lassen. Das Gerät sollte dabei abkühlen.

## Für andere Bereiche
- **Alle:** Wer 16-Bit- oder 8-Bit-Felder in Teilen hochlädt, braucht eine durch 4 Byte teilbare Gesamtlänge (`even` in `core/context.ts`). Anfang und Ende der Teilstücke richtet der Kontext selbst aus. Das Werkzeug zeigt Verstöße als `wartet`, der Wert muss 0 bleiben.
- **L2:** Geändert habe ich `figures/core/material.ts` (Goldkante nur bei `uCoronaK > 0`, Platz in der Zeichenreihenfolge beim Auflösen).
- **L3:** Geändert habe ich `environment/ground.ts`, `index.ts`, `liquids.ts`, `beam.ts` (Turmlicht, Schalter `dim`) und `tileSheet.ts` (gerade Länge). Im Gefecht geht je Bild eine Textur von 16 KB ganz hinüber, die das Werkzeug keinem Netz zuordnen kann. Listen von Stapeln (`_indirectTexture`) gehen selten, höchstens 0,13-mal je Bild, erst mitten im Durchgang hinüber.
- **L4:** Geändert habe ich `ui/UI.ts` (`look`, `reveal`) und `contracts/app.ts` (`cover`, freiwillig).

## Für den Lead
- Die Bildrate hat jetzt drei Einstellungen: „Auto“, „60“ und „So hoch wie möglich“. Die dritte ist für alle, die 120 auch ohne Reserve wollen. Alte Spielstände passen unverändert, ohne Angabe gilt „Auto“.
- Rauminhalt, Schatten, Leuchthof, Kantenglättung und Schärfe sind unverändert.

## Quellen
Im Quelltext gelesen, Stand 29.12.: [ANGLE](https://github.com/google/angle/tree/main/src/libANGLE/renderer/metal) (`BufferMtl.mm`, `FrameBufferMtl.mm`, `ContextMtl.mm`, `TextureMtl.mm`, `ProvokingVertexHelper.mm`, `DisplayMtl.mm`; `libANGLE/Framebuffer.cpp`), [WebKit](https://github.com/WebKit/WebKit) (`AnimationFrameRate.cpp`, `Page.cpp`, `UnifiedWebPreferences.yaml`, `WebGLRenderingContextBase.cpp`, `GraphicsContextGLCocoa.mm` und die dortige Fassung von ANGLE), three.js in `node_modules` (`WebGLTextures.js`, `WebGLRenderLists.js`). Alles andere stammt aus `leistung-notizen.md`.
