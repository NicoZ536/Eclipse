/**
 * Übergang zwischen Räumen: Der Held geht geradewegs von Raum zu Raum durch den Wald (7 m/s), wer ihm nahe kommt, fällt. Im Takt von 60 Bildern; nennt die längsten Bilder mit ihren Teilen und den Ereignissen ringsum.
 *   npx vite build --minify false --outDir <bau>;  node e2e/raeume.mjs <webkit|chromium> <bau> [andererBau …]
 * Gleiche Zahl hinter „Welt“ heißt gleicher Lauf. Zeichenaufrufe sind stillgelegt (hauptfaden/buehne.mjs).
 */
import { resolve } from 'node:path';
import { closeStage, openStage } from './hauptfaden/buehne.mjs';
const [core, ...builds] = process.argv.slice(2);
for (const [k, build] of builds.entries()) {
  const p = await openStage(resolve(build), 'lauf', k, { core, mute: 'zeichnen', scale: 1 });
  await p.run(`__haupt.parts(); const app = __app, w = app.session.world, me = w.actor(app.session.localId), near = w.map.rooms.map((r) => [r.x, r.z]), path = []; let x = me.x, z = me.z, i = 0;
    while (near.length) { near.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); path.push(near.shift()); [x, z] = path.at(-1); } x = me.x; z = me.z;
    const step = w.step; w.step = function (d) {
      const [a, b] = path[i] ?? [x, z], l = Math.hypot(a - x, b - z); if (l < 1) i++; else { x += ((a - x) / l) * d * 7; z += ((b - z) / l) * d * 7; } me.x = x; me.z = z; me.hp = me.stats.maxHp; me.downed = false;
      for (const a of w.state.actors) if (a.team === 'foes' && !a.dead && Math.hypot(a.x - x, a.z - z) < 5) a.hp = 0.01; step.call(this, d); me.x = x; me.z = z; };
    window.__raeume = []; window.__bild = 0; app.on('sim', (e) => { if (/room|death/.test(e.type)) __raeume.push([__bild, e.type, e.what ?? '']); }); const frame = app.render.frame; app.render.frame = function (...a) { __bild++; return frame.apply(this, a); }; return __haupt.run(60)`);
  await p.run('__raeume.length = 0; __bild = 0;'); const r = await p.run('return __haupt.run(1500, true)'), events = await p.run('return __raeume'), t = r.ms.map((v, i) => v + r.stil[i]), s = [...t].sort((a, b) => a - b), q = (v) => s[Math.floor(s.length * v)].toFixed(2);
  console.log(`${build} ${core}: Mittel ${(t.reduce((a, b) => a + b) / t.length).toFixed(2)} p95 ${q(0.95)} p99 ${q(0.99)} max ${s.at(-1).toFixed(1)} | über 8 ms: ${t.filter((v) => v > 8).length} | Räume ${events.filter((e) => e[2] === 'enter').length} | Welt ${r.hash.toFixed(1)}`);
  for (const i of [...t.keys()].sort((a, b) => t[b] - t[a]).slice(0, 9)) console.log(`   Bild ${i}: ${t[i].toFixed(1)} ms  ${Object.entries(r.each[i]).filter(([, v]) => typeof v === 'number' && v > 0.9).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  ')}  ${events.filter((e) => Math.abs(e[0] - i) < 4).map((e) => e.slice(1).join(' ')).join(', ').slice(0, 90)}`);
  await p.end(); p.server.close();
}
await closeStage(); process.exit(0);
