/** Skelett aus der GLB: lesen, Glieder nach ihrer Lage finden, Maße übernehmen, Lücken selbst binden, Bewegungen laufen weiter (tools/modelle, src/render/imported/fit.ts) */
import './packs.all';
import '../src/data/items';
import { Color, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FigureLook } from '../src/contracts/sim';
import { IDLE_ACTOR, RiggedFigure } from '../src/render/figures/figure';
import type { FigureModel } from '../src/render/figures/model';
import { MODELS } from '../src/render/figures/models';
import { figureStages } from '../src/render/imported/build';
import { fitModel } from '../src/render/imported/fit';
import type { MeshData } from '../src/render/imported/format';
import { finishSteps } from '../src/render/figures/core/tables';
import { qualityFor } from '../src/render/quality';
import type { Settings, Vec3 } from '../tools/modelle/angaben';
import { readGlb } from '../tools/modelle/glb';
import { meaningOf } from '../tools/modelle/namen';
import { posed, type RigProbe } from '../tools/modelle/pruefskelett';
import { convert, unstick, type Report } from '../tools/modelle/umwandler';
import { templateOf } from '../tools/modelle/vorbild';
import { assign } from '../tools/modelle/zuordnung';
import { man, packGlb, read, rigged, tubes, type Tube } from './modelle.kit';

const LOOK: FigureLook = { weapon: 'none', armorTier: 2, weaponTier: 2, tint: '#5a3fa0' };
const bare = (n: string) => n.replace(/^.*:/, '');

// ---------------------------------------------------------------- Prüfmodelle aus Röhren
interface BeastOpts { leg?: number; missing?: string[]; unnamed?: boolean; swapped?: boolean; tail?: boolean }
/** Vierbeiner nach Art von Tripo: Blick +X, Beine mit Knie, Füße am Boden */
function beast({ leg = 0.7, missing = [], unnamed = false, swapped = false, tail = true }: BeastOpts = {}) {
  const names: string[] = [], parent: number[] = [], at: Vec3[] = [], list: Tube[] = [], add = (name: string, p: number, v: Vec3) => { names.push(name); parent.push(p); at.push(v); return names.length - 1; };
  const Y = leg + 0.1, root = add('tripo::Root', -1, [-0.45, Y, 0]); let up = root; const spine = [0, 1, 2, 3, 4].map((i) => (up = add(`tripo::Spine_${i}`, up, [-0.45 + i * 0.2, Y, 0])));
  up = spine[4]!; for (const [i, p] of ([[0.5, Y + 0.08, 0], [0.62, Y + 0.18, 0], [0.74, Y + 0.24, 0]] as Vec3[]).entries()) up = add(`tripo::Head_${i}`, up, p);
  list.push({ a: [-0.5, Y, 0], b: [0.45, Y, 0], r: 0.13, swatch: 0 }, { a: [0.4, Y, 0], b: [0.74, Y + 0.24, 0], r: 0.07, swatch: 0 }, { a: [0.7, Y + 0.24, 0], b: [1, Y + 0.2, 0], r: 0.08, swatch: 1 });
  if (tail) { up = root; const p = [0, 1, 2, 3].map((i): Vec3 => [-0.5 - i * 0.12, Y + 0.02 + i * 0.05, 0]); if (!missing.includes('tail')) p.forEach((v, i) => { up = add(`tripo::Tail_${i}`, up, v); }); list.push({ a: p[0]!, b: [-0.98, Y + 0.22, 0], r: 0.035, swatch: 2 }); }
  for (const [pair, x, bend] of [[0, 0.32, -0.08], [1, -0.42, 0.1]] as const) for (const [side, z] of [['Left', -0.13], ['Right', 0.13]] as const) {
    const p: Vec3[] = [[x, leg, z], [x + bend, leg * 0.55, z], [x - bend * 0.4, leg * 0.2, z], [x + 0.06, 0.03, z]];
    list.push(...[0, 1, 2].map((k): Tube => ({ a: p[k]!, b: p[k + 1]!, r: 0.05 - k * 0.008, swatch: 3 })), { a: [x - 0.03, 0.03, z], b: [x + 0.12, 0.03, z], r: 0.03, swatch: 1 });
    if (missing.includes(`${pair}${side}`)) continue; const label = swapped && pair === 1 && side === 'Right' ? '0_Left' : `${pair}_${side}`;
    up = pair ? root : spine[3]!; p.forEach((v, k) => { up = add(`tripo::${label}_Limb_${k}`, up, v); if (unnamed && k === 1) up = add(`bone_${names.length}`, up, v.map((c, i) => (c + p[2]![i]!) / 2) as Vec3); });
  }
  return { list, names, parent, at };
}
const beastGlb = (o?: BeastOpts, armature?: Parameters<typeof rigged>[3]) => { const b = beast(o); return tubes(b.list, 12, 20, rigged(b.names, b.parent, b.at, armature)); };
const HOUND: Settings = { kind: 'figure', id: 'ice_hound', facing: '+x', without: ['trace*', 'x_*'] };

