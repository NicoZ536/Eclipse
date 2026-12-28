/**
 * Entwicklerwerkzeug: Laufweg eines Auftrags als Bilderreihe in der echten Spielansicht, zum Beurteilen eines Kartenumbaus vorher und nachher.
 * node e2e/raumbild.mjs <ordner> ash_sled,ash_links [--size 852x393,1600x900] [--dpr 1] [--weg 18 (zusätzlich alle 18 m des Hauptwegs)] [--rooms S,A] [--seed 7] [--region lightsands (freie Karte statt Auftrag)] [--quality high]
 * Gegner sind fort, die Anzeige ist aus, der Held steht dort, wo man den Raum betritt und in dessen Mitte. Dazu Zeichenaufrufe und Dreiecke je Bild.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const sizes = opt('size', '852x393,1600x900').split(',').map((s) => s.split('x').map(Number)), every = +opt('weg', '0'), only = opt('rooms', ''), region = opt('region', ''); mkdirSync(a[0], { recursive: true });
process.env.VITE_ETAPPEN ??= 'alle';
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
await server.ssrLoadModule('/src/sim/world/generator.ts');
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
const t0 = performance.now();
for (const id of (region ? [region] : a[1].split(','))) {
  const t = region ? null : questText(id), site = t && (siteOf(`q_${id}`)?.id ?? t.sites[0]);
  // Jede Karte in einer eigenen Seite: Sonst liegt noch der Lauf davor im Speicher
  const page = await browser.newPage({ viewport: { width: sizes[0][0], height: sizes[0][1] }, deviceScaleFactor: +opt('dpr', '1') }); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // Eigene Uhr: Ohne Grafikkarte dauert ein Bild lange. Sobald `__takt` gesetzt ist, laufen nur noch so viele Bilder, wie bestellt sind, jedes zählt 1/10 s
    const raf = window.requestAnimationFrame.bind(window); let clock = 0; window.__takt = null; window.requestAnimationFrame = (fn) => raf((t) => { const go = (n) => { if (window.__takt === null) { clock = Math.max(clock + 8, n); return fn(clock); } if (window.__takt > 0) { window.__takt--; clock += 100; return fn(clock); } setTimeout(() => raf(go), 15); }; go(t); }); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 200000 });
  await page.evaluate(([region, quest, q]) => { const app = window.__app; app.createCharacter('Test', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1; app.render.resize(); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; if (quest) app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [region || siteOf(site).region, t && { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('quality', 'high')]);
  await page.waitForFunction((q) => { const w = window.__app.session?.world; return w && window.__app.screen === 'game' && (!q || w.state.run.quest) && w.state.time > 0.4; }, !region, { timeout: 200000 }); await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const nodes = t ? siteOf(site).layout.nodes : null, keys = nodes && Object.keys(nodes);
  const spots = await page.evaluate(([keys, nodes, every, only]) => {
    const w = window.__app.session.world, m = w.map; w.state.run.quest && (w.state.run.quest.complete = true); for (const r of m.rooms) (w.mem.spawned ??= {})[r.id] = true; for (const p of w.heroes) { p.stats.maxHp = p.hp = 1e6; } for (const g of w.state.gates) g.closed = false;
    const near = (r) => { if (!keys) return String(r.id); let best = '', d = 1e9; for (const k of keys) { const [, x, z] = nodes[k], e = Math.min(Math.hypot(x - r.x, z - r.z), Math.hypot(z - r.x, x - r.z)); if (e < d) { d = e; best = k; } } return best; };
    const out = m.rooms.map((r) => ({ key: near(r), name: r.name, x: r.x + 0.6, z: r.z + 1.6, depth: r.depth })).sort((p, q) => p.depth - q.depth).filter((r) => !only || only.split(',').includes(r.key));
    if (every) { // Strecke von Raum zu Raum: auf der Karte gesucht, wie man läuft
      const main = out.slice(), W = m.w, H = m.h, bfs = (s, e) => { const from = new Int32Array(W * H).fill(-1), q = [Math.floor(s.z) * W + Math.floor(s.x)], goal = Math.floor(e.z) * W + Math.floor(e.x); from[q[0]] = q[0]; for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === goal) break; for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) { const n = c + d; if (from[n] < 0 && !m.solid[n] && !m.solid[n + 1] && !m.solid[n - 1] && !m.solid[n + W] && !m.solid[n - W]) { from[n] = c; q.push(n); } } } const p = []; for (let c = goal; from[c] >= 0 && from[c] !== c; c = from[c]) p.push(c); return p.reverse(); };
      for (let i = 1; i < main.length; i++) { const p = bfs(main[i - 1], main[i]); for (let k = every; k < p.length - every * 0.6; k += every) out.push({ key: `${main[i - 1].key}${main[i].key}${Math.round(k / every)}`, name: 'Weg', x: (p[k] % W) + 0.5, z: Math.floor(p[k] / W) + 0.5, depth: 0 }); } }
    return out;
  }, [keys, nodes, every, only]);
  for (const [width, height] of sizes) { await page.setViewportSize({ width, height });
    for (const s of spots) {
      await page.evaluate(([x, z]) => { const w = window.__app.session.world; for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id); for (const p of w.heroes) { const s = w.freeSpot(x, z, 0.5); p.x = p.px = s.x; p.z = p.pz = s.z; } window.__app.render.rig.snap?.(x, z); }, [s.x, s.z]);
      await page.evaluate(() => { window.__takt = 3; }); await page.waitForFunction(() => window.__takt === 0, null, { timeout: 120000, polling: 30 }); await page.waitForTimeout(60); const f = await page.evaluate(() => { const p = window.__renderPerf; return p && `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke`; });
      console.log(id, width, s.key, s.name, f); await page.screenshot({ path: `${a[0]}/${id}-${width}-${s.key}.jpg`, type: 'jpeg', quality: 82 }); } }
  console.log(id, 'fertig', Math.round((performance.now() - t0) / 1000), 's'); await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
