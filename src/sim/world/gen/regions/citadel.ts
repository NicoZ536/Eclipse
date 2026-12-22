/** Die Zitadelle der Eclipse: Inseln aus Ringen und Augen über der Leere. Alles hier gibt es zweimal. */
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import * as C from './citadel_scenes';
import { scatter } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND, { pair, twinLight, lay, rings, ngon, radial } = C;
/** Aussichtskanzeln auf langen Brücken; beim Gelände festgelegt, beim Schmücken gebraucht */
const pulpits = new WeakMap<GenLink, Pt>();
/** gesplitterter Umriss: unregelmäßiges Vieleck mit scharfen Zacken */
const shard = (x: RoomCtx, n: number, lo = 0.93, hi = 1.16) => radial(x.room, x.rng.range(0, 1), Array.from({ length: n }, () => x.room.r * x.rng.range(lo, hi)));
/** schlichtes Vieleck, das den ganzen Raumradius abdeckt */
const plate = (x: RoomCtx, n: number, k = 1.05) => ngon(x.room, n, x.room.r * k, (x.spots[0] ?? 0) + Math.PI / n);

const fights: RoomModule[] = [
  { // Pupille aus Leere: der Kampf kreist um den Abgrund
    name: 'Das Blinde Auge', core: 4.4,
    shape: (x) => { const a = (x.spots[0] ?? 0) + Math.PI / 2; lay(x, C.both(plate(x, 12), C.lens(x.room, x.room.r * 1.24, x.room.r * 0.9, a))); rings(x, [x.room.r - 1.6, G.tile], [x.room.r - 3, G.stone]); x.c.paint(C.lens(x.room, 6.8, 4.7, a), x.room, 8, G.corrupted); x.c.block(C.lens(x.room, 4.5, 2.7, a), x.room, 6, SOLID.void); },
    dress: (x) => { x.mid().put('eclipse_shard', 0, 0, 0, { inSolid: true, scale: 1.4 }); x.scenes(x.room.r - 3.2, C.monoliths, C.goneGate, C.image); C.flank(x, 'obelisk', x.room.r - 1.5); },
  },
  { // Regalringe um zwei Schreibplätze
    name: 'Bibliothek der ungeschriebenen Tage',
    shape: (x) => { lay(x, plate(x, 16, 1.04)); C.apse(x, x.spots[0]!, 1.1, 3); rings(x, [x.room.r - 2, G.tile], [6.4, G.stone], [5.2, G.tile], [2.2, G.corrupted], [1.1, G.ash]); },
    dress: (x) => {
      const a = x.spot()!, R = x.room.r - 1.3, n = Math.floor((TAU * R) / 1.85);
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) x.at(a + k * (0.62 + i * 0.27), 6.6).put('bookshelf', 0, 0, Math.PI);
      x.rim(n, R, (s, i) => { if (i % 6 === 5) s.put('candles', 0, 0, 0, i % 12 === 5 ? {} : { light: false }); else s.put('bookshelf', 0, 0); }, 0.36);
      const s = x.at(a, x.room.r - 3.6); pair(s, 'table', 1.4, 0, Math.PI / 2); pair(s, 'candles', 0.5, -0.8); s.put('rune_stone', 0, -1.6);
      const b = x.spot(); if (b !== undefined) { const t = x.at(b, x.room.r - 4); pair(t, 'table', 1.2, 0, 0.3); s.litter(['rubble'], 3, 2, 0, 0, { collide: 0 }); }
    },
  },
  { // sechs Paare stehen Gericht über einen Riss
    name: 'Kreis der Zwölf Schatten', core: 1.9,
    shape: (x) => { lay(x, plate(x, 12, 1.08)); rings(x, [x.room.r - 0.4, G.tile], [x.room.r - 3.4, G.stone]); x.c.paint(C.rays(x.room, 6, 3, 8.4, x.spots[0]), x.room, 9, G.corrupted); },
    dress: (x) => { x.mid().put('rift', 0, 0, 0, { collide: 1.1, scale: 1.2 }); C.free(x, 6, 0.5, 0.6).forEach((t, i) => { const s = x.at(t, x.room.r - 1.8); if (pair(s, 'monolith', 1.45, 0, 0.2, { scale: 0.85 })) { s.put(i % 2 ? 'skull_pile' : 'candles', 0, 1.4); s.put(i % 2 ? 'crystal_blue' : 'crystal_violet', 0, -0.7, 0, { scale: 0.7 }); } }); },
  },
  { // die Insel hängt an Ketten; ihre Zacken sind die Anker
    name: 'Ankerplatz der Ketten', core: 2.7,
    shape: (x) => { const r = x.room.r; lay(x, C.both(radial(x.room, (x.spots[0] ?? 0), Array.from({ length: 16 }, (_, i) => r * (i % 2 ? 0.97 : 1.2))), sdCircle(x.room.x, x.room.z, r * 0.98))); rings(x, [r - 3.2, G.ash], [5.4, G.stone], [3.8, G.corrupted]); },
    dress: (x) => {
      const a = x.spots[0]!, r = x.room.r, m = x.mid(a); m.put('rift', 0, 0, 0, { scale: 1.3 }); pair(m, 'chain_pillar', 1.8, 0, Math.PI / 2);
      for (let i = 0; i < 8; i++) if (!x.exits.some((e) => Math.abs(wrapAngle(e - a - (i / 8) * TAU)) < 0.36)) { const s = x.at(a + (i / 8) * TAU, r * 1.02); s.put('chain_pillar', 0, 0); if (i % 2) twinLight(s, 1.6, 1.1, { scale: 0.7 }); }
      x.scenes(r - 3.6, C.prison, C.boundRift, C.prison);
    },
  },
  { // Halbmond, links wächst Kälte, rechts Dämmerung
    name: 'Garten der zwei Lichter',
    shape: (x) => { lay(x, plate(x, 14, 1.06)); const a = x.spot(); C.bite(x, a, x.room.r * 1.12, x.room.r * 0.58); const s = x.mid(a); for (const k of [-1, 1]) { const p = s.w(k * 9, 0); C.tone(x, sdBox(p.x, p.z, 6.8, 20, s.rot), k < 0 ? G.moss : G.corrupted); } rings(x, [4.6, G.tile], [3.4, G.stone]); },
    dress: (x) => { const a = x.spots[0]!, turn = (t: number) => wrapAngle(t - a), d = x.room.r - 3.4, l = C.free(x, 8, 0.42, 0.72).filter((t) => Math.abs(turn(t)) > 0.95), mid = l.find((t) => Math.abs(turn(t)) > 2.6);
      for (const t of l) (t === mid && l.length > 2 ? C.reaching : C.crystalBed(turn(t) > 0 ? 'crystal_violet' : 'crystal_blue'))(x.at(t, d)); pair(x.at(a, x.room.r * 0.42), 'pillar_broken', 2.7, 0); C.flank(x, 'urn', x.room.r - 1.2, 3.8); },
  },
  { // Umlaufbahnen im Boden, Steine als Gestirne, in der Mitte der Zeiger
    name: 'Sternwarte ohne Himmel', core: 1.8,
    shape: (x) => { const r = x.room.r; lay(x, plate(x, 16, 1.05)); rings(x, [r - 0.9, G.tile], [r - 2, G.stone], [7.6, G.corrupted], [6.6, G.stone], [4.4, G.tile], [3.4, G.stone], [2.2, G.corrupted]); },
    dress: (x) => {
      const r = x.room.r, o = x.rng.range(0, 6); x.mid(o).put('obelisk', 0, 0, 0, { scale: 1.4 });
      for (const [d, n, k] of [[7.1, 2, 'rune_stone'], [r - 1.4, 6, 'rune_stone']] as const) for (let i = 0; i < n; i++) x.at(o + d + (i / n) * TAU, d).put(k, 0, 0, 0, { scale: 1.1 });
      twinLight(x.mid(o + 1), 7.1, 0); x.scenes(r - 3.4, C.scribes, C.goneGate, C.monoliths);
    },
  },
  { // Längssaal: eine Seite steht, die andere ist ihr zerbrochenes Spiegelbild
    name: 'Saal der Spiegelbilder',
    shape: (x) => { const a = C.quiet(x) + Math.PI / 2, r = x.room.r, bar = (hw: number, g: number) => C.tone(x, sdBox(x.room.x, x.room.z, hw, r * 1.05 - 2, a), g); lay(x, sdBox(x.room.x, x.room.z, r * 0.92, r * 1.08, a, 5)); bar(r * 0.92 - 3.6, G.tile); bar(1.6, G.corrupted); },
    dress: (x) => {
      const a = C.quiet(x) + Math.PI / 2, r = x.room.r, m = x.mid(a + Math.PI), hw = r * 0.92 - 1.9; for (const z of [-9, -6, -3, 0, 3, 6, 9]) { m.put('pillar', -hw, z); m.put('pillar_broken', hw, z); }
      for (const z of [-7.5, -1.5, 1.5, 7.5]) { m.put('crystal_blue', -hw, z, 0, { scale: 0.6, light: Math.abs(z) > 2 ? undefined : false }); m.put('crystal_violet', hw, z, 0, { scale: 0.6, light: Math.abs(z) > 2 ? undefined : false }); } for (const t of [a, a + Math.PI]) if (!x.exits.some((e) => Math.abs(wrapAngle(e - t)) < 0.6)) C.image(x.at(t, r - 2.2)); m.litter(['rubble'], 6, 3, hw - 1, 0, { collide: 0 });
    },
  },
  { // hier endete die letzte Fahrt derer, die vor uns kamen
    name: 'Wo die Boten fielen',
    shape: (x) => { lay(x, shard(x, 11, 0.98, 1.18)); rings(x, [6, G.ash]); x.mid().paint(5, G.dirt, 1.6, 2, 3); C.bite(x, x.spots[2], x.room.r * 1.14, 4); },
    dress: (x) => { const d = x.room.r - 3.4; [C.lastStand, C.expedition, null, C.lastStand, C.image].forEach((f, i) => { const a = x.spots[i]; if (f && a !== undefined) f(x.at(a, d)); }); C.flank(x, 'banner_torn', x.room.r - 1.2, 3.8); x.mid().litter(['bones'], 6, 6); },
  },
  { // zwei verwachsene Scheiben: hier sollen die Zwei erwacht sein
    name: 'Wiege der Zwei',
    shape: (x) => { const r = x.room.r, m = x.mid(C.quiet(x)), p = [-1, 1].map((k) => m.w(0, k * r * 0.52)) as [Pt, Pt]; lay(x, C.both(sdCircle(x.room.x, x.room.z, r * 0.86), ngon(p[0], 9, r * 0.72), ngon(p[1], 9, r * 0.72, 0.35))); p.forEach((q, i) => { for (const [d, g] of [[6, i ? G.corrupted : G.moss], [4.8, G.tile], [2.6, i ? G.corrupted : G.moss]] as const) x.c.paint(sdCircle(q.x, q.z, d), q, d + 1, g); }); },
    dress: (x) => { const r = x.room.r, q = C.quiet(x), d = r * 0.95; for (const k of [-1, 1]) { const s = x.at(k < 0 ? q + Math.PI : q, d); s.put('coffin', 0, -0.4, Math.PI / 2); s.put('statue', 0, -2); pair(s, 'candles', 1.6, -0.2); s.ring(k < 0 ? 'crystal_violet' : 'crystal_blue', 4, 2.7, { from: Math.PI - 1.7, to: Math.PI + 1.7, scale: 0.7 }); } C.free(x, 6, 0.6, 0.9).filter((t) => Math.min(Math.abs(wrapAngle(t - q)), Math.abs(wrapAngle(t - q - Math.PI))) > 0.8).slice(0, 2).forEach((t, i) => (i ? C.monoliths : C.reaching)(x.at(t, r - 4.6))); },
  },
];

