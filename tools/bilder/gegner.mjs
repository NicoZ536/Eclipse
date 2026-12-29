/**
 * Freigestellte Bilder der Zwischengegner fürs Verzeichnis, gerendert aus den Spielmodellen: node tools/bilder/gegner.mjs [id …]
 * Ergebnis: public/gegner/<id>.webp, 480 × 600 mit durchsichtigem Grund. Nach Änderungen am Modell neu erzeugen. Braucht den Browser von Playwright.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
/** Haltung je Figur: Ausschnitt und Bewegung im kennzeichnenden Augenblick */
const POSE = {
  raven_hunter: 'yaw=0.5&h=3.15&cy=1.5&cx=0.3&t=1.1', wall_captain: 'yaw=0.45&h=2.8&t=1.1', high_priest: 'yaw=0.35&h=3.1&t=1.1', chain_smith: 'yaw=0.55&h=2.3&cx=0.06&t=1.1', chain_master: 'yaw=0.4&h=2.65&t=1.1',
};
const root = fileURLToPath(new URL('../..', import.meta.url)), out = `${root}public/gegner/`, ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(POSE); mkdirSync(out, { recursive: true });
const server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(ids.map(async (id) => {
  const page = await browser.newPage({ viewport: { width: 480, height: 600 } }); page.on('pageerror', (e) => { console.error(id, e.message); process.exitCode = 1; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/figures.html?id=${id}&bg=none&soft=1&dpr=2&el=0.12&${POSE[id]}`); await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const url = await page.evaluate(() => { const c = document.getElementById('c'), o = document.createElement('canvas'); o.width = 480; o.height = 600; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 480, 600); return o.toDataURL('image/webp', 0.86); });
  const b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${out}${id}.webp`, b); console.log(id, `${(b.length / 1024).toFixed(0)} KB`);
}));
await browser.close(); await server.close(); process.exit();
