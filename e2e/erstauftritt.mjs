/**
 * Was kostet es, wenn ein Boss oder Gegner mitten in einer Karte zum ersten Mal erscheint? Der Weg führt über die Zuflucht, wo der Wald schon vorgebaut wird; zwölf Sekunden nach der Ankunft dort tritt der Boss auf, danach eine Gruppe Gegner, dann beides noch einmal als Gegenprobe.
 *   node e2e/erstauftritt.mjs <bau> [andererBau …] [--kern webkit|chromium] [--laeufe 2] [--sek 3] [--feuer 10]
 * Je Auftritt: Bild des Auftritts und Bilder danach (Rechenzeit der ganzen Schleife, ms). Zeichenaufrufe sind stumm.
 */
import { resolve } from 'node:path'; import { serve } from './hauptfaden/seite.mjs'; import { openPage } from './hauptfaden/fenster.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, CORE = take('kern', process.env.KERN || 'webkit'), RUNS = +take('laeufe', 2), SEC = +take('sek', 3), HUB = +take('feuer', 10), READY = `__app.screen === 'game' && !__app.curtain?.up`, builds = args.map((p) => resolve(p));
const q = (l, p) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), rows = new Map();
for (let k = 0; k < RUNS; k++) for (const root of k % 2 ? [...builds].reverse() : builds) {
  const s = await serve(root), b = await openPage(CORE), until = (c) => b.run(`while (!(${c})) await new Promise((ok) => setTimeout(ok, 20));`);
  try {
    await b.go(`http://127.0.0.1:${s.address().port}/?debug`); await until(`window.__app?.screen === 'title'`); await b.run(`__app.updateSettings((s) => { s.quality = 'medium'; }); __app.createCharacter('Torvald', 'guardian'); __app.profile.characters[0].level = 16; __app.profile.story.unlockedRegions = ['woods', 'valtheris']; __app.render.gov.frame = () => 'none'; __app.enterHub();`); await until(READY); await b.run(`__app.head('woods')`); await wait(HUB * 1000); await b.run(`__app.begin('woods', 'wanderer')`); await wait(300); await until(READY); await wait(12000);
    await b.run(`const app = __app, f = app.frame.bind(app); window.__ms = []; app.frame = (dt) => { const t = performance.now(); f(dt); __ms.push(performance.now() - t); }; const me = app.session.state.actors.find((a) => a.id === app.session.localId); me.stats.maxHp *= 1e5; me.hp = me.stats.maxHp;`);
    for (const [name, what] of [['vorher', ''], ['Boss, erstes Mal', 'hollow_stag'], ['Gruppe, erstes Mal', 'shadow_hunter mist_witch thorn_beast shadeling'], ['Boss, noch einmal', 'hollow_stag'], ['Gruppe, noch einmal', 'shadow_hunter mist_witch thorn_beast shadeling']]) {
      await b.run(`__ms.length = 0; const w = __app.session.world, me = w.actor(__app.session.localId); args[0].split(' ').filter(Boolean).forEach((id, i) => { const a = w.spawnEnemy(id, me.x + i * 1.5 - 2, me.z - 5, { level: 14 }); a.mem.alert = true; if (id === 'hollow_stag') w.state.run.bossId = a.id; });`, what); await wait(SEC * 1000); const ms = await b.run('return __ms'); const key = `${root.split('/').pop()} | ${name}`; (rows.get(key) ?? rows.set(key, []).get(key)).push(ms); await b.run(`const w = __app.session.world; for (const a of w.state.actors) if (a.team === 'foes') a.hp = 0, w.kill?.(a); w.state.actors = w.state.actors;`); await wait(700);
    }
    const e = await b.run('return __err'); if (e.length) console.log('Seitenfehler', [...new Set(e)].join(' | ').slice(0, 300));
  } finally { await b.end(); s.close(); }
}
for (const [k, l] of rows) console.log(k.padEnd(34), l.map((ms) => `erste drei ${ms.slice(0, 3).map((v) => v.toFixed(0)).join('/')}, längstes ${q(ms, 1).toFixed(1)}, p95 ${q(ms, 0.95).toFixed(1)}, Mitte ${q(ms, 0.5).toFixed(1)}`).join('  ||  '));
process.exit(0);
