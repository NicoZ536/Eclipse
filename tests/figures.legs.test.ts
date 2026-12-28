/** Beine der Vierbeiner: Jede Seite hängt an ihren eigenen Knochen, sonst laufen rechte Beine mit den linken mit. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { figureModel } from '../src/render/figures';
import { MODELS } from '../src/render/figures/models';

/** Der Glaskäfer läuft auf sechs eigenen Beinen */
const QUADS = Object.keys(MODELS).filter((id) => id !== 'glass_beetle' && figureModel(id, null, 0.7).rig.has('frontLU'));

describe('Beine der Vierbeiner', () => {
  it('findet die Vierbeiner', () => { for (const id of ['ice_hound', 'thorn_beast', 'hollow_stag', 'war_hound', 'npc_mule', 'npc_cat_gizmo']) expect(QUADS).toContain(id); });
  for (const id of QUADS) it(`${id}: rechte Beine an rechten, linke an linken Knochen`, () => {
    const { geometry, rig } = figureModel(id, null, 0.7), at = geometry.getAttribute('position'), bone = geometry.getAttribute('skinIndex'), weight = geometry.getAttribute('skinWeight'), count = { L: 0, R: 0 }, wrong: string[] = [];
    for (let i = 0; i < at.count; i++) {
      const name = rig.names[bone.getX(i)]!, side = /^(?:front|back)([LR])[UMF]$/.exec(name)?.[1] as 'L' | 'R' | undefined; if (!side || weight.getX(i) < 0.8) continue;
      // Nahe der Mitte dürfen sich die Seiten berühren; gemessen wird erst ab der halben Beinbreite
      count[side]++; const x = at.getX(i) * (side === 'L' ? 1 : -1); if (x < -Math.abs(rig.at(name)[0]) / 2) wrong.push(name);
    }
    expect(wrong.length, [...new Set(wrong)].join(' ')).toBe(0); expect(count.L).toBeGreaterThan(20); expect(Math.abs(count.L - count.R) / count.L).toBeLessThan(0.35);
  });
});
