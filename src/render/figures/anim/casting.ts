/**
 * Zauber und Stabschläge mit dem ganzen Leib: Kraft aus dem Stand holen, spannen, lenken, freisetzen; danach fährt der Rückstoß durch den Körper.
 * Eine Bewegung steht hier als wenige Haltungen der ganzen Figur. Hände und Waffe sind im Raum der Figur angegeben (Armlängen ab der Schulter, vorn = +Z, rechts = −X), nicht im Brustsystem:
 * So zeigt der Stab beim Auslösen nach vorn, gleich wie weit der Rumpf gedreht ist. Die Glieder lösen sich von selbst voneinander, die Hüfte geht voraus, Kopf und freie Hand kommen nach.
 */
import * as THREE from 'three';
import { smoothstep } from '../../../core/math';
import type { V3 } from '../core/rig';
import { turn } from './biped';
import type { ClipOpt, Key } from './pose';
import { join, type Move } from './strikes';

/** Eine Haltung zur Clipzeit `u` (0,86 größte Spannung, 1,06 Auslösen, 1,36 Ende des Rückstoßes) */
export interface Beat {
  u: number; /** Hüfte in Beinlängen */ at?: V3; /** ganzer Rumpf: beugen, drehen (+ = links), neigen (+ = nach rechts) */ lean?: V3; /** Kopf dazu */ look?: V3;
  R?: V3; dR?: V3; L?: V3; dL?: V3; fR?: number[]; fL?: number[]; root?: number[]; two?: number; jaw?: number;
}
/** Haltung des Rumpfs, auf der `lean` aufsetzt */
export interface Carriage { hipR: V3; spine: V3; chest: V3; head: V3 }
/** Vorsprung vor dem Auslösen und danach, in Clipzeit: 0,1 sind kurz vor dem Ziel rund 45 ms */
const LEAD = { at: [0.09, 0.03], hipR: [0.12, 0.04], feet: [0.09, 0], spine: [0.075, 0], chest: [0.035, -0.03], head: [0.01, -0.07], R: [0, 0], L: [-0.015, -0.06] } as const;
const SHARE = { hipR: [0.2, 0.4, 0.25], spine: [0.36, 0.28, 0.4], chest: [0.44, 0.32, 0.35] } as const;
const q = new THREE.Quaternion(), p = new THREE.Quaternion(), v = new THREE.Vector3();
const add = (a: V3, l: V3, s: readonly number[]): V3 => [a[0] + l[0] * s[0]!, a[1] + l[1] * s[1]!, a[2] + l[2] * s[2]!];

/** Die Haltung der größten Spannung steht früh fast ganz: So liest man sie, und der letzte Rest spannt sich sichtbar */
function early(beats: readonly Beat[], creep: number): Beat[] {
  const i = beats.findIndex((b) => b.u === 0.86), full = beats[i], last = beats[i - 1]; if (!full || (last && last.u > creep - 0.12)) return [...beats];
  const k = (a: V3 | undefined, s: number): V3 | undefined => a && [a[0] * s, a[1] * s, a[2] * s], near: Beat = { u: creep }, { at, lean, look, R, dR, L, dL } = full;
  for (const [n, a] of [['at', k(at, 0.8)], ['lean', k(lean, 0.8)], ['look', k(look, 0.8)], ['R', k(R, 0.95)], ['dR', dR], ['L', k(L, 0.95)], ['dL', dL]] as const) if (a) near[n] = a;
  return [...beats.slice(0, i), near, ...beats.slice(i)];
}

