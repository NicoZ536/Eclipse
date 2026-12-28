/** Kolorierte Motive der Beute: vollständig, im Feld, in fester Bauweise und auf 60 Bildpunkten unverwechselbar. Nächste Paare ausgeben: `NEAR=1 npx vitest run tests/ui.wares.test.ts` */
import { UNDERCITY_READY } from '../src/data/stages';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { ITEM_BASES } from '../src/data/items';
import { MYTHIC_BASES, gradeOf, patches, wareArt } from '../src/ui/icons/ware';
import { motif, wareSvg } from '../src/ui/panels/wares/draw';
import { STUDIES } from '../src/ui/icons/wareStudies';
import { apart, raster, shapeApart } from './ui.wares.kit';

const goods = ITEM_BASES.filter((b) => b.look), handmade = goods.filter((b) => b.unique), mythic = MYTHIC_BASES;
describe('Motive', () => {
  it('jede neue Grundform hat eines, Einzelstücke und Set-Teile eine eigene Handarbeit', () => {
    expect(goods.length).toBe(640); for (const b of goods) { const s = wareArt(b.id, mythic.has(b.id))!; expect(s, b.id).toMatch(/^<path/); expect(s, b.id).not.toMatch(/NaN|undefined|Infinity|url\(| id=/); }
    /* Bilder der Unterstadt liegen bereit, die Stücke gibt es erst mit der Etappe */ expect([...handmade.map((b) => b.id), ...(UNDERCITY_READY ? [] : ['u_felt_soles', 'u_crier_hat', 'u_key_ring'])].sort()).toEqual(Object.keys(STUDIES).sort()); for (const [id, s] of Object.entries(STUDIES)) expect([s.under, s.over, s.behind, s.work].reduce((n, l) => n + (l?.().length ?? 0), 0), id).toBeGreaterThan(0);
    expect(wareArt('w_hammer_1')).toBeUndefined(); expect(wareArt('gibt es nicht')).toBeUndefined();
  });
  it('ergänzen die Zeichnungen des Gepäcks lückenlos: jede Grundform hat genau ein Bild', () => { for (const b of ITEM_BASES) { expect([!!wareSvg(b.id), !!wareArt(b.id)], b.id).toEqual([!b.look, !!b.look]); expect(motif(b.id), b.id).toMatch(/^<svg xmlns/); } });
  it('füllen das Feld und bleiben darin', () => {
    for (const b of goods) { const r = raster(patches(b)), n = r.on.reduce((s, v) => s + v, 0) / r.on.length; expect(n, `${b.id} zu klein`).toBeGreaterThan(0.06) /* ohne Tuschekontur gezählt */; expect(n, `${b.id} zu voll`).toBeLessThan(0.86); for (const p of patches(b)) for (const [x, y] of p.pts) { expect(x, b.id).toBeGreaterThanOrEqual(1.9); expect(x, b.id).toBeLessThanOrEqual(94.1); expect(y, b.id).toBeGreaterThanOrEqual(1.9); expect(y, b.id).toBeLessThanOrEqual(94.1); } }
  });
  it('zeigen die Güte in Formen', () => { const by = (g: number) => goods.filter((b) => gradeOf(b, mythic.has(b.id)) === g).length; expect(by(0)).toBeGreaterThan(100); expect(by(1)).toBeGreaterThan(100); expect(by(3)).toBe(10); expect(wareArt('u_black_sun', true)).toContain('<circle'); expect(wareArt('u_oak_oath')).not.toContain('<circle'); });
  it('keine zwei sehen in einer Zelle von 60 Bildpunkten gleich aus, auch nicht ohne Farbe', () => {
    const l = goods.map((b) => ({ id: b.id, r: raster(patches(b)) })), near: [number, number, string][] = [];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i]!, b = l[j]!, c = apart(a.r, b.r); if (c < 0.4) near.push([c, shapeApart(a.r, b.r), `${a.id} – ${b.id}`]); }
    near.sort((a, b) => a[0] - b[0]); if (process.env.NEAR) process.stdout.write(near.slice(0, 20).map((x) => `${x[0].toFixed(2)} ${x[1].toFixed(2)} ${x[2]}`).join('\n') + '\n');
    expect(near.filter((x) => x[0] < 0.18 || x[1] < 0.1).map((x) => x[2])).toEqual([]);
  }, 60_000);
});
