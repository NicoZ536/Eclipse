/** Valtheris, freie Aufträge, erster Teil. Aufbau der Räume: Wahrzeichen (`*`) rund 7 m hinter der Mitte, Deckung auf halber Strecke, vorn nur Niedriges. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const quarter = Math.PI / 2;
export const LOOKS_B: Record<string, Look> = {
  // Felswände und Rampen, die sich nach innen in die Grube drehen; immer wieder kreuzt das Gleis der Loren den Weg
  q_valtheris_ore: {
    way: 'pfad', half: 4, masonry: 0, road: [G.dirt, G.stone], accent: 'rock_large',
    land: (d) => d.all(F.cliff).disc(88, 62, 13, F.void, 2).rect(0, 100, 50, 128, F.forest, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put(side > 0 ? 'rock' : 'blocks', side * (half - 0.8), 0, 0.3, { scale: 0.9 }); else if (i % 4 === 1 && side < 0) s.put('torch', side * (half - 0.4), 0); },
    worldProps: '^prop_beam 38 21 90 1.4; ^rail_track 110 46 10; ^rail_track 111 51 10; ^rail_track 100 88 40; ore_cart 107 56 10; ^prop_beam 80 27 90 1.4',
    rooms: {
      S: { name: 'Rampe zum Steinbruch', foot: round(10.5, 1.2), floor: { base: G.dirt, rim: G.stone }, plan: 'rect stone 0 0 11 3', props: '*house_ruin -6.5 -6.5 45 0.9; row blocks 1 -9 6 -8 2 15; barrel -9 2; ~rail_track -3 6 90; ore_cart 4 7 90; lantern -8 5; rock 8 6' },
      // Halb behauene Könige stehen in Reih und Glied und warten auf ihr Gesicht
      A: { name: 'Hof der Steinmetze', foot: facing(12, 12, 6.6, 1), floor: { base: G.stone, rim: G.dirt }, plan: 'rect tile 0 0 12 3; disc dirt -5 6 4', props: '*statue_giant -5 -5 45 0.9; row statue_broken 3 -9 8 -10 2; row blocks -9 3 -8 5 2 75; row pillar 10 -5 10 -2 2; table 6 -6 -45; blocks -3 8 15; rubble 9 8' },
      // Hier brach die Wand ab: Eine Hälfte des Platzes fehlt, im Schutt glimmt das Erz
      B: { name: 'Bruchkante', foot: round(13, 1.6), floor: { base: G.dirt, rim: G.stone, depth: 4 }, mark: [5.6, -6.6], plan: 'disc #void 9 9 5; disc stone -5 -5 5', props: '*rock_large -6.5 -6.5 0 1.7; *rock_large -10.5 -1.5 60 1.2; prop_beam 1 -10 0 1.2; row blocks 10 -8 11 -5 2 -45; row fence 3 10 6 4 2 105; ore_cart -6 6 45; ~rail_track -8 8 45; crate -3 9; barrel 11 -2' },
      // Zwei Gleise kreuzen sich, die Loren stehen noch beladen da
      C: { name: 'Lorenweg', foot: box(11, 12, 5, 1.2), floor: { base: G.dirt, rim: G.stone }, plan: 'line ash 1.5 -9 -6 9 8', props: '*crane -7 -5.5 60; row ~rail_track -4 -10 -4 -2 3; ore_cart -4 -7; row ~rail_track 6 2 6 10 3; ore_cart 6 6; row blocks 3 -10 8 -10 2; coal_heap 8 -5 0 0.8; prop_beam -7 8 60; lantern 4 -7; rock -3 10' },
      D: { name: 'Unter dem Überhang', foot: round(13, 1.6), floor: { base: G.stone, rim: G.dirt, depth: 4 }, mark: [5.4, -6.4], plan: 'disc shallow -4 6 3; disc corrupted -5 -5 4', props: '*rock_large -6 -6.5 0 1.9; *rock_large 0.5 -11 40 1.4; *rock_large -11 0.5 80 1.3; crystal_violet -3 -8; crystal_violet -8 -3; crystal_blue -7 6 0 0.8; row prop_beam 8 -2 8 3 2 90; row blocks 6 8 3 10 2 -15; campfire 6 5; bones -2 9' },
      // Der tiefste Punkt: Der Kran beherrscht die Grube, unter ihm glänzt das Wasser
      E: { name: 'Sohle am alten Kran', foot: facing(15, 14, 8, 1.2), floor: { base: G.stone, rim: G.dirt, depth: 4 }, mark: [1.4, -8.4], plan: 'disc dirt 0 0 7; disc shallow 8 8 4; line ash 1.5 -13 7 -5 4 0 0', props: '*crane -6 -6 45 1.5; *rock_large -12 -1 0 1.4; *rock_large 5.5 -13 0 1.4; trip_hammer 10 -8 -45; row blocks -10 1 -9 5 2 75; row ~rail_track -12 7 -6 5 2 60; ore_cart -8 7 60; crystal_violet 12 -4; crystal_violet 6 10 0 0.8; row crate 12 1 12 3 2; coal_heap -4 10 0 0.8' },
    },
  },
  // Kiesweg im Halbkreis durch Hecken und Königsgräber; in der Mitte steht die Totenkapelle am Teich
  q_valtheris_names: {
    way: 'pfad', half: 3.4, masonry: 0, road: [G.path, G.grass], accent: 'statue',
    land: (d) => d.all(F.forest).ring(5).disc(50, 78, 12, F.ruin, 0).disc(108, 88, 14, F.water, 1.5),
    side: (s, i, side, half) => { s.put(i % 3 === 0 ? 'gravestone' : 'bush', side * (half - 0.5), 0, -side * quarter, { scale: i % 3 ? 0.8 : 1.1 }); if (i % 4 === 1 && side > 0) s.put('candles', side * (half - 0.9), 1.4, 0, { collide: 0 }); },
    worldProps: '^arch 26 78 0 1.1; ^arch 84 26 90 1.1; ^arch_broken 118 45 40 1.2',
    rooms: {
      S: { name: 'Friedhofstor', foot: facing(10.5, 10.5, 8.2, 0.5), floor: { base: G.grass, rim: G.moss }, plan: 'disc path 0 0 5; line path 2 0 0 -6 -6', props: '*tree_giant -7 -7 0 0.9; statue 1 -9 0 1.2; statue -9 1 90 1.2; fence 6 -9; row gravestone 6 -5 9 -5 2 -15; row gravestone -9 4 -6 7 3 120; candles 1 -7; bush 7 6; urn -3 8' },
      // Zwischen den Steinen lehnt das Werkzeug derer, die darunter liegen
      A: { name: 'Gräber der Handwerker', foot: box(12, 12, 5, 0.8), floor: { base: G.grass, rim: G.moss }, mark: [6, -5.6], plan: 'line path 2 -5 -10 -5 10; rect dirt -8 -3 2 7', props: '*tree_twisted -6.5 -6.5 0 1.1; row gravestone -10 -2 -10 7 4 90; row gravestone -8 3 -8 7 2 90; row gravestone 1 -10 9 -10 4; anvil -6 5 60; millstone 9 6 -120 0.8; dug_earth 6 6 30; coffin 8 9 60; candles -8 1; candles 3 -8' },
      B: { name: 'Allee der Könige', foot: box(13, 9, 2), on: G.grass, plan: 'rect tile 0 0 13 3; rect path 0 -6 13 2', props: 'row statue -11 -6 -5 -6 2 0 1.5; row statue 5 -6 11 -6 2 0 1.5; *statue_giant 0 -8 0 0.8; row coffin -8 -7 8 -7 2 90; row brazier -3 -5 3 -5 2; row bush -11 6 11 6 6; row urn -8 6 8 6 2 0 1.2' },
      // Unter der Linde haben sie unterrichtet; ihre Schüler stellten die Bänke dazu
      C: { name: 'Gräber der Lehrer', foot: round(12.5, 0.8), floor: { base: G.moss, rim: G.grass }, mark: [3.4, -7.4], plan: 'disc grass -4 -4 6; disc stone 0 0 4', props: '*tree_giant -7 -7 0 1.1; row garden_bench -6 -1 -4 4 2 60; lectern 5 5 -135; row gravestone -10 -1 -10 5 3 75; row gravestone 9 -7 11 -3 3 -60; book_pile 6 6; candles -5 -4; candles 9 1; fern -5 8' },
      F: { name: 'Totenkapelle', foot: niches(10), plan: 'rect tile 0 -3 2.5 7; disc shallow 8 0 2.5', props: '*altar 0 -9.5 0 1.2; row candles -3 -9 3 -9 2; statue -10 0 90 1.2; row garden_bench -5 -3 -5 2 2 90; row garden_bench 5 -3 5 2 2 -90; row pillar -6 -6 6 -6 2; coffin -8 3 75; urn 5 5' },
      // Alle Wege enden vor dem ersten König; der See spiegelt seine Krone
      D: { name: 'Königsgruft', foot: facing(15, 13, 7.8, 0.4), floor: { base: G.grass, rim: G.moss }, mark: [1.4, -8], plan: 'disc tile 0 0 7; line path 2.5 -6 -6 0 0 -15 0; disc shallow 11 9 4', props: '*statue_giant -6 -6 45 1.15; row statue 5 -11 10 -11 2 0 1.3; row statue -12 5 -13 9 2 90 1.3; row coffin -9 5 -9 8 2 75; row coffin 7 -8 11 -7 2; row gravestone -5 11 2 11 3 180; row gravestone 13 -5 13 1 3 -90; tree_dead 14 -9; row reeds 8 7 13 5 3; candles 4 -10; urn 7 6' },
    },
  },
  // Inseln im Kanal, dazwischen lange Brücken über schwarzem Wasser; jede Insel gehört einem anderen Gewerbe
  q_valtheris_brothers: {
    way: 'gerade', half: 3.4, road: [G.tile, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.water).ring(5).disc(54, 98, 13, F.ruin, 1.5).disc(108, 24, 14, F.ruin, 1.5),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 3 === 1) s.put('lantern', side * (half - 0.5), 0); },
    worldProps: '^arch 22 84 0 1.1; ^arch 70 46 45 1.1; ^arch 98 80 45 1.1; ^arch 124 76 -30 1.1',
    rooms: {
      S: { name: 'Anlegestelle', foot: plus(box(10, 8), at(box(4, 4), -6, 7)), on: G.wood, plan: 'rect stone 0 -4 10 4; rect tile 0 0 2.5 8', props: '*crane -5.5 -6 45 1.2; row mooring -9 -5 -9 1 2; row crate 6 -7 8 -7 2; barrel 9 -4; nets 8 2; row mooring -9 8 -3 10 2; boat -6 7 105; lantern 9 6' },
      // Das Fährhaus steht auf Stelzen halb im Wasser
      A: { name: 'Insel der Fährleute', foot: facing(12, 12, 6.6), mark: [5.4, -6.6], plan: 'rect wood -5 -5 3 6 45; rect #water 9 9 4 4; rect wood 9 1 2.5 4', props: '*stilt_hut -5.5 -5.5 45 1.1; row net_rack -9 3 -10 6 2 90; boat -6 7 15; row mooring 11 -7 11 4 3; barrel 4 -11; crate -4 10; fish_rack 9 -3 -75' },
      B: { name: 'Brückenmarkt', foot: box(13, 9), on: G.tile, plan: 'rect wood -8 -6 4 3; rect wood 8 -6 4 3; disc stone 0 0 5; line path 1.6 -13 6 0 3 13 6', props: 'cart -7 6 120; row fish_rack 6 7 10 5 2 -150; row !house_ruin -8 -11 8 -11 2; long_table -9 -5; long_table 9 -5; row sacks -12 -4 -12 -1 2 90; row barrel 12 -4 12 -2 3; well 0 -7; ~bunting 0 -9; lantern 11 6' },
      C: { name: 'Insel der Gerber', foot: round(12.5), floor: { base: G.stone, rim: G.dirt }, mark: [5.8, -6], plan: 'disc dirt -4 -4 5; rect #water -6 7 3 2.5 45', props: '*smoke_hut -6.5 -6.5 45 1.4; pelt_rack 0 -10; pelt_rack 9 -6 -60; row bath_tub:3 9 2 7 6 2 -120; row barrel 4 9 7 8 3; skull_pile 2 10; crate 11 -1' },
      // Das Zugwerk hebt die Brücke; seine Kette läuft quer über den Platz
      D: { name: 'Insel am Zugwerk', foot: facing(12, 11, 6.4), mark: [4.4, -7], plan: 'disc tile 0 0 5; rect wood -5 -5 2.5 5 45', props: '*gearwork -5 -5 45 1.3; *tower_ruin 9 -13 0 0.9; ~chain_link -3 5 60; chain_link -8 6 30; anchor 8 -3 -45; row crate 10 1 10 4 2; weapon_rack 9 -9; row mooring -7 10 8 10 3; barrel 6 7; barrel 7 8' },
      E: { name: 'Ufer der Eselstreiber', foot: facing(11, 11, 6.6), floor: { base: G.dirt, rim: G.grass }, plan: 'disc grass 5 5 5', props: '*house_ruin -5.5 -5.5 45 0.95; haystack 2 -8; haystack -8 3; row fence 4 -9 10 -9 2; row fence 10 -6 10 0 2 90; bath_tub:0 6 -6; sacks 8 -4; woodpile 7 6 -45; lantern -1 -7' },
    },
  },
  // Ein einziges Kirchenschiff in Kreuzform: Querhaus, Vierung, Langhaus, Turmhalle, davor der Hof der Bauhütte
  q_valtheris_masons: {
    way: 'gerade', half: 5, road: [G.tile, G.stone],
    land: (d) => d.all(F.forest).ring(5).rect(4, 34, 150, 70, F.ruin).rect(80, 6, 116, 106, F.ruin),
    side: (s, i, side, half) => { s.put(i % 3 === 2 ? 'pillar_broken' : 'pillar', side * (half - 0.7), 0, 0, { scale: 1.3 }); },
    worldProps: '^arch 98 107 0 1.4; ^arch 98 71 0 1.4; ^arch 78 52 90 1.4; ^arch 40 52 90 1.4',
    rooms: {
      S: { name: 'Pilgertreppe', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.grass }, plan: 'rect tile 0 -4 3 7', props: '*obelisk -6 -6 45 1.1; paar candles -5 -7; row garden_bench -9 0 -9 4 2 90; row garden_bench 9 -3 9 2 2 -90; bush 7 7; bush -6 8; lantern 5 -7; urn 5 7' },
      A: { name: 'Südliches Querhaus', foot: box(12, 13), mark: [6.6, -7.4], plan: 'rect tile 0 0 4 13; rect wood -9 -4 2.5 7', props: '*bell_frame -8.5 -8.5 45; row pillar -6 -3 -6 8 3 0 1.3; row pillar 6 -3 6 8 3 0 1.3; row prop_beam -10 -1 -10 3 2 90 1.2; row blocks -9 7 -10 10 2 45; row !statue 11 -10 11 6 4 -90; row garden_bench 9 1 9 7 3 -90; woodpile 3 -12; candles 9 -10; rubble -3 11' },
      // Die Kuppel liegt als Trümmerring am Boden, durch das Loch fällt das Licht auf die Mitte
      B: { name: 'Unter der gefallenen Kuppel', foot: facing(14, 14, 8.2), plan: 'ring tile 0 0 0 5; ring dirt 0 0 7 10', props: '*statue_giant -6 -6 45; row rubble -10 2 -7 8 3 60 1.4; row rubble 8 -7 10 -3 2 0 1.4; rubble 7 8 0 1.5; row pillar 11 -11 11 11 2 0 1.8; pillar_broken -11 11 0 1.7; candle_wall 5 -13; candle_wall -13 5 90; pillar_broken 6 5 45; bones -3 9; blocks 10 3 -60' },
      C: { name: 'Langhaus der Bänke', foot: box(16, 10), mark: [0, -7.6], plan: 'rect tile 0 0 16 2.5; rect wood -8 -6 6 2.5; rect wood 8 -6 6 2.5; rect wood 0 6 13 2.5', props: 'row !statue -13 -9 13 -9 3 0 1.3; row garden_bench -11 -6 -5 -6 3; row garden_bench 5 -6 11 -6 3; row garden_bench -11 -7 -5 -7 3; row garden_bench 5 -7 11 -7 3; row garden_bench -9 6 9 6 4; row garden_bench -9 8 9 8 4; row pillar -15 -5 15 -5 2 0 1.3; row candles -13 7 13 7 2; pillar_broken 13 5 30' },
      D: { name: 'Halle unter den Türmen', foot: facing(12, 13, 6.6), mark: [4.6, -7.6], plan: 'rect tile 0 3 3 10; disc dirt -5 -5 5', props: '*bell_tower -5.5 -5.5 45 1.15; row prop_beam 9 -10 11 -7 2 -30; row blocks -9 2 -10 5 2 90; blocks -6 8 30; table 9 -3 -75; ~bell_rope -1 -9; row rubble -8 11 -4 11 2; woodpile 3 -11' },
      E: { name: 'Bauhütte', foot: facing(11, 11, 6.6), floor: { base: G.dirt, rim: G.grass }, plan: 'disc stone 5 5 5; rect wood -5 -5 2.5 4 45', props: '*house_ruin -5.5 -5.5 45 0.95; crane 7 -7 -45 0.8; row blocks 5 5 8 7 2 15; row blocks -9 2 -9 5 2 90; woodpile -5 8 15; statue_broken 3 9 165; campfire 8 1; drafting_table -5 5 120' },
      F: { name: 'Hoher Chor', foot: niches(10), on: G.tile, plan: 'disc stone 0 0 4; disc wood 7 0 3', props: '*statue_giant 0 -10 0 0.8; altar 10 0 -90 1.2; row candles 9 -3 9 3 2; row pillar -6 -6 6 -6 2 0 1.2; garden_bench 2 6 180' },
      G: { name: 'Kapelle der Schwurmutter am Chor', foot: niches(9), plan: 'disc grass 7 0 3; rect tile 0 -3 2 6', props: '*statue 0 -9 0 1.5; row candles -2 -8 2 -8 2; coffin -8 0; flower_bed 9 0 -90; flower_bed 7 3 -60; urn -5 -5; urn 5 -5; garden_bench -4 3 60' },
    },
  },
  // Rundweg an der Kante eines Lochs, in dem ein ganzes Viertel verschwunden ist
  q_valtheris_rifts: {
    way: 'pfad', half: 3.6, masonry: 1, road: [G.stone, G.corrupted],
    land: (d) => d.all(F.ruin).ring(5).disc(70, 62, 34, F.void, 3),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.6), 0), deep = s.c.fill[s.c.idx(q.x, q.z)] === F.void; if (deep) { if (i % 2) s.put('rubble', side * (half - 0.6), 0, 0, { scale: 0.7 }); return; } s.put((['wall_ruin', 'crystal_violet', 'crate', 'pillar_broken'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: i % 4 === 1 ? 0.6 : 0.9 }); },
    worldProps: '^arch_broken 49 105 100 1.2; ^arch_broken 26 74 0 1.2; ^arch_broken 80 21 90 1.2; ^arch_broken 111 43 30 1.2',
    rooms: {
      S: { name: 'Rand des Lochs', foot: box(11, 9, 3, 0.8), floor: { base: G.stone, rim: G.dirt }, plan: 'disc #void 0 -9 4; disc corrupted 0 -4 4', props: '*tower_ruin -11 -8 60 0.8; eclipse_shard 8 -7; lantern -8 -3; row crate 9 2 9 4 2; barrel 5 7' },
      // Mitten durch Küche und Schlafkammer läuft die Bruchkante; der Tisch ist noch gedeckt
      A: { name: 'Halbes Wohnhaus', foot: facing(12, 12, 6.6, 0.8), on: G.wood, mark: [5.4, -6.6], plan: 'disc #void 1 10 3; rect tile -5 -5 3 5 45; line corrupted 1.5 3 11 11 2', props: '*hearth -5 -5 45 1.3; table -6 4 15; row stump -7 5 -4 5 2; bunk 9 -9 -30; bookshelf -11 7 90; urn 10 -5; crate -5 9; fur_rug -5 -2 45' },
      B: { name: 'Abgerissene Gasse', foot: box(10, 12, 3, 1), floor: { base: G.stone, rim: G.dirt }, plan: 'line path 2 0 -12 0 12; disc #void 9 -1 3; disc corrupted 6 -1 3', props: 'row !house_ruin -11 -7 -11 1 2 90; lantern -6 -10; row barrel -7 5 -7 8 2; ~cloth_line 0 -9; pillar_broken 6 5 45; rubble 7 8 0 1.3; crystal_violet 7 3 0 0.8; crate -5 -4 15' },
      C: { name: 'Schiefer Brunnenplatz', foot: round(12.5, 1.2), floor: { base: G.stone, rim: G.dirt }, mark: [6, -5.6], plan: 'disc tile -4 -4 5; disc corrupted 4 6 4; disc shallow -5 -4 2.5', props: '*well -5.5 -5.5 60 1.4; statue_broken -1 -10 15 1.2; eclipse_shard 7 7; row rubble -10 2 -7 7 2 75 1.3; tree_dead -10 -3; garden_bench 3 -8 -15; pillar_broken 10 -1 -60; crystal_violet 3 9; urn -5 6' },
      D: { name: 'Hängende Stube', foot: facing(11, 10, 6.4), on: G.wood, plan: 'disc #void 9 -8 3; disc #void -8 8 3; disc tile 0 0 3', props: '*hearth -5 -5 45 1.2; table 1 -7 15; candles 3 -8; row crate 9 1 10 3 2; fur_rug -3 -3 45; crystal_violet 5 -6 0 0.8' },
      // Hier steigt es herauf
      E: { name: 'Maul der Tiefe', foot: round(13, 1.4), floor: { base: G.stone, rim: G.corrupted, depth: 4 }, mark: [5.4, -7], plan: 'disc #void -10 -2 3.5; ring corrupted 0 0 4 8; disc corrupted -4 -4 4', props: 'eclipse_shard -10 4 0 1.2; eclipse_shard 4 -11; row crystal_violet -6 6 -3 9 2 0 1.2; crystal_violet 9 -4; row skull_pile 6 6 9 3 2; bones 2 8; rubble 10 6 0 1.3' },
      F: { name: 'Verschütteter Keller', foot: facing(9, 8.5, 6.4), floor: { base: G.dirt, rim: G.stone }, plan: 'rect wood 4 4 4 3', props: '*cellar_door -5 -5 45 0.9; row barrel 1 -8 5 -8 3; prop_beam -8 2 90; rubble 2 7' },
    },
  },
  // Offenes Feld mit Gräben, Zelten und Belagerungsgerät, das niemand abgebaut hat; hinten wartet die unversehrte Mauer
  q_valtheris_banners: {
    way: 'gerade', half: 4, masonry: 0, road: [G.dirt, G.ash], accent: 'banner_torn',
    land: (d) => d.all(F.cliff).rect(0, 0, 162, 16, F.wall).patches(F.forest, 24, 0.66, 91).disc(118, 96, 16, F.water, 2),
    side: (s, i, side, half) => { if (i % 2) s.put('fence', side * (half - 0.4), 0, quarter); else s.put((['prop_beam', 'skull_pile', 'barrel', 'banner_torn'] as const)[(i / 2) % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.85 }); },
    worldProps: '^prop_beam 38 108 90 1.5; ^prop_beam 74 88 45 1.5; ^arch_broken 122 47 40 1.3; anchor 82 34 30',
    rooms: {
      S: { name: 'Äußerer Graben', foot: round(10.5, 1.2), floor: { base: G.dirt, rim: G.ash }, plan: 'line shallow 1.5 -9 3 -4 6 3 8; line ash 1.5 -8 -4 0 -7 8 -6', props: '*buried_colossus -7 -7 45 0.8; row fence -1 -9 6 -8 2; fence -9 1 90; barrel -6 7; skull_pile 7 6; bones -2 7' },
      // Zelte im Ring um das große Feuer
      A: { name: 'Zeltstadt der Eroberer', foot: round(15, 1.4), floor: { base: G.dirt, rim: G.ash, depth: 4 }, mark: [7, -6.4], plan: 'disc ash 0 0 4; ring path 0 0 6 9', props: '*sail_tent -7.5 -7.5 45 1.5; tent -1 -12; tent -12 -1 90; tent -10 8 135; campfire -6 5; row weapon_rack 4 -10 12 -7 2 -30; row log -8 3 -3 7 2 60 0.8; row barrel 3 12 5 11 3; paar banner -10 -4 1.4; bones 6 6' },
      B: { name: 'Quergraben', foot: box(13, 7, 2, 1), floor: { base: G.dirt, rim: G.stone }, plan: 'rect ash 0 -5 13 2; rect wood 0 0 4 7; rect shallow -9 3 3 3; rect shallow 9 3 3 3', props: 'row prop_beam -10 -6 10 -6 4 0 1.2; row weapon_rack -7 -5 7 -5 2; row crate -11 -2 -11 1 2; bones -6 4; skull_pile 7 5; row bridge_rail -4 4 4 4 2 90; barrel 12 -2; lantern 5 -5' },
      C: { name: 'Stellung der Rammböcke', foot: round(14, 1.4), floor: { base: G.dirt, rim: G.ash, depth: 4 }, mark: [5.8, -6.8], plan: 'line path 2 -10 -10 0 0; disc ash 0 0 5', props: '*trip_hammer -7 -7 45 1.4; trip_hammer -11 2 75; trip_hammer 2 -11 15; row log -8 7 -4 10 3 135; row blocks 9 -3 10 1 2 -75; cart 9 5 -60; row barrel 3 11 6 10 3; skull_pile -5 6; banner_torn -4 -10 15 1.4; banner_torn -10 -4 75 1.4' },
      // Von hier sah der Feldherr zu; der Tisch mit der Karte steht noch
      D: { name: 'Karhaz’ Feldherrnhügel', foot: facing(15, 14, 8.2, 1), floor: { base: G.dirt, rim: G.ash }, mark: [1.4, -8.4], plan: 'disc ash 0 0 7; disc tile -5 -5 4', props: '*sail_tent -5.5 -5.5 45 1.3; paar banner_torn -11 -1 1.8; table 6 -8 -30 1.2; candles 7 -9; row banner_torn 6 -12 12 -8 3 -30 1.5; row weapon_rack -12 4 -10 8 2 75; row weapon_rack 12 -3 12 2 2 -90; brazier 10 -4 0 1.2; row skull_pile -6 9 -3 11 2; statue_broken 5 10 165; crate 11 5' },
      E: { name: 'Bresche in der Mauer', foot: facing(11, 11, 6.8, 1), floor: { base: G.stone, rim: G.dirt }, plan: 'line dirt 2.5 -11 0 0 0 -6 -6', props: '*tower_ruin -5.5 -5.5 45 1.1; wall_ruin 3 -8; row rubble 5 -8 9 -5 2 0 1.4; pillar_broken 6 5 30; cart -6 6 60; weapon_rack 8 7 -135; bones -3 8' },
    },
  },
  // Gefängnis: enge Gänge, vergitterte Seitenflügel und am Ende der runde Kerkerturm
  q_valtheris_jailer: {
    half: 3, road: [G.stone, G.dirt], accent: 'chain_pillar',
    land: (d) => d.all(F.wall).rect(0, 82, 72, 118, F.void, 1.5).rect(112, 0, 156, 38, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['torch', 'chain_pillar', 'cage', 'barrel'] as const)[i % 4]!, side * (half - (i % 4 === 2 ? 1 : 0.5)), 0, -side * quarter, { scale: i % 4 === 2 ? 0.8 : 0.9 }); },
    worldProps: '^toll_bar 37 22 90 1.1; ^arch 56 40 0 1; ^arch 75 62 90 1; ^toll_bar 112 62 90 1.1',
    rooms: {
      S: { name: 'Torhaus des Kerkers', foot: facing(10, 10, 8), plan: 'rect dirt 0 0 10 2.5', props: '*tower_ruin -6.5 -6.5 45 0.9; torch -1 -8; weapon_rack 5 -9; table 8 -5 -45; row cage -9 2 -9 5 2 90; barrel -5 7; skull_pile 4 8' },
      // Wer hier ankam, wartete im Käfig, bis man ihn aufschrieb
      A: { name: 'Hof der Neuzugänge', foot: facing(13, 11, 6.6), mark: [6, -6.6], plan: 'rect dirt -6 6 5 4; rect wood 8 -4 4 5; rect tile -5 -5 3 5 45', props: '*fire_bowl -5 -5 45 0.9; row cage -10 3 -11 8 3 90; row cage -7 5 -3 9 2 135; table 9 -4 -60; book_pile 11 -3; weapon_rack 12 2 -90; log 7 7 15; bones -8 1; row !cage 4 -11 11 -11 3' },
      B: { name: 'Zellengang', foot: box(8, 12), plan: 'rect dirt -6 0 2 12; rect dirt 6 0 2 12', props: 'row cage -7 -10 -7 10 5 90; row cage 7 -10 7 -6 2 -90; row cage 7 5 7 10 2 -90; row chain_pillar -4 -6 -4 6 2 90; torch 4 -11; candles 4 6; bones -5 1; skull_pile 5 -4' },
      C: { name: 'Kreuzgang der Wärter', foot: cross(13, 7), mark: [0, -8.6], plan: 'disc tile 0 0 5; rect wood -10 0 3 7; rect wood 10 0 3 7', props: '*chain_pillar -5 -11 30 1.2; row brazier -6 -6 6 6 2; row weapon_rack -12 -5 -12 5 2 90; long_table -9 -5; table 9 5 165; row barrel -6 11 -3 12 2; book_pile 9 -6; rubble 5 -11' },
      F: { name: 'Zelle der Vergessenen', foot: box(8.5, 8.5), floor: { base: G.dirt, rim: G.stone }, plan: 'disc shallow 5 5 2.5', props: '*chalk_wall -4.5 -8 0 1.2; *chalk_wall -8 -3 90 1.2; row bunk -7 2 -7 5 2 90; row skull_pile 4 -7 7 -6 2; candles -5 -6; bones 6 -3; ~straw_mat -4 5 15 0.6' },
      G: { name: 'Kammer der Schlüssel', foot: facing(8.5, 8.5, 6.4), on: G.wood, plan: 'disc tile 0 0 3', props: '*archive_shelf -5 -5 45 1.1; row !archive_shelf 2 -8 7 -8 2; row !archive_shelf -8 2 -8 6 2 90; table 6 -4 -45; candles 4 -5; crate 6 4; crate 5 6 15; chain_link -3 6 30 0.6' },
      // Käfige bis unter die Decke, sie hängen im Halbkreis um den Richtblock
      E: { name: 'Der Kerkerturm', foot: plus(facing(15, 15, 8.6), at(round(9), 5, 5)), mark: [1.4, -8.6], plan: 'disc dirt 0 0 6; ring tile 0 0 8 11', props: '*tower_ruin -6.5 -6.5 45 1.4; row cage -13 2 -14 9 4 90; row cage 5 -14 13 -14 4; paar chain_pillar -9 -1 1.3; row brazier -9 5 5 -9 2 0 1.2; row cage 9 7 7 9 2 -135; skull_pile 11 -8; bones -5 7; weapon_rack 11 -11 -45' },
    },
  },
  // Perlenkette runder Höfe mit Brunnen, verbunden durch einen Prozessionsweg voller Kerzen
  q_valtheris_glutton: {
    way: 'gerade', half: 3.6, road: [G.tile, G.stone], accent: 'statue',
    land: (d) => d.all(F.ruin).ring(5).rect(74, 5, 122, 60, F.forest, 2).rect(5, 78, 40, 148, F.water, 2),
    side: (s, i, side, half) => { s.put('candles', side * (half - 0.4), 0, 0, i % 2 ? { collide: 0, light: false } : { collide: 0 }); if (i % 3 === 1) s.put('urn', side * (half - 0.6), 1.6); },
    worldProps: '^arch 33 34 45 1.2; ^arch 60 63 45 1.2; ^arch 86 89 45 1.2; ^arch 82 113 110 1.2',
    rooms: {
      S: { name: 'Pforte der Trauernden', foot: round(10), floor: { base: G.stone, rim: G.moss }, plan: 'disc tile 0 0 5', props: '*statue_giant -7 -7 45 0.75; row candles -7 -3 -3 -7 3; paar garden_bench 2 -8; urn 6 -6; statue -4 8 150; bush 1 9' },
      // Ein Brunnen in der Mitte, darin schwimmen Papierboote
      A: { name: 'Brunnen der Kinder', foot: round(12.5), core: 2.2, floor: { base: G.stone, rim: G.moss }, mark: [6.6, -6.6], plan: 'disc tile 0 0 6; disc shallow 0 0 4', props: 'well 0 0 45 1.3; ~boat 3 2 30 0.25; swing -10 -2 75; flower_bed -3 -10 15; row candles -8 5 -5 8 3; row garden_bench 10 1 9 5 2 -105; bush 5 10; row urn 10 -5 11 -3 2' },
      B: { name: 'Brunnen der Mütter', foot: round(11.5), core: 2, plan: 'disc shallow 0 0 3; ring grass 0 0 7 9', props: 'statue 0 0 45 1.4; paar garden_bench -8 -4; row flower_bed -10 -1 -8 5 2 75; row flower_bed 1 -10 6 -8 2 -15; row candles 5 5 7 2 2; child_bed -5 6 135; urn 9 1' },
      C: { name: 'Brunnen der Soldaten', foot: round(12.5), core: 2.2, floor: { base: G.stone, rim: G.dirt }, mark: [6.4, -6.4], plan: 'disc ash 0 0 7; rect tile 0 0 8 4 45; rect shallow 0 0 6.5 2.5 45', props: 'obelisk 0 0 45 1.1; paar weapon_rack -10 -3; paar banner -11 2 1.3; row coffin -7 7 -9 4 2 135; row candles 8 4 6 8 3; skull_pile 2 10; bones 8 6' },
      // Aus dem Becken steigen die Lichter; hier hat er seinen Vorrat gehortet
      D: { name: 'Quelle der Seelenlichter', foot: facing(15, 14, 8.2), floor: { base: G.stone, rim: G.moss }, mark: [1.6, -8.4], plan: 'ring shallow 0 0 7 11; disc tile 0 0 6; line tile 2 0 0 -7 -7', props: '*statue_giant -6 -6 45 1.1; crystal_blue 10 5; crystal_blue -5 10; row urn -11 2 -11 6 4 0 1.2; row urn 5 -12 10 -11 4 0 1.2; row pillar -9 11 -2 13 2 0 1.3; row candles 7 8 12 2 4; skull_pile 8 10; statue_broken 12 6 -120' },
    },
  },
};
