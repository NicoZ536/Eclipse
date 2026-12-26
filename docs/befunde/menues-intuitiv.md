# Menüs verständlicher machen: Bestandsaufnahme

Anlass: „Mach die Menüs intuitiver, weil aktuell wirkt das alles sehr kompliziert, also vor allem von den Gebäuden und so.“

## So wurde gemessen
`node e2e/einfach.mjs <ordner>` öffnet jedes Fenster im laufenden Spiel mit echten Tipps (hoch 393 × 852, quer 852 × 393, je mit Kerbe) oder Maus und Tasten (PC 1440 × 900), auf drei Spielständen:
- **frisch:** Level 2, 140 Gold, fünf Fundstücke, nichts ausgebaut
- **mittel:** Level 14, Gebäude auf Stufe 1, 24 Gegenstände, drei Gebiete offen
- **weit:** Level 30, Gebäude auf Stufe 2 bis 3, 60 Gegenstände, Jagdbrett und Hafen offen

Gezählt wird nur, was wirklich im Bild steht (mindestens zur Hälfte sichtbar). „Fachwörter“ sind verschiedene Wörter aus einer festen Liste im Werkzeug (Prägung, Zähigkeit, Umschmieden, Tiegel, Synergie, Seelenlicht …). „Tipps“ zählt vom offenen Fenster bis zur ersten möglichen Haupthandlung, diese mitgezählt; „–“ heißt: Unter den ersten drei Einträgen war keine, oder es gibt keine.

Die Ansichten der Reiter wurden immer durch Antippen erreicht. Schmiede ging über den Knopf in der Welt auf, bei den übrigen stand im ersten Durchgang auf dem Telefon ein Bewohner näher; dort öffnete das Werkzeug das Fenster selbst. An den Zahlen ändert das nichts.

## Zahlen vorher
Je Zelle: Bedienelemente / Zahlen / Fachwörter / Tipps.

**Telefon hoch**

| Ansicht | frisch | mittel | weit |
|---|---|---|---|
| Schmiede | 15 / 11 / 4 / 1 | 37 / 20 / 4 / 1 | 37 / 24 / 4 / 1 |
| – Umschmieden | 13 / 9 / 4 / – | 20 / 27 / 4 / 1 | 21 / 31 / 4 / 1 |
| – Herstellen | 26 / 10 / 6 / 1 | 25 / 14 / 6 / – | 29 / 13 / 8 / 1 |
| – Zerlegen | 16 / 4 / 4 / 2 | 37 / 6 / 4 / 2 | 43 / 6 / 4 / 2 |
| Händler | 10 / 16 / 2 / 2 | 12 / 22 / 2 / 2 | 12 / 22 / 2 / 2 |
| – Verkaufen | 14 / 14 / 1 / 2 | 23 / 30 / 1 / 2 | 23 / 30 / 1 / 2 |
| Trainingsplatz | 10 / 2 / 1 / 2 | 10 / 2 / 1 / 2 | 10 / 2 / 1 / 2 |
| – Übung | 10 / 9 / 3 / – | 10 / 9 / 3 / – | 10 / 9 / 3 / – |
| Archiv | 16 / 8 / 6 / – | 16 / 6 / 6 / – | 16 / 5 / 5 / – |
| – Synergien | 20 / 2 / 5 / – | 20 / 3 / 5 / – | 20 / 3 / 4 / – |
| – Bestien | 17 / 6 / 5 / – | 17 / 7 / 5 / – | 17 / 7 / 4 / – |
| Heiligtum | 18 / 22 / 1 / – | 18 / 25 / 1 / 2 | 18 / 25 / 2 / 2 |
| – Tausch | 18 / 14 / 2 / 1 | 22 / 19 / 2 / 1 | 22 / 18 / 3 / 1 |
| Portal | 12 / 7 / 1 / 1 | 14 / 7 / 1 / 1 | 15 / 7 / 0 / 1 |
| Jagdbrett | – | – | 15 / 4 / 1 / 2 |
| – Aufträge | – | – | 12 / 2 / 1 / 2 |
| Hafen | – | – | 8 / 7 / 1 / 2 |
| Gepäck | 30 / 19 / 2 / 2 | 35 / 38 / 2 / 2 | 36 / 42 / 2 / 2 |
| Charakter | 18 / 27 / 4 / – | 18 / 26 / 4 / – | 18 / 28 / 4 / – |
| – Fähigkeiten | 28 / 27 / 3 / – | 28 / 22 / 3 / – | 30 / 26 / 3 / – |
| – Talente | 20 / 26 / 1 / 2 | 20 / 27 / 1 / 2 | 20 / 27 / 1 / 2 |
| Rast | 11 / 4 / 0 / 1 | 11 / 4 / 0 / 1 | 11 / 2 / 0 / 1 |

**Telefon quer**

