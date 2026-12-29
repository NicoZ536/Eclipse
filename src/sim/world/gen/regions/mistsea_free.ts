/** Räume der freien Aufträge im Nebelmeer. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/mistsea. */
import { G, SOLID, blob, bowl, court, flats, ridge, shore, spot, square, type SeaLook } from './mistsea_kit';


const beach: SeaLook['crumbs'] = [[['shells', 'driftwood', 'kelp'], 0.22, [0.4, 0.8], [G.sand, G.dirt, G.shallow]]];
const lamps = (every: number): SeaLook['wayside'] => (s, _l, i, side, half) => { if (i % every === 0) s.put('lantern', side * (half + 0.2), 0); else if (i % 3 === 1) s.put(s.rng.pick(['rock', 'driftwood', 'reeds']), side * (half + 0.4), 0, i, { inSolid: true, scale: 0.8 }); };

export const FREE: Record<string, SeaLook> = {
  // ------------------------------------------------------------ Onnos Neffen: Felskammern, durch die das Meer hinein- und hinausläuft
  sea_nephews: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3, ground: G.stone, rough: 0.8 },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.cliff, 5, 2.4); ridge(c, SOLID.cliff, 2.4, [40, 72, 16], [96, 104, 12]); },
    shape: { A: bowl(SOLID.cliff, 3), B: blob(2.2), C: bowl(SOLID.cliff, 3), E: blob(1.6) },
    rooms: {
      S: spot('Der Eingang der Brandungshöhle', 'So -6.6 0 3 3|Do 0 0 4 3', '~arch_broken 0 7.4 0 1.4|@gems 6 4.4|kelp -6.6 0 0 1.3|lantern 3 5|rock_large -6 5 0 .8|@reef 7 -1'),
      // Licht fällt nur durch das Loch in der Decke, genau auf die Käfige
      A: spot('Die Kammer mit dem Deckenloch', 'Do 0 0 8 6|Eo 0 0 3 2.6|Bo -8 -1 2.8 3', 'crane 5 6 -.3 1.1|cage -4.6 6 .2|cage -6.6 4.4 .4|@arms 8 2|~kelp -8 -1 0 1.4|@reef 7 -3|rock_large -9 4 0 .9', [0, 5]),
      B: spot('Die blaue Kammer', 'So 0 0 8 6|Po 0 0 3.4 3', 'crystal_blue -5 6 0 2.6|crystal_blue 0 7.6 1 2|crystal_blue 5.4 5.6 2 2.4|crystal_blue -8 1 0 1.5|crystal_blue 8 0 1 1.6|giant_clam 5 -3 -.3 1.2'),
      C: spot('Der Vorratskeller der Ertrunkenen', 'Do 0 0 8 6|W -5 5.4 3.4 2', '@cargo -5 5.6|cask 5 6 -.2|cask 7.6 4 -.5|cage -8 1.4 .6|@arms 1 7.6|barrel 8 0|barrel 8.6 1.2|bones -6 -3|table 7 -3 -.6', [0, 5]),
      E: spot('Die Muschelkammer', 'Bo 8 -1 3 3.4|So -7 -2 3 2.6', '@clams -4.4 6|@clams 5 6.6|~giant_clam 8 -1 -.3 1.7|shells -7 -2 0 1.4|@reef -8 2.4|crystal_blue 1 7.4 0 1.3', [0, 4.8]),
      X: spot('Der Ausgang zum Strand', 'Ho 0 0 10 8|So 7.6 -2 3.4 3|Bc 0 2.1 3.4 3', '~sea_stack 0 2.1 0 1.4|~arch_broken 0 9 0 1.5|@camp -6 5|boat 7.4 -1.6 .5 1.1|@cargo 6 5|driftwood -7 -2 .7'),
    },
    wayside: lamps(4), rims: [[SOLID.cliff, ['rock', 'coral'], 0.26]], crumbs: beach, finish(c, p) { flats(c, p, 'AB BC', 3.4); },
  },
  // ------------------------------------------------------------ Flaschenpost: drei flache Inseln, an denen alles angespült wird
  sea_bottles: {
    isle: 'holm', base: SOLID.water, floor: G.sand, way: { half: 3, ground: G.sand }, courses: [{ loot: 3 }, { rocks: 8, loot: 3 }, { rocks: 9, loot: 3 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 3); shore(c, p, 'A', SOLID.forest, 1); shore(c, p, 'C', SOLID.ruin, 1.2); shore(c, p, 'EK', SOLID.forest, 1.6); },
    shape: { A: blob(1.4, 1.1, 0.92), C: blob(1.8), E: blob(1.4) },
    rooms: {
      S: spot('Ysoldes Schreibtisch am Steg', 'W 0 0 8 5|So 7.6 -1 2.4 3', 'lectern -2 5.4|table 1 5.6|book_pile 3.6 5 .3|candles -3.4 3.4|lantern 5 4|bookshelf -6 4 .5|~boat 7.6 -1 .2|mooring 5 1'),
      // Jede Welle bringt eine Flasche, und in jeder steckt ein Brief
      A: spot('Der Strand der hundert Flaschen', 'So 6 -2 4 3|So -7 1 3 2.6', 'mast 4 7 -.1 1.1|urn -4 5.6 0 .9|urn -3.2 6.2 0 .8|urn -5 6.2|urn -4.4 4.6 1 .7|urn 6 -1.6 0 .9|urn 7 -2.4|urn -7 1 0 .8|urn -6.2 .4|@cargo 7 4|kelp 5 -3|driftwood -5 -4 .6', [0, 5]),
      C: spot('Das Deck der halben „Nordlicht“', 'Wo 0 0 10 8|B -8 -2 2.8 2.8', '~ship_stern 0 9 0 1|@cargo 6 5|table -6 5 .3|chain_link 7.4 0 .5 .8|~kelp -8 -2 0 1.4|lantern -4 6|bookshelf 8 3 -.7', [.6, 5]),
      E: spot('Die Insel der Möwennester', 'Eo 0 0 8 6|Bo -8 -2 3 3|Ho 7 -3 3.4 3', 'sea_stack -5 7 0 1.5|sea_stack 6 7 0 1.1|bones -7 2|bones 7.4 2|driftwood 7 -3 .5|@cargo 3 8|urn 8 -2|urn 7 -4 0 .8|shells 2 6', [0, 5]),
      K: spot('Die Hütte des Briefeschreibers', 'Wo 0 1 5 4', '~stilt_hut -1 7 0 .8|table 4 4 -.4|book_pile 5.4 2.6|candles 3 5.4|laundry -5.4 2 .7|barrel 6 .4'),
    },
    wayside: lamps(3), rims: [[SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: beach, finish(c, p) { flats(c, p, 'EK', 3); },
  },
  // ------------------------------------------------------------ Einmal nicht nur Hering: mannshohes Schilf, dazwischen Holzstege
  sea_dill: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.dirt, rough: 1, trail: G.wood },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.forest, 4, 2.6); ridge(c, SOLID.forest, 2.4, [70, 108, 15], [30, 100, 9]); },
    shape: { A: blob(1.8), C: blob(2), E: blob(1.6) },
    rooms: {
      S: spot('Der Wäscheplatz am Schilf', 'So 6.6 0 3 3.4|W 2 3 2 2', 'laundry -4 5.6 .1|laundry 0 6.8 0|boat 6.8 0 .3|bath_tub -6 2|barrel 4 5|reeds 8 2|reeds 8 -2|reeds -8 -1'),
      A: spot('Das erste Dillbeet', 'Do 0 0 6 4|D -5 5.4 3 1.8', '~smoke_hut 5 7 -.1 .95|flower_bed -5.4 5.4|flower_bed -3.2 5.8|flower_bed -7.4 4 .4|fence -4 7.4|@fish 8 3|garden_bench 7 -1 -.8|reeds -9 1', [0, 4.6]),
      B: spot('Der überflutete Steg', 'So 0 0 8 6|W 0 0 9 1.8', 'boat -5 5 1.2|boat 6 4.4 -.5|reeds -7 3|reeds -3 6.4|reeds 3 6|reeds 8 1|mooring -4 2.6|mooring 4 2.6|net_rack 0 7.4'),
      C: spot('Die Aalreusen im Schilf', 'So 6.6 -2 4 3|W -5 4 3 2|Bo -8 -2 2.8 2.8', '@fish -4 5.6|net_rack 5 6 -.2 1.1|barrel 7.4 4|barrel 8.2 3|boat 7 -2 .5|reeds 5 -4|reeds 9 0|~reeds -8 -2', [0, 5]),
      // Die Beete sind längst davongewachsen, das Haus gleich mit
      E: spot('Das verwilderte Kräuterfeld', 'Do 0 0 7 5|D 6 4 3 2', '~stilt_hut -3 8.4 0 .95|flower_bed 6.6 6.4 .1|flower_bed 7 2.4 -.2|flower_bed -6.4 3.4 .3|bush -6 5|bush 8 1|fence -7.4 2.4 .8|beehive 8 5.6|beehive 9 4|@green -7 -2', [1, 4.8]),
      X: spot('Onnos Sommerküche', 'Wo 0 0 8 6|So 8 -3 2.6 2|Bc 0 0 3 2.8', '~boat 0 0 .5 1.5|@cook -2 6.8|long_table 5 5 -.3|feast 7.6 2.6 -.6|smoke_hut -7.4 4 .4 .9|lamp_line 3 6.6|firewood -7 0 .7|barrel 6 7'),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('reeds', side * (half + 0.5), 0, 0, { inSolid: true, scale: 1.2 }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); },
    rims: [[SOLID.forest, ['reeds', 'reeds', 'bush'], 0.55], [SOLID.water, ['reeds'], 0.3]], crumbs: [[['reeds', 'shells'], 0.2, [0.5, 0.9], [G.grass, G.dirt]]], finish(c, p) { flats(c, p, 'BC', 3); },
  },
  // ------------------------------------------------------------ Der alte Zwicker: weites Watt, nur die Muschelhügel bleiben immer trocken
  sea_crab: {
    isle: 'reef', base: SOLID.water, floor: G.shallow, way: { half: 3.6, ground: G.shallow, rough: 1.2 },
    land(c, p) { shore(c, p, 'SK', SOLID.forest, 2); shore(c, p, 'E', SOLID.cliff, 2.6, 2); ridge(c, SOLID.cliff, 2, [70, 78, 8], [132, 66, 7]); },
    shape: { A: blob(1.4, 1.1, 1), C: blob(1.4, 1.1, 1), D: blob(2), E: blob(1.6) },
    rooms: {
      S: spot('Der Reusenschuppen', 'Ho 0 0 10 8|W -3 5.6 4 1.8', '@fish -3 6|@cargo 5 5|buoy 7 2|buoy 7.8 1 1 .8|nets -7 1 .8|boat 7 -2 .4'),
      // Schalen über Schalen: Hier frisst jemand seit sehr langer Zeit
      A: spot('Der große Muschelhügel', 'Ho 0 0 9 7|Bc 0 2.1 3.4 3', '~giant_clam 0 2.1 0 2.4|@clams -4 6.4|@clams 5 6|giant_clam -8 2 .4 1.4|shells -6 0 0 1.6|shells 7 1 0 1.6|shells 0 7.4 0 1.6|bones 8 -2|fish_rack 8.4 3 -.6', [.4, 4.6]),
      K: spot('Die leer gefressenen Körbe', 'Ho 0 0 8 6', 'crate -3 5 .2|crate -1 5.8 1 .8|barrel 1.6 5.4|fish_rack 4 4.4 -.4|bones -5 1|skull_pile 5 0'),
      C: spot('Das Feld der Blaslöcher', 'Po 0 0 8 6|Bo -7.6 0 2.8 2.8|Bo 7.6 1 2.8 2.8|Vc 0 2.1 3.2 3', 'sea_stack 0 8.4 0 1.3|@reef -5 6|@reef 6 6|~kelp -7.6 0|~kelp 7.6 1|shells -5 -4|rock_large 6 -4 0 .8', [0, 5]),
      D: spot('Die Rinne der Krebse', 'Ho 0 0 5 4', 'sea_stack -6 5.4 0 1.1|sea_stack 6 5 0 1.2|driftwood 0 6 .2|giant_clam 7 0 -.4 1.2|coral -7 0 0 1.5|skull_pile 3 5'),
      E: spot('Zwickers Vorratskammer', 'Ho 0 0 11 9|So 9 -3 3 3|Bo -9.6 -2 3 3', 'boat_wreck -4 8 .4 1.4|@wreck 6 7|@clams -9 4|@cargo 9 3|cage 2 8.6 .2|bones -6 5|skull_pile 7 1|~kelp -9.6 -2 0 1.4|giant_clam 9 -3 0 1.4|shells -7 -5 0 1.4', [0, 5.6]),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('kelp', side * (half + 0.2), 0, i, { collide: 0 }); else if (i % 3 === 1) s.put('shells', side * (half - 0.4), 0, i, { collide: 0 }); },
    rims: [[SOLID.water, ['kelp', 'rock'], 0.12], [SOLID.cliff, ['rock', 'coral'], 0.24]], crumbs: beach,
  },
  // ------------------------------------------------------------ Umzug mit Hühnern: drei Höfe auf Inseln, vorbei an den Wachlaternen, Ziel ist die Küste
  sea_families: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.path }, courses: [{ rocks: 9, loot: 1 }, { rocks: 7.4, loot: 2 }, { rocks: 8, loot: 2 }, { rocks: 9, loot: 1 }],
    land(c, p) { for (const k of 'SACE') shore(c, p, k, SOLID.forest, 1.4); shore(c, p, 'X', SOLID.forest, 5, 2.2); },
    shape: { A: blob(1.4), C: square(1, 1, 0.4), E: blob(1.6), X: blob(1.4) },
    rooms: {
      S: spot('Swantjes Bootsschuppen', 'W 0 0 8 5|B 7.6 0 2.7 3', '~stilt_hut -4 7.4 .1 .8|~boat 7.6 0 .15 1.1|woodpile 3 5.6 -.1|@arms -7 2|mooring 4.6 1.4|crate 5 4 .3|anvil -6 -1 .4'),
      // Alles steht gepackt vor der Tür, nur der Mut fehlt noch
      A: spot('Der Hof mit den gepackten Kisten', 'Po 0 0 6 4|D -6 4.6 3 1.8', '~stilt_hut 0 8.8 0 .95|@cargo -5 5|@cargo 6 4.6|laundry -8 1 .8|cart 8 0 -.6|hen -3 3|hen 6 -1|flower_bed 7.6 2.4|crate -6 -2 .3', [0, 4.6]),
      C: spot('Der Hühnerhof', 'Do 0 0 7 5', '~smoke_hut -5 7.4 .1 .9|hen 3 4|hen 5 3|hen -4 2.6|hen 6.4 0|hen -6 -1|haystack 5.6 6 0 .9|fence 0 7.4|fence 2 7.4|sacks 8 2|barrel -7.6 2|cage 7.6 4 -.5 .8', [0, 4.6]),
      E: spot('Großmutters Haus', 'Wo 0 0 5 4|So 8 -1 2.8 3|E -7 0 3 3', '~stilt_hut -1 8.6 0 1.05|garden_bench 4 5.4 -.2|flower_bed -5 5|flower_bed -7 3.4 .4|laundry 7 3.4 -.6|@green -7 -1|table 6 5.4 -.3|lantern 2 5.6', [0, 4.4]),
      X: spot('Die alte Landungsstelle', 'Ho 0 0 10 8|Wo 0 0 6 5|Bo -8 -2 3 3.4', '~gatehouse 0 11 0 .85|~boat -8 -2 .1 1.1|@cargo 6 5.6|@graves -6 5|lamp_line 1 6.6|mooring -5 1.4|cart 8 1 -.6|bunting 4 7.4'),
    },
    rims: [[SOLID.forest, ['reeds', 'bush'], 0.34]], crumbs: [[['shells', 'reeds'], 0.2, [0.5, 0.9], [G.grass, G.sand]]],
  },
  // ------------------------------------------------------------ Falsche Laternen: Riffe voller Wracks, auf jedem ein Licht, das lügt
  sea_lures: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.sand }, courses: [{ rocks: 6, loot: 1 }, { rocks: 5.6, loot: 1 }, { rocks: 6, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 2.4); shore(c, p, 'AC', SOLID.cliff, 1.4); shore(c, p, 'E', SOLID.ruin, 3, 2); shore(c, p, 'X', SOLID.forest, 4, 2); ridge(c, SOLID.forest, 2, [102, 32, 10]); },
    shape: { A: blob(2), C: bowl(SOLID.cliff, 1.6), E: blob(1.6) },
    rooms: {
      S: spot('Der Steg mit dem echten Licht', 'W 0 0 8 5|B -7.6 0 2.7 3', 'brass_lamp 0 6 0 1.3|lantern 4 5|@cargo 6 3|~boat -7.6 0 .15|mooring -4.6 2|garden_bench 3 6.6'),
      A: spot('Das Riff der vier Laternen', 'Do 0 0 6 5|Bo 8 -1 2.8 3', '@wreck -4 6|lantern 3 5.4|lantern 5.4 4|lantern -7 2|bones 4 7|skull_pile 7 3|~driftwood 8 -1 .4|sea_stack 1 8.6 0 1.1', [0, 4.8]),
      C: spot('Wo der Nebel wohnt', 'To 0 0 7 5|Bo -8 -1 2.8 3|So 7 -3 3 2', 'sea_stack -5 7 0 1.6|sea_stack 6 6.6 0 1.3|monolith 1 8.4 0 1.1|~chain_pillar -8 2.4 0 1|lantern 8 1|kelp 7 -3 0 1.3|candles 3 5', [-.4, 5]),
      // Ein Lager voller Laternen, und keine davon meint es gut
      E: spot('Das Lager der Irrlichtfischer', 'Ho 0 0 9 7|So 7.6 -3 3 2.4', 'sail_tent -4 6.4 .2 1.3|sail_tent 5 7 -.2 1.1|lantern -1 6|lantern 2.4 6.4|lantern -7 3|lantern 7.6 3.4|lamp_line 1 7.6|net_rack -8 0 .8|bones 6 1|@cargo -7 -3', [.4, 4.8]),
      X: spot('Das Haus mit dem Licht im Fenster', 'Eo 0 0 9 7|Wo 0 6 5 2|Bc 0 0 3 2.8', '~well 0 0 0 2.2|~stilt_hut 0 9.6 0 1.15|@green -6 4.6|flower_bed 5 5.4|flower_bed 7 4 -.4|garden_bench 4 7 -.1|well 8 0 0 .9|fence -8 1 .9|laundry -7 -2 .9'),
    },
    wayside: lamps(3), rims: [[SOLID.cliff, ['rock', 'kelp'], 0.24], [SOLID.forest, ['reeds', 'bush'], 0.4], [SOLID.ruin, ['driftwood', 'rock'], 0.22]], crumbs: beach,
  },
  // ------------------------------------------------------------ Schon ausgepreist: heller Strand, im Sand glüht es
  sea_amber: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.6, ground: G.sand, rough: 1 },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.forest, 2.6, 2); ridge(c, SOLID.forest, 2.2, [76, 76, 14], [88, 10, 7]); },
    shape: { A: blob(1.4), C: blob(1.8), E: blob(1.4), X: court(1, 1, 0.4) },
    rooms: {
      S: spot('Corvins Preisschilder', 'Wo 0 0 6 4', 'sail_tent -3 6 .1 1.1|table 1.4 5.4|table 4.4 4.8 -.3|crate 6.6 3 .3|crate -6 3 .4|banner 3 6.6|lantern -5.4 4.6|sacks 7 1|urn 6 -1'),
      // Im Sand glimmt es, wo gegraben wurde, und niemand hat das Loch zugeschüttet
      A: spot('Die erste Fundstelle', 'So -7 -1 3 3|Do 5 4 3.4 2', 'crystal_blue 5 5.6 0 1.3|crystal_blue 7 4 1 1|@arms 2 7|@camp -5 6|crate 8 1.4 .3|sand_drift -7 2|woodpile 8 -2 -.8|urn 6 2.6', [-.6, 4.8]),
      B: spot('Das ausgewaschene Ufer', 'So 0 -1 8 5|Do 0 1 3 2.4', 'driftwood -4 5.4 .3|@wreck 4 6|crystal_blue -6 4 0 1.2|crystal_blue -7 1 1 .9|shells 7 1 0 1.4|kelp 6 -3'),
      C: spot('Der Fassplatz der Schmuggler', 'Do 0 0 7 5|Bo 8 -2 2.8 3', 'boat_wreck -5 6.4 .3 1.2|cask 4 6.6 -.1|cask 7 5 -.4|barrel 2 6|barrel 5 4|barrel 6 4.4|barrel -7.6 2|barrel -8.4 1|~boat 8 -2 .3 .9|@cargo -7 -3', [0, 4.8]),
      E: spot('Das Nest im Bernstein', 'Bo 7.6 0 3 3|Do -4 5 3.4 2', 'sea_stack -6 7 0 1.3|crystal_blue -3 5.8 0 1.5|crystal_blue 3 6.6 1 1.6|~crystal_blue 7.6 .4 0 1.8|bones -7 2|skull_pile 6 4.6|@clams -7 -3|coral 9 4 0 1.4', [.2, 4.8]),
      X: spot('Der alte Verladesteg', 'Wo 0 0 11 8|B 9 -2 3 3.4|Bc 0 2.1 3.6 3', '~crane 0 2.1 0 1.2|crane 5 6.6 -.3 1.2|@cargo -4 7|@cargo 8.4 3.4|cart -8 3 .6|~boat 9 -2 .15 1.2|cask -8.6 0 .8|mooring 5.4 -1|mooring 5.4 -4'),
    },
    wayside: lamps(4), rims: [[SOLID.forest, ['reeds', 'bush', 'driftwood'], 0.34]], crumbs: beach, finish(c, p) { flats(c, p, 'SA AB BC CE EX', 2.4); },
  },
  // ------------------------------------------------------------ Nacht über dem Riff: ein Rundweg um ein Loch, in dem das Meer schwarz ist
  sea_dark: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.9 },
    land(c, p) { shore(c, p, 'SABCDE', SOLID.cliff, 3, 2.2); ridge(c, SOLID.cliff, 2, [70, 78, 26]); ridge(c, SOLID.void, 1.2, [74, 78, 17]); },
    shape: { A: blob(1.8), C: bowl(SOLID.cliff, 2.4), E: blob(1.6) },
    rooms: {
      S: spot('Der Platz vor dem Loch', 'To 0 0 5 4|Vo 7.4 0 2.6 3', '@graves -3 6|candles 2 5.4|@altar 4 6.8|~chain_pillar 7.4 3.4|rock_large -7 1 0 .8'),
      A: spot('Die Brut im Korallengarten', 'So -7 -1 3 3|Do 0 0 5 4', 'coral -4 6 0 2.6|coral 4 6 1 2.2|coral 0 7.6 2 2|coral 7.6 2 0 1.8|coral -7 -1 1 1.6|kelp 6 -2 0 1.3|shells 5 4', [0, 4.6]),
      B: spot('Der Steg am Abgrund', 'W 0 0 5 4|Vo -7.4 0 2.8 3.4', 'mooring -3.6 3.6|mooring 3.6 3.6|~chain_pillar -7.4 3.6 0 1.1|chain_pillar 7.4 3.6 0 1.1|@cargo 0 6.6|lantern -2.4 5|chain_link 3 6.6 .3 .8'),
      // Hier scheint kein Stern. Nur der Stein leuchtet, und niemand weiß, für wen
      C: spot('Der Kessel ohne Sterne', 'To 0 0 7 5|C 0 7 4 2', 'monolith 0 8.6 0 1.6|rune_stone -4 6.6 .2 1.2|rune_stone 4 6.6 -.2 1.2|candles -2 5.4|candles 2 5.4|rock_large -8 2 0 1|rock_large 8 2 0 1|skull_pile -7 -1|crystal_blue 7.6 -2 0 1.2', [-.2, 5]),
      D: spot('Die nassen Stufen', 'P 0 0 4 3|Bc 0 0 3 2.8', '~crystal_blue 0 0 0 3.2|stairs 0 7 0 1.3|@gems -6 5|crystal_blue 5.4 5.4 1 1.4|~coral 6 -2 0 1.5|rune_stone 3 6'),
      E: spot('Der Rand, der abbricht', 'Do 0 0 8 6|Vo 9 1 3 3.4', 'sea_stack -5 8 0 1.5|sea_stack 6 7.4 0 1.3|rubble -8 3 0 1.2|~rubble 7.4 4.4 1 1.2|driftwood 3 6.4 .4|prop_beam -2 7.4 .2|bones 6 -3', [0, 1.6]),
    },
    wayside: lamps(4), rims: [[SOLID.cliff, ['rock', 'coral'], 0.24]], crumbs: beach, finish(c, p) { flats(c, p, 'AB CD', 2.8); },
  },
  // ------------------------------------------------------------ Elskes Herzen: ein stiller Strand, an dem Holzfrauen aufs Meer schauen
  sea_hearts: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.2, ground: G.wood, rough: 0.6 },
    land(c, p) { shore(c, p, 'SABCEK', SOLID.ruin, 2.8, 2); ridge(c, SOLID.forest, 2, [72, 66, 14], [128, 72, 12]); },
    shape: { A: blob(1.4), C: blob(1.6), E: square(1, 1, 0.4) },
    rooms: {
      S: spot('Elskes erster Bauplatz', 'Wo 0 0 5 4', 'boat 0 6 1.3 1.1|woodpile -5 4.6 .3|woodpile 5 4.4 -.3|stump -6 2|@arms 6 1|driftwood -5 -2 .5'),
      A: spot('Das kippende Deck der „Annegret“', 'Wo 0 0 9.6 7.4|S 8 -3 3 2.4', '~ship_stern -1 9.6 0 1.05|figurehead 5.6 6 -.2 1.2|candles 4 5|@cargo -6 5|chain_link 7.6 1 .5 .8|barrel -8 1|mast -7.6 -2 .3', [1, 5]),
      // Holzfrauen in einer Reihe, alle blicken aufs Meer hinaus
      B: spot('Der Strand der Holzfrauen', 'D 0 5 6 1.8|Bc 0 0 3 2.8', '~figurehead 0 0 0 2.4|figurehead -5 5.4 0 1.4|figurehead -2 6.4 0 1.4|figurehead 1.2 6.4 0 1.4|figurehead 4.4 5.4 0 1.4|candles -3.6 4.4|candles 3 4.4|shells 6.4 0 0 1.4|driftwood -7 1 .6'),
      K: spot('Das Bett im Boot', 'So 4.6 1.6 2.8 2.8', 'boat 4.6 1.6 .5 1.1|lantern 3 5.4|candles -3 5|shells -4.6 1|fur_rug -2.6 3.4'),
      C: spot('Die Reihe der fünf Gesichter', 'Do 0 0 7 5|So 7 -3 3 2.4', 'figurehead -6 5 .3 1.2|figurehead -3 6.6 .1 1.2|figurehead 0 7.4 0 1.2|figurehead 3 6.6 -.1 1.2|figurehead 6 5 -.3 1.2|mast -8 1 .3 1.1|@graves 7 1.4|driftwood -6 -3 .6', [0, 4.6]),
      E: spot('Die alte Werft', 'Wo 0 0 10 8|B 8.4 -1 3 3.6|D -7 5 3 2', 'crane 5 6.6 -.4 1.2|~boat 8.4 -1 .1 1.3|~ship_rib 8 3.6 .1|figurehead -4 7.4 .1 1.5|woodpile -7 5 .3|woodpile -8.6 2.6 .6|@arms 0 8.4|anvil -7 0 .6|table -6 -3 .5|mooring 5 1|mooring 5 -3.4', [.4, 5.2]),
    },
    wayside: lamps(3), rims: [[SOLID.ruin, ['driftwood', 'rock'], 0.22], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: beach, finish(c, p) { flats(c, p, 'BC', 3); },
  },
};
