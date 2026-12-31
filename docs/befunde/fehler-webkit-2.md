# Fehlersuche in WebKit, zweiter Durchgang (Paket Q2)

@OFFEN@

Grundlage: `fehler-webkit.md`. Geprüft in WebKitGTK 2.52.6 und Chromium, iPhone 15 Pro quer (852 × 393, sicherer Bereich 59/59/21) und PC (1440 × 900). **Auf einem echten iPhone oder Mac ist nichts geprüft.**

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
| 2 | Goldlinie am Rollrand: unten schimmerten in Rastern Buchstaben hindurch („Ziele“), oben verschwand sie hinter Karten bis auf Striche in den Lücken (Archiv) | beide | Die Linie lag im Hintergrund, der Inhalt rollte darüber | Oben und unten ist sie jetzt ein Rahmen, unter dem nichts rollt (`base.css`, `core/edges.ts`). Er steht immer, damit nichts rückt; Bereiche mit eigenem Rahmen behalten ihn | `node e2e/webkit-linien.mjs`: 192 von 192 Lagen in beiden Kernen (1 Bildpunkt je Punkt), in WebKit auch bei 2; Bilder |
| 3 | Am Rollrand blieb ein Splitter vom Rahmen der nächsten Zeile stehen (Schmiede, „Eigenschaft ersetzen“) | beide | Der Schnitt achtete nur auf Schrift | Der Rand eines Kastens zählt wie eine Zeile (`core/edges.ts`) | `tests/ui.base.test.ts`, Bild |
| 4 | Heiligtum, „Vorräte tauschen“, Telefon: Mengenregler unten angeschnitten, der Hinweis darunter nur durch Rollen zu sehen | beide | Die kleine Größe des Altars galt nie: Der Kopf streckt sein erstes Kind, `width` zählt dort nicht | `max-width` (`stations.css`) | Bild |
| 5 | Talente: erste Raute vor „Rang 3 von 3“ links angeschnitten | beide | Die Ecke ragte aus dem Rollbereich | Innenrand (`panels.css`) | Bild |
