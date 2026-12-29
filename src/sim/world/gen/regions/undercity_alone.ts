/**
 * Orte, die es nur in freien Expeditionen durch die Unterstadt gibt: die Keller, in denen sechzig Leute hundert Jahre auf ein Klopfen warteten.
 * Zeichensprache wie in undercity_free: links oben ist hinten im Bild, das Wahrzeichen (`*`) steht bei −6 −6. Den leisen Weg und die Glocken setzt der Bausatz.
 */
import { G, box, cross, facing, niches, plus, at, round, spot, type CellarRoom } from './undercity_kit';

export const FIGHTS: Record<string, CellarRoom> = {
  // Einmal am Tag läutete es zum Essen. Dann saßen hier alle sechzig.
  table: spot('Der lange Tisch', facing(13, 12, 7.4), 'rect tile 0 0 13 12; rect wood 0 0 2.4 12; rect wood 0 0 12 2.4; disc wood 0 0 4', '*bell_frame -6 -6 45 1.3; row long_table 5 -8 11 -5 2 -35 1.2; row long_table -8 5 -5 11 2 125 1.2; row garden_bench 7 -10 12 -7 2 -35; row stump 5 -5 9 -3 3 0 0.8; row stump -5 5 -3 9 3 0 0.8; feast 5 -8 -35; candles 11 -6; candles -7 8; cask 3 10 170 0.8; row barrel -11 1 -11 3 2', { quiet: G.moss }),
  // Die Betten sind gemacht. Aufgestanden ist hier niemand mehr.
  beds: spot('Schlafkeller der Weberfamilien', facing(12.6, 12, 7.2), 'rect wood 0 0 12 12; rect tile 0 0 2 12; rect dirt 8 7 3.4 3.4', '*loom -6 -6 45 1.5; row bunk 3 -10 11 -10 4 0 1.1; row bunk -10 3 -10 11 4 90 1.1; row bunk 5 -5.4 10 -5.4 2 0 1.1; child_bed -5 6 90; child_bed -5 9 90; cloth_line 8 6 -45 1.2; fur_rug 7 -7 0; candles 2 -7.6; urn 11 -3; crate -7 1 20', { quiet: G.dirt }),
  // Als das Mehl aufgebraucht war, hat Greta den Ofen trotzdem jeden Morgen ausgefegt.
  greta: spot('Gretas Backkeller', facing(12, 12, 7.2), 'rect tile 0 0 12 12; rect wood 8 -8 4 3.4; disc stone -5 -5 4; rect dirt -9 8 3 3', '*hearth -5.8 -5.8 45 1.6; row flour_sacks 5 -9 10 -8 3 -15 1.1; long_table 8 -4.6 -20 1.1; millstone -9 5 100 1.4; row sacks -10 -1 -10 2 2 80; row urn 3 -9 1 -10 2 0 1.1; haystack -7 9 0 0.7; bookshelf 11 2 -90; candles 9 -5; woodpile -3 10 170', { quiet: G.moss }),
  // Für jeden Tag ein Strich. Nach dem achtzigsten hören sie auf.
  tally: spot('Wand der hundert Striche', plus(facing(12, 9, 7), at(box(4, 5), 8, 6)), 'rect stone 0 0 12 9; line tile 1.2 -10 6 10 6; disc wood 0 0 3.4', '*chalk_wall -5.8 -5.8 45 2; row chalk_wall 1 -8 9 -8 3 0 1.4; chalk_wall -10.6 1 90 1.4; chalk_wall 11 6 -90 1.3; row stump 4 -4 8 -3 2 0 0.9; row skull_pile -9 5 -6 7 2; candles -3 -7; candles -7.6 -2.4; child_bed 9 8 -100; lantern 6 -6', { quiet: G.dirt }),
  // Hier gaben die Männer auf, weil über ihnen Wasser rauschte.
  drip: spot('Tropfender Vortrieb', round(12.4, 1.8), 'disc dirt 0 0 9; disc stone -5 -5 4.6; line shallow 2.1 -9 7 -2 2.6 7 8; disc shallow 7 -5 2.8', '*rock_large -6.4 -6.4 0 2.1; *prop_beam -1.8 -9.4 15 1.5; prop_beam -9.4 -2 75 1.4; row dug_earth 5 -9 9 -8 2 -20 1.3; ore_cart 9 2 -100; row ~rail_track 6 -1 8 4 2 20; barrel 4 -7; bath_tub:0 8 -5 -60; weapon_rack -8 9 130; rock 3 9 0 1.3; lantern -3 -7', { quiet: G.moss }),
  // Jede Stütze trug ein Haus. Man hört sie noch arbeiten.
  props: spot('Halle der gebrochenen Stützen', round(13, 1.4), 'disc stone 0 0 10; disc dirt 5 -5 4.4; disc #void 8 6 2.8; disc dirt -6 6 3.4', '*prop_beam -6 -6 45 2.4; prop_beam 4 -10 -20 1.7; prop_beam 9.6 -5 -70 1.7; prop_beam -10 4 100 1.7; row log 4 -4 7 -6 2 -45 1.1; row rubble -7 6 -4 9 2 0 1.6; rock_large 7 -8 0 1.3; roots -2 -9.4 0 1.6; row crate 3 9 5 10 2 15; torch -9 -1; lantern 2 -8', { quiet: G.dirt }),
  // Zuerst war das Wasser knapp, dann kam es von selbst.
  cistern: spot('Die Zisterne', round(12.6), 'disc stone 0 0 12; ring tile 0 0 6.6 8.4; disc shallow 0 0 5.6; disc #water 0 0 3.2', '!pillar 0 0 0 1.7; *arch -7.4 -7.4 45 1.5; row pillar 5 -9 9 -5 2 0 1.6; row pillar -9 5 -5 9 2 0 1.6; pillar_broken 9 5 0 1.4; row urn 10 -1 10 1 2 0 1.2; barrel -10 0; barrel -9.6 1.4; pipes 0 -10.6 0 1.3; ~reeds 2.2 1.6; ~reeds -2 1.2; candles -3 -8', { core: 3.6, quiet: G.moss }),
  // Unter jeder Haustür oben liegt hier unten eine zweite
  street: spot('Gasse unter der Weberstraße', plus(box(13, 6), at(box(6, 9), -1, 0)), 'rect path 0 0 13 2.4; rect stone 0 0 2.4 9; rect tile -8 -4 4 2; rect wood 8 -4 4 2', '*cellar_door -6 -5.4 30 1.4; cellar_door 5 -8 0 1.1; cellar_door 10 -5 0 1.1; cellar_door -11.6 2 90 1; row urn 3 -7 3 -5 2 0 1.2; row garden_bench 8 -3 11 -3 1; cloth_line 1 -7 20; ~laundry -3 6 170; row barrel 7 4 10 4.6 3; crate -9 5 20; lantern -3 -8; hen -6 5', { quiet: G.dirt }),
  // Die ersten bekamen noch einen Stein mit Namen.
  yard: spot('Der stille Friedhof', round(12.6, 0.8), 'disc dirt 0 0 11; disc stone 0 0 5; line stone 1.6 0 0 -7 -7; disc moss 7 6 3', '*statue_giant -6.8 -6.8 45 0.95; row gravestone 3 -10 9 -8 3 -10 1.2; row gravestone 5 -7 10 -5 3 -20 1.1; row gravestone -10 3 -8 9 3 100 1.2; row gravestone -7 5 -5 10 3 110 1.1; row candles -4 -6 -6 -4 2; dug_earth 7 5 -130 1.3; coffin 9 2 -100; roots 4 10 0 1.6; urn -3 -9 0 1.2', { quiet: G.dirt }),
  // Bezahlt hat ihn nie jemand. Getrunken auch nicht.
  wine: spot('Weinkeller des Rats', facing(13, 12, 7.6), 'rect tile 0 0 13 12; rect stone 0 0 13 2.4; disc corrupted 7 6 2.6; rect wood -9 7 3.4 4', '*cask -5.8 -5.8 45 1.6; row cask 4 -10 10 -10 3 0 1; row cask -11 4 -11 9 2 90 1; row barrel 5 -7 9 -7 4; row barrel -7 5 -7 9 3; long_table 9 -2 -85; urn 11 1; stairs 11 8 -135 1; candles 4 -8; lantern -2 -9; crate -3 10 15', { quiet: G.moss }),
  // Sieben Gänge fangen hier an. Sechs enden nach zehn Schritten.
  knot: spot('Knoten der sieben Gänge', plus(round(9.6, 1.2), at(round(4), 9, -5), at(round(4), -5, 9), at(round(4), 8, 7), at(round(4), -8, -7)), 'disc dirt 0 0 13; disc stone 0 0 4.6; line path 0.9 0 0 9 -5; line path 0.9 0 0 -5 9; line path 0.9 0 0 8 7; line path 0.9 0 0 -8 -7', '*prop_beam -7.4 -6.6 45 2; prop_beam 10 -6 -45 1.4; prop_beam -6 10 135 1.4; dug_earth 11 -4 -60 1.3; dug_earth 9 9 -135 1.3; dug_earth -3 11 160 1.3; chalk_wall 2 -9 0 1.2; ore_cart 7 3 -110; weapon_rack -9 1 90; row rock -7 5 -8 7 2 0 1.4; lantern 6 -6; lantern -5 6; torch -2 -9', { quiet: G.moss }),
  // Für jedes Kind eine Schiefertafel. Auf allen steht dasselbe Wort: Morgen.
  school: spot('Die Schule im Dunkeln', facing(12, 11.6, 7), 'rect wood 0 0 12 11; rect tile -4 -4 2.6 5 45; check stone 6 -4 5 3 2', '*chalk_wall -5.4 -5.4 45 1.9; lectern -2.4 -7.6 30 1.2; row garden_bench 3 -9 3 -5 2 60; row garden_bench 6 -9 6 -5 2 60; row garden_bench 9 -9 9 -5 2 60; row easel -9 5 -6 8 2 120; row book_pile -10 1 -10 3 2 90; child_bed 10 4 -100; candles -7.6 -3; brass_lamp 8 -2', { quiet: G.dirt }),
  // Sie nähten Fahnen aus Bettlaken, damit oben jemand etwas sieht
  sewing: spot('Die Nähstube ohne Fenster', box(12, 10, 2), 'rect tile 0 0 12 10; rect wood -7 -6 5 4; rect wood 7 6 5 4', '*loom -6.6 -6.4 45 1.6; row cloth_line 2 -7.6 9 -7.6 2 0 1.2; ~laundry 5 -5 0; row table 8 -3 10 1 2 -80; row banner -10 2 -10 7 2 90 1.4; sacks 6 6 -140; bookshelf 11 -6 -80; row stump 6 -1 7 1 2 0 0.8; fur_rug -5 6 40; urn -3 8; lantern -2 -8', { quiet: G.dirt }),
  // Drei Leute in jeder Schicht. Das Rad durfte nie stehen.
  pumps: spot('Die Pumpenkammer', plus(box(12, 8), at(round(6), -4, -6)), 'rect stone 0 0 12 8; line shallow 2.1 -9 7 -2 -2 5 -7 11 -7; rect tile 7 3 5 3.4', '*gearwork -6 -6.4 45 2; row pipes 2 -9 9 -7 3 -5 1.4; row bath_tub:0 9 -3 11 0 2 -80; row barrel -10 3 -9 6 3; chain_link 2 6 190 1; prop_beam -11 -1 90 1.4; crate 8 6 20; crate 6 7 0; lantern 3 -7; torch -9 -4', { quiet: G.moss }),
  // Trauzeuge war, wer noch stehen konnte
  wedding: spot('Die Hochzeit im Rübenkeller', facing(12.6, 12, 7.4), 'rect dirt 0 0 12 12; disc wood 0 0 5.6; line tile 1.4 0 0 -7 -7; ring stone 0 0 5.6 7.4', '*arch -6 -6 45 1.5; ~bunting 2 -9 -10; ~bunting -9 2 100; row flower_bed -3 -7 -7 -3 2 45; long_table 8 -6 -45 1.2; feast 8 -6 -45; row garden_bench -9 6 -6 9 2 125; row sacks 9 2 10 5 2 -80; cask 3 10 165 0.8; row barrel 6 9 8 8 2; candles -4 -5; candles 6 -8; lantern -10 0', { quiet: G.dirt }),
  // Solange sie sangen, war die Luft gut
  birds: spot('Wo die Vögel schweigen', round(12, 1.2), 'disc dirt 0 0 10; disc stone 0 0 6; ring ash 0 0 3 4.4', '*tree_dead -6 -6 45 1.9; cage -3 -8.6 10 1.1; cage -8.6 -3 80 1.1; cage 5 -8 -30 1.3; cage 9 -4 -60 0.9; cage -8 5 110 1.2; row bones 3 -6 7 -3 2; row crate 8 4 6 7 2 20; hen -5 7; prop_beam 10 0 -90 1.3; lantern 1 -9; weapon_rack -2 10 170', { quiet: G.moss }),
  // Das Boot lag schon hier, als der Fluss noch oben war
  barge: spot('Der Kahn im toten Kanal', plus(box(13, 8), at(box(5, 5), 0, -5)), 'rect stone 0 0 13 8; rect wood -7 5 6 2.4; rect shallow 3 -6 9 3.4; rect #water 9 -7 4 2; disc moss -9 -4 3', '*boat_wreck -4 -7.6 30 1.6; ~reeds 5 -8; ~reeds 9 -4.4; mooring 1 -3.4 0 1.2; mooring 7 -2.6 0 1.2; net_rack -10 -3 80 1.2; row barrel -11 3 -9 6 3; crane 11 1 -90 1.2; crate 6 5 20; crate 8 6 0; fish_rack 1 6 180; lantern -7 3; bones 4 3', { quiet: G.dirt }),
  // Eine Kerze für jede Nacht. Am Ende machten sie sie aus allem, was brennt.
  waxworks: spot('Die Wachszieherei', facing(12, 11.6, 7), 'rect tile 0 0 12 11; disc ash -4 -4 4; rect wood 8 -7 4 4; disc stone 0 0 3', '*bath_stove -5.6 -5.6 45 1.7; row candle_wall 2 -10.6 10 -10.6 4 0 1.1; row candle_wall -10.6 3 -10.6 9 3 90 1.1; row bath_tub:3 7 -6 10 -4 2 -40; row table -7 6 -5 9 2 120; row candles 4 -8 11 -1 4; row barrel 4 8 7 7 3; lantern -9 -1', { quiet: G.moss }),
  // Oben ist zugemauert. Trotzdem ist die unterste Stufe am meisten abgetreten.
  blocked: spot('Die Treppe, die niemand hinaufkam', plus(facing(11.6, 11, 7.6), at(box(4, 4), -7, -7)), 'rect stone 0 0 11 11; line tile 2 -7 -7 0 0; disc dirt 7 6 4', '*stairs -6.4 -6.4 45 1.8; chalk_wall 0 -9.4 10 1.3; chalk_wall -9.4 0 80 1.3; row skull_pile -3 -4 -4 -3 2 0 1.1; row weapon_rack 6 -8 10 -5 2 -40; row log 5 6 8 4 2 -40; row rubble -8 6 -5 8 2 0 1.4; bell_rope 3 -7 0; child_bed 9 1 -90; candles 2 -7; candles -7 2; torch 9 -8', { quiet: G.dirt }),
  // Zwei Gräbergruppen trafen sich hier in der Mitte, beide auf dem Weg hinaus
  meeting: spot('Wo sich zwei Stollen trafen', cross(13, 6.4), 'rect dirt 0 0 13 6; rect dirt 0 0 6 13; disc stone 0 0 5', '*rock_large -6.6 -6.6 0 1.9; row prop_beam 4 -10 10 -4 2 -45 1.7; prop_beam -5 9 135 1.7; row ore_cart 9 2 2 10 2 -120; row ~rail_track 11 0 7 0 2 90; row dug_earth 11 -3 12 3 2 -90 1.2; dug_earth -10 3 90 1.3; weapon_rack 0 -11 0; chalk_wall 4 6.4 -150 1.2; torch -3 -9; lantern -9 -2', { quiet: G.moss }),
};
export const KEYS: Record<string, CellarRoom> = {
  // Der Riegel lässt sich nur von hier lösen. Osric wusste das, die anderen nicht.
  wheel: spot('Riegelkammer am Schwungrad', facing(13, 13, 7.8), 'rect stone 0 0 13 13; disc tile 0 0 6; line tile 1.6 0 0 -7 -7; ring wood 0 0 7 8.6', '*gearwork -6.4 -6.4 45 2.3; row chain_pillar 3 -11 11 -8 2 -10 1.3; row chain_pillar -11 3 -8 11 2 100 1.3; row chain_link 6 -7 10 -4 2 -40 1; pipes 0 -11 0 1.4; weapon_rack 11 2 -90; row crate -9 6 -7 9 2 20 1.2; row banner_torn 4 11 9 9 2 -150 1.4; brazier -3 -8; brazier -8 -3', { quiet: G.moss }),
  // Hier stimmte der Rat ab. Von neun Stühlen ist nur einer umgeworfen.
  council: spot('Kleiner Ratssaal', facing(13, 12.4, 7.6), 'rect tile 0 0 13 12; disc wood 0 0 6.4; ring stone 0 0 2.4 3.8; line wood 1.8 0 0 -6 -6', '*bookshelf -6 -6 45 1.7; row long_table 6 -8 10 -4 2 -45 1.1; row stump 8 -10 12 -6 3 0 0.9; stump 5 -3 60 0.9; row banner 2 -11.6 6 -11.6 2 0 1.5; row banner -11.6 2 -11.6 6 2 90 1.5; statue -9 7 120 1.4; statue 7 9 -150 1.4; row candles -3 -7 -7 -3 2; lectern -3 -9 20 1.2', { quiet: G.dirt }),
  // Neben der Glocke hängt ein Zettel: „Bitte nur zum Essen läuten.“
  bell: spot('Glockenkeller', round(13), 'disc stone 0 0 12; ring tile 0 0 5 7.4; disc wood 0 0 3.6; disc tile 9 6 2.4', '^bell_frame 0 0 45 1.5; *arch -7.8 -7.8 45 1.4; row bell_rope 4 -9 8 -7 2 -20; row pillar 6 -10 10.6 -4 2 0 1.6; row pillar -10 6 -4 10.6 2 0 1.6; long_table 10 2 -90; row stump 8 1 8 3 2 0 0.8; row candle_wall -11.4 -2 -11.4 2 2 90; barrel 3 11; barrel 4.4 10.6; lantern -3 -9', { core: 2.8, quiet: G.dirt }),
  // Sechzig Kerzen. Ysolde hat zu jeder den Namen gefunden.
  names: spot('Die Kammer der sechzig Namen', niches(13, 6), 'rect tile 0 0 9 9; disc stone 0 0 6; ring wood 0 0 6 7.4; disc moss -8 0 3; disc moss 0 -8 3', '*candle_wall -7 -7 45 1.9; row candle_wall 3 -12 -3 -12 2 0 1.3; row candle_wall -12 3 -12 -3 2 90 1.3; row candle_wall 12 -3 12 3 2 -90 1.3; row chalk_wall 6 -8 8 -6 1 -45 1.4; row candles 5 -5 7 0 3; row candles -5 5 0 7 3; statue 8 7 -135 1.5; garden_bench -7 6 130; urn 4 -9 0 1.3', { quiet: G.moss }),
  // Noch eine Elle, dann wären sie im Kirschgarten gewesen
  through: spot('Der letzte Durchstich', round(13, 1.8), 'disc dirt 0 0 11; disc grass -5 -5 4.4; disc stone 3 3 5; disc moss -4 -4 2.6', '*tree_twisted -6.4 -6.4 45 1.8; row roots -2 -9 3 -9 2 0 1.9; row roots -9 -2 -9 3 2 0 1.9; row dug_earth 6 -9 10 -5 2 -45 1.5; row dug_earth -8 7 -4 10 2 130 1.5; row weapon_rack 5 -6 8 -3 2 -45; ore_cart 10 3 -105; prop_beam 1 -10.6 0 1.5; prop_beam -10.6 1 90 1.5; flower_bed -3.4 -6.6 30; skull_pile 5 8; lantern -6 -3', { quiet: G.moss }),
};
export const TREASURE: Record<string, CellarRoom> = {
  clerk: spot('Truhe des Ratsschreibers', facing(8.6, 8.4, 6.2), 'rect tile 0 0 8 8; rect wood 5 -5 3 3', '*archive_shelf -5 -5 45 1.2; drafting_table 5 -6 -30; row book_pile -7 2 -6 5 2 90; row stump 6 -3 7 -2 1 0 0.8; candles 3 -7; urn 7 3'),
  bride: spot('Brautkammer mit dem Hochzeitswein', box(8.6, 8, 1.4), 'rect wood 0 0 8 8; disc tile -3 -3 3; disc moss 5 5 2', '*cask -5 -5 45 1.1; ~bunting 3 -7 0; blind_mirror 6 -5 -50 1.1; row flower_bed -7 2 -6 5 2 110 0.8; candles 2 -7; fur_rug 1 -1 40; barrel 7 -1'),
  smith: spot('Verschüttete Goldschmiede', round(8.6, 1), 'disc stone 0 0 8; disc dirt 5 -4 3.4; disc ash -4 -4 2.6', '*cold_forge -5 -5 45 1.1; rock_large 6 -4 0 1.1; row rubble 3 -6 7 -1 2 0 1.2; anvil -6 3 60; crate 2 7 10; candles -2 -7'),
  board: spot('Das Loch unter der Diele', box(8.4, 8.4, 2), 'rect wood 0 0 8 8; disc dirt 4 -4 2.8; disc #void 5 -5 1.2', '*bunk -5 -5 45 1.3; dug_earth 6 -2 -80; log 2 -6 10 0.7; table -7 3 90; sacks 5 6; candles -2 -7'),
};
export const SHRINE: Record<string, CellarRoom> = {
  pray: spot('Betkeller', facing(8.8, 8.8, 6.6), 'rect tile 0 0 8 8; line wood 1.4 0 0 -6 -6; disc stone 0 0 2.4', '*statue -5.4 -5.4 45 1.5; row candle_wall 3 -8 6 -7 2 -10; row garden_bench -7 3 -5 6 2 130; row garden_bench 6 -2 7 1 1 -80; candles -3 -6'),
  saints: spot('Nische der Schutzheiligen', plus(round(7.4, 0.8), at(round(4), 5, -5), at(round(4), -5, 5)), 'disc stone 0 0 9; disc moss 0 0 4', '*statue -5 -5 45 1.4; statue 7 -6 -45 1.2; statue -6 7 135 1.2; row candles 5 -4 6 -3 2; candles -4 5; roots 1 -7 0 1.4; urn 7 2'),
  crates: spot('Der Altar aus Kisten', box(8.4, 8), 'rect dirt 0 0 8 8; rect wood -4 -4 3 4 45', '*candle_wall -5 -5 45 1.4; row crate -7 -1.6 -6 1.6 2 0 0.9; crate -1.6 -7 45 0.9; row candles -4 -3 -3 -4 1; sacks 7 0 -80; banner_torn -7 5 90 1.2; stump 4 5'),
};
export const EVENT: Record<string, CellarRoom> = {
  cold: spot('Kammer am kalten Herd', facing(8.8, 8.6, 6.4), 'rect wood 0 0 8 8; rect tile -3 -3 2.4 4 45', '*hearth -5 -5 45 1.3; table 6 -5 -40; row stump 4 -4 6 -2 2 0 0.8; bookshelf -7.6 3 90 0.9; fur_rug -2 -2 45; barrel 7 2'),
  blind: spot('Blinder Stollen', plus(round(7.6, 1.2), at(round(4), -6, -6)), 'disc dirt 0 0 10; disc stone 2 2 3.4', '*rock_large -6.4 -6.4 0 1.5; prop_beam 3 -7 0 1.3; prop_beam -7 3 90 1.3; dug_earth 6 -5 -40 1.1; ore_cart 7 1 -100; weapon_rack 1 7 180; lantern -2 -7'),
  doors: spot('Kellerflur mit sechs Türen', box(9, 7.4), 'rect stone 0 0 9 7; rect path 0 0 9 1.8', '*cellar_door -5 -6 20 1.1; cellar_door 1 -7 0 0.9; cellar_door 6 -7 0 0.9; cellar_door -8.4 1 90 0.9; row urn 3.4 -5.6 3.4 -4 1; barrel 8 -3; sacks -6 5; candles -2 -6'),
  teller: spot('Die Stube des Erzählers', round(8.8), 'disc wood 0 0 8; disc tile 0 0 3; ring stone 0 0 3 4.4', '*bookshelf -5.4 -5.4 45 1.2; garden_bench 5 -5 -45; row stump 3 -6 6 -2 3 0 0.8; row stump -6 3 -2 6 3 0 0.8; child_bed -7 5 120; brass_lamp -2 -7; fur_rug -3 -3 45'),
  wash: spot('Das warme Becken', facing(8.8, 8.8, 6.6), 'rect tile 0 0 8 8; disc shallow 4 4 2.6', '*bath_stove -5 -5 45 1.4; bath_tub:0 5 -6 -30; bath_tub:1 7 -3 -70; cloth_line -6 4 110; barrel 2 -7; candles -7 0'),
  tooth: spot('Beim Bader im Hinterkeller', box(8.6, 8, 1.2), 'rect stone 0 0 8 8; rect wood 0 0 3 8; disc corrupted 5 4 1.8', '*blind_mirror -5 -5 45 1.4; bunk 5 -6 0; table 7 -2 -80; row urn -7 2 -7 5 3; candles 2 -7; bones 5 4'),
};
export const MERCHANT: Record<string, CellarRoom> = {
  swap: spot('Tauschkeller', box(8.8, 8.4, 1.6), 'rect wood 0 0 8 8; rect tile -4 -4 2 5 45', '*sail_tent -5.2 -5.2 45 1; row crate 4 -7 7 -5 2 -20; row sacks -7 2 -7 5 2 90; barrel 7 -1; lantern -1 -7; weapon_rack 7 3 -90'),
  roots: spot('Der letzte Rübenmarkt', round(8.8, 0.6), 'disc dirt 0 0 8; disc field 4 -4 3; disc stone 0 0 3', '*cart -5 -5 45 1.2; row table 5 -6 7.4 -2.6 2 -45; row urn -7 3 -5 6 2; sacks 6 3; row barrel -2 7 1 7 2; lantern 1 -7; hen 5 5'),
  rags: spot('Lumpenlager der Anna Wirtz', facing(8.8, 8.4, 6.4), 'rect wood 0 0 8 8; disc moss 0 0 3', '*loom -5 -5 45 1.2; cloth_line 4 -7 0; ~laundry 4 -5 0; row sacks 6 -2 7 2 2 -80; row crate -7 3 -5 6 2 20; candles -1 -7'),
};
export const PUZZLE: Record<string, CellarRoom> = {
  pipes: spot('Kammer der Klopfrohre', box(8, 8, 4.7), 'rect tile 0 0 8 8; ring stone 0 0 6.2 8', '*pipes -5.4 -5.4 45 1.4; pipes 5 -6 -30; chalk_wall -7 1 90; statue_broken 6 5 -135 1.2; candles 1 -7'),
  board: spot('Das Spielbrett der Kinder', box(8, 8, 4.7), 'check wood 0 0 7 7 2; ring stone 0 0 6.6 9', '*chalk_wall -5.4 -5.4 45 1.4; child_bed 6 -5 -45; easel -7 2 90; row urn 5 5 6 4 2 0 0.8; brass_lamp 1 -7'),
  clock: spot('Die Uhr ohne Zeiger', box(8, 8, 4.7), 'rect stone 0 0 8 8; ring tile 0 0 4.4 6', '*gearwork -5.4 -5.4 45 1.4; gearwork 6 -5 -50 0.9; bell_rope 2 -7 0; crate -7 2 90; pillar 6 5 0 1.2'),
};
export const SECRET: Record<string, CellarRoom> = {
  hoard: spot('Der verschwiegene Vorrat', box(6.4, 6, 1), 'rect wood 0 0 6 6; disc stone 0 0 2', '*bookshelf -3.6 -3.6 45 1; row barrel 4 -4 5 -1 3; row sacks -5 1 -5 3 2 90; candles 1 -5'),
  reading: spot('Die Lesehöhle', round(6.4, 0.8), 'disc dirt 0 0 6; disc wood 0 0 3.4', '*archive_shelf -3.6 -3.6 45 1; row book_pile 3 -4 5 -1 2; fur_rug 0 0 30; brass_lamp -5 1; roots 4 3 0 1.4'),
};
export const CAMP: Record<string, CellarRoom> = {
  hearth: spot('Feuerstelle der Gräber', round(8.8, 1), 'disc dirt 0 0 8; ring stone 0 0 4 5.4', '*prop_beam -5.6 -5.6 45 1.5; ore_cart 6 -4 -50; weapon_rack 3 -7 -10; row dug_earth -7 3 -5 6 2 120; barrel 7 1; lantern -2 -7'),
  shaft: spot('Unter dem Luftschacht', facing(9, 8.8, 6.8), 'rect stone 0 0 8 8; disc moss 0 0 4; disc grass 4 -4 2.4', '*chimney -5.6 -5.6 45 0.9; roots 5 -6 0 1.6; bunk 7 -2 -80; bunk -7 3 90; fur_rug -4 5 30; urn 2 -7; lantern 6 4'),
};
export const START: Record<string, CellarRoom> = {
  coal: spot('Die Kohlenrutsche', round(10.4, 0.8), 'disc stone 0 0 10; disc ash -4 -4 4.4; line wood 1.6 -7 -7 0 0', '*coal_heap -6.4 -6.4 45 1.2; cart 6 -7 -40; weapon_rack 8 -3 -70; row crate -9 2 -8 5 2 20; prop_beam 1 -9 5 1.3; torch -2 -8; lantern 8 4'),
  trap: spot('Die Falltür im Hinterhof', facing(10, 10, 7.8), 'rect wood 0 0 10 3; rect stone 0 0 3 10; disc dirt 6 6 3', '*trapdoor -4.8 -4.8 45 1.3; row barrel 4 -9 8 -8 3; laundry -9 4 90; chalk_wall 9 -4 -80; row urn -7 8 -4 9 2; lantern -2 -9; crate 8 7'),
  chapel: spot('Der Weg hinter dem Beichtstuhl', round(10.4), 'disc tile 0 0 8; line wood 1.4 -7 -7 0 0; ring stone 0 0 8 10.4', '*arch -5.4 -5.4 45 1.05; candle_wall 3 -9 0; candle_wall -9 3 90; garden_bench 8 -4 -60; garden_bench -4 8 150; statue 9 3 -100 1.2; torch -2 -8'),
};
