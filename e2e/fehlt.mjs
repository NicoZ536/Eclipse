/** Entwicklerwerkzeug: Welche von Hand gesetzten Dinge (orte_kit) stehen auf der fertigen Karte nicht oder woanders? node e2e/fehlt.mjs ash_sled,ash_links [--seed 1] */
import { createServer } from 'vite';
const a = process.argv.slice(2), i = a.indexOf('--seed'), seed = i < 0 ? 1 : +a[i + 1]; process.env.VITE_ETAPPEN ??= 'alle';
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
await server.ssrLoadModule('/src/sim/content.ts'); const load = (p) => server.ssrLoadModule(p), { generateLevel } = await load('/src/sim/world/generator.ts'), { questText } = await load('/src/data/chapters/index.ts'), { siteOf } = await load('/src/sim/world/gen/sites.ts'), { MapCanvas } = await load('/src/sim/world/gen/canvas.ts');
const { skipped } = await load('/src/sim/world/gen/regions/orte_kit.ts'); const real = MapCanvas.prototype.prop; let want = []; MapCanvas.prototype.prop = function (kind, x, z, o = {}) { const p = real.call(this, kind, x, z, o); if (o.onLane) want.push({ kind, x, z, set: !!p, as: p?.kind }); return p; };
for (const id of a[0].split(',')) {
  const t = questText(id), site = siteOf(`q_${id}`); want = []; skipped.log = []; const m = generateLevel({ regionId: site.region, seed, difficulty: 'wanderer', quest: { id, kind: t.kind, step: 'free', stage: 0, level: 1, site: site.id } }), out = {};
  for (const w of want) { const r = m.rooms.reduce((p, q) => (Math.hypot(q.x - w.x, q.z - w.z) < Math.hypot(p.x - w.x, p.z - w.z) ? q : p)), hit = m.props.filter((p) => p.kind === (w.as ?? w.kind)).reduce((d, p) => Math.min(d, Math.hypot(p.x - w.x, p.z - w.z)), 99), dx = w.x - r.x, dz = w.z - r.z; if (!w.set) (out[r.name] ??= []).push(`${w.kind}(${((dx - dz) * 0.7071).toFixed(1)},${((dx + dz) * 0.7071).toFixed(1)}) KEIN PLATZ`); else if (hit > 1) (out[r.name] ??= []).push(`${w.as}(${((dx - dz) * 0.7071).toFixed(1)},${((dx + dz) * 0.7071).toFixed(1)}) ${hit > 5 ? 'WEG' : `+${hit.toFixed(1)} m`}`); }
  for (const w of skipped.log) { const r = m.rooms.reduce((p, q) => (Math.hypot(q.x - w.x, q.z - w.z) < Math.hypot(p.x - w.x, p.z - w.z) ? q : p)), dx = w.x - r.x, dz = w.z - r.z; (out[r.name] ??= []).push(`${w.kind}(${((dx - dz) * 0.7071).toFixed(1)},${((dx + dz) * 0.7071).toFixed(1)}) AM WEG`); }
  console.log(`== ${id}: ${want.length} gesetzt, ${m.props.length} auf der Karte`); for (const [k, l] of Object.entries(out)) console.log(`  ${k}: ${l.join(' · ')}`);
}
await server.close();
