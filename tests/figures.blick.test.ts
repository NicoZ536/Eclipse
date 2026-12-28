/** Lebendige Augen: In jeder Blickrichtung liegt die Iris vor dem Augenweiß, und beim Lidschlag bleibt sie hinter dem Lid. Gilt für gezeichnete Gesichter aus dem Bauplan und aus der Modelldatei. */
import { Quaternion, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import { figureModel } from '../src/render/figures';
import { bakeNow } from '../src/render/figures/core/sculpt';
import type { FigureModel } from '../src/render/figures/model';
import { HERO_MODELS, MODELS } from '../src/render/figures/models';
import { setMien, type Mien } from '../src/render/figures/parts/fineface';
import { FILM } from '../tools/modelle/vorbild';

type P3 = [number, number, number];
interface Tri { ids: number[]; kind: 'iris' | 'lid' | 'white' }
const AXES = [0, 1, 2] as const;
/** So weit (Kopfhöhen) darf eine Lage höchstens unter die andere tauchen; mehr sieht man in der Gesprächskamera */
const SLACK = 0.0004;

function eyesOf(m: FigureModel) {
  const g: BufferGeometry = m.solid ?? m.geometry; bakeNow(g);
  const pos = g.getAttribute('position'), bone = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), hatch = g.getAttribute('hatchDir'), color = g.getAttribute('color'), index = g.index!.array;
  const { rig } = m, head = rig.at('head'), H = rig.body.head, gaze = rig.id('x_gaze'), lid = rig.id('x_lid');
  const share = (v: number, b: number) => { let s = 0; for (let k = 0; k < 4; k++) if (bone.getComponent(v, k) === b) s += weight.getComponent(v, k); return s; };
  const all: { ids: number[]; moved: 'iris' | 'lid' | null; pale: boolean; at: P3 }[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const ids = [index[t]!, index[t + 1]!, index[t + 2]!]; if (hatch.getZ(ids[0]!) < -5) continue; // Umrisshülle
    const at = AXES.map((k) => ids.reduce((s, v) => s + pos.getComponent(v, k), 0) / 3) as P3, moved = ids.some((v) => share(v, gaze) > 0.1) ? 'iris' : ids.some((v) => share(v, lid) > 0.05) ? 'lid' : null;
    all.push({ ids, moved, pale: Math.min(...AXES.map((k) => color.getComponent(ids[0]!, k))) > 0.42, at });
  }
  const iris = all.filter((t) => t.moved === 'iris'), near = (p: P3) => iris.some((i) => Math.hypot(i.at[0] - p[0], i.at[1] - p[1]) < 0.12 * H && Math.abs(i.at[2] - p[2]) < 0.1 * H);
  const tris = all.flatMap((t): Tri[] => (t.moved ? [{ ids: t.ids, kind: t.moved }] : t.pale && t.at[1] > head[1] + 0.3 * H && near(t.at) ? [{ ids: t.ids, kind: 'white' as const }] : []));
  const used = [...new Set(tris.flatMap((t) => t.ids))], rest = rig.names.map((n) => new Vector3(...rig.at(n)));
  const posed = (mien: Mien) => { // Lage aller Augenpunkte in einer Miene
    const p = rest.map((v) => v.clone()), q = rest.map(() => new Quaternion()), out = new Map<number, P3>(), v = new Vector3(), sum = new Vector3(); setMien({ S: { p, q }, rig } as unknown as Parameters<typeof setMien>[0], mien);
    for (const i of used) { sum.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = weight.getComponent(i, k), b = bone.getComponent(i, k); if (w) sum.addScaledVector(v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(rest[b]!).applyQuaternion(q[b]!).add(p[b]!), w); } out.set(i, [sum.x, sum.y, sum.z]); }
    return out;
  };
  /** vorderste Stelle der Lage bei x, y */
  const front = (kind: Tri['kind'], at: Map<number, P3>, x: number, y: number) => {
    let z = -Infinity;
    for (const t of tris) {
      if (t.kind !== kind) continue; const [a, b, c] = t.ids.map((i) => at.get(i)!) as [P3, P3, P3], D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-12) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / D, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / D; if (u > -1e-6 && w > -1e-6 && u + w < 1 + 1e-6) z = Math.max(z, u * a[2] + w * b[2] + (1 - u - w) * c[2]);
    }
    return z;
  };
  const spots = (at: Map<number, P3>) => tris.filter((t) => t.kind === 'iris').flatMap((t) => { const c = t.ids.map((i) => at.get(i)!); return [...c, AXES.map((k) => (c[0]![k] + c[1]![k] + c[2]![k]) / 3) as P3]; });
  const least = (miens: Mien[], gap: (p: P3, at: Map<number, P3>) => number) => { let low = Infinity, name = ''; for (const m of miens) { const at = posed(m); for (const p of spots(at)) { const d = gap(p, at) / H; if (d < low) { low = d; name = JSON.stringify(m); } } } return { low, name }; };
  return { iris: iris.length, least, front };
}

const people: [string, () => FigureModel][] = [...Object.keys({ ...MODELS, ...HERO_MODELS }).map((id): [string, () => FigureModel] => [id, () => figureModel(id, null, 1)]), ...Object.entries(FILM).map(([id, make]): [string, () => FigureModel] => [id, make])];
describe('Blick und Lidschlag', () => {
  it.each(people)('%s', (id, make) => {
    const m = make(); if (!m.rig.has('x_gaze')) return; const eyes = eyesOf(m); if (!eyes.iris) return;
    const looks = [-1, -0.55, 0, 0.55, 1].flatMap((x) => [-0.6, 0, 0.6].map((y): Mien => ({ look: [x, y] }))), blinks = [0.25, 0.5, 0.75, 1].flatMap((lids) => [-0.55, 0, 0.55].map((x): Mien => ({ lids, look: [x, 0] })));
    /** Binde vor den Augen (Unterstadt): Sie deckt Weiß und Iris zu, ihr heller Stoff ist kein Augenweiß */ const blind = id.endsWith('_cellar') || /_cellar\d$/.test(id);
    const white = eyes.least(looks, ([x, y, z], at) => { const w = eyes.front('white', at, x, y); return w === -Infinity ? Infinity : z - w; }), shut = eyes.least(blinks, ([x, y, z], at) => { const l = eyes.front('lid', at, x, y); return l === -Infinity ? Infinity : l - z; });
    if (!blind) expect(white.low, `Weiß vor der Iris bei ${white.name}`).toBeGreaterThan(-SLACK); expect(shut.low, `Iris vor dem Lid bei ${shut.name}`).toBeGreaterThan(-SLACK);
  }, 60000);
});
