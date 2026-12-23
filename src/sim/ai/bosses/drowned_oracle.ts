/**
 * Das Ertrunkene Orakel: Fernkämpferin, deren Vorzeichen („Omen“) nacheinander eintreffen.
 * Flutwellen mit Lücke, Spiegelbilder, Ertränkte Stille (Luftblasen) und der Blick (kreisende Strahlen).
 * Laufende Mechaniken stehen in actor.mem: tides, images, beams.
 */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { Abilities, Brains } from '../../registry';
import { angleTo, dist } from '../../../core/math';
import { shapeHits } from '../../combat/actions';
import { addShield, area, bark, blink } from '../kit';
import { navOf } from '../nav';
import { clearOrder, giveOrder, type OrderPoint } from '../orders';
import { visibleHeroes } from '../senses';
import { activeHeroes, aliveHeroes, heroNear } from '../util';
import { isGroup } from '../../party';
import { arenaOf, arenaPoint, defineBoss, every, expose, force, stalk, toCenter, type Boss } from './core';

/** Unsichtbare sieht auch sie nicht: Tränen, Geysire und Abbilder zielen nur auf sichtbare Helden. */
export { visibleHeroes } from '../senses';

/** Wer die Mechaniken trägt: in der Gruppe nur Anwesende. Ein Getrennter steht reglos da und darf weder Lücken verschieben noch Rätsel verderben. */
const bearers = (w: World): Actor[] => { const here = activeHeroes(w); return here.length ? here : aliveHeroes(w); };

// ---------------------------------------------------------------- Flutwelle
/** d = Laufrichtung, g = seitlicher Versatz der Lücke, h = halbe Lückenbreite, t0 = Aufbruch, from/to = empfohlener Abschnitt der Gasse */
interface Tide { d: number; g: number; h: number; v: number; t0: number; end: number; from: number; to: number }
const CREST = 1.3, COLUMN = 2;
export const TIDE_WARN = 1.6;
const reach = (r: number) => r + 1;
/** Seitlicher und vorderer Abstand eines Punktes von der Arenamitte, bezogen auf die Laufrichtung */
const offsets = (c: { x: number; z: number }, d: number, x: number, z: number) => { const fx = Math.sin(d), fz = Math.cos(d), dx = x - c.x, dz = z - c.z; return { side: dx * fz - dz * fx, along: dx * fx + dz * fz }; };

