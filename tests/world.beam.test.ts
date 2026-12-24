/** Wüste am Leuchtturm: Strahl, Schatten, Hitze, Blendung, Kurbeln, Übertragung und ganze Läufe. */
import { describe, expect, it } from 'vitest';
import type { Actor, Interactable, WorldState } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import { CLASS_IDS } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { angleDiff, dist } from '../src/core/math';
import { WorldDiff, applyPatch, emptyState, fullPatch, tickDerived } from '../src/net/replicate';
import { navOf } from '../src/sim/ai/nav';
import { shadeFor } from '../src/sim/ai/shade';
import { BEAM_MARGIN, BEAM_SWEEP, beamArc, beamHalf, swayBeam, CRANK_HOLD, CRANK_PAUSE, DAZZLE, SHADE_LEN, addHeat, aimBeam, bounce, chipStone, coolDown, freeBeam, heatOf, heatStageOf, holdBeam, inBeam, isLit, isShaded, litSoon, onLit, setBeam, shadedFrom, steerBeam, strikes } from '../src/sim/world/beam';
import { arenaWorld, hero } from './ai.bot';
import { bestMs, budget, input, run, spec } from './helpers';
import { playRun } from './world.bot';

/** Runde Arena um (40, 35); der Turm steht oben davor, sein Strahl zeigt nach unten durch die Mitte. */
const arena = (o: { a?: number; w?: number } = {}) => { const w = arenaWorld({ region: 'lightsands', r: 16 }); setBeam(w, { x: 40, z: 5, a: o.a ?? 0, w: o.w ?? 0 }); return w; };
/** eine beliebige feste Drehung ohne Pendeln */ const BEAM_TURN = (Math.PI * 2) / 36;
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = 0; return a; };
const stone = (w: World, x: number, z: number, r = 1.2) => w.addInteractable({ kind: 'wind_stone', x, z, rot: 0, radius: r, state: 0, prompt: '', hold: 0, roomId: 0, data: { r } });
const crank = (w: World, x: number, z: number) => w.addInteractable({ kind: 'crank', x, z, rot: 0, radius: 0.8, state: 0, prompt: 'drehen', hold: 1, roomId: 0, data: {} });
const foe = (w: World, id: Parameters<World['spawnEnemy']>[0], x: number, z: number) => { const a = w.spawnEnemy(id, x, z, { level: 24 }); a.stats.maxHp = a.hp = 1e6; a.stats.moveSpeed = 0; return put(a, x, z); };

