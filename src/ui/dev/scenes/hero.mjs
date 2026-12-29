import { char, play } from './util.mjs';
/** Echte, gewürfelte Gegenstände in allen Seltenheiten, mit Sets, Legendären und Mythischem. */
const outfit = (page, count = 46) => page.evaluate(async (n) => {
  const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, c = a.character, rng = new Rng(77), R = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const mk = (o) => { const i = generateItem(rng, { itemLevel: c.level + rng.int(-2, 3), classId: c.classId, ...o }); i.isNew = false; return i; };
  const worn = (o, up = 0, locked = false) => Object.assign(mk(o), { upgrade: up, locked });
  const set = { guardian: 'last_oath', shade: 'moonless_hunt', arcanist: 'ash_voices', soulcaller: 'ash_voices' }[c.classId], relic = { guardian: 'lg_fallen_king' }[c.classId];
  c.equipment = { weapon: worn({ slot: 'weapon', rarity: 'epic' }, 3, true), chest: worn({ slot: 'chest', set }, 2), helm: worn({ slot: 'helm', set }), gloves: worn({ slot: 'gloves', rarity: 'rare' }, 1), boots: worn({ slot: 'boots', rarity: 'uncommon' }), ring1: worn({ slot: 'ring', rarity: 'rare' }), ring2: worn({ slot: 'ring', rarity: 'uncommon' }), amulet: worn(relic ? { slot: 'amulet', legendary: relic } : { slot: 'amulet', rarity: 'legendary' }) };
  c.inventory = Array.from({ length: n }, (_, i) => { const it = mk({ rarity: R[[0, 1, 2, 1, 3, 2, 1, 0, 2, 4, 1, 3, 2, 0, 1, 2, 5, 1, 2, 3][i % 20]] }); it.isNew = i > n - 7; it.locked = i % 9 === 4; it.upgrade = i % 6 === 2 ? 1 + (i % 4) : 0; return it; });
  c.inventory[3] = Object.assign(mk({ slot: 'gloves', set }), { isNew: true }); const other = generateItem(rng, { itemLevel: 8, classId: c.classId === 'arcanist' ? 'shade' : 'arcanist', slot: 'weapon', rarity: 'epic' }); c.inventory[7] = other;
  Object.assign(a.profile.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 214, valtherite: 96, tidepearl: 0, emberglass: 0, voidcore: 0 }); c.attributePoints = 5; c.talentPoints = 4;
  const { GOALS } = await import('/src/data/goals.ts'); for (const g of GOALS) if (g.progress(a.profile, c) >= g.target) a.profile.story.goals.push(g.id);
}, count);
/** Sichere Ränder eines iPhones mit Dynamic Island: quer 59/59/21, hochkant 59/34. Kleine Telefone haben keine. */
const notch = (page) => page.evaluate(() => { const land = innerWidth > innerHeight; if (Math.max(innerWidth, innerHeight) < 800 || Math.min(innerWidth, innerHeight) > 480) return; for (const [k, v] of Object.entries(land ? { '--sl': 59, '--sr': 59, '--sb': 21 } : { '--st': 59, '--sb': 34 })) document.documentElement.style.setProperty(k, v + 'px'); });
const open = async (page, panel = 'inventory', cls, lvl = 12, region = 'hub') => { await play(page, region, cls, lvl); await outfit(page); await page.evaluate((x) => window.__app.emit('panel', x), panel); await page.locator('.window').first().waitFor({ timeout: 30000 }); /* Fenster laden beim ersten Mal nach */ await page.waitForTimeout(150); };
/** In den Wäldern mit Funden im Bündel; `keep` lässt die Meldungen stehen. */
const run = async (page, keep = false) => {
  await play(page, 'woods', 'guardian', 12); await outfit(page, 24); await page.waitForTimeout(600); await page.evaluate(async () => {
    const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, s = a.session, rng = new Rng(5), l = s.state.run.loot[s.localId]; a.character.inventory.forEach((i) => { i.isNew = false; });
    const mk = (o) => generateItem(rng, { itemLevel: 14, classId: 'guardian', ...o }), all = [mk({ slot: 'offhand', rarity: 'rare' }), mk({ slot: 'weapon', weapon: 'hammer', rarity: 'epic' }), mk({ slot: 'legs', rarity: 'rare' }), mk({ slot: 'ring', rarity: 'epic' }), mk({ slot: 'helm', rarity: 'common' }), mk({ slot: 'boots', rarity: 'epic' }), mk({ slot: 'gloves', legendary: 'lg_ember_oath' })];
    for (const item of all) { l.items.push(item); a.emit('sim', { type: 'pickup', playerId: s.localId, kind: 'item', item, amount: 1, x: 0, z: 0 }); } for (const resource of ['gold', 'essence', 'moonwood']) a.emit('sim', { type: 'pickup', playerId: s.localId, kind: 'resource', resource, amount: 12, x: 0, z: 0 });
  }); await page.waitForTimeout(keep ? 250 : 500);
};
const best = async (p) => { await pick(p, '.bag-grid .cell.q-legendary'); await p.waitForTimeout(150); if (await p.locator('[data-fk="grip"][aria-expanded="false"]').count()) await p.locator('[data-fk="grip"]').click(); await p.waitForTimeout(300); };
const pick = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);

