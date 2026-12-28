/** Räume der freien Aufträge des Kapitels in der Unterstadt und des Wunschs. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/undercity.ts. */
import { G, SOLID, box, facing, lake, round, spot, type CellarLook } from './undercity_kit';

export const FREE: Record<string, CellarLook> = {
  // ------------------------------------------------------------ Dreimal dieselbe Karte: frisch gegrabene Löcher, überall Schaufeln
  cellar_seekers: {
    floor: G.dirt, land(c) { lake(c, { x: 58, z: 72 }, 8, SOLID.water, 1.4); lake(c, { x: 118, z: 84 }, 18, SOLID.void, 2); },
    along: '^prop_beam 40 93 75 1.5; ^prop_beam 72 84 45 1.5; ^prop_beam 86 50 5 1.5; ^prop_beam 105 29 90 1.5; ^prop_beam 140 45 40 1.5',
    rooms: {
      S: spot('Das Zelt der drei Schatzsucher', round(10.4, 1.2), 'disc dirt 0 0 6; disc stone 6 -5 3', '*tent -6 -6 45 1.1; row log 8 2 3 8 2 45 0.7; table 7 -5 -45; dug_earth -4 8; crate 9 -2 15'),
      A: spot('Der Stollen „Hier graben“', round(12, 1.6), 'disc stone 0 0 5; disc dirt -5 -5 5; disc #void 9 6 2.5', '*rock_large -6 -6 0 1.8; *prop_beam -2.5 -8.5 20 1.3; *prop_beam -8.5 -2.5 70 1.3; row dug_earth 4 -9 8 -6 2 -30 1.2; row dug_earth -7 5 -4 8 2 135 1.2; ore_cart 10 -2 -75; row ~rail_track 6 -10 9 -3 2 15; weapon_rack 9 2 -90; rock 4 9', { quiet: G.moss }),
      K: spot('Die geplünderte Truhenkammer', round(8.2, 0.8), 'disc dirt 0 0 6; disc #void 4 4 2', '*crate -4.5 -4.5 45 1.6; row dug_earth 1 -6 5 -5 2 -15; table -6 2 75; book_pile -4 4; lantern 6 0; rock -1 7'),
      B: spot('Der Gang mit den falschen Pfeilen', round(10.4, 1.4), 'disc stone 0 0 5; disc dirt -5 4 4', '*chalk_wall -5 -5 45 1.4; chalk_wall 2 -8; chalk_wall -9 2 90; prop_beam 8 -4 -60 1.2; ore_cart 0 8 165; torch 5 -7; rock 9 1'),
      C: spot('Das Lager der Käfigwärter', round(13, 1.6), 'disc stone 0 0 6; ring dirt 0 0 7 9; disc ash 6 5 2.5', '*tent -6 -6 45 1.4; tent -11 1 90; row cage 7 -8 11 -4 3 -45; row cage -8 7 -4 10 2 135; campfire 6 6; paar log 8 4 0.7; table 10 0 -90; row crate 2 10 5 10 2 15; weapon_rack 4 -9 -15; row barrel 11 3 10 5 2', { quiet: G.moss }),
      E: spot('Der tiefe Schacht', round(13, 1.6), 'disc stone 0 0 6; disc #void -6 -6 3; line ash 1.5 10 -6 5 2 -8 8', '*crane -9 -9 45 1.4; paar prop_beam -10 -3 1.4; row ~rail_track 9 -5 6 0 2 -15; ore_cart 7 -2 -15; row dug_earth 6 -10 11 -7 2 -30 1.2; bridge_rail -3 -3 45; coal_heap -9 4 0 0.7; lantern 2 -9; crate 11 1', { quiet: G.moss }),
      X: spot('Die Stelle mit dem Kreuz', round(12, 1.4), 'disc stone 0 0 5; line path 1.5 -5 -5 5 5; line path 1.5 -5 5 5 -5', '*rock_large -6 -6 0 1.9; *tree_dead -2 -9 0 0.9; row dug_earth -9 1 -6 7 3 105 1.3; row dug_earth 1 -10 8 -6 3 -15 1.3; weapon_rack 9 -2 -75; ore_cart 9 3 -105; crate -2 10 15; lantern 4 -6; lantern -6 4', { bells: 2 }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 0) s.put('prop_beam', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: (i >> 2) % 3 }); else if (i % 4 === 1) s.put('dug_earth', side * (half + 0.2), 0, i, { inSolid: true, scale: 0.9 }); else if (i % 4 === 2 && side > 0) s.put('lantern', half, 0); },
  },
  // ------------------------------------------------------------ Akten, Akten, Akten: Regale bis zur Decke, Holzdielen, rechte Winkel
  cellar_files: {
    base: SOLID.wall, floor: G.wood,
    land(c) { lake(c, { x: 82, z: 104 }, 22, SOLID.cliff, 1.8); lake(c, { x: 22, z: 34 }, 16, SOLID.cliff, 1.6); },
    along: '^arch 20 94 0 1.1; ^arch 38 73 90 1.1; ^arch 57 50 0 1.1; ^arch 79 30 90 1.1; ^arch 103 52 0 1.1; book_pile 24 96; book_pile 60 53; book_pile 82 33',
    rooms: {
      S: spot('Der Schalter für Anfragen', facing(10, 10, 8), 'rect tile 0 0 10 2.5; rect wood -5 -5 3 5 45', '*archive_shelf -6 -6 45 1.2; row drafting_table 3 -8 7 -8 2; row garden_bench -9 1 -9 5 2 90; row book_pile 8 -4 9 0 2; candles 5 -9; urn -5 8'),
      A: spot('Die Abteilung Beschwerden', facing(12, 11.6, 6.8), 'rect wood 0 0 12 11; rect tile 0 0 12 2; rect tile 0 0 2 11', '*archive_shelf -5.5 -5.5 45 1.3; row archive_shelf 4 -11 11 -11 3; row archive_shelf 4 -7 8 -7 2; row archive_shelf 6 -4 11 -4 2; row archive_shelf -11 4 -11 9 3 90; row archive_shelf -7 4 -7 9 2 90; candles 10 -9; book_pile -3 10', { quiet: G.dirt }),
      B: spot('Der Flur der Laufburschen', box(10.4, 9), 'rect tile 0 0 10 2.5', 'row archive_shelf -8 -8 8 -8 5; row book_pile -5 -6 5 -6 2; row archive_shelf -8 7 -3 7 2 180; row crate 5 6 8 5 3 15; candles 9 -5'),
      C: spot('Der Lesesaal voller Nester', facing(13, 12, 7.2), 'rect wood 0 0 13 12; disc tile 0 0 5; disc moss 8 -8 3', '*bookshelf -5.5 -5.5 45 1.5; row !bookshelf 2 -11 12 -11 5; row !bookshelf -12 2 -12 10 4 90; row bookshelf 6 -7 11 -4 2 -45; haystack 8 -9 0 0.7; row table 6 5 10 5 2 180; row book_pile -4 10 -1 11 3 15; candles 8 7; haystack -9 9 0 0.6; lectern 3 -9 -15', { quiet: G.dirt }),
      E: spot('Die Nachtwache des Archivs', facing(13, 12.4, 7.2), 'rect wood 0 0 13 12; rect tile 7 -7 5 4; disc tile 0 0 3', '*archive_shelf -5.5 -5.5 45 1.4; row bunk 5 -11 9 -11 2; row stump 6 -5 9 -5 2; row archive_shelf -12 1 -12 9 4 90; row archive_shelf -9 4 -9 9 2 90; row crate 11 1 11 3 2; row urn 3 -10 1 -10 2; candles 7 -8; book_pile 5 5; fur_rug 5 -2; lantern -3 11', { quiet: G.moss, soft: 6.2, bells: 1 }),
      X: spot('Die Poststelle der Ratsherren', facing(14, 13, 8), 'rect wood 0 0 14 13; disc tile 0 0 7; line tile 2 0 0 -6 -6', '*gearwork -6 -6 45 1.6; row !bookshelf 3 -12 12 -12 5; row crate -12 3 -12 8 3 90 1.2; row sacks -9 5 -7 9 2 120; row book_pile 8 -9 12 -5 4 15; long_table 10 4 -105; row stump 8 2 8 6 2; cart 4 10 -165 0.8; candles 9 7; row pillar -7 7 7 -7 2 0 1.2; lectern -2 11 165', { bells: 2 }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('archive_shelf', side * (half + 0.4), 0, -side * 1.57, { inSolid: true, scale: 0.9 }); else if (i % 4 === 1 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Drei Türen quietschen: ein Hof mit Brunnen, ringsum Haustüren und Vorgärten aus Moos
  cellar_hinges: {
    base: SOLID.wall,
    land(c) { lake(c, { x: 66, z: 72 }, 18, SOLID.water, 1.4); },
    along: '^arch 48 31 60 1.1; ^arch 27 62 0 1.1; ^arch 40 96 45 1.1; ^arch 76 118 80 1.1; ^arch 105 104 20 1.1',
    rooms: {
      S: spot('Der Laden für Türklinken', round(10.4, 0.6), 'rect wood -4 -4 3 5 45; disc tile 3 3 4', '*cellar_door -6 -6 45 1.3; weapon_rack 3 -8; table 7 -5 -45; crate -6 6 45; urn 9 1'),
      A: spot('Vor der dicken Eichentür', facing(12, 11.6, 6.8), 'rect tile 0 0 12 11; disc wood 0 0 4; rect stone -4 -4 2.5 4 45', '*cellar_door -5 -5 45 1.7; row urn 2 -10 8 -10 5 0 1.2; row barrel 11 -7 11 -3 3; row garden_bench -10 4 -7 8 2 120; fur_rug -3 -3 45'),
      B: spot('Der Hinterhof der Glaser', box(10.4, 9), 'rect stone 0 0 10 2.5; rect moss -6 -5 4 3', 'row blind_mirror 9 -5 10 -1 2 -75; table 6 6 -150; row crate -9 0 -9 3 2 90; urn 8 6; candles 5 -7', { quiet: G.dirt }),
      C: spot('Unter dem Riss in der Decke', facing(13, 12.6, 7.4), 'rect stone 0 0 13 12; disc dirt -5 -5 5; disc moss 7 6 4', '*rock_large -6 -6 0 1.7; row prop_beam 7 -8 10 -4 2 -45 1.2; row rubble -8 4 -6 7 2 0 1.4; row urn 11 3 11 5 2; roots -2 -8; pillar 5 -11 0 1.2; crate -1 11 15; candles 9 -10', { quiet: G.moss }),
      D: spot('Die Treppe zur Waschfrau', facing(10.4, 9.6, 6.8), 'rect stone 0 0 10 9; disc shallow 6 5 2.5', '*stairs -5.5 -5.5 45; cloth_line 5 -8; ~laundry 5 -6; bath_tub:0 -9 3 75; barrel 9 -3; sacks -5 7 135; urn 3 9', { quiet: G.dirt }),
      E: spot('Der Platz der drei Nachbarn', facing(15, 14, 9), 'rect tile 0 0 15 14; disc moss 0 0 5; disc stone -5 -5 4', '*well -6.5 -6.5 45 1.7; *cellar_door 7 -14 0 1.4; *cellar_door -15 7 90 1.4; row urn 4 -13 10 -13 2 0 1.3; row urn -14 4 -14 10 2 0 1.3; flower_bed 9 5 -135; row pillar 10 -8 -8 10 2 0 1.4; row stump 6 8 10 5 2; row barrel 3 13 6 13 3; lantern -7 8; lantern 8 -7; hen -4 9'),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1 && side > 0) s.put('urn', half - 0.1, 0); else if (i % 6 === 2) s.put('torch', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Der Balkendieb: Höhlen, in denen die Decke schon halb unten liegt
  cellar_beams: {
    floor: G.stone,
    land(c) { lake(c, { x: 76, z: 86 }, 15, SOLID.void, 2); lake(c, { x: 104, z: 22 }, 12, SOLID.water, 1.6); },
    along: '^prop_beam 32 49 40 1.7; ^prop_beam 62 53 -45 1.7; ^prop_beam 92 53 45 1.7; ^prop_beam 121 56 -45 1.7; ^prop_beam 143 60 30 1.7',
    rooms: {
      S: spot('Das Schild „Nicht anlehnen“', round(10.4, 1.2), 'line wood 1.6 -6 -6 7 7; disc dirt 6 -5 3', '*prop_beam -5.5 -5.5 45 2; row log 1 -9 5 -8 2 -15; row log -9 1 -8 5 2 105; woodpile 7 -4 -60; rock 6 6; crate -4 7 30; barrel 9 1'),
      A: spot('Die Halle ohne Stützen', round(13, 1.8), 'disc dirt 0 0 9; disc stone 4 4 5; disc #void 9 5 2', '*rock_large -6 -6 0 2; *rock_large 1 -11.5 30 1.4; row rubble -10 0 -8 6 3 0 1.6; row rubble 5 -9 10 -4 3 0 1.5; prop_beam -5 8 135 1.4; stump 9 1; roots 3 9; crate 1 11', { quiet: G.dirt }),
      B: spot('Das Holzlager der Gräber', round(10.4, 1.2), 'disc wood 0 0 7; rect dirt 0 0 11 2', '*woodpile -5 -5 45 1.9; woodpile 4 -8 -15 1.3; row log -9 1 -8 5 3 90; row log 6 5 8 2 2 -45; barrel 1 9; lantern 1 -7', { quiet: G.dirt }),
      C: spot('Der Stollen hinter der Bretterwand', round(13, 1.6), 'disc dirt 0 0 8; disc stone -4 -4 5', '*crane -6 -6 45 1.3; row fence 6 -8 10 -4 2 -45; row prop_beam -10 3 -6 8 2 120 1.4; row dug_earth 9 4 5 9 2 -135 1.2; ore_cart 10 0 -75; ~rail_track 11 -4 15; weapon_rack -2 11 165; lantern 2 -8; rock -10 0; skull_pile -2 -8', { quiet: G.moss }),
      D: spot('Die letzte trockene Nische', round(10, 0.8), 'disc moss 0 0 5', '*tent -5 -5 45; campfire 4 -5; row log 2 -7 7 -3 2 -45 0.7; bunk -8 2 90; row crate 7 3 6 5 2 15; roots -4 7; barrel 1 8; fur_rug -3 3 30; lantern 8 -1'),
      E: spot('Die Höhle des Balkendiebs', round(16, 1.6), 'disc dirt 0 0 11; disc stone 0 0 6; disc ash 8 7 3', '*buried_colossus -7.5 -7.5 45 1.2; row prop_beam -12 -1 -10 5 2 75 1.6; row prop_beam -1 -12 5 -11 2 -15 1.6; row log 8 -8 11 -4 3 -45 1.2; row woodpile 13 0 13 4 2 -90 1.4; row woodpile -8 9 -4 12 2 150 1.4; row log 11 5 6 10 2 45 0.8; row rubble 2 13 6 12 2 0 1.4; crane 11 -9 -45; skull_pile -6 7; lantern 4 -9; cart -1 13 165', { quiet: G.dirt }),
    },
  },
  // ------------------------------------------------------------ Wo keine Kerze brennt: schwarzer Boden, erloschene Kerzen, dazwischen Gräber
  cellar_dark: {
    base: SOLID.wall,
    land(c) { lake(c, { x: 58, z: 66 }, 16, SOLID.void, 1.6); },
    along: '^arch 41 100 -60 1.1; ^arch 23 68 0 1.1; ^arch 41 35 60 1.1; ^arch 77 45 45 1.1; ^arch 78 89 -40 1.1',
    rooms: {
      S: spot('Die letzte brennende Kerze', round(10.4, 0.6), 'disc ash 0 0 4; disc stone -5 -5 3', '*statue -6 -6 45 1.6; row candles -6 -3 -3 -6 3; garden_bench 3 -8; garden_bench -8 3 90; candle_wall 8 -5 -45; gravestone 8 3 -105; urn -4 7'),
      A: spot('Die Gruft der Kerzenzieher', round(12), 'disc corrupted 0 0 6; ring stone 0 0 6 8', '*coffin -5.5 -5.5 45 1.6; paar candle_wall -10 -2; row coffin -9 3 -7 8 2 120; row coffin 4 -9 9 -6 2 -30; row gravestone 5 7 8 4 2 -135; urn 9 6', { quiet: G.dirt }),
      B: spot('Der Gang der Namen', box(8.8, 10.4), 'rect stone 0 0 9 10; rect dirt -6 0 2.5 10', 'row candle_wall -8 -8 -8 8 4 90; row candle_wall 8 -8 8 8 4 -90; *statue_broken 0 -9.5 0 1.2; row gravestone -6 -6 -6 6 3 90; candles 4 -8; urn -4 -9', { quiet: G.dirt }),
      C: spot('Der Riss unter dem Altar', round(13), 'disc corrupted -3 -3 8; disc stone 0 0 4; ring tile 0 0 9 11', '*statue_broken -5.5 -5.5 45 1.7; paar candle_wall -10 -2 1.2; row pillar_broken -10 3 -6 9 2 0 1.2; row pillar 4 -11 9 -7 2 0 1.3; paar candles -7 -3; row gravestone 10 -2 10 3 3 -90; crystal_violet -4 -9; urn 5 -8; skull_pile -3 9'),
      K: spot('Die Wachskammer', round(8), 'disc wood 0 0 5', '*candle_wall -4.5 -4.5 45 1.4; row barrel 1 -7 5 -6 3; table -6 2 90; row candles -5 4 5 -3 2; crate 6 3 -75; crate 4 5; urn -2 6; bath_tub:3 1 6 165 0.8'),
      E: spot('Die Wand der hundert Kerzen', round(14.4), 'disc corrupted 0 0 8; ring stone 0 0 8 10; line stone 2 0 0 -7 -7', '*statue_giant -7 -7 45; row candle_wall -13 2 -12 7 3 75; row candle_wall 2 -13 7 -12 3 15; row candles -9 -3 -3 -9 3; row gravestone -9 6 -5 10 3 135; row gravestone 6 7 9 4 3 -135; garden_bench 8 -8 -45; coffin 11 5 60; crystal_violet -4 12; urn 2 13; skull_pile 8 10', { quiet: G.dirt }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('candle_wall', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('gravestone', half + 0.2, 0, -1.57, { scale: 0.8 }); },
  },
  // ------------------------------------------------------------ Besuch für Familie Lindner: warme Holzböden, Teppiche, zu viele Stühle
  cellar_family: {
    base: SOLID.wall, floor: G.wood,
    land(c) { lake(c, { x: 66, z: 102 }, 14, SOLID.cliff, 1.4); lake(c, { x: 34, z: 34 }, 20, SOLID.cliff, 1.8); },
    along: '^arch 85 139 90 1.1; ^arch 48 125 60 1.1; ^arch 37 96 0 1.1; ^arch 65 73 90 1.1; ^arch 91 49 0 1.1; ~laundry 38 100 0; ~laundry 69 73 90',
    rooms: {
      S: spot('Die Fußmatte der Lindners', facing(10, 10, 8), 'rect tile 0 -5 3 5; disc stone 0 0 4; disc moss -6 6 3', '*cellar_door -6 -6 45 1.5; fur_rug -4 -4 45; row urn -8 -2 -2 -8 2 0 1.2; garden_bench 5 -8; row flower_bed -9 2 -9 5 2 90; hen 5 5; hen 4 7; crate 8 -3; lantern 8 -6; barrel -4 8'),
      A: spot('Der Flur der Tanten', facing(12, 11, 6.8), 'rect wood 0 0 12 11; rect tile 0 0 12 2', '*bookshelf -5 -5 45 1.5; row garden_bench 2 -9 10 -9 3; row garden_bench -11 3 -11 8 2 90; table 8 -6 -15; row stump 6 -6 10 -6 2 0 0.8; fur_rug 6 5 -45; row urn 11 4 11 6 2; easel -5 7 135; candles 8 -8', { quiet: G.dirt }),
      B: spot('Die Speisekammer', box(10.4, 9), 'rect tile 0 0 10 9; rect wood 0 -6 10 2.5', 'row bookshelf -8 -8 8 -8 4; row barrel -9 -4 -9 -1 3; row sacks -8 4 -5 6 2 30; row crate 8 7 9 6 2; ~bunting 0 -6; candles -3 -6; cask -2 7 165 0.6'),
      C: spot('Großvaters Stube', facing(13, 12.4, 7.2), 'rect wood 0 0 13 12; rect tile -4 -4 2.5 4 45; disc tile 7 6 3', '*hearth -5.5 -5.5 45 1.5; fur_rug -3 -3 45; bunk 9 -10 -15; row bookshelf -12 2 -12 8 3 90; easel 11 -5 -75; candles 7 -9', { quiet: G.moss }),
      E: spot('Das Zimmer der Vettern', facing(13, 12.4, 7.2), 'rect wood 0 0 13 12; disc moss 0 0 4; rect tile -9 7 3 4', '*bunk -5.5 -5.5 45 1.6; row child_bed 3 -11 11 -11 4; row bunk -12 2 -12 9 3 90; farmhouse -8 9 135 0.4; table 10 2 -90; row stump 8 1 8 4 2 0 0.7; hen 4 8; fur_rug -3 -3 45; candles 5 -9; urn 12 7; crate 1 11', { quiet: G.dirt }),
      X: spot('Die gute Stube', facing(13, 12.4, 7.4), 'rect wood 0 0 13 12; disc tile 0 0 5; rect tile -4 -4 2.5 4 45', '*hearth -6 -6 45 1.7; row long_table 6 -9 10 -9 2; row garden_bench 5 -10 11 -10 3; row garden_bench 5 -7 11 -7 3 180; long_table -9 7 90; row garden_bench -11 4 -11 9 2 90; fur_rug -3 -3 45; ~bunting 7 -11; ~bunting -11 6 90; easel 11 4 -105; urn 9 8; hen 1 8', { bells: 2 }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('cellar_door', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: 1 }); else if (i % 3 === 1) s.put(side > 0 ? 'urn' : 'candle_wall', side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Fledermäuse in den Glocken: runde Schächte, in denen die Glocken bis zum Boden hängen
  cellar_bats: {
    along: '^arch 91 129 90 1.2; ^arch 49 119 65 1.2; ^arch 27 89 0 1.2; ^arch 44 57 -60 1.2; ^arch 83 40 75 1.2',
    rooms: {
      S: spot('Der Seilboden des Glöckners', round(10.4), 'ring wood 0 0 3 6; disc moss 6 6 3', '*bell_frame -5.5 -5.5 45; row bell_rope 1 -8 5 -7 2 -15; row bell_rope -8 1 -7 5 2 105; row crate 8 -4 9 0 2 15; barrel -4 8; straw_mat 4 7 0 0.6'),
      A: spot('Die Glocke für die Nacht', round(13), 'ring stone 0 0 0 9; disc tile 0 0 5; ring wood 0 0 8 10', '*bell_frame -6 -6 45 1.5; paar bones 8 5; row pillar 9 -7 12 -1 2 0 1.3; row pillar -7 9 -1 12 2 0 1.3; table -10 3 75; rubble 10 3 0 1.2; chain_link 5 -8 -15 0.8; crate -5 7 30; torch -4 -10', { quiet: G.dirt }),
      C: spot('Die Glocke für den Sturm', round(13), 'disc stone 0 0 9; disc moss -5 -5 4; disc shallow 7 6 2.5', '*tower_ruin -6.5 -6.5 45 1.1; paar prop_beam -11 0 1.4; bell_frame 9 -6 -45; row rubble 6 -10 -7 6 2 0 1.5; row bones 10 0 10 4 2; row pillar_broken -9 5 -5 10 2 0 1.2; row reeds 6 7 8 5 2; straw_mat -2 8 0 0.7; crate 2 -11', { quiet: G.moss }),
      D: spot('Die eingefallene Wendeltreppe', round(10.4, 0.8), 'ring stone 0 0 0 7; disc #void 6 5 2.5', '*stairs -5.5 -5.5 45 1.3; stairs 3 -8; stairs -8 3 90; pillar_broken 8 -4 -45; rubble -4 7 0 1.3; bones 1 8; torch 5 -7; rock -7 6', { quiet: G.dirt }),
      E: spot('Die Glocke für die Hochzeit', round(13), 'disc wood 0 0 8; disc tile 0 0 5; ring stone 0 0 8 10', '*bell_frame -6 -6 45 1.5; paar banner -10 -2 1.5; ~bunting -3 -10 15; ~bunting -10 -3 75; paar flower_bed 3 -10; long_table 9 -6 -60; garden_bench 9 -6 -60; row garden_bench -9 6 -5 10 2 135; feast 9 -6 -60; candles -5 6', { quiet: G.dirt }),
      X: spot('Die Halle unter dem Geläut', round(13), 'disc tile 0 0 9; ring stone 0 0 5 7; disc wood -5 -5 3', '*bell_frame -6 -6 45 1.7; bell_frame 9 -5 -60; bell_frame -5 9 150; row pillar -11 -1 -1 -11 2 0 1.5; paar chain_link 4 -10 0.8; row bones 7 4 3 8 3; straw_mat 1 10 0 0.7; row torch -9 -4 -4 -9 2 0 1.2; rubble 10 -1; bell_rope 3 -8 -15', { bells: 2 }),
    },
  },
  // ------------------------------------------------------------ Urgroßvaters Schlösser: Tresorräume hintereinander, Zahnräder in jeder Wand
  cellar_locks: {
    base: SOLID.wall, floor: G.tile,
    land(c) { lake(c, { x: 56, z: 34 }, 14, SOLID.cliff, 1.6); lake(c, { x: 110, z: 84 }, 13, SOLID.cliff, 1.6); },
    along: '^arch 23 51 0 1.1; ^arch 47 77 90 1.1; ^arch 80 62 45 1.1; ^arch 112 36 90 1.1; ^arch 141 49 20 1.1; gearwork 82 60 -45 0.6',
    rooms: {
      S: spot('Das Schaufenster der Schlosserei', facing(10, 10, 8), 'rect wood -3 -3 3 6 45; disc dirt 6 6 3', '*gearwork -6 -6 45 1.3; chain_pillar 3 -8; drafting_table 7 -5 -45; anvil -8 2 75; crate -5 7 30; lantern -1 -8; row urn 0 9 2 9 2'),
      A: spot('Das Schloss mit drei Riegeln', facing(12, 11.6, 6.8), 'rect tile 0 0 12 11; ring wood 0 0 0 4; rect stone -4 -4 2.5 5 45', '*gearwork -5 -5 45 1.7; row crate 9 -7 11 -4 2 15 1.2; row chain_link -9 4 -6 8 2 60; row crate 9 4 10 6 2 45; candles 4 -7; barrel -2 10; barrel -1 10', { quiet: G.dirt }),
      B: spot('Der Gang der Probeschlüssel', box(10.4, 9), 'rect stone 0 0 10 2.5; rect wood 0 -6 10 2.5', 'row weapon_rack -7 -8 7 -8 4; row table -5 -6 5 -6 2; row chain_pillar -9 -4 9 -4 2; anvil -6 5 45; candles 0 -7; book_pile -3 7'),
      C: spot('Das Schloss an der Seitentür', facing(13, 12.4, 7.4), 'rect stone 0 0 13 12; disc tile 0 0 4; disc moss 8 7 3', '*cellar_door -5.5 -5.5 45 1.8; row barrel 6 -10 10 -9 4; row crate 11 -6 11 -2 3; row stump -7 4 -7 6 2 0 0.8; paar pillar 6 -5; row urn -4 10 -1 11 3', { quiet: G.moss }),
      E: spot('Das schönste Schloss der Stadt', facing(12.8, 12.8, 7.4), 'rect tile 0 0 13 13; disc wood 0 0 6; ring stone 0 0 2.5 4', '*gearwork -6 -6 45 2.1; row banner -12 2 -12 7 2 90 1.5; row banner 2 -12 7 -12 2 0 1.5; paar brazier 5 -7; row pillar 10 -6 10 6 2 0 1.4; row pillar -6 10 5 10 2 0 1.4; row crate 12 -1 12 2 2; chain_link 0 12 180 0.8; candles 8 -10', { quiet: G.dirt }),
      X: spot('Urgroßvaters Werkbank', facing(14, 13, 8), 'rect tile 0 0 14 13; disc stone 0 0 6; rect wood 10 -8 4 5', '*cold_forge -6 -6 45 1.7; row drafting_table 7 -10 12 -7 2 -30; weapon_rack 3 -12; paar anvil -7 5 1.2; row chain_link -9 8 -5 11 2 135; row table 8 6 11 3 2 -135; row crate 12 7 11 10 2 15; book_pile 9 -5; candles 10 -9; row barrel -1 12 2 12 3', { bells: 2 }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('chain_pillar', side * (half + 0.3), 0, 0, { inSolid: true, scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('candle_wall', half + 0.1, 0, -1.57, { inSolid: true }); else if (i % 6 === 2) s.put('gearwork', side * (half + 0.4), 0, -side * 1.57, { inSolid: true, scale: 0.7 }); },
  },
};
