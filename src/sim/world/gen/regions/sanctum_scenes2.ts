/** Das Versunkene Heiligtum: Szenen am Raumrand, Rastplätze der Stege und die Stadt im Wasser. Vorn (+z) liegt die Raummitte. */
import { TAU, clamp, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND as G, SOLID, sdBox, sdCircle, type MapCanvas } from '../canvas';
import type { Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { landmark } from './shared';
import { basin, depthOf, rear, turn } from './sanctum_scenes';

const WET = { ground: G.shallow };
// ---------------------------------------------------------------- Blickfänge
/** Versunkene Königsstatue: Das Wasser steht ihr bis zu den Knien, Korallen wachsen an einer Seite empor. */
export const king = (scale = 1) => (s: Stage) => {
  s.paint(4.2, G.shallow, 1); landmark(s, 'statue_giant', -1.4, 2.4, { ...WET, scale, rot: turn(s, 0.5) });
  s.put('coral', -3.1, 0.4, 0.4, { scale: 1.2 }); s.put('coral', -3.9, 1.3, 1, { scale: 0.7 }); s.put('vines', 2, 1); s.put('reeds', 3.2, 0.2); s.put('reeds', 3.7, 0.9); s.put('rubble', 3, -1.4, 0.7, { scale: 0.8 });
  s.put('candles', -0.7, 1.9); s.put('candles', 0.5, 2.2, 0, { light: false }); s.put('candles', 1.2, 1.7, 0, { light: false });
};
/** Gebrochener König: Nur der Rumpf steht noch, das Haupt liegt im Schlick. */
export const fallenKing = (s: Stage) => { s.paint(3.6, G.shallow, 1.1); landmark(s, 'statue_broken', -0.6, 0.9, { ...WET, scale: 1.7 }); s.put('rubble', 1.9, 0.6, 0.8); s.put('rubble', 2.7, -0.5, 0.2, { scale: 0.7 }); s.put('coral', -2, 0.1, 0, { scale: 0.9 }); s.put('reeds', -2.7, -0.8); s.put('vines', 0.9, 1.1); };
/** Gerippe eines Meerestiers, längst Teil der Halle. Der Schädel liegt zur Kamera hin und ist fest. */
export const leviathan = (s: Stage) => {
  s.paint(4.6, G.shallow, 1.2); const k = 1.65, head = (rot: number) => ({ x: s.x + Math.sin(s.rot + rot) * 3.2 * k, z: s.z + Math.cos(s.rot + rot) * 3.2 * k }), near = (r: number) => { const p = head(r); return (s.c.clear(p.x, p.z, 1.6, { solid: true }) ? 9 : 0) - depthOf(Math.atan2(p.x - s.x, p.z - s.z)); };
  const rot = [1.2, -1.2, 1.6, -1.6].reduce((a, b) => (near(b) > near(a) ? b : a)), n = s.c.props.length; landmark(s, 'giant_ribs', -0.8, 1, { ...WET, scale: k, rot });
  const rib = s.c.props[n]; if (rib?.kind === 'giant_ribs') { rib.variant = 1; for (const [t, r] of [[3.2, 1.25], [1.7, 0.8], [-1.7, 0.8]] as const) { const d = t * rib.scale; s.c.prop('bones', rib.x + Math.sin(rib.rot) * d, rib.z + Math.cos(rib.rot) * d, { collide: r * rib.scale * 0.8, inSolid: true, scale: 0.8 }); } }
  s.put('coral', -3.4, 1.1, 0, { scale: 1.1 }); s.put('coral', -4.2, 0.2, 1, { scale: 0.8 }); s.put('reeds', 3.1, 0.7); s.put('reeds', 3.8, -0.2); s.put('reeds', 2.7, 1.5); s.put('bones', 0.9, 2.1); s.put('crystal_blue', 1.7, 0.9, 0, { scale: 0.8 });
};
/** Glockenstuhl aus drei Bögen, der dritte ist gefallen. Die Ketten hängen noch, der Klang ist längst ertrunken. */
export const bells = (s: Stage) => {
  const t = turn(s, 0.6); basin(s, 2.2, 1.4, 0, 0.4); s.put('arch', 0, -0.4, t, { scale: 1.3 }); s.put('arch', -6.3, 0.6, 0.3 + t); s.put('arch_broken', 6.3, 0.5, -0.34 + t, { scale: 1.05 }); s.put('chain_pillar', -4.6, 1.5, 0.2, { scale: 0.8 }); s.put('chain_pillar', 4.7, 1.3, -0.2, { scale: 0.7 });
  s.put('rubble', 6, 1.9, 0.4, { scale: 0.8 }); s.put('urn', -2.4, 1.3); s.put('urn', -3, 1.8); s.put('candles', 1.9, 1.9); s.put('vines', -6.4, 1.6);
};
/** Zwei Pfeiler tragen noch eine Rippe des Gewölbes */
export const vault = (s: Stage) => { s.put('arch', 0, 0, turn(s), { scale: 1.2 }); s.put('pillar_broken', 3.3, 0.1); s.put('rubble', 4.2, 0.9, 0.3, { scale: 0.7 }); s.put('vines', -2.7, 0.4); s.put('vines', 2.4, 0.7); s.put('urn', -3.1, 0.6); };
/** Wassergeber der Pilger: Ein Riese und seine Diener gießen in eine lange Rinne, einem fehlt der Kopf. */
export const conduit = (s: Stage) => {
  basin(s, 5, 1.6, 0, 0.6); landmark(s, 'statue_giant', -1.8, 2.4, { ...WET, scale: 0.9, rot: turn(s, 0.35) }); for (const [lx, k] of [[-4.6, 'statue'], [3.4, 'statue_broken'], [5.6, 'statue']] as const) s.put(k, lx, -1.5 + Math.abs(lx) * 0.06, 0, { scale: 1.1 });
  s.put('pillar', -6.3, -1.1); s.put('pillar_broken', 6.2, -0.9); s.put('urn', -5.8, 2); s.put('urn', -5.2, 2.5); s.put('urn', 3.1, 2.7); s.put('table', 5.6, 2.3, 0.4); s.put('candles', -2.9, 2.4); s.put('reeds', 4.4, 1);
};
/** Thron der Flut: Stufen aus Platten, der König sitzt noch, die Wachen bröckeln. */
export const throne = (s: Stage) => {
  const p = s.w(0, 1.6); s.c.paint(sdBox(p.x, p.z, 3.4, 3.6, s.rot), p, 8, G.tile, 0.6); landmark(s, 'statue_giant', -1.2, 2.4, { scale: 1.12, ground: G.stone, rot: turn(s, 0.4) });
  s.put('statue', -4.4, 0.4, 0.3); s.put('statue_broken', 4.5, 0.7, -0.3, { scale: 1.1 }); s.put('brazier', -3, 1.9); s.put('banner_torn', 3.4, -1); s.put('banner_torn', -3.5, -1.2); s.put('coral', 5.5, 1.7, 0, { scale: 0.9 }); s.put('candles', 2.7, 2.2, 0, { light: false }); s.put('urn', 3.4, 2);
};
/** Tausend Kerzen in ungleichen Bögen vor dem Altar */
export const candleAltar = (s: Stage) => {
  s.paint(4, G.stone, 0.8); landmark(s, 'statue_giant', -3.4, 2.4, { ...WET, scale: 0.85 }); s.put('altar', 0, 0.2, 0, { scale: 1.3 }); s.put('brazier', -2.6, -0.4);
  for (const d of [2, 2.9, 3.8]) s.ring('candles', 4 + Math.round(d * 2), d + 0.2, { from: -1.5 + d * 0.06, to: 1.2, light: false }); s.put('candles', 1.7, 0.6); s.put('vines', 3, -1); s.put('urn', 2.4, -0.8); s.put('urn', 3, -0.2);
};
/** Kettenanker des Schachts */
export const anchor = (s: Stage) => { s.paint(3.6, G.stone, 1); landmark(s, 'monolith', -0.8, 1.2, { ground: G.stone, scale: 1.45, rot: turn(s) }); s.put('chain_pillar', -2.8, 0.2, 0.3, { scale: 1.1 }); s.put('chain_pillar', 3, -0.4, -0.2, { scale: 0.9 }); s.put('crystal_blue', 1.7, 0.7); s.put('skull_pile', -1.4, 1.3); s.put('candles', 0.4, 1.6, 0, { light: false }); };

// ---------------------------------------------------------------- Kleine Szenen
/** Taufbecken unter einer wachenden Figur */
export const baptistery = (s: Stage) => { basin(s, 2.2, 1.4, 0, 0.6); s.put('statue', 0, -1.8, 0, { scale: 1.1 }); s.put('candles', -1.7, -1.5); s.put('urn', -3.2, 0.4); s.put('urn', -3.3, 1.2); s.put('vines', 2.4, -1.4); s.put('reeds', 3.2, 0.2); };
/** Korallen haben einen Altar übernommen */
export const drownedAltar = (s: Stage) => { s.paint(3, G.shallow, 1); s.put('altar', 0, -0.9); s.put('crystal_blue', -1.9, -1.6, 0.3); s.put('coral', 2, -1.4, 0, { scale: 1.2 }); s.put('coral', 2.9, -0.4, 0, { scale: 0.8 }); s.put('coral', -2.9, -0.6, 0, { scale: 0.7 }); s.put('candles', -0.9, 0.5); s.put('vines', 1.1, 0.4); };
export const coralBed = (s: Stage) => {
  s.paint(3.2, G.shallow, 1.2); s.put('coral', 0, -1.2, 0, { scale: 1.5 }); s.put('coral', -1.8, -0.5, 1); s.put('coral', 1.7, -0.8, 2, { scale: 1.2 }); s.put('coral', 0.7, 0.7, 0.5, { scale: 0.7 }); s.put('crystal_blue', -0.7, 0.5, 0, { scale: 0.9 }); for (const [x, z] of [[-3, 0.4], [-2.6, -1.4], [2.9, -1.6], [3.3, 0.2]] as const) s.put('reeds', x, z); s.put('bones', -2.4, 1.2);
};
/** Lesepulte und Regale, deren Bücher zu Schlick geworden sind */
export const drownedShelves = (s: Stage) => { for (const [lx, r] of [[-4.2, 0.24], [-2.3, 0.06], [-0.5, 0], [2.9, -0.2]] as const) s.put('bookshelf', lx, -1.7 + Math.abs(lx) * 0.12, r + turn(s, 0.65)); s.put('table', 1.2, 0.2, 0.35); s.put('candles', 1.7, -0.8); s.put('rubble', 1.3, -1.7, 0.4, { scale: 0.7 }); s.put('urn', -1.7, 0.2); s.put('reeds', 4, -0.4); s.put('table', -3.2, 1.2, 1.2); };
/** Anleger: Planken, Handkarren, zurückgelassene Fracht */
export const ferry = (s: Stage) => {
  const p = s.w(0, -0.6); s.c.paint(sdBox(p.x, p.z, 4.6, 2.8, s.rot), p, 9, G.wood, 0.4); s.put('cart', -1.9, -1.3, 1.3); s.put('crate', 1.4, -1.9, 0.1, { variant: 2 }); s.put('crate', 3.2, -1.2, 0.5, { variant: 1, scale: 0.9 }); s.put('barrel', 1.4, -0.4, 0, { variant: 0 }); s.put('barrel', 2.3, 0.1, 0, { variant: 1 });
  s.put('lantern', -3.9, 0.7); s.put('chain_pillar', 4.6, -2, 0, { scale: 0.8 }); s.put('reeds', -4.4, -1.9); s.put('reeds', -3.7, -2.4);
};
/** Treibgut: was die letzte Fähre nicht mitnahm und das Wasser wiederbrachte */
export const flotsam = (s: Stage) => { s.paint(2.8, G.shallow, 1.2); s.put('log', -0.6, -0.8, 0.4); s.put('barrel', 1.6, -0.9, 0.7, { variant: 2 }); s.put('crate', 0.7, -1.9, 0.3, { variant: 1 }); for (const [x, z] of [[-2.4, -1.2], [-2, 0.4], [2.9, -0.3]] as const) s.put('reeds', x, z); s.put('coral', -1.6, -2, 0, { scale: 0.8 }); s.put('bones', 0.5, 0.7); };
/** Die letzten Beter: Grabsteine in Bögen durch den ganzen Raum, alle demselben König zugewandt (gedämpft, damit im Bild die Steinfläche zählt); `d` = seine Entfernung von der Mitte */
export const prayers = (x: RoomCtx, ang: number, d: number) => {
  const { c, room: r } = x, k = { x: r.x + Math.sin(ang) * d, z: r.z + Math.cos(ang) * d };
  for (let q = 5.4, row = 0; q < d + r.r - 1; q += 2.1, row++) for (let i = -4; i <= 4; i++) {
    const a = ang + Math.PI + ((i + (row % 2) / 2) * 2.3) / q + x.rng.range(-0.03, 0.03), px = k.x + Math.sin(a) * q, pz = k.z + Math.cos(a) * q, out = dist(px, pz, r.x, r.z);
    if (Math.abs(a - ang - Math.PI) > 1.15 || out < r.r * 0.5 || out > r.r - 1 || !x.rng.chance(0.8) || !c.clear(px, pz, 1.05)) continue; c.prop('gravestone', px, pz, { rot: BACK + clamp(wrapAngle(a + Math.PI - BACK) * 0.6, -0.65, 0.65) + x.rng.range(-0.1, 0.1), scale: x.rng.range(1.05, 1.3) });
  }
};
export const lastPrayer = (s: Stage) => { s.put('statue_broken', 0, -1.4, 0, { scale: 1.1 }); s.put('brazier', -1.8, -1.2); for (const [x, z] of [[-1.3, 0.8], [0.2, 1.1], [1.7, 0.6], [2.6, -0.3]] as const) s.put('gravestone', x, z, s.rng.range(-0.2, 0.2)); s.put('candles', 0.7, -0.3, 0, { light: false }); s.put('vines', 1.7, -1.4); };
export const reedBank = (s: Stage) => { s.paint(2.8, G.shallow, 1.2); s.ring('reeds', 7, 2.5, { from: 1.4, to: 4.9 }); s.put('rock_large', -1.4, -1.3, 0, { scale: 0.8 }); s.put('rock', 0.6, -1.5); s.put('mushroom_glow', 0.7, -0.4); s.put('bones', -0.6, 0.6); };
/** Säulenreihe, deren Mitte dem Wasser nachgegeben hat */
export const fallenColonnade = (s: Stage) => { for (const [lx, k] of [[-4.4, 'pillar'], [-1.6, 'pillar_broken'], [4.1, 'pillar']] as const) s.put(k, lx, -1 + Math.abs(lx) * 0.1); s.put('rubble', 0.6, -0.4, 0.6); s.put('rubble', 1.9, 0.2, 1.4, { scale: 0.8 }); s.put('vines', -3.4, -0.6); s.put('vines', 3.2, -0.5); };
/** Opfergaben, sauber aufgereiht und nie abgeholt */
export const offerings = (s: Stage) => { s.put('table', 0, -1.4); for (const i of [-2, -1, 1]) s.put('urn', i * 0.95, -0.2 - Math.abs(i) * 0.3); s.put('coffin', -2.7, -1.5, 0.4); s.put('candles', 0.3, -0.3); s.put('vines', 2.1, -1.4); };

/** Szenen auf den Rastplattformen der Stege. z = Laufrichtung; Hohes steht auf der hinteren Seite, vorn bleibt es niedrig. */
export const PLAZAS: ((s: Stage, r: number) => void)[] = [
  (s, r) => { const k = rear(s); s.put('arch', 0, 0, 0, { onLane: true }); s.put('chain_pillar', k * (r - 0.9), 1.2); s.put('candles', k * (r - 1.6), -1.6); s.put('rubble', -k * (r - 0.7), 1, 0, { scale: 0.65 }); },
  (s, r) => { const k = rear(s); s.put('statue', k * (r - 1.2), 0, -k * 1.57, { scale: 1.15 }); s.put('urn', k * (r - 1.6), 1.7); s.put('urn', k * (r - 1.3), 2.4); s.put('lantern', k * (r - 1.4), -2); s.put('vines', -k * (r - 1.1), 0.8); },
  (s, r) => { const k = rear(s); s.put('pillar', k * (r - 1.3), -1.9); s.put('pillar_broken', k * (r - 1.2), 1.6); s.put('rubble', -k * (r - 0.8), -1.1, 0.5, { scale: 0.7 }); s.put('brazier', k * (r - 1.1), 0); },
  (s, r) => { const k = rear(s); s.put('coral', k * (r - 1.1), 0.4, 0, { scale: 1.2 }); s.put('coral', k * (r - 1.8), 1.8, 0, { scale: 0.7 }); s.put('crystal_blue', k * (r - 1.3), -1.3); s.put('reeds', -k * (r - 1.3), 1.7); s.put('reeds', -k * (r - 1.5), -1.7); },
];

// ---------------------------------------------------------------- Umland
/** Nagt an Mauern: Lücken und Schutthaufen, damit nichts wie gestanzt wirkt. */
function erode(c: MapCanvas, x: number, z: number, reach: number) {
  c.each(sdBox(x, z, reach, reach), { x, z }, reach, 0, (i, px, pz) => { if (c.fill[i] !== SOLID.wall || !c.solid[i]) return; const n = c.noise(px, pz, 7, 41); if (n > 0.6) c.fill[i] = SOLID.water; else if (n > 0.48) c.fill[i] = SOLID.ruin; });
}
/** Bauwerke im freien Wasser: 0 Langhaus, 1 Rundbau des Riesen, 2 Aquädukt, 3 Kirchenschiff aus Rippenbögen. */
function sunkenTemple(c: MapCanvas, x: number, z: number, r: number, kind: number) {
  const wide = c.rng.chance(0.5), at = { x, z }, hw = wide ? r * 0.88 : r * 0.58, hd = wide ? r * 0.58 : r * 0.88, deco = { inSolid: true }, reach = r * 1.2 + 3, s = new Stage(c, c.rng, x, z, wide ? TAU / 4 : 0);
  const box = (w: number, d: number, fill: number, dx = 0, dz = 0, rough = 0) => c.tint(sdBox(x + dx, z + dz, w, d), at, reach, fill, rough), disk = (q: number, fill: number, rough = 0) => c.tint(sdCircle(x, z, q), at, reach, fill, rough);
  if (kind === 0) { // Dach und Vorderwand sind fort, hinten steht die Mauer
    box(hw + 3, hd + 3, SOLID.water); box(hw, hd, SOLID.wall); box(hw, hd, SOLID.water, 2.6, 2.6); box(hw * 0.4, hd * 0.35, SOLID.ruin, 0.8, 0.8, 1.4); erode(c, x, z, reach);
    const n = Math.floor((r * 0.88 - 2) / 4); for (let i = -n; i <= n; i++) if (c.rng.chance(0.72)) s.put(c.rng.chance(0.55) ? 'pillar' : 'pillar_broken', (wide ? 1 : -1) * -(r * 0.58 + 0.4), i * 4 + c.rng.range(-0.4, 0.4), 0, deco);
  } else if (kind === 1) { // der Riese steht noch über dem Wasser
    disk(r, SOLID.water); disk(r * 0.82, SOLID.wall); disk(r * 0.82 - 2.4, SOLID.water); disk(r * 0.3, SOLID.ruin, 1.2); erode(c, x, z, reach);
    s.put('statue_giant', 0, 0, wide ? -0.79 : 0.79, { ...deco, scale: 1.25 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + c.rng.range(-0.2, 0.2); s.put(i % 3 ? 'pillar_broken' : 'pillar', Math.sin(a) * r * 0.6, Math.cos(a) * r * 0.6, 0, deco); }
  } else if (kind === 2) { // Pfeiler einer Wasserleitung; ein Joch ist gefallen
    box(wide ? r + 2 : 5, wide ? 5 : r + 2, SOLID.water); const n = Math.floor(r / 6), gone = c.rng.int(-n + 1, n - 1);
    for (let i = -n; i < n; i++) { const m = s.sub(0, i * 6 + 3, TAU / 4); if (i === gone) { m.put('rubble', 0, 0, 0, deco); m.put('pillar_broken', 2, 0.6, 0, deco); } else m.put(i === gone + 1 ? 'arch_broken' : 'arch', 0, 0, 0, { ...deco, scale: 1.3 }); }
  } else { // Bögen führen auf eine Königsstatue zu
    box(wide ? r + 1 : 6, wide ? 6 : r + 1, SOLID.water, 0, 0, 1); const n = Math.floor((r * 2 - 6) / 5); for (let i = 0; i < n; i++) if (c.rng.chance(0.82)) s.put(c.rng.chance(0.7) ? 'arch' : 'arch_broken', c.rng.range(-0.3, 0.3), 5 - r + (i + 1) * 5, c.rng.range(-0.08, 0.08), { ...deco, scale: 1.35 });
    s.put('statue_giant', 0, 2.6 - r, 0, deco); s.put('coral', 2.8, 4 - r, 0, { ...deco, scale: 1.4 });
  }
}
/** Freie Wasserflächen suchen, größte zuerst, und mit Bauwerken besetzen. */
export function drownedCity(c: MapCanvas, p: Plan) {
  const spots: { x: number; z: number; d: number }[] = [], first = c.rng.int(0, 3);
  for (let z = 14; z < p.h - 13; z += 7) for (let x = 14; x < p.w - 13; x += 7) {
    let d = Math.min(x, z, p.w - x, p.h - z) - 6; for (const r of p.rooms) d = Math.min(d, dist(x, z, r.x, r.z) - r.r - 6);
    if (d > 9) for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) d = Math.min(d, dist(x, z, l.pts[i]!.x, l.pts[i]!.z) - 7);
    if (d > 9) spots.push({ x, z, d });
  }
  for (let n = 0; n < 7 && spots.length; n++) {
    spots.sort((a, b) => b.d - a.d); const s = spots[0]!; if (s.d <= 9) break; const r = Math.min(s.d, 16); sunkenTemple(c, s.x, s.z, r, (first + n) % 4);
    for (const o of spots) o.d = Math.min(o.d, dist(o.x, o.z, s.x, s.z) - r - 6);
  }
}
/** Umfassung der Anlage: Riffe, dazwischen Reste der alten Seemauer. */
export function precinct(c: MapCanvas) {
  for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) {
    const d = Math.min(x, z, c.w - 1 - x, c.h - 1 - z); if (d > 9) continue; const n = c.noise(x, z, 26, 13), i = z * c.w + x;
    if (n < 0.46) { if (d < 3 + (0.46 - n) * 16 + c.noise(x, z, 6, 14) * 3) c.fill[i] = SOLID.cliff; } else if (d >= 1 && d <= 3 + c.noise(x, z, 5, 15)) c.fill[i] = n > 0.7 ? SOLID.water : c.noise(x, z, 8, 16) > 0.58 ? SOLID.ruin : SOLID.wall;
  }
}
