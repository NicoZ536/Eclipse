# Fehlersuche: Firefox, Bosse, flache Listen, Randfälle (Paket Q4)

@OFFEN@

Grundlage: `fehler-q3.md`. Firefox ist zum ersten Mal ganz durch das Spiel gegangen (Firefox 162.0.2 aus conda-forge, Linux, Grafik auf dem Prozessor), dazu Chromium und WebKit wie bisher. **Auf echten Geräten ist nichts geprüft.**

## Behoben

| Nr. | Fund | Kerne | Ursache | Behebung | Nachweis |
|---|---|---|---|---|---|
| 1 | **Freunde: Ein Doppeltipp auf „Annehmen“ nahm auch die nächste Anfrage an**, ebenso beim Ablehnen | alle | Die angetippte Zeile verschwindet, die nächste rückt unter den Finger. Der Schutz vor Doppeltipps galt nur für Handlungen am Spielstand | Der zweite Tipp eines Doppeltipps gilt nie einem anderen Knopf als der erste, in der ganzen Oberfläche (`slipped` in `core/guard.ts`) | `tests/ui.base.test.ts`; Szene `soc_doppelt`, scheiterte vorher |
| 2 | **Schrift 1,3: Gebietsname und „Boss gefallen“ lagen quer über Bossleiste, Zuständen und Begleiter** | alle | Passte ein großer Titel nirgends, blieb er an seinem Platz stehen. Kamen Leiste oder Zustände erst danach dazu, rückte er nicht nach | Er rückt nach, wird notfalls kleiner und zweizeilig und deckt eher die Figuren zu als eine Anzeige (`Titles` in `hud/moments.ts`) | `e2e/bossnamen.mjs`, scheiterte vorher |
| 3 | **Telefon: Die Liste der eigenen Segen (Tipp auf den Stern) war nach zwei bis vier Segen abgeschnitten** und ließ sich nicht rollen | alle | feste Höhe ohne Rollen | bis zu drei Spalten über die sichere Breite; was nicht passt, rollt unter dem Finger, ein Tipp darauf schließt sie (`tip.ts`, `vitals.ts`, `hud.css`) | Szene `hudTips`, `tests/ui.tip.test.ts` |
| 4 | Kurzinfos der Anzeige brachen zwischen Zahl und Einheit um („2,4 / m“, „200 / %“) | alle | Text ging nicht durch `nbsp` | geht er jetzt (`chips.ts`, `dial.ts`) | `tests/ui.tip.test.ts` |
| 5 | In Rastern (Ware, Ziele) schimmerte an der Goldlinie der Rollkante ein Streifen der nächsten Zeile durch. An einfachen PC-Bildschirmen in jeder Lage, sonst je nach Bildpunktdichte | alle | Browser runden den Rahmen auf ganze Bildpunkte ab, die Maske nicht; an einfachen Bildschirmen war sie absichtlich einen Punkt dicker | Beide nehmen das gerundete Maß, in Rastern ist die Maske nie dicker (`core/edges.ts`, `base.css`) | `e2e/webkit-linien.mjs` prüft jetzt auch das, in allen drei Kernen; `tests/ui.base.test.ts` |
| 6 | Dasselbe in Bereichen mit eigenem Rahmen | nur Firefox, mit nachgestellter doppelter Dichte gesehen | Firefox setzt das haftende Zeichen bei gebrochenen Höhen zu hoch | Es ragt 2 px unter die Kante | derselbe Lauf |
| 7 | Am PC mit 150 % Bildschirmskalierung wurde die Goldlinie der Rollkante in Rastern stellenweise zu dünn, und Inhalt schimmerte durch | Chromium | Folge der Behebung von Nr. 5, von mir: Die gemessene Breite (1,333 px) wurde beim Zurückschreiben noch einmal abgerundet | Ein Hauch Zugabe (`line` in `core/edges.ts`) | `webkit-linien.mjs 1.5` mit echter Skalierung, scheiterte vorher; `tests/ui.base.test.ts` |
| 8 | Haarfeine Goldlinie links und rechts an rollenden Bereichen, etwa „Konto“ und „Als App“ | Firefox, nur mit nachgestellter Bildpunktdichte gesehen | Ein innerer Schatten ohne Versatz lässt dort bei gebrochenen Lagen einen Strich stehen | Die Aussparung ragt 1 px über die Kanten hinaus | `webkit-linien.mjs` sucht jetzt auch Haarstriche; `tests/ui.base.test.ts` |
| 9 | Gepäck: Der Schattenläufer mit Schattenklingen war deutlich kleiner als mit jeder anderen Waffe und wandte das Gesicht ab | alle | Die Klingen ragen weit zur Seite; für sie war keine Drehung hinterlegt | eigene Drehung (`still.ts`). Er bleibt etwas kleiner als mit Dolchen, weil Waffen nach Vorgabe nie unter den Plätzen liegen | `tests/ui.standbild.test.ts`, scheitert mit der alten Drehung; Bilder aller zwölf Waffenarten |
| 10 | Pause: Sehr breite Namen stießen in der Kachel „Freunde“ an den Rahmen | alle | kein Innenrand, keine Begrenzung | Innenrand, höchstens zwei Zeilen, dann … | Szene `soc_rast` in 283, 393 und am PC, Schrift 1 und 1,3 |

