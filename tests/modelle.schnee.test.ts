/** Modelle aus dem Generator an vereisten Orten: Schnee nur dort, wo ihn auch der Bauplan trägt */
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/render/environment/theme';
import { washColor } from '../src/render/geo/Geo';
import { SNOW } from '../src/render/props/frost';
import { propGeometry } from '../src/render/props';
import '../src/render/props/imported';
import { THAWED } from '../src/sim/world/gen/canvas';

/** gespeicherte Farbe des Schnees (Wurzel der linearen Werte, wie in Geo.build) */
const WHITE = washColor(SNOW).map(Math.sqrt);
/** Anteil der nach oben zeigenden Punkte in der Farbe des Schnees */
function snowy(kind: string, variant: number, region: 'ashlands' | 'undercity' | 'frostcrown' | 'citadel' | 'morningland' | 'skychain'): number {
  const g = propGeometry(kind, variant, THEMES[region]), n = g.getAttribute('normal'), c = g.getAttribute('aCol'); let up = 0, white = 0;
  for (let i = 0; i < n.count; i++) if (n.getY(i) > 0.8) { up++; if ([c.getX(i), c.getY(i), c.getZ(i)].every((x, k) => Math.abs(x - WHITE[k]!) < 0.05)) white++; }
  return white / up;
}
describe('Schnee auf Modellen', () => {
  it.each([['bell_frame', 1], ['charcoal_kiln', 0], ['charcoal_kiln', 1]])('%s/%i trägt ihn vereist, aufgetaut und im Keller nicht', (kind, v) => {
    expect(snowy(kind, v, 'ashlands')).toBeGreaterThan(0.6);
    expect(snowy(kind, THAWED + v, 'ashlands')).toBeLessThan(0.15);
    expect(snowy(kind, v, 'undercity')).toBeLessThan(0.15);
  });
  it('Zitadelle, Land im Morgen und Himmelskette kennen keinen Winter, die Frostkrone schon', () => {
    for (const kind of ['firewood', 'child_bed', 'sledge', 'bell_frame']) {
      expect(snowy(kind, 0, 'frostcrown') - snowy(kind, THAWED, 'frostcrown'), kind).toBeGreaterThan(0.03); expect(snowy(kind, THAWED, 'ashlands'), `${kind} aufgetaut`).toBeLessThan(0.15);
      for (const land of ['citadel', 'morningland', 'skychain'] as const) expect(snowy(kind, 0, land), `${kind} in ${land}`).toBeLessThan(0.15);
    }
  });
});
