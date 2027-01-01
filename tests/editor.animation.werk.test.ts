import './packs.all';
import '../src/sim/content';
import { Quaternion, Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { blend } from '../src/editor/modules/animation/game/blend';
import { dialsOf } from '../src/editor/modules/animation/game/face';
import { Bench, Sampler, drain, fitReel, nameAll } from '../src/editor/modules/animation/game/sampler';
import { Motion } from '../src/pack/motion/clips';
import { movesOf, takesOf } from '../src/pack/motion/moves';
import { Local, turnOf } from '../src/pack/motion/skeleton';
import { Subject } from '../src/pack/motion/subject';
import { type ClipDoc, blankClip, shape } from '../src/pack/shape/clips';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Abilities, Enemies } from '../src/sim/registry';

const Q = qualityFor('medium'), HERO = { weapon: 'sword_shield', armorTier: 1, weaponTier: 1, tint: '#a04030' }, open: { m: Motion; s?: Sampler }[] = [];
const set = (id: string) => { const foe = Enemies.find(id), base = { defId: id, kind: foe ? 'enemy' : 'player', scale: foe?.scale ?? 1 } as never, f = createFigure({ ...IDLE_ACTOR, defId: id, look: foe ? null : HERO } as never, Q) as RiggedFigure, m = new Motion({ app: { session: null }, render: {}, audio: {} } as never, () => {}), s = new Sampler(f.model, Q, base, m); open.push({ m, s }); return { f, m, s, base }; };
afterEach(() => { for (const x of open.splice(0)) { x.s?.dispose(); x.m.set(shape.empty()); x.m.hook(false, 'vorschau'); } });
/** Abweichung im Raum an Rumpf, Kopf, Händen, Füßen (m), dazu Haltungen und Zwischenschlüssel */
const judge = (id: string, moves: string[]) => { const { s } = set(id); return moves.map((move) => { const r = drain(s.run(move, 0)), f = drain(fitReel(r)), b = new Bench(r.rig), doc: ClipDoc = { ...blankClip('x', { kind: 'figure', figure: id }), clock: r.clock, dur: r.clock === 'gait' ? 1 : r.clock === 'sec' ? r.timing.dur : r.timing.end, tracks: f.tracks }, ids = r.rig.names.flatMap((n, i) => (/^(hips|chest|head|hand|foot|front|back)/.test(n) ? [i] : [])); let far = 0; r.u.forEach((u, k) => { b.show(r, u, doc); for (const i of ids) { const a = r.at[k]!, p = b.S.p[i]!; far = Math.max(far, Math.hypot(p.x - a[i * 3]!, p.y - a[i * 3 + 1]!, p.z - a[i * 3 + 2]!)); } }); return { move, far, poses: f.poses.length, frames: r.u.length, keys: f.tracks.reduce((n, t) => n + t.keys.length, 0) / f.tracks.length, names: nameAll(r, f.poses, false) }; }); };

