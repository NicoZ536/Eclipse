import { afterEach, describe, expect, it } from 'vitest';
import './helpers';
import { type EffectsData, type Layer, type LayerKind, BODIES, GROUNDS, IMAGES, KINDS, LIMITS, MARKS, NORMAL, PALETTES, SHOTS, SOLIDS, TEMPLATES, WALLS, countOf, defaults, endOf, layer, lengthOf, recolor, shape, shaped } from '../src/pack/shape/effects';
import { type Call, fitOf, onScreen, toCall, toLayer, turned } from '../src/pack/view/effects/calls';
import { engage, keyOf, watchOf, within } from '../src/pack/view/effects/hook';
import { FORM } from '../src/render/fx/zonesUpright';
import { ZONE_SOLID } from '../src/render/fx/zonesModels';
import { SOLID } from '../src/render/fx/solids';
import { namedLook } from '../src/render/fx/zonesLooks';
import { hasShotLook } from '../src/render/fx/projectiles';
import { palIndex } from '../src/render/fx/zonesGl';
import { SPR, type FxKit } from '../src/render/fx/types';
import { Stage, onScreen as gameScreen } from '../src/render/fx/recipes/util';
import type { GameSession } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';

const own = (layers: unknown[] = [], more: object = {}) => ({ own: { x_abc: { name: 'Feuer', r: 1, every: 1.5, all: NORMAL, layers, ...more } }, changed: {}, abilities: {} });
/** Zeichenkasten, der nur mitschreibt */
const recorder = () => { const calls: [string, unknown[]][] = [], fn = (n: string) => (...a: unknown[]) => { calls.push([n, a]); }, scene = {}; const kit = { ctx: { scene, q: { particles: 1, tier: 'high' }, lights: { flash: fn('light') }, shake: fn('shake'), kick: fn('kick'), flash: fn('flash'), shock: fn('shock') }, emit: fn('emit'), debris: fn('debris'), rise: fn('rise'), decal: fn('decal'), pillar: fn('pillar'), beam: fn('beam'), lance: fn('lance'), slash: fn('slash'), forms: { add: fn('form'), solid: fn('solid') } } as unknown as FxKit; return { kit, calls, scene }; };

describe('Form der Effekte', () => {
  it('jede Vorlage besteht die Prüfung unverändert', () => { for (const t of TEMPLATES) { const e = t.make(), d = shape.check({ own: { x_abc: e }, changed: {}, abilities: {} }); expect(d.own.x_abc, t.id).toEqual(e); expect(lengthOf(e.layers)).toBeGreaterThan(0); expect(countOf(e.layers)).toBeLessThanOrEqual(LIMITS.total); } });
  it('kennt jedes Bild, jede Form und jeden Farbsatz des Spiels', () => {
    expect(new Set([...IMAGES, ...MARKS].map(([id]) => id))).toEqual(new Set(Object.values(SPR))); expect(new Set(BODIES.map(([id]) => id))).toEqual(new Set(Object.keys(SOLID))); expect(new Set(WALLS.map(([id]) => id))).toEqual(new Set(Object.keys(FORM))); for (const [id] of SOLIDS) expect(ZONE_SOLID, id).toHaveProperty(id);
    for (const [id] of GROUNDS) expect(namedLook(id), id).toBeTruthy(); for (const [id] of SHOTS) expect(hasShotLook(id), id).toBe(true);
    const seen = PALETTES.map(([id]) => palIndex(id as never)); expect(new Set(seen).size).toBe(PALETTES.length); expect(palIndex('sorrow')).toBe(PALETTES.length - 1);
  });
  it('rückt Zahlen in ihre Grenzen und ergänzt Fehlendes', () => { const l = shape.check(own([{ id: 'a', kind: 'burst', t: 99, at: [0, 900, 0], times: 500, gap: 1, p: { n: 1e9, size: [-5, 80], c1: '#FF0000' } }])).own.x_abc!.layers[0]!; expect(l.t).toBe(LIMITS.dur); expect(l.at[1]).toBe(60); expect(l.times).toBe(LIMITS.times); expect(l.p.n).toBe(LIMITS.n); expect(l.p.size).toEqual([0.02, 8]); expect(l.p.c1).toBe('#ff0000'); expect(l.p.life).toEqual(defaults('burst').life); });
  it.each([['fremde Art', own([{ kind: 'eval', p: {} }])], ['Farbe als Text', own([{ kind: 'burst', p: { c1: 'red;}' } }])], ['Zahl als Text', own([{ kind: 'burst', p: { n: '5' } }])], ['unendlich', own([{ kind: 'burst', at: [0, Infinity, 0], p: {} }])], ['Klang mit Pfad', own([{ kind: 'sound', p: { name: '../../x.mp3' } }])], ['zu viele Schichten', own(Array.from({ length: LIMITS.layers + 1 }, () => ({ kind: 'burst', p: {} })))], ['Kennung', { own: { constructor: {} }, changed: {}, abilities: {} }], ['Prototyp', JSON.parse('{"own":{"__proto__":{"name":"a","layers":[]}},"changed":{},"abilities":{}}')], ['fremder Effekt an Fähigkeit', { own: {}, changed: {}, abilities: { slam: { hit: 'alert(1)' } } }], ['kein Objekt', []]])('weist ab: %s', (_n, raw) => { expect(() => shape.check(raw)).toThrow(); });
  it('gleiche Kennungen zweier Schichten werden eindeutig', () => { const l = shape.check(own([{ id: 'a', kind: 'burst', p: {} }, { id: 'a', kind: 'burst', p: {} }])).own.x_abc!.layers; expect(new Set(l.map((x) => x.id)).size).toBe(2); });
  it('ein leerer Abschnitt zählt nichts, alte Projekte haben ihn nicht', () => { expect(shape.count(shape.empty())).toBe(0); expect(shape.check({})).toEqual(shape.empty()); });
});

