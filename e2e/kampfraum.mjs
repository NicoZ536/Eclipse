/**
 * Gewöhnliche Kämpfe im echten Spiel, mit Anzeige, Bild für Bild:
 *   node e2e/kampfraum.mjs <ordner> arten:woods,arten:mistsea:shell_crab+creek_eel     jeder Gegner des Gebiets einzeln: auftauchen, laufen, jede Fähigkeit vom Ausholen bis zum Nachklang, getroffen, betäubt, gefroren, sterben
 *   node e2e/kampfraum.mjs <ordner> tod:valtheris:colossus        nur das Sterben, zehn Augenblicke
 *   node e2e/kampfraum.mjs <ordner> raum:woods[:startwert]        ein ganzer Kampf: Beginn, Tore zu, Welle, Ende, Tore auf
 * [--size 1600x900] [--cls guardian] [--nur lost,mist_witch] [--elite summoner,volatile] [--breit 400 (Ausschnitt)] [--seite 1 (Gegner rechts vom Helden) | -1] [--q high] [--spalten 5] [--zustand burn,chill …]
 * Der Held ist unverwundbar, die Fähigkeiten werden der Reihe nach ausgelöst; alles andere rechnet und zeichnet das Spiel selbst.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '1280x720').split('x').map(Number), only = opt('nur', '').split(',').filter(Boolean), breit = +opt('breit', 360), hoch = Math.round(breit * 0.8), cols = +opt('spalten', 5), phone = height < 600; mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** In der Seite: Uhr anhalten, einzelne Bilder zeichnen */
