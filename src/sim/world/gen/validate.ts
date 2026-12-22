/** Nachweis der Begehbarkeit und Tore, die Räume wirklich abschließen. */
import type { Gate } from '../../../contracts/sim';
import { SOLID, type MapCanvas } from './canvas';
import type { GenLink, GenRoom, Plan } from './plan';

const RES = 2; // Halbmeterraster
/** Begehbare Halbmeterzellen für einen Akteur mit Radius r, geschlossene `gates` blockieren. */
export function walkMask(m: Pick<MapCanvas, 'w' | 'h' | 'solid' | 'props'>, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[] = []): Uint8Array {
  const W = m.w * RES, H = m.h * RES, b = new Uint8Array(W * H);
  for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) if (m.solid[z * m.w + x]) { // Zelle plus Rand r
    const near = x && z && x < m.w - 1 && z < m.h - 1 && m.solid[z * m.w + x - 1] && m.solid[z * m.w + x + 1] && m.solid[(z - 1) * m.w + x] && m.solid[(z + 1) * m.w + x], e = near ? 0 : 1;
    for (let j = z * RES - e; j < (z + 1) * RES + e; j++) for (let i = x * RES - e; i < (x + 1) * RES + e; i++) if (i >= 0 && j >= 0 && i < W && j < H) {
      const px = (i + 0.5) / RES, pz = (j + 0.5) / RES, dx = Math.max(x - px, 0, px - x - 1), dz = Math.max(z - pz, 0, pz - z - 1); if (dx * dx + dz * dz < r * r) b[j * W + i] = 1;
    }
  }
  for (const p of m.props) if (p.collide > 0) stamp(b, m, p.x, p.z, p.collide + r, (x, z) => Math.hypot(x - p.x, z - p.z) < p.collide + r);
  return stampGates(b, m, r, gates);
}
function stamp(b: Uint8Array, m: { w: number; h: number }, cx: number, cz: number, reach: number, hit: (x: number, z: number) => boolean) {
  const W = m.w * RES, H = m.h * RES;
  for (let j = Math.max(0, Math.floor((cz - reach) * RES)); j <= Math.min(H - 1, Math.ceil((cz + reach) * RES)); j++) for (let i = Math.max(0, Math.floor((cx - reach) * RES)); i <= Math.min(W - 1, Math.ceil((cx + reach) * RES)); i++) if (hit((i + 0.5) / RES, (j + 0.5) / RES)) b[j * W + i] = 1;
}
/** Trägt geschlossene Tore in eine fertige Maske ein (verändert sie). So muss für ein Tor nicht die ganze Karte neu gerechnet werden. */
export function stampGates(b: Uint8Array, m: { w: number; h: number }, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[]): Uint8Array {
  for (const g of gates) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot); stamp(b, m, g.x, g.z, g.len / 2 + 1, (x, z) => { const dx = x - g.x, dz = z - g.z, a = dx * ux + dz * uz; return Math.abs(a) <= g.len / 2 + r && Math.abs(dx * uz - dz * ux) < 0.3 + r; }); }
  return b;
}
export function flood(mask: Uint8Array, W: number, x: number, z: number): Uint8Array {
  const seen = new Uint8Array(mask.length); let s = Math.floor(z * RES) * W * RES + Math.floor(x * RES); const row = W * RES;
  if (mask[s]) for (let r = 1; r < 6 && mask[s]; r++) for (const o of [r, -r, r * row, -r * row]) if (!mask[s + o]) { s += o; break; }
  if (mask[s]) return seen;
  const stack = [s]; seen[s] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - row, i + row]) if (n >= 0 && n < mask.length && !seen[n] && !mask[n]) { seen[n] = 1; stack.push(n); } }
  return seen;
}
/** Liegt im Umkreis d ein erreichter Punkt? */
export function reached(seen: Uint8Array, w: number, x: number, z: number, d: number): boolean {
  const W = w * RES; for (let j = Math.floor((z - d) * RES); j <= (z + d) * RES; j++) for (let i = Math.floor((x - d) * RES); i <= (x + d) * RES; i++) if (Math.hypot((i + 0.5) / RES - x, (j + 0.5) / RES - z) <= d && seen[j * W + i]) return true;
  return false;
}

