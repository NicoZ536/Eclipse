/** Der Vorrat an Requisiten (app/propStore.ts) gilt nur für den Bau, aus dem er stammt: Ändert sich irgendetwas, woraus der Helfer Netze macht, muss seine Startdatei anders heißen. Geprüft am fertigen Bau. */
import { readFileSync } from 'node:fs';
import { build, type Plugin, type Rolldown } from 'vite';
import { beforeAll, expect, it } from 'vitest';
import { standOf } from '../src/app/propStore';
import { sectionsLate, stagesFixed, withoutRules, withoutTales, withoutTalks, workerLayers, workerPlain } from '../tools/bau';

/** Ändert beim Bauen eine Quelle, ohne sie anzufassen */ interface Change { file: RegExp; from: string; to: string }
const altered = (c: Change | null, hit: { n: number }): Plugin => ({ name: 'geaendert', enforce: 'pre', load(id) { if (!c || !c.file.test(id)) return null; hit.n++; if (/\.bin(\?|$)/.test(id)) { const b = Buffer.concat([readFileSync(id.split('?')[0]!), Buffer.from([1])]); return `export default import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name: 'geaendert.bin', source: b })}`; } const code = readFileSync(id.split('?')[0]!, 'utf8'); if (!code.includes(c.from)) throw new Error(`${id}: ${c.from} fehlt`); return code.replace(c.from, c.to); } });
async function stand(c: Change | null): Promise<string> {
  const hit = { n: 0 }, made = (await build({ configFile: false, base: './', logLevel: 'silent', publicDir: false, build: { target: 'es2022', write: false, rolldownOptions: { input: 'src/app/props.ts', preserveEntrySignatures: 'strict' } }, worker: { format: 'es', rolldownOptions: { output: { codeSplitting: { groups: workerLayers } } }, plugins: () => [altered(c, hit), stagesFixed(), withoutTalks(), workerPlain(), withoutTales(), withoutRules(), sectionsLate()] } })) as Rolldown.RolldownOutput;
  if (c) expect(hit.n, `${c.file} wird im Helfer gelesen`).toBeGreaterThan(0); const names = [...made.output.map((o) => o.fileName)].filter((f) => /props\.worker-/.test(f)); expect(names).toHaveLength(1); const s = standOf(`http://x/${names[0]}`); expect(s).toHaveLength(8); return s;
}
let base = ''; beforeAll(async () => { base = await stand(null); }, 120_000);
it('gleicher Inhalt, gleicher Stand', async () => { expect(await stand(null)).toBe(base); }, 120_000);
it.each<[string, Change]>([
  ['eine Modelldatei', { file: /imported\/data\/barrel_0\.bin/, from: '', to: '' }],
  ['ein nachgeladener Bauplan', { file: /props\/sea\.ts$/, from: "c: '#eadcc4'", to: "c: '#eadcc5'" }],
  ['eine Farbwelt', { file: /environment\/theme\.ts$/, from: "warm: '#ffb45a'", to: "warm: '#ffb45b'" }],
  ['die Stufenbildung', { file: /geo\/stages\.ts$/, from: 'near: midPx / mid', to: 'near: midPx / mid + 1e-3' }],
  ['die Umrisse', { file: /gen\/data\/outlines\.ts$|\/data\/outlines\.ts$/, from: 'export const', to: 'globalThis.__umriss = 1;\nexport const' }],
])('ändert sich %s, gilt der alte Vorrat nicht mehr', async (_name, c) => { expect(await stand(c)).not.toBe(base); }, 120_000);