/** Eine Wasserwand aus nebeneinander laufenden Bahnen quer durch die Arena. Nur die Gasse (tide_gap) bleibt trocken. */
export function tide(w: World, a: Actor, o: { d: number; g: number; h?: number; wait?: number; v?: number; from?: number; to?: number }) {
  const c = arenaOf(w, a), R = reach(c.r), h = o.h ?? 2.3, v = o.v ?? 6.6, warn = TIDE_WARN + (o.wait ?? 0), fx = Math.sin(o.d), fz = Math.cos(o.d), seen: number[] = [], total = warn + (2 * R) / v;
  const spec = { amount: 1.2 * a.stats.power, flat: true, element: 'ice' as const, heavy: true, knockback: 2.6, unblockable: true, status: [{ id: 'wet' as const, dur: 7 }], tags: ['aoe', 'tide'] };
  const roll = (w2: World, z: Zone, dt: number) => {
    z.x += fx * v * dt; z.z += fz * v * dt;
    for (const t of w2.query(z.x, z.z, COLUMN + CREST, (b) => b.team !== z.team && !seen.includes(b.id) && shapeHits(z.shape, z.x, z.z, z.rot, b.x, b.z, b.radius * 0.6))) { seen.push(t.id); w2.damage(w2.actor(z.ownerId) ?? null, t, { ...spec, x: t.x - fx, z: t.z - fz }); }
  };
  for (const s of [-1, 1]) for (let q = o.g + s * (h + COLUMN / 2); q * s - COLUMN / 2 < R; q += s * COLUMN) {
    const inner = Math.max(0, Math.abs(q) - COLUMN / 2); if (inner >= R) continue; const half = Math.sqrt(R * R - inner * inner);
    w.spawnZone({ look: 'tidal_wave', element: 'ice', team: a.team, ownerId: a.id, x: c.x - fx * half + fz * q, z: c.z - fz * half - fx * q, rot: o.d, shape: { k: 'rect', l: CREST, w: COLUMN }, arm: warn + (R - half) / v, life: (2 * half) / v, tags: ['aoe', 'global', 'tide'], mem: { onTick: roll } });
  }
  w.spawnZone({ look: 'tide_gap', element: 'spirit', team: 'heroes', ownerId: a.id, x: c.x - fx * R + fz * o.g, z: c.z - fz * R - fx * o.g, rot: o.d, shape: { k: 'rect', l: 2 * R, w: h * 2 }, arm: 0, life: total, tags: ['tide', 'global'] });
  const now = w.state.time; (a.mem.tides ??= []).push({ d: o.d, g: o.g, h, v, t0: now + warn, end: now + total, from: o.from ?? -0.7, to: o.to ?? 0.7 } satisfies Tide);
}
/** Lücke in erreichbarer Nähe der Helden; stehen sie weit auseinander, rückt sie zwischen beide, in der Gruppe in den Schwerpunkt. */
export function gapFor(w: World, a: Actor, d: number, spread: number): number {
  const c = arenaOf(w, a), sides = bearers(w).map((h) => offsets(c, d, h.x, h.z).side), lo = Math.max(-c.r, Math.min(c.r, ...sides)), hi = Math.min(c.r, Math.max(-c.r, ...sides)), mid = (lo + hi) / 2, max = c.r * 0.6, free = Math.max(0, Math.min(spread, 7.5 - (hi - lo) / 2));
  if (isGroup(w) && sides.length) { const m = sides.reduce((n, s) => n + s, 0) / sides.length, edge = Math.min(max, c.r - 4); return Math.max(-edge, Math.min(edge, m + w.rng.range(-free, free))); }
  return Math.max(-max, Math.min(max, mid + w.rng.range(-free, free)));
}
/** Zusätzliche Vorwarnzeit, wenn ein Held in einer großen Arena weit bis zur Gasse laufen muss */
function mercy(w: World, a: Actor, d: number, g: number): number {
  const c = arenaOf(w, a);
  // In der Gruppe liegt die Gasse bei der Mehrheit: Für den Abgesprengten zählt sein ganzer Weg und wann die Welle gerade ihn erreicht.
  if (isGroup(w)) return Math.max(0, ...bearers(w).map((h) => { const o = offsets(c, d, h.x, h.z); return 0.6 + (Math.abs(o.side - g) - 2) / 5 - TIDE_WARN - Math.min(0.8, Math.max(0, (o.along + c.r - CREST) / 6.6)); }));
  const far = Math.max(0, ...aliveHeroes(w).map((h) => Math.min(c.r, Math.abs(offsets(c, d, h.x, h.z).side - g)))); return Math.max(0, 0.6 + (far - 2) / 5 - TIDE_WARN - 0.8);
}
export function surge(w: World, a: Actor, d: number) { const g = gapFor(w, a, d, 5); tide(w, a, { d, g, wait: mercy(w, a, d, g) }); }
/** Zwei gegenläufige Wellen: zwischen beiden bleibt Zeit, von einer Gasse zur anderen zu wechseln. */
export function crossTide(w: World, a: Actor, d: number) {
  const g = gapFor(w, a, d, 3.5), max = arenaOf(w, a).r * 0.6, hop = w.rng.range(2.4, 4.2) * (g > 0 ? -1 : 1), g2 = Math.max(-max, Math.min(max, g + hop)), wait = mercy(w, a, d, g);
  tide(w, a, { d, g, wait, from: -0.55, to: 0.05 }); tide(w, a, { d: d + Math.PI, g: -g2, wait: wait + 2.3, from: -0.1, to: 0.6 });
}
const frontOf = (t: Tide, R: number, now: number) => -R + t.v * (now - t.t0);

