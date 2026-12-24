# Veröffentlichungsprobe Etappe 1 (Die Frostkrone)

## Ergebnis: Ja
Etappe 1 kann heraus, wenn die Korrekturen von diesem Zweig (`claude/eclipse-i-leistung`) dabei sind. Einschalten: `RELEASED = 1` in `src/data/stages.ts`. Diese Zahl habe ich nicht geändert.

Ohne die Korrekturen wäre es ein Nein: Neue Spieler hätten sofort von Linns Tod gelesen, und nach einem Zurückrollen wären Funde und Siege aus der Frostkrone verloren gewesen.

**Sofort nötig, unabhängig von Etappe 1:** der hängende Geleitauftrag (Commit `209df201`). Der Fehler steckt auch in der Live-Fassung.

## 1. Stand
Js Zweig (`2f58d1bf`, alle acht Etappen, Fassung 41) ist eingemischt. Geprüft wurde mit `VITE_ETAPPEN=1` für Seite und Dienst.

## 2. Wer wird wann hingeschickt?
| Spielstand | Was er erfährt |
|---|---|
| Neues Spiel | nichts |
| Mitten in Kapitel 3 | nichts |
| Fünf Kapitel gerade beendet | erst Reesas Freude über den Sonnenaufgang, dann ihre Bitte, danach „Geht durch das Portal in die Frostkrone“ |
| Seit Fassung 40 im Endspiel | genau ein neues Gespräch mit Reesa, dann derselbe Wegweiser; nach Eddas Fall ihr Dank |

Test: `tests/stages.release1.test.ts`, mit wirklich durchgespielten Kapiteln.

**Gefunden und behoben:**
1. **Die Frostkrone stand von Anfang an überall:** auf der Reisekarte, unter den Zielen, im Handbuch und im Archiv. Auf der Karte las ein neuer Spieler, dass Karhaz’ Tochter Linn dort erfroren ist; das enthüllt erst die Haupthandlung. Nebengebiete erscheinen jetzt erst nach dem Herz der Eclipse (`src/meta/aside.ts`). Wer als Gast schon dort war, sieht sie. Die Regel gilt auch für die Etappen 2 bis 8.
2. **Drei Zustände aus Etappe 8 standen im Handbuch** („Erinnert sich“, „Im Tageslicht“, „Im Dunkeln“), auch ganz ohne Schalter.
3. In der Liste der Spielstände stand mit jeder Etappe eine höhere Zahl („2 von 6 Bossen“). Gezählt werden wieder die fünf der Haupthandlung.

**Spuren der Etappen 2 bis 8:** keine mehr. `e2e/etappen.mjs` öffnet alle Fenster samt Reitern, liest alle Gespräche und sucht nach 184 Namen späterer Orte, Gegner, Funde, Sets, Rohstoffe und Zustände: 0 Treffer in 1.766 Zeilen. `--neu` und `--mitte` prüfen dasselbe für junge Spielstände. Der Händler bot in 80 Sortimenten nichts Späteres an. Klänge habe ich nicht eigens abgehört; sie hängen an Gegnern, Orten und Zuständen, und davon ist keiner da.

## 3. Spielstand, Datenbank und Zurückrollen
| | Fassung 41 | Etappe 1 |
|---|---|---|
| `SAVE_VERSION` | 3 | 3 |
| Schema der Datenbank | 2 | 3: zwei neue Tabellen für die Bestenliste, sonst nichts geändert |
| `min_reader` | 1 | 1 |

**Zurück geht es.** Geprüft mit dem echten Code der Fassung 41, denn 42 gab es noch nicht: Ihr gebauter Dienst besteht die Selbstprüfung auf der neuen Datenbank, liest die Stände und bucht Läufe weiter, auch einen offenen aus der Frostkrone. Die Fenster mit Gepäck, Schmiede, Händler, Archiv, Heiligtum, Training und Portal öffnen ohne Fehler.

