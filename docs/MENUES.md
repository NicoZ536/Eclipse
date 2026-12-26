# Spielmenüs: Bestand, Bausteine, Bildideen

Gilt für Gepäck, Charakter, Karte, Rast und die Stationen der Zuflucht. Aussehen nach `GRAFIKSTIL.md`, Texte nach `SCHREIBSTIL.md`. Regeln und Preise stehen hier nicht: Menüs zeigen sie nur.

## Was am Bestand stört
Grundlage: alle Fenster in 393 × 660, 852 × 393 und 1440 × 900 mit 60 Stücken im Gepäck (`node src/ui/dev/panels.mjs <ordner>`).
1. **Gegenstände sehen gleich aus.** Je Platz gibt es ein einziges Strichzeichen; zehn Stiefel sind zehnmal derselbe orange Stiefel. Name, Prägung und Güte erfährt man erst nach dem Antippen.
2. **„Lohnt es sich?“ kostet einen Tipp je Stück.** Der Pfeil sagt nur ja. Wie viel, und ob Schaden oder Zähigkeit, steht erst im Blatt.
3. **Alle Stationen sind dasselbe Fenster:** Liste oben, Kasten unten. Schmiede, Archiv, Händler und Trainingsplatz unterscheiden sich nur im Text. Nur Reisekarte und Seelenlichter haben ein eigenes Bild.
4. **Zwei kleine Rollbereiche übereinander.** Hochkant bleiben je Hälfte rund 250 Punkte: Prägungen, Fähigkeiten und Kosten sind fast immer angeschnitten.
5. **Oben liegt, was der Daumen braucht:** Reiter, Schließen, Filter. Zwischen Gepäck und Charakter wechselt nur ein kleines Zeichen neben dem Kreuz.
6. **Leere am falschen Ort.** „Verkaufen“ zeigt ohne Auswahl ein halbes Bild Händler, während die Ware auf drei Reihen schrumpft.

## Gemeinsame Bausteine
- **Rahmen** (`frame`, `.framed`): Am Rechner und quer stehen die Reiter im Kopf. Hochkant liegen Reiter und Schließen als Leiste am unteren Rand, jede Fläche mindestens 48 Punkte hoch.
- **Heldenbuch** (`hero/nav.ts`): Gepäck, Werte, Fähigkeiten, Talente und Ziele sind fünf Reiter eines Buchs. Ein Tipp wechselt, ohne zu schließen.
- **Ausrüstungsbilder** (`panels/wares`): 41 kolorierte Stiche in je drei Güteklassen. Höhere Güte fügt Formen hinzu, nicht nur Gold. Jedes Bild entsteht einmal und wird von allen Zellen geteilt.
- **Held** (`hero/still.ts`, `render/still.ts`): das echte Modell als Standbild. Der Renderer zeichnet es einmal in einem freien Augenblick, danach ist es ein gewöhnliches Bild; neu entsteht es nur, wenn sich das Aussehen ändert (jedes sichtbar getragene Teil, Rang von Brust und Waffe, Farbe). Bis es da ist oder falls es ausbleibt, steht der gestochene Held. Ansehen: `node src/render/dev/still.mjs <ordner>`.
- **Zelle:** Bild; Grund und Rangzeichen für die Seltenheit; am linken Rand die Art jeder Prägung; im Fuß die Veränderung von Schaden und Zähigkeit in Prozent. Grün hinterlegt heißt: stärker als das Angelegte. Farbe steht nie allein, immer mit Zeichen oder Zahl.
- **Siegel:** Prägungen tragen ein rundes Siegel mit Art und Stufe und stehen vor den Zahlenwerten.
- **Einzelblatt:** hochkant ein Bodenblatt mit Bild, Urteil, Siegeln und Tasten; der Griff zieht alle Werte auf. Quer nimmt es den Platz der Figur ein. Am Rechner ist es die dritte Spalte.
- **Bühne** (für die Stationen): oben oder links das Bild der Station, das auf jede Handlung antwortet; darunter eine durchgehende Liste; die Handlungsleiste mit Kosten und Ergebnis steht immer fest unten. Nie zwei Rollbereiche übereinander.
- **Umsetzung der Bühne** (`panels/stations/stage.ts`, Stile `styles/stations.css`): Eine Station nennt je Reiter Liste, Blatt und Vorauswahl; Aufteilung, Griff, Schließen, Ausbau und Hüter kommen von dort. Bilder zeichnet `stations/art` mit demselben Stichel wie die Ausrüstung.
- **Bildnisse** (`panels/stations/portraits`): Hüter, Begleiter, Gegner und Bosse sind die Figuren des Spiels, freigestellt gezeichnet von `node src/ui/dev/portraits.mjs [kennungen]`. Nach neuen oder geänderten Figuren einmal laufen lassen; bis dahin steht dort das Zeichen der Art.
- **Rückmeldung:** höchstens 0,4 s, nur Bewegung und Deckkraft, dazu ein vorhandener Klang. „Weniger Bewegung“ schaltet sie ab. Nichts läuft dauernd.
- **Schutz:** Gesperrtes ist nie wählbar. Ab Selten, bei Stärkerem und bei mehreren Stücken wird gefragt, und die Frage nennt Ertrag und Wertvolles beim Namen.

