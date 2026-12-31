# Fehlersuche in WebKit, zweiter Durchgang (Paket Q2)

Grundlage: `fehler-webkit.md`. Geprüft in WebKitGTK 2.52.6 und Chromium, iPhone 15 Pro quer (852 × 393, sicherer Bereich 59/59/21) und PC (1440 × 900). Während der Arbeit kam die erste Messung vom Gerät dazu (`iphone-messung-1.md`): In Safari mit Adressleiste bleiben nur **852 × 283** Punkte. Diese Größe heißt in den Werkzeugen `leiste` und ist seither mitgeprüft. **Auf einem echten iPhone oder Mac ist nichts geprüft.**

## Bekannte Punkte

| Nr. | Punkt | Ursache | Behebung | Nachweis |
|---|---|---|---|---|
| 1 | Land der Übersichtskarte erst nach 50 bis 80 Bildern | Zwischen den Strichen wurde ein Punkt des Blatts abgegriffen, damit Chromium in Häppchen zeichnet. WebKit kopiert dafür jedes Mal das ganze Blatt | P6 hatte das Abgreifen in Safari schon abgestellt, der alte Befund war davor gemessen. Neu ist nur der Test, damit es so bleibt | `KERN=webkit node e2e/webkit-karte.mjs`: mit Abgreifen 59 Bilder, heute 9 (Chromium 10). `tests/ui.mapsheet.test.ts` scheitert, wenn das Abgreifen zurückkehrt |
| 2 | Legendäre Rahmen in Safari als zwei Haarlinien | `double` unter 3 px: Chromium zeichnet eine volle Linie, WebKit teilt | Voller Rahmen in beiden Kernen (`bag.css`) | `node e2e/webkit-rahmen.mjs` bei 1, 2 und 3 Bildpunkten je Punkt; `tests/ui.base.test.ts` verlangt für jede Doppellinie genau 3 px |
| 3 | Neu dabei gefunden: Tastenkappen in den Einstellungen, an einfachen Bildschirmen in Safari unten ein dicker Balken | `double` mit 4 px geht dort nicht auf | 3 px (`settings.css`) | dieselben |

## Prüfläufe: Spiel oder Prüfung falsch?

| Lauf | Falsch war | Ursache | Behebung | Nachweis |
|---|---|---|---|---|
| `account.mjs` | Prüfung, an fünf Stellen | Anfangsfilm unbekannt; zweiter Knopf unter „Anmelden“; „Gemeinsam“ heißt „Freunde“; die Wahl nach einem Funkloch kommt auch von selbst; Teile eines Gebiets lädt erst der Aufbruch, ein vorher abgeschalteter Dienst liefert sie nicht mehr | Neuer Ablauf: Wanderer, Film (Finger halten), erste Mission, Zuflucht, Konto, Abmelden, Anmelden, „Fortsetzen“ mit demselben Wanderer. „Ohne Konto weiterspielen“ wird jetzt getippt statt aufgerufen | Teile 1 bis 5 in Chromium bestanden, Teil 1 auch in WebKit |
| `installieren.mjs` | Prüfung | In WebKit zu langsam (der Prozessor zeichnete vier Welten zugleich) und ein Klick schneller als jeder Mensch, den der Schutz vor Doppelklicks zu Recht schluckt | Welt in WebKit ungezeichnet, Pause vor dem Reiter; neuer Schritt „Safari“: Anleitung zum Home-Bildschirm und ins Dock, kein Knopf zum Installieren | siehe „Geprüft“ |
| `editor-wege` `film` | Prüfung **und Editor** | Der Lauf kannte den neuen Assistenten nicht. Der Assistent war bei 768 px Höhe höher als sein Fenster, „Film anlegen“ unten abgeschnitten. Die Anleitung beschrieb noch den alten Weg | Höhe an das Fenster gebunden (`story.css`), Text in `ways.ts`, Lauf bedient den Assistenten und prüft, dass der Knopf ganz zu sehen ist | bestanden |
| `editor-wege` `hud 1`, `hud 3` | **Editor** | Beim Bearbeiten der Oberfläche lagen Ansichtswürfel und Kameraleiste über kleiner Karte und Fähigkeiten: Sie ließen sich im Bild nicht anfassen | Beides verschwindet, solange die Oberfläche bearbeitet wird (`viewport.ts`) | bestanden, Prüfung unverändert |
| `bedienung` Suche „wetter“ | nichts mehr | auf dem heutigen Stand schon behoben | keine | bestanden |
| `werkstatt-g1` `umfang` | Prüfung | In schmalen Fenstern liegen „Weich“ und die übrigen Vorlagen im Menü „Übergang“ | Lauf nimmt dann das Menü | 16 Prüfungen bestanden |
| `werkstatt-g2` `kette` | Prüfung | Feste 90 s für einen Film, dessen Ablesen ohne Grafikkarte länger dauert | Gewartet wird, solange Einstellungen dazukommen; neu geprüft wird, dass am Ende keine fehlt | siehe „Geprüft“ |
| `ruckler` „Boss“ | Prüfung | Der Lauf nahm den ersten Auftrag des Kapitels, dessen Karte keinen Bossraum hat | freie Expedition, klare Meldung ohne Bossraum | Boss erreicht und besiegt |
| `editor-szene` `bauprobe` | Prüfung | Die Prüffigur lief geradeaus und blieb am Bewuchs hängen, der in jeder neuen Karte anders steht | Sie sucht sich mit `e2e/solo/path.mjs` einen Weg (`editor-hand.mjs`, gilt für alle Läufe, die sie nutzen) | siehe „Geprüft“ |

