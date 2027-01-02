/**
 * Die Frostkrone, das erste Kapitel nach der Zitadelle: erst den Weg hinauf finden, dann an Halvar vorbei und durch das Burgtor. Im Kinderzimmer liegen noch
 * Linns Sachen, und auf ihrem kleinen Schlitten kommen sie endlich dort an, wo Edda seit hundert Jahren wartet. Plan: docs/befunde/kapitel-frostkrone.md.
 */
import type { ChapterDef } from './types';

const cage = { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' } as const;
export const frostcrown: ChapterDef = {
  region: 'frostcrown', bossLevel: 28,
  stages: [
    {
      level: 26, name: 'Die Passstraße',
      perk: { icon: 'boots', name: 'Tallas Filzstiefel', text: 'In der Frostkrone wird dir ein Fünftel langsamer kalt.' },
      story: {
        id: 'frost_flags', kind: 'traces', by: 'veyra', name: 'Fahnen im Schnee', what: 'Fahnen', sites: ['q_frost_flags'], beats: ['sleepers', 'runner', 'winch'],
        acts: [
          { foe: 'ice_hound', call: 'Ein ganzes Rudel schläft um die erste Fahne herum. Geht langsam, dann bleibt das so!', line: 'Schleicht zur Fahne', prompt: 'Leise aufstellen' },
          { foe: 'warmth_thief', name: 'Der Fahnendieb', call: 'Ein Wärmedieb hat sich in die zweite Fahne gewickelt und rennt davon! Holt ihn ein.', line: 'Holt euch die Fahne zurück', done: 'Ihr habt die Fahne wieder. Stellt sie auf!' },
          { call: 'Der letzte Fahnenmast ist im Schnee versunken. Dreht die Kurbel, dann kommt er wieder hoch!', line: 'Beschützt die Kurbel', done: 'Der Mast steht. Jetzt fehlt nur noch die Fahne!' },
        ],
        why: 'Reesas Boten haben den Weg zur Burg mit drei Fahnen markiert. Der Schnee hat sie umgeworfen, und ohne sie verläuft sich dort oben jeder.',
        mark: { look: 'banner_torn', prompt: 'Fahne aufstellen', hold: 1.6, lit: true, raise: true },
        goal: 'Stellt die Fahnen wieder auf', found: ['Die erste Fahne steht wieder. Man sieht sie bis ins Tal!', 'Die zweite Fahne steht. Hinter euch knirscht der Schnee, und zwar nicht von euch!', 'Die letzte Fahne steht! Aber jetzt wissen auch die Verlorenen, wo ihr seid.'],
        then: 'Beschützt die Fahne', won: 'Alle drei Fahnen stehen. Jetzt findet jeder den Weg hinauf und wieder zurück.',
      },
    },
    {
      level: 26, name: 'Halvars Pass',
      perk: { icon: 'gloves', name: 'Halvars Handschuhe', text: 'In der Frostkrone entzündest du Feuer und schaufelst Schnee doppelt so schnell.' },
      story: {
        id: 'frost_pass', kind: 'seals', by: 'talla', name: 'Der Mann mit der Schaufel', what: 'Schneewälle', sites: ['q_frost_pass'], chief: true, beats: ['thaw', 'lure', 'guard'],
        acts: [
          { call: 'Der erste Wall ist hart gefroren. Zündet die Feuerschalen an, dann schmilzt er!', line: 'Schmelzt den Schneewall' },
          { look: 'barrel', call: 'Am zweiten Wall stehen Fässer mit Sprengpulver. Lockt die Verlorenen dorthin, dann fliegt auch der Wall weg!', line: 'Lockt sie zu den Fässern' },
          null,
        ],
        why: 'Der tote Kutscher Halvar sperrt die Straße mit drei Schneewällen. Sie soll für Linns Schlitten frei bleiben, darum schiebt er jeden vom Pass.',
        mark: { look: 'snow_drift', prompt: '' },
        goal: 'Räumt die Schneewälle weg', found: ['Der erste Wall ist geschmolzen. Zwei versperren noch die Straße.', 'Der zweite Wall ist weg. Hinter dem letzten schaufelt jemand, und zwar Halvar selbst!', 'Halvar ist besiegt und die Straße frei! Aber von oben kommt alles hinterher, was Beine hat. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Der Pass ist offen. Hinter dem letzten Wall sieht man schon das Burgtor.',
      },
    },
    {
      level: 27, name: 'Das Burgtor',
      perk: { icon: 'fire', name: 'Brannocs Zunder', text: 'Wenn du in die Frostkrone aufbrichst, bist du am Anfang schon aufgewärmt.' },
      story: {
        id: 'frost_gate', kind: 'hunt', by: 'brannoc', name: 'Der Torwächter', what: 'Kämpfe', sites: ['q_frost_gate'], foe: 'gatekeeper', beats: ['clues', 'levers', 'duel'],
        acts: [null, { look: 'chain_pillar', prompt: 'Kette am Schneebrett lösen' }, { mode: 'guard' }],
        why: 'Das Burgtor ist abgeschlossen, und Brannoc sagt, das Schloss hält ewig. Den einzigen Schlüssel hat der tote Torwächter am Gürtel.',
        goal: 'Findet den Torwächter', found: ['Er hält den Schlüssel fest und läuft davon! Folgt ihm.', 'Er rutscht auf dem Eis aus, rappelt sich auf und flieht noch einmal!'],
        won: 'Ihr habt den Schlüssel! Das Burgtor geht auf, zum ersten Mal seit hundert Jahren.',
      },
    },
    {
      level: 27, name: 'Das Kinderzimmer',
      perk: { icon: 'o_cloak', name: 'Maeras Schal', text: 'In der Frostkrone hält die Wärme eines Feuers bei dir zehn Sekunden länger.' },
      story: {
        id: 'frost_things', kind: 'salvage', by: 'maera', name: 'Linns Sachen', what: 'Sachen', sites: ['q_frost_things'], beats: ['ally', 'thaw', 'runner'],
        acts: [
          { npc: 'woodcutter', name: 'Der junge Schaufler', call: 'Ein Schaufler hat Linns erste Kiste gefunden und verteidigt sie ganz allein. Helft ihm!', done: 'Der junge Schaufler: „Danke! Ich komme mit. Allein bleibe ich hier nicht.“' },
          { call: 'Durch das kaputte Fenster hat es hereingeschneit, und die zweite Kiste ist festgefroren. Zündet die Feuerschalen an!', line: 'Taut die Kiste auf' },
          { foe: 'warmth_thief', name: 'Der frierende Dieb', call: 'Ein Wärmedieb rennt mit der letzten Kiste davon, weil er kalte Hände hat! Holt ihn ein.', line: 'Holt euch die Kiste zurück' },
        ],
        why: 'Edda hört auf niemanden mehr, nur noch auf Linn. Maera glaubt: Wenn sie die Sachen des Kindes sieht, hört sie auch euch zu.',
        mark: { look: 'crate', prompt: 'Kiste aufheben', hold: 0.8 }, cart: { look: 'sled', to: 'Zum Schlitten damit' },
        goal: 'Holt Linns Sachen', found: ['In der ersten Kiste liegt eine Decke. Sie riecht noch nach Holzfeuer.', 'In der zweiten liegt ein Bilderbuch. Auf jeder Seite ist eine Sonne.', 'In der letzten liegen warme Handschuhe, noch ganz neu. Draußen im Hof wollen die Verlorenen sie euch wegnehmen!'],
        then: 'Beschützt Linns Sachen', won: 'Decke, Buch und Handschuhe sind gerettet. Jetzt müssen sie nur noch zu Edda.',
      },
    },
    {
      level: 28, name: 'Der letzte Anstieg',
      perk: { icon: 'potion', name: 'Reesas Suppe', text: 'Du nimmst in die Frostkrone einen Trank mehr mit.' },
      story: {
        id: 'frost_sled', kind: 'sled', by: 'brannoc', name: 'Der Schlitten kommt an', what: 'Schneewehen', sites: ['q_frost_sled'],
        beats: ['falling', 'winch', 'duel'],
        acts: [
          { call: 'Über euch bricht der Schnee ab! Bleibt in Bewegung und lockt die Verlorenen darunter.', line: 'Weicht dem Schnee aus' },
          { mode: 'gate', call: 'Das Falltor ist zu. Dreht die Kurbel, dann geht es auf!', line: 'Beschützt die Kurbel', done: 'Das Falltor ist oben. Der Schlitten passt gerade so durch.' },
          { name: 'Der alte Kutschermeister', mode: 'charge', call: 'Der alte Kutschermeister! Er stürmt immer geradeaus. Lockt ihn gegen eine Wand!', done: 'Der Kutschermeister zieht den Hut. Der Weg gehört euch.' },
        ],
        why: 'Edda wartet seit hundert Jahren auf einen Schlitten. Also bringt ihr einen: Linns kleinen, mit ihren Sachen und einem Ofen darauf.',
        cart: { look: 'sled', to: 'Zieht den Schlitten zur Schneewehe', home: 'Zieht den Schlitten vor das Hoftor' },
        goal: 'Bringt Linns Schlitten hinauf', found: ['Die erste Wehe ist weg. Weiter oben singt jemand ganz leise.', 'Die zweite Wehe ist weg. Das ist ein Wiegenlied!', 'Der Weg zum Schlittenhof ist frei! Das Singen hat aufgehört.'],
        then: 'Beschützt den Schlitten', won: 'Linns Schlitten ist angekommen. Oben im Hof geht eine Laterne an.',
      },
    },
  ],
  boss: {
    id: 'frost_edda', kind: 'boss', by: 'veyra', name: 'Edda, die Amme', what: 'Boss', sites: ['q_frost_edda'],
    why: 'Edda hat Linns Schlitten gesehen und ist in den Hof gekommen. Aber sie friert und sammelt weiter jedes Feuer ein. Helft ihr, damit sie aufhören kann.',
    goal: 'Geht zu Edda in den Schlittenhof', found: [], won: 'Edda hat Frieden!',
  },
  pool: [
    {
      id: 'frost_heralds', kind: 'free', by: 'veyra', name: 'Schon wieder dieselben drei', what: 'Boten', sites: ['q_frost_heralds'], beats: ['runner', 'winch', 'thaw'],
      acts: [
        { name: 'Der Schließer', foe: 'warmth_thief', call: 'Der Schließer rennt mit dem Schlüsselbund davon! Holt ihn ein.', line: 'Holt euch den Schlüssel', done: 'Ihr habt den Schlüssel. Jetzt schnell zum Käfig!' },
        { mode: 'lower', call: 'Der zweite Bote hängt im Käfig am Kran. Dreht die Kurbel, dann kommt er herunter!', line: 'Beschützt die Kurbel' },
        { call: 'Der letzte Käfig ist festgefroren. Zündet die Feuerschalen an, dann taut er auf!', line: 'Taut den Käfig auf' },
      ],
      why: 'Reesas drei Boten sollten nur den Pass beobachten. Jetzt sitzen sie auf der Wehrmauer in Käfigen. Zum dritten Mal, und langsam wird es peinlich.',
      mark: cage,
      goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. „Sagt bitte nichts“, sagt er.', 'Zwei Boten sind frei. Der dritte winkt schon, soweit das im Eis geht.', 'Alle drei sind frei. Weiter vorn ist das Schneetor, dort kommt ihr hinaus!'],
      then: 'Bringt die Boten zum Schneetor', won: 'Die Boten sind frei. Reesa näht ihnen jetzt Glöckchen an die Mützen.',
    },
    {
      id: 'frost_shovels', kind: 'hold', by: 'talla', name: 'Ein Feuer für die Schaufler', what: 'Holz und Feuer', sites: ['q_frost_shovels'], beats: ['runner', 'thaw', 'guard'],
      acts: [
        { name: 'Der Holzdieb', foe: 'warmth_thief', look: 'firewood', call: 'Einer der Verlorenen rennt mit dem Brennholz davon! Holt ihn ein.', line: 'Holt euch das Holz zurück' },
        { call: 'Das Holz in der Scheune ist festgefroren. Zündet die Feuerschalen an!', line: 'Taut das Holz auf' },
        null,
      ],
      why: 'Bauern aus dem Tal schaufeln am Pass, damit der Schnee nicht auf ihre Felder rutscht. Im Sturm finden sie nicht zurück, wenn dort kein Feuer brennt.',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. In der Scheune liegt noch mehr.', 'Das reicht. Bringt es zum Feuerplatz am Hang!', 'Unten im Sturm ruft jemand: „Ich sehe es!“'],
      then: 'Haltet das Feuer am Brennen', won: 'Alle Schaufler haben zurückgefunden. Einer hat sogar Kartoffeln ins Feuer gelegt.',
    },
    {
      id: 'frost_ice', kind: 'salvage', by: 'corvin', name: 'Eis für den Sommer', what: 'Eiskisten', sites: ['q_frost_ice'], beats: ['clues', 'falling', 'lure'],
      acts: [
        { call: 'In den meisten Kisten ist nur Schnee. Folgt der Spur zur richtigen!', line: 'Findet die Kiste mit dem Eis', prompt: 'Kiste öffnen' },
        { mode: 'icicle', call: 'Vom Gewölbe fallen Eiszapfen! Bleibt in Bewegung und lockt die Verlorenen darunter.', line: 'Holt die Kiste und weicht den Zapfen aus' },
        { look: 'barrel', call: 'Hier stehen Fässer mit altem Branntwein. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Fässern' },
      ],
      why: 'Bald wird es heiß, sagt Corvin, und dann will jeder etwas Kaltes trinken. Im Keller der Burg liegt Eis, und er will der Erste sein, der es verkauft.',
      mark: { look: 'crate', prompt: 'Eiskiste aufheben', hold: 0.8 }, cart: { look: 'sled', to: 'Zum Schlitten damit' },
      goal: 'Bringt das Eis zum Schlitten', found: ['Die erste Kiste ist verladen. Eure Finger auch, so fühlt es sich an.', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alles Eis ist verladen! Oben im Hof wartet die Burgwache. Sie findet, dass es ihr gehört.'],
      then: 'Verteidigt das Eis', won: 'Corvin hat sein Eis. Jetzt braucht er nur noch einen Sommer.',
    },
    {
      id: 'frost_bells', kind: 'traces', by: 'brannoc', name: 'Schellen für den Schlitten', what: 'Schellen', sites: ['q_frost_bells'], beats: ['clues', 'sleepers', 'duel'],
      acts: [
        { trace: 'paw', call: 'Die Hunde haben hier vieles vergraben. Folgt den Spuren zum richtigen Haufen!', line: 'Folgt der Spur zur Schelle', prompt: 'Im Schnee graben' },
        { foe: 'ice_hound', call: 'Pst, die Meute schläft! Geht langsam oder mit erhobener Deckung.', line: 'Schleicht an den Hunden vorbei' },
        { foe: 'ice_hound', name: 'Der Leithund', mode: 'charge', call: 'Der Leithund bewacht die letzte Schelle! Er rennt immer geradeaus. Lockt ihn gegen eine Wand!' },
      ],
      why: 'An Linns Schlitten fehlen drei Schellen. Bei den alten Hundezwingern liegen noch welche im Schnee, und Brannoc lässt keine Arbeit halb fertig stehen.',
      mark: { look: 'snow_drift', prompt: 'Im Schnee graben', hold: 1.6 },
      goal: 'Grabt die Schellen aus', found: ['Die erste Schelle klingelt noch.', 'Die zweite Schelle habt ihr. Die letzte liegt beim Leithund.', 'Alle drei Schellen! Aber das Klingeln hört man bis zum Pass, und nun kommt die wilde Meute.'],
      then: 'Besiegt die wilde Meute', won: 'Drei Schellen, frisch poliert. Linns Schlitten wird man von Weitem hören.',
    },
    {
      id: 'frost_giant', kind: 'hunt', by: 'talla', name: 'Der Brückenriese', what: 'Kämpfe', sites: ['q_frost_giant'], foe: 'bridge_giant', beats: ['falling', 'bridge', 'duel'],
      acts: [null, { mode: 'wall' }, { mode: 'fury' }],
      why: 'Ein Eisriese sitzt an der Brücke und wirft Schneebälle, so groß wie Kühe. Talla fand das lustig, bis einer ihre Kuh getroffen hat.',
      goal: 'Findet den Brückenriesen', found: ['Er stapft über die Brücke davon, und der ganze Pass wackelt! Folgt ihm.', 'Er flieht durch die Mauer in seine Höhle. Dort liegen seine größten Schneebälle!'],
      won: 'Der Brückenriese ist nur noch ein großer Haufen Eis. Der Kuh geht es übrigens gut.',
    },
    {
      id: 'frost_dark', kind: 'dark', by: 'maera', name: 'Nacht über dem Pass', what: 'Risse', sites: ['q_frost_dark'], beats: ['falling', 'nest', 'thaw'],
      acts: [
        { mode: 'icicle', call: 'Der Riss reißt Eis vom Himmel! Bleibt in Bewegung.', line: 'Weicht dem Eis aus und schließt den Riss' },
        { look: 'ice_spire', call: 'Aus dem schwarzen Eis kommen Schattlinge. Zerschlagt die drei Brutkerne!' },
        { call: 'Dieser Riss steckt in schwarzem Eis. Zündet die Feuerschalen an, dann taut er auf!', line: 'Taut den Riss auf' },
      ],
      why: 'Aus drei Rissen am Pass kommt so viel Dunkelheit, dass es dort auch mittags Nacht ist. Maera sagt: Schließt wenigstens einen davon!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu, und ein Sonnenstrahl kommt durch. Zwei sind noch offen.', 'Der zweite Riss ist zu. Der letzte steckt in schwarzem Eis!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Am Pass ist mittags wieder Mittag.',
    },
    {
      id: 'frost_soup', kind: 'sled', by: 'maera', name: 'Suppe bergauf', what: 'Schneewehen', sites: ['q_frost_soup'],
      beats: ['ally', 'nest', 'sleepers'],
      acts: [
        { npc: 'woodcutter', name: 'Der alte Schaufler', call: 'Ein Schaufler wehrt sich allein mit der Schaufel. Helft ihm!', done: 'Der alte Schaufler: „Ich komme mit. Ich weiß ja, wo der Topf hinmuss.“' },
        { look: 'ice_spire', call: 'Aus drei Eiszapfen kriechen immer neue Verlorene. Zerschlagt sie!', line: 'Zerschlagt die Eiszapfen' },
        { foe: 'ice_hound', call: 'Die Schlittenhunde schlafen. Geht langsam, dann bleibt das auch so.', line: 'Schleicht an den Hunden vorbei' },
      ],
      why: 'Die Schaufler am Pass haben seit gestern nichts Warmes gegessen. Der Suppentopf ist zu schwer zum Tragen, aber auf einen Schlitten passt er.',
      cart: { look: 'sled', to: 'Zieht die Suppe zur Schneewehe', home: 'Zieht den Topf hinauf zum Pass' },
      goal: 'Bringt die Suppe hinauf', found: ['Die ersten Schaufler haben gegessen. Sie wollen Nachschlag.', 'Die nächsten sind auch satt. Es riecht nach Suppe, und das riechen nicht nur die Schaufler!', 'Der Topf ist fast leer! Und jetzt kommen Gäste, die niemand eingeladen hat.'],
      then: 'Verteidigt die Suppe', won: 'Alle sind satt, und keiner friert mehr. Maera bekommt ihren Topf ausgekratzt zurück.',
    },
  ],
  back: [
    {
      id: 'frost_resin', kind: 'traces', by: 'brannoc', name: 'Holz, das im Schnee brennt', what: 'Harzwurzeln', sites: ['q_frost_resin'], beats: ['falling', 'lure', 'duel'],
      acts: [
        { call: 'Der Sturm hat den halben Wald umgeworfen, und vom Hang rollen immer noch Steine! Bleibt in Bewegung.', line: 'Holt das Harzholz und weicht den Steinen aus' },
        { look: 'barrel', call: 'Hier stehen noch Fässer voll Harz, und die brennen gewaltig. Lockt die Verlorenen daran vorbei!', line: 'Lockt sie zu den Harzfässern' },
        { foe: 'thorn_beast', name: 'Die Harzbestie', mode: 'charge', call: 'Die Harzbestie wetzt sich an der letzten Wurzel die Hörner! Sie rennt immer geradeaus. Lockt sie gegen einen Felsen!' },
      ],
      why: 'Nasses Holz brennt nicht, und am Pass ist alles nass. Harzholz brennt trotzdem. Davon stehen im Wald noch drei alte Wurzeln, sagt Brannoc.',
      mark: { look: 'roots', prompt: 'Harzholz abschlagen', hold: 1.6 },
      goal: 'Schlagt Harzholz', found: ['Das erste Harzholz habt ihr. Es klebt an allem, auch an euch.', 'Das zweite auch. Weiter oben am Hang schnaubt es laut!', 'Das reicht für viele Feuer! Aber die Verlorenen sind durch den Lärm wach.'],
      then: 'Besiegt die Verlorenen', won: 'Ein ganzer Korb Harzholz. Damit brennt ein Feuer auch im Schneesturm.',
    },
    {
      id: 'frost_stones', kind: 'salvage', by: 'corvin', name: 'Warme Füße', what: 'Steinkisten', sites: ['q_frost_stones'], beats: ['quench', 'winch', 'ore_cart'],
      acts: [
        { call: 'Diese Steine sind nicht warm, sie glühen! Gießt Wasser darauf, sonst brennt euch der Karren ab.', line: 'Kühlt die Steine ab' },
        { call: 'Die zweite Kiste liegt unten im Schacht. Dreht die Kurbel, dann kommt sie herauf!', line: 'Beschützt die Kurbel' },
        { call: 'Auf den Gleisen stehen volle Loren. Stoßt sie an, wenn Verlorene davorstehen!', line: 'Schickt die Loren in die Gegner', done: 'Eine Lore hat die Sperre aufgerissen. Der Weg aus dem Steinbruch ist frei!' },
      ],
      why: 'Steine aus den Aschelanden bleiben tagelang warm. Unter den Füßen eines Kutschers sind sie Gold wert, sagt Corvin, und Gold wert ist ihm am liebsten.',
      mark: { look: 'crate', prompt: 'Steine aufheben', hold: 0.8 },
      goal: 'Bringt die Steine zum Karren', found: ['Die erste Kiste ist verladen. Der Karren dampft ein bisschen.', 'Die zweite ist verladen. Eine fehlt noch.', 'Alle Steine sind verladen! Aber die Verlorenen hätten auch gern warme Füße.'],
      then: 'Verteidigt den Karren', won: 'Warme Füße für alle. Euer Paar gibt es umsonst, sagt Corvin, ausnahmsweise.',
    },
  ],
  wish: {
    from: 2,
    quest: {
      id: 'frost_guestbook', kind: 'escort', by: 'ysolde', name: 'Das Burgbuch', what: 'Regale', sites: ['q_frost_guestbook'], beats: ['sleepers', 'thaw', 'levers'],
      acts: [
        { call: 'Pst! Die Wachen im Lesesaal schlafen. Geht langsam, dann bleibt das so.', line: 'Schleicht zum Regal', prompt: 'Regal durchsuchen' },
        { call: 'Das Regal ist zugefroren. Zündet die Feuerschalen an!', line: 'Taut das Regal auf' },
        { count: 3, cover: 'grate', call: 'Um das letzte Regal steht ein Gitter. Drei Hebel versenken es im Boden, der leuchtende zuerst!', line: 'Legt den leuchtenden Hebel um', prompt: 'Hebel umlegen' },
      ],
      why: 'Im Burgbuch steht jeder Gast, der in die Winterburg kam. Ysolde will wissen, wer damals im Schlitten erwartet wurde, und das Buch selbst holen.',
      mark: { look: 'bookshelf', prompt: '', npc: 'ysolde' },
      goal: 'Begleitet Ysolde zu den Regalen', found: ['Nur Kochbücher! Ysolde nimmt trotzdem eines mit.', 'Hier fehlt genau das Jahr, das sie sucht. Auf einem Zettel steht: „Liegt oben im Turm.“', 'Da ist es, das Burgbuch! Ysolde drückt es an sich wie ein Kätzchen.'],
      talk: ['„In einer Bibliothek ist man leise. Das gilt auch für Leute mit Schwertern!“', '„Hier riecht es nach altem Papier. Herrlich! Und nach alten Socken.“', '„Oben im Turm lagen immer die wichtigsten Bücher. Ich hätte dort gewohnt.“', '„Hört zu, ich lese euch vor, wer hier alles zu Gast war!“'],
      then: 'Bringt Ysolde zum Ausgang', won: 'Ysolde hat ihr Burgbuch. Wenn sie es gelesen hat, erzählt sie euch alles.',
    },
  },
};
