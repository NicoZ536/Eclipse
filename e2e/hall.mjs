/**
 * Hall einsetzen: Wann und wie lange hält `convolver.buffer = …` an, und steht dabei noch das Ladebild? Zuflucht, Aufbruch in den Wald und zurück.
 *   npx vite build --minify false --outDir <bau>;  node e2e/hall.mjs <webkit|chromium> <bau> [andererBau …]
 * In WebKit braucht der Ton ein stummes Gerät (Kopf von webkit.mjs), sonst läuft seine Uhr nicht.
 */
import { resolve } from 'node:path';
import { closeStage, openTitle } from './hauptfaden/buehne.mjs';
const [core, ...builds] = process.argv.slice(2);
for (const build of builds) {
  const p = await openTitle(resolve(build), 2, { core, scale: 1, steady: true });
  const r = await p.run(`const app = __app, log = [], veil = document.querySelector('.load-veil'), d = Object.getOwnPropertyDescriptor(ConvolverNode.prototype, 'buffer'); let where = '';
    Object.defineProperty(ConvolverNode.prototype, 'buffer', { ...d, set(b) { const t = performance.now(); d.set.call(this, b); log.push({ wo: where, ms: performance.now() - t, offen: veil.hidden || veil.classList.contains('load-out') }); } });
    app.updateSettings((s) => { s.quality = 'medium'; }); app.createCharacter('Torvald', 'guardian'); app.audio.unlock(); await new Promise((ok) => setTimeout(ok, 800)); const state = app.audio.ctx?.state; const there = (id) => new Promise((ok) => { const f = () => (app.screen === 'game' && app.session?.state.spec.regionId === id && !app.curtain?.up && !app.loader.busy ? setTimeout(ok, 5000) : setTimeout(f, 50)); f(); });
    where = 'Zuflucht'; app.enterHub(); await there('hub'); where = 'Wald'; app.startExpedition('woods', 'wanderer', 'free'); await there('woods'); return { state, log, raum: app.audio.reverb?.room, bytes: app.audio.reverb?.bytes };`);
  console.log(`${build.split('/').pop()} ${core}: Ton ${r.state}, am Ende klingt ${r.raum}, ${Math.round((r.bytes ?? 0) / 1024)} KB`); for (const x of r.log) console.log(`   ${x.wo.padEnd(9)} ${x.ms.toFixed(2)} ms ${x.offen ? 'im sichtbaren Spiel' : 'hinter dem Ladebild'}`); await p.end(); p.server.close();
}
await closeStage(); process.exit(0);
