/** Alles auf einmal: zu viert im Kampf, dazu Bossansage, Funde, Aufstieg, Meldungen und Nachrichten. Grundlage von e2e/anzeige.mjs. */
import { overlaps } from '../overlap.mjs';
import { need, party, play, sim } from './util.mjs';

/** Meldungen, wie das Spiel sie wirklich schickt, kurz und lang */
export const SAID = ['Dein Gepäck ist übervoll. Gewöhnliche und ungewöhnliche Funde werden nach der Expedition zerlegt.', 'Der Gruftwächter ist wach! Im Turmlicht könnt ihr ihn richtig verletzen.', 'Morwen hat die Verbindung verloren und kommt gleich wieder.', 'Es wird dunkler, und die Gegner werden stärker. Gefahr 2.'];
const item = (name, rarity) => ({ name, slot: 'weapon', weapon: 'hammer', rarity, base: [], affixes: [], upgrade: 0 });
const chat = (p, id, name, text) => p.evaluate((l) => window.__social.hear({ id: `r${Math.random()}`, at: Date.now(), ch: 'party', from: { id: l[0], name: l[1] }, text: l[2] }), [id, name, text]);
const tally = async (p, found) => { for (const l of await overlaps(p)) { const k = l.replace(/ \d+×\d+$/, ''); found.set(k, (found.get(k) ?? 0) + 1); } };
/** Stellt den Kampf zu viert; Gegner stehen still, damit die Lage auf jeder Maschine gleich ist */
export const stage = async (p) => {
  await p.evaluate(() => window.__app.updateSettings((s) => { s.hints = false; })); await play(p, 'woods');
  await sim(p, (w, me) => { w.step = () => {}; w.state.time += 1; w.state.actors = w.state.actors.filter((a) => a.team !== 'foes'); for (const [id, x, z] of [['cursed_knight', 5, 1], ['lost', 3, -3], ['lost', -4, -3.4], ['shadow_hunter', 2, 4.6]]) { const a = w.spawnEnemy(id, me.x + x, me.z + z, { level: 3 }); a.px = a.x; a.pz = a.z; } me.hp = me.stats.maxHp * 0.7; me.ult = 60; });
  await party(p, 4, { states: ['ok', 'wounded', 'ok'], names: ['Schattenwanderer', 'Nyx', 'Morgendämmerung'] });
  // Der Ortsname steht noch, wenn die Gefährten dazukommen: Er muss ihnen ausweichen
  const found = new Map(), born = Date.now(); while (Date.now() - born < 5200) { await tally(p, found); await p.waitForTimeout(90); } return found;
};
/** Der Schwall selbst. Liefert, was sich in `sec` Sekunden je überdeckt hat, und wie lange jede Meldung zu lesen war. */
export const surge = async (p, sec = 30, shot = null, found = new Map()) => {
  const steps = {
    0: () => sim(p, (w, me, l) => { const b = w.spawnEnemy('hollow_stag', me.x + 5, me.z - 1, { level: 5 }); b.px = b.x; b.pz = b.z; w.state.run.bossId = b.id; w.state.run.objective = 'Besiegt den Hohlen Hirsch'; w.emit({ type: 'bossIntro', actorId: b.id, bossId: 'hollow_stag', phase: 1 }); w.toast(me.id, l[0], 'bad'); w.toast(me.id, l[1], 'bad'); }, SAID),
    1: () => chat(p, 'p1', 'Schattenwanderer', 'Ich ziehe ihn nach links, bleibt hinter mir!'),
    2: () => sim(p, (w, me, l) => { for (const i of l) w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: i }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'gold', amount: 240 }); w.emit({ type: 'pickup', playerId: me.id, kind: 'resource', resource: 'moonwood', amount: 3 }); }, [item('Eidbrecher des Winters', 'legendary'), item('Grausames Bannerschwert der Schlachten', 'epic')]),
    3: () => sim(p, (w, me, l) => { w.emit({ type: 'reward', playerId: me.id, xp: 90000 }); w.toast(me.id, l[2], 'info'); }, SAID),
    4: () => chat(p, 'p2', 'Nyx', 'Achtung, da kommen noch mehr von rechts. Wer hat noch einen Trank für mich?'),
    6: () => sim(p, (w, me, l) => { w.emit({ type: 'bossPhase', actorId: 0, bossId: 'hollow_stag', phase: 2 }); w.toast(me.id, l[3], 'bad'); w.emit({ type: 'room', what: 'locked', roomId: w.map.rooms[0].id }); }, SAID),
    7: () => chat(p, 'p3', 'Morgendämmerung', 'Hier!'),
    9: () => sim(p, (w, me, l) => { w.emit({ type: 'pickup', playerId: me.id, kind: 'item', amount: 1, item: l }); }, item('Reif des Ertrunkenen Orakels', 'mythic')),
  };
  // Gemessen wird in Spielzeit: Auf langsamen Rechnern zählt das Spiel je Bild höchstens 0,1 s, die Wanduhr liefe davon.
  await p.evaluate(() => { const c = window.__clock = { t: 0, n: 0 }; let last = performance.now(); const f = (now) => { c.t += Math.min(0.1, Math.max(0, now - last) / 1000); c.n++; last = now; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForFunction(() => !document.querySelector('.zone'), null, { timeout: 120000 }); // der Ortsname gehört noch zum Betreten
  const clock = () => p.evaluate(() => window.__clock), from = await clock(), born = Date.now(), read = new Map(), done = () => SAID.every((t) => (read.get(t)?.ms ?? 0) >= t.length * 60); let next = 0, t = 0, n = 0;
  while (t < sec && Date.now() - born < sec * 8000) {
    const c = await clock(); t = c.t - from.t; n = c.n - from.n; for (; next <= Math.min(9, Math.floor(t)); next++) await steps[next]?.(); if (shot) await shot(t);
    await tally(p, found);
    const [texts, now] = await p.evaluate(() => [[...document.querySelectorAll('.toast,.zone')].filter((e) => { let o = 1; for (let q = e; q; q = q.parentElement) o *= +getComputedStyle(q).opacity; return o > 0.5; }).map((e) => e.textContent), window.__clock.t * 1000]); for (const x of texts) { const r = read.get(x) ?? { last: 0, ms: 0 }; if (r.last && now - r.last < 900) r.ms += now - r.last; r.last = now; read.set(x, r); }
    if (t > 14 && done()) break; await p.waitForTimeout(90);
  }
  return { found: [...found].map(([k, n]) => `${k} (${n}×)`), read: Object.fromEntries([...read].map(([k, r]) => [k, r.ms])), sec: t, fps: n / ((Date.now() - born) / 1000) };
};
/** Abrechnung mit fünfstelligem Schaden und sechsstelliger Erfahrung */
const bill = (secrets) => async (p) => {
  await play(p, 'woods'); await sim(p, (w, me, s) => { const l = w.lootOf(me.id); l.damage = 48213; l.kills = 164; l.xp = 12840; w.state.run.secrets = s; w.state.run.time = 1284; w.endRun(true); }, secrets); await p.waitForFunction(() => window.__app.screen === 'result', null, { timeout: 60000 }); await p.waitForTimeout(5200);
  const rows = await p.evaluate(() => { const l = [...document.querySelectorAll('.result-facts>div')].map((e) => e.getBoundingClientRect()), at = {}; for (const r of l) at[Math.round(r.top)] = (at[Math.round(r.top)] ?? 0) + 1; return { n: Object.values(at), wide: [...document.querySelectorAll('.result-facts b')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; });
  need(rows.n.at(-1) > 1 || rows.n.length === 1, `keine Zahl steht allein in ihrer Zeile (${rows.n.join(' + ')})`); need(!rows.wide.length, `jede Zahl passt in ihre Spalte ${rows.wide.join(', ')}`);
};
export default { rush: async (p) => { await stage(p); await surge(p, 5); }, rushBill: bill(0), rushBillFive: bill(3) };
