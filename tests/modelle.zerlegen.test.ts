/** Figuren in starre Einzelteile zerlegen (tools/modelle/zerlegung.ts): Ruhehaltung bleibt, kein Loch entsteht, jedes Teil hängt nur an seinen Knochen */
import './packs.all';
import './modelle.dateien';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel, type MeshData } from '../src/render/imported/format';
import { checkSettings, type Settings } from '../tools/modelle/angaben';
import { jointsOf } from '../tools/modelle/gelenke';
import { posesOf, skeletonOf } from '../tools/modelle/posen';
import { minCut, takeApart } from '../tools/modelle/zerlegung';

const read = (path: string) => decodeModel(new Uint8Array(readFileSync(new URL(`../src/render/imported/${path}.bin`, import.meta.url))).slice().buffer);
/** Kanten ohne Gegenstück je Netzstufe, wahlweise nur unterhalb einer Höhe (m) */
const openEdges = (d: MeshData, below = Infinity) => d.lists.map((T) => {
  const height = new Map<number, number>(); for (const v of T) height.set(d.place[v]!, d.position[v * 3 + 1]!);
  const edges = new Map<string, number>(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = d.place[T[t + k]!]!, b = d.place[T[t + ((k + 1) % 3)]!]!; if (a !== b && Math.min(height.get(a)!, height.get(b)!) < below) { const key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1)); } }
  return [...edges.values()].filter(Boolean).length;
});
const isCap = (d: MeshData, v: number) => !!d.looks[d.look[v]!]!.cap;

describe('Zerlegen', () => {
  const name = 'glacier' /* bleibt im Spiel weich */, old = read(`data/${name}`), ARMS = jointsOf({ elbow: 'cut', wrist: 'cut' }), taken = takeApart(old, ARMS, skeletonOf(name)!, posesOf(name, old, ['attack1', 'heavy']).poses), d = decodeModel(taken.file.slice().buffer);
  it('reißt kein Loch und bleibt im Kontingent an Dreiecken', () => {
    expect(old.cuts).toBeUndefined(); expect(d.cuts).toEqual(['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR']);
    openEdges(d).forEach((n, i) => expect(n).toBeLessThanOrEqual(openEdges(old)[i]!));
    taken.after.forEach((n, i) => { expect(n).toBeGreaterThan(taken.before[i]!); expect(n).toBeLessThanOrEqual(taken.before[i]! * 1.1); });
  });
  it('lässt Haut und Schattierung der Ruhehaltung, wie sie waren', () => {
    old.lists.forEach((list, i) => expect(d.lists[i]!.filter((_, k) => k % 3 === 0).filter((v) => !isCap(d, v)).length).toBe(list.length / 3));
    const spots = new Map<string, number[]>(), key = (m: MeshData, v: number) => [0, 1, 2].map((k) => Math.round(m.position[v * 3 + k]! * 200)).join(); for (let v = 0; v < old.n; v++) { const l = spots.get(key(old, v)); if (l) l.push(v); else spots.set(key(old, v), [v]); }
    let off = 0, seen = 0; for (let v = 0; v < d.n; v++) { if (isCap(d, v)) continue; const near = spots.get(key(d, v)); if (!near) continue; seen++; if (Math.max(...near.map((o) => [0, 1, 2].reduce((s, k) => s + old.normal[o * 3 + k]! * d.normal[v * 3 + k]!, 0))) < 0.97) off++; }
    expect(seen).toBeGreaterThan(d.n * 0.7); expect(off / seen).toBeLessThan(0.02);
  });
  it('bindet jedes Glied nur an seine eigenen Knochen', () => {
    const own = [['armL'], ['foreL'], ['handL', 'wpnL'], ['armR'], ['foreR'], ['handR', 'wpnR']], cut = new Set(own.flat());
    for (let v = 0; v < d.n; v++) { const bones = [0, 1, 2, 3].filter((k) => d.skinWeight[v * 4 + k]! > 0).map((k) => d.bones![d.skinIndex[v * 4 + k]!]!), limb = own.find((l) => bones.some((b) => l.includes(b))); if (limb) expect(bones.every((b) => limb.includes(b)), bones.join()).toBe(true); else expect(bones.some((b) => cut.has(b))).toBe(false); }
  });
  it('schneidet am Gelenk und nicht unten am Glied', () => { for (const j of taken.joints) for (const x of j.along) expect(Math.abs(x), j.joint).toBeLessThan(0.65); });
  it('schneidet kein zweites Mal', () => { expect(() => takeApart(d, jointsOf(true), skeletonOf(name)!)).toThrow('schon zerlegt'); });
  it('findet die billigste Kante', () => { expect([...minCut(Float64Array.from([5, 0, 0, -5]), [[0, 1, 3], [1, 2, 1], [2, 3, 2]])]).toEqual([1, 1, 0, 0]); });
  it('prüft die Angabe und nimmt sie je Seite', () => {
    const s = (modular: unknown) => () => checkSettings({ kind: 'figure', id: 'colossus', modular } as Settings);
    expect(s({ elbowL: 'cut', knee: { shift: 0.02 } })).not.toThrow(); expect(s({ neckL: 'cut' })).toThrow('neckL'); expect(s({ elbow: { tiefe: 1 } })).toThrow('tiefe'); expect(s({ elbow: 'hart' })).toThrow('elbow');
    expect(jointsOf({ shoulderR: 'soft', elbow: 'cut', elbowR: 'soft', kneeL: 'cut' }).map((j) => j.name)).toEqual(['shoulderL', 'elbowL', 'kneeL']); expect(jointsOf(true).map((j) => j.name)).toEqual(['shoulderL', 'shoulderR']);
  });
  const DRESS = new URL('../tools/modelle/angaben/', import.meta.url), CUT = readdirSync(DRESS).filter((f) => 'modular' in JSON.parse(readFileSync(new URL(f, DRESS), 'utf8'))).map((f) => f.slice(0, -5));
  it('Angabe und Datei stimmen überein, auch in der Nahdatei', () => {
    expect(CUT.length).toBeGreaterThan(3);
    for (const dir of ['data', 'close']) for (const f of readdirSync(DRESS)) { const id = f.slice(0, -5); if (!existsSync(new URL(`../src/render/imported/${dir}/${id}.bin`, import.meta.url))) continue; expect(read(`${dir}/${id}`).cuts?.length ?? 0, `${dir}/${id}`).toBe(CUT.includes(id) ? 2 : 0); }
  });
  it.each(['data/guardian', 'close/guardian', 'data/colossus', 'data/tomb_guard', 'data/fallen_guardian', 'data/wall_captain', 'data/cursed_knight'])('%s ist zerlegt und geschlossen', (path) => { const m = read(path); expect(m.cuts?.length).toBe(2); for (const n of openEdges(m, path.endsWith('/guardian') ? 1.7 /* darüber: Sehschlitze des Helms */ : Infinity)) expect(n).toBeLessThanOrEqual(3); });
});
