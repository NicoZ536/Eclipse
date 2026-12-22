/** Das Versunkene Heiligtum: Achtecke und Rundbecken, verbunden durch gerade Stege über offenes Wasser. */
import { TAU, dist } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import * as S from '../scenes';
import { Stage } from '../stage';
import type { RegionGen, RoomModule } from './types';
import { landmass, scatter } from './shared';
import * as T from './sanctum_scenes';

const G = GROUND, TEAL = '#58d8d0';

const fights: RoomModule[] = [
  { name: 'Becken der Stummen Beter', core: 4.2,
    shape: (x) => { T.ring(x, 3, 6.4, G.shallow); T.avenues(x, 1.6, G.tile); T.deep(x, 0, 4.2, SOLID.water); },
    dress: (x) => { x.mid(x.exits[0]!).put('statue_giant', 0, 0, 0, { inSolid: true, scale: 0.95 }); x.mid().ring('candles', 8, 4.9, { light: false }); x.scenes(x.room.r - 3, T.lastPrayer, T.offerings); T.around(x, 8, x.room.r - 1.6, (s, i) => s.put(i % 2 ? 'urn' : 'statue', 0, 0)); } },
  { name: 'Halle der Stillen Glocken',
    shape: (x) => { T.band(x, 1.6, 3, G.moss, 0.6); x.mid().paint(3.4, G.stone, 0); x.mid().paint(2.2, G.shallow, 0); },
    dress: (x) => { T.around(x, 4, x.room.r - 4, T.bellArch, 0.5); T.around(x, 10, x.room.r - 1.3, (s, i) => s.put(i % 3 ? 'pillar' : 'pillar_broken', 0, 0)); } },
  { name: 'Säulenwald im Flachwasser',
    shape: (x) => { T.band(x, 1.6, 99, G.shallow); T.avenues(x, 1.8, G.tile); x.mid().paint(3.6, G.tile, 0); },
    dress: (x) => { const n = Math.floor((x.room.r - 1) / 3.9); for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) { const d = Math.hypot(i, k) * 3.9; if (d > 5 && d < x.room.r - 1.2) { const s = x.mid().sub(i * 3.9, k * 3.9); s.put(s.rng.chance(0.62) ? 'pillar' : 'pillar_broken', 0, 0); if (s.rng.chance(0.3)) s.put('reeds', 1.1, 0.4); } } x.scenes(x.room.r - 2.6, (s) => s.put('crystal_blue', 0, 0), (s) => s.put('crystal_blue', 0, 0), T.reedBank); } },
  { name: 'Garten der Blauen Korallen',
    shape: (x) => { T.band(x, 0, 99, G.moss); T.band(x, 0, 1.2, G.stone); T.avenues(x, 1.5, G.stone); },
    dress: (x) => { x.scenes(x.room.r - 3.2, T.coralBed, T.coralBed, T.reedBank, T.coralBed); x.rim(9, x.room.r - 1.2, (s, i) => s.put(i % 3 ? 'coral' : 'rock', 0, 0, 0, { scale: 0.8 })); } },
  { name: 'Waschhaus der Pilger', core: 2,
    shape: (x) => { for (const a of T.sym(x, 4, 0.5)) T.basin(x.at(a, x.room.r * 0.62), 2.6, 1.8); T.ring(x, 2.2, 3, G.stone); T.ring(x, 3, 4, G.shallow); T.band(x, 1.4, 2.4, G.moss, 0.5); T.avenues(x, 1.6, G.tile); },
    dress: (x) => { T.around(x, 4, x.room.r * 0.62, (s, i) => { s.put('statue', 0, -3); for (const k of [-1, 1]) { s.put('pillar', k * 3.4, -2.1); s.put('urn', k * 1.3, -2.8); } s.put(i % 2 ? 'table' : 'urn', 3.5, 0.6, 1.57); s.put('candles', -3.3, 1.6); }, 0.5); x.mid().put('well', 0, 0, 0, { scale: 1.1 }); x.mid().ring('candles', 6, 2, { light: false }); x.rim(12, x.room.r - 1.2, (s, i) => { if (i % 3) s.put('pillar', 0, 0); else { s.put('banner_torn', 0, 0); s.put('urn', 1, 0.3); } }, 0.24); } },
  { name: 'Das Gezeitenrad', core: 1.5,
    shape: (x) => { const r = x.room.r; T.ring(x, 3.9, 5.6, G.shallow); T.ring(x, 7, r - 1.9, G.shallow); for (let i = 0; i < 8; i++) { const s = x.at((i / 8) * TAU, 7); x.c.paint(sdBox(s.x, s.z, 0.6, 4.4, s.rot), s, 6, G.tile); } T.avenues(x, 1.6, G.tile); x.mid().paint(3, G.stone, 0); },
    dress: (x) => { x.mid().put('obelisk', 0, 0, 0, { scale: 1.4 }); for (let i = 0; i < 8; i++) { const s = x.at((i / 8) * TAU, x.room.r - 1.8); s.put('rune_stone', 0, 0); if (i % 2) s.put('candles', 0.9, 0.7); } T.around(x, 8, x.room.r - 4, (s, i) => i % 2 ? s.put('coral', 0, 0, 0, { scale: 0.7 }) : s.put('crystal_blue', 0, 0)); } },
  { name: 'Versunkenes Skriptorium',
    shape: (x) => { T.band(x, 1.6, 3.4, G.shallow); T.ring(x, 0, 4.4, G.stone); T.ring(x, 0, 3.2, G.tile); T.ring(x, 0, 1.4, G.shallow); T.avenues(x, 1.6, G.tile); },
    dress: (x) => { x.scenes(x.room.r - 3.6, T.drownedShelves, S.library, T.drownedShelves); T.around(x, 8, x.room.r - 1.3, (s, i) => s.put(i % 2 ? 'pillar' : 'candles', 0, 0)); } },
  { name: 'Kai der Letzten Fähre',
    shape: (x) => { T.band(x, 0, 2.4, G.wood); T.avenues(x, 1.5, G.stone); },
    dress: (x) => { x.scenes(x.room.r - 3.4, T.ferry, S.sunkenBoats, T.ferry); x.rim(12, x.room.r - 0.9, (s, i) => s.put(i % 4 ? 'barrel' : 'lantern', 0, 0)); } },
  { name: 'Allee der Kopflosen Heiligen',
    shape: (x) => { const s = x.mid(T.nave(x)), r = x.room.r; x.c.paint(sdBox(s.x, s.z, 2.6, r - 1.8, s.rot), s, r + 3, G.stone); x.c.paint(sdBox(s.x, s.z, 1.5, r - 1.8, s.rot), s, r + 3, G.moss); },
    dress: (x) => { const s = x.mid(T.nave(x)), n = Math.floor((x.room.r - 2.5) / 3.2); for (let i = -n; i <= n; i++) for (const k of [-1, 1]) if (Math.abs(i) !== 0) { s.put(i * k % 2 ? 'statue_broken' : 'statue', k * 4.9, i * 3.2, -k * 1.57); s.put('candles', k * 3.7, i * 3.2, 0, { light: i % 2 ? undefined : false }); } x.scenes(x.room.r - 2.8, T.drownedAltar, T.fallenColonnade, T.lastPrayer); x.rim(14, x.room.r - 1.2, (p, i) => p.put(i % 3 ? 'pillar_broken' : 'chain_pillar', 0, 0), 0.24); } },
];
const keys: RoomModule[] = [
  { name: 'Kapelle der Tausend Kerzen',
    shape: (x) => { T.apse(x, x.spots[0]!, 4); T.ring(x, 3.6, 5.6, G.shallow); T.ring(x, 0, 2, G.stone); T.ring(x, x.room.r - 4.6, x.room.r - 2.8, G.shallow); T.avenues(x, 1.6, G.tile); },
    dress: (x) => { T.portals(x); const s = x.at(x.spot()!, x.room.r - 2.2); s.put('altar', 0, 0, 0, { scale: 1.3 }); s.put('statue_giant', 0, -3.6, 0, { scale: 0.8, inSolid: true }); for (const d of [2.2, 3.1, 4]) s.ring('candles', 5 + Math.round(d * 2), d, { from: -1.5, to: 1.5, light: false }); for (const k of [-1, 1]) { s.put('brazier', k * 2.2, -0.8); s.put('candles', k * 1.6, 1); } T.around(x, 10, x.room.r - 1.5, (p, i) => { p.put('pillar', 0, 0); p.put('candles', 0.5, 1.3, 0, { light: i % 3 ? false : undefined }); }); x.scenes(x.room.r - 3.6, T.offerings, T.lastPrayer); } },
  { name: 'Der Bodenlose Schacht', core: 4.4,
    shape: (x) => { T.ring(x, 4, 5.4, G.stone); T.ring(x, 5.4, 6.4, G.corrupted); T.band(x, 1.6, 2.8, G.shallow); T.avenues(x, 1.6, G.tile); T.deep(x, 1.8, 4.4, SOLID.void); },
    dress: (x) => { const m = x.mid(x.exits[0]!); m.put('monolith', 0, 0, 0, { scale: 1.3, inSolid: true }); for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; m.put('chain_pillar', Math.sin(a) * 3.4, Math.cos(a) * 3.4, a + Math.PI, { inSolid: true }); } x.c.light(x.room.x, x.room.z, '#6a5cff', 16, 12, 1, 0.15); T.portals(x); T.around(x, 8, x.room.r - 1.7, (s, i) => { if (i % 2) s.put('brazier', 0, 0, 0, { light: TEAL }); else { s.put('chain_pillar', 0, 0); s.put('skull_pile', 1.6, 0.3); } }); x.scenes(x.room.r - 3, T.lastPrayer, S.chainedMonolith); } },
  { name: 'Thronsaal der Flut', core: 2.8,
    shape: (x) => { T.ring(x, 0, 3.9, G.stone); T.ring(x, 5.2, 7.2, G.shallow); T.ring(x, 8.6, x.room.r - 1.8, G.shallow); T.avenues(x, 1.8, G.tile); },
    dress: (x) => { x.mid(x.exits[0]!).put('statue_giant', 0, 0, 0, { scale: 1.12 }); T.portals(x); T.around(x, 12, x.room.r - 3.4, (s) => s.put('statue', 0, 0, 0, { scale: 0.75 }), 0.3); T.around(x, 12, x.room.r - 1.3, (s, i) => s.put(i % 3 ? 'banner_torn' : 'brazier', 0, 0, 0, { light: TEAL }), 0.3); x.mid().ring('candles', 6, 3.3, { light: false }); } },
];