## Ein Muster für alle Häuser
Maßstab: Wer ein Haus zum ersten Mal betritt, sieht in wenigen Sekunden, was er hier tun kann, was es bringt, was es kostet und was sich gerade lohnt. Bestandsaufnahme und Messwerte: [befunde/menues-intuitiv.md](befunde/menues-intuitiv.md), nachmessen mit `node e2e/einfach.mjs`.

1. **Startseite statt Reiter** (`stations/stage.ts`, Reihenfolge und Empfehlung in `stations/home.ts`). Oben ein Satz in Alltagssprache (`purpose`), darunter große Karten: Tätigkeit, was sie bringt, was gerade ansteht. Nachschlagen (`minor`) liegt als kleine Karte darunter. Jede Karte behält ihren Platz.
2. **Höchstens eine Empfehlung.** Golden umrandet und mit „Lohnt sich gerade“: ein bezahlbarer Ausbau, sonst die erste Karte, an der etwas bezahlbar oder besser ist (`good`). Die Karte nennt Sache und Preis, und wer ihr folgt, findet das Naheliegende schon gewählt (`take` oder `first`).
3. **Eine Haupthandlung je Ansicht**, immer unten rechts im Blatt, mit Verb, der Preis links daneben in Worten (`actBar`).
4. **Vorher → nachher** steht vor der Handlung, das Wichtigste als Satz („Du machst damit 1 % mehr Schaden“). Der Rest liegt unter „Mehr dazu“.
5. **Geht etwas nicht, steht über dem Knopf, was fehlt und woher es kommt** (`buildings/lack.ts`): „Dir fehlen noch 2 Gezeitenperlen. Gezeitenperlen gibt es im Versunkenen Heiligtum.“ Fehlt eine Ausbaustufe, führt der Knopf selbst zum Ausbau (`way`).
6. **Gesperrtes** steht gesammelt in einer Zeile („Kommt später dazu: …“), nicht als graue Liste.
7. **Zurück** geht immer genau einen Schritt (hochkant unten, sonst oben links, dazu Escape und B), das Kreuz verlässt das Haus.
8. **Ausbauen** ist überall eine Karte mit derselben Ansicht: jetzt, danach, was du brauchst.
9. **Hinweise beim ersten Besuch:** einmal für alle Häuser auf der ersten Startseite, dazu höchstens einer je Bereich (`hint`). Gemerkt in `settings.seenHints` als `tip_at_home` und `tip_at_<haus>_<bereich>`; „Hinweise anzeigen“ schaltet sie ab.

Abweichung: Das Portal öffnet weiter gleich mit der Karte. Dort ist die Karte selbst die Auswahl, und Aufbrechen ist der häufigste Handgriff im Spiel.
Zweite Abweichung: Der Altar der vier Wege öffnet ohne Startseite. Man kann dort nur eines tun, die vier Klassen sind selbst die Karten.

| Einheitlich | statt |
|---|---|
| Verstärken (Gegenstand, Segen des Heiligtums) · Ausbauen (Haus, Boot) | Entzünden, Einbauen, Verbessern |
| Eigenschaft ersetzen | Umschmieden |
| Schutz | Zähigkeit |

