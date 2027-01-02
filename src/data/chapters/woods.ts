/** Kapitel 1: Die Verlorenen Wälder. Erst den Weg durch den Nebel finden, dann erfahren, wo der Hirsch schläft, dann zu ihm durchkommen. */
import type { ChapterDef } from './types';

export const woods: ChapterDef = {
  region: 'woods', bossLevel: 5,
  stages: [
    {
      level: 1, name: 'Der Waldrand',
      story: {
        id: 'woods_fog', kind: 'traces', by: 'veyra', name: 'Die Wegsteine', what: 'Wegsteine', sites: ['q_woods_fog'], beats: ['clues', 'bridge', 'ally'],
        acts: [{ line: 'Folgt der Spur zum echten Wegstein', call: 'Hier stehen mehrere Wegsteine. Nur zum echten führt eine Spur!' }, { mode: 'giant', look: 'roots', prompt: 'Wurzeln durchhacken', call: 'Über den Graben kommt ihr nur, wenn der alte Riesenbaum fällt!', done: 'Der Riesenbaum liegt quer über dem Graben!' }, { npc: 'woodcutter', name: 'Der Holzfäller' }],
        why: 'Der Nebel führt jeden im Kreis. Wo ein Wegstein leuchtet, weicht er zurück, und ihr kommt tiefer in den Wald.',
        mark: { look: 'rune_stone', prompt: 'Wegstein entzünden', hold: 1.4, lit: true },
        goal: 'Entzündet die Wegsteine', found: ['Das war der echte Wegstein. Der Nebel weicht zurück!', 'Der zweite leuchtet. Geht über den Riesenbaum auf die andere Seite!', 'Alle Wegsteine leuchten. Das Licht lockt Verlorene an!'],
        then: 'Beschützt den letzten Wegstein', won: 'Der Weg in den Wald ist frei!',
      },
    },
    {
      level: 2, name: 'Der Holzfällerweg',
      story: {
        id: 'woods_cutters', kind: 'free', by: 'talla', name: 'Die verschwundenen Holzfäller', what: 'Holzfäller', sites: ['q_woods_cutters'], beats: ['sleepers', 'lure', 'winch'],
        acts: [null, { look: 'woodpile', line: 'Lockt die Gegner an die Holzstapel', call: 'Die Holzstapel sind nur verkeilt. Lockt die Gegner davor!' }, { mode: 'lower', line: 'Lasst den Käfig herunter', call: 'Der Käfig hängt am Holzkran. Dreht die Kurbel!' }],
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
        acts: [{ look: 'cage', call: 'Überall stehen seine Fallen. Lockt ihn selbst hinein!' }, { mode: 'arrow_rain', call: 'Von den Felsen fliegen Pfeile! Bleibt nicht stehen!' }, { mode: 'fury' }], foe: 'raven_hunter',
        why: 'Der Rabenjäger hat die Holzfäller als Köder benutzt. Er lauert jedem auf, der zur Geweihlichtung will, also stellt ihn zuerst.',
        goal: 'Findet den Rabenjäger', found: ['Er flieht! Passt auf, er schießt von oben in den Graben.', 'Er ist schwer verletzt und flieht zu seinem Turm!'],
        won: 'Der Rabenjäger ist besiegt. Niemand lauert euch mehr auf.',
      },
    },
    {
      level: 4, name: 'Die Dornenhecke',
      story: {
        id: 'woods_thorns', kind: 'seals', by: 'ysolde', name: 'Die Dornensiegel', what: 'Dornensiegel', sites: ['q_woods_thorns'], beats: ['nest', 'levers', 'duel'],
        acts: [{ look: 'thorns', line: 'Zerschlagt die Dornennester' }, { look: 'rune_stone', line: 'Berührt den leuchtenden Stein', prompt: 'Stein berühren', call: 'Berührt die Steine der Reihe nach. Der leuchtende ist als Nächster dran!' }, { foe: 'thorn_beast', name: 'Die Heckenmutter', mode: 'charge' }],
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
    acts: [{ npc: 'merchant', name: 'Der Bote' }, { line: 'Holt den Brief, ohne sie zu wecken' }, { name: 'Der Briefdieb' }],
      why: 'Ein Bote ist mit drei Briefen durch den Totenbach geflohen und hat sie alle verloren. Einer ist für Corvin, und er fragt jeden Tag danach.',
      mark: { look: 'crate', prompt: 'Nach Briefen suchen', hold: 1.2 },
      goal: 'Sucht die verlorenen Briefe', found: ['Der erste Brief! Er ist an Brannoc.', 'Der zweite ist an Maera, und niemand ist aufgewacht.', 'Ihr habt den Dieb erwischt! Der Brief ist an Corvin.'],
      then: 'Besiegt die Verfolger', won: 'Ihr habt alle Briefe, und niemand folgt euch mehr.',
    },
    {
      id: 'woods_herbs', kind: 'escort', by: 'maera', name: 'Kräuter für Maera', what: 'Kräuterbeete', sites: ['q_woods_herbs'], beats: ['sleepers', 'nest', 'clues'],
    acts: [{ line: 'Bleibt leise, bis Maera fertig ist', call: 'Im Hof schlafen Verlorene. Geht langsam, Maera ist auch ganz leise!' }, { look: 'roots', line: 'Zerschlagt das giftige Unkraut' }, { line: 'Zeigt Maera das richtige Kraut', call: 'Hier sehen alle Pflanzen gleich aus. Folgt der Spur zum richtigen Kraut!' }],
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
    acts: [{ name: 'Der Schlüsseldieb', line: 'Holt euch den Käfigschlüssel' }, { mode: 'bridge', call: 'Die Zollbrücke ist hochgezogen. Löst das Seil!', done: 'Die Zollbrücke liegt über dem Fluss!' }, { foe: 'cursed_knight', name: 'Der tote Zöllner', mode: 'guard' }],
      why: 'Verlorene haben an der Furt einen Wagen überfallen und die Leute eingesperrt. Ohne sie kommt kein Mehl in den Hof.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Fuhrleute', found: ['Ihr habt den Schlüssel, und der erste Fuhrmann ist frei.', 'Zwei sind frei. Der dritte sitzt drüben am Zollhaus. Geht über die Brücke!', 'Alle drei sind frei. Bringt sie zum Anleger!'],
      then: 'Bringt die Fuhrleute zum Anleger', won: 'Alle Fuhrleute sind in Sicherheit. Morgen gibt es wieder Brot!',
    },
    {
      id: 'woods_flour', kind: 'salvage', by: 'corvin', name: 'Mehl für den Hof', what: 'Mehlkisten', sites: ['q_woods_flour'], beats: ['winch', 'nest', 'lure'],
    acts: [{ mode: 'pool', line: 'Kurbelt die Kiste aus dem Bach', call: 'Die Kiste liegt im Bach. Dreht die Kurbel und haltet die Gegner fern!' }, { look: 'flour_sacks', line: 'Zerschlagt die Nester im Mehl' }, { look: 'flour_sacks', line: 'Lockt die Gegner an die Mehlsäcke', call: 'Mehlstaub brennt wie Zunder! Lockt die Gegner an die Säcke!' }],
      why: 'An der Mühle liegen drei Kisten Mehl, und Corvin hat sie schon bezahlt. Ein Karren fährt mit euch mit. Die Kisten sind schwer!',
      mark: { look: 'crate', prompt: 'Kiste hochheben', hold: 0.8 },
      goal: 'Bringt das Mehl zum Karren', found: ['Die erste Kiste ist aus dem Bach und auf dem Karren.', 'Zwei Kisten sind auf dem Karren. Eine steht noch in der Scheune.', 'Das Mehl ist verladen. Aber jetzt greifen Verlorene den Karren an!'],
      then: 'Verteidigt den Karren', won: 'Das Mehl ist gerettet. Talla will gleich damit backen. Oje.',
    },
    {
      id: 'woods_scouts', kind: 'free', by: 'talla', name: 'Tallas Späher', what: 'Späher', sites: ['q_woods_scouts'], beats: ['levers', 'falling', 'ally'],
    acts: [{ look: 'brazier', line: 'Entzündet das nächste Signalfeuer', prompt: 'Signalfeuer entzünden', call: 'Entzündet die Signalfeuer der Reihe nach. Das leuchtende ist als Nächstes dran!' }, { call: 'Sie werfen Steine vom Turm! Lauft durch die Bresche!' }, { npc: 'woodcutter', name: 'Tallas bester Späher', line: 'Helft dem Späher am Turm' }],
      why: 'Talla hat drei Späher zum alten Grenzwall geschickt, und keiner kam zurück. Verlorene halten sie dort gefangen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Späher', found: ['Der erste Späher ist frei. Er kommt mit euch.', 'Zwei sind frei. Um den dritten kämpft oben am Turm schon Tallas bester Späher!', 'Alle drei sind frei. Bringt sie zum letzten Turm!'],
      then: 'Bringt die Späher zum letzten Turm', won: 'Alle Späher sind in Sicherheit. Talla wird jubeln!',
    },
    {
      id: 'woods_graves', kind: 'hold', by: 'maera', name: 'Unruhige Gräber', what: 'Holzstapel', sites: ['q_woods_graves'], beats: ['sleepers', 'clues', 'nest'],
    acts: [{ line: 'Holt das Holz, ohne die Toten zu wecken' }, { line: 'Folgt der Spur zum trockenen Holz', call: 'Nur ein Holzstapel ist trocken. Folgt der Spur dorthin!' }, null],
      why: 'Aus drei Grabhügeln steigen jede Nacht neue Verlorene. Ein Feuer mit Glut aus unserem Hof gibt den Toten Ruhe, wenn es lange genug brennt.',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das Holz ist trocken, und die Toten schlafen weiter. Einen Stapel braucht ihr noch.', 'Das reicht. Bringt das Holz hinauf zu den Grabhügeln!', 'Das Feuer brennt!'],
      then: 'Haltet das Feuer am Brennen', won: 'Aus diesen Gräbern steht niemand mehr auf.',
    },
    {
      id: 'woods_roots', kind: 'seals', by: 'veyra', name: 'Faule Wurzeln', what: 'Wurzeln', sites: ['q_woods_roots'], beats: ['falling', 'nest', 'winch'],
    acts: [{ call: 'Die kranken Wurzeln sprengen den Hang, und Steine fallen herunter! Weicht aus und zerschlagt dabei die Wächter.' }, { look: 'roots', line: 'Zerschlagt die Brutwurzeln' }, { mode: 'still', line: 'Kurbelt das alte Wehr hoch', prompt: 'Wehr hochkurbeln', call: 'Die Wurzel sitzt tief im Wasser. Kurbelt das Wehr hoch!', done: 'Das Wasser sinkt, und die Wurzel liegt frei!' }],
      why: 'Drei kranke Wurzeln vergiften den Bach, aus dem der Hof sein Wasser holt. Folgt ihm bis zur Quelle!',
      mark: { look: 'roots', prompt: '' },
      goal: 'Zerstört die kranken Wurzeln', found: ['Die erste Wurzel ist zerstört. Zwei fehlen noch.', 'Zwei sind zerstört. Die letzte sitzt am alten Wehr.', 'Alle Wurzeln sind zerstört! Der Wald wehrt sich. Lauft zur Quelle!'],
      then: 'Lauft zur Quelle', won: 'Der Bach wird wieder klar.',
    },
    {
      id: 'woods_greymaw', kind: 'hunt', track: 'beast', by: 'brannoc', name: 'Graumähne', what: 'Kämpfe', sites: ['q_woods_greymaw'], beats: ['bridge', 'lure', 'duel'],
    acts: [{ mode: 'wall', call: 'Graumähne ist mitten durch die Scheunenwand gerannt!' }, { look: 'haystack', line: 'Lockt sie an die Heuhaufen', call: 'In den Heuhaufen stecken Heugabeln. Lockt sie hinein!' }, { mode: 'charge' }], foe: 'greymaw',
      why: 'Eine riesige Dornenbestie rennt auf den Weiden Zäune um. Brannoc will sie weghaben, bevor sie den Hof findet.',
      goal: 'Findet Graumähne', found: ['Sie läuft davon! Geht durch das Loch in der Scheune hinterher.', 'Sie blutet und läuft auf die letzte Weide!'],
      won: 'Graumähne ist besiegt. Der Hof ist sicher.',
    },
    {
      id: 'woods_piper', kind: 'hunt', by: 'veyra', name: 'Die Nebelfrau', what: 'Kämpfe', sites: ['q_woods_piper'], beats: ['clues', 'sleepers', 'nest'],
    acts: [{ call: 'Drei Nebelfrauen singen, aber nur eine ist echt!' }, { call: 'Sie singt sich selbst in den Schlaf. Schleicht euch an, der erste Treffer sitzt besonders!' }, { look: 'mushroom_glow', call: 'Zwei Irrlichter schützen sie. Zerschlagt sie zuerst!' }], foe: 'fogwife',
      why: 'Eine Nebelhexe singt im Moor, und wer ihr folgt, kommt nicht wieder. Bringt sie zum Schweigen.',
      goal: 'Findet die Nebelfrau', found: ['Das war die echte! Sie löst sich in Nebel auf. Folgt den Stegen.', 'Sie ist hellwach und flieht noch einmal!'],
      won: 'Die Nebelfrau singt nicht mehr.',
    },
  ],
};
