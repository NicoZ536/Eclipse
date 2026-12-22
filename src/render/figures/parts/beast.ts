/** Grundkörper für Vierbeiner: Rumpf, Hals, Beine mit Gelenken, Hufe oder Pfoten. */
import type { V3 } from '../core/rig';
import type { Paint, Ring, Sculpt, Skin } from '../core/sculpt';
import type { QuadSpec } from '../anim/quad';

/** Rumpf als Loft von der Kruppe bis zur Brust. `r`: [t 0 hinten..1 vorn, halbe Breite, Höhe über, Höhe unter der Achse]. */
export function quadBody(s: Sculpt, q: QuadSpec, p: Paint, r: [number, number, number, number][], o: { seg?: number; f?: (a: number, t: number) => number } = {}) {
  const rings: Ring[] = r.map(([t, w, up, dn]) => ({ p: [0, q.hipH + (q.shH - q.hipH) * t + (up - dn) * 0.5, q.len * (t - 0.5)], r: [w, (up + dn) / 2], n: 2.2, v: t, ...(o.f ? { f: (a: number) => o.f!(a, t) } : {}) }));
  s.loft(rings, p, { skin: ['hips', 'spine', 'chest'], seg: o.seg ?? 12, crease: 50, caps: true }); // Achse +Z: Winkel π/2 zeigt nach unten
}
/** Hals vom Rumpf zum Kopf; r je Station. */
export function quadNeck(s: Sculpt, p: Paint, r: number[], o: { flat?: number; drop?: number } = {}) {
  const a = s.rig.at('neck'), b = s.rig.at('neck2'), c = s.rig.at('head'), base: V3 = [0, a[1] - (o.drop ?? 0.1), a[2] - 0.16], pts: V3[] = [base, a, b, c];
  s.loft(pts.map((q, i): Ring => { const k = r[Math.min(i, r.length - 1)]! * (i ? 1 : 0.7); return { p: q, r: [k, k * (o.flat ?? 1.25)] }; }), p, { skin: ['chest', 'neck', 'neck2', 'head'], seg: 10, crease: 55, caps: true });
}
/** Ein Bein (links) samt Mittelfuß; w: Dicken [Ansatz, Mitte Oberbein, Gelenk, Unterbein, Fessel, Huf]. */
export function quadLeg(s: Sculpt, q: QuadSpec, front: boolean, p: Paint, w: [number, number, number, number, number, number], o: { hoof?: Paint; paw?: Paint; claws?: Paint } = {}) {
  const n = front ? 'frontL' : 'backL', L = front ? q.front : q.back, a = s.rig.at(n + 'U'), y = (d: number) => a[1] - d, sk: Skin = [n + 'U', n + 'M', n + 'F'], b = front ? -1 : 1;
  s.loft([{ p: [a[0] * 0.8, y(-0.1), a[2]], r: [w[0] * 0.75, w[0] * 1.1] }, { p: [a[0], y(L[0] * 0.15), a[2] + 0.01 * b], r: [w[0], w[0] * 1.35] }, { p: [a[0], y(L[0] * 0.55), a[2]], r: [w[1], w[1] * 1.25] }, { p: [a[0], y(L[0]), a[2] + 0.012 * b], r: [w[2], w[2] * 1.1] }, { p: [a[0], y(L[0] + L[1] * 0.3), a[2] - 0.012], r: [w[3] * 1.15, w[3] * 1.35] }, { p: [a[0], y(L[0] + L[1] * 0.75), a[2]], r: [w[3] * 0.85, w[3] * 0.95] }, { p: [a[0], y(L[0] + L[1]), a[2]], r: [w[4] * 1.2, w[4] * 1.35] }, { p: [a[0], y(L[0] + L[1] + L[2] * 0.45), a[2]], r: [w[4], w[4] * 1.05] }, { p: [a[0], y(L[0] + L[1] + L[2] * 0.9), a[2]], r: [w[4] * 1.15, w[4] * 1.25] }], p, { skin: sk, seg: 8, crease: 55, flat: true, caps: true });
  const f = y(L[0] + L[1] + L[2]);
  if (o.hoof) s.both2(() => s.loft([{ p: [a[0] + w[5] * 0.45, f + L[2] * 0.26, a[2]], r: [w[5] * 0.42, w[5] * 0.7] }, { p: [a[0] + w[5] * 0.5, f + L[2] * 0.12, a[2] + w[5] * 0.3], r: [w[5] * 0.5, w[5] * 0.95] }, { p: [a[0] + w[5] * 0.48, f - 0.004, a[2] + w[5] * 0.45], r: [w[5] * 0.5, w[5] * 1.05] }], o.hoof!, { skin: n + 'F', seg: 7, flat: true, caps: true, crease: 35 }), a[0]);
  if (o.paw) { s.ball([a[0], f + w[5] * 0.45, a[2] + w[5] * 0.3], [w[5] * 0.95, w[5] * 0.6, w[5] * 1.15], o.paw, { skin: n + 'F', seg: 8, rows: 4 }); for (let i = 0; i < 4; i++) { const x = a[0] + (i - 1.5) * w[5] * 0.5; s.ball([x, f + w[5] * 0.3, a[2] + w[5] * 1.25], [w[5] * 0.28, w[5] * 0.34, w[5] * 0.4], o.paw, { skin: n + 'F', seg: 6, rows: 3 }); if (o.claws) s.horn([[x, f + w[5] * 0.42, a[2] + w[5] * 1.45], [x, f + w[5] * 0.45, a[2] + w[5] * 1.9], [x, f + 0.004, a[2] + w[5] * 2.25]], w[5] * 0.16, o.claws, { skin: n + 'F', seg: 4 }); } }
}
