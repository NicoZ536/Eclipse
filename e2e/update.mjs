// Prüft die Selbstaktualisierung im fertigen Build: node e2e/update.mjs <Wurzel mit Eclipse/> <Ordner der neuen Fassung> [Bilderordner]
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { cpSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const [root, next, shots] = process.argv.slice(2), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
// Zwischenspeicher wie bei GitHub Pages: zehn Minuten
const server = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const b = readFileSync(join(root, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/Eclipse/?debug`;
const browser = await chromium.launch(); let failed = 0; const step = (name, ok, more = '') => { console.log(`${ok ? '✓' : '✗'} ${name} ${more}`); if (!ok) failed++; };
try {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const script = () => page.evaluate(() => document.querySelector('script[src]').getAttribute('src')), app = (fn) => page.evaluate(fn);
  await page.goto(url); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 }); const old = await script();
  await app(() => { const a = window.__app; a.createCharacter('Probe', 'guardian'); a.updateSettings((s) => { s.quality = 'low'; }); a.startExpedition('woods', 'wanderer'); }); await page.waitForTimeout(3000);
  // Wie auf dem Server (docs/SERVER.md): Die Dateien der vorigen Fassung bleiben abrufbar. Teile der laufenden Fassung lädt das Spiel darum weiter nach; zählen dürfen nur Dateien, die es allein in der neuen gibt.
  const before = new Set(readdirSync(join(root, 'Eclipse/assets'))), fresh = new Set(readdirSync(join(next, 'assets')).filter((n) => n.endsWith('.js') && !before.has(n))); step('Die neue Fassung hat eigene Dateien', fresh.size > 0, String(fresh.size));
  cpSync(next, join(root, 'Eclipse'), { recursive: true });
  const wake = () => app(() => document.dispatchEvent(new Event('visibilitychange')));
  const sign = () => app(() => { const e = document.querySelector('.update-sign'); return e?.classList.contains('on') ? e.textContent : ''; }), shot = async (n) => { if (shots) await page.screenshot({ path: join(shots, `update-${n}.png`) }); };
  const fetched = []; page.on('request', (r) => { const n = r.url().split('/').pop(); if (fresh.has(n)) fetched.push(n); });
  await page.waitForTimeout(31000); await wake(); await page.waitForFunction(() => document.querySelector('.update-sign.on'), null, { timeout: 20000 }); await page.waitForTimeout(600); await shot('spiel');
  step('Expedition: nur ein Hinweis oben, nichts wird heruntergeladen', (await sign()).startsWith('Update verfügbar') && !fetched.length && (await script()) === old, `${await sign()} ${fetched.join(' ')}`);
  await page.touchscreen.tap(...(await page.locator('.us-x').boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2]))); await page.waitForTimeout(500); step('Hinweis lässt sich wegtippen', !(await sign()));
  await app(() => { window.__app.act((p) => { p.resources.gold = 777; return { ok: true }; }); window.__app.enterHub(); }); await page.waitForFunction(() => window.__app.session?.state.run.phase === 'hub' && document.querySelector('.update-sign.on'), null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(600);
  step('Basis: Hinweis erscheint wieder, Spiel läuft weiter', (await sign()).startsWith('Update verfügbar') && !fetched.length && (await app(() => window.__app.session?.state.run.phase)) === 'hub' && (await script()) === old); await shot('basis');
  const seen = () => app(() => { const e = document.querySelector('.update-sign.on'); return !!e && getComputedStyle(e).visibility === 'visible'; });
  await app(() => window.__app.emit('panel', 'inventory')); await page.waitForTimeout(700); const behind = await seen(); await page.locator('.window [aria-label="Schließen"]').first().tap(); await page.waitForTimeout(700); step('Ein offenes Fenster verdeckt er nicht, danach steht er wieder da', !behind && (await seen()));
  await app(() => window.__app.quitToTitle()); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 20000 }); await page.waitForFunction(() => document.querySelector('.update-sign.load.on'), null, { timeout: 15000 }).then(() => shot('menue'), () => step('Hinweis im Hauptmenü', false));
  await page.waitForFunction((o) => document.querySelector('script[src]')?.getAttribute('src') !== o && window.__app?.screen === 'title', old, { timeout: 90000 });
  step('Hauptmenü: lädt von selbst die neue Fassung', true, `${old} -> ${await script()}`);
  step('Spielstand ist erhalten', (await app(() => [window.__app.character?.name, window.__app.profile.resources.gold].join())) === 'Probe,777');
  await page.waitForTimeout(8000); step('Kein erneutes Laden, kein Hinweis, keine Fehler', !(await sign()) && (await app(() => window.__app.screen)) === 'title' && !errors.length, errors.join(' | '));
} catch (e) { step('Ablauf', false, e.message); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
