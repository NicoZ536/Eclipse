/** Eigene Köpfe auf fremden Körpern: Mimik behält ihren Platz am Kopf, Hals und Oberkörper lassen sich an den Kopf anpassen. */
import { describe, expect, it } from 'vitest';
import type { Settings } from '../tools/modelle/angaben';
import type { MeshData } from '../src/render/imported/format';
import { convert } from '../tools/modelle/umwandler';
import { templateOf } from '../tools/modelle/vorbild';
import { man, read } from './modelle.kit';

const VEYRA: Settings = { kind: 'figure', id: 'npc_veyra', height: 1.74, without: ['wpn*', 'haar*'] };
const at = (d: MeshData, bone: string) => { const i = d.fit!.bones.indexOf(bone); expect(i, bone).toBeGreaterThanOrEqual(0); return [0, 1, 2].map((k) => d.fit!.pos[i * 3 + k]!); };
/** Tiefe des Netzes in einer Höhenscheibe */
function depth(d: MeshData, low: number, high: number) {
  let from = Infinity, to = -Infinity;
  for (let v = 0; v < d.n; v++) { const y = d.position[v * 3 + 1]!, z = d.position[v * 3 + 2]!; if (y > low && y < high && Math.abs(d.position[v * 3]!) < 0.14) { from = Math.min(from, z); to = Math.max(to, z); } }
  return to - from;
}
const top = (d: MeshData) => { let y = 0; for (let v = 0; v < d.n; v++) y = Math.max(y, d.position[v * 3 + 1]!); return y; };

describe('Eigener Kopf', () => {
  it('Lider, Brauen und Mund bleiben genau dort am Kopf, wo der Bauplan sie hat', async () => {
    const { rig } = (await templateOf(VEYRA)).figure!, face = rig.names.filter((n) => n.startsWith('x_') && rig.names[rig.parent[rig.id(n)]!] === 'head'), own = async (ownHead: boolean) => read((await convert(man(true), { ...VEYRA, skeleton: { ownHead } })).file).fit!.bones;
    expect(face.length).toBeGreaterThan(5);
    // Eine Datei nennt nur Knochen, die sich anders verschieben als ihr Elternknochen: Fehlt einer, sitzt er unverändert am Kopf
    const kept = await own(true), moved = await own(false);
    expect(kept.filter((n) => face.includes(n))).toEqual([]); expect(moved.filter((n) => face.includes(n)).length, 'Gegenprobe ohne eigenen Kopf').toBeGreaterThan(5);
  }, 60_000);
  it('`pose.joints` setzt den Kopf tiefer, der Körper bleibt stehen', async () => {
    const plain = read((await convert(man(true), { ...VEYRA, skeleton: { ownHead: true } })).file), neck = at(plain, 'neck');
    const low = read((await convert(man(true), { ...VEYRA, skeleton: { ownHead: true }, pose: { joints: { head: [0, neck[1]! + 0.04, neck[2]!] } } })).file);
    expect(at(low, 'head')[1]).toBeLessThan(at(plain, 'head')[1]!); expect(at(low, 'hips')[1]).toBeCloseTo(at(plain, 'hips')[1]!, 2);
  }, 60_000);
  it('flacherer Oberkörper und gestauchter Hals: nur oberhalb der Grenze', async () => {
    const plain = read((await convert(man(true), VEYRA)).file), flat = read((await convert(man(true), { ...VEYRA, slim: { above: 1, depth: 0.7, wide: 0.17 } })).file), short = read((await convert(man(true), { ...VEYRA, squash: { above: 1.4, scale: 0.5 } })).file);
    expect(depth(flat, 1.2, 1.3) / depth(plain, 1.2, 1.3)).toBeLessThan(0.85); expect(depth(flat, 0.7, 0.9) / depth(plain, 0.7, 0.9)).toBeCloseTo(1, 1);
    expect(top(short)).toBeLessThan(top(plain) - 0.08);
  }, 60_000);
});
