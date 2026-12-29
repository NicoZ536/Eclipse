/** Wüstenkapitel: Auftragsart „Licht fangen“, die Abläufe „Wandernder Schatten“ und „Licht umlenken“, Belohnungen der Abschnitte, Lampen am Start, Kasimirs Kettenglied. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import { CHAPTERS } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { BLOCK, FILL, POUR } from '../src/data/quests/light';
import { sandsArrival } from '../src/data/story/chapters/lightsands';
import { BOSS_FLAG } from '../src/data/story/types';
import { repairItem } from '../src/meta/saving/repair';
import { World } from '../src/sim/World';
import { storyOf } from '../src/sim/world/api';
import { inBeam } from '../src/sim/world/beam';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { markRooms, markThing, questOf } from '../src/sim/world/quests';
import { beatAt, endBeat, startBeat } from '../src/sim/world/quests/beats';
import { run, setupFor, spec } from './helpers';
import { MISSIONS, specOf } from './missions.rules';
import { calm } from './quests.suite';
import { playRun, playWon } from './world.bot';

usePace(true);
const ch = CHAPTERS.lightsands!, LIGHTS = ['sands_mirrors', 'sands_village'];
const at = (id: string, seed = 101) => specOf(MISSIONS.find((m) => m.id === id)!, seed);
const start = (id: string, heroes = 1, seed = 101) => {
  const w = new World(at(id, seed)), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer(setupFor(CLASS_IDS[i]!, { level: 32 }))); run(w, 0.5); return { w, ps, q: questOf(w) };
};
const put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
const heal = (w: World) => { for (const p of w.players) { p.hp = p.stats.maxHp; p.mem.sun = 0; } };
/** Stellt sich neben Spiegel `n`, die Gegner des Raums sind schon fort */
const visit = (w: World, p: Actor, n: number) => { const i = markThing(w, n)!; w.mem.spawned[markRooms(w)[n]!.id] = true; put(p, w.freeSpot(i.x + 1.4, i.z, 0.5)); w.step(); calm(w); return i; };
const aimAt = (w: World, i: { x: number; z: number }, off = 0) => { const b = w.state.run.beam!; b.a = Math.atan2(i.x - b.x, i.z - b.z) + off; };
/** Turmlicht genau auf den Spiegel, `s` Sekunden lang */
const shine = (w: World, i: { x: number; z: number }, s: number, off = 0) => { for (let t = 0; t < s * 60; t++) { aimAt(w, i, off); calm(w); heal(w); w.step(); } };

