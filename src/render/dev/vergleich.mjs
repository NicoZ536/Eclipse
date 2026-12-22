/**
 * Bildvergleich vorher/nachher: feste Szenen je Region mit festem Zufall und fester Uhr, Pixel für Pixel wiederholbar.
 * node src/render/dev/vergleich.mjs <ordner> [--baum pfad] [--regions woods,hub] [--q medium] [--szenen ruhe,lauf,kampf,boss,fenster]   danach   python3 src/render/dev/vergleich.py <vorher> <nachher> [bogen.png]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; };
const root = take('baum', process.cwd()), regions = take('regions', 'hub,woods,valtheris,sanctum,ashlands,citadel').split(','), q = take('q', 'medium'), want = take('szenen', 'ruhe,lauf,kampf,boss,fenster').split(','), out = a[0]; mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const SCENES = {
  ruhe: () => { __dev.look('r1', 1, 0, 20); }, lauf: () => { const s = __dev.map.spawn; __dev.look([s.x, s.z], 1, 0, 6); for (let i = 1; i <= 40; i++) { __dev.go(s.x - i * 0.12, s.z - i * 0.05); __dev.step(1, 1 / 30); } },
  fenster: () => { const p = __dev.hidden(1)[0]; if (p) __dev.look([p[0], p[1]], 1, 0, 24); }, kampf: () => { __dev.partyLoad('crowd', { sec: 4, dry: true }); __dev.step(3, 1 / 30); }, boss: () => { __dev.partyLoad('boss', { sec: 4, dry: true }); __dev.step(3, 1 / 30); },
};
for (const region of regions) for (const party of [false, true]) {
  const names = want.filter((n) => (n === 'kampf' || n === 'boss') === party && !(party && region === 'hub')); if (!names.length) continue;
  for (const part of party ? names.map((n) => [n]) : [names]) { // Kämpfe je auf frischer Seite
    const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => { bad++; console.log('Fehler', region, e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) { bad++; console.log('Fehler', region, m.text().slice(0, 600)); } });
    await page.addInitScript(() => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let n = 0; performance.now = () => (n += 0.01); });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real${party ? '&party' : ''}&q=${q}`); await page.waitForFunction(() => window.__dev, null, { timeout: 90000 });
    for (const n of part) { await page.evaluate(SCENES[n]); await page.screenshot({ path: `${out}/${region}-${n}.png` }); } await page.close();
  }
}
console.log('Fehler:', bad); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
