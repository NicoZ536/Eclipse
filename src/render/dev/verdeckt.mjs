/**
 * Rechnet aus, welche Flächen der Requisiten und Gegenstände von oben nie zu sehen sind, und schreibt die Liste nach src/render/props/maskData.ts.
 * Nach geänderten oder neuen Modellen erneut laufen lassen; ohne passenden Eintrag wird ein Modell einfach ganz gezeichnet. Dauer rund eine Viertelstunde.
 * node src/render/dev/verdeckt.mjs [--seeds 1,2,3] [--min 80 (so viele Dreiecke muss ein Eintrag sparen)]
 */
import { createServer } from 'vite'; import { writeFileSync } from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { cpus } from 'node:os'; import { fileURLToPath } from 'node:url';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
process.env.VITE_ETAPPEN = 'alle';
async function load() { const s = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', cacheDir: `node_modules/.vite-dev-${process.pid}-${workerData?.nr ?? 0}`, logLevel: 'error', optimizeDeps: { noDiscovery: true } }); return { s, get: (p) => s.ssrLoadModule(p) }; }
if (isMainThread) {
  const jobs = []; for (const region of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland', 'hub']) jobs.push(region); const all = new Map(), n = Math.min(4, cpus().length); let saved = 0;
  await Promise.all(Array.from({ length: n }, (_, nr) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { nr, seeds: take('seeds', '1,2,3,4').split(',').map(Number), min: +take('min', '80') } }); const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.postMessage(null); ok(); } }; w.on('message', (m) => { if (m.list) { for (const [k, v, cut] of m.list) if (!all.has(k)) { all.set(k, v); saved += cut; } console.log(m.region, m.list.length, 'von', m.of); } next(); }); w.on('error', no); })));
  writeFileSync('src/render/props/maskData.ts', `/** Erzeugt von src/render/dev/verdeckt.mjs, nicht von Hand ändern. Kennung des Netzes → sichtbare Dreiecke, sechs je Zeichen (geo/hidden.ts) */\nexport const MASKS: Readonly<Record<string, string>> = {\n${[...all].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([k, v]) => `  '${k}': '${v}',`).join('\n')}\n};\n`);
  console.log(all.size, 'Einträge,', saved, 'Dreiecke gespart'); process.exit(0);
} else {
  const { get } = await load(); await get('/src/sim/content.ts'); const { generateLevel } = await get('/src/sim/world/generator.ts'), { buildPropsOf } = await get('/src/render/environment/propsOf.ts'), props = await get('/src/render/props/index.ts'), { THEMES } = await get('/src/render/environment/theme.ts'), { EYES, SUNS, seenFaces, printOf, encode } = await get('/src/render/geo/hidden.ts'), masks = (await get('/src/render/props/maskData.ts')).MASKS;
  for (const k of Object.keys(masks)) delete masks[k]; const done = new Set();
  parentPort.on('message', (region) => {
    if (!region) process.exit(0); props.maskLog.on = true; props.maskLog.eyes.clear(); props.maskLog.suns.clear(); props.propCache.clear(); const none = { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 };
    for (const seed of workerData.seeds) for (const door of region === 'woods' && seed < 9 ? [undefined, 'mill', 'lodge', 'archive', 'belfry', 'bath', 'boathouse', 'chainforge', 'kiln'].slice(0, seed === workerData.seeds[0] ? 9 : 1) : [undefined]) try { buildPropsOf(generateLevel({ regionId: region, seed, difficulty: 'wanderer', buildings: none, ...(door ? { door: { id: door } } : {}) }), { tier: 'medium', shadows: true, detail: 0.75 }); } catch (e) { console.log(region, seed, door, e.message); }
    for (const [k, d] of Object.entries(props.ExtraDefs)) if (k.startsWith('q_') && region !== 'hub') for (let v = 0; v < d.n; v++) { const g = props.propGeometry(k, v, THEMES[region]); props.propSeen(g); props.propTwin(g); } // Auftragsdinge stehen nur auf Karten mit Auftrag
    const list = []; let of = 0; for (const [set, from] of [[props.maskLog.eyes, EYES], [props.maskLog.suns, SUNS]]) for (const g of set) { if (!g.index?.count) continue; const key = printOf(g); if (done.has(key)) continue; done.add(key); of++; const n = g.index.count / 3; if (n < workerData.min) continue; const seen = seenFaces(g, from); let k = 0; for (const v of seen) k += v; if (k && n - k >= workerData.min) list.push([key, encode(seen), n - k]); }
    parentPort.postMessage({ region, list, of });
  }); parentPort.postMessage({});
}