/** Verteilt Punkte über die echte Aktion in den ersten Baum (Reihe für Reihe) und ein paar in den zweiten. */
const learn = (page, points = 14) => page.evaluate(async (n) => {
  const { learnTalent } = await import('/src/meta/actions.ts'), { Talents, Specs } = await import('/src/sim/registry.ts'), a = window.__app, c = a.character; c.talentPoints = n + 4;
  const specs = Specs.all().filter((s) => s.classId === c.classId), of = (i) => Talents.all().filter((t) => t.spec === specs[i].id).sort((x, y) => x.row - y.row || x.col - y.col);
  for (const [i, until] of [[0, 8], [1, 4]]) for (const t of of(i)) while (c.talentPoints > until && a.act(learnTalent(t.id)).ok);
}, points);
const openHero = async (page, tab, cls = 'guardian', lvl = 20) => { await play(page, 'hub', cls, lvl); await outfit(page); if (tab === 'talents') await learn(page); await page.evaluate(() => window.__app.emit('panel', 'character')); await page.waitForTimeout(100); await pick(page, `[data-fk="tab-${tab}"]`); await page.waitForTimeout(100); };
const CLASSES = ['guardian', 'shade', 'arcanist', 'soulcaller'];
/** Je Klasse und Baum eine Ansicht: talGuardian1 … talSoulcaller3; auf dem PC stehen alle drei nebeneinander. */
const trees = Object.fromEntries(CLASSES.flatMap((c) => [0, 1, 2].map((i) => [`tal${c[0].toUpperCase()}${c.slice(1)}${i + 1}`, async (p) => { await openHero(p, 'talents', c); await pick(p, `[data-fk="spec-${i}"]`); }])));
const kits = Object.fromEntries(CLASSES.map((c) => [`ab${c[0].toUpperCase()}${c.slice(1)}`, async (p) => { await openHero(p, 'abilities', c); }]));
const chests = Object.fromEntries(CLASSES.map((c) => [`inv${c[0].toUpperCase()}${c.slice(1)}`, async (p) => { await open(p, 'inventory', c, 18); await pick(p, '.bag-grid .cell'); }]));