/** Bauwerke im freien Wasser: 0 Langhaus, 1 Rundbau, 2 Aquädukt, 3 Stufentempel. */
function sunkenTemple(c: MapCanvas, x: number, z: number, r: number, kind: number) {
  const s = new Stage(c, c.rng, x, z, c.rng.int(0, 3) * (TAU / 4)), at = { x, z }, wide = c.rng.chance(0.5), hw = wide ? r * 0.92 : r * 0.6, hd = wide ? r * 0.6 : r * 0.92, deco = { inSolid: true }, reach = r * 1.2 + 3;
  const box = (w: number, d: number, fill: number, dx = 0, dz = 0) => c.tint(sdBox(x + dx, z + dz, w, d), at, reach, fill), disk = (q: number, fill: number) => c.tint(sdCircle(x, z, q), at, reach, fill);
  if (kind === 0) { // eingestürztes Dach zwischen zwei Säulenreihen
    box(hw + 3, hd + 3, SOLID.water); box(hw, hd, SOLID.wall); box(hw - 2, hd - 2, SOLID.water); box(wide ? hw * 0.5 : hw - 4, wide ? hd - 4 : hd * 0.5, SOLID.ruin);
    for (const k of [-1, 1]) box(wide ? 3 : 2.2, wide ? 2.2 : 3, SOLID.water, wide ? k * hw : 0, wide ? 0 : k * hd);
    const m = new Stage(c, c.rng, x, z, 0), n = Math.floor(((wide ? hw : hd) - 2) / 4); for (let i = -n; i <= n; i++) for (const k of [-1, 1]) m.put(c.rng.chance(0.6) ? 'pillar' : 'pillar_broken', wide ? i * 4 : k * (hw + 1.6), wide ? k * (hd + 1.6) : i * 4, 0, deco);
  } else if (kind === 1) { // der Riese steht noch über dem Wasser
    disk(r, SOLID.water); disk(r * 0.82, SOLID.wall); disk(r * 0.82 - 2.2, SOLID.water); box(2.2, r, SOLID.water); box(r, 2.2, SOLID.water); disk(r * 0.32, SOLID.ruin);
    s.put('statue_giant', 0, r * 0.32 + 2, 0, deco); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; s.put('pillar_broken', Math.sin(a) * r * 0.82 - Math.cos(a) * 3, Math.cos(a) * r * 0.82 + Math.sin(a) * 3, 0, deco); s.put('pillar', Math.sin(a) * r * 0.82 + Math.cos(a) * 3, Math.cos(a) * r * 0.82 - Math.sin(a) * 3, 0, deco); }
  } else if (kind === 2) { // Pfeiler einer Wasserleitung, dazwischen Bögen; ein Joch ist gefallen
    box(wide ? r + 2 : 5, wide ? 5 : r + 2, SOLID.water); const n = Math.floor(r / 7), gone = c.rng.int(-n, n - 1);
    for (let i = -n; i <= n; i++) { box(2, 2, SOLID.wall, wide ? i * 7 : 0, wide ? 0 : i * 7); if (i === n) continue; const m = new Stage(c, c.rng, x + (wide ? i * 7 + 3.5 : 0), z + (wide ? 0 : i * 7 + 3.5), wide ? 0 : TAU / 4); if (i !== gone) m.put('arch', 0, 0, 0, deco); else m.put('rubble', 0, 0, 0, deco); }
  } else { // drei Ringe um einen Obelisken, Türme an den Ecken
    const q = r * 0.78; box(r, r, SOLID.water); for (const i of [-1, 1]) for (const k of [-1, 1]) box(2.5, 2.5, SOLID.wall, i * q, k * q); box(q, q, SOLID.wall); box(q - 2, q - 2, SOLID.water); box(q * 0.5, q * 0.5, SOLID.ruin); box(2, q + 3, SOLID.water, 0, q * 0.5 + 3); box(q * 0.5 - 2, q * 0.5 - 2, SOLID.water); s.put('obelisk', 0, 0, 0, { inSolid: true, scale: 1.5 });
  }
}
/** Freie Wasserflächen suchen, größte zuerst, und mit Bauwerken besetzen. */
function drownedCity(c: MapCanvas, p: Plan) {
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
/** Umfassungsmauer der Anlage: gerade, mit Türmen, an den Riffen eingestürzt. */
function precinct(c: MapCanvas) {
  for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) {
    const d = Math.min(x, z, c.w - 1 - x, c.h - 1 - z); if (d > 5) continue; const along = d === x || d === c.w - 1 - x ? z : x, tower = along % 26 < 5, broken = c.noise(x, z, 24, 13) > 0.62;
    if (tower ? d <= 5 : d >= 1 && d <= 3) c.fill[z * c.w + x] = broken ? (tower ? SOLID.ruin : SOLID.water) : SOLID.wall;
  }
}
/** Mauerkranz eines Raums: geschlossene Halle, vier Eckmauern oder offene Plattform. */
function enclose(c: MapCanvas, r: GenRoom) {
  const f = T.outline(r, 2.4), reach = r.r * 1.2 + 5;
  if (r.slot === 'boss') { // Wassergraben, dahinter Mauersegmente wie ein zerbrochener Reif
    c.tint((x, z) => { const d = Math.hypot(x - r.x, z - r.z), a = Math.atan2(x - r.x, z - r.z); return Math.max(d - r.r - 8, r.r + 5.6 - d, Math.cos(a * 8) > 0.72 ? 1 : -1); }, r, r.r + 9, SOLID.wall); return;
  }
  const closed = r.slot === 'key' || r.slot === 'secret' || (r.slot !== 'start' && r.id % 3 === 0);
  if (closed) { c.tint(f, r, reach, SOLID.wall); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = { x: Math.round(r.x + Math.sin(a) * (r.r + 2)), z: Math.round(r.z + Math.cos(a) * (r.r + 2)) }; c.tint(sdBox(q.x, q.z, 1.6, 1.6), q, 5, SOLID.wall); } }
  else if (r.id % 3 === 1 || r.slot === 'start') c.tint((x, z) => { const a = Math.atan2(x - r.x, z - r.z); return Math.max(f(x, z), Math.cos(a * 4) > -0.35 ? 1 : -1); }, r, reach, SOLID.wall);
}

