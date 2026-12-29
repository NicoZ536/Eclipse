# Fehlersuche P7: Oberfläche

Auftrag: `docs/befunde/fehlersuche-auftrag.md`. Jede Zeile der Prüfliste stammt aus dem Code: Jeder Zustand jedes Fensters hat eine Szene, die ihn mit echten Eingaben herstellt, aufnimmt und misst (Überstand, Überlappung, abgeschnittene Zeilen, Tippflächen unter 44 px, Schrift unter 12 px).

Größen: `quer`/`ip` = iPhone 15 Pro quer mit sicheren Rändern (852 × 393), `safari` = dasselbe mit Adressleiste, `se`/`flach` = kleine Telefone (667 × 375 / 320), `ipmax` = 932 × 430, `tab` = 820 × 1180, `lap`/`pc` = 1280 × 720, `gross`/`pc` (panels) = 1440 × 900, `fhd` = 1920 × 1080.

## Prüfliste: Fenster im Bilderbogen (`src/ui/dev/panels.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `archive` | panels: pc, quer | in Ordnung | – | – |
| `archive-bestie` | panels: pc, quer | in Ordnung | – | – |
| `archive-bestien` | panels: pc, quer | in Ordnung | – | – |
| `archive-blatt` | panels: pc, quer | in Ordnung | – | – |
| `archive-boss` | panels: pc, quer | in Ordnung | – | – |
| `archive-geschichte` | panels: pc, quer | in Ordnung | – | – |
| `archive-lehre` | panels: – | offen |  |  |
| `archive-mitte` | panels: pc, quer | in Ordnung | – | – |
| `archive-mitte-fremd` | panels: pc, quer | in Ordnung | – | – |
| `archive-rezept` | panels: pc, quer | in Ordnung | – | – |
| `archive-schriften` | panels: pc, quer | in Ordnung | – | – |
| `archive-synergien` | panels: pc, quer | in Ordnung | – | – |
| `bag` | panels: pc, quer | in Ordnung | – | – |
| `bag-alles` | panels: pc, quer | in Ordnung | – | – |
| `bag-angelegt` | panels: – | offen |  |  |
| `bag-platz` | panels: pc, quer | in Ordnung | – | – |
| `bag-sammeln` | panels: pc, quer | in Ordnung | – | – |
| `bag-stueck` | panels: pc, quer | in Ordnung | – | – |
| `bag-winter` | panels: pc, quer | in Ordnung | – | – |
| `board` | panels: pc, quer | in Ordnung | – | – |
| `board-auftraege` | panels: pc, quer | in Ordnung | – | – |
| `board-leer` | panels: pc, quer | in Ordnung | – | – |
| `guide` | panels: pc, quer | in Ordnung | – | – |
| `guide-abwehr` | panels: pc, quer | in Ordnung | – | – |
| `guide-elemente` | panels: pc, quer | in Ordnung | – | – |
| `guide-steuerung` | panels: pc, quer | in Ordnung | – | – |
| `guide-vorraete` | panels: pc, quer | in Ordnung | – | – |
| `harbor` | panels: pc, quer | in Ordnung | – | – |
| `harbor-neu` | panels: pc, quer | in Ordnung | – | – |
| `harbor-voll` | panels: pc, quer | in Ordnung | – | – |
| `hero` | panels: pc, quer | in Ordnung | – | – |
| `hero-faehigkeiten` | panels: pc, quer | in Ordnung | – | – |
| `hero-gelernt` | panels: pc, quer | in Ordnung | – | – |
| `hero-punkt` | panels: pc, quer | in Ordnung | – | – |
| `hero-punkte` | panels: pc, quer | in Ordnung | – | – |
| `hero-talent` | panels: pc, quer | in Ordnung | – | – |
| `hero-talente` | panels: pc, quer | in Ordnung | – | – |
| `hero-weg` | panels: pc, quer | in Ordnung | – | – |
| `hero-ziele` | panels: pc, quer | in Ordnung | – | – |
| `map` | panels: pc, quer | in Ordnung | – | – |
| `map-legende` | panels: pc, quer | in Ordnung | – | – |
| `market` | panels: pc, quer | in Ordnung | – | – |
| `market-verkaufen` | panels: pc, quer | in Ordnung | – | – |
| `market-waage` | panels: pc, quer | in Ordnung | – | – |
| `market-ware` | panels: pc, quer | in Ordnung | – | – |
| `pause` | panels: pc, quer | in Ordnung | – | – |
| `pause-tagebuch` | panels: pc, quer | in Ordnung | – | – |
| `portal` | panels: pc, quer | in Ordnung | – | – |
| `portal-alt` | panels: pc, quer | in Ordnung | – | – |
| `portal-fern` | panels: pc, quer | in Ordnung | – | – |
| `portal-frost` | panels: – | offen |  |  |
| `portal-haupt` | panels: pc, quer | in Ordnung | – | – |
| `portal-karte` | panels: pc, quer | in Ordnung | – | – |
| `portal-kette` | panels: – | offen |  |  |
| `portal-light` | panels: – | offen |  |  |
| `portal-meer` | panels: – | offen |  |  |
| `portal-morgen` | panels: – | offen |  |  |
| `portal-morgen-karte` | panels: – | offen |  |  |
| `portal-offen` | panels: pc, quer | in Ordnung | – | – |
| `sanctuary` | panels: pc, quer | in Ordnung | – | – |
| `sanctuary-eid` | panels: pc, quer | in Ordnung | – | – |
| `sanctuary-licht` | panels: pc, quer | in Ordnung | – | – |
| `sanctuary-tausch` | panels: pc, quer | in Ordnung | – | – |
| `settings` | panels: pc, quer | in Ordnung | – | – |
| `smithy` | panels: pc, quer | in Ordnung | – | – |
| `smithy-ausbau` | panels: pc, quer | in Ordnung | – | – |
| `smithy-fertig` | panels: – | offen |  |  |
| `smithy-herstellen` | panels: pc, quer | in Ordnung | – | – |
| `smithy-neu` | panels: pc, quer | in Ordnung | – | – |
| `smithy-schlag` | panels: pc, quer | in Ordnung | – | – |
| `smithy-umschmieden` | panels: pc, quer | in Ordnung | – | – |
| `smithy-werte` | panels: – | offen |  |  |
| `smithy-zerlegen` | panels: pc, quer | in Ordnung | – | – |
| `start-archive` | panels: pc, quer | in Ordnung | – | – |
| `start-market` | panels: pc, quer | in Ordnung | – | – |
| `start-sanctuary` | panels: pc, quer | in Ordnung | – | – |
| `start-smithy` | panels: pc, quer | in Ordnung | – | – |
| `start-training` | panels: pc, quer | in Ordnung | – | – |
| `training` | panels: pc, quer | in Ordnung | – | – |
| `training-ausbau` | panels: pc, quer | in Ordnung | – | – |
| `training-held` | panels: pc, quer | in Ordnung | – | – |
| `training-renn` | panels: pc, quer | in Ordnung | – | – |
| `training-uebung` | panels: pc, quer | in Ordnung | – | – |
| `training-wanderer` | panels: pc, quer | in Ordnung | – | – |

