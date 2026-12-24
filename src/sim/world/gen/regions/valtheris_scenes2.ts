/** Valtheris: Hofböden, Straßenzüge, Bodensiegel und die großen Formen (Apsis, Häuserzeilen, Gerippe, Glockenturm). */
import { exact as Math } from '../../../../core/exact';
import { TAU, lerp, hypot } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { Court, NICHES, QUARTER, REAR, VIOLET, type Scene } from './valtheris_scenes';

const G = GROUND;
export const octDist = (u: number, v: number) => Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.7071);

// ------------------------------------------------------------ Straßen und Hofböden
/** Belag einer Verbindung: Königsstraßen sind plattiert, Gassen ausgetreten. */
export const paving = (l: GenLink) => (l.kind === 'main' ? G.tile : G.path);
/** Eckpunkte eines Straßenzugs */
export const bends = (pts: Pt[]): Pt[] => pts.filter((q, i) => { const p = pts[i - 1], n = pts[i + 1]; return !p || !n || Math.abs((q.x - p.x) * (n.z - q.z) - (q.z - p.z) * (n.x - q.x)) > 0.01; });
/** Zellen eines rechtwinkligen Straßenzugs mit scharfen Ecken. */
export function street(c: MapCanvas, line: Pt[], half: number, fn: (i: number) => void) {
  for (let k = 1; k < line.length; k++) { const a = line[k - 1]!, b = line[k]!, m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    if (Math.abs(a.x - b.x) > 0.01 && Math.abs(a.z - b.z) > 0.01) { const len = hypot(a.x - b.x, a.z - b.z) / 2 + half * 0.6; c.each(sdBox(m.x, m.z, half, len, Math.atan2(b.x - a.x, b.z - a.z)), m, len + half + 1, 0, fn); continue; } // schräg, nur in Auftragsabschnitten
    const hw = Math.abs(a.x - b.x) / 2 + half, hd = Math.abs(a.z - b.z) / 2 + half; c.each(sdBox(m.x, m.z, hw, hd), m, Math.max(hw, hd) + 1, 0, fn); }
}
/** Rauschen an einer Zelle */
export const grain = (c: MapCanvas, i: number, size: number, salt: number) => c.noise(i % c.w, (i / c.w) | 0, size, salt);

