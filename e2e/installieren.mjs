/**
 * Anleitung zum Einrichten als App, im echten Browser mit fremden Kennungen: Fenster beim Öffnen, Kästchen, Reihenfolge mit den Patchnotes, Einstellungsseite, Installationsdialog.
 * node e2e/installieren.mjs [--fertig: vorhandenen Bau benutzen] [--shots ordner] [--nur name]
 */
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test'; // bewusst nicht ./browser.mjs: Hier soll das Fenster aufgehen
import { build, preview } from 'vite';
const args = process.argv.slice(2), opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), shots = opt('--shots'), only = opt('--nur');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/', DROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const wide = { viewport: { width: 852, height: 393 }, screen: { width: 852, height: 393 }, hasTouch: true, isMobile: true, inset: [0, 59, 21, 59] }, small = { ...wide, viewport: { width: 852, height: 343 }, inset: [0, 59, 0, 59] }, pc = { viewport: { width: 1280, height: 720 } };
const SAFARI = IOS + 'Version/26.1 Mobile/15E148 Safari/604.1';
if (!args.includes('--fertig')) await build({ logLevel: 'error' });
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' }), url = `http://127.0.0.1:${server.httpServer.address().port}/?debug`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (t) => console.log('✓', t);
/** Ein Gerät. `before` läuft vor dem Spiel in der Seite. */
async function device(ua, size, before) {
  const { inset, ...o } = size, c = await browser.newContext({ ...o, userAgent: ua, deviceScaleFactor: shots ? 2 : 1, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await c.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'userAgentData', { configurable: true, get: () => undefined }); } catch { /* gibt es nicht */ } if (navigator.maxTouchPoints) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { configurable: true, get: () => 5 }); }); if (before) await c.addInitScript(before);
  if (inset) { const cdp = await c.newCDPSession(p), [top, right, bottom, left] = inset; await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left, topMax: top, rightMax: right, bottomMax: bottom, leftMax: left } }).catch((e) => console.log('  (ohne Aussparung:', e.message, ')')); }
  await start(p); return p;
}
const start = async (p) => { await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); };
const popup = (p) => p.locator('.inst-window'), rises = (p) => popup(p).waitFor({ timeout: 60_000 }), /** drei Sekunden Spielzeit, auch auf langsamen Rechnern */ stays = async (p) => { await p.evaluate(() => new Promise((ok) => { let t = 0; const off = window.__app.on('frame', ({ dt }) => { if ((t += dt) > 3) { off(); ok(); } }); })); assert.equal(await popup(p).count(), 0); };
const shot = async (p, n) => { await wait(400); if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };
/** Nichts läuft über: weder das Fenster noch ein Text, und auf dem Bild ist alles ohne Rollen zu sehen */
const fits = async (p, name, roll = false) => { const bad = await p.evaluate((roll) => { const out = [], win = document.querySelector('.inst-window, .folio.settings'), r = win.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push('Fenster ragt hinaus'); for (const e of win.querySelectorAll('.inst p,.inst .btn,.inst li,.inst-page p,.inst-page .btn,.inst-page li,.inst-chips button')) if (e.scrollWidth > e.clientWidth + 1) out.push(`zu breit: ${e.textContent}`); const m = win.querySelector('.inst-main'); if (m && !roll && m.scrollHeight > m.clientHeight + 1) out.push(`rollt: ${m.scrollHeight} > ${m.clientHeight}`); return out; }, roll); if (bad.length) { console.log('✗', name, bad); process.exitCode = 1; } };
/** Gast mit Wanderer, neueste oder alte Patchnotes */
const hero = async (p, notes) => { await p.evaluate((n) => { const a = window.__app; a.go('select'); a.createCharacter('Torvald', 'guardian'); a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_turn']; if (n) s.notesSeen = n; }, true); return a.flush?.(); }, notes ?? null); await wait(600); };
const LOOK = [
  ['iphone', SAFARI, wide, true], ['iphone-mit-leisten', SAFARI, small, false], ['iphone-alt', IOS + 'Version/18.6 Mobile/15E148 Safari/604.1', wide, false], ['iphone-chrome-quer', IOS + 'CriOS/143.0 Mobile/15E148 Safari/604.1', wide, true], ['instagram-quer', IOS + 'Mobile/22G86 Instagram 407.0', wide, true],
  ['android-quer', DROID, wide, false], ['samsung', DROID.replace('Chrome', 'SamsungBrowser/29.0 Chrome'), wide, false], ['windows-chrome', WIN, pc, true], ['windows-edge', WIN + ' Edg/143.0.0.0', pc, false], ['windows-firefox', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0', pc, false], ['mac-firefox', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0', pc, false], ['mac-safari', MAC + '605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', pc, true], ['windows-opera', WIN + ' OPR/125.0.0.0', pc, true],
  ['ipad', MAC + '605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', { viewport: { width: 1180, height: 820 }, screen: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }, true],
];
try {
  const jobs = LOOK.filter(([name]) => !only || only === name).map(([name, ua, size, own]) => async () => { const p = await device(ua, size); if (own) { await hero(p); await start(p); } await rises(p); await shot(p, name); await fits(p, name); if (shots) console.log('  ', name, '·', (await p.locator('.inst-window').innerText()).replace(/\s+/g, ' ').slice(0, 140)); await p.context().close(); });
  if (!only) jobs.unshift(async () => {
    // ---- jedes Mal, außer angekreuzt
    const p = await device(WIN, pc); await rises(p); assert.equal(await p.evaluate(() => window.__app.profile.characters.length), 0); ok('Neuer Spieler: erscheint auf dem ruhigen Titel'); await p.waitForFunction(() => document.activeElement?.dataset.fk === 'install-ok'); await p.keyboard.press('Escape'); await popup(p).waitFor({ state: 'detached' }); ok('Fokus auf „Alles klar“, Esc schließt');
    await p.evaluate(() => { window.__app.go('create'); window.__app.go('title'); }); await stays(p); ok('Innerhalb eines Öffnens nur einmal'); await start(p); await rises(p); ok('Beim nächsten Öffnen wieder da');
    await p.locator('.acc-check').click(); assert.equal(await p.locator('.inst-foot input').isChecked(), true); await p.locator('[data-fk=install-ok]').click(); await start(p); await stays(p); ok('Angekreuzt: bleibt nach dem Neuladen weg'); assert.ok(!(await p.evaluate(() => window.__app.exportSave())).includes('install'));
    await p.locator('.menu-entry', { hasText: 'Einstellungen' }).click(); await p.locator('[data-fk=page-install]').click(); await p.locator('.inst-page').waitFor(); assert.match(await p.locator('.inst-page').innerText(), /Windows mit Chrome/); await shot(p, 'einstellungen-pc'); await fits(p, 'einstellungen-pc');
    await p.locator('[data-fk=inst-iphone]').click(); assert.match(await p.locator('.inst-own').innerText(), /Zum Home-Bildschirm/); await p.locator('[data-fk=inst-firefox]').click(); assert.match(await p.locator('.inst-own').innerText(), /iPhone mit Firefox/); ok('Einstellungen: eigene Anleitung und andere Geräte');
    const sw = p.locator('[data-fk=install-show]'); assert.equal(await sw.getAttribute('aria-checked'), 'false'); await sw.focus(); await p.keyboard.press('Enter'); assert.equal(await sw.getAttribute('aria-checked'), 'true'); await start(p); await rises(p); ok('Schalter in den Einstellungen holt das Fenster zurück'); await p.context().close();
  }, async () => {
    // ---- erst die Patchnotes
    const q = await device(WIN, pc); await rises(q); await hero(q, 1); await start(q); await q.locator('.news-window').waitFor({ timeout: 60_000 }); await wait(2500); assert.deepEqual([await popup(q).count(), await q.locator('.window').count()], [0, 1]); await q.locator('.news-window .btn', { hasText: 'Alles klar' }).click(); await rises(q); assert.equal(await q.locator('.window').count(), 1); ok('Erst die Patchnotes, dann die Anleitung, nie beide zugleich');
    // Losgespielt, ehe es aufging: nicht nach der Mission
    await start(q); await q.evaluate(() => window.__app.enterHub()); await q.waitForFunction(() => window.__app.session && !window.__app.curtain?.up, null, { timeout: 90_000 }); await q.evaluate(() => window.__app.quitToTitle()); await q.waitForFunction(() => window.__app.screen === 'title'); await stays(q); ok('Nach dem Spielen erscheint es nicht mehr'); await q.context().close();
  }, async () => {
    // ---- als App gestartet, gesperrter Speicher
    const a = await device(SAFARI, wide, () => Object.defineProperty(navigator, 'standalone', { get: () => true })); await stays(a); await hero(a); await start(a); await stays(a); await a.evaluate(() => window.__app.emit('panel', 'settings')); await a.locator('[data-fk=page-install]').tap(); await a.locator('.inst-ready').waitFor(); await shot(a, 'einstellungen-eingerichtet'); ok('Vom Home-Bildschirm: kein Fenster, Einstellungen sagen, dass alles eingerichtet ist'); await a.context().close();
    const z = await device(WIN, pc, () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('gesperrt', 'SecurityError'); } }); }); await rises(z); await z.locator('.acc-check').click(); await z.locator('[data-fk=install-ok]').click(); await popup(z).waitFor({ state: 'detached' }); ok('Gesperrter Speicher: Fenster geht auf und zu, nichts bricht'); await z.context().close();
  }, async () => {
    // ---- Dialog des Browsers (nachgestellt)
    const i = await device(DROID, wide, () => addEventListener('DOMContentLoaded', () => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = (window.asked ?? 0) + 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); window.held = e.defaultPrevented; })); await rises(i); assert.equal(await i.evaluate(() => window.held), true); await shot(i, 'android-installieren'); await fits(i, 'android-installieren'); await i.locator('[data-fk=install-now]').tap(); await i.locator('.inst-ready').waitFor(); assert.equal(await i.evaluate(() => window.asked), 1); await shot(i, 'android-fertig'); ok('Installieren öffnet den Dialog, danach steht dort, dass es fertig ist'); await i.context().close();
  }, async () => {
    // ---- Telefon hochkant: Der Hinweis deckt alles zu, auch das Fenster; gedreht geht es dort weiter
    const t = await device(SAFARI, wide); await t.setViewportSize({ width: 393, height: 852 }); await t.locator('.layer-turn').waitFor(); await shot(t, 'hochkant'); const over = () => t.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('.layer-turn'));
    await wait(2500); assert.equal(await over(), true); await t.setViewportSize({ width: 852, height: 393 }); await t.locator('.layer-turn').waitFor({ state: 'hidden' }); await rises(t); ok('Hochkant bittet das Spiel ums Drehen, quer geht es weiter'); await t.context().close();
  }, async () => {
    // ---- Einstellungsseite auf dem Telefon
    for (const [n, size] of [['quer', wide]]) { const s = await device(SAFARI, size); await rises(s); await hero(s); await s.evaluate(() => { window.__app.go('title'); window.__app.emit('panel', 'settings'); }); await s.locator('[data-fk=page-install]').tap(); await s.locator('.inst-page').waitFor(); await shot(s, `einstellungen-${n}`); await fits(s, `einstellungen-${n}`); await s.evaluate(() => { const e = document.querySelector('.folio-page'); e.scrollTop = e.scrollHeight; }); await shot(s, `einstellungen-${n}-unten`); await s.context().close(); }
  });
  const next = async () => { for (let j; (j = jobs.shift());) await j(); }; await Promise.all(Array.from({ length: 4 }, next)); ok('Fenster passt auf jedes Gerät'); assert.deepEqual(errors, []);
} catch (e) { process.exitCode = 1; console.error('✗', e, errors); if (shots) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${shots}/fehler.png` }).catch(() => {}); } finally { await browser.close(); server.httpServer.close(); process.exit(process.exitCode ?? 0); }
