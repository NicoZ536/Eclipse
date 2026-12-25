/**
 * Ein ganzer Aufstieg über die echte Touch-Oberfläche, mit laufenden Bildern: Portal, Wahl des Aufstiegs, Glieder, Bolzen, Schmiede, Rastplätze, Last, Heimkehr, Ergebnis.
 * node e2e/kette.mjs <ordner> [--size 393x852] [--dpr 2] [--cls guardian] [--quality medium] [--level 24] [--takt 6] [--ziel 10] [--tag] [--best 22 (Bestmarke, für die Höhenmarken)]
 * `--ziel`: Höhe, ab der am Rastplatz heimgekehrt wird; `--tag`: Kette des Tages. Kämpfe werden nach echten Angriffen verkürzt (solo/play.mjs).
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { Thumbs, wait } from './solo/kit.mjs';
import { Quest, world } from './solo/play.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; // im Spiel noch abgeschaltet (data/stages)
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], day = a.includes('--tag'), target = +opt('ziel', '10'), [width, height] = opt('size', '852x393').split('x').map(Number); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +opt('dpr', '2'), hasTouch: true, isMobile: true })).newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });
let n = 0, busy = false, last = ''; const peak = { drawCalls: 0, triangles: 0 }, shot = async (name) => { if (busy) return; busy = true; try { await page.screenshot({ path: `${dir}/${String(++n).padStart(3, '0')}_${name}.png`, timeout: 60000 }); } catch { /* das nächste gelingt */ } finally { busy = false; } };
const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 180000 }); let code = 0;
const climb = () => page.evaluate(() => { const s = window.__app.session?.state, c = s?.run.climb, b = s?.actors.find((x) => x.boss && !x.dead); return c ? { h: c.height, rest: c.rest, pull: !!c.pull, burdens: c.burdens.join(), boss: b ? `${b.defId}_${b.boss.phase}` : '', bolts: s.interactables.some((i) => i.kind === 'chain_bolt' && i.data.on && i.state === 0), ...window.__renderPerf } : null; }).catch(() => null);
/** Löst Bolzen und geht erst heim, wenn die Höhe erreicht ist */
class Climber extends Quest {
  /** Einmal den Zug der Kette abwarten, statt den Kampf gleich zu verkürzen: Ankündigung, Ruck und danach */
  async fight(list) {
    const c = await climb(); if (!this.pulled && c?.h >= 1 && !c.boss) { for (let k = 0; k < 400 && !(await climb())?.pull; k++) await wait(150); if ((await climb())?.pull) { this.pulled = true; await wait(900); await shot('zug_an'); while ((await climb())?.pull) await wait(60); await shot('zug_ruck'); await wait(500); await shot('zug_danach'); this.log('Zug der Kette gesehen'); } return; }
    return super.fight(list);
  }
  async use() {
    const f = await this.t.find('.t-pill.on'), text = f?.free ? await this.page.evaluate(() => document.querySelector('.t-pill').innerText.split('\n')[0]) : ''; if (/Heimkehren/.test(text) && ((await climb())?.h ?? 0) < target) return false;
    if (/Kurbel|Sperre|Wasser|Karren/.test(text)) { await this.t.touch('touchStart', 2, f.x, f.y); await wait(1800); await this.t.touch('touchEnd', 2); this.seen.used.push(text); return true; }
    if (/Bolzen/.test(text)) { const loose = () => this.page.evaluate(() => window.__app.session.state.interactables.filter((i) => i.kind === 'chain_bolt' && i.data.on && i.state === 2).length), was = await loose(), end = Date.now() + 15000; await this.t.touch('touchStart', 2, f.x, f.y); /* 1,6 s Spielzeit: auf langsamen Rechnern dauert das länger */ while ((await loose()) === was && Date.now() < end) await wait(150); await this.t.touch('touchEnd', 2); this.seen.used.push('Bolzen'); await wait(200); return true; } return super.use();
  }
}
try {
  const t = await Thumbs.on(page); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await until(() => window.__app?.screen === 'title');
  await page.evaluate(([cls, level, quality, best]) => {
    const app = window.__app; app.createCharacter('Probe', cls); app.updateSettings((s) => { s.quality = quality; }); const p = app.profile, c = app.character; c.level = +level; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'skychain'];
    for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper']) { p.story.flags[`boss_${b}`] = 1; p.story.bosses[b] = 'wanderer'; } for (const b in p.hub.buildings) p.hub.buildings[b] = 1; /* Das Kapitel ist gespielt: Erst danach gibt es den freien Aufstieg */ (p.story.chapters ??= {}).skychain = { stage: 5, free: 0, have: 0, fails: 0, n: 12, log: [] }; for (const b of ['chain_father', 'chain_daughter']) p.story.flags[`boss_${b}`] = 1; if (+best) p.story.climb = { best: +best }; app.enterHub();
  }, [opt('cls', 'guardian'), opt('level', '24'), opt('quality', 'medium'), opt('best', '0')]);
  await until(() => window.__app.session?.state.run.phase === 'hub'); await wait(1500); await shot('zuflucht');
  await page.evaluate(() => window.__app.emit('panel', 'portal')); await wait(1500); /* stehen noch Türen aus, öffnet das Portal in Gunnars Buch */ await page.evaluate(() => document.querySelector('[data-fk="tab-map"]')?.click()); await wait(900); await t.tap('[data-fk="rg-skychain"]', undefined, { ms: 12000 }).catch(() => page.evaluate(() => document.querySelector('[data-fk="rg-skychain"]').click())); await wait(900); if (day) { await t.tap('[data-fk="asc-day"]'); await wait(600); } await shot('portal'); await t.tap('[data-fk="go"]', undefined, { ms: 12000 });
  await until(() => window.__app.session?.state.run.phase === 'active' && window.__app.session.state.spec.regionId === 'skychain'); await wait(3000); await shot('ankunft'); console.log('Aufstieg:', JSON.stringify(await page.evaluate(() => { const { seed, climb: c, difficulty } = window.__app.session.state.spec; return { seed, climb: c, difficulty }; })));
  const watch = setInterval(async () => { const c = await climb(); if (!c) return; for (const k of ['drawCalls', 'triangles']) peak[k] = Math.max(peak[k], c[k] ?? 0); const key = c.pull ? `zug${c.h}` : c.boss || (c.bolts ? `bolzen${c.h}` : c.rest ? `rast${c.h}_${c.burdens.replace(/,/g, '-')}` : ''); if (key && key !== last) { last = key; await shot(key); } }, 250), beat = setInterval(() => shot('lauf'), +opt('takt', '6') * 1000);
  /* Niemand fällt, aber der Zug der Kette wirkt: nur das Leben füllt sich auf */ const guard = setInterval(() => page.evaluate(() => { const w = window.__app.session?.world; if (w?.state.run.phase === 'active') for (const h of w.heroes) if (!h.dead) h.hp = h.stats.maxHp; }).catch(() => {}), 200);
  const q = new Climber(t, (s) => console.log(`  · ${s}`)); await q.run({ ms: 900000, safe: false, stop: async (me) => {
    if (((await climb())?.h ?? 0) < target) return false; const gate = () => world(page, (app, s) => { const i = s.state.run.climb.rest && s.state.interactables.find((x) => x.kind === 'exit_portal'); return i ? { x: i.x, z: i.z } : null; });
    /* Am festen Tag zeigt der Wegweiser gleich weiter: am Rastplatz anhalten, sobald das Portal steht */ if (!(await gate())) await t.walk(async () => (await world(page, (app, s) => s.state.run.goal)) ?? { x: 0, z: 0 }, { near: 1, ms: 45000, until: async () => !!(await gate()) });
    const portal = await gate(); if (portal) { await t.walk(portal, { near: 1.2, ms: 15000 }); await me.use(); } return false;
  } });
  clearInterval(watch); clearInterval(beat); clearInterval(guard); await until(() => window.__app.screen === 'result'); await wait(3500); busy = false; await shot('ergebnis');
  const end = await page.evaluate(() => { const s = window.__app.summary; return { sieg: s.victory, hoehe: s.climb, xp: s.xpGained, stand: window.__app.profile.story.climb }; }); console.log('Ergebnis:', JSON.stringify(end)); if (!end.sieg || (end.hoehe?.height ?? 0) < target) throw new Error('Heimkehr zählt nicht');
  await t.tap('.screen.result button', 'Ans Feuer', { ms: 12000 }).catch(() => t.tap('.screen.result .btn.primary')); await until(() => window.__app.session?.state.run.phase === 'hub'); await wait(2000); await shot('heim'); console.log(`Bolzen: ${q.seen.used.filter((x) => x === 'Bolzen').length}, Segen: ${q.seen.boons}, Dialoge: ${q.seen.dialogs.join(' | ')}`); if (t.snags.length) console.log('Festgehakt:', t.snags.join('; '));
} catch (e) { code = 1; console.error('✗', e.message); busy = false; await shot('fehler'); }
console.log('Spitze:', JSON.stringify(peak), 'Fehler:', JSON.stringify(errors)); await Promise.race([browser.close().then(() => server.close()), wait(5000)]); process.exit(code || (errors.length ? 1 : 0));
