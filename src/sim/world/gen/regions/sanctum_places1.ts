/** Versunkenes Heiligtum, Geschichte: Schleusentreppe, große Treppe, Säulensaal, Kreuzgang, Glockenturm im See, Allee der Stimmen. */
import { exact } from '../../../../core/exact';
import { sdBox, sdCircle, sdEllipse } from '../canvas';
import type { RoomCtx, Stage } from '../stage';
import type { RoomModule } from './types';
import { CAM, F, G, basin, between, bits, disc, off, pane, view, fillAll, hall, hem, join, lay, line, linkOf, mass, minus, moat, mossy, oct, oval, rect, round, row, steps, wreath, yonder, type Bit, type Place } from './sanctum_own';

const Q = Math.PI / 4, HALF = Math.PI / 2;
const wall = (w = 2.6, gaps = 0.2) => ({ fill: F.wall, w, gaps });
/** Joren sitzt auf einem angeschwemmten Balken und blickt in die Kamera */
const joren = (x: RoomCtx, dx: number, dz: number) => { const px = x.room.x + dx, pz = x.room.z + dz; x.c.prop('log', px - 0.18, pz - 0.18, { rot: CAM, scale: 0.7, variant: 0, collide: 0, onLane: true }); x.c.thing('npc', px, pz, { rot: CAM, radius: 0.5, roomId: x.room.id, data: { npc: 'joren' } }); };

