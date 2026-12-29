# Filme Paket Z1: `b_woods`, `h_kater`, `b_valtheris`

Alle drei Filme sind gebaut, abgenommen und in `src/film/live.ts` freigegeben.

| Film | Länge | Einstellungen | Inhalt |
|---|---|---|---|
| `b_woods` | 27,1 s | 5 | Der Hirsch führt die Tiere durch den Wald. Die Sonne zerbricht, der Splitter schlägt in einen Baumstumpf, die Tiere fliehen. Soldaten mit Fackeln kommen, der Hirsch verschluckt den Splitter. Das Licht bricht durch die Rippen, er bäumt sich auf und steht verändert da, die Soldaten laufen davon. |
| `h_kater` | 34 s | 5 | Nacht im Hof, ohne Worte. Kuschel holt sich bei Corvin ein Stück Wurst, Gizmo sitzt auf Ysoldes Buch. Kuschel bringt die Wurst zu Gizmo auf die Decke, Corvin deckt beide zu. |
| `b_valtheris` | 27,8 s | 5 | Die Leute fliehen durch das Königstor, der Hauptmann winkt sie durch, kniet vor dem letzten Kind und schickt es los. Das Fallgitter schlägt zu, das Kind sieht ihm durch die Stäbe nach. Er drückt den Splitter an die Brust und schwört. Schnitt auf dieselbe Haltung: Staub, dann glimmen Kern und Augen. |

## Entscheidungen

- **Kater:** Der Bau heißt `cast/cats.ts` (`filmCats`, `FilmCat`). Modelle, Farben und Haltungen sind unverändert, ebenso die Laute. Die Decke reicht bis zum Hals, das Feuer brennt rund 5,5 m entfernt, das Holzschild ist nie im Bild. Corvin und Ysolde nehmen alles gelassen hin.
- **Länge:** `h_kater` dauert 34 statt rund 30 s, damit die Kater sich nicht hetzen müssen. Die beiden anderen liegen 2 bis 3 s über den 25 s.
- **Hirsch:** Gesund ist er dasselbe Netz ohne das Türkis und die Knochenmaske. Reh, Kitz, Fuchs, Hase und Vögel (`cast/beasts.ts`) sind im Code gebaut.
- **Soldaten von Karhaz:** Die vorhandenen Modelle tragen in beiden Filmen ein lebendes Gesicht.
- **Hauptmann:** Er trägt den Körper des Gefallenen Wächters und bekommt ein eigenes Gesicht mit Mienenspiel unter einem Helm mit denselben Hörnern (`cast/captain.ts`). Als Toter liegt Staub auf ihm, der beim Aufwachen herabrieselt; Kern, Augen und Klinge zünden nacheinander.
- **Leute in Valtheris:** Es sind vorhandene Bewohnermodelle ohne Namen, die Bürgerin ist umgefärbt. Bewohner, die im Spiel heute noch leben oder einen Namen haben, kommen nicht als sie selbst vor.
- **Texte:** Sie passen zu Miras Wachbuch (Keller, allein am Tor, Splitter in der Hand). Dass alle überlebt haben, verrät der Film nicht, denn das erfährt man erst auf der letzten Seite.
- **Gemeinsames:** `cast/kit.ts` ist nur ergänzt (`press`, `wake`, `asActor`). Neue Klänge, Stimmen, Bilder oder Modelldateien gibt es nicht.

## Geprüft

- **Standbilder:** alle drei Filme alle 0,5 s bei 852×393. Dazu Gesichter und Hände vergrößert, 1600 Bildpunkte breit und hochkant 393×852 in Stichproben.
- **Füße:** Eine Messung über jedes Bild zeigt beim Gehen 0 bis 9 % Gleiten. Beim Rennen sind es 8 bis 29 %, weil dort beide Füße kurz in der Luft sind; bei den springenden Hasen 23 bis 60 %. Ausnahme: Beim Anhalten vor dem Tor rutscht der Hauptmann rund eine Viertelsekunde lang ein paar Zentimeter; man sieht ihn dabei klein und hinter dem Gitter.
- **Nach der Durchsicht:** In `h_kater` zeigt die letzte Einstellung jetzt beide Kater ganz, mit Pfoten und Decke, und Corvins Gesicht bis zum Abblenden. Die Wurst liegt schräg im Maul und längs auf der Decke. Danach bei 852×393 (`--dpr 2.4`) und 1600×900 angesehen.
- **Durchlauf:** Jeder Film lief im echten Rahmen (`?debug&film=…`) ohne Skriptfehler bis zum Ende. Gerechnet wurde ohne Grafikkarte (Median 67 ms je Bild, drei Filme gleichzeitig). Über das Ruckeln auf echten Geräten sagt das nichts.
- **Heldenklassen und Gruppen:** Vier Klassen mit 1, 2 und 4 Spielern, je drei Zeitpunkte, ohne Fehler und mit gleichen Kosten. In keinem der drei Filme treten Helden auf.
- **Tests:** `tsc`, `film.test`, `film.late.test`, `film.cats.test`, `film.scenes.test` (die drei Filme) und `laden.test` sind grün, alle mit den drei Filmen freigegeben.

Kosten bei 1600×900, Klasse Schatten, Vierergruppe, alle 1,5 s gemessen:

| Film | Zeichenaufrufe | Dreiecke |
|---|---|---|
| teuerster vorhandener (`kette`), vorher | 131 | 265.276 |
| `b_woods` | 88 | 109.272 |
| `h_kater` | 51 | 133.555 |
| `b_valtheris` | 53 | 176.320 |

## Offen

- **Reesas Stimme:** Die Filme laufen mit Untertiteln, Aufnahmen fehlen. Gewünschter Wortlaut:
  - `b_woods`: „Vor hundert Jahren zeigt der große Hirsch jedem den Weg aus dem Wald. Dann fällt ein Splitter der Sonne zu ihm. Er verschluckt ihn, damit Karhaz ihn nicht bekommt. Aber das Licht macht ihn krank, und seitdem lässt er niemanden mehr hinaus.“
  - `b_valtheris`: „Valtheris brennt. Der Hauptmann wartet am Königstor, bis auch das letzte Kind in den Kellern ist. Dann bleibt er allein draußen, mit dem Splitter in der Hand. Hundert Jahre später steht er noch immer da.“
- **Schwur:** Der Hauptmann bewegt beim Schwören den Mund, hat aber keine Stimme.
- **Laute der Personen:** Vorhandene Stimmen von Corvin und Ysolde lassen sich im Film nicht abspielen, weil er nur Klänge aus dem Manifest kennt.
- **Klang:** Lautstärken und Einsätze habe ich gesetzt, aber nicht gehört.
- **Echte Geräte:** Bildrate auf Handy und PC mit Grafikkarte ist nicht gemessen.
- **Klinge:** Das Schwert hat schon am Tag des Angriffs Scharten, weil es dasselbe Netz ist.
