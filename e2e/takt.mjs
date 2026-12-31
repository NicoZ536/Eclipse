/**
 * Takt beim Laden: längste Blockade des Hauptfadens und Gesamtdauer beim Betreten jedes Gebiets, dazu auf Wunsch ein Vergleichsbild je Gebiet mit festem Startwert und angehaltener Zeit.
 * npm run build && node e2e/takt.mjs [--dist dist] [--q high] [--orte hub,woods,…,strasse,film] [--eilig: ohne Vorarbeit des Helfers] [--vorrat: beim zweiten Besuch an diesem Gerät] [--bilder ordner] [--profil] [--summe 40: die Funktionen mit der meisten Zeit vom Aufbruch bis zur Ankunft, lesbar mit `vite build --minify false`] [--json datei]
 * `film`: der ganze erste Film mit dem Aufbau dahinter, von „Losspielen“ bis zur Übergabe; dort zählt nur die längste Blockade.
 * Gemessen wird ohne Zeichenaufrufe: Die Softwaregrafik zählt nicht, Übersetzen und Hochladen schon. Für Bilder wird wirklich gezeichnet.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dist = resolve(opt('dist', 'dist')), q = opt('q', 'high'), places = opt('orte', 'hub,woods,valtheris,sanctum,ashlands,citadel,strasse').split(','), shots = opt('bilder', ''), hasty = a.includes('--eilig'), stock = a.includes('--vorrat'), wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (shots) mkdirSync(shots, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = createServer((r, s) => { const p = decodeURIComponent(r.url.split('?')[0]); try { const b = readFileSync(join(dist, p === '/' ? 'index.html' : p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }).end(b); } catch { s.writeHead(404).end(); } }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), rows = []; let code = 0;
for (const place of places) {
  const c = await browser.newContext({ viewport: { width: 852, height: 393 } }), p = await c.newPage(); p.on('pageerror', (e) => { code = 1; console.log(`${place}: Fehler`, e.message.slice(0, 300)); });
  await p.addInitScript((blind) => {
    if (blind) { const ext = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const e = ext.call(this, n); if (e && /multi_draw/.test(n)) for (const k in e) if (typeof e[k] === 'function') e[k] = () => {}; return e; }; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; } else { let s = 1; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }
    window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
  }, !shots);
  const arrived = () => p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000, polling: 50 });
  const enter = async () => {
    await p.goto(`http://127.0.0.1:${server.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
    await p.evaluate(([q, first, film]) => { const app = window.__app, spec = app.specOf.bind(app); app.specOf = (r, d, s) => spec(r, d, r === 'hub' ? 7 : s === 11 ? 11 : 5); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.createCharacter('Takt', 'guardian'); if (!first) app.profile.story.flags.prolog_done = 1; app.scoutIn = 0.1; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; if (!film) app.profile.story.flags.film_seen = 1; else app.prolog.prepare(); }, [q, place === 'strasse' || place === 'film', place === 'film']); await wait(1500);
    if (place !== 'hub' && place !== 'strasse' && place !== 'film') { await p.evaluate(() => window.__app.enterHub()); await arrived(); if (!hasty) { await p.evaluate((r) => window.__app.aim(r), place); await p.waitForFunction((r) => window.__app.props.has(r) || window.__app.props.off, place, { timeout: 60000 }).catch(() => console.log(place, 'Helfer nicht fertig')); await wait(500); } }
    else if (!hasty) await p.waitForFunction((r) => window.__app.props.has(r) || window.__app.props.off, place === 'hub' ? 'hub' : 'woods', { timeout: 60000 }).catch(() => console.log(place, 'Helfer nicht fertig'));
  };
  await enter(); if (stock) { /* wie auf einem Gerät, das hier schon war: Der Helfer hat sein Fach abgelegt (app/propStore.ts), die Seite beginnt von vorn */ await p.waitForFunction((r) => (localStorage.getItem('rd-vorrat') ?? '').includes(`${r}|`), place === 'strasse' || place === 'film' ? 'woods' : place, { timeout: 30000 }); await enter(); }
  let cdp = null; if (a.includes('--profil') || a.includes('--summe')) { cdp = await c.newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  const from = await p.evaluate((r) => { const t = performance.now(), app = window.__app; if (r === 'hub') app.enterHub(); else if (r === 'strasse' || r === 'film') app.setOut(); else app.startExpedition(r, 'wanderer'); return t; }, place); await arrived(); const to = await p.evaluate(() => performance.now()); if (cdp && a.includes('--summe')) { totals((await cdp.send('Profiler.stop')).profile); cdp = null; } await wait(1500);
  const long = (await p.evaluate((t) => window.__long.filter((x) => x[0] + x[1] > t), from)).map((x) => x[1]).sort((x, y) => y - x), row = { place, total: Math.round(to - from), max: long[0] ?? 0, over200: long.filter((x) => x > 200).length, long: long.slice(0, 6), programs: await p.evaluate(() => (window.__app.render.gl.info.programs ?? []).map((x) => x.cacheKey).sort()) }; rows.push(row);
  console.log(`${place.padEnd(10)} gesamt ${String(row.total).padStart(6)} ms · längste Blockade ${String(row.max).padStart(5)} ms · über 200 ms: ${row.over200} · ${row.long.join(', ')} · ${row.programs.length} Programme`);
  if (cdp) { const { profile } = await cdp.send('Profiler.stop'); report(profile); }
  if (shots) { // Zeit anhalten: gleiches Bild bei jedem Lauf
    await p.evaluate(() => { const app = window.__app, r = app.render; app.frame = () => {}; document.getElementById('ui').style.display = 'none'; const s = app.session, me = s.state.actors.find((x) => x.id === s.localId); r.stage.figs?.forEach?.((f) => { f.root.visible = false; }); r.fx.reset(); r.rig.snap(s.map.spawn.x, s.map.spawn.z); void me; /* Stimmung ausschwingen, Lichter voll da und im selben Augenblick ihres Flackerns */ for (let i = 0; i < 4; i++) r.env.update(5, r.rig.focus, null, r.rig.cam); r.lights.t = 8; for (let i = 0; i < 80; i++) r.lights.update(1 / 16, r.rig.focus); for (const l of r.lights.dyn) l.intensity = 0; r.deps.u.uTime.value = 10; r.deps.u.uHero.value.set(-999, 0, -999); r.deps.u.uHero2?.value.set(-999, 0, -999); r.gl.shadowMap.needsUpdate = true; if (r.post) r.post.render(r.gl, r.scene, r.rig.cam, 0, 0); else { r.gl.setRenderTarget(null); r.gl.render(r.scene, r.rig.cam); } window.__picture = r.gl.domElement.toDataURL('image/png'); });
    writeFileSync(join(shots, `${place}.png`), Buffer.from((await p.evaluate(() => window.__picture)).split(',')[1], 'base64'));
  }
  await c.close();
}
const file = opt('json', ''); if (file) writeFileSync(file, JSON.stringify(rows)); await browser.close(); server.close(); process.exit(code);

