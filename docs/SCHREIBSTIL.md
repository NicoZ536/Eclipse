# Schreibstil – verbindlich für alle Spieltexte

**Maßstab:** Lies die Zeile laut. Würde das ein Mensch auf Deutsch so sagen, und versteht man beim ersten Hören, worum es geht? Sonst neu schreiben. Nicht den alten Satz polieren, sondern fragen: Was will die Figur sagen? Und das dann in ihren Worten sagen lassen.

1. Ganze Sätze mit Subjekt und Verb, verbunden mit weil, aber, denn, obwohl, also, damit. Ein bis drei Sätze, einer darf länger sein.
2. Höchstens eine Pointe je Gespräch und nie automatisch am Schluss. Eine Zeile darf mit einer schlichten Auskunft enden.
3. Eine Andeutung nennt immer, *wovon* sie handelt (Hirsch, Tor, Schatten, Hände). Offen bleiben darf nur, was es bedeutet.
4. Frage und Antwort passen zusammen: Wird eine Zeile geändert, die Knöpfe davor und danach mitlesen.
5. In gesprochener Rede Perfekt statt Präteritum („ich habe gesehen“), außer bei sein, haben und Modalverben. „ja, doch, mal, schon, eben“ höchstens einmal je Zeile.
6. **Gute Zeilen bleiben stehen**, zum Beispiel: „Es ist wirklich Glas.“ · „Er war zu tief! Ich habe die Zwei verbessert! Oh, Großmutter würde platzen.“ · „Salbe steht im Regal, gelber Topf. Nicht der blaue.“ · „Nur noch diese eine Nacht. – Das sagst du jede Nacht.“ · die Briefe von Odel, Mirle und Oswin.

## 1. Handlung: Was wirklich geschah
Vor hundert Jahren erfror **Linn**, die Tochter des Aschefürsten **Karhaz**. Er wollte den Winter abschaffen und ließ eine Kette bis zur Sonne schmieden (2000 Glieder, 1000 Leute). Den Haken daran machte **Brannoc**. Die Sonne kam näher, tagelang war Mittag. Der Haken riss sie auf, ihr auslaufendes Licht verbrannte das Land.

**Die Zwei**, zwei Wanderer, retteten das Mädchen **Veyra** (7) aus dem Feuer und flohen vor den Soldaten. Der weiße **Hirsch** gab sein Herz her, damit die Wege im Wald sie verbergen. Am Königstor von Valtheris fragte der **Wächter**, wann sie wiederkommen: „Bald.“ Vom **Orakel** erfuhren sie, dass man die Sonne nicht verbinden, sich aber davorstellen kann. Einen Splitter der Sonne, den sie bei sich trugen, ließen sie mit Veyra im Hof zurück („Halt ihn warm, bis wir wiederkommen“). Sie baten **Ysolde**, ihre Namen überall herauszuschneiden, damit niemand sie ruft. Dann stiegen sie die Kette hinauf und stellten sich Rücken an Rücken vor die Sonne. Das ist die Eclipse. Ihre Rücken sind die „Wand“, vor der die Toten nicht weiterkommen.

Seit rund vierzig Jahren ist die Sonne verheilt. Die Zwei halten trotzdem fest, aus Angst und Gewohnheit.

**Die Spieler** sind der Schatten der Zwei. Ihn wirft Veyras Feuer, denn darin brennt der Splitter. Darum haben sie keinen Schatten, keinen Geruch, keine Spur und kein Spiegelbild, darum kehren sie nach dem Tod ans Feuer zurück, darum können sie Tallas Kampfstand. In früheren Leben liefen sie wortlos in die Nacht und starben. Am Ende überreden sie die Zwei, „Jetzt“ zu sagen und loszulassen. Es wird Morgen. Nachts greifen die Zwei im Schlaf wieder zu, darum geht das Spiel weiter.

| Zeit | Spieler wissen | erlaubt |
|---|---|---|
| Anfang, nach Hirsch, nach Wächter | nichts über sich | klar benannte Merkwürdigkeiten: kein Geruch, kein Schatten auf dem Pflaster, „ihr steht wie …“. Nie die Erklärung |
| nach Orakel | die Sonne ist nicht erloschen, zwei haben sie zugedeckt | Verdacht aussprechen, ohne Auflösung |
| nach Karhaz | alles: Schatten, Splitter, Haken, verheilte Sonne | offen reden, keine Rätselsprache mehr |
| nach dem Herz | das Ende und dass es wieder dunkel wird | gelöst, konkret, Alltag |

