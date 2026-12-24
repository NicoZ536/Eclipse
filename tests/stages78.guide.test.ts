/** Etappe 7 und 8 aus Sicht von jemandem, der alles davor gespielt hat: Reihenfolge der Gespräche, Regeln vor dem Schaden, ein richtiger Schluss (docs/befunde/anfaenger-etappe78.md). */
import { DIFFICULTY_TEXT } from '../src/ui/core/format';
import { talkFilm } from '../src/app/chapterFilm';
import { SCRIPTS } from '../src/film/script';
import { describe, expect, it } from 'vitest';
import { GROUND, type BossId, type RegionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { BTN } from '../src/contracts/sim';
import { npcById } from '../src/data/npcs';
import { VISIONS } from '../src/data/story/visions';
import { gateOpen, type TalkDef } from '../src/data/story/types';
import { Regions } from '../src/sim/registry';
import { World as Sim } from '../src/sim/World';
import { chimes, ringChime } from '../src/sim/world/noise';
import { giveStages, takeStages } from '../src/sim/world/carry';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { startFight } from '../src/sim/world/encounters';
import { arenaWorld, hero } from './ai.bot';
import { setupFor, spec } from './helpers';

const BEFORE = ['prolog_done', 'boss_hollow_stag', 'boss_fallen_guardian', 'boss_drowned_oracle', 'boss_ash_tyrant', 'boss_eclipse_heart', 'story_ending_sunrise', 'boss_frost_nurse', 'boss_light_keeper', 'boss_chain_father', 'boss_chain_daughter', 'boss_fleet_captain', ...Array.from({ length: 12 }, (_, k) => `links_${k + 1}`)];
const LATE = /_(underway|under|morningway|lantern)$|talk_\w+_(morning|early)$|shepherd|vision_(under|sunrise)/;
/** Alles Ältere gelesen */
const read = () => [...['veyra', 'brannoc', 'ysolde', 'maera', 'corvin', 'talla'].flatMap((n) => npcById(n)!.talks), ...VISIONS].map((t) => t.id).filter((id) => !LATE.test(id));
/** Reihenfolge, in der eine Figur erzählt, was sie bei diesem Stand zu erzählen hat */
function told(list: TalkDef[], flags: string[]): string[] { const known = new Set(flags), before = new Set(flags), out: string[] = []; for (;;) { const t = list.find((q) => !known.has(q.id) && gateOpen(q, known, before)); if (!t) return out; out.push(t.id); known.add(t.id); } }
const hub = (flags: string[]) => { const w = new Sim(spec('hub', 5)), p = w.addPlayer({ ...setupFor('guardian', { level: 30 }), story: flags }); for (let i = 0; i < 90; i++) w.step(); return { w, p }; };
const goalAt = (w: World) => w.state.interactables.find((i) => Math.hypot(i.x - w.state.run.goal!.x, i.z - w.state.run.goal!.z) < 0.01);

describe('Gespräche', () => {
  const osric = () => [...BEFORE, ...read(), 'boss_town_crier', 'boss_councilman'];
  it.each(['veyra', 'ysolde', 'brannoc'])('%s erzählt erst von der Unterstadt und schickt danach ins Land im Morgen', (id) => {
    const extra = id === 'veyra' ? [] : ['talk_veyra_morningway'], l = told(npcById(id)!.talks, [...osric(), ...extra]), under = l.indexOf(`talk_${id}_under`), next = l.findIndex((t) => /morningway|lantern/.test(t));
    expect(under).toBeGreaterThanOrEqual(0); expect(next).toBeGreaterThan(under);
  });
  it('Reesas Bitte beginnt nicht mit einer alten Nachricht über die Hauptleute', () => { const t = npcById('veyra')!.talks.find((q) => q.id === 'talk_veyra_morningway')!; expect(JSON.stringify(t.steps.a)).not.toMatch(/Hauptleute/); });
  it('Reesa sagt schon vor der Reise, dass man in der Unterstadt leise sein muss', () => {
    const t = npcById('veyra')!.talks.find((q) => q.id === 'talk_veyra_underway')!; expect(Object.values(t.steps).map((s) => s.text).join(' ')).toMatch(/leise/);
  });
});

describe('Der Schluss', () => {
  const done = () => [...BEFORE, ...read(), 'boss_town_crier', 'boss_councilman', 'boss_cloth_weaver', 'boss_house_steward', 'talk_veyra_underway', 'talk_veyra_under', 'talk_veyra_morningway', 'vision_under'];
  it('Erst erzählt Reesa, dann führt das Ziel ans Feuer zum gemeinsamen Sonnenaufgang', () => {
    const a = hub(done()); expect(a.w.state.run.objective).toBe('Sprecht mit Reesa am Portal');
    const b = hub([...done(), 'talk_veyra_morning', 'talk_veyra_early']); expect(b.w.state.run.objective).toBe('Setzt euch ans Feuer'); expect(goalAt(b.w)?.data.hub).toBeTruthy(); expect(told(VISIONS, [...done(), 'talk_veyra_morning'])).toContain('vision_sunrise');
  });
  it('Reesa geht am Ende nicht ohne euch, und der ganze Hof ist dabei', () => {
    const reesa = npcById('veyra')!.talks.find((q) => q.id === 'talk_veyra_morning')!, end = VISIONS.find((v) => v.id === 'vision_sunrise')!; expect(reesa.steps.wish!.text).toMatch(/diesmal kommt ihr mit/);
    const text = [...Object.values(end.steps).map((s) => s.text), ...SCRIPTS.m_close.captions.map((c) => c.text)].join(' '); expect(talkFilm('vision_sunrise_3'), 'das Bild am Feuer geht in den Film über').toBe('m_close'); for (const n of ['Reesa', 'Brannoc', 'Ysolde', 'Maera', 'Corvin', 'Talla', 'Albrecht']) expect(text).toContain(n);
  });
  it('Danach nennt das Ziel den frühen Morgen, solange dort noch Aufgaben warten', () => {
    const flags = [...done(), 'talk_veyra_morning', 'talk_veyra_early', 'vision_sunrise', 'vision_linn_morning']; expect(hub(flags).w.state.run.objective).toMatch(/Am frühen Morgen/);
    expect(hub([...flags, 'early_woods', 'early_valtheris', 'early_sanctum', 'early_ashlands', 'early_citadel']).w.state.run.objective).not.toMatch(/Am frühen Morgen/);
  });
});

describe('Letzte Worte der Zwischenbosse', () => {
  // Der Sieg stand schon im Spielstand, bevor sie sprachen: Beim ersten Mal kam der Satz für Wiederholungen, und die Auflösung der Geschichte fehlte.
  const MINIS = [['town_crier', 'undercity'], ['cloth_weaver', 'morningland'], ['snow_warden', 'frostcrown'], ['chain_marshal', 'lightsands']] as const;
  const last = (id: BossId, region: RegionId, story: string[]) => {
    const w = new Sim(spec(region, 6)), p = w.addPlayer({ ...setupFor('guardian', { level: 30 }), story }), r = w.map.rooms.find((q) => q.type === 'elite')!, at = w.freeSpot(r.x, r.z, 0.6), out: string[] = []; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); p.stats.maxHp = p.hp = 1e7; p.x = p.px = at.x; p.z = p.pz = at.z;
    startFight(w, r.id, { kind: 'key', waves: [[{ id }]] }); const go = (sec: number) => { for (let i = 0; i < sec * 60; i++) { w.step(); for (const e of w.drain()) if (e.type === 'bark') out.push(e.text); } }; go(6); const b = w.state.actors.find((a) => a.defId === id)!; expect(b).toBeTruthy(); for (let i = 0; i < 900 && !b.dead; i++) { b.hp = Math.min(b.hp, 1); const q = w.inputs.get(p.id)!; p.x = p.px = b.x; p.z = p.pz = b.z + b.radius + 1; q.aimX = b.x; q.aimZ = b.z; q.buttons = i % 30 < 15 ? BTN.attack : 0; go(1 / 60); } /* ein echter Treffer mitten im Takt */ expect(b.dead).toBe(true); go(6); return out;
  };
  it.each(MINIS)('%s löst beim ersten Sieg seine Geschichte auf', (id, region) => { const l = last(id, region, ['prolog_done']); for (const t of BOSS_LINES[id].first.death) expect(l).toContain(t.text); for (const t of BOSS_LINES[id].again.death) expect(l).not.toContain(t.text); });
  it.each(MINIS)('%s spricht beim nächsten Mal wie zu Bekannten', (id, region) => { const l = last(id, region, ['prolog_done', `boss_${id}`]); expect(BOSS_LINES[id].again.death.some((t) => l.includes(t.text))).toBe(true); });
});

