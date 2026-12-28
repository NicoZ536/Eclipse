/**
 * Entwicklerwerkzeug: Bildstation für den Kartenbau. Der Browser bleibt offen, je Anfrage wird die Karte frisch gebaut (auch nach Änderungen am Quelltext) und eingesetzt; nur die nötigen Bilder werden gezeichnet.
 * Start: node e2e/station.mjs [--port 5199] [--quality high]   ·   Bild: curl -s -d '{"out":"/tmp/b","quest":"cit_gate","rooms":"S,A,S-A","size":"852x393"}' localhost:5199
 * Weitere Felder: seed, zoom, way (true = auch jede Wegmitte), region (freie Karte statt Auftrag), at "x,z;x,z" (feste Stellen). Antwort: je Bild Name, Zeichenaufrufe und Dreiecke.
 */
import { createServer as http } from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const load = (p) => server.ssrLoadModule(p); let stale = false; server.watcher.on('change', () => (stale = true)); server.watcher.on('add', () => (stale = true)); /* alles neu lesen: Anmeldungen (Ereignisse, Abläufe) vertragen kein halbes Neuladen */ const fresh = async () => { if (stale) { stale = false; server.moduleGraph.invalidateAll(); await load('/src/sim/content.ts'); } }; await load('/src/sim/content.ts'); await load('/src/sim/world/generator.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
let page;
async function open() {
  page = await browser.newPage({ viewport: { width: 852, height: 393 } }); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let kept = null; window.__halt = false; window.requestAnimationFrame = (f) => (window.__halt ? ((kept = f), 0) : raf(f)); window.__go = () => { window.__halt = false; const f = kept; kept = null; if (f) raf(f); }; let s = 4711; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 200000 });
  await page.evaluate(async (q) => {
    const app = window.__app; app.createCharacter('Test', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1; app.render.resize();
    app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
    const [{ charts }, { chart }, { setMaker }] = await Promise.all([import('/src/app/charts.ts'), import('/src/app/chart.ts'), import('/src/sim/world/maker.ts')]);
    await import('/src/sim/world/generator.ts'); setMaker(() => window.__map); charts.has = () => true; charts.plan = () => {}; charts.want = () => {}; charts.take = (spec) => (window.__map ? chart(spec) : null); charts.seed = () => window.__seed; app.scout = () => {};
  }, opt('quality', 'high'));
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
}
await open(); let shown = '';
async function shoot(o) {
  await fresh();
  const t0 = Date.now(), [width, height] = (o.size ?? '852x393').split('x').map(Number), { questText } = await load('/src/data/chapters/index.ts'), { siteOf } = await load('/src/sim/world/gen/sites.ts'), { generateLevel } = await load('/src/sim/world/generator.ts'), { huntQuest } = await load('/src/data/hunts/quests.ts').catch(() => ({}));
  const id = o.quest ?? o.region, t = o.quest ? questText(id) ?? huntQuest?.(id) : null, site = t?.sites[0], region = o.region ?? siteOf(site).region, seed = o.seed ?? 7, quest = t ? { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) } : null;
  const spec = await page.evaluate(([r, s, q]) => { const app = window.__app; window.__seed = s; app.questOf = () => q; return app.specOf(r, 'wanderer', s, q); }, [region, seed, quest]);
  const m = generateLevel(spec), raw = JSON.stringify({ ...m, solid: [...m.solid], fill: [...m.fill], ground: [...m.ground] }), key = raw;
  await page.setViewportSize({ width, height });
  if (key !== shown) {
    await page.evaluate(([raw, r]) => { const m = JSON.parse(raw); for (const k of ['solid', 'fill', 'ground']) m[k] = Uint8Array.from(m[k]); window.__map = m; window.__old = window.__app.session?.world; window.__go(); window.__app.startExpedition(r, 'wanderer'); }, [raw, region]);
    await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.screen === 'game' && !window.__app.loader.busy, null, { timeout: 120000 });
    await page.evaluate(() => { window.__halt = true; const w = window.__app.session.world; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; for (const g of w.state.gates) g.closed = false; }); shown = key;
  }
  const layout = t ? siteOf(site).layout : null, keys = layout ? Object.keys(layout.nodes) : m.rooms.map((_, i) => String(i)), want = o.rooms?.split(','), spots = [];
  if (o.at) o.at.split(';').forEach((s) => { const [x, z] = s.split(',').map(Number); spots.push({ key: s, name: 'Stelle', x, z }); });
  else { m.rooms.forEach((r, i) => spots.push({ key: keys[i] ?? String(i), name: r.name, x: r.x, z: r.z + 1 })); if (layout) for (const s of layout.links.split(' ')) { const p = m.rooms[keys.indexOf(s[0])], q = m.rooms[keys.indexOf(s[2])], d = Math.hypot(q.x - p.x, q.z - p.z), k = (p.r + (d - p.r - q.r) / 2) / d; spots.push({ key: s[0] + '-' + s[2], name: 'Weg', way: true, x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k }); } }
  mkdirSync(o.out, { recursive: true }); const lines = [];
  for (const s of spots.filter((s) => (o.at ? true : want ? want.includes(s.key) : !s.way || o.way))) {
    const r = await page.evaluate(([s, zoom, steps]) => {
      const app = window.__app, w = app.session.world, R = app.render; R.rig.zoom = zoom; for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id);
      for (const p of w.heroes) { const q = w.freeSpot(s.x, s.z, 0.5) ?? s; p.stats.maxHp = p.hp = 1e6; p.x = p.px = q.x; p.z = p.pz = q.z; } for (const e of w.state.actors) if (!w.heroes.includes(e) && e.team !== 'foes') { const q = w.freeSpot(s.x + 1.8, s.z, 0.5) ?? s; e.x = e.px = q.x; e.z = e.pz = q.z; }
      const h = w.players[0]; R.rig.snap(h.x, h.z); for (let i = 0; i < steps; i++) app.frame(i < steps - 1 ? 0.1 : 0.016); const p = window.__renderPerf, c = R.gl.domElement; return { jpg: c.toDataURL('image/jpeg', 0.9).split(',')[1], perf: p ? [p.drawCalls, p.triangles] : [0, 0] };
    }, [s, o.zoom ?? 1, o.steps ?? 4]);
    writeFileSync(`${o.out}/${id}.${s.key}.jpg`, Buffer.from(r.jpg, 'base64')); lines.push(`${id} ${s.key} ${s.name}: ${r.perf[0]} Aufrufe, ${r.perf[1]} Dreiecke`);
  }
  lines.push(`${((Date.now() - t0) / 1000).toFixed(1)} s${errors.length ? ' FEHLER ' + errors.splice(0).join(' | ') : ''}`); return lines.join('\n') + '\n';
}
let line = Promise.resolve();
http((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { if (q.url === '/neu') { line = line.then(async () => { await page.close(); shown = ''; await open(); s.end('neu geladen\n'); }); return; } line = line.then(async () => { try { s.end(await shoot(JSON.parse(b))); } catch (e) { shown = ''; s.end(`FEHLER ${e.stack}\n`); } }); }); }).listen(+opt('port', '5199'), '127.0.0.1', () => console.log('bereit'));
