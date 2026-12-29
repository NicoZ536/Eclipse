/** Die Zitadelle der Eclipse: Schollen eines zerbrochenen Palasts über der Leere. Alles hier gibt es zweimal, nie zweimal gleich. */
import { exact } from '../../../../core/exact';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import * as C from './citadel_scenes';
import * as S from './citadel_scenes2';
import { flood, type Drawn } from './citadel_halls';
import { FREE_1 } from './citadel_free';
import { FREE_2 } from './citadel_free2';
import { FREE_3 } from './citadel_free3';
import { FREE_4 } from './citadel_free4';
import { CITADEL_POOL } from './citadel_pool';
import { STORY } from './citadel_story';
import { cast, crown, isFree, isWhole, lamps, lead, reserve } from './free_kit';
import { focus, gateway, lowFront, scatter, wall } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND, { pair, lay, floe, ways, plaza, vein, splits, stand, fringe, polar } = C;
interface Ledge extends Pt { /** Blick vom Rand zur Brücke */ rot: number; back: boolean }
/** Aussichtskanzeln und Felsvorsprünge der Brücken; beim Gelände festgelegt, beim Schmücken gebraucht */
const pulpits = new WeakMap<GenLink, Pt>(), ledges = new WeakMap<GenLink, Ledge[]>();
const clearOf = (x: RoomCtx, t: number, g: number) => !x.exits.some((e) => Math.abs(wrapAngle(e - t)) < g);

