/** Anordnung der Touch-Bedienung in Bildschirmpixeln. Reine Rechnung, damit jede Größe prüfbar bleibt. */
export type TouchId = 'attack' | 'dodge' | 'a1' | 'a2' | 'a3' | 'a4' | 'guard' | 'ult' | 'potion' | 'special';
export const TOUCH_IDS: readonly TouchId[] = ['attack', 'dodge', 'a1', 'a2', 'a3', 'a4', 'guard', 'ult', 'potion', 'special'];
export interface Spot { x: number; y: number; r: number }
export interface Box { x: number; y: number; w: number; h: number }
export interface TouchLayout {
  scale: number; buttons: Record<TouchId, Spot>; /** Ruhelage des Joysticks */ stick: Spot; /** hier darf der Daumen landen */ stickZone: Box; /** umschließt alle Tasten */ cluster: Box;
  /** Aktionsschild: Anker an der Unterkante, zur Tastengruppe hin ausgerichtet */ pill: { x: number; y: number; w: number; side: 'left' | 'right' };
}
export interface LayoutInput { w: number; h: number; safe: { l: number; r: number; t: number; b: number }; scale: number; offsetX: number; offsetY: number; mirrored: boolean }

/** Winkel in Grad gegen den Uhrzeigersinn, 180° = zur Bildmitte; `d` Abstand zum Mittelpunkt der Angriffstaste. */
type Polar = { a: number; d: number; r: number };
interface Plan { right: number; bottom: number; attack: number; spots: Record<Exclude<TouchId, 'attack'>, Polar>; width: number; height: number }
const LAND: Plan = {
  right: 92, bottom: 84, attack: 40, width: 288, height: 278,
  spots: { dodge: { a: 200, d: 106, r: 29 }, a1: { a: 164, d: 104, r: 26 }, a2: { a: 130, d: 104, r: 26 }, a3: { a: 96, d: 104, r: 26 }, a4: { a: 62, d: 104, r: 26 }, guard: { a: 178, d: 170, r: 25 }, ult: { a: 148, d: 170, r: 31 }, potion: { a: 121, d: 168, r: 23 }, special: { a: 97, d: 168, r: 23 } },
};
/** Hochformat: schmal, dafür steigt der Fächer weiter nach oben. */
const PORT: Plan = {
  right: 74, bottom: 92, attack: 38, width: 238, height: 344,
  spots: { dodge: { a: 188, d: 100, r: 28 }, a1: { a: 152, d: 100, r: 25 }, a2: { a: 116, d: 100, r: 25 }, a3: { a: 80, d: 100, r: 25 }, a4: { a: 80, d: 164, r: 25 }, guard: { a: 151, d: 164, r: 25 }, ult: { a: 127, d: 164, r: 31 }, potion: { a: 102, d: 166, r: 23 }, special: { a: 84, d: 226, r: 23 } },
};
const STICK_R = 54;

export function touchLayout(i: LayoutInput): TouchLayout {
  const port = i.h > i.w, p = port ? PORT : LAND, iw = i.w - i.safe.l - i.safe.r, ih = i.h - i.safe.t - i.safe.b;
  // Die Gruppe wächst mit dem Gerät; Grenzen sorgen dafür, dass Joystick und Kopfzeile frei bleiben.
  const auto = Math.min(1.3, Math.max(0.94, port ? iw / 390 : Math.min(ih / 390, iw / 760))), fit = Math.min((iw * (port ? 0.66 : 0.52)) / p.width, (ih - (port ? 120 : 64)) / p.height);
  const s = Math.max(0.72, Math.min(fit, auto * Math.min(1.5, Math.max(0.7, i.scale)))), W = p.width * s, H = p.height * s;
  const ox = Math.max(0, Math.min(i.offsetX, iw * 0.56 - W)), oy = Math.max(0, Math.min(i.offsetY, ih - H - 8));
  const cx = i.w - i.safe.r - p.right * s - ox, cy = i.h - i.safe.b - p.bottom * s - oy, flip = (x: number) => (i.mirrored ? i.w - x + (i.safe.l - i.safe.r) : x);
  const buttons = { attack: { x: flip(cx), y: cy, r: p.attack * s } } as Record<TouchId, Spot>;
  for (const id of TOUCH_IDS) if (id !== 'attack') { const q = p.spots[id], a = (q.a * Math.PI) / 180; buttons[id] = { x: flip(cx + Math.cos(a) * q.d * s), y: cy - Math.sin(a) * q.d * s, r: q.r * s }; }
  let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0; for (const b of Object.values(buttons)) { x0 = Math.min(x0, b.x - b.r); y0 = Math.min(y0, b.y - b.r); x1 = Math.max(x1, b.x + b.r); y1 = Math.max(y1, b.y + b.r); }
  const cluster = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, R = STICK_R * Math.min(1.2, Math.max(0.9, s));
  const sx = i.safe.l + R * (port ? 1.32 : 1.75), stick = { x: flip(sx), y: i.h - i.safe.b - R * (port ? 1.6 : 1.5), r: R };
  const zw = port ? Math.min(i.w * 0.45, i.w - cluster.w - i.safe.r) : i.w * 0.45, zy = port ? i.h * 0.52 : i.h * 0.24, stickZone = { x: i.mirrored ? i.w - zw : 0, y: zy, w: zw, h: i.h - zy };
  // Aktionsschild: im Querformat neben der Gruppe über dem unteren Rand, im Hochformat über der Ultimativen neben dem Trank.
  const { potion, ult } = buttons, gap = 10, inner = port ? (i.mirrored ? potion.x + potion.r : potion.x - potion.r) : i.mirrored ? cluster.x + cluster.w : cluster.x;
  const edge = i.mirrored ? i.w - i.safe.r - gap : i.safe.l + gap, beside = Math.abs(inner - (i.mirrored ? stick.x - R - 14 : stick.x + R + 14)) - gap;
  const near = { x: i.mirrored ? inner + gap : inner - gap, side: i.mirrored ? ('left' as const) : ('right' as const) }, outer = { x: edge, side: i.mirrored ? ('right' as const) : ('left' as const) };
  const pill = port ? { ...near, y: ult.y - ult.r - 16, w: Math.min(280, Math.abs(near.x - edge)) } : beside >= 165 ? { ...near, y: i.h - Math.max(14, i.safe.b), w: Math.min(280, beside) }
    : { ...outer, y: stick.y - R * 1.35, w: Math.min(280, Math.abs(inner - edge) - gap) }; // zu eng: über den Joystick an den Rand
  return { scale: s, buttons, stick, stickZone, cluster, pill };
}
export const inBox = (b: Box, x: number, y: number, pad = 0) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
/** Strecke vom Punkt in Richtung (dx, dy) bis zum Rand des nutzbaren Bildschirms. */
export function roomTowards(x: number, y: number, dx: number, dy: number, w: number, h: number, pad = 8): number {
  let t = Infinity; if (dx > 1e-3) t = Math.min(t, (w - pad - x) / dx); else if (dx < -1e-3) t = Math.min(t, (pad - x) / dx); if (dy > 1e-3) t = Math.min(t, (h - pad - y) / dy); else if (dy < -1e-3) t = Math.min(t, (pad - y) / dy); return Math.max(0, t);
}