describe('Regeln, bevor sie wehtun', () => {
  const fight = (id: BossId, region: RegionId, team = 1) => {
    const level = Regions.get(region).level, w = arenaWorld({ region, seed: 5, r: 17 }), ps = Array.from({ length: team }, () => hero(w, 'guardian', level)); for (const p of ps) p.stats.maxHp = p.hp = 1e7; const b = w.spawnEnemy(id, 40, 31, { level, roomId: 0 }); w.state.run.bossId = b.id; const said: string[] = [];
    const go = (sec: number) => { for (let t = 0; t < sec * 60; t++) { for (const p of ps) p.hp = p.stats.maxHp; w.step(); for (const e of w.drain()) if (e.type === 'toast') said.push(e.text); } }; return { w, ps, b, said, go };
  };
  it.each([[1, 'zwei'], [2, 'drei'], [3, 'vier']] as const)('Osric hinter Ketten, %i Spieler: Das Spiel sagt sofort, dass %s Glocken läuten müssen', (team, n) => {
    const f = fight('councilman', 'undercity', team); f.go(4); f.b.hp = f.b.stats.maxHp * 0.3; for (let i = 0; i < 60 && !f.b.mem.shut; i++) { f.b.hp = Math.min(f.b.hp, f.b.stats.maxHp * 0.3); f.go(1); }
    expect(f.b.mem.shut).toBeTruthy(); const l = f.said.filter((t) => new RegExp(`Läutet ${n} Glocken`).test(t)); expect(l.length).toBeGreaterThan(0);
    for (const i of chimes(f.w).slice(0, team + 1)) ringChime(f.w, i); f.go(0.3); expect(f.b.mem.shut).toBeFalsy(); // die genannte Zahl reicht wirklich
  });
  it('Osric an der Tür: Das Spiel sagt, wozu die Glocke gut ist', () => {
    const f = fight('councilman', 'undercity'); f.go(4); for (let i = 0; i < 90 && !f.said.some((t) => /Die Leute laufen/.test(t)); i++) { f.b.hp = f.b.stats.maxHp * 0.6; f.go(1); } expect(f.said.find((t) => /Die Leute laufen/.test(t))).toMatch(/rennen sie ihn um/);
  });
  it('Wenzel: Beim ersten Ausrufen sagt das Spiel, dass Stillstehen hilft, und nur einmal', () => { const f = fight('town_crier', 'undercity'); f.go(90); expect(f.said.filter((t) => /Bleibt still stehen/.test(t))).toHaveLength(1); });
  it.each([['house_steward', /Je heller/], ['cloth_weaver', /ins Licht/]] as const)('%s: Das Spiel nennt die Lichtregel einmal zu Beginn', (id, text) => { const f = fight(id, 'morningland'); f.go(8); expect(f.said.filter((t) => text.test(t))).toHaveLength(1); f.go(20); expect(f.said.filter((t) => text.test(t))).toHaveLength(1); });
  it('Unterstadt: Wer zum ersten Mal gehört wird, erfährt vor dem Angriff, wie man leise ist; nach einem Umzug nicht noch einmal', () => {
    const w = new Sim(spec('undercity', 4)), p = w.addPlayer(setupFor()), r = w.map.rooms.find((q) => q.type === 'combat')!, said: [string, boolean][] = []; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); w.map.ground.fill(GROUND.stone);
    const at = w.freeSpot(r.x, r.z, 0.6), near = w.freeSpot(at.x + 6, at.z, 0.5, at); p.x = p.px = at.x; p.z = p.pz = at.z; const foe = w.spawnEnemy('cellar_dweller', near.x, near.z, { level: 1, look: 'none', roomId: r.id });
    for (let t = 0; t < 240; t++) { const i = w.inputs.get(p.id)!; i.mx = Math.floor(t / 10) % 2 ? 1 : -1; w.step(); for (const e of w.drain()) if (e.type === 'toast' && /seid ihr leise/.test(e.text)) said.push([e.text, !!foe.mem.alert]); }
    expect(said).toHaveLength(1); expect(said[0]![1]).toBe(false); const raw = giveStages(w, p), w2 = arenaWorld({ region: 'undercity', seed: 3, r: 17 }), q = hero(w2, 'guardian', 27); takeStages(w2, q, raw, 60); expect(w2.mem.noiseTold).toBe(true);
  });
  it('Portal: Die leichteste Stufe spricht auch bei späten Gebieten nicht vom Anfang', () => { expect(DIFFICULTY_TEXT.wanderer).toMatch(/ersten Besuch/); expect(DIFFICULTY_TEXT.wanderer).not.toMatch(/Anfang/); });
});
