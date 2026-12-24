/**
 * Etappe 6: das Nebelmeer. Erst die Boote heimlotsen, die im Kreis fahren, dann die drei toten Wachen, die niemanden hinauslassen, und die drei Signalfeuer.
 * Brennen alle, darf jeder heim, und nur Kapitänin Runa glaubt noch nicht, dass die Küste sicher ist. Form: docs/befunde/kapitel-frostkrone.md, Teil 1.
 */
import { SEA } from '../stages';
import { mistseaBack } from './back';
import type { ChapterDef, StageDef } from './types';

/** Level über dem Gebiet; gefragt wird erst beim Rechnen, weil es am Tempo des Spiels hängt */
const at = (up: number, s: Omit<StageDef, 'level'>): StageDef => ({ ...s, get level() { return SEA.level + up; } });
const LAND = { holm: ['m_holm_nord', 'm_holm_schilf'], reef: ['m_riff_ring', 'm_riff_voegel'], wrecks: ['m_wrack_kiele', 'm_wrack_anker'] };

export const mistsea: ChapterDef = {
  region: 'mistsea', get bossLevel() { return SEA.level; },
  stages: [
    at(-1, {
      name: 'Lichter im Nebel',
      story: {
        id: 'sea_pilot', kind: 'pilot', by: 'veyra', name: 'Lichter im Nebel', what: 'Boote', sites: ['m_lotsen'],
        why: 'Draußen fahren drei Laternen jede Nacht im Kreis. Das sind Fischerboote, die im Nebel nicht mehr heimfinden. Lotst sie auf ihre Insel.',
        mark: { look: 'lantern', prompt: 'Mannschaft zum Boot rufen', hold: 1.2, npc: 'woodcutter' },
        goal: 'Holt die Fischerboote', found: ['Das erste Boot fährt mit euch. Zwei fehlen noch.', 'Zwei Boote fahren mit euch. Eines fehlt noch.', 'Alle drei Boote fahren mit euch! Stoßt nirgends an, sonst reißt das letzte Seil.', 'Das halbe Dorf steht am Steg und jubelt. Das hören leider auch die Ertrunkenen!'],
        then: 'Lotst alle nach Heringsholm', won: 'Alle drei Boote sind daheim. Und auf Heringsholm wohnen wirklich Menschen!',
      },
      perk: { name: 'Onnos Suppenkanne', text: 'Im Nebelmeer hast du einen Trank mehr.', icon: 'potion' },
    }),
    at(-1, {
      name: 'Heringsholm',
      story: {
        id: 'sea_net', kind: 'hunt', by: 'swantje', name: 'Der Netzmeister', what: 'Kämpfe', sites: LAND.holm, rooms: ['', '', 'Sönkes Netzhof'], foe: 'net_master',
        why: 'Sönke ist lange tot und fängt trotzdem jeden mit dem Netz, der hinausfahren will. Solange er das tut, kommt keiner ans Signalfeuer.',
        goal: 'Findet Sönke', found: ['Sönke zieht sich zurück! Folgt ihm.', 'Er wird müde und weicht noch einmal zurück!'],
        won: 'Sönke hat sein Netz fallen lassen. Swantje zündet das erste Signalfeuer an!',
      },
      perk: { name: 'Sönkes Messer', text: 'Netze und andere Fesseln halten dich im Nebelmeer nur halb so lange fest.', icon: 'unlock' },
    }),
    at(0, {
      name: 'Das Glockenriff',
      story: {
        id: 'sea_bells', kind: 'seals', by: 'swantje', name: 'Die Nebelglocken', what: 'Glocken', sites: LAND.reef, rooms: ['', '', 'Gesches Glockenplatz'], foe: 'fog_ringer',
        why: 'Die Glocken auf dem Riff sollten Schiffe warnen. Aber das Riff ist gewachsen, und jetzt locken sie jedes Boot auf die Felsen. Macht sie still!',
        mark: { look: 'bell_frame', prompt: '' },
        goal: 'Bringt die Glocken zum Schweigen', found: ['Die erste Glocke schweigt. Zwei läuten noch.', 'Zwei Glocken schweigen. An der letzten läutet Gesche selbst!', 'Es ist still! Das haben alle Ertrunkenen auf dem Riff gehört. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Die Glocken schweigen, und auf dem Riff brennt das zweite Signalfeuer.',
      },
      perk: { name: 'Gesches Glöckchen', text: 'Wechseln im Nebelmeer Ebbe und Flut, heilt es dich um 12 % deines maximalen Lebens.', icon: 'sp_soulbell' },
    }),
    at(0, {
      name: 'Der Wrackstrand',
      story: {
        id: 'sea_keel', kind: 'salvage', by: 'swantje', name: 'Holz für die Heimfahrt', what: 'Balken', sites: LAND.wrecks, rooms: ['', '', 'Harms Abwrackplatz'], foe: 'wreck_bosun',
        why: 'Der tote Bootsmann Harm hat alle Boote zerlegt. Für die Heimfahrt braucht Swantje neue, und das beste Holz liegt bei ihm am Strand.',
        mark: { look: 'log', prompt: 'Balken aufheben', hold: 0.8 }, cart: { look: 'boat', to: 'Zum Boot damit' },
        goal: 'Holt die Balken', found: ['Der erste Balken liegt im Boot. Auf ihm steht „Seeschwalbe“.', 'Der zweite Balken liegt im Boot. Irgendwo knarrt eine Axt.', 'Alle Balken sind im Boot! Und da kommt Harm, um es zu zerlegen.'],
        then: 'Haltet Harm vom Boot fern', won: 'Harm legt die Axt hin. Aus dem Holz baut Swantje Boote für alle!',
      },
      perk: { name: 'Swantjes neuer Kiel', text: 'Euer Boot fährt 15 % schneller und verliert bei jedem Stoß nur halb so viele Planken.', icon: 'oar' },
    }),
    at(0, {
      name: 'Das dritte Feuer',
      story: {
        id: 'sea_beacon', kind: 'hold', by: 'veyra', name: 'Das dritte Feuer', what: 'Holz und Feuer', sites: LAND.wrecks,
        why: 'Drei brennende Feuer heißen auf den Inseln: Die Küste ist sicher, alle dürfen heim. Zwei brennen schon, das letzte steht am Wrackstrand.',
        mark: { look: 'woodpile', prompt: 'Brennholz mitnehmen', hold: 1.2 },
        keep: {
          look: 'brazier', fire: true, stock: 'log', name: 'Das Signalfeuer', short: 'Feuer', bring: 'Bringt das Holz zum Signalfeuer', start: 'Entzündet das Signalfeuer', prompt: 'Signalfeuer entzünden', seen: 'Das Feuer lockt die Ertrunkenen an. Folgt dem Pfeil, von dort kommen sie!',
          feed: 'Holz nachlegen', fell: 'Das Signalfeuer ist aus. Entzündet es wieder!', again: 'Entzündet das Signalfeuer wieder', retry: 'Signalfeuer wieder entzünden', lost: 'Das Signalfeuer ist endgültig erloschen. Der Auftrag ist gescheitert.', boon: 'Auf den Inseln gehen Lichter an',
        },
        goal: 'Holt trockenes Holz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es zum Signalfeuer!', 'Auf allen Inseln haben sie euer Feuer gesehen.'],
        then: 'Haltet das Signalfeuer am Brennen', won: 'Alle drei Feuer brennen! Überall am Ufer schwenken Leute ihre Laternen.',
      },
      perk: { name: 'Licht der drei Feuer', text: 'Gehst du im Nebelmeer zu Boden, stehst du einmal je Lauf sofort mit 40 % deines maximalen Lebens wieder auf.', icon: 'campfire' },
    }),
  ],
  boss: {
    id: 'sea_runa', kind: 'boss', by: 'veyra', name: 'Kapitänin Runa', what: 'Boss', sites: ['m_runa'],
    why: 'Runa hat versprochen, ihre Leute nie zu den Toten zurückzubringen. Darum hält sie alle auf. Zeigt ihr, dass die Küste wieder sicher ist.',
    goal: 'Fahrt zu Runas Wacht', found: [], won: 'Runa lässt alle heimfahren!',
  },
  pool: [
    {
      id: 'sea_nephews', kind: 'free', by: 'onno', from: 1, name: 'Onnos Neffen', what: 'Neffen', sites: LAND.reef,
      why: 'Onno hat überall Neffen. Drei davon wollten auf dem Riff Muscheln sammeln, und jetzt sitzen sie dort in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit Onnos Neffen', found: ['Der erste Neffe ist frei. Er bleibt bei euch.', 'Zwei Neffen sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Neffen zurück', won: 'Alle Neffen sind wieder da. Sogar die Muscheln haben sie noch.',
    },
    {
      id: 'sea_bottles', kind: 'traces', by: 'ysolde', from: 1, name: 'Flaschenpost', what: 'Flaschen', sites: ['m_holm_schilf', 'm_riff_voegel', 'm_wrack_anker'],
      why: 'Seit hundert Jahren werfen die Leute auf den Inseln Flaschenpost ins Meer. Ysolde will wissen, was darin steht. Heute noch, wenn es geht.',
      mark: { look: 'urn', prompt: 'Flaschenpost lesen', hold: 1.4 },
      goal: 'Sucht die Flaschenpost', found: ['„Ist da draußen noch jemand?“ Zwei Flaschen fehlen noch.', '„Uns geht es gut. Schickt bitte Mehl.“ Und hinter euch raschelt es!', '„Wer das liest, ist zum Essen eingeladen.“ Das haben auch die Ertrunkenen gehört!'],
      then: 'Besiegt die Ertrunkenen', won: 'Ysolde bekommt ihre drei Briefe. Mehl schickt Reesa gleich mit.',
    },
    {
      id: 'sea_dill', kind: 'escort', by: 'onno', from: 1, name: 'Einmal nicht nur Hering', what: 'Kräuterstellen', sites: ['m_holm_nord', 'm_wrack_kiele', 'm_holm_schilf'],
      why: 'Onno kocht seit vierzig Jahren Hering. An drei Stellen wächst wilder Dill, und den will er selbst aussuchen, sonst schmeckt es nicht.',
      mark: { look: 'reeds', prompt: '', npc: 'onno' },
      goal: 'Begleitet Onno zum Dill', found: ['Onno hat am ersten Dill gerochen und ihn dann gelobt.', 'Die zweite Tüte ist voll. Onno summt schon.', 'Das reicht für ein ganzes Dorf. Bringt Onno zurück zum Portal!'],
      then: 'Bringt Onno zurück', won: 'Heute gibt es Hering mit Dill. Onno nennt das eine neue Zeit.',
    },
    {
      id: 'sea_crab', kind: 'hunt', by: 'onno', from: 1, name: 'Der alte Zwicker', what: 'Kämpfe', sites: ['m_riff_ring', 'm_wrack_anker'], foe: 'old_pincer',
      why: 'Eine riesige Krabbe frisst jede Reuse leer. Onno hat ihr einen Namen gegeben, und seitdem tut sie ihm leid. Ihr müsst trotzdem hin.',
      goal: 'Findet den alten Zwicker', found: ['Er läuft seitwärts davon! Folgt seiner Spur.', 'Sein Panzer hat Risse, und er läuft noch einmal davon!'],
      won: 'Der alte Zwicker ist besiegt. Die Reusen gehören wieder den Fischern.',
    },
    {
      id: 'sea_families', kind: 'pilot', by: 'veyra', from: 2, name: 'Umzug mit Hühnern', what: 'Boote', sites: ['m_heimfahrt'],
      why: 'Drei Familien wollen nicht mehr warten und ziehen schon jetzt an die Küste. Eine hat ihre Hühner dabei, und keine findet allein den Weg.',
      mark: { look: 'lantern', prompt: 'Familie zum Boot rufen', hold: 1.2, npc: 'woodcutter' },
      goal: 'Holt die Familien', found: ['Die erste Familie fährt mit euch. Zwei fehlen noch.', 'Zwei Familien fahren mit euch. Eine fehlt noch.', 'Alle drei fahren mit euch! Stoßt nirgends an, sonst reißt das letzte Seil.', 'Land! Die Hühner gackern so laut, dass die Ertrunkenen angelaufen kommen!'],
      then: 'Lotst alle zum Steg an der Küste', won: 'Drei Familien sind an der Küste angekommen. Ein Huhn hat schon ein Ei gelegt.',
    },
    {
      id: 'sea_lures', kind: 'seals', by: 'swantje', from: 2, name: 'Falsche Laternen', what: 'Laternen', sites: ['m_wrack_kiele', 'm_holm_nord', 'm_riff_ring'],
      why: 'Irrlichtfischer hängen nachts Laternen auf. Wer hinrudert, weil er dort ein Haus vermutet, kommt nicht zurück. Drei davon müssen weg.',
      mark: { look: 'lamp_line', prompt: '' },
      goal: 'Löscht die falschen Laternen', found: ['Die erste Laterne ist aus. Zwei leuchten noch.', 'Zwei Laternen sind aus. Eine leuchtet noch.', 'Alle Laternen sind aus! Jetzt sind die Irrlichtfischer wütend. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Wer jetzt draußen ein Licht sieht, findet dort auch wirklich ein Haus.',
    },
    {
      id: 'sea_amber', kind: 'salvage', by: 'corvin', from: 2, name: 'Schon ausgepreist', what: 'Kisten', sites: ['m_holm_schilf', 'm_riff_voegel'],
      why: 'Auf den Inseln stehen drei Kisten mit Nebelbernstein, die niemandem gehören. Corvin hat die Preisschilder schon geschrieben.',
      mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 }, cart: { look: 'boat', to: 'Zum Boot damit' },
      goal: 'Bringt die Kisten zum Boot', found: ['Die erste Kiste ist im Boot. Sie leuchtet durch die Ritzen.', 'Die zweite Kiste ist im Boot. Eine fehlt noch.', 'Alle Kisten sind im Boot. Aber die Ertrunkenen wollen auch etwas Schönes!'],
      then: 'Verteidigt das Boot', won: 'Der Bernstein ist gerettet. Corvin gibt euch einen Teil und tut so, als wäre das normal.',
    },
    {
      id: 'sea_dark', kind: 'dark', by: 'talla', from: 2, name: 'Nacht über dem Riff', what: 'Risse', sites: ['m_riff_ring', 'm_wrack_kiele'],
      why: 'Im Nebel sind drei Risse aufgegangen, und jede Minute kommt Schlimmeres heraus. Talla sagt: Einen schließen, dann heim. Oder angeben und bleiben.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Jetzt gebt ihr aber wirklich an!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Talla übt schon, wie sie davon erzählt.',
    },
  ],
  back: mistseaBack,
  wish: {
    from: 2,
    quest: {
      id: 'sea_hearts', kind: 'traces', by: 'swantje', name: 'Elskes Herzen', what: 'Galionsfiguren', sites: ['m_wrack_anker', 'm_holm_nord'],
      why: 'Swantjes Großmutter Elske hat in jedes Boot, das sie gebaut hat, ein kleines Herz geschnitzt. Drei davon hätte Swantje gern für den neuen Hafen.',
      mark: { look: 'figurehead', prompt: 'Nach dem Herz suchen', hold: 1.6 },
      goal: 'Sucht Elskes Herzen', found: ['Das erste Herz sitzt unter dem Kinn einer Holzfrau.', 'Das zweite ist schief. Darunter steht: „Erster Versuch.“', 'Unter dem dritten steht: „Für meinen Bruder in der Stadt.“ Und da kommen Ertrunkene!'],
      then: 'Besiegt die Ertrunkenen', won: 'Swantje bekommt alle drei Herzen. Das schiefe mag sie am liebsten.',
    },
  },
};
