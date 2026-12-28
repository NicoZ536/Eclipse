/**
 * Lebendige Züge für Köpfe aus `visage`: Weiß, Iris, Lid, Wimpern, Lippen und Zähne liegen als dünne Auflagen auf derselben Schädelfläche und hängen an den Mimikknochen aus `faceBones`.
 * Schädel, Nase, Brauen, Falten und Haar bleiben, wie `visage` sie zeichnet. Formangaben wie `liveEye` und `lips` in tools/modelle/gesicht.mjs, aber in Kopfmaßen (1 = Kopfhöhe, Ursprung Schädelbasis).
 * Die Miene kommt aus `tempered` (parts/character.ts).
 */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { blend, headShape, INK, shapeOf, visage, type FaceOpt } from './face';
import { faceBones } from './fineface';

export interface LiveEye {
  /** Augenmitte, halbe Breite, halbe Höhe */ x?: number; y?: number; w: number; h: number; /** hebt (+) den äußeren Winkel */ slant?: number; /** höchster Punkt nach außen (+) oder innen (−) */ peak?: number; /** 2 = rund, 3 = kantig */ round?: number;
  /** 0..0.6: schweres Lid */ droop?: number; /** Tränensack 0..1 */ bag?: number; /** Größe der Iris */ big?: number; /** Dicke der Wimpernkante */ line?: number; /** Wimpern am äußeren Winkel */ lashes?: number; /** äußerer Ring der Iris, sonst abgedunkelt */ rim?: string; lash?: string;
}
export interface LiveMouth {
  /** Mitte und halbe Breite */ x?: number; y?: number; w: number; /** Winkel heben (+) oder senken (−) */ smile?: number; /** linker Winkel gegen den rechten */ skew?: number; /** Fülle der Lippen */ up: number; low: number; /** Amorbogen 0..1 */ bow?: number; lip: string; lipLow: string;
}
type Weights = (string | number)[];
/** Weg des Lidknochens je Kopfhöhe, siehe `setMien` */ const OPEN = 0.11, PI = Math.PI;
const steps = (n: number, a = -1, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), solid = (c: string, glow = 0.3): Paint => ({ c, raw: true, noise: 0, ao: false, glow });

