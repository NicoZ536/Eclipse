import { party, play, sim } from './util.mjs';

/** Echter Segen-Satz: von jedem Rang etwas. */
const BOONS = [['b_ember_touch', 2], ['b_frost_trail', 1], ['b_moon_ward', 3], ['b_black_sun', 1], ['b_storm_tally', 1]];
/** Kampf einfrieren: gestellte Lage rund um den Helden, alle Inhalte aus den Registern. */
const fight = async (p, region = 'woods', cls = 'guardian', o = {}) => {
  await play(p, region, cls);
  await sim(p, (w, me, arg) => {
    const mk = (id, t, dur, stacks = 1) => ({ id, t, dur, stacks, srcId: 0, value: 1 }), r = w.state.run; w.step = () => {}; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes');
    const foe = (id, dx, dz, hp, elite = []) => { const a = w.spawnEnemy(id, me.x + dx, me.z + dz, { level: 3, elite }); a.hp = a.stats.maxHp * hp; a.px = a.x; a.pz = a.z; return a; };
    me.hp = me.stats.maxHp * (arg.hp ?? 0.72); me.shield = arg.shield ?? 60; me.energy = me.stats.maxEnergy * (arg.energy ?? 0.3); me.stamina = 62; me.ult = arg.ult ?? 64; me.setup.special = 'sp_firebomb';
    me.statuses = [mk('burn', 3.2, 5, 3), mk('haste', 5, 8), mk('fortify', 2, 6)]; me.cooldowns[me.setup.abilities[1]] = 5; w.state.time += 1; r.goal = { x: me.x + 40, z: me.z - 18 }; r.boons[me.id] = arg.boons.map(([id, rank]) => ({ id, rank }));
    const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) { c.x = c.px = me.x - 3; c.z = c.pz = me.z + 1; c.hp = c.stats.maxHp * 0.55; c.ult = 40; c.statuses = [mk('regen', 3, 6)]; }
    foe('cursed_knight', 5.5, 1, 0.66, ['frenzied', 'frostbound']).statuses = [mk('chill', 3, 5, 2), mk('mark', 3, 5)]; foe('lost', 3, -3, 0.4); foe('lost', -4, -3.4, 0.8); foe('shadow_hunter', 2, 4.6, 0.25).statuses = [mk('poison', 3, 5, 4)];
  }, { boons: BOONS, ...o });
};
/** Treffer und Funde des Augenblicks, kurz vor dem Bild. */
const burst = (p) => sim(p, (w, me) => {
  const f = w.state.actors.filter((a) => a.team === 'foes' && !a.dead && Math.hypot(a.x - me.x, a.z - me.z) < 9), hit = (a, amount, o = {}) => w.emit({ type: 'hit', srcId: me.id, dstId: a.id, x: a.x, z: a.z, amount, crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: false, dir: 0, ...o });
  const t = f.find((a) => a.elite.length) ?? f[0]; if (t) { hit(t, 148, { crit: true }); hit(t, 36, { element: 'ice' }); } if (f[1]) hit(f[1], 52, { element: 'fire' }); if (f[2]) hit(f[2], 0); if (f[3]) hit(f[3], 23); hit(me, 21); w.emit({ type: 'heal', srcId: 0, dstId: me.id, amount: 34 });
  if (t) w.emit({ type: 'synergy', id: 'toxic_blast', name: 'Toxische Explosion', x: me.x + 1, z: me.z - 1, byId: me.id, withId: 1 });
  const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) w.emit({ type: 'bark', actorId: c.id, text: 'Hinter mich. Ich halte sie auf.' });
  w.emit({ type: 'reward', playerId: me.id, xp: 26 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'gold', amount: 40 });
  w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: { name: 'Eidbrecher des Winters', slot: 'weapon', weapon: 'hammer', rarity: 'legendary' } });
});
const boss = (p, phase = 1, id = 'hollow_stag') => sim(p, (w, me, [ph, bid]) => { const b = w.spawnEnemy(bid, me.x + 5, me.z - 1, { level: 5 }); b.px = b.x; b.pz = b.z; b.hp = b.stats.maxHp * (ph > 1 ? 0.58 : 0.97); b.poise = b.maxPoise * 0.6; b.boss.phase = ph; b.statuses = [{ id: 'burn', t: 3, dur: 5, stacks: 2, srcId: 0, value: 1 }]; w.state.run.bossId = b.id; w.state.run.objective = `Besiege: ${b.name}`; w.emit({ type: ph > 1 ? 'bossPhase' : 'bossIntro', actorId: b.id, bossId: bid, phase: ph }); }, [phase, id]);
/** Bild anhalten, sobald n weitere Bilder gezeichnet sind (Software-GL ist zu langsam für kurze Effekte). */
const still = (p, n = 2) => p.evaluate((k) => new Promise((res) => { const a = window.__app, f = a.frame.bind(a); a.frame = (dt) => { if (k-- > 0) f(Math.min(dt, 0.09)); else res(); }; }), n);
/** Einführungshinweise unterdrücken, wo sie das Bild stören. */
const quiet = (p) => p.evaluate(() => window.__app.updateSettings((s) => { s.hints = false; }));
/** Kerbe und Home-Balken des iPhones nachstellen. */
const notch = (p) => p.addStyleTag({ content: ':root{--sl:59px!important;--sr:59px!important;--sb:21px!important}@media(orientation:portrait){:root{--sl:0px!important;--sr:0px!important;--st:59px!important;--sb:34px!important}}' }).then(() => p.evaluate(() => window.__app.updateSettings(() => {})));
/** Uhr anhalten und das Spiel in festen Schritten weiterlaufen lassen: gleiche Bilder auf jeder Maschine. */
const freeze = (p) => p.evaluate(() => { const a = window.__app; a.__step ??= a.frame.bind(a); a.frame = () => {}; });
const run = (p, sec) => p.evaluate((s) => { for (let k = 0; k < s / 0.07; k++) window.__app.__step(0.07); }, sec);
const phone = (v) => v.touch && Math.max(v.width, v.height) > 700;
/** Auftrag in Bildrichtung (rechts, unten) vom Helden aus, ohne Gegner */
const goalAt = (p, X, Y) => p.evaluate(([x, y]) => { const a = window.__app, w = a.session.world, me = w.actor(a.session.localId), s = Math.sin(a.render.yaw), c = Math.cos(a.render.yaw); w.step = () => {}; w.state.actors = w.state.actors.filter((q) => q.team !== 'foes'); w.state.run.goal = { x: me.x - x * c - y * s, z: me.z + x * s - y * c }; }, [X, Y]);
const way = async (p, v, x, y) => { if (phone(v)) await notch(p); await quiet(p); await play(p); await freeze(p); await run(p, 6); await goalAt(p, x, y); await run(p, 2); };
/** Betreten eines Gebiets nach `sec` Sekunden, mit allen Hinweisen */
const enter = async (p, v, region, sec) => { if (phone(v)) await notch(p); await play(p, region); await freeze(p); await run(p, sec); };
/** Echter Bossraum: Held `south` Meter vor der Mitte, Auftritt läuft seit `sec` Sekunden */
const meet = async (p, v, region, south, sec) => {
  if (phone(v)) await notch(p); await play(p, region); await freeze(p); await run(p, 6);
  await sim(p, (w, me, d) => { const A = w.map.arena, c = w.state.actors.find((a) => a.kind === 'companion'); w.state.run.discovered = w.map.rooms.map((r) => r.id); me.x = me.px = A.x; me.z = me.pz = A.z + d; c.x = c.px = A.x + 2; c.z = c.pz = A.z + d + 1; me.stats.maxHp = me.hp = 9e4; }, south);
  let on = false; for (let i = 0; i < 60 && !on; i++) { await run(p, 0.21); on = await p.evaluate(() => !!document.querySelector('.intro.on')); } if (!on) throw new Error('kein Bossauftritt'); await run(p, sec);
};
/** Verbindung vortäuschen: Rolle, Partner und Status */
const coop = (p, status, connected = true, ping = 48) => sim(p, (w, me, [st, ok, ms]) => {
  const a = window.__app, s = a.session, c = w.state.actors.find((x) => x.kind === 'companion'); Object.assign(c, { kind: 'player', defId: 'shade', name: 'Nyx' }); Object.defineProperty(s, 'role', { configurable: true, value: 'client' });
  Object.defineProperty(a, 'lobby', { configurable: true, get: () => ({ status: st, role: 'client', code: '', link: '', error: null, ping: ms, manual: null, players: [{ name: 'Nyx', classId: 'shade', level: 6, ready: true, host: true, local: false, connected: ok }] }) }); me.setup = null; a.emit('lobby');
}, [status, connected, ping]);

