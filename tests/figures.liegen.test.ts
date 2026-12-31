/** Gefallene liegen auf dem Boden: Rumpf und Füße schweben nicht, gleich von welcher Seite der Treffer kam. Lange Stäbe nach dem Sturz: Wer fällt, dessen Stab liegt auf dem Boden, nicht darin. Gemessen wie im Spiel (Sturz 1,2 s) und danach im Liegen. */
import './packs.all';
import './modelle.dateien';
import { afterEach, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { Rng } from '../src/core/rng';
import { ITEM_BASES } from '../src/data/items';
import * as THREE from 'three';
import { createFigure, figureModel } from '../src/render/figures';
import { B } from '../src/render/figures/core/rig';
import { qualityFor } from '../src/render/quality';
import { heroActor, inspect, loadOf } from './figures.griff.kit';

const STAVES = ITEM_BASES.filter((b) => b.slot === 'weapon' && (b.weapon === 'staff' || b.weapon === 'soulstaff'));
afterEach(() => { vi.restoreAllMocks(); });

it('kennt die Stäbe', () => { expect(STAVES.length).toBeGreaterThan(30); });
it.each(STAVES.map((b) => [b.id, b] as const))('%s liegt nach dem Sturz auf dem Boden', (_id, b) => {
  const r = new Rng(7); vi.spyOn(Math, 'random').mockImplementation(() => r.next());
  const found = inspect({ id: b.weapon === 'staff' ? 'arcanist' : 'soulcaller', look: { weapon: b.weapon!, armorTier: 3, weaponTier: 3, tint: '#5a3fa0', gear: { weapon: b.id } } }, { name: 'death', clip: 'death', dead: true, dur: 1.2, watch: 2 });
  expect(found.waffe_im_bodenR?.value ?? 0).toBeLessThan(5); // cm; dünne Zacken dürfen ins Gras
});

const HEROES = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' } as const, FALLEN = [...Object.keys(HEROES), 'c_guardian', 'c_healer', 'c_hunter', 'c_arcanist', 'npc_talla', 'sol_pike', 'sol_crossbow'];
it.each(FALLEN.flatMap((id) => (['front', 'back', 'left', 'right'] as const).map((side) => [id, side] as const)))('%s, getroffen von %s, schwebt nicht', (id, side) => {
  const r = new Rng(7); vi.spyOn(Math, 'random').mockImplementation(() => r.next());
  const weapon = HEROES[id as keyof typeof HEROES], look = weapon ? { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } : undefined, a = heroActor({ id, look } as never), f = createFigure(a, qualityFor('high')) as unknown as { S: { q: THREE.Quaternion[]; p: THREE.Vector3[] }; struck: string; update(...x: unknown[]): void; dispose(): void }, run = (n: number) => { for (let i = 0; i < n; i++) { a.anim.t += 1 / 60; f.update(a, 1 / 60, null); } };
  run(40); a.dead = true; a.anim = { clip: 'death', t: 0, dur: 1.2, seq: 2 }; f.struck = side; run(150);
  const low = new Float64Array(B.COUNT).fill(9), v = new THREE.Vector3(); for (const o of loadOf(figureModel(id, look as never, 1), 0)) if (o.bone < B.COUNT) low[o.bone] = Math.min(low[o.bone]!, v.set(o.x, o.y, o.z).applyQuaternion(f.S.q[o.bone]!).add(f.S.p[o.bone]!).y);
  f.dispose(); const cm = (...b: number[]) => Math.min(...b.map((i) => low[i]!)) * 100;
  expect(cm(B.hips, B.spine, B.chest), 'Rumpf').toBeLessThan(16); expect(Math.min(cm(B.legL, B.shinL, B.footL, B.toeL), cm(B.legR, B.shinR, B.footR, B.toeR)), 'unteres Bein').toBeLessThan(6);
  expect(Math.max(cm(B.legL, B.shinL, B.footL, B.toeL), cm(B.legR, B.shinR, B.footR, B.toeR)), 'oberes Bein').toBeLessThan(26);
});
