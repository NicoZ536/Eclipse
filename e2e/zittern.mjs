/**
 * Ruckt eine Figur? Spielt Kämpfe Bild für Bild mit der echten Simulation (ungezeichnet, 60 Bilder je Sekunde) und sucht je Knochen Sprünge, die es davor und danach nicht gibt, dazu Figuren, die für ein paar Bilder verschwinden, und Füße, die im Gehen rutschen.
 *   node e2e/zittern.mjs boss:woods,boss:citadel:heart,gegner:mistsea,gang:woods [--sekunden 30] [--mehr 12] [--stand 101er-Baum]
 * boss:<gebiet>[:<kennung>] vier Helden gegen den Boss · gegner:<gebiet> gegen 18 Gegner · gang:<gebiet> der Held allein: gehen, wenden, stehen, rollen. Gemeldet wird der Weg in einem Bild gegenüber dem Rumpf (m), dazu Aktion und Zeitpunkt.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, sec = +opt('sekunden', 30), mehr = +opt('mehr', 12), baum = opt('stand', process.cwd()), list = (a[0] ?? 'boss:woods').split(',');
const server = await createServer({ root: baum, configFile: `${baum}/vite.config.ts`, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: 'node_modules/.vite-bewegung', logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const stumm = () => { const P = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer', 'clear']) P[k] = () => {}; const get = P.getExtension; P.getExtension = function (n) { const e = get.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = () => {}; return e; }; };
for (const was of list) {
  const [art, region, boss] = was.split(':'), t0 = Date.now(), page = await browser.newPage({ viewport: { width: 852, height: 393 } }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message.slice(0, 300))); await page.addInitScript(stumm);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=medium${art === 'gang' ? '' : '&party'}`); await page.waitForFunction(() => window.__dev);
  const r = await page.evaluate(async ([art, boss, sec, mehr]) => {
    const { session: s, render: r, state: st, map } = __dev, w = s.world, kampf = art !== 'gang', all = w.players, KEYS = [1, 16, 32, 64, 128, 256], home = [[-1.8, 3], [2.2, 3.6], [-3.4, 5.6], [3.2, 6.4]]; if (kampf) __dev.partyLoad(art === 'boss' ? 'boss' : 'crowd', { sec: 0.1, dry: true, ...(boss ? { boss } : {}) });
    const room = art === 'boss' && map.arena ? map.arena : map.rooms.find((q) => q.type === 'combat') ?? map.rooms[0], spur = new Map(), funde = new Map(), weg = new Map(), rutsch = new Map(); if (!kampf) __dev.look([map.rooms[1].x, map.rooms[1].z], 1, 0, 3); const N = Math.round(sec * 60), base = { x: map.rooms[1].x, z: map.rooms[1].z };
    const merke = (m, k, v, info) => { const q = m.get(k); if (!q) m.set(k, { v, n: 1, info }); else { q.n++; if (v > q.v) { q.v = v; q.info = info; } } };
    for (let i = 0; i < N; i++) {
      if (kampf) all.forEach((p, k) => { p.energy = p.stats.maxEnergy; p.hp = p.stats.maxHp; p.ult = i % 1440 >= k * 360 + 60 && i % 1440 < k * 360 + 180 ? 100 : 0; const j = i + k * 17, a = j * 0.02, hx = room.x + home[k][0] + Math.sin(a) * 1.4 - p.x, hz = room.z + home[k][1] + Math.cos(a) * 1.4 - p.z, l = Math.max(1, Math.hypot(hx, hz)); w.inputs.set(p.id, { seq: i, mx: hx / l, mz: hz / l, aimX: room.x, aimZ: room.z - 3, buttons: KEYS[Math.floor(j / 20) % 6] * (j % 20 < 10 ? 1 : 0), targetId: 0 }); });
      else { const p = all[0], k = Math.floor(i / 90) % 6, d = [[1, 0], [0.7, 0.7], [0, 0], [-1, 0], [0, 1], [0, 0]][k], back = Math.hypot(p.x - base.x, p.z - base.z) > 6; w.inputs.set(p.id, { seq: i, mx: back ? (base.x - p.x) / 6 : d[0], mz: back ? (base.z - p.z) / 6 : d[1], aimX: p.x + d[0], aimZ: p.z + d[1], buttons: i % 180 === 45 ? 4 : 0, targetId: 0 }); }
      if (kampf && art === 'boss') { const b = st.actors.find((q) => q.id === st.run.bossId); if (b) b.hp = Math.max(1, b.stats.maxHp * (1 - (i / N) * 0.9)); }
      __dev.sim(1);
      for (const q of st.actors) { const f = r.stage.figs.get(q.id); if (!f) continue; let L = spur.get(q.id); if (!L) { let bones = null; f.root.traverse((o) => { if (!bones && o.isSkinnedMesh) bones = o.skeleton.bones; }); if (!bones) continue; spur.set(q.id, (L = { bones, n: 0, p: [0, 1, 2, 3].map(() => new Float64Array(bones.length * 3)), a: [], vis: [] })); } const P = L.p[L.n % 4], R = f.root.position; f.root.updateWorldMatrix(true, true); L.bones.forEach((b, j) => { const e = b.matrixWorld.elements; P[j * 3] = e[12] - R.x; P[j * 3 + 1] = e[13] - R.y; P[j * 3 + 2] = e[14] - R.z; }); L.a[L.n % 4] = `${q.action?.id ?? (Math.hypot(q.vx, q.vz) > 0.3 ? 'geht' : 'steht')}${q.dead ? ' tot' : ''}`; L.vis.push(f.root.visible ? 1 : 0); L.n++;
        if (L.vis.length > 5) { L.vis.shift(); const v = L.vis.join(''); if (/^1(0+)1/.test(v) && v[1] === '0') merke(weg, q.defId, 1, `Bild ${i}`); }
        if (L.n < 5) continue; const at = (k) => L.p[(L.n + k) % 4], [p0, p1, p2, p3] = [at(0), at(1), at(2), at(3)], D = (x, y, j) => Math.hypot(x[j] - y[j], x[j + 1] - y[j + 1], x[j + 2] - y[j + 2]);
        let best = 0, wer = ''; for (let j = 0; j < L.bones.length; j++) { const v0 = D(p1, p0, j * 3), v1 = D(p2, p1, j * 3), v2 = D(p3, p2, j * 3), over = v1 - 2.5 * Math.max(v0, v2); if (over > 0.06 * q.scale && over > best) { best = over; wer = `${L.bones[j].name || j} ${v0.toFixed(3)} → ${v1.toFixed(3)} → ${v2.toFixed(3)}`; } }
        if (best) merke(funde, `${q.defId} ${L.a[(L.n + 1) % 4]} → ${L.a[(L.n + 2) % 4]}`, +best.toFixed(3), `${wer} · ${(i / 60).toFixed(2)} s`);
      }
    }
    return { funde: [...funde].sort((x, y) => y[1].v - x[1].v).slice(0, mehr), arten: funde.size, weg: [...weg], figuren: spur.size };
  }, [art, boss, sec, mehr]);
  console.log(`${was}: ${r.figuren} Figuren, ${r.arten} Übergänge mit Sprung${r.weg.length ? ' · kurz verschwunden: ' + r.weg.map(([k, v]) => `${k} ${v.n}× (${v.info})`).join(', ') : ''} · ${Math.round((Date.now() - t0) / 1000)} s`); for (const [k, v] of r.funde) console.log(`  ${v.v.toFixed(2)} m ${String(v.n).padStart(3)}×  ${k}  (${v.info})`); await page.close();
}
await browser.close(); await server.close(); process.exit(0);
