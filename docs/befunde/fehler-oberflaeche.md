# Fehlersuche P7: Oberfläche

Auftrag: `docs/befunde/fehlersuche-auftrag.md`. Jede Zeile der Prüfliste stammt aus dem Code: Jeder Zustand jedes Fensters hat eine Szene, die ihn mit echten Eingaben herstellt, aufnimmt und misst (Überstand, Überlappung, abgeschnittene Zeilen, Tippflächen unter 44 px, Schrift unter 12 px).

Größen: `quer`/`ip` = iPhone 15 Pro quer mit sicheren Rändern (852 × 393), `safari` = dasselbe mit Adressleiste, `se`/`flach` = kleine Telefone (667 × 375 / 320), `ipmax` = 932 × 430, `tab` = 820 × 1180, `lap`/`pc` = 1280 × 720, `gross`/`pc` (panels) = 1440 × 900, `fhd` = 1920 × 1080.

## Prüfliste: Fenster im Bilderbogen (`src/ui/dev/panels.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `archive` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-bestie` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-bestien` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-blatt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-boss` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-geschichte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-lehre` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-mitte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-mitte-fremd` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-rezept` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-schriften` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `archive-synergien` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag-alles` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag-angelegt` | panels: quer | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bag-platz` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag-sammeln` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag-stueck` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `bag-winter` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `board` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `board-auftraege` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `board-leer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `guide` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `guide-abwehr` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `guide-elemente` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `guide-steuerung` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `guide-vorraete` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `harbor` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `harbor-neu` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `harbor-voll` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-faehigkeiten` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-gelernt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-punkt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-punkte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-talent` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-talente` | panels: flach, quer, lap, pc, tab | Fund 31 | `79d8c55`, `ed50a9d` | gleiches Bild |
| `hero-weg` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `hero-ziele` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `map` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `map-legende` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `market` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `market-verkaufen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `market-waage` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `market-ware` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `pause` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `pause-tagebuch` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal` | panels: alle-flach, alle-quer, flach, quer, alle-lap, alle-pc, alle-tab, lap, pc, tab | Fund 13 | `960080c` | gleiches Bild |
| `portal-alt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-fern` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-frost` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-haupt` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-karte` | panels: flach, quer, lap, pc, tab | Fund 13 | `960080c` | gleiches Bild |
| `portal-kette` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-light` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-meer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-morgen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-morgen-karte` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `portal-offen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `sanctuary` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `sanctuary-eid` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `sanctuary-licht` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `sanctuary-tausch` | panels: flach, quer, lap, pc, tab | Fund 20 | `e7a22b3` | gleiches Bild |
| `settings` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy-ausbau` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy-fertig` | panels: flach, quer, lap, pc, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `smithy-herstellen` | panels: flach, quer, lap, pc, tab | Fund 1 | `960080c` | gleiches Bild |
| `smithy-neu` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy-schlag` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy-umschmieden` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `smithy-zerlegen` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `start-archive` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `start-market` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `start-sanctuary` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `start-smithy` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `start-training` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training-ausbau` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training-held` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training-renn` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training-uebung` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |
| `training-wanderer` | panels: flach, quer, lap, pc, tab | in Ordnung | – | – |

## Prüfliste: Szenen (`src/ui/dev/shots.mjs`)