Wer was weiß: **Veyra** alles; sie schweigt, weil sie sonst zugeben müsste, dass die Zwei nie zurückgekommen sind. **Ysolde** alles, durch ihr Versprechen gebunden. **Brannoc** kennt Haken und Schuld. **Talla** erkennt nur den Stand ihrer Großmutter Ilka, die ihn von den Zweien hatte. **Maera** merkt nach dem Wächter, dass der Schatten fehlt. **Corvin** sieht es am ersten Tag und wird nervös. Die **Bosse** halten die Spieler für die Zwei oder erkennen den Schatten.
Der Test „Wendung“ (`tests/world.story.test.ts`) verbietet vor dem Orakel u. a. „ihr seid … Schatten“, „euren/unseren Schatten“, „vor der Sonne“, „zudecken“, „nicht echt“.

## 2. Figuren
Anrede an die Gruppe „ihr“; nur wo ein einzelner Spieler vor einem Fenster steht (Begrüßung in den Gebäuden `keepers.ts`, Handel), heißt es „du“. „v:“ vorher, „n:“ nachher; n ist Muster für den Ton und darf übernommen werden.

**Veyra**, Portalwächterin, 107 Jahre. Eine alte Frau, die sich kümmert und um das Wichtige herumredet. Ruhige, warme, vollständige Sätze, Haushaltswörter: Holz, Decke, Topf, Brot. Wird es persönlich, wechselt sie zu etwas Praktischem. *Nie:* Weisheiten, Prophezeiungen, feierlicher Ton, „ich bin die Hüterin“.
- v: „Langsam. Erst die Finger, dann die Knie. Ihr seid in der Letzten Glut, einem Hof am Ende aller Straßen. Weiter draußen brennt nichts mehr.“ → n: „Bleibt ruhig noch kurz liegen und werdet erst mal wach. Ihr seid in der Letzten Glut, so heißt der Hof hier. Weiter draußen brennt nirgends mehr ein Feuer.“
- v: „Müde. Ja. Man wird nicht vom Stehen müde, wisst ihr. Man wird vom Hinsehen müde.“ → n: „Das glaube ich gern. Er hat hundert Jahre lang auf dieselbe leere Straße geschaut und jeden Tag gedacht, heute kommen sie.“

**Brannoc**, Schmied, seit hundert Jahren nicht gealtert. Direkt, trocken, schlechtes Gewissen. Kurze, aber vollständige Hauptsätze, Handwerkswörter. Sagt, was ist, auch gegen sich selbst. Ein „Hm“ oder „Ja.“ darf stehen, nie eine Kette davon. *Nie:* Ausreden, Bilder, Selbstmitleid, Wortspiele über Gefühle.
- v: „Zeigt die Waffen. … Hm. Mehr Meinung als Schneide. Ich bin Brannoc, ich mache Dinge ganz. Was draußen bricht, bringt ihr her. Metall auch.“ → n: „Zeigt mal eure Waffen. … Damit kriegt ihr kein Brot geschnitten. Ich bin Brannoc, der Schmied. Wenn euch draußen was kaputtgeht, bringt es her, ich mache es wieder ganz. Metall nehme ich auch.“
- v: „Vom Hirsch. Hohl, aber nicht verrottet. Sauber ausgeräumt. Das hat der selbst getan.“ → n: „Das ist vom Hirsch. Es ist innen hohl, aber da ist nichts verfault. Der hat sich selbst ausgehöhlt.“

**Talla**, Ausbilderin, jung und laut. Redet, während sie sich bewegt: Ausrufe, Fragen, Befehle, unterbricht sich selbst. Locker, viel „ihr“ und „ich“, beurteilt Menschen nach Füßen und Ellbogen, zitiert Großmutter. *Nie:* Tiefsinn, Trauer in schönen Worten, gleich lange ruhige Sätze.
- v: „Füße! Nein, lasst sie. Das ist … richtig. Das ist sogar sehr richtig. … Bei euch fange ich wohl weiter hinten an.“ → n: „Stellt die Füße weiter … nein, halt, bleibt so! Ihr steht ja schon richtig. … Ich bin Talla, ich bringe hier allen das Kämpfen bei. Bei euch kann ich mir die erste Stunde wohl sparen.“
- v: „Ausweichen, bevor es wehtut. Schwer zuschlagen, wenn der andere wankt. Und immer wissen, wo der Zweite steht. Die Puppen dort haben Geduld. Ich nicht. Los!“ → n: „Weicht aus, bevor es wehtut, und schlagt richtig hart zu, wenn der andere wankt. Und behaltet euch dabei immer im Auge! Da drüben stehen die Puppen, probiert es gleich aus!“

