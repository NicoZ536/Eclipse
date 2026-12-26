/** Gemeinsame Schritte der Szenarien. */
export const char = (page, cls = 'guardian', lvl = 7) => page.evaluate(([c, l]) => { const a = window.__app, x = a.createCharacter({ guardian: 'Torvald', shade: 'Nyx', arcanist: 'Elowen', soulcaller: 'Morwen' }[c], c); x.level = l; x.stats = { kills: 412, bosses: 3, runs: 9, victories: 6, deaths: 4 }; x.playTime = 15300; }, [cls, lvl]);
export const go = (page, s) => page.evaluate((x) => window.__app.go(x), s);
/** Reicher Spielstand: Vorräte, Regionen, Gebäude, Ausrüstung und 24 Gegenstände in allen Seltenheiten. */
export const rich = (page) => page.evaluate(() => {
  const a = window.__app, p = a.profile, c = a.character, R = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'], S = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'];
  const W = { guardian: ['sword_shield', 'hammer', 'greatsword'], shade: ['daggers', 'shortsword', 'shadowblades'], arcanist: ['staff', 'runefocus', 'crystal'], soulcaller: ['soulstaff', 'totem', 'cursedbook'] }[c.classId];
  Object.assign(p.resources, { gold: 12480, essence: 640, shards: 87, moonwood: 214, valtherite: 96, tidepearl: 41, emberglass: 12, voidcore: 3 });
  p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum']; p.story.unlockedDifficulties = ['wanderer', 'veteran']; p.story.bosses = { hollow_stag: 'veteran', fallen_guardian: 'wanderer' }; Object.assign(p.hub.buildings, { smithy: 2, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 });
  c.attributePoints = 5; c.talentPoints = 4;
  const mk = (i, slot, r) => ({ uid: 'u' + i, baseId: 'x', name: ['Klinge der Glut', 'Gruftwacht', 'Nebelhaube', 'Panzer des Eidbrechers', 'Griffe', 'Aschbeine', 'Stiefel der Stille', 'Mondanhänger', 'Reif des Orakels'][S.indexOf(slot)] + (i % 3 ? '' : ' des ewigen Winters'), slot, rarity: R[r], itemLevel: 3 + i, weapon: slot === 'weapon' ? W[i % 3] : undefined, classId: slot === 'weapon' || slot === 'offhand' ? c.classId : null, base: [{ stat: slot === 'weapon' ? 'power' : 'armor', value: 12 + i * 2 }], affixes: [{ stat: 'critChance', value: 0.032 }, { stat: 'strength', value: 8 + i }, { stat: 'elem_fire', value: 0.12 }, { stat: 'maxHp', value: 45 }].slice(0, r + 1), legendary: r > 3 ? { id: 'lg_fallen_king', value: 80 } : null, upgrade: i % 4, locked: i % 7 === 0, isNew: i % 5 === 0 });
  c.equipment = { weapon: mk(100, 'weapon', 3), chest: mk(101, 'chest', 2), helm: mk(102, 'helm', 1), ring1: mk(103, 'ring', 4), boots: mk(104, 'boots', 0) }; for (const k in c.equipment) c.equipment[k].itemLevel = 9;
  c.inventory = Array.from({ length: 24 }, (_, i) => mk(i, S[i % 9], (i * 5) % 6)); p.hub.market.items = c.inventory.slice(0, 6).map((x, i) => ({ item: { ...x, uid: 'm' + i }, price: 120 * (i + 1), sold: i === 2 }));
});
/** Startet Zuflucht oder Expedition und lässt die Welt kurz laufen. */
export const play = async (page, region = 'woods', cls = 'guardian', lvl = 7) => {
  await char(page, cls, lvl); await rich(page); await page.evaluate((r) => { const a = window.__app; if (r === 'hub') a.enterHub(); else a.startExpedition(r, 'wanderer'); }, region); await page.waitForFunction(() => window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60000 }); await page.waitForTimeout(700);
};
/** Zugriff auf die lokale Simulation: fn(world, spieler) – nur Entwicklung. */
export const sim = (page, fn, arg) => page.evaluate(([f, x]) => { const w = window.__app.session.world, me = w.actor(window.__app.session.localId); return new Function('w', 'me', 'arg', `return (${f})(w, me, arg)`)(w, me, x); }, [fn.toString(), arg]);
/** Echte Mehrfingerberührung über das DevTools-Protokoll. */
export async function fingers(page) {
  const c = await page.context().newCDPSession(page), on = new Map(), point = (id, [x, y]) => ({ id, x, y, radiusX: 8, radiusY: 8, force: 1 }), send = (type) => c.send('Input.dispatchTouchEvent', { type, touchPoints: [...on].map(([id, q]) => point(id, q)) });
  const f = {
    down: (id, x, y) => { on.set(id, [x, y]); return send('touchStart'); },
    move: async (id, x, y, steps = 5) => { const [a, b] = on.get(id); for (let i = 1; i <= steps; i++) { on.set(id, [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps]); await send('touchMove'); await page.waitForTimeout(12); } },
    /** `touchEnd` nennt den abgehobenen Finger, alle übrigen bleiben liegen. */
    up: async (id) => { const q = on.get(id); on.delete(id); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: on.size ? [point(id, q)] : [] }); },
    tap: async (id, x, y, ms = 40) => { await f.down(id, x, y); await page.waitForTimeout(ms); await f.up(id); },
  };
  return f;
}
/** Prüfung mit Protokoll; shots.mjs meldet den Fehler. */
export const need = (ok, text) => { if (!ok) throw new Error('Prüfung: ' + text); console.log('   ok ', text); };
/** Mitte des ersten passenden Elements */
export const mid = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); if (!b) throw new Error('fehlt: ' + sel); return [b.x + b.width / 2, b.y + b.height / 2]; };
/**
 * Zu mehreren: stellt n−1 Mitspieler der übrigen Klassen in die laufende Welt (Figuren wie im echten Spiel gebaut) und setzt die Gruppe im Nachbau (window.__social).
 * Erst play(page, …), dann party(page, 4). Ohne laufende Welt wird nur die Gruppe gesetzt; nach einem Weltwechsel erneut aufrufen.
 * opts (alles freiwillig):
 *  states: Zustand je Mitspieler, 'ok' | 'wounded' | 'fallen' | 'dead' | 'lost' (Verbindung weg). Ohne Angabe: verwundet, gefallen, getrennt.
 *  classes, names, level: Klassen, Namen und Stufe der Mitspieler; at: [[dx, dz], …] Standorte relativ zum eigenen Helden
 *  slot: mein Platz in der Gruppe (Standard 0)
 *  bare: true = kein `setup` an den Akteuren, wie beim Gast übertragen; hold: false = Zustände nicht festhalten (Verblutende sterben dann wirklich)
 * Liefert [{ id, classId, name, state, slot }] der Mitspieler.
 */
