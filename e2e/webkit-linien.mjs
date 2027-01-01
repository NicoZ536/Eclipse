/**
 * Goldlinie der Rollkante in allen gebrochenen Lagen und Höhen (Achtelpunkte): Fehlt sie irgendwo oder schimmert an ihr der verdeckte Inhalt durch, endet der Lauf mit 1.
 * KERN=webkit node e2e/webkit-linien.mjs [Bildpunkte je Punkt, sonst 1] – braucht ImageMagick (`convert`).
 */
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const N = 8, DX = 140, DY = 95, HIGH = 70, EDGE = 10, WIDTH = 1200, dpr = +(process.argv[2] ?? 1);
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: WIDTH, height: 800 }, deviceScaleFactor: dpr })).newPage();
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 90_000 }); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
let missing = 0, leaks = 0; /* Linie als Rahmen (Liste, Raster) und als Schatten in Bereichen mit eigenem Rahmen, siehe core/edges.ts */
for (const kind of ['ov-rand', 'ov-rand ov-raster', 'ov-eigen']) {
await page.evaluate(([N, DX, DY, HIGH, EDGE, kind]) => {
  document.querySelector('#linien')?.remove(); const root = document.createElement('div'); root.id = 'linien'; root.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#1d1928'; (document.querySelector('#ui') ?? document.body).append(root);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const e = document.createElement('div'), fill = document.createElement('div'); e.className = 'scroll ov ov-d ' + kind; fill.style.cssText = 'flex:none;height:300px;background:#00f';
    e.style.cssText = `box-sizing:border-box;position:absolute;left:${EDGE + j * DX}px;top:${EDGE + i * DY + i / N}px;width:120px;height:${HIGH + j / N}px;overflow:auto;display:flex;flex-direction:column;--ov-cut:18px;--ov-soft:12px`; e.append(fill); root.append(e);
  }
}, [N, DX, DY, HIGH, EDGE, kind]);
// Bei dreifacher Dichte zeichnet WebKitGTK die Prüffläche erst nach Sekunden: warten, bis ihr Grund im Bild steht, sonst misst man das Bild davor
let rgb; const at = (x, y) => rgb[(y * WIDTH * dpr + x) * 3], ground = () => [2, 300, 700].every((y) => at(4, y * dpr) === 0x1d);
for (let tries = 0; ; tries++) {
  await page.waitForTimeout(1200); rgb = execFileSync('convert', ['png:-', '-depth', '8', 'rgb:-'], { input: await page.screenshot(), maxBuffer: 1e8 });
  if (tries && ground()) break; if (tries > 12) throw new Error('Die Prüffläche erscheint nicht');
}
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x = Math.round((EDGE + j * DX + 30) * dpr), top = Math.round((EDGE + i * DY + HIGH - 4) * dpr), rows = Array.from({ length: 8 * dpr }, (_, k) => at(x, top + k));
  if (!rows.some((v) => v > 150)) { missing++; console.log(`${kind}, Linie fehlt: Lage +${i}/${N}, Höhe +${j}/${N}`); }
  const blue = Array.from({ length: 8 * dpr }, (_, k) => rgb[((top + k) * WIDTH * dpr + x) * 3 + 2]).filter((v) => v > 110).length; if (blue) { leaks++; console.log(`${kind}, Inhalt schimmert durch (${blue} Bildpunkte): Lage +${i}/${N}, Höhe +${j}/${N}`); }
}
}
console.log(missing || leaks ? `✗ von ${N * N * 3} Lagen ${missing} ohne Linie, ${leaks} mit durchscheinendem Inhalt` : `✓ ${N * N * 3} Lagen mit Linie, nichts schimmert durch`);
await browser.close(); await server.close(); process.exit(missing || leaks ? 1 : 0);
