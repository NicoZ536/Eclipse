/**
 * Klang im echten Spiel: node e2e/audio.spiel.mjs [woods|…|boss|frueh] [--handy]   ohne Angabe alles, einige Minuten.
 * `frueh`: gedrosseltes Netz (50 ms, 12 Mbit/s) und ein Kampf gleich nach dem Betreten, ohne auf das Vorladen zu warten; `--basis=40` bleibt statt 10 s so lange in der Basis (ausgelasteter Rechner).
 * Menü, Basis, je Gebiet ein Kampf und ein Bosskampf, gespielt vom Prüfbot. Verlangt: keine Konsolenfehler, keine fehlende Datei,
 * im Kampf nichts dekodiert außer Musikabschnitten und Zurufen, Speicher je Posten unter dem Deckel. Chromium, nicht Safari.
 */
import { chromium, devices } from '@playwright/test';
import { createServer } from 'vite';
const args = process.argv.slice(2), phone = args.includes('--handy'), rest = +(args.find((a) => a.startsWith('--basis='))?.slice(8) ?? 10), what = args.filter((a) => !a.startsWith('--')), on = (n) => !what.length || what.includes(n), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); }, MIB = 2 ** 20, errors = [], lost = [], origin = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext(phone ? { ...devices['iPhone 15 Pro landscape'], defaultBrowserType: undefined } : { viewport: { width: 480, height: 270 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if ((m.type() === 'error' && !m.location().url.includes('/api/')) || /Klang fehlt/.test(m.text())) errors.push(m.text()); }); page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(origin) && !r.url().includes('/api/')) lost.push(`${r.status()} ${r.url().slice(origin.length)}`); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' })); // ohne Spielserver: als Gast
  await page.addInitScript(() => {
    const get = window.fetch, from = new WeakMap(), read = Response.prototype.arrayBuffer; window.fetch = async (...a) => { const r = await get(...a); from.set(r, String(a[0]).split('/').slice(-2).join('/')); return r; }; Response.prototype.arrayBuffer = async function () { const b = await read.call(this); from.set(b, from.get(this) ?? '?'); return b; };
    const decode = BaseAudioContext.prototype.decodeAudioData; window.__decodes = []; BaseAudioContext.prototype.decodeAudioData = function (...a) { const g = window.__app?.session?.state, name = from.get(a[0]) ?? 'Musik'; window.__decodes.push({ name, fight: !!g && (!!g.run.bossId || (g.mood?.danger ?? 0) >= 0.12) }); return decode.apply(this, a); };
    window.__starts = 0; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__starts++; return start.apply(this, a); };
    window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(e.duration); }).observe({ entryTypes: ['longtask'] });
  });
  await page.goto(origin); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
  if (phone) await page.touchscreen.tap(5, 5); else await page.mouse.click(5, 5); await page.waitForTimeout(3000);
  const { CAPS, TOTAL } = await page.evaluate(() => import('/src/audio/bank.ts').then((m) => ({ CAPS: m.CAPS, TOTAL: m.TOTAL })));
  const state = () => page.evaluate(() => { const a = window.__app.audio; return { ctx: a.ctx?.state, piece: a.decks.music?.current?.file ?? '', bytes: a.bytes(), starts: window.__starts, pending: a.preload.pending }; });
  const memory = (name, b) => { const over = Object.entries(CAPS).filter(([k, v]) => b[k] > v * MIB * 1.001).map(([k]) => k), mb = b.total / 1e6; check(!over.length && mb <= 60, `   ${name}: Speicher ${mb.toFixed(1)} MB (${Object.entries(b).filter(([k, v]) => k !== 'total' && v > 0.05 * MIB).map(([k, v]) => `${k} ${(v / MIB).toFixed(1)}`).join(', ')} MiB; Klänge höchstens ${TOTAL})${over.length ? ` über dem Deckel: ${over}` : ''}`); };
  const title = await state(); check(title.ctx === 'running' && !!title.piece, `Menü: Kontext ${title.ctx}, Musik ${title.piece}`); memory('Menü', title.bytes);
  await page.evaluate(async () => {
    const a = window.__app; if (!a.profile.characters.length) a.createCharacter('Test', 'guardian'); a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; a.updateSettings((s) => { s.quality = 'low'; });
    const { drive } = await import('/tests/combat.bot.ts'); /* Gezeichnet wird höchstens zweimal je Sekunde und ein Siebtel der Zeit: Ohne Grafikkarte stünde sonst alles still, auch das Laden. */ let drawn = 0; const draw = a.render.frame.bind(a.render); a.render.frame = (...x) => { const t = performance.now(); if (t > drawn) { draw(...x); const end = performance.now(); drawn = end + Math.max(500, (end - t) * 6); } }; window.__bot = false; const sample = a.input.sample.bind(a.input);
    a.input.sample = (s, r) => { const w = s.world, me = w?.state.actors.find((x) => x.id === s.localId); if (!window.__bot || !me) return sample(s, r); me.hp = Math.max(me.hp, me.stats.maxHp * 0.6); drive(w, me); return w.inputs.get(me.id) ?? sample(s, r); };
  });
  const enter = async (region) => { const from = Date.now(); await page.evaluate((r) => { const a = window.__app; window.__bot = false; r === 'hub' ? a.enterHub() : a.startExpedition(r, 'wanderer'); }, region); await page.waitForFunction((r) => window.__app.screen === 'game' && window.__app.session?.state?.spec.regionId === r, region, { timeout: 400000 }).catch(async (e) => { throw new Error(`${region}: ${e.message} ${JSON.stringify(await page.evaluate(() => [window.__app.screen, window.__app.session?.state?.spec.regionId, window.__app.paused]))}`); }); const there = Date.now(); await page.waitForTimeout(2500); await page.waitForFunction(() => window.__app.audio.preload.pending === 0, null, { timeout: 400000 }).catch(async () => { throw new Error(`${region}: Vorladen endet nicht, offen ${JSON.stringify(await page.evaluate(() => window.__app.audio.preload.pending))}`); }); console.log(`  ${region}: betreten nach ${((there - from) / 1000).toFixed(1)} s, Klänge bereit nach ${((Date.now() - there) / 1000).toFixed(1)} s`); };
  await enter('hub'); const hub = await state(); check(hub.ctx === 'running' && !!hub.piece, `Basis: Musik ${hub.piece}, ${hub.starts - title.starts} Anschläge`); memory('Basis', hub.bytes);
  // Fenster in der Basis: Welt und Musik treten zurück und kehren wieder
  const duck = () => page.evaluate(() => { const d = window.__app.audio.mixer.duck; return [d.level('world'), d.level('music')]; }); await page.waitForFunction(() => !window.__app.audio.speech.active, null, { timeout: 60000 }); /* ein laufender Zuruf senkt selbst ab */ await page.waitForTimeout(700); await page.evaluate(() => { const s = window.__app.audio.speech; s.call = () => {}; window.__app.setPaused(true); }); await page.waitForTimeout(500); const down = await duck(); await page.keyboard.press('Escape'); await page.waitForTimeout(600); const up = await duck(); await page.evaluate(() => { delete window.__app.audio.speech.call; });
  check(down[0] <= -11.9 && up[0] > -0.1, `Pausenmenü: Welt ${down[0].toFixed(1)} dB, Musik ${down[1].toFixed(1)} dB, danach ${up[0].toFixed(1)} dB`);
  const fight = async (name, seconds, before) => {
    await page.evaluate(before); await page.waitForTimeout(400); const was = await page.evaluate(() => { window.__decodes.length = window.__long.length = 0; window.__bot = true; const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId); window.__hits = 0; window.__off = window.__app.on('sim', (e) => { if (e.type === 'hit' && e.srcId === me.id) window.__hits++; }); return { starts: window.__starts, at: window.__app.audio.ctx.currentTime }; });
    const until = await page.evaluate((x) => window.__app.session.state.time + x, seconds); await page.waitForFunction((t) => window.__app.session.state.time >= t, until, { timeout: 240000 }); // Spielzeit: auf langsamen Rechnern dehnt sie sich
    const r = await page.evaluate(() => { window.__bot = false; window.__off?.(); const a = window.__app.audio; return { decodes: [...window.__decodes], hits: window.__hits, starts: window.__starts, at: a.ctx.currentTime, bytes: a.bytes(), boss: window.__app.session.state.run.bossId, piece: a.decks.music?.current?.file, fps: window.__app.render.perf?.fps }; });
    const music = r.decodes.filter((x) => x.name === 'Musik').length, voice = r.decodes.filter((x) => x.name.startsWith('voice/')).length, all = r.decodes.filter((x) => x.name !== 'Musik' && !x.name.startsWith('voice/')), sounds = all.filter((x) => x.fight).map((x) => x.name);
    check(r.hits > 0 && !sounds.length, `${name}: ${r.hits} eigene Treffer, ${((r.starts - was.starts) / (r.at - was.at)).toFixed(1)} Klangquellen/s, ${r.piece}; dekodiert ${sounds.length} Klänge ${sounds.join(' ')}, ${music} Musikabschnitte, ${voice} Zurufe; davor noch ${all.length - sounds.length} Klänge`); memory(name, r.bytes); return r;
  };
  if (on('frueh')) {
    // Neue Seite, leerer Zwischenspeicher: von der ersten Geste bis zum ersten Kampf so knapp wie möglich
    const net = await page.context().newCDPSession(page); await net.send('Network.enable'); await net.send('Network.setCacheDisabled', { cacheDisabled: true });
    await page.evaluate(() => { const a = window.__app.audio; for (const c of Object.values(a.bank.posts)) c.keep(() => false); a.bank.larder.keep(() => false); a.lot = ''; a.preload.key = ''; }); await net.send('Network.emulateNetworkConditions', { offline: false, latency: 50, downloadThroughput: 1.5e6, uploadThroughput: 7.5e5 });
    await page.waitForTimeout(rest * 1000); console.log(`  frueh: ${rest} s in der Basis, offen`, await page.evaluate(() => window.__app.audio.preload.pending));
    await page.evaluate(() => { window.__bot = false; window.__app.startExpedition('woods', 'wanderer'); }); await page.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.state?.spec.regionId === 'woods', null, { timeout: 400000 });
    await page.evaluate(() => { const p = window.__app.audio.player, play = p.play.bind(p), want = p.fetch; window.__asked = 0; window.__gone = []; p.fetch = (n, v) => { window.__gone.push(n); want(n, v); }; p.play = (c) => { window.__asked++; return play(c); }; window.__app.audio.desk.play = p.play; });
    await fight('frueh, woods', 12, async () => { const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId), { Regions } = await import('/src/sim/registry.ts'), pool = Regions.get('woods').enemies.map((e) => e.id); for (let i = 0; i < 6; i++) { const e = s.world.spawnEnemy(pool[i % pool.length], me.x + Math.sin(i) * 3.5, me.z + Math.cos(i) * 3.5, { level: 3 }); e.mem.alert = true; } });
    const gone = await page.evaluate(() => ({ n: window.__asked, names: window.__gone })); check(gone.names.length <= gone.n * 0.01, `frueh: ${gone.names.length} von ${gone.n} Aufträgen ohne Klang ${[...new Set(gone.names)].join(' ')}`);
    await net.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  for (const region of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'].filter(on)) {
    await enter(region);
    await fight(`${region}, Kampf`, 8, async () => { const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId), { Regions } = await import('/src/sim/registry.ts'), pool = Regions.get(s.state.spec.regionId).enemies.map((e) => e.id ?? e).filter((x) => typeof x === 'string'); for (let i = 0; i < 6; i++) { const e = s.world.spawnEnemy(pool[i % pool.length], me.x + Math.sin(i) * 3.5, me.z + Math.cos(i) * 3.5, { level: 3 }); e.mem.alert = true; } });
  }
  if (on('boss')) {
  await enter('hub'); await enter('woods');
  await page.evaluate(() => { const s = window.__app.session; s.state.run.cleared.push(...s.map.rooms.filter((x) => x.tags.includes('key')).map((x) => x.id)); }); await page.waitForTimeout(2000); await page.waitForFunction(() => window.__app.audio.preload.pending === 0, null, { timeout: 120000 });
  const boss = await fight('woods, Boss', 14, async () => { const s = window.__app.session, me = s.state.actors.find((a) => a.id === s.localId); me.x = me.px = s.map.arena.x; me.z = me.pz = s.map.arena.z + 4; }); check(!!boss.boss, `Boss ${boss.boss ? 'gestartet' : 'NICHT gestartet'}`);
  }
  check(!errors.length, `Konsole: ${errors.length} Fehler ${[...new Set(errors)].slice(0, 5).join(' | ')}`); check(!lost.length, `Dateien: ${lost.length} fehlen ${[...new Set(lost)].slice(0, 5).join(' ')}`);
} catch (e) { check(false, e.message); console.log(errors.slice(0, 5)); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
