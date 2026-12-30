/** Bot für Kampfrechnungen: mittelmäßige Reaktion, weicht Warnflächen aus, trinkt, hält Bossregeln ein, nutzt Fähigkeiten. Sein Zufall ist ein eigener und verschiebt die Welt nicht. */
import { BTN } from '../../../../contracts/sim';
import type { Actor } from '../../../../contracts/sim';
import { angleTo, dist } from '../../../../core/math';
import { dangersFor, projectileThreat, safeSpot, threatAt } from '../../../../sim/ai/danger';
import { navOf } from '../../../../sim/ai/nav';
import { currentOrder } from '../../../../sim/ai/orders';
import { Abilities, Classes } from '../../../../sim/registry';
import type { World } from '../../../../sim/World';

export interface Skill { /** Reaktionszeit, s */ react: number; /** Anteil erkannter Gefahren */ alert: number; /** kennt die Regeln der Bosse */ orders: boolean }
export const SKILLS: Record<string, Skill> = { novice: { react: 0.45, alert: 0.5, orders: false }, normal: { react: 0.28, alert: 0.8, orders: true }, expert: { react: 0.16, alert: 0.97, orders: true } };
interface Mind { drank: number; hist: number; sawAt?: number; skip?: boolean }
export function createBot(seed: number, skill: Skill): (w: World, p: Actor) => void {
  const minds = new Map<number, Mind>(), KEYS = [BTN.a1, BTN.a2, BTN.a3, BTN.a4];
  const roll = (m: Mind) => { m.hist = (Math.imul(m.hist ^ (m.hist >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return m.hist / 4294967296; };
  return (w, p) => {
    let m = minds.get(p.id); if (!m) minds.set(p.id, (m = { drank: 0, hist: seed * 7919 + p.id })); const now = w.state.time, inp = { seq: 0, mx: 0, mz: 0, aimX: p.x, aimZ: p.z, buttons: 0, targetId: 0 }; w.inputs.set(p.id, inp); if (p.downed || p.dead) return;
    const go = (x: number, z: number, near = 0.3) => { if (dist(p.x, p.z, x, z) <= near) return; const at = navOf(w).waypoint(p.x, p.z, x, z, p.radius) ?? { x, z }, h = angleTo(p.x, p.z, at.x, at.z); inp.mx = Math.sin(h); inp.mz = Math.cos(h); };
    const setup = p.setup!, cls = Classes.get(setup.classId), weapon = cls.weapons.find((x) => x.type === setup.weapon) ?? cls.weapons[0]!, reach = Abilities.get(weapon.light).range;
    if (p.hp < p.stats.maxHp * 0.45 && p.potions > 0 && now - m.drank > 1) { inp.buttons |= BTN.potion; m.drank = now; }
    let t: Actor | null = null, best = Infinity; for (const e of w.state.actors) { if (e.team === p.team || !w.isAlive(e)) continue; const s = dist(e.x, e.z, p.x, p.z) + (e.boss ? 1 : 0); if (s < best) { best = s; t = e; } } if (t) { inp.aimX = t.x; inp.aimZ = t.z; inp.targetId = t.id; }
    const list = dangersFor(w, 'heroes'), hit = threatAt(list, p.x, p.z, p.radius + 0.1, 1.4);
    if (!hit) m.sawAt = undefined; else { if (m.sawAt === undefined) { m.sawAt = now; m.skip = roll(m) > skill.alert; } if (now - m.sawAt >= skill.react && !m.skip) { const s = safeSpot(w, p, list, t ?? undefined, 1.4); if (s) { go(s.x, s.z, 0); if (hit.in < 0.32 && hit.in > 0 && dist(p.x, p.z, s.x, s.z) / 5 > hit.in) inp.buttons |= BTN.dodge; return; } } }
    if (p.stamina > 50 && w.state.tick % 20 === p.id % 20 && roll(m) < 0.6 * skill.alert) { const side = projectileThreat(w, p, 0.35); if (side !== null) { inp.mx = Math.sin(side); inp.mz = Math.cos(side); inp.buttons |= BTN.dodge; return; } }
    const order = skill.orders ? currentOrder(w) : null; let bound = false; if (order && (order.kind === 'hold' || order.kind === 'safe')) { const at = order.points.filter((q) => !q.done).sort((a, b) => dist(p.x, p.z, a.x, a.z) - dist(p.x, p.z, b.x, b.z))[0]; if (at) { go(at.x, at.z, at.r * 0.35); bound = true; if (dist(p.x, p.z, at.x, at.z) > at.r * 0.8) return; } }
    const down = w.players.find((h) => h !== p && h.downed && !h.dead); if (!bound && down) { go(down.x, down.z, 1.6); if (dist(p.x, p.z, down.x, down.z) < 2) inp.buttons |= BTN.interact; return; }
    if (!t) return; const gap = dist(p.x, p.z, t.x, t.z) - t.radius; if (!bound) { if (gap > reach * 0.85) go(t.x, t.z, 0); else if (reach > 5 && gap < 4) { const h = angleTo(p.x, p.z, t.x, t.z); inp.mx = -Math.sin(h); inp.mz = -Math.cos(h); } }
    if (p.action && p.action.phase !== 'recover') return; const tick = w.state.tick % 6;
    if (tick === 0) { if (p.ult >= 100 && gap < 6) { inp.buttons |= BTN.ult; return; } for (let i = 0; i < 4; i++) { const d = Abilities.get(setup.abilities[i]!); if ((p.cooldowns[d.id] ?? 0) > 0 || p.energy < (d.energy ?? 0) || gap > Math.min(d.range, d.aim === 'self' ? 3 : 99) || roll(m) > 0.35) continue; inp.buttons |= KEYS[i]!; return; } }
    if (gap <= reach) inp.buttons |= roll(m) < 0.08 && p.stamina > 50 && tick === 3 ? BTN.heavy : tick < 3 ? BTN.attack : 0;
  };
}
