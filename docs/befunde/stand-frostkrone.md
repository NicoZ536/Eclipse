# Stand mit Etappe 1 „Die Frostkrone“, ruht

Zweig `claude/eclipse-j-inhalte`, Grundlage Fassung 43 (`main`, 58c4fe03). `RELEASED = 1` steht in einem eigenen Commit (b68e5a72). Nimmt man ihn zurück, ist es eine Fassung ohne neue Etappe.

**Reihenfolge geändert:** Zuerst werden die Missionen des Grundspiels umgebaut (`docs/MISSIONEN.md` auf `claude/kind-ptolemy-tos089`). Dieser Stand ruht bis dahin und wird dann darauf gehoben. Eine Fassungsnummer hat er noch nicht.

## Ergebnis: in sich fertig und geprüft
| Frage | Antwort |
|---|---|
| Kapitel ganz spielbar? | ja, zweimal von Reesas Bitte bis zu ihrem Dank im Browser |
| Etwas aus den Etappen 2 bis 8 sichtbar? | nein, drei Spielstände geprüft |
| Kapitel 1 bis 5 unverändert? | ja |
| Zurück auf Fassung 43? | ohne Verlust |
| Erstes Laden | 13 kB mehr bis zum Titel, sonst gleich |

## Eingemischt
Fassung 43 und `kind-ptolemy-tos089` (4bff0ee2), `h-beute` bis f423f6be, `m-bewohner` bis 4e423060, `k-animationen` 2cc1bea2, `r-kapitel23` bis e2247b4f, `s-kapitel45` 5a980621.

**Nicht dabei:** die Nachbesserung der Anzeige von `q-stationen` (96176ec0). Dort ist die CI rot: Der neue Prüflauf `e2e/anzeige.mjs` findet bei großer Schrift am PC Meldungen, die gar nicht zu sehen waren. Die Kapitel von P, L, I und das Land im Morgen sind wie gewünscht nicht dabei.

Bei `h-beute` war die CI zuletzt ebenfalls rot, aber an einer Stelle, die der Zweig nicht berührt: `tests/server.deploy.test.ts` brach beim Sichern der Datenbank mit „not an error“ ab. Hier ist derselbe Test in allen drei Durchgängen grün. Er sollte trotzdem beobachtet werden.

## Gefunden und behoben
**Nach jedem Auftrag hieß es, der Boss sei besiegt.** Die Tafel am Ende eines Laufs nannte nach jedem gewonnenen Auftrag den Boss des Gebiets, in der Zitadelle sogar „Die Sonne ist frei!“. In der Frostkrone stand dort nach „Linns Sachen“, dass Edda besiegt ist, bevor man sie getroffen hat. **Das ist seit Fassung 42 auch in den Kapiteln 1 bis 5 live.** Jetzt steht dort „Auftrag erfüllt!“, und der Boss wird nur genannt, wenn er in diesem Lauf gefallen ist. Lange Namen brechen um, statt über den Rand der Sonnenscheibe zu laufen.

**Der Schalter ließ sich nicht mehr ausschalten.** Mit `RELEASED = 1` hätte `VITE_ETAPPEN=0` nichts bewirkt, und die Prüfungen „alles aus“ hätten still Etappe 1 mitgeprüft. Die Angabe geht jetzt vor.

## Durchgespielt
`node e2e/kapitellauf.mjs <ordner> --kapitel frostcrown --size 393x852` und `--size 852x393`: echte Tipps in Portal, Gesprächen und Ergebnis, der Laufbot kämpft im Zeitraffer.

| | hochkant, Wächter | quer, Arkanist |
|---|---|---|
| Läufe | 20, davon 3 verloren | 20, davon 3 verloren |
| Etappen, Boss, Heimkehr, Gespräche danach | alle | alle |
| Neu laden nach dem zweiten und siebten Auftrag und mitten im Lauf | alles da | alles da |
| Fehler in der Konsole | keine | keine |

