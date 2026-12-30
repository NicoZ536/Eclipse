/** Prüfung einer Fassung auf dem Server: Was der Browser schickt, gilt als fremd. */
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import type { ReleaseFile, ReleaseType } from '../src/contracts/release';
import { type StoredFile, checkDraft, readDraft, sorted } from '../server/release/check';
import { inspectFile } from '../src/pack/shape/detect';
import { shapes, simAppliers } from '../src/pack/release/rules';
import { type Script, checkScript } from '../src/pack/shape/scripts';
import type { Applier, SimHost } from '../src/pack/section';
import { shape as clipShape } from '../src/pack/shape/clips';
import { World } from '../src/sim/World';
import { Pack } from '../src/pack/pack';
import * as registry from '../src/sim/registry';
import scripts from '../src/pack/sim/scripts';
import { resolve, thingOf } from '../src/pack/scripting/refs';
import { spec } from '../src/pack/release/probe';
import { setupFor } from './helpers';

const draft = (sections: unknown, files: ReleaseFile[] = []) => readDraft(gzipSync(JSON.stringify({ sections, files }))), check = (sections: unknown, files: ReleaseFile[] = [], stored: [string, StoredFile][] = []) => checkDraft(draft(sections, files), new Map(stored), { play: 0 });
const errors = (sections: unknown, files?: ReleaseFile[], stored?: [string, StoredFile][]) => check(sections, files, stored).findings.filter((f) => f.level === 'error').map((f) => f.text).join(' · ');
const hp = (v: unknown, path = 'Enemies/lost/hp') => ({ balance: { values: { [path]: v } } });
/** kleinste Datei mit richtigem Kopf */ const png = (w = 2, h = 2) => { const b = Buffer.alloc(60); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };

