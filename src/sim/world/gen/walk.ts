/** Halbmeterraster des Begehbaren und Tore quer über Wege. Eigene Datei, weil auch der laufende Kampf sie braucht: Der Titel lädt so den Nachweis der Karten (./validate) nicht mit. */
import { exact } from '../../../core/exact';
import type { Gate } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { bodiesOf, bodyDist } from '../../colliders';
import type { MapCanvas } from './canvas';
import type { GenLink, GenRoom } from './plan';

/** Felder je Meter: Halbmeterraster */ export const RES = 2;
/** Begehbare Halbmeterzellen für einen Akteur mit Radius r, geschlossene `gates` blockieren. */
export function walkMask(m: Pick<MapCanvas, 'w' | 'h' | 'solid' | 'props'>, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[] = []): Uint8Array {
  const { w, h, solid } = m, W = w * RES, H = h * RES, b = new Uint8Array(W * H), rim: { i: number; j: number }[] = [];
  // Welche Halbmeterzellen rund um eine blockierte Zelle liegen näher als r? Für jede Zelle gleich, also nur einmal rechnen.
  for (let j = -1; j <= RES; j++) for (let i = -1; i <= RES; i++) { const px = (i + 0.5) / RES, pz = (j + 0.5) / RES, dx = Math.max(-px, 0, px - 1), dz = Math.max(-pz, 0, pz - 1); if (dx * dx + dz * dz < r * r) rim.push({ i, j }); }
  // Zuerst jede Meterzelle doppelt so breit in ihre erste Zeile, als Paar geschrieben, dann die Zeile verdoppeln. Den Rand r brauchen nur Zellen an der Grenze.
  const pairs = new Uint16Array(b.buffer);
  for (let z = 0; z < h; z++) {
    const row = z * w, at = row * RES; let any = false; for (let x = 0; x < w; x++) if (solid[row + x]) { pairs[at + x] = 0x0101; any = true; } if (!any) continue;
    b.copyWithin(at * RES + W, at * RES, at * RES + W);
  }
  for (let z = 0, k = 0; z < h; z++) for (let x = 0; x < w; x++, k++) if (solid[k]) {
    if (x && z && x < w - 1 && z < h - 1 && solid[k - 1] && solid[k + 1] && solid[k - w] && solid[k + w]) continue;
    for (const o of rim) { const i = x * RES + o.i, j = z * RES + o.j; if (i >= 0 && j >= 0 && i < W && j < H) b[j * W + i] = 1; }
  }
  for (const p of m.props) for (const q of bodiesOf(p)) {
    const cx = q.x + q.dx / 2, cz = q.z + q.dz / 2, reach = q.r + r + hypot(q.dx, q.dz) / 2, x0 = Math.max(0, Math.floor((cx - reach) * RES)), x1 = Math.min(W - 1, Math.ceil((cx + reach) * RES)), z1 = Math.min(H - 1, Math.ceil((cz + reach) * RES));
    for (let j = Math.max(0, Math.floor((cz - reach) * RES)); j <= z1; j++) for (let i = x0, k = j * W + x0; i <= x1; i++, k++) if (!b[k] && bodyDist(q, (i + 0.5) / RES, (j + 0.5) / RES) < r) b[k] = 1;
  }
  return stampGates(b, m, r, gates);
}
function stamp(b: Uint8Array, m: { w: number; h: number }, cx: number, cz: number, reach: number, hit: (x: number, z: number) => boolean) {
  const W = m.w * RES, H = m.h * RES;
  for (let j = Math.max(0, Math.floor((cz - reach) * RES)); j <= Math.min(H - 1, Math.ceil((cz + reach) * RES)); j++) for (let i = Math.max(0, Math.floor((cx - reach) * RES)); i <= Math.min(W - 1, Math.ceil((cx + reach) * RES)); i++) if (hit((i + 0.5) / RES, (j + 0.5) / RES)) b[j * W + i] = 1;
}
/** Trägt geschlossene Tore in eine fertige Maske ein (verändert sie). So muss für ein Tor nicht die ganze Karte neu gerechnet werden. */
export function stampGates(b: Uint8Array, m: { w: number; h: number }, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[]): Uint8Array {
  for (const g of gates) { const ux = exact.cos(g.rot), uz = -exact.sin(g.rot); stamp(b, m, g.x, g.z, g.len / 2 + 1, (x, z) => { const dx = x - g.x, dz = z - g.z, a = dx * ux + dz * uz; return Math.abs(a) <= g.len / 2 + r && Math.abs(dx * uz - dz * ux) < 0.3 + r; }); }
  return b;
}
/** Gemeinsamer Stapel: Je Aufruf ein eigenes Megabyte kostete mehr als das Füllen selbst, und geschlossen wird ein Raum mitten im Kampf */ let pile = new Int32Array(0);
export function flood(mask: Uint8Array, W: number, x: number, z: number): Uint8Array {
  const seen = new Uint8Array(mask.length); let s = Math.floor(z * RES) * W * RES + Math.floor(x * RES); const row = W * RES;
  if (mask[s]) for (let r = 1; r < 6 && mask[s]; r++) for (const o of [r, -r, r * row, -r * row]) if (!mask[s + o]) { s += o; break; }
  if (mask[s]) return seen;
  // Jedes Feld kommt höchstens einmal auf den Stapel
  const end = mask.length; if (pile.length < end) pile = new Int32Array(end); const stack = pile; let top = 0; stack[top++] = s; seen[s] = 1;
  while (top) {
    const i = stack[--top]!; let n = i - 1; if (n >= 0 && !seen[n] && !mask[n]) { seen[n] = 1; stack[top++] = n; } n = i + 1; if (n < end && !seen[n] && !mask[n]) { seen[n] = 1; stack[top++] = n; }
    n = i - row; if (n >= 0 && !seen[n] && !mask[n]) { seen[n] = 1; stack[top++] = n; } n = i + row; if (n < end && !seen[n] && !mask[n]) { seen[n] = 1; stack[top++] = n; }
  }
  return seen;
}
/** Liegt im Umkreis d ein erreichter Punkt? */
export function reached(seen: Uint8Array, w: number, x: number, z: number, d: number): boolean {
  const W = w * RES; for (let j = Math.floor((z - d) * RES); j <= (z + d) * RES; j++) for (let i = Math.floor((x - d) * RES); i <= (x + d) * RES; i++) if (hypot((i + 0.5) / RES - x, (j + 0.5) / RES - z) <= d && seen[j * W + i]) return true;
  return false;
}

