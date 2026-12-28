/** Valtheris, Abschnitte der Geschichte: Lager, Archiv, Mauer, Markt, Torsiegel und der Weg zum Wächter. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, niches, round, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const VIOLET = '#b06bff';
export const LOOKS_A: Record<string, Look> = {
  // Landstraße durch verwilderte Felder: links hinten begleitet die geschlossene Stadtmauer den Weg, ein alter Graben läuft quer durchs Land, und am Ende steht das verrammelte Tor
  q_valtheris_camp: {
    way: 'pfad', half: 3.6, masonry: 0, road: [G.path, G.dirt], accent: 'tree_dead',
    land: (d) => d.all(F.forest).band([[0, 98], [30, 140]], 9, F.cliff, 1.5).rect(0, 0, 152, 17, F.wall).rect(0, 0, 14, 80, F.wall).band([[66, 140], [84, 116], [98, 96], [112, 104], [152, 112]], 3.4, F.water, 0.8),
    side: (s, i, side, half) => { const k = i % 5; if (k === 0) s.put('fence', side * (half - 0.4), 0, Math.PI / 2); else if (k === 2) s.put(side > 0 ? 'gravestone' : 'stump', side * (half - 0.5), 0.4, 0.3, { scale: 0.9 }); else if (k === 3 && side < 0) s.put('wheat', side * (half - 0.6), 0, 0, { collide: 0 }); },
    worldProps: 'cart 100 98 30; crate 103 96 20; ~banner_torn 66 100 45; ^arch_broken 121 58 0 1.2; lantern 118 62',
    rooms: {
      // Unter der alten Eiche ging das Portal auf; jemand hat hier schon einmal gerastet
      S: { name: 'Wiese am Portal', foot: round(11, 1.4), floor: { base: G.grass, rim: G.moss }, plan: 'disc dirt 1 1 5', props: '*tree_giant -7 -7 0 0.95; row log -1 -8 4 -8 2; crate 7 -6 15; cart 9 -2 75; row fence -10 2 -8 7 2 75; stump 6 6; bush -5 7; lantern 7 -8' },
      // Wagenburg: Hier wollten sie sich einigen, wohin; zwischen den Wagen liegen noch die Bündel
      A: { name: 'Weggabelung der Flüchtlinge', foot: round(13, 1.6), floor: { base: G.dirt, rim: G.grass, depth: 5 }, mark: [5.6, -6.2], plan: 'disc path 0 0 5', props: '*tree_twisted -6.5 -6.5 0 1.1; cart -9 -2 105; cart -2 -10 15; row sacks -6 -3 -6 7 2 60; barrel -4 -8; crate 8 3 15; crate 7 4 45; row gravestone 1 10 7 9 4 165; bones 5 6; child_bed -4 8 30' },
      // Der Graben läuft mitten durch, nur am Weg ist er zugeschüttet; ein Fuder Heu ist hineingekippt
      B: { name: 'Heuwagen im Graben', foot: round(12, 1.6), floor: { base: G.grass, rim: G.moss }, plan: 'line shallow 2 -11 5 -4 3 4 6 11 3; rect dirt 0 -5 6 2.5', props: '*haystack -5.5 -6.5 30 1.4; haystack -1 -9; cart -6 5 120; haystack -9 3 45 0.8; row fence 3 -10 9 -8 2 -15; row ~wheat -9 -4 -9 -1 3; log 7 6 -15; stump 8 -4; row ~reeds -10 7 9 5 4; barrel 9 1' },
      // Zollhaus und Schranke; dahinter haben die Eroberer ihre Zelte aufgeschlagen
      C: { name: 'Zollwiese', foot: round(13, 1.4), floor: { base: G.grass, rim: G.moss }, mark: [6.4, -5.2], plan: 'rect tile -5 -5 4 5 45; disc dirt 5 4 6', props: '*house_ruin -6.5 -6.5 45 0.9; candles 0 -8; weapon_rack 9 -2 -75; row fence -10 5 -7 9 2 45; row crate -5 8 -4 9 2 15; log 6 6 45; barrel 11 -4' },
      // Ein Bauer hat hier Weizen gezogen, bis zuletzt
      D: { name: 'Brunnen am Feldrain', foot: round(9.5, 1), core: 1.7, floor: { base: G.grass, rim: G.moss }, plan: 'disc stone 0 0 4; rect field -5 -6 4 3', props: 'well 0 0 45; row ~wheat -8 -7 -2 -8 4; row ~wheat -8 -5 -3 -6 3; apple_tree 5 -6; beehive 8 -2; garden_bench -6 4 90; bush 5 6' },
      // Der Feind lagert vor dem Tor, das niemand mehr öffnet; Feuerschalen und Zelte im Halbkreis
      E: { name: 'Lager am alten Stadttor', foot: facing(16, 14, 8, 0.4), floor: { base: G.dirt, rim: G.grass, depth: 4 }, mark: [0.6, -7.8], plan: 'disc stone 0 0 6; rect tile -5 -5 3 6 45', props: '*gatehouse -6.5 -6.5 45 1.05; *tower_ruin 6.5 -14.5; *tower_ruin -15.5 6.5 90; tent 11 -8 -60; tent -11 7 120; row weapon_rack 6 -11 8 -11 2; row crate -12 3 -13 4 2 90; log 7 4 -45; log -5 7 15; row fence 2 13 -8 13 3 180; barrel 14 -2; skull_pile 8 7; cage 14 3 -75' },
    },
  },
  // Enge Gassen, die immer um eine Ecke führen; hinter jeder Tür liegt ein anderer Bücherraum, und im Schacht dazwischen ist ein ganzer Flügel in die Tiefe gefallen
  q_valtheris_chronicle: {
    half: 3, road: [G.path, G.dirt],
    land: (d) => d.all(F.ruin).ring(5).rect(74, 78, 86, 128, F.void, 1.5).rect(112, 5, 118, 90, F.forest, 1.5),
    worldProps: '^arch 38 22 90 1.1; ~lamp_line 60 40 0; ^arch 79 62 90 1.1; ~lamp_line 99 80 0; ^arch 117 104 90 1.1; book_pile 57.6 44; book_pile 96.6 83',
    rooms: {
      S: { name: 'Hof der Schreiber', foot: facing(11, 10, 8.4), plan: 'rect tile 0 0 11 3; rect grass -7 6 4 4', props: '*house_ruin -6.5 -6.5 45 0.95; row table 3 -8 6 -8 2; candles 4 -8; book_pile 8 -6; statue 9 -8 -30; cart -7 6 60; crate 6 6 15; tree_dead -9 8 0 0.8; lantern -4 8' },
      // Zwischen zwei Regalreihen stehen die Pulte in Reih und Glied; auf jedem liegt derselbe halbe Satz
      A: { name: 'Kopierstube', foot: facing(13, 11, 6.4), on: G.wood, plan: 'rect tile 0 0 13 3; rect tile -5 -5 3 4 45', props: '*archive_shelf -5 -5 45 1.15; row !bookshelf 1 -9 11 -10 6; row !bookshelf -11 1 -12 9 5 90; row lectern 6 -5 10 -5 3; row lectern 6 -8 10 -8 3; row lectern -8 5 -8 9 3 90; candles 8 -6; candles -10 7; book_pile 12 4' },
      B: { mod: 'Gasse der Vermauerten Türen', foot: box(12, 12) },
      // Vier Regalinseln bilden Gänge um den Teppich, darüber wacht der Gründer; hier schläft man leise
      C: { name: 'Der große Lesesaal', foot: facing(14, 13, 7.6), on: G.wood, mark: [1.6, -8.4], plan: 'disc tile 0 0 5; rect tile -5 -5 3 5 45', props: '*statue_giant -6 -6 45 0.85; row !bookshelf 4 -12 13 -13 5; row !bookshelf -13 4 -14 11 5 90; row bookshelf 7 -9 7 -5 3 90; row bookshelf 11 -9 11 -5 3 90; row bookshelf -9 5 -5 5 3; row bookshelf -9 9 -5 9 3; table 9 -7 90; table -7 7; candles 9 -5; candles -5 7; row table 7 7 10 7 2 15; book_pile 11 4; fur_rug 0 0 45' },
      D: { name: 'Dachkammer des Archivars', foot: facing(9, 9, 6.4), on: G.wood, plan: 'disc tile 0 0 3', props: '*archive_shelf -5 -5 45; row !archive_shelf 2 -8 7 -8 2; drafting_table 6 -5 -45; bunk -8 3 90; candles 4 -7; book_pile -4 6; book_pile 7 3; fur_rug -4 4 90' },
      // Der Schacht: ein Zahnrad so hoch wie ein Haus, davor die Kettenpfeiler, ringsum Regale bis unter die Decke
      E: { name: 'Magazin am Bücheraufzug', foot: facing(12, 12, 6.4), mark: [3, -6.8], plan: 'rect wood -4 -4 3 5 45; rect wood 9 0 2.5 11; rect wood 0 9 11 2.5', props: '*gearwork -5 -5 45 1.25; row chain_pillar -7 -1 -1 -8 2 45; row !archive_shelf 5 -11 10 -11 3; row !archive_shelf -11 5 -11 10 3 90; row archive_shelf 9 -6 9 -2 2 90; row archive_shelf -6 7 -2 7 2; crate 6 5 15; crate 7 6 45; book_pile 4 8; candles 7 -9; barrel 11 6' },
      F: { name: 'Kanzleitor', foot: facing(11, 11, 6.6), floor: { base: G.stone, rim: G.grass, depth: 3 }, plan: 'line tile 2.5 -10 0 0 0 -6 -6; disc tile 0 0 5', props: '*gatehouse -5.5 -5.5 45 0.95; paar statue -8 0; row brazier 4 -9 9 -4 2; row pillar_broken 7 5 5 8 2 30; bush -8 6; urn 10 2; crate -6 8 30' },
    },
  },
  // Schmale Mauerkrone: links hinten die Dächer der Stadt, vorn und rechts der Sturz in die Tiefe; sie wechselt zwischen engem Wehrgang und breiten Türmen
  q_valtheris_wall: {
    way: 'gerade', half: 3.4, road: [G.stone, G.tile], accent: 'banner_torn',
    land: (d) => d.all(F.void).rect(0, 0, 112, 108, F.ruin).rect(0, 108, 124, 117, F.wall).rect(112, 0, 124, 117, F.wall).rect(0, 0, 160, 5, F.wall),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.5), 0), deep = s.c.fill[s.c.idx(q.x, q.z)] === F.void; if (deep) { for (const z of [-1.5, 1.5]) s.put('bridge_rail', side * (half - 0.3), z, Math.PI / 2); return; } s.put((['banner', 'barrel', 'torch', 'weapon_rack', 'crate'] as const)[i % 5]!, side * (half - 0.6), 0, -side * Math.PI / 2); },
    worldProps: '^arch 40 128 90 1.1; ^arch 116 128 90 1.1; ^arch 136 106 0 1.1; ^arch 136 65 0 1.1',
    rooms: {
      S: { name: 'Treppe zur Mauer', foot: facing(10, 10, 7.6), plan: 'rect tile 0 0 10 3; rect wood -4 -4 3 4 45', props: '*tower_ruin -6.5 -6.5 45 0.9; row weapon_rack 1 -9 4 -9 2; torch 7 -8; row crate -9 3 -9 4 2 90; barrel -7 6; row bridge_rail -6 9 6 9 4 180; lantern 7 7; stairs 8 -5 -90 0.8' },
      // Halbrunder Turm mit offenem Rücken: Bolzen, Fässer und ein Kohlebecken für die Schützen
      A: { name: 'Der Nordturm', foot: plus(facing(13, 11, 6.6), at(round(11), 0, 3)), plan: 'disc tile 0 0 6; ring wood 0 0 8 12', props: '*tower_ruin -5.5 -5.5 45 1.1; row weapon_rack 1 -9 6 -10 3; brazier 6 -6; row barrel -11 -1 -11 3 3; row crate -7 5 -5 7 2 45; banner 9 -10 0 1.2; skull_pile 7 6; anvil 10 -4 -60; bones 2 8' },
      // Eng: links die Zinnen der Stadt, rechts der Abgrund, dazwischen Schießstände
      B: { name: 'Schützenstand', foot: box(13, 7), plan: 'rect wood -7 -5 4 2; rect wood 7 -5 4 2', props: 'row weapon_rack -10 -6 -5 -6 2; row weapon_rack 5 -6 10 -6 2; *banner 0 -6.5 0 1.5; row brazier -3 -6 3 -6 2; row bridge_rail -11 6 11 6 6 180; row barrel -12 -3 -12 3 3; crate 6 5 15; crate -6 5 45; bones 9 3' },
      F: { name: 'Wachstube im Treppenturm', foot: round(9), on: G.wood, plan: 'disc tile 0 0 3', props: '*hearth -5.5 -5.5 45 0.9; row bunk -8 0 -7 4 2 75; table 5 -5 -30; garden_bench 3 -7; weapon_rack 7 1 -90; candles 6 -3; fur_rug -3 -3 45; sacks 5 6 -45' },
      // Hier schrieb die Hauptfrau ihre Befehle; vorn und rechts gähnt der Abgrund
      C: { name: 'Der Eckturm', foot: plus(round(12), at(box(5, 5), -7, -7)), plan: 'disc wood 0 0 7; disc tile 0 0 4', props: '*tower_ruin -7.5 -7.5 45 1.25; brazier 5 -9; brazier -9 5; row rubble 8 6 5 8 2; row bridge_rail 11 -3 11 3 2 90; row bridge_rail -3 11 3 11 2 180; row crate -7 7 -5 9 2 30' },
      // Die Mauer ist aufgerissen; wo der Weg schmal wird, geht es auf beiden Seiten hinab
      D: { name: 'Die Bresche', foot: box(8.6, 11, 0, 1), floor: { base: G.stone, rim: G.dirt, depth: 4 }, plan: 'rect #void -7 3 2.5 4; rect #void 7 -4 2 4; line dirt 3 0 -11 0 11', props: '*wall_ruin -6 -6.5 45 1.1; rubble -5 -3 0 1.2; rubble 6 2 45 1.2; row bridge_rail -4 1 -4 6 2 90; cart 6 6 15; banner_torn 5 -10 0 1.3; bones -3 8; torch -6 9' },
      E: { name: 'Bastion der Hauptfrau', foot: facing(15, 14, 8), plan: 'disc wood 0 0 9; disc tile 0 0 5; line tile 2.5 0 14 0 0 -6 -6', props: '*statue_giant -6 -6 45; *tower_ruin 6 -15 0 1.1; *tower_ruin -15 7 90 1.1; row brazier -8 -1 -1 -8 2 0 1.2; row weapon_rack 8 -13 13 -13 2; row weapon_rack -14 9 -14 12 2 90; row bridge_rail 14 -8 14 6 5 90; row bridge_rail 5 13 12 13 3 180; row bridge_rail -12 13 -5 13 3 180; row crate 11 5 12 7 2 15; row barrel -11 5 -12 7 2; anchor 10 -7 -45' },
    },
  },
  // Vom Lieferhof durch drei Handwerkerhöfe, jeder mit seinem Gewerbe im Rücken; Wimpel und Laternen hängen, je näher der Markt kommt, bis sich der Platz unter dem Glockenturm öffnet
  q_valtheris_market: {
    half: 3.4, road: [G.path, G.stone],
    land: (d) => d.all(F.ruin).ring(5).disc(38, 50, 12, F.forest).rect(96, 98, 142, 142, F.void, 2).rect(80, 44, 97, 60, F.water, 1),
    worldPlan: 'rect tile 79 28 5 5; rect tile 107 52 5 4; rect tile 92 88 6 5',
    worldProps: '^arch 36 24 90 1.2; ~lamp_line 75 24 90; ~bunting 83 32 90; ~lamp_line 100 47 0; ~bunting 114 53 0; ~lamp_line 114 90 0; ~bunting 100 90 45; ~bunting 40 84 90',
    rooms: {
      // Hier kamen die Fuhren an: hinten das Hoftor, rechts die Waage, ein Karren steht noch halb beladen
      S: { name: 'Hof der Lastträger', foot: facing(11, 11, 8.2), plan: 'rect path 0 0 12 3; rect path -4 -4 4 5 45', props: '*house_ruin -6.5 -6.5 45 0.95; brazier -2 -8; cart 6 -7 60; row sacks 2 -9 -1 -9 2; crate 9 -5 15; crate 9 -7 45; barrel 8 -9; row crate -9 3 -9 5 2 90; barrel -9 7; lantern -4 7; urn 8 7; crate 6 6 15; row sacks 4 7 3 8 2 -30' },
      // Der Ofen steht mitten an der Rückwand und glüht; die Ware liegt auf beiden Seiten zum Abkühlen
      A: { name: 'Hof des Glasbläsers', foot: facing(13, 12, 6.6), mark: [6.6, -6.4], plan: 'disc ash -5 -5 5; rect tile 5 -7 7 4; rect tile -9 5 3 6', props: '*glass_kiln -4.5 -4.5 45 1.1; row glass_orbs 2 -10 11 -11 3; row glass_orbs -12 6 -12 10 2 90; table 11 -5 -75; row crate 11 5 11 8 2 15; barrel 8 10; ~bunting 5 -12; lantern -7 9' },
      // Tuch hängt quer über der Gasse; man geht zwischen den Ständen hindurch
      B: { name: 'Marktgasse der Tuchmacher', foot: plus(box(12, 7), at(box(7, 11), 0, 0)), core: 1.7, on: G.path, plan: 'rect wood -8 -5 4 2.5; rect wood 8 -5 4 2.5; disc tile 0 0 5', props: 'well 0 0 45; row !house_ruin -4 -13 4 -13 2; loom -10 -5 30; row cloth_line -5 -9 5 -9 2; long_table -9 5 75; row sacks -6 9 -6 7 2 90; ~bunting 0 -8; crate 6 9 15' },
      // Ein sauberer Hof: Hinten das Haus mit der Kurbel, die den Schatz im Boden versenkt, vorn die Gitter
      C: { name: 'Goldschmiedehof', foot: facing(12, 13, 6.4), on: G.tile, mark: [5.4, -7], plan: 'check stone 0 0 12 13 4; rect wood -6 -6 5 3 45', props: '*gearwork -5 -5 45 1.2; drafting_table -10 4 90; candles -9 6; row pillar 11 -11 11 4 3; cage 10 8 -30; crate 9 10; row urn -11 9 -11 11 2; statue 5 -12' },
      // Bänke voller Eis und Schuppen, der Abfluss steht unter Wasser
      D: { name: 'Fischhalle', foot: box(10, 9), plan: 'rect shallow -7 0 2.5 9; rect tile 2 -6 7 3', props: 'row table -2 -8 6 -8 4; row fish_rack -9 -5 -9 4 3 90; cask 8 -6 -60 0.8; row barrel 9 -1 9 3 3; net_rack -5 8 180 0.8; ~bunting 2 -9; crate 6 8 15' },
      // Rund um den Portalstein stehen die Stände in zwei Bögen, durch die vier Gassen führen; der Glockenturm ragt über alles
      E: { name: 'Der Marktplatz', foot: plus(facing(17.5, 17.5, 9), at(round(8), 9, 9)), plan: 'ring path 0 0 9 13; disc tile 0 0 6; line tile 2 -14 -14 0 0; rect wood -14 5 2.5 5; rect wood 5 -14 5 2.5', props: 'sail_tent -8 7 45; long_table 10 -5 -75; long_table -5 10 165; row crate 9 6 10 8 2 30; row barrel 6 9 8 10 3; *bell_tower -6 -6 45 1.2; row !house_ruin 3 -18 10 -19 2; row !house_ruin -18 3 -19 10 2 90; long_table -14 4 90; row sacks -14 8 -13 10 2 75; row cask -16 2 -16 6 2 90 0.7; sail_tent 13 -10 -60; row crate 16 -5 17 -3 2 -75; well 12 9 -45; cart -9 13 15; row barrel -5 17 -3 17 2; crate 5 17 15; paar lantern 10 -10; ~bunting -16 3 90; ~lamp_line 10 -17; ~lamp_line -17 10 90; row sacks 12 -7 13 -5 2 -45; long_table -11 8 45; statue_broken 12 12; fur_rug -10 9 45' },
    },
  },
  // Eine einzige gerade Prachtstraße, drei Torhöfe hintereinander, am Ende das Tor selbst; jeder Hof ist ein Stück dunkler als der davor
  q_valtheris_seals: {
    way: 'gerade', half: 5, road: [G.tile, G.stone],
    land: (d) => d.all(F.ruin).ring(5).rect(0, 0, 22, 100, F.void, 2).rect(100, 80, 122, 172, F.forest, 2),
    side: (s, i, side, half) => { const x = side * (half - 0.6), k = i % 3; s.put(k === 0 ? 'statue' : k === 1 ? 'brazier' : 'pillar', x, 0, -side * Math.PI / 2, { scale: k ? 1 : 1.2 }); },
    worldProps: '^sun_gate 60 131 0 1.4; ^sun_gate 60 91 0 1.4; ^sun_gate 60 50 0 1.4',
    rooms: {
      S: { name: 'Beginn der Königsstraße', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.moss }, plan: 'rect tile 0 0 10 4', props: '*obelisk -6 -6 45 1.2; row statue 1 -9 7 -9 2; row statue -9 2 -9 7 2 90; brazier 4 -9; brazier -8 5; urn 7 7; pillar_broken 4 8 45' },
      // Aufmarschplatz: links und rechts die Reihen, hinten das Wachhaus
      A: { name: 'Hof der Stadtwache', foot: facing(14, 13, 7.4), mark: [6, -7.4], plan: 'line tile 5 -14 0 0 0 0 -13; disc tile 0 0 7', props: '*house_ruin -6 -6 45 1.1; row !statue -12 4 -13 10 3 90 1.2; row weapon_rack 9 -12 12 -12 2; row weapon_rack -11 -1 -9 -3 2 45; row brazier -6 6 6 6 2; row banner 6 -12 13 -12 3 0 1.3; row crate 12 -3 12 1 3 75; row stump 9 6 9 11 3; row stump 11 6 11 11 3; barrel -8 10' },
      // Fahnen im Spalier, zwischen ihnen bleibt nur eine Gasse
      B: { name: 'Hof der Fahnen', foot: plus(box(9, 11), at(box(16, 7), 0, 0)), mark: [0, 6.4], plan: 'rect moss 0 0 16 8; rect tile 0 0 5 11; rect tile 0 0 16 2.5; disc stone 0 0 4', props: 'row !banner -15 -7 -8 -7 4 0 1.4; row !banner 8 -7 15 -7 4 0 1.4; row brazier -7 -6 7 -6 2 0 1.2; row banner -7 6 7 6 2 180 1.3; row urn -15 4 -11 6 3; row urn 15 4 11 6 3; skull_pile 8 9; skull_pile -8 9; statue_broken 14 -4 -60; statue_broken -14 -4 60' },
      // Der Wächter hat hier sein eigenes Siegel gesetzt: Der Boden ist schwarz geworden
      C: { name: 'Hof des toten Wächters', foot: facing(14, 14, 7.2), mark: [5.6, -7], plan: 'disc corrupted -3 -3 8; ring tile 0 0 5 8; disc corrupted 0 0 3', props: '*statue_giant -5.5 -5.5 45; eclipse_shard -9 2 60; row chain_pillar -12 5 -5 12 2 45 1.2; row skull_pile 10 -10 12 -8 2; row statue_broken 12 5 8 10 2 -120; crystal_violet -7 7; crystal_violet 8 5 0 0.8' },
      // Das Tor nimmt die ganze Rückwand ein, davor die breite Treppe
      E: { name: 'Das versiegelte Tor', foot: facing(17, 14, 8.6), plan: 'line tile 5 0 14 0 0 -7 -7; disc tile 0 0 8; ring stone 0 0 5 7', props: '*gatehouse -7 -7 45 1.35; *tower_ruin 6 -15 0 1.25; *tower_ruin -16.5 7 90 1.25; row brazier -8 -1 -1 -8 2 0 1.4; row statue -14 7 -10 11 2 60 1.4; row statue 14 -7 14 4 3 -90 1.4; row urn 11 -11 14 -10 2; skull_pile -8 8; pillar_broken 8 6 15' },
      G: { name: 'Wachkapelle', foot: niches(9), plan: 'rect tile 0 -4 2.5 6; disc grass 8 0 3', props: '*altar 0 -8.5 0 1.1; row candles -3 -8 3 -8 2; statue -9 0 90; row garden_bench -5 -2 -5 2 2 90; book_pile 5 5' },
      H: { name: 'Haus des Torschreibers', foot: facing(9, 9, 6.4), on: G.wood, plan: 'disc tile 0 0 3', props: '*archive_shelf -5 -5 45 1.1; row !bookshelf 1 -9 6 -9 3; drafting_table 6 -5 -45; candles 4 -7; bunk -8 4 90; book_pile 6 5; book_pile -3 7' },
    },
  },
  // Inseln über dem Abgrund: Von der Königsbrücke stehen nur noch Pfeiler und Bögen, und mit jeder Insel wird es finsterer
  q_valtheris_guardian: {
    way: 'gerade', half: 3.4, road: [G.tile, G.stone], accent: 'statue_broken',
    land: (d) => d.all(F.void).disc(16, 146, 34, F.ruin, 2).rect(0, 0, 142, 5, F.wall).disc(24, 60, 13, F.ruin, 2).disc(132, 136, 12, F.ruin, 2).disc(60, 86, 7, F.cliff, 2).disc(30, 24, 11, F.cliff, 2),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) if ((i * 7 + side) % 5) s.put('bridge_rail', side * (half - 0.3), z, Math.PI / 2); if (i % 2) s.put(i % 4 === 1 ? 'brazier' : 'statue_broken', side * (half - 0.7), 0, -side * Math.PI / 2, i % 4 === 1 ? { light: VIOLET } : { variant: 0 }); },
    worldProps: '^arch 41 129 93 1.2; ^arch_broken 80 120 60 1.3; ^arch_broken 110 93 25 1.3; ^arch_broken 104 60 45 1.2',
    rooms: {
      S: { name: 'Letzter Hof der Stadt', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.moss }, plan: 'rect tile 0 0 10 3', props: '*house_ruin -6.5 -6.5 45 0.95; brazier 4 -9; brazier -8 3; row coffin -6 7 -3 8 2 105; banner_torn -9 6 90; urn 7 6; skull_pile 3 8' },
      // Zwei Türme hielten die Brücke; einer liegt quer über dem Platz
      A: { name: 'Brückenkopf', foot: facing(13, 12, 6.8, 0.8), floor: { base: G.stone, rim: G.dirt, depth: 3 }, plan: 'disc tile 0 0 5; rect dirt 6 6 5 3 -45', props: '*tower_ruin -5.5 -5.5 45 1.2; row statue 3 -10 8 -11 2 0 1.3; paar pillar_broken 8 4; rubble 9 6 0 1.3; rubble 6 9 0 1.2; weapon_rack 11 -7 -60; skull_pile -9 6; row coffin -4 9 -1 10 2 90' },
      // Rund um den Schwurstein gingen sie einmal im Kreis, ehe sie ihren Eid sagten
      B: { name: 'Pfeiler der Eide', foot: round(12, 0.8), core: 2, plan: 'ring tile 0 0 3 6; disc corrupted 0 0 2.5', props: 'obelisk 0 0 45 1.3; paar candles -3 1; statue -8 -4 60 1.3; statue -4 -8 30 1.3; row coffin 8 4 9 -1 2 60; skull_pile 5 9; skull_pile -3 10' },
      // Die Brücke ist hier halb weg: ein schmaler Steg zwischen zwei Löchern
      C: { name: 'Zerrissener Bogen', foot: box(11, 10, 4, 1), floor: { base: G.stone, rim: G.corrupted, depth: 3 }, plan: 'disc #void -7 4 3; disc #void 7 -5 3; disc corrupted 0 0 4', props: '*arch_broken -6 -6 45 1.4; eclipse_shard 0 -9; rubble 7 5 0 1.2; pillar_broken 4 8 30; bones -4 8; row bridge_rail -5 1 -3 7 2 105' },
      X: { mod: 'Der Königshof', foot: box(17, 17, 17 * 0.586) },
    },
  },
};
