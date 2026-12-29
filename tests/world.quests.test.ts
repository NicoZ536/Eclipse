import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import './helpers';
import { blockedRoads, onFoot, run, setupFor, spec } from './helpers';
import { playRun } from './world.bot';
import type { LevelMap, QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questsOf, type QuestText } from '../src/data/chapters';
import { HUNT_QUESTS } from '../src/data/hunts/quests';
import { usePace } from '../src/data/pace';
import { COMPANION_LINES } from '../src/data/story/companions';
import { World } from '../src/sim/World';
import { isSection, SITES, siteOf } from '../src/sim/world/gen/sites';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { QuestKinds } from '../src/sim/world/quests';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

const texts = [...Object.values(CHAPTERS).flatMap(questsOf), ...HUNT_QUESTS];
export const questSpec = (t: QuestText, site = t.sites[0]!, o: Partial<QuestSpec> = {}): QuestSpec => ({ id: t.id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}), ...o });
const pairs = texts.flatMap((t) => t.sites.map((s) => [t.id, s, t] as const));

describe('Geleit', () => {
  it('Bleibt der Schützling stehen, weil niemand nah genug ist, zeigt der Pfeil zu ihm und nicht weiter zum Raum', () => {
    const t = texts.find((x) => x.kind === 'escort' && siteOf(x.sites[0]!)?.region === 'valtheris')!, w = new World({ ...spec('valtheris', 332), quest: questSpec(t) }), p = w.addPlayer(setupFor('guardian')); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); run(w, 2);
    const guest = w.state.actors.find((a) => a.id === w.mem.escort.id)!, home = { x: guest.x, z: guest.z };
    for (const d of [8, 10.5, 11.3, 11.9, 14]) {
      // Jeder Abstand beginnt am selben Ort (sonst löst der Weg ein Ereignis mit eigenem Ziel aus). Der Held hält ihn auf einem freien Fleck; der Pfeil wird alle 30 Schritte neu bestimmt.
      w.mem.escort.lost = false; guest.x = guest.px = home.x; guest.z = guest.pz = home.z; const hold = () => { for (let i = 0; i < 24; i++) { const an = Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 12), q = w.freeSpot(guest.x + Math.sin(an) * d, guest.z + Math.cos(an) * d, 0.5, guest); if (Math.abs(Math.hypot(q.x - guest.x, q.z - guest.z) - d) < 0.05) { p.x = p.px = q.x; p.z = p.pz = q.z; return; } } throw new Error(`kein freier Fleck in ${d} m`); };
      for (let k = 0; k < 45; k++) { hold(); run(w, 1 / 60); }
      const x = guest.x, z = guest.z, g = w.state.run.goal!, toGuest = Math.hypot(g.x - x, g.z - z) < 1.5, far = Math.hypot(p.x - x, p.z - z); if (w.mem.escort.ahead) { run(w, 1.5); expect(Math.hypot(guest.x - x, guest.z - z), `${d} m: Der Held ist schon weiter vorn, dann holt er auf, statt zu warten`).toBeGreaterThan(2); continue; }
      expect(toGuest || far <= 11, `${d} m: Er wartet, der Pfeil zeigt zu ${g.x.toFixed(0)}/${g.z.toFixed(0)}`).toBe(true);
    }
  });
});
describe('Ankunft bei Aufträgen', () => {
  it('Der Begleiter kommentiert ein Gebiet beim ersten Auftrag, danach nicht mehr', () => {
    const t = texts.find((x) => x.sites[0] && siteOf(x.sites[0])?.region === 'woods')!, enter = (story: string[]) => { const w = new World({ ...spec('woods', 5), quest: questSpec(t) }), p = w.addPlayer(setupFor('guardian', { story })); w.addCompanion(p.id, 'c_guardian', 1); const ev = run(w, 3); return { barks: ev.filter((e) => e.type === 'bark' && e.text === COMPANION_LINES.c_guardian.arrival.woods.text).length, flags: ev.flatMap((e) => (e.type === 'story' ? [e.flag] : [])) }; };
    const a = enter([]); expect(a.barks).toBe(1); expect(a.flags).toContain('been_woods'); expect(enter(a.flags).barks).toBe(0);
  });
});
describe('Karten der Aufträge', () => {
  it('jeder Abschnitt wird gebraucht, jede Auftragsart ist gebaut', () => {
    // Ältere Ausschnitte bleiben für gespeicherte Läufe stehen, auch wenn kein Auftrag sie mehr nennt (docs/MISSIONEN.md, Regel 10)
    for (const s of SITES) if (isSection(s)) expect(texts.some((t) => t.sites.includes(s.id)), s.id).toBe(true);
    for (const t of texts) { expect(QuestKinds.find(t.kind), t.id).toBeTruthy(); for (const s of t.sites) { expect(siteOf(s), `${t.id} ${s}`).toBeTruthy(); expect(siteOf(s)!.marks.length > 0, `${t.id} ${s}`).toBe(t.kind !== 'boss'); } }
  });
  it.each(pairs)('%s auf %s: Ziele erreichbar, Tore dicht, überall gleich', (_id, site, t) => {
    for (let seed = 1; seed <= 5; seed++) {
      const s = { ...spec(siteOf(site)!.region, seed * 7919), quest: questSpec(t, site) }, m = generateLevel(s), seen = onFoot(m, 0.55), at = `${site} ${seed}`;
      const /* hinter einer vereisten Tür: hinein führt nur sie */ annex = new Set(m.rooms.filter((r) => r.tags.includes('annex')).map((r) => r.id)); for (const r of m.rooms) if (!annex.has(r.id)) expect(reached(seen, m.w, r.x, r.z, 6), `${at} Raum ${r.name}`).toBe(true);
      for (const i of m.interactables) if (!annex.has(i.roomId) && i.kind !== 'flotsam' /* schwimmt */ && !i.data?.trail /* Fußspuren sind nur ein Bild am Boden und enden am Ziel */) expect(reached(seen, m.w, i.x, i.z, i.radius + 1.2), `${at} ${i.kind}`).toBe(true);
      expect(blockedRoads(m), `${at} Straßen`).toEqual([]);
      expect(m.rooms.filter((r) => r.tags.some((v) => v.startsWith('mark:'))).length, at).toBe(t.kind === 'boss' ? 0 : 3); expect(m.rooms.length, at).toBeLessThanOrEqual(13);
      if (t.kind !== 'boss') expect(m.rooms.some((r) => r.type === 'boss' || r.tags.includes('key')), at).toBe(false);
      for (const r of m.rooms.filter((q) => q.tags.includes('lock'))) { const g = m.gates.filter((q) => bars(q, r.id) || (q.closed && q.look === 'hidden')); expect(g.length, `${at} ${r.name}`).toBeGreaterThan(0); expect(r.tags, `${at} ${r.name}`).not.toContain('leaky'); const cut = flood(walkMask(m, 0.3, g), m.w, r.x, r.z); for (const o of m.rooms) if (o !== r && o.type !== 'secret') expect(reached(cut, m.w, o.x, o.z, 1), `${at} ${r.name} offen nach ${o.name}`).toBe(false); }
      if (seed === 1) { const pack = (o: LevelMap) => JSON.stringify([o.props, o.interactables, o.gates, [...o.solid].join('')]); expect(pack(generateLevel(s))).toBe(pack(m)); const w = new World(s); expect(w.state.run.quest!.need).toBe(t.kind === 'boss' ? 1 : 3); expect(w.state.run.objective).not.toBe(''); }
    }
  });
});