const fights: RoomModule[] = [
  { // Pupille aus Leere: der Kampf kreist um den Abgrund
    name: 'Das Blinde Auge', core: 4.4,
    shape: (x) => { const r = x.room, a = x.rng.range(0.5, 1.1) + BACK; lay(x, C.both(floe(x, 0.94, 1.14), C.lens(r, r.r * 1.24, r.r * 0.86, a))); ways(x); C.tone(x, sdCircle(r.x, r.z, 7.6), G.stone, 1); x.c.block(C.lens(r, 4.7, 2.9, a), r, 6, SOLID.void, 0.5); x.c.tint(sdCircle(r.x, r.z, 1.5), r, 3, SOLID.ruin); /* Felsnadel, die den Splitter trägt */ for (const t of [0.4, 2.3, 4.4]) vein(x, a + t, 4.4, x.rng.range(7, 9.5)); C.apse(x, 0.9, 2.6); splits(x, 1, 2.4); x.c.light(r.x, r.z + 1, '#ffd58a', 20, 12, 0.6, 0.08); },
    dress: (x) => { x.mid().put('eclipse_shard', 0, 0, 0, { inSolid: true, scale: 1.4 }); stand(x, 3.2, S.monoliths, S.image, S.goneGate); fringe(x, 1); },
  },
  { // Regale stehen nur noch an der Rückwand; davor zwei Schreibplätze
    name: 'Bibliothek der Leeren Bücher',
    shape: (x) => { lay(x, floe(x, 0.98, 1.12)); C.apse(x, 1.25, 3); ways(x); plaza(x, x.room.r * 0.78); splits(x, 2, 2.6); },
    dress: (x) => {
      const a = x.spot()!, sh = (t: number, d: number) => { if (clearOf(x, t, 0.36)) x.at(t, d).put(x.rng.chance(0.12) ? 'candles' : 'bookshelf', 0, 0, x.rng.range(-0.06, 0.06)); };
      for (let t = -1.3; t < 1.3; t += 0.16) if (x.rng.chance(0.84)) sh(BACK + t, wall(x, BACK + t) - 1);
      const s = x.at(a, x.room.r - 3.8); for (const k of [-1, 1]) s.put('bookshelf', k * 3.6, -0.7, -k * 1.1); s.put('table', -1.4, 0, Math.PI / 2); s.put('table', 1.6, 0.3, 1.2); s.put('candles', -0.3, -0.7); s.put('rune_stone', 0.2, -1.7); stand(x, 3.6, S.scribes); fringe(x, 0, 5, ['rubble', 'crate', 'urn']);
    },
  },
  { // sechs Paare stehen Gericht über einen Riss
    name: 'Kreis der Zwölf Schatten', core: 1.9,
    shape: (x) => { lay(x, floe(x)); ways(x); plaza(x, x.room.r * 0.62); for (let i = 0; i < 5; i++) vein(x, i * 1.26 + x.rng.range(-0.3, 0.3), 1.6, x.rng.range(4, 7.5)); C.apse(x, 0.8, 2.4, SOLID.ruin); splits(x, 2); },
    dress: (x) => { x.mid().put('rift', 0, 0, 0, { collide: 1.1, scale: 1.2 }); C.free(x, 6, 0.48, 0.62).forEach((t, i) => { for (const m of [1.8, 1.4, 1.1]) { const s = x.at(t, Math.min(wall(x, t) - m, x.room.r * 0.95)); if (!pair(s, 'monolith', 1.45, 0, 0.2, { scale: x.rng.range(0.78, 1.02) })) continue; if (i % 2 === 0) s.put(i % 4 ? 'skull_pile' : 'candles', 0.2, 1.4); break; } }); fringe(x, 1, 4); },
  },
  { // die Scholle hängt nur noch an Ketten; ihre Nachbarn sind die Anker
    name: 'Vertäuung der Letzten Scholle', core: 2.7,
    shape: (x) => { lay(x, floe(x, 0.88, 1.24, 11)); ways(x); C.tone(x, C.crag(x.c, x.room, 4.6, 6), G.stone, 0.8); vein(x, x.spots[0]! + 0.3, x.room.r, 2.4); vein(x, x.spots[0]! + 3.5, 2.4, 7); splits(x, 3, 3.6); },
    dress: (x) => { const m = x.mid(x.spots[0]!); m.put('rift', 0, 0, 0, { scale: 1.3 }); pair(m, 'chain_pillar', 1.8, 0, Math.PI / 2, { variant: 1 }); /* gestutzt: in der Mitte steht nichts Hohes */ for (const t of C.free(x, 5, 0.4, 0.62)) if (exact.cos(t - BACK) > -0.2) C.moor(x, t); stand(x, 3.6, S.prison, S.boundRift); fringe(x, 1, 6, ['rubble', 'obsidian', 'rock']); },
  },
  { // eine Hälfte wächst als Kristall, in der anderen hat jemand Laternen aufgestellt
    name: 'Garten der Zwei Lichter',
    shape: (x) => { lay(x, floe(x, 0.94, 1.16)); const a = x.spot(); C.bite(x, a, x.room.r * 1.14, x.room.r * 0.5); const s = x.mid(a), p = s.w(-9, 0); C.tone(x, sdBox(p.x, p.z, 8, 20, s.rot + 0.12), G.moss, 1.6); ways(x); plaza(x, 4.8); splits(x, 1); },
    dress: (x) => { const a = x.spots[0]!, turn = (t: number) => wrapAngle(t - a), l = C.free(x, 6, 0.42, 0.78).filter((t) => Math.abs(turn(t)) > 0.95 && exact.cos(t - BACK) > -0.7);
      l.forEach((t) => (turn(t) > 0 ? S.lanternBed : S.crystalBed)(x.at(t, wall(x, t) - 3))); pair(x.at(a, x.room.r * 0.44), 'pillar', 2.7, 0); fringe(x, 0, 6); },
  },
  { // eine Umlaufbahn im Boden, Steine als Gestirne, in der Mitte der Zeiger
    name: 'Sternwarte ohne Himmel', core: 1.8,
    shape: (x) => { const r = x.room, o = x.rng.range(0, 6); lay(x, floe(x, 0.98, 1.1)); C.apse(x, 1.1, 2.6); ways(x, 1.4); /* Zifferblatt: ruhige Kruste, ein Plattenring, ein Zeiger; die Wege münden in den Ring */ C.tone(x, sdCircle(r.x, r.z, 9.6), G.dirt, 0.6); C.tone(x, C.arc(r, 7.6, 1.05, (t) => { const q = wrapAngle(t - o); return Math.abs(q) < 0.3 || (q > 1.9 && q < 2.1); }), G.tile); const h = polar(r, o + 2.6, 4); C.tone(x, sdBox(h.x, h.z, 0.8, 4, o + 2.6), G.tile); plaza(x, 3); vein(x, o, 2.6, 8); splits(x, 1); },
    dress: (x) => { const o = x.rng.range(0, 6); x.mid(o).put('obelisk', 0, 0, 0, { scale: 1.05, variant: 0 }); for (const [t, k] of [[0, 1.2], [1.5, 0.8], [2.4, 1], [4.4, 0.7]] as const) x.at(o + t, 7.6).put('rune_stone', 0, 0, 0, { scale: k }); stand(x, 3.2, S.scribes, S.goneGate, S.monoliths); fringe(x, 1); },
  },
  { // Längssaal: hinten stehen die Säulen, vorn liegt ihr zerbrochenes Spiegelbild
    name: 'Saal der Spiegelbilder',
    shape: (x) => { const r = x.room, a = hall(x), bar = (hw: number, k: number, g: number, q: number) => C.tone(x, sdBox(r.x, r.z, hw, r.r * k, a), g, q); lay(x, sdBox(r.x, r.z, r.r * 0.92, r.r * 1.08, a, 4), G.dirt, 1.3); C.apse(x, 1, 2.6); ways(x); bar(r.r * 0.92 - 3.4, 0.94, G.stone, 1); bar(r.r * 0.92 - 5, 0.84, G.tile, 0.7); const s = x.mid(a), k = s.w(1.6, 0); vein(x, exact.atan2(k.x - r.x, k.z - r.z), r.r, 1.5); splits(x, 2, 2.8); },
    dress: (x) => {
      const m = x.mid(hall(x)), hw = x.room.r * 0.92 - 1.9; for (const z of [-9, -6, -3, 0, 3, 6, 9]) { const j = x.rng.range(-0.35, 0.35); if (x.rng.chance(0.88)) m.put('pillar', -hw, z + j, 0, { scale: x.rng.range(0.95, 1.15) }); if (x.rng.chance(0.75)) m.put('pillar_broken', hw, z - j, 0, { scale: x.rng.range(0.8, 1.1) }); }
      const ax = hall(x); C.free(x, 9, 0.42, 0.45).filter((t) => Math.abs(exact.cos(t - ax)) > 0.8).slice(0, 2).forEach((t) => S.image(x.at(t, wall(x, t) - 3))); m.litter(['rubble'], 7, 3, hw - 1, 2, FLAT); fringe(x, 1, 4);
    },
  },
  { // hier endete die letzte Fahrt derer, die vor uns kamen
    name: 'Wo die Boten fielen',
    shape: (x) => { lay(x, floe(x, 0.94, 1.22, 10)); x.mid().paint(6.4, G.ash, 1.8, 1, 2); ways(x); splits(x, 3, 3.8); },
    dress: (x) => { stand(x, 3.4, S.lastStand, S.expedition, S.lastStand); C.flank(x, 'banner_torn', x.room.r - 1.2, 3.8, 0.5); x.mid().litter(['bones'], 6, 7, 0, 0, FLAT); fringe(x, 1, 6, ['rubble', 'rock', 'gravestone']); },
  },
  { // zwei verwachsene Schollen: hier sollen die Zwei erwacht sein
    name: 'Kammer der Zwei Stimmen',
    shape: (x) => { const r = x.room, m = x.mid(C.quiet(x)), p = [-1, 1].map((k) => m.w(0, k * r.r * 0.52)) as [Pt, Pt]; lay(x, C.both(floe(x, 0.84, 0.94), C.crag(x.c, p[0], r.r * 0.66, r.r * 0.78), C.crag(x.c, p[1], r.r * 0.6, r.r * 0.74))); ways(x); p.forEach((q, i) => { C.tone(x, C.crag(x.c, q, 4.2 - i * 0.6, 5.4 - i), G.stone, 0.9); C.tone(x, C.crag(x.c, q, 2.6 - i * 0.9, 3.4 - i), G.tile, 0.5); }); const e = m.w(1, 0); vein(x, exact.atan2(e.x - r.x, e.z - r.z), r.r, -r.r * 0.5, 0.7); splits(x, 1); },
    dress: (x) => { const q = C.quiet(x), two = [q, q + Math.PI].sort((a, b) => exact.cos(b - BACK) - exact.cos(a - BACK)); two.forEach((t, i) => { const s = x.at(t, wall(x, t) - 3.1); s.put('coffin', 0.2, 0.3, Math.PI / 2 + i * 0.3, { variant: i * 2 }); s.put(i ? 'statue_broken' : 'statue', 0, -1.6, i * 0.3, { scale: 1.15 }); s.put('candles', -1.7, 0.1); if (!i) { C.druse(s.sub(3.4, -0.9), 1.3); s.put('crystal_violet', -2.9, -1.1, 1, { scale: 0.7, light: false }); } });
      C.free(x, 6, 0.55, 0.9).filter((t) => Math.min(Math.abs(wrapAngle(t - q)), Math.abs(wrapAngle(t - q - Math.PI))) > 0.75).slice(0, 2).forEach((t, i) => (i ? S.monoliths : S.reaching)(x.at(t, wall(x, t) - 3.2))); fringe(x, 0, 5); },
  },
];
const FLAT = { collide: 0 } as const;
/** Torbögen nur über Zugängen, die im Bild hinten liegen: seitlich gesehen wären sie bloß Pfeiler vor dem Weg */
const gates = (x: RoomCtx) => { for (const e of C.mouths(x)) if (exact.cos(e - BACK) > 0.55) gateway(x.at(e, x.room.r - 0.4)); };
/** Achse eines Längssaals, seine linke Seite liegt im Bild hinten */
const hall = (x: RoomCtx) => { const a = C.quiet(x) + Math.PI / 2; return exact.cos(a - Math.PI / 2 - BACK) > 0 ? a : a + Math.PI; };

