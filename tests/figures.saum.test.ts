/** Bodenlange Roben: Der Saum fällt im Stand immer gleich, egal wie der Zufall Wind und Ruhegesten würfelt. figures.clothbody hält den Zufall fest und misst nur bis zum Anfang des letzten Glieds. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const v = new THREE.Vector3(), q = new THREE.Quaternion(), DT = 1 / 60;
describe('Saum bodenlanger Roben', () => {
  const FOES: [string, RegExp][] = [['mist_witch', /^robe/], ['tide_priest', /^robe/], ['eclipse_acolyte', /^robe/]], HEROES: [string, RegExp, string][] = [['soulcaller', /^(cape|front)/, 'soulstaff'], ['arcanist', /^cape/, 'staff'], ['guardian', /^(cape|tab)/, 'sword_shield'], ['c_healer', /^robe/, 'soulstaff']];
  it.each<[string, RegExp, string?]>([...FOES, ...HEROES])('%s: keine Bahn klappt um, keine Kette endet unter dem Boden', (id, bahn, weapon) => {
    const real = Math.random, folded: string[] = [];
    try {
      for (let s = 1; s <= 10; s++) {
        let r = s * 7919; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
        const a = { ...IDLE_ACTOR, kind: weapon ? 'player' : 'enemy', team: weapon ? 'heroes' : 'foes', defId: id, look: weapon ? { weapon, armorTier: s % 6, weaponTier: 2, tint: '#5a3fa0' } : null, stats: { maxHp: 100 }, hp: 100 } as unknown as Actor, f = createFigure(a, qualityFor('high')) as any; let seq = 9;
        const play = (clip: string, dur: number, sec: number) => { a.anim = { clip, t: 0, dur, seq: ++seq } as Actor['anim']; for (let t = 0; t < sec; t += DT) { a.anim.t += DT; f.update(a, DT, null); } }; play('idle', 0, 0.3 + s * 0.13); play('stagger', 2, 1 + s * 0.1); play('idle', 0, 4);
        for (const c of f.chains.sims.filter((c: any) => bahn.test(c.def.name))) {
          expect(c.def.tip[1], c.def.name).toBeGreaterThan(0); const i = c.n - 1, k = i * 3; q.copy(f.S.q[c.def.parent]).invert();
          v.set(c.dir[k], c.dir[k + 1], c.dir[k + 2]); const rest = v.clone(); v.applyQuaternion(f.S.q[c.def.first + i]).applyQuaternion(q); const turn = (v.angleTo(rest) * 180) / Math.PI; if (turn > 75) folded.push(`${c.def.name} ${turn.toFixed(0)}° bei Startwert ${s}`);
        }
        f.dispose();
      }
    } finally { Math.random = real; }
    expect(folded).toEqual([]);
  });
});