describe('Aufträge im Lauf', () => {
  // je Art einmal vollständig, der Rest zeigt sich in tests/quests.play.ts
  it.each<[string, string]>([['woods_fog', 'w_hang'], ['woods_cutters', 'w_moor'], ['woods_thorns', 'w_bach'], ['woods_hunter', 'w_strasse'], ['woods_stag', 'w_hirsch_2'], ...['woods_fog', 'woods_cutters', 'woods_hunter', 'woods_thorns', 'woods_stag'].map((id) => [id, `q_${id}`] as [string, string])])('%s auf %s lässt sich vom Aufbruch bis zum Portal spielen', (id, site) => {
    const t = texts.find((o) => o.id === id)!, seen: string[] = [], r = playRun({ region: 'woods', seed: 7, cls: 'guardian', level: 5, maxMin: 12, quest: questSpec(t, site, { level: 2 }), watch: (w) => { const o = w.state.run.objective; if (seen.at(-1) !== o) seen.push(o); } }), q = r.w.state.run.quest!;
    expect(r.phase, `${r.stuck} ${JSON.stringify(seen)}`).toBe('victory'); expect(q.complete).toBe(true); expect(q.done).toBe(q.need); expect(!!r.w.state.run.bossDown).toBe(t.kind === 'boss');
    if (t.kind !== 'boss') { expect(seen.at(-1)).toBe('Kehrt durch das Portal heim'); expect(r.w.state.run.bossId).toBe(0); } if (t.then) expect(seen).toContain(t.then);
  });
  it('kennt Teile aus früheren Versuchen und Reesas Hilfe', () => {
    const t = texts.find((o) => o.id === 'woods_cutters')!, w = new World({ ...spec('woods', 3), quest: questSpec(t, 'w_moor', { have: 2, help: true }) }), p = w.addPlayer(setupFor()), before = p.potions; const ev = run(w, 1), q = w.state.run.quest!;
    expect([q.done, q.marks.map((m) => m.done)]).toEqual([2, [true, true, false]]); expect(p.potions).toBe(before + 1); expect(ev.some((e) => e.type === 'dialog' && e.dialog.title === 'Reesas Hilfe')).toBe(true);
    expect(w.state.interactables.filter((i) => i.kind === 'npc' && i.data.caged)).toHaveLength(1);
  });
  it('Befreite folgen, der gejagte Gegner flieht zweimal und behält seine Wunden', () => {
    const t = texts.find((o) => o.id === 'woods_greymaw')!, hp: number[] = []; let last = 0; const r = playRun({ region: 'woods', seed: 5, cls: 'arcanist', level: 5, maxMin: 12, quest: questSpec(t, 'w_hoefe', { level: 2 }), watch: (w) => { const id = w.state.run.bossId, a = id ? w.actor(id) : null; if (a && id !== last) { last = id; hp.push(a.hp / a.stats.maxHp); expect(a.name).toBe('Graumähne'); } } });
    expect(r.phase).toBe('victory'); expect(hp).toHaveLength(3); expect(hp[1]).toBeCloseTo(0.66, 1); expect(hp[2]).toBeCloseTo(0.33, 1);
  });
});