describe('Strahl und Schatten', () => {
  it('ist ein Streifen, der mit dem Abstand breiter wird, nur nach vorn', () => {
    expect(beamHalf(0)).toBe(3); expect(beamHalf(50)).toBeCloseTo(5, 9); const b = { x: 0, z: 0, a: Math.PI / 2 }; for (const d of [10, 60, 120]) { expect(inBeam(b, d, beamHalf(d) - 0.1)).toBe(true); expect(inBeam(b, d, -beamHalf(d) + 0.1)).toBe(true); expect(inBeam(b, d, beamHalf(d) + 0.1)).toBe(false); } expect(inBeam(b, -10, 0)).toBe(false);
  });
  it('pendelt über den Bogen der Karte: 12° Rand, 16 s je Weg, hin und zurück', () => {
    const w = arena(), b = w.state.run.beam!; freeBeam(w); const { mid, half } = beamArc(w.map, b); expect(mid).toBeCloseTo(0, 1); expect(half).toBeCloseTo(Math.asin(16 / 30) + BEAM_MARGIN, 1); let lo = 9, hi = -9, turns = 0, last = b.w;
    for (let i = 0; i < 60 * BEAM_SWEEP * 4; i++) { const a = b.a; w.step(); w.drain(); const r = angleDiff(mid, b.a); lo = Math.min(lo, r); hi = Math.max(hi, r); if (b.w !== last) { turns++; last = b.w; } expect(Math.abs(angleDiff(a, b.a))).toBeLessThanOrEqual(Math.abs(b.w) / 60 + 1e-9); }
    expect(turns).toBe(4); expect(lo).toBeCloseTo(-half, 2); expect(hi).toBeCloseTo(half, 2); expect(Math.abs(b.w) * BEAM_SWEEP).toBeCloseTo(half * 2, 6);
  });
  it('der Bogen umfasst jeden begehbaren Fleck der Karte, auch über die Winkelgrenze hinweg', () => {
    for (const seed of [4, 9]) { const w = new World(spec('lightsands', seed)), b = w.state.run.beam!, { mid, half } = beamArc(w.map, b); expect(half).toBeLessThan(2); let most = 0; for (let i = 0; i < w.map.solid.length; i++) if (!w.map.solid[i]) most = Math.max(most, Math.abs(angleDiff(mid, Math.atan2((i % w.map.w) + 0.5 - b.x, Math.floor(i / w.map.w) + 0.5 - b.z)))); expect(half - most).toBeGreaterThan(BEAM_MARGIN - 0.02); expect(half - most).toBeLessThan(BEAM_MARGIN + 0.02); }
    const w = arenaWorld({ region: 'lightsands', r: 16 }); expect(Math.abs(beamArc(w.map, { x: 40, z: 65 }).mid)).toBeCloseTo(Math.PI, 1);
  });
  it('ein Boss gibt einen eigenen Bogen vor; steht der Strahl außerhalb, kommt er herein', () => { const w = arena({ a: 1.2 }), b = w.state.run.beam!; swayBeam(w, 0, 0.5, 0.4); run(w, 2); expect(Math.abs(b.a)).toBeLessThan(0.5); let most = 0; for (let i = 0; i < 600; i++) { w.step(); most = Math.max(most, Math.abs(b.a)); } expect(most).toBeCloseTo(0.5, 1); });
  it('Steine werfen einen Schatten vom Turm weg: so breit wie sie, 9 m lang, und nicht davor', () => {
    const w = arena(), i = stone(w, 40, 30); expect(isLit(w, 40, 28)).toBe(true); expect(isLit(w, 40, 32)).toBe(false); expect(isLit(w, 40, 30 + SHADE_LEN - 0.1)).toBe(false); expect(isLit(w, 40, 30 + SHADE_LEN + 0.3)).toBe(true); expect(isLit(w, 41.1, 33)).toBe(false); expect(isLit(w, 41.6, 33)).toBe(true);
    expect(shadedFrom(w, 30, 30, 45, 30)).toBe(true); expect(shadedFrom(w, 50, 30, 45, 30)).toBe(false);
    expect([chipStone(w, i), chipStone(w, i), chipStone(w, i)]).toEqual([false, false, true]); expect(isLit(w, 40, 32)).toBe(true); expect(chipStone(w, i)).toBe(false);
  });
  it('ein zerbrechlicher Stein ist ein Hindernis für Helden, Gegner und Geschosse, ein zerbrochener nicht', () => {
    const w = arena({ a: Math.PI }), i = stone(w, 40, 35, 1.4), p = put(hero(w, 'guardian', 24), 40, 40), a = put(w.spawnEnemy('dune_walker', 40, 30, { level: 24 }), 40, 30), n = () => navOf(w).walkable(40, 40, 40, 30, 0.45); a.mem.alert = true; const shoot = () => { const q = w.spawnProjectile({ look: 'x', element: 'fire', team: 'foes', ownerId: 0, x: 44, z: 35, dir: -Math.PI / 2, speed: 14, radius: 0.2, life: 1, homing: 0, targetId: 0, pierce: 0, mem: {} }); let far = 44; for (let k = 0; k < 60; k++) { w.step(); if (q.life > 0) far = q.x; } return far; };
    input(w, p.id, { mz: -1 }); let near = 9; for (let k = 0; k < 90; k++) { w.step(); near = Math.min(near, dist(p.x, p.z, 40, 35), dist(a.x, a.z, 40, 35) + p.radius - a.radius); } expect(near).toBeGreaterThan(1.4 + p.radius - 0.02); expect(n()).toBe(false); expect(shoot()).toBeGreaterThan(41); input(w, p.id, {});
    chipStone(w, i); run(w, 0.1); expect(n()).toBe(false); chipStone(w, i); chipStone(w, i); run(w, 0.1); expect(n()).toBe(true); expect(shoot()).toBeLessThan(39); put(p, 40, 35); run(w, 0.2); expect(dist(p.x, p.z, 40, 35)).toBeLessThan(1);
  });
  it('Wände, Start und Lager liegen im Schatten; Steine der Karte zählen mit', () => {
    const w = new World(spec('lightsands', 4)), b = w.state.run.beam!, stones = w.map.props.filter((p) => p.kind === 'wind_stone'); expect(b).toMatchObject({ x: w.map.tower!.x, z: w.map.tower!.z, held: 0 }); expect(Math.abs(b.w)).toBeCloseTo((beamArc(w.map, b).half * 2) / BEAM_SWEEP, 9); expect(stones.length).toBeGreaterThan(8);
    for (const r of w.map.rooms.filter((q) => q.type === 'start' || q.type === 'camp')) for (let k = 0; k < 24; k++) expect(isShaded(w, r.x + Math.sin(k) * r.r * 0.9, r.z + Math.cos(k) * r.r * 0.9)).toBe(true);
    for (const p of stones) { const d = dist(p.x, p.z, b.x, b.z); expect(isShaded(w, p.x + ((p.x - b.x) / d) * 3, p.z + ((p.z - b.z) / d) * 3)).toBe(true); }
    // Räume bleiben überwiegend im Licht, sonst gäbe es die Regel nicht
    for (const r of w.map.rooms.filter((q) => q.type === 'combat')) { let lit = 0; for (let k = 0; k < 60; k++) if (!isShaded(w, r.x + Math.sin(k) * r.r * 0.1 * (k % 8), r.z + Math.cos(k) * r.r * 0.1 * (k % 8))) lit++; expect(lit, r.name).toBeGreaterThan(24); }
  });
  it('Zonen mit den Schlagworten light und shade zählen mit; eigenes Licht trifft die eigene Seite nicht', () => {
    const w = arena({ a: Math.PI }), z = (tags: string[], r: number) => w.spawnZone({ look: 'x', element: 'fire', team: 'foes', ownerId: 0, x: 40, z: 35, shape: { k: 'circle', r }, life: 9, tags }); expect(isLit(w, 40, 35)).toBe(false); z(['light'], 6); expect(isLit(w, 44, 35)).toBe(true); expect(isLit(w, 44, 35, 'foes')).toBe(false); z(['shade'], 2); expect(isLit(w, 40, 35)).toBe(false); expect(isLit(w, 44, 35)).toBe(true);
  });
  it('sagt voraus, ob das Licht gleich kommt', () => { const w = arena({ a: -0.3, w: 0.2 }); expect(isLit(w, 40, 35)).toBe(false); expect(litSoon(w, 40, 35, 0.5)).toBe(false); expect(litSoon(w, 40, 35, 1.5)).toBe(true); });
});

