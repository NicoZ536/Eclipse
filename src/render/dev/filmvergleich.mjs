/**
 * Filme vorher/nachher: je Film mehrere Standbilder, Zeichenaufrufe und Dreiecke; mit zwei Bäumen dazu die Abweichung Punkt für Punkt.
 * node src/render/dev/filmvergleich.mjs [--baum alt[,neu]] [--filme laterne,k_woods] [--zeiten 2,8,14,20,26] [--q medium]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, trees = take('baum', process.cwd()).split(','), films = take('filme', 'laterne,k_woods').split(','), times = take('zeiten', '2,8,14,20,26').split(',').map(Number), q = take('q', 'medium');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), got = trees.map(() => ({})); let bad = 0;
await Promise.all(trees.map(async (root, t) => {
  const cacheDir = `node_modules/.vite-film-${process.pid}-${t}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
  for (const film of films) {
    const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', film, e.message); });
    await page.addInitScript(() => { let s = 1, u = 1; Math.random = () => { /* Kennungen neuer Three-Objekte dürfen den Zufall des Films nicht verschieben, sonst zählt jedes gesparte Netz als Abweichung */ if (/generateUUID/.test(new Error().stack)) { u = (u * 16807) % 2147483647; return u / 2147483647; } s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/film.html?film=${film}&cls=guardian&q=${q}`); await page.waitForFunction(() => window.__ready !== undefined);
    got[t][film] = []; for (const at of times) got[t][film].push(await page.evaluate((at) => { __still(at); __still(at); const i = __render.gl.info.render, c = document.getElementById('game'); return { calls: i.calls, tris: i.triangles, url: c.toDataURL('image/png') }; }, at)); await page.close();
  } await server.close(); rmSync(`${root}/${cacheDir}`, { recursive: true, force: true });
}));
const page = await browser.newPage(), diff = (x, y) => page.evaluate(async ([x, y]) => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; }, [p, q] = [await px(x), await px(y)]; let n = 0, top = 0; for (let k = 0; k < p.length; k += 4) { const d = Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])); if (d) { n++; top = Math.max(top, d); } } return [n, top]; }, [x, y]);
for (const film of films) for (let i = 0; i < times.length; i++) { const l = got.map((g) => g[film]?.[i]).filter(Boolean); let text = `${film.padEnd(12)} ${String(times[i]).padStart(3)} s  Aufrufe ${l.map((r) => r.calls).join(' -> ')} · Dreiecke ${l.map((r) => Math.round(r.tris)).join(' -> ')}`; if (l.length > 1) { const [n, top] = await diff(l[0].url, l[1].url); text += n ? ` · ${n} Punkte weichen ab, höchstens ${top}` : ' · bildgleich'; } console.log(text); }
await browser.close(); process.exit(bad ? 1 : 0);
