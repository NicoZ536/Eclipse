# Filme am Ende der Kapitel

Bauplan für die vier Kapitelenden und den Schlussfilm. Grundlage: `docs/ANFANG.md` (Technik, Regie), `docs/GESCHICHTE.md` (Handlung), `docs/GRAFIKSTIL.md` (Aussehen).

## Ablauf
Boss besiegt → Ergebnis → „Zurück ans Feuer“ → Film → Zuflucht. Der Film baut sich hinter dem Ergebnis vor, die Zuflucht hinter dem Film.

- **Wann:** nach dem Auftrag, der ein Kapitel abschließt (`quest.step === 'boss'`, erfüllt). Diesen Auftrag gibt es je Kapitel nur einmal, darum braucht es keinen eigenen Merker. Freie Expeditionen und spätere Siege zeigen nichts.
- **Schalter:** nur mit Kapiteln (`CHAPTERS_LIVE`, `?debug&kapitel`).
- **Koop:** Film und Darsteller ergeben sich aus dem gemeinsamen Lauf (`src/app/chapterFilm.ts`), darum sehen alle dasselbe, auch wer das Kapitel schon kannte. Jeder kann für sich überspringen. Bricht die Gruppe wieder auf oder verschwindet der Raum, endet der Film sofort.
- **Ton:** keine Stimme, nur vorhandene Musik und Geräusche. Die Untertitel erzählen im Präsens und mit „ihr“. Weil sie allein die Geschichte tragen, stehen sie hier auch, wenn Untertitel abgeschaltet sind.
- **Gespräche** im Hof und nach dem Herzen (`ending.ts`) bleiben, wie sie sind. Die Filme zeigen, was dort besprochen wird, und wiederholen es nicht.

## Kapitelenden (je 23 s)
Aufbau immer gleich: Reesa gibt den Splitter ins Feuer · die Splitter finden sich, das Feuer flammt auf · der Hof antwortet · Blick auf das nächste Ziel.

| Film | Ins Feuer | Der Hof antwortet | Das nächste Ziel |
|---|---|---|---|
| `k_woods` | „Reesa legt den Splitter des Hirsches zu ihrem eigenen ins Feuer.“ | Talla reißt den Arm hoch, Brannoc blickt auf. „Viele sind losgezogen. Ihr seid die Ersten, die mit einem Splitter zurückkommen.“ | Ein Lichtstrahl fliegt über das dunkle Land zur Stadt. „Der Splitter leuchtet in Richtung Valtheris.“ „In dieser toten Stadt liegt der zweite.“ |
| `k_valtheris` | „Der Splitter aus Valtheris kommt dazu. Jetzt sind es drei mit dem von Reesa.“ | Das Licht läuft über die Mauer, die Verlorenen davor wenden sich ab. „Das Licht reicht nun bis vor die Mauer, und die Verlorenen dort weichen zurück.“ | Die Kamera sinkt durchs Wasser. „Der nächste Splitter liegt unter Wasser, im Versunkenen Heiligtum.“ „Dort wartet das Ertrunkene Orakel.“ |
| `k_sanctum` | „Auch der Splitter des Orakels liegt jetzt im Feuer.“ | Maera hebt den Blick und lächelt. „Das Wasser im Heiligtum sinkt. Maera kann endlich zu ihrem Bruder Joren.“ | Karhaz auf dem Thron. „Den letzten Splitter hat Fürst Karhaz.“ „Er lebt noch, und er sitzt in den Aschelanden.“ |
| `k_ashlands` | „Karhaz ist besiegt. Reesa legt seinen Splitter zu den anderen.“ | Ein Strahl steigt vom Feuer zur schwarzen Sonne. „Alle fünf Splitter sind wieder zusammen, zum ersten Mal seit hundert Jahren.“ | Die Zitadelle, darüber die Sonne an der Kette. „Mit ihnen lässt sich die Zitadelle öffnen.“ „Dort hängt die Sonne an der Kette.“ |

## Schlussfilm `k_citadel` (63 s)
| # | Bild | Text |
|---|---|---|
| 1 | Die Kette spannt sich, reißt, die Glieder fliegen davon. Die schwarze Sonne wird wieder golden. | „Die Kette ist zerrissen.“ „Die Sonne ist frei.“ |
| 2 | Die Sonnenhüter sehen sich an, nehmen sich an der Hand und heben die Sonne. | „Auch die beiden Sonnenhüter sind es.“ „Ab heute führen sie die Sonne wieder über den Himmel.“ |
| 3 | Das Licht läuft vom Horizont über die Stadt und die Felder. | „Es wird Tag.“ „Zum ersten Mal seit hundert Jahren scheint die Sonne auf Valtheris.“ |
| 4 | Das Schlachtfeld aus dem Anfangsfilm. Die Verlorenen heben den Kopf, knien und legen sich hin; ihre Augen verlöschen. | „Die Verlorenen spüren die Wärme.“ „Sie legen sich hin und schlafen ein.“ |
| 5 | Fahrt an den Gesichtern hinter der Hofmauer entlang. | „In der Letzten Glut stehen alle an der Mauer.“ „Außer Reesa hat noch keiner einen Morgen gesehen.“ |
| 6 | Reesa mit geschlossenen Augen. Sie öffnet sie, lächelt, legt die Hand auf die Brust; ihre Laterne verblasst im Tageslicht. | „Reesa war sieben, als sie die Sonne zum letzten Mal gesehen hat.“ „Hundert Jahre lang hat sie auf diesen Morgen gewartet.“ |
| 7 | Alle von hinten vor der Sonne, die Kamera steigt über sie hinweg. | „Ihr habt ihr die Sonne zurückgebracht.“ „Ihr und allen anderen auch.“ |

## Dateien und Prüfen
`src/film/chapters.ts` (Drehbuch) · `src/film/shotsChapters.ts` (Kamera) · `src/render/film/sets/court.ts` (Hof) · Ergänzungen in `hill.ts`, `field.ts`, `heaven.ts` · `src/app/chapterFilm.ts` (wann, wer) · `tests/film.chapters.test.ts`

Standbilder: `node e2e/film.mjs ziel.png --film k_woods --t 3,8,12,20` · Abspielen: `?debug&film=k_woods` · Bilder: `docs/befunde/kapitelfilm-*.jpg`
