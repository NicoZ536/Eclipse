/** Rechnung zu „Figur animieren“: Haltungen setzen, verschieben, kopieren, spiegeln, strecken, dazu Mimik, Gegenstände und die abgelesenen Schlüssel der eingebauten Filme. Alles auf einer Kopie des Films, ohne Oberfläche und Spiel. */
import type { Prop, Track } from '../../../../pack/shape/clips';
import { type CutDoc, type Reel, type RoleDoc, setOf, starts } from '../../../../pack/shape/cutscenes';
import { type Handle, type Key, handleAt, valuesAt } from '../../../../pack/shape/keys';
import { AIR, type AirDoc, FACE, type FaceKey, type Hand, type HoldDoc, type PoseDoc, type PoseMode, wayOf } from '../../../../pack/shape/poses';
import type { Hold, PartKey } from '../../../../pack/shape/parts';
import * as PM from '../../parts/model';
import type { TimeItem, TimeRow } from '../../../ui/timeline';
import type { Placed, Ref } from '../../../ui/timemath';

// ---- Abgelesene Filme (./scan.ts)
export interface FigScan { nr: number; figure: string; name: string; quad: boolean; walks: boolean; face: FaceCan | null; pos: Key[]; rot: Key[]; tracks: Track[] }
export interface FaceCan { gaze: boolean; lids: boolean; brows: boolean; mouth: boolean }
export type AirScan = Key[];
export interface CutScan { sig: string; key: string; figs: FigScan[]; air: AirScan }
export interface FilmScan { cuts: Record<string, CutScan> }

export const round = (x: number) => Math.round(x * 1000) / 1000, clampT = (x: number) => round(Math.max(0, x)), EPS = 0.012, same = (a: number, b: number) => Math.abs(a - b) < EPS;
/** `film` = die Schlüssel, die der Film des Spiels schon hat · `full` = eigene Haltung · `layer` = Zusatz über allem */
export type Kind = 'film' | 'full' | 'layer';
export const KIND_NAMES: Record<Kind, string> = { film: 'Schlüssel des Films', full: 'Eigene Haltung', layer: 'Zusatz' }, RANK: Record<Kind, number> = { film: 0, full: 1, layer: 2 };
export const kindOf = (d: Pick<PoseDoc, 'base' | 'mode'>): Kind => (d.base ? 'film' : d.mode);
export interface Edit { bone: string; prop: Prop; v: number[] }
export interface Room { from: number; to: number }

// ---- Körperteile
export interface Limb { id: string; label: string; bones: RegExp }
export const LIMBS: readonly Limb[] = [
  { id: 'head', label: 'Kopf', bones: /^(neck2?|head|jaw)$/ }, { id: 'body', label: 'Rumpf', bones: /^(hips|spine|chest)$/ }, { id: 'armL', label: 'Arm links', bones: /^(sh|arm|fore|hand)L$/ }, { id: 'armR', label: 'Arm rechts', bones: /^(sh|arm|fore|hand)R$/ }, { id: 'weapon', label: 'Waffe', bones: /^wpn[LR]$/ },
  { id: 'legL', label: 'Bein links', bones: /^(leg|shin|foot|toe)L$/ }, { id: 'legR', label: 'Bein rechts', bones: /^(leg|shin|foot|toe)R$/ }, { id: 'frontL', label: 'Vorderbein links', bones: /^frontL[UMF]$/ }, { id: 'frontR', label: 'Vorderbein rechts', bones: /^frontR[UMF]$/ }, { id: 'backL', label: 'Hinterbein links', bones: /^backL[UMF]$/ }, { id: 'backR', label: 'Hinterbein rechts', bones: /^backR[UMF]$/ }, { id: 'more', label: 'Weiteres', bones: /./ },
];
export const limbOf = (bone: string): Limb => LIMBS.find((l) => l.bones.test(bone))!;
const limbBones = (d: PoseDoc, id: string) => new Set(d.tracks.filter((t) => limbOf(t.bone).id === id).map((t) => t.bone));

// ---- Zeiten
/** Einstellung zu dieser Zeit, soweit die Rolle in ihr zu sehen ist */
export function roomAt(r: Reel, x: Pick<RoleDoc, 'at' | 'to'>, t: number): Room { const at = starts(r.cuts); let i = 0; at.forEach((a, n) => { if (t >= a - 1e-6) i = n; }); const from = at[i] ?? 0, to = round(from + (r.cuts[i]?.dur ?? r.dur)); return { from: Math.max(from, x.at), to: Math.min(to, x.to) }; }
export const cutOf = (r: Reel, t: number): { cut: CutDoc; at: number } | null => { const at = starts(r.cuts); let i = -1; at.forEach((a, n) => { if (t >= a - 1e-6) i = n; }); return i < 0 ? null : { cut: r.cuts[i]!, at: at[i]! }; };
export const poseTimes = (d: PoseDoc, bones?: ReadonlySet<string>): number[] => { const l: number[] = []; for (const t of d.tracks) if (!bones || bones.has(t.bone)) for (const k of t.keys) if (!l.some((x) => same(x, k.t))) l.push(k.t); return l.sort((a, b) => a - b); };
export const blockOf = (x: RoleDoc, t: number, kind: Kind): PoseDoc | undefined => x.poses?.find((d) => kindOf(d) === kind && t >= d.at - 1e-6 && t < d.to);
/** oberste Haltung an dieser Stelle: Sie ist gemeint, solange niemand etwas anderes wählt */
export const topAt = (x: RoleDoc, t: number): PoseDoc | undefined => x.poses?.filter((d) => t >= d.at - 1e-6 && t < d.to && !d.mute).sort((a, b) => RANK[kindOf(b)] - RANK[kindOf(a)])[0];
/** Nachbarn derselben Art begrenzen einen Abschnitt */ function free(x: RoleDoc, room: Room, t: number, kind: Kind, not?: PoseDoc): Room { let { from, to } = room; for (const d of x.poses ?? []) if (d !== not && kindOf(d) === kind) { if (d.to <= t + 1e-6) from = Math.max(from, d.to); else if (d.at > t) to = Math.min(to, d.at); } return { from, to }; }

