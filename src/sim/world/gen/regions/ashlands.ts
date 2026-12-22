/** Die Aschelande: Lavaströme fließen vom Krater durch Terrassen, Schmiederuinen und die Reste der Sonnenkette. */
import { TAU } from '../../../../core/math';
import { GROUND, SOLID, sdCircle, sdEllipse } from '../canvas';
import * as S from '../scenes';
import type { RoomCtx } from '../stage';
import * as A from './ashlands_scenes';
import { edge, gateway, landmark, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND;
/** Richtung fort vom Krater, vom Raum aus gesehen */
const away = (x: RoomCtx) => Math.atan2(x.room.x - x.plan.boss.x, x.room.z - x.plan.boss.z);
/** Lavaspalten auf die nächsten freien Richtungen; mindestens eine bleibt für Szenen */
const cracks = (n: number, tilt = 0.25) => (x: RoomCtx) => { for (let i = 0; i < Math.min(n, x.spots.length - 1); i++) { const a = x.spot(); if (a !== undefined) A.fissure(x, a, i % 2 ? -tilt : tilt); } };

const fights: RoomModule[] = [
  {
    name: 'Das Glutauge', core: 3.6,
    shape: (x) => { x.mid().paint(5.4, G.ember, 0.8); x.c.block(sdCircle(x.room.x, x.room.z, 3.8), x.room, 6, SOLID.lava, 0.3); },
    dress: (x) => {
      const m = x.mid(x.rng.range(0, TAU)); m.put('obsidian', 0, 0, 0, { scale: 1.8, inSolid: true }); m.ring('chain_pillar', 4, 2.35, { inSolid: true, face: 0, scale: 0.85 }); m.c.light(m.x, m.z, '#ff5a1e', 24, 14, 1, 0.2);
      A.place(x, 2.6, A.obsidianFan, A.shamanFire, A.obsidianFan); A.lining(x, 9, 1.3, (s) => s.put('obsidian', 0, 0));
    },
  },
  {
    name: 'Gebein des Himmelswals',
    dress: (x) => {
      // Zwei Rippenreihen, dazwischen führt der Weg durch den Leib; am Ende der Schädel
      const ribs = [-9, -6, -3, 0, 3, 6, 9].flatMap((z) => [-1, 1].map((k): [number, number, number] => [k * (6.4 - Math.abs(z) * 0.2), z, 1.4 - Math.abs(z) * 0.05])), m = x.mid(A.bestAxis(x, ribs));
      for (const [lx, lz, k] of ribs) m.put('giant_ribs', lx, lz, lx > 0 ? -1.57 : 1.57, { scale: k });
      m.put('skull_pile', 0, x.room.r - 1, 0, { scale: 1.7 }); m.litter(['bones'], 8, 7); A.place(x, 2.4, A.ribDig, S.deadCamp);
    },
  },
  {
    name: 'Die Erstarrten', shape: (x) => { cracks(1)(x); x.mid().paint(5, G.dirt, 2); },
    dress: (x) => { A.place(x, 3.4, A.burntHouse); A.fleeing(x, away(x)); x.mid().litter(['urn', 'bones'], 6, 8); },
  },
  {
    name: 'Friedhof der Klingen', shape: (x) => x.mid().paint(x.room.r * 0.8, G.dirt, 1.6),
    dress: (x) => { A.place(x, 3, A.shamanFire); A.bladeField(x); A.lining(x, 12, 0.7, (s) => s.put('banner_torn', 0, 0)); },
  },
  {
    name: 'Hof der Kalten Essen',
    shape: (x) => { A.floorFrame(x, A.hall(x, G.stone) - 2.4); const a = x.spots[3]; if (a !== undefined) A.channel(x, a, x.room.r * 0.55); },
    dress: (x) => { for (let i = 0; i < 4; i++) x.at(x.exits[0]! + (i + 0.5) * (TAU / 4), x.room.r * 0.66).put(i % 2 ? 'chain_pillar' : 'brazier', 0, 0); A.place(x, 2.6, A.smithy, A.mouldPit, A.smithy); x.spot(); A.place(x, 2.6, A.oreStore, A.slagHeap); A.lining(x, 14, 0.9, (s, i) => s.put((['pillar_broken', 'crate', 'chain_pillar'] as const)[i % 3]!, 0, 0)); },
  },
  {
    name: 'Hain der Kohlebäume', core: 2, shape: cracks(1),
    dress: (x) => {
      x.mid().paint(4.4, G.ember, 1.2); x.mid(x.rng.range(0, TAU)).put('charred_tree', 0, 0, 0, { scale: 2.8 }); x.mid().ring('roots', 7, 2.4, { collide: 0 }); x.c.light(x.room.x, x.room.z, '#ff7a30', 14, 10, 1.6, 0.3);
      A.place(x, 3.4, A.charredGrove, A.charredGrove); A.burntWood(x);
    },
  },
  {
    name: 'Das Schlotfeld', shape: cracks(2, 0.45),
    dress: (x) => { A.place(x, 3.2, A.vents, A.vents, A.slagHeap); A.ventField(x); },
  },
  {
    name: 'Bruch der Sonnenkette', core: 1.6,
    shape: (x) => { x.mid().paint(5.4, G.ember, 1); x.mid().paint(3.6, G.corrupted, 0.8); },
    dress: (x) => {
      // Die Kette läuft quer durch den Raum; in der Mitte schlug der Splitter sie entzwei
      const line = [5.6, 8, 10.4, 12.8].flatMap((d): [number, number, number][] => [[0, d, 1], [0, -d, 1]]), m = x.mid(A.bestAxis(x, line, true));
      m.put('eclipse_shard', 0, 0, 0, { scale: 1.7 }); for (const [, d] of line) m.put('chain_pillar', 0, d, 0, { scale: 1.2, inSolid: true }); m.ring('rubble', 6, 4.7, { from: 0.5, to: 5.8 });
      A.place(x, 2.8, A.chainAnchor, S.battlefield, A.obsidianFan); A.lining(x, 9, 0.9, (s, i) => s.put(i % 2 ? 'rock' : 'obsidian', 0, 0));
    },
  },
  {
    name: 'Wacht am Glutstrom', shape: cracks(1, 0),
    dress: (x) => { A.place(x, 3.6, A.watchpost, S.battlefield, S.garrison); A.lining(x, 9, 1.5, (s, i) => s.put(i % 3 ? 'fence' : 'torch', 0, 0)); },
  },
];

const keys: RoomModule[] = [
  {
    name: 'Thron der Schlacke', core: 3.2, shape: (x) => { A.hall(x, G.stone); A.sunFloor(x, 5, 9, 8, x.exits[0]!); },
    dress: (x) => {
      const m = x.mid(x.exits[0]!); m.put('statue_giant', 0, 0); m.ring('brazier', 6, 7, { from: 0.52, to: 0.52 + (TAU * 5) / 6 });
      A.place(x, 2.4, A.chainAnchor, A.chainGang, A.chainAnchor); A.lining(x, 18, 0.9, (s, i) => s.put(i % 2 ? 'pillar' : 'banner_torn', 0, 0));
    },
  },
  {
    name: 'Die Große Esse', core: 3.3,
    shape: (x) => { A.hall(x, G.tile); x.mid().paint(4.6, G.ember, 0.3); for (let i = 0; i < 2; i++) { const a = x.spots[i]; if (a !== undefined) A.channel(x, a, 6.8); } },
    dress: (x) => {
      x.mid(x.exits[0]!).put('forge_ruin', 0, 0, 0, { scale: 1.1 }); x.spot(); x.spot();
      A.place(x, 2.6, A.smithy, A.oreStore, A.mouldPit); A.lining(x, 20, 0.9, (s, i) => s.put((['weapon_rack', 'pillar', 'crate'] as const)[i % 3]!, 0, 0));
      for (const e of x.exits) for (const k of [-1, 1]) x.at(e + k * 0.42, x.room.r - 3.4).put('chain_pillar', 0, 0);
    },
  },
  {
    name: 'Ankerplatz der Sonnenkette', core: 1.4,
    shape: (x) => { for (const a of x.spots.slice(0, 3)) A.crescent(x, a, 0.42); A.sunFloor(x, 3.6, 7.6, 6, x.exits[0]!); },
    dress: (x) => {
      const m = x.mid(x.exits[0]!); m.put('monolith', 0, 0, 0, { scale: 1.15 }); m.ring('candles', 9, 2.4, { collide: 0 });
      x.spots.slice(0, 4).forEach((a) => A.chain(x.mid(a), [0, 5.6], [0, x.room.r + 2.4], 4, 1.15, true));
      A.lining(x, 12, 3.4, (s, i) => s.put(i % 3 ? 'rune_stone' : 'brazier', 0, 0));
    },
  },
];

export const ashlands: RegionGen = {
  glow: ['#ff7a26', '#8f7bd8'],
  route: 'organic', base: SOLID.cliff, ground: G.ash, gate: 'fire', fights, keys,
  land(c, p) {
    // Weite Gegenden abwechselnd: Lavasee, Einsturzschlund, Schmiedestadt
    A.wilds(p, 11).forEach((q, i) => {
      const r = q.room + 4.5, kind = ['lava', 'void', 'ruin', 'lava'][i % 4]!;
      if (kind === 'ruin') A.foundations(c, q, r, c.rng.range(0, 1.5));
      else A.basin(c, q, r, SOLID[kind as 'lava' | 'void']);
    });
    const off = c.rng.range(0, TAU); for (let i = 0; i < 5; i++) A.lavaStream(c, p, off + (i / 5) * TAU, c.rng.range(3.4, 4.6));
    A.calm(c);
  },
  room(c, r, x) {
    if (r.slot === 'boss') {
      c.tint(sdCircle(r.x, r.z, r.r + 9), r, r.r + 13, SOLID.lava, 2); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.ash, 0, r.id + 1);
      for (const a of A.niches(x)) { const p = { x: r.x + Math.sin(a) * (r.r + 0.6), z: r.z + Math.cos(a) * (r.r + 0.6) }; c.carve(sdCircle(p.x, p.z, 3.9), p, 5, G.stone, 0, r.id + 1); }
      return;
    }
    c.carve(sdEllipse(r.x, r.z, r.r * 1.05, r.r * c.rng.range(0.92, 1), c.rng.range(0, 3)), r, r.r + 4, G.ash, r.r > 9 ? 1.8 : 1.1, r.id + 1);
    // angeschnittene Nebenterrasse, damit Räume nicht gestanzt wirken
    if (r.slot === 'fight') { const a = c.rng.range(0, TAU), p = { x: r.x + Math.sin(a) * r.r * 0.6, z: r.z + Math.cos(a) * r.r * 0.6 }; c.carve(sdCircle(p.x, p.z, r.r * 0.55), p, r.r, G.ash, 1.3, r.id + 1); }
  },
  link(c, l) {
    // Über Lava wird der Weg zur schmalen Landbrücke aus Basalt
    const hot = l.pts.map((q) => { const i = c.idx(q.x, q.z); return !!c.solid[i] && c.fill[i] === SOLID.lava; }), wide = l.width / 2 + 0.6;
    for (let i = 1, from = 0; i < l.pts.length; i++) {
      const bridge = hot[i - 1]! || hot[i]!; if (i + 1 < l.pts.length && (hot[i]! || hot[i + 1]!) === bridge) continue;
      c.carvePath(l.pts.slice(from, i + 1), bridge ? Math.min(2.7, wide) : wide, bridge ? G.stone : G.ash, bridge ? 0.3 : 0.9); from = i;
    }
    c.paintPath(l.trail, l.kind === 'main' ? 1.6 : l.kind === 'side' ? 1.1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 0.7);
  },
  start: {
    name: 'Das Ausgebrannte Zolltor',
    dress: (x) => {
      const e = x.exits[0]!, r = x.room.r; gateway(x.at(e, r - 0.4)); landmark(x.at(e + Math.PI, r - 0.6), 'gatehouse', 0, 2.2);
      for (const k of [-1, 1]) { x.at(e + k * 0.6, r - 1.8).put('brazier', 0, 0); x.at(e + k * 0.95, r - 1.5).put('banner_torn', 0, 0); x.at(e + Math.PI + k * 0.35, r - 1.9).put('urn', 0, 0); x.at(e + Math.PI + k * 0.8, r - 1.4).put('charred_tree', 0, 0, 0, { scale: 1.3 }); }
      landmark(x.at(e + 1.75, r - 1.4), 'cart', 0, 1.1, { rot: 1.2 }); x.at(e + 1.42, r - 2).put('crate', 0, 0); x.at(e + 1.3, r - 2.2).put('barrel', 0, 0); x.at(e - 1.7, r - 1.8).put('chain_pillar', 0, 0); x.at(e - 2, r - 1.6).put('chain_pillar', 0, 0, 0, { scale: 0.8 });
    },
  },
  camp: {
    name: 'Windschatten der Riesenrippe',
    dress: (x) => { A.place(x, 2.6, A.ribShelter, (s) => { s.put('cart', 0, 0, 1.4); s.put('barrel', 1.8, 0); s.put('barrel', 1.9, -1); s.put('weapon_rack', -2.2, -0.3, 0.4); }); A.lining(x, 7, 1, (s, i) => s.put(i % 2 ? 'charred_tree' : 'rock', 0, 0)); },
  },
  secret: {
    name: 'Kammer des Ersten Hammers',
    shape: (x) => { A.sunFloor(x, 1.6, 3.6, 6); },
    dress: (x) => { A.lining(x, 6, 1.2, (s, i) => s.put(i % 2 ? 'chain_pillar' : 'urn', 0, 0, 0, { scale: 0.8 })); A.place(x, 1.4, (s) => { s.put('brazier', -1.6, 0.2, 0, { scale: 0.8 }); s.put('brazier', 1.6, 0.2, 0, { scale: 0.8 }); }); x.mid().ring('candles', 5, 2.6); },
  },
  boss: {
    name: 'Krater des Aschekönigs', shape: (x) => { A.sunFloor(x, 3.4, 11, 10, x.exits[0]!); x.mid().paint(1.6, G.ember); },
    dress: (x) => {
      const r = x.room.r;
      A.niches(x).forEach((a, i) => {
        const s = x.at(a, r + 1); if (i % 2) { s.put('chain_pillar', 0, 0, 0, { scale: 1.7 }); s.put('brazier', -1.8, 0.6); s.put('brazier', 1.8, 0.6); s.put('skull_pile', 0, 2); } else { s.put('forge_ruin', 0, 0, 0, { scale: 0.95 }); s.put('weapon_rack', -2.6, 2.4, 0.5); s.put('altar', 2.2, 2.6, 0, { scale: 0.6 }); }
      });
      // Die Kette umspannt den Krater in der Lava; nur die Landbrücken durchbrechen sie
      x.rim(34, r + 7, (s, i) => s.put(i % 4 === 3 ? 'obsidian' : 'chain_pillar', 0, 0, 1.57, { scale: i % 4 === 3 ? 1.5 : 1.1, inSolid: true }), 0.18);
      x.rim(20, r - 1, (s, i) => s.put((['obsidian', 'bones', 'rubble', 'banner_torn'] as const)[i % 4]!, 0, 0), 0.32);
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
      { name: 'Verlassene Wachtglut', dress: (x) => { A.place(x, 3, A.watchpost); A.lining(x, 6, 1.3, (s) => s.put('fence', 0, 0)); } },
      { name: 'Haus am Schlot', dress: (x) => { A.place(x, 3, A.vents, A.burntHouse); } },
    ],
    merchant: [{ name: 'Umschlagplatz am Erzweg', dress: (x) => { A.place(x, 2.8, A.oreStore, S.wreck); A.lining(x, 5, 1.4, (s) => s.put('lantern', 0, 0)); } }],
    puzzle: [{ name: 'Prüfplatz der Meister', shape: (x) => { x.mid().paint(5.2, G.stone, 0.3); A.sunFloor(x, 1.6, 5.4, 8); }, dress: (x) => { A.place(x, 2.4, A.chainAnchor); A.lining(x, 8, 1.2, (s, i) => s.put(i % 2 ? 'rune_stone' : 'pillar_broken', 0, 0)); } }],
  },
  wayside(s, l, i, side, half) {
    const q = s.w(side * (half + 1.6), 0), j = s.c.idx(q.x, q.z), lava = !!s.c.solid[j] && s.c.fill[j] === SOLID.lava;
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('obsidian', side * (half + 0.4), 0, 0, { scale: 0.65 }); return; }
    if (lava) { s.put('chain_pillar', side * (half + 0.9), 0, 0, { inSolid: true, scale: 1.1 }); return; }
    if (l.kind === 'main' && i % 4 === 0) s.put('chain_pillar', side * (half + 0.1), 0, 0, { scale: 0.85 });
    else if (l.kind === 'main' && i % 4 === 2 && side > 0) s.put('brazier', half, 0);
    else if (i % 4 === 1 && side < 0) { s.put('charred_tree', side * (half + 0.2), 0); s.put('bones', side * (half - 0.8), 1.2); }
    else if (i % 5 === 3) s.put(l.kind === 'main' ? 'urn' : 'gravestone', side * half, 0, -side * 1.57);
    else if (l.kind === 'side' && i % 4 === 2 && side > 0) s.put('lava_vent', half, 0, 0, { scale: 0.7 });
  },
  finish(c, p) {
    A.terraces(c, p); c.speckle(G.path, G.dirt, 5, 0.66, 21); A.calm(c, 1); A.emberShore(c);
    edge(c, 3, 0.4, ['rock', 'charred_tree', 'rock_large', 'charred_tree', 'obsidian'], { fill: [SOLID.cliff, SOLID.void], scale: [0.8, 1.35] });
    edge(c, 3, 0.3, ['obsidian', 'rock'], { fill: [SOLID.lava] }); edge(c, 3, 0.4, ['rubble', 'pillar_broken', 'urn'], { fill: [SOLID.ruin] });
    A.lavaRelics(c); A.lavaGlow(c, 36);
    scatter(c, 3.2, 0.3, 9, 23, ['rock', 'rock', 'rock', 'bones'], (g, x, z) => g === G.ash && c.owner[c.idx(x, z)] !== p.boss.id + 1, [0.25, 0.5]);
  },
};
