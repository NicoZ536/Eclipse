/** Räume der fünf Schritte des Nebelmeers und der Fahrt zu Runa. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/mistsea. */
import { exact } from '../../../../core/exact';
import { G, SOLID, blob, bowl, court, flats, ridge, shore, spot, square, type RoomCtx, type SeaLook } from './mistsea_kit';

const deck = (x: RoomCtx) => { x.mid().paint(x.room.r * 0.92, G.wood, 0.4); x.mid().paint(3, G.tile, 0.2); };

const grey: SeaLook['crumbs'] = [[['shells', 'kelp', 'rock'], 0.2, [0.4, 0.8], [G.dirt, G.stone, G.shallow]]];
export const STORY: Record<string, SeaLook> = {
  // ------------------------------------------------------------ Lichter im Nebel: kahle Schären, auf jeder ein Boot, am Ende das bewohnte Dorf
  sea_pilot: {
    isle: 'holm', base: SOLID.water, floor: G.stone, way: { half: 3, ground: G.stone }, courses: [{ loot: 2 }, { rocks: 8, loot: 1 }, { rocks: 6.4, loot: 1 }, { rocks: 9, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 5, 2); shore(c, p, 'AC', SOLID.cliff, 1.2); shore(c, p, 'E', SOLID.ruin, 1.2); shore(c, p, 'X', SOLID.forest, 2.4); },
    shape: { S: blob(1.2), A: blob(2), C: blob(1.4, 1.1, 0.9), E: blob(1.6), X: blob(1.4) },
    rooms: {
      // Hier endet die Küste. Koffer, die niemand abgeholt hat
      S: spot('Der letzte Steg der Küste', 'W 0 0 9 5|Bo 8.4 -1 2.7 2.7|E -7 5 3 2', '@cargo -5 5.4|lantern -3 4|lantern 4 4.6|mooring 5 1.6|~buoy 8.4 -1|@fish 4 7|reeds -9 1|garden_bench -7 1 .8'),
      A: spot('Die Möwenschäre', 'Do 0 0 7 5|So 7 -2 3 3|So -7.4 2 2.6 2.4', 'sea_stack -5 6.4 0 1.5|sea_stack 6 6 0 1.1|boat 7 -1.6 .6|bones -3 4|bones 4 3|driftwood -7.4 -2 .6|@cargo 2 7.4|kelp -7.4 2', [0, 5]),
      C: spot('Die lange Sandbank', 'Ho 0 0 10 8|So -7 0 3.4 3|So 6 -4 4 2.4', 'mast 3.6 6.4 .1 1.2|@wreck -5.4 5.6|driftwood 7.4 1 .6|shells -7 0 0 1.4|barrel 6 4|barrel 7 3.4|kelp 6 -4', [0, 5.4]),
      E: spot('Die Klippe der drei Laternen', 'To 0 0 6 5|Bo -8 -1 2.8 3|Eo 7 -2 3 3', 'sea_stack -4 7.4 0 1.6|lantern -2 4.6|lantern 2.4 5.4|lantern 6 3.4|@camp 6.4 6|rune_stone -7 3.6 .3|~kelp -8 -1', [.4, 6.4]),
      // Das erste bewohnte Dorf seit hundert Jahren, und überall brennt Licht
      X: spot('Der Hafen von Heringsholm', 'Wo 0 0 9 7|B 8.8 -2 3 3.4|D -7 5 3 2', '~stilt_hut -4 8.6 0 1|~stilt_hut 5 8.6 0 .9|@fish -8 3.4|lamp_line 0 5.6|~boat 8.8 -2 .2 1.1|mooring 5.4 .4|mooring 5.4 -3.4|table 6 4 -.4|@cargo -7 -2|fish_rack 8 4 -.5'),
    },
    rims: [[SOLID.cliff, ['rock', 'kelp'], 0.2], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: grey,
  },
  // ------------------------------------------------------------ Der Netzmeister: ein Dorf auf Pfählen, überall hängen Netze, die Wege sind Stege über dem Watt
  sea_net: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.wood, rough: 0.1, trail: G.wood },
    land(c, p) { ridge(c, SOLID.forest, 1.6, [30, 96, 16], [88, 88, 15], [112, 48, 9]); shore(c, p, 'BC', SOLID.forest, 2); shore(c, p, 'K', SOLID.cliff, 2); },
    shape: { S: square(1, 1, 0.2), A: blob(1.4), B: blob(1.2), C: court(1, 1, 0.3), D: blob(1.6), E: square(1, 1, 0.3) },
    rooms: {
      S: spot('Der Steg mit den Willkommenslaternen', 'W 0 0 12 12|B 8 0 2.7 3.4', 'lantern -4 4.4|lantern 4 4.4|bunting 0 6.6|@cargo -6 3|~boat 8 0 .15 1.1|mooring 4.8 2|mooring 4.8 -2|nets -7 -1 .8|barrel -5.4 6'),
      // Reusen über Reusen, seit Jahren ist keine mehr ausgelegt worden
      A: spot('Der Platz der leeren Reusen', 'Do 0 0 7 5|So 6.6 -3 4 2.6|W -5 6 4 2|Bc 0 2.1 3.4 3', '~boat_wreck 0 2.1 .4 1.4|~stilt_hut -4 8 0 .95|@fish 5 6.4|net_rack -7.4 2 .7 1.1|buoy -6 -1 0 .8|nets 7.6 2 -.7|kelp 7 -3', [0, 4.8]),
      B: spot('Die Gasse der Räucheröfen', 'Po 0 0 5 4|D -5 5.6 3 1.8|D 5 5.6 3 1.8', 'smoke_hut -5 6.6 .1 .95|smoke_hut 5 6.6 -.1 .95|fish_rack -1.6 6 0|fish_rack 1.8 6.2 0|firewood -7 2.4 .7|firewood 7 2.4 -.7|barrel -5.6 0'),
      K: spot('Ein Tisch für zwei Söhne', 'Wo 0 0 5 4', 'table 0 4.6|stump -1.6 4|stump 1.6 4|candles 0 6|candles -3 5|candles 3 5|anchor -5.4 1 .4|shells 5 1'),
      // Stand neben Stand, und unter den Brettern hört man das Meer
      C: spot('Der Fischmarkt auf Pfählen', 'W 0 0 14 14|B -8.6 -1 2.8 3', '~stilt_hut 0 9.6 0 1|@camp -5 6|table 3.4 6 -.1|fish_rack 6 5.4 -.2|table 8 3 -.6|fish_rack 8.4 .4 -.8|barrel 6.4 2|~boat -8.6 -1 .2|laundry -8 3.4 .7|lamp_line 1 4.6|@cargo 7 -4', [-1, 4.6]),
      D: spot('Die Netze quer im Hafen', 'Wo 0 0 4 3.4|B 8 0 2.7 3|Bc 0 0 3.2 3', '~mast 0 0 .1 1.5|net_rack -5 5.6 .3 1.4|net_rack 0 7 0 1.4|net_rack 5 5.6 -.3 1.4|~buoy 8 0|mooring -5 -1|mooring 4.6 -2.4|kelp -6 1 0 1.3'),
      // Hundert Netze, damit niemand mehr hinausfährt
      E: spot('Sönkes Netzhof', 'Do 0 0 11 9|Bo -8.6 -2 3 3.4|So 8 -3 3.4 3|W 0 7.6 6 2', 'net_rack -4 7.4 .1 1.6|net_rack 1 8.4 0 1.6|net_rack 6 7.4 -.2 1.6|nets -8.4 3 .6|nets 8.6 2 -.7|@altar -7 6|~boat -8.6 -2 .2 1.1|anchor 7 -3 .4 1.2|~stilt_hut 10 8 -.3 .9|candles -2 5.4', [1.4, 5.4]),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('mooring', side * (half - 0.1), 0); else if (i % 3 === 1 && side > 0) s.put('lantern', half - 0.1, 0); },
    rims: [[SOLID.forest, ['reeds', 'bush', 'fence'], 0.3], [SOLID.water, ['reeds'], 0.12]], crumbs: [[['shells', 'reeds'], 0.2, [0.5, 0.9], [G.grass, G.dirt]]],
    finish(c, p) { flats(c, p, 'CD DE', 1.4); },
  },
  // ------------------------------------------------------------ Die Nebelglocken: zwei Felsen im Wasser, dann hinauf zum Turm
  sea_bells: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.dirt, rough: 1 }, courses: [{ rocks: 7, loot: 1 }, { rocks: 6, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.cliff, 3); shore(c, p, 'AC', SOLID.cliff, 1.4); shore(c, p, 'DEX', SOLID.cliff, 3.4, 2.2); ridge(c, SOLID.cliff, 2.2, [116, 84, 12], [160, 78, 10]); },
    shape: { A: bowl(SOLID.cliff, 1.6), E: bowl(SOLID.cliff, 3), X: blob(2) },
    rooms: {
      S: spot('Der Anleger der Lotsen', 'Wo 0 0 6 4|B 7.6 0 2.7 3', 'bell_frame -4 6 .1|~buoy 7.6 0|lantern 3 5|@cargo -6 2|mooring 4.6 2|rock_large 6 5 0 .8|bell_rope -1 6'),
      A: spot('Der Fels der kleinen Glocken', 'To 0 0 7 5|Bo -8 -1 2.8 3', 'bell_frame -4 6.6 .1|bell_frame 5 6 -.2 .8|bell_frame 8 2 -.5 .7|sea_stack 1 8.4 0 1.3|@reef -7 3|~kelp -8 -1|candles 3 4', [0, 5]),
      // Was oben geläutet wird, summt hier unten in den Kristallen
      C: spot('Die Höhle, die mitklingt', 'Do 0 0 8 6|So -7 -3 3.4 3|Bo 8 0 2.8 3', '@gems -5 6|@gems 6 5.4|rock_large -8.6 1 0 1|~crystal_blue 8 0 1 1.8|coral -7 -3 0 1.6|ship_rib 2 8 .2|crystal_blue 1 6.6 0 1.2', [-.6, 4.8]),
      D: spot('Das Feld der gestrandeten Kiele', 'So 0 -1 9 6|Do 0 0 3 3', 'ship_rib -6 5 .2 1.1|ship_rib -4.4 5.6 .2|ship_rib -2.8 6.2 .2 .9|ship_rib 4 5.6 -.2 1.1|ship_rib 5.6 5 -.2|@wreck 6 0|driftwood -6 -1 .8|barrel -7.4 1'),
      // Der Turm, der alle gerettet hat und nun alle ruft
      E: spot('Gesches Glockenturm', 'To 0 0 11 9|Pr 0 0 7.6 6.4|Vo -10 -2 2.8 3', 'bell_tower -1 10 0 1.2|@bell 7 6.4|bell_frame -8 5 .4|sea_stack 11 2 0 1.2|lantern -4 6|lantern 4 6|@altar 9.6 -1|~chain_pillar -10 2 0 1.1|rune_stone -6 7|bell_rope 3.4 7.6', [0, 6]),
      X: spot('Das Nordtor im Riff', 'Do 0 0 6 5|To 0 6 4 2|Bo 7.6 -1 2.7 3|Bc 0 2.3 3.8 3.2', '~arch_broken 0 2.3 0 1.5|arch_broken 0 7.6 0 1.5|@graves -6 4|~kelp 7.6 -1|@reef 6 4'),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('rock', side * (half + 0.4), 0, i, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half + 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'coral', 'kelp'], 0.24]], crumbs: grey, finish(c, p) { flats(c, p, 'CD', 3.6); },
  },
  // ------------------------------------------------------------ Holz für die Heimfahrt: ein flacher Priel, darin fährt das Boot mit; links und rechts zerlegte Schiffe
  sea_keel: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.8, ground: G.sand, rough: 0.8 },
    land(c, p) { shore(c, p, 'SABCDE', SOLID.ruin, 2.6, 2); shore(c, p, 'X', SOLID.cliff, 2.4); ridge(c, SOLID.ruin, 2, [100, 74, 20], [40, 60, 9]); },
    shape: { A: blob(1.4), C: court(1, 1, 0.4), E: blob(1.8), X: blob(1.4) },
    rooms: {
      S: spot('Der Strand der Sägespäne', 'Do 0 0 6 4|So 7 -1 2.6 3', 'woodpile -4 5.4 .2|woodpile 2 6 -.1|stump -6 2|weapon_rack 5 4 -.4|driftwood 7 -1 .4|@cargo -6 -1'),
      A: spot('Das schiefe Heck der „Guten Hoffnung“', 'Wo 0 0 9 7|S -8 -3 3 2.4', '~ship_stern -2 9.4 .1 1.05|@cargo 6 5.4|mast -9.4 4 .5|chain_link 8.4 0 .4 .8|barrel -5 6|cask 9 2.6 -.5', [2, 4.6]),
      B: spot('Die Gasse der Rippen', 'Do 0 0 5 4', 'ship_rib -6 5 .3 1.2|ship_rib -6.6 2.6 .3 1.1|ship_rib -7 0 .3 1|ship_rib 6 5 -.3 1.2|ship_rib 6.6 2.6 -.3 1.1|ship_rib 7 0 -.3 1|@wreck 0 7|skull_pile 2.6 5'),
      // In der Grube liegt noch der Kiel des Schiffs, das nie fertig wurde
      C: spot('Der Kran über der Kielgrube', 'Do 0 0 9 7|B 7.6 -1 3 3', 'crane 5 5.6 -.4 1.15|~ship_rib 7 -2 .3 .9|~ship_rib 8.6 -1 .3 .9|woodpile -5 6 .2|woodpile -7 4 .4|anchor -7.4 0 .5 1.3|@arms -1 7.6|chain_link -6 -4 .5', [-1.4, 5]),
      D: spot('Der Friedhof der Masten', 'So 6 -3 3.4 2.6|Do 0 0 4 3', 'mast -5 6 .2 1.3|mast 1 7.4 0 1.1|mast 5 5.4 -.2 1.2|driftwood 7 1 .5|sail_tent -7.4 1.4 .7|kelp 6 -3'),
      E: spot('Das Lager der Zimmerleute', 'Do 0 0 8 6|W -5 5.6 3.4 2', '@camp -5 5.8|woodpile 5 6 -.2|woodpile 7 4 -.5|@arms 1.6 7|stump 6 1|stump 7.6 0|anvil -7 1 .5|boat 7 -3 .5|table -7 -2 .6', [.4, 5]),
      X: spot('Harms Abwrackplatz', 'Do 0 0 11 9|S 9 -4 3 3|Wo 0 7 6 2.4|Bc 0 2.5 4.2 3.4', '~ship_rib 0 2.5 0 2|~ship_stern -3 11 .1 1.1|crane 7 6.4 -.4 1.2|woodpile -8 4 .4|woodpile -9 1.4 .7|ship_rib 10 2 -.4 1.1|anchor -8 -4 .4 1.3|weapon_rack -5 7|chain_link 9 -1 .5'),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('driftwood', side * (half + 0.4), 0, i, { inSolid: true, scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('ship_rib', half + 0.6, 0, 0.2, { inSolid: true, scale: 0.8 }); },
    rims: [[SOLID.ruin, ['driftwood', 'rock', 'shells'], 0.22]], crumbs: [[['shells', 'driftwood', 'kelp'], 0.24, [0.4, 0.8], [G.sand, G.shallow]]],
    finish(c, p) { flats(c, p, 'SA AB BC CD DE EX', 2.4); },
  },
  // ------------------------------------------------------------ Das dritte Feuer: aus der Bucht hinauf auf den Berg, oben die alte Feuerstelle
  sea_beacon: {
    isle: 'wrecks', base: SOLID.water, floor: G.dirt, way: { half: 3.2, ground: G.path, rough: 0.8, trail: G.tile },
    land(c, p) { shore(c, p, 'SA', SOLID.forest, 3, 2); shore(c, p, 'BCE', SOLID.cliff, 5, 2.4); ridge(c, SOLID.cliff, 2.2, [70, 96, 24], [54, 56, 12], [100, 66, 14]); },
    shape: { S: blob(1.8), A: blob(1.4), C: bowl(SOLID.cliff, 2.6), E: bowl(SOLID.cliff, 3) },
    rooms: {
      S: spot('Die Bucht unter dem Berg', 'So 7 -1 3.4 3|Eo -5 3 3 2', 'boat 7 -.6 .5 1.1|mooring 4.6 3|@cargo -5 5|driftwood -7 0 .8|lantern 0 6|rock_large 5 6 0 .8'),
      A: spot('Der Stapelplatz am Weg', 'Eo 0 0 7 5|D -5 5.4 3.4 2', '@camp 5 6|woodpile -4 6 .2|woodpile -6.4 5 .3|woodpile -8 2.6 .6|stump -5 2.6|cart 8 1 -.6|@cargo 7 -2', [0, 5]),
      B: spot('Der Wachtstein', 'To 0 0 5 4|Eo 6 -2 3 3|Bc 0 0 3 2.8', '~monolith 0 0 0 1.7|monolith 0 8 0 1.4|rune_stone -4 6 .2|rune_stone 4 6 -.2|garden_bench -6 2 .7|@ruin 6.6 3|candles 0 5.4'),
      K: spot('Das Grab des letzten Feuerwärters', 'Eo 0 0 6 5', '@graves -1 5.4|lantern -4.6 4|firewood 5 3 -.5|flower_bed 1.4 4.4'),
      C: spot('Die Mulde, in der der Nebel schläft', 'Po 0 0 7 5|So -7 -2 3 2.6|Vo 8 -1 2.8 3', 'sea_stack -4 7 0 1.2|@ruin 5 6|woodpile -7.4 3 .5|~chain_pillar 8 3 0 1|reeds -7 -2|@gems 9 4.4', [.4, 5]),
      // Von hier oben sah man früher jedes Schiff
      E: spot('Die Feuerstelle über dem Meer', 'To 0 0 11 9|Pr 0 0 8 6.8|Eo -10 -2 3 3', '~arch_broken 0 10 0 1.5|rune_stone -6 7 .3 1.2|rune_stone 6 7 -.3 1.2|firewood -8 4 .5|firewood -9 2 .7|telescope 8.6 4 -.6|@camp 9 -1|statue -3 9 0 1.4|statue 3 9 0 1.4|garden_bench -9 -2 1', [0, 5]),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('rune_stone', side * (half + 0.4), 0, 0, { inSolid: true, scale: 0.8 }); else if (i % 3 === 1 && side > 0) s.put('lantern', half + 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'bush'], 0.24], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: [[['rock', 'shells'], 0.2, [0.3, 0.6], [G.dirt, G.stone]]],
  },
  // ------------------------------------------------------------ Kapitänin Runa: zwei Wachinseln der Flotte, dann das gestrandete Flaggschiff
  sea_runa: {
    isle: 'watch', base: SOLID.water, floor: G.dirt, way: { half: 3.4, ground: G.wood, rough: 0.2, trail: G.wood }, courses: [{ rocks: 9, loot: 2 }, { rocks: 7, loot: 1 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 3); shore(c, p, 'AB', SOLID.cliff, 1.4); shore(c, p, 'C', SOLID.cliff, 3.4, 2); ridge(c, SOLID.cliff, 2, [36, 66, 10]); },
    shape: { A: blob(1.8), B: square(1, 1, 0.3), X: (c, r) => c.carve((x, z) => { const u = x - r.x, v = z - r.z; return exact.hypot(u, v) - r.r; }, r, r.r + 2, G.wood, 0.3, r.id + 1) },
    rooms: {
      S: spot('Der Steg der drei Feuer', 'W 0 0 8 5|B 7.6 0 2.7 3', 'brazier -4.4 5|brazier 0 6.4|brazier 4.4 5|~boat 7.6 0 .15|mooring 4.6 -2|@cargo -6.4 1'),
      A: spot('Das erste Wachboot', 'Wo 0 0 7 6|Bo 8 -2 2.8 3', '~ship_stern 0 9.4 0 .95|@arms -6 5|banner -4 6.4 0 1.3|banner 4 6.4 0 1.3|@cargo 6 3.4|chain_link -7 0 .5|~buoy 8 -2'),
      // Hängematten, Karten, Würfel: Die Wache ist nie abgelöst worden
      B: spot('Das Quartier der toten Wache', 'W 0 0 14 14|B -8 -1 2.8 3', 'mast 0 8 0 1.3|@beds -5 6|@beds 6 5.6|table 7 1.6 -.5|@arms 7 -2|~chain_pillar -8 2.6 0 1|skull_pile -4 3|barrel 8.6 3.4|lamp_line 1 5'),
      C: spot('Letztes Feuer vor der „Morgenstern“', 'So 6 -3 5 3.4|So -7 -5 4 2.6|Do 0 0 4 3', '@camp -3 6|@graves 4 5.6|anchor 6.6 1 -.4 1.2|driftwood -6 -1 .7|@cargo -7 2'),
      X: { name: 'Deck der „Morgenstern“', shape: deck, dress: (x) => { const r = x.room.r; for (const [a, k] of [[Math.PI + 0.78, 'ship_stern'], [Math.PI - 0.5, 'mast'], [Math.PI + 1.9, 'mast']] as const) x.at(a, r - 1.4).put(k, 0, 0, 0, { tall: true, inSolid: true }); x.rim(22, r - 0.7, (s, i) => { s.put(i % 3 ? 'bridge_rail' : 'lantern', 0, 0, 0, { onLane: false }); }, 0.34); } },
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('bridge_rail', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'driftwood'], 0.22]], crumbs: grey,
  },
};
