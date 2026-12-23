/**
 * Entwicklerwerkzeug: Bilder der Zielorte eines Auftrags im echten Spiel, je Schauplatz und Ziel eines.
 * node e2e/auftrag.mjs <ordner> ash_sled,ash_links [--mark 0] [--sites a_haus] [--size 1280x720] [--used (Ziel schon benutzt)] [--cls guardian]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '1280x720').split('x').map(Number), only = opt('mark', ''), used = a.includes('--used');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
for (const id of a[1].split(',')) for (const site of opt('sites', questText(id).sites.join(',')).split(',')) {
  const t = questText(id), page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
  await page.evaluate(([region, quest, cls]) => { const app = window.__app; app.createCharacter('Test', cls); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('cls', 'guardian')]);
  await page.waitForFunction(() => window.__app.session?.world?.state.run.quest && window.__app.screen === 'game', null, { timeout: 60000 });
  for (const n of only === '' ? [0, 1, 2] : only.split(',').map(Number)) {
    await page.evaluate(([n, used]) => {
      const w = window.__app.session.world, m = w.state.run.quest.marks[n]; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; // Bilder ohne Kämpfe
      for (const p of w.heroes) { const s = w.freeSpot(m.x + 0.6, m.z + 2.6, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } if (used) { const i = w.state.interactables.find((o) => o.kind === 'quest' && o.data.n === n); if (i) i.state = 2; }
    }, [n, used]);
    await page.waitForTimeout(+opt('wait', '3') * 1000); await page.screenshot({ path: `${a[0]}/${id}-${site}-${n}${used ? '-benutzt' : ''}.png` });
  }
  await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
