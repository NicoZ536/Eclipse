/**
 * Kontextverlust: iOS nimmt der Seite unter Speicherdruck die Grafik weg. Danach muss dasselbe Bild wieder dastehen, gleich ob es im laufenden Spiel geschieht oder mitten im Laden.
 * npm run build && node e2e/kontextverlust.mjs [--dist dist] [--ort woods] [--bilder ordner] [--sammeln]
 * Verglichen wird die stehende Umgebung ohne Effekte, Bildpunkt für Bildpunkt; „ruhe“ wartet, bis die Netze gepackt sind (core/rest.ts), und vergleicht auch die Figuren.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dist = resolve(opt('dist', 'dist')), region = opt('ort', 'woods'), shots = opt('bilder', ''); let code = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = createServer((r, s) => { const p = decodeURIComponent(r.url.split('?')[0]); try { const b = readFileSync(join(dist, p === '/' ? 'index.html' : p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }).end(b); } catch { s.writeHead(404).end(); } }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** Läuft in der Seite: stehendes Bild der Umgebung */
const picture = (folk = false) => { const app = window.__app, r = app.render; app.frame = () => {}; const s = app.session; r.stage.figs.forEach((f) => { f.root.visible = folk; }); r.fx.reset(); r.rig.snap(s.map.spawn.x, s.map.spawn.z); for (let i = 0; i < 4; i++) r.env.update(5, r.rig.focus, null, r.rig.cam); r.lights.t = 8; for (let i = 0; i < 80; i++) r.lights.update(1 / 16, r.rig.focus); for (const l of r.lights.dyn) l.intensity = 0; r.deps.u.uTime.value = 10; r.deps.u.uHero.value.set(-999, 0, -999); r.deps.u.uHero2.value.set(-999, 0, -999); r.gl.shadowMap.needsUpdate = true; r.post.render(r.gl, r.scene, r.rig.cam, 0, 0); return r.gl.domElement.toDataURL('image/png'); };
const lose = async (p) => p.evaluate(async () => { const c = window.__app.render.gl.getContext(), x = (window.__lose ??= c.getExtension('WEBGL_lose_context')); x.loseContext(); await new Promise((r) => setTimeout(r, 300)); x.restoreContext(); await new Promise((r) => setTimeout(r, 300)); return c.isContextLost(); });
const diff = (p, x, y) => p.evaluate(async ([x, y]) => { const read = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }, [a, b] = [await read(x), await read(y)]; let n = 0, most = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { n++; most = Math.max(most, d); } } return { werte: n, hoechstens: most, hell: a.reduce((s, v) => s + v, 0) / a.length }; }, [x, y]);
await Promise.all(['spiel', 'laden', 'ruhe'].map(async (when) => {
  const p = await (await browser.newContext({ viewport: { width: 640, height: 296 } })).newPage(), bad = []; p.on('pageerror', (e) => bad.push(e.message.slice(0, 200)));
  try {
    await p.goto(`http://127.0.0.1:${server.address().port}/?debug${a.includes('--sammeln') ? '&sammeln' : ''}`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
    const arrived = () => p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 90000 });
    await p.evaluate((r) => { const app = window.__app, spec = app.specOf.bind(app); app.specOf = (x, d) => spec(x, d, 5); app.updateSettings((s) => { s.quality = 'medium'; }); app.render.gov.frame = () => 'none'; app.createCharacter('Probe', 'guardian'); app.profile.story.flags.prolog_done = app.profile.story.flags.film_seen = 1; app.startExpedition(r, 'wanderer'); }, region);
    if (when === 'laden') { await p.waitForFunction(() => window.__app.render.env, null, { timeout: 60000, polling: 5 }); if (await lose(p)) throw new Error('Kontext bleibt weg'); }
    await arrived(); await p.waitForTimeout(500);
    if (when === 'spiel') { const before = await p.evaluate(picture); if (await lose(p)) throw new Error('Kontext bleibt weg'); const after = await p.evaluate(picture), d = await diff(p, before, after); if (d.werte || d.hell < 20) code = 1; console.log(`${d.werte ? '✗' : '✓'} im Spiel: ${JSON.stringify(d)}`); if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(join(shots, 'spiel.png'), Buffer.from(after.split(',')[1], 'base64')); } }
    else if (when === 'ruhe') {
      const slept = () => p.evaluate(() => { const r = window.__app.render.rest?.sizes(); return r ? Math.round(r.packed / 1048576) : -1; }); await p.evaluate(() => { const w = window.__app.session.world, me = w.actor(window.__app.session.localId); for (const [i, k] of ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'].entries()) w.spawnEnemy(k, me.x + 2 + i, me.z - 2, { level: 1 }); });
      let mb = 0; for (let i = 0, last = -1, same = 0; i < 40 && same < 4; i++) { await p.waitForTimeout(1500); mb = await slept(); if (mb < 0) break; same = mb > 0 && mb === last ? same + 1 : 0; last = mb; }
      const before = await p.evaluate(picture, true), opened = await p.evaluate(() => window.__app.render.rest?.rushed ?? 0); if (await lose(p)) throw new Error('Kontext bleibt weg'); const t = await p.evaluate((f) => { const t = performance.now(); (0, eval)(`(${f})`)(true); return performance.now() - t; }, String(picture)), after = await p.evaluate(picture, true), d = await diff(p, before, after); if (d.werte || d.hell < 20) code = 1;
      console.log(`${d.werte ? '✗' : '✓'} in Ruhe, ${mb} MB gepackt, mit Figuren: ${JSON.stringify(d)}, danach ${(await p.evaluate(() => window.__app.render.rest?.rushed ?? 0)) - opened} Gruppen auf der Stelle ausgepackt, erstes Bild ${Math.round(t)} ms`); if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(join(shots, 'ruhe.png'), Buffer.from(after.split(',')[1], 'base64')); }
    }
    else { const first = await p.evaluate(picture); if (await lose(p)) throw new Error('Kontext bleibt weg'); const again = await p.evaluate(picture), d = await diff(p, first, again); if (d.werte || d.hell < 20) code = 1; console.log(`${d.werte ? '✗' : '✓'} im Laden, verglichen mit dem frisch wiederhergestellten Bild: ${JSON.stringify(d)}`); if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(join(shots, 'laden.png'), Buffer.from(first.split(',')[1], 'base64')); } }
  } catch (e) { bad.push(String(e).slice(0, 300)); } if (bad.length) { code = 1; console.log(`✗ ${when}: ${bad.join(' | ')}`); }
}));
await browser.close(); server.close(); process.exit(code);
