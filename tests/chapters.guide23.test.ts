/** Kapitel 2 und 3 für Anfänger: Texte passen zum Auftrag, Regeln stehen da, bevor sie wehtun, und kein Geleit bleibt stecken (docs/befunde/anfaenger-kapitel23.md). */
import { describe, expect, it } from 'vitest';
import type { QuestKind, QuestSpec, SimEvent } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { questText } from '../src/data/chapters';
import { howOf, signOf } from '../src/data/chapters/kinds';
import { SPARE } from '../src/data/quests/ward';
import { solidAt } from '../src/sim/movement';
import { navOf } from '../src/sim/ai/nav';
import { World } from '../src/sim/World';
import { healOrb } from '../src/sim/world/api';
import { isTrapped } from '../src/sim/world/rescue';
import { finishQuest, questOf } from '../src/sim/world/quests';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { hero } from './ai.bot';
import { spec } from './helpers';
import { playRun } from './world.bot';

const quest = (region: RegionId, id: string, kind: QuestKind, site: string, level: number, foe?: string): QuestSpec => ({ id, kind, step: 'free', stage: 0, level, site, ...(foe ? { foe } : {}) }) as QuestSpec;
const start = (region: RegionId, q: QuestSpec, seed = 11) => { const w = new World({ ...spec(region, seed), quest: q }), p = hero(w, 'guardian', q.level); w.step(); w.drain(); return { w, p }; };
const toasts = (l: SimEvent[]) => l.flatMap((e) => (e.type === 'toast' ? [e.text] : []));
const run = (w: World, sec: number) => { const out: string[] = []; for (let i = 0; i < sec * 60; i++) { w.step(); out.push(...toasts(w.drain())); } return out; };

describe('Geleit', () => {
  // Karten, auf denen die Werkstatt von Requisiten umstellt ist: Brannoc blieb hier für immer stehen.
  it.each<[string, number, ClassId, number]>([['v_gassen', 156693301, 'guardian', 7], ['v_gassen', 381112, 'guardian', 10], ['v_oben', 396950, 'shade', 10], ['v_gassen', 2139068, 'guardian', 10]])('Brannoc kommt auf %s mit Startwert %i ans Ziel', (site, seed, cls, level) => {
    const r = playRun({ region: 'valtheris', seed, cls, level, boost: 1.6, maxMin: 15, quest: quest('valtheris', 'valtheris_tools', 'escort', site, level) });
    expect(r.stuck).toBe(''); expect(r.phase).toBe('victory');
  }, 120000);
  it('sagt, dass jemand wartet, sobald er wirklich wartet', () => {
    const { w, p } = start('valtheris', quest('valtheris', 'valtheris_tools', 'escort', 'v_koenig', 8)), a = w.actor(w.mem.escort.id)!;
    // Zwischen 11 und 12 m stand er still, und das Ziel zeigte trotzdem weiter
    let ok = false; for (let k = 0; k < 64 && !ok; k++) { const an = (k / 64) * Math.PI * 2, x = a.x + Math.sin(an) * 11.5, z = a.z + Math.cos(an) * 11.5; if (w.room(x, z) < 0) continue; p.x = p.px = x; p.z = p.pz = z; w.state.actors = w.state.actors.filter((e) => e.team !== 'foes'); for (let i = 0; i < 20; i++) { w.step(); if (/wartet auf euch/.test(w.state.run.objective)) ok = true; } } expect(ok).toBe(true);
  });
  it('sagt beim zweiten Sturz, dass der nächste den Auftrag kostet', () => {
    const { w } = start('valtheris', quest('valtheris', 'valtheris_tools', 'escort', 'v_koenig', 8)), said: string[] = [];
    for (let n = 0; n < SPARE; n++) { const a = w.actor(w.mem.escort.id)!; a.hp = 0; a.dead = true; const l = run(w, 0.2); said.push(l.find((t) => /gestürzt/.test(t))!); if (n < SPARE - 1) { w.mem.escort.help = 0; w.mem.escort.id = 0; run(w, 0.2); } }
    expect(said[0]).not.toMatch(/scheitert/); expect(said[1]).toMatch(/Beim nächsten Mal scheitert der Auftrag/);
  });
});

describe('Texte', () => {
  it('spricht beim Portal am Marktplatz nicht von einem Feuer', () => {
    const q = questText('valtheris_market')!, how = howOf(q.kind, q); expect(signOf(q.kind, q).name).toBe('Portal verteidigen'); expect(how).toMatch(/Holt die Kristalle/); expect(how).toMatch(/das Portal/); expect(how).not.toMatch(/Feuer/);
    const f = questText('valtheris_beacon')!; expect(signOf(f.kind, f).name).toBe('Feuer halten'); expect(howOf(f.kind, f)).toMatch(/legt Holz nach/);
  });
  it('erklärt beim Geleit die drei Orte, dass er vorausgeht, und den Ausgang vorn', () => { const how = howOf('escort', undefined); expect(how).toMatch(/drei Orten/); expect(how).toMatch(/geht voraus/); expect(how).toMatch(/zum Ausgang/); });
});

