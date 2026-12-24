/** Verhalten der Einzelstücke, Teil 4: Land im Morgen, samt Set aus dem Sommergarten. Helfer in relics.ts und relics3.ts. */
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { healActor } from '../../sim/combat/damage';
import { bolt, burst, field, reduceCooldowns } from '../../sim/combat/kit';
import { lineClear } from '../../sim/movement';
import { effect } from './build';
import { announce, gate, performed } from './procs';
import { isSkill, less, more } from './relics';
import { every, fighting, within } from './relics3';

const now = (w: World) => w.state.time, burns = (z: Zone | undefined): z is Zone => !!z && !z.mem.done && z.t < z.arm + z.life;
const PIN = 8, /** so weit muss man gehen, damit sich der Faden spannt */ STRETCH = 1.5, PATCH = 3, LOCKS = 6, LOCK_TIME = 20, APPLE = 0.9, APPLE_EVERY = 10, SWEET = 7;

effect(
  { id: 'lg_shuttle', // wer stehen bleibt, hält den Faden nur fest
    onCast: ({ a, ability }) => { if (isSkill(ability)) announce(a, 'lgShuttle', ability); },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgShuttle')) return; const pin = a.mem.lgPin as Zone | undefined, far = burns(pin) ? dist(pin.x, pin.z, a.x, a.z) : 0;
      if (burns(pin) && far < STRETCH) { pin.life = pin.t - pin.arm + PIN; return; }
      if (burns(pin)) {
        pin.mem.done = true; w.emit({ type: 'fx', fx: 'thread_pull', x: pin.x, z: pin.z, x2: a.x, z2: a.z, r: 0.5, element: 'physical' });
        bolt(w, a, { look: 'dagger', element: 'physical', amount: value / 100, x: pin.x, z: pin.z, dir: angleTo(pin.x, pin.z, a.x, a.z), speed: 26, range: far + 1, radius: 0.8, pierce: 99, poise: 10, secondary: true, status: [{ id: 'slow', dur: 2 }] });
      }
      a.mem.lgPin = field(w, a, { look: 'thread_pin', element: 'physical', x: a.x, z: a.z, r: 0.5, life: PIN, tags: ['mark'] });
    } },
  { id: 'lg_straw_hat', // `daylight`: Im Land im Morgen zählt der Fleck auch als Tageslicht
    onHit: ({ w, a, target, heavy }) => {
      if (!heavy || !gate(w, a, 'lgHat', 12)) return; w.emit({ type: 'fx', fx: 'sun_falls', x: target.x, z: target.z, r: PATCH, element: 'fire' });
      a.mem.lgPatch = field(w, a, { look: 'sun_patch', element: 'fire', x: target.x, z: target.z, r: PATCH, life: 8, tags: ['mark', 'daylight'] });
    },
    outgoing: ({ a, value, target }) => (within(target, a.mem.lgPatch) ? more(value) : 1), incoming: ({ a, value, source }) => (source && source.team !== a.team && within(source, a.mem.lgPatch) ? less(value) : 1) },
  { id: 'lg_key_bunch', // gezählt wird die Ausführung; während der Sperre bleiben gedrehte Schlüssel gedreht
    onCast: ({ a, ability }) => { if (a.setup?.abilities.includes(ability.id)) { announce(a, 'lgKey', ability); a.mem.lgKeyId = ability.id; } },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgKey') || !a.setup) return; const own = [...new Set(a.setup.abilities)], keys = (a.mem.lgKeys = ((a.mem.lgKeys ?? []) as string[]).filter((k) => own.includes(k))) as string[], id = a.mem.lgKeyId as string;
      if (!keys.includes(id)) { keys.push(id); w.emit({ type: 'fx', fx: 'key_turn', x: a.x, z: a.z, r: 1, element: 'physical' }); }
      if (keys.length < own.length || !gate(w, a, 'lgLocks', LOCK_TIME)) return; a.mem.lgKeys = []; for (const k of own) reduceCooldowns(a, 1e4, k);
      burst(w, a, a.x, a.z, LOCKS, { amount: value / 100, element: 'physical', secondary: true, poise: 35 }, 'locks_open');
    } },
  // ---------------------------------------------------------- Der Sommergarten
  { id: 'set_summer_garden_2', stats: (s, v) => { s.maxHp *= more(v); s.armor *= more(v); } },
  { id: 'set_summer_garden_4', // immer nur ein Apfel, stets auf freiem Weg erreichbar
    onTick: ({ w, a }) => {
      if (every(w, a, 'setAppleT', APPLE_EVERY, () => fighting(w, a, 10))) { const p = grass(w, a); a.mem.setApple = field(w, a, { look: 'windfall', element: 'spirit', x: p.x, z: p.z, r: APPLE, arm: 0.45, life: 8, tags: ['mark'] }); }
      const z = a.mem.setApple as Zone | undefined; if (!burns(z) || z.t < z.arm || !w.isAlive(a) || dist(a.x, a.z, z.x, z.z) > APPLE + a.radius) return;
      z.mem.done = true; a.mem.setSweet = now(w) + SWEET; healActor(w, a, a, a.stats.maxHp * 0.06, true); w.emit({ type: 'fx', fx: 'apple_found', x: z.x, z: z.z, r: 1.2, element: 'spirit' });
    },
    outgoing: ({ w, a, value }) => ((a.mem.setSweet ?? -1) > now(w) ? more(value) : 1) },
);
/** Stelle 3 bis 4,5 m neben dem Helden, zu der er ohne Umweg kommt */
function grass(w: World, a: Actor): { x: number; z: number } {
  const from = w.rng.range(0, Math.PI * 2), r = w.rng.range(3, 4.5);
  for (let i = 0; i < 8; i++) { const q = from + (i * Math.PI) / 4, p = w.freeSpot(a.x + Math.sin(q) * r, a.z + Math.cos(q) * r, 0.5, a); if (dist(p.x, p.z, a.x, a.z) > 1.8 && lineClear(w, a.x, a.z, p.x, p.z, 0.3)) return p; }
  return { x: a.x, z: a.z };
}