### Titel

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `title` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `titleSaved` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `titleInvite` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `titleInviteNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `titleApp` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `titleBright` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Sonstiges

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `create` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `createBack` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `select` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `rush` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `keyBind` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `keyMouse` | shots: se, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `lootGround` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 15 | `79d8c55` | gleiches Bild |
| `restDialog` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | gleiches Bild |
| `keyRefused` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Start

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bootFailed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bootThrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bootSlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Spielanzeige

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hud` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudNotch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudEnter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | gleiches Bild |
| `hudEnterLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudEnterHint` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudWay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudWaySlant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudWayBack` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudMeet` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudMeetNorth` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudMeetTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudReady` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudSoul` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | gleiches Bild |
| `hudBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | gleiches Bild |
| `hudIntro` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 16 | `e27db39` | gleiches Bild |
| `hudSeals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 7 | `a4021b5` | gleiches Bild |
| `hudPad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudTip` | shots: fhd, gross, pc | in Ordnung | – | – |
| `hudHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudNpc` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudCoop` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudAim` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudRevive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudFallen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLevel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudHint` | shots: fhd, gross, pc, se, tab | in Ordnung | – | – |
| `hudHintFeed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudNames` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudTitleBark` | shots: ip, ipmax, safari, se, sesaf, tab | Fund 6 | `c85c6dc`, `28f09ba` | gleiches Bild |
| `hudLongGoal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudGiftToast` | shots: fhd, gross, pc, se, tab | in Ordnung | – | – |
| `hudEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudFail` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 25 | `4b0bcd8` | gleiches Bild |
| `hudBossDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 6 | `c85c6dc`, `28f09ba` | gleiches Bild |
| `hudParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudParty3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyFar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyDown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyMe` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudVeil` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudCharges` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudShut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudHintTarget` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudHintMark` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudHintBlock` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudBarkGoal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudWatch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudWatchTurn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudRows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudAway` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudThirdLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLieLong` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPairFit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLieOne` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyFit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudPartyArrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 5, 6 | `af42b04`, `0f7c163` | Bild und Test |
| `hudSealArrows` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 7 | `a4021b5` | gleiches Bild |
| `hudReviveHint` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudFallenRound` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudFallenKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudLetGo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `hudArrowTips` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 5, 6 | `af42b04`, `0f7c163` | Bild und Test |
| `hudHelpTogether` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Karte

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `map` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `mapAll` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `mapZoom` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `mapHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `mapParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Nebelmeer

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `seaPier` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `seaBoat` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `seaSoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `seaMap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `seaMapLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Stationen und Karten am Ende des Spiels

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `lMap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lMapMid` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lMapSix` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoFrostcrown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoLightsands` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoSkychain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoMistsea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoUndercity` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoMorningland` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoDaily` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoEarly` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lShut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lShutSea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBeasts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBeastEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lRecords` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lSkills` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lStory` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lAltar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBarter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 20 | `e7a22b3` | gleiches Bild |
| `lMarket` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lSell` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lForge` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lCraft` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lTrain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lHarbor` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lHarborMeal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lHarborPoor` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lHarborLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBoard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBoardFew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBoardPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lJobs` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lJobPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lGoals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lInFrostcrown` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lInLightsands` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lInSkychain` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `lInMistsea` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 21 | `80afb3d` | gleiches Bild |
| `lInUndercity` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 21 | `80afb3d` | gleiches Bild |
| `lInMorningland` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Tasten und Gesten am Telefon

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `touchIdle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchFull` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchRevive` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchCombat` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchWindow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchReframe` | shots: se | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `touchPage` | shots: fhd, gross, ip, pc, se, tab | in Ordnung | – | – |
| `touchCharges` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchHeal` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchFight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchAim` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchStrike` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `touchTexts` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchGround` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchCamera` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchMirror` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchSafe` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchOptions` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchHeavy` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchBright` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchKits` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchThumb` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `touchGuest` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `touchPanels` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Charakter

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `heroFlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroFigures` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroStats` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroAbilities` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 31 | `79d8c55`, `ed50a9d` | gleiches Bild |
| `heroAbilityPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroAbilityOpen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroWeapon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroTalents` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroTalentOpen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroTalentNotch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `heroGoals` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Gepäck

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `invToast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invGuardian` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 12 | `63e7b2c`, `cee6d3e` | gleiches Bild |
| `invShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invArcanist` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invSoulcaller` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `inv` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invFinds` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 11 | `63e7b2c` | gleiches Bild |
| `invFindsFull` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invFindsGrid` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 11 | `63e7b2c` | gleiches Bild |
| `invFeed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invWear` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invItem` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invTraits` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `invTraitsCmp` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `invHead` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invRing` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invVacant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invFilter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invMulti` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invAsk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invTip` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `invRun` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Talente je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `talGuardian1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talGuardian2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talGuardian3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talShade1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talShade2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talShade3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talArcanist1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talArcanist2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talArcanist3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talSoulcaller1` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talSoulcaller2` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talSoulcaller3` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `talkVeyra` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Fähigkeiten je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `abGuardian` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `abShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `abArcanist` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 12 | `63e7b2c`, `cee6d3e` | gleiches Bild |
| `abSoulcaller` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Häuser der Zuflucht

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bFlow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bFlowMore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bTwice` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bFresh` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bFreshBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bFreshLore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bAsk` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bVow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPartyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPartyMates` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPartySyn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPortal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPortalNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPortalBag` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bMarketWear` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPortalAll` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bTeach` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bRecords` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bStory` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bSyn` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bBeasts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bMates` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bHeroes` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bYard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bVisions` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bYardShade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bYardArc` | shots: fhd, gross, pc | in Ordnung | – | – |
| `bYardSoul` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bTeachG` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bTeachS` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bTeachC` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bBoss` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bForge` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bForgeBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | gleiches Bild |
| `bTeachBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bPortalBig` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bForgeIdle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bRework` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bReworkTrait` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `bCraft` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bMade` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bScrap` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bWorks` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bMarket` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bSell` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bAltar` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bBarter` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Auswertung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `resultToast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 4 | `4d232e2` | Szene |
| `resultTip` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultTipMyth` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultWon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 29 | `ba505cf`, `97f434e` | gleiches Bild |
| `resultLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultCut` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultLoot` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultStaged` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultKeep` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `resultFour` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Auswertung mit Server

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bookWriting` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookParty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookPartyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookReceipts` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookReceiptsNext` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bookReceiptsEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Gespräche und Angebote

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `dTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dTalkTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dVision` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dLore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dVerse` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dShrine` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dOath` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dEcho` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dBlood` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dObelisk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dDice` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 30 | `8b40b62` | gleiches Bild |
| `dMerchant` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dStall` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dBoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dBoonShort` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 29 | `ba505cf`, `97f434e` | gleiches Bild |
| `dBoonPick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dBoonMash` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dBoonHold` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `dLostExit` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Rast

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `pauseLeave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseLeaveEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseLeaveHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseAbandon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseFour` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `pauseFourLeave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Einstellungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `set_graphics` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_sound` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_keys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_aim` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_touch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_display` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_save` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_install` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_saveSafari` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `set_saveTight` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Wegweiser

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `g_journey` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_controls` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_defence` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_elements` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_status` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 3 | `48389ae` | gleiches Bild |
| `g_supplies` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 10 | `ba12a7a` | Test |
| `g_haven` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_return` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_statusEnd` | shots: fhd, ip, pc, se, tab | in Ordnung | – | – |
| `g_traits` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_defenceEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_suppliesEnd` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `g_touch` | shots: ip, ipmax, safari, se, sesaf, tab | in Ordnung | – | – |