## Prüfliste: Szenen (`src/ui/dev/shots.mjs`)

### Titel

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `title` | shots: ip | in Ordnung | – | – |
| `titleSaved` | shots: ip | in Ordnung | – | – |
| `titleInvite` | shots: – | offen |  |  |
| `titleInviteNew` | shots: – | offen |  |  |
| `titleApp` | shots: – | offen |  |  |
| `titleBright` | shots: – | offen |  |  |

### Sonstiges

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `create` | shots: ip | in Ordnung | – | – |
| `createBack` | shots: ip | in Ordnung | – | – |
| `select` | shots: ip | in Ordnung | – | – |
| `rush` | shots: – | offen |  |  |
| `keyBind` | shots: – | offen |  |  |
| `pad` | shots: – | offen |  |  |
| `keyMouse` | shots: – | offen |  |  |
| `lootGround` | shots: – | offen |  |  |
| `restDialog` | shots: – | offen |  |  |
| `keyRefused` | shots: – | offen |  |  |

### Start

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bootFailed` | shots: ip | in Ordnung | – | – |
| `bootThrows` | shots: ip | in Ordnung | – | – |
| `bootSlow` | shots: ip | in Ordnung | – | – |

### Spielanzeige

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hud` | shots: ip | in Ordnung | – | – |
| `hudNotch` | shots: ip | in Ordnung | – | – |
| `hudEnter` | shots: ip | in Ordnung | – | – |
| `hudEnterLater` | shots: ip | in Ordnung | – | – |
| `hudEnterHint` | shots: ip | in Ordnung | – | – |
| `hudWay` | shots: ip | in Ordnung | – | – |
| `hudWaySlant` | shots: ip | in Ordnung | – | – |
| `hudWayBack` | shots: ip | in Ordnung | – | – |
| `hudMeet` | shots: ip | in Ordnung | – | – |
| `hudMeetNorth` | shots: ip | in Ordnung | – | – |
| `hudMeetTalk` | shots: ip | in Ordnung | – | – |
| `hudReady` | shots: ip | in Ordnung | – | – |
| `hudShade` | shots: ip | in Ordnung | – | – |
| `hudSoul` | shots: ip | in Ordnung | – | – |
| `hudTitle` | shots: ip | in Ordnung | – | – |
| `hudBoss` | shots: ip | in Ordnung | – | – |
| `hudIntro` | shots: ip | in Ordnung | – | – |
| `hudSeals` | shots: ip | in Ordnung | – | – |
| `hudPad` | shots: ip | in Ordnung | – | – |
| `hudMirror` | shots: ip | in Ordnung | – | – |
| `hudTip` | shots: – | offen |  |  |
| `hudHub` | shots: ip | in Ordnung | – | – |
| `hudNpc` | shots: – | offen |  |  |
| `hudCoop` | shots: ip | in Ordnung | – | – |
| `hudLost` | shots: – | offen |  |  |
| `hudDown` | shots: ip | in Ordnung | – | – |
| `hudAim` | shots: – | offen |  |  |
| `hudRevive` | shots: ip | in Ordnung | – | – |
| `hudFallen` | shots: ip | in Ordnung | – | – |
| `hudLevel` | shots: ip | in Ordnung | – | – |
| `hudHint` | shots: – | offen |  |  |
| `hudHintFeed` | shots: ip | in Ordnung | – | – |
| `hudNames` | shots: ip | in Ordnung | – | – |
| `hudTitleBark` | shots: – | offen |  |  |
| `hudLongGoal` | shots: ip | in Ordnung | – | – |
| `hudGiftToast` | shots: – | offen |  |  |
| `hudEnd` | shots: – | offen |  |  |
| `hudFail` | shots: ip | in Ordnung | – | – |
| `hudBossDown` | shots: – | offen |  |  |
| `hudParty` | shots: ip | in Ordnung | – | – |
| `hudParty3` | shots: – | offen |  |  |
| `hudPartyFar` | shots: ip | in Ordnung | – | – |
| `hudPartyDown` | shots: – | offen |  |  |
| `hudPartyLost` | shots: ip | in Ordnung | – | – |
| `hudPartyMirror` | shots: – | offen |  |  |
| `hudPartyMe` | shots: ip | in Ordnung | – | – |
| `hudPartyBoss` | shots: – | offen |  |  |
| `hudLight` | shots: ip | in Ordnung | – | – |
| `hudVeil` | shots: – | offen |  |  |
| `hudCharges` | shots: ip | in Ordnung | – | – |
| `hudShut` | shots: – | offen |  |  |
| `hudHintTarget` | shots: ip | in Ordnung | – | – |
| `hudHintMark` | shots: – | offen |  |  |
| `hudHintBlock` | shots: ip | in Ordnung | – | – |
| `hudBarkGoal` | shots: – | offen |  |  |
| `hudWatch` | shots: – | offen |  |  |
| `hudWatchTurn` | shots: – | offen |  |  |
| `hudRows` | shots: – | offen |  |  |
| `hudAway` | shots: – | offen |  |  |
| `hudThirdLost` | shots: – | offen |  |  |
| `hudLieLong` | shots: – | offen |  |  |
| `hudPairFit` | shots: – | offen |  |  |
| `hudLieOne` | shots: – | offen |  |  |
| `hudPartyFit` | shots: – | offen |  |  |
| `hudPartyArrows` | shots: – | offen |  |  |
| `hudSealArrows` | shots: – | offen |  |  |
| `hudReviveHint` | shots: – | offen |  |  |
| `hudFallenRound` | shots: – | offen |  |  |
| `hudFallenKeys` | shots: – | offen |  |  |
| `hudLetGo` | shots: – | offen |  |  |
| `hudArrowTips` | shots: – | offen |  |  |
| `hudHelpTogether` | shots: – | offen |  |  |