## Neue Funde

| Nr. | Fund | Kerne | Ursache | Behebung | Nachweis |
|---|---|---|---|---|---|
| 1 | **Mac: Das erste Fenster nach dem Start stand ohne Zierrahmen da**, der Rahmen sprang erst nach einem Augenblick hinein (hier über eine halbe Sekunde) | nur WebKit | WebKit lädt ein Randbild erst, wenn ein Kasten es braucht, und zeichnet ihn so lange ohne | Die Oberfläche holt beide Rahmenbilder schon beim Aufbau (`UI.ts`, `.frames` in `base.css`) | Bild vorher und nachher bei 2 Bildpunkten je Punkt, `tests/ui.base.test.ts` |
| 2 | Goldlinie am Rollrand: unten schimmerten in Rastern Buchstaben hindurch („Ziele“), oben verschwand sie hinter Karten bis auf Striche in den Lücken (Archiv) | beide | Die Linie lag im Hintergrund, der Inhalt rollte darüber | Oben und unten ist sie jetzt ein Rahmen, unter dem nichts rollt (`base.css`, `core/edges.ts`). Er steht immer, damit nichts rückt; Bereiche mit eigenem Rahmen behalten ihn | `node e2e/webkit-linien.mjs`: 192 von 192 Lagen, WebKit bei 1, 2 und 3 Bildpunkten je Punkt, Chromium bei 1 und 2; Bilder |
| 3 | Am Rollrand blieb ein Splitter vom Rahmen der nächsten Zeile stehen (Schmiede, „Eigenschaft ersetzen“) | beide | Der Schnitt achtete nur auf Schrift | Der Rand eines Kastens zählt wie eine Zeile (`core/edges.ts`) | `tests/ui.base.test.ts`, Bild |
| 4 | Heiligtum, „Vorräte tauschen“, Telefon: Mengenregler unten angeschnitten, der Hinweis darunter nur durch Rollen zu sehen | beide | Die kleine Größe des Altars galt nie: Der Kopf streckt sein erstes Kind, `width` zählt dort nicht | `max-width` (`stations.css`) | Bild |
| 5 | Talente: erste Raute vor „Rang 3 von 3“ links angeschnitten | beide | Die Ecke ragte aus dem Rollbereich | Innenrand (`panels.css`) | Bild |
| 6 | **Rollkante ohne Ausblendung:** Während des Rollens, kurz nach dem Öffnen und dauerhaft in Seiten mit mehreren Spalten (Konto) lief die Schrift hart in die Kante, der Winkel stand mitten im Text | beide | Der Name `--cut` war doppelt vergeben. Global ist er der Kantenschnitt der Knöpfe, ein Vieleck. Ohne eigenen Wert setzte die Rollkante dieses Vieleck in ihre Maske ein, und die ganze Maske war ungültig. Das ist auch der wahre Grund für „ein Bild ohne Maske“ aus dem ersten Bericht | Eigene Namen `--ov-cut` und so weiter (`edges.ts`, `base.css`) | `tests/ui.base.test.ts`: Keine Variable mit Ersatzwert darf global belegt sein; scheitert auf dem alten Stand. Bilder in beiden Kernen |
| 7 | **„Bild wird wiederhergestellt …“ stand in Safari ohne Zierrahmen da**, auch der Grund am Rand fehlte | nur WebKit | `clip-path` und Rollen am selben Kasten: Dreht sich darin etwas (der Ladering), schneidet WebKit am Innenrand ab | Der Grund liegt 3 px innerhalb des Rahmens statt beschnitten zu werden (`.ask` in `base.css`) | Test wie oben, scheitert auf dem alten Stand; Bild |
| 8 | Kurzinfo lag unter der Aussparung und der Home-Leiste | beide | Sie rechnete mit dem ganzen Bildschirm | `placeTip` beachtet den sicheren Bereich (`tip.ts`) | `tests/ui.tip.test.ts`, Bild |
| 9 | Gepäck: Der Reiter „Ziele“ war bei sechsstelligem Gold angeschnitten | beide | zu wenig Platz in der Kopfzeile | engere Reiter in schmalen Fenstern (`bag.css`) | Bild |
| 10 | Kurzinfo „Heiltrank: Noch 0“, obwohl drei da sind | beide | Liegt die Maus beim Betreten schon darauf, erscheint der Text vor dem ersten Spielstand | Die Zeile fehlt, bis der Stand bekannt ist (`dial.ts`) | nur am Code geprüft |

