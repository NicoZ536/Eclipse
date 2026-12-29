import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FilmCast, FilmId, FilmTone } from '../src/contracts/film';
import { FILM_PARTS } from '../src/film/late';
import { releasedFilms } from '../src/film/live';
import { createFilm } from '../src/app/film';
import { FILM_FILES, plan, voiceFile } from '../src/audio/film';
import { MANIFEST } from '../src/audio/manifest';
import { cameraAt, gameView, shakeAt } from '../src/film/camera';
import { FilmClock, theDeck } from '../src/film/deck';
import { barsAt, barsFor } from '../src/film/frame';
import '../src/film/morning';
import { camOf, captionAt, cutAt, SCRIPTS, veilAt } from '../src/film/script';
import { HOLD, SkipHold } from '../src/film/skip';
import type { FilmScreen, FilmScreenOpts } from '../src/ui/film';
import type { SettingsSave } from '../src/contracts/meta';
import { defaultSettings } from '../src/meta/profile';

await Promise.all(releasedFilms().map((id) => FILM_PARTS[id].whole())); // Freigegebene Filme unterliegen allen Regeln hier
const root = fileURLToPath(new URL('..', import.meta.url)), both = Object.values(SCRIPTS), flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const cast: FilmCast = { hero: { classId: 'guardian', look: {} as never }, mate: null };

