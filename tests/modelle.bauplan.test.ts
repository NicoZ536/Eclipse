/** Teile des Bauplans, die neben einem Modell aus dem Generator stehen bleiben (`keep`) */
import { describe, expect, it } from 'vitest';
import { hashString } from '../src/core/rng';
import { THEMES } from '../src/render/environment/theme';
import { Geo } from '../src/render/geo/Geo';
import { keepParts, replacedPoints } from '../src/render/imported/keep';
import { findDef } from '../src/render/props';
import { Kit } from '../src/render/props/kit';

const plan = (kind: string, v: number) => { const geo = new Geo(1); findDef(kind)!.build(new Kit(geo, THEMES.hub, hashString(kind) + v * 101, v), v); return geo; };
const moving = (g: Geo) => g.idx.filter((v) => g.mov[v * 4]! > 0).length / 3;

describe('Behaltene Teile des Bauplans', () => {
  it('Bewegtes bleibt vollständig und behält seine Bewegung', () => {
    const portal = plan('b_portal', 3), to = new Geo(1); keepParts(portal, [{ what: 'move' }], to);
    expect(moving(portal)).toBeGreaterThan(300); expect(to.tris).toBe(moving(portal)); expect(moving(to)).toBe(to.tris);
    expect(replacedPoints(portal, [{ what: 'move' }]).length / 9).toBe(portal.tris - to.tris);
  });
  it('ein Kasten trennt das Sinnbild vor dem Haus ab, `shift` rückt es', () => {
    const smithy = plan('b_smithy', 2), box: [[number, number, number], [number, number, number]] = [[-3, -1, 2.55], [3, 0.12, 5]], to = new Geo(1), still = new Geo(1);
    keepParts(smithy, [{ box, shift: [0.5, 0, 0] }], to); expect(to.tris).toBeGreaterThan(20);
    const z = replacedPoints(smithy, [{ box }]).filter((_, i) => i % 3 === 2); expect(Math.max(...z)).toBeLessThan(3);
    keepParts(smithy, [{ box }], still); to.pos.forEach((p, i) => expect(p).toBeCloseTo(still.pos[i]! + (i % 3 ? 0 : 0.5), 6));
  });
});
