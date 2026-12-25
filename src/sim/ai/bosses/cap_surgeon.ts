/** Veit: weicht zurück und lässt die Flaschen arbeiten. Jede zerschlagene tut ihm weh, die dritte wirft ihn um; im Versteck trinkt er aus, was übrig bleibt. */
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { angleTo, dist } from '../../../core/math';
import { navOf } from '../nav';
import { falter, home, takeBack } from './captain';
import { defineBoss, stalk } from './core';

/** Heilung je Flasche und Sekunde, Schluck am Ende (nur Versteck), Schaden je zerschlagener Flasche: Anteile am Leben */ export const HEAL = [0.0016, 0.0022] as const, GULP = 0.025, HURT = 0.035;
/** So lange krümmt er sich, wenn alle drei hin sind */ export const SICK = 5;
/** Umkreis, in dem eine Flasche seinen Leuten hilft */ const REACH = 9;
/** Nie über das Leben hinaus, mit dem er ins Versteck kam */ const cap = (a: Actor) => a.stats.maxHp * ((a.boss?.phase ?? 1) > 1 ? 0.55 : 1);
/** Auf einer Jagd hat er mehr Leben (`stout`), seine Flaschen heilen deshalb nicht mehr: Sonst käme niemand dagegen an */ const mend = (w: World, a: Actor, share: number) => { const v = Math.min((a.stats.maxHp / (a.mem.stout ?? 1)) * share, cap(a) - a.hp); if (v > 0) w.heal(null, a, v); };
const clear = (w: World, a: Actor) => { for (const id of (a.mem.flasks ?? []) as number[]) takeBack(w, id, 'flask_empty'); a.mem.flasks = []; };

defineBoss({
  id: 'cap_surgeon',
  keep: 4, rest: [[1, 1.6], [0.8, 1.3]], speed: [1, 1.1], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'vt_scalpel', w: 5, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['vt_saw'] : []) }, { id: 'vt_saw', w: 4 }, { id: 'vt_syringe', w: 4, min: 1.5 }, { id: 'vt_ether', w: 4 },
    { id: 'vt_flasks', w: 30, when: (b) => !(b.m.flasks?.length) }, { id: 'vt_step', w: 5, max: 1.6, then: ['vt_syringe'] },
  ],
  tick(b) {
    const { w, a, m, now } = b, ids = (m.flasks ?? []) as number[]; if (!ids.length) return home(b); const left = ids.filter((id) => { const f = w.actor(id); return f && !f.dead; });
    for (const id of ids) if (!left.includes(id)) { const f = w.actor(id); m.smashed = (m.smashed ?? 0) + 1; w.emit({ type: 'fx', fx: 'flask_break', x: f?.x ?? a.x, z: f?.z ?? a.z, r: 1.6, element: 'poison', x2: a.x, z2: a.z }); if (!w.has(a, 'invulnerable')) { w.damage(null, a, { amount: a.stats.maxHp * HURT, flat: true, element: 'spirit', dot: true }); if (a.dead) return true; if (m.smashed === 3) falter(w, a, SICK); } }
    m.flasks = left; if (!left.length) return home(b);
    if (now > m.flaskEnd) { if (b.phase > 1 && !w.has(a, 'invulnerable')) for (const id of left) { const f = w.actor(id)!; w.emit({ type: 'fx', fx: 'flask_gulp', x: f.x, z: f.z, r: 0.6, element: 'spirit', x2: a.x, z2: a.z }); mend(w, a, GULP); } clear(w, a); return home(b); }
    if (now < (m.mendAt ?? 0)) return home(b); m.mendAt = now + 1;
    for (const id of left) {
      const f = w.actor(id)!; w.emit({ type: 'fx', fx: 'flask_heal', x: f.x, z: f.z, r: 0.4, element: 'spirit', x2: a.x, z2: a.z }); mend(w, a, HEAL[b.phase > 1 ? 1 : 0]);
      for (const s of w.state.actors) if (s.team === a.team && s !== a && !s.dead && s.stats.power > 0 && !s.boss && s.hp < s.stats.maxHp && dist(s.x, s.z, f.x, f.z) < REACH) w.heal(null, s, s.stats.maxHp * 0.015);
    }
    return false;
  },
  // Kommt ihm jemand nahe, geht er rückwärts, solange Platz ist.
  move(b) {
    const { w, a, gap, dir } = b; if (gap < 2.4) for (const o of [0, 0.7, -0.7, 1.3, -1.3]) { const h = dir + Math.PI + o, x = a.x + Math.sin(h) * 1.6, z = a.z + Math.cos(h) * 1.6; if (dist(x, z, b.arena.x, b.arena.z) > b.arena.r - 1.2 || !navOf(w).walkable(a.x, a.z, x, z, a.radius)) continue; a.intent.mx = Math.sin(h); a.intent.mz = Math.cos(h); a.intent.speed = 0.7; a.intent.face = angleTo(a.x, a.z, b.t.x, b.t.z); return; }
    stalk(b, 4, b.phase > 1 ? 1.1 : 1);
  },
  onPhase: (b) => clear(b.w, b.a), onLeave: clear,
});