/** Führt die Straßen von jedem Ausgang bis zur Mitte: ausgefranst, mit Lücken, ab `stop` Metern vor der Mitte zu Ende. */
export function ways(x: RoomCtx, stop = 0) {
  const { c, room: r } = x, own = x.plan.links.filter((l) => l.kind !== 'secret' && (l.a === r || l.b === r)).sort((a, b) => (a.kind === 'main' ? 1 : 0) - (b.kind === 'main' ? 1 : 0));
  for (const l of own) for (const half of [3, 2]) street(c, bends(l.pts), half, (i) => {
    if (c.solid[i] || c.owner[i] !== r.id + 1 || (stop && hypot((i % c.w) + 0.5 - r.x, ((i / c.w) | 0) + 0.5 - r.z) < stop)) return;
    if (half === 3 ? grain(c, i, 2.8, 61) > 0.62 && c.ground[i] !== G.tile : grain(c, i, 3.4, 62) < 0.8) c.ground[i] = half === 3 ? (l.kind === 'main' ? G.stone : c.ground[i]!) : paving(l);
  });
}
/** Gewachsener Hofboden: ruhige Fläche `base`, am Rand und in großen Flecken `rim`, darüber die Straßen. */
export const grown = (base: number, rim: number, depth = 3, stop = 0) => (x: RoomCtx) => {
  const { c, room: r } = x;
  new Court(x).pave((u, v, wall) => { const px = Math.floor(r.x + u), pz = Math.floor(r.z + v); return wall < depth * (0.3 + c.noise(px, pz, 5, 63) * 1.4) || c.noise(px, pz, 12, 64) > 0.76 ? rim : base; });
  ways(x, stop);
};
/** Gebauter Platz oder Boden eines Hauses: Belag, der zur Wand hin unter Bewuchs verschwindet. */
export const built = (base: number, rim: number, depth = 2) => (x: RoomCtx) => {
  const { c, room: r } = x;
  new Court(x).pave((u, v, wall) => { const px = Math.floor(r.x + u), pz = Math.floor(r.z + v); return wall < depth * c.noise(px, pz, 4, 65) * 1.6 || c.noise(px, pz, 8, 66) > 0.8 ? rim : base; });
};
/** Runder, ausgebrochener Platz in der Hofmitte */
export function plaza(x: RoomCtx, radius: number, ground: number) {
  const { c, room: r } = x; c.each(sdCircle(r.x, r.z, radius), r, radius + 3, 1.3, (i, _x, _z, d) => { if (!c.solid[i] && c.owner[i] === r.id + 1 && !(d > -2.5 && grain(c, i, 3, 67) > 0.7)) c.ground[i] = ground; });
}
/** Schwarze Sonne als Bodensiegel: dunkle Scheibe, heller Reif, Strahlen wechselnder Länge, einige abgebrochen. */
export function blackSun(x: RoomCtx, disc: number, reach: number, rays: number, turn: number) {
  const { c, room: r } = x, step = TAU / rays, rim = disc + 1.2, len = Array.from({ length: rays }, (_, k) => (rim + (reach - rim) * (k % 2 ? 0.62 : 1)) * (x.rng.chance(0.2) ? 0.78 : x.rng.range(0.92, 1.04)));
  c.each(sdCircle(r.x, r.z, reach + 1), r, reach + 2, 0, (i, px, pz) => {
    if (c.solid[i] || c.owner[i] !== r.id + 1) return; const dx = px - r.x, dz = pz - r.z, d = hypot(dx, dz);
    if (d < disc) { c.ground[i] = G.corrupted; return; } if (d < rim) { c.ground[i] = G.tile; return; }
    const a = (Math.atan2(dx, dz) - turn + TAU * 2) / step, k = Math.round(a), l = len[k % rays]!; if (d < l && Math.abs(a - k) * step * d < lerp(1, 0.45, (d - rim) / (l - rim))) c.ground[i] = G.tile;
  });
}

