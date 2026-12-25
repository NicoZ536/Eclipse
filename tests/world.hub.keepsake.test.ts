/** Das Holzschild neben Kuschel und Gizmo: Es steht frei neben ihnen, stört beim Streicheln nicht und lässt sich lesen und wieder weglegen. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BTN, type Interactable } from '../src/contracts/sim';
import { hypot } from '../src/core/math';
import { FACE, KEEPSAKE_TEXT, LINES, NAMES, PRINTS, takenText } from '../src/data/keepsake';
import type { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { isFree } from '../src/sim/movement';
import { catSeat, signSeat } from '../src/sim/world/cats';
import { nearestInteractable } from '../src/sim/world/interactables';
import { input, run, world } from './helpers';

const home = () => { const { w } = world({ region: 'hub', empty: false }); w.step(); const sign = w.state.interactables.find((i) => i.kind === 'keepsake')!; return { w, sign, p: w.players[0]! }; };
const put = (h: { x: number; px: number; z: number; pz: number }, x: number, z: number) => { h.x = h.px = x; h.z = h.pz = z; };
const press = (w: World, buttons: number) => { const p = w.players[0]!; input(w, p.id, { buttons }); run(w, 0.05); input(w, p.id, {}); run(w, 0.05); };
const reads = (i: Interactable) => i.data.read as number[];

describe('Holzschild', () => {
  it('steht frei neben den beiden: nah genug, um zu ihnen zu gehören, und beim Streicheln ist immer der Kater gemeint', () => {
    const { w, sign, p } = home(); put(p, sign.x + 12, sign.z + 12); run(w, 24); for (const id of ['kuschel', 'gizmo'] as const) { const i = w.state.interactables.find((q) => q.data.cat === id)!, s = catSeat(w, 0, id); expect(hypot(i.x - s.x, i.z - s.z), 'sitzt am Platz').toBeLessThan(0.1); } expect(isFree(w, sign.x, sign.z, 0.6)).toBe(true); for (const i of w.state.interactables) if (i !== sign && i.kind !== 'cat') expect(hypot(i.x - sign.x, i.z - sign.z) - i.radius, i.kind).toBeGreaterThan(1.4);
    for (const id of ['kuschel', 'gizmo'] as const) { const s = catSeat(w, 0, id), d = hypot(s.x - sign.x, s.z - sign.z); expect(d, id).toBeGreaterThan(1.7); expect(d, id).toBeLessThan(3.4); for (let a = 0; a < 16; a++) for (const r of [0.7, 0.9, 1.1]) expect(nearestInteractable(w.state.interactables, s.x + Math.sin(a * 0.3927) * r, s.z + Math.cos(a * 0.3927) * r)?.kind, `${id} ${a} ${r}`).not.toBe('keepsake'); }
    put(p, sign.x + 0.8, sign.z + 0.8); run(w, 0.1); expect(nearestInteractable(w.state.interactables, p.x, p.z)).toBe(sign); expect(sign.prompt).toBe('Lesen');
  });
  it('dieselbe Taste liest und legt weg; Weitergehen, Angriff und Abstand beenden es auch', () => {
    const { w, sign, p } = home(); run(w, 13); const at = () => { put(p, sign.x + 0.8, sign.z + 0.8); run(w, 0.1); }; at(); press(w, BTN.interact); expect(reads(sign)).toEqual([p.id]); run(w, 30); expect(reads(sign), 'man darf so lange lesen, wie man möchte').toEqual([p.id]); expect(Math.cos(p.facing - Math.atan2(sign.x - p.x, sign.z - p.z))).toBeGreaterThan(0.97); press(w, BTN.interact); expect(reads(sign)).toEqual([]);
    for (const stop of [() => { input(w, p.id, { mx: 1 }); run(w, 0.1); input(w, p.id, {}); }, () => press(w, BTN.attack), () => { put(p, sign.x + 4, sign.z + 4); run(w, 0.1); }]) { /* erst gehen die Kater wieder heim */ put(p, sign.x + 12, sign.z + 12); run(w, 8); at(); press(w, BTN.interact); expect(reads(sign)).toEqual([p.id]); stop(); expect(reads(sign)).toEqual([]); }
  });
  it('niemand läuft durch das Brett, und die Kater setzen sich nicht davor', () => {
    const { w, sign, p } = home(); for (const [mx, mz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { put(p, sign.x - mx * 1.5, sign.z - mz * 1.5); input(w, p.id, { mx, mz }); for (let n = 0; n < 90; n++) { w.step(); expect(hypot(p.x - sign.x, p.z - sign.z)).toBeGreaterThan(0.2); } input(w, p.id, {}); }
    for (let n = 0; n < 6; n++) { put(p, sign.x + 12, sign.z + 12); run(w, 45); put(p, sign.x + 0.7, sign.z + 0.7); for (let t = 0; t < 60; t++) { run(w, 0.1); for (const i of w.state.interactables) if (i.data.cat) expect(hypot(i.x - sign.x, i.z - sign.z)).toBeGreaterThan(0.85); } }
  }, 60_000);
  it.each([0, 1])('wer liest, bekommt Besuch: Beide kommen von Platz %i, setzen sich unter ihren Namen und gehen danach heim', (spot) => {
    const { w, sign, p } = home(), k = w.state.interactables.find((i) => i.data.cat === 'kuschel')!, g = w.state.interactables.find((i) => i.data.cat === 'gizmo')!, off = (id: 'kuschel' | 'gizmo', to: { x: number; z: number }) => { const i = id === 'kuschel' ? k : g; return hypot(i.x - to.x, i.z - to.z); };
    put(p, sign.x + 12, sign.z + 12); run(w, 24); if (spot) for (let n = 0; n < 90 && off('kuschel', catSeat(w, 1, 'kuschel')) > 0.05; n++) run(w, 1); for (const id of ['kuschel', 'gizmo'] as const) if (spot) expect(off(id, catSeat(w, 1, id))).toBeLessThan(1.2);
    put(p, sign.x + 0.8, sign.z + 0.8); run(w, 0.1); press(w, BTN.interact); expect(reads(sign)).toEqual([p.id]); const c = w.map.rooms[0]!; for (let n = 0; n < 120; n++) { run(w, 0.1); for (const i of [k, g]) { expect(hypot(i.x - c.x, i.z - c.z), 'nicht ins Feuer').toBeGreaterThan(2.4); expect(isFree(w, i.x, i.z, 0.2), `${i.data.cat} ${n}`).toBe(true); } }
    for (const id of ['kuschel', 'gizmo'] as const) expect(off(id, signSeat(w, id)), id).toBeLessThan(0.03); expect([k.data.pose, g.data.pose, k.data.purr, g.data.purr]).toEqual(['sit', 'sit', 0, 0]); expect([k.data.wings, g.data.wings], 'Flügel und Heiligenschein').toEqual([1, 1]);
    /** im Bild nach rechts */ const right = (q: { x: number; z: number }) => ((q.x - sign.x) - (q.z - sign.z)) * Math.SQRT1_2; for (const [i, name] of [[k, NAMES[0]], [g, NAMES[1]]] as const) expect(Math.sign(right(i)), name.name).toBe(Math.sign(name.x));
    expect(reads(sign), 'sie schieben den Leser nicht weg').toEqual([p.id]); expect(nearestInteractable(w.state.interactables, p.x, p.z), 'die Taste meint weiter das Schild').toBe(sign); press(w, BTN.interact); expect(reads(sign)).toEqual([]); const seat = { x: k.x, z: k.z }; run(w, 1); expect([k.data.wings, g.data.wings, k.data.rest, g.data.rest], 'sie bleiben sitzen, bis sich die Flügel aufgelöst haben').toEqual([0, 0, 1, 1]); expect(hypot(k.x - seat.x, k.z - seat.z)).toBeLessThan(0.01); expect(k.data.pose).toBe('sit'); expect([k.prompt, g.prompt]).toEqual(['Kuschel streicheln', 'Gizmo streicheln']); put(p, sign.x + 12, sign.z + 12); run(w, 8); for (const id of ['kuschel', 'gizmo'] as const) expect(off(id, catSeat(w, 0, id)), id).toBeLessThan(0.05);
  }, 60_000);
  it('wer eben noch gestreichelt hat und dann liest, hört kein Schnurren mehr', () => { const { w, sign, p } = home(), g = w.state.interactables.find((i) => i.data.cat === 'gizmo')!; run(w, 13); put(p, g.x + 0.7, g.z); InteractableHandlers.get('cat').use(w, g, p); run(w, 0.3); expect(g.data.purr).toBe(1); InteractableHandlers.get('keepsake').use(w, sign, p); put(p, sign.x + 0.8, sign.z + 0.8); run(w, 0.1); expect([g.data.purr, g.data.pat]).toEqual([0, []]); });
  it('trägt genau diesen Text', () => {
    expect(LINES.map((l) => l.text)).toEqual(['In liebevollem Gedenken', 'an meine beiden Kindheitskater.', 'Ich vermisse euch']); expect(NAMES.map((n) => [n.name, n.life])).toEqual([['Kuschel', "* 25.03.'09 - † 02.10.'26"], ['Gizmo', "* 25.03.'09 - † 05.12.'26"]]); expect(KEEPSAKE_TEXT).toContain('In liebevollem Gedenken an meine beiden Kindheitskater. Ich vermisse euch');
    expect(PRINTS).toHaveLength(6); for (const p of PRINTS) { expect(Math.abs(p.x) + p.w / 2).toBeLessThan(FACE.w / 2); expect(Math.abs(p.y) + p.h / 2).toBeLessThan(FACE.h / 2); }
  });
  it('schreibt die Aufnahmezeit mit ausgeschriebenem Monat', () => {
    expect([takenText({ taken: [2015, 3] }), takenText({ taken: [2019, 12] }), takenText({})]).toEqual(['März 2015', 'Dezember 2019', '']);
    for (const { id, taken } of PRINTS) if (taken) { expect(taken[0], id).toBeGreaterThanOrEqual(2009); expect(taken[0], id).toBeLessThanOrEqual(2026); expect(Number.isInteger(taken[1]) && taken[1] >= 1 && taken[1] <= 12, id).toBe(true); }
  });
  it.each(['schild', ...PRINTS.map((p) => `bild_${p.id}`)])('%s.webp enthält keine Angaben zur Aufnahme und bleibt klein', (name) => {
    const f = readFileSync(new URL(`../public/andenken/${name}.webp`, import.meta.url)); expect(f.length).toBeLessThan(name === 'schild' ? 420_000 : 200_000); expect(f.toString('latin1', 0, 4)).toBe('RIFF'); const parts: string[] = []; for (let o = 12; o + 8 <= f.length;) { const n = f.readUInt32LE(o + 4); parts.push(f.toString('latin1', o, o + 4)); o += 8 + n + (n & 1); } for (const k of ['EXIF', 'XMP ']) expect(parts).not.toContain(k);
  });
});
