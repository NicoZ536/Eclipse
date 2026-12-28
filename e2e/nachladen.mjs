/**
 * Vom Antippen bis zur Karte im fertigen Bau, je Ort mit leerem und mit gefülltem Zwischenspeicher: npm run build && node e2e/nachladen.mjs [--dist dist] [--orte woods,citadel,mistsea,prolog,hub,tuer] [--mbit 10] [--ms 60] [--stoerung 0: So oft reißt jeder Teil des Kartenbaus ab] [--ohne-helfer] [--json datei]
 * Losgegangen wird sofort, ohne am Feuer zu warten: Das ist der ungünstigste Fall. Alle Abrufe teilen sich eine Leitung, auch die der Helfer. Gezeichnet wird nicht, es zählen Leitung und Rechnen.
 * `kalt` = frisches Gerät, `warm` = Seite neu geladen; `geladen` nennt die Dateien des Kartenbaus. Fehler auf der Seite, ein stehendes Ladebild oder ein falscher Ort lassen den Lauf scheitern.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dist = resolve(opt('dist', 'dist')), mbit = +opt('mbit', 10), ms = +opt('ms', 60), flaw = +opt('stoerung', 0), sleep = (t) => new Promise((r) => setTimeout(r, t));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' }, held = new Map(), line = [], torn = new Map(); let log = [], free = 0, turning = false;
const file = (p) => { if (!held.has(p)) { const raw = readFileSync(join(dist, p)), pack = /\.(js|css|html|svg)$/.test(p) && raw.length > 1024; held.set(p, { pack, body: pack ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 6, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }) : raw }); } return held.get(p); };
/* reihum ein Stück je Abruf, zusammen nie schneller als `--mbit` */
async function turn() { turning = true; while (line.length) { const j = line.shift(), part = j.body.subarray(j.sent, j.sent + 8192); j.sent += part.length; const now = performance.now(); free = Math.max(free, now - 5) + (part.length * 8) / (mbit * 1000); if (free > now) await sleep(free - now); if (j.s.destroyed) continue; j.s.write(part); if (j.sent < j.body.length) line.push(j); else j.s.end(); } turning = false; }
const server = createServer(async (q, s) => {
  const p = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; await sleep(ms); if (p.startsWith('api/')) return void s.writeHead(503).end();
  if (flaw && /assets\/map_/.test(p) && (torn.get(p) ?? 0) < flaw) { torn.set(p, (torn.get(p) ?? 0) + 1); return void s.destroy(); } if (a.includes('--ohne-helfer') && /charts\.worker/.test(p)) return void s.writeHead(404).end();
  let f; try { f = file(p); } catch { return void s.writeHead(404).end(); } log.push([p, f.body.length]);
  s.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'content-length': f.body.length, 'cache-control': p.startsWith('assets/') || /[?&]h=/.test(q.url) ? 'public, max-age=31536000, immutable' : 'no-cache', ...(f.pack ? { 'content-encoding': 'br' } : {}) }); line.push({ body: f.body, sent: 0, s }); if (!turning) void turn();
}); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
for (const n of JSON.parse(JSON.stringify([...readFileSync(join(dist, 'index.html'), 'utf8').matchAll(/assets\/[\w.-]+\.js/g)].map((m) => m[0])))) file(n); // Packen zählt nicht mit
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), out = []; let failed = 0;
const still = () => { const ext = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const e = ext.call(this, n); if (e && /multi_draw/.test(n)) for (const k in e) if (typeof e[k] === 'function') e[k] = () => {}; return e; }; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; };
/** Läuft in der Seite: tippen und die Zeit bis zur Ankunft nehmen */
const go = async (at) => {
  const app = window.__app; app.updateSettings((s) => { s.quality = 'low'; }); app.createCharacter('Probe', 'guardian'); const f = app.profile.story.flags; f.film_seen = 1; if (at !== 'prolog') f.prolog_done = 1; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
  const there = async (ok) => { const t = performance.now(); while (!(app.screen === 'game' && !app.curtain?.up && ok(app.session?.map))) { if (performance.now() - t > 100000) throw new Error(`${at}: nicht angekommen (${app.screen})`); await new Promise((r) => setTimeout(r, 10)); } return performance.now() - t; };
  if (at === 'prolog') { app.prolog.begin(); return { ms: await there((m) => m?.scene === 'prolog') }; }
  app.enterHub(); const home = await there((m) => m?.regionId === 'hub'); if (at === 'hub') return { ms: home }; const region = at === 'tuer' ? 'woods' : at;
  if (at === 'tuer') app.wanted[region] = 'free'; else delete app.wanted[region]; app.startExpedition(region, 'wanderer'); const t = await there((m) => m?.regionId === region); const m = app.session.map, l = app.session.state.interactables;
  if (at === 'tuer' && !(l.some((i) => i.kind === 'ice_door') && m.rooms.some((r) => r.tags.includes('annex')))) throw new Error('keine Tür auf der Karte'); return { ms: t, quest: app.session.state.spec.quest?.id, props: m.props.length };
};
for (const at of opt('orte', 'woods,citadel,mistsea,prolog,hub,tuer').split(',')) {
  const c = await browser.newContext({ viewport: { width: 852, height: 393 } }), p = await c.newPage(), faults = []; p.on('pageerror', (e) => faults.push(e.message.slice(0, 200))); await p.addInitScript(still); torn.clear(); const row = { at };
  for (const how of ['kalt', 'warm']) try {
    log = []; await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }); if (how === 'warm') await sleep(1500); await p.mouse.click(5, 5); const r = await p.evaluate(go, at); row[how] = Math.round(r.ms); row.quest = r.quest; const l = log.filter(([f]) => /assets\/(charts\.worker|props\.worker|map_\w+|ashlands_kit|citadel_scenes|frostcrown_kit|frostcrown_scenes|woods_scenes2?|shared|sea|kit|morninglandPlans|generator|maps|builder)-[\w-]{8}\.js/.test(f)); if (how === 'kalt') { row.kB = Math.round(l.reduce((n, [, k]) => n + k, 0) / 1000); row.geladen = l.map(([f, n]) => `${f.slice(7).replace(/-[\w-]{8}\.js$/, '')} ${Math.round(n / 1000)}`).join(', '); }
  } catch (e) { failed++; faults.push(e.message.slice(0, 300)); }
  if (faults.length) failed++; out.push(row); console.log(`${faults.length ? '✗' : '✓'} ${at.padEnd(10)} kalt ${row.kalt} ms · warm ${row.warm} ms · Kartenbau ${row.kB} kB${row.quest ? ` · Auftrag ${row.quest}` : ''} · ${row.geladen}${faults.length ? `\n   ${[...new Set(faults)].join(' | ')}` : ''}`); await c.close();
}
if (opt('json', '')) writeFileSync(opt('json', ''), JSON.stringify(out)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
