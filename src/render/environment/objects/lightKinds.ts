/** Dinge der Wüste am Leuchtturm: Kurbel, Standspiegel, zerbrechlicher Windstein. Alle Zustände stecken in fertigen Teilen, im Lauf entsteht kein Netz. */
import * as THREE from 'three';
import type { Interactable, InteractableKind } from '../../../contracts/sim';
import { damp, smoothstep } from '../../../core/math';
import { litAt } from '../beam';
import { Rng } from '../../../core/rng';
import { ExtraDefs } from '../../props';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import { ashlar, brass, cedar, heap, LIFT, linen, patina, tileBlue } from '../../props/desertKit';
import { lift } from '../../props/frost';
import { mirrorDisc, mirrorStand, windStone } from '../../props/desertThings';
import type { Rig, Spec } from './kinds';

const TAU = Math.PI * 2;
// ---- Kurbel: gemauerter Sockel mit Zahnrad, dessen Kette unter dem Sand zum Turm läuft. Front +z
ExtraDefs.i_crank = { n: 1, build(k) {
  const st = ashlar(k), m = brass(k), P = patina(k); k.add(lathe([[0.86, -0.08], [0.84, 0.1], [0.74, 0.16]], 8, 0, true), st); k.add(box(0.86, 0.72, 0.62, 0.06, 2).taper(0, 0.72, 1.06, 0.92).move(0, 0.12, -0.1), st); k.add(box(0.92, 0.14, 0.7, 0.04).move(0, 0.8, -0.1), ashlar(k, { c: '#dcc8a2' })); for (let i = 0; i < 4; i++) k.add(box(0.19, 0.19, 0.03, 0.01).move(-0.315 + i * 0.21, 0.54, 0.225), i % 2 ? tileBlue : { ...tileBlue, c: '#e8d9b2', lo: '#bda985', vivid: false });
  for (const s of [-1, 1]) k.add(plate([[-0.14, 0], [0.14, 0], [0.09, 0.56], [0, 0.64], [-0.09, 0.56]], 0.09, 0.02).rotY(Math.PI / 2).move(s * 0.3, 0.92, -0.06), m); // Lagerböcke
  const g = new Part(), n = 14, R = 0.3; for (let i = 0; i < n; i++) g.add(box(0.07, 0.09, 0.07, 0).move(0, R, 0).rotZ((i / n) * TAU)); g.add(lathe([[R, -0.035], [R + 0.02, 0], [R, 0.035]], 18, 0, true).rotX(Math.PI / 2)); k.add(g.rotY(Math.PI / 2).move(-0.46, 0.66, -0.06), P); // kleines Rad, das in den Sockel greift
  for (let i = 0; i < 7; i++) { const r: V3[] = []; for (let q = 0; q <= 6; q++) { const w = (q / 6) * TAU; r.push([Math.cos(w) * 0.045, Math.sin(w) * 0.075, 0]); } k.add(tube(r, [0.017], 3).rotX(Math.PI / 2 - 0.25).rotY(i % 2 ? 1.2 : 0.2).move(-0.46, 0.42 - i * 0.07, -0.34 - i * 0.12), P); }
  k.add(plate([[0, 0.34], [0.09, 0.12], [0.04, 0.12], [0.04, -0.16], [-0.04, -0.16], [-0.04, 0.12], [-0.09, 0.12]], 0.03, 0.008).rotX(-Math.PI / 2).move(0, 0.95, 0.06), k.glow('#58e0cc', 0.8)); heap(k, 0.55, -0.4, 0.62, 0.24, 0.5, 4, { sides: 10 }); heap(k, -0.6, 0.25, 0.42, 0.14, 0.36, 7, { sides: 9 }); lift(k, LIFT);
} };
/** Großes Speichenrad mit Griff; Achse im Ursprung, dreht um x */
ExtraDefs.i_crank_wheel = { n: 1, build(k) {
  const m = brass(k), R = 0.52, ring: V3[] = []; for (let i = 0; i <= 18; i++) ring.push([0, Math.cos((i / 18) * TAU) * R, Math.sin((i / 18) * TAU) * R]); k.add(tube(ring, [0.055], 6), m); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.add(tube([[0, 0, 0], [0, Math.cos(a) * R, Math.sin(a) * R]], [0.04, 0.03], 5), m); k.add(ico(0.075, 0).move(0, Math.cos(a) * (R + 0.06), Math.sin(a) * (R + 0.06)), m); } k.add(tube([[-0.5, 0, 0], [0.34, 0, 0]], [0.06], 7), m); k.add(ico(0.13, 1).scale(0.8, 1, 1).move(0.02, 0, 0), brass(k, { c: '#e0b660' }));
  k.add(tube([[0.3, 0, 0], [0.42, 0.02, 0.1], [0.42, 0.06, 0.4]], [0.05, 0.045, 0.045], 6), m); k.add(tube([[0.4, 0.06, 0.4], [0.74, 0.06, 0.42]], [0.065, 0.055], 7), cedar(k)); k.add(lathe([[0.075, -0.03], [0.085, 0], [0.075, 0.03]], 7).rotZ(1.571).move(0.56, 0.06, 0.41), linen(k));
} };
ExtraDefs.i_stand_mirror = { n: 1, build(k) { mirrorStand(k, 0.8, 1.42, true); heap(k, 0.25, -0.4, 0.66, 0.16, 0.46, 3, { sides: 10 }); const a = new Part(); for (let i = 0; i < 16; i++) a.add(box(0.03, 0.02, i % 4 ? 0.07 : 0.14, 0).move(0, 0.205, 0.5).rotY((i / 16) * TAU)); k.add(a, tileBlue); } };
ExtraDefs.i_stand_mirror_disc = { n: 1, build(k) { mirrorDisc(k, 0.8, { bright: true }); for (const s of [-1, 1]) k.add(tube([[s * 0.86, 0, 0], [s * 1.0, 0, 0]], [0.05], 6), brass(k)); k.add(tube([[0, -0.86, -0.06], [0, -1.06, -0.22], [0, -1.08, -0.46]], [0.035], 5), brass(k)); k.add(ico(0.07, 0).move(0, -1.08, -0.5), cedar(k)); } };
/** 0 heil, 1 angeschlagen, 2 gebrochen */ ExtraDefs.i_windstone = { n: 3, tall: true, build(k, v) { k.r = new Rng(77); windStone(k, 0, v as 0 | 1 | 2); lift(k, LIFT); } };

