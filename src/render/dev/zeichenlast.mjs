/**
 * Zeichenlast je Gebiet und Blickstelle, siehe detail.ts: Aufrufe, Dinge, Dreiecke, dazu Anteile außerhalb, abgewandt, winzig und verdeckt.
 * node src/render/dev/zeichenlast.mjs [--regions woods,hub] [--geraet handy|quer|pc] [--orte r1,boss] [--zoom 1] [--baum pfad] [--json datei] [--kurz]
 * --szene gefecht|boss: statt der Blickstellen der größte Kampf zu viert, nach 8 s
 * --lauf: statt der Blickstellen 8 s Lauf durch die Räume; Rechenzeit der Umgebung je Bild und was dabei auf die Grafikkarte geht
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
import { asPhone, VIEWS } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => a.includes('--' + n);
const root = take('baum', process.cwd()), regions = take('regions', 'hub,woods,valtheris,sanctum,ashlands,citadel').split(','), device = take('geraet', 'handy'), zoom = +take('zoom', '1'), json = take('json', ''), places = take('orte', ''), brief = flag('kurz'), walk = flag('lauf'), fight = take('szene', '');
const PHONE = device !== 'pc', view = VIEWS[device];
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), all = {};
for (const region of regions) {
  const page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: view.dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) console.log('Fehler', m.text().slice(0, 600)); });
  if (PHONE) await asPhone(page);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${view.q}${fight ? '&party' : ''}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
  if (walk) {
    console.log(region, JSON.stringify(await page.evaluate(() => {
      const t = __dev.render.post.target, env = __dev.render.env, run = env.update, ms = [], way = [__dev.map.spawn, ...__dev.map.rooms.slice(1, 7)]; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; let [x, z] = [way[0].x, way[0].z], to = 1;
      const step = (n) => { for (let i = 0; i < n; i++) { const q = way[to % way.length], dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz); if (d < 1) to++; else { x += (dx / d) * 0.092; z += (dz / d) * 0.092; } __dev.go(x, z); __dev.step(1, 1 / 60); } };
      __dev.look([x, z], 1, 0, 20); step(120); env.update = function (...a) { const t0 = performance.now(); run.apply(env, a); ms.push(performance.now() - t0); }; const c = __dev.cost(); step(480); const o = c.take(0); c.stop(); env.update = run; t.scissorTest = false; ms.sort((a, b) => a - b); const at = (p) => +ms[Math.floor((ms.length - 1) * p)].toFixed(3);
      return { umgebungMs: { mittel: +(ms.reduce((a, b) => a + b) / ms.length).toFixed(3), mitte: at(0.5), p95: at(0.95), p99: at(0.99) }, aufrufe: o.calls, dreiecke: o.tris, schattenDreiecke: o.shadowTris, jeBild: { kbPuffer: +(o.up.subKb + o.up.bufferKb).toFixed(1), puffer: +(o.up.sub + o.up.buffers).toFixed(2), texturen: o.up.textures } };
    }))); await page.close(); continue;
  }
  const spots = fight ? [fight] : places ? places.split(',') : await page.evaluate(() => { const m = __dev.map, by = (t) => m.rooms.find((q) => q.type === t); return [`${m.spawn.x};${m.spawn.z}`, ...['combat', 'treasure', 'elite', 'camp', 'shrine'].map(by).filter(Boolean).slice(0, 2).map((q) => 'r' + q.id), 'r' + m.rooms[m.rooms.length >> 1].id, ...(m.arena ? ['boss'] : [])]; });
  all[region] = {}; for (const spot of spots) {
    const out = await page.evaluate(([spot, zoom]) => { const fight = { gefecht: 'crowd', boss: 'boss' }[spot]; if (fight) { const t = __dev.render.post.target; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; __dev.partyLoad(fight, { sec: 4, dry: true }); __dev.partyLoad(fight, { sec: 4, setup: false, from: 240 }); const o = __dev.detail(); t.scissorTest = false; return o; } const at = spot.includes(';') ? spot.split(';').map(Number) : spot, t = __dev.render.post.target; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; __dev.look(at, zoom, 0, 14); const o = __dev.detail(); t.scissorTest = false; return o; }, [spot, zoom]);
    all[region][spot] = out; console.log(`\n${region} ${spot} · ${out.px.join('x')} Bildpunkte · ${out.calls} Aufrufe · ${out.tris} Dreiecke`); if (brief) continue;
    console.log('  ' + 'Gruppe'.padEnd(32) + 'Aufr.  Dinge  Dreiecke    Ecken Bytes   außen   ganz.  abgew.   <2px  <.5px  verdeckt'); for (const q of out.rows) console.log('  ' + q.name.padEnd(32) + [String(q.calls).padStart(5), String(q.items).padStart(6), String(q.tris).padStart(9), String(q.verts).padStart(8), String(q.bytes).padStart(5), ...[q.out, q.away, q.back, q.tiny, q.dust, q.hidden].map((v) => (v * 100).toFixed(0).padStart(5) + ' %')].join(' '));
  }
  await page.close();
}
if (json) writeFileSync(json, JSON.stringify(all)); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
