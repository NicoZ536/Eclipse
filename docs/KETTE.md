# Die Kette hinauf – Arbeitsblatt für Etappe 5

Verbindlich für alle, die an E5 bauen. Geschichte: `INHALTE.md`, Abschnitt 3, E5. Texte: `SCHREIBSTIL.md` und `GESCHICHTE.md`. Stil: `GRAFIKSTIL.md`.
Schalter: `CHAIN_READY` in `src/data/stages.ts` (Etappe 5), bis zur Abnahme aus. Alles gilt allein mit Begleiter bis zu viert.

## Die Geschichte in fünf Sätzen
1. Die Kette ist gerissen, aber jede Nacht wächst sie ein Stück nach, weil ihr oberes Ende noch am Himmel hängt.
2. Oben arbeiten zwei Schmiede: Arnulf, der Bruder von Brannocs Urgroßvater, und seine Tochter Frauke.
3. Karhaz hat ihnen erzählt, dass die Sonne auf das Land fällt, wenn die Kette reißt. Darum flicken sie seit hundert Jahren, und sie halten euch für Leute, die alle umbringen wollen.
4. Brannocs Urgroßvater hat damals aufgehört („So etwas schmiede ich nie wieder“), die beiden sind geblieben.
5. Frauke sieht, dass die Sonne ohne ihren Hammer aufgeht. Aber Arnulf hämmert noch, darum zweifelt sie weiter. Er glaubt nur der Familie: Brannoc steigt selbst hinauf und bringt ihm das Zeichen und hundert nie zugestellte Briefe. Danach wächst die Kette nur noch schwach nach.

**Warum es danach weitergeht:** Der Nagel am Himmel hält, also wächst jede Nacht etwas nach. Wer hinaufsteigt, löst Glieder, damit der nächste Tag lang wird.
Arnulf und Frauke stehen auch später noch an ihren Ambossen: Nachts zwingt die Kette sie zur Arbeit, tagsüber sind sie frei. Das sagen sie selbst.

## Ablauf für den Spieler
1. **Freischaltung:** Sieg über Nesrin, die Lichtwärterin (`REGION_GATE`); die Kette folgt auf Etappe 4. Reesa erzählt, dass die Kette nachwächst, und Brannoc weiß nicht, wer da oben flickt.
2. **Zuerst das Kapitel** (`src/data/chapters/skychain.ts`): fünf Schritte der Geschichte, sechs freie Aufträge und Arnulf am großen Nagel, zwölf Läufe auf eigenen Karten. Texte und Entscheidungen: `befunde/kapitel-kette.md`. Bis dahin gibt es auf Wanderer weder den freien Aufstieg noch die Kette des Tages.
3. **Danach am Portal:** „Aufsteigen“ (jede Nacht andere Glieder) oder „Kette des Tages“ (für alle dieselbe, wechselt um Mitternacht UTC).
4. **Aufstieg:** Rastplatz → vier Kettenglieder → Amboss eines Schmieds → Rastplatz → vier Kettenglieder → Amboss → Rastplatz … ohne Ende. Jeder geräumte Platz ist **ein Glied Höhe**.
5. **Am Rastplatz** wird geheilt, und man entscheidet: heimkehren und alles behalten, oder weiter. Wer weitergeht, wählt die nächste **Strecke**, eine davon trägt eine **Last**: Sie macht den Weg schwerer und den Lohn größer.
6. **Ende:** Heimkehr am Rastplatz zählt als Sieg. Wer unterwegs fällt, verliert so viel wie in jeder Expedition, die erreichte Höhe bleibt aber stehen.

Die Karte ist ein Rundweg mit zwei Rastplätzen. Hinter der Gruppe schließt sich der Weg; ist sie am nächsten Rastplatz, wird die andere Hälfte neu bestückt. So gibt es keine Ladezeit und keine Obergrenze.

## Die Regel: Die Kette zieht an
Alle 15 s (mit der Last „Straffe Kette“ alle 10 s) zieht sich die Kette zusammen.
- **Ankündigung 2,2 s,** beim ersten Mal eines Aufstiegs 5 s mit dem Hinweis auf die Halteringe: Rasseln, Streifen am Boden in Zugrichtung, die Halteringe leuchten auf.
- **Ruck:** Wer nicht an einem **Haltering** steht (Umkreis 2,6 m), rutscht 6 m in Zugrichtung und verliert 6 % seines maximalen Lebens. Ausweichen im richtigen Moment hilft auch.
- **Gegner rutschen immer** und taumeln, außer den Schmieden und schweren Gegnern. Wer sie stehen lässt und sich festhält, gewinnt Zeit.
- Gezogen wird nur im Kampf. Je Platz drei bis vier Halteringe.
Der Boss prüft genau das: Die Schmiede ziehen selbst an der Kette, und wer festhält, holt sie von den Füßen.

