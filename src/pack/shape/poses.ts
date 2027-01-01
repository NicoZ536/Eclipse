/**
 * Figuren im Film einzeln bewegen: Haltungen, Mimik und Gegenstände in der Hand, dazu das Licht eines Schauplatzes als Schlüssel. Reine Zahlen, ohne Bild und ohne Spiel.
 * `base` hält überall fest, wie der Schauplatz selbst verläuft. Es wirkt dann nur der Unterschied zwischen den eigenen Schlüsseln und diesem Verlauf: Was niemand ändert, bleibt Bild für Bild gleich, samt Atem und Nachschwingen.
 */
import { PROPS, type Prop, type Track, isCat } from './clips';
import { EASES, type Ease, type Key, checkKeys, valuesAt } from './keys';
import { NO_CATS, type PartTrack, checkTracks, isMoving, retimeParts } from './parts';

/** `layer` = Zusatz über der laufenden Bewegung, `full` = eigene Haltung statt ihrer */ export type PoseMode = 'layer' | 'full';
/** Ein Körperteil, das es anders hält als der Rest; `off` folgt ganz der laufenden Bewegung */ export interface BoneWay { mode?: PoseMode | 'off'; fadeIn?: number; fadeOut?: number }
/** Haltungen über einen Zeitraum des Films. Die Schlüssel zählen in Sekunden ab `at`. */
export interface PoseDoc { id: string; at: number; to: number; mode: PoseMode; fadeIn: number; fadeOut: number; name?: string; tracks: Track[]; base?: Track[]; bones?: Record<string, BoneWay>; /** Hände und Füße, die an ihrer Stelle bleiben */ pin?: string[]; mute?: boolean }
/** Werte des Gesichts in dieser Reihenfolge, wie `Mien` in render/figures/parts/fineface.ts */
export const FACE = ['lids', 'smile', 'smirk', 'talk', 'lookX', 'lookY', 'brows', 'tilt', 'arch'] as const;
export type FacePart = (typeof FACE)[number];
/** Gesichtsausdruck ab `t` (Filmzeit); er entsteht in den `in` Sekunden davor und bleibt bis zum nächsten. */
export interface FaceKey { t: number; in: number; v: number[]; /** Blickziel: Kennung einer Rolle oder `camera`; ohne gelten lookX und lookY */ look?: string; /** wie weit der Kopf dem Blick folgt, 0..1 */ turn?: number; /** Name der Stimmung, aus der er stammt */ mood?: string; /** ab hier wieder das eigene Gesicht */ off?: true }
export type Hand = 'R' | 'L' | 'head';
/** Ein Gegenstand (Rolle) liegt in dieser Zeit in einer Hand; `fade` = so lange wechselt er dorthin */
export interface HoldDoc { id: string; at: number; to: number; /** Kennung der Rolle, die ihn hält */ by: string; hand: Hand; off: [number, number, number]; /** Grad */ rot: [number, number, number]; fade: number }
/** Eigenes Mienenspiel eines vorhandenen Darstellers: `keys` wie es gelten soll, `base` wie es von selbst verläuft; Werte in der Reihenfolge von `FACE`, Zeiten ab `at` */
export interface MienDoc { at: number; to: number; keys: Key[]; base: Key[] }
/** Was eine Rolle zusätzlich tragen kann */
/** Weg und Drehung eines vorhandenen Darstellers: `keys` sein Ort im Schauplatz, wie er gelten soll, `base` wie er dort von selbst verläuft. Seine Spuren `pos` und `rot` bleiben ein Versatz dazu. */ export interface WayDoc { keys: Track[]; base: Track[] }
export interface RoleMore { /** Teile der Figur, die ihren eigenen Weg gehen; Zeiten des Films, freie Lagen im Raum der Bühne */ parts?: PartTrack[]; way?: WayDoc; poses?: PoseDoc[]; mien?: MienDoc[]; face?: FaceKey[]; holds?: HoldDoc[] }
/** Licht einer Einstellung; Werte in der Reihenfolge von `AIR` */
export interface AirDoc { id: string; at: number; to: number; keys: Key[]; base: Key[] }
const rgb = (id: string, label: string) => ['r', 'g', 'b'].map((c) => ({ id: `${id}.${c}`, label, step: 0.08 }));
/** Teilwerte des Lichts; `step` = ab dieser Abweichung ist ein Unterschied zu sehen */
export const AIR: readonly { id: string; label: string; step: number }[] = [
  { id: 'sun', label: 'Hauptlicht', step: 0.35 }, ...rgb('sunC', 'Farbe des Hauptlichts'), { id: 'amb', label: 'Himmelslicht', step: 0.2 }, ...rgb('ambC', 'Farbe des Himmelslichts'), ...rgb('ground', 'Licht vom Boden'),
  ...rgb('fog', 'Dunst'), { id: 'near', label: 'Dunst ab', step: 6 }, { id: 'far', label: 'Dunst dicht ab', step: 30 }, { id: 'exposure', label: 'Belichtung', step: 0.06 }, { id: 'lampA', label: 'Lampe 1', step: 6 }, { id: 'lampB', label: 'Lampe 2', step: 6 },
  { id: 'dx', label: 'Lichtrichtung X', step: 0.12 }, { id: 'dy', label: 'Lichtrichtung Y', step: 0.12 }, { id: 'dz', label: 'Lichtrichtung Z', step: 0.12 }, ...rgb('zen', 'Himmel oben'), ...rgb('mid', 'Himmel Mitte'), ...rgb('hor', 'Himmel am Horizont'), ...rgb('disc', 'Sonne am Himmel'), ...rgb('lit', 'Lichtkante der Wolken'),
  { id: 'halo', label: 'Leuchthof', step: 0.15 }, { id: 'clouds', label: 'Wolken', step: 0.12 }, { id: 'stars', label: 'Sterne', step: 0.15 },
];