### Karte

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `map` | shots: ip | in Ordnung | – | – |
| `mapAll` | shots: ip | in Ordnung | – | – |
| `mapZoom` | shots: – | offen |  |  |
| `mapHub` | shots: ip | in Ordnung | – | – |
| `mapParty` | shots: ip | in Ordnung | – | – |

### Nebelmeer

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `seaPier` | shots: – | offen |  |  |
| `seaBoat` | shots: – | offen |  |  |
| `seaSoon` | shots: – | offen |  |  |
| `seaMap` | shots: – | offen |  |  |
| `seaMapLate` | shots: – | offen |  |  |

### Stationen und Karten am Ende des Spiels

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `lMap` | shots: – | offen |  |  |
| `lMapMid` | shots: – | offen |  |  |
| `lMapSix` | shots: – | offen |  |  |
| `lGoFrostcrown` | shots: – | offen |  |  |
| `lGoLightsands` | shots: – | offen |  |  |
| `lGoSkychain` | shots: – | offen |  |  |
| `lGoMistsea` | shots: – | offen |  |  |
| `lGoUndercity` | shots: – | offen |  |  |
| `lGoMorningland` | shots: – | offen |  |  |
| `lGoDaily` | shots: – | offen |  |  |
| `lGoEarly` | shots: – | offen |  |  |
| `lShut` | shots: – | offen |  |  |
| `lShutSea` | shots: – | offen |  |  |
| `lBeasts` | shots: – | offen |  |  |
| `lBeastEnd` | shots: – | offen |  |  |
| `lRecords` | shots: – | offen |  |  |
| `lSkills` | shots: – | offen |  |  |
| `lStory` | shots: – | offen |  |  |
| `lAltar` | shots: – | offen |  |  |
| `lBarter` | shots: – | offen |  |  |
| `lMarket` | shots: – | offen |  |  |
| `lSell` | shots: – | offen |  |  |
| `lForge` | shots: – | offen |  |  |
| `lCraft` | shots: – | offen |  |  |
| `lTrain` | shots: – | offen |  |  |
| `lHarbor` | shots: – | offen |  |  |
| `lHarborMeal` | shots: – | offen |  |  |
| `lHarborPoor` | shots: – | offen |  |  |
| `lHarborLater` | shots: – | offen |  |  |
| `lBoard` | shots: – | offen |  |  |
| `lBoardFew` | shots: – | offen |  |  |
| `lBoardPick` | shots: – | offen |  |  |
| `lJobs` | shots: – | offen |  |  |
| `lJobPick` | shots: – | offen |  |  |
| `lGoals` | shots: – | offen |  |  |
| `lBag` | shots: – | offen |  |  |
| `lInFrostcrown` | shots: – | offen |  |  |
| `lInLightsands` | shots: – | offen |  |  |
| `lInSkychain` | shots: – | offen |  |  |
| `lInMistsea` | shots: – | offen |  |  |
| `lInUndercity` | shots: – | offen |  |  |
| `lInMorningland` | shots: – | offen |  |  |