describe('Regler über den ganzen Effekt', () => {
  it('Farbe drehen: Rot wird bei 120° Grün, Grau bleibt grau', () => { expect(recolor('#ff0000', { hue: 120, sat: 1, light: 1 })).toBe('#00ff00'); expect(recolor('#808080', { hue: 90, sat: 1, light: 1 })).toBe('#808080'); expect(recolor('#ff8040', { hue: 0, sat: 0, light: 1 })).toBe('#ffffff'); expect(recolor('#ff8040', { hue: 0, sat: 1, light: 1 })).toBe('#ff8040'); });
  it('dreht an den richtigen Angaben', () => { const p = shaped('burst', layer('burst', { n: 10, size: [1, 2], life: [1, 1], speed: [2, 4] }).p, { ...NORMAL, amount: 2, size: 3, life: 0.5, speed: 2 }); expect(p).toMatchObject({ n: 20, size: [3, 6], life: [0.5, 0.5], speed: [4, 8] }); expect(shaped('shake', { power: 0.4 }, { ...NORMAL, shake: 0, glow: 2 }).power).toBe(0); });
  it('verändert Aufrufe des Spiels, ohne das Original anzufassen', () => { const c = { sprite: 0, n: 4, x: 3, y: 1, z: 2, life: [1, 2] as [number, number], size: 0.5, color: '#ff0000' }, t = turned({ kind: 'burst', c }, { ...NORMAL, size: 2, amount: 0.5, life: 2 }, { x: 1, z: 2 }) as { c: typeof c }; expect(t.c).toMatchObject({ n: 2, x: 5, z: 2, y: 2, size: 1, life: [2, 4] }); expect(c.n).toBe(4); });
});

