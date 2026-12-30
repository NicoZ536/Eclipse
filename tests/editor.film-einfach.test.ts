import { describe, expect, it } from 'vitest';
import * as L from '../src/editor/core/layout';
import type { Ctx } from '../src/editor/core/module';
import { Layouts } from '../src/editor/shell/layouts';
import * as M from '../src/editor/modules/cutscene/model';
import * as F from '../src/editor/modules/cutscene/simple/frame';
import { type Reel, checkFilm, emptyReel, levelAt, starts } from '../src/pack/shape/cutscenes';
import { valuesAt } from '../src/pack/shape/keys';

let n = 0; const id = () => `x_e${++n}`, valid = (r: Reel) => { checkFilm({ own: true, name: 'T', reel: JSON.parse(JSON.stringify(r)) }, 'x_t'); expect(r.hold).toBeLessThanOrEqual(r.handover); expect(r.handover).toBeLessThanOrEqual(r.dur); expect(r.dur).toBeCloseTo(r.cuts.reduce((a, c) => a + c.dur, 0), 3); };
/** drei Einstellungen zu 4, 3 und 5 s, mit Ein- und Ausblende */
function film(): Reel {
  const r = emptyReel(); for (const [k, dur] of [['a', 4], ['b', 3], ['c', 5]] as const) { r.cuts.push({ id: k, dur, set: 'hill', film: 'kette', cut: k, shot: 1 }); r.cams[k] = { wide: [{ t: 0, p: [0, 1, 5], l: [0, 1, 0], fov: 30 }], tall: [{ t: 0, p: [0, 1, 8], l: [0, 1, 0], fov: 45 }] }; }
  Object.assign(r, { dur: 12, hold: 11.4, handover: 11.8 }); r.captions = [{ from: 1, to: 2, text: 'A' }, { from: 5, to: 6.5, text: 'B', who: 'Held' }, { from: 8, to: 9, text: 'C' }]; r.voice = [{ name: 'v', at: 5, dur: 1.4 }]; r.cues = [{ at: 5.5, snd: 'slam' }]; r.score = [{ at: 0, to: 12, track: 'hub', gain: 1, fade: 1 }]; r.veils.black = [[0, 1], [0.8, 0], [11.2, 0], [12, 1]];
  r.roles = [{ id: 'held', kind: 'figure', ref: 'hero', name: 'Held', at: 0, to: 12, tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [0, 0, 0] }, { t: 4.5, v: [1, 0, 0] }, { t: 6.5, v: [3, 0, 0] }] }], acts: [{ at: 5, dur: 1, move: 'do:greet' }] }, { id: 'gast', kind: 'figure', ref: 'lost', name: 'Gast', at: 4, to: 7, tracks: [], acts: [{ at: 4.5, dur: 1, move: 'idle' }] }]; return r;
}
const ends = (r: Reel) => [levelAt(r.veils.black, 0, 0), levelAt(r.veils.black, 1, 0), levelAt(r.veils.black, r.dur - 1, 0), levelAt(r.veils.black, r.dur, 0)], kinds = (r: Reel) => r.cuts.map((_, i) => F.passage(r, i));

