# Fehlersuche P2: Begleiter, Bewohner, Gäste, Filmfiguren, Filme

Auftrag: `fehlersuche-auftrag.md`. Zweig `claude/fehler-leute`. „Nachgeprüft“ heißt hier: dasselbe Bild nach der Änderung noch einmal angesehen. Den Haken der zweiten Session gibt es noch nicht.

## Gefunden und behoben

| Nr. | Wo | Was | Ursache und Behebung | Nachgeprüft |
|---|---|---|---|---|
| L1 | `k_woods` bis `k_citadel`, `m_close` | Tallas Schwertübung ging durch Brannoc und den Wächter, Brannocs Hammerschläge durch den Nachbarn | Bewohner spielten im Film zufällige Ruhegesten aus der Zuflucht. `filmRests` in `puppet.ts` lässt ausholende weg, volle Hände behalten ihre Haltung | ja |
| L2 | `k_sanctum` 11–16 s, `m_close` | Maeras Feuerschale stand vor ihrem Gesicht | wie L1, dazu hält sie die Schale im Film tiefer (`lowBowl`) | ja |
| L3 | `k_citadel` 36–38 s, `m_close`, `f_sands` | Der Wächter hielt dem Nachbarn die Klinge vor den Leib | Gruppe stand kampfbereit; jetzt gesenkte Waffe wie in der Zuflucht (`ease`) | ja |
| L4 | `kette` 64–65,5 s | Klinge und Parierstange verdeckten das Gesicht des Gefallenen Wächters | Gruß führt das Schwert jetzt neben den Kopf | ja |
| L5 | `kette` 68–71 s, `k_sanctum` 19–25 s | Karhaz schloss die Hand um den Splitter, hielt darin aber den Hammer; der Splitter schwebte neben der Faust | Hammer entfällt auf dem Thron, der Splitter hängt am Griffpunkt | ja |
| L6 | `f_open` 19–23 s, `f_close` 1–3 s | Eddas Laterne stand vor ihrem Gesicht | Sie trägt den Stab weiter außen | ja |
| L7 | `f_close` 3,5–5 s | Eddas Kopf oben angeschnitten | Blickpunkt der Kamera höher | ja |
| L8 | `m_close` 7,5–16 s | Albrecht stand in der Bank, die Latte ging durch ihn; „setzt er sich dazu“ war nicht zu sehen, niemand rückte | Edda und Halvar sitzen und rücken mit gesetzten Schritten, dann setzt sich Albrecht; Reihenfolge der Untertitel angepasst | ja |
| L9 | `m_close` 35 s | Untertitel nannte Decken, die nicht zu sehen sind | Text angepasst | ja |
| L10 | `f_sands` 17 s | Untertitel nannte einen Koffer, zu sehen sind Kisten und Krug | „Tarik hat schon gepackt.“ | ja |
| L11 | `b_valtheris` 20–26 s | Der tote Hauptmann soll hundert Jahre still stehen, wiegte sich aber | Ein leerer Schlag in der Bewegungsspur hält nichts fest; Werte jetzt ausgeschrieben, Test dazu | ja |
| L12 | `s_joren` 9–12 s | Maeras Kerzenkrone oben angeschnitten | Kamera führt sie mit | ja |
| L13 | `h_kater` 3–12 s | Zwischen Theke und Platte klaffte ein Spalt | Bretter reichen bis unter die Platte | ja |
| L14 | `b_ashlands` 24 s und jeder andere Schnitt | Bis zu drei Bilder lang stand die Figur nach dem Schnitt in der alten Haltung | `awake()`: Wer gleich ins Bild kommt, rechnet sofort jedes Bild. Test dazu | ja |
| L15 | `b_citadel` 27 s und Gang am Feuer | Kopf mit Kapuze oben angeschnitten | Endpunkt der Kamera höher | ja, am PC und in Stufe niedrig |
| L16 | `b_woods` 11–20 s | Zwei Tannen standen auf dem Weg der Soldaten | versetzt | ja |
| L17 | `b_ashlands` 24–27 s | Vorhangkante lag neben der Faust | Griffpunkt an der Kante | ja |
| L18 | `f_open`, `f_close` | Eddas Schürze und Rock stachen durch die Kinderdecke, schwarze Zacken in der Decke | Der Arm hält die Decke weiter vor dem Rock | ja, 18 Bilder |
| L19 | `n_close` 20 s, 28 s, 30–36 s | In Runas Weste waren Löcher, durch die man den Himmel sah; durch den Gehschlitz hinten im Mantel sah man hindurch; Scheitel bei 27 s angeschnitten | Wo der Schlüssel entfällt, rückten nur seine eigenen Punkte, nicht die der Nachbarfläche. Hinter dem Gehschlitz liegt jetzt eine Fläche, er selbst bleibt sichtbar; gilt auch im Bosskampf. Test dazu | ja |
| L20 | Gesprächskamera, z. B. Osric, Albrecht | Stand die Kamera halb in einem Banner, färbte sich fast das ganze Bild dunkelviolett | Die Umrisslinie für Verdeckendes (`sightContour.ts`) füllte Flächen vor der vorderen Bildebene, dort fehlt ihr die Maske. Sie lässt diesen Bereich jetzt aus | ja, Osric am selben Platz |
| L21 | Osric, Greta, Frauke, Arnulf, Albrecht, Berta nach ihrem Kapitel | Standen sekundenlang als grober Bauplan da und wechselten dann sichtbar die Gestalt | Die Modelldatei wird bei der Ankunft im Gebiet nebenher geholt; wer noch keine hat, erscheint erst mit ihr. Test `figures.spaet` | ja |
| L22 | Mirja (Badehaus) im Gespräch | Dampf aus der Schüssel stand vor ihrem Gesicht | Dampf endet unter dem Kinn | ja, Geste und Gespräch |
| L23 | Brannoc, zweite Redegeste | Hammer vor dem Gesicht | Er wippt ihn neben dem Kopf | ja |
| L24 | Onno, Ruhehaltung | Löffel vor dem Auge | weiter außen | ja |
| L25 | Corvin, Ruhehaltung | linker Ellbogen stach hinten durch den Federmantel | Arm weiter vorn | ja, fünf Seiten |
| L26 | Ysolde | Ärmelreste ragten aus der Hüfte, darunter ein Riss zwischen Ärmel und Kleid | Sie hingen am Bein; eingezogen, umgefärbt, Riss auf beiden Seiten geschlossen. Test dazu | ja |
| L27 | Onno, Joren, Arnulf (auch als Kettenvater), Wanderhändler, Jorid, Ragna, Wendel, Swantje, Holzfäller, der Junge, Kind | Farbreste der Vorlage: Hemdfarbe auf der Hose, Grau auf Schuhen, Grün am Saum, Ocker auf der Haut, Blau, das beim Umfärben stehen blieb | in Spiel- und Nahdatei umgefärbt, Tests dazu | ja |
| L28 | Brannoc | Haut schaute durch die Eisenhand | Stahlgrau | ja |
| L29 | Frauke (auch als Kettentochter), Lore | Kerben in der Schürze, durch die Hose und Kleid schauten | geglättet | ja |
| L30 | Dorfleute in Gewerbekleidung | Der kräftige Leib stach durch Weste, Schürze, Umhang und Seil | Kleidung liegt weiter außen; Schürze im Sitzen kürzer | ja, 14 Fassungen |
| L31 | Wendel | schwarzer Punkt über dem linken Auge, helle Splitter am Nasenrücken | umgefärbt, geglättet | ja |
| L32 | Der Alte (`npc_woodcutter1`) | brauner Fleck neben der Nase | umgefärbt | ja |
| L33 | Ilvara, Ruhehaltung | dunkler Fleck hinten am Mantel | Es war die Wade: Das zurückgestellte Bein stach durch den Mantel. Schmalerer Stand | ja, fünf Seiten |

