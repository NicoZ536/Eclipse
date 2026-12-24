/**
 * Dauerlast des Klangs: node e2e/audio.last.mjs [--min 20] [--tempo 1]   läuft in Echtzeit.
 * Kämpfe zu viert gegen 18 Gegner und gegen die Bosse, ohne Pause hintereinander, durch Player, Schleifen, Laute und Mischpult eines echten AudioContext. Ein Bild je 1/60 s.
 * Je Minute nach erzwungener Müllabfuhr: Knoten, die noch leben, laufende Stimmen, dekodierter Speicher, Rechenzeit je Bild und verlorene Zeit des Tonfadens. Am Ende darf nichts davon gewachsen sein.
 * Ergänzt e2e/dauerlauf.mjs (ein Spieler, ganzes Spiel). Chromium, nicht Safari.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, MIN = +opt('min', 20), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); }, browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
try {
  const p = await browser.newPage(), url = `http://127.0.0.1:${server.httpServer.address().port}/`; p.setDefaultTimeout(0); p.on('pageerror', (e) => check(false, e.message)); await p.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(url); await p.evaluate((m) => { window.__min = m; }, MIN);
  await p.evaluate(async () => {
    const alive = (window.__alive = new Set()), C = BaseAudioContext.prototype; let made = 0; for (const k of Object.getOwnPropertyNames(C)) if (/^create(?!Buffer$|PeriodicWave)/.test(k)) { const f = C[k]; C[k] = function (...x) { const n = f.apply(this, x); made++; alive.add(new WeakRef(n)); return n; }; }
    const { SCENES, record } = await import('/tests/audio.scene.ts'), { Bank, TOTAL } = await import('/src/audio/bank.ts'), { Mixer } = await import('/src/audio/mixer.ts'), { Player } = await import('/src/audio/player.ts'), { Loops } = await import('/src/audio/loops.ts'), { Utter } = await import('/src/audio/utter.ts'), { MANIFEST } = await import('/src/audio/manifest.ts');
    const names = Object.keys(SCENES).filter((n) => n === 'vier18' || n.startsWith('boss_') || n.startsWith('vier_')), recs = names.map(record), ctx = new AudioContext({ latencyHint: 'interactive' }), mixer = new Mixer(ctx, ctx.destination), bank = new Bank('/audio/', ctx), yaw = () => Math.PI * 1.25, player = new Player(ctx, mixer, bank, yaw), loops = new Loops(ctx, mixer, bank, player.ear, yaw), utter = new Utter(ctx, mixer.voice, '/audio/', mixer.hall, player.ear, yaw);
    const need = (r) => [...new Set(r.wishes.flatMap((w) => ('cue' in w ? [w.cue.name, w.cue.fallback] : 'loop' in w ? [w.loopCue.name] : [])).filter((n) => n && MANIFEST.sfx[n]))], T = (window.__t = { frames: [], n: 0, rounds: 0, scene: '', ctx, player, loops, bank, made: () => made, over: false, top: 0, TOTAL }), stop = performance.now() + window.__min * 60000;
    void (async () => {
      for (let k = 0; performance.now() < stop; k = (k + 1) % recs.length) {
        const r = recs[k]; T.scene = r.name; bank.need?.(need(r)); for (const n of need(r)) await bank.load(n).catch(() => {}); let i = 0, talk = 3; const from = ctx.currentTime;
        await new Promise((done) => { const tick = () => {
          const t0 = performance.now(), t = ctx.currentTime - from; for (; i < r.wishes.length && r.wishes[i].t <= t; i++) { const w = r.wishes[i]; Object.assign(player.ear, w.ear); if ('cue' in w) player.play(w.cue); else if ('stop' in w) player.stop(w.stop); else if ('retime' in w) player.retime(w.retime, w.end); else if ('lift' in w) player.lift(w.lift, w.db); else if ('move' in w) player.follow(w.move); else if ('loop' in w) loops.want(w.loop, w.loopCue); else if (w.held !== undefined) mixer.duck.hold(w.duck, w.held); else mixer.duck.trigger(w.duck, w.hold); }
          loops.update(true, false); mixer.crowd(r.name.startsWith('boss_') ? 0 : player.density, 1 / 60); if (t > talk) { talk += 5; utter.call(['c_guardian', 'c_healer', 'c_hunter'][Math.floor(talk) % 3], 'angry', { x: player.ear.x + 2, z: player.ear.z }, false, false, true); }
          T.frames.push(performance.now() - t0); T.n++; T.top = Math.max(T.top, player.active.length); if (t < r.seconds) setTimeout(tick, 1000 / 60); else { loops.clear(); done(); } }; tick(); }); T.rounds++;
      } player.silence?.(0.1); loops.clear(); T.over = true;
    })();
  }, null).catch((e) => { throw e; });
  const rows = [], t0 = Date.now();
  for (;;) {
    await p.waitForTimeout(rows.length ? 60_000 : 45_000); const r = await p.evaluate(async () => {
      const T = window.__t, f = T.frames.splice(0).sort((x, y) => x - y), sum = f.reduce((x, y) => x + y, 0); for (let i = 0; i < 3; i++) { gc(); await new Promise((r) => setTimeout(r, 60)); } for (const w of window.__alive) if (!w.deref()) window.__alive.delete(w); const kinds = {}; for (const w of window.__alive) { const k = w.deref()?.constructor.name.replace('Node', ''); kinds[k] = (kinds[k] ?? 0) + 1; }
      return { runden: T.rounds, szene: T.scene, knoten: window.__alive.size, erzeugt: T.made(), deckel: T.TOTAL, stimmen: T.player.active.length, top: T.top, mb: Object.values(T.bank.bytes()).reduce((x, y) => x + y, 0) / 1048576, heap: performance.memory.usedJSHeapSize / 1048576, ms: sum / Math.max(1, f.length), p99: f[Math.floor(f.length * 0.99)] ?? 0, max: f.at(-1) ?? 0, bilder: f.length, kinds, over: T.over };
    }); rows.push(r); console.log(`${((Date.now() - t0) / 60000).toFixed(1)} min · ${r.szene} · Knoten ${r.knoten} (erzeugt ${r.erzeugt}) · Stimmen ${r.stimmen} · Klänge ${r.mb.toFixed(1)} MiB · Heap ${r.heap.toFixed(1)} MB · ${r.ms.toFixed(3)} ms je Bild, p99 ${r.p99.toFixed(2)}, höchstens ${r.max.toFixed(1)}`); if (r.over) break;
  }
  await p.waitForTimeout(4000); const rest = await p.evaluate(async () => { for (let i = 0; i < 4; i++) { gc(); await new Promise((r) => setTimeout(r, 80)); } return { knoten: [...window.__alive].filter((w) => w.deref()).length, stimmen: window.__t.player.active.length }; });
  const mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1], third = Math.max(1, Math.floor(rows.length / 3)), early = rows.slice(0, third), late = rows.slice(-third), grows = (k, slack) => { const x = mid(early.map((r) => r[k])), y = mid(late.map((r) => r[k])); check(y <= x + slack, `${k}: anfangs ${x.toFixed(2)}, am Ende ${y.toFixed(2)} (höchstens +${slack})`); };
  console.log('Arten am Ende', JSON.stringify(rows.at(-1).kinds)); grows('knoten', 120); grows('heap', 8); check(Math.max(...rows.map((r) => r.mb)) <= rows[0].deckel, `dekodiert höchstens ${Math.max(...rows.map((r) => r.mb)).toFixed(1)} MiB (Deckel ${rows[0].deckel})`); grows('ms', 0.05); check(rows.at(-1).top <= 64, `höchstens ${rows.at(-1).top} Stimmen zugleich`); check(rest.stimmen === 0, `nach dem Ende laufen ${rest.stimmen} Stimmen, ${rest.knoten} Knoten leben (Mischpult und Vorrat)`);
} catch (e) { check(false, e.stack ?? e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
