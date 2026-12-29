/** Lohntruhe und Heimkehr-Portal stehen so weit auseinander, dass die Taste an der Truhe nie nach Hause führt; Wellen erscheinen auch in Räumen mit Gruben nicht auf den Helden. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { dist } from '../src/core/math';
import { World } from '../src/sim/World';
import { beatAt, startBeat } from '../src/sim/world/quests/beats';
import { finishQuest } from '../src/sim/world/quests';
import { setupFor } from './helpers';
import { MISSIONS, specOf } from './missions.rules';

const put = (p: { x: number; px: number; z: number; pz: number }, s: { x: number; z: number }) => { p.x = p.px = s.x; p.z = p.pz = s.z; };
describe('Am Ende eines Raums', () => {
  it('steht das Portal nie dicht an der Truhe', () => {
    const close: string[] = []; for (const m of MISSIONS.filter((o) => o.text.kind === 'dark')) for (const seed of [404, 405]) {
      const w = new World(specOf(m, seed)), p = w.addPlayer(setupFor('guardian', { level: m.level + 4 })); w.step(); w.state.interactables = w.state.interactables.filter((i) => i.kind !== 'exit_portal');
      const room = w.map.rooms.filter((r) => r.type === 'combat').at(-1)!; put(p, w.freeSpot(room.x, room.z, 0.6)); finishQuest(w, { x: p.x, z: p.z }, room.id, { here: true });
      const portal = w.state.interactables.find((i) => i.kind === 'exit_portal')!; for (const c of w.state.interactables) if (c.kind === 'chest' && !c.state && dist(c.x, c.z, portal.x, portal.z) <= 4) close.push(`${m.id}/${seed}`);
    }
    expect(close).toEqual([]);
  }, 120_000);
  it('erscheint keine Welle auf dem Helden, auch wenn ihr Platz eine Grube ist', () => {
    for (const seed of [101, 102, 103]) {
      const w = new World(specOf(MISSIONS.find((m) => m.id === 'cellar_knocks')!, seed)), p = w.addPlayer(setupFor('guardian', { level: 32 })); w.step(); const b = [0, 1, 2].map((n) => beatAt(w, n)).find((o) => o?.id === 'hush')!; put(p, w.freeSpot(b.room.x, b.room.z, 0.6));
      const before = new Set(w.state.actors.map((a) => a.id)); startBeat(w, b); const fresh = w.state.actors.filter((a) => a.team === 'foes' && !before.has(a.id)); expect(fresh.length).toBeGreaterThan(3); for (const a of fresh) expect(dist(a.x, a.z, p.x, p.z), `Startwert ${seed}`).toBeGreaterThan(3.5);
    }
  });
});
