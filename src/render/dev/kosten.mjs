/**
 * Kosten je Gebiet, wie sie ein iPhone 15 Pro trägt: Zeichenaufrufe, Dreiecke, Schatten, Texturen, Speicher auf der Grafikkarte, Lichter, Aufbau- und Rechenzeit. Zählt Arbeit, keine Bildraten.
 * node src/render/dev/kosten.mjs [--regions woods,frostcrown] [--orte hub,tuer:mill,jagd:cap_banner,auftrag:doors_mill@woods] [--teil ruhe,kampf,boss] [--sek 5] [--seed 7] [--baum pfad] [--json datei] [--wechsel: nur zehn Gebietswechsel]
 * Neue Etappen: VITE_ETAPPEN=alle davor setzen. ruhe = jeder Raum einmal angesehen; kampf und boss = echte Simulation, allein und zu viert.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { asPhone, VIEWS } from './geraet.mjs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => a.includes('--' + n);
const root = take('baum', process.cwd()), regions = take('regions', 'woods,valtheris,sanctum,ashlands,citadel,frostcrown,lightsands,skychain,mistsea,undercity,morningland').split(',').filter(Boolean), extra = take('orte', '').split(',').filter(Boolean), parts = take('teil', 'ruhe,kampf,boss').split(','), sec = +take('sek', '5'), seed = take('seed', '7'), json = take('json', '');
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
/** Buchhaltung der Grafikkarte: was angelegt und noch nicht gelöscht ist, in Bytes */
const ledger = () => {
  const P = WebGL2RenderingContext.prototype, live = { buffer: new Map(), texture: new Map(), target: new Map() }, bound = { b: {}, t: {}, r: null }, bpp = (f) => ({ 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x8d70: 16, 0x8c3a: 4, 0x822b: 2, 0x8229: 1, 0x822f: 4, 0x822d: 2, 0x822e: 4, 0x8236: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x1908: 4, 0x8051: 3, 0x8c41: 3, 0x8d62: 2 })[f] ?? 4;
  const wrap = (k, f) => { const g = P[k]; if (g) P[k] = function (...a) { f.apply(this, a); return g.apply(this, a); }; };
  wrap('bindBuffer', (t, b) => { bound.b[t] = b; }); wrap('bufferData', (t, d) => { const b = bound.b[t]; if (b) live.buffer.set(b, typeof d === 'number' ? d : d?.byteLength ?? 0); }); wrap('deleteBuffer', (b) => live.buffer.delete(b));
  wrap('bindTexture', (t, x) => { bound.t[t] = x; }); const tex = (t) => bound.t[t >= 0x8515 && t <= 0x851a ? 0x8513 : t];
  wrap('texStorage2D', (t, n, f, w, h) => { const x = tex(t); if (x) live.texture.set(x, w * h * bpp(f) * (n > 1 ? 4 / 3 : 1) * (t === 0x8513 ? 6 : 1)); }); wrap('texStorage3D', (t, n, f, w, h, d) => { const x = tex(t); if (x) live.texture.set(x, w * h * d * bpp(f) * (n > 1 ? 4 / 3 : 1)); }); wrap('texImage2D', function (...a) { const [t, level, f] = a, x = tex(t); if (x && !level && a.length >= 9) live.texture.set(x, a[3] * a[4] * bpp(f)); }); wrap('deleteTexture', (x) => live.texture.delete(x));
  wrap('bindRenderbuffer', (_t, r) => { bound.r = r; }); wrap('renderbufferStorage', (_t, f, w, h) => { if (bound.r) live.target.set(bound.r, w * h * bpp(f)); }); wrap('renderbufferStorageMultisample', (_t, n, f, w, h) => { if (bound.r) live.target.set(bound.r, Math.max(1, n) * w * h * bpp(f)); }); wrap('deleteRenderbuffer', (r) => live.target.delete(r));
  window.__gpu = () => Object.fromEntries(Object.entries(live).flatMap(([k, m]) => [[k, m.size], [k + 'Mb', +([...m.values()].reduce((s, v) => s + v, 0) / 1048576).toFixed(1)]]));
};
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: VIEWS.handy.width, height: VIEWS.handy.height }, deviceScaleFactor: VIEWS.handy.dpr }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) console.log('Fehler', m.text().slice(0, 500)); });
  await asPhone(page); await page.addInitScript(ledger); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?real&q=${VIEWS.handy.q}&seed=${seed}&${query}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
  await page.evaluate(() => { const t = __dev.render.post.target; t.scissor.set(0, 0, 1, 1); t.scissorTest = true; }); return page;
};
const store = json && existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')) : {}, keep = () => { if (json) writeFileSync(json, JSON.stringify(store, null, 1)); };
/** Ruhig: jeder Raum einmal, dazu Boss und Start */
const calm = (page, only) => page.evaluate((only) => {
  const m = __dev.map, spots = only ?? [[m.spawn.x, m.spawn.z], ...m.rooms.map((r) => [r.x, r.z])], rows = []; __dev.look(spots[0], 1, 0, 12); const c = __dev.cost(); c.take(0);
  c.stop(); for (const at of spots) { __dev.look(at, 1, 0, 8); const d = __dev.cost(); __dev.step(2, 1 / 30); const o = d.take(0); d.stop(); rows.push([o.calls, o.tris, o.shadowCalls, o.shadowTris]); }
  const at = (i, q) => { const l = rows.map((r) => r[i]).sort((a, b) => a - b); return Math.round(l[Math.floor((l.length - 1) * q)]); }, env = __dev.render.env; globalThis.gc?.();
  return { orte: rows.length, aufrufe: [at(0, 0.5), at(0, 1)], dreiecke: [at(1, 0.5), at(1, 1)], schatten: [at(2, 1), at(3, 1)], lichterKarte: m.lights.length, lichterAn: __dev.render.lights?.stat?.length + __dev.render.lights?.dyn?.length || null, aufbauMs: Math.round(__dev.buildMs), heapMb: Math.round(performance.memory.usedJSHeapSize / 1048576), gpu: window.__gpu(), geometrien: __dev.render.gl.info.memory.geometries, texturen: __dev.render.gl.info.memory.textures, programme: __dev.render.gl.info.programs.length };
}, only ?? null);
/** Der Kampf hängt am Raum (hohe Dinge vor der Figur, Objekte daneben): Die Meute wird darum in bis zu vier Räumen gemessen, Mitte und Höchstwert über alle */
const fight = (page, kind, o = {}) => page.evaluate(([kind, o]) => {
  const l = __dev.map.rooms.filter((r) => r.type === 'combat' || r.type === 'elite'), n = Math.min(4, l.length), at = o.at || kind === 'boss' ? [o.at] : Array.from({ length: n }, (_, i) => { const r = l[Math.floor((i * l.length) / n)]; return { x: r.x, z: r.z }; }), runs = at.map((q) => __dev.partyLoad(kind, { ...o, sec: kind === 'boss' ? o.sec : o.sec / 2, ...(q ? { at: q } : {}) })), mean = (f) => +(runs.reduce((a, r) => a + f(r), 0) / runs.length).toFixed(2), top = (f) => Math.max(...runs.map(f));
  return { aufrufe: [Math.round(mean((r) => r.calls)), top((r) => r.maxCalls)], dreiecke: [Math.round(mean((r) => r.tris)), top((r) => r.maxTris)], jeRaum: runs.map((r) => [r.calls, r.tris]), figuren: [Math.round(mean((r) => r.figures)), top((r) => r.maxFigures)], fenster: top((r) => r.windows), simMs: mean((r) => r.sim), ms: Object.fromEntries(Object.keys(runs[0].ms).map((k) => [k, mean((r) => r.ms[k].mitte)])), neueProgramme: runs.at(-1).programs[1] - runs[0].programs[0], ende: runs.at(-1).mem.at(-1) };
}, [kind, { sec, own: true, ...o }]);
const line = (n, r) => console.log(n.padEnd(30), JSON.stringify(r));
if (flag('wechsel')) {
  // Zwei Runden durch alle Gebiete. Erst drei Durchgänge der Speicherbereinigung geben die Rechenfelder der Netze wirklich zurück, `gc()` in der Seite genügt nicht
  const page = await open('region=hub'), cdp = await page.context().newCDPSession(page), out = []; for (let i = 0; i < 2; i++) for (const id of ['hub', ...regions]) { const r = await page.evaluate((id) => ({ id, ...__dev.switchTo(id)[0], gpu: window.__gpu() }), id); for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'), mb = (n) => Math.round((n ?? 0) / 1048576); out.push({ ...r, jsMb: mb(h.usedSize), felderMb: mb(h.backingStorageSize) }); line(id, out.at(-1)); }
  store.wechsel = out; keep(); await page.close();
} else {
  for (const region of regions) {
    const row = (store[`${region}#${seed}`] ??= {}); for (const crew of [1, 4]) {
      const page = await open(`region=${region}${crew > 1 ? '&party' : ''}`); if (crew === 1 && parts.includes('ruhe')) line(`${region} ruhig`, (row.ruhe = await calm(page)));
      for (const kind of ['kampf', 'boss']) if (parts.includes(kind)) line(`${region} ${kind} ×${crew}`, (row[`${kind}${crew}`] = await fight(page, kind === 'boss' ? 'boss' : 'crowd'))); keep(); await page.close();
    }
  }
  for (const spot of extra) {
    const [what, id] = spot.split(':'), row = (store[`${spot}#${seed}`] ??= {}), many = parts.length > 1 || parts[0] !== 'ruhe';
    for (const crew of [1, 4]) {
      const party = crew > 1 ? '&party' : '', page = await open(what === 'tuer' ? `region=woods&door=${id}${party}` : what === 'jagd' ? `region=woods${party}` : what === 'auftrag' ? `region=${id.split('@')[1]}&quest=${id.split('@')[0]}${party}` : `region=${what}&alles${party}`);
      if (crew === 1 && what === 'tuer') line(`${spot} ruhig`, (row.ruhe = await calm(page, await page.evaluate(() => ['annex', 'door', 'exit'].filter((n) => __dev.index[n]).map((n) => [__dev.index[n].x, __dev.index[n].z]))))); if (crew === 1 && what === 'hub') line(`${spot} ruhig`, (row.ruhe = await calm(page)));
      if (what === 'auftrag') { if (crew === 1) line(`${spot} ruhig`, (row.ruhe = await calm(page))); if (many) line(`${spot} kampf ×${crew}`, (row[`kampf${crew}`] = await fight(page, 'crowd'))); }
      if (many && what === 'tuer') line(`${spot} boss ×${crew}`, (row[`boss${crew}`] = await fight(page, 'boss', { boss: `${{ boathouse: 'boat', chainforge: 'forge' }[id] ?? id}_warden`, at: await page.evaluate(() => __dev.index.annex) })));
      if (many && what === 'jagd') line(`${spot} boss ×${crew}`, (row[`boss${crew}`] = await fight(page, 'boss', { boss: id, foes: ['sol_pike', 'sol_shield', 'sol_crossbow', 'sol_drum', 'sol_medic', 'sol_hook', 'sol_sapper', 'war_hound'] }))); keep(); await page.close();
    }
  }
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
