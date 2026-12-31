import { describe, expect, it } from 'vitest';
import { GROUND_EDGE, GROUND_STYLE } from '../src/render/fx/zonesGround';
import { HUNT_ART } from '../src/render/fx/zonesHuntsGround';
import { LIGHT_ART } from '../src/render/fx/zonesLightGround';

/** Rechnet den Netzrand des Eckpunkt-Shaders nach: m = Rand nach außen, h = Tiefe nach innen. Bildpunktgröße wie auf dem iPhone quer (rund 5 cm je Punkt). */
const js = GROUND_EDGE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/-\(viewMatrix\*vec4\(iPos\.xyz,1\.\)\)\.z/, '26').replace(/projectionMatrix\[1\]\[1\]/, '3.17').replace(/uResolution\.y/, '884').replace(/uLinePx/, '10.35')
  .replace(/\bint (?=\w+=)/g, 'let ').replace(/\bfloat (?=\w+=)/g, 'let ').replace(/\bint\(/g, 'Math.trunc(').replace(/\b(floor|max|min)\(/g, 'Math.$1(');
const run = new Function('k', 'r', 'iShp', 'iSt', 'iEx', `let m=.42,h=1e3; ${js} return { m, h };`) as (k: number, r: number, iShp: object, iSt: object, iEx: object) => { m: number; h: number };
const edge = (style: number, o: { k?: number; r?: number; burst?: number; foe?: boolean; art?: number } = {}) => run(o.k ?? 0, o.r ?? 3, { y: o.r ?? 3, z: 0, w: 0 }, { x: 1, y: o.burst ?? -1, z: o.foe ? 1 : 0, w: 0.5 }, { x: style, y: 0, z: (o.art ?? 0) + 0.37, w: 5 });
/** Kantenglättung nach der Formel der Striche: 1,15 Punkte zu 5 cm */ const SOFT = 0.058, S = GROUND_STYLE;

describe('Netz der Bodenzonen', () => {
  it('reicht über jede Zeichnung hinaus, die über die Trefferfläche tritt', () => {
    /* größter Ausschlag der Zeichnung über die Kante, aus den Formeln der Stile: Rauschen und Schwingungen am Anschlag */
    const out: [number, number][] = [[S.frost, 0.15], [S.poison, 0.12], [S.shadow, 0.075], [S.snow, 0.258], [S.lamp, 0.08], [S.net, 0.035], [S.day, 0.06], [S.hearth, 0.01]];
    for (const [s, reach] of out) expect(edge(s).m, String(s)).toBeGreaterThanOrEqual(Math.min(0.3, reach + SOFT)); /* 0,3 m war schon immer die Grenze */
    for (const s of Object.values(S)) expect(edge(s, { foe: true }).m, `feindlicher Saum ${s}`).toBeGreaterThanOrEqual(0.035 + SOFT);
  });
  it('lässt dem Aufriss eines Einschlags seinen Platz', () => {
    for (const s of Object.values(S)) for (const k of [0, 1, 2, 3]) { expect(edge(s, { k, burst: 0.05 }).m).toBe(0.42); expect(edge(s, { k, burst: 0.5 }).m).toBeGreaterThanOrEqual(0.254 + SOFT); }
  });
  it('bleibt weit, wo ein Stil nicht an der Kante endet', () => {
    for (const s of [S.smoke, S.rain, S.void, S.gloom, S.flood, S.wave, S.soul, S.hunt, S.light]) expect(edge(s).m).toBe(0.3);
    for (const s of [S.poison, S.shadow, S.vortex, S.storm, S.seal]) expect(edge(s, { k: 2 }).m, 'nur im Kreis enger').toBe(0.3);
  });
  it('schneidet innen nur weg, was leer ist', () => {
    /* innerste Kante der Bänder samt Tuschesaum, aus den Bildern der Jagd und der Wüste */
    const inner: [number, number, (r: number) => number][] = [[S.hunt, HUNT_ART.count, (r) => r * 0.8 - 0.24], [S.hunt, HUNT_ART.ring, (r) => r * 0.795 - 0.055], [S.hunt, HUNT_ART.paws, (r) => r * 0.76 - 0.12 - (0.23 + 0.052 + 0.045) / 1.25], [S.hunt, HUNT_ART.rack, (r) => r * 0.84 - 0.15], [S.hunt, HUNT_ART.crank, (r) => r * 0.62 - 0.05], [S.hunt, HUNT_ART.fur, (r) => r * 0.6 - 0.26], [S.light, LIGHT_ART.gauge, (r) => r * 0.8 - 0.305]];
    for (const [s, art, at] of inner) for (const r of [0.8, 1.6, 3, 6]) expect(r - edge(s, { art, r }).h, `Bild ${s}/${art} bei ${r} m`).toBeLessThanOrEqual(at(r) - SOFT * 0.95);
    expect(edge(S.hunt, { art: HUNT_ART.wet }).h).toBe(1e3); expect(edge(S.poison).h).toBe(1e3);
  });
  it('gilt nur für Kreise und Dauerflächen', () => { expect(edge(S.hunt, { art: HUNT_ART.ring, k: 2 }).h).toBe(1e3); });
});
