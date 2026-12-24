# Fortschritt und Beute nach Kapitel 5

Was mit einem Helden passiert, der die fünf Kapitel hinter sich hat und die acht Etappen spielt. Die Kapitel selbst sind unverändert, alle Etappen bleiben ausgeschaltet.

## Ergebnis
| Frage | Vorher | Jetzt |
|---|---|---|
| Wird es schwerer? | Neue Gebiete ab Etappe 4 waren nur halb so gefährlich wie die Frostkrone | Alle neuen Gebiete liegen nahe am Ende von Kapitel 5 |
| Steigt das Level? | Ab Etappe 5 fast Stillstand | In jeder Etappe, Level 30 in Etappe 8 |
| Bringen Funde etwas? | Ab Etappe 4 fast nichts | Rund jeder zweite Lauf bringt etwas Besseres |
| Gibt es Besonderes? | Zufall | Der erste Sieg bringt ein Stück, das es nur dort gibt |
| Bleibt Altes brauchbar? | ja | ja, 8 bis 9 der 10 getragenen Stücke sind Einzelstücke und Set-Teile, die es schon in den Kapiteln gibt |
| Weiß man, was kommt? | nur bei Gebieten mit Boss | nach jeder Etappe, auch bei Türen, Jagdbrett und Kette |

## So ist gemessen
`node e2e/etappenkurve.mjs <ordner> --helden 1,2,3` und `--tabelle <dateien>`.
- Vier Klassen mit je drei Helden. Sie entstehen aus den echten Aufträgen der Kapitel (`tests/meta.passage.ts`) und kommen nach rund 30 Stunden mit Level 23 an.
- Danach spielt der Laufbot jede Expedition auf einer echten Karte, allein mit Begleiter, mit echter Beute, Schmiede, Händler und Heiligtum: acht Türen, elf Hauptleute, je neuem Gebiet zwei Siege.
- **Leben je Minute** ist der Schaden, den der Held einsteckt, in Vielfachen seines Lebens. So sieht man auch dann, wie hart es war, wenn niemand fällt.
- **Stunden:** Botminuten mal 1,5 und 4 Minuten Zuflucht je Lauf. Beides ist eine Annahme, nicht an Menschen gemessen.
- **Streuung:** Je Etappe 24 Läufe; bei „Leben je Minute“ schwanken gleiche Einstellungen um etwa ±0,05.
- **Maßstab:** Dieselbe Art Held verliert in den letzten drei Schritten von Kapitel 5 0,61 Leben je Minute, das Herz der Eclipse dauert 117 s (24 Läufe, alle gewonnen).

## Vorher (acht Helden)
Etappe 7 war noch nicht eingemischt. An der Kette kehrte der Bot damals schon am ersten Rastplatz um.

| Etappe | Level | Schaden / Zähigkeit zum Gebiet | Läufe | Leben je Minute | Boss | verloren | Läufe mit besserem Fund |
|---|---|---|---:|---:|---:|---:|---:|
| 1 Frostkrone | 23 → 23 | 3,1 / 2,9 | 2 | 0,34 | 76 s | 0 von 16 | nicht erfasst |
| 2 Türen | 23 → 26 | 5,0 / 5,8 | 10 | 0,93 | – | 9 von 82 | nicht erfasst |
| 3 Jagdbrett | 26 → 28 | 6,1 / 6,3 | 12 | 0,91 | – | 21 von 103 | nicht erfasst |
| 4 Wüste | 28 → 29 | 5,0 / 3,6 | 2 | 0,17 | 49 s | 0 von 16 | nicht erfasst |
| 5 Kette | 29 → 29 | 4,9 / 3,6 | 2 | 0,24 | – | 0 von 16 | nicht erfasst |
| 6 Nebelmeer | 29 → 29 | 4,8 / 3,4 | 2 | 0,15 | 77 s | 0 von 16 | nicht erfasst |
| 8 Morgen | 29 → 29 | 4,5 / 3,2 | 2 | 0,17 | 88 s | 0 von 16 | nicht erfasst |