**Aber sie hätte still gestrichen, was sie nicht kennt:** Wintersilber, Eddas Fall, den Weg zur Frostkrone, Linns Laterne und die Wirkung neuer Einzelstücke und Sets. Nach dem ersten Speichern wäre das endgültig weg gewesen.

**Lösung:** Jeder Stand trägt davon eine Abschrift in Feldern, die ältere Fassungen unverändert weiterreichen (`src/meta/saving/shelf.ts`). Eine Fassung, die es wieder kennt, legt beim Laden zurück, was fehlt. Hin und zurück mit dem echten alten Code war danach alles wieder da. Doppeln kann sich nichts; was man in der alten Fassung verkauft, bleibt verkauft. Fassung 42 muss dafür nichts können. Die Ablage gilt auch für alle späteren Etappen.

**Was beim Zurückrollen trotzdem verloren geht:** eine allein begonnene, unterbrochene Reise in die Frostkrone, und Wintersilber aus einem dort noch offenen gemeinsamen Lauf. Der normale Weg wartet, bis keine Läufe mehr offen sind.

**Vor dem Zurückrollen zu wissen:** Fassung 42 zeigt Funde aus der Frostkrone ohne ihre besondere Wirkung.

## 4. Durchgespielt
Über die echte Touch-Oberfläche, mit Etappe 1:

| Lauf | Ergebnis |
|---|---|
| Frostkrone quer (852×393), Level 23 | vollständig: Reesas Bitte, Auftaktfilm, 7 Räume, Halvar, Edda in drei Phasen, Abschlussfilm, alle Gespräche daheim. Kein Fehler |
| Frostkrone hochkant (393×852), Level 23 | ebenso, kein Fehler |
| Frostkrone zu zweit, zwei Browser über den Dienst (quer und hochkant) | vollständig. Einer kommt mitten im Lauf dazu, danach ein Gast aus Kapitel 2, der seinen eigenen Stand behält. Kein Fehler |
| Kapitel 1 bis 5 hochkant | alle fünf bis zum Herz der Eclipse, 87 erfüllte Aufträge, einer hängengeblieben (siehe unten) |
| Kapitel 1 und Kapitel 5 quer | beide vollständig, eine echte Niederlage am Tor der Splitter |

Nach dem Herz der Eclipse schickt Reesa in beiden Kapitelläufen von selbst zur Frostkrone. Davor fiel im letzten Lauf nirgends ihr Name. Der hochkante Lauf hatte noch eine Stelle gezeigt: Die Auswertung nannte ab Level 20 „Linns Laterne: Besiege zuerst Edda“. Behoben.

In der Frostkrone waren die Helden unverwundbar und die Kämpfe verkürzt, in den Kapiteln kämpfte der Laufbot im Zeitraffer. Kapitel 2 und 3 quer sind zuletzt auf Grundlage der Fassung 39 gespielt (`durchspielen-kapitel.md`), Kapitel 4 quer und die Kapitel zu zweit bei dieser Probe nicht.

Bekannt und nicht von Etappe 1: Am Telefon steht die letzte Meldung eines Laufs kurz über dem Ergebnis (`durchspielen-kapitel.md`, Punkt 3).

**Gefunden und behoben: Geleitaufträge konnten hängen bleiben.** Der Schützling suchte sich am Ziel einen Haltepunkt, prüfte den Weg aber in der falschen Richtung. Aus manchen Nischen kommt man heraus, aber nicht hinein; dort blieb er stehen, und der Auftrag ließ sich nur abbrechen. In 540 nachgestellten Abschnitten hing er 38-mal, 37-mal davon bei Brannocs Werkstätten in Valtheris (108 Abschnitte). Nach der Korrektur keinmal. Test: `tests/quests.escort.stop.test.ts`.

## Nicht geprüft
- Echte Geräte: Ladezeit, Bildrate, Klang.
- Fassung 42 selbst; sie war noch nicht fertig. Nach ihrer Veröffentlichung genügt es, `eclipse probe` der alten Fassung auf einer Sicherung laufen zu lassen.
- Die Schwierigkeit ist nicht neu gemessen, siehe `etappe1.md`.