/** Übliche Blende (s) */ export const FADE = 0.35;
/** Sorgt dafür, dass an der Stelle `t` ein Abschnitt dieser Art ganz gilt: Ein neuer reicht bis zum nächsten Schnitt, ein vorhandener rückt seine Blende beiseite. */
export function openBlock(r: Reel, x: RoleDoc, t: number, kind: Kind, id: () => string): PoseDoc {
  let d = blockOf(x, t, kind); const room = free(x, roomAt(r, x, t), t, kind, d);
  if (!d) { const at = t - room.from < 0.06 ? room.from : round(Math.max(room.from, t - FADE)), cut = roomAt(r, x, t), to = room.to; d = { id: id(), at, to, mode: kind === 'full' ? 'full' : 'layer', fadeIn: round(t - at), fadeOut: to >= cut.to - 1e-3 ? 0 : round(Math.min(FADE, Math.max(0, (to - t) / 2))), tracks: [] }; x.poses = [...(x.poses ?? []), d].sort((a, b) => a.at - b.at); return d; }
  if (kind === 'film') return d; const most = Math.max(d.fadeIn, ...Object.values(d.bones ?? {}).map((b) => b.fadeIn ?? 0)), out = Math.max(d.fadeOut, ...Object.values(d.bones ?? {}).map((b) => b.fadeOut ?? 0));
  if (t - d.at < most - 1e-6) { const at = round(Math.max(room.from, t - most)); moveStart(d, at); limit(d, 'fadeIn', round(t - at)); } if (d.to - t < out - 1e-6) { const to = round(Math.min(room.to, t + out)); d.to = to; limit(d, 'fadeOut', to >= roomAt(r, x, t).to - 1e-3 && to - t < 0.1 ? 0 : round(to - t)); } return d;
}
const limit = (d: PoseDoc, k: 'fadeIn' | 'fadeOut', most: number) => { d[k] = Math.min(d[k], most); for (const b of Object.values(d.bones ?? {})) if (b[k] !== undefined) b[k] = Math.min(b[k]!, most); };
/** Neuer Anfang; die Schlüssel bleiben zu ihrer Filmzeit stehen */
export function moveStart(d: PoseDoc, at: number): void { const by = round(d.at - at); if (!by) return; d.at = at; for (const l of [d.tracks, d.base ?? []]) for (const t of l) for (const k of t.keys) k.t = round(k.t + by); }

// ---- Schlüssel
const cube = (a: number, b: number, c: number, d: number, s: number) => { const q = 1 - s; return q * q * q * a + 3 * q * q * s * b + 3 * q * s * s * c + s * s * s * d; };
/** Setzt an `t` einen Schlüssel mit dem Wert, den die Kurve dort schon hat; Bézier-Bögen werden geteilt, so dass sich nichts bewegt. */
export function insertKey(keys: Key[], t: number): Key[] {
  if (keys.some((k) => same(k.t, t))) return keys; const v = valuesAt(keys, t), i = keys.filter((k) => k.t < t).length - 1, a = keys[i], b = keys[i + 1]; if (!a || !b || a.e !== 'bezier') { const k: Key = { t: round(t), v: [...v], ...(a?.e && a.e !== 'bezier' ? { e: a.e } : {}) }; return [...keys, k].sort((x, y) => x.t - y.t); }
  const l: Handle[] = [], m: Handle[] = [], n: Handle[] = [], o: Handle[] = []; for (let c = 0; c < v.length; c++) { const h = handleAt(keys, i, c, 'o'), g = handleAt(keys, i + 1, c, 'i'), X = [a.t, a.t + h[0], b.t + g[0], b.t] as const, Y = [a.v[c]!, a.v[c]! + h[1], b.v[c]! + g[1], b.v[c]!] as const; let lo = 0, hi = 1, s = 0.5; for (let k = 0; k < 40; k++) { s = (lo + hi) / 2; if (cube(...X, s) < t) lo = s; else hi = s; } const mix = (p: number, q: number) => p + (q - p) * s, cut = (P: readonly [number, number, number, number]) => { const p1 = mix(P[0], P[1]), p2 = mix(P[1], P[2]), p3 = mix(P[2], P[3]), q1 = mix(p1, p2), q2 = mix(p2, p3); return [p1, q1, mix(q1, q2), q2, p3] as const; }, x = cut(X), y = cut(Y); l.push([x[0] - a.t, y[0] - Y[0]]); m.push([x[1] - x[2], y[1] - y[2]]); n.push([x[3] - x[2], y[3] - y[2]]); o.push([x[4] - b.t, y[4] - Y[3]]); }
  return [...keys.slice(0, i), { ...a, o: l }, { t: round(t), v: [...v], e: 'bezier', i: m, o: n }, { ...b, i: o }, ...keys.slice(i + 2)];
}
/** Hält eine Haltung an der Filmzeit `t` fest: Die genannten Knochen bekommen ihren Wert, alle übrigen des Abschnitts den, den sie dort haben. Eine Spalte ist danach eine ganze Haltung. */
export function setPose(d: PoseDoc, t: number, edits: readonly Edit[], whole = true): void {
  const u = round(t - d.at), times = poseTimes(d); for (const e of edits) { let q = d.tracks.find((x) => x.bone === e.bone && x.prop === e.prop); if (!q) { /* Ein neuer Knochen ruht an den Haltungen, die es schon gibt, sonst gälte sein Wert auch dort */ const rest = wayOf(d, e.bone).mode === 'full' ? e.v : e.prop === 'scale' ? [1] : e.v.map(() => 0); q = { bone: e.bone, prop: e.prop, keys: times.filter((x) => !same(x, u)).map((x) => ({ t: x, v: [...rest] })) }; d.tracks.push(q); } if (q.lock) continue; q.keys = insertKey(q.keys, u); const k = q.keys.find((x) => same(x.t, u))!; k.v = e.v.map((x) => Math.round(x * 1e3) / 1e3); }
  if (whole) for (const q of d.tracks) if (q.keys.length && !q.lock) q.keys = insertKey(q.keys, u);
}
/** Hält die jetzige Haltung unverändert fest */ export const keepPose = (d: PoseDoc, t: number) => setPose(d, t, []);
export function dropPose(d: PoseDoc, t: number, bones?: ReadonlySet<string>): void { for (const q of d.tracks) if (!bones || bones.has(q.bone)) q.keys = q.keys.filter((k) => !same(k.t, t)); tidyBlock(d); }
/** Leere Spuren verschwinden; im Verlauf eines Films gilt dort wieder das Original */ function tidyBlock(d: PoseDoc) { for (const q of d.tracks) if (!q.keys.length) { const b = d.base?.find((x) => x.bone === q.bone && x.prop === q.prop); if (b) q.keys = structuredClone(b.keys); } d.tracks = d.tracks.filter((q) => q.keys.length); }
export const tidyPoses = (x: RoleDoc) => { if (x.poses) { x.poses = x.poses.filter((d) => d.tracks.length).sort((a, b) => a.at - b.at); if (!x.poses.length) delete x.poses; } if (x.face && !x.face.length) delete x.face; if (x.holds && !x.holds.length) delete x.holds; if (x.parts) { PM.tidy(x.parts); if (!x.parts.length) delete x.parts; } };
/** Verschiebt Haltungen. Trifft eine auf eine andere, gewinnt die bewegte; über den Rand hinaus wächst der Abschnitt mit. */
export function movePoses(d: PoseDoc, moves: readonly { from: number; to: number }[], room: Room, bones?: ReadonlySet<string>): void {
  const lo = room.from - d.at, hi = room.to - d.at, to = (t: number) => round(Math.min(hi, Math.max(lo, t))); for (const q of d.tracks) { if ((bones && !bones.has(q.bone)) || q.lock) continue; const moved: Key[] = [], rest: Key[] = []; for (const k of q.keys) { const m = moves.find((x) => same(x.from, k.t)); if (m) moved.push({ ...k, t: to(m.to) }); else rest.push(k); } if (moved.length) q.keys = [...rest.filter((k) => !moved.some((m) => same(m.t, k.t))), ...moved.filter((m, i) => !moved.slice(i + 1).some((n) => same(n.t, m.t)))].sort((a, b) => a.t - b.t); }
  const times = poseTimes(d); if (!times.length || d.base) return; const first = times[0]!, last = times[times.length - 1]!; if (first < d.fadeIn - 1e-6) { const at = round(Math.max(room.from, d.at + first - d.fadeIn)); const abs = d.at + first; moveStart(d, at); limit(d, 'fadeIn', round(abs - at)); } if (d.at + last > d.to - d.fadeOut) d.to = round(Math.min(room.to, d.at + last + Math.max(0.1, d.fadeOut))); limit(d, 'fadeOut', round(Math.max(0, d.to - d.at - last)));
}
/** Schneller oder langsamer: dehnt den Abschnitt samt Haltungen um `k`, der Anfang bleibt */
export function stretch(d: PoseDoc, k: number, room: Room): void { const dur = d.to - d.at, most = (room.to - d.at) / dur, f = Math.max(0.05 / dur, Math.min(k, most)); if (!d.base) d.to = round(d.at + dur * f); for (const q of d.tracks) q.keys = q.keys.map((x) => ({ ...x, t: round(x.t * f), ...(x.i ? { i: x.i.map((h): Handle => [h[0] * f, h[1]]) } : {}), ...(x.o ? { o: x.o.map((h): Handle => [h[0] * f, h[1]]) } : {}) })); }
/** Ab hier wieder die gewöhnliche Bewegung */
export function endBlock(d: PoseDoc, t: number, fade = FADE): void { d.to = round(Math.max(d.at + 0.1, Math.min(d.to, t + fade))); d.fadeOut = round(Math.min(fade, d.to - d.at)); const last = d.to - d.at; for (const q of d.tracks) { const cut = q.keys.some((k) => k.t > last); if (!cut) continue; const keys = insertKey(q.keys, last); q.keys = keys.filter((k) => k.t <= last + EPS); } }

