/** Rechnung zwischen der Lage eines Teils in seiner Gruppe und seiner Lage auf der Bühne. Ohne Bild, damit sie sich prüfen lässt. */
import type { Transform } from '../../core/scene';
import type { Lay, ObjectDoc, PartDoc, V3 } from '../../../pack/shape/objects';

type M = number[]; const RAD = Math.PI / 180;
/** Drehung YXZ in Grad, zeilenweise 3 × 3; dieselbe wie im Spiel (pack/view/objects/mesh) */
export function turn([x, y, z]: V3): M { const a = Math.cos(x * RAD), b = Math.sin(x * RAD), c = Math.cos(y * RAD), d = Math.sin(y * RAD), e = Math.cos(z * RAD), f = Math.sin(z * RAD); return [c * e + d * f * b, d * e * b - c * f, a * d, a * f, a * e, -b, c * f * b - d * e, d * f + c * e * b, a * c]; }
const mul = (a: M, b: M): M => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3]! * b[j]! + a[i * 3 + 1]! * b[3 + j]! + a[i * 3 + 2]! * b[6 + j]!)), flip = (a: M): M => [a[0]!, a[3]!, a[6]!, a[1]!, a[4]!, a[7]!, a[2]!, a[5]!, a[8]!], on = (m: M, v: V3): V3 => [m[0]! * v[0] + m[1]! * v[1] + m[2]! * v[2], m[3]! * v[0] + m[4]! * v[1] + m[5]! * v[2], m[6]! * v[0] + m[7]! * v[1] + m[8]! * v[2]];
const tidy = (v: number, k = 1e5) => Math.round(v * k) / k || 0, round = (v: V3, k = 1e5): V3 => v.map((x) => tidy(x, k)) as V3;
/** Winkel zu einer Drehung */ export function angles(m: M): V3 { const s = Math.max(-1, Math.min(1, -m[5]!)); return round([Math.asin(s) / RAD, ...(Math.abs(s) > 0.99999 ? [Math.atan2(-m[6]!, m[0]!) / RAD, 0] : [Math.atan2(m[2]!, m[8]!) / RAD, Math.atan2(m[3]!, m[4]!) / RAD])] as V3, 1e4); }
interface Frame { at: V3; r: M; s: V3 }
const mirror = (s: V3, f = ''): V3 => [f.includes('x') ? -s[0] : s[0], f.includes('y') ? -s[1] : s[1], f.includes('z') ? -s[2] : s[2]];
/** Rahmen der Gruppen über einem Teil, von außen nach innen */
export function frames(d: Pick<ObjectDoc, 'parts'>, id: string): Lay[] { const out: Lay[] = [], seen = new Set<string>(); for (let u = d.parts[id]?.up; u && d.parts[u] && !seen.has(u); u = d.parts[u]!.up) { seen.add(u); const p = d.parts[u]!; out.unshift({ ...p, size: mirror(p.size, p.flip) }); } return out; }
const push = (f: Lay, p: V3): V3 => { const q = on(turn(f.rot), [(p[0] - f.pin[0]) * f.size[0], (p[1] - f.pin[1]) * f.size[1], (p[2] - f.pin[2]) * f.size[2]]); return [f.at[0] + q[0], f.at[1] + q[1], f.at[2] + q[2]]; }, pull = (f: Lay, p: V3): V3 => { const q = on(flip(turn(f.rot)), [p[0] - f.at[0], p[1] - f.at[1], p[2] - f.at[2]]); return [q[0] / f.size[0] + f.pin[0], q[1] / f.size[1] + f.pin[1], q[2] / f.size[2] + f.pin[2]]; };
const sum = (l: readonly Lay[]): Frame => l.reduce<Frame>((a, f) => ({ at: a.at, r: mul(a.r, turn(f.rot)), s: [a.s[0] * Math.abs(f.size[0]), a.s[1] * Math.abs(f.size[1]), a.s[2] * Math.abs(f.size[2])] }), { at: [0, 0, 0], r: turn([0, 0, 0]), s: [1, 1, 1] });
const vec = ([x, y, z]: V3) => ({ x, y, z }), arr = (v: { x: number; y: number; z: number }): V3 => [v.x, v.y, v.z];
/** Lage eines Teils auf der Bühne, für Anfasser und Felder; der Ort ist sein Drehpunkt */
export function stageLay(d: Pick<ObjectDoc, 'parts'>, id: string): Transform { const p = d.parts[id]!, l = frames(d, id), f = sum(l), at = l.reduceRight<V3>((q, g) => push(g, q), p.at); return { position: vec(round(at)), rotation: vec(l.length ? angles(mul(f.r, turn(p.rot))) : p.rot), scale: vec(round(p.size.map((s, k) => s * f.s[k]!) as V3)) }; }
/** Umkehrung: Lage in der Gruppe zu einer gewünschten Lage auf der Bühne */
export function partLay(d: Pick<ObjectDoc, 'parts'>, id: string, t: Transform): Pick<PartDoc, 'at' | 'rot' | 'size'> { const l = frames(d, id), f = sum(l), at = l.reduce<V3>((q, g) => pull(g, q), arr(t.position)); return { at: round(at), rot: l.length ? angles(mul(flip(f.r), turn(arr(t.rotation)))) : round(arr(t.rotation), 1e4), size: round(arr(t.scale).map((s, k) => s / f.s[k]!) as V3) }; }
/** Punkt der Bühne in den Maßen des Teils und zurück */
export const toPart = (d: Pick<ObjectDoc, 'parts'>, id: string, q: V3): V3 => { const p = d.parts[id]!; return pull({ ...p, size: mirror(p.size, p.flip) }, frames(d, id).reduce<V3>((v, g) => pull(g, v), q)); };
export const toStage = (d: Pick<ObjectDoc, 'parts'>, id: string, q: V3): V3 => { const p = d.parts[id]!; return frames(d, id).reduceRight<V3>((v, g) => push(g, v), push({ ...p, size: mirror(p.size, p.flip) }, q)); };
/** Setzt den Drehpunkt um, ohne dass sich etwas bewegt */
export function movePin(p: PartDoc, pin: V3): void { p.at = round(push({ ...p, size: mirror(p.size, p.flip) }, pin)); p.pin = round(pin); }
/** Drehung der Bühne in die Richtung des Teils umgerechnet, für Punkte und Flächen */
export function innerTurn(d: Pick<ObjectDoc, 'parts'>, id: string, rot: V3): V3 { const r = mul(sum(frames(d, id)).r, turn(d.parts[id]!.rot)); return angles(mul(flip(r), mul(turn(rot), r))); }
/** Hängt ein Teil in eine andere Gruppe; auf der Bühne bleibt es stehen */
export function rehang(d: Pick<ObjectDoc, 'parts'>, id: string, up: string | null): void { const t = stageLay(d, id), p = d.parts[id]!; if (up) p.up = up; else delete p.up; Object.assign(p, partLay(d, id, t)); }
/** Alles, was unter einer Gruppe hängt, samt ihr selbst */
export function family(d: Pick<ObjectDoc, 'parts' | 'order'>, ids: readonly string[]): string[] { const out = new Set(ids.filter((i) => d.parts[i])); for (let more = true; more; ) { more = false; for (const k of d.order) if (!out.has(k) && d.parts[k]!.up && out.has(d.parts[k]!.up!)) { out.add(k); more = true; } } return d.order.filter((k) => out.has(k)); }
/** Nur die obersten einer Auswahl: Was über seine Gruppe mitgeht, zählt nicht doppelt */
export const tops = (d: Pick<ObjectDoc, 'parts'>, ids: readonly string[]): string[] => ids.filter((i) => { for (let u = d.parts[i]?.up; u; u = d.parts[u]?.up) if (ids.includes(u)) return false; return !!d.parts[i]; });
