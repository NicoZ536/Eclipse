export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Bildratenunabhängige Annäherung: `rate` ~ Geschwindigkeit pro Sekunde. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const smoothstep = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
export const dist2 = (ax: number, az: number, bx: number, bz: number) => (ax - bx) ** 2 + (az - bz) ** 2;
/** Winkel in (-PI, PI] */
export const wrapAngle = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
/** Richtung von a nach b; Vorwärts = (sin f, cos f), passend zu rotation.y in Three.js bei Modellen mit Blick nach +Z. */
export const angleTo = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az);
export const angleDiff = (from: number, to: number) => wrapAngle(to - from);
export const lerpAngle = (a: number, b: number, t: number) => a + angleDiff(a, b) * t;
export const turnTowards = (a: number, b: number, max: number) => a + clamp(angleDiff(a, b), -max, max);
