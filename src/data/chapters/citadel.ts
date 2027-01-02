/**
 * Kapitel 5: Die Zitadelle der Eclipse. Erst durch das Tor, dann herausfinden, wo die Kette hängt und wer den Schlüssel hat, dann die Winden im
 * Nordturm anhalten, damit die Kette locker wird. Erst danach fallen die Anker, und nur noch das Herz der Eclipse hält die Sonne fest.
 */
import { citadelBack } from './back';
import type { ChapterDef } from './types';

export const citadel: ChapterDef = {
  region: 'citadel', bossLevel: 26,
  stages: [
    {
      level: 21, name: 'Die äußeren Höfe',
      story: {
        id: 'cit_gate', kind: 'hold', by: 'veyra', name: 'Das Tor der Splitter', what: 'Schlösser', sites: ['q_cit_gate'],
        beats: ['levers', 'winch', 'guard'], acts: [
          { look: 'chain_pillar', line: 'Löst die Ketten am ersten Schloss', prompt: 'Kette lösen', call: 'Ketten sperren das erste Schloss. Die leuchtende ist als Nächste dran!', done: 'Die Ketten sind ab. Setzt den Splitter ein!' },
          { line: 'Kurbelt das zweite Schloss hoch', call: 'Das zweite Schloss ist im Boden versenkt. Dreht die Kurbel!', done: 'Das Schloss ist oben. Setzt den Splitter ein!' },
          null,
        ],
        why: 'Das innere Tor der Zitadelle hat drei Schlösser. In jedes gehört ein Splitter der Sonne. Den vierten braucht Reesa für das Portal.',
        mark: { look: 'rune_stone', prompt: 'Splitter einsetzen', hold: 1.8, lit: true },
        // Die Glut aus Reesas Feuer hält die Splitter im Schloss warm, solange das Tor langsam aufgeht
        keep: {
          look: 'rune_stone', stock: 'brazier', name: 'Das letzte Schloss', short: 'Schloss', bring: 'Geht zum letzten Schloss', start: 'Setzt den dritten Splitter ein', prompt: 'Splitter einsetzen',
          seen: 'Das Tor geht langsam auf! Folgt dem Pfeil, von dort kommen sie!', feed: 'Glut nachlegen', fell: 'Der Splitter ist herausgefallen. Setzt ihn wieder ein!', again: 'Setzt den Splitter wieder ein', retry: 'Splitter wieder einsetzen',
          lost: 'Das Tor ist wieder zugefallen. Der Auftrag ist gescheitert.', boon: 'Das Tor ist halb offen',
        },
        goal: 'Setzt die Splitter ein', found: ['Der Splitter vom Hohlen Hirsch passt! Das erste Schloss ist offen.', 'Der Splitter aus Valtheris passt! Jetzt fehlt nur noch der vom Orakel.', 'Alle drei Schlösser sind offen!'],
        then: 'Beschützt das Schloss, bis das Tor offen ist', won: 'Das Tor steht offen und geht nicht mehr zu. Ihr seid in der Zitadelle!',
      },
    },
    {
      level: 22, name: 'Das Haus der Sonnenhüter',
      story: {
        id: 'cit_diary', kind: 'escort', by: 'ysolde', name: 'Das Dienstbuch der Sonnenhüter', what: 'Seiten', sites: ['q_cit_diary'],
        beats: ['clues', 'sleepers', 'lure'], acts: [
          { look: 'bookshelf', line: 'Findet das Regal der Sonnenhüter', call: 'Ysolde sucht das Regal der Sonnenhüter. Nur eines ist das richtige. Folgt ihren Fußspuren am Boden!', done: 'Das ist es! Ysolde fängt an zu lesen.' },
          { line: 'Schleicht mit Ysolde an den Rittern vorbei', call: 'Die Ritter schlafen hier zwischen den Büchern. Geht langsam und schlagt nicht zu!' },
          { look: 'barrel', line: 'Lockt die Wachen zu den Ölfässern', call: 'Neben den Regalen steht Lampenöl. Lockt die Wachen dorthin!' },
        ],
        why: 'Niemand weiß, wo die Kette der Sonne festgemacht ist. Ysolde glaubt, dass es im Dienstbuch der Sonnenhüter steht, und will selbst mitkommen.',
        mark: { look: 'bookshelf', prompt: '', npc: 'ysolde' },
        talk: ['Das Haus der Sonnenhüter! Hier hat hundert Jahre lang niemand mehr ein Buch aufgeschlagen.', 'Wenn die beiden so ordentlich waren wie ich, steht alles nach Datum. Gleich nebenan geht es weiter!', 'Jetzt fehlt nur noch das Dienstbuch selbst. Es müsste im Kuppelsaal liegen!', 'Sie wollten nie jemandem wehtun. Kommt, das müssen die anderen erfahren!'],
        goal: 'Begleitet Ysolde zu den Regalen', found: ['Ysolde liest vor: „Die Kette hängt an zwei Ankern hinter dem Nordturm.“', 'Ysolde liest vor: „Den Schlüssel zum Nordturm hat der Kettenmeister.“', 'Ysolde liest leise: „Wir wollen niemandem wehtun. Bitte helft uns!“'],
        then: 'Bringt Ysolde zur Turmtreppe', won: 'Ysolde ist in Sicherheit. Jetzt wisst ihr, wo die Anker sind und wer den Schlüssel hat.',
      },
    },
    {
      level: 23, name: 'Die Kettenhallen',
      story: {
        id: 'cit_master', kind: 'hunt', by: 'veyra', name: 'Der Kettenmeister', what: 'Kämpfe', sites: ['q_cit_master'],
        beats: ['lure', 'bridge', 'duel'], acts: [
          { look: 'chain_link', line: 'Lockt den Kettenmeister unter die Lasten', call: 'Über euch hängen schwere Lasten an Ketten. Lockt ihn darunter!' },
          { mode: 'bridge', call: 'Die Zugbrücke ist unten, und er will hinüber. Lasst ihn nicht zur Ruhe kommen!' },
          { foe: 'chain_master', call: 'Weiter kann er nicht fliehen. Hier ist die Kette der Sonne festgemacht!' },
        ], foe: 'chain_master',
        why: 'Der Kettenmeister hat den Schlüssel zum Nordturm. Er gibt ihn nicht her, denn er glaubt, dass die freie Sonne alles verbrennt.',
        goal: 'Findet den Kettenmeister', found: ['Er zieht sich an einer Kette davon! Folgt ihm.', 'Er ist schwer verletzt und flieht noch einmal!'],
        won: 'Der Kettenmeister ist besiegt. Ihr habt den Schlüssel zum Nordturm!',
      },
    },
    {
      level: 24, name: 'Der Nordturm',
      story: {
        id: 'cit_tower', kind: 'free', by: 'brannoc', name: 'Die Winden im Nordturm', what: 'Gefangene', sites: ['q_cit_tower'],
        beats: ['winch', 'falling', 'levers'], acts: [
          { mode: 'lower', line: 'Kurbelt den ersten Käfig herunter', call: 'Der Käfig hängt an der unteren Winde. Dreht die Kurbel!', done: 'Der Käfig ist unten. Brecht ihn auf!' },
          { mode: 'chain_link', line: 'Weicht den Kettengliedern aus', call: 'Die Kette reißt, und Glieder fallen herunter! Achtet auf den Boden!' },
          { line: 'Haltet die obere Winde an', prompt: 'Hebel umlegen', call: 'Die obere Winde hat Bremsen. Der leuchtende Hebel ist als Nächster dran!', done: 'Die Winde steht. Brecht den Käfig auf!' },
        ],
        why: 'Drei Gefangene müssen im Nordturm die Winden drehen, die die Kette spannen. Sind sie frei, hängt die Kette locker, sagt Brannoc.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Gefangenen', found: ['Der Erste ist frei, und die untere Winde steht still. Zwei drehen sich noch.', 'Auch die mittlere Winde steht still. Eine dreht sich noch.', 'Alle Winden stehen still! Bringt die drei durch den Kettenschacht hinaus!'],
        then: 'Bringt die Gefangenen zum Kettenschacht', won: 'Alle drei sind in Sicherheit, und die Kette hängt endlich locker.',
      },
    },
    {
      level: 25, name: 'Die Anker der Kette',
      story: {
        id: 'cit_anchors', kind: 'seals', by: 'brannoc', name: 'Die Anker der Kette', what: 'Bolzen', sites: ['q_cit_anchors'],
        beats: ['lure', 'levers', 'bridge'], acts: [
          { look: 'barrel', line: 'Lockt die Wachen zu den Pulverfässern', call: 'Hier lagert Sprengpulver für die Kette. Lockt die Wachen dorthin!' },
          { look: 'mooring', line: 'Löst die Halterungen am zweiten Bolzen', call: 'Der zweite Bolzen steckt fest. Löst die Halterungen, die leuchtende zuerst!' },
          { mode: 'bridge', look: 'mooring', line: 'Löst das Seil der Zugbrücke', call: 'Die Zugbrücke zur Spitze der Plattform ist oben. Löst das Seil!' },
        ],
        why: 'Zwei Anker halten die Kette der Sonne, und drei Bolzen halten die Anker im Fels. Die Kette ist jetzt locker. Schlagt die Bolzen heraus!',
        mark: { look: 'chain_pillar', prompt: '' },
        goal: 'Schlagt die Bolzen heraus', found: ['Der erste Bolzen ist heraus. Die Anker wackeln schon!', 'Der zweite Bolzen ist heraus, und ein Anker fällt!', 'Beide Anker sind gefallen, und die Plattform bricht! Lauft zur Spitze des Ankerarms!'],
        then: 'Lauft zur Spitze des Ankerarms', won: 'Jetzt hält nur noch das Herz der Eclipse die Sonne fest!',
      },
    },
  ],
  boss: {
    id: 'cit_heart', kind: 'boss', by: 'veyra', name: 'Das Herz der Eclipse', what: 'Boss', sites: ['q_cit_heart'],
    why: 'Im Herzen der Eclipse sind die beiden Sonnenhüter gefangen. Zerschlagt das letzte Stück der Kette, dann sind sie frei. Und die Sonne auch.',
    goal: 'Geht zum Herzen der Eclipse', found: [], won: 'Die Sonne ist frei!',
  },
  pool: [
    {
      id: 'cit_seeds', kind: 'salvage', by: 'corvin', name: 'Saatgut für morgen', what: 'Fässer', sites: ['q_cit_seeds'],
      beats: ['nest', 'winch', 'runner'], acts: [
        { line: 'Zerschlagt die Kerne zwischen dem Weizen', call: 'Zwischen dem Weizen sind Risse offen. Zerschlagt ihre Kerne, sonst kommen immer mehr!', done: 'Hier kommt nichts mehr heraus. Holt das Fass!' },
        { mode: 'lower', line: 'Kurbelt das Fass vom Dachbalken', call: 'Das Fass mit den Bohnen hängt oben unter dem Glasdach. Dreht die Kurbel!' },
        { name: 'Der Samendieb', line: 'Holt das Fass mit den Tomatensamen zurück', call: 'Ein Schattenjäger rennt mit dem Fass davon! Holt ihn ein!' },
      ],
      why: 'Sobald die Sonne scheint, will jeder etwas anpflanzen. In den Gewächshäusern liegt trockenes Saatgut, und Corvin will es vor allen anderen.',
      mark: { look: 'barrel', prompt: 'Fass aufheben', hold: 0.8 },
      goal: 'Bringt das Saatgut zum Karren', found: ['Ein Fass Weizen ist verladen. Zwei fehlen noch.', 'Ein Fass Bohnen ist verladen. Eines fehlt noch.', 'Und Tomatensamen! Corvin wird tanzen. Aber die Wachen haben euch entdeckt!'],
      then: 'Verteidigt das Saatgut im Obstgarten', won: 'Weizen, Bohnen und Tomaten. Das reicht für einen großen Garten.',
    },
    {
      id: 'cit_iron', kind: 'traces', by: 'brannoc', name: 'Eisen aus der Kette', what: 'Kettenstücke', sites: ['q_cit_iron'],
      beats: ['falling', 'winch', 'duel'], acts: [
        { mode: 'chain_link', line: 'Weicht den Kettengliedern aus', call: 'Über euch lösen sich Kettenglieder! Achtet auf den Boden!' },
        { mode: 'lift', target: 'sun_link', line: 'Kurbelt das glühende Glied hoch', call: 'Das nächste Glied glüht noch und hängt zu tief. Dreht die Kurbel!' },
        { foe: 'cursed_knight', name: 'Der Eisenwächter', mode: 'charge' },
      ],
      why: 'Nur Eisen aus der Kette ist so hart wie die Kette selbst. Über dem Abgrund hängt ein Stück davon. Brannoc braucht drei Teile für eure Waffen.',
      mark: { look: 'chain_pillar', prompt: 'Kettenstück abschlagen', hold: 1.8 },
      goal: 'Sammelt Eisen aus der Kette', found: ['Das erste Stück ist ab. Es ist schwerer, als es aussieht.', 'Das zweite Stück ist ab. Das Klirren hat jemand gehört!', 'Das dritte Stück ist ab. Jetzt kommen sie alle!'],
      then: 'Besiegt die Wachen', won: 'Brannoc hat genug Eisen. Eure Waffen werden härter als die Kette.',
    },
    {
      id: 'cit_clocks', kind: 'traces', by: 'ysolde', name: 'Zwölf nach fünf', what: 'Uhren', sites: ['q_cit_clocks'],
      beats: ['levers', 'clues', 'nest'], acts: [
        { look: 'pipes', line: 'Dreht die Ventile der Wasseruhr auf', call: 'In der Wasseruhr ist kein Wasser mehr. Dreht die Ventile auf, das leuchtende zuerst!', done: 'Das Wasser läuft wieder. Lest die Uhr ab!' },
        { look: 'sundial', line: 'Findet die Uhr, die noch richtig steht', call: 'Hier stehen mehrere Uhren, aber nur eine ist echt. Folgt den Spuren des Uhrmachers am Boden!' },
        { line: 'Zerschlagt die Kerne an der großen Uhr', call: 'An der großen Uhr sind Risse offen. Zerschlagt ihre Kerne, sonst kommen immer mehr!' },
      ],
      why: 'Als Karhaz die Sonne anketten ließ, blieben in der Zitadelle drei Uhren stehen. Ysolde braucht die genaue Uhrzeit für ihr Buch.',
      mark: { look: 'sundial', prompt: 'Uhr ablesen', hold: 1.4 },
      goal: 'Lest die alten Uhren ab', found: ['Die erste Uhr steht auf zwölf nach fünf.', 'Die zweite Uhr steht auch auf zwölf nach fünf. Ihr hört Schritte!', 'Zwölf nach fünf, auch hier. Mitten im Sonnenaufgang! Jetzt haben sie euch entdeckt.'],
      then: 'Besiegt die Wachen', won: 'Jetzt weiß Ysolde genau, wann es dunkel wurde: um zwölf nach fünf.',
    },
    {
      id: 'cit_heralds', kind: 'free', by: 'veyra', name: 'Schon wieder die Boten', what: 'Boten', sites: ['q_cit_heralds'],
      beats: ['sleepers', 'winch', 'duel'], acts: [
        { line: 'Schleicht zum Käfig, ohne die Wärter zu wecken', call: 'Die Wärter schlafen. Geht langsam und schlagt nicht zu!' },
        { line: 'Kurbelt den Käfig herauf', call: 'Der zweite Bote hängt im Käfigaufzug fest. Dreht die Kurbel!', done: 'Der Käfig ist oben. Brecht ihn auf!' },
        { foe: 'cursed_knight', name: 'Der Schließer', mode: 'guard' },
      ],
      why: 'Reesas drei Boten sollten im ganzen Tal von der Sonne erzählen. Akolythen haben sie in den Kerker gesperrt. Ja, es sind dieselben drei.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. Er wird ein bisschen rot.', 'Zwei Boten sind frei. Einer sitzt noch, ganz unten.', 'Alle drei sind wieder frei. Bringt sie durch die Ausfallpforte hinaus!'],
      then: 'Bringt die Boten zur Ausfallpforte', won: 'Die Boten sind frei und laufen gleich weiter. Bald weiß es das ganze Tal.',
    },
    {
      id: 'cit_band', kind: 'free', by: 'corvin', name: 'Die Musik ist weg', what: 'Musikanten', sites: ['q_cit_band'],
      beats: ['sleepers', 'ally', 'lure'], acts: [
        { line: 'Schleicht an den schlafenden Dienern vorbei', call: 'In der Garderobe schlafen die Diener. Geht langsam und schlagt nicht zu!' },
        { npc: 'lost_soul', name: 'Die Tänzerin', line: 'Helft der Tänzerin', call: 'Auf dem Tanzboden wehrt sich eine Seele gegen die Wachen. Helft ihr!', done: 'Die Tänzerin kämpft jetzt an eurer Seite.' },
        { look: 'barrel', line: 'Lockt die Wachen zu den Weinfässern', call: 'In den Fässern gärt hundert Jahre alter Wein. Lockt die Wachen dorthin!' },
      ],
      why: 'Corvin hat drei Musikanten bestellt, damit im Hof endlich jemand Musik macht. Sie sind falsch abgebogen und sitzen in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Musikanten', found: ['Der Trommler ist frei. Er hat noch beide Stöcke.', 'Die Flöte ist auch dabei. Eine Geige fehlt noch.', 'Die Musik ist vollzählig. Bringt alle hinaus in den Hof!'],
      then: 'Bringt die Musikanten in den Hof', won: 'Die Musik ist gerettet. Corvin wünscht sich gleich ein Lied.',
    },
    {
      id: 'cit_beacon', kind: 'hold', by: 'talla', name: 'Ein Zeichen für das Tal', what: 'Holz und Feuer', sites: ['q_cit_beacon'],
      beats: ['falling', 'runner', 'guard'], acts: [
        { mode: 'arrow_volley', line: 'Weicht den Pfeilen aus und holt das Holz', call: 'Sie schießen von der Mauer herunter! Achtet auf den Boden!' },
        { look: 'firewood', name: 'Der Holzdieb', line: 'Holt das Brennholz zurück', call: 'Ein Schattenjäger rennt mit dem Brennholz davon! Holt ihn ein!' },
        null,
      ],
      why: 'Im Tal glaubt niemand, dass ihr oben in der Zitadelle kämpft. Talla sagt: Macht auf dem Signalturm ein Feuer, das alle sehen!',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es zum Signalturm!', 'Das ganze Tal weiß jetzt, dass ihr hier oben kämpft.'],
      then: 'Haltet das Feuer am Brennen', won: 'Unten im Tal zünden sie jetzt auch Feuer an. Sie haben euch gesehen!',
    },
    {
      id: 'cit_dark', kind: 'dark', by: 'veyra', name: 'Die dunkelste Stunde', what: 'Risse', sites: ['q_cit_dark'],
      beats: ['nest', 'falling', 'duel'], acts: [
        { line: 'Zerschlagt die Kerne der kleinen Risse', call: 'Um den Riss sind drei kleinere offen. Zerschlagt zuerst ihre Kerne!' },
        { line: 'Weicht den schwarzen Splittern aus', call: 'Aus dem Riss fallen schwarze Splitter! Achtet auf den Boden!' },
        { foe: 'cursed_knight', name: 'Der Kerzenlöscher', mode: 'fury' },
      ],
      why: 'Im Kreuzgang der Zitadelle sind drei Risse offen, und gestern stand ein Schattenjäger vor dem Hoftor. Schließt wenigstens einen, bittet Reesa.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Hinter dem letzten wird es richtig gefährlich!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Vor dem Hoftor bleibt es heute Nacht ruhig.',
    },
    {
      id: 'cit_crystals', kind: 'seals', by: 'ysolde', name: 'Die dunklen Kristalle', what: 'Kristalle', sites: ['q_cit_crystals'],
      beats: ['falling', 'clues', 'nest'], acts: [
        { mode: 'icicle', line: 'Weicht den Kristallen aus', call: 'Von der Decke brechen Kristalle! Achtet auf den Boden!' },
        { look: 'crystal_violet', line: 'Findet den Kristall, der das Licht schluckt', call: 'Zwischen den Spiegeln stehen mehrere Kristalle. Nur einer schluckt das Licht. Folgt der Spur am Boden!' },
        { line: 'Zerschlagt die Kerne um den Kristall', call: 'Um den letzten Kristall sind Risse offen. Zerschlagt zuerst ihre Kerne!' },
      ],
      why: 'Drei Kristalle saugen in der Grotte unter der Zitadelle das Licht auf. Ysolde sagt: Zerschlagt sie, sonst seht ihr am Ende die Hand vor Augen nicht.',
      mark: { look: 'crystal_violet', prompt: '' },
      goal: 'Zerschlagt die Kristalle', found: ['Der erste Kristall ist zersprungen. Zwei fehlen noch.', 'Zwei sind zersprungen. Hier wird es schon heller!', 'Alle Kristalle sind zersprungen! Jetzt sehen euch auch die Wachen. Lauft zum Lichtschacht!'],
      then: 'Lauft zum Lichtschacht', won: 'In der Grotte ist es wieder hell genug, um seine Füße zu sehen.',
    },
    {
      id: 'cit_poison', kind: 'seals', by: 'veyra', name: 'Gift für unseren Brunnen', what: 'Giftkrüge', sites: ['q_cit_poison'],
      beats: ['runner', 'lure', 'nest'], acts: [
        { look: 'urn', name: 'Der Giftmischer', line: 'Holt den Giftmischer ein', call: 'Einer läuft mit dem Krug davon! Holt ihn ein, bevor er Hilfe findet!' },
        { look: 'barrel', line: 'Lockt die Akolythen zu den Fässern', call: 'Das Zeug in den Fässern brennt. Lockt die Akolythen dorthin!' },
        { line: 'Zerschlagt die Kerne im Giftlager', call: 'Im Giftlager sind Risse offen. Zerschlagt zuerst ihre Kerne!' },
      ],
      why: 'Akolythen brauen im Sudhaus Gift und wollen es in unseren Brunnen schütten. Zerschlagt die Krüge, bevor sie aufbrechen!',
      mark: { look: 'urn', prompt: '' },
      goal: 'Zerschlagt die Giftkrüge', found: ['Der erste Krug ist zerschlagen. Zwei fehlen noch.', 'Zwei Krüge sind zerschlagen. Einer fehlt noch.', 'Das ganze Gift ist ausgelaufen, und der große Kessel kocht über! Lauft zum Brunnenschacht!'],
      then: 'Lauft zum Brunnenschacht', won: 'Das Gift ist weg. Aus unserem Brunnen kann man weiter trinken.',
    },
    {
      id: 'cit_altars', kind: 'seals', by: 'maera', name: 'Gebete um die Nacht', what: 'Altäre', sites: ['q_cit_altars'],
      beats: ['sleepers', 'clues', 'ally'], acts: [
        { foe: 'eclipse_acolyte', mode: 'pray', line: 'Schleicht an den Betenden vorbei', call: 'Die Akolythen beten mit geschlossenen Augen. Geht langsam und schlagt nicht zu!' },
        { look: 'altar', line: 'Findet den Altar, an dem gebetet wird', call: 'Hier stehen mehrere Altäre, aber nur an einem wird gebetet. Folgt den Fußspuren!' },
        { npc: 'lost_soul', name: 'Die alte Küsterin', line: 'Helft der Küsterin', call: 'Die Seele der Küsterin verteidigt ihre Kapelle ganz allein. Helft ihr!', done: 'Die Küsterin kämpft jetzt an eurer Seite.' },
      ],
      why: 'In der Kapelle beten Akolythen an drei Altären um ewige Dunkelheit. Maera betet seit Jahren dagegen an und hätte gern Verstärkung.',
      mark: { look: 'altar', prompt: '' },
      goal: 'Zerstört die Altäre', found: ['Der erste Altar ist zerstört. Zwei fehlen noch.', 'Zwei Altäre sind zerstört. Einer fehlt noch.', 'Alle Altäre sind zerstört! Das nehmen sie euch übel. Lauft in den Kreuzhof!'],
      then: 'Lauft in den Kreuzhof', won: 'Hier betet niemand mehr um die Nacht. Jetzt betet nur noch Maera.',
    },
    {
      id: 'cit_knight', kind: 'hunt', by: 'talla', name: 'Der Schwarze Ritter', what: 'Kämpfe', sites: ['q_cit_knight'],
      beats: ['ally', 'falling', 'duel'], acts: [
        { npc: 'talla', name: 'Talla', line: 'Kämpft an Tallas Seite', call: 'Talla ist vorausgelaufen und kämpft schon! Helft ihr!', done: 'Talla bleibt bei euch, bis der Ritter besiegt ist.' },
        { mode: 'arrow_mark', line: 'Weicht den Speeren aus', call: 'Von den Tribünen fliegen Speere! Achtet auf den Boden!' },
        { foe: 'black_knight', call: 'Der Schwarze Ritter wartet auf der Turnierbahn!' },
      ], foe: 'black_knight',
      why: 'Ein Ritter in schwarzer Rüstung wartet auf dem Turnierplatz. Vor Jahren hat er draußen Tallas beste Schülerin getötet. Lasst ihn nicht davonkommen!',
      goal: 'Findet den Schwarzen Ritter', found: ['Er weicht zurück! Folgt ihm über das Feld der Banner.', 'Sein Schild ist zerbrochen! Jetzt reitet er zur Turnierbahn. Hinterher!'],
      won: 'Der Schwarze Ritter ist besiegt. Talla wird heute laut singen.',
    },
    {
      id: 'cit_preacher', kind: 'hunt', by: 'ysolde', name: 'Der Nachtprediger', what: 'Kämpfe', sites: ['q_cit_preacher'],
      beats: ['sleepers', 'clues', 'duel'], acts: [
        { foe: 'eclipse_acolyte', line: 'Schleicht an seinen Zuhörern vorbei', call: 'Seine Zuhörer sind eingeschlafen. Lasst sie schlafen, sonst helfen sie ihm!' },
        { call: 'Der Prediger steht auf einmal dreimal da!' },
        { foe: 'night_preacher', call: 'Auf der Kanzel ist Schluss. Von hier kommt er nicht mehr weg!' },
      ], foe: 'night_preacher',
      why: 'Ein Akolyth erzählt jede Nacht, dass die Sonne böse ist. Zwei Leute aus unserem Hof glauben ihm schon. Ysolde ist empört.',
      goal: 'Findet den Nachtprediger', found: ['Er löst sich in Schatten auf! Folgt ihm zum nächsten Rang.', 'Ihm gehen die Worte aus, und er flieht auf seine Kanzel!'],
      won: 'Der Nachtprediger schweigt. Niemand erzählt mehr Lügen über die Sonne.',
    },
    {
      id: 'cit_prowler', kind: 'hunt', by: 'corvin', name: 'Der Schleicher', what: 'Kämpfe', sites: ['q_cit_prowler'],
      beats: ['clues', 'runner', 'duel'], acts: [
        { call: 'Hier oben sehen alle Schatten aus wie er!' },
        { line: 'Holt den Schleicher ein', call: 'Er rennt über die Dächer davon! Holt ihn ein!' },
        { foe: 'prowler', call: 'Hier hortet er alles, was er Corvin gestohlen hat. Er sitzt in der Falle!' },
      ], foe: 'prowler',
      why: 'Ein Schattenjäger schleicht jedem nach, der durch das Portal geht. Sein Versteck ist auf den Dächern. Corvin schläft vor Angst nicht mehr.',
      goal: 'Findet den Schleicher', found: ['Er springt aufs nächste Dach! Folgt ihm.', 'Er hinkt und flieht in sein Versteck!'],
      won: 'Der Schleicher ist besiegt. Corvin schaut trotzdem noch einmal nach.',
    },
    {
      id: 'cit_blankets', kind: 'salvage', by: 'maera', name: 'Decken für alle', what: 'Bündel', sites: ['q_cit_blankets'],
      beats: ['sleepers', 'runner', 'lure'], acts: [
        { line: 'Holt die Decken, ohne die Wache zu wecken', call: 'Die Wache schläft mitten in ihrer Stube. Geht langsam und schlagt nicht zu!' },
        { name: 'Der Deckendieb', line: 'Holt das Bündel zurück', call: 'Ein Schattenjäger friert auch und rennt mit den Decken davon! Holt ihn ein!' },
        { look: 'brazier', line: 'Lockt die Wachen zu den Kohlebecken', call: 'In der Wärmestube stehen glühende Kohlebecken. Lockt die Wachen dorthin!' },
      ],
      why: 'Im Hof schlafen viele Gerettete auf dem Boden, und Maera hat schon ihr eigenes Bett verschenkt. In den Schlafsälen der Wache liegen genug Decken.',
      mark: { look: 'sacks', prompt: 'Bündel aufheben', hold: 0.8 },
      goal: 'Bringt die Decken zum Karren', found: ['Das erste Bündel ist verladen. Zwei fehlen noch.', 'Das zweite Bündel ist verladen. Eines fehlt noch, und die Wache sucht schon ihre Decken.', 'Alle Decken sind verladen! Jetzt ist die ganze Wache wach und will sie wiederhaben.'],
      then: 'Verteidigt die Decken im Wäschehof', won: 'Heute schläft niemand mehr auf dem Boden. Maera ist als Erste eingeschlafen.',
    },
    {
      id: 'cit_mirrors', kind: 'dark', by: 'maera', name: 'Der Spiegelsaal', what: 'Risse', sites: ['q_cit_mirrors'],
      beats: ['clues', 'levers', 'lure'], acts: [
        { look: 'rift', count: 3, prompt: 'Riss ansehen', line: 'Findet den echten Riss', call: 'Nur einer dieser Risse ist echt, die anderen sind Spiegelbilder. Zum echten führen Fußspuren!' },
        { look: 'blind_mirror', count: 3, prompt: 'Spiegel drehen', line: 'Dreht den leuchtenden Spiegel', call: 'Drei Spiegel halten den Riss offen. Dreht immer den, der gerade leuchtet!' },
        { look: 'glass_orbs', line: 'Lockt die Gegner an die Glaskugeln', call: 'In den Glaskugeln steckt noch altes Sonnenlicht. Lockt die Gegner dicht heran!' },
      ],
      why: 'Im Spiegelsaal der Zitadelle sind drei Risse offen, und in den Spiegeln sehen sie aus wie dreihundert. Maera wird schon vom Zählen müde. Schließt sie!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt die Risse im Spiegelsaal', found: ['Ein Riss ist zu, und hundert Spiegelbilder sind mit ihm verschwunden.', 'Zwei Risse sind zu. Der letzte ist im großen Tanzsaal.', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'In den Spiegeln seht ihr nur noch euch selbst. Maera sagt, ihr solltet auch mal schlafen.',
    },
    {
      id: 'cit_bread', kind: 'hold', by: 'brannoc', name: 'Brot für den Hof', what: 'Mehl, Hefe und Ofen', sites: ['q_cit_bread'],
      beats: ['clues', 'lure', 'guard'], acts: [
        { look: 'flour_sacks', line: 'Findet das frische Mehl', call: 'Hier stehen viele Säcke, aber nur in einem ist frisches Mehl. Folgt den Fußspuren des Bäckers!' },
        { look: 'barrel', line: 'Lockt die Wachen zu den Ölfässern', call: 'Im Vorratskeller steht Bratöl. Lockt die Wachen dorthin!' },
        null,
      ],
      why: 'Für so viele Leute reicht Brannocs Suppe nicht mehr. Die Akolythen haben Mehl, Hefe und einen riesigen Backofen. Backt dort Brot für den Hof!',
      mark: { look: 'flour_sacks', prompt: 'Zutat einpacken', hold: 1.2 },
      keep: {
        look: 'bread_oven', fire: true, stock: 'firewood', waves: 4, name: 'Der Backofen', short: 'Ofen', bring: 'Bringt Mehl und Hefe zum Backofen', start: 'Heizt den Backofen an', prompt: 'Ofen anheizen',
        seen: 'Der Ofen brennt, und das erste Brot ist drin! Folgt dem Pfeil, von dort kommen sie!', feed: 'Holz nachlegen', fell: 'Der Ofen ist aus. Heizt ihn wieder an!', again: 'Heizt den Ofen wieder an', retry: 'Ofen wieder anheizen',
        lost: 'Der Ofen ist kalt, und der Teig ist verdorben. Der Auftrag ist gescheitert.', boon: 'Frisches Brot gibt Kraft',
      },
      goal: 'Holt Mehl und Hefe', found: ['Die erste Zutat habt ihr. Eine fehlt noch.', 'Mehl und Hefe sind eingepackt. Bringt sie zum großen Backofen!', 'Das Brot ist fertig, und man riecht es im ganzen Haus.'],
      then: 'Haltet den Ofen heiß, bis das Brot fertig ist', won: 'Vierzig Brote! Brannoc hat sich bedankt und gleich drei davon gegessen.',
    },
    {
      id: 'cit_treasure', kind: 'escort', by: 'corvin', name: 'Zweihundert Eheringe', what: 'Kammern', sites: ['q_cit_treasure'],
      beats: ['levers', 'runner', 'duel'], acts: [
        { line: 'Legt den leuchtenden Hebel um', prompt: 'Hebel umlegen', call: 'Drei Hebel verriegeln die erste Kiste. Der leuchtende ist als Nächster dran!' },
        { look: 'sacks', name: 'Der Taschendieb', line: 'Holt den Sack mit den Eheringen zurück', call: 'Ein Dieb rennt mit den Eheringen davon! Holt ihn ein!' },
        { foe: 'colossus', name: 'Der Kassenwart', mode: 'charge', call: 'Der Kassenwart gibt nichts heraus! Er stürmt immer geradeaus. Lockt ihn gegen eine Wand!' },
      ],
      why: 'Karhaz hat den Leuten im Tal für seine Kette Gold und Eheringe weggenommen. Corvin will ihnen alles zurückbringen, und zwar umsonst.',
      mark: { look: 'crate', prompt: '', npc: 'corvin' },
      talk: ['Bleibt dicht bei mir! Es geht mir nicht um mich, sondern um das Gold. Gut, ein bisschen auch um mich.', 'Nebenan liegen die Eheringe. Wer nimmt den Leuten denn ihre Eheringe weg?', 'Ich habe noch nichts eingesteckt! Bitte erzählt das den anderen, mir glaubt es ja keiner.', 'So viel Gold, und nichts davon gehört mir. Mir ist ein bisschen schlecht.'],
      goal: 'Begleitet Corvin zu den Kisten', found: ['Corvin schreibt auf: vierzig Taschenuhren und ein silberner Löffel.', 'Corvin hat die Eheringe gezählt. Es sind zweihundert, und er ist auf einmal ganz still.', 'Corvin hat alles eingepackt. Bringt ihn schnell hinaus!'],
      then: 'Bringt Corvin zur Hintertreppe', won: 'Alle Ringe sind wieder bei ihren Familien. Den Löffel wollte niemand, den darf Corvin behalten.',
    },
    {
      id: 'cit_bride', kind: 'escort', by: 'maera', name: 'Hochzeit im Irrgarten', what: 'Bänke', sites: ['q_cit_bride'],
      beats: ['bridge', 'nest', 'ally'], acts: [
        { mode: 'thorns', look: 'stump', line: 'Schneidet die Hecke auf', prompt: 'Ranken durchschneiden', call: 'Die Hecke ist über den Weg gewachsen. Schneidet die Ranken durch!' },
        { look: 'thorns', line: 'Zerschlagt die Kerne in der Hecke', call: 'Aus der Hecke kriechen Schattlinge. Zerschlagt die Kerne, sonst kommen immer mehr!' },
        { npc: 'lost_soul', name: 'Der Bräutigam', line: 'Helft dem Bräutigam', call: 'Da ist er! Der Bräutigam kämpft ganz allein gegen die Wachen. Helft ihm!', done: '„Da bist du ja“, sagt der Bräutigam. „Ich habe mich nur kurz verlaufen.“' },
      ],
      why: 'Die Seele einer Braut findet keine Ruhe. Vor hundert Jahren hat sie ihren Bräutigam im Irrgarten verloren. Maera bittet euch: Bringt sie zu ihm!',
      mark: { look: 'garden_bench', prompt: '', npc: 'lost_soul', name: 'Die Braut' },
      talk: ['Hier wollten wir heiraten. Er ist vorausgelaufen, um mich im Pavillon zu überraschen.', 'Er konnte rechts und links noch nie unterscheiden. Darum hat er mir Zettel hingelegt.', 'Hört ihr das? Da singt jemand ganz furchtbar falsch. Das ist er!', 'Da vorn ist der Pavillon. Wir kommen hundert Jahre zu spät, aber wir kommen.'],
      goal: 'Begleitet die Braut zu den Bänken', found: ['Auf der Bank liegt ein Zettel: „Geh immer links herum, mein Schatz.“', 'Auf der zweiten Bank liegt noch ein Zettel: „Es war doch rechts.“', 'Die beiden haben sich wiedergefunden. Bringt sie zum Pavillon!'],
      then: 'Bringt das Brautpaar zum Pavillon', won: 'Die beiden haben geheiratet und sind Hand in Hand eingeschlafen. Maera hat geweint, aber vor Freude.',
    },
    {
      id: 'cit_telescope', kind: 'salvage', by: 'ysolde', name: 'Ein Fernrohr für Ysolde', what: 'Kisten', sites: ['q_cit_telescope'],
      beats: ['winch', 'clues', 'falling'], acts: [
        { mode: 'lower', line: 'Kurbelt die Kiste mit dem Rohr herunter', call: 'Die Kiste mit dem Rohr hängt oben unter der Kuppel. Dreht die Kurbel!' },
        { look: 'crate', line: 'Findet die Kiste mit der Linse', call: 'In diesen Kisten liegen Scherben, nur in einer ist die Linse noch heil. Folgt den Spuren am Boden!' },
        { mode: 'light_drop', line: 'Weicht den Sternschnuppen aus', call: 'Durch das offene Dach fallen Sternschnuppen! Achtet auf den Boden!' },
      ],
      why: 'Ysolde will jede Einzelheit aufschreiben, wenn die Sonne aufgeht. In der Sternwarte steht ein Fernrohr, zerlegt in drei Kisten. Das braucht sie.',
      mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Karren', found: ['Das Rohr ist verladen. Zwei Kisten fehlen noch.', 'Die Linse ist verladen, und sie ist ganz geblieben. Jetzt fehlt nur noch das Gestell.', 'Das Fernrohr ist komplett! Aber das Klappern hat die Wachen angelockt.'],
      then: 'Verteidigt das Fernrohr unter der Kuppel', won: 'Ysolde hat das Fernrohr gleich ausprobiert. Sie weiß jetzt, dass Corvin im Schlaf sein Gold zählt.',
    },
    {
      id: 'cit_novices', kind: 'free', by: 'veyra', name: 'Drei wollen nicht mehr', what: 'Novizen', sites: ['q_cit_novices'],
      beats: ['lure', 'falling', 'bridge'], acts: [
        { look: 'crystal_blue', line: 'Lockt die Wachen zu den Eiskristallen', call: 'Die Eiskristalle zerspringen, sobald ihnen jemand zu nahe kommt. Lockt die Wachen dorthin!' },
        { mode: 'icicle', line: 'Weicht den Eiszapfen aus', call: 'Von der Decke brechen Eiszapfen! Achtet auf den Boden!' },
        { mode: 'wall', look: 'blocks', line: 'Löst den Keil vor der Eiswand', prompt: 'Keil lösen', call: 'Hinter diesem Käfig versperren Eisblöcke den Ausgang. Löst den Keil!' },
      ],
      why: 'Drei junge Akolythen wollen nicht mehr um die Nacht beten, sondern zu Reesa ans Feuer kommen. Dafür hat man sie in den Eiskeller gesperrt.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Novizen', found: ['Der erste Novize ist frei. Seine Nase ist blau, aber er lacht.', 'Zwei Novizen sind frei. Der dritte sitzt dort, wo es am kältesten ist.', 'Alle drei sind frei, und ihnen ist furchtbar kalt. Bringt sie zur Laderampe!'],
      then: 'Bringt die Novizen zur Laderampe', won: 'Die drei sitzen bei uns am Feuer. Sie haben gefragt, ob man hier auch ausschlafen darf.',
    },
    {
      id: 'cit_puppets', kind: 'hunt', by: 'talla', name: 'Die falsche Talla', what: 'Kämpfe', sites: ['q_cit_puppets'],
      beats: ['levers', 'nest', 'clues'], acts: [
        { look: 'mooring', prompt: 'Seil der Falltür lösen', call: 'In der Bühne sind Falltüren. Löst ein Seil, wenn er danebensteht!' },
        { look: 'loom', call: 'Zwei Webstühle machen ihm neue Fäden. Zerschlagt zuerst ihre Kerne!' },
        { call: 'Auf der Bühne steht er auf einmal dreimal da!' },
      ], foe: 'puppeteer',
      why: 'Gestern stand Talla vor dem Hoftor, dabei war sie längst drinnen. Es war eine Puppe! Ein Puppenspieler im Schlosstheater baut uns alle nach.',
      goal: 'Findet den Puppenspieler', found: ['Er lässt seine Puppen fallen und läuft davon! Folgt ihm in die Werkstatt.', 'Ihm reißen die Fäden, und er flieht auf die große Bühne!'],
      won: 'Der Puppenspieler ist besiegt. Talla hat die Puppe behalten und findet, dass sie ihr gar nicht ähnlich sieht.',
    },
  ],
  back: citadelBack,
  wish: {
    from: 1,
    quest: {
      id: 'cit_lanterns', kind: 'traces', by: 'veyra', name: 'Reesas Laternen', what: 'Laternen', sites: ['q_cit_lanterns'],
      beats: ['ally', 'sleepers', 'falling'], acts: [
        { npc: 'lost_soul', name: 'Der Laternenwärter', line: 'Helft dem Laternenwärter', call: 'Die Seele des Laternenwärters verteidigt die erste Laterne. Helft ihm!', done: 'Der Laternenwärter kommt mit euch.' },
        { line: 'Schleicht an den schlafenden Wächtern vorbei', call: 'Die Wächter schlafen. Geht langsam und schlagt nicht zu!' },
        { line: 'Weicht der Dunkelheit aus', call: 'Von oben fällt Dunkelheit herab! Achtet auf den Boden!' },
      ],
      why: 'Reesa wünscht sich, dass die Sonnenhüter nicht mehr im Dunkeln warten. Zündet für sie drei Laternen mit dem Feuer aus unserem Hof an.',
      mark: { look: 'lantern', prompt: 'Laterne anzünden', hold: 1.6, lit: true },
      goal: 'Zündet Reesas Laternen an', found: ['Die erste brennt. Eine Frau flüstert in der Ferne: „Bruder, siehst du das Licht?“', 'Die zweite brennt. Ein Mann antwortet: „Ja. Da kommt jemand zu uns!“', 'Alle drei brennen. „Danke!“, rufen die beiden. Das haben auch die Akolythen gehört!'],
      then: 'Beschützt die Laterne', won: 'Die Laternen leuchten weiter. Die Sonnenhüter wissen jetzt, dass ihr kommt.',
    },
  },
};