// ---------------------------------------------------------------- Spiegelbilder
/** Lebensdauer; Lebenspunkte als Anteil des Orakels, damit sie auf jedem Schwierigkeitsgrad gleich zerbrechlich sind */
const IMAGE_LIFE = 20, IMAGE_HP = 0.011;
/** Orakel und Abbilder tauchen auf zufällig vertauschten Plätzen im Kreis auf. */
export function mirrors(w: World, a: Actor) {
  const c = arenaOf(w, a), up = bearers(w).length, n = Math.max(2, up === 2 ? 3 : Math.min(4, up)), base = w.rng.range(0, 6.283), real = w.rng.int(0, n), at = Array.from({ length: n + 1 }, (_, i) => arenaPoint({ w, arena: c }, base + (i / (n + 1)) * Math.PI * 2, c.r * 0.55, a.radius));
  blink(w, a, at[real]!.x, at[real]!.z, c, 'tide_step', 'ice'); a.facing = angleTo(a.x, a.z, c.x, c.z);
  a.mem.images = at.filter((_, i) => i !== real).map((p) => { const s = w.spawnSummon('mirror_image', a, p.x, p.z, IMAGE_LIFE); s.facing = angleTo(p.x, p.z, c.x, c.z); s.stats.maxHp = s.hp = Math.round(a.stats.maxHp * IMAGE_HP); s.mem.alert = true; w.emit({ type: 'fx', fx: 'mirror_rise', x: p.x, z: p.z, r: 1.4, element: 'ice' }); return s.id; }); a.mem.faded = 0; a.mem.hpSeen = 0; a.mem.due = undefined;
}
/** Zerbrochene Abbilder bersten kalt, verblasste kehren in das Orakel zurück. */
function watchImages(b: Boss): boolean {
  const { w, a, m } = b, ids = m.images as number[] | undefined; if (!ids?.length) return false; const left: number[] = [];
  for (const id of ids) {
    const s = w.actor(id); if (s && !s.dead) { left.push(id); continue; } if (!s || s.mem.life <= 0) { m.faded++; continue; }
    area(w, a, { x: s.x, z: s.z, shape: { k: 'circle', r: 2.7 }, look: 'mirror_burst', element: 'ice', arm: 0.8, dmg: 0.7, knockback: 1.2, status: [{ id: 'chill', dur: 4, stacks: 2 }] });
  }
  m.images = left; if (left.length) { m.taken = 0.3; if (a.hp < (m.hpSeen ?? 0) - 1 && every(b, 'ward', 0.5, 0)) w.emit({ type: 'fx', fx: 'mirror_ward', x: a.x, z: a.z, r: a.radius + 0.6, element: 'ice' }); m.hpSeen = a.hp; return true; }
  if (m.faded) { addShield(w, a, a.stats.maxHp * 0.03 * m.faded); bark(w, a, 'Alle meine Spiegelbilder kommen zu mir zurück.'); } else expose(w, a, 5, 'Nein … welches Spiegelbild war ich?'); return false;
}
function dismissImages(w: World, a: Actor) { for (const id of (a.mem.images ?? []) as number[]) { const s = w.actor(id); if (s && !s.dead) { s.dead = true; s.action = null; w.emit({ type: 'fx', fx: 'summon_fade', x: s.x, z: s.z, r: 1, element: 'ice' }); } } a.mem.images = []; }
/** Abbilder gleiten stumm umher und werfen nur matte Tropfen; allein das Original weint, peitscht und ruft Geysire. */
Brains.add('mirror_image', (w, a) => {
  const m = a.mem, i = a.intent, now = w.state.time, t = visibleHeroes(w, a).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0]; m.alert = true; m.next ??= now + w.rng.range(1.2, 2.8); if (!t || a.action) return;
  const dir = angleTo(a.x, a.z, t.x, t.z), gap = dist(a.x, a.z, t.x, t.z); i.face = dir;
  if (now >= m.next) { m.next = now + w.rng.range(2.6, 3.8); i.cast = 'do_echo'; i.targetId = t.id; i.aimX = t.x; i.aimZ = t.z; return; }
  m.side ??= a.id % 2 ? 1 : -1; const vx = Math.cos(dir) * m.side + (gap < 4 ? -Math.sin(dir) * 0.5 : 0), vz = -Math.sin(dir) * m.side + (gap < 4 ? -Math.cos(dir) * 0.5 : 0);
  if (navOf(w).walkable(a.x, a.z, a.x + vx * 1.5, a.z + vz * 1.5, a.radius)) { i.mx = vx; i.mz = vz; i.speed = 0.5; } else m.side = -m.side;
});

