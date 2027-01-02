/**
 * Misst, wie hoch der Scheitel jeder Gegnerfigur im Stehen und Gehen liegt (ohne Waffe in der Hand), in Metern bei Größe 1. Danach richtet sich die Lebensanzeige (src/data/heads.ts).
 *   node e2e/kopfhoehe.mjs [gebiet]
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: 'node_modules/.vite-bewegung', logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 640, height: 360 } }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message.slice(0, 300)));
await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer', 'clear']) P[k] = () => {}; const get = P.getExtension; P.getExtension = function (n) { const e = get.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = () => {}; return e; }; });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${process.argv[2] ?? 'woods'}&seed=7&real&q=medium`); await page.waitForFunction(() => window.__dev);
const rows = await page.evaluate(async () => {
  const { session: { world: w }, render: r, state: st, map } = __dev, { Enemies } = await import('/src/sim/registry.ts'), me = w.players[0], room = map.rooms.find((q) => q.type === 'combat') ?? map.rooms[0], out = [];
  for (const q of map.rooms) (w.mem.spawned ??= {})[q.id] = true;
  for (const e of Enemies.all()) {
    if (e.id === 'training_dummy') continue; for (const a of [...st.actors]) if (a !== me) w.removeActor(a.id); w.status(me, 'invulnerable', 99); const a = w.spawnEnemy(e.id, room.x, room.z, { level: 1 }); a.mem.brain = 'dummy'; let f = null;
    for (let i = 0; i < 400; i++) { __dev.sim(1); a.action = null; a.x = a.px = room.x; a.z = a.pz = room.z; f = r.stage.figs.get(a.id); if (f?.mesh && i > 90 && !f.standin) break; if (i % 5 === 0) await new Promise((ok) => setTimeout(ok, 5)); }
    if (!f?.mesh) { out.push([e.id, 'keine Figur']); continue; } const g = f.mesh.geometry, B = f.mesh.skeleton?.boneMatrices, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), names = f.model.rig.names ?? []; if (!B) { out.push([e.id, 'ohne Knochen']); continue; }
    const top = {}; f.root.updateMatrixWorld(true); const E = f.root.matrixWorld.elements, base = E[13];
    for (let i = 0; i < P.count; i++) { let y = 0, bw = 0, bj = 0; const x0 = P.getX(i), y0 = P.getY(i), z0 = P.getZ(i); let X = 0, Z = 0; for (let k = 0; k < J.itemSize; k++) { const q = W ? W.getComponent(i, k) : 1; if (!q) continue; const j = J.getComponent(i, k), o = j * 12; if (q > bw) { bw = q; bj = j; } y += q * (B[o + 4] * x0 + B[o + 5] * y0 + B[o + 6] * z0 + B[o + 7]); X += q * (B[o] * x0 + B[o + 1] * y0 + B[o + 2] * z0 + B[o + 3]); Z += q * (B[o + 8] * x0 + B[o + 9] * y0 + B[o + 10] * z0 + B[o + 11]); } y = E[1] * X + E[5] * y + E[9] * Z + E[13] - base; const n = names[bj] ?? String(bj); if (!(top[n] > y)) top[n] = y; }
    out.push([e.id, e.scale, a.scale, f.model.height, Object.entries(top).sort((p, q) => q[1] - p[1]).slice(0, 7).map(([n, y]) => `${n} ${(y / a.scale).toFixed(2)}`).join(', ')]);
  } return out; });
for (const q of rows) console.log(q.join(' | ')); await browser.close(); await server.close(); process.exit(0);
