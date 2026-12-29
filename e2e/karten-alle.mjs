/**
 * Viele Karten nacheinander in einer Seite zeichnen, jeder Raum ein Bild in der Spielansicht: Die Seite lädt und übersetzt nur einmal, danach kostet eine Karte wenige Sekunden.
 * node e2e/karten-alle.mjs <ordner> ash_sled:7 ashlands:1-30 "citadel:4:39,142;20,30" hub:2/3 [--neben 2] [--dpr 1] [--size 852x393] [--zoom 1] [--quality high] [--genau (Held genau an die Stelle, auch in Festes)]
 * Auftrag oder Gebiet, Startwert oder Bereich, auf Wunsch feste Stellen. `hub:ausbau/kapitel` ist die Zuflucht, Kapitel 5 = Tageslicht. Bildname: <karte>-<startwert>-<raum>.png, Raumnamen in <ordner>/raeume.txt.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number), out = a[0]; mkdirSync(out, { recursive: true });
const jobs = []; for (const j of a.slice(1)) { if (j.startsWith('--')) break; const [id, seed = '7', at = ''] = j.split(':'), [from, to] = seed.split('-').map(Number); if (id === 'hub') jobs.push({ id, seed: 7, stand: seed, at }); else for (let s = from; s <= (to ?? from); s++) jobs.push({ id, seed: s, at }); }
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir: 'node_modules/.vite-orte', logLevel: 'silent' }); await server.listen();
const errors = [], T0 = Date.now();
/** Je Spur ein eigener Browser: Ohne Grafikkarte zeichnet jeder in einem einzigen Prozess */
const lane = async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1') }); let j; page.on('pageerror', (e) => errors.push(`${j?.id}: ${e.message}`)); await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?real&region=woods&seed=7&q=${opt('quality', 'high')}`, { timeout: 120000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 120000 });
  while ((j = jobs.shift())) {
    const list = await page.evaluate(async ({ id, seed, stand, at }) => {
      const [{ LocalSession }, { newCharacter, newProfile }, { buildSetup }, { questText }, { siteOf }] = await Promise.all(['/src/app/LocalSession.ts', '/src/meta/profile.ts', '/src/meta/setup.ts', '/src/data/chapters/index.ts', '/src/sim/world/gen/sites.ts'].map((f) => import(f)));
      const t = questText(id), site = t?.sites[0], [level, life] = (stand ?? '2/0').split('/').map(Number), buildings = Object.fromEntries(['smithy', 'archive', 'sanctuary', 'market', 'training', 'portal'].map((b) => [b, level]));
      const spec = { regionId: t ? siteOf(site).region : id, seed, difficulty: 'wanderer', buildings, ...(id === 'hub' ? { life, ...(life === 5 ? { dawn: true } : {}) } : {}), ...(t ? { quest: { id, kind: t.kind, step: t.kind === 'boss' ? 'boss' : 'free', stage: 0, level: 1, site, ...(t.foe ? { foe: t.foe } : {}) } } : {}) };
      const s = new LocalSession(spec, buildSetup(newProfile(), newCharacter('Test', 'guardian')), null), st = s.world.state, me = st.actors.find((o) => o.id === s.localId), view = { role: 'solo', state: st, map: s.world.map, localId: s.localId, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} }, r = __dev.render;
      r.setLevel(s.world.map); window.__karte = { s, me, view, r }; return at ? at.split(';').map((q, i) => { const [x, z] = q.split(',').map(Number); return { name: `stelle${i}`, text: '', x, z }; }) : s.world.map.rooms.map((q) => ({ name: String(q.id).padStart(2, '0'), text: `${q.name} (${q.type})`, x: q.x, z: q.z }));
    }, j);
    for (const q of list) {
      await page.evaluate(([x, z, zoom, exact]) => { const { s, me, view, r } = __karte, p = exact ? { x, z } : s.world.freeSpot(x, z, 0.5) ?? { x, z }; me.x = me.px = p.x; me.z = me.pz = p.z; void zoom; for (let i = 0; i < 4; i++) r.frame(view, i ? 0.2 : 0.5); /* Zeit genug, dass sich das Sichtfenster öffnet */ }, [q.x, q.z, +opt('zoom', '1'), a.includes('--genau')]);
      const name = `${j.id}-${j.stand ? j.stand.replace('/', '_') : j.seed}-${q.name}`; await page.screenshot({ path: `${out}/${name}.png` }); appendFileSync(`${out}/raeume.txt`, `${name}\t${q.x.toFixed(0)},${q.z.toFixed(0)}\t${q.text}\n`);
    }
    console.log(`${Math.round((Date.now() - T0) / 1000)} s ${j.id} ${j.stand ?? j.seed}: ${list.length}`);
  }
  await browser.close();
};
await Promise.all(Array.from({ length: Math.min(+opt('neben', '2'), jobs.length) }, lane)); console.log('Fehler:', JSON.stringify(errors)); await server.close(); process.exit(errors.length ? 1 : 0);
