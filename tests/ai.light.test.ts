/** Gegner der Wüste am Leuchtturm: Arsenal, Verhalten im Licht und im Dunkeln, faire Ansagen, Gruppenkämpfe, Gleichlauf. */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { ClassId, EnemyId } from '../src/contracts/ids';
import { LIGHT } from '../src/data/stages';
import type { World } from '../src/sim/World';
import { AWAKE } from '../src/sim/ai/light/tomb_guard';
import { MISS } from '../src/sim/ai/light/dune_walker';
import { OIL, puddle } from '../src/sim/ai/light/oil_carrier';
import { PRISM } from '../src/sim/ai/light/glass_beetle';
import { Abilities, Enemies } from '../src/sim/registry';
import { CRANK_HOLD, heatOf, isLit, setBeam } from '../src/sim/world/beam';
import { angleDiff, angleTo } from '../src/core/math';
import { SPECIALS } from '../src/data/specials';
import { tryCast } from '../src/sim/combat/actions';
import { arenaWorld, fight, hero } from './ai.bot';
import { run } from './helpers';

const LV = LIGHT.level, FOES: EnemyId[] = ['dune_walker', 'sand_jackal', 'glass_beetle', 'mirror_bearer', 'lamp_moth', 'oil_carrier', 'tomb_guard'];
/** Turm oben vor der Arena; `lit`: Der Strahl steht über der Mitte, sonst zeigt er weg. */
const world = (lit: boolean, seed = 3) => { const w = arenaWorld({ region: 'lightsands', seed, r: 16 }); setBeam(w, { x: 40, z: 5, a: lit ? 0 : Math.PI, w: 0 }); return w; };
const light = (w: World, on: boolean) => setBeam(w, { a: on ? 0 : Math.PI });
const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void) => { for (let i = 0; i < sec * 60; i++) { w.step(); fn(w.drain()); } };
const tough = (a: Actor) => { a.stats.maxHp = a.hp = 1e7; return a; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = 0; return a; };
/** Held in der Mitte, der Gegner sieht ihn schon. */
const duel = (id: EnemyId, lit: boolean, o: { n?: number; seed?: number; gap?: number } = {}) => { const w = world(lit, o.seed), p = put(tough(hero(w, 'guardian', LV)), 40, 38), l = Array.from({ length: o.n ?? 1 }, (_, i) => { const a = put(tough(w.spawnEnemy(id, 40, 30, { level: LV })), 40 + i * 1.8, 38 - (o.gap ?? 5)); a.facing = a.pf = 0; a.mem.alert = true; return a; }); return { w, p, l, a: l[0]! }; };
const still = (a: Actor) => { a.stats.moveSpeed = 0; return a; };

describe('Arsenal', () => {
  it.each(FOES)('%s nutzt alles, was er kann, und trifft einen reglosen Helden', (id) => {
    const seen = new Set<string>(); let hurt = 0; for (const n of [1, 3]) for (const lit of [true, false]) { const { w, p, a } = duel(id, lit, { n }); each(w, 45, (ev) => { if (id === 'oil_carrier' && w.state.tick % 400 === 0) { const s = w.freeSpot(a.x + 1, a.z, 0.45); put(p, s.x, s.z); } if (w.state.tick % 900 === 0) light(w, (w.state.tick / 900) % 2 === (lit ? 0 : 1)); for (const e of ev) { if (e.type === 'cast' && e.phase === 'active') seen.add(e.ability); if (e.type === 'hit' && e.dstId === p.id && !e.dot) hurt += e.amount; } }); }
    expect(hurt).toBeGreaterThan(0); for (const a of Enemies.get(id).abilities) expect([...seen], `${id} nutzt ${a}`).toContain(a);
  });
  it('jede Fläche kündigt sich mindestens 0,6 s an', () => {
    for (const id of FOES) for (const lit of [true, false]) { const { w } = duel(id, lit, { n: 2 }); const seen = new Set<number>(); each(w, 30, () => { for (const z of w.state.zones) if (!seen.has(z.id)) { seen.add(z.id); if (z.mem.spec) expect(z.arm, z.look).toBeGreaterThanOrEqual(0.6); else expect(z.tags, z.look).toContain('mark'); } }); }
  });
  it('wer der Ansage folgt, bleibt heil: aus jeder Fläche führt ein Schritt hinaus', () => { for (const id of FOES) for (const k of Enemies.get(id).abilities) { const d = Abilities.get(k); expect(d.name).not.toBe(''); if (d.tags.includes('heavy') || d.unblockable) expect(d.windup, k).toBeGreaterThanOrEqual(0.8); } });
});

