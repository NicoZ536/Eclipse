/**
 * Die Unterstadt, das Kapitel nach dem Nebelmeer: erst hören, ob dort unten noch jemand ist, dann den Ausrufer zum Schweigen bringen, der alle im Keller hält.
 * Die Leute erkennen ihre alte Essensglocke und den Geruch von Brot wieder. Mit beidem führt man sie bis vor die Tür, die Osric seit hundert Jahren zuhält. Plan: docs/befunde/kapitel-unterstadt.md.
 */
import type { ChapterDef } from './types';

export const undercity: ChapterDef = {
  region: 'undercity', bossLevel: 32,
  stages: [
    {
      level: 31, name: 'Die Weberstraße',
      perk: { icon: 'boots', name: 'Maeras dicke Socken', text: 'In der Unterstadt sind deine Schritte ein Viertel leiser.' },
      story: {
        id: 'cellar_knocks', kind: 'traces', by: 'maera', name: 'Dreimal kurz', what: 'Klopfstellen', sites: ['u_weber', 'u_stollen'],
        why: 'Maera hört nachts ein Klopfen, dreimal kurz, dann Pause. Klopft an drei Stellen zurück, dann wissen wir, ob dort unten noch jemand ist.',
        mark: { look: 'pipes', prompt: 'Dreimal klopfen', hold: 1.2 },
        goal: 'Klopft an die alten Rohre', found: ['Ihr klopft dreimal, und von unten klopft es dreimal zurück!', 'Jetzt klopft es zurück, bevor ihr überhaupt angefangen habt. Und hinter euch schlurft jemand!', 'Hinter der Wand fragt eine Stimme: „Ist es schon Morgen?“ Leider haben das alle anderen auch gehört.'],
        then: 'Besiegt die Lauscher', won: 'Da unten sind Leute, und sie können sprechen. Sagt oben Bescheid!',
      },
    },
    {
      level: 31, name: 'Wenzels Treppe',
      perk: { icon: 'shadow', name: 'Tallas Trick', text: 'Bist du in der Unterstadt still, verlieren dich Gegner doppelt so schnell.' },
      story: {
        id: 'cellar_crier', kind: 'seals', by: 'talla', name: 'Der lauteste Mann der Stadt', what: 'Aushänge', sites: ['u_brunnen', 'u_rats'], chief: true,
        why: 'Wenzel, der Ausrufer, schreit immer noch: „Alle in den Keller!“ Und die Leute gehorchen. Reißt seine Aushänge ab und bringt ihn zum Schweigen.',
        mark: { look: 'banner_torn', prompt: '' },
        goal: 'Reißt Wenzels Aushänge ab', found: ['Der erste Aushang ist ab. „Bleibt im Keller“ stand darauf, dreimal unterstrichen.', 'Der zweite ist ab. Von Weitem hört man Wenzel schon üben.', 'Wenzel ist still, zum ersten Mal seit hundert Jahren! Nur seine Zuhörer sind jetzt sehr wach. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Keiner ruft mehr, dass sie unten bleiben sollen. Man hört die Leute sogar wieder flüstern.',
      },
    },
    {
      level: 32, name: 'Der lange Tisch',
      perk: { icon: 'sp_soulbell', name: 'Gretas Klöppel', text: 'Glocken, die du in der Unterstadt läutest, klingen drei Sekunden länger.' },
      story: {
        id: 'cellar_bell', kind: 'hunt', by: 'ysolde', name: 'Wer hat die Essensglocke?', what: 'Kämpfe', sites: ['u_ring', 'u_stollen'], rooms: ['Der lange Tisch'], foe: 'dinner_ringer',
        why: 'Wenn Greta zum Essen läutete, kamen alle sechzig. Ihrer Glocke würden sie auch heute folgen, aber der Dauerläuter gibt sie nicht mehr her.',
        goal: 'Findet den Dauerläuter', found: ['Er rennt davon und läutet dabei! Leiser kann er offenbar nicht.', 'Er hat sich im Seil verheddert, reißt sich los und läutet weiter!'],
        won: 'Ihr habt Gretas Essensglocke! In der Ferne fragt jemand: „Gibt es schon Essen?“',
      },
    },
    {
      level: 32, name: 'Gretas Backkeller',
      perk: { icon: 'heal', name: 'Gretas Brot', text: 'Stehst du in der Unterstadt still, heilt dich jede Sekunde 1 % deines Lebens.' },
      story: {
        id: 'cellar_oven', kind: 'hold', by: 'maera', name: 'Frisches Brot', what: 'Mehl und Ofen', sites: ['u_weber', 'u_rats'], rooms: ['', '', 'Gretas Backkeller'],
        why: 'Viele schlafen dort unten so fest, dass keine Glocke sie weckt. Aber den Geruch von frischem Brot kennt jeder. Holt Mehl und heizt Gretas Ofen an!',
        mark: { look: 'flour_sacks', prompt: 'Mehl mitnehmen', hold: 1.2 },
        keep: {
          look: 'hearth', fire: true, stock: 'flour_sacks', name: 'Der Ofen', short: 'Ofen', bring: 'Bringt das Mehl zu Gretas Ofen', start: 'Heizt den Ofen an', prompt: 'Ofen anheizen', seen: 'Der Ofen ist an, und er knackt laut. Folgt dem Pfeil, von dort kommen sie!',
          feed: 'Brot nachschieben', fell: 'Der Ofen ist aus. Heizt ihn wieder an!', again: 'Heizt den Ofen wieder an', retry: 'Ofen wieder anheizen', lost: 'Der Ofen ist endgültig aus, und das Mehl ist verbrannt. Der Auftrag ist gescheitert.', boon: 'Das erste Brot ist fertig',
        },
        goal: 'Holt das Mehl', found: ['Der erste Sack liegt genau dort, wo Maera ihn durch die Luke geworfen hat. Er ist nur ein bisschen geplatzt.', 'Der zweite Sack ist heil. Jetzt zum Ofen damit!', 'Es riecht nach Brot, im ganzen Keller!'],
        then: 'Haltet den Ofen heiß', won: 'Überall gehen leise Türen auf. Eine Frau sagt: „Das ist mein Rezept.“',
      },
    },
    {
      level: 32, name: 'Der Weg zur großen Tür',
      perk: { icon: 'dodge', name: 'Der Mantel der Weberinnen', text: 'Weichst du in der Unterstadt aus, hört man das nur halb so weit.' },
      story: {
        id: 'cellar_walk', kind: 'bell', by: 'veyra', name: 'Alle an die Hand', what: 'Gruppen', sites: ['u_brunnen', 'u_graeber'], rooms: ['', 'Schlafkeller der Weberfamilien'],
        why: 'Die Leute sind wach, aber sie sehen nichts. Gretas Glocke folgen sie. Holt alle ab und führt sie bis vor die große Kellertür.',
        mark: { look: 'candle_wall', prompt: 'An die Hand nehmen', hold: 1.2 },
        goal: 'Führt die Leute mit der Glocke', found: ['Die Ersten sind dabei. Sie halten sich an den Händen wie auf einem Schulausflug.', 'Noch mehr sind dabei! Einer fragt, ob er noch schnell seinen Hut holen darf.', 'Alle sind da! Jetzt führt sie zum Portal, leise schaffen sie es leider nicht.'],
        then: 'Führt alle zum Portal', won: 'Alle stehen vor der großen Kellertür und warten. Darin haben sie Übung.',
      },
    },
  ],
  boss: {
    id: 'cellar_osric', kind: 'boss', by: 'ysolde', name: 'Osric, der Ratsherr', what: 'Boss', sites: ['u_osric_1', 'u_osric_2', 'u_osric_3'],
    why: 'Sechzig Leute stehen vor der Tür, und Osric hält sie zu, weil er sich vor ihrer Rache fürchtet. Dabei wollen sie nur nach Hause.',
    goal: 'Geht zu Osric an die große Kellertür', found: [], won: 'Die Kellertür ist offen!',
  },
  pool: [
    {
      id: 'cellar_seekers', kind: 'free', by: 'corvin', name: 'Dreimal dieselbe Karte', what: 'Schatzsucher', sites: ['u_ring', 'u_graeber', 'u_brunnen'],
      why: 'Corvin hat drei Schatzsuchern dieselbe Karte verkauft. Jetzt sitzen alle drei dort unten in Käfigen, und er hat ein kleines schlechtes Gewissen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Schatzsucher', found: ['Der erste ist frei. Er zeigt euch stolz seine Karte. Sie steht auf dem Kopf.', 'Der zweite ist frei. „Moment“, sagt der erste, „so eine Karte habe ich auch!“', 'Alle drei sind frei und reden nur noch über Corvin. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Schatzsucher zurück', won: 'Die Schatzsucher sind oben. Corvin hat sich vorsichtshalber hinter seinem Stand versteckt.',
    },
    {
      id: 'cellar_files', kind: 'salvage', by: 'ysolde', name: 'Akten, Akten, Akten', what: 'Aktenkisten', sites: ['u_rats', 'u_weber', 'u_graeber'], rooms: ['Kleiner Ratssaal'],
      why: 'Der Rat hat alles aufgeschrieben, sogar, wer wie viele Kekse gegessen hat. Vielleicht steht in den drei Aktenkisten auch, wer unten geblieben ist.',
      mark: { look: 'crate', prompt: 'Akten aufheben', hold: 0.8 },
      goal: 'Bringt die Akten zum Karren', found: ['Die erste Kiste ist verladen. Es ist die mit den Keksen.', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Akten sind verladen! Und jemand möchte sie nicht hergeben.'],
      then: 'Verteidigt den Karren', won: 'Ysolde hat ihre Akten. Man hört sie bis in den Hof hinaus blättern.',
    },
    {
      id: 'cellar_hinges', kind: 'traces', by: 'brannoc', name: 'Drei Türen quietschen', what: 'Türen', sites: ['u_stollen', 'u_ring', 'u_weber'], rooms: ['Gasse unter der Weberstraße'],
      why: 'Drei Kellertüren quietschen so laut, dass jedes Mal das ganze Viertel aufwacht. Brannoc gibt euch Öl mit. Vorher kann er nicht schlafen.',
      mark: { look: 'cellar_door', prompt: 'Scharniere ölen', hold: 1.6 },
      goal: 'Ölt die Kellertüren', found: ['Die erste Tür ist still. Man hört jetzt erst, wie laut ihr atmet.', 'Die zweite hat zum Abschied noch einmal gequietscht. Das hat jemand gehört!', 'Alle Türen sind still. Dafür kommt jetzt die Beschwerde der Nachbarn.'],
      then: 'Besiegt die Nachbarn', won: 'Drei Türen, kein Quietschen. Brannoc schläft heute durch.',
    },
    {
      id: 'cellar_beams', kind: 'hunt', by: 'brannoc', name: 'Der Balkendieb', what: 'Kämpfe', sites: ['u_graeber', 'u_brunnen', 'u_stollen'], foe: 'beam_thief',
      why: 'Ein Riese nimmt in den Gängen die Stützbalken mit, einen nach dem anderen. Die Decke hat das schon bemerkt. Haltet ihn auf, bevor sie herunterkommt!',
      goal: 'Findet den Balkendieb', found: ['Er klemmt sich den Balken unter den Arm und stapft davon. Folgt ihm, aber nicht unter der Decke!', 'Er ist mit dem Balken in der Tür hängen geblieben. Jetzt hat er die Tür auch noch dabei!'],
      won: 'Der Balkendieb stiehlt nichts mehr. Er lag allerdings sehr gut im Weg und stützt jetzt selbst.',
    },
    {
      id: 'cellar_dark', kind: 'dark', by: 'maera', name: 'Dunkler als dunkel', what: 'Risse', sites: ['u_brunnen', 'u_ring', 'u_rats'],
      why: 'Aus drei Rissen kommt so viel Dunkelheit, dass sich dort unten sogar die Blinden verlaufen. Schließt wenigstens einen davon!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Hinter dem letzten wird es richtig gefährlich!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Es ist jetzt wieder ganz normal dunkel.',
    },
    {
      id: 'cellar_family', kind: 'bell', by: 'veyra', name: 'Besuch für Familie Lindner', what: 'Verwandte', sites: ['u_weber', 'u_stollen', 'u_ring'], rooms: ['Gasse unter der Weberstraße'],
      why: 'Familie Lindner hat sich im Dunkeln verloren. Reesa hat oben ihre alte Türglocke gefunden, und der folgen sie. Führt sie wieder zusammen!',
      mark: { look: 'candle_wall', prompt: 'An die Hand nehmen', hold: 1.2 },
      goal: 'Führt die Familie zusammen', found: ['Zwei Tanten sind dabei. Sie wollen wissen, warum ihr nicht früher gekommen seid.', 'Der Großvater ist dabei. Er sagt, er kenne eine Abkürzung. Hört nicht auf ihn!', 'Die Familie ist vollzählig und redet durcheinander. Bringt sie zum Portal!'],
      then: 'Führt alle zum Portal', won: 'Familie Lindner ist wieder zusammen. Sie streiten schon, wer damals die Tür zugemacht hat.',
    },
    {
      id: 'cellar_bats', kind: 'seals', by: 'talla', name: 'Fledermäuse in den Glocken', what: 'Glocken', sites: ['u_rats', 'u_graeber', 'u_weber'], rooms: ['Glockenkeller'],
      why: 'In drei großen Glocken wohnen jetzt Fledermäuse, und so eine Glocke macht nur noch „pff“. Räumt sie frei, damit man sie wieder hört!',
      mark: { look: 'bell_frame', prompt: '' },
      goal: 'Räumt die Glocken frei', found: ['Die erste Glocke ist frei und klingt wieder. Zwei machen noch „pff“.', 'Die zweite klingt auch wieder. Eine fehlt noch.', 'Alle drei Glocken klingen, und zwar alle auf einmal! Das war vielleicht keine gute Idee. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Die Glocken läuten wieder. Die Fledermäuse suchen sich etwas Ruhigeres.',
    },
  ],
  back: [
    {
      id: 'cellar_moss', kind: 'salvage', by: 'talla', name: 'Moos unter den Sohlen', what: 'Moossäcke', sites: ['w_moor', 'w_hang', 'w_bach'],
      why: 'Auf Moos hört man keinen Schritt. Talla will es allen unter die Schuhe binden, und das weichste wächst im Wald.',
      mark: { look: 'sacks', prompt: 'Moos aufheben', hold: 0.8 },
      goal: 'Bringt das Moos zum Karren', found: ['Der erste Sack ist verladen. Er ist leicht, aber er tropft.', 'Der zweite ist verladen. Darin wohnt ein Frosch, und der bleibt auch.', 'Alle drei Säcke sind verladen! Leider war das jemandes Bett.'],
      then: 'Verteidigt den Karren', won: 'Drei Säcke Moos und ein Frosch. Talla schleicht schon durch den Hof und erschreckt Corvin.',
    },
    {
      id: 'cellar_hatches', kind: 'traces', by: 'ysolde', name: 'Frische Luft', what: 'Luken', sites: ['v_gassen', 'v_mauer', 'v_garten'],
      why: 'In den Straßen von Valtheris gibt es drei alte Kellerluken. Macht ihr sie auf, bekommen die Leute unten nach hundert Jahren endlich frische Luft.',
      mark: { look: 'cellar_door', prompt: 'Luke aufstemmen', hold: 1.6 },
      goal: 'Stemmt die Kellerluken auf', found: ['Die erste Luke ist offen. Heraus kommt Luft, die älter ist als eure Großeltern.', 'Die zweite ist offen. Unten niest jemand. Aber hinter euch knurrt auch jemand!', 'Alle Luken sind offen! Der Lärm hat die halbe Straße geweckt.'],
      then: 'Besiegt die Verlorenen', won: 'Durch drei Luken weht frische Luft hinunter. Von unten ruft jemand: „Es zieht!“',
    },
  ],
  wish: {
    from: 1,
    quest: {
      id: 'cellar_locks', kind: 'escort', by: 'brannoc', name: 'Urgroßvaters Schlösser', what: 'Schlösser', sites: ['u_ring', 'u_rats', 'u_stollen'], rooms: ['Riegelkammer am Schwungrad'],
      why: 'Brannocs Urgroßvater hat dort unten drei Schlösser gebaut. Brannoc will sie nur kurz ansehen, sagt er, und packt den großen Werkzeugkasten ein.',
      mark: { look: 'cellar_door', prompt: '', npc: 'brannoc' },
      goal: 'Begleitet Brannoc zu den Schlössern', found: ['Das erste Schloss. Brannoc sagt lange nichts, dann sagt er: „Gut.“', 'Das zweite klemmt ein wenig. Brannoc sagt, das müsse so sein.', 'Das dritte ist das schönste. Brannoc hat etwas im Auge. Staub, sagt er.'],
      then: 'Bringt Brannoc zurück', won: 'Brannoc ist wieder oben. Er zeichnet schon seit einer Stunde, und niemand darf gucken.',
    },
  },
};
