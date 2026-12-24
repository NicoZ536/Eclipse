/**
 * Was bleibt liegen? Wiederholt jeden Handgriff des Spiels und zählt danach, nach erzwungener Müllabfuhr: Geometrien, Texturen, Programme, Szenenknoten, Empfänger, Tonknoten, DOM-Knoten, Uhren, Speicher.
 * node e2e/umlauf.mjs [--teile alle|fenster,drehen,film,auftrag,titel,…] [--mal 6]      jeder Handgriff für sich: So findet man die Stelle
 * node e2e/umlauf.mjs --laeufe 14 [--sek 60] [--tempo 3] [--json ziel.json]              Aufträge am Stück, dazwischen Zuflucht mit allen Stationen, Film und gedrehtem Gerät
 * Gewertet wird das zweite Drittel gegen das letzte: Vorräte füllen sich am Anfang, ein Leck wächst weiter. Zeichenaufrufe werden gezählt, nicht ausgeführt.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync, writeFileSync } from 'node:fs';
import { probe } from './solo/zaehler.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, root = opt('baum', process.cwd()), LAEUFE = +opt('laeufe', '0'), SEK = +opt('sek', '60'), TEMPO = +opt('tempo', '3'), MAL = +opt('mal', '6'), target = opt('json', ''), only = opt('teile', LAEUFE ? '' : 'alle').split(',').filter(Boolean), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cacheDir = `node_modules/.vite-umlauf-${process.pid}`, server = await createServer({ root, configFile: false, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-compositing', '--js-flags=--expose-gc'] });
const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(120000);
page.on('pageerror', (e) => { errors.push(e.message); console.log('  Fehler', e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/40[14]|Failed to load/.test(m.text())) errors.push(m.text()); });
await page.addInitScript(probe); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title'); const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); await page.mouse.click(5, 5);
await page.evaluate(async (tempo) => {
  const app = window.__app, S = window.__dauer; app.createCharacter('Nyxa', 'shade'); const p = app.profile; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; p.characters[0].level = 16; for (const b in p.hub.buildings) p.hub.buildings[b] = Math.max(2, p.hub.buildings[b]); app.updateSettings((s) => { s.frameRate = 'auto'; }); app.render.gov.frame = () => 'none'; app.render.pace = () => 1 / 60;
  const bot = await import('/tests/world.bot.ts'), sample = app.input.sample.bind(app.input); S.tempo = tempo; S.idle = true;
  app.input.sample = (s, x) => { const i = sample(s, x), w = s.world, me = w?.actor(s.localId); if (!me || S.idle || s.state.run.phase !== 'active') return i; me.hp = Math.max(me.hp, me.stats.maxHp * 0.6); me.downed = false; bot.act(w, me, true, false, false, (s.__skip ??= new Set())); return { ...(w.inputs.get(me.id) ?? i), seq: i.seq }; };
  // Netze auf der Grafikkarte samt Herkunft: Three.js meldet sich bei jedem an, sobald es hochgeladen ist
  const { BufferGeometry } = await import(performance.getEntriesByType('resource').map((e) => e.name).find((n) => /deps\/three\.js/.test(n))), G = BufferGeometry.prototype, set = G.setAttribute, on = G.addEventListener ?? Object.getPrototypeOf(G).addEventListener, off = G.dispose; S.netze = new Map();
  G.setAttribute = function (n, a) { if (n === 'position' && !this.__wo) this.__wo = new Error().stack.split('\n').slice(2, 9).map((l) => /at (\S+).*?\/src\/([^?)]+).*?:(\d+):\d+\)?$/.exec(l)).filter(Boolean).map((m) => `${m[1]} ${m[2]}:${m[3]}`).slice(0, 4).join(' < '); return set.call(this, n, a); };
  G.addEventListener = function (t, f) { if (t === 'dispose') S.netze.set(this.id, `${this.name || this.type} n${this.attributes.position?.count} ${this.__wo ?? '?'}`); return on.call(this, t, f); }; G.dispose = function () { S.netze.delete(this.id); return off.call(this); };
  const frame = app.frame.bind(app); app.frame = (dt) => { for (let i = 0; i < S.tempo; i++) frame(dt); };
}, TEMPO);
async function live(cls) { const o = await cdp.send('Runtime.evaluate', { expression: `typeof ${cls} === 'undefined' ? null : ${cls}.prototype`, objectGroup: 'q' }); if (!o.result.objectId) return 0; const l = await cdp.send('Runtime.queryObjects', { prototypeObjectId: o.result.objectId, objectGroup: 'q' }), n = await cdp.send('Runtime.callFunctionOn', { objectId: l.objects.objectId, functionDeclaration: 'function(){return this.length}', returnByValue: true }); await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'q' }); return n.result.value; }
/** Stand nach dreimaliger Müllabfuhr */
async function count() {
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(120); } const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), h = await cdp.send('Runtime.getHeapUsage');
  const d = await page.evaluate(() => { const S = window.__dauer, r = window.__app.render, i = r.gl.info; let n = 0; r.scene.traverse(() => n++); return { geometrien: i.memory.geometries, texturen: i.memory.textures, programme: i.programs.length, knoten: n, puffer: S.zahl.puffer, glTexturen: S.zahl.textur, glProgramme: S.zahl.programm, vao: S.zahl.vao, rahmen: S.zahl.rahmen, grafikKB: Math.round((S.bytes.puffer + S.bytes.textur + S.bytes.ziel) / 1024), takte: S.uhren.takt.size, warten: S.uhren.warte.size, elemente: document.querySelectorAll('*').length, netze: [...S.netze] }; });
  return { ...d, empfaenger: m.JSEventListeners, dom: m.Nodes, tonknoten: m.AudioHandlers, beobachter: await live('ResizeObserver'), animationen: await live('Animation'), speicherKB: Math.round(h.usedSize / 1024), felderKB: Math.round((h.backingStorageSize ?? 0) / 1024) };
}
const hub = () => page.waitForFunction(() => window.__app.screen === 'game' && window.__app.session?.state.run.phase === 'hub' && !window.__app.curtain?.up && !window.__app.loader.busy), game = () => page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up && !window.__app.loader.busy), rest = (s) => wait((s * 1000) / TEMPO), ev = (f, x) => page.evaluate(f, x);
const PANELS = ['inventory', 'character', 'map', 'smithy', 'archive', 'sanctuary', 'market', 'training', 'board', 'portal', 'pause', 'settings', 'guide', 'news', 'friends', 'chat'];
const open = async (p) => { await ev((p) => { window.__app.emit('panel', p); }, p); await wait(260); const n = await ev(() => document.querySelectorAll('.window, .panel, [role=dialog]').length); await page.keyboard.press('Escape'); await wait(220); await ev(() => document.querySelector('.window-head button[aria-label="Schließen"]')?.click()); await wait(120); return n; };
const turn = async () => { await page.setViewportSize({ width: 393, height: 852 }); await wait(260); await page.setViewportSize({ width: 852, height: 393 }); await wait(260); };
const film = async (id, ms = 2600) => { await ev((id) => { const p = window.__app.prolog; p.interlude(id, p.cast); }, id); await wait(ms); await ev(() => window.__app.prolog.stop()); await ev(() => { if (window.__app.screen === 'film') window.__app.turn('game'); }); await wait(250); };
const quests = () => ev(async () => { const { questsIn } = await import('/src/meta/chapters.ts'), p = window.__app.profile; return ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'].flatMap((r) => questsIn(p, r).map((q) => [r, q.id, q.kind])); });
const mission = async (region, id, sec) => {
  await ev(([r, q]) => { const c = window.__app.character; c.inventory.length = Math.min(c.inventory.length, 30); const x = window.__app.startExpedition(r, 'wanderer', q); if (!x.ok) throw new Error(x.message); window.__dauer.idle = false; }, [region, id]); await game(); await wait(200);
  for (const end = Date.now() + (sec * 1000) / TEMPO; Date.now() < end; ) { await wait(400); if (await ev(() => window.__app.screen !== 'game')) break; await ev(() => { document.querySelector('.dialog-veil .gift, .dialog-veil .talk-row:not(.off), .dialog-veil button:not([disabled])')?.click(); }); }
  await ev(() => { const s = window.__app.session, w = s?.world; window.__dauer.idle = true; if (window.__app.screen === 'game' && w?.state.run.phase === 'active') { const q = w.state.run.quest; if (q) { q.complete = true; q.done = q.need; } w.endRun(true); } }); await page.waitForFunction(() => window.__app.screen === 'result'); await rest(4); await ev(() => window.__app.returnToHub()); await hub(); await rest(3);
};
const PARTS = {
  ...Object.fromEntries(PANELS.map((p) => ['fenster:' + p, () => open(p)])), drehen: turn, 'fenster gedreht': async () => { await ev(() => window.__app.emit('panel', 'character')); await wait(250); await turn(); await page.keyboard.press('Escape'); await wait(200); },
  'film:kette': () => film('kette'), 'film:k_woods': () => film('k_woods'), 'film:k_citadel': () => film('k_citadel'), 'film:laterne': () => film('laterne'),
  titel: async () => { await ev(() => window.__app.quitToTitle()); await page.waitForFunction(() => window.__app.screen === 'title'); await wait(500); await ev(() => window.__app.enterHub()); await hub(); await wait(400); },
  auftrag: async () => { const l = (await quests()).filter((q) => q[0] === 'woods'); await mission('woods', l[0]?.[1], 25); }, hintergrund: async () => { await ev(() => { for (const [v, h] of [['hidden', true], ['visible', false]]) { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } }); await wait(400); },
  /* Jede Kombination getragener Teile ist ein eigenes Heldenmodell; der Vorrat fasst 16, darum zehn neue je Mal */
  ausruestung: async () => { for (let i = 0; i < 10; i++) { await ev(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), app = window.__app, S = window.__dauer, n = (S.stueck = (S.stueck ?? 0) + 1), slots = ['helm', 'chest', 'gloves', 'legs', 'boots'], c = app.character; const it = generateItem(new Rng(n * 7919), { itemLevel: 4 + (n % 12), classId: c.classId, slot: slots[n % 5] }); c.inventory.length = Math.min(c.inventory.length, 10); c.inventory.push(it); const { equip } = await import('/src/meta/inventory.ts'), r = app.act(equip(it.uid)); if (r && !r.ok) throw new Error(r.message); }); await wait(260); } },
  ruhe: () => wait(500),
};
const KEYS = ['geometrien', 'texturen', 'programme', 'knoten', 'puffer', 'glTexturen', 'vao', 'rahmen', 'takte', 'warten', 'elemente', 'empfaenger', 'dom', 'tonknoten', 'beobachter', 'animationen', 'speicherKB', 'felderKB', 'grafikKB'], /** Schwankung, die keine ist */ slackOf = { speicherKB: 60, felderKB: 60, grafikKB: 60, warten: 1, dom: 2, animationen: 2, tonknoten: 2, empfaenger: 1 };
const result = { teile: {}, laeufe: [], errors };
try {
  await ev(() => window.__app.enterHub()); await hub(); await wait(2500);
  for (const [name, fn] of Object.entries(PARTS)) {
    if (!only.length || !(only.includes('alle') || only.some((o) => name.startsWith(o)))) continue; const n = name === 'auftrag' ? Math.max(3, MAL >> 1) : MAL; for (let i = 0; i < 3; i++) await fn(); await rest(3); const s = [await count()]; for (let k = 0; k < 2; k++) { for (let i = 0; i < n; i++) await fn(); await rest(3); s.push(await count()); }
    const grow = KEYS.map((k) => [k, (s[1][k] - s[0][k]) / n, (s[2][k] - s[1][k]) / n]).filter(([k, x, y]) => Math.min(x, y) * n > (slackOf[k] ?? 0)); result.teile[name] = { s, grow }; console.log(`${name.padEnd(20)} ${grow.length ? grow.map(([k, x, y]) => `${k} +${x.toFixed(1)}/+${y.toFixed(1)}`).join(' · ') : 'nichts'}`);
    if (grow.some(([k]) => k === 'geometrien')) { const m = new Map(); for (const [l, d] of [[s[1].netze, -1], [s[2].netze, 1]]) for (const [, who] of l) m.set(who, (m.get(who) ?? 0) + d); for (const [who, c] of [...m].filter(([, c]) => c > 0).sort((x, y) => y[1] - x[1]).slice(0, 14)) console.log(`      ${c}× ${who}`); }
  }
  if (LAEUFE) {
    const seen = new Map(); for (let k = 0; k <= LAEUFE; k++) {
      if (k) { const l = await quests(), q = [...l].sort((x, y) => (seen.get(x[0] + x[2]) ?? 0) - (seen.get(y[0] + y[2]) ?? 0) || (seen.get(x[0]) ?? 0) - (seen.get(y[0]) ?? 0))[0]; for (const i of [q[0], q[0] + q[2]]) seen.set(i, (seen.get(i) ?? 0) + 1); await mission(q[0], q[1], SEK); result.laeufe.at(-1).danach = q; }
      for (const p of PANELS) await open(p); await turn(); await film(['kette', 'k_woods', 'k_valtheris', 'k_sanctum', 'k_ashlands', 'k_citadel', 'laterne'][k % 7]); if (k % 4 === 3) await PARTS.titel(); await rest(8); const c = await count(); result.laeufe.push(c); console.log(k, KEYS.map((x) => `${x} ${c[x]}`).join(' · ')); if (target) writeFileSync(target, JSON.stringify(result));
    }
    const n = result.laeufe.length, mid = result.laeufe.slice(Math.floor(n / 3), Math.floor((2 * n) / 3)), end = result.laeufe.slice(Math.floor((2 * n) / 3)), top = (l, k) => Math.max(...l.map((x) => x[k])), low = (l, k) => Math.min(...l.map((x) => x[k])); console.log('\nWÄCHST (kleinster Wert im letzten Drittel über dem größten im mittleren):'); for (const k of KEYS) if (low(end, k) > top(mid, k) + (slackOf[k] ?? 0)) console.log(`  ${k}: ${result.laeufe.map((x) => x[k]).join(' ')}`);
  }
  const sh = await ev(() => window.__dauer.shader); const late = sh.filter((x) => x.wo === 'game'); console.log(`\nÜbersetzungen: ${sh.length}, davon mitten im Spiel ${late.length}: ${[...new Set(late.map((x) => x.name))].join(', ')}`); result.shader = sh;
} catch (e) { errors.push(String(e.stack)); console.log(e.stack); }
if (errors.length) console.log('Fehler', [...new Set(errors)].slice(0, 10)); if (target) writeFileSync(target, JSON.stringify(result));
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(errors.length ? 1 : 0);