### Listen bei 283 Punkten Höhe

Kleiner wurden Bilder und Abstände. `panels.mjs` mit `PRUEFEN=1` meldet keine Tippfläche unter 44 Punkten.

| Ansicht | vorher | jetzt |
|---|---|---|
| Tasche | vier Karten, unten angeschnitten | fünf Karten ganz, mit Zahlen |
| Händler, Kaufen | zwei Waren | vier Waren ganz (das Tuch darüber entfällt hier) |
| Händler, Verkaufen | halbe Reihe | eine Reihe zu sechs und ein Teil der zweiten; Seltenheiten in einer Zeile |
| Schmiede, Zerlegen | eine Reihe und ein Teil | zwei Reihen ganz |
| Schmiede, Herstellen | Waffenarten angeschnitten | Plätze und Waffenarten zusammen im Bild |
| Aufträge | drei Zeilen | vier Zeilen |
| Freunde | zwei bis drei Zeilen | drei bis vier Zeilen |

Bei Schrift 1,3 zeigt „Kaufen“ weiter nur eine Reihe ganz.

### Platz im Titel

Die Behebungen hätten den Titel um 81 Byte über die Grenze gebracht. Das Kartenfenster kommt darum mit Portal und Wegweiser kurz nach dem Spielstart (`panels/far.ts`). Titel nach dem Einmischen von Fassung 93 (dort lädt schon die Abrechnung später) 1491,2 von 1500 kB, Stilblatt 66,9 von 75, die Grenzen sind unverändert. Im gebauten Spiel öffnet die Karte in allen drei Kernen.

## Geprüft ohne Fund

**Firefox**

| Bereich | Ergebnis |
|---|---|
| Neues Spiel | Anfangsfilm, erste Mission, Rückkehr, Talla, Brannoc, Portal mit Maus und Tastatur (`prolog.mjs --maus`) |
| Fenster | 84 Ansichten quer und am PC angesehen und gegen Chromium vermessen: kein Text bricht anders um |
| Konto, Einrichten als App, Gespräch, Segenswahl, Händler, Abrechnung, Anzeige zu dritt | vierzehn Szenen am Telefon, Bilder angesehen. Das Konto gegen einen nachgestellten Dienst |
| Stationen | alle Abläufe am Telefon (`stationen.mjs quer`) |
| Gebiete | elf Gebiete mit Gegnern wirklich gezeichnet, keine Meldung des Übersetzers (`gebiete-bild.mjs`) |
| Filme | alle 21 an vier Stellen |
| Helfer | alle drei arbeiten, kein Ausfall (`helfer.mjs`) |
| Ton | startet mit der ersten Geste, Kampf im Wald ohne fehlenden Klang (`audio.spiel.mjs woods`) |
| Maus, Tastatur, Zeiger | `maus.mjs`, Szene `keyMouse` |
| Gamepad | Anzeige und Bedienung (`hudPad`, `pad`), nachgestellt |
| Finger | echte Mehrfingereingaben: 20 von 24 Szenen; die übrigen siehe „Nicht prüfbar“ |
| Schnelles Tippen | sechs Runden je Ort, nichts hängt (`tippen.mjs`) |
| Zu mehreren | Firefox und Chromium abwechselnd, bis zu fünf Geräte am echten Dienst (`coop.mjs`), dazu alle Randfälle unten |

Firefox fehlt die Erweiterung `WEBGL_multi_draw`. Das Spiel zeichnet dort jedes Ding einzeln: im Wald rund 200 statt 110 Befehle je Bild. Das Bild stimmt, geändert wurde nichts.

**Rollkante** (`webkit-linien.mjs`): je 192 Lagen, Chromium und Firefox bei 100 bis 200 % echter Skalierung, WebKit bei einfacher und doppelter Dichte.

**WebKit:** Die geänderten Ansichten bei 283 Punkten (Gepäck, Händler, Schmiede, Aufträge, Pause, Karte, Freunde) sehen dort gleich aus.

**Bosse:** alle 43 Bosse und Zwischengegner bei 283 und 393 Punkten, Schrift 1 und 1,3, jeweils Ansage, volle Leiste, Taumeln, neue Phase und Tod (`bossnamen.mjs`). Die Karten selbst prüft weiter `bossanzeige.mjs`.

