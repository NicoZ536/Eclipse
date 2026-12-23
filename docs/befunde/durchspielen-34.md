# Durchspielprüfung der Fassung 34

Geprüft am 23.12.2026 auf `origin/main` 346f0bf (Zweig `claude/eclipse-i-leistung`). Fund 1 besteht auch in 8348f33 (Fassung 36). Im Browserbild gespielt: iPhone hoch 393×852, iPhone quer 852×393, PC 1280×720, Bildqualität „Niedrig“, Software-Grafik. **Nicht geprüft:** echtes iPhone, Safari, Gamepad, Klang.

> **Nachtrag, 23.12.2026:** Fund 1 und 2 sind behoben, Fund 3 war ein Messfehler; Einzelheiten jeweils unten. Schwierigkeit: `schwierigkeit-aschelande-zitadelle.md`.

## Schwer

### 1. Aschelande: Riesenrippen versperren die Hauptstraße, der Wegweiser zeigt trotzdem hindurch
- **Startwert 276246**, Schwierigkeit Wanderer. Start am Zolltor (182/24), Pfeil und Auftrag „Löscht die Schmiedefeuer“ zeigen nach Westen zum Hof der Kalten Essen (145/32). Bei 160 bis 168/23 bis 29 liegt ein Brustkorb (`giant_ribs`, 163,6/30,4, Größe 1,78) quer über der Straße. Zwischen den Rippen sieht es offen aus, für den Helden (Radius 0,45) ist es dicht. Der Umweg führt rund um die ganze Karte: 559 m statt 37 m. Der Laufbot pendelt dort endlos, 30 Minuten ohne Ergebnis.
- **Startwert 244570**: gleicher Fehler zwischen Raum 9 (97/16) und Raum 10 (95/56), 145 m statt 39 m.
- **Häufigkeit:** 2 von 130 Karten der Aschelande; in den anderen vier Gebieten keine auf je 62 Karten.
- **Ursache:** `finalize` (`src/sim/world/gen/validate.ts`) stellt sicher, dass jeder *Raum* erreichbar ist, nicht jeder *Weg*. Auf Rundkarten genügt ihm der Umweg. Der Wegweiser (`nextRoom`, `src/sim/world/director.ts`) rechnet mit den Verbindungen, nicht mit dem Gelände.
- **Vorschlag (nicht erprobt):** in `finalize` je Verbindung den Fußweg mit und ohne Requisiten vergleichen; ist er mit Requisiten viel länger, die Requisiten auf dem Weg entfernen. Nicht selbst geändert, weil dieselbe Karte auf Server und allen Geräten aus dem Startwert entsteht: Eine Änderung muss überall zugleich ankommen.
- **Behoben:** `finalize` prüft jetzt jede Verbindung. Ist der Fußweg länger als das Anderthalbfache der Straße plus 12 m, weichen die Requisiten auf dem kürzesten Weg, sonst nichts. 600 Karten: vorher 2 versperrt, nachher 0, 8 von rund 475.000 Requisiten entfernt. Tests: `world.generator.test.ts` (je Gebiet 25 Startwerte, dazu 276246 und 244570) und `world.quests.test.ts` (alle Schauplätze der Kapitel, je fünf Startwerte); die Zeitgrenze von 150 ms hält.
- **Alte Fassung im neuen Raum:** ausgeschlossen. Schon beim Verbinden vergleicht der Dienst die Kennung des Baus (`server/rooms/Rooms.ts`, `outdated`); der Browser lädt sich neu und merkt sich den Raum.

![Rippen quer über der Straße, Startwert 276246](durchspielen-34-rippen.jpg)

## Behoben, je ein Commit

| Fehler | Wo gesehen | Prüfung |
|---|---|---|
| **Hinweis verdeckt die Funde.** „Tippe auf die kleine Karte …“ lag im Hochformat genau auf den Beutemeldungen links. Jetzt rücken die Funde darunter. | iPhone hoch, Wald, Startwert 1647610887 | Szene `hudHintFeed`: vorher 2 Zeilen verdeckt, nachher 0; im laufenden Spiel nachgesehen |
| **Falscher Satz des Gefährten.** „Da vorn am Portal steht Reesa … hören wir uns an, was sie zu sagen hat“ kam nach der ersten Mission erst, wenn Reesa schon fertig war, und erneut bei jeder Heimkehr vor dem ersten Boss. | iPhone quer, Ende der ersten Mission | `tests/world.story.test.ts`. Liegt in `src/sim/world/talk.ts`: Es entfällt nur diese Sprechblase, Regeln und Zufall bleiben |
| **„1,2M“ über den Verlorenen**, wenn Reesas Licht sie am Ende der ersten Mission trifft; dieselbe Ursache bei den Restgegnern nach einem Boss. Schaden, der zur Handlung gehört, bekommt keine Zahl mehr. | iPhone hoch und quer | `tests/ui.hud.test.ts` |