/** Baut aus Haltungen eine Bewegung für den Leib `body` */
export const caster = (body: Carriage) => (beats: readonly Beat[], o: ClipOpt & { /** wie weit sich die Glieder lösen */ loose?: number; /** Clipzeit, zu der die Spannung fast erreicht ist; bis zum Auslösen kriecht sie nur noch weiter. 0 = gleichmäßig ausholen, richtig bei Vorwarnzeiten bis 0,14 s: Dort gibt es für beides keine Zeit */ creep?: number; /** Weg der Hände in der ersten Hälfte des Schwungs: klein = sie kommen spät und schnellen */ snap?: number } = {}): Move => {
  const { loose = 1, snap = 0.12, creep = 0.62, ...opt } = o, keys: Key[] = []; let lean: V3 = [0, 0, 0];
  for (const b of creep ? early(beats, creep) : beats) {
    const near = smoothstep((b.u - 0.6) / 0.22) * loose, late = smoothstep((b.u - 1.06) / 0.2), fade = 1 - smoothstep((b.u - 1.9) / 0.4);
    const at = (part: keyof typeof LEAD) => Math.round((b.u - near * fade * (LEAD[part][0] * (1 - late) + LEAD[part][1] * late)) * 1e4) / 1e4, put = (part: keyof typeof LEAD, k: Omit<Key, 'u'>) => keys.push({ u: b.u <= 0 || b.u >= 3 ? b.u : at(part), ...k });
    if (b.lean) lean = b.lean;
    const hipR = add(body.hipR, lean, SHARE.hipR), spine = add(body.spine, lean, SHARE.spine), chest = add(body.chest, lean, SHARE.chest);
    if (b.at) put('at', { hip: b.at });
    if (b.lean) { put('hipR', { hipR }); put('spine', { spine }); put('chest', { chest }); }
    if (b.lean || b.look) { const l = b.look ?? [0, 0, 0]; put('head', { head: [body.head[0] - lean[0] * 0.72 + l[0], body.head[1] + l[1], body.head[2] - lean[2] * 0.5 + l[2]] }); }
    q.identity(); for (const r of [hipR, spine, chest]) q.multiply(turn(r[0], r[1], r[2], p)); q.invert();
    const own = (a: V3): V3 => { v.set(...a).applyQuaternion(q); return [v.x, v.y, v.z]; };
    if (b.R || b.dR || b.two !== undefined) put('R', { ...(b.R ? { R: own(b.R) } : {}), ...(b.dR ? { dR: own(b.dR) } : {}), ...(b.two !== undefined ? { two: b.two } : {}) });
    if (b.L || b.dL) put('L', { ...(b.L ? { L: own(b.L) } : {}), ...(b.dL ? { dL: own(b.dL) } : {}) });
    if (b.fR || b.fL) put('feet', { ...(b.fR ? { fR: b.fR } : {}), ...(b.fL ? { fL: b.fL } : {}) });
    if (b.root) keys.push({ u: b.u, root: b.root }); if (b.jaw !== undefined) keys.push({ u: b.u, jaw: b.jaw });
  }
  const k = join(keys); if (snap < 0.5) { for (const n of ['R', 'dR', 'L', 'dL'] as const) hold(k, n, snap, 0.58); hold(k, 'chest', snap + 0.13, 0.42); }
  return { k: join(k), o: { strike: true, gaze: 0.85, heft: 0.4, blend: 0.14, follow: 0.13, ...opt } };
};
/** Zwischenlage kurz nach der Spannung: Hüfte und Brust fahren schon, die Hände hängen noch zurück und holen dann auf */
function hold(k: Key[], n: 'R' | 'dR' | 'L' | 'dL' | 'chest', snap: number, when: number) {
  const own = k.filter((x) => x[n]), i = own.findIndex((x) => x.u > 0.94 && x.u < 1.1), a = own[i - 1], b = own[i]; if (!a || !b || a.u < 0.78 || a.u > 0.9) return;
  const p0 = a[n]!, p1 = b[n]!, x: V3 = [0, 1, 2].map((c) => p0[c]! + (p1[c]! - p0[c]!) * snap) as V3, want = Math.hypot(...p0) * (1 - snap) + Math.hypot(...p1) * snap, l = Math.hypot(...x) || 1, q = n === 'chest' ? 1 : Math.min(1.6, want / l);
  k.push({ u: a.u + (b.u - a.u) * when, [n]: [x[0] * q, x[1] * q, x[2] * q] });
}
/** Füße: [rechts], [links] je x, z, Ferse, Drehung */
export const feet = (r: [number, number, number?, number?], l: [number, number, number?, number?], lift = 0): Pick<Beat, 'fR' | 'fL'> => ({ fR: [r[0], lift < 0 ? -lift : 0, r[1], r[2] ?? 0, r[3] ?? 0], fL: [l[0], lift > 0 ? lift : 0, l[1], l[2] ?? 0, l[3] ?? 0] });

/** Kraft staut sich: Der Leib bebt immer stärker bis zum Auslösen. `amp` = Stärke, `by` = Clipzeit des Auslösens */
export const quake = (amp: number, from: number, by: number): NonNullable<ClipOpt['add']> => (P, t, u) => {
  const k = amp * smoothstep((u - from) / (by - from)) * (u < by ? 1 : Math.max(0, 1 - (u - by) * 9)); if (k <= 0) return;
  const s = Math.sin(t * 61) + 0.6 * Math.sin(t * 97 + 1), c = Math.sin(t * 73 + 2); P[9]! += 0.02 * k * s; P[11]! += 0.02 * k * c; P[15]! += 0.022 * k * c; P[16]! += 0.02 * k * s; P[21]! -= 0.022 * k * s; P[22]! += 0.02 * k * c; P[2]! += 0.006 * k * c;
};
/** Regung in Ruhe aus denselben Haltungen, Zeiten in Sekunden; Anfang und Ende sind die Grundhaltung */
export const idler = (body: Carriage) => { const pose = caster(body); return (dur: number, ...beats: Beat[]): Move => ({ k: [...pose(beats.map((b) => ({ ...b, u: b.u / dur })), { loose: 0, snap: 1, creep: 0 }).k, { u: 1 }], o: { phased: false, dur } }); };
