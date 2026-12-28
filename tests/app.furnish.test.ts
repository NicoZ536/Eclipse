/** Requisiten im Voraus: Sie warten auf die Karte des Kartenhelfers und sind gleich danach an der Reihe, eine nach der anderen. */
import { expect, it, vi } from 'vitest';
import type { PropsJob } from '../src/app/props';
import { make } from './app.kit';
import { charts } from '../src/app/charts';

it('der Requisitenhelfer lädt schon, während die Karte entsteht, und bekommt sie, sobald sie da ist', () => {
  const a = make(), jobs: PropsJob[] = [], done: (() => void)[] = [], pack = new ArrayBuffer(8); let woken = 0; a.profile.story.flags.prolog_done = 1; a.profile.story.flags.film_seen = 1;
  a.render.perf = { tier: 'low' }; a.props = { busy: false, off: false, has: () => false, focus() {}, settle() {}, stop() {}, wake() { woken++; }, build(j: PropsJob, f: () => void) { jobs.push(j); done.push(f); } }; vi.spyOn(charts, 'off', 'get').mockReturnValue(false); const packOf = vi.spyOn(charts, 'packOf').mockReturnValue(null), tick = () => { for (let i = 0; i < 12; i++) a.frame(1 / 60); };
  a.scoutIn = 0.05; tick(); expect([woken, jobs.length]).toEqual([1, 0]); tick(); expect(woken, 'fragt nicht in jedem Bild').toBe(1);
  packOf.mockReturnValue(pack); charts.landed(); tick(); expect(jobs.length).toBe(1); expect(jobs[0]!.map).toBe(pack); expect(packOf.mock.lastCall![0]).toEqual(jobs[0]!.spec); tick(); expect(jobs.length).toBe(1);
  done[0]!(); tick(); expect(jobs.length, 'nach dem ersten kommt das nächste Gebiet an die Reihe').toBe(2); charts.landed(); tick(); expect(jobs.length, 'ohne Bedarf löst eine Karte nichts aus').toBe(2); vi.restoreAllMocks();
});
