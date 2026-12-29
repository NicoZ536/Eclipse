/** Jorids Steckbriefe als flache Blätter: dieselben Tuschezeichnungen, die später am Jagdbrett zu sehen sind, als Dreiecke statt als Bild. Nur `j_open` bindet das ein. */
import * as THREE from 'three';
import type { CaptainId } from '../../../contracts/ids';
import { posterSvg } from '../../../ui/panels/buildings/posters';
import type { Geo, Paint } from '../../geo/Geo';
import { Part } from '../../geo/Part';

/** So weit ist eine Zeichnung: fertig, noch ohne Nase, erst der Umriss */ export type Stage = 'done' | 'nose' | 'sketch';
/** Breite und Höhe eines Blatts (m), Rand um die Zeichnung */ const SHEET_W = 0.42, SHEET_H = 0.47;
const VIEW_W = 100, VIEW_H = 112, UNIT = (SHEET_W - 0.03) / VIEW_W;
const PAPER: Paint = { c: '#d3c59d', glow: 0.52, vary: 0.03, edge: 0, noAo: true }, INK: Paint = { c: '#1a1220', glow: 0.51, vary: 0, edge: 0, noAo: true }, PALE: Paint = { ...INK, c: '#5d4f52' };
type P2 = [number, number];

/** Zahl der Teilstücke je Bogen */ const BEND = 7;
/** Pfad (M L H V C Q T A Z, groß und klein) in Linienzüge auflösen */
export function flatten(d: string): { pts: P2[]; closed: boolean }[] {
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [], out: { pts: P2[]; closed: boolean }[] = []; let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, qx = 0, qy = 0, cur: P2[] = [];
  const num = () => Number(tok[i++]), more = () => i < tok.length && !/[a-zA-Z]/.test(tok[i]!), end = (closed: boolean) => { if (cur.length > 1) out.push({ pts: cur, closed }); cur = []; }, to = (a: number, b: number) => { if (!cur.length) cur.push([x, y]); cur.push([a, b]); x = a; y = b; };
  while (i < tok.length) {
    if (!more()) cmd = tok[i++]!; const rel = cmd === cmd.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M': end(false); x = ox + num(); y = oy + num(); sx = x; sy = y; cmd = rel ? 'l' : 'L'; break;
      case 'L': to(ox + num(), oy + num()); break;
      case 'H': to(ox + num(), y); break;
      case 'V': to(x, oy + num()); break;
      case 'Q': case 'T': { // T spiegelt den letzten Stützpunkt
        const px = x, py = y, own = cmd.toUpperCase() === 'Q', ax = own ? ox + num() : 2 * x - qx, ay = own ? oy + num() : 2 * y - qy, bx = ox + num(), by = oy + num(); for (let k = 1; k <= BEND; k++) { const t = k / BEND, u = 1 - t; to(u * u * px + 2 * u * t * ax + t * t * bx, u * u * py + 2 * u * t * ay + t * t * by); } qx = ax; qy = ay; break;
      }
      case 'C': { const [ax, ay, cx, cy, bx, by, px, py] = [ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num(), x, y]; for (let k = 1; k <= BEND; k++) { const t = k / BEND, u = 1 - t; to(u ** 3 * px + 3 * u * u * t * ax + 3 * u * t * t * cx + t ** 3 * bx, u ** 3 * py + 3 * u * u * t * ay + 3 * u * t * t * cy + t ** 3 * by); } break; }
      case 'A': arc(num(), num(), num(), num() > 0, num() > 0, ox + num(), oy + num(), x, y, to); break;
      case 'Z': to(sx, sy); end(true); break;
      default: throw new Error(`Unbekannter Befehl im Steckbrief: ${cmd}`);
    }
  }
  end(false); return out;
}
/** Ellipsenbogen über seinen Mittelpunkt (SVG, Anhang F.6) */
function arc(rx: number, ry: number, deg: number, large: boolean, sweep: boolean, x2: number, y2: number, x1: number, y1: number, to: (x: number, y: number) => void) {
  const f = (deg * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = c * dx + s * dy, b = -s * dx + c * dy, big = Math.sqrt(Math.max(1, (a / rx) ** 2 + (b / ry) ** 2)); rx *= big; ry *= big;
  const q = (rx * b) ** 2 + (ry * a) ** 2, k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, ((rx * ry) ** 2 - q) / q)), mx = (k * rx * b) / ry, my = (-k * ry * a) / rx, cx = c * mx - s * my + (x1 + x2) / 2, cy = s * mx + c * my + (y1 + y2) / 2;
  const from = Math.atan2((b - my) / ry, (a - mx) / rx); let turn = Math.atan2((-b - my) / ry, (-a - mx) / rx) - from; if (sweep && turn < 0) turn += Math.PI * 2; if (!sweep && turn > 0) turn -= Math.PI * 2;
  const n = BEND + 3; for (let i = 1; i <= n; i++) { const w = from + (turn * i) / n, u = rx * Math.cos(w), v = ry * Math.sin(w); to(i === n ? x2 : c * u - s * v + cx, i === n ? y2 : s * u + c * v + cy); }
}

