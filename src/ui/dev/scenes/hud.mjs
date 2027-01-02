import { fingers, mate, need, party, play, sim } from './util.mjs';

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
  const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) w.emit({ type: 'bark', actorId: c.id, text: 'Du blutest! Hinter mich, und trink einen Trank!' });
  w.emit({ type: 'reward', playerId: me.id, xp: 26 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'gold', amount: 40 });
  w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: { name: 'Eidbrecher des Winters', slot: 'weapon', weapon: 'hammer', rarity: 'legendary', base: [], affixes: [], upgrade: 0 } });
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
  const m = (id, name, classId, slot, online) => ({ id, name, hero: { name, classId, level: 6 }, slot, tint: 0, online, where: 'run', region: 'woods', inRun: true, joining: false });
  me.setup = null; window.__social.set({ status: st, ping: ms, party: { id: 'g1', you: 'me', lead: 'me', run: null, invited: [], members: [m('me', 'Falk', 'guardian', 0, true), m('p1', 'Nyx', 'shade', 1, ok)] } });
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
  /** Jede Kurzinfo der Anzeige, mit Maus oder Finger: Sie steht ganz im sicheren Bereich, ist nicht beschnitten und deckt nicht zu, was sie erklärt. Zwölf Segen und alle Zustände, damit auch die langen dabei sind */
  hudTips: async (p, v) => {
    await fight(p); await quiet(p); await p.evaluate(async () => { const { Boons, Statuses } = await import('/src/sim/registry.ts'), s = window.__app.session, w = s.world, me = w.actor(s.localId), all = Boons.all().sort((a, b) => b.desc(3).length - a.desc(3).length); s.state.run.boons[me.id] = all.slice(0, 12).map((b) => ({ id: b.id, rank: 3 })); for (const q of Statuses.all().slice(0, 12)) w.status(me, q.id, 900); }); await p.waitForTimeout(5000);
    for (const mirrored of v.touch ? [false, true] : [false]) {
      await p.evaluate((m) => window.__app.updateSettings((s) => { s.touch.mirrored = m; }), mirrored); await p.waitForTimeout(700);
      const r = await p.evaluate(async (touch) => {
        const css = getComputedStyle(document.documentElement), px = (k) => parseFloat(css.getPropertyValue(k)) || 0, out = []; let n = 0;
        for (const e of document.querySelectorAll('.hud *')) { if ((touch && e.closest('button,.minimap') && !e.matches('.boon,.v-boons')) || e.closest('svg') || !e.getClientRects().length || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
          e.dispatchEvent(touch ? new MouseEvent('click') : new PointerEvent('pointerenter', { pointerType: 'mouse' })); const t = document.querySelector('.tip'); if (!t) continue; n++; const q = t.getBoundingClientRect(), o = e.getBoundingClientRect(), name = `${e.className}: ${t.innerText.replace(/\s+/g, ' ').slice(0, 40)}`;
          if (q.left < px('--sl') - 0.5 || q.right > innerWidth - px('--sr') + 0.5 || q.top < px('--st') - 0.5 || q.bottom > innerHeight - px('--sb') + 0.5) out.push(`ragt hinaus (${[q.left, q.top, q.right, q.bottom].map(Math.round)}) ${name}`); if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) out.push(`beschnitten ${name}`);
          const w = Math.min(q.right, o.right) - Math.max(q.left, o.left), h = Math.min(q.bottom, o.bottom) - Math.max(q.top, o.top); if (w > 2 && h > 2 && !t.querySelector('.boon-list') /* die lange Liste darf alles füllen, ein Tipp schließt sie */) out.push(`deckt sein Zeichen zu (${Math.round(w)}×${Math.round(h)}) ${name}`);
          if (!touch) e.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })); else document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })); if (document.querySelector('.tip')) out.push(`bleibt stehen ${name}`); }
        return { n, out };
      }, v.touch); console.log(`   ${r.n} Kurzinfos${mirrored ? ', gespiegelt' : ''}`); need(r.n >= (v.touch ? 1 : 8), 'Kurzinfos gefunden'); need(!r.out.length, r.out.slice(0, 6).join(' | '));
    }
    const long = p.locator(v.touch ? '.v-boons,.boon' : '.boon').last(); if (!v.touch) { await long.hover(); await p.waitForTimeout(250); return; }
    /* echter Finger: Die Liste der Segen zeigt jeden ganz oder rollt zu ihm, ein Tipp darauf schließt sie */ await long.tap(); await p.locator('.boon-list').waitFor({ timeout: 3000 }); const box = await p.locator('.boon-list').evaluate((e) => ({ over: e.scrollHeight - e.clientHeight, n: e.children.length, roll: getComputedStyle(e).overflowY })); need(box.n === 12 && (box.over <= 1 || box.roll === 'auto'), 'alle Segen erreichbar'); const f = await fingers(p), q = await p.locator('.boon-list').boundingBox(), x = q.x + q.width / 2, y = q.y + q.height * 0.8; if (box.over > 30) { await f.down(1, x, y); await f.move(1, x, y - 90, 8); await f.up(1); await p.waitForTimeout(350); need(await p.locator('.boon-list').evaluate((e) => e.scrollTop) > 20, 'sie rollt unter dem Finger und bleibt offen'); } await p.waitForTimeout(400); await p.touchscreen.tap(x, y); await p.waitForTimeout(250); need(!(await p.locator('.tip').count()), 'ein Tipp schließt sie'); await long.tap(); await p.waitForTimeout(250);
  },
  hudHub: async (p) => { await play(p, 'hub'); await p.waitForTimeout(5400); },
  /** Zuflucht: neben einem echten Bewohner stehen */
  hudNpc: async (p) => { await play(p, 'hub'); await sim(p, (w, me) => { const n = w.state.interactables.find((i) => i.kind === 'npc') ?? w.state.interactables[0], q = w.freeSpot(n.x + 1.2, n.z + 0.6, 0.5); me.x = me.px = q.x; me.z = me.pz = q.z; }); await p.waitForTimeout(5400); },
  /** Mitspieler statt Begleiter, eigene Ausrüstung fehlt im Zustand */
  hudCoop: async (p) => { await fight(p); await quiet(p); await coop(p, 'online'); await sim(p, (w, me) => { w.command(me.id, { cmd: 'ping', x: me.x + 2, z: me.z + 1 }); w.state.actors.find((a) => a.name === 'Nyx').x = me.x - 30; }); await p.waitForTimeout(5200); },
  hudLost: async (p) => { await fight(p); await quiet(p); await coop(p, 'offline', false); await p.waitForTimeout(5200); },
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
  hudHint: async (p) => { await p.evaluate(() => window.__app.updateSettings((s) => { s.seenHints = ['move', 'attack', 'heavy', 'dodge', 'abilities', 'potion', 'interact', 'block', 'revive', 'ultimate', 'inventory', 'map', 'target', 'mark']; })); await play(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(2500); if (await p.locator('.hint.on').count()) throw new Error('Hinweis trotz gesehener Liste'); await p.evaluate(() => window.__app.updateSettings((s) => { s.seenHints = []; })); await p.waitForFunction(() => document.querySelector('.hint.on'), null, { timeout: 30000 }).catch(() => { throw new Error('Hinweis erscheint nicht erneut'); }); },
  /** Funde und Hinweis zugleich: keiner deckt den anderen zu */
  hudHintFeed: async (p) => { await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== 'map')); await play(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.state.run.discovered = [0, 1, 2, 3]; }); await p.waitForFunction(() => document.querySelector('.hint.on'), null, { timeout: 30000 }); await spoils(p); await p.waitForTimeout(500);
    const l = await p.evaluate(() => { const b = document.querySelector('.hint').getBoundingClientRect(); return [...document.querySelectorAll('.fd')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.bottom > b.top + 1 && r.top < b.bottom - 1 && r.right > b.left + 1 && r.left < b.right - 1).length; }); need(!l, `Hinweis und Funde nebeneinander (${l} verdeckt)`); },
  /** Echte Fundnamen, auch die längsten, stehen ganz da: mit und ohne Urteil, mit und ohne Prägungen */
  hudNames: async (p, v) => { await play(p); await quiet(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(1200);
    const bad = await p.evaluate(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), a = window.__app, s = a.session, rng = new Rng(4), out = [], all = []; for (let i = 0; i < 1500; i++) all.push(generateItem(rng, { itemLevel: 12, classId: a.character.classId, rarity: ['uncommon', 'rare', 'epic', 'legendary'][i % 4] })); const list = [...all.slice(0, 24), ...all.sort((x, y) => y.name.length - x.name.length).slice(0, 24)];
      for (const item of list) { s.world.emit({ type: 'pickup', playerId: s.localId, kind: 'item', amount: 1, item }); await new Promise((r) => setTimeout(r, 160)); const e = [...document.querySelectorAll('.fd.item:not(.out)')].at(-1), n = e?.querySelector('.fd-n'); if (!n) continue; const g = document.createRange(); g.selectNodeContents(n); const t = g.getBoundingClientRect(), b = e.getBoundingClientRect(); if (n.scrollWidth > n.clientWidth + 1 || t.right > b.right || t.height > b.height || t.height > parseFloat(getComputedStyle(n).fontSize) * 2.4) out.push(n.textContent); } return out; }); need(!bad.length, `alle Namen ganz und höchstens zweizeilig ${bad.slice(0, 5).join(' | ')}`); void v; },
  /** Ein Ruf steht, dann erscheint der Ortsname: Der Ruf räumt sofort den Platz, höchstens zwei Bilder lang überlagern sich beide */
  hudTitleBark: async (p) => { await play(p, 'valtheris'); await quiet(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(6500); await freeze(p); await run(p, 1); const hits = []; let seen = 0;
    for (const [dx, dz] of [[0, -3], [2, -3], [-2, -4], [4, -1], [-4, -2], [0, -6]]) { await run(p, 5); await sim(p, (w, me, [x, z]) => { const c = w.state.actors.find((a) => a.kind === 'companion'); c.x = c.px = me.x + x; c.z = c.pz = me.z + z; w.emit({ type: 'bark', actorId: c.id, text: 'Hier haben Ritter gewohnt. Rechnet hinter jeder Ecke mit einem, der noch kämpft.' }); }, [dx, dz]); await run(p, 0.3); await sim(p, (w) => { const r = w.map.rooms.find((q) => q.type === 'combat'); w.emit({ type: 'room', what: 'enter', roomId: r.id }); });
      for (let i = 0; i < 14; i++) { await run(p, 0.07); const r = await p.evaluate(() => { const z = document.querySelector('.zone:not(.out)'), b = [...document.querySelectorAll('.bark')].find((e) => e.style.display !== 'none' && +(e.style.opacity || 1) > 0.2); if (!z || !b) return null; const g = document.createRange(); g.selectNodeContents(z); const p = g.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.left < q.right - 2 && p.right > q.left + 2 && p.top < q.bottom - 2 && p.bottom > q.top + 2; }); if (r !== null) seen++; if (r) hits.push(`${dx}/${dz} Bild ${i + 1}`); } }
    need(seen > 10 && hits.every((h) => +h.split(' ').at(-1) < 4), `Ortsname und Ruf getrennt (${seen} Bilder) ${hits.join(', ')}`); },
  /** Ein Gejagter fällt: Name und „Besiegt“ kommen im selben Augenblick wie seine letzten Worte und liegen nicht darauf; nur das erste Bild zählt nicht, da ist beides noch fast durchsichtig */
  hudLastWords: async (p) => { await play(p, 'woods'); await quiet(p); await sim(p, (w) => { w.step = () => {}; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(6500); await freeze(p); await run(p, 1); const hits = []; let seen = 0;
    for (const [dx, dz] of [[0, -1.5], [-1.5, -1], [-2, -2.5], [2, -2], [0, -4], [1.5, 1], [-3, 0]]) { await run(p, 9); await sim(p, (w, me, [x, z]) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); const b = w.spawnEnemy('raven_hunter', me.x + x, me.z + z, { level: 5 }); b.px = b.x; b.pz = b.z; w.state.run.bossId = b.id; window.__fall = () => { b.hp = 0; b.dead = true; w.emit({ type: 'bark', actorId: b.id, text: 'Keine Köder mehr, keine Jagd. Dann ist es wohl gut. Lasst nur meine Raben fliegen.' }); w.emit({ type: 'midboss', actorId: b.id, midboss: 'raven_hunter', what: 'down' }); }; }, [dx, dz]); await run(p, 0.3);
      const l = await p.evaluate(async () => { const out = []; window.__fall(); for (let i = 0; i < 40; i++) { window.__app.__step(1 / 30); await new Promise((r) => setTimeout(r, 33)); const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, z = [...document.querySelectorAll('.zone.fallen:not(.out)>*')].map(box), e = [...document.querySelectorAll('.bark')].find((q) => q.style.display !== 'none' && +(q.style.opacity || 1) > 0.2); if (!z.length || !e) { out.push(null); continue; } const q = box(e); out.push(z.some((r) => r.r - r.l > 1 && r.l < q.r - 2 && r.r > q.l + 2 && r.t < q.b - 2 && r.b > q.t + 2) ? `deckt ${JSON.stringify(q)}` : 'frei'); } return out; });
      seen += l.filter(Boolean).length; const n = l.filter((x) => x && x !== 'frei').length; if (n > 1) hits.push(`${dx}/${dz}: ${n} Bilder ab Bild ${l.findIndex((x) => x && x !== 'frei') + 1}`); }
    need(seen > 60 && !hits.length, `Letzte Worte neben dem Namen des Gefallenen (${seen} Bilder) ${hits.join(', ')}`); },
  /** Ein Auftrag über zwei Zeilen lässt Funde und Hinweis frei */
  hudLongGoal: async (p) => { await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== 'map')); await play(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.state.run.discovered = [0, 1, 2, 3]; const step = w.step.bind(w); w.step = () => { step(); w.state.run.objective = 'Beschützt das Schloss, bis das Tor offen ist · Welle 3 von 6 · Schloss 95 %'; }; }); await p.waitForFunction(() => document.querySelector('.hint.on'), null, { timeout: 30000 }); await spoils(p); await p.waitForTimeout(500);
    const l = await p.evaluate(() => { const o = document.querySelector('.objective').getBoundingClientRect(); return [...document.querySelectorAll('.fd,.hint.on')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < o.bottom - 1 && r.bottom > o.top + 1 && r.left < o.right - 1 && r.right > o.left + 1; }).map((e) => e.className); }); need(!l.length, `Funde und Hinweis unter dem Auftrag ${l.join(', ')}`); },
  /** Die Meldung zum Auftrag und die Wahl des Segens kommen im selben Augenblick: Die Meldung deckt die Überschrift nicht zu */
  hudGiftToast: async (p) => { await play(p); await quiet(p); await sim(p, (w, me) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.toast(me.id, 'Zwei Feuerschalen brennen. Das Licht hat Verlorene angelockt!', 'good'); }); await p.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), s = window.__app.session; offerBoons(s.world, s.localId, { extra: 1 }); }); await p.locator('.gift').first().waitFor(); await p.waitForTimeout(400);
    const l = await p.evaluate(() => { const t = document.querySelector('.toast')?.getBoundingClientRect(); return t ? [...document.querySelectorAll('.layer-modal h2,.layer-modal h2 ~ p,.gift h3,.gift p')].filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width && r.left < t.right - 2 && r.right > t.left + 2 && r.top < t.bottom - 2 && r.bottom > t.top + 2; }).map((e) => e.textContent.slice(0, 20)) : []; /* hinter der Wahl wartet sie (hud/herald.ts) */ }); need(!l.length, `Meldung liegt frei ${l.join(', ')}`); },
  /** Karte in der Expedition: einige Räume entdeckt, Partner und Ziel sichtbar */
  map: async (p, _v, region = 'woods') => { await play(p, region); await sim(p, (w, me) => {
    w.step = () => {}; const r = w.state.run, by = [...w.map.rooms].sort((a, b) => a.depth - b.depth), seen = by.slice(0, Math.ceil(by.length * 0.55)); r.discovered = seen.map((x) => x.id); r.cleared = seen.slice(1, 5).map((x) => x.id); r.time = 412; r.secrets = 1;
    const at = seen[Math.min(4, seen.length - 1)]; me.x = me.px = at.x; me.z = me.pz = at.z;
    r.goal = { x: seen[seen.length - 1].x, z: seen[seen.length - 1].z }; const c = w.state.actors.find((a) => a.kind === 'companion'); if (c) { c.x = c.px = at.x + 5; c.z = c.pz = at.z + 4; }
  }); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); },
  mapAll: async (p, v) => { await scenes.map(p, v, 'valtheris'); await sim(p, (w) => { w.state.run.discovered = w.map.rooms.map((r) => r.id); }); await p.waitForTimeout(800); },
  mapZoom: async (p, v) => { await scenes.map(p, v, 'sanctum'); const b = await p.locator('.map-view').boundingBox(); await p.locator('.map-tools button').nth(2).click(); await p.locator('.map-tools button').nth(0).click(); await p.waitForTimeout(500); await p.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4); await p.waitForTimeout(400); },
  mapHub: async (p) => { await play(p, 'hub'); await p.evaluate(() => window.__app.emit('panel', 'map')); await p.waitForTimeout(900); const bare = await p.evaluate(() => [...document.querySelectorAll('.pin.house')].filter((e) => e.querySelector('.pin-t')?.classList.contains('off')).map((e) => e.textContent.trim())); if (bare.length) throw new Error(`Häuser ohne Namen: ${bare.join(', ')}`); },
  hudEnd: async (p) => { await play(p); await sim(p, (w) => w.endRun(true)); await p.waitForTimeout(1200); },
  hudFail: async (p) => { await play(p, 'valtheris'); await sim(p, (w) => w.endRun(false)); await p.waitForTimeout(1200); },
  hudBossDown: async (p) => { await fight(p, 'valtheris'); await quiet(p); await p.waitForTimeout(4800); await sim(p, (w) => { w.emit({ type: 'bossDown', bossId: 'fallen_guardian' }); w.state.run.objective = 'Kehrt heim oder erkundet die Ruinen'; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); }); await p.waitForTimeout(900); },
};
/** Zu mehreren im gestellten Kampf. `at` rückt die Mitspieler, opts wie bei party() */
const crowd = async (p, n, opts = {}, cls = 'guardian') => { await fight(p, 'woods', cls); await quiet(p); await sim(p, (w) => { w.state.run.boons = {}; }); return party(p, n, opts); };
const pings = (p, ids) => sim(p, (w, me, l) => { l.forEach((id, i) => w.command(id, { cmd: 'ping', x: me.x + [2, -3, 1, -2][i % 4], z: me.z + [1.4, 1, -3, 3][i % 4] })); }, ids);
Object.assign(scenes, {
  /** Zu viert: verwundet, gefallen in der Nähe, getrennt; dazu Funde und Rufe */
  hudParty: async (p) => { await crowd(p, 4); await p.waitForTimeout(5200); await burst(p); await sim(p, (w) => { const l = w.state.actors.filter((a) => a.kind === 'player'); w.emit({ type: 'bark', actorId: l[1].id, text: 'Du blutest! Hinter mich, und trink einen Trank!' }); }); await still(p, 4); },
  /** Zwei Titel nacheinander: Der alte ist fort, bevor der neue zu lesen ist */
  hudTitleSwap: async (p) => {
    await fight(p, 'woods'); await quiet(p); await p.waitForTimeout(5200); await sim(p, (w) => { const r = w.map.rooms.filter((x) => x.type !== 'start'); w.emit({ type: 'room', roomId: r[0].id, what: 'locked' }); window.__next = () => w.emit({ type: 'bossPhase', bossId: 'hollow_stag', phase: 2 }); });
    await p.waitForTimeout(500); const both = await p.evaluate(() => new Promise((done) => { window.__next(); const from = performance.now(); let worst = 0, two = 0; const look = () => { const l = [...document.querySelectorAll('.titles .zone')].map((e) => Number(getComputedStyle(e).opacity)); if (l.length > 1) { two++; worst = Math.max(worst, Math.min(l[0], l[1])); } if (performance.now() - from < 2500) requestAnimationFrame(look); else done({ worst, two }); }; look(); }));
    need(both.two > 0 && both.worst < 0.25, `Titel wechseln ohne Überlagerung (höchstens ${both.worst.toFixed(2)} zugleich, ${both.two} Bilder)`);
  },
  /** Zu viert mit drei langen Fundnamen: Jede Karte umschließt ihre Schrift, keine liegt auf der nächsten */
  hudPartyFinds: async (p) => {
    await crowd(p, 4); await p.waitForTimeout(5200); const items = await p.evaluate(async () => { const { generateItem } = await import('/src/data/items/index.ts'), { Rng } = await import('/src/core/rng.ts'), l = []; for (let i = 1; l.length < 3; i++) { const it = generateItem(new Rng(i), { itemLevel: 30, classId: window.__app.character.classId, rarity: l.length === 1 ? 'rare' : 'uncommon' }); if (it.name.length > 21) l.push(it); } return l; });
    await sim(p, (w, me, l) => { for (const item of l) w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item }); }, items); await p.waitForTimeout(900);
    const bad = await p.evaluate(() => { const l = [...document.querySelectorAll('.feed .fd:not(.out)')].map((e) => ({ box: e.getBoundingClientRect(), in: [...e.children].map((c) => c.getBoundingClientRect()) })); return l.length < 2 ? ['zu wenige Zeilen'] : l.flatMap((r, i) => [...(r.in.some((c) => c.top < r.box.top - 1 || c.bottom > r.box.bottom + 1) ? [`Zeile ${i + 1} läuft über`] : []), ...(l[i + 1] && l[i + 1].box.top < r.box.bottom - 1 ? [`Zeile ${i + 1} liegt auf der nächsten`] : [])]); }); need(!bad.length, bad.join(', ') || 'Funde');
  },
  hudParty3: async (p) => { await crowd(p, 3, { states: ['ok', 'wounded'] }, 'arcanist'); await p.waitForTimeout(5200); await burst(p); await still(p, 4); },
  /** alle außerhalb des Bildes, einer davon gefallen; jeder hat eine Stelle markiert */
  hudPartyFar: async (p) => { const m = await crowd(p, 4, { states: ['ok', 'fallen', 'lost'] }); await sim(p, (w, me, ids) => { const at = [[-26, -6], [-22, 14], [8, 30]]; ids.forEach((id, i) => { const a = w.actor(id); a.x = a.px = me.x + at[i][0]; a.z = a.pz = me.z + at[i][1]; }); }, m.map((x) => x.id)); await p.waitForTimeout(4600); await pings(p, m.map((x) => x.id)); await sim(p, (w, me) => w.command(me.id, { cmd: 'ping', x: me.x + 2, z: me.z + 4 })); await p.waitForTimeout(900); },
  /** zwei Gefallene in Reichweite, dem einen wird schon geholfen */
  hudPartyDown: async (p) => { await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== 'revive')); const m = await crowd(p, 4, { states: ['fallen', 'fallen', 'ok'], at: [[-1.5, 0.4], [1.2, 1.4], [3.5, -2]] }); await p.evaluate(() => window.__app.updateSettings((s) => { s.hints = true; })); await sim(p, (w, _me, id) => { w.actor(id).revive = 0.45; }, m[1].id); await p.waitForTimeout(7600); },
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
      const w = (i / 12) * Math.PI * 2; await goalAt(p, Math.cos(w) * 30, Math.sin(w) * 30); await sim(p, (x) => { const c = x.state.actors.find((q) => q.kind === 'companion'); x.emit({ type: 'bark', actorId: c.id, text: 'Bleibt dicht bei mir. In diesem Nebel verläuft man sich nach drei Schritten.' }); }); await run(p, 1.2);
      const r = await p.evaluate(() => { const b = document.querySelector('.bark:not([style*="display: none"])')?.getBoundingClientRect(), g = document.querySelector('.beacon.goal'); if (!b?.width) return 'kein Ruf'; if (g.style.display === 'none') return 'still'; return [...g.querySelectorAll('.bc-f,.bc-d')].some((e) => { const q = document.createRange(); q.selectNodeContents(e); const c = e.className === 'bc-f' ? e.getBoundingClientRect() : q.getBoundingClientRect(); return c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 1 && c.bottom > b.top + 1; }) ? 'verdeckt' : 'frei'; });
      console.log('   ', i * 30, r); if (r === 'verdeckt') bad.push(i * 30);
    }
    if (bad.length) throw new Error('Ruf verdeckt Auftragsmarke bei ' + bad.join(', '));
  },
  /** Rufe am Bildrand: Die Sprecher laufen außen um das Bild und quer durch. Kein Ruf deckt Anzeigen oder Tasten, keiner springt, und man kann ihn lesen. */
  hudBarkEdge: (p, v) => barkEdge(p, v, 1), hudBarkEdgeFour: (p, v) => barkEdge(p, v, 4), hudBarkEdgeProlog: (p, v) => barkEdge(p, v, 1, true),
  mapParty: async (p, v) => {
    await scenes.map(p, v); const m = await party(p, 4, { states: ['ok', 'fallen', 'lost'] });
    await sim(p, (w, me, ids) => { const l = w.map.rooms.filter((r) => w.state.run.discovered.includes(r.id) && Math.hypot(r.x - me.x, r.z - me.z) > 12); ids.forEach((id, i) => { const a = w.actor(id), r = l[i]; a.x = a.px = r.x + 5; a.z = a.pz = r.z + 3; window.__app.emit('sim', { type: 'ping', playerId: id, x: r.x - 8, z: r.z - 7 }); }); }, m.map((x) => x.id)); await p.waitForTimeout(6000);
  },
});
async function barkEdge(p, v, n, prolog = false) {
  if (phone(v)) await notch(p); await quiet(p); await play(p); await sim(p, (w) => { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.step = () => {}; });
  if (n > 1) await party(p, n, { states: ['ok', 'ok', 'ok'] }); await freeze(p); await run(p, 7);
  const r = await p.evaluate(async ([first]) => {
    const a = window.__app, w = a.session.world, me = w.actor(a.session.localId), s = Math.sin(a.render.yaw), c = Math.cos(a.render.yaw), mates = w.state.actors.filter((q) => q !== me && q.team === 'heroes'), dt = 1 / 30, out = { over: {}, jumps: [], turns: [], dark: {}, hidden: 0, all: 0, worst: 0 };
    if (first) w.state.run.prolog = { ...(w.state.run.prolog ?? {}), step: 0 };
    /* Tausende Bilder am Stück stauen sich sonst in der Grafik, und die nächste Szene lädt minutenlang. Die Kamera steht, gemessen wird nur die Anzeige. */ a.render.frame = () => {};
    const put = (q, X, Y) => { const x = me.x - X * c - Y * s, z = me.z + X * s - Y * c; q.x = q.px = x; q.z = q.pz = z; };
    /* Wege in Metern, rechts und unten vom Helden */ const paths = { 'oben entlang': (t) => [-18 + t * 36, -13], 'oben hinaus': (t) => [-9, -2 - t * 22], 'oben links hinaus': (t) => [-3 - t * 20, -2 - t * 16], 'links entlang': (t) => [-20, -12 + t * 24], 'rechts entlang': (t) => [20, -12 + t * 24], 'unten entlang': (t) => [-18 + t * 36, 12], 'um den Helden': (t) => [Math.sin(t * 7) * 5, Math.cos(t * 7) * 4], 'pendelt am oberen Rand': (t) => [-7 + Math.sin(t * 12) * 2, -8 + Math.sin(t * 20) * 1.6] };
    const TEXT = 'Bleibt dicht bei mir. In diesem Nebel verläuft man sich nach drei Schritten.', HUD = '.vitals,.partner,.hud-party>*,.minimap,.hud-menu,.objective,.bossbar.on,.v-extra,.soc-key.on,.t-btn:not(.off),.t-stick-ring';
    for (const [name, at] of Object.entries(paths)) {
      const steps = 170 /* solange der lange Ruf steht */, last = new Map(), way = new Map(); mates.forEach((q, i) => { const [X, Y] = at(0); put(q, X + i * 3, Y + i); }); for (let k = 0; k < 40; k++) a.__step(0.2); mates.forEach((q, i) => w.emit({ type: 'bark', actorId: q.id, text: i ? 'Hier entlang! Ich höre schon Wasser.' : TEXT }));
      for (let k = 0; k < steps; k++) {
        const [X, Y] = at(k / 180); mates.forEach((q, i) => put(q, X + i * 3, Y + i)); a.__step(dt); if (k % 30 === 0) await new Promise((ok) => setTimeout(ok)); if (k < 6) continue;
        const bars = [...document.querySelectorAll(HUD)].map((e) => [e.classList[0] === 'pr' ? 'Gruppe' : e.className.toString().split(' ').slice(0, 2).join('.'), e.getBoundingClientRect(), e.matches('.t-btn,.t-stick-ring')]).filter((x) => x[1].width > 1);
        const barks = [...document.querySelectorAll('.bark')].filter((e) => e.style.display !== 'none'); out.all++; if (!barks.some((e) => +(e.style.opacity || 1) > 0.6)) { out.hidden++; out.dark[name] = (out.dark[name] ?? 0) + 1; }
        barks.forEach((e, i) => { if (+(e.style.opacity || 1) < 0.35) { last.delete(i); way.delete(i); return; } /* ausgeblendet umgezogen zählt nicht als Bewegung */ const b = e.getBoundingClientRect();
          for (const [id, q, round] of bars) { const x = Math.min(b.right, q.right) - Math.max(b.left, q.left), y = Math.min(b.bottom, q.bottom) - Math.max(b.top, q.top); if (x <= 5 || y <= 5) continue; if (round) { const mx = q.left + q.width / 2, my = q.top + q.height / 2; if (Math.hypot(Math.max(b.left, Math.min(b.right, mx)) - mx, Math.max(b.top, Math.min(b.bottom, my)) - my) > q.width / 2 - 5) continue; } const key = `${name}: ${id}`; out.over[key] = (out.over[key] ?? 0) + 1; }
          const was = last.get(i); if (was) { const d = Math.hypot(b.left + b.width / 2 - was[0], b.top + b.height / 2 - was[1]); out.worst = Math.max(out.worst, d); if (d > 45) out.jumps.push(`${name} ${k}: ${Math.round(d)}`); /* zurück, kaum dass sie weg war: hin und her */ const u = way.get(i) ?? { x: 0, k: 0, n: 0 }, vx = b.left + b.width / 2 - was[0]; if (Math.abs(vx) > 12) { if (u.x * vx < 0 && k - u.k < 20) out.turns.push(`${name} ${k}`); u.x = vx; u.k = k; way.set(i, u); } } last.set(i, [b.left + b.width / 2, b.top + b.height / 2]); });
      }
    }
    mates.forEach((q, i) => put(q, -9 + i * 5, -16)); for (let k = 0; k < 40; k++) a.__step(0.2); mates.forEach((q, i) => w.emit({ type: 'bark', actorId: q.id, text: i ? 'Hier entlang! Ich höre schon Wasser.' : TEXT })); for (let k = 0; k < 30; k++) a.__step(dt); // fürs Bild: alle oben hinaus
    return out;
  }, [prolog]);
  const over = Object.entries(r.over); console.log(`    verdeckt ${over.map(([k, x]) => `${k} (${x})`).join(', ') || 'nichts'}; Sprünge ${r.jumps.slice(0, 8).join(', ') || 'keine'}; weiteste Bewegung ${Math.round(r.worst)}; hin und her ${r.turns.slice(0, 8).join(', ') || 'nie'}; ohne Ruf ${r.hidden} von ${r.all} ${JSON.stringify(r.dark)}`);
  need(!over.length && !r.jumps.length && r.turns.length < 3 * Math.min(3, Math.max(1, n - 1)) && r.hidden < r.all * 0.1, 'Rufe am Bildrand liegen frei, stehen ruhig und sind zu lesen');
}
const ALL = ['move', 'attack', 'heavy', 'dodge', 'abilities', 'potion', 'interact', 'block', 'revive', 'ultimate', 'inventory', 'map', 'target', 'mark'];
const hintAt = async (p, id) => {
  await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== id)); await fight(p); await party(p, 3, { states: ['ok', 'ok'] });
  await sim(p, (w, me, h) => { if (h === 'mark') { w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.state.run.discovered = [0, 1, 2, 3]; } }, id); await p.waitForTimeout(5200);
  await sim(p, (w, me, h) => { const foe = w.state.actors.find((a) => a.team === 'foes'); for (let i = 0; i < 7; i++) { if (h === 'target') w.emit({ type: 'death', actorId: 0, killerId: me.id, kind: 'enemy', defId: 'lost', x: 0, z: 0, elite: false, boss: false }); if (h === 'block') w.emit({ type: 'hit', srcId: foe.id, dstId: me.id, x: me.x, z: me.z, amount: 9, crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }); } }, id); await p.waitForTimeout(2600);
};
/** Was der Anzeige liegt auf Joystick oder Tasten? Kreise zählen als Kreise, freistehende Schrift nach ihren Zeilen. */
const clash = (p) => p.evaluate(() => {
  const root = document.querySelector('#ui'), discs = [...root.querySelectorAll('.t-btn:not(.off),.t-stick-ring')].map((e) => { const r = e.getBoundingClientRect(); return { n: e.className.split(' ').slice(0, 2).join('.'), x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }).filter((d) => d.r > 1), out = [];
  const seen = (e) => { for (let q = e; q && q !== root; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  for (const e of root.querySelectorAll('.hud :is(.v-crest,.vb,.st,.hp-crest,.hp-name,.hp-note,.p-name,.p-note,.fd,.minimap,.hud-btn,.hud-ping,.objective,.linkbar,.bb-head h3,.bb-bar,.bb-poise,.sealrow,.bb-light,.hint,.zone,.bark,.bc-f,.bc-d,.downmark b,.dn-dial,.downed h2,.downed p,.wt)')) {
    if (!seen(e)) continue; let list = [e.getBoundingClientRect()]; if (e.matches('.bc-d,.hp-name,.hp-note,.downed p,.downed h2')) { const g = document.createRange(); g.selectNodeContents(e); const own = list[0]; list = [...g.getClientRects()].map((q) => ({ left: Math.max(q.left, own.left), right: Math.min(q.right, e.matches('.hp-name') ? own.right : q.right), top: q.top, bottom: q.bottom, width: q.width })); }
    for (const r of list) for (const d of discs) if (r.width > 1 && Math.hypot(Math.max(r.left, Math.min(r.right, d.x)) - d.x, Math.max(r.top, Math.min(r.bottom, d.y)) - d.y) < d.r - 1) out.push(`${e.className.split(' ')[0] || e.tagName} „${e.textContent.trim().slice(0, 18)}“ auf ${d.n}`);
  }
  return [...new Set(out)];
});
const clear = async (p, what) => { const l = await clash(p); need(!l.length, `${what}: nichts liegt auf Joystick oder Tasten${l.length ? ' – ' + l.join('; ') : ''}`); };
const rowsLow = async (p, v) => { const hs = await p.evaluate(() => [...document.querySelectorAll('.hp-row')].filter((e) => e.offsetHeight).map((e) => Math.max(e.offsetHeight, e.scrollHeight))); need(hs.length > 0 && (!v.touch || hs.every((x) => x <= (Math.min(v.width, v.height) < 500 ? 28 : 36))), `Gruppenzeilen ${hs.join(', ')} px hoch`); };
const LONG = ['Schattenwanderer', 'Morgendämmerung', 'Kerzenflüsterin'], dieMe = (p) => sim(p, (w, me) => { me.downed = me.dead = true; me.hp = 0; me.bleedout = 0; me.shield = 0; me.statuses = []; }), lieMe = (p, revive = 0) => sim(p, (w, me, r) => { me.downed = true; me.hp = 0; me.bleedout = 31; me.shield = 0; me.statuses = []; me.revive = r; }, revive);
const spoils = (p) => sim(p, (w, me) => { w.emit({ type: 'reward', playerId: me.id, xp: 26 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'gold', amount: 40 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: { name: 'Eidbrecher des Winters', slot: 'weapon', weapon: 'hammer', rarity: 'legendary', base: [], affixes: [], upgrade: 0 } }); });
const watchable = (p) => p.evaluate(() => { const r = window.__app.render; window.__watch = []; const real = r.watch.bind(r); r.watch = (id) => { window.__watch.push(id); real(id); }; });
/** Leeres Feld, stehende Welt */
const calmField = (p) => sim(p, (w) => { w.step = () => {}; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); w.state.run.goal = null; });
const crowd4 = async (p, states = ['fallen', 'ok', 'ok']) => { const m = await party(p, 4, { states, hold: false, at: [[2, 2], [-2, -2], [-2, 2]] }); await run(p, 0.5); return m.map((x) => x.id); };
/** Den ersten Gefährten fallen lassen: `r` Meter entfernt, Richtung `k` von 16 */
const ringAt = async (p, r, k) => { await sim(p, (w, me, [d, t]) => { const c = w.state.actors.find((a) => a.kind === 'companion' || (a.kind === 'player' && a !== me)); c.x = c.px = me.x + Math.cos(t) * d; c.z = c.pz = me.z + Math.sin(t) * d; c.downed = true; c.dead = false; c.hp = 0; c.bleedout = 24; c.revive = 0; c.statuses = []; }, [r, (k / 16) * Math.PI * 2]); await run(p, 0.5); };
/** Zählt Ringe und Pfeile an 64 Stellen und prüft, dass kein sichtbares Zeichen auf Tasten oder festen Tafeln liegt. */
const ringRound = async (p, who) => {
  for (const mirrored of [false, true]) {
    await p.evaluate((m) => window.__app.updateSettings((s) => { s.touch.mirrored = m; }), mirrored); await run(p, 0.6); const none = [], hit = []; let rings = 0, arrows = 0, wide = 0, where = '';
    for (let r = 2.5; r <= 7; r += 1.5) for (let k = 0; k < 16; k++) {
      await ringAt(p, r, k); const q = await p.evaluate(() => {
        const a = window.__app, w = a.session.world, me = w.actor(a.session.localId), c = w.state.actors.find((x) => x.downed && x !== me), s = a.render.worldToScreen(c.x, 0.9, c.z), on = (e) => e.style.display !== 'none', ring = [...document.querySelectorAll('.downmark')].find(on), arrow = [...document.querySelectorAll('.beacon.ally.edge')].some(on), out = { x: Math.round(s.x), y: Math.round(s.y), ring: !!ring, arrow, far: 0, hit: '' };
        if (ring) { const b = ring.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, R = b.width / 2; out.far = Math.hypot(x - s.x, y - s.y); for (const e of document.querySelectorAll('.t-btn:not(.off),.t-stick-ring')) { const d = e.getBoundingClientRect(); if (d.width > 1 && Math.hypot(d.left + d.width / 2 - x, d.top + d.height / 2 - y) < d.width / 2 + R * 0.6) out.hit = e.className; } for (const e of document.querySelectorAll('.hud :is(.vitals,.partner,.hp-row,.minimap,.hud-menu,.hud-ping.on,.objective)')) { const d = e.getBoundingClientRect(); if (d.width > 1 && x + R * 0.6 > d.left && x - R * 0.6 < d.right && y + R * 0.6 > d.top && y - R * 0.6 < d.bottom) out.hit = e.className; } }
        return out;
      });
      if (q.ring) rings++; if (q.arrow) arrows++; if (q.far > wide) { wide = q.far; where = `${q.x},${q.y}`; } if (!q.ring && !q.arrow) none.push(`${r} m bei ${q.x},${q.y}`); if (q.hit) hit.push(`${q.x},${q.y} auf ${q.hit}`);
    }
    need(!none.length && !hit.length, `${who}${mirrored ? ', gespiegelt' : ''}: ${rings} Ringe, ${arrows} Pfeile, größter Versatz ${Math.round(wide)} px bei ${where} ${none.join('; ')} ${hit.join('; ')}`);
  }
  await p.evaluate(() => window.__app.updateSettings((s) => { s.touch.mirrored = false; })); await run(p, 0.6);
};
/** Gefallene genau unter Ultimate, Waffe und Joystick legen */
const under = (p) => p.evaluate(() => {
  const a = window.__app, w = a.session.world, me = w.actor(a.session.localId), l = w.state.actors.filter((x) => x.downed && x !== me); ['.t-ult', '.t-attack,.t-btn.big,.t-btn', '.t-stick-ring'].forEach((q, i) => {
    const b = document.querySelector(q)?.getBoundingClientRect(); if (!b || !l[i]) return; const x = b.left + b.width / 2, y = b.top + b.height / 2; let best = 1e9, at = null; for (let u = -12; u <= 12; u += 0.25) for (let v = -12; v <= 12; v += 0.25) { const s = a.render.worldToScreen(me.x + u, 0.9, me.z + v), d = Math.hypot(s.x - x, s.y - y); if (d < best) { best = d; at = [me.x + u, me.z + v]; } } l[i].x = l[i].px = at[0]; l[i].z = l[i].pz = at[1];
  });
});
/** Sichtbare Randpfeile: Scheibe, Beschriftung und Spitze gegen Tasten, Laufzeit, Menü und Tafeln */
const TIPS = () => {
  const on = (e) => e.style.display !== 'none', l = [...document.querySelectorAll('.beacon.ally')], bad = [], discs = [...document.querySelectorAll('.t-btn:not(.off),.t-stick-ring')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1), rects = [...document.querySelectorAll('.hud :is(.hud-ping.on,.hud-btn,.minimap,.vitals,.hp-row,.objective,.bossbar.on)')].map((e) => [e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width > 1);
  for (const b of l.filter(on)) { const c = b.querySelector('.bc-f').getBoundingClientRect(), svg = b.querySelector('.bc-p svg'), path = svg.querySelector('path'), pts = [[c.left + 1, c.top + c.height / 2], [c.right - 1, c.top + c.height / 2], [c.left + c.width / 2, c.top + 1], [c.left + c.width / 2, c.bottom - 1]], m = path.getScreenCTM(), t = new DOMPoint(39, 20).matrixTransform(m); pts.push([t.x, t.y]);
    for (const [x, y] of pts) { for (const d of discs) if (Math.hypot(d.left + d.width / 2 - x, d.top + d.height / 2 - y) < d.width / 2 - 1) bad.push('Taste'); for (const [n, r] of rects) if (x > r.left && x < r.right && y > r.top && y < r.bottom) bad.push(n); } }
  return { hidden: l.filter((e) => !on(e)).length, fallen: +l.some((e) => !on(e) && e.querySelector('.bc-s').style.display !== 'none'), bad };
};
Object.assign(scenes, {
  /** Selbst tot, die anderen kämpfen: ohne `render.watch` nur Auskunft, mit ihm auch Wechseln per Tab und Tippen */
  hudWatch: async (p) => { await p.evaluate(() => { window.__app.render.watch = undefined; }); await crowd(p, 4, { states: ['ok', 'fallen', 'ok'], at: [[6, 3], [9, 1], [-20, 8]] }); await dieMe(p); await p.waitForTimeout(5200); need(await p.locator('.wt.on').count() === 1, 'Tafel „Gefallen“ steht'); need(!(await p.locator('.wt-next').isVisible()), 'ohne Kamerawahl kein Wechseln'); },
  hudWatchTurn: async (p, v) => {
    await watchable(p); const m = await crowd(p, 4, { states: ['ok', 'wounded', 'ok'], names: LONG }); await dieMe(p); await p.waitForTimeout(4200); const who = () => p.locator('.wt-who b').textContent(), a = await who();
    if (v.touch) await p.locator('.wt-next').tap(); else await p.keyboard.press('Tab'); await p.waitForTimeout(500); const b = await who(), sent = await p.evaluate(() => window.__watch); need(a === LONG[0] && b === LONG[1] && sent.at(-1) === m[1].id, `gewechselt von ${a} zu ${b}`); need(!(await p.locator('[data-panel]').count()), 'kein Fenster ging auf');
    if (!v.touch) { await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(300); need(await who() === a, 'Umschalt+Tab geht zurück'); await sim(p, (w, me) => { me.dead = me.downed = false; me.hp = 200; }); await p.waitForTimeout(500); await p.keyboard.press('Tab'); await p.waitForTimeout(500); need(await p.locator('[data-panel=inventory]').count() === 1, 'lebend öffnet Tab wieder das Inventar'); await p.keyboard.press('Tab'); await dieMe(p); await p.waitForTimeout(600); }
  },
  /** Die Zeilen in allen Zuständen: Schild und volle Ultimate, wird aufgerichtet, getrennt mit Restzeit (die gibt es nur für einen miterlebten Abbruch) */
  hudRows: async (p, v) => { const m = await crowd(p, 4, { states: ['ok', 'fallen', 'ok'], names: LONG }); await sim(p, (w, me, l) => { const a = w.actor(l[0]), b = w.actor(l[1]); a.shield = a.stats.maxHp * 0.3; a.hp = a.stats.maxHp * 0.6; a.ult = 100; b.revive = 0.4; }, m.map((x) => x.id)); await p.waitForTimeout(4600); await mate(p, m.at(-1).name, { online: false }); await p.waitForTimeout(600); need(/noch etwa 3\s?min/.test(await p.locator('.hud-party').innerText()), 'Restzeit des Getrennten'); await rowsLow(p, v); if (v.touch) await clear(p, 'Zeilen'); },
  /** Einer in der Welt, einer ist noch in der Zuflucht */
  hudAway: async (p) => { await crowd(p, 2, { states: ['ok'] }); await mate(p, 'Elowen', {}); await p.waitForTimeout(5200); need(await p.locator('.hp-row:visible').count() === 2 && !(await p.locator('.partner').isVisible()), 'zwei Zeilen statt großer Tafel'); need(/Elowen\s+In der Zuflucht/.test(await p.locator('.hud-party').innerText()), 'Elowen ist in der Zuflucht'); },
  /** Ein dritter Platz ist getrennt und hat keine Figur: Die Tafel des Verbundenen bleibt unberührt */
  hudThirdLost: async (p) => { await crowd(p, 2, { states: ['ok'] }); await mate(p, 'Elowen', { online: false, inRun: true }); await p.waitForTimeout(5200); need(!/Getrennt/.test(await p.locator('.partner').innerText()), 'Nyx gilt nicht als getrennt'); need(/Elowen\s+Getrennt/.test(await p.locator('.hud').innerText()), 'Elowen steht als getrennt in der Gruppe'); need(!(await p.locator('.linkbar.on').count()), 'und nicht noch einmal in der Leiste'); },
  /** Ich liege, lange Namen: drei könnten helfen, dann hilft einer von zweien, die daneben stehen: kein Name */
  hudLieLong: async (p) => { await crowd(p, 4, { states: ['ok', 'ok', 'ok'], names: LONG, at: [[-1.2, 0.6], [1.2, 0.8], [5, -3]] }); await lieMe(p); await p.waitForTimeout(5200); await clear(p, 'Am Boden'); await lieMe(p, 0.45); await p.waitForTimeout(700); await clear(p, 'wird aufgerichtet'); need(await p.locator('.dn-text p').textContent() === 'Du wirst aufgerichtet', 'kein Name ohne Gewissheit'); },
  /** Zu zweit, gespiegelt und nicht: die große Tafel des einen Gefährten */
  hudPairFit: async (p) => { await crowd(p, 2, { states: ['fallen'], names: LONG }); await p.waitForTimeout(5000); for (const m of [false, true]) { await p.evaluate((x) => window.__app.updateSettings((s) => { s.touch.mirrored = x; }), m); await p.waitForTimeout(700); await spoils(p); await p.waitForTimeout(500); await clear(p, m ? 'zu zweit, gespiegelt' : 'zu zweit'); } const off = await p.evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('.p-note')); const r = g.getBoundingClientRect(); return Math.max(-r.left, r.right - innerWidth); }); need(off <= 0, 'Zustand ganz im Bild'); await sim(p, (w, me) => { const a = w.state.actors.find((x) => x.kind === 'player' && x !== me); a.statuses = ['burn', 'haste', 'fortify'].map((id) => ({ id, t: 3, dur: 5, stacks: 1, srcId: 0, value: 1 })); }); await p.waitForTimeout(400); },
  hudLieOne: async (p) => { await crowd(p, 4, { states: ['ok', 'dead', 'lost'], names: LONG }); await lieMe(p); await p.waitForTimeout(5200); await clear(p, 'ein Helfer'); },
  /** Volle Lage zu viert: Boss oder Auftrag, drei Funde, Zustände. Jede Lage wird vermessen, auch gespiegelt. */
  hudPartyFit: async (p, v) => {
    await crowd(p, 4, { names: LONG }); await p.waitForTimeout(5000); const turnTo = (m) => p.evaluate((x) => window.__app.updateSettings((s) => { s.touch.mirrored = x; }), m);
    for (const m of [true, false]) { await turnTo(m); await p.waitForTimeout(600); await spoils(p); await p.waitForTimeout(500); await clear(p, `Auftrag${m ? ', gespiegelt' : ''}`); await rowsLow(p, v); }
    await boss(p, 2); await p.waitForTimeout(3200); for (const m of [true, false]) { await turnTo(m); await p.waitForTimeout(600); await spoils(p); await p.waitForTimeout(500); await clear(p, `Boss${m ? ', gespiegelt' : ''}`); }
  },
  /** Pfeile in zwölf Richtungen, während der Boss spricht: verdeckt oder auf Tasten liegt keiner */
  hudPartyArrows: async (p) => {
    const m = await crowd(p, 4, { states: ['ok', 'fallen', 'ok'] }); await boss(p, 2); await p.waitForTimeout(3600); await freeze(p); let hidden = 0;
    for (let i = 0; i < 12; i++) {
      await sim(p, (w, me, [ids, k]) => { ids.forEach((id, j) => { const a = w.actor(id), t = ((k + j * 0.6) / 12) * Math.PI * 2; a.x = a.px = me.x + Math.cos(t) * 26; a.z = a.pz = me.z + Math.sin(t) * 26; }); const b = w.state.actors.find((q) => q.boss); w.emit({ type: 'bark', actorId: b.id, text: 'Niemand verlässt meinen Wald! Niemand verrät Karhaz, wo der Splitter ist!' }); }, [m.map((x) => x.id), i]); await run(p, 0.9); await clear(p, `Richtung ${i * 30}`);
      hidden += await p.evaluate(() => { const b = [...document.querySelectorAll('.bark')].find((e) => e.style.display !== 'none' && e.style.opacity !== '0')?.getBoundingClientRect(), l = [...document.querySelectorAll('.beacon.ally')]; if (b) for (const a of l) if (a.style.display !== 'none') { const c = a.querySelector('.bc-f').getBoundingClientRect(); if (c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 1 && c.bottom > b.top + 1) throw new Error('Ruf verdeckt Pfeil'); } return l.filter((a) => a.style.display === 'none').length; });
    }
    console.log('    Pfeile ohne Platz:', hidden, 'von 36');
  },
  /** Zwei Siegel außerhalb des Bildes, während der Boss spricht: Die Siegelpfeile stehen, der Ruf weicht */
  hudSealArrows: async (p) => {
    await crowd(p, 4, { states: ['ok', 'ok', 'ok'] }); await boss(p, 2); await sim(p, (w, me) => { for (const k of [1, -1]) w.spawnZone({ look: 'oath', element: 'physical', team: 'heroes', ownerId: 1, x: me.x + 24 * k, z: me.z, shape: { k: 'circle', r: 2 }, arm: 0, life: 60, tags: ['seal'], progress: 0.2 }); }); await p.waitForTimeout(3600); await freeze(p); let shown = 0;
    for (let i = 0; i < 8; i++) {
      await sim(p, (w, me, k) => { const t = (k / 8) * Math.PI * 2; w.state.zones.filter((z) => z.tags.includes('seal')).forEach((z, j) => { z.x = me.x + Math.cos(t + j * 2.4) * 24; z.z = me.z + Math.sin(t + j * 2.4) * 24; }); const b = w.state.actors.find((q) => q.boss); w.emit({ type: 'bark', actorId: b.id, text: 'Gleich leuchten zwei Siegel auf! Haltet beide, dann bin ich wehrlos!' }); }, i); await run(p, 0.9); await clear(p, `Siegel ${i * 45}`);
      shown += await p.evaluate(() => { const b = [...document.querySelectorAll('.bark')].find((e) => e.style.display !== 'none' && e.style.opacity !== '0')?.getBoundingClientRect(), l = [...document.querySelectorAll('.beacon.oath')].filter((e) => e.style.display !== 'none'); for (const a of l) { const c = a.querySelector('.bc-f').getBoundingClientRect(); if (b && c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 1 && c.bottom > b.top + 1) throw new Error(`Ruf verdeckt Siegelpfeil: ${[b, c].map((r) => [r.left, r.top, r.right, r.bottom].map(Math.round).join()).join(' / ')}, ${[...document.querySelectorAll('.bark')].filter((e) => e.style.display !== 'none').map((e) => `${e.className} ${e.style.opacity}`).join(' ')}`); } return l.length; });
    }
    need(shown >= 14, `Siegelpfeile gezeigt: ${shown} von 16`);
  },
  /** Ein anderer hilft Nyx auf, ich stehe daneben: Der Rat zum Aufrichten verbraucht sich nicht und kommt beim nächsten Sturz wieder */
  hudReviveHint: async (p) => {
    await p.evaluate((l) => window.__app.updateSettings((s) => { s.seenHints = l; }), ALL.filter((x) => x !== 'revive')); const m = await crowd(p, 4, { states: ['fallen', 'ok', 'ok'], at: [[4, 1], [4.6, 1.6], [-6, -2]] }), nyx = m[0].id, on = () => p.locator('.hint.on').count(), seen = async () => { await p.evaluate(() => window.__app.emit('paused', true)); await p.waitForTimeout(900); /* gesichert wird erst, wenn die Rast wirklich steht */ return p.evaluate(() => (window.__app.settings.seenHints ?? []).includes('revive')); };
    await p.evaluate(() => window.__app.updateSettings((s) => { s.hints = true; })); await freeze(p); await run(p, 9); need(await on() === 1, 'der Rat erscheint: ' + await p.locator('.hint').textContent());
    await sim(p, (w, _me, id) => { w.actor(id).revive = 0.4; }, nyx); await run(p, 1); need(!(await on()), 'er weicht, sobald jemand hilft'); await sim(p, (w, _me, [id, by]) => { const a = w.actor(id); a.revive = 0; a.downed = false; a.hp = 90; w.emit({ type: 'revived', actorId: id, byId: by }); }, [nyx, m[1].id]); await run(p, 1);
    await sim(p, (w, _me, id) => { const a = w.actor(id); a.downed = true; a.hp = 0; a.bleedout = 40; }, nyx); await run(p, 4); need(await on() === 1, 'beim nächsten Sturz steht er wieder da'); await sim(p, (w, me, id) => { const a = w.actor(id); a.downed = false; a.hp = 90; w.emit({ type: 'revived', actorId: id, byId: me.id }); }, nyx); await run(p, 0.5);
    await sim(p, (w, _me, id) => { const a = w.actor(id); a.downed = true; a.hp = 0; a.bleedout = 40; }, nyx); await run(p, 3); need(!(await on()), 'danach schweigt er'); need(await seen(), 'selbst geholfen: gelernt');
  },
  /** Gefallene rundum im Bild, 2,5 bis 7 m entfernt: Jeder hat einen Ring, der auf nichts Festem liegt, oder draußen einen Randpfeil. Allein und zu viert, auch gespiegelt. */
  hudFallenRound: async (p) => { await fight(p); await quiet(p); await calmField(p); await p.waitForTimeout(4800); await freeze(p); await ringRound(p, 'allein'); await crowd4(p); await ringRound(p, 'zu viert'); await ringAt(p, 2.5, 5); },
  /** Zwei Gefallene unter den Tasten, einer frei: Ringe weichen mit Spitze aus */
  hudFallenKeys: async (p) => { await fight(p); await quiet(p); await calmField(p); await p.waitForTimeout(4800); await freeze(p); await crowd4(p, ['fallen', 'fallen', 'fallen']); await under(p); await run(p, 1.2); await clear(p, 'Gefallene unter Tasten'); },
  /** Loslassen: Ring, Zeile und Tafel fallen sofort auf die Blutungszeit zurück */
  hudLetGo: async (p) => {
    const m = await crowd(p, 4, { states: ['fallen', 'ok', 'ok'], at: [[1.3, 0.4], [1.6, 1.2], [-1, -1.6]] }), set = (r) => sim(p, (w, me, [id, v]) => { w.actor(id).revive = v; if (me.downed) me.revive = v; }, [m[0].id, r]), row = () => p.locator('.hp-row').first().innerText(); await p.waitForTimeout(4800); await freeze(p);
    await set(0); await run(p, 0.3); await set(0.2); await run(p, 0.3); need(/Wird aufgerichtet/.test(await row()), 'steigend: wird aufgerichtet'); await set(0.12); await run(p, 0.3); need(/Am Boden, noch 19/.test(await row()) && !(await p.locator('.downmark.helped').count()), 'sinkend: am Boden mit Restzeit');
    await lieMe(p, 0); await run(p, 0.3); await set(0.2); await run(p, 0.3); need(await p.locator('.downed.helped').count() === 1, 'ich werde aufgerichtet'); await set(0.12); await run(p, 0.3); need(!(await p.locator('.downed.helped').count()) && !/richtet dich|aufgerichtet/.test(await p.locator('.downed').innerText()), 'losgelassen: ' + (await p.locator('.downed p').textContent()));
  },
  /** Große Schrift, drei Gefährten rundum: Kein Pfeil samt Spitze liegt auf Laufzeit, Menü oder Tasten */
  hudArrowTips: async (p) => {
    await fight(p); await quiet(p); await calmField(p); await p.waitForTimeout(4800); await freeze(p); const ids = await crowd4(p, ['ok', 'fallen', 'ok']); let hidden = 0, fallen = 0; const bad = [];
    for (const lead of [false, true]) { if (lead) { await boss(p, 2); await run(p, 4); } for (let i = 0; i < 16; i++) {
      await sim(p, (w, me, [l, k]) => l.forEach((id, j) => { const a = w.actor(id), t = ((k + j * 1.1) / 16) * Math.PI * 2; a.x = a.px = me.x + Math.cos(t) * 26; a.z = a.pz = me.z + Math.sin(t) * 26; }), [ids, i]); await run(p, 0.8); const r = await p.evaluate(TIPS); hidden += r.hidden; fallen += r.fallen; bad.push(...r.bad.map((x) => `${i}: ${x}`));
    } }
    console.log('    Pfeile ohne Platz:', hidden, 'von 96, davon zum Gefallenen', fallen); need(!bad.length, 'Pfeile und Spitzen liegen frei ' + bad.join('; '));
  },
  /** Einem Gefallenen wird geholfen, zwei stehen dabei; Verbindung mit Laufzeit */
  hudHelpTogether: async (p) => { const m = await crowd(p, 4, { states: ['fallen', 'ok', 'ok'], at: [[1.3, 0.4], [1.6, 1.2], [-6, -2]] }); await sim(p, (w, _me, id) => { w.actor(id).revive = 0.5; }, m[0].id); await p.waitForTimeout(5200); },
});
export default scenes;
