import { describe, expect, it } from 'vitest';
import { ASSET_PART, type AssetEntry, joinAsset, isPrivatePath, kindOfPath, neededFiles, shape, splitAsset } from '../src/pack/shape/assets';
import { addressOfPath } from '../src/pack/view/assets';

const entry = (id: string, kind: AssetEntry['kind'] = 'image'): AssetEntry => ({ name: id, kind, mime: 'x/y', ext: 'png', bytes: 3, parts: [id], info: {} });
const TALLA = 'src/ui/panels/stations/portraits/npc_talla.webp', LOST = 'src/render/imported/data/lost.bin';

describe('Abschnitt Dateien', () => {
  it('erkennt, was an einer Stelle liegen darf', () => {
    expect(kindOfPath(TALLA)).toBe('image'); expect(kindOfPath(LOST)).toBe('model'); expect(kindOfPath('src/ui/fonts/a.woff2')).toBe('font'); for (const p of ['public/audio/sfx/slam_1.mp3', 'src/main.ts', '../x.png', 'src/../../x.png', '/etc/x.png']) expect(kindOfPath(p), p).toBeNull();
  });
  it('prüft Austausch auf Art und Vorhandensein', () => {
    const ok = shape.check({ files: { 'bild-1': entry('bild-1') }, swaps: { [TALLA]: 'asset:bild-1' } }); expect(ok.swaps[TALLA]).toBe('asset:bild-1'); expect(shape.count(ok)).toBe(2);
    expect(() => shape.check({ files: { 'bild-1': entry('bild-1') }, swaps: { [LOST]: 'asset:bild-1' } })).toThrow(/anderer Art/); expect(() => shape.check({ files: {}, swaps: { [TALLA]: 'asset:weg-1' } })).toThrow(/fehlt/); expect(() => shape.check({ files: {}, swaps: { 'src/main.ts': TALLA } })).toThrow(/nicht austauschen/); expect(() => shape.check({ files: { 'a-1': { ...entry('a-1'), parts: ['../x'] } } })).toThrow(/unlesbar/);
  });
  it('zerlegt große Dateien unter die Grenze der Ablage und setzt sie bytegleich zusammen', () => {
    const b = new Uint8Array(ASSET_PART * 2 + 17); for (let i = 0; i < b.length; i += 997) b[i] = i % 251; const { entry: e, docs } = splitAsset('gross-1', b, { name: 'Groß', kind: 'sound', mime: 'audio/wav', ext: 'wav', info: {} });
    expect(docs).toHaveLength(3); expect(e.parts).toEqual(docs.map((d) => d.id)); expect(e.bytes).toBe(b.length); for (const d of docs) expect(JSON.stringify(d.body).length).toBeLessThan(4_000_000); expect(Buffer.compare(joinAsset(docs.map((d) => d.body)), b)).toBe(0);
  });
  it('nennt genau die Dateien, die ein Projekt braucht', () => {
    const files = { 'bild-1': entry('bild-1'), 'ton-1': { ...entry('ton-1', 'sound'), parts: ['ton-1', 'ton-1-1'] }, 'frei-1': entry('frei-1'), 'stoff-1': entry('stoff-1') };
    const r = neededFiles({ assets: { files, swaps: { [TALLA]: 'asset:bild-1' } }, sounds: { ...{ buses: {}, rooms: {}, ducks: {}, dynamics: {} }, sounds: { slam: { files: [{ ref: 'asset:ton-1' }, { ref: 'sfx/slam_1.mp3' }] }, bow: { files: [{ ref: 'asset:weg-1' }] } } }, materials: { wand: { bild: 'asset:stoff-1' } } });
    expect(r.files.map((f) => f.id).sort()).toEqual(['bild-1', 'stoff-1', 'ton-1']); expect(r.files.find((f) => f.id === 'ton-1')).toMatchObject({ docs: ['ton-1', 'ton-1-1'], usedBy: ['slam'] }); expect(r.missing).toEqual([{ id: 'weg-1', usedBy: ['bow'] }]); expect(neededFiles({})).toEqual({ files: [], missing: [] });
  });
  it('hält private Aufnahmen gesperrt: nicht austauschen, nicht als Ersatz, nicht ins Projekt', () => {
    for (const p of ['public/andenken/bild_1.webp', 'andenken/x.png', 'public/andenken']) { expect(isPrivatePath(p), p).toBe(true); expect(kindOfPath(p), p).toBeNull(); expect(addressOfPath(p), p).toBeUndefined(); } expect(isPrivatePath('public/icons/emblem.svg')).toBe(false);
    expect(() => shape.check({ files: { 'bild-1': entry('bild-1') }, swaps: { 'public/andenken/bild_1.webp': 'asset:bild-1' } })).toThrow(/nicht austauschen/); expect(() => shape.check({ files: {}, swaps: { 'public/icons/emblem.svg': 'public/andenken/bild_1.webp' } })).toThrow(/fehlt/);
  });
});