### Tasten und Gesten am Telefon

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `touchIdle` | shots: – | offen |  |  |
| `touchFull` | shots: – | offen |  |  |
| `touchRevive` | shots: – | offen |  |  |
| `touchCombat` | shots: – | offen |  |  |
| `touchWindow` | shots: – | offen |  |  |
| `touchReframe` | shots: – | offen |  |  |
| `touchPage` | shots: – | offen |  |  |
| `touchCharges` | shots: – | offen |  |  |
| `touchParty` | shots: – | offen |  |  |
| `touchHeal` | shots: – | offen |  |  |
| `touchFight` | shots: – | offen |  |  |
| `touchAim` | shots: – | offen |  |  |
| `touchStrike` | shots: – | offen |  |  |
| `touchTexts` | shots: – | offen |  |  |
| `touchGround` | shots: – | offen |  |  |
| `touchCamera` | shots: – | offen |  |  |
| `touchMirror` | shots: – | offen |  |  |
| `touchSafe` | shots: – | offen |  |  |
| `touchOptions` | shots: – | offen |  |  |
| `touchHeavy` | shots: – | offen |  |  |
| `touchBright` | shots: – | offen |  |  |
| `touchKits` | shots: – | offen |  |  |
| `touchThumb` | shots: – | offen |  |  |
| `touchGuest` | shots: – | offen |  |  |
| `touchPanels` | shots: – | offen |  |  |

### Charakter

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `heroFlow` | shots: – | offen |  |  |
| `heroFigures` | shots: – | offen |  |  |
| `heroStats` | shots: – | offen |  |  |
| `heroAbilities` | shots: – | offen |  |  |
| `heroAbilityPick` | shots: – | offen |  |  |
| `heroAbilityOpen` | shots: – | offen |  |  |
| `heroWeapon` | shots: – | offen |  |  |
| `heroTalents` | shots: – | offen |  |  |
| `heroTalentOpen` | shots: – | offen |  |  |
| `heroTalentNotch` | shots: – | offen |  |  |
| `heroGoals` | shots: – | offen |  |  |

### Gepäck

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `invToast` | shots: – | offen |  |  |
| `invGuardian` | shots: – | offen |  |  |
| `invShade` | shots: – | offen |  |  |
| `invArcanist` | shots: – | offen |  |  |
| `invSoulcaller` | shots: – | offen |  |  |
| `inv` | shots: – | offen |  |  |
| `invFinds` | shots: – | offen |  |  |
| `invFindsFull` | shots: – | offen |  |  |
| `invFindsGrid` | shots: – | offen |  |  |
| `invFeed` | shots: – | offen |  |  |
| `invWear` | shots: – | offen |  |  |
| `invItem` | shots: – | offen |  |  |
| `invTraits` | shots: – | offen |  |  |
| `invTraitsCmp` | shots: – | offen |  |  |
| `invHead` | shots: – | offen |  |  |
| `invRing` | shots: – | offen |  |  |
| `invVacant` | shots: – | offen |  |  |
| `invFilter` | shots: – | offen |  |  |
| `invMulti` | shots: – | offen |  |  |
| `invAsk` | shots: – | offen |  |  |
| `invTip` | shots: – | offen |  |  |
| `invEmpty` | shots: – | offen |  |  |
| `invRun` | shots: – | offen |  |  |

### Talente je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `talGuardian1` | shots: – | offen |  |  |
| `talGuardian2` | shots: – | offen |  |  |
| `talGuardian3` | shots: – | offen |  |  |
| `talShade1` | shots: – | offen |  |  |
| `talShade2` | shots: – | offen |  |  |
| `talShade3` | shots: – | offen |  |  |
| `talArcanist1` | shots: – | offen |  |  |
| `talArcanist2` | shots: – | offen |  |  |
| `talArcanist3` | shots: – | offen |  |  |
| `talSoulcaller1` | shots: – | offen |  |  |
| `talSoulcaller2` | shots: – | offen |  |  |
| `talSoulcaller3` | shots: – | offen |  |  |
| `talkVeyra` | shots: – | offen |  |  |

### Fähigkeiten je Klasse

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `abGuardian` | shots: – | offen |  |  |
| `abShade` | shots: – | offen |  |  |
| `abArcanist` | shots: – | offen |  |  |
| `abSoulcaller` | shots: – | offen |  |  |

