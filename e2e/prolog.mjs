/**
 * Der ganze Anfang wie für einen neuen Spieler: Wanderer erstellen, „Die Kette“, „Die alte Straße“, „Die Laterne“, Zuflucht, dann Reesa, Talla, Brannoc und Portal.
 * node e2e/prolog.mjs [bildordner] [--cls shade] [--size 393x852] [--maus] [--schnell] [--ratlos] [--quality low]
 * --maus: Tastatur und Maus statt Daumen · --schnell: überspringt die Kette durch Halten.
 * --ratlos: Der Spieler steht an jeder Stelle erst da, bis ein Hinweis kommt. Der muss erscheinen.
 * Bewegt wird mit dem Joystick, gekämpft über die Eingabe der App; sonst wird nur gelesen. Bilder je Stelle und bei jedem ersten Hinweis.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { Thumbs, wait } from './solo/kit.mjs';

const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0] && !a[0].startsWith('--') ? a[0] : null, cls = opt('cls', 'shade'), size = opt('size', '393x852').split('x').map(Number), mouse = a.includes('--maus'), quick = a.includes('--schnell'), lost = a.includes('--ratlos'); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...(mouse ? {} : { hasTouch: true, isMobile: true }) }), page = await ctx.newPage(), errors = [], t0 = Date.now();
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
const until = (fn, arg, ms = 90000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 }), get = (fn, arg) => page.evaluate(fn, arg); let n = 0; const shot = async (name) => { if (dir) await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png` }).catch(() => {}); };
let code = 0;
try {
  await page.goto(url); await until(() => window.__app?.screen === 'title'); const t = await Thumbs.on(page); if (mouse) t.press = async (x, y, ms = 70) => { await page.mouse.move(x, y); await page.mouse.down(); await wait(ms); await page.mouse.up(); };
  const film = async (id, times, skip) => { // Bilder zu Filmzeiten; der Film läuft über alles andere
    await until((f) => window.__app.prolog?.filming && !!document.querySelector('.film') && window.__app.screen === 'film' || (f === 'laterne' && window.__app.session?.state.run.phase === 'hub'), id, 240000); console.log(`Film ${id} läuft (${Math.round((Date.now() - t0) / 1000)} s)`); let said = 0, last = '';
    for (const begin = Date.now(); Date.now() - begin < 400000; await wait(200)) {
      const v = await get(() => ({ on: window.__app.prolog?.filming, text: document.querySelector('.film-text.on')?.textContent ?? '', news: !!document.querySelector('.news-window'), over: window.__app.screen })); assert.ok(!v.news, 'Patchnotes über dem Film'); if (!v.on) break;
      if (v.text && v.text !== last) { last = v.text; said++; if (times.includes(said)) await shot(`${id}-${said}`); } if (skip && said >= 2) { skip = false; if (mouse) { await page.keyboard.down('Space'); await until(() => !window.__app.prolog.filming, null, 60000); await page.keyboard.up('Space'); } else { await t.touch('touchStart', 7, size[0] / 2, size[1] / 2); await wait(600); await shot(`${id}-halten`); await until(() => !window.__app.prolog.filming, null, 60000); await t.touch('touchEnd', 7); } console.log('  übersprungen'); }
    }
    console.log(`Film ${id} vorbei, ${said} Untertitel (${Math.round((Date.now() - t0) / 1000)} s)`); return said;
  }; await get((q) => window.__app.updateSettings((s) => { s.quality = q; }), opt('quality', 'low')); await wait(600);
  await t.tap('.menu-entry', 'Neues Spiel'); await t.tap(`.class-row[data-fk="${cls}"]`); await t.tap('input.field'); await page.keyboard.type('Nyx'); await page.keyboard.press('Enter'); await t.tap('.name-row button', 'Erstellen');
  const heard = await film('kette', [1, 4, 7, 11], quick); assert.ok(quick || heard >= 10, `nur ${heard} Untertitel`);
  await until(() => window.__app.session?.map.scene === 'prolog' && window.__app.screen === 'game' && !window.__app.curtain?.up); await wait(1500); await shot('start'); assert.equal(await get(() => window.__app.input.device), mouse ? 'mouse' : 'touch', 'falsches Gerät erkannt');
  if (mouse) { // echte Tasten: W geht nach oben, Klick schlägt zu
    const pos = () => get(() => { const s = window.__app.session, m = s.state.actors.find((x) => x.id === s.localId); return { x: m.x, z: m.z, act: m.action?.id ?? null }; }), p0 = await pos(); await page.keyboard.down('KeyW'); await wait(6000); await page.keyboard.up('KeyW'); const p1 = await pos(); assert.ok(p1.x + p1.z < p0.x + p0.z - 0.5, 'W bewegt nicht nach oben');
    await page.mouse.move(size[0] / 2, size[1] / 3); await page.mouse.down(); await until(() => { const s = window.__app.session; return !!s.state.actors.find((x) => x.id === s.localId).action; }, null, 30000); await page.mouse.up(); console.log('Tastatur und Maus greifen');
  }
  // Der Held geht und kämpft in der Seite selbst: Ein Browser ohne Grafikkarte ist für Reaktionen von außen zu langsam. Es sind dieselben Eingaben, die Daumen und Tasten erzeugen.
  await get(async () => {
    const [{ isFree }, { makePaths }, { BTN }] = await Promise.all([import('/src/sim/movement.ts'), import('/e2e/solo/path.mjs'), import('/src/contracts/sim.ts')]); const app = window.__app, input = app.input, real = input.sample.bind(input), log = (window.__log = { steps: [], hints: [], hold: false }); let paths = null, key = '', rest = 0;
    input.sample = (s, r) => {
      const o = real(s, r); if ((s.map.scene !== 'prolog' && !log.hub) || log.hold || app.paused) return o; const st = s.state, me = st.actors.find((x) => x.id === s.localId), beat = st.tick % 40 < 34; if (!me || me.downed) return o;
      const k = (s.map.scene ?? 'hub') + st.gates.map((g) => +g.closed).join(''); if (!paths || key !== k) { key = k; paths = makePaths(s.map.w, s.map.h, (x, z) => isFree(s.world, x, z, me.radius + 0.03)); }
      const d = (q) => Math.hypot(q.x - me.x, q.z - me.z), go = (q) => { const w = paths.next(me, q) ?? q, m = Math.hypot(w.x - me.x, w.z - me.z) || 1; o.mx = (w.x - me.x) / m; o.mz = (w.z - me.z) / m; }, press = (b) => { o.buttons |= b; };
      if (!s.map.scene) { if (document.querySelector('.dialog-veil, .window')) rest = st.tick + 45; if (st.tick < rest) return o; /* wie beim echten Spieler: Hinter Fenstern ruht die Steuerung, sonst spräche er dieselbe Person gleich noch einmal an */ const g = st.run.goal; if (g && d(g) > 2) go(g); else if (g && beat) press(BTN.interact); return o; }
      const foes = st.actors.filter((x) => x.team === 'foes' && !x.dead && x.mem.alert && d(x) < 22).sort((x, y) => d(x) - d(y)), foe = foes[0], mate = st.actors.find((x) => x.kind === 'companion'); if (me.hp < me.stats.maxHp * 0.4 && !beat) press(BTN.potion);
      const red = st.actors.find((x) => x.team === 'foes' && !x.dead && x.action?.phase === 'windup' && ['pl_throw', 'pl_ram'].includes(x.action.id) && d(x) < 9);
      if (foe) { o.aimX = foe.x; o.aimZ = foe.z; o.targetId = foe.id; const far = ['arcanist', 'soulcaller'].includes(me.defId) ? 6 : 1.7 + foe.radius; if (red && st.tick % 30 < 3) { o.mx = (me.x - red.x) || 1; o.mz = me.z - red.z; press(BTN.dodge); } else if (d(foe) > far) go(foe); else { press(st.tick % 240 < 50 ? BTN.heavy : BTN.attack); if (st.tick % 90 < 3) press([BTN.ability1, BTN.ability2, BTN.ability3, BTN.ability4][Math.floor(st.tick / 90) % 4]); if (me.ult >= 100 && st.tick % 60 < 3) press(BTN.ultimate); } return o; }
      if (mate?.downed && d(mate) < 25) { if (d(mate) > 1.4) go(mate); else press(BTN.interact); return o; }
      const box = st.interactables.find((i) => i.data.stack && i.state === 0 && d(i) < 3.4); if (box) { o.aimX = box.x; o.aimZ = box.z; if (d(box) > 1.4) { o.mx = (box.x - me.x) / d(box); o.mz = (box.z - me.z) / d(box); } if (beat) press(BTN.attack); return o; }
      const item = st.pickups.find((i) => i.kind === 'item'); if (item) { go(item); return o; }
      const use = st.interactables.find((i) => i.state !== 2 && ['prolog_chest', 'prolog_well', 'prolog_lever', 'prolog_shrine', 'prolog_cache'].includes(i.data.event) && d(i) < 16); if (use) { if (d(use) > use.radius + 0.9) go(use); else if (beat) press(BTN.interact); return o; }
      if (st.run.goal) go(st.run.goal); return o;
    };
  });
  const /** Stellen, an denen ein Ratloser Hilfe braucht: sofort oder erst, wenn der Gegner da ist */ HELP = { road: 'now', shield: 'near', inn: 'now', yard: 'near', ambush: 'near' }, since = {}, missed = [];
  let step = '', dialog = 0; const shown = new Set(); let begin = Date.now(), at = -1, since0 = 0;
  for (;;) {
    const v = await get(() => { const a = window.__app, s = a.session, r = s?.state.run, me = s?.state.actors.find((x) => x.id === s.localId); return { near: s?.state.actors.some((x) => x.team === 'foes' && !x.dead && Math.hypot(x.x - me.x, x.z - me.z) < 7), need: r?.prolog?.hint, scene: s?.map.scene, screen: a.screen, step: r?.prolog?.step, phase: r?.phase, time: r?.time, hint: document.querySelector('.hint.on')?.textContent ?? null, ask: !!document.querySelector('.dialog-veil'), foes: s?.state.actors.filter((x) => x.team === 'foes' && !x.dead).length, busy: a.paused, down: me?.downed }; });
    if (v.scene !== 'prolog' || v.screen === 'film') break; if (v.time > at + 0.01) { at = v.time; begin = Date.now(); } if (v.step !== step) since0 = v.time; if (Date.now() - begin > 120000 || v.time - since0 > 180) throw new Error(`Bleibt hängen bei ${v.step} (${Math.round(v.time - since0)} s Spielzeit)`); // gemessen an der Spielzeit: Ohne Grafikkarte läuft alles viel langsamer
    if (v.step !== step) { step = v.step; console.log(`${Math.round(v.time)} s Spielzeit: ${step} (${Math.round((Date.now() - t0) / 1000)} s)`); await wait(2500); await shot(step); if (step === 'inn') { await wait(2000); await shot('rasthaus-nah'); } }
    else if (v.hint && !shown.has(v.hint)) { shown.add(v.hint); console.log(`  Hinweis: ${v.hint}`); await shot('hinweis'); }
    if (v.near && !shown.has(v.step + '!')) { shown.add(v.step + '!'); await shot(`${v.step}-kampf`); }
    if (lost && HELP[v.step] && !shown.has('?' + v.step)) { if (v.near || HELP[v.step] !== 'near') { since[v.step] ??= v.time; await get(() => { window.__log.hold = true; }); if (v.hint) { shown.add('?' + v.step); await get(() => { window.__log.hold = false; }); } else if (v.down || v.time - since[v.step] > 25) { shown.add('?' + v.step); missed.push(v.step); await get(() => { window.__log.hold = false; }); } } }
    if (v.ask) { if (!dialog++) { await wait(800); await shot('segen'); } await t.tap('.dialog-veil button', undefined, { ms: 8000 }).catch((e) => console.log('  ' + e.message)); }
    if (v.step === 'block' && v.foes && !shown.has('chief') && (await get(() => !!window.__app.session.state.run.bossId))) { shown.add('chief'); await wait(1500); await shot('karrenfuehrer'); }
    if (v.step === 'many' && !shown.has('many') && v.foes > 8) { shown.add('many'); await wait(1500); await shot('zu-viele'); await get(() => { window.__log.hold = true; }); /* wehrt sich nicht mehr: Es endet mit dem Licht */ }
    if (v.down && v.step === 'many' && !shown.has('light')) { shown.add('light'); await wait(5000); await shot('licht'); }
    await wait(250);
  }
  assert.deepEqual(missed, [], 'Ohne Hinweis geblieben'); assert.ok((await film('laterne', [1, 2, 3], false)) >= 2, 'Die Laterne lief nicht');
  await until(() => window.__app.session?.state.run.phase === 'hub' && window.__app.screen === 'game' && !window.__app.curtain?.up && !window.__app.prolog.filming); await t.see('.dialog-veil', 'Reesa', 60000); await wait(600); await shot('veyra');
  const c = await get(() => ({ level: window.__app.character.level, bag: window.__app.character.inventory.map((i) => i.uid), done: window.__app.profile.story.flags.prolog_done, gold: window.__app.profile.resources.gold })); console.log(JSON.stringify(c)); assert.equal(c.level, 2); assert.equal(c.done, 1); assert.ok(c.bag.includes(`strasse_${cls}`));
  // Zuflucht: jedes Gespräch zu Ende, das Fenster danach zu, weiter zur Zielmarke
  const goal = () => get(() => window.__app.session.state.run.objective), talk = async () => { for (let i = 0; i < 14; i++) { if (!(await t.find('.dialog-veil .talk-row'))) { await wait(1200); if (!(await t.find('.dialog-veil .talk-row'))) return; } await t.tap('.dialog-veil .talk-row', undefined, { ms: 15000 }).catch((e) => console.log('  ' + e.message)); } };
  const shut = async () => { await wait(800); for (let i = 0; i < 4 && (await t.find('.window')); i++) { if (mouse) await page.keyboard.press('Escape'); else await t.tap('.window [aria-label="Schließen"]', undefined, { ms: 15000 }); await wait(600); } };
  await get(() => { window.__log.hub = true; window.__log.hold = false; }); await talk(); await wait(1000); await shot('weg-zu-talla'); assert.match(await goal(), /Talla/);
  for (const [who, next, panel] of [['Talla', /Brannoc/, 'charakter'], ['Brannoc', /Portal/, 'schmiede']]) { await t.see('.dialog-veil', who, 240000); await wait(900); await shot(`gespraech-${who.toLowerCase()}`); await talk(); await t.see('.window', undefined, 30000); await wait(900); await shot(panel); await shut(); await wait(800); assert.match(await goal(), next); await shot(`weg-nach-${who.toLowerCase()}`); console.log(`${who}: weiter mit „${await goal()}“`); }
  await t.see('.window', 'Portal', 240000); await wait(900); await shot('portal'); assert.equal(await get(() => document.querySelectorAll('.news-window').length), 0); console.log('Am Portal');
} catch (e) { code = 1; console.log('✗', e.message); await shot('fehler'); }
if (errors.length) { code = 1; console.log('Fehler in der Seite:', [...new Set(errors)].slice(0, 8)); }
console.log(code ? 'fehlgeschlagen' : 'bestanden', `${Math.round((Date.now() - t0) / 1000)} s`); await browser.close(); await server.close(); process.exit(code);