describe('Hitze', () => {
  it('steigt im Licht in fünf Stufen, tötet nicht und fällt im Dunkeln in 6 s auf null', () => {
    const w = arena(), p = put(hero(w, 'guardian', 24), 40, 35), seen = new Set<number>(); for (let i = 0; i < 36; i++) { run(w, 0.1); seen.add(heatStageOf(p)); } expect([...seen]).toEqual([0, 1, 2, 3, 4, 5]); expect(w.has(p, 'heat')).toBe(true); expect(w.state.run.scorched).toBe(true);
    const hp = p.hp; run(w, 5); expect(p.hp).toBeLessThan(hp - p.stats.maxHp * 0.1); run(w, 90); expect(p.downed).toBe(false); expect(p.hp).toBeGreaterThan(p.stats.maxHp * 0.19);
    setBeam(w, { a: Math.PI }); run(w, 3); expect(heatStageOf(p)).toBe(2); run(w, 3.1); expect(heatOf(p)).toBe(0); expect(w.has(p, 'heat')).toBe(false);
  });
  it('warnt beim Verbrennen sofort, wiederholt sich aber höchstens alle 25 s', () => {
    const w = arena(), p = put(hero(w, 'guardian', 24), 40, 35); let n = 0; const burn = () => { coolDown(w, p); for (let i = 0; i < 270; i++) { p.hp = p.stats.maxHp; w.step(); n += w.drain().filter((e) => e.type === 'toast' && /verbrennst/.test(e.text)).length; } expect(heatStageOf(p)).toBe(5); }; w.drain(); burn(); expect(n).toBe(1); for (let k = 0; k < 4; k++) burn(); expect(n).toBe(1); burn(); burn(); expect(n).toBe(2);
  });
  it('ab Stufe 3 kommt die Ausdauer langsamer', () => { const w = arena({ a: Math.PI }), gain = (heat: number) => { const p = put(hero(w, 'guardian', 24), 40, 35); p.stamina = 10; addHeat(w, p, heat); run(w, 0.2); return p.stamina - 10; }; expect(gain(70) / gain(0)).toBeCloseTo(0.7, 1); });
  it('Wasser kühlt sofort, im Schatten eines Steins bleibt man kühl', () => { const w = arena(), p = put(hero(w, 'shade', 24), 40, 35); run(w, 2); expect(heatStageOf(p)).toBe(2); coolDown(w, p); expect(heatOf(p)).toBe(0); stone(w, 40, 32); run(w, 5); expect(heatOf(p)).toBe(0); });
  it('gilt für bis zu vier Spieler einzeln; Begleiter zeigen keinen Zustand', () => {
    const w = arena(), l = CLASS_IDS.map((c, i) => put(hero(w, c, 24), i < 2 ? 38 + i * 3 : 28 + i, 35)); run(w, 3); expect(l.map((p) => heatStageOf(p))).toEqual([4, 4, 0, 0]);
    const s = arena(), p = put(hero(s, 'guardian', 24), 40, 35), c = put(s.addCompanion(p.id, 'c_healer', 24), 41, 35); run(s, 0.8); expect(heatOf(c)).toBeGreaterThan(0); expect(s.has(c, 'heat')).toBe(false);
  });
  it('gilt nur, wo ein Turm steht', () => { for (const region of ['woods', 'frostcrown'] as const) { const w = arenaWorld({ region }), p = hero(w, 'guardian', 1); run(w, 5); expect(w.state.run.beam).toBeUndefined(); expect(heatOf(p)).toBe(0); } });
});

