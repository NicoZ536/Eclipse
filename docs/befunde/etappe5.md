# Etappe 5 „Die Kette hinauf“: Bericht

Zweig: `claude/eclipse-s-kapitel45`. Der Auftrag nannte `claude/eclipse-s-kette`; freigegeben war dieser Sitzung aber nur der erste, deshalb liegt alles dort. Grundlage: `claude/eclipse-j-inhalte` und `claude/kind-ptolemy-tos089` (Fassung 39).
Schalter: `ON.chain` in `src/data/stages.ts`, **aus**. Verbindliches Arbeitsblatt: `docs/KETTE.md`.

## Was es gibt
- **Aufstieg ohne Ende:** Ring aus zwölf Plätzen (zwei Rastplätze, acht Kettenglieder, zwei Ambosse). Am Rastplatz wird die Hälfte hinter der Gruppe neu bestückt, darum gibt es weder Ladezeit noch Obergrenze. Wer heimkehrt, behält alles; wer fällt, behält seine Höhe.
- **Regel „Die Kette zieht an“:** 2,2 s Ankündigung, dann rutscht jeder, der nicht an einem Haltering steht. Gegner rutschen auch. Die Schmiede ziehen selbst; halten sich alle fest, liegt der Schmied 4 s offen.
- **Aufgaben:** Kampf, Bolzen lösen, glühende Platten, Nachtwache. **Lasten:** sechs, je 15 % mehr Lohn.
- **Kette des Tages:** Karte, Gegner und Lasten hängen nur am Datum (Weltzeit). Immer Wanderer, beliebig viele Versuche, Lohn einmal je Tag für 5 und 10 Glieder, keine Serie.
- **Zwei Schmiede aus Brannocs Familie:** Frauke (schnell) und Arnulf (schwer), ab 20 Gliedern zusammen. Dazu zwei Gegnerarten (Kettenwurm, Flickgeselle).
- **Sechs Fundstücke an den Rastplätzen**, sieben Seiten Arbeitsbuch, ein Bild im Feuer, Gespräche aller sechs Bewohner, acht Ziele.
- **Oberfläche:** Ort auf beiden Reisekarten, Auswahl am Portal mit Bestmarke und Tageslohn, Höhe und Lasten unter dem Ziel, Höhe in der Abrechnung.
- **Spielstand:** `story.climb`, freiwillig; alte Stände laden unverändert. Allein und im Raum wird gleich gebucht. Tag und Startwert setzt im Raum der Server.

## Bestenliste: vorbereitet, nicht angeschlossen
**Das ist der offene Punkt dieser Etappe.** Schema 2 der Datenbank kommt mit dem Zusammenspiel und liegt noch auf keinem Zweig. Deshalb habe ich `MIGRATIONS` nicht angefasst. Fertig und getestet ist `server/worker/ladder.ts`:
- zwei eigene Tabellen (`LADDER_STEP`), rein ergänzend; ein gelöschtes Konto verschwindet von selbst aus der Liste, nach 30 Tagen wird aufgeräumt;
- es zählen nur Läufe, die der Server selbst gerechnet hat, und auch die nur, wenn Gebiet, Schwierigkeit, Tag, Startwert, Beginn und Mindestzeit zusammenpassen;
- nach außen geht nur der Spielname, dazu Höhe und Zeit; jede Gruppe steht einmal da, auf Wunsch getrennt nach Gruppengröße.

So geht es weiter, **sobald Schema 2 da ist**:
1. `LADDER_STEP` als Schema 3 an `MIGRATIONS` anhängen.
2. In `Booking.book` nach der Abrechnung `ladder.enter(…)` in derselben Transaktion aufrufen; `runs` liefert Gebiet, Schwierigkeit, Startwert und Beginn.
3. `ladder.prune()` in die tägliche Aufräumarbeit, eine Abfrage `top(day, size)` für Angemeldete, Liste am Portal unter „Kette des Tages“.

Läufe ohne Raum rechnet der Browser, sie kommen deshalb nicht in die Liste. Wer allein hineinwill, spielt in einem Raum mit nur einem Platz. Bis dahin zeigt das Spiel nur die eigene Bestmarke und nirgends eine leere Liste.

## Geprüft
![Zug der Kette, Arnulf, Rastplatz, Wahl der Last, Kette des Tages am Portal](etappe5.jpg)