## Glieder und Aufgaben
Vierzehn Aufgaben (`TASKS` in `src/data/climb.ts`). Vier gehören nur der Kette (`climb/tasks.ts`), zehn sind Abläufe der Aufträge (`climb/links.ts` stellt ihre Dinge beim Betreten auf; ohne Platz wird daraus ein Kampf).
| Aufgabe | Was zu tun ist |
|---|---|
| Kampf | zwei Wellen |
| Bolzen lösen | drei Bolzen halten das Glied; jeder braucht 1,6 s. Flickgesellen drehen gelöste wieder fest |
| Glühende Platten | Platten werden der Reihe nach glühend; der Kampf wandert mit |
| Wachführer | eine Elite mit Wachen, danach eine Truhe |
| Wurmnester | zwei Öfen rufen Kettenwürmer, bis man sie zerschlägt |
| Sperren öffnen | drei Schalter in der Reihenfolge, in der sie leuchten |
| Kurbel bewachen | Kurbel anstoßen und die Gegner fernhalten |
| Pulverfässer | Gegner an die Fässer locken |
| Volle Karren | Karren auf Gleisen in die Gegner schicken |
| Glutregen | 45 s lang der Glut ausweichen |
| Zweikampf | ein Aufseher mit Schild, Hammer oder Anlauf |
| Glühendes Glied löschen | drei Eimer Wasser, nach jedem kommen Gegner |
| Dieb | einen Gesellen mit dem Vorratssack einholen; rechtzeitig gibt es 1 Trank |
| Geselle in Not | ihm beistehen; er kämpft bis zum Rastplatz mit |

## Strecken
Vier Glieder und ein Amboss bilden eine Strecke mit eigenem Namen, eigenen Aufgaben und eigenem Lohn am Amboss (`ROUTES`). Die erste steht fest. An jedem Rastplatz stehen zwei neue zur Wahl, dazu eine dritte mit einer Last. Die gerade gestiegene kommt nie gleich wieder, eine eben erst erreichbare ist sicher dabei.
| Strecke | ab | Aufgaben | Lohn |
|---|---|---|---|
| Die Gesellentreppe | 0 | Geselle, Bolzen, Kampf, Wachführer | 2 Tränke für jeden |
| Die heißen Glieder | 0 | Löschen, Kampf, Platten, Glutregen | +6 % Schaden |
| Das Lager im Wind | 0 | Karren, Dieb, Fässer, Kampf | zweite, bessere Truhe |
| Die Windenhäuser | 0 | Sperren, Kampf, Kurbel, Bolzen | die Kette zieht eine Strecke lang halb so oft |
| Die hohlen Glieder | 5 | Nester, Fässer, Kampf, Nester | +7 % Höchstleben |
| Die Wachstrecke | 5 | Zweikampf, Wachführer, Kampf, Zweikampf | ein Segen mehr für jeden |
| Die dünnen Glieder | 10 | Kurbel, Glutregen, Dieb, Sperren | ein Segen mehr für jeden |
| Über dem Nebel | 15 | Zweikampf, Karren, Löschen, Geselle | zweite, bessere Truhe |
Es wählt, wer die Gruppe anführt; die anderen lesen mit. Geht er vorher, wird der Nächste gefragt.

## Höhenmarken
Bleibende Kleinigkeiten für die eigene beste Höhe (`MARKS`). Sie gelten nur auf der Kette, folgen allein aus `story.climb.best` und brauchen kein neues Feld im Spielstand; der Merker `high_<id>` steht im Aufbau des Helden.
| ab | Name | Wirkung |
|---|---|---|
| 10 | Langes Seil | 1 Trank mehr zu Beginn |
| 15 | Arnulfs Fernrohr | am Rastplatz eine Strecke mehr zur Wahl |
| 20 | Warmer Mantel | 6 % mehr Höchstleben |
| 25 | Freund der Gesellen | an jedem Rastplatz 1 Trank |
| 30 | Kleine Sonne | 6 % mehr Schaden |
| 40 | Eigener Haltering | ein Segen mehr zu Beginn |
Portal und Rastplatz nennen die nächste Marke. Dazu gibt es an den Rastplätzen bis 30 je einen Satz über die Aussicht, ab 15 auf die Lichter über dem Nebel (Weg zu E6).