// ---------------------------------------------------------------- Ertränkte Stille
export const DROWN = 3.6;
const BUBBLE = 2;
/** Flutet die Arena; nur in den Luftblasen lässt sich atmen. */
export function drown(w: World, a: Actor) {
  const c = arenaOf(w, a), up = aliveHeroes(w).length, n = up > 2 ? 4 : c.r > 15 ? 3 : Math.min(3, up + 1), range = c.r + 3, base = w.rng.range(0, 6.283), pts = Array.from({ length: n }, (_, i) => ({ ...arenaPoint({ w, arena: c }, base + (i / n) * Math.PI * 2, c.r * 0.52), r: BUBBLE }));
  w.state.zones = w.state.zones.filter((z) => !(z.ownerId === a.id && z.mem.spec && z.shape.k === 'circle' && pts.some((p) => dist(p.x, p.z, z.x, z.z) < BUBBLE + (z.shape as { r: number }).r))); // keine Quelle in einer Blase
  for (const p of pts) w.spawnZone({ look: 'safe_bubble', element: 'spirit', team: 'heroes', ownerId: a.id, x: p.x, z: p.z, shape: { k: 'circle', r: BUBBLE }, arm: 0, life: DROWN + 0.5, tags: ['bubble'] });
  giveOrder(w, { kind: 'safe', points: pts, r: BUBBLE, dur: DROWN + 0.2, by: a.id });
  area(w, a, { x: c.x, z: c.z, shape: { k: 'circle', r: range }, look: 'drowning_flood', element: 'ice', arm: DROWN, life: 0.8, tags: ['global', 'flood'], mem: { onArm: (w2: World, z: Zone) => {
    const o = w2.actor(z.ownerId); if (!o || o.dead) return; const up = bearers(w2); let safe = 0, wet = 0; w2.emit({ type: 'fx', fx: 'flood_burst', x: z.x, z: z.z, r: c.r, element: 'ice' }); w2.emit({ type: 'shake', x: z.x, z: z.z, power: 1 });
    for (const h of aliveHeroes(w2)) if (pts.some((p) => dist(p.x, p.z, h.x, h.z) <= BUBBLE + 0.25)) { if (up.includes(h)) safe++; } else if (dist(z.x, z.z, h.x, h.z) <= range) { if (up.includes(h)) wet++; w2.damage(o, h, { amount: h.stats.maxHp * 0.42, flat: true, element: 'ice', heavy: true, unblockable: true, canCrit: false, status: [{ id: 'wet', dur: 8 }, { id: 'silence', dur: 3 }] }); }
    if (safe && !wet) expose(w2, o, 4, 'Ihr atmet … noch immer?');
  } } });
}

