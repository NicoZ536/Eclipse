/** Die Frostkrone: eine verschneite Burg am Pass, in der seit hundert Jahren auf einen Schlitten gewartet wird. */
import { exact } from '../../../../core/exact';
import { dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse, type MapCanvas } from '../canvas';
import type { GenLink } from '../plan';
import * as S from '../scenes';
import type { RoomCtx, Stage } from '../stage';
import { calm } from './ashlands_scenes';
import * as W from './ashlands_scenes2';
import * as C from './frostcrown_scenes';
import * as P from './frostcrown_scenes2';
import { cast, crown, denOf, isFree, isWhole, lamps, lead, slope, reserve } from './free_kit';
import { frost } from './frostcrown_kit';
import { FROST_POOL } from './frostcrown_pool';
import { KEEP } from './frostcrown_keep';
import { SLOPE } from './frostcrown_slope';
import { focus, landmark, landmass, lining, lowFront, place, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND;
/** Feuerschalen zuerst, dann die Form: Ein Raum mit Toren bekommt zwei. */
const fires = (x: RoomCtx) => C.bowls(x, x.room.lock ? 2 : x.rng.int(1, 2));
/** Achse der beiden Ausgänge, die sich am ehesten gegenüberliegen */
const axis = (x: RoomCtx) => { let best = x.exits[0]!, most = -1; for (const a of x.exits) for (const b of x.exits) { const d = Math.abs(wrapAngle(a - b)); if (d > most) { most = d; best = a; } } return best; };
/** Vorderste freie Richtung: Dort bleibt nur Flaches wie Eis oder eine Spalte. */
const front = (x: RoomCtx) => (x.spots.length > 1 ? x.spots.pop()! : null);

const fights: RoomModule[] = [
  {
    // Jeden Abend wurde neu gedeckt. Heute liegt der Schnee so hoch wie die Teller.
    name: 'Hof der gedeckten Tafel', shape: (x) => { C.court(x, G.stone); fires(x); },
    dress: (x) => { place(x, 4, C.headTable); place(x, 4.2, C.feast, C.feast, C.larder); lining(x, 20, 0.5, (s, i) => C.row(s, ['banner', 'snow_drift', 'torch', 'snow_drift', null], i)); },
  },
  {
    // Sie konnten die Lichter der Burg schon sehen.
    name: 'Der eingeschneite Reisezug', shape: (x) => { x.mid().paint(4.6, G.dirt, 2); fires(x); },
    dress: (x) => { place(x, 4, P.stuckCart); P.procession(x); place(x, 3.8, P.buriedSledge); lining(x, 14, 0.5, (s, i) => C.row(s, ['snow_drift', 'rock', 'tree_pine', null], i, 1.15)); },
  },
  {
    // Hierher ging Edda, während Linn im Schlitten wartete.
    name: 'Eddas Holzplatz', shape: (x) => { x.mid().paint(5, G.dirt, 2.4); fires(x); },
    dress: (x) => { place(x, 4, P.woodpile); place(x, 4.2, P.felling, P.woodpile, P.felling); lining(x, 17, 0.5, (s, i) => C.row(s, ['tree_pine', 'stump', 'tree_pine', 'snow_drift'], i, 1.2)); },
  },
  {
    name: 'Der gefrorene Mühlteich', shape: (x) => { const a = front(x); C.pond(x, x.spots[0]!, 6, 0.66); if (a !== null) C.pond(x, a, 4.4, 0.78); fires(x); },
    dress: (x) => { place(x, 3, P.jetty, P.pines, P.spires); x.mid(x.spots[0]!).ring('reeds', 6, x.room.r * 0.86, { from: -0.5, to: 0.5, collide: 0 }); lining(x, 14, 0.5, (s, i) => C.row(s, ['snow_drift', 'reeds', 'rock', 'tree_pine', null], i)); },
  },
  {
    // Die Leinen sind durchgebissen, die Näpfe stehen noch in der Reihe.
    name: 'Zwinger der Schlittenhunde', shape: (x) => { C.court(x, G.snow); x.mid().paint(5.4, G.dirt, 2); fires(x); },
    dress: (x) => { place(x, 4, C.kennel, C.harness, C.kennel); lining(x, 18, 0.5, (s, i) => C.row(s, ['fence', 'snow_drift', 'fence', 'bones', null], i)); x.mid().litter(['bones'], 5, 7); },
  },
  {
    // Die Wache hat jede Nacht hinausgesehen, bis das Eis über die Mauer kam.
    name: 'Bresche an der Nordmauer', shape: (x) => { x.mid().paint(x.room.r * 0.62, G.stone, 2.4); fires(x); },
    dress: (x) => { const s = W.crossWall(x); landmark(s, 'tower_ruin', -1.6, 2.6, { lx: x.rng.chance(0.5) ? 6.4 : -6.4, ground: G.stone }); x.spot(); place(x, 3.8, C.parapet, P.spires, P.buriedSledge); lining(x, 15, 0.5, (t, i) => C.row(t, ['snow_drift', 'rubble', 'ice_spire', null], i)); },
  },
  {
    name: 'Wehrgang der Zinnenwache', shape: (x) => { C.court(x, G.stone, 0.44); fires(x); },
    dress: (x) => { place(x, 3.8, C.watchTower); place(x, 3.6, C.parapet, C.parapet, C.armoury); lining(x, 17, 0.5, (s, i) => C.row(s, ['snow_drift', 'banner', null, 'barrel', 'snow_drift'], i)); },
  },
  {
    // Hier sollte getanzt werden. Das Dach hat der Schnee eingedrückt.
    name: 'Festsaal ohne Dach', shape: (x) => { C.court(x, G.tile, 0.2, axis(x)); fires(x); },
    dress: (x) => { place(x, 3.8, C.headTable); C.colonnade(x, axis(x), 6.4, 3.4); place(x, 3.8, C.kings, C.feast); lining(x, 17, 0.5, (s, i) => C.row(s, ['banner', null, 'snow_drift', 'banner_torn'], i)); x.mid().litter(['rubble'], 4, 8.5, 0, 0, { scale: 0.7 }); },
  },
  {
    name: 'Spalte unter dem Gletscher', shape: (x) => { const a = front(x), b = x.spots.length > 2 ? front(x) : null; if (a !== null) C.crevasse(x, a, 0.3); if (b !== null) C.crevasse(x, b, -0.35, 0.72, 1.2); C.pond(x, x.spots[0]!, 4.4, 0.8); fires(x); },
    dress: (x) => { place(x, 3, P.spires, P.spires, P.buriedSledge); lining(x, 20, 0.5, (s, i) => C.row(s, ['ice_spire', 'rock', 'snow_drift', null, 'rock_large'], i, 1.1)); },
  },
  {
    // Das letzte Lager vor dem Tor: zwei Stunden Weg, und keiner stand mehr auf.
    name: 'Lager der Eingeschlafenen', shape: (x) => { x.mid().paint(4.8, G.dirt, 2.2); fires(x); },
    dress: (x) => { place(x, 4.2, P.lastCamp, P.pines, P.lastCamp, P.stuckCart); lining(x, 15, 0.5, (s, i) => C.row(s, ['tree_pine', 'snow_drift', 'rock', 'snow_drift', null], i, 1.15)); },
  },
  {
    // Zwölf Könige stehen Spalier. Die Fackeln zwischen ihnen hat jemand bis zuletzt gewechselt.
    name: 'Spalier der Winterkönige', shape: (x) => { x.c.paintPath([C.around(x.room, axis(x), x.room.r), x.room, C.around(x.room, axis(x) + Math.PI, x.room.r)], 4, G.stone, 0.8); fires(x); },
    dress: (x) => {
      const s = x.mid(axis(x)), n = x.room.r * 0.85; for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const z = ((i - 2.5) / 2.5) * n; s.put((i * 5 + k + 6) % 5 === 2 ? 'statue_broken' : 'statue', k * 6.4, z, -k * 1.57, { scale: 1.3 }); if (i < 5) s.put(i % 2 ? 'torch' : 'snow_drift', k * 6.4, z + n / 5, 0); }
      place(x, 3.6, C.kings, C.parapet, P.pines); lining(x, 14, 0.5, (t, i) => C.row(t, ['snow_drift', 'tree_pine', null, 'rock'], i, 1.1));
    },
  },
];

