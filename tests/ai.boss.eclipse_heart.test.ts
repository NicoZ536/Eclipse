import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { ClassId, CompanionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { currentOrder } from '../src/sim/ai/orders';
import { angleTo, dist } from '../src/core/math';
import { arenaWorld, drive, fight, hero, type FightResult } from './ai.bot';
import { stagger } from '../src/sim/combat/damage';
import { setAction, tryCast } from '../src/sim/combat/actions';
import { input, run } from './helpers';

const LVL = 21, DARK = 6.5;
const setup = (comp: CompanionId | null = null, seed = 5) => { const w = arenaWorld({ region: 'citadel', seed }), p = hero(w, 'guardian', LVL), c = comp ? w.addCompanion(p.id, comp, LVL) : null, b = w.spawnEnemy('eclipse_heart', 40, 31, { level: LVL }); w.state.run.bossId = b.id; return { w, p, c, b }; };
const tagged = (w: World, t: string) => w.state.zones.filter((z) => z.tags.includes(t));
/** Simuliert bis zur Bedingung; hält die Helden dabei auf Wunsch am Leben. */
function until(w: World, ok: () => boolean, max: number, each?: () => void): SimEvent[] { const ev: SimEvent[] = []; for (let i = 0; i < max * 60 && !ok(); i++) { each?.(); w.step(); ev.push(...w.drain()); } return ev; }
const full = (w: World) => () => { for (const h of w.heroes) h.hp = h.stats.maxHp; };
const walk = (w: World, p: Actor, to: { x: number; z: number }) => { const an = angleTo(p.x, p.z, to.x, to.z), go = dist(p.x, p.z, to.x, to.z) > 0.4; input(w, p.id, go ? { mx: Math.sin(an), mz: Math.cos(an) } : {}); };
function toPhase(w: World, b: Actor, phase: number) { run(w, 3); for (let i = 2; i <= phase; i++) { full(w)(); b.hp = b.stats.maxHp * (i === 2 ? 0.6 : 0.33); run(w, 3.4); } full(w)(); }
/** Führt bis zum Beginn der Finsternis und gibt den Schattenverlust je Held (Anteil der Lebenspunkte) zurück. */
function night(w: World, b: Actor, each: () => void) {
  toPhase(w, b, 2); until(w, () => tagged(w, 'dusk').length > 0, 12, full(w)); expect(tagged(w, 'dusk')).toHaveLength(1);
  const lost = new Map<number, number>(); for (const e of until(w, () => !tagged(w, 'dusk').length, 20, () => { full(w)(); b.hp = b.stats.maxHp * 0.6; each(); })) if (e.type === 'hit' && e.dot && e.element === 'shadow') lost.set(e.dstId, (lost.get(e.dstId) ?? 0) + e.amount / w.actor(e.dstId)!.stats.maxHp); return lost;
}
/** Wirft einen Helden zu Boden, auch durch Schild und Talente hindurch. */
const fell = (w: World, src: Actor, h: Actor) => { for (let i = 0; i < 5 && !h.downed; i++) { h.shield = 0; h.hp = 1; w.clearStatus(h, 'invulnerable'); w.damage(src, h, { amount: 1e5, flat: true, dot: true, element: 'physical' }); } expect(h.downed).toBe(true); };
const sealed = (w: World, b: Actor) => { until(w, () => b.action?.id === 'eh_sealed', 14, full(w)); expect(b.action?.id).toBe('eh_sealed'); expect(tagged(w, 'seal')).toHaveLength(2); };

describe('Boss: Das Herz der Eclipse', () => {
  const pairs: [ClassId, CompanionId][] = [['guardian', 'c_healer'], ['shade', 'c_guardian'], ['arcanist', 'c_healer'], ['soulcaller', 'c_guardian'], ['guardian', 'c_hunter'], ['soulcaller', 'c_hunter'], ['arcanist', 'c_arcanist'], ['guardian', 'c_arcanist']];
  let fights: FightResult[] = []; beforeAll(() => { fights = pairs.map(([cls, companion], i) => fight({ region: 'citadel', boss: true, cls, companion, seed: 11 + i })); }, 120000);
  it('ist mit jeder Klasse in 2–4 Minuten schlagbar, aber gefährlich', () => {
    const won = fights.filter((f) => f.won); expect(won.length).toBeGreaterThanOrEqual(6); for (const f of won) { expect(f.phases).toEqual([2, 3]); expect(f.time).toBeGreaterThan(95); expect(f.time).toBeLessThan(270); }
    for (const f of fights) expect(f.events.filter((e) => e.type === 'bossIntro')).toHaveLength(1); expect(fights.filter((f) => f.w.players[0]!.potions < f.w.players[0]!.setup!.potions).length).toBeGreaterThanOrEqual(4);
  });
  it('setzt jede Fähigkeit und jedes Echo ein', () => {
    const used = new Set(fights.flatMap((f) => f.events.flatMap((e) => (e.type === 'cast' ? [e.ability] : [])))); for (const id of ['lash', 'thorns', 'nova', 'spiral', 'rifts', 'fold', 'echo_stag', 'echo_guardian', 'echo_oracle', 'echo_tyrant', 'dusk', 'beams', 'sealed']) expect(used, id).toContain(`eh_${id}`);
  });
  it('hinterlässt nach dem Tod nichts als seine letzten Worte', () => {
    const f = fights.find((x) => x.won)!, b = f.w.state.actors.find((a) => a.boss)!, at = f.w.state.time; run(f.w, 1 / 60); expect(b.dead).toBe(true);
    expect(f.w.state.zones.filter((z) => z.ownerId === b.id)).toHaveLength(0); expect(f.w.state.projectiles.filter((p) => p.ownerId === b.id)).toHaveLength(0); expect(f.w.state.mood.arena).toBe(0); expect(f.w.state.mood.eclipse).toBeLessThan(0.1); expect(currentOrder(f.w)).toBeNull();
    expect(run(f.w, 6).some((e) => e.type === 'bark' && e.actorId === b.id), `letzte Worte nach ${at.toFixed(0)} s`).toBe(true); // Text kommt aus data/story
  });
  it('räumt auch auf, wenn es mitten in der Finsternis oder verschlossen fällt', () => {
    for (const phase of [2, 3]) {
      const { w, p, b } = setup('c_healer'); toPhase(w, b, phase); until(w, () => tagged(w, phase === 2 ? 'light' : 'seal').length > 0, 14, full(w)); expect(tagged(w, phase === 2 ? 'light' : 'seal').length).toBeGreaterThan(0); expect(w.state.mood).toMatchObject({ eclipse: 1, arena: phase - 1 });
      w.clearStatus(b, 'invulnerable'); w.damage(p, b, { amount: 1e9, flat: true, element: 'physical' }); expect(b.dead).toBe(true); run(w, 1 / 60); expect(w.state.zones.filter((z) => z.ownerId === b.id)).toHaveLength(0); expect(w.state.mood.arena).toBe(0); expect(w.state.mood.eclipse).toBeLessThan(0.1); expect(currentOrder(w)).toBeNull();
    }
  });
  it('Finsternis: gemeinsam im Licht bleibt man verschont, getrennt zehrt sie', () => {
    const near = (seed: number, calm: boolean) => { const a = setup('c_healer', seed), lit = night(a.w, a.b, () => { if (calm) a.b.mem.next = 1e9; const z = tagged(a.w, 'light'); expect(z).toHaveLength(1); expect(z[0]).toMatchObject({ look: 'shared_light', team: 'heroes', followId: a.p.id }); expect(currentOrder(a.w)?.kind).toBe('near'); walk(a.w, a.p, dist(a.p.x, a.p.z, a.c!.x, a.c!.z) > 4 ? a.c! : a.p); }); return lit.get(a.p.id) ?? 0; };
    expect(near(5, true)).toBeLessThan(0.12);
    // Im vollen Kampf reißen Treffer und Ausweichrollen die beiden mal kurz auseinander: Median über fünf Startwerte
    expect([5, 6, 7, 8, 9].map((seed) => near(seed, false)).sort((x, y) => x - y)[2]).toBeLessThan(0.12);
    const s = setup('c_healer'), far = night(s.w, s.b, () => { s.p.x = 40; s.p.z = 46; s.c!.x = 40; s.c!.z = 24; }); for (const h of [s.p, s.c!]) { expect(far.get(h.id) ?? 0).toBeGreaterThan(0.2); expect(far.get(h.id)!).toBeLessThan(0.55); } expect(dist(s.p.x, s.p.z, s.c!.x, s.c!.z)).toBeGreaterThan(DARK);
  });
  it('Finsternis allein: wandernde Lichtkreise schützen, Dunkelheit kostet höchstens die Hälfte', () => {
    const a = setup(), spots = new Set<string>(), lit = night(a.w, a.b, () => { const l = tagged(a.w, 'light'); expect(l.length).toBeGreaterThan(0); for (const z of l) { expect(z.look).toBe('lone_light'); spots.add(`${z.x.toFixed(1)}|${z.z.toFixed(1)}`); } expect(currentOrder(a.w)?.kind).toBe('safe'); walk(a.w, a.p, l.reduce((x, y) => (dist(y.x, y.z, a.p.x, a.p.z) < dist(x.x, x.z, a.p.x, a.p.z) ? y : x))); });
    expect(lit.get(a.p.id) ?? 0).toBeLessThan(0.22); expect(spots.size).toBeGreaterThan(2);
    const s = setup(), dark = night(s.w, s.b, () => { const far = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: 40 + Math.sin(i * 0.785) * 11, z: 35 + Math.cos(i * 0.785) * 11 })).find((q) => tagged(s.w, 'light').every((z) => dist(z.x, z.z, q.x, q.z) > 3.5)); if (far) { s.p.x = far.x; s.p.z = far.z; } }); expect(dark.get(s.p.id) ?? 0).toBeGreaterThan(0.2); expect(dark.get(s.p.id)!).toBeLessThan(0.55);
  });
  it('Finsternis: für den Gefallenen brennt ein Licht, damit der Begleiter ihn aufheben kann', () => {
    /** Sekunden bis zum Aufheben, höchstens 12; `calm`: das Herz greift dabei nicht an */
    const rescue = (seed: number, calm: boolean) => {
      const { w, p, b } = setup('c_healer', seed); toPhase(w, b, 2); until(w, () => tagged(w, 'light').length > 0, 12, full(w)); b.stats.power = 0; fell(w, b, p); run(w, 0.1); expect(tagged(w, 'light').some((z) => z.look === 'fallen_light')).toBe(true); const at = w.state.time;
      until(w, () => !p.downed, 12, () => { if (calm) b.mem.next = 1e9; for (const h of w.heroes) if (!h.downed) h.hp = h.stats.maxHp; }); if (p.downed) return Infinity; const took = w.state.time - at; run(w, 0.1); if (tagged(w, 'dusk').length) expect(tagged(w, 'light').every((z) => z.look === 'shared_light')).toBe(true); return took;
    };
    for (const seed of [5, 6, 7]) expect(rescue(seed, true), `ruhig ${seed}`).toBeLessThan(8);
    // Schlägt das Herz auf den Helfer ein, muss er in rund jedem achten Fall zu oft ausweichen
    expect(Array.from({ length: 11 }, (_, i) => rescue(5 + i, false)).filter((t) => t > 12).length).toBeLessThanOrEqual(4);
  });
  it('Zwei Schatten: zwei Durchgänge mit dem Begleiter, danach liegt das Herz offen', () => {
    const { w, p, b } = setup('c_hunter'); toPhase(w, b, 3); let done = 0;
    for (let pass = 1; pass <= 2; pass++) {
      sealed(w, b); expect(w.damage(p, b, { amount: 5, element: 'physical' })).toBe(0); expect(tagged(w, 'wander')).toHaveLength(pass === 1 ? 2 : 1); expect(tagged(w, 'beam').length > 0).toBe(pass === 2); const s = tagged(w, 'seal')[0]!;
      until(w, () => b.action?.id !== 'eh_sealed', 16, () => { full(w)(); p.x = s.x; p.z = s.z; }); if (b.action?.id === 'stagger') { done++; expect(tagged(w, 'seal').length + tagged(w, 'wander').length + tagged(w, 'beam').length).toBe(0); const hp = b.hp; w.damage(p, b, { amount: 1, element: 'physical' }); expect(b.hp).toBeLessThan(hp); }
      if (pass === 1) { until(w, () => b.action?.id !== 'stagger', 8, full(w)); b.hp = b.stats.maxHp * 0.15; }
    } expect(done).toBe(2);
  });
  it('Zwei Schatten: der Begleiter lässt sich vom Strahl nicht endlos vom freien Siegel wegtreiben', () => {
    // Startwerte, bei denen der Spieler das Siegel wechselt und der Begleiter früher 13 s vor dem Strahl herlief
    for (const s of [79, 90, 106, 112]) {
      const w = arenaWorld({ region: 'citadel', seed: 5 + 1000 * s }), p = hero(w, 'shade', LVL), c = w.addCompanion(p.id, 'c_hunter', LVL), b = w.spawnEnemy('eclipse_heart', 40, 31, { level: LVL }); w.state.run.bossId = b.id; const play = () => { full(w)(); drive(w, p, { seed: s }); };
      run(w, 3); for (const f of [0.6, 0.33]) { full(w)(); b.hp = b.stats.maxHp * f; run(w, 3.4); }
      until(w, () => b.action?.id === 'eh_sealed', 15, play); until(w, () => b.action?.id !== 'eh_sealed', 16, play); until(w, () => b.action?.id !== 'stagger', 8, full(w)); b.hp = b.stats.maxHp * 0.15; until(w, () => b.action?.id === 'eh_sealed', 15, play); expect(b.action?.id).toBe('eh_sealed');
      let on = 0; until(w, () => b.action?.id !== 'eh_sealed', 16, () => { play(); if (tagged(w, 'seal').some((z) => dist(z.x, z.z, c.x, c.z) <= 3)) on += 1 / 60; }); expect(on, `Startwert ${s}: Zeit am Siegel`).toBeGreaterThan(3.6);
    }
  });
  it('Zwei Schatten: auch ganz allein lösbar, Versagen kostet höchstens etwa die Hälfte', () => {
    const a = setup(); toPhase(a.w, a.b, 3); sealed(a.w, a.b); until(a.w, () => a.b.action?.id !== 'eh_sealed', 16, () => { full(a.w)(); const z = tagged(a.w, 'seal').find((q) => (q.progress ?? 0) < 1); if (z) walk(a.w, a.p, z); }); expect(a.b.action?.id).toBe('stagger');
    const s = setup(); toPhase(s.w, s.b, 3); sealed(s.w, s.b); until(s.w, () => s.b.action?.phase !== 'windup', 16, () => { full(s.w)(); s.p.x = 40; s.p.z = 47.5; }); const hit = 1 - s.p.hp / s.p.stats.maxHp; expect(s.b.action?.id).toBe('eh_sealed'); expect(hit).toBeGreaterThan(0.25); expect(hit).toBeLessThan(0.6); expect(s.p.downed).toBe(false); run(s.w, 0.1); expect(tagged(s.w, 'seal')).toHaveLength(0); expect(currentOrder(s.w)).toBeNull();
  });
  it('Einsturz: weder Rolle noch Schwäche ändern den Preis, und er tötet nie allein', () => {
    for (const way of ['roll', 'weak', 'low'] as const) {
      const { w, p, b } = setup(); toPhase(w, b, 3); sealed(w, b); const share = way === 'low' ? 0.2 : 1;
      until(w, () => b.action?.phase !== 'windup', 16, () => { p.hp = p.stats.maxHp * share; p.x = 40; p.z = 47.5; if (way === 'roll') { if (b.action!.t > 12.9 && p.action?.id !== 'dodge') setAction(p, 'dodge', 0, 0.3, 0.12, 'dodge'); } else { w.status(p, 'vulnerable', 1); w.status(p, 'mark', 1); } });
      expect(p.downed, way).toBe(false); const lost = share - p.hp / p.stats.maxHp; if (way === 'low') expect(p.hp).toBeGreaterThan(0); else { expect(lost, way).toBeGreaterThan(0.3); expect(lost, way).toBeLessThan(0.56); }
    }
  });
  it('bleibt nach abgebrochener Versiegelung nicht unverwundbar', () => {
    const { w, b } = setup('c_healer'); toPhase(w, b, 3); sealed(w, b); run(w, 1); stagger(w, b); run(w, 0.05); expect(w.has(b, 'invulnerable')).toBe(false); expect(tagged(w, 'seal').length + tagged(w, 'wander').length).toBe(0); expect(currentOrder(w)).toBeNull();
  });
  it('erzwingt den Einsturz im Takt der Siegel und lässt keinen Durchgang überspringen', () => {
    const { w, p, b } = setup('c_healer'); toPhase(w, b, 3); w.status(b, 'chill', 9, { src: p }); w.damage(p, b, { amount: b.hp * 0.9, flat: true, element: 'physical', canCrit: false }); expect(b.dead).toBe(false);
    run(w, 0.05); expect(b.action?.id).toBe('eh_sealed'); expect(b.hp).toBeGreaterThan(b.stats.maxHp * 0.2); let bare = 0; until(w, () => b.action?.phase !== 'windup', 16, () => { full(w)(); if (b.action!.t > 0.1 && !w.has(b, 'invulnerable')) bare++; for (const h of w.heroes) { h.x = 40; h.z = 47.5; } }); expect(bare).toBeLessThan(3);
  });
  it('warnt vor jeder Fläche mindestens 0,8 s und lässt den Helden bei der Spirale in einer Lücke beginnen', () => {
    for (const phase of [1, 3]) for (const id of ['thorns', 'nova', 'spiral', 'rifts', 'fold', 'echo_stag', 'echo_guardian', 'echo_oracle', 'echo_tyrant', 'beams']) {
      const { w, p, b } = setup(); run(w, 2.8); b.boss!.phase = phase; b.action = null; b.cooldowns = {}; b.facing = 0; const stay = () => { full(w)(); b.mem.next = 1e9; p.x = b.x; p.z = b.z + 3.2; }; stay(); expect(tryCast(w, b, `eh_${id}`, p.x, p.z, p.id)).toBe(true); const seen = new Set<number>();
      until(w, () => b.action?.id !== `eh_${id}` || (id === 'spiral' && w.state.projectiles.length > 0), 8, () => { stay(); for (const z of w.state.zones) if (z.ownerId === b.id && !seen.has(z.id)) { seen.add(z.id); expect(z.arm, z.look).toBeGreaterThanOrEqual(0.8 - 1e-9); } });
      if (id !== 'spiral') expect(seen.size, id).toBeGreaterThan(0); else for (const q of w.state.projectiles) expect(Math.cos(q.dir - angleTo(b.x, b.z, p.x, p.z))).toBeLessThan(0.75);
    }
  });
  it('zu zweit trägt jeder ein Licht, und zwei Spieler halten die Siegel', () => {
    const { w, p, b } = setup(), q = hero(w, 'arcanist', LVL); toPhase(w, b, 2); until(w, () => tagged(w, 'light').length > 0, 12, full(w)); expect(tagged(w, 'light').map((z) => z.followId).sort()).toEqual([p.id, q.id].sort());
    b.hp = b.stats.maxHp * 0.33; run(w, 3.4); expect(tagged(w, 'light')).toHaveLength(0); sealed(w, b); until(w, () => b.action?.id !== 'eh_sealed', 16, () => { full(w)(); tagged(w, 'seal').forEach((z, i) => walk(w, [p, q][i]!, z)); }); expect(b.action?.id).toBe('stagger');
  });
  it('ist deterministisch und hält den Speicher zyklenfrei', () => {
    const o = { region: 'citadel' as const, boss: true, cls: 'arcanist' as const, companion: 'c_hunter' as const, seed: 21, max: 70 }, x = fight(o), y = fight(o), snap = (w: World) => JSON.stringify([w.state.actors.map((a) => [a.x, a.z, a.hp, a.mem]), w.state.zones, w.state.projectiles]); expect(snap(x.w)).toBe(snap(y.w)); expect(x.events.length).toBe(y.events.length);
  });
});