// ---------------------------------------------------------------- Blick
export const GAZE = { warn: 1.5, life: 10, turn: 0.42 };
/** Zwei gegenüberliegende Strahlen kreisen um das Orakel. Nah bei ihr ist der Weg kurz. */
export function gaze(w: World, a: Actor) {
  const c = arenaOf(w, a), t = heroNear(w, a.x, a.z), rot = (t ? angleTo(a.x, a.z, t.x, t.z) : 0) + Math.PI / 2, s = w.rng.chance(0.5) ? 1 : -1, turn = (_: World, z: Zone, dt: number) => { z.rot += s * GAZE.turn * dt; };
  a.mem.turn = s; a.mem.beams = [0, Math.PI].map((k) => area(w, a, { x: a.x, z: a.z, rot: rot + k, shape: { k: 'rect', l: c.r + 3, w: 1.5, offset: 0.6 }, look: 'gaze_beam', element: 'arcane', arm: GAZE.warn, life: GAZE.life, every: 0.45, dmg: 0.42, follow: a.id, tags: ['global', 'gaze'], mem: { onTick: turn } }).id);
}
/** Gegenflut zum Blick: Das Wasser teilt sich an ihr. Jede Gasse steht quer zu den Strahlen, wenn die Welle die Mitte erreicht. */
function gazeTides(b: Boss) {
  const { w, a, m, arena } = b, rot = w.state.zones.find((z) => z.id === m.beams?.[0])?.rot ?? 0, v = 6.6;
  for (const k of [0, 1]) { const wait = k * 2.6, d = rot + m.turn * GAZE.turn * (TIDE_WARN + wait + reach(arena.r) / v) + Math.PI / 2 + k * Math.PI; tide(w, a, { d, g: offsets(arena, d, a.x, a.z).side || 0, h: 2.6, wait, v }); }
}
function endGaze(b: Boss) { const ids = b.m.beams as number[]; b.w.state.zones = b.w.state.zones.filter((z) => !ids.includes(z.id)); b.m.beams = undefined; clearOrder(b.w); }

// ---------------------------------------------------------------- Lagebefehle
/** Zeigt Begleitern den sicheren Ort: Gasse der nächsten Welle und/oder Mitte zwischen den Strahlen. */
function guide(b: Boss) {
  const { w, a, m, now, arena } = b, R = reach(arena.r); if (m.tides?.length) m.tides = (m.tides as Tide[]).filter((t) => now < t.end);
  const hs = aliveHeroes(w), next = ((m.tides ?? []) as Tide[]).find((t) => { const f = frontOf(t, R, now); return hs.some((h) => offsets(arena, t.d, h.x, h.z).along > f - 0.8); }), beam = m.beams ? w.state.zones.find((z) => z.id === m.beams[0]) : undefined, points: OrderPoint[] = [], n = navOf(w);
  // Rollt eine Welle, liegt der sichere Fleck dicht an ihr: Dort trifft jede Gasse auf den Raum zwischen den Strahlen.
  if (beam) for (const s of [1, -1]) for (const k of [0, 0.35, -0.35, 0.7, -0.7]) { const an = beam.rot + s * (Math.PI / 2) + k, d = next ? a.radius + 0.85 : 3.3, x = a.x + Math.sin(an) * d, z = a.z + Math.cos(an) * d; if (!n.fits(x, z, 0.4)) continue; points.push({ x, z, r: 1 }); break; }
  else if (next) { const fx = Math.sin(next.d), fz = Math.cos(next.d); for (let s = next.from * R; s <= next.to * R; s += 2) { const x = arena.x + fx * s + fz * next.g, z = arena.z + fz * s - fx * next.g; if (n.fits(x, z, 0.4) && dist(x, z, a.x, a.z) > a.radius + 0.7) points.push({ x, z, r: 1.6 }); } }
  if (points.length) giveOrder(w, { kind: 'safe', points, r: points[0]!.r, dur: 0.2, by: a.id });
}

