// node e2e/zz_quest.mjs <ordner> auftrag:schauplatz:ziel[,…]
import { chromium } from '@playwright/test'; import { createServer } from 'vite';
const [dir, list] = process.argv.slice(2);
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
await page.evaluate(() => { const app = window.__app, r = app.render; app.updateSettings((s) => { s.quality = 'medium'; }); r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize(); app.createCharacter('Test', 'guardian'); });
for (const s of list.split(',')) {
  const [id, site, n, seed] = s.split(':');
  await page.evaluate(async ([id, site, seed]) => { const { questText } = await import('/src/data/chapters/index.ts'), t = questText(id), app = window.__app; app.specOf = undefined; const P = Object.getPrototypeOf(app).questOf; app.questOf = () => ({ id, kind: t.kind, step: 'free', stage: 0, level: 6, site, ...(t.foe ? { foe: t.foe } : {}) }); delete app.specOf; const { siteOf } = await import('/src/sim/world/gen/sites.ts'), r = siteOf(site).region; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.startExpedition(r, 'wanderer'); }, [id, site, seed]);
  await page.waitForFunction((id) => window.__app.session?.state?.run?.quest?.id === id && window.__app.screen === 'game', id, { timeout: 90000 }); await page.waitForTimeout(2500);
  await page.evaluate((n) => { const w = window.__app.session.world, q = w.state.run.quest, p = w.players[0]; for (const o of w.heroes) o.stats.maxHp = o.hp = 1e6; const m = n === 'npc' ? w.state.interactables.find((i) => i.kind === 'npc') : n === 'start' ? null : n === 'boss' ? w.map.arena : q.marks[+n]; if (m) { const s = w.freeSpot(m.x + 2.5, m.z + 3, 0.6); for (const o of w.heroes) { o.x = o.px = s.x; o.z = o.pz = s.z; } } w.state.actors.filter((a) => a.team === 'foes').forEach((a) => { a.hp = 0; }); }, n ?? '0');
  await page.waitForTimeout(2500); await page.addStyleTag({ content: '.toasts,.dialog,.toast{display:none!important}' }); await page.screenshot({ path: `${dir}/${id}_${site}_${n}.png` }); console.log(id, site, n);
}
await browser.close(); await server.close(); process.exit(0);
