/** Kapitel Land im Morgen: die beiden eigenen Abläufe, der Rastplatz am Start, die Schlussszene bei Albrecht und dass niemand doppelt auf der Karte steht. Aufbau und Belohnungen: tests/stages.morningchapter.test.ts */
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import '../src/data/quests/moments';
import { CLASS_IDS } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { doneFlag } from '../src/data/chapters';
import { placesIn } from '../src/data/quests/beats/daybreak';
import { MORNING_TRUTH } from '../src/data/story/morning';
import { figureModel } from '../src/render/figures';
import { World } from '../src/sim/World';
import { setCover } from '../src/sim/world/light';
import { beatAt, startBeat, type Beat } from '../src/sim/world/quests/beats';
import { speakerGlyph } from '../src/ui/panels/dialog';
import { GLYPHS } from '../src/ui/icons/glyphs';
import { setupFor } from './helpers';
import { MISSIONS, specOf } from './missions.rules';

const STEPS = ['trail', 'looms', 'witness', 'bell', 'lantern'], mission = (id: string) => MISSIONS.find((m) => m.id === id)!, put = (a: Actor, p: { x: number; z: number }) => { a.x = a.px = p.x; a.z = a.pz = p.z; };
const beat = (id: string, kind: string) => { const w = new World(specOf(mission(id), 101)), p = w.addPlayer(setupFor('guardian', { level: 33 })); w.step(); const b = [0, 1, 2].map((n) => beatAt(w, n)).find((o) => o?.id === kind) as Beat; expect(b, `${id} ${kind}`).toBeTruthy(); put(p, w.freeSpot(b.room.x, b.room.z, 0.6)); startBeat(w, b); w.step(); return { w, p, b }; };
const run = (w: World, sec: number, each: () => void = () => {}, until: () => boolean = () => false) => { for (let i = 0; i < sec * 60 && !until(); i++) { each(); w.step(); } };

