/** Altar der vier Wege in der Zuflucht: Platz, einmaliger Hinweis, Fenster und Verwandlung. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { ClassId } from '../src/contracts/ids';
import type { SimEvent } from '../src/contracts/sim';
import { CAT_SPOTS } from '../src/sim/world/cats';
import { SIGN_SPOT } from '../src/data/keepsake';
import { bodiesNear, bodyDist } from '../src/sim/colliders';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { F, PATHS, PATHS_FRONT, SITES, TRAILS } from '../src/sim/world/gen/hub_sites';
import { GATHER } from '../src/sim/world/pathAltar';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { generateHub } from '../src/sim/world/gen/hub';
import type { MapSpec } from '../src/contracts/sim';

const hub = (n: number, life: number, dawn: boolean) => generateHub({ regionId: 'hub', seed: 1, difficulty: 'wanderer', buildings: { smithy: n, archive: n, sanctuary: n, market: n, training: n, portal: n }, life, ...(dawn ? { dawn: true as const } : {}) } satisfies MapSpec);

function home(cls: ClassId = 'guardian', flags: string[] = ['prolog_done', 'talk_veyra_start']) {
  const p = newProfile(), c = newCharacter('Test', cls); p.characters.push(c); p.activeCharacter = c.id; for (const f of flags) p.story.flags[f] = 1; const setup = (id: ClassId) => { const o = newCharacter('Test', id); return { ...buildSetup(p, o), story: flags }; };
  const w = new World({ regionId: 'hub', seed: 1, difficulty: 'wanderer', buildings: { ...p.hub.buildings } }), a = w.addPlayer(setup(cls)), log: SimEvent[] = [], run = (sec: number) => { for (let t = 0; t < sec; t += 1 / 60) { w.step(1 / 60); log.push(...w.drain()); } }; return { w, a, setup, log, run, altar: w.state.interactables.find((i) => i.kind === 'path_altar')! };
}
const fx = (log: SimEvent[]) => log.flatMap((e) => (e.type === 'fx' && e.fx.startsWith('path_') ? [e.fx] : []));

describe('Altar der vier Wege in der Zuflucht', () => {
  it('steht auf jeder Ausbaustufe am selben Fleck, sein Leuchten genau darauf', () => {
    for (const o of [[0, 0, false], [1, 2, false], [3, 4, false], [3, 5, true]] as [number, number, boolean][]) {
      const m = hub(...o), s = m.props.filter((p) => p.kind === 'path_altar'), i = m.interactables.filter((x) => x.kind === 'path_altar'); expect([s.length, i.length]).toEqual([1, 1]);
      expect([s[0]!.x - F.x, s[0]!.z - F.z]).toEqual([expect.closeTo(PATHS[0], 3), expect.closeTo(PATHS[1], 3)]); expect(Math.hypot(i[0]!.x - s[0]!.x, i[0]!.z - s[0]!.z)).toBeCloseTo(PATHS_FRONT, 5); expect(i[0]!.rot).toBe(s[0]!.rot);
    }
  });
  it('verstellt keinen Weg und bleibt den beiden Katern und ihrem Schild fern', () => {
    const d = (x: number, z: number) => Math.hypot(x - PATHS[0], z - PATHS[1]); for (const [x, z] of [...CAT_SPOTS, SIGN_SPOT]) expect(d(x, z)).toBeGreaterThan(9);
    for (const q of [...SITES.map((s) => s.way), ...TRAILS].flat()) expect(d(q.x - F.x, q.z - F.z)).toBeGreaterThan(2.2);
    const { w, altar } = home(), front = bodiesNear(w.map, altar.x, altar.z); for (let k = -4; k <= 4; k++) { const a = altar.rot + k * 0.3, x = altar.x + Math.sin(a) * 0.9, z = altar.z + Math.cos(a) * 0.9; for (const b of front) expect(bodyDist(b, x, z)).toBeGreaterThan(0.45); }
  });
  it('öffnet sein Fenster und trägt bis dahin das Zeichen für Neues', () => {
    const { w, a, altar, run, log } = home(); run(0.1); expect(altar.data).toMatchObject({ path: 'guardian', news: [a.id] }); InteractableHandlers.get('path_altar').use!(w, altar, a); run(0.1); expect(log).toContainEqual({ type: 'panel', playerId: a.id, panel: 'altar' }); expect(altar.data.news).toEqual([]);
  });
  it('weist genau einmal auf sich hin, nie vor der ersten Mission und nicht mitten im ersten Rundgang', () => {
    const says = (flags: string[]) => { const h = home('shade', flags); h.run(20); return h.log.filter((e) => e.type === 'toast' && e.text.includes('Altar der vier Wege')).length; };
    const toured = ['prolog_done', 'talk_veyra_start', 'talk_talla_start', 'talk_brannoc_start'];
    expect(says(toured)).toBe(1); /* erst nach dem Rundgang: Bis dahin schickt ihn das Ziel zu Talla und Brannoc, und Gold hat er noch keins */ for (const n of [1, 2, 3]) expect(says(toured.slice(0, n))).toBe(0); expect(says(['prolog_done', 'told_path_altar'])).toBe(0); expect(says(['prolog_done', 'saw_path_altar'])).toBe(0); expect(says([])).toBe(0); expect(says(['boss_hollow_stag'])).toBe(1);
  });
  it('tauscht die Figur im Leuchten, nicht vorher', () => {
    const { w, a, setup, run, log, altar } = home(); run(0.1); w.command(a.id, { cmd: 'setup', setup: setup('arcanist'), turn: true }); run(GATHER * 0.6); expect([a.defId, altar.data.path, altar.data.turn]).toEqual(['guardian', 'arcanist', true]); expect(fx(log)).toEqual(['path_gather']);
    w.command(a.id, { cmd: 'setup', setup: { ...setup('arcanist'), level: 7 } }); expect(a.defId).toBe('guardian'); // was derweil kommt, gilt danach
    run(GATHER); expect([a.defId, a.level, a.setup!.classId, altar.data.turn]).toEqual(['arcanist', 7, 'arcanist', false]); expect(fx(log)).toEqual(['path_gather', 'path_turn']); expect(a.hp).toBe(a.stats.maxHp);
  });
  it('ohne Altar, etwa beim Wechsel des Wanderers, geht es sofort', () => { const { w, a, setup, run, log } = home(); run(0.1); w.command(a.id, { cmd: 'setup', setup: setup('soulcaller') }); expect(a.defId).toBe('soulcaller'); run(0.2); expect(fx(log)).toEqual([]); });
});
