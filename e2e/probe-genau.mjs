/**
 * Misst die Grafikprobe richtig? In die echte Waldszene kommt eine Fläche, deren Kosten bekannt sind; die Probe (render/trial.ts) soll sie aus „mit“ gegen „ohne“ wiederfinden.
 * Bekannt heißt: ohne die Probe gestoppt. „an Ort und Stelle“: gewöhnliche Bilder mit einem Durchgang, mit und ohne Fläche im Wechsel, gemittelt. „je weitere“: 24 gegen 4 Flächen in einem Durchgang; ein fester Preis der ersten Fläche fehlt darin. Die Uhr der Probe geht wie in Safari in ganzen Millisekunden.
 *   node e2e/probe-genau.mjs       KERN=webkit nimmt den Kern von Safari. Gezeichnet wird hier auf dem Prozessor: Belegt ist das Verfahren, nicht das Verhalten eines Grafikchips.
 */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';

const born = Date.now(), say = (t) => process.env.LAUT && console.error(((Date.now() - born) / 1000).toFixed(1), t);
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await (await browser.newContext({ viewport: { width: 426, height: 240 }, deviceScaleFactor: 1 })).newPage();
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=woods&seed=7&real&q=low`, { timeout: 120000 }); await page.waitForFunction(() => window.__dev || window.__ready !== undefined, null, { timeout: 120000 });

say('Seite steht'); page.on('console', (m) => { if (m.text().startsWith('>')) say(m.text()); });
const rows = await page.evaluate(async () => {
  const { PassMeter, middle } = await import('/src/render/trial.ts'), { render } = window.__dev, { gl, scene, post } = render, ctx = gl.getContext(), nap = () => new Promise((ok) => setTimeout(ok, 0)), pixel = new Uint8Array(4);
  let any; scene.traverse((o) => { if (!any && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh) any = o; }); let G = any.geometry.constructor; while (Object.getPrototypeOf(G).name && Object.getPrototypeOf(G).name.includes('BufferGeometry')) G = Object.getPrototypeOf(G);
  const M = post.fin.constructor, Mesh = post.quad.constructor, Attribute = post.quad.geometry.attributes.position.constructor, geometry = new G(); geometry.setAttribute('position', new Attribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = (turns) => new M({ depthTest: false, depthWrite: false, transparent: true, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `void main(){float a=gl_FragCoord.x;for(int i=0;i<${turns};i++)a=fract(sin(a)*43.7+gl_FragCoord.y);gl_FragColor=vec4(0.,0.,0.,a*1e-6);}` });
  const make = (mat) => { const m = new Mesh(geometry, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 999; return m; };
  /** ms je Fläche: im selben Bildziel 4 und 24 Stück, jeweils bis zum letzten Bildpunkt */
  const known = async (mat) => {
    const alone = new scene.constructor(), all = Array.from({ length: 24 }, () => make(mat)); alone.add(...all); alone.matrixAutoUpdate = false; const stop = (n) => { all.forEach((m, i) => { m.visible = i < n; }); gl.setRenderTarget(post.target); ctx.finish(); const t = performance.now(); gl.render(alone, render.rig.cam); gl.setRenderTarget(post.target); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.HALF_FLOAT, new Uint16Array(4)); if (ctx.getError()) ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.FLOAT, new Float32Array(4)); return performance.now() - t; };
    stop(1); const got = []; for (let i = 0; i < 12; i++) { got.push((stop(24) - stop(4)) / 20); await nap(); } gl.setRenderTarget(null); return middle(got);
  };
  // Auf dem Prozessor kostet die ganze Szene rund 100 ms je Durchgang und schwankt stärker als die gesuchte Last. Beim Zeichnen steht dafür eine feste Fläche, zusammen kostet ein Durchgang wie am Gerät um 10 ms
  const base = make(material(30)), parts = scene.children.filter((o) => !o.isLight); base.renderOrder = 998; scene.add(base);
  const bare = (draw) => { const seen = parts.filter((o) => o.visible); for (const o of seen) o.visible = false; try { return draw(); } finally { for (const o of seen) o.visible = true; } };
  /** ms, die ein gewöhnliches Bild mit der Fläche länger dauert */
  const inPlace = async (mesh) => {
    const read = () => { gl.setRenderTarget(null); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, pixel); }, one = (on) => { mesh.visible = on; read(); const t = performance.now(); post.render(gl, scene, render.rig.cam, 0, 0); read(); return performance.now() - t; };
    const got = []; for (let i = 0; i < 40; i++) { bare(() => { const a = one(true), b = one(false), c = one(false), d = one(true); got.push((a + d - b - c) / 2); }); await nap(); } mesh.visible = true; return { ms: middle(got), err: (2 * Math.sqrt(got.reduce((n, v) => n + (v - middle(got)) ** 2, 0) / got.length)) / Math.sqrt(got.length) };
  };
  const clock = () => Math.floor(performance.now()), out = [];
  for (const turns of [0, 12, 40, 120]) {
    const mat = material(turns), mesh = make(mat), series = { voll: [], figuren: [] }; const before = await known(mat); console.log(`> Last ${turns} bekannt ${before}`); scene.add(mesh); const place = await inPlace(mesh);
    for (const part of ['voll', 'figuren', 'figuren', 'voll']) {
      const m = new PassMeter(part, clock); render.trial(part, () => {}, (g, s, _figures, paint) => bare(() => m.draw(g, s, [mesh], paint))); for (let i = 0; i < 3; i++) { render.frame(window.__dev.session, 1 / 60); await nap(); }
      m.counts = true; const end = performance.now() + 1800; while (performance.now() < end || m.series.length < 8) { render.frame(window.__dev.session, 1 / 60); await nap(); } series[part].push(...m.series); console.log(`> ${part} ${m.series.length} Reihen`);
    }
    render.trial(null); scene.remove(mesh); const pass = (p) => middle(series[p].map((q) => q.pass)); out.push({ turns, known: place.ms, err: place.err, more: before, full: pass('voll'), without: pass('figuren'), found: pass('voll') - pass('figuren'), n: series.voll.length });
  }
  return out;
});
console.log('Last\tan Ort und Stelle\tje weitere\tgefunden\tAbweichung\tvolles Bild\tohne\tReihen'); for (const r of rows) console.log([r.turns, `${r.known.toFixed(2)} ± ${r.err.toFixed(2)}`, r.more.toFixed(2), r.found.toFixed(2), (r.found - r.known).toFixed(2), r.full.toFixed(2), r.without.toFixed(2), r.n].join('\t'));
for (const r of rows) assert.ok(Math.abs(r.found - r.known) <= Math.max(1, r.known * 0.1), `Last ${r.turns}: bekannt ${r.known.toFixed(2)}, gefunden ${r.found.toFixed(2)}`);
console.log('ok'); await browser.close(); await server.close(); process.exit(0);