export function livingVisage(s: Sculpt, o: FaceOpt, eye: LiveEye, m: LiveMouth) {
  if (!s.rig.has('x_lid')) faceBones(s.rig);
  visage(s, { ...o, bare: true });
  const H = s.rig.body.head, c = s.rig.at('head'), form = shapeOf(o), shape = headShape(s, form), long = form.long ?? 1;
  /** Tiefe der Schädelfläche vorn bei x, y */
  const front = (x: number, y: number) => {
    const e = Math.asin(Math.max(-0.99, Math.min(0.99, (y - 0.46) / (0.54 * long)))), v = e / PI + 0.5, X = Math.abs(x); let lo = 0, hi = PI / 2;
    for (let i = 0; i < 18; i++) { const a = (lo + hi) / 2, p = shape((a + PI) / (2 * PI), v); if ((p[0] - c[0]) / H < X) lo = a; else hi = a; }
    return (shape(((lo + hi) / 2 + PI) / (2 * PI), v)[2] - c[2]) / H;
  };
  /** Band aus Linien von unten nach oben; `at` nennt je Spalte und Linie x, y und Tiefe, `bind` die Knochenanteile */
  const sheet = (cols: number[], rows: number, at: (u: number, r: number) => V3, paint: Paint | ((u: number, r: number) => Paint), bind: (u: number, r: number) => Weights, flip = false) => s.later(() => {
    const here: Weights[] = [], n = cols.length, skin: Skin = (_x, _y, _z, u, v) => here[Math.round(v * rows) * n + Math.round(u * (n - 1))]!, part = s.begin({ skin, crease: 80, noOcc: true, line: false }), id: number[] = [];
    for (let r = 0; r <= rows; r++) cols.forEach((u, i) => { const [x, y, z] = at(u, r); here.push(bind(u, r)); id.push(s.vert([c[0] + x * H, c[1] + y * H, c[2] + z * H], typeof paint === 'function' ? paint(u, r) : paint, skin, i / (n - 1), r / rows, 1, [i * 0.01, r * 0.01, 0])); }); // Winkel 0: keine Koronakante auf Auge und Lippen
    for (let r = 0; r < rows; r++) for (let i = 0; i + 1 < n; i++) { const a = id[r * n + i]!, b = id[r * n + i + 1]!, e = id[(r + 1) * n + i + 1]!, d = id[(r + 1) * n + i]!; if (flip) s.quad(a, d, e, b); else s.quad(a, b, e, d); } s.end(part);
  });
  const flesh = (col: string): Paint => ({ c: col, noise: 0.05, stipple: true, ao: false, glow: 0.42 });

  const { x: ex = 0.132, y: ey = 0.492, w, h, slant = 0.1, peak = 0.12, round = 2.2, droop = 0, bag = 0.2, big = 1, line = 1, lashes = 0, lash = '#2a1b1c' } = eye, us = steps(s.seg(10, 6)), lidTone = blend(o.tone, o.deep, 0.2);
  const full = (u: number) => (1 - Math.min(1, Math.abs(u)) ** round) * (1 + peak * u), top = (u: number) => full(u) * (1 - droop * 0.8), low = (u: number) => -(1 - Math.min(1, Math.abs(u)) ** 2) * 0.72, fold = (u: number) => full(u) + 0.12 + 0.55 * (1 - Math.min(1, Math.abs(u)) ** 2.5);
  const inner = front(ex - w, ey), outer = front(ex + w, ey), R = h * 1.02 * big;
  /** gewölbter Augapfel zwischen beiden Winkeln, nie hinter der Haut */
  const arch = (u: number, v: number) => { const k = Math.max(-1.1, Math.min(1.1, u)); return inner + ((outer - inner) * (k + 1)) / 2 + 0.034 * Math.max(0, 1 - k * k) - 0.004 * v * v; };
  const proud = Math.max(0, ...us.flatMap((k) => [-0.15, 0, 0.25, 0.5, 0.75, 1].map((t) => { const u = k * 1.05, v = low(u) + t * (full(u) - low(u)); return front(ex + u * w, ey + v * h + slant * u * w) - arch(u, v); }))), ball = (u: number, v: number) => arch(u, v) + proud + 0.003;
  const lidded = (u: number, part = 1): Weights => { const k = Math.min(1, ((top(u) - low(u)) * h * 1.08) / OPEN) * part; return k < 0.01 ? ['head', 1] : k > 0.995 ? ['x_lid', 1] : ['x_lid', k, 'head', 1 - k]; };
  for (const g of [1, -1] as const) {
    const on = (u: number, v: number, up: number): V3 => [g * (ex + u * w), ey + v * h + slant * u * w, ball(u, v) + up], flip = g < 0, still = (): Weights => ['head', 1];
    if (bag) s.fine(() => { // Tränensack: getönte Fläche, darunter ein feiner Strich
      const sag = (u: number) => low(u) - 0.18 - bag * 0.6 * (1 - u * u); sheet(us, 1, (u, r) => on(u * 0.92, r ? low(u) - 0.12 : sag(u), 0.003), flesh(blend(o.tone, o.deep, 0.35)), still, flip);
      sheet(us, 1, (u, r) => on(u * 0.8, sag(u) + (r - 0.5) * 0.13 * (1 - u * u), 0.0055), solid(blend(o.deep, INK.c as string, 0.35), 0.25), still, flip);
    });
    sheet(us, 3, (u, r) => on(u * 1.05, low(u) - 0.16 + (r / 3) * (full(u) + 0.04 - low(u) + 0.16), 0.0015), solid(lash, 0.05), still, flip);
    sheet(us, 3, (u, r) => on(u, low(u) + (r / 3) * (full(u) - low(u)), 0.004), (_u, r) => solid(r === 3 ? '#c8bbaf' : '#ece4d6', 0.27), still, flip);
    // Iris, Pupille und Glanz als Fächer um die Augenmitte
    const disc = (r: number, up: number, col: string, glow: number, n: number, dx = 0, dy = 0.1) => sheet(steps(n, 0, 2 * PI), 1, (a, ring) => { const u = Math.max(-0.97, Math.min(0.97, dx + (ring ? 0 : (Math.cos(a) * r) / w))), v = Math.min(full(u) - 0.02, Math.max(low(u) + 0.02, dy + (ring ? 0 : (Math.sin(a) * r) / h))); return on(u, v, up); }, solid(col, glow), () => ['x_gaze', 1], flip);
    disc(R, 0.0115, eye.rim ?? blend(o.iris, '#1a1220', 0.55), 0.25, s.seg(14, 8)); disc(R * 0.84, 0.013, o.iris, 0.32, s.seg(14, 8)); disc(R * 0.45, 0.0145, '#17110f', 0, s.seg(10, 6)); s.fine(() => { disc(R * 0.23, 0.0165, '#fff8ea', 0.7, 7, 0.15, 0.42); disc(R * 0.1, 0.0165, '#e9dcc0', 0.45, 5, -0.14, -0.2); });
    // Oberlid von der Wimpernkante bis zur Falte: Es schließt überall zugleich, siehe `lidded`
    const fall = [0, 0.3, 0.65, 1], over = [0.0215, 0.0215, 0.021, 0.006]; sheet(us, 3, (u, r) => on(u * (1.04 + 0.04 * fall[r]!), top(u) + fall[r]! * (fold(u) - top(u)), over[r]!), (_u, r) => flesh(r > 2 ? blend(o.tone, o.deep, 0.35) : lidTone), (u, r) => lidded(u, (1 - fall[r]!) ** 0.8), flip);
    sheet(us, 1, (u, r) => on(u * (r ? 1.08 : 1.04), r ? top(u) + 0.07 + line * (0.12 + 0.09 * (u + 1)) * (1 - 0.5 * Math.max(0, -u)) : top(u) - 0.05, 0.0235), solid(lash, 0.05), (u) => lidded(u), flip);
    s.fine(() => { for (let i = 0; i < lashes; i++) { const t = (i + 1) / lashes, u0 = 0.45 + 0.55 * t, l = 0.35 + 0.45 * t; sheet([-1, 1], 1, (e, r) => on(u0 + e * 0.07 * (1 - r) + (r * l * h * (0.5 + 0.7 * t)) / w, top(u0) + 0.1 + r * l * 0.75, 0.0245 + r * 0.008), solid(lash, 0.05), () => lidded(u0), flip); } });
  }

  // Mundfalte dicht auf der Haut; sie weicht dem Lächeln aus
  if (o.age) for (const g of [1, -1] as const) {
    const nw = o.nose?.[1] ?? 1, line0: [number, number][] = [[0.1 * nw + 0.01, 0.3], [0.142, 0.26], [0.15, 0.22], [0.157, 0.18], [0.16, 0.14]];
    s.tube(line0.map(([x, y]): V3 => [c[0] + g * x * H, c[1] + y * H, c[2] + (front(x, y) + 0.002) * H]), (t) => H * 0.0075 * o.age! * Math.sin((t * 0.8 + 0.1) * PI), { ...INK, c: blend(o.deep, INK.c as string, 0.45) }, { skin: g > 0 ? 'x_mouthL' : 'x_mouthR', seg: 4, steps: 7, noOcc: true, line: false });
  }

  // Mund: Höhle, Zähne, Lippen und Fuge gleiten über die Haut. Die Grundfläche fällt senkrecht, damit die Unterlippe beim Sprechen nicht im Kinn verschwindet
  const { x: mx = 0, y: my = 0.196, w: mw, smile = 0, skew = 0, up, low: under, bow = 0.5, lip, lipLow } = m, cols = steps(s.seg(14, 8)), arc = (u: number) => Math.sqrt(Math.max(0, 1 - u * u)), mid = (u: number) => my + smile * u * u + skew * u;
  const curtain = new Map<number, number>(), wall = (x: number) => { const k = Math.round(Math.abs(x) * 500); let z = curtain.get(k); if (z === undefined) { z = Math.max(...steps(9, my - 0.085, my + 0.04).map((y) => front(Math.abs(x), y))); curtain.set(k, z); } return z; };
  const crown = (u: number) => up * arc(u) * (1 - bow * 0.42 * Math.exp(-((u / 0.16) ** 2)) + bow * 0.12 * Math.exp(-(((Math.abs(u) - 0.3) / 0.16) ** 2))), corner = (u: number) => { const k = Math.min(1, Math.max(0, (Math.abs(u) - 0.3) / 0.7)); return k * k * (3 - 2 * k); };
  const list = (e: Record<string, number>): Weights => Object.entries(e).filter(([, k]) => k > 0.004).flat(), side = (u: number) => (u < 0 ? 'x_mouthR' : 'x_mouthL'), other = (u: number) => (u < 0 ? 'x_mouthL' : 'x_mouthR');
  const above = (u: number) => list({ [side(u)]: corner(u) + (1 - corner(u)) / 2, [other(u)]: (1 - corner(u)) / 2 }), hung = (bone: string) => (u: number) => list({ [side(u)]: corner(u), [bone]: 1 - corner(u) });
  const lay = (rows: ((u: number) => number)[], lift: number[], paint: Paint, bind: ((u: number) => Weights)[], reach = 1) => sheet(cols, rows.length - 1, (u, r) => { const x = mx + u * reach * mw; return [x, rows[r]!(u), wall(x) + 0.003 + lift[r]!]; }, paint, (u, r) => bind[r]!(u));
  // Höhle und Zähne sind in Ruhe schmal: In der groben Netzstufe schienen sie sonst unter der Unterlippe hervor
  lay([(u) => mid(u) - under * 0.12 * arc(u), mid], [0, 0], solid('#4d1f24', 0.12), [hung('x_jaw'), above]);
  lay([(u) => mid(u) - under * 0.06 * arc(u), mid], [0.004, 0.004], solid('#f0e8da', 0.4), [hung('x_teeth'), above]);
  lay([(u) => mid(u) - under * arc(u) ** 0.8, (u) => mid(u) - under * 0.5 * arc(u), mid], [0.003, 0.013, 0.009], solid(lipLow, 0.36), [hung('x_jaw'), hung('x_jaw'), hung('x_jaw')]);
  lay([mid, (u) => mid(u) + crown(u) * 0.5, (u) => mid(u) + crown(u)], [0.009, 0.012, 0.003], solid(lip, 0.32), [above, above, above]);
  lay([(u) => mid(u) - 0.0045 * (0.4 + 0.6 * arc(u)), (u) => mid(u) + 0.0035 * (0.4 + 0.6 * arc(u))], [0.0145, 0.0145], solid(blend(lip, INK.c as string, 0.6), 0.16), [above, above], 1.05);
}
