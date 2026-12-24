# Klang: Kapitel 1 bis 5, Erzählstimme, Musikverhältnis, Dauerlast

**Niemand hat etwas angehört.** Alles hier ist gemessen: am Ausgang des echten Mischpults (Chromium, offline und in Echtzeit) und an Ereignissen der echten Simulation. Safari ist nicht geprüft.

## 1. Commits, getrennt nach Übernahme
Die Folge liegt auf `origin/main` (Fassung 41, `cd6f50c7`) und enthält nichts von den Etappen. Sie ist über `claude/eclipse-p-klang` erreichbar.

**Alles auf einmal:** `git merge 585a8601`. **Nur bis zu einer Stelle:** denselben Befehl mit einem früheren Commit; jeder steht für sich, und die Reihenfolge zählt.

| Commit | Inhalt | gehört zu |
|---|---|---|
| `9186b926` | Werkzeug: gerechnete Stimmen für `ableiten.py` | Voraussetzung für das Folgende |
| `0cae69bd` | Zusammenspiel: Einladung, Nachricht, Gruß, Freundschaft, Kommen und Gehen | veröffentlicht |
| `a60b7f32` | Auftragsarten: Teilerfolg, gefundene Spur | Kapitel |
| `1fb53554` | „Ziel erreicht“ (sofort) und geschaffte Etappe (Kapitel) | beides |
| `16925e16` | Anfangsfilm: Reesas Stimme frei | veröffentlicht |
| `75dc6b52` | Jagd: Flucht klingt; Etappenklang vor der Siegesmusik | Kapitel |
| `20e8e3fb` | Musik hält im Gedränge Schritt | veröffentlicht |
| `294647f3` | Kapitelende klingt | Kapitel |
| `585a8601` | Messlauf für 20 Minuten Dauerlast (nur Werkzeug) | – |

Auftragsarten und Kapitelziele schweigen, solange die Kapitel ausgeschaltet sind; sie dürfen mit übernommen werden.

**Etappen, nicht in der Folge:** `8457f2b5` ist der alte gemischte Commit. Was er über die Folge hinaus hat, sind allein die Klänge der Etappen (`src/audio/stages.ts`, `docs/befunde/klang-etappen.md`). Wer später die Etappen will, mischt den ganzen Zweig; die Überschneidung ist dort schon aufgelöst.

## 2. Kapitel 1 bis 5
Ein Bot hat jeden Auftrag aller fünf Kapitel einmal gespielt, die Klangregie hat jedes Ereignis mitgehört. Der Auftrag „Der Rabenjäger“ lief zusätzlich mit `?kapitel` im Browser, vom Gespräch bis zum Ergebnisbild.

| Stelle | Befund | Stand |
|---|---|---|
| Reesas Stimme im Anfangsfilm | An fünf Stellen fast oder ganz verdeckt, am schlimmsten beim Kettenrasseln in Satz 3: eine halbe Sekunde lang 3,2 dB **unter** den Geräuschen | behoben: überall mindestens 3 dB über allem Übrigen, je Satz mindestens 10 dB; auf dem Handylautsprecher ebenso |
| Film mit der Laterne | 11,5 und 13,1 dB über allem | in Ordnung |
| Flucht des Gejagten | In allen Jagden verschwand er lautlos | behoben, weit zu hören |
| Ergebnisbild: Etappe | Der Klang ging nahezu in der Siegesmusik unter (Einsatz höchstens 3 dB darüber) | behoben, 3 dB lauter |
| Ergebnisbild: Kapitelende | Der Sieg über den Kapitelboss klang schwächer als eine geschaffte Etappe | behoben, gleicher Klang |
| Zwischengegner | Auftritt, Ausholen, Schmerz, Wendung und Fall haben bei allen fünf eigene Laute. Ihre Sätze selbst haben keinen eigenen Laut; meist erklingt im selben Augenblick ein Ruf | in Ordnung |
| Gespräche | Jede Zeile findet eine Aufnahme der richtigen Person und Stimmung; stumm sind nur Segenswahl und Erzähler, mit Absicht | in Ordnung |
| Befreite | Aus dem Käfig kommt nur das Klirren, kein Aufatmen. Eine passende Stimme fehlt im Vorrat | offen, Wunsch: `freed_relief`, 1 s, 4 Fassungen, „Wordless relieved exhale, adult, close, tired but happy“ |

**Kapitelfilme** (`k_woods` bis `k_citadel`, `f_open`, `f_close`) gibt es nur im Zweig `claude/eclipse-r-kapitel23`; dort nur gemessen, nichts geändert. Sie haben keine Erzählstimme, also kann dort nichts Reesa übertönen. −22 bis −23,4 LUFS, Spitze höchstens −6,9 dBTP, keine fehlenden Klänge, keine Stille über 0,3 s. Unter der Musik kaum zu hören sind Windböen: in `k_citadel` bei 41,9 und 53 s (−19 dB), in `k_woods` bei 20,4 s, in `f_open` bei 0,4 und 3,6 s, in `f_close` bei 15,4 s. Drei- bis vierfache Stärke in der Zitadelle bringt sie auf rund −10 dB. Sie fehlen nicht hörbar; wer sie nicht lauter will, kann sie streichen.

## 3. Musik gegen Klänge
Gleiche Reglerstellung, Musik gegen Eigenes und Gefahr, so wie man es hört (samt Absenkung):

| Kampf | vorher | jetzt |
|---|---|---|
| zu viert gegen 18 | −3,6 dB | −2,3 dB |
| zu viert, je Gebiet | −2,3 bis −3,6 dB | −0,9 bis −2,4 dB |
| allein gegen 6 | −2,9 dB | −1,6 dB |
| Bosse | −0,3 bis +0,7 dB | unverändert |
| Handylautsprecher | nicht gemessen | −3,0 bis +0,6 dB |

Der Messstand hatte die Absenkung bisher herausgerechnet und darum zu gute Werte gezeigt. Jetzt kommt die Musik um bis zu 1,5 dB nach, sobald mehr als 6 Klänge je Sekunde fallen (`CROWD` in `src/audio/mixer.ts`). Warnzeichen heben sich unverändert um 8,5 dB ab. Eine Kleinigkeit bleibt: `vier_woods` hat 25,1 statt höchstens 25 Anschläge je Sekunde, so auch auf `main`.

Ab Werk steht die Musik auf 70 %, die Klänge auf 80 %. Wer nichts verstellt, hört die Musik also noch einmal 2,3 dB leiser. Sollen beide auch dann gleich wirken, müsste die Vorgabe geändert werden.

## 4. Zwanzig Minuten wilder Kampf
| Messung | Ergebnis |
|---|---|
| Nur Klang, zu viert, Kampf an Kampf (`node e2e/audio.last.mjs --min 20`) | 0,14 ms je Bild am Anfang wie am Ende, 99 % unter 1 ms. 227.000 Knoten erzeugt, davon leben 108 bis 180 zugleich; danach nur noch das Mischpult (69) und keine Stimme. Klänge höchstens 32,7 von 38 MiB, Skriptspeicher 62,4 → 62,9 MB, höchstens 19 Stimmen zugleich |
| Ganzes Spiel mit Horde (`node e2e/dauerlauf.mjs --min 20 --horde 20`) | Klang 0,24 bis 0,4 ms je Bild (kurz nach einem Gebietswechsel 0,5), 40 bis 45 MB ohne Anstieg, 98 bis 103 lebende Tonknoten von Anfang bis Ende |

Es bleibt nichts liegen; geändert wurde dafür nichts. Die Zeiten stammen von einem Rechner ohne Grafikkarte, ein Handy ist langsamer.