const need = (ok, text) => { if (!ok) throw new Error('Prüfung: ' + text); console.log('   ok ', text); };
const bagSize = (p) => p.evaluate(() => window.__app.character.inventory.length);
const SCENES = {
  /** Prüft Abläufe statt Aussehen: Doppeltipp auf Zerlegen und Verkaufen, gehaltenes Enter, schnelle Attributpunkte, Pfeil gegen Zahlen */
  heroFlow: async (p, s) => {
    await open(p); const press = async (sel, n = 1, gap = 110) => { const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; for (let i = 0; i < n; i++) { if (s.touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(gap); } };
    const plain = (skip = 0) => p.evaluate((k) => { const c = window.__app.character, l = [...document.querySelectorAll('.bag-scroll .bag-grid .cell')].filter((e) => { const i = c.inventory.find((x) => 'bag' + x.uid === e.dataset.fk); return i && !i.locked && ['common', 'uncommon'].includes(i.rarity) && !i.setId && i.upgrade < 4 && !e.querySelector('.c-better'); }); /* Seltenes und Stärkeres fragt nach */ l[k].scrollIntoView({ block: 'center' }); return `[data-fk="${l[k].dataset.fk}"]`; }, skip);
    for (const act of ['act-salvage', 'act-sell']) { await press(await plain(), 1, 600); const n = await bagSize(p); await press(`[data-fk="${act}"]`, 3, 250); await p.waitForTimeout(500); if ((await bagSize(p)) !== n - 1) console.log('    ', n, await bagSize(p), 'Rückfrage:', await p.locator('.ask').allInnerTexts()); need((await bagSize(p)) === n - 1, `Dreifachtipp auf ${act} trifft genau einen Gegenstand`); need(!(await p.locator('.bag-grid .cell.sel').count()), 'danach ist nichts vorgewählt'); }
    if (!s.touch) { await p.locator(await plain()).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(450); const n = await bagSize(p); await p.locator('[data-fk="act-salvage"]').focus(); await p.keyboard.down('Enter'); for (let i = 0; i < 12; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(40); } await p.keyboard.up('Enter'); need((await bagSize(p)) === n - 1, 'gehaltenes Enter zerlegt einen Gegenstand'); need(await p.evaluate(() => document.activeElement?.matches('.bag-grid .cell')), 'Fokus steht auf der nächsten Zelle'); }
    const wrong = await p.evaluate(async () => { const { compareItem } = await import('/src/meta/actions.ts'), a = window.__app, c = a.character; return c.inventory.filter((i) => { const e = document.querySelector(`[data-fk="bag${i.uid}"]`), v = compareItem(a.profile, c, i); return e?.querySelector('.c-better:not(.odd)') && v?.current && v.damage + v.toughness <= 0; }).length; }); need(!wrong, 'kein Pfeil widerspricht den Vergleichszahlen');
    await p.evaluate(() => { window.__app.character.attributePoints = 5; window.__app.emit('panel', 'character'); }); await p.waitForTimeout(500); await pick(p, '[data-fk="tab-stats"]'); await p.waitForTimeout(500); const own = () => p.evaluate(() => window.__app.character.attributes.dexterity), d = await own(); await press('[data-fk="dexterity+"]', 4, 90); need((await own()) === d + 4, 'vier schnelle Tipps ergeben vier Punkte');
  },
  /** Meldung über offenem Inventar */
  invToast: async (p) => { await play(p, 'hub'); await p.evaluate(() => { window.__app.emit('panel', 'inventory'); window.__app.emit('toast', { text: 'Eidbrecher des Winters angelegt', tone: 'good' }); }); await p.waitForTimeout(300); },
  ...trees, ...kits, ...chests,
  heroFigures: async (p) => { await p.evaluate(async () => {
    const { heroFigure } = await import('/src/ui/panels/hero/figure.ts'), { Classes } = await import('/src/sim/registry.ts');
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#1d1928;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:6px';
    for (const c of Classes.all()) for (const w of c.weapons) { const f = heroFigure(c.id, w.type, c.color); f.style.cssText = 'display:block;min-height:0'; box.append(f); } document.querySelector('#ui').append(box);
  }); },
  inv: async (p) => { await open(p); },
  /** Unterwegs: Funde der Reise, bester Fund vorgewählt, anlegen, Figur und Werte danach */
  invFinds: async (p) => { await run(p); await p.evaluate(() => document.querySelector('.hud-btn[data-id="inventory"]').click()); await p.waitForTimeout(900); },
  invFindsFull: async (p) => { await run(p); await p.evaluate(() => document.querySelector('.hud-btn[data-id="inventory"]').click()); await p.waitForTimeout(700); await pick(p, '[data-fk="grip"]'); await p.waitForTimeout(200); },
  invFindsGrid: async (p) => { await run(p); await p.evaluate(() => window.__app.emit('panel', 'inventory')); await p.waitForTimeout(500); },
  /** Bodenmodelle der Nebenhände und des Beinschutzes rund um den Helden (WORLD=1) */
  lootGround: async (p) => {
    await play(p, 'woods', 'guardian', 12); await p.waitForTimeout(600); await p.evaluate(async () => {
      const { generateItem, ITEM_BASES } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, s = a.session, w = s.world, me = w.actor(s.localId), rng = new Rng(3), ids = ['o_shield_2', 'o_horn_2', 'o_vials_2', 'o_cloak_2', 'o_tome_2', 'o_ward_2', 'o_lantern_2', 'o_charm_2', 'a_legs_heavy_2', 'a_boots_heavy_2'], R = ['uncommon', 'rare', 'epic'];
      ids.forEach((id, i) => { const b = ITEM_BASES.find((x) => x.id === id), item = { ...generateItem(rng, { itemLevel: 12, classId: b.classId ?? 'guardian', slot: b.slot, rarity: R[i % 3] }), baseId: id }; w.spawnPickup({ kind: 'item', item, amount: 1, ownerId: s.localId, x: me.x - 3.6 + (i % 5) * 1.8, z: me.z - 1.6 + Math.floor(i / 5) * 3.4 }); });
      const real = w.step.bind(w); w.step = (...q) => { for (const x of w.state.pickups) x.t = -0.5; return real(...q); }; // liegen lassen, nicht einsaugen
    }); await p.waitForTimeout(9000);
  },
  invFeed: async (p) => { await run(p, true); },
  /** Prüft den ganzen Weg mit echten Tipps: Meldung im Spiel, Doppeltipp auf Funde, Anlegen, Werte der Spielfigur, Blättern, Schließen, Ziehen */
  invWear: async (p, s) => {
    await run(p, true); const st = () => p.evaluate(() => { const a = window.__app, l = a.session.state.run.loot[a.session.localId]; return { claimed: l.claimed?.length ?? 0, items: l.items.length, worn: Object.values(a.character.equipment).map((i) => i.uid), bag: a.character.inventory.length, power: a.session.state.actors.find((x) => x.id === a.session.localId).setup.stats.power }; });
    const tap = async (sel, n = 1, gap = 120) => { const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; for (let i = 0; i < n; i++) { if (s.touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(gap); } };
    // Beide Tipps zugleich abschicken: Der langsame Prüfrechner braucht je Tipp sonst länger, als ein Doppeltipp dauern darf
    const both = async (sel) => { const b = await p.locator(sel).first().boundingBox(), at = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; if (!s.touch) return p.mouse.dblclick(at.x, at.y); const c = await p.context().newCDPSession(p), send = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints }); await Promise.all([send('touchStart', [at]), send('touchEnd', []), send('touchStart', [at]), send('touchEnd', [])]); };
    await p.waitForTimeout(500); need(await p.locator('.fd.tap').count(), 'besserer Fund steht als Knopf in der Meldung'); await p.evaluate(() => window.__app.emit('panel', 'inventory')); await p.waitForTimeout(600); const a = await st();
    const cell = await p.evaluate(() => { const e = [...document.querySelectorAll('.run-finds .cell')].find((x) => x.querySelector('.c-better') && !x.classList.contains('off')); return `[data-fk="${e.dataset.fk}"]`; }); await both(cell); await p.waitForTimeout(1500); const b = await st();
    need(b.claimed === a.claimed + 1 && b.worn.includes(cell.slice(13, -2)), 'Doppeltipp auf einen Fund legt ihn an'); need(b.items === a.items, 'er bleibt in der Beute vermerkt'); need(b.bag >= a.bag, 'das alte Stück liegt im Gepäck');
    const next = await p.evaluate(() => { const e = [...document.querySelectorAll('.run-finds .cell')].find((x) => !x.classList.contains('off')); return `[data-fk="${e.dataset.fk}"]`; }); await tap(next); await p.waitForTimeout(700);
    if (s.touch && s.height > s.width) { const g = await p.evaluate((q) => { const c = document.querySelector(q).getBoundingClientRect(), d = document.querySelector('.inv-detail').getBoundingClientRect(); return { cell: c.bottom, sheet: d.top, h: d.height / innerHeight }; }, next); need(g.cell <= g.sheet, `gewählte Zelle liegt über dem Blatt (${Math.round(g.cell)} vor ${Math.round(g.sheet)}, Blatt ${Math.round(g.h * 100)} %)`); await tap('.sheet-bar .next'); await p.waitForTimeout(300); need(!(await p.locator(next + '.sel').count()), 'Pfeil blättert zum nächsten Stück'); await tap('.inv-detail .sheet-close'); await p.waitForTimeout(300); need(!(await p.locator('.inv-detail.open').count()), 'X schließt das Blatt'); }
  },
  invItem: async (p) => { await open(p); await pick(p, '.bag-grid .cell:nth-child(2)'); },
  /** Prägungen: das erste Mythische oder Legendäre ganz aufgezogen, zu seinem Abschnitt und zum Vergleich gerollt */
  invTraits: async (p) => { await open(p); await best(p); await p.evaluate(() => document.querySelector('.inv-detail .item-traits').scrollIntoView({ block: 'start' })); },
  invTraitsCmp: async (p) => { await open(p); /* nicht jeder Fund unterscheidet sich in den Prägungen vom Getragenen: das erste Stück, das es tut */ for (let i = 1; i < 30 && !(await p.locator('.inv-detail .cmp-traits').count()); i++) { await pick(p, `.bag-grid .cell:nth-child(${i})`); await p.waitForTimeout(150); } await p.evaluate(() => document.querySelector('.inv-detail .cmp-traits').scrollIntoView({ block: 'end' })); },
  invHead: async (p) => { await open(p); await pick(p, '.bag-grid .cell:nth-child(4)'); },
  invRing: async (p) => { await open(p); await pick(p, '[data-fk="slot-ring2"]'); await pick(p, '.bag-grid .cell'); },
  invVacant: async (p) => { await open(p); await pick(p, '[data-fk="slot-legs"]'); },
  invFilter: async (p) => { await open(p); await pick(p, '[data-fk="filter"]'); await pick(p, '[data-fk="gem-rare"]'); },
  invMulti: async (p) => { await open(p); await pick(p, '[data-fk="multi-on"]'); await pick(p, '.quick [data-fk="gem-rare"]'); },
  invAsk: async (p) => { await open(p); await pick(p, '[data-fk="multi-on"]'); await pick(p, '.quick [data-fk="gem-epic"]'); await pick(p, '[data-fk="multi-salvage"]'); },
  invTip: async (p, s) => { await open(p); if (s.touch) return; await p.locator('.bag-grid .cell').nth(3).hover(); },
  invEmpty: async (p) => { await char(p, 'arcanist', 1); await p.evaluate(() => window.__app.enterHub()); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 }); await p.waitForTimeout(500); await p.evaluate(() => window.__app.emit('panel', 'inventory')); },
  invRun: async (p) => { await open(p, 'map', 'soulcaller', 8, 'woods'); await p.evaluate(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, r = new Rng(5), l = a.session.state.run.loot[a.session.localId]; for (let i = 0; i < 5; i++) l.items.push(generateItem(r, { itemLevel: 9, classId: 'soulcaller', luck: 2 })); a.emit('panel', 'inventory'); }); await pick(p, '.run-finds .cell:nth-child(2)'); },
  heroStats: async (p) => { await openHero(p, 'goals'); await pick(p, '[data-fk="tab-stats"]'); await pick(p, '[data-fk="strength+"]'); },
  heroAbilities: async (p) => { await openHero(p, 'abilities'); },
  heroAbilityPick: async (p) => { await openHero(p, 'abilities', 'arcanist'); await pick(p, '[data-fk="slot-1"]'); },
  heroAbilityOpen: async (p) => { await openHero(p, 'abilities', 'arcanist', 4); await pick(p, '[data-fk="ab-void_rift"]'); },
  heroWeapon: async (p) => { await openHero(p, 'abilities', 'shade'); await pick(p, '[data-fk="slot-weapon"]'); },
  heroTalents: async (p) => { await openHero(p, 'talents'); },
  heroTalentOpen: async (p) => { await openHero(p, 'talents'); await pick(p, '[data-fk="t-g_bw_standard"]'); },
  heroTalentNotch: async (p) => { await openHero(p, 'talents', 'soulcaller'); await pick(p, '[data-fk="t-c_rufer_choir"]'); },
  heroGoals: async (p) => { await openHero(p, 'goals'); },
};
/** Alle Heldenszenen laufen mit echten Rändern; SCALE=1.3 stellt die Anzeigegröße um. */
export default Object.fromEntries(Object.entries(SCENES).map(([k, f]) => [k, async (p, s) => { await notch(p); if (process.env.SCALE) await p.evaluate((x) => window.__app.updateSettings((v) => { v.uiScale = x; }), +process.env.SCALE); await f(p, s); }]));
