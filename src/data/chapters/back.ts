/**
 * Rückwege: freie Aufträge späterer Kapitel in früheren Gebieten, auf dem Level der laufenden Etappe. In jeder Etappe steht einer davon mit zur Wahl.
 * Sie zeigen, was sich dort seit dem Sieg über den Boss getan hat, und bringen den Rohstoff des alten Gebiets.
 */
import type { QuestText } from './types';

/** Kapitel 2: zurück in die Wälder */
export const valtherisBack: QuestText[] = [
  {
    id: 'valtheris_carpenters', kind: 'free', by: 'veyra', name: 'Balken für den Hof', what: 'Zimmerleute', sites: ['q_valtheris_carpenters'], beats: ['winch', 'levers', 'ally'],
    acts: [{ mode: 'lower', line: 'Lasst den Käfig herunter', call: 'Der Käfig schwebt am Kran über dem Ufer. Dreht die Kurbel!' }, { line: 'Öffnet die nächste Schleuse', prompt: 'Schleuse öffnen', call: 'Öffnet die Schleusen der Reihe nach. Die leuchtende ist als Nächste dran!' }, { npc: 'woodcutter', name: 'Der Lehrling', line: 'Helft dem Lehrling auf dem Steg' }],
    why: 'Drei Zimmerleute wollten am See Holz für unsere neuen Häuser schlagen. Verlorene haben sie gefangen. Holt sie da raus!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Zimmerleute', found: ['Der Käfig ist unten, und der erste Zimmermann ist frei.', 'Zwei sind frei. Um den dritten kämpft draußen auf dem Steg schon ihr Lehrling!', 'Alle drei sind frei. Bringt sie zum Bootshaus!'],
    then: 'Bringt die Zimmerleute zum Bootshaus', won: 'Die Zimmerleute sind in Sicherheit. Bald steht das erste neue Dach!',
  },
  {
    id: 'valtheris_honey', kind: 'traces', by: 'maera', name: 'Honig gegen Husten', what: 'Honigtöpfe', sites: ['q_valtheris_honey'], beats: ['runner', 'clues', 'swarm'],
    acts: [{ name: 'Der Honigdieb' }, { line: 'Folgt der Spur zum vollen Topf', trace: 'drops', call: 'Fast alle Töpfe sind leer. Nur zum vollen führt eine Honigspur!' }, null],
    why: 'Der halbe Hof hustet, und Maera kocht Medizin aus Honig. Ein Imker hat vor seiner Flucht drei Töpfe im Obsthof stehen lassen.',
    mark: { look: 'urn', prompt: 'Honig nehmen', hold: 1.2 },
    goal: 'Holt den Honig', found: ['Ihr habt dem Dieb den ersten Topf abgenommen!', 'Dieser Topf ist noch fast voll. Einer steht noch bei den Bienenkörben.', 'Das war der letzte Topf. Aber jetzt kommen die Verlorenen!'],
    then: 'Besiegt die Verlorenen', won: 'Der Honig reicht für alle. Heute Nacht hustet niemand mehr.',
  },
  {
    id: 'valtheris_ambush', kind: 'seals', by: 'talla', name: 'Der Weg zu uns', what: 'Lager', sites: ['q_valtheris_ambush'], beats: ['sleepers', 'lure', 'falling'],
    acts: [{ call: 'Das ganze Lager schläft. Schlagt nur zu, wenn ihr bereit seid!' }, { look: 'barrel', line: 'Lockt die Gegner an die Ölfässer', call: 'Neben den Feuern stehen Ölfässer. Lockt die Gegner dorthin!' }, { call: 'Sie rollen Felsen herunter und treffen sich dabei selbst! Weicht aus!' }],
    why: 'Seit der Hirsch besiegt ist, kommen neue Leute über die Waldstraße zu uns. An drei Feuerstellen lauern ihnen Verlorene auf. Räumt dort auf!',
    mark: { look: 'brazier', prompt: '' },
    goal: 'Räumt die Lager', found: ['Das erste Lager ist leer. Zwei fehlen noch.', 'Zwei Lager sind leer. Beim letzten rollen sie Felsen den Hang herunter!', 'Alle Lager sind leer! Aber jetzt kommt der Rest von ihnen. Lauft die Straße entlang!'],
    then: 'Lauft zum Ende der Straße', won: 'Der Weg ist frei. Heute Abend kommen die ersten neuen Leute an!',
  },
  {
    id: 'valtheris_post', kind: 'traces', by: 'corvin', name: 'Post für den Hof', what: 'Postkisten', sites: ['q_valtheris_post'], beats: ['falling', 'sleepers', 'winch'],
    acts: [{ call: 'Vom Hang fallen Steine! Weicht aus und greift schnell zu.' }, { line: 'Holt die Kiste, ohne die Räuber zu wecken' }, { line: 'Kurbelt die Postkiste hoch', call: 'Die dritte Kiste hängt unten in der Klamm. Dreht die Kurbel!' }],
    why: 'Eine Postkutsche ist fast in die Klamm gestürzt. Drei Kisten voller Briefe liegen noch dort. Corvin nimmt nur eine kleine Gebühr. Sagt er.',
    mark: { look: 'crate', prompt: 'Briefe einsammeln', hold: 1.2 },
    goal: 'Holt die Post', found: ['Die erste Kiste ist voller Briefe.', 'In der zweiten liegt ein Paket für Talla. Die dritte ist in die Klamm gerutscht!', 'Ihr habt die Kiste hochgekurbelt. Aber der Lärm hat Verlorene angelockt!'],
    then: 'Besiegt die Verlorenen', won: 'Alle Briefe sind gerettet. Corvin verteilt sie nun doch umsonst.',
  },
  {
    id: 'valtheris_poacher', kind: 'hunt', by: 'talla', name: 'Der Wilderer', what: 'Kämpfe', sites: ['q_valtheris_poacher'], beats: ['ally', 'sleepers', 'duel'],
    acts: [{ npc: 'merchant', name: 'Der Reisende' }, { call: 'Der Wilderer schläft neben seinen Hunden. Schleicht euch an, der erste Treffer sitzt besonders!' }, { mode: 'guard' }], foe: 'poacher',
    why: 'Ein toter Wilderer schießt auf jeden, der zu uns will. Er wohnt in den Wolfshöhlen. Talla hat schon zwei Leute mit Pfeilen im Rucksack begrüßt.',
    goal: 'Findet den Wilderer', found: ['Er rennt in die Höhlen! Seid leise, wenn ihr ihm folgt.', 'Er humpelt und flieht in die letzte Höhle!'],
    won: 'Der Wilderer ist besiegt. Niemand schießt mehr auf unsere Gäste.',
  },
];
/** Kapitel 3: zurück in die Wälder und nach Valtheris */
export const sanctumBack: QuestText[] = [
  {
    id: 'sanctum_resin', kind: 'traces', by: 'brannoc', name: 'Harz für das Boot', what: 'Harzbäume', sites: ['q_sanctum_resin'], beats: ['nest', 'clues', 'duel'],
    acts: [{ look: 'roots', line: 'Zerschlagt die Nester in der Rinde' }, { line: 'Folgt der Spur zur richtigen Wurzel', trace: 'drops', call: 'Nur eine Wurzel tropft noch. Folgt der Harzspur!' }, { foe: 'thorn_beast', name: 'Der Rindenwächter', mode: 'fury' }],
    why: 'Unser größtes Boot hat ein Loch. Brannoc dichtet es mit Harz ab. An einem uralten Riesenbaum gibt es noch genug davon.',
    mark: { look: 'roots', prompt: 'Harz abkratzen', hold: 1.4 },
    goal: 'Sammelt das Harz', found: ['Das erste Harz klebt schon an euren Händen.', 'Zwei Wurzeln sind geschafft. Das beste Harz sitzt innen im Stamm!', 'Das reicht für das Boot! Aber jetzt kommen die Verlorenen.'],
    then: 'Besiegt die Verlorenen', won: 'Brannoc hat genug Harz. Das Boot bleibt trocken.',
  },
  {
    id: 'sanctum_mushrooms', kind: 'free', by: 'corvin', name: 'Nur kurz Pilze sammeln', what: 'Sammler', sites: ['q_sanctum_mushrooms'], beats: ['clues', 'sleepers', 'spores'],
    acts: [{ line: 'Folgt der Spur zum Pilzsammler', call: 'Aus allen Käfigen ruft es. Nur zum echten Sammler führen Fußspuren!' }, null, null],
    why: 'Drei Leute aus dem Hof wollten im Wald nur schnell Pilze sammeln. Das war gestern. Corvin hat ihnen die Körbe geliehen.',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Pilzsammler', found: ['In diesem Käfig sitzt wirklich ein Sammler. Er ist frei!', 'Zwei sind frei, und die Wächter schlafen noch. Einer fehlt.', 'Alle drei sind frei. Bringt sie aus dem Pilzgrund hinaus!'],
    then: 'Bringt die Sammler hinaus', won: 'Alle sind in Sicherheit. Sogar Corvins Körbe sind noch ganz.',
  },
  {
    id: 'sanctum_gravedigger', kind: 'hunt', by: 'maera', name: 'Der Totengräber', what: 'Kämpfe', sites: ['q_sanctum_gravedigger'], foe: 'gravedigger',
    beats: ['clues', 'nest', 'duel'],
    acts: [{ call: 'Aus drei Särgen steigen drei Totengräber! Nur einer ist echt, die anderen vergehen schnell.' }, { look: 'coffin', count: 3, call: 'Die offenen Särge der Pestgrube schützen ihn. Zerschlagt die leuchtenden Kerne!' }, { mode: 'fury', call: 'Sein eigenes Grab hat er schon ausgehoben. Holt er mit dem Spaten aus, dann geht zurück!' }],
    why: 'Auf dem Armenfriedhof von Valtheris macht ein toter Totengräber jede Nacht die Gräber auf. So finden die Seelen nie Ruhe, sagt Maera.',
    goal: 'Findet den Totengräber', found: ['Er wirft euch Erde ins Gesicht und flieht! Folgt seiner Spur.', 'Er stützt sich auf den Spaten und flieht noch einmal!'],
    won: 'Der Totengräber ist besiegt. Jetzt bleiben die Gräber zu.',
  },
  {
    id: 'sanctum_books', kind: 'traces', by: 'ysolde', name: 'Drei Bücher über Wasser', what: 'Regale', sites: ['q_sanctum_books'],
    beats: ['sleepers', 'falling', 'runner'],
    acts: [{ line: 'Seid leise im Haus der Sprachen', call: 'Zwischen den Büchern schlafen Verlorene. Geht langsam!' }, { line: 'Weicht den Steinen aus und sucht das Buch', call: 'Der Regen hat das Dach aufgeweicht. Der Lesesaal stürzt ein!' }, { look: 'book_pile', foe: 'lost', name: 'Der Bücherwurm', line: 'Holt den Bücherwurm ein', call: 'Ein Verlorener liest gerade euer Buch. Jetzt rennt er damit weg!', done: 'Er gibt das Buch her. Ein Eselsohr hat es trotzdem.' }],
    why: 'Ysolde sucht drei Bücher über das Heiligtum. Sie stehen noch im Gelehrtenviertel von Valtheris, und dort regnet es durch das Dach. Beeilt euch!',
    mark: { look: 'bookshelf', prompt: 'Buch suchen', hold: 1.4 },
    goal: 'Findet die Bücher', found: ['Das erste Buch ist nur ein bisschen nass.', 'Das zweite Buch habt ihr. Der Lesesaal hatte einmal ein Dach.', 'Das dritte Buch ist trocken! Aber die Verlorenen haben euch entdeckt.'],
    then: 'Besiegt die Verlorenen', won: 'Alle drei Bücher sind gerettet. Ysolde liest schon.',
  },
  {
    id: 'sanctum_market', kind: 'seals', by: 'veyra', name: 'Gefahr am Marktplatz', what: 'Altäre', sites: ['q_sanctum_market'],
    beats: ['nest', 'falling', 'lure'],
    acts: [{ look: 'coffin', count: 3, line: 'Zerschlagt die leuchtenden Kerne in den Särgen', call: 'In der Werft lässt der Altar immer neue Tote aus drei Särgen steigen!' }, { line: 'Haltet durch, bis alles herunter ist', call: 'Der Altar reißt die Dächer des Fischmarkts herunter. Achtet auf die Kreise am Boden!' }, { look: 'barrel', count: 4, line: 'Lockt die Toten zu den Tranfässern', call: 'Auf der Bootsrampe stehen Tranfässer, und die brennen gut. Lockt die Toten dicht heran!', done: 'Die Fässer reißen den Altar in Stücke.' }],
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
    acts: [{ look: 'coral', count: 2, line: 'Zerschlagt die Brutstellen zwischen den Korallen' }, { line: 'Haltet euch auf den Podesten trocken' }, { look: 'coral', line: 'Findet die Koralle, die sich kühl anfühlt' }],
    why: 'Maera macht aus Heilkorallen eine Salbe gegen Verbrennungen, und ihr Topf ist leer. Im Korallengarten des Heiligtums wachsen noch drei davon.',
    mark: { look: 'coral', prompt: 'Koralle pflücken', hold: 1.4 },
    goal: 'Pflückt die Heilkorallen', found: ['Die erste Koralle fühlt sich angenehm kühl an.', 'Zwei Korallen habt ihr. Die beste wächst ganz hinten im Garten.', 'Das ist die echte Heilkoralle. Aber die Ertrunkenen haben euch gesehen!'],
    then: 'Besiegt die Ertrunkenen', won: 'Das wird viel Salbe. Maera packt euch einen großen Topf ein.',
  },
  {
    id: 'ash_netman', kind: 'hunt', by: 'talla', name: 'Der Netzfischer', what: 'Kämpfe', sites: ['q_ash_netman'], beats: ['falling', 'runner', 'lure'], foe: 'netman',
    acts: [{ mode: 'fish_net', line: 'Weicht den fallenden Netzen aus' }, { line: 'Holt ihn auf dem Fischmarkt ein' }, null],
    why: 'Ein toter Fischer zieht im alten Pfahldorf Leute mit seinem Netz ins Wasser. Talla sagt: Fangt ihn, bevor er noch jemanden fängt!',
    goal: 'Findet den Netzfischer', found: ['Er springt von Steg zu Steg! Folgt ihm.', 'Sein Netz ist zerrissen, und er flieht in sein Haus!'],
    won: 'Der Netzfischer ist besiegt. Im Pfahldorf ist es wieder sicher.',
  },
  {
    id: 'ash_friends', kind: 'free', by: 'brannoc', name: 'Brannocs alte Freunde', what: 'Schmiede', sites: ['q_ash_friends'],
    beats: ['ally', 'winch', 'falling'],
    acts: [{ npc: 'brannoc', name: 'Ein vierter Schmied', line: 'Helft dem vierten Schmied', call: 'Ein vierter Schmied ist entkommen und haut mit der Zange um sich. Helft ihm!', done: 'Der Schmied: „Brannoc hat gesagt, ihr kommt. Holen wir die anderen!“' }, { mode: 'pool', line: 'Zieht den Käfig aus dem Brunnen', call: 'Sie haben den Käfig in den Gartenbrunnen gehängt. Dreht die Kurbel!', done: 'Der Käfig ist oben. Brecht ihn auf!' }, { line: 'Weicht den Steinen aus und öffnet den Käfig', call: 'Von der oberen Stufe werfen sie Steinbrocken herunter! Bleibt in Bewegung.' }],
    why: 'Drei Schmiede wollen Brannoc helfen, die Kette zu zerstören. In den Terrassengärten von Valtheris haben Verlorene sie gefangen.',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Schmiede', found: ['Der erste Schmied ist frei. Die Zange behält er.', 'Zwei sind frei. Der dritte ist bei den Wasserspielen.', 'Alle drei sind frei. Geht mit ihnen hinauf zum Belvedere!'],
    then: 'Bringt die Schmiede zum Belvedere', won: 'Alle sind in Sicherheit. Brannoc hat fast gelächelt.',
  },
  {
    id: 'ash_runes', kind: 'seals', by: 'ysolde', name: 'Die roten Steine', what: 'Runensteine', sites: ['q_ash_runes'],
    beats: ['levers', 'clues', 'nest'],
    acts: [{ look: 'rune_stone', count: 3, line: 'Löscht das leuchtende Sternzeichen', call: 'Drei Sternzeichen schützen den Stein. Löscht immer das, das gerade leuchtet!', prompt: 'Zeichen löschen' }, { prompt: 'Stein zerbrechen', line: 'Folgt der Spur zum echten Stein', call: 'Nur einer der Steine ist echt. Die Fußspur der alten Sternkundler führt zu ihm!' }, { look: 'crystal_violet', count: 3, line: 'Zerschlagt die leuchtenden Kerne', call: 'Der letzte Stein ruft durch drei Kristalle immer neue Tote. Zerschlagt ihre Kerne!' }],
    why: 'An der Sternwarte von Valtheris leuchten nachts drei Runensteine, und danach stehen dort mehr Tote auf. Ysolde sagt: Man kann sie zerbrechen!',
    mark: { look: 'rune_stone', prompt: '' },
    goal: 'Zerbrecht die Runensteine', found: ['Der erste Stein ist zerbrochen. Geht über den Steg zum nächsten.', 'Zwei sind zerbrochen. Der letzte steht auf der Nadel des Raben.', 'Alle Steine sind zerbrochen! Der Lärm hat alle geweckt. Lauft zur Sternwarte!'],
    then: 'Lauft zur Sternwarte', won: 'Die Steine leuchten nicht mehr. Ysolde hatte recht.',
  },
  {
    id: 'ash_colliers', kind: 'free', by: 'brannoc', name: 'Keine Kohle mehr', what: 'Köhler', sites: ['q_ash_colliers'], beats: ['levers', 'falling', 'nest'],
    acts: [{ look: 'charcoal_kiln', line: 'Öffnet den nächsten Meiler', prompt: 'Meiler öffnen', call: 'Öffnet die Meiler der Reihe nach. Der leuchtende ist als Nächster dran!' }, { mode: 'meteor', call: 'Aus den offenen Meilern regnet es Glut! Weicht aus!' }, { look: 'charcoal_kiln', line: 'Zerschlagt die Brutmeiler' }],
    why: 'Drei Köhler machen im Wald die Kohle für Brannocs Schmiede. Seit gestern kommt keine mehr an. Seht nach, was passiert ist!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Köhler', found: ['Der erste Köhler ist frei. Er kommt mit euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zum Kohlenweg!'],
    then: 'Bringt die Köhler zum Kohlenweg', won: 'Die Köhler sind in Sicherheit. In der Schmiede brennt wieder Feuer.',
  },
];
/** Kapitel 5: noch einmal durch alle früheren Gebiete */
export const citadelBack: QuestText[] = [
  {
    id: 'cit_beast', kind: 'hunt', track: 'beast', by: 'talla', name: 'Die Aschebestie', what: 'Kämpfe', sites: ['q_cit_beast'], beats: ['sleepers', 'lure', 'duel'], foe: 'ash_beast',
    acts: [{ line: 'Schleicht euch an' }, { look: 'barrel', line: 'Lockt sie an die Fässer unter den Rippen' }, null],
    why: 'Eine riesige Bestie schläft in einem alten Gerippe in den Aschelanden. Talla will nicht, dass sie euch in den Rücken fällt. Jagt sie zuerst!',
    goal: 'Findet die Aschebestie', found: ['Sie ist wach und läuft in den Brustkorb! Folgt ihr.', 'Sie blutet und flieht in den Schädel des Urtiers!'],
    won: 'Die Aschebestie ist besiegt. Von hinten kommt jetzt nichts mehr.',
  },
  {
    id: 'cit_coal', kind: 'traces', by: 'brannoc', name: 'Die heißeste Kohle', what: 'Kohlekisten', sites: ['q_cit_coal'], beats: ['falling', 'runner', 'lure'],
    acts: [{ mode: 'rockfall', line: 'Weicht den rutschenden Felsen aus' }, { line: 'Holt den Dieb mit der Kohle ein' }, { look: 'barrel', line: 'Lockt die Gegner an die Fässer am Kohleturm' }],
    why: 'Brannoc will eure Waffen noch einmal härten. Dafür braucht er die heißeste Kohle. Drei Kisten davon stehen noch auf Karhaz’ Kohlehalden.',
    mark: { look: 'crate', prompt: 'Kohle einpacken', hold: 1.2 },
    goal: 'Holt die Kohle', found: ['Die erste Kiste ist voll. Eure Hände sind schwarz.', 'Zwei Kisten sind leer geräumt. Da kommt jemand!', 'Das ist genug Kohle! Aber jetzt seid ihr umzingelt.'],
    then: 'Besiegt die Verlorenen', won: 'Mit dieser Kohle wird jede Klinge hart. Brannoc fängt gleich an.',
  },
  {
    id: 'cit_divers', kind: 'free', by: 'talla', name: 'Drei Taucher', what: 'Taucher', sites: ['q_cit_divers'], beats: ['levers', 'winch', 'flood'],
    acts: [{ look: 'pipes', line: 'Öffnet die Luftventile in der richtigen Reihenfolge', prompt: 'Ventil öffnen' }, { line: 'Kurbelt den Käfig nach oben', prompt: 'Winde drehen' }, { line: 'Haltet euch auf den Podesten trocken' }],
    why: 'Drei Taucher haben tief unter dem Heiligtum nach Vorräten gesucht. Jetzt sitzen sie dort in Käfigen. Sie waren lange genug nass!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Taucher', found: ['Der erste Taucher ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer sitzt noch in der gefluteten Kammer.', 'Alle drei sind frei. Bringt sie zur großen Taucherglocke!'],
    then: 'Bringt die Taucher zur großen Glocke', won: 'Die Taucherglocke fährt nach oben. Alle Taucher sind in Sicherheit!',
  },
  {
    id: 'cit_forest', kind: 'seals', by: 'veyra', name: 'Risse im Wald', what: 'Risse', sites: ['q_cit_forest'], beats: ['bridge', 'nest', 'duel'],
    acts: [{ mode: 'veil', call: 'Ein Schleier versperrt den Weg zur nächsten Scholle. Brecht ihn!' }, { look: 'crystal_violet', line: 'Zerschlagt die Kristalle' }, { foe: 'cursed_knight', name: 'Der Wächter des Risses', mode: 'fury' }],
    why: 'Drei Risse reißen den Wald in Stücke, ganz nah am Hof. Schließt sie, bevor noch mehr Verlorene kommen!',
    mark: { look: 'rift', prompt: '' },
    goal: 'Schließt die Risse im Wald', found: ['Der erste Riss ist zu, und ein Stück Boden steigt wieder auf. Zwei fehlen noch.', 'Zwei Risse sind zu. Einer fehlt noch.', 'Alle Risse sind zu! Aber viele Verlorene sind noch da. Lauft zum festen Boden!'],
    then: 'Lauft zum festen Boden', won: 'Der Wald ist wieder ruhig. Der Hof kann schlafen.',
  },
  {
    id: 'cit_crest', kind: 'traces', by: 'ysolde', name: 'Bilder für Ysoldes Buch', what: 'Banner', sites: ['q_cit_crest'],
    beats: ['levers', 'duel', 'runner'],
    acts: [{ count: 3, line: 'Legt den leuchtenden Hebel um', call: 'Drei Hebel halten die Ketten am Banner. Legt immer den um, der gerade leuchtet!', prompt: 'Hebel umlegen' }, { foe: 'cursed_knight', name: 'Der Hauptmann der Nachtwache', mode: 'guard', line: 'Besiegt den Hauptmann der Nachtwache', call: 'Ein toter Hauptmann verbeugt sich: Er will ein Duell. Wartet, bis der Schein um ihn erlischt!', done: 'Er verbeugt sich noch einmal und zerfällt.' }, { foe: 'shadow_hunter', name: 'Der Lakai', line: 'Holt den Lakaien ein', call: 'Ein Lakai will das letzte Banner in Sicherheit bringen. Hinterher!', done: 'Er legt euch das Banner vor die Füße.' }],
    why: 'Ysoldes Buch hat noch keine Bilder. Im Königspalast von Valtheris hängen drei Banner mit dem alten Wappen der Stadt.',
    mark: { look: 'banner_torn', prompt: 'Banner abnehmen', hold: 1.2 },
    goal: 'Holt die Banner', found: ['Auf dem ersten Banner ist eine Sonne mit Krone.', 'Das zweite Banner habt ihr. Ab jetzt sucht euch die ganze Nachtwache!', 'Das dritte Banner ist heil! Aber die Wache lässt euch nicht gehen.'],
    then: 'Besiegt die Nachtwache', won: 'Drei schöne Bilder. Ysolde klebt sie gleich ein.',
  },
];
