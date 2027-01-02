/**
 * Kapitel der Unterstadt von Valtheris (Etappe 7), nach dem Nebelmeer. Runas Schlüssel passt in die große Kellertür, aber von der anderen Seite hält jemand zu. Dann klopft es dreimal.
 * Erst hören, ob dort noch jemand ist, dann den Ausrufer zum Schweigen bringen, der alle im Keller hält. Die Leute erkennen ihre alte Essensglocke und den Geruch von Brot wieder, und mit der Glocke
 * führt man sie bis vor die Tür, die Osric seit hundert Jahren zuhält. Jeder Auftrag spielt mit Stille und Lärm. Was Osric prüft, übt man vorher: stillstehen (`hush`), Glocken so läuten, dass die Leute
 * jemanden umrennen (`rush`), zwei Glocken zugleich (cellar_bats und der Weg zu ihm). Räume: gen/regions/undercity_{story,free}, Höhepunkte: quests/moments/undercity.
 * Belohnung je Etappe: `perk`, Wirkung in sim/world/noise. Bericht: docs/befunde/kapitel-unterstadt.md
 */
import type { ChapterDef } from './types';

export const undercity: ChapterDef = {
  region: 'undercity', bossLevel: 32,
  stages: [
    {
      level: 31, name: 'Die Weberstraße', perk: { icon: 'boots', name: 'Maeras dicke Socken', text: 'In der Unterstadt sind deine Schritte ein Viertel leiser.' },
      story: {
        id: 'cellar_knocks', kind: 'traces', by: 'maera', name: 'Dreimal kurz', what: 'Rohre', sites: ['q_cellar_knocks'], beats: ['clues', 'sleepers', 'hush'],
        acts: [
          { count: 3, look: 'pipes', call: 'Vier Rohre, aber nur eines führt ganz nach unten. Davor hat oft jemand gestanden: Folgt den Fußspuren!', line: 'Folgt den Spuren zum richtigen Rohr', prompt: 'Am Rohr horchen' },
          { foe: 'cellar_dweller', call: 'Hier schlafen Verlorene direkt neben dem Rohr. Auf dem Erdboden hört man euch kaum, also geht langsam!', line: 'Schleicht zum Rohr' },
          { call: 'Die Decke ist morsch. Knirscht es, dann bleibt stehen! Sie stürzt dort ein, wo es am lautesten ist.', line: 'Bleibt stehen, wenn es knirscht' },
        ],
        why: 'Nachts klopft es tief unter Valtheris, dreimal kurz, dann Pause. Klopft an drei Rohren zurück! Dann wissen wir, ob dort unten noch jemand ist.',
        mark: { look: 'pipes', prompt: 'Dreimal klopfen', hold: 1.2 },
        goal: 'Klopft an die alten Rohre', found: ['Ihr klopft dreimal, und von unten klopft es dreimal zurück!', 'Diesmal kommt die Antwort sofort. Da unten hat jemand gewartet.', 'Hinter der Wand fragt eine Frau: „Ist es schon Morgen?“ Leider haben das alle anderen auch gehört.'],
        then: 'Besiegt die Lauscher', won: 'Da unten sind Leute, und sie können sprechen. Sagt oben Bescheid!',
      },
    },
    {
      level: 31, name: 'Wenzels Treppe', perk: { icon: 'shadow', name: 'Tallas Trick', text: 'Bist du in der Unterstadt still, verlieren dich Gegner doppelt so schnell.' },
      story: {
        id: 'cellar_crier', kind: 'seals', chief: true, by: 'talla', name: 'Der lauteste Mann der Stadt', what: 'Aushänge', sites: ['q_cellar_crier'], beats: ['winch', 'lure', 'guard'],
        acts: [
          { mode: 'still', call: 'Der erste Aushang ist festgeklemmt. Die Kurbel löst ihn, aber sie quietscht, und das hört hier jeder!', line: 'Beschützt die quietschende Kurbel' },
          { look: 'barrel', call: 'Vor dem zweiten Aushang stehen Fässer mit Lampenöl. Läutet die Glocken und lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Ölfässern' },
          null,
        ],
        why: 'Wenzel, der Ausrufer, ruft seit hundert Jahren: „Alle in den Keller!“ Und die Leute gehorchen. Reißt seine Aushänge ab und bringt ihn zum Schweigen.',
        how: 'Reißt Wenzels Aushänge ab. Vor dem dritten steht er selbst. Ruft er seine Zuhörer, dann bleibt still stehen: So hören sie nur noch ihn und fallen über ihn her.',
        mark: { look: 'banner_torn', prompt: '' },
        goal: 'Reißt Wenzels Aushänge ab', found: ['Der erste Aushang ist ab. „Bleibt im Keller“ stand darauf, dreimal unterstrichen.', 'Der zweite ist ab. Von Weitem hört man Wenzel schon üben.', 'Wenzel ist still, zum ersten Mal seit hundert Jahren! Nur seine Zuhörer sind jetzt hellwach. Lauft hinter die Bühne!'],
        then: 'Lauft hinter die Bühne', won: 'Keiner ruft mehr, dass sie unten bleiben sollen. Man hört die Leute sogar wieder flüstern.',
      },
    },
    {
      level: 31, name: 'Der lange Tisch', perk: { icon: 'sp_soulbell', name: 'Gretas Klöppel', text: 'Glocken, die du in der Unterstadt läutest, klingen drei Sekunden länger.' },
      story: {
        id: 'cellar_bell', kind: 'hunt', by: 'ysolde', name: 'Wer hat die Essensglocke?', what: 'Kämpfe', sites: ['q_cellar_bell'], foe: 'dinner_ringer', beats: ['sleepers', 'lure', 'duel'],
        acts: [{ mode: 'stand', call: 'Der Dauerläuter schläft im Stehen und läutet dabei weiter. Schleicht euch an!' }, { look: 'barrel' }, { mode: 'fury' }],
        why: 'Wenn Greta zum Essen läutete, kamen alle sechzig Leute. Ihrer Glocke würden sie auch heute folgen, aber der Dauerläuter gibt sie nicht mehr her.',
        goal: 'Findet den Dauerläuter', found: ['Er rennt davon und läutet dabei! Leiser kann er offenbar nicht.', 'Er läuft weiter zum großen Speisesaal. Folgt dem Geläut!'],
        won: 'Ihr habt Gretas Essensglocke! In der Ferne fragt jemand: „Gibt es schon Essen?“',
      },
    },
    {
      level: 32, name: 'Gretas Backkeller', perk: { icon: 'heal', name: 'Gretas Brot', text: 'Stehst du in der Unterstadt still, heilst du jede Sekunde 1 % deines maximalen Lebens.' },
      story: {
        id: 'cellar_oven', kind: 'hold', by: 'maera', name: 'Frisches Brot', what: 'Mehl und Ofen', sites: ['q_cellar_oven'], beats: ['runner', 'rush', 'guard'],
        acts: [
          { foe: 'tunnel_digger', name: 'Der Mehldieb', look: 'flour_sacks', call: 'Ein Gräber hat den ersten Mehlsack auf dem Rücken und rennt davon! Holt ihn ein.', line: 'Holt euch das Mehl zurück', done: 'Ihr habt das Mehl. Der Dieb hat eine weiße Spur durch den ganzen Keller gezogen.' },
          { call: 'Hinter dieser Tür wartet die halbe Weberstraße und hat Hunger. Läutet eine Glocke, dann rennen alle dorthin und jeden um, der im Weg steht!', line: 'Läutet, wenn Verlorene vor der Tür stehen' },
          null,
        ],
        why: 'Viele schlafen dort unten so fest, dass keine Glocke sie weckt. Aber den Geruch von frischem Brot kennt jeder. Holt Mehl und heizt Gretas Ofen an!',
        mark: { look: 'flour_sacks', prompt: 'Mehl mitnehmen', hold: 1.2 },
        keep: {
          look: 'hearth', fire: true, stock: 'firewood', name: 'Der Ofen', short: 'Ofen', bring: 'Bringt das Mehl zu Gretas Ofen', start: 'Heizt den Ofen an', prompt: 'Ofen anheizen', seen: 'Der Ofen ist an, und er knackt laut. Folgt dem Pfeil, von dort kommen sie!',
          feed: 'Holz nachlegen', fell: 'Der Ofen ist aus. Heizt ihn wieder an!', again: 'Heizt den Ofen wieder an', retry: 'Ofen wieder anheizen', lost: 'Der Ofen ist endgültig aus, und das Brot ist verbrannt. Der Auftrag ist gescheitert.', boon: 'Das erste Brot ist fertig',
        },
        goal: 'Holt das Mehl', found: ['Der erste Sack ist nur ein bisschen geplatzt. Einer fehlt noch.', 'Der zweite Sack ist heil. Jetzt zum Ofen damit!', 'Es riecht nach Brot, im ganzen Keller!'],
        then: 'Haltet den Ofen heiß', won: 'Überall gehen leise Türen auf. Greta schneidet schon Scheiben.',
      },
    },
    {
      level: 32, name: 'Der Weg zur großen Tür', perk: { icon: 'dodge', name: 'Der Mantel der Weberinnen', text: 'Weichst du in der Unterstadt aus, hört man das nur halb so weit.' },
      story: {
        id: 'cellar_walk', kind: 'bell', by: 'veyra', name: 'Alle an die Hand', what: 'Gruppen', sites: ['q_cellar_walk'], beats: ['sleepers', 'bridge', 'ally'],
        acts: [
          { foe: 'cellar_dweller', call: 'Mitten zwischen den Leuten schlafen Verlorene. Schleicht hinein, denn beim Schleichen schweigt auch eure Glocke!', line: 'Schleicht zu den Leuten', prompt: 'Leise wecken' },
          { mode: 'wall', look: 'prop_beam', call: 'Die Leute sitzen hinter einer morschen Mauer fest. Zieht den Balken heraus und haltet durch, bis sie bricht!', line: 'Haltet durch, bis die Mauer bricht', prompt: 'Balken herausziehen' },
          { npc: 'greta', name: 'Greta', call: 'Greta steht vor den Kindern und haut mit dem Nudelholz um sich. Helft ihr!', line: 'Helft Greta', done: 'Greta: „Na endlich. Ich komme mit, sonst verlauft ihr euch noch.“' },
        ],
        why: 'Die Leute sind wach, aber sie sehen nichts. Gretas Glocke folgen sie. Holt alle ab und führt sie bis vor die große Kellertür.',
        mark: { look: 'candle_wall', prompt: 'An die Hand nehmen', hold: 1.2 },
        goal: 'Führt die Leute mit der Glocke', found: ['Die Ersten sind dabei. Sie halten sich an den Händen wie auf einem Schulausflug.', 'Noch mehr sind dabei! Einer fragt, ob er noch schnell seinen Hut holen darf.', 'Alle sind da! Leise schaffen sie es leider nicht. Führt sie zur großen Tür.'],
        then: 'Führt alle zur großen Tür', won: 'Alle stehen vor der großen Kellertür und warten. Darin haben sie Übung.',
      },
    },
  ],
  boss: {
    id: 'cellar_osric', kind: 'boss', by: 'ysolde', name: 'Osric, der Ratsherr', what: 'Boss', sites: ['q_cellar_osric'],
    why: 'Runas Schlüssel steckt, und sechzig Leute stehen vor der Tür. Aber Osric hält sie zu, weil er sich vor ihrer Rache fürchtet.',
    how: 'Geht durch die Stuben des Rats zu Osric. Ruft er „Ruhe im Saal!“, dann bleibt stehen. Mit den Glocken holt ihr euch die Leute hinter der Tür zu Hilfe.',
    goal: 'Geht zu Osric an die große Kellertür', found: [], won: 'Die Kellertür ist offen!',
  },
  pool: [
    {
      id: 'cellar_seekers', kind: 'free', by: 'corvin', name: 'Dreimal dieselbe Karte', what: 'Schatzsucher', sites: ['q_cellar_seekers'], beats: ['falling', 'clues', 'winch'],
      acts: [
        { call: 'Die Schatzsucher haben die Stützen ausgegraben! Es regnet Steine, also bleibt in Bewegung und holt den Ersten heraus.', line: 'Weicht den Steinen aus' },
        { count: 3, look: 'cage', call: 'Vier Käfige, aber in dreien liegt nur Gepäck. Zum richtigen führen Fußspuren!', line: 'Folgt den Spuren zum richtigen Käfig', prompt: 'In den Käfig sehen' },
        { call: 'Der dritte Käfig hängt tief im Schacht. Dreht die Kurbel, dann kommt er hoch!', line: 'Beschützt die Kurbel am Schacht' },
      ],
      why: 'Corvin hat drei Schatzsuchern dieselbe Karte verkauft. Jetzt sitzen alle drei dort unten in Käfigen, und er hat ein kleines schlechtes Gewissen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Schatzsucher', found: ['Der erste ist frei. Er zeigt euch stolz seine Karte. Sie steht auf dem Kopf.', 'Der zweite ist frei. „Moment“, sagt der erste, „so eine Karte habe ich auch!“', 'Alle drei sind frei und wollen nur noch schnell zu der Stelle mit dem Kreuz. Die liegt zum Glück am Ausgang.'],
      then: 'Geht zu der Stelle mit dem Kreuz', won: 'Dort lag wirklich etwas, nämlich drei Schaufeln. Corvin hat sich vorsichtshalber hinter seinem Stand versteckt.',
    },
    {
      id: 'cellar_files', kind: 'salvage', by: 'ysolde', name: 'Akten, Akten, Akten', what: 'Aktenkisten', sites: ['q_cellar_files'], beats: ['levers', 'nest', 'sleepers'],
      acts: [
        { count: 3, look: 'lectern', call: 'Die erste Kiste gibt es nur mit drei Unterschriften. Unterschreibt immer an dem Pult, das gerade leuchtet!', line: 'Unterschreibt am leuchtenden Pult', prompt: 'Unterschreiben' },
        { look: 'bookshelf', foe: 'cave_bat', call: 'In drei Regalen nisten Fledermäuse, und sie haben die Akten schon angeknabbert. Kippt die Regale um!', line: 'Zerschlagt die Regale mit den Nestern' },
        { foe: 'cellar_dweller', call: 'Die Nachtwache schläft rund um die letzte Kiste. Geht langsam und bleibt auf dem Moos!', line: 'Schleicht zur letzten Kiste' },
      ],
      why: 'Der Rat hat alles aufgeschrieben, sogar, wer wie viele Kekse gegessen hat. Vielleicht steht in den drei Kisten auch, wer unten geblieben ist.',
      mark: { look: 'crate', prompt: 'Akten aufheben', hold: 0.8 },
      goal: 'Holt die Akten', found: ['Die erste Kiste ist verladen. Es ist die mit den Keksen.', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Akten sind verladen! Aber ohne Stempel darf hier nichts hinaus.'],
      then: 'Bringt den Wagen zur Poststelle', won: 'Ysolde hat ihre Akten. Man hört sie bis in den Hof hinaus blättern.',
    },
    {
      id: 'cellar_hinges', kind: 'traces', by: 'brannoc', name: 'Drei Türen quietschen', what: 'Türen', sites: ['q_cellar_hinges'], beats: ['nest', 'hush', 'runner'],
      acts: [
        { look: 'urn', foe: 'cave_bat', call: 'Vor der ersten Tür stehen drei große Ölkrüge, und in jedem wohnen Fledermäuse. Zerschlagt die Krüge!', line: 'Zerschlagt die Krüge' },
        { call: 'Über der zweiten Tür hat die Decke einen Riss. Knirscht es, dann bleibt stehen!', line: 'Bleibt stehen, wenn es knirscht' },
        { foe: 'tunnel_digger', name: 'Der Öldieb', look: 'urn', call: 'Jemand hat sich euer Ölkännchen geschnappt und rennt damit davon! Holt ihn ein.', line: 'Holt euch das Ölkännchen zurück', done: 'Ihr habt das Ölkännchen. Es ist noch genug für eine Tür darin.' },
      ],
      why: 'Drei Kellertüren quietschen so laut, dass jedes Mal das ganze Viertel aufwacht. Brannoc gibt euch Öl mit. Vorher kann er nicht schlafen.',
      mark: { look: 'cellar_door', prompt: 'Scharniere ölen', hold: 1.6 },
      goal: 'Ölt die Kellertüren', found: ['Die erste Tür ist still. Man hört jetzt erst, wie laut ihr atmet.', 'Die zweite hat zum Abschied noch einmal gequietscht. Eine fehlt noch.', 'Alle Türen sind still. Dafür kommt jetzt die Beschwerde der Nachbarn.'],
      then: 'Besiegt die Nachbarn', won: 'Drei Türen, kein Quietschen. Brannoc schläft heute durch.',
    },
    {
      id: 'cellar_beams', kind: 'hunt', by: 'brannoc', name: 'Der Balkendieb', what: 'Kämpfe', sites: ['q_cellar_beams'], foe: 'beam_thief', beats: ['falling', 'bridge', 'duel'],
      acts: [null, { mode: 'wall' }, { mode: 'charge' }],
      why: 'Ein Riese nimmt in den Gängen die Stützbalken mit, einen nach dem anderen. Die Decke hat das schon bemerkt. Haltet ihn auf, bevor sie herunterkommt!',
      goal: 'Findet den Balkendieb', found: ['Er klemmt sich den Balken unter den Arm und stapft davon. Folgt ihm!', 'Er ist mit dem Balken einfach durch die Bretterwand gelaufen. Jetzt sitzt er in seiner Höhle.'],
      won: 'Der Balkendieb stiehlt nichts mehr. Er lag allerdings sehr gut im Weg und stützt jetzt selbst.',
    },
    {
      id: 'cellar_dark', kind: 'dark', by: 'maera', name: 'Wo keine Kerze brennt', what: 'Risse', sites: ['q_cellar_dark'], beats: ['nest', 'falling', 'levers'],
      acts: [
        { look: 'coffin', foe: 'shadeling', call: 'Aus drei Särgen kriechen Schattlinge und pusten jede Kerze aus. Zerschlagt die Särge!', line: 'Zerschlagt die Särge' },
        { call: 'Der Riss zieht an der Decke, und Steine stürzen herab. Bleibt in Bewegung!', line: 'Weicht den Steinen aus' },
        { count: 3, look: 'candle_wall', call: 'Der letzte Riss fürchtet sich vor Kerzen. Zündet immer die an, die gerade glimmt!', line: 'Zündet die glimmende Kerze an', prompt: 'Kerze anzünden' },
      ],
      why: 'Aus drei Rissen kommt so viel Dunkelheit, dass an Maeras alter Kerzenwand alles erloschen ist. Schließt wenigstens einen davon!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und an der Wand geht eine Kerze nach der anderen wieder an. Zwei Risse sind noch offen.', 'Der zweite Riss ist zu. Der letzte liegt gleich neben dem Ausgang, aber dort ist es am dunkelsten.', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Für jeden, der hier unten starb, brennt wieder eine Kerze.',
    },
    {
      id: 'cellar_family', kind: 'bell', by: 'veyra', name: 'Besuch für Familie Lindner', what: 'Verwandte', sites: ['q_cellar_family'], beats: ['clues', 'runner', 'duel'],
      acts: [
        { count: 3, look: 'cellar_door', target: 'cellar_door', call: 'Vier Türen, und hinter einer flüstern zwei Tanten. Vor ihrer Tür ist der Boden ganz ausgetreten: Folgt den Spuren!', line: 'Folgt den Spuren zur richtigen Tür', prompt: 'An der Tür lauschen' },
        { foe: 'tunnel_digger', name: 'Der Hutdieb', look: 'crate', call: 'Ein Gräber rennt mit Großvaters Hutschachtel davon! Ohne den Hut geht Großvater nirgendwohin.', line: 'Holt Großvaters Hut zurück', done: 'Der Hut ist wieder da. Großvater setzt ihn falsch herum auf und ist zufrieden.' },
        { foe: 'wall_listener', name: 'Die Nachbarin von oben', mode: 'fury', call: 'Die Nachbarin von oben beschwert sich über den Lärm, und zwar mit einem Kochtopf! Holt sie weit aus, dann weicht zurück und schlagt danach zu.', done: 'Die Nachbarin ist still. Die Lindners finden, das hätte schon vor hundert Jahren jemand machen sollen.' },
      ],
      why: 'Familie Lindner hat sich im Dunkeln verloren. Reesa hat oben ihre alte Türglocke gefunden, und der folgen sie. Führt sie wieder zusammen!',
      mark: { look: 'candle_wall', prompt: 'An die Hand nehmen', hold: 1.2 },
      goal: 'Führt die Familie zusammen', found: ['Zwei Tanten sind dabei. Sie wollen wissen, warum ihr nicht früher gekommen seid.', 'Der Großvater ist dabei. Er sagt, er kenne eine Abkürzung. Hört nicht auf ihn!', 'Die Familie ist vollzählig und redet durcheinander. Führt sie in ihre gute Stube!'],
      then: 'Führt alle in die gute Stube', won: 'Familie Lindner ist wieder zusammen. Sie streiten schon, wer damals die Tür zugemacht hat.',
    },
    {
      id: 'cellar_bats', kind: 'seals', by: 'talla', name: 'Fledermäuse in den Glocken', what: 'Glocken', sites: ['q_cellar_bats'], beats: ['nest', 'hush', 'levers'],
      acts: [
        { look: 'rubble', foe: 'cave_bat', call: 'In der ersten Glocke ist es voll, also nisten die Fledermäuse auch in drei Schutthaufen daneben. Räumt die Haufen weg!', line: 'Zerschlagt die Haufen mit den Nestern' },
        { call: 'Über der zweiten Glocke bröckelt der Turm. Knirscht es, dann bleibt stehen!', line: 'Bleibt stehen, wenn es knirscht' },
        { count: 3, look: 'bell_rope', call: 'Die dritte Glocke hängt an drei Seilen. Zieht immer an dem, das gerade schwingt, dann schüttelt sie sich leer!', line: 'Zieht am schwingenden Seil', prompt: 'Am Seil ziehen' },
      ],
      why: 'In drei großen Glocken wohnen jetzt Fledermäuse, und so eine Glocke macht nur noch „pff“. Räumt sie frei, damit man sie wieder hört!',
      mark: { look: 'bell_frame', prompt: '' },
      goal: 'Räumt die Glocken frei', found: ['Die erste Glocke ist frei und klingt wieder. Zwei machen noch „pff“.', 'Die zweite klingt auch wieder. Eine fehlt noch.', 'Alle drei Glocken klingen, und zwar alle auf einmal! Das hat der ganze Keller gehört. Lauft in die Halle!'],
      then: 'Lauft in die Halle unter dem Geläut', won: 'Die Glocken läuten wieder. Die Fledermäuse suchen sich etwas Ruhigeres.',
    },
  ],
  // Rückwege: Moos für leise Füße, Luft für die Leute
  back: [
    {
      id: 'cellar_moss', kind: 'salvage', by: 'talla', name: 'Moos unter den Sohlen', what: 'Moossäcke', sites: ['q_cellar_moss'], beats: ['sleepers', 'spores', 'winch'],
      acts: [
        { foe: 'thorn_beast', call: 'Auf dem weichsten Moos schlafen Dornenbestien. Geht langsam, dann schnarchen sie weiter!', line: 'Schleicht zum ersten Moossack' },
        { call: 'Rund um den zweiten Sack wachsen Schlafpilze. Lockt die Gegner hinein und tretet selbst auf keinen!', line: 'Lockt die Gegner in die Schlafpilze' },
        { mode: 'pool', call: 'Der dritte Sack ist in den Tümpel gerutscht. Dreht die Kurbel, dann kommt er wieder hoch!', line: 'Beschützt die Kurbel am Tümpel' },
      ],
      why: 'Auf Moos hört man keinen Schritt. Talla will es allen unter die Schuhe binden, und das weichste wächst im Wald.',
      mark: { look: 'sacks', prompt: 'Moos aufheben', hold: 0.8 },
      goal: 'Holt das Moos', found: ['Der erste Sack ist verladen. Er ist leicht, aber er tropft.', 'Der zweite ist verladen. Darin wohnt ein Frosch, und der bleibt auch.', 'Alle drei Säcke sind verladen! Leider war das jemandes Bett.'],
      then: 'Beschützt den Karren', won: 'Drei Säcke Moos und ein Frosch. Talla schleicht schon durch den Hof und erschreckt Corvin.',
    },
    {
      id: 'cellar_hatches', kind: 'traces', by: 'ysolde', name: 'Frische Luft', what: 'Luken', sites: ['q_cellar_hatches'], beats: ['lure', 'winch', 'clues'],
      acts: [
        { look: 'barrel', call: 'Auf der ersten Luke stehen Fässer mit hundert Jahre altem Schnaps. Lockt die Verlorenen daran vorbei, dann ist die Luke frei!', line: 'Lockt sie zu den Schnapsfässern' },
        { mode: 'still', call: 'Die zweite Luke klemmt seit hundert Jahren. Die alte Kurbel daneben zieht sie los, also dreht sie!', line: 'Beschützt die Kurbel' },
        { count: 3, look: 'cellar_door', call: 'Vier Luken hinter Gretas Laden, aber drei führen nur in den Kohlenkeller. Folgt den Fußspuren!', line: 'Folgt den Spuren zur richtigen Luke', prompt: 'An der Luke rütteln' },
      ],
      why: 'In den Straßen von Valtheris gibt es drei alte Kellerluken. Macht sie auf! Dann bekommen die Leute unten nach hundert Jahren endlich frische Luft.',
      mark: { look: 'cellar_door', prompt: 'Luke aufstemmen', hold: 1.6 },
      goal: 'Stemmt die Kellerluken auf', found: ['Die erste Luke ist offen. Heraus kommt Luft, die älter ist als eure Großeltern.', 'Die zweite ist offen. Unten niest jemand. Eine fehlt noch.', 'Alle Luken sind offen! Der Lärm hat die halbe Straße geweckt.'],
      then: 'Besiegt die Verlorenen', won: 'Durch drei Luken weht frische Luft hinunter. Von unten ruft jemand: „Es zieht!“',
    },
  ],
  wish: {
    from: 1,
    quest: {
      id: 'cellar_locks', kind: 'escort', by: 'brannoc', name: 'Urgroßvaters Schlösser', what: 'Schlösser', sites: ['q_cellar_locks'], beats: ['levers', 'rush', 'winch'],
      acts: [
        { count: 3, look: 'gearwork', call: 'Das erste Schloss hat drei Riegel. Dreht immer den, der gerade leuchtet! Brannoc hält solange die Zeichnung.', line: 'Dreht den leuchtenden Riegel', prompt: 'Riegel drehen' },
        { call: 'Hinter der Tür mit dem zweiten Schloss drängeln sich Leute. Läutet eine Glocke, dann rennen sie dorthin und jeden um, der im Weg steht!', line: 'Läutet, wenn Verlorene vor der Tür stehen' },
        { mode: 'still', call: 'Das dritte Schloss sitzt so tief in der Wand, dass man es herauskurbeln muss. Beschützt die Kurbel!', line: 'Beschützt die Kurbel am Schloss' },
      ],
      why: 'Brannocs Urgroßvater hat dort unten drei Schlösser gebaut. Brannoc will sie nur kurz ansehen, sagt er, und packt den großen Werkzeugkasten ein.',
      mark: { look: 'gearwork', prompt: '', npc: 'brannoc' },
      goal: 'Begleitet Brannoc zu den Schlössern', found: ['Das erste Schloss. Brannoc sagt lange nichts, dann sagt er: „Gut.“', 'Das zweite klemmt ein wenig. Brannoc sagt, das müsse so sein.', 'Das dritte ist das schönste. Brannoc hat etwas im Auge. Staub, sagt er.'],
      talk: ['„Ich flüstere. Das ist mein Flüstern.“', '„Er hat jedes Schloss auf den Namen eines Hundes getauft. Dieses hier heißt Waldi.“', '„Hört ihr das? Kein Quietschen. Nach hundert Jahren. So muss das.“', '„Da vorn steht seine Werkbank. Ich fasse nichts an. Fast nichts.“'],
      then: 'Bringt Brannoc zur alten Werkbank', won: 'Brannoc sitzt an der Werkbank und zeichnet. Er hat gesagt, er komme gleich. Das war vor einer Stunde.',
    },
  },
};
