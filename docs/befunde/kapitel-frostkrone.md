# Kapitel Frostkrone (Etappe 1)

Stand: Plan, im Bau auf `claude/eclipse-h-beute`. Der erste Teil gilt für alle neuen Gebiete, damit Wüste (P) und Nebelmeer (L) dieselbe Form nutzen.

# Teil 1: Form für ein Kapitel nach dem Ende

## Umfang
- 5 Abschnitte, je ein Schritt der Geschichte, davor zwei freie Aufträge, vor dem letzten einer. Dann der Boss. Das sind 15 Läufe.
- 16 Aufträge als Text: 5 Schritte, Boss, 7 freie, 1 Wunsch, 2 Rückwege in ältere Gebiete.
- Ziel 3 bis 4 Stunden, gerechnet wie in `fortschritt-etappen.md`: Botminuten mal 1,5 und 4 Minuten Zuflucht je Lauf.

## Was wohin kommt
| Was | Datei |
|---|---|
| Schritte, Aufträge, Boss | `src/data/chapters/<gebiet>.ts`, in `chapters/index.ts` nur bei eingeschalteter Etappe |
| Zahl der freien Aufträge | `CHAPTER_QUESTS` in `src/data/pace.ts` |
| Schauplätze: 6 Ausschnitte, 2 bis 3 Wege zum Boss | `src/sim/world/gen/sites.ts` |
| Ausstattung der Zielräume | `src/sim/world/quests/dress.ts` |
| Benannte Gegner für Jagden | `src/sim/world/quests/named.ts` |
| Neue Auftragsart | `QuestKind` in `contracts/sim.ts` (nur anhängen), Text in `chapters/kinds.ts`, Ablauf in `src/data/quests/<art>.ts` samt `note` und `resume` für den Umzug |
| Gespräche und Alltagszeilen | `src/data/story/chapters/<gebiet>.ts`, Merker `open_`, `due_`, `done_` |
| Belohnung je Abschnitt | `perk` am Abschnitt, siehe unten |

## Belohnung je Abschnitt
Neu: `StageDef.perk = { name, text, icon }`. Gespeichert wird nichts: Der Merker `done_<schritt>` steht im Aufbau des Helden (`setup.story`), und die Regel des Gebiets fragt ihn ab. Das Ergebnisbild nennt den Namen und die Wirkung.
Die Belohnungen helfen gegen die Regel des Gebiets und gelten nur dort, auch in Gruppen nur für den, der sie hat. So verschieben sie die Kurve der anderen Etappen nicht.

## Level, Erfahrung, Härte
- Die Abschnitte beginnen auf dem Level des Bosses davor und steigen um höchstens zwei. Der Boss bleibt unter dem Level des nächsten Gebiets.
- Fünfzehn Läufe statt zwei bringen sonst zu viel Erfahrung. Dafür kommt ein eigener Faktor für Aufträge in diese Gebiete (`src/data/stages.ts`); den Wert messe ich mit `e2e/etappenkurve.mjs` und trage ihn hier ein.
- Nach dem Boss gibt es wie in den Kapiteln 1 bis 5 freie Expeditionen und höhere Grade.

## Regeln
- **Ausgeschaltet nichts sichtbar:** kein Auftrag, kein Gespräch, keine Belohnung, keine neue Auftragsart in Listen.
- **Ein Grund in einem Satz.** Jeder Schritt braucht das Ergebnis des vorigen.
- **Bitte nicht dreimal dasselbe:** höchstens zwei Aufträge derselben Art im Vorrat, die neue Art einmal als Schritt und einmal frei.

# Teil 2: Die Frostkrone

## Die Geschichte in fünf Sätzen
1. Unten im Tal wird es warm, aber vom Pass kommt der Schnee näher, denn oben löscht Edda jedes Feuer für Linn.
2. Zuerst braucht ihr einen Weg hinauf, und an Halvar vorbei, der jeden von der Straße schiebt, damit sie für Linns Schlitten frei bleibt.
3. In die Burg kommt nur, wer den Schlüssel hat, und den trägt der Torwächter.
4. Edda hört auf niemanden, aber auf Linns Sachen würde sie hören, und die liegen noch im Kinderzimmer.
5. Ihr ladet sie auf Linns kleinen Schlitten, den Brannoc seit Kapitel 4 bei sich stehen hat, und bringt ihn durch den Schneesturm zu Edda.

