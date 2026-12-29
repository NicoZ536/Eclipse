# Fehlersuche P7: Oberfläche

Auftrag: `docs/befunde/fehlersuche-auftrag.md`. Jede Zeile der Prüfliste stammt aus dem Code: Jeder Zustand jedes Fensters hat eine Szene, die ihn mit echten Eingaben herstellt, aufnimmt und misst (Überstand, Überlappung, abgeschnittene Zeilen, Tippflächen unter 44 px, Schrift unter 12 px).

Größen: `quer`/`ip` = iPhone 15 Pro quer mit sicheren Rändern (852 × 393), `safari` = dasselbe mit Adressleiste, `se`/`flach` = kleine Telefone (667 × 375 / 320), `ipmax` = 932 × 430, `tab` = 820 × 1180, `lap`/`pc` = 1280 × 720, `gross`/`pc` (panels) = 1440 × 900, `fhd` = 1920 × 1080.

## Prüfliste: Fenster im Bilderbogen (`src/ui/dev/panels.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `archive` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-bestie` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-bestien` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-blatt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-boss` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-geschichte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-lehre` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-mitte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-mitte-fremd` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-rezept` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-schriften` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `archive-synergien` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag-alles` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag-angelegt` | panels: quer | in Ordnung, Szene war veraltet | Szene berichtigt | ja (quer, pc) |
| `bag-platz` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag-sammeln` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag-stueck` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `bag-winter` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `board` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `board-auftraege` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `board-leer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `guide` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (pc) |
| `guide-abwehr` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `guide-elemente` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `guide-steuerung` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `guide-vorraete` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (pc) |
| `harbor` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `harbor-neu` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `harbor-voll` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-faehigkeiten` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-gelernt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-punkt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-punkte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-talent` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-talente` | panels: flach, quer, lap, pc, tab | Fund 31 | `79d8c55`, `ed50a9d` | ja (quer, pc) |
| `hero-weg` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `hero-ziele` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `map` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `map-legende` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `market` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `market-verkaufen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `market-waage` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (pc) |
| `market-ware` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `pause` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `pause-tagebuch` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal` | panels: alle-flach, alle-quer, flach, quer, alle-lap, alle-pc, alle-tab, lap, pc, tab | Fund 13 | `960080c` | ja (quer, pc) |
| `portal-alt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-fern` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-frost` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-haupt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-karte` | panels: flach, quer, lap, pc, tab | Fund 13 | `960080c` | ja (pc) |
| `portal-kette` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-light` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-meer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-morgen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-morgen-karte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `portal-offen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `sanctuary` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `sanctuary-eid` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `sanctuary-licht` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `sanctuary-tausch` | panels: flach, quer, lap, pc, tab | Fund 20 | `e7a22b3` | ja (quer, pc) |
| `settings` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy-ausbau` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy-fertig` | panels: flach, quer, lap, pc, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (quer, pc) |
| `smithy-herstellen` | panels: flach, quer, lap, pc, tab | Fund 1 | `960080c` | ja (quer, pc) |
| `smithy-neu` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy-schlag` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy-umschmieden` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `smithy-zerlegen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `start-archive` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `start-market` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `start-sanctuary` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `start-smithy` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `start-training` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training-ausbau` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training-held` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training-renn` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training-uebung` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |
| `training-wanderer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | ja (quer, pc) |

## Prüfliste: Szenen (`src/ui/dev/shots.mjs`)

### Titel

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `title` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `titleSaved` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `titleInvite` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `titleInviteNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `titleApp` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `titleBright` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Sonstiges

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `create` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `createBack` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `select` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `rush` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `keyBind` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `keyMouse` | shots: se, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `lootGround` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 15 | `79d8c55` | ja (ip; Stichprobe tab) |
| `restDialog` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | ja (ip) |
| `keyRefused` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Start

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bootFailed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bootThrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `bootSlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Spielanzeige

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hud` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudNotch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudEnter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | ja (ip; Stichprobe se, tab, fhd) |
| `hudEnterLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudEnterHint` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudWay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `hudWaySlant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudWayBack` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudMeet` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudMeetNorth` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudMeetTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudReady` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudSoul` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | ja (ip; Stichprobe se, tab, fhd) |
| `hudBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | ja (ip; Stichprobe tab) |
| `hudIntro` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | ja (ip; Stichprobe se, tab, fhd) |
| `hudSeals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 7 | `a4021b5` | ja (ip; Stichprobe safari, tab) |
| `hudPad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `hudTip` | shots: fhd, gross, pc | in Ordnung | – | ja (ip) |
| `hudHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudNpc` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudCoop` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudAim` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudRevive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudFallen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudLevel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudHint` | shots: fhd, gross, pc, se, tab | in Ordnung | – | ja (ip; Stichprobe se, tab, fhd) |
| `hudHintFeed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudNames` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudTitleBark` | shots: ip, ipmax, safari, se, sesaf, tab | Fund 6 | `c85c6dc`, `28f09ba` | ja (ip) |
| `hudLongGoal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudGiftToast` | shots: fhd, gross, pc, se, tab | in Ordnung | – | ja (ip) |
| `hudEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudFail` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 25 | `4b0bcd8` | ja (ip; Stichprobe tab) |
| `hudBossDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 6 | `c85c6dc`, `28f09ba` | ja (ip; Stichprobe safari, tab) |
| `hudParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudParty3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyFar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `hudPartyMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyMe` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudLight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudVeil` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudCharges` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudShut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudHintTarget` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudHintMark` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudHintBlock` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudBarkGoal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudWatch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudWatchTurn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudRows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudAway` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudThirdLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudLieLong` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPairFit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudLieOne` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyFit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudPartyArrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 5, 6 | `af42b04`, `0f7c163` | ja (ip) |
| `hudSealArrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 7 | `a4021b5` | ja (ip) |
| `hudReviveHint` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudFallenRound` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudFallenKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudLetGo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `hudArrowTips` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 5, 6 | `af42b04`, `0f7c163` | ja (ip) |
| `hudHelpTogether` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |

