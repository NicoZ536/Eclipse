/**
 * Fingerabdruck aller Figurennetze (Spielansicht, fern, Schattenvorlage, Nahstufe): Bleibt er gleich, hat ein Umbau am Modellbau nichts verändert.
 *   node tools/modelle/fingerabdruck.mjs [kennung …]
 */
import { createHash } from 'node:crypto';
import { withTools } from './start.mjs';
const only = process.argv.slice(2);
await withTools(async (load) => {
  await (await load('posen.ts')).loadFigures(); const { MODELS, HERO_MODELS } = await load('/../../src/render/figures/models/index.ts').catch(() => ({})), figures = await load('/../../src/render/figures/index.ts'), { buildClose, closeReady } = await load('/../../src/render/figures/nearby.ts'), { finishSteps } = await load('/../../src/render/figures/core/tables.ts');
  const ids = only.length ? only : Object.keys(MODELS ?? (await load('/../../src/render/figures/packs.ts')).MODELS).sort(), all = createHash('sha256'), print = (g) => { const h = createHash('sha256'); if (!g) return '-'; for (const [n, a] of Object.entries(g.attributes)) h.update(n).update(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)); if (g.index) h.update(new Uint8Array(g.index.array.buffer, g.index.array.byteOffset, g.index.array.byteLength)); return h.digest('hex').slice(0, 10); };
  for (const id of ids) {
    const m = finishSteps(figures.figureModelSteps(id, null, 0.5)); let close = '-';
    // Die Nahstufe wird nachgeladen: warten, bis sie da oder gescheitert ist, sonst schwankt die Gesamtzahl.
    if (m.finer) { m.finer(true); for (let i = 0; i < 2000 && !closeReady(m); i++) { buildClose(1e9); await new Promise((ok) => setTimeout(ok, 5)); } close = print(m.close); }
    const line = [m.geometry, m.far, m.solid].map(print).join(' ') + ` ${close}`; all.update(id + line); if (only.length || process.env.ALLE) console.log(id, line);
  }
  console.log(`${ids.length} Figuren: ${all.digest('hex').slice(0, 24)}`);
});
process.exit(0);
