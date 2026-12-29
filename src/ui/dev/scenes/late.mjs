/** Stationen und Menüs mit allen acht Etappen: `VITE_ETAPPEN=alle node src/ui/dev/shots.mjs ziel lMap,lBoard ip,hoch66,tab,pc`. MORE=1 prüft dazu Tippflächen, abgeschnittene Schrift und Überlagertes. */
import { play, sim, into } from './util.mjs';
const press = async (p, sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); if (await p.evaluate(() => navigator.maxTouchPoints > 0)) await l.tap(); else await l.click(); };
/** Alles erreicht, bis auf `open` = Zahl der offenen Gebiete */
const late = async ({ open = 99, links = 11, picks = null, goods = 1 } = {}) => {
  const a = window.__app, p = a.profile, ids = await import('/src/contracts/ids.ts'), { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), s = p.story, c = a.character, rng = new Rng(41); s.unlockedRegions = ids.EXPEDITION_REGIONS.slice(0, open); s.unlockedDifficulties = [...ids.DIFFICULTY_IDS];
  const all = open > 90; for (const b of [...ids.BOSS_IDS.slice(0, all ? 99 : Math.max(0, open - 1)), ...(all ? [...ids.MINI_BOSS_IDS, ...ids.MIDBOSS_IDS] : [])]) { s.bosses[b] = 'veteran'; s.flags[`boss_${b}`] = 1; }
  ids.CAPTAIN_IDS.slice(0, links).forEach((x, i) => { s.flags[`hunt_${x}`] = 1; s.flags[`links_${i + 1}`] = 1; }); for (const d of ids.DOOR_IDS) if (all) s.flags[`door_${d}`] = 1; for (const f of ['talk_jorid_done', 'door_archive', 'door_lodge', 'talk_guest_lodge', 'isle_holm', 'boat_1']) s.flags[f] = 1; if (all) for (const m of ids.MIDBOSS_IDS) s.flags[`met_${m}`] = 1; if (picks) c.board = picks;
  for (const r of ids.RESOURCE_IDS) p.resources[r] = goods * ({ gold: 128450, essence: 8420, shards: 1312 }[r] ?? 640); for (const b in p.hub.buildings) p.hub.buildings[b] = 3; c.level = 34;
  c.inventory = Array.from({ length: 30 }, (_, i) => generateItem(rng, { itemLevel: 34, classId: c.classId, rarity: ['rare', 'epic', 'legendary', 'mythic'][i % 4], slot: ['weapon', 'chest', 'helm', 'ring', 'boots', 'amulet', 'gloves', 'legs', 'offhand'][i % 9] })); p.hub.market.items = c.inventory.slice(0, 8).map((item, i) => ({ item: { ...item, uid: 'm' + i }, price: 4200 * (i + 1), sold: i === 2 }));
  if (p.story.chapters) for (const r of ids.STORY_REGIONS) p.story.chapters[r] = { stage: 99, free: 0, have: 0, fails: 0, n: 0, log: [] }; a.touch(); a.emit('profile');
};
const at = async (p, panel, { o = {}, tab, click = [], cls, wait = 300 } = {}) => {
  await play(p, 'hub', cls ?? 'guardian', 34); await p.evaluate(`(${late})(${JSON.stringify(o)})`); await p.addStyleTag({ content: '.toasts{visibility:hidden}' }); await p.waitForTimeout(700); await p.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 });
  await p.evaluate((x) => window.__app.emit('panel', x), panel); await p.locator('.window').first().waitFor({ timeout: 30000 }); /* Fenster laden beim ersten Mal nach */ await p.waitForTimeout(400); await into(p, tab ?? (click.some((s) => /dish-/.test(s)) ? 'food' : undefined)); for (const s of click) { await press(p, s); await p.waitForTimeout(250); } await p.waitForTimeout(wait);
};
const region = (id, more = []) => (p) => at(p, 'portal', { click: [`[data-fk="rg-${id}"]`, ...more] });
/** Mitten in einem Gebiet, dann die Karte */
const inside = (id, prep) => async (p) => {
  await play(p, 'hub', 'guardian', 34); await p.evaluate(`(${late})({})`); await p.addStyleTag({ content: '.toasts{visibility:hidden}' }); await p.evaluate((r) => { const go = window.__app.startExpedition(r, 'wanderer'); if (!go.ok) throw new Error(go.message); }, id); await p.waitForFunction((r) => window.__app.session?.state.run.regionId === r && window.__app.screen === 'game' && !window.__app.curtain?.up, id, { timeout: 90000 }); await p.waitForTimeout(900);
  await sim(p, (w) => { for (const r of w.map.rooms) if (!w.state.run.discovered.includes(r.id)) w.state.run.discovered.push(r.id); w.step = () => {}; }); if (prep) await sim(p, prep); await p.waitForTimeout(700); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(3200);
};
const LANDS = ['frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'], cap = (s) => s[0].toUpperCase() + s.slice(1);
export default {
  lMap: (p) => at(p, 'portal'), lMapMid: (p) => at(p, 'portal', { o: { open: 6, links: 4 } }), lMapSix: (p) => at(p, 'portal', { o: { open: 5, links: 0 } }), ...Object.fromEntries(LANDS.map((r) => [`lGo${cap(r)}`, region(r)])),
  lGoDaily: region('skychain', ['[data-fk="asc-day"]']), lGoEarly: region('woods', ['[data-fk="day-early"]']), lShut: (p) => at(p, 'portal', { o: { open: 6, links: 4 }, click: ['[data-fk="rg-lightsands"]'] }), lShutSea: (p) => at(p, 'portal', { o: { open: 6, links: 4 }, click: ['[data-fk="rg-mistsea"]'] }),
  lBeasts: (p) => at(p, 'archive', { tab: 'beasts' }), lBeastEnd: async (p) => { await at(p, 'archive', { tab: 'beasts' }); await p.evaluate(() => { const l = [...document.querySelectorAll('.st-main .scroll,.st-main.scroll')].find((e) => e.scrollHeight > e.clientHeight + 4); if (l) l.scrollTop = 1e6; }); await p.waitForTimeout(500); await press(p, '.st-main [data-pick]:last-of-type'); await p.waitForTimeout(400); },
  lRecords: (p) => at(p, 'archive', { tab: 'records' }), lSkills: (p) => at(p, 'archive'), lStory: (p) => at(p, 'archive', { tab: 'story' }), lAltar: (p) => at(p, 'sanctuary'), lBarter: (p) => at(p, 'sanctuary', { tab: 'barter' }), lMarket: (p) => at(p, 'market'), lSell: (p) => at(p, 'market', { tab: 'sell' }), lForge: (p) => at(p, 'smithy'), lCraft: (p) => at(p, 'smithy', { tab: 'craft' }), lTrain: (p) => at(p, 'training'),
  lHarbor: (p) => at(p, 'harbor'), lHarborMeal: (p) => at(p, 'harbor', { click: ['[data-fk="dish-bread"]', '[data-fk="meal"]'] }), lHarborPoor: (p) => at(p, 'harbor', { o: { goods: 0 }, click: ['[data-fk="boat-1"]'] }), lHarborLater: (p) => at(p, 'harbor', { click: ['[data-fk="boat-2"]'] }),
  lBoard: (p) => at(p, 'board'), lBoardFew: (p) => at(p, 'board', { o: { links: 3 }, click: ['.hb-bill.blank'] }), lBoardPick: (p) => at(p, 'board', { o: { links: 5 }, click: ['.hb-bill:not(.done,.blank)', '.btn.primary'] }), lJobs: (p) => at(p, 'board', { tab: 'jobs' }), lJobPick: (p) => at(p, 'board', { tab: 'jobs', click: ['.st-entry', '.btn.primary'] }),
  lGoals: async (p) => { await at(p, 'character'); const t = p.locator('[data-fk="tab-goals"]'); if (await t.count()) await press(p, '[data-fk="tab-goals"]'); await p.waitForTimeout(400); }, lBag: (p) => at(p, 'inventory'),
  ...Object.fromEntries(LANDS.map((r) => [`lIn${cap(r)}`, inside(r)])),
};
