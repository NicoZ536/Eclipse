/**
 * Vereiste Türen, das Kapitel nach der Frostkrone: Mit Linns Laterne holt ihr die Menschen heraus, die Karhaz' Leute eingesperrt haben. In der Mühle liegt
 * das Buch des Eintreibers mit allen Adressen; die nächsten sechs wählt ihr selbst. Die letzte Zeile ist geschwärzt, und dahinter steckt eine Zeugin.
 * Es spielt in vier alten Gebieten. Plan: docs/befunde/kapitel-tueren.md. Hinter jeder Tür gilt eine eigene Regel (sim/world/doors), und auf dem Weg dorthin sieht man sie schon einmal.
 */
import { DOORS } from '../doors';
import type { ChapterDef, QuestText } from './types';

/** Erst die Mühle; danach je Gebiet die nächste Tür, zu der Gunnars Buch den Weg nennt */
const order = (left: readonly QuestText[]): QuestText[] => { const mill = left.find((t) => t.door === 'mill'); if (mill) return [mill]; const seen = new Set<string>(); return left.filter((t) => { const r = DOORS[t.door!].region; return !seen.has(r) && !!seen.add(r); }); };

export const doors: ChapterDef = {
  region: 'doors', bossLevel: 29, order, any: 'Eine Tür aus Gunnars Buch',
  stages: [
    {
      level: 28, name: 'Die Mühle am Bach',
      perk: { icon: 'potion', name: 'Bertils Brot', text: 'An jedem Ziel auf dem Weg zu einer vereisten Tür wirst du um 15 % deines Lebens geheilt.' },
      story: {
        id: 'doors_mill', kind: 'door', door: 'mill', by: 'veyra', name: 'Licht in der Mühle', what: 'Zahnräder', sites: ['q_doors_mill'], beats: ['clues', 'runner', 'winch'],
        acts: [
          { count: 3, call: 'Überall liegen alte Zahnräder herum. Nur an einem klebt noch frisches Mehl!', line: 'Folgt der Mehlspur zum richtigen Zahnrad', prompt: 'Zahnrad ansehen' },
          { foe: 'lost', name: 'Der Geldzähler', look: 'gearwork', call: 'Gunnars Geldzähler rennt mit dem zweiten Zahnrad davon! Holt ihn ein.', line: 'Holt euch das Zahnrad zurück', done: 'Ihr habt das Zahnrad. Er hat euch sogar eine Quittung dagelassen.' },
          { call: 'Das letzte Zahnrad liegt unten im Mühlteich. Dreht die Kurbel, dann kommt es hoch!', line: 'Beschützt die Kurbel', done: 'Das Zahnrad ist oben und tropft.' },
        ],
        why: 'In der zugefrorenen Mühle am Bach brennt Licht. Die Tür hängt am Mahlwerk, und dem fehlen drei Zahnräder. Der Eintreiber Gunnar hat sie herausreißen lassen.',
        mark: { look: 'gearwork', prompt: 'Zahnrad mitnehmen', hold: 1 },
        goal: 'Holt die Zahnräder', found: ['Das erste Zahnrad habt ihr. Es ist schwerer, als es aussieht.', 'Zwei Zahnräder. Das dritte liegt am Mühlteich.', 'Alle drei! Das Mühlrad dreht sich wieder, und der Dreschplatz gleich mit. Haltet euch fest!'],
        then: 'Taut die Tür der Mühle auf', won: 'Bertil und Svea sind frei! Sie ziehen zu euch in die Zuflucht, und Bertil fragt schon nach dem Backofen.',
      },
    },
    {
      level: 28, name: 'Das Archiv ohne Licht',
      perk: { icon: 'eye', name: 'Henrikes Notizen', text: 'Erwischt einen Wärter seine eigene Falle, bleibt er 1,5 s länger verwundbar.' },
      story: {
        id: 'doors_archive', kind: 'door', door: 'archive', by: 'ysolde', name: 'Wer löscht hier das Licht?', what: 'Laternen', sites: ['q_doors_archive'], beats: ['nest', 'levers', 'ally'],
        acts: [
          { look: 'coffin', foe: 'shadeling', call: 'Aus drei Särgen kriechen Schattlinge und pusten jede Flamme aus. Zerschlagt sie!', line: 'Zerschlagt die Särge' },
          { count: 3, look: 'chain_pillar', call: 'Die Laterne hängt hoch oben an drei Ketten. Löst immer die, die gerade leuchtet!', line: 'Löst die leuchtende Kette', prompt: 'Kette lösen' },
          { npc: 'ysolde', name: 'Ysolde', call: 'Ysolde ist schon vorgegangen und wehrt sich mit einem dicken Wörterbuch. Helft ihr!', done: 'Ysolde: „Ich konnte nicht warten! Hinter dieser Tür sind Bücher, die niemand gelesen hat!“' },
        ],
        why: 'Im Archivviertel von Valtheris geht jeden Abend jede Laterne aus. Ysolde sagt: Wer so viel Angst vor Licht hat, versteckt etwas. Zündet drei wieder an.',
        mark: { look: 'lantern', prompt: 'Laterne anzünden', hold: 1.4, lit: true },
        goal: 'Zündet die Laternen an', found: ['Die erste Laterne brennt. In ihrem Licht trefft ihr die Verlorenen viel besser!', 'Die zweite brennt auch. Am Ende der Gasse huscht jemand mit einem Löschhut davon.', 'Alle drei brennen, und jetzt sieht man die Tür. Sie ist schwarz angemalt!'],
        then: 'Taut die Tür des Archivs auf', won: 'Henrike und Tilo sind frei! Henrike hat den Auftrag für die Kette unter dem Hemd versteckt, hundert Jahre lang.',
      },
    },
    {
      level: 28, name: 'Der stille Glockenturm',
      perk: { icon: 'revive', name: 'Anselms Weckruf', text: 'Gehst du auf dem Weg zu einer vereisten Tür oder dahinter zu Boden, stehst du einmal pro Lauf mit 40 % Leben wieder auf.' },
      story: {
        id: 'doors_belfry', kind: 'door', door: 'belfry', by: 'brannoc', name: 'Wo jemand zurückklopft', what: 'Glocken', sites: ['q_doors_belfry'], beats: ['falling', 'duel', 'winch'],
        acts: [
          { call: 'Beim ersten Läuten bröckelt das Dach! Bleibt in Bewegung und lockt die Verlorenen unter die Steine.', line: 'Weicht den Steinen aus' },
          { foe: 'cursed_knight', name: 'Der Ruhewächter', mode: 'guard', call: 'Der Ruhewächter duldet keinen Lärm! Wartet, bis der Schein um ihn erlischt.', done: 'Der Ruhewächter ist still. Das wollte er ja.' },
          { mode: 'lower', call: 'Das Glockenseil hängt zu hoch. Dreht die Kurbel, dann kommt es herunter!', line: 'Beschützt die Kurbel' },
        ],
        why: 'Valtheris hat viele Türme, und in einem sitzt der Glöckner. Brannocs Rat: Läutet drei Glocken und horcht. Ein Glöckner klopft immer zurück.',
        mark: { look: 'bell_rope', prompt: 'Glocke läuten', hold: 1.4 },
        goal: 'Läutet die Glocken', found: ['Die erste Glocke läutet. Von weit her klopft jemand zurück!', 'Die zweite Glocke. Das Klopfen kommt von vorn, und es klingt ungeduldig.', 'Die große Glocke! Ihr Schlag fährt durch den Boden. Stellt euch auf Stroh, dann erstarren nur die anderen!'],
        then: 'Taut die Tür des Glockenturms auf', won: 'Anselm ist frei! Er bedankt sich so laut, dass ihr es noch am Portal hört.',
      },
    },
    {
      level: 28, name: 'Das Badehaus',
      perk: { icon: 'bag', name: 'Mirjas Wärmflasche', text: 'Du nimmst zu einer vereisten Tür einen Trank mehr mit.' },
      story: {
        id: 'doors_bath', kind: 'door', door: 'bath', by: 'maera', name: 'Der gestohlene Ofen', what: 'Ofenteile', sites: ['q_doors_bath'], beats: ['flood', 'clues', 'duel'],
        acts: [
          { call: 'Der Keller läuft im Takt voll Wasser! Rettet euch auf die hellen Podeste.', line: 'Übersteht die Flut' },
          { count: 3, call: 'Hier liegen lauter Rohre. Das vom Ofen ist noch warm, und der Dampf führt euch hin!', line: 'Folgt dem Dampf zum richtigen Rohr', prompt: 'Rohr anfassen' },
          { foe: 'drowned', name: 'Der Heizer', mode: 'fury', call: 'Der Heizer schleppt die Ofentür seit hundert Jahren im Kreis und wird immer wütender. Beeilt euch!', done: 'Der Heizer setzt die Ofentür ab und atmet zum ersten Mal durch.' },
        ],
        why: 'Karhaz’ Leute haben im Badehaus den Ofen abgebaut, obwohl dort Kranke lagen. Maera will, dass sie es warm haben, sobald ihr die Tür auftaut. Sammelt die Teile ein.',
        mark: { look: 'pipes', prompt: 'Ofenteil aufheben', hold: 1.2 },
        goal: 'Sammelt die Ofenteile ein', found: ['Der Kessel ist da, mit einer Beule. Maera sagt, die war schon drin.', 'Das Rohr habt ihr auch. Es fehlt nur noch die Ofentür.', 'Alle Teile sind da! Hinter euch platzt eine alte Leitung, und warmes Wasser schießt heraus.'],
        then: 'Taut die Tür des Badehauses auf', won: 'Mirja und Ole sind frei! Mirja heizt den Ofen sofort an und schickt alle erst einmal Füße waschen.',
      },
    },
    {
      level: 29, name: 'Das Bootshaus',
      perk: { icon: 'boots', name: 'Peers Eissporen', text: 'Auf dem Weg zu einer vereisten Tür und dahinter läufst du 7 % schneller.' },
      story: {
        id: 'doors_boathouse', kind: 'door', door: 'boathouse', by: 'corvin', name: 'Kein Boot verlässt den Steg', what: 'Harpunenleinen', sites: ['q_doors_boathouse'], beats: ['whirl', 'runner', 'bridge'],
        acts: [
          { call: 'Unter dem Eis dreht sich ein Strudel. Stoßt die Verlorenen hinein!', line: 'Stoßt die Verlorenen in den Strudel' },
          { foe: 'drowned', name: 'Der Leinenläufer', look: 'nets', call: 'Der Leinenläufer rennt mit dem Ende der Leine davon und wickelt alles ein! Holt ihn ein.', line: 'Holt den Leinenläufer ein', done: 'Er hat sich selbst eingewickelt. Jetzt könnt ihr die Leine kappen.' },
          { mode: 'bridge', prompt: 'Zugseil kappen', look: 'mooring', call: 'Hakon hat die Zugbrücke hochgezogen. Kappt das Seil, dann fällt sie!', line: 'Lasst die Zugbrücke herunter' },
        ],
        why: 'Der Harpunier Hakon hat das Bootshaus mit drei dicken Leinen zugebunden, damit kein Fischer hinausfährt. Corvin fragt, ob einer von ihnen Falk heißt.',
        mark: { look: 'mooring', prompt: 'Leine kappen', hold: 1.2 },
        goal: 'Kappt die Harpunenleinen', found: ['Die erste Leine ist durch. Sie pfeift euch knapp an den Ohren vorbei.', 'Zwei sind durch. Das Tor des Bootshauses wackelt schon.', 'Alle Leinen sind los! Aber das Eis knackt. Bleibt in Bewegung, dann brechen nur die Verlorenen ein!'],
        then: 'Taut die Tür des Bootshauses auf', won: 'Peer und Lone sind frei! Falk heißen sie nicht, aber Peer kennt eine Falk. Mehr sagt er nicht, das waren schon viele Wörter.',
      },
    },
    {
      level: 29, name: 'Die Kettenschmiede',
      perk: { icon: 'hammerup', name: 'Ragnas Nieten', text: 'Du fügst Wärtern hinter vereisten Türen 10 % mehr Schaden zu.' },
      story: {
        id: 'doors_chainforge', kind: 'door', door: 'chainforge', by: 'brannoc', name: 'Kein Feierabend', what: 'Kettenschlösser', sites: ['q_doors_chainforge'], beats: ['ore_cart', 'quench', 'lure'],
        acts: [
          { call: 'Auf dem Gleis stehen volle Loren. Stoßt sie an, wenn Verlorene davorstehen!', line: 'Schickt die Loren in die Gegner' },
          { call: 'Das zweite Schloss glüht noch, nach hundert Jahren! Gießt erst Wasser darauf, sonst verbrennt ihr euch.', line: 'Kühlt das Schloss ab' },
          { look: 'barrel', call: 'Neben dem letzten Schloss stehen Fässer mit Schmieröl. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Ölfässern' },
        ],
        why: 'Als die Schmiede begriffen, wofür die Kette war, hörten sie auf. Die Aufseherin schloss sie dafür ein, mit drei Schlössern aus Kettengliedern. Brannoc will das nicht so lassen.',
        mark: { look: 'chain_link', prompt: 'Schloss aufbrechen', hold: 1.6 },
        goal: 'Brecht die Kettenschlösser auf', found: ['Das erste Schloss ist auf. Drinnen schlägt jemand gegen die Wand: Sie haben euch gehört!', 'Zwei Schlösser sind auf. Irgendwo springt ein Hammerwerk an.', 'Alle Schlösser sind auf, und die Fallhämmer im Hof laufen! Zählt mit und lockt die Verlorenen darunter.'],
        then: 'Taut die Tür der Schmiede auf', won: 'Ragna und Kasper sind frei! Feierabend, nach hundert Jahren. Ragna fragt trotzdem, wo bei euch die Schmiede ist.',
      },
    },
    {
      level: 29, name: 'Die Köhlerhütte',
      perk: { icon: 'fire', name: 'Brunas Holzkohle', text: 'Du beginnst jeden Weg zu einer vereisten Tür mit einem Segen.' },
      story: {
        id: 'doors_kiln', kind: 'door', door: 'kiln', by: 'talla', name: 'Wo Rauch ist', what: 'Meiler', sites: ['q_doors_kiln'], beats: ['nest', 'falling', 'levers'],
        acts: [
          { look: 'lava_vent', foe: 'shadeling', call: 'Aus drei Glutlöchern steigen Schattlinge mit dem Rauch auf. Zerschlagt sie!', line: 'Zerschlagt die Glutlöcher' },
          { call: 'Der zweite Meiler spuckt glühende Kohlen! Bleibt in Bewegung.', line: 'Weicht den Kohlen aus' },
          { count: 3, look: 'bellows', call: 'Drei Blasebälge blasen den letzten Meiler an. Haltet immer den an, der gerade leuchtet!', line: 'Haltet den leuchtenden Blasebalg an', prompt: 'Blasebalg anhalten' },
        ],
        why: 'Bei der Köhlerhütte ist der Rauch so dicht, dass Talla gegen einen Baum gelaufen ist. Drei Meiler qualmen seit hundert Jahren. Deckt sie zu, dann findet ihr die Tür.',
        mark: { look: 'charcoal_kiln', prompt: 'Meiler zudecken', hold: 1.6 },
        goal: 'Deckt die Meiler zu', found: ['Der erste Meiler ist zu. Ihr seht wieder eure Füße!', 'Zwei sind zu. Vorn hustet jemand, und es ist keiner von euch.', 'Der letzte Meiler ist zu! Der Rest vom Rauch zieht über den Platz, und die Verlorenen husten zuerst.'],
        then: 'Taut die Tür der Köhlerhütte auf', won: 'Bruna und Finn sind frei! Beide umarmen euch, und jetzt seid ihr alle schwarz.',
      },
    },
  ],
  boss: {
    id: 'doors_lodge', kind: 'door', door: 'lodge', by: 'ysolde', name: 'Die geschwärzte Zeile', what: 'Wegzeichen', sites: ['q_doors_lodge'], beats: ['lure', 'sleepers', 'duel'],
    acts: [
      { look: 'barrel', call: 'Der Fallensteller hat Fässer voll Nägel aufgestellt. Lockt die Verlorenen hinein!', line: 'Lockt sie zu den Fässern' },
      { foe: 'thorn_beast', call: 'Pst! Ulfs Dornenbestien schlafen vor dem zweiten Zeichen. Geht langsam, dann bleibt das so.', line: 'Schleicht an den Bestien vorbei', prompt: 'Zeichen lesen' },
      { foe: 'thorn_beast', name: 'Ulfs Leitbestie', mode: 'charge', call: 'Ulfs Leitbestie bewacht das letzte Zeichen! Sie rennt immer geradeaus. Lockt sie gegen einen Baum!' },
    ],
    why: 'Hinter das Papier gehalten macht Linns Laterne die geschwärzte Zeile lesbar: „Jägerhaus. Die Zeugin.“ Sie hat den Weg für Freunde markiert, mit drei Zeichen im Holz.',
    mark: { look: 'stump', prompt: 'Zeichen lesen', hold: 1.2 },
    goal: 'Folgt den Zeichen der Jägerin', found: ['Eine Eule, die nach Norden schaut. Dort geht es weiter.', 'Ein Hase, der hinkt. Das heißt wohl: Passt auf, wo ihr hintretet!', 'Eine Tür mit einem Fuchs davor. Ihr seid da, aber rundherum liegen Bärenfallen!'],
    then: 'Taut die Tür des Jägerhauses auf', won: 'Jorid ist frei! Alle acht Türen aus Gunnars Buch sind offen.',
  },
  pool: [
    {
      id: 'doors_dough', kind: 'escort', by: 'guest_mill', needs: 'doors_mill', name: 'Der alte Sauerteig', what: 'Verstecke', sites: ['q_doors_dough'], beats: ['spores', 'sleepers', 'swarm'],
      acts: [
        { call: 'Schlafpilze! Lockt die Verlorenen hinein und bleibt selbst draußen.', line: 'Lockt sie in die Schlafpilze' },
        { call: 'Im Vorratskeller schlafen Wachen auf den Mehlsäcken. Geht langsam, dann bleibt das so.', line: 'Schleicht zum Vorrat', prompt: 'Vorrat durchsuchen' },
        null,
      ],
      why: 'Bertil hat seinen Sauerteig vor hundert Jahren im Wald versteckt, damit Gunnar ihn nicht pfändet. Er schwört, der lebt noch. Er kommt selbst mit, denn der Teig kennt nur ihn.',
      mark: { look: 'flour_sacks', prompt: '', npc: 'guest_mill' },
      goal: 'Begleitet Bertil zu den Verstecken', found: ['Nur Mäuse. Dicke, zufriedene Mäuse.', 'Hier war er! Er ist aber umgezogen, sagt Bertil. Teig macht das.', 'Da ist er! Er ist aus dem Topf gewachsen und hat den halben Schuppen gefüllt.'],
      talk: ['„Ein guter Sauerteig ist wie ein Hund. Man muss ihn füttern und mit ihm reden.“', '„Svea wollte ihn Klaus nennen. Ich habe gesagt, man gibt Essen keine Namen. Also heißt er Klaus.“', '„Riecht ihr das? Sauer, mit einem Hauch Nuss. Oder das bin ich.“', '„Komm, Klaus. Wir gehen nach Hause.“'],
      then: 'Bringt Bertil und den Teig hinaus', won: 'Klaus ist gerettet. Morgen gibt es für alle Brot, auch für Corvin, aber der zahlt.',
    },
    {
      id: 'doors_collector', kind: 'hunt', by: 'talla', name: 'Der Brennholzeintreiber', what: 'Kämpfe', sites: ['q_doors_collector'], foe: 'wood_taker', beats: ['clues', 'lure', 'duel'],
      acts: [null, { look: 'barrel' }, { mode: 'fury' }],
      why: 'Einer von Karhaz’ Holzeintreibern sammelt immer noch. Letzte Nacht hat er die Bank mitgenommen, auf der Talla saß. Sie ist erst beim Hinfallen aufgewacht.',
      goal: 'Findet den Brennholzeintreiber', found: ['Er wirft euch ein Stuhlbein an den Kopf und läuft davon! Folgt ihm.', 'Er flieht zu seinem Holzlager. Es ist sehr groß. Da ist auch ein Klavier dabei.'],
      won: 'Der Eintreiber ist besiegt. Tallas Bank steht wieder, und sie hat jetzt eine Kette daran.',
    },
    {
      id: 'doors_books', kind: 'salvage', by: 'guest_archive', needs: 'doors_archive', name: 'Umzug mit Büchern', what: 'Bücherkisten', sites: ['q_doors_books'], beats: ['levers', 'nest', 'falling'],
      acts: [
        { count: 3, look: 'gearwork', call: 'Der Lesesaal ist mit einem Gitter verschlossen. Legt immer den Hebel um, der leuchtet!', line: 'Öffnet das Gitter', prompt: 'Hebel umlegen' },
        { look: 'bookshelf', foe: 'shadeling', call: 'Aus drei Regalen kriechen Schattlinge. Es sind leider die Regale mit den Kochbüchern. Zerschlagt sie!', line: 'Zerschlagt die Regale' },
        { call: 'Die Decke gibt nach! Holt die letzte Kiste und bleibt in Bewegung.', line: 'Holt die Kiste und weicht den Steinen aus' },
      ],
      why: 'Henrike lässt ihre Bücher nicht allein im Dunkeln stehen. Drei Kisten müssen mit, sagt sie. Es waren einmal dreihundert, Ysolde hat verhandelt.',
      mark: { look: 'crate', prompt: 'Bücherkiste aufheben', hold: 0.8 },
      goal: 'Bringt die Bücher zum Karren', found: ['Die erste Kiste ist verladen: Steuerlisten. Henrike hat geweint vor Glück.', 'Die zweite ist verladen: Gedichte über Steuern.', 'Alles ist verladen! Aber die Verlorenen wollen auch etwas zu lesen.'],
      then: 'Verteidigt die Bücher', won: 'Drei Kisten Bücher sind gerettet. Tilo sucht schon ein Versteck, in dem man beim Sortieren schlafen kann.',
    },
    {
      id: 'doors_night', kind: 'dark', by: 'maera', name: 'Die Nacht im Färberviertel', what: 'Risse', sites: ['q_doors_night'], beats: ['clues', 'winch', 'nest'],
      acts: [
        { call: 'Drei Risse, aber zwei davon sind nur auf die Wand gemalt. Aus dem echten zieht es kalt!', line: 'Findet den echten Riss', prompt: 'Riss ansehen' },
        { call: 'Der Riss steckt unten im Färberbrunnen. Dreht die Kurbel, dann kommt er hoch!', line: 'Beschützt die Kurbel' },
        { look: 'bath_tub', call: 'Aus drei Farbbottichen steigen Schattlinge, und zwar bunte. Zerschlagt sie!', line: 'Zerschlagt die Bottiche' },
      ],
      why: 'Seit ihr Türen auftaut, entkommt auch alte Dunkelheit. Im Färberviertel hängt sie am dichtesten. Maera bittet euch: Schließt wenigstens einen Riss.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und das Blau an den Häusern ist wieder blau. Zwei sind noch offen.', 'Der zweite ist zu. Jetzt sieht man auch das Rot. Der letzte ist der größte!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Das Viertel ist wieder so bunt, dass Maera die Augen zumachen muss. Sagt sie.',
    },
    {
      id: 'doors_stove', kind: 'hold', by: 'guest_bath', needs: 'doors_bath', name: 'Heißes Wasser für alle', what: 'Holz und Ofen', sites: ['q_doors_stove'], beats: ['flood', 'runner', 'guard'],
      acts: [
        { call: 'Das Holz liegt trocken auf einem Podest, und rundherum steigt das Wasser. Rettet euch hinauf!', line: 'Übersteht die Flut' },
        { foe: 'drowned', name: 'Der Holzschlepper', look: 'firewood', call: 'Einer rennt mit dem trockenen Holz ins Nasse! Holt ihn ein, bevor es nichts mehr nützt.', line: 'Holt euch das Holz zurück' },
        null,
      ],
      why: 'Im Heiligtum steht noch ein zweiter Badeofen. Mirja will ihn einmal richtig heiß laufen lassen, bevor er zu euch in den Hof kommt. Leider lockt die Wärme alle an.',
      mark: { look: 'firewood', prompt: 'Holz mitnehmen', hold: 1.2 },
      keep: { look: 'bath_stove', fire: true, stock: 'firewood', name: 'Der Ofen', short: 'Ofen', bring: 'Bringt das Holz zum Badeofen', start: 'Heizt den Badeofen an', prompt: 'Ofen anheizen', seen: 'Der Ofen brennt! Und schon kommen alle, die kalte Füße haben.', feed: 'Holz nachlegen', fell: 'Der Ofen ist ausgegangen!', again: 'Heizt den Ofen wieder an', retry: 'Ofen wieder anheizen', lost: 'Der Ofen ist kalt und voll Wasser. Heute badet niemand.', boon: 'Schön warm' },
      goal: 'Holt trockenes Holz', found: ['Das erste Holz habt ihr. Es ist fast trocken.', 'Das reicht. Ab damit zum Badeofen!', 'Das Wasser blubbert!'],
      then: 'Haltet den Ofen heiß', won: 'Der Ofen läuft, und das Wasser ist heiß. Mirja hat eine Liste, wer zuerst baden muss. Ihr steht oben.',
    },
    {
      id: 'doors_couriers', kind: 'free', by: 'veyra', name: 'Zum vierten Mal dieselben drei', what: 'Boten', sites: ['q_doors_couriers'], beats: ['whirl', 'winch', 'runner'],
      acts: [
        { call: 'Der erste Käfig steht an einem Strudel. Stoßt die Wachen hinein!', line: 'Stoßt die Wachen in den Strudel' },
        { mode: 'lower', call: 'Der zweite Bote hängt unter der Decke und klingelt. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
        { foe: 'drowned', name: 'Der Schlüsselträger', call: 'Der Schlüsselträger rennt davon, denn das Klingeln macht ihn verrückt! Holt ihn ein.', line: 'Holt euch den Schlüssel', done: 'Ihr habt den Schlüssel. Der letzte Käfig klingelt vor Freude.' },
      ],
      why: 'Reesa hat ihren drei Boten Glöckchen an die Mützen genäht, damit man sie leichter findet. Das hat geklappt. Leider haben die Ertrunkenen sie zuerst gefunden.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. „Ich hätte die Mütze abnehmen sollen“, sagt er.', 'Zwei sind frei. Der dritte winkt nicht mehr, er klingelt nur noch.', 'Alle drei sind frei! Schnell zum Ausgang, sie klingeln bei jedem Schritt.'],
      then: 'Bringt die Boten zum Ausgang', won: 'Die Boten sind frei. Reesa überlegt jetzt, ob sie einfach hierbleiben sollen.',
    },
    {
      id: 'doors_links', kind: 'seals', by: 'guest_chainforge', needs: 'doors_chainforge', name: 'Ragnas elf Glieder', what: 'Kettenglieder', sites: ['q_doors_links'], beats: ['quench', 'falling', 'ore_cart'],
      acts: [
        { call: 'Die ersten Glieder glühen noch. Gießt Wasser darauf, dann werden sie spröde!', line: 'Kühlt die Glieder ab' },
        { call: 'Über den nächsten Gliedern regnet es Glut. Bleibt in Bewegung!', line: 'Weicht der Glut aus' },
        { call: 'Die letzten Glieder liegen quer auf dem Gleis. Stoßt die Loren an, die räumen das weg!', line: 'Schickt die Loren los' },
      ],
      why: 'Elf Glieder der alten Kette hat Ragna geschmiedet. Sie liegen noch auf drei Haufen im Erzhafen, und sie schläft schlecht, solange es sie gibt. Zerschlagt sie.',
      mark: { look: 'sun_link', prompt: '' },
      goal: 'Zerschlagt die Kettenglieder', found: ['Vier Glieder sind Schrott. Es klang wie eine sehr schlechte Glocke.', 'Acht sind Schrott. Die letzten drei liegen am Gleis.', 'Alle elf sind Schrott! Der Lärm hat den ganzen Hafen geweckt. Lauft!'],
      then: 'Lauft zum Hafentor', won: 'Elf von elf. Ragna macht aus dem Schrott Türangeln, und zwar welche, die leicht aufgehen.',
    },
    {
      id: 'doors_toys', kind: 'traces', by: 'guest_kiln', needs: 'doors_kiln', name: 'Finns Holztiere', what: 'Holztiere', sites: ['q_doors_toys'], beats: ['sleepers', 'clues', 'runner'],
      acts: [
        { call: 'Der Holzbär liegt mitten zwischen schlafenden Bestien. Geht langsam, dann bleibt es ruhig!', line: 'Schleicht zum Holzbären', prompt: 'Holzbär aufheben' },
        { count: 4, call: 'Hier hat jemand viele Löcher gegraben. Kleine Pfotenspuren führen zum richtigen!', line: 'Folgt den Pfotenspuren', prompt: 'Im Loch nachsehen' },
        { foe: 'ember_fiend', name: 'Der Glutkobold', look: 'urn', call: 'Ein Glutkobold spielt mit der Holzente und gibt sie nicht her! Holt ihn ein.', line: 'Holt euch die Holzente zurück', done: 'Der Kobold lässt die Ente fallen und schmollt.' },
      ],
      why: 'Bär, Dachs und Ente lagen draußen, als die Tür der Köhlerhütte zufror. Finn hat hundert Jahre geschlafen und gleich nach dem Aufwachen gefragt, wo sie sind. Jetzt fragt er stündlich.',
      mark: { look: 'urn', prompt: 'Holztier aufheben', hold: 1.2 },
      goal: 'Sucht Finns Holztiere', found: ['Der Bär ist da. Ein Ohr fehlt, aber das war schon immer so.', 'Der Dachs auch! Jetzt fehlt nur noch die Ente.', 'Alle drei! Aber der Kobold hat seine großen Brüder geholt.'],
      then: 'Beschützt die Holztiere', won: 'Bär, Dachs und Ente sind zu Hause. Finn hat ihnen alles erzählt, und es hat zwei Stunden gedauert.',
    },
  ],
};