/** Tor quer über eine Verbindung, direkt außerhalb des Raums. */
export function gateOn(c: MapCanvas, l: GenLink, room: GenRoom, look: Gate['look'], closed: boolean): Omit<Gate, 'id'> | null {
  let best: Omit<Gate, 'id'> | null = null; for (const g of gatesOn(c, l, room, look, closed)) if (!best || g.len < best.len - 0.8) best = g; return best;
}
/** Alle Stellen für dieses Tor bis `steps` Wegpunkte vor dem Raum, die nächste zuerst */
export function gatesOn(c: MapCanvas, l: GenLink, room: GenRoom, look: Gate['look'], closed: boolean, steps = 3, turns: readonly number[] = [0, 0.25, -0.25]): Omit<Gate, 'id'>[] {
  const pts = l.a === room ? l.pts : [...l.pts].reverse(); let last = 0;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]!; if (c.owner[c.idx(q.x, q.z)] === room.id + 1) last = i; else if (i > last + 2) break; }
  const out: Omit<Gate, 'id'>[] = [];
  for (let k = 1; k <= steps; k++) {
    const p = pts[last + k], q = pts[last + k + 1] ?? pts[last + k], o = pts[last + k - 1]; if (!p || !q || !o) break;
    const base = exact.atan2(q.x - o.x, q.z - o.z);
    for (const t of turns) {
      const rot = base + t, ux = exact.cos(rot), uz = -exact.sin(rot), scan = (s: number) => { let d = 0; while (d < 14 && c.open(p.x + ux * d * s, p.z + uz * d * s)) d += 0.25; return d; };
      const l1 = scan(1), l2 = scan(-1), len = l1 + l2 + 1.6; if (len > 20) continue;
      out.push({ x: p.x + (ux * (l1 - l2)) / 2, z: p.z + (uz * (l1 - l2)) / 2, rot, len, closed, look, roomId: room.id });
    }
  }
  return out;
}