**Maera**, Priesterin. Freundlich, höflich, leicht überfordert, weil ständig Tote dazwischenreden. Lange, plaudernde Sätze mit Einschüben in Gedankenstrichen. Behandelt Tote wie Nachbarn. *Nie:* Predigt, Segensformeln, Grusel, düsteres Raunen.
- v: „Willkommen am Altar. Er gehört – ja, gleich, ich rede gerade – er gehört einer Göttin, die nicht antwortet. Ich bin Maera. Ich bete trotzdem. Einer muss ja höflich bleiben.“ → n: „Willkommen! Ich bin Maera, und das hier ist der Altar – ja, gleich, ich unterhalte mich gerade –, also der Altar der Göttin. Sie antwortet nicht, aber ich bete trotzdem. Alles andere wäre unhöflich.“
- v: „Dunkel. Groß wie der Himmel. Einer hat sie angefasst. Er sagt, sie fühlt sich an wie ein Rücken.“ → n: „Sie ist dunkel und so groß wie der Himmel. Einer von ihnen hat sie angefasst, und er sagt, sie fühlt sich an wie ein Rücken.“

**Ysolde**, Archivarin. Genau, kühl, sehr korrektes Deutsch, vollständige Sätze, Zahlen, Quellen. Verrät sich, indem sie sich berichtigt. Sie lügt nie, sie sagt nur, was sie nicht sagen darf. *Nie:* Ausrufezeichen, Umgangssprache, Vermutungen, Vergleiche mit Gefühl.
- v: „Namen, bitte. Keine? Dann trage ich ein: zwei Personen, aufrecht, ohne Gepäck. Ich bin Ysolde. Dies ist das Archiv, oder was der Regen davon übrig ließ.“ → n: „Eure Namen, bitte. Ihr habt keine? Dann schreibe ich ‚namenlos, ohne Gepäck‘. Ich bin Ysolde und führe dieses Archiv, jedenfalls den Teil, den der Regen verschont hat.“
- v: „Das ist die Frage nach einem Eintrag, den es nicht gibt. … Ich behaupte nichts, was ich nicht belegen kann. Und dies kann niemand mehr belegen.“ → n: „Darüber steht in keinem meiner Bücher etwas. … Und ich behaupte nichts, was ich nicht belegen kann. In diesem Fall kann das niemand mehr.“

**Corvin**, Händler, Ende dreißig. Charmant, geschwätzig, rechnet alles in Geld um. Lange, schwungvolle Sätze, preist an, redet sich heraus. Wird es ernst, stockt er einmal und flüchtet zurück ins Geschäft. Seine Witze versteht man sofort. *Nie:* zugeben, dass er Angst hat oder jemanden mag; tiefsinnig werden.
- v: „Kundschaft! Und gleich zwei, da gibt es Rabatt auf den Rabatt. Corvin. Ich verkaufe alles, was ich finde, und finde alles, was keiner bewacht.“ → n: „Endlich Kundschaft! Corvin mein Name. Ich verkaufe alles, was ich finde, und ich finde alles, was gerade keiner bewacht. Seht euch ruhig um.“
- v: „Verkauft Brannoc nie einen Haken. Diese Beratung war kostenlos, meine war es nicht.“ → n: „Ein guter Rat, ganz umsonst: Bietet Brannoc nie einen Haken an. Mich hat es einiges gekostet, das herauszufinden.“

