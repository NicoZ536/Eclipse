/**
 * Nach dem Sieg über Nesrin: Sie zerfällt nicht wie andere Bosse, sie sitzt da und erzählt. Damit man sie beim Reden auch sieht, sitzt sie vor den Helden, vom Bild aus oberhalb,
 * wo kein Dialogfeld steht, und frei von Truhe und Portal. Danach bleibt sie sitzen, bis die Gruppe heimkehrt.
 */
import { exact } from '../../core/exact';
import type { Actor } from '../../contracts/sim';
import { angleTo, dist } from '../../core/math';
import { isFree } from '../movement';
import { keepKneeling } from './kneel';
import type { World } from '../World';
import { BACK } from './gen/canvas';

/** So lange liegt ihr Sturz zurück, dann steht die Zeit für sie still, s: Der letzte Augenblick ihrer Bewegung bleibt stehen, und niemand räumt sie weg */ const REST = 5;
/** Abstand zum Helden, zu anderen Figuren, zu Truhe und Portal, m */ const NEAR = 2.9, APART = 1.9, CLEAR = 2.6;
const nesrin = (w: World): Actor | undefined => w.state.actors.find((a) => a.defId === 'light_keeper' && a.dead);

/** Jeden Takt. Runa kniet nach dem letzten Auftrag des Nebelmeers genauso da und erzählt (data/quests/moments/mistsea_end). */
export function keepSeated(w: World): void { if (!w.mem.bossDown) return; if (w.state.spec.regionId === 'mistsea') { for (const o of w.state.actors) keepKneeling(w.state.run, o); return; } const a = w.state.spec.regionId === 'lightsands' ? nesrin(w) : undefined; if (a && a.deadT > REST) a.deadT = REST; }

/** Bevor sie zu erzählen beginnt */
export function seatNesrin(w: World): void {
  const a = nesrin(w), up = w.players.filter((p) => w.isAlive(p) && !p.mem.absent), lead = up[0]; if (!a || !lead) return;
  const things = w.state.interactables.filter((i) => i.kind === 'exit_portal' || i.kind === 'chest'), fits = (x: number, z: number) => isFree(w, x, z, 0.9) && w.room(x, z) === w.room(lead.x, lead.z) && things.every((i) => dist(i.x, i.z, x, z) > CLEAR) && w.heroes.every((h) => dist(h.x, h.z, x, z) > APART);
  for (const d of [NEAR, NEAR + 0.7, NEAR + 1.5, NEAR - 0.6]) for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3]) {
    const x = lead.x + exact.sin(BACK + turn) * d, z = lead.z + exact.cos(BACK + turn) * d; if (!fits(x, z)) continue;
    w.emit({ type: 'fx', fx: 'light_burn', x: a.x, z: a.z, r: 2, element: 'fire' }); a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; a.facing = a.pf = angleTo(x, z, lead.x, lead.z); w.emit({ type: 'fx', fx: 'light_burn', x, z, r: 2.4, element: 'fire' });
    for (const p of up) if (dist(p.x, p.z, x, z) < 9) p.facing = angleTo(p.x, p.z, x, z); return;
  }
}
