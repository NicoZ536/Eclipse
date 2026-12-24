/** Geleit, Feuer halten, Bergen und Dunkle Stunde: auf Karten aller fünf Gebiete, je Klasse, in Gruppen, mit Verbindungsabbruch, gleicher Verlauf bei gleichem Start. */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import type { QuestKind } from '../src/contracts/sim';
import { Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { QuestKinds } from '../src/sim/world/quests';
import { run, setupFor, spec } from './helpers';
import { PLACES, kindSpec } from './quests.kinds';
import { playRun } from './world.bot';

/** Wie in den gemessenen Laufbahnen (tests/quests.career.ts): Ab dem Heiligtum ist man dem Auftrag zwei bis drei Level voraus. */ const ahead = (k: number) => Regions.get(PLACES[k]![0]).level + (k > 1 ? 3 : 1);
export const play = (kind: QuestKind, k: number, o: Partial<Parameters<typeof playRun>[0]> = {}) => playRun({ region: PLACES[k]![0], seed: 101, maxMin: 20, level: ahead(k), quest: kindSpec(kind, ...PLACES[k]!), ...o });
export const start = (kind: QuestKind, k = 0, heroes = 1) => { const w = new World({ ...spec(PLACES[k]![0], 101), quest: kindSpec(kind, ...PLACES[k]!) }), ps = Array.from({ length: heroes }, (_, i) => w.addPlayer(setupFor(CLASS_IDS[i]!))); run(w, 0.5); return { w, ps, q: w.state.run.quest! }; };
export const calm = (w: World) => { w.state.actors = w.state.actors.filter((a) => a.team === 'heroes'); };

export const testKind = (kind: QuestKind) => describe(`Auftragsart ${kind}`, () => {
  it.each(PLACES)('Karte in %s: alles erreichbar, überall gleich, klares Ziel', (region: RegionId, site: string) => {
    expect(QuestKinds.find(kind)).toBeTruthy(); for (let seed = 1; seed <= 3; seed++) {
      const s = { ...spec(region, seed * 7919), quest: kindSpec(kind, region, site) }, m = generateLevel(s), seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z); for (const i of m.interactables) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.2), `${seed} ${i.kind}`).toBe(true);
      expect(m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:')))).toHaveLength(3); expect(m.rooms.some((r) => r.type === 'boss')).toBe(false); if (seed === 1) { expect(JSON.stringify(generateLevel(s).interactables)).toBe(JSON.stringify(m.interactables)); const w = new World(s); expect(w.state.run.objective).not.toBe(''); expect(w.state.run.quest!.need).toBe(3); }
    }
  });
  it('ist in jedem Gebiet und mit jeder Klasse allein zu schaffen', () => {
    let won = 0; const min: number[] = []; for (const [k] of PLACES.entries()) for (const [i, cls] of CLASS_IDS.entries()) { if ((i - k + 8) % 4 > 1) continue; const r = play(kind, k, { cls }), q = r.w.state.run.quest!; expect(r.stuck, `${PLACES[k]![0]} ${cls}`).toBe(''); expect(['victory', 'failed']).toContain(r.phase); if (r.phase === 'victory') { won++; min.push(r.minutes); expect(q.complete).toBe(true); expect(q.done).toBe(3); expect(r.w.state.run.bossDown).toBeFalsy(); } }
    expect(won).toBeGreaterThanOrEqual(7); const mean = min.reduce((a, b) => a + b, 0) / min.length; expect(mean).toBeGreaterThan(3.2); expect(mean).toBeLessThan(8.5); // Bot; ein Mensch braucht rund das 2,2-Fache (docs/FORTSCHRITT.md)
  }, 180000);
  it('zu zweit bis zu viert spielbar', () => { for (const party of [['guardian', 'arcanist'], ['guardian', 'shade', 'soulcaller'], [...CLASS_IDS]] as ClassId[][]) { const r = play(kind, party.length === 3 ? 2 : 0, { party }); expect(r.stuck, String(party.length)).toBe(''); expect(r.phase, String(party.length)).toBe('victory'); } }, 180000);
  it('geht weiter, wenn zwischendurch einer die Verbindung verliert und später ganz geht', () => {
    let gone = false; const r = play(kind, 0, { party: ['guardian', 'arcanist', 'soulcaller'], watch: (w) => { const p = w.players[2]; if (!p || gone) return; p.mem.absent = w.state.time > 40; if (w.state.time > 100) { gone = true; w.playerLeft(p.id); } } }); expect(gone).toBe(true); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory');
  }, 180000);
  it('verläuft bei gleichem Start gleich', () => { const one = () => { const r = play(kind, 0, { cls: 'shade' }), p = r.w.players[0]!; return JSON.stringify([r.minutes, r.xp, p.x, p.z, p.hp, r.w.state.tick]); }; expect(one()).toBe(one()); }, 180000);
});