// ---- Kopieren, Spiegeln
/** Haltungen zum Mitnehmen. `abs` = die Winkel selbst, sonst Abweichungen */
export interface PoseClip { abs: boolean; quad: boolean; poses: { t: number; bones: Edit[] }[] }
export function copyPoses(d: PoseDoc, times: readonly number[], quad: boolean, bones?: ReadonlySet<string>): PoseClip { const l = [...times].sort((a, b) => a - b), at = l[0] ?? 0; return { abs: kindOf(d) !== 'layer', quad, poses: l.map((t) => ({ t: round(t - at), bones: d.tracks.filter((q) => q.keys.length && (!bones || bones.has(q.bone))).map((q): Edit => ({ bone: q.bone, prop: q.prop, v: valuesAt(q.keys, t).slice() })) })) }; }
const SIDED = /^(sh|arm|fore|hand|wpn|leg|shin|foot|toe|front|back)([LR])([UMF]?)$/;
export const flip = (bone: string) => bone.replace(SIDED, (_, a: string, s: string, b: string) => a + (s === 'L' ? 'R' : 'L') + b);
export const mirrorEdits = (l: readonly Edit[]): Edit[] => l.map((e) => ({ bone: flip(e.bone), prop: e.prop, v: e.prop === 'rot' ? [e.v[0]!, -e.v[1]! + 0, -e.v[2]! + 0] : e.prop === 'pos' ? [-e.v[0]! + 0, e.v[1]!, e.v[2]!] : [...e.v] }));
export const mirrorClip = (c: PoseClip): PoseClip => ({ ...c, poses: c.poses.map((p) => ({ t: p.t, bones: mirrorEdits(p.bones) })) });
/** Spiegelt Haltungen an Ort und Stelle; Körperteile, die es nur auf einer Seite gibt, wandern auf die andere. */
export function mirrorPoses(d: PoseDoc, times: readonly number[]): void { for (const t of times) { const now = copyPoses(d, [t], false).poses[0]!.bones; setPose(d, d.at + t, mirrorEdits(now)); if (kindOf(d) === 'layer') { const got = new Set(now.map((e) => `${flip(e.bone)}/${e.prop}`)); setPose(d, d.at + t, now.filter((e) => !got.has(`${e.bone}/${e.prop}`)).map((e) => ({ ...e, v: e.prop === 'scale' ? [1] : e.v.map(() => 0) }))); } } }
/** Fügt Haltungen ab der Filmzeit `t` ein, auch auf einer anderen Figur. Passt die Art des vorhandenen Abschnitts nicht, entsteht ein eigener. */
export function pastePoses(r: Reel, x: RoleDoc, c: PoseClip, t: number, bones: ReadonlySet<string>, id: () => string): { block: PoseDoc; times: number[] } | null {
  const fits = c.poses.map((p) => ({ t: p.t, bones: p.bones.filter((e) => bones.has(e.bone)) })).filter((p) => p.bones.length); if (!fits.length) return null; const top = topAt(x, t), kind: Kind = c.abs ? (top && kindOf(top) === 'film' ? 'film' : 'full') : 'layer', d = openBlock(r, x, t, kind, id), room = free(x, roomAt(r, x, t), t, kind, d), times: number[] = [];
  for (const p of fits) { const at = round(t + p.t); if (at > room.to - 1e-3 && p.t > 0) break; setPose(d, at, p.bones); times.push(round(at - d.at)); } const last = d.at + times[times.length - 1]!; if (kind !== 'film' && last > d.to - d.fadeOut) { d.to = Math.min(room.to, round(last + Math.max(0.2, d.fadeOut))); limit(d, 'fadeOut', round(d.to - last)); } return { block: d, times };
}
/** Andere Art für den Abschnitt oder einen Körperteil; `turn` rechnet einen Wert um (gegen die Haltung darunter) */
export function setWay(d: PoseDoc, mode: PoseMode | 'off', bones: ReadonlySet<string> | null, turn: (e: Edit, to: PoseMode) => number[]): void {
  for (const q of d.tracks) { if (bones && !bones.has(q.bone)) continue; const was = wayOf(d, q.bone).mode; if (mode !== 'off' && was !== mode && !(was === 'off' && mode === d.mode)) q.keys = q.keys.map((k) => ({ t: k.t, v: turn({ bone: q.bone, prop: q.prop, v: k.v }, mode), ...(k.e ? { e: k.e } : {}) })); }
  if (!bones) { if (mode !== 'off') { d.mode = mode; for (const [b, w] of Object.entries(d.bones ?? {})) { if (w.mode === mode) delete w.mode; if (!Object.keys(w).length) delete d.bones![b]; } } } else for (const b of bones) { const w = { ...d.bones?.[b] }; if (mode === d.mode) delete w.mode; else w.mode = mode; d.bones = { ...d.bones, [b]: w }; if (!Object.keys(w).length) delete d.bones[b]; } if (d.bones && !Object.keys(d.bones).length) delete d.bones;
}
export function setFade(d: PoseDoc, k: 'fadeIn' | 'fadeOut', v: number, bones: ReadonlySet<string> | null): void { const x = round(Math.min(Math.max(0, v), d.to - d.at)); if (!bones) d[k] = x; else for (const b of bones) d.bones = { ...d.bones, [b]: { ...d.bones?.[b], [k]: x } }; }

