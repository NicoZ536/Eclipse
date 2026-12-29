/**
 * Karten in der echten Spielansicht festhalten: jeder Raum, dazu auf Wunsch der Laufweg als Bilderreihe. Jedes Bild wird gerechnet statt abgewartet, darum ist eine Karte in Sekunden fertig.
 * node e2e/orte.mjs <ordner> woods_fog,prolog,woods@5 (freie Karte, Startwert 5),tuer:mill [--size 852x393] [--dpr 1] [--rooms 0,2 (auch Teile des Namens: Zolltor,Mole)] [--weg 14 (alle 14 m ein Bild vom Start zum Ende)] [--nur-weg] [--at x,z[;x,z] (feste Stellen)] [--uv u,v[;u,v] (nur prolog: Straßenmaße)] [--quality high] [--seed 7] [--neben 3 (Seiten zugleich)] [--zoom 1 (1.9 zeigt den ganzen Raum)] [--je-ort (gleichnamige Räume nur einmal)] [--zu (alle Tore geschlossen)]
 * Unter den Bildern stehen Zeichenaufrufe und Dreiecke sowie begehbare Stellen, an denen Hohes den Helden verdeckt (--verdeckt).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(a[0], { recursive: true });
const cacheDir = `node_modules/.vite-orte${process.env.TEIL ?? ""}`, server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'silent' }); await server.listen();
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts'), { DOORS } = await server.ssrLoadModule('/src/data/doors/index.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [], T0 = Date.now(), O = 196, D = Math.SQRT1_2;
const jobs = a[1].split(','), once = a.includes('--je-ort') ? new Set() : null; /* --je-ort: jeder Ort (Name) nur auf der ersten Karte, auf der er steht */
const lane = async () => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1') }); let id = ''; page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  await page.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
  while ((id = jobs.shift())) {
    const t = questText(id), [free, own] = id.split('@'), door = id.startsWith('tuer:') ? id.slice(5) : ''; if (!t && !own && !door && id !== 'prolog' && id !== 'frei') { errors.push(`${id} gibt es nicht`); continue; }
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?real&region=${t ? siteOf(t.sites[0]).region : own ? free : door ? DOORS[door].region : opt('region', 'woods')}&seed=${own ?? opt('seed', '7')}&q=${opt('quality', 'high')}${t ? `&quest=${id}` : id === 'prolog' ? '&scene=prolog' : door ? `&door=${door}` : ''}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__dev, null, { timeout: 120000 }); const rooms = await page.evaluate(() => __dev.map.rooms.map(({ id, x, z, name }) => ({ id, x, z, name }))), spots = [], pick = opt('rooms', ''), fixed = [...opt('at', '').split(';').filter(Boolean).map((q) => q.split(',').map(Number)), ...opt('uv', '').split(';').filter(Boolean).map((q) => { const [u, v] = q.split(',').map(Number); return [O - u * D + v * D, O - u * D - v * D]; })];
    if (fixed.length) fixed.forEach(([x, z], i) => spots.push({ x, z, name: `stelle${String(i).padStart(2, '0')}` }));
    else if (!a.includes('--nur-weg')) for (const r of rooms) if (once && (once.has(r.name) || !once.add(r.name))) continue; else if (!pick || pick.split(',').some((p) => p === String(r.id) || (/\D/.test(p) && r.name.includes(p)))) spots.push({ ...r, name: String(r.id).padStart(2, '0'), text: r.name });
    if (opt('weg', '') && !fixed.length) (await page.evaluate(async (gap) => {
      const m = __dev.map, { walkMask } = await import('/src/sim/world/gen/validate.ts'), row = m.w * 2, mask = walkMask(m, 0.6, []), s = m.spawn, end = m.rooms.find((r) => r.tags.includes('end')) ?? m.rooms.find((r) => r.type === 'boss') ?? m.rooms.at(-1);
      const start = Math.floor(s.z * 2) * row + Math.floor(s.x * 2), prev = new Int32Array(mask.length).fill(-1), q = [start]; prev[start] = start; let goal = start, best = 1e9;
      for (let k = 0; k < q.length; k++) { const i = q[k], d = Math.hypot((i % row) / 2 - end.x, Math.floor(i / row) / 2 - end.z); if (d < best) { best = d; goal = i; } for (const o of [1, -1, row, -row, row + 1, row - 1, 1 - row, -1 - row]) { const n = i + o; if (!mask[n] && prev[n] < 0) { prev[n] = i; q.push(n); } } }
      const line = []; for (let i = goal; i !== start; i = prev[i]) line.push([(i % row) / 2, Math.floor(i / row) / 2]); line.reverse(); const out = []; let d = gap; for (let i = 1; i < line.length; i++) { d += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (d >= gap) { d = 0; out.push(line[i]); } } return out;
    }, +opt('weg', '14'))).forEach(([x, z], i) => spots.push({ x, z, name: `weg${String(i).padStart(2, '0')}` }));
    if (a.includes('--zu')) await page.evaluate(() => { for (const g of __dev.session.world.state.gates) if (g.look !== 'tide' && g.look !== 'hidden') g.closed = true; });
    for (const q of spots) {
      const f = await page.evaluate(([x, z, zoom]) => { const p = __dev.session.world.freeSpot(x, z, 0.5) ?? { x, z }; return { ...__dev.look([p.x, p.z], zoom, 0, 4) }; }, [q.x, q.z, +opt('zoom', '1')]);
      await page.screenshot({ path: `${a[0]}/${id.replace(':', '_')}-${q.name}.png` }); console.log(`${Math.round((Date.now() - T0) / 1000)} s`, id, q.name, q.text ?? '', `(${q.x.toFixed(0)}, ${q.z.toFixed(0)})`, `${f.drawCalls} Aufrufe, ${f.triangles} Dreiecke`);
    }
    if (a.includes('--verdeckt')) console.log(id, 'verdeckt:', JSON.stringify(await page.evaluate(() => __dev.hidden(3))));
  }
  await page.close();
};
await Promise.all(Array.from({ length: Math.min(+opt('neben', '3'), jobs.length) }, lane));
console.log('Fehler:', JSON.stringify(errors)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
