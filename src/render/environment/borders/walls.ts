import { SOLID } from '../../../contracts/ids';
import { fbm2, noise2 } from '../../core/noise';
import { runsOf, simplify, Spacing, type BorderKit, type Contour } from './common';
import { inSunSpot, shoreOf } from '../liquids';
import './wallModels';

/** Mauerzug entlang der begradigten Zellgrenze: Pfeiler an Ecken und im Rhythmus, dazwischen Felder von rund 2 m. */
export function buildWalls(b: BorderKit, lines: Contour[]) {
  const { c, r } = b, F = SOLID.wall, id = c.theme.id;
  for (const line of lines) for (const run of runsOf(c, line, F)) {
    // geschlossene Züge an zwei gegenüberliegenden Punkten aufschneiden, sonst fände die Vereinfachung keine Basis
    const p = run.pts, half = p.length >> 1, pts = run.closed ? [...simplify(p.slice(0, half + 1), 0.42).slice(0, -1), ...simplify([...p.slice(half), p[0]!], 0.42)] : simplify(p, 0.42);
    // sehr kurze Kanten verschmelzen
    const q: [number, number][] = []; for (const a of pts) { const l = q[q.length - 1]; if (l && Math.hypot(a[0] - l[0], a[1] - l[1]) < 1.15) { if (q.length > 1) { l[0] = (l[0] + a[0]) / 2; l[1] = (l[1] + a[1]) / 2; } continue; } q.push([a[0], a[1]]); }
    if (run.closed && q.length > 2) q[q.length - 1] = [q[0]![0], q[0]![1]];
    let sincePost = 9;
    for (let i = 0; i < q.length - 1; i++) {
      const A = q[i]!, B = q[i + 1]!, L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, n = Math.max(1, Math.round(L / 2)), w = L / n, rot = Math.atan2(dz, -dx), off = 0.42;
      const O = q[i - 1] ?? (run.closed ? q[q.length - 2] : undefined), turn = O ? Math.abs(Math.atan2((A[0] - O[0]) * dz - (A[1] - O[1]) * dx, (A[0] - O[0]) * dx + (A[1] - O[1]) * dz)) : 3;
      const post = (x: number, z: number) => { sincePost = 0; if (b.keep.free(x, z, 0.4)) b.place('bw_post', x, z, { rot: rot + r.range(-0.03, 0.03), y: -0.02, variant: b.headroom(x, z) < 4 || noise2(x * 0.3, z * 0.3, 71) > 0.68 ? 2 : id === 'hub' || id === 'ashlands' || id === 'lightsands' || id === 'morningland' ? (r.chance(0.35) ? 1 : 0) : r.int(0, 1), scale: r.range(0.96, 1.04), sy: b.headroom(x, z) < 4 ? 0.8 : undefined }); };
      if (turn > 0.3 || sincePost > 2) post(A[0] - dz * off, A[1] + dx * off);
      for (let j = 0; j < n; j++) {
        const x = A[0] + dx * w * (j + 0.5) - dz * off, z = A[1] + dz * w * (j + 0.5) + dx * off, ruin = fbm2(x * 0.11, z * 0.11, 2, 77) + r.range(-0.16, 0.16); if (j && ++sincePost > 2) post(A[0] + dx * w * j - dz * off, A[1] + dz * w * j + dx * off);
        if (!b.keep.free(x, z, 0.3)) continue; const low = b.headroom(x, z) < 4, v = low ? (ruin > 0.2 ? 6 : r.weighted([{ w: 3, v: 7 }, { w: 2, v: 8 }, { w: 1.2, v: 9 }])) : ruin > 0.42 ? 6 : ruin > 0.27 ? 5 : r.weighted([{ w: 3, v: 0 }, { w: 2, v: 1 }, { w: 1.7, v: 2 }, { w: 1.3, v: 3 }, { w: 0.9, v: 4 }]);
        b.place('bw_seg', x, z, { rot, y: r.range(-0.05, 0), variant: v, scale: (w + 0.06) / 2, sy: r.range(0.97, 1.04) });
        if (id === 'lightsands' && v === 2) c.light({ x: x - dz * -0.9, z: z + dx * -0.9, y: 1, color: c.theme.warm, intensity: 8, range: 6.5, flicker: 0.14 }); if ((v === 5 || v === 6) && r.chance(0.6)) b.place(r.pick(id === 'frostcrown' || id === 'lightsands' ? ['bt_drift', 'bt_drift', 'bt_thicket'] : id === 'undercity' ? ['roots', 'bc_scree'] : ['bush', 'fern', 'bt_thicket']), x - dz * 0.9, z + dx * 0.9, { scale: r.range(0.8, 1.2) });
      }
    }
  }
  // Dahinter: Dächer, Türme, Trümmer
  const back = new Spacing(4), q = c.q.detail, S = shoreOf(c), wet = (x: number, z: number) => !!S && S.isWet(x, z);
  b.scatter(b.cells(F, 3.4, 9.5), back, (s) => 1.95 + s * 0.04, 0.35 + 0.35 * q, (x, z, s) => { if (b.headroom(x, z) < 6.5 || (wet(x, z) && inSunSpot(c, x, z, 2.2))) return false; b.place('bw_back', x, z, { rot: b.facing(x, z, 2) + r.pick([0, 0, 1.571, -1.571]) + r.range(-0.12, 0.12), y: -0.5, scale: r.range(0.85, 1.05) + s * 0.015 }); return true; }, 1.5);
  const low = id === 'morningland' ? ['bm_hedge', 'bush', 'bm_orchard', 'bm_orchard'] : id === 'woods' || id === 'hub' ? ['bt_thicket', 'bush', 'bt_pine', 'bt_broad'] : id === 'sanctum' ? ['bt_thicket', 'bh_heap', 'fern'] : id === 'frostcrown' ? ['bh_heap', 'bt_drift', 'bt_pine', 'bt_thicket'] : id === 'lightsands' ? ['bd_dune', 'bt_drift', 'bh_heap', 'bd_sunken'] : id === 'undercity' ? ['bh_heap', 'bc_scree', 'bc_scree'] : ['bh_heap', 'bh_heap', 'bt_bare'];
  b.scatter(b.cells(F, 2, 9), back, () => 0.85, 0.4 * q + 0.1, (x, z) => { const k = r.pick(low); if (wet(x, z) && (k !== 'bh_heap' || inSunSpot(c, x, z, 1))) return false; if (k !== 'bh_heap' && k !== 'bc_scree' && k !== 'bt_drift' && k !== 'bush' && k !== 'fern' && k !== 'bm_hedge' && b.headroom(x, z) < 6) return false; b.place(k, x, z, { scale: r.range(0.8, 1.15) }); return true; }, 1);
}
