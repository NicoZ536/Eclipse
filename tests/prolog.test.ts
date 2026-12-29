import { describe, expect, it } from 'vitest';
import { traitLines } from '../src/meta/stats';
import { CLASS_IDS } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import { angleTo, dist } from '../src/core/math';
import { STEPS } from '../src/sim/world/prolog/steps';
import { flowOf, roadOf } from '../src/sim/world/prolog/flow';
import { PROLOG_RESTS } from '../src/sim/world/prolog';
import { at } from '../src/sim/world/gen/prolog_sites';
import { knockDown } from '../src/sim/combat/downed';
import { prologLines, CHIEF } from '../src/data/prolog/lines';
import { foundId, foundWeapon } from '../src/data/prolog/reward';
import { Classes } from '../src/sim/registry';
import { input } from './helpers';
import { playProlog, prologWorld } from './prolog.bot';

const ALL = STEPS.map((s) => s.id);
describe('Erste Mission: Ablauf', () => {
  for (const cls of CLASS_IDS) for (const skill of ['novice', 'able'] as const) it(`${cls} kommt durch (${skill})`, () => {
    for (const seed of [1, 7]) { const r = playProlog({ cls, skill, seed }); expect(r.phase).toBe('victory'); expect(r.steps.map((s) => s.id)).toEqual(ALL); expect(r.sec).toBeGreaterThan(120); expect(r.sec).toBeLessThan(420); }
  }, 60000);
  it('geht auch ohne Gefährten', () => { const r = playProlog({ mate: null, cls: 'arcanist', skill: 'novice' }); expect(r.phase).toBe('victory'); }, 30000);
  it('gleiche Eingaben, gleicher Verlauf', () => {
    const run = () => { const r = playProlog({ cls: 'shade', seed: 3, maxSec: 110 }); return JSON.stringify([r.steps, r.falls, r.hints, r.w.state.actors.map((a) => [a.id, a.x, a.z, a.hp])]); }; expect(run()).toBe(run());
  }, 30000);
  it('an jedem Rastpunkt geht es weiter, die gefundene Waffe ist dabei', () => {
    for (let rest = 1; rest <= PROLOG_RESTS; rest++) {
      const { w, p } = prologWorld({ rest }), i = STEPS.findIndex((s) => s.rest === rest); expect(w.state.run.prolog!.rest).toBe(rest); expect(flowOf(w).i).toBe(i); expect(dist(p.x, p.z, at(...STEPS[i]!.back).x, at(...STEPS[i]!.back).z)).toBeLessThan(2);
      expect(w.state.pickups.some((q) => q.item?.uid === foundId(p.setup!.classId))).toBe(rest > 2); const r = playProlog({ rest, seed: 2 }); expect(r.phase).toBe('victory'); expect(r.steps[0]!.id).toBe(ALL[i]);
    }
  }, 60000);
});

