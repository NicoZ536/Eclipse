# Etappe 1: Die Frostkrone, Abnahme

Stand: Inhalte von J, Fassung 40 mit Zusammenspiel und Kapitelfilme zusammengeführt. Alle Etappen sind im Spiel abgeschaltet (`src/data/stages.ts`). Zum Entwickeln und Prüfen zeigt `VITE_ETAPPEN=1` nur die Frostkrone, `alle` auch Türen und Jagdbrett; dazu Kapitel an (`?kapitel`).

**Zweig:** Diese Arbeit liegt auf `claude/eclipse-r-kapitel23`, weil ich nur dorthin pushen darf. Für die Kapitelfassung ohne Frostkrone weiter Commit `0b22db37` nehmen, nicht die Zweigspitze.

## Ergebnis
| Punkt | Ergebnis |
|---|---|
| Durchspielen | hoch und quer vollständig über die Touch-Oberfläche, von Reesas Bitte bis zu allen Gesprächen daheim, ohne Programmfehler (Kämpfe verkürzt, Held unverwundbar) |
| Zu zweit | ganzer Lauf mit zwei Browsern über den Spieldienst, ohne Fehler; jeder sieht seinen eigenen Stand |
| Texte | überarbeitet, kein Widerspruch mehr zum Ende und zu Linns Geschichte |
| Filme | Auftakt 24 s nach Reesas Bitte, Abschluss 23 s nach dem ersten Sieg über Edda |
| Einstieg nach Kapitel 5 | fair, auf Wanderer eher leicht: 32 von 32 Läufen gewonnen, je 5 bis 9 Minuten |
| Schalter | aus: keine Spur in 1.330 Textzeilen aller Fenster und Gespräche; nur Etappe 1: keine Tür, keine Jagd |
| Alte Stände | laden; wer das Herz der Eclipse besiegt hat, kann sofort aufbrechen |

Bilder: `frostkrone-auftakt-hoch.jpg`, `frostkrone-abschluss-quer.jpg`, `frostkrone-lauf.jpg`, `frostkrone-zuzweit.jpg`.

## Was dabei gefunden und behoben wurde
1. **Die Reisekarte nannte die Frostkrone „tödlich“.** Wer nur die Kapitelaufträge spielt, hat nach Kapitel 5 Level 20 bis 23, das Gebiet hat Level 27. Die Einschätzung verglich allein diese Zahlen. Mit Kapiteln heißt es jetzt bis acht Level darunter „gewagt“, erst darunter „tödlich“. Das gilt auch für die anderen Gebiete, dort war es genauso irreführend.
2. **Wintersilber war ohne Schalter zu sehen,** als Vorrat im Handbuch („Aus: undefined“) und als Tauschware im Heiligtum, ebenso die Zustände „Kälte“ und „Aufgewärmt“. Behoben.
3. **Türen und Jagdbrett wären mit erschienen,** weil alle drei Schalter an waren. Jetzt lässt sich Etappe 1 allein freigeben.
4. **Reesas Bitte war schwer zu verstehen** („lebt noch als Tote“)**.** Jetzt in drei Schritten: Oben schneit es weiter. Dort holt Edda noch immer jedes Feuer. Zündet die Feuer an und helft ihr.
5. **Widersprüche:** Halvars Tagebuch weiß von Linns Tod, der Tote hat ihn vergessen (jetzt ausgesprochen). Maera erzählt Edda, dass Linn seit dem Ende wieder bei ihrem Vater ist. Die Kreideschrift stammt aus einem früheren Winter, denn Linn kam nie an.
6. **Der Auftakt lud erst nach dem Gespräch.** Er baut jetzt vor, während man noch liest.
7. **Nach Eddas Fall jubelten die Begleiter „Wir haben den Splitter!“,** den es dort nicht gibt. Alle vier haben jetzt eigene Sätze.
8. **Der Sieg über Edda zählte in der Zuflucht als sechstes Kapitel.** Es bleibt bei fünf.
9. **Zwei Tests aus Etappe 2 und 3 schwankten zufällig:** Das Netz des Fischers Peer zitterte wirklich (Figur beruhigt, bitte K sagen). Der Trommlertest verglich acht Figuren mit zufälligem Takt; er verfolgt jetzt eine, die Grenze ist dieselbe.

## Zu zweit über den Spieldienst
`node e2e/frostkrone-zuzweit.mjs [--shots ordner]`, zwei Browser (quer und hoch), 13 Minuten. Der Laufbot im Dienst führt beide Helden und hält sie am Leben; alles andere läuft wie im Spiel über das Netz.

| Geprüft | Ergebnis |
|---|---|
| Zuflucht: Astra steht nach Kapitel 5, Boreas hat Edda schon besiegt | nur Astra soll zu Reesa, nur sie sieht den Auftakt; Boreas läuft derweil weiter |
| Astra bricht allein auf, ein Eisschloss und zwei Feuer; Boreas kommt mitten hinein | beide sehen „1/2“, die Feuer brennen weiter, Kälte und Zähler bleiben |
| Halvar und Edda mit allen Phasen | auf beiden Geräten zu sehen; „Erster Sieg“ nur bei Astra |
| Heimkehr | beide sehen den Abschluss; Reesa und Maera erzählen nur Astra davon |
| Boreas als Gast aus Kapitel 2 | behält Nacht, Karte und Gespräche seines Kapitels, sieht keinen Abschlussfilm; bei Astra bleibt es Tag |