/** Zeit je Funktion über den ganzen Aufbau: samt Aufgerufenem und allein; `(idle)` ist Warten auf Helfer und Grafikkarte */
function totals(profile) {
  const N = new Map(profile.nodes.map((n) => [n.id, n])), all = new Map(), own = new Map(), name = (n) => `${n.callFrame.functionName || '(anonym)'} ${n.callFrame.url.split('/').pop().split('?')[0].replace(/-[\w-]{8}\.js/, '')}:${n.callFrame.lineNumber + 1}`; for (const n of profile.nodes) for (const k of n.children ?? []) N.get(k).parent = n.id;
  profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000, seen = new Set(); own.set(name(N.get(id)), (own.get(name(N.get(id))) ?? 0) + d); for (let x = id; x; x = N.get(x).parent) { const k = name(N.get(x)); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + d); } } });
  const top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, +opt('summe', 40)), A = top(all), O = top(own); for (let i = 0; i < A.length; i++) console.log(`  ${A[i][1].toFixed(0).padStart(6)}  ${A[i][0].slice(0, 52).padEnd(54)}${O[i] ? `${O[i][1].toFixed(0).padStart(6)}  ${O[i][0].slice(0, 60)}` : ''}`);
}
/** Längste Blöcke des Profils mit ihren Funktionen (Zeit samt Aufgerufenem) */
function report(profile) {
  const N = new Map(profile.nodes.map((n) => [n.id, n])); for (const n of profile.nodes) for (const k of n.children ?? []) N.get(k).parent = n.id;
  let time = profile.startTime, cur = null; const blocks = []; profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i]; time += d; const name = N.get(id).callFrame.functionName; if (name === '(idle)' || name === '(root)') { cur = null; return; } if (!cur) blocks.push((cur = { at: time, ms: 0, f: new Map() })); cur.ms += d / 1000; const seen = new Set(); for (let x = id; x; x = N.get(x).parent) { const f = N.get(x).callFrame, k = `${f.functionName || '(anonym)'} ${f.url.split('/').slice(-2).join('/').split('?')[0]}:${f.lineNumber + 1}`; if (!seen.has(k)) { seen.add(k); cur.f.set(k, (cur.f.get(k) ?? 0) + d / 1000); } } });
  for (const x of blocks.filter((x) => x.ms > 100).sort((p, r) => r.ms - p.ms).slice(0, 6)) { console.log(`  Block ${x.ms.toFixed(0)} ms bei ${((x.at - profile.startTime) / 1000).toFixed(0)} ms`); for (const [k, m] of [...x.f].sort((p, r) => r[1] - p[1]).slice(0, +opt('tiefe', '18'))) if (m > 15) console.log(`    ${m.toFixed(0).padStart(5)}  ${k}`); }
}
