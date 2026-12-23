/**
 * Zeichenlast je Gebiet und Blickstelle, siehe detail.ts: Aufrufe, Dinge, Dreiecke, dazu Anteile außerhalb, abgewandt, winzig und verdeckt.
 * node src/render/dev/zeichenlast.mjs [--regions woods,hub] [--geraet handy|pc] [--orte r1,boss] [--zoom 1] [--baum pfad] [--json datei] [--kurz]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => a.includes('--' + n);
const root = take('baum', process.cwd()), regions = take('regions', 'hub,woods,valtheris,sanctum,ashlands,citadel').split(','), device = take('geraet', 'handy'), zoom = +take('zoom', '1'), json = take('json', ''), places = take('orte', ''), brief = flag('kurz');
const PHONE = device === 'handy', view = PHONE ? { width: 393, height: 760, dpr: 3, q: 'medium' } : { width: 1600, height: 900, dpr: 1, q: 'high' };
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), all = {};
for (const region of regions) {
  const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: view.dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) console.log('Fehler', m.text().slice(0, 600)); });
  // Als iPhone 15 Pro ausgeben: Daraus folgen Schärfe und Bewuchsdichte wie auf dem Gerät
  if (PHONE) await page.addInitScript(() => { Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); Object.defineProperty(screen, 'width', { get: () => 393 }); Object.defineProperty(screen, 'height', { get: () => 852 }); const get = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : get.call(this, k); }; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${view.q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
  const spots = places ? places.split(',') : await page.evaluate(() => { const m = __dev.map, by = (t) => m.rooms.find((q) => q.type === t); return [`${m.spawn.x};${m.spawn.z}`, ...['combat', 'treasure', 'elite', 'camp', 'shrine'].map(by).filter(Boolean).slice(0, 2).map((q) => 'r' + q.id), 'r' + m.rooms[m.rooms.length >> 1].id, ...(m.arena ? ['boss'] : [])]; });
  all[region] = {}; for (const spot of spots) {
    const out = await page.evaluate(([spot, zoom]) => { const at = spot.includes(';') ? spot.split(';').map(Number) : spot, t = __dev.render.post.target; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; __dev.look(at, zoom, 0, 14); const o = __dev.detail(); t.scissorTest = false; return o; }, [spot, zoom]);
    all[region][spot] = out; console.log(`\n${region} ${spot} · ${out.px.join('x')} Bildpunkte · ${out.calls} Aufrufe · ${out.tris} Dreiecke`); if (brief) continue;
    console.log('  ' + 'Gruppe'.padEnd(32) + 'Aufr.  Dinge  Dreiecke    Ecken   außen   ganz.  abgew.   <2px  <.5px  verdeckt'); for (const q of out.rows) console.log('  ' + q.name.padEnd(32) + [String(q.calls).padStart(5), String(q.items).padStart(6), String(q.tris).padStart(9), String(q.verts).padStart(8), ...[q.out, q.away, q.back, q.tiny, q.dust, q.hidden].map((v) => (v * 100).toFixed(0).padStart(5) + ' %')].join(' '));
  }
  await page.close();
}
if (json) writeFileSync(json, JSON.stringify(all)); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