// ---------------------------------------------------------------- Die Schleusentreppe: Kammer über Kammer steil den Hang hinauf. Jede Kammer hat tiefes Wasser, einen gemauerten Damm und ein eigenes Räderwerk
const chamber = (name: string, hw: number, hd: number, floor: number, o: { mark?: [number, number]; shape?: (x: RoomCtx) => void; list: Bit[]; row?: (x: RoomCtx) => void }) => hall(name, pane(hw, hd), floor, { rim: wall(3, 0.05), rough: 0.08, mark: o.mark && off(...o.mark), shape: o.shape, dress: (x) => { view(x, o.list); o.row?.(x); } });
const sluices: Place = {
  green: 0.25, way: { main: G.stone, inner: G.tile, half: 3.4, side: G.wood, rough: 0 },
  land(c) { fillAll(c, (x, z) => { const across = Math.abs(x - z) * 0.7071, n = c.noise(x, z, 9, 40); return across < 21 ? F.wall : across < 23 ? F.ruin : across < 33 ? F.water : across < 36 + n * 3 ? F.wall : n > 0.5 ? F.cliff : F.ruin; }); },
  rooms: {
    // Der alte Hafen am Fuß der Schleusen: Hier legten die Lastkähne an
    S: hall('Unterwasser der Schleuse', pane(14, 9.5, 0, 0, 3), G.stone, { rim: wall(2, 0.4), rough: 0.08, shape: (x) => { lay(x, pane(2.6, 11), G.tile, 0); basin(x, pane(3.4, 6.6, -10.4, -1), pane(2.6, 5, 11, -3)); }, dress: (x) => { view(x, [['boat', -10.4, 0.6, 0.12, 1.15, { inSolid: true }], ['mooring', -6.4, 2.6], ['mooring', -6.4, -3], ['crane', 8.6, 5.4, -0.5, 1.05], ['crate', 5.8, 6.4, 0.2], ['crate', 6.4, 5.2, -0.3, 0.85], ['barrel', -5, 7], ['barrel', -6.1, 6.6], ['sacks', -7.6, 7.4, 0.3], ['lantern', -3.6, 7.8], ['lantern', 3.6, 7.8], ['anchor', 7.4, 1.4, 0.6], ['chain_pillar', -12.4, 7.4, 0, 1.1], ['buoy', 11.2, -4, 0, 1, { inSolid: true }]]); } }),
    // Rechts liegt ein Kahn gekentert, links steigt das Wasser an die Treppe
    A: chamber('Vorbecken der Schleuse', 14.5, 10.5, G.stone, { shape: (x) => { lay(x, pane(3, 11), G.tile, 0); basin(x, pane(3.6, 5.6, -10.4, 1.4)); lay(x, pane(4.6, 5.6, 10, -0.6), G.shallow, 0); lay(x, pane(3.6, 2, -10.4, -6.6), G.shallow, 0); },
      list: [['boat_wreck', 9.6, 1.4, 0.7, 1.15], ['driftwood', 7, -2.6, 1], ['crate', 12.4, -2.8, 0.4], ['kelp', 11.6, 3], ['chain_pillar', -5.6, 7.6, 0, 1.15], ['chain_pillar', 5.6, 7.6, 0, 1.15], ['gearwork', -9.8, 8.6, 0, 1.15], ['net_rack', 11.6, 6.4, -0.2], ['barrel', -6.2, -1.6], ['barrel', -6, -2.8], ['urn', 6.4, 5.4], ['reeds', -12.4, -6.4], ['reeds', -9, -7.2], ['pillar_broken', -13.2, -4.4]] }),
    // Zwei Räder heben das erste Tor. Davor läuft der Kanal quer durch die Kammer
    B: chamber('Erste Schleusenkammer', 16, 11.5, G.stone, { mark: [9.4, 1.6], shape: (x) => { lay(x, pane(3, 12), G.tile, 0); lay(x, pane(12, 2.6, 0, -0.6), G.tile, 0); basin(x, pane(4.6, 2.3, -9, 5.4), pane(4.6, 2.3, 9.6, 6.2)); lay(x, pane(4.4, 2.2, -10.4, -7), G.shallow, 0); },
      list: [['gearwork', -9, 5.4, 0, 1.4, { inSolid: true }], ['gearwork', 9.6, 6.6, 0, 1.3, { inSolid: true }], ['pipes', -9, 9.7, 0], ['pipes', 9, 9.9, 0], ['chain_pillar', -4.2, 8.4, 0, 1.2], ['chain_pillar', 4.2, 8.4, 0, 1.2], ['chain_link', -9.6, 1.4, 0.4, 0.8], ['crate', -13.4, 2.6, 0.3], ['crate', -13.6, 1.2, -0.2, 0.9], ['barrel', 13.8, -3.4], ['barrel', 13, -4.4], ['blocks', 10.4, -7.6, 0.4], ['lantern', -7, -3.6], ['pillar_broken', 14.2, -8.4], ['reeds', -13, -7.4], ['reeds', -9.4, -7.8]] }),
    // Vier Becken, dazwischen nur Bretter: Wer hier kämpft, kämpft auf dem Steg
    C: chamber('Wehr der Fischer', 13.5, 9, G.wood, { shape: (x) => { basin(x, pane(3.7, 2.7, -9, 5), pane(3.7, 2.7, 9, 5), pane(3.7, 2.4, -9, -5.4), pane(3.7, 2.4, 9, -5.4)); },
      list: [['net_rack', -4.6, 7.4, 0, 1.05], ['net_rack', 4.6, 7.4, 0, 1.05], ['fish_rack', -12, 0.6, 0.6], ['mooring', -4.8, -4], ['mooring', 4.8, 3.6], ['boat', 9, 5, 1.45, 1, { inSolid: true }], ['barrel', 11.6, 1.2], ['barrel', 12.4, 0.2], ['nets', -4.8, 3.2, 0.3], ['buoy', -9.6, 5.4, 0, 1, { inSolid: true }], ['lantern', -12.6, -1.6], ['kelp', -9, -5.4, 0, 1.2, { inSolid: true }], ['kelp', 9.6, -5.2, 0, 1.2, { inSolid: true }]] }),
    // Die Kammer läuft noch voll und leer: überflutete Säulenreihen, in der Mitte die Pegelsäule der Schleusenwärter
    D: chamber('Zweite Schleusenkammer', 16, 11.5, G.shallow, { mark: [9.2, 1.4], shape: (x) => { lay(x, pane(3, 12), G.tile, 0); lay(x, pane(13, 1.8, 0, 7.6), G.tile, 0); },
      list: [['obelisk', -6.6, 7.6, 0, 1.35], ['rune_stone', -9.4, 7.4, 0.2], ['gearwork', 12, 6.6, -0.2, 1.3], ['pipes', 6.4, 7.6, 0], ['chain_link', 12.8, -3.4, 0.5, 0.9], ['pillar', -12.4, 4.6, 0, 1.15], ['pillar_broken', -9.6, 3.4], ['pillar_broken', -8.4, -5.4, 0, 1.1], ['pillar_broken', 8.4, -6.4, 0, 1.1], ['pillar_broken', 13.4, -7], ['anchor', 6.4, 3.8, 0.3], ['lantern', 9, 7.4], ['kelp', -12, -2.4, 0, 1.2], ['coral', -13.4, 0.2], ['reeds', 13.6, 2.6], ['reeds', -9.8, -7.6]] }),
    // Rast über dem Tal: Von hier sieht man das große Tor
    E: chamber('Oberes Wehr', 12.5, 9, G.stone, { shape: (x) => { lay(x, disc(5.4), G.tile, 0.1); basin(x, pane(2.4, 5.4, -10, 0)); },
      list: [['sail_tent', 8.6, 3.6, -0.5], ['bridge_rail', -6.9, 2.6, HALF], ['bridge_rail', -6.9, -2.8, HALF], ['statue', -5.6, 7.4, 0, 1.25], ['statue', 5.6, 7.4, 0, 1.25], ['table', 9.6, -1.8, -0.7], ['sacks', 10.8, 0.6], ['crate', 6.4, 5.4, 0.3], ['brazier', -4.2, 5.6], ['chain_pillar', -10, 7.6, 0, 1.2], ['pillar_broken', 10.6, -6.6], ['weapon_rack', 4.4, -7, 2.6]] }),
    // Das Tor, das alles zurückhält: zwei Riesenräder, Ketten, davor der Überlauf
    F: chamber('Das große Schleusentor', 15.5, 11.5, G.stone, { mark: [8.4, -0.6], shape: (x) => { lay(x, pane(4, 6, 0, -5), G.tile, 0); lay(x, pane(12, 1.6, 0, 1.4), G.tile, 0); basin(x, pane(3.8, 2.4, -7.4, 5.4), pane(3.8, 2.4, 7.4, 5.4)); lay(x, pane(3, 2.6, -11.6, -5), G.shallow, 0); lay(x, pane(3, 2.6, 11.6, -5), G.shallow, 0); },
      list: [['gearwork', -7.4, 5.4, 0, 1.55, { inSolid: true }], ['gearwork', 7.4, 5.4, 0, 1.55, { inSolid: true }], ['chain_pillar', -2.8, 9, 0, 1.5], ['chain_pillar', 2.8, 9, 0, 1.5], ['pipes', 0, 9.2, 0, 1.05], ['chain_pillar', -12.4, 7.4, 0, 1.3], ['chain_pillar', 12.4, 7.4, 0, 1.3], ['statue', -13.4, 0.6, 0.2, 1.2], ['statue', 13.4, 0.6, -0.2, 1.2], ['chain_link', -8.8, -0.8, 0.4], ['blocks', 5, -5.4, -0.3], ['lantern', -3.4, 6.4], ['reeds', -12.8, -5.6], ['reeds', 12.8, -5.8], ['crate', -9, -7.4], ['barrel', 8.4, -7.6]] }),
    G: hall('Hütte des Schleusenwärters', pane(9.5, 7.5), G.wood, { rim: { fill: F.wall, w: 1.6, gaps: 0.3 }, rough: 0.08, shape: (x) => basin(x, pane(3, 2, 6, -5.4)), dress: (x) => view(x, [['stilt_hut', 0.6, 7.4, 0, 0.8], ['fish_rack', 6.6, 4.6, -0.3], ['net_rack', -7.6, 3.4, 0.5], ['boat', 6, -5.4, 1.5, 0.9, { inSolid: true }], ['mooring', 3.2, -3], ['table', 7.4, 0.8, -0.8], ['lantern', -4, 4.6], ['barrel', 8.2, 2.4], ['woodpile', -7.8, -0.6, 1.2]]) }),
  },
  end(c, p) {
    mossy(c);
    // Zwischen den Kammern geht es Stufe um Stufe durch einen Bogen mit Ketten
    for (const [a, b] of [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F']] as const) { const l = linkOf(p, a, b), way = between(c, l), m = way[way.length >> 1] ?? l.pts[l.pts.length >> 1]!; steps(c, way, 3.4, G.stone, G.tile, 1.4); c.prop('arch', m.x, m.z, { rot: CAM, scale: 1.45, onLane: true, inSolid: true }); for (const k of [-1, 1]) c.prop('chain_pillar', m.x + k * 3.5, m.z - k * 3.5, { rot: CAM, scale: 1.2, inSolid: true }); }
    // Wasserfälle und Pfeiler in den Kanälen
    for (const k of [-1, 1]) for (let i = 1; i < 9; i++) { const m = 14 + i * 17, d = k * 20, x = m + d, z = m - d; if (x > 6 && z > 6 && x < c.w - 6 && z < c.h - 6) yonder(c, [[i % 3 ? 'pillar' : 'gearwork', x, z, 0, 1.2], ['coral', x + 2.4, z + 1.4, 0, 1.1, { collide: 0 }], ['reeds', x - 2, z + 2, 0, 1.2]]); }
  },
};

// ---------------------------------------------------------------- Die große Treppe: vier Läufe im Zickzack den Fels hinunter, an jeder Kehre blickt ein König auf die Stufen
const stairHead = (name: string, form: Parameters<typeof hall>[1], mark: [number, number] | undefined, list: Bit[], king?: [number, number, number]) => hall(name, form, G.stone, { rim: { fill: F.wall, w: 2, gaps: 0.35 }, rough: 0.25, mark,
  shape: (x) => lay(x, round(x.room.r * 0.62), G.tile, 0.6), dress: (x) => { if (king) bits(x, [['statue_giant', king[0], king[1], 0, king[2], { inSolid: true }]]); bits(x, list); hem(x, 1, 4.2, ['pillar', 'vines', 'urn', null, 'pillar_broken', 'candles'], { keep: 0.7 }); } });
const brother: Place = {
  green: 0.3, way: { main: G.stone, half: 5, side: G.moss, rough: 0 },
  land(c, p) { fillAll(c, () => F.cliff); for (const l of p.links) if (l.kind === 'main') for (let i = 0; i < l.pts.length; i++) mass(c, sdCircle(l.pts[i]!.x, l.pts[i]!.z, 8), l.pts[i]!, 9, F.wall); mass(c, sdBox(128, 100, 20, 14, 0.2), { x: 128, z: 100 }, 40, F.water, 3); mass(c, sdEllipse(52, 146, 24, 11), { x: 52, z: 146 }, 30, F.water, 3); },
  rooms: {
    S: stairHead('Oberes Treppentor', oct(10), undefined, [['lantern', -4, -7.6], ['lantern', 4.6, -7.4], ['banner_torn', 0, -8.4]]),
    A: stairHead('Erster Absatz', rect(12, 9), undefined, [['statue', -7, -7, 0, 1.2], ['statue_broken', 0, -7.4, 0, 1.1], ['statue', 7, -7, 0, 1.2], ['rubble', 8, 5]]),
    B: stairHead('Kehre des Blinden Königs', join(round(12), rect(8, 6, 0, 0, 5, 0)), [3.4, -5.4], [['coral', 10, -4.6], ['log', 6.8, -8, 1.2, 0.8, { variant: 0 }], ['bones', -6, 6]], [9.6, -9.6, 1.05]),
    C: stairHead('Mittlerer Absatz', rect(12, 9), undefined, [['pillar', -8, -7, 0, 1.2], ['pillar_broken', -3, -7.4], ['pillar', 3, -7.2, 0, 1.2], ['coffin', 8, -6, 0.4], ['skull_pile', 9, 5]]),
    D: stairHead('Kehre der Schlafenden', join(round(12), rect(8, 6, 0, 0, -5, 0)), [-6, -4.4], [['bunk', -10.4, -1, 0.6], ['coffin', -2, -9.6, 0.1], ['coffin', 2.2, -9.4, -0.2], ['candles', 5, -8]], [-8.6, -9.8, 1]),
    E: stairHead('Unterer Absatz', rect(12, 9), undefined, [['altar', 0, -7, 0, 1.1], ['candles', -2.2, -6.6], ['candles', 2.4, -6.4], ['statue_broken', -7.6, -6.8, 0.2], ['statue', 7.6, -6.8, -0.2, 1.2]]),
    F: hall('Fuß der großen Treppe', join(round(14), rect(11, 8, 0, 0, 3, 4)), G.stone, { rim: { fill: F.wall, w: 2.4, gaps: 0.3 }, rough: 0.4, mark: [-3.4, -6.4],
      shape: (x) => { lay(x, oval(10, 6.6, 0.4, 5, 7), G.shallow, 1); lay(x, round(5.6), G.tile); },
      dress: (x) => { joren(x, 5, -2.8); bits(x, [['statue', -9.4, -7.4, 0.2, 1.4], ['statue', 4.4, -11.4, -0.1, 1.4], ['candles', 6.6, -4], ['candles', 3.4, -5, 0, 1, { light: false }], ['boat', 10.4, 5, 1.2], ['driftwood', 8.8, 9, 0.4], ['reeds', 12, 8]]); hem(x, 1, 4, ['pillar', 'vines', null, 'urn', 'reeds'], { keep: 0.7 }); } }),
    G: hall('Kammer der Boten', round(8.5), G.moss, { rim: { fill: F.wall, w: 1.8, gaps: 0.4 }, dress: (x) => { bits(x, [['table', -4.6, -4, 0.4], ['weapon_rack', 1, -6.4], ['lantern', 4.6, -4.6]]); hem(x, 1, 3.6, ['reeds', 'urn', 'vines', 'rubble']); } }),
  },
  end(c, p) {
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F']] as const) {
      const way = between(c, linkOf(p, a, b)); steps(c, way, 5, G.stone, G.tile, 1.3); if (way.length < 3) continue; const u = way[0]!, v = way[way.length - 1]!, rot = exact.atan2(v.x - u.x, v.z - u.z), nx = exact.cos(rot), nz = -exact.sin(rot), back = nx + nz < 0 ? 1 : -1;
      // hinten Geländer mit Laternen, vorn nur niedrige Brocken
      row(c, { x: u.x + nx * 4.7 * back, z: u.z + nz * 4.7 * back }, { x: v.x + nx * 4.7 * back, z: v.z + nz * 4.7 * back }, 3.4, ['pillar_broken', 'lantern', 'pillar', 'candles'], { inSolid: true });
      row(c, { x: u.x - nx * 4.8 * back, z: u.z - nz * 4.8 * back }, { x: v.x - nx * 4.8 * back, z: v.z - nz * 4.8 * back }, 3.4, ['bridge_rail'], { inSolid: true, face: rot + HALF });
    }
  },
};

// ---------------------------------------------------------------- Der Säulensaal: ein Langhaus mit Querschiff, am Ende der Thron in der Apsis
const nave = (x: RoomCtx, half: number, from: number, to: number) => { for (const k of [-1, 1]) line(x, from, k * half, to, k * half, 4.6, ['pillar'], { scale: 1.35 }); };
const priest: Place = {
  green: 0.15, way: { main: G.tile, half: 8, side: G.stone, rough: 0 },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 22, 41) > 0.62 ? F.ruin : F.water)); moat(c, p, 5, F.wall); mass(c, sdBox(146, 116, 17, 30), { x: 146, z: 116 }, 48, F.ruin, 2); },
  rooms: {
    S: hall('Vorplatz des Säulensaals', oct(10), G.stone, { rim: wall(1.6, 0.5), dress: (x) => { bits(x, [['brazier', -5, -6], ['brazier', 5, -6], ['banner', -7.4, -3], ['banner', 7.4, -3]]); hem(x, 1, 5, ['pillar_broken', 'vines', 'rubble']); } }),
    A: hall('Hof der Wachablösung', rect(13, 12), G.stone, { rim: wall(2.4, 0.2), shape: (x) => { lay(x, rect(9, 8), G.moss, 0.8); lay(x, rect(3.4, 12), G.tile, 0.3); }, dress: (x) => { bits(x, [['weapon_rack', -10.8, -4, 0.8], ['weapon_rack', -10.8, 0, 0.8], ['tent', 9, -7.6, -0.2], ['table', 9, 2, 0.5], ['statue', -9.6, -9.6, 0, 1.2], ['crate', 10, 6], ['barrel', 8.6, 7]]); } }),
    E: hall('Vorhalle der Büßer', rect(12, 11), G.stone, { rim: { fill: F.wall, w: 3, gaps: 0.05, all: true }, rough: 0, shape: (x) => { lay(x, rect(8, 7.6), G.tile, 0.1); }, dress: (x) => bits(x, [['statue_giant', 7.4, -10.4, 0, 0.9, { inSolid: true }], ['pillar', -8, -8, 0, 1.35], ['pillar', 0, -8.4, 0, 1.35], ['garden_bench', -5, -7.4], ['garden_bench', 4, -7.2], ['brazier', 10, -4], ['pillar_broken', 8.6, 8], ['urn', 9.8, 3]]) }),
    B: hall('Langhaus, erstes Joch', rect(15, 10.5), G.stone, { rim: { fill: F.wall, w: 3, gaps: 0.04, all: true }, rough: 0, mark: [-5, -7.8], shape: (x) => { lay(x, rect(17, 3), G.tile, 0.2); }, dress: (x) => { nave(x, 6, -14, 12); bits(x, [['statue', 3, -9, 0, 1.3], ['brazier', 7.6, -8.8], ['banner', -11, -9.4], ['banner', 11, -9.4]]); } }),
    C: hall('Vierung der Tempelwache', join(rect(14, 10.5), rect(8, 18)), G.stone, { rim: { fill: F.wall, w: 3, gaps: 0.04, all: true }, rough: 0, mark: [9.4, -7.6], shape: (x) => { for (const k of [-1, 1]) lay(x, rect(5.4, 2, 0, 0, 0, k * 13.6), G.shallow, 0.2); lay(x, rect(12, 8), G.tile, 0.1); lay(x, round(3.4), G.moss, 0.3); }, dress: (x) => { for (const a of [-1, 1]) for (const b of [-1, 1]) bits(x, [['pillar', a * 8, b * 9.6, 0, 1.6], ['chain_pillar', a * 6.4, b * 15, 0, 1.1]]); bits(x, [['brazier', -11, -8.4], ['brazier', -11, 8.4], ['banner', -4.8, -16.6], ['banner', 4.8, -16.6]]); } }),
    D: hall('Apsis des Oberpriesters', join(rect(11, 10.5, 0, 0, 5, 0), round(13.4, -2, 0)), G.stone, { rim: { fill: F.wall, w: 3.4, gaps: 0.03, all: true }, rough: 0, mark: [-9.4, 0], shape: (x) => { lay(x, round(12.6, -2, 0), G.shallow, 0.2); lay(x, round(9.4, -2, 0), G.tile, 0.2); lay(x, rect(13, 6, 0, 0, 5, 0), G.tile, 0.2); },
      dress: (x) => { bits(x, [['statue_giant', -12.4, -4.4, 0.1, 1.05, { inSolid: true }], ['statue', -8.6, -9.4, 0, 1.4], ['statue', -2.4, -12.2, 0, 1.4], ['statue', 4, -9.4, 0, 1.3], ['brazier', -5.4, -10.6], ['brazier', 1, -10.8], ['statue', -10, 8, 0.4, 1.3], ['candles', -7, 6.4], ['statue', 4, 9.4, 0.3, 1.3]]); } }),
    U: hall('Südliche Seitenkapelle', rect(8.5, 7.5, 0, 3), G.stone, { rim: wall(2.4, 0.1), dress: (x) => { bits(x, [['weapon_rack', -6.4, -4.8, 0.6], ['candles', 6, -5]]); hem(x, 1.1, 4.4, ['pillar_broken', 'urn', 'banner_torn']); } }),
    T: hall('Nördliche Seitenkapelle', rect(8.5, 7.5, 0, 3), G.stone, { rim: wall(2.4, 0.1), dress: (x) => { bits(x, [['bookshelf', -4, -5.8, 0], ['bookshelf', 4, -5.8, 0], ['candles', 6.4, -2]]); hem(x, 1.1, 4.4, ['pillar', 'urn', 'vines']); } }),
  },
  end(c, p) {
    // Zwischen den Jochen laufen Säulen und Läufer durch, damit es ein einziger Saal bleibt
    for (const [a, b] of [['B', 'C'], ['C', 'D']] as const) { const way = between(c, linkOf(p, a, b)); if (!way.length) continue; const u = way[0]!, v = way[way.length - 1]!; for (const k of [-1, 1]) row(c, { x: u.x, z: u.z + k * 6 }, { x: v.x, z: v.z + k * 6 }, 4.6, ['pillar'], { scale: 1.35 }); }
    for (const [x, z, d] of [[116, 30, 1], [44, 22, 1], [120, 92, 0]] as const) for (let i = 0; i < 5; i++) yonder(c, [[i % 2 ? 'pillar' : 'pillar_broken', x + i * 4.4 * (d ? 1 : 0.7), z + (i % 2) * 1.4, 0, 1.2]]);
  },
};