const keys: RoomModule[] = [
  { // ein Altar für jede Hälfte, dazwischen klafft, was fehlt
    name: 'Der Zerbrochene Altar', core: 3.2,
    shape: (x) => { const a = C.rearmost(x) + 0.2; lay(x, floe(x, 0.96, 1.14)); C.apse(x, 1, 3); ways(x); plaza(x, x.room.r * 0.66); vein(x, a, x.room.r, 0.5, 0.8); vein(x, a + Math.PI - 0.4, 0, x.room.r * 0.7, 0.7); splits(x, 2); },
    dress: (x) => { const m = x.mid(C.rearmost(x) + Math.PI + 0.2); m.put('altar', -1.6, 0.1, Math.PI / 2, { scale: 1.1 }); m.put('altar', 1.6, -0.2, -Math.PI / 2 + 0.25); m.put('rift', 0, 0); for (const [t, l] of [[0.5, 1], [1.1, 0], [2.2, 0], [3.7, 1], [4.4, 0], [5.6, 0]] as const) m.put('candles', exact.sin(t) * 3.5, exact.cos(t) * 3.4, 0, l ? {} : { light: false }); stand(x, 3.2, S.sleepers, S.monoliths, S.reaching); C.flank(x, 'statue', x.room.r - 1.6, 4.1); fringe(x, 1); },
  },
  { // Prozessionsweg zu zwei Sitzen, die niemand haben wollte
    name: 'Halle der Leeren Throne',
    shape: (x) => { const a = x.spots[0]!, r = x.room; lay(x, floe(x, 0.98, 1.12)); C.apse(x, 1.1, 3.6); ways(x); plaza(x, 5.4); const p = polar(r, a, r.r * 0.4); C.tone(x, sdBox(p.x, p.z, 2.4, r.r * 0.46, a), G.stone, 0.8); C.tone(x, sdBox(p.x, p.z, 1.3, r.r * 0.42, a), G.tile, 0.5); splits(x, 2); },
    dress: (x) => { const a = x.spot()!, r = x.room.r, m = x.mid(a + Math.PI); S.thrones(x.at(a, r - 4.6)); m.put('statue', -4.9, -5.4, Math.PI / 2); m.put('statue', 5.1, -5.1, -Math.PI / 2); m.put('statue_broken', -5.6, -2.6, 1.2, { variant: 0 }); m.put('rubble', 5.4, -2.4, 0, { scale: 0.8 }); C.flank(x, 'pillar', r - 1.6, 4.1, 0.15); gates(x); stand(x, 3.2, S.image, S.reliquary); fringe(x, 1); },
  },
  { // eine kleine Sonne, an Ketten gelegt; ihr Siegel hat sich in den Boden gebrannt
    name: 'Die Gefesselte Sonne', core: 3,
    shape: (x) => { lay(x, floe(x, 0.96, 1.16)); C.apse(x, 0.8, 2.6, SOLID.ruin); C.tone(x, C.crag(x.c, x.room, 9.6, 11), G.stone, 0.9); ways(x); C.seal(x, 3.8, 8.4, 10); splits(x, 2); },
    dress: (x) => { const m = x.mid(x.spots[0]!); m.put('eclipse_shard', 0, 0, 0, { scale: 2 }); x.c.light(x.room.x, x.room.z, '#ffd58a', 20, 13, 1, 0.1); for (const t of [0.6, 2.4, 4.3]) m.put('crystal_violet', exact.sin(t) * 2.3, exact.cos(t) * 2.3, 0, { scale: x.rng.range(0.5, 0.8), light: false });
      for (const t of C.free(x, 4, 0.5, 0.9)) { x.at(t, 9.2).put('chain_pillar', 0, 0); if (exact.cos(t - BACK) > 0) C.moor(x, t + 0.3); } stand(x, 2.8, S.monoliths, S.prison, S.lastStand); fringe(x, 1); },
  },
];

