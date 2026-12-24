/**
 * Nesrin. Phase 1: Ihre Bahnen lehren, was Schatten ist. Phase 2: Von der Mitte aus zieht sie den großen Strahl durch die Arena; Steine schützen, zerbrechen aber.
 * Phase 3: Die Linse ist offen, sicher ist nur der Schatten der wandernden Spiegel.
 * Regelprobe: Fängt ein Standspiegel das große Licht, wirft er es 6 s weiter. Treffen zwei davon Nesrin zugleich, ist sie geblendet.
 */
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { TAU, angleTo, clamp01, dist, wrapAngle } from '../../../core/math';
import { DAWN, PASS, WIND } from '../../../data/bosses/light_keeper';
import { drain } from '../../../data/bosses/kit';
import { MIRROR_STEP, SHADE_LEN, addHeat, aimBeam, bounce, chipStone, freeBeam, inBeam, isShaded, setBeam, steerBeam, strikes } from '../../world/beam';
import { BACK } from '../../world/gen/canvas';
import { navOf, walkTo } from '../nav';
import { area } from '../kit';
import { rayLen } from '../light/kit';
import { clearOrder, giveOrder } from '../orders';
import { aliveHeroes } from '../util';
import { counsel, endZone, falter, zonesOf } from './captain';
import { arenaPoint, defineBoss, force, toCenter, type Boss } from './core';

/** So weit steht der Turm hinter dem Rand der Arena, wo die Karte keinen hat */ const TOWER = 6;
/** Rand des Zugs neben der Arena in rad */ const BESIDE = 0.25;
/** Halbmesser der Steine; so lange dauert es, bis zerbrochene wiederkommen: die einen bald, die anderen spät */ const STONE = 1.4, RISE = [8, 22] as const;
/** Pause zwischen zwei Zügen des Strahls, zwischen zweimal vollem Licht */ const TURN_EVERY = 8, DAWN_EVERY = 24;
/** Ein Spiegel wirft das Licht so lange weiter */ export const SHINE = 6; /** Fenster und Anteil am Leben, wenn sie geblendet ist; danach ruhen die Spiegel in Phase 3 */ export const BLIND = 6, BLIND_LOSS = 0.1, REST = 12;
/** Wandernde Schatten: Halbmesser, kurz vor dem vollen Licht */ export const SHADE = [2.7, 3.4] as const;
/** Im hellen Raum steigt die Hitze langsamer als im Strahl */ const BRIGHT = 0.42;

