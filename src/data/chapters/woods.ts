/** Kapitel 1: Die Verlorenen Wälder. Erst den Weg durch den Nebel finden, dann erfahren, wo der Hirsch schläft, dann zu ihm durchkommen. */
import type { ChapterDef } from './types';

export const woods: ChapterDef = {
  region: 'woods', bossLevel: 5,
  stages: [
    {
      level: 1, name: 'Der Waldrand',
      story: {
        id: 'woods_fog', kind: 'traces', by: 'veyra', name: 'Die Wegsteine', what: 'Wegsteine', sites: ['q_woods_fog'], beats: ['clues', 'bridge', 'ally'],
        acts: [{ look: 'rune_stone', line: 'Findet den echten Wegstein', call: 'Hier stehen mehrere Steine. Nur einer summt und glimmt!' }, { done: 'Ein Riesenbaum fällt über den Graben!' }, { npc: 'woodcutter', name: 'Der Holzfäller', call: 'Dort kämpft schon jemand. Helft ihm!' }],
        why: 'Der Nebel führt jeden im Kreis. Wo ein Wegstein leuchtet, weicht er zurück, und ihr kommt tiefer in den Wald.',
        mark: { look: 'rune_stone', prompt: 'Wegstein entzünden', hold: 1.4, lit: true },
        goal: 'Entzündet die Wegsteine', found: ['Das war der echte Wegstein. Der Nebel weicht zurück!', 'Der zweite leuchtet, und ein Riesenbaum fällt über den Graben. Geht über den Stamm!', 'Alle Wegsteine leuchten. Das Licht lockt Verlorene an!'],
        then: 'Beschützt den letzten Wegstein', won: 'Der Weg in den Wald ist frei!',
      },
    },
    {
      level: 2, name: 'Der Holzfällerweg',
      story: {
        id: 'woods_cutters', kind: 'free', by: 'talla', name: 'Die verschwundenen Holzfäller', what: 'Holzfäller', sites: ['q_woods_cutters'], beats: ['sleepers', 'lure', 'winch'],
        acts: [{ foe: 'lost', call: 'Die Wächter schlafen. Geht langsam, dann wachen sie nicht auf!' }, { look: 'log', call: 'Lockt die Gegner vor die Holzstapel und schlagt die Keile weg!' }, { look: 'cage', line: 'Kurbelt den Käfig herunter', prompt: 'Kurbel drehen' }],
        why: 'Drei Holzfäller sitzen im Kahlschlag in Käfigen. Sie kennen jeden Pfad und wissen, wo der Hohle Hirsch schläft.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Holzfäller', found: ['Der erste Holzfäller ist frei. Er kommt mit euch.', 'Der zweite ist frei. Der dritte hängt am Holzkran!', 'Alle drei sind frei. Bringt sie zum Sägeplatz, dort geht das Portal auf!'],
        then: 'Bringt die Holzfäller zum Sägeplatz', won: 'Die Holzfäller sagen: „Der Hirsch schläft auf der Geweihlichtung!“',
      },
    },
    {
      level: 3, name: 'Das Revier des Jägers',
      story: {
        id: 'woods_hunter', kind: 'hunt', by: 'veyra', name: 'Der Rabenjäger', what: 'Kämpfe', sites: ['q_woods_hunter'], beats: ['lure', 'falling', 'duel'],
        acts: [{ look: 'cage', call: 'Seine Fallen stehen noch offen. Lockt ihn hinein!' }, { call: 'Er schießt von oben! Bleibt nicht stehen!' }, { name: 'Der Rabenjäger' }], foe: 'raven_hunter',
        why: 'Der Rabenjäger hat die Holzfäller als Köder benutzt. Er lauert jedem auf, der zur Geweihlichtung will, also stellt ihn zuerst.',
        goal: 'Findet den Rabenjäger', found: ['Er flieht! Passt auf, er schießt von oben in den Graben.', 'Er ist schwer verletzt und flieht zu seinem Turm!'],
        won: 'Der Rabenjäger ist besiegt. Niemand lauert euch mehr auf.',
      },
    },
    {
      level: 4, name: 'Die Dornenhecke',
      story: {
        id: 'woods_thorns', kind: 'seals', by: 'ysolde', name: 'Die Dornensiegel', what: 'Dornensiegel', sites: ['q_woods_thorns'], beats: ['nest', 'levers', 'duel'],
        acts: [{ look: 'thorns', line: 'Zerschlagt die Dornennester' }, { look: 'rune_stone', line: 'Berührt die Steine in der richtigen Reihenfolge' }, { foe: 'thorn_beast', name: 'Die Heckenmutter', call: 'Die Heckenmutter bewacht das letzte Siegel!' }],
        why: 'Eine Hecke aus Dornen versperrt die Geweihlichtung. Drei Siegel halten sie am Leben, und jedes ist anders geschützt.',
        mark: { look: 'altar', prompt: '' },
        goal: 'Brecht die Dornensiegel', found: ['Das erste Dornensiegel ist gebrochen. Zwei fehlen noch.', 'Zwei sind gebrochen. Das letzte liegt mitten in der Hecke.', 'Alle Siegel sind gebrochen! Die Hecke verdorrt und gibt einen Weg frei. Lauft!'],
        then: 'Lauft durch die Lücke in der Hecke', won: 'Die Hecke ist tot. Der Weg zum Hirsch ist frei!',
      },
    },
  ],
  boss: {
    id: 'woods_stag', kind: 'boss', by: 'veyra', name: 'Der Hohle Hirsch', what: 'Boss', sites: ['q_woods_stag'],
    why: 'Der Hirsch hat den ersten Splitter der Sonne verschluckt. Zwei Wege führen zu seiner Lichtung, und nichts versperrt sie mehr.',
    goal: 'Geht zum Hohlen Hirsch', found: [], won: '',
  },
  pool: [
    {
      id: 'woods_letters', kind: 'traces', by: 'corvin', name: 'Der verlorene Postsack', what: 'Briefe', sites: ['q_woods_letters'], beats: ['ally', 'sleepers', 'runner'],
    acts: [{ npc: 'merchant', name: 'Der Bote', call: 'Der Bote lebt noch und wehrt sich. Helft ihm!' }, { foe: 'lost', call: 'Sie schlafen auf der Sandbank. Geht langsam!' }, { foe: 'shadow_hunter', name: 'Der Briefdieb', call: 'Er hat Corvins Brief! Hinterher!' }],
      why: 'Ein Bote ist mit drei Briefen durch den Totenbach geflohen und hat sie alle verloren. Einer ist für Corvin, und er fragt jeden Tag danach.',
      mark: { look: 'crate', prompt: 'Nach Briefen suchen', hold: 1.2 },
      goal: 'Sucht die verlorenen Briefe', found: ['Der erste Brief! Er ist an Brannoc.', 'Der zweite ist an Maera, und niemand ist aufgewacht.', 'Ihr habt den Dieb erwischt! Der Brief ist an Corvin.'],
      then: 'Besiegt die Verfolger', won: 'Ihr habt alle Briefe, und niemand folgt euch mehr.',
    },
    {
      id: 'woods_herbs', kind: 'escort', by: 'maera', name: 'Kräuter für Maera', what: 'Kräuterbeete', sites: ['q_woods_herbs'], beats: ['sleepers', 'nest', 'clues'],
    acts: [{ foe: 'lost', call: 'Im Hof schlafen Verlorene. Geht langsam, Maera ist ganz leise.' }, { look: 'roots', line: 'Reißt das giftige Unkraut aus' }, { look: 'mushroom_glow', line: 'Findet mit Maera das richtige Kraut' }],
      why: 'Maeras Kräuter wachsen im alten Klostergarten, und nur sie erkennt die richtigen. Sie kämpft nicht, also passt gut auf sie auf!',
      mark: { look: 'mushroom_glow', prompt: '', npc: 'maera' },
      talk: [
        'Früher haben hier Mönche gewohnt. Ihr Garten blüht noch, und das ist unser Glück.',
        'Leise durch den Kreuzgang! Ich bin selbst so müde, dass ich mich fast dazulegen würde.',
        'Im Glashaus wächst das beste Kraut. Leider sehen dort alle Pflanzen fast gleich aus.',
        'Ich habe alles. Dort hinten ist das Gartentor, gleich sind wir zu Hause.',
      ],
      goal: 'Bringt Maera zu den Kräutern', found: ['Maera hat das erste Beet gepflückt. Und kurz gegähnt.', 'Maera hat zwei Beete gepflückt. Eines fehlt noch.', 'Maera hat alle Kräuter. Bringt sie zum Gartentor!'],
      then: 'Bringt Maera zum Gartentor', won: 'Maera ist wieder zu Hause, und die Kräuter sind es auch.',
    },
    {
      id: 'woods_wagon', kind: 'free', by: 'talla', name: 'Die gefangenen Fuhrleute', what: 'Fuhrleute', sites: ['q_woods_wagon'], beats: ['runner', 'bridge', 'duel'],
    acts: [{ foe: 'shadow_hunter', name: 'Der Schlüsseldieb', call: 'Er rennt mit dem Käfigschlüssel weg!' }, { done: 'Die Brücke hält wieder. Geht hinüber!' }, { foe: 'cursed_knight', name: 'Der tote Zöllner', call: 'Der tote Zöllner lässt niemanden vorbei!' }],
      why: 'Verlorene haben an der Furt einen Wagen überfallen und die Leute eingesperrt. Ohne sie kommt kein Mehl in den Hof.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Fuhrleute', found: ['Ihr habt den Schlüssel, und der erste Fuhrmann ist frei.', 'Zwei sind frei. Der Fuhrmann hat die Brücke repariert. Geht hinüber!', 'Alle drei sind frei. Bringt sie zum anderen Ufer!'],
      then: 'Bringt die Fuhrleute zum Anleger', won: 'Alle Fuhrleute sind in Sicherheit. Morgen gibt es wieder Brot!',
    },
    {
      id: 'woods_flour', kind: 'salvage', by: 'corvin', name: 'Mehl für den Hof', what: 'Mehlkisten', sites: ['q_woods_flour'], beats: ['winch', 'nest', 'lure'],
    acts: [{ look: 'crate', line: 'Kurbelt die Kiste aus dem Bach', prompt: 'Kurbel drehen' }, { look: 'flour_sacks', line: 'Zerschlagt die Nester im Mehl' }, { look: 'flour_sacks', call: 'Mehlstaub brennt! Lockt die Gegner zu den Säcken und schlagt darauf!' }],
      why: 'An der Mühle liegen drei Kisten Mehl, und Corvin hat sie schon bezahlt. Ein Karren fährt mit euch mit. Die Kisten sind schwer!',
      mark: { look: 'crate', prompt: 'Kiste hochheben', hold: 0.8 },
      goal: 'Bringt das Mehl zum Karren', found: ['Die erste Kiste ist aus dem Bach und auf dem Karren.', 'Zwei Kisten sind auf dem Karren. Eine steht noch in der Scheune.', 'Das Mehl ist verladen. Aber jetzt greifen Verlorene den Karren an!'],
      then: 'Verteidigt den Karren', won: 'Das Mehl ist gerettet. Talla will gleich damit backen. Oje.',
    },
    {
      id: 'woods_scouts', kind: 'free', by: 'talla', name: 'Tallas Späher', what: 'Späher', sites: ['q_woods_scouts'], beats: ['levers', 'falling', 'ally'],
    acts: [{ look: 'brazier', line: 'Entzündet die Signalfeuer der Reihe nach', prompt: 'Signalfeuer entzünden' }, { call: 'Sie werfen Steine vom Turm! Lauft durch die Bresche!' }, { npc: 'woodcutter', name: 'Tallas Späher', call: 'Der dritte Späher hat sich selbst befreit. Helft ihm!' }],
      why: 'Talla hat drei Späher zum alten Grenzwall geschickt, und keiner kam zurück. Verlorene halten sie dort gefangen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Späher', found: ['Der erste Späher ist frei. Er kommt mit euch.', 'Zwei sind frei. Der dritte wehrt sich oben am Turm. Helft ihm!', 'Alle drei sind frei. Bringt sie zum letzten Turm!'],
      then: 'Bringt die Späher zum letzten Turm', won: 'Alle Späher sind in Sicherheit. Talla wird jubeln!',
    },
    {
      id: 'woods_graves', kind: 'hold', by: 'maera', name: 'Unruhige Gräber', what: 'Holzstapel', sites: ['q_woods_graves'], beats: ['sleepers', 'clues', 'nest'],
    acts: [{ foe: 'lost', call: 'Zwischen den Gräbern schlafen Tote. Geht langsam!' }, { look: 'coffin', line: 'Sucht den Sarg mit trockenem Holz', call: 'Nur in einem Sarg liegt trockenes Holz. Achtet auf die Kerzen!' }, null],
      why: 'Aus drei Grabhügeln steigen jede Nacht neue Verlorene. Ein Feuer mit Glut aus unserem Hof gibt den Toten Ruhe, wenn es lange genug brennt.',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das Holz ist trocken, und die Toten schlafen weiter. Einen Stapel braucht ihr noch.', 'Das reicht. Bringt das Holz hinauf zu den Grabhügeln!', 'Das Feuer brennt!'],
      then: 'Haltet das Feuer am Brennen', won: 'Aus diesen Gräbern steht niemand mehr auf.',
    },
    {
      id: 'woods_roots', kind: 'seals', by: 'veyra', name: 'Faule Wurzeln', what: 'Wurzeln', sites: ['q_woods_roots'], beats: ['falling', 'nest', 'winch'],
    acts: [{ call: 'Vom kranken Baum tropft Gift. Weicht aus!' }, { look: 'roots', line: 'Zerschlagt die Brutwurzeln' }, { look: 'gearwork', line: 'Kurbelt das alte Wehr hoch', prompt: 'Wehr hochkurbeln', done: 'Das saubere Wasser spült die Wurzel weg!' }],
      why: 'Drei kranke Wurzeln vergiften den Bach, aus dem der Hof sein Wasser holt. Folgt ihm bis zur Quelle!',
      mark: { look: 'roots', prompt: '' },
      goal: 'Zerstört die kranken Wurzeln', found: ['Die erste Wurzel ist zerstört. Zwei fehlen noch.', 'Zwei sind zerstört. Die letzte sitzt am alten Wehr.', 'Das Wasser hat die letzte Wurzel weggespült! Der Wald wehrt sich. Lauft zur Quelle!'],
      then: 'Lauft zur Quelle', won: 'Der Bach wird wieder klar.',
    },
    {
      id: 'woods_greymaw', kind: 'hunt', by: 'brannoc', name: 'Graumähne', what: 'Kämpfe', sites: ['q_woods_greymaw'], beats: ['bridge', 'lure', 'duel'],
    acts: [{ call: 'Sie will durch die Scheune!', done: 'Graumähne hat die Wand durchbrochen!' }, { look: 'fence', call: 'Lockt sie in die spitzen Zäune!' }, { name: 'Graumähne' }], foe: 'greymaw',
      why: 'Eine riesige Dornenbestie rennt auf den Weiden Zäune um. Brannoc will sie weghaben, bevor sie den Hof findet.',
      goal: 'Findet Graumähne', found: ['Sie ist durch die Scheune gebrochen! Geht durch das Loch hinterher.', 'Sie blutet und läuft auf die letzte Weide!'],
      won: 'Graumähne ist besiegt. Der Hof ist sicher.',
    },
    {
      id: 'woods_piper', kind: 'hunt', by: 'veyra', name: 'Die Nebelfrau', what: 'Kämpfe', sites: ['q_woods_piper'], beats: ['clues', 'sleepers', 'nest'],
    acts: [{ look: 'candles', call: 'Drei Frauen singen. Nur bei der echten bewegt sich das Wasser!' }, { foe: 'lost', call: 'Ihr Gesang hat sie eingeschläfert. Geht langsam!' }, { look: 'mushroom_glow', line: 'Zerschlagt ihre Irrlichter' }], foe: 'fogwife',
      why: 'Eine Nebelhexe singt im Moor, und wer ihr folgt, kommt nicht wieder. Bringt sie zum Schweigen.',
      goal: 'Findet die Nebelfrau', found: ['Das war die echte! Sie löst sich in Nebel auf. Folgt den Stegen.', 'Sie wird schwächer und flieht noch einmal!'],
      won: 'Die Nebelfrau singt nicht mehr.',
    },
  ],
};