## Prüfliste

„Bogen“ = Nahbogen mit Brust, Hüfte und Beinen aus vier Richtungen. „Gesten“ = alle Ruhe-, Rede- und Reaktionsgesten in je neun Bildern, bei Begleitern auch Wachsamkeit, Trinken, Jubel und Helfen. „Gespräch“ = echtes Spiel, Zuflucht, Stufe niedrig, 852×393. Alles ohne Fund ist mit „gut“ vermerkt.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Aldric (`c_guardian`) | Bogen, Gesten, Gespräch | gut | – | – |
| Ilvara (`c_arcanist`) | Bogen, Gesten, Gespräch | Wade stach durch den Mantel | L33 | ja |
| Renn (`c_hunter`) | Bogen, Gesten, Gespräch | gut | – | – |
| Seraphe (`c_healer`) | Bogen, Gesten, Gespräch | gut | – | – |
| Reesa | Bogen, Gesten, Gespräch | gut, nicht verändert | – | – |
| Brannoc | Bogen, Gesten, Gespräch | Haut in der Eisenhand, Hammer | L23, L28 | ja |
| Ysolde | Bogen, Gesten, Gespräch | Ärmelreste, Riss | L26 | ja |
| Maera | Bogen, Gesten, Gespräch | gut | – | – |
| Corvin | Bogen, Gesten, Gespräch | Ellbogen | L25 | ja |
| Talla | Bogen, Gesten, Gespräch | gut | – | – |
| Bertil mit Svea | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | – |
| Jorid | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Schreiberin (Archiv) | Bogen, Gesten, Gespräch | gut | – | – |
| Glöckner | Bogen, Gesten, Gespräch | gut | – | – |
| Mirja | Bogen, Gesten, Gespräch | Dampf | L22 | ja |
| Fischer (Bootshaus) | Bogen, Gesten, Gespräch | gut | – | – |
| Ragna | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Bruna mit Finn | Bogen, Gesten, Gespräch | gut | – | – |
| Wendel mit Schaf | Bogen, Gesten, sechs Mienen, Gespräch | Gürtel, Punkt, Splitter | L27, L31 | ja |
| Tarik | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | – |
| Swantje | Bogen, Gesten, Gespräch | Farbrest | L27 | ja |
| Onno | Bogen, Gesten, Gespräch | Farbreste, Löffel | L24, L27 | ja |
| Wanderhändler | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Verlorene Seele | Bogen, Gesten, Gespräch | gut | – | – |
| Joren | Bogen, Gesten und Umgangsformen, Gespräch | Farbreste | L27 | ja |
| Greta | Bogen, Gesten, Gespräch | gut | – | – |
| Osric | Bogen, Gesten, Gespräch | kam als Bauplan | L20, L21 | ja |
| Frauke | Bogen, Gesten, Gespräch | Schürze | L29 | ja |
| Arnulf | Bogen, Gesten, Gespräch | Farbrest | L27 | ja |
| Albrecht | Bogen, Gesten, Gespräch | dunkle Fläche | L20 | ja |
| Berta | Bogen, Gesten, Gespräch | gut | – | – |
| Jost | Bogen, Gesten, Gespräch | gut | – | – |
| Lore | Bogen, Gesten, Gespräch | Schürze | L29 | ja |
| Ruprecht | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | – |
| Holzfäller, der Alte, der Junge | Bogen, Gesten und Umgangsformen, Mienen (der Alte), Gespräch | Farbreste, Fleck | L27, L32 | ja |
| Dorfleute in zehn Gewerben, je drei | Bogen | Leib stach durch | L30 | ja |
| Sitzende Dorfleute | Bogen | Schürze | L30 | ja |
| Kinder (drei Fassungen) | Bogen, Gesten und Umgangsformen, sechs Mienen, Gespräch | Fleck am Schienbein, Umhang; Mundwinkel gut | L27, L30 | ja |
| Maultier | Bogen | gut | – | – |
| Karhaz, Linn, Sonnenhüter (Film) | Bogen, alle Filme | gut | – | – |
| Kuschel, Gizmo | Bogen, `h_kater`, `b_citadel` | gut, nicht verändert, nie in Gefahr | – | – |
| Film `b_woods` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L16 | ja |
| Film `h_kater` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L13 | ja |
| Film `b_valtheris` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L11 | ja |
| Film `s_joren` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L12 | ja |
| Film `b_ashlands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L14, L17 | ja |
| Film `b_citadel` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L15 | ja |
| Film `j_open` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | – |
| Film `c_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L29 | ja |
| Film `n_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L19 | ja |
| Film `kette` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L4, L5 | ja |
| Film `laterne` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | – |
| Film `k_woods` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja |
| Film `k_valtheris` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja |
| Film `k_sanctum` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1, L2, L5 | ja |
| Film `k_ashlands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja |
| Film `k_citadel` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1, L3 | ja |
| Film `f_open` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L6, L18 | ja |
| Film `f_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L6, L7, L18 | ja |
| Film `f_sands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L3, L10 | ja |
| Film `u_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | – |
| Film `m_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1–L3, L8, L9 | ja |
| Grobe Netzstufen (Spielansicht, Ferne) | 40 Figuren von vorn und hinten, Stufe mittel | gut | – | – |
| Bildnisse in den Menüs | alle 26 angesehen; elf geänderte neu gezeichnet | gut | – | – |
| Auslöser der Filme, echtes Spiel, Stufe niedrig | Aufbruch, Sieg, Rückkehr und Gespräch für alle Gebiete: `b_*`, `h_kater`, `k_*`, `s_joren`, `c_close`, `n_close`, `u_close`, `f_*`, `m_close`, `j_open`. Der Sieg wurde gesetzt, nicht erkämpft | jeder im richtigen Augenblick, danach steht das Bild hell; `b_woods` beim zweiten Aufbruch und `j_open` beim zweiten Gespräch nicht noch einmal | – | – |
| Alte Spielstände, Gäste, abgebrochene Filme | Tests `film.chapters`, `film.late` | gut | – | – |
| Wartezeit zwischen `k_sanctum` und `s_joren` | gemessen mit Softwaregrafik, übersprungener erster Film | 3,4 s „Einen Moment …“; wer `k_sanctum` ganz sieht, gibt dem Vorbau 20 s mehr Zeit | – | – |

