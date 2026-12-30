/**
 * Dasselbe Gefecht in zwei Fassungen, Bild für Bild mit festem Startwert und fester Schrittweite: vier Helden, bis zu 24 Gegner, dazu ein Boss. Der Vergleich ist dadurch viel ruhiger als zwei Läufe mit `perf.mjs`.
 * node e2e/gefecht.mjs dist [andererBau] [--bilder 1200] [--region woods] [--gegner 24] [--ort hub] [--dichte 1] [--ohne "css"] [--profil ordner]
 * Zeigt je Fassung die Rechenzeit je Bild (Mitte, p95, p99, höchster Wert), die Arbeit des Browsers (Stil, Umbruch, Malen), Zeichenaufrufe und einen Fingerabdruck der Welt. Gleicher Fingerabdruck heißt gleicher Kampf.
 * `--spitzen 15`: denselben Bau mehrfach nennen; je Bild zählt der kleinste Wert aller Seiten, übrig bleiben die wirklich teuren Bilder samt Anteilen und Ereignissen.
 * Zeichenaufrufe selbst sind stillgelegt. `--profil` schreibt je Fassung ein Profil (Bau mit `--minify false`, dann stehen Namen darin). `--ohne` legt der zuletzt genannten Fassung eine Regel über das Stylesheet, etwa ".floaters{display:none}".
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from './browser.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const DPR = +take('dichte', 1), FRAMES = +take('bilder', 1200), region = take('region', 'woods'), FOES = +take('gegner', 24), place = take('ort', ''), css = take('ohne', ''), TOP = +take('spitzen', 0), profile = take('profil', ''), builds = args.length ? args : ['dist'];
const KINDS = { woods: ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'], valtheris: ['lost', 'cursed_knight', 'ruin_archer', 'soul_eater', 'colossus'], sanctum: ['drowned', 'tide_priest', 'soul_eater', 'mist_witch', 'colossus'], ashlands: ['ember_fiend', 'ash_shaman', 'cursed_knight', 'thorn_beast', 'colossus'], citadel: ['eclipse_acolyte', 'shadow_hunter', 'cursed_knight', 'soul_eater', 'colossus'] };
const servers = await Promise.all(builds.map((outDir) => preview({ configFile: false, base: './', build: { outDir }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-frame-rate-limit', '--disable-gpu-vsync', ...(process.env.JSFLAGS ? ['--no-sandbox', `--js-flags=${process.env.JSFLAGS}`] : [])] });

/** vor dem Spiel: Zufall mit Startwert, Zeichenaufrufe gezählt statt ausgeführt */
function setup() {
  let s = 7; window.__seed = (v) => { s = v; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const G = WebGL2RenderingContext.prototype, C = (window.__zahl = { zeichnen: 0, setzen: 0, laden: 0 }); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) G[k] = () => { C.zeichnen++; };
  for (const k of ['clear', 'blitFramebuffer', 'clearBufferfv', 'clearBufferfi', 'generateMipmap']) G[k] = () => {};
  const ext = G.getExtension; G.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) e[k] = () => { C.zeichnen++; }; return e; };
}
/** Gefecht aufstellen und die Hauptschleife in feste Schritte zwingen */
function stage([kinds, foes, parts]) {
  const app = window.__app, s = app.session; delete s.update; app.arriving = 0; const w = s.world, me = w.actor(s.localId), hub = !foes; window.__seed(11); w.state.mood.danger = hub ? 0 : 1; let k = 0, n = 0;
  if (!hub) for (const c of ['arcanist', 'shade', 'soulcaller']) { const h = w.addPlayer({ ...structuredClone(me.setup), classId: c, name: c, abilities: { arcanist: ['arc_fireball', 'arc_ice_lance', 'arc_chain', 'arc_comet'] }[c] ?? me.setup.abilities, look: { ...me.setup.look, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, w.players.length); h.x = me.x + w.players.length; h.z = me.z; }
  const boss = hub ? null : w.spawnEnemy('hollow_stag', me.x, me.z - 6, { level: 14 }); if (boss) { boss.stats.maxHp *= 60; boss.hp = boss.stats.maxHp; w.state.run.bossId = boss.id; boss.mem.alert = true; }
  const steer = (h, i) => { let t = null, bd = 1e9; for (const f of w.state.actors) if (f.team === 'foes' && !f.dead) { const d = Math.hypot(f.x - h.x, f.z - h.z); if (d < bd) { bd = d; t = f; } } if (t) { i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; } i.mx = Math.sin(n / 45 + h.id) * 0.8; i.mz = Math.cos(n / 45 + h.id) * 0.8; i.buttons = [1, 1, 0, 16, 1, 32, 0, 64, 1, 128, 256, 4][Math.floor(n / 9 + h.id) % 12]; if (hub) i.buttons = 0; };
  app.render.gov.frame = () => 'none'; const sample = app.input.sample.bind(app.input); app.input.sample = (a, b) => { const i = sample(a, b); steer(me, i); return i; };
  const frame = app.frame.bind(app), G = window.__gefecht = { on: false, ms: [], done: null }; let sum = 0;
  /* Anteile: Verschachteltes zählt nur innen */
  let inner = 0, cur = {}; const timed = (o, name, part) => { const g = o?.[name]; if (!g) return; o[name] = function (...x) { const outer = inner, t = performance.now(); inner = 0; try { return g.apply(this, x); } finally { const d = performance.now() - t; cur[part] = (cur[part] ?? 0) + d - inner; inner = outer + d; } }; };
  if (parts) { const r = app.render; timed(w, 'step', 'sim'); timed(r, 'frame', 'bild'); timed(r, 'handle', 'ereignisse'); timed(r.stage, 'sync', 'figuren'); timed(r.env, 'update', 'umgebung'); timed(r.fx, 'update', 'effekte'); timed(r.post, 'render', 'zeichnen'); timed(r, 'warmUp', 'vorwärmen'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app, 'emit', 'anzeige'); timed(app.input, 'sample', 'eingabe'); timed(app, 'save', 'speichern'); const on = app.onSim.bind(app); app.onSim = (e, x) => { (cur.arten ??= []).push(e.type + (e.look ? ':' + e.look : '')); on(e, x); }; }
  G.act = () => {
    n++; for (const h of w.players) { h.hp = h.stats.maxHp; h.downed = false; if (h !== me) steer(h, w.inputs.get(h.id)); }
    if (!hub && n % 12 === 1) { let c = w.state.actors.filter((x) => x.team === 'foes' && !x.dead).length; for (; c < foes; c++) { const g = k * 2.4; w.spawnEnemy(kinds[k++ % kinds.length], me.x + Math.sin(g) * 6, me.z + Math.cos(g) * 6, { level: 14, elite: k % 7 ? [] : undefined }).mem.alert = true; } }
  };
  app.frame = () => { if (G.on === false) return; G.act(); cur = {}; inner = 0; const t = performance.now(); frame(1 / 60); const d = performance.now() - t; if (!G.left) return; G.ms.push(d); G.teile.push(cur); for (const a of w.state.actors) sum = (sum * 1.000001 + a.x * 3 + a.z * 7 + a.hp) % 1e9; if (!--G.left) { G.on = false; G.sum = sum; G.done(); } };
  G.run = (count) => new Promise((ok) => { G.ms = []; G.teile = []; G.left = count; G.on = true; G.done = ok; });
}
const EVENTS = { FireAnimationFrame: 'bild', UpdateLayoutTree: 'stil', Layout: 'umbruch', PrePaint: 'malen', Paint: 'malen', Layerize: 'malen', Commit: 'malen', MinorGC: 'müll', MajorGC: 'müll' }, sum = (l) => l.reduce((a, b) => a + b, 0), q = (l, p) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))];
async function open(i) {
  const c = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: DPR }), page = await c.newPage(), cdp = await c.newCDPSession(page); page.on('pageerror', (e) => console.log('Seitenfehler', builds[i], e.message)); page.setDefaultTimeout(90000);
  await page.addInitScript(setup); await page.goto(`http://127.0.0.1:${servers[i].httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title'); await page.mouse.click(5, 5);
  await page.evaluate((r) => { const app = window.__app; app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); app.createCharacter('Torvald', 'guardian'); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.profile.characters[0].level = 16; app.render.gov.scale = 0.5; app.render.resize(); /* bis zur Aufstellung steht die Welt, sonst hinge der Kampf an der Ladezeit */ const f = app.frame.bind(app); app.frame = (dt) => { if (app.session && !window.__gefecht) app.session.update = () => {}; f(dt); }; if (r === 'hub') return app.enterHub(); const seed = 4711; app.specOf = ((f) => (a, b, _s, d) => f.call(app, a, b, seed, d))(app.specOf); app.begin(r, 'wanderer'); }, place || region);
  await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up && !window.__app.loader.busy); if (css && i === builds.length - 1) await page.addStyleTag({ content: css }); await page.evaluate(stage, [KINDS[region] ?? KINDS.woods, place === 'hub' ? 0 : FOES, TOP > 0]); return { page, cdp, ms: [], teile: [], zeichnen: 0, per: {} };
}
const pages = []; for (const i of builds.keys()) pages.push(await open(i)); for (const p of pages) { await p.page.evaluate(() => window.__gefecht.run(300)); await p.cdp.send('HeapProfiler.collectGarbage'); }
/* Die Fassungen wechseln sich alle paar Bilder ab: Was den Rechner gerade bremst, trifft beide gleich. */
const list = [], first = pages[0].cdp; first.on('Tracing.dataCollected', (e) => { for (const x of e.value) if (EVENTS[x.name] || x.name === 'fassung' || x.name.startsWith('fassung')) list.push(x); }); await first.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['-*', 'devtools.timeline', 'v8', 'blink.user_timing'] } });
if (profile) for (const p of pages) { await p.cdp.send('Profiler.enable'); await p.cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await p.cdp.send('Profiler.start'); }
for (const [i, p] of pages.entries()) await p.page.evaluate((i) => performance.mark(`fassung${i}`), i);
const BLOCK = 15; for (let k = 0; k < FRAMES / BLOCK; k++) for (const p of k % 2 ? [...pages].reverse() : pages) { const r = await p.page.evaluate(async (n) => { const C = window.__zahl, a = C.zeichnen; await window.__gefecht.run(n); const G = window.__gefecht; return { ms: G.ms, teile: G.teile, sum: G.sum, zeichnen: C.zeichnen - a, akteure: window.__app.session.state.actors.length }; }, BLOCK); p.ms.push(...r.ms); p.teile.push(...r.teile); p.zeichnen += r.zeichnen; p.sum = r.sum; p.akteure = r.akteure; }
if (profile) { mkdirSync(profile, { recursive: true }); for (const [i, p] of pages.entries()) writeFileSync(`${profile}/fassung${i}.cpuprofile`, JSON.stringify((await p.cdp.send('Profiler.stop')).profile)); }
const end = new Promise((ok) => first.once('Tracing.tracingComplete', ok)); await first.send('Tracing.end'); await end;
const f = (v, n = 2) => (v ?? 0).toFixed(n);
for (const [i, p] of pages.entries()) {
  const own = list.find((e) => e.name === `fassung${i}`); for (const e of list) { const k = EVENTS[e.name]; if (k && e.ph === 'X' && e.tid === own?.tid && e.pid === own.pid) p.per[k] = (p.per[k] ?? 0) + (e.tdur ?? e.dur) / 1000 / FRAMES; }
  // Rechenzeit des Fadens statt Uhrzeit, wenn sich jedes Bild wiederfindet: Fremde Last zählt dann nicht mit
  const frames = list.filter((e) => e.name === 'FireAnimationFrame' && e.tid === own?.tid && e.pid === own.pid).sort((x, y) => x.ts - y.ts).map((e) => (e.tdur ?? e.dur) / 1000).filter((v) => v > 1.2); if (frames.length === FRAMES) p.ms = frames; else console.log(`(Uhrzeit: ${frames.length} von ${FRAMES} Bildern in der Aufzeichnung)`);
  const l = p.ms; console.log(`${builds[i]}${css && i === builds.length - 1 ? ` mit ${css}` : ''}\n  je Bild: Mittel ${f(sum(l) / l.length)}  Mitte ${f(q(l, 0.5))}  p95 ${f(q(l, 0.95))}  p99 ${f(q(l, 0.99))}  höchstens ${f(q(l, 1))} ms, über 8 ms: ${l.filter((v) => v > 8).length}\n  Browser: Stil ${f(p.per.stil)}  Umbruch ${f(p.per.umbruch)}  Malen ${f(p.per.malen)}  Müllabfuhr ${f(p.per['müll'])} ms, ${f(p.zeichnen / l.length, 1)} Aufrufe, ${p.akteure} Akteure, Welt ${f(p.sum, 3)}`);
}
if (pages.length === 2) { const [a, b] = pages, d = a.ms.map((v, k) => b.ms[k] - v).sort((x, y) => x - y), block = []; for (let k = 0; k < FRAMES; k += BLOCK) block.push(sum(b.ms.slice(k, k + BLOCK)) / sum(a.ms.slice(k, k + BLOCK)) - 1); block.sort((x, y) => x - y); console.log(`Unterschied je Bild: Mitte ${f(q(d, 0.5))} ms; je Abschnitt von ${BLOCK} Bildern Mitte ${f(q(block, 0.5) * 100, 1)} %, mittlere Hälfte ${f(q(block, 0.25) * 100, 1)} bis ${f(q(block, 0.75) * 100, 1)} %`); }
if (TOP) {
  const best = pages[0].teile.map((_, k) => { const o = { k, arten: pages[0].teile[k].arten ?? [], teile: {}, ms: 0 }; for (const n of new Set(pages.flatMap((p) => Object.keys(p.teile[k])))) if (n !== 'arten') o.ms += o.teile[n] = Math.min(...pages.map((p) => p.teile[k][n] ?? 0)); return o; }), ms = best.map((b) => b.ms), whole = {}; for (const b of best) for (const n in b.teile) whole[n] = (whole[n] ?? 0) + b.teile[n] / FRAMES;
  console.log(`Kleinster Wert je Teil über ${pages.length} Seiten: Mittel ${f(sum(ms) / FRAMES)}  Mitte ${f(q(ms, 0.5))}  p95 ${f(q(ms, 0.95))}  p99 ${f(q(ms, 0.99))}  höchstens ${f(q(ms, 1))} ms`); const line = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).filter((x) => x[1] > 0.05).map(([n, v]) => `${n} ${f(v)}`).join('  '); console.log('  im Mittel:', line(whole));
  for (const b of [...best].sort((x, y) => y.ms - x.ms).slice(0, TOP)) { const kinds = {}; for (const a of b.arten) kinds[a] = (kinds[a] ?? 0) + 1; console.log(`  Bild ${b.k}: ${f(b.ms)} ms  ${line(b.teile)}  | ${Object.entries(kinds).map(([n, c]) => (c > 1 ? `${n}×${c}` : n)).join(' ')}`); }
}
await browser.close(); for (const s of servers) await s.close(); process.exit(0);