const smooth = (k: number) => k * k * (3 - 2 * k), hold = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const wayOf = (d: PoseDoc, bone: string): Required<BoneWay> => { const w = d.bones && Object.hasOwn(d.bones, bone) ? d.bones[bone]! : {}; return { mode: w.mode ?? d.mode, fadeIn: w.fadeIn ?? d.fadeIn, fadeOut: w.fadeOut ?? d.fadeOut }; };
/** Anteil 0..1, mit dem ein Körperteil zur Filmzeit `t` seiner Haltung folgt */
export function shareAt(d: PoseDoc, bone: string, t: number): number { if (d.mute || t < d.at || t >= d.to) return 0; const w = wayOf(d, bone); if (w.mode === 'off') return 0; return smooth(hold(Math.min(w.fadeIn > 0 ? (t - d.at) / w.fadeIn : 1, w.fadeOut > 0 ? (d.to - t) / w.fadeOut : 1), 0, 1)); }
/** Weg oder Drehung zur Filmzeit: gewünscht und wie im Schauplatz; null = nichts Eigenes */
export function wayAt(x: RoleMore, prop: 'pos' | 'rot', t: number): { want: number[]; have: number[] } | null { const a = x.way?.keys.find((k) => k.prop === prop)?.keys, b = x.way?.base.find((k) => k.prop === prop)?.keys; return a?.length && b?.length ? { want: valuesAt(a, t).slice(), have: valuesAt(b, t).slice() } : null; }
export const poseAt = (x: RoleMore, t: number): PoseDoc | undefined => x.poses?.find((d) => t >= d.at && t < d.to);
export const isMoved = (x: RoleMore) => !!(x.poses?.some((d) => !d.mute && d.tracks.length) || x.face?.length || x.mien?.length); /** Gehen Teile dieser Rolle eigene Wege? */ export const hasParts = (x: RoleMore) => !!x.parts?.some(isMoving);

