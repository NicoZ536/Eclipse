/** Nahstufe: Das feine Netz sitzt auf demselben Skelett wie das Netz der Spielwelt, Filmfiguren tragen ihre eigene Datei. */
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { finishSteps } from '../src/render/figures/core/tables';
import { fixed, pickStage } from '../src/render/figures/core/stages';
import { buildClose, closeReady, forgetClose, offerClose } from '../src/render/figures/nearby';
import type { FigureModel } from '../src/render/figures/model';
import { buildImported } from '../src/render/figures/imported';
import { decodeModel } from '../src/render/imported/format';
import { FILM } from '../tools/modelle/vorbild';

const root = new URL('../src/render/imported/', import.meta.url), names = (dir: string) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4));
const read = (path: string) => { const b = readFileSync(new URL(path, root)); return decodeModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); };
const close = names('close'), play = new Set(names('data')), film = close.filter((n) => n in FILM);

describe('Dateien der Nahstufe', () => {
  it('jede gehört zu einer Figur des Spiels oder des Films', () => {
    expect(close.filter((n) => !play.has(n) && !(n in FILM))).toEqual([]);
    expect(film.sort()).toEqual(Object.keys(FILM).sort());
  });
  it.each(close.filter((n) => play.has(n)))('%s: gleiche Knochen und Lagen wie im Spiel, aber feiner', (name) => {
    const near = read(`close/${name}.bin`), far = read(`data/${name}.bin`);
    expect(near.lists[0].length).toBeGreaterThan(far.lists[0].length * 1.8);
    expect(near.fit?.bones).toEqual(far.fit?.bones);
    // Die Gelenke dürfen sich nicht verschieben, sonst springt die Figur beim Wechsel
    near.fit?.pos.forEach((v, i) => expect(Math.abs(v - far.fit!.pos[i]!)).toBeLessThan(0.012));
  });
});

describe('Figuren des Films', () => {
  it.each(Object.keys(FILM))('%s: der feine Körper passt auf den Bauplan', async (name) => {
    const make = await import('../src/render/imported/build'), data = read(`close/${name}.bin`), plan = FILM[name]!(), warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const m = finishSteps(buildImported({ name, data, make } as never, FILM[name]!, 1, { body: 0.09, keep: 0.5, drop: 0.006 } as never, { body: 0.09, keep: 0.5, drop: 0.006 } as never));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    expect(m?.rig.names).toEqual(plan.rig.names);
    expect(m!.geometry.index!.count / 3).toBeLessThan(26_000);
  });
});

describe('Wahl der Stufe', () => {
  const l = { full: 60, far: 12 };
  it('auf dichten Bildschirmen kommt die feine Stufe früher', () => {
    if (fixed.stage !== null) throw new Error('Stufe ist festgesetzt');
    expect(pickStage(1, 45, l)).toBe(1);
    expect(pickStage(1, 45, l, false, 2.25)).toBe(0);
  });
});

describe('Vorrat der Nahnetze', () => {
  const made: FigureModel[] = [];
  const figure = (i: number) => {
    const rig = { names: ['hips', 'head'] }, m = { key: 'f' + i, rig } as unknown as FigureModel;
    offerClose(m, function* () { return { rig, geometry: { dispose: () => {}, id: i } } as unknown as FigureModel; }); made.push(m); return m;
  };
  afterEach(() => { for (const m of made.splice(0)) forgetClose(m); vi.useRealTimers(); });
  it('sagt, ob sie bereitsteht; wo keine kommt, wartet niemand', () => {
    const m = figure(9); expect(closeReady(m)).toBe(false); m.finer!(); expect(closeReady(m)).toBe(false); buildClose(5); expect(closeReady(m)).toBe(true);
    expect(closeReady({ key: 'ohne' } as unknown as FigureModel)).toBe(true);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), broken = { key: 'kaputt', rig: { names: ['hips'] } } as unknown as FigureModel; made.push(broken);
    offerClose(broken, function* () { throw new Error('fehlt'); }); broken.finer!(); buildClose(5); expect(closeReady(broken)).toBe(true); warn.mockRestore();
  });
  it('baut erst, wenn eine Figur sie verlangt', () => {
    const m = figure(0); buildClose(5); expect(m.close).toBeUndefined();
    m.finer!(); buildClose(5); expect(m.close).toBeDefined();
  });
  it('gibt die am längsten nicht benutzten wieder frei', () => {
    vi.useFakeTimers(); const all = Array.from({ length: 8 }, (_, i) => figure(i));
    for (const m of all) { m.finer!(); buildClose(5); vi.advanceTimersByTime(6000); }
    expect(all.filter((m) => m.close).length).toBeLessThanOrEqual(6);
    expect(all[7]!.close).toBeDefined(); expect(all[0]!.close).toBeUndefined();
  });
  it('verwirft ein Netz mit anderen Knochen', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), m = { key: 'x', rig: { names: ['hips'] } } as unknown as FigureModel; made.push(m);
    offerClose(m, function* () { return { rig: { names: ['hips', 'neu'] }, geometry: { dispose: () => {} } } as unknown as FigureModel; });
    m.finer!(); buildClose(5); expect(m.close).toBeUndefined(); expect(warn).toHaveBeenCalled(); warn.mockRestore();
  });
});
