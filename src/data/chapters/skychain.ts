/**
 * Die Kette hinauf, das Kapitel nach der Wüste: Jemand flickt nachts die Kette der Sonne. Es sind Arnulf und Frauke aus Brannocs Familie, und sie glauben Karhaz' Lüge,
 * dass die Sonne ohne Kette auf das Land fällt. Frauke sieht es, zweifelt aber, weil ihr Vater weiterhämmert; Arnulf glaubt nur dem Zeichen der Familie. Plan: docs/befunde/kapitel-kette.md.
 * Danach beginnt der Aufstieg ohne Ende (data/chain, sim/world/climb).
 */
import type { ChapterDef } from './types';

export const skychain: ChapterDef = {
  region: 'skychain', bossLevel: 30,
  stages: [
    {
      level: 29, name: 'Der Fuß der Kette',
      perk: { icon: 'gloves', name: 'Brannocs Kletterhandschuhe', text: 'Zieht die Kette an, rutschst du nur halb so weit und verlierst nur halb so viel Leben.' },
      story: {
        id: 'chain_tracks', kind: 'traces', by: 'veyra', name: 'Wer flickt da oben?', what: 'Glieder', sites: ['q_chain_tracks'], beats: ['lure', 'runner', 'quench'],
        acts: [
          { look: 'barrel', call: 'Am Ende der Kette stehen Fässer mit Schmieröl. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Ölfässern' },
          { foe: 'link_mender', name: 'Der eilige Geselle', call: 'Ein Geselle hat euch gesehen und rennt mit seinem Kettenglied davon! Holt ihn ein.', line: 'Holt den Gesellen ein', done: 'Der Geselle lässt das Glied fallen. Seht es euch in Ruhe an.' },
          { call: 'Das jüngste Glied ist so frisch, dass es noch glüht! Gießt Wasser darauf.', line: 'Kühlt das Glied ab' },
        ],
        why: 'Die gerissene Kette wächst jede Nacht ein Stück nach, und Reesa hört oben Hämmer. Seht euch die neuen Glieder an.',
        mark: { look: 'sun_link', prompt: 'Glied ansehen', hold: 1.4 },
        goal: 'Seht euch die neuen Glieder an', found: ['In das Eisen ist ein Zeichen geschlagen: ein Hammer, und darüber eine kleine Sonne.', 'Dasselbe Zeichen, und die Schläge sind noch blank. Dieses Glied ist keine Woche alt!', 'Dreimal dasselbe Zeichen. Es hängt auch über Brannocs Schmiede! Und unter euch rasselt es.'],
        then: 'Besiegt die Verlorenen', won: 'Hammer und Sonne: Das ist das Zeichen von Brannocs Familie. Fragt ihn, wer da oben schmiedet.',
      },
    },
    {
      level: 30, name: 'Fraukes Amboss',
      perk: { icon: 'shield', name: 'Fraukes Karabiner', text: 'Hältst du dich an einem Ring fest, während die Kette anzieht, bekommst du einen Schild in Höhe von 10 % deines maximalen Lebens.' },
      story: {
        id: 'chain_frauke', kind: 'seals', by: 'brannoc', name: 'Die Schmiedin am Amboss', what: 'Kettenschlösser', sites: ['q_chain_frauke'], chief: 'chain_daughter', beats: ['levers', 'falling', 'guard'],
        acts: [
          { count: 3, look: 'bellows', cover: 'heat', call: 'Drei Blasebälge halten das erste Schloss glühend heiß. Haltet immer den an, der gerade leuchtet!', line: 'Haltet den leuchtenden Blasebalg an', prompt: 'Blasebalg anhalten' },
          { mode: 'meteor', call: 'Von den Hämmern über euch fliegen glühende Nieten! Bleibt in Bewegung und lockt die Verlorenen darunter.', line: 'Weicht den Nieten aus' },
          null,
        ],
        why: 'Oben schmiedet Frauke, die Nichte von Brannocs Urgroßvater. Sie hat ihren Gang mit drei Schlössern zugesperrt, weil sie euch für Räuber hält.',
        mark: { look: 'chain_link', prompt: '' },
        goal: 'Öffnet die Kettenschlösser', found: ['Das erste Schloss ist kalt und springt auf.', 'Das zweite Schloss ist offen. Weiter vorn schlägt ein Hammer, sehr schnell und sehr wütend.', 'Das letzte Schloss ist offen, und Frauke setzt sich auf ihren Amboss. Aber ihre Gesellen kommen! Lauft zum Balkon.'],
        then: 'Lauft zum Balkon', won: 'Die Sonne ist aufgegangen und nicht heruntergefallen. „Aber oben hämmert mein Vater noch“, sagt Frauke. „Vielleicht hält nur er sie fest.“',
      },
    },
    {
      level: 30, name: 'Der Vorarbeiter',
      perk: { icon: 'flag', name: 'Die Pfeife des Vorarbeiters', text: 'Reißt die Kette Gegner mit, bleiben sie doppelt so lange betäubt.' },
      story: {
        id: 'chain_foreman', kind: 'hunt', by: 'talla', name: 'Der Mann mit dem Zettel', what: 'Kämpfe', sites: ['q_chain_foreman'], foe: 'foreman', beats: ['sleepers', 'nest', 'duel'],
        acts: [
          { mode: 'stand', call: 'Der Vorarbeiter schläft im Stehen, mit dem Zettel vor dem Gesicht. Der erste Schlag sitzt!', line: 'Schleicht euch an den Vorarbeiter heran' },
          { look: 'lectern', line: 'Zerschlagt die Rednerpulte' }, { mode: 'guard' },
        ],
        why: 'Jeden Abend brüllt ein toter Vorarbeiter denselben Zettel herunter: „Ohne Kette fällt die Sonne!“ Talla will den Zettel haben, und ihre Ruhe.',
        goal: 'Findet den Vorarbeiter', found: ['Er ruft: „Das ist eine unerlaubte Pause!“ und läuft davon. Folgt ihm!', 'Er flieht auf sein Podest und hält den Zettel ganz fest. Dort oben kann er nicht mehr weg!'],
        won: 'Ihr habt den Zettel. Auf der Rückseite steht in Karhaz’ Schrift: „Die Sonne fällt nicht. Sagt es den Schmieden nie.“',
      },
    },
    {
      level: 30, name: 'Hundert Jahre Post',
      perk: { icon: 'chain', name: 'Das Zeichen der Familie', text: 'Du beginnst jeden Weg auf der Kette mit einem Segen.' },
      story: {
        id: 'chain_letters', kind: 'salvage', by: 'ysolde', name: 'Nicht zugestellt', what: 'Postsäcke', sites: ['q_chain_letters'], beats: ['clues', 'bridge', 'ally'],
        acts: [
          { count: 3, look: 'sacks', trace: 'paper', call: 'Die meisten Säcke sind voll alter Kohlenrechnungen. Nur einer riecht nach Tinte. Folgt der Papierspur!', line: 'Findet den Sack mit den Briefen', prompt: 'In den Sack schauen' },
          { mode: 'wall', look: 'chain_pillar', prompt: 'Kette losschlagen', call: 'Der Saal ist zugemauert, damit niemand die Post findet. Schlagt die Kette los, dann bricht die Mauer!', line: 'Brecht die Mauer auf' },
          { npc: 'woodcutter', name: 'Der alte Postgeselle', call: 'Ein Geselle bewacht den letzten Sack ganz allein gegen die Aufseher. Helft ihm!', done: 'Der Postgeselle: „Endlich holt sie jemand ab! Ich komme mit, bis sie verladen sind.“' },
        ],
        why: 'Brannocs Urgroßvater hat Arnulf sein Leben lang geschrieben. Kein Brief kam an, sagt Ysolde: Der Vorarbeiter hat alle weggesperrt.',
        mark: { look: 'sacks', prompt: 'Postsack aufheben', hold: 0.8 },
        goal: 'Bringt die Post zum Karren', found: ['Der erste Sack ist verladen. Jeder Brief beginnt mit: „Lieber Arnulf, die Sonne bleibt von allein oben.“', 'Der zweite ist verladen. Unter jedem Brief ist das Zeichen der Familie, Hammer und Sonne.', 'Alle Briefe sind da, hundert Stück! Aber die Aufseher wollen sie zurück.'],
        then: 'Verteidigt die Post', won: 'Hundert Briefe, und keiner war je geöffnet. Brannoc soll sie Arnulf selbst bringen.',
      },
    },
    {
      level: 30, name: 'Die Treppe der Glieder',
      perk: { icon: 'potion', name: 'Brannocs Pausenbrot', text: 'Du nimmst auf die Kette einen Trank mehr mit.' },
      story: {
        id: 'chain_home', kind: 'escort', by: 'brannoc', name: 'Brannoc steigt hinauf', what: 'alte Glieder', sites: ['q_chain_home'], beats: ['sleepers', 'duel', 'winch'],
        acts: [
          { foe: 'link_mender', call: 'Pst! Zwischen den Gräbern schlafen Gesellen. Geht langsam, dann bleibt das so.', line: 'Schleicht an den Gesellen vorbei', prompt: 'Namen lesen lassen' },
          { foe: 'sol_shield', name: 'Der Altgeselle', mode: 'charge', call: 'Der Altgeselle lässt niemanden an das Glied des Urgroßvaters! Er stürmt immer geradeaus. Lockt ihn gegen eine Wand!', done: 'Der Altgeselle sieht Brannoc lange an und nimmt die Mütze ab.' },
          { mode: 'gate', call: 'Das Joch ist verriegelt. Dreht die Kurbel, dann geht es auf!', line: 'Beschützt die Kurbel', done: 'Das Joch ist offen. Dahinter sieht man den großen Nagel!' },
        ],
        why: 'Arnulf glaubt nur seiner Familie. Also nimmt Brannoc das Zeichen von der Tür, die Briefe und Brote und geht zum ersten Mal hinauf.',
        mark: { look: 'chain_link', prompt: '', npc: 'brannoc' },
        goal: 'Begleitet Brannoc zu den alten Gliedern', found: ['Hier stehen alle Namen der Gesellen. Brannoc liest jeden einzelnen vor, leise.', '„Das hat mein Urgroßvater gemacht“, sagt Brannoc. „Sauber geschweißt. Ich wünschte, es wäre schlechter.“', 'Brannoc bleibt kurz stehen und sieht hinunter. „Hoch“, sagt er. Dann geht er weiter.'],
        talk: ['„Ich habe Brote dabei. Falls Arnulf Hunger hat. Tote haben keinen Hunger, ich weiß. Trotzdem.“', '„Als Kind habe ich gefragt, wer den Hammer über unsere Tür gehängt hat. Da haben alle plötzlich den Tisch abgeräumt.“', '„Was sagt man zu jemandem, der seit hundert Jahren zu spät zum Essen kommt?“', '„Hört ihr das? Das ist sein Hammer. Er schlägt wie ich, nur trauriger.“'],
        then: 'Bringt Brannoc bis unter den Nagel', won: 'Brannoc ist oben und hält das Zeichen der Familie ganz fest. Jetzt geht es nur noch um Arnulf.',
      },
    },
  ],
  boss: {
    id: 'chain_nail', kind: 'boss', by: 'brannoc', name: 'Arnulf am großen Nagel', what: 'Boss', sites: ['q_chain_nail'], foe: 'chain_father',
    why: 'Oben am Nagel hämmert Arnulf und lässt niemanden heran. Haltet ihn auf, bis Frauke und Brannoc ihm das Zeichen und die Briefe zeigen können.',
    goal: 'Geht zu Arnulf auf den großen Nagel', found: [], won: 'Arnulf legt den Hammer weg.',
  },
  pool: [
    {
      id: 'chain_break', kind: 'hold', by: 'talla', name: 'Pause ist Pflicht', what: 'Holz und Feuer', sites: ['q_chain_break'], beats: ['runner', 'falling', 'guard'],
      acts: [
        { foe: 'link_mender', name: 'Der Kohlenträger', look: 'firewood', call: 'Der Kohlenträger will das Holz zur Esse schleppen, nicht zum Rastplatz! Holt ihn ein.', line: 'Holt euch das Holz zurück' },
        { mode: 'meteor', call: 'Der Wind weht glühende Schlacke von oben herunter! Bleibt in Bewegung.', line: 'Holt das Holz und weicht der Schlacke aus' },
        null,
      ],
      why: 'Wer so hoch steigt, braucht einen Platz zum Sitzen, sagt Talla. Der alte Rastplatz ist kalt und umgeweht. Macht dort wieder Feuer!',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Es ist trocken, denn hier oben regnet es nie.', 'Das reicht. Bringt es zum Rastplatz!', 'Es brennt! Und es zieht kein bisschen.'],
      then: 'Haltet das Feuer am Brennen', won: 'Der Rastplatz ist wieder warm. Talla hat ein Schild gemalt: „Hier wird gesessen!“',
    },
    {
      id: 'chain_crew', kind: 'free', by: 'maera', name: 'Drei, die Feierabend wollten', what: 'Gesellen', sites: ['q_chain_crew'], beats: ['levers', 'sleepers', 'winch'],
      acts: [
        { count: 3, look: 'gearwork', call: 'Ein Räderwerk verriegelt den ersten Käfig. Löst immer das Rad, das gerade leuchtet!', line: 'Löst das leuchtende Rad', prompt: 'Rad lösen' },
        { foe: 'war_hound', call: 'Vor dem zweiten Käfig schlafen die Hunde der Aufseher. Geht langsam, dann bleibt das so!', line: 'Schleicht zum Käfig', prompt: 'Leise aufbrechen' },
        { mode: 'lower', call: 'Der dritte Käfig hängt über der Tiefe. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
      ],
      why: 'Drei Gesellen haben gefragt, wann Feierabend ist. Seit achtzig Jahren sitzen sie dafür im Käfig. Maera möchte ihre Seelen nach Hause bringen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die drei Gesellen', found: ['Der erste ist frei. „Ist jetzt Feierabend?“, fragt er.', 'Zwei sind frei. Der zweite fragt dasselbe. Ihr sagt noch einmal Ja.', 'Alle drei sind frei! Der dritte fragt gar nicht erst, der rennt schon los.'],
      then: 'Bringt die Gesellen hinaus', won: 'Alle drei haben Feierabend. Maera hat ihnen Tee gekocht, und sie sind davor eingeschlafen.',
    },
    {
      id: 'chain_night', kind: 'dark', by: 'maera', name: 'Hinter dem Mondschein', what: 'Risse', sites: ['q_chain_night'], beats: ['clues', 'nest', 'falling'],
      acts: [
        { call: 'Hier sind drei Risse, aber nur einer ist echt. Seht genau hin: Aus dem echten zieht es kalt heraus!', line: 'Findet den echten Riss', prompt: 'Riss ansehen' },
        { look: 'crystal_violet', call: 'Aus drei schwarzen Kristallen kriechen Schattlinge. Zerschlagt sie!', line: 'Zerschlagt die Kristalle' },
        { mode: 'eclipse_orb', call: 'Der letzte Riss spuckt Dunkelheit in großen Tropfen! Bleibt in Bewegung.', line: 'Weicht den Tropfen aus und schließt den Riss' },
      ],
      why: 'Auf der Rückseite der Kette ist es nie hell. Aus drei Rissen tropft dort Dunkelheit auf Maeras Dach. Schließt wenigstens einen!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und warme Luft steigt aus dem Tal herauf. Zwei sind noch offen.', 'Der zweite Riss ist zu. Der letzte hängt direkt am Eisen und zieht daran!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Es tropft nicht mehr, und Maera könnte endlich schlafen, wenn sie nicht vor Freude so wach wäre.',
    },
    {
      id: 'chain_rivets', kind: 'salvage', by: 'corvin', name: 'Goldene Nieten', what: 'Nietenkisten', sites: ['q_chain_rivets'], beats: ['ore_cart', 'winch', 'runner'],
      acts: [
        { call: 'Auf den Schienen stehen volle Nietenwagen. Stoßt sie an, wenn Verlorene davorstehen!', line: 'Schickt die Wagen in die Gegner', prompt: 'Wagen anstoßen', done: 'Ein Wagen hat das Lagergitter eingedrückt. Der Weg ist frei!' },
        { mode: 'lower', call: 'Die zweite Kiste steht ganz oben im Regal. Dreht die Kurbel, dann kommt sie herunter!', line: 'Beschützt die Kurbel' },
        { foe: 'link_mender', name: 'Der Lagerverwalter', call: 'Der Lagerverwalter rennt mit der letzten Kiste davon, denn ihr habt keinen Lieferschein! Holt ihn ein.', line: 'Holt euch die Kiste zurück' },
      ],
      why: 'Für die Kette gab es Millionen Nieten, und eine Kiste davon soll aus Gold sein. Corvin weiß nicht, welche. Also will er drei.',
      mark: { look: 'crate', prompt: 'Nietenkiste aufheben', hold: 0.8 },
      goal: 'Bringt die Nieten zum Karren', found: ['Die erste Kiste ist verladen. Drin ist Eisen, und zwar sehr schweres.', 'Die zweite ist verladen. Drin ist auch Eisen, aber es ist hübscher.', 'Die dritte glänzt! Leider hat Corvin laut gejubelt, und nun kommen alle.'],
      then: 'Verteidigt den Karren', won: 'Die Nieten sind aus Messing. Corvin verkauft sie trotzdem als goldfarben, und das stimmt sogar.',
    },
    {
      id: 'chain_worm', kind: 'hunt', track: 'iron', by: 'brannoc', name: 'Der Ringfresser', what: 'Kämpfe', sites: ['q_chain_worm'], foe: 'ring_eater', beats: ['bridge', 'lure', 'duel'],
      acts: [{ mode: 'wall' }, { look: 'barrel' }, { mode: 'charge' }],
      why: 'Ein riesiger Kettenwurm frisst jede Nacht Halteringe, sagt Brannoc. Bald kann sich hier oben niemand mehr festhalten.',
      goal: 'Findet den Ringfresser', found: ['Er hat sich durch die Wand gefressen! Folgt den Krümeln, sie sind aus Eisen.', 'Er kriecht in sein Nest. Dort klappert es wie in einer Besteckschublade.'],
      won: 'Der Ringfresser ist besiegt. In seinem Bauch lagen einundvierzig Ringe und Brannocs zweitbeste Zange.',
    },
  ],
  back: [
    {
      id: 'chain_workshop', kind: 'escort', by: 'ysolde', name: 'So breit ist kein Fluss', what: 'Beweise', sites: ['q_chain_workshop'], beats: ['nest', 'clues', 'bridge'],
      acts: [
        { look: 'crate', foe: 'shadeling', call: 'Aus drei Kohlenkisten kriechen Schattlinge. Zerschlagt sie, bevor Ysolde niesen muss!', line: 'Zerschlagt die Kohlenkisten' },
        { count: 3, look: 'drafting_table', target: 'drafting_table', call: 'Überall liegen Zeichnungen, aber nur eine zeigt die ganze Kette. Folgt den Tintenflecken!', line: 'Findet die richtige Zeichnung', prompt: 'Zeichnung ansehen' },
        { mode: 'wall', look: 'chain_pillar', prompt: 'Kette lösen', call: 'Der Durchgang zum Hof ist zugemauert, und nur eine Kette hält die Mauer noch. Löst sie, dann kippt alles um!', line: 'Macht den Weg zum Hof frei' },
      ],
      why: 'Karhaz hat behauptet, die Kette sei für eine Brücke. Brannocs Urgroßvater hat nachgemessen. Seine Rechnung liegt noch in der alten Werkstatt in Valtheris.',
      mark: { look: 'lectern', prompt: '', npc: 'ysolde' },
      goal: 'Begleitet Ysolde durch die Werkstatt', found: ['Eine Rechnung über elf Wagen Kohle. „Für eine Brücke!“, ruft Ysolde. „Aus Kohle!“', 'Die Zeichnung ist elf Meter lang. Unten steht: „So breit ist kein Fluss.“', 'Im Schrank liegt der letzte Zettel: „Arnulf, komm mit. Bitte.“ Ysolde steckt ihn ganz vorsichtig ein.'],
      talk: ['„Ein Schmied, der rechnet! Den hätte ich gern gekannt.“', '„Nichts anfassen. Außer den Sachen, die ich anfasse.“', '„Hier haben sie die ganze Nacht gestritten. Man sieht noch die Beule im Tisch.“', '„Im Hof soll ein Modell der Kette stehen, mit einer kleinen Sonne daran. Bitte lasst es funktionieren!“'],
      then: 'Bringt Ysolde zum Kettenmodell', won: 'Ysolde hat den Beweis: Der längste Fluss des Landes ist schmaler als ein einziges Kettenstück.',
    },
  ],
  wish: {
    from: 2,
    quest: {
      id: 'chain_lanterns', kind: 'traces', by: 'tarik', name: 'Laternen für ganz oben', what: 'Laternen', sites: ['q_chain_lanterns'], beats: ['falling', 'ally', 'levers'],
      acts: [
        { mode: 'meteor', call: 'Der Wind reißt glühende Nieten los! Bleibt in Bewegung, dann hängt die Laterne trotzdem gleich.', line: 'Hängt die Laterne auf und weicht den Nieten aus' },
        { npc: 'tarik', name: 'Tarik', call: 'Tarik ist mit der zweiten Laterne schon vorgegangen und wehrt sich mit einer Putzbürste. Helft ihm!', done: 'Tarik: „Das Glas ist heil! Mir geht es übrigens auch gut.“' },
        { count: 3, look: 'chain_pillar', call: 'Der letzte Mast ist festgezurrt. Löst immer die Kette, die gerade leuchtet!', line: 'Löst die leuchtende Kette', prompt: 'Kette lösen' },
      ],
      why: 'Wer nachts von der Kette herunterkommt, sieht die Stufen nicht. Tarik hat drei Laternen gebaut, die auch im Sturm brennen. Hängt sie ganz oben auf.',
      mark: { look: 'lantern', prompt: 'Laterne aufhängen', hold: 1.4, lit: true },
      goal: 'Hängt Tariks Laternen auf', found: ['Die erste Laterne brennt. Der Wind pustet, und sie brennt einfach weiter.', 'Die zweite brennt auch. Von unten sieht das bestimmt aus wie ein neuer Stern.', 'Alle drei brennen! So hell war es hier oben noch nie, und das gefällt nicht jedem.'],
      then: 'Beschützt die Laternen', won: 'Drei Laternen leuchten über der Kette. Tarik sagt, er hat vor Freude seine Brille geputzt, und er trägt gar keine.',
    },
  },
};
