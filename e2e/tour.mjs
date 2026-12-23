/**
 * Entwicklerwerkzeug: Rundgang durch eine Karte im echten Spielbild.
 * node e2e/tour.mjs <ordner> --region woods [--seed 7] [--rooms start,combat,elite,boss] [--size 852x393] [--dpr 2] [--quality high] [--level 0..3]
 * Setzt den Helden ohne Gegner in die Räume und legt je Raum ein Bild ab.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], region = opt('region', 'woods'); mkdirSync(dir, { recursive: true });
const [width, height] = opt('size', '852x393').split('x').map(Number), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '2') });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
await page.evaluate(([r, seed, q, level]) => {
  const app = window.__app; app.createCharacter('Rundgang', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown']; for (const b in app.profile.hub.buildings) app.profile.hub.buildings[b] = level;
  const rnd = Math.random; Math.random = () => (seed + 0.5) / 2 ** 31; r === 'hub' ? app.enterHub() : app.startExpedition(r, 'wanderer'); Math.random = rnd;
}, [region, +opt('seed', '7'), opt('quality', 'high'), +opt('level', '1')]);
await page.waitForFunction((r) => { const a = window.__app; return a.screen === 'game' && !a.curtain?.up && a.session?.state.spec.regionId === r; }, region, { timeout: 180000 }); // geladen wird in Etappen hinter dem Vorhang
const rooms = await page.evaluate(() => {
  const w = window.__app.session.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((x) => [x.id, true])); return w.map.rooms.map((x) => ({ id: x.id, type: x.type, name: x.name, x: x.x, z: x.z }));
});
await page.addStyleTag({ content: '#ui, .ui, .hud { visibility: hidden !important; }' });
const want = opt('rooms', 'start,combat,elite,camp,treasure,boss').split(','), seen = {}, list = rooms.filter((r) => want.includes(String(r.id)) || want.includes(r.type) && (seen[r.type] = (seen[r.type] ?? 0) + 1) <= +opt('per', '1'));
for (const r of list) {
  await page.evaluate((q) => { const w = window.__app.session.world, p = w.players[0]; for (const h of w.heroes) { const s = w.freeSpot(q.x + (h === p ? 0 : 1.5), q.z + 1.5, 0.5); h.x = h.px = s.x; h.z = h.pz = s.z; } }, r);
  await page.waitForTimeout(+opt('wait', '2.5') * 1000); const f = `${dir}/${region}_${r.id}_${r.type}.png`; await page.screenshot({ path: f }); console.log(f, r.name);
}
console.log('perf:', JSON.stringify(await page.evaluate(() => window.__renderPerf ?? null)), 'errors:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(0);
