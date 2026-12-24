/** Die vier Bosse des Nebelmeers: Bots mit ein bis vier Spielern, dazu die Regel jedes Orts, die der Kampf prüft. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { BossId, ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { stones } from '../src/data/bosses/sea_kit';
import { hulls } from '../src/data/bosses/wreck_bosun';
import { inLight, lightsFor } from '../src/sim/ai/bosses/fleet_captain';
import { tryCast } from '../src/sim/combat/actions';
import { angleTo, dist } from '../src/core/math';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES = [1, 2, 3, 4], BOSSES: BossId[] = ['net_master', 'fog_ringer', 'wreck_bosun', 'fleet_captain'];
const LVL = 28;
/** Kampfplatz mit vier Felsen wie auf Gesches Glockenplatz */
function place(id: BossId, seed: number, n: number) {
  const w = arenaWorld({ region: 'mistsea', seed, r: id === 'fleet_captain' ? 16 : 12 });
  if (id === 'fog_ringer') for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, x = Math.round(40 + Math.sin(a) * 6.6), z = Math.round(35 + Math.cos(a) * 6.6); w.map.props.push({ kind: 'sea_stack', variant: 2, x, z, rot: 0, scale: 1, seed: k, collide: 1 } as never); }
  const team = ALL.slice(0, n).map((c) => hero(w, c, LVL)); if (n === 1) w.addCompanion(team[0]!.id, 'c_healer', LVL); const b = w.spawnEnemy(id, 40, 30, { level: LVL, roomId: 0 }); if (id === 'fleet_captain') w.state.run.bossId = b.id; return { w, team, b };
}
function battle(id: BossId, n: number, seed: number, max = 480) {
  const { w, team, b } = place(id, seed, n), casts = new Set<string>(), phases: number[] = []; let t = 0, downs = 0, exposed = 0, was = false;
  for (; t < max && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    team.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, { seed: seed + k * 50 }); }); w.step(); const open = b.mem.exposed > w.state.time; if (open && !was) exposed++; was = open;
    for (const e of w.drain()) { if (e.type === 'cast' && e.actorId === b.id) casts.add(e.ability); if (e.type === 'bossPhase') phases.push(e.phase); if (e.type === 'downed') downs++; }
  }
  return { w, b, t, won: b.dead, casts, phases, downs, exposed };
}
const frozen = (h: Actor) => { h.stats.maxHp = h.hp = 1e6; return h; };
const cast = (w: World, b: Actor, id: string, t: { x: number; z: number; id?: number }) => { b.action = null; b.cooldowns = {}; b.facing = angleTo(b.x, b.z, t.x, t.z); expect(tryCast(w, b, id, t.x, t.z, t.id ?? 0)).toBe(true); };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };

