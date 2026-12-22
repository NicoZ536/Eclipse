import { char, play } from './util.mjs';
/** Echte, gewürfelte Gegenstände statt der Muster aus util.rich – nötig für Güte, Set und legendäre Texte. */
const outfit = (page, count = 46) => page.evaluate(async (n) => {
  const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, c = a.character, rng = new Rng(77), R = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const mk = (o) => { const i = generateItem(rng, { itemLevel: c.level + rng.int(-2, 3), classId: c.classId, ...o }); i.isNew = false; return i; };
  const worn = (o, up = 0, locked = false) => Object.assign(mk(o), { upgrade: up, locked });
  c.equipment = { weapon: worn({ slot: 'weapon', rarity: 'epic' }, 3, true), chest: worn({ slot: 'chest', set: 'last_oath' }, 2), helm: worn({ slot: 'helm', set: 'last_oath' }), gloves: worn({ slot: 'gloves', rarity: 'rare' }, 1), boots: worn({ slot: 'boots', rarity: 'uncommon' }), ring1: worn({ slot: 'ring', rarity: 'rare' }), ring2: worn({ slot: 'ring', rarity: 'uncommon' }), amulet: worn({ slot: 'amulet', legendary: 'lg_fallen_king' }) };
  c.inventory = Array.from({ length: n }, (_, i) => { const it = mk({ rarity: R[[0, 1, 2, 1, 3, 2, 1, 0, 2, 4, 1, 3, 2, 0, 1, 2, 5, 1, 2, 3][i % 20]] }); it.isNew = i > n - 7; it.locked = i % 9 === 4; it.upgrade = i % 6 === 2 ? 1 + (i % 4) : 0; return it; });
  c.inventory[3] = Object.assign(mk({ slot: 'gloves', set: 'last_oath' }), { isNew: true }); const other = generateItem(rng, { itemLevel: 8, classId: 'arcanist', slot: 'weapon', rarity: 'epic' }); c.inventory[7] = other;
  Object.assign(a.profile.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 214, valtherite: 96, tidepearl: 0, emberglass: 0, voidcore: 0 }); c.attributePoints = 5; c.talentPoints = 4;
  const { GOALS } = await import('/src/data/goals.ts'); for (const g of GOALS) if (g.progress(a.profile, c) >= g.target) a.profile.story.goals.push(g.id);
}, count);
/** Echte Ränder eines iPhones mit Dynamic Island simulieren. */
const notch = (page) => page.evaluate(() => { for (const [k, v] of Object.entries({ '--sl': '47px', '--sr': '47px', '--sb': '21px' })) document.documentElement.style.setProperty(k, v); });
const open = async (page, panel = 'inventory', cls, lvl = 12, region = 'hub') => { await play(page, region, cls, lvl); await outfit(page); await page.evaluate((x) => window.__app.emit('panel', x), panel); await page.waitForTimeout(150); };
const pick = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);

/** 27 Beispieltalente, solange das Kampfpaket keine echten liefert. Kinds und Voraussetzungen decken alle Darstellungen ab. */
const sampleTalents = (page, cls = 'guardian') => page.evaluate(async (classId) => {
  const { Talents, Specs } = await import('/src/sim/registry.ts'); if (Talents.all().some((t) => t.classId === classId)) return;
  const S = [['bastion', 'Bollwerk', 'Schild, Block und Schutz für euch beide.', 'fortify'], ['breaker', 'Zerbrecher', 'Wucht, Taumeln und schwere Hiebe.', 'hammer'], ['oathfire', 'Eidfeuer', 'Brennender Eid, der mit jedem Treffer wächst.', 'fire']];
  const L = [[0, 0, 'passive', 'Harte Schale', 3, 'chest'], [0, 2, 'passive', 'Ruhiger Atem', 3, 'heart'], [1, 1, 'upgrade', 'Schwerer Stoß', 2, 'shield_bash'], [2, 0, 'alternate', 'Splitterwall', 1, 'bulwark'], [2, 2, 'passive', 'Zorn der Mauer', 3, 'enrage'], [3, 1, 'synergy', 'Rücken an Rücken', 2, 'duo'], [4, 0, 'upgrade', 'Lange Wacht', 2, 'unyielding'], [5, 2, 'alternate', 'Erdenruf', 1, 'earthsplitter'], [6, 1, 'keystone', 'Letzte Mauer', 1, 'crown']];
  const need = { 2: [0, 1], 3: [2], 4: [2], 5: [3], 6: [3], 7: [4], 8: [6, 7] };
  for (const [id, name, desc, icon] of S) { Specs.add(id, { id, classId, name, desc, icon }); L.forEach(([row, col, kind, n, maxRank, ic], i) => Talents.add(`${id}_${i}`, { id: `${id}_${i}`, classId, spec: id, name: n, icon: ic, maxRank, row, col, requires: (need[i] ?? []).map((k) => `${id}_${k}`), kind, desc: (r) => `Blocken stärkt deinen nächsten Schlag um ${r * 8} % und schützt nahe Verbündete für 3 s.`, effects: () => [] })); }
  const c = window.__app.character; c.talents = { bastion_0: 3, bastion_1: 1, bastion_2: 2, bastion_3: 1, breaker_0: 2, breaker_1: 1, breaker_2: 1 };
}, cls);
const openHero = async (page, tab, cls = 'guardian', lvl = 12) => { await play(page, 'hub', cls, lvl); await outfit(page); if (tab === 'talents') await sampleTalents(page, cls); await page.evaluate(() => window.__app.emit('panel', 'character')); await page.waitForTimeout(100); await pick(page, `[data-fk="tab-${tab}"]`); await page.waitForTimeout(100); };

export default {
  heroFigures: async (p) => { await p.evaluate(async () => {
    const { heroFigure } = await import('/src/ui/panels/hero/figure.ts'), W = { guardian: ['#6f8fd8', 'sword_shield', 'hammer', 'greatsword'], shade: ['#8a5bd6', 'daggers', 'shortsword', 'shadowblades'], arcanist: ['#4fb3ff', 'staff', 'runefocus', 'crystal'], soulcaller: ['#4fe0b0', 'soulstaff', 'totem', 'cursedbook'] };
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#0b0d1c;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:1fr 1fr;gap:10px';
    for (const [c, [col, ...ws]] of Object.entries(W)) for (const w of ws) { const f = heroFigure(c, w, col); f.style.cssText = 'display:block;min-height:0'; box.append(f); } document.querySelector('#ui').append(box);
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
  heroTalentOpen: async (p) => { await openHero(p, 'talents'); await pick(p, '[data-fk="t-bastion_5"]'); },
  heroTalentNotch: async (p) => { await openHero(p, 'talents'); await notch(p); await pick(p, '[data-fk="t-bastion_6"]'); },
  heroTalentsNone: async (p) => { await openHero(p, 'goals', 'shade'); await pick(p, '[data-fk="tab-talents"]'); },
  heroGoals: async (p) => { await openHero(p, 'goals'); },
};