describe('Drehbuch', () => {
  it('sagt genau, was im Bauplan steht', () => {
    const plan = readFileSync(`${root}docs/ANFANG.md`, 'utf8'), rows = plan.split('\n').filter((l) => /^\| [1-8] \|/.test(l)).slice(0, 8).map((l) => /„(.+)“ \|/.exec(l.split('|').slice(4).join('|'))![1]!);
    expect(flat(SCRIPTS.kette.captions.map((c) => c.text).join(' '))).toBe(flat(rows.join(' '))); const lamp = /Reesa \(gesprochen\): „([^“]+)“/.exec(plan)![1]!; expect(flat(SCRIPTS.laterne.captions.map((c) => c.text).join(' '))).toBe(flat(lamp));
  });
  it('hat die verabredete Länge und schließt lückenlos an', () => {
    expect(SCRIPTS.kette.dur).toBeGreaterThanOrEqual(75); expect(SCRIPTS.kette.dur).toBeLessThanOrEqual(95); expect(SCRIPTS.laterne.dur).toBeGreaterThanOrEqual(12); expect(SCRIPTS.laterne.dur).toBeLessThanOrEqual(18); expect(new Set(SCRIPTS.kette.cuts.map((c) => c.shot)).size).toBe(8);
    for (const s of both) { let at = 0; for (const c of s.cuts) { expect(c.at).toBeCloseTo(at, 2); at += c.dur; expect(cutAt(s, c.at + 0.01)).toBe(c); } expect(s.dur - at).toBeLessThan(0.7); expect(s.hold).toBeLessThan(s.handover); expect(s.handover).toBeLessThan(s.dur); }
  });
  it('Untertitel überlappen nicht, decken die Stimme und bleiben lang genug stehen', () => {
    for (const s of both) { let last = 0; for (const c of s.captions) { expect(c.from).toBeGreaterThanOrEqual(last); last = c.to; expect(c.text.length / (c.to - c.from), c.text).toBeLessThan(20); expect(captionAt(s, (c.from + c.to) / 2)).toBe(c.text); } for (const v of s.voice) for (const k of [0.1, 0.5, 0.95]) expect(captionAt(s, v.at + v.dur * k), v.name).not.toBe(''); for (let i = 1; i < s.voice.length; i++) expect(s.voice[i]!.at).toBeGreaterThan(s.voice[i - 1]!.at + s.voice[i - 1]!.dur); }
  });
  it('nichts übertönt Reesa: Unter einem Satz bleiben Musik, Betten und lange Geräusche in den gemessenen Grenzen (e2e/audio.mjs filme)', () => {
    const hits: string[] = []; /** höchste Stärke, bei der jede halbe Sekunde Sprache mindestens 2 dB über allem Übrigen liegt */
    const MOST: Record<string, number> = { em_chain: 0.3, so_army_rise: 0.3, soul_release: 0.4, foot_stone: 0.4, sanctum: 0.72, woods: 0.8, bed_woods: 0.2 };
    for (const s of both) for (const x of [...s.cues.map((c) => ({ name: c.snd, gain: c.gain ?? 1, from: c.at, to: c.at + (c.dur ?? 1.5) })), ...s.score.map((c) => ({ name: c.track, gain: c.gain, from: c.at, to: c.to })), ...s.beds.map((c) => ({ name: c.snd, gain: c.gain, from: c.at, to: c.to }))]) {
      const line = s.voice.find((v) => Math.min(x.to, v.at + v.dur) - Math.max(x.from, v.at) > 0.6); if (line && x.gain > (MOST[x.name] ?? 9)) hits.push(`${x.name} bei ${x.from} unter ${line.name}: ${x.gain}`);
    }
    expect(hits).toEqual([]);
  });
  it('jede Aufnahme liegt bereit, jeder Klangname gibt es', () => {
    expect(FILM_FILES).toHaveLength(36); expect(new Set(FILM_FILES).size).toBe(36); /* 56 kbit/s: Die Dateigröße verrät die Länge */ for (const s of both) for (const v of s.voice) expect(Math.abs(statSync(`${root}public/audio/${voiceFile(v.name)}`).size / 7000 - v.dur), v.name).toBeLessThan(0.2);
    for (const s of both) { for (const c of s.cues) expect(MANIFEST.sfx[c.snd], c.snd).toBeTruthy(); for (const m of s.score) expect(MANIFEST.music[m.track], m.track).toBeTruthy(); for (const b of s.beds) expect(MANIFEST.sfx[b.snd] ?? MANIFEST.ambience[b.snd.slice(4)], b.snd).toBeTruthy(); expect(plan(s).length).toBeGreaterThanOrEqual(s.voice.length + s.cues.length); }
  });
});
describe('Kamera', () => {
  it('ist zu jeder Zeit und in jedem Format brauchbar und ruckt innerhalb eines Schnitts nicht', () => {
    for (const s of both) for (const c of s.cuts) for (const aspect of [393 / 852, 1, 16 / 9]) { let was = cameraAt(camOf(c), 0, aspect, false); for (let t = 0; t <= c.dur; t += 1 / 30) { const p = cameraAt(camOf(c), t, aspect, false); for (const x of [...p.p, ...p.l, p.fov, p.roll]) expect(Number.isFinite(x), c.id).toBe(true); expect(p.fov).toBeGreaterThan(12); expect(p.fov).toBeLessThan(85); expect(Math.hypot(p.p[0] - was.p[0], p.p[1] - was.p[1], p.p[2] - was.p[2]) * 30, `${c.id} ${t}`).toBeLessThan(60); was = p; } }
  });
  it('endet in der Sicht der Spielkamera', () => { const g = gameView(0, 0, 16 / 9, 1), d = Math.hypot(g.p[0], g.p[2]); expect(g.fov).toBe(35); expect(Math.atan2(g.p[1], d) * (180 / Math.PI)).toBeCloseTo(55, 5); expect(g.l).toEqual([0, 0.7, 0]); expect(Math.hypot(...g.p)).toBeCloseTo(21, 5); expect(Math.atan2(-g.p[0], -g.p[2])).toBeCloseTo(Math.PI * 1.25 - 2 * Math.PI, 5); });
  it('Erschütterungen klingen ab', () => { const j = [{ t: 1, k: 0.1, dur: 0.5 }]; expect(shakeAt(j, 0.5)).toEqual([0, 0, 0]); expect(Math.max(...shakeAt(j, 1.6).map(Math.abs))).toBe(0); });
  it('Balken: im Hochformat Platz für den Text, am Ende offen', () => { expect(barsFor(393 / 852).bottom).toBeGreaterThan(barsFor(16 / 9).bottom); const s = SCRIPTS.kette; expect(barsAt(s.handover, s.handover, s.bars)).toBeCloseTo(1, 2); expect(barsAt(s.dur, s.handover, s.bars)).toBeCloseTo(0, 2); });
  it('Blenden bleiben zwischen 0 und 1', () => { for (const s of both) for (const v of s.veils) for (let t = 0; t < s.dur; t += 0.05) { const k = veilAt(v, t); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1); } });
});
describe('Uhr', () => {
  it('folgt dem Ton ohne Sprung und nie rückwärts', () => { const c = new FilmClock(); let sound = -0.1; for (let i = 0; i < 300; i++) { sound += 1 / 60; const d = c.step(1 / 60, sound); expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThan(0.05); } expect(Math.abs(c.t - sound)).toBeLessThan(0.03); });
  it('holt nach einem Stocken auf, hält am Haltepunkt und atmet dort weiter', () => { const c = new FilmClock(); c.step(0.016, 0.016); c.step(0.016, 1.2); expect(c.t).toBeCloseTo(1.2, 2); for (let i = 0; i < 100; i++) c.step(0.1, null, 3); expect(c.t).toBe(3); expect(c.live).toBeGreaterThan(9); });
  it('steht der Ton, läuft das Bild allein weiter', () => { const c = new FilmClock(); for (let i = 0; i < 120; i++) c.step(1 / 60, 0); expect(c.t).toBeGreaterThan(1); });
});
describe('Überspringen', () => {
  it('verlangt 0,7 s Halten; Antippen zeigt nur den Hinweis', () => { const s = new SkipHold(); s.press('a'); expect(s.step(0.1)).toBe(false); s.release('a'); for (let i = 0; i < 20; i++) expect(s.step(0.05)).toBe(false); expect(s.hint).toBeGreaterThan(0); expect(s.k).toBe(0); s.press('a'); let t = 0; while (!s.step(0.02)) t += 0.02; expect(t).toBeGreaterThan(HOLD - 0.05); expect(t).toBeLessThan(HOLD + 0.05); });
});

