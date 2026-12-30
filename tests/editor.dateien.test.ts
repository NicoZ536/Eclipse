import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { plainName, refuse, sniff, svgFault } from '../src/editor/modules/assets/check';
import { boxOf, convertGlb, palette, readGlb } from '../src/editor/modules/assets/game/convert';
import { catalogue } from '../src/editor/modules/assets/catalog';
import { Dir } from '../src/editor/modules/assets/directory';
import { EFFECTS, folkLabel, PROPS, propLabel, SYMBOLS } from '../src/editor/modules/assets/labels';
import type { AssetStore } from '../src/editor/modules/assets/store';
import { Thumbs } from '../src/editor/modules/assets/thumbs';
import { simplify } from '../src/editor/modules/assets/game/simplify';
import { parseAssets } from '../src/editor/modules/assets/transfer';
import { decodeModel } from '../src/render/imported/format';

const file = (p: string) => new Uint8Array(readFileSync(new URL(`../${p}`, import.meta.url))), text = (s: string) => new TextEncoder().encode(s);
const model = (p: string) => { const b = file(p); return decodeModel(b.slice().buffer); };
/** Quader als Dreieckssuppe in einer Farbe */
const box = (w: number, h: number, d: number, c: [number, number, number]) => { const P: number[] = []; for (const [a, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const) for (const s of [-1, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0]; q[a] = s; q[u] = x! * s; q[v] = y!; P.push((q[0]! * w) / 2, (q[1]! * h) / 2, (q[2]! * d) / 2); } const n = P.length / 9; return { position: Float32Array.from(P), colour: Float32Array.from({ length: n * 3 }, (_, i) => c[i % 3]!), glow: new Uint8Array(n), metal: new Uint8Array(n), bones: 0 }; };

describe('Dateien erkennen', () => {
  it('liest die Art am Inhalt, nicht am Namen', () => {
    expect(sniff(file('src/ui/panels/stations/portraits/npc_talla.webp'))).toMatchObject({ kind: 'image', ext: 'webp' }); expect(sniff(file('public/audio/sfx/slam_1.mp3'))).toMatchObject({ kind: 'sound', ext: 'mp3' }); expect(sniff(file('src/ui/fonts/cinzel-latin-700-normal.woff2'))).toMatchObject({ kind: 'font' }); expect(sniff(file('src/render/imported/data/lost.bin'))).toMatchObject({ kind: 'model', ext: 'bin' });
    expect(sniff(text('<?xml version="1.0"?>\n<!-- x --><svg xmlns="http://www.w3.org/2000/svg"/>'))).toMatchObject({ ext: 'svg' }); expect(sniff(text('<html><svg/></html>'))).toBeNull(); expect(sniff(text('MZ kein Bild'))).toBeNull(); expect(sniff(new Uint8Array(0))).toBeNull();
  });
  it('sagt, was zu tun ist', () => { expect(refuse('figur.fbx', text('Kaydara'))).toMatch(/GLB/); expect(refuse('x.png', text('abcd'))).toMatch(/beschädigt/); expect(refuse('x.png', new Uint8Array(0))).toMatch(/leer/); expect(refuse('x.exe', text('MZxx'))).toMatch(/Möglich sind/); expect(plainName('Mein Gong.wav')).toBe('Mein Gong'); });
  it('SVG darf nichts ausführen und nichts nachladen', () => {
    for (const bad of ['<svg><script>x</script></svg>', '<svg onload="x()"/>', '<svg><foreignObject/></svg>', '<svg><a href="javascript:x"/></svg>', '<svg><image href="https://fremd.example/x.png"/></svg>', '<svg><style>@import "x"</style></svg>', '<svg><path fill="url(https://fremd.example)"/></svg>', '<!DOCTYPE svg [<!ENTITY a "b">]><svg/>']) expect(svgFault(bad), bad).not.toBeNull();
    expect(svgFault('<svg><defs><linearGradient id="a"/></defs><use href="#a"/><path fill="url(#a)"/></svg>')).toBeNull();
  });
});
describe('Ziehen und Ablegen', () => {
  it('nimmt nur bekannte Einträge an', () => { const i = { kind: 'prop', ref: 'campfire', name: 'Feuer', height: 1 }; expect(parseAssets(JSON.stringify({ v: 1, items: [i, { kind: 'quer', ref: 'x', name: 'x' }, null].filter(Boolean) }))).toEqual([i]); for (const s of ['', 'x', '{}', '{"v":2,"items":[]}', '{"v":1,"items":[null]}']) expect(parseAssets(s), s).toEqual([]); });
});
describe('Modelle umrechnen', () => {
  it('fasst Farben zu einer Palette zusammen', () => { const c = Float32Array.from([1, 0, 0, 0.99, 0.01, 0, 0, 0, 1]), p = palette(c, 2); expect(p.tones).toHaveLength(2); expect(p.of[0]).toBe(p.of[1]); expect(p.of[2]).not.toBe(p.of[0]); });
  it('Figur: behält Knochen, Größe und Lage des bisherigen Modells, das Ergebnis lässt sich lesen', async () => {
    const old = model('src/render/imported/data/lost.bin'), out = decodeModel(await convertGlb(box(0.5, 1, 0.3, [0.2, 0.4, 0.8]), old).then((b) => b.slice().buffer)), a = boxOf(old.position), b = boxOf(out.position); expect(out.kind).toBe(old.kind); expect(out.bones).toEqual(old.bones); expect(b.max[1] - b.min[1]).toBeCloseTo(a.max[1] - a.min[1], 1); expect(b.min[1]).toBeCloseTo(a.min[1], 1); expect(out.lists[0]!.length / 3).toBe(12);
    const w = out.skinWeight!; for (let i = 0; i < w.length; i += 4) expect(w[i]! + w[i + 1]! + w[i + 2]! + w[i + 3]!).toBeGreaterThan(0.98);
  });
  it('weist fremde und alte Fassungen ab', async () => { await expect(readGlb(text('kein GLB, nur Text hier drin'))).rejects.toThrow(/keine GLB/); const v1 = new Uint8Array(24); new DataView(v1.buffer).setUint32(0, 0x46546c67, true); v1[4] = 1; await expect(readGlb(v1)).rejects.toThrow(/2\.0/); });
});
describe('Bestand', () => {
  const store = { files: {}, usedBy: () => [] } as unknown as AssetStore, file = (p: string) => ({ p, n: 10, h: p }), list = catalogue(new Dir({ files: [file('public/andenken/bild_1.webp'), file('public/icons/emblem.svg'), file('public/audio/sfx/slam_2.mp3'), file('public/audio/music/woods_kampf.mp3'), file('src/ui/panels/stations/portraits/hero_shade.webp')], sources: [], words: {}, patterns: [], texts: {}, effects: {} } as unknown as ConstructorParameters<typeof Dir>[0]), store, null), of = (p: string) => list.find((e) => e.path?.includes(p))!;
  it('nennt gesperrte Aufnahmen nur als gesperrt: kein Verweis zum Ziehen, keine Adresse', () => { const e = of('andenken'); expect(e).toMatchObject({ shy: true, cat: 'other', name: 'Private Aufnahme' }); expect(e.item.ref).toBe(''); expect(Thumbs.prototype.url.call({ store }, e)).toBeUndefined(); });
  it('gibt Dateien deutsche Namen und behält die Kennung zum Suchen', () => { expect(of('slam').name).toBe('Wuchtschlag auf den Boden 2'); expect(of('slam').find).toContain('slam'); expect(of('emblem').name).toBe('Emblem'); expect(of('hero_shade').name).toBe('Held: Schattenläufer'); });
  it('Requisiten, Leute, Symbole, Effekte', () => { expect(propLabel('i_apples_0')).toBe('Äpfel 1'); expect(propLabel('r_moonwood_x')).toBe('Vorkommen: Mondholz, abgebaut'); expect(propLabel('quatsch')).toBeUndefined(); expect(folkLabel('npc_woodcutter_fisher2_sit')).toBe('Fischer 3, sitzend'); expect(folkLabel('npc_berta')).toBe('Berta'); for (const t of [PROPS, SYMBOLS, EFFECTS]) for (const [k, v] of Object.entries(t)) { expect(k).toMatch(/^[a-z0-9_]+$/); expect(v.length, k).toBeGreaterThan(2); } });
});
describe('Netz vereinfachen', () => {
  /** Kugel aus Längen- und Breitenkreisen, obere und untere Hälfte mit eigenem Aussehen und Naht dazwischen */
  const ball = (n: number) => { const place: number[] = [], look: number[] = [], position: number[] = [], index: number[] = [], known = new Map<string, number>(), at = (r: number, c: number, l: number) => { const pole = r === 0 || r === n, col = pole ? 0 : c % (2 * n), pl = r * 2 * n + col, key = `${pl}/${l}`; let p = known.get(key); if (p === undefined) { known.set(key, (p = place.length)); place.push(pl); look.push(l); const a = (r / n) * Math.PI, b = (col / n) * Math.PI; position.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); } return p; }; for (let r = 0; r < n; r++) for (let c = 0; c < 2 * n; c++) { const l = r < n / 2 ? 0 : 1, [a, b, d, e] = [at(r, c, l), at(r, c + 1, l), at(r + 1, c, l), at(r + 1, c + 1, l)]; if (r > 0) index.push(a, b, d); if (r < n - 1) index.push(b, e, d); } return { net: { place, look, position }, index: Uint32Array.from(index) }; };
  const volume = (T: Uint32Array, p: number[]) => { let v = 0; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i]! * 3, T[i + 1]! * 3, T[i + 2]! * 3]; v += p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) + p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) + p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!); } return Math.abs(v / 6); };
  it('erreicht das Ziel, hält Form, Dichtigkeit und Farbgrenzen', () => {
    const { net, index } = ball(40), out = simplify(index, net, 600, 0.1); expect(index.length / 3).toBe(6240); expect(out.length / 3).toBeLessThanOrEqual(600); expect(out.length / 3).toBeGreaterThan(500); expect(volume(out, net.position)).toBeGreaterThan(volume(index, net.position) * 0.94);
    const sides = new Map<string, number>(); for (let i = 0; i < out.length; i += 3) { expect(new Set([0, 1, 2].map((k) => net.look[out[i + k]!]!)).size).toBe(1); for (let k = 0; k < 3; k++) { const l = [net.place[out[i + k]!]!, net.place[out[i + ((k + 1) % 3)]!]!].sort((a, b) => a - b).join(); sides.set(l, (sides.get(l) ?? 0) + 1); } } expect([...sides.values()].filter((n) => n === 1)).toHaveLength(0);
  });
  it('bleibt in der erlaubten Abweichung, statt das Ziel zu erzwingen', () => { const { net, index } = ball(24), out = simplify(index, net, 4, 0.002); expect(out.length / 3).toBeGreaterThan(200); });
  it('Ebenes fällt ohne Fehler zusammen, der Rand bleibt', () => { const n = 10, position: number[] = [], index: number[] = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) position.push(x, 0, y); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * 11 + x; index.push(a, a + 11, a + 1, a + 1, a + 11, a + 12); } const out = simplify(Uint32Array.from(index), { place: position.map((_, i) => i).slice(0, 121), look: new Array(121).fill(0), position }, 2, 0.001); expect(out.length / 3).toBeLessThan(12); let area = 0; for (let i = 0; i < out.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [position[out[i + k]! * 3]!, position[out[i + k]! * 3 + 2]!]) as [number[], number[], number[]]; area += Math.abs((b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!)) / 2; } expect(area).toBeCloseTo(100, 3); });
  it('rechnet auch große Netze in erträglicher Zeit', () => { const { net, index } = ball(200), t = Date.now(), out = simplify(index, net, 4000, 0.05); expect(out.length / 3).toBeLessThanOrEqual(4000); expect(Date.now() - t).toBeLessThan(20_000); });
});
