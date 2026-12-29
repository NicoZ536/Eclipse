# Optimierung L1: Bildaufbau

Zweig `claude/opt-bild`. Ausgangsstand für alle Vergleiche: `d013a777` (Fassung 80 samt Nachträgen).

## Messwerkzeug für alle Bereiche: `e2e/bildlast.mjs`

```
node e2e/bildlast.mjs auf /tmp/vorher                      # neun Szenen, iPhone quer auf Mittel: Bild (.png) und Zahlen (.json)
node e2e/bildlast.mjs auf /tmp/nachher                     # nach der Änderung
node e2e/bildlast.mjs gegen /tmp/vorher /tmp/nachher       # Bildpunkt für Bildpunkt und Zahl für Zahl; Differenzbilder in /tmp/nachher/unterschied
node e2e/bildlast.mjs zeig /tmp/nachher gefecht            # Durchgänge, Hochladen und Programme einer Szene
```

- Szenen (`--szenen`): `hub` (Zuflucht), `woods`, `gefecht` (vier Helden, 22 Gegner), `boss:woods`, `boss:valtheris`, `boss:sanctum`, `boss:ashlands`, `boss:citadel` (jedes andere Gebiet geht auch), `film` („Die Laterne“).
- Geräte: `--geraet iphone` (852x393, Dichte 3, als iPhone 15 Pro erkannt) oder `pc` (1920x1080); `--q medium|high`; `--alle` nimmt beide Geräte in beiden Stufen. Für die Abnahme `--alle`, unterwegs genügt der Standard.
- Anderer Stand: `git worktree add ../alt <stand> && ln -s $PWD/node_modules ../alt/node_modules`, dann `--baum ../alt`.
- Nur Zahlen: `--nur zahl`. Quelltexte der benutzten Shader: `--shader`.
- Dauer: rund dreieinhalb Minuten für alle neun Szenen, eine Szene unter einer Minute. Höchstens zwei Läufe zugleich.
- Wiederholbar: Zwei Läufe desselben Standes waren in allen neun Szenen bildgleich, und alle Zahlen stimmten überein.
- Gezählt wird Arbeit, keine Zeit. „Laden“ und „speichern“ sind gerechnet, wie ein kachelnder Grafikchip arbeitet: Was zu Beginn eines Durchgangs nicht gelöscht ist, wird geladen, was danach nicht verworfen ist, gespeichert.
- Spalte `mittenImDurchgang` beim Hochladen: Dieser Puffer geht erst hinüber, während schon gezeichnet wird. Das kann den Durchgang unterbrechen. Vorher hochladen, siehe `src/render/core/uploads.ts`.

## Kurz
- **Weniger Speicherverkehr:** Je Bild entfallen auf dem iPhone rechnerisch 27,5 MB, die der Grafikchip nur lud, um sie sofort zu überschreiben, von zusammen 105 MB. Bei 60 Bildern sind das 1,6 GB je Sekunde. Ursache waren zwei Durchgänge, die ihr Ziel nicht löschten.
- **Hinter Fenstern ruht die Welt:** Tasche, Held, Karte, Läden und alle anderen Fenster füllen das Telefon lückenlos. Die Welt dahinter wurde trotzdem 60-mal je Sekunde voll gezeichnet, jetzt noch einmal je Sekunde.
- **Im Kampf 60 Bilder auf dem Telefon**, auch wenn die Anzeige 120 könnte. Betroffen ist nur, wer in Safari 120 eigens eingeschaltet hat.
- **`discard` in deckenden Netzen**, der erste Kandidat der Notizen, war schon erledigt. Berichtigt ist nur die Reihenfolge.
- **30 Bilder nach wildem Kampf:** Das Spiel begrenzt an einer 60-Hz-Anzeige nie selbst auf 30. Einrasten kann es trotzdem, siehe „Die 30 Bilder“. Am Gerät ist das nicht belegt.
- Nichts davon ist auf einem iPhone gemessen. Alle Zahlen sind gezählte oder gerechnete Arbeit.

