/**
 * Bauplan gegen Modell in der echten Spielansicht: stellt jedes genannte Objekt an eine freie Stelle der Karte und fotografiert es zweimal,
 * links der Bauplan, rechts die Modelldatei. Gleiche Karte, gleiche Stelle, gleiches Licht; nur die genannten Stücke wechseln.
 * node tools/modelle/duell.mjs <gebiet> <ziel.png> <art/spielart,…>
 */
import { writeFileSync } from 'node:fs';
const [region, target, list = ''] = process.argv.slice(2), root = new URL('../..', import.meta.url).pathname.replace(/\/$/, ''), wanted = list.split(',').filter(Boolean);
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
/* Kleines steht vergrößert im Bild */ const placed = await page.evaluate((ids) => { const w = window.__app.session.world, m = w.map, free = (x, z, r) => { for (let a = 0; a < 12; a++) for (const q of [0, r * 0.5, r]) if (m.solid[Math.floor(z + Math.sin(a * 0.5236) * q) * m.w + Math.floor(x + Math.cos(a * 0.5236) * q)]) return false; return m.props.every((p) => Math.hypot(p.x - x, p.z - z) > r); };
  for (const r of m.rooms) (w.mem.spawned ??= {})[r.id] = true; const spots = [];
  for (const need of [4.5, 3.6, 2.8]) for (let i = 0; i < m.solid.length && spots.length < ids.length; i += 3) { const x = (i % m.w) + 0.5, z = Math.floor(i / m.w) + 0.5; if (m.solid[i] || !free(x, z, need) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 11)) continue; spots.push({ x, z }); }
  return Promise.all(ids.slice(0, spots.length).map(async (id, i) => { const { propGeometry } = await import('/src/render/props/index.ts'), { THEMES } = await import('/src/render/environment/theme.ts'); const [kind, v] = id.split('/'), s = spots[i]; m.props.push({ kind, variant: +v, x: s.x, z: s.z, rot: 0.4, scale: 1, collide: 0 }); const g = propGeometry(kind, +v, THEMES[m.regionId]); g.computeBoundingBox(); const b = g.boundingBox; return { id, ...s, size: Math.max(b.max.x - b.min.x, b.max.y, b.max.z - b.min.z) }; })); }, wanted);
if (placed.length < wanted.length) console.log(`nur ${placed.length} von ${wanted.length} Stellen frei`);
const shots = {};
for (const side of ['plan', 'modell']) {
  await page.evaluate(async ([side, ids]) => { const a = window.__app, { importedProps } = await import('/src/render/props/index.ts'); window.__of ??= importedProps.of; const mine = new Set(ids); importedProps.of = (k, v, t) => (side === 'plan' && mine.has(`${k}/${v}`) ? null : window.__of(k, v, t));
    const g = a.render.raiseLevel(a.session.world.map, a.session); /* gebündelt: Zwischen zwei Pausen zeichnet das Spiel jedes Mal ein ganzes Bild */ for (let since = performance.now(); ; ) { if (g.next().done) break; if (performance.now() - since > 1500) { await new Promise((r) => setTimeout(r, 0)); since = performance.now(); } } }, [side, wanted]);
  for (const s of placed) {
    await page.evaluate((s) => { const w = window.__app.session.world, me = w.players[0]; me.stats.maxHp = me.hp = 1e6; for (const a of [...w.state.actors]) if (a.team !== 'heroes') w.removeActor(a.id); /* Gegner stehen sonst im Bild */ for (const a of w.state.actors) { a.x = a.px = s.x + 4.4; a.z = a.pz = s.z + 2.2; } const off = s.size > 3.5 ? 3.4 : 2; me.x = me.px = s.x + off; me.z = me.pz = s.z + off; }, s);
    await page.waitForTimeout(1500); (shots[s.id] ??= []).push((await page.screenshot({ clip: s.size > 3.5 ? { x: 226, y: 0, width: 400, height: 330 } : { x: 330, y: 66, width: 200, height: 165 } })).toString('base64'));
  }
}
const across = 3, sheet = await browser.newPage({ viewport: { width: across * 640, height: 200 } });
await sheet.setContent(`<body style="margin:0;display:grid;gap:6px;background:#888;grid-template-columns:repeat(${across},1fr)">${placed.map((s) => `<div style="position:relative;display:flex;gap:1px">${shots[s.id].map((b) => `<img style="width:50%" src="data:image/png;base64,${b}">`).join('')}<b style="position:absolute;left:4px;top:2px;background:#fff;font:14px sans-serif">${s.id}: Bauplan | Modell</b></div>`).join('')}`);
writeFileSync(target, await sheet.screenshot({ fullPage: true })); console.log(target); await browser.close(); await server.close(); process.exit(0);
