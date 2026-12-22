/**
 * Rechenzeit und Speichermüll je Bild im Kampf zu viert, nach Funktion aufgeschlüsselt (V8-Profiler; ohne Grafikaufwand aussagekräftig, da der im Nebenprozess läuft).
 * node src/render/dev/profil.mjs [--region woods] [--kind crowd|boss] [--sec 6] [--drossel 4] [--q medium] [--baum pfad]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; };
const root = take('baum', process.cwd()), region = take('region', 'woods'), kind = take('kind', 'crowd'), sec = +take('sec', '6'), rate = +take('drossel', '4'), q = take('q', 'medium');
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
const page = await browser.newPage({ viewport: { width: 426, height: 197 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&party&q=${q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
const cdp = await page.context().newCDPSession(page), send = (m, p) => cdp.send(m, p), run = (from, s) => page.evaluate(([k, f, s]) => {
  const r = __dev.render, frame = r.frame, ms = []; let late = 0; r.frame = function (...x) { const n = r.gl.info.programs.length, t = performance.now(); frame.apply(r, x); ms.push(performance.now() - t); if (r.gl.info.programs.length > n) late++; }; const o = __dev.partyLoad(k, { sec: s, from: f, setup: !f }); r.frame = frame;
  const l = [...ms].sort((x, y) => x - y), at = (p) => +l[Math.floor((l.length - 1) * p)].toFixed(2); return { bilder: ms.length, mitte: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), ueber16: ms.filter((x) => x > 16.7).length, late, sim: o.sim, ms: o.ms, spitzen: ms.map((x, i) => [i, +x.toFixed(1)]).sort((x, y) => y[1] - x[1]).slice(0, 8) };
}, [kind, from, s]);
await run(0, 3); /* Einlaufen: Übersetzung des Skripts, Modelle, erste Wellen */ if (rate > 1) await send('Emulation.setCPUThrottlingRate', { rate });
console.log(`Bildzeit ohne Simulation, ${rate}-fach gedrosselt:`, JSON.stringify(await run(180, sec))); if (rate > 1) await send('Emulation.setCPUThrottlingRate', { rate: 1 });
const name = (f) => `${f.functionName || '(namenlos)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`, frames = (sec * 60) / 2, top = (m, n, u) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `  ${u(v).padStart(8)}  ${k}`).join('\n');
await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 200 }); await send('Profiler.start'); await run(180 + sec * 60, sec); const { profile } = await send('Profiler.stop'), self = new Map(), by = new Map(profile.nodes.map((n) => [n.id, n])); let all = 0;
profile.samples.forEach((id, i) => { const n = by.get(id), d = profile.timeDeltas[i] / 1000, k = name(n.callFrame); if (/^\((idle|program)\)/.test(k)) return; self.set(k, (self.get(k) ?? 0) + d); all += d; }); console.log(`\nEigenzeit je Bild samt Simulation, ungedrosselt: ${(all / frames).toFixed(2)} ms\n${top(self, 32, (v) => (v / frames).toFixed(3) + ' ms')}`);
await send('HeapProfiler.enable'); await send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await run(180 + sec * 120, sec); const heap = (await send('HeapProfiler.stopSampling')).profile, mem = new Map(); let sum = 0;
const walk = (n) => { const s = n.selfSize; if (s) { const k = name(n.callFrame); mem.set(k, (mem.get(k) ?? 0) + s); sum += s; } for (const c of n.children) walk(c); }; walk(heap.head); console.log(`\nAngelegter Speicher je Bild samt Simulation: ${(sum / frames / 1024).toFixed(1)} KB\n${top(mem, 32, (v) => (v / frames / 1024).toFixed(2) + ' KB')}`);
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
