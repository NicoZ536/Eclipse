/** Kapitel 1: Die Verlorenen Wälder. Erst den Weg durch den Nebel finden, dann erfahren, wo der Hirsch schläft, dann zu ihm durchkommen. */
import type { ChapterDef } from './types';

export const woods: ChapterDef = {
  region: 'woods', bossLevel: 5,
  stages: [
    {
      level: 1, name: 'Der Waldrand',
      story: {
        id: 'woods_fog', kind: 'traces', by: 'veyra', name: 'Die Wegsteine', what: 'Wegsteine', sites: ['w_hoefe', 'w_see', 'w_hang'],
        why: 'Der Nebel führt jeden im Kreis. Wo ein Wegstein leuchtet, weicht er zurück, und ihr kommt tiefer in den Wald.',
        mark: { look: 'rune_stone', prompt: 'Wegstein entzünden', hold: 1.4, lit: true },
        goal: 'Entzündet die Wegsteine', found: ['Der erste Wegstein leuchtet. Der Nebel weicht zurück!', 'Der zweite leuchtet. Das Licht lockt Verlorene an!', 'Alle Wegsteine leuchten. Jetzt kommen sie von überall!'],
        then: 'Beschützt den letzten Wegstein', won: 'Der Weg in den Wald ist frei!',
      },
    },
    {
      level: 2, name: 'Der Holzfällerweg',
      story: {
        id: 'woods_cutters', kind: 'free', by: 'talla', name: 'Die verschwundenen Holzfäller', what: 'Holzfäller', sites: ['w_moor', 'w_grat', 'w_bach'],
        why: 'Drei Holzfäller sitzen im Wald in Käfigen. Sie kennen jeden Pfad und wissen, wo der Hohle Hirsch schläft.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Holzfäller', found: ['Der erste Holzfäller ist frei. Er bleibt bei euch.', 'Der zweite ist frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
        then: 'Bringt die Holzfäller zurück', won: 'Die Holzfäller sagen: „Der Hirsch schläft auf der Geweihlichtung!“',
      },
    },
    {
      level: 3, name: 'Das Revier des Jägers',
      story: {
        id: 'woods_hunter', kind: 'hunt', by: 'veyra', name: 'Der Rabenjäger', what: 'Kämpfe', sites: ['w_strasse', 'w_hang'], foe: 'raven_hunter',
        why: 'Der Rabenjäger hat die Holzfäller als Köder benutzt. Er lauert jedem auf, der zur Geweihlichtung will, also stellt ihn zuerst.',
        goal: 'Findet den Rabenjäger', found: ['Er flieht! Folgt seiner Spur.', 'Er ist schwer verletzt und flieht noch einmal!'],
        won: 'Der Rabenjäger ist besiegt. Niemand lauert euch mehr auf.',
      },
    },
    {
      level: 4, name: 'Die Dornenhecke',
      story: {
        id: 'woods_thorns', kind: 'seals', by: 'ysolde', name: 'Die Dornensiegel', what: 'Dornensiegel', sites: ['w_grat', 'w_bach', 'w_moor'],
        why: 'Eine Hecke aus Dornen versperrt die Geweihlichtung. Drei Siegel halten sie am Leben, und Verlorene bewachen jedes davon.',
        mark: { look: 'altar', prompt: '' },
        goal: 'Brecht die Dornensiegel', found: ['Ein Dornensiegel ist gebrochen. Zwei fehlen noch.', 'Zwei sind gebrochen. Eines fehlt noch.', 'Alle Siegel sind gebrochen! Der ganze Wald ist wach. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Die Hecke verdorrt. Der Weg zum Hirsch ist frei!',
      },
    },
  ],
  boss: {
    id: 'woods_stag', kind: 'boss', by: 'veyra', name: 'Der Hohle Hirsch', what: 'Boss', sites: ['w_hirsch_1', 'w_hirsch_2', 'w_hirsch_3'],
    why: 'Der Hirsch hat den ersten Splitter der Sonne verschluckt. Ihr kennt den Weg zu ihm, und nichts versperrt ihn mehr.',
    goal: 'Geht zum Hohlen Hirsch', found: [], won: '',
  },
  pool: [
    {
      id: 'woods_letters', kind: 'traces', by: 'corvin', name: 'Der verlorene Postsack', what: 'Briefe', sites: ['w_heimweg', 'w_moor'],
      why: 'Ein Bote hat auf der Flucht drei Briefe an den Hof verloren. Einer ist für Corvin, und er fragt jeden Tag danach.',
      mark: { look: 'crate', prompt: 'Nach Briefen suchen', hold: 1.2 },
      goal: 'Sucht die verlorenen Briefe', found: ['Der erste Brief! Er ist an Brannoc.', 'Der zweite ist an Maera. Hinter euch knackt es!', 'Der dritte ist an Corvin. Jemand hat euch beobachtet!'],
      then: 'Besiegt die Verfolger', won: 'Ihr habt alle Briefe und niemand folgt euch mehr.',
    },
    {
      id: 'woods_herbs', kind: 'escort', by: 'maera', name: 'Kräuter für Maera', what: 'Kräuterbeete', sites: ['w_grat', 'w_hoefe'],
      why: 'Maera braucht frische Kräuter für ihre Tränke, und nur sie erkennt die richtigen. Sie kämpft nicht, also passt gut auf sie auf!',
      mark: { look: 'mushroom_glow', prompt: '', npc: 'maera' },
      goal: 'Bringt Maera zu den Kräutern', found: ['Maera hat das erste Beet gepflückt. Und kurz gegähnt.', 'Maera hat zwei Beete gepflückt. Eines fehlt noch.', 'Maera hat alle Kräuter. Bringt sie zurück!'],
      then: 'Bringt Maera zum Portal', won: 'Maera ist wieder zu Hause, und die Kräuter sind es auch.',
    },
    {
      id: 'woods_wagon', kind: 'free', by: 'talla', name: 'Die gefangenen Fuhrleute', what: 'Fuhrleute', sites: ['w_heimweg', 'w_see'],
      why: 'Die Verlorenen haben einen Wagen überfallen und die Leute eingesperrt. Ohne sie kommt kein Mehl in den Hof.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Fuhrleute', found: ['Der erste Fuhrmann ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Fuhrleute zurück', won: 'Alle Fuhrleute sind in Sicherheit. Morgen gibt es wieder Brot!',
    },
    {
      id: 'woods_flour', kind: 'salvage', by: 'corvin', name: 'Mehl für den Hof', what: 'Mehlkisten', sites: ['w_heimweg', 'w_see', 'w_bach'],
      why: 'Im Wald ist ein Karren voll Mehl umgekippt. Corvin hat es schon bezahlt, also will er es auch haben. Die Kisten sind schwer!',
      mark: { look: 'crate', prompt: 'Kiste hochheben', hold: 0.8 },
      goal: 'Bringt das Mehl zum Karren', found: ['Die erste Kiste ist auf dem Karren.', 'Zwei Kisten sind auf dem Karren. Eine fehlt noch.', 'Das Mehl ist verladen. Aber jetzt greifen Verlorene den Karren an!'],
      then: 'Verteidigt den Karren', won: 'Das Mehl ist gerettet. Talla will gleich damit backen. Oje.',
    },
    {
      id: 'woods_scouts', kind: 'free', by: 'talla', name: 'Tallas Späher', what: 'Späher', sites: ['w_bach', 'w_hang'],
      why: 'Talla hat drei Späher losgeschickt, und keiner kam zurück. Sie sitzen in Käfigen und brauchen eure Hilfe.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Späher', found: ['Der erste Späher ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Späher zurück', won: 'Alle Späher sind in Sicherheit. Talla wird jubeln!',
    },
    {
      id: 'woods_graves', kind: 'hold', by: 'maera', name: 'Unruhige Gräber', what: 'Holzstapel', sites: ['w_see', 'w_hoefe'], rooms: ['', '', 'Lichtung der Hügelgräber'],
      why: 'Aus drei Grabhügeln steigen jede Nacht neue Verlorene. Ein Feuer mit Glut aus unserem Hof gibt den Toten Ruhe, wenn es lange genug brennt.',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das Holz ist trocken. Einen Stapel braucht ihr noch.', 'Das reicht. Bringt das Holz zu den Grabhügeln!', 'Das Feuer brennt!'],
      then: 'Haltet das Feuer am Brennen', won: 'Aus diesen Gräbern steht niemand mehr auf.',
    },
    {
      id: 'woods_roots', kind: 'seals', by: 'veyra', name: 'Faule Wurzeln', what: 'Wurzeln', sites: ['w_hang', 'w_moor'],
      why: 'Drei kranke Wurzeln vergiften den Bach, aus dem der Hof sein Wasser holt. Verlorene bewachen sie.',
      mark: { look: 'roots', prompt: '' },
      goal: 'Zerstört die kranken Wurzeln', found: ['Die erste Wurzel ist zerstört. Zwei fehlen noch.', 'Zwei sind zerstört. Eine fehlt noch.', 'Alle Wurzeln sind zerstört! Der Wald wehrt sich. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Der Bach wird wieder klar.',
    },
    {
      id: 'woods_greymaw', kind: 'hunt', by: 'brannoc', name: 'Graumähne', what: 'Kämpfe', sites: ['w_hoefe', 'w_grat'], foe: 'greymaw',
      why: 'Eine riesige Dornenbestie rennt am Waldrand Zäune um. Brannoc will sie weghaben, bevor sie den Hof findet.',
      goal: 'Findet Graumähne', found: ['Sie läuft davon! Folgt ihrer Spur.', 'Sie blutet und läuft noch einmal davon!'],
      won: 'Graumähne ist besiegt. Der Hof ist sicher.',
    },
    {
      id: 'woods_piper', kind: 'hunt', by: 'veyra', name: 'Die Nebelfrau', what: 'Kämpfe', sites: ['w_moor', 'w_heimweg'], foe: 'fogwife',
      why: 'Eine Nebelhexe singt am Weg, und wer ihr folgt, kommt nicht wieder. Bringt sie zum Schweigen.',
      goal: 'Findet die Nebelfrau', found: ['Sie löst sich in Nebel auf! Folgt ihrer Spur.', 'Sie wird schwächer und flieht noch einmal!'],
      won: 'Die Nebelfrau singt nicht mehr.',
    },
  ],
};