describe('Erste Mission: niemand bleibt hängen', () => {
  it('ein Sturz an jeder Stelle führt zurück an den sicheren Platz, die Gegner werden schwächer', () => {
    const hit = new Set<string>(), back: string[] = [];
    const r = playProlog({ cls: 'guardian', seed: 4, mate: 'c_arcanist', also: (w, p) => {
      const f = flowOf(w), id = STEPS[f.i]!.id; if (id === 'many' || hit.has(id) || p.downed || (f.on < 1 && f.t < 4)) return; hit.add(id); back.push(id); knockDown(w, p); const mate = w.heroes.find((h) => h.kind === 'companion')!; if (!mate.downed) knockDown(w, mate);
    }, watch: (w) => { const f = flowOf(w); if (f.down > 0) f.s.sawDown = true; } });
    expect(r.phase).toBe('victory'); expect(back.length).toBeGreaterThanOrEqual(8); for (const id of back) expect(r.falls[id]).toBe(1); expect(r.w.lootOf(r.w.players[0]!.id).items.filter((i) => i.uid.startsWith('strasse_')).length).toBe(1);
  }, 60000);
  it('beim zweiten Anlauf haben die Gegner weniger Leben', () => {
    const { w, p } = prologWorld({ rest: 4 }), f = flowOf(w); const q = at(230, 1), hp: number[] = [];
    for (let k = 0; k < 2; k++) { for (let i = 0; i < 900 && !(STEPS[f.i]!.id === 'block' && f.on > 0.5); i++) { const g = at(217, 3.6), aim = STEPS[f.i]!.id === 'block' && p.x > 0 ? q : g; const a = angleTo(p.x, p.z, aim.x, aim.z); input(w, p.id, { mx: Math.sin(a), mz: Math.cos(a) }); w.step(); w.drain(); } hp.push(w.state.actors.find((a) => a.team === 'foes')!.stats.maxHp); knockDown(w, p); for (const h of w.heroes) if (!h.downed) knockDown(w, h); for (let i = 0; i < 260; i++) { input(w, p.id, {}); w.step(); w.drain(); } expect(p.downed).toBe(false); expect(p.hp).toBeGreaterThan(p.stats.maxHp * 0.9); expect(w.state.actors.some((a) => a.team === 'foes')).toBe(false); }
    expect(hp[1]!).toBeLessThan(hp[0]!);
  }, 30000);
  it('wer nur herumsteht, bekommt Hilfe statt Stillstand', () => {
    const r = playProlog({ skill: 'novice', cls: 'guardian', seed: 5, also: (w, p) => { if (roadOf(p.x, p.z).u < 22 || STEPS[flowOf(w).i]!.id !== 'crates') return; input(w, p.id, {}); return true; } });
    expect(r.phase).toBe('victory'); expect(r.hints.some((h) => h.hint === 'attack' && h.step === 'crates')).toBe(true); // nach einer Weile räumt der Gefährte die Kisten selbst weg
    const s = prologWorld({}); for (let i = 0; i < 60 * 12; i++) { input(s.w, s.p.id, {}); s.w.step(); s.w.drain(); } expect(s.w.state.run.prolog!.hint).toBe('move');
  }, 30000);
  it('weglaufen und zurückkommen ändert nichts', () => {
    let away = 0; const r = playProlog({ cls: 'shade', skill: 'novice', seed: 6, also: (w, p) => { const f = flowOf(w); if (f.on < 1 || STEPS[f.i]!.id === 'many' || f.s.fled > 420) return; f.s.fled = (f.s.fled ?? 0) + 1; away++; const q = at(...STEPS[f.i]!.back), a = angleTo(p.x, p.z, q.x, q.z); input(w, p.id, { mx: Math.sin(a), mz: Math.cos(a) }); return true; } });
    expect(away).toBeGreaterThan(2000); expect(r.phase).toBe('victory');
  }, 60000);
  it('ein Rat kommt nie erst, wenn die Stelle schon geschafft ist', () => {
    const ADVICE = { crates: 'crates', crates2: 'crates', shieldHint: 'shield', hollowHint: 'hollow', innChest: 'inn', innLever: 'inn', ambushDown: 'ambush' } as const, texts = prologLines('c_guardian'), late: string[] = [];
    for (const cls of ['shade', 'arcanist'] as const) for (const seed of [1, 7]) playProlog({ cls, seed, watch: (w, ev) => { const step = STEPS[flowOf(w).i]!.id; for (const e of ev) if (e.type === 'bark') for (const [id, at] of Object.entries(ADVICE)) if (texts[id as keyof typeof ADVICE].text === e.text && at !== step) late.push(`${id} in ${step}`); } });
    expect(late).toEqual([]);
  }, 60000);
  it('das erste Wort des Gefährten wartet, bis der Name der Mission aus dem Bild ist', () => {
    const at: [string, number][] = [], { w, p } = prologWorld({}); for (let i = 0; i < 60 * 12; i++) { input(w, p.id, i < 60 * 3 ? { mx: -0.7, mz: -0.7 } : {}); w.step(); for (const e of w.drain()) if (e.type === 'bark') at.push([e.text, w.state.time]); }
    expect(at[0]![0]).toBe(prologLines('c_guardian').road.text); expect(at[0]![1]).toBeGreaterThan(4.6);
  });
  it('„Hilf … auf“ weist den Weg zum Gefährten, danach wieder die Straße entlang', () => {
    const off: number[] = []; let after = 0;
    playProlog({ cls: 'guardian', seed: 2, also: (w) => {
      const { goal, objective } = w.state.run, mate = w.state.actors.find((a) => a.kind === 'companion'), id = STEPS[flowOf(w).i]!.id;
      if (w.state.tick % 15 === 0 && /^Hilf /.test(objective ?? '') && mate?.downed) off.push(Math.hypot(goal!.x - mate.x, goal!.z - mate.z)); else if (id === 'cross' && mate) after = Math.max(after, Math.hypot(goal!.x - mate.x, goal!.z - mate.z));
    } }); expect(off.length).toBeGreaterThan(0); expect(Math.max(...off)).toBeLessThan(1.5); expect(after).toBeGreaterThan(3);
  }, 30000);
  it('der Gefährte rafft sich irgendwann selbst auf', () => {
    const r = playProlog({ cls: 'arcanist', seed: 2, also: (w, p) => { if (STEPS[flowOf(w).i]!.id !== 'ambush' || w.state.actors.some((a) => a.team === 'foes' && !a.dead) || !w.heroes.some((h) => h.downed)) return; input(w, p.id, {}); return true; } }); expect(r.phase).toBe('victory');
  }, 30000);
  it('der letzte Kampf endet auch, wenn niemand den Helden treffen kann', () => {
    const r = playProlog({ cls: 'guardian', seed: 2, rest: 4, also: (w, p) => { if (STEPS[flowOf(w).i]!.id === 'many' && flowOf(w).on < 100) p.hp = p.stats.maxHp; } }); expect(r.phase).toBe('victory'); expect(r.w.players[0]!.downed).toBe(true);
  }, 30000);
});

