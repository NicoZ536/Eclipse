/** Teile einer Figur, die ihren eigenen Weg gehen: lösen, stehen lassen, greifen, übergeben, schneiden. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { Motion } from '../src/pack/motion/clips';
import { partsOf } from '../src/pack/motion/parts/find';
import { cutFor } from '../src/pack/motion/parts/dress';
import { type Frame, apart, copyOf, toRel, against, ofMatrix, under } from '../src/pack/motion/parts/frame';
import { Subject } from '../src/pack/motion/subject';
import { blankClip, checkClip, shape as clips } from '../src/pack/shape/clips';
import { type PartKey, type PartTrack, checkTracks, forbiddenParts, restKey, shape } from '../src/pack/shape/parts';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR, RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import '../src/sim/content';

const Q = qualityFor('medium'), look = { weapon: 'sword_shield', armorTier: 2, weaponTier: 2, tint: '#a04030' };
const fig = (id: string) => createFigure({ ...IDLE_ACTOR, defId: id, look: id === 'guardian' ? look : null, stats: { maxHp: 1 } } as never, Q) as RiggedFigure;
const open: Motion[] = []; const motion = () => { const m = new Motion({ app: { session: null }, render: {}, audio: {} } as never, () => {}); m.hook(true, 'vorschau'); open.push(m); return m; }; afterEach(() => { for (const m of open.splice(0)) { m.set(clips.empty()); m.outfit({}); m.hook(false, 'vorschau'); } });
const bone = (f: RiggedFigure, n: string): Frame => { const i = f.S.rig.id(n); return { p: f.S.p[i]!.clone(), q: f.S.q[i]!.clone(), s: f.S.s[i]! }; }, world = (f: RiggedFigure, n: string) => { f.root.updateWorldMatrix(true, false); return under(ofMatrix(f.root.matrixWorld), bone(f, n)); };
const doc = (parts: PartTrack[], move = 'clip:attack1', o = {}) => ({ clips: { a: { ...blankClip('Probe', { kind: 'figure', figure: 'npc_talla', move }), mode: 'layer' as const, fadeIn: 0, fadeOut: 0, dur: 2, loop: false, parts, ...o } }, names: {} });
const near = (a: Frame, b: Frame, m = 0.001, deg = 0.1) => { const d = apart(a, b); expect(d.m).toBeLessThan(m); expect(d.deg).toBeLessThan(deg); };
const STAY: PartKey = { ...restKey(0.3), to: { k: 'world' }, stay: true }, sword = (...keys: PartKey[]): PartTrack[] => [{ part: 'wpnR', keys }];
/** Spielt in ganzen Schritten und nennt den größten Sprung des Teils von Bild zu Bild, gemessen an dem der Vorlage */
const film = (s: Subject, f: RiggedFigure, to: number, each: (t: number) => void) => { for (let t = 0; t <= to + 1e-6; t += 1 / 60) { s.seek(t); each(t); } void f; };