describe('Schlüsselposen der eingebauten Bewegungen', () => {
  it.each([['guardian', 0.01], ['lost', 0.01], ['npc_talla', 0.01], ['npc_cat_gizmo', 0.01], ['fallen_guardian', 0.025], ['ash_tyrant', 0.025], ['hollow_stag', 0.03]] as const)('Stand von %s: Die Schleife schließt sich, ohne sichtbar abzuweichen', (id, most) => { expect(judge(id, ['idle'])[0]!.far).toBeLessThan(most); }, 60_000);
  it('beginnt der Stand erst später, zeigt die Figur dieselbe Stelle wie die Erfassung', () => {
    const { f, m, s, base } = set('ash_tyrant'), r = drain(s.run('idle', 0)), from = r.timing.from!; expect(from).toBeGreaterThan(0); const own = new Subject(f, base, m); own.show('idle'); own.timing = { ...own.timing, dur: r.timing.dur, from }; const head = r.rig.id('head');
    for (const k of [0, 40, r.at.length - 1]) { own.seek(r.sec[k]!, true); const p = f.S.p[head]!; expect(Math.hypot(p.x - r.at[k]![head * 3]!, p.y - r.at[k]![head * 3 + 1]!, p.z - r.at[k]![head * 3 + 2]!)).toBeLessThan(0.01); } own.dispose();
  }, 60_000);
  const cases: [string, string[], number][] = [['guardian', ['idle', 'walk', 'run', 'clip:heavy', 'clip:attack1', 'clip:death', 'clip:leap'], 0.03], ['lost', ['walk', 'act:lost_claw', 'clip:stagger'], 0.03], ['rime_walker', ['walk', 'clip:attack1'], 0.04], ['hollow_stag', ['walk', 'clip:attack1', 'act:hs_gore'], 0.045]];
  it.each(cases)('%s: wenige Haltungen, im Bild kein Unterschied', (id, moves, most) => {
    for (const x of judge(id, moves)) { expect(x.far, `${id} ${x.move}`).toBeLessThan(most); expect(x.poses, `${id} ${x.move}`).toBeGreaterThanOrEqual(3); expect(x.poses, `${id} ${x.move}`).toBeLessThanOrEqual(x.move === 'idle' ? 5 : 9); expect(x.keys, `${id} ${x.move}: Schlüssel je Knochen`).toBeLessThan(x.frames * 0.3); expect(new Set(x.names).size).toBe(x.names.length); }
  });
  it('nennt Ausholen, Treffer und Fußkontakte beim Namen', () => { const [hit, walk] = judge('guardian', ['clip:heavy', 'walk']); expect(hit!.names).toEqual(expect.arrayContaining(['Anfang', 'Ausholen', 'Treffer', 'Ende'])); expect(walk!.names.some((n) => /Fuß setzt auf/.test(n))).toBe(true); });
  it('die unsichtbare Figur tastet dasselbe ab, was die gezeigte tut', () => {
    const { f, m, s, base } = set('guardian'), show = new Subject(f, base, m); m.hook(true, 'vorschau'); for (const move of ['clip:thrust', 'act:greatsword_l1', 'run']) { const r = drain(s.run(move, 0)), i = f.S.rig.id('handR') * 3; show.show(move, 0); for (const k of [5, 14, 22]) { show.seek(0, true); show.seek(r.sec[k]!); const p = f.S.p[i / 3]!, a = r.at[k]!; expect(Math.hypot(p.x - a[i]!, p.y - a[i + 1]!, p.z - a[i + 2]!), `${move} ${k}`).toBeLessThan(1e-3); } } show.dispose();
  });
});
describe('Vorschau', () => {
  it('Fähigkeiten ohne eigene Bewegung zeigen immer dieselbe Fassung und nennen alle', () => { const { f, m, base } = set('guardian'), id = Abilities.all().find((a) => a.classId === 'guardian' && takesOf(f.model, `act:${a.id}`).length > 1)!.id, s = new Subject(f, base, m); m.hook(true, 'vorschau'); expect(movesOf(f.model, [id]).find((x) => x.key === `act:${id}`)!.takes.length).toBeGreaterThan(1); s.show(`act:${id}`); const at: string[] = []; for (let n = 0; n < 4; n++) { s.seek(0, true); s.seek(0.2); at.push(f.S.p[f.S.rig.id('handR')]!.toArray().map((x) => x.toFixed(4)).join()); } expect(new Set(at).size).toBe(1); s.dispose(); });
  it('Auffrischen lässt die Haltung stehen, auch mitten im schnellsten Schlag', () => { const { f, m, base } = set('guardian'), s = new Subject(f, base, m), n = f.S.n; m.hook(true, 'vorschau'); m.lead.set(f, () => s.t); m.probe = { fig: f, id: '', q: Array.from({ length: n }, () => new Quaternion()), p: Array.from({ length: n }, () => new Vector3()), s: new Float32Array(n) }; s.show('clip:leap'); for (const t of [0.29, 0.45, 0.6]) { s.seek(0, true); s.seek(t); const a = f.S.p.map((x) => x.clone()); s.refresh(); const core = ['hips', 'head', 'handR', 'wpnR', 'footL'].map((b) => f.S.rig.id(b)); for (const i of core) expect(f.S.p[i]!.distanceTo(a[i]!)).toBeLessThan(1e-6); } m.probe = null; s.dispose(); });
});
describe('Ebenen, Stärke, Gangarten', () => {
  const angle = (f: RiggedFigure, a: Quaternion) => (f.S.q[f.S.rig.id('head')]!.angleTo(a) * 180) / Math.PI;
  it('ein Zusatz wirkt mit seiner Stärke, stumm gar nicht', () => {
    const { f, m, base } = set('guardian'), s = new Subject(f, base, m); m.hook(true, 'vorschau'); s.show('clip:attack1'); s.seek(0.2, true); const was = f.S.q[f.S.rig.id('head')]!.clone(), doc = (weight: number, o: Partial<ClipDoc> = {}, mute = false): ClipDoc => ({ ...blankClip('x', { kind: 'figure', figure: 'guardian', move: 'clip:attack1' }), mode: 'layer', clock: 'move', dur: 3, fadeIn: 0, fadeOut: 0, layers: [{ id: 'l1', name: 'Kopf', weight, ...(mute ? { mute: true } : {}), tracks: [{ bone: 'head', prop: 'rot', keys: [{ t: 0, v: [0, 40, 0] }] }] }], ...o }), turn = (d: ClipDoc) => { m.set({ clips: { a: d }, names: {} }); s.seek(0.2, true); return angle(f, was); };
    expect(turn(doc(1))).toBeCloseTo(40, 1); expect(turn(doc(0.5))).toBeCloseTo(20, 1); expect(turn(doc(1, {}, true))).toBeCloseTo(0, 2); expect(turn(doc(1, { weight: 0.25 }))).toBeCloseTo(10, 1); s.dispose();
  });
  it('ein Clip für den Lauf lässt das Gehen in Ruhe, `gait` gilt weiter für beides', () => {
    const { f, m, base } = set('guardian'), s = new Subject(f, base, m); m.hook(true, 'vorschau'); const doc = (move: string): ClipDoc => ({ ...blankClip('x', { kind: 'figure', figure: 'guardian', move }), mode: 'layer', clock: 'gait', dur: 1, fadeIn: 0, fadeOut: 0, tracks: [{ bone: 'head', prop: 'rot', keys: [{ t: 0, v: [0, 40, 0] }] }] }), turn = (move: string, clip: string) => { m.set(shape.empty()); s.show(move); s.seek(0.3, true); const was = f.S.q[f.S.rig.id('head')]!.clone(); m.set({ clips: { a: doc(clip) }, names: {} }); s.seek(0.3, true); return angle(f, was); }; expect(turn('run', 'run')).toBeCloseTo(40, 1); expect(turn('walk', 'run')).toBeCloseTo(0, 2); expect(turn('walk', 'gait')).toBeCloseTo(40, 1); s.dispose();
  });
  it('mischen: null bleibt, eins wird die zweite, dazwischen liegt dazwischen', () => {
    const { s } = set('guardian'), of = (move: string) => { const r = drain(s.run(move, 0)); return { r, src: { tracks: drain(fitReel(r)).tracks, clock: r.clock, dur: 3 } }; }, a = of('clip:attack1'), b = of('clip:sweep'), hand = (tracks: ClipDoc['tracks'], u: number) => { const w = new Bench(a.r.rig); w.show(a.r, u, { ...blankClip('x', { kind: 'figure', figure: 'guardian' }), clock: 'move', dur: 3, tracks }); return w.S.p[a.r.rig.id('handR')]!.clone(); }, mix = (share: number, over?: [number, number]) => drain(blend(a.src, b.src, { share, ...(over ? { over } : {}) }, [0.86, 1.06], 60, false)).tracks;
    for (const u of [0.5, 1.06, 2]) { const A = hand(a.src.tracks, u), Z = hand(b.src.tracks, u); expect(hand(mix(0), u).distanceTo(A)).toBeLessThan(0.05); expect(hand(mix(1), u).distanceTo(Z)).toBeLessThan(0.05); } const late = mix(1, [0.3, 0.7]); expect(hand(late, 0.3).distanceTo(hand(a.src.tracks, 0.3))).toBeLessThan(0.05); expect(hand(late, 2.6).distanceTo(hand(b.src.tracks, 2.6))).toBeLessThan(0.05);
  });
});
describe('Gesicht', () => {
  const face = (id: string) => { const f = createFigure({ ...IDLE_ACTOR, defId: id, look: id === 'arcanist' ? { ...HERO, weapon: 'staff' } : null } as never, Q) as RiggedFigure; f.tick(0.02); const L = new Local(f.S); L.read(); return L; };
  it('jeder Regler steht nach dem Setzen auf seinem Wert', () => { const L = face('arcanist'), l = dialsOf(L); expect(l.map((d) => d.key)).toEqual(['lids', 'lookX', 'lookY', 'brows', 'frown', 'smile', 'talk']); for (const d of l) for (const k of [d.min, d.max * 0.6]) { for (const g of d.write(L, k)) { const i = L.S.rig.id(g.bone); if (g.q) L.q[i]!.copy(g.q); if (g.p) L.p[i]!.copy(g.p); } expect(d.read(L), `${d.key} ${k}`).toBeCloseTo(k, 2); } });
  it('wer kein Gesicht hat, bekommt keine Regler', () => { expect(dialsOf(face('guardian'))).toEqual([]); expect(dialsOf(face('hollow_stag')).map((d) => d.key)).toEqual(['jaw']); expect(turnOf(0, 0, 0, new Quaternion()).w).toBe(1); });
});
