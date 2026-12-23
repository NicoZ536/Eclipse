/**
 * Stationen der Zuflucht von Anfang bis Ende: kaufen und anlegen, wiegen und verkaufen, lernen, lesen, entzünden, tauschen, Begleiter wählen, rasten, nachschlagen, Karte lesen, Ziel wählen und aufbrechen.
 * Dazu in jedem Reiter: alles mit Pfeiltasten erreichbar, nichts unter Rändern oder Aussparung, Öffnen ohne Ruckler.
 * node e2e/stationen.mjs [pc|hoch|quer]      ohne Angabe alle drei nebeneinander
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { audit } from '../src/ui/dev/menu/audit.mjs';
const only = process.argv[2], kill = setTimeout(() => { console.error('✗ zu lange'); process.exit(1); }, 420_000); kill.unref();
/** Breite, Höhe, sicherer Bereich links, rechts, oben, unten */ const SIZES = { pc: [1440, 900], hoch: [393, 852, 0, 0, 59, 34], quer: [852, 393, 59, 59, 0, 21] };
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const TABS = { market: ['buy', 'sell'], archive: ['teach', 'records', 'story', 'syn', 'beasts'], sanctuary: ['altar', 'barter'], training: ['mates', 'heroes', 'yard'], portal: ['map'] };

