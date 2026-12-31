/**
 * Arbeit des Hauptfadens in WebKit (JavaScriptCore) und Chromium (V8): derselbe Ablauf, Bild für Bild mit festem Startwert und fester Schrittweite, am gebauten Spiel. Zeichenaufrufe sind stillgelegt, denn hier zeichnet der Prozessor.
 *
 *   npx vite build --minify false --outDir <bau>        (Namen bleiben lesbar)
 *   node e2e/hauptfaden.mjs <bau> [andererBau …] [--kern webkit|chromium] [--szene hub,wald,lauf,gefecht,boss,film] [--bilder 900] [--warm 600] [--stumm zeichnen|alles] [--profil ordner] [--json datei]
 *
 * Mehrere Bauten laufen nebeneinander in eigenen Fenstern und wechseln sich alle 15 Bilder ab; `A B A B` misst jeden doppelt und zeigt damit die Streuung, `A A` einen Stand gegen sich selbst.
 * Teile: sim (Spielkern), figuren, effekte, umgebung, bild (übrige Szene), zeichnen (Three.js samt Aufrufen), anzeige (Oberfläche), ton, rest; danach stil: Stil und Anordnung, durch eine Abfrage erzwungen. Malen und Zusammensetzen fehlen.
 * `--stumm alles` lässt auch Werte, Bindungen und Übertragungen aus: Der Unterschied zu `zeichnen` ist der Preis der Aufrufe selbst (auf dem iPhone gehen sie an einen anderen Prozess, hier nicht).
 * WebKit rundet die Uhr auf 1 ms, mit abgeschotteter Seite (COOP/COEP, sendet der Server hier) auf 0,02 ms. `faden` ist die Prozessorzeit des Hauptfadens nach dem Kernel, `nebenan` die der Übersetzer und der Müllabfuhr.
 * `--profil`: Stichprobenmesser von JavaScriptCore, Auswertung mit e2e/hauptfaden-profil.mjs. Die Zeiten sind dann nicht vergleichbar.
 */
import http from 'node:http'; import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path';
import { chromium } from './browser.mjs'; import { webkit } from './webkit.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const CORE = take('kern', 'webkit'), SCENES = take('szene', 'gefecht').split(','), FRAMES = +take('bilder', 900), WARM = +take('warm', 600), MUTE = take('stumm', 'zeichnen'), PROFILE = take('profil', ''), JSON_OUT = take('json', ''), builds = args.map((p) => resolve(p)); if (!builds.length) builds.push(resolve('dist'));
const BLOCK = 15, sum = (l) => l.reduce((a, b) => a + b, 0), q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, f = (v, n = 2) => (v ?? 0).toFixed(n);

