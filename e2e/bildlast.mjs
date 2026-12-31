/**
 * Bildlast: zählt an festen Szenen, was ein Bild der Grafikkarte abverlangt, nimmt es auf und vergleicht zwei Bauten Bildpunkt für Bildpunkt. Gemeinsames Werkzeug der Optimierung.
 *
 *   node e2e/bildlast.mjs auf <ordner> [--baum pfad] [--szenen hub,woods,nacht,feuer,gebiet:mistsea,lauf,gefecht,boss:woods,film] [--geraet iphone|quer|fenster|pc] [--q medium|high] [--alle] [--nur bild|zahl] [--shader] [--flaeche] [--schritte] [--folge] [--ablauf] [--ecke] [--zugleich 3]
 *   node e2e/bildlast.mjs gegen <vorher> <nachher>       vergleicht Bilder und Zahlen; Differenzbilder liegen danach in <nachher>/unterschied. Endet mit 1, wenn ein Bild abweicht.
 *   node e2e/bildlast.mjs zeit <baumA> <baumB> [--szenen gefecht] [--runden 16] [--bilder 30] [--profil ordner]   Rechenzeit des Zeichnens beider Fassungen im Wechsel: Hauptfaden (nur der Teil „paint“) und Grafikprozess (alles, was ein Bild an die Grafik gibt). Gezeichnet wird nicht.
 *   node e2e/bildlast.mjs zeig <ordner> [szene]          Zahlen eines Ordners, mit Szene ausführlich (Durchgänge, Hochladen, Programme)
 *
 * --baum: anderer Arbeitsbaum, etwa `git worktree add ../alt 0c0c80bd && ln -s $PWD/node_modules ../alt/node_modules`. --alle: beide Geräte in beiden Stufen (rund viermal so lang).
 * --flaeche: gerechnete Bildfläche je Shader (bildlast/flaeche.js, erstes Chromium-Bild nach dem Zählen); zusammen mit --shader nennt `node e2e/bildlast/shader.mjs <ordner> [szene]` die Arbeit je Bildpunkt.
 * --schritte: für alles Durchscheinende die Befehle und Texturzugriffe, die wirklich laufen (durchlaufene Zweige, Schleifenrunden), und die leer gezeichnete Fläche (bildlast/schritte.mjs, braucht glslang-tools, spirv-tools, spirv-cross).
 * --zugleich: so viele Szenen nebeneinander; Zahlen und Bilder hängen davon nicht ab. --shader: Quelltexte der benutzten Programme mitschreiben. --folge: Reihenfolge der Aufrufe je Durchgang (o deckend, d mit discard, b durchscheinend; Programm; Dreiecke). --ablauf: alle Aufrufe des letzten Bildes der Reihe nach (.txt). --ecke: Dreiecke der Shader mit `flat` beginnen mit einer anderen Ecke; das Bild muss gleich bleiben (core/context.ts).
 * Zufall und Uhr sind fest: Jede Quelldatei zieht ihre eigene Zahlenfolge, ein Aufruf mehr in einer Datei verschiebt also nichts in den anderen. Zwei Läufe desselben Standes sind bildgleich.
 * Gezählt wird über 15 bewegte Bilder (im Lauf 90), deren Zeichnen ausfällt (so schnell wie möglich, die Zahlen bleiben gleich), danach entsteht das eine Bild zum Vergleichen. Zeiten misst es nicht.
 * KERN=webkit nimmt dieselben Szenen im Kern von Safari auf, SCHATTIERER=1 meldet dabei jeden Hinweis des Übersetzers und jeden Fehler der Grafikkarte. `gegen` zwischen zwei Kernen zeigt Rundung an Kanten; echte Unterschiede sind Flächen.
 * Laden und Speichern sind gerechnet, wie ein kachelnder Grafikchip arbeitet: Was zu Beginn eines Durchgangs nicht gelöscht ist, wird geladen, was danach nicht verworfen ist, gespeichert.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); return i >= 0 && !!a.splice(i, 1); };
const ARGS = ['--use-gl=angle', ...(process.env.TREIBER ? ['--use-angle=' + process.env.TREIBER] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'], ALL = ['hub', 'woods', 'lauf', 'gefecht', 'boss:woods', 'boss:valtheris', 'boss:sanctum', 'boss:ashlands', 'boss:citadel', 'film'];
const DEVICES = { iphone: { width: 852, height: 393, dpr: 3 }, quer: { width: 852, height: 393, dpr: 2 }, fenster: { width: 1600, height: 900, dpr: 1 }, pc: { width: 1920, height: 1080, dpr: 1 } }, file = (s) => s.replaceAll(':', '-');

/** Fester Zufall je Quelldatei und eine Uhr, die nur mit den Fragen nach ihr läuft */
const still = () => {
  Error.stackTraceLimit = 6; const seeds = new Map(); Math.random = () => { const at = /(?:src|deps|node_modules)\/[^?:)]+/.exec(new Error().stack.replace(/^Error.*\n/, '').split('\n').slice(1).join('\n'))?.[0].replace(/^.*deps\//, 'deps/') ?? ''; let s = seeds.get(at); if (s === undefined) { s = 2166136261; for (const c of at) s = Math.imul(s ^ c.charCodeAt(0), 16777619); } s = (s + 0x6d2b79f5) | 0; seeds.set(at, s); let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let n = 0; performance.now = () => (n += 0.01);
  /* Vor dem Hinstellen beginnen Uhr und Zufall neu: Wie oft das Laden sie fragte, ändert dann nichts am Bild */ window.__vonvorn = () => { n = 1e5; seeds.clear(); };
};
/** iPhone 15 Pro, quer gehalten: daraus folgen Schärfe und Bewuchsdichte wie auf dem Gerät */
const phone = () => {
  Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); Object.defineProperty(screen, 'width', { get: () => 393 }); Object.defineProperty(screen, 'height', { get: () => 852 });
  const get = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : get.call(this, k); };
};
/** Bilder, die über das Netz nachkommen (Holzschild der Zuflucht), abwarten, ohne zu zeichnen: Sonst fehlen sie mal in der einen, mal in der anderen Aufnahme */
const late = async () => { const wants = []; window.__dev?.render.scene.traverse((o) => { const t = o.material?.uniforms?.uGone && o.material.uniforms.tex?.value; if (t) wants.push(t); }); for (let i = 0; i < 200 && wants.some((t) => !t.image); i++) await new Promise((ok) => setTimeout(ok, 50)); if (wants.some((t) => !t.image)) throw new Error('Das Bild des Holzschilds fehlt'); };
/** Stoffe, die mischen und Tiefe schreiben, deren Entfernung aber niemand nachträgt (render/core/viewDepth.ts): Ihnen fehlte die Kontur */
const untraced = ([film]) => { const out = new Set(), tells = (m) => !!m?.defines && 'WRITES_DEPTH' in m.defines; (film ? __render.back.scene : __dev.render.scene).traverseVisible((o) => { const m = o.material; if (!m || Array.isArray(m) || !m.depthWrite || !m.depthTest || tells(m) || !(m.transparent || m.blending > 1)) return; if (![...(o.parent?.children ?? []), ...o.children].some((q) => q.geometry === o.geometry && tells(q.material))) out.add(`${m.type} ${m.customProgramCacheKey?.().slice(0, 40)} ${o.parent?.name ?? ''}`); }); return [...out]; };
const COUNT = 15;
/** Szene: Adresse und die drei Abschnitte „hinstellen“, „weiterlaufen“ (gezählt) und „ein Bild“ */
const SCENES = {
  hub: { url: 'environment.html?region=hub&seed=7&real&alles', set: () => { const s = __dev.map.spawn; __dev.look([s.x, s.z], 1, 0, 90); }, run: (n) => __dev.step(n, 1 / 30) },
  woods: { url: 'environment.html?region=woods&seed=7&real', set: () => __dev.look('r1', 1, 0, 90), run: (n) => __dev.step(n, 1 / 30) },
  /* die alte Straße bei Nacht, erste Mission */ nacht: { url: 'environment.html?region=woods&seed=7&real&scene=prolog', set: () => { const s = __dev.map.spawn; __dev.look([s.x, s.z], 1, 0, 90); }, run: (n) => __dev.step(n, 1 / 30) },
  /* Zuflucht unter der schwarzen Sonne; `hub` zeigt sie nach dem Finale am Morgen */ feuer: { url: 'environment.html?region=hub&seed=7&real', set: () => { const s = __dev.map.spawn; __dev.look([s.x, s.z], 1, 0, 90); }, run: (n) => __dev.step(n, 1 / 30) },
  /* `gebiet:mistsea`: der erste Raum hinter der Ankunft */ gebiet: (region) => ({ url: `environment.html?region=${region}&seed=7&real`, set: () => __dev.look('r1', 1, 0, 90), run: (n) => __dev.step(n, 1 / 30) }),
  lauf: { url: 'environment.html?region=woods&seed=7&real', count: 90, /* quer durch die ersten Räume, 5,4 m je Sekunde: Kacheln kommen ins Bild und verlassen es */ set: () => { const way = [__dev.map.spawn, ...__dev.map.rooms.slice(1, 7)]; let [x, z] = [way[0].x, way[0].z], to = 1; window.__walk = (n) => { for (let i = 0; i < n; i++) { const q = way[to % way.length], d = Math.hypot(q.x - x, q.z - z); if (d < 1) to++; else { x += ((q.x - x) / d) * 0.18; z += ((q.z - z) / d) * 0.18; } __dev.go(x, z); __dev.step(1, 1 / 30); } }; __dev.look([x, z], 1, 0, 60); __walk(60); }, run: (n) => __walk(n) },
  gefecht: { url: 'environment.html?region=woods&seed=7&real&party', set: () => { /* 18 Gegner stellt partyLoad, vier zähe kommen dazu */ __dev.partyLoad('crowd', { sec: 0.5, dry: true }); const w = __dev.session.world, foes = w.state.actors.filter((q) => q.kind === 'enemy' && !q.dead); for (let i = 0; i < 4; i++) { const f = foes[i], e = w.spawnEnemy(f.defId, f.x + 1.2, f.z + 1.2, { level: 10, roomId: -1 }); e.stats.maxHp = e.hp = 1e5; } __dev.partyLoad('crowd', { sec: 4, dry: true, setup: false, from: 30 }); }, run: (n) => __dev.partyLoad('crowd', { sec: n / 30, setup: false, from: 270 }) },
  boss: (region) => ({ url: `environment.html?region=${region}&seed=7&real&party`, set: () => { __dev.partyLoad('boss', { sec: 4, dry: true }); }, run: (n) => __dev.partyLoad('boss', { sec: n / 30, setup: false, from: 240 }) }),
  film: { url: 'film.html?film=laterne&cls=guardian', set: () => { __still(12); __still(12); }, run: (n) => { for (let i = 0; i < n; i++) { __still(12 + i / 30); } }, film: true },
};
const sceneOf = (n) => { const [k, v] = n.split(':'); return typeof SCENES[k] === 'function' ? SCENES[k](v) : SCENES[k]; };

