import { describe, expect, it } from 'vitest';
import { BUILDING_IDS, DOOR_IDS } from '../src/contracts/ids';
import { BELL_FLAG, BOSS_FLAG } from '../src/data/story/types';
import { World } from '../src/sim/World';
import { run, setupFor, spec, world } from './helpers';

describe('Gerettete in der Zuflucht', () => {
  it('stehen erst da, wenn einer der Spieler sie befreit hat, jeder an seinem Platz und erreichbar', () => {
    const none = world({ region: 'hub' }); run(none.w, 1); expect(none.w.state.interactables.some((i) => String(i.data.npc).startsWith('guest_'))).toBe(false);
    const { w } = world({ region: 'hub', setup: { story: DOOR_IDS.map((d) => `door_${d}`) } }); run(w, 1.2); const here = w.state.interactables.filter((i) => String(i.data.npc).startsWith('guest_')); expect(here.map((i) => i.data.npc)).toEqual(DOOR_IDS.map((d) => `guest_${d}`));
    for (const a of here) for (const b of w.state.interactables) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.data.npc} und ${b.kind} ${b.data.npc ?? b.data.building ?? ''}`).toBeGreaterThan(2);
    for (const a of here) { const c = w.map.rooms[0]!; expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(4); expect(a.data.news?.length, `${a.data.npc} hat etwas zu erzählen`).toBe(1); }
  });
  it('niemand steht im Blumenbeet: Wer im Lauf der Geschichte dazukommt, findet seinen Platz frei', () => {
    const story = [...DOOR_IDS.map((d) => `door_${d}`), ...Object.values(BOSS_FLAG), BELL_FLAG, 'talk_guest_lodge'], buildings = Object.fromEntries(BUILDING_IDS.map((b) => [b, 3])) as never; const w = new World({ ...spec('hub'), buildings, life: 5, dawn: true }); w.addPlayer(setupFor('guardian', { story })); run(w, 1.2);
    const came = w.state.interactables.filter((i) => i.kind === 'npc' || i.kind === 'hunt_board' || i.data.bell || i.data.corner), beds = w.map.props.filter((p) => p.kind === 'flower_bed'); expect(came.length).toBeGreaterThan(20); expect(beds.length).toBeGreaterThan(5);
    for (const i of came) for (const b of beds) expect(Math.hypot(i.x - b.x, i.z - b.z), `${i.data.npc ?? i.data.corner ?? i.kind} im Beet ${(b.x - 48).toFixed(1)},${(b.z - 50).toFixed(1)}`).toBeGreaterThan(i.data.bell ? 2.2 : 1.35);
  });
});