// ---------------------------------------------------------------- Der Kreuzgang: drei Seiten eines Hofs mit offenen Bögen, innen der verwilderte Garten mit dem alten Baum
const cell = (name: string, form: Parameters<typeof hall>[1], mark: [number, number] | undefined, list: Bit[], floor: number = G.stone) => hall(name, form, floor, { rim: wall(2.6, 0.06), rough: 0.1, mark, shape: (x) => lay(x, round(x.room.r * 0.56), G.tile, 0.3), dress: (x) => { bits(x, list); hem(x, 1, 5.4, ['vines', 'candles', null, 'urn', 'book_pile'], { keep: 0.6 }); } });
const notebooks: Place = {
  green: 0.4, way: { main: G.tile, half: 4.2, side: G.moss, rough: 0 },
  land(c) { fillAll(c, (x, z) => { const in1 = x > 40 && x < 112 && z > 42, n = c.noise(x, z, 6, 42); return in1 ? (n > 0.42 ? F.forest : F.water) : Math.min(x, z, c.w - x) < 6 + n * 4 ? F.water : F.wall; }); },
  rooms: {
    S: cell('Pforte der Schüler', oct(10), undefined, [['lantern', -4, -7], ['lantern', 4, -7], ['bell_frame', -7, 0, 0.6, 0.8]]),
    A: cell('Schlafsaal der Schüler', rect(10, 14), [-6, -3], [['bunk', -7.4, -10.4, 0.8], ['bunk', -2.6, -11.6, 0.1], ['bunk', 2.8, -11.6, 0.1], ['bunk', -7.6, 4.4, 0.8], ['bunk', -7.6, 9, 0.8], ['table', 7, -7, 0.4]]),
    B: cell('Ecke der Handschriften', rect(12, 12), undefined, [['bookshelf', -9.6, -6, 0.6], ['bookshelf', -6, -9.8, 0.1], ['bookshelf', -2.4, -9.8, 0], ['lectern', 4, -8], ['book_pile', 5.6, -8.4]]),
    C: cell('Schreibstube der Schüler', rect(15, 11), [-4.4, -6.4], [['archive_shelf', -11, -8.6, 0], ['archive_shelf', -8, -9, 0], ['archive_shelf', 3, -9, 0], ['archive_shelf', 6.4, -9, 0], ['table', 9, -4, 0.2], ['table', -10, 2, 0.4], ['lectern', 11.6, 2, -0.4], ['book_pile', 10.6, -5]], G.wood),
    D: cell('Ecke der Zeichner', rect(12, 12), undefined, [['easel', 3, -8.4, 0], ['easel', 6.4, -7.4, -0.3], ['table', -4, -8.8, 0], ['statue', -8.4, -8.4, 0, 1.2], ['crate', 9.6, 4]]),
    E: cell('Elins Kammer', rect(11, 14), [5, -6], [['bunk', 0, -12, 0], ['bookshelf', -6.6, -11.8, 0], ['chalk_wall', 8, -11, -0.2], ['lectern', 8.4, -3], ['candles', 8.6, -4.8], ['book_pile', 7.4, -1.8], ['table', -7.4, 6, 0.6]]),
    F: cell('Hof der Karren', rect(13, 12, 0, 3), undefined, [['hearth', -4, -9.6, 0], ['barrel', 9, -7], ['crate', 10, -5.6, 0.4], ['weapon_rack', 5, -9.6], ['haystack', 9.4, 4.4]]),
    G: hall('Garten der Schüler', round(9), G.moss, { rough: 1.2, dress: (x) => { bits(x, [['garden_bench', 6, -3.4, -0.4], ['sundial', 3.8, 3.6]]); hem(x, 0.8, 3, ['bush', 'fern', 'flower_bed', 'reeds']); } }),
  },
  end(c, p) {
    // Der Baum im Garten, dahinter der Teich
    yonder(c, [['tree_giant', 76, 96, 0, 1.25], ['statue', 62, 84, 0.2, 1.3], ['well', 92, 88, 0, 1.2], ['apple_tree', 58, 104], ['apple_tree', 96, 108], ['bush', 70, 86], ['bush', 84, 104]]);
    // Bogenreihe zum Hof hin
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['D', 'E'], ['E', 'F'], ['B', 'C'], ['C', 'D']] as const) { const l = linkOf(p, a, b), way = between(c, l); if (way.length < 2) continue; const u = way[0]!, v = way[way.length - 1]!, rot = exact.atan2(v.x - u.x, v.z - u.z), nx = exact.cos(rot), nz = -exact.sin(rot); for (const k of [-1, 1]) { const m = { x: (u.x + v.x) / 2 + nx * 6 * k, z: (u.z + v.z) / 2 + nz * 6 * k }, inner = exact.hypot(m.x - 76, m.z - 92) < exact.hypot((u.x + v.x) / 2 - 76, (u.z + v.z) / 2 - 92); row(c, { x: u.x + nx * 4.1 * k, z: u.z + nz * 4.1 * k }, { x: v.x + nx * 4.1 * k, z: v.z + nz * 4.1 * k }, inner ? 3 : 6, inner ? ['pillar'] : ['lantern', 'urn'], { inSolid: true, scale: inner ? 0.95 : 1 }); } }
  },
};

