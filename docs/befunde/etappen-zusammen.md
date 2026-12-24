# Alle acht Etappen auf einem Zweig

Zweig `claude/eclipse-j-inhalte`. Alle Schalter sind aus: `RELEASED = 0` in `src/data/stages.ts`. Zum Freigeben der nächsten Etappe nur diese Zahl um eins erhöhen, im Browser und auf dem Server zugleich (beide lesen dieselbe Datei).

## Reihenfolge der Einmischung
| Schritt | Zweig | Commit |
|---|---|---|
| Fassung 40 von main | `main` | 6795b8a3 |
| E3 Jagdbrett, Nachprüfung | `l-pruefung` | aad9e444, Nachträge 23e7cc92 |
| E5 Die Kette hinauf | `s-kapitel45` | d2c798ea, Nachträge a154417b |
| E6 Das Nebelmeer | `q-stationen` | 6dba3633, Nachträge 1352296f |
| E1 Die Frostkrone | `r-kapitel23` | de26b889 |
| E2 Vereiste Türen | `i-leistung` | f283ece6 |
| E8 Das Land im Morgen | `h-beute` | 71f3d851, Nachtrag 84b7a296 |
| Fassung 41 von main | `main` | 662b1e82 |
| Bewegungen aller neuen Figuren | `k-animationen` | 9f070699 |
| E7 Die Unterstadt | `m-bewohner` | 5664d28a |
| Zweite Runde Nachträge | `r-kapitel23`, `i-leistung`, `s-kapitel45`, `k-animationen`, `q-stationen` | ab a547478e |
| Klang | `p-klang` | 679233d9, Nachtrag 9eb552e8 |
| Jagdbrett und Wüste, dritte Runde | `l-pruefung` | c6857c55 |
| Gegner halten mit den Helden Schritt | `h-beute` | 75ca2b94 |
| Fassung 42 von main (Kapitel eingeschaltet) | `main` | dc33adf0 |
| Dritte Runde Nachträge | `o-zwischengegner`, `q-stationen`, `h-beute`, `i-leistung`, `k-animationen`, `l-pruefung`, `r-kapitel23` | ab 26e1a16c, zuletzt 04ef1d57 |
| Objekte im Stapel, Kosten je Gebiet | `m-bewohner` | 94b877b3 |

E4 lag schon auf dem Zweig. Jeder Schritt ist ein eigener Commit; vor E8 und E7 lief die ganze Suite.

## Spielreihenfolge
| Etappe | öffnet sich nach | Level ohne / mit Kapiteln |
|---|---|---|
| E1 Frostkrone | Herz der Eclipse | 22 / 27 |
| E2 Türen | Edda und Reesas Gespräch zur Laterne | wie das Gebiet |
| E3 Jagdbrett | Jorids Tür | wie das Gebiet |
| E4 Wüste am Leuchtturm | elf Glieder und Jorids letztes Gespräch | 24 / 29 |
| E5 Kette hinauf | Nesrin | 25 / 30 |
| E6 Nebelmeer | Arnulf und Frauke | 26 / 31 |
| E7 Unterstadt | Runa | 27 / 32 |
| E8 Land im Morgen | Osric | 28 / 33 |

## Was sich widersprach
- **Tore:** E5 bis E8 warteten in ihren Zweigen alle auf das Herz der Eclipse. Jetzt hängt jede an der Etappe davor.
- **Schlüssel zur Kellertür:** E6 lässt ihn Runa übergeben, E7 fand ihn in einem Buch. Jetzt kommt er von Runa, und Ysolde findet heraus, dass der Rat den zweiten Schlüssel mit den Schiffen weggeschickt hat.
- **Verfrühte Hinweise:** Jorid sprach mit E2 allein schon von den Hauptleuten, mit E3 allein von Kasimir in der Wüste; Brannoc verlangte dort das zwölfte Glied. Diese Zeilen hängen jetzt an der nächsten Etappe und haben eine Fassung ohne sie.
- **Umzug auf den Server:** Fünf Zweige hatten eigene Lösungen. Es gilt die aus E6 (`src/sim/world/carry.ts`): Jede Regel meldet neben sich an, was mitgeht. Kälte, Türen, Jagd, Aufträge, Strahl, Aufstieg, Boot, Glocken, Tageslicht und früher Morgen laufen darüber. `tests/stages.carry.test.ts` meldet jeden vergessenen Merker.
- **Nummern in der Grafik:** Böden, Flächen, Geschosse und Beutekörper hatten je Zweig dieselben Nummern. Sie sind neu durchgezählt; Tests vergleichen Nummer und Reihenfolge.
- **Reisekarte:** Jeder Ort beschreibt nur seinen eigenen Rand oder Platz. Die Karte stimmt darum in jeder Stellung; quer auf dem Telefon bleibt sie mit vielen Orten lesbar groß und lässt sich schieben.
- **Namen:** Die Schmiedin aus E6 heißt Swantje (Frauke gibt es in E5), das Kurzschwert aus E8 heißt Speicherschlüssel (Kellerschlüssel ist ein Fund aus E7).