// ---------------------------------------------------------------- Vorzeichen
const OMENS: Record<number, { id: string; line: string }[]> = {
  2: [{ id: 'do_mirrors', line: 'Seht ihr mich? Seht ihr mich? Seht ihr mich?' }, { id: 'do_drown', line: 'Das Wasser steigt! Nur in den Blasen gibt es noch Luft!' }],
  3: [{ id: 'do_gaze', line: 'Mein Blick kreist, bis er jeden von euch gefunden hat.' }, { id: 'do_drown', line: 'Das Wasser kommt zurück! Sucht euch wieder eine Luftblase!' }],
};
function omen(b: Boss) {
  const { w, a, m } = b, list = OMENS[b.phase]!; if (!m.due) m.omens = (m.omens ?? 0) + 1; const o = list[m.omens % 2 === 1 ? 0 : 1]!, d = Abilities.get(o.id); if (o.id === 'do_mirrors') m.due = true; else toCenter(b, 'tide_step');
  force(b, o.id); bark(w, a, o.line); m.next = b.now + d.windup + d.active + d.recover + 1; m.crossed = 0;
}
defineBoss({
  id: 'drowned_oracle', intro: 'Ich habe euch schon sterben sehen. Es ging ganz leise.', lines: ['Der Spiegel zerbricht. Zählt ruhig nach, wie oft ihr mich jetzt seht.', 'Dann seht euch an, was ich gesehen habe! SEHT HIN!'], death: 'Das … habe ich nicht … kommen sehen.',
  keep: 6, rest: [[1.2, 1.9], [1, 1.6], [0.8, 1.4]], speed: [0.9, 1, 1.1], arena: [0, 1, 2], eclipse: [0.2, 0.45, 0.8],
  moves: [
    { id: 'do_tears', w: 3.5, min: 2 }, { id: 'do_lash', w: 5, max: 3.6, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['do_fade'] : []) },
    { id: 'do_geysers', w: 3, when: calm }, { id: 'do_tide', w: 2.6, phases: [1, 2], when: calm }, { id: 'do_crosstide', w: 3.2, phases: [3], when: calm },
    { id: 'do_undertow', w: 2.2, phases: [2, 3], when: calm }, { id: 'do_fade', w: 3, max: 2.6 },
  ],
  onPhase(b) { dismissImages(b.w, b.a); b.m.tides = []; b.m.beams = undefined; b.m.omens = 0; b.m.due = undefined; b.m.ev_omen = b.now + 5; },
  tick(b) {
    const { w, a, m } = b, act = a.action, many = watchImages(b);
    if (m.beams && act?.id !== 'do_gaze') endGaze(b);
    guide(b);
    if (act?.id === 'do_gaze' && act.phase === 'active' && !m.crossed && act.t > GAZE.warn + 2.2) { m.crossed = 1; gazeTides(b); }
    if (b.phase < 2 || act || many || m.queue.length || m.exposed > b.now || m.tides?.length) return;
    if (!m.due && !every(b, 'omen', b.phase === 2 ? 27 : 23)) return; // `due`: Das Taumeln hat die Spiegelbilder nur aufgeschoben
    omen(b); return true;
  },
  move(b) {
    const { w, a, arena } = b; const pace = [0.9, 1, 1.1][b.phase - 1]!; if (b.gap >= 3.6) { stalk(b, 6, pace); return; }
    // Zurückgleiten, am Rand seitlich vorbei
    a.intent.face = b.dir; const n = navOf(w), side = Math.sin(b.dir + Math.PI - angleTo(a.x, a.z, arena.x, arena.z)) > 0 ? -1 : 1;
    for (const k of [0, 0.6 * side, 1.2 * side, 1.8 * side]) { const an = b.dir + Math.PI + k, x = Math.sin(an), z = Math.cos(an); if (dist(a.x + x * 2, a.z + z * 2, arena.x, arena.z) > arena.r - 1 || !n.walkable(a.x, a.z, a.x + x * 2, a.z + z * 2, a.radius)) continue; a.intent.mx = x; a.intent.mz = z; a.intent.speed = 0.75 * pace; return; }
  },
  onEnd(w, a) { dismissImages(w, a); a.mem.beams = a.mem.due = undefined; a.mem.tides = []; },
});
/** Keine zweite Flächengefahr, solange eine Welle rollt. */
function calm(b: Boss) { return !b.m.tides?.length; }