### Häuser der Zuflucht

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bFlow` | shots: – | offen |  |  |
| `bFlowMore` | shots: – | offen |  |  |
| `bTwice` | shots: – | offen |  |  |
| `bFresh` | shots: – | offen |  |  |
| `bFreshBag` | shots: – | offen |  |  |
| `bFreshLore` | shots: – | offen |  |  |
| `bAsk` | shots: – | offen |  |  |
| `bVow` | shots: – | offen |  |  |
| `bParty` | shots: – | offen |  |  |
| `bPartyTwo` | shots: – | offen |  |  |
| `bPartyMates` | shots: – | offen |  |  |
| `bPartySyn` | shots: – | offen |  |  |
| `bPortal` | shots: – | offen |  |  |
| `bPortalNew` | shots: – | offen |  |  |
| `bPortalBag` | shots: – | offen |  |  |
| `bMarketWear` | shots: – | offen |  |  |
| `bPortalAll` | shots: – | offen |  |  |
| `bTeach` | shots: – | offen |  |  |
| `bRecords` | shots: – | offen |  |  |
| `bStory` | shots: – | offen |  |  |
| `bSyn` | shots: – | offen |  |  |
| `bBeasts` | shots: – | offen |  |  |
| `bMates` | shots: – | offen |  |  |
| `bHeroes` | shots: – | offen |  |  |
| `bYard` | shots: – | offen |  |  |
| `bVisions` | shots: – | offen |  |  |
| `bYardShade` | shots: – | offen |  |  |
| `bYardArc` | shots: – | offen |  |  |
| `bYardSoul` | shots: – | offen |  |  |
| `bTeachG` | shots: – | offen |  |  |
| `bTeachS` | shots: – | offen |  |  |
| `bTeachC` | shots: – | offen |  |  |
| `bBoss` | shots: – | offen |  |  |
| `bForge` | shots: – | offen |  |  |
| `bForgeBig` | shots: – | offen |  |  |
| `bTeachBig` | shots: – | offen |  |  |
| `bPortalBig` | shots: – | offen |  |  |
| `bForgeIdle` | shots: – | offen |  |  |
| `bRework` | shots: – | offen |  |  |
| `bReworkTrait` | shots: – | offen |  |  |
| `bCraft` | shots: – | offen |  |  |
| `bMade` | shots: – | offen |  |  |
| `bScrap` | shots: – | offen |  |  |
| `bWorks` | shots: – | offen |  |  |
| `bMarket` | shots: – | offen |  |  |
| `bSell` | shots: – | offen |  |  |
| `bAltar` | shots: – | offen |  |  |
| `bBarter` | shots: – | offen |  |  |

### Auswertung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `resultToast` | shots: – | offen |  |  |
| `resultTip` | shots: – | offen |  |  |
| `resultTipMyth` | shots: – | offen |  |  |
| `resultWon` | shots: – | offen |  |  |
| `resultLost` | shots: – | offen |  |  |
| `resultCut` | shots: – | offen |  |  |
| `resultLoot` | shots: – | offen |  |  |
| `resultStaged` | shots: – | offen |  |  |
| `resultKeep` | shots: – | offen |  |  |
| `resultFour` | shots: – | offen |  |  |

### Auswertung mit Server

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bookWriting` | shots: – | offen |  |  |
| `bookLate` | shots: – | offen |  |  |
| `bookParty` | shots: – | offen |  |  |
| `bookPartyTwo` | shots: – | offen |  |  |
| `bookReceipts` | shots: – | offen |  |  |
| `bookReceiptsNext` | shots: – | offen |  |  |
| `bookReceiptsEnd` | shots: – | offen |  |  |

### Gespräche und Angebote

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `dTalk` | shots: – | offen |  |  |
| `dTalkTwo` | shots: – | offen |  |  |
| `dVision` | shots: – | offen |  |  |
| `dLore` | shots: – | offen |  |  |
| `dVerse` | shots: – | offen |  |  |
| `dShrine` | shots: – | offen |  |  |
| `dOath` | shots: – | offen |  |  |
| `dEcho` | shots: – | offen |  |  |
| `dBlood` | shots: – | offen |  |  |
| `dObelisk` | shots: – | offen |  |  |
| `dDice` | shots: – | offen |  |  |
| `dMerchant` | shots: – | offen |  |  |
| `dStall` | shots: – | offen |  |  |
| `dBoon` | shots: – | offen |  |  |
| `dBoonShort` | shots: – | offen |  |  |
| `dBoonPick` | shots: – | offen |  |  |
| `dBoonMash` | shots: – | offen |  |  |
| `dBoonHold` | shots: – | offen |  |  |
| `dLost` | shots: – | offen |  |  |
| `dLostExit` | shots: – | offen |  |  |

### Rast

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `pauseLeave` | shots: – | offen |  |  |
| `pauseLeaveEmpty` | shots: – | offen |  |  |
| `pauseLeaveHub` | shots: – | offen |  |  |
| `pause` | shots: – | offen |  |  |
| `pauseHub` | shots: – | offen |  |  |
| `pauseAbandon` | shots: – | offen |  |  |
| `pauseFour` | shots: – | offen |  |  |
| `pauseFourLeave` | shots: – | offen |  |  |

### Einstellungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `set_graphics` | shots: – | offen |  |  |
| `set_sound` | shots: – | offen |  |  |
| `set_keys` | shots: – | offen |  |  |
| `set_aim` | shots: – | offen |  |  |
| `set_touch` | shots: – | offen |  |  |
| `set_display` | shots: – | offen |  |  |
| `set_save` | shots: – | offen |  |  |
| `set_install` | shots: – | offen |  |  |
| `set_saveSafari` | shots: – | offen |  |  |
| `set_saveTight` | shots: – | offen |  |  |

### Wegweiser

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `g_journey` | shots: – | offen |  |  |
| `g_controls` | shots: – | offen |  |  |
| `g_defence` | shots: – | offen |  |  |
| `g_elements` | shots: – | offen |  |  |
| `g_status` | shots: – | offen |  |  |
| `g_supplies` | shots: – | offen |  |  |
| `g_haven` | shots: – | offen |  |  |
| `g_return` | shots: – | offen |  |  |
| `g_traits` | shots: – | offen |  |  |
| `g_defenceEnd` | shots: – | offen |  |  |
| `g_suppliesEnd` | shots: – | offen |  |  |
| `g_touch` | shots: – | offen |  |  |

