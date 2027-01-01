/** Gemeinsame Bühne von hauptfaden.mjs und anzeige-gleich.mjs: gebautes Spiel in WebKit oder Chromium öffnen, Szene mit festem Startwert aufstellen, `__haupt.run(n)` rechnet n Bilder. */
import { readFileSync, readdirSync } from 'node:fs'; import { resolve } from 'node:path';
import { chromium } from '../browser.mjs'; import { webkit } from '../webkit.mjs'; import { serve } from './seite.mjs';

/** Zuflucht am Ende der Geschichte mit allen Bewohnern; `hub` bleibt die leere am Anfang. Dazu so viele Besucher, wie eine Zuflucht fasst, oder die eigene Gruppe */
const HUBS = { hub: [false, 0], spaet: [true, 0], voll: [true, 15], gruppe: [true, 3] };
/** Läuft in der Seite, vor dem Betreten: Spielstand nach dem letzten Kapitel */
function finished() {
  const p = window.__app.profile, s = p.story; for (const b in p.hub.buildings) p.hub.buildings[b] = 3; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) s.bosses[b] = 'wanderer';
  for (const f of ['prolog_done', 'film_seen', 'talk_brannoc_links_12', 'talk_guest_lodge', 'scene_sea_home', ...['mill', 'lodge', 'archive', 'belfry', 'bath', 'boathouse', 'chainforge', 'kiln'].map((d) => `door_${d}`), ...['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'fleet_captain', 'house_steward', 'councilman'].map((b) => `boss_${b}`)]) s.flags[f] = true;
}
/** Läuft in der Seite: `n` andere gehen umher, gemeldet wie vom Server zehnmal je Sekunde, aber nach Bildern gezählt (60 = 1 s); liefert den Takt dafür */
function visitors(n) {
  const app = window.__app, g = app.social.guests, me = app.session.world.actor(app.session.localId), x0 = me.x, z0 = me.z, CLS = ['guardian', 'shade', 'arcanist', 'soulcaller'], W = { guardian: ['greatsword', 'hammer'], shade: ['daggers', 'shadowblades'], arcanist: ['staff', 'crystal'], soulcaller: ['soulstaff', 'soulstaff'] }; let bild = 0;
  const at = (i, t) => { const r = 2.2 + (i % 5) * 1.5, w = (i % 3 === 2 ? 0 : 0.9 / Math.sqrt(r)) * (i % 2 ? 1 : -1), b = i * 2.4 + t * w; return [x0 + Math.sin(b) * r, z0 + Math.cos(b) * r * 0.75, w ? b + (w > 0 ? Math.PI / 2 : -Math.PI / 2) : b + Math.PI]; }, all = Array.from({ length: n }, (_, i) => i);
  g.enter(1, all.map((i) => { const c = CLS[i % 4], [x, z, f] = at(i, 0), k = i >> 2; return { n: i + 1, id: `p${i}`, name: `Gast ${i}`, hero: { name: `Gast ${i}`, classId: c, level: 3 + i }, look: { weapon: W[c][k % 2], armorTier: 1 + (k % 3), weaponTier: 1 + (k % 3), tint: '#8a5cff' }, tint: i % 4, x, z, f, friend: i % 5 === 0, inParty: n < 4 }; }));
  return () => { if (++bild % 6 === 0) g.move(all.map((i) => [i + 1, ...at(i, bild / 60).map((v) => Math.round(v * 100))])); };
}

/** Szene aufstellen und die Hauptschleife in feste Schritte zwingen (Ablauf wie in gefecht.mjs) */
function stage(scene) {
  const app = window.__app, s = app.session, r = app.render, H = (window.__haupt = {}), film = scene === 'film', fight = scene === 'gefecht' || scene === 'boss'; let n = 0, k = 0, hash = 0, inner = 0, cur = {};
  r.gov.frame = () => 'none'; const w = s?.world, me = w?.actor(s.localId); window.__seed(11); let act = () => {};
  if (w) {
    const walk = window.__besuch;
    delete s.update; app.arriving = 0; w.state.mood.danger = fight ? 1 : 0; const KINDS = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'], near = (h) => { let t = null, bd = 1e9; for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { const d = Math.hypot(a.x - h.x, a.z - h.z); if (d < bd) { bd = d; t = a; } } return t; };
    if (scene === 'gefecht') for (const c of ['arcanist', 'shade', 'soulcaller']) { const h = w.addPlayer({ ...structuredClone(me.setup), classId: c, name: c, abilities: { arcanist: ['arc_fireball', 'arc_ice_lance', 'arc_chain', 'arc_comet'] }[c] ?? me.setup.abilities, look: { ...me.setup.look, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, weapon: { arcanist: 'staff', shade: 'daggers', soulcaller: 'soulstaff' }[c] }, w.players.length); h.x = me.x + w.players.length; h.z = me.z; }
    if (fight) { const boss = w.spawnEnemy('hollow_stag', me.x, me.z - 6, { level: 14 }); boss.stats.maxHp *= 60; boss.hp = boss.stats.maxHp; w.state.run.bossId = boss.id; boss.mem.alert = true; }
    const steer = (h, i) => { const t = near(h); if (fight && t) { i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; } i.mx = i.mz = 0; i.buttons = 0; if (scene === 'lauf') { i.mx = Math.sin(n / 240); i.mz = Math.cos(n / 240); } if (fight) { i.mx = Math.sin(n / 45 + h.id) * 0.8; i.mz = Math.cos(n / 45 + h.id) * 0.8; i.buttons = [1, 1, 0, 16, 1, 32, 0, 64, 1, 128, 256, 4][Math.floor(n / 9 + h.id) % 12]; } };
    const sample = app.input.sample.bind(app.input); app.input.sample = (a, b) => { const i = sample(a, b); steer(me, i); return i; };
    act = () => { walk?.(); for (const h of w.players) { h.hp = h.stats.maxHp; h.downed = false; if (h !== me) steer(h, w.inputs.get(h.id)); } if (scene === 'gefecht' && n % 12 === 1) { let c = w.state.actors.filter((x) => x.team === 'foes' && !x.dead).length; for (; c < 24; c++) { const g = k * 2.4; w.spawnEnemy(KINDS[k++ % 4], me.x + Math.sin(g) * 6, me.z + Math.cos(g) * 6, { level: 14, elite: k % 7 ? [] : undefined }).mem.alert = true; } } };
  }
  /* Anteile: Verschachteltes zählt nur innen */
  const timed = (o, name, part) => { const g = o?.[name]; if (!g) return; o[name] = function (...x) { const outer = inner, t = performance.now(); inner = 0; try { return g.apply(this, x); } finally { const d = performance.now() - t; cur[part] = (cur[part] ?? 0) + d - inner; inner = outer + d; } }; };
  H.parts = () => { if (w) timed(w, 'step', 'sim'); timed(r, 'frame', 'bild'); timed(r, 'handle', 'effekte'); timed(r.stage, 'sync', 'figuren'); timed(r.env, 'update', 'umgebung'); timed(r.fx, 'update', 'effekte'); timed(r.post, 'render', 'zeichnen'); timed(r, 'warmUp', 'vorwärmen'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app, 'emit', 'anzeige'); };
  const frame = app.frame.bind(app); app.frame = () => {}; const hop = new MessageChannel(), next = () => new Promise((ok) => { hop.port1.onmessage = ok; hop.port2.postMessage(0); });
  /** `pace`: im Takt von 60 Bildern statt so schnell es geht, mit den Teilen jedes Bildes */
  H.run = async (count, pace) => {
    let due = performance.now(); const each = [], ms = [], stil = [], teile = {}; for (let i = 0; i < count; i++) {
      n++; act(); cur = {}; inner = 0; const t = performance.now(); frame(1 / 60); const m = performance.now(), Z = window.__zugriffe, flush = () => { document.body.offsetHeight; document.getElementById('ui')?.getBoundingClientRect(); }; if (Z) { Z.frame(); Z.own(flush); } else flush(); if (pace) each.push({ ...cur, turn: window.__turns?.used }); const e = performance.now(); ms.push(m - t); stil.push(e - m); cur.rest = m - t - inner; for (const p in cur) teile[p] = (teile[p] ?? 0) + cur[p];
      if (w) for (const a of w.state.actors) hash = (hash * 1.000001 + a.x * 3 + a.z * 7 + a.hp) % 1e9; await next(); if (pace) { due = Math.max(due + 1000 / 60, performance.now()); while (performance.now() < due - 1) await new Promise((ok) => setTimeout(ok, Math.max(0, due - performance.now() - 1))); }
    } return { each, ms, stil, teile, hash, akteure: w?.state.actors.length ?? 0, film: window.__deckNow?.()?.clock.t };
  };
}

export const processes = (re) => readdirSync('/proc').filter((p) => /^\d+$/.test(p)).filter((p) => { try { return re.test(readFileSync(`/proc/${p}/cmdline`, 'utf8').replaceAll('\0', ' ')); } catch { return false; } }).map(Number), PAGE = { webkit: /WebKitWebProcess/, chromium: /--type=renderer/ };
let chrome = null; export const closeStage = () => chrome?.close();
const SIZES = { quer: [852, 393, true], pc: [1280, 720, false] };
export const FINISHED = finished;
async function page(url, k, { core, profile, device = 'quer', scale = 1, /** Chromium im Takt von 60 Bildern statt so schnell es geht */ steady = false, /** Chromium meldet den Speicher auf das Byte genau */ exact = false }) {
  const known = new Set(processes(PAGE[core])), [width, height, touch] = SIZES[device]; let b;
  if (core === 'webkit') { const env = profile ? { JSC_exposeProfilersOnGlobalObject: '1', JSC_samplingProfilerPath: resolve(profile), JSC_sampleInterval: '500', TMPDIR: resolve(profile) } : {}; Object.assign(process.env, env); b = await webkit({ port: 4480 + Math.floor(Math.random() * 90) * 6 + k, width, height, scale }); await b.go(url); b.picture = async () => Buffer.from(await b.call('GET', '/screenshot'), 'base64'); }
  else { chrome ??= await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...(steady ? [] : ['--disable-frame-rate-limit', '--disable-gpu-vsync']), ...(exact ? ['--enable-precise-memory-info'] : [])] }); const c = await chrome.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: scale }), p = await c.newPage(); p.setDefaultTimeout(300000); await p.goto(url); b = { page: p, run: (code, ...a) => p.evaluate(([code, a]) => new Function('args', `return (async (...args) => { ${code} })(...args)`)(a), [code, a]), end: () => c.close(), picture: () => p.screenshot(), wait: (ms) => new Promise((r) => setTimeout(r, ms)) }; }
  b.pid = processes(PAGE[core]).filter((p) => !known.has(p)); return b;
}
const until = async (b, code, what, sec = 120) => { for (let i = 0; i < sec * 10; i++) { if (await b.run(`return !!(${code})`)) return; await b.wait(100); } throw new Error(`Wartet vergeblich: ${what} ${JSON.stringify(await b.run('return __err'))}`); };
/** `core`: webkit oder chromium, `mute`: 'alles' lässt auch Werte und Bindungen weg, `paint`: wirklich zeichnen (zuflucht-gegen.mjs), `device`: quer (iPhone) oder pc, `scale`: Bildpunkte je Punkt */
export async function openStage(root, scene, k, o) {
  const home = HUBS[scene], server = await serve(root), b = await page(`http://127.0.0.1:${server.address().port}/?debug${scene === 'film' ? '&film=laterne' : ''}${o.device === 'pc' ? '&ohne-touch' : ''}${o.paint ? '&zeichnet' : ''}`, k, o); b.server = server;
  await until(b, `window.__app?.screen === 'title'`, 'Titel');
  if (scene === 'film') { await b.run(`const app = __app; app.updateSettings((s) => { s.quality = 'medium'; }); [...document.querySelectorAll('button')].find((x) => x.textContent === 'Film starten').click();`); await until(b, `window.__deckNow?.()?.rolling`, 'Film'); }
  else {
    await b.run(`const app = __app, hub = args[0]; app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); app.createCharacter('Torvald', 'guardian'); app.profile.story.unlockedRegions = ['woods', 'valtheris']; app.profile.characters[0].level = 16; if (args[1]) (${finished})(); const f = app.frame.bind(app); app.frame = (dt) => { const early = app.session && !window.__haupt; if (early) app.session.update = () => {}; f(early ? 0 : dt); }; if (hub) return app.enterHub(); const g = app.specOf; app.specOf = (a, b, _s, d) => g.call(app, a, b, 4711, d); app.begin('woods', 'wanderer');`, !!home, !!home?.[0]);
    await until(b, `__app.screen === 'game' && !__app.curtain?.up && !__app.loader.busy`, 'Welt');
    if (home?.[1]) { await b.run(`window.__besuch = (${visitors})(args[0]);`, home[1]); await until(b, `(() => { const st = __app.render.stage; if (st.guests.figures.length === ${home[1]}) return true; st.run(100); return false; })()`, 'Besucher'); }
  }
  await b.run(`(${stage})(args[0]); if (args[1] === 'alles') __silence();`, scene, o.mute ?? 'zeichnen'); return b;
}

