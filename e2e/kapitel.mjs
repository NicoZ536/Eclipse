/**
 * Kapitel im echten Spiel (?kapitel): Auftragswahl am Portal, Auftrag im Lauf, Karte, Ergebnis, Reesas Gespräch. Ein Bot spielt die Wege im Zeitraffer.
 * node e2e/kapitel.mjs <Bildordner> [--size 1280x720] [--touch] [--etappe 0] [--frei 0] [--gebiet valtheris] [--auftrag woods_herbs | zurueck (Rückweg)] [--nur portal,lauf,ergebnis,rede]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const a = process.argv.slice(2), dir = a[0], opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '1280x720').split('x').map(Number), touch = a.includes('--touch'), only = opt('nur', 'portal,lauf,ergebnis,rede').split(','); mkdirSync(dir, { recursive: true });
const kill = setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 540_000); kill.unref();
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/503|Failed to load/.test(m.text())) errors.push(m.text()); });
const ready = () => p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180_000 }), wait = (s) => p.waitForTimeout(s * 1000), shot = async (n) => { await p.screenshot({ path: `${dir}/${n}.png` }); console.log('Bild', n); }, shut = async () => { for (let i = 0; i < 6 && (await p.locator('.window').count()); i++) { await p.keyboard.press('Escape'); await wait(0.2); } };
/** spielt ohne Bild weiter, bis `until` gilt: 'half' = der erste Teil ist geschafft, 'moment' = jemand trägt, der Schützling arbeitet oder das Feuer brennt seit acht Sekunden, 'done' = erfüllt */
const play = (until) => p.evaluate(async (until) => {
  const { act } = await import('/tests/world.bot.ts'), s = window.__app.session, w = s.world, me = w.actor(s.localId), skip = new Set(), q = () => w.state.run.quest, over = () => (until === 'moment' ? !!q().carrier || w.mem.escort?.task > 3 || (q().kind === 'hold' && !!q().guard && ++lit > 480) || q().complete : until === 'half' ? q().done > 0 || q().complete : q().complete); let n = 0, lit = 0;
  for (; n < 60000 && !over() && w.state.run.phase === 'active'; n++) { me.hp = Math.max(me.hp, me.stats.maxHp * 0.6); act(w, me, true, false, false, skip); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0].id : 'close' }); if (n % 2000 === 1999) await new Promise((r) => setTimeout(r)); }
  w.inputs.delete(me.id); return { min: +(n / 3600).toFixed(1), done: q().done, need: q().need, complete: q().complete, phase: w.state.run.phase, objective: w.state.run.objective, ...(until === 'done' && !q().complete ? { hier: [me.x, me.z, me.mem.botHold, me.mem.botUsed, me.mem.botThing, me.downed], skip: [...skip], kampf: (w.mem.fights ?? []).filter((f) => f.active).map((f) => [f.roomId, f.kind, f.wave, f.ids?.length]), feinde: w.state.actors.filter((x) => x.team === 'foes' && !x.dead).map((x) => [x.defId, Math.round(x.x), Math.round(x.z), !!x.mem.alert]).slice(0, 12), dinge: w.state.interactables.filter((i) => i.kind === 'quest').map((i) => [i.id, i.x, i.z, i.state, i.progress]) } : {}) };
}, until);
let code = 0;
try {
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?kapitel`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  const region = opt('gebiet', 'woods'); await p.evaluate(([stage, free, region]) => { const a = window.__app; a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); a.createCharacter('Nyxa', 'guardian'); const q = a.profile; if (stage || free) q.story.chapters = { [region]: { stage, free, have: 0, fails: 0, n: stage * 2 + free, log: [] } }; const way = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], k = way.indexOf(region); q.story.unlockedRegions = way.slice(0, k + 1); ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant'].slice(0, k).forEach((b) => { q.story.bosses[b] = 'wanderer'; }); a.character.level = 1 + stage + k * 6; a.enterHub(); }, [+opt('etappe', '0'), +opt('frei', '0'), region]); await ready(); await wait(1);
  if (only.includes('rede')) {
    await p.evaluate(async () => { const { openTalk } = await import('/src/sim/world/talk.ts'), s = window.__app.session, me = s.world.actor(s.localId); (me.setup.story ??= []).push('talk_veyra_start'); openTalk(s.world, s.localId, 'veyra'); });
    for (let k = 1; k < 5; k++) { await wait(4); if (!(await p.locator('.dlg-talk').count())) break; await shot(`rede-${k}`); await p.locator('.dlg-talk .talk-row').first().click(); }
  }
  const want = opt('auftrag', ''); await p.evaluate(() => window.__app.emit('panel', 'portal')); await wait(1.5);
  const cards = await p.locator('.rm-quest').count(); assert.ok(cards >= 1, 'Aufträge stehen zur Wahl'); if (only.includes('portal')) { await shot('portal-1'); if (cards > 1) { await p.locator('.rm-quest').nth(1).click(); await wait(0.5); await shot('portal-2'); } }
  if (want === 'zurueck') { await p.locator('.rm-quest').filter({ hasText: 'Verlorenen Wälder' }).first().click(); await wait(0.5); await shot('rueckweg'); } else if (want) await p.locator(`[data-fk="q-${want}"]`).click(); const id = await p.locator('.rm-quest[aria-checked=true]').first().getAttribute('data-fk');
  if (only.includes('lauf') || only.includes('ergebnis')) {
    await p.locator('[data-fk="go"]').click(); await p.waitForFunction(() => window.__app.session?.state.run.phase === 'active', null, { timeout: 180_000 }); await ready(); assert.equal(await p.evaluate(() => 'q-' + window.__app.session.state.run.quest.id), id, 'der gewählte Auftrag bricht auf'); await wait(2); if (only.includes('lauf')) await shot('lauf-1');
    const kind = await p.evaluate(() => window.__app.session.state.run.quest.kind), moment = async () => { console.log('Moment', JSON.stringify(await play('moment'))); await wait(1.2); await shot('moment'); }; if (only.includes('lauf') && ['salvage', 'escort'].includes(kind)) await moment();
    console.log('erster Teil', JSON.stringify(await play('half'))); await wait(1.5); if (only.includes('lauf')) { await shot('lauf-2'); await p.evaluate(() => window.__app.emit('panel', 'map')); await wait(2.5); await shot('karte'); await shut(); }
    if (only.includes('lauf') && kind === 'hold') await moment();
    const end = await play('done'); console.log('erfüllt', JSON.stringify(end)); assert.ok(end.complete, 'Auftrag erfüllt'); await wait(1.5); if (only.includes('lauf')) await shot('lauf-3');
    await p.evaluate(() => window.__app.session.world.endRun(true)); await p.waitForFunction(() => window.__app.screen === 'result', null, { timeout: 60_000 }); await wait(5); await p.keyboard.press('Shift'); await wait(0.5); await shot('ergebnis-1'); await p.evaluate(() => { const b = document.querySelector('.result-body'); b.scrollTop = b.scrollHeight; }); await wait(0.4); await shot('ergebnis-2'); console.log('Kapitel', JSON.stringify(await p.evaluate(() => window.__app.profile.story.chapters)));
  }
} catch (e) { console.error('✗', e.message.slice(0, 600)); await shot('fehler'); code = 1; }
console.log('Fehler:', JSON.stringify(errors.slice(0, 5))); await browser.close(); await server.close(); process.exit(code || (errors.length ? 1 : 0));
