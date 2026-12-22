/**
 * Das Herz der Eclipse: Leere, Licht und die Echos der vier Bosse davor.
 * Finsternis (eh_dusk) und Siegel (eh_sealed) stoßen nur an; ihr Ablauf steht in sim/ai/bosses/eclipse_heart.
 */
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import type { Element } from '../../contracts/ids';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { clamp, dist } from '../../core/math';
import { area, blink, groundWave, ringWave, shot, type AreaOpts } from '../../sim/ai/kit';
import { arenaOf, arenaPoint } from '../../sim/ai/bosses/core';
import { navOf } from '../../sim/ai/nav';
import { aliveHeroes } from '../../sim/ai/util';
import { bossDef, heavy } from './kit';

const late = (a: Actor, phase = 2) => (a.boss?.phase ?? 1) >= phase;
const shake = (w: World, a: { x: number; z: number }, power: number) => w.emit({ type: 'shake', x: a.x, z: a.z, power });
/** Helden, die weit genug auseinanderstehen, um je einen eigenen Angriff zu bekommen */
const spread = (w: World, min: number) => aliveHeroes(w).reduce<Actor[]>((l, h) => (l.some((o) => dist(o.x, o.z, h.x, h.z) < min) ? l : [...l, h]), []);
/** Gerade begehbare Strecke durch einen Punkt: Anfang und Länge */
function lane(w: World, x: number, z: number, dir: number, back: number, ahead: number) {
  const n = navOf(w), sx = Math.sin(dir), sz = Math.cos(dir); let b = 0, f = 0;
  while (b < back && n.clearance(x - sx * (b + 1), z - sz * (b + 1)) > 0) b++; while (f < ahead && n.clearance(x + sx * (f + 1), z + sz * (f + 1)) > 0) f++;
  return { x: x - sx * b, z: z - sz * b, len: Math.max(2, b + f) };
}
/** Verlust aus einer Mechanik: umgeht Rolle und Deckung, tötet aber nie allein – auch nicht, wer verwundbar oder markiert ist. */
export function drain(w: World, a: Actor, h: Actor, share: number, keep: number, element: Element = 'shadow') {
  const more = (w.has(h, 'vulnerable') ? 1.25 : 1) * (w.has(h, 'mark') ? 1.2 : 1) * (w.has(a, 'empower') ? 1.3 : 1), v = Math.min(h.stats.maxHp * share, h.hp + h.shield - Math.max(1, h.hp * keep)) / more;
  return v > 0 ? w.damage(a, h, { amount: v, flat: true, dot: true, element, unblockable: true }) : 0;
}
/** Feld einer durchgehenden Bahn: Die Fuge entspricht dem Heldenradius, damit Nachbarfelder nicht doppelt treffen. */
const slab = (l: number, w: number) => ({ k: 'rect' as const, l: l - 0.9, w, offset: 0.45 });
/** Riss: Der Boden bricht als wandernde Linie auf. */
function rift(w: World, a: Actor, x: number, z: number, dir: number, arm: number, o: Partial<AreaOpts> = {}) {
  const l = lane(w, x, z, dir, 0, 15), step = 2.4;
  for (let d = 0; d < l.len; d += step) area(w, a, { x: x + Math.sin(dir) * d, z: z + Math.cos(dir) * d, rot: dir, shape: slab(step, 1.5), look: 'void_rift_line', element: 'shadow', arm: arm + d * 0.055, dmg: 1, knockback: 0.8, ...o });
}
/** Strahlen aus dem Herzen, die sich drehen. Der blasse Kegel davor zeigt, wohin sie wandern. */
export function voidBeams(w: World, a: Actor, n: number, o: { arm: number; life: number; turn: number; dmg: number; start?: number }) {
  const r = arenaOf(w, a).r + 2, start = o.start ?? w.rng.range(0, 6.283), lead = 0.44, side = Math.sign(o.turn);
  const spin = { onTick: (_: World, z: { rot: number }, dt: number) => { z.rot += o.turn * dt; } };
  for (let i = 0; i < n; i++) {
    const rot = start + (i / n) * Math.PI * 2, base = { x: a.x, z: a.z, element: 'arcane' as Element, arm: o.arm, life: o.life, follow: a.id, mem: spin };
    area(w, a, { ...base, rot, shape: { k: 'rect', l: r, w: 1.1 }, look: 'void_beam', every: 0.5, dmg: o.dmg, tags: ['beam'] });
    area(w, a, { ...base, rot: rot + side * (lead / 2 + 0.02), shape: { k: 'cone', r, arc: lead }, look: 'void_beam_lead', tags: ['beam', 'danger'] });
  }
}