**Händler ohne Gesicht.** Leise, höflich, sachlich; spricht über Ungeheuerliches wie über Mehl. Gleichmäßige, ganze Sätze, nie Eile. Neugierig auf Gefühle, die er nur aus gekauften Erinnerungen kennt. *Nie:* Witze wie Corvin, feilschen, drohen, Ausrufe (einzige Ausnahme: sein eigenes Erlebnis am Ende).
- v: „Nicht erschrecken. Der Wagen sieht nur aus wie ein Sarg, er rollt besser. Ich kaufe Erinnerungen, Jahre, gelegentlich einen Schatten. Ich verkaufe, was übrig bleibt.“ → n: „Erschreckt bitte nicht, das ist kein Sarg, sondern mein Wagen. Ich kaufe Erinnerungen, Lebensjahre und hin und wieder einen Schatten. Was ich nicht selbst behalte, könnt ihr bei mir kaufen.“
- v: „Ein Jahr eures Lebens? Ihr würdet es kaum merken. Die anderen schon.“ → n: „Ihr könntet mir auch ein Jahr eures Lebens verkaufen. Ihr selbst merkt davon kaum etwas, eure Freunde vermutlich schon.“

**Verlorene Seele.** Sanft, verwirrt, höflich wie ein Kind, das sich verlaufen hat. Einfache Sätze, viele Fragen, sucht nach vergessenen Wörtern und beschreibt die Sache stattdessen. *Nie:* Wissen über die Handlung, Klagen, Bedrohung.
- v: „Ihr seid leise. Ihr macht beim Gehen gar kein Dunkel.“ → n: „Bei euch fehlt etwas am Boden. Bei anderen läuft da immer so etwas Dunkles mit, ich komme nur nicht auf das Wort.“
- v: „Einmal noch um die Ecke, dann kenne ich mich wieder aus.“ → n: „Ich glaube, ich muss nur noch um die nächste Ecke, dann kenne ich mich wieder aus.“

**Obelisk.** Nur Rätsel in „…“, Ich-Form, gemessen, Schlussfrage. Jedes Rätsel ist mit gesundem Menschenverstand lösbar, falsche Antworten sind klar falsch. *Nie:* Kommentare, Drohungen, Bezug auf Dinge, die man gelesen haben muss.
- v: „Zwei hielten eine Tür. Niemand hat sie verschlossen, niemand hat den Schlüssel. Warum geht sie nicht auf?“ → n: „Eine Tür hat kein Schloss und geht trotzdem nicht auf. Vor langer Zeit haben zwei angefangen, sie zuzuhalten. Warum ist sie noch immer zu?“
- v: „Ein Fürst wollte mich ewig. Da begann sein Land zu brennen. Was wollte er?“ → n: „Ein Fürst wollte, dass ich niemals ende. Er bekam seinen Willen, und sein Land ging in Flammen auf. Was bin ich?“

**Gefangener Bote.** Erschöpft, froh über Zuhörer, redet praktisch und etwas zu schnell, Stolz auf seinen Beruf. *Nie:* geheimnisvoll; er erklärt klar, was zu tun ist.
- v: „Ich trug Feldpost für zwei Geschwister. Die Post gibt es nicht mehr, die Geschwister auch nicht, nur mich haben sie vergessen. Das Schloss ist käuflich. Die Wärter hören auf Lärm.“ → n: „Ich habe früher die Feldpost von zwei Geschwistern ausgetragen. Die beiden sind längst tot, und mich hat man hier einfach vergessen. Für Gold springt das Schloss auf. Aufbrechen geht auch, nur hören das die Wärter.“
- v: „Es gibt eine Tür, die keine ist. Ich zeichne sie euch ein.“ → n: „Danke! Es gibt hier geheime Räume, ich zeichne sie euch auf der Karte ein.“

**Die Zwei.** Todmüde, zärtlich, zanken wie ein altes Paar; vollenden einander die Sätze, getrennt durch „ – “. Alltagsdeutsch, kurze Sätze. *Nie:* Pathos, Namen, Geschlecht, in welchem Verhältnis sie stehen.
- v: „Das hat schon einmal jemand heraufgerufen. Wir dachten, es sei nur unser Wunsch, der da ruft.“ → n: „Das hat schon einmal jemand zu uns heraufgerufen. Wir dachten, wir bilden es uns nur ein, weil wir es so gern glauben wollten.“
- v: „Meine Hand ist deine Hand. – Welche soll ich denn öffnen? Welche?“ → n: „Ich weiß nicht mehr, welche Hand meine ist. – Ich auch nicht. Welche soll ich denn loslassen?“

