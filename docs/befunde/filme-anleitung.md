# Einen neuen Film bauen (Z1 bis Z3)

Grundlage steht (Z0). Jedes Paket arbeitet in eigenen Dateien; an gemeinsamen Stellen ändert es nur seine Zeilen in `src/film/live.ts`.

## Welche Dateien ein Paket anfasst
| Datei | Was dort steht |
|---|---|
| `src/film/<kennung>.ts` | Drehbuch und Kamera: `SCRIPT` (Schnitte, Untertitel, Klang, Blenden) und `CAMS` (Fahrten je Schnitt, `wide` und `tall`). Heute ein Gerüst über `draft`. |
| `src/render/film/sets/<kennung>.ts` | eigener Schauplatz: `build(st, cast, film)`. Heute ein Gerüst über `draftSet`. |
| `src/film/live.ts` | Freigabe: `false` → `true`, nur die eigenen Zeilen |
| `docs/befunde/filme-<paket>.md` | Bericht |

- **Nicht anfassen:** `contracts/film.ts`, `film/script.ts`, `film/late.ts`, `sets/index.ts`, `app/chapterFilm.ts`. Kennungen, Tabellen und Auslöser sind fertig. Fehlt dort etwas, dem Lead melden.
- **Vorlagen:** Drehbuch `src/film/morning.ts`, Schauplätze `sets/dunes.ts` und `sets/garden.ts`.
- **Schnittkennungen** beginnen mit der Filmkennung und einem Unterstrich (`b_woods_1`, `b_woods_fall`). Sie gelten über alle Filme; ein Test prüft es.
- **Schauplätze:** Der eigene heißt wie der Film (`set: 'b_woods'`). Vorhandene (`glade`, `gate`, `deep`, `throne`, `court`, `hill`, `sky` …) lassen sich im selben Film mitbenutzen: einfach im Schnitt nennen. Mehrere eigene Orte liegen in einer Datei, zum Beispiel weit auseinander wie Garten und Hügel in `sets/garden.ts`.
- **Mehr Dateien** (eigene Darsteller, Requisiten) sind erlaubt, solange nur die eigenen zwei Dateien sie einbinden. Dann laden auch sie erst mit dem Film.
- **`hold`, `handover`, `dur`:** Bis `hold` kann der Film warten (die Welt lädt noch, ein Mitspieler hängt nach). Die Einstellung muss dort also in ruhiger Bewegung weiterleben: Bewegung an `live` hängen, nicht nur an `t`. Bei `handover` gehört das Bild der Spielwelt; vorher auf Schwarz oder Weiß blenden.
- **Länge der Untertitel:** höchstens 20 Zeichen je Sekunde, ohne Überlappung.

## Ansehen
```
# Kontaktbogen: Standbilder zu festen Zeiten, auch vor der Freigabe
node e2e/film.mjs ziel.png --film b_woods --t 0.5,1,1.5,2 --size 852x393
node e2e/film.mjs ziel.png --film b_woods --t 0.5,1,1.5,2 --size 1600x900 --cls shade --gruppe 4 --cost

# Laufend mit Ton, im echten Spielrahmen (npm run dev):
http://localhost:5173/?debug&film=b_woods        dazu &cls=guardian|shade|arcanist|soulcaller

# Mit echtem Auslöser im Spielablauf, vor der Freigabe:
http://localhost:5173/?debug&filme=b_woods       oder mehrere mit Komma, oder &filme=alle
```
`--gruppe 1` gibt es nicht: Ohne die Angabe spielen Held und Begleiter, `--gruppe 2` bis `4` ist eine Gruppe. `--cost` nennt die teuersten Netze; jede Zeile nennt Zeichenaufrufe und Dreiecke.

## Wann welcher Film kommt
Festgelegt in `src/app/chapterFilm.ts`, geprüft in `tests/film.late.test.ts`. Jeder läuft je Spielstand einmal (Merker `film_<kennung>`).

| Film | Auslöser |
|---|---|
| `b_woods`, `b_valtheris`, `b_ashlands`, `b_citadel` | Aufbruch zum Boss des Kapitels, allein oder in der Gruppe. Das Gebiet lädt hinter dem Film. Schon die Wahl am Portal baut ihn vor. |
| `h_kater` | erste Rückkehr aus einem Lauf nach dem Sieg über den Hirsch, wenn sonst kein Film folgt; solange die Sonne noch schwarz ist |
| `s_joren` | gleich nach `k_sanctum`, vor dem Hof. Beide laufen nacheinander. |
| `j_open` | nach dem ersten Gespräch mit Jorid im Hof (`talk_guest_lodge`), damit hängt das Jagdbrett |
| `c_close`, `n_close` | nach dem Ergebnis des letzten Auftrags von Kette und Nebelmeer, vor der Heimkehr |

Wer nur mitreist und im eigenen Kapitel noch nicht so weit ist, sieht den Film nicht und kommt gleich weiter.

## Freischalten
1. Abnahme aus `filme-auftrag.md` erfüllen.
2. In `src/film/live.ts` die eigene Zeile auf `true` stellen.
3. Prüfen:
```
npx tsc --noEmit
npx vitest run tests/film.test.ts tests/film.scenes.test.ts tests/film.late.test.ts
npx vitest run tests/laden.test.ts
```
Ein freigegebener Film läuft von selbst durch alle allgemeinen Filmprüfungen (Kamera, Untertitel, Klangnamen, Haltungen in jedem Bild). Ein Gerüst lässt sich nicht freigeben, ein Test verhindert es.

## Hinweise zum Inhalt
- **`c_close`:** `src/data/story/chain.ts` (letzter Satz von Arnulf) und `src/data/npcs/chain.ts` sagen, dass die Kette nachts weiterwächst, „solange der Nagel hält“, und das Kapitel lässt sich danach weiter hinaufsteigen. Im Auftrag ziehen Arnulf und Frauke den Nagel. Das widerspricht sich. Z3 klärt das mit dem Lead, bevor es baut.
- **`n_close`:** Nach dem Film zeigt die Zuflucht selbst, wie die ersten Boote anlegen (`src/sim/world/sea/homecoming.ts`). Nicht wiederholen, was dort gesagt wird.
- **`s_joren`:** `talk_maera_after_oracle` erzählt danach von Schal und Hand. Der Film sollte dazu passen.
- **Kuschel und Gizmo** nur in `h_kater` und `b_citadel`; `tests/film.late.test.ts` hält das fest. Ein gemeinsamer Bau für beide darf `cats.ts` heißen, in `src/render/film/cast/`.
