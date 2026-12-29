/**
 * Leben für die Figuren der Inhaltserweiterung: Ihre Modelle und Schlüsselbilder stehen in eigenen Dateien, hier kommt darüber, was sie in den gehaltenen Augenblicken tun.
 * Ausholen mit eigenem Anlauf (heben, zielen, weben, scharren, pendeln, lauern), Taumeln mit Versuchen aufzustehen, Aufprall beim Sterben, dazu eigene Fassungen einzelner Bewegungen.
 * Vor der Berührung (u um 1) ist jede Überlagerung null: Waffe, Warnfläche und Vorwarnzeit bleiben, wie sie sind.
 */
import type { AnimClip } from '../../../contracts/ids';
import { variants, type ClipSet, type MoveSet, type Own } from '../anim/clips';
import { C, type ClipOpt, type Key, type Pose } from '../anim/pose';
import { join, type Move } from '../anim/strikes';
import { family } from '../anim/weight';
import type { ExtraCtx, FigureModel } from '../model';
import type { Builder } from './index';
import { also, shove, tries, within, type Add } from './bosses_labour';
import { clamp01, PI, strain, thud } from './midbosses_kit';
import { seen } from './wardens_a_kit';

const soft = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** 0 vor a, 1 zwischen b und c, 0 ab d */ export const bell = (x: number, a: number, b: number, c: number, d: number) => soft((x - a) / (b - a)) * (1 - soft((x - c) / (d - c)));