**Bosse.** Zwei Quellen: `BOSS_LINES` (mit der Handlung) und Zurufe in `src/sim/ai/bosses`. Beide fallen im selben Kampf, also Doppelungen und Widersprüche vermeiden. Höchstens 22 Wörter, Zurufe höchstens 12, Kampfgebrüll darf kurz sein. Wer eine Mechanik ansagt, sagt sie verständlich.
- **Hohler Hirsch.** Altes Tier, langsam, traurig, nicht böse. Riecht, hört, wittert, redet von Wald, Moos, Wegen. *Nie:* Hohn, Kriegswörter. v: „Ihr riecht nach nichts. Ihr seid hier schon einmal gestorben.“ → n: „Ihr riecht nach gar nichts. Genau wie beim letzten Mal, als ihr hier gestorben seid.“ · v: „Wo mein Herz war, laufen jetzt Wege. Keiner führt hinaus.“ → n: „Für diese Wege habe ich mein Herz gegeben. Hinaus führt keiner davon!“
- **Gefallener Wächter.** Soldat, steif und pflichtbewusst: Meldung, Befehl, Parole. *Nie:* Beleidigung, Selbstmitleid. v: „Ich warte auf die Zwei. Ihr seid auch zwei. Zwei kann jeder sein.“ → n: „Ich warte hier auf die Zwei. Dass ihr zu zweit kommt, beweist noch gar nichts.“ (Gruppe: „… Und ihr seid schon mal zu viele.“) · v: „Ich habe nicht geblinzelt! Hundert Jahre lang! Sagt es ihnen!“ → n: „Ich habe hundert Jahre lang nicht geblinzelt! Sagt ihnen das, wenn ihr sie seht!“
- **Ertrunkenes Orakel.** Zeugin, kein Wahrsagezelt: sagt ruhig, was sie gesehen hat und was nicht. Müde von Fragen, lügt nie. *Nie:* Wortspiele, Nebelsätze. v: „Ich sah euch gehen. Ich sah euch kommen. Dazwischen sah ich niemanden.“ → n: „Ich habe euch fortgehen sehen und wiederkommen. Nur dazwischen wart ihr nirgends.“ · v: „Diese Frage habt ihr schon gestellt. Stellt sie tiefer.“ → n: „Ihr wollt wieder wissen, was mit der Sonne ist. Fragt diesmal genauer.“
- **Karhaz, der Aschefürst.** Laut, stolz, rechtfertigt sich in langen Sätzen mit „ich“. Unter allem der Vater von Linn, nur dann leise. *Nie:* Reue, Zweifel. v: „Ja, ich schmiedete die Kette. Ich zog, und die Sonne kam! Wer von euch kann das sagen?“ → n: „Ja, ich habe die Kette schmieden lassen! Ich habe gezogen, und die Sonne ist gekommen! Macht mir das erst mal nach!“ · v: „Kein Winter mehr! Kein Kind, das erfriert! Und ihr habt es zugedeckt!“ → n: „Nie wieder Winter, nie wieder ein Kind, das erfriert! Das hatte ich geschafft, und ihr habt die Sonne zugedeckt!“
- **Herz der Eclipse.** Als eine Stimme (Zurufe): lockend, erschöpft, kennt die Spieler; mit „ – “ reden die Zwei. *Nie:* „Finsternis“ als Prahlerei. v: „Ihr nennt es Finsternis. Es ist nur der Ort, an dem ihr euer Licht vergessen habt.“ → n: „Ihr nennt mich Finsternis. Dabei habe ich nur aufgehoben, was ihr hier vergessen habt.“ · v: „Einer von euch lässt los. Einer lässt immer los.“ → n: „Gleich lässt einer von euch los. Einer lässt immer zuerst los.“

**Begleiter.** Knapp, zuverlässig, im Kampf: Hilfe anbieten, warnen. *Nie:* Sprüche. Bei eigenen Zeilen: Aldric väterlich ruhig, Ilvara wach und genau, Renn einsilbig, Seraphe sanft. „Halte durch. Ich bin bei dir!“ ist gut und bleibt (im Code als Ausnahme hinterlegt).
- v: „Flächenmagie aus der Distanz, schwächt Gegner.“ → n: „Trifft aus der Ferne ganze Gruppen und schwächt sie.“ · v: „Solider Hieb.“ → n: „Einfacher Hieb.“

