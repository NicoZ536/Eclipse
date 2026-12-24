/**
 * Rückwege: freie Aufträge späterer Kapitel in früheren Gebieten, auf dem Level der laufenden Etappe. In jeder Etappe steht einer davon mit zur Wahl.
 * Sie zeigen, was sich dort seit dem Sieg über den Boss getan hat, und bringen den Rohstoff des alten Gebiets.
 */
import type { QuestText } from './types';

/** Kapitel 2: zurück in die Wälder */
export const valtherisBack: QuestText[] = [
  {
    id: 'valtheris_carpenters', kind: 'free', by: 'veyra', name: 'Balken für den Hof', what: 'Zimmerleute', sites: ['w_see', 'w_grat', 'w_bach'],
    why: 'Drei Zimmerleute wollten im Wald Holz für unsere neuen Häuser schlagen. Verlorene haben sie gefangen. Holt sie da raus!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Zimmerleute', found: ['Der erste Zimmermann ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
    then: 'Bringt die Zimmerleute zurück', won: 'Die Zimmerleute sind in Sicherheit. Bald steht das erste neue Dach!',
  },
  {
    id: 'valtheris_honey', kind: 'traces', by: 'maera', name: 'Honig gegen Husten', what: 'Honigtöpfe', sites: ['w_hang', 'w_hoefe', 'w_moor'],
    why: 'Der halbe Hof hustet, und Maera kocht Medizin aus Waldhonig. Ein Imker hat vor seiner Flucht drei Töpfe im Wald stehen lassen.',
    mark: { look: 'urn', prompt: 'Honig nehmen', hold: 1.2 },
    goal: 'Holt den Honig', found: ['Der erste Topf ist noch fast voll.', 'Zwei Töpfe habt ihr. Hinter euch knurrt es!', 'Das war der letzte Topf. Aber jetzt kommen die Verlorenen!'],
    then: 'Besiegt die Verlorenen', won: 'Der Honig reicht für alle. Heute Nacht hustet niemand mehr.',
  },
  {
    id: 'valtheris_ambush', kind: 'seals', by: 'talla', name: 'Der Weg zu uns', what: 'Lager', sites: ['w_bach', 'w_see', 'w_hang'],
    why: 'Seit der Hirsch besiegt ist, kommen Leute durch den Wald zu uns. An drei Feuerstellen lauern ihnen Verlorene auf. Räumt dort auf!',
    mark: { look: 'brazier', prompt: '' },
    goal: 'Räumt die Lager', found: ['Das erste Lager ist leer. Zwei fehlen noch.', 'Zwei Lager sind leer. Eines fehlt noch.', 'Alle Lager sind leer! Aber jetzt kommt der Rest von ihnen. Lauft zum Portal!'],
    then: 'Lauft zum Portal', won: 'Der Weg ist frei. Heute Abend kommen die ersten neuen Leute an!',
  },
  {
    id: 'valtheris_post', kind: 'traces', by: 'corvin', name: 'Post für den Hof', what: 'Postkisten', sites: ['w_grat', 'w_bach', 'w_see'],
    why: 'Ein Postwagen ist im Wald umgekippt. Drei Kisten voller Briefe liegen noch dort. Corvin nimmt nur eine kleine Gebühr. Sagt er.',
    mark: { look: 'crate', prompt: 'Briefe einsammeln', hold: 1.2 },
    goal: 'Holt die Post', found: ['Die erste Kiste ist voller Briefe.', 'In der zweiten liegt ein Paket für Talla. Und da raschelt etwas!', 'Das ist die letzte Kiste. Aber jetzt seid ihr umzingelt!'],
    then: 'Besiegt die Verlorenen', won: 'Alle Briefe sind gerettet. Corvin verteilt sie nun doch umsonst.',
  },
  {
    id: 'valtheris_poacher', kind: 'hunt', by: 'talla', name: 'Der Wilderer', what: 'Kämpfe', sites: ['w_moor', 'w_hoefe', 'w_grat'], foe: 'poacher',
    why: 'Ein toter Wilderer schießt im Wald auf jeden, der zu uns will. Talla hat schon zwei Leute mit Pfeilen im Rucksack begrüßt.',
    goal: 'Findet den Wilderer', found: ['Er rennt ins Dickicht! Folgt seiner Spur.', 'Er humpelt und flieht noch einmal!'],
    won: 'Der Wilderer ist besiegt. Niemand schießt mehr auf unsere Gäste.',
  },
];
/** Kapitel 3: zurück in die Wälder und nach Valtheris */
export const sanctumBack: QuestText[] = [
  {
    id: 'sanctum_resin', kind: 'traces', by: 'brannoc', name: 'Harz für das Boot', what: 'Harzbäume', sites: ['w_hang', 'w_bach', 'w_see'],
    why: 'Unser Boot für das Heiligtum hat ein Loch. Brannoc dichtet es mit Harz ab. Drei alte Baumwurzeln im Wald haben noch genug davon.',
    mark: { look: 'roots', prompt: 'Harz abkratzen', hold: 1.4 },
    goal: 'Sammelt das Harz', found: ['Das erste Harz klebt schon an euren Händen.', 'Zwei Wurzeln sind geschafft. Jemand hat euch gehört!', 'Das reicht für das Boot! Aber jetzt kommen die Verlorenen.'],
    then: 'Besiegt die Verlorenen', won: 'Brannoc hat genug Harz. Das Boot bleibt trocken.',
  },
  {
    id: 'sanctum_mushrooms', kind: 'free', by: 'corvin', name: 'Nur kurz Pilze sammeln', what: 'Sammler', sites: ['w_moor', 'w_hoefe', 'w_grat'],
    why: 'Drei Leute aus dem Hof wollten im Wald nur schnell Pilze sammeln. Das war gestern. Corvin hat ihnen die Körbe geliehen.',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Pilzsammler', found: ['Der erste Sammler ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
    then: 'Bringt die Sammler zurück', won: 'Alle sind in Sicherheit. Sogar Corvins Körbe sind noch ganz.',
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
    acts: [{ line: 'Seid leise im Haus der Sprachen', call: 'Zwischen den Büchern schlafen Verlorene. Geht langsam!' }, { line: 'Weicht den Balken aus und sucht das Buch', call: 'Der Regen hat das Dach aufgeweicht. Der Lesesaal stürzt ein!' }, { foe: 'lost', name: 'Der Bücherwurm', line: 'Holt den Bücherwurm ein', call: 'Ein Verlorener liest gerade euer Buch. Jetzt rennt er damit weg!', done: 'Er gibt das Buch her. Ein Eselsohr hat es trotzdem.' }],
    why: 'Ysolde sucht drei Bücher über das Heiligtum. Sie stehen noch im Gelehrtenviertel von Valtheris, und dort regnet es durch das Dach. Beeilt euch!',
    mark: { look: 'bookshelf', prompt: 'Buch suchen', hold: 1.4 },
    goal: 'Findet die Bücher', found: ['Das erste Buch ist nur ein bisschen nass.', 'Das zweite Buch habt ihr. Der Lesesaal hatte einmal ein Dach.', 'Das dritte Buch ist trocken! Aber die Verlorenen haben euch entdeckt.'],
    then: 'Besiegt die Verlorenen', won: 'Alle drei Bücher sind gerettet. Ysolde liest schon.',
  },
  {
    id: 'sanctum_market', kind: 'seals', by: 'veyra', name: 'Gefahr am Marktplatz', what: 'Altäre', sites: ['q_sanctum_market'],
    beats: ['nest', 'falling', 'lure'],
    acts: [{ look: 'coffin', count: 3, line: 'Zerschlagt die leuchtenden Kerne in den Särgen', call: 'In der Werft lässt der Altar immer neue Tote aus drei Särgen steigen!' }, { line: 'Haltet durch, bis alles herunter ist', call: 'Der Altar reißt die Dächer des Fischmarkts herunter. Achtet auf die Kreise am Boden!' }, { look: 'barrel', count: 4, line: 'Lockt die Toten zu den Tranfässern', call: 'Auf der Bootsrampe stehen Tranfässer, und die brennen gut. Lockt die Toten dicht heran!', done: 'Der Altar rutscht brennend ins Hafenbecken.' }],
    why: 'An drei Altären am alten Hafenbecken rufen Verlorene immer mehr Tote herbei. Bald sind es zu viele für unser Portal am Marktplatz.',
    mark: { look: 'altar', prompt: '' },
    goal: 'Zerstört die Altäre', found: ['Der erste Altar ist zerstört. Geht am Kai entlang weiter.', 'Zwei sind zerstört. Der letzte steht auf der Bootsrampe.', 'Alle Altäre sind zerstört! Die Toten sind wütend. Lauft zum Hafentor!'],
    then: 'Lauft zum Hafentor', won: 'Das Portal am Marktplatz ist wieder sicher.',
  },
];
/** Kapitel 4: zurück in alle drei früheren Gebiete */
export const ashlandsBack: QuestText[] = [
  {
    id: 'ash_corals', kind: 'traces', by: 'maera', name: 'Salbe gegen Brandwunden', what: 'Korallen', sites: ['s_kanal', 's_becken', 's_ufer'],
    why: 'In den Aschelanden verbrennt man sich schnell. Maera macht aus Heilkorallen eine Salbe. Im Heiligtum wachsen noch drei davon.',
    mark: { look: 'coral', prompt: 'Koralle pflücken', hold: 1.4 },
    goal: 'Pflückt die Heilkorallen', found: ['Die erste Koralle fühlt sich angenehm kühl an.', 'Zwei Korallen habt ihr. Im Wasser bewegt sich etwas!', 'Das ist die letzte Koralle. Aber die Ertrunkenen haben euch gesehen!'],
    then: 'Besiegt die Ertrunkenen', won: 'Das wird viel Salbe. Maera packt euch einen großen Topf ein.',
  },
  {
    id: 'ash_netman', kind: 'hunt', by: 'talla', name: 'Der Netzfischer', what: 'Kämpfe', sites: ['s_zisterne', 's_fall', 's_damm'], foe: 'netman',
    why: 'Ein toter Fischer zieht im Heiligtum Leute mit seinem Netz ins Wasser. Talla sagt: Fangt ihn, bevor er noch jemanden fängt!',
    goal: 'Findet den Netzfischer', found: ['Er taucht unter! Folgt seiner nassen Spur.', 'Sein Netz ist zerrissen, und er flieht noch einmal!'],
    won: 'Der Netzfischer ist besiegt. Das Ufer ist wieder sicher.',
  },
  {
    id: 'ash_friends', kind: 'free', by: 'brannoc', name: 'Brannocs alte Freunde', what: 'Schmiede', sites: ['q_ash_friends'],
    beats: ['ally', 'winch', 'falling'],
    acts: [{ npc: 'brannoc', name: 'Ein vierter Schmied', line: 'Helft dem vierten Schmied', call: 'Ein vierter Schmied ist entkommen und haut mit der Zange um sich. Helft ihm!', done: 'Der Schmied: „Brannoc hat gesagt, ihr kommt. Holen wir die anderen!“' }, { line: 'Zieht den Käfig aus dem Brunnen', call: 'Sie haben den Käfig in den Gartenbrunnen gehängt. Dreht die Kurbel!', done: 'Der Käfig ist oben. Brecht ihn auf!' }, { line: 'Weicht den Statuen aus und öffnet den Käfig', call: 'Von der oberen Stufe kippen sie Statuen herunter! Bleibt in Bewegung.' }],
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
    id: 'ash_colliers', kind: 'free', by: 'brannoc', name: 'Keine Kohle mehr', what: 'Köhler', sites: ['w_hang', 'w_moor', 'w_bach'],
    why: 'Drei Köhler machen im Wald die Kohle für Brannocs Schmiede. Seit gestern kommt keine mehr an. Seht nach, was passiert ist!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Köhler', found: ['Der erste Köhler ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
    then: 'Bringt die Köhler zurück', won: 'Die Köhler sind in Sicherheit. In der Schmiede brennt wieder Feuer.',
  },
];
/** Kapitel 5: noch einmal durch alle früheren Gebiete */
export const citadelBack: QuestText[] = [
  {
    id: 'cit_beast', kind: 'hunt', by: 'talla', name: 'Die Aschebestie', what: 'Kämpfe', sites: ['a_zoll', 'a_haus', 'a_ader'], foe: 'ash_beast',
    why: 'Eine riesige Bestie läuft in den Aschelanden frei herum. Talla will nicht, dass sie euch in den Rücken fällt. Jagt sie zuerst!',
    goal: 'Findet die Aschebestie', found: ['Sie verschwindet in einer Aschewolke! Folgt ihrer Spur.', 'Sie blutet und läuft noch einmal davon!'],
    won: 'Die Aschebestie ist besiegt. Von hinten kommt jetzt nichts mehr.',
  },
  {
    id: 'cit_coal', kind: 'traces', by: 'brannoc', name: 'Die heißeste Kohle', what: 'Kohlekisten', sites: ['a_gassen', 'a_rand', 'a_erzweg'],
    why: 'Brannoc will eure Waffen vor dem letzten Kampf härten. Dafür braucht er Kohle aus Karhaz’ Schmieden. Drei Kisten stehen noch dort.',
    mark: { look: 'crate', prompt: 'Kohle einpacken', hold: 1.2 },
    goal: 'Holt die Kohle', found: ['Die erste Kiste ist voll. Eure Hände sind schwarz.', 'Zwei Kisten sind leer geräumt. Da kommt jemand!', 'Das ist genug Kohle! Aber jetzt seid ihr umzingelt.'],
    then: 'Besiegt die Verlorenen', won: 'Mit dieser Kohle wird jede Klinge hart. Brannoc fängt gleich an.',
  },
  {
    id: 'cit_divers', kind: 'free', by: 'talla', name: 'Drei Taucher', what: 'Taucher', sites: ['s_grund', 's_schleuse', 's_zisterne'],
    why: 'Drei Taucher haben im Heiligtum nach Vorräten gesucht. Jetzt sitzen sie dort in Käfigen. Holt sie da raus, sie waren lange genug nass!',
    mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
    goal: 'Befreit die Taucher', found: ['Der erste Taucher ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
    then: 'Bringt die Taucher zurück', won: 'Alle Taucher sind in Sicherheit und sitzen schon am Feuer.',
  },
  {
    id: 'cit_forest', kind: 'seals', by: 'veyra', name: 'Risse im Wald', what: 'Risse', sites: ['w_hoefe', 'w_moor', 'w_hang'],
    why: 'Das Herz der Eclipse wehrt sich. Aus drei Rissen im Wald kommen neue Verlorene, ganz nah am Hof. Schließt die Risse!',
    mark: { look: 'rift', prompt: '' },
    goal: 'Schließt die Risse im Wald', found: ['Der erste Riss ist zu. Zwei fehlen noch.', 'Zwei Risse sind zu. Einer fehlt noch.', 'Alle Risse sind zu! Aber viele Verlorene sind noch da. Lauft zum Portal!'],
    then: 'Lauft zum Portal', won: 'Der Wald ist wieder ruhig. Der Hof kann schlafen.',
  },
  {
    id: 'cit_crest', kind: 'traces', by: 'ysolde', name: 'Bilder für Ysoldes Buch', what: 'Banner', sites: ['q_cit_crest'],
    beats: ['levers', 'duel', 'runner'],
    acts: [{ count: 3, line: 'Löst die leuchtende Kette', call: 'Das Banner hängt an drei Ketten. Löst immer die, die gerade leuchtet!', prompt: 'Kette lösen' }, { foe: 'cursed_knight', name: 'Der Hauptmann der Nachtwache', mode: 'guard', line: 'Besiegt den Hauptmann der Nachtwache', call: 'Ein toter Hauptmann verbeugt sich: Er will ein Duell. Wartet, bis der Schein um ihn erlischt!', done: 'Er verbeugt sich noch einmal und zerfällt.' }, { foe: 'shadow_hunter', name: 'Der Lakai', line: 'Holt den Lakaien ein', call: 'Ein Lakai will das letzte Banner in Sicherheit bringen. Hinterher!', done: 'Er legt euch das Banner vor die Füße.' }],
    why: 'Ysoldes Buch ist fast fertig, aber es hat noch keine Bilder. Im Königspalast von Valtheris hängen drei Banner mit dem alten Wappen der Stadt.',
    mark: { look: 'banner_torn', prompt: 'Banner abnehmen', hold: 1.2 },
    goal: 'Holt die Banner', found: ['Auf dem ersten Banner ist eine Sonne mit Krone.', 'Das zweite Banner habt ihr. Ab jetzt sucht euch die ganze Nachtwache!', 'Das dritte Banner ist heil! Aber die Wache lässt euch nicht gehen.'],
    then: 'Besiegt die Nachtwache', won: 'Drei schöne Bilder. Jetzt fehlt dem Buch nur noch das Ende.',
  },
];