// ---------------------------------------------------------------- Der Glockenturm im See: ein Bogen aus Inseln um den großen Turm in der Mitte
const islet = (name: string, r: number, mark: [number, number] | undefined, list: Bit[], ring: (number | null) = G.tile) => hall(name, round(r), G.stone, { rough: 0.3, mark, shape: (x) => { lay(x, minus(round(r), round(r - 1.8)), G.shallow, 0.2); if (ring !== null) lay(x, minus(round(r * 0.72), round(r * 0.72 - 1.2)), ring, 0.1); lay(x, round(3), G.tile, 0.2); }, dress: (x) => { bits(x, list); hem(x, 0.9, 4.4, ['reeds', 'pillar_broken', 'candles', 'urn', null], { keep: 0.65 }); } });
const bells: Place = {
  green: 0.3, way: { main: G.stone, inner: G.tile, half: 3.2, rough: 0.1, edge: (s: Stage, _l, i, side, half) => { s.put(i % 3 ? 'bridge_rail' : 'lantern', side * (half - 0.1), 0, HALF, { inSolid: true, ...(i % 3 ? {} : { light: i % 2 ? '#4aa8ff' : undefined }) }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 4 + c.noise(x, z, 14, 43) * 8 ? F.cliff : F.water)); mass(c, sdCircle(83, 117, 8), { x: 83, z: 117 }, 12, F.cliff, 1.4); },
  rooms: {
    S: islet('Anleger der Glöckner', 10, undefined, [['boat', 6.4, -3.6, 1.2], ['mooring', 7.4, -0.8], ['bell_rope', -5, -6.4], ['crate', -7, -2.4]], null),
    A: islet('Insel der Hellen Glocke', 13, [-4.4, -7.4], [['bell_frame', 3.4, -9.6, 0, 1.3], ['bell_rope', 6.6, -7.8], ['chain_pillar', -9.4, -4.4], ['candles', -1, -9.8]]),
    B: islet('Kleine Glöcknerinsel', 10.5, undefined, [['statue', -6.4, -5.6, 0, 1.3], ['bones', 5, 5], ['rubble', 6.6, 3]], null),
    C: islet('Insel der Rauen Glocke', 13, [-6.8, -5], [['bell_frame', 0.6, -10, 0, 1.3], ['bell_rope', 4, -9], ['skull_pile', 8.4, -3], ['coral', 9.6, 1], ['coral', 8, 5]]),
    D: islet('Insel der Vergessenen', 10.5, undefined, [['gravestone', -5, -6.4], ['gravestone', -2.6, -7.4], ['gravestone', 0, -7.8], ['coffin', 5.4, -5.4, -0.5], ['candles', 2.6, -7]], null),
    E: islet('Insel der Tiefen Glocke', 13, [2.6, -7.6], [['bell_frame', -5.6, -8.4, 0.2, 1.5], ['bell_rope', -9.4, -4], ['rubble', 8, -5.6], ['rubble', 9, -3.6, 1], ['pillar_broken', -10, 2]]),
    F: islet('Tor der Glocken', 11, undefined, [['chain_pillar', -7.4, -4], ['chain_pillar', 0, -8.4], ['brazier', -4.4, -7.2], ['banner', 5.6, -5.8]], G.moss),
  },
  end(c) {
    yonder(c, [['bell_tower', 83, 117, 0, 1.75], ['rock_large', 76, 117, 0, 1.1], ['rock_large', 89, 112, 1, 1], ['coral', 88, 125, 0, 1.6, { collide: 0 }], ['coral', 76, 124, 0, 1.3, { collide: 0 }], ['bell_tower', 118, 40, 0.3, 1.2]]);
    // Reste alter Brücken zum Turm
    for (const a of [0.2, 1.1, 2.0]) for (let i = 0; i < 4; i++) { const d = 14 + i * 8; yonder(c, [[i % 2 ? 'pillar_broken' : 'pillar', 74 + exact.cos(a) * d, 74 + exact.sin(a) * d, 0, 1.2]]); }
    for (const [x, z, s] of [[30, 40, 1.2], [44, 22, 1], [20, 62, 0.9]] as const) yonder(c, [['arch', x, z, 0.2, 1.5 * s], ['sea_stack', x + 9, z + 5, 0, s]]);
  },
};

