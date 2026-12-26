/**
 * Wie verständlich sind die Menüs? Öffnet jedes Fenster mit echten Tipps (quer) oder Tasten (pc) auf frischem, mittlerem und weitem Spielstand,
 * fotografiert es und zählt, was gleichzeitig zu sehen ist: Bedienelemente, Zahlen, Fachwörter, Wörter, Reiter, Tipps bis zur Haupthandlung.
 * node e2e/einfach.mjs <ordner> [quer,pc] [frisch,mittel,weit] [fenster,…]      schreibt <ordner>/zahlen-<größe>-<stand>.json und Bilder
 * Endet mit Fehler, wenn die Beschriftung einer Taste über ihren Rand ragt.
 * node e2e/einfach.mjs --tabelle <ordner> [ordner danach]                            Zahlen als Tabelle, auf Wunsch vorher → nachher
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from './browser.mjs';
import { createServer } from 'vite';
const args = process.argv.slice(2), STANDS = ['frisch', 'mittel', 'weit'];
/** Breite, Höhe, sicherer Bereich links, rechts, oben, unten */ const SIZES = { quer: [852, 393, 59, 59, 0, 21], pc: [1440, 900] };
const ALL = Object.keys(SIZES).flatMap((s) => STANDS.map((t) => [s, t]));
if (args[0] === '--tabelle') {
  const load = (dir) => Object.fromEntries(ALL.map(([s, t]) => [`${s}-${t}`, `${dir}/zahlen-${s}-${t}.json`]).filter(([, f]) => existsSync(f)).map(([k, f]) => [k, JSON.parse(readFileSync(f, 'utf8'))])), a = load(args[1]), b = args[2] ? load(args[2]) : null;
  const keys = [['knoepfe', 'Bedienelemente'], ['zahlen', 'Zahlen'], ['woerter', 'Wörter'], ['fach', 'Fachwörter'], ['reiter', 'Reiter'], ['tipps', 'Tipps']], val = (x, k) => (!x ? '–' : k === 'fach' ? x.fach.length : x[k] ?? '–');
  for (const k of Object.keys(a)) { console.log(`\n**${k.replace('-', ', ')}**\n\n| Ansicht | ${keys.map(([, n]) => n).join(' | ')} |\n|---|${keys.map(() => '---').join('|')}|`); for (const n of new Set([...Object.keys(a[k]), ...Object.keys(b?.[k] ?? {})])) console.log(`| ${n} | ${keys.map(([f]) => (b ? `${val(a[k][n], f)} → ${val(b[k]?.[n], f)}` : val(a[k][n], f))).join(' | ')} |`); }
  process.exit(0);
}
const dir = args[0], sizes = (args[1] ?? 'quer,pc').split(','), stands = (args[2] ?? STANDS.join()).split(','), only = args[3]?.split(','); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** Spielstand anlegen; läuft in der Seite */
async function stand([kind]) {
  const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), { CAPTAIN_IDS, EXPEDITION_REGIONS } = await import('/src/contracts/ids.ts'), a = window.__app, rng = new Rng(11), c = a.createCharacter('Torvald', 'guardian'), q = a.profile;
  a.updateSettings((s) => { s.quality = 'low'; s.seenHints = ['tip_turn', 'tip_keep']; }); const mk = (o, x = {}) => ({ ...generateItem(rng, { itemLevel: 15, classId: 'guardian', ...o }), isNew: false, ...x }), far = kind === 'weit', worn = (r, lv, up) => { for (const s of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet']) c.equipment[s] = mk({ slot: s, rarity: r, itemLevel: lv }, { upgrade: up }); for (const s of ['ring1', 'ring2']) c.equipment[s] = mk({ slot: 'ring', rarity: r, itemLevel: lv }); };
  const { LORE } = await import('/src/data/lore.ts').catch(() => ({})), lore = LORE ? Object.values(LORE).flat().map((x) => x.id) : [];
  if (kind === 'frisch') { c.level = 2; c.attributePoints = 2; c.talentPoints = 1; Object.assign(q.resources, { gold: 140, essence: 12, moonwood: 6 }); c.inventory = ['common', 'common', 'uncommon', 'common', 'uncommon'].map((rarity) => mk({ rarity, itemLevel: 2 })); return a.enterHub(); }
  c.level = far ? 30 : 14; c.attributePoints = 4; c.talentPoints = 3; c.stats = { kills: 1412, bosses: 9, runs: 31, victories: 22, deaths: 7 }; c.playTime = far ? 108000 : 36000; worn(far ? 'legendary' : 'rare', far ? 29 : 13, far ? 7 : 2);
  const R = far ? ['uncommon', 'rare', 'rare', 'epic', 'epic', 'legendary'] : ['common', 'uncommon', 'uncommon', 'rare', 'rare', 'epic']; c.inventory = Array.from({ length: far ? 60 : 24 }, (_, i) => mk({ rarity: R[(i * 5) % 6], itemLevel: (far ? 22 : 8) + (i * 5) % 8 }, { locked: i % 13 === 5 }));
  Object.assign(q.resources, far ? { gold: 48200, essence: 3900, shards: 260, moonwood: 640, valtherite: 410, tidepearl: 280, emberglass: 190, voidcore: 60, seaamber: 46 } : { gold: 1850, essence: 210, shards: 14, moonwood: 74, valtherite: 26, tidepearl: 4 });
  for (const b of Object.keys(q.hub.buildings)) q.hub.buildings[b] = far ? 2 : 1; if (far) q.hub.buildings.smithy = 3; Object.assign(q.hub.sanctuary, far ? { sa_blood: 4, sa_might: 4, sa_stone: 3, sa_flow: 3, sa_coin: 2, vow_stone: 1 } : { sa_blood: 1, sa_might: 1 });
  q.story.unlockedRegions = far ? EXPEDITION_REGIONS.filter((r) => r !== 'morningland') : ['woods', 'valtheris', 'sanctum']; q.story.unlockedDifficulties = far ? ['wanderer', 'veteran', 'nightmare'] : ['wanderer', 'veteran']; q.story.lore = lore.slice(0, far ? 24 : 6);
  q.story.bosses = far ? { hollow_stag: 'veteran', fallen_guardian: 'veteran', drowned_oracle: 'wanderer', ash_tyrant: 'wanderer', eclipse_heart: 'wanderer', frost_nurse: 'wanderer', light_keeper: 'wanderer' } : { hollow_stag: 'veteran', fallen_guardian: 'wanderer' };
  if (far) { for (const f of ['talk_guest_lodge', 'talk_guest_mill', 'talk_guest_bath', 'talk_guest_archive', 'talk_guest_belfry', 'talk_guest_kiln', 'boss_fleet_captain', 'boat_1', 'job_gather_bertil', ...CAPTAIN_IDS.slice(0, 5).map((x) => 'hunt_' + x)]) q.story.flags[f] = 1; }
  const { Talents, Classes } = await import('/src/sim/registry.ts'); Talents.all().filter((t) => t.classId === 'guardian' && t.row < 2).slice(0, far ? 9 : 4).forEach((t) => { c.talents[t.id] = Math.min(t.maxRank, 2); }); c.unlockedAbilities = [...new Set([...c.unlockedAbilities, ...Classes.get('guardian').abilities.slice(0, far ? 8 : 5).map((x) => x.id)])]; a.enterHub();
}
/** Zählt, was wirklich im Bild steht; läuft in der Seite. Die Liste der Fachwörter gilt für vorher und nachher gleich. */
function count() {
  const FACH = ['Prägung', 'Zähigkeit', 'Umschmied', 'umgeschmiedet', 'Kerbe', 'Schmiedestufe', 'Rohling', 'Tiegel', 'Haltung', 'Synergie', 'Seelenlicht', 'Lichter', 'Gelübde', 'Rang', 'Essenz', 'Eclipse-Splitter', 'Abklingzeit', 'Eigenschaft', 'Auslage', 'Lehren', 'Schriften', 'Bestien', 'Bestiarium', 'Wanderer', 'Veteran', 'Albtraum', 'Kettenglied', 'Hauptleute', 'Rohstoff', 'Set', 'Legendäre Wirkung', 'Spezialgegenst', 'Ultimativ', 'Attribut', 'Gegenstandslevel', 'Etappe', 'Altarfeuer', 'Verstärken', 'Umbestellen', 'Zerlegen', 'Kritisch', 'Umkreis', 'Haltungsschaden', 'Tempo', 'Expedition', 'Talent'];
  const layer = ['.layer-ask', '.layer-modal', '.layer-panel', '.layer-screen'].map((s) => document.querySelector(s)).find((l) => l && [...l.children].some((x) => !x.hidden && x.getBoundingClientRect().width > 60)) ?? document.querySelector('#ui');
  const clip = (e) => { let r = e.getBoundingClientRect(), b = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(innerWidth, r.right), b: Math.min(innerHeight, r.bottom) }; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.visibility === 'hidden' || +s.opacity === 0) return 0; if (s.overflowY === 'visible' && s.overflowX === 'visible') continue; const k = q.getBoundingClientRect(); if (!k.width || s.display === 'contents') continue; b = { l: Math.max(b.l, k.left), t: Math.max(b.t, k.top), r: Math.min(b.r, k.right), b: Math.min(b.b, k.bottom) }; } return r.width && r.height ? (Math.max(0, b.r - b.l) * Math.max(0, b.b - b.t)) / (r.width * r.height) : 0; };
  const seen = (e) => getComputedStyle(e).visibility !== 'hidden' && clip(e) > 0.5, btns = [...layer.querySelectorAll('button,input,select,textarea,[role=button]')].filter(seen), texts = [], walk = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) { const e = t.parentElement; if (!t.textContent.trim() || !e || e.closest('.sr,svg,style')) continue; if (seen(e)) texts.push(t.textContent.trim()); }
  const text = texts.join(' ').replace(/\s+/g, ' '), main = btns.filter((b) => b.matches('.btn.primary,.btn.danger')).map((b) => ({ text: b.innerText.replace(/\s+/g, ' '), frei: !b.disabled && b.getAttribute('aria-disabled') !== 'true', zu: b.dataset.need !== undefined }));
  /** Tasten, deren Beschriftung über den eigenen Rand ragt; Orte und Talente tragen ihre Schrift absichtlich daneben */
  const eng = btns.filter((b) => !b.matches('.rm-spot,.talent')).filter((b) => {
    const box = b.getBoundingClientRect(), text = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    for (let t = text.nextNode(); t; t = text.nextNode()) {
      if (!t.textContent.trim() || t.parentElement.closest('.sr')) continue;
      const range = document.createRange(); range.selectNodeContents(t); const r = range.getBoundingClientRect();
      if (r.width && (r.left < box.left - 1 || r.right > box.right + 1)) return true;
    }
    return false;
  }).map((b) => b.innerText.replace(/\s+/g, ' ').slice(0, 40));
  return { knoepfe: btns.length, eng, zahlen: (text.match(/\d[\d.,]*/g) ?? []).length, woerter: (text.match(/[A-Za-zÄÖÜäöüß]{2,}/g) ?? []).length, fach: FACH.filter((w) => new RegExp(`(^|[^a-zäöüß])${w}`, w === 'Set' || w === 'Rang' ? '' : 'i').test(text)), reiter: btns.filter((b) => b.matches('[role=tab]')).length, haupt: main, text: text.slice(0, 1600) };
}
let tight = 0;
async function run(size, kind) {
  const [width, height, ...inset] = SIZES[size], touch = size !== 'pc', ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), p = await ctx.newPage(), out = {}; p.setDefaultTimeout(6000); p.on('pageerror', (e) => console.error(`${size} ${kind}: ${e.message}`));
  await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(url, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await p.evaluate(stand, [kind]);
  await p.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.evaluate((s) => { ['l', 'r', 't', 'b'].forEach((k, i) => document.documentElement.style.setProperty(`--s${k}`, `${s[i] ?? 0}px`)); }, inset); await p.addStyleTag({ content: '.toasts{visibility:hidden}canvas:not(.window canvas){visibility:hidden}' }); /* Die Welt bleibt schwarz: Gemessen werden nur Fenster, und der Prüfrechner zeichnet ohne Grafikkarte */ await p.evaluate(() => { const r = window.__app.render; if (r.frame) r.frame = () => {}; });
  const tap = async (sel, i = 0) => { const l = p.locator(sel).nth(i); if (!(await l.count())) return false; try { if (touch) await l.tap({ timeout: 2500 }); else await l.click({ timeout: 2500 }); } catch { return false; } await p.waitForTimeout(260); return true; }, shut = async () => { for (let i = 0; i < 8 && (await p.locator('.window,.ask,.dialog-veil').count()); i++) { /* Escape schaltete am Telefon auf Tastatur um, dann fehlte der Knopf in der Welt */ if (!touch || !(await tap('.window .window-shut'))) await p.keyboard.press('Escape'); await p.waitForTimeout(130); } };
  /** Zum Gebäude stellen und benutzen, wie ein Spieler es täte; ohne Knopf (zu weit, verdeckt) meldet `nah` false */
  const enter = async (kind_, id) => {
    await shut(); const there = await p.evaluate(async ([k, b]) => {
      const { nearestInteractable } = await import('/src/sim/world/interactables.ts'), s = window.__app.session, w = s.world, list = w.state.interactables, i = list.find((x) => x.kind === k && (!b || x.data.building === b)), me = w.actor(s.localId); if (!i) return false;
      /* Rundum die Stelle suchen, an der das Gebäude näher ist als seine Bewohner */ for (let n = 0; n < 24; n++) for (const far of [0.5, 0.9]) { const an = (i.rot ?? 0) + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.26, f = w.freeSpot(i.x + Math.sin(an) * (i.radius + far), i.z + Math.cos(an) * (i.radius + far), 0.4); if (nearestInteractable(list, f.x, f.z) !== i) continue; me.x = me.px = f.x; me.z = me.pz = f.z; return true; } return false; }, [kind_, id]); await p.waitForTimeout(450);
    if (there) { if (touch) await p.locator('.t-pill.on').first().waitFor({ timeout: 2500 }).catch(() => {}); if (touch) { const b = await p.locator('.t-pill.on').first().boundingBox().catch(() => null); if (b) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(500); } else await p.keyboard.press(await p.evaluate(() => window.__app.settings.keys.interact), { delay: 200 }); await p.waitForTimeout(350); } const cls = '.st-' + (id ?? (kind_ === 'hunt_board' ? 'board' : 'harbor')); if (await p.locator(cls).count()) return true; await shut(); await p.evaluate((x) => window.__app.emit('panel', x), id ?? (kind_ === 'hunt_board' ? 'board' : 'harbor')); await p.waitForTimeout(350); return false;
  };
  const note = async (name, extra = {}) => { await p.waitForTimeout(350); await p.screenshot({ path: `${dir}/${name}-${size}-${kind}.png`, timeout: 30_000 }); out[name] = { ...await p.evaluate(count), ...extra }; }, free = async () => p.evaluate(() => [...document.querySelectorAll('.layer-panel .btn.primary,.layer-panel .btn.danger')].some((b) => b.getClientRects().length && !b.disabled));
  /** Tipps vom offenen Fenster bis zur ersten möglichen Haupthandlung, sie selbst mitgezählt; null = hier geht gerade nichts */
  const taps = async (picks) => { if (await free()) return 1; if (await p.locator('.st-home').count()) { /* Startseite: der empfohlenen Karte folgen, sonst der ersten */ if (!(await tap('.st-choice.best')) && !(await tap('.st-choice'))) return null; const n = await taps(picks); return n && n + 1; } for (const s of picks) for (let i = 0; i < 3; i++) { if (!(await tap(s, i))) break; if (await free()) return 2; } return null; }, want = (n) => !only || only.some((o) => n.startsWith(o)), HOUSES = [['building', 'smithy'], ['building', 'market'], ['building', 'training'], ['building', 'archive'], ['building', 'sanctuary'], ['building', 'portal'], ['hunt_board'], ['harbor']];
  for (const [k, id] of HOUSES) {
    const n = id ?? (k === 'hunt_board' ? 'board' : 'harbor'); if (!want(n) || (!id && kind !== 'weit')) continue; const near = await enter(k, id); await note(n, { echt: near }); out[n].tipps = await taps(['.layer-panel [data-pick]:not(.blank):not(.sold)', '.fo-cells .cell']); await note(n + '-gewaehlt');
    const PICKS = ['.layer-panel [data-pick]:not(.blank)', '.fo-cells .cell', '.stall-cells .cell'], home = async () => { for (let i = 0; i < 3 && !(await p.locator('.st-home').count()); i++) if (!(await tap('[data-fk="home"]'))) return false; return true; }, cards = await home();
    const list = await p.evaluate((c) => [...document.querySelectorAll(c ? '.layer-panel .st-choice' : '.layer-panel [role=tab]')].map((e) => e.dataset.fk), cards); for (const t of cards ? list : list.slice(1)) { if (cards && !(await home())) break; if (!(await tap(`[data-fk="${t}"]`))) continue; const m = `${n}-${t.replace('tab-', '')}`; await note(m); out[m].tipps = await taps(PICKS); }
  }
  for (const [n, id] of [['inventory', 'inventory'], ['character', 'character'], ['map', 'map'], ['friends', 'friends'], ['pause', 'menu']]) {
    if (!want(n)) continue; await shut(); if (!(await tap(`.hud-btn[data-id="${id}"]`)) || !(await p.locator('.window').count())) { await p.evaluate((x) => window.__app.emit('panel', x), n); await p.waitForTimeout(300); } await note(n); out[n].tipps = await taps(n === 'inventory' ? ['.bag-scroll .cell.it'] : []); if (n === 'inventory') await note('inventory-gewaehlt');
    if (n === 'character') for (const t of (await p.evaluate(() => [...document.querySelectorAll('.layer-panel [role=tab]')].map((e) => e.dataset.fk))).slice(1)) if (await tap(`[data-fk="${t}"]`)) { const m = `character-${t.replace('tab-', '')}`; await note(m); out[m].tipps = await taps(['.talent']); }
    if (n === 'pause') { await p.evaluate(() => window.__app.emit('panel', 'settings')); await note('settings'); }
  }
  writeFileSync(`${dir}/zahlen-${size}-${kind}.json`, JSON.stringify(out, null, 1)); await ctx.close(); for (const [k, v] of Object.entries(out)) if (v.eng?.length) { tight++; console.error(`✗ ${size} ${kind} ${k}: Beschriftung zu breit: ${v.eng.join(' · ')}`); }
  console.log(`✓ ${size} ${kind}: ${Object.keys(out).length} Ansichten, ohne Weltknopf geöffnet: ${Object.entries(out).filter(([, v]) => v.echt === false).map(([k]) => k).join(', ') || 'keine'}`);
}
const todo = ALL.filter(([s, t]) => sizes.includes(s) && stands.includes(t)); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let j = todo.shift(); j; j = todo.shift()) await run(...j).catch((e) => { bad++; console.error(`✗ ${j.join(' ')}: ${e.message.split('\n')[0]}`); }); })); await browser.close(); await server.close(); process.exit(bad || tight ? 1 : 0);
