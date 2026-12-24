# Schwierigkeit der Etappen, allein und zu mehreren

Stand 24.12.2026, auf `claude/eclipse-j-inhalte` (6352a21c), alle acht Etappen an, Tempo der Kapitel. Alle Schalter bleiben aus. Level, Ausrüstung und Grundhärte stammen aus [fortschritt-etappen.md](fortschritt-etappen.md) (Zweig H), hier geht es um Gegnerwerte und Gruppen.

## Ergebnis

- **Gruppen halten mit.** Zu zweit bis zu viert liegt die Siegquote meist wenige Punkte neben dem Alleinspiel oder darüber, auch mit zweimal oder viermal derselben Klasse.
- **Jede Etappe fordert.** Die neuen Gebiete liegen nach verlorenem Leben je Minute nahe beieinander (0,47 bis 0,54), der Aufstieg (0,71) und das Land im Morgen (0,82) deutlich darüber. Türen und Jagden auf Albtraum liegen mit 0,70 dazwischen.
- **Kein Boss schließt eine Klasse aus.** Alle elf Hauptleute und acht Wärter gewinnt jede Klasse allein. Am schwersten hat es der Schattenläufer im Land im Morgen (4 von 6) und der Arkanist am zwanzigsten Glied der Kette (3 von 6).

## So ist gemessen

Zwölf Helden, drei je Klasse, haben mit dem Laufbot wirklich alle Kapitel und Etappen gespielt, mit echter Beute, Schmiede und Heiligtum (`tests/stages.heroes.ts`). Zu jeder Etappe treten sie mit dem an, was sie dort besitzen. Allein begleitet ein Gefährte, Gruppen spielen ohne.

```
VITE_ETAPPEN=alle DIR=helden HELD=guardian_1,shade_1 npx vite-node tests/stages.heroes.ts          # je Held einige Minuten
VITE_ETAPPEN=alle HEROES=helden N=12 PART=1/4 CASE=gebiet,kette npx vite-node tests/stages.groups.ts > messung.csv
node tests/quests.groups.sum.mjs messung.csv [gebiet|klasse]
```

„Leben je Minute“ ist der Schaden je Kopf in Vielfachen des eigenen Lebens. Er zeigt auch dann, wie hart es war, wenn niemand verliert. Bei 12 Läufen je Feld schwankt eine Quote um rund zehn Punkte. Bots spielen anders als Menschen, die Zahlen taugen für Vergleiche, nicht als Vorhersage.

## Siegquoten

| Etappe | allein | zu zweit | zu dritt | zu viert | 2× gleiche Klasse | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Frostkrone, 16 Aufträge | 91 % | 98 % | 95 % | 100 % | 94 % | 100 % |
| 1 Frostkrone, freie Expedition | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| 2 Türen, ganze Läufe auf Albtraum | 84 % | 100 % | 84 % | 100 % | 97 % | 91 % |
| 3 Jagden, ganze Läufe auf Albtraum | 89 % | 91 % | 98 % | 93 % | 95 % | 98 % |
| 4 Wüste am Leuchtturm | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| 5 Kette bis Glied 10 | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| 5 Kette bis Glied 20 | 83 % | 100 % | 100 % | 100 % | 83 % | 87 % |
| 6 Nebelmeer | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| 7 Unterstadt | 100 % | 91 % | 92 % | 100 % | 100 % | 100 % |
| 8 Land im Morgen | 83 % | 80 % | 67 % | 91 % | 83 % | 96 % |
| 8 Alte Gebiete am frühen Morgen | 100 % | 100 % | 100 % | 98 % | 100 % | 98 % |

Läufe je Feld: Gebiete und Kette 10 bis 12, Land im Morgen und Glied 20 allein und mit vier Gleichen bis zu 24, Aufträge der Frostkrone 64, Türen 32, Jagden 44, früher Morgen 60. In der Dreiergruppe im Land im Morgen lag eine größere Vormessung mit 32 Läufen und etwas härteren Gegnern bei 91 %, die 67 % sind also Streuung. Die Gegner in Etappe 4 bis 8 schlagen nach der Messung noch 2 bis 7 % schwächer zu; nachgemessen sind danach Land im Morgen und Glied 20, allein und mit vier Gleichen.

## Leben je Minute

| Etappe | allein | zu zweit | zu dritt | zu viert | 2× gleiche Klasse | 4× gleiche Klasse |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Aufträge der Frostkrone | 0,77 | 0,50 | 0,67 | 0,49 | 0,71 | 0,62 |
| 1 Frostkrone, freie Expedition | 0,52 | 0,39 | 0,48 | 0,48 | 0,43 | 0,57 |
| 2 Türen, Albtraum | 0,71 | 0,41 | 0,56 | 0,58 | 0,51 | 0,60 |
| 3 Jagden, Albtraum | 0,70 | 0,43 | 0,50 | 0,51 | 0,50 | 0,61 |
| 4 Wüste | 0,54 | 0,45 | 0,37 | 0,49 | 0,50 | 0,64 |
| 5 Kette bis 10 | 0,71 | 0,49 | 0,59 | 0,64 | 0,43 | 0,93 |
| 6 Nebelmeer | 0,52 | 0,34 | 0,38 | 0,48 | 0,40 | 0,66 |
| 7 Unterstadt | 0,47 | 0,61 | 0,52 | 0,43 | 0,50 | 0,55 |
| 8 Land im Morgen | 0,82 | 0,60 | 1,03 | 0,66 | 0,77 | 0,72 |