## Leicht: nur gemeldet

2. **Lange Fundnamen enden mit „…“** in den Beutemeldungen am Telefon, auch bei mittleren Längen („Gehärtetes Kettenhemd“, „Knochenanhänger d…“). So im Stil angelegt (`.fd-n`), aber häufig: Der Name ist oft erst im Gepäck lesbar. **Behoben:** Namen stehen am Telefon zweizeilig ganz da, das Urteil daneben bei den Prägungen. Szene `hudNames` prüft 48 echte Namen, darunter die 24 längsten aus 1.500, hoch und quer.
3. **Sprechblase auf dem Ortsnamen: kein Fehler.** Auf den Bildern aus Valtheris lagen beide übereinander, das kam aber vom Zeitraffer der Prüfung. Bild für Bild gemessen weicht die Blase nach einem Bild (70 ms) aus. Szene `hudTitleBark` hält das fest, geändert ist nichts.

## Durchlaufen ohne Fund

**Film, erste Mission, erste Wege in der Zuflucht** (`e2e/prolog.mjs`): iPhone hoch (Arkanist) und quer (Seelenrufer) bis ans Portal. PC (Wächter, Tastatur und Maus) bis zu Talla. Danach brach der PC-Lauf ab, weil der Prüfbot die Benutzen-Taste hielt und das Gespräch mit Talla neu öffnete; der Weg zu Brannoc und zum Portal ist am PC an dieser Stelle also nicht geprüft.

**Gebiete** (`e2e/durchspielen.mjs`), Wanderer, Ausrüstung selten und zwei Level über dem Gebiet. „Hilfe“ heißt: Held unverwundbar, weil es um Weg und Bild ging und der Laufbot dort mehrfach fiel.

| Gebiet, Boss | Sieg | Niederlage |
|---|---|---|
| Wälder, Hohler Hirsch | hoch, Wächter, 1647610887 · quer, Schattenläufer, 1587000871 | |
| Valtheris, Gefallener Wächter | quer, Seelenrufer, 1511163586 | hoch, Seelenrufer, 1143930123 |
| Heiligtum, Ertrunkenes Orakel | hoch, Wächter, 2051167252 · quer, Wächter, 1527507952 | |
| Aschelande, Karhaz | hoch, Wächter, 1511742685 (Hilfe) · PC, Arkanist, 1564966277 (Hilfe) | hoch, Arkanist, 932820035 · quer, Arkanist, 94106090 |
| Zitadelle, Herz der Eclipse | hoch, Seelenrufer, 1164148388 (Hilfe) · PC, Schattenläufer, 1303359145 (Hilfe) | Schattenläufer: hoch 529176684, quer 1161783260, einmal am PC |

Kein Hängenbleiben, kein unerreichbarer Fund, keine verlorene Beute, kein Seitenfehler. Nach einem Sieg geht Liegengebliebenes automatisch an den Spieler. Aschelande und Zitadelle hat der Laufbot ohne Hilfe nie geschafft. Das sagt wenig über Menschen, ist aber einen Blick auf die Schwierigkeit wert.

**Viele Startwerte ohne Bild:** 260 ganze Läufe, je 52 pro Gebiet, alle vier Klassen: 259 Siege, einer endlos (Fund 1).

**Fenster:** Gepäck, Werte, Können, Talente, Ziele, Pause, Schmiede, Händler, Archiv, Heiligtum, Übungsplatz und Portal mit allen Reitern hoch und quer; am PC nur Portal, Ergebnis und Zuflucht. `e2e/knoepfe.mjs`: 952 Tipps hochkant, kein toter Knopf, kein Seitenfehler.

**Gegen den lokalen Spielserver**, alle bestanden: `spielstand` (zweiter Spielstand, Neuladen, Löschen, hoch und quer), `anfang` (Neuladen mitten in Film und Mission, Einladung während beidem), `gesamt` (Anmelden, zweites Gerät, Expedition zu zweit, Neustart mitten in der Expedition), `coop` (vier Spieler), `funde`, `konto`. Koop lief dabei in kleinen Fenstern und zum Teil ohne gezeichnete Welt.

## Werkzeuge

- `e2e/durchspielen.mjs`: ein Spielstand durch alle Gebiete, mit echten Tipps in den Fenstern und Wächtern für Hängenbleiben, unerreichbare Funde, verlorene Beute, Textfehler, Überlappung und Seitenfehler. `--hilfe` macht den Helden unverwundbar.
- `e2e/knoepfe.mjs`: tippt in jedem Fenster und Reiter jeden Knopf einmal an und meldet, wenn sich nichts rührt.
- `e2e/tour.mjs` brach seit dem Laden in Etappen ab und wartet jetzt darauf.