describe('Gegner im Licht', () => {
  it('sind geblendet, solange sie darin stehen und 2 s danach: 30 % mehr Schaden, langsamer', () => {
    const w = arena(), p = put(hero(w, 'guardian', 24), 28, 35), a = foe(w, 'dune_walker', 40, 35), hurt = () => { let v = 0; for (let i = 0; i < 40; i++) v += w.damage(p, a, { amount: 100, flat: true, element: 'spirit', canCrit: false }); return v; };
    const plain = hurt(); run(w, 0.1); expect(w.has(a, 'dazzled')).toBe(true); expect(hurt() / plain).toBeCloseTo(1.3, 1); setBeam(w, { a: Math.PI }); run(w, DAZZLE - 0.1); expect(w.has(a, 'dazzled')).toBe(true); run(w, 0.5); expect(w.has(a, 'dazzled')).toBe(false);
  });
  it('Ausnahmen melden sich an: Motten werden stärker, Gruftwächter erwachen, Bosse sind von sich aus ausgenommen', () => {
    const w = arena(), m = foe(w, 'lamp_moth', 40, 35), g = foe(w, 'tomb_guard', 40, 42), dark = foe(w, 'tomb_guard', 30, 35), k = foe(w, 'chain_marshal', 39, 28); hero(w, 'guardian', 24); run(w, 0.3);
    expect([w.has(m, 'dazzled'), w.has(m, 'empower')]).toEqual([false, true]); expect([w.has(g, 'dazzled'), w.has(g, 'fortify'), w.has(dark, 'fortify')]).toEqual([false, false, true]); expect(w.has(k, 'dazzled')).toBe(false);
  });
  it('das eigene Verhalten erfährt Eintritt, Dauer und Austritt', () => {
    const log: string[] = []; onLit('glass_beetle', (_w, _a, s) => { if (s.first) log.push('an'); else if (!s.lit) log.push('aus'); if (Math.abs(s.since - 1) < 0.005) log.push('1 s'); return false; });
    const w = arena(), a = foe(w, 'glass_beetle', 40, 35); run(w, 1.2); expect(w.has(a, 'dazzled')).toBe(true); setBeam(w, { a: Math.PI }); run(w, 0.5); expect(log).toEqual(['an', '1 s', 'aus']); onLit('glass_beetle', () => undefined);
  });
});

