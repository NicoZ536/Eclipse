/** Führt Verhaltensbäume aus. Jede Handlung benutzt die Taktik des Spiels: Angriffsplätze, Wege, Sicht und Ausweichen gelten für eigene Gegner genauso. */
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { bark } from '../../../sim/ai/kit';
import { navOf, walkTo } from '../../../sim/ai/nav';
import { shelter } from '../../../sim/ai/enemies';
import { type Ctx, approach, begin, flank, keepDistance, orbit, ready, releaseSlot, requestSlot, retreat, sidestep, use, weakestAlly } from '../../../sim/ai/tactics';
import { isBehind } from '../../../sim/combat/damage';
import { lineClear } from '../../../sim/movement';
import { Abilities, type Brain, Brains } from '../../../sim/registry';
import { dist } from '../../../core/math';
import type { Cond, Mind } from '../../shape/creatures';

const holds = (c: Ctx, q: Cond): boolean => {
  const { w, a, t } = c, v = q.v ?? 0, has = (x: Actor) => x.statuses.some((s) => s.id === q.id);
  switch (q.c) {
    case 'near': return c.gap < v; case 'far': return c.gap > v; case 'hurt': return a.hp < (a.stats.maxHp * v) / 100; case 'foeHurt': return t.hp < (t.stats.maxHp * v) / 100; case 'allyHurt': return !!weakestAlly(c, 12, v / 100);
    case 'alone': return !w.query(a.x, a.z, v || 10, (b) => b.team === a.team && b !== a).length; case 'crowd': return w.enemiesOf(a, a.x, a.z, 6).length >= v; case 'ready': return !!q.id && ready(c, q.id); case 'phase': return (a.boss?.phase ?? 1) === v;
    case 'status': return has(a); case 'foeStatus': return has(t); case 'helpers': return w.state.actors.filter((b) => b.ownerId === a.id && !b.dead).length < v; case 'chance': return w.rng.chance(v / 100); case 'sight': return lineClear(w, a.x, a.z, t.x, t.z, 0.1, true); case 'behind': return isBehind(a, t);
  }
};
type Memory = Record<string, { at: number; n?: number } | undefined>;
/** Ein Zweig; true = er tut etwas, die Suche endet hier */
function run(c: Ctx, m: Mind, path: string, mem: Memory): boolean {
  switch (m.k) {
    case 'first': for (let i = 0; i < m.kids.length; i++) if (run(c, m.kids[i]!, `${path}${i}.`, mem)) return true; return false;
    case 'all': for (let i = 0; i < m.kids.length; i++) if (!run(c, m.kids[i]!, `${path}${i}.`, mem)) return false; return m.kids.length > 0;
    case 'when': { for (const q of m.if) if (holds(c, q) === !!q.not) return false; for (let i = 0; i < m.kids.length; i++) if (run(c, m.kids[i]!, `${path}${i}.`, mem)) return true; return false; }
    case 'every': { const s = mem[path]; if (s && c.now < s.at) return false; for (let i = 0; i < m.kids.length; i++) if (run(c, m.kids[i]!, `${path}${i}.`, mem)) { mem[path] = { at: c.now + m.s }; return true; } return false; }
    case 'pick': { if (!m.kids.length) return false; let s = mem[path]; if (!s || c.now >= s.at || s.n! >= m.kids.length) mem[path] = s = { at: c.now + m.s * c.w.rng.range(0.7, 1.3), n: c.w.rng.int(0, m.kids.length - 1) }; return run(c, m.kids[s.n!]!, `${path}${s.n}.`, mem); }
    case 'do': return perform(c, m);
  }
}
function perform(c: Ctx, m: Extract<Mind, { k: 'do' }>): boolean {
  const { w, a } = c, id = m.id ?? '', speed = m.speed ?? 1;
  switch (m.what) {
    case 'use': { const d = Abilities.find(id); if (!d) return false; const slot = m.slot ?? (d.range > 5 ? 'ranged' : 'melee'); if (slot !== 'none' && (!ready(c, id) || c.gap + a.radius > d.range || !requestSlot(c, slot === 'ranged'))) return false; return use(c, id, m.rest); }
    case 'mend': { const t = weakestAlly(c, 12, (m.m ?? 70) / 100); return !!t && !!Abilities.find(id) && use(c, id, m.rest, { target: t }); }
    case 'approach': if (c.gap <= (m.m ?? 0.6)) return false; approach(c, speed); return true;
    case 'orbit': orbit(c, m.m ?? 4, speed); return true; case 'keep': keepDistance(c, m.m ?? c.def.keep, speed); return true; case 'retreat': releaseSlot(a); return retreat(c, speed);
    case 'flank': return !flank(c, m.m ?? 1.4, speed); case 'evade': return sidestep(c, true); case 'shelter': return shelter(c); case 'guard': a.intent.guard = true; a.intent.face = c.dir; return false;
    case 'post': { const r = m.m ?? 6, x = a.mem.homeX as number, z = a.mem.homeZ as number; if (dist(c.t.x, c.t.z, x, z) <= r + 3 && dist(a.x, a.z, x, z) <= r) return false; if (dist(a.x, a.z, x, z) > 1) walkTo(w, a, x, z, speed); else a.intent.face = c.dir; return true; }
    case 'say': if (m.text) bark(w, a, m.text, m.m ?? 12); return false; case 'wait': a.intent.face = c.dir; return true;
    case 'orig': { const b = Brains.find(id); if (!b) return false; b(w, a, c.dt); return true; }
  }
}
/** Lässt einen Baum in einer gegebenen Lage entscheiden */ export const think = (c: Ctx, m: Mind): boolean => run(c, m, '', (c.a.mem.mind ??= {}) as Memory);
/** Hirn aus einem Verhaltensbaum. Besteht er nur aus dem Verhalten einer Art des Spiels, läuft genau deren Hirn. */
export function brainOf(m: Mind): Brain {
  if (m.k === 'do' && m.what === 'orig') { const id = m.id ?? ''; return (w, a, dt) => Brains.get(id)(w, a, dt); }
  return (w: World, a: Actor, dt: number) => { navOf(w); const c = begin(w, a, dt); if (c) think(c, m); };
}
