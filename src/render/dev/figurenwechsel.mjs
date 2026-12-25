/**
 * Sieht man, wenn eine Figur ihr Netz wechselt? Stellt sie bei stehender Uhr genau an die Grenze (figures/core/stages.ts), zeichnet beide Netze und vergleicht sie innerhalb ihres Umrisses.
 * node src/render/dev/figurenwechsel.mjs [--region woods] [--geraet handy|quer|pc] [--wer guardian,c_arcanist,moss_wolf,boss,npc] [--voll] [--bilder ordner]
 * --voll misst auch die Grenze zum vollen Netz; sie liegt außer am Rechner nur in der Nahaufnahme.
 * `anders` = Anteil der Punkte im Umriss, die um mehr als 40 von 255 abweichen; `sichtbar` = davon ohne Gegenstück einen Bildpunkt weiter. `Zoom` = Kameraabstand, bei dem es geschieht (im Spiel 0,7 bis 1,4, in Kämpfen bis 2).
 * Bilder: altes Netz, Mitte der Überblendung, neues Netz.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { asPhone, VIEWS } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, region = take('region', 'woods'), device = take('geraet', 'handy'), who = take('wer', 'guardian,c_arcanist,foe0,foe1,boss').split(','), near = a.includes('--voll'), out = take('bilder', ''), size = VIEWS[device]; if (out) mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message)); if (device !== 'pc') await asPhone(page);
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${size.q}`); await page.waitForFunction(() => window.__dev);
for (const name of who) {
  const rows = await page.evaluate(([name, near]) => {
    const D = window.__dev, r = D.render, { post } = r, dry = (n, dt) => { post.render = () => {}; D.step(n, dt); delete post.render; }, game = document.getElementById('game'), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const npc = name.startsWith('npc'), m = D.map; let id = 0, root, limits, at;
    if (npc) { const i = D.state.interactables.filter((q) => q.kind === 'npc')[+name.slice(3) || 0]; D.go(i.x + 1.6, i.z - 1.6); at = i; limits = { far: 3.4 / 0.095, full: 5.5 / (0.06 * (r.q.tier === 'high' ? 0.75 : 1)) }; root = { position: { x: i.x, y: 0, z: i.z }, scale: { x: 1 } }; }
    else { const s = m.rooms[0]; D.go(s.x, s.z); id = D.figure.add(name, name === 'guardian' ? 'hero' : name.startsWith('c_') ? 'mate' : 'foe'); }
    r.rig.zoom = r.rig.vzoom = 1; dry(60, 1 / 30); if (!npc) { const f = r.stage.figs.get(id); root = f.root; limits = f.model.limits; if (!limits) return [`${name}: keine Stufen`]; }
    const grab = () => { cv.width = game.width; cv.height = game.height; cx.drawImage(game, 0, 0); return cx.getImageData(0, 0, cv.width, cv.height); }, /* fast stehende Uhr, der Wechsel gilt sofort */ shot = (st) => { D.figure.blend.time = 1e-9; D.figure.fixed.stage = st; dry(3, 1e-6); D.step(1, 1e-6); return grab(); }, rows = [];
    for (const [what, limit, fine] of [['fern/Spiel', limits.far, 1], ...(near ? [['Spiel/voll', limits.full, 0]] : [])]) {
      for (let k = 0; k < 6; k++) { const now = D.figure.sizeAt(root.position, root.scale.x); r.rig.zoom = r.rig.vzoom = r.rig.vzoom * now / limit; dry(1, 0); D.step(1, 0); }
      const A = shot(fine), B = shot(fine + 1), p = r.worldToScreen(root.position.x, 0.9 * root.scale.x, root.position.z), k = A.width / innerWidth, h = 1.7 * root.scale.x * limit / root.scale.x * k, x0 = Math.max(0, Math.round(p.x * k - h * 0.75)), y0 = Math.max(0, Math.round(p.y * k - h * 0.95)), w = Math.min(A.width - x0, Math.round(h * 1.5)), H = Math.min(A.height - y0, Math.round(h * 1.6));
      // Umriss: wo sich das Bild ohne Figur ändert
      const hidden = []; r.scene.traverse((o) => { if (o.isSkinnedMesh && o.visible) { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; if (Math.hypot(e[12] - root.position.x, e[14] - root.position.z) < 0.6) { hidden.push([o, o.layers.mask]); o.layers.mask = 0; } } }); const C = shot(fine); for (const [o, l] of hidden) o.layers.mask = l;
      const rad = Math.max(1, Math.ceil(r.perf.pixelRatio)), lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, px = (x, y) => (y * A.width + x) * 4, apart = (P, Q, x, y) => { const v = lum(P, px(x, y)); let lo = 999, hi = -1; for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const u = lum(Q, px(Math.min(A.width - 1, Math.max(0, x + i)), Math.min(A.height - 1, Math.max(0, y + j)))); if (u < lo) lo = u; if (u > hi) hi = u; } return v < lo - 40 || v > hi + 40; };
      let body = 0, diff = 0, far = 0; for (let y = y0; y < y0 + H; y++) for (let x = x0; x < x0 + w; x++) { const i = px(x, y), d = (P, Q) => Math.max(Math.abs(P[i] - Q[i]), Math.abs(P[i + 1] - Q[i + 1]), Math.abs(P[i + 2] - Q[i + 2])); if (d(A.data, C.data) > 12) body++; if (d(A.data, B.data) > 40) { diff++; if (apart(A.data, B.data, x, y) || apart(B.data, A.data, x, y)) far++; } }
      // weich: derselbe Wechsel über 15 Bilder, größte Änderung von einem Bild zum nächsten (60 je Sekunde)
      let worst = 0, half = null; shot(fine); D.figure.blend.time = 15e-6; D.figure.fixed.stage = fine + 1; dry(1, 0); D.step(1, 0); /* die Mitte ändert sich am schnellsten */ dry(6, 1e-6); D.step(1, 1e-6); let last = grab(); half = last; for (let i = 0; i < 2; i++) { D.step(1, 1e-6); const N = grab(); let n = 0; for (let y = y0; y < y0 + H; y++) for (let x = x0; x < x0 + w; x++) { const i = px(x, y); if (Math.max(Math.abs(N.data[i] - last.data[i]), Math.abs(N.data[i + 1] - last.data[i + 1]), Math.abs(N.data[i + 2] - last.data[i + 2])) > 40) n++; } worst = Math.max(worst, n / body); last = N; } D.figure.blend.time = 0.25;
      cv.width = w * 3; cv.height = H; cx.putImageData(A, -x0, -y0, x0, y0, w, H); cx.putImageData(half, w - x0, -y0, x0, y0, w, H); cx.putImageData(B, 2 * w - x0, -y0, x0, y0, w, H); rows.push({ text: `${name.padEnd(16)} ${what}  bei ${limit.toFixed(0)} Punkten/m (Zoom ${r.rig.vzoom.toFixed(2)}): ${(diff / body * 100).toFixed(1)} % anders, ${(far / body * 100).toFixed(2)} % sichtbar; überblendet höchstens ${(worst * 100).toFixed(1)} % je Bild; Umriss ${body} Punkte`, url: cv.toDataURL(), what });
    } D.figure.fixed.stage = null; return rows;
  }, [name.startsWith('foe') || name === 'boss' ? await page.evaluate((n) => window.__dev.figure.name(n), name) : name, near]);
  for (const q of rows) { console.log(region, device, q.text ?? q); if (out && q.url) writeFileSync(`${out}/${region}-${device}-${name}-${q.what[0] === 'f' ? 'fern' : 'voll'}.png`, Buffer.from(q.url.slice(22), 'base64')); }
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
