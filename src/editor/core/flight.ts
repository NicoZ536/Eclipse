/** Rechnung der freien Kamera, ohne Bild und ohne Spiel. Jedes Bild des Editors bewegt sich hiermit gleich; wer eine eigene Leinwand hat, nimmt dieselben Funktionen. */
export interface Point { x: number; y: number; z: number }
export interface Pose extends Point { /** Gierwinkel */ yaw: number; /** Neigung, positiv = nach unten */ pitch: number; fov: number }
/** Achsen der Kamera im Raum: rechts, hoch, nach vorn */
export interface Basis { r: Point; u: Point; f: Point }

const RAD = Math.PI / 180;
/** steiler blickt die freie Kamera nie, sonst kippte das Bild */ export const LIMIT = Math.PI / 2 - 0.02;
/** Bildwinkel für „ohne Tiefe“: So weit weg und so eng, dass Parallelen parallel bleiben. Kleiner ginge nicht als Kamerapunkt in einen Film. */ export const FLAT_FOV = 4;
/** gewöhnlicher Bildwinkel */ export const WIDE_FOV = 35;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Point, b: Point): Point => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
/** kürzester Winkel von `a` nach `b` */ export const turnTo = (a: number, b: number) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export const isFlat = (p: Pose) => p.fov < 6;
/** Halbe Bildhöhe je Meter Abstand */ export const spread = (fov: number) => Math.tan((fov * RAD) / 2);

export function basis(yaw: number, pitch: number): Basis {
  const c = Math.cos(pitch), s = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
  return { r: { x: -cy, y: 0, z: sy }, u: { x: sy * s, y: c, z: cy * s }, f: { x: sy * c, y: -s, z: cy * c } };
}
/** Verschiebt längs der eigenen Achsen, in Metern */
export function shift<P extends Pose>(p: P, right: number, up: number, ahead: number): P { const { r, u, f } = basis(p.yaw, p.pitch); return { ...p, x: p.x + r.x * right + u.x * up + f.x * ahead, y: p.y + r.y * right + u.y * up + f.y * ahead, z: p.z + r.z * right + u.z * up + f.z * ahead }; }
export function look<P extends Pose>(p: P, dyaw: number, dpitch: number): P { return { ...p, yaw: p.yaw + dyaw, pitch: clamp(p.pitch + dpitch, -LIMIT, LIMIT) }; }
/** Kreist um eine Stelle. Sie behält ihren Platz im Bild, auch wenn sie nicht in der Mitte steht: Nichts springt. */
export function orbit<P extends Pose>(p: P, c: Point, dyaw: number, dpitch: number): P {
  const a = basis(p.yaw, p.pitch), d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, r = dot(d, a.r), u = dot(d, a.u), f = dot(d, a.f), q = look(p, dyaw, dpitch), b = basis(q.yaw, q.pitch);
  return { ...q, x: c.x - b.r.x * r - b.u.x * u - b.f.x * f, y: c.y - b.r.y * r - b.u.y * u - b.f.y * f, z: c.z - b.r.z * r - b.u.z * u - b.f.z * f };
}
/** Heran (`k` < 1) oder zurück. Die Stelle `at` bleibt genau unter der Maus. `least` ist der kleinste Abstand zu ihr. */
export function zoom<P extends Pose>(p: P, at: Point, k: number, least = 0.05): P {
  const dx = at.x - p.x, dy = at.y - p.y, dz = at.z - p.z, d = Math.hypot(dx, dy, dz); if (d < 1e-6) return p;
  const want = Math.max(k < 1 ? Math.min(d, least) : 0, d * k), m = 1 - want / d; return { ...p, x: p.x + dx * m, y: p.y + dy * m, z: p.z + dz * m };
}
/** Stellt eine Kugel ganz ins Bild, ohne die Blickrichtung zu ändern */
export function framed<P extends Pose>(p: P, c: Point, radius: number, aspect = 1, least = 0.4): P { const { f } = basis(p.yaw, p.pitch), d = Math.max(least, radius / spread(p.fov) / Math.min(1, aspect)); return { ...p, x: c.x - f.x * d, y: c.y - f.y * d, z: c.z - f.z * d }; }
/** Wechselt den Bildwinkel. Was im Abstand `far` liegt, bleibt gleich groß. */
export function lens<P extends Pose>(p: P, far: number, fov: number): P { const d = far * (spread(p.fov) / spread(fov)); return { ...shift(p, 0, 0, far - d), fov }; }
/** Zwischenstand auf dem Weg von `a` nach `b`: dreht um das Gezeigte, statt quer durch den Raum zu fahren. `da`, `db` = Abstand des Gezeigten */
export function between(a: Pose, b: Pose, da: number, db: number, k: number): Pose {
  if (k <= 0) return { ...a }; if (k >= 1) return { ...b }; const e = k * k * (3 - 2 * k), m = (x: number, y: number) => x + (y - x) * e, fa = basis(a.yaw, a.pitch).f, fb = basis(b.yaw, b.pitch).f;
  const yaw = a.yaw + turnTo(a.yaw, b.yaw) * e, pitch = m(a.pitch, b.pitch), /* gleich große Schritte im Bild, auch beim Wechsel zu „ohne Tiefe“ */ sa = da * spread(a.fov), sb = db * spread(b.fov), size = Math.exp(m(Math.log(sa), Math.log(sb))), fov = Math.exp(m(Math.log(a.fov), Math.log(b.fov))), d = size / spread(fov), f = basis(yaw, pitch).f;
  return { yaw, pitch, fov, x: m(a.x + fa.x * da, b.x + fb.x * db) - f.x * d, y: m(a.y + fa.y * da, b.y + fb.y * db) - f.y * d, z: m(a.z + fa.z * da, b.z + fb.z * db) - f.z * d };
}
export const samePose = (a: Pose, b: Pose) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-3 && Math.abs(turnTo(a.yaw, b.yaw)) < 1e-3 && Math.abs(a.pitch - b.pitch) < 1e-3 && Math.abs(a.fov - b.fov) < 1e-3;

/** Fertige Blickrichtungen. „Vorn“ sieht einer Figur ins Gesicht, „Rechts“ zeigt, was im Bild von vorn rechts liegt. */
export const SIDES = { front: { yaw: Math.PI, pitch: 0 }, back: { yaw: 0, pitch: 0 }, left: { yaw: Math.PI / 2, pitch: 0 }, right: { yaw: -Math.PI / 2, pitch: 0 }, top: { yaw: Math.PI, pitch: LIMIT }, bottom: { yaw: Math.PI, pitch: -LIMIT } } as const;
export type Side = keyof typeof SIDES;
/** Blick von einer Seite auf eine Stelle, im selben Abstand */
export function sided<P extends Pose>(p: P, c: Point, far: number, side: Side): P { const s = SIDES[side], q = { ...p, yaw: p.yaw + turnTo(p.yaw, s.yaw), pitch: s.pitch }, { f } = basis(q.yaw, q.pitch); return { ...q, x: c.x - f.x * far, y: c.y - f.y * far, z: c.z - f.z * far }; }

/** Mausweg jenseits der Schwelle, ab der aus einem Klick ein Zug wird; `null` = noch ein Klick */
export function beyond(dx: number, dy: number, slack: number): [number, number] | null { const way = Math.hypot(dx, dy); if (way < slack || !way) return null; const k = (way - slack) / way; return [dx * k, dy * k]; }