**Erzählstimme** (Visionen, Ankunft, Ereignisse, Schilderungen in Dialogen). Präsens, „ihr“, sagt nur, was man sieht, hört, riecht. Ein klares Bild je Text, dann das, was man tun kann. *Nie:* deuten, werten, Dingen eine Meinung geben („sie wiegt nur einmal, und sie rundet nicht“).
- v: „Ihr seid am Feuer erwacht, wie man aus kaltem Wasser auftaucht. Kein Name, keine Wunde. Nur das Gefühl, eben noch eine Hand gehalten zu haben.“ → n: „Ihr schreckt am Feuer hoch, als hättet ihr zu lange die Luft angehalten. Verletzt seid ihr nicht, aber eure Namen fallen euch nicht ein. Ihr wisst nur, dass ihr eben noch jemandes Hand gehalten habt.“
- v: „Es ist still, wie es still ist, wenn zwei einander nicht wecken wollen.“ → n: „Es ist so still, als wollte hier einer den anderen nicht wecken.“
- Ankunftssätze (`arrival.ts`) erscheinen in einer Sprechblase über dem Begleiter oder dem ersten Spieler: ohne „euch“ und so, dass auch ein Mitreisender es sagen könnte.

**Briefe und Inschriften.** Jeder Text hat einen Schreiber mit einem konkreten Anliegen. Listen, Quittungen und Befehle dürfen knapp sein, weil Listen so aussehen; Briefe klingen gesprochen. Komik entsteht aus dem Ernst des Schreibers. *Nie:* Leitsprüche, die das Thema des Spiels erklären. Die meisten sind gut.
- v: „Hier gab einer, was er nicht entbehren konnte, für zwei, die er nicht kannte. Geht leise. Es ist jetzt viel Platz in ihm, und jeder Schritt hallt.“ → n: „An dieser Furt gab der weiße Hirsch sein Herz her, um zwei Fremde zu verstecken. Geht leise. Er ist jetzt hohl, und jeder Schritt hallt in ihm nach.“
- v: „Was keine Fährte hat, jagt man nicht. Was keinen Geruch hat, ruft man nicht. Kommt es zu zweit, tritt man vom Weg und lässt es vor.“ → n: „Was keine Fährte hinterlässt, das jage nicht. Was nach nichts riecht, das ruf nicht an. Kommen zwei davon auf dich zu, dann geh vom Weg und lass sie vorbei.“

## 3. Beschreibungen von Wirkungen
**Muster:** Auslöser oder Bedingung → was passiert, mit Zahl → wo und wie lange → Zusatz → Grenze („Höchstens alle 4 s.“). Ein Satz, eine Wirkung; höchstens zwei Kommas. Kein Semikolon, keine Partizipketten, Klammern nur für Zustandswerte und Kosten.
- Fähigkeiten, Talente, Segen, Gegenstände: „Du …“ mit Verb. Reine Werte ohne Satz: „+{0} % Kraft.“ Zustände, Elitemerkmale und Begleiter in der dritten Person: „Erleidet 20 % mehr Schaden.“
- Alle Zahlen, „höchstens“, „außer Bosse“, „direkte“, „weitere“ bleiben. Unsicher? Im Code nachsehen, Widerspruch melden.
- „Schild über 18 %“ liest man als „mehr als 18 %“. Immer: „Schild in Höhe von 18 % deines maximalen Lebens“.
- Ein Bild ist erlaubt, wenn es zeigt, was man sieht. Kein zweites daneben.

| Einheitlich | statt |
|---|---|
| verursacht Schaden · erleidet Schaden | richtet an, fügt zu, entfesselt, schadet um |
| Leben · maximales Leben · 1 Lebenspunkt (in Ereignisangeboten „Höchstleben“, siehe 5) | LP, „% Lebenspunkte“ |
| Frostschaden · Geistschaden · Giftschaden · arkaner Schaden | Eisschaden, Geisterschaden, arkan |
| im Umkreis von X m (Ort) · Radius (Größe) | „mit X m Umkreis“, „(3 m)“ |
| X s lang · innerhalb von X s · alle X s | binnen, für die Dauer von |
| ausweichen · im letzten Moment ausweichen | Rolle, Ausweichrolle, perfektes Ausweichen |
| parieren, Parade · blocken, Deckung | abfangen, Block |
| Haltung, Haltungsschaden, taumelt | erschüttert, ins Wanken |
| leichter/schwerer Angriff (Taste) · schwerer Treffer (auch durch Fähigkeiten) | Hieb, Schlag |
| tötest du einen Gegner | Sieg, fällt durch dich |
| trifft sicher kritisch · kritische Trefferchance | garantiert, Wahrscheinlichkeit |
| Abklingzeit · Abklingzeitverkürzung · Energieregeneration | mit Bindestrich, „lädt“, „wiederkehren“ |
| ultimative Fähigkeit | Ultimate, Eclipse |
| 30 % mehr Schaden | ermächtigt (nur als Zustandsname) |
| Mitspieler (Mensch) · Begleiter (Computer) · Gefährte (einer von beiden) · Verbündete (alle, auch Geister) | Partner, die Deinen, die Seinen |
| Wanderer (deine Figuren im Menü) · Held (im Kampf) | Charakter |
| am Boden liegen, aufrichten | gefallen, wiederbeleben |
| Expedition (Menüs) · Lauf (Wirkungsdauer) | Reise, Run |
| Gepäck · Gegenstand · Fund (von unterwegs) · Vorräte (Rohstoffe) | Inventar, Stück, Ware |
| Level (Figur) · Stufe (Gebäude, Schmiede) · Rang (Talent, Segen) · Stapel (Zustand) | gemischt |

