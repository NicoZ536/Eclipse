/**
 * Entwicklerwerkzeug: Screenshots und Zustandsabfragen im echten Browser.
 * node e2e/shot.mjs <ziel.png> [--size 1280x720] [--touch] [--region woods] [--cls guardian] [--wait 3] [--quality low|medium|high] [--dpr 3] [--no-ui] [--midboss raven_hunter [--turn]] [--eval "js"] [--keys KeyW,Mouse0]
 * --quality hält Stufe und Auflösung fest; ohne Grafikkarte regelt das Spiel sie sonst stark herunter.
 * Startet Vite selbst. window.__app ist im Dev-Modus verfügbar.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '1280x720').split('x').map(Number), touch = a.includes('--touch');
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: touch, isMobile: touch });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const mid = opt('midboss', '');
await page.goto(mid ? `${url}?debug&midboss=${mid}&cls=${opt('cls', 'guardian')}${a.includes('--turn') ? '&turn' : ''}` : url); await page.waitForFunction(() => window.__app && (window.__app.screen === 'title' || location.search.includes('midboss=')), null, { timeout: 30000 });
const quality = opt('quality', ''); if (quality) await page.evaluate((q) => { const app = window.__app, r = app.render; app.updateSettings((s) => { s.quality = q; }); r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize(); }, quality);
if (a.includes('--no-ui')) await page.addStyleTag({ content: '#ui { display: none !important; }' });
const region = opt('region', '');
if (region) await page.evaluate(([r, c]) => { const app = window.__app; app.createCharacter('Test', c); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'skychain']; r === 'hub' ? app.enterHub() : app.startExpedition(r, 'wanderer'); }, [region, opt('cls', 'guardian')]);
for (const k of (opt('keys', '') || '').split(',').filter(Boolean)) k.startsWith('Mouse') ? await page.mouse.down({ button: ['left', 'middle', 'right'][+k[5]] }) : await page.keyboard.down(k);
const ev = opt('eval', ''); if (ev) console.log('eval:', JSON.stringify(await page.evaluate(ev)));
await page.waitForTimeout(+opt('wait', '2') * 1000);
console.log('perf:', JSON.stringify(await page.evaluate(() => window.__renderPerf ?? null)));
await page.screenshot({ path: a[0] }); console.log('errors:', JSON.stringify(errors));
await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