// ------------------------------------------------------------ Mauern
/** Höhlt hinten im Bild eine Apsis in die Mauer, wo weder Tür noch fremder Weg liegt. */
export function apse(x: RoomCtx, half: number, depth: number, ground: number) {
  const h = new Court(x), { c, room: r } = x;
  for (const k of x.rng.shuffle([...REAR])) for (const t of [0, 2, -2, 4, -4, 6, -6]) {
    if (Math.abs(t) + half + 1 > h.half(k) || !h.solid(k, t, half + 0.5)) continue;
    const s = h.wall(k, t, -(depth - 2) / 2), hd = (depth + 2) / 2; let ok = c.inside(s.x, s.z, depth + half + 4);
    c.each(sdBox(s.x, s.z, half + 3, hd + 3, s.rot), s, half + depth + 6, 0, (i) => { if (!c.solid[i] && c.owner[i] !== r.id + 1) ok = false; }); if (!ok) continue;
    c.each(sdBox(s.x, s.z, half + 2, hd + 2, s.rot, 1.5), s, half + depth + 5, 0, (i) => { if (c.solid[i]) c.fill[i] = SOLID.wall; });
    c.carve(sdBox(s.x, s.z, half, hd, s.rot, 1.2), s, half + depth + 3, ground); NICHES.set(r, { k, t, half, depth }); return;
  }
}
/** Eingestürzte Stellen: vorn bricht eine Ecke weg (Schutt oder Tiefe), an den Seiten liegen Mauern im Hof. */
export function collapse(c: MapCanvas, r: { id: number; x: number; z: number }, hw: number, hd: number, front: number) {
  const bite = (px: number, pz: number, size: number, fill: number) => c.each(sdCircle(px, pz, size), { x: px, z: pz }, size + 2, 1, (i) => { if (c.owner[i] === r.id + 1) { c.solid[i] = 1; c.fill[i] = fill; } });
  bite(r.x + hw, r.z + hd, c.rng.range(3, 4.6), front);
  for (const k of [0, 1, 2, 3]) if (c.rng.chance(0.55)) { const side = k % 2, a = k * QUARTER, t = (c.rng.chance(0.5) ? 1 : -1) * (side ? hd : hw) * c.rng.range(0.5, 0.95), d = (side ? hw : hd) + 0.6; bite(r.x + Math.sin(a) * d + (side ? 0 : t), r.z + Math.cos(a) * d + (side ? t : 0), c.rng.range(1.5, 2.4), k < 2 ? front : SOLID.ruin); }
}
/** Häuserzeile an Wand `k`: Fassaden stehen in der Mauerflucht und blicken in den Hof. */
export function facadeRow(h: Court, k: number, from: number, to: number, front?: (s: Stage, i: number) => void) {
  for (let t = from + 2.9, i = 0; t <= to - 2.5; t += 5.9, i++) if (h.solid(k, t, 2.4)) { const s = h.wall(k, t + h.x.rng.range(-0.3, 0.3), -1.5); if (s.put('house_ruin', 0, 0, h.x.rng.range(-0.05, 0.05), { inSolid: true, scale: h.x.rng.range(0.92, 1.05) })) front?.(s, i); }
}
/** Von außen verschlossene Tür: Schutt vor der Schwelle, davor Kerzen der Nachbarn. `s` steht in der Hausmitte. */
export const sealedDoor = (s: Stage, i = 0) => { s.put('rubble', -0.9, 2.7, 0.3, { collide: 0, scale: 0.85 }); s.put('candles', 0.2, 3.3, 0, i % 2 ? { light: VIOLET, collide: 0 } : { collide: 0 }); if (i % 2) s.put('banner_torn', -2.7, 3); else s.put('crate', 1.9, 3.5, 0.3); s.put(i % 3 ? 'barrel' : 'urn', 2.7, 3.2); };
/** Häuserblock, der als Insel in den Hof ragt und ihn zur Gasse verengt; `sx`/`sz` = Ecke. */
export function block(x: RoomCtx, sx: number, sz: number, w: number, d: number, fill: number = SOLID.ruin) {
  const h = new Court(x), cx = x.room.x + sx * (h.hw - w / 2), cz = x.room.z + sz * (h.hd - d / 2); h.mask(sdBox(cx, cz, w / 2, d / 2, 0, 1), fill, 0.5); return { x: cx, z: cz };
}