**Ursache:** Das Level der Gebiete steigt nur von 27 auf 33. Der Held wird in derselben Zeit vor allem durch Schmiede, Heiligtum und Ausrüstung stärker, am meisten bei Türen und Jagdbrett.

## Jetzt (zwölf Helden)
Türen und Jagden spielt der Bot auf dem schwersten Grad, den er sich zutraut, fast immer Albtraum. Die neuen Gebiete spielt er auf Wanderer.

| Etappe | Level | Gegenstandslevel | Läufe | Stunden | Leben je Minute | Boss | verloren | Gold | Essenz | Läufe mit besserem Fund |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 Frostkrone | 23,1 → 23,8 | 20,8 → 21,5 | 2 | 0,6 | 0,54 | 100 s | 0 von 24 | 8.000 | 740 | 83 % |
| 2 Türen | 23,8 → 26,7 | 21,6 → 22,9 | 9 | 2,9 | 0,78 | – | 9 von 114 | 56.900 | 5.100 | 44 % |
| 3 Jagdbrett | 26,7 → 28,9 | 23,1 → 26,2 | 12 | 4,0 | 0,95 | – | 38 von 156 | 117.400 | 11.100 | 49 % |
| 4 Wüste | 28,9 → 29,2 | 26,7 → 27,3 | 2 | 0,7 | 0,57 | 88 s | 3 von 27 | 8.400 | 800 | 59 % |
| 5 Kette | 29,2 → 29,4 | 27,1 → 27,6 | 2 | 0,5 | 0,54 | – | 0 von 24 | 4.400 | 370 | 50 % |
| 6 Nebelmeer | 29,4 → 29,6 | 27,6 → 28,5 | 2 | 0,7 | 0,52 | 184 s | 0 von 24 | 7.500 | 730 | 71 % |
| 7 Unterstadt | 29,6 → 29,9 | 28,9 → 29,0 | 2 | 0,7 | 0,56 | 140 s | 1 von 25 | 8.400 | 780 | 44 % |
| 8 Morgen | 29,9 → 30,4 | 29,4 → 29,6 | 2 | 0,8 | 0,57 | 145 s | 4 von 28 | 10.500 | 910 | 61 % |

Bruchteile sind der gefüllte Teil des Erfahrungsbalkens. Zusammen sind das rund 11 Stunden für den geraden Weg. „Verloren“ enthält einzelne Läufe, in denen der Bot hängen blieb (siehe Offen).

### Nachgezogen für Fassung 42 und das Kapitel Frostkrone
Fassung 42 hat die Kapitel verlängert. Helden kamen danach mit Level 27 statt 23 in der Frostkrone an und standen schon nach den Türen auf Level 30. Neu in `src/data/stages.ts`: `QUEST_GRIT` für Kapitel nach dem Ende und `LATE_XP` für alles übrige. Wer das Herz der Eclipse besiegt hat, bekommt auf freien Reisen noch 10 % (alte Gebiete) oder 20 % (neue) der Erfahrung. Ohne eingeschaltete Etappe gilt beides nicht.

| Etappe (acht Helden) | Level | Läufe | Stunden | Leben je Minute | Boss | verloren |
|---|---|---:|---:|---:|---:|---:|
| 1 Frostkrone (Kapitel) | 27,2 → 27,9 | 17 | 3,2 | 0,67 | 98 s | 3 von 139 |
| 2 Türen | 27,9 → 28,4 | 9 | 2,6 | 0,92 | – | 7 von 72 |
| 3 Jagdbrett | 28,4 → 29,4 | 12 | 4,1 | 0,85 | – | 22 von 104 |
| 4 Wüste | 29,4 → 29,7 | 2 | 0,6 | 0,37 | 89 s | 0 von 16 |
| 5 Kette | 29,7 → 29,9 | 2 | 0,5 | 0,63 | – | 0 von 16 |
| 6 Nebelmeer | 29,9 → 30,2 | 2 | 0,6 | 0,60 | 161 s | 1 von 17 |
| 7 Unterstadt | 30,2 → 30,5 | 2 | 0,6 | 0,63 | 122 s | 0 von 16 |
| 8 Morgen | 30,5 → 30,7 | 2 | 0,8 | 0,56 | 144 s | 0 von 16 |