## Rangliste und Ergebnis
| | Ansatzpunkt | Befund | Ergebnis |
|---|---|---|---|
| 1 | Laden und Speichern der Puffer | Das Auflösen der Kantenglättung ist auf Metal ein eigener Durchgang, der Farbe, Tiefe und Stencil seines Ziels erst lädt. Auch die Leinwand wurde vor dem Schlussbild geladen. | gelöscht statt geladen (`core/context.ts`, `post.ts`) |
| 2 | Bilder, die niemand sieht | Welt hinter bildschirmfüllenden Fenstern | ruht (`Renderer.cover`, `UI.look`) |
| 3 | Bildtakt | Auf 120-Hz-Anzeigen kämpfte das Telefon mit bis zu 120 Bildern, bis es nicht mehr ging | im Kampf 60 (`pacing.ts`, `thrifty`) |
| 4 | `flat`-Werte in den Effekt-Shadern | WebGL nimmt den letzten Eckpunkt, Metal nur den ersten: ANGLE baut dafür eigene Indexlisten in einem Rechendurchgang | auf den ersten Eckpunkt gestellt (`core/context.ts`) |
| 5 | Turmlicht im Weltshader | nur im Lichtsand gebraucht, stand aber überall in jedem Welt- und Bodenshader | nur noch dort. Welt 1530 → 1257 Befehle und 12 → 9 Texturzugriffe, Boden 1957 → 1685 und 30 → 27, jeweils über alle Zweige gezählt |
| 6 | Reihenfolge | Sterbende und überblendende Figuren (mit `discard`) standen zwischen heilen | kommen nach den heilen (`core/order.ts`) |

## Geprüft und nicht geändert
- **`discard`:** In heilen Figuren und Dingen kommt es nicht vor. Es steht nur in Fassungen zum Auflösen, im offenen Sichtfenster, im Wassersaum und in Effekten.
- **Mehrfachabtastung verwerfen:** Three.js verwirft sie nur auf Oculus-Browsern. Auf dem iPhone hülfe es auch von Hand nicht: ANGLE liest beim Auflösen die gespeicherten Einzelwerte, sie müssen also in den Speicher.
- **Stencil verwerfen:** ANGLE verwirft ihn bei gemeinsamer Tiefe nicht allein, und je nach Fassung gälte danach auch die Tiefe als leer. Daraus entsteht die Kontur. Zu gefährlich für rechnerisch 7 MB je Bild.
- **Halbe Genauigkeit (`mediump`):** ANGLE gibt auf Metal keinen `half`-Typ aus. Auf dem iPhone brächte es nichts.
- **Hochladen von Texturen:** ANGLE kopiert über einen Zwischenpuffer und wartet nicht auf die Grafikeinheit. Der Durchgang bricht nur ab, wenn die Textur in diesem Bild schon benutzt wurde. Unsere Listen gehen vorher hinüber (`core/uploads.ts`).
- **Leuchthof:** Neun kleine Durchgänge schreiben zusammen 4,3 MB. Weniger Stufen änderten das Bild.
- **Schattenkarte zwischenspeichern:** Die Kamera bewegt sich im Spiel fast immer, die Karte müsste dann doch neu entstehen. Ein Durchgang hat 4 bis 18 Aufrufe.
- **Aufgeschnittene Dinge und Wassersaum hinter die Figuren stellen:** versucht und zurückgenommen. Durch Geister wäre danach anderes zu sehen, in `boss:woods` wichen 146 Punkte ab.
- **Schärfe nach gemessener Grafikzeit vorsorglich senken:** nicht gebaut. Safari bietet nur die Zeit bis zur Fertigmeldung, und die wächst auch, wenn die Grafikeinheit bei wenig Last heruntertaktet. Der Regler senkte dann ohne Not die Schärfe. Erst die Messung unten zeigt, ob das Signal taugt.

## Die 30 Bilder
- **Begrenzt das Spiel selbst?** Nein, jedenfalls nicht an einer 60-Hz-Anzeige. `Pacer` teilt nur Anzeigen über 60 Hz und nie unter rund 58 Bilder. Bei einem Takt von 30 zeichnet er jeden davon.
- **Begrenzt Safari?** Im Stromsparmodus halbiert WebKit den Takt, bei 60 also auf 30. Für Hitze gibt es denselben Schritt, er hängt aber an `RespondToThermalPressureAggressively`, und das ist im Quelltext ab Werk aus. Ob Safari es auf dem iPhone einschaltet, steht dort nicht.
- **Kann es einrasten?** Im Modell ja. Schafft die Grafikeinheit im Kampf keine 60, fällt das Bild auf 30 und sie hat Pausen. Taktet sie daraufhin herunter, reicht der niedrige Takt auch nach dem Kampf nicht mehr für 60, sie bleibt aber zu wenig ausgelastet, um wieder hochzutakten. Mit 9 ms Ruhelast: vorher 60 Bilder, danach ohne Regler dauerhaft 30. Der vorhandene Regler (kurzer Versuch mit weniger Bildpunkten gleich nach dem Kampf) löst das in den meisten gerechneten Fällen. In einzelnen blieb es bei 30, dort aber auch ohne Kampf davor.
- Das Modell nimmt an, wie iOS taktet. Weniger Arbeit je Bild, also alles oben, macht das Einrasten in jedem Fall unwahrscheinlicher.