const keys: RoomModule[] = [
  {
    // Gebetet wurde hier für ein Kind, das man nie gefunden hatte.
    name: 'Kapelle mit dem leeren Sarg', shape: (x) => { C.court(x, G.stone, 0.36); C.bowls(x, 2); },
    dress: (x) => { place(x, 4, C.smallCoffin); place(x, 4.2, C.pews, C.pews, C.kings); lining(x, 20, 0.5, (s, i) => C.row(s, ['pillar', 'snow_drift', 'banner_torn', null], i)); },
  },
  {
    // Die Suppe wurde hundert Jahre lang warm gehalten, bis Edda auch dieses Feuer holte.
    name: 'Die kalte Burgküche', shape: (x) => { C.court(x, G.tile, 0.24); C.bowls(x, 2); },
    dress: (x) => { place(x, 4, C.hearth); place(x, 4, C.larder, C.hearth, C.feast); lining(x, 20, 0.5, (s, i) => C.row(s, ['barrel', 'crate', null, 'pillar', 'snow_drift'], i)); },
  },
  {
    // Der Brunnen gefror mitten im Strahl, in derselben Nacht wie der Schlitten.
    name: 'Brunnenhof der Königinnen', core: 3, shape: (x) => { C.court(x, G.stone, 0.5); x.mid().paint(5.8, G.ice, 0.6); C.bowls(x, 2); },
    dress: (x) => { x.mid(C.FRONT).put('frozen_fountain', 0, 0, 0, { tall: true }); place(x, 3.8, C.kings, P.iceGarden, C.kings); x.rim(9, x.room.r * 0.8, (s, i, a) => { if (exact.cos(a - BACK) > -0.2) s.put(i % 2 ? 'ice_spire' : 'statue', 0, 0, 0, { scale: 1.2 }); }); lining(x, 17, 0.5, (s, i) => C.row(s, ['snow_drift', 'banner', null, 'snow_drift'], i)); },
  },
];

