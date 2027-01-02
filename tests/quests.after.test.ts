/** Was mit einem Ziel geschieht, sieht man ihm danach an: Jeder Auftrag sagt, was bleibt; Mitgenommenes steht niemandem im Weg; der Dieb trägt, was fehlt; wer schläft, liegt. */
import { describe, expect, it } from 'vitest';
import type { Interactable, QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questText, questsOf } from '../src/data/chapters';
import { HUNT_QUESTS } from '../src/data/hunts/quests';
import { AFTER_IDS, afterOf } from '../src/data/quests/after';
import { World } from '../src/sim/World';
import { bodiesNear, bodyDist, syncLoose } from '../src/sim/colliders';
import { generateLevel } from '../src/sim/world/generator';
import { siteOf } from '../src/sim/world/gen/sites';
import { beatAt } from '../src/sim/world/quests/beats';
import { ruinOf, unlit } from '../src/render/environment/objects/aftermath';
import { propGeometry } from '../src/render/props';
import { createNpcFigure, hasNpc } from '../src/render/figures';
import { hasFigure } from '../src/render/figures/packs';
import { modelIdOf, useNpcs } from '../src/render/environment/objects/npc';
import { THEMES } from '../src/render/environment/theme';
import { run, setupFor, spec } from './helpers';

const ALL = Object.values(CHAPTERS).flatMap(questsOf), at = (id: string, n: number): QuestSpec => { const t = questText(id)!; return { id, kind: t.kind, step: 'free', stage: 0, level: 10, site: t.sites[0]!, have: n } as QuestSpec; };
const level = (id: string) => ({ ...spec(siteOf(questText(id)!.sites[0]!)!.region, 11), quest: at(id, 0) });
const goal = (l: readonly Interactable[], n: number) => l.find((i) => i.kind === 'quest' && i.data.n === n)!;
const near = (w: World, i: { x: number; z: number }) => Math.min(99, ...bodiesNear(w.map, i.x, i.z).map((b) => bodyDist(b, i.x, i.z)));
/** Welt, in der die Helden am Ziel `n` stehen und der Ablauf läuft */
function arrive(id: string, n: number) { const w = new World(level(id)), p = w.addPlayer(setupFor('guardian')); run(w, 0.2); const r = beatAt(w, n)!.room, s = w.freeSpot(r.x, r.z, 0.5); for (const h of [p]) { h.stats.maxHp = h.hp = 1e7; h.x = h.px = s.x; h.z = h.pz = s.z; } run(w, 0.5); return { w, b: beatAt(w, n)! }; }