// ---------------------------------------------------------------- Ausholen
/** Schwere Last: geht erst darunter in die Knie, dann hebt sie der ganze Leib und bebt oben */
export const heft = (k = 1): Add => (p, t, u) => {
  if (u > 1) return; const a = bell(u, 0.08, 0.3, 0.36, 0.56) * k, b = bell(u, 0.5, 0.82, 0.9, 0.985) * k, q = b * 0.016;
  p[C.hip + 1]! += -0.13 * a + 0.05 * b; p[C.hip + 2]! += 0.03 * a - 0.03 * b; p[C.spine]! += 0.14 * a - 0.09 * b; p[C.chest]! += 0.1 * a - 0.12 * b; p[C.head]! += -0.12 * a + 0.12 * b; p[C.R + 1]! += -0.14 * a + 0.09 * b; p[C.L + 1]! += -0.14 * a + 0.09 * b;
  p[C.chest + 2]! += q * Math.sin(t * 41); p[C.R]! += q * Math.sin(t * 49); p[C.L]! += q * Math.sin(t * 45 + 1); p[C.head + 2]! += q * Math.sin(t * 37 + 2);
};
/** Zielen: sucht mit der Waffe von einer Seite zur anderen, duckt sich in den Anschlag und hält vor dem Schuss den Atem an */
export const aim = (k = 1): Add => (p, _t, u) => {
  if (u > 1) return; const w = bell(u, 0.12, 0.34, 0.62, 0.8) * k, s = bell(u, 0.5, 0.8, 0.95, 1) * k, y = Math.sin((u - 0.18) * PI * 4.2);
  p[C.hipR + 1]! += 0.1 * y * w; p[C.chest + 1]! += 0.2 * y * w; p[C.head + 1]! -= 0.12 * y * w; p[C.hip]! += 0.04 * y * w; p[C.chest]! -= 0.07 * w; p[C.hip + 1]! -= 0.13 * s - 0.02 * w; p[C.hip + 2]! += 0.03 * s; p[C.spine]! += 0.05 * s; p[C.head + 2]! += 0.16 * s; p[C.head]! += 0.06 * s;
};
/** Weben und Beschwören: Hände kreisen gegenläufig immer weiter, der Leib wiegt sich hinein */
export const cast = (k = 1, turns = 2): Add => (p, t, u) => {
  if (u > 1) return; const w = bell(u, 0.06, 0.4, 0.84, 0.985) * (0.45 + 0.65 * u) * k, a = u * turns * 2 * PI, s = Math.sin(a), c = Math.cos(a), q = 0.014 * w * u;
  p[C.R]! += 0.2 * c * w; p[C.R + 1]! += 0.24 * s * w; p[C.L]! -= 0.2 * c * w; p[C.L + 1]! -= 0.24 * s * w; p[C.hip]! += 0.045 * s * w; p[C.hip + 1]! += (0.03 * c - 0.03) * w; p[C.spine + 2]! += 0.06 * s * w; p[C.chest + 1]! += 0.14 * c * w; p[C.chest + 2]! += 0.09 * s * w + q * Math.sin(t * 43); p[C.head + 1]! -= 0.1 * c * w; p[C.head + 2]! += 0.12 * Math.sin(a - 0.6) * w;
};
/** Anlauf: scharrt zweimal mit dem hinteren Fuß, das Gewicht rutscht zurück, der Kopf sinkt */
export const scrape = (k = 1): Add => (p, _t, u) => {
  if (u > 1) return; const one = (a: number) => [bell(u, a, a + 0.09, a + 0.11, a + 0.17), bell(u, a + 0.13, a + 0.27, a + 0.28, a + 0.36)] as const, [l1, b1] = one(0.1), [l2, b2] = one(0.42), l = (l1 + l2) * k, b = (b1 + b2) * k, w = bell(u, 0.1, 0.6, 0.9, 0.985) * k;
  p[C.fR + 1]! += 0.17 * l; p[C.fR + 2]! += 0.16 * l - 0.24 * b; p[C.fR + 3]! += 0.35 * b; p[C.hip + 1]! += 0.02 * l - 0.09 * w - 0.03 * b; p[C.hip + 2]! -= 0.08 * w; p[C.spine]! += 0.08 * w + 0.07 * b; p[C.chest]! += 0.06 * b; p[C.head]! += 0.12 * b - 0.1 * w; p[C.head + 1]! += 0.18 * (l1 - l2) * k; p[C.hipR + 2]! += 0.05 * l;
};
/** Schwung holen: pendelt erst zur falschen Seite, dann weit zurück. `s` = −1 für Schläge von links */
export const swing = (k = 1, s = 1): Add => (p, t, u) => {
  if (u > 1) return; const a = bell(u, 0.06, 0.28, 0.34, 0.54) * k * s, b = bell(u, 0.48, 0.82, 0.92, 0.985) * k * s, w = Math.abs(a) + Math.abs(b), q = 0.012 * Math.abs(b);
  p[C.hip]! += 0.07 * a - 0.04 * b; p[C.hip + 1]! -= 0.06 * w; p[C.hipR + 1]! += 0.3 * a; p[C.spine + 1]! += 0.16 * a; p[C.chest + 1]! += 0.26 * a; /* zurück dreht schon der Schlag selbst: mehr davon zöge die Waffe durch die Trägheit am Ziel vorbei */ p[C.chest + 2]! += 0.08 * a - 0.07 * b + q * Math.sin(t * 43); p[C.head + 1]! -= 0.4 * a; p[C.R + 1]! += -0.1 * Math.abs(a) + 0.08 * Math.abs(b) + q * Math.sin(t * 51);
};
/** Lauern (Vierbeiner): tritt vorn von Pfote zu Pfote, die Hinterhand wackelt, der Leib sinkt */
export const lurk = (k = 1): Add => (p, _t, u) => {
  if (u > 1) return; const w = bell(u, 0.08, 0.36, 0.82, 0.96) * k, a = u * PI * 6, s = Math.sin(a), q = Math.sin(a * 1.5 + 1);
  p[C.fR + 1]! += 0.2 * Math.max(0, s) * w; p[C.fL + 1]! += 0.2 * Math.max(0, -s) * w; p[C.hip]! += 0.045 * q * w; p[C.hip + 1]! -= 0.05 * w; p[C.hipR + 1]! += 0.1 * q * w; p[C.hipR + 2]! += 0.07 * q * w; p[C.chest + 1]! -= 0.1 * q * w; p[C.head + 2]! += 0.12 * s * w; p[C.head]! += 0.06 * w;
};
/** Anlauf auf vier oder sechs Beinen: scharrt zweimal, der Schädel sinkt, die Last rutscht in die Hinterhand */
export const rake = (k = 1): Add => (p, t, u) => {
  if (u > 1) return; const one = (a: number) => [bell(u, a, a + 0.08, a + 0.1, a + 0.17), bell(u, a + 0.13, a + 0.26, a + 0.27, a + 0.36)] as const, [l1, b1] = one(0.08), [l2, b2] = one(0.42), l = (l1 + l2) * k, b = (b1 + b2) * k, w = bell(u, 0.1, 0.7, 0.9, 0.985) * k;
  p[C.fR + 1]! += 0.26 * l; p[C.fR + 2]! += 0.16 * l - 0.26 * b; p[C.hip + 1]! -= 0.08 * w; p[C.hip + 2]! -= 0.14 * w; p[C.hipR]! += 0.08 * w; p[C.hipR + 2]! += 0.06 * (l - b); p[C.chest]! += 0.1 * w + 0.06 * b; p[C.head]! += 0.14 * w; p[C.head + 2]! += 0.05 * Math.sin(t * 17) * w;
};
/** Last, die nach dem Schlag nachpendelt und den Leib mitzieht: Stein, Kette, Joch */
export const tow = (k: number, f = 5.5): Add => (p, t, u) => { const w = bell(u, 1.4, 1.6, 2.3, 2.9) * k, s = Math.sin(t * f); p[C.hip]! += 0.05 * s * w; p[C.hipR + 2]! += 0.05 * s * w; p[C.chest + 1]! += 0.12 * Math.sin(t * f - 0.5) * w; p[C.R]! += 0.1 * Math.sin(t * f - 0.8) * w; p[C.head + 2]! += 0.08 * Math.sin(t * f - 1.2) * w; };
/** Hält gegen etwas Stärkeres an (Strahl, Wind, Last): wird in Stößen zurückgeschoben und drückt wieder vor. Wirkt von `a` bis `b` in Clipzeit */
export const brace = (k: number, a = 1.08, b = 1.95, f = 3.4): Add => (p, t, u) => { const w = bell(u, a, a + 0.12, b - 0.12, b) * k, s = Math.sin(t * f) * 0.7 + Math.sin(t * f * 1.73 + 1) * 0.3; p[C.hip + 2]! -= (0.07 + 0.08 * s) * w; p[C.hip + 1]! -= (0.06 + 0.03 * s) * w; p[C.spine]! += 0.06 * s * w; p[C.chest]! -= 0.12 * s * w; p[C.head]! += 0.08 * s * w; p[C.L + 1]! += (0.08 * s + 0.018 * Math.sin(t * 43)) * w; p[C.L + 2]! -= 0.08 * s * w; p[C.chest + 2]! += 0.018 * Math.sin(t * 39) * w; };
/** Flattern vor dem Sturz */
export const flit = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.05, 0.3, 0.8, 0.97) * k, s = Math.sin(u * 26); p[C.hip + 1]! += (0.12 * s + 0.1) * w; p[C.hip]! += 0.1 * Math.sin(u * 13) * w; p[C.hipR + 2]! += 0.22 * Math.sin(u * 13) * w; p[C.hipR]! -= 0.2 * w; };
/** Stich: holt in zwei Zügen aus, beim zweiten rutscht der hintere Fuß weg */
export const draw = (k = 1): Add => (p, _t, u) => {
  if (u > 1) return; const a = bell(u, 0.14, 0.32, 0.36, 0.52) * k, b = bell(u, 0.5, 0.78, 0.92, 0.985) * k;
  p[C.R + 2]! += 0.16 * a - 0.1 * b; p[C.L + 2]! += 0.1 * a - 0.05 * b; p[C.hip + 2]! += 0.07 * a - 0.08 * b; p[C.hip + 1]! -= 0.04 * a + 0.1 * b; p[C.fR + 2]! -= 0.1 * b; p[C.chest + 1]! += 0.14 * a; p[C.spine]! += 0.05 * a + 0.04 * b; p[C.head]! -= 0.05 * b;
};
/** Ruf: füllt in drei Zügen die Brust, jeder höher als der letzte */
export const inhale = (k = 1): Add => (p, _t, u) => {
  if (u > 1) return; const s = (bell(u, 0.08, 0.22, 0.26, 0.36) * 0.45 + bell(u, 0.34, 0.5, 0.54, 0.64) * 0.72 + bell(u, 0.6, 0.8, 0.88, 0.98)) * k;
  p[C.hip + 1]! += 0.05 * s; p[C.spine]! -= 0.09 * s; p[C.chest]! -= 0.2 * s; p[C.head]! -= 0.12 * s; p[C.R]! -= 0.14 * s; p[C.L]! += 0.14 * s; p[C.R + 1]! += 0.12 * s; p[C.L + 1]! += 0.12 * s;
};

