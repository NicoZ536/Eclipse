/** Umwandler: GLB lesen, ausrichten, vereinfachen, Farbflächen bilden (tools/modelle) */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { checkSettings, type Settings } from '../tools/modelle/angaben';
import { decodePng, encodePng } from '../tools/modelle/bild';
import { styled, toLab } from '../tools/modelle/farben';
import { readGlb } from '../tools/modelle/glb';
import { boxOf } from '../tools/modelle/netz';
import { marked, stagesOf } from '../tools/modelle/vereinfachen';
import { MOVE } from '../src/render/core/move';
import { THEMES } from '../src/render/environment/theme';
import { Geo } from '../src/render/geo/Geo';
import { propMesh } from '../src/render/imported/build';
import { convert } from '../tools/modelle/umwandler';
import { itemGeometry } from '../tools/modelle/vorbild';
import { packGlb, read, SWATCHES, tubes, volume } from './modelle.kit';

const SWORD = 'w_greatsword_judge', item = (o: Partial<Settings> = {}): Settings => ({ kind: 'item', id: SWORD, center: 'none', ...o });
/** Stab, dessen obere Hälfte anders gefärbt ist */
const staff = () => tubes([{ a: [0, 0, 0], b: [0, 0.6, 0], r: 0.06, swatch: 0 }, { a: [0, 0.6, 0], b: [0, 1.2, 0], r: 0.06, swatch: 1 }], 20, 60);
const hex = (c: readonly number[]) => new THREE.Color(...(c as [number, number, number])).getHexString();

describe('Ringe', () => {
  it('`band` macht nur den Reif schmal, der Aufsatz behält seine Breite', async () => {
    const wide = async (o: Partial<Settings>) => { const p = read((await convert(staff(), item(o))).file).position, span = (from: number, to: number) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.length; i += 3) if (p[i + 1]! >= from && p[i + 1]! <= to) { lo = Math.min(lo, p[i]!); hi = Math.max(hi, p[i]!); } return hi - lo; }; return [span(-0.1, 0.1), span(1.1, 1.3)] as const; };
    const [reif, top] = await wide({}), [slim, same] = await wide({ band: { to: 0.5, width: 0.4 } }); expect(slim / reif).toBeCloseTo(0.4, 1); expect(same / top).toBeCloseTo(1, 1);
    expect(() => checkSettings({ ...item(), bend: 1 } as never)).toThrow('bend');
  });
});

describe('Bilder', () => {
  it('PNG hin und zurück bleibt gleich', () => {
    const data = new Uint8Array(7 * 5 * 4).map((_, i) => (i % 4 === 3 ? 255 : (i * 37) % 256)), back = decodePng(encodePng({ width: 7, height: 5, data }));
    expect([back.width, back.height]).toEqual([7, 5]); expect(back.data).toEqual(data);
  });
});

describe('GLB lesen', () => {
  it('liefert alle Dreiecke mit ihrer Farbe', async () => {
    const s = await readGlb(staff()); expect(s.material.length).toBe(2 * 62 * 20 * 2); expect(s.materials[0]!.colorMap?.width).toBe(8 * SWATCHES.length);
  });
  it('Meshopt ergibt dieselben Lagen wie die offene Datei', async () => {
    const open = await readGlb(staff()), packed = await readGlb(packGlb(staff())); expect(packed.position).toEqual(open.position); expect(packed.uv).toEqual(open.uv);
  });
  it('weist zurück, was es nicht lesen kann', async () => { await expect(readGlb(new Uint8Array(32))).rejects.toThrow('keine GLB'); });
});

describe('Angaben', () => {
  it('nennt Tippfehler beim Namen', () => {
    expect(() => checkSettings({ ...item(), hight: 2 } as never)).toThrow('hight'); expect(() => checkSettings(item({ areas: [{ metal: 1 }] }))).toThrow('color'); expect(() => checkSettings(item({ triangles: [100, 200, 50] }))).toThrow('abnehmen');
  });
});

