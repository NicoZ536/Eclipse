/** Kurbelkran: Holzpfosten mit Ausleger, Seil bis zur Last und, wenn sie von unten kommt, ein Schacht im Boden. Er steht fest am Ziel; die Last darunter zeichnet das Auftragsziel selbst (`quest` in ./kinds). */
import * as THREE from 'three';
import type { Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { EnvCtx } from '../types';
import { ExtraDefs } from '../../props';
import { box, lathe, tube, type V3 } from '../../geo/Part';
import { HOIST_BACK, HOIST_PIT } from '../../../sim/world/gen/outline';
import type { Rig, Spec } from './kinds';

/** Je Spielart (0 für Käfige und hohe Lasten, 1 für Kisten und Fässer): Abstand des Pfostens hinter der Last, Höhe der Seilrolle, halbe Breite des Schachts, m */
const SIZE = [{ back: HOIST_BACK[0], top: 5.5, pit: HOIST_PIT[0] }, { back: HOIST_BACK[1], top: 4.3, pit: HOIST_PIT[1] }] as const;
/** So viel Seil hängt noch herunter, wenn nichts mehr daran hängt, m */ const SLACK = 1.1;

ExtraDefs.i_hoist = { n: 2, tall: true, build(k, v) {
  const { back, top } = SIZE[v as 0 | 1], w = k.wood({ c: '#a8814f' }), dark = k.wood({ c: '#7c5c3a' }), iron = k.metal({ c: '#6d7382', edge: 0.9 }), beam = top + 0.16;
  k.add(box(0.32, beam + 0.3, 0.32, 0.04, 2).move(0, 0, -back), w); k.add(box(1.5, 0.17, 0.24, 0.03).move(0, 0, -back - 0.02), dark); // Pfosten auf einer Schwelle
  for (const s of [-1, 1]) k.add(tube([[s * 0.66, 0.1, -back], [s * 0.08, 1.15, -back]], [0.075], 5), dark);
  k.add(box(0.26, 0.26, back + 0.62, 0.03, 2).move(0, beam - 0.02, -back / 2 + 0.08), w); k.add(tube([[0, beam - 1.15, -back + 0.06], [0, beam + 0.02, -back * 0.3]], [0.085], 5), dark); // Ausleger mit Strebe
  k.add(lathe([[0.17, -0.05], [0.13, 0], [0.17, 0.05]], 12, 0, true).rotZ(Math.PI / 2).move(0, top, -0.15), iron); for (const s of [-1, 1]) k.add(box(0.035, 0.34, 0.12, 0.01).move(s * 0.075, top - 0.1, -0.15), iron); // Rolle
  const line: V3[] = [[0.02, top + 0.15, -0.2], [0.05, top + 0.3, -back * 0.55], [0.1, beam + 0.2, -back + 0.16], [0.17, 1.5, -back + 0.16]], rope = { c: '#c9a878', lo: '#6b5236', vary: 0.2 }; k.add(tube(line, [0.035], 5), rope); // läuft über den Ausleger zum Pfosten
  for (let i = 0; i < 4; i++) k.add(lathe([[0.2, 0], [0.22, 0.045], [0.2, 0.09]], 8).move(0, 1.2 + i * 0.085, -back), rope);
} };
/** Ein Meter Seil nach unten, wird auf die nötige Länge gezogen */
ExtraDefs.i_hoist_rope = { n: 1, build(k) { k.add(tube([[0, 0, 0], [0, -1, 0]], [0.042], 6), { c: '#c9a878', lo: '#6b5236', vary: 0.1 }); } };
/** Schacht: dunkle Öffnung im Rahmen aus Balken. Die Öffnung liegt knapp über dem Boden, die Last taucht durch sie auf */
ExtraDefs.i_hoist_pit = { n: 2, build(k, v) {
  const a = SIZE[v as 0 | 1].pit; [['#170d0c', 1], ['#070405', 0.88], ['#000000', 0.72]].forEach(([c, w], n) => k.add(box(a * 2 * (w as number), 0.02, a * 2 * (w as number), 0).move(0, 0.085 + n * 0.006 /* über Laub und Gras */, 0), k.glow(c as string, 0.51 /* ab 0,5 gilt die Farbe wörtlich, mehr hellte sie zu Grau auf */, { noAo: true, vary: 0 }))); // unbeleuchtet: Ein Schatten, der darauf fiele, machte aus dem Loch ein Tuch
  for (const s of [-1, 1]) { k.add(box(a * 2 + 0.5, 0.15, 0.22, 0.03, 2).move(0, 0, s * a), k.wood()); k.add(box(0.22, 0.12, a * 2 + 0.3, 0.03, 2).move(s * a, 0, 0), k.wood({ c: '#5d4630' })); }
} };

/** Was ein Auftragsziel gerade über seine Lage sagt: Höhe des Bodens darin, Oberkante, und ob es noch an seinem Platz ist */
export interface Load { /** Standhöhe für den, der darin sitzt */ floor: number; top: number; x: number; z: number }
const LOADS = new WeakMap<EnvCtx, Map<number, Load>>();
/** Lage des Ziels `n`; das Ziel schreibt sie in jedem Bild, Kran und Gefangener lesen sie */
export function loadOf(ctx: EnvCtx, n: number): Load | undefined { return LOADS.get(ctx)?.get(n); }
/** Wo das Seil ansetzt: genau über der Mitte. Am höchsten Punkt gemessen endete es über einem Baumstamm in der Luft, weil dort ein Ast hochsteht */
export function ropeEnd(g: THREE.BufferGeometry, ring: boolean): number {
  const peak = (g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!)).max.y; if (ring) return peak; // ein Käfig hängt an seinem Ring, in der Mitte ist er offen
  const p = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : p.count; let best = -Infinity;
  for (let k = 0; k + 2 < n; k += 3) {
    const a = ix ? ix.getX(k) : k, b = ix ? ix.getX(k + 1) : k + 1, c = ix ? ix.getX(k + 2) : k + 2, ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c);
    const u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, sum = u + v + w; if (Math.abs(sum) < 1e-9 || u * sum < 0 || v * sum < 0 || w * sum < 0) continue; // die Mitte liegt nicht in diesem Dreieck
    best = Math.max(best, (u * p.getY(a) + v * p.getY(b) + w * p.getY(c)) / sum);
  }
  return best > 0 ? best : peak;
}
export function loadFor(ctx: EnvCtx, n: number): Load { let m = LOADS.get(ctx); if (!m) LOADS.set(ctx, (m = new Map())); let l = m.get(n); if (!l) m.set(n, (l = { floor: 0, top: 0, x: 0, z: 0 })); return l; }

/** `data`: `beat` = Ziel, `small` = Spielart 1, `pit` = die Last kommt von unten, `bare` = nur der Schacht, kein Kran */
export function hoist(r: Rig, i: Interactable): Spec {
  const v = i.data.small ? 1 : 0, { top } = SIZE[v], m = r.solid({ tall: true }), body = new THREE.Group(), n = i.data.beat as number; r.root.add(body);
  const bare = !!i.data.bare, rope = bare ? null : r.part('i_hoist_rope', 0, m, body); if (rope) { r.part('i_hoist', v, m, body); rope.position.y = top; } if (i.data.pit) r.part('i_hoist_pit', v, r.solid(), body); let long = -1;
  return { tint: '#ffd58a', ring: 0, usable: () => false, draw(q, dt) {
    if (!rope) return; const l = loadOf(r.ctx, n), held = !!l && Math.abs(l.x - q.x) + Math.abs(l.z - q.z) < 0.4, want = held ? Math.max(0.2, top - l.top) : SLACK; long = long < 0 || held ? want : damp(long, want, 3, dt); rope.scale.y = long;
  } };
}
