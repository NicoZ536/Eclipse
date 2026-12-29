/**
 * Leistungsmessung auf dem Hauptfaden, etwa eine Minute: Rechenzeit je Bild und Teil, lange Aufgaben samt Ursache, Speichermüll, Stil/Layout/Malen, Ebenen.
 * npx vite build && node e2e/perf.mjs [--dist dist] [--drossel 4] [--sek 4] [--szenen woods,boss,hub,boni] [--quer] [--json ziel.json] [--jedes 6] [--profil woods --ziel ordner] [--bild ordner]
 * Koop mit vier Spielern am lokalen Spielserver: node e2e/perf.mjs --szenen koop [--fertig: vorhandenen Bau samt Dienst benutzen]. `--boss`: der Hohle Hirsch und zwölf statt 22 Gegner. Dauert mit Bau und Beitritt rund zwei Minuten länger, darum nicht in der Standardliste.
 * Zeichenaufrufe sind stillgelegt: Ohne Grafikkarte sagten sie nichts über ein Telefon und verdeckten den Rest. `bild` bleibt darum die reine Rechenzeit des Zeichenteils.
 * Gezeichnet wird nur jedes sechste Bild (`--jedes 1` für alle): Hier geht es um Simulation, Oberfläche, Ton und Speichern.
 * Auf belegten Rechnern mehrmals laufen lassen und den Median nehmen; gezählte Größen (Schreibzugriffe, erzwungene Layouts, Müll) sind stabiler als Zeiten. `muellMBjeS` rechnet die Heapgröße am Anfang und Ende mit ein; `null` heißt nicht messbar.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { PASSWORD, buildAll, depart, devices, game, steer, together, until, wait } from './spielserver.mjs';

const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const dist = resolve(opt('dist', 'dist')), SLOW = +opt('drossel', '4'), SEC = +opt('sek', '4'), ALL = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'boss', 'hub', 'boni'], scenes = opt('szenen', ALL.join()).split(','), profile = opt('profil', ''), shots = opt('bild', '');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); try { const f = join(dist, p === '/' ? 'index.html' : p); if (!f.startsWith(dist)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

/** Läuft in der Seite vor dem Spiel. */
function probe() {
  const GL = WebGL2RenderingContext.prototype, C = (window.__gl = { aufrufe: 0, dreiecke: 0, setzen: 0, puffer: 0 }), tri = (m, n) => (m === 4 ? n / 3 : 0);
  for (const [k, n] of Object.entries({ drawElements: (m, c) => tri(m, c), drawArrays: (m, _, c) => tri(m, c), drawElementsInstanced: (m, c, _t, _o, i) => tri(m, c) * i, drawArraysInstanced: (m, _, c, i) => tri(m, c) * i, drawRangeElements: (m, _s, _e, c) => tri(m, c) })) GL[k] = (...x) => { C.aufrufe++; C.dreiecke += n(...x); };
  for (const k of ['clear', 'blitFramebuffer', 'clearBufferfv', 'clearBufferfi', 'generateMipmap']) GL[k] = () => {}; // auch sie rechnet hier der Hauptprozessor, das Spiel käme nicht über wenige Bilder je Sekunde
  const ext = GL.getExtension; GL.getExtension = function (nm) { const e = ext.call(this, nm); if (e && nm === 'WEBGL_multi_draw') for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) e[k] = (m, ...x) => { C.aufrufe++; const el = /Elements/.test(k), c = el ? x[0] : x[2]; if (m === 4 && c?.length) for (const v of c) C.dreiecke += v / 3; }; return e; };
  for (const k of ['uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv', 'uniformMatrix3fv', 'uniformMatrix4fv', 'useProgram', 'bindTexture', 'bindVertexArray']) { const g = GL[k]; GL[k] = function (...x) { C.setzen++; return g.apply(this, x); }; }
  const P = (window.__probe = { on: false, frames: [], cur: null, writes: 0, decodes: 0, decoded: 0 });
  const setItem = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (P.on) P.writes += v.length; return setItem.call(this, k, v); };
  const decode = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...x) { const p = decode.apply(this, x); if (P.on) { P.decodes++; void p.then((b) => { P.decoded += b.length * b.numberOfChannels * 4; }, () => {}); } return p; };
  /** Zeit eines Teils dem laufenden Bild zuschlagen; Verschachteltes zählt nur innen */
  let open = 0; const timed = (o, name, part) => { const f = o[name].bind(o); o[name] = (...x) => { const outer = open, t = performance.now(); open = 0; try { return f(...x); } finally { const d = performance.now() - t; if (P.on) { const c = (P.cur ??= {}); c[part] = (c[part] ?? 0) + d - open; } open = outer + d; } }; };
  P.session = () => { const s = window.__app.session; if (!s || s.__timed) return; s.__timed = true; timed(s, 'update', 'sim'); const up = s.update; let n = 0; s.update = (dt, i) => { P.act?.(s, i, n++); up(dt, i); }; };
  P.arm = (thin) => {
    const app = window.__app, draw = app.render.frame.bind(app.render); let n = 0; if (thin > 1) app.render.frame = (s, dt) => { if (n++ % thin === 0) draw(s, dt); };
    timed(app.render, 'frame', 'bild'); timed(app.render, 'handle', 'bild'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app.input, 'sample', 'eingabe'); timed(app, 'emit', 'anzeige'); timed(app, 'save', 'speichern'); timed(app, 'watchRun', 'sonst'); timed(app.store, 'save', 'speichern'); timed(app.render, 'setLevel', 'welt');
    const frame = app.frame.bind(app); app.frame = (dt) => { P.session(); const t = performance.now(); if (P.on) P.cur = {}; frame(dt); if (P.on && P.cur) { P.frames.push({ t, ms: performance.now() - t, ...P.cur, gl: { ...C } }); P.cur = null; } };
  };
}
/** Spielstand eines langen Spielers: drei Charaktere mit vollem Gepäck */
function veteran() {
  const app = window.__app; for (const [n, c] of [['Torvald', 'guardian'], ['Elowen', 'arcanist'], ['Nyxa', 'shade']]) app.createCharacter(n, c); const p = app.profile; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown'];
  for (const c of p.characters) { c.level = 16; for (let i = 0; i < 90; i++) c.inventory.push({ id: `${c.id}-${i}`, base: 'g_plate', slot: ['weapon', 'chest', 'ring'][i % 3], name: `Beinernes Erbstück der Dämmerung ${i}`, rarity: 'rare', itemLevel: 14, icon: 'ring', affixes: [{ id: 'crit', stat: 'critChance', value: 0.034 }, { id: 'hp', stat: 'maxHp', value: 41 }, { id: 'power', stat: 'power', value: 7.2 }, { id: 'cdr', stat: 'cdr', value: 0.05 }], upgrade: 2, value: 140, locked: false }); }
  p.activeCharacter = p.characters[0].id;
}
/** Dichter Kampf: hält die Gegnerzahl und spielt die Figur */
function fight(o) {
  const P = window.__probe, s = window.__app.session, w = s.world; P.session(); const ids = o.foes; let k = 0; w.state.mood.danger = 1;
  if (o.boss) { const me = w.actor(s.localId), b = w.spawnEnemy(o.boss, me.x, me.z - 5, { level: 14 }); b.stats.maxHp *= 40; b.hp *= 40; w.state.run.bossId = b.id; b.mem.alert = true; }
  P.act = (_, i, n) => {
    if (n % 90 === 45) { window.__app.dirty = true; window.__app.saveIn = 0.001; } // sonst nur alle 15 s, hier oft genug zum Messen
    const me = w.actor(s.localId); if (!me) return; for (const h of w.state.actors) if (h.team === 'heroes') { h.hp = h.stats.maxHp; h.downed = false; } const foes = w.state.actors.filter((x) => x.team === 'foes' && !x.dead);
    if (!o.boss && n % 12 === 0) for (let c = foes.length; c < 22; c++) { const an = k * 2.4; w.spawnEnemy(ids[k++ % ids.length], me.x + Math.sin(an) * 6, me.z + Math.cos(an) * 6, { level: 14, elite: k % 7 ? [] : undefined }).mem.alert = true; }
    let t = null, bd = 1e9; for (const f of foes) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { bd = d; t = f; } } if (t) { i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; } i.mx = Math.sin(n / 45) * 0.8; i.mz = Math.cos(n / 45) * 0.8; i.buttons = [1, 1, 0, 16, 1, 32, 0, 64, 1, 128, 256, 4][Math.floor(n / 9) % 12];
  };
}
/** Aufstieg und Segenwahl im Wechsel; die Karte wird nach einer Sekunde angetippt */
function boons() {
  const s = window.__app.session, w = s.world, step = w.step.bind(w); let n = 0, id = '';
  const list = [['Glut', 'fire'], ['Frost', 'ice'], ['Schatten', 'shadow']].map(([label, tone]) => ({ id: tone, label, tone, icon: tone, desc: 'Deine Treffer hinterlassen für vier Sekunden eine Spur.' }));
  // Allein hält die Welt während der Wahl an, darum schließt eine Uhr und nicht der nächste Schritt
  const close = () => { document.querySelector('.gift')?.click(); setTimeout(() => s.out.push({ type: 'dialogClose', playerId: s.localId, id }), 300); };
  w.step = (dt) => { step(dt); if (++n % 100 !== 30) return; w.emit({ type: 'levelup', actorId: s.localId, level: 17 }); w.emit({ type: 'dialog', playerId: s.localId, dialog: { id: (id = `boon_mess${n}`), kind: 'boon', title: 'Ein neuer Segen', text: 'Wähle einen Segen für diesen Lauf.', options: list } }); setTimeout(close, 900); };
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const wide = a.includes('--quer'), errors = []; let page, cdp;
/** Das gemessene Telefon */
async function phone(url, headers) {
  const c = await browser.newContext({ viewport: wide ? { width: 852, height: 393 } : { width: 800, height: 393 }, hasTouch: true, isMobile: true, extraHTTPHeaders: headers }); page = await c.newPage(); cdp = await c.newCDPSession(page);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/40[14]/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(probe); await page.goto(url); await until(page, () => window.__app?.screen === 'title', null, 60000);
  await page.evaluate(() => { const r = window.__app.render; window.__app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); r.gov.frame = () => 'none'; r.gov.scale = 0.5; r.resize(); }); await page.mouse.click(5, 5); await page.evaluate((n) => window.__probe.arm(n), +opt('jedes', '6'));
}

