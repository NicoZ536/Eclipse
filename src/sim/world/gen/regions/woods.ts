/** Die Verlorenen Wälder: gewachsene Lichtungen am Totenbach, vergessene Höfe und Grabhügel, alles auf dem Weg zum Hirsch. */
import { exact } from '../../../../core/exact';
import { wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import * as S from '../scenes';
import { RoomCtx, Stage } from '../stage';
import { edge, focus, gateway, landmark, landmass, lining, lowFront, place, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';
import * as W from './woods_scenes';
import * as T from './woods_scenes2';
import { PLACES } from './woods_places';
import { reliefOf } from './woods_places/relief';
import { cast, lamps } from './free_kit';
import { carveFree, crownFree, woodsPool } from './woods_places/free';
import { SEEN, chart, clearSights, cutCourses, outline, pose, spanCourses, strew, type Cut, type Place } from './woods_places/kit';

const G = GROUND;
/** Was `land` und `link` festlegen und spätere Schritte brauchen */
interface Memo { plan: Plan; water: Uint8Array; track: Map<GenLink, W.Track>; glade: Map<GenLink, Pt & { ang: number }>; dressed: Set<GenLink>; first: number; /** Ort eines Auftrags */ place?: Place; cuts: Cut[] }
const memo = new WeakMap<MapCanvas, Memo>();
/** Ort einer freien Expedition; Ausschnitte für alte Aufträge ziehen weiter aus `fights` und `keys` */
const drawnOf = (p: Plan, r: GenRoom) => (p.free ? cast(p, woodsPool({ start: woods.start, camp: woods.camp, secret: woods.secret, puzzle: woods.sides.puzzle![0]! })).get(r) : undefined);
const keyOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
const trackOf = (o: Place, p: Plan, l: GenLink): W.Track => (l.kind === 'secret' ? 'moss' : o.tracks?.[`${keyOf(p, l.a)}-${keyOf(p, l.b)}`] ?? o.tracks?.[`${keyOf(p, l.b)}-${keyOf(p, l.a)}`] ?? o.track);

const fights: RoomModule[] = [
  {
    name: 'Lichtung der Hügelgräber',
    shape: (x) => T.high(x).slice(0, 2).forEach((a, i) => W.barrow(x, a, i ? 0.85 : 1.15)),
    dress: (x) => { const hills = T.high(x).slice(0, 2), rest = x.spots.filter((a) => !hills.includes(a)); for (const a of hills) W.barrowMouth(x.at(a, x.room.r - 3.2)); if (rest.length) S.graves(x.at(rest[0]!, x.room.r - 4)); lining(x, 9, 1.3, (s, i) => { if (hills.every((a) => Math.abs(wrapAngle(s.rot - Math.PI - a)) > 0.62)) s.put(i % 3 ? 'tree_dead' : 'gravestone', 0, 0); }); },
  },
  {
    // Der Weiher hat den Tempel hinten verschluckt; die Lichtung davor blieb trocken.
    name: 'Der Nebelweiher', shape: (x) => { const a = x.spots[0]!; T.precinct(x, a, 0.6); W.pool(x, a, 5, 0.6); },
    dress: (x) => {
      const m = x.at(x.spot()!, x.room.r - 0.8), wet = { inSolid: true, collide: 0 }; m.put('tree_twisted', -0.8, -0.6, 0, { inSolid: true, scale: 1.8 }); m.ring('roots', 4, 1.7, wet); m.put('pillar', 2.8, 0.4, 0.1, wet); m.put('pillar_broken', 3.6, -1.8, 0.4, wet); m.put('statue_broken', -3.4, 0.6, 0.3, wet); m.put('cart', 1, 2.6, 0.9, { ...wet, scale: 0.8 });
      m.ring('reeds', 9, 5, { ...wet, from: -1.9, to: 1.7 }); m.ring('mushroom_glow', 3, 6.3, { from: -1, to: 0.8 }); pose(x, 2.6, W.shelter, S.hunterBlind, S.rocks);
    },
  },
  {
    // Drei Höfe um einen Anger; der Karrenweg führt noch hindurch.
    name: 'Verfallener Weiler', shape: (x) => x.mid().paint(5.4, G.dirt, 2.2),
    dress: (x) => { pose(x, 3.6, W.homestead, W.homestead, S.well, S.wreck); lining(x, 8, 1.2, (s, i) => s.put(i % 3 ? 'fence' : 'tree_dead', 0, 0)); },
  },
  {
    // Unter der Rodung kam eine Säulenreihe zum Vorschein. Danach wollte keiner mehr fällen.
    name: 'Holzfällerschlag', shape: (x) => { if (x.spots[1] !== undefined) T.precinct(x, x.spots[1], 0.6); },
    dress: (x) => { pose(x, 3.8, W.timberYard); pose(x, 2.6, T.colonnade); pose(x, 3.8, W.stumps, W.stumps); lining(x, 8, 1.2, (s, i) => s.put('stump', 0, 0, 0, { scale: i % 2 ? 0.8 : 1.05 })); },
  },
  {
    name: 'Der Steinkreis', core: 2.2, shape: (x) => { x.mid().paint(6.4, G.moss, 1.4); x.mid().paint(2.8, G.stone, 0.9); },
    dress: (x) => {
      x.mid(BACK + Math.PI + 0.2).put('monolith', 0, 0, 0, { scale: 1.3 }); x.mid().ring('candles', 3, 3, { from: 0.2, to: 2.2 });
      x.rim(13, 0, (_, i, a) => { for (const d of [7.4, 8.4, 9.4]) if (i % 3 === 2 ? x.at(a, d).put(i % 2 ? 'rune_stone' : 'rock', 0, 0, 0, { scale: 1.3 }) : x.at(a, d).put('obelisk', 0, 0, x.rng.range(-0.2, 0.2), { scale: x.rng.range(0.7, 0.9), variant: i % 3 ? 1 : i % 2 ? 0 : 2 })) break; }, 0.26); const t = x.at(x.spots[0]!, x.room.r - 0.6); t.put('arch_broken', 0, 0, 0, { inSolid: true, scale: 1.15 }); t.put('vines', 1.4, 0.8);
      lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'rock' : 'tree_pine', 0, 0));
    },
  },
  {
    name: 'Wurzelmulde', shape: (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 2.8); },
    dress: (x) => { pose(x, 3, W.elderTree); const p = x.at(x.spot() ?? 0, x.room.r - 3.6); pose(x, 2.6, W.fallenGiant, S.deadfall); p.ring('reeds', 5, 2.6, { from: -1.8, to: 1.8 }); lining(x, 8, 1.6, (s, i) => s.put(i % 2 ? 'roots' : 'fern', 0, 0)); },
  },
  {
    // Zwei Schanzen, dazwischen das Feld, das niemand gewann.
    name: 'Schlachtfeld der Namenlosen', shape: (x) => x.mid().paint(6.4, G.dirt, 2.6),
    dress: (x) => { pose(x, 2.8, W.lastStand); pose(x, 3.4, W.palisade, S.battlefield, W.palisade); lining(x, 9, 2.4, (s, i) => s.put(i % 3 ? 'bones' : 'skull_pile', 0, 0)); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'tree_dead' : 'banner_torn', 0, 0)); },
  },
  {
    // Der Weiher treibt das Rad schon lange nicht mehr.
    name: 'Mühle am Totenbach', shape: (x) => { W.pool(x, x.spots[0]! + 0.75, 3.2); x.mid().paint(4.4, G.dirt, 2); },
    dress: (x) => { pose(x, 3.4, W.mill); x.at(x.spots[0]! + 0.75, x.room.r - 3.8).ring('reeds', 7, 2.4, { from: -1.8, to: 1.8 }); pose(x, 3.2, S.wreck, S.garrison); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'fence' : 'tree_pine', 0, 0)); },
  },
  {
    // Vom Kirchenschiff stehen nur noch die Pfeiler; der Wald ist die Gemeinde.
    name: 'Kirche ohne Dach',
    shape: (x) => { const a = W.axis(x), s = x.mid(a); T.precinct(x, a + Math.PI, 0.9); x.c.paint(sdBox(s.x, s.z, 5, x.room.r - 1.6, s.rot, 2), s, x.room.r + 6, G.stone, 1.7); },
    dress: (x) => { const a = W.axis(x); T.nave(x.mid(a), x.room.r); const h = x.at(a + Math.PI, x.room.r - 2.2); landmark(h, 'altar', 0, 0.9, { ground: G.tile, scale: 1.2 }); h.put('arch', 0, -2.6, 0, { inSolid: true, scale: 1.2 }); h.put('statue', -2.9, -0.2, 0.2); h.put('statue_broken', 3, 0.1, -0.3); h.put('candles', -1.6, 0.5); h.put('candles', 1.5, 0.8); const g = x.spots.find((o) => Math.abs(wrapAngle(o - a - Math.PI)) > 1); if (g !== undefined) S.graves(x.at(g, x.room.r - 3)); },
  },
  {
    name: 'Opferhügel des Hirsches', shape: (x) => x.mid().paint(6, G.moss, 2.2),
    dress: (x) => { pose(x, 2.8, W.antlerShrine, S.graves, T.sidePortal); lining(x, 9, 1.3, (s, i) => { if (i % 4) s.put('tree_dead', 0, 0, 0, { scale: 1.2 }); else s.put('skull_pile', 0, 0); }); },
  },
  {
    // Das Tor steht noch. Wohin es führte, weiß nur der Wald.
    name: 'Tempel unter Wurzeln', shape: (x) => { T.precinct(x, x.spots[0]!, 1); x.mid().paint(5, G.moss, 2); },
    dress: (x) => { pose(x, 2.6, T.templeFront, T.faceTree, T.colonnade); lining(x, 8, 1.3, (s, i) => s.put(i % 3 ? 'tree_twisted' : 'pillar_broken', 0, 0)); },
  },
  {
    name: 'Vorhof der Vergessenen', shape: (x) => { T.precinct(x, x.spots[0]!, 0.9); if (x.spots[1] !== undefined) T.precinct(x, x.spots[1], 0.5); x.mid().paint(5, G.stone, 2.6); },
    dress: (x) => { pose(x, 3, T.mossIdol); pose(x, 2.4, T.colonnade, T.sidePortal, S.rocks); lining(x, 8, 1.3, (s, i) => s.put(i % 3 ? 'roots' : 'pillar_broken', 0, 0)); },
  },
];
const keys: RoomModule[] = [
  {
    name: 'Hain der Erhängten', shape: (x) => x.mid().paint(5.4, G.moss, 2),
    dress: (x) => { pose(x, 3, T.hangTree, T.sidePortal, S.graves, S.rocks); lining(x, 9, 1.3, (s) => s.put(W.depthOf(s) > -0.2 ? 'tree_twisted' : 'roots', 0, 0)); },
  },
  {
    // Eine Dornenhecke, die nur dort nachgibt, wo Blut geflossen ist.
    name: 'Altar der Dornen', core: 1.6, shape: (x) => { T.precinct(x, x.spots[0]!, 0.8); x.mid().paint(5.4, G.moss, 1.4); x.mid().paint(2.6, G.corrupted, 1); },
    dress: (x) => { const m = x.mid(BACK + Math.PI); m.put('altar', 0, 0, 0, { scale: 1.3 }); m.ring('candles', 5, 2.5); m.c.light(m.x, m.z, '#c04bff', 16, 11, 2, 0.15); W.hedge(x, 7.6, [...x.exits, BACK + Math.PI - 0.1], 0.3); x.scenes(x.room.r - 2.4, T.templeFront, S.cages); x.rim(12, x.room.r - 1.1, (s, i) => s.put(i % 2 ? 'tree_twisted' : 'roots', 0, 0)); },
  },
  {
    name: 'Das Schweigende Dorf', core: 1.4, shape: (x) => { x.mid().paint(6.4, G.dirt, 2.4); x.mid().paint(3.4, G.stone, 1); },
    dress: (x) => { x.mid().put('well', 0, 0); x.rim(5, 5.8, (s, i) => s.put(i % 2 ? 'fence' : 'lantern', 0, 0), 0.5); pose(x, 3.2, W.homestead, W.homestead, S.graves, T.sidePortal); lining(x, 7, 1.2, (s) => s.put('tree_dead', 0, 0)); },
  },
  {
    // Das letzte Feuer der Grenzwacht. Oben brennt etwas, das kein Feuer ist.
    name: 'Der Rabenturm', shape: (x) => { T.precinct(x, x.spots[0]!, 0.9); const s = x.at(x.spots[0]!, 5.4); x.c.paint(sdCircle(s.x, s.z, 5), s, 9, G.stone, 2); },
    dress: (x) => {
      pose(x, 3.2, (s) => { landmark(s, 'tower_ruin', -0.8, 2.6, { ground: G.stone }); s.c.light(s.x, s.z, '#b06bff', 20, 14, 5, 0.2); s.put('stairs', 0, 3, 0, { collide: 1, scale: 0.8 }); s.put('banner_torn', -3.2, 0.8, 0.2); s.put('banner_torn', 3, 1.2, -0.2); s.put('rubble', 3.6, -0.4); s.put('wall_ruin', -4.3, -1, 0.3, { inSolid: true }); s.put('brazier', -2, 2.6); }, W.palisade, S.garrison, S.cages);
      lining(x, 12, 1.2, (s, i) => s.put(i % 4 ? 'fence' : 'tree_dead', 0, 0));
    },
  },
];