describe('Ablauf', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); theDeck.now = null; });
  function set(o: { stage?: 'ready' | 'failed' | 'building'; tone?: Partial<FilmTone>; broken?: boolean; settings?: SettingsSave } = {}) {
    const calls: string[] = [], tone: FilmTone = { prepare: () => {}, ready: true, start: () => { calls.push('ton'); }, time: () => null, seek: () => {}, stop: () => { calls.push('ton aus'); }, ...o.tone }; let opts: FilmScreenOpts | null = null, open = false, t = 0;
    const screen: FilmScreen = { open: (x) => { opts = x; open = true; }, frame: () => {}, melt: () => { calls.push('Schlussbild'); }, close: () => { open = false; }, leave: () => { open = false; } };
    const film = createFilm({ render: { setBackdrop: () => { if (o.broken) throw new Error('kein WebGL'); if (theDeck.now) theDeck.now.stage = o.stage ?? 'ready'; } }, audio: { film: () => tone, unlock() {} }, root: null as never, settings: () => o.settings ?? null, screen, now: () => t * 1000 });
    /** `draw`: Es kommen Bilder; sonst nur der Wächter */ const run = async (s: number, draw = true) => { for (let i = 0; i < s * 20; i++) { t += 0.05; if (draw) theDeck.now?.onFrame(0.05); await vi.advanceTimersByTimeAsync(50); } };
    return { film, run, calls, skip: () => opts!.onSkip(), get words() { return opts!.subtitles(); }, get open() { return open; } };
  }
  const go = (id: FilmId = 'laterne') => { const s = set(); let end = ''; const over = vi.fn(); void s.film.play(id, cast, { handover: over }).then((e) => { end = e; }); return { s, over, get end() { return end; } }; };
  it('läuft durch, übergibt einmal und räumt auf', async () => { const g = go(); expect(g.s.film.playing).toBe('laterne'); await g.s.run(SCRIPTS.laterne.dur + 1); expect(g.end).toBe('done'); expect(g.over).toHaveBeenCalledTimes(1); expect(g.s.film.playing).toBeNull(); expect(theDeck.now).toBeNull(); expect(g.s.open).toBe(false); expect(g.s.calls).toEqual(['ton', 'ton aus']); expect(vi.getTimerCount()).toBe(0); });
  it('wartet am Haltepunkt auf das Danach und hebt erst dann die Kamera', async () => {
    const s = set(); let ready!: () => void, end = ''; const over = vi.fn(); void s.film.play('kette', cast, { next: new Promise<void>((ok) => { ready = ok; }), handover: over }).then((e) => { end = e; });
    await s.run(100); const k = theDeck.now!; expect(k.clock.t).toBeCloseTo(SCRIPTS.kette.hold, 2); expect(k.lift).toBe(Infinity); expect(over).not.toHaveBeenCalled(); ready(); await s.run(1); expect(k.lift).toBeCloseTo(SCRIPTS.kette.hold, 1); await s.run(5); expect(over).toHaveBeenCalledTimes(1); expect(end).toBe('done');
  });
  it('das letzte Filmbild liegt über der Spielwelt, bevor sie übernimmt', async () => {
    const s = set(), over = vi.fn(() => { s.calls.push('Übergabe'); }); void s.film.play('laterne', cast, { handover: over }); await s.run(1); const k = theDeck.now!, was = k.onFrame, frame = (dt: number) => { was(dt); k.onDrawn?.({} as HTMLCanvasElement); }; k.onFrame = frame; await s.run(17); expect(s.calls).toEqual(['ton', 'Schlussbild', 'Übergabe', 'ton aus']); expect(over).toHaveBeenCalledTimes(1);
  });
  it('überspringen löst mit skipped auf, ohne Übergabe', async () => { const g = go(); await g.s.run(2); g.s.skip(); await g.s.run(1); expect(g.end).toBe('skipped'); expect(g.over).not.toHaveBeenCalled(); expect(theDeck.now).toBeNull(); expect(g.s.open).toBe(false); });
  it('stop endet sofort, auch vor dem ersten Bild', async () => { const g = go(); g.s.film.stop(); await Promise.resolve(); await Promise.resolve(); expect(g.s.film.playing).toBeNull(); expect(g.s.open).toBe(false); await g.s.run(0.1); expect(g.end).toBe('skipped'); });
  it('ohne Bühne: failed statt Hängen', async () => { for (const o of [{ stage: 'failed' as const }, { broken: true }]) { const s = set(o); let end = ''; void s.film.play('kette', cast).then((e) => { end = e; }); await s.run(1); expect(end).toBe('failed'); expect(s.open).toBe(false); } });
  it('langsamer Vorbau: wartet, solange es vorangeht, und zeigt den Film; steht er still, geht es ohne weiter', async () => {
    const s = set({ stage: 'building' }), ends: string[] = []; void s.film.play('kette', cast).then((e) => ends.push(e)); for (let i = 0; i < 6; i++) { theDeck.now!.steps++; await s.run(10); } expect(ends).toEqual([]); theDeck.now!.stage = 'ready'; await s.run(1); expect(theDeck.now!.rolling).toBe(true); s.film.stop();
    const t = set({ stage: 'building' }); void t.film.play('kette', cast).then((e) => ends.push(e)); await t.run(26); expect(ends).toEqual(['skipped', 'failed']); expect(t.open).toBe(false);
  });
  it('bleiben die Bilder aus, geht es mit Ton und Text allein zu Ende', async () => { const g = go(); await g.s.run(1); await g.s.run(24, false); expect(g.end).toBe('done'); });
  it('lädt der Ton nicht, beginnt der Film trotzdem', async () => { const s = set({ tone: { ready: false } }); void s.film.play('laterne', cast); await s.run(5); expect(theDeck.now!.clock.t).toBeGreaterThan(1); s.film.stop(); });
  it('Untertitel folgen der Einstellung; ist die Stimme nicht zu hören, stehen sie trotzdem da', () => {
    const words = (over: Partial<SettingsSave>, tone: Partial<FilmTone> = {}) => { const s = set({ settings: { ...defaultSettings(), subtitles: false, ...over }, tone: { audible: true, ...tone } }); void s.film.play('k_woods', cast); const on = s.words; s.film.stop(); return on; };
    expect(words({})).toBe(false); expect(words({ subtitles: true })).toBe(true); expect(words({ muted: true })).toBe(true); expect(words({ volume: { master: 1, music: 1, sfx: 1, voice: 0 } })).toBe(true); expect(words({ volume: { master: 0, music: 1, sfx: 1, voice: 1 } })).toBe(true); expect(words({}, { audible: false })).toBe(true);
    expect(words({}, { audible: undefined, time: () => null })).toBe(true); expect(words({}, { audible: undefined, time: () => 3 })).toBe(false);
  });
  it('ein zweiter Film beendet den ersten', async () => { const s = set(); const ends: string[] = []; void s.film.play('kette', cast).then((e) => ends.push(e)); await s.run(1); void s.film.play('laterne', cast).then((e) => ends.push(e)); await s.run(0.2); expect(ends).toEqual(['skipped']); expect(s.film.playing).toBe('laterne'); s.film.stop(); });
});
