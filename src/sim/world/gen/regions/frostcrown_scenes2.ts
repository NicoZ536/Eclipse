/** Frostkrone: Szenen am Pass – Reisende, Holzplatz, Eis – und die drei großen Räume (Auffahrt, Kinderzimmer, Schlittenhof). */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type MapCanvas } from '../canvas';
import type { GenLink, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { field } from './ashlands_scenes';
import { FRONT, around, row, slab } from './frostcrown_scenes';
import { landmark, lining, wall } from './shared';

const G = GROUND;
const near = (x: RoomCtx, a: number, gap: number) => x.exits.some((e) => Math.abs(wrapAngle(e - a)) < gap);

// ------------------------------------------------------------ Reisende
/** Reisezug: Wer es nicht mehr bis zur Burg geschafft hat, steht noch in der Reihe und blickt zum Tor. */
export const procession = (x: RoomCtx) => {
  const b = x.plan.boss, to = Math.atan2(b.x - x.room.x, b.z - x.room.z);
  field(x, to, 2.7, 2.6, 0.58, 0.4, (s, lx, lz, i) => { if (s.rng.chance(0.38)) return; const k = s.rng.weighted<PropKind>([{ w: 9, v: 'frozen_traveler' }, { w: 3, v: 'snow_drift' }, { w: 1.4, v: 'crate' }, { w: 1, v: 'lantern' }]); s.put(k, lx, lz, s.rng.range(-0.22, 0.22), { scale: k === 'frozen_traveler' ? s.rng.range(0.9, 1.08) : 0.9, variant: i & 3 }); });
};
/** Liegen gebliebener Wagen, die Familie hat sich dahinter zusammengedrängt */
export const stuckCart = (s: Stage) => {
  s.paint(3, G.dirt, 1.2, 0, -0.8); s.put('cart', -0.3, -1.4, 0.35); s.put('frozen_traveler', 1.9, -1.9, -0.9); s.put('frozen_traveler', 2.7, -1.1, -1.3, { scale: 0.7 }); s.put('frozen_traveler', 1.8, -0.7, -1.8, { scale: 0.9 }); s.put('crate', -2.5, -0.6, 0.5); s.put('crate', -2.8, -1.8, 0.1); s.put('barrel', -1.7, 1); s.put('snow_drift', 3.7, -2.4, 0.3, { scale: 1.2 }); s.put('snow_drift', -3.9, -2.6, 1);
};
/** Lager, in dem niemand mehr aufgewacht ist: Sie sitzen um eine Feuerstelle ohne Holz */
export const lastCamp = (s: Stage) => {
  s.paint(3.2, G.dirt, 1.2, 0, -0.4); landmark(s, 'tent', -2.6, 1.3, { lx: -1.8, rot: 0.3, ground: G.snow }); s.put('tent', 2.3, -2.6, -0.4, { variant: 2 }); s.put('campfire', 0, 0.2, 0, { light: false, variant: 1 }); s.put('frozen_traveler', -1.6, 0.8, 1.9); s.put('frozen_traveler', 1.7, 0.2, -1.6); s.put('frozen_traveler', 0.5, -1.6, 0.2); s.put('snow_drift', 3.6, -0.8); s.put('crate', -3.5, -0.4, 0.4);
};
/** Verwehter Schlitten eines anderen Reisenden: Kufen nach oben */
export const buriedSledge = (s: Stage) => { s.put('snow_drift', 0, -2.4, 0, { scale: 1.6 }); s.put('sledge', -0.4, -0.6, 1.2); s.put('snow_drift', -2.3, -1.4, 0.8, { scale: 1.1 }); s.put('snow_drift', 2.2, -1.2, 0.3, { scale: 1.2 }); s.put('barrel', 1.5, 0.4); s.put('lantern', -1.9, 0.6); s.put('rock', 3.3, -2.4); };

// ------------------------------------------------------------ Wald und Eis
/** Holzstapel, sauber unter Dach: Hier wollte Edda nur schnell einen Arm voll holen */
export const woodpile = (s: Stage) => {
  s.paint(3.8, G.dirt, 1.4, 0, -1); for (const [x, z, k] of [[-2.8, -2.8, 1.1], [-0.9, -3, 1.15], [1, -2.9, 1.1], [2.8, -2.6, 1]] as const) s.put('firewood', x, z, s.rng.range(-0.08, 0.08), { scale: k }); s.put('stump', -1.6, -0.4); s.put('log', 1.4, -0.6, 0.3); s.put('lantern', -3, -0.7); s.put('firewood', 0.2, 1, 0.9, { scale: 0.65 });
};
/** Schlag: Stümpfe unter Schnee, ein Stamm blieb halb zersägt liegen */
export const felling = (s: Stage) => { for (const [x, z] of [[-2.9, -1.8], [-1, -3], [1.4, -2.2], [3.1, -2.9], [2.7, 0]] as const) s.put('stump', x, z, s.rng.range(0, TAU), { scale: s.rng.range(0.8, 1.1) }); s.put('log', -0.8, -0.8, 0.5, { scale: 1.15 }); s.put('snow_drift', -3.4, 0.2, 0.5); s.put('tree_pine', -3.8, -3.2, 0, { scale: 1.2 }); s.put('tree_pine', 4, -1.6, 0, { scale: 1.1 }); };
/** Verschneite Tannengruppe, darunter eine Wehe */
export const pines = (s: Stage) => { for (const [x, z, k] of [[-2.6, -2, 1.3], [-0.7, -3.2, 1.55], [1.3, -2.4, 1.2], [3.1, -2, 1.4], [-3.6, 0, 1]] as const) s.put('tree_pine', x, z, s.rng.range(0, TAU), { scale: k }); s.put('snow_drift', 0, -0.9, 0.2, { scale: 1.2 }); s.put('rock', 2.4, -0.2); s.put('snow_drift', -1.9, 0.1, 1, { scale: 0.8 }); };
/** Eisnadeln, vom Wind alle in eine Richtung geneigt */
export const spires = (s: Stage) => { s.paint(3, G.ice, 1.1, 0, -1.4); for (const [x, z, k] of [[0, -2.7, 2], [-1.8, -1.9, 1.4], [1.9, -2.3, 1.6], [-3.1, -0.7, 1], [3.2, -0.9, 1.1], [0.8, -0.9, 0.8]] as const) s.put('ice_spire', x, z, 0.4 + x * 0.05, { scale: k, ...(k > 1.5 ? {} : { light: false }) }); s.put('snow_drift', -0.6, -0.4, 0.3, { scale: 0.7 }); };
/** Wäscheplatz am Teich: Wannen und ein Leiterwagen, im Eis festgefroren */
export const jetty = (s: Stage) => { slab(s, 1.5, 2.6, G.wood, -0.6); s.put('barrel', -2.2, -1.6); s.put('barrel', -2.6, -0.6); s.put('cart', 2.9, -1.4, 0.7, { scale: 0.9 }); s.put('reeds', -3.4, -2.2); s.put('reeds', 3.9, 0.3); s.put('urn', 1.8, 0.4); s.put('lantern', -1.8, 0.6); s.put('snow_drift', 0.4, -3.4, 0, { scale: 1.2 }); };
/** Aufgeworfener Schnee an der Kante einer geräumten Bahn */
export const bank = (s: Stage, i: number) => { s.put('snow_drift', 0, 0, s.rng.range(-0.3, 0.3), { scale: s.rng.range(1.5, 2.2), inSolid: true }); if (i % 3 === 1) s.put(i % 2 ? 'ice_spire' : 'rock', 1.6, -0.3, 0, { scale: 1.2, light: false, inSolid: true }); };
/** Halvars Arbeitsplatz: Karre, Schaufeln, Vesper. Um den Erfrorenen hat er ordentlich herumgeräumt. */
export const wardenPost = (s: Stage) => {
  s.paint(3, G.stone, 0.6, 0, -0.6); s.put('cart', -1.6, -1.2, 0.3); s.put('snow_drift', -3.6, -1.6, 0.4, { scale: 1.3 }); s.put('weapon_rack', 1.5, -2, -0.1); s.put('firewood', 3.4, -1.6, 0.2); s.put('log', 1.7, -0.2, 0.1, { scale: 0.8, variant: 0 }); s.put('lantern', 0.2, -1.3); s.put('barrel', 3.2, -0.2);
};
export const spared = (s: Stage) => { s.paint(1.8, G.stone, 0.4, 0, -0.8); s.put('frozen_traveler', 0, -0.9, 0.1); s.ring('snow_drift', 3, 2.4, { from: 2.2, to: 4.1, scale: 1.1 }); s.put('candles', 0.8, 0); };
/** Geschenke zur Heimkehr, für ein Kind von sieben Jahren und jedes Jahr eines mehr */
export const gifts = (s: Stage) => { slab(s, 3.4, 2.4, G.tile, -1.3); for (let i = 0; i < 7; i++) s.put(i % 3 === 2 ? 'urn' : 'crate', (i % 4) * 1.15 - 1.8, -2.9 + ((i / 4) | 0) * 1.1, s.rng.range(-0.25, 0.25), { scale: 0.62 + (i % 3) * 0.16 }); s.put('sledge', 3, -1.6, -0.5, { scale: 0.6 }); s.put('banner', -3.1, -2.7, 0.1); s.put('candles', 1.7, -0.6); s.put('snow_drift', 3.6, 0.3, 0.6, { scale: 0.8 }); };
/** Schlittenwerkstatt: zwei Kufenpaare auf Böcken, das Holz für den dritten liegt noch da */
export const wainwright = (s: Stage) => { slab(s, 4, 2.8, G.dirt, -1.2); s.put('sledge', -2.2, -1.8, 0.2); s.put('sledge', 1.2, -2.3, -0.1, { scale: 0.85 }); s.put('table', 3.4, -0.8, -0.4); s.put('firewood', 3.8, -2.7, 0.1); s.put('log', -0.6, 0.5, 0.2, { scale: 0.8 }); s.put('lantern', -3.9, -0.4); };
/** Eisblöcke, im Keller gestapelt */
export const iceBlocks = (s: Stage) => { s.paint(3.4, G.ice, 0.8, 0, -1.2); for (const [x, z] of [[-2.4, -2.6], [-1.2, -2.8], [-1.9, -1.5]] as const) s.put('crate', x, z, 0.1); s.put('ice_spire', 1.2, -2.8, 0, { scale: 1.5 }); s.put('ice_spire', 2.8, -2, 0.5, { light: false }); s.put('barrel', 2.6, -0.4); s.put('barrel', 3.4, -0.9); s.put('snow_drift', 0.2, -0.6, 0.6, { scale: 0.8 }); };
/** Beete, in denen nur noch Eis blüht */
export const iceGarden = (s: Stage) => { s.put('fence', -2.4, -3.2); s.put('fence', 1.2, -3.3); s.put('statue', 3.6, -2.4, -0.5); for (const [x, z] of [[-2.7, -1.8], [-1.2, -1.9], [0.3, -1.8], [-2, -0.4], [-0.5, -0.4]] as const) s.put('ice_spire', x, z, s.rng.range(0, TAU), { scale: s.rng.range(0.55, 0.8), light: false }); s.put('candles', 2.3, -0.7); s.put('snow_drift', 2.4, 0.5, 0.4, { scale: 0.8 }); };

// ------------------------------------------------------------ Auffahrt
/** Beiderseits der Auffahrt brennen Fackeln, damit der Kutscher den Weg findet. */
export function drive(x: RoomCtx) {
  const s = x.mid(x.exits[0]!); for (const k of [-1, 1]) for (const z of [4.6, 7.4, 10.2]) s.put('torch', k * 2.9, z, -k * 0.5, { tall: true });
  // Neben dem Standbild des alten Königs wartet eine leere Bank
  const a = x.spot() ?? BACK, p = x.at(a, wall(x, a) - 1.2); landmark(p, 'statue', 0, 0.8, { scale: 1.6, ground: G.stone }); p.put('torch', -2.1, 0.5); p.put('torch', 2.1, 0.5); p.put('log', 3.6, 0.1, -0.3, { scale: 0.8, variant: 0 });
  const b = x.spot(); if (b !== undefined) { const q = x.at(b, wall(x, b) - 1.4); q.put('sledge', 0, 0, 1.3); q.put('snow_drift', 2.2, -0.3, 0, { scale: 1.2 }); q.put('firewood', -2.2, 0, 0.2); }
  lining(x, 15, 0.5, (t, i) => row(t, ['tree_pine', 'snow_drift', null, 'tree_pine', 'rock'], i, 1.1));
}
/** Linns Kinderzimmer: ihr Bett an der Rückwand, die Decke zurückgeschlagen, dazu Bücher, ein niedriger Tisch, Spielkiste und ein kleiner Schlitten. Edda heizt es noch jeden Abend. */
export function nursery(x: RoomCtx) {
  const r = x.room.r, free = Array.from({ length: 16 }, (_, i) => BACK + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 16).filter((a) => !near(x, a, 0.55) && Math.abs(wrapAngle(a - x.spots[0]!)) > 0.75), put = (i: number, d: number, fn: (s: Stage) => void) => { const a = free[i]; if (a !== undefined) fn(x.at(a, Math.min(wall(x, a) - d, r))); };
  // Das Bett bekommt den ersten freien Platz, am liebsten hinten im Bild; alles andere ordnet sich darum
  free.some((a) => [1.1, 1.5, 2].some((d) => x.at(a, Math.min(wall(x, a) - d, r)).put('child_bed', 0, 0, 0, { tall: true }))); put(3, 0.7, (s) => { s.put('bookshelf', 0, 0, 0, { scale: 0.85, tall: true }); s.put('banner', 1.4, 0.1, 0, { scale: 0.8, tall: true }); }); put(2, 1, (s) => { s.put('table', 0, 0, 0.1, { scale: 0.7 }); s.put('candles', 1.1, 0.2); });
  put(4, 1, (s) => { s.put('sledge', 0, 0.2, 0.7, { scale: 0.5 }); }); put(6, 0.9, (s) => { s.put('crate', 0, 0, 0.2, { scale: 0.7 }); s.put('urn', 0.9, 0.3, 0, { scale: 0.7 }); }); put(8, 0.8, (s) => s.put('snow_drift', 0, 0, 0, { scale: 0.8 }));
}

// ------------------------------------------------------------ Schlittenhof
/** Boden: das zugefrorene Brunnenbecken in der Mitte, gefasst von Platten; von hinten läuft gefrorenes Wasser zu. */
export function sledgeYard(x: RoomCtx) {
  const { c, room: r } = x, back = yardAxis(x), n = x.at(back, r.r + 1.2), id = r.id + 1; let ok = true;
  c.each(sdBox(n.x, n.z, 6, 5, back), n, 10, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (ok) c.carve(sdBox(n.x, n.z, 4.4, 3.4, back, 1.2), n, 7, G.stone, 0, id);
  c.paint(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.snow); c.paint(sdCircle(r.x, r.z, r.r * 0.8), r, r.r, G.stone, 1.6); c.paint(sdCircle(r.x, r.z, 8), r, 9, G.tile); const p = x.at(back, 10.5); c.paint(sdBox(p.x, p.z, 1.5, 6, back), p, 9, G.ice, 0.5); c.paint(sdCircle(r.x, r.z, 6.6), r, 8, G.ice);
}
/** Rückwand der Arena: hinten im Bild, neben den Zugängen */
export function yardAxis(x: RoomCtx): number { let best = BACK, top = -9; for (let i = -7; i <= 7; i++) { const a = BACK + i * 0.15, s = Math.min(0.62, ...x.exits.map((e) => Math.abs(wrapAngle(e - a)))) * 3 - Math.abs(i) * 0.1; if (s > top) { top = s; best = a; } } return best; }
export function yardDress(x: RoomCtx) {
  const { c, room } = x, r = room.r, back = yardAxis(x), f = x.at(back, r + 1.3); if (!f.put('frozen_fountain', 0, 0, 0, { scale: 1.25, tall: true })) x.at(back, r - 0.4).put('frozen_fountain', 0, 0, 0, { inSolid: true, onLane: true, tall: true }); for (const k of [-1, 1]) f.put('ice_spire', k * 3.4, 0.6, k * 0.3, { scale: 1.5 });
  // Der leere Schlitten steht vorgefahren am Rand, Decke und Laterne daneben
  const free = Array.from({ length: 30 }, (_, i) => FRONT + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 30).filter((a) => !near(x, a, 0.42)), bowl = (a: number) => Math.min(...c.interactables.filter((i) => i.data.arena).map((i) => { const p = around(room, a, r - 2); return dist(i.x, i.z, p.x, p.z); }));
  const seat = [...free].filter((a) => Math.abs(wrapAngle(a - back)) > 0.8).sort((a, b) => bowl(b) - bowl(a) + (Math.cos(b - BACK) - Math.cos(a - BACK)) * 2)[0] ?? FRONT, s = x.at(seat, r - 2.1);
  s.put('sledge', 0, 0, 1.35, { scale: 1.3, tall: true }); s.put('lantern', 2.5, -0.4, 0, { tall: true }); s.put('firewood', -2.8, -0.5, 0.2);
  // Gesinde und Wachen haben sich zum Empfang aufgestellt
  x.rim(30, r - 0.6, (t, i, a) => { if (Math.abs(wrapAngle(a - seat)) < 0.28 || Math.abs(wrapAngle(a - back)) < 0.42) return; const hind = Math.cos(a - BACK) > 0.1; row(t, hind ? ['banner', 'frozen_traveler', 'pillar', 'frozen_traveler'] : ['snow_drift', 'frozen_traveler', null, 'snow_drift', 'urn'], i, 1); }, 0.36);
}

// ------------------------------------------------------------ Boden
/** Straßen führen durch die Räume bis zur Mitte; Eis und gemauerte Höfe behalten ihren Belag. */
export function roads(c: MapCanvas, p: Plan) {
  for (const l of p.links) if (l.kind !== 'secret') for (const r of [l.a, l.b]) for (const q of l.pts) {
    const d = dist(q.x, q.z, r.x, r.z); if (d > r.r * 1.15 || d < (r === p.boss ? 12 : r.core ? r.core + 2.2 : 0)) continue; const main = l.kind === 'main';
    c.each(sdCircle(q.x, q.z, main ? 1.5 : 0.9), q, 4, 0.7, (i) => { if (!c.solid[i] && c.ground[i] === G.snow) c.ground[i] = main ? G.path : G.dirt; });
  }
}
/** Schnee legt sich vom Rand her über Pflaster und Fahrbahn; was Ereignisse an Moos und Gras mitbringen, liegt darunter. */
export function snowfall(c: MapCanvas, p: Plan) {
  const soft = new Set<number>([G.grass, G.moss, G.ash, G.ember, G.shallow]), paved = new Set<number>([G.stone, G.tile, G.wood, G.dirt]);
  for (let i = 0; i < c.ground.length; i++) {
    if (c.solid[i]) continue; const g = c.ground[i]!, x = i % c.w, z = (i / c.w) | 0; if (soft.has(g)) { c.ground[i] = G.snow; continue; } if (g === G.path) { if (c.noise(x, z, 4, 21) > 0.74) c.ground[i] = G.snow; continue; }
    const r = c.owner[i] ? p.rooms[c.owner[i]! - 1]! : null; if (!r || r === p.boss || r.slot === 'secret' || !paved.has(g)) continue; const d = dist(x + 0.5, z + 0.5, r.x, r.z) / r.r;
    if (c.noise(x, z, 4.6, 52) * 0.75 + c.noise(x, z, 2, 53) * 0.25 > 1.08 - d * 0.5) c.ground[i] = G.snow;
  }
}
/** Blankes Eis neben dem Weg: kleine Tümpel in Buchten, wo nur Gebirge liegt */
export function tarns(c: MapCanvas, p: Plan, carve: (at: { x: number; z: number }, r: number) => boolean, most = 5) {
  const list: GenLink[] = c.rng.shuffle(p.links.filter((l) => l.kind !== 'secret' && l.trail.length > 8)); let n = 0;
  for (const l of list) {
    if (n >= most) return; const i = l.trail.length >> 1, q = l.trail[i]!, a = l.trail[i - 1]!, b = l.trail[i + 1]!, h = Math.atan2(b.x - a.x, b.z - a.z), side = c.rng.chance(0.5) ? 1 : -1, r = c.rng.range(3.2, 4.4), at = around(q, h + (side * Math.PI) / 2, r + 2);
    if (p.rooms.some((o) => dist(o.x, o.z, at.x, at.z) < o.r + r + 6) || p.links.some((o) => o !== l && o.pts.some((e) => dist(e.x, e.z, at.x, at.z) < r + 6)) || c.fill[c.idx(at.x, at.z)] === SOLID.void) continue; if (carve(at, r)) n++;
  }
}
/** Ränder werden körperlich: Wehen lehnen an Mauer und Fels, Tannen stehen am Wald, Eis hängt an der Kante der Schlucht. */
export function verge(c: MapCanvas) {
  const kinds: Partial<Record<number, [number, PropKind[], PropKind[]]>> = {
    [SOLID.cliff]: [0.17, ['snow_drift', 'rock', 'tree_pine', 'snow_drift', 'rock_large', 'ice_spire'], ['snow_drift', 'rock', 'snow_drift', 'stump']], [SOLID.forest]: [0.2, ['tree_pine', 'tree_pine', 'snow_drift', 'tree_dead'], ['snow_drift', 'stump', 'rock']],
    [SOLID.wall]: [0.1, ['snow_drift', 'snow_drift', 'rubble', 'barrel'], ['snow_drift', 'rubble']], [SOLID.void]: [0.1, ['rock', 'ice_spire'], ['rock']],
  };
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const i = z * c.w + x; if (c.solid[i]) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = i + dx + dz * c.w, k = c.solid[j] ? kinds[c.fill[j]!] : undefined; if (!k || !c.rng.chance(k[0])) continue;
      const kind = c.rng.pick(k[dx + dz > 0 ? 2 : 1]); c.prop(kind, x + 0.5 + dx * 0.6, z + 0.5 + dz * 0.6, { inSolid: true, scale: c.rng.range(0.8, 1.3), light: false });
    }
  }
}
/** Was Ereignisse aus wärmeren Gegenden mitbringen, passt nicht in den Schnee. */
export function hardy(c: MapCanvas) {
  c.removeProps((q) => q.kind === 'fern' || q.kind === 'mushroom_glow' || q.kind === 'roots' || q.kind === 'coral' || q.kind === 'vines'); for (const q of c.props) if (q.kind === 'bush') { q.kind = 'snow_drift'; q.scale *= 0.6; q.collide = 0; }
}
