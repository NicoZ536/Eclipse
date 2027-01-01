/** Requisiten im Voraus: Sie warten auf die Karte des Kartenhelfers und sind gleich danach an der Reihe, eine nach der anderen. */
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { larder, PropsAhead, type PropsJob, type PropsWorker } from '../src/app/props';
import { make } from './app.kit';
import { charts } from '../src/app/charts';
import type { MapSpec } from '../src/contracts/sim';

it('der Requisitenhelfer lädt schon, während die Karte entsteht, und bekommt sie, sobald sie da ist', () => {
  const a = make(), jobs: PropsJob[] = [], done: (() => void)[] = [], pack = new ArrayBuffer(8); let woken = 0; a.profile.story.flags.prolog_done = 1; a.profile.story.flags.film_seen = 1;
  a.render.perf = { tier: 'low' }; a.props = { busy: false, off: false, has: () => false, focus() {}, settle() {}, stop() {}, wake() { woken++; }, build(j: PropsJob, f: () => void) { jobs.push(j); done.push(f); } }; vi.spyOn(charts, 'off', 'get').mockReturnValue(false); const packOf = vi.spyOn(charts, 'packOf').mockReturnValue(null), tick = () => { for (let i = 0; i < 12; i++) a.frame(1 / 60); };
  a.scoutIn = 0.05; tick(); expect([woken, jobs.length]).toEqual([1, 0]); tick(); expect(woken, 'fragt nicht in jedem Bild').toBe(1);
  packOf.mockReturnValue(pack); charts.landed(); tick(); expect(jobs.length).toBe(1); expect(jobs[0]!.map).toBe(pack); expect(packOf.mock.lastCall![0]).toEqual(jobs[0]!.spec); tick(); expect(jobs.length).toBe(1);
  done[0]!(); tick(); expect(jobs.length, 'nach dem ersten kommt das nächste Gebiet an die Reihe').toBe(2); charts.landed(); tick(); expect(jobs.length, 'ohne Bedarf löst eine Karte nichts aus').toBe(2); vi.restoreAllMocks();
});
it('während die Zuflucht entsteht, bleibt liegen, was der Helfer für sie schon fertig hat', () => {
  const a = make(); a.profile.story.flags.prolog_done = 1; a.profile.story.flags.film_seen = 1; const kept: string[][] = []; a.render.perf = { tier: 'low' }; a.props = { busy: false, off: false, has: () => true, focus(r: string[]) { kept.push(r); }, settle() {}, stop() {}, wake() {}, build() {} };
  const busy = vi.spyOn(a.loader, 'busy', 'get').mockReturnValue(true); a.scout(); expect(kept).toEqual([]); busy.mockReturnValue(false); a.scout(); expect(kept.length).toBe(1); vi.restoreAllMocks();
});
it('in der Zuflucht arbeitet immer nur ein Helfer, und ihre eigenen Requisiten holt er erst nach einer Weile nach', () => {
  const a = make(), jobs: string[] = [], has = new Set<string>(); let now = 1000; vi.spyOn(performance, 'now').mockImplementation(() => now); a.profile.story.flags.prolog_done = 1; a.profile.story.unlockedRegions = ['woods']; a.render.perf = { tier: 'low' };
  a.props = { busy: false, storing: true, off: false, has: (r: string) => has.has(r), knows: () => false, focus() {}, stop() {}, wake() {}, drop() {}, build(j: PropsJob) { jobs.push(j.spec.regionId); } }; vi.spyOn(charts, 'packOf').mockReturnValue(new ArrayBuffer(8)); vi.spyOn(charts, 'plan').mockReturnValue(undefined);
  a.session = { state: { run: { phase: 'hub' } } }; a.screen = 'game'; a.since = now;
  a.scout(); expect(jobs, 'der vorige legt noch ab').toEqual([]); a.goal = 'woods'; a.scout(); expect(jobs, 'das gewählte Ziel wartet nicht').toEqual(['woods']); a.goal = null; a.props.storing = false; has.add('woods');
  now += 5000; a.scoutIn = 0; a.scout(); expect(jobs.length, 'gleich nach der Ankunft nicht').toBe(1); expect(a.scoutIn).toBeCloseTo(15);
  now += 15000; a.scoutIn = 0; a.scout(); expect(jobs).toEqual(['woods', 'hub']); a.scout(); expect(jobs.length, 'nur einmal').toBe(2); vi.restoreAllMocks();
});
it('führt ein Gang ins nächste Gebiet, entstehen Karte und Requisiten schon, während der Sieg im Bild steht, und für genau die Karte, die dann kommt', () => {
  const a = make(); a.profile.story.flags.prolog_done = 1; a.render.perf = { tier: 'low' }; a.startExpedition('woods', 'wanderer'); const s = a.session, jobs: PropsJob[] = [], specs: MapSpec[][] = [];
  a.props = { busy: false, storing: false, off: false, has: () => false, rich: () => false, knows: () => false, focus() {}, stop() {}, wake() {}, *settling() {}, build(j: PropsJob) { jobs.push(j); } }; vi.spyOn(charts, 'packOf').mockReturnValue(new ArrayBuffer(8)); vi.spyOn(charts, 'plan').mockImplementation((l) => { specs.push(l); }); vi.spyOn(charts, 'seed').mockReturnValue(77);
  a.scoutIn = 0; for (let i = 0; i < 30; i++) a.frame(1 / 60); a.scout(); expect([jobs.length, specs.length], 'im Lauf ruhen die Helfer').toEqual([0, 0]);
  s.state.run.onward = 'valtheris'; for (let i = 0; i < 30; i++) a.frame(1 / 60); expect(jobs.length, 'auch mit Ziel nicht, solange gespielt wird').toBe(0);
  s.state.run.phase = 'victory'; for (let i = 0; i < 12; i++) a.frame(1 / 60); expect(jobs.length).toBe(1); expect(specs.at(-1)).toEqual([jobs[0]!.spec]); expect(jobs[0]!.spec).toMatchObject({ regionId: 'valtheris', seed: 77, tunnel: { from: 'woods' } }); expect(jobs[0]!.keep, 'legt nichts Neues ab, das kostete gerade jetzt Speicher').toBe(false);
  const entered: MapSpec[] = [], enter = a.enterWorld.bind(a); a.enterWorld = (v: unknown, m: unknown, r: unknown, spec: MapSpec) => { entered.push(spec); return enter(v, m, r, spec); }; a.profile.story.unlockedRegions = ['woods', 'valtheris']; a.pushOn(s, 'valtheris'); expect(entered).toEqual([jobs[0]!.spec]); vi.restoreAllMocks();
});
it('in der Gruppe baut der Helfer genau die Karte vor, die der Dienst nennt, am Feuer wie beim Sieg vor dem Gang, und ohne Nennung nichts', () => {
  const a = make(), jobs: PropsJob[] = [], specs: MapSpec[][] = [], asked: string[] = [], way = (regionId: string, seed: number) => ({ regionId, seed, difficulty: 'wanderer', buildings: {}, tunnel: { from: 'woods' } }) as unknown as MapSpec, told = (spec: MapSpec) => a.line.h.aimed({ t: 'aim', region: spec.regionId, spec }); a.render.perf = { tier: 'low' }; a.render.expect = (r: string) => asked.push(r);
  a.props = { busy: false, storing: false, off: false, has: () => false, knows: () => false, focus() {}, stop() {}, wake() {}, drop() {}, build(j: PropsJob) { jobs.push(j); } }; vi.spyOn(charts, 'packOf').mockReturnValue(new ArrayBuffer(8)); vi.spyOn(charts, 'plan').mockImplementation((l) => { specs.push(l); });
  a.session = { role: 'client', state: { run: { phase: 'victory', onward: 'valtheris' } } }; a.screen = 'game'; a.scout(); expect([jobs.length, specs.length], 'ohne Startwert wäre es die falsche Karte').toEqual([0, 0]);
  const on = way('valtheris', 41); told(on); a.scout(); expect(asked).toEqual(['valtheris']); expect(specs.at(-1)).toEqual([on]); expect(jobs.map((j) => j.spec)).toEqual([on]); expect(jobs[0]!.keep).toBe(false);
  a.session = { role: 'solo', state: { run: { phase: 'hub' } } }; const join = way('woods', 42); told(join); expect(a.session.reach[0]).toBe('woods'); a.scout(); expect(specs.at(-1)![0]).toBe(join); expect(jobs.at(-1)!.spec).toBe(join); a.aim('woods'); expect(a.nextOf('woods'), 'selbst gewählt gilt wieder die eigene Karte').not.toBe(join); vi.restoreAllMocks();
});
it('hinter dem Anfangsfilm baut kein Helfer Karte und Requisiten noch einmal, die die entstehende Welt schon übernommen hat', () => {
  const a = make(); const jobs: PropsJob[] = []; a.render.perf = { tier: 'low' }; a.props = { busy: false, storing: false, off: false, has: () => false, knows: () => false, focus() {}, stop() {}, wake() {}, build(j: PropsJob) { jobs.push(j); } }; vi.spyOn(charts, 'packOf').mockReturnValue(new ArrayBuffer(8)); const plan = vi.spyOn(charts, 'plan').mockReturnValue(undefined), first = { ...a.specOf('woods', 'wanderer', 11), scene: 'prolog' };
  a.prolog = { going: false, filming: true, first, stop() {} }; a.screen = 'film'; a.scout(); expect([jobs.length, plan.mock.calls.length], 'nur ein Film ohne Ziel dahinter').toEqual([1, 1]);
  a.prolog.going = true; a.scout(); expect([jobs.length, plan.mock.calls.length]).toEqual([1, 1]); a.prolog.going = false; a.screen = 'title'; a.scout(); expect(jobs.length, 'am Titel wie immer').toBe(2); vi.restoreAllMocks();
});
it('ist der Vorrat zu, wie im Editor und in der Testfassung, fragt ihn der Helfer nicht und legt nichts hinein', () => {
  const said: (PropsJob | { soon: string })[] = [], ahead = new PropsAhead(() => ({ postMessage: (m) => said.push(m), terminate() {}, onmessage: null, onerror: null }) satisfies PropsWorker), job = { spec: { regionId: 'woods' }, map: new ArrayBuffer(8), q: { tier: 'low', shadows: false, detail: 0.5 }, files: true, keep: true } as unknown as PropsJob;
  larder.shut = true; try { ahead.wake('woods|low'); ahead.build(job); expect(said).toEqual([{ ...job, keep: false }]); ahead.stop(); ahead.drop('woods'); } finally { larder.shut = false; }
  ahead.wake('woods|low'); ahead.build(job); expect(said.slice(1)).toEqual([{ soon: 'woods|low' }, job]); ahead.stop();
});
it('Editor und Testfassung schließen den Vorrat, bevor das Spiel entsteht', () => {
  const at = (file: string, first: string, then: string) => { const text = readFileSync(file, 'utf8'), a = text.indexOf(first); expect(a, file).toBeGreaterThan(0); expect(text.indexOf(then), file).toBeGreaterThan(a); };
  at('src/editor/game/boot.ts', 'larder.shut = true', 'new App('); at('src/main.ts', 'larder.shut = !!mark?.probe', 'new App(');
});