Bekommen Wüste und Nebelmeer eigene Kapitel, gibt es dort mit `xp` um 0,13 je rund 0,7 Level. Level 30 kommt dann etwa in Etappe 5.

**Je Klasse** (Leben je Minute · verloren):

| Etappe | Wächter | Arkanist | Schattenläufer | Seelenrufer |
|---|---:|---:|---:|---:|
| 1 | 0,73 · 0 von 6 | 0,37 · 0 von 6 | 0,59 · 0 von 6 | 0,47 · 0 von 6 |
| 2 | 0,81 · 0 von 27 | 0,64 · 2 von 25 | 0,97 · 6 von 32 | 0,66 · 1 von 30 |
| 3 | 1,02 · 6 von 36 | 0,61 · 3 von 36 | 1,12 · 15 von 42 | 1,03 · 14 von 42 |
| 4 | 0,33 · 0 von 6 | 0,64 · 1 von 7 | 0,69 · 2 von 8 | 0,56 · 0 von 6 |
| 5 | 0,59 · 0 von 6 | 0,48 · 0 von 6 | 0,55 · 0 von 6 | 0,52 · 0 von 6 |
| 6 | 0,61 · 0 von 6 | 0,47 · 0 von 6 | 0,35 · 0 von 6 | 0,63 · 0 von 6 |
| 7 | 0,40 · 0 von 6 | 0,56 · 0 von 6 | 0,49 · 0 von 6 | 0,75 · 1 von 7 |
| 8 | 0,48 · 0 von 6 | 0,29 · 0 von 6 | 0,65 · 1 von 7 | 0,77 · 3 von 9 |

Sechs Läufe je Feld sind wenig. Der Seelenrufer hat es am Ende am schwersten, bleibt aber nirgends stecken.

**Vorsichtige Helden** (`--grad wanderer`, acht Helden), die alles Alte auf dem leichtesten Grad spielen, kommen mit Level 26 in die Wüste und beenden Etappe 8 mit Level 28:

| Etappe | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|
| Leben je Minute | 0,77 | 0,73 | 0,71 | 0,89 | 0,76 |
| verloren | 2 von 18 | 0 von 16 | 2 von 18 | 4 von 20 | 1 von 17 |

Niemand verlor dort zweimal hintereinander.

## Was sich geändert hat
Alle Werte stehen in `src/data/stages.ts`.
1. **Härte je Gebiet (`GRIT`).** Gegner in den neuen Gebieten halten mehr aus und schlagen härter zu. Gegenstände bekommen davon keine höheren Zahlen.
2. **Erleichterung nach einer Niederlage (`GRIT_EASE`).** Wer in einem dieser Gebiete scheitert, trifft dort bis zum nächsten Sieg auf halb so viel zusätzliche Härte. Eine Meldung sagt es beim Ankommen.
3. **Mindesthärte für Wärter und Hauptleute (`GUARD_FLOOR`).** Auf Wanderer fielen Wärter im Mittel nach 35 s, Hauptleute nach 52 s; jetzt sind es 46 und 74 s. Ab Albtraum ändert sich nichts.
4. **Erster Sieg.** Ein Einzelstück oder Set-Teil, das es nur dort gibt, für die eigene Klasse, und 12 % des Erfahrungsbalkens. An der Kette zählt der erste Sieg über beide Schmiede; eigene Einzelstücke hat sie nicht.
5. **Truhe am Ziel.** Der erste Fund passt zum Helden und an seinen schwächsten Platz, wie schon in den Aufträgen der Kapitel. Er ist mindestens episch und je nach Gebiet in 25 bis 60 % der Fälle legendär. Jeder höhere Grad bringt 20 Prozentpunkte mehr.
6. **Ausblick.** Das Ergebnisbild nennt unter „Als Nächstes“ den Weg durch die Etappen, auch ohne Kapitel. Beispiel: „Die Kette hinauf – Oben an der Kette hämmert nachts jemand.“ Was nicht eingeschaltet ist, kommt nicht vor.

