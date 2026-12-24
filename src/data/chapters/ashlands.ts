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
        id: 'ash_couriers', kind: 'free', by: 'veyra', name: 'Die Boten in der Asche', what: 'Boten', sites: ['q_ash_couriers'], beats: ['sleepers', 'ally', 'winch'],
        acts: [{ line: 'Schleicht an den schlafenden Wachen vorbei' }, { npc: 'woodcutter', name: 'Ein Bote', line: 'Helft dem Boten im Kranhof' }, { mode: 'gate', line: 'Kurbelt das große Zolltor auf' }],
        why: 'Die Asche hat alle Wege begraben. Drei Boten von Reesa kennen noch einen, der zu Karhaz führt. Verlorene halten sie am alten Zolltor gefangen.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. Er kommt mit euch.', 'Der zweite Bote ist frei. Der dritte sitzt im Käfig am großen Tor.', 'Alle drei sind frei! Bringt sie durch das Zolltor.'],
        then: 'Bringt die Boten durch das Zolltor', won: 'Die Boten sagen: „Der Weg zum Krater führt an Karhaz’ altem Haus vorbei.“',
      },
    },
    {
      level: 17, name: 'Karhaz’ altes Haus',
      story: {
        id: 'ash_sled', kind: 'salvage', by: 'brannoc', name: 'Linns Schlitten', what: 'Kisten', sites: ['q_ash_sled'], beats: ['clues', 'runner', 'falling'],
        acts: [{ look: 'crate', line: 'Findet die Kiste mit dem Schlitten-Zeichen' }, { line: 'Holt den Dieb mit der Kiste ein' }, { line: 'Holt die Kiste, solange es Glut regnet' }],
        why: 'Brannoc sucht die Schmiede der Kette. Ihr Ort steht unter einem Schlitten, den sein Urgroßvater für Karhaz’ Tochter Linn gebaut hat.',
        mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
        cart: { look: 'sled', to: 'Zum Schlitten damit' },
        goal: 'Holt Linns Kisten', found: ['In der ersten Kiste liegen kleine Handschuhe. Innen ist „Linn“ eingestickt.', 'In der zweiten liegt ein Brief von Karhaz: „Es darf nie wieder Winter werden.“', 'Alles ist auf dem Schlitten! Darunter steht: „Gebaut in der Schmiede hinter dem Krater.“'],
        then: 'Beschützt den Schlitten auf dem Rodelhang', won: 'Der Schlitten steht wieder auf Linns Rodelhang, und ihr wisst jetzt, wo die Schmiede ist.',
      },
    },
    {
      level: 18, name: 'Die Schmiede der Kette',
      story: {
        id: 'ash_smith', kind: 'hunt', by: 'brannoc', name: 'Der Kettenschmied', what: 'Kämpfe', sites: ['q_ash_smith'], beats: ['lure', 'levers', 'duel'], foe: 'chain_smith',
        acts: [{ look: 'barrel', line: 'Lockt ihn an die Fässer' }, { line: 'Haltet die Hämmer an, sonst treffen sie euch' }, null],
        why: 'In der Schmiede flickt ein Toter jedes Glied, das an der Kette der Sonne bricht. Brannoc sagt: Solange er hämmert, reißt sie nie.',
        goal: 'Findet den Kettenschmied', found: ['Er läuft in die nächste Halle! Folgt ihm.', 'Er ist schwer verletzt und läuft zur Großen Esse!'],
        won: 'Der Kettenschmied ist besiegt. Was jetzt an der Kette bricht, bleibt kaputt.',
      },
    },
    {
      level: 19, name: 'Das Ende der Kette',
      story: {
        id: 'ash_links', kind: 'seals', by: 'brannoc', name: 'Die glühenden Kettenglieder', what: 'Kettenglieder', sites: ['q_ash_links'], beats: ['winch', 'quench', 'falling'],
        acts: [{ line: 'Kurbelt das Kettenglied vom Boden hoch' }, { line: 'Gießt Wasser auf das Kettenglied' }, { line: 'Weicht der Glut aus' }],
        why: 'Ein Ende der Kette liegt in den Aschelanden. Es leitet die Hitze der Sonne in Karhaz’ Feuer. Zerschlagt es, jetzt flickt es keiner mehr.',
        mark: { look: 'sun_link', prompt: '' },
        goal: 'Zerschlagt die Kettenglieder', found: ['Das erste Kettenglied ist zerschlagen. Zwei glühen noch.', 'Das zweite ist abgekühlt und zersprungen. Eines glüht noch.', 'Die Kette reißt! Karhaz schickt euch alle hinterher. Lauft nach vorn auf festen Boden!'],
        then: 'Lauft auf festen Boden', won: 'Karhaz’ Feuer bekommen keine Hitze mehr. Jetzt kann man sie löschen!',
      },
    },
    {
      level: 20, name: 'Der Feuerring',
      story: {
        id: 'ash_fires', kind: 'traces', by: 'brannoc', name: 'Die Schmiedefeuer', what: 'Schmiedefeuer', sites: ['q_ash_fires'], beats: ['levers', 'quench', 'duel'],
        acts: [{ line: 'Schließt die Luftklappen am Hochofen' }, { line: 'Gießt Wasser auf das Schmiedefeuer' }, { foe: 'cursed_knight', name: 'Der Heizer' }],
        why: 'Drei Schmiedefeuer brennen rund um den Krater und lassen niemanden zu Karhaz durch. Ohne die Kette sind sie schwach genug zum Löschen.',
        mark: { look: 'fire_bowl', prompt: 'Feuer löschen', hold: 2 },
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
      acts: [{ look: 'well', line: 'Findet den Brunnen, an dem Moos wächst' }, { line: 'Zieht den Eimer mit der Kurbel hoch' }, { line: 'Zerschlagt die Nester am Brunnenplatz' }],
      why: 'Wer durch die Aschelande muss, hat nach einem Tag kein Wasser mehr. Reesa weiß von drei Brunnen an einer verschütteten Straße. Legt sie bitte frei.',
      mark: { look: 'well', prompt: 'Brunnen freilegen', hold: 1.8 },
      goal: 'Legt die Brunnen frei', found: ['Unter der Asche ist Wasser! Zwei Brunnen fehlen noch.', 'Zwei Brunnen sind frei. Einer fehlt noch.', 'Alle Brunnen sind frei. Verlorene haben euch graben hören!'],
      then: 'Verteidigt den Brunnen', won: 'Alle drei Brunnen haben Wasser, und es läuft sogar wieder die Straße entlang. Niemand muss hier mehr verdursten.',
    },
    {
      id: 'ash_glass', kind: 'traces', by: 'brannoc', name: 'Glas für die Laternen', what: 'Glutglas', sites: ['q_ash_glass'], beats: ['sleepers', 'falling', 'runner'],
      acts: [{ foe: 'thorn_beast', line: 'Schleicht an den Bestien vorbei' }, { line: 'Weicht den Glasscherben aus' }, { line: 'Holt den Dieb mit dem Glutglas ein' }],
      why: 'Auf der Hofmauer sind drei Laternen gesprungen, und die Wache sieht nachts nichts mehr. In einer engen Schlucht wächst Glutglas, aus dem Brannoc neue macht.',
      mark: { look: 'obsidian', prompt: 'Glutglas abschlagen', hold: 1.6 },
      goal: 'Schlagt Glutglas ab', found: ['Das reicht für die erste Laterne. Aber das war laut!', 'Das reicht für zwei Laternen.', 'Das reicht für alle drei. Jetzt haben euch die Verlorenen gefunden!'],
      then: 'Besiegt die Verlorenen', won: 'Brannoc hat genug Glas. Heute Nacht leuchten wieder alle Laternen.',
    },
    {
      id: 'ash_signal', kind: 'hold', by: 'veyra', name: 'Ein Feuer für die Verirrten', what: 'Holz und Feuer', sites: ['q_ash_signal'], beats: ['sleepers', 'runner', 'guard'],
      acts: [{ line: 'Holt Holz, ohne die Bestien zu wecken' }, { line: 'Holt den Dieb mit dem Holz ein' }, null],
      why: 'Eine Familie hat sich in der Asche verlaufen. Reesa will ihr mit einem großen Feuer oben auf dem Felsen den Weg zeigen. Haltet es am Brennen, bis alle da sind.',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es hinaus auf den Felsen!', 'Die Familie hat euer Feuer gesehen.'],
      then: 'Haltet das Feuer am Brennen', won: 'Da kommen sie! Die ganze Familie hat den Weg gefunden.',
    },
    {
      id: 'ash_pay', kind: 'salvage', by: 'corvin', name: 'Der vergessene Lohn', what: 'Kisten', sites: ['q_ash_pay'], beats: ['levers', 'lure', 'ore_cart'],
      acts: [{ line: 'Stellt die Weichen für den Karren' }, { look: 'barrel', line: 'Lockt die Wachen an die Pulverfässer' }, { line: 'Schickt die Loren in die Wachen' }],
      why: 'Karhaz’ Arbeiter sind geflohen, bevor sie ihren Lohn bekamen. Die Kisten stehen noch an der alten Erzbahn. Corvin teilt mit euch, fast gerecht, sagt er.',
      mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Karren', found: ['Die erste Kiste ist verladen. Sie ist bis oben voll mit Gold!', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Kisten sind verladen. An der Endstation warten noch die alten Wachen!'],
      then: 'Verteidigt den Lohn an der Endstation', won: 'Alle drei Kisten gehören euch. Und ein bisschen auch Corvin.',
    },
    {
      id: 'ash_glaziers', kind: 'free', by: 'veyra', name: 'Die Glassucher', what: 'Glassucher', sites: ['q_ash_glaziers'], beats: ['ally', 'clues', 'lure'],
      acts: [{ npc: 'woodcutter', name: 'Ein Glassucher', line: 'Helft dem Glassucher in der Lehmgrube' }, { look: 'cage', line: 'Findet den Käfig, in dem jemand sitzt' }, { look: 'glass_orbs', line: 'Lockt die Wachen an die heißen Glaskugeln' }],
      why: 'Drei Glassucher wollten gestern Abend zurück sein. Verlorene haben sie im alten Glasbläserdorf eingesperrt, und ihre Familien warten am Portal.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Glassucher', found: ['Einer der Glassucher ist frei. Er hilft euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie aus dem Dorf!'],
      then: 'Bringt die Glassucher aus dem Dorf', won: 'Alle Glassucher sind wieder bei ihren Familien.',
    },
    {
      id: 'ash_siblings', kind: 'free', by: 'corvin', name: 'Der alte Bauernhof', what: 'Geschwister', sites: ['q_ash_siblings'], beats: ['sleepers', 'runner', 'nest'],
      acts: [{ line: 'Schleicht über das Stoppelfeld' }, { line: 'Holt den Dieb mit dem Schlüssel ein' }, { line: 'Zerschlagt die Nester im Rübenacker' }],
      why: 'Drei Geschwister wollten nachsehen, ob vom Bauernhof ihrer Urgroßeltern noch etwas steht. Jetzt sitzen sie in Käfigen, hat Corvin gehört.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Geschwister', found: ['Das erste der Geschwister ist frei. Zwei fehlen noch.', 'Zwei Geschwister sind wieder zusammen. Eines fehlt noch.', 'Alle drei sind frei. Bringt sie zum alten Wohnhaus!'],
      then: 'Bringt die Geschwister zum Wohnhaus', won: 'Die Geschwister sind in Sicherheit. Vom Bauernhof steht noch der Schornstein, und er raucht sogar.',
    },
    {
      id: 'ash_blessing', kind: 'escort', by: 'maera', name: 'Maera geht mit', what: 'Gräber', sites: ['q_ash_blessing'], beats: ['sleepers', 'clues', 'ally'],
      acts: [{ line: 'Seid leise, solange Maera betet' }, { look: 'gravestone', line: 'Findet das Grab ohne Namen' }, { npc: 'lost_soul', name: 'Eine Seele', line: 'Helft der Seele am dritten Grab' }],
      why: 'Auf dem Urnenberg liegen drei Gräber, an denen nie jemand gebetet hat. Maera will das nachholen, aber allein kommt sie nicht dort hinauf.',
      mark: { look: 'gravestone', prompt: '', npc: 'maera' },
      goal: 'Begleitet Maera zu den Gräbern', found: ['Maera hat am ersten Grab gebetet. Zwei fehlen noch.', 'Maera hat am zweiten Grab gebetet. Dabei hat sie einmal gegähnt.', 'Alle drei haben jetzt Ruhe, und am ganzen Berg gehen Kerzen an. Bringt Maera zur Kapelle!'],
      then: 'Bringt Maera zur Kapelle', won: 'Maera ist wohlbehalten oben angekommen. Sie legt sich jetzt kurz hin.',
    },
    {
      id: 'ash_dark', kind: 'dark', by: 'talla', name: 'Die dunkle Stunde', what: 'Risse', sites: ['q_ash_dark'], beats: ['nest', 'falling', 'duel'],
      acts: [{ line: 'Zerschlagt die Nester am Riss' }, { line: 'Weicht den Brocken am Riss aus' }, null],
      why: 'Rund um einen Schlund in den Aschelanden sind drei Risse offen. Mit jeder Minute kommen stärkere Gegner. Talla rät: Schließt einen und geht, bevor es zu viel wird.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Talla wäre jetzt schon gegangen!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Das erzählt Talla heute jedem im Hof!',
    },
    {
      id: 'ash_arsenal', kind: 'seals', by: 'talla', name: 'Schwerter für die Toten', what: 'Waffenständer', sites: ['q_ash_arsenal'], beats: ['levers', 'duel', 'nest'],
      acts: [{ line: 'Öffnet die Waffenkammer mit den Schaltern' }, null, { line: 'Zerschlagt die Nester im Fahnenhof' }],
      why: 'Karhaz’ tote Soldaten holen sich in ihrer Kaserne immer neue Schwerter. Talla sagt: Macht die drei Waffenständer kaputt, dann bleiben ihnen nur die Fäuste.',
      mark: { look: 'weapon_rack', prompt: '' },
      goal: 'Zerstört die Waffenständer', found: ['Der erste Waffenständer ist Kleinholz. Zwei stehen noch.', 'Zwei sind Kleinholz. Einer steht noch.', 'Alle drei sind Kleinholz! Die Soldaten sind wütend. Lauft zum Hintertor!'],
      then: 'Lauft zum Hintertor', won: 'Keine neuen Schwerter mehr für die Toten. Talla ist sehr zufrieden.',
    },
    {
      id: 'ash_vents', kind: 'seals', by: 'maera', name: 'Die Ascheschlote', what: 'Schlote', sites: ['q_ash_vents'], beats: ['falling', 'lure', 'bridge'],
      acts: [{ line: 'Weicht den Brocken aus dem Schlot aus' }, { line: 'Lockt die Gegner an die Fässer' }, { mode: 'bridge', prompt: 'Halteketten lösen', done: 'Der Schlot liegt quer über der Schlucht!' }],
      why: 'Drei Schlote blasen so viel Asche in die Luft, dass sie bis in den Hof weht. Maera muss davon husten und kann nicht schlafen.',
      mark: { look: 'chimney', prompt: '' },
      goal: 'Bringt die Schlote zum Einsturz', found: ['Der erste Schlot ist eingestürzt. Zwei fehlen noch.', 'Zwei sind eingestürzt. Einer steht noch an der Schlucht.', 'Der letzte Schlot liegt quer über der Schlucht! Lauft hinüber!'],
      then: 'Lauft über die Schlucht', won: 'Die Luft im Hof ist wieder klar. Maera hat aufgehört zu husten.',
    },
    {
      id: 'ash_urns', kind: 'seals', by: 'maera', name: 'Die Seelen in den Urnen', what: 'Urnen', sites: ['q_ash_urns'], beats: ['clues', 'nest', 'ally'],
      acts: [{ look: 'urn', line: 'Findet die Urne, aus der es flüstert' }, { line: 'Zerschlagt die Nester in der Heizkammer' }, { npc: 'lost_soul', name: 'Eine Seele', line: 'Helft der Seele gegen die Schamanen' }],
      why: 'Aschenschamanen haben in einer Höhle Seelen in drei Urnen gesperrt und heizen damit ihre Feuer. Maera bittet euch, die Seelen freizulassen.',
      mark: { look: 'urn', prompt: '' },
      goal: 'Lasst die Seelen frei', found: ['Die Seelen aus der ersten Urne sind frei.', 'Zwei Urnen sind zerbrochen. Eine fehlt noch.', 'Alle Seelen sind frei und leuchten euch den Weg. Lauft aus der Höhle!'],
      then: 'Folgt den Lichtern aus der Höhle', won: 'Die Seelen sind schon auf dem Weg zu Maera.',
    },
    {
      id: 'ash_tusk', kind: 'hunt', by: 'corvin', name: 'Rostzahn', what: 'Kämpfe', sites: ['q_ash_tusk'], beats: ['falling', 'bridge', 'lure'], foe: 'rusttusk',
      acts: [{ line: 'Weicht den Steinen aus, die er losrennt' }, { mode: 'wall' }, { look: 'barrel', line: 'Lockt Rostzahn an die Fässer' }],
      why: 'Eine riesige Bestie rennt in der Knochenschlucht jeden Karren um. Zwei davon gehörten Corvin. Er nennt sie Rostzahn und ist sauer.',
      goal: 'Findet Rostzahn', found: ['Rostzahn läuft tiefer in die Schlucht! Folgt ihm.', 'Er ist durch die Mauer gerannt und flieht in seinen Bau!'],
      won: 'Rostzahn ist besiegt. Die Karren können wieder fahren.',
    },
    {
      id: 'ash_caller', kind: 'hunt', by: 'ysolde', name: 'Der Glutrufer', what: 'Kämpfe', sites: ['q_ash_caller'], beats: ['clues', 'falling', 'duel'], foe: 'embercaller',
      acts: [{ line: 'Findet den echten Glutrufer im Rauch' }, { line: 'Weicht der Glut aus, die er vom Himmel ruft' }, null],
      why: 'Ein Schamane ruft auf den Inseln im Glutfluss jede Nacht neue Glutteufel. Ysolde hat mitgezählt: Gestern waren es vierzig. Es dürfen nicht mehr werden.',
      goal: 'Findet den Glutrufer', found: ['Er verschwindet im Rauch und taucht auf der nächsten Insel auf!', 'Er wird schwächer und flieht zu seinem Rufplatz!'],
      won: 'Der Glutrufer ist besiegt. Aus dem Krater kommen keine neuen Glutteufel mehr.',
    },
    {
      id: 'ash_giant', kind: 'hunt', by: 'brannoc', name: 'Der Schlackenriese', what: 'Kämpfe', sites: ['q_ash_giant'], beats: ['ore_cart', 'falling', 'duel'], foe: 'slag_giant',
      acts: [{ line: 'Schickt die Loren in den Riesen' }, { line: 'Weicht den Felsen aus' }, null],
      why: 'Ein Riese aus Schlacke lässt niemanden mehr in den Tagebau. Brannoc hat nur noch eine Kiste Erz, und die reicht nicht für eure Waffen.',
      goal: 'Findet den Schlackenriesen', found: ['Er stampft tiefer in die Grube! Folgt ihm.', 'Er bröckelt schon und stampft bis ganz nach unten!'],
      won: 'Der Schlackenriese ist zerfallen. Er war voller Erz, und Brannoc bekommt die Hälfte.',
    },
  ],
  // Ab der dritten Etappe: Erst der Schlitten zeigt, wo die Schmiede steht
  back: ashlandsBack,
  wish: {
    from: 2,
    quest: {
      id: 'ash_hammer', kind: 'traces', by: 'brannoc', name: 'Der Hammer des Urgroßvaters', what: 'Werkzeugkisten', sites: ['q_ash_hammer'], beats: ['clues', 'levers', 'guard'],
      acts: [{ look: 'crate', line: 'Findet die Kiste mit dem Zeichen von Brannocs Familie' }, { line: 'Haltet die drei Schmiedehämmer an' }, null],
      why: 'Brannoc will etwas schmieden, das die Kette zerschlägt. Dafür wünscht er sich den Hammer seines Urgroßvaters. Der hatte seine Werkstatt in der Gasse der Meister.',
      mark: { look: 'crate', prompt: 'Werkzeugkiste durchsuchen', hold: 1.6 },
      goal: 'Sucht den Hammer', found: ['Eine Zange mit dem Zeichen von Brannocs Familie. Der Hammer ist nicht hier.', 'Ein Zettel vom Urgroßvater: „Ich gehe. So etwas schmiede ich nie wieder.“', 'Der Hammer! Er liegt ganz unten in der Kiste. Verlorene haben euch gehört!'],
      then: 'Verteidigt den Hammer', won: 'Ihr habt den Hammer. Brannoc wird Augen machen!',
    },
  },
};
