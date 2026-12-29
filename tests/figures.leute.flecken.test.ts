/** Fehlersuche Leute (docs/befunde/fehler-leute.md): Farbreste, Risse und falsche Haltungen, die es schon gab, kommen nicht zurück. */
import './packs.all';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel, type MeshData } from '../src/render/imported/format';
import { finishSteps as finish } from '../src/render/figures/core/tables';
import { runa } from '../src/render/film/cast/runa';
import { named } from '../src/render/film/sets/common';
import { act, sample } from '../src/render/film/act';
import { filmRests, Puppet } from '../src/render/film/puppet';
import { C, newPose } from '../src/render/figures/anim/pose';
import { qualityFor } from '../src/render/quality';

const root = new URL('../src/render/imported/', import.meta.url), path = (dir: string, id: string) => new URL(`${dir}/${id}.bin`, root), read = (dir: string, id: string): MeshData => decodeModel(new Uint8Array(readFileSync(path(dir, id))).slice().buffer);
const hex = (c: readonly number[]) => c.map((x) => Math.round(Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)) * 255)), far = (a: number[], b: string) => Math.hypot(...a.map((x, i) => x - parseInt(b.slice(i * 2, i * 2 + 2), 16)));
type Box = readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
const mainBone = (d: MeshData, v: number) => { let k = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i]! > d.skinWeight[v * 4 + k]!) k = i; return d.bones![d.skinIndex[v * 4 + k]!]!; };
const within = (d: MeshData, v: number, box: Box) => box.every(([lo, hi], k) => d.position[v * 3 + k]! >= lo && d.position[v * 3 + k]! <= hi);
/** Die Kästen gelten für den Kopf, wie ihn die Vorlage hatte: Wo `straight` ihn gerade gerichtet hat (nachbessern.mjs), dreht das hier zurück */
const unturned = (d: MeshData): MeshData => {
  if (!d.straight) return d; const a = (-d.straight * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), h = d.bones!.indexOf('head') * 3, [ox, oz] = [d.rest![h]!, d.rest![h + 2]!], position = Float32Array.from(d.position);
  for (let v = 0; v < d.n; v++) if (/^(head|x_|zopf)/.test(mainBone(d, v))) { const x = position[v * 3]! - ox, z = position[v * 3 + 2]! - oz; position[v * 3] = ox + x * c - z * n; position[v * 3 + 2] = oz + x * n + z * c; }
  return { ...d, position };
};
/** Dreiecke der feinsten Stufe im Kasten in einer dieser Farben */
const spots = (d: MeshData, tones: string[], box: Box) => { const T = d.lists[0]!; let n = 0; for (let t = 0; t < T.length; t += 3) { const v = T[t]!; if (within(d, v, box) && tones.some((c) => far(hex(d.looks[d.look[v]!]!.c), c) < 10)) n++; } return n; };

describe('Harte Kanten', () => {
  /** Getrennte Punkte derselben Farbe am selben Ort: Nur an ihnen bleibt eine Kante hart. Werkzeuge, die Punkte zusammenlegen, machten sie rund */
  const hard = (d: MeshData) => { const used = new Set<number>(), spots = new Set<string>(); for (const T of d.lists) for (const v of T) used.add(v); for (const v of used) spots.add(`${d.place[v]},${d.look[v]}`); return used.size - spots.size; };
  for (const dir of ['data', 'close']) it(`keine Figurendatei hat sie verloren (${dir})`, () => {
    const soft: string[] = []; for (const f of readdirSync(new URL(`${dir}/`, root)).filter((n) => n.endsWith('.bin'))) { const d = read(dir, f.slice(0, -4)); if (d.kind === 'figure' && !f.includes('cat_') && hard(d) < 500) soft.push(`${f} ${hard(d)}`); }
    expect(soft).toEqual([]);
  });
});