## Eine Bildidee je Fenster
| Fenster | Bild und Bedienung |
|---|---|
| **Gepäck** | Der Held zwischen seinen zehn Plätzen, darunter Fächer je Platz. Obenauf liegt „Stärker als angelegt“ mit „Alles anlegen“. Stücke fliegen an ihren Platz, Zerlegtes zerfällt. |
| **Schmiede** | Ein Amboss vor der Esse, darauf das gewählte Stück in groß. Je Schmiedestufe glüht eine Kerbe. Beim Verstärken fällt der Hammer, das Stück blitzt auf, die Werte springen um. Ersetzen legt nur die gewählte Eigenschaft ins Feuer, Zerlegen wirft die Auswahl in den Tiegel. |
| **Charakter** | Werte als vier Säulen, die mit jedem Punkt wachsen; daneben steht vorher, was der Punkt bringt. |
| **Talente** | Drei Sternbilder in Gestalt ihres Baums (Schild, Faust, Riss). Gelernte Sterne leuchten, Linien zeigen den Weg. Das Blatt nennt jetzige und nächste Wirkung nebeneinander. |
| **Händler** | Corvins Auslage: Tuch, Haken und Borde, jedes Angebot hängt oder liegt als Ware da, mit Preisschild. Verkauft wird, indem Stücke in die Waagschale wandern; das Gold gegenüber wächst mit. |
| **Portal** | Die Reisekarte füllt das Fenster: nächtliches Meer, darauf fünf Gebiete. Offene sind ausgemalt, verschlossene bleiben eine blasse Zeichnung hinter Wolken. Der Weg zum gewählten Gebiet zeichnet sich ein, die Splittersonne zeigt, wie weit man ist. Das Blatt nennt Lage und Schwierigkeit oder, mit Kapiteln, Etappe, Hauptauftrag und Aufträge; „Aufbrechen“ liegt am Daumen. Hochkant steigt die Karte von der Letzten Glut zur Zitadelle auf und lässt sich hinter dem Blatt verschieben. Platz für Freunde und Einladungen: ein weiterer Reiter in `portal.ts` neben der Reisekarte. |
| **Archiv** | Ein Regal mit fünf Borden statt fünf gleicher Listen. Lehren sind Buchrücken, Bestien Tafeln eines Bestiariums, Schriften Blätter. Ein Tipp schlägt das Buch auf. |
| **Heiligtum** | Ein Kirchenfenster: Jedes Seelenlicht ist eine Scheibe. Entzünden füllt sie mit Farbe, jeder Rang macht sie heller. Der Tausch wird zur Opferschale mit zwei Seiten. |
| **Trainingsplatz** | Die Begleiter stehen als gestochene Figuren in einer Reihe. Wer mitkommt, tritt vor. Der Übungskampf zeigt die Puppe und die letzten Ergebnisse. |
| **Altar der vier Wege** | Vier Karten mit den Gesichtern der Klassen. Ein Tipp zeigt den eigenen Helden sofort in der anderen Klasse. Daneben steht in ganzen Sätzen, was bleibt, was ins Gepäck wandert, was man danach trägt und welche Punkte frei sind; unten Preis und „Wechseln“. |
| **Karte** | Volle Fläche. Auftrag und Legende liegen als Zettel am Rand und lassen sich wegklappen; am Telefon ist die Legende anfangs zu. Beim Öffnen liegt alles Bekannte samt Ziel neben oder unter dem Zettel. |
| **Rast** | Ein Lagerfeuer in der Mitte, die Wege als große Tafeln darum, „Weiter“ am Daumen. Vorräte und Ziele rücken auf ein eigenes Blatt. |

| **Wegweiser** | Ein aufgeschlagenes Buch auf hellem Papier: Lesezeichen, je Kapitel ein Kopfbild mit der Person, die davon erzählt, unten weiterblättern. |

Einstellungen bekommen nur den Rahmen.

## Reihenfolge
Rahmen und Gepäck, Schmiede, Charakter und Talente, Händler, Portal, Archiv, Heiligtum, Trainingsplatz, Karte, Rast. Je Fenster ein Commit; alte Klassen gehen mit dem alten Fenster. Gepäck, Schmiede, Charakter und Talente, Händler, Archiv, Heiligtum, Trainingsplatz, Rast, Wegweiser, Portal und Karte sind fertig; `node e2e/stationen.mjs` spielt sie in drei Größen durch.