/** vor dem Spiel: Zufall mit Startwert, Telefon vorgetäuscht, Zeichenaufrufe stumm */
function before() {
  let s = 7; window.__seed = (v) => { s = v; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('rd-install-hide', '1'); } catch { /* gesperrt */ }
  Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); const mm = window.matchMedia.bind(window); window.matchMedia = (m) => { const r = mm(m); if (/pointer: coarse/.test(m)) Object.defineProperty(r, 'matches', { get: () => true }); return r; };
  const G = WebGL2RenderingContext.prototype, get = G.getParameter; G.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : get.call(this, k); };
  const none = () => {}; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'clearBufferfv', 'clearBufferfi', 'generateMipmap']) G[k] = none;
  const ext = G.getExtension; G.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) e[k] = none; return e; };
  window.__silence = () => { for (const k of Object.getOwnPropertyNames(G)) if (/^(uniform|vertexAttrib|bind|bufferSubData|texSubImage|activeTexture|useProgram|enable|disable|blend|depth|stencil|color|cull|polygon|scissor|viewport|drawBuffers|invalidate|framebuffer|frontFace|pixelStorei|hint|lineWidth)/.test(k) && typeof Object.getOwnPropertyDescriptor(G, k).value === 'function') G[k] = none; };
}
/** Szene aufstellen und die Hauptschleife in feste Schritte zwingen (Ablauf wie in gefecht.mjs) */
function stage(scene) {
  const app = window.__app, s = app.session, r = app.render, H = (window.__haupt = {}), film = scene === 'film', fight = scene === 'gefecht' || scene === 'boss'; let n = 0, k = 0, hash = 0, inner = 0, cur = {};
  r.gov.frame = () => 'none'; const w = s?.world, me = w?.actor(s.localId); window.__seed(11); let act = () => {};
  if (w) {
    delete s.update; app.arriving = 0; w.state.mood.danger = fight ? 1 : 0; const KINDS = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'], near = (h) => { let t = null, bd = 1e9; for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { const d = Math.hypot(a.x - h.x, a.z - h.z); if (d < bd) { bd = d; t = a; } } return t; };
    if (scene === 'gefecht') for (const c of ['arcanist', 'shade', 'soulcaller']) { const h = w.addPlayer({ ...structuredClone(me.setup), classId: c, name: c, abilities: { arcanist: ['arc_fireball', 'arc_ice_lance', 'arc_chain', 'arc_comet'] }[c] ?? me.setup.abilities, look: { ...me.setup.look, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, w.players.length); h.x = me.x + w.players.length; h.z = me.z; }
    if (fight) { const boss = w.spawnEnemy('hollow_stag', me.x, me.z - 6, { level: 14 }); boss.stats.maxHp *= 60; boss.hp = boss.stats.maxHp; w.state.run.bossId = boss.id; boss.mem.alert = true; }
    const steer = (h, i) => { const t = near(h); if (fight && t) { i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; } i.mx = i.mz = 0; i.buttons = 0; if (scene === 'lauf') { i.mx = Math.sin(n / 240); i.mz = Math.cos(n / 240); } if (fight) { i.mx = Math.sin(n / 45 + h.id) * 0.8; i.mz = Math.cos(n / 45 + h.id) * 0.8; i.buttons = [1, 1, 0, 16, 1, 32, 0, 64, 1, 128, 256, 4][Math.floor(n / 9 + h.id) % 12]; } };
    const sample = app.input.sample.bind(app.input); app.input.sample = (a, b) => { const i = sample(a, b); steer(me, i); return i; };
    act = () => { for (const h of w.players) { h.hp = h.stats.maxHp; h.downed = false; if (h !== me) steer(h, w.inputs.get(h.id)); } if (scene === 'gefecht' && n % 12 === 1) { let c = w.state.actors.filter((x) => x.team === 'foes' && !x.dead).length; for (; c < 24; c++) { const g = k * 2.4; w.spawnEnemy(KINDS[k++ % 4], me.x + Math.sin(g) * 6, me.z + Math.cos(g) * 6, { level: 14, elite: k % 7 ? [] : undefined }).mem.alert = true; } } };
  }
  /* Anteile: Verschachteltes zählt nur innen */
  const timed = (o, name, part) => { const g = o?.[name]; if (!g) return; o[name] = function (...x) { const outer = inner, t = performance.now(); inner = 0; try { return g.apply(this, x); } finally { const d = performance.now() - t; cur[part] = (cur[part] ?? 0) + d - inner; inner = outer + d; } }; };
  H.parts = () => { if (w) timed(w, 'step', 'sim'); timed(r, 'frame', 'bild'); timed(r, 'handle', 'effekte'); timed(r.stage, 'sync', 'figuren'); timed(r.env, 'update', 'umgebung'); timed(r.fx, 'update', 'effekte'); timed(r.post, 'render', 'zeichnen'); timed(r, 'warmUp', 'vorwärmen'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app, 'emit', 'anzeige'); };
  const frame = app.frame.bind(app); app.frame = () => {}; const hop = new MessageChannel(), next = () => new Promise((ok) => { hop.port1.onmessage = ok; hop.port2.postMessage(0); });
  H.run = async (count) => {
    const ms = [], stil = [], teile = {}; for (let i = 0; i < count; i++) {
      n++; act(); cur = {}; inner = 0; const t = performance.now(); frame(1 / 60); const m = performance.now(); document.body.offsetHeight; document.getElementById('ui')?.getBoundingClientRect(); const e = performance.now(); ms.push(m - t); stil.push(e - m); cur.rest = m - t - inner; for (const p in cur) teile[p] = (teile[p] ?? 0) + cur[p];
      if (w) for (const a of w.state.actors) hash = (hash * 1.000001 + a.x * 3 + a.z * 7 + a.hp) % 1e9; await next();
    } return { ms, stil, teile, hash, akteure: w?.state.actors.length ?? 0, film: window.__deckNow?.()?.clock.t };
  };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = (root) => new Promise((ok) => { const s = http.createServer((rq, rs) => { const p = join(root, decodeURIComponent(new URL(rq.url, 'http://x').pathname)), at = p.endsWith('/') ? p + 'index.html' : p, head = { 'content-type': TYPES[extname(at)] ?? 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cache-control': 'no-store' }; if (!at.startsWith(root) || !existsSync(at) || !statSync(at).isFile()) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, head); if (/index\.html$/.test(at)) return rs.end(readFileSync(at, 'utf8').replace(/<head>/i, `<head><script>window.__err = []; addEventListener('error', (e) => __err.push(String(e.message))); (${before})();</script>`)); createReadStream(at).pipe(rs); }); s.listen(0, '127.0.0.1', () => ok(s)); });

/** Prozessorzeit (ms) der Fäden: der Hauptfaden des Seitenprozesses und alles daneben */
const threads = (pid) => { const o = { faden: 0, nebenan: 0 }; try { for (const t of readdirSync(`/proc/${pid}/task`)) { const v = +readFileSync(`/proc/${pid}/task/${t}/schedstat`, 'utf8').split(' ')[0] / 1e6, name = readFileSync(`/proc/${pid}/task/${t}/comm`, 'utf8'); if (+t === pid) o.faden += v; else if (/JIT|Heap|Compiler|ThreadPool|GC/i.test(name)) o.nebenan += v; } } catch { /* beendet */ } return o; };
const processes = (re) => readdirSync('/proc').filter((p) => /^\d+$/.test(p)).filter((p) => { try { return re.test(readFileSync(`/proc/${p}/cmdline`, 'utf8').replaceAll('\0', ' ')); } catch { return false; } }).map(Number), PAGE = CORE === 'webkit' ? /WebKitWebProcess/ : /--type=renderer/;
let chrome = null;
async function page(url, k) {
  const known = new Set(processes(PAGE)); let b;
  if (CORE === 'webkit') { const env = PROFILE ? { JSC_exposeProfilersOnGlobalObject: '1', JSC_samplingProfilerPath: resolve(PROFILE), JSC_sampleInterval: '500', TMPDIR: resolve(PROFILE) } : {}; Object.assign(process.env, env); b = await webkit({ port: 4480 + Math.floor(Math.random() * 90) * 6 + k, width: 852, height: 393 }); await b.go(url); }
  else { chrome ??= await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-frame-rate-limit', '--disable-gpu-vsync'] }); const c = await chrome.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(300000); await p.goto(url); b = { run: (code, ...a) => p.evaluate(([code, a]) => new Function('args', `return (async (...args) => { ${code} })(...args)`)(a), [code, a]), end: () => c.close(), wait: (ms) => new Promise((r) => setTimeout(r, ms)) }; }
  b.pid = processes(PAGE).filter((p) => !known.has(p)); return b;
}
const until = async (b, code, what, sec = 120) => { for (let i = 0; i < sec * 10; i++) { if (await b.run(`return !!(${code})`)) return; await b.wait(100); } throw new Error(`Wartet vergeblich: ${what} ${JSON.stringify(await b.run('return __err'))}`); };
async function open(root, scene, k) {
  const server = await serve(root), b = await page(`http://127.0.0.1:${server.address().port}/?debug${scene === 'film' ? '&film=laterne' : ''}`, k); b.server = server;
  await until(b, `window.__app?.screen === 'title'`, 'Titel');
  if (scene === 'film') { await b.run(`const app = __app; app.updateSettings((s) => { s.quality = 'medium'; }); [...document.querySelectorAll('button')].find((x) => x.textContent === 'Film starten').click();`); await until(b, `window.__deckNow?.()?.rolling`, 'Film'); }
  else {
    await b.run(`const app = __app, hub = args[0]; app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); app.createCharacter('Torvald', 'guardian'); app.profile.story.unlockedRegions = ['woods', 'valtheris']; app.profile.characters[0].level = 16; const f = app.frame.bind(app); app.frame = (dt) => { const early = app.session && !window.__haupt; if (early) app.session.update = () => {}; f(early ? 0 : dt); }; if (hub) return app.enterHub(); const g = app.specOf; app.specOf = (a, b, _s, d) => g.call(app, a, b, 4711, d); app.begin('woods', 'wanderer');`, scene === 'hub');
    await until(b, `__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy`, 'Welt');
  }
  await b.run(`(${stage})(args[0]); if (args[1] === 'alles') __silence();`, scene, MUTE); return b;
}
const all = {};
for (const scene of SCENES) {
  const pages = await Promise.all(builds.map((root, k) => open(root, scene, k)));
  try {
    for (const b of pages) { Object.assign(b, { ms: [], stil: [], teile: {}, cpu: { faden: 0, nebenan: 0 } }); if (b.pid.length !== 1 || builds.length > 1) { /* Seitenprozess finden: der, der beim Rechnen Zeit verbraucht */ const c = processes(PAGE), a = c.map((p) => threads(p).faden); await b.run('const t = Date.now(); while (Date.now() - t < 300);'); const d = c.map((p, i) => threads(p).faden - a[i]); b.pid = [c[d.indexOf(Math.max(...d))]]; } }
    const early = await Promise.all(pages.map((b) => b.run('return __haupt.run(args[0])', WARM))); for (const b of pages) await b.run('__haupt.parts()'); for (const b of pages) await b.run('return __haupt.run(120)');
    if (PROFILE) { mkdirSync(PROFILE, { recursive: true }); for (const b of pages) await b.run('__enableSamplingProfiler()'); }
    for (let k = 0; k < FRAMES / BLOCK; k++) for (const b of k % 2 ? [...pages].reverse() : pages) { const t0 = threads(b.pid[0]), r = await b.run('return __haupt.run(args[0])', BLOCK), t1 = threads(b.pid[0]); b.ms.push(...r.ms); b.stil.push(...r.stil); for (const p in r.teile) b.teile[p] = (b.teile[p] ?? 0) + r.teile[p]; for (const p in b.cpu) b.cpu[p] += t1[p] - t0[p]; Object.assign(b, { hash: r.hash, akteure: r.akteure, film: r.film }); }
    if (PROFILE) for (const [i, b] of pages.entries()) { const old = new Set(readdirSync(PROFILE)); await b.run('__dumpAndClearSamplingProfilerSamples()'); const n = readdirSync(PROFILE).find((x) => !old.has(x)); if (n) renameSync(join(PROFILE, n), join(PROFILE, `${scene}-${i}.json`)); }
    const out = pages.map((b, i) => ({ bau: builds[i].split('/').pop(), mittel: sum(b.ms) / FRAMES, mitte: q(b.ms, 0.5), p95: q(b.ms, 0.95), p99: q(b.ms, 0.99), max: q(b.ms, 1), stil: sum(b.stil) / FRAMES, faden: b.cpu.faden / FRAMES, nebenan: b.cpu.nebenan / FRAMES, anfang: { mittel: sum(early[i].ms) / WARM, p99: q(early[i].ms, 0.99), max: q(early[i].ms, 1), ueber8: early[i].ms.filter((v) => v > 8).length }, teile: Object.fromEntries(Object.entries(b.teile).map(([k, v]) => [k, v / FRAMES]).sort((x, y) => y[1] - x[1])), hash: b.hash, akteure: b.akteure }));
    all[scene] = out; console.log(`== ${scene} (${CORE}, stumm: ${MUTE})`); for (const [i, o] of out.entries()) console.log(`${o.bau.padEnd(10)} Mittel ${f(o.mittel)} Mitte ${f(o.mitte)} p95 ${f(o.p95)} p99 ${f(o.p99)} max ${f(o.max)} | stil ${f(o.stil)} | faden ${f(o.faden)} nebenan ${f(o.nebenan)} | Anfang ${f(o.anfang.mittel)} p99 ${f(o.anfang.p99)} max ${f(o.anfang.max)} >8: ${o.anfang.ueber8} | Welt ${f(o.hash, 1)} (${o.akteure})${pages[i].film ? ` Film ${f(pages[i].film, 1)} s` : ''}\n           ${Object.entries(o.teile).map(([k, v]) => `${k} ${f(v)}`).join('  ')}`);
    const errors = await Promise.all(pages.map((b) => b.run('return [...new Set(__err)].slice(0, 4)'))); if (errors.flat().length) console.log('Seitenfehler', JSON.stringify(errors));
  } finally { for (const b of pages) { await b.end(); b.server.close(); } }
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(all, null, 1)); await chrome?.close(); process.exit(0);