/** Gesicht zur Filmzeit: Anteil gegenüber dem eigenen, Werte, und zwischen welchen Blickzielen es wechselt */
export function faceAt(keys: readonly FaceKey[], t: number): { w: number; v: number[]; from: string | undefined; to: string | undefined; k: number; turnFrom: number; turnTo: number } | null {
  if (!keys.length) return null; let i = -1; keys.forEach((x, n) => { if (t >= x.t - x.in) i = n; }); if (i < 0) return null; const b = keys[i]!, a = keys[i - 1], k = b.in > 0 ? smooth(hold((t - b.t + b.in) / b.in, 0, 1)) : 1, wa = a && !a.off ? 1 : 0, wb = b.off ? 0 : 1, w = wa + (wb - wa) * k; if (w <= 0) return null;
  const va = a && !a.off ? a : b, vb = b.off ? va : b; return { w, v: vb.v.map((x, n) => va.v[n]! + (x - va.v[n]!) * k), from: va.look, to: vb.look, k, turnFrom: va.turn ?? 0, turnTo: vb.turn ?? 0 };
}
/** Was am eigenen Mienenspiel zur Filmzeit anders sein soll; null = nichts */
export function mienShift(l: readonly MienDoc[] | undefined, t: number): number[] | null { const d = l?.find((x) => t >= x.at && t < x.to); if (!d?.keys.length || !d.base.length) return null; const a = valuesAt(d.base, t - d.at), b = valuesAt(d.keys, t - d.at), out = b.map((x, i) => x - a[i]!); return out.some((x) => Math.abs(x) > 1e-5) ? out : null; }
export const holdAt = (x: RoleMore, t: number): HoldDoc | undefined => x.holds?.filter((h) => t >= h.at && t < h.to).pop();
/** Licht zur Filmzeit gegenüber dem des Schauplatzes; null = hier gilt nichts Eigenes */
export function airShift(l: readonly AirDoc[] | undefined, t: number): number[] | null { const d = l?.find((x) => t >= x.at && t < x.to); if (!d || !d.keys.length || !d.base.length) return null; const a = valuesAt(d.base, t - d.at), b = valuesAt(d.keys, t - d.at), out = b.map((x, i) => x - a[i]!); return out.some((x) => Math.abs(x) > 1e-5) ? out : null; }

/** Rechnet jede Zeit einer Rolle um, die hier wohnt. Schlüssel bleiben in Reihe, zwei zur selben Zeit werden einer. */
export function retimeMore(x: RoleMore, f: (t: number) => number): void {
  const row = (l: Key[], at: number, to: number): Key[] => { const out: Key[] = []; for (const k of l.map((q) => ({ ...q, t: round(f(at + q.t) - to) })).filter((q) => q.t > -1e-3).sort((a, b) => a.t - b.t)) if (!out.length || k.t - out[out.length - 1]!.t > 1e-3) out.push(k); return out.length ? out : l.slice(0, 1).map((q) => ({ ...q, t: 0 })); };
  for (const l of [x.way?.keys ?? [], x.way?.base ?? []]) for (const t of l) t.keys = row(t.keys, 0, 0); for (const d of x.poses ?? []) { const at = d.at, now = round(f(at)); d.to = Math.max(now + 0.05, round(f(d.to))); for (const l of [d.tracks, d.base ?? []]) for (const t of l) t.keys = row(t.keys, at, now); d.at = now; } for (const d of x.mien ?? []) { const at = d.at, now = round(f(at)); d.to = Math.max(now + 0.05, round(f(d.to))); d.keys = row(d.keys, at, now); d.base = row(d.base, at, now); d.at = now; } for (const k of x.face ?? []) k.t = round(f(k.t)); x.face?.sort((a, b) => a.t - b.t); for (const h of x.holds ?? []) { const to = round(f(h.to)); h.at = round(f(h.at)); h.to = Math.max(h.at + 0.05, to); } retimeParts(x.parts, f);
}
export function retimeAir(l: AirDoc[] | undefined, f: (t: number) => number): void { for (const d of l ?? []) { const x: RoleMore = { poses: [{ id: '', at: d.at, to: d.to, mode: 'layer', fadeIn: 0, fadeOut: 0, tracks: [{ bone: '', prop: 'pos', keys: d.keys }], base: [{ bone: '', prop: 'pos', keys: d.base }] }] }; retimeMore(x, f); const p = x.poses![0]!; d.at = p.at; d.to = p.to; d.keys = p.tracks[0]!.keys; d.base = p.base![0]!.keys; } }
const round = (x: number) => Math.round(Math.max(0, x) * 1000) / 1000;

