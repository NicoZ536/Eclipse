/**
 * Das Nebelmeer (Etappe 6), nach der Kette: Von ihrem Ende aus sieht man Lichter im Nebel. Erst die Boote heimlotsen, die im Kreis fahren, dann die drei toten Wachen, die niemanden
 * hinauslassen, und die drei Signalfeuer. Brennen alle, darf jeder heim, und nur Kapitänin Runa glaubt noch nicht, dass die Küste sicher ist.
 * Jeder Auftrag spielt mit Boot, Watt oder Nebel: Räume in gen/regions/mistsea_{story,free}, Höhepunkte in quests/moments/mistsea. Belohnung je Etappe: `perk`, Wirkung in sim/world/sea/perks.
 * Bericht: docs/befunde/kapitel-nebelmeer.md
 */
import type { ChapterDef } from './types';

export const mistsea: ChapterDef = {
  region: 'mistsea', bossLevel: 31,
  stages: [
    {
      level: 30, name: 'Lichter im Nebel', perk: { name: 'Onnos Suppenkanne', text: 'Im Nebelmeer hast du ab jetzt immer einen Trank mehr dabei.', icon: 'potion' },
      story: {
        id: 'sea_pilot', kind: 'pilot', by: 'veyra', name: 'Lichter im Nebel', what: 'Boote', sites: ['q_sea_pilot'], beats: ['clues', 'winch', 'fog'],
        acts: [
          { count: 3, look: 'lantern', trace: 'wet', call: 'Vier Laternen auf einer Schäre, aber nur an einer sitzen Fischer. Zu ihr führen nasse Stiefelspuren!', line: 'Folgt den Stiefelspuren zu den Fischern', prompt: 'Laterne ansehen' },
          { mode: 'still', call: 'Dieses Boot sitzt auf der Sandbank fest. Dreht die Winde, dann rutscht es ins Wasser!', line: 'Beschützt die Winde' },
          { call: 'Der Nebel kommt! Zündet die Laternen an und kämpft in ihrem Licht. Draußen greifen Hände nach euch.', line: 'Bleibt im Licht der Laternen' },
        ],
        why: 'Von der Kette aus habt ihr Lichter im Nebel gesehen. Es sind drei Fischerboote, die nicht mehr heimfinden. Fahrt hinaus und lotst sie.',
        mark: { look: 'lantern', prompt: 'Fischer zum Boot rufen', hold: 1.2, npc: 'woodcutter' },
        goal: 'Holt die Fischerboote', found: ['Das erste Boot hängt am Seil. Die Fischer dachten, sie sind die letzten Menschen auf der Welt.', 'Zwei Boote hängen am Seil. Das dritte Licht steht oben auf einer Klippe.', 'Alle drei Boote hängen am Seil! Jetzt zeigen euch die Fischer den Weg nach Heringsholm.', 'Das halbe Dorf steht am Steg und jubelt. Das hören leider auch die Ertrunkenen!'],
        then: 'Lotst alle nach Heringsholm', won: 'Alle drei Boote sind daheim. Und auf Heringsholm wohnen wirklich Menschen, ein ganzes Dorf!',
      },
    },
    {
      level: 30, name: 'Heringsholm', perk: { name: 'Sönkes Messer', text: 'Netze und andere Fesseln halten dich im Nebelmeer nur halb so lange fest.', icon: 'unlock' },
      story: {
        id: 'sea_net', kind: 'hunt', track: 'wet', by: 'swantje', name: 'Der Netzmeister', what: 'Kämpfe', sites: ['q_sea_net'], foe: 'net_master', beats: ['lure', 'bridge', 'nest'],
        acts: [{ look: 'barrel' }, { mode: 'bridge' }, { look: 'net_rack', line: 'Zerschlagt die Netzgestelle' }],
        why: 'Sönke ist lange tot und fängt trotzdem jeden mit dem Netz, der hinausfahren will. Solange er das tut, kommt keiner ans Signalfeuer.',
        how: 'Sönke flieht zweimal durchs Dorf. Bei Ebbe liegt Schlick frei: Rennt er mit dem Schleppnetz hinein, steckt er fest. Im Netzhof schützen ihn zwei Netzgestelle, die müssen zuerst weg.',
        goal: 'Findet Sönke', found: ['Sönke zieht sich zurück! Folgt den nassen Spuren durch die Räuchergasse.', 'Er wird müde und läuft zu seinem Netzhof! Dort hat er immer auf seine Söhne gewartet.'],
        won: 'Sönke hat sein Netz fallen lassen. Swantje zündet das erste Signalfeuer an!',
      },
    },
    {
      level: 31, name: 'Das Glockenriff', perk: { name: 'Gesches Glöckchen', text: 'Wechseln im Nebelmeer Ebbe und Flut, heilt es dich um 12 % deines maximalen Lebens.', icon: 'sp_soulbell' },
      story: {
        id: 'sea_bells', kind: 'seals', chief: 'fog_ringer', by: 'swantje', name: 'Die Nebelglocken', what: 'Glocken', sites: ['q_sea_bells'], beats: ['levers', 'falling', 'guard'],
        acts: [
          { count: 3, look: 'bell_rope', call: 'Die erste Glocke hängt an drei Seilen. Haltet immer das Seil fest, das gerade leuchtet!', line: 'Haltet das leuchtende Seil fest', prompt: 'Seil festhalten' },
          { call: 'Die Glocke in dieser Höhle ist so laut, dass Steine von der Decke fallen! Bleibt in Bewegung.', line: 'Weicht den Steinen aus' },
          null,
        ],
        why: 'Die Glocken auf dem Riff sollten Schiffe warnen. Aber das Riff ist gewachsen, und jetzt locken sie jedes Boot auf die Felsen. Macht sie still!',
        how: 'Bringt die Glocken zum Schweigen! Zu den ersten beiden rudert ihr, und kommt der Schall, haltet ihr das Boot hinter einen Felsen. An der dritten Glocke läutet Gesche selbst: Vor ihrem großen Schlag schützt euch auch nur ein Felsen.',
        mark: { look: 'bell_frame', prompt: '' },
        goal: 'Bringt die Glocken zum Schweigen', found: ['Die erste Glocke schweigt. Zwei läuten noch.', 'Zwei Glocken schweigen. Oben am Turm läutet Gesche selbst!', 'Gesche lässt das Seil los, und es ist still! Das haben alle Ertrunkenen auf dem Riff gemerkt. Lauft zum Nordtor!'],
        then: 'Lauft zum Nordtor', won: 'Die Glocken schweigen, und auf dem Riff brennt das zweite Signalfeuer.',
      },
    },
    {
      level: 31, name: 'Der Wrackstrand', perk: { name: 'Swantjes neuer Kiel', text: 'Euer Boot fährt 15 % schneller und verliert bei jedem Stoß nur halb so viele Planken.', icon: 'oar' },
      story: {
        id: 'sea_keel', kind: 'salvage', by: 'swantje', name: 'Holz für die Heimfahrt', what: 'Balken', sites: ['q_sea_keel'], foe: 'wreck_bosun', beats: ['tilt', 'winch', 'runner'], cart: { look: 'boat', to: 'Zum Boot damit', pull: 'swantje' },
        acts: [
          { call: 'Dieses halbe Schiff kippt hin und her! Lauft bergauf dagegen an und weicht den Fässern aus. Die Ertrunkenen können das nicht.', line: 'Bleibt auf dem kippenden Deck' },
          { mode: 'lower', call: 'Der beste Balken hängt am Kran über der Grube. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
          { foe: 'wreck_sailor', name: 'Harms Lehrling', look: 'log', call: 'Harms Lehrling will den letzten Balken zersägen und rennt damit davon! Holt ihn ein.', line: 'Holt euch den Balken zurück', done: 'Der Balken ist wieder da, und zersägt ist er auch nicht.' },
        ],
        why: 'Der tote Bootsmann Harm hat alle Boote zerlegt. Swantje braucht neue und kommt diesmal mit. Das beste Holz liegt bei ihm am Strand.',
        how: 'Swantje zieht ihr Boot durch den flachen Priel. Holt unterwegs drei Balken und bringt sie zu ihr. Am Ende kommt Harm: Hinter angespülten Rümpfen seid ihr sicher, und trifft er einen, steckt seine Axt fest.',
        mark: { look: 'log', prompt: 'Balken aufheben', hold: 0.8 },
        goal: 'Holt die Balken', found: ['Der erste Balken liegt im Boot. Auf ihm steht „Seeschwalbe“.', 'Der zweite Balken liegt im Boot. Irgendwo vorn schlägt eine Axt.', 'Alle Balken liegen im Boot! Swantje sagt, daraus wird der schönste Kiel, den sie je gebaut hat.'],
        then: 'Haltet Harm vom Boot fern', won: 'Harm legt die Axt hin. Aus dem Holz baut Swantje Boote für alle!',
      },
    },
    {
      level: 31, name: 'Das dritte Feuer', perk: { name: 'Licht der drei Feuer', text: 'Gehst du im Nebelmeer zu Boden, stehst du einmal je Lauf sofort mit 40 % deines maximalen Lebens wieder auf.', icon: 'campfire' },
      story: {
        id: 'sea_beacon', kind: 'hold', by: 'veyra', name: 'Das dritte Feuer', what: 'Holz und Feuer', sites: ['q_sea_beacon'], beats: ['clues', 'fog', 'guard'],
        acts: [
          { count: 3, look: 'firewood', trace: 'drag', call: 'Vier Holzstapel, aber drei hat die Flut durchnässt. Zum trockenen führen Schleifspuren!', line: 'Folgt den Schleifspuren zum trockenen Holz', prompt: 'Holz prüfen' },
          { call: 'In dieser Mulde sammelt sich der Nebel. Zündet die Laternen an, sonst seht ihr die Ertrunkenen zu spät!', line: 'Bleibt im Licht der Laternen' },
          null,
        ],
        why: 'Drei brennende Feuer heißen auf den Inseln: Die Küste ist sicher, alle dürfen heim. Zwei brennen schon, das letzte steht oben auf dem Berg.',
        mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
        keep: {
          look: 'brazier', fire: true, stock: 'log', name: 'Das Signalfeuer', short: 'Feuer', bring: 'Bringt das Holz hinauf zum Signalfeuer', start: 'Entzündet das Signalfeuer', prompt: 'Signalfeuer entzünden', seen: 'Das Feuer lockt die Ertrunkenen an. Folgt dem Pfeil, von dort kommen sie!',
          feed: 'Holz nachlegen', fell: 'Das Signalfeuer ist aus. Entzündet es wieder!', again: 'Entzündet das Signalfeuer wieder', retry: 'Signalfeuer wieder entzünden', lost: 'Das Signalfeuer ist endgültig erloschen. Der Auftrag ist gescheitert.', boon: 'Auf den Inseln gehen Lichter an',
        },
        goal: 'Holt trockenes Holz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es hinauf zum Signalfeuer!', 'Auf allen Inseln haben sie euer Feuer gesehen.'],
        then: 'Haltet das Signalfeuer am Brennen', won: 'Alle drei Feuer brennen! Überall am Ufer schwenken Leute ihre Laternen.',
      },
    },
  ],
  boss: {
    id: 'sea_runa', kind: 'boss', by: 'veyra', name: 'Kapitänin Runa', what: 'Boss', sites: ['q_sea_runa'],
    why: 'Runa hat versprochen, ihre Leute nie zu den Toten zurückzubringen. Darum hält sie alle auf. Zeigt ihr, dass die Küste wieder sicher ist.',
    how: 'Rudert an ihren Wachen vorbei und weicht den Kanonenkugeln aus. An Deck gilt alles, was ihr gelernt habt: Lauft gegen das kippende Deck an, und bleibt im Nebel bei den Laternen.',
    goal: 'Fahrt zu Runas Wacht', found: [], won: 'Runa lässt alle heimfahren!',
  },
  pool: [
    {
      id: 'sea_nephews', kind: 'free', by: 'onno', from: 1, name: 'Onnos Neffen', what: 'Neffen', sites: ['q_sea_nephews'], beats: ['winch', 'sleepers', 'lure'],
      acts: [
        { mode: 'lower', call: 'Der erste Käfig hängt unter dem Loch in der Decke. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
        { foe: 'wreck_sailor', call: 'Die Wachen halten Mittagsschlaf, und der Neffe im Käfig hält sich die Nase zu. Geht langsam!', line: 'Schleicht zum zweiten Käfig' },
        { look: 'barrel', call: 'Vor dem letzten Käfig stehen Fässer mit altem Tran, und der brennt gut. Lockt die Ertrunkenen daran vorbei!', line: 'Lockt sie zu den Tranfässern' },
      ],
      why: 'Onno hat überall Neffen. Drei davon wollten auf dem Riff Muscheln sammeln, und jetzt sitzen sie dort in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit Onnos Neffen', found: ['Der erste Neffe ist frei. Er fragt zuerst, was es heute zu essen gibt.', 'Zwei Neffen sind frei. Der zweite sagt, er wäre auch allein herausgekommen.', 'Alle drei sind frei! Der jüngste hat etwas mit Scheren unter der Jacke. Auf zum Strand!'],
      then: 'Bringt die Neffen zum Strand', won: 'Alle Neffen sind wieder da. Sogar die Muscheln haben sie noch.',
    },
    {
      id: 'sea_bottles', kind: 'traces', by: 'ysolde', name: 'Flaschenpost', what: 'Flaschen', sites: ['q_sea_bottles'], beats: ['clues', 'tilt', 'runner'],
      acts: [
        { count: 3, look: 'urn', trace: 'bird', call: 'Hundert Flaschen am Strand, und fast alle sind leer. Zur vollen führen Möwenspuren!', line: 'Folgt den Möwenspuren zur vollen Flasche', prompt: 'In die Flasche sehen' },
        { call: 'Die zweite Flasche rollt auf einem halben Schiff herum, und das Schiff kippt! Lauft bergauf dagegen an.', line: 'Bleibt auf dem kippenden Deck' },
        { foe: 'lure_fisher', name: 'Der Briefdieb', look: 'urn', call: 'Ein Irrlichtfischer hat die letzte Flasche geangelt und rennt damit weg! Holt ihn ein.', line: 'Holt euch die Flasche zurück', done: 'Ihr habt die Flasche. Der Korken ist noch drin.' },
      ],
      why: 'Am Strand lag eine Flaschenpost, und die Strömung bringt noch mehr davon. Ysolde will wissen, wer da schreibt. Heute noch, wenn es geht.',
      mark: { look: 'urn', form: 0, prompt: 'Flaschenpost lesen', hold: 1.4 },
      goal: 'Sucht die Flaschenpost', found: ['„Ist da draußen noch jemand?“ Zwei Flaschen fehlen noch.', '„Uns geht es gut. Schickt bitte Mehl.“ Eine Flasche fehlt noch.', '„Wer das liest, ist zum Essen eingeladen.“ Das haben auch die Ertrunkenen gehört!'],
      then: 'Besiegt die Ertrunkenen', won: 'Ysolde bekommt ihre drei Briefe. Mehl schickt Reesa gleich mit.',
    },
    {
      id: 'sea_dill', kind: 'escort', by: 'onno', from: 1, name: 'Einmal nicht nur Hering', what: 'Kräuterstellen', sites: ['q_sea_dill'], beats: ['guard', 'nest', 'sleepers'],
      acts: [
        null,
        { look: 'reeds', foe: 'creek_eel', call: 'Aus drei Schilfbüscheln kriechen Prielaale, und Onno mag keine Aale. Schlagt das Schilf kurz und klein!', line: 'Zerschlagt die Aalnester' },
        { foe: 'wreck_sailor', call: 'Im besten Dillbeet schlafen Ertrunkene. Onno zieht schon die Schuhe aus. Geht langsam!', line: 'Schleicht zum Dillbeet' },
      ],
      why: 'Onno kocht seit vierzig Jahren Hering. An drei Stellen wächst wilder Dill, und den will er selbst aussuchen, sonst schmeckt es nicht.',
      mark: { look: 'reeds', prompt: '', npc: 'onno' },
      goal: 'Begleitet Onno zum Dill', found: ['Onno hat am ersten Dill gerochen und ihn dann gelobt.', 'Die zweite Tüte ist voll. Onno summt schon.', 'Das reicht für ein ganzes Dorf. Jetzt will Onno in seine Sommerküche!'],
      talk: ['„Vierzig Jahre Hering! Meine Mutter hat nur gesagt: Junge, das reicht jetzt. Das war im zweiten Jahr.“', '„Leise durchs Schilf. Der Dill erschrickt sonst. Nein, wirklich!“', '„Wenn mich ein Aal anfasst, schreie ich. Ich sage es nur vorher.“', '„Riecht ihr das? So riecht ab heute Mittwoch!“'],
      then: 'Bringt Onno in seine Sommerküche', won: 'Heute gibt es Hering mit Dill. Onno nennt das eine neue Zeit.',
    },
    {
      id: 'sea_crab', kind: 'hunt', track: 'crab', by: 'onno', from: 1, name: 'Der alte Zwicker', what: 'Kämpfe', sites: ['q_sea_crab'], foe: 'old_pincer', beats: ['lure', 'falling', 'duel'],
      acts: [{ look: 'crate' }, { mode: 'geyser' }, { mode: 'charge' }],
      why: 'Eine riesige Krabbe frisst jede Reuse leer. Onno hat ihr einen Namen gegeben, und seitdem tut sie ihm leid. Ihr müsst trotzdem hin.',
      goal: 'Findet den alten Zwicker', found: ['Er läuft seitwärts davon! Folgt seiner Spur durchs Watt.', 'Sein Panzer hat Risse, und er läuft noch einmal davon!'],
      won: 'Der alte Zwicker ist besiegt. Die Reusen gehören wieder den Fischern.',
    },
    {
      id: 'sea_families', kind: 'pilot', by: 'swantje', from: 2, name: 'Umzug mit Hühnern', what: 'Boote', sites: ['q_sea_families'], beats: ['ally', 'runner', 'sleepers'],
      acts: [
        { npc: 'swantje', name: 'Swantje', call: 'Swantje ist schon vorgerudert und wehrt sich mit dem Hammer. Helft ihr!', line: 'Helft Swantje', done: 'Swantje: „Das wurde auch Zeit. Los, wir holen die anderen!“' },
        { foe: 'wreck_sailor', name: 'Der Hühnerdieb', look: 'cage', call: 'Ein Matrose hat die Kiste mit den Hühnern geklaut! Folgt dem Gackern.', line: 'Holt die Hühner zurück', done: 'Die Hühner sind wieder da. Sie beschweren sich über alles.' },
        { foe: 'wreck_sailor', call: 'Vor Großmutters Haus schlafen Ertrunkene. Sie sagt, die machen das jeden Tag. Geht langsam!', line: 'Schleicht zu Großmutters Haus' },
      ],
      why: 'Drei Familien wollen nicht mehr warten und ziehen schon jetzt an die Küste. Runas Wachboote suchen mit Laternen nach ihnen. Lotst sie vorbei!',
      how: 'Holt drei Familien und nehmt ihre Boote ans Seil. Bleibt dem Licht der Wachboote fern, sonst schießen sie. An der Küste wehrt ihr den letzten Angriff ab.',
      mark: { look: 'lantern', prompt: 'Familie zum Boot rufen', hold: 1.2, npc: 'woodcutter' },
      goal: 'Holt die Familien', found: ['Die erste Familie hängt am Seil. Sie haben einen Schrank dabei.', 'Zwei Familien hängen am Seil, und die Hühner fahren auch mit.', 'Alle drei hängen am Seil! Großmutter sitzt vorn und sagt euch, wie man rudert.', 'Land! Die Hühner gackern so laut, dass die Ertrunkenen angelaufen kommen!'],
      then: 'Lotst alle an die Küste', won: 'Drei Familien sind an der Küste angekommen. Ein Huhn hat schon ein Ei gelegt.',
    },
    {
      id: 'sea_lures', kind: 'seals', by: 'swantje', from: 2, name: 'Falsche Laternen', what: 'Laternen', sites: ['q_sea_lures'], beats: ['clues', 'fog', 'lure'],
      acts: [
        { count: 3, look: 'lantern', target: 'lantern', trace: 'drag', call: 'Vier Laternen auf einem Riff. Drei sind nur Köder, an der vierten hängt der Haken. Zu ihr führen Schleifspuren!', line: 'Folgt den Schleifspuren', prompt: 'Laterne ansehen' },
        { call: 'Ohne Licht kommt der Nebel sofort zurück. Zündet eigene Laternen an und kämpft in ihrem Schein!', line: 'Bleibt im Licht der Laternen' },
        { look: 'barrel', call: 'Im Lager der Irrlichtfischer stehen Fässer mit Lampenöl. Lockt sie daran vorbei!', line: 'Lockt sie zu den Ölfässern' },
      ],
      why: 'Irrlichtfischer hängen nachts Laternen auf. Wer hinrudert, weil er dort ein Haus vermutet, kommt nicht zurück. Drei davon müssen weg.',
      how: 'Auf dem Wasser zieht euch jedes falsche Licht zu sich heran. Rudert dagegen an. Löscht die falschen Laternen, alle drei! Danach lauft ihr zu dem Haus, in dem wirklich jemand wohnt.',
      mark: { look: 'lamp_line', prompt: '' },
      goal: 'Löscht die falschen Laternen', found: ['Die erste Laterne ist aus. Zwei leuchten noch.', 'Zwei Laternen sind aus. Eine leuchtet noch.', 'Alle Laternen sind aus! Jetzt sind die Irrlichtfischer wütend. Lauft zum Haus mit dem Licht im Fenster!'],
      then: 'Lauft zum Haus mit dem Licht', won: 'Wer jetzt draußen ein Licht sieht, findet dort auch wirklich ein Haus.',
    },
    {
      id: 'sea_amber', kind: 'salvage', by: 'corvin', from: 2, name: 'Schon ausgepreist', what: 'Kisten', sites: ['q_sea_amber'], beats: ['nest', 'lure', 'clues'], cart: { look: 'boat', to: 'Zum Boot damit', pull: 'corvin' },
      acts: [
        { count: 2, look: 'kelp', foe: 'shell_crab', call: 'Neben der ersten Kiste liegen zwei Haufen Tang, und in beiden wohnen Panzerkrabben. Zerschlagt die Haufen!', line: 'Zerschlagt die Tanghaufen' },
        { look: 'barrel', call: 'Hier haben Schmuggler ihr Pulver vergessen. Lockt die Ertrunkenen an die Fässer!', line: 'Lockt sie zu den Pulverfässern' },
        { count: 3, look: 'crate', call: 'Vier Kisten, und in dreien ist nur Sand. Corvin kennt den Trick, er hat ihn selbst erfunden. Zur echten führen Fußspuren!', line: 'Folgt den Fußspuren zur echten Kiste', prompt: 'In die Kiste sehen' },
      ],
      why: 'Am Strand stehen drei Kisten mit Nebelbernstein, die niemandem gehören. Corvin hat die Preisschilder schon geschrieben und kommt mit.',
      how: 'Corvin zieht sein Boot durch den flachen Priel. Holt unterwegs drei Kisten und verteidigt das Boot am Verladesteg.',
      mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Boot', found: ['Die erste Kiste ist im Boot. Es knistert, wenn man sie anfasst.', 'Die zweite Kiste ist im Boot. Corvins Haare stehen senkrecht.', 'Alle Kisten sind im Boot. Aber die Ertrunkenen wollen auch etwas Schönes!'],
      then: 'Verteidigt das Boot', won: 'Der Bernstein ist gerettet. Corvin gibt euch einen Teil und tut so, als wäre das normal.',
    },
    {
      id: 'sea_dark', kind: 'dark', by: 'talla', from: 2, name: 'Nacht über dem Riff', what: 'Risse', sites: ['q_sea_dark'], beats: ['nest', 'fog', 'falling'],
      acts: [
        { look: 'coral', foe: 'shadeling', call: 'Aus drei schwarzen Korallen kriechen Schattlinge. Zerschlagt sie!', line: 'Zerschlagt die schwarzen Korallen' },
        { call: 'Aus dem Riss quillt Nebel! Zündet die Laternen an und kämpft in ihrem Licht.', line: 'Bleibt im Licht der Laternen' },
        { call: 'Der Rand des Riffs bricht ab, und von oben fallen Steine! Bleibt in Bewegung.', line: 'Weicht den Steinen aus' },
      ],
      why: 'Im Riff sind drei Risse aufgegangen, und jede Minute kommt Schlimmeres heraus. Talla sagt: Einen schließen, dann heim. Oder angeben und bleiben.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und auf einmal leuchtet das Wasser blau. Zwei sind noch offen.', 'Der zweite Riss ist zu. Jetzt gebt ihr aber wirklich an!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Talla übt schon, wie sie davon erzählt.',
    },
  ],
  // Rückwege: Was die Inseln für die Heimfahrt brauchen, liegt in älteren Gebieten
  back: [
    {
      id: 'sea_sailmakers', kind: 'free', by: 'swantje', from: 1, name: 'Stoff für neue Segel', what: 'Segelmacher', sites: ['q_sea_sailmakers'], beats: ['levers', 'sleepers', 'bridge'],
      acts: [
        { count: 3, look: 'bath_tub', call: 'Drei Farbbottiche blubbern um den ersten Käfig. Zieht immer an dem den Stöpsel, der gerade leuchtet!', line: 'Leert den leuchtenden Bottich', prompt: 'Stöpsel ziehen' },
        { foe: 'lost', call: 'Zwischen den Webstühlen schlafen Verlorene auf weichem Stoff. Geht langsam, sonst ist es damit vorbei!', line: 'Schleicht zum zweiten Käfig' },
        { mode: 'portcullis', call: 'Das Tor zur Mauer ist zu. Löst die Kette und haltet durch, bis es oben ist!', line: 'Löst die Kette am Tor', prompt: 'Kette lösen' },
      ],
      why: 'Für die Heimfahrt fehlen Segel. Drei Segelmacher haben in Valtheris nach Stoff gesucht, und jetzt sitzen sie dort in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Segelmacher', found: ['Die erste ist frei. Sie ist von oben bis unten blau.', 'Zwei sind frei. Der zweite hat im Käfig weitergenäht.', 'Alle drei sind frei, und jeder trägt einen Ballen Stoff. Auf zum Trockenplatz!'],
      then: 'Bringt die Segelmacher zum Trockenplatz', won: 'Alle sind in Sicherheit, und den Stoff haben sie auch. Er hat Blümchen.',
    },
    {
      id: 'sea_charts', kind: 'traces', by: 'ysolde', name: 'Wohin das Wasser fließt', what: 'Seekarten', sites: ['q_sea_charts'], beats: ['flood', 'clues', 'whirl'],
      acts: [
        { call: 'In diesem Saal steigt das Wasser im Takt der alten Gezeitenräder. Rettet euch auf die hellen Podeste!', line: 'Übersteht die Flut' },
        { count: 3, look: 'lectern', call: 'Vier Lesepulte, aber auf dreien liegt nur der Speiseplan der Priester. Zum richtigen führen Fußspuren!', line: 'Folgt den Spuren zum richtigen Pult', prompt: 'Papier ansehen' },
        { call: 'Mitten auf der Karte im Boden dreht sich ein Strudel. Stoßt die Verlorenen hinein!', line: 'Stoßt die Verlorenen in den Strudel' },
      ],
      why: 'Die Priester im Heiligtum haben früher jede Strömung aufgeschrieben. Mit ihren drei Karten findet jedes Boot sicherer durch den Nebel.',
      mark: { look: 'lectern', prompt: 'Seekarte einstecken', hold: 1.4 },
      goal: 'Holt die Seekarten', found: ['Die erste Karte ist nur am Rand nass.', 'Auf der zweiten hat jemand einen Wal gemalt. Er lächelt.', 'Das war die letzte Karte. Und jetzt kommen Verlorene!'],
      then: 'Besiegt die Verlorenen', won: 'Alle drei Karten sind gerettet. Ysolde will den Wal behalten.',
    },
  ],
  wish: {
    from: 2,
    quest: {
      id: 'sea_hearts', kind: 'traces', by: 'swantje', name: 'Elskes Herzen', what: 'Galionsfiguren', sites: ['q_sea_hearts'], beats: ['tilt', 'clues', 'winch'],
      acts: [
        { call: 'Auf der „Annegret“ rollt noch immer die Ladung hin und her. Lauft gegen das kippende Deck an!', line: 'Bleibt auf dem kippenden Deck' },
        { count: 3, look: 'figurehead', trace: 'chips', call: 'Vier Holzfrauen stehen am Strand, aber Elske hat nur eine davon geschnitzt. Zu ihr führen alte Holzspäne!', line: 'Folgt den Holzspänen zu Elskes Figur', prompt: 'Unter das Kinn sehen' },
        { call: 'Die letzte Holzfrau steckt bis zur Nase im Sand. Dreht die Kurbel, dann kommt sie hoch!', line: 'Beschützt die Kurbel' },
      ],
      why: 'Swantjes Großmutter Elske hat in jedes Boot, das sie gebaut hat, ein kleines Herz geschnitzt. Drei davon hätte Swantje gern für den neuen Hafen.',
      mark: { look: 'figurehead', prompt: 'Nach dem Herz suchen', hold: 1.6 },
      goal: 'Sucht Elskes Herzen', found: ['Das erste Herz sitzt unter dem Kinn einer Holzfrau.', 'Das zweite ist schief. Darunter steht: „Erster Versuch.“', 'Unter dem dritten steht: „Für meinen Bruder in der Stadt.“ Und da kommen Ertrunkene!'],
      then: 'Besiegt die Ertrunkenen', won: 'Swantje bekommt alle drei Herzen. Das schiefe mag sie am liebsten.',
    },
  },
};