// ---- Mimik
const F = (o: Partial<Record<(typeof FACE)[number], number>>) => FACE.map((k) => o[k] ?? 0);
/** Stimmungen zum Auswählen; alles daran bleibt einzeln veränderbar */
export const MOODS: readonly { id: string; label: string; v: number[] }[] = [
  { id: 'plain', label: 'Ruhig', v: F({ smile: 0.05 }) }, { id: 'glad', label: 'Fröhlich', v: F({ smile: 0.8, brows: 0.3 }) }, { id: 'warm', label: 'Sanft', v: F({ smile: 0.35, lids: 0.18, tilt: 0.4 }) }, { id: 'sad', label: 'Traurig', v: F({ smile: -0.55, lids: 0.25, tilt: 1, brows: 0.1, lookY: -0.4 }) }, { id: 'angry', label: 'Wütend', v: F({ smile: -0.4, lids: 0.15, tilt: -1, brows: -0.7 }) }, { id: 'afraid', label: 'Ängstlich', v: F({ smile: -0.3, talk: 0.25, tilt: 0.9, brows: 0.8 }) },
  { id: 'amazed', label: 'Erstaunt', v: F({ talk: 0.55, brows: 1 }) }, { id: 'doubt', label: 'Skeptisch', v: F({ smile: -0.15, smirk: 0.5, arch: 1, lids: 0.15 }) }, { id: 'sly', label: 'Verschmitzt', v: F({ smile: 0.45, smirk: 0.9, lids: 0.25, arch: 0.5 }) }, { id: 'pain', label: 'Schmerz', v: F({ smile: -0.5, talk: 0.3, lids: 0.7, tilt: 0.7, brows: -0.4 }) }, { id: 'tired', label: 'Müde', v: F({ lids: 0.55, smile: -0.1, brows: -0.2 }) }, { id: 'asleep', label: 'Augen zu', v: F({ lids: 1 }) }, { id: 'talk', label: 'Spricht', v: F({ talk: 0.6, smile: 0.1 }) },
];
export const FACE_FIELDS: readonly { k: (typeof FACE)[number]; label: string; min: number; can: keyof FaceCan; hint?: string }[] = [{ k: 'lids', label: 'Lider', min: 0, can: 'lids', hint: '0 = offen, 1 = zu' }, { k: 'brows', label: 'Brauen', min: -1, can: 'brows', hint: 'tief bis hoch' }, { k: 'tilt', label: 'Brauen innen', min: -1, can: 'brows', hint: 'zornig bis bang' }, { k: 'arch', label: 'Eine Braue hoch', min: 0, can: 'brows' }, { k: 'smile', label: 'Mundwinkel', min: -1, can: 'mouth', hint: 'hängend bis lächelnd' }, { k: 'smirk', label: 'Schiefes Lächeln', min: 0, can: 'mouth' }, { k: 'talk', label: 'Mund offen', min: 0, can: 'mouth' }, { k: 'lookX', label: 'Blick zur Seite', min: -1, can: 'gaze' }, { k: 'lookY', label: 'Blick hoch', min: -1, can: 'gaze' }];
/** Gesicht, das zur Zeit `t` gilt (der zuletzt begonnene Schlüssel) */ export const faceKeyAt = (x: RoleDoc, t: number): number => { let at = -1; (x.face ?? []).forEach((k, i) => { if (k.t <= t + EPS) at = i; }); return at; };
/** Setzt an `t` einen Ausdruck; fehlt dort ein Schlüssel, entsteht er aus dem geltenden */
export function setFace(x: RoleDoc, t: number, fn: (k: FaceKey) => void): number { const l = (x.face ??= []); let k = l.find((q) => Math.abs(q.t - t) < 0.05); if (!k) { const was = l[faceKeyAt(x, t)]; k = { t: round(t), in: 0.3, v: was && !was.off ? [...was.v] : F({}), ...(was && !was.off && was.look ? { look: was.look, turn: was.turn ?? 0 } : {}) }; l.push(k); l.sort((a, b) => a.t - b.t); } fn(k); const i = l.indexOf(k), before = l[i - 1]; k.in = round(Math.min(k.in, Math.max(0, k.t - (before?.t ?? 0)))); if (k.look === undefined) delete k.look; return i; }

// ---- Gegenstände
/** Wer hält was zur Zeit `t`? */ export function heldBy(r: Reel, id: string, t: number): { item: RoleDoc; hold: HoldDoc }[] { return r.roles.flatMap((x) => (x.holds ?? []).filter((h) => h.by === id && t >= h.at && t < h.to).map((hold) => ({ item: x, hold }))); }
/** Gibt einen Gegenstand in eine Hand. Hält ihn dort schon jemand, wechselt er; derselbe Griff gilt weiter. */
export function giveItem(r: Reel, item: RoleDoc, by: string, hand: Hand, t: number, id: () => string, fade = 0.25): HoldDoc { const l = (item.holds ??= []), end = Math.min(item.to, r.dur), was = l.find((h) => t >= h.at && t < h.to), next = l.filter((h) => h.at > t + EPS).sort((a, b) => a.at - b.at)[0]; const h: HoldDoc = { id: id(), at: round(t), to: next ? next.at : end, by, hand, off: was ? [...was.off] : [0, 0, 0], rot: was ? [...was.rot] : [0, 0, 0], fade: was ? 0.25 : fade }; if (was) { if (same(was.at, t)) l.splice(l.indexOf(was), 1); else was.to = round(t); } l.push(h); l.sort((a, b) => a.at - b.at); return h; }
/** Legt ihn ab: Ab hier liegt er dort, wo er gerade ist (`at` in der Welt, `rot` in Grad) */
export function layDown(item: RoleDoc, t: number, at: readonly number[], rot: readonly number[]): void { for (const h of item.holds ?? []) if (t > h.at && t < h.to) h.to = round(t); item.holds = item.holds?.filter((h) => h.at < t || h.at > t + EPS); for (const [prop, v] of [['pos', at], ['rot', rot]] as const) { let q = item.tracks.find((k) => k.prop === prop); if (!q) item.tracks.push((q = { bone: '', prop, keys: [] })); if (q.keys.length && !q.keys.some((k) => k.t < t - EPS)) q.keys.unshift({ t: item.at, v: [...q.keys[0]!.v], e: 'step' }); const before = q.keys.filter((k) => k.t < t - EPS); if (before.length) before[before.length - 1]!.e = 'step'; q.keys = [...before, { t: round(t), v: v.map(round) }]; } }

