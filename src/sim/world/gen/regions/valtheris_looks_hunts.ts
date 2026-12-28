/** Valtheris, Jagden vom Brett: Baldurs Torwache und das Theater, in dem Tjark den Takt übt. Grundrisse: gen/sections/hunts. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, round, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const quarter = Math.PI / 2;
export const LOOKS_HUNTS: Record<string, Look> = {
  // Rechtwinklig durch die Torwache: Fallgitter, Mauerstraße, Wachstube, Säulengang und zuletzt der Torbogen, dem der Flügel fehlt
  q_hunt_shield: {
    way: 'gasse', half: 3.8, road: [G.tile, G.stone], accent: 'tower_ruin',
    land: (d) => d.all(F.wall).disc(20, 96, 22, F.ruin, 2).disc(146, 104, 18, F.void, 2).disc(78, 6, 9, F.ruin, 1),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('brazier', side * (half - 0.4), 0, 0, { scale: 0.8 }); else if (i % 3 === 1 && side > 0) s.put('banner', half + 0.1, 0, -quarter, { inSolid: true }); else if (i % 4 === 2) s.put('rubble', side * (half - 0.4), 0, 0, { scale: 0.7 }); },
    worldProps: '^arch 40 32 90 1.2; ^arch 58 53 0 1.2; ^arch 78 72 90 1.2; ^arch 98 50 0 1.2; ^arch 117 32 90 1.2; ^arch 98 91 0 1',
    rooms: {
      // Vor dem Vorwerk hielt die Wache Fremde an; die Schranke steht noch offen
      S: { name: 'Vor dem Vorwerk', foot: facing(10, 10, 8, 0.4), floor: { base: G.stone, rim: G.moss }, plan: 'rect tile 0 0 10 2.5; disc dirt -4 6 3', props: '*gatehouse -6.5 -6.5 45 0.8; weapon_rack 8 -6 -60; toll_bar 6 -8; row crate -9 3 -9 5 2 90; barrel -7 7; log 5 7 -30; brazier 8 5' },
      // Zwei Winden hielten das Gitter; eine Kette ist gerissen, das Gitter liegt quer
      A: { name: 'Das Fallgitter', foot: facing(13, 12, 7.4), mark: [5.4, -6.6], plan: 'rect wood -4 -4 2.5 5 45; disc tile 0 0 4; disc dirt 8 6 4', props: '*gearwork -6 -6 45 1.6; row chain_pillar 1 -11 -11 2 2 45 1.2; chain_link 9 -9 30; row crate 10 -4 11 -1 2 -75; weapon_rack -7 8 135; row barrel -11 6 -9 9 3; rubble 8 7 0 1.2; anvil 6 8 -135; brazier -9 -1' },
      // Hier zog Baldur seinen Schild über das Pflaster; die Rille führt zum nächsten Tor
      B: { name: 'Die zerkratzte Straße', foot: facing(10.5, 11.5, 7), plan: 'line dirt 1.6 -2 -11 -2 0 11 0; rect tile 6 -6 4 3', props: '*wall_ruin -5.5 -6 45 1.2; row rubble -7 3 -6 8 3; cart 8 7 -150; row pillar_broken 5 -9 9 -8 2 0 1.2; barrel -7 0; log 3 9 15; banner_torn 10 -4 -75 1.2' },
      // Pritschen an der Wand, das Feuer noch warm; auf dem langen Tisch liegt der Dienstplan
      C: { name: 'Baldurs Wachstube', foot: facing(14, 12.6, 7.4), on: G.wood, mark: [5.2, -6.8], plan: 'rect stone -4 -4 2.5 5 45; disc tile 0 0 4; rect tile 0 9 14 2', props: '*hearth -6 -6 45 1.5; row bunk 3 -11 11 -11 4; row weapon_rack 13 -7 13 -2 2 -90; row bunk -13 3 -13 8 2 90; long_table -8 6 135 0.8; row barrel 10 6 12 8 3; fur_rug -3 -3 45; table 8 8 -135; candles -4 -9; row banner -9 -2 2 -9 2 45 1.3' },
      // Der Torwart schlief neben seinen Schlüsseln
      K: { name: 'Die Kammer des Torwarts', foot: facing(8.6, 8.6, 6.6), on: G.wood, plan: 'rect tile 0 -5 2.5 4; disc stone 0 0 3', props: '*bookshelf -5 -5 45 1.2; bunk 6 -5 -30; table -6 3 75; candles -5 5; row crate 5 6 7 5 2; cask 7 0 -90 0.6; fur_rug -2 4 45' },
      // Zwischen den Säulen exerzierte die Wache; die mittlere Bahn ist blank getreten
      D: { name: 'Säulengang der Wache', foot: facing(10, 11, 7), plan: 'rect tile 0 0 2.5 11; rect moss -7 5 3 4; rect dirt 7 6 2 3', props: '*statue_giant -5.5 -5.5 45 0.75; row pillar 5 -9 5 9 4 0 1.2; row pillar -6 1 -6 9 2 0 1.2; weapon_rack 9 -4 -90; rubble -8 7; row crate 8 3 8 6 2 90; brazier 2 -9' },
      // Baldur trägt den fehlenden Torflügel als Schild; seine Angeln stehen leer im Bogen
      E: { name: 'Der leere Torbogen', foot: facing(15, 14, 9, 0.3), plan: 'ring tile 0 0 5 8; disc stone 0 0 5; line dirt 1.6 -6 -6 0 0 15 0; disc moss 9 9 4', props: '*gatehouse -7.5 -7.5 45 1.2; row chain_pillar 2 -13 -13 2 2 45 1.4; row statue 9 -11 13 -7 2 -45 1.4; row brazier -11 7 7 -11 2 0 1.3; row pillar_broken -10 11 11 7 2 0 1.4; gearwork 13 -1 -90 1.2; row crate 4 12 7 12 2; rubble -4 12 0 1.3; weapon_rack -13 6 90' },
    },
  },
  // Im Halbkreis um das Theater: Kasse, Lager, Kulissen, Probenraum, zuletzt von hinten auf die Bühne
  q_hunt_drummer: {
    way: 'pfad', half: 3.4, road: [G.stone, G.dirt], accent: 'pillar',
    land: (d) => d.all(F.ruin).ring(5).disc(116, 30, 26, F.forest, 3).disc(12, 20, 16, F.forest, 2).disc(74, 100, 9, F.water, 1.2),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('lantern', side * (half - 0.4), 0, 0, { light: false }); else if (i % 3 === 1 && side > 0) s.put('garden_bench', half - 0.5, 0, -quarter, { scale: 0.9 }); else if (i % 4 === 2) s.put('urn', side * (half - 0.4), 0); },
    worldProps: '^cloth_line 114 120 30 1.4; ^arch 82 133 90 1.2; ^arch 45 116 60 1.2; ^arch 34 78 0 1.2; ^arch 59 65 70 1.3',
    rooms: {
      // Die Schlange stand bis zur Straße; das Häuschen ist zu, die Zettel hängen noch
      S: { name: 'Die Theaterkasse', foot: facing(10, 10, 8, 0.4), floor: { base: G.stone, rim: G.moss }, plan: 'line tile 1.6 -5 -5 0 0 -2 10; disc grass 6 6 4', props: '*tent -6 -6 45 1.4; row fence -9 0 -6 6 3 75; row banner 1 -9 7 -9 2 0 1.3; statue 8 -5 -60 1.2; row garden_bench 8 1 8 5 2 -90; apple_tree 6 8 0 0.8; lantern -8 -2' },
      // Requisitensärge neben echten: Tjark weiß selbst nicht mehr, welche leer sind
      A: { name: 'Der Sarglagerraum', foot: facing(12, 12, 7.2), floor: { base: G.stone, rim: G.ash }, mark: [5, -6.8], plan: 'rect wood 7 -7 5 4; disc ash -7 6 5; disc tile 0 0 4', props: '*archive_shelf -5.5 -5.5 45 1.2; row coffin 4 -10 10 -10 3; row coffin -11 2 -10 9 3 90; coffin 8 5 -120; candle_wall -2 -9 0; row candles 7 7 10 3 2; cart -5 10 160; gravestone 2 10 180; row lantern 10 -5 -5 4 2' },
      // Ein halbes Haus aus bemaltem Holz, dahinter die Leinwand eines Waldes
      B: { name: 'Der Kulissenhof', foot: plus(box(11, 7), at(facing(7, 8, 7.4), -1, -1)), on: G.wood, plan: 'rect tile 0 3 11 2.5; disc grass 7 -4 3', props: '*house_ruin -6 -6 45 0.8; row easel 4 -6 9 -6 3 -15 1.2; row ~tree_pine 8 -8 10 -7 2 0 0.6; cloth_line -9 3 90; crate 9 5; crate 10 3 30; statue_broken -4 8 150; row urn -9 6 -7 7 2' },
      // Trommeln aus Fässern, im Kreis aufgestellt; der Boden bebt im Takt
      C: { name: 'Tjarks Probenraum', foot: round(14), on: G.wood, mark: [6, -6.8], plan: 'ring tile 0 0 6 8.5; disc stone -7 -7 4', props: '*bell_frame -6.8 -6.8 45 1.6; row barrel -12 2 -8 10 4 0 1.2; row cask 8 -10 12 -5 3 -45 0.8; row banner -11 -4 -3 -12 2 45 1.4; row garden_bench 6 10 10 6 2 -135; weapon_rack 12 1 -90; row brazier -4 11 11 3 2; crate 2 12 15' },
      // Zwischen den Säulen warten die Spieler auf ihren Auftritt; Kostüme hängen an der Leine
      D: { name: 'Der Bühnengang', foot: facing(9.6, 11, 6.8), on: G.tile, plan: 'rect wood 0 0 3 11; disc stone 7 5 3', props: '*stairs -5.5 -5.5 45 1.1; row pillar 5 -9 5 -3 2 0 1.3; row pillar -6 3 -6 9 2 0 1.3; row cloth_line 8 -5 8 1 2 90; ~laundry 7 -2; blind_mirror -8 1 90; crate 7 7 -30; sacks -3 10 165; candles 3 -9' },
      // Die Bühne ragt in den Halbkreis; leere Ränge schauen zu
      E: { name: 'Auf der Bühne', foot: round(17), floor: { base: G.stone, rim: G.moss, depth: 3 }, plan: 'disc wood 0 0 8; ring tile 0 0 8 10; line wood 3 -9 -9 0 0; disc stone 0 0 3', props: '*statue_giant -7 -7 45 1; row banner -13 -4 -4 -13 2 45 1.7; row pillar -15 1 -12 9 2 0 1.4; row pillar 1 -15 9 -12 2 0 1.4; row garden_bench 4 14 14 4 4 -135; row brazier -10 -2 -2 -10 2 0 1.3; urn -8 12; lantern 13 -6; lantern -6 13' },
    },
  },
};
