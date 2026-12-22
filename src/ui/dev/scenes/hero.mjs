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
/** Echte Ränder eines iPhones mit Dynamic Island simulieren. */
const notch = (page) => page.evaluate(() => { for (const [k, v] of Object.entries({ '--sl': '47px', '--sr': '47px', '--sb': '21px' })) document.documentElement.style.setProperty(k, v); });
const open = async (page, panel = 'inventory', cls, lvl = 12, region = 'hub') => { await play(page, region, cls, lvl); await outfit(page); await page.evaluate((x) => window.__app.emit('panel', x), panel); await page.waitForTimeout(150); };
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

export default {
  /** Meldung über offenem Inventar */
  invToast: async (p) => { await play(p, 'hub'); await p.evaluate(() => { window.__app.emit('panel', 'inventory'); window.__app.emit('toast', { text: 'Eidbrecher des Winters angelegt', tone: 'good' }); }); await p.waitForTimeout(300); },
  ...trees, ...kits, ...chests,
  heroFigures: async (p) => { await p.evaluate(async () => {
    const { heroFigure } = await import('/src/ui/panels/hero/figure.ts'), { Classes } = await import('/src/sim/registry.ts');
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#1d1928;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:6px';
    for (const c of Classes.all()) for (const w of c.weapons) { const f = heroFigure(c.id, w.type, c.color); f.style.cssText = 'display:block;min-height:0'; box.append(f); } document.querySelector('#ui').append(box);
  }); },
  inv: async (p) => { await open(p); },
  invItem: async (p) => { await open(p); await pick(p, '.bag-grid .cell:nth-child(2)'); },
  invNotch: async (p) => { await open(p); await notch(p); await pick(p, '.bag-grid .cell:nth-child(4)'); },
  invRing: async (p) => { await open(p); await pick(p, '[data-fk="slot-ring2"]'); await pick(p, '.bag-grid .cell'); },
  invVacant: async (p) => { await open(p); await pick(p, '[data-fk="slot-legs"]'); },
  invFilter: async (p) => { await open(p); await pick(p, '[data-fk="filter"]'); await pick(p, '[data-fk="gem-rare"]'); },
  invMulti: async (p) => { await open(p); await pick(p, '[data-fk="multi-on"]'); await pick(p, '.quick [data-fk="gem-rare"]'); },
  invAsk: async (p) => { await open(p); await pick(p, '[data-fk="multi-on"]'); await pick(p, '.quick [data-fk="gem-epic"]'); await pick(p, '[data-fk="multi-salvage"]'); },
  invTip: async (p, s) => { await open(p); if (s.touch) return; await p.locator('.bag-grid .cell').nth(3).hover(); },
  invEmpty: async (p) => { await char(p, 'arcanist', 1); await p.evaluate(() => window.__app.enterHub()); await p.waitForTimeout(500); await p.evaluate(() => window.__app.emit('panel', 'inventory')); },
  invRun: async (p) => { await open(p, 'map', 'soulcaller', 8, 'woods'); await p.evaluate(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, r = new Rng(5), l = a.session.state.run.loot[a.session.localId]; for (let i = 0; i < 5; i++) l.items.push(generateItem(r, { itemLevel: 9, classId: 'soulcaller', luck: 2 })); a.emit('panel', 'inventory'); }); await pick(p, '.run-finds .cell:nth-child(2)'); },
  heroStats: async (p) => { await openHero(p, 'goals'); await pick(p, '[data-fk="tab-stats"]'); await pick(p, '[data-fk="strength+1"]'); },
  heroAbilities: async (p) => { await openHero(p, 'abilities'); },
  heroAbilityPick: async (p) => { await openHero(p, 'abilities', 'arcanist'); await pick(p, '[data-fk="slot-1"]'); },
  heroAbilityOpen: async (p) => { await openHero(p, 'abilities', 'arcanist', 4); await pick(p, '[data-fk="ab-void_rift"]'); },
  heroWeapon: async (p) => { await openHero(p, 'abilities', 'shade'); await pick(p, '[data-fk="slot-weapon"]'); },
  heroTalents: async (p) => { await openHero(p, 'talents'); },
  heroTalentOpen: async (p) => { await openHero(p, 'talents'); await pick(p, '[data-fk="t-g_bw_standard"]'); },
  heroTalentNotch: async (p) => { await openHero(p, 'talents', 'soulcaller'); await notch(p); await pick(p, '[data-fk="t-c_rufer_choir"]'); },
  heroGoals: async (p) => { await openHero(p, 'goals'); },
};
