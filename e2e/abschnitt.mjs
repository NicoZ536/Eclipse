/**
 * Entwicklerwerkzeug: Bilder aus den Räumen eines Auftrags, ohne Kämpfe und Anzeige. Je Raum eines, dazu mit --fern der Blick von weit oben.
 * node e2e/abschnitt.mjs <ordner> cit_gate,cit_diary [--rooms 0,2,5] [--size 960x640] [--zoom 1.4] [--fern] [--ui] [--quality medium] [--at dx,dz]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '960x640').split('x').map(Number), [dx, dz] = opt('at', '0,1').split(',').map(Number);
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
await Promise.all(a[1].split(',').map(async (id) => {
  const t = questText(id), site = t.sites[0], page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
  await page.evaluate(([region, quest, q]) => { const app = window.__app; app.createCharacter('Test', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1; app.render.resize(); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('quality', 'medium')]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game', null, { timeout: 90000 }); if (!a.includes('--ui')) await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const n = await page.evaluate(() => { const w = window.__app.session.world; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; return w.map.rooms.length; });
  for (const k of opt('rooms', '') ? opt('rooms', '').split(',').map(Number).filter((k) => k < n) : Array.from({ length: n }, (_, i) => i)) {
    const name = await page.evaluate(([k, zoom, dx, dz]) => { const app = window.__app, w = app.session.world, r = w.map.rooms[k]; app.render.rig.zoom = zoom; for (const p of w.heroes) { const s = w.freeSpot(r.x + dx, r.z + dz, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } return r.name; }, [k, +opt('zoom', '1.4'), dx, dz]);
    await page.waitForTimeout(+opt('wait', '2') * 1000); const perf = await page.evaluate(() => { const p = window.__renderPerf; return p ? `${p.drawCalls ?? p.calls} Aufrufe, ${p.triangles ?? p.tris} Dreiecke` : ''; }); console.log(id, k, name, perf); await page.screenshot({ path: `${a[0]}/${id}-${k}.png` });
  }
  if (a.includes('--fern')) { await page.evaluate(() => { const app = window.__app, m = app.session.world.map; app.render.rig.zoom = 4; }); await page.waitForTimeout(3000); await page.screenshot({ path: `${a[0]}/${id}-fern.png` }); }
  await page.close();
}));
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