describe('Licht fangen: Karte', () => {
  it.each(LIGHTS)('%s: drei erreichbare Spiegel, jeder mit eigenem Schutz und einer Kurbel dazu', (id) => {
    for (let seed = 1; seed <= 3; seed++) {
      const s = at(id, seed * 7919), m = generateLevel(s), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), marks = m.interactables.filter((i) => i.kind === 'quest'); expect(marks, `${seed}`).toHaveLength(3);
      for (const mirror of marks) {
        const n = mirror.data.n as number, crank = m.interactables.find((i) => i.roomId === mirror.roomId && (i.kind === 'crank' || (i.kind === 'beat' && i.data.role === 'crank'))), beat = MISSIONS.find((q) => q.id === id)!.text.beats![n];
        if (beat === 'winch' || beat === 'relay' || beat === 'guard') expect(crank, `${seed}.${n}`).toBeTruthy();
        if (beat === 'guard') expect([crank!.data.x, crank!.data.z], `${seed}.${n}`).toEqual([mirror.x, mirror.z]);
        for (const i of [mirror, crank]) if (i) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${seed}.${n} ${i.kind}`).toBe(true);
      }
      expect(JSON.stringify(generateLevel(s).interactables)).toBe(JSON.stringify(m.interactables));
    }
  }, 60000);
  it('an keinem der sechs Spiegel gilt derselbe Ablauf zweimal im selben Auftrag', () => { for (const id of LIGHTS) expect(new Set(MISSIONS.find((m) => m.id === id)!.text.beats).size).toBe(3); });
});

describe('Licht fangen: Regeln', () => {
  it('ein freier Spiegel füllt sich nur, solange das Turmlicht auf ihn fällt', () => {
    const { w, ps, q } = start('sands_village'), i = visit(w, ps[0]!, 0); shine(w, i, 2, 0.9); expect(q.glow).toBe(0);
    shine(w, i, FILL / 2); expect(inBeam(w.state.run.beam!, i.x, i.z)).toBe(true); expect(q.glow).toBeGreaterThan(0.4); expect(q.glow).toBeLessThan(0.65);
    shine(w, i, FILL / 2 + 1); expect(q.done).toBe(1); expect(q.marks[0]!.done).toBe(true); expect(q.complete).toBeFalsy(); w.step(); expect(q.glow).toBeUndefined();
  });
  it('steht ein Gegner davor, kommt kein Licht an; ist der Spiegel voll, vergehen die Gegner im Raum', () => {
    const { w, ps, q } = start('sands_village'), i = visit(w, ps[0]!, 0), foe = w.spawnEnemy('dune_walker', i.x + BLOCK - 0.6, i.z, { roomId: i.roomId } as never)!;
    const hold = (s: number, x: number) => { for (let t = 0; t < s * 60 && !q.done; t++) { aimAt(w, i); w.state.actors = w.state.actors.filter((a) => a.team === 'heroes' || a === foe); put(foe, { x, z: i.z }); foe.hp = foe.stats.maxHp; heal(w); w.step(); } };
    hold(2, i.x + BLOCK - 0.6); expect(q.glow).toBe(0); hold(FILL + 1, i.x + 5); expect(q.done).toBe(1); run(w, 0.5); expect(w.state.actors.some((a) => a.id === foe.id && !a.dead)).toBe(false);
  });
  it('wer weggeht, findet den Spiegel so voll vor, wie er war', () => {
    const { w, ps, q } = start('sands_village'); shine(w, visit(w, ps[0]!, 0), FILL / 2); const had = q.glow!; put(ps[0]!, w.map.spawn); run(w, 2); expect(q.glow).toBeUndefined(); visit(w, ps[0]!, 0); w.step(); expect(q.glow).toBeGreaterThanOrEqual(had - 0.02);
  });
  it('mit Ablauf kommt das Licht erst, wenn der Schutz überwunden ist, dann aber von selbst', () => {
    const { w, ps, q } = start('sands_mirrors'), i = visit(w, ps[0]!, 1); expect(beatAt(w, 1)!.phase).toBe('run'); expect(q.done).toBe(0); expect(q.glow ?? 0).toBeLessThan(0.05);
    endBeat(w, beatAt(w, 1)!); for (let t = 0; t < (POUR + 1.5) * 60 && !q.done; t++) { calm(w); heal(w); w.step(); } expect(q.marks[1]!.done).toBe(true); expect(i.kind).toBe('quest');
  });
  it('Umzug: volle Spiegel und der angefangene kommen mit, eine erfundene Angabe schließt nichts ab', () => {
    const { w, ps } = start('sands_village'); shine(w, visit(w, ps[0]!, 0), FILL / 2); w.state.run.discovered = w.map.rooms.map((r) => r.id); calm(w);
    const move = (change: (h: ReturnType<typeof giveHandover>) => void = () => {}) => {
      const h = giveHandover(w, ps[0]!.id); change(h); const got = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...h })))!;
      const n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(ps[0]!.setup!)); takeHandover(n, b, got, { repair: repairItem, known: new Set<string>() }); return { n, b };
    };
    const { n, b } = move(); expect(n.mem.catch.full[0]).toBeCloseTo(0.5, 1); visit(n, b, 0); n.step(); expect(questOf(n).glow).toBeGreaterThan(0.4);
    for (const note of [1e9, 299, -5, NaN, 99]) { const { n: m } = move((h) => { (h.run.quest as { note?: unknown }).note = note; }); expect(questOf(m).done, String(note)).toBe(0); for (const f of m.mem.catch?.full ?? []) { expect(f, String(note)).toBeLessThanOrEqual(0.8); expect(f, String(note)).toBeGreaterThanOrEqual(0); } }
    shine(w, visit(w, ps[0]!, 0), FILL); expect(questOf(w).done).toBe(1); calm(w); expect(questOf(move().n).marks.map((k) => k.done)).toEqual([true, false, false]);
  });
});

describe('Wandernder Schatten', () => {
  const begin = (heroes = 1) => { const { w, ps } = start('sands_trail', heroes), b = beatAt(w, 1)!; put(ps[0]!, w.freeSpot(b.room.x, b.room.z, 0.5)); startBeat(w, b); w.step(); return { w, ps, b, shades: () => w.state.zones.filter((z) => z.tags.includes('shade') && z.look === 'mirror_shade') }; };
  it('der Schatten wandert, und nur in ihm bleibt es kühl', () => {
    const { w, ps, b, shades } = begin(), from = shades().map((z) => [z.x, z.z]); expect(from).toHaveLength(2);
    const stay = (s: number, spot: () => { x: number; z: number }) => { ps[0]!.mem.sun = 0; for (let t = 0; t < s * 60; t++) { calm(w); ps[0]!.hp = ps[0]!.stats.maxHp; put(ps[0]!, spot()); w.step(); } return (ps[0]!.mem.sun as number) ?? 0; };
    const cool = stay(4, () => shades()[0]!); expect(cool).toBeLessThan(5); shades().forEach((z, i) => expect(Math.hypot(z.x - from[i]![0]!, z.z - from[i]![1]!)).toBeGreaterThan(1));
    const far = () => { const l = shades(); for (let k = 0; k < 16; k++) { const p = { x: b.room.x + Math.sin(k) * 4, z: b.room.z + Math.cos(k) * 4 }; if (l.every((z) => Math.hypot(z.x - p.x, z.z - p.z) > 4)) return p; } return b.room; }; expect(stay(4, far)).toBeGreaterThan(cool + 5);
  });
  it('zu dritt gibt es mehr Schatten, und am Ende räumt der Ablauf alles weg', () => {
    const { w, ps, b, shades } = begin(3); expect(shades()).toHaveLength(3); expect(ps).toHaveLength(3); for (let t = 0; t < 60 * 60 && b.phase !== 'done'; t++) { for (const a of [...w.state.actors]) if (a.team === 'foes') w.removeActor(a.id); heal(w); w.step(); } expect(b.phase).toBe('done'); w.step(); expect(shades()).toHaveLength(0); expect(w.state.zones.some((z) => z.look === 'open_lens')).toBe(false); expect(ps.every((p) => p.mem.bright === undefined)).toBe(true);
  });
});

describe('Licht umlenken', () => {
  it.each(['sands_mirrors', 'sands_chains'])('%s: zwei Spiegel, die man richtig drehen kann, führen das Licht zum Ziel', (id) => {
    for (let seed = 1; seed <= 4; seed++) {
      const m = generateLevel(at(id, seed * 311)), n = MISSIONS.find((q) => q.id === id)!.text.beats!.indexOf('relay'), l = m.interactables.filter((i) => i.kind === 'stand_mirror' && i.data.relay === n), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z); expect(l, `${seed}`).toHaveLength(2);
      for (const i of l) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${seed}`).toBe(true); expect(m.interactables.some((i) => i.kind === 'crank' && i.roomId === l[0]!.roomId && i.data.x === l[0]!.x), `${seed}`).toBe(true);
    }
  }, 60000);
});