const keys: RoomModule[] = [
  { // ein Altar für jede Hälfte, dazwischen klafft, was fehlt
    name: 'Altar der geteilten Seele', core: 3.2,
    shape: (x) => { lay(x, plate(x, 10, 1.07)); rings(x, [x.room.r - 1.2, G.tile], [x.room.r - 2.8, G.stone]); C.eyeInlay(x.c, x.room, 9.5, x.spots[0]!); },
    dress: (x) => { const m = x.mid(x.spots[0]! + Math.PI), d = x.room.r - 3.3; pair(m, 'altar', 1.55, 0, Math.PI / 2); m.put('rift', 0, 0); m.ring('candles', 10, 3.6, { light: false }); x.scenes(d, C.sleepers, C.monoliths, C.reaching, C.boundRift); C.flank(x, 'statue', x.room.r - 1.6, 4.1); },
  },
  { // Prozessionsweg zu zwei Sitzen, von denen einer nie besetzt war
    name: 'Thronsaal der Zwei Kronen',
    shape: (x) => { const a = x.spots[0]!, r = x.room.r; lay(x, C.both(plate(x, 8, 1.1), sdCircle(x.room.x, x.room.z, r * 0.9))); C.apse(x, a, 0.95, 4); rings(x, [r - 2.4, G.tile], [r - 3.8, G.stone], [4.2, G.tile]); const p = C.polar(x.room, a, r * 0.42); x.c.paint(sdBox(p.x, p.z, 1.9, r * 0.45, a), p, r, G.corrupted); },
    dress: (x) => { const a = x.spot()!, r = x.room.r, s = x.at(a, r - 4.6), m = x.mid(a + Math.PI); C.thrones(s); for (const z of [-7.4, -4.4]) pair(m, ['statue', z < -5 ? 'statue' : 'statue_broken'], 4.8, z, Math.PI / 2); C.flank(x, 'pillar', r - 1.6, 4.1); C.archways(x, r - 0.4); x.scenes(r - 3.2, C.image, C.reliquary, C.sleepers); },
  },
  { // eine kleine Sonne, an acht Ketten gelegt
    name: 'Die Gefesselte Sonne', core: 3,
    shape: (x) => { lay(x, C.both(radial(x.room, x.spots[0]! , Array.from({ length: 12 }, (_, i) => x.room.r * (i % 2 ? 0.98 : 1.13))), sdCircle(x.room.x, x.room.z, x.room.r * 0.98))); rings(x, [x.room.r - 1.8, G.ash], [x.room.r - 3, G.stone]); x.c.paint(C.rays(x.room, 12, 5.2, 9.4, x.spots[0]), x.room, 11, G.corrupted); rings(x, [4.4, G.tile], [3.2, G.corrupted]); },
    dress: (x) => { const a = x.spots[0]!, r = x.room.r; const m = x.mid(a); m.put('eclipse_shard', 0, 0, 0, { scale: 2 }); m.ring('crystal_violet', 4, 2.4, { scale: 0.7, light: false, every: (i) => (i % 2 ? 'crystal_violet' : 'crystal_blue') }); for (const t of C.free(x, 4, 0.62, 0.9)) pair(x.at(t, 7), 'chain_pillar', 1.7, 0, 0.3); x.scenes(r - 2.8, C.monoliths, C.prison, C.goneGate, C.lastStand); },
  },
];

