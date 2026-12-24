/** Schmuck: Amulette hängen an der Kette, Mitte des Anhängers (0, 0); Ringe stehen aufrecht mit dem Stein oben. */
import { arc, around, ball, band, both, disc, gem, group, horn, lathe, mirrored, plate, rays, ring, tube, type Solid, type Tone, type V3 } from './solids';
import { mark, type Mark } from './marks';
import { lensStone, scarabCharm } from './desert';
import { flake, icicle, jingle, lamplet, winder } from './winter';
import { amberLump, anchorOf, knot, whistle } from './sea';
import { apple, blossom, ear, pocketWatch } from './morning';

const PI = Math.PI;
export type Chain = 'links' | 'cord' | 'beads' | 'thorns' | 'plates' | 'ribbon';
function chain(k: Chain): Solid[] {
  const p = arc(0, 0.36, 0.24, -PI * 0.42, PI * 1.42, 14), m: Tone = k === 'cord' ? 'grip' : k === 'thorns' ? 'wood' : k === 'ribbon' ? 'cloth' : 'trim';
  if (k === 'beads') return p.slice(1, -1).map((q, i) => ball(q, i % 3 ? 0.034 : 0.046, i % 3 ? 'stone' : 'glow'));
  if (k === 'links') return p.slice(1, -1).map((q, i) => ring(q, 0.032, 0.01, 'trim', i % 2 ? 'x' : 'z'));
  return [tube(p, k === 'ribbon' ? 0.02 : 0.014, m), ...(k === 'thorns' ? p.filter((_, i) => i % 2).map((q) => horn([q, [q[0] * 1.25, 0.36 + (q[1] - 0.36) * 1.25, 0]], 0.014, 'wood', 4)) : k === 'plates' ? p.filter((_, i) => i % 3 === 1).map((q, i) => group(q, [plate(disc(0.04, 6), 0.02, 'trim')], [0, 0, i])) : [])];
}
export type Pendant = 'coin' | 'bare' | 'locket' | 'vial' | 'cage' | 'trio' | 'tooth' | 'star' | 'moon' | 'drop' | 'shield' | 'heart' | /** hängende Winterblüte */ 'snowdrop' | /** Aufziehschlüssel */ 'winder' | /** Schlittenschelle */ 'jingle' | /** Käfer aus Sonnenglas */ 'scarab' | /** Bernstein mit Muschel */ 'amber' | /** Bootsmannspfeife */ 'whistle' | /** Apfelblüte am Zweig */ 'blossom' | /** Taschenuhr */ 'watch' | /** Apfel */ 'apple';
export function amulet(c: Chain, p: Pendant, m: Mark | null = null): Solid[] {
  const k = (kind: Mark, r: number, z = 0.03, t: Tone = 'trim') => mark(kind, r, [0, -0.02, z], t);
  const body: Record<Pendant, () => Solid[]> = {
    coin: () => [plate(disc(0.17, 16), 0.03, 'steel', 0), ring([0, 0, 0.01], 0.165, 0.016, 'trim'), ...(m ? [k(m, 0.115)] : [])], bare: () => [k(m ?? 'sun', 0.18, 0, 'trim'), gem([0, -0.02, 0.05], 0.03, 0.04)],
    locket: () => [plate(mirrored(0, 0.15, 0.1, 0.17, 0.17, 0.05, 0.13, -0.1, 0, -0.2), 0.07, 'dark'), ...(m ? [k(m, 0.095, 0.045)] : []), ...both(ball([0.15, 0.09, 0], 0.024, 'trim'))], vial: () => [lathe([[0.01, -0.21], [0.075, -0.16], [0.085, -0.04], [0.035, 0.06], [0.035, 0.11]], 'glow', 9), band(0.1, 0.05, 0.05, 'trim'), band(-0.04, 0.09, 0.022, 'trim', 9), ...(m ? [k(m, 0.05, 0.09)] : [])],
    cage: () => [gem([0, -0.03, 0], 0.06, 0.12), ...around(5, () => [tube([[0, 0.12, 0.02], [0, 0.03, 0.1], [0, -0.1, 0.09], [0, -0.2, 0.01]], 0.012, 'trim')]), ...(m ? [k(m, 0.05, 0.11)] : [])], trio: () => [-0.13, 0, 0.13].flatMap((x, i) => [gem([x, i === 1 ? -0.08 : 0.01, 0], 0.045, i === 1 ? 0.13 : 0.085), band(0, 0, 0)].slice(0, 1).concat([group([x, i === 1 ? 0.05 : 0.09, 0], [band(0, 0.035, 0.035, 'trim', 6)])])).concat(m ? [k(m, 0.06, 0.05)] : []),
    tooth: () => [horn([[0, 0.12, 0], [0.05, -0.02, 0.01], [0.02, -0.15, 0], [-0.07, -0.25, 0]], 0.06, 'bone', 6), band(0.09, 0.068, 0.06, 'trim', 7), ...(m ? [k(m, 0.045, 0.06)] : [])], star: () => [plate(disc(0.21, 10, 0.44), 0.05, 'trim'), gem([0, 0, 0.03], 0.055, 0.06), ...(m ? [k(m, 0.07, 0.04, 'dark')] : [])],
    moon: () => [tube(arc(0, -0.03, 0.15, PI * 0.38, -PI * 1.38, 10), Array.from({ length: 11 }, (_, i) => 0.006 + 0.034 * Math.sin((i / 10) * PI)), 'edge', 6), ...(m ? [k(m, 0.075, 0)] : [gem([0, -0.03, 0], 0.045, 0.08)])], drop: () => [lathe([[0.004, 0.13], [0.035, 0.05], [0.085, -0.08], [0.06, -0.16], [0.01, -0.18]], 'glow', 10), ...both(tube([[0, 0.12, 0], [0.1, 0, 0.01], [0.09, -0.13, 0]], [0.016, 0.014, 0.003], 'trim')), ...(m ? [k(m, 0.045, 0.085)] : [])],
    scarab: () => [...scarabCharm(), ...(m ? [k(m, 0.05, 0.1)] : [])],
    snowdrop: () => [group([0, 0.13, 0], [group([0, -0.13, 0], [tube([[0, 0.13, 0], [0.05, 0.12, 0], [0.09, 0.05, 0], [0.05, 0.0, 0]], [0.014, 0.014, 0.013, 0.02], 'cloth'), group([0.05, 0, 0], [...[-0.5, 0.5, 0].map((a, i) => group([0, 0, i === 2 ? 0.03 : 0], [plate([[-0.028, 0], [-0.062, -0.1], [-0.035, -0.19], [0, -0.225], [0.035, -0.19], [0.062, -0.1], [0.028, 0]], 0.022, 'edge')], [0, 0, a])), plate([[-0.02, -0.17], [0, -0.14], [0.02, -0.17], [0, -0.19]], 0.012, 'cloth', 0.05), ball([0, 0.005, 0.01], 0.034, 'cloth')]), plate([[-0.01, 0.12], [-0.09, 0.02], [-0.11, -0.14], [-0.06, -0.03]], 0.016, 'cloth')])], undefined, 1.4), ...(m ? [k(m, 0.05, 0.06)] : [])],
    amber: () => [...amberLump(), ...(m ? [k(m, 0.05, 0.08)] : [])], whistle: () => [...whistle(), ...(m ? [k(m, 0.05, 0.05)] : [])],
    winder: () => [group([0, -0.1, 0], winder(0.25)), gem([0, 0.04, 0.03], 0.034, 0.05), ...(m ? [k(m, 0.05, 0.05)] : [])], jingle: () => [jingle([0, -0.04, 0], 0.13), ring([0, -0.02, 0], 0.134, 0.012, 'steel', 'y'), ...(m ? [k(m, 0.055, 0.12)] : [])],
    blossom: () => [group([0, -0.05, 0.02], blossom(0.17)), tube([[-0.19, 0.08, -0.01], [0, 0.1, -0.02], [0.2, 0.03, -0.01]], [0.014, 0.02, 0.008], 'wood'), ...both(plate([[0.1, 0.07], [0.17, 0.15], [0.26, 0.15], [0.19, 0.07]], 0.016, 'cloth')), group([0.17, -0.17, 0], [ball([0, 0, 0], 0.034, 'stone', 0.042), tube([[0, 0.03, 0], [-0.04, 0.12, 0]], 0.01, 'wood', 4)]), ...(m ? [k(m, 0.05, 0.06)] : [])],
    watch: () => [group([0, -0.07, 0], pocketWatch(0.165)), ...(m ? [k(m, 0.05, 0.08)] : [])], apple: () => [group([0, -0.08, 0], apple(0.15)), ...(m ? [k(m, 0.065, 0.13, 'edge')] : [])],
    shield: () => [plate(mirrored(0, 0.13, 0.15, 0.16, 0.15, -0.02, 0, -0.22), 0.04, 'dark'), plate(mirrored(0, 0.09, 0.115, 0.12, 0.115, -0.01, 0, -0.17), 0.05, 'steel'), ...(m ? [k(m, 0.08, 0.035)] : [])], heart: () => [plate(mirrored(0, 0.05, 0.05, 0.12, 0.13, 0.12, 0.17, 0.03, 0.1, -0.1, 0, -0.2), 0.07, 'glow'), ...both(tube([[0.02, 0.11, 0.03], [0.15, 0.05, 0.04], [0.02, -0.17, 0.04]], 0.012, 'trim')), ...(m ? [k(m, 0.07, 0.045)] : [])],
  };
  return [...chain(c), band(0.13, 0.026, 0.03, 'trim', 6), ...body[p]()];
}
export type Band = 'plain' | 'twist' | 'thorn' | 'links' | 'double' | 'bone' | 'wide' | 'scales';
export type Setting = 'point' | 'round' | 'claws' | 'signet' | 'crown' | 'split' | 'pearl' | 'eye' | 'spike' | 'cluster' | /** Schneestern */ 'flake' | /** kleine Laterne */ 'lamp' | /** Brennglas */ 'lens' | /** Tauknoten */ 'knot' | /** kleiner Anker */ 'anchor' | /** Ähre, um den Finger gebogen */ 'ear' | /** Livreeknopf */ 'button';
export function finger(b: Band, s: Setting, m: Mark = 'sun'): Solid[] {
  const R = 0.2, y = -0.1, top = y + R, hoop = (r: number, t: Tone, z = 0) => ring([0, y, z], R, r, t), bone: Tone = b === 'bone' ? 'bone' : 'trim';
  const bands: Record<Band, () => Solid[]> = {
    plain: () => [hoop(0.026, 'trim')], double: () => [hoop(0.018, 'trim', -0.035), hoop(0.018, 'steel', 0.035), ...rays(5, [0, y, 0], () => [ball([0, R, 0], 0.03, 'dark')])], wide: () => [ring([0, y, 0], R, 0.042, 'trim'), ...rays(8, [0, y, 0.03], () => [ball([0, R, 0], 0.026, 'dark')], 0.4)],
    twist: () => [0, PI].map((q) => tube(Array.from({ length: 21 }, (_, i): V3 => { const a = (i / 20) * PI * 2, w = a * 6 + q; return [Math.cos(a) * (R + Math.cos(w) * 0.018), y + Math.sin(a) * (R + Math.cos(w) * 0.018), Math.sin(w) * 0.022]; }), 0.017, q ? 'steel' : 'trim')), thorn: () => [hoop(0.022, 'wood'), ...rays(7, [0, y, 0], () => [horn([[0, R, 0], [0.03, R + 0.075, 0]], 0.02, 'wood', 4)], 0.5)],
    links: () => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2; return group([Math.cos(a) * R, y + Math.sin(a) * R, 0], [ring([0, 0, 0], 0.045, 0.013, i % 2 ? 'dark' : 'trim', i % 2 ? 'x' : 'z')], [0, 0, a]); }), bone: () => [tube(arc(0, y, R, PI * 0.62, PI * 2.38, 14), Array.from({ length: 15 }, (_, i) => 0.024 + (i % 2 ? 0.007 : 0)), 'bone', 6)], scales: () => [hoop(0.02, 'steel'), ...rays(9, [0, y, 0], () => [plate([[-0.05, R - 0.01], [0.05, R - 0.01], [0.03, R + 0.05], [0, R + 0.075], [-0.03, R + 0.05]], 0.05, 'steel')], 0.35)],
  };
  const T: V3 = [0, top + 0.02, 0], sets: Record<Setting, () => Solid[]> = {
    point: () => [group(T, [lathe([[0.03, 0], [0.075, 0.03], [0.07, 0.06]], bone, 8)]), gem([0, top + 0.12, 0], 0.07, 0.11)], round: () => [group(T, [lathe([[0.03, 0], [0.095, 0.03], [0.095, 0.05]], bone, 10)]), ball([0, top + 0.1, 0], 0.08, 'glow', 0.065, 10)], claws: () => [gem([0, top + 0.13, 0], 0.06, 0.1), ...both(horn([[0.02, top, 0.02], [0.11, top + 0.06, 0.02], [0.05, top + 0.2, 0.02]], 0.026, bone))],
    signet: () => [plate(disc(0.13, 8).map(([a, c]): [number, number] => [a, c * 0.8 + top + 0.09]), 0.05, 'steel'), mark(m, 0.09, [0, top + 0.09, 0.03])], crown: () => [plate([[-0.1, top], [0.1, top], [0.14, top + 0.17], [0.06, top + 0.08], [0, top + 0.21], [-0.06, top + 0.08], [-0.14, top + 0.17]], 0.045, 'trim'), gem([0, top + 0.05, 0.03], 0.034, 0.045)],
    split: () => [...both(gem([0.075, top + 0.09, 0], 0.05, 0.09, 'glow', [0, 0, -0.4])), band(0, 0, 0)].slice(0, 2).concat([group(T, [band(0.01, 0.05, 0.05, bone, 7)])]), pearl: () => [ball([0, top + 0.09, 0], 0.07, 'edge', 0.07, 10), ...both(tube([[0.01, top, 0], [0.1, top + 0.03, 0], [0.09, top + 0.14, 0]], [0.026, 0.022, 0.004], bone))], eye: () => [plate(mirrored(0, 0.085, 0.09, 0.05, 0.16, 0, 0.09, -0.05, 0, -0.085).map(([a, c]): [number, number] => [a, c + top + 0.08]), 0.05, 'dark'), ball([0, top + 0.08, 0.02], 0.05, 'glow')],
    lens: () => lensStone(top),
    knot: () => knot(top), anchor: () => [group([0, top + 0.13, 0], anchorOf('steel', 'trim'), undefined, 0.15), band(top + 0.005, 0.05, 0.04, bone, 8)],
    flake: () => [group([0, top + 0.13, 0], flake(0.15, 'stone', 0.03)), ...[-0.07, 0.07].map((x, i) => icicle(x, top + 0.01, i ? 0.09 : 0.12, 0.02, 0.01))], lamp: () => [group([0, top + 0.13, 0], lamplet('steel'), undefined, 0.25), ...both(horn([[0.03, top, 0], [0.12, top + 0.03, 0], [0.12, top + 0.13, 0]], 0.024, bone))],
    ear: () => [group([-0.05, top - 0.02, 0.01], ear(0.3), [0, 0, 0.75]), group([0.05, top - 0.02, 0.02], ear(0.3), [0, 0, -0.75]), ball([0, top + 0.02, 0.02], 0.04, 'glow', 0.034)],
    button: () => [group([0, top + 0.07, 0], [plate(disc(0.13, 14), 0.05, 'trim'), ring([0, 0, 0.024], 0.115, 0.014, 'steel'), ...both(plate([[0.018, 0.018], [0.05, 0.018], [0.05, 0.05], [0.018, 0.05]], 0.02, 'dark', 0.026), plate([[0.018, -0.05], [0.05, -0.05], [0.05, -0.018], [0.018, -0.018]], 0.02, 'dark', 0.026)), tube([[-0.034, -0.034, 0.045], [0.034, 0.034, 0.045]], 0.008, 'edge', 4), tube([[0.034, -0.034, 0.045], [-0.034, 0.034, 0.045]], 0.008, 'edge', 4)])],
    spike: () => [...[-0.6, 0, 0.6].map((a, i) => horn([[Math.sin(a) * 0.04, top + 0.01, 0], [Math.sin(a) * (i === 1 ? 0.2 : 0.22), top + Math.cos(a) * (i === 1 ? 0.24 : 0.17), 0]], 0.036, 'steel', 5)), gem([0, top + 0.04, 0.03], 0.03, 0.04)], cluster: () => [[0, 0.09, 0.055, 0.075], [0.085, 0.045, 0.036, 0.055], [-0.085, 0.045, 0.036, 0.055], [0.05, 0.14, 0.03, 0.05], [-0.05, 0.14, 0.03, 0.05]].map(([x, h, r, l]) => gem([x!, top + h!, x ? 0.02 : 0], r!, l!)),
  };
  return [...bands[b](), ...sets[s]()];
}
