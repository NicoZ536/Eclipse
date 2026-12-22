import type { StatusId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Statuses } from '../registry';

const CONTROL: StatusId[] = ['stun', 'freeze', 'root', 'taunt'];
export function applyStatus(w: World, t: Actor, id: StatusId, dur: number, o: { src?: Actor | null; stacks?: number; value?: number; linkId?: number } = {}) {
  if (t.dead || t.downed) return; const def = Statuses.get(id);
  if (t.boss && CONTROL.includes(id)) { if (id !== 'freeze') return; id = 'chill'; dur = 1.5; }
  const cur = t.statuses.find((s) => s.id === id), add = o.stacks ?? 1;
  if (cur) { cur.t = Math.max(cur.t, dur); cur.dur = Math.max(cur.dur, dur); cur.stacks = Math.min(def.maxStacks, cur.stacks + add); if (o.value !== undefined) cur.value = Math.max(cur.value, o.value); if (o.src) cur.srcId = o.src.id; if (o.linkId) cur.linkId = o.linkId; }
  else { t.statuses.push({ id, t: dur, dur, stacks: Math.min(def.maxStacks, add), srcId: o.src?.id ?? 0, value: o.value ?? 0, ...(o.linkId ? { linkId: o.linkId } : {}) }); w.emit({ type: 'status', actorId: t.id, status: id, on: true }); }
  if (id === 'chill' && t.statuses.find((s) => s.id === 'chill')!.stacks >= def.maxStacks && !t.boss) { removeStatus(w, t, 'chill'); applyStatus(w, t, 'freeze', 1.6, o); }
}
export function removeStatus(w: World, t: Actor, id: StatusId) { const n = t.statuses.length; t.statuses = t.statuses.filter((s) => s.id !== id); if (t.statuses.length !== n) w.emit({ type: 'status', actorId: t.id, status: id, on: false }); }
export function updateStatuses(w: World, dt: number) {
  for (const a of w.state.actors) {
    if (!a.statuses.length) continue; if (a.dead) { a.statuses = []; continue; }
    for (const s of [...a.statuses]) {
      const d = Statuses.get(s.id), before = s.t; s.t -= dt;
      if (d.tick && Math.floor(before / d.tick) !== Math.floor(s.t / d.tick) && s.t > -dt) {
        const src = w.actor(s.srcId) ?? null, base = s.value || (src?.stats.power ?? 10) * 0.12;
        if (d.good) w.heal(null, a, base * s.stacks); else w.damage(src, a, { amount: base * s.stacks, flat: true, element: d.element, dot: true, secondary: true });
      }
      if (s.t <= 0) removeStatus(w, a, s.id);
    }
  }
}
