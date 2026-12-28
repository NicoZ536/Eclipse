/**
 * Objekte dort, wo sie wirklich stehen: echte Spielansicht (iPhone quer) neben den genannten Objekten, dazu Zeichenaufrufe und Dreiecke.
 * Die Karte hat einen festen Startwert, zwei Stände lassen sich also vergleichen.
 * node tools/modelle/szene.mjs <gebiet> <ordner> [art[/spielart],…]   (ohne Arten: nur zählen, welche neuen Objekte auf der Karte stehen)
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
const [region, out, list = ''] = process.argv.slice(2), root = new URL('../..', import.meta.url).pathname.replace(/\/$/, ''); mkdirSync(out, { recursive: true });
const { createServer } = await import('vite'); const { chromium } = await import('../../e2e/browser.mjs');
const server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => console.log('FEHLER', e.message));
await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app && window.__app.screen === 'title', null, { timeout: 200000 });
await page.evaluate((r) => { const a = window.__app, q = a.render; a.updateSettings((s) => { s.quality = 'high'; }); q.gov.frame = () => 'none'; a.createCharacter('Test', 'guardian'); a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; window.__old = a.session?.world; a.startExpedition(r, 'wanderer'); }, region);
await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.screen === 'game' && window.__app.session.world.state.time > 1.5, null, { timeout: 200000 });
await page.addStyleTag({ content: '#ui { display: none !important; }' });
const NEW = new Set(readdirSync(`${root}/tools/modelle/angaben`).map((f) => JSON.parse(readFileSync(`${root}/tools/modelle/angaben/${f}`, 'utf8'))).filter((a) => a.kind === 'prop').map((a) => a.id)); console.log('auf der Karte:', await page.evaluate((n) => { const c = {}; for (const p of window.__app.session.world.map.props) { const k = p.kind + '/' + p.variant; if (n.includes(k) || n.includes(p.kind)) c[k] = (c[k] ?? 0) + 1; } return JSON.stringify(c) + ' von ' + window.__app.session.world.map.props.length; }, [...NEW]));
for (const what of list.split(',').filter(Boolean)) {
  const at = await page.evaluate((what) => { const [kind, v] = what.split('/'), w = window.__app.session.world, me = w.players[0]; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; me.stats.maxHp = me.hp = 1e6;
    const p = w.map.props.filter((p) => p.kind === kind && (v === undefined || p.variant === +v)); const good = p.map((q) => ({ q, s: w.freeSpot(q.x + 1.6, q.z + 1.6, 0.5) })).filter((c) => c.s && Math.hypot(c.s.x - c.q.x, c.s.z - c.q.z) < 4)[0]; if (!good) return p.length + ' da, kein Platz'; for (const a of w.state.actors) if (a !== me) { a.x = a.px = good.s.x + 1; a.z = a.pz = good.s.z; } me.x = me.px = good.s.x; me.z = me.pz = good.s.z; return p.length + ' da, ' + [good.q.x, good.q.z].map((n) => n.toFixed(1)); }, what);
  await page.waitForTimeout(3500); await page.screenshot({ path: `${out}/${what.replace('/', '_')}.png` }); const f = await page.evaluate(() => { const p = window.__renderPerf; return p && `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke`; }); console.log(what, at, '|', f);
}
await browser.close(); await server.close(); process.exit(0);