/** Umriss der Arena: Kreis mit zwei spitzen Augenwinkeln in Richtung `a` */
const arena = (r: GenRoom, a: number) => C.both(sdCircle(r.x, r.z, r.r), C.lens(r, r.r * C.EYE, r.r * 0.9, a + Math.PI / 2));
const boss: RoomModule = {
  name: 'Das Auge, das nicht blinzelt',
  shape: (x) => {
    const r = x.room.r, a = C.eyeAxis(x.plan), c = x.c; lay(x, arena(x.room, a));
    rings(x, [r - 0.6, G.tile], [r * 0.8, G.stone], [r * 0.7, G.tile], [r * 0.63, G.stone]); c.paint(C.rays(x.room, 16, 6.4, r * 0.62, a), x.room, r, G.corrupted); rings(x, [6.4, G.tile], [5.6, G.corrupted], [2.4, G.ash]);
  },
  dress: (x) => {
    const r = x.room.r, a = C.eyeAxis(x.plan), away = (t: number, g: number) => !x.exits.some((e) => Math.abs(wrapAngle(e - t)) < g);
    // In den Augenwinkeln stehen die Zwei und sehen einander an.
    for (const k of [0, Math.PI]) { const s = x.at(a + k, r * 1.14); s.put('statue_giant', 0, 0, 0, { variant: k ? 1 : 0 }); pair(s, k ? 'crystal_violet' : 'crystal_blue', 3.6, 0.6, 0, { scale: 1.2 }); pair(s, 'brazier', 1.6, 3.1, 0, { light: '#c04bff' }); }
    const n = 10; for (let i = 0; i < n; i++) {
      const t = a + ((i + 0.5) / n) * TAU, s = x.at(t, r - 1.7); if (!away(t, 0.34)) continue;
      if (!pair(s, 'monolith', 1.75, 0, 0.18)) continue; s.put('candles', 0, 0.2, 0, { light: false }); if (i % 2) s.put('rift', 0, -2.6, 0, { inSolid: true }); else s.put('eclipse_shard', 0, -3.6, 0, { inSolid: true, scale: 1.2 });
      const g = x.at(t + Math.PI / n, r - 1.3); if (i % 5 !== 4 && away(t + Math.PI / n, 0.3)) g.put('chain_pillar', 0, 0);
    }
  },
};

