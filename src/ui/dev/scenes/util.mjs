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
  await char(page, cls, lvl); await rich(page); await page.evaluate((r) => { const a = window.__app; if (r === 'hub') a.enterHub(); else a.startExpedition(r, 'wanderer'); }, region); await page.waitForTimeout(700);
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