| Ansicht | frisch | mittel | weit |
|---|---|---|---|
| Schmiede | 14 / 15 / 4 / 1 | 39 / 24 / 4 / 1 | 39 / 28 / 4 / 1 |
| – Umschmieden | 12 / 10 / 5 / – | 41 / 25 / 4 / 1 | 41 / 25 / 4 / 1 |
| – Herstellen | 25 / 11 / 6 / 1 | 25 / 14 / 6 / – | 25 / 14 / 8 / 1 |
| – Zerlegen | 16 / 4 / 4 / 2 | 37 / 6 / 4 / 2 | 48 / 6 / 4 / 2 |
| Händler | 9 / 13 / 2 / – | 9 / 13 / 2 / 2 | 9 / 13 / 2 / 2 |
| – Verkaufen | 14 / 14 / 1 / 2 | 26 / 26 / 1 / 2 | 26 / 26 / 1 / 2 |
| Trainingsplatz | 10 / 2 / 1 / 2 | 10 / 2 / 1 / 2 | 10 / 2 / 1 / 2 |
| – Übung | 10 / 5 / 1 / – | 10 / 5 / 1 / – | 10 / 5 / 1 / – |
| Archiv | 15 / 7 / 4 / – | 15 / 5 / 4 / – | 15 / 5 / 4 / – |
| – Synergien | 17 / 2 / 4 / – | 17 / 3 / 4 / – | 17 / 3 / 4 / – |
| – Bestien | 14 / 6 / 4 / – | 14 / 7 / 4 / – | 14 / 7 / 4 / – |
| Heiligtum | 18 / 22 / 2 / – | 18 / 23 / 2 / 2 | 18 / 23 / 1 / 2 |
| – Tausch | 17 / 12 / 2 / 1 | 21 / 17 / 2 / 1 | 21 / 17 / 2 / 1 |
| Portal | 10 / 5 / 1 / 1 | 11 / 7 / 1 / 1 | 16 / 6 / 0 / 1 |
| Jagdbrett | – | – | 13 / 4 / 1 / 2 |
| – Aufträge | – | – | 9 / 2 / 1 / 2 |
| Hafen | – | – | 6 / 5 / 1 / 2 |
| Gepäck | 29 / 17 / 2 / 2 | 30 / 25 / 2 / 2 | 31 / 33 / 2 / 2 |
| Charakter | 18 / 28 / 4 / – | 18 / 25 / 4 / – | 18 / 28 / 4 / – |
| – Fähigkeiten | 28 / 33 / 5 / – | 28 / 31 / 5 / – | 28 / 36 / 5 / – |
| – Talente | 20 / 26 / 2 / 2 | 20 / 26 / 2 / 2 | 20 / 26 / 2 / 2 |
| Rast | 11 / 4 / 0 / 1 | 11 / 4 / 0 / 1 | 11 / 2 / 0 / 1 |

**PC**

| Ansicht | frisch | mittel | weit |
|---|---|---|---|
| Schmiede | 14 / 23 / 5 / 1 | 42 / 48 / 6 / 1 | 66 / 40 / 5 / 1 |
| – Umschmieden | 12 / 33 / 7 / – | 42 / 41 / 5 / 1 | 70 / 34 / 4 / 1 |
| – Herstellen | 25 / 19 / 6 / 1 | 25 / 28 / 6 / – | 28 / 18 / 8 / 1 |
| – Zerlegen | 16 / 12 / 5 / 2 | 37 / 20 / 5 / 2 | 72 / 10 / 4 / 2 |
| Händler | 11 / 51 / 8 / 2 | 13 / 60 / 6 / 1 | 15 / 67 / 6 / 1 |
| – Verkaufen | 14 / 22 / 1 / 2 | 35 / 67 / 1 / 2 | 36 / 72 / 1 / 2 |
| Trainingsplatz | 11 / 9 / 1 / 2 | 11 / 14 / 1 / 2 | 11 / 16 / 1 / 2 |
| – Übung | 10 / 16 / 6 / – | 10 / 21 / 6 / – | 10 / 23 / 6 / – |
| Archiv | 19 / 26 / 6 / – | 19 / 34 / 8 / 1 | 19 / 35 / 9 / 1 |
| – Synergien | 20 / 17 / 6 / – | 20 / 23 / 7 / – | 20 / 22 / 6 / – |
| – Bestien | 17 / 18 / 6 / – | 17 / 24 / 7 / – | 17 / 23 / 6 / – |
| Heiligtum | 19 / 38 / 5 / – | 19 / 42 / 6 / 1 | 19 / 48 / 6 / 1 |
| – Tausch | 18 / 22 / 3 / 1 | 22 / 29 / 3 / 1 | 34 / 42 / 4 / 1 |
| Portal | 12 / 19 / 1 / 1 | 12 / 28 / 1 / 1 | 16 / 24 / 0 / 1 |
| Jagdbrett | – | – | 16 / 8 / 2 / 1 |
| – Aufträge | – | – | 15 / 5 / 1 / 1 |
| Hafen | – | – | 9 / 17 / 1 / 1 |
| Gepäck | 44 / 29 / 5 / 2 | 50 / 59 / 7 / 2 | 49 / 71 / 6 / 2 |
| Charakter | 18 / 50 / 5 / – | 18 / 49 / 5 / – | 18 / 53 / 5 / – |
| – Fähigkeiten | 32 / 38 / 6 / – | 32 / 33 / 6 / – | 34 / 37 / 6 / – |
| – Talente | 37 / 64 / 2 / 2 | 37 / 64 / 2 / 2 | 37 / 64 / 2 / 2 |
| Rast | 9 / 18 / 0 / 1 | 9 / 19 / 2 / 1 | 9 / 19 / 2 / 1 |

