/** Versunkenes Heiligtum: eigene Abläufe Flut und Strudel, ein Höhepunkt je Auftrag, Bergung mit Hinweisen (docs/MISSIONEN.md). Umrisse und Wege prüft missions.shape.test.ts. */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { usePace } from '../src/data/pace';
import { World } from '../src/sim/World';
import { markRooms, markThing, questOf } from '../src/sim/world/quests';
import { beatAim, beatAt, thingsOf } from '../src/sim/world/quests/beats';
import { SANCTUM } from '../src/sim/world/gen/sections/sanctum';
import { run, setupFor } from './helpers';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';

usePace(true);
const MINE = MISSIONS.filter((m) => SANCTUM.some((s) => s.id === `q_${m.id}`)), mission = (id: string) => MINE.find((m) => m.id === id)!;
const enter = (id: string, n: number) => { const m = mission(id), w = new World(specOf(m, 7919)), p = w.addPlayer(setupFor('guardian')), r = markRooms(w)[n]!; p.stats.maxHp = p.hp = 1e5; run(w, 0.2); put(w, p, r.x, r.z); run(w, 0.4); return { w, p, r, b: beatAt(w, n)! }; };
const put = (w: World, a: Actor, x: number, z: number) => { const s = w.freeSpot(x, z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; };

describe('Eigene Abläufe', () => {
  it('Flut: wer auf dem Podest steht, bleibt trocken, wer unten steht, wird getroffen; danach steigt das Wasser wieder', () => {
    const { w, p, b } = enter('sanctum_pilgrims', 1), dry = thingsOf(w, b, 'dry'); expect(b.id).toBe('flood'); expect(dry.length).toBeGreaterThanOrEqual(2);
    for (const up of [true, false]) {
      for (let i = 0; i < 1200 && b.mem.hit === undefined; i++) run(w, 1 / 60); expect(b.mem.hit).toBeGreaterThan(3); expect(w.state.zones.some((z) => z.look === 'drowning_flood')).toBe(true); expect(beatAim(w)!.text).not.toBe('');
      for (const a of w.state.actors) if (a.team === 'foes') w.status(a, 'stun', 9); // nur das Wasser zählt
      while ((b.mem.hit ?? 0) > 0.03) run(w, 1 / 60); p.x = p.px = up ? dry[0]!.x : b.room.x; p.z = p.pz = up ? dry[0]!.z : b.room.z; if (!up) expect(dry.every((i) => Math.hypot(i.x - p.x, i.z - p.z) > 2.6)).toBe(true); const hp = p.hp; run(w, 0.06); if (up) expect(p.hp).toBeGreaterThan(hp * 0.97); else expect(p.hp).toBeLessThan(hp * 0.97);
    }
  });
  it('Strudel: zieht Gegner in die Mitte und schadet ihnen dort stärker als Helden', () => {
    const { w, p, r, b } = enter('sanctum_altars', 2); expect(b.id).toBe('whirl'); for (let i = 0; i < 900 && !(b.mem.on > 0); i++) run(w, 1 / 60); expect(b.mem.on).toBeGreaterThan(4);
    const a = w.spawnEnemy('lost', r.x + 5, r.z, { level: 14 }); put(w, p, r.x - 6, r.z); w.status(a, 'stun', 6); run(w, 1 / 30); const far = Math.hypot(a.x - r.x, a.z - r.z), hp = a.hp; run(w, 3.6); expect(a.dead || Math.hypot(a.x - r.x, a.z - r.z) < far - 2).toBe(true); expect(a.dead || a.hp < hp).toBe(true); expect(p.hp).toBeGreaterThan(p.stats.maxHp * 0.8);
  });
  it('Wer die echte Truhe trägt, wird zum Wagen geführt und nicht zur Truhe in seinen Händen', () => {
    const { w, b } = enter('sanctum_notebooks', 1), t = markThing(w, 1)!; expect(b.id).toBe('clues'); expect(beatAim(w)).not.toBeNull(); t.state = 1; expect(beatAim(w)).toBeNull();
  });
});
describe('Aufträge im Versunkenen Heiligtum', () => {
  it('sind zweiunddreißig, jeder mit Angaben zu jedem Ziel', () => { expect(MINE).toHaveLength(32); for (const m of MINE) if (m.rank !== 'boss') { expect(m.text.acts, m.id).toHaveLength(3); for (const a of m.text.acts!) for (const s of [a?.line, a?.call, a?.done]) if (s) expect(s.length, s).toBeLessThanOrEqual(95); } });
  it.each([['sanctum_shell', 'arcanist'], ['sanctum_talla', 'arcanist'], ['sanctum_fishers', 'guardian'], ['sanctum_copper', 'guardian'], ['sanctum_organ', 'shade'], ['sanctum_cook', 'soulcaller']] as const)('%s: bis zum Portal, und der Höhepunkt kommt', (id, cls) => {
    const m = mission(id); let scene = false; const seen: string[] = [], r = playRun({ region: 'sanctum', seed: 303, cls, level: m.level + 3, maxMin: 15, quest: specOf(m, 1).quest, watch: (w, _p, ev) => { scene ||= (w.mem.scene?.t ?? -1) >= 0; for (const e of ev as SimEvent[]) if (e.type === 'toast') seen.push(e.text); } });
    expect(r.phase, `${r.stuck} ${seen.join(' / ')}`).toBe('victory'); expect(questOf(r.w).complete).toBe(true); expect(scene, seen.join(' / ')).toBe(true);
  }, 90000);
});
