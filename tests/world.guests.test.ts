import { describe, expect, it } from 'vitest';
import { DOOR_IDS } from '../src/contracts/ids';
import { world, run } from './helpers';

describe('Gerettete in der Zuflucht', () => {
  it('stehen erst da, wenn einer der Spieler sie befreit hat, jeder an seinem Platz und erreichbar', () => {
    const none = world({ region: 'hub' }); run(none.w, 1); expect(none.w.state.interactables.some((i) => String(i.data.npc).startsWith('guest_'))).toBe(false);
    const { w } = world({ region: 'hub', setup: { story: DOOR_IDS.map((d) => `door_${d}`) } }); run(w, 1.2); const here = w.state.interactables.filter((i) => String(i.data.npc).startsWith('guest_')); expect(here.map((i) => i.data.npc)).toEqual(DOOR_IDS.map((d) => `guest_${d}`));
    for (const a of here) for (const b of w.state.interactables) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.data.npc} und ${b.kind} ${b.data.npc ?? b.data.building ?? ''}`).toBeGreaterThan(2);
    for (const a of here) { const c = w.map.rooms[0]!; expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(4); expect(a.data.news?.length, `${a.data.npc} hat etwas zu erzählen`).toBe(1); }
  });
});