describe('Mitschnitt und Wiedergabe', () => {
  const at = { x: 10, z: -4, dir: 0.7, r: 2 }, CALLS: Call[] = [
    { kind: 'burst', c: { sprite: 7, n: 12, x: 10.5, y: 0.8, z: -3, r: 0.4, rim: true, dir: 1.2, spread: 0.3, speed: [1, 3], up: [0.5, 2], gravity: 4, drag: 1.5, life: [0.4, 0.9], delay: [0, 0], size: [0.3, 0.6], grow: 0.5, color: '#ff6a14', color2: '#5a2a10', alpha: 0.9, add: 0, hdr: 1.8, stretch: 0.4, spin: 2 } },
    { kind: 'debris', c: { shape: 'rock', n: 8, x: 10, y: 0.2, z: -4, r: 0.5, rim: false, speed: [2, 4], up: [3, 6], gravity: 14, life: [0.7, 1], delay: [0, 0], size: [0.1, 0.2], color: '#7a5648', lo: '#241418', hdr: 1 } }, { kind: 'rise', c: { shape: 'crystal', n: 7, x: 10, z: -4, r: 1, rim: false, even: true, lean: [0.1, 0.4], time: 0.08, travel: 0.02, delay: [0, 0], life: [0.7, 1.1], size: [0.5, 1], width: 0.22, color: '#bfe9ff', lo: '#3a62a8', hdr: 1 } },
    { kind: 'decal', c: { sprite: 17, x: 10, z: -4, r: 3, rot: -0.7, form: 0.9, color: '#ffd58a', life: 0.5, from: 1, alpha: 1, hdr: 1.5 } }, { kind: 'pillar', c: { x: 10, z: -4, h: 4, r: 0.8, color: '#ffe2a0', life: 0.7, hdr: 1.8 } }, { kind: 'beam', c: { x1: 10, y1: 1.1, z1: -4, x2: 13, y2: 1.1, z2: -1, color: '#8fc4ff', width: 0.12, life: 0.35, jag: 0.5 } }, { kind: 'lance', c: { x: 10, y: 1, z: -4, dir: 0.7, len: 4, width: 0.3, color: '#ffd9a0', life: 0.3, hdr: 2 } },
    { kind: 'slash', c: { x: 10, y: 1, z: -4, dir: 0.9, r: 2.4, arc: 2, color: '#ffd9a0', life: 0.35, side: -1, tilt: 0.4, width: 1, hdr: 1.8, linger: 0.6 } }, { kind: 'form', c: { kind: 'wave', x: 11, y: 0, z: -4, w: 2, h: 1.5, yaw: 0.7, pal: 'water', life: 0.8, rise: 0.12, vx: 1, vz: 2, grow: 1.2, hdr: 1, alpha: 1, drop: 0 } }, { kind: 'solid', c: { kind: 'slab', x: 10, y: 0, z: -4, yaw: 1, tilt: 0.3, from: 0.1, s: 1, sy: 1.2, life: 1, rise: 0.14 } },
    { kind: 'light', c: { x: 10, y: 1.4, z: -4, color: '#ffb04a', power: 16, range: 8, life: 0.3 } }, { kind: 'shake', c: { x: 10, z: -4, power: 0.4 } }, { kind: 'shock', c: { x: 10, z: -4, power: 0.7 } }, { kind: 'kick', c: { dir: 0.7, amount: 0.15 } }, { kind: 'flash', c: { color: '#ffd58a', power: 0.06, life: 0.12 } }, { kind: 'sound', c: { name: 'slam', db: -3, rate: 1, x: 10, z: -4 } },
    { kind: 'zone', c: { look: 'fire_pool', form: 'cone', x: 11, z: -4, dir: 0.9, r: 3, hole: 0.5, arc: 1.5, w: 2, life: 2.5 } }, { kind: 'shot', c: { look: 'heavy_arrow', x: 10, y: 1.2, z: -3, dir: 0.5, len: 8, speed: 16, r: 0.4, lift: 1.5 } }];
  const flat = (o: object): [string, unknown][] => Object.entries(o).flatMap(([k, v]): [string, unknown][] => (Array.isArray(v) ? v.map((x, i): [string, unknown] => [`${k}${i}`, x]) : [[k, v]]));
  it.each(CALLS.map((c) => [c.kind, c] as const))('%s: Aufruf → Schicht → derselbe Aufruf', (_k, call) => { const l = toLayer(call, 0.25, at); expect(l.t).toBe(0.25); expect(shape.check(own([l])).own.x_abc!.layers[0]!.p).toEqual(l.p); const back = toCall(l, at, NORMAL); expect(back.kind).toBe(call.kind); const got = Object.fromEntries(flat(back.c)); for (const [k, v] of flat(call.c)) if (typeof v === 'number') expect(got[k], k).toBeCloseTo(v, 1); else expect(got[k], k).toEqual(v); });
  it('deckt jede Art ab', () => { expect(new Set(CALLS.map((c) => c.kind))).toEqual(new Set(Object.keys(KINDS) as LayerKind[])); });
  it('dreht sich mit der Richtung und folgt dem Ziel', () => { const l = layer('beam', { tx: 0, ty: 1, tz: 4 }, { at: [0, 1, 0] }), e = { r: 1, reach: 4 }, to = { x: 0, z: 0, x2: 8, z2: 0 }, c = toCall(l, to, NORMAL, fitOf(e, to)) as { c: { x2: number; z2: number } }; expect(c.c.x2).toBeCloseTo(8); expect(c.c.z2).toBeCloseTo(0); });
  it('wächst mit der verlangten Größe, aber nicht ins Uferlose', () => { expect(fitOf({ r: 2 }, { x: 0, z: 0, r: 4 }).k).toBe(2); expect(fitOf({ r: 0.1 }, { x: 0, z: 0, r: 40 }).k).toBe(5); expect(fitOf({ r: 2 }, { x: 0, z: 0 }).k).toBe(1); });
  it('Bildwinkel wie im Spiel', () => { for (const d of [0, 1, 2.5, -2]) expect(onScreen(d)).toBeCloseTo(gameScreen(d)); });
});