// ---------------------------------------------------------------- Taumeln
export type Reel = 'rise' | 'dizzy' | 'grope' | 'rage' | 'shake';
/** Gebrochene Haltung: Alle versuchen aufzustehen und brechen wieder ein; wie, unterscheidet sie. `k` Stärke, `at` Beginn des ersten Versuchs in s */
export const reelAs = (kind: Reel, k = 1, at = 0.75): Add => (p, t) => {
  const w = within(t, at * 0.6, 30, 0.4) * k, slow = kind === 'dizzy' ? 0.7 : 1, [up, hit] = tries(t, [[at, 1.05], [at + 1.35, 1.2], [at + 2.9, 1.1]]), r = up * slow * k, h = hit * k;
  p[C.hip + 1]! += 0.29 * r - 0.11 * h; p[C.hipR]! -= 0.08 * r; p[C.spine]! -= 0.2 * r - 0.08 * h; p[C.chest]! += -0.17 * r + 0.2 * h; p[C.head]! += -0.3 * r + 0.3 * h; p[C.R + 1]! -= 0.16 * r; p[C.L + 1]! -= 0.12 * r; p[C.chest + 2]! += 0.02 * Math.sin(t * 33) * r;
  if (kind === 'dizzy') { const a = t * 2.7, s = Math.sin(a), c = Math.cos(a); p[C.hip]! += 0.07 * s * w; p[C.hipR + 2]! += 0.09 * s * w; p[C.spine + 2]! += 0.08 * Math.sin(a - 0.4) * w; p[C.chest + 1]! += 0.13 * c * w; p[C.chest + 2]! += 0.1 * Math.sin(a - 0.7) * w; p[C.head + 1]! += 0.26 * Math.cos(a - 0.9) * w; p[C.head + 2]! += 0.24 * Math.sin(a - 1.1) * w; }
  else if (kind === 'grope') { const s = Math.sin(t * 3.3), c = Math.sin(t * 2.1 + 1); p[C.L]! += 0.3 * s * w; p[C.L + 1]! += (0.12 + 0.1 * c) * w; p[C.L + 2]! += (0.16 + 0.14 * c) * w; p[C.chest + 1]! += 0.16 * s * w; p[C.head + 1]! += 0.34 * Math.sin(t * 3.3 - 0.5) * w; p[C.hip]! += 0.03 * s * w; }
  else if (kind === 'rage') { const [b] = shove(t, [at + 1.0, at + 1.28, at + 2.5, at + 2.76, at + 3.9], 0.42), v = b * k; p[C.L + 1]! -= 0.3 * v; p[C.L + 2]! += 0.12 * v; p[C.chest]! += 0.18 * v; p[C.spine]! += 0.06 * v; p[C.head]! -= 0.2 * v; p[C.hip + 1]! -= 0.03 * v; p[C.head + 1]! += 0.12 * Math.sin(t * 5) * w; }
  else if (kind === 'shake') { const [b] = shove(t, [at + 1.0, at + 2.6, at + 4], 0.8), v = b * k; p[C.head + 1]! += 0.42 * Math.sin(t * 19) * v; p[C.head + 2]! += 0.2 * Math.sin(t * 19 - 0.6) * v; p[C.chest + 1]! += 0.14 * Math.sin(t * 19 - 1) * v; p[C.hipR + 1]! += 0.06 * Math.sin(t * 19 - 1.6) * v; p[C.hip]! += 0.03 * Math.sin(t * 2.2) * w; }
  else { p[C.hip]! += 0.04 * Math.sin(t * 2.2) * w; p[C.chest + 2]! += 0.06 * Math.sin(t * 2.2 - 0.6) * w; p[C.head + 1]! += 0.16 * Math.sin(t * 1.8) * w; p[C.R + 2]! += 0.06 * r; }
};