async function shoot(out) {
  const root = take('baum', process.cwd()), names = take('szenen', ALL.join()).split(','), dev = take('geraet', 'iphone'), q = take('q', dev === 'pc' ? 'high' : 'medium'), only = take('nur', ''), source = flag('shader'), folge = flag('folge'), area = flag('flaeche'), steps = flag('schritte'), ablauf = flag('ablauf'), corner = flag('ecke'), crew = +take('zugleich', '3'), looks = flag('alle') ? Object.keys(DEVICES).flatMap((d) => ['medium', 'high'].map((s) => [d, s])) : [[dev, q]]; mkdirSync(out, { recursive: true });
  const cacheDir = `node_modules/.vite-last-${process.pid}`, server = await createServer({ root, configFile: `${root}/vite.config.ts`, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen(); let bad = 0;
  const browser = await chromium.launch({ args: ARGS }), counter = readFileSync(fileURLToPath(new URL('./bildlast/zaehler.js', import.meta.url)), 'utf8');
  try {
    const jobs = looks.flatMap(([device, tier]) => names.map((name) => [device, tier, name])), one = async ([device, tier, name]) => {
      const s = sceneOf(name); if (!s) throw new Error(`Unbekannte Szene ${name}`); const v = DEVICES[device], t0 = Date.now(), page = await browser.newPage({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr }); page.setDefaultTimeout(0);
      page.on('pageerror', (e) => { bad++; console.log('Fehler', name, e.message.slice(0, 600)); }); page.on('console', (m) => { if ((m.type() === 'error' || /Schattierer|WebGL/.test(m.text())) && !/GPU stall|GL Driver Message/.test(m.text())) { bad++; console.log('Fehler', name, m.text().slice(0, 600)); } });
      await page.addInitScript(still); if (device === 'iphone' || device === 'quer') await page.addInitScript(phone); await page.addInitScript(counter); if (area || steps) await page.addInitScript(readFileSync(fileURLToPath(new URL('./bildlast/flaeche.js', import.meta.url)), 'utf8'));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${s.url}&q=${tier}`, { timeout: 300000 }); await page.waitForFunction(() => window.__dev || window.__ready !== undefined, null, { timeout: 300000 });
      const key = `${file(name)}-${device}-${tier}`; await page.evaluate(() => { __last.mute(true); __vonvorn(); }); await page.evaluate(s.set); await page.evaluate(late); await page.evaluate(s.run, 4); /* erste Bilder: Was dabei einmalig hochgeladen wird, zählt nicht je Bild */
      // Weiterlaufen und mitzählen; das letzte Bild entsteht im selben Zug wie das Auslesen, sonst wäre die Leinwand schon geleert
      await page.evaluate(([film]) => { const r = film ? __render : __dev.render, f = r.frame.bind(r); r.frame = (...x) => { f(...x); __last.frame(); }; __last.start(); }, [!!s.film]); await page.evaluate(s.run, s.count ?? COUNT);
      const report = await page.evaluate(([film, source, folge]) => { __last.stop(); const r = film ? __render : __dev.render; return { ...__last.report([film ? r.back.scene : r.scene], source, r.gl.info.programs, folge), leinwand: `${r.gl.domElement.width}x${r.gl.domElement.height}`, mass: r.perf.pixelRatio }; }, [!!s.film, source, folge]);
      if (area) report.flaeche = await page.evaluate(([film]) => { __last.mute(false); const r = film ? __render : __dev.render, { rt } = r.post, props = r.gl.properties.get(rt), work = () => { r.gl.shadowMap.needsUpdate = true; r.post.render(r.gl, film ? r.back.scene : r.scene, film ? r.back.camera : r.rig.cam, 0, 0); }; work(); return __flaeche(props.__webglMultisampledFramebuffer ?? props.__webglFramebuffer, rt.width, rt.height, work); }, [!!s.film]);
      if (steps) { /* dieselbe Fläche, aber mit dem, was in jedem Bildpunkt wirklich läuft */ const { counting } = await import('./bildlast/schritte.mjs'), used = new Set(report.programme.map((p) => p.nr)), list = (await page.evaluate(() => __quellen())).filter(([n]) => used.has(n)), counts = {}; await Promise.all(list.map(async ([n, fs]) => { try { counts[n] = (await counting(fs)).glsl; } catch (e) { console.log('ohne Zählfassung', n, String(e.message).slice(0, 200)); } }));
        report.schritte = await page.evaluate(([film, counts]) => { __last.mute(false); const r = film ? __render : __dev.render, { rt } = r.post, props = r.gl.properties.get(rt), work = () => { r.gl.shadowMap.needsUpdate = true; r.post.render(r.gl, film ? r.back.scene : r.scene, film ? r.back.camera : r.rig.cam, 0, 0); }; work(); return __flaeche(props.__webglMultisampledFramebuffer ?? props.__webglFramebuffer, rt.width, rt.height, work, counts); }, [!!s.film, counts]);
        const text = Object.fromEntries(list), who = (t) => { const f = ['vStyle Ringe', 'void sFire Bodenzonen', 'uDangA Teilchen', 'uMoonCol Lichtschleier', 'ownMain mit Tiefe', 'vPuff Aufrechtes', 'vShp Warnflächen']; return f.find((x) => (t ?? '').includes(x.slice(0, x.lastIndexOf(' ') < 0 ? 99 : x.indexOf(' ', x.startsWith('void') ? 5 : 0))))?.split(' ').slice(-1)[0] ?? (t ?? '').replace(/\s+/g, ' ').slice(-70); }, thin = report.schritte.filter((e) => e.leer !== undefined).map((e) => ({ ...e, 'je Punkt': Math.round(e.arbeit / e.flaeche), wer: who(text[e.nr]) })).sort((x, y) => y.arbeit - x.arbeit), sum = (k) => thin.reduce((n, x) => n + x[k], 0); console.log(`${key}: durchscheinend je Bildpunkt des Bildes ${sum('arbeit').toFixed(1)} Befehle, ${sum('texturen').toFixed(2)} Texturzugriffe, Fläche ${sum('flaeche').toFixed(2)}, davon leer ${sum('leer').toFixed(2)}`); console.table(thin); }
      for (const m of await page.evaluate(untraced, [!!s.film])) { bad++; console.log('Fehler', name, 'schreibt Tiefe ohne Entfernung:', m); }
      if (only !== 'bild') writeFileSync(`${out}/${key}.json`, JSON.stringify(report, null, 1));
      if (ablauf) writeFileSync(`${out}/${key}.txt`, await page.evaluate(() => __last.ablauf()));
      if (only !== 'zahl') { const url = await page.evaluate(([film, corner]) => { /* jedes Dreieck beginnt mit der zweiten Ecke: gleiche Fläche, aber eine andere gibt die `flat`-Werte */ const turn = (scene) => { let n = 0; const done = new Set(); scene.traverse((o) => { const g = o.geometry; if (!g?.index || !/flat varying/.test(o.material?.vertexShader ?? '') || done.has(g)) return; done.add(g); const a = g.index.array, b = a.slice(); for (let i = 0; i + 2 < a.length; i += 3) { b[i] = a[i + 1]; b[i + 1] = a[i + 2]; b[i + 2] = a[i]; } const q = g.index.clone(); q.array = b; g.setIndex(q); n++; }); return n; }; __last.mute(false); if (corner) window.__turned = turn((film ? __render.back : __dev.render).scene); if (film) { __still(12); __still(12); } else __dev.step(2, 1 / 30); return document.getElementById('game').toDataURL('image/png'); }, [!!s.film, corner]); if (corner) console.log(name, 'gedrehte Netze', await page.evaluate(() => window.__turned)); writeFileSync(`${out}/${key}.png`, Buffer.from(url.slice(22), 'base64')); }
      await page.close(); console.log(brief(key, report), `${Math.round((Date.now() - t0) / 1000)} s`);
    };
    await Promise.all(Array.from({ length: crew }, async () => { while (jobs.length) await one(jobs.shift()); }));
  } finally { await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); }
  return bad;
}
/** Beide Fassungen im selben Browser, kurze Abschnitte im Wechsel. Ein Abschnitt läuft in einem Zug, die Seite setzt dazwischen nichts zusammen; im Grafikprozess bleibt so nur, was das Spiel ihm schickt. */
async function timing(...trees) {
  const names = take('szenen', 'gefecht').split(','), rounds = +take('runden', '16'), profile = take('profil', ''), count = +take('bilder', '30'), browser = await chromium.launch({ args: ARGS }), root = await browser.newBrowserCDPSession();
  const servers = []; for (const [i, tree] of trees.entries()) { const s = await createServer({ root: tree, configFile: `${tree}/vite.config.ts`, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: `node_modules/.vite-zeit-${process.pid}-${i}`, logLevel: 'error' }); await s.listen(); servers.push(s); }
  const q = (l, p) => [...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * p))], pid = (await root.send('SystemInfo.getProcessInfo')).processInfo.find((x) => x.type === 'GPU').id, /* Rechenzeit aller Fäden in ms, auf Nanosekunden genau (Linux) */ gpu = () => readdirSync(`/proc/${pid}/task`).reduce((n, t) => { try { return n + +readFileSync(`/proc/${pid}/task/${t}/schedstat`, 'utf8').split(' ')[0]; } catch { return n; } }, 0) / 1e6;
  for (const name of names) {
    const s = sceneOf(name), pages = await Promise.all(servers.map(async (server, nr) => {
      const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 3 }); page.setDefaultTimeout(0); await page.addInitScript(() => { const now = performance.now.bind(performance); window.__clock = now; }); await page.addInitScript(still); await page.addInitScript(phone);
      await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, none = () => {}, draws = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']; for (const k of draws) { const f = P[k]; P[k] = function (...a) { if (!window.__mute) f.apply(this, a); else P.uniform1f.call(this, null, 0); /* ein leerer Aufruf an seiner Stelle */ }; } const ext = P.getExtension; P.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw' && !e.__zeit) { e.__zeit = true; for (const k of ['multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysWEBGL', 'multiDrawArraysInstancedWEBGL']) { const f = e[k]; e[k] = (...a) => { if (!window.__mute) f.apply(e, a); }; } } return e; }; void none; });
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${s.url}&q=medium`, { timeout: 300000 }); await page.waitForFunction(() => window.__dev || window.__ready !== undefined, null, { timeout: 300000 }); await page.evaluate(() => { window.__mute = true; }); await page.evaluate(s.set); await page.evaluate(late); await page.evaluate(s.run, 60);
      await page.evaluate(([film]) => { const r = film ? __render : __dev.render, f = r.paint.bind(r); window.__spent = []; window.__gl = r.gl.getContext(); r.paint = (...x) => { const t = __clock(); f(...x); __spent.push(__clock() - t); }; }, [!!s.film]); return { page, main: [], gpu: [] };
    }));
    if (profile) for (const p of pages) { p.cdp = await p.page.context().newCDPSession(p.page); await p.cdp.send('Profiler.enable'); await p.cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await p.cdp.send('Profiler.start'); }
    for (let k = 0; k < rounds; k++) for (const p of k % 2 ? [...pages].reverse() : pages) { const settle = () => p.page.evaluate(() => { __gl.readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); }); await settle(); const g = gpu(); await p.page.evaluate(() => { __spent.length = 0; }); await p.page.evaluate(s.run, count); await settle(); p.gpu.push((gpu() - g) / count); p.main.push(await p.page.evaluate(() => __spent.reduce((a, b) => a + b, 0) / __spent.length)); }
    if (profile) { mkdirSync(profile, { recursive: true }); for (const [i, p] of pages.entries()) writeFileSync(`${profile}/${file(name)}-${i}.cpuprofile`, JSON.stringify((await p.cdp.send('Profiler.stop')).profile)); }
    for (const [i, p] of pages.entries()) console.log(`${name.padEnd(14)} ${trees[i].split('/').pop().padEnd(10)} Hauptfaden ${q(p.main, 0.5).toFixed(3)} ms (Mitte, halbe Spanne ${q(p.main, 0.25).toFixed(3)} bis ${q(p.main, 0.75).toFixed(3)}, kleinster ${q(p.main, 0).toFixed(3)}) · Grafikprozess ${q(p.gpu, 0.5).toFixed(2)} ms (${q(p.gpu, 0.25).toFixed(2)} bis ${q(p.gpu, 0.75).toFixed(2)}, kleinster ${q(p.gpu, 0).toFixed(2)})`); await Promise.all(pages.map((p) => p.page.close()));
  }
  await browser.close(); for (const [i, s] of servers.entries()) { await s.close(); rmSync(`node_modules/.vite-zeit-${process.pid}-${i}`, { recursive: true, force: true }); } return 0;
}
const brief = (key, r) => { const j = r.jeBild; return `${key.padEnd(30)} Durchgänge ${j.durchgaenge} · Aufrufe ${j.aufrufe} · Dreiecke ${Math.round(j.dreiecke / 1000)} k · Programme ${j.programmwechsel ?? 0} · Werte ${j.werte ?? 0} · hoch ${j.hochgeladenKB} KB in ${j.uebertragungen} · Punkte ${j.punkteMio} Mio · laden ${j.ladenMB} MB, speichern ${j.speichernMB} MB`; };