describe('Verhalten im Licht', () => {
  it('Wüstengänger: hält sich die Augen zu und schlägt daneben, im Dunkeln trifft er', () => {
    const count = (lit: boolean) => { const { w, p, a } = duel('dune_walker', lit, { gap: 2 }); let hits = 0, off = 0, covers = 0; each(w, 40, (ev) => { for (const e of ev) { if (e.type === 'hit' && e.dstId === p.id && !e.dot) hits++; if (e.type === 'cast' && e.ability === 'dw_shade' && e.phase === 'windup') covers++; if (e.type === 'cast' && e.ability === 'dw_crook' && e.phase === 'active') off = Math.max(off, Math.abs(angleDiff(a.action!.aim, angleTo(a.x, a.z, p.x, p.z)))); } }); return { hits, off, covers }; };
    const l = count(true), d = count(false); expect(l.covers).toBeGreaterThan(0); expect(l.hits).toBe(0); expect(l.off).toBeGreaterThan(MISS - 0.3); expect(d.hits).toBeGreaterThan(6); expect(d.covers).toBe(0);
  });
  it('Sandschakal: läuft aus dem Strahl und springt niemanden an, der im Licht steht', () => {
    const { w, l } = duel('sand_jackal', true, { n: 3 }); let lit = 0, n = 0, bites = 0; run(w, 2); each(w, 20, (ev) => { for (const a of l) { n++; if (isLit(w, a.x, a.z)) lit++; } for (const e of ev) if (e.type === 'cast' && (e.ability === 'sj_leap' || e.ability === 'sj_bite')) bites++; }); expect(lit / n).toBeLessThan(0.1); expect(bites).toBe(0);
    light(w, false); each(w, 12, (ev) => { for (const e of ev) if (e.type === 'cast' && e.ability === 'sj_leap') bites++; }); expect(bites).toBeGreaterThan(0);
  });
  it('Glaskäfer: bricht den Strahl nach 1 s in drei Bahnen, danach steht der Panzer 4 s offen', () => {
    const { w, p, a } = duel('glass_beetle', false), hurt = () => { let v = 0; for (let i = 0; i < 30; i++) v += w.damage(p, a, { amount: 100, flat: true, element: 'spirit', canCrit: false, poise: 0 }); return v; }; still(a); put(p, 40, 41); run(w, 0.5); a.action = null; const shut = hurt(); light(w, true);
    let laid = -1, hit = -1; each(w, 3, (ev) => { const rays = w.state.zones.filter((z) => z.look === 'prism_ray'); if (laid < 0 && rays.length) { laid = w.state.time; expect(rays).toHaveLength(PRISM.n); for (const z of rays) expect(z.arm).toBe(PRISM.arm); } for (const e of ev) if (hit < 0 && e.type === 'hit' && e.dstId === p.id && e.element === 'arcane') hit = w.state.time; });
    expect(laid).toBeGreaterThan(0); expect(hit - laid).toBeCloseTo(PRISM.arm, 1); light(w, false); run(w, 0.1); expect(w.state.zones.some((z) => z.look === 'shell_open')).toBe(true); w.clearStatus(a, 'dazzled'); expect(hurt() / shut).toBeGreaterThan(1.8); run(w, PRISM.open); w.clearStatus(a, 'dazzled'); expect(hurt() / shut).toBeCloseTo(1, 1);
  });
  it('Glaskäfer: Wer die Bahnen sieht und zur Seite geht, wird nicht getroffen', () => { const { w, p, a } = duel('glass_beetle', false); still(a); a.mem.next = 1e9; put(p, 40, 41); light(w, true); let hurt = 0; each(w, 2.4, (ev) => { const z = w.state.zones.find((q) => q.look === 'prism_ray'); if (z && z.t > 0.4) p.x = Math.min(42.2, p.x + 5 / 60); for (const e of ev) if (e.type === 'hit' && e.dstId === p.id && !e.dot) hurt++; }); expect(hurt).toBe(0); });
  it('Spiegelträger: wirft Geschosse von vorn zurück, von hinten nicht', () => {
    for (const back of [false, true]) {
      const { w, p, a } = duel('mirror_bearer', false, { gap: 8 }); still(a); a.mem.next = 1e9; run(w, 0.4); expect(a.guarding).toBe(true); const side = back ? -1 : 1; if (back) { a.mem.brain = 'dummy'; } 
      const q = w.spawnProjectile({ look: 'arcane_bolt', element: 'arcane', team: 'heroes', ownerId: p.id, x: a.x, z: a.z + side * 4, dir: back ? 0 : Math.PI, speed: 14, radius: 0.3, life: 2, homing: 0, targetId: 0, pierce: 0, mem: { spec: { amount: 1, element: 'arcane' } } }); if (back) { a.guarding = true; a.facing = 0; }
      const ev: SimEvent[] = []; each(w, 2, (l) => ev.push(...l)); const ping = ev.some((e) => e.type === 'fx' && e.fx === 'mirror_ping'); expect(ping).toBe(!back); if (back) expect(ev.some((e) => e.type === 'hit' && e.dstId === a.id)).toBe(true); else { expect(q.team).toBe('foes'); expect(ev.some((e) => e.type === 'hit' && e.dstId === p.id && e.srcId === a.id)).toBe(true); }
    }
  });
  it('Spiegelträger: blendet Helden nur mit Turmlicht, mit 1 s Vorlauf', () => {
    const go = (lit: boolean) => { const { w, p } = duel('mirror_bearer', lit, { gap: 4 }); let glare = 0, blind = false; each(w, 14, () => { glare += w.state.zones.some((z) => z.look === 'mirror_glare') ? 1 : 0; blind ||= w.has(p, 'dazzled'); }); return [glare > 0, blind]; }; expect(go(true)).toEqual([true, true]); expect(go(false)).toEqual([false, false]);
  });
  it('Lichtmotte: im Strahl stärker und schneller, nie geblendet; sie sucht das Licht', () => {
    const { w, p, a } = duel('lamp_moth', true); let blind = false, lit = 0; put(p, 45.5, 36); each(w, 15, () => { blind ||= w.has(a, 'dazzled'); if (isLit(w, a.x, a.z)) { lit++; if (a.mem.litT > 0.1) expect(w.has(a, 'empower') && w.has(a, 'haste')).toBe(true); } }); expect(blind).toBe(false); expect(lit / 900).toBeGreaterThan(0.3); light(w, false); run(w, 2); expect(w.has(a, 'empower')).toBe(false);
  });
  it('Ölträger: Lachen brennen erst im Strahl, mit Vorwarnung, 5 s lang und auch unter seinen eigenen Leuten', () => {
    const w = world(false), p = put(tough(hero(w, 'guardian', LV)), 52, 38), a = put(tough(w.spawnEnemy('oil_carrier', 40, 26, { level: LV })), 40, 22), foe = still(put(tough(w.spawnEnemy('dune_walker', 40, 36, { level: LV })), 40, 36)); a.stats.moveSpeed = 0; a.mem.next = foe.mem.next = 1e9; puddle(w, a, 40, 36); run(w, 2); expect(w.state.zones.map((z) => z.look)).toContain('oil_puddle'); expect(foe.hp).toBe(foe.stats.maxHp);
    light(w, true); run(w, 0.4); const fire = w.state.zones.find((z) => z.look === 'oil_fire')!; expect(fire.arm).toBe(OIL.arm); expect(fire.life).toBe(OIL.burn); light(w, false); put(p, 40, 37); const hp = p.hp; run(w, 0.4); expect(p.hp).toBe(hp); run(w, 1.5); expect(p.hp).toBeLessThan(hp); expect(foe.hp).toBeLessThan(foe.stats.maxHp); run(w, OIL.burn); expect(w.state.zones.some((z) => z.look === 'oil_fire')).toBe(false);
  });
  it('Gruftwächter: im Dunkeln halber Schaden und kaum Bewegung, im Licht erwacht er und bleibt es 6 s', () => {
    const { w, p, a } = duel('tomb_guard', false, { gap: 9 }), hurt = () => { let v = 0; for (let i = 0; i < 30; i++) v += w.damage(p, a, { amount: 100, flat: true, element: 'spirit', canCrit: false, poise: 0 }); return v; }; run(w, 0.2); const x0 = a.z; const dark = hurt(); run(w, 2); const slow = a.z - x0; light(w, true); let wake = false; each(w, 1.4, (ev) => { wake ||= ev.some((e) => e.type === 'cast' && e.ability === 'tg_wake'); }); expect(wake).toBe(true); expect(w.has(a, 'dazzled')).toBe(false); expect(hurt() / dark).toBeCloseTo(2, 1);
    light(w, false); run(w, AWAKE - 0.5); expect(w.has(a, 'fortify')).toBe(false); run(w, 1); expect(w.has(a, 'fortify')).toBe(true); expect(slow).toBeLessThan(1.9 * 2 * 0.6);
  });
});