describe('Umwandeln', () => {
  it('gleiche Eingabe, gleiche Bytes', async () => {
    const a = await convert(staff(), item()), b = await convert(staff(), item()); expect(Buffer.from(a.file).equals(Buffer.from(b.file))).toBe(true);
  });
  it('dreht und setzt auf Größe und Platz des bisherigen Modells', async () => {
    const lying = tubes([{ a: [0, 0, -4], b: [0, 0, 4], r: 0.3, swatch: 2 }]), { file } = await convert(lying, item({ up: '+z', facing: '+x', center: 'box' })), box = boxOf(read(file).position), old = boxOf(itemGeometry(SWORD).getAttribute('position').array);
    expect(box.min[1]).toBeCloseTo(old.min[1], 2); expect(box.max[1]).toBeCloseTo(old.max[1], 2); expect((box.min[0] + box.max[0]) / 2).toBeCloseTo((old.min[0] + old.max[0]) / 2, 2);
  });
  it('`piece` holt ein Stück aus einem Satz, von vorn gesehen von links gezählt', async () => {
    const post = (x: number, height: number) => ({ a: [x, 0, 0] as [number, number, number], b: [x, height, 0] as [number, number, number], r: 0.05, swatch: 0 }), row = tubes([post(-0.5, 0.4), post(0, 0.8), post(0.5, 1.2)]);
    const tall = async (o: Partial<Settings>) => { const box = boxOf(read((await convert(row, item(o))).file).position); return box.max[1] - box.min[1]; };
    expect(await tall({ piece: [1, 3] })).toBeCloseTo(0.4, 2); expect(await tall({ piece: [3, 3] })).toBeCloseTo(1.2, 2); expect(await tall({ piece: [1, 3], facing: '-z' })).toBeCloseTo(1.2, 2);
    await expect(convert(row, item({ piece: [1, 4] }))).rejects.toThrow('gefunden: 3'); expect(() => checkSettings(item({ piece: [5, 4] }))).toThrow('piece');
  });
  it('trennt Nachbarn eines Satzes auch dann, wenn einer in den anderen ragt', async () => {
    // Zwei Schwerter: Die Parierstange des linken reicht in die Breite des rechten, liegt aber höher und berührt es nicht
    const sword = (x: number, height: number, guard: number) => [{ a: [x, 0, 0], b: [x, height, 0], r: 0.05, swatch: 0 }, { a: [x - 0.3, guard, 0], b: [x + 0.3, guard, 0], r: 0.04, swatch: 1 }] as Parameters<typeof tubes>[0];
    const row = tubes([...sword(0, 1, 0.8), ...sword(0.5, 0.7, 0.2)]), tall = async (nth: number) => { const box = boxOf(read((await convert(row, item({ piece: [nth, 2] }))).file).position); return box.max[1] - box.min[1]; };
    expect(await tall(1)).toBeCloseTo(1, 1); expect(await tall(2)).toBeCloseTo(0.7, 1);
  });
  it('Stoffzonen: Die Farbe geht vor, ein Kasten ohne Farbe nimmt den Rest', async () => {
    const { file } = await convert(staff(), item({ areas: [{ box: [[-9, -9, -9], [9, 9, 9]], tone: 'steel', tones: 1 }, { color: '#c8aa50', tone: 'grip', tones: 1 }] })), d = read(file), high: Partial<Record<string, number>> = {};
    d.look.forEach((l, v) => { const tone = d.looks[l]!.tone!; high[tone] = Math.max(high[tone] ?? 0, d.position[v * 3 + 1]!); });
    expect(high.steel).toBeCloseTo(0.6, 1); expect(high.grip).toBeCloseTo(1.2, 2); expect(() => checkSettings({ kind: 'prop', id: 'well', areas: [{ color: '#ffffff', tone: 'steel' }] })).toThrow('Stoff');
  });
  it('Stoffe des Gebiets: Eine Requisite nimmt überall die dortigen Farben an, Laub wiegt sich, und im Schnee liegt oben Schnee', async () => {
    const prop = { kind: 'prop', id: 'crate/0', areas: [{ box: [[-9, -9, -9], [9, 0.6, 9]], stuff: 'stone', tones: 1 }, { color: '#c8aa50', within: 1, stuff: 'leafB', sway: 0.035, tones: 1 }] } as Settings;
    const d = read((await convert(staff(), prop)).file), of = (region: 'woods' | 'ashlands' | 'frostcrown') => propMesh(d, new Geo(1), () => {}, THEMES[region]), woods = of('woods'), ash = of('ashlands');
    expect(new Set(d.looks.map((l) => l.stuff))).toEqual(new Set(['stone', 'leafB'])); expect(d.looks.every((l) => l.k! >= 0.72 && l.k! <= 1.3)).toBe(true);
    const mean = (g: THREE.BufferGeometry) => { const c = g.getAttribute('aCol'), sum = [0, 0, 0]; for (let i = 0; i < c.count; i++) { sum[0]! += c.getX(i); sum[1]! += c.getY(i); sum[2]! += c.getZ(i); } return sum.map((v) => v / c.count); };
    expect(Math.hypot(...mean(woods).map((v, i) => v - mean(ash)[i]!))).toBeGreaterThan(0.02);
    const mat = woods.getAttribute('aMat'), sway = Array.from({ length: mat.count }, (_, i) => mat.getY(i)); expect(Math.max(...sway)).toBeGreaterThan(0); expect(Math.min(...sway)).toBe(0);
    expect(() => checkSettings({ kind: 'item', id: 'w', areas: [{ color: '#ffffff', stuff: 'stone' }] })).toThrow('Stoff');
  });
  it('`motions`: Nur was im Kasten liegt, bewegt sich, und Licht wandert nur auf Leuchtendem', async () => {
    const prop = { kind: 'prop', id: 'crate/0', areas: [{ box: [[-9, -9, -9], [9, 9, 9]], stuff: 'stone' }], motions: [{ kind: 'hang', box: [[-9, 0.6, -9], [9, 9, 9]], y: 9, a: 0.1 }, { kind: 'shine', a: 0.5 }] } as Settings;
    const g = propMesh(read((await convert(staff(), prop)).file), new Geo(1), () => {}, THEMES.woods), at = g.getAttribute('position'), move = g.getAttribute('aMove').array;
    for (let i = 0; i < at.count; i++) expect(move[i * 4]).toBe(at.getY(i) >= 0.6 ? MOVE.hang : 0);
  });
  it('`twin` spiegelt die Vorderseite nach hinten, `least` lässt lose Stücke weg', async () => {
    const row = tubes([{ a: [0, 0, 0.1], b: [0, 1.2, 0.1], r: 0.2, swatch: 0 }, { a: [1, 0, 0], b: [1, 0.2, 0], r: 0.05, swatch: 1 }]), prop = (o: Partial<Settings>) => ({ kind: 'prop', id: 'crate/0', center: 'none', stretch: [1, 1, 1], drop: [[[0.8, 0.1, -9], [9, 9, 9]]] /* das zweite Stück ist ein Rest */, ...o }) as Settings;
    expect(boxOf(read((await convert(row, prop({}))).file).position).max[0]).toBeGreaterThan(0.9); expect(boxOf(read((await convert(row, prop({ least: 1 }))).file).position).max[0]).toBeLessThan(0.25);
    const twin = boxOf(read((await convert(row, prop({ least: 1, twin: 0.1 }))).file).position); expect(twin.max[2]).toBeCloseTo(0.2, 1); expect(twin.min[2]).toBeCloseTo(-twin.max[2], 3);
  });
  it('`panel` setzt einen geschlossenen Block ein: Jede seiner Kanten gehört zu zwei Flächen, nur unten steht er im Boden', async () => {
    const bare = { kind: 'prop', id: 'crate/0', areas: [] } as unknown as Settings, d = read((await convert(staff(), bare)).file), build = (panel?: object) => propMesh({ ...d, ...(panel ? { panel } : {}) } as typeof d, new Geo(1), () => {}, THEMES.woods);
    const plain = build().index!.count, g = build({ x: [-0.6, 0.4], y: [0, 1.5], z: 0.3, slope: 0.08 }), at = g.getAttribute('position'), edges = new Map<string, number>(), name = (i: number) => [at.getX(i), at.getY(i), at.getZ(i)].map((v) => v.toFixed(3)).join();
    for (let i = plain; i < g.index!.count; i += 3) for (let c = 0; c < 3; c++) { const key = [name(g.index!.getX(i + c)), name(g.index!.getX(i + ((c + 1) % 3)))].sort().join('|'); edges.set(key, (edges.get(key) ?? 0) + 1); }
    const open = [...edges].filter(([, n]) => n !== 2).map(([key]) => key); expect(open).toHaveLength(4); expect(open.every((key) => key.split('|').every((p) => p.split(',')[1] === '0.000'))).toBe(true);
  });
  it('`drop` nimmt genau das Stück im Kasten weg, der Rest bleibt an seinem Platz', async () => {
    const whole = boxOf(read((await convert(staff(), item())).file).position), middle = (whole.min[1] + whole.max[1]) / 2;
    const { file } = await convert(staff(), item({ drop: [[[-9, middle, -9], [9, 9, 9]]] })), rest = boxOf(read(file).position);
    expect(rest.min[1]).toBeCloseTo(whole.min[1], 2); expect(Math.abs(rest.max[1] - middle)).toBeLessThan(0.04); expect(rest.max[0]).toBeCloseTo(whole.max[0], 2);
  });
  it('drei Stufen werden kleiner, Umriss und Rauminhalt bleiben', async () => {
    const { file, report } = await convert(staff(), item({ triangles: [600, 300, 120] })), d = read(file), [near, mid, far] = report.triangles;
    expect(near).toBeLessThanOrEqual(600); expect(mid).toBeLessThanOrEqual(300); expect(far).toBeLessThanOrEqual(125); expect(far).toBeGreaterThan(20);
    const whole = 2 * Math.PI * 0.06 ** 2 * 0.6; for (const level of [0, 1, 2] as const) expect(volume(d, level) / whole, `Stufe ${level}`).toBeGreaterThan(level === 2 ? 0.75 : 0.88);
    const box = boxOf(d.position); expect(box.max[1]).toBeCloseTo(1.2, 2); expect(box.min[1]).toBeCloseTo(0, 2);
  });
  it('die Farbgrenze bleibt an ihrem Platz, in jeder Stufe', async () => {
    const d = read((await convert(staff(), item({ triangles: [600, 300, 120] }))).file), gold = d.looks.findIndex((l) => l.c[0] > 2 * l.c[2]); expect(gold).toBeGreaterThanOrEqual(0);
    const golden = (v: number) => d.looks[d.look[v]!]!.c[0] > 2 * d.looks[d.look[v]!]!.c[2];
    for (const list of d.lists) for (const v of list) { const y = d.position[v * 3 + 1]!; if (golden(v)) expect(y).toBeGreaterThan(0.58); else expect(y).toBeLessThan(0.62); }
  });
  it('Augen überstehen die gröbere Stufe, sonst sähe das Gesicht von weiter weg blind aus', async () => {
    // Kopfkugel mit zwei dunklen Flecken; drei Töne: Haut, Auge, eine kaum abgesetzte Falte
    const g = new THREE.SphereGeometry(0.1, 90, 70), P = Float64Array.from(g.getAttribute('position').array), T = Uint32Array.from(g.index!.array), colors = [[0.6, 0.34, 0.22], [0.02, 0.014, 0.024], [0.5, 0.3, 0.2]].map(toLab);
    const spot = (f: number, x: number, y: number) => { const c = [0, 1, 2].map((k) => [0, 1, 2].reduce((sum, i) => sum + P[T[f * 3 + i]! * 3 + k]! / 3, 0)); return c[2]! > 0 && Math.hypot(c[0]! - x, c[1]! - y) < 0.011; };
    const label = Uint16Array.from({ length: T.length / 3 }, (_, f) => (spot(f, 0.035, 0.02) || spot(f, -0.035, 0.02) ? 1 : spot(f, 0, -0.04) ? 2 : 0)), mesh = { P, T }, head = { fine: () => 1, bend: { width: 0, of: () => [] } };
    const held = marked(mesh, { T, label }, colors, () => 1); expect(held.size).toBeGreaterThan(10); for (const v of held) expect(P[v * 3 + 1]!).toBeGreaterThan(0); expect(marked(mesh, { T, label }, colors, () => 0).size).toBe(0);
    const [near, mid] = await stagesOf(mesh, { T, label }, colors, { triangles: [900, 120, 40], exact: 0.0005, least: [0, 0] }, () => false, head), eyes = (l: Uint16Array) => l.filter((v) => v === 1).length;
    expect(eyes(near.label)).toBeGreaterThan(1); expect(eyes(mid.label)).toBeGreaterThan(1); expect(mid.label.length).toBeLessThan(near.label.length);
    // `keep`: Auch die kaum abgesetzte Falte behält dann jeden Punkt ihrer Nahansicht
    const goal = { triangles: [900, 120, 40] as [number, number, number], exact: 0.0005, least: [0, 0] as [number, number] }, [full, kept] = await stagesOf(mesh, { T, label }, colors, goal, () => false, { ...head, kept: (l) => l === 2 });
    const points = (t: { T: Uint32Array; label: Uint16Array }) => new Set([...t.label.keys()].filter((f) => t.label[f] === 2).flatMap((f) => [...t.T.slice(f * 3, f * 3 + 3)]));
    expect(points(full).size).toBeGreaterThan(3); expect([...points(kept)].sort()).toEqual([...points(full)].sort());
  });
  it('Bereiche setzen Metall, Leuchten, Spielerfarbe und Punktierung', async () => {
    const d = read((await convert(staff(), item({ areas: [{ color: '#c8aa50', metal: 0.8, glow: 0.6 }, { color: '#5a6eaa', tint: 1, stipple: true }] }))).file);
    const gold = d.looks.filter((l) => l.metal === 0.8), cloth = d.looks.filter((l) => l.tint === 1); expect(gold.every((l) => l.glow === 0.6)).toBe(true); expect(gold.length).toBeGreaterThan(0); expect(cloth.length).toBeGreaterThan(0); expect(cloth.every((l) => l.stipple)).toBe(true);
    for (const l of cloth) { expect(Math.max(...l.c) - Math.min(...l.c), 'grauer Grundton').toBeLessThan(0.05); expect(l.c[1]).toBeGreaterThan(0.3); }
  });
  it('zwei Bereiche mit gleichem Zielton verschmelzen zu einer Fläche ohne Naht', async () => {
    const paint = '#7f8c4c', one = read((await convert(staff(), item({ areas: [{ color: '#c8aa50', paint }, { color: '#5a6eaa', paint }] }))).file);
    expect(new Set(one.looks.map((l) => l.c.join())).size).toBe(1); expect(new Set(one.looks.map((l) => JSON.stringify({ ...l, chart: 0, back: 0 }))).size).toBe(1);
    const two = read((await convert(staff(), item({ triangles: [60, 40, 30], areas: [{ color: '#c8aa50', paint }, { color: '#5a6eaa', paint: '#7a5c4c' }] }))).file), plain = read((await convert(staff(), item({ triangles: [60, 40, 30], areas: [{ color: '#c8aa50', paint }, { color: '#5a6eaa', paint }] }))).file);
    const middle = (d: typeof one) => new Set([...d.lists[2]].filter((v) => Math.abs(d.position[v * 3 + 1]! - 0.6) < 0.02)).size; expect(middle(plain)).toBeLessThan(middle(two));
  });
  it('die Schraffur liegt ohne Sprung im Dreieck', async () => {
    const d = read((await convert(staff(), item())).file), l = d.lists[0]; let worst = 0;
    for (let t = 0; t < l.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const p = l[t + a]!, q = l[t + b]!, way = Math.hypot(...[0, 1, 2].map((k) => d.position[p * 3 + k]! - d.position[q * 3 + k]!)), lines = Math.hypot(d.hatch[p * 2]! - d.hatch[q * 2]!, d.hatch[p * 2 + 1]! - d.hatch[q * 2 + 1]!); worst = Math.max(worst, lines - way); }
    expect(worst).toBeLessThan(0.02);
  });
});