/** Figur, deren Körper aus der Datei kommt, wie `buildImported` sie zusammensetzt */
function dressed(id: string, d: MeshData): RiggedFigure {
  const m: FigureModel = MODELS[id]!(LOOK, 0.5); if (d.fit) fitModel(m, d.fit); m.geometry = finishSteps(figureStages(d, m.rig, {}, {})).near; return new RiggedFigure(m, { ...qualityFor('low'), shadows: false });
}
const joint = (f: RiggedFigure, n: string) => f.S.p[f.model.rig.id(n)]!;
/** Punkte des Netzes in der jetzigen Haltung */
function skinned(f: RiggedFigure): Vector3[] {
  const g = f.model.geometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), { S } = f, v = new Vector3(), end = new Set(Array.from(g.index!.array.slice(0, g.userData.body as number)));
  return [...end].sort((a, b) => a - b).map((k) => { const sum = new Vector3(); for (let s = 0; s < 4; s++) { const w = W.getComponent(k, s), b = J.getComponent(k, s); if (w) sum.addScaledVector(v.fromBufferAttribute(P, k).sub(S.rest[b]!).applyQuaternion(S.q[b]!).add(S.p[b]!), w); } return sum; });
}
const lowest = (f: RiggedFigure) => skinned(f).reduce((low, p) => Math.min(low, p.y), Infinity);
/** lässt die Figur laufen und ruft nach jedem Bild `each` */
function running(f: RiggedFigure, speed: number, each: () => void) { for (let i = 0; i < 80; i++) { f.root.position.z += speed / 30; f.tick(1 / 30, { anim: { clip: 'run', t: i / 30, dur: 0, seq: 1 } }); if (i > 30) each(); } }

// ---------------------------------------------------------------- Tests
/** Anteil der gewählten Punkte, die überwiegend an diesen Knochen hängen */
const share = (d: MeshData, pick: (x: number, y: number, z: number) => boolean, bones: RegExp) => { let all = 0, hit = 0; for (let v = 0; v < d.n; v++) { if (!pick(d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!)) continue; all++; let w = 0; for (let k = 0; k < 4; k++) if (d.skinWeight[v * 4 + k]! && bones.test(d.bones![d.skinIndex[v * 4 + k]!]!)) w += d.skinWeight[v * 4 + k]!; if (w > 0.5) hit++; } expect(all).toBeGreaterThan(10); return hit / all; };
describe('Skelett lesen', () => {
  it('Lagen und Gewichte stimmen, auch unter einem gedrehten Gestell in Zentimetern', async () => {
    const b = beast(), plain = await readGlb(beastGlb()), turned = await readGlb(beastGlb({}, { rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], scale: 0.01 }));
    for (const s of [plain, turned]) {
      expect(s.skeleton!.names).toEqual(b.names); expect(s.skeleton!.parent).toEqual(b.parent); b.at.flat().forEach((v, i) => expect(s.skeleton!.pos[i]).toBeCloseTo(v, 5));
      for (let c = 0; c < s.position.length / 3; c += 37) expect(s.skin!.weight.subarray(c * 8, c * 8 + 8).reduce((x, y) => x + y, 0)).toBeCloseTo(1, 5);
    }
    turned.position.forEach((v, i) => { if (Math.abs(v - plain.position[i]!) > 1e-4) throw new Error(`Ecke ${i} verschoben`); }); expect(plain.skin!.weight.some((w, i) => i % 8 > 3 && w > 0), 'zweiter Satz').toBe(true);
  });
  it('Meshopt ergibt dasselbe', async () => { const open = await readGlb(beastGlb()), packed = await readGlb(packGlb(beastGlb())); expect(packed.skeleton).toEqual(open.skeleton); expect(packed.skin).toEqual(open.skin); expect(packed.position).toEqual(open.position); });
  it('ohne Skelett bleibt alles beim Alten', async () => { const s = await readGlb(tubes(beast().list)); expect(s.skeleton).toBeUndefined(); expect(s.skin).toBeUndefined(); });
});