describe('Film einfach: Übergänge', () => {
  it('Schnitt, Überblenden und Schwarz lösen einander ab', () => {
    const r = film(), before = JSON.stringify(r); F.setPassage(r, 1, 'black'); expect(kinds(r)).toEqual(['cut', 'black', 'cut']); expect(levelAt(r.veils.black, 4, 0)).toBe(1); expect(levelAt(r.veils.black, 3.5, 0)).toBe(0); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r);
    F.setPassage(r, 1, 'cross'); expect(kinds(r)).toEqual(['cut', 'cross', 'cut']); expect(levelAt(r.veils.black, 4, 0)).toBe(0); F.setPassage(r, 1, 'cut'); expect(JSON.stringify(r)).toBe(before);
  });
  it('vor der ersten Einstellung gibt es keinen', () => { const r = film(), before = JSON.stringify(r); F.setPassage(r, 0, 'black'); expect(JSON.stringify(r)).toBe(before); });
  it('eine lange Blende des Spiels, die mehrere Grenzen berührt, verschwindet im Ganzen', () => { const r = film(); r.veils.white = [[3, 0], [3.8, 1], [7.4, 1], [8, 0]]; expect(kinds(r)).toEqual(['cut', 'white', 'white']); F.setPassage(r, 1, 'cut'); expect(r.veils.white).toEqual([]); });
  it('ein freies Bild zwischen zwei Blenden gehört beiden', () => { const r = film(); r.veils.black = [[0, 1], [3, 0], [4, 1], [5, 0], [12, 1]]; expect(kinds(r)).toEqual(['cut', 'black', 'cut']); F.setPassage(r, 1, 'cut'); expect([0, 3, 4, 5, 12].map((t) => Math.round(levelAt(r.veils.black, t, 0) * 100) / 100)).toEqual([1, 0, 0, 0, 1]); });
});
describe('Film einfach: Einstellungen', () => {
  it('Umstellen nimmt Sätze mit, die Blenden bleiben an ihrem Platz', () => {
    const r = film(); F.setPassage(r, 1, 'black'); expect(F.moveCut(r, 'c', 0)).toBe(true); expect(r.cuts.map((c) => c.id)).toEqual(['c', 'a', 'b']); expect(r.captions.map((c) => [c.text, c.from])).toEqual([['A', 6], ['B', 10], ['C', 1]]); expect(ends(r)).toEqual([1, 0, 0, 1]); expect(kinds(r)).toEqual(['cut', 'cut', 'black']); expect([r.dur, r.hold, r.handover]).toEqual([12, 11.4, 11.8]); valid(r);
    F.moveCut(r, 'c', 2); expect(r.cuts.map((c) => c.id)).toEqual(['a', 'b', 'c']); expect(r.veils.black).toEqual([[0, 1], [0.8, 0], [3.6, 0], [4, 1], [4.4, 0], [11.2, 0], [12, 1]]); expect(F.moveCut(r, 'a', 0)).toBe(false);
  });
  it('an den Anfang gestellt verliert eine Einstellung ihren Übergang', () => { const r = film(); F.setPassage(r, 1, 'cross'); F.moveCut(r, 'b', 0); expect(kinds(r)).toEqual(['cut', 'cut', 'cut']); expect(r.cuts[0]!.cross).toBeUndefined(); });
  it('Dauer ändern: alles dahinter rückt nach, Ausblende und Übergabe bleiben am Schluss', () => {
    const r = film(); F.setPassage(r, 1, 'black'); F.setLength(r, 'a', 6); expect(starts(r.cuts)).toEqual([0, 6, 9]); expect(kinds(r)).toEqual(['cut', 'black', 'cut']); expect(levelAt(r.veils.black, 5, 0)).toBe(0); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r);
    F.setLength(r, 'c', 1.5); expect([r.dur, r.hold, r.handover]).toEqual([10.5, 9.9, 10.3]); valid(r); F.setLength(r, 'c', 20); expect(r.dur).toBe(29); expect(r.roles[0]!.to).toBe(29); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r);
  });
  it('gekürzt bleiben Satz und Stimme zusammen in ihrer Einstellung', () => { const r = film(); F.setLength(r, 'b', 1); const [, b, c] = r.captions; expect(b!.from).toBeGreaterThanOrEqual(4); expect(b!.from).toBeLessThan(5); expect(r.voice[0]!.at).toBe(b!.from); expect(c!.from).toBe(6); expect(r.roles[0]!.tracks[0]!.keys.map((k) => k.t)).toEqual([...r.roles[0]!.tracks[0]!.keys.map((k) => k.t)].sort((x, y) => x - y)); valid(r); });
  it('kürzer als eine halbe Sekunde geht nicht', () => { const r = film(); F.setLength(r, 'b', 0); expect(r.cuts[1]!.dur).toBe(F.SHORTEST); valid(r); });
  it('Löschen lässt Ein- und Ausblende stehen', () => { const r = film(); F.setPassage(r, 1, 'black'); expect(F.removeCut(r, 'a')).toBe(true); expect(r.cuts.map((c) => c.id)).toEqual(['b', 'c']); expect(ends(r)).toEqual([1, 0, 0, 1]); expect(kinds(r)).toEqual(['cut', 'cut']); valid(r); F.removeCut(r, 'c'); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r); expect(F.removeCut(r, 'b')).toBe(false); });
  it('eine neue Einstellung führt die Handlung am selben Ort weiter', () => { const r = film(); expect(F.goOn(r, 'c', 'x_neu')).toBe(true); const c = r.cuts[3]!; expect(c).toMatchObject({ id: 'x_neu', dur: 3, set: 'hill', cut: 'c', skip: 5 }); expect(r.cams.x_neu!.wide[0]!.p[2]).toBeCloseTo(3.5); expect(r.roles.map((x) => x.to)).toEqual([15, 7]); expect(r.score[0]!.to).toBe(15); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r); F.goOn(r, 'b', 'x_mitte'); expect(starts(r.cuts)).toEqual([0, 4, 7, 10, 15]); expect(r.roles[1]!.to).toBe(10); valid(r); });
  it('Verdoppeln wiederholt alles, was in der Einstellung geschieht', () => {
    const r = film(), was = [4.5, 5.5, 6.5].map((t) => valuesAt(r.roles[0]!.tracks[0]!.keys, t)); const neu = F.double(r, 'b', id)!; expect(r.cuts.map((c) => c.id)).toEqual(['a', 'b', neu, 'c']); expect(r.captions.filter((c) => c.text === 'B').map((c) => [c.from, c.to])).toEqual([[5, 6.5], [8, 9.5]]); expect(r.voice.map((v) => v.at)).toEqual([5, 8]); expect(r.cues.map((v) => v.at)).toEqual([5.5, 8.5]); expect(r.captions.find((c) => c.text === 'C')!.from).toBe(11);
    expect(r.roles.filter((x) => x.ref === 'lost').map((x) => [x.at, x.to, x.acts[0]!.at])).toEqual([[4, 7, 4.5], [7, 10, 7.5]]); expect(r.roles[0]!.acts.map((a) => a.at)).toEqual([5, 8]); [4.5, 5.5, 6.5].forEach((t, i) => { for (const s of [t, t + 3]) valuesAt(r.roles[0]!.tracks[0]!.keys, s).forEach((v, k) => expect(Math.abs(v - was[i]![k]!), `${s}`).toBeLessThan(0.16)); }); expect(new Set(r.roles.map((x) => x.id)).size).toBe(r.roles.length); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r);
  });
  it('die einzige Einstellung eines neuen Films lässt sich verdoppeln: dieselben Figuren, kein Schwarz dazwischen', () => { const r = M.starter('meadow', id); F.double(r, r.cuts[0]!.id, id); expect(r.dur).toBe(10); expect(r.roles.map((x) => [x.ref, x.at, x.to])).toEqual([['hero', 0, 10], ['mate', 0, 10]]); expect(levelAt(r.veils.black, 5, 0)).toBe(0); expect(ends(r)).toEqual([1, 0, 0, 1]); valid(r); });
  it('Teilen: am Abspielkopf, am Rand in der Mitte', () => { const r = film(); F.splitAt(r, 'a', 1, 'x_1'); expect(r.cuts.map((c) => c.dur)).toEqual([1, 3, 3, 5]); F.splitAt(r, 'c', 7.01, 'x_2'); expect(r.cuts.map((c) => c.dur)).toEqual([1, 3, 3, 2.5, 2.5]); valid(r); });
});
describe('Film einfach: Vorschaubilder und Anzeige', () => {
  const all = (r: Reel) => r.cuts.map((c, i) => [c.id, F.look(r, i, 'wide')] as const), changed = (r: Reel, fn: (r: Reel) => void) => { const was = new Map(all(r)); fn(r); return all(r).filter(([k, v]) => was.get(k) !== v).map(([k]) => k); };
  it('nur geänderte Einstellungen brauchen ein neues Bild', () => {
    expect(changed(film(), (r) => { r.cams.b!.wide[0]!.p = [1, 1, 1]; })).toEqual(['b']); expect(changed(film(), (r) => { r.captions.push({ from: 1, to: 2, text: 'neu' }); r.cues = []; })).toEqual([]); expect(changed(film(), (r) => F.setPassage(r, 1, 'black'))).toEqual([]); expect(changed(film(), (r) => F.setLength(r, 'c', 7))).toEqual(['c']); expect(changed(film(), (r) => { r.cams.b!.tall[0]!.p = [1, 1, 1]; })).toEqual([]); expect(changed(film(), (r) => { r.roles[1]!.mute = true; })).toEqual(['b']);
    const r = film(); r.roles = []; expect(changed(r, (q) => F.moveCut(q, 'c', 0))).toEqual([]);
  });
  it('ein Klick springt dorthin, wo man etwas sieht', () => { const r = film(); F.setPassage(r, 1, 'black'); F.setPassage(r, 2, 'cross'); expect(F.sight(r, 0)).toBeGreaterThan(0.7); expect(F.sight(r, 1)).toBeCloseTo(4.4, 1); expect(F.sight(r, 2)).toBeCloseTo(7.6, 1); expect(F.middle(r, 1)).toBe(5.5); });
  it('Zeiten, Dauer und erster Satz in Alltagsschreibweise', () => { expect([0, 3.4, 12, 61, 754.99].map(F.clock)).toEqual(['0:00', '0:03', '0:12', '1:01', '12:34']); expect([3, 2.5, 0.52].map(F.length)).toEqual(['3 s', '2,5 s', '0,5 s']); const r = film(); expect([0, 1, 2].map((i) => F.sentence(r, i))).toEqual(['A', 'Held: B', 'C']); r.captions = []; expect(F.sentence(r, 0)).toBe(''); });
});
describe('Film einfach: Anordnung auf Zeit', () => {
  const known = ['viewport', 'hierarchy', 'inspector', 'cutscene', 'console'], film: L.Layout = { root: L.split('col', [0.6, 0.4], L.tabs(['viewport'], 'center'), L.tabs(['cutscene'], 'bottom')), floats: [] }, before = (): L.Layout => ({ root: L.split('row', [0.23, 0.77], L.tabs(['hierarchy'], 'left'), L.split('col', [0.7, 0.3], L.tabs(['viewport'], 'center'), L.tabs(['console', 'cutscene'], 'bottom', 'cutscene'))), floats: [{ x: 10, y: 20, w: 300, h: 200, tabs: L.tabs(['inspector']) }] });
  const setup = () => { const dock = { layout: before(), big: null as string | null, has: (id: string) => known.includes(id), use(l: L.Layout) { this.layout = l; this.big = null; }, maximize(id: string) { this.big = id; } }, ctx = { dock } as unknown as Ctx, layouts = new Layouts(ctx); return { dock, ctx, layouts }; };
  it('kommt genau zurück, auch groß gestellt und nach einem Wechsel der Ansicht dazwischen', () => { const { dock, ctx } = setup(); dock.big = 'viewport'; ctx.arrange!(film); expect(L.isOpen(dock.layout, 'hierarchy')).toBe(false); ctx.arrange!({ ...film, root: L.tabs(['viewport', 'cutscene']) }); ctx.arrange!(null); expect(dock.layout).toEqual(before()); expect(dock.big).toBe('viewport'); ctx.arrange!(null); expect(dock.layout).toEqual(before()); });
  it('ein geschlossenes Fenster kommt nicht wieder', () => { const { dock, ctx } = setup(); ctx.arrange!(film); ctx.arrange!(null, 'cutscene'); expect(L.isOpen(dock.layout, 'cutscene')).toBe(false); expect(L.isOpen(dock.layout, 'hierarchy')).toBe(true); });
  it('wer mittendrin selbst eine Anordnung wählt, behält sie', () => { const { dock, ctx, layouts } = setup(); ctx.arrange!(film); layouts.preset('scene'); const own = structuredClone(dock.layout); ctx.arrange!(null); expect(dock.layout).toEqual(own); });
});
