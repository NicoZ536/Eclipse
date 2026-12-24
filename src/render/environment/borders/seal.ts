import { hash2, Rng } from '../../../core/rng';
import { SOLID } from '../../../contracts/ids';
import type { Cover } from '../cover';
import { mesa } from '../field';
import { along, type BorderKit, type Contour } from './common';

/** Füllungen, deren Rand man an der Fläche selbst erkennt */
const OPEN = new Set<number>([SOLID.void, SOLID.water, SOLID.lava]);
/** Näher als das muss an jeder gesperrten Kante etwas stehen */
const REACH = 0.2;
interface Stop { x: number; z: number; nx: number; nz: number; fill: number }

/**
 * Letzter Schritt der Ränder: Wo die Karte sperrt, muss auch etwas im Weg stehen. Läuft jede Kante ab und schließt Lücken zwischen den gestreuten
 * Randmodellen mit niedrigen Stücken der gleichen Machart – Erdwall, Brüstung, Schutt, Fels. Unabhängig von der Detailstufe.
 */
export function sealEdges(b: BorderKit, lines: Contour[], cover: Cover) {
  const { c } = b, r = new Rng(hash2(c.map.seed, 0x5ea1)), { w, h } = c.map, solid = c.map.solid, bare = c.theme.id === 'ashlands' || c.theme.id === 'citadel', dry = c.theme.id === 'lightsands';
  const things = c.map.interactables.filter((i) => i.kind !== 'breakable' && c.field.sdAt(i.x, i.z) > -2), clear = (x: number, z: number, d: number) => things.every((i) => Math.hypot(i.x - x, i.z - z) > (i.kind === 'ice_door' ? d + 1.2 : d));
  const put = (kind: string, x: number, z: number, rot: number, scale: number, o: { variant?: number; sy?: number; y?: number } = {}) => { const p = { kind, variant: r.int(0, 999), x, z, rot, scale, y: Math.max(0, c.field.heightAt(x, z)) - 0.03, ...o }; if (b.jams(p)) return false; c.place(p); cover.add(p); return true; };
  const small = (s: Stop, len: number) => {
    const stone = s.fill === SOLID.ruin || s.fill === SOLID.wall, kind = stone ? 'rubble' : dry ? (r.chance(0.6) ? 'bt_drift' : 'rock') : s.fill === SOLID.forest && !bare ? r.weighted([{ w: 3, v: 'rock' }, { w: 2, v: 'bt_thicket' }, { w: 1, v: 'stump' }]) : 'rock', k = Math.min(1.25, Math.max(0.8, len / 1.1)) * r.range(0.95, 1.1), off = 0.42 * k;
    // Steht dort schon etwas, genügt ein kleineres Stück daneben oder tiefer im Rand
    for (const [size, side, deep] of [[1, 0, 0], [0.75, 0, 0], [0.7, 0.3, 0.1], [0.7, -0.3, 0.1], [0.6, 0, 0.25], [0.5, 0, 0], [0.45, 0.35, 0], [0.45, -0.35, 0], [0.35, 0, -0.05]] as const) if (put(size < 0.7 && kind !== 'rubble' ? 'rock' : kind, s.x + s.nx * (off * size + deep) - s.nz * side, s.z + s.nz * (off * size + deep) + s.nx * side, kind === 'bt_thicket' ? Math.atan2(-s.nx, -s.nz) : r.range(0, 6.28), k * size) && cover.dist(s.x, s.z, 0.6) < 0.25) return;
    // Neben Pfeiler, Grabstein oder Gerippe passt kein Stein mehr: Dort füllt Gestrüpp oder eine Wehe die Lücke, die dürfen anliegen
    if (cover.dist(s.x, s.z, 0.6) <= 0.3) return; const soft = dry || c.theme.id === 'frostcrown' ? 'bt_drift' : 'bt_thicket';
    for (const size of [0.7, 0.5, 0.35]) if (put(soft, s.x + s.nx * 0.3 * size, s.z + s.nz * 0.3 * size, Math.atan2(-s.nx, -s.nz), size) && cover.dist(s.x, s.z, 0.6) < 0.3) return;
    // An Objekten wächst nichts: Dort bleibt ein schmaler, aufrechter Stein, der trotzdem kniehoch ist
    for (const size of [0.45, 0.35, 0.28]) for (const side of [0, 0.25, -0.25, 0.5, -0.5]) for (const deep of [0.1, 0.3]) if (put('rock', s.x + s.nx * deep - s.nz * side, s.z + s.nz * deep + s.nx * side, r.range(0, 6.28), size, { sy: 0.85 }) && cover.dist(s.x, s.z, 0.6) < 0.3) return;
  };
  const wide = (s: Stop, len: number) => { if (!broad(s, len)) small(s, len); };
  const broad = (s: Stop, len: number): boolean => {
    const rot = Math.atan2(-s.nx, -s.nz) + r.range(-0.06, 0.06), at = (off: number) => [s.x + s.nx * off, s.z + s.nz * off] as const;
    if (dry && (s.fill === SOLID.forest || (s.fill === SOLID.cliff && mesa(s.x, s.z) <= 0.5))) { const k = Math.min(0.95, Math.max(0.5, len / 3.6)); return put('bd_dune', ...at(0.95 * k), rot, k, { variant: r.pick([0, 2]), sy: k * r.range(0.9, 1.2), y: -0.05 }); }
    if (s.fill === SOLID.forest) { const k = Math.min(1.15, Math.max(0.72, len / 2.4)); return put('bt_bank', ...at(0.5 * k), rot, k, { sy: r.range(1, 1.2) }); }
    if (s.fill === SOLID.cliff) { const k = Math.min(1.1, Math.max(0.6, len / 2.7)); return put('bc_wall', ...at(0.5), rot, k, { variant: r.int(4, 5), sy: r.range(0.42, 0.62), y: -0.02 }); }
    if (s.fill === SOLID.ruin && r.chance(0.45)) { const k = Math.min(1.1, Math.max(0.7, len / 2.2)); return put('bh_heap', ...at(0.75 * k), rot, k); }
    return put('bw_seg', ...at(0.42), rot, Math.min(1.15, Math.max(0.6, (len + 0.1) / 2)), { variant: r.weighted([{ w: 2, v: 7 }, { w: 2, v: 8 }, { w: 3, v: 9 }]), sy: s.fill === SOLID.ruin ? r.range(0.62, 0.9) : r.range(0.9, 1), y: -0.04 });
  };
  /** Schmale Rinnen glättet das Gelände fast weg: Dort sieht man das Ufer nicht. */
  const shallow = (s: Stop) => { for (let d = 0.1; d < 0.65; d += 0.1) if (c.field.heightAt(s.x + s.nx * d, s.z + s.nz * d) < -0.14) return false; return true; };
  for (const line of lines) {
    let run: Stop[] = []; const flush = () => {
      if (run.length) { const a = run[0]!, z = run[run.length - 1]!, m = run[run.length >> 1]!, len = Math.hypot(z.x - a.x, z.z - a.z) + 0.4, mid = { ...m, x: (a.x + z.x + m.x * 2) / 4, z: (a.z + z.z + m.z * 2) / 4 }; if (len > 1.35) { if (clear(mid.x, mid.z, 1.2)) wide(mid, len); } else if (clear(mid.x, mid.z, 0.8)) small(mid, len); }
      run = [];
    };
    for (const p of along(line, () => 0.4)) {
      const [nx, nz] = b.grad(p.x, p.z, 0.6), fill = c.field.fillAt(p.x + nx * 0.5, p.z + nz * 0.5), s: Stop = { x: p.x, z: p.z, nx, nz, fill }, a = run[0];
      if (OPEN.has(fill) || cover.dist(p.x + nx * 0.1, p.z + nz * 0.1, 0.6) < REACH) { flush(); continue; }
      // Neues Stück, sobald die Kante abknickt oder die Machart wechselt
      if (a && (a.fill !== fill || a.nx * nx + a.nz * nz < 0.86 || run.length > 5)) flush(); run.push(s);
    } flush();
  }
  // Nachlese an den Zellkanten selbst: Ecken und Stufen, an denen die geglättete Linie vorbeiläuft
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) {
    const i = z * w + x; if (!solid[i]) continue; const open = OPEN.has(c.field.near[i]!);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { if (solid[i + dx + dz * w]) continue; const s = { x: x + 0.5 + dx * 0.5, z: z + 0.5 + dz * 0.5, nx: -dx, nz: -dz, fill: c.field.near[i]! }; if (open && !shallow(s)) continue; if (cover.dist(s.x + s.nx * 0.05, s.z + s.nz * 0.05, 0.7) > (open ? 0.5 : REACH + 0.05) && clear(s.x, s.z, 0.7)) small(s, 0.9); }
  }
}
