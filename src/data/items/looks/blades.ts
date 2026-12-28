/** Klingen, Parierstangen, Knäufe und Zier. Klingen beginnen bei y = 0,09 über der Hand; `L` Länge, `w` halbe Breite. */
import { arc, ball, band, blade, both, disc, gem, horn, lathe, plate, ring, tube, type Solid, type Tone, type V3 } from './solids';

type St = [v: number, l: number, r: number];
/** Umrisse als Anteil von Länge und Breite: [Höhe, links, rechts]. Asymmetrie macht den Charakter. */
const PROFILES = {
  broad: [[0, 1, 1], [0.06, 0.86, 0.86], [0.5, 0.92, 0.92], [0.82, 0.8, 0.8], [1, 0.01, 0.01]],
  leaf: [[0, 0.55, 0.55], [0.14, 0.48, 0.48], [0.42, 0.95, 0.95], [0.62, 1.12, 1.12], [0.82, 0.78, 0.78], [1, 0.01, 0.01]],
  needle: [[0, 0.7, 0.7], [0.08, 0.42, 0.42], [0.5, 0.34, 0.34], [1, 0.01, 0.01]],
  flame: [[0, 0.8, 0.8], [0.12, 1, 0.5], [0.26, 0.5, 1], [0.4, 1, 0.5], [0.54, 0.5, 0.95], [0.68, 0.9, 0.42], [0.82, 0.34, 0.74], [1, 0.01, 0.01]],
  falchion: [[0, 0.6, 0.55], [0.3, 0.6, 0.62], [0.62, 0.62, 1.05], [0.82, 0.6, 1.4], [0.93, 0.35, 1], [1, 0.3, -0.24]],
  saber: [[0, 0.55, 0.6], [0.25, 0.3, 0.85], [0.5, 0.18, 1.02], [0.75, 0.4, 0.86], [0.9, 0.8, 0.32], [1, 1.25, -1.2]],
  cleaver: [[0, 0.6, 0.5], [0.12, 0.6, 1.25], [0.6, 0.62, 1.45], [0.93, 0.62, 1.55], [1, 0.6, 0.4]],
  saw: [[0, 0.7, 0.7], [0.12, 0.7, 1.1], [0.16, 0.7, 0.62], [0.3, 0.7, 1.15], [0.34, 0.7, 0.62], [0.48, 0.7, 1.15], [0.52, 0.7, 0.6], [0.66, 0.68, 1.05], [0.7, 0.66, 0.52], [0.86, 0.5, 0.66], [1, 0.01, 0.01]],
  sickle: [[0, 0.5, 0.45], [0.2, 1.1, -0.1], [0.42, 1.55, -0.65], [0.64, 1.35, -0.45], [0.82, 0.5, 0.35], [0.94, -0.7, 1.35], [1, -1.75, 1.8]],
  fork: [[0, 0.75, 0.75], [0.4, 0.8, 0.8], [0.7, 1.02, 1.02], [0.84, 1.15, -0.1], [1, 1.05, -1.02]],
  shard: [[0, 0.5, 0.75], [0.1, 0.8, 0.95], [0.3, 1.15, 0.7], [0.36, 0.72, 0.74], [0.58, 0.9, 1.1], [0.66, 0.85, 0.5], [0.86, 0.35, 0.62], [1, -0.18, 0.2]],
  spade: [[0, 0.55, 0.55], [0.1, 1.45, 1.45], [0.2, 1.2, 1.2], [0.28, 0.72, 0.72], [0.7, 0.66, 0.66], [0.9, 0.5, 0.5], [1, 0.01, 0.01]],
  tongue: [[0, 1.05, 1.05], [0.3, 0.9, 0.9], [0.7, 0.98, 0.98], [0.9, 0.98, 0.98], [0.97, 0.7, 0.7], [1, 0.3, 0.3]],
  hook: [[0, 0.6, 0.6], [0.35, 0.55, 0.6], [0.62, 0.5, 0.85], [0.76, 1.2, 0.95], [0.86, 1.9, 0.3], [0.94, 1.5, -0.7], [1, 2.1, -2.05]],
  wing: [[0, 0.6, 0.6], [0.14, 0.5, 1.7], [0.24, 0.55, 0.8], [0.4, 0.6, 1.35], [0.5, 0.6, 0.72], [0.66, 0.6, 1.02], [0.76, 0.56, 0.6], [1, 0.01, 0.01]],
  obsidian: [[0, 0.7, 0.6], [0.16, 1.2, 0.7], [0.24, 0.8, 1.2], [0.44, 1.25, 0.85], [0.52, 0.75, 1.15], [0.74, 1, 0.7], [0.82, 0.55, 0.85], [1, 0.12, -0.08]],
  crescent: [[0, 0.4, 0.4], [0.12, -0.2, 1.5], [0.3, -0.9, 2.2], [0.5, -1.1, 2.4], [0.7, -0.85, 2.15], [0.88, 0, 1.3], [1, 0.95, -0.9]],
  lance: [[0, 0.32, 0.32], [0.56, 0.3, 0.3], [0.6, 1.25, 1.25], [0.68, 1.05, 1.05], [0.84, 0.6, 0.6], [1, 0.01, 0.01]],
} satisfies Record<string, St[]>;
export type Profile = keyof typeof PROFILES;
const Y0 = 0.09;
/** Klinge mit heller Schneide; `core` = Hohlkehle, die mit der Seltenheit zu leuchten beginnt */
export function cut(p: Profile, L: number, w: number, o: { m?: Tone; core?: Tone | null; t?: number } = {}): Solid { return blade(PROFILES[p].map(([v, l, r]) => [Y0 + v * L, l! * w, r! * w] as [number, number, number]), o.t ?? 0.015, o.m ?? 'steel', o.core === null ? undefined : o.core ?? 'glow'); }
/** Zwei schmale Klingen nebeneinander, dazwischen Luft */
export const split = (p: Profile, L: number, w: number, gap: number, m: Tone = 'steel'): Solid[] => both({ k: 'group', at: [gap, 0, 0], items: [cut(p, L, w * 0.62, { m })] });