## Gründe für alte Gebiete
| Grund | ab | Einordnung |
|---|---|---|
| 8 Türen, 11 Jagden | Etappe 2 und 3 | je zwei je Gebiet, rund 7 Stunden |
| 24 Aufträge am Brett | Etappe 3 | je 4 bis 5 je altem Gebiet; auf dem geraden Weg schafft man höchstens elf davon |
| Gänge aus der Unterstadt | Etappe 7 | zweites Gebiet im selben Lauf, Gegner auf dem Level der Etappe |
| Am frühen Morgen | Etappe 8 | Funde aus alten Gebieten auf dem Level des Helden |
| Einzelstücke der alten Gebiete | immer | auf Wanderer zu schwach, auf Albtraum ab dem Heiligtum brauchbar |
| Bestellte Set-Teile | Schmiede 2 | verlangen Rohstoffe aus allen Gebieten |

Es gibt genug Gründe. Dünn ist nur die Strecke von Etappe 4 bis 6: Dort kommt nichts Neues für alte Gebiete dazu, es bleiben die Aufträge vom Brett. Ich habe dafür nichts gebaut.

## Tests
- `tests/stages.curve.test.ts`: alle neun Stellungen. Jedes Gebiet ist härter als das davor, ohne Sprung. Jede Etappe bringt Level, etwas Eigenes und den Hinweis auf die nächste, aber nie auf eine ausgeschaltete. Level 30 gibt es nicht vor Etappe 6. Die Kapitel laufen mit und ohne Etappen Zeichen für Zeichen gleich.
- `tests/stages.prize.test.ts`: erster Sieg je Klasse, Truhe am Ziel, Härte, Erleichterung, Mindesthärte.
- **Angepasste Kampftests:** Bosstests der Etappen spielten mit mittelmäßig ausgerüsteten Helden, wie sie dort niemand mehr ist. Ihre Helden sind jetzt um denselben Faktor stärker wie die Gegner; die Grenzen für Dauer und Siege sind unverändert (`earned` in `tests/ai.bot.ts`).

**Nebenbei schneller:** Der Vergleich eines Fundes mit dem Angelegten rechnete jedes Mal auch die Geschichte und die Aufträge mit. Ohne das ist er bei gleichem Ergebnis rund dreimal so schnell, gemessen an 50 simulierten Läufen (12,7 auf 3,9 s).

## Spielstände
`saveVersion` bleibt. Neu ist nur ein Zähler für den ersten Sieg über beide Schmiede (`n_chain_first`), den ältere Stände nicht brauchen. Vorhandene Stücke ändern sich nicht.

## Offen
- **Gruppen:** Die Kurve ist nur allein mit Begleiter gemessen. Bosse zu zweit bis viert prüfen die Kampftests.
- **Menschen:** Der Bot weicht zuverlässiger aus. Ob die Härte für Menschen passt, zeigt erst das Spielen; dafür gibt es die Erleichterung.
- **Gold:** Türen und Jagden auf Albtraum bringen zusammen rund 174.000 Gold. Der Bot gibt fast alles für Schmiede und Ausbau aus, am Ende bleiben etwa 11.000.
- **Bot:** In wenigen Läufen fand er nach einer Tür nicht hinaus, einmal in der Unterstadt nicht zum letzten Gegner. Ob das auch Menschen träfe, habe ich nicht untersucht; die Tür ließ sich in Einzelläufen normal verlassen.
- **Stärke durch Funde** bleibt ab Etappe 4 bei 2 bis 7 % je Etappe. Das ist gewollt: Neues soll anders wirken, nicht nur mehr. Das Modell bewertet jede besondere Wirkung gleich, wie gern man sie trägt, zeigt es nicht.