Dabei gefunden und behoben, jeweils mit Test:
1. **Beim Dazukommen gingen alle Feuer aus.** Der Umzug auf den Server kannte Feuerschalen, Kälte, Feuerzähler, den Frieden mit dem Hunderudel und die fünf Ereignisse nicht.
2. **Gäste erfuhren das Ende zu früh.** Wer Edda vor dem Herz der Eclipse besiegte, hörte Gespräche über Karhaz’ Ende und sah den Morgen danach. Beides kommt jetzt erst nach dem Herz.
3. **Der Klangtest hing am Zufall.** Fielen seine vier Helden früh, war es zu still zum Messen. Er richtet sie jetzt auf; die Grenzen sind dieselben, die Kämpfe nachweislich nicht härter geworden.

Nicht geprüft: Türen und Jagd (Etappen 2 und 3) beim Umzug auf den Server. Was dort im Lauf gemerkt wird (befreite Orte, Spuren, Aufträge), geht nach dem Lesen des Codes noch verloren; das muss J vor deren Freigabe ergänzen.

## Schwierigkeit und Dauer
Laufbot mit echter Beute, ganze Karte, Grad Wanderer, `e2e/schwierigkeit.mjs … --stand k20 --gruppe 1,2,3,4`. Der Bot sucht jetzt Feuerschalen auf und zündet sie gegen Eddas Lied an; ohne das waren die Werte zu schlecht.

| Helden | Level | Siege | Minuten bis zum Sieg |
|---|---:|---:|---:|
| 1 mit Begleiter | 23 | 8 von 8 | 6 bis 9 |
| 2 | 23 | 8 von 8 | 6 bis 8 |
| 3 | 23 | 8 von 8 | 5 bis 7 |
| 4 | 23 | 8 von 8 | 6 bis 7 |
| 1 mit Begleiter | 20 | 16 von 16 | 7 bis 12 |
| 2 | 20 | 8 von 8 | 9 bis 11 |
| 3 | 20 | 8 von 8 | 7 bis 10 |
| 4 | 20 | 7 von 8 | 7 bis 8 |
| 1 mit Begleiter | 17 | 8 von 8 | 9 bis 14 |
| 2 | 17 | 6 von 8 | 10 bis 12 |
| 1 mit Begleiter | 13 | 2 von 8 | 11 bis 17 |
| 2 | 13 | 2 von 8 | 14 |

Level 23 ist der genaueste Einstieg (`--stand nach5`): Helden, die im Modell `tests/meta.passage.ts` alle Kapitelaufträge gespielt haben, mit der Beute daraus. Die Zeilen mit 20, 17 und 13 zeigen, wie viel Luft nach unten bleibt. Menschen brauchen länger und machen mehr Fehler als der Bot. An den Werten der Gegner habe ich nichts geändert; wer mehr will, wählt Veteran oder Albtraum (nicht gemessen).

## Filme
Drehbuch und Bilder: `docs/FROSTKRONE.md`, Abschnitt Filme. Höchstens 183.000 Dreiecke und 81 Aufrufe in den Filmen, auch zu viert (Anfangsfilm: 204.000 und 116). Den Auftakt sieht, wer mit Reesa spricht; den Abschluss sehen alle. Überspringen geht wie bei den Kapitelfilmen.

## Prüfwerkzeuge
- `e2e/frostkrone.mjs`: spielt alles über die Touch-Oberfläche, von Reesas Bitte bis zu ihrem Dank.
- `e2e/etappen.mjs`: vergleicht die Texte aller Fenster mit Schaltern aus, nur Etappe 1, alle an.
- `tests/stages.frost.test.ts`, `tests/stages.off.test.ts`: Schalter und alte Stände.

## Fehlende Klänge
Es klingen vorerst vorhandene Dateien (`src/audio/standIns.ts`). Eigene Aufnahmen fehlen für:
- Musik: Gebiet (Ruhe, Kampf), Edda, Halvar
- Umgebung: Wind über Schnee, knackendes Eis, ferner Gesang; Schneesturm (Aufziehen, Schleife, Ende)
- Laute: Edda und Halvar (müde, streng, traurig), Auftritt, Phasen, Treffer, Fall
- Gegner: Schlittenhund, Schneegräber, Frostweberin, Wärmedieb, Eisriese
- Schritte auf Schnee und Eis; Feuerschale an, aus, Brennen
- Filme: eigene Musik für Auftakt und Abschluss, Schlittenglocken, erlöschendes Feuer

## Offen
- `vision_morning` (aus Kapitel 5) sagt auch ohne Etappe 1: „Nur oben auf dem Pass liegt noch Schnee.“ Das passt als Vorgriff, verspricht aber einen Ort, den es ohne Schalter nicht gibt.
- Auf echten Handys nicht geprüft, nur im Browser mit Softwaregrafik; Ladezeit und Bildrate sind deshalb nicht belegt.

## Vorschlag für die Patchnotes
Ohne die Geschichte zu verraten, je höchstens 95 Zeichen:
- Neues Gebiet nach dem Ende der Geschichte: die Frostkrone, eine Burg hoch oben im Schnee.
- Dort ist es eiskalt: Lauft von Feuer zu Feuer. Wer sich aufwärmt, schlägt härter zu.
- Zwei neue Bosse, sieben neue Gegner und fünf neue Ereignisse warten auf euch.
- Neu: Waffen und Rüstungen aus Eis und Pelz, dazu ein Werkzeug, das Wärme spendet.
- Reesa am Portal erzählt euch, was dort oben los ist. Freunde können jederzeit dazukommen.