describe.each(BOSSES)('%s', (id) => {
  it.each(SIZES)('zu %i: fällt meist, nach allen Phasen, in vernünftiger Zeit', (n) => {
    const fights = [1, 2, 3].map((s) => battle(id, n, s)), won = fights.filter((f) => f.won);
    console.log(id, n, fights.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs} offen ${f.exposed}`).join(' | '));
    expect(won.length).toBeGreaterThanOrEqual(2); for (const f of won) { expect(f.phases).toEqual(id === 'fleet_captain' ? [2, 3] : [2]); expect(f.t).toBeGreaterThan(id === 'fleet_captain' ? 80 : 35); expect(f.t).toBeLessThan(330); }
  });
});
describe('Regeln der Kämpfe', () => {
  const solo = (id: BossId) => { const s = place(id, 5, 2); s.team.forEach(frozen); s.b.stats.maxHp = s.b.hp = 1e7; run(s.w, 4); s.b.mem.next = 1e9; s.b.action = null; s.w.state.zones = s.w.state.zones.filter((z) => z.ownerId !== s.b.id); return s; };
  it('Sönke rennt sich bei Ebbe im Schlick fest, bei Flut liegt keiner frei', () => {
    const { w, b, team } = solo('net_master'); expect(w.state.zones.some((z) => z.look === 'mud_flat')).toBe(false); w.state.time = 52; run(w, 6); const mud = w.state.zones.find((z) => z.look === 'mud_flat' && z.t > z.arm)!; expect(mud).toBeTruthy();
    const d = angleTo(mud.x, mud.z, 40, 35); put(b, mud.x + Math.sin(d) * 5, mud.z + Math.cos(d) * 5); put(team[0]!, mud.x - Math.sin(d) * 1, mud.z - Math.cos(d) * 1); cast(w, b, 'nm_drag', team[0]!); run(w, 1.8); expect(b.action?.id).toBe('stagger'); expect(w.has(b, 'vulnerable')).toBe(true);
    w.state.time = 101; run(w, 0.5); expect(w.state.zones.some((z) => z.look === 'mud_flat')).toBe(false);
  });
  it('Gesches großer Schlag trifft jeden, der nicht hinter einem Felsen steht', () => {
    const { w, b, team: [p, q] } = solo('fog_ringer'); expect(stones(w, b)).toHaveLength(4); put(b, 40, 35); cast(w, b, 'fr_toll', b); const l = w.state.zones.filter((z) => z.look === 'sound_lee'); expect(l).toHaveLength(4); const hp = [p!.hp, q!.hp];
    for (let i = 0; i < 175; i++) { put(p!, l[0]!.x, l[0]!.z); put(q!, 40, 38); w.step(); } expect(p!.hp).toBe(hp[0]); expect(q!.hp).toBeLessThan(hp[1]! * 0.75); run(w, 0.8); expect(b.mem.exposed).toBeGreaterThan(w.state.time);
  });
  it('Harm: Der Rumpf hält Splitter ab und fängt die Axt, die Flut spült neue an', () => {
    const { w, b, team: [p, q] } = solo('wreck_bosun'); const h = hulls(w, b)[0]!; expect(hulls(w, b)).toHaveLength(3); const d = angleTo(40, 35, h.x, h.z); put(b, h.x - Math.sin(d) * 3.4, h.z - Math.cos(d) * 3.4); const hp = [p!.hp, q!.hp];
    cast(w, b, 'wb_hail', h); for (let i = 0; i < 130; i++) { put(p!, h.x + Math.sin(d) * 2, h.z + Math.cos(d) * 2); put(q!, b.x + Math.sin(d + 0.7) * 3.5, b.z + Math.cos(d + 0.7) * 3.5); w.step(); } expect(p!.hp).toBe(hp[0]); expect(q!.hp).toBeLessThan(hp[1]!);
    run(w, 1); cast(w, b, 'wb_split', h); run(w, 1.3); expect(b.action?.id).toBe('stagger'); expect(hulls(w, b)).toHaveLength(2); w.state.time = 51; run(w, 0.2); expect(hulls(w, b)).toHaveLength(2); w.state.time = 101; run(w, 0.2); expect(hulls(w, b)).toHaveLength(3);
  });
  it('Runa: Im Nebel greifen Hände zu, im Licht nicht, und dort trifft man sie besser; das dritte Feuer bringt ein drittes Licht', () => {
    const { w, b, team: [p, q] } = solo('fleet_captain'); for (const share of [0.6, 0.3]) { b.hp = b.stats.maxHp * share; run(w, 3.6); b.mem.next = 1e9; } expect(b.boss!.phase).toBe(3); run(w, 4); const lights = w.state.zones.filter((z) => z.look === 'signal_light'); expect(lights).toHaveLength(2); const l = lights[0]!;
    const hands: number[] = []; for (let i = 0; i < 60 * 4; i++) { b.action = null; b.mem.next = 1e9; put(p!, l.x, l.z); put(q!, 40, 35 + (dist(40, 35, l.x, l.z) < 5 ? 5 : 0)); w.step(); for (const z of w.state.zones) if (z.look === 'fog_hands' && z.t < 0.02) hands.push(dist(z.x, z.z, l.x, l.z)); } expect(hands.length).toBeGreaterThan(0); expect(Math.min(...hands)).toBeGreaterThan(3);
    const hit = () => { const hp = b.hp; w.damage(p!, b, { amount: 1000, flat: true, element: 'physical', dot: true }); return hp - b.hp; }; put(b, l.x, l.z); expect(inLight(w, b, b)).toBe(true); const bright = hit(); const dark = [0, 1, 2, 3, 4, 5].map((k) => ({ x: 40 + Math.sin(k) * 11, z: 35 + Math.cos(k) * 11 })).find((s) => !inLight(w, b, s, 1))!; put(b, dark.x, dark.z); expect(hit()).toBeLessThan(bright * 0.6);
    w.state.run.sea = { flood: true, turn: 1e9, lit: ['holm', 'reef', 'wrecks'], sunk: 0, salvage: 0 }; expect(lightsFor(w)).toBe(3);
  });
});