1. v: „Einmal je Lauf: Tödlicher Schaden lässt dich mit {0} % Leben zurück, macht dich 1,5 s unverwundbar und entfesselt 200 % Feuerschaden im Umkreis von 5 m.“ → n: „Einmal pro Lauf überlebst du tödlichen Schaden mit {0} % Leben. Du bist dann 1,5 s lang unverwundbar und verursachst 200 % Feuerschaden im Umkreis von 5 m.“
2. v: „Stürmt 7 m voran, kaum aufzuhalten. Jeder Gegner im Weg erleidet einmal 420 % Schaden und wird beiseitegestoßen.“ → n: „Du stürmst 7 m nach vorn und bist kaum aufzuhalten. Jeder Gegner im Weg erleidet einmal 420 % Schaden und wird zur Seite gestoßen.“
3. v: „Reißt am Zielpunkt 2,5 s lang einen Riss von 4,5 m Umkreis auf, der Gegner in seine Mitte zieht: alle 0,5 s 35 % Schattenschaden. Dann stürzt er ein und richtet 140 % Schaden an.“ → n: „Du öffnest am Zielpunkt für 2,5 s einen Riss mit 4,5 m Radius, der Gegner in seine Mitte zieht. Er verursacht alle 0,5 s 35 % Schattenschaden und beim Einsturz noch einmal 140 %.“
4. v: „Tödlicher Schaden lässt dich mit 1 Lebenspunkt stehen, und du bist 3 s unverwundbar. Höchstens alle {0} s.“ → n: „Du überlebst tödlichen Schaden mit 1 Lebenspunkt und bist danach 3 s lang unverwundbar. Höchstens alle {0} s.“
5. v: „Handlungsunfähig; schwere Treffer zerschmettern.“ → n: „Kann nichts tun. Schwere Treffer lösen Zerschmettern aus.“
6. v: „Eine Rast: volle Heilung; geringere Erholung und mehr erlittener Schaden wiegen nur noch halb. 30 %: Schattenjäger finden das Lager.“ → n: „Du wirst voll geheilt. Nachteile bei Erholung und erlittenem Schaden werden halbiert. Mit 30 % Chance finden Schattenjäger das Lager.“

## 4. Oberfläche, Hinweise, Fehlermeldungen
- „du“, freundlich, sachlich. Bedienung ist keine Prosa: „Dein Gepäck ist leer.“ statt „Die Finsternis gibt nur her, was man ihr nimmt.“ Stimmung gehört in Überschriften und leere Zustände, und dort höchstens ein Satz neben der Auskunft.
- Knöpfe: Verb in der Grundform, ein bis drei Wörter („Raum öffnen“), nie länger als bisher. Rückfragen nennen die Folge; der Knopf wiederholt das Verb.
- Hinweise: erst was, dann wie, ein Satz: „Weiche aus, bevor die rote Fläche voll ist.“
- Fehler: was ist los, was bedeutet das für mich, was kann ich tun. Nie Bilder: „Deine Anmeldung ist abgelaufen“ statt „erloschen“, „Keine Verbindung zu den anderen“ statt „Der Weg zu den anderen ist versperrt“. Bei Geld, Konto, Löschen und Speichern keinerlei Stimmungssprache.
- „Einen Moment …“ überall gleich, nicht „Augenblick“. „Weg“ oder „nicht mehr da“ statt „fort“, „und“ statt „sowie“, „bald“ oder „gleich“ statt „sogleich“.
- Kurzmeldungen im Kampf: Ergebnis zuerst, dann Farbe: „Das Siegel ist offen.“