/** Umriss der Nebeninseln; wo eine Kammer anschließt, bleibt die Kante schlicht. */
const isle = (n: number, floor: (x: RoomCtx) => void): RoomModule['shape'] => (x) => { lay(x, x.room.type === 'puzzle' ? ngon(x.room, 16, x.room.r + 0.3) : plate(x, n, n < 8 ? 1.2 : 1.12)); floor(x); };
const moon = (x: RoomCtx) => { const a = x.spots.length > 2 ? x.spots[x.spots.length - 1] : undefined; C.bite(x, a, x.room.r * 1.12, x.room.r * 0.5); };
/** Szenen auf den freien Richtungen, die noch Rand unter sich haben */
const around = (x: RoomCtx, d: number, ...l: Parameters<RoomCtx['scenes']>[1][]) => { let i = 0; for (const f of l) { let a = x.spot(); while (a !== undefined && !x.c.open(...xy(C.polar(x.room, a, d)))) a = x.spot(); if (a === undefined) return i; f(x.at(a, d)); i++; } return i; };
const xy = (p: Pt): [number, number] => [p.x, p.z];

const sides: RegionGen['sides'] = {
  treasure: [
    { name: 'Strandgut der Welten', shape: isle(7, (x) => { rings(x, [x.room.r - 2.6, G.ash]); moon(x); }), dress: (x) => { around(x, x.room.r - 3, C.flotsam, C.flotsam); x.mid().litter(['bones', 'rubble'], 5, 5, 0, 0, { collide: 0 }); } },
    { name: 'Versiegeltes Reliquiar', shape: isle(8, (x) => { rings(x, [x.room.r - 1.6, G.tile], [4.6, G.stone], [3, G.tile]); C.apse(x, x.spots[0]!, 0.8, 2.5); }), dress: (x) => { around(x, x.room.r - 3, C.reliquary, C.image); C.flank(x, 'pillar', x.room.r - 1.5, 3.4); } },
    { name: 'Hort der leeren Hände', shape: isle(6, (x) => { rings(x, [x.room.r - 2, G.tile]); C.eyeInlay(x.c, x.room, 5, x.spots[0]!); }), dress: (x) => { around(x, x.room.r - 2.8, C.sleepers, C.monoliths); C.flank(x, 'obelisk', x.room.r - 1.5, 3.5); } },
  ],
  shrine: [{ name: 'Schrein der Zwillingsmonde', shape: isle(12, (x) => { const m = x.mid(x.spots[0]!); rings(x, [x.room.r - 1.4, G.tile], [x.room.r - 2.6, G.stone]); for (const k of [-1, 1]) { m.paint(2.6, k < 0 ? G.moss : G.corrupted, 0, k * 2.9, 0); m.paint(1.3, G.tile, 0, k * 2.9, 0); } }), dress: (x) => { twinLight(x.at(x.spots[0]!, x.room.r - 1.6), 3.4, 0); const b = C.free(x, 2, 0.5, 1.2)[1]; if (b !== undefined) pair(x.at(b, x.room.r - 1.4), 'statue', 1.5, 0, 0.3); C.flank(x, 'pillar_broken', x.room.r - 1.5, 3.4); } }],
  event: [
    { name: 'Kanzel über dem Nichts', shape: isle(6, (x) => { C.eyeInlay(x.c, x.room, 5.6, x.spots[0]! + Math.PI / 2); }), dress: (x) => { around(x, x.room.r - 2.8, C.goneGate, C.monoliths); C.flank(x, 'obelisk', x.room.r - 1.5, 3.5); } },
    { name: 'Halbmond der Stimmen', shape: isle(14, (x) => { rings(x, [x.room.r - 1.4, G.tile], [x.room.r - 2.6, G.stone], [3, G.corrupted], [2, G.stone]); moon(x); }), dress: (x) => { around(x, x.room.r - 2.8, C.image, C.boundRift); x.rim(8, x.room.r - 1.1, (s, i) => s.put(i % 2 ? 'rune_stone' : 'candles', 0, 0)); } },
    { name: 'Hof der Wartenden', shape: isle(8, (x) => { rings(x, [x.room.r - 2.2, G.tile], [4, G.corrupted], [3, G.tile]); }), dress: (x) => { x.rim(10, x.room.r - 1.4, (s, i) => s.put(i % 2 ? 'statue' : 'statue_broken', 0, 0), 0.5); around(x, x.room.r - 2.8, C.sleepers); } },
  ],
  merchant: [{ name: 'Letzter Stand vor dem Nichts', shape: isle(8, (x) => { rings(x, [x.room.r - 2, G.dirt], [3.6, G.tile]); }), dress: (x) => { around(x, x.room.r - 3, C.flotsam, C.expedition); C.flank(x, 'lantern', x.room.r - 1.3, 3.2); } }],
  puzzle: [{ name: 'Uhrwerk der stillen Zeiger', shape: isle(16, (x) => { rings(x, [x.room.r - 1.2, G.tile], [x.room.r - 2.4, G.stone], [5.4, G.corrupted], [4.4, G.tile]); const a = x.spots[0]!; for (const [t, l] of [[0, 2], [2.1, 1.4]] as const) { const p = C.polar(x.room, a + t, l); C.tone(x, sdBox(p.x, p.z, 0.75, l, a + t), G.corrupted); } }), dress: (x) => { for (const t of C.free(x, 6, 0.5, 0.75)) x.at(t, x.room.r - 0.9).put('obelisk', 0, 0); x.rim(12, x.room.r - 0.9, (s, i) => s.put(i % 3 ? 'urn' : 'rune_stone', 0, 0, 0, { scale: 0.9 }), 0.5); } }],
};

