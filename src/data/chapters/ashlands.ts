/**
 * Kapitel 4: Die Aschelande. Erst jemanden finden, der den Weg kennt, dann die Schmiede der Kette, dann den, der sie flickt.
 * Erst danach lässt sich die Kette hier zerschlagen, und ohne ihre Hitze gehen die Feuer aus, die Karhaz schützen.
 */
import { ashlandsBack } from './back';
import type { ChapterDef } from './types';

export const ashlands: ChapterDef = {
  region: 'ashlands', bossLevel: 21,
  stages: [
    {
      level: 16, name: 'Das alte Zolltor',
      story: {
        id: 'ash_couriers', kind: 'free', by: 'veyra', name: 'Die Boten in der Asche', what: 'Boten', sites: ['q_ash_couriers'], beats: ['sleepers', 'winch', 'ally'],
        why: 'Die Asche hat alle Wege begraben. Drei Boten von Reesa kennen noch einen, der zu Karhaz führt, aber Verlorene halten sie gefangen.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. Er bleibt bei euch.', 'Zwei Boten sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
        then: 'Bringt die Boten zurück', won: 'Die Boten sagen: „Der Weg zum Krater führt an Karhaz’ altem Haus vorbei.“',
      },
    },
    {
      level: 17, name: 'Karhaz’ altes Haus',
      story: {
        id: 'ash_sled', kind: 'salvage', by: 'brannoc', name: 'Linns Schlitten', what: 'Kisten', sites: ['q_ash_sled'], beats: ['clues', 'runner', 'falling'],
        why: 'Brannoc sucht die Schmiede der Kette. Ihr Ort steht unter einem Schlitten, den sein Urgroßvater für Karhaz’ Tochter Linn gebaut hat.',
        mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
        cart: { look: 'sled', to: 'Zum Schlitten damit' },
        goal: 'Holt Linns Kisten', found: ['In der ersten Kiste liegen kleine Handschuhe. Innen ist „Linn“ eingestickt.', 'In der zweiten liegt ein Brief von Karhaz: „Es darf nie wieder Winter werden.“', 'Alles ist auf dem Schlitten! Darunter steht: „Gebaut in der Schmiede hinter dem Krater.“'],
        then: 'Beschützt den Schlitten', won: 'Der Schlitten ist gerettet, und ihr wisst jetzt, wo die Schmiede steht.',
      },
    },
    {
      level: 18, name: 'Die Schmiede der Kette',
      story: {
        id: 'ash_smith', kind: 'hunt', by: 'brannoc', name: 'Der Kettenschmied', what: 'Kämpfe', sites: ['q_ash_smith'], beats: ['lure', 'levers', 'duel'], foe: 'chain_smith',
        why: 'In der Schmiede flickt ein Toter jedes Glied, das an der Kette der Sonne bricht. Brannoc sagt: Solange er hämmert, reißt sie nie.',
        goal: 'Findet den Kettenschmied', found: ['Er läuft zum nächsten Amboss! Folgt ihm.', 'Er ist schwer verletzt und läuft noch einmal davon!'],
        won: 'Der Kettenschmied ist besiegt. Was jetzt an der Kette bricht, bleibt kaputt.',
      },
    },
    {
      level: 19, name: 'Das Ende der Kette',
      story: {
        id: 'ash_links', kind: 'seals', by: 'brannoc', name: 'Die glühenden Kettenglieder', what: 'Kettenglieder', sites: ['q_ash_links'], beats: ['winch', 'quench', 'falling'],
        why: 'Ein Ende der Kette liegt in den Aschelanden. Es leitet die Hitze der Sonne in Karhaz’ Feuer. Zerschlagt es, jetzt flickt es keiner mehr.',
        mark: { look: 'chain_pillar', prompt: '' },
        goal: 'Zerschlagt die Kettenglieder', found: ['Ein Kettenglied ist zerschlagen. Zwei glühen noch.', 'Zwei sind zerschlagen. Eines glüht noch.', 'Die Kette ist kalt! Karhaz schickt euch alle hinterher. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Karhaz’ Feuer bekommen keine Hitze mehr. Jetzt kann man sie löschen!',
      },
    },
    {
      level: 20, name: 'Der Feuerring',
      story: {
        id: 'ash_fires', kind: 'traces', by: 'brannoc', name: 'Die Schmiedefeuer', what: 'Schmiedefeuer', sites: ['q_ash_fires'], beats: ['levers', 'quench', 'duel'],
        why: 'Drei Schmiedefeuer brennen rund um den Krater und lassen niemanden zu Karhaz durch. Ohne die Kette sind sie schwach genug zum Löschen.',
        mark: { look: 'brazier', prompt: 'Feuer löschen', hold: 2 },
        goal: 'Löscht die Schmiedefeuer', found: ['Das erste Feuer ist aus. Zwei brennen noch.', 'Das zweite Feuer ist aus. Eines brennt noch.', 'Alle Feuer sind aus! Jetzt kommen die letzten Soldaten von Karhaz.'],
        then: 'Besiegt Karhaz’ Soldaten', won: 'Der Weg zum Krater ist frei. Karhaz ist allein!',
      },
    },
  ],
  boss: {
    id: 'ash_karhaz', kind: 'boss', by: 'veyra', name: 'Fürst Karhaz', what: 'Boss', sites: ['q_ash_karhaz'],
    why: 'Karhaz sitzt am Krater und hält den vierten Splitter der Sonne fest. Nehmt ihn ihm ab, dann öffnet sich die Zitadelle.',
    goal: 'Geht zu Karhaz am Krater', found: [], won: 'Karhaz ist besiegt!',
  },
  pool: [
    {
      id: 'ash_wells', kind: 'traces', by: 'veyra', name: 'Die verschütteten Brunnen', what: 'Brunnen', sites: ['q_ash_wells'], beats: ['clues', 'winch', 'nest'],
      why: 'Wer durch die Aschelande muss, hat nach einem Tag kein Wasser mehr. Reesa weiß von drei Brunnen unter der Asche. Legt sie bitte frei.',
      mark: { look: 'well', prompt: 'Brunnen freilegen', hold: 1.8 },
      goal: 'Legt die Brunnen frei', found: ['Unter der Asche ist Wasser! Zwei Brunnen fehlen noch.', 'Zwei Brunnen sind frei. Einer fehlt noch.', 'Alle Brunnen sind frei. Verlorene haben euch graben hören!'],
      then: 'Verteidigt den Brunnen', won: 'Alle drei Brunnen haben Wasser. Niemand muss hier mehr verdursten.',
    },
    {
      id: 'ash_glass', kind: 'traces', by: 'brannoc', name: 'Glas für die Laternen', what: 'Glutglas', sites: ['q_ash_glass'], beats: ['sleepers', 'falling', 'runner'],
      why: 'Auf der Hofmauer sind drei Laternen gesprungen, und die Wache sieht nachts nichts mehr. Brannoc braucht Glutglas, um neue zu machen.',
      mark: { look: 'obsidian', prompt: 'Glutglas abschlagen', hold: 1.6 },
      goal: 'Schlagt Glutglas ab', found: ['Das reicht für die erste Laterne.', 'Das reicht für zwei Laternen. Der Lärm lockt Verlorene an!', 'Das reicht für alle drei. Jetzt haben euch die Verlorenen gefunden!'],
      then: 'Besiegt die Verlorenen', won: 'Brannoc hat genug Glas. Heute Nacht leuchten wieder alle Laternen.',
    },
    {
      id: 'ash_signal', kind: 'hold', by: 'veyra', name: 'Ein Feuer für die Verirrten', what: 'Holz und Feuer', sites: ['q_ash_signal'], beats: ['sleepers', 'runner', 'guard'],
      why: 'Eine Familie hat sich in der Asche verlaufen. Reesa will ihr mit einem großen Feuer den Weg zeigen. Haltet es am Brennen, bis alle da sind.',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es zur Feuerstelle!', 'Die Familie hat euer Feuer gesehen.'],
      then: 'Haltet das Feuer am Brennen', won: 'Da kommen sie! Die ganze Familie hat den Weg gefunden, sogar der Hund.',
    },
    {
      id: 'ash_pay', kind: 'salvage', by: 'corvin', name: 'Der vergessene Lohn', what: 'Kisten', sites: ['q_ash_pay'], beats: ['levers', 'ore_cart', 'lure'],
      why: 'Karhaz’ Arbeiter sind geflohen, bevor sie ihren Lohn bekamen. Corvin weiß, wo die Kisten stehen, und teilt mit euch. Fast gerecht, sagt er.',
      mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Karren', found: ['Die erste Kiste ist verladen. Sie ist bis oben voll mit Gold!', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Kisten sind verladen. Aber die alten Wachen wollen den Lohn behalten!'],
      then: 'Besiegt die Wachen', won: 'Alle drei Kisten gehören euch. Und ein bisschen auch Corvin.',
    },
    {
      id: 'ash_glaziers', kind: 'free', by: 'veyra', name: 'Die Glassucher', what: 'Glassucher', sites: ['q_ash_glaziers'], beats: ['ally', 'clues', 'lure'],
      why: 'Drei Glassucher wollten gestern Abend zurück sein. Verlorene haben sie eingesperrt, und ihre Familien warten bei Reesa am Portal.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Glassucher', found: ['Einer der Glassucher ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Glassucher zurück', won: 'Alle Glassucher sind wieder bei ihren Familien.',
    },
    {
      id: 'ash_siblings', kind: 'free', by: 'corvin', name: 'Der alte Bauernhof', what: 'Geschwister', sites: ['q_ash_siblings'], beats: ['sleepers', 'runner', 'nest'],
      why: 'Drei Geschwister wollten nachsehen, ob vom Bauernhof ihrer Urgroßeltern noch etwas steht. Jetzt sitzen sie in Käfigen, hat Corvin gehört.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Geschwister', found: ['Das erste der Geschwister ist frei. Zwei fehlen noch.', 'Zwei Geschwister sind wieder zusammen. Eines fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Geschwister zurück', won: 'Die Geschwister sind in Sicherheit. Vom Bauernhof steht noch der Schornstein.',
    },
    {
      id: 'ash_blessing', kind: 'escort', by: 'maera', name: 'Maera geht mit', what: 'Gräber', sites: ['q_ash_blessing'], beats: ['sleepers', 'clues', 'ally'],
      why: 'In den Aschelanden liegen drei Gräber, an denen nie jemand gebetet hat. Maera will das nachholen, aber allein kommt sie nicht dorthin.',
      mark: { look: 'gravestone', prompt: '', npc: 'maera' },
      goal: 'Begleitet Maera zu den Gräbern', found: ['Maera hat am ersten Grab gebetet. Zwei fehlen noch.', 'Maera hat am zweiten Grab gebetet. Dabei hat sie einmal gegähnt.', 'Alle drei haben jetzt Ruhe. Bringt Maera zurück zum Portal!'],
      then: 'Bringt Maera zurück', won: 'Maera ist wohlbehalten zurück. Sie legt sich jetzt kurz hin.',
    },
    {
      id: 'ash_dark', kind: 'dark', by: 'talla', name: 'Die dunkle Stunde', what: 'Risse', sites: ['q_ash_dark'], beats: ['nest', 'falling', 'duel'],
      why: 'In den Aschelanden sind drei Risse offen. Mit jeder Minute kommen stärkere Gegner heraus. Talla rät: Schließt einen und geht, bevor es zu viel wird.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Talla wäre jetzt schon gegangen!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Das erzählt Talla heute jedem im Hof!',
    },
    {
      id: 'ash_arsenal', kind: 'seals', by: 'talla', name: 'Schwerter für die Toten', what: 'Waffenständer', sites: ['q_ash_arsenal'], beats: ['levers', 'duel', 'nest'],
      why: 'Karhaz’ tote Soldaten holen sich an drei Waffenständern immer neue Schwerter. Talla sagt: Macht sie kaputt, dann bleiben ihnen nur die Fäuste.',
      mark: { look: 'weapon_rack', prompt: '' },
      goal: 'Zerstört die Waffenständer', found: ['Der erste Waffenständer ist Kleinholz. Zwei stehen noch.', 'Zwei sind Kleinholz. Einer steht noch.', 'Alle drei sind Kleinholz! Die Soldaten sind wütend. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Keine neuen Schwerter mehr für die Toten. Talla ist sehr zufrieden.',
    },
    {
      id: 'ash_vents', kind: 'seals', by: 'maera', name: 'Die Ascheschlote', what: 'Schlote', sites: ['q_ash_vents'], beats: ['falling', 'lure', 'bridge'],
      why: 'Drei Schlote blasen so viel Asche in die Luft, dass sie bis in den Hof weht. Maera muss davon husten und kann nicht schlafen.',
      mark: { look: 'lava_vent', prompt: '' },
      goal: 'Bringt die Schlote zum Einsturz', found: ['Der erste Schlot ist eingestürzt. Zwei fehlen noch.', 'Zwei sind eingestürzt. Einer fehlt noch.', 'Alle Schlote sind eingestürzt! Das hat jeder gehört. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Die Luft im Hof ist wieder klar. Maera hat aufgehört zu husten.',
    },
    {
      id: 'ash_urns', kind: 'seals', by: 'maera', name: 'Die Seelen in den Urnen', what: 'Urnen', sites: ['q_ash_urns'], beats: ['clues', 'nest', 'ally'],
      why: 'Aschenschamanen haben Seelen in drei Urnen gesperrt und heizen damit ihre Feuer. Maera bittet euch, die Seelen freizulassen.',
      mark: { look: 'urn', prompt: '' },
      goal: 'Lasst die Seelen frei', found: ['Die Seelen aus der ersten Urne sind frei.', 'Zwei Urnen sind zerbrochen. Eine fehlt noch.', 'Alle Seelen sind frei! Die Schamanen toben. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Die Seelen sind schon auf dem Weg zu Maera.',
    },
    {
      id: 'ash_tusk', kind: 'hunt', by: 'corvin', name: 'Rostzahn', what: 'Kämpfe', sites: ['q_ash_tusk'], beats: ['falling', 'lure', 'bridge'], foe: 'rusttusk',
      why: 'Eine riesige Bestie rennt jeden Karren um, der in die Aschelande fährt. Zwei davon gehörten Corvin. Er nennt sie Rostzahn und ist sauer.',
      goal: 'Findet Rostzahn', found: ['Rostzahn läuft davon! Folgt seiner Spur.', 'Er blutet und läuft noch einmal davon!'],
      won: 'Rostzahn ist besiegt. Die Karren können wieder fahren.',
    },
    {
      id: 'ash_caller', kind: 'hunt', by: 'ysolde', name: 'Der Glutrufer', what: 'Kämpfe', sites: ['q_ash_caller'], beats: ['nest', 'clues', 'duel'], foe: 'embercaller',
      why: 'Ein Schamane ruft jede Nacht neue Glutteufel aus dem Krater. Ysolde hat mitgezählt: Gestern waren es vierzig. Es dürfen nicht mehr werden.',
      goal: 'Findet den Glutrufer', found: ['Er verschwindet im Rauch! Folgt seiner Spur.', 'Er wird schwächer und flieht noch einmal!'],
      won: 'Der Glutrufer ist besiegt. Aus dem Krater kommen keine neuen Glutteufel mehr.',
    },
    {
      id: 'ash_giant', kind: 'hunt', by: 'brannoc', name: 'Der Schlackenriese', what: 'Kämpfe', sites: ['q_ash_giant'], beats: ['ore_cart', 'falling', 'duel'], foe: 'slag_giant',
      why: 'Ein Riese aus Schlacke lässt niemanden mehr ans Erz. Brannoc hat nur noch eine Kiste, und die reicht nicht für eure Waffen.',
      goal: 'Findet den Schlackenriesen', found: ['Er stampft davon! Folgt seiner Spur.', 'Er bröckelt schon und stampft noch einmal davon!'],
      won: 'Der Schlackenriese ist zerfallen. Brannoc bekommt wieder Erz.',
    },
  ],
  // Ab der dritten Etappe: Erst der Schlitten zeigt, wo die Schmiede steht
  back: ashlandsBack,
  wish: {
    from: 2,
    quest: {
      id: 'ash_hammer', kind: 'traces', by: 'brannoc', name: 'Der Hammer des Urgroßvaters', what: 'Werkzeugkisten', sites: ['q_ash_hammer'], beats: ['clues', 'levers', 'guard'],
      why: 'Brannoc will etwas schmieden, das die Kette zerschlägt. Dafür wünscht er sich den Hammer, mit dem sein Urgroßvater sie gemacht hat.',
      mark: { look: 'crate', prompt: 'Werkzeugkiste durchsuchen', hold: 1.6 },
      goal: 'Sucht den Hammer', found: ['Eine Zange mit dem Zeichen von Brannocs Familie. Der Hammer ist nicht hier.', 'Ein Zettel vom Urgroßvater: „Ich gehe. So etwas schmiede ich nie wieder.“', 'Der Hammer! Er liegt ganz unten in der Kiste. Verlorene haben euch gehört!'],
      then: 'Verteidigt den Hammer', won: 'Ihr habt den Hammer. Brannoc wird Augen machen!',
    },
  },
};