// ---- Aufzeichnung
const EVENTS = { UpdateLayoutTree: 'stil', Layout: 'layout', PrePaint: 'malen', Paint: 'malen', Layerize: 'malen', Commit: 'malen', MinorGC: 'gc', MajorGC: 'gc' };
async function trace(work) {
  const list = []; const add = (e) => list.push(...e.value); cdp.on('Tracing.dataCollected', add); await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['-*', 'devtools.timeline', 'v8', 'blink.user_timing', 'disabled-by-default-devtools.timeline', ...(STYLE ? ['disabled-by-default-blink.debug', 'disabled-by-default-devtools.timeline.invalidationTracking'] : [])] } });
  await work(); const end = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok)); await cdp.send('Tracing.end'); await end; cdp.off('Tracing.dataCollected', add); return list;
}
/** `--anzeige`: Wer schreibt wie oft in die Oberfläche? Zahl der Änderungen je Bild und Element, dazu die Ereignisse des Browsers einzeln. */
const STYLE = a.includes('--stil'); // `--stil`: Welche Regeln des Stylesheets kosten? Zahl der neu gerechneten Elemente, wer sie auslöst und die teuersten Selektoren; die Zählung selbst macht alles langsamer
const WATCH = a.includes('--anzeige'), watch = () => {
  const W = (window.__writes = {}), name = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return e ? `${e.tagName.toLowerCase()}.${(e.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')} < ${(e.parentElement?.getAttribute('class') ?? '').split(' ')[0]}` : '?'; };
  window.__watcher = new MutationObserver((l) => { for (const m of l) { const k = `${m.attributeName ?? m.type} ${name(m.target)}`; W[k] = (W[k] ?? 0) + 1; } }); window.__watcher.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  for (const k of ['drawImage', 'fill', 'stroke', 'clearRect', 'fillRect', 'fillText']) { const p = CanvasRenderingContext2D.prototype, f = p[k]; p[k] = function (...x) { const n = `canvas.${k} ${name(this.canvas)}`; W[n] = (W[n] ?? 0) + 1; return f.apply(this, x); }; }
};
const q = (l, p) => { const s = [...l].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; }, r1 = (v) => Math.round(v * 10) / 10, sum = (l) => l.reduce((x, y) => x + y, 0);
async function measure(name) {
  if (opt('dazu')) await page.evaluate(opt('dazu')); // Gegenprobe: etwas abschalten und den Unterschied messen
  if (WATCH) await page.evaluate(watch);
  await page.waitForTimeout(+opt('vorlauf', '2') * 1000); await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW }); await page.waitForTimeout(1200);
  if (profile === name) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
  let heap; const used = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const ev = await trace(async () => { heap = [await used()]; await page.evaluate(() => { const P = window.__probe; P.frames = []; P.writes = P.decodes = P.decoded = 0; P.on = true; performance.mark('messung', { detail: P.zero = performance.now(), startTime: P.zero }); }); await page.waitForTimeout(SEC * 1000); await page.evaluate(() => { window.__probe.on = false; performance.mark('messung_ende'); }); heap.push(await used()); });
  if (profile === name) { await writeFile(opt('ziel', '.') + `/${name}.cpuprofile`, JSON.stringify((await cdp.send('Profiler.stop')).profile)); await writeFile(opt('ziel', '.') + `/${name}.heapprofile`, JSON.stringify((await cdp.send('HeapProfiler.stopSampling')).profile)); }
  const d = await page.evaluate(() => { const { frames, writes, zero, decodes, decoded } = window.__probe; return { frames, writes, zero, decodes, decoded }; }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  // Rechenzeit des Fadens (`tdur`) statt Uhrzeit: Fremde Last auf dem Rechner zählt dann nicht mit
  const mark = ev.find((e) => e.name === 'messung'), till = ev.find((e) => e.name === 'messung_ende').ts, tid = mark.tid, /* nur das Messfenster: die Aufzeichnung läuft länger */ near = ev.filter((e) => e.tid === tid && e.pid === mark.pid && e.ph === 'X' && e.ts >= mark.ts && e.ts < till).sort((x, y) => x.ts - y.ts), cost = (e) => (e.tdur ?? e.dur) / 1000, clock = (e) => (e.ts - mark.ts) / 1000 + d.zero;
  if (profile === name) await writeFile(opt('ziel', '.') + `/${name}.bilder.json`, JSON.stringify({ ab: mark.ts, null: d.zero, bilder: d.frames })); // dieselbe Uhr wie im Profil: So lassen sich die teuren Bilder einzeln nachschlagen
  const per = {}, gc = [], n = d.frames.length || 1, js = near.filter((e) => e.name === 'FireAnimationFrame'), all = js.map(cost).filter((v) => v > 0.05); let forced = 0, garbage = 0, last = heap[0], layouts = 0, k = 0;
  for (const e of near) {
    const part = EVENTS[e.name]; if (!part) continue; per[part] = (per[part] ?? 0) + cost(e);
    if (e.name === 'Layout') { layouts++; while (k < js.length && js[k].ts + js[k].dur < e.ts) k++; if (js[k] && e.ts >= js[k].ts) forced++; }
    if (part === 'gc') { gc.push(cost(e)); const b = e.args?.usedHeapSizeBefore; if (b > last) garbage += b - last; last = e.args?.usedHeapSizeAfter ?? last; }
  }
  if (heap[1] > last) garbage += heap[1] - last; // Rest seit der letzten Sammelpause
  const parts = {}; for (const f of d.frames) for (const k in f) if (k !== 't' && k !== 'ms' && k !== 'gl') (parts[k] ??= []).push(f[k]);
  const own = d.frames.map((f) => f.ms - (f.bild ?? 0)), tasks = near.filter((e) => e.name === 'RunTask' && cost(e) > 50).sort((x, y) => cost(y) - cost(x));
  const why = (e) => { const t = clock(e), f = d.frames.find((x) => x.t >= t - 0.5 && x.t < t + e.dur / 1000), inner = {}; for (const x of near) if (x.ts >= e.ts && x.ts < e.ts + e.dur && x !== e && cost(x) > 8 && !/RunTask|FireAnimationFrame|FunctionCall/.test(x.name)) inner[x.name] = Math.round((inner[x.name] ?? 0) + cost(x)); return { ms: Math.round(cost(e)), ...(f ? Object.fromEntries(Object.entries(f).filter(([k, v]) => k !== 't' && k !== 'ms' && k !== 'gl' && v > 6).map(([k, v]) => [k, Math.round(v)])) : { außerhalb: true }), ...inner }; };
  const gl = {}; if (n > 1) for (const k in d.frames[0].gl) gl[k] = Math.round((d.frames[n - 1].gl[k] - d.frames[0].gl[k]) / (n - 1));
  if (WATCH) {
    const kinds = {}; for (const e of near) if (EVENTS[e.name]) { const k = (kinds[e.name] ??= [0, 0]); k[0]++; k[1] += cost(e); }
    console.log('Browser je Bild (Zahl, ms):', Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.map((x) => +(x / n).toFixed(3))]))); const w = await page.evaluate(() => window.__writes);
    console.log('Änderungen je Bild:\n' + Object.entries(w).sort((x, y) => y[1] - x[1]).slice(0, 45).map(([k, v]) => `  ${(v / n).toFixed(2)}  ${k}`).join('\n'));
  }
  if (STYLE) {
    const trees = near.filter((e) => e.name === 'UpdateLayoutTree'), els = trees.map((e) => e.args?.elementCount ?? 0), sel = new Map(); for (const e of ev) if (e.name === 'SelectorStats') for (const s of e.args?.selector_stats?.selector_timings ?? []) { const o = sel.get(s.selector) ?? [0, 0, 0]; o[0] += s['elapsed (us)'] ?? 0; o[1] += s.match_attempts ?? 0; o[2] += s.match_count ?? 0; sel.set(s.selector, o); }
    const why = new Map(); for (const e of ev) if (/Invalidation/.test(e.name) && e.args?.data) { const x = e.args.data, k = `${e.name.replace('InvalidationTracking', '')} ${x.nodeName ?? ''} ${x.reason ?? ''} ${x.extraData ?? ''} ${x.changedClass ?? x.changedAttribute ?? x.changedPseudo ?? ''} ${(x.selectors ?? []).slice(0, 2).map((s) => s.selector).join(' | ')}`; why.set(k, (why.get(k) ?? 0) + 1); }
    console.log('Auslöser je Bild:\n' + [...why].sort((x, y) => y[1] - x[1]).slice(0, 30).map(([k, v]) => `  ${(v / n).toFixed(2)}  ${k.slice(0, 220)}`).join('\n'));
    console.log(`Stil: ${(sum(els) / n).toFixed(1)} Elemente je Bild, höchstens ${Math.max(0, ...els)}`); console.log([...sel].sort((x, y) => y[1][0] - x[1][0]).slice(0, 25).map(([k, v]) => `  ${(v[0] / n).toFixed(1).padStart(6)} µs  ${(v[1] / n).toFixed(1).padStart(6)} Versuche  ${(v[2] / n).toFixed(1).padStart(5)} Treffer  ${k.slice(0, 150)}`).join('\n'));
  }
  const out = { szene: name, bilder: n, zeichnen: gl, rechenzeit: { p50: r1(q(all, 0.5)), p95: r1(q(all, 0.95)), p99: r1(q(all, 0.99)), max: r1(Math.max(0, ...all)) }, ohneBild: { p50: r1(q(own, 0.5)), p95: r1(q(own, 0.95)), p99: r1(q(own, 0.99)), max: r1(Math.max(0, ...own)) },
    teile: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { mittel: +(sum(v) / n).toFixed(2), p99: r1(q([...v, ...Array(Math.max(0, n - v.length)).fill(0)], 0.99)), max: r1(Math.max(...v)) }])),
    jeBild: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, +(v / n).toFixed(2)])), layouts: +(layouts / n).toFixed(2), erzwungen: +(forced / n).toFixed(2), muellMBjeS: garbage > 0 ? r1(garbage / SEC / 1e6) : null, sammelpausen: { zahl: gc.length, max: r1(Math.max(0, ...gc)) }, geschriebenKB: r1(d.writes / 1024), klaengeDekodiert: { zahl: d.decodes, MB: r1(d.decoded / 1e6) }, lang: { zahl: tasks.length, ursachen: tasks.slice(0, 6).map(why) } };
  if (opt('danach')) console.log('danach:', await page.evaluate(opt('danach')));
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); out.ebenen = await layers(); return out;
}
/** Fläche der zusammengesetzten Ebenen über dem Spielbild, in Bildschirmgrößen */
async function layers() {
  let list = []; const on = (e) => { if (e.layers) list = e.layers; }; cdp.on('LayerTree.layerTreeDidChange', on); await cdp.send('LayerTree.enable'); await page.waitForTimeout(250); await cdp.send('LayerTree.disable'); cdp.off('LayerTree.layerTreeDidChange', on);
  const v = page.viewportSize(), area = v.width * v.height, l = list.filter((x) => x.drawsContent && !x.invisible); return { zahl: l.length, flaeche: +(sum(l.map((x) => x.width * x.height)) / area).toFixed(2) };
}
const enter = async (region) => { await page.evaluate(async (r) => { window.__probe.act = null; const a = window.__app, t = performance.now(); r === 'hub' ? a.enterHub() : a.startExpedition(r, 'wanderer'); while (a.screen === 'loading') await new Promise((ok) => setTimeout(ok, 5)); window.__entered = performance.now() - t; }, region); await page.waitForFunction(() => !window.__app.curtain?.up); await page.waitForTimeout(1500); };
const FOES = { woods: ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'], valtheris: ['lost', 'cursed_knight', 'ruin_archer', 'soul_eater', 'colossus'], sanctum: ['drowned', 'tide_priest', 'soul_eater', 'mist_witch', 'colossus'], ashlands: ['ember_fiend', 'ash_shaman', 'cursed_knight', 'thorn_beast', 'colossus'], citadel: ['eclipse_acolyte', 'shadow_hunter', 'cursed_knight', 'soul_eater', 'colossus'] };
/** Kämpft gegen den nächsten Gegner, auf dem gemessenen Gerät wie bei den Gefährten */
function brawl() {
  const act = (i, s, n) => { const me = s.state.actors.find((x) => x.id === s.localId); if (!me) return; let t = null, bd = 1e9; for (const f of s.state.actors) if (f.team === 'foes' && !f.dead) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { bd = d; t = f; } } if (t) { i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; } i.mx = Math.sin(n / 45 + s.localId) * 0.8; i.mz = Math.cos(n / 45 + s.localId) * 0.8; i.buttons = [1, 1, 0, 16, 1, 32, 0, 64, 1, 128, 256, 4][Math.floor(n / 9) % 12]; };
  const P = window.__probe; if (!P) { window.__act = act; return; } P.session(); P.act = (s, i, n) => act(i, s, n);
  // Empfang läuft zwischen den Bildern und steht darum in einem eigenen Posten
  const t = window.__app.line.t; P.net = []; for (const k of ['onFast', 'onReliable']) { const f = t[k].bind(t); t[k] = (m) => { const from = performance.now(); f(m); if (P.on) P.net.push([performance.now() - from, m.length]); }; }
}
/** Vier Spieler in einer Mission am echten Dienst; gemessen wird das Gerät des Ersten, die anderen zeichnen nicht. */
async function coop() {
  await buildAll(a.includes('--fertig')); const g = await game(); await g.start(); let fill, busy = false;
  try {
    const join = async (p, name, cls) => { const r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); if (!r.ok) throw new Error(r.message); await p.evaluate(([n, c]) => window.__app.createCharacter(n, c), [name, cls]); };
    await phone(`${g.url}?debug`, { 'x-forwarded-for': '10.0.0.99' }); const d = devices(browser, g, '/'), mates = []; await until(page, () => window.__app.account.state.status !== 'checking'); await join(page, 'Astra', 'guardian');
    for (const [n, c] of [['Boreas', 'arcanist'], ['Cyra', 'shade'], ['Doran', 'soulcaller']]) { const p = await d.device(n); await p.evaluate(() => { window.__app.render.frame = () => {}; }); await join(p, n, c); mates.push(p); }
    await together([page, ...mates]); await depart([page, ...mates]); await g.act({ do: 'calm' }); await g.act({ do: 'gather', name: 'Astra' });
    for (const p of mates) { await steer(p); await p.evaluate(brawl); } await page.evaluate(brawl); const top = async () => { if (busy) return; busy = true; await g.act({ do: 'horde', count: a.includes('--boss') ? 12 : 22 }).catch(() => {}); busy = false; }; if (a.includes('--boss')) await g.act({ do: 'js', code: "const p=w.players[0],e=w.spawnEnemy('hollow_stag',p.x+5,p.z-4,{level:6});e.stats.maxHp=e.hp=1e7;w.state.run.bossId=e.id;return 1" }); await top(); fill = setInterval(top, 400);
    const r = await measure('koop'), n = await page.evaluate(() => { const s = window.__app.session.state.actors; return { helden: s.filter((x) => x.kind === 'player').length, gegner: s.filter((x) => x.team === 'foes' && !x.dead).length, net: window.__probe.net }; }), ms = n.net.map((x) => x[0]);
    errors.push(...d.errors); return { ...r, helden: n.helden, gegner: n.gegner, empfang: { zahl: ms.length, KB: r1(sum(n.net.map((x) => x[1])) / 1024), mittel: +(sum(ms) / (ms.length || 1)).toFixed(2), p99: r1(q(ms, 0.99)), max: r1(Math.max(0, ...ms)) } };
  } finally { clearInterval(fill); while (busy) await wait(50); await page?.context().close(); page = null; await g.close(); }
}
const BOSS = 'hollow_stag', results = [], from = Date.now();
for (const s of scenes) {
  if (s === 'koop') { const r = await coop(); results.push(r); console.log(JSON.stringify(r)); continue; }
  if (!page) { await phone(`http://127.0.0.1:${server.address().port}/?debug`); await page.evaluate(veteran); }
  await enter(s === 'boss' || s === 'boni' ? 'woods' : s); if (s !== 'hub') await page.evaluate(fight, { boss: s === 'boss' ? BOSS : null, foes: FOES[s] ?? FOES.woods }); if (s === 'boni') await page.evaluate(boons);
  const r = await measure(s); results.push(r); console.log(JSON.stringify(r));
}
if (errors.length) console.log('Fehler:', errors); console.log(`${Math.round((Date.now() - from) / 1000)} s, Drossel ${SLOW}`); if (opt('json')) await writeFile(opt('json'), JSON.stringify(results, null, 1));
await browser.close(); server.close(); process.exit(errors.length ? 1 : 0);