/** Umriss der Arena: gebrochene Scholle mit zwei spitzen Augenwinkeln in Richtung `a` */
const lids = (r: GenRoom, a: number) => C.both(sdCircle(r.x, r.z, r.r), C.lens(r, r.r * C.EYE, r.r * 0.9, a + Math.PI / 2));
const boss: RoomModule = {
  name: 'Vor dem Herzen der Eclipse',
  shape: (x) => { const r = x.room.r, a = C.eyeAxis(x.plan); lay(x, C.both(floe(x, 0.98, 1.1, 15), lids(x.room, a)), G.dirt, 0.7); C.tone(x, C.crag(x.c, x.room, r * 0.8, r * 0.92, 17), G.stone, 1.1); ways(x, 2.4); /* Scheibe und Strahlen zeichnet der Bossboden selbst: hier nur ruhiger Grund, die dunkle Mitte und ein Ring darum */ C.tone(x, sdCircle(x.room.x, x.room.z, r * 0.64), G.dirt); C.tone(x, C.arc(x.room, r * 0.71, 0.9, (t) => Math.abs(wrapAngle(t - a - 0.9)) < 0.16 || Math.abs(wrapAngle(t - a + 2)) < 0.1), G.tile); C.tone(x, sdCircle(x.room.x, x.room.z, r * 0.265), G.corrupted); splits(x, 3, 3, [a, a + Math.PI]); },
  dress: (x) => {
    const { c } = x, r = x.room.r, a = C.eyeAxis(x.plan);
    // In den Augenwinkeln stehen die Zwei und sehen einander an; wer im Bild vorn stünde, ist gestürzt.
    for (const k of [0, Math.PI]) { const s = x.at(a + k, r * 1.14), back = exact.cos(a + k - BACK) > 0; if (c.isFront(s.x, s.z)) { s.put('statue_broken', 0, 0.2, 0.3, { scale: 1.9 }); s.put('rubble', -1.9, 1.3); s.put('rubble', 1.7, 1.6, 2, { scale: 0.7 }); } else s.put('statue_giant', 0, 0, back ? 0.05 : -0.12, { variant: back ? 0 : 1, scale: back ? 1.1 : 0.94 }); C.druse(s.sub(back ? -3.7 : 3.5, 0.5), 1.3); s.put('brazier', -1.7, 3.5); s.put('brazier', 1.9, 3.7, 0, { light: false }); }
    for (let i = 0; i < 11; i++) {
      const t = a + ((i + 0.5) / 11) * TAU + x.rng.range(-0.08, 0.08), s = x.at(t, Math.min(wall(x, t), r * 1.04) - 1.6); if (!clearOf(x, t, 0.34)) continue; const back = exact.cos(t - BACK);
      if (back < -0.3) { s.put('rubble', 0, 0.2); s.put('candles', 1.3, 0.3, 0, { light: false }); continue; }
      if (i % 3 === 2) C.moor(x, t); else if (pair(s, 'monolith', 1.7, 0, 0.18, { scale: x.rng.range(0.9, 1.2) })) { s.put('candles', 0.2, 0.3, 0, i % 2 ? {} : { light: false }); }
    }
    fringe(x, 1, 6);
  },
};

/** Umriss der Nebenschollen; wo eine Kammer anschließt, bleibt die Kante knapp. */
const isle = (floor: (x: RoomCtx) => void): RoomModule['shape'] => (x) => { const pz = x.room.type === 'puzzle'; lay(x, pz ? floe(x, 0.92, 1.03, 14) : floe(x, 0.94, 1.24), G.dirt, pz ? 0 : 0.5); ways(x, 1.6); floor(x); if (!pz) splits(x, 1, 2.2); };
const moon = (x: RoomCtx) => { if (x.spots.length > 2) C.bite(x, x.spots[x.spots.length - 1], x.room.r * 1.14, x.room.r * 0.46); };