describe('Kurbel und Spiegel', () => {
  const pull = (w: World, p: Actor) => { input(w, p.id, { buttons: BTN.interact }); run(w, 1.1); input(w, p.id, {}); };
  it('schwenkt auf die Raummitte, hält 9 s und ruht danach 20 s, für alle Kurbeln', () => {
    const w = arena({ a: 2.5, w: BEAM_TURN }), p = put(hero(w, 'guardian', 24), 30, 35), i = crank(w, 30, 36), other = crank(w, 50, 36), b = w.state.run.beam!; expect(isLit(w, 40, 35)).toBe(false); pull(w, p); expect(w.state.run.cranks).toBe(1); expect([i.state, other.state, other.prompt]).toEqual([1, 1, '']);
    run(w, 2); expect(isLit(w, 40, 35)).toBe(true); expect(b.w).toBe(0); expect(b.held).toBeGreaterThan(CRANK_HOLD - 2.1); run(w, CRANK_HOLD); expect(b.held).toBe(0); expect(b.w).toBe(BEAM_TURN); pull(w, p); expect(w.state.run.cranks).toBe(1); run(w, CRANK_PAUSE); expect([i.state, other.state]).toEqual([0, 0]); expect(i.prompt).not.toBe(''); pull(w, p); expect(w.state.run.cranks).toBe(2);
  });
  it('dem Boss gehört der Turm allein; fällt er, pendelt das Licht wie zuvor', () => {
    const w = arena({ w: BEAM_TURN }), i = crank(w, 30, 36), k = foe(w, 'chain_marshal', 40, 40), b = w.state.run.beam!; hero(w, 'guardian', 24); steerBeam(w, k); setBeam(w, { w: -0.6 }); run(w, 0.5); expect(i.state).toBe(1); expect(b.a).toBeCloseTo(-0.3, 1); aimBeam(w, 40, 35, { hold: 2 }); run(w, 1.5); expect(b.held).toBeGreaterThan(0); run(w, 2); expect(b.w).toBe(-0.6);
    holdBeam(w, 3); run(w, 1); expect(b.w).toBe(0); k.dead = true; run(w, 0.1); expect(Math.abs(b.w)).toBeCloseTo((beamArc(w.map, b).half * 2) / BEAM_SWEEP, 9); expect(i.state).toBe(0); freeBeam(w); expect(b.held).toBe(0);
  });
  it('ein Standspiegel wirft das Licht dorthin, wohin er gedreht ist', () => {
    const w = arena(), p = put(hero(w, 'guardian', 24), 38.8, 35), m: Interactable = w.addInteractable({ kind: 'stand_mirror', x: 40, z: 35, rot: Math.PI / 2, radius: 0.6, state: 0, prompt: 'drehen', hold: 0.5, roomId: 0, data: {} }), ray = bounce(w, m)!; expect(strikes(ray, 50, 35, 1)).toBe(true); expect(strikes(ray, 30, 35, 1)).toBe(false);
    input(w, p.id, { buttons: BTN.interact }); run(w, 0.6); expect(m.rot).toBeGreaterThan(Math.PI / 2); expect(strikes(bounce(w, m)!, 50, 35, 1)).toBe(false); setBeam(w, { a: Math.PI }); expect(bounce(w, m)).toBeNull();
  });
});

describe('Bots', () => {
  it('gehen überhitzt hinter einen Stein oder aus dem Streifen und bleiben, bis sie abgekühlt sind', () => {
    const w = arena(), p = put(hero(w, 'guardian', 24), 40, 35); expect(shadeFor(w, p, true)).toBeNull(); const out = shadeFor(w, p, false)!; expect(isLit(w, out.x, out.z)).toBe(false); addHeat(w, p, 70); expect(shadeFor(w, p, true)).toBeTruthy(); put(p, 30, 35); expect(shadeFor(w, p, true)).toEqual({ x: 30, z: 35 }); addHeat(w, p, -60); expect(shadeFor(w, p, true)).toBeNull();
  });
  it('ein Begleiter steht nicht im Licht herum', () => { const w = arena(), p = put(hero(w, 'guardian', 24), 34, 35), c = put(w.addCompanion(p.id, 'c_hunter', 24), 40, 35); let lit = 0; for (let i = 0; i < 40; i++) { run(w, 0.25); if (i > 7 && isLit(w, c.x, c.z)) lit++; } expect(lit).toBeLessThan(3); });
});

