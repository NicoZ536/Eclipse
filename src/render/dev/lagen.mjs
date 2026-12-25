/**
 * Hochkant gegen quer: dieselbe Stelle, derselbe Zeitpunkt, dieselbe Güte auf dem iPhone 15 Pro (393 × 852 und 852 × 393, dreifache Dichte). Nennt, was Schärfe und Strich bestimmt.
 * node src/render/dev/lagen.mjs <ordner> [--baum pfad] [--regions woods,hub] [--q low,medium,high] [--szenen ruhe,kampf,boss] [--drehen]
 * --drehen: in der anderen Lage laden, dann drehen; Puffer und Bild müssen denen eines frischen Starts gleichen.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { asPhone } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); if (i >= 0) a.splice(i, 1); return i >= 0; };
const root = take('baum', process.cwd()), regions = take('regions', 'woods').split(','), tiers = take('q', 'medium').split(','), want = take('szenen', 'ruhe').split(','), turn = flag('drehen'), out = a[0]; if (!out) { console.error('Ordner für die Bilder fehlt'); process.exit(2); } mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const VIEW = { hoch: { width: 393, height: 852 }, quer: { width: 852, height: 393 } };
const SCENES = {
  ruhe: () => { __dev.look('r1', 1, 0, 20); }, kampf: () => { __dev.partyLoad('crowd', { sec: 4, dry: true }); }, boss: () => { __dev.partyLoad('boss', { sec: 4, dry: true }); },
};
/** Maße des letzten Bildes */
const read = () => {
  const r = __dev.render, { post, gl, rig } = r, me = __dev.state.actors.find((x) => x.id === __dev.session.localId), t = post.target, foot = r.worldToScreen(me.x, 0, me.z), head = r.worldToScreen(me.x, 1.9, me.z), side = r.worldToScreen(me.x + 0.7071, 0, me.z - 0.7071), size = (m) => `${m.width}x${m.height}`, px = post.fin.uniforms.px.value; let sun; r.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sun = o; });
  const c = sun?.shadow.camera, m = sun?.shadow.mapSize, n = (v) => +v.toFixed(2), d = rig.cam.position.distanceTo(rig.focus);
  return { leinwand: size(gl.domElement), bildziel: size(t), glaettung: t.samples, hof: post.mips.map(size).join(' '), korn: size(post.grain), pixelJePunkt: r.perf.pixelRatio, regler: r.gov.scale, abstand: n(d), heldHoch: n(Math.hypot(foot.x - head.x, foot.y - head.y)), jeMeter: n(Math.hypot(foot.x - side.x, foot.y - side.y)), konturPx: n(px.y * t.height), linienabstandPx: n(r.perf.pixelRatio * 4.6), schattenkarte: m ? `${m.x}x${m.y}` : 'aus', schattenTexelMm: c ? [Math.round((c.right - c.left) / m.x * 1000), Math.round((c.top - c.bottom) / m.y * 1000)].join('x') : '', aufrufe: r.perf.drawCalls, dreiecke: r.perf.triangles };
};
async function open(region, q, lie, party) {
  const page = await browser.newPage({ viewport: VIEW[lie], deviceScaleFactor: 3, hasTouch: true }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', region, e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) { bad++; console.log('Fehler', region, m.text().slice(0, 600)); } }); await asPhone(page);
  await page.addInitScript(() => { let s = 1, u = 1; Error.stackTraceLimit = 14; Math.random = () => { if (/generateUUID|warm\.ts|preload|createInteractables|createGates/.test(new Error().stack)) { u = (u * 16807) % 2147483647; return u / 2147483647; } s = (s * 48271) % 2147483647; return s / 2147483647; }; let n = 0; performance.now = () => (n += 0.01); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real${party ? '&party' : ''}&q=${q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 }); return page;
}
async function shoot(page, scene) {
  await page.evaluate(() => { window.__post = __dev.render.post; __post.render = () => {}; }); await page.evaluate(SCENES[scene]);
  return page.evaluate((f) => { delete __post.render; /* beim Rechnen ohne Bild kennen die Figuren die Kamera nicht: erst ihr Netz wählen lassen, sonst zählt das zu feine mit */ __dev.figure.blend.time = 1e-9; __dev.step(3, 1e-6); __dev.step(2, 1 / 30); return { url: document.getElementById('game').toDataURL('image/png'), size: new Function(`return (${f})()`)() }; }, read.toString());
}
for (const region of regions) for (const q of tiers) for (const scene of want) {
  if (scene !== 'ruhe' && region === 'hub') continue; const rows = {};
  for (const lie of ['hoch', 'quer']) {
    const page = await open(region, q, lie, scene !== 'ruhe'); if (turn) await page.evaluate(() => { __dev.look('r1', 1, 0, 3); }); /* gleich viel Zeit vergangen */ const one = await shoot(page, scene); rows[lie] = one.size; writeFileSync(`${out}/${region}-${scene}-${q}-${lie}.png`, Buffer.from(one.url.slice(22), 'base64')); await page.close();
    if (turn) {
      const other = await open(region, q, lie === 'hoch' ? 'quer' : 'hoch', scene !== 'ruhe'); await other.evaluate(() => { __dev.look('r1', 1, 0, 3); }); await other.setViewportSize(VIEW[lie]); await other.waitForFunction((w) => document.getElementById('game').clientWidth === w, VIEW[lie].width); await other.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))));
      const two = await shoot(other, scene), differ = Object.keys(one.size).filter((k) => String(one.size[k]) !== String(two.size[k])); console.log(`${region} ${scene} ${q} gedreht nach ${lie}: ${differ.length ? differ.map((k) => `${k} ${one.size[k]} / ${two.size[k]}`).join(', ') : 'alle Maße wie frisch gestartet'}`); writeFileSync(`${out}/${region}-${scene}-${q}-${lie}-gedreht.png`, Buffer.from(two.url.slice(22), 'base64')); await other.close();
    }
  }
  console.log(`\n${region} ${scene} ${q}`); for (const k of Object.keys(rows.hoch)) console.log(`  ${k.padEnd(16)} hoch ${String(rows.hoch[k]).padEnd(44)} quer ${rows.quer[k]}`);
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