const inside = (b: Boss, i: { x: number; z: number }) => dist(i.x, i.z, b.arena.x, b.arena.z) < b.arena.r + 1.5;
export const stonesOf = (b: Pick<Boss, 'w' | 'arena'>) => b.w.state.interactables.filter((i) => i.kind === 'wind_stone' && inside(b as Boss, i));
export const mirrorsOf = (b: Pick<Boss, 'w' | 'arena'>) => b.w.state.interactables.filter((i) => i.kind === 'stand_mirror' && inside(b as Boss, i));
/** Stellt auf, was der Arena fehlt: Turmlicht, vier Steine, drei Standspiegel. */
function furnish(b: Boss) {
  const { w, a, arena } = b, room = w.room(arena.x, arena.z), put = (kind: 'wind_stone' | 'stand_mirror', an: number, d: number, more: Partial<Interactable>) => { const p = arenaPoint(b, an, d, 0.8); return w.addInteractable({ kind, x: p.x, z: p.z, rot: 0, radius: 0.7, state: 0, prompt: '', hold: 0, roomId: room, data: {}, ...more }); };
  if (!w.state.run.beam) setBeam(w, { x: arena.x + Math.sin(BACK) * (arena.r + TOWER), z: arena.z + Math.cos(BACK) * (arena.r + TOWER), a: BACK + Math.PI, w: 0 });
  if (!stonesOf(b).length && w.map.props.filter((p) => p.kind === 'wind_stone' && !p.hidden && inside(b, p)).length < 3) for (let i = 0; i < 4; i++) put('wind_stone', BACK + Math.PI / 4 + (i * Math.PI) / 2, arena.r * 0.55, { radius: STONE, data: { r: STONE, max: 3 } });
  for (let k = mirrorsOf(b).length; k < 3; k++) put('stand_mirror', BACK + [1.75, -1.75, Math.PI][k]!, arena.r * 0.84, { prompt: 'Spiegel drehen', hold: 0.5 });
  for (const i of mirrorsOf(b)) turnAway(b, i); steerBeam(w, a);
}
/** Zwei bis vier Züge, und er zeigt genau auf die Mitte: Gedreht wird nur in eine Richtung, also steht er immer davor. */
const turnAway = (b: Boss, i: Interactable) => { i.rot = wrapAngle(angleTo(i.x, i.z, b.arena.x, b.arena.z) - MIRROR_STEP * b.w.rng.int(2, 4)); };
/** Winkel vom Turm zur Mitte und bis neben die Arena */
function reach(b: Boss) { const t = b.w.state.run.beam!, d = Math.max(b.arena.r + 1, dist(t.x, t.z, b.arena.x, b.arena.z)); return { t, mid: angleTo(t.x, t.z, b.arena.x, b.arena.z), half: Math.asin(b.arena.r / d) + BESIDE }; }
/** Schwenkt den großen Strahl auf eine Seite neben der Arena (-1, 1) oder auf die Mitte (0) und lässt ihn dort. */
function park(b: Boss, side: number, speed: number) { const { t, mid, half } = reach(b), an = mid + side * half; b.m.side = side; aimBeam(b.w, t.x + Math.sin(an) * 30, t.z + Math.cos(an) * 30, { hold: 1e5, speed }); }

// ---------------------------------------------------------------- Phase 2: der Zug durch die Arena
function startPass(b: Boss) { const { w, m } = b, { half } = reach(b); m.passGo = false; m.pass = { until: b.now + PASS, hit: {}, stones: {} }; park(b, m.side > 0 ? -1 : 1, (half * 2) / PASS); w.emit({ type: 'shake', x: b.arena.x, z: b.arena.z, power: 0.4 }); }
function sweepArena(b: Boss) {
  const { w, a, m } = b, p = m.pass as { until: number; hit: Record<number, number>; stones: Record<number, true> } | null; if (!p) return; const t = w.state.run.beam!;
  for (const i of stonesOf(b)) if (i.state !== 2 && !p.stones[i.id] && inBeam(t, i.x, i.z)) { p.stones[i.id] = true; if (chipStone(w, i)) i.data.back = Math.round(b.now + RISE[(m.broken = (m.broken ?? 0) + 1) % 2]!); }
  // Ein Treffer je Zug, erst nach kurzer Zeit im Licht: Wer hindurchrollt oder hinter einem Stein steht, bleibt heil.
  for (const h of aliveHeroes(w)) { if (p.hit[h.id]! < 0) continue; if (!inBeam(t, h.x, h.z) || isShaded(w, h.x, h.z)) { p.hit[h.id] = 0; continue; } if ((p.hit[h.id] = (p.hit[h.id] ?? 0) + b.dt) < 0.3) continue; p.hit[h.id] = -1; w.emit({ type: 'fx', fx: 'tower_glare', x: h.x, z: h.z, r: 1, element: 'fire' }); w.damage(a, h, { amount: 1, element: 'fire', heavy: true, unblockable: true, status: [{ id: 'dazzled', dur: 2 }], tags: ['light'] }); }
  const z = zonesOf(w, a, 'tower_sweep')[0]; if (z) { const k = Math.round(clamp01(1 - (p.until - b.now) / PASS) * 20) / 20; if (z.progress !== k) z.progress = k; if (a.action?.id !== 'lk_turn') endZone(w, z.id); } if (b.now >= p.until) { m.pass = null; clearOrder(w); }
}
/** Zerbrochene Steine schieben sich wieder aus dem Sand. */
function regrow(b: Boss) { for (const i of stonesOf(b)) if (i.state === 2 && b.phase < 3 && b.now >= (i.data.back ?? 0) && !b.m.pass && !b.w.state.actors.some((h) => !h.dead && dist(h.x, h.z, i.x, i.z) < (i.data.r ?? STONE) + h.radius)) { i.state = 0; i.data.hits = 0; b.w.emit({ type: 'fx', fx: 'stone_rise', x: i.x, z: i.z, r: i.data.r ?? STONE, element: 'physical' }); } }
/** Wo Begleiter den Zug abwarten: hinter dem nächsten Stein, vom Turm aus gesehen */
function lee(b: Boss) { const t = b.w.state.run.beam!, l = stonesOf(b).filter((i) => i.state !== 2).map((i) => { const d = angleTo(t.x, t.z, i.x, i.z), k = Math.min(SHADE_LEN - 2, (i.data.r ?? STONE) + 1.1); return { x: i.x + Math.sin(d) * k, z: i.z + Math.cos(d) * k, r: 0.9 }; }).filter((p) => navOf(b.w).fits(p.x, p.z, 0.4)); if (l.length) giveOrder(b.w, { kind: 'safe', points: l, r: 0.9, dur: 0.4, by: b.a.id }); }