/** Kuschel und Gizmo: Sie bewegen sich, wie eine Katze sich bewegt, und ihnen stößt nichts zu. Verständlicher Grund, sonst null */
export function forbiddenMore(x: RoleMore): string | null {
  if (x.parts?.length) return NO_CATS;
  /* Auf ihrem Weg zählt, was vom Schauplatz abweicht */ for (const k of x.way?.keys ?? []) { const from = x.way!.base.find((b) => b.prop === k.prop)?.keys, l = from ? k.keys.map((q) => ({ t: q.t, v: q.v.map((y, c) => y - valuesAt(from, q.t)[c]!) })) : []; if (k.prop === 'pos' && l.some((q, i) => { const n = l[i + 1]; return Math.abs(q.v[1]!) > 1.2 || (!!n && Math.hypot(...n.v.map((y, c) => y - q.v[c]!)) / Math.max(0.05, n.t - q.t) > 9); })) return 'Den Katern stößt nichts zu: Sie laufen und springen, aber sie werden nicht geworfen und fallen nicht tief.'; if (k.prop === 'rot' && l.some((q) => Math.abs(q.v[0]!) > 40 || Math.abs(q.v[2]!) > 40)) return 'Den Katern stößt nichts zu: Sie bleiben auf den Pfoten.'; }
  for (const d of x.poses ?? []) for (const t of d.tracks) {
    if (t.prop === 'scale') return 'Den Katern stößt nichts zu: Kein Teil von ihnen wird größer oder kleiner.'; const from = d.base?.find((b) => b.bone === t.bone && b.prop === t.prop)?.keys, most = /^hips$/.test(t.bone) ? 40 : /^(spine|chest|neck2?|head|jaw)$/.test(t.bone) ? 75 : 110;
    for (const k of t.keys) { const v = from ? k.v.map((y, c) => y - valuesAt(from, k.t)[c]!) : k.v; if (t.prop === 'rot' && v.some((y, c) => Math.abs(y) > (t.bone === 'hips' && c === 1 ? 180 : most))) return 'Den Katern stößt nichts zu: So weit verdreht sich keine Katze.'; if (t.prop === 'pos' && v.some((y) => Math.abs(y) > 0.35)) return 'Den Katern stößt nichts zu: Sie bleiben auf den Pfoten.'; }
  } return null;
}