### Karte

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `map` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `mapAll` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `mapZoom` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `mapHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `mapParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |

### Nebelmeer

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `seaPier` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `seaBoat` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `seaSoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `seaMap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `seaMapLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Stationen und Karten am Ende des Spiels

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `lMap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lMapMid` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lMapSix` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoFrostcrown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoLightsands` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `lGoSkychain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoMistsea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoUndercity` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoMorningland` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoDaily` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoEarly` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lShut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lShutSea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBeasts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBeastEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lRecords` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `lSkills` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lStory` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lAltar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBarter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 20 | `e7a22b3` | ja (ip; Stichprobe safari, tab) |
| `lMarket` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lSell` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lForge` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lCraft` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lTrain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lHarbor` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lHarborMeal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lHarborPoor` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lHarborLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBoard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBoardFew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBoardPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lJobs` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lJobPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lGoals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lInFrostcrown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lInLightsands` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `lInSkychain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `lInMistsea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 21 | `80afb3d` | ja (ip) |
| `lInUndercity` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 21 | `80afb3d` | ja (ip; Stichprobe fhd) |
| `lInMorningland` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Tasten und Gesten am Telefon

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `touchIdle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchFull` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchRevive` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchCombat` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchWindow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchReframe` | shots: se | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `touchPage` | shots: fhd, gross, ip, pc, se, tab | in Ordnung | – | ja (ip) |
| `touchCharges` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchHeal` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `touchFight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchAim` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchStrike` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `touchTexts` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchGround` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchCamera` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchSafe` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `touchOptions` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchHeavy` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchBright` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchKits` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchThumb` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `touchGuest` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `touchPanels` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Charakter

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `heroFlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroFigures` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroStats` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroAbilities` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 31 | `79d8c55`, `ed50a9d` | ja (ip) |
| `heroAbilityPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroAbilityOpen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `heroWeapon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroTalents` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroTalentOpen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroTalentNotch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `heroGoals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Gepäck

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `invToast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invGuardian` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 12 | `63e7b2c`, `cee6d3e` | ja (ip) |
| `invShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invArcanist` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invSoulcaller` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `inv` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invFinds` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 11 | `63e7b2c` | ja (ip) |
| `invFindsFull` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invFindsGrid` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 11 | `63e7b2c` | ja (ip) |
| `invFeed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invWear` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invItem` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invTraits` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `invTraitsCmp` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `invHead` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `invRing` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invVacant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `invFilter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invMulti` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invAsk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invTip` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `invRun` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Talente je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `talGuardian1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talGuardian2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talGuardian3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talShade1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `talShade2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talShade3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talArcanist1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talArcanist2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talArcanist3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talSoulcaller1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talSoulcaller2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talSoulcaller3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `talkVeyra` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Fähigkeiten je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `abGuardian` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `abShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `abArcanist` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 12 | `63e7b2c`, `cee6d3e` | ja (ip) |
| `abSoulcaller` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Häuser der Zuflucht

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bFlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bFlowMore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bTwice` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bFresh` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bFreshBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bFreshLore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `bAsk` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bVow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPartyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPartyMates` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPartySyn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPortal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPortalNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPortalBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bMarketWear` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPortalAll` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `bTeach` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `bRecords` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bStory` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bSyn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bBeasts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bMates` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bHeroes` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bYard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bVisions` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bYardShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `bYardArc` | shots: fhd, gross, pc | in Ordnung | – | ja (ip) |
| `bYardSoul` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bTeachG` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bTeachS` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bTeachC` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bForge` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bForgeBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | ja (ip) |
| `bTeachBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bPortalBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bForgeIdle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bRework` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bReworkTrait` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `bCraft` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bMade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bScrap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bWorks` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bMarket` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bSell` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bAltar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bBarter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |

### Auswertung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `resultToast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 4 | `4d232e2` | ja (ip) |
| `resultTip` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultTipMyth` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `resultWon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 29 | `ba505cf`, `97f434e` | ja (ip) |
| `resultLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultCut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultLoot` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultStaged` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultKeep` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `resultFour` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Auswertung mit Server

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bookWriting` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bookLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bookParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bookPartyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bookReceipts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bookReceiptsNext` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `bookReceiptsEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Gespräche und Angebote

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `dTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dTalkTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dVision` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `dLore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `dVerse` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dShrine` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dOath` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dEcho` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dBlood` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dObelisk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dDice` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 30 | `8b40b62` | ja (ip) |
| `dMerchant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dStall` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dBoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dBoonShort` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 29 | `ba505cf`, `97f434e` | ja (ip) |
| `dBoonPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dBoonMash` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dBoonHold` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `dLostExit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Rast

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `pauseLeave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `pauseLeaveEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pauseLeaveHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pauseHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pauseAbandon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pauseFour` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `pauseFourLeave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Einstellungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `set_graphics` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_sound` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_keys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_aim` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_touch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `set_display` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_save` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_install` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_saveSafari` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `set_saveTight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Wegweiser

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `g_journey` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_controls` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_defence` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_elements` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_status` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 3 | `48389ae` | ja (ip) |
| `g_supplies` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 10 | `ba12a7a` | ja (ip) |
| `g_haven` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_return` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_statusEnd` | shots: fhd, ip, pc, se, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `g_traits` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_defenceEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `g_suppliesEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `g_touch` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### große Schrift

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bigTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bigBoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | ja (ip; Stichprobe safari, tab) |
| `bigSettings` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bigTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bigTitleNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `bigPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | ja (ip) |