// ---------------------------------------------------------------- Phase 3: die offene Linse
function shades(b: Boss) {
  const { w, a, m, arena } = b, n = w.players.length > 2 ? 4 : 3; let l = zonesOf(w, a, 'mirror_shade'); const calm = a.action?.id === 'lk_dawn';
  if (!l.length) { for (let i = 0; i < n; i++) area(w, a, { x: arena.x, z: arena.z, shape: { k: 'circle', r: SHADE[0] }, look: 'mirror_shade', element: 'arcane', arm: 0, life: 9999, tags: ['mark', 'shade'] }); l = zonesOf(w, a, 'mirror_shade'); m.orbit = w.rng.range(0, TAU); }
  if (!calm) m.orbit += 0.2 * b.dt; const r = calm ? SHADE[1] : SHADE[0]; if ((l[0]!.shape as { r: number }).r !== r) for (const z of l) z.shape = { k: 'circle', r }; if (calm || w.state.tick % 3) return;
  // Sie ziehen Kreise, mal weiter, mal enger: So kommt jeder Schatten auch an ihr vorbei.
  l.forEach((z, i) => { const an = m.orbit + (i / l.length) * TAU, k = arena.r * (0.42 + 0.2 * Math.sin(m.orbit * 1.7 + i * 2.1)); z.x = arena.x + Math.sin(an) * k; z.z = arena.z + Math.cos(an) * k; });
}
function lens(b: Boss) {
  const { w, a, m } = b; let z = zonesOf(w, a, 'open_lens')[0]; if (!z) { z = area(w, a, { x: b.arena.x, z: b.arena.z, shape: { k: 'circle', r: b.arena.r + 2 }, look: 'open_lens', element: 'fire', arm: 0, life: 9999, tags: ['mark', 'global', 'light'] }); z.progress = 1; }
  const on = m.exposed > b.now && m.blindTo > b.now ? 0 : 1; if (z.progress !== on) { z.progress = on; z.tags = on ? ['mark', 'global', 'light'] : ['mark', 'global']; }
  for (const h of w.heroes) h.mem.heatRate = BRIGHT; shades(b);
}
function dawn(b: Boss): boolean {
  const { w, a, m, arena } = b; if (a.action?.id !== 'lk_dawn') { if (m.dawn) { m.dawn = 0; clearOrder(w); for (const z of zonesOf(w, a, 'dawn_flash')) endZone(w, z.id); } return false; } const l = zonesOf(w, a, 'mirror_shade');
  if (a.action.phase === 'windup') { giveOrder(w, { kind: 'safe', points: l.map((z) => ({ x: z.x, z: z.z, r: SHADE[1] * 0.8 })), r: SHADE[1] * 0.8, dur: 0.4, by: a.id }); return true; } if (m.dawn !== 1) return true; m.dawn = 2; clearOrder(w);
  w.emit({ type: 'fx', fx: 'dawn_burst', x: arena.x, z: arena.z, r: arena.r, element: 'fire' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.2 });
  for (const h of aliveHeroes(w)) if (!l.some((z) => dist(z.x, z.z, h.x, h.z) < SHADE[1] + h.radius * 0.5)) { drain(w, a, h, /* wer ganz allein kämpft, hat niemanden, der ihm aufhilft */ w.heroes.length > 1 ? 0.5 : 0.35, 0.05, 'fire'); addHeat(w, h, 100); w.status(h, 'dazzled', 3); } return true;
}