describe('Licht fangen: gespielt', () => {
  const quest = (id: string) => at(id).quest, play = (id: string, o: object) => playRun({ region: 'lightsands', seed: 101, level: 32, maxMin: 20, quest: quest(id), ...o } as never);
  it.each(LIGHTS.flatMap((id, k) => [[id, CLASS_IDS[k]!], [id, CLASS_IDS[k + 2]!]] as [string, ClassId][]))('%s allein mit %s', (id, cls) => { const r = play(id, { cls, boost: 1.2, companion: cls === 'guardian' ? 'c_healer' : 'c_guardian' }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3); }, 90000);
  it.each([[2, false], [3, true], [4, false]] as const)('zu %i, einer geht: %s', (n, leaves) => {
    let gone = false; const r = playWon({ region: 'lightsands', seed: 101, level: 32, maxMin: 20, quest: quest('sands_mirrors'), party: CLASS_IDS.slice(0, n), watch: (w: World) => { const p = w.players[2]; if (leaves && p && !gone && w.state.time > 90) { gone = true; w.playerLeft(p.id); } } }, () => { gone = false; }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(gone).toBe(leaves);
  }, 120000);
  it('verläuft bei gleichem Start gleich', () => { const one = () => { const r = play('sands_village', { cls: 'shade', seed: 303 }), p = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, p.x, p.z, p.hp, r.w.state.tick]); }; expect(one()).toBe(one()); }, 120000);
});

describe('Belohnungen der Abschnitte', () => {
  const STEPS = ch.stages.map((s) => `done_${s.story.id}`), KEYS = ['heatRate', 'perkHold', 'glare', 'coolRate'];
  const enter = (region: 'lightsands' | 'woods', story: string[]) => { const w = new World(region === 'woods' ? spec('woods', 101) : at('sands_trail')), a = w.addPlayer(setupFor('guardian', { story })), b = w.addPlayer(setupFor('shade')), had = [a.potions, b.potions]; run(w, 0.5); return { w, a, b, had }; };
  const lamps = (w: World) => w.state.interactables.filter((i) => i.kind === 'beat' && i.data.role === 'road');
  it('jeder Abschnitt hat eine, und sie wirkt nur bei dem, der sie hat', () => {
    expect(ch.stages.every((s) => s.perk?.name && s.perk.text && s.perk.icon)).toBe(true); const { a, b, had } = enter('lightsands', STEPS); expect(a.potions).toBe(had[0]! + 1); expect(b.potions).toBe(had[1]);
    for (const k of KEYS) { expect(a.mem[k], k).toBeTypeOf('number'); expect(b.mem[k], k).toBeUndefined(); }
  });
  it('außerhalb der Wüste wirkt keine', () => { const { w, a, had } = enter('woods', STEPS); expect(a.potions).toBe(had[0]); for (const k of KEYS) expect(a.mem[k], k).toBeUndefined(); expect(lamps(w)).toEqual([]); });
  it('Dazukommen gibt den Trank nicht noch einmal', () => { const { w, a } = enter('lightsands', STEPS), had = a.potions; w.addPlayer(setupFor('arcanist')); run(w, 1); expect(a.potions).toBe(had); });
  it('am Start brennt für jeden geschafften Abschnitt eine Lampe, und wer weiter ist, bringt seine mit', () => {
    expect(lamps(enter('lightsands', []).w)).toHaveLength(0); const { w } = enter('lightsands', STEPS.slice(0, 2)); expect(lamps(w)).toHaveLength(2); w.addPlayer(setupFor('arcanist', { story: [...STEPS, BOSS_FLAG.keeper] })); run(w, 0.5); expect(lamps(w)).toHaveLength(6);
    const room = w.map.rooms.find((r) => r.type === 'start')!; for (const i of lamps(w)) expect(Math.hypot(i.x - room.x, i.z - room.z)).toBeLessThan(room.r); expect(new Set(lamps(w).map((i) => `${i.x.toFixed(1)} ${i.z.toFixed(1)}`)).size).toBe(6);
  });
});