## Hauptleute und Wärter

Nur der Kampf, auf Albtraum, zehn bis zwölf Läufe je Feld: Alle acht Wärter und elf Hauptleute gewinnen alle Gruppen, mit einer einzigen Niederlage in 1254 Kämpfen. Ein Wärter dauert 0,9 bis 1,6 Minuten, ein Hauptmann samt Verfolgung 0,7 bis 1,3. Die meisten Läufe mit Tür oder Jagd gehen nicht am Wärter oder Hauptmann verloren, sondern unterwegs oder am Gebietsboss.

## Was sich geändert hat

- **Türen und Jagden:** Ohne Hilfe gewannen Zweiergruppen dort nur 59 % (Jagden) und 66 % (Türen) der Läufe, ein Einzelner 89 und 81 %. Gruppen treffen jetzt wie in den Aufträgen der Kapitel auf kleinere Trupps: zu zweit 36 %, zu dritt 14 %, zu viert 7 % weniger, mit gleichen Klassen etwas mehr (`aid` in `src/sim/party.ts`).
- **Neue Gebiete ohne Nachlass:** Erspielte Helden brauchen ihn dort nicht. In den Aufträgen der Frostkrone wirkte noch der Nachlass aus den Kapiteln, Zweiergruppen verloren nur 0,30 Leben je Minute gegen 0,77 allein. Er entfällt dort.
- **Härte je Gebiet** (`GRIT` in `src/data/stages.ts`): Wüste, Kette und Nebelmeer schlagen etwas härter zu, das Land im Morgen etwas schwächer. Vorher waren Etappe 4, 6 und 7 milder als die Frostkrone (0,47 bis 0,50 gegen 0,63).

| Kraft der Gegner | Wüste | Kette | Nebelmeer | Unterstadt | Land im Morgen |
| --- | --- | --- | --- | --- | --- |
| vorher | 2,1 | 2,0 | 2,4 | 2,5 | 2,7 |
| jetzt | 2,2 | 2,1 | 2,45 | 2,5 | 2,5 |

## Dabei gefundene Fehler

| Fehler | Ursache | Behoben | Test |
| --- | --- | --- | --- |
| **Lauf nicht mehr zu beenden:** Nach dem Sieg über einen Wärter stand die Gruppe draußen, die Aufgabe hieß weiter „Geht wieder hinaus“. | Während die Tür auftaute, begann draußen ein verriegelter Kampf. Nach dem Sieg drinnen holte er die Gruppe zu sich, der Besuch galt nie als beendet. | Es geht erst nach dem Kampf hinein. Gelangt die Gruppe anders hinaus, endet der Besuch trotzdem. | `tests/world.doors.test.ts` |
| **Unterstadt: Wegweiser im Kreis.** Auf 2 von 400 Karten war der kurze Weg zu Osric versperrt, der Pfeil schickte die Gruppe endlos hin und her. | Die große Kellertür stand mitten im Durchgang. | Sie rückt zur Seite, sein Kampf liest ihren Platz aus der Karte. Danach 0 von 400. Auf 24 Karten fehlte sie ganz, jetzt auf keiner. | `tests/world.undercity.test.ts` |

## Zum Messbot

- Gruppen ohne Begleiter kannten zuerst die Regeln im Archiv, in der Köhlerhütte und bei Osric nicht: Lampen anzünden, Blasebalg treten, stillstehen, läuten. Allein tut das der Gefährte. Ohne diese Regeln verloren Gruppen jeden Kampf im Archiv; der Bot beherrscht sie jetzt.
- Eine erste Messung mit durchschnittlich ausgerüsteten Helden zeigte Gruppen in den neuen Gebieten 15 bis 30 Punkte schwächer. Mit erspielten Helden war davon nichts übrig. Für die Etappen gelten deshalb nur Messungen mit erspielten Helden.

## Offen

- Das Land im Morgen bleibt mit 83 % allein das schwerste Gebiet. Als letzte Etappe passt das, am stärksten trifft es den Schattenläufer.
- Gänge der Unterstadt und die Aufträge vom Jagdbrett sind nicht einzeln je Gruppengröße gemessen.
- Kapitel für die Etappen 4 bis 8 gibt es noch nicht. Kommen sie, misst `CASE=auftrag` sie ohne Änderung mit.
