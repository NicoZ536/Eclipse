/** Gemeinsames der Hauptleute: zerschlagbare Dinge (Fahne, Flasche), das Zeitfenster nach ihrer Gewohnheit. */
import { storyOf } from '../../world/api';
import type { AbilityDef, EffectDef, EnemyDef } from '../../../contracts/defs';
import type { EnemyId } from '../../../contracts/ids';
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { Brains } from '../../registry';
import { partyOf } from '../../party';
import { chargeTick, halt } from '../../../data/enemies/abilities';
import { dist } from '../../../core/math';
import { arenaOf, arenaPoint, expose, type Boss } from './core';
import { walkTo } from '../nav';
import { blink } from '../kit';

/** Ein Ding steht fest, tut nichts und wird getroffen wie ein Gegner: So wirken Hiebe, Geschosse, Fähigkeiten und Begleiter von selbst. */
export const thingDef = (id: EnemyId, name: string, desc: string, hp: number, radius: number): EnemyDef => ({
  id, name, desc, family: 'dummy', role: 'dummy', brain: 'thing', hp, power: 0, armor: 0, speed: 0, radius, scale: 1, poise: 999, xp: 0, abilities: [], sense: 0, keep: 0, cost: 0,
});
/** Ohne seinen Hauptmann verschwindet es. */
Brains.add('thing', (w, a) => { const o = w.actor(a.ownerId); if (!o || o.dead) { a.dead = true; a.deadT = 0; w.emit({ type: 'fx', fx: 'summon_fade', x: a.x, z: a.z, r: 1, element: 'shadow' }); } });
export function placeThing(w: World, a: Actor, id: EnemyId, x: number, z: number): Actor {
  const t = w.spawnEnemy(id, x, z, { level: a.level, ownerId: a.id, roomId: a.mem.roomId }); t.stats.maxHp = Math.round(t.stats.maxHp * partyOf(w).bossHp); t.hp = t.stats.maxHp; t.mem.alert = t.mem.alarmed = true; t.facing = t.pf = 0; return t;
}
/** Nimmt ein Ding ohne Folgen weg. */
export const takeBack = (w: World, id: number, fx: string, to?: Actor) => { const t = w.actor(id); if (!t || t.dead) return; w.emit({ type: 'fx', fx, x: t.x, z: t.z, r: 1.2, element: 'physical', ...(to ? { x2: to.x, z2: to.z } : {}) }); w.removeActor(id); };
export const endZone = (w: World, id: number) => { const z = w.state.zones.find((q) => q.id === id); if (z) { z.mem = {}; z.t = z.arm + z.life; } };
export const zonesOf = (w: World, a: Actor, look: string): Zone[] => w.state.zones.filter((z) => z.ownerId === a.id && z.look === look);
/** Kalt erwischt: zusätzlich zum üblichen Zeitfenster der Bosse */ export const wide: EffectDef = { id: 'cap_open', incoming: ({ w, a }) => (a.mem.openTo > w.state.time ? 1.4 : 1) };
/** Die Gewohnheit hat ihn erwischt: Er taumelt `dur` Sekunden und ist verwundbar. `share` = Anteil am Leben, den er dabei verliert. */
export function falter(w: World, a: Actor, dur: number, share = 0) {
  if (a.dead || a.mem.transEnd || w.has(a, 'invulnerable')) return; if (share) w.damage(null, a, { amount: a.stats.maxHp * share, flat: true, element: 'physical', dot: true }); if (a.dead) return; passive(a, wide); a.mem.openTo = w.state.time + dur; expose(w, a, dur); w.status(a, 'vulnerable', dur);
}
/** Hängt ihm eine dauerhafte Eigenschaft an, einmal. */
export function passive(a: Actor, def: EffectDef) { const l = (a.mem.fx ??= []) as { def: EffectDef; value: number }[]; if (!l.some((e) => e.def === def)) l.push({ def, value: 1 }); }

/** Sturmlauf wie `chargeTick`, der den Kampfplatz nicht verlässt: Ohne Tor davor liefe er sonst in den nächsten Gang. */
export function rush(o: Parameters<typeof chargeTick>[0]): Pick<AbilityDef, 'onTick' | 'onEnd'> {
  const go = chargeTick(o); return { onEnd: halt, onTick(c, t, dt) {
    const { w, a, aim } = c, e = arenaOf(w, a), x = a.x + Math.sin(aim) * a.radius - e.x, z = a.z + Math.cos(aim) * a.radius - e.z; go(c, t, dt); if (a.action?.phase !== 'active' || Math.hypot(x, z) < e.r + 2 || x * Math.sin(aim) + z * Math.cos(aim) < 0) return;
    a.vx = a.vz = 0; a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active;
  } };
}
/** Hält ihn auf dem Kampfplatz: Wer ihn hinauslockt, sieht ihn zurücklaufen. true, solange er unterwegs ist. */
export function home(b: Boss): boolean {
  const { w, a, m, arena } = b; if (a.action || m.exposed > b.now) return false; const d = dist(a.x, a.z, arena.x, arena.z); if (d < arena.r + (m.homeT ? 0 : 1.5)) { m.homeT = 0; return false; }
  m.homeT = (m.homeT ?? 0) + b.dt; if (m.homeT > 4) { m.homeT = 0; const p = arenaPoint(b, Math.atan2(a.x - arena.x, a.z - arena.z), arena.r * 0.5, a.radius); return blink(w, a, p.x, p.z, p, 'portal_pull'); } walkTo(w, a, arena.x, arena.z, 1.2); return true;
}

/** Rat mitten im Kampf, wie man seine Regel nutzt: nur für Spieler, die ihn noch nie besiegt haben (`won`). Wer ihn kennt, braucht ihn nicht. */
export function counsel(w: World, won: string, text: string) { for (const p of w.players) if (!storyOf(w, p.id).has(won)) w.toast(p.id, text, 'good'); }