### Gruppe

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `partyWorld` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `partyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Grundbedienung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `baseMulti` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `baseHold` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `baseTouch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `baseTurn` | shots: se | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `baseClose` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `baseMotion` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `baseAsk` | shots: fhd, ip, pc, se, tab | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip; Stichprobe safari, tab) |
| `baseMouse` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `baseKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Konto

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `accTitleQuiet` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `accTitleClosed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accTitleGuest` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accTitleActive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `accTitleExpired` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accTitleStay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageStay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accTitleConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLogin` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginErrors` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `accLoginWrong` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginWait` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginBusy` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accNoRegister` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accRegister` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accRegisterTaken` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accRecover` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accRecoverDone` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accCode` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accCodeKept` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accKeyboard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageTick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accKeysIos` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPage` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageLow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageBlocked` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accSaveActive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageGuest` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageGame` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accMark` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Kontozeichen an anderer Ecke als die Zahlen | `b4fdb08` | ja (ip) |
| `accRestore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLogout` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accOthers` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPassword` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `accPasswordDone` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accNewCode` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accDelete` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accDeleted` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accAdopt` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accAdoptEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accTransfer` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accInvite` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip; Stichprobe tab) |
| `accLeaveOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accEarlyTap` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `accNewerSave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accAside` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accLoginRace` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accWaitStays` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accFresh` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accPageLocked` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `accOutside` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe se, safari, tab, fhd) |
| `accRegistration` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `accExpiredSheet` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab, fhd) |
| `accSpoken` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | ja (ip) |
| `accFocusKept` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Miteinander

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `soc_einladen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_leer` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_gast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `soc_viele` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_viele_unten` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_gruppe` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_mission` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_aufbruch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 23 | `b4fdb08` | ja (ip; Stichprobe tab) |
| `soc_tafel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_hinweis` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_hinweis_zug` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_rueckfrage` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_warten` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_besuch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_person` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_melden` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_besuch_schild` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_blasen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_chat` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 24 | `e27db39` | ja (ip) |
| `soc_chat_freunde` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_chat_freund` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 24 | `e27db39` | ja (ip) |
| `soc_chat_tafel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_rad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 22 | `432c41f` | ja (ip) |
| `soc_rad_senden` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_verlauf` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_titel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_rast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | langer Name lief aus der Kachel | `e27db39` | ja (ip; Stichprobe safari, tab) |
| `soc_portal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `soc_einstellung` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

### Störungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sysConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysConflictTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysConflictPanel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysTakeOver` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip; Stichprobe safari, tab) |
| `sysLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysLostLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysRecovered` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysRecoveredWin` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysRecoveredReal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysUnsaved` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 17 | `e27db39` | ja (ip) |
| `sysUnsavedHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysUnsavedPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 17 | `e27db39` | ja (ip) |
| `sysUnsavedTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 18 | `e27db39` | ja (ip) |
| `sysBootMissing` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |
| `sysBootError` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | ja (ip) |

