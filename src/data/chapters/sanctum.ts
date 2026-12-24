/** Kapitel 3: Das Versunkene Heiligtum. Das Wasser muss weg, dann geht es die Treppe hinunter: an Maeras Bruder und dem Oberpriester vorbei zu Elins Heften, und die verraten, wie man zum Orakel kommt. */
import { sanctumBack } from './back';
import type { ChapterDef } from './types';

const CAGE = { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' } as const;
export const sanctum: ChapterDef = {
  region: 'sanctum', bossLevel: 17,
  stages: [
    {
      level: 12, name: 'Die Schleusen',
      story: {
        id: 'sanctum_sluices', kind: 'traces', by: 'brannoc', name: 'Die alten Schleusen', what: 'Schleusen', sites: ['q_sanctum_sluices'], beats: ['winch', 'flood', 'bridge'],
        why: 'Die Treppe hinunter ins Heiligtum steht unter Wasser. Es gibt drei Schleusen, durch die es ablaufen kann. Sie sind seit hundert Jahren zu.',
        mark: { look: 'chain_pillar', prompt: 'Schleuse öffnen', hold: 1.6, lit: true },
        goal: 'Öffnet die Schleusen', found: ['Die erste Schleuse ist offen. Das Wasser sinkt ein wenig.', 'Die zweite ist offen. Mit dem Wasser kommen Ertrunkene!', 'Alle Schleusen sind offen. Jetzt wehren sich die Ertrunkenen!'],
        then: 'Besiegt die Ertrunkenen', won: 'Das Wasser läuft ab. Die Treppe nach unten ist frei!',
      },
    },
    {
      level: 13, name: 'Die große Treppe',
      story: {
        id: 'sanctum_brother', kind: 'escort', by: 'maera', name: 'Der rote Schal', what: 'Spuren', sites: ['q_sanctum_brother'], beats: ['clues', 'sleepers', 'guard'],
        why: 'Maeras Bruder Joren ist vor elf Jahren gestorben und auf dieser Treppe unterwegs. Die Seele eines Soldaten hat ihn gesehen und führt euch zu ihm.',
        mark: { look: 'lantern', prompt: '', npc: 'lost_soul' },
        goal: 'Folgt mit der Seele Jorens Spur', found: ['Hier hängt ein roter Wollfaden. Joren war hier!', 'Noch ein roter Faden, und er ist trocken. Joren muss nah sein!', 'Da sitzt Joren, unten an der Treppe, mit seinem roten Schal!'],
        then: 'Bringt die Seele zum Portal', won: 'Joren sitzt unten an der Treppe und tut niemandem etwas. Sagt es Maera!',
      },
    },
    {
      level: 14, name: 'Die Tempelwache',
      story: {
        id: 'sanctum_priest', kind: 'hunt', by: 'maera', name: 'Der Oberpriester', what: 'Kämpfe', sites: ['q_sanctum_priest'], beats: ['lure', 'levers', 'duel'], foe: 'high_priest',
        why: 'Unten an der Treppe steht der tote Oberpriester mit seiner Tempelwache. Aus Scham, weil er das Orakel ausgelacht hat, lässt er niemanden zu ihr.',
        goal: 'Findet den Oberpriester', found: ['Er zieht sich ins Wasser zurück! Folgt ihm.', 'Er ist schwer verletzt und weicht noch einmal zurück!'],
        won: 'Der Oberpriester ist besiegt. Die Tempelwache lässt euch durch.',
      },
    },
    {
      level: 15, name: 'Die Zimmer der Schüler',
      story: {
        id: 'sanctum_notebooks', kind: 'salvage', by: 'ysolde', name: 'Elins Hefte', what: 'Truhen', sites: ['q_sanctum_notebooks'], beats: ['sleepers', 'clues', 'runner'],
        why: 'Das Orakel lässt niemanden an sich heran. Ihre Schülerin Elin hat aufgeschrieben, wie man zu ihr kommt. Ihre Hefte liegen in den Truhen der Schüler.',
        mark: { look: 'crate', prompt: 'Truhe hochheben', hold: 0.8 },
        goal: 'Bringt die Truhen zum Karren', found: ['Die erste Truhe ist auf dem Karren. „Elin“ steht auf dem Deckel!', 'Die zweite Truhe ist auf dem Karren. Eine fehlt noch.', 'Alle Truhen sind verladen. Jetzt greifen sie den Karren an!'],
        then: 'Verteidigt den Karren', won: 'Elins Hefte sind in Sicherheit. Bringt sie Ysolde!',
      },
    },
    {
      level: 16, name: 'Das Tor des Orakels',
      story: {
        id: 'sanctum_bells', kind: 'seals', by: 'ysolde', name: 'Die drei Glocken', what: 'Glocken', sites: ['q_sanctum_bells'], beats: ['levers', 'nest', 'falling'],
        why: 'Früher läuteten drei Glocken, wenn das Orakel Besuch empfing, und ihr Tor ging auf. So steht es in Elins Heften. Läutet sie noch einmal!',
        mark: { look: 'arch', prompt: '' },
        goal: 'Läutet die Glocken', found: ['Eine Glocke läutet. Zwei fehlen noch.', 'Zwei Glocken läuten. Eine fehlt noch.', 'Alle drei läuten! Das hören auch die Ertrunkenen. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Das Tor des Orakels ist offen. Sie weiß jetzt, dass ihr kommt.',
      },
    },
  ],
  boss: {
    id: 'sanctum_oracle', kind: 'boss', by: 'veyra', name: 'Das Ertrunkene Orakel', what: 'Boss', sites: ['q_sanctum_oracle'],
    why: 'Das Orakel hat den dritten Splitter der Sonne. Sie gibt allen die Schuld an ihrem Tod, weil niemand auf sie gehört hat. Ihr Tor ist jetzt offen.',
    goal: 'Geht zum Ertrunkenen Orakel', found: [], won: '',
  },
  pool: [
    {
      id: 'sanctum_pearls', kind: 'traces', by: 'corvin', name: 'Verkauft ist verkauft', what: 'Perlen', sites: ['q_sanctum_pearls'], beats: ['clues', 'runner', 'whirl'],
      why: 'Corvin hat einer Kundin drei Gezeitenperlen verkauft, die er noch gar nicht hat. Morgen will sie sie abholen. Holt ihr sie ihm aus dem Heiligtum?',
      mark: { look: 'coral', prompt: 'Perle herausbrechen', hold: 1.4 },
      goal: 'Holt die Gezeitenperlen', found: ['Die erste Perle! Sie ist so groß wie ein Ei.', 'Die zweite Perle. Im Wasser hinter euch bewegt sich etwas!', 'Die dritte Perle! Und jetzt taucht auf, was sie bewacht hat!'],
      then: 'Besiegt die Ertrunkenen', won: 'Drei Perlen. Corvin schuldet euch etwas, und das weiß er auch.',
    },
    {
      id: 'sanctum_water', kind: 'traces', by: 'maera', name: 'Wasser für die Toten', what: 'Krüge', sites: ['q_sanctum_water'], beats: ['sleepers', 'falling', 'guard'],
      why: 'Für ihre Gebete braucht Maera Wasser aus dem Heiligtum. Den letzten Krug hat sie im Halbschlaf zu Tee gekocht. Drei volle Krüge stehen noch dort.',
      mark: { look: 'urn', prompt: 'Krug mitnehmen', hold: 1.2 },
      goal: 'Holt die Wasserkrüge', found: ['Der erste Krug ist voll und dicht.', 'Der zweite tropft ein bisschen. Die Tropfen locken Verlorene an!', 'Der dritte Krug! Jetzt nur nichts verschütten, sie greifen an!'],
      then: 'Besiegt die Verlorenen', won: 'Drei Krüge, kaum etwas verschüttet. Schreibt Maera besser „Kein Tee“ darauf.',
    },
    {
      id: 'sanctum_fishers', kind: 'free', by: 'talla', name: 'Das leere Boot', what: 'Fischer', sites: ['q_sanctum_fishers'], beats: ['lure', 'winch', 'ally'],
      why: 'Am Ufer ist ein leeres Fischerboot angetrieben. Ertrunkene haben die drei Fischer ins Heiligtum verschleppt, und zu Hause warten ihre Kinder.',
      mark: CAGE,
      goal: 'Befreit die Fischer', found: ['Der erste Fischer ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Fischer zurück', won: 'Die Fischer sind in Sicherheit. Heute Abend gibt es Fisch!',
    },
    {
      id: 'sanctum_pilgrims', kind: 'free', by: 'maera', name: 'Sie wollten nur beten', what: 'Pilger', sites: ['q_sanctum_pilgrims'], beats: ['sleepers', 'flood', 'runner'],
      why: 'Drei Pilger wollten im Heiligtum für ihre Toten beten. Maera hat ihnen davon abgeraten, aber sie sind trotzdem gegangen. Jetzt sitzen sie in Käfigen.',
      mark: CAGE,
      goal: 'Befreit die Pilger', found: ['Der erste Pilger ist frei. Er entschuldigt sich.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Pilger zurück', won: 'Die Pilger sind in Sicherheit. Beten können sie auch bei Maera.',
    },
    {
      id: 'sanctum_painters', kind: 'free', by: 'ysolde', name: 'Ysoldes Zeichner', what: 'Zeichner', sites: ['q_sanctum_painters'], beats: ['clues', 'duel', 'levers'],
      why: 'Drei Zeichner wollten für Ysoldes Buch die Bilder im Heiligtum abmalen. Keiner von ihnen ist zurück, und Ysolde macht sich große Vorwürfe.',
      mark: CAGE,
      goal: 'Befreit die Zeichner', found: ['Der erste Zeichner ist frei. Sein Papier ist leider nass.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Zeichner zurück', won: 'Die Zeichner sind in Sicherheit. Eine Zeichnung ist sogar trocken geblieben.',
    },
    {
      id: 'sanctum_altars', kind: 'seals', by: 'maera', name: 'Altäre in der Tiefe', what: 'Altäre', sites: ['q_sanctum_altars'], beats: ['nest', 'sleepers', 'whirl'],
      why: 'An drei Altären steigen jede Nacht neue Ertrunkene aus dem Wasser. Maera kommt mit dem Beten nicht mehr nach. Zerstört die Altäre!',
      mark: { look: 'altar', prompt: '' },
      goal: 'Zerstört die Altäre', found: ['Ein Altar ist zerstört. Zwei stehen noch.', 'Zwei sind zerstört. Einer steht noch.', 'Alle Altäre sind zerstört! Die letzten Ertrunkenen kommen. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Hier steigt niemand mehr aus dem Wasser.',
    },
    {
      id: 'sanctum_crystals', kind: 'seals', by: 'brannoc', name: 'Eiskalte Kristalle', what: 'Kristalle', sites: ['q_sanctum_crystals'], beats: ['falling', 'lure', 'duel'],
      why: 'Drei blaue Kristalle machen das Wasser im Heiligtum eiskalt. Davon wird Metall spröde, sagt Brannoc, und dann brechen eure Waffen. Zerschlagt sie!',
      mark: { look: 'crystal_blue', prompt: '' },
      goal: 'Zerschlagt die Kristalle', found: ['Ein Kristall ist zersprungen. Zwei fehlen noch.', 'Zwei sind zersprungen. Einer fehlt noch.', 'Alle Kristalle sind zersprungen! Das Klirren hört jeder. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Das Wasser wird wärmer. Baden würde Brannoc darin trotzdem nicht.',
    },
    {
      id: 'sanctum_ferryman', kind: 'hunt', by: 'talla', name: 'Der Fährmann', what: 'Kämpfe', sites: ['q_sanctum_ferryman'], beats: ['lure', 'bridge', 'flood'], foe: 'ferryman',
      why: 'Ein ertrunkener Fährmann bietet Reisenden an, sie überzusetzen. In der Mitte versenkt er dann sein Boot. Talla will, dass das aufhört.',
      goal: 'Findet den Fährmann', found: ['Er taucht unter! Folgt der nassen Spur.', 'Er ist verletzt und taucht noch einmal unter!'],
      won: 'Der Fährmann ist besiegt. Sein Boot fährt nie wieder.',
    },
    {
      id: 'sanctum_liar', kind: 'hunt', by: 'maera', name: 'Der falsche Priester', what: 'Kämpfe', sites: ['q_sanctum_liar'], beats: ['ally', 'clues', 'duel'], foe: 'liar',
      why: 'Ein toter Priester verspricht den Ertrunkenen, dass sie wieder leben, wenn sie ihm Reisende bringen. Das ist gelogen, und Maera ist richtig wütend.',
      goal: 'Findet den falschen Priester', found: ['Er läuft weg! Folgt seiner Spur.', 'Er hat keine Ausreden mehr und läuft noch einmal weg!'],
      won: 'Der falsche Priester ist besiegt. Die Ertrunkenen hören nicht mehr auf ihn.',
    },
    {
      id: 'sanctum_shell', kind: 'hunt', by: 'veyra', name: 'Der Muschelriese', what: 'Kämpfe', sites: ['q_sanctum_shell'], beats: ['sleepers', 'falling', 'whirl'], foe: 'shellback',
      why: 'Ein Koloss voller Muscheln liegt im Heiligtum herum und versperrt mit seinem Bauch den Weg. Weckt ihn auf, dann muss er wenigstens aufstehen.',
      goal: 'Findet den Muschelriesen', found: ['Er sucht sich einen anderen Schlafplatz! Folgt ihm.', 'Er bröckelt schon und stapft noch einmal davon!'],
      won: 'Der Muschelriese ist besiegt, und der Weg ist wieder breit genug.',
    },
    {
      id: 'sanctum_visit', kind: 'escort', by: 'ysolde', name: 'Ysoldes großer Ausflug', what: 'Inschriften', sites: ['q_sanctum_visit'], beats: ['levers', 'sleepers', 'falling'],
      why: 'Seit zwanzig Jahren will Ysolde die drei Inschriften im Heiligtum lesen. Sie kann weder schwimmen noch kämpfen. Bringt sie hin und heil zurück!',
      mark: { look: 'rune_stone', prompt: '', npc: 'ysolde' },
      goal: 'Bringt Ysolde zu den Inschriften', found: ['Ysolde hat die erste Inschrift abgeschrieben. Sie redet ohne Pause.', 'Auch die zweite ist abgeschrieben. Eine fehlt noch.', 'Alle drei sind abgeschrieben. Ysolde möchte trotzdem noch bleiben. Nein!'],
      then: 'Bringt Ysolde zum Portal', won: 'Ysolde ist wieder zu Hause und schreibt schon. Trocken geblieben ist sie auch.',
    },
    {
      id: 'sanctum_boat', kind: 'hold', by: 'corvin', name: 'Corvins Lieferung', what: 'Holzstapel', sites: ['q_sanctum_boat'], beats: ['runner', 'nest', 'guard'],
      why: 'Ein Boot bringt Ware für Corvin und findet im Dunkeln das Ufer nicht. Ein großes Feuer hilft ihm. Was geliefert wird, will Corvin nicht sagen.',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Der erste Stapel ist halbwegs trocken. Einen braucht ihr noch.', 'Das reicht. Zündet das Feuer an!', 'Das Feuer brennt!'],
      then: 'Haltet das Feuer am Brennen', won: 'Das Boot ist da. Geladen hat es drei Säcke Zwiebeln.',
    },
    {
      id: 'sanctum_copper', kind: 'salvage', by: 'brannoc', name: 'Ein Dach für die Schmiede', what: 'Kisten', sites: ['q_sanctum_copper'], beats: ['winch', 'falling', 'lure'],
      why: 'Bei Brannoc regnet es durch das Dach in die Glut. Im Heiligtum stehen drei Kisten mit Kupferplatten vom alten Tempeldach. Die hätte er gern.',
      mark: { look: 'crate', prompt: 'Kiste hochheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Karren', found: ['Die erste Kiste ist auf dem Karren. Kupfer ist ganz schön schwer.', 'Zwei Kisten sind auf dem Karren. Eine fehlt noch.', 'Alle Kisten sind verladen. Jetzt greifen sie den Karren an!'],
      then: 'Verteidigt den Karren', won: 'Das Kupfer reicht. Ab morgen bleibt Brannocs Feuer trocken.',
    },
    {
      id: 'sanctum_blackwater', kind: 'dark', by: 'veyra', name: 'Schwarzes Wasser', what: 'Risse', sites: ['q_sanctum_blackwater'], beats: ['nest', 'guard', 'duel'],
      why: 'Aus drei Rissen läuft Finsternis ins Wasser, und die Fische werden schwarz. Schließt so viele, wie ihr schafft. Es wird dort schnell dunkler!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt die Risse', found: ['Ein Riss ist zu. Zwei sind noch offen.', 'Zwei Risse sind zu. Einer ist noch offen.', 'Alle drei Risse sind zu!'],
      then: 'Schließt weitere Risse oder kehrt heim', won: 'Das Wasser wird wieder klar. Die Fische brauchen noch etwas länger.',
    },
  ],
  back: sanctumBack,
  wish: { from: 1, quest: {
    id: 'sanctum_talla', kind: 'traces', by: 'talla', name: 'Tallas alte Schüler', what: 'Waffen', sites: ['q_sanctum_talla'], beats: ['duel', 'lure', 'ally'],
    why: 'Drei frühere Schüler von Talla sind im Heiligtum gestorben. Ihre Waffen liegen dort. Talla will sie im Hof aufhängen, damit keiner sie vergisst.',
    mark: { look: 'weapon_rack', prompt: 'Waffe mitnehmen', hold: 1.4 },
    goal: 'Sucht die Waffen der Schüler', found: ['Das Schwert von Jonna. Es ist noch immer scharf.', 'Der Bogen von Pell. Hinter euch platscht es!', 'Die Axt von Oda. Und da kommen die, gegen die sie gekämpft hat!'],
    then: 'Besiegt die Ertrunkenen', won: 'Jonna, Pell und Oda. Bringt ihre Waffen zu Talla.',
  } },
};
