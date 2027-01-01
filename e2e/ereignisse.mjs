/**
 * Ereignisräume, Händler, Schreine, Rätsel und Lager einer freien Expedition im Bild: ankommen, ansprechen, erste Wahl treffen, Folge ansehen. Gegner ringsum werden vorher entfernt.
 * node e2e/ereignisse.mjs <ordner> woods:3,sanctum:7 [--nur soul_scales,honest_stall | alles (auch Schreine, Rätsel, Lager, Truhen)] [--size 852x393] [--dpr 1] [--cls guardian] [--quality high] [--schrift 1] [--wahl 0 (welche Antwort)]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
import { mute } from './stumm.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number), only = opt('nur', ''), phone = height < 600; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
for (const job of a[1].split(',')) {
  const [region, seed] = job.split(':'), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '1'), ...(phone ? { hasTouch: true, isMobile: true } : {}) }), begin = Date.now(); let n = 0;
  page.on('pageerror', (e) => errors.push(`${job}: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(`${job}: ${m.text().slice(0, 300)}`); });
  const shot = (name) => page.screenshot({ path: `${dir}/${region}${seed}-${String(++n).padStart(2, '0')}-${name}.png` });
  /** Rechnet und zeichnet n Bilder; gezeichnet werden nur die letzten */
  const pass = (count) => page.evaluate(async (c) => { for (let i = 0; i < c; i++) { window.__stumm = i < c - 3; window.__schritt(1 / 30); if (i % 3 === 0) await new Promise((r) => setTimeout(r)); } for (const e of document.querySelectorAll('.region')) e.style.display = 'none'; }, count);
  await page.addInitScript(mute);
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel=0`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
    await page.evaluate(async ([region, seed, cls, quality, scale]) => {
      const app = window.__app, { Regions } = await import('/src/sim/registry.ts'); app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = quality; s.uiScale = scale; }); app.character.level = Regions.get(region).level; const s = app.profile.story; s.flags.prolog_done = 1; s.unlockedRegions = [...new Set(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region])];
      const of = app.specOf.bind(app); app.specOf = (r, d, x, q) => of(r, d, r === 'hub' ? x : seed, q); app.startExpedition(region, 'wanderer', 'free');
    }, [region, +seed, opt('cls', 'guardian'), opt('quality', 'high'), +opt('schrift', '1')]);
    await page.waitForFunction(() => window.__app.session?.world && window.__app.session.state.run.phase === 'active' && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120000 });
    await page.evaluate(() => { const app = window.__app; window.__schritt = app.frame.bind(app); app.frame = () => {}; });
    const list = await page.evaluate(([only]) => { const w = window.__app.session.world, kinds = ['shrine', 'cursed_shrine', 'rune_plate', 'lever', 'crank', 'campfire', 'chest', 'chime', 'wind_stone', 'stand_mirror', 'firebowl', 'sun_cloth', 'sun_shutter', 'sea_lever'], seen = new Set(), out = []; for (const i of w.state.interactables) { const id = i.data?.event ?? (kinds.includes(i.kind) && only === 'alles' ? i.kind : ''); if (!id || seen.has(id) || (only && only !== 'alles' && !only.split(',').includes(id))) continue; seen.add(id); out.push({ id, n: i.id }); } return out; }, [only]);
    for (const { id, n: k } of list) {
      const near = () => page.evaluate((k) => { const w = window.__app.session.world, i = w.state.interactables.find((x) => x.id === k); if (!i) return; w.mem.spawned = { ...w.mem.spawned, [i.roomId]: true }; for (const f of [...w.state.actors]) if (f.team === 'foes' && Math.hypot(f.x - i.x, f.z - i.z) < 30) w.removeActor(f.id); w.heroes.forEach((h, j) => { const p = w.freeSpot(i.x + (j ? 1.8 : 0.4), i.z + 1.7, h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; h.facing = h.pf = Math.PI; h.hp = h.stats.maxHp; w.status(h, 'invulnerable', 30); }); }, k);
      await near(); await pass(45); await shot(id);
      const used = await page.evaluate(async (k) => { const { InteractableHandlers } = await import('/src/sim/registry.ts'), w = window.__app.session.world, i = w.state.interactables.find((x) => x.id === k), h = i && InteractableHandlers.get(i.kind), me = w.players[0]; if (!i || !(h.canUse?.(w, i, me) ?? true)) return false; h.use(w, i, me); return true; }, k);
      if (!used) { console.log(`${job} ${id}: nicht benutzbar`); continue; } await pass(8); const talk = await page.evaluate(() => !!document.querySelector('.dialog-veil')); await page.waitForTimeout(talk ? 350 : 0); await shot(`${id}-a`);
      /** Drückt die n-te freie Antwort im offenen Fenster; erst läuft der Text zu Ende */
      const answer = async (want) => { for (let k = 0; k < 20; k++) { const b = await page.evaluate((n) => { const v = document.querySelector('.dialog-veil'); if (!v) return null; const l = [...v.querySelectorAll('.gift,.talk-row:not(.off)')].filter((e) => e.offsetWidth); const e = l[Math.min(n, l.length - 1)] ?? v.querySelector('.talk-close,.btn'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, text: e.innerText.replace(/\s+/g, ' ').slice(0, 70), key: v.innerText }; }, want); if (!b) return ''; await (phone ? page.touchscreen.tap(b.x, b.y) : page.mouse.click(b.x, b.y)); await pass(4); await page.waitForTimeout(250); if ((await page.evaluate(() => document.querySelector('.dialog-veil')?.innerText ?? '')) !== b.key) return b.text; } return ''; };
      for (let turn = 0; turn < 5; turn++) { const text = await answer(turn ? 0 : +opt('wahl', '0')); if (!text) break; console.log(`${job} ${id}: ${text}`); await pass(24); await page.waitForTimeout(250); await shot(`${id}-${'bcdef'[turn]}`); }
      await pass(40); await shot(`${id}-z`); for (let k = 0; k < 6 && (await page.evaluate(() => { const c = document.querySelector('.dialog-veil .talk-close,.dialog-veil .btn'); c?.click(); return !!c; })); k++) { await pass(10); await page.waitForTimeout(300); } await pass(4);
    }
  } catch (e) { errors.push(`${job}: ${e.message.split('\n').slice(0, 3).join(' ')}`); await shot('abbruch').catch(() => {}); }
  console.log(`${job}: ${n} Bilder, ${Math.round((Date.now() - begin) / 1000)} s`); await page.close();
}
console.log('Fehler:', JSON.stringify([...new Set(errors)], null, 1)); await browser.close(); await server.close(); process.exit(errors.length ? 1 : 0);
