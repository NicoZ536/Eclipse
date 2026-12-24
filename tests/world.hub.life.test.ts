/** Die Zuflucht lebt mit den Kapiteln auf. Jeder sieht seinen eigenen Stand, und alle laufen über denselben Hof. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import { BUILDING_IDS, EXPEDITION_REGIONS, STORY_REGIONS } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { newProfile } from '../src/meta/profile';
import { homeLife, ownHome } from '../src/meta/home';
import { MODELS } from '../src/render/figures/models';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { Regions } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { SITES } from '../src/sim/world/gen/hub_sites';
import { linePosts } from '../src/sim/world/gen/hub_life';
import { walkMask } from '../src/sim/world/gen/validate';
import { spec } from './helpers';

const LIVES = [0, 1, 2, 3, 4, 5], LEVELS = [0, 1, 2, 3];
const hub = (level: number, life: number) => generateLevel({ ...spec('hub'), life, ...(life === 5 ? { dawn: true as const } : {}), buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, level])) as never });
const all = LEVELS.flatMap((l) => LIVES.map((n) => ({ l, n, m: hub(l, n) }))), ground = walkMask(all[0]!.m, 0.5), blocked = (m: LevelMap, x: number, z: number) => !!ground[Math.floor(z * 2) * m.w * 2 + Math.floor(x * 2)];

describe('Zuflucht: jeder Stand ist gleich begehbar', () => {
  it('Boden, Körper und Objekte hängen weder vom Ausbau noch von den Kapiteln ab', () => {
    const walk = (m: LevelMap) => [walkMask(m, 0.3), walkMask(m, 0.5), walkMask(m, 0.9)].map((a) => a.join('')).join('|'), things = (m: LevelMap) => JSON.stringify([m.interactables.map((i) => [i.kind, i.x, i.z, i.radius]), m.rooms, m.gates, m.spawn]);
    const shots = (m: LevelMap) => m.props.flatMap(bodiesOf).filter((b) => b.cover).map((b) => [b.x, b.z, b.dx, b.dz, b.r].map((v) => v.toFixed(3)).join()).sort().join(';');
    for (const o of all) { const at = `Ausbau ${o.l}, Kapitel ${o.n}`; expect(walk(o.m) === walk(all[0]!.m), at).toBe(true); expect(things(o.m), at).toBe(things(all[0]!.m)); expect(shots(o.m) === shots(all[0]!.m), at).toBe(true); }
  });
  it('jeder Körper ist zu sehen: Niemand stößt gegen Luft', () => {
    for (const { l, n, m } of all) { const seen = m.props.filter((p) => !p.hidden), folk = m.folk ?? []; const bare = m.props.filter((p) => p.hidden && ![...seen.filter((v) => !/^(fern|bush|vines|candles|bones)$/.test(v.kind)), ...folk.filter((f) => !f.path)].some((v) => Math.hypot(v.x - p.x, v.z - p.z) < Math.max(1, p.collide))); expect(bare.map((p) => `${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`), `${l}/${n}`).toEqual([]); }
  });
  it('was durchlässig ist, sieht nicht wie ein Hindernis aus', () => {
    for (const { l, n, m } of all) expect(m.props.filter((p) => p.soft && p.collide >= 0.5 && !blocked(m, p.x, p.z) && !(p.kind === 'rubble' && p.scale < 0.7)).map((p) => `${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`), `${l}/${n}`).toEqual([]);
  });
  it('Neues steht auf belegtem Grund, Leinen hängen nicht mit Pfosten im Weg', () => {
    /* dasselbe Stück darf neben Neuem beiseiterücken */ const base = all.find((o) => o.l === 3 && o.n === 0)!.m.props, had = (p: (typeof base)[number]) => base.some((q) => q.kind === p.kind && Math.hypot(q.x - p.x, q.z - p.z) < 2.6), LINE = /^(laundry|lamp_line|bunting)$/, lanes = SITES.flatMap((s) => s.way);
    for (const n of LIVES) { const m = hub(3, n); for (const p of m.props) if (!p.hidden && !had(p) && !LINE.test(p.kind) && !/^(candles|bush|fern|lantern|banner)$/.test(p.kind)) expect(blocked(m, p.x, p.z), `${n} ${p.kind} ${(p.x - 48).toFixed(1)},${(p.z - 50).toFixed(1)}`).toBe(true); }
    for (const p of linePosts(5)) expect(Math.min(...lanes.map((q) => Math.hypot(q.x - p.x, q.z - p.z))), `${p.kind} ${(p.x - 48).toFixed(1)},${(p.z - 50).toFixed(1)}`).toBeGreaterThan(1.3);
  });
  it('wer wohnt, steht niemandem im Weg; die Kinder laufen frei', () => {
    const bodies = all[0]!.m.props.flatMap(bodiesOf);
    for (const n of LIVES) for (const f of hub(3, n).folk ?? []) { expect(`npc_${f.model}` in MODELS, f.model).toBe(true); if (!f.path) expect(blocked(all[0]!.m, f.x, f.z), `${f.model} ${(f.x - 48).toFixed(1)},${(f.z - 50).toFixed(1)}`).toBe(true); else for (const q of f.path) expect(Math.min(...bodies.map((b) => bodyDist(b, q.x, q.z))), `${(q.x - 48).toFixed(1)},${(q.z - 50).toFixed(1)}`).toBeGreaterThan(0.3); }
  });
});
describe('Zuflucht: mit jedem Kapitel zieht etwas ein', () => {
  it('mehr Leute, mehr Licht, neue Dinge', () => { const m = LIVES.map((n) => hub(2, n)), kinds = m.map((o) => new Set(o.props.filter((p) => !p.hidden).map((p) => p.kind)).size); for (let i = 1; i < 6; i++) { expect(m[i]!.folk!.length).toBeGreaterThan(m[i - 1]!.folk?.length ?? 0); expect(m[i]!.lights.length).toBeGreaterThanOrEqual(m[i - 1]!.lights.length); if (i !== 4) expect(kinds[i]!).toBeGreaterThan(kinds[i - 1]!); } });
  it('zählt Kapitel der Reihe nach und nur in der Zuflucht', () => {
    const p = newProfile(); expect(homeLife(p)).toBe(0); STORY_REGIONS.forEach((r, i) => { p.story.bosses[Regions.get(r).boss!] = 'wanderer'; expect(homeLife(p)).toBe(i + 1); });
    /* Gebiete der Etappen sind kein Kapitel */ for (const r of EXPEDITION_REGIONS) p.story.bosses[Regions.get(r).boss!] = 'wanderer'; expect(homeLife(p)).toBe(5);
    expect(ownHome(spec('hub'), p).life).toBe(5); expect(ownHome(spec('woods'), p).life).toBeUndefined(); delete p.story.bosses[Regions.get('valtheris').boss!]; expect(homeLife(p)).toBe(1);
  });
});