async function arm() {
  const app = window.__app, w = app.session.world, me = w.players[0], draw = app.frame.bind(app), { act } = await import('/tests/world.bot.ts'), sample = app.input.sample.bind(app.input); app.frame = () => {};
  /* Ohne das Schlussbild rechnet alles weiter, auch Bodenbilder und Schattenkarten; nur das Teuerste entfällt */ const post = app.render.post, paint = post.render.bind(post); post.render = (...x) => { if (!window.__stumm) paint(...x); };
  const K = (window.__k = { w, me, app, steer: null, bot: false, skip: new Set() });
  app.input.sample = (s, r) => { const i = sample(s, r); w.status(me, 'invulnerable', 2); if (w.state.run.phase !== 'active') return i; if (K.bot) { for (const h of w.heroes) h.downed = false; act(w, me, true, false, false, K.skip); return Object.assign(i, w.inputs.get(me.id), { seq: i.seq }); } return Object.assign(i, { mx: 0, mz: 0, buttons: 0, targetId: 0 }, K.steer?.(w, me)); };
  /** n Bilder rechnen, nur das letzte zeichnen */
  K.go = async (n, dt = 1 / 60, blind = false) => { for (let i = 0; i < n; i++) { window.__stumm = blind || i < n - 1; K.each?.(); draw(dt); if (i % 4 === 0) await new Promise((r) => setTimeout(r)); } window.__stumm = false; for (const k of Object.values(w.mem.dialogs ?? {})) w.command(k.playerId, { cmd: 'dialog', dialogId: k.dialog.id, option: k.dialog.kind === 'boon' ? k.dialog.options[0].id : 'close' }); };
  K.at = (o, y = 1) => app.render.worldToScreen(o.x, y * (o.scale ?? 1), o.z);
}
async function open(region, seed) {
  const page = await browser.newPage({ viewport: { width, height }, ...(phone ? { hasTouch: true, isMobile: true } : {}) }); page.setDefaultTimeout(200000); page.on('pageerror', (e) => console.log('Fehler:', region, e.message.slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) console.log('Konsole:', region, m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title');
  await page.evaluate(([region, cls, q, seed]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = q; }); app.character.level = 20; const s = app.profile.story; s.flags.prolog_done = 1; s.unlockedRegions = [...new Set(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', region])]; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { s.bosses[b] = 'wanderer'; s.flags[`boss_${b}`] = 1; } app.questOf = () => null; const of = app.specOf.bind(app); app.specOf = (r, d, x, o) => of(r, d, r === 'hub' ? x : seed, o); app.startExpedition(region, 'wanderer'); }, [region, opt('cls', 'guardian'), opt('q', 'high'), seed]);
  await page.waitForFunction((r) => window.__app.session?.world?.state.run.regionId === r && window.__app.screen === 'game' && !window.__app.curtain?.up, region); await page.evaluate(arm); await page.evaluate(() => window.__k.go(75)); await page.addStyleTag({ content: '.region{display:none!important}' }); return page;
}
async function sheet(tiles, file, w = breit, h = hoch, c = cols) { const p = await browser.newPage({ viewport: { width: c * (w + 4), height: Math.ceil(tiles.length / c) * (h + 4) } }); await p.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;font:13px monospace">${tiles.map((t) => `<div style="position:relative;margin:2px;width:${w}px;height:${h}px"><img src="data:image/jpeg;base64,${t.b}" width=${w} height=${h} style="display:block"><b style="position:absolute;left:3px;top:2px;color:#fff;background:#000a">${t.n}</b></div>`).join('')}</body>`); await p.waitForTimeout(150); await p.screenshot({ path: file, type: 'jpeg', quality: 90 }); await p.close(); }
const snap = async (page, n, list, clip) => { list.push({ n, b: (await page.screenshot({ type: 'jpeg', quality: 92, ...(clip ? { clip } : {}) })).toString('base64') }); };

async function kinds(region, ids = only, dying = false) {
  const page = await open(region, 7), list = await page.evaluate(async ([region, only]) => { const { Regions, Enemies, Abilities } = await import('/src/sim/registry.ts'), { solidAt } = await import('/src/sim/movement.ts'), ids = only.length ? only : Regions.get(region).enemies.map((e) => e.id);
    const { w, me } = window.__k, r = w.map.rooms.filter((r) => r.type === 'combat').map((r) => { let free = 0; for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (!solidAt(w.map, r.x + x, r.z + z)) free++; return { r, free }; }).sort((p, q) => q.free - p.free)[0].r; for (const q of w.map.rooms) (w.mem.spawned ??= {})[q.id] = true; window.__k.room = r;
    window.__k.each = () => { const K = window.__k; for (const o of [...w.state.actors]) if (o !== me && (o.team !== 'foes' || (!K.keep?.(o) && o !== K.foe))) w.removeActor(o.id); if (K.hold) { for (const k of Object.keys(K.foe?.cooldowns ?? {})) K.foe.cooldowns[k] = 9; for (const k of K.ids) K.foe.cooldowns[k] = 9; } };
    return ids.map((id) => ({ id, name: Enemies.get(id).name, abilities: Enemies.get(id).abilities.map((k) => { const d = Abilities.get(k); return { id: k, name: d.name, windup: d.windup, active: d.active, recover: d.recover, range: d.range }; }) })); }, [region, ids]);
  for (const f of list) {
    const t0 = Date.now(), tiles = [], clip = () => page.evaluate(([B, H, W, V]) => { const K = window.__k, a = K.at(K.foe), b = K.at(K.me), x = a.x * 0.72 + b.x * 0.28, y = a.y * 0.72 + b.y * 0.28; return { x: Math.max(0, Math.min(W - B, x - B / 2)), y: Math.max(0, Math.min(V - H, y - H * 0.55)), width: B, height: H }; }, [breit, hoch, width, height]), shot = async (n) => snap(page, n, tiles, await clip());
    const go = (n) => page.evaluate((n) => window.__k.go(n), n), spawn = (dist, side, elite) => page.evaluate(async ([id, dist, side, elite]) => { const K = window.__k, { w, me, room } = K; K.foe = null; K.hold = false; K.ids = []; K.keep = null; w.state.zones.length = 0; w.state.projectiles.length = 0; me.x = me.px = room.x - side * dist * 0.35; me.z = me.pz = room.z + 1; await K.go(8); /* yaw 225°: rechts im Bild liegt quer zur Achse */ const yaw = Math.PI * 1.25, rx = -Math.cos(yaw), rz = Math.sin(yaw), ux = -Math.sin(yaw), uz = -Math.cos(yaw); K.foe = w.spawnEnemy(id, me.x + side * rx * dist * 0.9 + ux * dist * 0.35, me.z + side * rz * dist * 0.9 + uz * dist * 0.35, { level: 20, look: 'emerge', elite }); K.foe.mem.alert = true; K.ids = K.foe ? (await import('/src/sim/registry.ts')).Enemies.get(id).abilities : []; K.hold = true; }, [f.id, dist, side, elite]);
    const side = +opt('seite', 1), elite = opt('elite', '').split(',').filter(Boolean);
    if (dying) { await spawn(2.6, side, elite); await go(70); await page.evaluate(() => { const K = window.__k; K.hold = false; K.keep = (o) => o.team === 'foes'; K.w.damage(K.me, K.foe, { amount: 1e6, flat: true, element: 'physical', canCrit: false }); }); let t = 0; for (const n of [6, 12, 12, 12, 12, 12, 12, 12, 15, 15]) { await go(n); t += n; await shot(`${f.name} ${(t / 60).toFixed(2)}`); } await sheet(tiles, `${dir}/tod-${f.id}.jpg`); console.log(`tod ${f.id}`); continue; }
    await spawn(4.5, side, elite); let t = 0; for (const n of [3, 9, 15, 18, 25]) { await go(n); t += n; await shot(`auf ${(t / 60).toFixed(2)}`); }
    await spawn(8, side, elite); await go(75); for (const n of [6, 8, 8, 8, 8]) { await go(n); await shot('lauf'); }
    for (const b of f.abilities) {
      await spawn(Math.min(5, Math.max(1.9, b.range * 0.75)), -side, elite); await go(70);
      const ok = await page.evaluate(async (b) => { const K = window.__k, { tryCast, } = await import('/src/sim/combat/actions.ts'), { Abilities } = await import('/src/sim/registry.ts'); K.keep = (o) => o.team === 'foes'; for (let i = 0; i < 40; i++) { K.foe.cooldowns[b.id] = 0; if (K.foe.action) K.foe.action.phase = 'recover'; if (tryCast(K.w, K.foe, b.id, K.me.x, K.me.z, K.me.id)) return K.foe.action?.windup ?? 0; await K.go(3); } return -1; }, b);
      if (ok < 0) { console.log(`${f.id} ${b.id}: nicht auslösbar`); continue; } const at = Math.round(ok * 60); let k = 0; for (const [n, to] of [['holt aus', Math.max(3, Math.round(at * 0.45))], ['gleich', Math.max(4, at - 3)], ['Treffer', at + 4], ['danach', at + 14], ['Nachklang', at + 40]]) { await go(Math.max(1, to - k)); k = Math.max(to, k + 1); await shot(`${b.name.slice(0, 24)}: ${n}`); }
    }
    await spawn(2, side, elite); await go(60); await page.evaluate(() => { const K = window.__k; K.w.damage(K.me, K.foe, { amount: K.foe.stats.maxHp * 0.3, flat: true, element: 'physical', heavy: true, canCrit: false }); K.foe.hp = Math.max(K.foe.hp, K.foe.stats.maxHp * 0.5); }); for (const n of [4, 6]) { await go(n); await shot('getroffen'); }
    for (const [s, n] of [['stun', 'betäubt'], ['freeze', 'gefroren'], ...opt('zustand', 'burn').split(',').filter(Boolean).map((z) => [z, z])]) { await page.evaluate((s) => { const K = window.__k; for (const x of [...K.foe.statuses]) K.w.clearStatus(K.foe, x.id); K.foe.statuses.length = 0; K.w.status(K.foe, s, 3, { src: K.me }); }, s); await go(35); await shot(n); }
    await page.evaluate(() => { const K = window.__k; K.hold = false; K.keep = (o) => o.team === 'foes'; K.foe.shield = 0; K.w.damage(K.me, K.foe, { amount: 1e6, flat: true, element: 'physical', canCrit: false }); }); t = 0; for (const n of [6, 12, 18, 30, 60]) { await go(n); t += n; await shot(`stirbt ${(t / 60).toFixed(2)}`); }
    const per = cols * 4; for (let i = 0; i * per < tiles.length; i++) await sheet(tiles.slice(i * per, (i + 1) * per), `${dir}/${region}-${f.id}${elite.length ? '-' + elite.join('-') : ''}-${i + 1}.jpg`); console.log(`${f.id}: ${tiles.length} Bilder, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  await page.close();
}
async function room(region, seed = 7) {
  const page = await open(region, +seed), tiles = [], t0 = Date.now(), shot = (n) => snap(page, n, tiles);
  const run = (sec) => page.evaluate(async (sec) => { const K = window.__k, { w } = K; K.bot = true; for (let i = 0; i < sec * 20; i++) { const was = w.state.gates.map((g) => g.closed), l = (w.mem.fights ?? []).filter((f) => f.locked).length; await K.go(3, 1 / 60, true); const now = (w.mem.fights ?? []).filter((f) => f.locked).length; if (now > l) return 'zu'; if (now < l) return 'auf'; if (w.state.run.phase !== 'active') return 'aus'; } return ''; }, sec);
  const step = (n) => page.evaluate((n) => window.__k.go(n), n); let fights = 0;
  for (let i = 0; i < 60 && fights < +opt('kaempfe', 2); i++) { const s = await run(8); if (s === 'aus') break; if (s === 'zu') { await shot('Tore zu'); for (const n of [6, 6, 8, 10, 15, 20, 30]) { await step(n); await shot(`+${n}`); } } if (s === 'auf') { fights++; await shot('Ende'); for (const n of [8, 15, 30, 60]) { await step(n); await shot(`+${n}`); } } }
  const c = +opt('spalten', 3), per = c * 4; for (let i = 0; i * per < tiles.length; i++) await sheet(tiles.slice(i * per, (i + 1) * per), `${dir}/raum-${region}-${seed}-${i + 1}.jpg`, 660, Math.round((660 * height) / width), c); console.log(`raum ${region}: ${tiles.length} Bilder, ${Math.round((Date.now() - t0) / 1000)} s`); await page.close();
}
/* Ein Browser, mehrere Seiten: Jede rechnet mit festen Schritten, Gleichzeitigkeit ändert nichts am Bild */
const jobs = a[1].split(','); await Promise.all(Array.from({ length: +opt('seiten', 3) }, async () => { for (let job; (job = jobs.shift()); ) { const [art, region, seed] = job.split(':'); try { await (art === 'raum' ? room(region, seed) : kinds(region, seed?.split('+'), art === 'tod')); } catch (e) { console.log('Abbruch', job, e.message.slice(0, 400)); } } }));
await browser.close(); await server.close(); process.exit(0);
