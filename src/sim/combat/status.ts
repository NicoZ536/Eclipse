import type { StatusId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Statuses } from '../registry';
import { fv } from './effects';
import { damagePoise } from './damage';

const HARD: StatusId[] = ['stun', 'freeze', 'root'];
const BOSS_IMMUNE: StatusId[] = ['stun', 'root', 'taunt', 'silence'];
/** Wiederholte harte Kontrolle auf dasselbe Ziel wirkt kürzer: 100 %, 60 %, 35 %, dann 6 s immun. */
const DIMINISH = [1, 0.6, 0.35];
export interface StatusOpts { src?: Actor | null; stacks?: number; value?: number; linkId?: number }

function controlDuration(w: World, t: Actor, dur: number): number {
  const c = (t.mem.cc ??= { n: 0, until: 0 }) as { n: number; until: number };
  if (w.state.time > c.until) c.n = 0;
  const k = DIMINISH[c.n] ?? 0; if (!k) return 0;
  c.n++; c.until = w.state.time + 6 + dur * k;
  return dur * k * (t.kind === 'player' ? 0.6 : t.elite.length ? 0.7 : 1);
}

export function applyStatus(w: World, t: Actor, id: StatusId, dur: number, o: StatusOpts = {}) {
  if (t.dead || t.downed) return;
  const def = Statuses.get(id), src = o.src;
  if (t.boss) { // Bosse widerstehen Kontrolle, verlieren dafür Haltung
    if (id === 'freeze' || id === 'stun') damagePoise(w, t, 40);
    if (id === 'freeze') { id = 'chill'; dur = 2.5; } else if (BOSS_IMMUNE.includes(id)) return;
  }
  if (!def.good && w.has(t, 'invulnerable')) return;
  if (HARD.includes(id)) { dur = controlDuration(w, t, dur); if (dur <= 0) return; }
  dur *= 1 + fv(src, `dur_${id}`) / 100;
  let stacks = o.stacks ?? 1, value = o.value;
  // Wechselwirkungen der Elemente
  if (id === 'chill' && w.has(t, 'freeze')) return;
  if (id === 'chill' && w.has(t, 'wet')) stacks++;
  if (id === 'burn') { if (w.has(t, 'wet')) { removeStatus(w, t, 'wet'); dur *= 0.5; } removeStatus(w, t, 'chill'); }
  if (id === 'wet' && w.has(t, 'burn')) { removeStatus(w, t, 'burn'); }
  if (id === 'burn' || id === 'poison' || id === 'bleed') value ??= (src?.stats.power ?? 10) * DOT[id] * (1 + fv(src, `pow_${id}`) / 100);
  if (id === 'poison' || id === 'burn') stacks += fv(src, `add_${id}`);

  const cur = t.statuses.find((s) => s.id === id);
  if (cur) {
    cur.t = Math.max(cur.t, dur); cur.dur = Math.max(cur.dur, cur.t); cur.stacks = Math.min(def.maxStacks, cur.stacks + stacks);
    if (value !== undefined) cur.value = Math.max(cur.value, value);
    if (src) cur.srcId = src.id; if (o.linkId) cur.linkId = o.linkId;
  } else {
    t.statuses.push({ id, t: dur, dur, stacks: Math.min(def.maxStacks, stacks), srcId: src?.id ?? 0, value: value ?? 0, ...(o.linkId ? { linkId: o.linkId } : {}) });
    w.emit({ type: 'status', actorId: t.id, status: id, on: true });
  }
  if (id === 'chill' && !t.boss && t.statuses.find((s) => s.id === 'chill')!.stacks >= def.maxStacks) { removeStatus(w, t, 'chill'); applyStatus(w, t, 'freeze', 1.8, o); }
}
/** Schaden je Stapel und Tick als Anteil der Kraft. */
const DOT = { burn: 0.07, poison: 0.05, bleed: 0.065 } as const;

export function removeStatus(w: World, t: Actor, id: StatusId) {
  const n = t.statuses.length; t.statuses = t.statuses.filter((s) => s.id !== id);
  if (t.statuses.length !== n) w.emit({ type: 'status', actorId: t.id, status: id, on: false });
}
export function updateStatuses(w: World, dt: number) {
  for (const a of w.state.actors) {
    if (!a.statuses.length) continue;
    if (a.dead) { a.statuses = []; continue; }
    for (const s of [...a.statuses]) {
      const d = Statuses.get(s.id), before = s.t; s.t -= dt;
      if (d.tick && !a.dead && Math.floor(before / d.tick) !== Math.floor(s.t / d.tick) && s.t > -dt) {
        const src = w.actor(s.srcId) ?? null, base = s.value || (src?.stats.power ?? 10) * 0.07;
        // Blutung reißt in Bewegung stärker auf.
        const k = s.id === 'bleed' && Math.hypot(a.vx, a.vz) > 1 ? 1.5 : 1;
        if (d.good) w.heal(null, a, base * s.stacks);
        else w.damage(src, a, { amount: base * s.stacks * k, flat: true, element: d.element, dot: true, secondary: true });
      }
      if (s.t <= 0) removeStatus(w, a, s.id);
    }
  }
}
export const stacksOf = (a: Actor, id: StatusId) => a.statuses.find((s) => s.id === id)?.stacks ?? 0;
