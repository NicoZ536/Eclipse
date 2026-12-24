/** Ränder der Wüste: Dünenzüge, Tafelberge, Felsnadeln, dürre Palmen und halb versunkene Säulen. Wo Fels und wo Düne steht, sagt `mesa` in field.ts, damit Gelände und Modelle zusammenpassen. */
import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { blade, lathe, Part, tube, type V3 } from '../../geo/Part';
import { noise3 } from '../../core/noise';
import { lift } from '../../props/frost';
import { CUT, LIFT, dune, heap, sandy, sunEye, tileBlue, ashlar } from '../../props/desertKit';
import { mesa } from '../field';
import { along, runsOf, Spacing, type BorderKit, type Contour } from './common';
import { boulder, shade } from './shapes';

/** Dünen: 0/1 Sichel am Weg, 2 lange flache, 3 hohe für hinten */
ExtraDefs.bd_dune = { n: 5, build(k, v) {
  if (v === 0) { dune(k, 5.2, 1.35, 3, 3, { bow: 0.9 }); dune(k, 2.2, 0.5, 1.2, 8, { x: 1.9, z: 1.2, lines: 3, bow: 0.4 }); } else if (v === 1) dune(k, 5.8, 1.6, 3.3, 14, { bow: 1.25, lines: 7 }); else if (v === 2) dune(k, 6.6, 0.95, 2.7, 23, { bow: 0.5, lines: 7 }); else if (v === 3) { dune(k, 7.4, 2.7, 4.4, 31, { bow: 1.5, lines: 9 }); dune(k, 3.4, 1, 2, 37, { x: -2.6, z: 1.9, lines: 4, bow: 0.6 }); } else { dune(k, 4.6, 1.2, 2.6, 45, { bow: 1, lines: 4 }); for (let i = 0; i < 5; i++) k.add(tube([[0.5 + i * 0.06, 0.5, 0.75], [0.5 + Math.sin(i * 1.3) * 0.25, 0.95, 0.8 + Math.cos(i * 1.3) * 0.2], [0.5 + Math.sin(i * 1.3) * 0.5, 1.15 + (i % 3) * 0.1, 0.85 + Math.cos(i * 1.3) * 0.42]], [0.02, 0.015, 0.004], 3), k.bark({ c: '#a28a62', lo: '#5c4a3c' })); }
} };
/** Felsnadel: vom Wind geschliffene Spitze aus harten und weichen Lagen, breiter Fuß im Sand */
ExtraDefs.bd_needle = { n: 4, tall: true, build(k, v) { needle(k, v); lift(k, LIFT); } };
function needle(k: Kit, v: number) {
  const one = (x: number, z: number, h: number, r: number, s: number, lean: number) => { const L: [number, number][] = [[r * 1.25, -0.3]]; let y = 0.1, i = 0; while (y < h * 0.86) { const t = y / h, w = r * (1.12 - t * 0.78) * (i % 2 ? 0.86 : 1.06); L.push([w, y], [w * (i % 2 ? 1.02 : 0.97), y + 0.1]); y += (i % 2 ? 0.34 : 0.62) * (0.8 + noise3(i, s, 3, 7) * 0.5); i++; } L.push([r * 0.2, h * 0.95], [0.001, h]);
    k.add(lathe(L, 8).map((a, b, c) => { const g = Math.atan2(a, c), q = 0.82 + noise3(Math.sin(g) * 1.3 + s, b * 0.5, Math.cos(g) * 1.3, s) * 0.38; return [a * q + lean * b * b * 0.05 + x, b, c * q + z]; }), sandy(k.rock({ c: shade(k.t.rock, 0.12), vary: 0.18, edge: 0.75 }), 0.8)); };
  if (v === 0) { one(0, 0, 4.6, 0.95, 3, 0.4); one(1.15, 0.35, 2.4, 0.6, 5, 0.6); } if (v === 1) { one(-0.5, 0, 3.6, 0.8, 11, -0.4); one(0.55, -0.2, 5.2, 0.85, 13, 0.2); one(0.4, 0.95, 1.5, 0.5, 17, 0); } if (v === 2) one(0, 0, 3.1, 1.15, 21, 0.3); if (v === 3) { one(0, 0, 5.8, 1.1, 27, 0.25); one(-1.3, 0.4, 3, 0.7, 29, -0.5); one(1.1, 0.8, 1.7, 0.55, 33, 0.5); }
  heap(k, 0.35, 0.45, 1.75, 0.55, 1.35, v + 3, { sides: 13 }); for (let i = 0; i < 3; i++) boulder(k, k.rnd(-1.4, 1.4), 0, k.rnd(0.8, 1.5), k.rnd(0.2, 0.42), v * 9 + i, k.rock({ topAmt: 0.6 }));
}
/** halb versunkener Säulengang und umgestürzter Pylon */
ExtraDefs.bd_sunken = { n: 4, tall: true, build(k, v) { sunken(k, v); lift(k, LIFT); } };
function sunken(k: Kit, v: number) {
  const st = ashlar(k, { topAmt: 0.8 }), col = (x: number, z: number, h: number, tilt: number, cap: boolean) => { const p = lathe([[0.46, -0.6], [0.42, h * 0.5], [0.38, h]], 12, 0.09); k.add(p.rotZ(tilt).move(x, 0, z), st); if (cap) { k.add(lathe([[0.38, h - 0.05], [0.44, h + 0.05], [0.66, h + 0.42], [0.62, h + 0.5], [0.3, h + 0.5]], 12, 0.12).rotZ(tilt).move(x, 0, z), ashlar(k, { c: '#dcc8a0' })); k.add(lathe([[0.425, h - 0.32], [0.435, h - 0.24], [0.415, h - 0.1]], 12, 0, false).rotZ(tilt).move(x, 0, z), tileBlue); } };
  if (v === 0) { col(-1.5, 0, 2.3, 0.07, true); col(0, 0, 1.6, -0.05, false); col(1.5, 0.1, 2.5, -0.1, true); k.block(1.9, 0.4, 0.8, -0.7, 2.86, 0, st, { rz: 0.09, rough: 0.03 }); }
  if (v === 1) { k.add(lathe([[0.42, -1.2], [0.4, 0], [0.38, 1.4]], 12, 0.09).rotZ(1.32).move(0.2, 0.3, 0.2), st); col(-1.6, -0.3, 1.1, 0.12, false); col(1.7, -0.5, 1.9, -0.14, true); }
  if (v === 2) { // Pylonkopf mit Sonnenauge ragt schräg aus der Düne
    const T = (p: Part) => p.rotZ(0.16).rotX(-0.1).move(0, -0.35, 0); k.add(T(lathe([[1.75, -0.5], [1.45, 1.9], [1.6, 2.0], [1.72, 2.35], [1.5, 2.4]], 4).rotY(0.785).scale(1.1, 1, 0.55)), st); k.add(T(sunEye(new Part(), 0, 1.15, 0.52, 0.66, 0.1).map((x, y, z) => [x, y, z + (1.2 - y) * 0.035 + 0.02])), { ...CUT, c: '#3f9f98', lo: '#3f9f98' }); k.add(T(lathe([[1.61, 1.62], [1.63, 1.7], [1.58, 1.84]], 4, 0, false).rotY(0.785).scale(1.1, 1, 0.55)), tileBlue); }
  if (v === 3) { for (let i = 0; i < 5; i++) k.block(2.4 - i * 0.08, 0.32, 0.5, 0, i * 0.27 - 0.1, 0.8 - i * 0.46, i % 2 ? st : ashlar(k, { c: '#d9c49a' }), { rough: 0.02, segs: 3 }); col(-1.5, -0.9, 2.1, 0.05, true); }
  heap(k, -0.6, -0.55, 2.1, 0.85, 1.1, v + 11, { sides: 15 }); heap(k, 1.3, 0.75, 1.1, 0.4, 0.75, v + 15);
}
/** Dattelpalme: gebogener Schaft mit Schuppen, breite, hängende Wedel; 2 = verdorrt */
ExtraDefs.bd_palm = { n: 3, tall: true, build(k, v) { palm(k, v); lift(k, LIFT); } };
function palm(k: Kit, v: number) {
  const h = [4.4, 3.5, 3.9][v]!, b = [0.9, -0.7, 0.5][v]!, P: V3[] = [], R: number[] = [], dry = v === 2; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([b * t * t, t * h - 0.15, 0.25 * Math.sin(t * 2)]); R.push((0.24 - t * 0.1) * (i % 2 ? 0.92 : 1.08) + (i ? 0 : 0.1)); } k.add(tube(P, R, 7, 0.08, v), k.bark({ c: '#9a7d58', lo: '#4a382f', topAmt: 0.2 })); const [x, y, z] = P[8]!, n = dry ? 7 : 11;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + v, L = (dry ? 1.5 : 1.95) * k.rnd(0.85, 1.12), droop = dry ? 2.5 : 1.55 + (i % 3) * 0.3, p = new Part(); const q = blade(L, 0.46, droop, 6, 0.55); for (const s of [0]) p.add(q.rotX(dry ? 1.25 : 0.62 + (i % 2) * 0.25 + s)); // gezackter Rand: jede zweite Ecke eingezogen
    k.add(p.rotY(a).move(x, y, z), k.leaf({ c: dry ? '#b09a66' : i % 2 ? '#7f9466' : '#93a572', lo: dry ? '#6a5638' : '#3f5548', sway: 0.03, smooth: false, vary: 0.2 })); }
  for (let i = 0; i < 5; i++) k.add(lathe([[0.001, -0.1], [0.09, -0.02], [0.07, 0.08], [0.001, 0.12]], 6).move(x + Math.sin(i * 1.26) * 0.17, y - 0.22, z + Math.cos(i * 1.26) * 0.17), { c: '#a8693c', lo: '#5a3426' }); heap(k, 0.1, 0.1, 0.8, 0.26, 0.7, v + 3, { sides: 10 });
}

