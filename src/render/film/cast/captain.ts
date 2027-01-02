/** Der Hauptmann von Valtheris für `b_valtheris`, lebend und hundert Jahre später. Beide tragen denselben Körper: Der Lebende bekommt ein Gesicht unter einem Helm mit denselben Hörnern, der Tote verliert sein Leuchten und zündet es erst auf Zuruf. */
import * as THREE from 'three';
import { fallenGuardian } from '../../figures/models/bosses_b_guard';
import type { Rig, V3 } from '../../figures/core/rig';
import { Sculpt } from '../../figures/core/sculpt';
import { bakeSteps } from '../../figures/core/sculpt';
import type { Steps } from '../../figures/core/tables';
import type { ExtraCtx, FigureModel } from '../../figures/model';
import { cloth, metal } from '../../figures/parts/body';
import { throat } from '../../figures/parts/face';
import { faceBones, fineFace, setMien, type FineFace } from '../../figures/parts/fineface';
import { wide } from '../../figures/core/slim';
import { fullBeard, headPoint, moustache } from '../../figures/parts/character';

/** Kopfhöhe im Maß des Modells, passend zum breiten Panzer; so viel tiefer als der Schädel sitzt das Kinn, damit der Hals kurz bleibt */ const HEAD = 0.345, LOW = 0.085;
const FACE: FineFace = { tone: '#c9966f', deep: '#7d5240', warm: '#c9725a', iris: '#5f7f92', rim: '#2c3f4c', brow: '#4a3a32', lips: '#a5614f', lipLow: '#b8705c', stubble: 0.5, scalp: '#4a3a32', own: 0.5, lit: 1.24, lean: true, build: { jaw: 0.16, wide: 0.03, chin: 0.5, cheek: 0.7, ridge: 0.8, gaunt: 0.4, nose: [1.1, 1.15, 0.5], browW: 1.2, open: 0.92, lip: 0.85, bare: true, eye: { bag: 0.35, lash: 0 } } };
type Attr = THREE.BufferAttribute;
/** Behält nur die Dreiecke, deren Ecken alle bleiben dürfen; `userData.body` trennt Körper und Tuschehülle */
function carve(g: THREE.BufferGeometry, keep: (i: number) => boolean): THREE.BufferGeometry {
  const ix = g.index!.array, split = g.userData.body as number, out: number[] = []; let body = 0;
  for (let i = 0; i < ix.length; i += 3) { if (i === split) body = out.length; const a = ix[i]!, b = ix[i + 1]!, c = ix[i + 2]!; if (keep(a) && keep(b) && keep(c)) out.push(a, b, c); }
  if (split >= ix.length) body = out.length; const r = new THREE.BufferGeometry(), map = new Map<number, number>(), used: number[] = [], index = out.map((v) => { let n = map.get(v); if (n === undefined) { map.set(v, (n = used.length)); used.push(v); } return n; });
  for (const [name, at] of Object.entries(g.attributes) as [string, Attr][]) { const n = at.itemSize, arr = new (at.array.constructor as new (n: number) => THREE.TypedArray)(used.length * n); used.forEach((v, i) => { for (let k = 0; k < n; k++) arr[i * n + k] = at.array[v * n + k]!; }); r.setAttribute(name, new THREE.BufferAttribute(arr, n, at.normalized)); }
  r.setIndex(new THREE.BufferAttribute(used.length > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1)); r.userData.body = body; return r;
}
/** Zwei Netze derselben Figur zu einem: Körper, Körper, Hülle, Hülle */
function weld(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const na = a.getAttribute('position').count, out = new THREE.BufferGeometry(), ba = a.userData.body as number, bb = b.userData.body as number, ia = a.index!.array, ib = b.index!.array, shift = (from: number, to: number) => Array.from(ib.slice(from, to), (v) => v + na);
  for (const [name, at] of Object.entries(a.attributes) as [string, Attr][]) { const o = b.getAttribute(name) as Attr, arr = new (at.array.constructor as new (n: number) => THREE.TypedArray)(at.array.length + o.array.length); arr.set(at.array); arr.set(o.array, at.array.length); out.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize, at.normalized)); }
  out.setIndex(new THREE.BufferAttribute(new Uint32Array([...ia.slice(0, ba), ...shift(0, bb), ...ia.slice(ba), ...shift(bb, ib.length)]), 1)); out.userData.body = ba + bb; return out;
}
const hsl = { h: 0, s: 0, l: 0 }, c = new THREE.Color();
/** violettes Leuchten und violetter Stoff */ const violet = () => hsl.h > 0.66 && hsl.h < 0.86 && hsl.s > 0.22;

