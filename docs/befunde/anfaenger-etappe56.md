# Etappe 5 und 6 als Erster (Session R)
Die Kette hinauf und das Nebelmeer, aus der Sicht von jemandem, der alles davor gespielt hat und diese beiden Gebiete zum ersten Mal sieht. Basis ist der Zweig mit allen Etappen, eingeschaltet mit `VITE_ETAPPEN=5` und `VITE_ETAPPEN=6`. Vorbild ist `anfaenger-kapitel45.md`.

Gelaufen, gerudert, getippt und zugeschlagen wurde mit Berührungen im Browser, auch am PC. Den Weg wählte ein Skript, Kämpfe hat es nach echten Treffern verkürzt und dabei das Leben aufgefüllt. Texte und Bilder habe ich selbst gelesen und beurteilt.

![Vorher links, nachher rechts](anfaenger-etappe56.jpg)

## Wie weit
| Lauf | Gebiet | Ergebnis |
|---|---|---|
| Quer 852x393, Wächter, alte Fassung | Kette | zehn Glieder, Frauke und Arnulf, Heimkehr |
| Hochkant 393x852, Schattenläufer | Kette | fünf Glieder, Frauke, Heimkehr |
| PC 1280x720, Wächter | Kette | zehn Glieder, Frauke und Arnulf, Heimkehr |
| Hochkant 393x852, Arkanist, alte Fassung | Nebelmeer | zwei Feuer, Runa, Heimkehr, einmal gekentert |
| PC 1280x720, Wächter | Nebelmeer | zwei Feuer, Runa, Heimkehr |
| Quer 852x393, Arkanist | Nebelmeer | zwei Feuer, Runa, Heimkehr. Im ersten Anlauf hing das Boot fest, siehe Punkt 11 |
| Zu zweit, quer und hochkant | Kette | Der Zweite kommt nach zwei Gliedern dazu, gemeinsam zu Frauke, Rastplatz und nach Hause |
| Zu zweit, quer und hochkant | Nebelmeer | Der Zweite kommt auf See dazu, lädt neu, zwei Feuer, Runa, beide haben danach den Hafen |

Keine Seitenfehler, keine fehlenden Texte, keine Sackgasse.

## Verständlich
- **Wohin und warum:** Reesa sagt vor beiden Gebieten, was los ist und was man am Portal wählt. Danach führt der Wegweiser, im Nebelmeer auch auf dem Wasser.
- **Kette:** Brannoc und der Begleiter erklären die Halteringe, bevor man oben ist. Die Lasten sagen genau, was sie kosten und bringen. Auf der Portalkarte steht der Unterschied zwischen dem freien Aufstieg und der Kette des Tages.
- **Nebelmeer:** Der Hinweis zum Rudern kommt beim ersten Ablegen. Die Leiste mit Ebbe, Flut, Feuern und Boot reicht danach als Erinnerung. Die Bewohner verraten die Schwächen der Bosse vorher.
- **Dazukommen:** Der Zweite landet auf derselben Höhe oder im selben Boot und sieht dasselbe Ziel. Am Rastplatz wählt einer die Last, der andere liest, wer entscheidet.