export const woods: RegionGen = {
  glow: ['#ffb35c', '#44e6cf'],
  route: 'organic', base: SOLID.forest, ground: G.grass, gate: 'thorns', fights, keys,
  chart(p) { const o = PLACES[p.layout]; if (!o) return; if (o.via) chart(p, o.via); if (o.wide) for (const l of p.links) if (l.kind === 'main') l.width = o.wide; },
  module: (p, r) => {
    const key = keyOf(p, r), m = PLACES[p.layout]?.rooms[key], relief = m && reliefOf(p.layout, key); if (!m) return drawnOf(p, r); if (!relief) return m;
    return { ...m, shape: (x) => { relief.land(x); m.shape?.(x); }, dress: (x) => { m.dress(x); relief.low?.(x); } };
  },
  land(c, p) {
    const place = PLACES[p.layout]; if (place) { // Ort eines Auftrags: kein Zufall im Großen
      if (place.fill !== undefined) c.fill.fill(place.fill); place.land?.(c, p); if (place.wild) W.deepWood(c, p); const cuts = cutCourses(c, place.courses ?? []);
      memo.set(c, { plan: p, water: new Uint8Array(c.w * c.h), track: new Map(), glade: new Map(), dressed: new Set(), first: c.rng.int(0, 5), place, cuts }); return;
    }
    landmass(c, SOLID.cliff, 38, 0.72, 11); landmass(c, SOLID.water, 30, 0.82, 12); landmass(c, SOLID.ruin, 26, 0.88, 13); W.deepWood(c, p); memo.set(c, { plan: p, water: W.brook(c, p), track: new Map(), glade: new Map(), dressed: new Set(), first: c.rng.int(0, 5), cuts: [] });
  },
  room(c, r) {
    const m = memo.get(c)!, soil = m.place?.soil ?? G.grass, form = m.place?.forms?.[keyOf(m.plan, r)];
    if (form) { const o = outline(r, form); c.carve(o.sd, r, o.reach, soil, o.rough, r.id + 1); return; }
    if (r.slot === 'boss') { c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 3, soil, 1.2, r.id + 1); return; }
    const free = drawnOf(m.plan, r); if (free && carveFree(c, r, free)) return;
    const rot = c.rng.range(0, 3), k = c.rng.range(0.9, 1);
    c.carve(sdEllipse(r.x, r.z, r.r * 1.06, r.r * k, rot), r, r.r + 5, soil, r.r > 9 ? 2.6 : 1.4, r.id + 1);
    // Ausbuchtung: lässt Lichtungen gewachsen statt gestanzt wirken
    if (r.slot === 'fight' || r.slot === 'key') { const a = c.rng.range(0, 6.28), p = { x: r.x + exact.sin(a) * r.r * 0.65, z: r.z + exact.cos(a) * r.r * 0.65 }; c.carve(sdCircle(p.x, p.z, r.r * 0.52), p, r.r, soil, 1.6, r.id + 1); }
  },
  link(c, l) {
    const m = memo.get(c)!, { plan: p } = m, main = l.kind === 'main', o = m.place, soil = o?.soil ?? G.grass, track: W.Track = o ? trackOf(o, p, l) : l.kind === 'secret' ? 'moss' : c.rng.pick(main ? ['cart', 'temple', 'procession', 'hollow'] : ['moss', 'moss', 'hollow', 'temple']); m.track.set(l, track);
    const g = l.kind === 'secret' || (o && !(o.glades ?? (o.fill === undefined || o.fill === SOLID.forest))) ? null : W.gladeSpot(p, l, 1) ?? W.gladeSpot(p, l, -1);
    if (track === 'hollow' && !o) for (const q of l.trail) c.tint(sdCircle(q.x, q.z, l.width / 2 + 4), q, l.width / 2 + 6, SOLID.cliff, 1.4);
    if (track === 'temple' && !o) T.flankRuins(c, l);
    c.carvePath(l.pts, l.width / 2 + 0.7, soil, o?.fill === SOLID.void ? 0.6 : 1.5); c.keepPath(l.pts, main ? 2.2 : l.kind === 'side' ? 2 : 1.2); // vier Meter bleiben auch an engen Eingängen frei
    if (g) { m.glade.set(l, g); c.carve(sdCircle(g.x, g.z, 3.7), g, 6, soil, 1); }
    if (l === p.links[p.links.length - 1]) { W.necks(c, p); if (o) spanCourses(c, p, m.cuts); else W.crossings(c, p, m.water); }
  },
  start: {
    name: 'Der Vergessene Wegschrein', shape: (x) => { const a = x.exits[0]! + Math.PI, s = x.at(a, 4.4); T.precinct(x, a, 0.9); x.mid().paint(5, G.moss, 1.6); x.c.paint(sdBox(s.x, s.z, 1.5, 4.6, s.rot), s, 8, G.stone, 1); },
    dress: (x) => {
      const e = x.exits[0]!, r = x.room.r; gateway(x.at(e, r - 0.5));
      const h = x.at(e + Math.PI, r - 1.9); landmark(h, 'statue_broken', 0, 0.8, { ground: G.stone, scale: 1.3 }); h.put('candles', -1.6, 0.6); h.put('candles', 1.5, 0.9); h.put('pillar', -2.7, -0.2, 0.2); h.put('pillar_broken', 2.7, 0); h.put('urn', 1.8, -0.6); h.put('arch_broken', 0, -2.6, 0, { inSolid: true, scale: 1.1 }); h.put('pillar_broken', 4.6, 0.8, 0.5); h.put('roots', -1.9, -0.5);
      for (const k of [-1, 1]) { x.at(e + k * 0.62, r - 2).put('lantern', 0, 0); if (k > 0) x.at(e + 1.25, r - 1.8).put('gravestone', 0, 0); } landmark(x.at(e - 1.75, r - 1.6), 'cart', 0, 1.1, { rot: 1.2, ground: G.dirt }); x.at(e + 1.8, r - 2).put('log', 0, 0, 1.4);
    },
  },
  camp: { name: 'Lager der Heimkehrer', shape: (x) => x.mid().paint(4.6, G.dirt, 1.8), dress: (x) => { place(x, 2.6, W.shelter, T.sidePortal, S.well); lining(x, 9, 1.1, (s, i) => s.put(i % 4 ? 'tree_pine' : 'lantern', 0, 0)); } },
  secret: { name: 'Hohler Hain', shape: (x) => { x.mid().paint(4, G.moss, 1); x.mid().paint(1.6, G.shallow, 0.4); }, dress: (x) => { x.mid().ring('mushroom_glow', 6, x.room.r - 1.4); place(x, 0.8, (s) => { landmark(s, 'tree_giant', -1.4, 2, { ground: G.moss, scale: W.depthOf(s) > 0.5 ? 1 : 0.72 }); s.put('candles', -1.2, 1.4); s.put('candles', 1.2, 1.4); }); x.mid().ring('roots', 5, 3.4); } },
  boss: {
    name: 'Die Geweihlichtung', shape: (x) => { T.precinct(x, BACK + 0.35, 0.8, 9); x.mid().paint(13, G.moss, 3); W.antlerSeal(x); },
    dress: (x) => {
      // Ein Kranz aus Baumgesichtern und Rippenbögen, hinten hoch und dicht, vorn nur Wurzeln und Knochen
      const r = x.room.r; place(x, 2.4, (s) => { landmark(s, 'altar', 0, 0.9, { ground: G.stone, scale: 1.3 }); s.put('stairs', 0, 2.2, 0, { collide: 1.1, scale: 0.8 }); s.put('arch', 0, -2.4, 0, { inSolid: true, scale: 1.3 }); s.put('pillar', -3, 0.2, 0.2); s.put('pillar_broken', 3.1, 0.4); s.put('rune_stone', -1.9, 1); s.put('candles', 1.5, 0.9); s.put('candles', -1.3, 1.6); });
      let skull = false; x.rim(9, r - 1.2, (s, i) => { const back = W.depthOf(s); if (!skull && back > 0.25 && back < 0.97 && Math.abs(wrapAngle(s.rot - Math.PI - x.spots[0]!)) > 0.6) { skull = true; W.beast(s, -3.6, 1.6); s.put('candles', -3, 1.4); s.put('candles', 3, 1.6, 0, { light: false }); return; } if (back < 0.25) { landmark(s, 'tree_twisted', -0.4, 0.55, { scale: 1.6, ground: G.moss }); s.put('roots', -1.4, 0.8); } else { landmark(s, 'tree_giant', -1.6, 2, { ground: G.moss }); s.put('roots', -1.8, 1); s.put('roots', 1.8, 1); } if (i % 2) s.put('mushroom_glow', 1.8, 1.5); else s.put('candles', 0.4, 1.4); }, 0.45);
      x.rim(26, r - 0.9, (s, i) => s.put(i % 3 === 0 ? 'tree_dead' : i % 3 === 1 ? 'tree_twisted' : 'roots', 0, 0), 0.3); x.rim(9, r - 2.6, (s) => s.put('bones', 0, 0), 0.35);
    },
  },
  sides: {
    treasure: [
      { name: 'Versteck des Wilderers', dress: (x) => place(x, 2.8, S.hunterBlind, W.shelter) }, { name: 'Umgestürzter Riese', dress: (x) => { place(x, 2.4, W.fallenGiant, S.deadfall); lining(x, 5, 1.2, (s) => s.put('tree_twisted', 0, 0)); } },
      { name: 'Opferkammer im Moos', shape: (x) => T.precinct(x, x.spots[0]!, 1.1, 6), dress: (x) => { place(x, 2.4, W.mossChapel, T.sidePortal); lining(x, 6, 1.2, (s, i) => s.put(i % 2 ? 'pillar_broken' : 'tree_twisted', 0, 0)); } }],
    shrine: [{ name: 'Mooskapelle', shape: (x) => T.precinct(x, x.spots[0]!, 1.1, 6), dress: (x) => { place(x, 2.4, T.colonnade); lining(x, 7, 1.3, (s, i) => s.put((['pillar', 'roots', 'pillar_broken'] as const)[i % 3]!, 0, 0)); } }],
    event: [
      { name: 'Einsame Lichtung', shape: (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 3, -0.5); }, dress: (x) => { x.spot(); place(x, 2.6, S.deadfall); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'tree_dead' : 'rock', 0, 0)); } },
      { name: 'Altes Jagdlager', dress: (x) => { place(x, 2.6, W.shelter, S.hunterBlind); lining(x, 6, 0.8, (s) => s.put('tree_pine', 0, 0, 0, { scale: 0.8 })); } },
      { name: 'Der Hexenring', shape: (x) => { x.mid().paint(5.4, G.moss, 1.4); x.mid().paint(2.6, G.dirt, 1.4); }, dress: (x) => { x.rim(9, 4.6, (s, i) => s.put('mushroom_glow', 0, 0, 0, { light: i % 3 ? false : undefined }), 0.3); lining(x, 8, 1.2, (s, i) => s.put(i % 2 ? 'tree_twisted' : 'roots', 0, 0)); } },
    ],
    merchant: [{ name: 'Rastplatz am Karrenweg', shape: (x) => x.mid().paint(4, G.dirt, 1.8), dress: (x) => { place(x, 2.8, S.wreck, S.hunterBlind); lining(x, 7, 1.1, (s, i) => s.put(i % 3 ? 'fence' : 'lantern', 0, 0)); } }],
    puzzle: [{ name: 'Runenlichtung', shape: (x) => { x.mid().paint(5.4, G.moss, 1.4); x.mid().paint(4.6, G.stone, 1.6); }, dress: (x) => { place(x, 2.2, T.sidePortal, S.deadfall); x.rim(9, x.room.r - 1.5, (s, i) => s.put(i % 3 ? 'rune_stone' : 'rock', 0, 0)); } }],
  },
  wayside(s, l, i, side, half) {
    const m = memo.get(s.c)!, g = m.glade.get(l); if (g && !m.dressed.has(l)) { m.dressed.add(l); W.GLADES[(m.first + m.dressed.size) % W.GLADES.length]!(new Stage(s.c, s.rng, g.x, g.z, g.ang)); }
    if (m.water[s.c.idx(s.x, s.z)] || m.cuts.some((o) => o.mask[s.c.idx(s.x, s.z)])) return; if (m.place?.side) return m.place.side(s, l, i, side, half);
    const main = l.kind === 'main', x = side * (half - 0.2);
    switch (m.track.get(l)) {
      case 'cart': if (i % 3 === 0 && side > 0) s.put('lantern', half - 0.3, 0, -1.57); else if (i % 2) for (const z of [-1.65, 1.65]) s.put('fence', side * (half + 0.1), z, 1.57); break;
      case 'procession': if (i % 2 === 0) { s.put('gravestone', x, 0, -side * 1.57); s.put('candles', side * (half - 0.4), 0.9, 0, { light: side > 0 ? undefined : false }); } else s.put(i % 4 === 1 ? 'rune_stone' : 'statue_broken', side * (half + 0.2), 0, -side * 1.57, { scale: 0.8 }); break;
      case 'temple': // Allee aus Pfeilern, von denen kaum einer noch trägt
        if (i === 2 && side > 0) gateway(s, 1.35); else if (s.rng.chance(0.68)) s.put((['pillar_broken', 'pillar', 'statue_broken', 'pillar_broken', 'rubble'] as const)[(i * 2 + (side > 0 ? 1 : 0)) % 5]!, side * (half + 0.35), s.rng.range(-0.5, 0.5), -side * 1.57 + s.rng.range(-0.2, 0.2), { scale: 0.95 });
        if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.3, 1.2, -1.57); else if (i % 2) s.put('roots', side * half, -1.3); break;
      case 'hollow': s.put(i % 3 === 1 ? 'rock_large' : 'rock', side * (half + 0.4), 0, 0, { scale: i % 3 === 1 ? 0.7 : 1 }); if (i % 3 === 0 && side > 0 && main) s.put('torch', half - 0.3, 0.8, -1.57); s.put('roots', side * half, -1.2); break;
      default: if ((i + (side > 0 ? 1 : 0)) % 2) s.put('mushroom_glow', side * (half - 0.4), 0, 0, { light: side > 0 ? undefined : false }); else if (l.kind !== 'secret') s.put(i % 3 ? 'log' : 'stump', side * (half + 0.2), 0, s.rng.range(-0.4, 0.4));
    }
  },
  finish(c, p) {
    // Bewuchs sammelt sich am Rand, die Mitte jedes Raums bleibt ruhig
    const o = memo.get(c)!.place; if (o) return finishPlace(c, p, o, memo.get(c)!.track);
    const calm = (x: number, z: number) => p.rooms.every((r) => (x - r.x) ** 2 + (z - r.z) ** 2 > (r.r * (r === p.boss ? 0.68 : 0.5)) ** 2);
    const back = p.rooms.filter((r) => r.slot === 'fight' || r.slot === 'key'); for (const r of back) T.backdrop(new RoomCtx(c, p, r, c.rng), 3);
    c.speckle(G.grass, G.moss, 9, 0.62, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22); const whole = !!p.free; T.paving(c, p, memo.get(c)!.track, whole);
    if (whole) { lamps(c, p, 'lantern'); crownFree(c, p); }
    focus(c, p, G.moss, (r) => (r.type === 'puzzle' || r.type === 'shrine' ? { kind: 'statue_broken', size: 0.8, scale: 1.5 } : { kind: 'tree_twisted', size: 0.55, scale: 1.8 }), (r) => whole && r.tags.includes(SEEN)); if (whole) for (const r of p.rooms) r.tags = r.tags.filter((t) => t !== SEEN);
    edge(c, 3, 0.36, ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'], { fill: [SOLID.forest], scale: [0.85, 1.3] }); edge(c, 3, 0.35, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff] }); edge(c, 3, 0.3, ['pillar_broken', 'rubble', 'roots', 'bush'], { fill: [SOLID.ruin] }); edge(c, 2.4, 0.4, ['reeds'], { fill: [SOLID.water] });
    scatter(c, 2.4, 0.34, 8, 23, ['fern', 'fern', 'bush', 'fern'], (g, x, z) => (g === G.grass || g === G.moss) && calm(x, z)); scatter(c, 6, 0.22, 14, 24, ['mushroom_glow'], (g, x, z) => g === G.moss && calm(x, z), [0.6, 1]);
    if (whole) clearSights(c); lowFront(c); T.lowNear(c); T.dim(c, 118);
  },
};

