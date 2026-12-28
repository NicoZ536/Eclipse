/**
 * Randkulissen dort, wo sie wirklich stehen: Spielansicht (iPhone quer) an Stellen dicht vor einem Rand, dazu Zeichenaufrufe und Dreiecke.
 * Die Karte hat einen festen Startwert, zwei Stände lassen sich also vergleichen.
 * node tools/modelle/rand.mjs <gebiet> <ordner> [anzahl Stellen, Standard 4]
 */
import { mkdirSync } from 'node:fs';
const [region, out, count = '4'] = process.argv.slice(2), root = new URL('../..', import.meta.url).pathname.replace(/\/$/, ''); mkdirSync(out, { recursive: true });
const { createServer } = await import('vite'); const { chromium } = await import('../../e2e/browser.mjs');
const server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => console.log('FEHLER', e.message));
await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app && window.__app.screen === 'title', null, { timeout: 200000 });
await page.evaluate((r) => { const a = window.__app, q = a.render; a.updateSettings((s) => { s.quality = 'high'; }); q.gov.frame = () => 'none'; a.createCharacter('Test', 'guardian'); const p = a.profile; a.character.level = 20; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
  for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'fleet_captain', 'councilman']) { p.story.bosses[b] = 'wanderer'; p.story.flags[`boss_${b}`] = true; } window.__old = a.session?.world; a.startExpedition(r, 'wanderer'); }, region);
await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.screen === 'game' && window.__app.session.world.state.time > 1.5, null, { timeout: 200000 });
await page.addStyleTag({ content: '#ui { display: none !important; }' });
// Je Raum eine Stelle, von der aus der Rand oben im Bild liegt (die Kamera blickt nach -x-z)
const spots = await page.evaluate((n) => { const w = window.__app.session.world, m = w.map, solid = (x, z) => m.solid[Math.floor(z) * m.w + Math.floor(x)], l = [];
  for (const r of m.rooms) { (w.mem.spawned ??= {})[r.id] = true; let best = null; for (let i = 0; i < m.solid.length; i++) { const x = (i % m.w) + 0.5, z = Math.floor(i / m.w) + 0.5; if (m.solid[i] || x < r.x || z < r.z || x > r.x + r.w || z > r.z + r.h) continue; const s = w.freeSpot(x, z, 0.5); if (!s || Math.hypot(s.x - x, s.z - z) > 0.3) continue; let d = 1; while (d < 9 && !solid(x - d * 0.7, z - d * 0.7)) d++; const rate = Math.abs(d - 3); if (!best || rate < best.rate) best = { x, z, rate }; } if (best) l.push(best); } return l.slice(0, n); }, +count);
console.log(region, spots.length, 'Stellen'); /* __near */ if (process.env.RAND_BAEUME) console.log(await page.evaluate(() => JSON.stringify(window.__app.session.world.map.props.filter((p) => /^tree/.test(p.kind)).map((p) => [p.kind, p.variant, +p.x.toFixed(1), +p.z.toFixed(1), +(p.scale ?? 1).toFixed(2)]))));
for (const [i, s] of spots.entries()) {
  await page.evaluate((s) => { const w = window.__app.session.world, me = w.players[0]; me.stats.maxHp = me.hp = 1e6; me.x = me.px = s.x; me.z = me.pz = s.z; }, s);
  await page.waitForTimeout(3000); await page.screenshot({ path: `${out}/${region}_${i}.png` }); console.log(i, s.x, s.z, await page.evaluate(() => { const p = window.__renderPerf; return p && `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke`; }));
}
await browser.close(); await server.close(); process.exit(0);
