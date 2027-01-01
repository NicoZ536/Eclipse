/**
 * Goldlinie der Rollkante in allen gebrochenen Lagen und Höhen (Achtelpunkte): Fehlt sie irgendwo, schimmert an ihr der verdeckte Inhalt
 * durch oder steht an den übrigen Kanten ein Haarstrich (Firefox), endet der Lauf mit 1.
 * KERN=webkit node e2e/webkit-linien.mjs [Bildpunkte je Punkt, sonst 1] – braucht ImageMagick (`convert`).
 */
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
const N = 8, DX = 140, DY = 72, HIGH = 52, EDGE = 10, WIDTH = 1200, want = +(process.argv[2] ?? 1);
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--force-device-scale-factor=${want}`, `--window-size=${WIDTH},800`] });
const page = await (await browser.newContext(process.env.KERN === 'webkit' ? { viewport: { width: WIDTH, height: 800 }, deviceScaleFactor: want } : /* nachgestellt rundeten Chromium und Firefox Rahmen auf ganze Punkte */ { viewport: null })).newPage();
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 90_000 }); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60_000 });
/* Firefox rundet krumme Werte, aus 1,75 wird 1,7647 */ const dpr = await page.evaluate(() => devicePixelRatio), W = Math.ceil(WIDTH * dpr);
let missing = 0, leaks = 0, hairs = 0; /* Linie als Rahmen (Liste, Raster) und als Schatten in Bereichen mit eigenem Rahmen, siehe core/edges.ts */
for (const kind of ['ov-rand', 'ov-rand ov-raster', 'ov-eigen']) {
await page.evaluate(([N, DX, DY, HIGH, EDGE, kind]) => {
  document.querySelector('#linien')?.remove(); const root = document.createElement('div'); root.id = 'linien'; root.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#1d1928'; (document.querySelector('#ui') ?? document.body).append(root);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const e = document.createElement('div'), fill = document.createElement('div'); e.className = 'scroll ov ov-d ' + kind; fill.style.cssText = 'flex:none;height:300px;margin:8px 8px 0;background:#00f';
    e.style.cssText = `box-sizing:border-box;position:absolute;left:${EDGE + j * DX + ((i + j) % N) / N}px;top:${EDGE + i * DY + i / N}px;width:120px;height:${HIGH + j / N}px;overflow:auto;scrollbar-width:none;display:flex;flex-direction:column;--ov-cut:18px;--ov-soft:12px`; e.append(fill); root.append(e);
  }
}, [N, DX, DY, HIGH, EDGE, kind]);
// Bei dreifacher Dichte zeichnet WebKitGTK die Prüffläche erst nach Sekunden: warten, bis ihr Grund im Bild steht, sonst misst man das Bild davor
let rgb; const at = (x, y) => rgb[(y * W + x) * 3], ground = () => [2, 300, 600].every((y) => at(4, Math.round(y * dpr)) === 0x1d);
for (let tries = 0; ; tries++) {
  await page.waitForTimeout(1200); rgb = execFileSync('convert', ['png:-', '-background', 'black', '-extent', `${W}x${Math.ceil(800 * dpr)}`, '-depth', '8', 'rgb:-'], { input: await page.screenshot(), maxBuffer: 1e8 });
  if (tries && ground()) break; if (tries > 12) throw new Error('Die Prüffläche erscheint nicht');
}
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x = Math.round((EDGE + j * DX + 30) * dpr), top = Math.round((EDGE + i * DY + HIGH - 4) * dpr), rows = Array.from({ length: Math.round(8 * dpr) }, (_, k) => at(x, top + k));
  if (!rows.some((v) => v > 150)) { missing++; console.log(`${kind}, Linie fehlt: Lage +${i}/${N}, Höhe +${j}/${N}`); }
  // Links, rechts und oben ist nichts verdeckt, dort darf keine Linie stehen. Der Inhalt lässt an den Kanten acht Punkte frei
  const left = Math.round((EDGE + j * DX) * dpr), y0 = Math.round((EDGE + i * DY) * dpr), span = Math.round(5 * dpr), seen = (f) => Array.from({ length: span }, (_, k) => f(k)).some((v) => v > 90);
  const hair = [seen((k) => at(left - 1 + k, y0 + Math.round(20 * dpr))) && 'links', seen((k) => at(left + Math.round(117 * dpr) + k, y0 + Math.round(20 * dpr))) && 'rechts', seen((k) => at(x, y0 - 1 + k)) && 'oben'].filter(Boolean);
  if (hair.length) { hairs++; console.log(`${kind}, Haarstrich ${hair.join(', ')}: Lage +${i}/${N}, Spalte ${j}`); }
  const blue = Array.from({ length: Math.round(8 * dpr) }, (_, k) => rgb[((top + k) * W + x) * 3 + 2]).filter((v) => v > 110).length; if (blue) { leaks++; console.log(`${kind}, Inhalt schimmert durch (${blue} Bildpunkte): Lage +${i}/${N}, Höhe +${j}/${N}`); }
}
}
console.log(missing || leaks || hairs ? `✗ von ${N * N * 3} Lagen ${missing} ohne Linie, ${leaks} mit durchscheinendem Inhalt, ${hairs} mit Haarstrich` : `✓ ${N * N * 3} Lagen mit Linie, nichts schimmert durch, kein Haarstrich`);
await browser.close(); await server.close(); process.exit(missing || leaks || hairs ? 1 : 0);