## Was verwirrt, nach Schwere

### Schwer: Man weiß nicht, was man hier tun soll
1. **Kein Gebäude sagt, wofür es da ist.** Beim Öffnen steht sofort die volle Werkstatt da. In der Schmiede sind es auf mittlerem Stand 37 Bedienelemente auf einmal, der Schmied und sein Satz sind auf dem Telefon in vier von fünf Reitern nicht einmal zu sehen. Auskunft gibt nur ein zufälliger Spruch („Heute zum Freundschaftspreis!“).
2. **Drei bis sechs Reiter mit Wörtern, die man erst lernen muss.** Verstärken, Umschmieden, Herstellen, Zerlegen, Ausbau; Lehren, Schriften, Geschichte, Synergien, Bestien, Ausbau; Lichter, Tausch, Ausbau. Alle sind gleich groß und gleich wichtig, auch wenn einer noch gar nicht geht.
3. **Die Haupthandlung fehlt oder wechselt den Ort.** Händler, Trainingsplatz, Archiv, Heiligtum, Jagdbrett und Hafen zeigen beim Öffnen keine; sie erscheint erst nach einem Tipp auf eine Ware, ein Buch oder eine Glasscheibe, und nichts sagt, dass man tippen soll. Im Archiv führte keines der ersten drei Bücher zu einer Handlung, auf dem Telefon auf keinem Spielstand.
4. **Nichts wird empfohlen.** Die kleine Zahl am Reiter (6, 9) und der grüne Pfeil sagen nicht, was sie bedeuten. Was sich gerade lohnt, muss man selbst suchen.

### Schwer: Es geht nicht, und niemand sagt, warum
5. **Graue Knöpfe ohne Ausweg.** „Ausbauen“ ist grau, die Kosten sind rötlich, ein Grund steht nicht da. „Es fehlt: 2 Gezeitenperlen“ sagt nicht, wo es sie gibt. „Benötigt Schmiede Stufe 1“ sagt nicht, wie man dorthin kommt.
6. **Ein ganzer Reiter, der nicht geht.** Umschmieden zeigt auf frischem Stand alles, der Knopf bleibt grau.
7. **Gesperrtes füllt das Bild.** Archiv: neun bis elf dunkle Bücher neben vier hellen. Heiligtum: drei Gelübde in der Mitte, alle mit Schloss. Jagdbrett: „Noch leer“, viermal „?“. Können: sieben graue Spezialgegenstände untereinander.

### Mittel: Man versteht nicht, was es bringt
8. **Prozente ohne Bezug.** „+1 % Schaden, +0,2 % Zähigkeit“ liest niemand als Fortschritt. Die greifbaren Zahlen stehen darunter, erst nach „Alles zeigen“.
9. **Drei Wörter für dasselbe.** Besser machen heißt Verstärken (Schmiede, Heiligtum), Entzünden (Heiligtum), Ausbauen (Gebäude), Einbauen (Hafen). „Zähigkeit“ steht neben „Leben“ und „Rüstung“, ohne Erklärung. „Stufe“, „Rang“, „+2“ und Kerben nebeneinander.
10. **Kosten als „327 / 1850“.** Was davon der Preis ist, erklärt nur ein Hinweis beim Schweben.
11. **Wortlose Zeichen.** Am Heiligtum stehen auf dem Telefon neun Symbole mit „0/5“ ohne Namen. An der Waage tragen die Knöpfe zur Seltenheit nur Rauten.

### Mittel: Sieht antippbar aus und ist es nicht, oder umgekehrt
12. Die Säulen der Werte, das Fachwerk der Glasfenster, die Buchrücken und die Begleiter im Hof sind antippbar, sehen aber aus wie ein Bild. Die Kästen mit Lektionen auf dem Übungsplatz sehen aus wie Knöpfe und sind keine.
13. Der Griff „Alles zeigen“ ist klein und blass; darunter liegt das Wichtigste.

### Leicht: Gleiches ist nicht gleich
14. „Ausbau“ ist am Telefon ein Reiter, am Rechner eine Spalte, am Portal ein Streifen unten, am Hafen eine Liste. Der Knopf war am Rechner nie hervorgehoben.
15. Seltenheiten wählt man in der Schmiede über Wörter, beim Händler über Rauten.
16. Der Hafen öffnet mit Tastatur und Controller unter einer aufgeklappten Vorratsliste, weil sie den ersten Fokus bekommt.
17. Schließen ist hochkant unten rechts, im Blatt oben rechts; zwei Kreuze stehen gleichzeitig im Bild.

## Reihenfolge des Umbaus
Nach Bedienelementen, Fachwörtern, Reitern und fehlender Haupthandlung zusammen: **Schmiede, Archiv, Heiligtum, Händler, Trainingsplatz, Jagdbrett, Hafen, Portal**, danach Gepäck und Charakter.
