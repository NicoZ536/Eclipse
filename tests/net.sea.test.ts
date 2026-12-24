/** Nebelmeer zu zweit über das Netz: Der Mitspieler sitzt mit im Boot, seine Vorhersage hält still, Gezeiten und Boot kommen an. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), SEA_READY: true }));
import { InteractableHandlers } from '../src/sim/registry';
import { dist } from '../src/core/math';
import { seaObjective } from '../src/sim/world/sea';
import { me, rig } from './net.rig';

const afloat = () => {
  const r = rig({ latency: 0.08, jitter: 0, loss: 0 }, 'arcanist', undefined, 'mistsea'); r.run(1); const w = r.host.world, boat = w.state.interactables.find((i) => i.kind === 'boat')!, host = w.actor(r.host.localId)!;
  for (const a of [host, r.link.player]) { const l = w.map.sea!.landings[0]!; a.x = a.px = l.x; a.z = a.pz = l.z; } InteractableHandlers.get('boat')!.use(w, boat, host); r.run(0.6); return { r, w, boat };
};
describe('Gemeinsam im Boot', () => {
  it('Mitspieler sieht sich an Bord und bleibt beim Rudern auf seiner Bank', () => {
    const { r, w, boat } = afloat(), mine = () => me(r.client); expect(mine().statuses.some((s) => s.id === 'aboard')).toBe(true); const start = { x: boat.x, z: boat.z }, l = w.map.sea!.landings[0]!, out = Math.atan2(l.bx - l.x, l.bz - l.z); let worst = 0;
    const pull = { mx: Math.sin(out), mz: Math.cos(out) }; r.setHost(pull); r.run(4, () => pull, () => { const seen = r.client.state.interactables.find((i) => i.kind === 'boat')!; worst = Math.max(worst, dist(seen.x, seen.z, mine().x, mine().z)); });
    expect(dist(boat.x, boat.z, start.x, start.z)).toBeGreaterThan(6); expect(worst).toBeLessThan(3.5); const seen = r.client.state.interactables.find((i) => i.kind === 'boat')!; expect(dist(seen.x, seen.z, boat.x, boat.z)).toBeLessThan(2.5); expect(seen.data).toMatchObject({ crew: boat.data.crew });
  });
  it('Boot und Figuren gleiten beim Mitspieler gemeinsam, auch wer getrennt ist, sitzt auf seiner Bank', () => {
    for (const gone of [false, true]) {
      const { r, w, boat } = afloat(), host = w.actor(r.host.localId)!, l = w.map.sea!.landings[0]!, out = Math.atan2(l.bx - l.x, l.bz - l.z), pull = { mx: Math.sin(out), mz: Math.cos(out) }; host.away = gone; host.mem.absent = gone; r.setHost(gone ? {} : pull); let step = 0, last: { x: number; z: number } | null = null; const seats: number[] = [];
      r.run(4, () => pull, () => { const s = r.client.state, b = s.interactables.find((i) => i.kind === 'boat')!, h = s.actors.find((a) => a.id === host.id)!; seats.push(dist(b.x, b.z, h.x, h.z), dist(b.x, b.z, me(r.client).x, me(r.client).z)); if (last) step = Math.max(step, dist(b.x, b.z, last.x, last.z)); last = { x: b.x, z: b.z }; });
      expect(boat.data.v).toBeGreaterThan(5); expect(Math.min(...seats)).toBeGreaterThan(0.85); expect(Math.max(...seats)).toBeLessThan(0.95); expect(step).toBeLessThan(0.2); // 7,5 m/s sind 0,125 m je Bild
    }
  });
  it('wer allein rudert, ist langsamer als beide zusammen', () => {
    const far = (both: boolean) => { const { r, w, boat } = afloat(), l = w.map.sea!.landings[0]!, a = Math.atan2(l.bx - l.x, l.bz - l.z), pull = { mx: Math.sin(a), mz: Math.cos(a) }, s = { x: boat.x, z: boat.z }; r.setHost(both ? pull : {}); r.run(3, () => pull); return dist(boat.x, boat.z, s.x, s.z); };
    expect(far(true)).toBeGreaterThan(far(false) * 1.05);
  });
  it('Gezeiten und Feuer stehen beim Mitspieler wie beim Gastgeber', () => {
    const { r, w } = afloat(); w.state.run.sea!.lit.push('reef'); w.state.run.sea!.turn = w.state.time + 0.3; r.run(1.2); expect(r.client.state.run.sea).toEqual(w.state.run.sea); expect(r.client.state.run.sea!.flood).toBe(false); expect(r.client.state.gates.map((g) => g.closed)).toEqual(w.state.gates.map((g) => g.closed));
  });
});
describe('Wer getrennt ist', () => {
  it('kommt mit an Land und zeigt den anderen keinen falschen Weg', () => {
    const { r, w } = afloat(), [first, other] = w.players, holm = w.map.sea!.landings.findIndex((l) => l.isle === 'holm'), boat = w.state.interactables.find((i) => i.kind === 'boat')!, l = w.map.sea!.landings[holm]!;
    first!.mem.absent = true; boat.x = l.bx; boat.z = l.bz; const at = w.state.interactables.find((i) => i.kind === 'landing' && i.data.n === holm)!; InteractableHandlers.get('landing')!.use(w, at, other!); for (const p of [first!, other!]) { expect(p.statuses.some((s) => s.id === 'aboard')).toBe(false); expect(dist(p.x, p.z, l.x, l.z)).toBeLessThan(4); }
    const pier = w.map.sea!.landings[0]!; first!.x = first!.px = pier.x; first!.z = first!.pz = pier.z; seaObjective(w); const fire = w.state.interactables.find((i) => i.kind === 'signal_fire' && i.data.isle === 'holm')!; expect(w.state.run.goal).toEqual({ x: fire.x, z: fire.z }); void r;
  });
});
