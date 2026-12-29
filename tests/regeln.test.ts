/** Fehlersuche Regeln (docs/befunde/fehler-regeln.md): Was dort gefunden wurde, kommt nicht wieder. */
import { readFileSync, readdirSync } from 'node:fs';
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
import { breather } from '../src/data/quests/crew';
import { untended } from '../src/sim/party';
import { Classes, Effects, Enemies } from '../src/sim/registry';
import { giveXp, xpFor } from '../src/sim/world/api';
import { lured, scaleEnemy } from '../src/sim/world/director';
import { World } from '../src/sim/World';
import { startFight } from '../src/sim/world/encounters';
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
    const m = MISSIONS.find((x) => x.id === 'valtheris_beacon')!, seen = new Set<number>(), shut: string[] = [];
    for (let n = 1; n < 6 && seen.size < 2; n++) { const s = specOf(m, n * 101); playRun({ region: 'valtheris', seed: s.seed, cls: 'soulcaller', companion: 'c_guardian', level: m.level + 3, quest: s.quest, bot: NORMAL, watch: (w) => { const at = w.state.actors.find((a) => a.defId === 'ward_fire' && !a.dead); if (!at || w.state.tick % 30) return;
      for (const a of w.state.actors) if (a.team === 'foes' && a.radius > 0.85 && !a.dead && a.mem.alert && !seen.has(n * 1e5 + a.id)) { seen.add(n * 1e5 + a.id); if (navOf(w).pathLength(a.x, a.z, at.x, at.z, a.radius) === Infinity) shut.push(`${a.defId} ${a.x.toFixed(1)},${a.z.toFixed(1)}`); } } }); }
    expect(seen.size).toBeGreaterThan(0); expect(shut).toEqual([]);
  }, 180000);
  it('stehen auch in gewöhnlichen Kämpfen nie in einer Nische fest, aus der nur Kleinere herauskommen', () => {
    // Fundstelle: Gruftwächter in „Kasimirs Spur“, bis zum Ende 14 m neben dem Helden
    const m = MISSIONS.find((x) => x.id === 'sands_trail')!, shut: string[] = []; let seen = 0;
    for (const seed of [207, 210, 211]) {
      const s = specOf(m, seed * 101), w = new World({ ...spec('lightsands', s.seed), quest: s.quest }), p = hero(w, 'guardian', 28); p.stats.maxHp = p.hp = 1e9;
      for (const r of w.map.rooms.filter((q) => q.type === 'combat')) for (let k = 0; k < 6; k++) {
        const at = w.freeSpot(r.x, r.z, 0.5); p.x = p.px = at.x; p.z = p.pz = at.z; const f = startFight(w, r.id, { kind: 'ambush', waves: [[{ id: 'tomb_guard' }]] }), a = w.actor(f.ids[0]!)!; seen++;
        if (navOf(w).pathLength(a.x, a.z, p.x, p.z, a.radius) === Infinity) shut.push(`${seed} Raum ${r.id}: ${a.x.toFixed(1)},${a.z.toFixed(1)}`); a.dead = true; w.mem.fights = []; w.state.tick++; // je Tick entstehen nur wenige Wegfelder
      }
    }
    expect(seen).toBeGreaterThan(30); expect(shut).toEqual([]);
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

describe('Begleiter', () => {
  const at = (mate: string | null, quest = true) => { const m = MISSIONS.find((x) => x.id === 'ash_links')!, s = specOf(m, 101), w = new World({ ...spec('ashlands', s.seed), ...(quest ? { quest: s.quest } : {}) }), p = hero(w, 'shade', 22); if (mate) w.addCompanion(p.id, mate as never, 22); return w; };
  it('gleichen aus, dass nur die Heilerin heilt: gleich viele, gleich zähe Gegner, aber schwächere Schläge', () => {
    const foe = (w: World) => { const e = w.spawnEnemy('cursed_knight', 40, 40, { level: 19 }); scaleEnemy(w, e); return e.stats; }, healer = foe(at('c_healer'));
    expect(untended(at('c_healer'))).toBe(1); expect(untended(at('c_guardian'))).toBeCloseTo(0.7); for (const id of ['c_arcanist', 'c_hunter']) expect(untended(at(id))).toBeCloseTo(0.55);
    const knight = foe(at('c_guardian')); expect(knight.maxHp).toBe(healer.maxHp); expect(knight.power).toBeLessThan(healer.power * 0.75); expect(untended(at('c_guardian', false))).toBe(1);
  });
  it('bekommen zwischen zwei Wellen eine Heilkugel, wenn niemand heilt', () => { for (const [mate, n] of [['c_healer', 0], ['c_guardian', 1], ['c_hunter', 1]] as const) { const w = at(mate); breather(w, w.map.spawn); expect(w.state.pickups.filter((p) => p.kind === 'health'), mate).toHaveLength(n); } });
});

describe('Rückwege in alte Gebiete', () => {
  const hp = (id: string, foe: 'drowned' | 'lost') => { const m = MISSIONS.find((x) => x.id === id)!, s = specOf(m, 101), w = new World({ ...spec(m.site.region, s.seed), quest: s.quest }); hero(w, 'guardian', 30); const e = w.spawnEnemy(foe, 40, 40, { level: 20 }), was = e.stats.maxHp; scaleEnemy(w, e); return e.stats.maxHp / was / (1 + 19 * 0.12) / 1.25; };
  it('machen Gegner höchstens doppelt so zäh, im Heiligtum weniger, wie in den Aufträgen dort', () => {
    expect(hp('chain_workshop', 'lost')).toBeCloseTo(2, 1); expect(hp('sea_sailmakers', 'lost')).toBeCloseTo(2, 1); for (const id of ['sea_charts', 'doors_bath']) expect(hp(id, 'drowned'), id).toBeCloseTo(1.65, 1);
  });
});

describe('Trugbilder', () => {
  it('vergehen schnell: Kein Heilzauber holt sie zurück, und der falsche Priester ist in endlicher Zeit besiegt', () => {
    const m = MISSIONS.find((x) => x.id === 'sanctum_liar')!, s = specOf(m, 301 * 101); let seen = 0;
    const r = playRun({ region: 'sanctum', seed: s.seed, cls: 'guardian', companion: 'c_healer', level: m.level + 3, quest: s.quest, maxMin: 15, bot: { ...NORMAL, orbs: true }, watch: (w) => { const l = w.state.actors.filter((a) => a.mem.phantom && !a.dead), real = w.actor(w.state.run.bossId); if (!real) return; for (const o of l) { seen++; expect(o.stats.maxHp).toBeLessThan(real.stats.maxHp * 0.07); } } });
    expect(seen).toBeGreaterThan(0); expect(r.phase).not.toBe('active');
  }, 120000);
});

describe('Texte und Programm', () => {
  it('nennen in Ereignissen genau die Erfahrung, die es gibt, auch nach dem Herz der Eclipse', () => {
    for (const region of ['woods', 'frostcrown'] as const) { const w = new World(spec(region, 7)), p = hero(w, 'guardian', 28); p.setup!.story = ['boss_eclipse_heart']; const told = xpFor(w, p.id, 80); giveXp(w, p.id, 80); expect(w.lootOf(p.id).xp).toBe(told); expect(told).toBeLessThan(30); }
    const dir = 'src/data/events', all = readdirSync(dir).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n'); expect(all).not.toMatch(/scaled\(w, [^)]*\)+\} Erfahrung/); expect(all.match(/xpFor\(w, a\.id/g)!.length).toBeGreaterThan(18);
  });
  it('kennen in den Tabellen der Käfige und Zielszenen nur Aufträge, die es gibt', () => {
    const ids = new Set(MISSIONS.map((m) => m.id)), keys = (f: string, from: string) => { const s = readFileSync(f, 'utf8'), a = s.indexOf(from); return [...s.slice(a, s.indexOf('\n};', a)).matchAll(/\b([a-z]+_[a-z_]+): (?:'|set\()/g)].map((m) => m[1]!); };
    const trades = keys('src/data/chapters/folk.ts', 'const TRADES'), scenes = keys('src/sim/world/quests/dress.ts', 'const VIGNETTES'); expect(trades.length).toBeGreaterThan(25); expect(scenes.length).toBeGreaterThan(20); expect([...trades, ...scenes].filter((k) => !ids.has(k))).toEqual([]);
  });
  it('bestrafen langsame Klassen in der Dunklen Stunde nicht: Allein endet die Gefahr bei 5', () => {
    const m = MISSIONS.find((x) => x.id === 'cit_dark')!, s = specOf(m, 101), w = new World({ ...spec('citadel', s.seed), quest: s.quest }), p = hero(w, 'guardian', 28); p.stats.maxHp = p.hp = 1e9; w.mem.dark = { t: 2000, pack: 99, ids: [], busy: false }; for (let i = 0; i < 5; i++) { w.step(); w.drain(); } expect(w.state.run.quest!.danger).toBe(5);
  });
  it('halten, was der Brunnenschacht verspricht: Ein Stein nimmt späteren Wachen ein Viertel ihrer Leute, Eliten bleiben', () => {
    const w = new World(spec('undercity', 5)), l = Array.from({ length: 8 }, (_, i) => ({ id: 'cellar_dweller' as const, ...(i < 2 ? { elite: ['swift' as const] } : {}) })); expect(lured(w, l)).toHaveLength(8);
    const well = w.addInteractable({ kind: 'event', x: 5, z: 5, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, roomId: 0, data: { event: 'under_well' } }); well.data.stone = true; expect(lured(w, l)).toHaveLength(6); expect(lured(w, l).filter((s) => s.elite)).toHaveLength(2);
  });
  it('lassen „Das letzte Wort“ Zwischengegner nicht auf der Stelle töten', () => {
    const w = arenaWorld(), p = hero(w, 'shade', 20), e = w.spawnEnemy('raven_hunter', p.x, p.z + 2, { level: 20 }); expect(e.midboss).toBeTruthy(); e.hp = e.stats.maxHp * 0.1; e.boss = null; const fx = Effects.get('lg_last_word'); p.mem.lgWord = 0;
    expect(fx.outgoing!({ w, a: p, value: 22, target: e } as never)).toBe(1.4); expect(p.mem.lgWord).toBe(0);
  });
});
