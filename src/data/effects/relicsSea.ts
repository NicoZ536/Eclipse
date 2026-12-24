/** Verhalten der Einzelstücke vom Nebelmeer: Netz, Signalfeuer, Ebbe und Flut. Helfer in relics.ts und relics3.ts. */
import type { Actor, Projectile, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleDiff, angleTo, dist, dist2 } from '../../core/math';
import { healActor } from '../../sim/combat/damage';
import { bolt, burst, field } from '../../sim/combat/kit';
import { wallBetween } from '../../sim/combat/shapes';
import { effect } from './build';
import { announce, gate, performed } from './procs';
import { WET, isSkill, keepZones } from './relics';
import { every, fighting } from './relics3';

const REACH = 2.2, NET = 5, FIRE = 1, BURN = 8, BAND = 12, HALF = 0.8, FLOOD = 6;
/** Fliegt dieses Geschoss auf den Helden zu und ist es gleich da? */
const incomingShot = (a: Actor, p: Projectile) => p.team !== a.team && !p.mem.done && dist(a.x, a.z, p.x, p.z) <= REACH && Math.abs(angleDiff(p.dir, angleTo(p.x, p.z, a.x, a.z))) < 0.7;
const burning = (z: Zone) => !z.mem.done && z.t >= z.arm && z.t < z.arm + z.life;
/** Gegner auf dem Band zwischen zwei Feuern; hinter einer Wand reicht das Licht nicht */
const onBand = (w: World, a: Actor, p: Zone, q: Zone): Actor[] => {
  const dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz, near = (b: Actor) => { const t = L2 > 0 ? Math.max(0, Math.min(1, ((b.x - p.x) * dx + (b.z - p.z) * dz) / L2)) : 0; return { x: p.x + dx * t, z: p.z + dz * t }; };
  return w.query((p.x + q.x) / 2, (p.z + q.z) / 2, Math.sqrt(L2) / 2 + HALF + 1, (b) => { if (b.team === a.team) return false; const n = near(b); return dist2(n.x, n.z, b.x, b.z) <= (HALF + b.radius) ** 2 && !wallBetween(w, n.x, n.z, b.x, b.z); });
};

effect(
  { id: 'lg_cast_net', // das Geschoss ist damit weg, auch wenn sein Schütze schon gefallen ist
    onTick: ({ w, a, value }) => {
      if ((a.mem.lgNet ?? -1) >= w.state.time || !w.state.projectiles.length) return; const p = w.state.projectiles.find((q) => incomingShot(a, q)); if (!p || !gate(w, a, 'lgNet', NET)) return;
      p.mem.done = true; p.life = 0; w.emit({ type: 'fx', fx: 'net_catch', x: p.x, z: p.z, r: 1, element: 'physical', dir: p.dir + Math.PI }); const s = w.actor(p.ownerId); if (!s || !w.isAlive(s)) return;
      bolt(w, a, { look: 'caught_net', element: 'physical', amount: value / 100, dir: angleTo(a.x, a.z, s.x, s.z), speed: 20, range: 24, homing: 12, targetId: s.id, poise: 25, secondary: true, status: [{ id: 'root', dur: 1.5 }] });
    } },
  { id: 'lg_coast_fires', // ein Abbruch entzündet nichts
    onCast: ({ a, ability }) => { if (isSkill(ability)) announce(a, 'lgCoast', ability); },
    onTick: ({ w, a, value }) => {
      if (performed(a, 'lgCoast')) keepZones(a, 'lgCoastFires', field(w, a, { look: 'coast_fire', element: 'fire', x: a.x, z: a.z, r: FIRE, arm: 0.2, life: BURN, tags: ['mark'] }), 2);
      const [p, q] = ((a.mem.lgCoastFires ?? []) as Zone[]).filter(burning); if (!p || !q || dist(p.x, p.z, q.x, q.z) > BAND || !gate(w, a, 'lgCoastT', 0.5)) return;
      w.emit({ type: 'fx', fx: 'coast_band', x: p.x, z: p.z, x2: q.x, z2: q.z, r: HALF, element: 'fire' });
      for (const t of onBand(w, a, p, q)) w.damage(a, t, { amount: value / 100, element: 'fire', secondary: true, poise: 2 });
    } },
  { id: 'lg_captains_coat', // was die Ebbe nimmt, bringt die Flut zum Teil zurück
    onHurt: ({ a, amount }) => { a.mem.lgEbb = (a.mem.lgEbb ?? 0) + amount; },
    onTick: ({ w, a, value }) => {
      if (!every(w, a, 'lgFlood', 10, () => fighting(w, a, FLOOD + 2))) return; const lost = a.mem.lgEbb ?? 0; a.mem.lgEbb = 0;
      burst(w, a, a.x, a.z, FLOOD, { amount: 2, element: 'ice', secondary: true, poise: 25, status: [{ id: 'wet', dur: WET }] }, 'runa_flood');
      if (lost > 0) healActor(w, a, a, (lost * value) / 100, true);
    } },
);