### große Schrift

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bigTalk` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bigBoon` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | gleiches Bild |
| `bigSettings` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bigTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bigTitleNew` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `bigPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 19 | `448627c`, `ba505cf`, `4b0bcd8` | gleiches Bild |

### Gruppe

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `partyWorld` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `partyTwo` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Grundbedienung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `baseMulti` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `baseHold` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `baseTouch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `baseTurn` | shots: se | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `baseClose` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `baseMotion` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `baseAsk` | shots: fhd, ip, pc, se, tab | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `baseMouse` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `baseKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Konto

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `accTitleQuiet` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `accTitleClosed` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTitleGuest` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTitleActive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTitleExpired` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTitleStay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageStay` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTitleConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLogin` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginErrors` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginWrong` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginWait` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginBusy` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accNoRegister` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accRegister` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accRegisterTaken` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accRecover` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accRecoverDone` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accCode` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accCodeKept` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accKeyboard` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageTick` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accKeys` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accKeysIos` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPage` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageLow` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageBlocked` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accSaveActive` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageGuest` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageGame` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accMark` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Kontozeichen an anderer Ecke als die Zahlen | `b4fdb08` | gleiches Bild |
| `accRestore` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLogout` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accOthers` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPassword` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPasswordDone` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accNewCode` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accDelete` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accDeleted` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accAdopt` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accAdoptEmpty` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accTransfer` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLater` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accInvite` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `accLeaveOffline` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accEarlyTap` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `accNewerSave` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accAside` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accLoginRace` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accWaitStays` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accFresh` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accPageLocked` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accOutside` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accRegistration` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `accExpiredSheet` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `accSpoken` | shots: fhd, gross, pc | in Ordnung, Szene war veraltet | Szene berichtigt | Szene erneut gelaufen |
| `accFocusKept` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Miteinander

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `soc_einladen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_leer` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_gast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_viele` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_viele_unten` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_gruppe` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_mission` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_aufbruch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 23 | `b4fdb08` | gleiches Bild |
| `soc_tafel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_hinweis` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_hinweis_zug` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_rueckfrage` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_warten` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_besuch` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_person` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_melden` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_besuch_schild` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_blasen` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_chat` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 24 | `e27db39` | im Code |
| `soc_chat_freunde` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_chat_freund` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 24 | `e27db39` | im Code |
| `soc_chat_tafel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_rad` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 22 | `432c41f` | gleiches Bild |
| `soc_rad_senden` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_verlauf` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_titel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_rast` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | langer Name lief aus der Kachel | `e27db39` | gleiches Bild |
| `soc_portal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `soc_einstellung` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

### Störungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sysConflict` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysConflictTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysConflictPanel` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysTakeOver` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysLost` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysLostLate` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysRecovered` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysRecoveredWin` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysRecoveredReal` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysUnsaved` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 17 | `e27db39` | gleiches Bild |
| `sysUnsavedHub` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysUnsavedPause` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 17 | `e27db39` | gleiches Bild |
| `sysUnsavedTitle` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | Fund 18 | `e27db39` | gleiches Bild |
| `sysBootMissing` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |
| `sysBootError` | shots: fhd, gross, ip, ipmax, pc, safari, se, sesaf, tab | in Ordnung | – | – |

## Prüfliste: Titel, Einstellungen, Wegweiser, Konto gegen den echten Spielserver (`src/ui/dev/menu.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `erstbesuch` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `erstbesuchHeld` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `gast0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `gast1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `gastMehrere` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `konto0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `konto1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoMehrere` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `langeNamen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `pruefung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `abgleich` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `abgleichWartet` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `abgelaufen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `abgelaufenLang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `konflikt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `konfliktSpaeter` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `serverAus` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `serverAusNeu` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `keinNetz` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `neueFassung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `offenerLauf` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einladung0` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einladung1` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einladungKonto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `gross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `grossErst` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `grossEinladung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `klein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `ruhig` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `anmelden` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `registrieren` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `konto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wanderer` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `erstellen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstellungen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegweiser` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | gleiches Bild |
| `serverZurueck` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `gastAngemeldet` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `fokus` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `doppeltipp` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | Szene |
| `unterDemFinger` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `langesDruecken` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `drehenMenue` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `drehenErst` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `drehenEinstellungen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `drehenRueckfrage` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `drehenErstellen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b`, `866ecdf8` | Szene |
| `drehenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | Szene |
| `leisteFaehrt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `tastaturZu` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | Szene |
| `seitenspeicher` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | Szene |
| `gesten` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `stoerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | gleiches Bild |
| `stoerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | gleiches Bild |
| `stoerungUeberFrage` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 34 | `39502ab4` | gleiches Bild |
| `einstGrafik` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstGrafikGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstGrafikKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKlang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKlangGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKlangKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstTouch` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstTouchGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstTouchKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstZiel` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstZielGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstZielKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSteuerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSteuerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSteuerungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstDarstellung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstDarstellungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstDarstellungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSpielstand` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSpielstandGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstSpielstandKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKonto` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKontoGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstKontoKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstAlsApp` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstAlsAppGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `einstAlsAppKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 33 | `8670d08b` | gleiches Bild |
| `wegReise` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | gleiches Bild |
| `wegReiseGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegReiseKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSteuerung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSteuerungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSteuerungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegVerteidigung` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | gleiches Bild |
| `wegVerteidigungGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegVerteidigungKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSynergien` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSynergienGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegSynergienKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegZustaende` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | gleiches Bild |
| `wegZustaendeGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegZustaendeKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegVorraete` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegVorraeteGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegVorraeteKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegZuflucht` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 27 | `a43d928` | gleiches Bild |
| `wegZufluchtGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegZufluchtKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegRueckkehr` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegRueckkehrGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wegRueckkehrKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoseite` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoseiteGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoseiteKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoGeraete` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `kontoOffen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `passwort` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `passwortTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `neuerCode` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `loeschen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `loeschenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `codeblatt` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `codeblattGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `anmeldenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `anmeldenKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 35 | `39502ab4` | gleiches Bild |
| `anmeldenGrund` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung, Szene war veraltet | `8670d08b` | Szene |
| `anmeldenFehler` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `anmeldenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `registrierenFehler` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `registrierenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `registrierenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `vergessen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `vergessenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `vergessenTastatur` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `uebernehmen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `uebernehmenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `uebernehmenEine` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahl` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlViele` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 26 | `a43d928` | gleiches Bild |
| `wahlGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | Fund 32 | `8670d08b`, `866ecdf8` | gleiches Bild |
| `wahlKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlLang` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlLangGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlGeladen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlGeladenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `wahlEiner` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `abschied` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `schaffen` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `schaffenSchatten` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `schaffenGross` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |
| `schaffenKlein` | menu: 1180x820, 1440x900, 667x320, 667x375, 736x414, 844x340, 844x390, 852x331, 852x393, 932x430 | in Ordnung | – | – |

