/**
 * Rückwege: freie Aufträge späterer Kapitel in früheren Gebieten, auf dem Level der laufenden Etappe. In jeder Etappe steht einer davon mit zur Wahl.
 * Sie zeigen, was sich dort seit dem Sieg über den Boss getan hat, und bringen den Rohstoff des alten Gebiets.
 */
import type { QuestText } from './types';

/** Kapitel 2: zurück in die Wälder */
export const valtherisBack: QuestText[] = [
  {
    id: 'valtheris_carpenters', kind: 'free', by: 'veyra', name: 'Balken für den Hof', what: 'Zimmerleute', sites: ['q_valtheris_carpenters'], beats: ['winch', 'levers', 'ally'],
    acts: [{ look: 'cage', line: 'Kurbelt den Käfig vom See herüber', prompt: 'Kurbel drehen' }, { look: 'gearwork', line: 'Öffnet die Schleusen der Reihe nach', prompt: 'Schleuse öffnen' }, { npc: 'woodcutter', name: 'Der Zimmermann', call: 'Der dritte Zimmermann wehrt sich auf dem Floß!' }],
    why: 'Drei Zimmerleute wollten am See Holz für unsere neuen Häuser schlagen. Verlorene haben sie gefangen. Holt sie da raus!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Zimmerleute', found: ['Der Käfig ist unten, und der erste Zimmermann ist frei.', 'Zwei sind frei. Der dritte kämpft draußen auf dem Steg. Helft ihm!', 'Alle drei sind frei. Bringt sie zum Bootshaus!'],
    then: 'Bringt die Zimmerleute zum Bootshaus', won: 'Die Zimmerleute sind in Sicherheit. Bald steht das erste neue Dach!',
  },
  {
    id: 'valtheris_honey', kind: 'traces', by: 'maera', name: 'Honig gegen Husten', what: 'Honigtöpfe', sites: ['q_valtheris_honey'], beats: ['runner', 'clues', 'lure'],
    acts: [{ foe: 'shadow_hunter', name: 'Der Honigdieb', call: 'Er rennt mit dem Honig weg!' }, { look: 'urn', line: 'Findet den vollen Honigtopf', call: 'Fast alle Töpfe sind leer. Um den vollen summen Bienen!' }, { look: 'beehive', call: 'Lockt die Gegner zu den Bienenkörben und stoßt sie um!' }],
    why: 'Der halbe Hof hustet, und Maera kocht Medizin aus Honig. Ein Imker hat vor seiner Flucht drei Töpfe im Obsthof stehen lassen.',
    mark: { look: 'urn', prompt: 'Honig nehmen', hold: 1.2 },
    goal: 'Holt den Honig', found: ['Ihr habt dem Dieb den ersten Topf abgenommen!', 'Dieser Topf ist noch fast voll. Einer steht noch bei den Bienenkörben.', 'Das war der letzte Topf. Aber jetzt kommen die Verlorenen!'],
    then: 'Besiegt die Verlorenen', won: 'Der Honig reicht für alle. Heute Nacht hustet niemand mehr.',
  },
  {
    id: 'valtheris_ambush', kind: 'seals', by: 'talla', name: 'Der Weg zu uns', what: 'Lager', sites: ['q_valtheris_ambush'], beats: ['sleepers', 'lure', 'falling'],
    acts: [{ foe: 'lost', call: 'Das ganze Lager schläft. Geht langsam!' }, { look: 'barrel', call: 'Neben dem Feuer stehen Ölfässer. Lockt die Gegner dorthin!' }, { call: 'Sie rollen Felsen herunter! Weicht aus!' }],
    why: 'Seit der Hirsch besiegt ist, kommen neue Leute über die Waldstraße zu uns. An drei Feuerstellen lauern ihnen Verlorene auf. Räumt dort auf!',
    mark: { look: 'brazier', prompt: '' },
    goal: 'Räumt die Lager', found: ['Das erste Lager ist leer. Zwei fehlen noch.', 'Zwei Lager sind leer. Beim letzten rollen sie Felsen den Hang herunter!', 'Alle Lager sind leer! Aber jetzt kommt der Rest von ihnen. Lauft die Straße entlang!'],
    then: 'Lauft zum Ende der Straße', won: 'Der Weg ist frei. Heute Abend kommen die ersten neuen Leute an!',
  },
  {
    id: 'valtheris_post', kind: 'traces', by: 'corvin', name: 'Post für den Hof', what: 'Postkisten', sites: ['q_valtheris_post'], beats: ['falling', 'sleepers', 'winch'],
    acts: [{ call: 'Vom Hang fallen Steine! Weicht aus!' }, { foe: 'lost', call: 'Räuber schlafen neben der Kiste. Geht langsam!' }, { look: 'cart', line: 'Kurbelt die Kutsche hoch', prompt: 'Kurbel drehen' }],
    why: 'Eine Postkutsche ist fast in die Klamm gestürzt. Drei Kisten voller Briefe liegen noch dort. Corvin nimmt nur eine kleine Gebühr. Sagt er.',
    mark: { look: 'crate', prompt: 'Briefe einsammeln', hold: 1.2 },
    goal: 'Holt die Post', found: ['Die erste Kiste ist voller Briefe.', 'In der zweiten liegt ein Paket für Talla. Die dritte hängt mit der Kutsche über der Klamm!', 'Ihr habt die Kutsche hochgekurbelt. Aber der Lärm hat Verlorene angelockt!'],
    then: 'Besiegt die Verlorenen', won: 'Alle Briefe sind gerettet. Corvin verteilt sie nun doch umsonst.',
  },
  {
    id: 'valtheris_poacher', kind: 'hunt', by: 'talla', name: 'Der Wilderer', what: 'Kämpfe', sites: ['q_valtheris_poacher'], beats: ['ally', 'sleepers', 'duel'],
    acts: [{ npc: 'merchant', name: 'Der Reisende', call: 'Er schießt auf einen Reisenden. Helft ihm!' }, { foe: 'thorn_beast', call: 'Seine Hunde schlafen. Geht langsam!' }, { name: 'Der Wilderer' }], foe: 'poacher',
    why: 'Ein toter Wilderer schießt auf jeden, der zu uns will. Er wohnt in den Wolfshöhlen. Talla hat schon zwei Leute mit Pfeilen im Rucksack begrüßt.',
    goal: 'Findet den Wilderer', found: ['Er rennt in die Höhlen! Weckt seine Hunde nicht.', 'Er humpelt und flieht in die letzte Höhle!'],
    won: 'Der Wilderer ist besiegt. Niemand schießt mehr auf unsere Gäste.',
  },
];
/** Kapitel 3: zurück in die Wälder und nach Valtheris */
export const sanctumBack: QuestText[] = [
  {
    id: 'sanctum_resin', kind: 'traces', by: 'brannoc', name: 'Harz für das Boot', what: 'Harzbäume', sites: ['q_sanctum_resin'], beats: ['nest', 'clues', 'duel'],
    acts: [{ look: 'roots', line: 'Zerschlagt die Nester in der Rinde' }, { look: 'roots', line: 'Findet die Wurzel, aus der Harz tropft' }, { foe: 'thorn_beast', name: 'Der Rindenwächter', call: 'Im Stamm wohnt schon jemand!' }],
    why: 'Unser Boot für das Heiligtum hat ein Loch. Brannoc dichtet es mit Harz ab. An einem uralten Riesenbaum gibt es noch genug davon.',
    mark: { look: 'roots', prompt: 'Harz abkratzen', hold: 1.4 },
    goal: 'Sammelt das Harz', found: ['Das erste Harz klebt schon an euren Händen.', 'Zwei Wurzeln sind geschafft. Das beste Harz sitzt innen im Stamm!', 'Das reicht für das Boot! Aber jetzt kommen die Verlorenen.'],
    then: 'Besiegt die Verlorenen', won: 'Brannoc hat genug Harz. Das Boot bleibt trocken.',
  },
  {
    id: 'sanctum_mushrooms', kind: 'free', by: 'corvin', name: 'Nur kurz Pilze sammeln', what: 'Sammler', sites: ['q_sanctum_mushrooms'], beats: ['clues', 'sleepers', 'lure'],
    acts: [{ look: 'cage', line: 'Findet den Käfig mit dem echten Sammler', call: 'Aus allen Käfigen ruft es. Nur in einem sitzt ein Mensch!' }, { foe: 'lost', call: 'Die Wächter sind an den Pilzen eingeschlafen. Geht langsam!' }, { look: 'mushroom_glow', call: 'Wer in die Pilze läuft, wird betäubt. Lockt die Gegner hinein!' }],
    why: 'Drei Leute aus dem Hof wollten im Wald nur schnell Pilze sammeln. Das war gestern. Corvin hat ihnen die Körbe geliehen.',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Pilzsammler', found: ['In diesem Käfig sitzt wirklich ein Sammler. Er ist frei!', 'Zwei sind frei, und die Wächter schlafen noch. Einer fehlt.', 'Alle drei sind frei. Bringt sie aus dem Pilzgrund hinaus!'],
    then: 'Bringt die Sammler hinaus', won: 'Alle sind in Sicherheit. Sogar Corvins Körbe sind noch ganz.',
  },
  {
    id: 'sanctum_gravedigger', kind: 'hunt', by: 'maera', name: 'Der Totengräber', what: 'Kämpfe', sites: ['q_sanctum_gravedigger'], foe: 'gravedigger',
    beats: ['clues', 'nest', 'duel'],
    acts: [{ look: 'coffin', count: 3, line: 'Findet den Sarg, in dem er sich versteckt', call: 'Er liegt in einem von drei offenen Särgen. In seinem steckt ein Spaten!', prompt: 'Sarg öffnen' }, { look: 'coffin', count: 3, line: 'Schlagt die offenen Särge zu', call: 'In der Pestgrube hat er drei Särge aufgemacht. Schlagt sie zu, bevor alle herauskommen!' }, { line: 'Besiegt den Totengräber', call: 'Sein eigenes Grab hat er schon ausgehoben.' }],
    why: 'Auf dem Armenfriedhof von Valtheris macht ein toter Totengräber jede Nacht die Gräber auf. So finden die Seelen nie Ruhe, sagt Maera.',
    goal: 'Findet den Totengräber', found: ['Er wirft euch Erde ins Gesicht und flieht! Folgt seiner Spur.', 'Er stützt sich auf den Spaten und flieht noch einmal!'],
    won: 'Der Totengräber ist besiegt. Jetzt bleiben die Gräber zu.',
  },
  {
    id: 'sanctum_books', kind: 'traces', by: 'ysolde', name: 'Drei Bücher über Wasser', what: 'Regale', sites: ['q_sanctum_books'],
    beats: ['sleepers', 'falling', 'runner'],
    acts: [{ line: 'Seid leise im Haus der Sprachen', call: 'Hier schläft jemand zwischen den Büchern. Psst!' }, { line: 'Weicht den Dachbalken aus', call: 'Der Regen hat das Dach aufgeweicht. Der Lesesaal stürzt ein!' }, { foe: 'lost', name: 'Der Leser', line: 'Holt den Leser ein', call: 'Ein Verlorener liest gerade euer Buch. Jetzt rennt er damit weg!', done: 'Er gibt das Buch her. Ein Eselsohr hat es trotzdem.' }],
    why: 'Ysolde sucht drei Bücher über das Heiligtum. Sie stehen noch im Gelehrtenviertel von Valtheris, und dort regnet es durch das Dach. Beeilt euch!',
    mark: { look: 'bookshelf', prompt: 'Buch suchen', hold: 1.4 },
    goal: 'Findet die Bücher', found: ['Das erste Buch ist nur ein bisschen nass.', 'Das zweite Buch habt ihr. Der Lesesaal hatte einmal ein Dach.', 'Das dritte Buch ist trocken! Aber die Verlorenen haben euch entdeckt.'],
    then: 'Besiegt die Verlorenen', won: 'Alle drei Bücher sind gerettet. Ysolde liest schon.',
  },
  {
    id: 'sanctum_market', kind: 'seals', by: 'veyra', name: 'Gefahr am Marktplatz', what: 'Altäre', sites: ['q_sanctum_market'],
    beats: ['nest', 'falling', 'lure'],
    acts: [{ look: 'boat_wreck', count: 3, line: 'Zerschlagt die drei Bootswracks', call: 'In den Wracks sitzen Tote, und der Altar ruft immer neue!' }, { line: 'Weicht den Masten und Balken aus', call: 'Der Altar reißt die Dächer des Fischmarkts herunter!' }, { look: 'barrel', count: 3, line: 'Lockt die Toten zu den Tranfässern', call: 'Auf der Bootsrampe steht alles voller Tranfässer. Die brennen gut!', done: 'Der Altar rutscht brennend ins Hafenbecken.' }],
    why: 'An drei Altären am alten Hafenbecken rufen Verlorene immer mehr Tote herbei. Bald sind es zu viele für unser Portal am Marktplatz.',
    mark: { look: 'altar', prompt: '' },
    goal: 'Zerstört die Altäre', found: ['Der erste Altar ist zerstört. Geht am Kai entlang weiter.', 'Zwei sind zerstört. Der letzte steht auf der Bootsrampe.', 'Alle Altäre sind zerstört! Die Toten sind wütend. Lauft zum Hafentor!'],
    then: 'Lauft zum Hafentor', won: 'Das Portal am Marktplatz ist wieder sicher.',
  },
];
/** Kapitel 4: zurück in alle drei früheren Gebiete */
export const ashlandsBack: QuestText[] = [
  {
    id: 'ash_corals', kind: 'traces', by: 'maera', name: 'Salbe gegen Brandwunden', what: 'Korallen', sites: ['q_ash_corals'], beats: ['nest', 'flood', 'clues'],
    acts: [{ look: 'coral', line: 'Zerschlagt die Brutstellen zwischen den Korallen' }, { line: 'Haltet euch auf den Podesten trocken' }, { look: 'coral', line: 'Findet die Koralle, die sich kühl anfühlt' }],
    why: 'In den Aschelanden verbrennt man sich schnell. Maera macht aus Heilkorallen eine Salbe. Im Korallengarten des Heiligtums wachsen noch drei davon.',
    mark: { look: 'coral', prompt: 'Koralle pflücken', hold: 1.4 },
    goal: 'Pflückt die Heilkorallen', found: ['Die erste Koralle fühlt sich angenehm kühl an.', 'Zwei Korallen habt ihr. Die beste wächst ganz hinten im Garten.', 'Das ist die echte Heilkoralle. Aber die Ertrunkenen haben euch gesehen!'],
    then: 'Besiegt die Ertrunkenen', won: 'Das wird viel Salbe. Maera packt euch einen großen Topf ein.',
  },
  {
    id: 'ash_netman', kind: 'hunt', by: 'talla', name: 'Der Netzfischer', what: 'Kämpfe', sites: ['q_ash_netman'], beats: ['falling', 'runner', 'lure'], foe: 'netman',
    acts: [{ line: 'Weicht den fallenden Netzen aus' }, { line: 'Holt ihn auf dem Fischmarkt ein' }, null],
    why: 'Ein toter Fischer zieht im alten Pfahldorf Leute mit seinem Netz ins Wasser. Talla sagt: Fangt ihn, bevor er noch jemanden fängt!',
    goal: 'Findet den Netzfischer', found: ['Er springt von Steg zu Steg! Folgt ihm.', 'Sein Netz ist zerrissen, und er flieht in sein Haus!'],
    won: 'Der Netzfischer ist besiegt. Im Pfahldorf ist es wieder sicher.',
  },
  {
    id: 'ash_friends', kind: 'free', by: 'brannoc', name: 'Brannocs alte Freunde', what: 'Schmiede', sites: ['q_ash_friends'],
    beats: ['ally', 'winch', 'falling'],
    acts: [{ npc: 'woodcutter', name: 'Der erste Schmied', line: 'Helft dem ersten Schmied', call: 'Der erste Schmied haut mit einer Zange um sich. Helft ihm!' }, { look: 'gearwork', line: 'Zieht den Käfig aus dem Brunnen', call: 'Sie haben den Käfig in den Gartenbrunnen gehängt. Dreht an der Winde!', prompt: 'Winde drehen' }, { line: 'Weicht den Statuen aus', call: 'Von der oberen Stufe kippen sie Statuen herunter!' }],
    why: 'Drei Schmiede wollen Brannoc helfen, die Kette zu zerstören. In den Terrassengärten von Valtheris haben Verlorene sie gefangen.',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Schmiede', found: ['Der erste Schmied ist frei. Die Zange behält er.', 'Zwei sind frei. Der dritte ist bei den Wasserspielen.', 'Alle drei sind frei. Geht mit ihnen hinauf zum Belvedere!'],
    then: 'Bringt die Schmiede zum Belvedere', won: 'Alle sind in Sicherheit. Brannoc hat fast gelächelt.',
  },
  {
    id: 'ash_runes', kind: 'seals', by: 'ysolde', name: 'Die roten Steine', what: 'Runensteine', sites: ['q_ash_runes'],
    beats: ['levers', 'clues', 'nest'],
    acts: [{ look: 'rune_stone', count: 3, line: 'Löscht die Sternzeichen der Reihe nach', call: 'Drei Sternzeichen schützen den Stein. Löscht sie in der Reihenfolge, in der sie aufleuchten!', prompt: 'Zeichen löschen' }, { look: 'rune_stone', count: 3, line: 'Findet den Stein, der rot atmet', call: 'Drei Steine leuchten, aber nur einer ist echt. Die anderen wecken Tote!', prompt: 'Stein zerbrechen' }, { look: 'crystal_violet', count: 3, line: 'Zerschlagt die Kristalle um den Stein', call: 'Der letzte Stein ruft durch drei Kristalle immer neue Tote!' }],
    why: 'An der Sternwarte von Valtheris leuchten nachts drei Runensteine, und danach stehen dort mehr Tote auf. Ysolde sagt: Man kann sie zerbrechen!',
    mark: { look: 'rune_stone', prompt: '' },
    goal: 'Zerbrecht die Runensteine', found: ['Der erste Stein ist zerbrochen. Geht über den Steg zum nächsten.', 'Zwei sind zerbrochen. Der letzte steht auf der Nadel des Raben.', 'Alle Steine sind zerbrochen! Der Lärm hat alle geweckt. Lauft zur Sternwarte!'],
    then: 'Lauft zur Sternwarte', won: 'Die Steine leuchten nicht mehr. Ysolde hatte recht.',
  },
  {
    id: 'ash_colliers', kind: 'free', by: 'brannoc', name: 'Keine Kohle mehr', what: 'Köhler', sites: ['q_ash_colliers'], beats: ['levers', 'falling', 'nest'],
    acts: [{ look: 'charcoal_kiln', line: 'Öffnet die Meiler der Reihe nach', prompt: 'Meiler öffnen' }, { call: 'Es regnet Glut! Weicht aus!' }, { look: 'charcoal_kiln', line: 'Zerschlagt die Brutmeiler' }],
    why: 'Drei Köhler machen im Wald die Kohle für Brannocs Schmiede. Seit gestern kommt keine mehr an. Seht nach, was passiert ist!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Köhler', found: ['Der erste Köhler ist frei. Er kommt mit euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zum Kohlenweg!'],
    then: 'Bringt die Köhler zum Kohlenweg', won: 'Die Köhler sind in Sicherheit. In der Schmiede brennt wieder Feuer.',
  },
];
/** Kapitel 5: noch einmal durch alle früheren Gebiete */
export const citadelBack: QuestText[] = [
  {
    id: 'cit_beast', kind: 'hunt', by: 'talla', name: 'Die Aschebestie', what: 'Kämpfe', sites: ['q_cit_beast'], beats: ['sleepers', 'lure', 'duel'], foe: 'ash_beast',
    acts: [{ line: 'Schleicht euch an' }, { look: 'barrel', line: 'Lockt sie an die Fässer unter den Rippen' }, null],
    why: 'Eine riesige Bestie schläft in einem alten Gerippe in den Aschelanden. Talla will nicht, dass sie euch in den Rücken fällt. Jagt sie zuerst!',
    goal: 'Findet die Aschebestie', found: ['Sie ist wach und läuft in den Brustkorb! Folgt ihr.', 'Sie blutet und flieht in den Schädel des Urtiers!'],
    won: 'Die Aschebestie ist besiegt. Von hinten kommt jetzt nichts mehr.',
  },
  {
    id: 'cit_coal', kind: 'traces', by: 'brannoc', name: 'Die heißeste Kohle', what: 'Kohlekisten', sites: ['q_cit_coal'], beats: ['falling', 'runner', 'lure'],
    acts: [{ line: 'Weicht den rutschenden Kohlen aus' }, { line: 'Holt den Dieb mit der Kohle ein' }, { look: 'barrel', line: 'Lockt die Gegner an die Fässer am Kohleturm' }],
    why: 'Brannoc will eure Waffen vor dem letzten Kampf härten. Dafür braucht er die heißeste Kohle. Drei Kisten davon stehen noch auf Karhaz’ Kohlehalden.',
    mark: { look: 'crate', prompt: 'Kohle einpacken', hold: 1.2 },
    goal: 'Holt die Kohle', found: ['Die erste Kiste ist voll. Eure Hände sind schwarz.', 'Zwei Kisten sind leer geräumt. Da kommt jemand!', 'Das ist genug Kohle! Aber jetzt seid ihr umzingelt.'],
    then: 'Besiegt die Verlorenen', won: 'Mit dieser Kohle wird jede Klinge hart. Brannoc fängt gleich an.',
  },
  {
    id: 'cit_divers', kind: 'free', by: 'talla', name: 'Drei Taucher', what: 'Taucher', sites: ['q_cit_divers'], beats: ['levers', 'winch', 'flood'],
    acts: [{ look: 'pipes', line: 'Öffnet die Luftventile in der richtigen Reihenfolge', prompt: 'Ventil öffnen' }, { look: 'cage', line: 'Kurbelt den Käfig nach oben', prompt: 'Winde drehen' }, { line: 'Haltet euch auf den Podesten trocken' }],
    why: 'Drei Taucher haben in der Tiefe unter dem Heiligtum nach Vorräten gesucht. Jetzt sitzen sie dort in Käfigen. Holt sie da raus, sie waren lange genug nass!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Taucher', found: ['Der erste Taucher ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer sitzt noch in der gefluteten Kammer.', 'Alle drei sind frei. Bringt sie zur großen Taucherglocke!'],
    then: 'Bringt die Taucher zur großen Glocke', won: 'Die Taucherglocke fährt nach oben. Alle Taucher sind in Sicherheit!',
  },
  {
    id: 'cit_forest', kind: 'seals', by: 'veyra', name: 'Risse im Wald', what: 'Risse', sites: ['q_cit_forest'], beats: ['bridge', 'nest', 'duel'],
    acts: [{ done: 'Der Boden steigt wieder auf. Geht hinüber!' }, { look: 'crystal_violet', line: 'Zerschlagt die Kristalle' }, { foe: 'cursed_knight', name: 'Der Wächter des Risses', call: 'Ein Ritter der Eclipse bewacht den letzten Riss!' }],
    why: 'Das Herz der Eclipse wehrt sich. Drei Risse reißen den Wald in Stücke, ganz nah am Hof. Schließt sie, bevor noch mehr Verlorene kommen!',
    mark: { look: 'rift', prompt: '' },
    goal: 'Schließt die Risse im Wald', found: ['Der erste Riss ist zu, und ein Stück Boden steigt wieder auf. Zwei fehlen noch.', 'Zwei Risse sind zu. Einer fehlt noch.', 'Alle Risse sind zu! Aber viele Verlorene sind noch da. Lauft zum festen Boden!'],
    then: 'Lauft zum festen Boden', won: 'Der Wald ist wieder ruhig. Der Hof kann schlafen.',
  },
  {
    id: 'cit_crest', kind: 'traces', by: 'ysolde', name: 'Bilder für Ysoldes Buch', what: 'Banner', sites: ['q_cit_crest'],
    beats: ['levers', 'duel', 'runner'],
    acts: [{ look: 'chain_pillar', count: 3, line: 'Lasst das Banner an den Ketten herunter', call: 'Das Banner hängt hoch oben. Drei Ketten halten es!', prompt: 'Kette lösen' }, { foe: 'cursed_knight', name: 'Der Hauptmann der Nachtwache', line: 'Besiegt den Hauptmann der Nachtwache', call: 'Mitten im Ballsaal verbeugt sich ein toter Hauptmann. Er will ein Duell!', done: 'Er verbeugt sich noch einmal und zerfällt.' }, { foe: 'shadow_hunter', name: 'Der Lakai', line: 'Holt den Lakaien ein', call: 'Ein Lakai will das letzte Banner in Sicherheit bringen!', done: 'Er legt euch das Banner vor die Füße.' }],
    why: 'Ysoldes Buch ist fast fertig, aber es hat noch keine Bilder. Im Königspalast von Valtheris hängen drei Banner mit dem alten Wappen der Stadt.',
    mark: { look: 'banner_torn', prompt: 'Banner abnehmen', hold: 1.2 },
    goal: 'Holt die Banner', found: ['Auf dem ersten Banner ist eine Sonne mit Krone.', 'Das zweite Banner habt ihr. Ab jetzt sucht euch die ganze Nachtwache!', 'Das dritte Banner ist heil! Aber die Wache lässt euch nicht gehen.'],
    then: 'Besiegt die Nachtwache', won: 'Drei schöne Bilder. Jetzt fehlt dem Buch nur noch das Ende.',
  },
];