## Behoben
1. **Der erste Zug der Kette kam ohne Zeit zum Lesen.** Er kündigt sich jetzt fünf Sekunden vorher an und sagt, was zu tun ist: „Stell dich in den Kreis um einen Haltering.“ Alle weiteren kommen wie bisher nach 2,2 Sekunden.
2. **Gelöste Bolzen waren plötzlich wieder fest.** Beim ersten Mal steht jetzt da, dass ein Flickgeselle das war und dass man die Gesellen zuerst besiegen soll.
3. **Der Rastplatz verschwieg das Wichtigste:** dass man heimkehren und alles behalten kann, dass eine Last bis zum Ende bleibt und wer als Nächstes wartet. Jetzt steht alles im Fenster, und das Ziel heißt danach „Steigt weiter zu Arnulf oder kehrt heim“.
4. **Nach nur einem Schmied** zeigte die Zuflucht kein passendes Ziel. Jetzt schickt sie zu Arnulf am zweiten Amboss.
5. **Die Zuflucht schickte in die Unterstadt,** obwohl deren Tür ohne Runas Schlüssel noch zu ist. Das Ziel prüft jetzt auch, welche Bosse besiegt sein müssen.
6. **Über der Kette stand die schwarze Sonne,** obwohl die Helden sie in Kapitel 5 befreit haben. In allen Gebieten nach dem Herz der Eclipse ist sie jetzt golden.
7. **Ebbe und Flut wurden jedes Mal angesagt,** alle 50 Sekunden. Der Text kommt jetzt einmal für jede, danach nur noch für den, der bei kommender Flut auf einer Sandbank steht. Mitten in einem verschlossenen Kampf bleibt er weg und kommt beim nächsten Mal. Horn und Leiste bleiben.
8. **Der Rücken unter dem Boot** traf einen ohne Erklärung. Beim ersten Mal heißt es jetzt „Unter euch bewegt sich etwas Großes! Rudert schnell zur Seite.“
9. **„Überlebt – Welle 1 von 2“** auf den Inseln passte zu nichts. Jetzt „Macht den Weg zum Signalfeuer frei · Welle 1 von 2“ und beim Zwischenboss sein Name, etwa „Bezwingt: Gesche, die Glöcknerin“. Der Name erscheint in allen verschlossenen Kämpfen gegen einen benannten Gegner.
10. **Swantje** begrüßte einen nach der Heimkehr im eigenen Hof mit „Ein Boot! Aus dem Nebel!“, wenn man ihre Insel ausgelassen hatte. Jetzt stellt sie sich dort vor. Die Gespräche von Corvin und Peer hängen nicht mehr daran, ob man auf ihrer Insel war.
11. **Der Pfeil auf See zeigte manchmal über eine Landspitze hinweg.** Wer ihm genau folgte, blieb mit dem Bug am Ufer hängen und kam nicht weiter. In 720 Fahrten von zufälligen Stellen aus passierte das fünfmal, jetzt in 1440 Fahrten keinmal. Der Pfeil zeigt nur noch dorthin, wo das Boot in gerader Linie freie Fahrt hat.
12. **Corvin** sagte schon nach fünf Gliedern „ganz oben auf der Kette“. Jetzt nur noch „oben“.

Was einmal erklärt wurde, bleibt auch dann erklärt, wenn mittendrin jemand dazukommt und der Lauf auf den Server umzieht.

Tests: `tests/anfaenger.etappe56.test.ts`. Nur an Bildern geprüft ist die goldene Sonne (6), nur am Text die Zeile von Corvin (12). Die Läufe zu zweit stehen als `e2e/kette-zuzweit.mjs` (neu) und `e2e/meer.mjs` bereit.

## Meine Wünsche aus `geschichte-gesamt.md`
| Wunsch | Stand |
|---|---|
| Zwei Frauen namens Frauke | gelöst, die Bootsbauerin heißt Swantje |
| Doppelte Kennung bei Ysolde | gelöst, `talk_ysolde_smiths` |
| Doppelter Einstieg in Etappe 5 | gelöst, das zweite Gespräch ist weg |
| „Haken“ statt „Nagel“ | bewusst anders entschieden, es heißt überall Nagel |
| Woher Arnulf die Lichter kennt, wohin die Schiffe fuhren | jetzt umgesetzt |
| Warum trotz besiegtem Kettenschmied noch geflickt wird | jetzt umgesetzt, Brannoc erklärt es |
| 460 Bürger, 400 kamen heraus | jetzt umgesetzt, passt zu Miras Wachbuch und Etappe 7 |
| Runas Schlüssel führt in die Unterstadt | gelöst, siehe auch Punkt 5 oben |

## Vorschläge, nicht umgesetzt
1. **Wer auf der Kette dazukommt,** bekommt nur die Glieder angerechnet, bei denen er dabei war. Auf seiner Abrechnung steht 3, auf der des anderen 5, beide standen aber auf derselben Höhe. Das ist gerecht, wirkt aber wie ein Fehler. Ein Satz wie „Ab dem dritten Glied dabei“ würde reichen.
2. **Kentern** kostet ein Viertel des Lebens und den Weg seit dem letzten Anleger. Für die erste Fahrt ist das hart. Beim ersten Mal könnte das Boot nur beschädigt liegen bleiben.
3. **Rastplatz zu zweit:** Wer nicht wählt, sieht nur, dass der andere entscheidet, aber nicht, welche Lasten zur Wahl stehen.

## Nicht geprüft
- Echte Geräte, Ton, ein Mensch ohne Vorwissen.
- Wie schwer sich Kämpfe und Rudern anfühlen: Das Skript hat Kämpfe verkürzt und die Helden geschützt.
- Die Kette über zehn Glieder hinaus, die Kette des Tages und mehr als zwei Spieler.