### große Schrift

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bigTalk` | shots: – | offen |  |  |
| `bigBoon` | shots: – | offen |  |  |
| `bigSettings` | shots: – | offen |  |  |
| `bigTitle` | shots: – | offen |  |  |
| `bigTitleNew` | shots: – | offen |  |  |
| `bigPause` | shots: – | offen |  |  |

### Gruppe

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `partyWorld` | shots: – | offen |  |  |
| `partyTwo` | shots: – | offen |  |  |

### Grundbedienung

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `baseMulti` | shots: – | offen |  |  |
| `baseHold` | shots: – | offen |  |  |
| `baseTouch` | shots: – | offen |  |  |
| `baseTurn` | shots: – | offen |  |  |
| `baseClose` | shots: – | offen |  |  |
| `baseMotion` | shots: – | offen |  |  |
| `baseAsk` | shots: – | offen |  |  |
| `baseMouse` | shots: – | offen |  |  |
| `baseKeys` | shots: – | offen |  |  |

### Konto

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `accTitleQuiet` | shots: – | offen |  |  |
| `accTitleClosed` | shots: – | offen |  |  |
| `accTitleGuest` | shots: – | offen |  |  |
| `accTitleActive` | shots: – | offen |  |  |
| `accTitleExpired` | shots: – | offen |  |  |
| `accTitleStay` | shots: – | offen |  |  |
| `accPageStay` | shots: – | offen |  |  |
| `accTitleConflict` | shots: – | offen |  |  |
| `accLogin` | shots: – | offen |  |  |
| `accLoginEmpty` | shots: – | offen |  |  |
| `accLoginErrors` | shots: – | offen |  |  |
| `accLoginWrong` | shots: – | offen |  |  |
| `accLoginWait` | shots: – | offen |  |  |
| `accLoginBusy` | shots: – | offen |  |  |
| `accLoginOffline` | shots: – | offen |  |  |
| `accNoRegister` | shots: – | offen |  |  |
| `accRegister` | shots: – | offen |  |  |
| `accRegisterTaken` | shots: – | offen |  |  |
| `accRecover` | shots: – | offen |  |  |
| `accRecoverDone` | shots: – | offen |  |  |
| `accCode` | shots: – | offen |  |  |
| `accCodeKept` | shots: – | offen |  |  |
| `accKeyboard` | shots: – | offen |  |  |
| `accPageTick` | shots: – | offen |  |  |
| `accKeys` | shots: – | offen |  |  |
| `accKeysIos` | shots: – | offen |  |  |
| `accPage` | shots: – | offen |  |  |
| `accPageLow` | shots: – | offen |  |  |
| `accPageOffline` | shots: – | offen |  |  |
| `accPageConflict` | shots: – | offen |  |  |
| `accPageBlocked` | shots: – | offen |  |  |
| `accSaveActive` | shots: – | offen |  |  |
| `accPageGuest` | shots: – | offen |  |  |
| `accPageGame` | shots: – | offen |  |  |
| `accMark` | shots: – | offen |  |  |
| `accPause` | shots: – | offen |  |  |
| `accRestore` | shots: – | offen |  |  |
| `accLogout` | shots: – | offen |  |  |
| `accOthers` | shots: – | offen |  |  |
| `accPassword` | shots: – | offen |  |  |
| `accPasswordDone` | shots: – | offen |  |  |
| `accNewCode` | shots: – | offen |  |  |
| `accDelete` | shots: – | offen |  |  |
| `accDeleted` | shots: – | offen |  |  |
| `accAdopt` | shots: – | offen |  |  |
| `accAdoptEmpty` | shots: – | offen |  |  |
| `accTransfer` | shots: – | offen |  |  |
| `accConflict` | shots: – | offen |  |  |
| `accLater` | shots: – | offen |  |  |
| `accInvite` | shots: – | offen |  |  |
| `accLeaveOffline` | shots: – | offen |  |  |
| `accEarlyTap` | shots: – | offen |  |  |
| `accNewerSave` | shots: – | offen |  |  |
| `accAside` | shots: – | offen |  |  |
| `accLoginRace` | shots: – | offen |  |  |
| `accWaitStays` | shots: – | offen |  |  |
| `accFresh` | shots: – | offen |  |  |
| `accPageLocked` | shots: – | offen |  |  |
| `accOutside` | shots: – | offen |  |  |
| `accRegistration` | shots: – | offen |  |  |
| `accExpiredSheet` | shots: – | offen |  |  |
| `accSpoken` | shots: – | offen |  |  |
| `accFocusKept` | shots: – | offen |  |  |

### Miteinander

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `soc_einladen` | shots: – | offen |  |  |
| `soc_leer` | shots: – | offen |  |  |
| `soc_gast` | shots: – | offen |  |  |
| `soc_viele` | shots: – | offen |  |  |
| `soc_viele_unten` | shots: – | offen |  |  |
| `soc_gruppe` | shots: – | offen |  |  |
| `soc_mission` | shots: – | offen |  |  |
| `soc_aufbruch` | shots: – | offen |  |  |
| `soc_tafel` | shots: – | offen |  |  |
| `soc_hinweis` | shots: – | offen |  |  |
| `soc_hinweis_zug` | shots: – | offen |  |  |
| `soc_rueckfrage` | shots: – | offen |  |  |
| `soc_warten` | shots: – | offen |  |  |
| `soc_besuch` | shots: – | offen |  |  |
| `soc_person` | shots: – | offen |  |  |
| `soc_melden` | shots: – | offen |  |  |
| `soc_besuch_schild` | shots: – | offen |  |  |
| `soc_blasen` | shots: – | offen |  |  |
| `soc_chat` | shots: – | offen |  |  |
| `soc_chat_freunde` | shots: – | offen |  |  |
| `soc_chat_freund` | shots: – | offen |  |  |
| `soc_chat_tafel` | shots: – | offen |  |  |
| `soc_rad` | shots: – | offen |  |  |
| `soc_rad_senden` | shots: – | offen |  |  |
| `soc_verlauf` | shots: – | offen |  |  |
| `soc_titel` | shots: – | offen |  |  |
| `soc_rast` | shots: – | offen |  |  |
| `soc_portal` | shots: – | offen |  |  |
| `soc_einstellung` | shots: – | offen |  |  |

### Störungen

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sysConflict` | shots: – | offen |  |  |
| `sysConflictTitle` | shots: – | offen |  |  |
| `sysConflictPanel` | shots: – | offen |  |  |
| `sysTakeOver` | shots: – | offen |  |  |
| `sysLost` | shots: – | offen |  |  |
| `sysLostLate` | shots: – | offen |  |  |
| `sysRecovered` | shots: – | offen |  |  |
| `sysRecoveredWin` | shots: – | offen |  |  |
| `sysRecoveredReal` | shots: – | offen |  |  |
| `sysUnsaved` | shots: – | offen |  |  |
| `sysUnsavedHub` | shots: – | offen |  |  |
| `sysUnsavedPause` | shots: – | offen |  |  |
| `sysUnsavedTitle` | shots: – | offen |  |  |
| `sysBootMissing` | shots: – | offen |  |  |
| `sysBootError` | shots: – | offen |  |  |

