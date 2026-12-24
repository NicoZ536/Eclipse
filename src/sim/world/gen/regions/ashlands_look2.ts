/** Abschnitte freier Aufträge in den Aschelanden, Teil 1: Brunnenstraße, Glasschlucht, Feuerfelsen, Erzbahn, Glasbläserdorf, Bauernhof, Urnenberg, Schlund. */
import * as S from '../scenes';
import { A, F, G, SOLID, arch, band, blob, court, fwd, hero, lake, line, posts, rails, room, row, scenes, sdBox, sdCircle, set, type Look, type Scene } from './ashlands_kit';

// Brunnenstraße
const buried = (v: number): Scene => set(null, ['roof_buried', 0, -1.6, v ? 0.4 : -0.3, 0.95, v], ['urn', 2.6, 0.6], ['barrel', -2.7, 0.4]);
const wellhead = set([G.moss, 2.8], ['barrel', -1.9, -0.6], ['barrel', -2.5, 0.2], ['fern', 1.4, -1.2], ['fern', -0.8, -1.8], ['table', 2.4, -0.8, 0.4, 0.8]);
// Glas
const glassWall: Scene = (s) => { s.paint(3.6, G.ember, 1.2, 0, -1.4); for (let i = -3; i <= 3; i++) s.put('obsidian', i * 1.35, -2.4 + Math.abs(i) * 0.35, i * 0.16, { scale: 1.6 - Math.abs(i) * 0.16 }); s.litter(['obsidian'], 4, 2.6, 0, 0.6, { scale: 0.35, collide: 0 }); };
const glassWork = set([G.wood, 3], ['glass_orbs', 0, -1.6, 0, 1, 0], ['glass_orbs', 2.6, -0.8, 0.5, 0.9, 1], ['table', -2.4, -0.8, 0.4, 0.9], ['barrel', -3.2, -2]);
const hut = (turn: number): Scene => (s) => { s.paint(3.4, G.dirt, 0.8, 0, -1); s.put('house_ruin', 0, -2, turn, { scale: 0.85 }); s.put('glass_orbs', 3, 0, 0.3, { variant: 0, scale: 0.85 }); s.put('barrel', -2.9, 0.2); };
// Erzbahn
const siding: Scene = (s) => { s.paint(3.4, G.dirt, 1); for (const k of [-1, 1]) s.put('rail_track', k * 2, -1.4, 1.57, { variant: k < 0 ? 0 : 1, collide: 0 }); s.put('ore_cart', -1.9, -1.4, 1.57, { variant: 0 }); s.put('ore_cart', 1.6, -1, 0.9, { variant: 1 }); s.put('crate', 3.4, 0.2, 0.3); };
const powder = set([G.dirt, 3], ['barrel', -0.9, -1], ['barrel', 0, -1.3], ['barrel', 0.9, -1], ['barrel', -0.4, -0.3], ['crate', 2.2, -1.2, 0.4], ['lantern', -2.2, -1.2]);
// Bauernhof
const plough: Scene = (s) => { s.paint(3.4, G.field, 0.8); s.put('cart', 0, -1.2, 0.5, { variant: 1 }); s.put('fence', -2.8, -2, 0.1); s.put('barrel', 2.2, -1.2); s.put('stump', 2, 0.4); };
const barn: Scene = (s) => { s.paint(4, G.dirt, 1); s.put('house_ruin', 0, -2, 0, { scale: 1.05 }); s.put('cart', 4, -0.6, 1.4); s.put('barrel', -3.6, 0); s.put('crate', -3.8, -1.2, 0.3); };
const furrows = (x: Parameters<typeof fwd>[0]) => { const s = x.mid(fwd(x)), r = x.room.r; for (let i = -5; i <= 5; i++) if (i % 2) for (let k = -4; k <= 4; k++) s.paint(1.15, G.field, 0.2, i * (r / 6), k * (r / 5)); };
// Urnenberg
const urnShelf: Scene = (s) => { s.paint(3.2, G.stone, 0.5, 0, -1); for (const z of [-0.8, -2]) for (let i = -3; i <= 3; i++) s.put('urn', i * 0.95 + (z < -1 ? 0.3 : 0), z, 0, { scale: 1.1 }); s.put('candles', -0.6, 0.2); s.put('candles', 0.8, 0.3); };
const steps = (x: Parameters<typeof fwd>[0]) => posts(x, x.room.r - 0.4, 3.9, (s) => { s.put('pillar', 0, 0, 0, { scale: 0.9 }); s.put('candles', 0, 1.4); });