## Funde und Behebungen

| Nr. | Fund | Ursache | behoben in | nachgeprüft |
|---|---|---|---|---|
| 1 | Schmiede, Herstellen: Kosten liefen am Telefon in die rechte Spalte | Knopfzeile brach um, obwohl keine Begründung darunter steht | `960080c` | Bild `smithy-herstellen` |
| 2 | Meldungen verdeckten den Titel offener Fenster | Meldungen standen linksbündig im Kopf | `b2e24cc` | Bilder |
| 3 | „Einen Moment …“ blieb stehen, obwohl das Fenster längst da war | Meldung lief nach Zeit ab, nicht nach Ergebnis | `48389ae` | Bild `g_status` |
| 4 | App-Meldungen wie „Speichern fehlgeschlagen“ verschwanden beim Wechsel zur Auswertung | alle Meldungen wurden dabei gelöscht | `4d232e2` | Szene `resultToast` |
| 5 | Richtungspfeile lagen unter Meldungen und Ortsnamen | Platzsuche kannte nur Tasten und Leisten, keine Texte | `af42b04` | Test `ui.hud`, Bilder |
| 6 | Bossworte und Ortsrufe überdeckten Pfeile, Nachruf eines Bosses schrumpfte in eine Zeile | keine Höchstbreite, zu langsames Ausblenden | `c85c6dc`, `0f7c163` | Test `ui.hud`, Bilder |
| 7 | Siegelschrift am Bildrand angeschnitten | wurde bis zur Kante gezeichnet | `a4021b5` | Bild `hudSealArrows` |
| 8 | Update-Hinweis verdeckte am Telefon Menütasten | feste Lage statt des freien Meldungsplatzes | `a4021b5` | Bild |
| 9 | Technische englische Startfehler, falscher Weg zur Drehsperre auf Android | Meldung des Browsers wurde durchgereicht, Text galt nur für iPhone | `b2e24cc` | Test `ui.loading` |
| 10 | Wegweiser nannte nur einen von mehreren Fundorten eines Rohstoffs | nur das erste Gebiet wurde gelesen | `ba12a7a` | Test `ui.buildings` |
| 11 | Reiter „Ziele“ rutschte auf Expeditionen aus dem Bild | Zahl der Funde zu lang | `63e7b2c` | Bild `invFinds` |
| 12 | Kurze Wörter wurden getrennt („Arka-nist“) | Silbentrennung ohne Mindestlänge | `63e7b2c` | Bild `abArcanist` |
| 13 | Portal: Hinweis lag am Telefon im unsicheren Rand, Weg-Liste stieß an | sicherer Rand fehlte | `960080c`, `ba12a7a` | Bilder `portal-*` |
| 14 | Texte: Anrede mit männlicher Form, „der Hauptmann“ für Frauen, fehlende Punkte und Anführungszeichen, „fps“, Dezimalpunkt statt Komma, fehlende Tausenderpunkte, „Zieh“ | einzelne Textstellen | `960080c`, `ba12a7a`, `b2e24cc` | Tests, Bilder |
| 15 | Tablet: Hinweistexte lagen unter Joystick und Tasten | Lage galt nur für breite Bilder | `79d8c55` | Bild `lootGround` |
| 16 | Tablet: großer Ortsname lief über Karte und Menütasten | Höhe in Prozent statt unter der Karte | `e27db39` | Bilder `hudTitle`, `hudBoss` |
| 17 | „Nicht gesichert“ lag über den Reitern der Rast, Pfeile lagen darunter | feste Lage, Platzsuche kannte das Schild nicht | `e27db39` | Bild `sysUnsavedPause` |
| 18 | Meldungen im Titel lagen am Telefon auf „Fortsetzen“ | Abstand für hohe Bilder | `e27db39` | Bild `sysUnsavedTitle` |
| 19 | Große Schrift: Knopf der Schmiede abgeschnitten, „Zum Titel“ unter „Weiter“, Segenskarten zu breit, Schrein-Text am Knopf | feste Breiten | `448627c`, `ba505cf`, `4b0bcd8` | Bilder `bForgeBig`, `bigPause`, `bigBoon`, `restDialog` |
| 20 | Heiligtum: Knöpfe der Tauschzeile brachen aus der Spalte | vier Knöpfe ohne Platzgrenze | `e7a22b3` | Bild `lBarter` |
| 21 | Karte: Ortsnamen übereinander, wenn man das Fenster bei offener Karte größer zog | Breiten nur beim Öffnen gemessen | `80afb3d` | Bild `lInUndercity` nach Größenwechsel |
| 22 | Schnellchat-Rad: „Mausrad: weitere“ von der Personentaste verdeckt | Taste blieb unter dem Rad stehen | `432c41f` | Bild `soc_rad` |
| 23 | Tablet: Einladungskarte zu schmal für das Ziel | Breite aus dem PC-Bild | `b4fdb08` | Bild `soc_aufbruch` |
| 24 | Namen im Chat am Finger nur 22 px hoch | Tippfläche so groß wie die Schrift | `e27db39` | nur im Code, die Messung sieht die Zugabe nicht |
| 25 | Tablet: „Nicht geschafft“ ragte aus dem Kreis | Schriftgröße ohne Bezug zum Kreis | `4b0bcd8` | Bild `hudFail` |
| 26 | Spielstände: lange Namen schoben Zeilen übereinander | Zeilen durften schrumpfen | `a43d928` | Zustand `wahlViele` |
| 27 | Wegweiser am Tablet quer: Reiter 37 px hoch | Mindesthöhe nur in rem | `a43d928` | Zustände `weg*` |
| 28 | Nach dem Hinweis „Das Fenster ist zu schmal“ war der Tastaturfokus weg | Fokus wurde nicht gemerkt | `a43d928` | von Hand gemessen |
| 29 | Zahl und Rohstoff getrennt („4 / Eclipse-Splitter“), Trennpunkt am Zeilenanfang | normales Leerzeichen | `ba505cf`, `97f434e` | Bilder `resultWon`, `dBoonShort` |
| 30 | Totenwürfel: „55 %: wähle …“, „du bekommst“ klein nach dem Doppelpunkt | Textstelle | `8b40b62` | Bild `dDice` |
| 31 | Ultimative Fähigkeit: Text stieß an die Platznummer, Talente: Überschriften klebten am Knopf | Abstand fehlte | `79d8c55`, `ed50a9d` | Bilder `heroAbilities`, `hero-talente` |
| 32 | Spielstände mit großer Schrift: „Ans Feuer“ ragte auf flachen Telefonen in den unsicheren Rand | Abstände der Werte nicht auf die Höhe bezogen | `8670d08b`, `866ecdf8` | Zustand `wahlGross` |
| 33 | Anleitung „Als App“: Knöpfe der Gerätewahl nur 41 bis 43 px breit | keine Mindestbreite | `8670d08b` | Zustand `einstAlsAppKlein` |
| 34 | „Anderswo weitergespielt“: Am Telefon verschwand die Erklärung zu „Hier weiterspielen“ hinter den Knöpfen, ohne Zeichen zum Rollen | Fenster so schmal wie eine kurze Rückfrage | `39502ab4` | Zustände `stoerung*`, Messung ergänzt |
| 35 | Anmelden mit kleiner Schrift am Tablet: „Registrieren“ angeschnitten | Blatt 12 px zu schmal | `39502ab4` | Zustand `anmeldenKlein`, Messung ergänzt |

