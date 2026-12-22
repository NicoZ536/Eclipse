/** Der Tempel unter dem Wald: überwachsene Reste, durchgehende Pflasterwege und Lichtmaß. Vorn (+z) liegt immer die Raummitte. */
import { TAU, clamp, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { landmark, wall } from './shared';
import type { Track } from './woods_scenes';

const G = GROUND;
/** Pfeiler, wie die Zeit ihn übrig ließ: aufrecht, gestürzt oder nur noch eine Lücke */
const shaft = (s: Stage, x: number, z: number, whole = 0.4) => { const q = s.rng.next(); if (q < 0.86) s.put(q < whole ? 'pillar' : 'pillar_broken', x + s.rng.range(-0.25, 0.25), z + s.rng.range(-0.25, 0.25), s.rng.range(-0.2, 0.2), { scale: s.rng.range(0.9, 1.15) }); else s.put('rubble', x, z); };

// ------------------------------------------------------------ Umgebung

/** Freie Richtungen hinten und seitlich; vorn würde Hohes die Lichtung verdecken. */
export const high = (x: RoomCtx) => { const l = x.spots.filter((a) => Math.cos(a - BACK) > -0.3); return l.length ? l : x.spots.slice(0, 1); };
/** Tempelbezirk hinter der Lichtung: Statt Wald stehen dort überwachsene Mauern, Säulen und Bögen. */
export function precinct(x: RoomCtx, ang: number, half = 0.7, depth = 6) {
  const r = x.room; x.c.tint((px, pz) => Math.max(Math.hypot(px - r.x, pz - r.z) - r.r - depth, (Math.abs(wrapAngle(Math.atan2(px - r.x, pz - r.z) - ang)) - half) * r.r), r, r.r + depth + 2, SOLID.ruin, 1.5);
}
/** Entlang eines Tempelwegs tritt immer wieder Mauerwerk aus dem Wald. */
export function flankRuins(c: MapCanvas, l: GenLink) { for (const q of l.trail) if (c.noise(q.x, q.z, 13, 51) > 0.5) c.tint(sdCircle(q.x, q.z, l.width / 2 + 4.5), q, l.width / 2 + 7, SOLID.ruin, 1.6); }
/** Was hinter dem Rand zwischen den Stämmen steht; nie dort, wo es eine begehbare Stelle einengt. */
export function backdrop(x: RoomCtx, n: number) {
  const { c, rng } = x, first = rng.int(0, 3);
  for (let i = 0; i < n; i++) {
    const a = BACK + ((i + 0.5) / n - 0.5) * 2.7 + rng.range(-0.15, 0.15), d = wall(x, a), s = x.at(a, d + 3), kind = (['pillar', 'arch_broken', 'statue_broken', 'pillar_broken'] as const)[(first + i) % 4]!;
    let ok = c.inside(s.x, s.z, 5); if (ok) c.each(sdCircle(s.x, s.z, 1.9), s, 3, 0, (j) => { if (!c.solid[j] || (c.fill[j] !== SOLID.forest && c.fill[j] !== SOLID.ruin)) ok = false; }); if (!ok) continue;
    s.put(kind, 0, 0, rng.range(-0.3, 0.3), { inSolid: true, tall: true, scale: 1.1 }); if (i % 2) s.put('vines', 0.6, 0.7, 0, { inSolid: true });
  }
}

// ------------------------------------------------------------ Tempelreste als Szenen

/** Freitreppe zu einem Tor, hinter dem nur noch Wald liegt */
export const templeFront = (s: Stage) => {
  s.paint(3.6, G.stone, 1.8, 0.4, 0.6); s.put('arch', 0, -2.6, 0, { inSolid: true, scale: 1.1 }); s.put('stairs', 0, -0.6, 0, { collide: 1.35, variant: s.rng.int(0, 1) });
  shaft(s, -3.1, -1.5, 0.8); shaft(s, 3.3, -1.2); shaft(s, -3.7, 1.3, 0.2); s.put('rubble', 2.7, 1.5, 0.6); s.put('statue_broken', 5, -0.6, -0.5); s.put('candles', -1.9, 1.3); s.put('vines', 1.9, 0.8); s.put('roots', -2.3, 0.4); s.put('fern', 3.9, 0.7);
};
/** Ein Gott, dessen Namen der Wald behalten hat */
export const mossIdol = (s: Stage) => {
  s.paint(3.4, G.stone, 1.6, -0.4, 1); landmark(s, 'statue_giant', -1, 2.4, { scale: 0.85, ground: G.moss }); s.ring('roots', 5, 3, { from: -1.5, to: 1.1 }); shaft(s, -4, 0.4, 0.6); s.put('pillar_broken', 3.9, -0.4, 0.3); s.put('rubble', 3.3, 1.9);
  s.put('candles', -0.9, 2.5); s.put('candles', 0.6, 2.9, 0, { light: false }); s.put('urn', 1.7, 2.4); s.put('fern', -2.7, 2.2); s.put('vines', 1.1, 1.5);
};
/** Säulenreihe mit Lücken; dahinter liegt noch ein Stück Mauer */
export const colonnade = (s: Stage) => {
  s.paint(2.2, G.stone, 1.3, -2.4, 0); s.paint(1.9, G.stone, 1.3, 2, 0.4); const gap = s.rng.int(-1, 1);
  for (let i = -2; i <= 2; i++) if (i !== gap) shaft(s, i * 2, -0.9 - Math.abs(i) * 0.2, 0.5); else { s.put('rubble', i * 2, -0.4); s.put('fern', i * 2 + 0.6, -1.2); }
  s.put('wall_ruin', -2.6, -2.9, 0.1, { inSolid: true }); s.put('vines', 0.8, -0.2); s.put('roots', -3, 0.6); s.put('bush', 3.4, 0.6);
};
/** Seitenportal, halb eingestürzt; jemand stellt noch immer eine Laterne hin */
export const sidePortal = (s: Stage) => { s.paint(2.5, G.stone, 1.4, 0, 0.3); s.put('arch_broken', 0, -1.1, 0.12, { inSolid: true }); s.put('wall_ruin', -3.7, -1.3, 0.15, { inSolid: true }); s.put('statue_broken', 3.4, -0.6, -0.4); s.put('lantern', 2.1, 0.7); s.put('rubble', -2.4, 0.5); s.put('fern', 0.7, -0.4); s.put('vines', -1.7, -0.4); };
/** Altes Baumgesicht, das eine Säule verschluckt; vor seinem Mund brennen Kerzen */
export const faceTree = (s: Stage) => {
  s.paint(3.8, G.moss, 1.4, 0, 1); landmark(s, 'tree_giant', -0.6, 2, { scale: 1.2, ground: G.moss }); s.ring('roots', 6, 3, { from: -1.5, to: 1.5 }); s.put('pillar_broken', -3.3, 0.2, 0.5); shaft(s, 3.5, -0.6, 0.7); s.put('stairs', 3.6, 1.7, -0.7, { collide: 0.9, scale: 0.7, variant: 1 });
  s.put('candles', 0.4, 2.3); s.put('mushroom_glow', -2, 2.1); s.put('mushroom_glow', -2.7, 1.5, 0, { light: false }); s.put('skull_pile', 1.2, 2.2);
};
/** Kirchenschiff: zwei ungleiche Pfeilerreihen, Außenmauern mit Lücken. `half` = halbe Länge. */
export function nave(s: Stage, half: number) {
  for (const k of [-1, 1]) {
    for (let z = -half + 2.6, i = 0; z <= half - 2; z += 3.3, i++) { if (s.rng.chance(k > 0 ? 0.72 : 0.9)) shaft(s, k * 5.2, z, k > 0 ? 0.3 : 0.65); if (i % 2 === (k > 0 ? 0 : 1)) s.put('wall_ruin', k * 7.9, z + 1.4, 1.57 + s.rng.range(-0.1, 0.1)); }
    s.put('vines', k * 5.8, k * 2.7); s.put('roots', k * 6.4, -k * 3.6);
  }
}

// ------------------------------------------------------------ Pflasterwege

const PAVE: Record<Track, number> = { cart: G.path, hollow: G.path, procession: G.stone, temple: G.stone, moss: G.moss };
/** Radius, den der Weg in einem Raum umgeht statt durchquert */
const hubOf = (r: GenRoom) => (r.slot === 'boss' ? 5.6 : r.core ? r.core + 2.2 : r.slot === 'camp' ? 3 : 0);
/** Pflaster führt sichtbar von Ausgang zu Ausgang: quer durch die Lichtung oder um ihr Wahrzeichen herum. Moos frisst Lücken hinein. */
export function paving(c: MapCanvas, p: Plan, tracks: Map<GenLink, Track>) {
  const before = c.ground.slice(), free = (g: number) => g === G.grass || g === G.moss || g === G.dirt || g === G.path;
  for (const l of [...p.links].reverse()) {
    if (l.kind === 'secret') { c.paintPath(l.trail, 0.4, G.moss, 1); continue; } // der Geheimpfad verrät sich nicht
    const t = tracks.get(l)!, main = l.kind === 'main', a = hubOf(l.a), b = hubOf(l.b), run = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) >= a && dist(q.x, q.z, l.b.x, l.b.z) >= b);
    c.paintPath(run, main ? 1.6 : 1, t === 'hollow' && !main ? G.dirt : PAVE[t], 0.9);
  }
  for (const r of p.rooms) {
    const h = hubOf(r), main = p.links.filter((l) => l.kind !== 'secret' && (l.a === r || l.b === r)); if (!h || r.slot === 'boss' || main.length < 2) continue;
    const at = main.map((l) => { const q = (l.a === r ? l.pts : [...l.pts].reverse()).find((o) => dist(o.x, o.z, r.x, r.z) >= h)!; return Math.atan2(q.x - r.x, q.z - r.z); }).sort((u, v) => u - v);
    const gaps = at.map((u, i) => (i + 1 < at.length ? at[i + 1]! : at[0]! + TAU) - u), skip = gaps.indexOf(Math.max(...gaps));
    at.forEach((u, i) => { if (i === skip) return; const n = Math.max(2, Math.ceil(gaps[i]! * 3)), arc: Pt[] = []; for (let k = 0; k <= n; k++) { const v = u + (gaps[i]! * k) / n; arc.push({ x: r.x + Math.sin(v) * h, z: r.z + Math.cos(v) * h }); } c.paintPath(arc, 1.1, G.path, 0.5); });
  }
  for (let i = 0; i < before.length; i++) if (c.ground[i] !== before[i]) { const x = i % c.w, z = (i / c.w) | 0; if (!free(before[i]!)) c.ground[i] = before[i]!; else if (c.noise(x, z, 3.6, 61) > 0.76) c.ground[i] = G.moss; }
}

// ------------------------------------------------------------ Lichtmaß

/** Wenige klare Lichtflecken statt Leuchten auf allem: schwache Lichter neben stärkeren derselben Farbe entfallen, der Rest bleibt unter `max`. */
export function dim(c: MapCanvas, max: number) {
  const warm = (h: string) => { const n = parseInt(h.slice(1), 16); return n >> 16 > (n & 255); }, kept: typeof c.lights = [];
  for (const l of [...c.lights].sort((a, b) => b.intensity - a.intensity)) { const near = clamp(l.range * 0.62, 2.5, 5), w = warm(l.color); if (!kept.some((o) => warm(o.color) === w && dist(o.x, o.z, l.x, l.z) < near)) kept.push(l); }
  c.lights = kept.slice(0, max);
}
