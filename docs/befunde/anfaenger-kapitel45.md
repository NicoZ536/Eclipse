# Kapitel 4 und 5 als Anfänger (Session R)
Gespielt mit eingeschalteten Kapiteln (`/?kapitel`), Basis e7d05d06, Vorbild ist `anfaenger-kapitel1.md`. Alle Tipps in Portal, Gesprächen, Segen und Abrechnung waren echte Berührungen. Wohin gelaufen und wie gekämpft wird, entschied der Laufbot im Zeitraffer; Texte und Bilder habe ich selbst gelesen und beurteilt. Kapitel 1 bis 3 galten als abgeschlossen, der Held trug seltene Ausrüstung seines Levels.

![Vorher links, nachher rechts](anfaenger-kapitel45.jpg)

## Wie weit
| Lauf | Kapitel | Ergebnis |
|---|---|---|
| Hochkant 393x660, Wächter | 4 und 5 | bis zum Herz der Eclipse, 2 Niederlagen in Kapitel 5 |
| Quer 844x390, Arkanist | 4 ganz, 5 bis zur dritten Etappe | dort abgebrochen, siehe „Nicht geprüft“ |
| Hochkant 393x852, Seelenrufer, korrigierte Fassung | 4 | bis Karhaz, 1 Niederlage |
| Quer 844x390, Schattenläufer, korrigierte Fassung | 5 | bis zum Herz der Eclipse, 1 Niederlage |

## Verständlich
- **Wohin und warum:** Jeder Hauptauftrag folgt aus dem vorigen. Boten, Schlitten, Schmiede, Kettenglieder, Feuer, Karhaz; danach Tor, Dienstbuch, Schlüssel, Winden, Anker, Herz. Vorher sagt es ein Bewohner, danach die Abrechnung.
- **Regeln der Bosse** nennt Ysolde vor dem Kampf, Talla wiederholt sie vor dem Herz.
- **Kein toter Knopf, keine Sackgasse,** keine Seitenfehler, keine fehlenden Texte. Neuladen mitten im Kapitel verlor nichts.
- **Wiederholungen:** Unter drei Angeboten waren immer mindestens zwei noch nie gespielte. Nie kam zweimal dieselbe Art hintereinander.

## Behoben
1. **Geschichte unter der Segenswahl.** Was man gerade gefunden hat, etwa „Ysolde liest vor: …“, kam als Meldung genau dann, wenn sich die Segenswahl öffnete. Quer verdeckte sie deren Überschrift, und sie verschwand, während man die Karten las. Jetzt steht der Satz im Fenster selbst, bis man gewählt hat. Gilt für alle Kapitel.
2. **Meldungen auf der Abrechnung.** Wer gleich durch das Portal ging, sah den letzten Satz auf „Auftrag erfüllt!“ liegen. Die Abrechnung räumt Meldungen aus dem Lauf jetzt weg und nennt dafür selbst, was der Auftrag bewirkt hat („Jetzt wisst ihr, wo die Anker sind und wer den Schlüssel hat“).
3. **Tor der Splitter:** Das Portal sagte „Feuer halten. Haltet das Feuer, bis der letzte Angriff vorbei ist“, obwohl es dort kein Feuer gibt. Jetzt „Verteidigung. Setzt die Splitter ein. Beschützt das Schloss, bis das Tor offen ist. Es kommen sechs Angriffe.“ Dasselbe galt für den Marktplatz in Kapitel 2.
4. **Geleit:** „Bringt jemanden sicher ans Ziel“ verschwieg die drei Orte, die Angriffe und den Rückweg. Jetzt steht beides da.
5. **Feuer für die Verirrten:** „Sie haben das Feuer gesehen, von dort kommen sie!“ klang nach der gesuchten Familie, gemeint waren Verlorene. Jetzt „Das Feuer lockt Verlorene an.“
6. **Wellen:** In Siegelaufträgen stand während der Kämpfe nur „Überlebt – Welle 2 von 3“. Jetzt „Schlagt die Bolzen heraus · Welle 2 von 3“. Das war auch in Kapitel 1 aufgefallen.
7. **Dunkle Stunde:** Nach dem ersten Riss kamen drei Meldungen auf einmal, zwei sagten dasselbe, ebenso beim letzten Riss. Jetzt je eine.
8. **Reesas Laternen und Brannocs Hammer:** Wer an einem solchen Wunsch scheiterte oder ihn abbrach, bekam ihn mehrere Etappen lang nicht mehr angeboten, obwohl der Bewohner weiter darum bat. Jetzt kommt er bald wieder.
9. **Überschriften der Segen:** „Das Siegel bricht“ bei Waffenständern und Kettengliedern heißt „Lohn des Kampfes“, „Warm für den Weg“ gibt es nur noch bei Brennholz.

Tests: `tests/chapters.guide.test.ts`, `tests/meta.chapters.late.test.ts`. Das Wegräumen auf der Abrechnung (2) und die Darstellung im Fenster (1) sind an Bildern geprüft, im korrigierten Querlauf lag nichts mehr übereinander.

## Schwierigkeit
| Abschnitt | Held gegen Auftrag |
|---|---|
| Kapitel 4, Anfang | 17 gegen 16 |
| Kapitel 4, Karhaz | 19 gegen 21 |
| Kapitel 5, Anfang | 19 bis 21 gegen 21 |
| Kapitel 5, Mitte | 21 gegen 23 |
| Herz der Eclipse | 22 gegen 26 |

Der Anstieg ist gleichmäßig, aber der Held fällt in Kapitel 5 immer weiter zurück. Das Portal warnt mit „gewagt“. Alle vier Niederlagen lagen dort, wo der Auftrag über dem Level des Helden lag. An den Zahlen habe ich nichts geändert: Ein Bot sagt wenig darüber, wie schwer es sich für Menschen anfühlt.

## Vorschläge, nicht umgesetzt
1. **Mehr Erfahrung in Kapitel 5.** Ein bis zwei Level mehr bis zum Herz, etwa über die Hauptaufträge, damit niemand vier Level darunter ankommt.
2. **„Siegel brechen“ als Name der Art** passt nicht zu Krügen, Schloten und Waffenständern. „Drei Kämpfe“ oder „Zerstörung“ träfe es besser, betrifft aber alle Kapitel.
3. **Hochkant fehlt der Grund des Auftrags** auf kleinen Geräten weiterhin, wie schon in Kapitel 1 vermerkt.

## Nicht geprüft
- Echte Geräte, Ton, ein Mensch ohne Vorwissen, Gemeinschaftsspiel.
- Laufen und Kämpfen mit dem Finger, das übernahm der Bot.
- Der erste Querlauf blieb in Kapitel 5 beim Aufbrechen stehen. Zur selben Zeit habe ich Quelldateien geändert, aus denen die Seite gerade lud. Das ist die wahrscheinliche Ursache, nachgewiesen ist sie nicht. Im zweiten Querlauf bis zum Ende trat es nicht wieder auf.
- Die Änderungen 4 (Wortlaut) und 8 kamen nach den Kontrollläufen und sind nur mit Tests geprüft.