/** Läuft in der Seite: misst die unveränderte Ankunft. Ladebild, Bildtakt und Helfer laufen wie beim Spieler; gezählt wird ab dem Bild, in dem das Ladebild aufzugehen beginnt; `hid`: Bilder davor, in denen die Welt schon lief. */
function watch(walk) {
  const app = window.__app, r = app.render, H = (window.__haupt = { ms: [], stil: [], each: [], load: [], hid: [] }), veil = document.querySelector('.load-veil'), frame = app.frame.bind(app); let cur = {}, inner = 0, seen = null, n = 0; r.gov.frame = () => 'none'; window.__seed(11); const born = performance.now();
  const timed = (o, name, part) => { const g = o?.[name]; if (!g || g.__mine) return; o[name] = function (...x) { const outer = inner, t = performance.now(); inner = 0; try { return g.apply(this, x); } finally { const d = performance.now() - t; cur[part] = (cur[part] ?? 0) + d - inner; inner = outer + d; } }; o[name].__mine = true; };
  const sample = app.input.sample.bind(app.input); app.input.sample = (a, b) => { const i = sample(a, b); if (walk) { i.mx = Math.sin(n / 240); i.mz = Math.cos(n / 240); } return i; };
  timed(r, 'frame', 'bild'); timed(r, 'handle', 'effekte'); timed(r, 'warmUp', 'vorwärmen'); timed(r.stage, 'sync', 'figuren'); timed(app.audio, 'update', 'ton'); timed(app.audio, 'handle', 'ton'); timed(app, 'emit', 'anzeige');
  app.frame = (dt) => {
    const s = app.session; if (s?.world && s !== seen) { seen = s; timed(s.world, 'step', 'sim'); } timed(r.env, 'update', 'umgebung'); timed(r.fx, 'update', 'effekte'); timed(r.post, 'render', 'zeichnen');
    cur = {}; inner = 0; const t = performance.now(); frame(dt); const m = performance.now(); document.body.offsetHeight; document.getElementById('ui')?.getBoundingClientRect(); const e = performance.now(), runs = app.screen === 'game' && !app.curtain?.up, open = runs && (veil.hidden || veil.classList.contains('load-out')); if (runs) H.began ??= t - born; if (runs && !open) H.hid.push(e - t); /* die Welt läuft schon, das Ladebild deckt noch */
    if (open) { if (!H.ms.length) H.loaded = t - born; n++; cur.rest = m - t - inner; H.ms.push(m - t); H.stil.push(e - m); H.each.push(cur); }
  };
}
/** Prozessorzeit (ms) der Seite: Hauptfaden und alles zusammen, auch schon beendete Helfer. Nur unter Linux. */
function spentBy(pids) {
  const o = { main: 0, all: 0 };
  for (const p of pids) try { const s = readFileSync(`/proc/${p}/stat`, 'utf8'), v = s.slice(s.lastIndexOf(')') + 2).split(' '); o.all += (+v[11] + +v[12]) * 10; o.main += +readFileSync(`/proc/${p}/task/${p}/schedstat`, 'utf8').split(' ')[0] / 1e6; } catch { /* beendet */ }
  return o;
}
/** Nur bis zum Titel, `sec` Sekunden gewartet: Den Rest spielt der Aufrufer (bosskampf.mjs) */
export async function openTitle(root, sec, o) { const server = await serve(root, o.extra), b = await page(`http://127.0.0.1:${server.address().port}/?debug`, o.k ?? 0, o); b.server = server; b.until = (code, what, max) => until(b, code, what, max); await until(b, `window.__app?.screen === 'title'`, 'Titel'); await b.wait(sec * 1000); return b; }
/** Titel öffnen, aufbrechen, `sec` Sekunden nach dem Aufgehen messen; `scene` = hub, wald oder lauf */
export async function arrive(root, scene, sec, o) {
  const server = await serve(root), b = await page(`http://127.0.0.1:${server.address().port}/?debug`, 0, o); b.server = server; await until(b, `window.__app?.screen === 'title'`, 'Titel'); await b.wait(o.title ?? 1500);
  await b.run(`${o.pre ?? ''} const app = __app; app.updateSettings((s) => { s.quality = 'medium'; s.showFps = false; }); app.createCharacter('Torvald', 'guardian'); app.profile.story.unlockedRegions = ['woods', 'valtheris']; app.profile.characters[0].level = 16; if (args[3]) (${finished})(); const g = app.specOf; app.specOf = (a, b, s, d) => g.call(app, a, b, a === 'hub' ? s : 4711, d); (${watch})(args[1]); if (args[2]) __enableSamplingProfiler(); if (args[0]) app.enterHub(); else app.begin('woods', 'wanderer');`, !!HUBS[scene], scene === 'lauf', !!o.profile, !!HUBS[scene]?.[0]);
  await until(b, `window.__haupt.ms.length`, 'Welt'); const from = spentBy(b.pid); await b.wait(sec * 1000); const to = spentBy(b.pid); b.result = await b.run('const { ms, stil, each, loaded, hid, began } = __haupt; return { ms, stil, each, loaded, hid, began, err: [...new Set(__err)] }'); b.result.faden = to.main - from.main; b.result.nebenan = to.all - from.all - b.result.faden; return b;
}