/** Trümmerinseln in der Leere, weit weg von allem Begehbaren. Das Auge zieht sie an: Splitter zeigen auf den Boss. */
function islands(c: MapCanvas, p: Plan) {
  const spots: { x: number; z: number; s: number }[] = [], done: { x: number; z: number; r: number }[] = [], b = p.boss; let forts = 0;
  for (let z = 10; z < p.h - 8; z += 7) for (let x = 10; x < p.w - 8; x += 7) { const q = { x: x + c.rng.range(-2, 2), z: z + c.rng.range(-2, 2) }, s = Math.min(C.gap(p, q.x, q.z) - 5.5, q.x - 4, q.z - 4, p.w - 4 - q.x, p.h - 4 - q.z, dist(q.x, q.z, b.x, b.z) - b.r - 22); if (s > 4) spots.push({ ...q, s }); }
  for (const q of c.rng.shuffle(spots).sort((m, n) => Number(n.s > 9) - Number(m.s > 9))) {
    if (done.length >= 10) return; let r = Math.min(q.s, c.rng.range(5, 13)); for (const o of done) r = Math.min(r, dist(o.x, o.z, q.x, q.z) - o.r - 8); if (r < 4) continue;
    done.push({ x: q.x, z: q.z, r }); const pull = Math.atan2(b.x - q.x, b.z - q.z);
    if (r > 7.5 && forts < 2 && c.rng.chance(0.5)) { // Ringfestung: Mauerkreis mit Kern, zwei Breschen
      forts++; const rot = c.rng.range(0, 3); c.tint(sdCircle(q.x, q.z, r), q, r + 1, SOLID.wall); c.tint(sdCircle(q.x, q.z, r - 2.4), q, r, SOLID.void); c.tint(sdBox(q.x, q.z, 1.6, r + 1, rot), q, r + 2, SOLID.void); c.tint(ngon(q, 6, r - 4.8, rot), q, r, SOLID.ruin);
    } else if (r > 6 && c.rng.chance(0.4)) { // geborstenes Auge: zwei Felslider um einen gemauerten Kern
      const rot = pull + Math.PI / 2; c.tint(C.lens(q, r, r * 0.62, rot), q, r + 1, SOLID.cliff); c.tint(C.lens(q, r + 1, r * 0.3, rot), q, r + 2, SOLID.void); c.tint(sdCircle(q.x, q.z, r * 0.2), q, r, SOLID.ruin);
    } else { // langer Splitter, dem kleinere vorausfliegen
      const v = (at: Pt, m: number) => radial(at, pull, [1, 0.5, 0.42, 0.72, 0.5, 0.4].map((k) => k * m * c.rng.range(0.85, 1)));
      const o = C.polar(q, pull, -r * 0.22); c.tint(v(o, r * 0.95), o, r + 1, c.rng.chance(0.7) ? SOLID.cliff : SOLID.ruin);
      const e = C.polar(q, pull + 0.35, r * 0.8); c.tint(v(e, r * 0.32), e, r, SOLID.cliff);
    }
  }
}
/** Lider: zwei gebrochene Mauerschalen zeichnen das Auge um die Arena nach. */
function eyelids(c: MapCanvas, p: Plan) {
  const b = p.boss, a = C.eyeAxis(p), sd = arena(b, a); for (const [off, th, fill, cuts] of [[7, 1.3, SOLID.wall, 6], [13.5, 1.7, SOLID.ruin, 4]] as const) {
    const hit = new Set<number>();
    c.each((x, z) => Math.abs(sd(x, z) - off) - th, b, b.r * C.EYE + off + 4, 0, (i, x, z) => { const t = ((Math.atan2(x - b.x, z - b.z) - a) / TAU) * cuts; if ((Math.abs(t - Math.round(t)) * TAU * (b.r + off)) / cuts > 2.2 && C.gap(p, x, z, b) > 4.5) hit.add(i); });
    while (hit.size) { // nur zusammenhängende Bögen, keine Krümel
      const stack = [hit.values().next().value!], arc: number[] = []; hit.delete(stack[0]!);
      while (stack.length) { const i = stack.pop()!; arc.push(i); for (const n of [i - 1, i + 1, i - c.w, i + c.w, i - c.w - 1, i - c.w + 1, i + c.w - 1, i + c.w + 1]) if (hit.delete(n)) stack.push(n); }
      if (arc.length > 26) for (const i of arc) c.fill[i] = fill;
    }
  }
}

