/**
 * Ladespur: Welche Aufgaben halten den Hauptfaden hinter dem Ladebild länger als `--ab` ms an, und was steckt darin? Nennt je Aufgabe die größten Teile der Ablaufspur
 * und jeden einzelnen Aufruf an die Grafik ab 4 ms samt übertragener Menge.
 * npm run build && node e2e/ladespur.mjs [--dist dist] [--orte hub,woods] [--q high] [--ab 50] [--profil: dazu die Funktionen jeder Aufgabe, lesbar mit `vite build --minify false`]
 * --einzeln: nach der Ankunft jeden Aufruf für sich abwarten. So zeigt sich, welcher den Grafikprozess aufhält (die Zeiten danach sind nicht mehr echt).
 * Wie bei takt.mjs wird nicht gezeichnet, Übersetzen und Hochladen zählen.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dist = resolve(opt('dist', 'dist')), q = opt('q', 'high'), from = +opt('ab', 50), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = createServer((r, s) => { const p = decodeURIComponent(r.url.split('?')[0]); try { const b = readFileSync(join(dist, p === '/' ? 'index.html' : p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }).end(b); } catch { s.writeHead(404).end(); } }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const place of opt('orte', 'hub,woods').split(',')) {
  const c = await browser.newContext({ viewport: { width: 852, height: 393 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log(`${place}: Fehler`, e.message.slice(0, 300)));
  await p.addInitScript((single) => {
    const P = WebGL2RenderingContext.prototype, ext = P.getExtension; P.getExtension = function (n) { const e = ext.call(this, n); if (e && /multi_draw/.test(n)) for (const k in e) if (typeof e[k] === 'function') e[k] = () => {}; return e; }; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = () => {};
    const err = P.getError; window.__gl = []; for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value !== 'function') continue; const own = d.value; P[k] = function (...x) { const t = performance.now(), r = own.apply(this, x); if (single && k !== 'getError' && window.__app?.screen === 'game') err.call(this); const ms = performance.now() - t, size = k === 'bufferData' ? (ArrayBuffer.isView(x[1]) ? x[1].byteLength : 0) : k === 'bufferSubData' ? (x[4] ? x[4] * x[2].BYTES_PER_ELEMENT : x[2].byteLength) : k === 'texSubImage2D' && x.length > 8 && x[8] ? x[4] * x[5] * (/8Array/.test(x[8].constructor.name) ? 4 : x[8].BYTES_PER_ELEMENT * 4) : k === 'texImage2D' && x.length > 8 && x[8] ? x[8].byteLength : /^compressedTex/.test(k) ? x.at(-1)?.byteLength ?? 0 : 0; if (ms > 4 || size || k === 'linkProgram' || k === 'generateMipmap') window.__gl.push([t, k, ms, size, ms > 100 ? x.map((v) => (typeof v === 'object' ? v?.constructor.name : v)).join(',').slice(0, 80) + ' ' + new Error().stack.split('\n').slice(2, 9).map((l) => l.trim().split(' ')[1]).join('<') : '']); return r; }; }
  }, a.includes('--einzeln'));
  await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
  await p.evaluate((q) => { const app = window.__app, spec = app.specOf.bind(app); app.specOf = (r, d, s) => spec(r, d, r === 'hub' ? 7 : s === 11 ? 11 : 5); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.createCharacter('Takt', 'guardian'); app.profile.story.flags.prolog_done = app.profile.story.flags.film_seen = 1; app.scoutIn = 0.1; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; }, q); await wait(1500);
  const arrived = () => p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000, polling: 50 }), ready = (r) => p.waitForFunction((r) => window.__app.props.has(r) || window.__app.props.off, r, { timeout: 60000 }).catch(() => {});
  if (place === 'hub') await ready('hub'); else { await p.evaluate(() => window.__app.enterHub()); await arrived(); await p.evaluate((r) => window.__app.aim(r), place); await ready(place); await wait(500); }
  const cdp = await c.newCDPSession(p); if (a.includes('--profil')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await browser.startTracing(p, { categories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'blink.user_timing', 'gpu', 'cc', 'viz'] }); await p.evaluate((r) => { window.__gl.length = 0; performance.mark('los'); if (r === 'hub') window.__app.enterHub(); else window.__app.startExpedition(r, 'wanderer'); }, place); await arrived(); await wait(700);
  const zero = await p.evaluate(() => performance.getEntriesByName('los')[0].startTime), gl = await p.evaluate(() => window.__gl), { traceEvents: ev } = JSON.parse((await browser.stopTracing()).toString('utf8'));
  const profile = a.includes('--profil') ? (await cdp.send('Profiler.stop')).profile : null;
  const mark = ev.find((e) => e.name === 'los'), main = ev.filter((e) => e.pid === mark.pid && e.tid === mark.tid && e.ph === 'X'), at = (e) => (e.ts - mark.ts) / 1000, tasks = main.filter((e) => /RunTask|ThreadControllerImpl::RunTask/.test(e.name) && e.dur > from * 1000 && at(e) > -1).sort((x, y) => x.ts - y.ts), seen = [];
  console.log(`\n${place}: ${Math.round(gl.reduce((n, x) => n + x[3], 0) / 1e4) / 100} MB hochgeladen, größter Aufruf ${Math.round(Math.max(...gl.map((x) => x[3])) / 1e3)} kB`);
  for (const t of tasks) {
    if (seen.some((s) => s.ts <= t.ts && s.ts + s.dur >= t.ts + t.dur)) continue; seen.push(t); const part = new Map(); for (const e of main) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > 5000) { const n = e.name === 'FunctionCall' ? `Funktion ${e.args.data?.functionName}` : e.name; part.set(n, (part.get(n) ?? 0) + e.dur / 1000); }
    if (t.dur > 2e5) { const other = ev.filter((e) => e.ph === 'X' && !(e.pid === mark.pid && e.tid === mark.tid) && e.ts < t.ts + t.dur && e.ts + e.dur > t.ts && e.dur > 5000 && !/RunTask|Receive|Scheduler|Sequence/.test(e.name)), sum = new Map(); for (const e of other) { const k = sum.get(e.name) ?? [0, 0]; k[0] += e.dur / 1000; k[1]++; sum.set(e.name, k); } console.log(`    Nebenan: ${[...sum].sort((x, y) => y[1][0] - x[1][0]).slice(0, 10).map(([n, [m, k]]) => `${n} ×${k} ${Math.round(m)}`).join(' · ')}`); const calls = gl.filter((x) => x[0] >= zero + at(t) - 1 && x[0] <= zero + at(t) + t.dur / 1000).map((x) => x[1]); void calls; }
    const s = zero + at(t), mine = gl.filter((x) => x[0] >= s - 1 && x[0] <= s + t.dur / 1000), sent = mine.reduce((n, x) => n + x[3], 0); console.log(` bei ${Math.round(at(t))} ms: ${Math.round(t.dur / 1000)} ms · ${(sent / 1e6).toFixed(2)} MB in ${mine.filter((x) => x[3]).length} Aufrufen\n    ${[...part].sort((x, y) => y[1] - x[1]).slice(0, 9).map(([n, m]) => `${n} ${Math.round(m)}`).join(' · ')}`);
    const big = mine.filter((x) => x[3] > 2.5e5).sort((x, y) => y[3] - x[3]); if (big.length) console.log(`    Mengen: ${big.slice(0, 12).map((x) => `${x[1]} ${Math.round(x[3] / 1e3)}`).join(', ')}${big.length > 12 ? ` … ${big.length}` : ''}`);
    const links = mine.filter((x) => x[1] === 'linkProgram').length, mips = mine.filter((x) => x[1] === 'generateMipmap').length; if (links || mips) console.log(`    ${links} Programme gebunden, ${mips} Mipmaps`);
    if (profile) console.log(`    Darin: ${inside(profile, t.ts, t.ts + t.dur)}`);
    const slow = mine.filter((x) => x[2] > 4).sort((x, y) => y[2] - x[2]).slice(0, 6); if (slow.length) console.log(`    Grafik: ${slow.map((x) => `${x[1]}${x[4] ? ` ${x[4]}` : ''} ${Math.round(x[2])} ms${x[3] ? ` (${Math.round(x[3] / 1e3)} kB)` : ''}`).join(', ')}`);
  }
  await c.close();
}
await browser.close(); server.close();

/** Woraus eine Aufgabe besteht: Funktionen mit mindestens einem Fünftel ihrer Zeit, von außen nach innen */
function inside(profile, from, to) {
  const N = new Map(profile.nodes.map((n) => [n.id, n])), sum = new Map(); for (const n of profile.nodes) for (const k of n.children ?? []) N.get(k).parent = n.id;
  let time = profile.startTime; profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i]; time += d; if (time < from || time > to) return; const seen = new Set(); let depth = 0; for (let x = id; x; x = N.get(x).parent) depth++; for (let x = id; x; x = N.get(x).parent, depth--) { const k = N.get(x).callFrame.functionName || '(anonym)'; if (seen.has(k)) continue; seen.add(k); const e = sum.get(k) ?? [0, 0]; e[0] += d / 1000; e[1] = Math.max(e[1], depth); sum.set(k, e); } });
  return [...sum].filter(([n, [m]]) => m > (to - from) / 5000 && !/^\(root|^next$|newest|^work$|^build$|^raise/.test(n)).sort((x, y) => x[1][1] - y[1][1]).slice(0, 26).map(([n, [m]]) => `${n} ${Math.round(m)}`).join(' > ');
}