const scenes = {
  hud: async (p) => { await fight(p); await quiet(p); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  /** mit sicheren Rändern des iPhone 15 Pro */
  hudNotch: async (p) => { await fight(p); await notch(p); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  /** Reihenfolge beim Betreten: Titel allein, danach Ruf, danach Hinweis und Auftrag */
  hudEnter: (p, v) => enter(p, v, 'woods', 2.6), hudEnterLater: (p, v) => enter(p, v, 'woods', 6), hudEnterHint: (p, v) => enter(p, v, 'woods', 13),
  /** Wegweiser geradeaus nach unten, schräg und nach links oben */
  hudWay: (p, v) => way(p, v, 0, 30), hudWaySlant: (p, v) => way(p, v, 20, 26), hudWayBack: (p, v) => way(p, v, -26, -20),
  /** Auftritt und erster Ruf eines Bosses, von Süden und von Norden her */
  hudMeet: (p, v) => meet(p, v, 'woods', 6, 0.9), hudMeetNorth: (p, v) => meet(p, v, 'valtheris', -7, 0.9), hudMeetTalk: (p, v) => meet(p, v, 'valtheris', 6, 6),
  hudReady: async (p) => { await fight(p, 'woods', 'arcanist', { ult: 100, shield: 0, hp: 0.22 }); await p.waitForTimeout(5200); },
  hudShade: async (p) => { await fight(p, 'valtheris', 'shade'); await quiet(p); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  hudSoul: async (p) => { await fight(p, 'sanctum', 'soulcaller'); await quiet(p); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  hudTitle: async (p) => { await play(p, 'valtheris', 'shade'); await p.waitForTimeout(900); },
  hudBoss: async (p) => { await fight(p); await quiet(p); await boss(p, 2); await p.waitForTimeout(900); },
  hudIntro: async (p) => { await fight(p); await quiet(p); await boss(p, 1, 'drowned_oracle'); await p.waitForTimeout(1300); },
  /** Gefallener Wächter, Phase 3: echte Siegel aus der Bosslogik. Die Welt läuft im Zeitraffer bis zum Schwur. */
  hudSeals: async (p) => {
    await play(p, 'valtheris', 'guardian', 12); await quiet(p); const n = await sim(p, (w, me) => {
      const A = w.map.arena, c = w.state.actors.find((a) => a.kind === 'companion'), heal = () => { for (const a of [me, c]) { a.stats.maxHp = 1e6; a.hp = 1e6; } }; for (const a of [me, c]) { a.x = a.px = A.x; a.z = a.pz = A.z + 4; } w.state.run.discovered = w.map.rooms.map((r) => r.id);
      const run = (s, stop) => { for (let i = 0; i < s * 60; i++) { heal(); w.step(); if (stop?.()) return true; } return false; };
      run(1.5); const b = w.state.actors.find((a) => a.boss) ?? w.spawnEnemy('fallen_guardian', A.x, A.z, { level: 6 }); w.state.run.bossId = b.id; run(3); b.hp = b.stats.maxHp * 0.6; run(4); b.hp = b.stats.maxHp * 0.3; const ok = run(9, () => w.state.zones.some((z) => z.progress !== undefined)); const z = w.state.zones.find((q) => q.progress !== undefined); if (z) { me.x = me.px = z.x; me.z = me.pz = z.z; run(1.7); } for (const a of [me, c]) { a.stats.maxHp = 520; a.hp = 340; } me.setup.stats.maxHp = 520; w.step = () => {}; w.drain(); return ok;
    }); if (!n) throw new Error('keine Siegel entstanden'); await p.waitForTimeout(5200);
  },
  hudPad: async (p) => { await fight(p); await p.evaluate(() => { Object.defineProperty(window.__app.input, 'device', { configurable: true, get: () => 'gamepad', set() {} }); window.__app.updateSettings((s) => { s.showFps = true; }); }); await p.waitForTimeout(3800); },
  /** gespiegelte Tasten, hoher Kontrast, Meldungen */
  hudMirror: async (p) => { await fight(p); await p.evaluate(() => { const a = window.__app; a.updateSettings((s) => { s.touch.mirrored = true; s.highContrast = true; }); }); await p.waitForTimeout(5000); await p.evaluate(() => { const a = window.__app; a.emit('toast', { text: 'Das Tor ist noch versiegelt.', tone: 'bad' }); a.emit('toast', { text: 'Ziel erreicht: Erste Schritte', tone: 'epic' }); }); await p.waitForTimeout(400); },
  /** Kurzinfo eines Segens unter der Maus */
  hudTip: async (p) => { await fight(p); await quiet(p); await p.waitForTimeout(5000); await p.locator('.boon').nth(2).hover(); await p.waitForTimeout(300); },
  hudHub: async (p) => { await play(p, 'hub'); await p.waitForTimeout(5400); },
  /** Zuflucht: neben einem echten Bewohner stehen */
  hudNpc: async (p) => { await play(p, 'hub'); await sim(p, (w, me) => { const n = w.state.interactables.find((i) => i.kind === 'npc') ?? w.state.interactables[0], q = w.freeSpot(n.x + 1.2, n.z + 0.6, 0.5); me.x = me.px = q.x; me.z = me.pz = q.z; }); await p.waitForTimeout(5400); },
  /** Mitspieler statt Begleiter, eigene Ausrüstung fehlt im Zustand */
  hudCoop: async (p) => { await fight(p); await quiet(p); await coop(p, 'connected'); await sim(p, (w, me) => { w.command(me.id, { cmd: 'ping', x: me.x + 2, z: me.z + 1 }); w.state.actors.find((a) => a.name === 'Nyx').x = me.x - 30; }); await p.waitForTimeout(5200); },
  hudLost: async (p) => { await fight(p); await quiet(p); await coop(p, 'reconnecting', false); await p.waitForTimeout(5200); },
  hudDown: async (p) => { await fight(p); await quiet(p); await sim(p, (w, me) => { me.downed = true; me.hp = 0; me.bleedout = 31; me.shield = 0; me.statuses = []; const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + 1.6; }); await p.waitForTimeout(700); },
  /** Aktionsanzeige, Zielmarke und Zielfläche: Ziel und Zielen kommen sonst von der Eingabe */
  hudAim: async (p) => { await fight(p, 'woods', 'arcanist'); await p.evaluate(async () => {
    const w = window.__app.session.world, me = w.actor(window.__app.session.localId), foe = w.state.actors.find((a) => a.elite.length), inp = window.__app.input; w.state.interactables.push({ id: 9001, kind: 'chest', x: me.x + 1.2, z: me.z - 1.2, rot: 0, radius: 0.8, state: 0, prompt: 'Truhe öffnen', hold: 1, progress: 0.4, roomId: 0, data: {} });
    window.__app.command({ cmd: 'ping', x: me.x - 5, z: me.z + 2 }); const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x - 30; if (!inp) return;
    const over = (k, x) => Object.defineProperty(inp, k, { configurable: true, get: () => x, set() {} }); over('targetId', foe.id); over('targetLocked', true); over('aiming', { ability: me.setup.abilities[1], x: foe.x, z: foe.z, cancel: false });
  }); await p.waitForTimeout(5300); },
  hudRevive: async (p) => { await fight(p); await sim(p, (w, me) => { const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + 1.4; c.z = c.pz = me.z; c.downed = true; c.hp = 0; c.bleedout = 24; c.revive = 0.45; c.statuses = []; const e = w.state.actors.find((a) => a.elite.length); e.x = e.px = c.x + 0.7; e.z = e.pz = c.z + 0.9; }); await p.waitForTimeout(5300); },
  /** Gefährte liegt, Held steht noch abseits */
  hudFallen: async (p) => { await fight(p); await sim(p, (w, me) => { const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + 4; c.downed = true; c.hp = 0; c.bleedout = 24; c.statuses = []; }); await p.waitForTimeout(5300); },
  /** Aufstieg bei reduzierter Bewegung */
  hudLevel: async (p) => { await fight(p); await quiet(p); await p.evaluate(() => window.__app.updateSettings((s) => { s.reducedMotion = true; })); await p.waitForTimeout(5000); await sim(p, (w, me) => { w.emit({ type: 'reward', playerId: me.id, xp: 4000 }); }); await p.waitForTimeout(900); await still(p, 3); },
  /** Hinweise nach „erneut zeigen“: erst alle gesehen, dann in den Einstellungen geleert */
  hudHint: async (p) => { await p.evaluate(() => window.__app.updateSettings((s) => { s.seenHints = ['move', 'attack', 'heavy', 'dodge', 'abilities', 'potion', 'interact', 'block', 'revive', 'ultimate', 'inventory', 'map', 'target', 'mark']; })); await play(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(2500); if (await p.locator('.hint.on').count()) throw new Error('Hinweis trotz gesehener Liste'); await p.evaluate(() => window.__app.updateSettings((s) => { s.seenHints = []; })); await p.waitForTimeout(5000); if (!(await p.locator('.hint.on').count())) throw new Error('Hinweis erscheint nicht erneut'); },
  /** Karte in der Expedition: einige Räume entdeckt, Partner und Ziel sichtbar */
  map: async (p, _v, region = 'woods') => { await play(p, region); await sim(p, (w, me) => {
    w.step = () => {}; const r = w.state.run, by = [...w.map.rooms].sort((a, b) => a.depth - b.depth), seen = by.slice(0, Math.ceil(by.length * 0.55)); r.discovered = seen.map((x) => x.id); r.cleared = seen.slice(1, 5).map((x) => x.id); r.time = 412; r.secrets = 1;
    const at = seen[Math.min(4, seen.length - 1)]; me.x = me.px = at.x; me.z = me.pz = at.z;
    r.goal = { x: seen[seen.length - 1].x, z: seen[seen.length - 1].z }; const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) { c.x = c.px = at.x + 5; c.z = c.pz = at.z + 4; }
  }); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); },
  mapAll: async (p, v) => { await scenes.map(p, v, 'valtheris'); await sim(p, (w) => { w.state.run.discovered = w.map.rooms.map((r) => r.id); }); await p.waitForTimeout(800); },
  mapZoom: async (p, v) => { await scenes.map(p, v, 'sanctum'); const b = await p.locator('.map-view').boundingBox(); await p.locator('.map-tools button').nth(2).click(); await p.locator('.map-tools button').nth(0).click(); await p.waitForTimeout(500); await p.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4); await p.waitForTimeout(400); },
  mapHub: async (p) => { await play(p, 'hub'); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); },
  hudEnd: async (p) => { await play(p); await sim(p, (w) => w.endRun(true)); await p.waitForTimeout(1200); },
  hudFail: async (p) => { await play(p, 'valtheris'); await sim(p, (w) => w.endRun(false)); await p.waitForTimeout(1200); },
  hudBossDown: async (p) => { await fight(p, 'valtheris'); await quiet(p); await p.waitForTimeout(4800); await sim(p, (w) => { w.emit({ type: 'bossDown', bossId: 'fallen_guardian' }); w.state.run.objective = 'Kehrt heim oder durchsucht die Ruinen'; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(900); },
};
/** Zu mehreren im gestellten Kampf. `at` rückt die Mitspieler, opts wie bei party() */
const crowd = async (p, n, opts = {}, cls = 'guardian') => { await fight(p, 'woods', cls); await quiet(p); await sim(p, (w) => { w.state.run.boons = {}; }); return party(p, n, opts); };
const pings = (p, ids) => sim(p, (w, me, l) => { l.forEach((id, i) => w.command(id, { cmd: 'ping', x: me.x + [2, -3, 1, -2][i % 4], z: me.z + [1.4, 1, -3, 3][i % 4] })); }, ids);
Object.assign(scenes, {
  /** Zu viert: verwundet, gefallen in der Nähe, getrennt; dazu Funde und Rufe */
  hudParty: async (p) => { await crowd(p, 4); await p.waitForTimeout(5200); await burst(p); await sim(p, (w) => { const l = w.state.actors.filter((a) => a.kind === 'player'); w.emit({ type: 'bark', actorId: l[1].id, text: 'Hinter mich. Ich halte sie auf.' }); }); await still(p, 4); },
  hudParty3: async (p) => { await crowd(p, 3, { states: ['ok', 'wounded'] }, 'arcanist'); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  /** alle außerhalb des Bildes, einer davon gefallen; jeder hat eine Stelle markiert */
  hudPartyFar: async (p) => { const m = await crowd(p, 4, { states: ['ok', 'fallen', 'lost'] }); await sim(p, (w, me, ids) => { const at = [[-26, -6], [-22, 14], [8, 30]]; ids.forEach((id, i) => { const a = w.actor(id); a.x = a.px = me.x + at[i][0]; a.z = a.pz = me.z + at[i][1]; }); }, m.map((x) => x.id)); await p.waitForTimeout(4600); await pings(p, m.map((x) => x.id)); await sim(p, (w, me) => w.command(me.id, { cmd: 'ping', x: me.x + 2, z: me.z + 4 })); await p.waitForTimeout(900); },
  /** zwei Gefallene in Reichweite, dem einen wird schon geholfen */
  hudPartyDown: async (p) => { const m = await crowd(p, 4, { states: ['fallen', 'fallen', 'ok'], at: [[-1.5, 0.4], [1.2, 1.4], [3.5, -2]] }); await p.evaluate(() => window.__app.updateSettings((s) => { s.hints = true; s.seenHints = ['move', 'attack', 'heavy', 'dodge', 'abilities', 'potion', 'interact', 'block', 'ultimate', 'inventory', 'map', 'target', 'mark']; })); await sim(p, (w, _me, id) => { w.actor(id).revive = 0.45; }, m[1].id); await p.waitForTimeout(5200); },
  hudPartyLost: async (p) => { await crowd(p, 4, { states: ['ok', 'lost', 'lost'] }); await p.waitForTimeout(5200); },
  hudPartyMirror: async (p) => { await p.evaluate(() => window.__app.updateSettings((s) => { s.touch.mirrored = true; })); await scenes.hudParty(p); },
  /** ich liege, zwei könnten helfen */
  hudPartyMe: async (p) => { await crowd(p, 4, { states: ['ok', 'wounded', 'fallen'] }); await sim(p, (w, me) => { me.downed = true; me.hp = 0; me.bleedout = 31; me.shield = 0; me.statuses = []; }); await p.waitForTimeout(5200); },
  hudPartyBoss: async (p) => { await crowd(p, 4); await boss(p, 2); await p.waitForTimeout(4200); },
  /** Finsternis: Lichtkreise statt Siegel */
  hudLight: async (p) => { await crowd(p, 2, { states: ['ok'] }); await boss(p, 2, 'eclipse_heart'); await sim(p, (w, me) => { const o = w.state.actors.find((a) => a.kind === 'player' && a !== me); for (const a of [me, o]) w.spawnZone({ look: 'shared_light', element: 'spirit', team: 'heroes', ownerId: 1, x: a.x, z: a.z, shape: { k: 'circle', r: 6.5 }, arm: 0, life: 12, followId: a.id, tags: ['light'], progress: 0.7 }); }); await p.waitForTimeout(3600); if (await p.locator('.sl:visible,.sr-pip:visible').count()) throw new Error('Licht gilt als Siegel'); },
  hudVeil: async (p) => { await scenes.hudBoss(p); await sim(p, (w) => { const b = w.state.actors.find((a) => a.boss); b.statuses.push({ id: 'invisible', t: 5, dur: 6, stacks: 1, srcId: 0, value: 1 }); }); await p.waitForTimeout(1500); },
  /** Zwei Ladungen: eine bereit, die zweite füllt sich */
  hudCharges: async (p) => { await fight(p, 'woods', 'shade', { energy: 0.9 }); await quiet(p); await sim(p, (w, me) => { const [a, b] = me.setup.abilities; me.charges = { [a]: { max: 2, spare: a + '_spare' }, [b]: { max: 2, spare: b + '_spare' } }; delete me.cooldowns[a]; me.cooldowns[a + '_spare'] = 8; me.cooldowns[b] = 3; me.cooldowns[b + '_spare'] = 11; }); await p.waitForTimeout(4200); await sim(p, (w, me) => { me.cooldowns[me.setup.abilities[0] + '_spare'] = 3; }); await p.waitForTimeout(1200); },
  /** Truhe im Raum, in dem noch gekämpft wird */
  hudShut: async (p) => { await fight(p); await quiet(p); await sim(p, (w, me) => { const r = w.map.rooms.reduce((m, x) => (Math.hypot(x.x - me.x, x.z - me.z) < Math.hypot(m.x - me.x, m.z - me.z) ? x : m)); w.state.interactables.push({ id: 9001, kind: 'chest', x: me.x + 1, z: me.z - 1, rot: 0, radius: 0.8, state: 0, prompt: 'Truhe öffnen', hold: 1, progress: 0, roomId: r.id, data: {} }); }); await p.waitForTimeout(5200); },
  /** Späte Hinweise zu Fingergesten und zur Deckung: hintAt(…) stellt genau einen frei */
  hudHintTarget: (p) => hintAt(p, 'target'), hudHintMark: (p) => hintAt(p, 'mark'), hudHintBlock: (p) => hintAt(p, 'block'),
  /** Ruf des Begleiters und Auftrag in zwölf Richtungen: Die Marke gleitet daneben oder schweigt, nie liegt sie darunter */
  hudBarkGoal: async (p, v) => {
    await way(p, v, 0, 30); const bad = [];
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * Math.PI * 2; await goalAt(p, Math.cos(w) * 30, Math.sin(w) * 30); await sim(p, (x) => { const c = x.state.actors.find((q) => q.kind === 'companion'); x.emit({ type: 'bark', actorId: c.id, text: 'Der Wald ist älter als jeder Schwur. Bleib nah bei mir.' }); }); await run(p, 1.2);
      const r = await p.evaluate(() => { const b = document.querySelector('.bark:not([style*="display: none"])')?.getBoundingClientRect(), g = document.querySelector('.beacon.goal'); if (!b?.width) return 'kein Ruf'; if (g.style.display === 'none') return 'still'; return [...g.querySelectorAll('.bc-f,.bc-d')].some((e) => { const q = document.createRange(); q.selectNodeContents(e); const c = e.className === 'bc-f' ? e.getBoundingClientRect() : q.getBoundingClientRect(); return c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 1 && c.bottom > b.top + 1; }) ? 'verdeckt' : 'frei'; });
      console.log('   ', i * 30, r); if (r === 'verdeckt') bad.push(i * 30);
    }
    if (bad.length) throw new Error('Ruf verdeckt Auftragsmarke bei ' + bad.join(', '));
  },
  mapParty: async (p, v) => {
    await scenes.map(p, v); const m = await party(p, 4, { states: ['ok', 'fallen', 'lost'] });
    await sim(p, (w, me, ids) => { const l = w.map.rooms.filter((r) => w.state.run.discovered.includes(r.id) && Math.hypot(r.x - me.x, r.z - me.z) > 12); ids.forEach((id, i) => { const a = w.actor(id), r = l[i]; a.x = a.px = r.x + 5; a.z = a.pz = r.z + 3; window.__app.emit('sim', { type: 'ping', playerId: id, x: r.x - 8, z: r.z - 7 }); }); }, m.map((x) => x.id)); await p.waitForTimeout(6000);
  },
});
const ALL = ['move', 'attack', 'heavy', 'dodge', 'abilities', 'potion', 'interact', 'block', 'revive', 'ultimate', 'inventory', 'map', 'target', 'mark'];
const hintAt = async (p, id) => {
  await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== id)); await fight(p); await party(p, 3, { states: ['ok', 'ok'] });
  await sim(p, (w, me, h) => { if (h === 'mark') { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.state.run.discovered = [0, 1, 2, 3]; } }, id); await p.waitForTimeout(5200);
  await sim(p, (w, me, h) => { const foe = w.state.actors.find((a) => a.team === 'foes'); for (let i = 0; i < 7; i++) { if (h === 'target') w.emit({ type: 'death', actorId: 0, killerId: me.id, kind: 'enemy', defId: 'lost', x: 0, z: 0, elite: false, boss: false }); if (h === 'block') w.emit({ type: 'hit', srcId: foe.id, dstId: me.id, x: me.x, z: me.z, amount: 9, crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }); } }, id); await p.waitForTimeout(2600);
};
export default scenes;
