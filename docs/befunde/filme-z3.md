# Filme, Paket Z3: `c_close`, `n_close`, `j_open`

Alle drei Filme sind gebaut und in `src/film/live.ts` freigegeben. Sie kommen ohne Stimme aus, die Untertitel erzählen allein.

## Fertig

| Film | Länge | Was zu sehen ist |
|---|---|---|
| `c_close` | 37 s | Arnulf und Frauke legen am großen Nagel ihre Hämmer weg. Frauke macht das letzte Glied los und lässt es fallen. Es landet auf einem leeren Feld neben einer Vogelscheuche. Oben geht die Sonne auf. |
| `n_close` | 37 s | Drei Signalfeuer brennen, der Nebel reißt auf. Swantje rudert mit dem ersten Boot voraus. Runa zählt die Boote, nimmt den Hut ab und lässt das Steuer los. |
| `j_open` | 29 s | Jorid nagelt ihre Zeichnungen an, bis das Brett zu voll ist und kippt. Brannoc hält es mit der Eisenhand und trinkt aus. Die Kamera fährt an den Blättern entlang, dann sehen Rurik, Gerlind, Baldur und Alma in die Kamera. Am Ende hängen nur diese vier. |

Dateien: je Film `src/film/<id>.ts` und `src/render/film/sets/<id>.ts`. Dazu kommen vier eigene Bausteine in `src/render/film/cast/`, die nur diese Filme benutzen:

- `touch.ts`: Hände, die an einem Punkt in der Szene anfassen. Reicht der Arm nicht, geht der Körper mit.
- `trim.ts`: Figuren ohne das Werkzeug, das sie im Spiel fest in der Hand tragen.
- `runa.ts`: Kapitänin Runa mit abnehmbarem Hut.
- `posters.ts`: Jorids Steckbriefe als flache Blätter. Sie entstehen aus denselben Zeichnungen, die das Jagdbrett im Menü zeigt.

## Entscheidungen

**`c_close`**
- Der Nagel bleibt stecken und die Kette hängt weiter daran, wie vorgegeben. Die Zeile in `filme-auftrag.md` ist angepasst.
- Die Vogelscheuche ist selbst gebaut, weil das vorhandene Modell ein Wegkreuz mit Krähen ist.

**`n_close`**
- Die Boote fahren nur los. Wie sie anlegen, zeigt danach die Zuflucht.
- Runa trägt im Film weder Säbel noch Schlüssel, damit beim Hutabnehmen nichts ineinandersteckt.

**`j_open`**
- 29 statt 22 Sekunden. Mit 22 Sekunden hätten die Hauptleute je kaum mehr als eine Sekunde.
- Nur vier Hauptleute leben im Bild: die vier, die nach dem Film wirklich am Brett hängen. Jorid sagt später, dass vier neue Gesichter dazukommen und dass die letzten drei schwer zu zeichnen waren. Darum fehlt auf vier Blättern noch die Nase, und drei sind erst Umrisse.
- Dass die Hauptleute noch leben und warum, sagt Jorid gleich danach selbst. Der Untertitel nennt deshalb nur ihre Namen.
- Rurik und Gerlind stehen zusammen, weil beide in die Verlorenen Wälder gehören. Baldur und Alma sind allein.
- Es ist Abend, die Sonne ist nicht zu sehen. Das Gespräch mit Jorid kann vor und nach der Rückkehr der Sonne kommen, und das Bild passt zu beidem.
- Die Steine und Streben, die das Brett im Spiel halten, stehen erst im letzten Bild. Der Film erklärt sie damit nebenbei.
- Der Pfosten mit der Gliederkette fehlt im Film, weil noch kein Glied gebracht wurde.

Kuschel und Gizmo kommen in keinem der drei Filme vor. Es wurden keine Klänge, Stimmen, Bilder oder Modelle erzeugt.

## Geprüft

- **Standbilder:** jeder Film alle 0,5 s im Handyformat 852 × 393 angesehen, dazu Gesichter, Hände und Füße vergrößert, Stichproben in 1280 × 720 oder größer und im Hochformat 393 × 852.
- **Bewegung:** mit einem eigenen Messwerkzeug (nicht im Projekt) nach Rucken und verfehlten Griffen gesucht. Rucke: keine. Verfehlte Griffe bei `j_open`: höchstens 3,3 cm, fünf Bilder lang, beim Knien. Bei `c_close` bis 5,6 cm beim Anheben des Glieds, bei `n_close` siehe „Offen“.
- **Kosten** (852 × 393). Grenze ist der teuerste ältere Film `kette`:

| Film | Zeichenaufrufe | Dreiecke |
|---|---|---|
| `kette` (Grenze) | 132 | 273.181 |
| `c_close` | 53 | 200.182 |
| `n_close` | 65 | 221.668 |
| `j_open` | 64 | 76.064 |

- **Klassen und Gruppen:** Schattenklinge allein, Arkanistin zu zweit und Seelenruferin zu viert, je sieben Zeitpunkte. Kosten gleich, keine Fehler. In keinem der Filme tritt die Gruppe auf.
- **Laufende Wiedergabe:** alle drei Filme mit `e2e/filmlauf.mjs` im Spiel über `?debug&film=…` von Anfang bis Ende abgespielt (852 × 393, niedrige Qualität). Untertitel und Bild passten an den Haltepunkten zusammen, jeder Film endete mit „done“. Einzige Fehlermeldung in der Konsole: der Kontodienst, der hier nicht lief.
- **Tests:** Typprüfung ohne Fehler. `film`, `film.scenes` und `film.late` 66 bestanden, `laden` 24 bestanden, Grenzen unverändert. Auslöser und Rückkehr ins Spiel deckt `film.late` ab.

## Offen

- **Abnahme am Gerät:** Bilder je Sekunde, Klang und Musik hat niemand auf einem echten Handy oder PC gesehen und gehört. Hier lief alles ohne Grafikkarte, und die Lautstärken sind nach Gefühl gesetzt.
- **Mehrspieler:** kein Durchlauf mit zwei oder vier verbundenen Spielern.
- **Auslöser im Ablauf:** nur über die Tests geprüft, nicht durch Spielen bis zu der Stelle.
- **`n_close`:** Im letzten Bild liegt Runas linke Hand bis zu 11 cm neben der Reling, im Bild ist das winzig. Die fernen Häuser an der Küste sind im Dunst sehr einfach.
- **`j_open`:** Alma grinst, weil ihr Gesicht im Spiel so gebaut ist. Neben den drei anderen wirkt das eher unheimlich als lustig.

## Wünsche an Reesas Stimme

Noch nichts aufgenommen. Falls die Filme später eine Stimme bekommen, je Film ein Text mit höchstens 250 Zeichen:

- **`c_close`:** „Arnulf und Frauke haben hundert Jahre lang gehämmert. Heute legen sie die Hämmer weg. Das letzte Glied lässt Frauke einfach fallen. Und dann sehen die beiden zum ersten Mal in Ruhe zu, wie die Sonne aufgeht.“
- **`n_close`:** „Drei Feuer brennen, und der Nebel reißt auf. Swantje rudert voraus, die anderen kommen hinterher. Runa zählt die Boote, bis das letzte vorbei ist. Dann nimmt sie den Hut ab und lässt das Steuer los.“
- **`j_open`:** „Jorid hat gezeichnet, bis das Brett voll war. Dann kam es ihr entgegen. Brannoc hat es gehalten und ausgetrunken. Aber seht euch die vier Gesichter gut an. Ihr werdet ihnen begegnen.“
