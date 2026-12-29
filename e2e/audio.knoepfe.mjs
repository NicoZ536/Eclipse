/**
 * Klang der Oberfläche: node e2e/audio.knoepfe.mjs [fenster,…]   ohne Angabe alle Fenster, rund zwei Minuten.
 * Öffnet jedes Fenster und drückt jeden sichtbaren, aktiven Knopf, Regler und jede Aufklappzeile, auch die in den Unterseiten, die dabei erst erscheinen.
 * Meldet: stumm (nichts bestellt), doppelt (zweimal derselbe Klang oder zwei verschiedene im selben Augenblick) und Klänge ohne Datei. Aufbrüche und Abmelden sind abgeklemmt.
 */
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
process.env.VITE_ETAPPEN ??= 'alle';
const only = process.argv[2]?.split(','), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); let bad = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = []; page.setDefaultTimeout(90000); page.on('pageerror', (e) => errors.push(e.message)); await page.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
  await page.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = function () {}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title');
  await page.evaluate(async () => {
    const a = window.__app, { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'); a.updateSettings((s) => { s.quality = 'low'; }); if (!a.profile.characters.length) a.createCharacter('Test', 'guardian'); const c = a.profile.characters[0], s = a.profile.story, rng = new Rng(7); c.level = 24;
    c.inventory = []; for (let i = 0; i < 400 && c.inventory.length < 24; i++) { const it = generateItem(rng, { itemLevel: 20, classId: 'guardian', rarity: ['common', 'rare', 'epic', 'legendary'][i % 4] }); if (!c.inventory.some((x) => x.baseId === it.baseId)) c.inventory.push(it); }
    s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'mistsea']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse']) s.bosses[b] = 'wanderer'; for (const f of ['talk_guest_lodge', 'talk_guest_mill', 'hunt_cap_houndmaster', 'boss_fleet_captain']) s.flags[f] = 1; Object.assign(a.profile.resources, { gold: 9e6, essence: 9e5, seaamber: 900 }); a.enterHub();
  });
  await page.waitForFunction(() => window.__app.screen === 'game'); await page.waitForTimeout(2500);
  const names = only ?? ['inventory', 'character', 'map', 'pause', 'settings', 'smithy', 'archive', 'sanctuary', 'market', 'training', 'portal', 'board', 'harbor', 'altar', 'guide', 'news', 'install', 'friends', 'chat'];
  for (const name of names) {
    const r = await page.evaluate(async (panel) => {
      const a = window.__app, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), heard = []; if (!window.__ui) { window.__ui = a.audio.ui.bind(a.audio); a.startExpedition = () => ({ ok: false, message: 'Prüfstand' }); a.leaveRun = a.toTitle = () => {}; } a.audio.ui = (n, v) => { if (n !== 'hover') heard.push(n); return window.__ui(n, v); };
      const root = () => [...document.querySelectorAll('.ask, .window, .panel')].at(-1) ?? null, shown = (e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
      const label = (e) => (e.getAttribute('data-fk') ?? e.getAttribute('data-option') ?? e.getAttribute('aria-label') ?? e.textContent ?? '').trim().replace(/[a-z0-9]{8,}|\d+/g, '#').slice(0, 40), sig = (e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}|${label(e)}`;
      const list = () => [...(root()?.querySelectorAll('button, summary, [role=switch], [role=slider], input[type=range], select') ?? [])].filter((e) => !e.disabled && shown(e));
      const shut = async () => { for (let i = 0; i < 8 && root(); i++) { dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); await wait(30); [...document.querySelectorAll('.window button, .ask button')].filter((b) => /Schließen|Abbrechen|Zurück/.test(b.getAttribute('aria-label') ?? b.textContent)).at(-1)?.click(); await wait(60); } };
      const open = async () => { await shut(); a.emit('panel', panel); for (let i = 0; i < 60 && !root(); i++) await wait(50); await wait(350); return !!root(); };
      const done = new Map(), silent = [], twice = [], from = performance.now(); if (!(await open())) return { panel, opened: false, silent, twice, n: 0 };
      // Breitensuche über Wege von Knöpfen; jeder Knopf wird unter seiner Kennung einmal gedrückt
      const queue = [[]]; while (queue.length && performance.now() - from < 40000) {
        const path = queue.shift(); if (!(await open())) break; let lost = false; for (const s of path) { const e = list().find((x) => sig(x) === s); if (!e) { lost = true; break; } e.click(); await wait(220); } if (lost || !root()) continue;
        for (const s of [...new Set(list().map(sig))]) {
          if (done.has(s)) continue; const e = list().find((x) => sig(x) === s); if (!e) continue; const was = document.querySelector('.window')?.innerHTML.length; heard.length = 0; if (e.type === 'range') { const lo = +e.min, hi = +e.max; e.value = String(+e.value > (lo + hi) / 2 ? lo + (hi - lo) / 4 : lo + ((hi - lo) * 3) / 4); e.dispatchEvent(new Event('input', { bubbles: true })); } else e.click(); await wait(60); const got = [...heard]; done.set(s, got);
          if (/Abmelden|Zum Titel|Hauptmenü|Vollbild/.test(e.textContent) || /* am PC nur ein Hinweis beim Darüberfahren */ s.includes('bl-purse')) continue; if (!got.length) silent.push(s + (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.classList.contains('on') || e.classList.contains('sel') || e.getAttribute('aria-selected') === 'true' ? ' (schon gewählt)' : '')); if (got.length > 1) twice.push(`${s}: ${got.join(' ')}`);
          /* eine Belegung wartet auf ihre Taste; Escape bricht sie ab */ if (s.includes('|key-')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); await wait(160); if (path.length < 2 && !s.includes('key-') && document.querySelector('.window')?.innerHTML.length !== was) queue.push([...path, s]); if (!root() || !list().some((x) => !done.has(sig(x)))) { if (!(await open())) break; for (const p of path) { list().find((x) => sig(x) === p)?.click(); await wait(160); } }
        }
      } await shut(); return { panel, opened: true, n: done.size, silent, twice };
    }, name);
    const loud = r.silent.filter((s) => !s.endsWith('(schon gewählt)')); if (!r.opened || loud.length) bad++; console.log(`${!r.opened ? '✗' : loud.length ? '✗' : '✓'} ${name}: ${r.opened ? `${r.n} Knöpfe, stumm ${loud.length}${loud.length ? ': ' + loud.join(' · ') : ''}${r.silent.length > loud.length ? ` (dazu ${r.silent.length - loud.length} schon gewählte)` : ''}` : 'geht nicht auf'}${r.twice.length ? `\n   mehrfach: ${r.twice.join(' · ')}` : ''}`);
  }
  if (errors.length) { bad++; console.log('✗ Fehler:', [...new Set(errors)].slice(0, 5).join(' | ')); }
} catch (e) { bad++; console.log('✗', e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