// ---- Eingebaute Darsteller übernehmen
const film = (l: readonly Track[]) => structuredClone(l.map(({ bone, prop, keys }) => ({ bone, prop, keys })));
export const refOf = (r: Reel, id: string, c: CutDoc, nr: number) => `${setOf(c, id)}|p${nr}`;
/** Rolle zu einem Darsteller des Schauplatzes in der Einstellung bei `t`, falls es schon eine gibt */ export const partRole = (r: Reel, ref: string, t: number) => r.roles.find((x) => x.kind === 'part' && x.ref === ref && t >= x.at - 1e-6 && t < x.to);
/** Macht aus dem Darsteller eine Rolle, die genau das tut, was er ohnehin tut. Weg, Drehung und Haltungen tragen den abgelesenen Verlauf und sind sofort verschiebbar. */
export function adoptFigure(r: Reel, film_: string, f: FigScan, cutId: string, want: { way?: boolean; poses?: boolean } = {}): RoleDoc {
  const i = r.cuts.findIndex((c) => c.id === cutId), c = r.cuts[i]!, at = starts(r.cuts)[i]!, to = round(at + c.dur), ref = refOf(r, film_, c, f.nr), id = `g:${cutId}:${f.nr}`; let x = partRole(r, ref, (at + to) / 2); if (!x) { x = { id: r.roles.some((y) => y.id === id) ? `${id}:${r.roles.length}` : id, kind: 'part', ref, name: f.name || f.figure, at, to, tracks: [], acts: [] }; r.roles.push(x); }
  if (want.way && !x.way) { const way = ([['pos', f.pos], ['rot', f.rot]] as const).map(([prop, keys]): Track => ({ bone: '', prop, keys: keys.map((k) => ({ ...structuredClone(k), t: round(k.t + at) })) })); x.way = { keys: way, base: structuredClone(way) }; }
  if (want.poses && f.tracks.length && !x.poses?.some((d) => d.base && d.at < to && d.to > at)) x.poses = [...(x.poses ?? []), { id: `${x.id}:p`, at, to, mode: 'layer' as const, fadeIn: 0, fadeOut: 0, tracks: film(f.tracks), base: film(f.tracks) }].sort((a, b) => a.at - b.at); return x;
}
export function adoptAir(r: Reel, keys: AirScan, cutId: string): AirDoc { const i = r.cuts.findIndex((c) => c.id === cutId), at = starts(r.cuts)[i]!, to = round(at + r.cuts[i]!.dur); const had = r.air?.find((a) => a.at < to - 1e-3 && a.to > at + 1e-3); if (had) return had; const d: AirDoc = { id: `l:${cutId}`, at, to, keys: structuredClone(keys), base: structuredClone(keys) }; r.air = [...(r.air ?? []), d].sort((a, b) => a.at - b.at); return d; }