describe('Übertragung und Gleichlauf', () => {
  it('der Winkel läuft beim Mitspieler mit, gesendet wird nur eine Änderung der Drehung', () => {
    const w = arena({ w: BEAM_TURN }), diff = new WorldDiff(), far: WorldState = emptyState(w.state.spec); applyPatch(far, fullPatch(w.state)); diff.patch(w.state); let sent = 0;
    const go = (sec: number) => { for (let i = 0; i < sec * 60; i++) { w.step(); w.drain(); const p = JSON.parse(JSON.stringify(diff.patch(w.state))); if (p) { if (p.beam) sent++; far.time = w.state.time; applyPatch(far, p); } far.time = w.state.time; tickDerived(far, 1 / 60, 0); } };
    go(6); expect(sent).toBe(0); expect(angleDiff(far.run.beam!.a, w.state.run.beam!.a)).toBeCloseTo(0, 2); aimBeam(w, 40, 35, { hold: 4 }); go(3); expect(sent).toBeLessThan(4); const b = w.state.run.beam!; expect(far.run.beam!.held).toBeCloseTo(b.held, 1); expect(angleDiff(far.run.beam!.a, b.a)).toBeCloseTo(0, 2); go(6); expect(far.run.beam!.w).toBe(BEAM_TURN); expect(angleDiff(far.run.beam!.a, b.a)).toBeCloseTo(0, 2); expect(sent).toBeLessThan(6);
  });
  it('beim Pendeln geht nur die Umkehr übers Netz, und beim Mitspieler, der zurückliegt, springt nichts', () => {
    const w = arena(), LAG = 9; freeBeam(w); const diff = new WorldDiff(), far: WorldState = emptyState(w.state.spec), was: number[] = []; applyPatch(far, fullPatch(w.state)); diff.patch(w.state); let sent = 0, jump = 0, off = 0, last = NaN;
    for (let i = 0; i < 60 * 40; i++) { w.step(); w.drain(); was.push(w.state.run.beam!.a); const p = JSON.parse(JSON.stringify(diff.patch(w.state))); far.time = w.state.time - LAG / 60; if (p) { if (p.beam) sent++; applyPatch(far, p); } tickDerived(far, 1 / 60, 0); if (i <= LAG) continue; const a = far.run.beam!.a; off = Math.max(off, Math.abs(angleDiff(a, was[i - LAG]!))); if (!Number.isNaN(last)) jump = Math.max(jump, Math.abs(angleDiff(last, a))); last = a; }
    expect(sent).toBeLessThanOrEqual(3); expect(sent).toBeGreaterThan(1); expect(off).toBeLessThan(0.004); expect(jump).toBeLessThan(0.004);
  });
  it('gleicher Startwert, gleicher Verlauf', () => { const play = () => { const w = new World(spec('lightsands', 9)), p = hero(w, 'guardian', 24), r = w.map.rooms.find((q) => q.type === 'combat')!; put(p, r.x, r.z); run(w, 20); return JSON.stringify([w.state.run.beam, w.state.actors.map((a) => [a.x, a.z, a.hp, a.statuses])]); }; expect(play()).toBe(play()); });
  it('kostet auch bei vielen Gegnern fast nichts', () => { const w = new World(spec('lightsands', 4)), b = w.state.run.beam!, open: [number, number][] = []; for (let i = 0; i < w.map.solid.length; i += 3) if (!w.map.solid[i]) open.push([i % w.map.w, Math.floor(i / w.map.w)]); isShaded(w, 1, 1); /* 60 Gegner, 600 Schritte */ expect(bestMs(5, () => { for (let k = 0; k < 36000; k++) { const q = open[k % open.length]!; b.a = k; isLit(w, q[0], q[1]); } })).toBeLessThan(budget(40)); });
});

describe('Ganze Läufe', () => {
  it.each([1, 2, 3, 4])('%i Helden: Der Lauf startet, die Karte ist begehbar, er endet mit Sieg', (n) => {
    const r = playRun({ region: 'lightsands', seed: 20 + n, party: CLASS_IDS.slice(0, n), boost: 3, explore: false, maxMin: 25 }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.w.state.run.bossDown).toBe(true); expect(r.w.state.run.beam).toBeTruthy();
  });
  it('endet auch mit einer Niederlage sauber', () => { const w = new World(spec('lightsands', 3)); for (const c of CLASS_IDS) hero(w, c, 24); run(w, 1); w.command(w.players[0]!.id, { cmd: 'abandon' }); expect(w.state.run.phase).toBe('failed'); run(w, 1); });
});