- **Erfahrung:** Mit den Kapiteln aus Fassung 42 stand man danach schon auf Level 27 und wäre in Etappe 2 auf 30 gewesen. Dafür gab es kurz zwei Lösungen, eine eigene Kurve und weniger Erfahrung je Lauf nach dem Herz der Eclipse (`LATE_XP`, von `h-beute`). Geblieben ist die zweite: Die Kurve im Spielstand ändert sich damit nicht. Level 30 kommt in den letzten Etappen, `tests/stages.curve.test.ts`.
- **Härte der Hauptleute:** Zwei Zweige erhöhten sie unabhängig voneinander. Es gilt der höhere Wert, nicht das Produkt.
- **Geschichte:** Die Satzliste aus `geschichte-gesamt.md` ist übernommen. Abweichend: Es bleibt beim Wort „Nagel“, und Peers Bruder heißt Enno, weil Falk schon der Nachname von Swantje ist.

## Nebenbei gefunden und behoben
- Mahlzeiten von Onno wirkten nach einer Einmischung nur in der ersten Mission, jetzt wieder in jeder Expedition.
- Vogelscheuchen wachten auf manchen Leveln sofort auf, weil das Aufrunden der Lebenspunkte wie ein Treffer zählte.
- Der Ton unter der Musik scheiterte, wenn die Seite länger als ein Stück stillstand. **Betrifft auch die veröffentlichte Fassung:** eine Zeile in `src/audio/under.ts` (Commit f9899fcf), einzeln übernehmbar.
- Neu: Der längste Gang verbindet die Unterstadt mit dem Land im Morgen.

## Prüfungen
| Was | Ergebnis |
|---|---|
| Typprüfung und ganze Suite, alle Etappen an | 7344 Tests grün |
| Neun Schalterstellungen, `tests/stages.positions.test.ts` | keine Hinweise, Funde, Personen oder Texte von später; jedes Tor hat eine Lösung; Level steigen je Gebiet um eins oder zwei; jede Etappe bringt Neues und nimmt nichts weg; ausgeliefert ist keine |
| Umzug auf den Server je Gebiet | Bot zieht halb gespielte Läufe um und spielt sie zu Ende |
| Reisekarte mit allen 13 Orten | hochkant, quer und PC angesehen |
| Kette, Nebelmeer, Unterstadt, Land im Morgen im Browser, quer 852 × 393, echte Tipper, Level 34 (Kette 24) | je von der Reisekarte bis Sieg und Heimkehr, keine Fehler in der Konsole; Bilder stichprobenweise angesehen |
| Spitzen dabei | Zeichenaufrufe 95 / 68 / 78 / 92, Dreiecke 143.000 / 129.000 / 155.000 / 171.000 |

In diesen Läufen wird der Held geschützt; ob die Etappen auf ihrem Level fair sind, messen die Bosstests und der Zweig von Etappe 8.

## Vor der Freigabe zu wissen
- **Datenbank:** E5 bringt Schema 3 mit (zwei neue Tabellen für die Bestenliste). Es wird beim ersten Start mit diesem Stand angelegt, auch wenn die Etappe noch aus ist.
- **Server und Browser** müssen dieselbe Zahl in `RELEASED` tragen, also gemeinsam ausgeliefert werden.

## Offen
- Neue Kapitel für Unterstadt (`i-leistung`) und Nebelmeer (`l-pruefung`) und Nachträge von `h-beute` und `r-kapitel23`: einmischen, sobald deren CI grün ist.
- Die Browserläufe von Kette, Nebelmeer, Unterstadt und Land im Morgen liefen vor der dritten Runde Nachträge.
- Auf einem echten iPhone ist nichts davon gemessen, nur im nachgestellten Fenster.
- Eigene Musik, Bosslaute und viele Effekte fehlen noch und klingen vorerst nach vorhandenen Aufnahmen. Die Liste steht in `docs/INHALTE.md`, Abschnitt 6.
- Die Aufträge vom Jagdbrett sind in der Simulation geprüft, im Browser noch nicht einzeln gespielt.
- Die Berichte `etappe5.md` bis `etappe8.md` beschreiben den Stand der einzelnen Zweige; für Tore und Level gilt diese Datei.
