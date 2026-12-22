import { play, sim } from './util.mjs';

/** Übergangsanzeige ausblenden, solange sie eingebunden ist. */
const clean = (p) => p.addStyleTag({ content: '.layer-hud>:not(.hud){display:none!important}' });
/** Beispiel-Segen und Synergie, falls die Inhalte noch fehlen. */
const samples = (p) => p.evaluate(async () => {
  const R = await import('/src/sim/registry.ts'), add = (r, d) => { if (!r.find(d.id)) r.add(d.id, d); };
  const b = (id, name, icon, element, rarity, maxRank) => add(R.Boons, { id, name, icon, element, rarity, maxRank, desc: (n) => `Treffer entzünden Gegner für ${n * 3} Sekunden.`, effects: () => [] });
  b('x1', 'Glutatem', 'burn', 'fire', 'common', 3); b('x2', 'Splitterherz', 'freeze', 'ice', 'rare', 3); b('x3', 'Leerenhunger', 'void_rift', 'shadow', 'epic', 1); b('x4', 'Geisterschritt', 'miststep', 'spirit', 'common', 3);
  add(R.Synergies, { id: 'xs', name: 'Schattenbrand', desc: '', icon: 'fire', element: 'fire', setup: {}, trigger: {}, coop: false, cooldown: 1, apply() {} });
  if (!R.EliteMods.find('frenzied')) add(R.EliteMods, { id: 'frenzied', name: 'Rasend', desc: '', color: '#ff8a5c' }); if (!R.EliteMods.find('frostbound')) add(R.EliteMods, { id: 'frostbound', name: 'Frostgebunden', desc: '', color: '#a5dcf2' });
});
/** Kampf einfrieren: gestellte Lage rund um den Helden. */
const fight = async (p, region = 'woods', cls = 'guardian', o = {}) => {
  await samples(p); await play(p, region, cls); await clean(p);
  await sim(p, (w, me, arg) => {
    const mk = (id, t, dur, stacks = 1) => ({ id, t, dur, stacks, srcId: 0, value: 1 }), r = w.state.run; w.step = () => {};
    const foe = (id, dx, dz, hp, elite = []) => { const a = w.spawnEnemy(id, me.x + dx, me.z + dz, { level: 3, elite }); a.hp = a.stats.maxHp * hp; a.px = a.x; a.pz = a.z; return a; };
    me.hp = me.stats.maxHp * (arg.hp ?? 0.72); me.shield = arg.shield ?? 60; me.energy = me.stats.maxEnergy * (arg.energy ?? 0.3); me.stamina = 62; me.ult = arg.ult ?? 64; me.setup.special = 'sp_firebomb';
    me.statuses = [mk('burn', 3.2, 5, 3), mk('haste', 5, 8), mk('fortify', 2, 6)]; me.cooldowns[me.setup.abilities[1]] = 5; w.state.time += 1; r.goal = { x: me.x + 40, z: me.z - 18 };
    r.boons[me.id] = [{ id: 'x1', rank: 2 }, { id: 'x2', rank: 1 }, { id: 'x3', rank: 1 }, { id: 'x4', rank: 3 }];
    const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) { c.x = c.px = me.x - 3; c.z = c.pz = me.z + 1; c.hp = c.stats.maxHp * 0.55; c.ult = 40; c.statuses = [mk('regen', 3, 6)]; }
    foe('cursed_knight', 5.5, 1, 0.66, ['frenzied', 'frostbound']).statuses = [mk('chill', 3, 5, 2), mk('mark', 3, 5)]; foe('lost', 3, -3, 0.4); foe('lost', -4, -3.4, 0.8); foe('shadow_hunter', 2, 4.6, 0.25).statuses = [mk('poison', 3, 5, 4)];
  }, o);
};
/** Treffer und Funde des Augenblicks, kurz vor dem Bild. */
const burst = (p) => sim(p, (w, me) => {
  const f = w.state.actors.filter((a) => a.team === 'foes' && !a.dead && Math.hypot(a.x - me.x, a.z - me.z) < 9), hit = (a, amount, o = {}) => w.emit({ type: 'hit', srcId: me.id, dstId: a.id, x: a.x, z: a.z, amount, crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: false, dir: 0, ...o });
  const t = f.find((a) => a.elite.length) ?? f[0]; if (t) { hit(t, 148, { crit: true }); hit(t, 36, { element: 'ice' }); } if (f[1]) hit(f[1], 52, { element: 'fire' }); if (f[2]) hit(f[2], 0); hit(me, 21); w.emit({ type: 'heal', srcId: 0, dstId: me.id, amount: 34 });
  if (t) w.emit({ type: 'synergy', id: 'xs', name: 'Schattenbrand', x: me.x + 1, z: me.z - 1, byId: me.id, withId: 1 });
  const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) w.emit({ type: 'bark', actorId: c.id, text: 'Hinter mich. Ich halte sie auf.' });
  w.emit({ type: 'reward', playerId: me.id, xp: 26 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'gold', amount: 40 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'moonwood', amount: 3 });
  w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: { name: 'Eidbrecher des Winters', slot: 'weapon', weapon: 'hammer', rarity: 'legendary' } });
});
const boss = (p, phase = 1) => sim(p, (w, me, ph) => { const b = w.spawnEnemy('hollow_stag', me.x + 5, me.z - 1, { level: 5 }); b.px = b.x; b.pz = b.z; b.hp = b.stats.maxHp * (ph > 1 ? 0.58 : 0.97); b.poise = b.maxPoise * 0.6; b.boss.phase = ph; w.state.run.bossId = b.id; w.state.run.objective = 'Besiege: Der Hohle Hirsch'; w.emit({ type: ph > 1 ? 'bossPhase' : 'bossIntro', actorId: b.id, bossId: 'hollow_stag', phase: ph }); }, phase);
/** Bild anhalten, sobald n weitere Bilder gezeichnet sind (Software-GL ist zu langsam für kurze Effekte). */
const still = (p, n = 2) => p.evaluate((k) => new Promise((res) => { const a = window.__app, f = a.frame.bind(a); a.frame = (dt) => { if (k-- > 0) f(Math.min(dt, 0.09)); else res(); }; }), n);
/** Einführungshinweise unterdrücken, wo sie das Bild stören. */
const quiet = (p) => p.evaluate(() => window.__app.updateSettings((s) => { s.hints = false; }));