/** Abschluss an einem Auftragsort: dieselben Schritte wie im freien Wald, aber mit dem Bewuchs, der dorthin gehört */
function finishPlace(c: MapCanvas, p: Plan, o: Place, tracks: Map<GenLink, W.Track>) {
  const calm = (x: number, z: number) => p.rooms.every((r) => (x - r.x) ** 2 + (z - r.z) ** 2 > (r.r * (r.slot === 'boss' ? 0.68 : 0.5)) ** 2), soil = o.soil ?? G.grass;
  if (soil === G.grass) { c.speckle(G.grass, G.moss, 9, 0.62, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22); }
  (o.mottle ?? (soil === G.dirt ? [[G.grass, 7, 0.6], [G.moss, 5, 0.72]] as const : [])).forEach(([g, size, t], i) => c.speckle(soil, g, size, t, 71 + i)); T.paving(c, p, tracks, true);
  focus(c, p, soil, () => o.sight ?? { kind: 'tree_twisted', size: 0.55, scale: 1.8 }, (r) => r.tags.includes(SEEN)); for (const r of p.rooms) r.tags = r.tags.filter((t) => t !== SEEN);
  if (o.strew) strew(c, p, o.strew);
  const rim = o.rim ?? { kinds: ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'] as const, chance: 0.36 };
  edge(c, rim.step ?? 3, rim.chance, [...rim.kinds], { fill: [SOLID.forest, SOLID.ruin], scale: rim.scale ?? [0.85, 1.3] }); edge(c, 3, 0.35, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff] }); edge(c, 2.4, 0.4, ['reeds'], { fill: [SOLID.water] });
  const litter = o.litter ?? { kinds: ['fern', 'fern', 'bush', 'fern'] as const, chance: 0.34 }; scatter(c, litter.step ?? 2.4, litter.chance, 8, 23, [...litter.kinds], (g, x, z) => (g === soil || g === G.moss || g === G.grass) && calm(x, z));
  o.finish?.(c, p); clearSights(c); lowFront(c); T.lowNear(c); T.dim(c, 118);
}