describe('Namen', () => {
  it('Tripo, Mixamo und übliche Namen', () => {
    expect(meaningOf('tripo::1_Right_Limb_2', 'quad')).toEqual({ part: 'hind', side: 'R' }); expect(meaningOf('mixamorig:LeftForeArm', 'biped')).toEqual({ part: 'fore', side: 'L', role: 'fore' }); expect(meaningOf('mixamorig:RightUpLeg', 'biped')).toEqual({ part: 'hind', side: 'R', role: 'leg' });
    expect(meaningOf('L_Thigh', 'biped')).toEqual({ part: 'hind', side: 'L', role: 'leg' }); expect(meaningOf('mixamorig:LeftHandIndex1', 'biped')?.part).toBe('loose'); expect(meaningOf('bone_12', 'quad')).toBeNull();
  });
});

describe('Knochen zuordnen', () => {
  const find = async (id: string, o: RigProbe) => { const t = await templateOf({ kind: 'figure', id }), p = posed(t.figure!, t.geometry, o), mass = new Float64Array(p.skeleton.names.length); for (const l of p.skin) for (const [b, w] of l) mass[b]! += w; return { ...p, a: assign(p.skeleton, mass, t.figure!.rig) }; };
  const near = (r: Awaited<ReturnType<typeof find>>, bones: string[], within = 0.03) => { for (const b of bones) { const p = r.a.at.get(b); expect(p, b).toBeDefined(); expect(Math.hypot(...p!.map((v, k) => v - r.joints.get(b)![k]!)), b).toBeLessThan(within); } };
  const LEGS = ['frontL', 'frontR', 'backL', 'backR'].flatMap((l) => ['U', 'M', 'F'].map((p) => l + p));
  it('vollständiger Vierbeiner: jedes Gelenk an seinem Platz', async () => { for (const id of ['ice_hound', 'thorn_beast', 'hollow_stag']) { const r = await find(id, {}); expect(r.a.missing, id).toEqual([]); near(r, [...LEGS, 'neck', 'head']); near(r, ['hips', 'chest'], 0.12); } });
  it('fehlendes Glied wird gemeldet, falscher Name von der Lage überstimmt, Namenloses eingereiht', async () => {
    const r = await find('ice_hound', { missing: ['frontL', 'tail'], unnamed: ['backL', 'frontR'], rename: { 'tripo::1_Right_Limb_0': 'tripo::0_Left_Limb_0', 'tripo::1_Right_Limb_1': 'tripo::0_Left_Limb_1' } });
    expect(r.a.missing.map((g) => g.pair + g.side)).toEqual(['foreL']); expect(r.a.tailMissing).toBe(true); near(r, LEGS.filter((b) => !b.startsWith('frontL'))); expect(r.a.notes.join(' ')).toContain('Hinterbein rechts');
    r.skeleton.names.forEach((n, i) => { if (n.startsWith('bone_')) expect(r.a.shares[i]![0]![0]).toMatch(/M$/); });
  });
  it('Zweibeiner in jeder Armhaltung, mit eigenen Längen', async () => { for (const o of [{}, { arms: 90 }, { arms: 25, legs: 0.7, reach: 1.3 }, { unnamed: ['armL', 'legR'] }] as RigProbe[]) { const r = await find('cursed_knight', o); expect(r.a.missing, JSON.stringify(o)).toEqual([]); near(r, ['L', 'R'].flatMap((s) => ['arm', 'fore', 'hand', 'leg', 'shin', 'foot', 'toe'].map((b) => b + s))); near(r, ['neck', 'head']); } });
  it('ganz ohne brauchbare Namen entscheidet allein die Lage', async () => { const t = await find('ice_hound', {}), blind = Object.fromEntries(t.skeleton.names.map((n, i) => [n, `bone_${i}`])), r = await find('ice_hound', { rename: blind }); expect(r.a.missing).toEqual([]); near(r, LEGS); });
  it('von Hand zugeordnet gilt immer; Tippfehler fallen auf', async () => {
    const { skeleton } = await find('ice_hound', {}), t = await templateOf(HOUND), mass = new Float64Array(skeleton.names.length).fill(1), name = skeleton.names.find((n) => bare(n) === 'Head_1')!; 
    expect(assign(skeleton, mass, t.figure!.rig, { bones: { [name]: 'head' } }).shares[skeleton.names.indexOf(name)]).toEqual([['head', 1]]); expect(() => assign(skeleton, mass, t.figure!.rig, { bones: { Unfug: 'head' } })).toThrow('Unfug'); expect(assign(skeleton, mass, t.figure!.rig, { own: ['frontR*'] }).missing.map((g) => g.pair + g.side)).toEqual(['foreR']);
  });
});

