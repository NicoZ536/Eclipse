# Altar der vier Wege: Klasse wechseln im selben Spielstand
Für 2.500 Gold spielt derselbe Charakter als Wächter, Schattenläufer, Arkanist oder Seelenrufer weiter. Nichts geht verloren, und zurück geht es jederzeit zum selben Preis.

![Der Altar am Weiher, vorher und nachher](altar-welt.jpg)

## So läuft es ab
1. Der Altar steht am Weiher, abseits der Kater und ihres Schilds. Er ist nach der ersten Mission nutzbar; ein kurzer Hinweis erscheint einmal. Maera erklärt ihn in einem ihrer Sätze.
2. Das Fenster zeigt vier Karten. Ein Tipp stellt den eigenen Helden in der anderen Klasse daneben und sagt, was bleibt, was ins Gepäck wandert, was man danach trägt und welche Punkte frei sind.
3. Eine Rückfrage nennt den Preis. Danach schließt sich das Fenster, der Held steht 1,15 s im Leuchten und ist verwandelt. Auf dem Altar leuchtet das Zeichen der gespielten Klasse.

| Smartphone quer (852x393) | |
|---|---|
| ![Karten](altar-quer-karten.jpg) | ![Übersicht](altar-quer-uebersicht.jpg) |
| ![Verwandelt](altar-quer-verwandelt.jpg) | ![Kampf als Arkanist](altar-quer-kampf.jpg) |
| ![Karten nach dem Wechsel](altar-quer-danach.jpg) | |

| PC (1280x720) | |
|---|---|
| ![Übersicht](altar-pc-uebersicht.jpg) | ![Verwandelt](altar-pc-verwandelt.jpg) |

## Was mit dem Spielstand geschieht
| | |
|---|---|
| Unverändert | Level, Erfahrung, Name, Geschichte, Aufträge, Zuflucht, Vorräte, Statistik, jeder Gegenstand |
| Bleibt angelegt | alles, was beide Klassen tragen können |
| Ins Gepäck | was die neue Klasse nicht tragen kann, auch über die Grenze hinaus; vorher mit Namen angekündigt |
| Punkte | beim ersten Mal alle frei; beim Zurückwechseln stehen Attribute, Talente, Fähigkeiten und Ausrüstung wie damals, inzwischen verdiente Punkte sind frei |
| Waffe und Nebenhand | die beste passende aus dem Gepäck, sonst eine schlichte Gabe im eigenen Level |
| Gold | wird genau einmal und erst nach gelungener Umrechnung abgezogen, danach wird sofort gesichert |

Neu im Spielstand sind nur zwei optionale Felder, `paths` am Charakter und `gift` am Gegenstand. `saveVersion` und Datenbank sind unverändert. Die vorige Fassung (051e166) hat einen neuen Stand geladen, verändert und gespeichert; Merkliste und Gaben waren danach noch da. Das war eine einmalige Prüfung, kein bleibender Test.

## Was sonst an der Klasse hängt
| Stelle | Ergebnis |
|---|---|
| Archiv, Heiligtum, Schmiede, Trainingsplatz, Beutewahl | lesen die Klasse bei jedem Aufruf neu, keine Änderung nötig |
| Angebote des Händlers | waren für die alte Klasse gewürfelt und werden für diesen Charakter neu gelegt; die anderer Charaktere bleiben |
| Lohn der ersten Mission | gibt es je Spielstand einmal, ein Wechsel löst ihn nicht erneut aus |
| Rangliste | speichert keine Klasse |
| Spielerkarte, Farbe, Gruppe | der Server zieht sie nach; Mitspieler sahen die neue Klasse nach gut einer Sekunde |
| Begleiter | bleibt; spielt er dieselbe Klasse, nennt die Übersicht ihn und verweist an Talla |
| Mission, Aufbruch, offene Abrechnung | Wechsel gesperrt, mit Begründung |

## Entscheidungen
- **Gemerktes geht vor.** Beim Zurückwechseln kommt die frühere Ausrüstung wieder, auch wenn inzwischen etwas Besseres für beide Klassen angelegt war. Das liegt dann im Gepäck.
- **Alle Fähigkeiten bis zum eigenen Level** sind offen, unabhängig von der Archivstufe. Sonst stünde man mit Level 12 fast ohne Fähigkeiten da.
- **Gaben** lassen sich nicht vermehren: höchstens eine je Klasse und Hand. Beim nächsten Wechsel wächst sie mit dem Level. Verkaufen und Zerlegen bringen nichts; steckt eigenes Material darin, kommt davon wie üblich nur ein Teil zurück.
- **Alte Waffe:** Liegt eine nicht gemerkte eigene Waffe mehr als acht Level zurück und ist schwächer, legt der Altar trotzdem eine Gabe an.
- **Kein Umbau an Server und Leitung.** Der Server konnte den Wechsel schon; `server/`, `src/net` und `src/ui/social` sind unberührt.
- **Zweites Gerät:** Rüstet es noch in der alten Klasse um, nachdem hier gewechselt wurde, landet das in der Merkliste der alten Klasse.
- **Ohne Startseite:** Das Fenster öffnet anders als die Häuser gleich mit den Karten, denn man kann hier nur eines tun.
- **Zwei Sätze von Maera** sagen jetzt „Heiligtum“ statt „Altar“, damit der Name eindeutig ist.

## Geprüft
- `node e2e/altar.mjs` mit echten Tipps, Maus und Tastatur (`quer`, `pc`, `taste`): zu wenig Gold, Abbruch, Bezahlen, Verwandlung, Mission mit Kampf, Sperre in der Mission, Browser neu gestartet, zurückgewechselt. Alle drei Läufe in Ordnung, `quer` und `pc` selbst angesehen.
- `node e2e/altar-zuzweit.mjs`: Mitspieler sieht die neue Klasse, Sperre beim Aufbruch, gemeinsame Mission, zweites Gerät mit demselben Stand. In Ordnung.
- Tests: `tests/meta.paths.test.ts`, `tests/world.paths.test.ts`, `tests/app.paths.test.ts`.

**Grenze:** „Neu laden“ ist als Neustart des Browsers mit demselben Speicher geprüft. Ein Neuladen direkt nach einer Mission hängt im Prüfbrowser ohne Grafikkarte, ohne Klassenwechsel genauso. Auf einem echten iPhone wurde nicht gespielt.

## Vorschlag für die Patchnotes
Nicht eingetragen, weil Nummer und Zeitpunkt mit der Veröffentlichung vergeben werden:

> Am Weiher steht der Altar der vier Wege: Für 2.500 Gold wechselt ihr dort eure Klasse, und Spielstand und Gegenstände bleiben.