// ---- Prüfung fremder Daten
const obj = (x: unknown, w: string): Record<string, unknown> => { if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Error(`${w}: Hier fehlen Angaben.`); return x as Record<string, unknown>; }, list = (x: unknown, w: string): unknown[] => { if (!Array.isArray(x)) throw new Error(`${w}: Hier wird eine Liste erwartet.`); if (x.length > 2000) throw new Error(`${w}: Das sind zu viele Einträge.`); return x; };
const num = (x: unknown, w: string, lo: number, hi: number): number => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`${w}: Hier wird eine Zahl erwartet.`); return Math.min(hi, Math.max(lo, x)); }, word = (x: unknown, w: string, max = 120): string => { if (typeof x !== 'string' || x.length > max || x === '__proto__') throw new Error(`${w}: Hier wird Text erwartet.`); return x; };
const span = (o: Record<string, unknown>, w: string) => { const at = num(o.at, w, 0, 3600), to = num(o.to, w, 0, 3600); return { at, to: Math.max(at + 0.01, to) }; }, fades = (o: Record<string, unknown>, w: string) => ({ ...(o.fadeIn === undefined ? {} : { fadeIn: num(o.fadeIn, w, 0, 30) }), ...(o.fadeOut === undefined ? {} : { fadeOut: num(o.fadeOut, w, 0, 30) }) });
const tracksOf = (x: unknown, w: string): Track[] => list(x, w).map((k): Track => { const q = obj(k, w), prop = q.prop as Prop; if (!Object.hasOwn(PROPS, prop)) throw new Error(`${w}: „${String(prop)}“ gibt es nicht.`); return { bone: word(q.bone ?? '', w, 40), prop, keys: checkKeys(q.keys, PROPS[prop].n, w), ...(q.mute ? { mute: true } : {}), ...(q.lock ? { lock: true } : {}) }; });
const modeOf = (x: unknown, w: string): PoseMode => { if (x !== 'layer' && x !== 'full') throw new Error(`${w}: Diese Art der Haltung gibt es nicht.`); return x; }, vec = (x: unknown, w: string, most: number): [number, number, number] => { const l = list(x, w); if (l.length !== 3) throw new Error(`${w}: Ein Ort hat drei Werte.`); return l.map((v) => num(v, w, -most, most)) as [number, number, number]; };
export function checkMore(o: Record<string, unknown>, w: string): RoleMore {
  const out: RoleMore = {}; if (Array.isArray(o.parts) && o.parts.length) out.parts = checkTracks(o.parts, w); if (o.way !== undefined) { const q = obj(o.way, w); out.way = { keys: tracksOf(q.keys, w), base: tracksOf(q.base, w) }; }
  if (o.poses !== undefined) out.poses = list(o.poses, w).map((x): PoseDoc => { const q = obj(x, w), bones = q.bones === undefined ? undefined : Object.fromEntries(Object.entries(obj(q.bones, w)).map(([k, b]) => { const y = obj(b, w); return [word(k, w, 40), { ...(y.mode === undefined ? {} : { mode: y.mode === 'off' ? 'off' as const : modeOf(y.mode, w) }), ...fades(y, w) }]; })); return { id: word(q.id, w), ...span(q, w), mode: modeOf(q.mode, w), fadeIn: 0, fadeOut: 0, ...fades(q, w), ...(q.name === undefined ? {} : { name: word(q.name, w) }), tracks: tracksOf(q.tracks, w), ...(q.base === undefined ? {} : { base: tracksOf(q.base, w) }), ...(bones ? { bones } : {}), ...(q.pin === undefined ? {} : { pin: list(q.pin, w).map((p) => word(p, w, 40)) }), ...(q.mute ? { mute: true } : {}) }; }).sort((a, b) => a.at - b.at);
  if (o.mien !== undefined) out.mien = list(o.mien, w).map((x): MienDoc => { const q = obj(x, w); return { ...span(q, w), keys: checkKeys(q.keys, FACE.length, w), base: checkKeys(q.base, FACE.length, w) }; }).sort((a, b) => a.at - b.at);
  if (o.face !== undefined) out.face = list(o.face, w).map((x): FaceKey => { const q = obj(x, w), v = list(q.v, w); if (v.length !== FACE.length) throw new Error(`${w}: Ein Gesichtsausdruck hat ${FACE.length} Werte.`); return { t: num(q.t, w, 0, 3600), in: num(q.in ?? 0.3, w, 0, 10), v: v.map((y) => num(y, w, -2, 2)), ...(q.look === undefined ? {} : { look: word(q.look, w) }), ...(q.turn === undefined ? {} : { turn: num(q.turn, w, 0, 1) }), ...(q.mood === undefined ? {} : { mood: word(q.mood, w) }), ...(q.off ? { off: true as const } : {}) }; }).sort((a, b) => a.t - b.t);
  if (o.holds !== undefined) out.holds = list(o.holds, w).map((x): HoldDoc => { const q = obj(x, w), hand = q.hand as Hand; if (!['R', 'L', 'head'].includes(hand)) throw new Error(`${w}: Diese Hand gibt es nicht.`); return { id: word(q.id, w), ...span(q, w), by: word(q.by, w), hand, off: vec(q.off ?? [0, 0, 0], w, 5), rot: vec(q.rot ?? [0, 0, 0], w, 3600), fade: num(q.fade ?? 0.2, w, 0, 10) }; }).sort((a, b) => a.at - b.at);
  return out;
}
export function checkAir(x: unknown, w: string): AirDoc[] { return list(x, w).map((d): AirDoc => { const q = obj(d, w); return { id: word(q.id, w), ...span(q, w), keys: checkKeys(q.keys, AIR.length, w), base: checkKeys(q.base, AIR.length, w) }; }); }
/** Zusätze einer Bewegung: ab welcher Stelle, wie schnell, ob sie sich wiederholt, wie lange sie aus der vorigen herüberblendet */
export interface ActMore { skip?: number; speed?: number; loop?: true; fade?: number }
export const checkAct = (q: Record<string, unknown>, w: string): ActMore => ({ ...(q.skip === undefined ? {} : { skip: num(q.skip, w, 0, 600) }), ...(q.speed === undefined ? {} : { speed: num(q.speed, w, 0.05, 8) }), ...(q.loop ? { loop: true as const } : {}), ...(q.fade === undefined ? {} : { fade: num(q.fade, w, 0, 10) }) });
export { isCat, EASES, type Ease };