## Offen

- Den Haken der zweiten Session gibt es für keine Zeile. Alle „ja“ stammen von derselben Session, die behoben hat.
- `kette` und `laterne` sind Bild für Bild angesehen, ihr Auslöser im echten Spiel (Anfang eines neuen Wanderers) hier nicht. Dafür gibt es `e2e/prolog.mjs`.
- Gespräche sind mit einem Probetext aufgenommen, nicht mit jedem einzelnen Satz der Geschichte. Wer nicht in der Zuflucht lebt, wurde dafür neben das Feuer gestellt.
- Die sechs Mienen sind hier nur bei Wendel, dem Alten und dem Kind neu angesehen, die übrigen stehen in `gesichter-1` bis `-4`. Weiter bekannt: Josts abgewandtes Lid im Halbprofil, Peers rötliche Strähne im Bart, Svea und Finn blinzeln nicht (technische Grenze).
- Bewegung ist als Bildfolge geprüft (neun Bilder je Geste, Filme alle 0,5 s), nicht auf einem echten Telefon.

## Für andere Bereiche

- **Oberfläche, Umgebung:** Der Fehler L20 steckte in `sightContour.ts` und betraf jede Kamera, die halb in einem Hindernis steht, nicht nur Gespräche.
- **Bosse:** `fleet_captain`, `chain_father` und `chain_daughter` haben geänderte Modelldateien (L19, L27, L29).

## Für den Lead

- Reesa, Kuschel, Gizmo und das Holzschild sind nicht verändert.
- Neu erscheinen Osric und die anderen erst mit ihrer Modelldatei (L21). Bei sehr langsamem Netz sieht man sie also etwas später, dafür gleich richtig. Kommt die Datei nach mehreren Versuchen nicht, steht wie bisher der Bauplan da.
- Nach `nachbessern.mjs` muss immer `rueckseiten.mjs` laufen, sonst schlägt `figures.durchblick` an. Das Werkzeug maß bisher nur eine Fassung jedes Hiebs und übersah dadurch Lücken; es misst jetzt vier Durchgänge.
- `figures.durchblick` hängt von der Reihenfolge ab: Eine Figur kann allein grün und in der ganzen Datei rot sein. Immer die ganze Datei laufen lassen.