## Abschnitte
| Nr. | Abschnitt, Level | Schritt | Art | Warum, in einem Satz | Belohnung |
|---:|---|---|---|---|---|
| 1 | Die Passstraße, 26 | Fahnen im Schnee (Reesa) | Spurensuche | Reesas Boten haben den Weg zur Burg mit drei Fahnen markiert, und der Schnee hat sie begraben. | **Tallas Filzstiefel:** Kälte steigt langsamer. |
| 2 | Halvars Pass, 26 | Der Mann mit der Schaufel (Talla) | Siegel brechen, am dritten Ort Halvar selbst | Halvar schiebt jeden vom Pass, damit die Straße für Linns Schlitten frei bleibt. | **Halvars Handschuhe:** Feuer entzünden und Schnee schaufeln geht doppelt so schnell. |
| 3 | Das Burgtor, 27 | Der Torwächter (Brannoc) | Jagd | Das Burgtor ist abgeschlossen, und den einzigen Schlüssel trägt der tote Torwächter. | **Brannocs Zunder:** Jeder Aufbruch dorthin beginnt aufgewärmt. |
| 4 | Das Kinderzimmer, 27 | Linns Sachen (Maera) | Bergung | Edda hört nur noch auf Linn, also bringt ihr Decke, Bilderbuch und Handschuhe des Kindes. | **Maeras Schal:** Die Wärme eines Feuers hält länger. |
| 5 | Der letzte Anstieg, 28 | Der Schlitten kommt an (Brannoc) | **Schlittenzug** (neu) | Auf Linns kleinem Schlitten müssen ihre Sachen warm und heil durch den Sturm bis zu Edda. | **Reesas Suppe:** ein Trank mehr in der Frostkrone. |
| – | Der Schlittenhof, 28 | Edda, die Amme (Reesa) | Boss | Edda hat Linns Schlitten gesehen und kommt heraus. | Linns Laterne, wie bisher |

## Freie Aufträge
| Auftrag | Wer | Art | Grund |
|---|---|---|---|
| Schon wieder dieselben drei | Reesa | Befreiung | Reesas Boten sollten nur den Pass beobachten, und jetzt sitzen sie bei der Zinnenwache in Käfigen. |
| Ein Feuer für die Schaufler | Talla | Feuer halten | Bauern aus dem Tal schaufeln am Pass, damit der Schnee nicht auf ihre Felder kommt, und finden im Sturm nicht zurück. |
| Eis für den Sommer | Corvin | Bergung | Bald wird es heiß, und Corvin will der Erste sein, der kaltes Eis verkauft. |
| Schellen für den Schlitten | Brannoc | Spurensuche | An Linns Schlitten fehlen drei Schellen, und im Schnee am alten Hundezwinger liegen noch welche. |
| Der Brückenriese | Talla | Jagd | Ein Eisriese sitzt auf der Brücke und wirft Schneebälle, so groß wie Kühe. |
| Nacht über dem Pass | Maera | Dunkle Stunde | Aus drei Rissen kommt so viel Dunkelheit, dass es dort auch am Tag Nacht bleibt. |
| Suppe bergauf | Maera | Schlittenzug | Die Schaufler am Pass haben seit gestern nichts Warmes gegessen, und der Topf ist zu schwer zum Tragen. |
| Wunsch: Das Burgbuch | Ysolde | Geleit | Im Gästebuch der Burg steht, wer damals im Schlitten erwartet wurde, und Ysolde will es selbst holen. |
| Rückweg Wälder: Holz, das im Schnee brennt | Brannoc | Spurensuche | Nasses Holz brennt nicht, aber Harzholz schon, und das gibt es nur im Wald. |
| Rückweg Aschelande: Warme Füße | Corvin | Bergung | Steine aus den Aschelanden bleiben tagelang warm, und Kutscher legen sie sich unter die Decke. |

## Die neue Auftragsart: Schlittenzug (`sled`)
**In einem Satz:** Zieht einen Schlitten mit einem kleinen Ofen den Pass hinauf, denn nur neben ihm ist es warm.
- **Ziehen:** Der Schlitten fährt, solange jemand dicht bei ihm steht und ihn kein Gegner aufhält. Zu mehreren geht es etwas schneller.
- **Wärme:** Der Ofen wärmt wie eine Feuerschale. Seine Glut nimmt langsam ab. Holz liegt auf dem Schlitten, neues gibt es an jeder Schneewehe.
- **Sturm:** In Abständen zieht Schneesturm auf, angekündigt und kurz. Wer dann nicht am Schlitten steht, friert schnell.
- **Schneewehen:** An drei Orten versperrt eine Wehe den Weg. Einer schaufelt, die anderen halten die Gegner fern.
- **Keine Sackgasse:** Geht die Glut aus, bleibt der Schlitten stehen, bis jemand sie wieder anzündet. Verloren ist der Auftrag nur, wenn alle fallen.
- **Umzug:** Ort des Schlittens, Glut, Holz und freigeschaufelte Wehen gehen mit, wenn jemand dazukommt.

## Anschluss
- **Vorher:** Reesas Bitte und der kurze Film `f_open` bleiben. Danach nennt Reesa den ersten Schritt.
- **Kapitelende:** Der vorhandene Film `f_close` kommt nach dem Sieg über Edda, ohne neue Sprachaufnahme. Er wird so ergänzt, dass Linns kleiner Schlitten darin vorkommt.
- **Danach:** Die Gespräche nach Edda setzen an, was man erlebt hat: Maeras Satz über die warmen Handschuhe, Ysoldes Burgbuch, Corvins Frage nach dem Tafelsilber bleiben gültig. Dann geht es mit den vereisten Türen weiter.
- **Spielstände:** Neu ist nur ein Eintrag in `story.chapters`. Wer Edda schon besiegt hat, hat das Kapitel abgeschlossen.
