/**
 * Entwicklerwerkzeug: Was an der Kurbel hängt oder im Schacht steckt, in vier Zuständen: vor der Ankunft, hängend, halb gekurbelt, angekommen.
 * node e2e/haengend.mjs <ordner> woods_cutters[:2],ash_salt [--size 852x393] [--dpr 2] [--quality high] [--zoom 1] [--port 5404 (laufender Vite-Server, sonst ein eigener)]
 * Ohne Zielnummer wird das erste Ziel mit Kurbel genommen.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number), dir = a[0], zoom = +opt('zoom', '1'); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
for (const job of a[1].split(',')) {
  const [id, at] = job.split(':'), t = questText(id), n = at === undefined ? t.beats.indexOf('winch') : +at, site = t.sites[0], page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '2') }); page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  try {
    await page.goto(`http://127.0.0.1:${opt('port', server.httpServer.address().port)}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 200000 });
    await page.evaluate(([region, quest, q]) => { const app = window.__app; app.createCharacter('Test', 'guardian'); app.updateSettings((s) => { s.quality = q; }); app.render.gov.frame = () => 'none'; app.render.gov.scale = 1; app.render.resize(); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; app.questOf = () => quest; app.startExpedition(region, 'wanderer'); }, [siteOf(site).region, { id, kind: t.kind, step: 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) }, opt('quality', 'high')]);
    await page.waitForFunction(() => window.__app.session?.world && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 200000 }); await page.addStyleTag({ content: '#ui { display: none !important; }' });
    const show = async (name, state) => {
      const info = await page.evaluate(([n, state]) => {
        const app = window.__app, w = app.session.world, goal = w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === n), b = w.mem.beats?.[n]; for (const r of w.map.rooms) (w.mem.spawned ??= {})[r.id] = true; for (const g of w.state.gates) g.closed = false;
        for (const e of [...w.state.actors]) if (e.team === 'foes') w.removeActor(e.id); for (const q of w.heroes) { q.stats.maxHp = q.hp = 1e6; const f = w.freeSpot(goal.x + 2.6, goal.z + 2.2, 0.5); q.x = q.px = f.x; q.z = q.pz = f.z; }
        if (state > 0) { b.mem.on = true; b.mem.p = state; } return { high: goal.data.high ?? 0, phase: b?.phase, x: goal.x, z: goal.z, leute: w.state.interactables.filter((i) => i.kind === 'npc').map((i) => [i.data.npc, i.data.n, +(i.x - goal.x).toFixed(1), +(i.z - goal.z).toFixed(1)].join(' ')) }; }, [n, state]);
      await page.waitForTimeout(2500); console.log(id, n, name, JSON.stringify(info)); const size = { width: width / zoom, height: height / zoom }; await page.screenshot({ path: `${dir}/${id}-${n}-${name}.png`, clip: { x: (width - size.width) / 2, y: (height - size.height) * 0.3, ...size } });
    };
    await show('1haengt', 0); await show('2halb', 0.5); await show('3unten', 1);
  } catch (e) { errors.push(`${id}: ${e.message.slice(0, 300)}`); }
  await page.close();
}
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