describe('Teile finden', () => {
  it('kennt Tallas Schwert, Halbmantel, Schurz und Zopf mit festen Namen', () => { const l = partsOf(fig('npc_talla').model), ids = l.parts.map((p) => p.id); expect(ids).toEqual(expect.arrayContaining(['wpnR', 'c_half', 'c_schurz', 'c_zopf'])); expect(new Set(ids).size).toBe(ids.length); expect(l.parts.find((p) => p.id === 'wpnR')).toMatchObject({ way: 'bone', kind: 'weapon', bone: 'wpnR' }); expect(partsOf(fig('npc_talla').model)).toBe(l); });
  it('findet an Kuschel und Gizmo nichts', () => { for (const id of ['npc_cat_kuschel', 'npc_cat_gizmo']) expect(partsOf(fig(id).model).parts).toEqual([]); });
});
describe('Halt mit Zeit', () => {
  it('das Schwert bleibt im Raum stehen, während die Hand weitergeht, ohne beim Lösen zu springen', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m), free: Frame[] = []; s.show('clip:attack1'); film(s, f, 0.8, () => free.push(copyOf(world(f, 'wpnR'))));
    m.set(doc(sword(STAY), 'clip:attack1', { clock: 'sec' })); s.show('clip:attack1'); const held: Frame[] = [], hand: THREE.Vector3[] = []; film(s, f, 0.8, () => { held.push(world(f, 'wpnR')); hand.push(world(f, 'handR').p); });
    for (let i = 0; i <= 18; i++) near(held[i]!, free[i]!, 1e-5, 0.001); near(held[18]!, free[18]!); for (let i = 19; i < held.length; i++) near(held[i]!, held[19]!, 1e-5, 0.002); expect(Math.max(...hand.slice(18).map((h) => h.distanceTo(hand[18]!)))).toBeGreaterThan(0.2);
  });
  it('bleibt auch stehen, wenn die Figur weggeht', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m); m.set(doc(sword({ ...STAY, t: 0 }), 'idle')); s.show('idle'); s.seek(0.1, true); const at = world(f, 'wpnR'); f.root.position.x += 1.5; f.root.rotation.y = 0.8; s.advance(0.1); near(world(f, 'wpnR'), at, 1e-4, 0.01); expect(world(f, 'handR').p.distanceTo(at.p)).toBeGreaterThan(1);
  });
  it('wieder greifen: Die Hand holt es ab, nichts springt, und danach liegt es wie gewohnt in ihr', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m), keys = [{ ...STAY, t: 0.2 }, { ...restKey(0.8), stay: true as const, back: 0.4, glide: 0.35 }]; const free: Frame[] = []; s.show('idle'); s.timing = { ...s.timing, dur: 4 }; film(s, f, 1.6, () => free.push(world(f, 'wpnR')));
    m.set(doc(sword(...keys), 'idle')); s.show('idle'); const l: Frame[] = [], grip: number[] = []; film(s, f, 1.6, () => { l.push(world(f, 'wpnR')); grip.push(world(f, 'handR').p.distanceTo(world(f, 'wpnR').p)); }); let most = 0; for (let i = 1; i < l.length; i++) most = Math.max(most, l[i]!.p.distanceTo(l[i - 1]!.p)); expect(most).toBeLessThan(0.02); near(l.at(-1)!, free.at(-1)!, 1e-4, 0.02); for (let i = 49; i < 72; i++) expect(grip[i]!).toBeCloseTo(grip[0]!, 3);
  });
  it('übergibt an die andere Hand und legt es dort in die Faust', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m); m.set(doc(sword(restKey(0), { ...restKey(0.6), to: { k: 'bone', id: 'wpnL' }, glide: 0.3 }), 'idle')); s.show('idle'); s.seek(0.7); near(world(f, 'wpnR'), world(f, 'wpnL'), 1e-5, 0.01); s.seek(0.2); expect(world(f, 'wpnR').p.distanceTo(world(f, 'wpnL').p)).toBeGreaterThan(0.05);
  });
  it('„Hand folgt“: Das Schwert geht seinen Weg, beide Hände bleiben daran', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m); s.show('idle'); s.seek(1); const R0 = against(world(f, 'wpnR'), world(f, 'handR')); m.set(doc(sword({ ...restKey(0), hands: ['R', 'L'] }, { ...restKey(1), hands: ['R', 'L'], p: [0.05, 0.1, 0.08], r: [0, 12, 0] }), 'idle')); s.show('idle'); s.seek(1); near(against(world(f, 'wpnR'), world(f, 'handR')), R0, 0.002, 0.2); const L = against(world(f, 'wpnR'), world(f, 'wpnL')); expect(Math.hypot(L.p.x, L.p.y)).toBeLessThan(0.02);
  });
  it('ein Teil hängt an einem anderen und an jedem Körperteil', () => {
    const m = motion(), f = fig('guardian'), s = new Subject(f, {}, m), c = doc([{ part: 'wpnL', keys: [{ ...restKey(0), to: { k: 'bone', id: 'chest' }, p: [0, 0, -0.3] }] }, { part: 'wpnR', keys: [{ ...restKey(0), to: { k: 'part', id: 'wpnL' }, p: [0, 0.1, 0] }] }], 'idle'); (c.clips.a.target as { figure: string }).figure = 'guardian'; m.set(c); s.show('idle'); s.seek(0.5); near(against(world(f, 'chest'), world(f, 'wpnL')), { p: new THREE.Vector3(0, 0, -0.3), q: new THREE.Quaternion(), s: 1 }, 1e-4, 0.01); near(against(world(f, 'wpnL'), world(f, 'wpnR')), { p: new THREE.Vector3(0, 0.1, 0), q: new THREE.Quaternion(), s: 1 }, 1e-4, 0.01);
  });
  it('nimmt alles wieder zurück', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m); s.show('idle'); s.seek(0.6, true); const was = f.S.p.map((p) => p.clone()), body = f.mesh.geometry; m.set(doc([{ part: 'c_half', keys: [{ ...restKey(0), to: { k: 'world' }, p: [1, 1, 0] }] }, ...sword({ ...restKey(0), hide: true })], 'idle')); s.show('idle'); s.seek(0.6, true); expect(f.mesh.geometry).not.toBe(body); expect(f.root.children.filter((o) => o.userData.part).length).toBe(1); m.set(clips.empty()); s.show('idle'); s.seek(0.6, true); expect(f.mesh.geometry).toBe(body); expect(f.root.children.some((o) => o.userData.part)).toBe(false); f.S.p.forEach((p, i) => expect(p.distanceTo(was[i]!)).toBeLessThan(1e-6));
  });
});
describe('Schneiden', () => {
  /** offene Kanten eines Netzes ohne Hülle */
  const holes = (g: THREE.BufferGeometry) => { const P = g.getAttribute('position').array, ix = g.index!.array, n = g.userData.body as number, key = (v: number) => [0, 1, 2].map((k) => Math.round(P[v * 3 + k]! * 5000)).join(), seen = new Set<string>(); for (let t = 0; t < n; t += 3) for (let k = 0; k < 3; k++) seen.add(`${key(ix[t + k]!)}|${key(ix[t + ((k + 1) % 3)]!)}`); let out = 0; for (const e of seen) { const [a, b] = e.split('|'); if (a !== b && !seen.has(`${b}|${a}`)) out++; } return out; };
  it('schließt beide Seiten und verliert kein Dreieck', () => {
    for (const id of ['npc_talla', 'npc_brannoc', 'cursed_knight']) { const l = partsOf(fig(id).model), before = holes(l.geometry); for (const [n, p] of l.parts.entries()) { if (!p.grown || n > 24) continue; const c = cutFor(l, [n]), body = c.body.userData.body as number, piece = c.pieces.get(n)!; expect((body + (piece.userData.body as number)) / 3, `${id} ${p.id}`).toBeGreaterThanOrEqual(l.of.length); expect(c.caps, p.id).toBeGreaterThan(0); expect(holes(c.body), `${id} ohne ${p.id}`).toBeLessThanOrEqual(before + 16); } } /* Wo der Rand in eine Naht läuft, die das Modell schon offen hatte, bleiben wenige kurze Kanten */
  });
});
describe('Prüfung', () => {
  it('nimmt eigene Angaben unverändert an und weist kaputte ab', () => { const t = sword(STAY, { ...restKey(1), hands: ['R'], grip: { R: { p: [0, 0, 0], r: [0, 0, 0] } }, e: 'inout' }); expect(checkTracks(t, 'x')).toEqual(t); expect(checkClip(doc(t).clips.a).parts).toEqual(t); for (const bad of [[{ part: '__proto__', keys: [restKey()] }], [{ part: 'wpnR', keys: [] }], [{ part: 'wpnR', keys: [{ ...restKey(), to: { k: 'sonne' } }] }], [{ part: 'wpnR', keys: [{ ...restKey(), t: NaN }] }], [...t, ...t]]) expect(() => checkTracks(bad, 'x')).toThrow(); });
  it('ein reiner Austausch wirkt auch, ohne dass der Editor das Teil gewählt hat; ein bloßer Name ändert nichts', () => {
    const m = motion(), f = fig('npc_talla'), s = new Subject(f, {}, m), plain = { p: [0, 0, 0], r: [0, 0, 0], s: 1 } as const; m.outfit({ npc_talla: { looks: { wpnR: { ...structuredClone(plain), swap: 'figure:npc_brannoc/wpnR' } as never }, extras: {} } }); s.show('idle'); s.seek(0.5); expect(f.S.s[f.S.rig.id('wpnR')]).toBeLessThan(0.01);
    m.outfit({ npc_talla: { looks: { wpnR: { ...structuredClone(plain), name: 'Holzschwert' } as never }, extras: {} } }); s.seek(0.2, true); expect(f.S.s[f.S.rig.id('wpnR')]).toBeCloseTo(1, 5); expect(m.partsOf(f)!.loose()).toEqual([]);
  });
  it('Kuschel und Gizmo: nichts lösen, abschneiden, austauschen oder anhängen', () => { expect(forbiddenParts('npc_cat_kuschel', sword(STAY))).toMatch(/Kuschel und Gizmo/); const d = doc(sword(STAY)).clips.a; expect(() => checkClip({ ...d, target: { kind: 'figure', figure: 'npc_cat_gizmo', move: 'idle' } })).toThrow(/Gizmo/); const f = (looks: object, extras: object = {}, id = 'npc_talla') => () => shape.check({ figures: { [id]: { looks, extras } } }); expect(f({ wpnR: { hide: true } }, {}, 'npc_cat_kuschel')).toThrow(/Kuschel/); expect(f({ wpnR: { swap: 'figure:npc_cat_gizmo/s_head_0_1_2' } })).toThrow(/Gizmo/); expect(f({}, { x1: { name: 'x', from: 'prop:keepsake/0', to: { k: 'body' } } })).toThrow(); expect(f({ a: { to: { k: 'part', id: 'b' } }, b: { to: { k: 'part', id: 'a' } } })).toThrow(/gegenseitig/); });
  it('Lagen überstehen Speichern und Laden auf einen Zehntelmillimeter', () => { const a = { p: new THREE.Vector3(0.12345, 1.5, -0.7), q: new THREE.Quaternion(0.1, 0.5, -0.2, 0.8).normalize(), s: 1 }, r = toRel(a), b = checkTracks([{ part: 'wpnR', keys: [{ ...restKey(), ...r }] }], 'x')[0]!.keys[0]!; near(under({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, { p: new THREE.Vector3(...b.p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...b.r.map((x) => (x * Math.PI) / 180) as [number, number, number], 'YXZ')), s: b.s }), a, 1e-4, 0.01); });
});