export const party = (page, n = 4, opts = {}) => page.evaluate(async ([count, o]) => {
  const a = window.__app, [{ buildSetup }, { newCharacter }] = await Promise.all([import('/src/meta/setup.ts'), import('/src/meta/profile.ts')]), own = a.character, NAMES = { guardian: 'Torvald', shade: 'Nyx', arcanist: 'Elowen', soulcaller: 'Morwen' };
  const cls = (o.classes ?? Object.keys(NAMES).filter((c) => c !== own.classId)).slice(0, count - 1), states = o.states ?? ['wounded', 'fallen', 'lost'], at = o.at ?? [[-2.6, 0.8], [2.4, 2.2], [-0.6, -3]], own0 = o.slot ?? 0, w = a.session?.world, me = w?.actor(a.session.localId);
  const mates = cls.map((classId, i) => ({ id: 0, classId, name: o.names?.[i] ?? NAMES[classId], state: states[i] ?? 'ok', slot: i + (i >= own0 ? 1 : 0), level: o.level ?? Math.max(1, own.level - i) }));
  const { ME, partyOf } = await import('/src/ui/dev/fakeSocial.ts'), run = w?.state.run.phase !== 'hub' && !!w;
  if (w) {
    for (const x of w.state.actors.filter((x) => x.kind === 'companion' || (x.kind === 'player' && x !== me))) w.removeActor(x.id);
    Object.defineProperty(a.session, 'role', { configurable: true, value: 'client' });
    const held = mates.map((m, i) => {
      const c = newCharacter(m.name, m.classId); c.level = m.level; const x = w.addPlayer(buildSetup(a.profile, c)), q = w.freeSpot(me.x + (at[i]?.[0] ?? 2), me.z + (at[i]?.[1] ?? 2), 0.5, me); m.id = x.id; x.x = x.px = q.x; x.z = x.pz = q.z; x.ult = 25 * (i + 1); if (o.bare) x.setup = null; return x;
    });
    if (w.state.run.phase === 'hub') for (const m of mates) if (m.state === 'fallen' || m.state === 'dead') m.state = 'ok'; // in der Zuflucht fällt niemand
    const pose = () => held.forEach((x, i) => {
      const s = mates[i].state; if (s === 'ok') return; x.hp = s === 'wounded' ? x.stats.maxHp * 0.34 : s === 'lost' ? x.stats.maxHp * 0.8 : 0; if (s !== 'fallen' && s !== 'dead') { x.downed = x.dead = false; return; }
      const clip = s === 'dead' ? 'death' : 'downed'; x.dead = s === 'dead'; x.downed = true; x.bleedout = x.dead ? 0 : 19; if (x.anim.clip !== clip) x.anim = { clip, t: 1, dur: 0, seq: x.anim.seq + 1 };
    });
    if (o.bare) me.setup = null; pose(); if (o.hold !== false) { const step = w.step.bind(w); w.step = (dt) => { step(dt); held.forEach((x, i) => { if (mates[i].state === 'fallen' && !x.downed) mates[i].state = 'ok'; }); pose(); }; } // wer aufgeholfen bekommt, steht
  }
  const row = (id, name, classId, level, slot, o = {}) => ({ id, name, hero: { name, classId, level }, slot, tint: 0, online: true, where: run ? 'run' : 'hub', region: run ? w.state.run.regionId ?? 'woods' : null, inRun: run, joining: false, ...o });
  window.__social.set({ status: 'online', party: partyOf([row(ME, own.name, own.classId, own.level, own0), ...mates.map((m) => row(`m-${m.classId}`, m.name, m.classId, m.level, m.slot, { online: m.state !== 'lost' }))]) });
  return mates.map(({ id, classId, name, state, slot }) => ({ id, classId, name, state, slot }));
}, [n, opts]);
/** Mitglied der Gruppe ändern oder dazusetzen (nach Name) */
export const mate = (page, name, o) => page.evaluate(([n, patch]) => { const s = window.__social, p = s.party, known = p.members.some((m) => m.name === n); s.set({ party: { ...p, members: known ? p.members.map((m) => (m.name === n ? { ...m, ...patch } : m)) : [...p.members, { id: `m-${n}`, name: n, hero: { name: n, classId: 'arcanist', level: 5 }, slot: p.members.length, tint: 0, online: true, where: 'hub', region: null, inRun: false, joining: false, ...patch }] } }); }, [name, o]);
/** Aus der Startseite eines Hauses in einen Bereich: der genannte, sonst der häufigste. Steht schon ein anderer offen, geht es über die Startseite. */
const FIRST = { smithy: 'forge', market: 'buy', archive: 'teach', sanctuary: 'altar', training: 'mates', board: 'hunts', harbor: 'boat' };
export const into = async (page, tab) => { for (let i = 0; i < 4; i++) { const done = await page.evaluate(([want, first]) => { const w = document.querySelector('.window.station'); if (!w) return true; const t = want ?? (w.dataset.tab === 'home' ? first[[...w.classList].find((c) => c.startsWith('st-') && first[c.slice(3)])?.slice(3)] : null), e = t && w.querySelector(`[data-fk="tab-${t}"]`); if (!t || w.dataset.tab === t) return true; (e ?? w.querySelector('[data-fk="home"]'))?.click(); return !!e; }, [tab, FIRST]); await page.waitForTimeout(430); if (done) return; } };
