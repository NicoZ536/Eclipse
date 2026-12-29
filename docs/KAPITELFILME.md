# Filme am Ende der Kapitel

Bauplan für die vier Kapitelenden und den Schlussfilm. Grundlage: `docs/ANFANG.md` (Technik, Regie), `docs/GESCHICHTE.md` (Handlung), `docs/GRAFIKSTIL.md` (Aussehen).

## Ablauf
Boss besiegt → Ergebnis → „Zurück ans Feuer“ → Film → Zuflucht. Der Film baut sich hinter dem Ergebnis vor, die Zuflucht hinter dem Film.

- **Wann:** nach dem Auftrag, der ein Kapitel abschließt (`quest.step === 'boss'`, erfüllt). Diesen Auftrag gibt es je Kapitel nur einmal, darum braucht es keinen eigenen Merker. Freie Expeditionen und spätere Siege zeigen nichts.
- **Schalter:** nur mit Kapiteln (`CHAPTERS_LIVE`, `?debug&kapitel`).
- **Koop:** Film und Darsteller ergeben sich aus dem gemeinsamen Lauf (`src/app/chapterFilm.ts`), darum sehen alle dasselbe, auch wer das Kapitel schon kannte. Wer beim Boss nur mitgereist ist und im eigenen Kapitel noch nicht so weit war (`visiting` in `src/meta/run.ts`), kommt gleich ans Feuer und sieht den Film nach seinem eigenen Bosskampf. Übersprungen wird gemeinsam, erst wenn alle Zuschauer zustimmen (`docs/ZUSAMMENSPIEL.md`, „Gemeinsame Filme“). Bricht die Gruppe währenddessen wieder auf, endet der Film sofort.
- **Ton:** Reesa erzählt selbst, mit derselben Stimme wie im Anfangsfilm (Ich-Form, zu den Helden „ihr“), dazu vorhandene Musik und Geräusche, die ihr weichen. Untertitel folgen der Einstellung. Ist die Stimme nicht zu hören (stumm, Lautstärke null, Ton vom Browser gesperrt, Aufnahme nicht geladen), stehen sie immer da; das gilt für alle Filme.
- **Laden:** Die Aufnahmen eines Films kommen erst, wenn er ansteht, also nach dem Sieg über den Boss hinter dem Ergebnis: je Kapitelende rund 100 kB, für den Schlussfilm 258 kB.
- **Was Reesa weiß:** Dass Karhaz lebt, erzählt ihr die Gruppe erst nach dem Film im Hof. In `k_sanctum` befürchtet sie es darum nur.
- **Gespräche** im Hof und nach dem Herzen (`ending.ts`) bleiben, wie sie sind. Die Filme zeigen, was dort besprochen wird, und wiederholen es nicht.

## Kapitelenden (24 bis 26 s)
Aufbau immer gleich: Reesa gibt den Splitter ins Feuer · die Splitter finden sich, das Feuer flammt auf · der Hof antwortet · Blick auf das nächste Ziel. Die letzte Einstellung ist so lang, wie Reesa spricht.

| Film | Ins Feuer | Der Hof antwortet | Das nächste Ziel |
|---|---|---|---|
| `k_woods` | „Ich lege den Splitter des Hirsches zu meinem ins Feuer.“ | Brannoc blickt auf, Talla reißt den Arm hoch. „Viele sind losgezogen. Ihr seid die Ersten, die mit einem Splitter zurückkommen.“ | Ein Lichtstrahl fliegt über das dunkle Land zur Stadt. „Euer Splitter leuchtet in Richtung Valtheris. Dort, in der toten Stadt, liegt der zweite.“ |
| `k_valtheris` | „Jetzt kommt der Splitter aus Valtheris dazu. Mit meinem sind es drei.“ | Das Licht läuft über die Mauer, die Verlorenen davor wenden sich ab. „Unser Licht reicht nun bis vor die Mauer. Seht, die Verlorenen weichen zurück.“ | Die Kamera sinkt durchs Wasser. „Der nächste Splitter liegt unter Wasser, im Versunkenen Heiligtum. Dort wartet das Ertrunkene Orakel auf euch.“ |
| `k_sanctum` | „Jetzt gebe ich auch den Splitter des Orakels ins Feuer.“ | Maera hebt den Blick und lächelt. „Das Wasser im Heiligtum sinkt. Endlich kann Maera zu ihrem Bruder Joren.“ | Karhaz auf dem Thron. „Einer fehlt noch. Ich fürchte, den hat Fürst Karhaz. Dann lebt er noch, draußen in den Aschelanden.“ |
| `k_ashlands` | „Karhaz ist besiegt. Ich lege seinen Splitter zu den anderen.“ | Ein Strahl steigt vom Feuer zur schwarzen Sonne. „Alle fünf Splitter sind wieder zusammen. Zum ersten Mal seit hundert Jahren.“ | Die Zitadelle, darüber die Sonne an der Kette. „Mit ihnen öffnet sich die Zitadelle. Dort hängt die Sonne an der Kette. Holt sie uns zurück.“ |