describe('Farbreste an den Leuten', () => {
  const CASES: [string, string, string[], Box][] = [
    ['npc_lore', 'helle Splitter um die Brauen', ['dccfb4'], [[-0.1, 0.1], [1.57, 1.65], [0.08, 0.12]]], ['npc_lore', 'orange Flecken am Haubenrand', ['8a5a3b'], [[-0.1, 0.1], [1.6, 1.67], [0.06, 0.08]]], ['npc_woodcutter', 'rote Splitter an der Wange', ['a4493c'], [[-0.075, 0.025], [1.514, 1.63], [0.11, 0.19]]],
    ['npc_frauke', 'gezackte Brauen der Vorlage', ['994a3f'], [[-0.09, 0.03], [1.722, 1.75], [0.17, 0.2]]], ['chain_daughter', 'gezackte Brauen der Vorlage', ['994a3f'], [[-0.09, 0.03], [1.722, 1.75], [0.17, 0.2]]],
    ['npc_onno', 'Hemdfarbe auf der Hose', ['3f706c'], [[-0.33, -0.24], [0.68, 0.76], [-0.22, -0.12]]], ['npc_arnulf', 'blauer Rest am Gürtel', ['5a5c74'], [[-0.3, -0.24], [0.79, 0.87], [0.12, 0.22]]], ['chain_father', 'blauer Rest am Gürtel', ['5a5c74'], [[-0.3, -0.24], [0.79, 0.87], [0.12, 0.22]]],
    ['npc_merchant', 'gelbgrüne Kleckse am Saum', ['b7ae4e', 'a69c40'], [[-0.6, 0.6], [0, 0.85], [-0.6, 0.6]]], ['npc_guest_chainforge', 'ocker auf den Unterarmen', ['b49a72'], [[-0.6, 0.6], [0.85, 1.3], [-0.3, 0.4]]],
    ['npc_brannoc', 'Haut in der Eisenhand', ['dca98f'], [[0.2, 0.45], [0.65, 1.0], [-0.2, 0.2]]], ['npc_guest_boathouse', 'rote Strähne im Bart', ['9c5030', 'a39a90'], [[-0.11, 0.11], [1.54, 1.69], [0.01, 0.2]]], ['npc_woodcutter2', 'bläulicher Fleck auf der Wange', ['d3c3b2'], [[0.05, 0.12], [1.52, 1.6], [0, 0.14]]], ['npc_guest_shepherd', 'braune Splitter am Bartrand', ['6e5138'], [[-0.14, 0.12], [1.46, 1.58], [0.01, 0.21]]],
    ['npc_woodcutter2', 'Ärmelsaum, der beim Umfärben blau blieb', ['6289a4', '2c3c4d'], [[-0.5, 0.5], [0.95, 1.35], [-0.5, 0.5]]],
  ];
  for (const [id, what, tones, box] of CASES) it(`${id}: ${what}`, () => { for (const dir of ['data', 'close']) if (existsSync(path(dir, id))) expect(spots(unturned(read(dir, id)), tones, box), dir).toBe(0); });
  it('Ysolde: kein Ärmelstoff hängt am Bein und ragt aus der Hüfte', () => { for (const dir of ['data', 'close']) { const d = read(dir, 'npc_ysolde'); let n = 0; for (let v = 0; v < d.n; v++) if (/^leg/.test(mainBone(d, v)) && d.position[v * 3 + 1]! > 0.58 && d.position[v * 3 + 1]! < 0.86 && Math.abs(d.position[v * 3 + 2]! + 0.05) < 0.08 && Math.hypot(d.position[v * 3]!, d.position[v * 3 + 2]!) > 0.29) n++; expect(n, dir).toBe(0); } });
  it('Kapitänin Runa: durch den Gehschlitz im Mantel sieht man nicht hindurch', () => {
    const d = read('data', 'fleet_captain'), T = d.lists[0]!, edges = new Set<string>(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) edges.add(`${d.place[T[t + k]!]},${d.place[T[t + ((k + 1) % 3)]!]}`);
    let open = 0; for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k]!, b = T[t + ((k + 1) % 3)]!; if (d.place[a] !== d.place[b] && !edges.has(`${d.place[b]},${d.place[a]}`) && within(d, a, [[-0.25, 0.1], [0.5, 0.9], [-0.3, 0]])) open += Math.hypot(...[0, 1, 2].map((i) => d.position[a * 3 + i]! - d.position[b * 3 + i]!)); } expect(open).toBeLessThan(0.3);
  });
});
describe('Haltung im Film', () => {
  it('Tallas Schwertübung und Brannocs Hammerschläge entfallen, volle Hände bleiben, wo sie sind', () => {
    const talla = finish(named('npc_talla', 0.5)), brannoc = finish(named('npc_brannoc', 0.5)), maera = finish(named('npc_maera', 0.5)), full = { R: true, L: true };
    expect(filmRests(talla, { R: false, L: false })[0]).toBeNull(); const b = filmRests(brannoc, { R: false, L: false }); expect([b[0], b[2]]).toEqual([null, null]);
    for (const m of filmRests(maera, full)) if (m) for (const k of m.k) { expect(k.R).toBeUndefined(); expect(k.L).toBeUndefined(); }
  });
  it('ein leerer Schlag hält nichts fest: Wer still stehen soll, braucht die Werte noch einmal', () => {
    const P = newPose(), at = (beats: Parameters<typeof act>[1]) => { sample(act({ head: [0, 0, 0] }, beats), 2, P); return P[C.head]!; };
    expect(Math.abs(at([{ t: 0, head: [0.3, 0, 0] }, { t: 2 }, { t: 4, head: [0, 0, 0] }]) - 0.3)).toBeGreaterThan(0.05); expect(at([{ t: 0, head: [0.3, 0, 0] }, { t: 2, head: [0.3, 0, 0] }, { t: 4, head: [0, 0, 0] }])).toBeCloseTo(0.3, 3);
  });
  it('nach dem Schnitt rechnet die Figur schon im ersten Bild', () => {
    const p = new Puppet(finish(named('npc_maera', 0.5)), qualityFor('low'), { play: (P: ReturnType<typeof newPose>, t: number) => { P[C.head + 1]! += t > 0.5 ? 0.8 : 0; } } as never); p.tick(0, 1 / 30); (p.fig as unknown as { drawn: number }).drawn = 1; // einmal gezeichnet, dann in der nächsten Einstellung nicht im Bild
    for (let i = 1; i < 20; i++) p.tick(i / 60, 1 / 30); p.reset(); p.tick(1, 1 / 30); const q = p.fig.S.q[p.fig.model.rig.id('head')]!; expect(Math.abs(q.y)).toBeGreaterThan(0.2);
  });
  it('Runas Weste bleibt dicht, wo der Schlüssel hing: Punkte an einem Ort rücken gemeinsam', () => {
    const before = finish(named('fleet_captain', 1)).geometry.getAttribute('position'), after = finish(runa()).geometry.getAttribute('position'), moved = new Map<string, Set<string>>(), key = (a: typeof before, i: number) => [a.getX(i), a.getY(i), a.getZ(i)].map((x) => x.toFixed(4)).join();
    for (let i = 0; i < before.count; i++) { const k = key(before, i); if (!moved.has(k)) moved.set(k, new Set()); moved.get(k)!.add(key(after, i)); } expect([...moved.values()].filter((s) => s.size > 1).length).toBe(0);
  });
});
