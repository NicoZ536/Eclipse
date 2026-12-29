/** Die Wüste am Leuchtturm: Zelte, Brunnen, Gräber und Spiegel, alles zum Turm gewandt. Sein Licht macht die Räume heiß, Windsteine machen sie erträglich. */
import { exact } from '../../../../core/exact';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse, type MapCanvas } from '../canvas';
import { Stage } from '../stage';
import { calm } from './ashlands_scenes';
import * as L from './lightsands_scenes';
import * as P from './lightsands_scenes2';
import { cast, crown, denOf, isWhole, lamps } from './free_kit';
import { EVENTS, LAMPERS_TENT } from './lightsands_frei';
import { clearGates, eigen, geregelt, ordnen, sands, type SandLook, type SandRoom } from './lightsands_kit';
import { SANDS_POOL } from './lightsands_vorrat';
import type { Ort } from './orte_kit';
import type { GenRoom, Plan } from '../plan';
import { LAMPERS, MIRRORS, TRAIL } from './lightsands_orte1';
import { LAMPS, MARSHAL, NESRIN } from './lightsands_orte2';
import { CHAINS, POLISH, VILLAGE, WELL } from './lightsands_orte3';
import { COLORS, DUNKEL, MOTH, TRADERS } from './lightsands_orte4';
import { focus, lowFront, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND, den = MARSHAL.rooms.E!;
export const { stones, crank, towerOf: tower } = L;
/** Freie Expedition: Jeder Ort kommt aus dem Vorrat. Nur ein Ereignis mit eigenem Raum behält ihn. */
const drawn = (p: Plan, r: GenRoom) => (isWhole(p) && !r.tags.some((t) => HOMES.has(t)) ? (cast(p, SANDS_POOL).get(r) as SandRoom | undefined) : undefined);
const HOMES = new Set([...EVENTS, LAMPERS_TENT].flatMap((m) => (m.home ? [`event:${m.home}`] : []))), ruled = new WeakMap<RoomModule, SandRoom>();
const rule = (m: SandRoom): SandRoom => { let o = ruled.get(m); if (!o) ruled.set(m, (o = geregelt(m))); return o; };
/** Der Umriss eines Ereignisraums hängt an seinem Namen: Der Kartenbau zieht ihn erst später */
const event = (r: GenRoom) => [...EVENTS, LAMPERS_TENT].find((m) => m.home && r.tags.includes(`event:${m.home}`));
/** Steht einem Ort sein Wahrzeichen einem Ausgang im Weg, kommt eines davon an die nächste gute Stelle */
const CROWNS = [['obelisk', 1.2], ['statue', 1.6], ['pillar', 1.5], ['dune_tent', 1.2], ['monolith', 1.2], ['house_ruin', 0.75], ['statue_giant', 0.8], ['tower_ruin', 0.8]] as const;
const modules = (l: readonly { m: RoomModule }[]) => l.map((q) => q.m), side = (k: keyof typeof SANDS_POOL.sides) => modules(SANDS_POOL.sides[k]!);

export const lightsands: RegionGen = {
  glow: ['#ffd27a', '#3fd8c4'], route: 'organic', base: SOLID.forest, ground: G.sand, gate: 'portcullis', tower,
  fights: modules(SANDS_POOL.fight), keys: modules(SANDS_POOL.key), module: (p, r) => { const m = drawn(p, r); return m && rule(m); },
  land(c, p) {
    // Dünenzüge, dazwischen versandete Stadtreste und Felsinseln; auf den Turm laufen drei alte Lichtrinnen zu
    L.ridges(c); const far = (x: number, z: number) => c.noise(x, z, 34, 61); for (let i = 0; i < c.fill.length; i++) if (far(i % c.w, (i / c.w) | 0) > 0.66) c.fill[i] = SOLID.cliff;
    L.channels(c, p); L.headland(c, p); calm(c); L.wayBays(c, p);
  },
  room(c, r, x) {
    if (r.slot === 'boss') { c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.sand, 0, r.id + 1); c.paint(sdCircle(r.x, r.z, r.r * 0.86), r, r.r, G.slab, 1.8); c.paint(sdCircle(r.x, r.z, 6), r, 8, G.tile, 0.6); return; }
    const m = isWhole(x.plan) ? (r === denOf(x.plan) ? den : event(r) ?? drawn(x.plan, r)) as (SandRoom & Partial<Ort>) | undefined : undefined;
    if (m) {
      eigen.add(r); if (m.wand === SOLID.wall || m.wand === SOLID.ruin) c.tint(sdCircle(r.x, r.z, r.r + 4), r, r.r + 7, m.wand, 1);
      if (m.umriss) { m.umriss(c, r, G.sand); return; } if (m.form) { m.form(c, r, x, G.sand); return; }
    }
    c.carve(L.windblown(x), r, r.r * 1.35 + 3, G.sand, r.r > 9 ? 1.5 : 1, r.id + 1);
  },
  link(c, l) {
    // Der Weg wird mal eng, mal weit; zwischen den Räumen bleiben immer gut vier Meter frei
    const wide = l.width / 2 + 0.5; if (l.kind === 'secret') { c.carvePath(l.pts, wide, G.sand, 0.8); return; }
    c.carvePath(l.pts, 2.9, G.sand, 1.5);
    for (let i = 2, side = c.rng.chance(0.5) ? 1 : -1; i < l.trail.length - 2; i += c.rng.int(3, 5), side = -side) {
      const q = l.trail[i]!, a = l.trail[i - 1]!, b = l.trail[i + 1]!, h = exact.atan2(b.x - a.x, b.z - a.z), o = L.around(q, h + (side * Math.PI) / 2, c.rng.range(0.9, 2.2)); if (c.owner[c.idx(q.x, q.z)]) continue;
      c.carve(sdEllipse(o.x, o.z, wide - 0.2, wide + c.rng.range(0.6, 2.6), h), o, wide + 5, G.sand, 1.3);
    }
    c.carvePath(l.pts, 2.5, G.sand); c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), l.kind === 'main' ? 1.8 : 1.6);
  },
  start: SANDS_POOL.start[0]!.m, camp: SANDS_POOL.camp[0]!.m, secret: SANDS_POOL.secret[0]!.m,
  boss: { name: 'Am Fuß des Leuchtturms', shape: L.arenaStones, dress: P.forecourt },
  /** Er hat Nesrins Lampen einsammeln lassen. In ihrem Licht schmiedet er die neue Kette. */ mini: { ...geregelt(den), boss: 'chain_marshal' },
  sides: { treasure: side('treasure'), shrine: side('shrine'), event: EVENTS, merchant: [LAMPERS_TENT, ...side('merchant')], puzzle: side('puzzle') },
  wayside(s: Stage, l, i, side, half) {
    const { c } = s, q = s.w(side * (half + 1.6), 0), j = c.idx(q.x, q.z), f = c.solid[j] ? c.fill[j] : 0, near = side * (half + 0.1);
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put(i % 3 ? 'candles' : 'urn', near, 0, 0, { collide: 0, light: i % 4 ? false : '#ffd27a' }); return; }
    // Von der Schwelle aus brennt alle paar Schritte eine Lampe
    if (l.a.slot === 'start' || l.b.slot === 'start') { if (i % 2 === 0) s.put('brass_lamp', near, 0); else s.put(side > 0 ? 'rock' : 'bones', side * (half + 0.4), 0, 0, { inSolid: true }); return; }
    if (f === SOLID.wall) { s.put((['pillar', 'urn', 'pillar_broken', 'brass_lamp'] as const)[i % 4]!, near, 0, -side * 1.57); return; }
    if (l.kind === 'main') { const k = i % 6; if (k === 0) s.put('brass_lamp', near, 0); else if (k === 2) s.put(side > 0 ? 'pillar_broken' : 'obelisk', side * (half + 0.3), 0, 0, { inSolid: true }); else if (k === 3 && side < 0) s.put('blind_mirror', side * half, 0, -side * 1.57 + 0.3, { scale: 1.1 }); else if (k === 4) s.put(side > 0 ? 'rock' : 'dead_palm', side * (half + 0.6), 0, 0, { inSolid: true }); else if (k === 5 && side > 0) s.put('urn', near, s.rng.range(-0.6, 0.6)); }
    else if (i % 4 === 1) s.put(side > 0 ? 'fence' : 'brass_lamp', side * half, 0, -side * 1.57); else if (i % 4 === 3) s.put(side > 0 ? 'rock' : 'bones', side * (half + 0.4), 0, 0, { inSolid: true });
  },
  finish(c: MapCanvas, p) {
    const t = tower(p); c.prop('lighthouse', t.x, t.z, { rot: BACK + Math.PI, scale: 1, inSolid: true, tall: true, onLane: true });
    L.arid(c); L.streets(c, p); for (const l of p.links) if (l.kind !== 'secret') L.wayStone(c, p, l); P.dressBays(c, (x, z, rot) => new Stage(c, c.rng, x, z, rot)); if (isWhole(p)) { ordnen(c, p); lamps(c, p, 'brass_lamp'); crown(c, p, CROWNS); } L.sandblown(c, p);
    focus(c, p, G.sand, () => ({ kind: 'statue', size: 0.8, scale: 1.5 }), (r) => eigen.has(r)); lowFront(c); L.verge(c);
    // Steinchen und Knochen am Rand, die Mitte bleibt ruhig
    scatter(c, 3.6, isWhole(p) ? 0.36 : 0.3, 9, 27, ['rock', 'bones', 'rock'], (g, x, z) => g === G.sand && !p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.6)), [0.22, 0.45]);
    L.arid(c); L.aroundStones(c); L.clearView(c); if (p.boss.slot !== 'boss') return; L.stairway(c, p);
    // Das große Tor vor dem Sockel: Seine Stufen führen aus der Arena hinauf
    c.prop('tower_door', t.x - exact.sin(BACK) * 4.1, t.z - exact.cos(BACK) * 4.1, { rot: BACK + Math.PI, scale: 1, inSolid: true, tall: true, onLane: true, collide: 0.5 });
  },
  last: clearGates,
};
/** Je Auftrag ein eigenes Stück der Wüste: Grundriss in gen/sections/lightsands, Räume in lightsands_orte1–4 */
const ORTE: Record<string, SandLook> = { sands_trail: TRAIL, sands_lampers: LAMPERS, sands_mirrors: MIRRORS, sands_marshal: MARSHAL, sands_lamps: LAMPS, sands_nesrin: NESRIN, sands_village: VILLAGE, sands_polish: POLISH, sands_well: WELL, sands_chains: CHAINS, sands_moth: MOTH, sands_traders: TRADERS, sands_dark: DUNKEL, sands_colors: COLORS };
lightsands.sections = Object.fromEntries(Object.entries(ORTE).map(([id, l]) => [`q_${id}`, sands(l, lightsands)]));
