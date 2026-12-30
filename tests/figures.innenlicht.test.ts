/** Innenseiten offener Schalen tragen ihre Kennung: Ohne sie bekämen sie im Shader eine Koronakante wie eine Außenseite (material.ts, INSIDE) */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { figureModel } from '../src/render/figures';
import { INSIDE, PELT } from '../src/render/figures/core/material';
import { importedFile } from '../src/render/imported';

const angles = (id: string): number[] => {
  const g = figureModel(id, null, 0.65).geometry, h = g.getAttribute('hatchDir'), index = g.index!.array, body = g.userData.body as number;
  return Array.from({ length: body }, (_, i) => h.getZ(index[i]!));
};

describe('Licht auf Innenseiten', () => {
  it('die Kennung liegt über allen Zeichenarten', () => expect(INSIDE).toBeGreaterThan(PELT + Math.PI));
  it.each(['sol_crossbow', 'sol_medic', 'bell_bearer'])('%s: genau die Innenseiten sind gekennzeichnet', (id) => {
    const inner = importedFile(id)!.data!.lining![1].length; expect(inner).toBeGreaterThan(0);
    expect(angles(id).filter((z) => z > PELT + Math.PI).length).toBe(inner);
  });
});