const sides: RegionGen['sides'] = {
  treasure: [
    { name: 'Schwebende Trümmer', shape: isle((x) => { x.mid().paint(4.4, G.ash, 1.8, 1, 1); moon(x); }), dress: (x) => { stand(x, 3, S.flotsam, S.flotsam); fringe(x, 1, 6, ['rubble', 'crate', 'barrel', 'rock']); } },
    { name: 'Versiegeltes Reliquiar', shape: isle((x) => { plaza(x, 5.2); C.apse(x, 1, 2.5); }), dress: (x) => { stand(x, 3, S.reliquary, S.image); C.flank(x, 'pillar', x.room.r - 1.5, 3.4, 0.4); fringe(x, 1, 3); } },
    { name: 'Verlassene Schatzkammer', shape: isle((x) => { plaza(x, 4.4, 0.6, -0.4); vein(x, x.spots[0]! + 0.5, x.room.r, 1.5); }), dress: (x) => { stand(x, 2.8, S.sleepers, S.monoliths); fringe(x, 1, 4); } },
  ],
  shrine: [{ name: 'Schrein der Zwillingsmonde', shape: isle((x) => { const m = x.mid(x.spots[0]!); for (const [k, g] of [[-1, 2.5], [1, 1.9]] as const) { const p = m.w(k * 2.7, k * 0.5); C.tone(x, sdCircle(p.x, p.z, g + 0.9), G.stone, 0.5); C.tone(x, sdCircle(p.x, p.z, g), k < 0 ? G.tile : G.moss); } C.apse(x, 0.9, 2.4); }), dress: (x) => { const b = C.free(x, 3, 0.5, 1)[1]; if (b !== undefined) pair(x.at(b, x.room.r - 1.4), 'statue', 1.5, 0, 0.3); fringe(x, 2, 4, ['pillar_broken', 'rubble', 'rubble']); } }],
  event: [
    { name: 'Kanzel über dem Nichts', shape: isle((x) => { plaza(x, 4.6); vein(x, x.exits[0]! + 2.4, x.room.r, 2); }), dress: (x) => { stand(x, 2.8, S.goneGate, S.monoliths); C.flank(x, 'obelisk', x.room.r - 1.5, 3.5, 0.4); fringe(x, 1, 4); } },
    { name: 'Halbmond der Stimmen', shape: isle((x) => { plaza(x, 3.8, -0.5, 0.5); moon(x); }), dress: (x) => { stand(x, 2.8, S.image, S.boundRift); fringe(x, 1, 6, ['rune_stone', 'rubble', 'urn']); } },
    { name: 'Hof der Vergessenen Gäste', shape: isle((x) => { plaza(x, 4.8); C.apse(x, 1.1, 2.4); }), dress: (x) => { stand(x, 2.8, S.waiting, S.sleepers); C.flank(x, 'statue', x.room.r - 1.5, 3.5, 0.2); fringe(x, 1, 4, ['statue_broken', 'rubble', 'rubble']); } },
  ],
  merchant: [{ name: 'Stand am Abgrund', shape: isle((x) => { plaza(x, 4.2); C.apse(x, 0.8, 2.2, SOLID.ruin); }), dress: (x) => { stand(x, 3, S.flotsam, S.expedition); C.flank(x, 'lantern', x.room.r - 1.3, 3.2, 0.2); fringe(x, 0, 5, ['crate', 'barrel', 'rubble', 'urn']); } }],
  puzzle: [{ name: 'Uhrwerk der Angehaltenen Stunde', shape: isle((x) => { plaza(x, 6); const a = x.spots[0]!; for (const [t, l] of [[0, 2.4], [2.1, 1.6]] as const) { const p = polar(x.room, a + t, l); C.tone(x, sdBox(p.x, p.z, 0.75, l, a + t), G.ash); } }), dress: (x) => { for (const t of C.free(x, 5, 0.5, 0.75)) x.at(t, x.room.r - 1).put('obelisk', 0, 0, 0, { scale: x.rng.range(0.8, 1.15) }); fringe(x, 1, 5, ['urn', 'rune_stone', 'rubble']); } }],
};