/** Tor quer über eine Verbindung, direkt außerhalb des Raums. */
export function gateOn(c: MapCanvas, l: GenLink, room: GenRoom, look: Gate['look'], closed: boolean): Omit<Gate, 'id'> | null {
  const pts = l.a === room ? l.pts : [...l.pts].reverse(); let last = 0;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]!; if (c.owner[c.idx(q.x, q.z)] === room.id + 1) last = i; else if (i > last + 2) break; }
  let best: Omit<Gate, 'id'> | null = null;
  for (let k = 1; k <= 3; k++) {
    const p = pts[last + k], q = pts[last + k + 1] ?? pts[last + k], o = pts[last + k - 1]; if (!p || !q || !o) break;
    const base = Math.atan2(q.x - o.x, q.z - o.z);
    for (const t of [0, 0.25, -0.25]) {
      const rot = base + t, ux = Math.cos(rot), uz = -Math.sin(rot), scan = (s: number) => { let d = 0; while (d < 14 && c.open(p.x + ux * d * s, p.z + uz * d * s)) d += 0.25; return d; };
      const l1 = scan(1), l2 = scan(-1), len = l1 + l2 + 1.6; if (len > 20) continue;
      if (!best || len < best.len - 0.8) best = { x: p.x + (ux * (l1 - l2)) / 2, z: p.z + (uz * (l1 - l2)) / 2, rot, len, closed, look, roomId: room.id };
    }
  }
  return best;
}

/** Füllt abgeschnittene Taschen, setzt Raumtore und entfernt Hindernisse, die etwas Wichtiges versperren. */
export function finalize(c: MapCanvas, p: Plan, look: Gate['look'], base: number) {
  // Schnürt das Gelände selbst einen Weg ein, wird er auf Laufbreite geöffnet (vor den Toren, die sich an der Öffnung ausrichten)
  const wide = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.8), c.w, p.start.x, p.start.z);
  for (const r of p.rooms) if (!reached(wide, c.w, r.x, r.z, r.core + 3)) for (const l of p.links) if (l.a === r || l.b === r) c.carvePath(l.pts, 1.6, c.ground[c.idx(r.x, r.z)]!);
  // Unerreichbare Taschen schließen
  const cells = new Uint8Array(c.solid.length), stack = [c.idx(p.start.x, p.start.z)]; cells[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (!c.solid[n] && !cells[n]) { cells[n] = 1; stack.push(n); } }
  for (let i = 0; i < c.solid.length; i++) if (!c.solid[i] && !cells[i]) { c.solid[i] = 1; c.fill[i] = base === SOLID.none ? SOLID.cliff : base; }
  c.removeProps((q) => !cells[c.idx(q.x, q.z)] && q.collide > 0 && !c.solid[c.idx(q.x, q.z)]);

  for (const l of p.links) if (l.kind === 'secret') { // Geheimwand auf der Seite des bekannten Raums
    const from = l.a.slot === 'secret' ? l.b : l.a, g = gateOn(c, l, from, 'hidden', true); if (!g) continue;
    c.gates.push({ ...g, roomId: undefined }); c.interactables.push({ kind: 'secret_wall', x: g.x, z: g.z, rot: g.rot, radius: 1.3, state: 0, prompt: 'Brüchige Stelle untersuchen', hold: 0.8, roomId: from.id, data: { gate: c.gates.length - 1, len: g.len } });
  }
  for (const r of p.rooms) {
    if (!r.lock) continue;
    const gates = p.links.filter((l) => (l.a === r || l.b === r) && l.kind !== 'secret').map((l) => gateOn(c, l, r, r.slot === 'boss' ? 'veil' : look, r.slot === 'boss')), fixed = c.gates.filter((g) => g.closed);
    // Teilen sich zwei Wege eine Öffnung, genügt ein Tor.
    const all = gates.filter((g): g is Omit<Gate, 'id'> => !!g).sort((a, b) => b.len - a.len).filter((g, i, l) => !l.slice(0, i).some((o) => Math.hypot(o.x - g.x, o.z - g.z) < 1.6 && Math.abs(Math.sin(o.rot - g.rot)) < 0.35)), seen = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.3, [...fixed.filter((g) => g.roomId !== r.id), ...all]), c.w, r.x, r.z);
    const out = p.rooms.find((o) => o !== r && o.slot !== 'secret' && reached(seen, c.w, o.x, o.z, 1));
    if (gates.every((g) => g) && !out) c.gates.push(...all); else { r.lock = false; r.tags.push('leaky'); }
  }
  // Alle Räume und Objekte müssen erreichbar sein (Tore offen gedacht); notfalls weichen Hindernisse.
  const goals = [...p.rooms.map((r) => ({ x: r.x, z: r.z, d: r.core + 3 })), ...c.interactables.map((i) => ({ x: i.x, z: i.z, d: i.radius + 0.9 }))];
  for (let t = 0; t < 4; t++) {
    const seen = flood(walkMask(c, 0.6), c.w, p.start.x, p.start.z), bad = goals.filter((g) => !reached(seen, c.w, g.x, g.z, g.d)); if (!bad.length) return;
    const shown = (q: { x: number; z: number }) => c.interactables.some((i) => i.kind === 'event' && Math.hypot(i.x - q.x, i.z - q.z) < 0.3); // die Requisite IST das Ereignis
    c.removeProps((q) => q.collide > 0 && !shown(q) && bad.some((g) => Math.hypot(q.x - g.x, q.z - g.z) < 4 + t * 3));
  }
}