### Safari mit Adressleiste (283 Punkte hoch)

| Nr. | Fund | Ursache | Behebung |
|---|---|---|---|
| 11 | **Gepäck: Stiefel, zweiter Ring, Angriff und Schutz waren unten abgeschnitten** | fünf Reihen zu 44 Punkten passen nicht | vier Reihen, Stiefel und zweiter Ring rücken nach innen (`bag.css`) |
| 12 | **Händler, „Verkaufen“: Knöpfe angeschnitten, der Erlös fehlte ganz** | Die kleine Größe der Waage galt nie, derselbe Grund wie bei Fund 4. Auch bei 393 war sie zu groß | `max-width` (`stations.css`) |
| 13 | Schmiede, „Eigenschaft ersetzen“: Die Kosten liefen in die Nachbarspalte | drei Posten in einer Zeile ohne Umbruch | Bei drei Posten bleiben Zeichen und Zahl, der Name weicht (`forge.css`) |
| 14 | Portal mit vollem Gepäck: Die Warnung ließ für das Gebiet nur eine Zeile | drei Zeilen Warnung | Der zweite Satz entfällt in flachen Fenstern (`portal.ts`, `portal.css`) |
| 15 | **Zu zweit: Die Sprechtaste lag auf Trank und Spezialgegenstand** (schon ab 370 Punkten abwärts) | Die Tastengruppe reicht dort bis unter die Karte | Sprechtaste rückt zur Mitte (`social.css`) |

Nachweis: `KERN=webkit node src/ui/dev/panels.mjs <ordner> alle leiste` und `shots.mjs <ordner> <szenen> leiste`, Bilder in WebKit, eine Auswahl auch in Chromium.

## Geprüft

