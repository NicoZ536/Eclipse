/** Filme, die mehrere zugleich sehen: gemeinsam beginnen, überspringen und enden, ohne dass jemand hängen bleibt. Echte Gruppen am echten Dienst, dazu die Steuerung im Browser. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClassId } from '../src/contracts/ids';
import type { FilmCast, FilmId } from '../src/contracts/film';
import { SOCIAL, type FilmAt } from '../src/contracts/social';
import { createFilm } from '../src/app/film';
import { FilmCrew } from '../src/app/filmCrew';
import { theDeck } from '../src/film/deck';
import { SCRIPTS } from '../src/film/script';
import { SkipHold } from '../src/film/skip';
import type { FilmScreen, FilmScreenOpts } from '../src/ui/film';
import { tipFor, waitFor } from '../src/ui/filmwords';
import { world, type P, type World } from './social.rig';

async function group(w: World, ...cls: ClassId[]) { const l: P[] = []; for (const [i, c] of cls.entries()) l.push(await w.visitor('ABCD'[i]!, c)); for (const p of l.slice(1)) await l[0]!.bring(p); return l; }
const at = (p: P, on: FilmAt, skip = false, film = 'k_woods') => p.say({ t: 'film', film, on, skip }), last = (p: P) => p.last('film');
async function rolling(w: World, l: P[]) { for (const p of l) await at(p, 'load'); for (const p of l) await at(p, 'ready'); await w.run(SOCIAL.filmSettle + 0.5); for (const p of l) { expect(last(p)).toMatchObject({ n: l.length, yes: 0, go: true }); await at(p, 'run'); } }

describe('Runde auf dem Server', () => {
  it('beginnt, wenn alle geladen haben, und nennt solange, wer fehlt', async () => {
    const w = world(), [a, b, c] = await group(w, 'guardian', 'shade', 'arcanist') as [P, P, P]; for (const p of [a, b, c]) await at(p, 'load'); await at(a, 'ready'); await at(b, 'ready'); await w.run(4); expect(last(a)).toEqual({ t: 'film', film: 'k_woods', n: 3, yes: 0, mine: false, wait: ['C'] }); await at(c, 'ready'); for (const p of [a, b, c]) expect(last(p)!.go).toBe(true); expect(w.errors).toEqual([]);
  });
  it('gilt auch für eigene Filme aus dem Editor', async () => { const w = world(), [a, b] = await group(w, 'guardian', 'shade') as [P, P]; for (const p of [a, b]) await at(p, 'load', false, 'x_mf3k2a90'); expect(last(a)).toMatchObject({ film: 'x_mf3k2a90', n: 2 }); });
  it('wartet höchstens zwölf Sekunden auf einen, der nicht fertig wird', async () => { const w = world(), [a, b] = await group(w, 'guardian', 'shade') as [P, P]; await at(a, 'load'); await at(b, 'load'); await at(a, 'ready'); await w.run(SOCIAL.filmStart - 1); expect(last(a)!.go).toBeUndefined(); await w.run(2); expect(last(a)!.go).toBe(true); });
  it('wer das Ergebnis noch liest, erfährt einmal, dass jemand wartet; danach geht es ohne ihn los, und er zählt nicht mit', async () => {
    const w = world(), [a, b] = await group(w, 'guardian', 'shade') as [P, P]; await at(b, 'soon'); await at(a, 'load'); await at(a, 'ready'); await w.run(5); expect(last(a)).toMatchObject({ n: 1, wait: ['B'] }); expect(b.all('notice').filter((n) => /A wartet mit dem Film auf dich/.test(n.text))).toHaveLength(1); await w.run(SOCIAL.filmStart); expect(last(a)!.go).toBe(true);
    await w.run(SOCIAL.filmLate + 1); await at(b, 'load'); expect(last(b)).toMatchObject({ n: 1, yes: 0 }); expect(last(a)!.n, 'zwei getrennte Vorführungen').toBe(1);
  });
  it('überspringt erst, wenn alle drei zugestimmt haben, dann bei allen zugleich; eine Zustimmung lässt sich zurücknehmen', async () => {
    const w = world(), l = await group(w, 'guardian', 'shade', 'arcanist') as [P, P, P], [a, b, c] = l; await rolling(w, l); await at(a, 'run', true); expect(last(a)).toMatchObject({ n: 3, yes: 1, mine: true }); expect(last(b)).toMatchObject({ n: 3, yes: 1, mine: false }); await at(a, 'run', false); expect(last(c)).toMatchObject({ yes: 0 });
    await at(a, 'run', true); await at(b, 'run', true); for (const p of l) expect(last(p)!.over).toBeUndefined(); await at(c, 'run', true); for (const p of l) expect(last(p)!.over).toBe('skip'); expect(w.errors).toEqual([]);
  });
  it('wer die Verbindung verliert, die Gruppe verlässt oder wegsieht, hält niemanden auf', async () => {
    for (const how of ['drop', 'leave', 'away', 'out'] as const) {
      const w = world(), l = await group(w, 'guardian', 'shade', 'arcanist') as [P, P, P], [a, b, c] = l; await rolling(w, l); await at(a, 'run', true); await at(b, 'run', true); expect(last(a)!.over).toBeUndefined();
      if (how === 'drop') await c.drop(); else if (how === 'leave') await c.say({ t: 'party.leave' }); else await at(c, how); expect(last(a)!.over, how).toBe('skip'); expect(last(b)!.over, how).toBe('skip'); expect(w.errors).toEqual([]);
    }
  });
  it('wer nach einer Unterbrechung zurückkommt, sitzt wieder mit in der Runde', async () => { const w = world(), l = await group(w, 'guardian', 'shade', 'arcanist') as [P, P, P], [a, , c] = l; await rolling(w, l); await c.drop(); expect(last(a)).toMatchObject({ n: 2 }); await c.connect(); await w.run(20); await at(c, 'run'); expect(last(a)).toMatchObject({ n: 3, yes: 0 }); expect(last(c)).toMatchObject({ n: 3, go: true }); });
  it('zu zweit bleibt allein übrig, wessen Mitspieler geht; seine Stimme genügt', async () => { const w = world(), l = await group(w, 'guardian', 'shade') as [P, P], [a, b] = l; await rolling(w, l); await b.drop(); expect(last(a)).toMatchObject({ n: 1, yes: 0 }); await at(a, 'run', true); expect(last(a)!.over).toBe('skip'); });
  it('endet bei allen zugleich, wartet auf Nachzügler aber höchstens acht Sekunden', async () => {
    const w = world(), l = await group(w, 'guardian', 'shade', 'arcanist') as [P, P, P], [a, b, c] = l; await rolling(w, l); await at(a, 'end'); await at(b, 'end'); await w.run(2); expect(last(a)!.over).toBeUndefined(); await at(c, 'end'); for (const p of l) expect(last(p)!.over).toBe('end');
    for (const p of l) await at(p, 'out'); await rolling(w, l); await at(a, 'end'); await w.run(SOCIAL.filmEnd + 0.5); expect(last(a)!.over).toBe('end'); expect(last(b)).toMatchObject({ n: 2 }); expect(last(b)!.over).toBeUndefined();
  });
  it('steht einer schon am Schluss, genügen die Stimmen der Übrigen', async () => { const w = world(), l = await group(w, 'guardian', 'shade') as [P, P], [a, b] = l; await rolling(w, l); await at(a, 'end'); await at(b, 'run', true); expect(last(a)!.over).toBe('skip'); expect(last(b)!.over).toBe('skip'); });
  it('verschiedene Filme und fremde Gruppen berühren sich nicht, Unsinn bleibt ohne Folgen', async () => {
    const w = world(), [a, b] = await group(w, 'guardian', 'shade') as [P, P], x = await w.visitor('X'); await at(a, 'run', false, 'k_woods'); await at(b, 'run', false, 'f_open'); await at(x, 'run'); expect(last(a)!.n).toBe(1); expect(last(b)!.n).toBe(1); expect(last(x)).toBeUndefined();
    b.clear(); for (const m of [{ film: 7 }, { film: '../x', on: 'run' }, { film: 'k_woods', on: 'fliegt' }, { film: 'x'.repeat(99), on: 'run' }]) await b.say({ t: 'film', ...m } as never); expect(b.msgs).toEqual([]); expect(w.errors).toEqual([]);
  });
});

/** Browser am gedachten Netz: `net.answer` ist, was der Server sagt */
describe('Steuerung im Browser', () => {
  beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); theDeck.now = null; });
  const cast: FilmCast = { hero: { classId: 'guardian', look: {} as never }, mate: null };
  function set(shared = true) {
    let t = 0, opts: FilmScreenOpts | null = null, end = ''; const net = { shared, sent: [] as { on: FilmAt; skip: boolean }[] }, crew = new FilmCrew({ send: (m) => { net.sent.push(m as never); return true; }, shared: () => net.shared }, () => t);
    const screen: FilmScreen = { open: (x) => { opts = x; }, frame: () => {}, melt: () => {}, close: () => {}, leave: () => {} }, film = createFilm({ render: { setBackdrop: () => { if (theDeck.now) theDeck.now.stage = 'ready'; } }, audio: { unlock() {} }, root: null as never, settings: () => null, screen, now: () => t * 1000, crew: () => crew });
    const run = async (s: number) => { for (let i = 0; i < s * 20; i++) { t += 0.05; theDeck.now?.onFrame(0.05); await vi.advanceTimersByTimeAsync(50); } }, say = (m: object) => crew.hear({ t: 'film', film: 'k_woods', n: 2, yes: 0, mine: false, ...m } as never);
    return { net, crew, run, say, film, play: (id: FilmId = 'k_woods') => { void film.play(id, cast).then((e) => { end = e; }); }, hold: () => opts!.onSkip(), get opts() { return opts!; }, get end() { return end; }, get time() { return theDeck.now?.clock.t ?? NaN; } };
  }
  it('allein bleibt alles, wie es ist: kein Warten, Halten beendet den Film', async () => { const s = set(false); s.play(); await s.run(0.2); expect(s.time).toBeGreaterThan(0.1); expect(s.opts.votes!()).toBeNull(); expect(s.hold()).toBe(true); await s.run(0.5); expect(s.end).toBe('skipped'); expect(s.net.sent).toEqual([]); });
  it('wartet auf das Zeichen des Servers und zeigt, auf wen', async () => { const s = set(); s.play(); s.say({ wait: ['Mira'] }); await s.run(5); expect(s.time).toBe(0); expect(s.opts.waits!()).toEqual(['Mira']); s.say({ go: true }); await s.run(0.2); expect(s.time).toBeGreaterThan(0.05); expect(s.net.sent.map((m) => m.on)).toEqual(['load', 'ready', 'run']); });
  it('Halten zählt nur als Stimme und lässt sich zurücknehmen; erst der Bescheid für alle beendet', async () => {
    const s = set(); s.play(); s.say({ go: true }); await s.run(1); expect(s.hold()).toBe(false); expect(s.opts.votes!()).toEqual({ n: 2, yes: 1, mine: true }); s.say({ go: true, yes: 1, mine: true }); await s.run(1); expect(s.end).toBe(''); expect(s.hold()).toBe(false); expect(s.opts.votes!()).toEqual({ n: 2, yes: 0, mine: false }); s.say({ go: true });
    s.say({ go: true, yes: 1 }); expect(s.opts.votes!()).toEqual({ n: 2, yes: 1, mine: false }); s.hold(); s.say({ over: 'skip', n: 0 }); expect(theDeck.now, 'sofort, ohne auf ein Bild zu warten').toMatchObject({ over: true }); await s.run(0.5); expect(s.end).toBe('skipped'); expect(s.film.playing).toBeNull();
  });
  it('fällt die Leitung aus oder geht der Letzte, gilt die eigene Stimme sofort; ohne sie läuft der Film weiter', async () => {
    const s = set(); s.play(); s.say({ go: true }); await s.run(1); s.hold(); s.net.shared = false; s.crew.changed(); await s.run(0.5); expect(s.end).toBe('skipped');
    const q = set(); q.play(); q.say({ go: true }); await q.run(1); q.net.shared = false; q.crew.changed(); await q.run(1); expect(q.end).toBe(''); expect(q.opts.votes!()).toBeNull(); expect(q.hold()).toBe(true); await q.run(0.5); expect(q.end).toBe('skipped');
  });
  it('schweigt der Server (ältere Fassung), beginnt und endet der Film trotzdem', async () => { const s = set(); s.play(); await s.run(3); expect(s.time).toBeGreaterThan(0.3); await s.run(SCRIPTS.k_woods.dur + 1); expect(s.end).toBe('done'); });
  it('bleibt der Bescheid mitten im Warten aus, geht es nach der Frist von selbst weiter, am Anfang wie am Ende', async () => {
    const s = set(); s.play(); s.say({ wait: ['Mira'] }); await s.run(SOCIAL.filmStart + 2); expect(s.time).toBe(0); await s.run(3); expect(s.time).toBeGreaterThan(0.1); await s.run(SCRIPTS.k_woods.hold); expect(s.time).toBeLessThanOrEqual(SCRIPTS.k_woods.hold + 0.01); await s.run(SOCIAL.filmEnd + 6); expect(s.end).toBe('done');
  });
  it('am Schluss hält das Bild, bis alle so weit sind; sind alle gleichauf, ohne Pause', async () => {
    const { hold, dur } = SCRIPTS.k_woods, s = set(); s.play(); s.say({ go: true }); await s.run(hold + 2); expect(s.net.sent.at(-1)!.on).toBe('end'); expect(s.time).toBeCloseTo(hold, 2); s.say({ over: 'end', n: 0 }); await s.run(dur - hold + 0.3); expect(s.end).toBe('done');
    const q = set(); q.play(); q.say({ go: true }); await q.run(hold - 0.4); expect(q.net.sent.at(-1)!.on).toBe('end'); q.say({ over: 'end', n: 0 }); await q.run(dur - hold + 0.7); expect(q.end).toBe('done');
  });
  it('nach dem Ergebnis meldet er sich an und wieder ab; nach einer Unterbrechung von Neuem', () => {
    const s = set(); s.crew.expect('k_woods'); s.crew.expect('k_woods'); s.crew.expect(null); expect(s.net.sent.map((m) => m.on)).toEqual(['soon', 'out']); s.play(); s.crew.expect(null); s.crew.again(); expect(s.net.sent.map((m) => m.on)).toEqual(['soon', 'out', 'load', 'load']); s.film.stop(); expect(s.net.sent.at(-1)!.on).toBe('out');
  });
  it('wer nicht hinsieht, meldet es und zählt solange nicht', () => { const s = set(); s.play(); s.crew.rest(true); s.crew.rest(true); s.crew.rest(false); expect(s.net.sent.map((m) => m.on)).toEqual(['load', 'away', 'load']); s.film.stop(); });
});
describe('Anzeige', () => {
  it('nennt den Stand und was Halten bewirkt', () => {
    expect(tipFor(null)).toMatchObject({ tip: 'Halten zum Überspringen', more: '' }); expect(tipFor({ n: 3, yes: 0, mine: false }).more).toBe('Alle müssen zustimmen'); expect(tipFor({ n: 3, yes: 1, mine: false })).toMatchObject({ tip: 'Überspringen: 1 von 3', more: 'Halten stimmt zu' }); expect(tipFor({ n: 3, yes: 2, mine: true })).toMatchObject({ tip: 'Überspringen: 2 von 3', more: 'Halten nimmt es zurück' });
    expect([waitFor([]), waitFor(['Mira']), waitFor(['Mira', 'Tom', 'Astra'])]).toEqual(['Einen Moment …', 'Warte auf Mira …', 'Warte auf Mira, Tom und Astra …']);
  });
  it('ein voller Ring zählt nur einmal: Erst loslassen und neu halten', () => { const h = new SkipHold(); h.press('p1'); while (!h.step(0.05)); h.spend(); for (let i = 0; i < 40; i++) expect(h.step(0.05)).toBe(false); h.release('p1'); h.press('p1'); let n = 0; while (!h.step(0.05)) n++; expect(n).toBeGreaterThan(10); });
});
