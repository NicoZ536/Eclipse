import { play } from './util.mjs';
const press = async (p, sel) => { const l = p.locator(sel).first(); if (await p.evaluate(() => navigator.maxTouchPoints > 0)) await l.tap(); else await l.click(); };
/** Öffnet ein Gebäude in der Zuflucht; `prep` ändert vorher den Spielstand. */
const at = async (p, panel, o = {}) => {
  await play(p, 'hub', o.cls ?? 'guardian', o.lvl ?? 7); if (o.prep) await p.evaluate(o.prep);
  await p.evaluate((x) => window.__app.emit('panel', x), panel); await p.waitForTimeout(150); if (o.tab && await p.locator(`[data-fk="tab-${o.tab}"]`).count()) await press(p, `[data-fk="tab-${o.tab}"]`);
  for (const s of o.click ?? []) { await press(p, s); await p.waitForTimeout(60); }
};
/** Sechs echte Gegenstände statt Musterdaten, damit Wertebereiche stimmen */
const forged = async () => { const a = window.__app, c = a.character, { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), rng = new Rng(77); const mk = (rarity, slot) => generateItem(rng, { itemLevel: 8, classId: c.classId, rarity, slot }); c.equipment = { weapon: mk('epic', 'weapon'), chest: mk('rare', 'chest'), helm: mk('uncommon', 'helm'), ring1: mk('legendary', 'ring'), boots: mk('common', 'boots'), offhand: mk('rare', 'offhand') }; c.equipment.weapon.upgrade = 3; c.inventory = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'rare', 'uncommon', 'common', 'epic', 'rare', 'uncommon'].map((r) => mk(r)); c.inventory[3].locked = true; a.profile.hub.market.items = []; a.profile.hub.market.seed = 5; };
/** Erstmals erreichte Ziele melden sich nacheinander; für das Bild erst abwarten */
const calm = (p) => p.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 15000 });
/** Echte Fundstücke aus src/data/lore: die ersten zehn gefunden, eines fehlt; dazu zwei gesehene Visionen */
const found = async () => { const L = await import('/src/ui/panels/buildings/library.ts'), s = window.__app.profile.story; s.lore = L.loreShelf().slice(0, 10).filter((_, i) => i !== 4).map((x) => x.id); s.flags.vision_prolog = 1; s.flags.vision_stag = 1; };
const wide = () => { const s = window.__app.profile.story; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; s.unlockedDifficulties = ['wanderer', 'veteran', 'nightmare']; s.bosses = { hollow_stag: 'veteran', fallen_guardian: 'wanderer', drowned_oracle: 'wanderer', ash_tyrant: 'wanderer' }; };
export default {
  /** Ablaufprobe: jede Kernhandlung einmal über die Oberfläche; Abweichungen erscheinen als Fehler */
  bFlow: async (p) => {
    const S = () => p.evaluate(() => { const a = window.__app, c = a.character, P = a.profile; return { gold: P.resources.gold, ess: P.resources.essence, bag: c.inventory.length, up: c.equipment.weapon.upgrade, smithy: P.hub.buildings.smithy, blood: P.hub.sanctuary.sa_blood ?? 0, skills: c.unlockedAbilities.length, mate: a.settings.companion, id: c.id, region: a.session?.state.run.regionId, panel: !!document.querySelector('.building') }; }), must = (ok, what) => { if (!ok) throw new Error('Ablauf: ' + what); };
    const open = async (x) => { await p.evaluate((y) => { window.__app.emit('panel', y); }, x); await p.waitForTimeout(120); }, tab = (t) => press(p, `[data-fk="tab-${t}"]`), act = async (sel = '[data-fk="act"]') => { await press(p, sel); await p.waitForTimeout(120); };
    await at(p, 'smithy', { prep: forged, click: ['.bl-cells .cell'] }); await p.evaluate(() => { const r = window.__app.profile.resources; for (const k in r) r[k] = 50000; }); let a = await S(); await act(); let b = await S(); must(b.up === a.up + 1, 'verstärken');
    await tab('craft'); await act(); a = await S(); must(a.bag === b.bag + 1, 'herstellen'); await tab('scrap'); await press(p, '[data-fk="q-uncommon"]'); await act(); b = await S(); must(b.bag < a.bag, 'zerlegen'); const works = '[data-fk="build"]'; if (await p.locator('[data-fk="tab-works"]').count()) await tab('works'); await act(works); a = await S(); must(a.smithy === b.smithy + 1, 'ausbauen');
    await open('market'); await press(p, '[data-fk="ware1"]'); await act(); b = await S(); must(b.bag === a.bag + 1, 'kaufen'); await act('[data-fk="refresh"]'); must((await S()).gold < b.gold, 'neue Ware');
    await open('sanctuary'); a = await S(); await press(p, '[data-fk="sa_blood"]'); await act(); b = await S(); must(b.blood === a.blood + 1, 'Ahnenlicht'); await tab('barter'); await act(); a = await S(); must(a.ess > b.ess && a.gold < b.gold, 'tauschen');
    await open('archive'); await press(p, '[data-fk="teachsp_firebomb"]'); await act(); must((await S()).skills === a.skills + 1, 'erlernen');
    await open('training'); await press(p, '[data-fk="c_healer"]'); await act(); await p.waitForTimeout(500); b = await S(); must(b.mate === 'c_healer' && !b.panel, 'Begleiter');
    await open('portal'); await press(p, '[data-fk="rg-valtheris"]'); await act('[data-fk="go"]'); await p.waitForTimeout(700); must((await S()).region === 'valtheris', 'aufbrechen');
  },
  /** Ablaufprobe: Umschmieden, Verkauf mit Rückfrage, Gelübde ablegen und wechseln, Wanderer wechseln */
  bFlowMore: async (p) => {
    const S = () => p.evaluate(() => { const a = window.__app, c = a.character, w = c.equipment.weapon; return { gold: a.profile.resources.gold, bag: c.inventory.length, locked: c.inventory.filter((i) => i.locked).length, affixes: JSON.stringify(w?.affixes), rerolls: w?.rerolls ?? 0, vows: Object.keys(a.profile.hub.sanctuary).filter((k) => k.startsWith('vow_') && a.profile.hub.sanctuary[k]), name: c.name, screen: a.screen, panel: !!document.querySelector('.building'), ask: !!document.querySelector('.ask') }; });
    const must = (ok, what) => { if (!ok) throw new Error('Ablauf: ' + what); }, open = async (x) => { await p.evaluate((y) => { window.__app.emit('panel', y); }, x); await p.waitForTimeout(120); }, tab = (t) => press(p, `[data-fk="tab-${t}"]`), act = async (sel = '[data-fk="act"]') => { await press(p, sel); await p.waitForTimeout(150); };
    await at(p, 'smithy', { prep: forged, tab: 'rework', click: ['.bl-cells .cell', '[data-fk="afx1"]'] }); await p.evaluate(() => { const a = window.__app, r = a.profile.resources; for (const k in r) r[k] = 50000; a.profile.hub.buildings.sanctuary = 3; }); await tab('rework'); let a = await S(); await act(); let b = await S(); must(b.affixes !== a.affixes && b.rerolls === a.rerolls + 1, 'umschmieden');
    await open('market'); await tab('sell'); await press(p, '[data-fk="q-common"]'); await act(); a = await S(); must(a.bag < b.bag && a.gold > b.gold && !a.ask, 'verkaufen');
    await press(p, '[data-fk="q-legendary"]'); await act(); must((await S()).ask, 'Rückfrage bei Kostbarem'); await press(p, '.ask .btn:not(.danger)'); await p.waitForTimeout(150); b = await S(); must(b.bag === a.bag && !b.ask, 'Rückfrage verneinen'); await act(); await press(p, '.ask .btn.danger'); await p.waitForTimeout(150); b = await S();
    must(b.bag < a.bag && b.gold > a.gold && b.locked === a.locked, 'Kostbares verkaufen, Gesperrtes behalten');
    await open('sanctuary'); await press(p, '[data-fk="vow_blood"]'); await act(); a = await S(); must(a.vows.join() === 'vow_blood', 'Gelübde'); await press(p, '[data-fk="vow_stone"]'); await act(); a = await S(); must(a.vows.join() === 'vow_stone', 'Gelübde wechseln');
    const first = await p.evaluate(() => { const a = window.__app, id = a.character.id; a.createCharacter('Nyx', 'shade'); a.selectCharacter(id); a.enterHub(); return id; }); await p.waitForTimeout(500); await open('training'); await tab('heroes'); b = await S(); must(b.name === 'Torvald', 'Ausgangsheld'); await press(p, `.ar-rows .bl-row:not([data-fk="${first}"])`); await act(); await p.waitForTimeout(700); a = await S(); must(a.name === 'Nyx' && !a.panel, 'Wanderer wechseln: ' + JSON.stringify(a));
  },
  bFresh: (p) => at(p, 'smithy', { lvl: 1, prep: () => { const a = window.__app, p = a.profile; for (const k in p.resources) p.resources[k] = 0; for (const k in p.hub.buildings) p.hub.buildings[k] = 0; p.story.unlockedRegions = ['woods']; p.story.bosses = {}; a.character.inventory = []; }, tab: 'rework', click: ['.bl-cells .cell'] }),
  bFreshBag: (p) => at(p, 'smithy', { prep: () => { window.__app.character.inventory = []; }, tab: 'scrap' }), bFreshLore: (p) => at(p, 'archive', { tab: 'records' }),
  bAsk: (p) => at(p, 'market', { prep: forged, tab: 'sell', click: ['[data-fk="q-legendary"]', '[data-fk="q-mythic"]', '[data-fk="act"]'] }),
  bVow: (p) => at(p, 'sanctuary', { prep: () => { const p = window.__app.profile; p.hub.buildings.sanctuary = 1; p.hub.sanctuary = { vow_blood: 1 }; }, click: ['[data-fk="vow_stone"]'] }),
  /** als Gast im Koop: Host bestimmt Ziel, Begleiter und Wechsel ruhen */
  bGuest: (p) => at(p, 'portal', { prep: () => Object.assign(window.__app.lobby, { status: 'connected', role: 'client' }) }), bGuestMates: (p) => at(p, 'training', { prep: () => Object.assign(window.__app.lobby, { status: 'connected', role: 'client' }), click: ['[data-fk="c_healer"]'] }),
  bPortal: (p) => at(p, 'portal', { click: ['[data-fk="rg-valtheris"]', '[data-fk="df-veteran"]'] }),
  bPortalNew: (p) => at(p, 'portal', { lvl: 1, prep: () => { const s = window.__app.profile.story; s.unlockedRegions = ['woods']; s.unlockedDifficulties = ['wanderer']; s.bosses = {}; }, click: ['[data-fk="rg-citadel"]'] }),
  bPortalAll: (p) => at(p, 'portal', { lvl: 22, prep: wide }),
  bTeach: (p) => at(p, 'archive', { cls: 'arcanist', prep: () => { window.__app.character.level = 3; } }), bRecords: (p) => at(p, 'archive', { prep: found, tab: 'records' }), bStory: (p) => at(p, 'archive', { prep: found, tab: 'story' }),
  bSyn: (p) => at(p, 'archive', { tab: 'syn', click: ['[data-fk="synshadowburn"]'] }), bBeasts: (p) => at(p, 'archive', { tab: 'beasts' }),
  bMates: (p) => at(p, 'training', { click: ['[data-fk="c_hunter"]'] }), bHeroes: (p) => at(p, 'training', { tab: 'heroes' }), bYard: (p) => at(p, 'training', { tab: 'yard' }),
  bVisions: async (p) => { await at(p, 'archive', { prep: found, tab: 'story' }); await p.locator('.ar-visions').evaluate((e) => e.scrollIntoView()); },
  /** Übungsplatz und Lehren je Klasse mit echten Waffenketten */
  bYardShade: (p) => at(p, 'training', { cls: 'shade', tab: 'yard' }), bYardArc: (p) => at(p, 'training', { cls: 'arcanist', tab: 'yard' }), bYardSoul: (p) => at(p, 'training', { cls: 'soulcaller', tab: 'yard' }),
  bTeachG: (p) => at(p, 'archive', { cls: 'guardian', click: ['[data-fk="teachwarding_banner"]'] }), bTeachS: (p) => at(p, 'archive', { cls: 'shade', click: ['[data-fk="teachdance_of_darkness"]'] }), bTeachC: (p) => at(p, 'archive', { cls: 'soulcaller', click: ['[data-fk="teachlament"]'] }),
  bBoss: (p) => at(p, 'archive', { tab: 'beasts', click: ['[data-fk="beastfallen_guardian"]'] }),
  bForge: (p) => at(p, 'smithy', { prep: forged, click: ['.bl-cells .cell'] }),
  bForgeIdle: (p) => at(p, 'smithy', { prep: forged }),
  bRework: (p) => at(p, 'smithy', { prep: forged, tab: 'rework', click: ['.bl-cells .cell', '[data-fk="act"]'] }).then(() => calm(p)),
  bCraft: (p) => at(p, 'smithy', { prep: forged, tab: 'craft' }),
  bMade: (p) => at(p, 'smithy', { prep: forged, tab: 'craft', click: ['[data-fk="act"]'] }).then(() => calm(p)),
  bScrap: (p) => at(p, 'smithy', { prep: forged, tab: 'scrap', click: ['[data-fk="q-rare"]', '[data-fk="q-uncommon"]'] }),
  bWorks: (p) => at(p, 'smithy', { tab: 'works' }),
  bMarket: (p) => at(p, 'market', { prep: forged, click: ['[data-fk="ware0"]'] }),
  bSell: (p) => at(p, 'market', { prep: forged, tab: 'sell', click: ['[data-fk="q-common"]'] }),
  bAltar: (p) => at(p, 'sanctuary', { prep: () => { const p = window.__app.profile; p.hub.buildings.sanctuary = 2; p.hub.sanctuary = { sa_blood: 3, sa_might: 2, sa_stone: 1, sa_flow: 3, vow_blood: 1 }; }, click: ['[data-fk="sa_might"]'] }),
  bBarter: (p) => at(p, 'sanctuary', { tab: 'barter' }),
};
