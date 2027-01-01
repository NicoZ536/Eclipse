import { expect, it } from 'vitest';
import { remOf } from '../src/ui/core/rem';
it('Große Schrift wächst in kleinen Fenstern nur, soweit das Fenster sie trägt; Telefon, Tablet und Bildschirm wie gewünscht', () => {
  for (const [w, h, base] of [[1600, 900, 18.75], [1280, 720, 15], [1180, 820, 13.9], [1133, 744, 13.5], [820, 1180, 15.7]] as const) expect(remOf(base, 1.3, w, h, false), `${w}x${h}`).toBeCloseTo(base * 1.3, 5);
  expect(remOf(13.5, 1.3, 800, 600, false)).toBe(13.5); expect(remOf(13.5, 1.3, 1024, 500, false)).toBeCloseTo(500 / 36, 5); expect(remOf(14.3, 1.3, 852, 393, true)).toBeCloseTo(18.59, 5); expect(remOf(13.5, 0.85, 800, 600, false)).toBeCloseTo(11.475, 5);
});
