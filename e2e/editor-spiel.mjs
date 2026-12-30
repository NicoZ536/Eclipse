// Durchlauf für Paket E4 mit echter Maus und Tastatur: node e2e/editor-spiel.mjs [staende spieler gepaeck fortschritt spielstaende schmal …]
// Adresse über URL=, Bilder nach BILDER= (Vorgabe: kein Bild). Jede Prüfung liest die Wirkung im laufenden Spiel nach. Endet mit Fehlercode, wenn etwas nicht stimmt.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const parts = process.argv.slice(2), want = (n) => !parts.length || parts.includes(n), W = +(process.env.W ?? 1600), H = +(process.env.H ?? 950), dir = process.env.BILDER;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, acceptDownloads: true }); p.setDefaultTimeout(15000);
const errors = []; p.on('console', (m) => { if (m.type() === 'error' && !/502|404|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => errors.push((e.stack ?? e.message).slice(0, 400)));
let ok = 0, bad = 0; const t0 = Date.now(), check = (what, good, detail = '') => { if (good) ok++; else bad++; console.log(`${good ? '  ok ' : 'FEHLT'} ${what}${good ? '' : ` ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };
/** Läuft im äußeren Fenster; `e` ist der Ctx, `k` das Kit, `w` die Welt, `me` der eigene Held */
const ask = (fn, arg) => p.evaluate(([s, a]) => { const e = window.__editor, k = e.game.kit, w = k?.world, me = w?.actor(k.session?.localId); return (0, eval)(`(${s})`)({ e, k, w, me, app: k?.app, a }); }, [fn.toString(), arg]);
const until = async (what, fn, arg, ms = 12000) => { const from = Date.now(); let v; for (;;) { v = await ask(fn, arg).catch((x) => String(x)); if (v === true) { check(what, true); return true; } if (Date.now() - from > ms) { check(what, false, v); return false; } await p.waitForTimeout(80); } };
const run = (line) => p.evaluate((l) => window.__editor.commands.line(l).then(() => true, (e) => `FEHLER ${e.message}`), line), pic = async (n) => { if (dir) await p.screenshot({ path: `${dir}/${n}.png` }); };
const panel = (id) => p.locator(`[data-panel="${id}"]`), open = async (id) => { await run(`window.open ${id}`); await panel(id).waitFor(); }, edit = () => run('view.edit'), focusOut = () => p.evaluate(() => document.activeElement?.blur?.());
const scene = async (line) => { const r = await run(line); if (r !== true) throw new Error(`${line}: ${r}`); await p.waitForFunction(() => window.__editor.game.kit?.world); };

await p.goto(process.env.URL ?? 'http://127.0.0.1:5173/editor.html'); await p.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 90000 }); await edit();
// Ohne Grafikkarte zeichnet der Rechner jedes Bild selbst: niedrige Güte, damit der Durchlauf zügig bleibt
if (!process.env.SCHOEN) await ask(({ app }) => app.updateSettings((s) => { s.quality = 'low'; }));

const TEILE = {
  async staende() {
    await open('states'); await scene('scene.start woods woods_stag wanderer 4711'); const box = panel('states'); await p.waitForTimeout(1500); await run('game.pause'); await focusOut();
    await p.keyboard.press('Control+1'); await until('Strg+1 sichert einen Schnellplatz mit Bild', () => !!document.querySelector('.st-slot.full img')?.src.startsWith('data:image/jpeg'));
    const a = await ask(({ k, me }) => ({ sum: k.part('states').sum(), x: me.x })); await ask(({ me }) => { me.x += 4; me.hp = 5; }); const tick = await ask(({ w }) => w.state.tick); await run("game.step 12"); await until('Das Spiel läuft weiter', ({ w, a }) => w.state.tick > a, tick + 11); await p.waitForTimeout(400);
    const later = await ask(({ k }) => k.part('states').sum()); check('Die Lage ist danach eine andere', later !== a.sum); await focusOut(); await p.keyboard.press('1'); await until('Taste 1 stellt sie Bit für Bit wieder her', ({ k, a }) => k.part('states').sum() === a, a.sum);
    await p.keyboard.press('Control+z'); await until('Rückgängig bringt die Lage von vor dem Laden zurück', ({ k, a }) => k.part('states').sum() === a, later); await p.keyboard.press('Control+Shift+Z'); await until('Wiederholen lädt sie erneut', ({ k, a }) => k.part('states').sum() === a, a.sum);
    await box.getByRole('button', { name: 'Lage sichern' }).click(); await p.locator('.ed-dialog input').fill('Prüflage'); await p.locator('.ed-dialog').getByRole('button', { name: 'Sichern' }).click(); await box.locator('.st-card', { hasText: 'Prüflage' }).waitFor(); check('Benannter Stand steht in der Liste', true); await pic('staende');
    await scene('scene.hub'); await box.locator('.st-card', { hasText: 'Prüflage' }).getByRole('button', { name: 'Laden' }).click(); await until('Aus einer anderen Szene heraus geladen', ({ k, w, a }) => w?.state.spec.regionId === 'woods' && k.part('states').sum() === a, a.sum, 40000);
    await ask(({ me }) => { me.hp -= 7; }); await box.locator('.st-card', { hasText: 'Prüflage' }).click({ button: 'right' }); await p.getByRole('menuitem', { name: 'Mit der jetzigen Lage vergleichen' }).click(); await p.locator('.st-diff').waitFor(); const text = await p.locator('.st-diff').innerText(); check('Der Vergleich nennt das geänderte Leben', /\.hp/.test(text), text.slice(0, 300)); await pic('vergleich'); await p.locator('.ed-dialog').getByRole('button', { name: 'Schließen' }).click();
    await run('scene.reload'); await p.waitForFunction(() => window.__editor.game.kit); await box.locator('.st-card', { hasText: 'Prüflage' }).dblclick(); await until('Auch nach dem Neuladen des Spiels genau derselbe Stand', ({ k, w, a }) => !!w && k.part('states').sum() === a, a.sum, 60000); await run('state.delete "Prüflage"'); await run('game.resume');
  },
};
for (const [n, f] of Object.entries(TEILE)) if (want(n)) { console.log(`— ${n} (${Math.round((Date.now() - t0) / 1000)} s)`); try { await f(); } catch (e) { check(`Abschnitt ${n}`, false, String(e.message).slice(0, 600)); await pic(`fehler-${n}`); await p.keyboard.press('Escape'); } }
if (errors.length) console.log('Browserkonsole:\n' + [...new Set(errors)].slice(0, 10).join('\n')); console.log(`${ok} Prüfungen bestanden, ${bad} nicht, ${errors.length} Fehler im Browser, ${Math.round((Date.now() - t0) / 1000)} s`); await b.close(); process.exit(bad || errors.length ? 1 : 0);