export const FREE1: Record<string, Look> = {
  // ------------------------------------------------------------ Verschüttete Straße: Dächer ragen aus der Asche
  ash_wells: {
    base: SOLID.ruin, floor: G.ash, route: 'ortho', way: { half: 4, ground: G.ash, rough: 0.8, trail: G.tile },
    land(c, _p, at) { lake(c, at(116, 100), 26, SOLID.cliff, 4); lake(c, at(52, 20), 22, SOLID.cliff, 4); },
    shape: { _: blob(1.2, 1.06, 1), E: court(1, 1, 0.3, 0.3) },
    rooms: {
      S: room('Das Straßenende', (x) => { hero(x, 'roof_buried', 2.3, { variant: 0 }); line(x, 8, 1.2, ['fence', 'rock', null]); }),
      A: room('Brunnen der Färber', (x) => { hero(x, 'roof_buried', 2.3, { variant: 1 }); scenes(x, 3, wellhead, buried(0)); line(x, 9, 1.2, ['urn', null, 'fence']); }),
      B: room('Zwischen den Dächern', (x) => { scenes(x, 2.8, buried(0), buried(1), buried(0)); x.mid().litter(['urn', 'bones'], 4, 7); }),
      K: room('Der Dachboden', (x) => { x.mid().paint(4.6, G.wood, 0.4); hero(x, 'roof_buried', 2.3, { variant: 1 }); scenes(x, 2.2, set(null, ['crate', 0, -1], ['crate', 1.1, -1.3, 0.4], ['barrel', -1.2, -1.2])); }),
      C: room('Brunnen der Gerber', (x) => { hero(x, 'roof_buried', 2.3, { variant: 0, scale: 1.1 }); scenes(x, 3, wellhead, buried(1)); line(x, 9, 1.2, ['fence', null, 'urn', 'rubble']); }),
      D: room('Die verwehte Kreuzung', (x) => { hero(x, 'roof_buried', 2.3, { variant: 1 }); scenes(x, 2.8, S.wreck, buried(0)); line(x, 9, 1.2, ['fence', 'rubble', null]); }),
      E: room('Der Brunnenplatz', (x) => { x.mid().paint(9, G.tile, 0.8); hero(x, 'statue_giant', 2.5, { scale: 0.85, variant: 0 }); for (const v of [0, 1]) hero(x, 'roof_buried', 2.3, { variant: v }); scenes(x, 3, wellhead); line(x, 11, 1.1, ['pillar_broken', 'urn', null, 'lantern']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('roof_buried', side * (half + 2.6), 0, side * 1.57, { inSolid: true, variant: i % 2, scale: 0.9 }); else if (i % 3 === 1) s.put('fence', side * (half - 0.3), 0, 1.57); else s.put('lantern', side * (half - 0.4), 0); },
    rims: [[SOLID.ruin, ['rubble', 'urn', 'fence'], 0.3], [SOLID.cliff, ['rock', 'charred_tree'], 0.4]], crumbs: ['rock', 'rubble', 'bones'],
  },

  // ------------------------------------------------------------ Glasschlucht: eng, schwarz, spitz
  ash_glass: {
    base: SOLID.cliff, floor: G.ember, route: 'straight', way: { half: 2.9, ground: G.ash, rough: 0.5 },
    land(c, _p, at) { lake(c, at(104, 60), 20, SOLID.lava, 3); lake(c, at(20, 128), 14, SOLID.lava, 3); lake(c, at(70, 20), 12, SOLID.lava, 2); },
    shape: { _: court(1.25, 0.72, 0.5, 0.8), C: court(1.1, 0.85, 0.5, 0.8), E: blob(1.8) },
    rooms: {
      S: room('Der Einstieg', (x) => { scenes(x, 2.2, A.obsidianFan); line(x, 8, 1, ['obsidian', 'rock', null], 1.2); }),
      A: room('Die singende Wand', (x) => { hero(x, 'obsidian', 0.7, { scale: 2.6 }); scenes(x, 2.8, glassWall, glassWall); line(x, 10, 1, ['obsidian', null, 'obsidian'], 1.4); }),
      B: room('Der Spalt', (x) => { line(x, 14, 0.9, ['obsidian', 'rock', 'obsidian', null], 1.3); }),
      C: room('Splittergrund', (x) => { hero(x, 'obsidian', 0.7, { scale: 2.6 }); scenes(x, 2.6, glassWall, A.vents); line(x, 12, 1, ['obsidian', 'obsidian', null], 1.2); }),
      D: room('Schwarzer Knick', (x) => { scenes(x, 2, A.obsidianFan); line(x, 12, 0.9, ['obsidian', 'rock', null], 1.4); }),
      E: room('Die Glaswand', (x) => { for (let i = 0; i < 4; i++) hero(x, 'obsidian', 0.7, { scale: 2.8 - i * 0.2 }); scenes(x, 2.8, glassWall, S.battlefield); line(x, 12, 1, ['obsidian', null, 'obsidian', 'rock'], 1.4); }),
    },
    wayside(s, _l, i, side, half) { s.put('obsidian', side * (half + 0.5), 0, 0, { inSolid: true, scale: 0.9 + ((i * 3) % 4) * 0.25 }); },
    rims: [[SOLID.cliff, ['obsidian', 'obsidian', 'rock'], 0.5], [SOLID.lava, ['obsidian'], 0.4]], crumbs: ['obsidian', 'rock'],
  },

  // ------------------------------------------------------------ Feuerfelsen: Brandwald, dann hinaus auf die Felsnase
  ash_signal: {
    base: SOLID.void, floor: G.dirt, way: { half: 4, ground: G.dirt, rough: 1.2, trail: G.path },
    land(c, _p, at) { lake(c, at(96, 26), 44, SOLID.cliff, 4); lake(c, at(134, 40), 34, SOLID.cliff, 4); lake(c, at(38, 34), 34, SOLID.cliff, 4); lake(c, at(26, 66), 18, SOLID.cliff, 3); lake(c, at(56, 98), 17.5, SOLID.cliff, 2); },
    shape: { _: blob(1.8), E: blob(0.7, 1, 1) },
    rooms: {
      S: room('Der Hangweg', (x) => { hero(x, 'charred_tree', 0.7, { scale: 2.2 }); scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['charred_tree', 'stump', null], 1.2); }),
      A: room('Der Holzschlag', (x) => { scenes(x, 3, A.charredGrove, set([G.dirt, 3], ['log', -1, -1.4, 1.5], ['log', 1, -1.8, 1.4], ['stump', 2.6, -0.4], ['cart', -3, -0.6, 0.6])); A.burntWood(x); }),
      K: room('Köhlerplatz', (x) => { hero(x, 'coal_heap', 1.75, { variant: 1 }); scenes(x, 2.4, set(null, ['log', 0, -1, 1.5], ['barrel', 1.8, -0.8])); line(x, 7, 1.1, ['stump', null, 'charred_tree']); }),
      B: room('Verbrannter Hain', (x) => { hero(x, 'charred_tree', 0.7, { scale: 2.4 }); scenes(x, 2.8, A.charredGrove); A.burntWood(x); }),
      C: room('Der Holzstapel', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.85 }); scenes(x, 3, set([G.dirt, 3], ['coal_heap', 0, -1.4, 0, 0.8, 1], ['crate', 2.2, -0.6, 0.4], ['log', -2.4, -0.6, 1.3])); line(x, 9, 1.2, ['stump', 'fence', null]); }),
      E: room('Die Felsnase', (x) => { x.mid().paint(6.4, G.stone, 0.5); line(x, 14, 1.5, ['pillar_broken', 'lantern', null, 'fence']); scenes(x, 3.2, set([G.stone, 2.6], ['banner_torn', 0, -1.4], ['log', -1.6, -0.4, 1.4], ['log', 1.6, -0.4, 1.7])); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('charred_tree', side * (half + 0.8), 0, 0, { scale: 1.2 }); else s.put(i % 4 ? 'stump' : 'lantern', side * (half + 0.3), 0); },
    rims: [[SOLID.cliff, ['charred_tree', 'stump', 'rock'], 0.45], [SOLID.void, ['rock', 'fence'], 0.25]], crumbs: ['rock', 'roots', 'stump'],
  },

  // ------------------------------------------------------------ Erzbahn: ein Gleis von Anfang bis Ende, Halden links und rechts, Viadukt in der Mitte
  ash_pay: {
    base: SOLID.cliff, floor: G.dirt, route: 'straight', way: { half: 4.2, ground: G.dirt, rough: 0.5 },
    land(c, _p, at) { lake(c, at(104, 60), 22, SOLID.void, 2); lake(c, at(126, 88), 24, SOLID.void, 3); lake(c, at(78, 26), 22, SOLID.void, 3); lake(c, at(40, 40), 24, SOLID.ruin, 2); },
    shape: { _: court(1.1, 0.9, 0.35, 0.6), C: (c, r, _x, floor) => c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 2, floor, 0.4, r.id + 1) },
    rooms: {
      S: room('Das Verladegleis', (x) => { scenes(x, 2.4, siding); line(x, 8, 1.2, ['crate', 'rock', null]); }),
      A: room('Die Weiche', (x) => { hero(x, 'crane', 1.4, { variant: 1 }); scenes(x, 3, siding, A.oreStore); line(x, 9, 1, ['chain_pillar', null, 'crate', 'lantern']); }),
      B: room('Das Lohnbüro', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 3, set([G.stone, 3], ['table', 0, -1.4], ['crate', -1.8, -1.6, 0.2], ['crate', 1.9, -1.6, 0.5], ['candles', 1, -0.3]), siding); line(x, 9, 1, ['barrel', null, 'fence']); }),
      C: room('Das Viadukt', (x) => { line(x, 10, 0.7, ['pillar_broken', null, 'chain_pillar', null]); }),
      D: room('Der Sprengplatz', (x) => { scenes(x, 3, powder, A.slagHeap, powder); line(x, 10, 1, ['rock', 'barrel', null]); }),
      X: room('Die Endstation', (x) => { hero(x, 'chimney', 1.6, { variant: 0 }); hero(x, 'crane', 1.4, { variant: 0 }); scenes(x, 3, A.oreStore, S.garrison); line(x, 11, 1.1, ['crate', 'chain_pillar', null, 'ore_cart']); }),
    },
    wayside(s, l, i, side, half) { const void_ = s.c.fill[s.c.idx(s.w(side * (half + 2), 0).x, s.w(side * (half + 2), 0).z)] === SOLID.void; if (void_) { if (i % 2 === 0) s.put('pillar_broken', side * (half + 1), 0, 0, { inSolid: true }); return; } if (l.kind === 'main' && i % 3 === 0) s.put('ore_cart', side * (half + 0.9), 0, side * 0.2, { variant: i % 2 ? 1 : 0 }); else if (i % 3 === 1) s.put('lantern', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'rubble'], 0.4], [SOLID.void, ['rock'], 0.2], [SOLID.ruin, ['crate', 'rubble'], 0.3]], crumbs: ['rock', 'rock', 'rubble'],
    finish(c, p) { const line_ = p.links.filter((l) => l.kind === 'main').flatMap((l) => l.pts); rails(c, line_); },
  },

  // ------------------------------------------------------------ Glasbläserdorf: Hütten um den Platz mit dem großen Ofen
  ash_glaziers: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 3.6, ground: G.path, rough: 0.8, trail: G.stone },
    land(c, _p, at) { lake(c, at(74, 60), 14, SOLID.ruin, 1); lake(c, at(112, 40), 22, SOLID.ruin, 3); lake(c, at(20, 130), 16, SOLID.ruin, 3); lake(c, at(52, 112), 10, SOLID.ruin, 1); },
    shape: { _: blob(1), B: blob(0.8, 1.02, 1.02) },
    rooms: {
      S: room('Der Dorfweg', (x) => { arch(x, 9, 1.2, 'arch_broken'); scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['fence', 'fence', null, 'lantern']); }),
      A: room('Die Lehmgrube', (x) => { x.mid().paint(4.6, G.shallow, 1.4); scenes(x, 3, hut(0.3), glassWork, S.cages); line(x, 9, 1.2, ['fence', null, 'barrel']); }),
      B: room('Platz am Kuppelofen', (x) => { x.mid(Math.PI / 4).put('glass_kiln', 0, 0, 0, { scale: 1.45, variant: 0 }); x.mid().paint(9, G.tile, 0.6); scenes(x, 3.2, hut(0), glassWork, hut(0.2), glassWork); line(x, 14, 1.2, ['lantern', 'fence', null, 'glass_orbs']); }, { core: 3.6 }),
      K: room('Das Sandlager', (x) => { scenes(x, 2.4, set(null, ['barrel', 0, -1], ['barrel', 1, -1.2], ['crate', -1.2, -1.1])); line(x, 7, 1.1, ['crate', null, 'barrel']); }),
      C: room('Die Schleiferei', (x) => { scenes(x, 3, hut(-0.3), glassWork, glassWork); line(x, 9, 1.2, ['fence', null, 'lantern']); }),
      D: room('Der Trockenhof', (x) => { scenes(x, 3, glassWork, glassWork, hut(0)); line(x, 11, 1.1, ['glass_orbs', null, 'fence']); }),
      X: room('Hinter dem Dorf', (x) => { hero(x, 'chimney', 1.6, { variant: 1 }); scenes(x, 3, S.deadCamp, A.charredGrove); line(x, 9, 1.2, ['fence', 'charred_tree', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('fence', side * (half + 0.6), 0, 1.57); else s.put(i % 4 ? 'lantern' : 'barrel', side * (half + 0.3), 0); },
    rims: [[SOLID.cliff, ['rock', 'charred_tree', 'bush'], 0.4], [SOLID.ruin, ['fence', 'crate', 'barrel'], 0.3]], crumbs: ['rock', 'bush'],
  },

  // ------------------------------------------------------------ Bauernhof: weite Felder mit Furchen, Zäune, zuletzt der Schornstein
  ash_siblings: {
    base: SOLID.cliff, floor: G.dirt, route: 'straight', way: { half: 4.4, ground: G.dirt, rough: 0.6, trail: G.path },
    land(c, _p, at) { lake(c, at(20, 64), 20, SOLID.forest, 3); lake(c, at(104, 108), 26, SOLID.forest, 4); lake(c, at(60, 50), 9, SOLID.ruin, 1); },
    shape: { _: court(1.05, 0.86, 0.1), S: blob(1.2), X: court(1, 1, 0.3, 0.5) },
    rooms: {
      S: room('Der Feldweg', (x) => { scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['fence', 'fence', null]); }),
      A: room('Das Stoppelfeld', (x) => { furrows(x); scenes(x, 3, plough, S.cages); line(x, 18, 0.8, ['fence', 'fence', 'fence', null]); }),
      B: room('Der verkohlte Obstgarten', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) for (const i of [-2, -1, 0, 1, 2]) for (const q of [6.4, 10]) s.put('charred_tree', k * q, i * 4.4, 0, { scale: 1.15 }); line(x, 12, 0.8, ['fence', null]); }),
      C: room('Die Scheune', (x) => { scenes(x, 3.2, barn, plough); line(x, 12, 0.8, ['fence', 'fence', 'barrel', null]); }),
      D: room('Der Rübenacker', (x) => { furrows(x); scenes(x, 3, plough, S.graves); line(x, 18, 0.8, ['fence', 'fence', null]); }),
      X: room('Das Wohnhaus', (x) => { const h = hero(x, 'chimney', 1.6, { variant: 0, scale: 0.85 }); if (h) { h.put('rubble', -2.4, 0.4); h.put('wall_ruin', 3.2, 0, 0.1); } scenes(x, 3, set([G.wood, 3], ['table', 0, -1.2, 0.2], ['crate', 1.9, -1.6, 0.4], ['urn', -1.6, -1.2], ['fence', -3.4, -0.4, 1.4]), S.well); line(x, 11, 1, ['fence', 'wall_ruin', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('fence', side * (half + 0.4), 0, 1.57); else if (i % 4 === 1) s.put('stump', side * (half + 0.6), 0); },
    rims: [[SOLID.cliff, ['bush', 'rock', 'charred_tree'], 0.35], [SOLID.forest, ['stump', 'bush', 'charred_tree'], 0.35]], crumbs: ['bush', 'rock', 'fern'],
  },

  // ------------------------------------------------------------ Urnenberg: drei lange Terrassen, Treppen an den Enden, oben die Kapelle
  ash_blessing: {
    base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.2, ground: G.tile, rough: 0.2 },
    land(c, p, at) { lake(c, at(20, 80), 18, SOLID.void, 3); lake(c, at(108, 100), 18, SOLID.void, 3); lake(c, at(20, 40), 14, SOLID.void, 3); band(c, p, SOLID.cliff, 5); },
    shape: { _: (c, r, x, floor) => { const a = at45(x), box = sdBox(r.x, r.z, r.r * 1.3, r.r * 0.72, a, 3); c.tint(sdBox(r.x, r.z, r.r * 1.3 + 2, r.r * 0.72 + 2, a, 3), r, r.r * 2.2, SOLID.ruin); c.carve(box, r, r.r * 2, floor, 0.3, r.id + 1); }, S: blob(1.2), X: blob(0.5, 1, 1) },
    rooms: {
      S: room('Der Fuß des Berges', (x) => { arch(x, 9, 1.4); scenes(x, 2.4, urnShelf); line(x, 8, 1.2, ['rock', 'candles', null]); }),
      A: room('Untere Terrasse', (x) => { scenes(x, 2.6, urnShelf, S.graves, urnShelf); line(x, 12, 1, ['urn', 'gravestone', null, 'urn']); steps(x); }),
      B: room('Die erste Treppe', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.4, urnShelf); line(x, 8, 1, ['pillar_broken', 'urn', null]); steps(x); }),
      C: room('Mittlere Terrasse', (x) => { hero(x, 'obelisk', 0.9, { scale: 1.2 }); scenes(x, 2.6, S.crypt, urnShelf); line(x, 12, 1, ['gravestone', 'urn', null]); steps(x); }),
      D: room('Obere Terrasse', (x) => { scenes(x, 2.6, S.ashGraves, urnShelf, S.crypt); line(x, 12, 1, ['urn', 'candles', 'pillar', null]); steps(x); }),
      X: room('Die Bergkapelle', (x) => { x.mid().paint(8, G.tile, 0.3); hero(x, 'gatehouse', 2.2, { scale: 0.85 }); scenes(x, 2.8, set([G.tile, 3], ['altar', 0, -1.4], ['candles', -1.4, -0.8], ['candles', 1.4, -0.8], ['urn', -2.4, -1.4], ['urn', 2.4, -1.4])); line(x, 12, 1.1, ['pillar', 'urn', null, 'candles']); }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'candles' : 'urn', side * (half - 0.2), 0, 0, { scale: 1.1 }); },
    rims: [[SOLID.cliff, ['rock', 'urn', 'rock_large'], 0.3], [SOLID.ruin, ['urn', 'rubble'], 0.3]], crumbs: ['rock', 'candles'],
  },

  // ------------------------------------------------------------ Schlund: enger Ring um das große Loch
  ash_dark: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.6, ground: G.ash, rough: 1, trail: G.corrupted },
    land(c, _p, at) { lake(c, at(70, 60), 19, SOLID.void, 2); lake(c, at(96, 58), 20, SOLID.void, 2); for (const [x, z] of [[14, 14], [146, 12], [12, 106], [148, 102]] as const) lake(c, at(x, z), 13, SOLID.void, 3); },
    shape: { _: blob(1.6, 1, 1) },
    rooms: {
      S: room('Der sichere Rand', (x) => { x.mid().paint(4, G.stone, 0.6); scenes(x, 2.4, S.deadCamp); line(x, 8, 1.2, ['lantern', 'rock', null]); }),
      A: room('Riss am Knochenfeld', (x) => { x.mid().paint(6.5, G.corrupted, 1.8); hero(x, 'giant_ribs', 1, { scale: 1.5, turn: 1.57 }); scenes(x, 2.8, S.battlefield); line(x, 9, 1.1, ['rock', 'crystal_violet', null]); }),
      B: room('Geneigter Fels', (x) => { hero(x, 'monolith', 1.1, { scale: 1.3 }); scenes(x, 2.4, S.ritual); line(x, 9, 1.1, ['obsidian', 'rock', null]); }),
      C: room('Riss im Steinkreis', (x) => { x.mid().paint(6.5, G.corrupted, 1.8); x.rim(9, x.room.r - 2.4, (s) => s.put('rune_stone', 0, 0, 0, { scale: 1.2 })); hero(x, 'monolith', 1.1, { scale: 1.4 }); }),
      D: room('Abgebrochene Straße', (x) => { x.mid().paint(4, G.tile, 1.4); scenes(x, 2.4, F.breach, S.wreck); line(x, 9, 1.1, ['pillar_broken', null, 'rubble']); }),
      E: room('Riss am Abgrund', (x) => { x.mid().paint(7, G.corrupted, 1.8); hero(x, 'eclipse_shard', 0.7, { scale: 1.8 }); scenes(x, 2.6, S.chainedMonolith); line(x, 10, 1.1, ['crystal_violet', 'obsidian', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('crystal_violet', side * (half + 0.5), 0, 0, { scale: 0.8 }); else if (i % 3 === 1) s.put('obsidian', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'obsidian', 'rock_large'], 0.4], [SOLID.void, ['rock', 'obsidian'], 0.3]], crumbs: ['rock', 'bones'],
  },
};
/** Terrassen liegen quer zum Blick */
function at45(x: Parameters<typeof fwd>[0]): number { return x.plan.byKey.D!.z < x.plan.byKey.A!.z && Math.abs(x.plan.byKey.X!.z - x.plan.start.z) > Math.abs(x.plan.byKey.X!.x - x.plan.start.x) ? 0 : Math.PI / 2; }