// ---- Zeilen der Zeitleiste
const COLOR = { pose: '#ffb86b', limb: '#d99a5b', block: '#8f7fd6', face: '#e889b4', hold: '#7fc8b8', way: '#7fb7e8', film: '#c9a46a', air: '#f0c070' } as const, dez = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
/** Schlüssel einer Haltung sprechen sich nach Abschnitt und Zeit an */ const keyId = (d: PoseDoc, t: number) => `${d.id}@${t}`, unkey = (id: string): [string, number] => { const i = id.lastIndexOf('@'); return [id.slice(0, i), Number(id.slice(i + 1))]; };
export interface RowNames { role(id: string): string; figure(key: string): string; /** Teil einer Rolle und woran es hängt (modules/parts) */ part?(x: RoleDoc, id: string): string; hold?(x: RoleDoc, h: Hold, id: string): string }
/** Teile einer Rolle, die ihren eigenen Weg gehen: eine Zeile je Teil */
export const partRows = (x: RoleDoc, parent: string | undefined, flipped: ReadonlySet<string>, n: RowNames): TimeRow[] => { const id = `pt/${x.id}`; return PM.rows(x.parts, { name: (q) => n.part?.(x, q) ?? 'Teil', hold: (h, q) => n.hold?.(x, h, q) ?? '', to: (t) => t }, flipped.has(id)).map((r) => (r.id === PM.PARTS_ROW ? { ...r, id, parent } : { ...r, id: `${id}/${PM.partIn(r.id)}`, parent: id })); };
const partTrack = (x: RoleDoc | undefined, row: string) => x?.parts?.find((t) => t.part === row.split('/')[2]);
/** Zeilen einer Rolle: Haltungen mit Körperteilen, Abschnitte, Mimik, Gegenstände */
export function poseRows(r: Reel, x: RoleDoc, parent: string | undefined, flipped: ReadonlySet<string>, n: RowNames, empty = true): TimeRow[] {
  const out: TimeRow[] = [], figure = x.kind === 'figure' || (x.kind === 'part' && /\|p\d+$/.test(x.ref)); if (!figure) { if (x.holds?.length) out.push({ id: `ph/${x.id}`, parent, label: 'In der Hand', icon: 'move', color: COLOR.hold, items: x.holds.map((h, i): TimeItem => ({ id: String(i), t: h.at, dur: h.to - h.at, min: 0.05, label: n.role(h.by), color: COLOR.hold, fadeIn: h.fade })) }); return out; }
  const l = x.poses ?? [], id = `p/${x.id}`; if (l.length || empty) {
    out.push({ id, parent, label: 'Haltungen', icon: 'animation', color: COLOR.pose, open: flipped.has(id), add: 'Haltung hier festhalten', items: l.flatMap((d) => poseTimes(d).map((t): TimeItem => ({ id: keyId(d, t), t: round(d.at + t), color: d.base ? COLOR.film : COLOR.pose, dull: !!d.mute, hint: `${KIND_NAMES[kindOf(d)]}, ganze Haltung` }))) });
    /* Zugeklappte Zeilen gibt es trotzdem: An ihnen erkennt die Zeitleiste, dass sich etwas aufklappen lässt */ for (const m of LIMBS) { if (!l.some((d) => limbBones(d, m.id).size)) continue; out.push({ id: `pp/${x.id}/${m.id}`, parent: id, label: m.label, color: COLOR.limb, add: 'Schlüssel nur für diesen Körperteil', items: l.flatMap((d) => { const b = limbBones(d, m.id); return b.size ? poseTimes(d, b).map((t): TimeItem => ({ id: keyId(d, t), t: round(d.at + t), color: d.base ? COLOR.film : COLOR.limb, shape: 'round', dull: !!d.mute, hint: m.label })) : []; }) }); }
    const own = l.filter((d) => !d.base); if (own.length) out.push({ id: `pb/${x.id}`, parent, label: 'Gilt von bis', color: COLOR.block, items: own.map((d): TimeItem => ({ id: d.id, t: d.at, dur: d.to - d.at, min: 0.1, label: d.name ?? KIND_NAMES[kindOf(d)], color: COLOR.block, fadeIn: d.fadeIn, fadeOut: d.fadeOut, dull: !!d.mute, hint: `${KIND_NAMES[kindOf(d)]}: Ränder ziehen, wie lange sie gilt` })) });
  }
  if (x.face?.length || empty) out.push({ id: `pf/${x.id}`, parent, label: 'Mimik', icon: 'person', color: COLOR.face, add: 'Gesicht hier festhalten', items: (x.face ?? []).map((k, i): TimeItem => ({ id: String(i), t: k.t, color: COLOR.face, shape: k.off ? 'square' : 'diamond', hint: k.off ? 'wieder das eigene Gesicht' : `${MOODS.find((m) => m.id === k.mood)?.label ?? 'Eigener Ausdruck'}${k.look ? `, Blick zu ${n.role(k.look)}` : ''}` })) });
  const hands = r.roles.flatMap((y) => (y.holds ?? []).flatMap((h, i): TimeItem[] => (h.by === x.id ? [{ id: `${y.id}#${i}`, t: h.at, dur: h.to - h.at, min: 0.05, label: `${y.name}${h.hand === 'R' ? ' (rechts)' : h.hand === 'L' ? ' (links)' : ''}`, color: COLOR.hold, fadeIn: h.fade }] : []))); out.push(...partRows(x, parent, flipped, n)); if (hands.length || empty) out.push({ id: `pg/${x.id}`, parent, label: 'In der Hand', icon: 'cube', color: COLOR.hold, add: 'Gegenstand in die Hand geben', items: hands }); return out;
}
/** Schlüssel, die der Film schon mitbringt: je Figur Weg, Drehung und Haltungen, dazu das Licht. Was jemand geändert hat, steht bei seiner Rolle. */
export function filmRows(r: Reel, id: string, scan: FilmScan | null, flipped: ReadonlySet<string>, n: RowNames, cast = 'g/cast', pic = 'g/pic'): TimeRow[] {
  const at = starts(r.cuts), out: TimeRow[] = []; const by = new Map<string, { f: FigScan; c: CutDoc; at: number }[]>(); if (scan) r.cuts.forEach((c, i) => { for (const f of scan.cuts[c.id]?.figs ?? []) { const ref = refOf(r, id, c, f.nr); (by.get(ref) ?? by.set(ref, []).get(ref)!).push({ f, c, at: at[i]! }); } });
  out.push({ id: 'air', parent: pic, label: 'Licht des Schauplatzes', color: COLOR.air, add: 'Licht hier festhalten', items: r.cuts.flatMap((c, i): TimeItem[] => { const own = r.air?.find((a) => at[i]! >= a.at - 1e-3 && at[i]! < a.to - 1e-3), keys = own?.keys ?? scan?.cuts[c.id]?.air ?? []; return keys.map((k, m) => ({ id: `${c.id}#${m}`, t: round(at[i]! + k.t), color: COLOR.air, hint: `Hauptlicht ${dez(k.v[0]!)}, Himmelslicht ${dez(k.v[4]!)}, Belichtung ${dez(k.v[AIR.findIndex((a) => a.id === 'exposure')]!)}` })); }) });
  for (const [ref, all] of [...by].sort((a, b) => a[1][0]!.at - b[1][0]!.at)) {
    const row = `z/${ref}`, l = all.filter((c) => !partRole(r, ref, c.at + c.c.dur / 2)?.way), rest = all.filter((c) => { const x = partRole(r, ref, c.at + c.c.dur / 2); return !x?.poses?.some((d) => d.base); }); if (!l.length && !rest.length) continue; const { f } = all[0]!, few = by.size <= 2; out.push({ id: row, parent: cast, label: f.name || n.figure(f.figure), icon: 'person', color: COLOR.film, note: 'aus dem Film', open: flipped.has(row) !== few });
    const keys = (c: { c: CutDoc; at: number }, k: readonly { t: number }[], what: string, shape: 'diamond' | 'round'): TimeItem[] => k.map((q, i) => ({ id: `${c.c.id}#${i}`, t: round(c.at + q.t), color: COLOR.film, shape, hint: what }));
    out.push({ id: `${row}/pos`, parent: row, label: 'Weg', color: COLOR.way, items: l.flatMap((c) => keys(c, c.f.pos, 'Ort auf dem Weg', 'round')) }, { id: `${row}/rot`, parent: row, label: 'Drehung', color: COLOR.way, items: l.flatMap((c) => keys(c, c.f.rot, 'Blickrichtung', 'round')) }, { id: `${row}/pose`, parent: row, label: 'Haltungen', color: COLOR.pose, items: rest.flatMap((c) => keys(c, c.f.tracks[0]?.keys ?? [], 'Haltung', 'diamond')) });
  } return out;
}
/** Weg und Drehung einer Figur: eigene Spuren, bei Darstellern des Schauplatzes ihr Weg dort */
export const wayRows = (x: RoleDoc, parent?: string): TimeRow[] => (['pos', 'rot'] as const).map((p) => { const part = x.kind === 'part', keys = (part ? x.way?.keys : x.tracks)?.find((k) => k.prop === p)?.keys ?? []; return { id: `${part ? 'pw' : 'k'}/${x.id}/${p}`, parent, label: p === 'pos' ? 'Weg' : 'Drehung', icon: p === 'pos' ? 'move' : 'rotate', color: COLOR.way, add: 'Schlüssel setzen', items: keys.map((k, i): TimeItem => ({ id: String(i), t: k.t, color: part ? COLOR.film : COLOR.way, shape: k.e === 'step' ? 'square' : 'round', hint: k.v.map(dez).join(' · ') })) }; });
/** Setzt Ort oder Drehung an einer Stelle des Wegs */
export function setWayAt(x: RoleDoc, prop: 'pos' | 'rot', t: number, v: readonly number[]): void { const k = x.way?.keys.find((q) => q.prop === prop); if (!k) return; /* Wer stehen bleibt, steht danach überall woanders; wer geht, bekommt hier einen Schlüssel */ if (k.keys.length === 1) { k.keys[0]!.v = v.map(round); return; } k.keys = insertKey(k.keys, t); k.keys.find((q) => same(q.t, t))!.v = v.map(round); }