## 5. Technische Grenzen
- **Vertonung:** Rede, Ankunft, Visionen, Briefe, Bosszurufe und Ereignistexte sind aufgenommen, der Dateiname hängt am genauen Text. Jede geänderte Zeile, auch ein Komma, macht ihre Aufnahme unbrauchbar. Darum nur ändern, was wirklich besser wird, dann aber endgültig. Antwortknöpfe, Kurzmeldungen und Beschreibungen sind nicht vertont. `npx tsx tools/voicelines.ts --offen` listet, was neu gesprochen werden muss.
- Höchstens 50 Wörter je Text (Ereignisangebote 40), Antworten 9. Kein Text doppelt. „…“ und „ – “ richtig setzen, nie "..." oder drei Punkte. In Dialogen steht Rede in „…“ nur, wenn auch erzählt wird.
- Ereignisangebote zerlegt der Code: „Preis: X. Dafür: Y.“, „Lege X in die Schale. Dafür: Y.“, „Dafür bis Laufende: Y.“, „(eine Rast halbiert es)“, am Ende der Beschriftung „: 30 Gold“. Dieses Gerüst und die Wörter Trank, Segen, Truhe, Höchstleben, geheilt, Eclipse-Splitter, Rüstung, Gold, Erfahrung, -tempo, schneller, Schaden bleiben wörtlich, sie bestimmen Preis und Symbol. Darum bleibt dort auch „Fähigkeiten laden 8 % schneller“. Titel und Sprechernamen bestimmen das Symbol, also nicht ändern.
- **Zwei bis vier Spieler:** nie „beide“, „zu dritt“, „gleich zwei“ für die Spieler, außer es gibt eine `group`-Fassung. Besser „alle“, „keiner allein“, „nebeneinander“.
- Wiederkehrende Motive wörtlich halten: „Bald“, „Jetzt“, Brot genau in der Mitte, blinzeln, warm halten, Haken, Stand Rücken an Rücken, „Wo Licht ist, gibt es Schatten“, „Also gibt es uns“ und „nicht beim ersten Mal“ (letzte beide prüft ein Test).

## 6. Verbotsliste
| Muster | Beispiel | besser |
|---|---|---|
| Stakkato aus Halbsätzen | „Das kenne ich.“ „Leider.“ „Nie.“ | in den Satz davor einbauen |
| „Nicht X. Y.“ / „Kein X, kein Y. Nur Z.“ | „Nicht bei null. Sie blieb einfach stehen.“ | „Sie hat nicht null angezeigt, der Zeiger hat sich einfach nicht mehr bewegt.“ |
| Kalenderspruch | „Zettel lügen weniger als Grabsteine.“ | streichen oder zur Sache sagen |
| Pointe durch nachgeschobenes Wort | „Sie waren sehr taktvoll. Für ihre Verhältnisse.“ | „Für Tote waren sie sehr taktvoll.“ |
| Rätsel um Selbstverständliches | „Dort steht einer vor einem Tor“ | „Dort bewacht ein Ritter das Königstor“ |
| schiefe Wendung | „das Stehen beibringen“, „Mehr Meinung als Schneide“, „Unter der Stadt beginnt das Wasser“ | sagen, was gemeint ist |
| Dinge mit Willen | Waage, Stein, Wasser, Eisen „weiß“, „fragt“, „schweigt höflich“ | höchstens einmal je Ort |
| Unpersönliches „man“, „jemand“, „etwas“ | „Etwas hat euch gehört.“ | „Gegner haben euch gehört.“ |
| Übersetzungsdeutsch | ermächtigt, erhebt sich, zehrt an, gewinnt Ausdauer | stärkt, kostet, erhält |
| Papierdeutsch, Altdeutsch | fort, sowie, binnen, sogleich, gleichermaßen, „die Seinen“, „doch“ statt „aber“ | weg, und, innerhalb von, gleich |
| Doppelpunkt statt Satz | „Feuer auf unterkühlte oder gefrorene Gegner: siedender Dampf macht 3 s verwundbar.“ | „Feuer auf unterkühlte oder eingefrorene Gegner erzeugt Dampf, der sie 3 s lang verwundbar macht.“ |
| Werbeton, Jugendsprache | „zu verheerenden Kombinationen“, „krass“ | nüchtern |
