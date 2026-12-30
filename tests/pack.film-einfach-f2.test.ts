import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { previewCast } from '../src/app/filmPreview';
import type { FilmId } from '../src/contracts/film';
import { sizeOf, solidOf } from '../src/editor/modules/cutscene/game/survey';
import { Room } from '../src/editor/modules/cutscene/game/solid';
import { makeDeck } from '../src/film/deck';
import { SCRIPTS } from '../src/film/script';
import { Motion } from '../src/pack/motion/clips';
import { Hull, Reels } from '../src/pack/motion/reels';
import { partsOf } from '../src/pack/motion/troupe';
import { type FilmDoc, type RoleDoc, emptyReel, shape, starts } from '../src/pack/shape/cutscenes';
import { FilmScene, filmSets } from '../src/render/film/film';
import type { FilmSet } from '../src/render/film/sets/common';
import { qualityFor } from '../src/render/quality';

await filmSets.whole();
const deps = { q: qualityFor('low'), tex: { detail: { texture: new THREE.Texture() } } } as never, cast = previewCast('guardian'), host = { app: {}, render: {}, audio: {} } as never;
let reels = new Reels(new Motion(host, () => {})); afterEach(() => { reels.set(shape.empty()); reels = new Reels(new Motion(host, () => {})); });
const set = (films: Record<string, FilmDoc>) => reels.set(shape.check(JSON.parse(JSON.stringify({ films }))));
const role = (r: Partial<RoleDoc>): RoleDoc => ({ id: 'r1', kind: 'figure', ref: 'lost', name: 'Wache', at: 0, to: 99, tracks: [], acts: [], ...r });
const own = (...roles: RoleDoc[]): FilmDoc => ({ own: true, name: 'Probe', reel: { ...emptyReel(), dur: 4, hold: 3.4, handover: 3.8, cuts: [{ id: 'x_p_1', dur: 4, set: 'stage', film: 'stage', cut: 'meadow', shot: 1 }], cams: { x_p_1: { wide: [{ t: 0, p: [0, 1.5, 6], l: [0, 1, 0], fov: 35 }], tall: [{ t: 0, p: [0, 1.5, 9], l: [0, 1, 0], fov: 45 }] } }, roles } });
const walk = (from: number[], to: number[], a = 0, b = 3) => ({ bone: '', prop: 'pos' as const, keys: [{ t: a, v: from, e: 'linear' as const }, { t: b, v: to, e: 'step' as const }] });
function roll(id: string, to: number, each?: (s: FilmScene, t: number) => void) { const s = new FilmScene(id as FilmId, cast, deps); s.finish(); const k = makeDeck(id as FilmId, cast); for (let t = 0; t <= to + 1e-6; t += 1 / 30) { k.clock.seek(t); s.show(k, 1 / 30, 1.78); each?.(s, t); } return s; }
const setOf = (s: FilmScene, key: string) => { const h = (s as unknown as { sets: Map<string, FilmSet> }).sets.get(key); return h instanceof Hull ? h.inner : h!; };

