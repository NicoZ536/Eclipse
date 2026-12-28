/**
 * Entwicklerwerkzeug: jeder Raum und jede Wegmitte vieler Aufträge in der echten Spielansicht, ohne Bedienelemente, mit festem Startwert (vorher und nachher vergleichbar).
 * node e2e/karten-bogen.mjs <ordner> valtheris_camp,cellar_bell | valtheris | undercity [--size 852x393] [--dpr 1] [--seiten 3] [--raum A,E] [--ohne-wege] [--hud] [--weit 1.6 (Kamera weiter weg)] [--quality high]
 * Zu jedem Bild stehen Zeichenaufrufe und Dreiecke in <ordner>/werte.txt. Etappen: VITE_ETAPPEN=alle davor setzen.
 */
import { mkdirSync, appendFileSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const [width, height] = opt('size', '852x393').split('x').map(Number), out = a[0], only = opt('raum', '').split(',').filter(Boolean); mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
await server.ssrLoadModule('/src/sim/content.ts'); const { generateLevel } = await server.ssrLoadModule('/src/sim/world/generator.ts');
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf, SITES } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const jobs = a[1].split(',').flatMap((id) => (questText(id) ? questText(id).sites.map((site) => ({ id, site })) : SITES.filter((s) => s.region === id && s.id.startsWith('q_')).map((s) => ({ id: s.id.slice(2), site: s.id })))).filter((j) => questText(j.id) && siteOf(j.site));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
/** Eine Seite spielt viele Aufträge nacheinander: Laden und Übersetzen der Farben kostet ohne Grafikkarte am meisten */
async function open() {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), hasTouch: true, isMobile: true }); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
  await page.evaluate((quality) => { const app = window.__app; app.updateSettings((s) => { s.quality = quality; }); if (app.render.gov) app.render.gov.frame = () => 'none'; app.createCharacter('Test', 'guardian'); for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { app.profile.story.bosses[b] = 'wanderer'; app.profile.story.flags[`boss_${b}`] = 1; } }, opt('quality', 'high')); return page;
}
async function one(page, { id, site }) {
  const t = questText(id), region = siteOf(site).region, plan = siteOf(site).layout;
  await page.evaluate(([region, quest]) => { const app = window.__app; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region]; app.questOf = () => quest; window.__old = app.session?.world; app.startExpedition(region, 'wanderer'); }, [region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }]);
  await page.waitForFunction(() => window.__app.session?.world && window.__app.session.world !== window.__old && window.__app.session.world.state.run.quest && window.__app.screen === 'game', null, { timeout: 120000 });
  if (!a.includes('--hud')) await page.addStyleTag({ content: '#ui{display:none!important}' });
  const keys = Object.keys(plan.nodes), stops = await page.evaluate(([keys, links, ways, far]) => {
    const w = window.__app.session.world, r = w.map.rooms, l = []; w.state.run.quest.complete = true; for (const q of r) (w.mem.spawned ??= {})[q.id] = true; for (const g of w.state.gates) g.closed = false; if (far) { const c = window.__app.render.rig ?? window.__app.render.camera; if (c && 'zoom' in c) c.zoom = far; }
    keys.forEach((k, i) => l.push([k, r[i].x, r[i].z, r[i].name])); if (ways) for (const s of links.split(' ')) { const p = r[keys.indexOf(s[0])], q = r[keys.indexOf(s[2])]; l.push([s[0] + '_' + s[2], (p.x + q.x) / 2, (p.z + q.z) / 2, 'Weg']); } return l; }, [keys, plan.links, !a.includes('--ohne-wege'), +opt('weit', '0')]);
  for (const [k, x, z, name] of stops) {
    if (only.length && !only.includes(k)) continue;
    await page.evaluate(([x, z]) => { const w = window.__app.session.world; for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id); for (const p of w.heroes) { const s = w.freeSpot(x, z, 0.5); p.stats.maxHp = p.hp = 1e6; p.x = p.px = s.x; p.z = p.pz = s.z; } }, [x, z]);
    await page.evaluate((n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }), +opt('bilder', '4')); /* Bilder abwarten statt Zeit: Ohne Grafikkarte dauert jedes lange */ await page.screenshot({ path: `${out}/${id}-${k}.png` });
    appendFileSync(`${out}/werte.txt`, `${id} ${k} ${name}: ${await page.evaluate(() => { const p = window.__app.render.perf; return p ? `${p.drawCalls} Aufrufe, ${p.triangles} Dreiecke` : ''; })}\n`);
  }
}
await Promise.all(Array.from({ length: +opt('seiten', '3') }, async () => { const page = await open(); for (let j; (j = jobs.shift()); ) await one(page, j).catch((e) => errors.push(`${j.id}: ${e.message}`)); }));
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
