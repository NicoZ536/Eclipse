/** Auftragsart „Licht fangen“ (nur Wüste) und die Belohnungen des Wüstenkapitels. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { BLOCK, FILL } from '../src/data/quests/light';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { inBeam } from '../src/sim/world/beam';
import { storyOf } from '../src/sim/world/api';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { markThing, questOf } from '../src/sim/world/quests';
import { run, setupFor, spec } from './helpers';
import { kindSpec } from './quests.kinds';
import { calm } from './quests.suite';
import { playRun } from './world.bot';

usePace(true);
const ch = CHAPTERS.lightsands!, LIGHTS = questsOf(ch).filter((q) => q.kind === 'light'), SITES = [...new Set(LIGHTS.flatMap((q) => q.sites))];
const at = (site: string, seed = 101) => ({ ...spec('lightsands', seed), quest: kindSpec('light', 'lightsands', site, { id: LIGHTS.find((q) => q.sites.includes(site))!.id }) });
const start = (site = 'l_rand', heroes = 1, seed = 101) => { const w = new World(at(site, seed)), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer(setupFor(CLASS_IDS[i]!, { level: 32 }))); run(w, 0.5); return { w, ps, q: questOf(w) }; };
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
/** stellt sich zum Spiegel, ohne Gegner im Raum */
const visit = (w: World, p: Actor, n: number) => { const i = markThing(w, n)!; w.mem.spawned[w.map.rooms.find((r) => r.tags.includes(`mark:${n}`))!.id] = true; put(p, w.freeSpot(i.x + 1.4, i.z, 0.5)); w.step(); calm(w); return i; };
/** Turmlicht genau auf den Spiegel, bis er voll ist oder die Zeit um ist */
const shine = (w: World, i: { x: number; z: number }, s: number) => { const b = w.state.run.beam!; for (let t = 0; t < s * 60; t++) { b.a = Math.atan2(i.x - b.x, i.z - b.z); calm(w); for (const p of w.players) p.hp = p.stats.maxHp; w.step(); } };