/** Trümmerschollen in der Leere, weit weg von allem Begehbaren. Das Auge zieht sie an: Splitter zeigen auf den Boss. */
function islands(c: MapCanvas, p: Plan) {
  const spots: { x: number; z: number; s: number }[] = [], done: { x: number; z: number; r: number }[] = [], b = p.boss;
  for (let z = 9; z < p.h - 7; z += 7) for (let x = 9; x < p.w - 7; x += 7) { const q = { x: x + c.rng.range(-2, 2), z: z + c.rng.range(-2, 2) }, s = Math.min(C.gap(p, q.x, q.z) - 5, q.x - 3, q.z - 3, p.w - 3 - q.x, p.h - 3 - q.z, dist(q.x, q.z, b.x, b.z) - b.r - 20); if (s > 3) spots.push({ ...q, s }); }
  for (const q of c.rng.shuffle(spots).sort((m, n) => Number(n.s > 9) - Number(m.s > 9))) {
    if (done.length >= 17) return; let r = Math.min(q.s, c.rng.range(4, 12)); for (const o of done) r = Math.min(r, dist(o.x, o.z, q.x, q.z) - o.r - 5); if (r < 3) continue;
    done.push({ x: q.x, z: q.z, r }); const pull = exact.atan2(b.x - q.x, b.z - q.z);
    if (r > 7 && c.rng.chance(0.55)) { // Palaststück: Scholle, auf deren Rückseite noch zwei Mauerzüge im Winkel stehen
      const rot = BACK + c.rng.range(-0.5, 0.5), w = polar(q, rot, r * 0.42); c.tint(C.crag(c, q, r * 0.56, r * 1.05, 7), q, r + 2, SOLID.ruin, 0.4);
      c.tint(sdBox(w.x, w.z, r * 0.55, 1.1, rot), w, r, SOLID.wall, 0.5); const v = polar(w, rot + Math.PI / 2, r * 0.5), u = polar(v, rot + Math.PI, r * 0.3); c.tint(sdBox(u.x, u.z, 1, r * 0.34, rot), u, r, SOLID.wall, 0.5);
      for (let i = 0; i < 2; i++) { const e = polar(q, rot + Math.PI + c.rng.range(-1, 1), r * 1.05); c.tint(C.crag(c, e, 0.8, 1.9, 6), e, 3, SOLID.ruin); }
    } else { // langer Splitter, dem kleinere vorausfliegen
      const o = polar(q, pull, -r * 0.22), e = polar(q, pull + c.rng.range(-0.4, 0.4), r * 0.85); c.tint(C.shard(c, o, pull, r * 0.95), o, r + 1, c.rng.chance(0.75) ? SOLID.cliff : SOLID.ruin, 0.4); c.tint(C.shard(c, e, pull, r * 0.32), e, r, SOLID.cliff);
    }
  }
}
/** Lider: gebrochene Mauerzüge zeichnen das Auge hinter und neben der Arena nach; vorn bleibt der Blick in die Tiefe frei. */
function eyelids(c: MapCanvas, p: Plan) {
  const b = p.boss, sd = lids(b, C.eyeAxis(p)); for (const [off, th, fill, salt] of [[8, 1.5, SOLID.wall, 71], [14, 2.4, SOLID.cliff, 72]] as const) {
    const hit = new Set<number>();
    c.each((x, z) => Math.abs(sd(x, z) - off - (c.noise(x, z, 9, salt) - 0.5) * 4) - th * (0.5 + c.noise(x, z, 5, salt + 2)), b, b.r * C.EYE + off + 6, 0.4, (i, x, z) => { if ((x - b.x + z - b.z) * 0.7071 < b.r * 0.45 && c.noise(x, z, 7, salt + 4) < 0.62 && C.gap(p, x, z, b) > 4.5) hit.add(i); });
    while (hit.size) { // nur zusammenhängende Stücke, keine Krümel
      const stack = [hit.values().next().value!], part: number[] = []; hit.delete(stack[0]!);
      while (stack.length) { const i = stack.pop()!; part.push(i); for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (hit.delete(n)) stack.push(n); }
      if (part.length > 12) for (const i of part) c.fill[i] = fill;
    }
  }
}
/** Felsvorsprünge an langen Brücken: brechen die gerade Kante und tragen Ketten, Kristalle oder nur Bruch. */
function plan(p: Plan, c: MapCanvas) {
  for (const l of p.links) {
    const m = C.pulpit(p, l), list: Ledge[] = []; if (m) pulpits.set(l, m); ledges.set(l, list); if (l.kind === 'secret') continue;
    for (let i = 3 + c.rng.int(0, 2); i < l.pts.length - 2; i += c.rng.int(4, 6)) {
      const q = l.pts[i]!, u = l.pts[i - 1]!, v = l.pts[i + 1]!; if ([l.a, l.b].some((r) => dist(r.x, r.z, q.x, q.z) < r.r * (r === p.boss ? 1.5 : 1.2) + 7) || (m && dist(m.x, m.z, q.x, q.z) < 9)) continue;
      const side = exact.atan2(v.x - u.x, v.z - u.z) + (c.rng.chance(0.5) ? 1 : -1) * (Math.PI / 2), at = polar(q, side, l.width / 2 + 0.7); if (p.links.some((k) => k !== l && C.touches(k, at, 9)) || p.rooms.some((r) => dist(r.x, r.z, at.x, at.z) < r.r + 6)) continue;
      list.push({ ...at, rot: side + Math.PI, back: exact.cos(side - BACK) > -0.1 });
    }
  }
}

/** Gezeichnete Abschnitte der Aufträge: eigenes Umland, eigene Wege, jeder Raum von Hand eingerichtet */
const DRAWN: Record<string, Drawn> = { ...STORY, ...FREE_1, ...FREE_2, ...FREE_3, ...FREE_4 };
const drawn = new WeakMap<MapCanvas, Drawn>();
const keyOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;

/** Orte der freien Expeditionen: Den Umriss legt der gezogene Ort selbst, dazu kommen die Platten des Hauptwegs */
const CROWNS = [['statue', 1.7], ['crystal_violet', 2.4], ['monolith', 1.5], ['obelisk', 1.2], ['chain_pillar', 1.6], ['pillar', 1.7], ['statue_broken', 1.9], ['gearwork', 1.5], ['bell_frame', 1.4]] as const, opened = new WeakMap<RoomModule, RoomModule>();
const free = (m: RoomModule): RoomModule => { let o = opened.get(m); if (!o) opened.set(m, (o = { ...m, mark: undefined, shape(x) { reserve(x); m.shape?.(x); if (x.room.slot !== 'secret') lead(x.c, x.plan, x.room, G.tile, G.stone, [G.stone, G.dirt, G.ash, G.moss, G.field], 1.5, 0.2); } })); return o; };