describe('Vierbeiner umwandeln', () => {
  let full: { file: Uint8Array; report: Report }, long: typeof full, gaps: typeof full;
  beforeAll(async () => { [full, long, gaps] = await Promise.all([convert(beastGlb(), HOUND), convert(beastGlb({ leg: 1.05 }), { ...HOUND, height: 1.6 }), convert(beastGlb({ missing: ['0Left', 'tail'], unnamed: true, swapped: true }), HOUND)]) as [typeof full, typeof full, typeof full]; }, 60_000);
  /** Anteil der Punkte im Kasten, die überwiegend an diesen Knochen hängen; Lage in der Grundhaltung */

  it('gleiche Eingabe, gleiche Bytes', async () => { expect(Buffer.from((await convert(beastGlb(), HOUND)).file).equals(Buffer.from(full.file))).toBe(true); });
  it('nichts fehlt, und die Maße stehen in der Datei', () => { expect(full.report.skeleton!.gaps).toEqual([]); const d = read(full.file); expect(d.fit?.hoof).toHaveLength(2); expect(d.fit!.bones).toContain('frontLU'); });
  it('steht im Spiel so da wie in der GLB, mit den Füßen am Boden', () => {
    for (const [r, o, height] of [[full, {}, 0], [long, { leg: 1.05 }, 1.6]] as const) {
      const f = dressed('ice_hound', read(r.file)), b = beast(o); for (let i = 0; i < 40; i++) f.tick(1 / 30); expect(Math.abs(lowest(f))).toBeLessThan(0.035);
      // Größenverhältnis Datei : Spiel an der Rumpflänge, danach Kopf- und Schulterhöhe
      const at = (n: string) => b.at[b.names.indexOf('tripo::' + n)]!, k = (joint(f, 'frontLU').z - joint(f, 'backLU').z) / (at('0_Left_Limb_0')[0] - at('1_Left_Limb_0')[0]); if (height) expect(k).toBeGreaterThan(0.9);
      expect(joint(f, 'head').y / k).toBeCloseTo(at('Head_2')[1], 1); expect(joint(f, 'frontRU').y / k).toBeCloseTo(at('0_Right_Limb_0')[1], 1);
    }
  });
  it('im Lauf bleiben die Füße am Boden und die Glieder so lang wie im Modell', () => {
    for (const r of [full, long, gaps]) {
      const f = dressed('ice_hound', read(r.file)), { spec } = f.model.quad!, low: number[] = [];
      running(f, 4, () => { low.push(lowest(f)); for (const s of ['L', 'R']) { expect(joint(f, `front${s}U`).distanceTo(joint(f, `front${s}M`))).toBeCloseTo(spec.front[0], 3); expect(joint(f, `back${s}M`).distanceTo(joint(f, `back${s}F`))).toBeCloseTo(spec.back[1], 3); } });
      expect(Math.min(...low)).toBeGreaterThan(-0.08); expect(low.filter((y) => y < 0.05).length).toBeGreaterThan(low.length * 0.3);
    }
  });
  it('links und rechts sind getrennt, die Mitte gehört dem Rumpf', () => {
    for (const r of [full, long, gaps]) { const d = read(r.file), top = d.position.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), 0), under = (y: number) => y < top * 0.3; expect(share(d, (x, y) => x > 0.03 && under(y), /^(front|back)L/)).toBeGreaterThan(0.98); expect(share(d, (x, y) => x < -0.03 && under(y), /^(front|back)R/)).toBeGreaterThan(0.98); expect(share(d, (x, y) => Math.abs(x) < 0.01 && !under(y), /^(front|back)/)).toBeLessThan(0.02); }
  });
  it('das fehlende Vorderbein und der Schwanz hängen trotzdem richtig', () => {
    const d = read(gaps.file), { skeleton } = gaps.report; expect(skeleton!.gaps.join(' ')).toMatch(/Vorderbein links fehlt.*Schwanz fehlt/); expect(d.bones).toEqual(expect.arrayContaining(['frontLU', 'frontLM', 'frontLF', 'tail0']));
    const z = d.fit!.pos[d.fit!.bones.indexOf('frontLU') * 3 + 2]!; expect(share(d, (x, y, q) => x > 0.03 && y < 0.35 && Math.abs(q - z) < 0.12, /^frontL/)).toBeGreaterThan(0.95);
  });
  it('keine Kante reißt im Biss oder Lauf auf', () => {
    for (const r of [full, long, gaps]) {
      const f = dressed('ice_hound', read(r.file)), g = f.model.geometry, body = Array.from(g.index!.array.slice(0, g.userData.body as number)), order = new Map([...new Set(body)].sort((a, b) => a - b).map((v, i) => [v, i])), rest = g.getAttribute('position'), a = new Vector3(), b = new Vector3(), worst: number[] = [];
      const look = () => { const P = skinned(f); for (let t = 0; t < body.length; t += 3) for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) { const p = body[t + i]!, q = body[t + j]!, was = a.fromBufferAttribute(rest, p).distanceTo(b.fromBufferAttribute(rest, q)); worst.push((P[order.get(p)!]!.distanceTo(P[order.get(q)!]!) - was) / 0.1); } };
      running(f, 4, look); for (let i = 0; i < 24; i++) { f.tick(1 / 30, { anim: { clip: 'attack1', t: i / 30, dur: 0.9, seq: 2 } }); look(); } worst.sort((x, y) => x - y);
      expect(worst[Math.floor(worst.length * 0.999)]!, 'Zuwachs in 10 cm').toBeLessThan(0.8);
    }
  });
  it('von Hand: Skelett übergehen, Maße des Spiels behalten', async () => {
    const off = await convert(beastGlb(), { ...HOUND, skeleton: { use: false } }), kept = await convert(beastGlb(), { ...HOUND, skeleton: { fit: false } }), plain = await convert(tubes(beast().list, 12, 20), HOUND);
    expect(off.report.skeleton).toBeUndefined(); { const a = read(off.file), b = read(plain.file); expect(plain.report.skeleton).toBeUndefined(); expect([a.bones, a.fit]).toEqual([b.bones, undefined]); expect(Math.abs(a.n - b.n) / b.n, 'wie ohne Skelett').toBeLessThan(0.03); } expect(read(kept.file).fit).toBeUndefined(); expect(kept.report.skeleton!.gaps).toEqual([]);
    await expect(convert(beastGlb(), { ...HOUND, skeleton: { bone: {} } as never })).rejects.toThrow('bone');
  });
});

