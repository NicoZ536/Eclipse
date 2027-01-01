/**
 * Was kostet die Wahl der Sichtfenster (render/sight.ts) je Bild? Bauten wechseln sich alle 30 Bilder ab.
 *   npx vite build --minify false --outDir <bau>;  node e2e/sichtwahl.mjs <dicht|lauf|gefecht> <webkit|chromium> <bilder> <bau> [andererBau …]
 * `dicht`: Der Held läuft mit 5 m/s dicht hinter den 60 engsten Baumgruppen des Waldes entlang. „aufgeschnitten“ ist die mittlere Zahl der Dinge mit Fensterstoff und muss zwischen zwei Fassungen gleich bleiben.
 */
import { resolve } from 'node:path';
import { closeStage, openStage } from './hauptfaden/buehne.mjs';
const [scene, core, frames, ...builds] = process.argv.slice(2), dense = scene === 'dicht', pages = [];
for (const [k, build] of builds.entries()) {
  const p = await openStage(resolve(build), dense ? 'lauf' : scene, k, { core, mute: 'zeichnen', scale: 1 });
  await p.run(`const r = __app.render, o = r.sight.it ?? r.sight, update = o.update, occ = r.env.occluders, cut = occ.cut; window.__zeit = []; window.__zahl = [];
    o.update = function (...a) { const t = performance.now(); update.apply(this, a); __zeit.push(performance.now() - t); }; occ.cut = function (l, ...x) { __zahl.push(l.length); return cut.call(this, l, ...x); };
    if (args[0]) {
      const w = __app.session.world, me = w.actor(__app.session.localId), all = occ.items.filter((i) => i.box.max.y > 3), near = all.map((i) => [i, all.filter((j) => Math.hypot(i.x - j.x, i.z - j.z) < 9).length]).sort((a, b) => b[1] - a[1] || a[0].x - b[0].x).slice(0, 60).map((e) => e[0]), path = [];
      for (let at = near.shift(); at; ) { path.push([at.x - 1.2, at.z - 1.2]); near.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); at = near.shift(); if (at && Math.hypot(at.x - path.at(-1)[0], at.z - path.at(-1)[1]) > 25) break; }
      let k = 0, [x, z] = path[0]; const step = w.step; w.step = function (d) { const [a, b] = path[k % path.length], l = Math.hypot(a - x, b - z); if (l < 0.2) k++; else { const m = Math.min(l, d * 5); x += ((a - x) / l) * m; z += ((b - z) / l) * m; } me.x = x; me.z = z; me.hp = me.stats.maxHp; for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) a.hp = 0; step.call(this, d); me.x = x; me.z = z; };
    } return __haupt.run(args[1])`, dense, scene === 'gefecht' ? 10 : 120); pages.push(p);
}
for (const p of pages) await p.run('__zeit.length = 0; __zahl.length = 0');
for (let i = 0; i < +frames / 30; i++) for (const p of i % 2 ? [...pages].reverse() : pages) await p.run('await __haupt.run(30)');
for (const [k, p] of pages.entries()) { const r = await p.run('const s = [...__zeit].sort((a, b) => a - b), q = (v) => s[Math.floor((s.length - 1) * v)].toFixed(2); return [(s.reduce((a, b) => a + b) / s.length).toFixed(3), q(0.5), q(0.95), q(1), (__zahl.reduce((a, b) => a + b, 0) / __zahl.length).toFixed(2)]'); console.log(`${builds[k]} ${scene} ${core}: Mittel ${r[0]} Mitte ${r[1]} p95 ${r[2]} max ${r[3]} ms, aufgeschnitten ${r[4]}`); await p.end(); p.server.close(); }
await closeStage(); process.exit(0);