describe('Farbregeln', () => {
  const o = { env: false, glow: false, vivid: false, wash: false }, hsl = (c: readonly number[]) => new THREE.Color(...(c as [number, number, number])).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace), of = (h: string) => new THREE.Color(h).toArray() as [number, number, number];
  it('Figuren unter 65 %, Umgebung unter 25 % Sättigung, nie reines Schwarz oder Weiß', () => {
    expect(hsl(styled(of('#1040ff'), o)).s).toBeLessThanOrEqual(0.651); expect(hsl(styled(of('#1040ff'), { ...o, env: true })).s).toBeLessThanOrEqual(0.251); expect(hsl(styled(of('#000000'), o)).l).toBeGreaterThan(0.04); expect(hsl(styled(of('#ffffff'), o)).l).toBeLessThan(0.96);
  });
  it('Rot gehört den Angriffen', () => { const red = hsl(styled(of('#ff2f14'), o)); expect(red.s).toBeLessThanOrEqual(0.421); expect(hsl(styled(of('#ff1408'), { ...o, glow: true })).h).toBeGreaterThan(0.05); });
  it('Regelkonformes bleibt, wie es ist', () => { for (const c of ['#c5bba9', '#4a5f8a', '#6b5247']) expect(hex(styled(of(c), o))).toBe(c.slice(1)); });
});