- **Fenster und Stationen:** alle Ansichten in WebKit quer (393 und 283) und am PC, Gepäck mit bis zu 200 Gegenständen. Am PC in Chromium gegengelesen (`webkit-gegen.mjs`): Zeilen brechen nur um einzelne Punkte anders.
- **Szenen in WebKit, quer:** Gespräche, Segenswahl, Auswertungen, Einstellungen, Konto, Störungsmeldungen, Titel, Freunde, Gruppe, Chat, Schnellnachrichten, Aufrichten, Gruppenanzeige, Karten. Eine Auswahl davon auch in 283.
- **Bossanzeige:** `bossanzeige.mjs`, zehn Gebiete bei 393, vier bei 283. Die Himmelskette hat auf der freien Karte keinen Bossraum und ist dort nicht geprüft.
- **Untertitel:** `untertitel.mjs`, 21 Filme mit 163 Untertiteln, Schrift 1 und 1,3, WebKit bei 393, 283 und am PC. In Chromium ohne die 283.
- **Schnelles Tippen:** `tippen.mjs`, je drei Runden zu 30 Tippern in Zuflucht und Wald, beide Kerne: Nichts bleibt hängen.
- **Seelenrad:** alle 13 Lichter an ihrer Mitte angetippt, vier Bildschirmgrößen, jedes trifft.
- **Installieren:** Chromium ganz; WebKit iPhone, älteres iPhone, iPad, Mac und der Ablauf.
- **Editor:** `editor-wege` (`film`, `hud`), `bedienung` („wetter“), `g1 umfang`, `g2 kette`, `bauprobe` dreimal: bestanden.
- **`ruckler` „Boss“:** läuft durch. Der Lauf endet hier trotzdem mit einem Fehler, weil einzelne Arbeiten ohne Grafikkarte über der Zeitgrenze liegen.

- **Abschluss:** Typprüfung, Testreihe, Spiel-, Editor- und Serverbau ohne Fehler. Die Testreihe lief in Teilen: drei Viertel vor dem letzten Einmischen des gemeinsamen Zweigs (P9), das letzte danach, dazu dann noch einmal alle Oberflächentests und die von P9 geänderten.

## Nur am Werkzeug, kein Fehler des Spiels

| Beobachtung | Grund |
|---|---|
| „Schattenjäger“ bricht vor „er“ ohne Trennstrich | Dem Prüfrechner fehlten deutsche Trennmuster. Mit `hyphen-de` trennt WebKit wie Chromium |
| Rollbalken liegen dauernd über dem Inhalt | Eigenheit von WebKitGTK |
| `touchPage`: „die Liste rollt weiter“ scheitert in WebKit | Nachgebildete Finger lösen dort kein echtes Rollen aus |
| Nach `sysBootError` findet WebKit in derselben Reihe keine 3D-Grafik mehr | Die Szene schaltet sie ab, das Werkzeug setzt das nicht zurück. Einzeln laufen die folgenden Szenen |
| `smithy-fertig` scheitert nach vollem Gepäck | Das Spiel sperrt zu Recht |

## Offen

- In 283 Punkten Höhe laufen zu viert die Fundmeldungen über den Joystick. Sie sind nur Anzeige und nehmen keinen Finger weg.
- „Vorräte tauschen“: In 283 Punkten Höhe steht der Regler unter der Kante und ist erst nach dem Rollen zu sehen. Die Knöpfe ¼, ½ und Alles sind immer da.
- Am Rollrand kann von einem Zeichen ohne Rahmen eine Spitze stehen bleiben; geachtet wird auf Schrift und Kästen.

## Hier nicht prüfbar

Echtes iPhone und echter Mac: Rollen mit Schwung, Gummiband, Home-Geste, Ton, Tempo, Verhalten beim Ein- und Ausblenden der Adressleiste. Ob iOS die Funde 1 und 7 genauso zeigte, ist wahrscheinlich, aber nicht gesehen.

## Neue und geänderte Läufe

| Lauf | Zweck |
|---|---|
| `webkit-karte.mjs` | Bilder, bis das Land der Karte steht |
| `webkit-rahmen.mjs` | doppelte Linien bei 1 bis 3 Bildpunkten je Punkt |
| `webkit-linien.mjs` | Goldlinie in 192 Lagen; wartet jetzt, bis die Prüffläche steht |
| `tippen.mjs` | schnelles Tippen, danach darf nichts hängen |
| `bossanzeige.mjs` | Bossansage und Leiste je Gebiet, `HOEHE=283` für Safari mit Adressleiste |
| `untertitel.mjs` | alle Untertitel passen und bleiben frei |

Außerhalb dieses Pakets blieb alles unberührt: keine Änderung an `src/sim`, `src/contracts`, `src/render` und `tools/bau.ts`.
