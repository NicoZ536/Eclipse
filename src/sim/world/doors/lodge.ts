/**
 * Jägerhaus: gespannte Bärenfallen am Boden. Wer hineintritt, sitzt fest, Ulf länger und verwundbar. Schwere Schläge lösen Fallen aus,
 * eine Rolle trägt darüber hinweg. Ulf und der Begleiter kennen sie und gehen im Laufen darum herum; im Sprung sieht Ulf nicht, wo er landet.
 */
import { exact } from '../../../core/exact';
import type { Actor, Zone } from '../../../contracts/sim';
import { angleTo, dist } from '../../../core/math';
import { spotsOf } from '../../../data/doors/layout';
import { expose } from '../../ai/bosses/core';
import { navOf } from '../../ai/nav';
import { shapeHits } from '../../combat/shapes';
import { resolveCircle } from '../../movement';
import { Abilities } from '../../registry';
import { rolls } from '../../combat/guard';
import type { World } from '../../World';
import { rule } from './rules';

/** Halbmesser einer Falle */ export const TRAP_R = 0.9;
/** Spannen dauert so lange: vorher schnappt nichts */ export const SET = 1.1;
/** So lange sitzen Helden und Ulf fest */ const HELD = 1.5, CAUGHT = 3; /** Biss der Falle bei Ulf, Anteil am Leben */ const BITE = 0.11;
/** Mindestabstand zweier Fallen, Obergrenze im Raum, Verbleib nach dem Zuschnappen */ const APART = 2.6, MOST = 14, REST = 2.5;
/** So lange drängt Ulf gegen eine Falle, bevor er doch hineintritt */ const PATIENCE = 1.4;

export const traps = (w: World): Zone[] => w.state.zones.filter((z) => z.look === 'trap');
/** Legt eine Falle, wenn dort Platz ist. */
export function setTrap(w: World, x: number, z: number, arm = SET): boolean {
  const l = traps(w); if (l.length >= MOST || l.some((q) => dist(q.x, q.z, x, z) < APART) || !navOf(w).fits(x, z, TRAP_R)) return false;
  w.spawnZone({ look: 'trap', element: 'physical', team: 'foes', ownerId: 0, x, z, rot: w.rng.range(-Math.PI, Math.PI), shape: { k: 'circle', r: TRAP_R }, arm, life: 1e5, tags: ['danger', 'trap'] }); return true;
}
export function snap(w: World, z: Zone) { z.look = 'trap_shut'; z.team = 'heroes'; z.tags = ['mark']; z.life = z.t - z.arm + REST; w.emit({ type: 'fx', fx: 'trap_snap', x: z.x, z: z.z, r: TRAP_R, element: 'physical' }); }
const flying = (a: Actor) => a.y > 0.3;
/** Schwerer Schlag, der gerade über diese Stelle geht */
function struck(w: World, z: Zone): boolean {
  for (const a of w.state.actors) { const act = a.action; if (a.dead || act?.phase !== 'active') continue; const d = Abilities.find(act.id); if (!d?.hits || !(d.slot === 'heavy' || d.tags.includes('heavy') || d.hits.some((h) => h.heavy))) continue;
    for (const h of d.hits) if (shapeHits(h.shape, h.origin === 'aim' ? act.aimX : a.x, h.origin === 'aim' ? act.aimZ : a.z, act.aim, z.x, z.z, 0.3)) return true; }
  return false;
}
/** Drückt jemanden sanft um die Falle herum. true, solange er sie berührt */
function around(w: World, a: Actor, z: Zone, wide: number, dt: number): boolean {
  const d = dist(a.x, a.z, z.x, z.z); if (d >= wide) return false; const an = d > 0.05 ? angleTo(z.x, z.z, a.x, a.z) : 0, go = exact.atan2(a.vx, a.vz), side = exact.sin(go - an) >= 0 ? 1 : -1, out = Math.min(wide - d, 4 * dt), by = (a.mem.trapSide = d < wide - 0.4 ? a.mem.trapSide ?? side : side) * (exact.hypot(a.vx, a.vz) > 0.5 ? 2.4 * dt : 0);
  const p = resolveCircle(w.map, w.state.gates, a.x + exact.sin(an) * out + exact.cos(an) * by, a.z + exact.cos(an) * out - exact.sin(an) * by, a.radius); a.x = p.x; a.z = p.z; return true;
}

rule('lodge', {
  enter({ w, room }) { for (const p of spotsOf('lodge', 'traps', room)) setTrap(w, p.x, p.z, 2); },
  tick({ w, warden, m, dt }) {
    let pressed = false; const now = w.state.time;
    for (const z of traps(w)) {
      const live = z.t >= z.arm; if (live && struck(w, z)) { snap(w, z); continue; }
      if (warden && !warden.action && !(m.brave > now) && around(w, warden, z, TRAP_R + warden.radius * 0.9, dt)) pressed = true;
      for (const h of w.heroes) {
        if (!w.isAlive(h) || flying(h)) continue; if (h.kind === 'companion' && Math.abs(h.kx) + Math.abs(h.kz) < 2) { around(w, h, z, TRAP_R + h.radius, dt); continue; }
        if (!live || z.look !== 'trap' || rolls(w, h) || dist(h.x, h.z, z.x, z.z) > TRAP_R * 0.6 + h.radius * 0.6) continue;
        snap(w, z); h.kx = h.kz = 0; w.damage(warden, h, { amount: (warden?.stats.power ?? 20) * 0.35, flat: true, element: 'physical', unblockable: true, x: z.x, z: z.z, tags: ['trap'] }); w.status(h, 'root', h.kind === 'player' ? HELD / 0.6 : HELD);
      }
      if (live && z.look === 'trap' && warden && !flying(warden) && !w.has(warden, 'invulnerable') && dist(warden.x, warden.z, z.x, z.z) < TRAP_R + warden.radius * 0.6) { snap(w, z); z.life = z.t - z.arm + CAUGHT; w.damage(null, warden, { amount: warden.stats.maxHp * BITE, flat: true, element: 'physical', heavy: true, secondary: true }); expose(w, warden, CAUGHT); w.status(warden, 'vulnerable', CAUGHT); }
    }
    // Wer ihm hinter einer Falle auflauert, lockt ihn am Ende hinein.
    m.press = pressed ? (m.press ?? 0) + dt : Math.max(0, (m.press ?? 0) - dt * 0.5); if (m.press > PATIENCE) { m.press = 0; m.brave = now + 1.2; }
  },
  calm({ w }) { for (const z of traps(w)) snap(w, z); w.state.zones = w.state.zones.filter((z) => z.look !== 'trap'); },
});