/** Am Weg wechseln Sandsteinwände und Dünenkämme; dahinter Tafelberge, Nadeln, versunkene Bauten und hohe Dünen */
export function buildDesert(b: BorderKit, lines: Contour[], F: number, wood = false) {
  const { c, r } = b, q = c.q.detail, up = new Spacing(4);
  for (const line of lines) for (const run of runsOf(c, line, F)) { let next = 0; for (const p of along(run, () => 0.65)) {
    if (p.d < next) continue; const [nx, nz] = b.grad(p.x, p.z, 1.4), room = b.headroom(p.x + nx * 0.6, p.z + nz * 0.6), face = Math.atan2(-nx, -nz), rocky = !wood && mesa(p.x, p.z) > 0.5;
    if (rocky) { const x = p.x + nx * 0.55, z = p.z + nz * 0.55; next = p.d + 1.95; if (!b.keep.free(x, z, 0.5)) continue; b.place('bc_wall', x, z, { rot: face + r.range(-0.12, 0.12), variant: room > 4 ? r.int(0, 3) : r.int(4, 5), y: -0.02, scale: r.range(0.97, 1.12), sy: room > 3 ? r.range(0.92, 1.06) : r.range(0.5, 0.72) }); up.add(x + nx, z + nz, 1); if (r.chance(0.3 * q)) { const sx = p.x + nz * r.range(-1, 1), sz = p.z - nx * r.range(-1, 1); if (b.sd(sx, sz) > -0.45 && b.keep.free(sx, sz, 0.5)) b.place('bc_scree', sx, sz, { scale: r.range(0.6, 0.9) }); } continue; }
    // Der Leehang fußt auf der Kante, an der man anstößt
    const s = r.range(0.78, 1.05), x = p.x + nx * 1.25 * s, z = p.z + nz * 1.25 * s; next = p.d + 2.7 * s; if (!b.keep.free(x, z, 0.7)) { next = p.d + 0.7; continue; } const low = room < 4.5; b.place('bd_dune', x, z, { rot: face + r.range(-0.25, 0.25), variant: low ? r.pick([2, 0]) : r.pick([0, 1, 1, 4, 2]), y: -0.05, scale: s, sy: s * (low ? r.range(0.75, 0.9) : r.range(1, 1.3)) }); up.add(x + nx * 0.8, z + nz * 0.8, 1.1);
  } }
  b.scatter(b.cells(F, 2.6, 5.5), up, () => 1.35, 0.7, (x, z) => { const room = b.headroom(x, z), y = c.field.heightAt(x, z), rock = !wood && mesa(x, z) > 0.5; if (room < 5) return false; if (rock) b.place('bc_wall', x, z, { rot: b.facing(x, z, 1.5) + r.range(-0.2, 0.2), y: y - 0.9, scale: r.range(1, 1.25), sy: r.range(0.95, 1.25) }); else b.place(r.weighted([{ w: 5, v: 'bd_dune' }, { w: 1.5, v: 'bd_needle' }, { w: 1.1, v: 'bd_sunken' }, { w: wood ? 1.6 : 0.3, v: 'bd_palm' }, { w: wood ? 1 : 0.4, v: 'tree_dead' }]), x, z, { rot: b.facing(x, z, 2) + r.range(-0.4, 0.4), y: y - 0.12, scale: r.range(0.8, 1) }); return true; }, 0.9);
  b.scatter(b.cells(F, 5.5, 13), up, (s) => 1.9 + s * 0.05, 0.42, (x, z, s) => { const room = b.headroom(x, z), y = c.field.heightAt(x, z); if (room < 8) { b.place('bd_dune', x, z, { rot: b.facing(x, z, 2) + r.range(-0.3, 0.3), variant: 2, y: y - 0.1, scale: r.range(0.8, 1.1) }); return true; } const k = r.weighted([{ w: 4, v: 'bd_dune' }, { w: 2, v: 'bd_needle' }, { w: 1.1, v: 'bd_sunken' }, { w: mesa(x, z) > 0.5 ? 1.4 : 0, v: 'bc_crag' }]); b.place(k, x, z, { rot: b.facing(x, z, 2) + r.range(-0.5, 0.5), ...(k === 'bd_dune' ? { variant: r.pick([3, 3, 1]) } : {}), y: y - (k === 'bd_dune' ? 0.2 : 0.35), scale: r.range(0.95, 1.25) + s * 0.02 }); return true; }, 0.9);
}
/** Dürres am Ufer: Palmen in kleinen Gruppen */
export function buildOasis(b: BorderKit, fill: number) { const { c, r } = b, sp = new Spacing(3); b.scatter(b.cells(fill, 0.2, 2.2), sp, () => 1.7, 0.22, (x, z) => { if (b.headroom(x, z) < 6) return false; b.place('bd_palm', x, z, { variant: r.pick([0, 1, 0, 2]), scale: r.range(0.8, 1.05), y: c.field.heightAt(x, z) - 0.1 }); return true; }, 1); }