describe('Zweibeiner', () => {
  let d: MeshData, report: Report; beforeAll(async () => { const r = await convert(man(), { kind: 'figure', id: 'lost', height: 1.74, without: ['x_*', 'cape*'] }); d = read(r.file); report = r.report; }, 60_000);
  it('findet alle Glieder und übernimmt die Längen', () => { expect(report.skeleton!.gaps).toEqual([]); const f = dressed('lost', d), { body } = f.model.rig; expect(body.armU).toBeCloseTo(0.33, 2); expect(body.armL).toBeCloseTo(0.32, 2); expect(body.legU).toBeCloseTo(0.35, 2); expect(body.legL).toBeCloseTo(0.351, 2); expect(body.ankle).toBeCloseTo(0.08, 2); });
  it('Sohlen am Boden im Stand und im Lauf, Hände am Griff', () => {
    const f = dressed('lost', d); for (let i = 0; i < 40; i++) f.tick(1 / 30); expect(Math.abs(lowest(f))).toBeLessThan(0.05);
    const low: number[] = []; running(f, 3.5, () => { low.push(lowest(f)); for (const s of ['L', 'R']) expect(joint(f, 'hand' + s).distanceTo(joint(f, 'wpn' + s))).toBeLessThan(0.14); }); expect(Math.min(...low)).toBeGreaterThan(-0.08); expect(low.filter((y) => y < 0.05).length).toBeGreaterThan(low.length * 0.3);
  });
  it('Teile an bewegten Teilen behalten ihren Abstand aus dem Bauplan, auch an einem größeren Körper', async () => {
    const m: FigureModel = MODELS.net_master!(LOOK, 0.5), rig = m.rig, own = rig.names.map((n, i) => (n.startsWith('x_') && rig.names[rig.parent[i]!]!.startsWith('x_') ? i : -1)).filter((i) => i >= 0), gap = (i: number) => new Vector3(...rig.at(rig.names[i]!)).sub(new Vector3(...rig.at(rig.names[rig.parent[i]!]!)));
    const before = own.map(gap), d = read((await convert(man(), { kind: 'figure', id: 'net_master', height: 3.2 })).file); expect(own.length).toBeGreaterThan(0); fitModel(m, d.fit!);
    own.forEach((i, k) => expect(gap(i).distanceTo(before[k]!), rig.names[i]!).toBeLessThan(1e-3));
  }, 60_000);
  it('steht auf seinem Platz, auch wenn die Waffe des alten Modells weit vor ihm den Boden berührt', async () => {
    const { position: P } = read((await convert(man(), { kind: 'figure', id: 'tomb_guard', height: 2.2 })).file); let back = Infinity, front = -Infinity;
    for (let i = 0; i < P.length; i += 3) if (P[i + 1]! < 0.1) { back = Math.min(back, P[i + 2]!); front = Math.max(front, P[i + 2]!); }
    expect(Math.abs(back + front) / 2).toBeLessThan(0.12);
  }, 60_000);
  it('Flächen zwischen Hand und Rock fallen weg, alle anderen behalten ihre Farbe', async () => {
    const { rig } = (await templateOf({ kind: 'figure', id: 'lost' })).figure!, at = ['handL', 'handL', 'handL', 'hips', 'hips', 'hips'].map((b) => rig.id(b));
    const mesh = { P: new Float64Array(18), T: Uint32Array.from([0, 1, 2, 1, 2, 3, 3, 4, 5]) }, painted = { label: Uint16Array.from([7, 8, 9]) };
    unstick(mesh, painted, { index: Uint8Array.from(at.flatMap((b) => [b, 0, 0, 0])), weight: Float32Array.from(at.flatMap(() => [1, 0, 0, 0])) }, rig);
    expect([...mesh.T]).toEqual([0, 1, 2, 3, 4, 5]); expect([...painted.label]).toEqual([7, 9]);
  });
  it('das Gewand des alten Modells zieht nicht an nackten Beinen', async () => {
    const d = read((await convert(man(), { kind: 'figure', id: 'mist_witch', height: 1.74, without: ['wpn*'] })).file); let most = 0;
    for (let v = 0; v < d.n; v++) if (d.position[v * 3 + 1]! < 0.45) for (let k = 0; k < 4; k++) if (d.bones![d.skinIndex[v * 4 + k]!]!.startsWith('robe')) most = Math.max(most, d.skinWeight[v * 4 + k]!);
    expect(most).toBeLessThan(0.02);
  });
  it('nachgeformter Kopf: größer und nach oben geneigt, der Körper bleibt', async () => {
    const plain: Settings = { kind: 'figure', id: 'lost', height: 1.74, without: ['x_*', 'cape*'] };
    const d = read((await convert(man(true), plain)).file), big = read((await convert(man(true), { ...plain, shape: { head: { scale: 1.3 } } })).file), up = read((await convert(man(true), { ...plain, shape: { head: { tilt: 20 } } })).file);
    const span = (m: MeshData, low: number, high: number, axis: number) => { let from = Infinity, to = -Infinity; for (let v = 0; v < m.n; v++) { const y = m.position[v * 3 + 1]!; if (y < low || y > high) continue; const x = m.position[v * 3 + axis]!; from = Math.min(from, x); to = Math.max(to, x); } return [from, to] as const; };
    const width = (m: MeshData) => { const [from, to] = span(m, 1.55, 3, 0); return to - from; }, top = (m: MeshData) => span(m, 0, 3, 1)[1];
    expect(width(big) / width(d)).toBeCloseTo(1.3, 1); expect(top(big)).toBeGreaterThan(top(d) + 0.04);
    expect(span(up, 1.6, 3, 2)[0]).toBeLessThan(span(d, 1.6, 3, 2)[0] - 0.03); // der Scheitel wandert nach hinten
    for (const m of [big, up]) { const [from, to] = span(m, 0, 0.7, 0), [was, is] = span(d, 0, 0.7, 0); expect(from).toBeCloseTo(was, 2); expect(to).toBeCloseTo(is, 2); }
    const f = dressed('lost', big); for (let i = 0; i < 40; i++) f.tick(1 / 30); expect(Math.abs(lowest(f))).toBeLessThan(0.05);
  });
  it('`shape` meldet Tippfehler und verlangt das Skelett der GLB', async () => {
    const base = { kind: 'figure', id: 'lost', height: 1.74 } as const;
    await expect(convert(man(), { ...base, shape: { kopf: {} } } as unknown as Settings)).rejects.toThrow('kopf');
    await expect(convert(man(), { ...base, skeleton: { use: false }, shape: { head: { scale: 1.1 } } })).rejects.toThrow('shape');
  });
  it('Haut wird punktiert und bekommt den gewünschten Ton, Stoff bleibt schraffiert', async () => {
    const plain: Settings = { kind: 'figure', id: 'lost', height: 1.74 }, d = read((await convert(man(), { ...plain, skin: { color: '#d2c8af', paint: '#a86f50' } })).file);
    const skins = d.looks.filter((l) => l.stipple); expect(skins.length).toBeGreaterThan(0); expect(skins.length).toBeLessThan(d.looks.length);
    const want = new Color('#a86f50').toArray(); for (const l of skins) l.c.forEach((v, k) => expect(v).toBeCloseTo(want[k]!, 1));
  });
  it('der Mund sitzt vorn im Gesicht, mittig und auf seiner Höhe', async () => {
    const mouth = { y: 0.92, width: 0.06, height: 0.014, paint: '#a0503f' }, d = read((await convert(man(), { kind: 'figure', id: 'lost', height: 1.74, mouth })).file), red = new Color('#a0503f').toArray();
    const label = d.looks.map((l) => l.c.every((v, k) => Math.abs(v - red[k]!) < 0.01)), lips: number[] = []; for (let v = 0; v < d.n; v++) if (label[d.look[v]!]) lips.push(v);
    expect(lips.length).toBeGreaterThan(5);
    for (const v of lips) { expect(Math.abs(d.position[v * 3]!)).toBeLessThan(0.05); expect(d.position[v * 3 + 1]!).toBeGreaterThan(1.5); expect(d.position[v * 3 + 1]!).toBeLessThan(1.7); expect(d.position[v * 3 + 2]!).toBeGreaterThan(0.05); }
    await expect(convert(man(), { kind: 'figure', id: 'lost', mouth: { ...mouth, breit: 1 } } as unknown as Settings)).rejects.toThrow('breit');
  });
  it('ein Schlag reicht so weit, wie die Arme länger sind', () => {
    const reach = (f: RiggedFigure) => { let far = 0; for (let i = 0; i < 30; i++) { f.tick(1 / 30, { anim: { clip: 'attack1', t: i / 30, dur: 0.95, seq: 3 } }); far = Math.max(far, joint(f, 'wpnR').distanceTo(joint(f, 'armR'))); } return far; };
    const own = dressed('lost', d), old = new RiggedFigure(MODELS.lost!(LOOK, 0.5), { ...qualityFor('low'), shadows: false }), arm = (f: RiggedFigure) => f.model.rig.body.armU + f.model.rig.body.armL; expect(reach(own) / reach(old)).toBeGreaterThan(0.8 * (arm(own) / arm(old))); expect(reach(own) / reach(old)).toBeLessThan(1.2 * (arm(own) / arm(old)));
  });
  it('aus der T-Pose in die hängenden Arme: Die Schulter behält ihren Umfang', () => {
    const f = dressed('lost', d), arm = f.model.rig.at('armL'), elbow = f.model.rig.at('foreL'), along = new Vector3(...elbow).sub(new Vector3(...arm)).normalize(), P = f.model.geometry.getAttribute('position'), v = new Vector3(), wide: number[] = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(new Vector3(...arm)); const t = v.dot(along); if (t > 0.08 && t < 0.28 && v.x > 0) wide.push(v.addScaledVector(along, -t).length()); } expect(wide.length).toBeGreaterThan(8); expect(Math.min(...wide)).toBeGreaterThan(0.035); expect(Math.max(...wide)).toBeLessThan(0.075);
  });
});