- **Tests:** ganze Suite mit eingeschaltetem Schalter gelaufen (5 215 Tests); was dabei auffiel, ist behoben und einzeln nachgeprüft. Ausgeschaltet prüft die CI den gepushten Stand. Neu sind unter anderem 60 Karten auf Erreichbarkeit, Halteringe, Bolzen und dichte Tore, beide Schmiede mit einem bis vier Spielern (festgehalten und nicht), gleiche Gegner am selben Tag, alte und beschädigte Spielstände, Raum mit Server, Schalter aus heißt nirgends sichtbar.
- **Browser quer (852 × 393):** freier Aufstieg über die Touch-Oberfläche bis 10 Glieder mit beiden Schmieden, zwei Rastplätzen, 6 Bolzen, Heimkehr und Abrechnung. Keine Fehler. **Hochkant (393 × 852):** Kette des Tages bis 5 Glieder, Tageslohn gebucht. Keine Fehler. Kämpfe werden dabei nach echten Angriffen verkürzt. Bilder gesichtet, Werkzeug: `e2e/kette.mjs`.
- **Bots mit üblicher Ausrüstung**, je vier Startwerte:

| Gruppe | erreichte Glieder | Dauer |
|---|---|---|
| Wächter allein | 16–21 | 21–30 min (bei 30 min abgebrochen) |
| Arkanist allein | 12–18 | 10–16 min |
| zu zweit (zwei Gruppen) | 9–17 | 8–19 min |
| zu dritt | 12–19 | 11–20 min |
| zu viert | 16–18 | 14–17 min |

  Mit doppelt starker Ausrüstung und allen angebotenen Lasten: allein 32, zu zweit 26, zu viert 26 Glieder. Niemand blieb hängen; am längsten dauert der Doppelkampf für den Wächter allein (über vier Minuten).
- **Kosten** (mittlere Stufe, 852 × 393, zwölf Plätze je Gebiet, Mitte / Höchstwert):

| Gebiet | Zeichenaufrufe | Dreiecke |
|---|---|---|
| Kette hinauf | 60 / 76 | 84 000 / 105 000 |
| Zitadelle | 53 / 69 | 125 000 / 165 000 |
| Frostkrone | 66 / 73 | 138 000 / 198 000 |
| Valtheris | 71 / 78 | 157 000 / 182 000 |

- **Nicht geprüft:** echtes Telefon, echte Mitspieler über das Netz, gemeinsamer Browserlauf mit mehreren Fenstern.

## Entscheidungen, die ich getroffen habe
- **„Nagel“ statt „Haken“:** Der Plan sagt „Haken am Himmel“. Dieses Wort gehört zur alten Fassung der Geschichte und ist per Test verboten.
- **Frauke:** Der erste Name der Schmiedin war an die Wärterin des Badehauses vergeben.
- **Weniger Raumbausteine:** 22 statt der geplanten 46. Der Ring wird je Runde neu bestückt, aber innerhalb eines Aufstiegs kommen nach zehn Gliedern dieselben Plätze mit anderen Gegnern und Aufgaben wieder; jeder neue Aufstieg wählt acht aus 16. Der Gesamtfaktor der Raumbausteine sinkt damit auf 3,8. Weitere Plätze sind je eine Zeile in `gen/regions/skychain.ts`.
- **Ohne Fristsprung um Mitternacht:** Es zählt der Tag, an dem der Lauf begann.
- **Bestehende Tests:** Einige zählten „alle Gebiete“ und setzten einen Boss am Ende voraus. Sie laufen weiter über alle Gebiete mit Boss (`BOSSED` in `tests/helpers.ts`); was auf der Kette stattdessen gilt, prüfen `tests/world.climb.*`.
- **`claude/eclipse-m-bewohner`:** nur die Behebung von `world.hub.life` übernommen. Der Zweig enthält inzwischen auch die unfertige Unterstadt, die gehört nicht hierher.

## Offen
- Bestenliste anschließen (siehe oben).
- Eigene Klänge: Liste in `INHALTE.md`, Abschnitt 6. Bis dahin klingen vorhandene Dateien.
- E4 (Wüste) schiebt sich vor E5: `CHAIN_READY` dann an die neue Vorgängerin hängen. Beide Etappen erweitern die Reisekarte mit `annex`; die Kette liegt quer im Osten und hochkant ganz oben.
- Feinabstimmung mit echten Spielern: Die Höhen oben stammen von Bots mit üblicher Ausrüstung.