## Neue Gegner im Bestiarium
Ein Gegner erscheint von selbst, sobald ihn ein Gebiet in `src/data/regions.ts` nennt, gleich in welcher Liste. Mit Bossangabe steht er bei den Bossen, mit einer unbekannten Rolle bei den Zwischengegnern. Sein Bildnis zeichnet `node src/ui/dev/portraits.mjs <kennung>`.

## Neues Motiv hinzufügen
Jede Grundform aus `src/data/items/bases.ts` heißt `<motiv>_<güte>`, zum Beispiel `w_hammer_2`. Ein Motiv gilt für alle drei Güteklassen. Grundformen mit Bauplan (`look`, siehe `docs/BEUTE.md`) brauchen keins: `motif()` leitet ihr Bild aus dem Bauplan ab.
1. In `src/ui/panels/wares/draw.ts` unter Waffen, Nebenhand, Rüstung oder Schmuck eintragen. `t` ist die Güte 0 bis 2, `p` der Stichel, das Blatt misst 96 × 96, das Licht kommt von links oben:
   ```ts
   w_spear: (p, t) => {
     p.part(bar(46, 50, 20, 100, 40), WOOD, 2);                                    // Schaft, um 40° gedreht
     p.part(turn('M48 -4L58 16L48 30L38 16Z', 40), pick(t, IRON, STEEL, SILVER), 4); // Blatt: je Güte ein Stoff
     if (t) p.line(turn('M48 0L48 26', 40), 1.4);                                  // höhere Güte bekommt neue Formen
     if (t > 1) p.gem(...at(48, 34, 40), 4, TEAL[0]);
   },
   ```
2. Wirkt das Stück klein im Blatt, in `CLOSE` einen engeren Ausschnitt nennen.
3. `npx vitest run tests/ui.bag.test.ts` nennt fehlende Motive je `baseId` und Motive ohne Grundform.

Mehr ist nicht nötig: Zellen, Blatt, Schmiede und Händler finden das Bild über die `baseId`. Fehlt es, steht dort das gestochene Zeichen des Platzes in der Farbe der Seltenheit.

## Schmiede
- `panels/smithy.ts` baut die vier Bereiche auf der Bühne der Stationen. Das Blatt ist immer offen (`fixed`), sein Kopf ist die Szene aus `panels/forge/stage.ts`.
- `forge/scene.ts` zeichnet Esse, Amboss und Tiegel als Grafik, `forge/stage.ts` legt Stück, Kerben und Funken darüber. `strike`, `blaze` und `melt` laufen erst nach dem Neuaufbau, sonst wären sie sofort zu Ende. Mit „Weniger Bewegung“ bleiben sie aus.
- `forge/gain.ts` sagt vorher, was danach gilt: Werte der nächsten Stufe, mögliche Ergebnisse beim Ersetzen, mögliche Formen beim Herstellen. Es nutzt dieselben Listen, aus denen gewürfelt wird (`basePool`, `affixRange`, `traitRange`); `tests/ui.forge.test.ts` hält beides zusammen.

## Charakter und Talente
- **Werte** (`panels/hero/attributes.ts`, `pillars.ts`, `styles/hero.css`): Je Attribut eine Säule, gemessen an der höchsten. Der Stein ist das Eigene, der bronzene Aufsatz kommt aus der Ausrüstung. `pointGain` rechnet die Werteliste einmal mit den gewählten Punkten und nennt nur, was sich ändert.
- **Talente** (`talents.ts`, `figures.ts`): Hinter jedem Baum steht seine Figur, eine je Spezialisierung. Sie wird mit jedem Punkt heller. Zum gewählten Stern leuchtet der Weg. Eine neue Spezialisierung braucht einen Eintrag in `OF`, sonst steht dort ein schlichter Stern; `tests/ui.pillars.test.ts` meldet das.

## Tippflächen und große Schrift

Jeder Knopf misst auf jedem Gerät mindestens 44 px, das steht in den Grundregeln (`base.css`). Enge regeln die Fenster nach ihrer eigenen Breite und Höhe (`@container kopf`, `buehne`, `blatt`, `strip`), nicht nach der des Bildschirms: Nur so zählt die eingestellte Schrift mit. Stand und Bilder: [befunde/menues-rest.md](befunde/menues-rest.md).
