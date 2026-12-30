/** Ausgabe eines eigenen Spiels: Das Programm steht für sich, enthält nichts von Eclipse, und das ZIP ist eines. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { dataFile, fileNameOf, manifestOf, pageOf, zip } from '../src/pack/shape/ausgabe';
import { blankInfo } from '../src/pack/shape/game';
import { buildOwn } from '../tools/editor/eigenes';

const ROOT = resolve(import.meta.dirname, '..');
describe('Ausgabe', () => {
  it('das Programm enthält weder Inhalte noch Programmteile von Eclipse, vom Editor oder vom Server', async () => {
    const { files, modules } = await buildOwn(ROOT, ['spiel.js']), code = files['spiel.js']!, from = modules['spiel.js']!.filter((m) => !m.startsWith('node_modules/three/'));
    expect(from.filter((m) => !/^src\/(pack\/(game|scripting|shape|view\/game)\/|core\/(math|exact|rng)\.ts$)/.test(m) && !['src/sim/registry.ts', 'src/sim/world/events/registry.ts'].includes(m))).toEqual([]);
    for (const w of ['Holzschild', 'Kuschel', 'Gizmo', 'andenken', 'Zuflucht', 'Valtheris', 'Eclipse', 'ECLIPSE', 'Wanderer', 'api/', 'WebSocket', 'XMLHttpRequest', 'password']) expect(code.includes(w), w).toBe(false);
    expect(code.length).toBeLessThan(1_300_000); console.log(`spiel.js: ${(code.length / 1000).toFixed(0)} kB, ${from.length} eigene Quelltexte`);
  });
  it('die Startseite lässt sich über Namen und Texte nicht unterwandern, Daten beenden kein Skript', () => {
    const i = { ...blankInfo(), name: '</title><script>alert(1)</script>', about: '" onload="x' }, page = pageOf(i, 'de', ['daten.js']); expect(page).not.toContain('<script>alert'); expect(page).not.toContain('" onload'); expect(dataFile({ a: '</script><b>' })).not.toContain('</script'); expect(JSON.parse(manifestOf(i, 'symbol.png')).icons[0].type).toBe('image/png'); expect(fileNameOf('Käfer & Türme!')).toBe('kaefer-tuerme'); expect(fileNameOf('日本')).toBe('spiel');
  });
  it('das ZIP lesen gewöhnliche Programme, verdichtet und unverdichtet', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'zip-')), big = new TextEncoder().encode('Münze '.repeat(4000)), files = [{ name: 'index.html', data: new TextEncoder().encode('<p>hallo') }, { name: 'dateien/größe.txt', data: big }], z = await zip(files, async (b) => new Uint8Array(deflateRawSync(b)));
    try { writeFileSync(join(dir, 'a.zip'), z); expect(z.length).toBeLessThan(big.length / 4); const out = execFileSync('python3', ['-I', '-c', 'import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None\nprint([(i.filename,i.file_size,i.compress_type) for i in z.infolist()])', join(dir, 'a.zip')]).toString(); expect(out).toContain("('index.html', 8, 0)"); expect(out).toContain(`('dateien/größe.txt', ${big.length}, 8)`); expect(readFileSync(join(dir, 'a.zip')).subarray(0, 2).toString()).toBe('PK'); } finally { rmSync(dir, { recursive: true }); }
  });
});