**Kurzhinweise:** alle Kurzinfos der Kampfanzeige bei 283, 393 (auch Schrift 1,3) und am PC, für Links- und Rechtshänder.

**Waffenarten:** alle zwölf im Gepäck. In der Pause steht jede Klasse mit ihrer Anfangswaffe; das ist ein gezeichnetes Bild und so angelegt.

**Randfälle** (`randfaelle.mjs`, Chromium und gemischt mit Firefox)

| Fall | Ergebnis |
|---|---|
| Leitung im Bosskampf kurz weg | derselbe Boss, dieselbe Figur, sie geht wieder |
| Leitung neun Sekunden weg, Boss wechselt die Phase | danach gleiche Phase und gleiches Leben |
| Leitung weg während der Segenswahl | Die Wahl bleibt stehen und zählt danach |
| Boss fällt ohne Leitung | Sieg bei beiden genau einmal |
| Seite im Hintergrund, zu zweit | Die Welt läuft weiter, das Bild holt sie ein |
| Seite im Hintergrund, allein im Kampf, in der Segenswahl (`dBoonAway`), im Film | steht und geht danach weiter |

**Doppeltipp** (`doppeltipp.mjs`): jeder Knopf, der etwas kostet oder abschließt, in allen Stationen, Gepäck, Talenten, Brett, Hafen samt Rückfragen, mit 70 und 240 ms Abstand. Dazu echt ausgeführt: Aufbrechen, Zurück ans Feuer, Erstellen. Nichts zählt doppelt.

## Abschlussprüfung

Auf dem Stand nach dem Einmischen von Fassung 93:

- Typprüfung, Bau von Spiel, Editor und Server ohne Fehler.
- Volle Testreihe: 621 Dateien bestanden, eine übersprungen; 14.365 Tests bestanden, 8 übersprungen. Übersprungen wird nur, was schon vorher an eine Bedingung geknüpft war.
- `KERN=webkit node e2e/helfer.mjs` bestanden, alle drei Helfer ohne Ausfall. In Firefox und Chromium ebenso, dort kurz vor dem Einmischen.

Zwei Mängel bei 283 Punkten habe ich übersehen: In der Pause verdeckte das Schild den Kopf der eigenen Figur, und beim Verkaufen ragten Zahlen aus dem Rahmen. Beides ist auf dem Hauptzweig schon behoben (`cd69d2a24`) und hier nicht eingemischt.

## Nicht prüfbar

- **Echte Geräte**: iPhone, Android, Mac, echtes Gamepad. Firefox nimmt wie jeder Browser nur Gamepads mit Standardbelegung; ob es ein bestimmtes so meldet, hängt von Gerät und System ab.
- **Übrige Einzelszenen in Firefox**: Die Serie aus `shots.mjs alle` war auf diesem Rechner zu langsam und wurde abgebrochen. Geprüft sind die Szenen oben, nicht alle.
- **Firefox mit Grafikkarte**: Bildrate und Treiber unter Windows.
- **Rollen mit dem Finger in Firefox**: Nachgebildete Finger lösen dort kein Rollen aus (`touchPage`, `touchPanels`; ebenso in WebKit, dort auch `hudTips`). Auch eine vom System abgebrochene Berührung lässt sich nicht nachbilden (`touchStrike`).

## Nebenbei entschieden

- Im langen Lauf überdeckte beim Kettenschmied (393 Punkte, Schrift 1,3) ein Titel einmal für einen Augenblick 4×7 Punkte eines Zustandszeichens, das gerade dazukam. Auf dem Bild direkt danach war er weitergerückt, zwei Wiederholungen bestanden. So belassen.
- Firefox läuft über Playwright und WebDriver BiDi statt über geckodriver: So gehen fast alle Läufe unverändert. Entpackt ist es außerhalb des Repos.
- Eine angebliche Meldung zur falschen Zeit („Du spielst jetzt mit …“ im Bosskampf) ist keine: Der Prüflauf springt sofort zum Boss, die Ansage wartet planmäßig bis zu 40 s.

## Werkzeuge

| Lauf | Zweck |
|---|---|
| `KERN=firefox`, `KERN=gemischt-firefox` | jeder Lauf über `e2e/browser.mjs` in Firefox oder abwechselnd mit Chromium. `FIREFOX=` nennt die Programmdatei; Einrichtung im Kopf von `e2e/firefox-seite.mjs` |
| `bossnamen.mjs` | jeder Boss in Ansage, Leiste und Titeln |
| `randfaelle.mjs` | Abriss und verdeckte Seite |
| `doppeltipp.mjs` | zwei schnelle Tipps auf jeden Knopf mit Folgen |
| `gebiete-bild.mjs` | jedes Gebiet wirklich gezeichnet |
| `panels.mjs` | neu: `bag-waffe-1` bis `-3` und `pause-waffe-1` bis `-3` |