/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const LOOM: Record<string, Focus> = { 'Eddas Holzplatz': { kind: 'tree_pine', size: 0.6, scale: 1.9 }, 'Der gefrorene Mühlteich': { kind: 'house_ruin', size: 2.8, scale: 0.95 }, 'Spalte unter dem Gletscher': { kind: 'ice_spire', size: 0.7, scale: 2.6 }, 'Lager der Eingeschlafenen': { kind: 'statue', size: 0.8, scale: 1.6 }, 'Garten der Eisrosen': { kind: 'statue', size: 0.8, scale: 1.6 }, 'Linns Kinderzimmer': { kind: 'bookshelf', size: 0.8, scale: 0.9 }, 'Eiskeller unter der Treppe': { kind: 'ice_spire', size: 0.7, scale: 2.2 }, 'Bildstock am Pass': { kind: 'statue', size: 0.8, scale: 1.5 }, 'Halvars Pass': { kind: 'ice_spire', size: 0.7, scale: 2.4 } };
const strung = new WeakSet<GenLink>(), hung = new WeakSet<MapCanvas>(), isHung = (c: MapCanvas) => hung.has(c);

/** Orte der freien Expeditionen: Den Umriss legt der gezogene Ort selbst, dazu kommen die Feuerschalen und die helle Spur des Hauptwegs */
const CROWNS = [['statue', 1.7], ['tree_pine', 1.8], ['ice_spire', 2.1], ['tower_ruin', 0.85], ['pillar', 1.7], ['house_ruin', 0.75], ['gearwork', 1.5], ['frozen_traveler', 1.6]] as const, opened = new WeakMap<RoomModule, RoomModule>();
const free = (m: RoomModule): RoomModule => { let o = opened.get(m); if (!o) opened.set(m, (o = { ...m, shape(x) { reserve(x); m.shape?.(x); const s = x.room.slot; if (s !== 'secret') lead(x.c, x.plan, x.room, G.stone, G.stone, [G.snow, G.dirt], 1.7, 0.9); if (s === 'start') C.bowls(x, 1, 1); else if (s === 'fight' || s === 'key') C.bowls(x, s === 'key' ? 2 : 1); } })); return o; };
export const frostcrown: RegionGen = {
  module: (p, r) => { const m = isWhole(p) ? cast(p, FROST_POOL).get(r) : undefined; return m && free(m); },
  glow: ['#ffb04a', '#8fd8ff'],
  route: 'organic', base: SOLID.cliff, ground: G.snow, gate: 'portcullis', fights, keys,
  land(c, p) {
    // Unten Wald, zur Burg hin nackter Fels und Nebengebäude; eine Schlucht, zwei Mauerringe
    const b = p.boss; if (isWhole(p)) { hung.add(c); // Berg hinten, Tal vorn: Jeder Ort hat vor sich eine Kante, hinter sich Fels oder Wald
      slope(c, p, SOLID.cliff, SOLID.forest);
      c.tint(sdCircle(b.x, b.z, b.r + 12), b, b.r + 18, SOLID.cliff, 3); W.curtain(c, p); calm(c); return;
    }
    landmass(c, SOLID.forest, 30, 0.55, 41);
    c.tint(sdCircle(b.x, b.z, b.r + 34), b, b.r + 40, SOLID.cliff, 3);
    C.gorge(c, p); W.curtain(c, p); calm(c);
    P.tarns(c, p, (at, r) => C.bay(c, at, r, G.ice, 0));
  },
  room(c, r, x) {
    if (r.slot === 'boss') { c.tint(sdCircle(r.x, r.z, r.r + 9), r, r.r + 12, SOLID.cliff, 1.6); c.tint(sdCircle(r.x, r.z, r.r + 3.6), r, r.r + 5, SOLID.wall); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.snow, 0, r.id + 1); return; }
    if (isWhole(x.plan) && r !== denOf(x.plan)) return c.carve(sdCircle(r.x, r.z, 4), r, 6, G.snow, 0, r.id + 1);
    if (r.slot === 'secret') { C.court(x, G.wood, 0.2); return; }
    c.carve(sdEllipse(r.x, r.z, r.r * 1.05, r.r * c.rng.range(0.92, 1), c.rng.range(0, 3)), r, r.r + 4, G.snow, r.r > 9 ? 1.6 : 1, r.id + 1);
  },
  link(c, l) {
    /* freie Expedition: Der Weg läuft am Hang entlang, eine Schlucht gibt es dort nicht */ if (isHung(c)) { c.carvePath(l.pts, l.width / 2 + 0.6, G.snow, 0.8); c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), 2.3); c.paintPath(l.trail, l.kind === 'main' ? 1.7 : 1.1, l.kind === 'main' ? G.stone : G.dirt, 0.8); return; }
    // Über der Schlucht wird der Weg zur schmalen Steinbrücke
    const deep = l.pts.map((q) => { const i = c.idx(q.x, q.z); return !!c.solid[i] && c.fill[i] === SOLID.void; }), wide = l.width / 2 + 0.6;
    for (let i = 1, from = 0; i < l.pts.length; i++) {
      const bridge = deep[i - 1]! || deep[i]!; if (i + 1 < l.pts.length && (deep[i]! || deep[i + 1]!) === bridge) continue;
      c.carvePath(l.pts.slice(from, i + 1), bridge ? 2.7 : wide, bridge ? G.stone : G.snow, bridge ? 0 : 0.8); from = i;
    }
    if (l.kind !== 'secret') { c.carvePath(l.pts, 2.6, G.snow); c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), 2.3); } // zwischen den Räumen bleiben vier Meter frei
    c.paintPath(l.trail, l.kind === 'main' ? 1.6 : l.kind === 'side' ? 1.1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 0.7);
  },
  start: { name: 'Auffahrt der Fackeln', shape: (x) => { x.c.paintPath([x.room, C.around(x.room, x.exits[0]!, x.room.r + 2)], 2.2, G.path, 0.5); C.bowls(x, 1, 1); }, dress: P.drive },
  // Rund ums Lagerfeuer bleibt ein Umgang frei: Hier laufen mehrere Wege zusammen
  camp: { name: 'Windschutz der Kutscher', shape: (x) => x.c.keep(sdCircle(x.room.x, x.room.z, 5.4), x.room, 7), dress: (x) => { place(x, 2.4, C.harness, P.pines, P.wainwright); lining(x, 13, 0.5, (s, i) => C.row(s, ['snow_drift', 'rock', 'tree_pine', null], i)); } },
  secret: { name: 'Linns Kinderzimmer', shape: (x) => { x.mid().paint(2.6, G.tile, 0.3); }, dress: P.nursery },
  extra: [{
    // Das Zimmer selbst ist klein und gut versteckt; hier davor stehen die Kisten, die Edda schon gepackt hatte.
    name: 'Vor dem Kinderzimmer', shape: (x) => { C.court(x, G.wood, 0.2); fires(x); }, dress: (x) => { P.nursery(x); lining(x, 14, 0.5, (s, i) => C.row(s, ['banner', 'crate', null, 'pillar', 'snow_drift'], i)); },
  }],
  boss: { name: 'Der Schlittenhof', shape: (x) => { P.sledgeYard(x); C.arenaBowls(x); }, dress: P.yardDress },
  mini: {
    // Jeden Morgen räumt er den Pass, jede Nacht schneit es wieder zu.
    name: 'Halvars Pass', boss: 'snow_warden', shape: (x) => { C.clearedPass(x); C.bowls(x, 2); },
    dress: (x) => { place(x, 3.2, P.wardenPost); place(x, 2.4, P.spared); lining(x, 18, -0.4, (s, i) => P.bank(s, i), 0.36); },
  },
  sides: {
    treasure: [
      { name: 'Kammer der Geschenke', shape: (x) => { C.court(x, G.tile); }, dress: (x) => { place(x, 3.3, P.gifts, P.gifts, C.larder); lining(x, 11, 0.5, (s, i) => C.row(s, ['snow_drift', 'banner', 'pillar_broken'], i)); } },
      { name: 'Zeughaus unter Schnee', shape: (x) => { C.court(x, G.stone); }, dress: (x) => { place(x, 3.3, C.armoury, C.watchTower, C.larder); lining(x, 11, 0.5, (s, i) => C.row(s, ['snow_drift', null, 'barrel'], i)); } },
      { name: 'Eiskeller unter der Treppe', shape: (x) => { x.mid().paint(5, G.ice, 1.4); }, dress: (x) => { place(x, 3.1, P.iceBlocks, P.spires, C.larder); lining(x, 13, 0.5, (s, i) => C.row(s, ['ice_spire', 'rock', 'snow_drift'], i)); } },
    ],
    shrine: [
      { name: 'Bildstock am Pass', shape: (x) => x.mid().paint(3.4, G.stone, 1.2), dress: (x) => { place(x, 3.3, P.pines, P.buriedSledge); lining(x, 13, 0.5, (s, i) => C.row(s, ['snow_drift', 'tree_pine', 'rock', null], i)); } },
      { name: 'Kapelle der Heimkehrer', shape: (x) => { C.court(x, G.tile, 0.4); }, dress: (x) => { place(x, 3.5, C.pews, C.kings); lining(x, 11, 0.5, (s, i) => C.row(s, ['pillar', 'snow_drift', 'candles'], i)); } },
    ],
    event: [
      { name: 'Wachstube mit kaltem Ofen', shape: (x) => { C.court(x, G.wood, 0.2); }, dress: (x) => { place(x, 3.5, C.hearth, C.armoury); lining(x, 11, 0.5, (s, i) => C.row(s, ['snow_drift', 'crate', 'banner_torn', null], i)); } },
      { name: 'Garten der Eisrosen', shape: (x) => { const a = front(x); if (a !== null) C.pond(x, a, 3.2, 0.8); }, dress: (x) => { place(x, 3.5, P.iceGarden, P.iceGarden); lining(x, 13, 0.5, (s, i) => C.row(s, ['fence', 'snow_drift', 'ice_spire', 'snow_drift'], i, 0.9)); } },
      { name: 'Rastplatz der Verwehten', dress: (x) => { place(x, 3.5, P.stuckCart, P.pines); lining(x, 13, 0.5, (s, i) => C.row(s, ['snow_drift', 'frozen_traveler', 'tree_pine', null], i)); } },
    ],
    merchant: [{ name: 'Hof des Schlittenmachers', shape: (x) => x.mid().paint(4.4, G.dirt, 1.4), dress: (x) => { place(x, 3.3, P.wainwright, P.woodpile); lining(x, 10, 0.5, (s, i) => C.row(s, ['snow_drift', 'lantern', 'firewood'], i)); } }],
    puzzle: [{ name: 'Hof der stillen Glocken', shape: (x) => { C.court(x, G.stone, 0.5); }, dress: (x) => { place(x, 2.9, C.kings, S.shrineNook); lining(x, 13, 0.5, (s, i) => C.row(s, ['pillar', 'snow_drift', 'rune_stone'], i)); } }],
  },
  wayside(s: Stage, l, i, side, half) {
    const { c } = s; if (!strung.has(l)) { strung.add(l); C.wayBowl(c, l, isFree(l.a) || isFree(l.b)); }
    const q = s.w(side * (half + 1.6), 0), j = c.idx(q.x, q.z), drop = !!c.solid[j] && c.fill[j] === SOLID.void, walled = !!c.solid[j] && c.fill[j] === SOLID.wall;
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('candles', side * (half + 0.1), 0, 0, { collide: 0, light: i % 4 ? false : '#ffb04a' }); return; }
    if (drop) { const edge = isFree(l.a) || isFree(l.b) ? half + 0.7 : 2.7; for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * edge, z, Math.PI / 2, { inSolid: true }); if (i % 2 && side > 0) s.put('lantern', edge - 0.2, 1); return; }
    // Die Auffahrt ist auf ganzer Länge beleuchtet
    if (l.a.slot === 'start' || l.b.slot === 'start') { s.put(i % 2 ? 'snow_drift' : 'torch', side * half, 0, -side * 1.57, { inSolid: !!(i % 2) }); return; }
    if (walled) { s.put((['banner', 'snow_drift', 'pillar_broken', 'snow_drift'] as const)[i % 4]!, side * (half + 0.1), 0, -side * 1.57); return; }
    if (l.kind === 'main') { if (i % 5 === 0) s.put(side > 0 ? 'torch' : 'statue_broken', side * half, 0, -side * 1.57); else if (i % 5 === 2 && side < 0) s.put('frozen_traveler', -half + 0.2, 0, s.rng.range(-0.3, 0.3)); else if (i % 5 === 3 && side < 0) s.put('lantern', -half, 0); else s.put(i % 2 ? 'snow_drift' : 'tree_pine', side * (half + 0.4), 0, 0, { scale: 1.1, inSolid: true }); }
    else if (i % 4 === 1) s.put(side > 0 ? 'fence' : 'lantern', side * half, 0, -side * 1.57); else if (i % 4 === 3) s.put('tree_pine', side * (half + 0.2), 0, 0, { scale: 1.15 }); else if (i % 4 === 2 && side > 0) s.put('snow_drift', half + 0.3, 0, 0, { inSolid: true });
  },
  finish(c: MapCanvas, p) {
    P.hardy(c); P.roads(c, p); P.snowfall(c, p); W.towers(c); if (isWhole(p)) { lamps(c, p, 'torch'); crown(c, p, CROWNS); } focus(c, p, G.snow, (r) => LOOM[r.name] ?? { kind: 'tower_ruin', size: 2.6, scale: 1 }); lowFront(c);
    P.verge(c);
    // Steinchen und kleine Wehen am Rand, die Mitte bleibt ruhig
    const calmly = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.6)); scatter(c, 3.4, 0.3, 9, 23, ['rock', 'snow_drift', 'rock'], (g, x, z) => g === G.snow && !calmly(x, z), [0.22, 0.4]);
    P.hardy(c); C.clearBowls(c, isHung(c) ? 0.8 : 0);
  },
};
// Je Auftrag ein eigenes Stück der Frostkrone (gen/sections/frostcrown)
frostcrown.sections = Object.fromEntries(Object.entries({ ...SLOPE, ...KEEP }).map(([id, l]) => [`q_${id}`, frost(l, frostcrown)]));