export type Guard = 'bar' | 'swept' | 'horns' | 'disc' | 'none' | 'ringed' | 'wings' | 'claw' | 'leafy' | 'shell' | 'crown' | 'chain' | 'bow' | 'spikes' | 'sun' | 'coral' | 'anvil' | 'eye';
/** Parier bei y ≈ 0,08; `g` halbe Breite */
export function guard(kind: Guard, g: number, m: Tone = 'trim'): Solid[] {
  const y = 0.08, stone = gem([0, y, 0.012], 0.024 + g * 0.05, 0.03 + g * 0.04);
  switch (kind) {
    case 'none': return [band(y, 0.028, 0.04, m, 6)];
    case 'bar': return [plate([[-g, y - 0.014], [g, y - 0.014], [g * 1.05, y + 0.016], [-g * 1.05, y + 0.016]], 0.034, m), stone];
    case 'swept': return [tube([[-g, y - 0.03, 0], [-g * 0.5, y + 0.014, 0], [0, y, 0], [g * 0.5, y + 0.014, 0], [g, y + 0.07, 0]], [0.008, 0.016, 0.022, 0.016, 0.006], m), stone];
    case 'horns': return [...both(horn([[0, y, 0], [g * 0.7, y - 0.005, 0], [g * 1.05, y + g * 0.45, 0], [g * 0.8, y + g * 0.95, 0]], 0.024, m)), stone];
    case 'disc': return [lathe([[0.01, y - 0.01], [g * 0.8, y - 0.012], [g, y], [g * 0.8, y + 0.012], [0.01, y + 0.016]], m, 12, 0.8)];
    case 'ringed': return [ring([0, y + 0.02, 0], g * 0.62, 0.012, m), plate([[-g, y - 0.01], [g, y - 0.01], [g, y + 0.012], [-g, y + 0.012]], 0.026, m), stone];
    case 'wings': return [...both(plate([[0, y - 0.02], [g * 0.5, y], [g * 1.2, y + g * 0.55], [g * 0.78, y + g * 0.3], [g * 0.7, y + g * 0.62], [g * 0.4, y + g * 0.26], [g * 0.3, y + g * 0.5], [0, y + 0.03]], 0.024, m)), stone];
    case 'claw': return [...both(horn([[0, y, 0], [g * 0.6, y + 0.03, 0], [g * 0.62, y + g, 0], [g * 0.3, y + g * 1.35, 0]], 0.022, m), horn([[g * 0.2, y, 0], [g, y - 0.02, 0], [g * 1.2, y - g * 0.5, 0]], 0.018, m))];
    case 'leafy': return [...both(plate([[0, y - 0.015], [g * 0.45, y - g * 0.2], [g * 1.1, y + g * 0.12], [g * 0.55, y + g * 0.34], [0, y + 0.03]], 0.02, m), horn([[g * 0.1, y, 0.01], [g * 0.5, y + g * 0.3, 0.015], [g * 0.45, y + g * 0.8, 0]], 0.012, 'wood')), stone];
    case 'shell': return [plate(Array.from({ length: 9 }, (_, i): [number, number] => { const a = Math.PI * (1.08 + (i / 8) * 0.84), r = g * (i % 2 ? 0.86 : 1); return [Math.cos(a) * r, y + 0.05 + Math.sin(a) * r * 0.8]; }), 0.03, m), stone];
    case 'crown': return [plate([[-g, y - 0.02], [g, y - 0.02], [g * 1.1, y + g * 0.6], [g * 0.6, y + g * 0.2], [g * 0.34, y + g * 0.75], [0, y + g * 0.22], [-g * 0.34, y + g * 0.75], [-g * 0.6, y + g * 0.2], [-g * 1.1, y + g * 0.6]], 0.03, m), stone];
    case 'chain': return [plate([[-g, y - 0.012], [g, y - 0.012], [g, y + 0.012], [-g, y + 0.012]], 0.028, m), ...both(ring([g, y - 0.035, 0], 0.024, 0.007, 'dark'), ring([g, y - 0.078, 0], 0.024, 0.007, 'dark', 'x'), ring([g, y - 0.12, 0], 0.024, 0.007, 'dark'))];
    case 'bow': return [tube(arc(0.02, -0.03, g * 0.95, Math.PI * 0.52, -Math.PI * 0.5, 8), 0.011, m), plate([[-g * 0.6, y - 0.01], [g * 0.4, y - 0.01], [g * 0.4, y + 0.014], [-g * 0.8, y + 0.02]], 0.026, m)];
    case 'spikes': return [band(y, 0.034, 0.05, m, 6), ...both(...[0.25, -0.35].map((q) => horn([[0.02, y, 0], [g, y + q * g, 0]], 0.02, m, 4)))];
    case 'sun': return [lathe([[g * 0.5, y - 0.012], [g * 0.52, y], [g * 0.5, y + 0.012]], m, 10), ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (-0.12 + (i / 6) * 1.24); return horn([[Math.cos(a) * g * 0.3, y + Math.sin(a) * g * 0.3, 0], [Math.cos(a) * g * (i % 2 ? 0.8 : 1.15), y + Math.sin(a) * g * (i % 2 ? 0.8 : 1.15), 0]], 0.014, m, 4); }), stone];
    case 'coral': return [...both(horn([[0, y, 0], [g * 0.5, y + 0.02, 0.01], [g * 1.1, y - g * 0.1, 0]], 0.018, 'bone'), horn([[g * 0.4, y + 0.01, 0], [g * 0.62, y + g * 0.5, 0.01]], 0.013, 'bone'), horn([[g * 0.7, y, 0], [g * 0.92, y - g * 0.45, 0]], 0.011, 'bone')), stone];
    case 'anvil': return [plate([[-g * 0.5, y - 0.035], [g * 0.5, y - 0.035], [g * 0.34, y], [g * 1.15, y + 0.03], [g * 0.5, y + 0.045], [-g * 0.72, y + 0.045], [-g * 0.72, y + 0.012], [-g * 0.34, y]], 0.05, m)];
    case 'eye': return [plate([[-g, y], [-g * 0.4, y - g * 0.36], [g * 0.4, y - g * 0.36], [g, y], [g * 0.4, y + g * 0.36], [-g * 0.4, y + g * 0.36]], 0.03, m), gem([0, y, 0.02], g * 0.24, g * 0.34)];
  }
}
export type Pommel = 'stone' | 'ball' | 'ring' | 'spike' | 'claw' | 'moon' | 'skull' | 'tassel' | 'disc' | 'none' | 'acorn' | 'pearl';
/** Griff mit Wicklung und Knauf; `h` Griff unter der Hand */
export function hilt(p: Pommel, h: number, o: { wrap?: Tone; m?: Tone } = {}): Solid[] {
  const m = o.m ?? 'trim', w = o.wrap ?? 'grip', y = -h, g: Solid = tube([[0, y, 0], [0, y * 0.4, 0], [0, 0.03, 0], [0, 0.08, 0]], [0.017, 0.02, 0.017, 0.021], w, 6), end: Solid[] = [];
  switch (p) {
    case 'stone': end.push(gem([0, y - 0.018, 0], 0.026, 0.034, 'glow'), band(y + 0.012, 0.026, 0.02, m, 6)); break;
    case 'ball': end.push(ball([0, y - 0.016, 0], 0.029, m)); break;
    case 'ring': end.push(ring([0, y - 0.03, 0], 0.03, 0.009, m)); break;
    case 'spike': end.push(horn([[0, y + 0.02, 0], [0, y - 0.09, 0]], 0.024, m, 5)); break;
    case 'claw': end.push(...both(horn([[0.004, y + 0.01, 0], [0.036, y - 0.03, 0], [0.012, y - 0.08, 0]], 0.014, m)), gem([0, y - 0.035, 0], 0.016, 0.026)); break;
    case 'moon': end.push(tube(arc(0, y - 0.035, 0.034, Math.PI * 0.8, Math.PI * 2.2, 8), [0.003, 0.009, 0.013, 0.015, 0.016, 0.015, 0.013, 0.009, 0.003], m)); break;
    case 'skull': end.push(ball([0, y - 0.022, 0], 0.03, 'bone', 0.028), plate([[-0.016, y - 0.062], [0.016, y - 0.062], [0.02, y - 0.03], [-0.02, y - 0.03]], 0.03, 'bone')); break;
    case 'tassel': end.push(ball([0, y - 0.01, 0], 0.022, m), plate([[-0.012, y - 0.02], [0.012, y - 0.02], [0.034, y - 0.15], [0.01, y - 0.12], [-0.006, y - 0.17], [-0.024, y - 0.13]], 0.014, 'cloth')); break;
    case 'disc': end.push(plate(disc(0.036, 10).map(([x, q]): [number, number] => [x, q + y - 0.024]), 0.02, m)); break;
    case 'acorn': end.push(ball([0, y - 0.03, 0], 0.024, 'wood', 0.034), band(y - 0.008, 0.03, 0.022, m, 7)); break;
    case 'pearl': end.push(ball([0, y - 0.022, 0], 0.026, 'edge'), ...both(horn([[0.018, y + 0.008, 0], [0.032, y - 0.02, 0], [0.018, y - 0.044, 0]], 0.009, m))); break;
    case 'none': break;
  }
  return [g, ...end];
}
/** Zier an der Klinge */
export const EXTRA = {
  vines: (L: number, w: number): Solid[] => [tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin(i * 1.5) * w * 1.1, Y0 + (i / 8) * L * 0.62, Math.cos(i * 1.5) * 0.022]), Array.from({ length: 9 }, (_, i) => 0.011 - i * 0.0009), 'wood'), ...[0.2, 0.42].map((v, i) => plate([[0, 0], [0.03, 0.018], [0.05, 0.06], [0.012, 0.04]].map(([x, y]): [number, number] => [(i ? -1 : 1) * (x! + w * 0.7), y! + Y0 + v * L]), 0.008, 'cloth', 0.016))],
  thorns: (L: number, w: number): Solid[] => [0.16, 0.34, 0.52].flatMap((v, i) => [horn([[(i % 2 ? -1 : 1) * w * 0.6, Y0 + v * L, 0], [(i % 2 ? -1 : 1) * w * 2, Y0 + (v + 0.07) * L, 0]], 0.014, 'trim', 4)]),
  runes: (L: number, w: number): Solid[] => [0.18, 0.34, 0.5].map((v) => gem([0, Y0 + v * L, 0.016], w * 0.3, w * 0.5, 'glow')),
  rings: (L: number, w: number): Solid[] => [0.3, 0.5].map((v) => ring([-w * 0.8, Y0 + v * L, 0], w * 0.42, 0.007, 'trim')),
  barnacles: (L: number, w: number): Solid[] => [[0.08, 0.6], [0.16, -0.5], [0.24, 0.3]].map(([v, x]) => ball([x! * w, Y0 + v! * L, 0.014], w * 0.32, 'bone', w * 0.22, 5)),
  spine: (L: number, w: number): Solid[] => [0.1, 0.24, 0.38, 0.52].map((v, i) => horn([[-w * 0.5, Y0 + v * L, 0], [-w * 1.9 + i * w * 0.2, Y0 + (v + 0.1) * L, 0]], 0.016 - i * 0.002, 'bone', 4)),
  crossbar: (L: number, w: number): Solid[] => [plate([[-w * 2, Y0 + L * 0.2], [w * 2, Y0 + L * 0.2], [w * 1.2, Y0 + L * 0.25], [-w * 1.2, Y0 + L * 0.25]], 0.028, 'trim')],
  ribbon: (_L: number, w: number): Solid[] => [tube([[w * 0.4, Y0 - 0.02, 0.02], [w * 1.6, Y0 - 0.1, 0.03], [w * 1.2, Y0 - 0.2, 0.02], [w * 2.2, Y0 - 0.29, 0.02]], [0.012, 0.014, 0.012, 0.005], 'cloth')],
  halo: (L: number, w: number): Solid[] => [ring([0, Y0 + L * 0.3, 0], w * 1.7, 0.008, 'glow'), ...both(horn([[w * 1.6, Y0 + L * 0.3, 0], [w * 2.6, Y0 + L * 0.3, 0]], 0.009, 'trim', 4))],
  crystals: (L: number, w: number): Solid[] => [[0.12, 1, 0.6], [0.2, -1, -0.7], [0.3, 0.9, 0.5]].map(([v, x, a], i) => gem([x! * w * 0.8, Y0 + v! * L, 0], 0.015, 0.05 - i * 0.006, 'glow', [0, 0, -a!])),
} satisfies Record<string, (L: number, w: number) => Solid[]>;
export type Extra = keyof typeof EXTRA;

