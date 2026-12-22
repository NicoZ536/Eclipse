/**
 * Messstand für den Klang: node e2e/audio.mjs [szenen|pegel|absenken|hall|verdichter] …   ohne Angabe alles, rund zwei Minuten.
 * Spielt echte Kämpfe der Simulation durch das Mischpult (OfflineAudioContext) und prüft die Abnahme aus docs/SOUNDDESIGN.md, 10.
 * Chromium, nicht Safari: Dort können die Verdichter etwas anders arbeiten. Kein Ersatz für Ohren.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const what = process.argv.slice(2), on = (n) => !what.length || what.includes(n), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); };
const browser = await chromium.launch();
try {
  const p = await browser.newPage(), url = `http://127.0.0.1:${server.httpServer.address().port}/`; p.on('pageerror', (e) => check(false, e.message)); await p.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(url);
  const run = (fn, ...args) => p.evaluate(async ([f, a]) => (await import('/e2e/audio.lab.ts'))[f](...a), [fn, args]);
  if (on('verdichter')) for (const [n, [got, set]] of Object.entries(await run('makeup'))) check(Math.abs(got - set) < 0.1, `${n}: Eigenverstärkung ${got} dB, zurückgenommen ${set} dB`);
  if (on('absenken')) {
    const rows = await run('ducks'), off = Math.max(...rows.map((r) => Math.abs(r.got - r.want))), late = Math.max(...rows.map((r) => Math.max(Math.abs(r.reach), Math.abs(r.back)))); check(off <= 0.5 && late <= 20 && rows.every((r) => r.got >= -14.01), `Absenktabelle: ${rows.length} Werte, größte Abweichung ${off.toFixed(2)} dB, ${late.toFixed(1)} ms`);
  }
  if (on('hall')) for (const r of await run('halls')) { const off = Math.max(...r.off.map(Math.abs)); check((r.mono || off <= 10) && r.corr >= -0.05 && r.corr <= 0.3, `${r.room}${r.mono ? ' (Handy)' : ''}: Nachhall ${r.off.join(' ')} % · Kanäle ${r.corr} · ${r.mb} MiB · ${r.ms} ms`); }
  if (on('pegel')) {
    const rows = []; for (let i = 0; i < 6; i++) rows.push(...(await run('levels', i, 6))); const loud = (r) => r.raw > -8, off = (r) => (loud(r) ? r.off > 1.5 || r.off < -4.5 : Math.abs(r.off) > 1.5), far = rows.filter(off), hit = rows.filter((r) => r.name === 'hit').map((r) => r.off), held = rows.filter((r) => loud(r) && r.off < -1.5);
    check(!far.length, `${rows.length} Fassungen einzeln auf ±1,5 dB am Ziel, ${far.length} Ausreißer ${far.map((r) => `${r.name}/${r.take} ${r.off}`).join(', ')}`); console.log(`  ${held.length} sehr laute hält die Verdichtung 1,5 bis ${-Math.min(...held.map((r) => r.off))} dB unter dem Ziel: ${[...new Set(held.map((r) => r.name))].join(' ')}`); check(hit.every((x) => Math.abs(x) <= 1), `leichter Treffer: ${hit.join(', ')} dB neben dem Ziel`); check(rows.every((r) => r.peak <= -1), `höchste Spitze einzeln ${Math.max(...rows.map((r) => r.peak))} dBTP`);
  }
  if (on('szenen')) { const names = await p.evaluate(async () => Object.keys((await import('/tests/audio.scene.ts')).SCENES)); let hot = 0;
    for (const n of names) { const r = await run('scene', n); if (r.before > -1) hot++; check(r.peak <= -1 && !r.missing.length, `${n}: Spitze ${r.peak} dBTP (vor dem Begrenzer ${r.before}), im Mittel ${r.loud} LUFS, ${r.wishes} Wünsche, ${r.ms} ms je Bild, höchstens ${r.msMax} ${r.missing.join(' ')}`); } check(hot > 0, `ohne Begrenzer lägen ${hot} von ${names.length} Szenen über −1 dBTP`); }
} catch (e) { check(false, e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