// ---------------------------------------------------------------- Szenen
/** Szene mit eigener Dauer; Richtungen der Waffe stehen so, wie man sie sieht (−Y = Boden) */
export const scene = (dur: number, k: Key[], o: ClipOpt = {}): { k: Key[]; o: ClipOpt } => ({ k: seen(k), o: { phased: false, dur, fullBody: true, blend: 0.16, ...o } });
/** Zusammenbruch, der liegen bleibt oder kniet */
export const fallen = (dur: number, k: Key[], o: ClipOpt = {}) => scene(dur, k, { fix: true, hold: true, blend: 0.07, ...o });
/** Aus dem Tritt: taumelt zurück, dann aufs Knie, auf die Waffe gestützt (`cane`) oder auf die freie Hand */
export const stumble = (cane: boolean, turn = 0.15, deep = 0): { k: Key[]; o: ClipOpt } => fallen(1.1, [
  { u: 0.12, two: 0, hip: [0.04, -0.06, -0.2], hipR: [-0.22, turn, 0.05], spine: [-0.18, turn * 0.6, 0.04], chest: [-0.24, turn, 0.08], head: [0.34, -turn, 0.1], R: [-0.76, 0.2, 0.2], dR: [-0.6, 0.7, 0.3], L: [0.8, 0.3, 0.2], fR: [-0.1, 0, -0.4, 0.3], fL: [0.1, 0.1, 0.2, -0.3] },
  { u: 0.42, two: 0, hip: [0, -0.4 - deep, -0.04], hipR: [0.2, 0, 0], spine: [0.3, 0, 0.03], chest: [0.24, 0, 0.04], head: [0.3, 0.1, 0.1], ...(cane ? { R: [-0.2, -0.1, 0.66], dR: [0, -0.96, 0.28], L: [0.34, -0.7, 0.3] } : { R: [-0.6, -0.66, 0.1], dR: [-0.5, -0.4, 0.8], L: [0.2, -0.86, 0.5] }), fR: [-0.12, 0.02, -0.46, 1.3], fL: [0.12, 0, 0.24] },
  { u: 1, two: 0, hip: [0, -0.5 - deep, -0.02], hipR: [0.18, 0, 0], spine: [0.28, 0, 0], chest: [0.24, 0, 0], head: [0.24, 0, 0], ...(cane ? { R: [-0.16, -0.06, 0.64], dR: [0, -0.97, 0.24], L: [0.34, -0.7, 0.3] } : { R: [-0.6, -0.68, 0.1], dR: [-0.5, -0.4, 0.8], L: [0.2, -0.88, 0.48] }), fR: [-0.12, 0.02, -0.48, 1.35], fL: [0.12, 0, 0.24] },
]);

