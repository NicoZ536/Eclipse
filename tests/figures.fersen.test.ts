/** Der Umhang liegt über den Fersen, auch im schnellsten Ausfallschritt: Der zurücktretende Fuß stößt ihn vor sich her, statt hindurchzutreten. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { ClassId, WeaponType } from '../src/contracts/ids';
import { createFigure } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import { qualityFor } from '../src/render/quality';
import { MOVES, abilitiesOf, heroActor } from './figures.griff.kit';

const WEAPONS: [ClassId, readonly WeaponType[]][] = [['guardian', ['sword_shield', 'hammer', 'greatsword']], ['arcanist', ['staff', 'crystal']], ['soulcaller', ['soulstaff', 'cursedbook']]];
interface Cape { def: { name: string }; n: number; d: Float64Array; r: Float64Array }
const DT = 1 / 60, FAR = 3;
describe('Umhang und Fersen', () => {
  it.each(WEAPONS)('%s: Kein Fuß steht durch den Umhang', (id, weapons) => {
    const random = Math.random, ray = new THREE.Ray(), hit = new THREE.Vector3(); let worst = 0, where = '', most = 0, when = '';
    try {
      for (const weapon of weapons) for (const t of [...MOVES, ...abilitiesOf(id, weapon)]) for (const seed of [7, 11]) {
        if (t.dead || t.downed) continue; // dort liegt der Stoff am Boden
        let r = seed * 7919; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
        const a = heroActor({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }) as unknown as Record<string, any>, f = createFigure(a as never, qualityFor('high')) as any, [w, c, e] = t.time ?? [0, 0, 0], long = t.time ? w + c + e : t.dur ?? 1.6;
        for (let i = 0; i < 40; i++) f.update(a, DT, null);
        Object.assign(a, { guarding: !!t.guard, anim: { clip: t.clip ?? 'idle', t: 0, dur: t.time ? long : t.dur ?? 0, seq: 2 }, action: t.time ? { id: t.act, phase: 'windup', t: 0, windup: w, active: c, recover: e, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } : null });
        const root = f.root as THREE.Object3D, capes = (f.chains.sims as Cape[]).filter((s) => s.def.name.startsWith('cape')); expect(capes.length).toBeGreaterThan(1);
        const at = (s: Cape, i: number) => new THREE.Vector3().fromArray(s.r, i * 3).sub(root.position).divideScalar(root.scale.x);
        let run = 0; for (let s = 0; s < long; s += DT) {
          a.anim.t += DT; if (a.action) { a.action.t += DT; a.action.phase = a.action.t < w ? 'windup' : a.action.t < w + c ? 'active' : 'recover'; }
          root.position.x += Math.sin(t.dir ?? 0) * (t.speed ?? 0) * DT; root.position.z += Math.cos(t.dir ?? 0) * (t.speed ?? 0) * DT; f.update(a, DT, null);
          const sheet = capes.map((q) => Array.from({ length: q.n + 1 }, (_, i) => at(q, i)));
          let step = 0; ray.direction.fromArray(capes[0]!.d); for (const foot of [B.footL, B.footR]) {
            ray.origin.copy(f.S.p[foot]).addScaledVector(ray.direction, -FAR);
            for (let k = 0; k + 1 < sheet.length; k++) for (let i = 0; i < capes[k]!.n; i++) { const [p, q] = [sheet[k]!, sheet[k + 1]!]; if (!ray.intersectTriangle(p[i]!, q[i]!, p[i + 1]!, false, hit) && !ray.intersectTriangle(q[i]!, q[i + 1]!, p[i + 1]!, false, hit)) continue; const deep = FAR - hit.distanceTo(ray.origin); step = Math.max(step, deep); if (deep > worst) { worst = deep; where = `${weapon} ${t.name} ${s.toFixed(2)} s, Startwert ${seed}`; } }
          }
          run = step > 0.02 ? run + 1 : 0; if (run > most) { most = run; when = `${weapon} ${t.name} ${s.toFixed(2)} s, Startwert ${seed}`; }
        }
        f.dispose();
      }
    } finally { Math.random = random; }
    expect(most, when).toBeLessThanOrEqual(2); expect(worst * 100, where).toBeLessThan(20); // Bilder und Zentimeter, die das Fußgelenk hinter dem Stoff steht; vorher fünf Bilder und 40 cm
  }, 90_000);
});