describe('Ziele nach dem Abschluss', () => {
  it('jeder Auftrag, bei dem man etwas nimmt, zerstört oder löscht, sagt, was bleibt', () => {
    const open = ALL.filter((q) => ['traces', 'seals', 'hold', 'dark', 'door'].includes(q.kind) && q.mark && !q.mark.lit && !AFTER_IDS.has(q.id)).map((q) => q.id); expect(open).toEqual([]);
    expect([...AFTER_IDS].filter((id) => !questText(id))).toEqual([]);
  });
  it('was „Kiste“ oder „Holz“ heißt, sieht auch so aus', () => {
    const bad = ALL.flatMap((q) => { const p = q.mark?.prompt ?? '', look = q.mark?.look; return (/Brennholz|Holz mit/.test(p) && !/^(firewood|woodpile)$/.test(look!)) || (/Kiste/.test(p) && look !== 'crate') || (/Fass/.test(p) && look !== 'barrel') || (/Truhe/.test(p) && look === 'crate') ? [`${q.id}: ${p} / ${look}`] : []; }); expect(bad).toEqual([]);
  });
  it('die Spur am Boden ist, was der Text nennt', () => {
    const NAMED: [RegExp, string][] = [[/Möwenspur/, 'bird'], [/Krebsspur/, 'crab'], [/Pfotenspur/, 'paw'], [/Hunde haben/, 'paw'], [/Schleifspur/, 'drag'], [/Mehlspur/, 'flour'], [/Papierspur/, 'paper'], [/Holzspän/, 'chips'], [/Honigspur|Harzspur/, 'drops'], [/Farbspur|Spur aus Farbe/, 'paint'], [/nasse.* (Stiefel|Fuß)spur/, 'wet'], [/kleine und große Fußspur/, 'both'], [/(führen|[Ee]ine) kleinen? Fußspur/, 'small']];
    const bad = ALL.flatMap((q) => (q.beats ?? []).flatMap((b, n) => { if (b !== 'clues') return q.acts?.[n]?.trace ? [`${q.id} ${n}: keine Spur`] : []; const o = q.acts?.[n] ?? {}, text = `${o.call ?? ''} ${o.line ?? ''}`, want = NAMED.find(([re]) => re.test(text))?.[1] ?? 'feet'; return want === (o.trace ?? 'feet') ? [] : [`${q.id} ${n}: ${want}`]; })); expect(bad).toEqual([]);
  });
  it('Echtes sieht aus wie das Falsche daneben, sonst gäbe es nichts zu suchen', () => {
    const bad = [...ALL, ...HUNT_QUESTS].filter((q) => q.kind !== 'hunt').flatMap((q) => (q.beats ?? []).flatMap((b, n) => { if (b !== 'clues' || (q.kind === 'captain' && n) || q.id === 'sanctum_painters' /* dort sucht man den Zeichner zwischen seinen Bildern */) return []; const o = q.acts?.[n] ?? {}, real = o.target ?? q.mark?.look, fake = o.look ?? real; return real === fake ? [] : [`${q.id} ${n}: ${real} neben ${fake}`]; })); expect(bad).toEqual([]);
  });
  it('auch die Spur eines Flüchtenden passt zum Text', () => {
    const NAMED: [RegExp, string][] = [[/Stroh/, 'straw'], [/Lampenöl/, 'drops'], [/nassen Spur/, 'wet'], [/Krümel/, 'iron'], [/seitwärts/, 'crab'], [/Pfoten/, 'paw'], [/Schleifspur/, 'drag'], [/Rost!/, 'rust'], [/Würste/, 'sausage']];
    const bad = [...ALL, ...HUNT_QUESTS].filter((q) => q.kind === 'hunt' || q.kind === 'captain').flatMap((q) => { const want = NAMED.find(([re]) => re.test(q.found.join(' ')))?.[1]; return want && want !== q.track ? [`${q.id}: ${want}`] : []; }); expect(bad).toEqual([]);
  });
  it('wer abgeholt wird, trägt seine eigene Gestalt, auch wenn er früher ein Gegner war', () => {
    useNpcs({ has: hasFigure, make: createNpcFigure, ready: hasNpc }); const ids = ALL.flatMap((q) => [...(q.band ?? [])]); expect(ids).toContain('cap_chainer');
    for (const npc of ids) { const id = modelIdOf({ kind: 'npc', data: { npc, n: 0 } }, []); expect([npc, 'npc_' + npc], npc).toContain(id); expect(hasFigure(id!), npc).toBe(true); }
    expect(modelIdOf({ kind: 'npc', data: { npc: 'cap_chainer', n: 0 } }, [])).toBe('cap_chainer');
  });
  it('für Zerstörtes gibt es Trümmer', () => { const bare = ALL.filter((q) => afterOf(q.id, q.kind, 0) === 'broken' && !ruinOf(q.mark!.look)).map((q) => `${q.id} ${q.mark!.look}`); expect(bare).toEqual([]); });
  it('was gelöscht ist, leuchtet nirgends mehr', () => {
    const looks = new Set(ALL.filter((q) => afterOf(q.id, q.kind, 0) === 'out').map((q) => q.mark!.look)); expect(looks.size).toBeGreaterThan(2);
    for (const look of looks) { const hot = propGeometry(look, 0, THEMES.mistsea), cold = unlit(hot), m = cold.getAttribute('aMat'); expect(cold, look).not.toBe(hot); for (const i of cold.index!.array) expect(m.getX(i), look).toBeLessThanOrEqual(0.5); }
  });
  it('Mitgenommenes hält niemanden mehr auf, und ein neuer Lauf auf derselben Karte findet es wieder vor', () => {
    const map = generateLevel(level('sanctum_water')), w = new World(level('sanctum_water'), map), i = goal(w.state.interactables, 0); expect(i.data.after).toBe('gone'); expect(near(w, i)).toBeLessThan(0);
    i.state = 2; syncLoose(w.map, w.state.interactables); expect(near(w, i)).toBeGreaterThan(0); i.state = 0; syncLoose(w.map, w.state.interactables); expect(near(w, i)).toBeLessThan(0);
  });
  it('der Dieb trägt das Ziel fort und lässt es fallen, wo er stürzt', () => {
    const { w, b } = arrive('sanctum_pearls', 1), t = goal(w.state.interactables, 1), home = { x: t.x, z: t.z }, loot = w.state.interactables.find((i) => i.data.role === 'loot')!, a = w.actor(b.mem.id)!;
    expect(t.data.stolen).toBe(true); expect(loot.data.look).toBe(t.data.look); expect(loot.data.back).toBe(a.id); run(w, 2); const d = { x: a.x, z: a.z }; w.damage(null, a, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.1);
    expect(t.data.stolen).toBeUndefined(); expect(w.state.interactables.some((i) => i.data.role === 'loot')).toBe(false); expect(Math.hypot(t.x - d.x, t.z - d.z)).toBeLessThan(2.5); expect(w.state.run.quest!.marks[1]).toMatchObject({ x: t.x, z: t.z });
    if (Math.hypot(t.x - home.x, t.z - home.z) > 2) expect(near(w, home)).toBeGreaterThan(0);
  });
  it('wer schläft, liegt; wer im Stehen schläft oder betet, tut das', () => {
    for (const [id, n, clip] of [['valtheris_names', 0, 'downed'], ['valtheris_knights', 0, 'stun'], ['cit_altars', 0, 'channel']] as const) { const { w, b } = arrive(id, n); const l = (b.mem.ids as number[]).map((i) => w.actor(i)!.anim.clip); expect(l.length, id).toBeGreaterThan(2); if (!b.mem.awake) expect(new Set(l), id).toEqual(new Set([clip])); else expect.fail(`${id}: gleich aufgewacht`); }
  });
  it('wer liegt, liegt auf freiem Boden: nicht in Kisten, Wänden oder auf der Last', () => {
    for (const [id, n] of [['valtheris_chronicle', 1], ['sanctum_pilgrims', 0], ['valtheris_wine', 2], ['woods_graves', 0], ['cit_blankets', 1]] as const) { const { w, b } = arrive(id, n), t = goal(w.state.interactables, n); let hidden = 0, points = 0;
      for (const i of (b.mem.ids ?? []) as number[]) { const a = w.actor(i)!; for (const d of [-1.3, -0.7, 0.7, 1.3]) { const at = { x: a.x + Math.sin(a.facing) * d, z: a.z + Math.cos(a.facing) * d }; points++; if (near(w, at) < 0.1 || Math.hypot(at.x - t.x, at.z - t.z) < 0.7) hidden++; } }
      expect(hidden / Math.max(1, points), id).toBeLessThan(0.1); }
  });
  it('bei der Spurensuche sieht das Echte aus wie das Falsche', () => {
    const bad = ALL.flatMap((t) => (t.beats ?? []).flatMap((b, n) => { const a = t.acts?.[n], real = a?.target ?? t.mark?.look; return b === 'clues' && real && real !== 'cage' && a?.look && a.look !== real ? [`${t.id} ${n + 1}: ${real} unter lauter ${a.look}`] : []; })); expect(bad).toEqual([]);
  });
});
