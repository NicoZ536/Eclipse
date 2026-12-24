# Etappe 5 „Die Kette hinauf“: Bericht

Zweig: `claude/eclipse-s-kapitel45`. Der Auftrag nannte `claude/eclipse-s-kette`; freigegeben war dieser Sitzung aber nur der erste, deshalb liegt alles dort.
Grundlage: Fassung 40 mit dem Zusammenspiel. Die Vereinigung mit den Etappen 1 bis 3 habe ich aus `claude/eclipse-r-kapitel23` übernommen, damit es nicht zwei verschiedene Auflösungen gibt; damit ist auch deren überarbeitete Frostkrone enthalten.
Schalter: `ON.chain` in `src/data/stages.ts`, **aus**. Zum Ansehen `VITE_ETAPPEN=alle npm run dev`. Verbindliches Arbeitsblatt: `docs/KETTE.md`.

## Was es gibt
- **Aufstieg ohne Ende:** Ring aus zwölf Plätzen (zwei Rastplätze, acht Kettenglieder, zwei Ambosse). Am Rastplatz wird die Hälfte hinter der Gruppe neu bestückt, darum gibt es weder Ladezeit noch Obergrenze. Wer heimkehrt, behält alles; wer fällt, behält seine Höhe.
- **Regel „Die Kette zieht an“:** 2,2 s Ankündigung, dann rutscht jeder, der nicht an einem Haltering steht. Gegner rutschen auch. Die Schmiede ziehen selbst; halten sich alle fest, liegt der Schmied 4 s offen.
- **Aufgaben:** Kampf, Bolzen lösen, glühende Platten, Nachtwache. **Lasten:** sechs, je 15 % mehr Lohn.
- **Kette des Tages:** Karte, Gegner und Lasten hängen nur am Datum (Weltzeit). Immer Wanderer, beliebig viele Versuche, Lohn einmal je Tag für 5 und 10 Glieder, keine Serie.
- **Zwei Schmiede aus Brannocs Familie:** Frauke (schnell) und Arnulf (schwer), ab 20 Gliedern zusammen. Dazu zwei Gegnerarten (Kettenwurm, Flickgeselle).
- **Sechs Fundstücke an den Rastplätzen**, sieben Seiten Arbeitsbuch, ein Bild im Feuer, Gespräche aller sechs Bewohner, acht Ziele.
- **Oberfläche:** Ort auf beiden Reisekarten, Auswahl am Portal mit Bestmarke und Tageslohn, Höhe und Lasten unter dem Ziel, Höhe in der Abrechnung.
- **Spielstand:** `story.climb`, freiwillig; alte Stände laden unverändert.
- **Zusammenspiel:** Die Gruppe bricht vom Portal aus gemeinsam auf, auch zur Kette des Tages. Ein allein begonnener Aufstieg zieht mitten im Lauf auf den Server um; Platz, Tore und Truhe leitet der Server selbst ab, und eine Höhe, für die die Zeit nicht reicht, glaubt er nicht. Wer später dazukommt, bekommt nur die Glieder, die er mit gelöst hat.

## Bestenliste: angeschlossen, bringt Datenbankschema 3
**Bitte beachten: Der nächste Stand dieses Zweigs hebt die Datenbank auf Schema 3, auch bei ausgeschalteter Etappe.** Es kommen nur zwei Tabellen dazu (`climbs`, `climbers`), nichts wird geändert; die vorige Fassung des Dienstes arbeitet danach weiter. Bringt eine andere Etappe ebenfalls einen Schritt mit, muss einer von beiden Schema 4 werden, solange noch keiner ausgeliefert ist. Am laufenden Server habe ich nichts getan.
- Es zählen nur Läufe, die der Server **vom Aufbruch an** selbst gerechnet hat, also gemeinsame Aufbrüche vom Portal. Was allein im Browser begann und umzog, und wer erst unterwegs dazukam, zählt nicht. Beim Verbuchen prüft er zusätzlich Gebiet, Schwierigkeit, Tag, Startwert, Beginn und Mindestzeit.
- Nach außen gehen nur Spielname, Höhe und Zeit (`GET ladder?day=`, nur angemeldet, mit Begrenzung). Ein gelöschtes Konto verschwindet von selbst, nach 30 Tagen wird aufgeräumt.
- Anzeige am Portal unter „Kette des Tages“, nur mit Konto. Wer allein spielt, sieht seine eigene Bestmarke.

## Geprüft
![Zug der Kette, Arnulf, Rastplatz, Wahl der Last, Kette des Tages am Portal](etappe5.jpg)

- **Tests:** ganze Suite auf dem vereinten Stand mit allen Etappen eingeschaltet (5 564 Tests: 5 558 bestanden, 5 übersprungen, 1 falsche Erwartung im neuen Listentest, danach berichtigt und grün). Neu sind unter anderem 60 Karten auf Erreichbarkeit, Halteringe, Bolzen und dichte Tore, beide Schmiede mit einem bis vier Spielern (festgehalten und nicht), gleiche Gegner am selben Tag, alte und beschädigte Spielstände, gemeinsamer Aufbruch und Umzug auf den Server an jeder Stelle des Aufstiegs, Bestenliste, Schalter aus heißt nirgends sichtbar.
- **Browser quer (852 × 393):** freier Aufstieg über die Touch-Oberfläche bis 10 Glieder mit beiden Schmieden, zwei Rastplätzen, 6 Bolzen, Heimkehr und Abrechnung. Keine Fehler. **Hochkant (393 × 852):** Kette des Tages bis 5 Glieder, Tageslohn gebucht. Keine Fehler. Kämpfe werden dabei nach echten Angriffen verkürzt. Bilder gesichtet, Werkzeug: `e2e/kette.mjs`.
- **Nach dem Einmischen der Fassung 40** noch einmal: Aufstieg quer bis 5 Glieder samt Schmiedin und Heimkehr ohne Fehler, Bestenliste am Portal quer angesehen (mit gestellten Einträgen), alle CI-Prüfungen grün.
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
- **Andere Etappen:** `claude/eclipse-j-inhalte` (Wüste) und die übrigen sind nicht eingemischt; mit der Wüste gibt es rund 50 kleine Konflikte in den gemeinsamen Tabellen, meist zwei Einträge nebeneinander.

## Offen
- Eigene Klänge: Liste in `INHALTE.md`, Abschnitt 6. Bis dahin klingen vorhandene Dateien.
- E4 (Wüste) schiebt sich vor E5: `CHAIN_READY` dann an die neue Vorgängerin hängen. Beide Etappen erweitern die Reisekarte mit `annex`; die Kette liegt quer im Osten und hochkant ganz oben.
- Feinabstimmung mit echten Spielern: Die Höhen oben stammen von Bots mit üblicher Ausrüstung.