describe('Regeln, bevor sie wehtun', () => {
  it.each([['valtheris_market', 'v_gassen', /Portal wird schwächer/], ['valtheris_beacon', 'v_mauer', /legt nach/]] as const)('%s sagt einmal, dass man nachlegen kann', (id, site, text) => {
    const { w, p } = start('valtheris', quest('valtheris', id, 'hold', site, 9)), m = questOf(w), bowl = () => w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === 2)!;
    for (const n of [0, 1]) { m.marks[n]!.done = true; m.done++; } p.stats.maxHp = p.hp = 1e7; p.x = p.px = bowl().x + 1.6; p.z = p.pz = bowl().z; w.state.actors = w.state.actors.filter((e) => e.team !== 'foes'); run(w, 0.2);
    QUEST_USE.hold!.use(w, bowl(), p); const a = () => w.actor(w.mem.hold.id)!; a().hp = a().stats.maxHp * 0.6; const l = run(w, 0.5).filter((t) => text.test(t)); expect(l).toHaveLength(1);
    a().hp = a().stats.maxHp * 0.5; expect(run(w, 0.5).some((t) => text.test(t))).toBe(false);
  });
  it('Dunkle Stunde: Das erste Portal heißt Aufgeben, und die erste Stufe sagt, was dunkler bedeutet', () => {
    const { w, p } = start('valtheris', quest('valtheris', 'valtheris_rifts', 'dark', 'v_garten', 8)); p.stats.maxHp = p.hp = 1e7;
    expect(w.state.interactables.filter((i) => i.kind === 'exit_portal').map((i) => i.prompt)).toEqual(['Auftrag aufgeben']); w.mem.dark.t = 80; expect(run(w, 0.2).join()).toMatch(/Gegner werden stärker/);
  });
});

describe('Unterwegs', () => {
  it('Nach dem erfüllten Auftrag lauert auf dem Heimweg kein Hinterhalt mehr', () => {
    let before = 0, after = 0;
    for (let seed = 1; seed < 9; seed++) for (const over of [false, true]) {
      const { w, p } = start('sanctum', quest('sanctum', 'sanctum_fishers', 'free', 's_grund', 14), seed); p.stats.maxHp = p.hp = 1e7; if (over) { finishQuest(w, p, 0); w.drain(); }
      for (const r of w.map.rooms) { if (r.type !== 'combat' || r.tags.some((t) => /^mark:|lock/.test(t))) continue; const at = w.freeSpot(r.x, r.z, 0.6); p.x = p.px = at.x; p.z = p.pz = at.z; w.mem.lastKind = 'guard'; const n = run(w, 0.1).filter((t) => t === 'Hinterhalt!').length; if (over) after += n; else before += n; }
    }
    expect(before).toBeGreaterThan(0); expect(after).toBe(0);
  });
  it('Funde und Heilkugeln landen nie in einer Grube oder im Fels', () => {
    // Auf dieser Karte liegt am Feuer eine Grube: Heilkugeln fielen hinein, und niemand kam heran.
    const { w } = start('sanctum', quest('sanctum', 'sanctum_boat', 'hold', 's_becken', 13), 480230805); expect(solidAt(w.map, 156.4, 130.3)).toBe(true);
    for (let i = 0; i < 20; i++) healOrb(w, 156.4, 130.3); expect(w.state.pickups).toHaveLength(20); expect(w.state.pickups.filter((k) => solidAt(w.map, k.x, k.z))).toEqual([]);
  });
  it('Das Portal am Marktplatz steht nicht zugestellt hinter Tischen und dem Stein', () => {
    const far: string[] = []; let checked = 0;
    for (const seed of [1958084061, 3, 4, 5]) for (let k = 0; k < 8; k++) { // der Held steht beim Öffnen rings um den Stein
      const { w, p } = start('valtheris', quest('valtheris', 'valtheris_market', 'hold', 'v_gassen', 9), seed), m = questOf(w), stone = w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === 2)!, a = (k / 8) * Math.PI * 2, at = w.freeSpot(stone.x + Math.sin(a) * 1.9, stone.z + Math.cos(a) * 1.9, 0.5);
      if (isTrapped(w, at)) continue; checked++; // in diese Nische kommt niemand zu Fuß
      for (const n of [0, 1]) { m.marks[n]!.done = true; m.done++; } p.stats.maxHp = p.hp = 1e7; p.x = p.px = at.x; p.z = p.pz = at.z; w.step(); QUEST_USE.hold!.use(w, stone, p); w.step(); w.state.tick++;
      const e = w.state.interactables.find((i) => i.kind === 'exit_portal')!, air = Math.hypot(e.x - p.x, e.z - p.z), way = navOf(w).pathLength(p.x, p.z, e.x, e.z, p.radius); if (way > air * 1.35 + 3) far.push(`${seed}: Luftlinie ${air.toFixed(1)} m, Weg ${way} m`);
    }
    expect(far).toEqual([]); expect(checked).toBeGreaterThan(20);
  });
  it('Im letzten Kampf der Jagd nennt das Ziel den Gegner, bei Siegeln steht da, was an diesem Ort zu tun ist', () => {
    const seen = new Set<string>(); const watch = (w: World) => void seen.add(w.state.run.objective);
    playRun({ region: 'valtheris', seed: 56433, cls: 'guardian', level: 8, boost: 1.6, maxMin: 12, quest: quest('valtheris', 'valtheris_wall', 'hunt', 'v_mauer', 8, 'wall_captain'), watch });
    playRun({ region: 'valtheris', seed: 96028, cls: 'guardian', level: 10, boost: 1.6, maxMin: 12, quest: quest('valtheris', 'valtheris_seals', 'seals', 'v_koenig', 10), watch });
    const l = [...seen]; expect(l).toContain('Bezwingt: Die Mauerhauptfrau'); for (const a of questText('valtheris_seals')!.acts!) if (a?.line) expect(l.some((t) => t.startsWith(a.line!) || (!!a.name && t === `Bezwingt: ${a.name}`)), `${a.line}: ${l.join(', ')}`).toBe(true); expect(l.filter((t) => /^Überlebt|alle Gegner/.test(t))).toEqual([]);
  }, 120000);
});
