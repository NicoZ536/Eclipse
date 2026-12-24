/**
 * Auftragsdinge nebeneinander, wie sie im Spiel stehen: echte Welt, echte Kamera, ohne Kampf. Für Vorher/Nachher-Bilder nach docs/GRAFIKSTIL.md.
 * node src/render/dev/dinge.mjs <ziel.png> --region frostcrown --liste '[{"q":"frost_sled","data":{"sled":true,"look":"sled","heat":10,"wood":3}}, …]' [--baum pfad] [--zoom 1] [--groesse 852x393] [--abstand 3.2] [--zeit 2 (Sekunden bis zum Bild)] [--folge 3 (so viele Bilder im Abstand von --zeit untereinander)]
 * q = Auftrag, dessen Aussehen gilt; dazu data, state, progress, rot, x, z (Versatz) und kind wie in Interactable. `lauf`: [vx, vz], das Ding bewegt sich
 */
import { chromium } from '@playwright/test'; import { createServer } from 'vite'; import { rmSync, writeFileSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; };
const root = take('baum', process.cwd()), region = take('region', 'frostcrown'), list = JSON.parse(take('liste', '[]')), zoom = +take('zoom', '1'), [width, height] = take('groesse', '852x393').split('x').map(Number), gap = +take('abstand', '3.2'), wait = +take('zeit', '2'), frames = +take('folge', '1'), dpr = +take('dichte', '2');
process.env.VITE_ETAPPEN = 'alle'; const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?real&q=medium&seed=7&region=${region}`); await page.waitForFunction(() => window.__dev);
const urls = await page.evaluate(([list, zoom, gap, wait, frames]) => {
  const m = __dev.map, st = __dev.state, env = __dev.render.env, room = m.rooms.filter((r) => r.type === 'combat').sort((p, q) => q.r - p.r)[0]; for (const i of st.interactables) if (Math.hypot(i.x - room.x, i.z - room.z) < 16) i.x += 500;
  // freie Mitte des größten Raums; Reihen laufen im Bild waagerecht, die Dinge blicken zur Kamera
  const free = (x, z) => env.field.sdAt(x, z) < -1 && !m.props.some((p) => p.collide > 0 && Math.hypot(p.x - x, p.z - z) < p.collide + 1.2); let at = room, best = -1; for (let dx = -8; dx <= 8; dx += 2) for (let dz = -8; dz <= 8; dz += 2) { const n = list.filter((_, k) => { const s = (k - (list.length - 1) / 2) * gap; return free(room.x + dx + s * Math.SQRT1_2, room.z + dz - s * Math.SQRT1_2); }).length - Math.hypot(dx, dz) * 0.02; if (n > best) { best = n; at = { x: room.x + dx, z: room.z + dz }; } }
  const all = list.map((o, k) => { const s = (k - (list.length - 1) / 2) * gap, i = { id: 9000 + k, kind: o.kind ?? 'quest', rot: Math.PI / 4 + (o.rot ?? 0), radius: 1, state: o.state ?? 0, prompt: o.prompt ?? 'x', hold: 1, roomId: -1, progress: o.progress ?? 0, x: at.x + s * Math.SQRT1_2 + (o.x ?? 0), z: at.z - s * Math.SQRT1_2 + (o.z ?? 0), data: o.data ?? {} }; return { o, i }; });
  __dev.render.rig.zoom = zoom; __dev.look([at.x + 1.7, at.z + 1.7], zoom, 0, 6); // der Held steht davor, als Maß
  for (const { o, i } of all) { m.quest = o.q; st.interactables.push(i); __dev.step(1, 1 / 30); } const out = [];
  for (let f = 0; f < frames; f++) { for (let n = 0; n < wait * 30; n++) { for (const { o, i } of all) { if (o.lauf) { i.x += o.lauf[0] / 30; i.z += o.lauf[1] / 30; } if (o.dann && n === 0 && f === 1) Object.assign(i, o.dann); } __dev.step(1, 1 / 30); } out.push(document.getElementById('game').toDataURL('image/png')); } return out;
}, [list, zoom, gap, wait, frames]);
urls.forEach((u, n) => writeFileSync(frames > 1 ? a[0].replace('.png', `-${n}.png`) : a[0], Buffer.from(u.slice(22), 'base64'))); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
