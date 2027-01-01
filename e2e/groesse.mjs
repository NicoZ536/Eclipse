/**
 * Fenster klein und groß, mitten im Spiel: im Kampf, mit offenem Fenster, im Gespräch. Dazu alle Hilfen zugleich: Schrift 1,3, weniger Bewegung, hoher Kontrast, Ton aus.
 * Nach jedem Wechsel: Leinwand so groß wie das Bild, nichts liegt außerhalb, verdeckt oder übereinander, die Welt läuft weiter, keine Fehler. Bilder zum Ansehen.
 * node e2e/groesse.mjs <ordner> [--finger]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { inspect } from '../src/ui/dev/checks.mjs';
const a = process.argv.slice(2), dir = a[0], touch = a.includes('--finger'), finds = []; mkdirSync(dir, { recursive: true });
const SIZES = touch ? [[852, 393], [852, 283], [667, 375], [932, 430], [1180, 820], [852, 393]] : [[1600, 900], [800, 600], [1024, 500], [2200, 1000], [600, 800], [1600, 900]];
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: SIZES[0][0], height: SIZES[0][1] }, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
page.on('pageerror', (e) => finds.push(`Seitenfehler: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) finds.push(`Konsole: ${m.text().slice(0, 200)}`); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
await page.evaluate(() => { const app = window.__app; app.createCharacter('Wilhelmine', 'arcanist'); app.updateSettings((s) => { s.quality = 'low'; s.uiScale = 1.3; s.reducedMotion = true; s.highContrast = true; s.muted = true; }); app.character.level = 30; app.profile.story.flags.prolog_done = 1; app.startExpedition('woods', 'wanderer'); });
await page.waitForFunction(() => window.__app.session?.world && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90000 }); await page.waitForTimeout(2500);
await page.evaluate(() => { const w = window.__app.session.world, me = w.players[0], step = w.step.bind(w); w.step = (dt) => { w.status(me, 'invulnerable', 5); step(dt); }; w.spawnEnemy('fallen_guardian', me.x + 3, me.z, { level: 5 }); w.state.run.bossId = w.state.actors.at(-1).id; for (let k = 0; k < 4; k++) w.spawnEnemy('lost', me.x - 3, me.z + k, { level: 1 }); for (const e of w.state.actors) if (e.team === 'foes') e.mem.alert = true; me.ult = 100; });
const WAYS = { kampf: async () => {}, gepaeck: () => page.evaluate(() => window.__app.emit('panel', 'inventory')), pause: () => page.keyboard.press('Escape'), segen: () => page.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), w = window.__app.session.world; offerBoons(w, w.players[0].id, { title: 'Lohn des Kampfes' }); }) };
for (const [way, open] of Object.entries(WAYS)) {
  await open(); await page.waitForTimeout(900);
  for (const [k, [width, height]] of SIZES.entries()) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(1100); const name = `${way}-${k}-${width}x${height}`;
    const r = await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map((x) => x.getBoundingClientRect()).sort((p, q) => q.width * q.height - p.width * p.height)[0]; return { c: [c.width, c.height], w: [innerWidth, innerHeight], x: document.documentElement.scrollWidth > innerWidth }; });
    if (Math.abs(r.c[0] - r.w[0]) > 1 || Math.abs(r.c[1] - r.w[1]) > 1) finds.push(`${name}: Leinwand ${r.c} statt ${r.w}`); if (r.x) finds.push(`${name}: Seite lässt sich zur Seite rollen`);
    for (const [kind, l] of await inspect(page, true)) for (const x of l) finds.push(`${name}: ${kind} ${x}`); await page.screenshot({ path: `${dir}/${name}.png` });
  }
  const t = await page.evaluate(() => window.__app.session.state.time); if (way === 'kampf') { await page.waitForTimeout(600); if (await page.evaluate(() => window.__app.session.state.time) <= t) finds.push('Welt steht nach dem Wechsel'); }
  if (way !== 'kampf') for (let i = 0; i < 4 && await page.locator('.window,.dialog-veil').count(); i++) { const gift = page.locator('.dialog-veil .gift'); if (await gift.count()) { await page.waitForTimeout(700); await gift.first().click({ timeout: 3000 }).catch(() => {}); } else await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
}
for (const f of new Set(finds)) console.log('!', f); console.log(`${new Set(finds).size} Funde`); await browser.close(); await server.close(); process.exit(finds.length ? 1 : 0);
