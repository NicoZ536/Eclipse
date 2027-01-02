/** Was am Ziel vom Himmel fällt oder zerplatzt, hat zuvor Bogen oder Hand verlassen: kein Schuss ohne Geschoss. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { tryCast, updateActions } from '../src/sim/combat/actions';
import { Abilities, Enemies } from '../src/sim/registry';
import { arenaWorld, hero } from './ai.bot';

/** Mit Grund ohne fliegenden Körper */
const OHNE: Record<string, string> = {
  bw_bucket: 'die Welle läuft vom Eimer aus über den Boden', sm_wax: 'das Wachs schießt als Fontäne hoch', ap_crackers: 'die Knallfrösche streuen als Funken aus der Hand', oc_throw: 'den Krug zeichnet die Fläche am Ziel (zonesLight.ts)', cm_shackle: 'die Fessel wächst aus dem Boden',
};
const cases = Enemies.all().flatMap((e) => e.abilities.map((id) => [e.id, id] as const)).filter(([, id]) => ['bow', 'throw'].includes(Abilities.get(id).anim));
describe('Würfe und Schüsse', () => {
  it.each(cases)('%s: %s', (foe, id) => {
    const d = Abilities.get(id), w = arenaWorld({ region: 'valtheris', seed: 3, r: 17 }), p = hero(w, 'guardian', 1), { x, z } = w.map.arena!, a = w.spawnEnemy(foe, x, z - 3, { level: 1 });
    Object.assign(a, { x, px: x, z: z - 3, pz: z - 3 }); Object.assign(p, { x, px: x, z: z + 3, pz: z + 3, hp: 1e9 }); p.stats.maxHp = 1e9; a.mem.alert = true; w.grid.rebuild(w.state.actors); w.drain();
    expect(tryCast(w, a, id, p.x, p.z, p.id)).toBe(true); for (let t = 0; t < d.windup + d.active + 0.1; t += 1 / 60) updateActions(w, 1 / 60);
    const lands = w.state.zones.some((q) => q.ownerId === a.id && Math.hypot(q.x - a.x, q.z - a.z) > 2), flies = w.state.projectiles.length > 0 || w.drain().some((e) => e.type === 'fx' && e.x2 !== undefined);
    if (lands && !(id in OHNE)) expect(flies, `${d.name}: nichts verlässt die Waffe`).toBe(true);
  });
});