const echo = { anim: 'castUp' as const, telegraph: null, turn: 1.2, recover: 0.6, tags: ['heavy', 'echo'] };
reg(Abilities,
  // ---------------------------------------------------------------- Eigene Angriffe
  heavy('eh_lash', 'Leerensense', 4.4, 0.9, 2, { element: 'shadow', anim: 'sweep', turn: 2.2, recover: 0.5, hits: [{ at: 0.04, shape: { k: 'cone', r: 5.4, arc: 2.5 }, damage: 1.15, heavy: true, knockback: 1.6, fx: 'void_sweep' }] }),
  // Kern birst, dann wachsen sechs Dornenreihen nach außen; zwischen ihnen ist Platz.
  heavy('eh_thorns', 'Leerendornen', 6, 0.95, 7, { element: 'shadow', anim: 'castGround', aim: 'self', turn: 0, recover: 0.6, hits: [{ at: 0, shape: { k: 'circle', r: 3.3 }, damage: 1.2, heavy: true, knockback: 1.8, fx: 'thorn_burst' }], onActive: ({ w, a, aim }) => {
    const off = aim + w.rng.range(0, 1); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const an = off + (i / 6) * Math.PI * 2, d = 4.6 + k * 2.3; area(w, a, { x: a.x + Math.sin(an) * d, z: a.z + Math.cos(an) * d, shape: { k: 'circle', r: 1 + k * 0.2 }, look: 'void_thorn', element: 'shadow', arm: 0.8 + k * 0.22, dmg: 0.9, status: [{ id: 'weaken', dur: 3 }] }); }
  } }),
  // Ringe mit breiten Lücken; später folgt der Gegenring genau in die Lücken.
  heavy('eh_nova', 'Novaringe', 11, 1, 9, { element: 'arcane', anim: 'shout', aim: 'self', turn: 0, recover: 0.8, telegraph: { k: 'circle', r: 1.9 }, onActive: ({ w, a }) => {
    const o = { look: 'heart_ring', element: 'arcane' as const, width: 1.7, delay: 0.5, dmg: 1.05, heavy: true, knockback: 0.8 }, inward = late(a) && w.rng.chance(0.4), out = [2, 6.2, 10.4], gap = [4.1, 8.3, 12.5];
    ringWave(w, a, { ...o, arm: 0.8, radii: inward ? [...out].reverse() : out }); if (late(a)) ringWave(w, a, { ...o, look: 'heart_counter_ring', arm: 2.5, radii: inward ? [...gap].reverse() : gap }); shake(w, a, 0.5);
  } }),
  // Langsame Kugeln in sich drehenden Armen: mitlaufen oder zwischen den Armen hindurch. Der Zielende steht zuerst in einer Lücke.
  heavy('eh_spiral', 'Spiralgesang', 13, 0.9, 15, { element: 'arcane', anim: 'channel', aim: 'self', turn: 0, active: 3.2, recover: 0.9, telegraph: { k: 'circle', r: 1.9 }, onStart: ({ w, a }) => { a.mem.spin = w.rng.chance(0.5) ? 1 : -1; }, onTick: ({ w, a, aim }, t, dt) => {
    if (Math.floor(t / 0.17) === Math.floor((t - dt) / 0.17)) return; const arms = late(a) ? 3 : 2;
    for (let i = 0; i < arms; i++) shot(w, a, { look: 'heart_orb', element: 'arcane', dir: aim + a.mem.spin * t * 1.7 + ((i + 0.5) / arms) * Math.PI * 2, speed: 4.8, dmg: 0.4, radius: 0.38, life: 3.2, knockback: 0.3 });
  } }),
  heavy('eh_rifts', 'Rissreihen', 13, 0.9, 8, { element: 'shadow', turn: 1.6, telegraph: { k: 'rect', l: 5, w: 1.5 }, onActive: ({ w, a, aim, target }) => {
    const sx = Math.cos(aim), sz = -Math.sin(aim); for (const s of [-3.6, 0, 3.6]) rift(w, a, a.x + sx * s, a.z + sz * s, aim, 0.8 + Math.abs(s) * 0.07); shake(w, a, 0.5);
    if (late(a) && target) { const c = lane(w, target.x, target.z, aim + Math.PI / 2, 8, 0); rift(w, a, c.x, c.z, aim + Math.PI / 2, 1.8); }
  } }),
  // Faltet sich zum fernsten Helden: Niemand steht hier hinten in Sicherheit. Der Austritt ist angekündigt, die Narbe am alten Ort bleibt.
  heavy('eh_fold', 'Faltung', 16, 0.85, 7, { element: 'shadow', anim: 'castUp', telegraph: null, turn: 0, active: 0.1, recover: 0.5, onStart: ({ w, a }) => {
    const t = aliveHeroes(w).reduce((f, h) => (dist(h.x, h.z, a.x, a.z) > dist(f.x, f.z, a.x, a.z) ? h : f), a), ar = arenaOf(w, a), d = dist(t.x, t.z, ar.x, ar.z), p = arenaPoint({ w, arena: ar }, Math.atan2(t.x - ar.x, t.z - ar.z), Math.min(d, ar.r - a.radius - 0.6), a.radius); a.mem.foldTo = p;
    area(w, a, { ...p, shape: { k: 'circle', r: 2.7 }, look: 'fold_exit', element: 'shadow', arm: 0.98, dmg: 1.25, heavy: true, knockback: 1.6 });
  }, onActive: ({ w, a }) => { const p = a.mem.foldTo, x = a.x, z = a.z; if (p && blink(w, a, p.x, p.z, arenaOf(w, a), 'heart_fold') && late(a)) area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'fold_scar', element: 'shadow', arm: 0.9, life: 4, every: 0.6, dmg: 0.4 }); } }),
  // ---------------------------------------------------------------- Echos: Erinnerungen an die vier Bosse
  heavy('eh_echo_stag', 'Echo: Geistersturm', 15, 0.85, 6, { ...echo, element: 'spirit', onActive: ({ w, a }) => {
    const run = (x: number, z: number, dir: number, arm: number) => { const l = lane(w, x, z, dir, 12, 12), life = l.len / 24; area(w, a, { x: l.x, z: l.z, rot: dir, shape: { k: 'rect', l: l.len, w: 2.6 }, look: 'echo_stag_lane', element: 'spirit', arm, life, tags: ['danger'], mem: { onArm: (q: World) => { const o = q.actor(a.id); if (o) shot(q, o, { x: l.x, z: l.z, look: 'echo_stag', element: 'spirit', dir, speed: 24, dmg: 1.3, radius: 0.95, life, pierce: 9, heavy: true, knockback: 2, unblockable: true }); } } }); };
    for (const h of spread(w, 2.5)) { const d = w.rng.range(0, 6.283); run(h.x, h.z, d, 1.05); if (late(a)) run(h.x + h.vx * 0.6, h.z + h.vz * 0.6, d + 1.9, 1.75); }
  } }),
  heavy('eh_echo_guardian', 'Echo: Torwelle', 13, 1, 6, { ...echo, anim: 'slam', telegraph: { k: 'rect', l: 4, w: 2.2 }, onActive: ({ w, a, aim }) => { for (const o of late(a) ? [-0.95, -0.48, 0, 0.48, 0.95] : [-0.55, 0, 0.55]) groundWave(w, a, aim + o, { look: 'echo_wave', element: 'physical', len: 14, width: 2.1, speed: 11, arm: 0.7, dmg: 1.15, heavy: true, knockback: 1.2 }); shake(w, a, 0.7); } }),
  // Flutwand quer durch die Arena mit zwei Lücken, eine davon nahe am Ziel
  heavy('eh_echo_oracle', 'Echo: Flutwand', 15, 0.9, 6, { ...echo, element: 'ice', onActive: ({ w, a, target }) => {
    const ar = arenaOf(w, a), dir = w.rng.range(0, 6.283), fx = Math.sin(dir), fz = Math.cos(dir), t = target ?? a, row = 2.4, gw = 2.1, mine = (t.x - ar.x) * fz - (t.z - ar.z) * fx, g1 = clamp(mine + (w.rng.chance(0.5) ? 1 : -1) * w.rng.range(2.5, 4.5), -ar.r * 0.6, ar.r * 0.6), g2 = g1 > 0 ? g1 - ar.r * 0.75 : g1 + ar.r * 0.75, lo = Math.min(g1, g2), hi = Math.max(g1, g2);
    for (let d = -ar.r, i = 0; d < ar.r; d += row, i++) {
      const c = Math.sqrt(Math.max(0, ar.r ** 2 - (d + row / 2) ** 2)) + 0.5;
      for (const [from, to] of [[-c, lo - gw], [lo + gw, hi - gw], [hi + gw, c]] as const) if (to - from > 0.4) { const m = (from + to) / 2; area(w, a, { x: ar.x + fx * d + fz * m, z: ar.z + fz * d - fx * m, rot: dir, shape: slab(row, to - from), look: 'echo_flood', element: 'ice', arm: 1.25 + i * 0.26, dmg: 1.05, heavy: true, knockback: 1.4, status: [{ id: 'wet', dur: 5 }, { id: 'chill', dur: 2 }] }); }
    }
  } }),
  heavy('eh_echo_tyrant', 'Echo: Schmiedehammer', 15, 0.9, 6, { ...echo, element: 'fire', onActive: ({ w, a }) => {
    const hammer = (x: number, z: number, arm: number) => { area(w, a, { x, z, shape: { k: 'circle', r: 2.9 }, look: 'echo_hammer', element: 'fire', arm, dmg: 1.5, heavy: true, knockback: 1.8, status: [{ id: 'burn', dur: 3 }] }); area(w, a, { x, z, shape: { k: 'ring', r: 6.6, inner: 5 }, look: 'echo_shockring', element: 'fire', arm: arm + 0.55, dmg: 0.8 }); area(w, a, { x, z, shape: { k: 'circle', r: 1.7 }, look: 'echo_embers', element: 'fire', arm: arm + 0.3, life: 4, every: 0.7, dmg: 0.3 }); };
    for (const h of spread(w, 4)) { hammer(h.x, h.z, 1.2); if (late(a)) hammer(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 2.3); }
  } }),
  // ---------------------------------------------------------------- Mechaniken
  heavy('eh_dusk', 'Finsternis', 99, 1.4, 0, { element: 'shadow', anim: 'roar', aim: 'self', turn: 0, telegraph: null, recover: 0.6, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => { a.mem.duskAt = w.state.time; w.emit({ type: 'fx', fx: 'eclipse_dusk', x: a.x, z: a.z, r: arenaOf(w, a).r, element: 'shadow' }); } }),
  heavy('eh_beams', 'Leerenstrahlen', 99, 1.1, 19, { element: 'arcane', anim: 'channel', aim: 'self', turn: 0, telegraph: { k: 'circle', r: 1.9 }, unblockable: true, recover: 0.6, onActive: ({ w, a }) => { voidBeams(w, a, 3, { arm: 1.1, life: 7.5, turn: w.rng.chance(0.5) ? 0.34 : -0.34, dmg: 0.6 }); shake(w, a, 0.8); } }),
  // Verschlossen: bricht nur, wenn beide Siegel voll sind; sonst stürzt die Leere über alle herein.
  heavy('eh_sealed', 'Zwei Schatten', 99, 13, 0, { element: 'arcane', anim: 'channel', aim: 'self', turn: 0, telegraph: null, unblockable: true, active: 0.3, recover: 1.4, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    w.emit({ type: 'fx', fx: 'heart_collapse', x: a.x, z: a.z, r: 16, element: 'arcane' }); shake(w, a, 1.4);
    for (const h of aliveHeroes(w)) { drain(w, a, h, 0.5, 0.1, 'arcane'); w.push(h, Math.atan2(h.x - a.x, h.z - a.z), 3); } w.status(a, 'empower', 8, { src: a });
  } }),
);
reg(Enemies, bossDef('eclipse_heart', 'Das Herz der Eclipse', 'Was zurückblieb', 'Jeder Tod der Wanderer ließ etwas hier. Es hat gelernt, zu schlagen.', 'Es war nie ein Feind. Es war alles, was die Wanderer zurückließen, um noch einmal aufstehen zu können.', {
  hp: 11000, power: 20, armor: 35, speed: 3, radius: 1.5, scale: 2.4, poise: 560, xp: 1200, resist: { shadow: 0.25, arcane: 0.1, spirit: -0.15 },
  abilities: ['eh_lash', 'eh_thorns', 'eh_nova', 'eh_spiral', 'eh_rifts', 'eh_fold', 'eh_echo_stag', 'eh_echo_guardian', 'eh_echo_oracle', 'eh_echo_tyrant', 'eh_dusk', 'eh_beams', 'eh_sealed'],
}));
