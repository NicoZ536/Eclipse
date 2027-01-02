/**
 * Kapitel der Wüste am Leuchtturm (Etappe 4), nach dem Jagdbrett. Erst Kasimirs Spur, dann die Leute, die ihm helfen müssen, dann Licht, um sein Lager zu finden. Danach ist er selbst dran.
 * Zuletzt bringen die Helden Nesrin zurück, was er gestohlen hat. Sie sieht Fremde mit ihren Lampen und hält sie für Diebe.
 * Jeder Auftrag spielt mit Licht und Schatten: Räume in gen/regions/lightsands_orte1–4, Höhepunkte in quests/moments/lightsands. Belohnung je Etappe: `perk`, Wirkung in sim/world/sands.
 * Bericht: docs/befunde/kapitel-wueste.md
 */
import type { ChapterDef } from './types';

export const lightsands: ChapterDef = {
  region: 'lightsands', bossLevel: 29,
  stages: [
    {
      level: 28, name: 'Kasimirs Spur', perk: { name: 'Der Wasserschlauch', text: 'In der Wüste hast du ab jetzt immer einen Trank mehr dabei.', icon: 'potion' },
      story: {
        id: 'sands_trail', kind: 'traces', by: 'guest_lodge', name: 'Kasimirs Spur', what: 'Lagerplätze', sites: ['q_sands_trail'], beats: ['sleepers', 'shade', 'runner'],
        acts: [
          { foe: 'dune_walker', call: 'Kasimirs Wachen schlafen neben ihrem Suppentopf. Geht langsam, dann bleibt das so!', line: 'Schleicht in das Lager' },
          { call: 'Der Strahl bleibt über diesem Lager stehen! Nur im Schatten des alten Segels ist es kühl. Er wandert, also geht mit.', line: 'Bleibt im wandernden Schatten' },
          { foe: 'dune_walker', name: 'Kasimirs Schreiber', look: 'book_pile', call: 'Kasimirs Schreiber packt seine Papiere und rennt davon! Holt ihn ein.', line: 'Holt den Schreiber ein', done: 'Ihr habt seine Papiere. Jetzt könnt ihr das Lager in Ruhe durchsuchen.' },
        ],
        why: 'Kasimir will das Licht aus dem Leuchtturm stehlen. Durchsucht seine alten Lagerplätze, dann wissen wir, wie er das anstellen will.',
        mark: { look: 'crate', prompt: 'Lager durchsuchen', hold: 1.6 },
        goal: 'Durchsucht Kasimirs Lager', found: ['Hier haben dreißig Leute geschlafen. Alle Lampen aus der Gegend haben sie mitgenommen.', 'Ein Zettel: „Finger weg vom Glas! Kasimir braucht jedes Stück.“', 'Eine Liste mit allen Lampenmachern der Wüste! Und Kasimirs Soldaten haben euch gesehen.'],
        then: 'Besiegt Kasimirs Soldaten', won: 'Kasimir braucht Lampenmacher. Nur sie können Gläser schleifen, in die Sonnenlicht hineinpasst.',
      },
    },
    {
      level: 28, name: 'Die Lampenmacher', perk: { name: 'Die Kopftücher', text: 'In der Wüste wird dir ab jetzt ein Viertel langsamer heiß.', icon: 'heat' },
      story: {
        id: 'sands_lampers', kind: 'free', by: 'veyra', name: 'Die Lampenmacher', what: 'Lampenmacher', sites: ['q_sands_lampers'], beats: ['winch', 'levers', 'duel'],
        acts: [
          { mode: 'lower', call: 'Der erste Käfig hängt am Kran über dem Hof. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
          { count: 3, look: 'fire_bowl', mode: 'douse', call: 'Rund um den zweiten Käfig glüht Kohle in drei Schalen. Löscht immer die, die gerade leuchtet!', line: 'Löscht die leuchtende Schale', prompt: 'Glut löschen' },
          { foe: 'sol_shield', name: 'Der Aufseher', mode: 'guard', call: 'Der Aufseher zählt jedes Glas und hat den Schlüssel. Hinter seinem Schild trefft ihr kaum. Wartet, bis der Schein erlischt!', done: 'Der Aufseher ist besiegt, und an seinem Gürtel hängt der Schlüssel.' },
        ],
        why: 'Kasimir hat drei Lampenmacher eingesperrt. Sie sollen ihm Gläser für das Sonnenlicht schleifen. Holt sie raus, bevor sie fertig sind.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Lampenmacher', found: ['Einer ist frei. Er hat mit Absicht ganz langsam geschliffen.', 'Zwei sind frei. Der zweite hat Kasimir nur Fensterglas gegeben.', 'Alle drei sind frei, und jeder nimmt seine Lampe mit. Auf zum Ausgang!'],
        then: 'Bringt die Lampenmacher hinaus', won: 'Die Lampenmacher sagen: „Kasimirs Lager liegt im Dunkeln. Ohne Licht lauft ihr daran vorbei.“',
      },
    },
    {
      level: 28, name: 'Die drei großen Spiegel', perk: { name: 'Geölte Kurbeln', text: 'Holst du mit der Kurbel das Turmlicht, bleibt es 13 statt 9 Sekunden.', icon: 'lever' },
      story: {
        id: 'sands_mirrors', kind: 'light', by: 'ysolde', name: 'Die drei großen Spiegel', what: 'Spiegel', sites: ['q_sands_mirrors'], beats: ['winch', 'duel', 'relay'],
        acts: [
          { call: 'Die Kurbel am ersten Spiegel klemmt, weil sie hundert Jahre niemand gedreht hat. Dreht sie und haltet die Verlorenen fern!', line: 'Beschützt die Kurbel, der Spiegel füllt sich' },
          { foe: 'mirror_bearer', name: 'Der Spiegeldieb', mode: 'fury', call: 'Der Spiegeldieb stellt sich vor den Spiegel und fängt das Licht selbst! Holt er weit aus, dann weicht zurück und schlagt danach zu.', done: 'Der Spiegeldieb ist weg. Jetzt kommt das Licht an!' },
          { call: 'Eine Mauer verdeckt den letzten Spiegel. Lenkt das Turmlicht über zwei kleine Spiegel zu ihm!', line: 'Lenkt das Licht zum großen Spiegel' },
        ],
        why: 'Kasimirs Lager liegt so dunkel, dass es niemand findet. Füllt drei alte Spiegel mit Turmlicht, dann wird es dort hell.',
        mark: { look: 'blind_mirror', prompt: '', lit: true },
        goal: 'Füllt die Spiegel mit Turmlicht', found: ['Der erste Spiegel leuchtet! Zwei sind noch dunkel.', 'Zwei leuchten. Hinter den Dünen steht etwas mit Fahnen. Einer fehlt noch.', 'Alle drei Spiegel leuchten!'],
        then: 'Besiegt Kasimirs Späher', won: 'Jetzt seht ihr es: Zelte, Fahnen und sehr viele gestohlene Lampen. Das ist Kasimirs Lager!',
      },
    },
    {
      level: 29, name: 'Der letzte Hauptmann', perk: { name: 'Kasimirs Handbuch', text: 'In der Wüste erleiden geblendete Gegner von dir 40 statt 30 % mehr Schaden.', icon: 'book' },
      story: {
        id: 'sands_marshal', kind: 'seals', chief: true, by: 'guest_lodge', name: 'Der letzte Hauptmann', what: 'Fahnen', sites: ['q_sands_marshal'], beats: ['lure', 'bridge', 'guard'],
        acts: [
          { look: 'urn', call: 'Am ersten Wachposten stehen Krüge voll Lampenöl. Lockt die Soldaten daran vorbei!', line: 'Lockt die Soldaten zu den Ölkrügen' },
          { mode: 'portcullis', call: 'Hinter dem zweiten Wachposten ist ein Gitter. Löst die Kette und haltet durch, bis es aufgeht!', line: 'Löst die Kette am Gitter', prompt: 'Kette lösen' },
          null,
        ],
        why: 'Kasimir hat Jorid damals einsperren lassen, und er trägt das zwölfte Kettenglied. Besiegt ihn, dann schmiedet niemand mehr eine neue Kette.',
        how: 'Holt Kasimirs Fahnen herunter: zwei an den Wachposten, die letzte in seinem Feldlager. Dreht dort das Turmlicht auf ihn: So viel Licht hält sein Glas nicht aus.',
        mark: { look: 'banner', prompt: '' },
        goal: 'Holt Kasimirs Fahnen herunter', found: ['Die erste Fahne ist unten. Im Topf am Wachposten ist noch warmer Eintopf.', 'Die zweite Fahne ist unten, und das Gitter ist offen. Jetzt steht niemand mehr zwischen euch und Kasimir!', 'Kasimirs letzte Fahne ist unten.'],
        won: 'Kasimir ist besiegt, und das zwölfte Glied gehört euch. Es gibt keinen Hauptmann mehr.',
      },
    },
    {
      level: 29, name: 'Nesrins Lampen', perk: { name: 'Tariks Fächer', text: 'Im Schatten kühlst du in der Wüste doppelt so schnell ab.', icon: 'shaded' },
      story: {
        id: 'sands_lamps', kind: 'salvage', by: 'veyra', name: 'Nesrins Lampen', what: 'Lampen', sites: ['q_sands_lamps'], beats: ['nest', 'clues', 'shade'],
        acts: [
          { look: 'dead_palm', foe: 'lamp_moth', call: 'In drei toten Palmen sitzen Lichtmotten und trinken Nesrins Lampe leer. Fällt die Palmen!', line: 'Fällt die Palmen der Motten' },
          { count: 3, look: 'brass_lamp', call: 'Vier Lampen, aber drei davon sind leere Beute aus den Dörfern. Zu Nesrins Lampe führen frische Stiefelspuren!', line: 'Folgt den Spuren zu Nesrins Lampe', prompt: 'Lampe ansehen' },
          { call: 'Die letzte Lampe steht mitten im Strahl. Geht im Schatten des Segels zu ihr, sonst verbrennt ihr euch!', line: 'Holt die Lampe im wandernden Schatten' },
        ],
        why: 'Kasimir hat Nesrin, der Lichtwärterin, drei Lampen gestohlen. Bringt sie ihr zurück! Vielleicht hört sie uns dann endlich zu.',
        mark: { look: 'brass_lamp', prompt: 'Lampe aufheben', hold: 0.8 },
        goal: 'Holt Nesrins Lampen', found: ['Die erste Lampe steht auf dem Karren. Sie brennt sogar noch! In ihrem Licht sehen Verlorene nichts.', 'Die zweite ist auch da, und der helle Kreis um den Karren wird größer. Eine fehlt noch.', 'Alle drei leuchten auf dem Karren! Aber Kasimirs Leute wollen sie behalten.'],
        then: 'Bringt den Karren zum Turm', won: 'Ihr stellt die Lampen vor den Turm. Oben geht ein Fenster auf, und jemand ruft: „Diebe!“',
      },
    },
  ],
  boss: {
    id: 'sands_nesrin', kind: 'boss', by: 'ysolde', name: 'Nesrin, die Lichtwärterin', what: 'Boss', sites: ['q_sands_nesrin'],
    why: 'Nesrin hält euch für Lichtdiebe. Haltet durch, bis sie euch glaubt! Nur sie weiß, wie Karhaz die Sonne festgebunden hat.',
    how: 'Nesrin verfolgt euch mit dem Strahl: Lauft von Stein zu Stein bis zum Turm. Dort könnt ihr zwei Spiegel auf sie drehen, dann sieht sie nichts mehr.',
    goal: 'Geht zu Nesrin an den Leuchtturm', found: [], won: 'Nesrin glaubt euch!',
  },
  pool: [
    {
      id: 'sands_village', kind: 'light', by: 'maera', name: 'Licht für sieben Dörfer', what: 'Spiegel', sites: ['q_sands_village'], beats: ['guard', 'clues', 'nest'],
      acts: [
        null,
        { count: 3, look: 'blind_mirror', trace: 'small', call: 'Vier Spiegel stehen auf dem Dorfplatz, aber drei sind blind. Zum guten führen kleine Fußspuren. Hier hat sich jemand gern angeschaut!', line: 'Folgt den kleinen Fußspuren', prompt: 'Spiegel ansehen' },
        { look: 'well', foe: 'shadeling', call: 'Aus drei alten Brunnen kriechen Schattlinge und stellen sich ins Licht. Schüttet die Brunnen zu!', line: 'Zerschlagt die Brunnen' },
      ],
      why: 'Die Seelen aus sieben Dörfern irren im Dunkeln herum. Maera bittet euch: Füllt drei Spiegel mit Licht, dann finden sie nach Hause.',
      mark: { look: 'blind_mirror', prompt: '', lit: true },
      goal: 'Füllt die Spiegel mit Turmlicht', found: ['Der erste Spiegel leuchtet. Irgendwo lacht ein Kind.', 'Zwei leuchten. Man hört Schritte im Sand, und sie klingen nicht böse.', 'Alle drei Spiegel leuchten!'],
      then: 'Haltet den Dorfplatz', won: 'Die Seelen haben den Weg gefunden. Maera hat heute Nacht viel Besuch.',
    },
    {
      id: 'sands_polish', kind: 'escort', by: 'veyra', name: 'Tarik putzt Spiegel', what: 'Spiegel', sites: ['q_sands_polish'], beats: ['winch', 'shade', 'lure'],
      acts: [
        { call: 'Der erste Spiegel steckt tief im Sand. Dreht die Kurbel, dann kommt er hoch!', line: 'Beschützt die Kurbel' },
        { call: 'Am zweiten Spiegel bleibt der Strahl stehen. Tarik schwitzt schon! Bleibt im Schatten des Segels.', line: 'Bleibt im wandernden Schatten' },
        { look: 'urn', call: 'Neben dem letzten Spiegel stehen Krüge mit Putzöl, und das brennt gut. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Ölkrügen' },
      ],
      why: 'Tarik, der Lampenmacher, will drei Spiegel putzen, die hundert Jahre lang keiner geputzt hat. Passt auf ihn auf! Er schaut dabei nie hoch.',
      mark: { look: 'blind_mirror', prompt: '', lit: true, npc: 'tarik' },
      goal: 'Begleitet Tarik zu den Spiegeln', found: ['Der erste Spiegel glänzt und wirft das Licht weit voraus. Tarik hat sich darin gekämmt.', 'Der zweite glänzt auch. Einer fehlt noch.', 'Alle drei glänzen! Tarik möchte jetzt nach Hause, und zwar zügig.'],
      talk: ['„Ein guter Lappen ist wichtiger als ein gutes Schwert. Sagt das bitte nicht Brannoc.“', '„Hundert Jahre Sand! Ich habe schon Schlimmeres gesehen. Die Fenster von Nesrin zum Beispiel.“', '„Habt ihr das gehört? Ach, das war mein Magen.“', '„Wenn die Wüste wieder hell ist, putze ich nur noch, wenn mir danach ist. Also jeden Tag.“'],
      then: 'Bringt Tarik nach Hause', won: 'Tarik ist wieder in seinem Zelt. Seinen Lappen hat er unterwegs verloren, sonst nichts.',
    },
    {
      id: 'sands_well', kind: 'hold', by: 'talla', name: 'Wasser für die Reisenden', what: 'Seil, Eimer und Brunnen', sites: ['q_sands_well'], beats: ['runner', 'sleepers', 'guard'],
      acts: [
        { foe: 'sand_jackal', name: 'Der Seilschakal', look: 'nets', call: 'Ein Schakal hat das Brunnenseil im Maul und rennt damit davon! Holt ihn ein.', line: 'Holt euch das Seil zurück', done: 'Ihr habt das Seil. Es ist nur ein bisschen angekaut.' },
        { foe: 'dune_walker', call: 'Um den Eimer herum schlafen durstige Verlorene. Geht langsam, dann träumen sie weiter vom Wasser.', line: 'Schleicht zum Eimer' },
        null,
      ],
      why: 'Drei Familien ziehen heute durch die Wüste und haben kein Wasser mehr. Macht den alten Brunnen auf und haltet ihn, bis alle getrunken haben.',
      mark: { look: 'crate', prompt: 'Kiste mitnehmen', hold: 1.2 },
      keep: {
        buried: true, look: 'well', stock: 'urn', name: 'Der Brunnen', short: 'Brunnen', bring: 'Bringt Seil und Eimer zum Brunnen', start: 'Öffnet den Brunnen', prompt: 'Brunnen öffnen', seen: 'Die Verlorenen haben auch Durst! Folgt dem Pfeil, von dort kommen sie.',
        feed: 'Winde reparieren', fell: 'Die Winde ist gebrochen. Öffnet den Brunnen wieder!', again: 'Öffnet den Brunnen wieder', retry: 'Brunnen wieder öffnen', lost: 'Der Brunnen ist eingestürzt. Der Auftrag ist gescheitert.', boon: 'Kaltes Wasser für alle',
      },
      goal: 'Holt Seil und Eimer', found: ['Das Seil habt ihr. Der Eimer fehlt noch.', 'Der Eimer hat nur ein kleines Loch. Bringt alles zum Brunnen!', 'Alle haben getrunken.'],
      then: 'Verteidigt den Brunnen', won: 'Alle Familien haben Wasser. Ein kleines Mädchen hat euch den Eimer bemalt.',
    },
    {
      id: 'sands_chains', kind: 'seals', by: 'brannoc', name: 'Reste der Kette', what: 'Kettenstücke', sites: ['q_sands_chains'], beats: ['relay', 'nest', 'quench'],
      acts: [
        { call: 'Das erste Kettenstück ist für jede Waffe zu dick. Lenkt das Turmlicht darauf, bis es bricht!', line: 'Lenkt das Licht auf das Kettenstück' },
        { look: 'coffin', foe: 'shadeling', call: 'Neben dem zweiten Stück stehen drei Särge, und aus jedem kriechen Schattlinge. Zerschlagt sie!', line: 'Zerschlagt die Särge' },
        { call: 'Das letzte Stück lag im Strahl und glüht. Gießt Wasser darauf, dann wird es spröde!', line: 'Kühlt das Kettenstück ab' },
      ],
      why: 'Drei Stücke der alten Kette halten hier die Nacht fest. Zerschlagt sie, sagt Brannoc. Dann wird es irgendwann auch in der Wüste wieder Morgen.',
      mark: { look: 'sun_link', prompt: '' },
      goal: 'Zerschlagt die Kettenstücke', found: ['Das erste Stück ist kaputt. Zwei sind noch ganz.', 'Zwei sind kaputt. Eines ist noch ganz.', 'Alle drei sind kaputt! Das hat die halbe Wüste gehört. Lauft zum Stadttor, der Strahl deckt euch den Rücken!'],
      then: 'Lauft zum Stadttor', won: 'Am Himmel über der Wüste sieht man jetzt drei Sterne mehr.',
    },
    {
      id: 'sands_moth', kind: 'hunt', track: 'drops', by: 'guest_lodge', name: 'Der Lampenfresser', what: 'Kämpfe', sites: ['q_sands_moth'], foe: 'lamp_eater', beats: ['lure', 'clues', 'duel'],
      acts: [{ look: 'urn' }, null, { mode: 'charge' }],
      why: 'Eine riesige Motte trinkt jede Nacht die Lampen am Weg leer, und die Leute verlaufen sich. Jorid nennt sie den Lampenfresser.',
      goal: 'Findet den Lampenfresser', found: ['Er flattert davon! Folgt der Spur aus Lampenöl.', 'Er flattert noch einmal davon, aber schon viel tiefer als vorhin.'],
      won: 'Der Lampenfresser ist besiegt. Heute Nacht brennen alle Lampen bis zum Morgen.',
    },
    {
      id: 'sands_traders', kind: 'free', by: 'veyra', name: 'Die Händler ohne Lampe', what: 'Händler', sites: ['q_sands_traders'], beats: ['clues', 'bridge', 'sleepers'],
      acts: [
        { count: 3, look: 'cage', call: 'Vier Käfige, aber nur in einem zählt jemand laut sein Geld. Fußspuren führen euch hin!', line: 'Folgt den Fußspuren zum richtigen Käfig', prompt: 'In den Käfig sehen' },
        { mode: 'trunk', look: 'mooring', call: 'Ein umgestürzter Mast versperrt den Hafen. Löst das Seil und haltet durch, bis er zur Seite rollt!', line: 'Löst das Seil am Mast', prompt: 'Seil lösen' },
        { foe: 'dune_walker', call: 'Vor dem letzten Käfig schlafen die Wachen. Der Händler schnarcht auch, und zwar lauter. Geht langsam!', line: 'Schleicht zum letzten Käfig' },
      ],
      why: 'Drei Händler sind ohne Lampe in die Wüste gezogen, weil ihnen die Lampe zu teuer war. Jetzt sitzen sie in Käfigen. Holt sie bitte trotzdem.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Händler', found: ['Der erste Händler ist frei. Er fragt, was die Rettung kostet.', 'Zwei sind frei. Sie streiten, wer schuld ist. Einer fehlt noch.', 'Alle drei sind frei! Vorn an der Mole liegt ihr Boot. Dort geht es hinaus.'],
      then: 'Bringt die Händler zur Mole', won: 'Alle Händler sind in Sicherheit. Corvin hat jedem eine Lampe verkauft.',
    },
    {
      id: 'sands_dark', kind: 'dark', by: 'talla', name: 'Dunkler als dunkel', what: 'Risse', sites: ['q_sands_dark'], beats: ['nest', 'falling', 'clues'],
      acts: [
        { look: 'skull_pile', foe: 'shadeling', call: 'In diese Senke fällt kein Licht, und aus drei Knochenhaufen kriechen Schattlinge. Zerschlagt sie!', line: 'Zerschlagt die Knochenhaufen' },
        { call: 'Vom Rand der Senke rutschen Felsen herunter! Bleibt in Bewegung und lockt die Verlorenen darunter.', line: 'Weicht den Felsen aus' },
        { count: 3, call: 'Vier schwarze Löcher, aber drei davon sind nur Schatten. Zum echten Riss führt eine Spur!', line: 'Folgt der Spur zum echten Riss', prompt: 'Riss ansehen' },
      ],
      why: 'In der Wüste sind drei Risse offen, und mit jeder Minute kommt etwas Stärkeres heraus. Talla rät: Einen schließen und dann nichts wie weg!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und zum ersten Mal fällt der Strahl in die Senke. Zwei sind noch offen.', 'Der zweite Riss ist zu. Talla wäre jetzt schon zu Hause!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Es ist jetzt nur noch normal dunkel.',
    },
  ],
  // Rückwege: Was man für Spiegel und Kurbeln braucht, liegt in alten Gebieten
  back: [
    {
      id: 'sands_polishing', kind: 'traces', by: 'ysolde', name: 'Pulver für blinde Spiegel', what: 'Muschelbänke', sites: ['q_sands_polishing'], beats: ['flood', 'whirl', 'clues'],
      acts: [
        { call: 'Hier steigt das Wasser im Takt. Rettet euch auf die hellen Podeste, dann holt ihr die Muscheln trocken.', line: 'Übersteht die Flut' },
        { call: 'An der zweiten Bank dreht sich ein Strudel. Stoßt die Ertrunkenen hinein!', line: 'Stoßt die Ertrunkenen in den Strudel' },
        { count: 3, look: 'shells', trace: 'crab', call: 'Vier Muschelbänke, drei davon hat schon jemand leer gegessen. Zur vollen führen Krebsspuren!', line: 'Folgt den Spuren zur vollen Bank', prompt: 'Muscheln ansehen' },
      ],
      why: 'Hundert Jahre alte Spiegel werden nur mit Muschelpulver wieder blank, steht in Ysoldes Buch. Die besten Muscheln liegen im Heiligtum.',
      mark: { look: 'shells', prompt: 'Muscheln sammeln', hold: 1.6 },
      goal: 'Sammelt Muscheln', found: ['Der erste Beutel ist voll. Zwei fehlen noch.', 'Der zweite Beutel ist voll. Etwas darin bewegt sich noch. Einer fehlt.', 'Alle Beutel sind voll! Die Ertrunkenen finden, das sind ihre Muscheln.'],
      then: 'Verteidigt die Beutel', won: 'Das Pulver reicht für alle Spiegel in der Wüste und für Ysoldes Lesebrille.',
    },
    {
      id: 'sands_handles', kind: 'salvage', by: 'brannoc', name: 'Griffe für die Kurbeln', what: 'Holzbündel', sites: ['q_sands_handles'], beats: ['swarm', 'winch', 'lure'],
      acts: [
        { call: 'Das trockenste Holz liegt neben den Bienenkörben. Stoßt die Körbe um, wenn Verlorene davorstehen!', line: 'Hetzt die Bienen auf die Verlorenen' },
        { call: 'Das zweite Bündel liegt unten in der Sägegrube. Dreht die Kurbel, dann kommt es hoch!', line: 'Beschützt die Kurbel' },
        { look: 'barrel', call: 'Vor der Hütte des Drechslers stehen Fässer mit Holzlack, und Lack brennt gut. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Lackfässern' },
      ],
      why: 'Drei Kurbeln in der Wüste haben keinen Griff mehr. Brannoc schnitzt neue, aber dafür braucht er trockenes Holz aus dem Wald.',
      mark: { look: 'firewood', prompt: 'Holz aufheben', hold: 0.8 },
      goal: 'Holt trockenes Holz', found: ['Das erste Bündel liegt auf dem Karren. Es riecht nach Harz.', 'Das zweite ist auch da. Eines fehlt noch.', 'Alle drei sind verladen! Aber der Wald gibt nichts gern her.'],
      then: 'Beschützt das Holz', won: 'Brannoc schnitzt schon. Er sagt, er habe noch nie etwas so Kleines gemacht.',
    },
  ],
  wish: {
    from: 1,
    quest: {
      id: 'sands_colors', kind: 'traces', by: 'guest_lodge', name: 'Drei Farben für Jorid', what: 'Farben', sites: ['q_sands_colors'], beats: ['levers', 'clues', 'falling'],
      acts: [
        { count: 3, look: 'sundial', cover: 'grate', call: 'Um den Krug mit dem Gelb steht ein Gitter. Dreht immer die Sonnenuhr, die gerade leuchtet!', line: 'Dreht die leuchtende Sonnenuhr', prompt: 'Sonnenuhr drehen' },
        { count: 3, look: 'urn', call: 'Vier Krüge, aber nur in einem ist noch Türkis. Der Maler hat Fußspuren hinterlassen!', line: 'Folgt den Spuren des Malers', prompt: 'In den Krug sehen' },
        { call: 'Das bemalte Dach bröckelt! Holt das Rot und bleibt dabei in Bewegung.', line: 'Weicht den Steinen aus' },
      ],
      why: 'Seit sie frei ist, hat Jorid nur Hauptleute gezeichnet, mit Kohle. Jetzt möchte sie etwas Schönes malen. Dafür fehlen ihr drei Farben.',
      mark: { look: 'urn', prompt: 'Farbe einpacken', hold: 1.6 },
      goal: 'Sammelt Farben für Jorid', found: ['Gelb, so wie die Dünen. Zwei Farben fehlen noch.', 'Türkis, so wie der Rand des Turmlichts. Eine fehlt noch.', 'Rot, aus dem letzten Krug! Und da kommen die Besitzer des Krugs.'],
      then: 'Verteidigt die Farben', won: 'Jorid hat jetzt Gelb, Türkis und Rot. Sie weiß auch schon, was sie malt.',
    },
  },
};
