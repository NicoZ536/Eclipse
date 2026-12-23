/**
 * Entwicklerwerkzeug: Bilder vom Ende der Geschichte. node e2e/ende.mjs <ordner> hof|hof-vorher|sieg [--size 1280x720] [--at x,z (Versatz zum Feuer)] [--quality medium] [--wait 4]
 * `hof` zeigt die Zuflucht nach dem Sieg über das Herz der Eclipse, `sieg` die Arena vor und nach dem Fall.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '1280x720').split('x').map(Number), what = a[1], wait = +opt('wait', '4') * 1000;
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } }), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.push(m.text().slice(0, 400)); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
await page.evaluate(([what, quality]) => {
  const app = window.__app; app.updateSettings((s) => { s.quality = quality; }); app.createCharacter('Test', 'guardian'); const st = app.profile.story; st.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; st.flags.prolog_done = true;
  for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', ...(what === 'hof' ? ['eclipse_heart'] : [])]) { st.bosses[b] = 'wanderer'; st.flags[`boss_${b}`] = true; } for (const k of Object.keys(app.profile.hub.buildings)) app.profile.hub.buildings[k] = 2;
  if (what === 'sieg') { app.questOf = () => ({ id: 'cit_heart', kind: 'boss', step: 'boss', stage: 5, level: 1, site: 'z_herz_1' }); app.startExpedition('citadel', 'wanderer'); } else app.enterHub();
}, [what, opt('quality', 'medium')]);
await page.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.world, null, { timeout: 90000 });
const shoot = async (name) => { await page.screenshot({ path: `${a[0]}/${name}.png` }); };
if (what === 'sieg') {
  await page.evaluate(() => { const w = window.__app.session.world, b = w.map.arena; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; for (const p of w.heroes) { const s = w.freeSpot(b.x - b.r + 1.5, b.z + 3, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } }); await page.waitForTimeout(wait); await shoot('sieg-vorher');
  await page.evaluate(() => { const w = window.__app.session.world; w.state.run.bossDown = true; w.mem.bossDown = true; }); await page.waitForTimeout(wait * 6); await shoot('sieg-nachher');
} else {
  const at = opt('at', ''); if (at) await page.evaluate(([x, z]) => { const w = window.__app.session.world, f = w.map.rooms[0]; for (const p of w.heroes) { const s = w.freeSpot(f.x + x, f.z + z, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } }, at.split(',').map(Number));
  await page.waitForTimeout(wait); await shoot(`${what}${at ? '_' + at.replace(',', '_') : ''}_${width}`);
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
