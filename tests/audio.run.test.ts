/** Abnahme D2 und D4 an ganzen Läufen der echten Simulation, Spieler und Musik laufen ohne Browser. */
import { describe, expect, it } from 'vitest';
import { BOSS_KEY, KEY } from '../src/audio/music';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { APART, RANK } from '../src/audio/accents';
import { DEATH, ENTRY } from '../src/audio/score';
import { BOSS_IDS, EXPEDITION_REGIONS } from '../src/contracts/ids';
import { lengthOf, listen } from './audio.run';

describe.each([['woods', 60, undefined], ['sanctum', 60, undefined], ['ashlands', 30, 'arcanist']] as const)('Ein Lauf in %s bei %i Bildern', (region, fps, cls2) => {
  const h = listen({ region, seed: 11, cls: 'guardian', cls2, full: true, boost: 1.8 }, fps), boss = BOSS_IDS[EXPEDITION_REGIONS.indexOf(region)]!, bar = h.bar;
  it('wird zu Ende gespielt und durchläuft alle Zustände', () => { expect(h.phase.trim()).toBe('victory'); expect(h.hits).toBeGreaterThan(200); for (const s of ['roam', 'fight', 'high', 'still', 'boss', 'after'] as const) expect(h.time[s] ?? 0, s).toBeGreaterThan(1); });
  it('D2: Kampfmusik steht spätestens 0,9 s nach dem ersten Treffer', () => {
    const waits = h.calls.filter((t, i) => !i || t - h.calls[i - 1]! > 0.9).map((t) => (h.changes.find((c) => c.at >= t && (c.to === 'fight' || c.to === 'high'))?.at ?? Infinity) - t); expect(waits.length).toBeGreaterThanOrEqual(3); expect(Math.max(...waits)).toBeLessThanOrEqual(0.9);
  });
  it('D2: kein Wechsel öfter als alle zwei Takte, nur der Kampfbeginn wartet nicht', () => {
    const near = h.changes.filter((c, i) => i > 0 && c.at - h.changes[i - 1]!.at < bar * 2 - 0.15); for (const c of near) expect(`${c.from}>${c.to}`).toMatch(/>fight$|>boss$|>after$|>end$|^still>gate$/); expect(near.length, 'höchstens ein früher Wechsel je Minute').toBeLessThanOrEqual(h.changes.at(-1)!.at / 60);
    for (const [i, c] of h.changes.entries()) if (c.from === 'fight' || c.from === 'high') if (c.to !== 'boss') expect(c.at - h.changes[i - 1]!.at, `${c.from}>${c.to}`).toBeGreaterThan(bar * 2 - 0.15); // eine Kampfstufe steht immer mindestens zwei Takte
  });
  it('D4: nie zwei Akzente zugleich, Abstand sechs Sekunden, außer ein höherer Rang verdrängt', () => {
    expect(h.accents.length).toBeGreaterThan(10); for (const [i, a] of h.accents.entries()) { expect(MANIFEST.sfx[a.name], a.name).toHaveLength(1); expect(a.at).toBeGreaterThanOrEqual(a.asked - 1e-9); const b = h.accents[i - 1]; if (!b) continue; const over = b.at + lengthOf(b.name) > a.at; expect(a.cut, a.name).toBe(over); if (over || a.at - b.at < APART) expect(RANK[a.kind] > RANK[b.kind] || RANK[a.kind] === 5, `${b.name} > ${a.name}`).toBe(true); }
  });
  it('D4: jeder Akzent in der Tonart des Ortes, im Bosskampf in der des Bosses', () => { const from = h.bosses[0]!.t; for (const a of h.accents) if (!a.kind.startsWith('boss_')) expect(a.name.at(-1), a.name).toBe(a.at > from && a.at < h.bosses.at(-1)!.t ? BOSS_KEY[boss] : KEY[region]); });
  it('D3: Auftritt, Phasen und Tod nach Plan; der neue Abschnitt fällt auf die Eins des Akzents', () => {
    const at = (kind: string) => h.accents.filter((a) => a.kind === kind).map((a) => a.at), when = (what: string) => h.bosses.filter((b) => b.what === what).map((b) => b.t); expect(at('boss_auftritt')[0]! - when('bossIntro')[0]!).toBeCloseTo(ENTRY.accent, 6); expect(at('boss_tod')[0]! - when('bossDown')[0]!).toBeCloseTo(DEATH.chord, 6);
    const phases = h.accents.filter((a) => a.kind === 'boss_phase'); expect(phases.map((a) => a.name)).toEqual([2, 3].map((n) => `ak_boss_phase_${boss}_${n}`)); expect(h.sections.map((s) => s.section)).toEqual([1, 2]);
    for (const [i, s] of h.sections.entries()) { expect(s.dip).toBe(true); expect(phases[i]!.at - when('bossPhase')[i]!).toBeLessThan(0.05); expect(s.jump).toBeCloseTo(phases[i]!.at + SOUNDS[phases[i]!.name]!.one!, 9); expect(PIECES[`boss_${boss}`]!.loops[s.section]).toBeTruthy(); }
  });
  it('kostet je Bild fast nichts', () => { expect(h.ms).toBeLessThan(0.05); });
}, 60_000);