## Lasten (eine der Strecken am Rastplatz trägt eine)
Jede Last gilt bis zum Ende des Aufstiegs und bringt 15 % mehr Gold, Rohstoffe und Erfahrung.
| id | Name | Wirkung |
|---|---|---|
| `taut` | Straffe Kette | Die Kette zieht alle 10 s |
| `crowd` | Volle Schicht | 25 % mehr Gegner |
| `chiefs` | Vorarbeiter | in jedem Kampf eine Elite mehr |
| `thirst` | Leere Flaschen | Am Rastplatz gibt es keine neuen Tränke |
| `heavy` | Schweres Eisen | Gegner haben 20 % mehr Leben |
| `sharp` | Scharfe Kanten | Gegner verursachen 15 % mehr Schaden |

## Kette des Tages
Startwert und Lasten folgen aus dem Datum (UTC): gleiche Plätze, gleiche Strecken, gleiche Gegner, ab dem dritten und siebten Rastplatz feste Lasten statt einer Wahl. Immer Schwierigkeit Wanderer. Beliebig viele Versuche, es zählt der beste.
Lohn einmal je Tag für 5 und 10 Glieder. Wer einen Tag auslässt, verliert nichts; es gibt keine Serie.

## Gegner und Bosse
| id | Name | Rolle | Was er tut |
|---|---|---|---|
| `link_crawler` | Kettenwurm | skirmisher | lose Glieder, die sich zusammengezogen haben; rollt sich ein und schnellt in gerader Bahn vor, danach liegt er kurz offen |
| `link_mender` | Flickgeselle | support | dreht gelöste Bolzen fest, schweißt anderen einen Schild an, wirft glühende Nieten |
| `chain_daughter` | Frauke | Boss, Amboss A | schnell: Hammerwürfe, glühende Kettenbahnen, zieht die Kette an und nutzt den Rutsch |
| `chain_father` | Arnulf | Boss, Amboss B | schwer: Ringschläge mit Lücke, Kettenkreis, reißt die Kette an sich |
Dazu Karhaz’ Soldaten und die Verlorenen der Zitadelle. Ab 20 Gliedern arbeiten Vater und Tochter an jedem Amboss zusammen (der andere mit halbem Leben).
**Regelprobe:** Zieht ein Schmied die Kette an und alle Helden im Raum halten sich fest, reißt es ihn um: 4 s lang 30 % mehr Schaden.

## Fundstücke an den Rastplätzen
An jedem Rastplatz steht etwas, das die Schmiede dort gelassen haben. Je Karte sind es zwei verschiedene; mit jeder Runde stehen sie wieder bereit (`data/events/chain.ts`).
| id | Name | Angebot |
|---|---|---|
| `chain_book` | Das Wetterbuch | Lichter auf dem Meer (Erfahrung, führt zu E6) oder Arbeitsplan: Strecken am nächsten Rastplatz und 1 Trank |
| `chain_basket` | Der Korb am Seil | Gold gegen 2 Tränke oder 1 Trank gegen einen Segen |
| `chain_whet` | Der große Schleifstein | Gold gegen +5 % Schaden oder +16 % Rüstung |
| `chain_stew` | Eintopf für die Schicht | volle Heilung und +5 % Höchstleben oder 1 Trank |
| `chain_bell` | Die Pausenglocke | 1 Trank: fünf Glieder lang zieht die Kette nur halb so oft, für alle |
| `chain_winch` | Die Lastwinde | eine Last abstellen oder eine mehr gegen einen Segen für jeden; am festen Tag gesperrt |

## Steigerung
Gebietslevel ein Level über dem Leuchtturm: 30 mit Kapiteln, 25 ohne. Je zwei Glieder steigt das Level der Gegner um eins, höchstens um acht; daran hängt auch die Beute. Ab dem zwölften Glied haben Gegner je Glied 7 % mehr Leben und verursachen 4,5 % mehr Schaden. Am Rastplatz liegt eine Truhe, ab 10 Gliedern Stufe 3, ab 20 Stufe 4.

## Bestenliste
Der eigene Stand (beste Höhe, beste Höhe des Tages) gilt je Welt. Die Liste des Tages führt der Server (`server/worker/ladder.ts`): Es zählen nur gemeinsame Aufbrüche vom Portal, die er von Anfang an selbst gerechnet hat, geordnet nach Höhe, dann Zeit. Gezeigt werden nur Spielnamen.

## Abnahme
Wie `INHALTE.md` Abschnitt 4. Zusätzlich: Bot steigt allein und zu viert mindestens 20 Glieder weit, ohne hängen zu bleiben; zwei Welten mit demselben Datum haben gleiche Karte, Gegner und Lasten.
