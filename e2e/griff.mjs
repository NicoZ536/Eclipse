/**
 * Einzelne Aufträge ganz mit echten Berührungen: Laufen, Kämpfen, Aufheben, Nachlegen, Heimkehr. Kämpfe werden nach echten Angriffen verkürzt (solo/play.mjs).
 * node e2e/griff.mjs <ordner> --auftraege valtheris_market,sanctum_brother [--size 393x852] [--cls guardian] [--takt 5]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest, world } from './solo/play.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'silent' }); await server.listen();
const { questText, CHAPTERS } = await server.ssrLoadModule('/src/data/chapters/index.ts');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let code = 0;
/** Drückt jeden Knopf, den der Auftrag anbietet, so lange, bis er verschwindet. „Auftrag aufgeben“ lässt ein Spieler stehen. */
class Player extends Quest {
  /** Kommt er an einen Fund nicht heran, lässt er ihn liegen: Nach dem Sieg geht Liegengebliebenes von selbst an den Spieler. */
  constructor(t, log) { super(t, log); const walk = t.walk.bind(t); t.walk = async (to, o = {}) => { if (o.near !== 0.8) return walk(to, o); try { return await walk(to, o); } catch (e) { if (!/nicht rechtzeitig|Bleibt hängen/.test(e.message)) throw e; log(`Fund liegen gelassen: ${e.message}`); return 'da'; } }; }
  async use() {
    const f = await this.t.find('.t-pill.on'); if (!f?.free) return false; const label = () => this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText.split('\n')[0] ?? ''), text = await label(), key = text.replace(/\d+/g, '');
    if (/aufgeben|rasten/i.test(text) || (this.used[key] ?? 0) > 8) return false; if (/Heimkehren/.test(text) && !(await world(this.page, (app, s) => s.state.run.quest.complete))) return false;
    this.used[key] = (this.used[key] ?? 0) + 1; await this.t.touch('touchStart', 2, f.x, f.y); const end = Date.now() + 20000; while ((await label()) === text && Date.now() < end && !(await this.page.evaluate(() => !!document.querySelector('.dialog-veil')))) await wait(120); await this.t.touch('touchEnd', 2); this.seen.used.push(text); await wait(250); return true;
  }
}
for (const id of opt('auftraege', '').split(',')) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(), errors = [], said = []; page.on('pageerror', (e) => errors.push(e.message));
  const q = questText(id), region = id.split('_')[0], step = CHAPTERS[region].stages.findIndex((s) => s.story.id === id), level = CHAPTERS[region].stages[Math.max(step, 1)].level; let n = 0; const shot = (name) => page.screenshot({ path: `${dir}/${id}_${String(++n).padStart(3, '0')}_${name}.png`, timeout: 60000 }).catch(() => {});
  let timers = []; try {
    const t = await Thumbs.on(page); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 180000 });
    await page.evaluate(([region, quest, cls, level]) => { const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = 'low'; }); app.character.level = level; app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum']; app.questOf = () => quest; window.__said = []; app.on('toast', (e) => window.__said.push(`${Math.round(app.session?.state.run.time ?? 0)} s ${e.text}`)); let last = ''; app.on('frame', () => { const o = app.session?.state.run.objective?.replace(/\d+ %/, 'x %'); if (o && o !== last) { last = o; window.__said.push(`${Math.round(app.session.state.run.time)} s   → ${app.session.state.run.objective}`); } }); app.startExpedition(region, 'wanderer'); }, [region, { id, kind: q.kind, step: 'free', stage: 0, level, site: q.sites[0], ...(q.foe ? { foe: q.foe } : {}) }, opt('cls', 'guardian'), level]);
    await page.waitForFunction(() => window.__app.session?.state.run.phase === 'active' && window.__app.screen === 'game', null, { timeout: 180000 }); await wait(2000); await shot('start');
    timers = [setInterval(() => shot('lauf'), +opt('takt', '8') * 1000), /* Niemand fällt: nur das Leben füllt sich auf */ setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) if (!h.dead) h.hp = h.stats.maxHp; }).catch(() => {}), 250)];
    const p = new Player(t, (s) => console.log(`  · ${s}`)); await p.run({ ms: 900000, safe: false }); timers.forEach(clearInterval); await page.waitForFunction(() => window.__app.screen === 'result', null, { timeout: 60000 }); await wait(2500); await shot('ergebnis');
    const s = await page.evaluate(() => ({ sieg: window.__app.summary.victory, zeit: Math.round(window.__app.summary.time) })); console.log(`${id}: ${s.sieg ? 'erfüllt' : 'GESCHEITERT'} nach ${s.zeit} s Spielzeit, Knöpfe: ${p.seen.used.join(', ')}; Segen ${p.seen.boons}${t.snags.length ? `; festgehakt: ${t.snags.join('; ')}` : ''}`); if (!s.sieg) code = 1;
  } catch (e) { code = 1; console.log(`✗ ${id}: ${e.message.split('\n')[0]}`); await shot('fehler'); }
  timers.forEach(clearInterval); said.push(...(await page.evaluate(() => window.__said).catch(() => []))); console.log(said.map((l) => '    ' + l).join('\n')); if (errors.length) { code = 1; console.log('Seitenfehler:', errors.join(' | ')); } await page.close();
}
await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(code);
