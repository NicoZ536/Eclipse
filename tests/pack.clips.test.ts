import { Vector3, Quaternion } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { Subject } from '../src/pack/motion/subject';
import { Motion } from '../src/pack/motion/clips';
import { movesOf } from '../src/pack/motion/moves';
import { Local, reach, turnOf } from '../src/pack/motion/skeleton';
import { type ClipDoc, blankClip, checkClip, forbidden, shape } from '../src/pack/shape/clips';
import { createFigure } from '../src/render/figures';
import { ChainSim } from '../src/render/figures/anim/chains';
import { IDLE_ACTOR, RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import '../src/sim/content';

const Q = qualityFor('medium'), look = { weapon: 'sword_shield', armorTier: 1, weaponTier: 1, tint: '#a04030' }, fig = (id: string) => createFigure({ ...IDLE_ACTOR, defId: id, look: id === 'guardian' ? look : null } as never, Q) as RiggedFigure;
const host = () => ({ app: { session: null }, render: {}, audio: {} }) as never, motion = () => new Motion(host(), () => {});
const at = (f: RiggedFigure, b: string) => f.S.p[f.S.rig.id(b)]!, bend = (o: Partial<ClipDoc> = {}): ClipDoc => ({ ...blankClip('Probe', { kind: 'figure', figure: 'guardian', move: 'act:probe' }), mode: 'layer', clock: 'move', dur: 3, fadeIn: 0, fadeOut: 0, tracks: [{ bone: 'armL', prop: 'rot', keys: [{ t: 0, v: [0, 0, 0] }, { t: 1, v: [0, 0, 60] }] }], ...o });
/** Längen aller Glieder: Reißt etwas ab, ändern sie sich */
const limbs = (f: RiggedFigure) => (['L', 'R'] as const).flatMap((s) => [['arm', 'fore'], ['fore', 'hand'], ['leg', 'shin'], ['shin', 'foot']].map(([a, b]) => at(f, a + s).distanceTo(at(f, b + s))));
const open: Motion[] = []; const use = (m: Motion) => { open.push(m); return m; }; afterEach(() => { for (const m of open.splice(0)) { m.set(shape.empty()); m.hook(false, 'vorschau'); } });

describe('Clips im Spiel', () => {
  it('hängt sich nur ein, solange es Clips gibt', () => { const u = RiggedFigure.prototype.update, s = ChainSim.prototype.step, m = use(motion()); m.set(shape.empty()); expect(RiggedFigure.prototype.update).toBe(u); m.set({ clips: { a: bend() }, names: {} }); expect(RiggedFigure.prototype.update).not.toBe(u); expect(ChainSim.prototype.step).not.toBe(s); m.set(shape.empty()); expect(RiggedFigure.prototype.update).toBe(u); expect(ChainSim.prototype.step).toBe(s); });
  it('legt eine Abweichung auf genau diese Bewegung, ohne ein Glied abzureißen, und nimmt sie wieder weg', () => {
    const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m), name = 'clip:attack1'; m.hook(true, 'vorschau'); s.show(name); s.seek(0.3, true); const arm = at(f, 'handL').clone(), chest = at(f, 'chest').clone(), len = limbs(f), doc = bend({ target: { kind: 'figure', figure: 'guardian', move: name } }); m.set({ clips: { a: doc }, names: {} }); s.seek(0.3, true);
    expect(at(f, 'handL').distanceTo(arm)).toBeGreaterThan(0.15); expect(at(f, 'chest').distanceTo(chest)).toBeLessThan(1e-6); limbs(f).forEach((l, i) => expect(l).toBeCloseTo(len[i]!, 4)); s.show('clip:attack2'); s.seek(0.3, true); const other = at(f, 'handL').clone(); m.set(shape.empty()); s.seek(0.3, true); expect(at(f, 'handL').distanceTo(other)).toBeLessThan(1e-6); s.show(name); s.seek(0.3, true); expect(at(f, 'handL').distanceTo(arm)).toBeLessThan(1e-6);
  });
  it('festgehaltene Füße bleiben stehen, während das Becken sinkt', () => {
    const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m); m.hook(true, 'vorschau'); s.show('idle'); s.seek(0.5, true); const foot = at(f, 'footL').clone(), hip = at(f, 'hips').y, sink = (pin: string[]) => bend({ target: { kind: 'figure', figure: 'guardian', move: 'idle' }, clock: 'sec', dur: 2, pin, tracks: [{ bone: 'hips', prop: 'pos', keys: [{ t: 0, v: [0, -0.18, 0] }] }] });
    m.set({ clips: { a: sink([]) }, names: {} }); s.seek(0.5, true); expect(at(f, 'footL').y).toBeLessThan(foot.y - 0.15); m.set({ clips: { a: sink(['footL', 'footR']) }, names: {} }); s.seek(0.5, true); expect(at(f, 'hips').y).toBeCloseTo(hip - 0.18, 2); expect(at(f, 'footL').distanceTo(foot)).toBeLessThan(0.01);
  });
  it('Hand und Fuß erreichen ihr Ziel mit unveränderten Längen; zu Fernes streckt nur', () => {
    const f = fig('guardian'); f.tick(0.02); const L = new Local(f.S); for (const [bone, d] of [['handR', [0.1, 0.12, 0.05]], ['footL', [0, 0.2, 0.1]], ['handL', [9, 0, 0]]] as const) { L.read(); const len = limbs(f), to = at(f, bone).clone().add(new Vector3(...d)), foot = new Quaternion().copy(f.S.q[f.S.rig.id(bone)]!); expect(reach(L, bone, to, foot)).toBe(true); if (d[0] < 5) expect(at(f, bone).distanceTo(to)).toBeLessThan(0.02); expect(f.S.q[f.S.rig.id(bone)]!.angleTo(foot)).toBeLessThan(1e-3); limbs(f).forEach((l, i) => expect(l).toBeCloseTo(len[i]!, 3)); }
  });
  it('dieselbe Stelle ergibt immer dieselbe Haltung', () => { const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m); m.hook(true, 'vorschau'); s.show('clip:heavy'); s.seek(0.4, true); const a = at(f, 'handR').clone(); s.seek(0.8); s.seek(0.1); s.seek(0.4, true); expect(at(f, 'handR').distanceTo(a)).toBeLessThan(1e-5); });
  it('auch nach dem Abspielen, kurz nach dem Neubeginn der Schleife', () => { const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m); m.hook(true, 'vorschau'); s.show('clip:heavy'); s.seek(0.1, true); const a = at(f, 'handR').clone(); let was = 0; s.seek(0, true); do { was = s.t; s.play(0.021, true); } while (s.t >= was); expect(s.t).toBeLessThan(0.1); s.seek(0.1); expect(at(f, 'handR').distanceTo(a)).toBeLessThan(1e-3); });
  it('misst den Treffer einer Fähigkeit an der Regel und einen Doppelschritt am Gang', () => { const m = use(motion()), f = fig('lost'), s = new Subject(f, { defId: 'lost', kind: 'enemy', team: 'foes' }, m); m.hook(true, 'vorschau'); const t = s.show('clip:attack1'); expect(t.marks!.strike).toBeCloseTo(0.3); expect(s.uOf(t.marks!.strike)).toBeGreaterThan(0.9); const g = s.show('walk'); expect(g.loops).toBe(true); expect(g.dur).toBeGreaterThan(0.4); expect(g.dur).toBeLessThan(2.5); for (let i = 1; i < g.u.length; i++) expect(g.u[i]!).toBeGreaterThanOrEqual(g.u[i - 1]!); });
  it('eine geänderte Größe bleibt über viele Bilder gleich und ist danach spurlos fort', () => {
    for (const bone of ['', 'head']) {
      const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m), name = 'clip:attack1', size = () => f.S.s[f.S.rig.id('head')]!; m.hook(true, 'vorschau'); s.show(name); s.seek(0.3, true); const plain = [...f.S.s], head = at(f, 'head').clone();
      m.set({ clips: { a: bend({ target: { kind: 'figure', figure: 'guardian', move: name }, tracks: [{ bone, prop: 'scale', keys: [{ t: 0, v: [2] }] }] }) }, names: {} }); s.seek(0.3, true); expect(size()).toBeCloseTo(2, 4); for (let i = 0; i < 40; i++) s.play(1 / 60, true); expect(size()).toBeCloseTo(2, 4);
      m.set(shape.empty()); s.seek(0.3, true); expect([...f.S.s]).toEqual(plain); expect(at(f, 'head').distanceTo(head)).toBeLessThan(1e-6); m.hook(false, 'vorschau'); expect([...f.S.s]).toEqual(plain);
    }
  });
  it('ein Clip für alle Fassungen weicht dem einer bestimmten Fassung, nicht aber den übrigen', () => {
    const m = use(motion()), f = fig('guardian'), s = new Subject(f, { defId: 'guardian' }, m), name = 'clip:hit', hand = (take: number) => { s.show(name, take); s.seek(0.15, true); return [...f.S.s][f.S.rig.id('head')]!; }, big = (k: number, take?: number) => bend({ target: { kind: 'figure', figure: 'guardian', move: name, ...(take === undefined ? {} : { take }) }, tracks: [{ bone: 'head', prop: 'scale', keys: [{ t: 0, v: [k] }] }] }); m.hook(true, 'vorschau'); m.eager.add(f);
    for (const clips of [{ a: big(2), b: big(3, 1) }, { b: big(3, 1), a: big(2) }]) { m.set({ clips, names: {} }); expect(hand(0)).toBeCloseTo(2, 3); expect(hand(1)).toBeCloseTo(3, 3); expect(hand(2)).toBeCloseTo(2, 3); } m.set({ clips: { a: big(2) }, names: {} }); expect(hand(1)).toBeCloseTo(2, 3); m.set(shape.empty()); m.hook(false, 'vorschau');
  });
  it('kennt die Bewegungen von Held und Gegner samt Fassungen', () => { const l = movesOf(fig('guardian').model); expect(l.map((x) => x.key)).toEqual(expect.arrayContaining(['idle', 'run', 'clip:attack1', 'clip:death', 'clip:guard', 'stir:calm'])); expect(l.find((x) => x.key === 'clip:hit')!.takes.length).toBeGreaterThan(2); });
  it('gedrehte Winkel und Matrizen bleiben gleich gemeint', () => { const q = turnOf(20, -130, 45, new Quaternion()), v = new Vector3(0, 0, 1).applyQuaternion(q); expect(v.length()).toBeCloseTo(1); });
});
describe('Form der Clips', () => {
  it('nimmt Eigenes unverändert wieder an und weist Kaputtes ab', () => { const d = bend(); expect(checkClip(JSON.parse(JSON.stringify(d)))).toEqual(d); expect(() => shape.check({ clips: { a: { ...d, tracks: [{ bone: 'armL', prop: 'dreh', keys: [] }] } } })).toThrow(/dreh/); expect(() => shape.check({ clips: { a: { name: 'x' } } })).toThrow(/x/); expect(shape.count(shape.check({}))).toBe(0); });
  it('den Katern stößt nichts zu', () => { for (const move of ['clip:death', 'clip:hit', 'clip:stagger']) expect(forbidden(bend({ target: { kind: 'figure', figure: 'npc_cat_kuschel', move } }))).toMatch(/Kater/); expect(forbidden(bend({ target: { kind: 'figure', figure: 'npc_cat_gizmo', move: 'idle' }, events: [{ id: '1', t: 0, kind: 'hit' }] }))).toMatch(/Kater/); expect(forbidden(bend({ target: { kind: 'figure', figure: 'npc_cat_gizmo', move: 'idle' } }))).toBeNull(); expect(() => checkClip(bend({ target: { kind: 'figure', figure: 'npc_cat_gizmo', move: 'clip:downed' } }))).toThrow(/Kater/); });
});