## Kapitel nach dem Ende (ohne Stimme)
Untertitel im Präsens und mit „ihr“, dazu vorhandene Musik. `f_close` schließt die Frostkrone, `f_sands` die Wüste (24 s, `src/film/sands.ts`, Schauplatz `src/render/film/sets/dunes.ts`):
| # | Bild | Text |
|---|---|---|
| 1 | Nesrin steht am Fuß ihres Turms, die Gruppe davor. | „Zum ersten Mal seit hundert Jahren verlässt Nesrin ihren Turm.“ |
| 2 | Den Weg hinunter geht eine Lampe nach der anderen an. | „Wer jetzt noch in der Wüste unterwegs ist, findet nach Hause.“ |
| 3 | Tarik mit seinem Gepäck, hinter den Dünen ein heller Streifen. | „Und ganz hinten über den Dünen wird es ein bisschen heller.“ |

## Schlussfilm `k_citadel` (67 s)
| # | Bild | Text |
|---|---|---|
| 1 | Die Kette spannt sich, reißt, die Glieder fliegen davon. Die schwarze Sonne wird wieder golden. | „Die Kette ist zerrissen. Die Sonne ist frei.“ |
| 2 | Die Sonnenhüter sehen sich an, nehmen sich an der Hand und heben die Sonne. | „Auch die beiden Sonnenhüter sind frei. Ab heute führen sie die Sonne wieder über den Himmel.“ |
| 3 | Das Licht läuft vom Horizont über die Stadt und die Felder. | „Es wird Tag. Zum ersten Mal seit hundert Jahren scheint die Sonne auf Valtheris.“ |
| 4 | Das Schlachtfeld aus dem Anfangsfilm. Die Verlorenen heben den Kopf, knien und legen sich hin; ihre Augen verlöschen. | „Die Verlorenen spüren die Wärme. Sie legen sich hin und dürfen endlich schlafen.“ |
| 5 | Fahrt an den Gesichtern hinter der Hofmauer entlang. | „Bei uns in der Letzten Glut stehen alle an der Mauer. Außer mir hat noch keiner einen Morgen gesehen.“ |
| 6 | Reesa hält die Augen geschlossen, solange sie erzählt. Dann öffnet sie sie, spricht „Da ist sie“ im Bild, lächelt und legt die Hand auf die Brust; ihre Laterne verblasst im Tageslicht. | „Ich war sieben, als ich die Sonne zum letzten Mal gesehen habe. Hundert Jahre habe ich auf diesen Morgen gewartet. Da ist sie.“ |
| 7 | Alle von hinten vor der Sonne, die Kamera steigt über sie hinweg. | „Ihr habt sie mir zurückgebracht. Mir und allen anderen. Guten Morgen.“ |

## Dateien und Prüfen
`src/film/chapters.ts` (Drehbuch) · `public/audio/film/k_*.mp3` (Stimme; Wortlaut mit Regie in `tools/audio/film.json`) · `src/film/shotsChapters.ts` (Kamera) · `src/render/film/sets/court.ts` (Hof) · Ergänzungen in `hill.ts`, `field.ts`, `heaven.ts` · `src/app/chapterFilm.ts` (wann, wer) · `tests/film.chapters.test.ts`

Standbilder: `node e2e/film.mjs ziel.png --film k_woods --t 3,8,12,20` · Abspielen: `?debug&film=k_woods` · Zu zweit, mit verschiedenem Kapitelstand: `node e2e/kapitelende.mjs` · Bilder: `docs/befunde/kapitelfilm-*.jpg`
