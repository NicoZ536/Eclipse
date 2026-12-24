/** Kasimir und Nesrin: ganze Kämpfe zu 1 bis 4, ihre Regeln mit und ohne Nutzen, Fairness der Flächen, Ende, Gleichlauf. */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { BossId, ClassId } from '../src/contracts/ids';
import { LIGHT } from '../src/data/stages';
import { angleDiff, angleTo, dist, wrapAngle } from '../src/core/math';
import type { World } from '../src/sim/World';
import { DRY, FILL, POPPED } from '../src/sim/ai/bosses/chain_marshal';
import { BLIND, SHADE, mirrorsOf, stonesOf } from '../src/sim/ai/bosses/light_keeper';
import { navOf } from '../src/sim/ai/nav';
import { startDodge } from '../src/sim/combat/actions';
import { shapeHits } from '../src/sim/combat/shapes';
import { Enemies } from '../src/sim/registry';
import { MIRROR_STEP, aimBeam, addHeat, heatOf, heatStageOf, inBeam, isLit, isShaded, setBeam, swayBeam } from '../src/sim/world/beam';
import { storyOf } from '../src/sim/world/api';
import { arenaWorld, drive, hero } from './ai.bot';
import { input, run } from './helpers';

const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], LV = LIGHT.level, R: Record<string, number> = { chain_marshal: 11, light_keeper: 17 };
type Kind = 'chain_marshal' | 'light_keeper';
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; return a; };
const tough = (l: Actor[]) => { for (const h of l) h.stats.maxHp = h.hp = 1e7; };
const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void | boolean) => { for (let i = 0; i < sec * 60; i++) { w.step(); if (fn(w.drain())) return; } };
function enter(id: Kind, n: number, seed = 1, o: { cls?: ClassId[]; mate?: boolean } = {}) {
  const w = arenaWorld({ region: 'lightsands', seed, r: R[id] }), team = (o.cls ?? ALL.slice(0, n)).map((c) => hero(w, c, LV)); if (n === 1 && o.mate !== false) w.addCompanion(team[0]!.id, 'c_healer', LV);
  const b = w.spawnEnemy(id as BossId, 40, 31, { level: LV, roomId: 0 }); b.mem.alert = true; if (id === 'light_keeper') w.state.run.bossId = b.id; return { w, team, b };
}
type Scene = ReturnType<typeof enter>;
/** Spielt die Regelprobe: Wer am nächsten an einem falsch stehenden Spiegel steht, dreht ihn zur Mitte. */
function turnMirrors({ w, team, b }: Scene) {
  if (b.boss!.phase < 2 || b.mem.exposed > w.state.time || w.has(b, 'invulnerable') || b.action?.id === 'lk_dawn' || b.mem.pass || b.mem.mirrorAt > w.state.time || (b.boss!.phase > 2 && b.mem.dawnAt - w.state.time > 9)) return; const c = w.map.arena!, l = mirrorsOf({ w, arena: c }), off = l.filter((i) => Math.abs(angleDiff(i.rot, angleTo(i.x, i.z, c.x, c.z))) > 0.01); if (l.length - off.length >= 2 || !off.length) return;
  const h = team.find((p) => w.isAlive(p)); if (!h || heatStageOf(h) >= 3) return; const i = off.reduce((p, q) => (dist(q.x, q.z, h.x, h.z) < dist(p.x, p.z, h.x, h.z) ? q : p)), inp = w.inputs.get(h.id)!; if (inp.buttons & BTN.dodge) return;
  if (dist(i.x, i.z, h.x, h.z) > 1.7) { const an = angleTo(h.x, h.z, i.x, i.z); input(w, h.id, { mx: Math.sin(an), mz: Math.cos(an) }); } else input(w, h.id, { buttons: h.mem.interactLock ? 0 : BTN.interact });
}
function battle(id: Kind, n: number, seed: number, o: { cls?: ClassId[]; mate?: boolean; use?: boolean; max?: number } = {}) {
  const s = enter(id, n, seed, o), { w, team, b } = s, casts = new Set<string>(), fx = new Set<string>(), phases: number[] = [], c = w.map.arena!; let t = 0, downs = 0, bad = 0;
  for (; t < (o.max ?? 300) && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    team.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, { seed: seed + k * 50 }); }); if (o.use) turnMirrors(s); w.step(); if (!Number.isFinite(b.x + b.z + b.hp) || dist(b.x, b.z, c.x, c.z) > c.r + 0.5) bad++; for (const h of w.heroes) if (!Number.isFinite(h.x + h.hp) || dist(h.x, h.z, c.x, c.z) > c.r + 0.5) bad++;
    for (const e of w.drain()) { if (e.type === 'cast' && e.actorId === b.id) casts.add(e.ability); if (e.type === 'downed') downs++; if (e.type === 'fx') fx.add(e.fx); if (e.type === 'bossPhase') phases.push(e.phase); }
  }
  return { ...s, t, downs, casts, fx, phases, bad, won: b.dead };
}
const tell = (id: string, who: string, l: ReturnType<typeof battle>[]) => console.info(id, who, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)} s, Stürze ${f.downs}`).join(' | '));
const seen: Record<string, Set<string>> = { chain_marshal: new Set(), light_keeper: new Set() };
/** Bringt ihn ohne Kampf in eine Phase. */
const toPhase = (w: World, b: Actor, phase: number) => { run(w, 3); for (let k = b.boss!.phase + 1; k <= phase; k++) { b.hp = b.stats.maxHp * (Enemies.get(b.defId).boss!.phases[k - 2]! - 0.01); run(w, 3.4); } b.stats.maxHp = b.hp = 1e8; for (let k = b.boss!.phase; k < b.boss!.phases; k++) b.hp = b.stats.maxHp * 0.99; if (phase > 1) b.hp = b.stats.maxHp * (Enemies.get(b.defId).boss!.phases[phase - 2]! - 0.02); };

describe.each(['chain_marshal', 'light_keeper'] as Kind[])('%s', (id) => {
  it.each([1, 2, 3, 4])('zu %i: fällt nach allen Phasen in vernünftiger Zeit', (n) => {
    const l = [1, 2, 3, 4].map((s) => battle(id, n, s)); tell(id, String(n), l); expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(3); const won = l.filter((f) => f.won), mean = won.reduce((x, f) => x + f.t, 0) / won.length; expect(mean).toBeGreaterThan(60); expect(mean).toBeLessThan(170);
    for (const f of won) { expect(f.phases).toEqual(id === 'light_keeper' ? [2, 3] : [2]); expect(f.bad).toBe(0); expect(f.t).toBeGreaterThan(50); expect(f.t).toBeLessThan(200); } for (const f of l) for (const c of f.casts) seen[id]!.add(c);
  });
  it('ganz allein, ohne Begleiter, für jede Klasse zu schaffen', () => { for (const cls of ALL) { const l = [1, 2, 3].map((s) => battle(id, 1, s * 7, { cls: [cls], mate: false })); tell(id, `allein ${cls}`, l); expect(l.filter((f) => f.won).length, cls).toBeGreaterThanOrEqual(2); } });
  it('nutzt alles, was er kann', () => { for (const a of Enemies.get(id).abilities) expect([...seen[id]!], a).toContain(a); });
  it('aus jeder Angriffsfläche kommt man zu Fuß oder mit einer Rolle rechtzeitig heraus', () => {
    for (const n of [1, 4]) for (let phase = 1; phase <= (id === 'light_keeper' ? 3 : 2); phase++) {
      const { w, team, b } = enter(id, n, 3 + phase); tough(w.heroes); toPhase(w, b, phase); const known = new Set<number>(); let laid = 0, stuck = 0;
      for (let i = 0; i < 40 * 60; i++) { team.forEach((h, k) => drive(w, h, { seed: k })); b.hp = Math.max(b.hp, b.stats.maxHp * 0.01); w.step(); w.drain(); const now = w.state.zones.filter((z) => z.mem.spec && z.team === 'foes'), fresh = now.filter((z) => !known.has(z.id)); if (!fresh.length) continue; for (const z of fresh) { known.add(z.id); laid++; expect(z.arm, z.look).toBeGreaterThanOrEqual(0.6); }
        for (const h of w.heroes) { const hit = now.filter((z) => shapeHits(z.shape, z.x, z.z, z.rot, h.x, h.z, h.radius)); if (!hit.length) continue; const left = Math.min(...hit.map((z) => z.arm - z.t)), far = Math.max(0, left - 0.25) * 5 + 4; let out = false;
          for (let r = 0.5; r <= far && !out; r += 0.5) for (let k = 0; k < 24 && !out; k++) { const x = h.x + Math.sin(k * 0.2618) * r, z = h.z + Math.cos(k * 0.2618) * r; out = navOf(w).fits(x, z, h.radius) && !now.some((q) => q.arm - q.t < left + 0.6 && shapeHits(q.shape, q.x, q.z, q.rot, x, z, h.radius)); } if (!out) stuck++; } }
      expect(laid, `Phase ${phase}`).toBeGreaterThan(0); expect(stuck, `Phase ${phase} zu ${n}`).toBe(0);
    }
  });
  it('räumt am Ende auf und hält nur JSON-fähigen Zustand', () => { const f = battle(id, 2, 5); expect(f.won).toBe(true); run(f.w, 0.2); expect(f.w.state.zones.filter((z) => z.ownerId === f.b.id)).toHaveLength(0); expect(f.w.state.actors.filter((a) => a.team === 'foes' && !a.dead)).toHaveLength(0); for (const h of f.w.heroes) expect(h.mem.heatRate).toBeUndefined(); const { fx: _fx, ...mem } = f.b.mem; expect(() => JSON.stringify(mem)).not.toThrow(); expect(JSON.stringify(mem)).not.toContain('null,null'); });
  it('gleicher Startwert, gleicher Verlauf', () => { const go = () => { const f = battle(id, 2, 9, { max: 70 }); return JSON.stringify([f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]), f.w.state.run.beam, f.w.state.zones.map((z) => [z.look, z.x, z.z, z.rot])]); }; expect(go()).toBe(go()); });
});

describe('Rat im Kampf', () => {
  const told = (id: Kind, phase: number, sec: number, story: string[], text: RegExp) => { const { w, b, team } = enter(id, 1, 3); tough(w.heroes); team[0]!.setup!.story = story; storyOf(w, team[0]!.id); for (const f of story) storyOf(w, team[0]!.id).add(f); let n = 0; const count = (ev: SimEvent[]) => { n += ev.filter((e) => e.type === 'toast' && text.test(e.text)).length; }; if (phase > 1) toPhase(w, b, phase); else b.stats.maxHp = b.hp = 1e8; each(w, sec, count); return n; };
  it('beim ersten Mal nennt eine Meldung die Kurbel und die Spiegel, je einmal; wer schon gewonnen hat, bekommt sie nicht', () => {
    expect(told('chain_marshal', 1, 25, [], /Kurbel/)).toBe(1); expect(told('chain_marshal', 1, 25, ['links_12'], /Kurbel/)).toBe(0); expect(told('light_keeper', 2, 25, [], /zwei Spiegel/)).toBe(1); expect(told('light_keeper', 2, 25, ['boss_light_keeper'], /zwei Spiegel/)).toBe(0);
  });
});
describe('Kasimir und das Turmlicht', () => {
  const scene = (phase = 1) => { const s = enter('chain_marshal', 1, 2); tough(s.w.heroes); setBeam(s.w, { x: 40, z: -30, a: Math.PI, w: 0 }); toPhase(s.w, s.b, phase); return s; };
  it('die Kurbel füllt das Gefäß, bis es platzt: 5 s verwundbar, danach eine Weile kein Licht', () => {
    const { w, b } = scene(), c = w.addInteractable({ kind: 'crank', x: 33, z: 30, rot: 0, radius: 0.8, state: 0, prompt: 'drehen', hold: 1, roomId: 0, data: { x: 40, z: 35 } }), p = put(w.players[0]!, 33, 31.2); input(w, p.id, { buttons: BTN.interact }); run(w, 1.1); input(w, p.id, {}); expect(c.state).toBe(1);
    let burst = 0, glow = 0; const hp = b.hp; each(w, 9, (ev) => { const z = w.state.zones.find((q) => q.look === 'jar_glow'); if (!burst) glow = Math.max(glow, z?.progress ?? 0); if (ev.some((e) => e.type === 'fx' && e.fx === 'jar_burst')) { burst = w.state.time; return true; } return; });
    expect(burst).toBeGreaterThan(0); expect(glow).toBeGreaterThan(0.9); expect(b.action?.id).toBe('stagger'); expect(b.mem.exposed - w.state.time).toBeCloseTo(POPPED, 0); expect(b.hp).toBeLessThan(hp * 0.96); let lit = false; each(w, DRY - 1, (ev) => { lit ||= ev.some((e) => e.type === 'cast' && (e.ability === 'ka_jar' || e.ability === 'ka_drops')); }); expect(lit).toBe(false);
  });
  it('der gewöhnlich vorbeiziehende Strahl füllt es nicht', () => { const { w, b } = scene(); swayBeam(w, 0, 1.1, 0.14); /* so schnell wie auf der echten Karte im nächsten Raum */ let most = 0; each(w, 60, (ev) => { most = Math.max(most, b.mem.fill ?? 0); expect(ev.some((e) => e.type === 'fx' && e.fx === 'jar_burst')).toBe(false); }); expect(most).toBeGreaterThan(0.1); expect(FILL).toBeGreaterThan(2); });
  it('ab Phase 2 ist das Gefäß zersprungen: fünf Scherben, das Licht blendet ihn', () => { const { w, b } = scene(2); expect(w.state.zones.filter((z) => z.look === 'jar_shard')).toHaveLength(5); expect(w.state.zones.some((z) => z.look === 'jar_glow')).toBe(false); aimBeam(w, b.x, b.z, { hold: 5 }); let blind = false; each(w, 4, () => { blind ||= w.has(b, 'dazzled'); }); expect(blind).toBe(true); });
  it('hinter einem Windstein ist man vor dem kleinen Strahl sicher', () => {
    const { w, b } = scene(), p = w.players[0]!; for (const a of w.heroes) if (a !== p) w.removeActor(a.id); w.addInteractable({ kind: 'wind_stone', x: 40, z: 37, rot: 0, radius: 1.2, state: 0, prompt: '', hold: 0, roomId: 0, data: { r: 1.2 } }); let hits = 0, n = 0; b.stats.moveSpeed = 0;
    each(w, 40, (ev) => { put(b, 40, 30); put(p, 40, 40.5); if (!b.action) { b.mem.next = 1e9; b.cooldowns = {}; b.intent.cast = null; if (w.state.tick % 300 === 0) { b.mem.queue = ['ka_jar']; } } for (const e of ev) { if (e.type === 'cast' && e.ability === 'ka_jar' && e.phase === 'active') n++; if (e.type === 'hit' && e.dstId === p.id && e.element === 'fire') hits++; } }); expect(n).toBeGreaterThan(2); expect(hits).toBe(0);
  });
});

describe('Nesrin und der große Strahl', () => {
  it('Bots, die Standspiegel drehen, blenden sie im Kampf und gewinnen; im Fenster wiegt jeder Treffer etwa doppelt', () => {
    const l = [1, 2, 3, 4, 5, 6].map((s) => battle('light_keeper', 2, s, { use: true })); tell('light_keeper', '2 mit Spiegeln', l); expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(5); expect(l.filter((f) => f.fx.has('keeper_dazzled')).length).toBeGreaterThanOrEqual(3);
    const { w, b, c } = scene(3, 1, 4), p = w.players[0]!, hurt = () => { let v = 0; for (let i = 0; i < 30; i++) v += w.damage(p, b, { amount: 100, flat: true, element: 'spirit', canCrit: false, poise: 0 }); return v; }; run(w, 0.5); const plain = hurt(), hp = b.hp; each(w, 20, (ev) => { for (const i of mirrorsOf({ w, arena: c })) i.rot = angleTo(i.x, i.z, b.x, b.z); return ev.some((e) => e.type === 'fx' && e.fx === 'keeper_dazzled'); }); run(w, 0.1); expect(b.hp).toBeLessThan(hp - b.stats.maxHp * 0.07); expect(hurt() / plain).toBeGreaterThan(1.9);
  });
  const scene = (phase: number, n = 1, seed = 2) => { const s = enter('light_keeper', n, seed); tough(s.w.heroes); toPhase(s.w, s.b, phase); return { ...s, c: s.w.map.arena! }; };
  it('stellt vier Steine und drei Spiegel auf; in Phase 1 bleibt der große Strahl neben der Arena', () => {
    const { w, b, c } = scene(1); expect(stonesOf({ w, arena: c })).toHaveLength(4); expect(mirrorsOf({ w, arena: c })).toHaveLength(3); for (const i of mirrorsOf({ w, arena: c })) { const k = angleDiff(angleTo(i.x, i.z, c.x, c.z), i.rot) / MIRROR_STEP; expect(k).toBeCloseTo(Math.round(k), 5); expect(Math.abs(k)).toBeGreaterThan(1.5); }
    run(w, 2); each(w, 15, () => { for (let k = 0; k < 12; k++) expect(isLit(w, c.x + Math.sin(k) * 15, c.z + Math.cos(k) * 15, 'heroes') && inBeam(w.state.run.beam!, c.x + Math.sin(k) * 15, c.z + Math.cos(k) * 15)).toBe(false); }); expect(b.boss!.phase).toBe(1);
  });
  /** Wartet auf den nächsten Zug und hält den Helden dabei an seinem Platz. */
  const pass = (s: ReturnType<typeof scene>, at: () => { x: number; z: number }, roll = false) => { const { w, b } = s, p = w.players[0]!; let hits = 0, on = false; each(w, 30, (ev) => { const q = at(); if (p.action?.id !== 'dodge') put(p, q.x, q.z); p.stamina = 100; on ||= !!b.mem.pass; if (roll && on && inBeam(w.state.run.beam!, p.x, p.z) && p.action?.id !== 'dodge' && b.mem.pass) startDodge(w, p, angleTo(p.x, p.z, p.x - Math.sign(w.state.run.beam!.w) * 5, p.z)); for (const e of ev) if (e.type === 'fx' && e.fx === 'tower_glare') hits++; return on && !b.mem.pass; }); return hits; };
  it('ein Zug trifft, wer im Licht steht, genau einmal; hinter einem Stein bleibt man heil', () => {
    const s = scene(2), { w, c } = s; for (const a of w.heroes) if (a.kind === 'companion') w.removeActor(a.id); const t = w.state.run.beam!, open = () => { const d = angleTo(t.x, t.z, c.x, c.z); return { x: c.x + Math.sin(d) * 11, z: c.z + Math.cos(d) * 11 }; }, lee = () => { const i = stonesOf({ w, arena: c }).find((q) => q.state !== 2)!, d = angleTo(t.x, t.z, i.x, i.z); return { x: i.x + Math.sin(d) * 2.4, z: i.z + Math.cos(d) * 2.4 }; };
    expect(isShaded(w, open().x, open().z)).toBe(false); expect(pass(s, open)).toBe(1); expect(pass(s, lee)).toBe(0);
  });
  it('Steine zerbrechen beim dritten Zug und kommen versetzt wieder', () => {
    const { w, b, c } = scene(2), l = stonesOf({ w, arena: c }); let passes = 0, was = false, back = 0; const at: number[] = []; each(w, 110, (ev) => { const on = !!b.mem.pass; if (was && !on) { passes++; if (passes < 3) expect(l.every((i) => i.state === 0 && i.data.hits === passes)).toBe(true); if (passes === 3) expect(l.every((i) => i.state === 2 || i.data.hits === 0)).toBe(true); } was = on; for (const e of ev) if (e.type === 'fx' && e.fx === 'stone_rise') { back++; at.push(w.state.time); } return back >= 4; });
    expect(passes).toBeGreaterThanOrEqual(3); expect(back).toBe(4); expect(at[3]! - at[0]!).toBeGreaterThan(8);
  });
  it.each([2, 3])('Regelprobe in Phase %i: Zwei Spiegel auf Nesrin blenden sie 6 s, einer nicht; danach stehen sie anders', (phase) => {
    for (const n of [1, 2]) { const { w, b, c } = scene(phase, 1, 4), l = mirrorsOf({ w, arena: c }); let blind = false; const aim = () => { l.forEach((i, k) => { i.rot = angleTo(i.x, i.z, b.x, b.z) + (k < n ? 0 : 1.5); }); };
      each(w, 30, (ev) => { aim(); return (blind ||= ev.some((e) => e.type === 'fx' && e.fx === 'keeper_dazzled')); }); expect(blind, `${n} Spiegel`).toBe(n === 2); if (!blind) continue; expect(b.action?.id).toBe('stagger'); expect(b.mem.exposed - w.state.time).toBeCloseTo(BLIND, 0); expect(w.has(b, 'vulnerable')).toBe(true); expect(l.some((i) => Math.abs(angleDiff(i.rot, angleTo(i.x, i.z, b.x, b.z))) > 0.4)).toBe(true); if (phase === 3) { run(w, 0.5); expect(isLit(w, c.x + 12, c.z, 'heroes')).toBe(false); run(w, BLIND + 1); expect(isLit(w, c.x + 12, c.z, 'heroes') || isShaded(w, c.x + 12, c.z)).toBe(true); } }
  });
  it('Phase 3: Hell ist es überall, kühl nur in den Schatten der Spiegel, und die wandern langsam', () => {
    const { w, c } = scene(3), p = w.players[0]!, l = () => w.state.zones.filter((z) => z.look === 'mirror_shade'); run(w, 0.5); expect(l()).toHaveLength(3); addHeat(w, p, -100); let fast = 0, last = l().map((z) => [z.x, z.z] as const); each(w, 6, () => { put(p, l()[0]!.x, l()[0]!.z); const now = l().map((z) => [z.x, z.z] as const); now.forEach((q, i) => { fast = Math.max(fast, dist(q[0], q[1], last[i]![0], last[i]![1])); }); last = now; }); expect(heatOf(p)).toBe(0); expect(fast * 20).toBeLessThan(4);
    each(w, 3, () => { const far = [0, 1, 2, 3, 4, 5].map((k) => ({ x: c.x + Math.sin(k) * 15, z: c.z + Math.cos(k) * 15 })).find((q) => l().every((z) => dist(z.x, z.z, q.x, q.z) > SHADE[0] + 1))!; put(p, far.x, far.z); }); expect(heatStageOf(p)).toBeGreaterThanOrEqual(1);
  });
  it.each([true, false])('volles Licht: im Schatten = %s; es tötet nie allein', (safe) => {
    const { w, b } = scene(3), p = w.players[0]!; for (const a of w.heroes) if (a !== p) w.removeActor(a.id); p.stats.maxHp = p.hp = 5000; let done = false, hp = 0; each(w, 45, (ev) => { const l = w.state.zones.filter((z) => z.look === 'mirror_shade'); if (b.action?.id === 'lk_dawn') { const z = l[0]!; if (safe) put(p, z.x + 2.4, z.z); else put(p, w.map.arena!.x, w.map.arena!.z + 15.5); if (b.action.phase === 'windup') { p.hp = 1500; hp = p.hp; } } else p.hp = 5000; return (done ||= ev.some((e) => e.type === 'fx' && e.fx === 'dawn_burst')); });
    expect(done).toBe(true); expect(p.downed).toBe(false); if (safe) expect(p.hp).toBeGreaterThan(hp - 1); else { expect(p.hp).toBeLessThan(hp * 0.5); expect(p.hp).toBeGreaterThan(0); expect(heatStageOf(p)).toBe(5); }
  });
  it('am Ende nimmt sie die Binde ab und bleibt sitzen; der Turm pendelt wieder', () => { const { w, b } = scene(3), p = w.players[0]!; w.clearStatus(b, 'invulnerable'); w.damage(p, b, { amount: 1e12, flat: true, element: 'physical' }); const ev = run(w, 0.1); expect(ev.some((e) => e.type === 'fx' && e.fx === 'blindfold_off')).toBe(true); run(w, 12); expect(w.actor(b.id)).toBe(b); expect(b.fallen).toBe(true); expect(b.deadT).toBeLessThan(1); expect(Math.abs(w.state.run.beam!.w)).toBeGreaterThan(0); expect(heatOf(p) >= 0 && wrapAngle(0) === 0).toBe(true); });
});
