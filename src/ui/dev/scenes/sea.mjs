/** Nebelmeer: Gezeitenleiste und Seekarte, am Steg, auf See und spät im Lauf. */
import { char, rich, sim } from './util.mjs';

const play = async (p, region) => {
  await char(p); await rich(p); await p.evaluate((r) => { const a = window.__app, s = a.profile.story; s.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'mistsea']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse']) s.bosses[b] = 'wanderer'; const go = a.startExpedition(r, 'wanderer'); if (!go.ok) throw new Error(go.message); }, region);
  await p.waitForFunction(() => window.__app.screen === 'game', null, { timeout: 60000 }); await p.waitForTimeout(600);
};

/** Boot auf See stellen; `lit` = brennende Feuer, `ebb` = Ebbe */
const sail = async (p, { at = 0.45, hull = 64, lit = [], ebb = false, left = 31, seen = 0 } = {}) => {
  await play(p, 'mistsea'); await sim(p, (w, me, o) => {
    const L = w.map.sea.landings, a = L[0], b = L[1], boat = w.state.interactables.find((i) => i.kind === 'boat'), s = w.state.run.sea; boat.state = 1; boat.data = { ...boat.data, hull: o.hull, crew: 1, v: 3 }; boat.x = a.bx + (b.bx - a.bx) * o.at; boat.z = a.bz + (b.bz - a.bz) * o.at; boat.rot = Math.atan2(b.bx - a.bx, b.bz - a.bz);
    for (const h of w.state.actors) if (h.team === 'heroes') { h.x = h.px = boat.x; h.z = h.pz = boat.z; h.statuses.push({ id: 'aboard', t: 9e9, dur: 9e9, stacks: 1, srcId: 0, value: 1 }); } s.lit = o.lit; s.flood = !o.ebb; s.turn = w.state.time + o.left; w.step = () => {}; for (const r of w.map.rooms.slice(0, o.seen)) if (!w.state.run.discovered.includes(r.id)) w.state.run.discovered.push(r.id);
  }, { at, hull, lit, ebb, left, seen }); await p.waitForTimeout(1200);
};
const map = async (p) => { await p.evaluate(() => window.__app.ui?.open?.('map')); await p.waitForTimeout(200); if (!(await p.locator('.map-window').count())) await p.locator('.hud-btn[data-id=map], .minimap').first().click({ force: true }); await p.waitForTimeout(3200); };
export default {
  seaPier: async (p) => { await play(p, 'mistsea'); await p.waitForTimeout(4500); }, seaBoat: async (p) => { await sail(p); await p.waitForTimeout(3600); }, seaSoon: async (p) => { await sail(p, { hull: 30, lit: ['holm'], ebb: true, left: 6 }); await p.waitForTimeout(3600); },
  seaMap: async (p) => { await sail(p); await map(p); }, seaMapLate: async (p) => { await sail(p, { at: 0.8, lit: ['holm', 'reef'], ebb: true, seen: 14 }); await map(p); },
};