interface Stroke { d: string; width: number; fill: boolean; pale: boolean }
/** Teile der Zeichnung in ihrer Reihenfolge: Umriss zuerst; die Nase beginnt als einzige bei M49 */
function strokes(id: CaptainId, stage: Stage): Stroke[] {
  const all = [...posterSvg(id).matchAll(/<(path|circle)([^>]*)>/g)].map(([, tag, a]): Stroke => {
    const at = (n: string) => new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(a!)?.[1] ?? ''; if (tag === 'circle') { const [x, y, r] = ['cx', 'cy', 'r'].map((n) => +at(n)); return { d: `M${x! - r!} ${y}a${r} ${r} 0 1 0 ${2 * r!} 0a${r} ${r} 0 1 0 ${-2 * r!} 0z`, width: 0, fill: true, pale: false }; }
    return { d: at('d'), width: +at('stroke-width'), fill: at('fill') === 'currentColor', pale: at('stroke').startsWith('var') };
  });
  if (stage === 'done') return all; if (stage === 'nose') return all.filter((q) => !q.d.startsWith('M49 ')); return all.filter((q) => !q.fill && !q.pale).slice(0, 2).map((q) => ({ ...q, width: Math.min(q.width, 1.7) }));
}

/** Ein Blatt, oben in der Mitte aufgehängt: Nagelloch im Ursprung, Vorderseite +z; unten hebt es sich ein wenig vom Holz */
export function poster(g: Geo, id: CaptainId, stage: Stage) {
  const lift = (y: number) => 0.012 + 0.05 * Math.max(0, (-y - 0.24) / SHEET_H) ** 1.3, put = (x: number, y: number, up: number): [number, number, number] => [x, y, lift(y) + up + 0.006 * Math.sin(x * 11)];
  const paper = new Part(), nx = 4, ny = 6; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const e = j === ny ? 0.006 * Math.sin(i * 2.3 + id.length) : 0; paper.vert(...put((i / nx - 0.5) * SHEET_W, 0.035 - (j / ny) * SHEET_H + e, 0)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; paper.quad(a, a + nx + 1, a + nx + 2, a + 1); } g.add(paper.autoUV(), { ...PAPER, c: stage === 'done' ? PAPER.c : stage === 'nose' ? '#cdbd92' : '#c4b48a' });
  const X = (x: number) => (x - VIEW_W / 2) * UNIT, Y = (y: number) => 0.012 - ((y / VIEW_H) * VIEW_W * UNIT * VIEW_H) / VIEW_W; let layer = 0.003;
  for (const q of strokes(id, stage)) {
    const p = new Part(); layer += 0.00035;
    for (const { pts, closed } of flatten(q.d)) {
      const line = pts.map(([x, y]): P2 => [X(x), Y(y)]); if (closed && line.length > 3 && Math.hypot(line[0]![0] - line.at(-1)![0], line[0]![1] - line.at(-1)![1]) < 1e-4) line.pop();
      if (q.fill) { const o = p.v.length / 3; for (const [x, y] of line) p.vert(...put(x, y, layer)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(line.map(([x, y]) => new THREE.Vector2(x, y)), [])) p.tri(o + a!, o + b!, o + c!); }
      else ribbon(p, closed ? [...line, line[0]!] : line, (q.width * UNIT) / 2, (x, y) => put(x, y, layer));
    }
    g.add(p.autoUV(), q.pale ? PAPER : stage === 'sketch' ? PALE : INK);
  }
}
/** Strich mit runden Knicken: an jedem Punkt die Winkelhalbierende, an den Enden läuft die Feder dünn aus */
function ribbon(p: Part, l: P2[], w: number, put: (x: number, y: number) => [number, number, number]) {
  const o = p.v.length / 3, n = l.length; for (let i = 0; i < n; i++) {
    const a = l[Math.max(0, i - 1)]!, b = l[Math.min(n - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, k = i === 0 || i === n - 1 ? 0.6 : 1; p.vert(...put(l[i]![0] - (dy / d) * w * k, l[i]![1] + (dx / d) * w * k)); p.vert(...put(l[i]![0] + (dy / d) * w * k, l[i]![1] - (dx / d) * w * k));
  }
  for (let i = 0; i + 1 < n; i++) { const a = o + i * 2; p.quad(a, a + 1, a + 3, a + 2); }
}