// ---------------------------------------------------------------- Standspiegel
function mirrors(b: Boss) {
  const { w, a, m } = b, lit = b.phase > 2 && !(m.mirrorAt > b.now) && !(m.blindTo > b.now); let on = 0;
  for (const i of mirrorsOf(b)) {
    let z: Zone | undefined = w.state.zones.find((q) => q.look === 'mirror_ray' && q.mem.from === i.id && !q.mem.done); const len = () => rayLen(w, i.x, i.z, i.rot, b.arena.r * 2);
    if (!z && ((b.phase > 1 && !!m.pass && bounce(w, i)) || lit)) { w.emit({ type: 'fx', fx: 'mirror_catch', x: i.x, z: i.z, r: 1.2, element: 'fire', dir: i.rot }); z = w.spawnZone({ look: 'mirror_ray', element: 'fire', team: 'heroes', ownerId: a.id, x: i.x, z: i.z, rot: i.rot, shape: { k: 'rect', l: len(), w: 2 }, life: b.phase > 2 ? 9999 : SHINE, /* bei offener Linse durchgehend */ tags: ['mark'], progress: 0, mem: { from: i.id } }); }
    if (!z) continue; if (z.rot !== i.rot) { z.rot = i.rot; z.shape = { k: 'rect', l: len(), w: 2 }; } const l = (z.shape as { l: number }).l, hit = dist(i.x, i.z, a.x, a.z) < l + a.radius && strikes({ x: i.x, z: i.z, dir: i.rot }, a.x, a.z, a.radius) ? 1 : 0; if (z.progress !== hit) z.progress = hit; on += hit;
  }
  if (on < 2 || m.exposed > b.now || m.transEnd || w.has(a, 'invulnerable')) return; m.blindTo = b.now + BLIND; m.mirrorAt = b.now + BLIND + REST; w.emit({ type: 'fx', fx: 'keeper_dazzled', x: a.x, z: a.z, r: 4, element: 'fire' }); falter(w, a, BLIND, BLIND_LOSS);
  for (const i of mirrorsOf(b)) { turnAway(b, i); w.emit({ type: 'fx', fx: 'mirror_knock', x: i.x, z: i.z, r: 1.2, element: 'physical', dir: i.rot }); } for (const z of w.state.zones) if (z.look === 'mirror_ray') z.mem.done = true;
}
/** Geht zur Mitte und beginnt dort; kommt sie nicht durch, steht sie nach 3 s trotzdem da. */
function fromCenter(b: Boss, id: string): boolean {
  const { w, a, m, arena } = b; if (dist(a.x, a.z, arena.x, arena.z) > 0.8) { m.goT = (m.goT ?? 0) + b.dt; if (m.goT < 3) { walkTo(w, a, arena.x, arena.z, 1.7); a.intent.face = null; return false; } toCenter(b, 'portal_pull'); } m.goT = 0; force(b, id, a); return true;
}
const cool = (w: World) => { for (const h of w.heroes) if (h.mem.heatRate !== undefined) h.mem.heatRate = undefined; };
function reset(w: World, a: Actor) { const m = a.mem; m.pass = null; m.passGo = false; m.dawn = m.goT = 0; cool(w); clearOrder(w); }