## Prüfliste: Titel, Einstellungen, Wegweiser, Konto gegen den echten Spielserver (`src/ui/dev/menu.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `erstbesuch` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `erstbesuchHeld` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gast0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gast1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gastMehrere` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `konto0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `konto1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoMehrere` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `langeNamen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `pruefung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `abgleich` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `abgleichWartet` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `abgelaufen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `abgelaufenLang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `konflikt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `konfliktSpaeter` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `serverAus` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `serverAusNeu` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `keinNetz` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `neueFassung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `offenerLauf` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einladung0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einladung1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einladungKonto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `grossErst` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `grossEinladung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `klein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `ruhig` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmelden` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `registrieren` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `konto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wanderer` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `erstellen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstellungen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegweiser` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `serverZurueck` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gastAngemeldet` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `fokus` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `doppeltipp` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `unterDemFinger` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `langesDruecken` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenMenue` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenErst` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenEinstellungen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenRueckfrage` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenErstellen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b`, `866ecdf8` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `drehenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `leisteFaehrt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `tastaturZu` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `seitenspeicher` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `gesten` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `stoerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `stoerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `stoerungUeberFrage` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstGrafik` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstGrafikGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstGrafikKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKlang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKlangGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKlangKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstTouch` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstTouchGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstTouchKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstZiel` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstZielGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstZielKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSteuerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSteuerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSteuerungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstDarstellung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstDarstellungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstDarstellungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSpielstand` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSpielstandGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstSpielstandKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKonto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKontoGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstKontoKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstAlsApp` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstAlsAppGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `einstAlsAppKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 33 | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegReise` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegReiseGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegReiseKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSteuerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSteuerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSteuerungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVerteidigung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVerteidigungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVerteidigungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSynergien` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSynergienGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegSynergienKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZustaende` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZustaendeGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZustaendeKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVorraete` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVorraeteGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegVorraeteKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZuflucht` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZufluchtGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegZufluchtKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegRueckkehr` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegRueckkehrGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wegRueckkehrKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoseite` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoseiteGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoseiteKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoGeraete` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `kontoOffen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `passwort` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `passwortTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `neuerCode` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `loeschen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `loeschenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `codeblatt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `codeblattGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmeldenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmeldenKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 35 | `39502ab4` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmeldenGrund` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmeldenFehler` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `anmeldenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `registrierenFehler` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `registrierenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `registrierenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `vergessen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `vergessenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `vergessenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `uebernehmen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `uebernehmenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `uebernehmenEine` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahl` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlViele` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 26 | `a43d928` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 32 | `8670d08b`, `866ecdf8` | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlLang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlLangGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlGeladen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlGeladenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `wahlEiner` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `abschied` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `schaffen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `schaffenSchatten` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `schaffenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |
| `schaffenKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | ja (667 × 320, 852 × 393, 1440 × 900; Übersicht 932 × 430) |

## Funde und Behebungen

| Nr. | Fund | Ursache | behoben in | nachgeprüft |
|---|---|---|---|---|
| 1 | Schmiede, Herstellen: Kosten liefen am Telefon in die rechte Spalte | Knopfzeile brach um, obwohl keine Begründung darunter steht | `960080c` | Bild `smithy-herstellen`; N7: gesehen |
| 2 | Meldungen verdeckten den Titel offener Fenster | Meldungen standen linksbündig im Kopf | `b2e24cc` | Bilder; N7: gesehen |
| 3 | „Einen Moment …“ blieb stehen, obwohl das Fenster längst da war | Meldung lief nach Zeit ab, nicht nach Ergebnis | `48389ae` | Bild `g_status`; N7: gesehen |
| 4 | App-Meldungen wie „Speichern fehlgeschlagen“ verschwanden beim Wechsel zur Auswertung | alle Meldungen wurden dabei gelöscht | `4d232e2` | Szene `resultToast`; N7: gesehen |
| 5 | Richtungspfeile lagen unter Meldungen und Ortsnamen | Platzsuche kannte nur Tasten und Leisten, keine Texte | `af42b04` | Test `ui.hud`, Bilder; N7: gesehen |
| 6 | Bossworte und Ortsrufe überdeckten Pfeile, Nachruf eines Bosses schrumpfte in eine Zeile | keine Höchstbreite, zu langsames Ausblenden | `c85c6dc`, `0f7c163` | Test `ui.hud`, Bilder; N7: gesehen |
| 7 | Siegelschrift am Bildrand angeschnitten | wurde bis zur Kante gezeichnet | `a4021b5` | Bild `hudSealArrows`; N7: gesehen |
| 8 | Update-Hinweis verdeckte am Telefon Menütasten | feste Lage statt des freien Meldungsplatzes | `a4021b5` | Bild; N7: gesehen |
| 9 | Technische englische Startfehler, falscher Weg zur Drehsperre auf Android | Meldung des Browsers wurde durchgereicht, Text galt nur für iPhone | `b2e24cc` | Test `ui.loading`; N7: gesehen |
| 10 | Wegweiser nannte nur einen von mehreren Fundorten eines Rohstoffs | nur das erste Gebiet wurde gelesen | `ba12a7a` | Test `ui.buildings`; N7: gesehen |
| 11 | Reiter „Ziele“ rutschte auf Expeditionen aus dem Bild | Zahl der Funde zu lang | `63e7b2c` | Bild `invFinds`; N7: gesehen |
| 12 | Kurze Wörter wurden getrennt („Arka-nist“) | Silbentrennung ohne Mindestlänge | `63e7b2c` | Bild `abArcanist`; N7: gesehen |
| 13 | Portal: Hinweis lag am Telefon im unsicheren Rand, Weg-Liste stieß an | sicherer Rand fehlte | `960080c`, `ba12a7a` | Bilder `portal-*`; N7: gesehen |
| 14 | Texte: Anrede mit männlicher Form, „der Hauptmann“ für Frauen, fehlende Punkte und Anführungszeichen, „fps“, Dezimalpunkt statt Komma, fehlende Tausenderpunkte, „Zieh“ | einzelne Textstellen | `960080c`, `ba12a7a`, `b2e24cc` | Tests, Bilder; N7: gesehen |
| 15 | Tablet: Hinweistexte lagen unter Joystick und Tasten | Lage galt nur für breite Bilder | `79d8c55` | Bild `lootGround`; N7: gesehen |
| 16 | Tablet: großer Ortsname lief über Karte und Menütasten | Höhe in Prozent statt unter der Karte | `e27db39` | Bilder `hudTitle`, `hudBoss`; N7: gesehen |
| 17 | „Nicht gesichert“ lag über den Reitern der Rast, Pfeile lagen darunter | feste Lage, Platzsuche kannte das Schild nicht | `e27db39` | Bild `sysUnsavedPause`; N7: gesehen |
| 18 | Meldungen im Titel lagen am Telefon auf „Fortsetzen“ | Abstand für hohe Bilder | `e27db39` | Bild `sysUnsavedTitle`; N7: gesehen |
| 19 | Große Schrift: Knopf der Schmiede abgeschnitten, „Zum Titel“ unter „Weiter“, Segenskarten zu breit, Schrein-Text am Knopf | feste Breiten | `448627c`, `ba505cf`, `4b0bcd8` | Bilder `bForgeBig`, `bigPause`, `bigBoon`, `restDialog`; N7: gesehen |
| 20 | Heiligtum: Knöpfe der Tauschzeile brachen aus der Spalte | vier Knöpfe ohne Platzgrenze | `e7a22b3` | Bild `lBarter`; N7: gesehen |
| 21 | Karte: Ortsnamen übereinander, wenn man das Fenster bei offener Karte größer zog | Breiten nur beim Öffnen gemessen | `80afb3d` | Bild `lInUndercity` nach Größenwechsel; N7: gesehen |
| 22 | Schnellchat-Rad: „Mausrad: weitere“ von der Personentaste verdeckt | Taste blieb unter dem Rad stehen | `432c41f` | Bild `soc_rad`; N7: gesehen |
| 23 | Tablet: Einladungskarte zu schmal für das Ziel | Breite aus dem PC-Bild | `b4fdb08` | Bild `soc_aufbruch`; N7: gesehen |
| 24 | Namen im Chat am Finger nur 22 px hoch | Tippfläche so groß wie die Schrift | `e27db39` | nur im Code, die Messung sieht die Zugabe nicht; N7: offen: nur im Code belegt |
| 25 | Tablet: „Nicht geschafft“ ragte aus dem Kreis | Schriftgröße ohne Bezug zum Kreis | `4b0bcd8` | Bild `hudFail`; N7: gesehen |
| 26 | Spielstände: lange Namen schoben Zeilen übereinander | Zeilen durften schrumpfen | `a43d928` | Zustand `wahlViele`; N7: gesehen |
| 27 | Wegweiser am Tablet quer: Reiter 37 px hoch | Mindesthöhe nur in rem | `a43d928` | Zustände `weg*`; N7: gesehen |
| 28 | Nach dem Hinweis „Das Fenster ist zu schmal“ war der Tastaturfokus weg | Fokus wurde nicht gemerkt | `a43d928` | von Hand gemessen; N7: offen: nicht nachgestellt |
| 29 | Zahl und Rohstoff getrennt („4 / Eclipse-Splitter“), Trennpunkt am Zeilenanfang | normales Leerzeichen | `ba505cf`, `97f434e` | Bilder `resultWon`, `dBoonShort`; N7: gesehen |
| 30 | Totenwürfel: „55 %: wähle …“, „du bekommst“ klein nach dem Doppelpunkt | Textstelle | `8b40b62` | Bild `dDice`; N7: gesehen |
| 31 | Ultimative Fähigkeit: Text stieß an die Platznummer, Talente: Überschriften klebten am Knopf | Abstand fehlte | `79d8c55`, `ed50a9d` | Bilder `heroAbilities`, `hero-talente`; N7: gesehen |
| 32 | Spielstände mit großer Schrift: „Ans Feuer“ ragte auf flachen Telefonen in den unsicheren Rand | Abstände der Werte nicht auf die Höhe bezogen | `8670d08b`, `866ecdf8` | Zustand `wahlGross`; N7: gesehen |
| 33 | Anleitung „Als App“: Knöpfe der Gerätewahl nur 41 bis 43 px breit | keine Mindestbreite | `8670d08b` | Zustand `einstAlsAppKlein`; N7: gesehen |
| 34 | „Anderswo weitergespielt“: Am Telefon verschwand die Erklärung zu „Hier weiterspielen“ hinter den Knöpfen, ohne Zeichen zum Rollen | Fenster so schmal wie eine kurze Rückfrage | `39502ab4` | Zustände `stoerung*`, Messung ergänzt; N7: gesehen |
| 35 | Anmelden mit kleiner Schrift am Tablet: „Registrieren“ angeschnitten | Blatt 12 px zu schmal | `39502ab4` | Zustand `anmeldenKlein`, Messung ergänzt; N7: gesehen |

## Bekannte Punkte aus dem Auftrag

- **`e2e/update.mjs`:** Die Probe war falsch, nicht das Spiel. Sie löschte die Dateien der vorigen Fassung, die der Server aber abrufbar hält. Berichtigt, 7 von 7 bestehen.
- **`touchGuest`:** Die Szene betrat die Welt ohne Sitzung. Berichtigt, besteht.
- **Archiv „83 von 96 beschrieben“:** Das lag an der Szene, ihr fehlten 13 Merker. Im Spiel sind 96 von 96 erreichbar, ein Test prüft das.
- **Menüprüfung `menu.mjs`:** Sie suchte die Kontoblätter unter einem alten Namen und maß stattdessen den Titel dahinter. Berichtigt in `39502ab4`, danach alle Zustände in vier Größen und alle Kontoblätter in zehn Größen neu gemessen.

## Abläufe

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Jeder Knopf tut etwas, 852 × 393 und 1280 × 720 | `e2e/knoepfe.mjs` | 6 Meldungen: 4 lagen an der Probe (sah die Karte nicht wandern), 2 traten bei der Wiederholung nicht auf | `5e4d97d` | Karte und Einstellungen einzeln: 0 Auffälligkeiten; N7: selbst gefahren, besteht |
| Fenster nur mit Pfeiltasten, Gamepad, Finger | `e2e/menues.mjs` | in Ordnung | – | N7: selbst gefahren, besteht |
| Gepäck mit dem Finger | `e2e/inventar.mjs` | in Ordnung | – | N7: selbst gefahren, besteht |
| Mauszeiger, Blocken, Tasten in der Leiste | `e2e/maus.mjs` | in Ordnung | – | N7: selbst gefahren, besteht |
| Homebildschirm-Anleitung je Gerät | `e2e/installieren.mjs` | in Ordnung | – | N7: selbst gefahren, besteht |
| Neue Fassung | `e2e/update.mjs` | Probe war falsch | `9c60f9c` | 7 von 7; N7: selbst gefahren, besteht |

Szenen mit dem Finger (`touch*`, `g_touch`) gelten am PC nicht, `hudTip` gilt nur am PC. `sysBoot*`, `bootFailed` und `sysUnsaved*` melden im Protokoll des Werkzeugs einen Fehler, weil sie ihn absichtlich auslösen.

## Nicht prüfbar

- Echte Geräte: iPhone, Tablet, Gamepad. Geprüft wurde mit nachgestellten Größen, sicheren Rändern und Berührungen.
- Safari, Firefox und Edge: Hier läuft nur Chromium. Silbentrennung und Tastatur von iOS können abweichen.

## Für andere Bereiche

- Keine offenen Funde.

## Für den Lead

- „Der Arkanist“ steht auch bei einer weiblichen Figur. Nur der Satz in der Klassenbeschreibung ist neutral gefasst, die Klassennamen sind unverändert.
- Der Server hält nur die vorige Fassung abrufbar. Wer zwei Fassungen alt ist, wartet beim Nachladen bis zu 60 s und sieht dann die deutsche Fehlermeldung.
- Meldungen wie „Ziel erreicht“ stehen am Telefon einige Sekunden über Titel oder Reitern des Fensters. Das ist so gelassen, weil darunter kein freier Platz ist.
- Die Haken „nachgeprüft“ stammen aus dieser Session. Nach dem Auftrag setzt sie eine zweite.


## Nachprüfung (Session N7)

Vorgehen: das gebaute Spiel gegen den gebauten Spielserver, bedient mit Fingertipps (852 × 393, sichere Ränder, 2-fache Schärfe) und am PC (1280 × 720, Tasten und Maus), dazu zwei Spieler zugleich und die Prüfszenen mit eigenen Bildern. Wege und Kämpfe zwischen den Prüfstellen ging ein Spielroboter über die normale Eingabe. „Nachgeprüft“ heißt: Das Bild wurde angesehen und die Messung ohne Fund gelesen; die Größen stehen in Klammern.

### Wege im echten Spiel

| Weg | Gerät | Ergebnis |
|---|---|---|
| Erster Start ohne Konto, vier Klassen, langer Name, Film überspringen, „Die alte Straße“ ganz, Laterne, Reesa, Talla, Brannoc, Portal, „Mehl für den Hof“ mit Auswertung, zweiter Auftrag „Die Wegsteine“ bis 2 von 3 | Telefon | durchgespielt; Funde 1, 3, 4, 5, 6 |
| Fund anlegen, Punkte und Talente ansehen, Waffe verstärken | Telefon | verständlich |
| Titel, Klassenwahl, Name und Anfang der ersten Mission bis zum Rasthaus | PC | Fund 7; danach mit Tasten bedienbar |
| Konto anlegen mit falschen Angaben, Wiederherstellungscode | Telefon | verständlich, Fehler stehen am Feld |
| Einladen, Dazukommen, Aufbruch zu zweit, Nachkommen in die laufende Mission | Telefon und PC | Funde 8, 9 |
| Escape: Rückfrage → Fenster → Rast → Spiel | PC | jeder Druck schließt genau eine Ebene |
| Segenswahl, während jemand im Chat schreibt | PC | Der Chat schließt, getippte Ziffern wählen nichts, der Entwurf bleibt erhalten |
| Neue Fassung in Zuflucht und Mission | Telefon und PC | Funde 2, 10 |
| Schmiede betreten und auf Stufe 1 ausbauen (Vorräte vorgegeben) | Telefon | verständlich, Kosten und Wirkung stehen vor dem Tippen da |
| Klasse wechseln am Altar, mit zu wenig Gold, Rückfrage, Mission, neu laden, zurückwechseln (`e2e/altar.mjs`, Entwicklungsserver) | Telefon, PC, nur Tasten | alle drei Durchgänge bestehen |

### Neue Funde

| Nr. | Wo | Was und warum | Behoben |
|---|---|---|---|
| 1 | Karte, alle Gebiete | „Heiligtum“, „Händler“, „Portal“ und die meisten Orte hatten keinen Namen. Gemessen wurde das 18rem breite Schild statt der Schrift, darum galt fast jeder Name als überlappend. | `src/ui/panels/map.ts`; Szene `mapHub` scheitert, wenn ein Haus namenlos ist (`c6fa618b`) |
| 2 | Update-Hinweis | Drei Wörter für dasselbe („Fassung“, „Update“, „Hauptmenü“, das im Spiel nirgends so heißt), „lädt es sich“, Anrede „ihr“ an einen einzelnen Spieler. | Hinweis, Freundesfenster, Dienst; Tests nachgezogen (`cae1b0a3`) |
| 3 | „Die alte Straße“, „Hilf … auf“ | Pfeil und Marke zeigten weiter die Straße entlang statt zum Gefährten am Boden. | `src/sim/world/prolog/steps.ts`, Test in `tests/prolog.test.ts` (`3a363c54`) |
| 4 | Zuflucht, erste Ankunft | Kaum angekommen, warb eine Meldung für den Klassenwechsel um 2.500 Gold, während das Ziel zu Talla schickt. Sie kommt jetzt nach dem Rundgang. | `src/sim/world/pathAltar.ts`, Test (`c6fa618b`) |
| 5 | Portal am Telefon | Der noch geschlossene Hauptauftrag sah aus wie eine Wahl; der Satz, wann er sich öffnet, war ausgeblendet. | `portal.css`, `chapters.css` (`1ef6c4b8`, `dfcfe9ec`) |
| 6 | Bosskampf mit Siegeln | „Besetzen“ lag unter Bossleiste und Zustandszeichen. | `src/ui/hud/seals.ts` (`cae1b0a3`) |
| 7 | Klassenwahl am PC | Enter im Namensfeld ließ den Fokus ins Leere fallen; er geht jetzt auf „Erstellen“. | `src/ui/screens/create.ts`, Szene `create` (`1ef6c4b8`) |
| 8 | Fenster „Freunde“ | Einladung und „Kommst du mit?“ standen doppelt, die Karte lag auf der eigenen Zeile des Fensters. | `src/ui/social/notices.ts`, `friends.ts` (`1ef6c4b8`) |
| 9 | Wartetafel | 16 Zeichen lange Namen brachen mitten im Wort („Morgendaemmeru-ng“). | `src/ui/social/social.css` (`1ef6c4b8`) |
| 10 | Update-Hinweis bei offenem Fenster | Er lag bis zu 12 s auf den Reitern des Gepäcks. Er wartet jetzt, bis das Fenster zu ist. | `updateSign.ts`; Schritt in `e2e/update.mjs` (`a2f47c56`) |
| 11 | Gepäckzeichen | Brunfthorn, Widderhorn, Meerhorn, Eishorn: Beschlagreifen als volle Kugeln. Alle 763 Zeichen einzeln angesehen, nur diese vier waren falsch. | `src/ui/icons/trace.ts`, Test (`a2f47c56`) |
| 12 | Chat am PC | Er verdeckte Meldungen in der Mitte. In „Gruppe“ stand „Alle in der Nähe können es lesen“. | `chat.ts`, `social.css` (`a2f47c56`) |
| 13 | Karte | Der Maßstab „20 m“ war über Zeichnungen unleserlich. | `src/ui/hud/map.css` (`ee34a34c`) |
| 14 | Wegweiser | Tasten für Freunde, Chat, Schnellchat fehlten; „tippe“ am PC; schwerer Angriff bei „Dauerangriff“ widersprüchlich erklärt; unklarer Satz zu Zuständen. | `src/ui/panels/guide.ts` (`cae1b0a3`, `ee34a34c`) |
| 15 | Texte | Arkanist „Leere“ statt eines der angezeigten Elemente; „Diesen Raum gibt es nicht mehr“ bei alten Links; „wegstreichen“ statt „wegwischen“. | `classes.ts`, `App.ts`, `lessons.ts` (`ee34a34c`) |
| 16 | Auswertung am Telefon | Meldungen lagen auf den Zahlen des Laufs. Sie stehen dort jetzt unten. | `src/ui/styles/base.css` (`3536056f`) |
| 17 | „Freunde“ ohne Konto, kleines Telefon | Mit Adressleiste oder sehr großer Schrift war der einzige Knopf „Anmelden oder Konto anlegen“ abgeschnitten. | `social.css`, `tight.css` (`c9106fbd`, `b89b262b`) |
| 18 | „Als App“, Wegweiser, „Hier liegt schon ein Stand“ mit sehr großer Schrift | Schritt 2 ragte aus seinem Kasten, „5-/fach“ und „Morgen-/dämmerun/g“ brachen im Wort. | `install.css`, `talk.css`, `account.css` (`1b549fd4`) |
| 19 | Schmiede, sehr große Schrift, 667 × 320 | Fehlte Material, war „Herstellen“ aus dem Bild geschoben; man sah nicht, wozu die Kosten gehören. | `src/ui/styles/tight.css`, gesetzt in `UI.measure` (`6a001430`) |
| 20 | Dieselbe Größe: Hafen, Werte, Gepäck, Archiv, Tauschen, Rast, „Alles Stärkere anlegen“ | Namen und Zahlen lagen übereinander, Wörter brachen vor dem letzten Buchstaben („Leerenker-n“, „Beinschut-z“). Die Regeln greifen nur, wenn das Telefon schmaler als 40 Schriftgrößen ist; alle anderen Größen sind unverändert. | `tight.css` (`6a001430`) |
| 21 | Sprechblasen am Bildrand (Zusatz vom Lead aus N2s Bericht) | Lief der Sprecher am Rand oder außerhalb, lag seine Blase bis zu 0,2 s auf Lebensleiste, Karte, Menütasten, Joystick oder Fähigkeiten; am Telefon war sie danach oft sekundenlang weg. Sie hing starr an der Figur und wich erst aus, wenn sie schon auf einer Anzeige lag. Jetzt gleitet sie an den Anzeigen entlang und blendet nur um, wenn sie nicht vorbeikommt. | `src/ui/hud/space.ts` (`perch`), `barks.ts`; Test in `tests/ui.hud.test.ts`, Szenen `hudBarkEdge`, `hudBarkEdgeFour`, `hudBarkEdgeProlog` |
| 22 | Heldenfigur in Gepäck, Werten und Altar (Lead, aus `e2e/beute.mjs`) | Hammer, Großschwert, Dolche, Stab und Strahlenkranz fehlten zum Teil. In 28 von 48 geprüften Ausrüstungen endete die Figur schon am Rand des Standbilds; im Gepäck lag dazu der überstehende Teil unter den Plätzen. Das Bild wird jetzt mit genug Rand gezeichnet, auf die Figur zugeschnitten und ganz in den freien Platz gesetzt. Weit ausladende Waffen drehen den Helden etwas, damit er groß bleibt. Am PC ist die Spalte etwas breiter, die Plätze sind etwas kleiner. | `src/render/still.ts`, `panels/hero/still.ts`, `bag.css`, `altar.css`; Test `tests/ui.standbild.test.ts` |
| 23 | Rollbereiche in allen Fenstern (Lead, aus `e2e/inventar.mjs`) | Der Blätterpfeil lag auf der letzten Zeile, und die Zeile stand halb lesbar da. Unten bleibt jetzt ein schmaler Streifen für den Pfeil frei, und sobald der Bereich steht, endet der Ausschnitt oben und unten zwischen zwei Zeilen. Liegen in mehreren Spalten überall Zeilen, blendet die Kante weich aus. Gunnars Buch im Portal hatte gar keinen Pfeil, bei den Synergien lag er hinter den Kacheln. | `src/ui/core/edges.ts`, `base.css`, `archive.ts`, `chapters/doors.ts`; Test in `tests/ui.base.test.ts` |

Zu 21: Je acht Wege um und durch das Bild, Bild für Bild gemessen, allein, zu viert und in der ersten Mission, auf 852 × 393, mit Adressleiste, 667 × 375, Tablet und PC: nichts verdeckt, kein Sprung, höchstens 7 % der Zeit kein lesbarer Ruf (vorher 31 % am Telefon). Wenn drei zugleich reden und alle aus dem Bild laufen, weichen die Blasen einander noch einzelne Male seitlich aus.

Prüfszenen berichtigt: `sanctuary-licht` (tippte neben die Scheibe), `accOutside` (hielt das Tablet für ein Telefon), `mapHub`, `create`.

Zu 22: Alle Klassen und Waffenarten mit bis zu neun Ausrüstungen je Waffe gemessen, kein Bild stößt mehr an den Rand. Gepäck angesehen für alle vier Klassen auf 852 × 393, 667 × 320, 1440 × 900, 1280 × 720 und am Tablet.
Zu 23: Gepäck, Archiv, Schmiede, Händler, Portal, Ziele, Werte, Wegweiser und Einstellungen auf 852 × 393 und 667 × 320 angesehen, Stichproben auf 852 × 343 und am PC.

### Größen

- 852 × 393: alle Szenen und Fenster angesehen. PC: alle Fenster angesehen.
- Titel, Konto, Einstellungen, Wegweiser gegen den echten Server: alle 146 Zustände in 667 × 320, 852 × 331, 852 × 393, 932 × 430, 1440 × 900, darunter große und kleine Schrift und weniger Bewegung. 667 × 320 lesbar groß, die übrigen Größen als Übersicht, dazu die Messung ohne Befund.
- Sehr große Schrift auf 667 × 320: alle Fenster angesehen. Auf 667 × 375 eine Stichprobe von 40 Szenen.
- Tablet, 1920 × 1080 und Telefon mit Adressleiste: Stichprobe aus jedem Bereich, in der Tabelle als „Stichprobe“ vermerkt. Für die übrigen Szenen gelten dort die Messungen von P7.

### Für andere Bereiche (Bildnisse, N2)

- `npc_guest_belfry`: die Hand auf der Glocke sitzt sichtbar neben dem Ärmel.
- `npc_guest_chainforge`: der Hammer steht neben der Hand, nicht in ihr.
- `npc_guest_boathouse`: beide Arme weit abgespreizt, das Bild wirkt wie die Ausgangshaltung der Figur.
- `kiln_warden`: die Rauchwolke zählt zur Bildhöhe, der Wärter ist darum im Archiv sehr klein.

### Für den Lead

- Zu mehreren läuft die Welt weiter, wenn jemand Karte oder Gepäck offen hat. Greifen dann Gegner an, zeigt das Fenster nichts davon (allein steht die Welt still). Ein Hinweis wäre eine neue Funktion, darum nicht ergänzt.
- Ziele an einen einzelnen Spieler heißen in der ersten Mission „Folge der Straße“, ab der Zuflucht „Sprecht mit Reesa“. Das folgt den Vorgaben (dort Held, hier Gruppe) und blieb so.