Beide Helden trugen nur seltene, nicht verstärkte Stücke. Wer die Kapitel wirklich gespielt hat, verliert weit seltener: 3 von 139 Läufen (`kapitel-frostkrone.md`). Nach jeder Niederlage half Unverwundbarkeit weiter.

Die Bilder sind durchgesehen, die Gespräche stehen in sinnvoller Reihenfolge. Was der Prüfer sonst meldete, sind keine Fehler: Der Hinweis „Expedition unterbrochen“ liegt mit Absicht über dem Titel, und die Reisekarte läuft hochkant unter dem Blatt weiter.

![Portal, Halvar, Schlitten, Edda; rechts quer](stand-frostkrone.jpg)

## Weitere Prüfungen
| Was | Ergebnis |
|---|---|
| Ganze Suite mit `RELEASED = 0` | 7372 Tests grün |
| Ganze Suite mit `RELEASED = 1` | 7372 Tests grün |
| `e2e/etappen.mjs`, 184 Namen aus den Etappen 2 bis 8 | 0 Treffer: neues Spiel (1.699 Zeilen), Kapitel 3 (1.734), nach allen fünf Kapiteln (1.788) |
| Kapitel 1 bis 5 gegen Fassung 43: 120 Karten, 104 Gegner, 596 Fähigkeiten, 100 Funde, 3 ganze Läufe | gleich |
| Hierher → 43 → hierher mit dem echten Code von 43: vor, mitten in und nach der Frostkrone, vier Klassen | 12 Stände, danach alles wie zuvor. Fassung 43 zeigt solange das Gebiet und Linns Laterne nicht |
| Datenbank | Schema unverändert |
| Bis zum Titel zu laden | 1,521 statt 1,508 MB; mit Hintergrund 3,17 statt 3,29 MB |

## Was sich für alle ändert, sobald Etappe 1 an ist
Wer das Herz der Eclipse besiegt hat, bekommt auf freien Expeditionen in den alten Gebieten nur noch ein Zehntel der Erfahrung. So reicht der Weg bis Level 30 über alle Etappen. Beute und Gold bleiben gleich. **Wer heute im Endspiel ist, wird das bemerken;** es gehört darum in die Patchnotes.

## Vorschlag für die Patchnotes
- Neues Kapitel nach dem Herz der Eclipse: Zieht hinauf in die Frostkrone.
- Oben ist es bitterkalt. Bleibt in Bewegung von Feuer zu Feuer.
- Zieht Linns Schlitten durch den Schneesturm und stellt euch Edda, der Amme.
- Neue Waffen, Rüstungen und Einzelstücke, die es nur dort gibt.
- Nach dem Herz der Eclipse bringen alte Gebiete weniger Erfahrung, neue Kapitel führen euch weiter.

## Was fehlt
- **Eigener Kartenabschnitt je Auftrag:** Die Frostkrone verteilt ihre 16 Aufträge auf wenige gemeinsame Ausschnitte. Nach dem neuen Vertrag bekommt jeder seinen eigenen, ohne Hin- und Herlaufen.
- Nach dem Umbau neu zu prüfen: Kapitel ganz im Browser, Zeit und Härte, Kartenvergleich, Umzug auf den Server mitten im Lauf. Die Zahlen in diesem Bericht gelten dann nicht mehr.
- Nicht eingemischt: die Kapitel für Wüste, Nebelmeer, Unterstadt und Land im Morgen sowie die Nachbesserung der Anzeige (siehe oben).

## Einzeln übernehmbar, betrifft das veröffentlichte Spiel
`9b62824d`: Die Tafel am Ende meldet nach gewöhnlichen Aufträgen nicht mehr den Boss als besiegt. Der Commit hängt nicht an der Frostkrone.

## Offen
- Nichts davon lief auf einem echten iPhone.
- Zu mehreren hat Session H Schlittenzug und Edda über den echten Dienst geprüft (`kapitel-frostkrone.md`), auf diesem Stand nicht noch einmal.
- Klang: Edda und das Gebiet nutzen vorhandene Musik (`klang-etappen.md`).
