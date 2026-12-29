# Filme, Paket Z3: `c_close`, `n_close`, `j_open`

Alle drei Filme sind gebaut und in `src/film/live.ts` freigegeben. Sie kommen ohne Stimme aus, die Untertitel erzählen allein.

## Fertig

| Film | Länge | Was zu sehen ist |
|---|---|---|
| `c_close` | 37 s | Arnulf und Frauke legen am großen Nagel ihre Hämmer weg. Frauke macht das letzte Glied los und lässt es fallen. Es landet auf einem leeren Feld neben einer Vogelscheuche. Oben geht die Sonne auf. |
| `n_close` | 37 s | Drei Signalfeuer brennen, der Nebel reißt auf. Swantje rudert mit dem ersten Boot voraus. Runa zählt die Boote, nimmt den Hut ab und lässt das Steuer los. |
| `j_open` | 29 s | Jorid nagelt ihre Zeichnungen an, bis das Brett zu voll ist und kippt. Brannoc hält es mit der Eisenhand und trinkt aus. Die Kamera fährt an den Blättern entlang, dann sehen Rurik, Gerlind, Baldur und Alma in die Kamera. Am Ende hängen nur diese vier. |

Dateien: je Film `src/film/<id>.ts` und `src/render/film/sets/<id>.ts`. Dazu kommen fünf eigene Bausteine in `src/render/film/cast/`, die nur diese Filme benutzen:

- `touch.ts`: Hände, die an einem Punkt in der Szene anfassen. Reicht der Arm nicht, geht der Körper mit.
- `fingers.ts`: Hände mit beweglichen Fingern. Im Spiel sind die Hände der Figuren starr; hier öffnen, beugen und spreizen sie sich je Bild.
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

## Nachgebessert nach der Durchsicht der Leitung

**`c_close`**
- Hände: Arnulf hält seine Hand offen hin, Frauke legt ihre hinein, beide schließen die Finger. Der Ausschnitt ist enger, die Schürzen stehen nur noch am Rand.
- Glied: Frauke umfasst beide Längsseiten, sackt unter dem Gewicht ein und lehnt sich zurück. Beim Loslassen gehen die Hände sichtbar auf.
- Gesicht: Das Licht kommt jetzt von vorn, Nase, Augen und Ausatmen sind zu lesen.
- Untertitel: „Frauke hält die Luft an. Gleich müsste die Sonne fallen.“ und danach „Aber die Sonne bleibt oben.“

**`n_close`**
- Runas Haar hat Scheitel, Strähnen und Ansatz, der harte Schatten auf der Stirn ist weg.
- Der Hut hängt rechts neben dem Rad aus ihrer Hand, die Finger liegen auf der Krempe. Beim Abnehmen verdeckt er ihr Gesicht nur noch für einen Augenblick.
- Die Einstellung am Rad zeigt Gesicht, Hut, Rad und die Hand, die loslässt.
- Swantje war schon an zwei Riemen, die Kamera verdeckte den zweiten. Sie steht jetzt hinter dem Boot; beide Blätter tauchen gleichzeitig ein.
- Das Dorf am Ufer hat zwölf verschieden große Häuser in drei Gruppen, dazu Kiefern und Masten.

**`j_open`** nach denselben Maßstäben: Jorid hält den Nagel mit den Fingern und streicht das Blatt mit der flachen Hand glatt, Brannoc hält das Brett mit gespreizter Eisenhand.

## Geprüft

- **Standbilder:** jeder Film alle 0,5 s im Handyformat 852 × 393 angesehen, nach der Nachbesserung noch einmal alle 0,75 s, dazu Gesichter, Hände und Füße vergrößert (bis zur vierfachen Pixeldichte), Stichproben in 1600 × 900 und im Hochformat 393 × 852.
- **Bewegung:** mit einem eigenen Messwerkzeug (nicht im Projekt) nach Rucken und verfehlten Griffen gesucht. Rucke: keine. Verfehlte Griffe bei `j_open`: höchstens 3,3 cm, fünf Bilder lang, beim Knien. Bei `c_close` höchstens 4,1 cm beim Anheben des Glieds. Bei `n_close` höchstens 4,5 cm an den Riemen; größere Werte gibt es nur, während eine Hand frei unterwegs ist.
- **Kosten** (852 × 393). Grenze ist der teuerste ältere Film `kette`:

| Film | Zeichenaufrufe | Dreiecke |
|---|---|---|
| `kette` (Grenze) | 132 | 273.181 |
| `c_close` | 53 | 200.312 |
| `n_close` | 64 | 224.759 |
| `j_open` | 64 | 79.315 |

- **Klassen und Gruppen:** Schattenklinge allein, Arkanistin zu zweit und Seelenruferin zu viert, je sieben Zeitpunkte. Kosten gleich, keine Fehler. Nach der Nachbesserung wiederholt mit der voreingestellten Klasse zu viert. In keinem der Filme tritt die Gruppe auf.
- **Laufende Wiedergabe:** alle drei Filme mit `e2e/filmlauf.mjs` im Spiel über `?debug&film=…` von Anfang bis Ende abgespielt (852 × 393, niedrige Qualität). Untertitel und Bild passten an den Haltepunkten zusammen, jeder Film endete mit „done“. Einzige Fehlermeldung in der Konsole: der Kontodienst, der hier nicht lief.
- **Tests:** Typprüfung ohne Fehler. `film`, `film.scenes` und `film.late` 66 bestanden, `laden` 24 bestanden, Grenzen unverändert. Auslöser und Rückkehr ins Spiel deckt `film.late` ab.

## Offen

- **Abnahme am Gerät:** Bilder je Sekunde, Klang und Musik hat niemand auf einem echten Handy oder PC gesehen und gehört. Hier lief alles ohne Grafikkarte, und die Lautstärken sind nach Gefühl gesetzt.
- **Mehrspieler:** kein Durchlauf mit zwei oder vier verbundenen Spielern.
- **Auslöser im Ablauf:** nur über die Tests geprüft, nicht durch Spielen bis zu der Stelle.
- **`n_close`:** Dort, wo im Spiel Runas Schlüssel hängt, bleiben auf der Weste ein paar kleine dunkle Reste.
- **`j_open`:** Alma grinst, weil ihr Gesicht im Spiel so gebaut ist. Neben den drei anderen wirkt das eher unheimlich als lustig.

## Wünsche an Reesas Stimme

Noch nichts aufgenommen. Falls die Filme später eine Stimme bekommen, je Film ein Text mit höchstens 250 Zeichen:

- **`c_close`:** „Arnulf und Frauke haben hundert Jahre lang gehämmert. Heute legen sie die Hämmer weg. Das letzte Glied lässt Frauke einfach fallen. Und dann sehen die beiden zum ersten Mal in Ruhe zu, wie die Sonne aufgeht.“
- **`n_close`:** „Drei Feuer brennen, und der Nebel reißt auf. Swantje rudert voraus, die anderen kommen hinterher. Runa zählt die Boote, bis das letzte vorbei ist. Dann nimmt sie den Hut ab und lässt das Steuer los.“
- **`j_open`:** „Jorid hat gezeichnet, bis das Brett voll war. Dann kam es ihr entgegen. Brannoc hat es gehalten und ausgetrunken. Aber seht euch die vier Gesichter gut an. Ihr werdet ihnen begegnen.“