defineBoss({
  id: 'light_keeper',
  keep: 1.8, rest: [[1.2, 1.9], [1, 1.6], [0.9, 1.5]], speed: [1, 1.05, 1.1], arena: [0, 1, 2], eclipse: [0.1, 0.1, 0],
  moves: [
    { id: 'lk_hook', w: 4 }, { id: 'lk_slam', w: 3 }, { id: 'lk_rays', w: 4.5 }, { id: 'lk_discs', w: 3, min: 2 }, { id: 'lk_spots', w: 3, max: 99 },
    { id: 'lk_moths', w: 5, phases: [2, 3], max: 99, when: (b) => !b.w.state.actors.some((x) => x.ownerId === b.a.id && !x.dead && x.defId === 'lamp_moth') && !(b.phase > 2 && b.m.dawnAt - b.now < 6) },
  ],
  onPhase(b) {
    const { w, a, m } = b; reset(w, a); if (b.phase === 2) { park(b, m.side || 1, 1.2); return; }
    const t = w.state.run.beam!; w.emit({ type: 'fx', fx: 'lens_open', x: t.x, z: t.z, r: 8, element: 'fire' }); for (const i of stonesOf(b)) if (i.state !== 2) { i.data.hits = 9; chipStone(w, i); } park(b, 0, 0.8);
  },
  onSettle(b) { const { m } = b; if (b.phase === 2) { m.passAt = b.now + 2.5; m.tipAt = b.now + 3.5 + WIND + PASS; /* erst Schutz suchen lassen, dann der Rat */ } else m.dawnAt = b.now + 13; },
  onLeave: reset,
  // Sie stirbt nicht: Sie nimmt die Binde ab und setzt sich. Der Körper bleibt liegen, solange die Karte besteht.
  onEnd(w, a) { reset(w, a); freeBeam(w); a.fallen = true; a.mem.tended = 1e12; w.emit({ type: 'fx', fx: 'blindfold_off', x: a.x, z: a.z, r: 2, element: 'spirit' }); },
  tick(b) {
    const { w, a, m, now } = b; if (!m.furnished) { m.furnished = true; furnish(b); park(b, w.rng.chance(0.5) ? 1 : -1, 1.2); }
    if (m.tipAt && now >= m.tipAt) { m.tipAt = 0; if (!(m.blindTo > 0)) counsel(w, 'boss_light_keeper', 'Dreht zwei Spiegel am Rand zu Nesrin! Trifft sie der große Strahl, sieht sie nichts mehr.'); }
    if (b.phase > 2) lens(b); regrow(b); if (m.passGo) startPass(b); sweepArena(b); mirrors(b); if (dawn(b)) return true; if (m.exposed > now) return;
    if (a.action?.id === 'lk_turn') { if (a.action.t > WIND - 0.4 && a.action.t < WIND + PASS * 0.66) lee(b); else clearOrder(w); if (!zonesOf(w, a, 'tower_sweep').length) { const t = w.state.run.beam!; area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 1.8 }, look: 'tower_sweep', element: 'fire', arm: 0, life: 9999, follow: a.id, tags: ['mark'] }).progress = 0; w.emit({ type: 'fx', fx: 'tower_turn', x: a.x, z: a.z, r: 1.8, element: 'fire', x2: t.x, z2: t.z }); } return true; }
    if (a.action || m.queue.length || a.intent.cast) return;
    if (b.phase === 2 && !m.pass && now >= m.passAt) { if (fromCenter(b, 'lk_turn')) m.passAt = now + TURN_EVERY + PASS + 2; return true; }
    if (b.phase === 3 && now >= m.dawnAt) { if (fromCenter(b, 'lk_dawn')) { m.dawnAt = now + DAWN_EVERY; m.dawn = 1; area(w, a, { x: b.arena.x, z: b.arena.z, shape: { k: 'circle', r: b.arena.r + 2 }, look: 'dawn_flash', element: 'fire', arm: DAWN, life: 0.3, tags: ['global'] }); } return true; }
    return;
  },
});