describe('Film einfach: Figuren im echten Filmsystem', () => {
  it('ein Darsteller des Schauplatzes geht mit eigenen Schritten und wird danach wieder frei', () => {
    /* Bild 2 des Films „Die Kette“: Vater im Winterhof */ const cut = SCRIPTS.kette.cuts.findIndex((c) => c.set === 'yard'), at = starts(SCRIPTS.kette.cuts.map((c) => ({ dur: c.dur }) as never))[cut]!, end = at + 2.4, feet = (s: FilmScene) => { const p = partsOf(setOf(s, 'yard')).figures[0]!, S = p.fig!.S, out = ['footR', 'footL'].map((n) => S.p[S.rig.index.get(n)!]!.z); return { x: p.o.position.x, z: p.o.position.z, step: out[0]! - out[1]! }; };
    const run = (d: Partial<RoleDoc> | null) => { set(d ? { kette: { reel: { roles: [role({ id: 'p', kind: 'part', ref: 'yard|p0', at, to: at + 6, ...d })] } } } : {}); const l: ReturnType<typeof feet>[] = [], s = roll('kette', end, (q, t) => { if (t > at + 0.7) l.push(feet(q)); }); return { l, s }; };
    const plain = run(null).l, tracks = [walk([0, 0, 0], [0, 0, 3.4], at, at + 2.4)], glide = run({ tracks }).l, go = run({ tracks, walk: true }), swing = (l: typeof plain) => Math.max(...l.map((x) => x.step)) - Math.min(...l.map((x) => x.step)); expect(go.l.at(-1)!.z - plain.at(-1)!.z).toBeCloseTo(3.4, 0); expect(swing(go.l), 'schreitet').toBeGreaterThan(swing(glide) + 0.25);
    /* Rolle fort: Sein vorgegebenes Spiel gilt wieder, und die Eingriffe an der Puppe sind weg */ const inner = setOf(go.s, 'yard'), p = partsOf(inner).figures[0]!; expect(Object.hasOwn(p.fig!, 'tick')).toBe(true); const crew = reels.troupeOf(go.s.st)!; crew.before(); crew.guide({ ...emptyReel() }, 'yard', inner, end); expect(Object.hasOwn(p.fig!, 'tick')).toBe(false); expect(Object.hasOwn(p.doll!, 'pose')).toBe(false);
  });
  it('Größe wirkt, und wer nach hinten geht, schaut auch dorthin', () => {
    set({ x_p: own(role({ tracks: [{ bone: '', prop: 'scale', keys: [{ t: 0, v: [1.5] }] }] }), role({ id: 'r2', tracks: [walk([2, 0, 0], [2, 0, -4]), { bone: '', prop: 'rot', keys: [{ t: 0, v: [0, 180, 0] }] }] }), role({ id: 'r3', tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [4, 0, 0] }] }] })) });
    const s = roll('x_p', 1.5), crew = reels.troupeOf(s.st)!, tall = (id: string) => { const b = sizeOf(crew.figureOf(id)!); return b.body.hi[1] - b.body.lo[1]; }; expect(tall('r1') / tall('r3')).toBeCloseTo(1.5, 1); expect(Math.abs(crew.figureOf('r2')!.root.rotation.y)).toBeCloseTo(Math.PI, 1);
  });
  it('gemessen wird die echte Figur: Kopf oben, ohne Waffe, im Maßstab', () => {
    set({ x_p: own(role({ ref: 'npc_kid' }), role({ id: 'r2', ref: 'c_arcanist', tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [2, 0, 0] }] }] }), role({ id: 'r3', ref: 'hollow_stag', tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [-4, 0, 0] }] }] })) }); const s = roll('x_p', 0.5), crew = reels.troupeOf(s.st)!, of = (id: string) => sizeOf(crew.figureOf(id)!), kid = of('r1'), mage = of('r2'), stag = of('r3');
    for (const b of [kid, mage]) { expect(b.head.hi[1]).toBeGreaterThan(b.body.hi[1] - 0.06); expect(b.head.hi[1] - b.head.lo[1]).toBeLessThan((b.body.hi[1] - b.body.lo[1]) * 0.35); } expect(kid.body.hi[1]).toBeLessThan(mage.body.hi[1] * 0.8); expect(mage.body.hi[1], 'der Stab zählt nicht').toBeLessThan(2.4); expect(stag.head.lo[2], 'der Kopf des Hirschs ist vorn').toBeGreaterThan(0.2);
    const room = new Room([solidOf([setOf(s, 'stage@meadow').group], s.st.mat, new THREE.Vector3(), new Set())]); expect(room.ground(0, 0, 0)).toBeCloseTo(0, 1); expect(room.floor(0, 2, 0)).toBeCloseTo(0, 1);
  });
  it('die Probe zeigt eine Bewegung, ohne den Film zu ändern', () => {
    set({ x_p: own(role({})) }); const s = roll('x_p', 0.5), crew = reels.troupeOf(s.st)!, k = makeDeck('x_p' as FilmId, cast), f = crew.figureOf('r1')!, hand = () => f.S.p[f.S.rig.index.get('handR')!]!.clone(); k.clock.seek(0.5); const still = hand(); crew.trial = { who: 'r1', move: 'clip:attack1', take: 0, dt: 0, fresh: true }; let far = 0; for (let i = 0; i < 20; i++) { crew.trial.dt = 1 / 30; s.show(k, 0, 1.78); far = Math.max(far, hand().distanceTo(still)); } expect(far).toBeGreaterThan(0.2); crew.trial = null; crew.rewind(); s.show(k, 0, 1.78); expect(hand().distanceTo(still)).toBeLessThan(0.12);
  });
});
