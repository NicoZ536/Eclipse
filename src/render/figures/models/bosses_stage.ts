/** Spätere Phasen: dieselben Fähigkeiten, anders bewegt. Eine Überlagerung gilt für die ganze Phase, dazu kommen eigene Schlüssel einzelner Angriffe. Abgelegt als `id@2`, `id@3` (figure.ts, `play`). */
import type { MoveSet } from '../anim/clips';
import type { V3 } from '../core/rig';
import { C, type Key } from '../anim/pose';
import { lay, type Move } from '../anim/strikes';
import { versions, weighted, type Lead, type Weight } from '../anim/weight';
import { also, type Add } from './bosses_labour';

export interface Stage { /** liegt über jedem Angriff dieser Phase */ add?: Add; /** Angriffe, die sie nicht betrifft */ but?: readonly string[]; /** Schlüssel über der Vorlage, je Angriff */ k?: Record<string, readonly Key[]>; /** abweichendes Gewicht, je Angriff */ w?: Record<string, Weight> }
export function staged(base: Record<string, Move>, by: Record<string, Weight>, stages: Record<number, Stage>, paws = false): MoveSet {
  const out: MoveSet = {};
  for (const [n, s] of Object.entries(stages)) for (const [id, m] of Object.entries(base)) {
    const k = s.k?.[id], state = m.o?.phased === false || !!s.but?.includes(id); if (!k && (state || !s.add)) continue; const adds = [m.o?.add, state ? undefined : s.add].filter((a): a is Add => !!a);
    const own: Move = { k: k ? lay(m.k, k) : m.k, o: { ...m.o, ...(adds.length ? { add: also(...adds) } : {}) } }, w = { ...by[id], ...(k ? { alts: [] } : {}), ...s.w?.[id] };
    out[`${id}@${n}`] = by[id] ? versions(own, w, paws) : own;
  }
  return out;
}
/** 0 vor a, 1 zwischen b und c, 0 ab d */
export const arc = (x: number, a: number, b: number, c: number, d: number) => { const s = (q: number) => { const t = Math.min(1, Math.max(0, q)); return t * t * (3 - 2 * t); }; return s((x - a) / (b - a)) * (1 - s((x - c) / (d - c))); };
/** Nach dem Schlag setzt sich der Leib in drei abklingenden Wellen: Hüfte zuerst, dann Brust, zuletzt der Kopf und die freie Hand. `at` = Clipzeit, ab der er fällt: nach dem Treffer, denn dort vergeht die Clipzeit am schnellsten. Er endet nicht mit der Handlung, der Übergang in den Stand trägt den Rest aus */
export const settle = (k = 1, at = 1.85): Add => (p, _t, u) => {
  if (u < at) return; const q = u - at, w = k * Math.min(1, (3.4 - u) * 2), wave = (lag: number) => { const x = q - lag; return x <= 0 ? 0 : Math.sin(x * 9) * Math.exp(-x * 1.4) * w; }, a = wave(0), b = wave(0.09), c = wave(0.18);
  p[C.hip + 1]! -= 0.06 * a; p[C.spine]! += 0.05 * b; p[C.chest]! += 0.085 * b; p[C.head]! += 0.13 * c; p[C.head + 2]! += 0.05 * c;
};
/**
 * Eine Waffe steckt senkrecht im Boden, der Leib bewegt sich an ihr: rechnet aus Hüfte und Beugung, wo die Hand dafür liegt. Maße in Metern: Schulterhöhe und -breite in Ruhe, Rumpf ab der Hüfte, Arm- und Beinlänge,
 * Höhe des Griffs über dem Boden, Abstand der Waffe vor der Hüfte.
 */
export function stuck(b: { shoulder: number; side: number; trunk: number; arm: number; leg: number; grip: number; ahead: number; /** seitlich, + = links */ aside?: number }) {
  return (hip: V3, hipR: V3, spine: V3, chest: V3, /** je Bild gerechnet: ungerundet, sonst ruckelt es */ fine = false): Pick<Key, 'hip' | 'hipR' | 'spine' | 'chest' | 'R' | 'dR'> => {
    const n = (x: number) => (fine ? x : Math.round(x * 100) / 100), p = hipR[0] + spine[0] + chest[0], c = Math.cos(p), s = Math.sin(p), y = (b.grip - (b.shoulder + hip[1] * b.leg - (1 - Math.cos(p * 0.7)) * b.trunk)) / b.arm, z = (b.ahead - Math.sin(p * 0.7) * b.trunk - hip[2] * b.leg) / b.arm;
    return { hip, hipR, spine, chest, R: [n((b.side + (b.aside ?? 0) - hip[0] * b.leg) / b.arm), n(y * c + z * s), n(z * c - y * s)], dR: [0, n(-c), n(s)] };
  };
}
/** Richtung oder Handlage, wie man sie sieht (x, Höhe, vor dem Leib), umgerechnet in das Brustsystem eines um `p` rad vorgebeugten Rumpfs */
export const seenAt = (p: number, x: number, y: number, z: number): V3 => { const c = Math.cos(p), s = Math.sin(p), n = (v: number) => Math.round(v * 100) / 100; return [x, n(y * c + z * s), n(z * c - y * s)]; };

/** Zwischengegner: Schritte, Vorsprung der Glieder, Ausklang und Eigenart für alle Angriffe aus `by`, dazu ihre zweite Phase */
export function crew(own: Record<string, Move>, by: Record<string, Weight>, all: Weight & { lead: Lead; ebb: number; add: Add }, two: Stage): MoveSet {
  const { ebb, add, ...common } = all, base = { ...own }, w: Record<string, Weight> = {};
  for (const [id, x] of Object.entries(by)) { const o = own[id]!.o; w[id] = { ...common, ...x }; base[id] = { ...own[id]!, o: { ...o, add: also(...(o?.add ? [o.add] : []), settle(ebb), add) } }; }
  return { ...weighted(base, w), ...staged(base, w, { 2: two }) };
}
/** Der ganze Leib neigt sich um die Füße, [vor, seitlich, Höhe]: `a` beim Ausholen, `b` nach dem Schlag; an der Berührung null */
export const sway = (a: V3, b: V3): Add => (p, _t, u) => { const x = arc(u, 0.05, 0.62, 0.84, 0.99), y = arc(u, 1.75, 2.3, 2.4, 3.6); for (let i = 0; i < 3; i++) p[C.root + 1 + i]! += a[i]! * x + b[i]! * y; };
/** Eine Hand (`C.R`, `C.L`) wirbelt beim Ausholen ihre Kette im Kreis, die Hüfte geht dagegen */
export const whirl = (h: number, r: number, v: number): Add => (p, t, u) => { const w = arc(u, 0.1, 0.35, 0.6, 0.9) * r; if (w) { p[h]! += w * Math.sin(t * v) * 0.5; p[h + 1]! += w * Math.cos(t * v); p[h + 2]! += w * Math.sin(t * v); p[C.hip]! -= 0.2 * w * Math.sin(t * v); p[C.chest + 2]! += 0.4 * w * Math.cos(t * v); } };