// ---------------------------------------------------------------- Die Allee der Stimmen: ein gerader Damm, links und rechts Bögen im Wasser, am Ende das runde Becken
const voice = (name: string, list: Bit[]) => hall(name, round(12), G.stone, { rough: 0.3, rim: { fill: F.wall, w: 1.8, gaps: 0.4 }, shape: (x) => { lay(x, round(9), G.moss, 0.8); lay(x, round(6.4), G.tile, 0.2); }, dress: (x) => { bits(x, list); wreath(x, 10.6, 12, ['statue', 'candles', 'pillar'], { gap: 0.4, scale: 1.05 }); } });
const oracleRooms = (boss: RoomModule): Place => ({
  green: 0.3, way: { main: G.tile, half: 4.4, side: G.stone, rough: 0, edge: (s, l, i, side, half) => { if (l.kind === 'main') s.put(i % 2 ? 'brazier' : 'statue', side * (half - 0.3), 0, -side * HALF, { inSolid: true, scale: i % 2 ? 0.9 : 1.05 }); else s.put(i % 2 ? 'candles' : 'pillar_broken', side * (half + 0.5), 0, 0, { inSolid: true }); } },
  land(c) { fillAll(c, (x, z) => { const n = c.noise(x, z, 18, 44); return Math.min(x, z, c.w - x, c.h - z) < 3 + n * 6 ? (n > 0.5 ? F.cliff : F.ruin) : F.water; }); },
  rooms: {
    S: hall('Steg der Letzten Frage', oct(10), G.shallow, { rim: wall(1.6, 0.6), shape: (x) => lay(x, rect(4.4, 10), G.tile, 0.2), dress: (x) => { bits(x, [['altar', -6, -4.6, 0.3], ['candles', -4.4, -6.4], ['urn', -7.6, -2.2], ['statue', 6, -5.8, -0.2, 1.3]]); hem(x, 1, 4, ['reeds', 'coral', 'pillar_broken']); } }),
    A: voice('Rund der Masken', [['rune_stone', -5.8, -6.6], ['rune_stone', 5.8, -6.6]]), B: voice('Rund der Warnungen', [['skull_pile', -6, -6.4], ['chain_pillar', 6.4, -6.4]]),
    L: hall('Zelle der Vorleserin', oval(9, 8), G.shallow, { rim: wall(2, 0.2), dress: (x) => { bits(x, [['lectern', -4.6, -4.4, 0.2], ['candles', -2.6, -6]]); hem(x, 1, 3.6, ['pillar', 'urn', 'vines', 'book_pile']); } }),
    R: hall('Zelle der Taucherin', oval(9, 8), G.shallow, { rim: wall(2, 0.2), dress: (x) => { bits(x, [['anchor', 5, -4.4, -0.3], ['kelp', 2.6, -6]]); hem(x, 1, 3.6, ['coral', 'urn', 'reeds', 'pillar_broken']); } }),
    X: { ...boss, look: { form: round(17), floor: G.moss, rough: 0.7, rim: { fill: F.wall, w: 3, gaps: 0.15 } } },
  },
  end(c) { // Bogenreihen laufen neben der Allee her und verlieren sich im Wasser
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) yonder(c, [[i % 3 === 2 ? 'arch_broken' : 'arch', 76 + k * 15, 156 - i * 14 - (k > 0 ? 4 : 0), HALF - CAM, 1.5], [i % 2 ? 'pillar' : 'pillar_broken', 76 + k * 24, 150 - i * 14, 0, 1.3], ['coral', 76 + k * 19, 146 - i * 14, i, 1.3, { collide: 0 }]]);
  },
});

/** `boss` = Einrichtung der Arena aus dem Gebiet, damit das Orakel überall im selben Becken wartet */
export const story = (boss: RoomModule): Record<string, Place> => ({ q_sanctum_sluices: sluices, q_sanctum_brother: brother, q_sanctum_priest: priest, q_sanctum_notebooks: notebooks, q_sanctum_bells: bells, q_sanctum_oracle: oracleRooms(boss) });
