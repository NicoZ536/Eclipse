/** Fehlersuche Regeln (docs/befunde/fehler-regeln.md): Was dort gefunden wurde, kommt nicht wieder. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import './helpers';
import { arenaWorld, hero } from './ai.bot';
import { spec } from './helpers';
import { NORMAL } from './human';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { GUESTS } from '../src/data/npcs/guests';
import { maera } from '../src/data/npcs/maera';
import { NPCS } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { lure, raiseWard } from '../src/data/quests/ward';
import { newCharacter, newProfile } from '../src/meta/profile';
import { Classes, Enemies } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { navOf } from '../src/sim/ai/nav';
import { lineClear } from '../src/sim/movement';
import { bestiary } from '../src/ui/panels/buildings/library';

beforeAll(() => usePace(true)); afterAll(() => usePace());

describe('Gegner', () => {
  it('greifen an, was sie angreifen sollen, auch wenn der Gegenstand selbst die Sicht verdeckt', () => {
    for (const foe of ['cursed_knight', 'lost', 'ruin_archer'] as const) {
      const w = arenaWorld(); w.map = { ...w.map, props: [{ kind: 'rune_stone', x: 40, z: 35, rot: 0, scale: 1, variant: 0, collide: 0.5 }] }; const p = hero(w, 'guardian', 10); p.x = 40; p.z = 46; p.stats.maxHp = p.hp = 1e7;
      const m = { id: 0, help: 0, spare: 2, share: 1 }, site = raiseWard(w, m, { def: 'ward_site', name: 'Stein', hp: 3, prompt: '', fell: '', lost: '' }, 40, 35), e = w.spawnEnemy(foe, 40, 30, { level: 5 }); e.mem.alert = true; lure(e, m, 0);
      expect(lineClear(w, 40, 32, 40, 35)).toBe(false); expect(lineClear(w, 40, 32, 40, 35, 0.1, true)).toBe(true); expect(lineClear(w, 40, 32, 40, 38, 0.1, true)).toBe(false);
      for (let i = 0; i < 60 * 15; i++) { w.step(); w.drain(); } expect(site.hp, foe).toBeLessThan(site.stats.maxHp);
    }
  });
  it('erscheinen in jeder Welle dort, wo auch der Größte bis zum bewachten Ort kommt', () => {
    const m = MISSIONS.find((x) => x.id === 'valtheris_beacon')!, s = specOf(m, 101), seen = new Set<number>(), shut: string[] = [];
    playRun({ region: 'valtheris', seed: s.seed, cls: 'soulcaller', companion: 'c_guardian', level: m.level + 3, quest: s.quest, bot: NORMAL, watch: (w) => { const at = w.state.actors.find((a) => a.defId === 'ward_fire' && !a.dead); if (!at || w.state.tick % 30) return;
      for (const a of w.state.actors) if (a.team === 'foes' && a.radius > 0.85 && !a.dead && a.mem.alert && !seen.has(a.id)) { seen.add(a.id); if (navOf(w).pathLength(a.x, a.z, at.x, at.z, a.radius) === Infinity) shut.push(`${a.defId} ${a.x.toFixed(1)},${a.z.toFixed(1)}`); } } });
    expect(seen.size).toBeGreaterThan(0); expect(shut).toEqual([]);
  }, 60000);
  it('Riesen bleiben nicht hinter Requisiten eingesperrt, warten aber, solange der Held in einem anderen Raum ist', () => {
    const go = (hx: number, small = false) => { const w = arenaWorld({ r: 16 }), ring = Array.from({ length: 14 }, (_, i) => ({ kind: 'rune_stone' as const, x: 40 + Math.sin((i / 14) * Math.PI * 2) * 4.2, z: 35 + Math.cos((i / 14) * Math.PI * 2) * 4.2, rot: 0, scale: 1, variant: 0, collide: 0.5 })); w.map = { ...w.map, props: ring }; if (small) w.map.rooms = [{ ...w.map.rooms[0]!, r: 8 }];
      const p = hero(w, 'guardian', 10), e = w.spawnEnemy('colossus', 40, 35, { level: 5, roomId: 0 }); e.x = e.px = 40; e.z = e.pz = 35; e.mem.alert = true; p.stats.maxHp = p.hp = 1e7; let out = false; for (let i = 0; i < 60 * 14; i++) { p.x = p.px = hx; p.z = p.pz = 35; e.mem.alert = true; w.step(); w.drain(); out ||= dist(e.x, e.z, 40, 35) > 5; } return out; };
    expect(go(51)).toBe(true); expect(go(51, true), 'Held außerhalb seines Raums: Er wartet').toBe(false);
  });
  it('Nachtfalter flattern nicht ohne Ende vor einer hellen Bahn, die Welle an der Glocke geht zu Ende', () => {
    const m = MISSIONS.find((x) => x.id === 'morning_bell')!, s = specOf(m, 101), r = playRun({ region: m.site.region, seed: s.seed, cls: 'shade', companion: 'c_healer', level: m.level + 3, quest: s.quest, bot: NORMAL, maxMin: 16 });
    expect(r.phase).not.toBe('active');
  }, 60000);
  it('kommen an einer Ecke vorbei, auch wenn der Held dabei umherläuft', () => {
    // Fundstelle: Der Ritter drückte im Hammerwerk ohne Ende gegen einen Amboss, weil jede Bewegung des Helden die Zählung seines Stillstands von vorn begann
    const m = MISSIONS.find((x) => x.id === 'ash_hammer')!, w = new World({ ...spec('ashlands', specOf(m, 101).seed), quest: specOf(m, 101).quest }); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); w.state.gates.forEach((g) => (g.closed = false)); w.state.actors = w.state.actors.filter((a) => a.team !== 'foes');
    const p = hero(w, 'arcanist', 20), e = w.spawnEnemy('cursed_knight', 104.33, 73.45, { level: 20 }); p.stats.maxHp = p.hp = 1e7; e.mem.alert = true; let far = 0;
    for (let i = 0; i < 60 * 20; i++) { p.x = 100 + Math.sin(i / 60) * 4; p.z = 90 + Math.cos(i / 60) * 4; w.step(); w.drain(); far = Math.max(far, dist(e.x, e.z, 104.33, 73.45)); } expect(far).toBeGreaterThan(4);
  }, 30000);
});

describe('Wegweiser', () => {
  it('springt nicht vor und zurück, wenn der Weg am Rand einer Seitenkammer entlangführt', () => {
    // Fundstelle: Am Schlafplatz im Schnee zeigte er in den Raum zurück, aus dem man kam, sobald man ihn streifte. Der Roboter lief dort ohne Ende im Kreis.
    const m = MISSIONS.find((x) => x.id === 'frost_shovels')!, s = specOf(m, 101), seen: string[] = [];
    const r = playRun({ region: m.site.region, seed: s.seed, cls: 'arcanist', companion: 'c_guardian', level: m.level + 3, quest: s.quest, bot: NORMAL, maxMin: 15, watch: (w) => { const g = w.state.run.goal, at = g ? `${w.state.run.objective}|${Math.round(g.x)},${Math.round(g.z)}` : ''; if (at.startsWith('Holt Brennholz') && at !== seen.at(-1)) seen.push(at); } });
    expect(r.phase).not.toBe('active'); for (const at of new Set(seen)) expect(seen.filter((o) => o === at).length, at).toBeLessThan(4);
  }, 60000);
  it('zeigt in der Unterstadt auf Gegner, die einen nicht gehört haben und darum nicht kommen', () => {
    // Fundstelle: Nach dem letzten Klopfen standen vier Lauscher ahnungslos im Raum, der Pfeil zeigte auf die erledigte Stelle, und der Roboter wartete dort ohne Ende
    const m = MISSIONS.find((x) => x.id === 'cellar_knocks')!, s = specOf(m, 202), r = playRun({ region: m.site.region, seed: s.seed, cls: 'arcanist', companion: 'c_guardian', level: m.level + 3, quest: s.quest, bot: NORMAL, maxMin: 15 });
    expect(r.stuck).toBe(''); expect(r.phase).not.toBe('active');
  }, 60000);
});

describe('Meldungen', () => {
  it('stehen nie doppelt da, auch nicht der Dank eines Verbündeten', () => {
    const m = MISSIONS.find((x) => x.id === 'valtheris_camp')!, s = specOf(m, 101); const twice: string[] = []; let thanks = 0;
    playRun({ region: 'valtheris', seed: s.seed, cls: 'guardian', level: m.level + 3, quest: s.quest, watch: (_w, me: Actor, events) => { const now = events.flatMap((e) => (e.type === 'toast' && e.playerId === me.id ? [e.text] : [])); thanks += now.filter((t) => t.startsWith('Der Kundschafter: ')).length; now.forEach((t, i) => { if (now.indexOf(t) !== i) twice.push(t); }); } });
    expect(twice).toEqual([]); expect(thanks).toBe(1);
  }, 60000);
});

describe('Archiv', () => {
  it('nennt jeden Gegner, sobald alles bereist ist, und keiner bleibt für immer unbeschrieben', () => {
    const p = newProfile(); p.characters.push(newCharacter('Bot', 'guardian')); p.story.unlockedRegions = ['hub', ...EXPEDITION_REGIONS];
    for (const e of Enemies.all()) { if (e.boss) p.story.flags[`boss_${e.boss.id}`] = 1; if (e.midboss) p.story.flags[`met_${e.midboss.id}`] = 1; } for (const f of ['talk_jorid_board', 'talk_jorid_done', 'door_lodge', 'talk_guest_lodge']) p.story.flags[f] = 1; p.story.bosses.eclipse_heart = 'wanderer';
    const list = bestiary(p, true); expect(Enemies.all().filter((d) => d.family !== 'dummy' && !list.some((b) => b.def.id === d.id)).map((d) => d.id)).toEqual([]); expect(list.filter((b) => !b.known).map((b) => b.def.id)).toEqual([]);
  });
});

describe('Klassen', () => {
  it('hält jede eine Weile ohne Tränke durch: Alle heilen sich im Kampf ein wenig selbst, keiner hat viel weniger Leben', () => {
    for (const id of ['shade', 'arcanist'] as const) { const c = Classes.get(id); expect(c.base.lifesteal).toBeGreaterThan(0); expect(c.desc).toMatch(/heilt ein wenig\.$/); }
    const at = (id: 'arcanist' | 'soulcaller') => { const c = Classes.get(id); return c.base.maxHp + c.perLevel.maxHp! * 20; }; expect(at('arcanist') / at('soulcaller')).toBeGreaterThan(0.93);
  });
});

describe('Geschichte', () => {
  it('kennt keinen Vornamen zweimal', () => { const names = NPCS.filter((n) => n.id !== 'merchant').map((n) => n.name); expect(new Set(names).size).toBe(names.length); expect(JSON.stringify(MISSIONS.filter((m) => m.chapter === 'morningland').map((m) => m.text))).not.toMatch(/Jost/); });
  it('lässt Maera nicht mehr nach Joren fragen, wenn er schon gefunden ist', () => {
    for (const id of ['talk_maera_after_stag', 'talk_maera_after_guardian']) expect(maera.talks.find((t) => t.id === id)!.until).toBe('done_sanctum_brother');
    expect(maera.talks.find((t) => t.id === 'talk_maera_after_oracle')!.needs).toEqual(['boss_drowned_oracle', 'talk_maera_start']);
  });
  it('lässt Peer genau so viele Wörter zählen, wie er gesagt hat', () => { const t = GUESTS.find((g) => g.id === 'guest_boathouse')!.idle.find((l) => /Wörter/.test(l.text))!.text; expect(t.split('.')[0]!.split(' ')).toHaveLength(8); expect(t).toContain('acht Wörter'); });
});