export interface BladeSpec { p: Profile; L: number; w: number; g: Guard; gw?: number; e: Pommel; h?: number; x?: Extra[]; m?: Tone; wrap?: Tone; /** Zwillingsklinge mit Lücke */ twin?: number; core?: Tone | null }
/** Ganze Blankwaffe */
export function sword(o: BladeSpec): Solid[] { return [...hilt(o.e, o.h ?? 0.09, { ...(o.wrap ? { wrap: o.wrap } : {}) }), ...(o.twin ? split(o.p, o.L, o.w, o.twin, o.m) : [cut(o.p, o.L, o.w, { ...(o.m ? { m: o.m } : {}), ...(o.core !== undefined ? { core: o.core } : {}), t: 0.011 + o.w * 0.12 })]), ...guard(o.g, o.gw ?? 0.12), ...(o.x ?? []).flatMap((e) => EXTRA[e](o.L, o.w))]; }
/** Entermesser: breite Klinge mit dunklem Rücken und Scharten, gefasster Ansatz, Muschelkorb vor der Faust */
export const cutlass = (): Solid[] => [
  ...sword({ p: 'cleaver', L: 0.66, w: 0.05, g: 'bow', gw: 0.11, e: 'skull', x: ['rings'] }),
  plate([[-0.036, 0.16], [-0.016, 0.16], [-0.018, 0.66], [-0.028, 0.715], [-0.038, 0.68]], 0.034, 'dark'),
  plate([[-0.038, 0.088], [0.05, 0.088], [0.064, 0.15], [0.02, 0.172], [-0.038, 0.16]], 0.036, 'trim'),
  plate([[0.02, 0.07], [0.085, 0.05], [0.115, -0.01], [0.1, -0.075], [0.06, -0.04], [0.045, 0.02]], 0.05, 'trim'),
];