describe('Kämpfe', () => {
  const sets: [string, EnemyId[]][] = [['Wanderer und Schakale', ['dune_walker', 'dune_walker', 'sand_jackal', 'sand_jackal']], ['Käfer und Motten', ['glass_beetle', 'lamp_moth', 'lamp_moth']], ['Spiegel und Öl', ['mirror_bearer', 'oil_carrier', 'dune_walker']], ['Gruft', ['tomb_guard', 'dune_walker']]], CLS: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
  it.each(sets)('%s: mit Begleiter in vernünftiger Zeit schlagbar, auch im wandernden Strahl', (name, foes) => {
    const l = CLS.map((cls, i) => fight({ region: 'lightsands', cls, foes, seed: 20 + i, max: 120, companion: (['c_healer', 'c_guardian', 'c_hunter', 'c_arcanist'] as const)[i]!, each(w, t) { if (!t) setBeam(w, { x: 40, z: 5, a: -0.7, w: 0.12 }); const b = w.state.run.beam!; if (Math.abs(b.a) > 0.8) setBeam(w, { w: -Math.sign(b.a) * 0.12 }); } }));
    console.info(name, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.time.toFixed(0)} s, Stürze ${f.downs}`).join(' | ')); expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(3); const t = l.reduce((s, f) => s + f.time, 0) / l.length; expect(t).toBeGreaterThan(7); expect(t).toBeLessThan(55);
  });
  it('ein stehender Strahl lohnt sich: Der Gruftwächter fällt im Kurbellicht deutlich schneller', () => {
    const go = (lit: boolean) => { const { w, p, a } = duel('tomb_guard', lit); a.stats.maxHp = a.hp = Enemies.get('tomb_guard').hp * 12; let v = 0; for (let i = 0; i < CRANK_HOLD * 10; i++) { run(w, 0.1); v += w.damage(p, a, { amount: 40, flat: true, element: 'spirit', canCrit: false, poise: 0 }); } return v; }; expect(go(true) / go(false)).toBeGreaterThan(1.8);
  });
  it('gleicher Startwert, gleicher Verlauf', () => { const go = () => { const { w } = duel('glass_beetle', true, { n: 2, seed: 8 }); for (const id of FOES) w.spawnEnemy(id, 44, 30, { level: LV }).mem.alert = true; run(w, 15); return JSON.stringify([w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]), w.state.zones.map((z) => [z.look, z.x, z.z])]); }; expect(go()).toBe(go()); });
  it('stirbt der Werfer, bleiben Lachen liegen und enden von selbst', () => { const { w, p, a } = duel('oil_carrier', false); puddle(w, a, 40, 30); w.damage(p, a, { amount: 1e9, flat: true, element: 'physical' }); run(w, 1); expect(w.state.zones.length).toBe(1); run(w, OIL.life); expect(w.state.zones).toHaveLength(0); });
});

describe('Handspiegel', () => {
  it('blendet 4 s lang eine Bahn, die dem Blick folgt; Gewöhnliche taumeln einmal, Bosse nur geblendet', () => {
    const w = arenaWorld({ region: 'woods', r: 16 }), p = put(hero(w, 'guardian', LV), 40, 40), near = still(put(tough(w.spawnEnemy('lost', 40, 32, { level: LV })), 40, 32)), side = still(put(tough(w.spawnEnemy('lost', 46, 40, { level: LV })), 46, 40)), boss = still(put(tough(w.spawnEnemy('snow_warden', 40, 30, { level: LV })), 40, 29.5)); p.stats.maxHp = p.hp = 1e7; run(w, 3); put(p, 40, 40); p.facing = Math.PI; for (const a of [near, side, boss]) { a.mem.next = 1e9; a.action = null; }
    expect(tryCast(w, p, 'sp_mirror', 40, 30, 0)).toBe(true); let reel = 0; each(w, 1.5, (ev) => { reel += ev.filter((e) => e.type === 'stagger' && e.actorId === near.id).length; }); const z = w.state.zones.find((q) => q.look === 'hand_mirror')!; expect(z).toMatchObject({ life: 4, followId: p.id, shape: { k: 'rect', l: 12, w: 2 } }); expect(reel).toBe(1); expect([near, side, boss].map((a) => w.has(a, 'dazzled'))).toEqual([true, false, true]); expect(boss.action?.id).not.toBe('stagger'); expect(heatOf(p)).toBe(0);
    p.facing = Math.PI / 2; run(w, 0.3); expect(w.has(side, 'dazzled')).toBe(true); expect(z.rot).toBeCloseTo(Math.PI / 2, 1); run(w, 3); expect(w.state.zones.some((q) => q.look === 'hand_mirror')).toBe(false); expect(p.cooldowns.sp_mirror).toBeGreaterThan(15);
  });
  it('steht im Archiv erst nach Nesrin, zum Preis aus den Stellschrauben', () => { const d = SPECIALS.find((x) => x.id === 'sp_mirror')!; expect(d).toMatchObject({ needs: 'light_keeper', level: LIGHT.mirror.level, cost: LIGHT.mirror.cost }); expect(Abilities.get('sp_mirror').cooldown).toBe(24); });
});