describe('Eingriff ins Effektsystem', () => {
  let off: (() => void) | null = null; afterEach(() => { off?.(); off = null; });
  it('schneidet auch verzögerte Aufrufe mit, die Auslösung bleibt ihnen', () => {
    const { kit, calls, scene } = recorder(), emit = kit.emit; off = engage(); const st = new Stage(kit); st.update(0); expect(watchOf(scene)).not.toBeNull(); const tape: [string, number][] = [];
    within({ at: { x: 0, z: 0 }, all: NORMAL, mute: true, born: 0, tape: (c, t) => tape.push([c.kind, Math.round(t * 100) / 100]) }, () => { kit.emit({ sprite: 0, n: 1, x: 0, y: 0, z: 0, life: 1, size: 1, color: '#ffffff' }); st.later(0.3, () => { st.light(0, 1, 0, '#ffffff', 5); kit.forms.add({ kind: 'wave', x: 0, z: 0, w: 1, h: 1, pal: 'fire', life: 1 }); }); });
    for (let i = 0; i < 40; i++) st.update(0.01); expect(tape.map(([k]) => k)).toEqual(['burst', 'light', 'form']); expect(tape[1]![1]).toBeCloseTo(0.3, 1); expect(calls).toEqual([]); kit.emit({ sprite: 0, n: 1, x: 0, y: 0, z: 0, life: 1, size: 1, color: '#ffffff' }); expect(calls).toHaveLength(1); off(); off = null; expect(kit.emit).toBe(emit);
  });
  it('gibt nach dem Abmelden alles zurück', () => { const { update, later, at, beats } = Stage.prototype, a = engage(), b = engage(); expect(Stage.prototype.later).not.toBe(later); a(); a(); expect(Stage.prototype.later).not.toBe(later); b(); expect(Stage.prototype.update).toBe(update); expect(Stage.prototype.later).toBe(later); expect(Stage.prototype.at).toBe(at); expect(Stage.prototype.beats).toBe(beats); });
  it('spielt Schichten zu ihrer Zeit, wiederholt sie und achtet auf den Vorrat', () => {
    const { kit, calls, scene } = recorder(); off = engage(); const st = new Stage(kit); st.update(0); const w = watchOf(scene)!, l: Layer[] = [layer('decal', {}, { id: 'a' }), layer('shake', { power: 0.5 }, { id: 'b', t: 0.2 }), layer('burst', { n: 5 }, { id: 'c', t: 0.1, times: 3, gap: 0.1 }), layer('light', {}, { id: 'd', off: true })]; w.play({ layers: l }, { x: 0, z: 0 });
    expect(calls.map(([k]) => k)).toEqual(['decal']); for (let i = 0; i < 20; i++) st.update(0.025); expect(calls.map(([k]) => k).sort()).toEqual(['decal', 'emit', 'emit', 'emit', 'shake']);
    calls.length = 0; for (let i = 0; i < 40; i++) w.play({ layers: [layer('burst', { n: 200, life: [2, 2] }, { id: 'x' })] }, { x: 0, z: 0 }); const sum = calls.reduce((s, [, [b]]) => s + (b as { n: number }).n, 0); expect(sum).toBeLessThanOrEqual(1100); expect(w.alive).toBeLessThanOrEqual(1115);
  });
  it('Bodenflächen und Geschosse stehen nur im Bild, nie in der Simulation', () => {
    const { kit, scene } = recorder(); expect(kit.seen).toBeUndefined(); off = engage(); const st = new Stage(kit); st.update(0); const w = watchOf(scene)!, real = { zones: [{ id: 5 }], projectiles: [], tick: 9 }, s = { state: real, alpha: 0.5, localId: 1 } as unknown as GameSession; expect(kit.seen!(s)).toBe(s);
    w.play({ layers: [layer('zone', { look: 'ice_ground', form: 'ring', r: 2, hole: 0.5, life: 1 }, { id: 'a', at: [0, 0, 3] }), layer('shot', { look: 'arrow', len: 8, speed: 10, lift: 2 }, { id: 'b', at: [0, 1, 0] })], r: 1, reach: 8 }, { x: 1, z: 0, x2: 1, z2: 4 }); for (let i = 0; i < 20; i++) st.update(0.02); // Ziel halb so weit: gleiche Flugzeit, halber Weg
    const v = kit.seen!(s); expect(v.alpha).toBe(0.5); expect(v.state.tick).toBe(9); expect(v.state.zones).toHaveLength(2); expect(v.state.zones[1]).toMatchObject({ look: 'ice_ground', team: 'heroes', arm: 0, z: 1.5, shape: { k: 'ring', r: 2, inner: 1 } }); expect(v.state.projectiles[0]!.z).toBeCloseTo(2); expect(v.state.projectiles[0]!.x).toBeCloseTo(1); expect(v.state.projectiles[0]!.y).toBeCloseTo(3);
    expect(s.state).toBe(real); expect(real.zones).toHaveLength(1); expect(real.projectiles).toHaveLength(0); for (let i = 0; i < 50; i++) st.update(0.02); expect(kit.seen!(s).state.zones).toHaveLength(1); expect(kit.seen!(s).state.projectiles).toHaveLength(0);
    for (let i = 0; i < 50; i++) w.play({ layers: [layer('zone', {}, { id: 'a' })] }, { x: 0, z: 0 }); expect(kit.seen!(s).state.zones.length).toBeLessThanOrEqual(17); w.stop(); expect(kit.seen!(s).state.zones).toHaveLength(1); off(); off = null; expect(kit.seen).toBeUndefined();
  });
  it('unbekannte Formen aus fremden Dateien zeichnet er nicht', () => { const { kit, calls, scene } = recorder(); off = engage(); new Stage(kit).update(0); watchOf(scene)!.play({ layers: [layer('solid', { form: 'gibtesnicht' }, { id: 'a' }), layer('solid', { form: 'slab' }, { id: 'b' })] }, { x: 0, z: 0 }); expect(calls.map(([k]) => k)).toEqual(['solid']); });
});
describe('Kennungen der Ereignisse', () => { it('nennt Treffer, Zauber und Zustände', () => { const k = (e: object) => keyOf(e as SimEvent); expect(k({ type: 'hit', element: 'fire', crit: true, dot: false })).toBe('crit.fire'); expect(k({ type: 'cast', ability: 'slam', phase: 'windup' })).toBe('cast.slam.windup'); expect(k({ type: 'status', status: 'burn', on: false })).toBeNull(); expect(k({ type: 'toast' })).toBeNull(); }); });