## Prüfliste: Titel, Einstellungen, Wegweiser, Konto gegen den echten Spielserver (`src/ui/dev/menu.mjs`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `erstbesuch` | menu: – | offen |  |  |
| `erstbesuchHeld` | menu: – | offen |  |  |
| `gast0` | menu: – | offen |  |  |
| `gast1` | menu: – | offen |  |  |
| `gastMehrere` | menu: – | offen |  |  |
| `konto0` | menu: – | offen |  |  |
| `konto1` | menu: – | offen |  |  |
| `kontoMehrere` | menu: – | offen |  |  |
| `langeNamen` | menu: – | offen |  |  |
| `pruefung` | menu: – | offen |  |  |
| `abgleich` | menu: – | offen |  |  |
| `abgleichWartet` | menu: – | offen |  |  |
| `abgelaufen` | menu: – | offen |  |  |
| `abgelaufenLang` | menu: – | offen |  |  |
| `konflikt` | menu: – | offen |  |  |
| `konfliktSpaeter` | menu: – | offen |  |  |
| `serverAus` | menu: – | offen |  |  |
| `serverAusNeu` | menu: – | offen |  |  |
| `keinNetz` | menu: – | offen |  |  |
| `neueFassung` | menu: – | offen |  |  |
| `offenerLauf` | menu: – | offen |  |  |
| `einladung0` | menu: – | offen |  |  |
| `einladung1` | menu: – | offen |  |  |
| `einladungKonto` | menu: – | offen |  |  |
| `gross` | menu: – | offen |  |  |
| `grossErst` | menu: – | offen |  |  |
| `grossEinladung` | menu: – | offen |  |  |
| `klein` | menu: – | offen |  |  |
| `ruhig` | menu: – | offen |  |  |
| `anmelden` | menu: – | offen |  |  |
| `registrieren` | menu: – | offen |  |  |
| `konto` | menu: – | offen |  |  |
| `wanderer` | menu: – | offen |  |  |
| `erstellen` | menu: – | offen |  |  |
| `einstellungen` | menu: – | offen |  |  |
| `wegweiser` | menu: – | offen |  |  |
| `serverZurueck` | menu: – | offen |  |  |
| `gastAngemeldet` | menu: – | offen |  |  |
| `fokus` | menu: – | offen |  |  |
| `doppeltipp` | menu: – | offen |  |  |
| `unterDemFinger` | menu: – | offen |  |  |
| `langesDruecken` | menu: – | offen |  |  |
| `drehenMenue` | menu: – | offen |  |  |
| `drehenErst` | menu: – | offen |  |  |
| `drehenEinstellungen` | menu: – | offen |  |  |
| `drehenRueckfrage` | menu: – | offen |  |  |
| `drehenErstellen` | menu: – | offen |  |  |
| `drehenTastatur` | menu: – | offen |  |  |
| `leisteFaehrt` | menu: – | offen |  |  |
| `tastaturZu` | menu: – | offen |  |  |
| `seitenspeicher` | menu: – | offen |  |  |
| `gesten` | menu: – | offen |  |  |
| `stoerung` | menu: – | offen |  |  |
| `stoerungGross` | menu: – | offen |  |  |
| `stoerungUeberFrage` | menu: – | offen |  |  |
| `einstGrafik` | menu: – | offen |  |  |
| `einstGrafikGross` | menu: – | offen |  |  |
| `einstGrafikKlein` | menu: – | offen |  |  |
| `einstKlang` | menu: – | offen |  |  |
| `einstKlangGross` | menu: – | offen |  |  |
| `einstKlangKlein` | menu: – | offen |  |  |
| `einstTouch` | menu: – | offen |  |  |
| `einstTouchGross` | menu: – | offen |  |  |
| `einstTouchKlein` | menu: – | offen |  |  |
| `einstZiel` | menu: – | offen |  |  |
| `einstZielGross` | menu: – | offen |  |  |
| `einstZielKlein` | menu: – | offen |  |  |
| `einstSteuerung` | menu: – | offen |  |  |
| `einstSteuerungGross` | menu: – | offen |  |  |
| `einstSteuerungKlein` | menu: – | offen |  |  |
| `einstDarstellung` | menu: – | offen |  |  |
| `einstDarstellungGross` | menu: – | offen |  |  |
| `einstDarstellungKlein` | menu: – | offen |  |  |
| `einstSpielstand` | menu: – | offen |  |  |
| `einstSpielstandGross` | menu: – | offen |  |  |
| `einstSpielstandKlein` | menu: – | offen |  |  |
| `einstKonto` | menu: – | offen |  |  |
| `einstKontoGross` | menu: – | offen |  |  |
| `einstKontoKlein` | menu: – | offen |  |  |
| `einstAlsApp` | menu: – | offen |  |  |
| `einstAlsAppGross` | menu: – | offen |  |  |
| `einstAlsAppKlein` | menu: – | offen |  |  |
| `wegReise` | menu: – | offen |  |  |
| `wegReiseGross` | menu: – | offen |  |  |
| `wegReiseKlein` | menu: – | offen |  |  |
| `wegSteuerung` | menu: – | offen |  |  |
| `wegSteuerungGross` | menu: – | offen |  |  |
| `wegSteuerungKlein` | menu: – | offen |  |  |
| `wegVerteidigung` | menu: – | offen |  |  |
| `wegVerteidigungGross` | menu: – | offen |  |  |
| `wegVerteidigungKlein` | menu: – | offen |  |  |
| `wegSynergien` | menu: – | offen |  |  |
| `wegSynergienGross` | menu: – | offen |  |  |
| `wegSynergienKlein` | menu: – | offen |  |  |
| `wegZustaende` | menu: – | offen |  |  |
| `wegZustaendeGross` | menu: – | offen |  |  |
| `wegZustaendeKlein` | menu: – | offen |  |  |
| `wegVorraete` | menu: – | offen |  |  |
| `wegVorraeteGross` | menu: – | offen |  |  |
| `wegVorraeteKlein` | menu: – | offen |  |  |
| `wegZuflucht` | menu: – | offen |  |  |
| `wegZufluchtGross` | menu: – | offen |  |  |
| `wegZufluchtKlein` | menu: – | offen |  |  |
| `wegRueckkehr` | menu: – | offen |  |  |
| `wegRueckkehrGross` | menu: – | offen |  |  |
| `wegRueckkehrKlein` | menu: – | offen |  |  |
| `kontoseite` | menu: – | offen |  |  |
| `kontoseiteGross` | menu: – | offen |  |  |
| `kontoseiteKlein` | menu: – | offen |  |  |
| `kontoGeraete` | menu: – | offen |  |  |
| `kontoOffen` | menu: – | offen |  |  |
| `passwort` | menu: – | offen |  |  |
| `passwortTastatur` | menu: – | offen |  |  |
| `neuerCode` | menu: – | offen |  |  |
| `loeschen` | menu: – | offen |  |  |
| `loeschenTastatur` | menu: – | offen |  |  |
| `codeblatt` | menu: – | offen |  |  |
| `codeblattGross` | menu: – | offen |  |  |
| `anmeldenGross` | menu: – | offen |  |  |
| `anmeldenKlein` | menu: – | offen |  |  |
| `anmeldenGrund` | menu: – | offen |  |  |
| `anmeldenFehler` | menu: – | offen |  |  |
| `anmeldenTastatur` | menu: – | offen |  |  |
| `registrierenFehler` | menu: – | offen |  |  |
| `registrierenGross` | menu: – | offen |  |  |
| `registrierenTastatur` | menu: – | offen |  |  |
| `vergessen` | menu: – | offen |  |  |
| `vergessenGross` | menu: – | offen |  |  |
| `vergessenTastatur` | menu: – | offen |  |  |
| `uebernehmen` | menu: – | offen |  |  |
| `uebernehmenGross` | menu: – | offen |  |  |
| `uebernehmenEine` | menu: – | offen |  |  |
| `wahl` | menu: – | offen |  |  |
| `wahlViele` | menu: – | offen |  |  |
| `wahlGross` | menu: – | offen |  |  |
| `wahlKlein` | menu: – | offen |  |  |
| `wahlLang` | menu: – | offen |  |  |
| `wahlLangGross` | menu: – | offen |  |  |
| `wahlGeladen` | menu: – | offen |  |  |
| `wahlGeladenGross` | menu: – | offen |  |  |
| `wahlEiner` | menu: – | offen |  |  |
| `abschied` | menu: – | offen |  |  |
| `schaffen` | menu: – | offen |  |  |
| `schaffenSchatten` | menu: – | offen |  |  |
| `schaffenGross` | menu: – | offen |  |  |
| `schaffenKlein` | menu: – | offen |  |  |