/** Zahlen beider Ordner nebeneinander, nur was sich geändert hat */
function figures(from, to, key) {
  const read = (d) => { const f = `${d}/${key}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }, x = read(from), y = read(to); if (!x || !y) return; const l = [];
  for (const k of new Set([...Object.keys(x.jeBild), ...Object.keys(y.jeBild)])) { const p = x.jeBild[k] ?? 0, q = y.jeBild[k] ?? 0; if (p !== q) l.push(`${k} ${p} -> ${q}`); } for (const k of ['puffer', 'texturen', 'ziele']) if (x.speicher[k].mb !== y.speicher[k].mb) l.push(`${k} ${x.speicher[k].mb} -> ${y.speicher[k].mb} MB`);
  console.log(`  ${l.join(' · ') || 'alle Zahlen gleich'}`);
}
async function compare(from, to) {
  const names = readdirSync(from).filter((f) => f.endsWith('.png')), browser = await chromium.launch(), page = await browser.newPage(); let bad = 0; mkdirSync(`${to}/unterschied`, { recursive: true });
  for (const f of names) {
    const key = f.slice(0, -4); if (!existsSync(`${to}/${f}`)) { console.log(`${key.padEnd(30)} fehlt`); bad++; continue; } const url = (d) => `data:image/png;base64,${readFileSync(`${d}/${f}`).toString('base64')}`;
    const r = await page.evaluate(async ([p, q]) => {
      const read = async (u) => { const b = await createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height); }, m = await read(p), n = await read(q);
      if (m.width !== n.width || m.height !== n.height) return { size: `${m.width}x${m.height} gegen ${n.width}x${n.height}` }; const { data: d } = m, { data: e } = n, o = new ImageData(m.width, m.height); let off = 0, far = 0, top = 0, box = [1e9, 1e9, -1, -1];
      for (let i = 0; i < d.length; i += 4) { const v = Math.max(Math.abs(d[i] - e[i]), Math.abs(d[i + 1] - e[i + 1]), Math.abs(d[i + 2] - e[i + 2])), g = (d[i] + d[i + 1] + d[i + 2]) / 12; o.data[i] = v ? 255 : g; o.data[i + 1] = v ? 255 - Math.min(255, v * 16) : g; o.data[i + 2] = v ? 0 : g; o.data[i + 3] = 255; if (v) { off++; if (v > 8) far++; top = Math.max(top, v); const k = i / 4, x = k % m.width, y = (k / m.width) | 0; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; } }
      let image = ''; if (off) { const c = new OffscreenCanvas(m.width, m.height); c.getContext('2d').putImageData(o, 0, 0); const b = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); for (let i = 0; i < b.length; i += 8192) image += String.fromCharCode(...b.subarray(i, i + 8192)); image = btoa(image); } return { off, far, top, box, all: d.length / 4, image };
    }, [url(from), url(to)]);
    if (r.size) { bad++; console.log(`${key.padEnd(30)} andere Größe: ${r.size}`); } else if (!r.off) console.log(`${key.padEnd(30)} gleich`); else { bad++; writeFileSync(`${to}/unterschied/${f}`, Buffer.from(r.image, 'base64')); console.log(`${key.padEnd(30)} ${r.off} von ${r.all} Punkten weichen ab (${((r.off / r.all) * 100).toFixed(3)} %), davon ${r.far} um mehr als 8, größte Abweichung ${r.top}, Ausschnitt ${r.box.join(',')}`); }
    figures(from, to, key);
  }
  await browser.close(); return bad;
}
function show(dir, scene) {
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && (!scene || f.startsWith(file(scene))))) {
    const key = f.slice(0, -5), r = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); console.log(brief(key, r)); if (!scene) continue;
    console.log(`Leinwand ${r.leinwand}, Dichte ${r.mass}; je Bild`, JSON.stringify(r.jeBild)); console.table(r.durchgaenge.map(({ folge: _, ...q }) => q)); for (const q of r.durchgaenge) if (q.folge && q.aufrufe > 1) console.log(q.was, q.folge); console.log('Aufrufe an die Grafik', JSON.stringify(r.rufe)); console.log('Festwerte', JSON.stringify(r.werte)); console.log('Abfragen', JSON.stringify(r.abfragen), 'Speicher', JSON.stringify(r.speicher), 'größte Texturen', (r.groesste ?? []).join(' · ')); console.table(r.hochladen.slice(0, 30)); console.table(r.programme.slice(0, 40).map(({ vs: _v, fs: _f, ...q }) => q));
  }
}
const [mode, x, y] = a; let end = 0; if (mode === 'auf' && x) end = await shoot(x); else if (mode === 'gegen' && y) end = await compare(x, y); else if (mode === 'zeit' && y) end = await timing(x, y); else if (mode === 'zeig' && x) show(x, y); else { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]); end = 1; }
process.exit(end ? 1 : 0);
