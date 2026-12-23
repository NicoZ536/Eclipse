/**
 * Bilderbogen aller Spielfenster: Gepäck, Charakter, Stationen, Karte, Pause in den drei Abnahmegrößen, mit gut gefülltem Spielstand und echten Gegenständen.
 *   node src/ui/dev/panels.mjs <zielordner> [auswahl|alle] [hoch,quer,pc]     auswahl: Namen mit Komma, `*` am Ende erlaubt (bag*,smithy)
 * Umgebung: KAPITEL=1 zeigt die Welt mit eingeschalteten Kapiteln und zwei getroffenen Zwischengegnern · ITEMS=200 Stücke im Gepäck (sonst 60) · CLS=shade Klasse · DPR=2 · KONTRAST=1 · RUHE=1 weniger Bewegung · GROSS=1.3 Schrift · PRUEFEN=1 misst Tippflächen, Schrift, Überstand · MESSEN=1 nennt die Zeit zum Öffnen des Gepäcks und zum Wählen eines Stücks
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { audit } from './menu/audit.mjs';

const [dir, want = 'alle', sizes = 'hoch,quer,pc'] = process.argv.slice(2); if (!dir) { console.error('Aufruf: node src/ui/dev/panels.mjs <zielordner> [auswahl] [größen]'); process.exit(2); } mkdirSync(dir, { recursive: true });
/** Breite, Höhe, sicherer Bereich links/rechts/oben/unten */
const SIZES = { hoch: [393, 660, 0, 0, 0, 0], ganz: [393, 852, 0, 0, 59, 34], quer: [852, 393, 59, 59, 0, 21], klein: [375, 553, 0, 0, 0, 0], flach: [667, 320, 0, 0, 0, 0], pc: [1440, 900], lap: [1280, 720], tab: [820, 1180] };
const env = process.env, open = (n, arg) => (p) => p.evaluate(([a, b]) => { const u = window.__app; u.emit('panel', a); if (b) window.__tab = b; }, [n, arg]);
const tap = async (p, sel, i = 0) => { const l = p.locator(sel); const n = await l.count(); if (!n) throw new Error('fehlt: ' + sel); await l.nth(Math.min(i, n - 1)).click({ timeout: 4000 }); await p.waitForTimeout(420); };
const tab = (panel, id) => async (p) => { await open(panel)(p); await p.waitForTimeout(250); await tap(p, `[data-fk="tab-${id}"]`); };
const then = (a, ...sel) => async (p) => { await a(p); await p.waitForTimeout(300); for (const s of sel) await tap(p, ...[s].flat()); };
/** Jagdbrett mit vier geholten Gliedern, einer laufenden Jagd und einem Auftrag */
const board = async (p) => { await p.evaluate(() => { const s = window.__app.profile.story; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown']; for (const f of ['talk_guest_lodge', 'talk_guest_mill', 'talk_guest_bath', 'talk_guest_archive', 'hunt_cap_houndmaster', 'hunt_cap_banner', 'hunt_cap_shield', 'hunt_cap_powder', 'job_gather_bertil']) s.flags[f] = 1; s.board = { hunt: 'cap_drummer', job: 'dry_maera' }; }); await open('board')(p); };
const STATES = {
  board, 'board-leer': then(board, ['.hb-bill', 9]), 'board-auftraege': then(board, '[data-fk="tab-jobs"]'),
  bag: open('inventory'), 'bag-alles': then(open('inventory'), '[data-fk="wear-best"]'), 'bag-angelegt': then(open('inventory'), '[data-fk="wear-best"]', '.ask .btn.primary'), 'bag-stueck': then(open('inventory'), ['.bag-scroll .cell.it', 4]), 'bag-platz': then(open('inventory'), '.doll [data-fk="slot-weapon"]'), 'bag-sammeln': then(open('inventory'), '[data-fk="multi-on"]', ['.bag-scroll .cell.it', 9], ['.bag-scroll .cell.it', 11]),
  smithy: then(open('smithy'), ['.fo-cells .cell', 1]), 'smithy-werte': then(open('smithy'), '[data-fk="grip"]'), 'smithy-schlag': then(open('smithy'), '[data-fk="act"]'), 'smithy-umschmieden': then(tab('smithy', 'rework'), ['.fo-cells .cell', 0]), 'smithy-neu': then(tab('smithy', 'rework'), '[data-fk="act"]'), 'smithy-herstellen': tab('smithy', 'craft'), 'smithy-fertig': then(tab('smithy', 'craft'), '[data-fk="act"]'), 'smithy-zerlegen': then(tab('smithy', 'scrap'), '[data-fk="q-uncommon"]', ['.fo-cells .cell', 6]), 'smithy-ausbau': tab('smithy', 'works'),
  hero: tab('character', 'stats'), 'hero-faehigkeiten': tab('character', 'abilities'), 'hero-talente': tab('character', 'talents'), 'hero-talent': then(tab('character', 'talents'), ['.talent', 1]), 'hero-ziele': tab('character', 'goals'),
  market: open('market'), 'market-ware': then(open('market'), ['.stall-good', 1]), 'market-verkaufen': tab('market', 'sell'), 'market-waage': then(tab('market', 'sell'), ['.stall-bag .cell:not(.locked)', 3], ['.stall-bag .cell:not(.locked)', 6], ['.stall-bag .cell:not(.locked)', 7]), portal: open('portal'), archive: open('archive'), 'archive-lehre': then(open('archive'), ['.lib-book.shut', 0]), 'archive-bestie': then(tab('archive', 'beasts'), ['.lib-beast:not(.unknown)', 6]), 'archive-mitte': then(tab('archive', 'beasts'), ['.lib-beast.mid', 0]), 'archive-mitte-fremd': then(tab('archive', 'beasts'), ['.lib-beast.mid.unknown', 0]), 'archive-boss': then(tab('archive', 'beasts'), ['.lib-beast.boss', 0]), 'archive-blatt': then(tab('archive', 'records'), ['.lib-leaf', 1]), 'archive-rezept': then(tab('archive', 'syn'), ['.lib-recipe', 2]), 'archive-schriften': tab('archive', 'records'), 'archive-geschichte': tab('archive', 'story'), 'archive-synergien': tab('archive', 'syn'), 'archive-bestien': tab('archive', 'beasts'),
  sanctuary: open('sanctuary'), 'sanctuary-licht': async (p) => { await p.evaluate(() => { const s = window.__app.profile.hub.sanctuary; Object.assign(s, { sa_blood: 3, sa_might: 1, sa_flow: 3, sa_coin: 2, sa_memory: 1, sa_flask: 1, vow_stone: 1 }); }); await then(open('sanctuary'), '[data-fk="sa_stone"]')(p); }, 'sanctuary-eid': then(open('sanctuary'), '[data-fk="vow_blood"]'), 'sanctuary-tausch': tab('sanctuary', 'barter'), training: open('training'), 'training-renn': then(open('training'), '[data-fk="c_hunter"]'), 'training-wanderer': tab('training', 'heroes'), 'training-held': then(tab('training', 'heroes'), ['.yard-hero', 0]), 'training-uebung': tab('training', 'yard'), 'training-ausbau': async (p) => { await open('training')(p); await p.waitForTimeout(250); if (await p.locator('[data-fk="tab-works"]').count()) await tap(p, '[data-fk="tab-works"]'); }, map: open('map'), pause: open('pause'), 'pause-tagebuch': async (p) => { await open('pause')(p); await p.waitForTimeout(250); if (await p.locator('[data-fk="tab-book"]').count()) await tap(p, '[data-fk="tab-book"]'); }, settings: open('settings'), guide: then(open('guide'), '[data-fk="page-journey"]'), 'guide-abwehr': then(open('guide'), '[data-fk="page-defence"]'), 'guide-elemente': then(open('guide'), '[data-fk="page-elements"]'), 'guide-steuerung': then(open('guide'), '[data-fk="page-controls"]'), 'guide-vorraete': then(open('guide'), '[data-fk="page-supplies"]'),
};
const names = Object.keys(STATES).filter((k) => want === 'alle' || want.split(',').some((w) => (w.endsWith('*') ? k.startsWith(w.slice(0, -1)) : k === w)));
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'kapitel', enforce: 'pre', transform: (code, id) => (env.KAPITEL && id.endsWith('/src/data/pace.ts') ? code.replace('CHAPTERS_LIVE = false', 'CHAPTERS_LIVE = true') : null) }, { name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
/** Ein Gerät mit gefülltem Spielstand in der Zuflucht */
async function device(touch) {
  const ctx = await browser.newContext({ viewport: touch ? { width: 393, height: 660 } : { width: 1440, height: 900 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: +(env.DPR ?? (touch ? 2 : 1)) }), p = await ctx.newPage(); p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.location().url.includes('/api/')) p.errors.push(m.text()); });
  await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const real = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (window.__echt) real.apply(this, a); }; } });
  await p.goto(url); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120_000 });
  await p.evaluate(() => { const r = window.__app.render, f = r.still; if (f) r.still = (...a) => { window.__echt = (window.__echt ?? 0) + 1; return f.apply(r, a).finally(() => { window.__echt--; }); }; }); // nur für das Standbild des Helden wird wirklich gezeichnet
  await p.evaluate(async ([n, cls, calm, contrast, scale]) => {
    const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, rng = new Rng(11);
    a.updateSettings((s) => { s.quality = 'low'; s.reducedMotion = !!calm; s.highContrast = !!contrast; if (scale) s.uiScale = scale; s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); const c = a.createCharacter({ guardian: 'Torvald', shade: 'Nyx', arcanist: 'Elowen', soulcaller: 'Morwen' }[cls], cls), q = a.profile;
    c.level = 17; c.xp = 900; c.stats = { kills: 1412, bosses: 9, runs: 31, victories: 22, deaths: 7 }; c.playTime = 61300; c.attributePoints = 6; c.talentPoints = 5;
    Object.assign(q.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 214, valtherite: 96, tidepearl: 41, emberglass: 12, voidcore: 3 }); Object.assign(q.hub.buildings, { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 1, portal: 2 });
    q.story.unlockedRegions = ['woods', 'valtheris', 'sanctum']; q.story.unlockedDifficulties = ['wanderer', 'veteran']; q.story.bosses = { hollow_stag: 'veteran', fallen_guardian: 'wanderer' }; Object.assign(q.story.flags, { met_raven_hunter: 1, beat_raven_hunter: 1, met_wall_captain: 1 });
    const mk = (o, x = {}) => ({ ...generateItem(rng, { itemLevel: 15, classId: cls, ...o }), isNew: false, ...x });
    for (const [k, slot, rarity, itemLevel, upgrade] of [['weapon', 'weapon', 'epic', 14, 3], ['offhand', 'offhand', 'rare', 12, 1], ['helm', 'helm', 'uncommon', 10, 0], ['chest', 'chest', 'rare', 13, 2], ['gloves', 'gloves', 'common', 8, 0], ['legs', 'legs', 'rare', 11, 0], ['boots', 'boots', 'uncommon', 9, 0], ['amulet', 'amulet', 'legendary', 13, 1], ['ring1', 'ring', 'rare', 12, 0]]) c.equipment[k] = mk({ slot, rarity, itemLevel }, { upgrade });
    const R = ['common', 'common', 'uncommon', 'uncommon', 'uncommon', 'rare', 'rare', 'epic', 'epic', 'legendary']; c.inventory = Array.from({ length: n }, (_, i) => mk({ rarity: i === 8 ? 'mythic' : R[(i * 7) % R.length], itemLevel: 8 + (i * 5) % 11 + (i === 8 ? 8 : 0), ...(i % 17 === 16 ? { set: 'last_oath' } : {}) }, { isNew: i > n - 7, locked: i % 13 === 5, upgrade: i % 9 === 4 ? 2 : 0 }));
    const { Specs, Talents, Classes } = await import('/src/sim/registry.ts'); void Specs; const own = Talents.all().filter((t) => t.classId === cls && t.row < 2); own.slice(0, 7).forEach((t) => { c.talents[t.id] = Math.min(t.maxRank, 2); });
    const all = Classes.get(cls); c.unlockedAbilities = [...new Set([...c.unlockedAbilities, ...all.abilities.slice(0, 6).map((x) => x.id)])];
    try { const m = await import('/src/data/lore.ts'); q.story.lore = Object.values(m).flat().filter((x) => x?.id).slice(0, 9).map((x) => x.id); } catch { /* Aufzeichnungen liegen woanders */ }
    a.enterHub();
  }, [+(env.ITEMS ?? 60), env.CLS ?? 'guardian', env.RUHE, env.KONTRAST, +(env.GROSS ?? 0)]);
  await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.waitForTimeout(600); return p;
}
const devices = {}; /** Das andere Gerät ist fertig und soll dem nächsten nicht die Rechenzeit nehmen */ const only = async (k) => { for (const d of Object.keys(devices)) if (d !== String(k)) { await devices[d].context().close(); delete devices[d]; } };
for (const sz of sizes.split(',')) {
  const [width, height, ...inset] = SIZES[sz], touch = !['pc', 'lap'].includes(sz), p = (await only(touch), (devices[touch] ??= await device(touch))); await p.setViewportSize({ width, height }); await p.evaluate((s) => { ['l', 'r', 't', 'b'].forEach((k, i) => document.documentElement.style.setProperty(`--s${k}`, `${s[i] ?? 0}px`)); }, inset); await p.waitForTimeout(500);
  if (env.MESSEN) console.log(`${sz} Gepäck, Millisekunden im Mittel:`, await p.evaluate(async () => {
    const a = window.__app, frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r))), mid = (l) => +l.sort((x, y) => x - y)[l.length >> 1].toFixed(1), out = { öffnen: [], 'wählen: Aufbau': [], 'wählen: Satz': [], 'rollen, je Bild': [] };
    const shut = async () => { for (let k = 0; k < 6 && document.querySelector('.bag-scroll'); k++) { [...document.querySelectorAll('.window button')].find((b) => b.getAttribute('aria-label') === 'Schließen')?.click(); await new Promise((r) => setTimeout(r, 400)); } };
    for (let i = 0; i < 9; i++) {
      await shut(); let t = performance.now(); a.emit('panel', 'inventory'); while (!document.querySelector('.bag-scroll .cell.it') && performance.now() - t < 5000) await new Promise((r) => setTimeout(r)); document.body.offsetHeight; out.öffnen.push(performance.now() - t); await frame(); await frame();
      const c = document.querySelectorAll('.bag-scroll .cell.it')[3 + i]; t = performance.now(); c.click(); out['wählen: Aufbau'].push(performance.now() - t); t = performance.now(); document.body.offsetHeight; out['wählen: Satz'].push(performance.now() - t);
      await new Promise((r) => setTimeout(r, 700)); const box = document.querySelector('.bag-scroll'); for (let k = 0; k < 12; k++) { t = performance.now(); box.scrollTop += 90; await frame(); out['rollen, je Bild'].push(performance.now() - t); }
    } await shut(); return Object.entries(out).map(([k, l]) => `${k} ${mid(l)}`).join(', '); }));
  for (const name of names) {
    const t0 = Date.now(); try {
      await STATES[name](p); await p.mouse.move(2, 2).catch(() => {}); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${name}-${sz}.png` });
      if (env.PRUEFEN) { const f = await p.evaluate(audit); if (f.length) { bad++; console.log(`${name} ${sz}\n   ${f.slice(0, 14).join('\n   ')}`); } }
    } catch (e) { bad++; console.log(name, sz, 'GESCHEITERT', String(e.message).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `${dir}/${name}-${sz}-fehler.png` }).catch(() => {}); }
    if (p.errors.length) { bad++; console.log(name, sz, 'FEHLER', p.errors.splice(0).slice(0, 3).join(' | ')); }
    for (let i = 0; i < 8 && (await p.locator('.window,.ask').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(120); } console.log(`${name}-${sz} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
