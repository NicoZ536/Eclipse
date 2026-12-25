# Frostkrone für Fassung 47: Missionsumbau

Zweig `claude/eclipse-j-inhalte`, Grundlage Fassung 46 (9c0bfa64). Alle 14 Aufträge des Kapitels und die beiden in Wäldern und Aschelanden spielen auf eigenen Abschnitten. `RELEASED` steht auf 0, die Freigabe macht die Leitung.

## Fertig
| Teil | von |
|---|---|
| Gerüst mit einem eigenen Abschnitt je Auftrag, „Der Schlitten kommt an“, „Suppe bergauf“, Edda | J |
| acht freie Aufträge und der Wunsch | V6, siehe `missionen-w6.md` |
| die ersten vier Schritte der Geschichte, „Warme Füße“ (Aschelande) und „Holz, das im Schnee brennt“ (Wälder) | W7, siehe `missionen-w7.md` |

## Gemessen
Vier Helden haben alle Kapitel vom ersten Lauf an gespielt (`tests/quests.career.ts`, Startwert 2) und kamen mit dem, was sie unterwegs fanden, in die Frostkrone.

| | Läufe im Kapitel | verloren | Level |
|---|---|---|---|
| Wächter | 17 | 0 | 25 → 26 |
| Arkanist | 19 | 2 | 25 → 26 |
| Schattenklinge | 18 | 1 (Hänger, behoben) | 24 → 25 |
| Seelenruferin | 17 | 0 | 25 → 25 |

Zeiten in Minuten eines Menschen, alle vier Klassen:

| Auftrag | Zeit | Ziel |
|---|---|---|
| Suppe bergauf, 16 Läufe | 6,8 bis 9,3 | 6 bis 9 |
| Der Schlitten kommt an, 4 Läufe | 8,3 bis 10,5 | 8 bis 12 |
| Edda, 16 Läufe | 5,4 bis 9,4, im Schnitt 6,9 | 8 bis 12 |

Edda war mit gefundener Ausrüstung nach 5 bis 6 Minuten vorbei. Sie hat jetzt 21.000 statt 13.600 Leben und liegt damit im unteren Bereich der Bosse der Kapitel 1 bis 4 (6 bis 11), noch unter dem Ziel. Mehr geht nicht, ohne dass der Kampf mit schwacher Ausrüstung die Grenze von 330 s in `tests/ai.boss.frost.test.ts` reißt. In den 16 Läufen fiel niemand.

## Gefunden und behoben
- **Der Schneesturm hörte nicht mehr auf.** Begann der Ablauf im nächsten Raum mitten im Sturm, blieb der Sturm stehen und die Auftragszeile hieß für immer „Bleibt beim Schlitten“. Jetzt legt er sich, sobald ein Ablauf beginnt (`src/data/quests/sled.ts`, eigener Test).
- **Der Koop-Lauf der CI fiel auf mehreren Zweigen zufällig durch** („erster Teil allein“, auch bei V9). Ging ein Segensfenster in einem Tick auf, den die laufende Sitzung selbst rechnete, sah der Prüfbot es nie und lief bis zum Sieg durch. Er liest das offene Fenster jetzt aus dem Zustand (`e2e/lotse.ts`). Am Spiel lag es nicht. Der zweite Aussetzer auf dem Sammelzweig (a6b3d28e, „Aufbruch: gleicher Stand auf allen Geräten“) kam von verschieden gerundeten Winkeln und ist seit 1cf10a1a behoben.

- **Beim Ablauf „Löschen“ verschwand am Ende der Wegweiser.** Rund 30 Sekunden lang hieß es „Besiegt die Wachen“ ohne Richtung, auch in den Aschelanden. Jetzt zeigt er auf den Raum (`beats/quench.ts`).
- **Der Prüflauf im Browser zündete keine Feuerschalen an** und blieb deshalb einmal bei „Taut das Holz auf“ stehen. Im Spiel war nichts kaputt (`e2e/kapitellauf.mjs`).
- `e2e/karten-gleich.mjs` prüft jetzt immer alle Etappen. Mit `RELEASED = 0` hätte es die Frostkrone in der CI ausgelassen.

## Im Browser durchgespielt
`e2e/kapitellauf.mjs --kapitel frostcrown`, von Reesas Bitte bis zu den Gesprächen nach Eddas Ende.

| | hochkant (393 × 852), Wächter | quer (852 × 393), Arkanist |
|---|---|---|
| Läufe | 20, davon 3 verloren | 20, davon 3 verloren |
| Etappen, Boss, Heimkehr | alle | alle |
| hängende Schritte, Wegweiser ohne Ziel | keine | keine |
| Neu laden nach Aufträgen und mitten im Lauf | alles da | alles da |

Beide Helden trugen nur seltene, nicht verstärkte Stücke. Gemeldet wurde sonst nur Bekanntes: Der Hinweis „Expedition unterbrochen“ liegt mit Absicht über dem Titel, und die Reisekarte läuft hochkant unter dem Blatt weiter.

## Weitere Prüfungen
- Freiraum: 231 Karten, 0 Fälle. Kartenbogen: 16 Aufträge, kein Verstoß.
- Karten im Browser und im Dienst: 464, keine verschieden.
- Ganze Suite: 7543 grün.
- Sichtbarkeit der Etappen (`e2e/etappen.mjs`, auch `--neu` und `--mitte`): nichts aus späteren Etappen, nichts zu früh.
- Sechs freie Aufträge, je 4 Läufe: mit erspielter Ausrüstung 24 von 24 gewonnen (7,8 bis 8,8 min), mit Grundausrüstung 19 von 24.
- Zu zweit über das echte Netz (`e2e/kapitel-gemeinsam.mjs`): die ersten vier Schritte und Edda, gemeinsam aufgebrochen und später dazugekommen, dazu der Schlitten mit später Dazugekommenen. Der Lotse dieses Laufs zündete ebenfalls keine Feuerschalen an und blieb deshalb erst bei `frost_pass` stehen; behoben in `e2e/dienst.ts` und `e2e/lotse.ts`.

## Offen
- `frost_stones` und `frost_resin` sind nicht über das Netz geprüft, `kapitel-gemeinsam.mjs` kann keine Aufträge in fremden Gebieten. Ohne Netz hat W7 sie in Gruppen gespielt.
- Edda liegt mit 6,9 min unter dem Ziel von 8 bis 12.
- Kleinere Abweichungen bei `frost_gate`, `frost_stones` und den Wegen stehen in `missionen-w7.md`.
- Mit Menschen ist nichts gemessen.