// ------------------------------------------------------------ Szenen
/** Platz für den Blickfang: Apsis, sonst Stirnwand hinten, sonst schräg in der hinteren Ecke */
export function focus(x: RoomCtx, inset: number): { s: Stage; corner: boolean } { const h = new Court(x), s = h.head(inset); return s ? { s, corner: false } : { s: x.at(Math.PI * 1.25, Math.min(h.hw, h.hd) * 1.414 - inset - 1.8), corner: true }; }
/** ein großes Stück, zwei Lichter, ungleiche Begleiter */
export const bench = (s: Stage, corner: boolean) => { // Richterbank unter dem Standbild mit verbundenen Augen
  s.put('statue_giant', 0, 0.4, 0, { scale: 0.85 }); for (const k of [-1, 1]) { s.put('banner', k * 2.9, -0.4, 0, { scale: 1.3 }); s.put('table', k * 3.1, 4.3, Math.PI - k * 0.12); s.put('brazier', k * 4.1, 2, 0, { scale: 1.1 }); }
  s.put('stairs', 0, 3.7); if (!corner) { s.put('statue', -6.1, 4.6, 0.35); s.put('statue_broken', 6.2, 4.7, -0.5); } s.put('candles', -1.9, 5.3, 0, { light: false });
};
/** Der Sternenpfeiler, an dem der Astronom den Tag der Finsternis errechnete */
export const starPillar = (s: Stage) => { s.put('monolith', 0, 0, 0, { inSolid: true, scale: 1.6 }); for (const k of [-1, 1]) s.put('chain_pillar', k * 2.6, 0.7, 0, { scale: k < 0 ? 1.15 : 0.95 }); s.put('eclipse_shard', 1.9, 2.4); s.put('rune_stone', -2, 2.5, 0.3); s.put('candles', 0.2, 2.2); };
export const oathTomb = (s: Stage) => { s.put('statue', 0, -0.2, 0, { scale: 1.55 }); for (const k of [-1, 1]) { s.put('coffin', k * 2.1, 0.6, QUARTER + k * 0.06); s.put('brazier', k * 2, 2.5); } s.put('urn', -1.1, 1.3); s.put('skull_pile', 1.2, 1.7); };
/** Gerippe eines Kolosses, der die Stadt nie verließ: Rückgrat längs der Wand, Schädel im Hof */
export const colossus: Scene = (s, o) => {
  s.paint(5, G.ash, 2); s.put('giant_ribs', o * 1.4, -1.5, -o * 0.9, { inSolid: true, scale: 1.4, variant: 1 }); s.put('skull_pile', -o * 2.6, 1.9, 0, { scale: 1.3 }); s.put('skull_pile', o * 3, 2.3); s.put('bones', -o * 1, 2.8, 0, { scale: 1.3 }); s.put('banner_torn', o * 3.3, -3.2, 0.2, { scale: 1.2 }); s.put('candles', -o * 2, 2.9);
  s.litter(['bones'], 5, 2.6, -o * 2.2, 2.2, { collide: 0 });
};
/** Knochen, von Räumern sortiert und nie abgeholt */
export const boneHeap: Scene = (s, o) => { s.paint(3.2, G.ash, 1.8); s.put('skull_pile', o * 1.4, -1.4, 0, { scale: 1.5 }); s.put('skull_pile', o * 2.6, 0, 0, { scale: 1.1 }); s.put('cart', -o * 1.3, -1.7, o * 0.5); s.put('bones', -o * 0.4, 0.5, 0, { scale: 1.2 }); s.put('gravestone', -o * 2.8, 0.4, 0.3); s.litter(['bones'], 5, 3.2, 0, 0, { collide: 0 }); };
/** Flaches Gebein und Schilde: liegt vorn, verdeckt nichts */
export const boneDrift: Scene = (s, o) => { s.paint(3.4, G.ash, 1.8); s.put('skull_pile', o * 1.8, -1.6); s.put('rubble', o * 2.7, -0.4, 0, { scale: 0.8 }); s.litter(['bones', 'bones', 'skull_pile'], 8, 3.4, 0, -0.4, { collide: 0 }); };
/** Glockenturm; Glocke und Mauerkrone liegen in Fallrichtung am Boden */
export const bellTower: Scene = (s, o) => { s.paint(4.6, G.dirt, 1.4); s.put('tower_ruin', o * 0.3, -0.3, -o * 0.2, { inSolid: true, scale: 1.25 }); s.put('wall_ruin', -o * 2.9, 1.6, 0.9); s.put('rubble', -o * 1.3, 3.4); s.put('rubble', o * 1.6, 3.7, 0, { scale: 0.8 }); s.put('chain_pillar', -o * 3.2, -2.2, 0.4); s.put('vines', -o * 1.2, -3.4); };
/** Niedriger Schutt mit Hausrat: Vordergrund ohne Höhe */
export const debris: Scene = (s, o) => { s.paint(3, G.dirt, 1.5); s.put('rubble', o * 2, -2.2); s.put('rubble', -o * 0.6, -2.7, 1, { scale: 0.8 }); s.put('crate', o * 2.8, -0.6, 0.4); s.put('urn', -o * 1.8, -1.7); s.put('barrel', o * 1.1, -0.9, 0.5); s.litter(['fern', 'bones'], 4, 2.8, 0, -0.6, { collide: 0 }); };