export const citadel: RegionGen = {
  glow: ['#ffd58a', '#d24bd8'],
  route: 'straight', base: SOLID.void, ground: G.stone, gate: 'veil', fights, keys, boss, sides,
  land(c, p) { islands(c, p); eyelids(c, p); for (const l of p.links) { const m = C.pulpit(p, l); if (m) pulpits.set(l, m); } },
  // Nur der Kern: Umriss und Boden bestimmt der gezogene Baustein.
  room(c, r) { c.carve(sdCircle(r.x, r.z, r.r * 0.86), r, r.r + 1, G.stone, 0, r.id + 1); },
  link(c, l) {
    c.carvePath(l.pts, l.width / 2, l.kind === 'main' ? G.stone : l.kind === 'side' ? G.ash : G.corrupted); c.paintPath(l.trail, l.kind === 'main' ? 1.8 : 1.1, l.kind === 'main' ? G.tile : l.kind === 'side' ? G.stone : G.corrupted);
    const m = pulpits.get(l); if (m) { const n = l.pts.indexOf(m), a = l.pts[n - 1]!, b = l.pts[n + 1]!, rot = Math.atan2(b.x - a.x, b.z - a.z); c.carve(ngon(m, 8, 5.3, rot + Math.PI / 8), m, 7, G.stone); C.eyeInlay(c, m, 4.6, rot); }
  },
  start: {
    name: 'Schwelle ohne Schatten', shape: (x) => { lay(x, plate(x, 8, 1.1)); rings(x, [x.room.r - 0.8, G.tile], [x.room.r - 2.2, G.stone], [5, G.tile], [4, G.stone], [2, G.corrupted], [1, G.tile]); },
    dress: (x) => { const r = x.room.r; C.archways(x, r - 0.4); const b = x.at(x.spots[0]!, r - 1.4); pair(b, 'statue', 1.6, 0); b.put('rift', 0, -2.4, 0, { inSolid: true }); pair(b, 'candles', 2.9, 0.4); C.flank(x, ['crystal_blue', 'crystal_violet'], r - 1.7, 3.7); const t = x.spots[1]; if (t !== undefined) pair(x.at(t, r - 1.5), 'gravestone', 0.8, 0); x.rim(10, r - 1, (s, i) => s.put(i % 2 ? 'pillar_broken' : 'urn', 0, 0), 0.5); },
  },
  camp: {
    name: 'Rast im Windschatten der Welt', shape: (x) => { lay(x, plate(x, 9, 1.08)); C.apse(x, x.spots[0]!, 0.9, 3, SOLID.ruin); rings(x, [x.room.r - 1.8, G.tile], [5.4, G.dirt]); },
    dress: (x) => { x.scenes(x.room.r - 2.7, C.expedition, C.sleepers); C.flank(x, 'lantern', x.room.r - 1.2, 3.4); },
  },
  secret: {
    name: 'Kammer der ersten Erinnerung', shape: (x) => { lay(x, plate(x, 7, 1.24)); C.eyeInlay(x.c, x.room, 5, x.spots[0]! + Math.PI / 2); },
    dress: (x) => { const a = x.spots[0]!, r = x.room.r; for (const k of [-1, 1]) x.at(a + k * 1.15, r - 0.5).put('statue', 0, 0, 0, { variant: k < 0 ? 0 : 1 }); for (const k of [-1, 1]) x.at(a + k * 1.85, r - 0.5).put(k < 0 ? 'crystal_violet' : 'crystal_blue', 0, 0); x.rim(9, r - 0.4, (s, i) => s.put('candles', 0, 0, 0, i % 4 ? { light: false } : {}), 0.6); },
  },
  wayside(s, l, i, side, half) {
    const c = s.c, out = (d: number, z: number) => { const q = s.w(side * d, z); return c.inside(q.x, q.z) && !c.open(q.x, q.z); }, m = pulpits.get(l), hang = { inSolid: true };
    if (m && dist(m.x, m.z, s.x, s.z) < 5.5) return;
    if (l.kind === 'secret') { if (i % 2 && (i % 4 === 1 ? side > 0 : side < 0) && out(half + 1.4, 0)) s.put('eclipse_shard', side * (half + 1.3), 0, 0, { ...hang, scale: 0.6 }); return; }
    // Geländer: auf Hauptbrücken fast geschlossen, auf Stegen nur noch einseitig
    for (const z of [-1.5, 1.5]) if (out(half + 1, z) && (l.kind === 'main' ? s.rng.chance(0.88) : (i % 2 ? 1 : -1) === side)) s.put('bridge_rail', side * (half + 0.2), z, Math.PI / 2, hang);
    if (!out(half + 2, 0)) return;
    if (l.kind === 'main' && i % 4 === 1) s.put(side < 0 ? 'crystal_blue' : 'crystal_violet', side * (half + 1.5), 0, 0, { ...hang, scale: 1.1 });
    else if (l.kind === 'side' && i % 7 === 3 && side > 0) s.put('eclipse_shard', half + 2, 0, 0, hang);
  },
  finish(c, p) {
    // Bordkante: dunkler Saum, damit Inseln sich klar von der Leere lösen
    for (let z = 3; z < c.h - 3; z++) for (let x = 3; x < c.w - 3; x++) { const i = z * c.w + x; if (!c.solid[i] && c.owner[i] && (c.solid[i - 1] || c.solid[i + 1] || c.solid[i - c.w] || c.solid[i + c.w])) c.ground[i] = G.ash; }
    // Verderbnis und Verfall nur auf den Inseln, Brückenbeläge bleiben lesbar
    for (let i = 0; i < c.ground.length; i++) if (c.owner[i] && c.owner[i] !== p.boss.id + 1 && c.owner[i] !== p.start.id + 1 && c.ground[i] === G.stone) { const x = i % c.w, z = (i / c.w) | 0; if (c.noise(x, z, 9, 41) > 0.9) c.ground[i] = G.corrupted; else if (c.noise(x, z, 8, 42) > 0.88) c.ground[i] = G.ash; }
    scatter(c, 3.2, 0.3, 7, 43, ['rubble', 'rubble', 'bones'], (g) => g === G.ash || g === G.stone, [0.4, 0.8]);
    // Auf jeder Kanzel stehen zwei Gestalten einander gegenüber, dazwischen führt der Weg hindurch
    for (const l of p.links) { const m = pulpits.get(l); if (!m) continue; const n = l.pts.indexOf(m), a = l.pts[n - 1]!, b = l.pts[n + 1]!, s = new Stage(c, c.rng, m.x, m.z, Math.atan2(b.x - a.x, b.z - a.z)); for (const lz of [0, 0.6, -0.6, 1.2, -1.2]) if (pair(s, 'statue', l.width / 2 + 0.4, lz, Math.PI / 2, { scale: 0.9 })) break; }
    // Splitter, die neben den Inseln in der Leere treiben
    for (let z = 6; z < c.h - 6; z += 7) for (let x = 6; x < c.w - 6; x += 7) {
      const q = { x: x + c.rng.range(0, 6), z: z + c.rng.range(0, 6) }, i = c.idx(q.x, q.z); if (!c.solid[i] || c.fill[i] !== SOLID.void || !c.rng.chance(0.4)) continue;
      const d = C.gap(p, q.x, q.z); if (d > 2.5 && d < 6) c.prop(c.rng.pick(['rock', 'rock_large', 'rubble', 'obsidian']), q.x, q.z, { inSolid: true, scale: c.rng.range(0.6, 1.1) });
    }
  },
};