describe('Ankunft', () => {
  it('jeder Auftrag beginnt mit seinem eigenen Satz, auch wer das Gebiet schon kennt, und keiner kommt zweimal', () => {
    const said = new Set<string>(), known = ['been_lightsands', 'been_woods', 'been_sanctum'], hear = (id: string, story: string[]) => { const w = new World(at(id)); w.addPlayer(setupFor('guardian', { story })); const out: string[] = []; for (let i = 0; i < 90; i++) { w.step(); for (const e of w.drain()) if (e.type === 'bark') out.push(e.text); } return out; };
    for (const m of MISSIONS.filter((q) => q.chapter === 'lightsands')) { const own = sandsArrival[m.id]!.text; expect(hear(m.id, known), m.id).toContain(own); said.add(own); expect(hear(m.id, [...known, `been_${m.id}`]), m.id).not.toContain(own); }
    expect(said.size).toBe(16);
  }, 60000);
});

describe('Nesrins Geschichte', () => {
  it.each([1, 3])('zu %i: Sie sitzt sichtbar vor den Helden, frei von Truhe und Portal, und bleibt bis zur Heimkehr', (n) => {
    for (let seed = 1; seed <= 4; seed++) {
      const { w, ps } = start('sands_nesrin', n, seed * 53), room = w.map.rooms.find((r) => r.type === 'boss')!; ps.forEach((p, k) => put(p, w.freeSpot(room.x + k * 1.2, room.z + 5, 0.5))); for (let t = 0; t < 600 && !w.state.run.bossId; t++) { heal(w); w.step(); }
      const boss = w.actor(w.state.run.bossId)!; ps.forEach((p, k) => put(p, w.freeSpot(boss.x + k, boss.z + 0.8, 0.5))); w.damage(null, boss, { amount: 1e12, flat: true, element: 'physical' }); for (let t = 0; t < 400 && !boss.dead; t++) { w.damage(null, boss, { amount: 1e12, flat: true, element: 'physical' }); w.step(); }
      let told = false; for (let t = 0; t < 60 * 20; t++) { w.step(); if (w.drain().some((e) => e.type === 'dialog' && e.dialog.speaker === 'Nesrin') && !told) { told = true; const at = `${n}.${seed}`;
        expect(w.actor(boss.id), at).toBe(boss); const lead = ps[0]!, dx = boss.x - lead.x, dz = boss.z - lead.z; expect(Math.hypot(dx, dz), at).toBeLessThan(5); expect(dx + dz, `${at}: im Bild oberhalb`).toBeLessThan(0); for (const p of ps) expect(Math.hypot(boss.x - p.x, boss.z - p.z), at).toBeGreaterThan(1.8);
        for (const i of w.state.interactables) if (i.kind === 'chest' || i.kind === 'exit_portal') expect(Math.hypot(boss.x - i.x, boss.z - i.z), `${at} ${i.kind}`).toBeGreaterThan(2.5); } }
      expect(told, `${n}.${seed}`).toBe(true); expect(w.actor(boss.id), 'bleibt sitzen').toBe(boss);
    }
  }, 60000);
});

describe('Kasimir im Kapitel', () => {
  it('erst zwei Wachposten, dann sein Lager; danach gehört das zwölfte Glied allen, die dabei waren', () => {
    const r = playRun({ region: 'lightsands', seed: 101, party: ['guardian', 'shade'], level: 32, boost: 1.2, maxMin: 25, quest: at('sands_marshal').quest }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(questOf(r.w).done).toBe(3);
    expect(r.w.players.map((p) => storyOf(r.w, p.id).has('links_12'))).toEqual([true, true]);
  }, 180000);
});