## Bekannte Punkte aus dem Auftrag

- **`e2e/update.mjs`:** Die Probe war falsch, nicht das Spiel. Sie löschte die Dateien der vorigen Fassung, die der Server aber abrufbar hält. Berichtigt, 7 von 7 bestehen.
- **`touchGuest`:** Die Szene betrat die Welt ohne Sitzung. Berichtigt, besteht.
- **Archiv „83 von 96 beschrieben“:** Das lag an der Szene, ihr fehlten 13 Merker. Im Spiel sind 96 von 96 erreichbar, ein Test prüft das.
- **Menüprüfung `menu.mjs`:** Sie suchte die Kontoblätter unter einem alten Namen und maß stattdessen den Titel dahinter. Berichtigt in `39502ab4`, danach alle Zustände in vier Größen und alle Kontoblätter in zehn Größen neu gemessen.

## Abläufe

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Jeder Knopf tut etwas, 852 × 393 und 1280 × 720 | `e2e/knoepfe.mjs` | 6 Meldungen: 4 lagen an der Probe (sah die Karte nicht wandern), 2 traten bei der Wiederholung nicht auf | `5e4d97d` | Karte und Einstellungen einzeln: 0 Auffälligkeiten |
| Fenster nur mit Pfeiltasten, Gamepad, Finger | `e2e/menues.mjs` | in Ordnung | – | – |
| Gepäck mit dem Finger | `e2e/inventar.mjs` | in Ordnung | – | – |
| Mauszeiger, Blocken, Tasten in der Leiste | `e2e/maus.mjs` | in Ordnung | – | – |
| Homebildschirm-Anleitung je Gerät | `e2e/installieren.mjs` | in Ordnung | – | – |
| Neue Fassung | `e2e/update.mjs` | Probe war falsch | `9c60f9c` | 7 von 7 |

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
