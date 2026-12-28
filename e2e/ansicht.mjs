/**
 * Entwicklerwerkzeug: echte Spielansicht aus jedem Raum und von jeder Wegmitte eines Auftrags (kein Zoom, ohne Kämpfe und Anzeige), dazu Zeichenaufrufe und Dreiecke. Fester Startwert, zwei Stände lassen sich vergleichen.
 * node e2e/ansicht.mjs <ordner> cit_gate,frost_pass [--size 852x393] [--rooms S,A (Raumzeichen), „S-A“ = Wegmitte] [--nur-raeume] [--quality high] [--seed 7] [--dpr 1] [--wait 1.6] [--ui]
 * Mit --frei citadel statt eines Auftrags: die freie Expedition des Gebiets, Räume über ihre Nummer.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number), out = a[0], seed = +opt('seed', '7'), pick = opt('rooms', ''); mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [], jobs = a[1].split(',');
async function shoot(id) {
  const free = a.includes('--frei'), t = free ? null : questText(id), site = t?.sites[0], region = free ? id : siteOf(site).region, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1') }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.addInitScript((n) => { let s = n * 1777 + 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }, seed);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 200000 });
  await page.evaluate(([region, quest, q]) => { const app = window.__app; app.createCharacter('Test', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1; app.render.resize(); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; if (quest) app.questOf = () => quest; window.__old = app.session?.world; app.startExpedition(region, 'wanderer'); }, [region, t ? { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) } : null, opt('quality', 'high')]);
  await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.screen === 'game', null, { timeout: 200000 }); if (!a.includes('--ui')) await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const layout = t ? siteOf(site).layout : null, keys = layout ? Object.keys(layout.nodes) : null;
  const spots = await page.evaluate(([keys, links]) => { const w = window.__app.session.world, R = w.map.rooms; for (const r of R) (w.mem.spawned ??= {})[r.id] = true; for (const g of w.state.gates) g.closed = false; const l = R.map((r, i) => ({ key: keys?.[i] ?? String(i), name: r.name, x: r.x, z: r.z + 1 })); if (keys) for (const s of links.split(' ')) { const p = R[keys.indexOf(s[0])], q = R[keys.indexOf(s[2])]; const d = Math.hypot(q.x - p.x, q.z - p.z), t = (p.r + (d - p.r - q.r) / 2) / d; l.push({ key: s[0] + '-' + s[2], name: 'Weg', x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }); } return l; }, [keys, layout?.links ?? '']);
  for (const s of spots.filter((s) => (pick ? pick.split(',').includes(s.key) : !a.includes('--nur-raeume') || s.name !== 'Weg'))) {
    await page.evaluate((s) => { const app = window.__app, w = app.session.world; for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id); for (const p of w.heroes) { const q = w.freeSpot(s.x, s.z, 0.5) ?? s; p.stats.maxHp = p.hp = 1e6; p.x = p.px = q.x; p.z = p.pz = q.z; } for (const e of w.state.actors) if (!w.heroes.includes(e) && e.team !== 'foes') { e.x = e.px = s.x + 2; e.z = e.pz = s.z; } }, s);
    await page.waitForTimeout(+opt('wait', '1.6') * 1000); const perf = await page.evaluate(() => { const p = window.__renderPerf; return p ? `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke` : ''; }); console.log(id, s.key, s.name, perf); await page.screenshot({ path: `${out}/${id}.${s.key}.jpg`, type: 'jpeg', quality: 88 });
  }
  await page.close();
}
await Promise.all([0, 1, 2].slice(0, +opt('parallel', '3')).map(async () => { for (let id; (id = jobs.shift());) await shoot(id).catch((e) => errors.push(`${id}: ${e.message}`)); }));
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
