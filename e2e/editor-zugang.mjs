// Prüft den Debugging-Modus im fertigen Bau hinter dem echten Dienst: wer hineinkommt, wer nicht, und ob er sich mit Maus und Tasten bedienen lässt.
// npm run build && npm run server:build && node e2e/editor-zugang.mjs [Bilderordner]
import { chromium } from './browser.mjs';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const shots = process.argv[2], top = mkdtempSync(join(tmpdir(), 'eclipse-editor-')), port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); }), url = `http://localhost:${port}/Eclipse/`;
if (shots) mkdirSync(shots, { recursive: true });
let failed = 0, service; const step = (name, ok, more = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : ` ${more}`}`); if (!ok) failed++; };
const env = { PATH: process.env.PATH, ECLIPSE_HOME: join(top, 'heim'), ECLIPSE_PORT: String(port), ECLIPSE_BASE: '/Eclipse/', ECLIPSE_ORIGIN: `http://localhost:${port}`, ECLIPSE_WEB: resolve('dist'), ECLIPSE_OLD_WEB: join(top, 'alt'), NODE_NO_WARNINGS: '1' };
const role = (how) => execFileSync(process.execPath, [resolve('dist-server/steuerung.mjs'), 'entwickler', how], { env, encoding: 'utf8' }).trim();
/** `waitForFunction` braucht eval, und das verbietet die Seite. */
const until = async (p, fn, ms, arg) => { for (const end = Date.now() + ms; ;) { if (await p.evaluate(fn, arg).catch(() => false)) return; if (Date.now() > end) throw new Error(`Zeit um: ${fn}`); await new Promise((r) => setTimeout(r, 150)); } };
const PATHS = ['editor.html', 'editor-spiel.html', `editor/${readdirSync('dist/editor').find((f) => f.endsWith('.js')) ?? ''}`, 'api/dev', 'api/dev/docs', 'api/dev/doc?id=project-x1'];
const codes = (p) => p.evaluate((l) => Promise.all(l.map((u) => fetch(u, { cache: 'no-store' }).then((r) => r.status))), PATHS), closed = (l) => l.every((c) => c === 404);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let last;
const open = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...o }), p = await c.newPage(); p.bad = []; p.on('console', (m) => { if (m.type() === 'error' || /Content.Security/i.test(m.text())) p.bad.push(`${m.text()} ${m.location().url}`); }); p.on('pageerror', (e) => p.bad.push(e.message)); last = p; await p.goto(`${url}?debug`); await until(p, () => window.__app?.screen === 'title', 60000); return p; };
const join_ = (p, name) => p.evaluate((n) => window.__app.account.register(n, 'mond-und-asche'), name), menu = (p) => p.evaluate(() => document.getElementById('ui').innerText.includes('Debugging-Modus')), shot = async (p, n) => { if (shots) await p.screenshot({ path: join(shots, `${n}.png`) }); };
try {
  service = spawn(process.execPath, [resolve('dist-server/main.mjs')], { env, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok, no) => { service.stdout.once('data', ok); service.once('exit', () => no(new Error('Dienst endet'))); });
  const guest = await open(); step('Gast: Seite und Schnittstelle gibt es nicht', closed(await codes(guest))); await guest.context().close();
  const mira = await open(); await join_(mira, 'Mira'); step('Fremdes Konto: gibt es nicht', closed(await codes(mira)) && !(await menu(mira))); await mira.context().close();
  const p = await open(); await join_(p, 'NicoZ536'); step('Der Name allein genügt nicht', closed(await codes(p)) && !(await menu(p)));
  role('an'); await p.reload(); await until(p, () => window.__app?.account.state.status === 'active' && window.__app.screen === 'title', 60000); await until(p, () => document.getElementById('ui').innerText.includes('Debugging-Modus'), 10000).catch(() => {}); step('Mit Rolle steht der Menüpunkt da', await menu(p)); 
  const got = await codes(p); step('Mit Rolle öffnen Seite und Schnittstelle', got.slice(0, 5).every((c) => c === 200) && got[5] === 404, got.join());
  const phone = await browser.newContext({ storageState: await p.context().storageState(), userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), q = await phone.newPage(); await q.goto(`${url}?debug`); await until(q, () => window.__app?.account.state.status === 'active', 60000); step('Dasselbe Konto am Telefon: gibt es nicht', closed(await codes(q)) && !(await menu(q))); await phone.close();
  await p.evaluate(() => window.__app.createCharacter('Echt', 'guardian')); await until(p, () => window.__app.account.state.sync === 'saved', 40000); await p.reload(); await until(p, () => window.__app?.account.state.status === 'active' && window.__app.screen === 'title', 60000);
  const save = () => p.evaluate(() => fetch('api/save').then(async (r) => `${r.status} ${r.headers.get('etag')} ${await r.text()}`)), before = await save(); await shot(p, '1-menue'); step('Ein echter Spielstand liegt auf dem Server', before.startsWith('200') && before.length > 200, before.slice(0, 80));

  await p.getByText('Debugging-Modus').first().click(); await p.waitForURL(/editor\.html/); await p.getByText('Das Spiel ist bereit.').waitFor({ timeout: 90000 }); step('Der Editor startet', true); p.bad.splice(0);
  await p.keyboard.press('Control+Shift+O'); await p.getByRole('button', { name: /^(Starten|Szene starten)$/ }).click(); const row = p.locator('[data-panel=hierarchy]').getByText('Prüfer', { exact: true }); await row.waitFor({ timeout: 90000 }); step('Szene über den Dialog gestartet, die Hierarchie zeigt sie', true);
  await row.click(); const level = p.locator('[data-panel=inspector]').getByLabel('Höchstes Leben').first(); await level.waitFor({ timeout: 10000 }); const was = await level.inputValue(); await level.fill('777'); await level.press('Enter'); const now = await level.inputValue();
  await p.locator('[data-panel=hierarchy]').click({ position: { x: 100, y: 500 } }); await p.keyboard.press('Control+z'); await new Promise((r) => setTimeout(r, 600)); await row.click(); const back = await level.inputValue(); step('Wert im Inspektor ändern und rückgängig machen', now === '777' && back === was, `${was} → ${now} → ${back}`); await shot(p, '2-inspektor');
  await p.keyboard.press('Control+s'); const name = p.getByRole('dialog').getByRole('textbox'); await name.fill('Probe'); await name.press('Enter'); await p.getByText('Projekt gespeichert').waitFor({ timeout: 10000 }); const docs = await p.evaluate(() => fetch('api/dev/docs').then((r) => r.json())); step('Das Projekt liegt auf dem Server', JSON.stringify(docs).includes('Probe'), JSON.stringify(docs).slice(0, 200));
  step('Der echte Spielstand ist unverändert', (await save()) === before); await shot(p, '3-gespeichert');
  const real = p.bad.filter((x) => !/GL Driver|GPU stall/.test(x)); step('Keine Fehler, keine Verstöße gegen die Inhaltsregeln', !real.length, real.slice(0, 4).join(' | '));
  role('aus'); step('Rolle entzogen: sofort zu', closed(await codes(p)));
} catch (e) { if (last) await last.screenshot({ path: join(shots ?? top, 'fehler.png'), timeout: 5000 }).catch(() => {}); step('Ablauf', false, String(e.message).slice(0, 500)); }
await browser.close(); service?.kill('SIGTERM'); await new Promise((r) => setTimeout(r, 500)); rmSync(top, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
