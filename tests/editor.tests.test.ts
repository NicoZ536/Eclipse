import { describe, expect, it } from 'vitest';
import type { Actor, WorldState } from '../src/contracts/sim';
import { BLOCKS, type LoadReport, type Report, type TestResult, METRICS, builtIn, compareReports, conditionText, holds, loadSums, newStep, newTest, readReport, readTest, tally } from '../src/editor/modules/tests/shape';
import { readReportFile, reportPage } from '../src/editor/modules/tests/reportview';
import { world } from './helpers';

const env = { since: 0, count: (t: string) => (t === 'hit' ? 2 : 0), errors: 0 };
describe('Bedingungen', () => {
  const { w, p } = world({ empty: true }), s = w.state as WorldState, me = p as Actor;
  it('vergleichen Zahlen, Texte und Ja-Nein', () => { p.hp = p.stats.maxHp / 2; expect(holds({ what: 'health', op: '=', value: 50 }, s, me, env).ok).toBe(true); expect(holds({ what: 'health', op: '>', value: 50 }, s, me, env).ok).toBe(false); expect(holds({ what: 'phase', op: '=', value: 'läuft' }, s, me, env).ok).toBe(true); expect(holds({ what: 'hit', op: '=', value: true }, s, me, env).ok).toBe(true); expect(holds({ what: 'death', op: '=', value: false }, s, me, env).ok).toBe(true); expect(holds({ what: 'clip', op: 'enthält', value: 'ID' }, s, me, env).ok).toBe(true); });
  it('lesen eigene Pfade und halten Unsinn aus', () => { expect(holds({ what: 'eigen:run.phase', op: '=', value: 'active' }, s, me, env).ok).toBe(true); expect(holds({ what: 'eigen:gibt.es.nicht', op: '>', value: 1 }, s, me, env)).toEqual({ ok: false, now: undefined }); expect(holds({ what: 'near', op: '<', value: 3 }, s, undefined, env).ok).toBe(false); });
  it('lassen sich als Satz lesen', () => { expect(conditionText({ what: 'health', op: '>', value: 20 })).toBe('Leben des Spielers über 20 %'); expect(conditionText({ what: 'downed', op: '=', value: false })).toBe('nicht: Spieler liegt am Boden'); for (const k of Object.keys(METRICS)) expect(() => METRICS[k]!.read(s, me, env), k).not.toThrow(); });
});
describe('Prüfungen', () => {
  it('jeder Baustein beschreibt sich und hat für jede Angabe eine Vorgabe', () => { for (const [k, b] of Object.entries(BLOCKS)) { const s = newStep(k as never); expect(b.text(s).length, k).toBeGreaterThan(0); for (const f of b.fields) expect(s[f.key], `${k}.${f.key}`).not.toBeUndefined(); } });
  it('mitgelieferte sind gültig, verschieden und decken alle Bereiche ab', () => { const l = builtIn(); expect(new Set(l.map((t) => t.id)).size).toBe(l.length); expect(new Set(l.map((t) => t.def.name)).size).toBe(l.length); for (const t of l) expect(readTest(JSON.parse(JSON.stringify(t.def))).steps).toHaveLength(t.def.steps.length); });
  it('weisen Fremdes ab und ergänzen Fehlendes', () => { expect(() => readTest({})).toThrow(/keine Prüfung/); const t = JSON.parse(JSON.stringify(newTest())); t.steps[0].kind = 'zauber'; expect(() => readTest(t)).toThrow(/zauber/); const u = JSON.parse(JSON.stringify(newTest())); delete u.steps[0].seed; u.steps[1].is = 5; const r = readTest(u); expect(r.steps[0]!.seed).toBe(7); expect(r.steps[1]!.is).toEqual(BLOCKS.check.make().is); });
});
describe('Berichte', () => {
  const t = (name: string, ok: boolean, ms: number, ticks = 600): TestResult => ({ id: name, name, ok, ms: 10, finds: [], logs: [], steps: [{ title: 'Leistung messen', ok, ms: 5, ticks, text: ok ? '' : 'zu <langsam>', data: { 'Rechenzeit ms': ms } }] }), rep = (...tests: TestResult[]): Report => ({ app: 'eclipse-report', format: 1, name: 'x', at: 0, build: '', tests });
  it('zeigen, was kaputtging, behoben ist und langsamer wurde', () => { const d = compareReports(rep(t('A', true, 10), t('B', false, 5), t('C', true, 5)), rep(t('A', false, 20), t('B', true, 5), t('D', true, 1))); expect(d.map((x) => [x.name, x.tone])).toEqual([['A', 'bad'], ['B', 'good'], ['C', 'same'], ['D', 'same']]); expect(d[0]!.more.join()).toMatch(/Rechenzeit ms: 10 → 20/); expect(d[2]!.now).toBe('nicht gelaufen'); });
  it('fassen Belastungsläufe zusammen und vergleichen sie je Startwert', () => { const run = (seed: number, end: 'Sieg' | 'hängt fest', minutes = 5) => ({ seed, end, minutes, kills: 1, downs: 0, rooms: '', tick: 0.1, text: '', finds: [] }), l = (...runs: ReturnType<typeof run>[]): LoadReport => ({ options: {} as never, runs, ms: 1 }), a = l(run(1, 'Sieg'), run(2, 'Sieg')), b = l(run(1, 'Sieg'), run(2, 'hängt fest')); expect(loadSums(b)).toMatchObject({ won: 50, stuck: 1 }); const d = compareReports({ ...rep(), load: a }, { ...rep(), load: b }); expect(d.find((x) => x.name === 'Siege')!.tone).toBe('bad'); expect(d.at(-1)!.more).toEqual(['Startwert 2: Sieg → hängt fest']); expect(loadSums(l()).won).toBe(0); });
  it('zählen Wiederholungen, statt nur den ersten Lauf zu werten', () => {
    const a = rep(t('A', true, 10), t('A', true, 12), t('A', true, 14)), b = rep(t('A', true, 10), t('A', false, 30), t('A', false, 30)), [d] = compareReports(a, b); expect([d!.was, d!.now, d!.tone]).toEqual(['3 von 3 bestanden', '1 von 3 bestanden', 'bad']); expect(d!.more.join()).toMatch(/Rechenzeit ms: 12 → 30/);
    const [sum] = tally(b.tests); expect([sum!.runs, sum!.passed, sum!.why[0]![1]]).toEqual([3, 1, 2]);
  });
  it('gehen als Seite hinaus und unverändert wieder herein', () => { const r = rep(t('A', false, 10), t('B', true, 5)); expect(readReportFile(reportPage(r))).toEqual(r); expect(readReportFile(JSON.stringify(r))).toEqual(r); });
  it('weisen fremde und beschädigte Dateien verständlich ab', () => {
    for (const [text, why] of [['', /lesbaren/], ['{', /lesbaren/], ['null', /kein Bericht/], ['{"app":"eclipse-report","format":1}', /kein Bericht/], ['{"app":"eclipse-report","format":2,"tests":[]}', /neueren/], ['{"app":"eclipse-report","format":1,"tests":[],"load":{}}', /Angaben/]] as const) expect(() => readReportFile(text)).toThrow(why);
    const r = readReport({ app: 'eclipse-report', format: 1, name: 5, at: 'x', tests: [null, { name: 'A', ok: 'ja', steps: [{ title: 'x', picture: 'javascript:alert(1)', data: { a: 1, b: 'x' } }] }] }); expect(r.tests).toHaveLength(2); expect(r.tests[1]).toMatchObject({ ok: false, steps: [{ data: { a: 1 }, ok: null }] }); expect(r.tests[1]!.steps[0]!.picture).toBeUndefined();
  });
  it('geben fremden Text nicht als Quelltext weiter', () => { const html = reportPage(rep(t('A', false, 1))); expect(html).toContain('zu &lt;langsam&gt;'); expect(html).not.toContain('<langsam>'); });
});