async function run(size) {
  const [width, height, ...inset] = SIZES[size], touch = size !== 'pc', ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch }), p = await ctx.newPage(), errors = [], ok = (t) => console.log(`✓ ${size}: ${t}`); p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(8000);
  try {
    await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
    await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 });
    await p.evaluate(async () => {
      const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), { LORE } = await import('/src/data/lore.ts').catch(() => ({})), a = window.__app, rng = new Rng(11), c = a.createCharacter('Torvald', 'guardian'), q = a.profile; a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; });
      c.level = 17; for (const k in q.resources) q.resources[k] = 9000; Object.assign(q.hub.buildings, { archive: 2, sanctuary: 2, market: 2, training: 1 }); q.story.unlockedRegions = ['woods', 'valtheris']; q.story.bosses = { hollow_stag: 'veteran' }; if (LORE) q.story.lore = Object.values(LORE).flat().slice(0, 5).map((x) => x.id);
      const mk = (o) => ({ ...generateItem(rng, { itemLevel: 12, classId: 'guardian', ...o }), isNew: false }); for (const s of ['weapon', 'helm', 'chest', 'gloves', 'boots', 'legs', 'offhand', 'amulet']) c.equipment[s] = mk({ slot: s, rarity: 'epic', itemLevel: 17 }); c.equipment.ring1 = mk({ slot: 'ring', rarity: 'epic', itemLevel: 17 }); c.equipment.ring2 = mk({ slot: 'ring', rarity: 'epic', itemLevel: 17 });
      c.inventory = Array.from({ length: 36 }, (_, i) => mk({ rarity: ['common', 'uncommon', 'rare'][i % 3], itemLevel: 4 + (i % 6) })); a.enterHub();
    });
    await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.evaluate((s) => { ['l', 'r', 't', 'b'].forEach((k, i) => document.documentElement.style.setProperty(`--s${k}`, `${s[i] ?? 0}px`)); }, inset); await p.waitForTimeout(600);
    const S = () => p.evaluate(() => { const a = window.__app, c = a.character; return { gold: a.profile.resources.gold, essence: a.profile.resources.essence, bag: c.inventory.length, skills: c.unlockedAbilities.length, blood: a.profile.hub.sanctuary.sa_blood ?? 0, mate: a.settings.companion, worn: Object.values(c.equipment).map((i) => i?.uid).join() }; });
    const hit = async (sel, i = 0) => { const l = p.locator(sel).nth(i); await l.waitFor({ timeout: 5000 }); await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); await p.waitForTimeout(380); }, shut = async () => { for (let i = 0; i < 8 && (await p.locator('.window,.ask').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(140); } }, open = async (n) => { await shut(); await p.evaluate((x) => window.__app.emit('panel', x), n); await p.waitForTimeout(420); }, tab = (t) => hit(`[data-fk="tab-${t}"]`);

    // Offene Ziele zahlen ihre Belohnung bei der nächsten Handlung aus und verfälschten sonst die Beträge
    await p.evaluate(async () => { const m = await import('/src/meta/actions.ts'), a = window.__app; for (const x of [m.buyMarketItem(3), m.markSeen([]), m.refreshMarket(), m.sell([a.character.inventory[1].uid])]) a.act(x); }); await p.waitForTimeout(300);
    // ---- Händler
    await open('market'); let a = await S(); await hit('[data-fk="ware1"]'); await hit('[data-fk="act"]'); let b = await S(); assert.equal(b.bag, a.bag + 1, 'gekauft'); assert.ok(b.gold < a.gold); await p.waitForTimeout(500); await hit('[data-fk="wear"]'); assert.notEqual((await S()).worn, b.worn, 'gleich angelegt');
    if (touch && (await p.locator('.st-close:visible').count())) await hit('.st-close'); a = await S(); await hit('[data-fk="refresh"]'); assert.ok((await S()).gold < a.gold, 'neue Ware'); await tab('sell'); a = await S(); await hit('.stall-cells .cell', 0); assert.match(await p.locator('.scale').getAttribute('aria-label'), /^1 Gegenst/); await hit('[data-fk="q-common"]'); await hit('[data-fk="act"]'); await p.waitForTimeout(300); await hit('.ask .btn', 1); b = await S(); assert.ok(b.bag < a.bag - 5 && b.gold > a.gold, 'verkauft'); ok('Händler: kaufen, anlegen, erneuern, wiegen, verkaufen');
    // ---- Archiv
    await open('archive'); a = await S(); await hit('.lib-book.ripe'); await hit('[data-fk="act"]'); assert.equal((await S()).skills, a.skills + 1, 'erlernt'); await tab('beasts'); await hit('.lib-beast.boss.unknown'); assert.match(await p.locator('.st-sheet').innerText(), /unbekannt/i); await hit('.lib-beast:not(.unknown)', 1); assert.ok((await p.locator('.st-sheet .st-portrait').count()) && !/unbekannt/i.test(await p.locator('.st-sheet').innerText()), 'Steckbrief mit Bild'); await tab('syn'); await hit('.lib-recipe', 2); await tab('story'); assert.equal(await p.locator('.lib-chapter').count(), 5); ok('Archiv: erlernen, Bestiarium, Synergien, Geschichte');
    // ---- Heiligtum
    await open('sanctuary'); a = await S(); await hit('[data-fk="sa_blood"] .rose-sign'); await hit('[data-fk="act"]'); b = await S(); assert.equal(b.blood, a.blood + 1, 'entzündet'); assert.equal(await p.locator('[data-pane="sa_blood"] .on').count(), b.blood, 'die Scheibe füllt sich'); await tab('barter'); a = await S(); await hit('[data-fk="jump0.5"]'); await hit('[data-fk="act"]'); b = await S(); assert.ok(b.gold < a.gold && b.essence > a.essence, 'getauscht'); ok('Heiligtum: entzünden, tauschen');
    // ---- Trainingsplatz
    await open('training'); await hit('[data-fk="c_healer"]'); await hit('[data-fk="act"]'); await p.waitForTimeout(500); assert.equal((await S()).mate, 'c_healer'); assert.ok(await p.locator('.yard-mate.own[data-fk="c_healer"]').count(), 'steht als Begleiterin da'); await tab('heroes'); await hit('.yard-hero'); await tab('yard'); await hit('.yard-arms .bl-chip', 0); assert.ok((await p.locator('.yard-lesson').count()) >= 6); ok('Trainingsplatz: Begleiter, Wanderer, Lektionen');
    // ---- Rast und Wegweiser
    await open('pause'); if (touch) { await tab('book'); assert.ok(await p.locator('.rest-supplies').isVisible()); await tab('camp'); } await hit('[data-fk="rest-guide"]'); assert.ok(await p.locator('.window.guide').count()); await hit('[data-fk="page-defence"]'); await hit('[data-fk="turn"]'); assert.equal(await p.locator('[data-fk="page-elements"]').getAttribute('aria-selected'), 'true', 'weiterblättern'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); assert.ok(await p.locator('.window.rest').count(), 'zurück zur Rast'); await hit('[data-fk="rest-go"]'); assert.equal(await p.locator('.window').count(), 0, 'Weiter schließt'); ok('Rast und Wegweiser');

    // ---- Karte: Zettel klappen weg, die Legende geht auf und zu
    await open('map'); const key = () => p.locator('.map-signs').isVisible(), was = await key(); assert.equal(was, !touch, 'Legende: am Rechner offen, auf dem Telefon zu'); await hit('.map-legend'); assert.equal(await key(), !was); await hit('.map-legend'); assert.match(await p.locator('.map-order').innerText(), /\S/); { const f = (await p.evaluate(audit)).filter((x) => touch || !/^Tippfläche/.test(x)); assert.deepEqual(f, [], 'Karte'); } ok('Karte: Auftrag und Legende');
    // ---- Portal: Gebiete auf der Karte wählen, Verschlossenes erklärt sich, Schwierigkeit
    await open('portal'); const at = () => p.locator('.rm-spot[aria-pressed="true"]').getAttribute('data-pick'), paper = () => p.locator('.st-sheet').innerText(); assert.equal(await p.locator('.rm-spot').count(), 5, 'fünf Gebiete'); assert.equal(await at(), 'valtheris', 'das nächste Ziel ist vorgewählt'); assert.match(await p.locator('.rm-shards').innerText(), /1 von 4/);
    await hit('[data-fk="rg-woods"] .rm-tag'); assert.equal(await at(), 'woods'); assert.match(await paper(), /Mondholz/); if (touch && !(await p.evaluate(() => innerWidth > innerHeight))) { await hit('.sheet-bar .next'); assert.equal(await at(), 'valtheris', 'weiterblättern'); } await p.evaluate(() => document.querySelector('[data-fk="rg-citadel"]').click()); await p.waitForTimeout(300); assert.match(await paper(), /Besiege zuerst/); await hit('[data-fk="ahead"]'); assert.equal(await at(), 'valtheris'); ok('Portal: Gebiete wählen, Verschlossenes, zurück zum Ziel');

    // ---- Jeder Reiter: Maße und Erreichbarkeit
    const bad = []; for (const [n, list] of Object.entries(TABS)) for (const t of touch ? [...list, 'works'] : list) {
      await open(n); if (await p.locator(`[data-fk="tab-${t}"]`).count()) await tab(t); const f = (await p.evaluate(audit)).filter((x) => touch || !/^Tippfläche/.test(x)); if (f.length) bad.push(`${n}/${t}: ${f.slice(0, 4).join(' · ')}`);
      if (size === 'pc') { const miss = await p.evaluate(() => {
        const SEL = 'button:not(:disabled),input:not(:disabled),[tabindex="0"]', scope = document.querySelector('.layer-panel .veil'), all = () => [...scope.querySelectorAll(SEL)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), first = all()[0], seen = new Set([first]), todo = [first], boxes = [...scope.querySelectorAll('.scroll')];
        while (todo.length) { const e = todo.pop(); for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { if (e.matches('input') && /Left|Right/.test(code)) continue; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); let last = ''; for (let k = 0; k < 40; k++) { e.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true })); const to = document.activeElement, pos = boxes.map((b) => b.scrollTop).join(); if (to !== e) { if (!seen.has(to)) { seen.add(to); todo.push(to); } break; } if (pos === last) break; last = pos; } } } return all().filter((e) => !seen.has(e)).map((e) => (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 40)); }); if (miss.length) bad.push(`${n}/${t} nicht erreichbar: ${miss.join(', ')}`); }
    }
    assert.deepEqual(bad, []); ok('jeder Reiter: Ränder, Tippflächen und Pfeiltasten in Ordnung');
    // ---- Öffnen: Mittel aus mehreren Malen, Aufbau samt Satz. Großzügig bemessen, denn Prüfrechner sind langsam.
    const ms = {}; for (const n of Object.keys(TABS)) { const l = []; for (let i = 0; i < 5; i++) { await shut(); l.push(await p.evaluate(async (x) => { const t = performance.now(); window.__app.emit('panel', x); await 0; await 0; document.body.offsetHeight; return performance.now() - t; }, n)); } ms[n] = +l.sort((x, y) => x - y)[2].toFixed(1); } console.log(`   ${size}: Öffnen in ms ${JSON.stringify(ms)}`); for (const [n, v] of Object.entries(ms)) assert.ok(v < 160, `${n} öffnet in ${v} ms`);
    // ---- Aufbruch
    await p.waitForFunction(() => !window.__app.loader.busy, null, { timeout: 60_000 }); await open('portal'); await hit('[data-fk="go"]'); await p.waitForFunction(() => window.__app.session?.state.run.regionId === 'valtheris', null, { timeout: 60_000 }); ok('Portal: aufbrechen');
    assert.deepEqual(errors, []); return 0;
  } catch (e) { console.error(`✗ ${size}:`, e.message, errors); return 1; } finally { await ctx.close(); }
}
const codes = await Promise.all(Object.keys(SIZES).filter((s) => !only || s === only).map(run)); await browser.close(); await server.close(); process.exit(Math.max(...codes));
