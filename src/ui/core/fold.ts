/**
 * Einziger Helfer für Umbrüche in langen Wörtern: setzt weiche Trennstriche (U+00AD) an die Wortfugen, „Händler|kaftan“, „Nacht|wächter|laterne“.
 * Nur für sichtbaren Text, nie für Kennungen, Vergleiche, Eingaben, Spielstände oder `aria-label`. Mehrfaches Anwenden ändert nichts.
 * Kein Browserwörterbuch: `hyphens: auto` trennt je nach Gerät anders (docs/befunde/texte-u1.md). tests/ui.fold.test.ts geht alle Namen durch;
 * meldet er ein neues Wort, gehört dessen hinterer Teil in die Liste.
 */
/** Wortteile, klein geschrieben und ohne Beugung: Vor jedem, der nicht am Anfang steht, liegt eine Fuge */
const PARTS = `
abdrück ablösung abwehr abzeichen amulett angriff anhänger anker ankunft antwort anzünder arbeit arbeiter arbeiterin armig aufgabe aufgang aufsteher
auftrag aufzug auge ausflug ausgang auster axt backstube bahn band bank bann barren bauch bauer baum becher becken beere begleiter bein beinling
beiseite bericht bernstein beschlag bestie beutel bewohner bild bilder bildnis binde binder bindung biss blatt blech blick blitz blut blüte bock bogen
bohrer bollwerk bolzen boot bote brand brau brech brecher brenner brett brevier brief brille bringer brocken brot bruch brunnen brust brücke buch
buchstabe bug bund burg bäcker bänke bäuerin bücher bündel büste chance chronik collier damm dauer deck degen dend dieb diebin diener docht dolch
donner dorf dorn dreher dreizack druck duft durstig dämmerung dürstig eingang eintreiber eisen eltern engel enter erbe ernte erprobt essenz explosion
fackel faden fahne fahrer fahrt fall falle fallen falter fang fass faust feder feger feier feind feld fels fenster fessel fest fetisch feuer feuerwerk
figur filter finger finsternis fischer fischerin flamme flasche flechte fleck fledermaus flegel fleisch flicker flieger fliese fluch flucht flug flut
fläschchen flügel flüster fokus folge foliant forderung fracht frau fresser freundschaft friedhof frost frösche fuge fund funke furche futter fuß
fächer fäller fänge fässer fäust fäustling führer führung fürst fürstin gabel galgen gamasche gang garnitur garten gasse gast gebunden geburt gedicht
gefallen gefroren gefährte gegner gehend geist geladen gelage geläut gelübde gericht gesang geschlossen geselle gesellschaft gesicht gestell gewand
geweih gewicht gewirr gewitter gezeit gießer gift gitter glas glied glocke glut glöckchen glück gold gott grab graben grad granate grat greifen griff
groschen grotte grube grund gruppe gräber gräfin gurt gut gänger götze gürtel haar haber haberin hafen haft hagel hain haken halle halt halter hammer
hand handschuh harnisch haube hauch hauer haufen hauptfrau haus haushalt haut hecke heft heide heiler heim heimat heimer helfer helm hemd hemmer herd
hering herr herz hexe hieb himmel hirsch hirt hof holm holz horn hose hund hundert hunger hut händ händler händlerin häus höhle hügel hüter hütte insel
jagd joch juwel jäger kaftan kai kammer kampf kanne kanonen kante kapelle kapitel kapuze karren karte kasten kater kehrend keil kelle keller kerker
kerze kessel kette kiel kind kiste klammern klaue kleid klinge klippe klopf kloster klumpen knauf knecht knochen knopf knoten kobold kodex kohle
kommando kompass kontroll kontrolle kopf koralle korb korn krabbe kraft kralle kranz kreis kreuz krieger kristall kritisch krone krug kräut kufe kugel
kunst kuppel kuss kutsche käfer käfig käse könig körb kübel küche küste labium laden laderampe ladung lager lampe land lanze laterne lauf lawine leder
lehrling leib leiche leine leinen leiter lender lesen leser leuchte leute licher lichkeit licht lichtung lied ligenz linge linse loch loren lot luft
lunte läden läufer löffel löscher lösung macher machung magie mahl mal mann mantel maske mauer maul medaillon meer meister messer messing milch mischer
mitra mittel mond moor mosaik motte mulde mus muschel musik mutter mäuschen mäuse möwe mühle müller münze mütze nacht nadel nagel napf natter nebel
nest netz niete nova näg oberteil ofen ohr opfer orakel orden ordnung ort paar pakt palast panzer partner pass peitsche perle perücke pfad pfahl pfeife
pfeil pfennig pflug pflüg pforte pfütze phiole pilz planken platscher platte platz plätz plündern portal post pracht prediger preis priester prinz
probe prüfung pulver punkt puppe quartier quell quelle rad rahmen ramme rand ranke rapier rast ration raub rauch raum raupe raureif rausch reaktion
regal regen regene register reifen reigen reihe reiher reiter reißen rend richter riegel riemen riese riff rind rinde ring ringe riss ritt ritter
ritual ritus robe rock rohr rolle rose rost rotte ruf rufer ruhe ruhm ruine rumpf rune rute rutschen räder rätsel räuber räum räumer röck rücken
rückgabe rümpf rüstung saal sack sagen salat salve salz samkeit sammler sammlung sand sandale satz schacht schachtel schaden schaft schafter schakal
schal schale schamane schar schatten schatulle schatz schau schauer scheibe schein schelle scherbe schere scheuche schicht schicksal schieben schiene
schießen schiff schiffchen schild schirm schlacke schlaf schlag schlagen schlamm schlange schlauch schleier schleife schleppe schlepper schleuse
schlicht schließer schlitten schloss schlot schlucht schluss schläfer schläg schlöss schlüssel schmelzer schmettern schmied schmiede schmuck schmuggler
schnalle schnappen schnecke schnee schneid schneider schneise schnell schnitt schnitter schnitzer schnur schorn schramme schrank schrauben schreck
schrei schreiber schrein schrieben schrift schritt schub schuh schuld schuppe schurz schuss schutz schwall schwamm schwarm schwelle schwert schwester
schwinden schwinge schwung schwur schädel schärpe schürze schüss schütt schütze see seele segel segen seher seherin sehne seide seil seite senke sense
sichel sicht sieder siedler siegel silber skarabäus socke sog sohle soldat sonne spalte spalter span speer speicher spender sperre spiegel spiel
spieler spieß spinne spinner spitze splitter spore sprache sprenger spring springen spruch sprung spule spur staat stab stachel stadt stahl stall
stampfen stand standarte stange starre statue staub steg stein stelle steller stern steuer stich stiefel stiege stier still stimme stirn stock stoff
stollen stoß strafe strahl strand straße strecke streckung streich streifen strick strom strömung stube stufe stuhl stulpe stumpf stunde sturm sturz
stäb ständer stätte stück stürm stütze suche sucher sumpf suppe säbel säcke säge sänger sängerin säule sünde tablett tafel tag takt tal talg talisman
tang tanz tasche tau taucher tausch tausend teich teil teller tempel tempo teppich terlich teufel tier tisch toben tochter tod tor totem trank traum
treffer treiber treppe treter treue trisiert tritt trommel trommler tropfen trost truhe trupp truppe träger träne tränk tuch turm tänzer tür türm ufer
uhr umhang umhäng unter urne urteil vater verband verkäufer verkürzung vers verwalter vieh viertel vogel volk vorhang vögel wache wacht waffe wagen
wald wall walze wams wand wanderer wandern wanne wappen warten wasser weberin wechsel weg wehr weib weide weih wein weis welle welt wende wender werfer
werft werk werkzeug wette wetter wickel wiese wild wimpel wind winter wirbel wirt wirtin woge wolf wolke wolle wort wucht wunde wunsch wurf wurm wurzel
wut wächter wälz wärme wärter würf würfel würm würmchen wüste zahl zahlung zahn zange zapfen zauber zaun zeichen zeichnung zeit zeitung zelt zepter
ziegel ziel zimmer zinne zins zirkel zorn zug zugreif zunft zunge zweig zwerg zwilling zwölf zähler zähn züg zünder zündung öl übung`;
/** Vorsilben für lange Wörter ohne Fuge: „Ver|teidigung“ */
const LEADS = 'heran heraus herum hervor nieder zurück zusammen unter über auf aus ein fest vor ver zer ent er be ge un an ab weg zu';
const SHY = '\u00ad', any = (words: string) => `(?:${words.trim().split(/\s+/).sort((a, b) => b.length - a.length).join('|')})`, part = any(PARTS);
/* Von links gelesen und verbraucht: In „Schattenklinge“ zählt „klinge“, das „linge“ darin nicht mehr. */
const SEAM = new RegExp(`(?<=^|^..+)${part}(?:e[mnrs]?|ern|n|s|innen|in)??(?=$|${part})`, 'giu'), LEAD = new RegExp(`^(${any(LEADS)})(\\p{L}+)`, 'iu');
export const fold = (text: string): string => text.replace(/[\p{L}\u00ad]{9,}/gu, (word) => word.includes(SHY) ? word
  : word.replace(SEAM, (m, at: number) => (at ? SHY : '') + m).replace(LEAD, (piece, lead: string, rest: string) => (piece.length > 10 ? lead + SHY + rest : piece)));
