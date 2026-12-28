/** Räume der fünf Schritte des Kapitels in der Unterstadt und des Wegs zu Osric. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/undercity.ts. */
import { G, SOLID, U, at, blob, box, court, facing, lake, plus, room, round, spot, square, type CellarLook } from './undercity_kit';

export const STORY: Record<string, CellarLook> = {
  // ------------------------------------------------------------ Dreimal kurz: gemauerte Gasse unter den Häusern, Wohnungstür an Wohnungstür
  cellar_knocks: {
    base: SOLID.wall, land(c) { lake(c, { x: 64, z: 56 }, 13, SOLID.cliff, 1.4); lake(c, { x: 98, z: 54 }, 12, SOLID.cliff, 1.4); },
    along: '^arch 40 29 90 1; ^arch 82 26 90 1; ^arch 116 36 30 1; ^arch 116 72 0 1; ^arch 79 86 90 1; ~laundry 84 27 90; ~laundry 112 78 60',
    rooms: {
      S: spot('Unter dem Haus der Weber', facing(10, 10, 8), 'rect stone 0 0 10 2.5; rect wood -5 -5 3 4 45', '*stairs -6 -6 45 1.1; row barrel 6 -8 8 -7 2; crate -8 4 15; row sacks 4 7 7 6 2 -30; loom -4 7 135 0.8'),
      A: spot('Die vier Waschkeller', facing(13, 12, 7.4), 'rect tile 0 0 13 12; rect shallow -8 5 3 3; rect shallow 8 -7 3 3; disc stone 0 0 4', '*bath_stove -5.5 -5.5 45 1.5; row bath_tub:0 -10 2 -10 7 3 90; row bath_tub:0 6 -10 10 -10 2; ~laundry -6 4 90; ~laundry 7 -7; barrel 9 6; barrel 10 7'),
      B: spot('Gasse der geschlossenen Läden', box(10, 8), 'rect path 0 0 10 2.5', 'row barrel -4 -7 -3 -6 2; crate 4 -7; row candle_wall -10 -3 -10 3 2 90; sacks -6 6 30; garden_bench 0 7 180; lantern 3 -6; urn -8 7', { quiet: G.dirt }),
      C: spot('Der Schlafkeller am Rohr', facing(13, 12, 7.2), 'rect wood 0 0 13 12; disc tile 0 0 3', '*bunk -5.5 -5.5 45 1.5; row bunk 2 -11 10 -11 4; row bunk -12 2 -12 9 3 90; row bunk 7 -7 11 -7 2; row bunk -8 4 -8 8 2 90; row candles 5 -6 -6 4 2; row crate 7 7 9 6 2 15; fur_rug -3 -3 45; urn 3 10', { quiet: G.dirt, soft: 6, bells: 1 }),
      D: spot('Der Hof der Wäscheleinen', box(10, 9), 'rect tile 0 0 10 9; rect grass -6 5 4 3', 'row cloth_line -7 -6 7 -6 3 0 1.2; ~laundry 5 -4; well -7 6 135 0.8'),
      E: spot('Der Keller unter dem Webstuhl', facing(15, 14, 8.6), 'rect stone 0 0 15 14; disc tile 0 0 6; rect wood -5 -5 3 5 45; rect wood 10 -8 4 4; rect wood -10 8 4 4', '*loom -6.5 -6.5 45 2; loom 10 -8 -45 1.2; row sacks 12 -4 12 -1 2 -90; row pillar -12 1 1 -12 2 0 1.2; row pipes 5 -13 10 -13 2; row barrel -4 13 -1 13 3; rubble 11 9 0 1.2; candles 7 -6', { quiet: G.dirt }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start' && i < 1) return; if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1) s.put(side > 0 ? 'barrel' : 'candle_wall', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); else if (side < 0) s.put('pipes', side * (half + 0.3), 0, 1.57, { inSolid: true, scale: 0.8 }); },
  },
  // ------------------------------------------------------------ Der lauteste Mann der Stadt: runde Hörsäle, alles voller Fahnen und Aushänge
  cellar_crier: {
    base: SOLID.cliff, mini: 'E', land(c) { lake(c, { x: 82, z: 108 }, 17, SOLID.wall, 1.6); lake(c, { x: 26, z: 96 }, 15, SOLID.void, 2); },
    along: '^banner_torn 40 146 0; ^arch 80 144 90 1.1; ^arch 112 122 20 1.1; ^arch 113 80 -20 1.1; ^arch 83 66 90 1.1; ^arch 46 53 40 1.1',
    rooms: {
      S: spot('Der erste Aushang im Dunkeln', facing(10, 10, 8), 'line moss 1.6 -5 -5 0 0 3 10', '*stairs -6 -6 45 1.1; row banner 0 -9 5 -9 2 0 1.2; row banner_torn -9 1 -9 5 2 90 1.2; book_pile 8 -3; crate 6 6 30; rock -5 7'),
      A: spot('Der Platz der Neuigkeiten', facing(13, 13, 7.8), 'disc tile 0 0 9; disc wood 0 0 4; rect wood -5 -5 2.5 5 45', '*gearwork -6 -6 45 1.5; row lectern 6 -7 10 -4 2 -45; row book_pile 8 -8 11 -6 2; row garden_bench -9 4 -6 8 2 135; garden_bench 7 5 -135; pillar -9 9 0 1.2; chain_pillar 1 -11; candles 4 -10; crate -2 11 15'),
      B: spot('Die Druckerei der Aushänge', box(10.6, 8.6), 'rect wood 0 -5 10 3; rect stone 0 3 10 3', '*drop_hammer -5 -6 20 0.9; ~cloth_line 5 -5; row book_pile 7 -7 10 -4 3 15; row crate -9 1 -9 4 2 90; row banner_torn -5 8 0 8 2 180; candles 6 5; barrel -8 7; urn 10 1', { quiet: G.dirt }),
      C: spot('Der Saal der Zuhörer', round(13), 'disc wood 0 0 10; disc tile 0 0 4; ring stone 0 0 6 7', '*statue -6 -6 45 2; row garden_bench -10 -1 -9 6 3 105; row garden_bench -1 -10 6 -9 3 -15; row garden_bench -8 1 -7 4 2 105; pillar 9 -7 0 1.3; pillar -7 9 0 1.3; paar banner -10 -4 1.5; brazier 7 -5; crate 1 11 15'),
      D: spot('Der Gang mit dem Echo', box(8.6, 10.6), 'rect tile 0 0 9 11; line stone 1.5 0 -10 0 10', 'row pillar -6 -8 -6 8 3 0 1.2; row pillar 6 -8 6 8 3 0 1.2; *chalk_wall -8 -4 90 1.2; *chalk_wall -8 4 90 1.2; banner_torn 0 -10 0 1.4; rubble 8 -4; rubble 8 4; candles -7 0'),
      E: spot('Wenzels Podest', plus(facing(15, 15, 9.4), at(round(9), 6, 6)), 'disc tile 0 0 11; disc wood 0 0 4; line wood 2.5 0 0 -7 -7; ring stone 0 0 7 8', '*stairs -7 -7 45 1.5; paar banner -11 -4 1.8; row garden_bench 7 -8 11 -4 3 -45; row garden_bench 9 -11 13 -6 3 -45; row garden_bench -8 7 -4 11 3 135; row garden_bench -11 9 -6 13 3 135; row candle_wall -14 3 -14 9 2 90; row candle_wall 3 -14 9 -14 2; skull_pile 11 10', { quiet: G.dirt }),
      X: spot('Hinter der Bühne', facing(12, 11, 7), 'rect wood 0 0 12 11; disc stone 0 0 4', '*cask -5.5 -5.5 45 1.4; row pelt_rack 2 -10 8 -10 2; row banner_torn -11 1 -11 7 2 90 1.3; row crate 10 -6 11 -2 3 15; easel 8 5 -135; row barrel -8 7 -5 9 3; table 5 -7 -15; ~laundry 5 -9; candles 6 -6; urn 10 2', { bells: 2 }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('banner_torn', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 3 === 1 && side > 0) s.put('torch', half + 0.1, 0, -1.57, { inSolid: true }); else if (i % 6 === 2) s.put('prop_beam', side * (half + 0.3), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Wer hat die Essensglocke: lange Säle, ein Tisch hinter dem anderen
  cellar_bell: {
    base: SOLID.wall, floor: G.tile, land(c) { lake(c, { x: 98, z: 62 }, 21, SOLID.cliff, 2); },
    along: '^arch 147 57 15 1.1; ^arch 125 88 60 1.1; ^arch 87 104 80 1.1; ^arch 48 97 -70 1.1; ^arch 42 66 30 1.1',
    rooms: {
      S: spot('Die Garderobe der Speisekeller', facing(10, 10, 8), 'rect wood 4 -4 5 5; disc dirt -5 5 3', '*pelt_rack -6 -6 45 1.4; row crate -9 1 -9 4 3 90; row barrel 8 4 6 6 2; garden_bench 9 -2 -90; lantern 2 -8; stump 7 -6'),
      A: spot('Der Tisch der Handwerker', facing(13, 12, 7.4), 'rect tile 0 0 13 12; disc wood 0 0 6; rect wood 9 -8 4 4', '*bell_frame -6 -6 45 1.1; long_table 9 -8; row stump 7 -9 11 -9 3; row stump 7 -6 11 -6 3; row stump -11 4 -11 7 2; row stump -8 4 -8 7 2; weapon_rack 12 -2 -90; candles 9 -4; row barrel -4 11 -1 11 3', { soft: 6.4, bells: 1 }),
      B: spot('Die Spülküche', facing(10.6, 9.6, 6.6), 'rect stone 0 0 10 9; rect shallow 5 -6 4 2; rect shallow -7 4 2 3', '*bath_stove -5 -5 45 1.1; row bath_tub:0 3 -8 8 -8 3; row bath_tub:0 -9 2 -9 5 2 90; row urn 7 5 9 3 3; crate -5 7 15; barrel 3 8; ~laundry 5 -6; candles 1 -9'),
      C: spot('Der Weinkeller der Weber', facing(13, 12, 7.4), 'rect stone 0 0 13 12; disc tile 0 0 4; disc corrupted 8 6 2.5', '*cask -6 -6 45 1.7; row cask -11 4 -11 9 2 90; row barrel 12 -6 12 0 5; row barrel 7 7 9 4 3; paar pillar -10 0; row crate -5 9 -2 11 2 15; torch -8 6'),
      D: spot('Die Durchreiche', box(10.4, 9), 'rect tile 0 0 10 9; rect wood 0 -6 10 2.5', 'row long_table -6 -6 6 -6 3; row bookshelf -7 -8 7 -8 3; crate -9 2 90; crate -9 4 15; row stump 6 5 9 4 2; candles 0 -7', { quiet: G.dirt }),
      E: spot('Der Tisch für sechzig Leute', facing(17, 15, 9), 'rect tile 0 0 17 15; rect wood -10 7 4 7; rect wood 9 -10 7 4; disc stone 0 0 6; rect stone -5 -5 3 6 45', '*hearth -6.5 -6.5 45 1.7; row long_table 5 -10 13 -10 3; row garden_bench 5 -12 13 -12 4; row garden_bench 5 -8 13 -8 4 180; row long_table -10 5 -10 12 3 90; long_table 11 3 90; paar candles 9 -10; row barrel 4 14 7 14 3'),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 3 === 1) s.put(side > 0 ? 'candle_wall' : 'barrel', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Frisches Brot: rechtwinklige Vorratsgassen, Mehlstaub am Boden, am Ende der große Ofen
  cellar_oven: {
    base: SOLID.wall, land(c) { lake(c, { x: 58, z: 52 }, 17, SOLID.cliff, 1.6); },
    along: '^arch 21 40 0 1; ^arch 37 78 0 1; ^arch 73 96 90 1; ^arch 104 81 0 1; ^arch 97 50 90 1; flour_sacks 24.4 41 90',
    rooms: {
      S: spot('Der Lieferanteneingang', facing(10, 10, 8), 'rect wood 0 0 10 2.5; disc dirt -6 6 3', '*stairs -6 -6 45 1.1; row crate 4 -8 8 -8 2; cart 7 -4 60 0.8; row sacks -9 2 -9 5 2 90; barrel -4 8; torch -2 -8; lantern 9 1'),
      A: spot('Unter der ersten Luke', facing(12, 11.6, 6.8), 'rect stone 0 0 12 11; disc wood 0 0 5; disc field -4 -4 4', '*haystack -5.5 -5.5 45 1.5; row flour_sacks 3 -10 9 -10 2; row bookshelf -11 2 -11 7 3 90; row crate 9 -5 11 -2 2 15 1.2; stairs 10 1 -90 0.7; row barrel -2 10 1 11 3; lantern 5 -7; candles -8 1', { quiet: G.dirt }),
      B: spot('Die Mehlgasse', box(10, 9), 'rect tile 0 0 10 9; rect wood -5 -6 5 2.5', 'row table -7 -6 -3 -6 2; row flour_sacks 4 -7 8 -7 2; row pillar -5 5 5 5 2; row sacks -9 0 -9 3 2 90; urn 0 -8; row crate 7 6 9 4 2 15; candles -5 -5'),
      K: spot('Das Mauseloch', round(8.2), 'disc wood 0 0 5', '*bookshelf -4.5 -4.5 45 1.1; row crate -7 1 -6 4 2 75; urn 6 -2; barrel 5 4; candles 2 -5; straw_mat -2 5 0 0.6'),
      C: spot('Vor der Tür der Nachbarn', facing(13, 12, 7.4), 'rect stone 0 0 13 12; disc tile 0 0 5; disc shallow -5 -5 3', '*well -5.5 -5.5 45 1.5; ~laundry -7 7 90; row urn -4 10 -1 11 2 0 1.2; row crate 11 2 11 4 2; hen 5 7', { quiet: G.dirt }),
      D: spot('Der Holzkeller', facing(10, 10, 6.6), 'disc dirt 0 0 8; rect wood 5 -6 4 2.5', '*woodpile -5 -5 45 1.8; row firewood 2 -9 8 -9 3; log 6 -5 15 0.8; stump -4 6; bellows 9 -1 -75 0.8; barrel -1 9', { quiet: G.dirt }),
      E: spot('Gretas Ofenkeller', facing(16, 15, 9), 'rect tile 0 0 16 15; disc wood 0 0 6; rect stone -5 -5 4 6 45; rect wood 11 -9 4 5', '*hearth -7 -7 45 1.9; row table 6 -10 12 -10 3; row table 9 -6 13 -6 2; row flour_sacks 14 -11 14 -7 2 -90; row bookshelf -15 6 -15 12 4 90; row crate -10 8 -8 10 2 45; candles 9 -8; urn 5 -11; row barrel -3 14 0 14 3'),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 0) s.put('flour_sacks', side * (half + 0.2), 0, -side * 1.57, { inSolid: true, scale: 0.9 }); else if (i % 4 === 1) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 4 === 2 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Alle an die Hand: vom engen Schlafsaal in die breite Straße, auf der alle nebeneinander gehen können
  cellar_walk: {
    base: SOLID.cliff, land(c) { lake(c, { x: 78, z: 84 }, 17, SOLID.water, 1.6); lake(c, { x: 124, z: 20 }, 11, SOLID.void, 1.6); },
    along: '^prop_beam 27 89 30 1.4; ^prop_beam 52 55 60 1.4; ^prop_beam 90 51 75 1.4; ^prop_beam 127 48 65 1.4; ^arch 147 62 0 1.1; ^arch 127 98 60 1.2',
    rooms: {
      S: spot('Der Sammelplatz am Abstieg', round(10.4, 0.8), 'disc dirt 0 0 7; line stone 1.6 -6 -6 0 0 8 0', '*stairs -6.5 -6.5 45 1.1; row sacks -9 1 -8 4 2 75; row crate 6 -6 8 -4 2 -30; lantern 4 -7; lantern -5 7; urn 9 1'),
      A: spot('Der große Schlafsaal', facing(13, 12.6, 7.4), 'rect stone 0 0 13 12; rect wood -10 4 3 8; rect wood 5 -10 8 3; disc wood 0 0 5', '*bunk -6 -6 45 1.6; row bunk 1 -11 11 -11 5; row bunk 4 -8 10 -8 3; row bunk -12 1 -12 10 4 90; row bunk -8 4 -8 10 3 90; row candles 7 -9 -10 6 2; fur_rug 5 6 45; row crate 7 8 10 7 2 30', { quiet: G.dirt, soft: 6.4, bells: 1 }),
      B: spot('Die Brücke über den Abwasserkanal', box(11, 8.6), 'rect stone 0 0 11 9; rect #water -7 -5 3 3; rect #water 7 -5 3 3; rect #water -7 5 3 3; rect #water 7 5 3 3; rect wood 0 0 3 9', 'row bridge_rail -4 -6 -4 6 2 90; *arch 0 -8 0 1.1; crate 10 1'),
      C: spot('Die verschüttete Gasse', round(13, 1.8), 'disc dirt 0 0 11; disc stone 4 4 5', '*rock_large -6 -6 0 2; *rock_large -11 0 40 1.3; *rock_large 1 -11 80 1.3; wall_ruin 9 -6 -45; row prop_beam -8 5 -5 9 2 135 1.3; paar dug_earth 4 -9 1.2; ore_cart 9 1 -75; weapon_rack 11 3 -90; rubble -2 10 0 1.3; lantern 5 -7; roots -9 8', { quiet: G.dirt }),
      D: spot('Der Friedhof der ersten Winter', round(10.4, 1), 'disc dirt 0 0 8; disc moss -4 -4 4', '*statue -5 -5 45 1.5; row gravestone 0 -8 6 -7 3 -15; row gravestone -8 0 -7 6 3 105; row gravestone 6 5 8 2 2 -135; paar candles -5 -3; dug_earth 1 8', { quiet: G.dirt }),
      E: spot('Der Kinderkeller', facing(13, 12.4, 7.2), 'rect wood 0 0 13 12; disc moss 0 0 4; rect tile 8 -8 4 3', '*chalk_wall -5.5 -5.5 45 1.7; row child_bed 4 -11 11 -11 4; row child_bed -12 3 -12 9 3 90; row blocks 5 -6 -6 5 2 30; fur_rug -4 -3 45; row stump -6 8 -3 10 2 0 0.7; urn 8 -8; candles 1 -9'),
      X: spot('Die Straße vor der großen Tür', facing(16, 14, 9), 'rect tile 0 0 16 14; line stone 3 0 14 0 0 -7 -7; disc stone 0 0 5', '*cellar_door -7 -7 45 2.2; row pillar -12 1 1 -12 2 0 1.5; row candle_wall 6 -13 13 -13 3; row candle_wall -15 6 -15 12 3 90; row torch 7 -7 -7 7 2 0 1.2; row garden_bench 9 -9 13 -6 2 -45; row garden_bench -9 9 -6 13 2 135; row sacks 10 4 8 7 2 -45; row crate 13 -1 13 2 2; cart 13 6 -90 0.8; urn 4 13', { bells: 2 }),
    },
    wayside(s, l, i, side, half) { if (l.b.slot === 'fight' && l.b.tags.includes('end')) { if (i % 2 === 0) s.put('candle_wall', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); return; } U.shored(s, l, i, side, half); },
  },
  // ------------------------------------------------------------ Osric: die Amtsstuben des Rats, Ziegelböden, Säulen und Regeln an jeder Wand
  cellar_osric: {
    base: SOLID.wall, floor: G.tile, land(c) { lake(c, { x: 96, z: 96 }, 20, SOLID.cliff, 1.8); lake(c, { x: 122, z: 40 }, 16, SOLID.void, 2); },
    shape: { _: court(1, 0.94, 0.14), S: square(1, 0.96, 0.2), C: blob(0.8), K: square(0.96, 0.96, 0.1) },
    along: '^sun_gate 104 142 85 1.2; ^sun_gate 64 133 80 1.2; ^arch 39 106 20 1.1; ^sun_gate 54 68 -50 1.2',
    rooms: {
      S: spot('Das Vorzimmer des Rats', facing(10, 10, 8), 'rect tile 0 -5 3 5; ring stone 0 0 3 5', '*statue -6 -6 45 1.7; row garden_bench 2 -9 7 -9 2; row banner -9 1 -9 6 2 90 1.3; garden_bench -6 6 120; lectern 7 -5 -45; pillar -2 -8; book_pile 3 8'),
      A: spot('Die Stube der drei Unterschriften', facing(12, 11.4, 6.8), 'rect tile 0 0 12 11; disc wood 0 0 5; rect wood -9 6 3 4', '*archive_shelf -5.5 -5.5 45 1.3; row !archive_shelf 2 -11 10 -11 3; row drafting_table 9 -6 10 -1 2 -75; drafting_table -8 6 105; row book_pile 5 6 9 4 3 15; candles 8 -8; candles -6 5; garden_bench 1 10 180; lectern 7 -3 -60; crate -4 10 15'),
      B: spot('Der Saal der zwei Glocken', round(12), 'disc stone 0 0 9; disc tile 0 0 3; ring wood 0 0 7 9', '*bell_frame -6 -6 45 1.2; paar banner -10 -2 1.5; row chain_pillar 7 -8 10 -3 2 -45; row garden_bench -9 4 -6 8 2 135; candles -8 -1', { bells: 2 }),
      K: spot('Osrics Kleiderkammer', facing(8, 8, 6), 'rect wood 0 0 8 8; disc tile 0 0 2.5', '*pelt_rack -4.5 -4.5 45 1.2; pelt_rack 3 -7; blind_mirror 6 -3 -75; row crate -7 2 -7 4 2 90; fur_rug -3 3 15; candles 5 -5; urn 5 5; garden_bench 0 7 180'),
      C: spot('Osrics Feldbett', round(9.6, 0.6), 'disc moss 0 0 5; rect wood -4 -4 3 3 45', '*bunk -5 -5 45 1.3; chalk_wall 1 -8; chalk_wall -8 1 90; table 5 -5 -45; book_pile 7 -3; candles 4 -7; urn -6 5; crate 6 4 15; fur_rug -2 -2 45'),
      X: room('Der Ratssaal an der Kellertür', U.doorHall, { shape: (x) => { x.mid().paint(x.room.r * 0.8, G.tile, 0.4); x.mid().paint(4.2, G.stone, 0.3); U.arenaChimes(x); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('pillar', side * (half + 0.3), 0, 0, { inSolid: true }); else if (i % 4 === 1) s.put('banner', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); },
  },
};