export const LIGHT_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  /** 0 bereit: das Rad glänzt; 1 der Strahl ist unterwegs, steht oder die Kurbel ruht: Es dreht aus und wird matt */
  crank(r) {
    const m = r.solid(), w = r.solid(), a = new THREE.Group(); a.position.set(0, 1.42, -0.06); r.root.add(a); r.part('i_crank', 0, m); r.part('i_crank_wheel', 0, w, a); let v = 0, on = 1;
    return { tint: '#ffd27a', ring: 1.15, usable: (q) => q.state === 0, draw(q, dt) { v = damp(v, q.state ? 0 : q.progress > 0 ? 3.4 : 0, q.state ? 0.9 : 6, dt); a.rotation.x += v * dt; on = damp(on, q.state ? 0 : 1, 3, dt); m.k.x = 0.2 + 0.9 * on + q.progress; w.k.w = 0.78 + 0.22 * on; } };
  },
  /** Der Fuß bleibt stehen, die Scheibe dreht sich ruckfrei in ihre neue Richtung; im Strahl gleißt sie */
  stand_mirror(r) {
    const m = r.solid({ tall: true }), g = r.solid({ tall: true }), a = new THREE.Group(); a.position.y = 1.42; r.root.add(a); r.part('i_stand_mirror', 0, m); r.part('i_stand_mirror_disc', 0, g, a); let at = NaN, glow = 0;
    return { tint: '#7fe6d2', ring: 1.15, draw(q, dt) { r.root.rotation.y = 0; const d = Number.isNaN(at) ? 0 : Math.atan2(Math.sin(q.rot - at), Math.cos(q.rot - at)); at = Number.isNaN(at) ? q.rot : at + d * Math.min(1, dt * 7); a.rotation.y = at + q.progress * 0.12; a.rotation.x = -0.1; glow = damp(glow, litAt(r.ctx.u, r.ctx.map.w, q.x, q.z) ? 1 : 0, 7, dt); g.k.x = 0.75 + q.progress * 0.4 + glow * 1.5; } };
  },
  /** Drei Fassungen; ein Treffer lässt ihn kurz beben, zerbrochen liegt er da und wächst später wieder aus dem Sand */
  wind_stone(r, i) {
    const m = r.solid({ tall: true }), at = [0, 1, 2].map((v) => r.part('i_windstone', v, m)), size = (i.data?.r ?? i.radius ?? 1.2) / 1.2; for (const q of at) q.scale.setScalar(size); let hits = -1, was = -1, shake = 0, up = 1;
    return { tint: '#7fe6d2', ring: 0, usable: () => false, draw(q, dt, t) { const n = q.data?.hits ?? 0; if (hits >= 0 && n > hits) shake = 1; hits = n; if (was === 2 && q.state !== 2) up = 0; was = q.state; shake = Math.max(0, shake - dt * 2.4); up = Math.min(1, up + dt); const s = q.state === 2 ? 2 : n > 0 ? 1 : 0; at.forEach((p, v) => { p.visible = v === s; p.position.set(Math.sin(t * 61) * 0.035 * shake, -3.3 * (1 - smoothstep(up)), Math.sin(t * 47) * 0.03 * shake); }); } };
  },
};