// ---- Zeilen ansprechen: dieselben Handgriffe wie im großen Film
/** Gehört diese Zeile hierher? */ export const mine = (row: string) => /^(p|pp|pb|pf|pg|ph|pw|pt|z)\/|^air$/.test(row);
const roleId = (row: string) => row.split('/')[1]!;
/** Rolle hinter einer Zeile dieses Teils */ export const roleOfRow = (r: Reel, row: string): RoleDoc | undefined => (/^(p|pp|pb|pf|pg|ph|pw|pt)\//.test(row) ? r.roles.find((x) => x.id === roleId(row)) : undefined);
const cutKey = (id: string): [string, number] => { const i = id.lastIndexOf('#'); return [id.slice(0, i), Number(id.slice(i + 1))]; };
/** Was gerade abgelesen vorliegt, samt Film; der Editor hält es auf dem Stand */ export const known: { film: string; scan: FilmScan | null } = { film: '', scan: null };
/** Verweise auf abgelesene Schlüssel werden zu Schlüsseln einer eigenen Rolle. Der Film sieht danach noch genauso aus. */
export function adoptRefs<T extends Ref>(r: Reel, refs: readonly T[]): T[] {
  return refs.map((x) => {
    if (x.row === 'air') { const [cut] = cutKey(x.id), keys = known.scan?.cuts[cut]?.air; if (keys && r.cuts.some((c) => c.id === cut)) adoptAir(r, keys, cut); return x; }
    if (!x.row.startsWith('z/')) return x; const cutAt = x.row.lastIndexOf('/'), what = x.row.slice(cutAt + 1), ref = x.row.slice(2, /^(pos|rot|pose)$/.test(what) ? cutAt : undefined), [cut, n] = cutKey(x.id.includes('#') ? x.id : `${x.id}#0`), f = known.scan?.cuts[cut]?.figs.find((q) => q.nr === Number(ref.slice(ref.lastIndexOf('|') + 2))); if (!f || !r.cuts.some((c) => c.id === cut)) return x;
    const y = adoptFigure(r, known.film, f, cut, what === 'pose' ? { poses: true } : { way: true }); if (what === 'pose') { const d = y.poses!.find((p) => p.base && f.tracks[0] && p.at <= starts(r.cuts)[r.cuts.findIndex((c) => c.id === cut)]! + 1e-3 && p.to > starts(r.cuts)[r.cuts.findIndex((c) => c.id === cut)]! + 1e-3)!; return { ...x, row: `p/${y.id}`, id: keyId(d, f.tracks[0]!.keys[n]!.t) }; } if (what === 'pos' || what === 'rot') return { ...x, row: `pw/${y.id}/${what}`, id: String(n) }; return { ...x, row: `r/${y.id}`, id: 'span' };
  });
}
interface Spot { t: number; dur?: number; x: unknown }
export function find(r: Reel, ref: Ref): Spot | null {
  if (ref.row === 'air' || ref.row.startsWith('z/')) { const cutAt = ref.row.lastIndexOf('/'), what = ref.row.slice(cutAt + 1), [cut, n] = cutKey(ref.id), i = r.cuts.findIndex((c) => c.id === cut); if (i < 0) return null; const at = starts(r.cuts)[i]!; if (ref.row === 'air') { const own = r.air?.find((a) => at >= a.at - 1e-3 && at < a.to - 1e-3), k = (own?.keys ?? known.scan?.cuts[cut]?.air ?? [])[n]; return k ? { t: round(at + k.t), x: k } : null; } const row = ref.row.slice(2, cutAt), f = known.scan?.cuts[cut]?.figs.find((q) => q.nr === Number(row.slice(row.lastIndexOf('|') + 2))), k = what === 'pos' ? f?.pos[n] : what === 'rot' ? f?.rot[n] : f?.tracks[0]?.keys[n]; return k ? { t: round(at + k.t), x: k } : null; }
  const x = roleOfRow(r, ref.row); if (!x) return null; if (ref.row.startsWith('pt/')) { const k = partTrack(x, ref.row)?.keys.find((q) => String(q.t) === ref.id); return k ? { t: k.t, x: k } : null; } if (ref.row.startsWith('pf/')) { const k = x.face?.[Number(ref.id)]; return k ? { t: k.t, x: k } : null; } if (ref.row.startsWith('pb/')) { const d = x.poses?.find((q) => q.id === ref.id); return d ? { t: d.at, dur: d.to - d.at, x: d } : null; }
  if (ref.row.startsWith('pw/')) { const k = wayKeys(x, ref.row)?.keys[Number(ref.id)]; return k ? { t: k.t, x: k } : null; } if (ref.row.startsWith('ph/')) { const h = x.holds?.[Number(ref.id)]; return h ? { t: h.at, dur: h.to - h.at, x: h } : null; } if (ref.row.startsWith('pg/')) { const [id, i] = cutKey(ref.id), h = r.roles.find((q) => q.id === id)?.holds?.[i]; return h ? { t: h.at, dur: h.to - h.at, x: h } : null; }
  const [id, t] = unkey(ref.id), d = x.poses?.find((q) => q.id === id), b = d && bonesOf(d, ref.row); return d && poseTimes(d, b).some((y) => same(y, t)) ? { t: round(d.at + t), x: d } : null;
}
/** Spur hinter einer Zeile „Weg“ oder „Drehung“ */ const wayKeys = (x: RoleDoc, row: string) => x.way?.keys.find((k) => k.prop === row.split('/')[2]);
const bonesOf = (d: PoseDoc, row: string) => (row.startsWith('pp/') ? limbBones(d, row.split('/')[2]!) : undefined);
/** Abschnitt und Zeiten hinter gewählten Haltungen */
export function posesOf(r: Reel, refs: readonly Ref[]): { role: RoleDoc; block: PoseDoc; times: number[]; bones?: ReadonlySet<string> }[] { const out = new Map<string, { role: RoleDoc; block: PoseDoc; times: number[]; bones?: Set<string> }>(); for (const x of refs) { if (!/^pp?\//.test(x.row)) continue; const role = roleOfRow(r, x.row), [id, t] = unkey(x.id), block = role?.poses?.find((d) => d.id === id); if (!role || !block) continue; const k = `${id}|${x.row}`, had = out.get(k); if (had) had.times.push(t); else out.set(k, { role, block, times: [t], ...(x.row.startsWith('pp/') ? { bones: limbBones(block, x.row.split('/')[2]!) } : {}) }); } return [...out.values()]; }
export function moveRows(r: Reel, items: readonly Placed[]): Ref[] {
  const out: Ref[] = [], groups = new Map<string, Placed[]>(); for (const i of items) { const k = /^pp?\//.test(i.row) ? `${i.row}|${unkey(i.id)[0]}` : i.row; groups.set(k, [...(groups.get(k) ?? []), i]); }
  for (const l of groups.values()) {
    const { row } = l[0]!; if (row === 'air') { for (const i of l) { const [cut] = cutKey(i.id), n = r.cuts.findIndex((c) => c.id === cut), at = starts(r.cuts)[n]!, d = r.air?.find((a) => at >= a.at - 1e-3 && at < a.to - 1e-3), k = d?.keys[cutKey(i.id)[1]]; if (!d || !k) continue; k.t = round(Math.min(d.to - d.at, Math.max(0, i.t - d.at))); const it = k; d.keys = d.keys.filter((q) => q === it || !same(q.t, it.t)).sort((a, b) => a.t - b.t); out.push({ row, id: `${cut}#${d.keys.indexOf(it)}` }); } continue; }
    const x = roleOfRow(r, row); if (!x) continue;
    if (/^pp?\//.test(row)) { const [id] = unkey(l[0]!.id), d = x.poses?.find((q) => q.id === id); if (!d) continue; const room = free(x, roomAt(r, x, d.at + 1e-3), (d.at + d.to) / 2, kindOf(d), d), moves = l.map((i) => ({ from: unkey(i.id)[1], to: round(i.t - d.at) })), was = d.at; movePoses(d, moves, room, bonesOf(d, row)); for (const m of moves) out.push({ row, id: keyId(d, round(Math.min(room.to - was, Math.max(room.from - was, m.to)) + was - d.at)) }); continue; }
    if (row.startsWith('pt/')) { const t = partTrack(x, row); if (t) out.push(...PM.moveKeys([t], l.map((i) => ({ ...i, row: PM.rowId(t.part) })), clampT).map((q) => ({ row, id: q.id }))); continue; }
    if (row.startsWith('pw/')) { const k = wayKeys(x, row), got = l.flatMap((i) => { const q = k?.keys[Number(i.id)]; return q ? [{ q, t: round(Math.min(x.to, Math.max(x.at, i.t))) }] : []; }); if (!k) continue; for (const g of got) g.q.t = g.t; k.keys = k.keys.filter((q) => got.some((g) => g.q === q) || !got.some((g) => same(g.t, q.t))).sort((a, b) => a.t - b.t); for (const g of got) out.push({ row, id: String(k.keys.indexOf(g.q)) }); continue; }
    if (row.startsWith('pf/')) { const got = l.flatMap((i) => { const k = x.face?.[Number(i.id)]; return k ? [{ k, t: clampT(i.t) }] : []; }); for (const g of got) g.k.t = g.t; x.face!.sort((a, b) => a.t - b.t); for (const g of got) out.push({ row, id: String(x.face!.indexOf(g.k)) }); continue; }
    if (row.startsWith('pb/')) { for (const i of l) { const d = x.poses?.find((q) => q.id === i.id); if (!d) continue; const room = free(x, { from: x.at, to: x.to }, (d.at + d.to) / 2, kindOf(d), d), dur = i.dur ?? d.to - d.at, whole = Math.abs(dur - (d.to - d.at)) < 1e-4; if (whole) { const at = round(Math.min(room.to - dur, Math.max(room.from, i.t))); d.at = at; d.to = round(at + dur); } else { const to = round(Math.min(room.to, i.t + dur)); if (Math.abs(i.t - d.at) > 1e-4) moveStart(d, round(Math.max(room.from, i.t))); d.to = Math.max(d.at + 0.1, to); limit(d, 'fadeIn', round((d.to - d.at) / 2)); limit(d, 'fadeOut', round((d.to - d.at) / 2)); } out.push({ row, id: d.id }); } x.poses!.sort((a, b) => a.at - b.at); continue; }
    const got = l.flatMap((i) => { const [id, n] = row.startsWith('pg/') ? cutKey(i.id) : [x.id, Number(i.id)], y = r.roles.find((q) => q.id === id), h = y?.holds?.[n]; if (!y || !h) return []; const d = i.dur ?? h.to - h.at; h.at = clampT(i.t); h.to = round(h.at + d); return [{ y, h }]; }); for (const g of got) { g.y.holds!.sort((a, b) => a.at - b.at); g.y.holds!.forEach((h, i, all) => { const next = all[i + 1]; if (next && h.to > next.at) h.to = Math.max(h.at + 0.05, next.at); }); } for (const g of got) out.push({ row, id: row.startsWith('pg/') ? `${g.y.id}#${g.y.holds!.indexOf(g.h)}` : String(g.y.holds!.indexOf(g.h)) });
  } return out;
}
export function removeRows(r: Reel, refs: readonly Ref[]): void {
  for (const g of posesOf(r, refs)) { for (const t of g.times) dropPose(g.block, t, g.bones); }
  const drop = new Set<unknown>(); for (const x of refs) { if (/^pp?\//.test(x.row)) continue; const f = find(r, x); if (f) drop.add(f.x); } for (const x of r.roles) { if (x.poses) x.poses = x.poses.filter((d) => !drop.has(d)); if (x.face) x.face = x.face.filter((k) => !drop.has(k)); for (const t of x.parts ?? []) t.keys = t.keys.filter((k) => !drop.has(k)); if (x.holds) x.holds = x.holds.filter((h) => !drop.has(h)); for (const k of x.way?.keys ?? []) { k.keys = k.keys.filter((q) => !drop.has(q)); if (!k.keys.length) k.keys = structuredClone(x.way!.base.find((b) => b.prop === k.prop)!.keys); } tidyPoses(x); }
  for (const d of r.air ?? []) { d.keys = d.keys.filter((k) => !drop.has(k)); if (!d.keys.length) d.keys = structuredClone(d.base); } if (r.air) { r.air = r.air.filter((d) => JSON.stringify(d.keys) !== JSON.stringify(d.base)); if (!r.air.length) delete r.air; }
}
/** Was eine Zeile in die Zwischenablage gibt */
export function copyRow(r: Reel, ref: Ref): unknown { const f = find(r, ref); if (!f) return null; if (/^pp?\//.test(ref.row)) { const x = roleOfRow(r, ref.row)!, d = f.x as PoseDoc; return { pose: copyPoses(d, [unkey(ref.id)[1]], d.tracks.some((t) => /^front/.test(t.bone)), bonesOf(d, ref.row)), from: x.id }; } if (ref.row.startsWith('pb/')) { const d = f.x as PoseDoc; return { block: structuredClone(d) }; } return structuredClone(f.x); }
/** Fügt eine kopierte Zeile bei `t` ein; `to` = die Figur, die es bekommt. Liefert den neuen Verweis. */
export function pasteRow(r: Reel, row: string, body: unknown, t: number, to: RoleDoc | undefined, id: () => string): Ref | null {
  const x = to ?? roleOfRow(r, row); if (row === 'air') { const c = cutOf(r, t), keys = c && known.scan?.cuts[c.cut.id]?.air; if (!c) return null; const d = r.air?.find((a) => t >= a.at && t < a.to) ?? (keys ? adoptAir(r, keys, c.cut.id) : null); if (!d) return null; const k = { ...(structuredClone(body) as Key), t: round(t - d.at) }; d.keys = [...d.keys.filter((q) => !same(q.t, k.t)), k].sort((a, b) => a.t - b.t); return { row, id: `${c.cut.id}#${d.keys.indexOf(k)}` }; } if (!x || x.kind === 'prop' || x.kind === 'lamp') return null;
  if (/^pp?\//.test(row)) { const c = (body as { pose: PoseClip }).pose, got = pastePoses(r, x, c, t, new Set(c.poses.flatMap((p) => p.bones.map((b) => b.bone))), id); return got ? { row: `p/${x.id}`, id: keyId(got.block, got.times[0]!) } : null; }
  if (row.startsWith('pb/')) { const d = structuredClone((body as { block: PoseDoc }).block), dur = d.to - d.at, room = free(x, { from: x.at, to: x.to }, t, kindOf(d)); d.id = id(); d.at = round(t); d.to = round(Math.min(room.to, t + dur)); if (d.to - d.at < 0.1 || blockOf(x, t, kindOf(d))) return null; x.poses = [...(x.poses ?? []), d].sort((a, b) => a.at - b.at); return { row: `pb/${x.id}`, id: d.id }; }
  if (row.startsWith('pt/')) { const part = row.split('/')[2]!, l = (x.parts ??= []); let q = l.find((y) => y.part === part); if (!q) l.push((q = { part, keys: [] })); PM.put(q, { ...(structuredClone(body) as PartKey), t: round(t) }, EPS); return { row: `pt/${x.id}/${part}`, id: String(q.keys.find((k) => same(k.t, t))!.t) }; }
  if (row.startsWith('pw/')) { if (!x.way) return null; const p = row.split('/')[2] as 'pos' | 'rot'; setWayAt(x, p, t, (body as Key).v); const k = x.way.keys.find((q) => q.prop === p)!; return { row: `pw/${x.id}/${p}`, id: String(k.keys.findIndex((q) => same(q.t, t))) }; }
  if (row.startsWith('pf/')) { const k = body as FaceKey, i = setFace(x, t, (q) => { Object.assign(q, structuredClone(k), { t: q.t }); }); return { row: `pf/${x.id}`, id: String(i) }; } return null;
}
