# Kapitel gemeinsam über den echten Dienst

Stand 24.12.2026, alle Fälle auf Fassung 41 (cd6f50c). `CHAPTERS_LIVE` bleibt `false`; der Probelauf schaltet die Kapitel mit `E2E_KAPITEL` nur für sich ein.

**Ergebnis:** Alle neun Auftragsarten (acht Aufträge und der Bosskampf, dieser mit allen fünf Bossen) laufen zu zweit und zu viert durch, 39 von 39 Fällen. Fünf Fehler im Spiel gefunden und behoben, je mit Test.

## Wie geprüft wurde

`e2e/kapitel-gemeinsam.mjs` startet den gebauten Spieldienst, legt je Gerät ein eigenes Konto an und spielt mit echten Browsern. Die Helden steuert ein Laufbot im Dienst im Zeitraffer, mit unerschöpflichem Leben und schwächeren Gegnern. Konten, Spielstände, Leitung, Einladung, Aufbruch, Umzug der Welt, Anzeige und Abrechnung sind echt.

```
node e2e/kapitel-gemeinsam.mjs                                      # alles, rund 65 min nacheinander
node e2e/kapitel-gemeinsam.mjs --fall spaet --nur ash_sled,cit_heart
node e2e/kapitel-gemeinsam.mjs --bereit --teil 1/3                  # drei Prozesse nebeneinander, vorhandener Bau
node e2e/kapitel-gemeinsam.mjs --fall spaet --nur woods_cutters --shots ordner
```

| Fall | Ablauf |
| --- | --- |
| **Dazukommen** (`spaet`) | A beginnt allein im Browser und spielt ein Stück. B kommt mitten im Auftrag dazu, die Welt zieht dabei auf den Dienst um. B steht im Kapitel auf einer anderen Etappe. B lädt unterwegs neu, fehlt kurz und kehrt in dieselbe Figur zurück. Beide schließen ab. |
| **Gastgeber geht** (`gast`) | B lädt ein, beide stehen am selben Schritt. Nach dem ersten Teil verlässt B die Mission und wird abgerechnet. Bei A springt der Begleiter ein, A bringt den Auftrag zu Ende. |
| **Zu viert** (`vier`) | Vier Geräte, zwei am Schritt, zwei auf anderen Etappen. Einem reißt mittendrin die Leitung, er kommt von selbst zurück. Alle vier schließen ab. |

Nach jedem Abschnitt müssen alle Geräte dieselbe Karte und denselben Auftrag zeigen wie der Dienst: Räume, Gegenstände, Tore, Teile, Ziele, Träger, Gefahr, Geschützter, Zielzeile und Zahl der Helden. Bei der Abrechnung wird je Gerät geprüft: Sieg oder Niederlage, genau eine Buchung, Etappe, freie Aufträge und behaltene Teile, Erfahrung, versprochener Lohn, Taten aller Beteiligten, Boss und nächstes Gebiet. Der Stand muss danach auf dem Server gespeichert sein, ohne Rückfrage.

## Ergebnis

| Art | Auftrag | Dazukommen | Gastgeber geht | Zu viert |
| --- | --- | --- | --- | --- |
| Spurensuche | `woods_fog` | ✓ | ✓ | ✓ |
| Befreiung | `woods_cutters` | ✓ | ✓ | ✓ |
| Siegel brechen | `valtheris_seals` | ✓ | ✓ | ✓ |
| Jagd | `ash_smith` | ✓ | ✓ | ✓ |
| Geleit | `sanctum_brother` | ✓ | ✓ | ✓ |
| Verteidigung | `valtheris_market` | ✓ | ✓ | ✓ |
| Bergung | `ash_sled` | ✓ | ✓ | ✓ |
| Dunkle Stunde | `ash_dark` | ✓ (vor dem ersten Riss) | ✓ | ✓ |
| Boss: Hohler Hirsch | `woods_stag` | ✓ | ✓ | ✓ |
| Boss: Gefallener Wächter | `valtheris_guardian` | ✓ | ✓ | ✓ |
| Boss: Ertrunkenes Orakel | `sanctum_oracle` | ✓ | ✓ | ✓ |
| Boss: Karhaz | `ash_karhaz` | ✓ | ✓ | ✓ |
| Boss: Herz der Eclipse | `cit_heart` | ✓ | ✓ | ✓ |

![Dazukommen, mittendrin, Abrechnung](kapitel-gemeinsam.jpg)

## Gefundene Fehler