describe('Licht fangen: Karte', () => {
  it.each(SITES)('%s: drei Spiegel, jeder mit einer Kurbel, die genau auf ihn leuchtet', (site) => {
    for (let seed = 1; seed <= 4; seed++) {
      const s = at(site, seed * 7919), m = generateLevel(s), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), rooms = m.rooms.filter((r) => r.tags.some((t) => t.startsWith('mark:'))); expect(rooms, `${seed}`).toHaveLength(3);
      for (const r of rooms) {
        const mirror = m.interactables.find((i) => i.kind === 'quest' && i.roomId === r.id)!, crank = m.interactables.find((i) => i.kind === 'crank' && i.roomId === r.id)!; expect(mirror, `${seed} ${r.name}`).toBeTruthy(); expect(crank, `${seed} ${r.name}`).toBeTruthy();
        expect([crank.data.x, crank.data.z], `${seed} ${r.name}`).toEqual([mirror.x, mirror.z]); for (const i of [mirror, crank]) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${seed} ${r.name} ${i.kind}`).toBe(true);
      }
      expect(m.rooms.some((r) => r.type === 'boss')).toBe(false); if (seed === 1) expect(JSON.stringify(generateLevel(s).interactables)).toBe(JSON.stringify(m.interactables));
    }
  });
});

describe('Licht fangen: Regeln', () => {
  it('ein Spiegel füllt sich nur, solange das Turmlicht auf ihn fällt', () => {
    const { w, ps, q } = start(), i = visit(w, ps[0]!, 0); const b = w.state.run.beam!; for (let t = 0; t < 120; t++) { b.a = Math.atan2(i.x - b.x, i.z - b.z) + 0.9; calm(w); w.step(); } expect(q.glow).toBe(0); shine(w, i, FILL / 2); expect(inBeam(b, i.x, i.z)).toBe(true); expect(q.glow).toBeGreaterThan(0.4); expect(q.glow).toBeLessThan(0.6);
    shine(w, i, FILL / 2 + 1); expect(q.done).toBe(1); expect(q.marks[0]!.done).toBe(true); expect(q.complete).toBeFalsy(); w.step(); expect(q.glow).toBeUndefined();
  });
  it('steht ein Gegner davor, kommt kein Licht an; ist der Spiegel voll, vergehen die Gegner im Raum', () => {
    const { w, ps, q } = start(), i = visit(w, ps[0]!, 0), b = w.state.run.beam!, foe = w.spawnEnemy('dune_walker', i.x + BLOCK - 0.6, i.z, { roomId: i.roomId } as never)!; const hold = (s: number) => { for (let t = 0; t < s * 60; t++) { b.a = Math.atan2(i.x - b.x, i.z - b.z); put(foe, { x: i.x + BLOCK - 0.6, z: i.z }); foe.hp = foe.stats.maxHp; ps[0]!.hp = ps[0]!.stats.maxHp; w.step(); } };
    hold(2); expect(q.glow).toBe(0); put(foe, w.freeSpot(i.x + 6, i.z, 0.5)); for (let t = 0; t < (FILL + 1) * 60 && !q.done; t++) { b.a = Math.atan2(i.x - b.x, i.z - b.z); put(foe, { x: i.x + 5, z: i.z }); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes' || a === foe); foe.hp = foe.stats.maxHp; ps[0]!.hp = ps[0]!.stats.maxHp; w.step(); }
    expect(q.done).toBe(1); run(w, 0.5); expect(w.state.actors.some((a) => a.id === foe.id && !a.dead)).toBe(false);
  });
  it('wer weggeht, findet den Spiegel so voll vor, wie er war', () => {
    const { w, ps, q } = start(), i = visit(w, ps[0]!, 1); shine(w, i, FILL / 2); const had = q.glow!; put(ps[0]!, w.map.spawn); run(w, 2); expect(q.glow).toBeUndefined(); visit(w, ps[0]!, 1); w.step(); expect(q.glow).toBeGreaterThanOrEqual(had - 0.02);
  });
  it('Umzug: volle Spiegel und der angefangene kommen mit, eine erfundene Angabe schließt nichts ab', () => {
    const { w, ps } = start(); shine(w, visit(w, ps[0]!, 0), FILL + 1); shine(w, visit(w, ps[0]!, 2), FILL / 2); w.state.run.discovered = w.map.rooms.map((r) => r.id); expect(questOf(w).done).toBe(1); calm(w);
    const move = (change: (h: ReturnType<typeof giveHandover>) => void = () => {}) => { const h = giveHandover(w, ps[0]!.id); change(h); const got = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...h })))!, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(ps[0]!.setup!)); takeHandover(n, b, got, { repair: repairItem, known: new Set<string>() }); return { n, b }; };
    const { n, b } = move(); expect(questOf(n).marks.map((m) => m.done)).toEqual([true, false, false]); expect(n.mem.catch.full[2]).toBeCloseTo(0.5, 1); visit(n, b, 2); n.step(); expect(questOf(n).glow).toBeGreaterThan(0.4);
    for (const note of [1e9, 299, -5, NaN, 99]) { const { n: m } = move((h) => { (h.run.quest as { note?: unknown }).note = note; }); expect(questOf(m).done, String(note)).toBe(1); for (const f of m.mem.catch?.full ?? []) { expect(f, String(note)).toBeLessThanOrEqual(0.8); expect(f, String(note)).toBeGreaterThanOrEqual(0); } }
  });
});

describe('Licht fangen: gespielt', () => {
  it('allein mit jeder Klasse ohne Sackgasse', () => { let won = 0; for (const [i, cls] of CLASS_IDS.entries()) { const site = SITES[i % SITES.length]!, r = playRun({ region: 'lightsands', seed: 101, cls, level: 31, maxMin: 20, quest: at(site).quest }); expect(r.stuck, `${site} ${cls}`).toBe(''); expect(['victory', 'failed']).toContain(r.phase); if (r.phase === 'victory') { won++; expect(questOf(r.w).done).toBe(3); } } expect(won).toBeGreaterThanOrEqual(2); }, 180000);
  it('zu zweit bis zu viert, auch wenn einer geht', () => {
    for (const party of [['guardian', 'arcanist'], ['guardian', 'shade', 'soulcaller'], [...CLASS_IDS]] as ClassId[][]) { let gone = false; const r = playRun({ region: 'lightsands', seed: 101, party, level: 31, maxMin: 20, quest: at('l_stadt').quest, watch: (w) => { const p = w.players[2]; if (p && !gone && party.length === 3 && w.state.time > 90) { gone = true; w.playerLeft(p.id); } } }); expect(r.stuck, String(party.length)).toBe(''); expect(r.phase, String(party.length)).toBe('victory'); }
  }, 240000);
  it('verläuft bei gleichem Start gleich', () => { const one = () => { const r = playRun({ region: 'lightsands', seed: 303, cls: 'shade', level: 31, maxMin: 20, quest: at('l_kueste').quest }), p = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, p.x, p.z, p.hp, r.w.state.tick]); }; expect(one()).toBe(one()); }, 180000);
});

describe('Belohnungen der Abschnitte', () => {
  const STEPS = ch.stages.map((s) => `done_${s.story.id}`), mem = (region: 'lightsands' | 'woods', story: string[]) => { const w = new World(spec(region, 101)), a = w.addPlayer(setupFor('guardian', { story })), b = w.addPlayer(setupFor('shade')); const had = [a.potions, b.potions]; run(w, 0.5); return { w, a, b, had }; };
  it('jeder Abschnitt hat eine, und sie wirkt nur bei dem, der sie hat', () => {
    expect(ch.stages.every((s) => s.perk?.name && s.perk.text && s.perk.icon)).toBe(true); const { a, b, had } = mem('lightsands', STEPS); expect(a.potions).toBe(had[0]! + 1); expect(b.potions).toBe(had[1]);
    for (const k of ['heatRate', 'perkHold', 'glare', 'coolRate']) { expect(a.mem[k], k).toBeTypeOf('number'); expect(b.mem[k], k).toBeUndefined(); }
  });
  it('außerhalb der Wüste wirkt keine', () => { const { a, had } = mem('woods', STEPS); expect(a.potions).toBe(had[0]); for (const k of ['heatRate', 'perkHold', 'glare', 'coolRate']) expect(a.mem[k], k).toBeUndefined(); });
  it('Neuladen gibt den Trank nicht noch einmal', () => { const { w, a } = mem('lightsands', STEPS), had = a.potions; w.addPlayer(setupFor('arcanist')); run(w, 1); expect(a.potions).toBe(had); });
});

describe('Kasimir im Kapitel', () => {
  const quest = kindSpec('hunt', 'lightsands', 'l_stadt', { id: 'sands_marshal', step: 'story', foe: 'chain_marshal' });
  it('erst zwei Wachposten, dann sein Lager; danach gehört das zwölfte Glied allen, die dabei waren', () => {
    const r = playRun({ region: 'lightsands', seed: 101, party: ['guardian', 'shade'], level: 32, boost: 1.2, maxMin: 25, quest }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3); expect(r.w.players.map((p) => storyOf(r.w, p.id).has('links_12'))).toEqual([true, true]);
  }, 180000);
});