export default {
  hud: async (p) => { await fight(p); await quiet(p); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  hudReady: async (p) => { await fight(p, 'woods', 'arcanist', { ult: 100, shield: 0, hp: 0.22 }); await p.waitForTimeout(5200); },
  hudBoss: async (p) => { await fight(p); await quiet(p); await boss(p, 2); await p.waitForTimeout(900); },
  hudIntro: async (p) => { await fight(p); await quiet(p); await boss(p, 1); await p.waitForTimeout(1300); },
  hudPad: async (p) => { await fight(p); await p.evaluate(() => { Object.defineProperty(window.__app.input, 'device', { configurable: true, get: () => 'gamepad', set() {} }); window.__app.updateSettings((s) => { s.showFps = true; }); }); await p.waitForTimeout(3800); },
  /** gespiegelte Tasten, hoher Kontrast, Meldungen */
  hudMirror: async (p) => { await fight(p); await p.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.touch.mirrored = true; s.highContrast = true; }); }); await p.waitForTimeout(5000); await p.evaluate(() => { const a = window.__app; a.emit('toast', { text: 'Das Tor ist noch versiegelt.', tone: 'bad' }); a.emit('toast', { text: 'Ziel erreicht: Erste Schritte', tone: 'epic' }); }); await p.waitForTimeout(400); },
  /** Kurzinfo eines Segens unter der Maus */
  hudTip: async (p) => { await fight(p); await quiet(p); await p.waitForTimeout(5000); await p.locator('.boon').nth(2).hover(); await p.waitForTimeout(300); },
  hudHub: async (p) => { await samples(p); await play(p, 'hub'); await clean(p); await p.waitForTimeout(1500); },
  hudDown: async (p) => { await fight(p); await quiet(p); await sim(p, (w, me) => { me.downed = true; me.hp = 0; me.bleedout = 31; me.shield = 0; me.statuses = []; const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + 1.6; }); await p.waitForTimeout(700); },
  /** Aktionsanzeige, Zielmarke und Zielfläche: Ziel und Zielen kommen sonst von der Eingabe */
  hudAim: async (p) => { await fight(p, 'woods', 'arcanist'); await p.evaluate(async () => {
    const w = window.__app.session.world, me = w.actor(window.__app.session.localId), foe = w.state.actors.find((a) => a.elite.length), inp = window.__app.input; w.state.interactables.push({ id: 9001, kind: 'chest', x: me.x + 1.2, z: me.z - 1.2, rot: 0, radius: 0.8, state: 0, prompt: 'Truhe öffnen', hold: 1, progress: 0.4, roomId: 0, data: {} });
    window.__app.command({ cmd: 'ping', x: me.x - 5, z: me.z + 2 }); const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x - 30; if (!inp) return;
    const over = (k, x) => Object.defineProperty(inp, k, { configurable: true, get: () => x, set() {} }); over('targetId', foe.id); over('targetLocked', true); over('aiming', { ability: me.setup.abilities[1], x: foe.x, z: foe.z, cancel: false });
  }); await p.waitForTimeout(5300); },
  hudRevive: async (p) => { await fight(p); await sim(p, (w, me) => { const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + 1.4; c.z = c.pz = me.z; c.downed = true; c.hp = 0; c.bleedout = 24; c.revive = 0.45; c.statuses = []; }); await p.waitForTimeout(5300); },
  hudLevel: async (p) => { await fight(p); await quiet(p); await p.waitForTimeout(5000); await sim(p, (w, me) => { w.emit({ type: 'reward', playerId: me.id, xp: 4000 }); }); await p.waitForTimeout(900); await still(p, 3); },
  /** Karte in der Expedition: einige Räume entdeckt, Partner und Ziel sichtbar */
  map: async (p) => { await samples(p); await play(p); await clean(p); await sim(p, (w, me) => {
    w.step = () => {}; const r = w.state.run, by = [...w.map.rooms].sort((a, b) => a.depth - b.depth), seen = by.slice(0, Math.ceil(by.length * 0.55)); r.discovered = seen.map((x) => x.id); r.cleared = seen.slice(1, 5).map((x) => x.id); r.time = 412; r.secrets = 1; r.objective = 'Brich die drei Siegel der Lichtung (1/3)';
    const at = seen[Math.min(4, seen.length - 1)]; me.x = me.px = at.x; me.z = me.pz = at.z;
    r.goal = { x: seen[seen.length - 1].x, z: seen[seen.length - 1].z }; const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) { c.x = c.px = at.x + 5; c.z = c.pz = at.z + 4; }
  }); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); },
  mapZoom: async (p, v) => { await (await import('./hud.mjs')).default.map(p, v); const b = await p.locator('.map-view').boundingBox(); await p.locator('.map-tools button').nth(2).click(); await p.locator('.map-tools button').nth(0).click(); await p.waitForTimeout(500); await p.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4); await p.waitForTimeout(400); },
  mapHub: async (p) => { await play(p, 'hub'); await clean(p); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); },
  hudEnd: async (p) => { await play(p); await clean(p); await sim(p, (w) => w.endRun(true)); await p.waitForTimeout(1400); },
};