export const sanctum: RegionGen = {
  glow: ['#ffc070', '#4aa8ff'],
  route: 'straight', base: SOLID.water, ground: G.stone, gate: 'veil', fights, keys,
  land(c, p) {
    landmass(c, SOLID.cliff, 40, 0.7, 11);
    // Räume und Stege stehen frei im Wasser, Riffe halten Abstand
    for (const r of p.rooms) c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 9, SOLID.water, 1);
    for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) c.tint(sdCircle(l.pts[i]!.x, l.pts[i]!.z, 7), l.pts[i]!, 9, SOLID.water, 1);
    precinct(c); drownedCity(c, p);
  },
  room(c, r) {
    enclose(c, r); const reach = r.r * 1.2 + 2;
    c.carve(T.outline(r), r, reach, G.stone, 0, r.id + 1); c.paint(T.outline(r, -1.6), r, reach, G.tile);
  },
  link(c, l) {
    c.carvePath(l.pts, l.width / 2 + 0.1, G.stone); const out = l.pts.filter((p) => dist(p.x, p.z, l.a.x, l.a.z) > l.a.r - 0.5 && dist(p.x, p.z, l.b.x, l.b.z) > l.b.r - 0.5);
    if (l.kind !== 'secret' && out.length > 1) c.paintPath(out, l.kind === 'main' ? 1.6 : 0.8, l.kind === 'main' ? G.tile : G.moss);
    const q = T.plaza(l); if (q) { c.carve(T.sdOct(q.x, q.z, q.r), q, q.r + 2, G.stone); c.paint(T.sdOct(q.x, q.z, q.r - 1.1), q, q.r + 1, G.tile); }
  },
  start: { name: 'Stufen des Ersten Regens',
    shape: (x) => { x.mid().paint(5.4, G.stone, 0); x.mid().paint(4.6, G.shallow, 0); x.mid().paint(3.2, G.tile, 0); T.avenues(x, 1.6, G.tile); },
    dress: (x) => { const e = x.exits[0]!, r = x.room.r; T.portals(x); x.at(e + Math.PI, r - 1.6).put('statue', 0, 0, 0, { scale: 1.2 }); for (const k of [-1, 1]) { x.at(e + k * 0.55, r - 1.8).put('lantern', 0, 0); x.at(e + k * 1.05, r - 1.6).put('pillar', 0, 0); x.at(e + k * 1.6, r - 1.6).put('pillar_broken', 0, 0); x.at(e + Math.PI + k * 0.75, r - 1.6).put('pillar', 0, 0); x.at(e + Math.PI + k * 0.3, r - 1.8).put('candles', 0, 0); x.at(e + k * 1.32, r - 1.4).put('urn', 0, 0); x.at(e + Math.PI + k * 1.15, r - 1.2).put('reeds', 0, 0); } } },
  camp: { name: 'Trockene Sakristei', shape: (x) => { T.ring(x, 0, 3.4, G.stone); T.band(x, 1.6, 2.2, G.moss); }, dress: (x) => { x.scenes(x.room.r - 2.8, T.offerings, S.statueNook); T.around(x, 8, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'pillar' : 'banner_torn', 0, 0)); } },
  secret: { name: 'Kammer unter den Wellen', shape: (x) => { T.band(x, 1, 99, G.shallow); x.mid().paint(2.2, G.moss, 0.6); }, dress: (x) => { T.around(x, 8, x.room.r - 0.9, (s, i) => { s.put(i % 2 ? 'coral' : 'crystal_blue', 0, 0, 0, { scale: 0.75, light: i % 4 ? false : undefined }); s.put('reeds', 1.1, 0.2); }); x.mid().ring('candles', 5, 2, { light: false }); x.scenes(x.room.r - 1.5, (s) => s.put('statue', 0, 0)); } },
  boss: { name: 'Das Orakelbecken',
    shape: (x) => { const r = x.room.r; T.ring(x, 0, r - 1.6, G.tile); T.ring(x, 0, 1.8, G.moss); T.ring(x, 2.8, 4.8, G.shallow); T.ring(x, 6.4, 8.8, G.shallow); T.ring(x, 10.4, 12.8, G.shallow); T.ring(x, 4.8, 5.4, G.stone); T.ring(x, 8.8, 9.4, G.stone); T.ring(x, 12.8, 13.4, G.stone); },
    dress: (x) => {
      const r = x.room.r; T.portals(x); T.around(x, 24, r - 1.1, (s, i) => s.put(i % 5 === 4 ? 'pillar_broken' : 'pillar', 0, 0), 0.24); T.around(x, 12, r - 3, (s, i) => { if (i % 2) s.put('statue', 0, 0); else { s.put('crystal_blue', 0, 0, 0, { light: i % 4 ? false : undefined }); s.put('candles', 0.9, 0.6, 0, { light: false }); } }, 0.3);
      T.around(x, 8, r + 3.3, (s, i) => s.put(i % 2 ? 'statue_giant' : 'chain_pillar', 0, 0, 0, { inSolid: true, scale: i % 2 ? 1 : 1.4 }), 0.44); T.around(x, 6, r - 2, (s) => s.put('brazier', 0, 0, 0, { light: TEAL }), 0.3);
    } },
  sides: {
    treasure: [
      { name: 'Opferkammer der Taucher', shape: (x) => { T.basin(x.mid(x.exits[0]!), 2.4, 2.4); }, dress: (x) => { x.scenes(x.room.r - 2.6, T.offerings, T.coralBed); T.around(x, 6, x.room.r - 1.2, (s) => s.put('pillar', 0, 0)); } },
      { name: 'Schatzhaus der Novizen', shape: (x) => { T.band(x, 1.6, 2.6, G.shallow); }, dress: (x) => { x.scenes(x.room.r - 2.8, T.drownedShelves, T.offerings); T.around(x, 10, x.room.r - 1.2, (s, i) => { s.put(i % 2 ? 'pillar_broken' : 'statue', 0, 0); s.put('urn', 1.2, 0.2); s.put('candles', -0.9, 0.6, 0, { light: i % 4 ? false : undefined }); }, 0.3); } },
    ],
    shrine: [{ name: 'Nische der Meereslampe', shape: (x) => { T.ring(x, 2.6, 4, G.shallow); T.avenues(x, 1.4, G.tile); }, dress: (x) => { x.scenes(x.room.r - 2.6, T.baptistery); T.around(x, 8, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'pillar' : 'crystal_blue', 0, 0)); } }],
    event: [
      { name: 'Überfluteter Kreuzgang', shape: (x) => { T.band(x, 1.6, 3.4, G.shallow); T.avenues(x, 1.4, G.tile); }, dress: (x) => { T.around(x, 10, x.room.r - 1.2, (s, i) => s.put(i % 4 ? 'pillar' : 'pillar_broken', 0, 0)); x.scenes(x.room.r - 2.8, T.reedBank); } },
      { name: 'Kammer des Nachhalls', shape: (x) => { T.ring(x, 0, 2.6, G.stone); T.ring(x, 3.6, 4.4, G.shallow); }, dress: (x) => { x.scenes(x.room.r - 3, T.bellArch); T.around(x, 6, x.room.r - 1.3, (s, i) => s.put(i % 2 ? 'chain_pillar' : 'rune_stone', 0, 0)); } },
    ],
    merchant: [{ name: 'Anleger der Trockenfüßigen', shape: (x) => { T.band(x, 0, 2.2, G.wood); }, dress: (x) => { x.scenes(x.room.r - 3, T.ferry, S.sunkenBoats); T.around(x, 4, x.room.r - 1, (s) => s.put('lantern', 0, 0)); } }],
    puzzle: [{ name: 'Saal der Gezeitenrunen', shape: (x) => { T.ring(x, 2, 5.2, G.stone); T.ring(x, 0, 2, G.shallow); }, dress: (x) => { T.around(x, 8, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'rune_stone' : 'pillar', 0, 0)); x.scenes(x.room.r - 2.4, T.reedBank); } }],
  },
  wayside(s, l, i, side, half) {
    const q = T.plaza(l), inWater = { inSolid: true }; if (q && dist(s.x, s.z, q.x, q.z) < q.r + 2.6) return;
    // Geländer nur dort, wo wirklich Wasser neben dem Steg liegt
    for (const z of [-2, 0, 2]) { const e = s.w(side * (half + 1.2), z); if (s.c.inside(e.x, e.z) && !s.c.open(e.x, e.z) && l.kind !== 'secret') s.put('bridge_rail', side * (half - 0.1), z, 1.57, inWater); }
    if (l.kind === 'secret') { if (side > 0) s.put('coral', half + 0.9, 0, 0, { ...inWater, scale: 0.8 }); return; }
    if ((i + (side > 0 ? 0 : 1)) % 2 === 0) s.put('lantern', side * (half - 0.35), 0, -side * 1.57, { light: side > 0 ? undefined : TEAL });
    else s.put(l.kind === 'main' ? 'chain_pillar' : 'pillar_broken', side * (half + 1.5), 0, -side * 1.57, inWater);
  },
  finish(c, p) {
    p.links.forEach((l, i) => { const q = T.plaza(l); if (q) T.PLAZAS[(i + c.rng.int(0, 1)) % T.PLAZAS.length]!(new Stage(c, c.rng, q.x, q.z, q.rot), q.r); });
    c.speckle(G.stone, G.moss, 7, 0.72, 21);
    scatter(c, 3, 0.3, 7, 23, ['reeds'], (g, x, z) => g === G.shallow && dist(x, z, p.boss.x, p.boss.z) > p.boss.r, [0.7, 1.1]); scatter(c, 3, 0.4, 6, 24, ['vines', 'reeds'], (g) => g === G.moss, [0.7, 1.1]);
    // Leben an den Riffen: Korallen im Wasser vor dem Fels, Schilf an überwucherten Kanten
    for (let z = 5; z < c.h - 5; z += 3) for (let x = 5; x < c.w - 5; x += 3) {
      const px = x + c.rng.range(0, 3), pz = z + c.rng.range(0, 3), i = c.idx(px, pz); if (!c.solid[i] || c.fill[i] !== SOLID.water) continue;
      let reef = false, shore = false; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) { const j = c.idx(px + dx, pz + dz); if (!c.solid[j]) shore = true; else if (c.fill[j] === SOLID.cliff) reef = true; }
      if (reef && c.rng.chance(0.34)) c.prop(c.rng.pick(['coral', 'coral', 'rock_large']), px, pz, { inSolid: true, collide: 0, scale: c.rng.range(0.9, 1.6) });
      else if (shore && c.noise(px, pz, 9, 25) > 0.62) c.prop('reeds', px, pz, { inSolid: true, scale: c.rng.range(0.9, 1.3) });
    }
  },
};
