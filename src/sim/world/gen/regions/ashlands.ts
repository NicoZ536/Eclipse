/** Die Aschelande: Lavaströme fließen vom Krater durch Terrassen, Schmiederuinen und die Reste der Sonnenkette. */
import { exact } from '../../../../core/exact';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse } from '../canvas';
import * as S from '../scenes';
import type { RoomCtx, Stage } from '../stage';
import * as A from './ashlands_scenes';
import * as F from './ashlands_scenes2';
import { build, thaw } from './ashlands_kit';
import { STORY } from './ashlands_look1';
import { FREE1 } from './ashlands_look2';
import { FREE2 } from './ashlands_look3';
import { FREE3 } from './ashlands_look4';
import { ASH_POOL } from './ashlands_pool';
import { DOOR_LOOKS } from './doors_ashlands';
import { cast, crown, isWhole, lamps } from './free_kit';
import { MORNING_LOOK } from './ashlands_look_morning';
import { edge, focus, landmark, lowFront, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND;
/** Richtung fort vom Krater, vom Raum aus gesehen */
const away = (x: RoomCtx) => exact.atan2(x.room.x - x.plan.boss.x, x.room.z - x.plan.boss.z);
/** Liegt die letzte freie Richtung nicht hinten im Bild? */
const inFront = (x: RoomCtx) => exact.cos(x.spots[x.spots.length - 1]! - BACK) < 0.4;
/** Lavaspalten in die vordersten freien Richtungen: Dort bleibt die Bühne offen, hinten ist Platz für den Blickfang. */
const cracks = (n: number, tilt = 0.25) => (x: RoomCtx) => { for (let i = 0; i < n && x.spots.length > 1 && (!i || inFront(x)); i++) A.fissure(x, x.spots.pop()!, i % 2 ? -tilt : tilt); };
/** Gusskanal in der vordersten freien Richtung */
const sluice = (x: RoomCtx, from: number) => { if (x.spots.length > 1) A.channel(x, x.spots.pop()!, from); };

const fights: RoomModule[] = [
  {
    name: 'Das Glutauge', core: 3.6,
    shape: (x) => { x.c.block(sdCircle(x.room.x, x.room.z, 3.8), x.room, 6, SOLID.lava, 0.3); },
    dress: (x) => {
      const m = x.mid(x.rng.range(0, TAU)); m.put('obsidian', 0, 0, 0, { scale: 1.8, inSolid: true }); m.ring('chain_pillar', 3, 2.35, { inSolid: true, face: 0, scale: 0.85, from: 0.3, to: 3.9 }); m.c.light(m.x, m.z, '#ff5a1e', 24, 14, 1, 0.2);
      A.place(x, 2.6, A.obsidianFan, A.shamanFire, A.obsidianFan); A.lining(x, 11, 1.3, (s, i) => F.broken(s, ['obsidian', 'rock', 'obsidian', null], i, 1.1));
    },
  },
  {
    name: 'Gebein des Himmelswals',
    dress: (x) => {
      // Ein einziger Leib vom Schädel bis zum Schwanz; die Knochensucher haben erst angefangen
      A.whale(x); x.mid().litter(['bones'], 5, 6); x.spots.filter((q) => exact.cos(q - BACK) < 0.55).slice(0, 2).forEach((a, i) => (i ? S.deadCamp : A.digSite)(x.at(a, x.room.r * 0.74))); A.lining(x, 9, 1.2, (s, i) => F.broken(s, ['rock', null, 'bones'], i));
    },
  },
  {
    name: 'Die Erstarrten', shape: (x) => { cracks(1)(x); x.mid().paint(5, G.dirt, 2); },
    dress: (x) => { A.place(x, 3.4, A.burntHouse); A.fleeing(x, away(x)); x.mid().litter(['urn', 'bones'], 6, 8); },
  },
  {
    name: 'Friedhof der Klingen', shape: (x) => x.mid().paint(x.room.r * 0.5, G.dirt, 2.4),
    dress: (x) => { A.place(x, 3, F.rampart, A.shamanFire); A.bladeField(x); A.lining(x, 11, 0.7, (s, i) => F.broken(s, ['banner_torn', 'banner_torn', null], i)); },
  },
  {
    name: 'Hof der Kalten Essen',
    shape: (x) => { A.hall(x, G.stone); sluice(x, x.room.r * 0.6); },
    dress: (x) => {
      A.place(x, 3, A.smithy, A.mouldPit, A.smithy, A.oreStore, A.slagHeap); F.masonry(x, x.room.r * 0.9);
      A.lining(x, 13, 2, (s, i) => F.broken(s, ['pillar_broken', 'crate', null, 'chain_pillar'], i)); x.rim(5, x.room.r * 0.68, (s, i) => s.put(i % 2 ? 'chain_pillar' : 'brazier', 0, 0));
    },
  },
  {
    // Der älteste Stamm ragt hinten auf (LOOM), die Mitte bleibt Lichtung
    name: 'Hain der Kohlebäume', shape: cracks(1),
    dress: (x) => { x.mid().paint(4.4, G.dirt, 1.8); x.spot(); A.place(x, 3.4, A.charredGrove, A.charredGrove); A.burntWood(x); },
  },
  {
    name: 'Das Schlotfeld', shape: cracks(2, 0.45),
    dress: (x) => { A.place(x, 3.2, A.vents, A.vents, A.slagHeap); A.ventField(x); },
  },
  {
    name: 'Bruch der Sonnenkette', core: 1.6,
    shape: (x) => { x.mid().paint(5.6, G.dirt, 1.8); x.mid().paint(2.8, G.corrupted, 1); },
    dress: (x) => {
      // Die Kette läuft quer durch den Raum; in der Mitte schlug der Splitter sie entzwei
      A.place(x, 2.8, F.breach, A.chainAnchor, S.battlefield);
      const line = [6.6, 9, 11.4, 13.8].flatMap((d): [number, number, number][] => [[0, d, 1], [0, -d, 1]]), m = x.mid(A.bestAxis(x, line, true));
      m.put('eclipse_shard', 0, 0, 0, { scale: 1.7 }); for (const [, d] of line) m.put('chain_pillar', 0, d, 0, { scale: 1.2, inSolid: true }); m.litter(['rubble'], 5, 5.6);
      A.lining(x, 9, 0.9, (s, i) => s.put(i % 2 ? 'rock' : 'obsidian', 0, 0));
    },
  },
  {
    name: 'Wacht am Glutstrom', shape: cracks(1, 0),
    dress: (x) => { A.place(x, 3.4, A.watchpost, F.rampart, S.garrison); A.lining(x, 10, 1.5, (s, i) => F.broken(s, ['fence', 'fence', 'torch', null], i)); },
  },
  {
    // Die dritte Mauer hielt am längsten. Auf der Innenseite sind die Kratzer.
    name: 'Bresche der Dritten Mauer', shape: (x) => x.mid().paint(x.room.r * 0.7, G.dirt, 2.4),
    dress: (x) => { const s = F.crossWall(x); landmark(s, 'tower_ruin', -1.6, 2.6, { lx: x.rng.chance(0.5) ? 6.4 : -6.4 }); x.spot(); A.place(x, 3, S.garrison, S.battlefield, A.slagHeap); A.lining(x, 11, 1.2, (s2, i) => F.broken(s2, ['rubble', null, 'banner_torn', 'rock'], i)); x.mid().litter(['bones'], 5, 9); },
  },
];

const keys: RoomModule[] = [
  {
    name: 'Thron der Schlacke', shape: (x) => { A.hall(x, G.stone); F.blackSun(x, 4.4, 9.8, 10); },
    dress: (x) => {
      // Der Thronende sitzt an der Rückwand und blickt über das Siegel
      const s = x.at(x.spot()!, x.room.r * 0.9 - 3.4); const n = x.c.props.length; if (landmark(s, 'statue_giant', 0, 2.5, { ground: G.stone })) x.c.props[n]!.variant = 0; for (const k of [-1, 1]) { s.put('brazier', k * 4, 1); s.put('urn', k * 3.2, 1.6); } s.put('candles', -0.9, 3.4); s.put('candles', 0.8, 3.5);
      A.place(x, 3, A.chainGang, A.chainAnchor); F.masonry(x, x.room.r * 0.9); A.lining(x, 15, 2, (s, i) => F.broken(s, ['pillar', 'banner_torn', 'pillar_broken', null], i));
    },
  },
  {
    name: 'Die Große Esse', core: 3.3,
    shape: (x) => { A.hall(x, G.tile); x.mid().paint(3.9, G.ember, 0.4); sluice(x, 6.8); if (inFront(x)) sluice(x, 7.6); },
    dress: (x) => {
      x.mid(BACK + Math.PI).put('forge_ruin', 0, 0, 0, { scale: 1.1 });
      A.place(x, 3, A.smithy, A.oreStore, A.mouldPit); F.masonry(x, x.room.r * 0.9); A.lining(x, 15, 2, (s, i) => F.broken(s, ['weapon_rack', 'pillar', null, 'crate'], i));
      for (const e of x.exits) for (const k of [-1, 1]) x.at(e + k * 0.42, x.room.r - 3.4).put('chain_pillar', 0, 0);
    },
  },
  {
    name: 'Ankerplatz der Sonnenkette', core: 1.4,
    shape: (x) => { for (const a of x.spots.slice(1).slice(-2)) A.crescent(x, a, 0.42); F.blackSun(x, 3.4, 8.8, 10); },
    dress: (x) => {
      const m = x.mid(BACK + Math.PI); m.put('monolith', 0, 0, 0, { scale: 1.15 }); m.ring('candles', 6, 2.4, { collide: 0 });
      x.spots.slice(0, 4).forEach((a) => A.chain(x.mid(a), [0, 6.8], [0, x.room.r + 2.4], 4, 1.15, true));
      A.lining(x, 12, 3.4, (s, i) => F.broken(s, ['brazier', 'rune_stone', 'rune_stone', null], i));
      A.place(x, 2.6, F.rampart);
    },
  },
];

/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben; sonst ein ausgebrannter Schlot */
const LOOM: Record<string, Focus> = { 'Haus am Schlot': { kind: 'house_ruin', size: 2.8, scale: 1 }, 'Hain der Kohlebäume': { kind: 'charred_tree', size: 0.7, scale: 2.4 }, 'Nest im Brustkorb': { kind: 'giant_ribs', size: 1, scale: 1.8 }, 'Windschatten der Riesenrippe': { kind: 'giant_ribs', size: 1, scale: 1.8 }, 'Kammer des Ersten Hammers': { kind: 'forge_ruin', size: 2.4, scale: 0.7 }, 'Obsidiangrotte': { kind: 'monolith', size: 1.1, scale: 1.3 }, 'Prüfplatz der Meister': { kind: 'statue', size: 0.8, scale: 1.6 } };

/** Freie Karte: Steht das Wahrzeichen eines Orts einem Ausgang im Weg, kommt eines davon an die nächste gute Stelle */
const CROWNS = [['statue', 1.7], ['chimney', 1], ['obelisk', 1.4], ['chain_pillar', 1.5], ['rock_large', 1.8], ['charred_tree', 1.8], ['monolith', 1.4], ['tower_ruin', 0.8]] as const;

export const ashlands: RegionGen = {
  module: (p, r) => (isWhole(p) ? cast(p, ASH_POOL).get(r) : undefined),
  glow: ['#ff7a26', '#8f7bd8'],
  route: 'organic', base: SOLID.cliff, ground: G.ash, gate: 'fire', fights, keys,
  land(c, p) {
    // Weite Gegenden abwechselnd: Lavasee, Festungsstadt, Basalt; ein Schlund gehört in den Abgrund, nicht hierher
    A.wilds(p, 11).forEach((q, i) => {
      const r = q.room + 4.5, kind = (['lava', 'ruin', 'lava', 'ruin', null] as const)[i % 5]; if (!kind) return;
      if (kind === 'ruin') A.foundations(c, q, r, c.rng.range(0, 1.5)); else A.basin(c, q, r * 0.8, SOLID.lava);
    });
    const off = c.rng.range(0, TAU); for (let i = 0; i < 4; i++) A.lavaStream(c, p, off + ((i + c.rng.range(-0.2, 0.2)) / 4) * TAU, c.rng.range(2.6, 3.8));
    F.curtain(c, p); A.calm(c);
  },
  room(c, r, x) {
    if (r.slot === 'boss') {
      c.tint(sdCircle(r.x, r.z, r.r + 9), r, r.r + 13, SOLID.lava, 2); F.keep(x); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.ash, 0, r.id + 1);
      for (const a of A.niches(x)) { const p = { x: r.x + exact.sin(a) * (r.r + 0.6), z: r.z + exact.cos(a) * (r.r + 0.6) }; c.carve(sdCircle(p.x, p.z, 3.9), p, 5, G.stone, 0, r.id + 1); }
      return;
    }
    if (isWhole(x.plan)) { c.carve(sdCircle(r.x, r.z, 5), r, 7, G.ash, 0.4, r.id + 1); return; } // Umriss und Boden bringt der gezogene Ort mit
    c.carve(sdEllipse(r.x, r.z, r.r * 1.05, r.r * c.rng.range(0.92, 1), c.rng.range(0, 3)), r, r.r + 4, G.ash, r.r > 9 ? 1.8 : 1.1, r.id + 1);
    // angeschnittene Nebenterrasse, damit Räume nicht gestanzt wirken
    if (r.slot === 'fight') { const a = c.rng.range(0, TAU), p = { x: r.x + exact.sin(a) * r.r * 0.6, z: r.z + exact.cos(a) * r.r * 0.6 }; c.carve(sdCircle(p.x, p.z, r.r * 0.55), p, r.r, G.ash, 1.3, r.id + 1); }
  },
  link(c, l) {
    // Über Lava wird der Weg zur schmalen Landbrücke aus Basalt
    const hot = l.pts.map((q) => { const i = c.idx(q.x, q.z); return !!c.solid[i] && c.fill[i] === SOLID.lava; }), wide = l.width / 2 + 0.6;
    for (let i = 1, from = 0; i < l.pts.length; i++) {
      const bridge = hot[i - 1]! || hot[i]!; if (i + 1 < l.pts.length && (hot[i]! || hot[i + 1]!) === bridge) continue;
      c.carvePath(l.pts.slice(from, i + 1), bridge ? Math.min(2.7, wide) : wide, bridge ? G.stone : G.ash, bridge ? 0.3 : 0.9); from = i;
    }
    if (l.kind !== 'secret') { c.carvePath(l.pts, 2.6, G.ash); c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), 2.3); } // zwischen den Räumen bleiben vier Meter frei
    c.paintPath(l.trail, l.kind === 'main' ? 1.6 : l.kind === 'side' ? 1.1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 0.7);
  },
  start: {
    name: 'Das Ausgebrannte Zolltor',
    dress: (x) => {
      // Das Tor schloss einst die Straße; heute steht es hinter den Reisenden und lässt niemanden mehr zurück
      const r = x.room.r, a = x.spot()!, g = x.at(a, r - 0.6), e = x.exits[0]!;
      landmark(g, 'gatehouse', 0, 2.2); F.wallRow(g, -9.4, -5.4, -0.2, 0, true); F.wallRow(g, 6.2, 10, -0.2, 0.35, true);
      g.put('brazier', -2.6, 2); g.put('urn', 2.4, 2.1); g.put('bones', 1.2, 2.4);
      for (const k of [-1, 1]) x.at(e + k * 0.6, r - 1.8).put(k < 0 ? 'brazier' : 'pillar_broken', 0, 0);
      const b = x.at(x.spot() ?? e + 1.75, r - 1.6); landmark(b, 'cart', 0, 1.1, { rot: 1.2 }); b.put('crate', 1.7, 0.2, 0.4); b.put('barrel', -1.8, 0.1); b.put('charred_tree', 2.8, -0.4, 0, { scale: 1.3 });
      A.lining(x, 9, 1.3, (s, i) => F.broken(s, ['charred_tree', null, 'rubble', 'rock'], i));
    },
  },
  camp: {
    name: 'Windschatten der Riesenrippe',
    dress: (x) => { A.place(x, 2.4, A.ribShelter, A.campGear); A.lining(x, 7, 1, (s, i) => s.put(i % 2 ? 'charred_tree' : 'rock', 0, 0)); },
  },
  secret: {
    name: 'Kammer des Ersten Hammers',
    shape: (x) => x.mid().paint(2.8, G.tile, 0.6),
    dress: (x) => { A.lining(x, 6, 1.2, (s, i) => s.put(i % 2 ? 'chain_pillar' : 'urn', 0, 0, 0, { scale: 0.8 })); A.place(x, 1.4, (s) => s.put('brazier', -1.6, 0.2, 0, { scale: 0.8 })); x.mid().ring('candles', 3, 2.6); },
  },
  boss: {
    name: 'Krater des Aschefürsten', shape: (x) => F.blackSun(x, 4.4, 10.2, 0),
    dress: (x) => {
      const r = x.room.r, { c } = x;
      A.niches(x).forEach((a, i) => {
        const s = x.at(a, r + 1); if (i % 2) { s.put('chain_pillar', 0, 0, 0, { scale: 1.7 }); s.put('brazier', -1.8, 0.6); if (i > 1) s.put('brazier', 1.8, 0.6); s.put('skull_pile', 0.4, 2); } else { s.put('forge_ruin', 0, 0, 0, { scale: 0.95 }); s.put('weapon_rack', -2.6, 2.4, 0.5); s.put('altar', 2.2, 2.6, 0, { scale: 0.6 }); }
      });
      F.keepTowers(x);
      // Die Sonnenkette liegt in der Lava um den Krater: glühende Glieder zwischen den Pfählen, die sie hielten
      x.rim(24, r + 7.4, (s, i) => { if (c.fill[c.idx(s.x, s.z)] !== SOLID.lava || c.props.some((q) => q.collide > 0 && dist(q.x, q.z, s.x, s.z) < q.collide + 3.4)) return; if (i % 3) s.put('sun_link', 0, 0, 1.57 + (i % 3 === 1 ? 0.16 : -0.16), { scale: 1.35, inSolid: true, light: false }); else s.put('chain_pillar', 0, 0, 1.57, { scale: 1.5, inSolid: true }); }, 0.2);
      // Am Rand erzählt jede Stelle etwas anderes: wer vor den Helden hier war, und für wen er das alles tat
      const busy = [...x.exits, ...A.niches(x)], spots = Array.from({ length: 16 }, (_, i) => BACK + (i % 2 ? 1 : -1) * (Math.ceil(i / 2) * 0.39 + 0.2)).filter((a) => busy.every((e) => Math.abs(wrapAngle(e - a)) > 0.3));
      const tales: ((s: Stage) => void)[] = [
        /* Linns Schlitten. Er hat ihn mitgebracht */ (s) => { s.paint(2.2, G.wood, 0.4, 0, -0.4); s.put('sled', 0, -0.4, 0.5, { scale: 1.1, variant: 0 }); s.put('candles', -1.5, 0.2); s.put('urn', 1.7, -0.2); },
        /* Das Heer, das vor den Helden kam */ (s) => { s.put('weapon_rack', 0, -0.6, 0.1, { scale: 1.1, variant: 2 }); s.put('banner_torn', -1.8, -0.4, 0.2, { scale: 1.4 }); s.put('skull_pile', 1.6, 0); s.put('bones', 0.4, 1); },
        (s) => { s.put('obsidian', 0, -0.4, 0.4, { scale: 1.7 }); s.put('bones', 1.6, 0.4); },
        /* Eine Bank mit Blick in die Glut, darauf ein Buch */ (s) => { s.put('garden_bench', 0, -0.4, Math.PI); s.put('lantern', 1.6, -0.4, 0, { scale: 1.1 }); s.put('skull_pile', -1.7, 0, 0, { scale: 0.9 }); },
        (s) => { s.put('statue_broken', 0, -0.4, 0.3, { scale: 1.3, variant: 1 }); s.put('rubble', 1.8, 0, 0.4); s.put('banner_torn', -1.7, -0.3, -0.2, { scale: 1.3 }); },
        (s) => { s.put('cage', 0, -0.4, 0.3, { scale: 1.2, variant: 1 }); s.put('bones', 1.4, 0.4); s.put('rubble', -1.7, 0, 1); },
      ];
      spots.slice(0, 9).forEach((a, i) => tales[i % tales.length]!(x.at(a, r - 2.3)));
    },
  },
  sides: {
    treasure: [
      { name: 'Verschüttete Lohnkammer', dress: (x) => { A.place(x, 2.8, A.oreStore, A.slagHeap); } },
      { name: 'Nest im Brustkorb', dress: (x) => { A.place(x, 2.6, A.ribDig, S.ribcage); A.lining(x, 7, 1.3, (s) => s.put('bones', 0, 0)); } },
      { name: 'Obsidiangrotte', dress: (x) => { A.place(x, 2.6, A.obsidianFan, A.vents); A.lining(x, 8, 1.2, (s) => s.put('obsidian', 0, 0)); } },
    ],
    shrine: [{ name: 'Kapelle der Stillen Hämmer', dress: (x) => { x.mid().paint(3.6, G.tile, 0.3); A.place(x, 2.8, A.chainAnchor); A.lining(x, 7, 1.3, (s, i) => s.put(i % 2 ? 'pillar' : 'pillar_broken', 0, 0)); } }],
    event: [
      { name: 'Feld der Wartenden', dress: (x) => { A.place(x, 3, S.ashGraves); A.fleeing(x, away(x), 0.55); } },
      { name: 'Verlassene Wachtglut', dress: (x) => { A.place(x, 3, A.watchpost, F.rampart); A.lining(x, 7, 1.3, (s, i) => F.broken(s, ['fence', 'fence', null], i)); } },
      { name: 'Haus am Schlot', dress: (x) => { A.place(x, 3, A.vents, A.burntHouse); } },
    ],
    merchant: [{ name: 'Umschlagplatz am Erzweg', dress: (x) => { A.place(x, 2.8, A.oreStore, S.wreck); A.lining(x, 5, 1.4, (s) => s.put('lantern', 0, 0)); } }],
    puzzle: [{ name: 'Prüfplatz der Meister', shape: (x) => { x.mid().paint(6, G.stone, 0.8); }, dress: (x) => { A.place(x, 2.4, A.chainAnchor); A.lining(x, 8, 1.2, (s, i) => s.put(i % 2 ? 'rune_stone' : 'pillar_broken', 0, 0)); } }],
  },
  wayside(s, l, i, side, half) {
    const q = s.w(side * (half + 1.6), 0), j = s.c.idx(q.x, q.z), lava = !!s.c.solid[j] && s.c.fill[j] === SOLID.lava;
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('obsidian', side * (half + 0.4), 0, 0, { scale: 0.65 }); return; }
    if (s.c.solid[j] && s.c.fill[j] === SOLID.wall) { s.put(i % 2 ? 'pillar_broken' : 'rubble', side * (half + 0.3), 0, 0, { inSolid: true }); return; }
    if (lava) { if (s.rng.chance(0.75)) s.put('chain_pillar', side * (half + 0.9), 0, 0, { inSolid: true, scale: 1.1 }); return; }
    if (l.kind === 'main' && i % 4 === 0) s.put('chain_pillar', side * (half + 0.1), 0, 0, { scale: 0.85 });
    else if (l.kind === 'main' && i % 4 === 2 && side > 0) s.put('brazier', half, 0);
    else if (i % 4 === 1 && side < 0) { s.put('charred_tree', side * (half + 0.2), 0); s.put('bones', side * (half - 0.8), 1.2); }
    else if (i % 5 === 3) s.put(l.kind === 'main' ? 'urn' : 'gravestone', side * half, 0, -side * 1.57);
    else if (l.kind === 'side' && i % 4 === 2 && side > 0) s.put('lava_vent', half, 0, 0, { scale: 0.7 });
  },
  finish(c, p) {
    const whole = isWhole(p); if (whole) thaw(c); else { F.drifts(c, p); F.roads(c, p); }
    c.speckle(G.path, G.dirt, 4, 0.76, 21); A.calm(c, 1); A.emberShore(c); F.towers(c); if (whole) { lamps(c, p, 'brazier'); crown(c, p, CROWNS); } else focus(c, p, G.ash, (r) => LOOM[r.name] ?? { kind: 'tower_ruin', size: 2.6, scale: 1 }); lowFront(c);
    edge(c, 3, 0.4, ['rock', 'charred_tree', 'rock_large', 'charred_tree', 'obsidian'], { fill: [SOLID.cliff], scale: [0.8, 1.35] });
    edge(c, 3, 0.3, ['obsidian', 'rock'], { fill: [SOLID.lava] }); edge(c, 3, 0.4, ['rubble', 'pillar_broken', 'urn'], { fill: [SOLID.ruin] });
    A.clearRibs(c); A.lavaRelics(c); A.lavaGlow(c, 36);
    scatter(c, 3.2, 0.3, 9, 23, ['rock', 'rock', 'rock', 'bones'], (g, x, z) => g === G.ash && c.owner[c.idx(x, z)] !== p.boss.id + 1, [0.25, 0.5]);
  },
};

// Je Auftrag ein eigenes Stück der Aschelande (gen/sections/ashlands)
ashlands.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE1, ...FREE2, ...FREE3, ...DOOR_LOOKS, ...MORNING_LOOK }).map(([id, l]) => [`q_${id}`, build(l, ashlands)]));