export const citadel: RegionGen = {
  module: (p, r) => { const own = DRAWN[p.layout]; if (own) return own.rooms[keyOf(p, r)]; const m = isWhole(p) ? cast(p, CITADEL_POOL).get(r) : undefined; return m && free(m); },
  glow: ['#ffd58a', '#d24bd8'],
  route: 'straight', base: SOLID.void, ground: G.dirt, gate: 'veil', fights, keys, boss, sides,
  land(c, p) { const o = DRAWN[p.layout]; if (o) { drawn.set(c, o); flood(c, o.look.land); if (o.look.isles) islands(c, p); if (p.boss.slot === 'boss') eyelids(c, p); o.look.scape?.(c, p); return; } islands(c, p); eyelids(c, p); plan(p, c); },
  // Nur der Kern: Umriss und Boden bestimmt der gezogene Baustein.
  room(c, r, x) { if (!DRAWN[x.plan.layout]) c.carve(sdCircle(r.x, r.z, isWhole(x.plan) && r.slot !== 'boss' ? 4 : r.r * 0.82), r, r.r + 1, G.dirt, 0, r.id + 1); },
  link(c, l) {
    const look = drawn.get(c)?.look; if (look) { const half = l.kind === 'main' ? look.half : Math.min(look.half, 2.4); c.carvePath(l.pts, half, look.way); if (look.trail !== undefined) c.paintPath(l.trail, Math.min(1.1, half * 0.4), look.trail); return; }
    // Hauptbrücken sind gebaut, Seitenwege Felsgrate mit einer Plattenspur, Geheimgänge nur ein Riss, dem man folgt.
    const bent = (k: number): Pt[] => l.trail.map((q) => ({ x: q.x + (c.noise(q.x, q.z, 5, 63) - 0.5) * k, z: q.z + (c.noise(q.x, q.z, 5, 64) - 0.5) * k }));
    if (l.kind === 'main') { c.carvePath(l.pts, l.width / 2, G.stone, 0.45); c.paintPath(bent(1), 1.3, G.tile, 0.5); } else if (l.kind === 'side') { c.carvePath(l.pts, 2.4, G.dirt); c.carvePath(l.pts, l.width / 2, G.dirt, 0.35); c.paintPath(bent(2), 1.2, G.stone, 0.5); } else { c.carvePath(l.pts, l.width / 2, G.ash); c.paintPath(bent(3), 0.6, G.corrupted); }
    for (const q of ledges.get(l) ?? []) c.carve(C.crag(c, q, 1.7, 2.6, 7), q, 4, G.dirt, 0.3);
    const m = pulpits.get(l); if (m) { const own = (sd: (x: number, z: number) => number, g: number) => c.paint(sd, m, 7, g, 0.6); c.carve(C.crag(c, m, 4.7, 6.2, 10), m, 8, G.dirt, 0.4); own(C.crag(c, m, 3.6, 4.6), G.stone); own(C.crag(c, m, 2.2, 3), G.tile); }
  },
  start: {
    name: 'Tor der Zitadelle', shape: (x) => { const n = polar(x.room, C.rearmost(x, 0.5), 5.4); lay(x, C.both(floe(x, 0.98, 1.16), C.crag(x.c, n, 5, 5.8))); C.apse(x, 1, 3); ways(x, 2); plaza(x, 6.4); vein(x, x.spots[0]!, x.room.r + 1, x.room.r - 3.4); splits(x, 2, 2.4); },
    dress: (x) => { const r = x.room.r, q = C.rearmost(x, 0.5), b = x.at(q, wall(x, q) - 1.7); gates(x); for (const m of [2, 1.7, 1.4, 1.1, 0.9]) if (pair(x.at(q, wall(x, q) - m), ['statue', 'statue_broken'], 1.75, 0, 0.12)) break; b.put('rift', 0, 0, 0, { scale: 0.8 }); b.put('candles', -3, 0.4); b.put('candles', 2.7, 0.7, 0, { light: false }); C.flank(x, ['pillar', 'pillar_broken'], r - 1.5, 3.8, 0); const t = x.spots[1]; if (t !== undefined) pair(x.at(t, r - 1.5), 'gravestone', 0.8, 0); fringe(x, 1, 6, ['rubble', 'urn', 'pillar_broken']); },
  },
  camp: {
    name: 'Rast im Windschatten', shape: (x) => { lay(x, floe(x, 0.96, 1.16)); C.apse(x, 1.3, 3.4, SOLID.cliff); ways(x, 1.6); x.mid().paint(4.6, G.ash, 1.4); splits(x, 1, 2.2); },
    dress: (x) => { stand(x, 3.2, S.expedition, S.sleepers); C.flank(x, 'lantern', x.room.r - 1.2, 3.4, 0.25); fringe(x, 0, 5, ['rubble', 'crate', 'rock']); },
  },
  secret: {
    name: 'Die Stille Kammer', shape: (x) => { lay(x, floe(x, 1, 1.26, 9)); C.apse(x, 1.2, 2.2); plaza(x, 3.8); vein(x, x.exits[0]!, x.room.r * 1.1, 1.5); },
    dress: (x) => { const a = x.spots[0]!, r = x.room.r; x.at(a - 1.1, r - 0.6).put('statue', 0, 0); x.at(a + 1.2, r - 0.4).put('statue', 0, 0, 0.3, { scale: 0.9, variant: 1 }); C.druse(x.at(a + 1.95, r - 0.6), 0.9); for (const t of [-1.7, 0.75, 2.4]) if (clearOf(x, a + t, 0.5)) x.at(a + t, r - 0.6).put('candles', 0, 0, 0, t > 0 ? { light: false } : {}); fringe(x, 0, 4, ['urn', 'rubble']); },
  },
  wayside(s, l, i, side, half) {
    const own = drawn.get(s.c)?.look; if (own) { const w = l.kind === 'main' ? own.half : Math.min(own.half, 2.4); if (own.rail) for (const z of [-1.5, 1.5]) if (s.rng.chance(own.rail)) { const q = s.w(side * (w + 1), z); if (s.c.inside(q.x, q.z) && !s.c.open(q.x, q.z)) s.put('bridge_rail', side * (w + 0.1), z, Math.PI / 2, { inSolid: true }); } own.wayside?.(s, l, i, side, w); return; }
    const c = s.c, out = (d: number, z: number) => { const q = s.w(side * d, z); return c.inside(q.x, q.z) && !c.open(q.x, q.z); }, m = pulpits.get(l); if (l.kind === 'secret' || (m && dist(m.x, m.z, s.x, s.z) < 6.5)) return;
    // Geländer in Stücken: ganze Abschnitte sind in die Tiefe gebrochen, auf Graten steht nur selten eines.
    for (const z of [-1.5, 1.5]) { const q = s.w(side * half, z); if (out(half + 1, z) && c.noise(q.x, q.z, 7, 73) < (l.kind === 'main' ? 0.62 : 0.26)) s.put('bridge_rail', side * (half + 0.1), z, Math.PI / 2 + s.rng.range(-0.05, 0.05), { inSolid: true }); }
    if (l.kind === 'main' && i % 5 === 2 && side > 0 && out(half + 2, 0)) { const q = s.w(half + 1.6, 0); c.light(q.x, q.z, '#ffd58a', 9, 9, 0.3, 0.06); }
  },
  finish(c, p) {
    const look = drawn.get(c)?.look; if (look) {
      look.props?.(c, p); lowFront(c); if (look.hem === undefined) return;
      for (let z = 3; z < c.h - 3; z++) for (let x = 3; x < c.w - 3; x++) { const i = z * c.w + x; if (!c.solid[i] && (c.solid[i - 1] || c.solid[i + 1] || c.solid[i - c.w] || c.solid[i + c.w])) c.ground[i] = look.hem; }
      return;
    }
    const calm = new Set(p.rooms.filter((r) => isFree(r) || r === p.boss || r.name === 'Die Gefesselte Sonne' || r.name === 'Sternwarte ohne Himmel').map((r) => r.id + 1)); // Bodensiegel bleiben sauber
    for (const l of p.links) {
      (ledges.get(l) ?? []).forEach((q, i) => { const s = new Stage(c, c.rng, q.x, q.z, q.rot); if (!q.back) s.litter(['rubble', 'rock'], 3, 1.2, 0, -0.3, { scale: 0.7 }); else if (i % 2 === (l.kind === 'main' ? 0 : 1)) { s.put('chain_pillar', 0, -0.4); s.litter(['rubble'], 2, 1.5, 0, 0, FLAT); } else C.druse(s.sub(0, -0.5), 1); });
      // Auf jeder Kanzel stehen zwei Gestalten einander gegenüber, dazwischen führt der Weg hindurch
      const m = pulpits.get(l); if (!m) continue; const n = l.pts.indexOf(m), a = l.pts[n - 1]!, b = l.pts[n + 1]!, s = new Stage(c, c.rng, m.x, m.z, exact.atan2(b.x - a.x, b.z - a.z));
      for (const lz of [0, 0.6, -0.6, 1.2, -1.2]) if (pair(s, 'statue', l.width / 2 + 0.4, lz, Math.PI / 2)) break; s.litter(['rubble'], 3, 4.4, 0, 0, { ...FLAT, scale: 0.55 });
    }
    if (isWhole(p)) { lamps(c, p, 'brass_lamp'); crown(c, p, CROWNS); } focus(c, p, G.dirt, (r) => (r.slot === 'secret' ? { kind: 'statue', size: 0.8, scale: 1.4 } : r.id % 2 ? { kind: 'monolith', size: 1.1, scale: 1.1 } : { kind: 'obelisk', size: 0.7, scale: 1.5 })); lowFront(c);
    for (let z = 3; z < c.h - 3; z++) for (let x = 3; x < c.w - 3; x++) {
      const i = z * c.w + x; if (c.solid[i]) continue; const g = c.ground[i]!, own = c.owner[i]!, rim = (d: number) => c.solid[i - d] || c.solid[i + d] || c.solid[i - c.w * d] || c.solid[i + c.w * d], hem = own > 0 && (rim(1) || (rim(2) && c.noise(x, z, 3.4, 44) > 0.5));
      // Bordkante: bröckelnder Saum, damit Schollen sich klar von der Leere lösen
      if (hem) { if (g !== G.corrupted) c.ground[i] = G.ash; }
      // Fehlende Platten in Wegen und Plätzen; große, ruhige Flecken aus Kruste auf dem nackten Fels
      else if ((g === G.stone || g === G.tile) && !calm.has(own)) { if (c.noise(x, z, 3.6, 41) > (g === G.tile ? 0.84 : 0.79)) c.ground[i] = g === G.tile ? G.stone : G.dirt; }
      else if (g === G.dirt && own > 0 && !calm.has(own) && c.noise(x, z, 11, 42) > 0.6) c.ground[i] = G.moss;
    }
    // Eingeschlossene Löcher zwischen Mauer und Scholle mit Schutt füllen, sonst wirken sie wie Pixelfehler
    for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) { const i = z * c.w + x, shut = (d: number) => c.fill[i + d] !== SOLID.void || c.fill[i + 2 * d] !== SOLID.void; if (c.fill[i] === SOLID.void && c.solid[i] && shut(1) && shut(-1) && shut(c.w) && shut(-c.w)) c.fill[i] = SOLID.ruin; }
    scatter(c, 3.4, 0.3, 7, 43, ['rubble', 'rubble', 'bones'], (g) => g === G.ash, [0.4, 0.8]);
  },
};
