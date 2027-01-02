/**
 * Das Land im Morgen (Etappe 8), das letzte Kapitel und der Schluss der ganzen Geschichte. Verlorene wandern nach Osten, um in der Sonne einzuschlafen, aber jemand hängt dort alles zu. Zuerst sieht man
 * nach, was sie wach hält. Dann fallen die Webstühle, drei aus Albrechts Haushalt erzählen, was sie wissen, die Morgenglocke ruft alle zusammen, und Brannoc trägt Linns Laterne voran bis in ihren Garten.
 * Jeder Auftrag spielt mit Licht. Was Albrecht prüft, übt man vorher: alles zugleich hell machen (`daybreak`), im Licht kämpfen, weil im Schatten jeder wieder aufsteht (`lull`), das Licht wieder freireißen (Morgenzug).
 * Räume: gen/regions/morningland_{story,free}, Höhepunkte: quests/moments/morningland. Belohnung je Etappe: `perk`, Wirkung in sim/world/light. Bericht: docs/befunde/kapitel-morgenland.md
 */
import type { ChapterDef } from './types';

export const morningland: ChapterDef = {
  region: 'morningland', bossLevel: 34,
  stages: [
    {
      level: 32, name: 'Die Felder im Dunst', perk: { icon: 'helm', name: 'Tallas Sonnenhut', text: 'Im Land im Morgen heilt dich Tageslicht um die Hälfte stärker.' },
      story: {
        id: 'morning_trail', kind: 'traces', by: 'veyra', name: 'Wohin gehen sie alle?', what: 'Lagerplätze', sites: ['q_morning_trail'], beats: ['sleepers', 'clues', 'daybreak'],
        acts: [
          { foe: 'veil_walker', call: 'Hier schlafen wirklich welche! Weckt sie nicht: Geht langsam zu ihrem Lager und seht es euch an.', line: 'Schleicht an den Schlafenden vorbei', prompt: 'Leise nachsehen' },
          { count: 3, look: 'straw_mat', call: 'Vier Strohmatten, aber nur auf einer hat heute Nacht jemand gelegen. Zu ihr führen Fußspuren!', line: 'Folgt den Spuren zum richtigen Lager', prompt: 'Matte ansehen' },
          { call: 'Über diesem Lager hängt alles voller Tücher! Reißt sie herunter, bis der ganze Platz hell ist.', line: 'Macht den ganzen Platz hell' },
        ],
        why: 'Jede Nacht ziehen Verlorene ganz friedlich nach Osten. Reesa will wissen, wer ihnen dort die Sonne verhängt. Folgt ihren Lagerplätzen!',
        mark: { look: 'straw_mat', prompt: 'Lager ansehen', hold: 1.4 },
        goal: 'Seht euch die Lagerplätze an', found: ['Neun Paar Schuhe stehen ordentlich in einer Reihe. Hier haben sich Verlorene zum Schlafen hingelegt.', 'Ein Zettel liegt im Stroh: „Weckt mich, wenn die Sonne kommt.“ Darüber hing ein großes Tuch.', 'Die Knoten an den Tüchern sind ganz frisch. Jemand hängt sie mit Absicht auf, und seine Leute haben euch gesehen!'],
        then: 'Besiegt die Tuchgänger', won: 'Die Tücher hängen mit Absicht dort, und jede Nacht kommen neue dazu. Die Verlorenen sollen nicht einschlafen!',
      },
    },
    {
      level: 32, name: 'Das Weberdorf', perk: { icon: 'gloves', name: 'Mechthilds Schere', text: 'Im Land im Morgen öffnest du Tücher und Läden doppelt so schnell.' },
      story: {
        id: 'morning_looms', kind: 'seals', by: 'corvin', name: 'Zweihundertzwölf Tücher', what: 'Webstühle', sites: ['q_morning_looms'], chief: true, beats: ['levers', 'lull', 'guard'],
        acts: [
          { count: 3, look: 'loom', call: 'Drei kleine Webstühle treiben den großen an. Haltet immer den an, der gerade leuchtet!', line: 'Haltet den leuchtenden Webstuhl an', prompt: 'Webstuhl anhalten' },
          { call: 'Hier hängt so viel Tuch, dass niemand Ruhe findet: Wer im Schatten fällt, steht wieder auf. Kämpft im Licht!', line: 'Lockt die Gehilfen ins Licht' },
          null,
        ],
        why: 'Was ihr am Tag herunterreißt, hängt am nächsten Morgen wieder. Corvin hat nachgezählt: Dafür müssen drei Webstühle die ganze Nacht laufen.',
        how: 'Haltet die Webstühle an. Am dritten sitzt Mechthild selbst. Lockt sie ins Tageslicht, dann gerät sie doppelt so schnell ins Taumeln.',
        mark: { look: 'loom', prompt: '' },
        goal: 'Haltet die Webstühle an', found: ['Der erste Webstuhl steht still. Zwei klappern noch.', 'Der zweite Webstuhl steht. Am letzten sitzt jemand mit sehr vielen Armen.', 'Alle Webstühle stehen still, und Mechthild sitzt in der Sonne! Nur ihre Gehilfen sind wütend. Lauft zur Bleiche!'],
        then: 'Lauft zur Bleiche hinter dem Haus', won: 'Es wird kein neues Tuch mehr gewebt. Mechthild sagt: Albrecht, der Haushofmeister, hat sie angelogen.',
      },
    },
    {
      level: 33, name: 'Der Gesindehof', perk: { icon: 'haste', name: 'Bertas Honigbrot', text: 'Im Land im Morgen bist du im Tageslicht 25 % schneller.' },
      story: {
        id: 'morning_witness', kind: 'free', by: 'ysolde', name: 'Drei, die sich erinnern', what: 'Eingesperrte', sites: ['q_morning_witness'], beats: ['runner', 'nest', 'winch'],
        acts: [
          { foe: 'bell_footman', name: 'Der Schlüsseldiener', call: 'Ein Diener hat den Schlüssel zu Bertas Käfig und rennt damit davon! Holt ihn ein.', line: 'Holt den Schlüssel zurück', done: 'Ihr habt den Schlüssel. Berta ruft: „Das wurde auch Zeit!“' },
          { look: 'haystack', foe: 'night_moth', call: 'Im Pferdestall nisten Nachtfalter in drei Heuhaufen, und Henner sitzt mittendrin. Zerschlagt die Haufen!', line: 'Zerschlagt die Heuhaufen mit den Nestern' },
          { call: 'Lore steckt im Speiseaufzug fest, genau zwischen Keller und Küche. Dreht die Kurbel, dann kommt sie hoch!', line: 'Beschützt die Kurbel am Speiseaufzug' },
        ],
        why: 'Warum hat Albrecht solche Angst vor dem Licht? Drei Leute aus dem Haushalt haben sich an früher erinnert, und er hat sie sofort eingesperrt.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true }, band: ['berta', 'jost', 'lore'],
        goal: 'Befreit Albrechts Leute', found: ['Berta, die Köchin von Karhaz, ist frei. Sie sagt: „Er deckt jeden Morgen den Tisch für ein Kind, das nicht mehr kommt.“', 'Henner, der Stallknecht, ist frei. Er sagt: „Nachts ruft Albrecht im Schlaf, der Schlitten soll umkehren.“', 'Lore, das Zimmermädchen, ist frei. Sie sagt: „Er hat Angst, dass ihm etwas einfällt.“ Bringt alle drei in den Garten!'],
        then: 'Geht mit ihnen in den Kräutergarten', won: 'Alle drei sind in Sicherheit. Albrecht quält etwas von früher, aber was es ist, hat er keinem gesagt.',
      },
    },
    {
      level: 33, name: 'Die Kapelle', perk: { icon: 'bell', name: 'Maeras Morgenlied', text: 'Im Land im Morgen schlafen Verlorene in deiner Nähe im Tageslicht schon bei 35 % Leben ein, sonst bei 25 %.' },
      story: {
        id: 'morning_bell', kind: 'hold', by: 'maera', name: 'Die Morgenglocke', what: 'Seil und Klöppel', sites: ['q_morning_bell'], beats: ['bridge', 'lure', 'guard'],
        acts: [
          { mode: 'bridge', look: 'crane', call: 'Das Glockenseil hält hier die alte Zugbrücke fest. Bindet es los, dann fällt sie über den Mühlbach!', line: 'Haltet durch, bis die Brücke unten ist', prompt: 'Seil losbinden' },
          { look: 'barrel', call: 'Der Klöppel liegt zwischen hundert Jahre alten Mostfässern, und die stehen kurz vor dem Platzen. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Mostfässern' },
          null,
        ],
        why: 'Im Tal irren noch viele durch den Schatten und hören auf niemanden. Die Morgenglocke der Kapelle kennen sie aber alle. Ihr fehlen Seil und Klöppel.',
        mark: { look: 'crate', prompt: 'Kiste durchsuchen', hold: 1.2 },
        keep: {
          look: 'bell_frame', stock: 'crate', name: 'Die Glocke', short: 'Glocke', bring: 'Bringt Seil und Klöppel zur Kapelle', start: 'Läutet die Morgenglocke', prompt: 'Glocke läuten',
          seen: 'Das ganze Tal hört die Glocke, auch Albrechts Diener! Folgt dem Pfeil, von dort kommen sie.', feed: 'Seil nachknoten', fell: 'Das Seil ist gerissen. Läutet weiter!', again: 'Läutet die Glocke wieder', retry: 'Glocke wieder läuten',
          lost: 'Die Glocke ist vom Balken gefallen. Der Auftrag ist gescheitert.', boon: 'Die Ersten bleiben stehen und hören zu',
        },
        goal: 'Sucht Seil und Klöppel', found: ['Das Seil ist lang und noch ganz fest. Jetzt fehlt der Klöppel.', 'Der Klöppel! Jemand hat ihn in Leintücher gewickelt, damit er nicht mehr läutet.', 'Die Glocke läutet zum ersten Mal seit hundert Jahren!'],
        then: 'Beschützt die Glocke', won: 'Alle im Tal sind stehen geblieben und schauen nach Osten. Aber durch den Schatten traut sich keiner.',
      },
    },
    {
      level: 34, name: 'Der Weg zum Sommerhaus', perk: { icon: 'lantern', name: 'Brannocs Laterne', text: 'Im Land im Morgen verursachen Verlorene im Schatten keinen zusätzlichen Schaden mehr an dir.' },
      story: {
        id: 'morning_lantern', kind: 'dawn', by: 'brannoc', name: 'Linns Laterne geht nach Hause', what: 'Wartende', sites: ['q_morning_lantern'], beats: ['lull', 'daybreak', 'duel'],
        acts: [
          { call: 'Hier ist es so dunkel, dass die Verlorenen immer wieder aufstehen. Zieht sie auf die hellen Plätze!', line: 'Lockt sie ins Licht' },
          { call: 'Unter dem Tuch ruft eine Frau: „Erst wenn es überall hell ist, komme ich heraus!“ Reißt alle Tücher herunter.', line: 'Macht den Holzplatz hell' },
          { foe: 'head_waiter', name: 'Der Oberdiener', mode: 'guard', call: 'Albrechts Oberdiener will die Laterne auslöschen! Von vorn kommt ihr nicht an ihm vorbei, also greift ihn von hinten an.', done: 'Der Oberdiener stellt seine Stange ab. Er sagt: „Melden Sie dem Haushofmeister, dass Besuch da ist.“' },
        ],
        why: 'Die Glocke hat alle geweckt, durch den Schatten traut sich aber keiner. Brannoc trägt Linns Laterne voran, bis in den Garten, in dem sie so gern war.',
        mark: { look: 'cloth_line', prompt: '', npc: 'brannoc' }, band: ['snow_warden', 'frost_nurse', 'berta'],
        goal: 'Bringt Linns Laterne zum Sommerhaus', found: ['Unter dem Tuch steht Halvar, der Kutscher. „Ich habe den Schlitten gelenkt“, sagt er. „Ich war schuld.“ Dann geht er mit.', 'Unter dem Tuch sitzt Edda, Linns Amme. „Nein, ich war schuld“, sagt sie. „Ich bin Holz holen gegangen.“ Halvar gibt ihr die Hand.', 'Das ist Berta, sie war schon vorausgegangen. „Ich habe Albrecht damals gerufen“, sagt sie. Jetzt fehlt nur noch der Garten!'],
        then: 'Bringt alle in Linns Garten', won: 'Linns Laterne steht im Garten des Sommerhauses. Nur einer fehlt noch, und der hat sich eingeschlossen.',
      },
    },
  ],
  boss: {
    id: 'morning_albrecht', kind: 'boss', by: 'veyra', name: 'Albrecht, der Haushofmeister', what: 'Boss', sites: ['q_morning_albrecht'],
    why: 'Halvar, Edda und Berta warten im Garten auf Albrecht. Er hat sich im Wintergarten eingeschlossen. Macht dort alle Fenster auf!',
    how: 'Geht durch das Sommerhaus zu Albrecht. Reißt im Wintergarten Tücher herunter und öffnet Läden: Je heller es ist, desto schwächer wird er. Ist alles hell, sinkt er auf die Knie.',
    goal: 'Geht zu Albrecht in den Wintergarten', found: [], won: 'Albrecht hat es ausgesprochen. Im ganzen Tal wird es hell!',
  },
  pool: [
    {
      id: 'morning_scarecrow', kind: 'hunt', track: 'straw', by: 'talla', name: 'Die Vogelscheuche läuft weg', what: 'Kämpfe', sites: ['q_morning_scarecrow'], foe: 'walking_scarecrow', beats: ['lure', 'falling', 'duel'],
      acts: [{ look: 'barrel' }, { mode: 'rockfall' }, { mode: 'charge' }],
      why: 'Eine Vogelscheuche ist von ihrem Feld gestiegen und verjagt jeden, der sich dort hinlegen will. Drei Meter groß! Talla ist ein bisschen neidisch.',
      goal: 'Findet die Vogelscheuche', found: ['Sie läuft davon, mit riesigen Schritten! Folgt der Spur aus Stroh.', 'Ihr ist der Hut heruntergefallen. Sie rennt noch einmal weg, diesmal ohne!'],
      won: 'Die Vogelscheuche liegt im Heu. Die Krähen sitzen schon auf ihr und wirken sehr zufrieden.',
    },
    {
      id: 'morning_apples', kind: 'salvage', by: 'corvin', name: 'Äpfel für alle', what: 'Apfelkisten', sites: ['q_morning_apples'], beats: ['swarm', 'levers', 'runner'],
      acts: [
        { call: 'Rund um die erste Kiste stehen Bienenkörbe. Stoßt sie um! Die Bienen stechen nur die Verlorenen.', line: 'Stoßt die Bienenkörbe um' },
        { count: 3, look: 'millstone', call: 'Die zweite Kiste klemmt in der Apfelpresse. Dreht immer an dem Stein, der gerade leuchtet, dann gibt sie nach!', line: 'Dreht am leuchtenden Mühlstein', prompt: 'Stein drehen' },
        { foe: 'bell_footman', name: 'Der Apfeldieb', look: 'crate', call: 'Ein Diener hat die letzte Kiste und will daraus Albrechts Frühstück machen! Holt ihn ein.', line: 'Holt die Äpfel zurück', done: 'Ihr habt die Kiste. Drei Äpfel fehlen, und der Dieb kaut nicht mehr.' },
      ],
      why: 'In den Obstwiesen liegen hundert Jahre alte Apfelsorten im Gras, und niemand hebt sie auf. Corvin kann das kaum mit ansehen.',
      mark: { look: 'crate', prompt: 'Apfelkiste aufheben', hold: 0.8 },
      goal: 'Bringt die Äpfel zum Karren', found: ['Die erste Kiste ist verladen. Ein Apfel fehlt, und euer Begleiter kaut.', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Äpfel sind verladen! Leider mögen Verlorene auch Äpfel.'],
      then: 'Bringt den Karren zu den alten Bäumen', won: 'Drei Kisten Äpfel. Corvin riecht an jedem einzelnen und sagt eine ganze Weile gar nichts.',
    },
    {
      id: 'morning_bells', kind: 'seals', by: 'brannoc', name: 'Wer läutet da die ganze Nacht?', what: 'Klingeln', sites: ['q_morning_bells'], beats: ['lure', 'levers', 'daybreak'],
      acts: [
        { look: 'barrel', call: 'Neben der ersten Klingel stehen Fässer mit Lampenöl. Lockt die Diener daran vorbei!', line: 'Lockt sie zu den Ölfässern' },
        { count: 3, look: 'bell_rope', call: 'Die zweite Klingel hängt an drei Schnüren. Haltet immer die fest, die gerade schwingt!', line: 'Haltet die schwingende Schnur fest', prompt: 'Schnur festhalten' },
        { call: 'Die letzte Klingel läutet nur im Dunkeln. Macht den ganzen Saal hell!', line: 'Macht den Saal hell' },
      ],
      why: 'Albrechts Diener läuten nachts mit drei großen Klingeln, damit keiner einschläft. Brannoc sagt: Eine Klingel, die nur stört, gehört eingeschmolzen.',
      mark: { look: 'bell_frame', prompt: '' },
      goal: 'Bringt die Klingeln zum Schweigen', found: ['Die erste Klingel ist still. Zwei läuten noch.', 'Die zweite Klingel ist still. Eine fehlt.', 'Endlich Ruhe! Nur die Glockendiener schreien jetzt selbst. Lauft in den Hof!'],
      then: 'Lauft in den stillen Hof', won: 'Alle drei Klingeln sind still. Brannoc macht Türschilder daraus.',
    },
    {
      id: 'morning_beacon', kind: 'hold', by: 'veyra', name: 'Ein Feuer auf dem Hügel', what: 'Holz und Feuer', sites: ['q_morning_beacon'], beats: ['nest', 'winch', 'guard'],
      acts: [
        { look: 'firewood', foe: 'night_moth', call: 'Im Holzstapel wohnen Nachtfalter, und zwar in drei Haufen. Zerschlagt sie, dann habt ihr das Holz für euch!', line: 'Zerschlagt die Haufen mit den Nestern' },
        { call: 'Die zweite Ladung liegt unten am Steilhang. Dreht die Kurbel am Kran, dann kommt sie herauf!', line: 'Beschützt die Kurbel am Kran' },
        null,
      ],
      why: 'Wer nachts ankommt, findet das Tal nicht. Swantje hat Reesa erzählt, wie sie es auf dem Meer machen: ein großes Feuer, das man von überall sieht.',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Tragt es auf den Hügel!', 'Unten im Dunst gehen kleine Lichter in eure Richtung.'],
      then: 'Haltet das Feuer am Brennen', won: 'Das Feuer brennt bis zum Morgen. Von hier oben sieht man zuerst, wenn es hell wird.',
    },
    {
      id: 'morning_dark', kind: 'dark', by: 'maera', name: 'Drei Stellen ohne Morgen', what: 'Risse', sites: ['q_morning_dark'], beats: ['nest', 'lull', 'falling'],
      acts: [
        { look: 'tree_dead', foe: 'shadeling', call: 'In drei toten Bäumen hocken Schattlinge und fressen jedes Licht. Schlagt die Bäume um!', line: 'Schlagt die toten Bäume um' },
        { call: 'So nah am Riss findet niemand Ruhe: Wer im Schatten fällt, steht wieder auf. Kämpft auf den hellen Plätzen!', line: 'Lockt sie ins Licht' },
        { mode: 'eclipse_orb', call: 'Der letzte Riss wirft mit Dunkelheit nach euch! Bleibt in Bewegung.', line: 'Weicht den dunklen Kugeln aus' },
      ],
      why: 'An drei Stellen im Tal wird es auch ohne Tücher nicht hell. Dort sind Risse, aus denen Dunkelheit kommt. Schließt wenigstens einen!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Der letzte liegt gleich neben dem Ausgang und ist der größte!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Jetzt wird es überall hell, wo kein Tuch mehr hängt.',
    },
    {
      id: 'morning_names', kind: 'traces', by: 'ysolde', name: 'Die Namen auf den Steinen', what: 'Steine', sites: ['q_morning_names'], beats: ['levers', 'clues', 'ally'],
      acts: [
        { count: 3, look: 'candles', call: 'Im Schatten kann man den ersten Namen nicht lesen. Zündet immer die Kerze an, die gerade glimmt!', line: 'Zündet die glimmende Kerze an', prompt: 'Kerze anzünden' },
        { count: 3, look: 'gravestone', trace: 'both', call: 'Vier Steine, aber drei davon sind noch leer. Zum richtigen führen kleine und große Fußspuren.', line: 'Folgt den Spuren zum richtigen Stein', prompt: 'Stein ansehen' },
        { npc: 'nameless', name: 'Der Namenlose', call: 'Am letzten Stein wehrt sich ein alter Mann. Er weiß nicht mehr, wie er heißt, aber zuschlagen kann er noch. Helft ihm!', line: 'Helft dem Namenlosen', done: 'Der Namenlose: „Danke. Lest mir doch bitte vor, was da steht. Vielleicht bin ich das.“' },
      ],
      why: 'Wer sich im Tal erinnert, ritzt seinen Namen in einen Stein, bevor er einschläft. Ysolde möchte sie alle in ihr Buch schreiben, damit keiner fehlt.',
      mark: { look: 'gravestone', prompt: 'Namen abschreiben', hold: 1.6, lit: true },
      goal: 'Schreibt die Namen ab', found: ['„Tilda, Bäckerin. Ich habe gern gesungen.“ Ihr schreibt es genau so ab.', '„Familie Brandt, alle fünf.“ Daneben liegt ein kleiner Holzhund.', '„Ruprecht, Dachdecker. Schwindelfrei.“ Der alte Mann neben euch wird ganz still. Hinter euch raschelt es.'],
      then: 'Besiegt die Verlorenen', won: 'Siebenundvierzig neue Namen für Ysoldes Buch, und Ruprecht hat seinen selbst wiedererkannt.',
    },
    {
      id: 'morning_sleepless', kind: 'dawn', by: 'maera', name: 'Drei, die nicht schlafen können', what: 'Schlaflose', sites: ['q_morning_sleepless'], beats: ['winch', 'runner', 'sleepers'],
      acts: [
        { mode: 'still', call: 'Unter dem Tuch zieht jemand an einer Kette und kann nicht aufhören. Dreht die Winde zurück, dann wird sie locker!', line: 'Beschützt die Winde', prompt: 'Winde zurückdrehen' },
        { foe: 'bell_footman', name: 'Der Holzdieb', look: 'firewood', call: 'Ein Diener hat dem Mann unter dem Tuch das Brennholz gestohlen, und ohne sein Holz geht er nirgendwohin. Holt es zurück!', line: 'Holt das Brennholz zurück', done: 'Das Holz ist wieder da. Unter dem Tuch sagt jemand: „Danke. Das ist nämlich nicht für mich.“' },
        { foe: 'veil_walker', call: 'Hier schlafen alle, nur einer unter dem Tuch nicht. Er flüstert ausnahmsweise! Geht langsam zu ihm.', line: 'Schleicht zum letzten Tuch', prompt: 'Leise anklopfen' },
      ],
      why: 'Drei alte Bekannte von euch sind bis ins Tal gelaufen und finden trotzdem keine Ruhe. Maera geht mit dem Licht voran und holt sie ab.',
      mark: { look: 'cloth_line', prompt: '', npc: 'maera' }, band: ['cap_chainer', 'kiln_warden', 'town_crier'],
      goal: 'Holt die Schlaflosen ab', found: ['Das ist Bodo, der ganz vorn an der Kette der Sonne gezogen hat. „Darf ich jetzt wirklich Feierabend machen?“, fragt er.', 'Das ist Egil, der Köhler. Er trägt Brennholz unter dem Arm. „Für die, denen ich keines gegeben habe“, sagt er.', 'Das ist Wenzel, der Ausrufer. Er kann vor lauter Flüstern nicht schlafen. Bringt alle drei zur großen Wiese!'],
      then: 'Bringt sie zur großen Schlafwiese', won: 'Bodo, Egil und Wenzel liegen nebeneinander im Gras. Bodo schnarcht.',
    },
  ],
  // Rückwege: Glas für Linns Zimmer, Rosen für ihren Garten
  back: [
    {
      id: 'morning_glass', kind: 'salvage', by: 'brannoc', name: 'Das Glas für Linns Zimmer', what: 'Glaskisten', sites: ['q_morning_glass'], beats: ['quench', 'falling', 'winch'],
      acts: [
        { call: 'Die erste Kiste steckt in glühender Schlacke. Löscht sie zuerst, dann könnt ihr sie freischlagen!' },
        { mode: 'rockfall', call: 'Über der zweiten Kiste bröckelt der Hang. Bleibt in Bewegung, und passt auf das Glas auf!', line: 'Weicht den Steinen aus' },
        { mode: 'lower', call: 'Die dritte Kiste hängt seit hundert Jahren am Kran. Lasst sie herunter, aber langsam!', line: 'Beschützt die Kurbel am Kran' },
      ],
      why: 'Karhaz hatte für Linns kaltes Zimmer Spiegelglas bestellt. Es kam drei Tage zu spät und wurde nie ausgepackt. Brannoc will es im Sommerhaus einsetzen.',
      mark: { look: 'crate', prompt: 'Glaskiste aufheben', hold: 0.8 },
      goal: 'Bringt das Glas zum Karren', found: ['Die erste Kiste ist verladen. Auf dem Deckel steht: „Für Linn, bitte vorsichtig.“', 'Die zweite ist verladen. Nichts klirrt, zum Glück.', 'Alle Kisten sind verladen! Jetzt darf nur niemand darauf herumtrampeln.'],
      then: 'Bringt das Glas zur Verladerampe', won: 'Das Glas ist heil. Nach hundert Jahren wird doch noch ein warmes Zimmer daraus.',
    },
    {
      id: 'morning_roses', kind: 'traces', by: 'talla', name: 'Rosen für den Garten', what: 'Rosenstöcke', sites: ['q_morning_roses'], beats: ['spores', 'nest', 'runner'],
      acts: [
        { call: 'Rund um den ersten Rosenstock wachsen Schlafpilze. Lockt die Gegner hinein und tretet selbst auf keinen!', line: 'Lockt die Gegner in die Schlafpilze' },
        { look: 'thorns', foe: 'shadeling', call: 'In der Hecke sitzen drei Nester voller Schattlinge. Schlagt sie heraus, aber lasst die Rosen stehen!', line: 'Zerschlagt die drei Nester' },
        { foe: 'shadow_hunter', name: 'Der Rosendieb', look: 'flower_bed', call: 'Da hat schon jemand gegraben! Er rennt mit dem schönsten Rosenstock davon.', line: 'Holt den Rosenstock zurück', done: 'Ihr habt den Rosenstock. Der Dieb hat dafür Dornen an Stellen, an denen man keine haben möchte.' },
      ],
      why: 'Im Garten des Sommerhauses ist alles vertrocknet. Talla weiß, wo im Wald wilde Rosen wachsen. Sie sagt: Graben ist gutes Training für die Arme!',
      mark: { look: 'roots', prompt: 'Rosenstock ausgraben', hold: 1.6 },
      goal: 'Grabt Rosenstöcke aus', found: ['Der erste Rosenstock ist draußen. Er hat Dornen, das merkt ihr sofort.', 'Der zweite auch. Hinter euch knackt ein Ast.', 'Drei Rosenstöcke mit allen Wurzeln! Die Verlorenen hier mögen es nicht, wenn man gräbt.'],
      then: 'Besiegt die Verlorenen', won: 'Drei Rosenstöcke für den Garten. Tallas Arme sind zufrieden, eure weniger.',
    },
  ],
  wish: {
    from: 1,
    quest: {
      id: 'morning_nap', kind: 'escort', by: 'maera', name: 'Maera schläft aus', what: 'Schlafplätze', sites: ['q_morning_nap'], beats: ['clues', 'sleepers', 'lull'],
      acts: [
        { count: 3, look: 'straw_mat', call: 'Vier Strohbetten, aber in dreien liegt schon jemand! Zum freien Bett führen Fußspuren, die auch wieder weggehen.', line: 'Findet das freie Bett', prompt: 'Decke anheben' },
        { foe: 'veil_walker', call: 'Das weiche Rondell ist schon besetzt, und alle schnarchen. Weckt sie nicht, sonst wird Maera böse.', line: 'Schleicht zum weichen Platz', prompt: 'Leise probeliegen' },
        { call: 'Der beste Platz, aber laut! Im Schatten steht hier jeder wieder auf. Lockt sie ins Licht, dann schlafen sie, und es ist Ruhe.', line: 'Lockt sie ins Licht, damit Ruhe ist' },
      ],
      why: 'Maera hat gehört, dass man im Tal so gut schläft wie nirgends sonst. Sie möchte den besten Platz finden, rein beruflich natürlich.',
      mark: { look: 'straw_mat', prompt: '', npc: 'maera' },
      goal: 'Sucht mit Maera einen Schlafplatz', found: ['Zu viel Stroh, sagt Maera. Es piekst.', 'Schön weich, aber hier schnarcht schon jemand.', 'Perfekt! Maera ist im Stehen eingeschlafen. Sie läuft aber weiter, also bleibt bei ihr.'],
      talk: ['„Ein gutes Bett erkennt man am Geruch. Dieses hier riecht nach Pferd.“', '„Wisst ihr, wann ich zuletzt durchgeschlafen habe? Ich auch nicht.“', '„Leiser gehen. Noch leiser. Ja, genau so schleiche ich mich sonst aus der Andacht.“', '„Zzz … noch fünf Minuten … zzz …“'],
      then: 'Begleitet die schlafende Maera zum Frühstück', won: 'Maera kennt jetzt den besten Schlafplatz im ganzen Tal. Sobald es dort ruhig ist, kommt sie wieder.',
    },
  },
};