// ---------------------------------------------------------------- Anwenden
/** Eigene Bewegung, die auf einer vorhandenen aufbaut */
export interface Twist { /** Clip oder Bewegung als Vorlage; ohne Angabe dieselbe Kennung */ from?: string; /** Schlüssel, die über die Vorlage gelegt werden */ keys?: readonly Key[]; /** ändert jeden Schlüssel der Vorlage */ each?: (k: Key) => Key; /** Schlüssel statt der Vorlage */ k?: Key[]; o?: ClipOpt; /** Überlagerung zusätzlich zur Vorlage */ add?: Add; /** weitere Fassungen: Schlüssel über dieser */ alts?: readonly (readonly Key[])[] }
export interface Life {
  /** Anlauf je Clip oder Bewegung, geht vor USUAL */ wind?: Record<string, Add>; /** Stärke der üblichen Anläufe aus USUAL; ohne Angabe gelten nur die aus `wind` */ usual?: number; /** Clip, dessen Anlauf eine eigene Bewegung übernimmt */ as?: Record<string, string>;
  /** Spannung und Nachschwung aller Schläge ohne eigene Angabe, 0 = keine */ tense?: number;
  clips?: Record<string, Twist>; moves?: Record<string, Twist>;
  stagger?: Add; /** Stärke des Aufpralls beim Sterben */ fall?: number;
  /** andere Haltung in Stand und Gang ab der zweiten Bossphase; `w` = Tempo 0..1. Läuft über der Haltung des Modells */ late?: (p: Pose, t: number, k: number, w: number) => void;
}
/** Üblicher Anlauf je Clip */
const USUAL: Record<string, (k: number) => Add> = { sweep: swing, attack1: swing, attack2: swing, spin: (k) => swing(k * 1.1), throw: (k) => swing(k * 0.8), thrust: draw, attack3: draw, slam: heft, heavy: heft, leap: (k) => heft(k * 0.8), dash: scrape, bow: aim, cast: (k) => cast(k * 0.8), castUp: (k) => cast(k * 0.8, 1.5), castGround: (k) => cast(k * 0.6, 1), roar: inhale, shout: inhale, summon: inhale };
/** Zeitpunkte in s, zu denen der Leib beim Sterben unten ankommt: die ersten Schlüssel nach einem deutlichen Sinken der Hüfte */
export function landings(m: Move): number[] {
  const l = m.k.filter((k) => k.hip).sort((a, b) => a.u - b.u), out: number[] = []; let y = 0;
  l.forEach((k, i) => { const h = k.hip![1], next = l[i + 1]?.hip?.[1] ?? h; if (h < y - 0.18 && next > h - 0.05) { out.push(k.u * (m.o?.dur ?? 1)); y = h; } }); return out;
}
const layered = (o: Own, add: Add): Own => { const one = (m: Move): Move => ({ k: m.k, o: { ...m.o, add: m.o?.add ? also(m.o.add, add) : add } }), n: Own = { ...o, ...one(o) }; if (o.more) n.more = o.more.map(one); if (o.side) n.side = Object.fromEntries(Object.entries(o.side).map(([s, l]) => [s, l.map(one)])) as unknown as NonNullable<Own['side']>; return n; };
const NONE: Add = () => {}, done = new Map<string, { clips: ClipSet; moves: MoveSet | undefined }>();
/** Legt das Leben über ein fertiges Modell. Je Figur einmal gerechnet, damit alle Detailstufen dieselben gebackenen Clips teilen */
export function enliven(m: FigureModel, L: Life): FigureModel {
  let r = done.get(m.key);
  if (!r) {
    const clips: Record<string, Own> = { ...(m.clips as Record<string, Own>) }, moves: Record<string, Own> = { ...m.moves }, tense = L.tense ?? 0.8, src = (id: string): Own | undefined => { const o = m.moves?.[id] ?? (m.clips as Record<string, Own> | undefined)?.[id]; if (o || m.quad) return o; const l = variants(m.style, id as AnimClip, 'front', 'other'); return l.length ? family(l) : undefined; }; // wer keine eigenen Clips hat, baut auf dem Vorrat seines Stils auf
    const twist = (id: string, w: Twist): Own => { const b = w.k ? { k: w.k } : src(w.from ?? id); if (!b) throw new Error(`${m.key}: keine Vorlage für ${id}`); const own0 = w.each ? b.k.map(w.each) : b.k, base: Move = { k: w.keys ? join(own0, [...w.keys]) : own0, o: { ...b.o, ...w.o } }, own: Own = !w.k && !w.keys && !w.each && !w.alts && (b as Own).more ? { ...(b as Own), ...base } : w.alts ? { ...base, more: w.alts.map((a) => ({ ...base, k: join(base.k, [...a]) })) } : base; return w.add ? layered(own, w.add) : own; };
    const kinds = new Map<unknown, Add>(), seen = new Map<Own, Map<Add, Own>>(), usual = (id: string) => { const f = L.usual ? USUAL[id] : undefined; if (!f) return undefined; let a = kinds.get(f); if (!a) kinds.set(f, (a = f(L.usual!))); return a; };
    for (const id of Object.keys(L.wind ?? {})) if (!clips[id] && !moves[id] && !L.moves?.[id] && !L.clips?.[id]) { const o = src(id); if (o) clips[id] = o; }
    for (const [id, w] of Object.entries(L.clips ?? {})) clips[id] = twist(id, w); for (const [id, w] of Object.entries(L.moves ?? {})) moves[id] = twist(id, w);
    for (const set of [clips, moves]) for (const [id, o] of Object.entries(set)) {
      if (id === 'stagger') { if (L.stagger) set[id] = layered(o, L.stagger); continue; }
      if (id === 'death') { const at = landings(o); if (at.length && L.fall !== 0) set[id] = layered(o, thud(at, L.fall ?? 1)); continue; }
      const first = id.replace(/@\d$/, ''), /* Fassung einer späteren Phase */ like = set === moves ? L.moves?.[id]?.from ?? L.as?.[first] ?? '' : '', own = L.wind?.[id] ?? L.wind?.[first] ?? L.wind?.[like] ?? usual(first) ?? usual(like); if (o.o?.phased === false && !own) continue;
      const key = own ?? NONE; let same = seen.get(o); if (!same) seen.set(o, (same = new Map())); let v = same.get(key); // attack1 und sweep teilen sich oft eine Bewegung, dann auch das gebackene Raster
      if (!v) { const l = [...(tense && o.o?.phased !== false ? [strain(tense)] : []), ...(own ? [own] : [])]; same.set(key, (v = l.length ? layered(o, also(...l)) : o)); } set[id] = v;
    }
    done.set(m.key, (r = { clips: clips as ClipSet, moves: Object.keys(moves).length ? moves : undefined }));
  }
  const { late } = L, life = m.life; return { ...m, clips: r.clips, ...(r.moves ? { moves: r.moves } : {}), ...(late ? { life: (c: ExtraCtx) => { life?.(c); if (c.phase > 1 && !c.clip) late(c.P, c.t, soft((c.pt - 0.2) / 0.8), Math.min(1, c.speed * 3)); } } : {}) };
}
/** Alle Baupläne, für die eine Tafel vorliegt, liefern belebte Modelle */
export const lively = (all: Record<string, Builder>, ...tables: readonly Record<string, Life>[]): Record<string, Builder> => { const o = { ...all }; for (const t of tables) for (const [id, L] of Object.entries(t)) { const b = o[id]; if (b) o[id] = (look, detail) => enliven(b(look, detail), L); } return o; };