describe('Rumpf', () => {
  it('nimmt nur, was eine Fassung ist', () => {
    expect(() => readDraft(Buffer.from('nichts'))).toThrow('beschädigt'); for (const t of ['quatsch', '[]', '{}', '{"sections":[],"files":[]}', '{"sections":{}}', 'null']) expect(() => readDraft(gzipSync(t)), t).toThrow();
    expect(() => readDraft(gzipSync(JSON.stringify({ sections: { x: 'a'.repeat(9_000_000) }, files: [] })))).toThrow('größer als 8 MB'); // 9 kB gepackt
    expect(() => readDraft(gzipSync(`{"files":[],"sections":{"x":[${'0,'.repeat(700_000)}0]}}`))).toThrow('zu viele');
  });
  it('nimmt keine erfundenen Kennungen und Prüfsummen von Dateien', () => { for (const f of [{ id: '../x', sha: 'a'.repeat(64) }, { id: 'bild', sha: '../../spiel.db' }, { id: 'bild', sha: 'A'.repeat(64) }, null]) expect(() => draft({}, [f as ReleaseFile])).toThrow('unlesbar'); expect(() => draft({}, [1, 2].map(() => ({ id: 'bild', sha: 'a'.repeat(64), name: '' })))).toThrow('doppelt'); });
});
describe('Inhalt', () => {
  it('eine heile Fassung: gleiche Summe, egal in welcher Reihenfolge, und nur was die Formen kennen', () => {
    const a = check({ balance: { values: { 'Enemies/lost/hp': 90, 'Enemies/lost/xp': 9 }, programm: 'alert(1)' }, unbekannt: { x: 1 } }), b = check({ balance: { values: { 'Enemies/lost/xp': 9, 'Enemies/lost/hp': 90 } } }); expect(a.sum).toBe(b.sum); expect(a.sum).toMatch(/^[0-9a-f]{16}$/); expect(a.text).not.toMatch(/alert|unbekannt/); expect(a.findings.map((f) => f.level)).toEqual(['warn']); expect(check(hp(91)).sum).not.toBe(a.sum);
    expect(JSON.parse(a.text)).toEqual({ format: 1, sum: a.sum, sections: { balance: { values: { 'Enemies/lost/xp': 9, 'Enemies/lost/hp': 90 } } }, files: {} });
  });
  it.each([['Verweis ins Leere', hp(5, 'Enemies/gibtsnicht/hp'), /gibtsnicht/], ['Wert außer Reichweite', hp(0), /außerhalb/], ['falsche Art', hp('viel'), /./], ['Griff an die Grundlagen', { balance: { values: { 'Enemies/__proto__/hp': 5 } } }, /./], ['nichts', { balance: { values: {} } }, /keine Änderungen/]])('%s: Fehler mit Abschnitt', (_n, s, re) => { expect(errors(s)).toMatch(re); expect(check(s).text).toBe(''); });
  it('verschmutzt keine Grundlagen von JavaScript', () => { const text = '{"files":[],"sections":{"__proto__":{"balance":{"values":{"Enemies/lost/hp":1}}},"constructor":{},"balance":{"values":{"__proto__":5}}}}'; try { checkDraft(readDraft(gzipSync(text)), new Map(), { play: 0 }); } catch { /* auch recht */ } expect(({} as Record<string, unknown>).balance).toBeUndefined(); expect(Object.keys(Object.prototype)).toEqual([]); });
  it('persönliche Vorgaben des Entwicklers kommen nie mit', () => { const own = [...shapes.values()].filter((s) => s.own).map((s) => s.id); expect(own.sort()).toEqual(['settings', 'workshop']); expect(check({ ...hp(90), settings: { start: { region: 'woods' } } }).text).not.toContain('settings'); });
  it('Schlüssel in fester Folge, Listen bleiben Listen', () => { expect(JSON.stringify(sorted({ b: [2, { d: 1, c: 2 }], a: undefined, A: 1 }))).toBe('{"A":1,"b":[2,{"c":2,"d":1}]}'); });
});
describe('Dateien', () => {
  const entry = (kind: string, ext: string) => ({ name: 'bild', kind, mime: 'x/y', ext, bytes: 5, parts: ['bildchen'], info: {} }), sha = createHash('sha256').update('x').digest('hex'), file: ReleaseFile = { id: 'bildchen', name: 'b', sha }, swap = (kind: string, path: string) => ({ assets: { files: { bildchen: entry(kind, 'png') }, swaps: { [path]: 'asset:bildchen' } } }), has = (type: ReleaseType): [string, StoredFile][] => [[sha, { type, bytes: 5 }]];
  it('Benutztes muss da sein und wirklich sein, was es vorgibt', () => { const s = swap('image', 'public/favicon.svg'); expect(errors(s, [file], has('png'))).toBe(''); expect(JSON.parse(check(s, [file], has('png')).text).files).toEqual({ bildchen: `${sha}.png` }); expect(errors(s, [], has('png'))).toMatch(/nicht auf dem Server/); expect(errors(s, [file])).toMatch(/nicht auf dem Server/); expect(errors(s, [file], has('mp3'))).toMatch(/in Wahrheit/); });
  it('Unbenutztes bleibt draußen', () => { const r = check({ ...hp(90), assets: { files: { bildchen: entry('image', 'png') }, swaps: {} } }, [file], has('png')); expect(r.files).toEqual([]); });
  it('eingebettete Bilder werden am Inhalt geprüft', () => {
    const url = (b: Buffer, type = 'png') => `data:image/${type};base64,${b.toString('base64')}`, page = (u: string) => ({ interface: { vars: { '--gold': '#ffffff' }, images: { bild: { name: 'x', url: u, w: 2, h: 2 } } } });
    expect(errors(page(url(png())))).toBe(''); expect(errors(page(url(png(60_000, 60_000))))).toMatch(/zu groß/); expect(errors(page(url(Buffer.from('<svg onload="alert(1)"></svg>'))))).toMatch(/Ein Bild /); expect(errors(page(url(png(), 'webp')))).toMatch(/in Wahrheit/);
  });
  it.each([['Programm', 'export default 1;//aaaaaaaa'], ['HTML', '<!doctype html><svg></svg>'], ['ZIP', 'PK\u0003\u0004aaaaaaaaaaaa'], ['WASM', '\0asm\u0001\0\0\0aaaaaaaa'], ['SVG mit Programm', '<svg><script>1</script></svg>'], ['SVG mit Rahmen', '<svg><foreignObject><iframe/></foreignObject></svg>'], ['SVG mit Verweis', '<svg><a href="javascript:alert(1)"/></svg>'], ['SVG mit fremdem Stil', '<svg><style>@import url(https://boese.example)</style></svg>'], ['SVG mit Ereignis', '<svg><g ONCLICK = "x"/></svg>'], ['SVG mit Ersetzung', '<!DOCTYPE svg [<!ENTITY a "b">]><svg>&a;</svg>']])('%s wird nicht angenommen', (_n, t) => { expect(inspectFile(new TextEncoder().encode(t))).toHaveProperty('why'); });
});
describe('Kuschel, Gizmo und das Holzschild', () => {
  it('ihre Bilder lassen sich nicht tauschen und nicht anderswo zeigen', () => { for (const s of [{ 'public/andenken/schild.webp': 'public/favicon.svg' }, { 'public/favicon.svg': 'public/andenken/bild_a.webp' }, { 'andenken/bild_a.webp': 'public/favicon.svg' }]) expect(errors({ assets: { files: {}, swaps: s } }), JSON.stringify(s)).not.toBe(''); });
  it('Fell, Stimmen und Bewegungen bleiben', () => {
    expect(errors({ materials: { edits: { 'figur.cat_kuschel': { look: { tint: '#ff0000' } }, 'figur.npc_cat_gizmo': { look: { opacity: 0 } } } } })).toMatch(/keine Änderungen/); const voice = JSON.parse(check({ ...hp(90), sounds: { sounds: { cat_meow_kuschel: { files: [{ ref: 'public/audio/sfx/hit_1.mp3' }], db: -3 } } } }).text || '{}') as { sections?: { sounds?: { sounds: Record<string, { files?: unknown }> } } }; expect(voice.sections?.sounds?.sounds.cat_meow_kuschel?.files).toBeUndefined();
    const clip = (object: string) => clipShape.check({ clips: { x_a: { name: 'A', target: { kind: 'object', object, when: { on: 'always' } }, tracks: [] } }, names: {} }); expect(() => clip('thing:cat')).toThrow('bleiben'); expect(() => clip('thing:keepsake')).toThrow('bleiben'); expect(() => clip('thing:chest')).not.toThrow();
  });
  it('Skripte finden sie nicht: weder als nächstes Ding noch über Art oder Kennung', () => {
    const w = new World(spec('hub', 7)); w.addPlayer(setupFor()); const kept = w.state.interactables.filter((i) => i.kind === 'cat' || i.kind === 'keepsake'), s = { id: 'x_s', places: [] } as unknown as Script; expect(kept.length).toBeGreaterThanOrEqual(3);
    for (const k of kept) { w.players[0]!.x = k.x; w.players[0]!.z = k.z; for (const ref of ['near_thing', `thing:${k.kind}@${k.x},${k.z}`, `t:${k.id}`]) for (const r of resolve(w, s, {}, `a:${w.players[0]!.id}`, ref)) expect(kept).not.toContain(thingOf(w, r)); }
  });
  it('Abläufe, die „das nächste Ding“ und das Schild selbst entfernen, lassen sie stehen und räumen nur Übriges weg', () => {
    const pack = new Pack<SimHost>({ registry }, [scripts as unknown as Applier<object, SimHost>], (e) => { throw e; }), sign = new World(spec('hub', 7)).state.interactables.find((i) => i.kind === 'keepsake')!, node = (id: string, type: string, values: Record<string, string | number>) => ({ id, type, x: 0, y: 0, values });
    const script = checkScript({ id: 'x_weg', name: 'Weg', scope: { region: 'hub' }, places: [], nodes: [node('a', 'timer', { after: 0.1 }), node('b', 'remove', { who: 'near_thing' }), node('c', 'remove', { who: `thing:keepsake@${sign.x},${sign.z}` }), node('d', 'remove', { who: `thing:cat@${sign.x},${sign.z}` })], wires: [{ a: 'a', ap: 'out', b: 'b', bp: 'in' }, { a: 'b', ap: 'out', b: 'c', bp: 'in' }, { a: 'c', ap: 'out', b: 'd', bp: 'in' }] });
    pack.set('scripts', { scripts: [script] }); const w = new World(spec('hub', 7)); pack.enter(w); const p = w.addPlayer(setupFor()), kept = () => w.state.interactables.filter((i) => i.kind === 'keepsake' || i.kind === 'cat').length, all = w.state.interactables.length, before = kept(); p.x = sign.x; p.z = sign.z;
    for (let i = 0; i < 60; i++) { w.step(); w.drain(); } expect(kept()).toBe(before); expect(w.state.interactables.length).toBeLessThan(all); pack.enter(null); pack.set('scripts', { scripts: [] });
  });
});
describe('Neue Abschnitte anderer Pakete', () => {
  it('gelten ohne Anmeldung: jede Form und jede Regel im Ordner ist dabei', () => {
    const files = Object.keys(import.meta.glob('../src/pack/sim/*.ts')).map((p) => /([\w-]+)\.ts$/.exec(p)![1]).sort(); expect([...simAppliers.keys()].sort()).toEqual(files); for (const id of files) expect(shapes.has(id!), id).toBe(true); const views = Object.keys(import.meta.glob('../src/pack/view/*.ts')).map((p) => /([\w-]+)\.ts$/.exec(p)![1]!); for (const id of views) expect(shapes.has(id), id).toBe(true);
  });
  it('und leer eingereicht ändert keiner etwas', () => { for (const [id, s] of shapes) expect(s.count(s.empty()), id).toBe(0); expect(errors(Object.fromEntries([...shapes].map(([id, s]) => [id, s.empty()])))).toMatch(/keine Änderungen/); });
});