describe('Hell machen', () => {
  it('der Ablauf endet erst, wenn alle Plätze zugleich offen waren; dann sinken die Verlorenen zusammen', () => {
    const { w, p, b } = beat('morning_trail', 'daybreak'), l = placesIn(w, b), safe = () => { p.hp = p.stats.maxHp; for (const a of w.state.actors) if (a.team === 'foes') a.stats.power = 0; }; expect(l.length).toBeGreaterThanOrEqual(3); run(w, 3, safe); expect(w.state.run.objective).toMatch(new RegExp(`\\(0/${l.length}\\)`));
    for (const a of w.state.actors) if (a.team === 'foes') w.damage(null, a, { amount: 1e9, flat: true, element: 'physical' }); for (const i of l.slice(1)) setCover(w, i, true); run(w, 1, safe); expect(b.phase, 'einer fehlt').toBe('run'); const e = w.spawnEnemy('lost', b.room.x + 3, b.room.z, { level: 33, roomId: b.room.id }); e.mem.alert = true; e.stats.maxHp = e.hp = 1e6; for (const i of l) setCover(w, i, true); w.step(); expect(b.mem.day).toBe(true); expect(e.hp / e.stats.maxHp).toBeLessThan(0.75); expect(w.has(e, 'stun')).toBe(true);
    run(w, 40, () => { safe(); for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) w.damage(p, a, { amount: 1e9, flat: true, element: 'physical' }); }, () => b.phase === 'done'); expect(b.phase).toBe('done');
  });
  it('ein Tuchträger hängt einen hellen Platz wieder zu; wer ihn trifft, unterbricht ihn', () => {
    const hang = (hit: boolean) => { const { w, p, b } = beat('morning_trail', 'daybreak'), i = placesIn(w, b)[0]!; setCover(w, i, true); put(p, w.freeSpot(b.room.x, b.room.z, 0.6)); let seen = false; run(w, 22, () => { p.hp = p.stats.maxHp; for (const a of [...w.state.actors]) if (a.kind === 'companion' || (a.team === 'foes' && a.mem.brain !== 'beat_draper')) { a.stats.power = 0; put(a, w.freeSpot(b.room.x, b.room.z - 4, 0.5)); } else if (a.mem.brain === 'beat_draper') { seen = true; a.stats.maxHp = 1e6; if (hit && (a.mem.hang ?? 0) > 1) a.hp -= 10; else if (!hit) a.hp = 1e6; } }, () => i.state === 0); expect(seen).toBe(true); return i.state; };
    expect(hang(false)).toBe(0); expect(hang(true)).toBe(1);
  }, 60_000);
});
describe('Zur Ruhe bringen', () => {
  const fall = (lit: boolean) => { const { w, p, b } = beat('morning_looms', 'lull'), i = placesIn(w, b)[0]!; for (const a of [...w.state.actors]) if (a.team === 'foes') w.removeActor(a.id); setCover(w, i, true); const at = lit ? i : w.freeSpot(b.room.x * 2 - i.x, b.room.z * 2 - i.z, 0.5), e = w.spawnEnemy('lost', at.x, at.z, { level: 33, roomId: b.room.id }); e.mem.alert = true; w.mem.fights = [{ kind: 'ambush', waves: [[]], roomId: b.room.id, wave: 1, ids: [e.id], active: true, locked: false, t: 0, quiet: 0, done: false, waiting: [] }]; w.damage(p, e, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.2); return { w, p, b }; };
  it('wer im Schatten fällt, steht einmal wieder auf; wer im Licht fällt, bleibt liegen', () => {
    const up = (w: World) => w.state.actors.filter((a) => a.team === 'foes' && !a.dead); expect(up(fall(true).w)).toHaveLength(0); const { w, p, b } = fall(false), l = up(w); expect(l).toHaveLength(1); expect(l[0]!.hp).toBeLessThan(l[0]!.stats.maxHp * 0.5); run(w, 3.2, () => { p.hp = p.stats.maxHp; }); expect(l[0]!.mem.alert).toBe(true); w.clearStatus(l[0]!, 'invulnerable'); w.damage(p, l[0]!, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.3); expect(up(w), 'kein drittes Mal').toHaveLength(0); expect(b.mem.up).toBe(1);
  });
});
describe('Rastplatz am Start', () => {
  const see = (id: string, n: number, over = false) => { const w = new World(specOf(mission(id), 101)); w.addPlayer({ ...setupFor(), story: [...STEPS.slice(0, n).map((s) => doneFlag(`morning_${s}`)), ...(over ? ['boss_house_steward'] : [])] }); for (let i = 0; i < 5; i++) w.step(); return { w, things: w.state.interactables.filter((i) => i.data.role === 'camp').length, folk: w.state.interactables.filter((i) => i.kind === 'npc' && dist(i.x, i.z, w.map.spawn.x, w.map.spawn.z) < 12).map((i) => i.data.npc as string) }; };
  it('mit jedem Abschnitt kommt etwas dazu, und die Sonne steht beim Aufbruch höher', () => { let sun = -1; for (let n = 0; n <= 5; n++) { const s = see('morning_names', n); expect(s.things, `${n}`).toBe(n); expect(s.w.state.run.sun).toBeGreaterThan(sun); sun = s.w.state.run.sun!; } expect(see('morning_names', 5).folk).toHaveLength(6); expect(see('morning_names', 5, true).folk).toHaveLength(0); });
  it('niemand steht zweimal auf derselben Karte', () => { for (const m of MISSIONS.filter((o) => o.chapter === 'morningland' && o.site.region === 'morningland')) { const l = see(m.id, 5).w.state.interactables.filter((i) => i.kind === 'npc' && !/^woodcutter/.test(i.data.npc as string)).map((i) => i.data.npc); expect(new Set(l).size, `${m.id}: ${l}`).toBe(l.length); } });
});
describe('Albrecht in der Sonne', () => {
  const FOUR = ['albrecht', 'berta', 'frost_nurse', 'snow_warden'];
  it.each([1, 2, 4])('%i Helden: Alle vier stehen beim Gespräch da, frei von Truhe und Portal, jeder einmal', (n) => {
    for (const seed of [3, 8, 21]) {
      const w = new World(specOf(mission('morning_albrecht'), seed)), hs = CLASS_IDS.slice(0, n).map((c) => w.addPlayer({ ...setupFor(c), story: STEPS.map((s) => doneFlag(`morning_${s}`)) })), c = w.map.arena!, talk = new Set<number>();
      hs.forEach((h, k) => { h.stats.maxHp = h.hp = 1e8; put(h, w.freeSpot(c.x + Math.sin(k * 1.6 + seed) * (3 + k * 3), c.z + Math.cos(k * 1.6 + seed) * (3 + k * 3), h.radius)); }); w.mem.keysLeft = 0;
      const step = (sec: number, until: () => boolean = () => false) => { for (let i = 0; i < sec * 60 && !until(); i++) { for (const h of hs) h.hp = h.stats.maxHp; w.step(); for (const e of w.drain()) if (e.type === 'dialog' && e.dialog.title === MORNING_TRUTH.title) talk.add(e.playerId); } };
      step(12, () => !!w.actor(w.state.run.bossId ?? 0)?.boss); const boss = w.actor(w.state.run.bossId ?? 0)!; expect(boss, `Startwert ${seed}`).toBeTruthy(); step(8); for (let i = 0; i < 60 && !boss.dead; i++) { boss.statuses = []; w.damage(hs[0]!, boss, { amount: 1e9, flat: true, element: 'physical' }); step(1, () => boss.dead); } expect(boss.dead).toBe(true);
      step(10, () => talk.size === n); expect(talk.size, `Startwert ${seed}`).toBe(n); step(1); const l = w.state.interactables.filter((i) => i.kind === 'npc' && FOUR.includes(i.data.npc as string)); expect(l.map((i) => i.data.npc).sort()).toEqual(FOUR);
      const solid = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal'); expect(solid.length).toBeGreaterThan(1); for (const i of l) { const at = `${seed} ${i.data.npc}`; expect(dist(i.x, i.z, hs[0]!.x, hs[0]!.z), at).toBeLessThan(5); for (const h of hs) expect(dist(i.x, i.z, h.x, h.z), at).toBeLessThan(9); for (const q of solid) expect(dist(i.x, i.z, q.x, q.z), `${at} ${q.kind}`).toBeGreaterThan(1.5); for (const o of l) if (o !== i) expect(dist(i.x, i.z, o.x, o.z), at).toBeGreaterThan(1.2); }
    }
  }, 120_000);
  it('auch wer am Rand des Saals gewinnt, hat beim Gespräch das Portal nicht vor der Nase', () => {
    for (let k = 0; k < 8; k++) {
      const w = new World(specOf(mission('morning_albrecht'), 11 + k)), h = w.addPlayer(setupFor('guardian')), c = w.map.arena!; h.stats.maxHp = h.hp = 1e8; put(h, w.freeSpot(c.x + 3, c.z, h.radius)); w.mem.keysLeft = 0; const step = (sec: number, until: () => boolean) => { for (let i = 0; i < sec * 60 && !until(); i++) { h.hp = h.stats.maxHp; w.step(); } };
      step(12, () => !!w.actor(w.state.run.bossId ?? 0)?.boss); const boss = w.actor(w.state.run.bossId ?? 0)!; step(8, () => false); for (let i = 0; i < 60 && !boss.dead; i++) { boss.statuses = []; w.damage(h, boss, { amount: 1e9, flat: true, element: 'physical' }); step(1, () => boss.dead); }
      const an = (k * Math.PI) / 4, edge = () => put(h, w.freeSpot(c.x + Math.sin(an) * (c.r - 2.2), c.z + Math.cos(an) * (c.r - 2.2), h.radius)); edge(); let there = 0; step(20, () => { if (!w.state.interactables.some((i) => i.kind === 'npc' && i.data.npc === 'albrecht')) edge(); else there++; return there > 60 && w.state.interactables.some((i) => i.kind === 'exit_portal'); });
      const gate = w.state.interactables.find((i) => i.kind === 'exit_portal')!; expect(gate, `Richtung ${k}`).toBeTruthy(); expect(dist(gate.x, gate.z, h.x, h.z), `Richtung ${k}`).toBeGreaterThan(4);
    }
  }, 120_000);
  it('wer redet, hat ein eigenes Zeichen und eine eigene Gestalt', () => {
    const who = [...new Set(Object.values(MORNING_TRUTH.steps).map((s) => s.who).filter((x): x is string => !!x))]; expect(who).toHaveLength(4); const l = who.map((x) => speakerGlyph(x, 'talk')); expect(new Set(l).size).toBe(4); for (const g of l) { expect(g).not.toBe('person'); expect(GLYPHS[g], g).toBeTruthy(); }
    for (const id of ['npc_albrecht', 'npc_berta', 'npc_jost', 'npc_lore', 'npc_nameless']) expect(figureModel(id, null, 0.7).key).toBe(id);
  });
});
