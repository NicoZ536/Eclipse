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
          { look: 'chain_pillar', line: 'Öffnet die Riegel am ersten Schloss', call: 'Riegel sperren das erste Schloss. Zieht sie in der richtigen Reihenfolge!', done: 'Die Riegel sind offen. Setzt den Splitter ein!' },
          { line: 'Kurbelt das Gitter vor dem zweiten Schloss hoch', call: 'Vor dem zweiten Schloss liegt ein Gitter. Dreht die Kurbel!', done: 'Das Gitter ist oben. Setzt den Splitter ein!' },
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
          { look: 'bookshelf', line: 'Findet das Regal der Sonnenhüter', call: 'Ysolde sucht das Regal der Sonnenhüter. Nur eines ist das richtige, seht genau hin!', done: 'Das ist es! Ysolde fängt an zu lesen.' },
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
          { call: 'Er hat die Brücke hochgezogen!', done: 'Die Brücke ist wieder unten. Hinterher!' },
          { foe: 'chain_master', call: 'Weiter kann er nicht fliehen. Hier ist die Kette der Sonne festgemacht!' },
        ], foe: 'chain_master',
        why: 'Der Kettenmeister hat den Schlüssel zum Nordturm. Er gibt ihn nicht her, denn er glaubt, dass die freie Sonne alles verbrennt. Er wohnt bei den Kettenbrücken.',
        goal: 'Findet den Kettenmeister', found: ['Er zieht sich an einer Kette davon! Folgt ihm.', 'Er ist schwer verletzt und flieht noch einmal!'],
        won: 'Der Kettenmeister ist besiegt. Ihr habt den Schlüssel zum Nordturm!',
      },
    },
    {
      level: 24, name: 'Der Nordturm',
      story: {
        id: 'cit_tower', kind: 'free', by: 'brannoc', name: 'Die Winden im Nordturm', what: 'Gefangene', sites: ['q_cit_tower'],
        beats: ['winch', 'falling', 'levers'], acts: [
          { line: 'Kurbelt den ersten Käfig herunter', call: 'Der Käfig hängt an der unteren Winde. Dreht die Kurbel!', done: 'Der Käfig ist unten. Brecht ihn auf!' },
          { line: 'Weicht den Kettengliedern aus', call: 'Die Kette reißt, und Glieder fallen herunter! Achtet auf den Boden!' },
          { look: 'mooring', line: 'Haltet die obere Winde an', call: 'Die obere Winde hat Bremsen. Zieht sie in der richtigen Reihenfolge!', done: 'Die Winde steht. Brecht den Käfig auf!' },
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
          { look: 'mooring', line: 'Löst die Halterungen am zweiten Bolzen', call: 'Der zweite Bolzen steckt fest. Löst die Halterungen in der richtigen Reihenfolge!' },
          { call: 'Der Weg zum Ende der Plattform ist versperrt!', done: 'Der Weg ist frei!' },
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
        { line: 'Zerschlagt die Risse zwischen dem Weizen', call: 'Zwischen dem Weizen sind Risse offen, und immer neue Schattlinge kommen heraus!', done: 'Hier kommt nichts mehr heraus. Holt das Fass!' },
        { line: 'Kurbelt das Fass vom Dachbalken', call: 'Das Fass mit den Bohnen hängt oben unter dem Glasdach. Dreht die Kurbel!' },
        { line: 'Holt das Fass mit den Tomatensamen zurück', call: 'Ein Schattenjäger rennt mit dem Fass davon! Holt ihn ein!' },
      ],
      why: 'Wenn die Sonne wieder scheint, will jeder etwas anpflanzen. In den Gewächshäusern liegt trockenes Saatgut, und Corvin will es vor allen anderen.',
      mark: { look: 'barrel', prompt: 'Fass aufheben', hold: 0.8 },
      goal: 'Bringt das Saatgut zum Karren', found: ['Ein Fass Weizen ist verladen. Zwei fehlen noch.', 'Ein Fass Bohnen ist verladen. Eines fehlt noch.', 'Und Tomatensamen! Corvin wird tanzen. Aber die Wachen haben euch entdeckt!'],
      then: 'Verteidigt das Saatgut im Obstgarten', won: 'Weizen, Bohnen und Tomaten. Jetzt fehlt nur noch die Sonne.',
    },
    {
      id: 'cit_iron', kind: 'traces', by: 'brannoc', name: 'Eisen aus der Kette', what: 'Kettenstücke', sites: ['q_cit_iron'],
      beats: ['falling', 'winch', 'duel'], acts: [
        { line: 'Weicht den Kettengliedern aus', call: 'Über euch lösen sich Kettenglieder! Achtet auf den Boden!' },
        { line: 'Kurbelt das glühende Glied hoch', call: 'Das nächste Glied glüht noch und hängt zu tief. Dreht die Kurbel!' },
        { foe: 'cursed_knight', name: 'Der Eisenwächter', line: 'Besiegt den Eisenwächter', call: 'Der Eisenwächter bewacht das letzte Glied!' },
      ],
      why: 'Nur Eisen aus der Kette ist so hart wie die Kette selbst. Über dem Abgrund hängt ein abgerissenes Stück, und Brannoc braucht drei Teile davon für eure Waffen.',
      mark: { look: 'chain_pillar', prompt: 'Kettenstück abschlagen', hold: 1.8 },
      goal: 'Sammelt Eisen aus der Kette', found: ['Das erste Stück ist ab. Es ist schwerer, als es aussieht.', 'Das zweite Stück ist ab. Das Klirren hat jemand gehört!', 'Das dritte Stück ist ab. Jetzt kommen sie alle!'],
      then: 'Besiegt die Wachen', won: 'Brannoc hat genug Eisen. Eure Waffen werden härter als die Kette.',
    },
    {
      id: 'cit_clocks', kind: 'traces', by: 'ysolde', name: 'Zwölf nach fünf', what: 'Uhren', sites: ['q_cit_clocks'],
      beats: ['levers', 'clues', 'nest'], acts: [
        { look: 'pipes', line: 'Dreht die Ventile der Wasseruhr auf', call: 'In der Wasseruhr ist kein Wasser mehr. Dreht die Ventile in der richtigen Reihenfolge auf!', done: 'Das Wasser läuft wieder. Lest die Uhr ab!' },
        { look: 'obelisk', line: 'Findet die Uhr, die noch richtig steht', call: 'Hier stehen mehrere Uhren, aber nur eine ist echt. Seht genau hin!' },
        { line: 'Zerschlagt die Risse an der großen Uhr', call: 'An der großen Uhr sind Risse offen. Zerschlagt sie, sonst kommen immer mehr!' },
      ],
      why: 'Als Karhaz die Sonne anketten ließ, blieben in der Zitadelle drei Uhren stehen. Ysolde braucht die genaue Uhrzeit für ihr Buch.',
      mark: { look: 'obelisk', prompt: 'Uhr ablesen', hold: 1.4 },
      goal: 'Lest die alten Uhren ab', found: ['Die erste Uhr steht auf zwölf nach fünf.', 'Die zweite Uhr steht auch auf zwölf nach fünf. Ihr hört Schritte!', 'Zwölf nach fünf, auch hier. Mitten im Sonnenaufgang! Jetzt haben sie euch entdeckt.'],
      then: 'Besiegt die Wachen', won: 'Jetzt weiß Ysolde genau, wann es dunkel wurde: um zwölf nach fünf.',
    },
    {
      id: 'cit_heralds', kind: 'free', by: 'veyra', name: 'Schon wieder die Boten', what: 'Boten', sites: ['q_cit_heralds'],
      beats: ['sleepers', 'winch', 'duel'], acts: [
        { line: 'Schleicht zum Käfig, ohne die Wärter zu wecken', call: 'Die Wärter schlafen. Geht langsam und schlagt nicht zu!' },
        { line: 'Kurbelt den Käfig herauf', call: 'Der zweite Bote hängt im Käfigaufzug fest. Dreht die Kurbel!', done: 'Der Käfig ist oben. Brecht ihn auf!' },
        { foe: 'cursed_knight', name: 'Der Schließer', line: 'Besiegt den Schließer', call: 'Der Schließer lässt den letzten Boten nicht gehen!' },
      ],
      why: 'Reesas drei Boten sollten allen im Tal sagen, dass die Sonne bald zurückkommt. Akolythen haben sie in den Kerker gesperrt. Ja, es sind dieselben drei.',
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
      why: 'Corvin hat drei Musikanten für das Fest bestellt, das er am ersten Sonnentag feiern will. Sie sind falsch abgebogen und sitzen im alten Festsaal in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Musikanten', found: ['Der Trommler ist frei. Er hat noch beide Stöcke.', 'Die Flöte ist auch dabei. Eine Geige fehlt noch.', 'Die Musik ist vollzählig. Bringt alle hinaus in den Hof!'],
      then: 'Bringt die Musikanten in den Hof', won: 'Die Musik ist gerettet. Jetzt braucht Corvin nur noch ein Fest.',
    },
    {
      id: 'cit_beacon', kind: 'hold', by: 'talla', name: 'Ein Zeichen für das Tal', what: 'Holz und Feuer', sites: ['q_cit_beacon'],
      beats: ['falling', 'runner', 'guard'], acts: [
        { line: 'Weicht den Geschossen aus', call: 'Sie schießen vom Turm herunter! Achtet auf den Boden!' },
        { line: 'Holt das Brennholz zurück', call: 'Ein Schattenjäger rennt mit dem Brennholz davon! Holt ihn ein!' },
        null,
      ],
      why: 'Im Tal glaubt niemand, dass ihr wirklich in der Zitadelle seid. Talla sagt: Macht auf dem Signalturm ein Feuer, das alle sehen, und lasst es nicht ausgehen!',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es zum Signalturm!', 'Das ganze Tal weiß jetzt, dass ihr hier oben kämpft.'],
      then: 'Haltet das Feuer am Brennen', won: 'Unten im Tal zünden sie jetzt auch Feuer an. Sie haben euch gesehen!',
    },
    {
      id: 'cit_dark', kind: 'dark', by: 'veyra', name: 'Die dunkelste Stunde', what: 'Risse', sites: ['q_cit_dark'],
      beats: ['nest', 'falling', 'duel'], acts: [
        { line: 'Zerschlagt die kleinen Risse', call: 'Um den Riss sind drei kleinere offen. Zerschlagt sie zuerst!' },
        { line: 'Weicht den schwarzen Splittern aus', call: 'Aus dem Riss fallen schwarze Splitter! Achtet auf den Boden!' },
        { foe: 'eclipse_acolyte', name: 'Der Kerzenlöscher', line: 'Besiegt den Kerzenlöscher', call: 'Der Kerzenlöscher bläst hier jede Kerze aus. Besiegt ihn!' },
      ],
      why: 'Im Kreuzgang der Zitadelle sind drei Risse offen, und gestern stand ein Schattenjäger vor dem Hoftor. Schließt wenigstens einen, bittet Reesa.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Hinter dem letzten wird es richtig gefährlich!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Vor dem Hoftor bleibt es heute Nacht ruhig.',
    },
    {
      id: 'cit_crystals', kind: 'seals', by: 'ysolde', name: 'Die dunklen Kristalle', what: 'Kristalle', sites: ['q_cit_crystals'],
      beats: ['falling', 'clues', 'nest'], acts: [
        { line: 'Weicht den Kristallen aus', call: 'Von der Decke brechen Kristalle! Achtet auf den Boden!' },
        { look: 'crystal_violet', line: 'Findet den Kristall, der das Licht schluckt', call: 'Zwischen den Spiegeln stehen mehrere Kristalle. Nur einer schluckt das Licht, seht genau hin!' },
        { line: 'Zerschlagt die Risse um den Kristall', call: 'Um den letzten Kristall sind Risse offen. Zerschlagt sie zuerst!' },
      ],
      why: 'Drei Kristalle saugen in der Grotte unter der Zitadelle das Licht auf. Ysolde sagt: Zerschlagt sie, sonst seht ihr am Ende die Hand vor Augen nicht.',
      mark: { look: 'crystal_violet', prompt: '' },
      goal: 'Zerschlagt die Kristalle', found: ['Der erste Kristall ist zersprungen. Zwei fehlen noch.', 'Zwei sind zersprungen. Hier wird es schon heller!', 'Alle Kristalle sind zersprungen! Jetzt sehen euch auch die Wachen. Lauft zum Lichtschacht!'],
      then: 'Lauft zum Lichtschacht', won: 'In der Grotte ist es wieder hell genug, um seine Füße zu sehen.',
    },
    {
      id: 'cit_poison', kind: 'seals', by: 'veyra', name: 'Gift für unseren Brunnen', what: 'Giftkrüge', sites: ['q_cit_poison'],
      beats: ['runner', 'lure', 'nest'], acts: [
        { line: 'Holt den Akolythen mit dem Giftkrug ein', call: 'Einer läuft mit dem Krug davon! Holt ihn ein, bevor er Hilfe findet!' },
        { look: 'barrel', line: 'Lockt die Akolythen zu den Fässern', call: 'Das Zeug in den Fässern brennt. Lockt die Akolythen dorthin!' },
        { line: 'Zerschlagt die Risse im Giftlager', call: 'Im Giftlager sind Risse offen. Zerschlagt sie zuerst!' },
      ],
      why: 'Akolythen brauen im Sudhaus Gift und wollen es in unseren Brunnen schütten. Reesas Boten haben sie belauscht. Zerschlagt die Krüge, bevor sie aufbrechen!',
      mark: { look: 'urn', prompt: '' },
      goal: 'Zerschlagt die Giftkrüge', found: ['Der erste Krug ist zerschlagen. Zwei fehlen noch.', 'Zwei Krüge sind zerschlagen. Einer fehlt noch.', 'Das ganze Gift ist ausgelaufen, und der große Kessel kocht über! Lauft zum Brunnenschacht!'],
      then: 'Lauft zum Brunnenschacht', won: 'Das Gift ist weg. Aus unserem Brunnen kann man weiter trinken.',
    },
    {
      id: 'cit_altars', kind: 'seals', by: 'maera', name: 'Gebete um die Nacht', what: 'Altäre', sites: ['q_cit_altars'],
      beats: ['sleepers', 'clues', 'ally'], acts: [
        { foe: 'eclipse_acolyte', line: 'Schleicht an den Betenden vorbei', call: 'Die Akolythen beten mit geschlossenen Augen. Geht langsam und schlagt nicht zu!' },
        { look: 'altar', line: 'Findet den Altar, an dem gebetet wird', call: 'Hier stehen mehrere Altäre, aber nur an einem wird gebetet. Seht genau hin!' },
        { npc: 'lost_soul', name: 'Die alte Küsterin', line: 'Helft der Küsterin', call: 'Die Seele der Küsterin verteidigt ihre Kapelle ganz allein. Helft ihr!', done: 'Die Küsterin kämpft jetzt an eurer Seite.' },
      ],
      why: 'Akolythen beten in der Kapelle an drei Altären dafür, dass es für immer dunkel bleibt. Maera betet seit Jahren dagegen an und hätte gern Verstärkung.',
      mark: { look: 'altar', prompt: '' },
      goal: 'Zerstört die Altäre', found: ['Der erste Altar ist zerstört. Zwei fehlen noch.', 'Zwei Altäre sind zerstört. Einer fehlt noch.', 'Alle Altäre sind zerstört! Das nehmen sie euch übel. Lauft in den Kreuzhof!'],
      then: 'Lauft in den Kreuzhof', won: 'Hier betet niemand mehr um die Nacht. Jetzt betet nur noch Maera.',
    },
    {
      id: 'cit_knight', kind: 'hunt', by: 'talla', name: 'Der Schwarze Ritter', what: 'Kämpfe', sites: ['q_cit_knight'],
      beats: ['ally', 'falling', 'duel'], acts: [
        { npc: 'talla', name: 'Talla', line: 'Kämpft an Tallas Seite', call: 'Talla ist vorausgelaufen und kämpft schon! Helft ihr!', done: 'Talla bleibt bei euch, bis der Ritter besiegt ist.' },
        { line: 'Weicht den Speeren aus', call: 'Von den Tribünen fliegen Speere! Achtet auf den Boden!' },
        { foe: 'black_knight', call: 'Der Schwarze Ritter wartet auf der Turnierbahn!' },
      ], foe: 'black_knight',
      why: 'Ein Ritter in schwarzer Rüstung wartet auf dem Turnierplatz. Vor Jahren hat er dort Tallas beste Schülerin getötet. Besiegt ihn, bevor er noch jemanden erwischt.',
      goal: 'Findet den Schwarzen Ritter', found: ['Er weicht zurück! Folgt ihm über das Feld der Banner.', 'Sein Schild ist zerbrochen! Jetzt reitet er zur Turnierbahn. Hinterher!'],
      won: 'Der Schwarze Ritter ist besiegt. Talla wird heute laut singen.',
    },
    {
      id: 'cit_preacher', kind: 'hunt', by: 'ysolde', name: 'Der Nachtprediger', what: 'Kämpfe', sites: ['q_cit_preacher'],
      beats: ['sleepers', 'clues', 'duel'], acts: [
        { foe: 'eclipse_acolyte', line: 'Schleicht an seinen Zuhörern vorbei', call: 'Seine Zuhörer sind eingeschlafen. Lasst sie schlafen, sonst helfen sie ihm!' },
        { line: 'Findet den echten Prediger', call: 'Er hat falsche Abbilder aufgestellt. Nur eines spricht wirklich, seht genau hin!' },
        { foe: 'night_preacher', call: 'Auf der Kanzel ist Schluss. Von hier kommt er nicht mehr weg!' },
      ], foe: 'night_preacher',
      why: 'Ein Akolyth erzählt jede Nacht, dass die Sonne böse ist. Zwei Leute aus unserem Hof glauben ihm schon. Ysolde ist empört. Er predigt im Rund der Zitadelle.',
      goal: 'Findet den Nachtprediger', found: ['Er löst sich in Schatten auf! Folgt ihm zum nächsten Rang.', 'Ihm gehen die Worte aus, und er flieht auf seine Kanzel!'],
      won: 'Der Nachtprediger schweigt. Bald sieht jeder selbst, wie die Sonne ist.',
    },
    {
      id: 'cit_prowler', kind: 'hunt', by: 'corvin', name: 'Der Schleicher', what: 'Kämpfe', sites: ['q_cit_prowler'],
      beats: ['clues', 'runner', 'duel'], acts: [
        { line: 'Findet heraus, hinter welcher Kiste er steckt', call: 'Er versteckt sich hinter den Kisten. Seht genau hin, eine wackelt!' },
        { line: 'Holt den Schleicher ein', call: 'Er rennt über die Dächer davon! Holt ihn ein!' },
        { foe: 'prowler', call: 'Hier hortet er alles, was er Corvin gestohlen hat. Er sitzt in der Falle!' },
      ], foe: 'prowler',
      why: 'Ein Schattenjäger schleicht jedem nach, der durch das Portal geht. Sein Versteck ist auf den Dächern. Corvin hat ihn zweimal hinter seinem Wagen gesehen und schläft nicht mehr.',
      goal: 'Findet den Schleicher', found: ['Er springt aufs nächste Dach! Folgt ihm.', 'Er hinkt und flieht in sein Versteck!'],
      won: 'Der Schleicher ist besiegt. Corvin schaut trotzdem noch einmal nach.',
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