/** Stellen, die im Toten einzeln aufglühen: Kern, Augen, Klinge */
const GLOW = ['x_glutK', 'x_glutL', 'x_glutR', 'x_glutS'] as const;
export interface Glut { heart: number; eyes: number; blade: number }
/** Baut beide Fassungen aus einem eigenen Modell des Wächters. `glut` stellt das Leuchten des Toten ein, 0 = erloschen. */
export function* captains(m: FigureModel, glut: Glut): Steps<{ alive: FigureModel; dead: FigureModel }> {
  const rig = m.rig, skull = rig.at('head'), h: V3 = [skull[0], skull[1] - LOW, skull[2]], k = rig.at('x_kern'), src = wide(m.geometry), names = rig.names, P = src.getAttribute('position'), I = src.getAttribute('skinIndex'), bone = (g: THREE.BufferGeometry, i: number) => names[g.getAttribute('skinIndex').getX(i)]!;
  void P; void I; for (const [n, at, up] of [['x_glutK', k, 'chest'], ['x_glutL', [0.09, skull[1] + 0.1, skull[2] + 0.17], 'head'], ['x_glutR', [-0.09, skull[1] + 0.1, skull[2] + 0.17], 'head'], ['x_glutS', rig.at('wpnR'), 'wpnR']] as [string, V3, string][]) rig.bone(n, up, at);
  /** Splitter, Ring und Schwingen des Kampfes kommen nie ins Bild */ const lean = carve(src, (i) => !/^x_(split|ring|wing)/.test(bone(src, i))); yield;
  // ---- der Lebende: Totenschädel weg, die Hörner bleiben und rücken an den Helm
  const face = Object.create(rig, { body: { value: { ...rig.body, head: HEAD } }, at: { value: (n: string) => (n === 'head' ? h : rig.at(n)) } }) as Rig, none: Glut = { heart: 0, eyes: 0, blade: 0 }; faceBones(face);
  const body = carve(lean, (i) => bone(lean, i) !== 'head'), bc = body.getAttribute('color') as Attr, bm = body.getAttribute('aMat') as Attr, steel = new THREE.Color('#5c6884'), gold = new THREE.Color('#d2a24c'), red = new THREE.Color('#8f3330');
  for (let i = 0; i < bc.count; i++) {
    const n = bone(body, i); c.setRGB(bc.getX(i), bc.getY(i), bc.getZ(i)).getHSL(hsl);
    if (violet()) { const l = hsl.l; if (bm.getZ(i) > 0.3) { c.copy(n.startsWith('wpn') ? steel : gold).multiplyScalar(0.7 + 0.5 * l); bm.setX(i, 0.6); bm.setZ(i, 0); } else if (/^(tab|cape|hips|leg)/.test(n)) c.copy(red).multiplyScalar(0.55 + 0.9 * l); else c.copy(steel).multiplyScalar(0.4 + l); }
    else continue; bc.setXYZ(i, c.r, c.g, c.b);
  } yield;
  const s = new Sculpt(face, 1), iron = metal('#7f8db0', '#4d5a7c', { noise: 0.2 }), brass = metal('#d2a24c', '#8f6828', { noise: 0.15 }), hair = cloth('#4a3a32', '#8d8378', { noise: 0.3 }), at = headPoint(s, FACE), H = HEAD;
  s.loft([{ p: [0, h[1] - 0.16, h[2] - 0.03], r: 0.115 }, { p: [0, h[1] - 0.05, h[2] - 0.02], r: 0.095 }, { p: [0, h[1] + 0.05, h[2] - 0.004], r: 0.098 }], { c: FACE.tone, raw: true, noise: 0.03, stipple: true, ao: false, glow: 0.5 }, { skin: ['neck', 'head', 'chest'], seg: 10, flat: true }); void throat;
  { const wool = cloth('#93342f', '#5c1f20', { noise: 0.2 }); s.loft([{ p: [0, h[1] - 0.2, h[2] - 0.04], r: [0.16, 0.15] }, { p: [0, h[1] - 0.12, h[2] - 0.03], r: [0.155, 0.15] }, { p: [0, h[1] - 0.05, h[2] - 0.02], r: [0.135, 0.135] }, { p: [0, h[1] - 0.01, h[2] - 0.015], r: [0.112, 0.115] }], wool, { skin: ['chest', 'neck'], seg: 16, hatch: 0.9 }); } // Halstuch zwischen Hals und Kragen
  fineFace(s, FACE); fullBeard(s, FACE, hair, { len: 0.075, n: 11, rows: 3, r: 0.1, taper: 0.4, up: 0.3 }); moustache(s, FACE, hair, { len: 1, r: 0.05, droop: 0.8 });
  // Helm: offene Haube bis über die Brauen, Wangenklappen, Nackenschutz, Reif aus Messing
  const PI = Math.PI, rim = (a: number) => { const A = Math.abs(a); return A < 0.86 ? 0.7 - 0.02 * Math.cos(a * 3) : A < 1.5 ? 0.7 - 0.52 * ((A - 0.86) / 0.64) ** 0.45 : 0.18 - 0.1 * Math.min(1, (A - 1.5) / 0.8); };
  s.cloth((u, v) => { const a = (u - 0.5) * 2 * PI, y0 = rim(a), y = y0 + (1.0 - y0) * v; return at(a, y, 0.055 + 0.03 * Math.sin(v * PI * 0.5) * (1 - v * 0.4)); }, iron, { skin: 'head', nu: 44, nv: 8, from: [0, h[1] + H * 0.6, h[2]], hem: brass, hemW: 0.09, thick: 0.012 });
  s.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t): V3 => { const q = at(t < 0.5 ? 0 : PI, t < 0.5 ? 0.72 + 0.62 * t : 0.72 + 0.62 * (1 - t), 0.075); return [0, q[1], q[2]]; }), 0.017, brass, { skin: 'head', seg: 6, steps: 12, noOcc: true });
  s.horn([at(0, 0.74, 0.085), at(0, 0.67, 0.1), at(0, 0.6, 0.1)], 0.022, brass, { skin: 'head', seg: 5, steps: 3, flat: 0.6, taper: 0.7, noOcc: true });
  // dieselben Hörner, die der Totenschädel später trägt, hier in Messing gefasst
  const bony = cloth('#dccba6', '#a8916a', { noise: 0.25 }); s.both(() => { const r = at(1.45, 0.8, 0.02); s.horn([r, [r[0] + 0.12, r[1] + 0.065, r[2] - 0.01], [r[0] + 0.28, r[1] + 0.17, r[2] - 0.02], [r[0] + 0.42, r[1] + 0.2, r[2]], [r[0] + 0.53, r[1] + 0.165, r[2] + 0.02]], 0.062, bony, { skin: 'head', seg: 8, steps: 10, taper: 1.1 }); s.tube([[r[0] + 0.02, r[1] + 0.012, r[2]], [r[0] + 0.065, r[1] + 0.036, r[2] - 0.004]], 0.071, brass, { skin: 'head', seg: 10, steps: 2, caps: true, noOcc: true }); });
  const own = s.finish(); yield; yield* bakeSteps(own); const alive = weld(body, own); body.dispose(); own.dispose(); yield;
  // ---- der Tote: jede violette Glut erst dunkel, darüber dieselbe Stelle noch einmal an einem Knochen, der sie wachsen lässt
  const hot = (i: number) => { c.setRGB((lean.getAttribute('color') as Attr).getX(i), (lean.getAttribute('color') as Attr).getY(i), (lean.getAttribute('color') as Attr).getZ(i)).getHSL(hsl); return violet() && (lean.getAttribute('aMat') as Attr).getZ(i) > 0.3; }, ember = carve(lean, hot), eI = ember.getAttribute('skinIndex') as Attr, eW = ember.getAttribute('skinWeight') as Attr, eP = ember.getAttribute('position') as Attr, eN = ember.getAttribute('normal') as Attr;
  for (let i = 0; i < eP.count; i++) { const n = bone(ember, i), to = n === 'head' || n === 'neck' ? (eP.getX(i) > 0 ? 'x_glutL' : 'x_glutR') : n.startsWith('wpn') ? 'x_glutS' : 'x_glutK'; eI.setXYZW(i, rig.id(to), 0, 0, 0); eW.setXYZW(i, 1, 0, 0, 0); eP.setXYZ(i, eP.getX(i) + eN.getX(i) * 0.004, eP.getY(i) + eN.getY(i) * 0.004, eP.getZ(i) + eN.getZ(i) * 0.004); }
  const old = lean.clone(), oc = old.getAttribute('color') as Attr, om = old.getAttribute('aMat') as Attr, on = old.getAttribute('normal') as Attr, dust = new THREE.Color('#b9ad9a'), dark = new THREE.Color('#2b2433'); old.userData.body = lean.userData.body;
  for (let i = 0; i < oc.count; i++) { c.setRGB(oc.getX(i), oc.getY(i), oc.getZ(i)).getHSL(hsl); if (violet() && om.getZ(i) > 0.3) { c.copy(dark).multiplyScalar(0.6 + 0.6 * hsl.l); om.setZ(i, 0); } else { const g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; c.lerp(new THREE.Color(g, g, g), 0.3); } const up = Math.max(0, on.getY(i) - 0.35) / 0.65; if (up > 0) { c.lerp(dust, 0.75 * Math.min(1, up * 1.4)); om.setX(i, om.getX(i) * (1 - up)); } oc.setXYZ(i, c.r, c.g, c.b); }
  const dead = weld(old, ember); old.dispose(); ember.dispose(); lean.dispose(); yield;
  const id = GLOW.map((n) => rig.id(n)), light = (S: ExtraCtx['S'], g: Glut) => { S.s[id[0]!] = Math.max(0.001, g.heart); S.s[id[1]!] = S.s[id[2]!] = Math.max(0.001, g.eyes); S.s[id[3]!] = Math.max(0.001, g.blade); };
  const base: FigureModel = { ...m, worn: 0, opts: { ...m.opts, tuck: true } }; delete base.life; delete base.extra; delete base.rest; delete base.far; delete base.solid;
  return { alive: { ...base, key: 'film_captain', geometry: alive, extra: (x) => { light(x.S, none); setMien(x, x.mien ?? {}); } }, dead: { ...base, key: 'film_guard', geometry: dead, extra: (x) => light(x.S, glut) } };
}
export const guardBody = () => fallenGuardian(1);