| Fehler | Ursache | Behoben | Test |
| --- | --- | --- | --- |
| **Wer Freunden beim Boss half, verlor sein eigenes Kapitel.** Ein Gast auf Etappe 1 bekam den Hirsch als besiegt gebucht. Damit galt sein ganzes Kapitel als abgeschlossen, alle Aufträge waren weg. | Ein besiegter Boss schließt das Kapitel ab, egal auf welcher Etappe man steht. Das war für alte Stände gedacht. | Wer im Kapitel noch nicht beim Boss steht, bekommt Funde, Erfahrung und Zähler. Der Sieg, die besondere Beute und das nächste Gebiet kommen erst mit dem eigenen Bosskampf. Ebenso bei freien Expeditionen, die einem selbst noch verschlossen sind (`visiting` in `src/meta/run.ts`). | `tests/meta.chapters.test.ts` |
| **Nach der ersten gemeinsamen Mission fragte das Spiel, welcher Spielstand gelten soll.** Betraf ältere Stände ohne Merker für den Spielanfang, sichtbar vor allem unter Last. | Der Merker wurde gesetzt, aber nicht gespeichert. Der Browserstand wich damit von dem ab, in den der Server buchte. | Der Merker wird sofort gespeichert (`src/app/prolog.ts`). | `tests/prolog.app.test.ts` |
| **Wer dazukommen wollte, wartete manchmal ewig.** Der andere stand längst in Ruhe da, die Mission zog trotzdem nicht um. Aufgefallen auf der langsamen CI. | Scheiterte der erste Versuch, bevor der Server etwas erfuhr (Sichern oder Hochladen kam nicht durch, die Frage ging verloren), vergaß der Browser den Wunsch. Der Server hielt ihn für zugestellt und fragte nicht noch einmal. | Der Wunsch gilt weiter, nach zehn Sekunden folgt der nächste Versuch (`keepRun`, `askAgain` in `src/app/App.ts`). Auf einem einzigen, geteilten Rechenkern danach 4 von 4 Läufen durch. | `tests/app.handover.test.ts` |
| **Das Heimportal konnte zugestellt sein.** Am Marktplatz in 1 von 180 Läufen: Portal sichtbar, aber nicht erreichbar. | Gesucht wurde nur freier Boden, nicht ob man hinkommt. | Es öffnet sich nur noch auf breitem, vom Start aus erreichbarem Grund, bei Aufträgen und nach Bossen (`openGround` in `src/sim/world/rescue.ts`). Danach 0 von 180. | `tests/world.rescue.test.ts` |
| **Nische auf `z_ketten`** (Startwert 1000, 93,5 / 32,0): Wer mit einer Fähigkeit hineingeriet, kam nicht mehr heraus. | Die Rettung setzte an die nächste freie Stelle, und die lag in derselben Nische. | Bleibt jemand an derselben Stelle erneut hängen, geht es nach 1,5 s hinaus auf breiten Grund. Gilt für alle Karten. | `tests/world.rescue.test.ts` |

## Regeln, die der Lauf bestätigt hat

- Wer auf einer anderen Etappe mitreist, bekommt den Lohn, aber keinen Schritt. Der eigene Stand bleibt unverändert.
- Wer vorzeitig geht, behält Funde und bei Geschichtsschritten die erledigten Teile, außer bei der Jagd.
- Dunkle Stunde: Nach dem ersten geschlossenen Riss ist der Sieg sicher. Wer dann geht, hat gewonnen; neu dazukommen kann ab da niemand mehr. Das gilt für jeden erfüllten Auftrag.

## Grenzen

- Der Laufbot spielt mit Schutz und Zeitraffer. Der Lauf prüft Ablauf und Buchung, nicht Schwierigkeit oder Spielgefühl; dazu [auftragsarten.md](auftragsarten.md).
- Je Art ein Auftrag. Die übrigen Aufträge derselben Art laufen in den Tests der Simulation, nicht im Browser.
- In der CI läuft nach jedem Push eine Auswahl: Spurensuche und Hirsch, je Dazukommen und Gastgeber geht.
- `miteinander.mjs` fragte den Platz des zweiten Besuchers einmal ab, bevor er gemeldet war. Die Prüfung wartet jetzt darauf; das Spiel war in Ordnung.
- Browser und Dienst berechnen Orte auf der Karte in der 14. Nachkommastelle verschieden. Das ist ohne Wirkung; der Vergleich der Karten rundet auf Zentimeter.
- `tests/app.real.test.ts` ließ der Datenbank auf schnellen Rechnern zu wenig echte Zeit und fiel deshalb einmal in der CI. Es wartet jetzt richtig.
- Ein Bosskampf zu viert (`valtheris_guardian`) ging im Prüflauf einmal verloren. Nachgestellt in 64 Läufen: Die Probehelden tragen keine Ausrüstung, der Überkopfschlag des Wächters trifft sie mit bis zu 119 % ihres Lebens. Wer in der Pause für den Vergleich der Geräte stillstand, fiel, und niemand half ihm auf. Der Lotse richtet Gestürzte jetzt auf. Kein Fehler im Spiel; wie schwer die Bosse mit üblicher Ausrüstung sind, misst [auftragsarten.md](auftragsarten.md).