describe('Erste Mission: Hinweise', () => {
  it('wer es schon tut, sieht nichts', () => {
    const { w, p } = prologWorld({ cls: 'guardian' }); for (let i = 0; i < 60 * 5; i++) { input(w, p.id, { mx: -0.7, mz: -0.7 }); w.step(); w.drain(); expect(w.state.run.prolog!.hint).toBeNull(); }
  });
  it('wer irgendwo auf ruhiger Straße stehen bleibt, hört nach einer Weile vom Weiterlaufen; der erste Schritt räumt es weg', () => {
    for (const [rest, u, v0] of [[0, 9, 0.6], [0, 45, 0], [1, 95, 3], [3, 178, -3]] as const) {
      const { w, p } = prologWorld({ cls: 'guardian', rest }), v = w.state.run.prolog!, q = rest ? p : at(u, v0); p.x = p.px = q.x; p.z = p.pz = q.z; let seen = 0;
      for (let i = 0; i < 60 * 20 && !seen; i++) { input(w, p.id, {}); w.step(); w.drain(); if (v.hint) seen = i; } expect(v.hint, `${rest} ${u}`).not.toBeNull();
      if (v.hint !== 'move') continue; for (let i = 0; i < 20; i++) { input(w, p.id, { mx: -0.7, mz: -0.7 }); w.step(); w.drain(); } expect(v.hint).toBeNull();
    }
  });
  it('die Handlung lässt den Hinweis verschwinden', () => {
    const { w, p } = prologWorld({ cls: 'guardian' }), v = w.state.run.prolog!; const q = at(25.8, 3.4); p.x = p.px = q.x; p.z = p.pz = q.z; for (let i = 0; i < 60 * 9 && v.hint !== 'attack'; i++) { input(w, p.id, {}); w.step(); w.drain(); } expect(v.hint).toBe('attack');
    for (let i = 0; i < 40; i++) { input(w, p.id, { buttons: BTN.attack, aimX: 0, aimZ: 0 }); w.step(); w.drain(); } expect(v.hint).toBeNull();
  });
  it('lehrt über die Mission verteilt fast alles, was es gibt', () => {
    const seen = new Set<string>(); for (const [cls, seed] of [['arcanist', 1], ['shade', 2], ['guardian', 3]] as const) for (const h of playProlog({ cls, seed, skill: 'novice' }).hints) seen.add(h.hint); for (const h of ['heavy', 'dodge', 'block', 'revive', 'ultimate']) expect(seen, h).toContain(h);
  }, 60000);
});

describe('Erste Mission: Worte und Lohn', () => {
  it('Zurufe sind kurz, haben eine Stimmung und reden nie von einer Übung', () => {
    const all = [...Object.values(prologLines('c_guardian')), ...Object.values(prologLines('c_arcanist')), ...Object.values(CHIEF)]; for (const l of all) { expect(l.tone, l.text).toBeTruthy(); expect(l.text.length, l.text).toBeLessThanOrEqual(120); expect(l.text).not.toMatch(/tutorial|übung|lektion|taste|drück|klick/i); }
  });
  it('die Waffe aus der Truhe passt zur Klasse, ist besser und immer dieselbe', () => { for (const c of CLASS_IDS) { const a = foundWeapon(c); expect(a).toEqual(foundWeapon(c)); expect(a.weapon).toBe(Classes.get(c).weapons[0]!.type); expect(a.rarity).toBe('uncommon'); expect(traitLines(a).map((t) => t.text)).toEqual(['Dein erster Treffer gegen jeden Gegner verursacht 11 % mehr Schaden.']); } });
});
