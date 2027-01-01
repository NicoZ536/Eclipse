/** Spielt eine Expedition: folgt dem Wegweiser, kämpft, sammelt, beantwortet Dialoge. Verkürzt werden nur Kämpfe. */
import { wait } from './kit.mjs';

const world = (page, fn, arg) => page.evaluate(([src, a]) => { const app = window.__app, s = app.session, w = s.world, me = s.state.actors.find((x) => x.id === s.localId); return new Function('app', 's', 'w', 'me', 'a', `return (${src})(app, s, w, me, a)`)(app, s, w, me, a); }, [fn.toString(), arg]);
/** Gegner in Reichweite, nächster zuerst */
const foes = (page, r = 16) => world(page, (app, s, w, me, a) => s.state.actors.filter((e) => e.team === 'foes' && !e.dead && e.hp > 0 && e.defId !== 'training_dummy' && Math.hypot(e.x - me.x, e.z - me.z) < a).map((e) => ({ id: e.id, x: e.x, z: e.z, hp: e.hp, frac: e.hp / e.stats.maxHp, boss: !!e.boss, r: e.radius, d: Math.hypot(e.x - me.x, e.z - me.z) })).sort((p, q) => p.d - q.d), r);
/** Eigene Funde am Boden */
const drops = (page) => world(page, (app, s, w, me) => s.state.pickups.filter((k) => (!k.ownerId || k.ownerId === me.id) && k.kind !== 'health').map((k) => ({ id: k.id, x: k.x, z: k.z, kind: k.kind, d: Math.hypot(k.x - me.x, k.z - me.z) })).sort((p, q) => p.d - q.d));
const loot = (page) => world(page, (app, s, w, me) => { const l = s.state.run.loot[me.id]; return { items: l.items.length, gold: l.resources.gold ?? 0, xp: l.xp }; });

/**
 * Echter Kampf mit den Touch-Knöpfen gegen einen Gegner, bis er fällt oder die Zeit um ist (Spielzeit: ein ausgelasteter Rechner lässt
 * weniger Schläge zu). `damage` ist der eigene Schaden laut Abrechnung, gleich an welchem Gegner: Die Zielhilfe darf ein näheres Ziel wählen.
 */
export async function brawl(t, foe, ms = 12000) {
  const state = () => world(t.page, (app, s, w, me) => ({ clock: s.state.time, damage: s.state.run.loot[me.id].damage })), begin = await state(), wall = Date.now() + ms * 8; let presses = 0, killed = false, hits = false, n = 0;
  while (Date.now() < wall && (await state()).clock - begin.clock < ms / 1000) {
    const f = (await foes(t.page, 30)).find((x) => x.id === foe.id); if (!f) { killed = true; break; }
    if (f.d > 2.6 + f.r) { const r = await t.walk(async () => (await foes(t.page, 40)).find((x) => x.id === foe.id) ?? f, { near: 2.2 + f.r, ms: 9000 }); if (r !== 'da') break; continue; }
    /* Fähigkeit erst, wenn der Angriffsknopf allein getroffen hat: sonst bliebe ein wirkungsloser unbemerkt */ hits ||= (await state()).damage > begin.damage; const b = await t.find(hits && ++n % 7 === 0 ? '.t-a1' : '.t-attack'); if (!b?.inside) throw new Error('Angriffsknopf nicht zu sehen'); await t.press(b.x, b.y, 80); presses++; await wait(120);
  }
  await wait(400); return { damage: (await state()).damage - begin.damage, killed, presses };
}
/** Verkürzt den Rest: Schaden in Spielernamen über die normale Schadensrechnung, Beute und Folgen entstehen regulär. */
const finish = (page, id) => world(page, (app, s, w, me, a) => { const e = w.actor(a); if (e && !e.dead) w.damage(me, e, { amount: 1e7, flat: true, element: 'arcane', unblockable: true, secondary: true }); }, id);

export class Quest {
  constructor(t, log) { this.t = t; this.page = t.page; this.log = log; this.used = {}; this.seen = { overfull: '', used: [], fights: 0, boons: 0, dialogs: [], pickups: 0, phases: new Set() }; }
  /** Beantwortet einen offenen Dialog über seine sichtbaren Knöpfe. */
  async talk() {
    const kind = await this.page.evaluate(() => { const v = document.querySelector('.dialog-veil'); return v && { boon: !!v.querySelector('.gift'), text: v.innerText.replace(/\s+/g, ' ').slice(0, 90) }; }); if (!kind) return;
    if (kind.boon) { const n = await world(this.page, (a, s, w, me) => (s.state.run.boons[me.id] ?? []).length); await this.t.tap('.dialog-veil .gift'); await this.gone('.dialog-veil'); const m = await world(this.page, (a, s, w, me) => (s.state.run.boons[me.id] ?? []).reduce((x, b) => x + b.rank, 0)); if (m <= 0) throw new Error('Gewählter Segen kommt nicht an'); this.seen.boons++; void n; return; }
    this.seen.dialogs.push(kind.text); await this.t.tap('.dialog-veil .talk-row:not(.off), .dialog-veil button:not([disabled]):not([aria-disabled="true"])');
  }
  async gone(sel, ms = 5000) { const end = Date.now() + ms; while (await this.t.find(sel)) { if (Date.now() > end) throw new Error(`Schließt nicht: ${sel}`); await wait(100); } }
  async fight(list) {
    this.seen.fights++; const at = await world(this.page, (a, s) => s.state.run.cleared.length); if (at !== this.cleared) { this.cleared = at; this.log(`${at} Räume geräumt, ${this.seen.fights} Kämpfe`); } const boss = list.find((f) => f.boss);
    if (boss) return this.boss(boss);
    if (!this.fought && this.seen.fights <= 5) { const r = await brawl(this.t, list[0]); /* Dialog oder Sturz vor den ersten Schlägen: beim nächsten Kampf erneut */ if (r.damage <= 0 && (r.presses >= 8 || this.seen.fights === 5)) throw new Error(`Angriffsknopf richtet keinen Schaden an (${r.presses} Schläge)`); this.fought = r.damage > 0; if (this.fought) this.log(`Erster Kampf mit Touch-Angriffen (${Math.round(r.damage)} Schaden${r.killed ? ', Gegner besiegt' : ''})`); }
    for (const f of await foes(this.page)) await finish(this.page, f.id); await wait(250);
  }
  async boss(b) {
    /* Bosse springen und laufen weg: Wer ihn in der Zeit nicht erreicht, hat ihn nur nicht getroffen, und das zählt unten */ await wait(2500); const r = await brawl(this.t, b, 9000).catch((e) => { if (!/rechtzeitig|hängen/.test(e.message)) throw e; return { damage: 0 }; }); if (r.damage <= 0 && !this.bossHit) { this.bossTries = (this.bossTries ?? 0) + 1; if (this.bossTries > 5) throw new Error('Boss nimmt keinen Schaden durch Angriffe'); return; }
    this.bossHit = true; const phase = await world(this.page, (app, s, w, me, a) => { const e = w.actor(a); if (!e || e.dead) return 0; const p = e.boss.phase, last = p >= e.boss.phases; w.damage(me, e, { amount: last ? 1e7 : Math.max(1, e.hp - e.stats.maxHp * (0.62 - (p - 1) * 0.33)), flat: true, element: 'arcane', unblockable: true, secondary: true }); return p; }, b.id); if (phase) this.seen.phases.add(phase);
  }
  /** Hält das Aktionsschild gedrückt, wenn es Truhe, Rohstoff, Aufzeichnung oder Heimkehr anbietet. */
  async use() {
    const f = await this.t.find('.t-pill.on'); if (!f?.free) return false; const text = await this.page.evaluate(() => document.querySelector('.t-pill').innerText.split('\n')[0]);
    if (!/Truhe|Heimkehren|Abbauen|Aufzeichnung|Tuch herunterreißen|Laden öffnen/.test(text) || (this.used[text] ?? 0) > (/Tuch|Laden/.test(text) ? 40 : 12)) return false; this.used[text] = (this.used[text] ?? 0) + 1;
    await this.t.touch('touchStart', 2, f.x, f.y); const end = Date.now() + 6000; for (;;) { await wait(150); const n = await this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText.split('\n')[0]); if (n !== text || Date.now() > end || (await this.page.evaluate(() => !!document.querySelector('.dialog-veil')))) break; } await this.t.touch('touchEnd', 2); this.seen.used.push(text); await wait(300); return true;
  }
  /** Läuft, bis der Lauf endet. `stop(state)` kann vorher anhalten. */
  async run(o = {}) {
    // Frist in Spielzeit; die Wanduhr ist nur Notbremse
    const clock = () => world(this.page, (a, s) => s.state.time).catch(() => 0), limit = (o.ms ?? 240000) / 1000, start = await clock(), wall = Date.now() + (o.ms ?? 240000) * 4;
    for (;;) {
      if ((await clock()) - start > limit || Date.now() > wall) throw new Error(`Expedition nicht rechtzeitig beendet; ${await this.page.evaluate(() => { const s = window.__app.session?.state; return JSON.stringify([s?.run.objective, s?.run.goal, `Startwert ${s?.spec.seed}`, s?.run.cleared]); })}`);
      const v = await this.t.look(); if (v.screen !== 'game' || v.phase !== 'active') return; if (v.dialog) { await this.talk(); continue; }
      if (o.safe !== false) await world(this.page, (a, s, w, me) => { w.status(me, 'invulnerable', 5); });
      const over = await this.page.evaluate(() => { for (const e of document.querySelectorAll('.layer-hud *')) { const m = e.children.length ? null : /^([\d.]+) \/ ([\d.]+)$/.exec(e.textContent.trim()); if (m && +m[1].replace('.', '') > +m[2].replace('.', '')) return m[0]; } return ''; }); if (over) this.seen.overfull ||= over;
      const near = await foes(this.page); if (near.length) { await this.fight(near); continue; }
      const found = (await drops(this.page)).filter((d) => d.d < 14 && !this.skip?.has(d.id)); if (found.length) {
        // Funde fliegen dem Helden ab gut 3 m entgegen: Weg ist das Ziel, sobald der Fund verschwunden ist
        const k = found[0], gone = async () => !(await drops(this.page)).some((d) => d.id === k.id), r = await this.t.walk({ x: k.x, z: k.z }, { near: 0.8, ms: 12000, until: gone }); await wait(200);
        if (r === 'halt' || (r === 'da' && (await gone()))) this.seen.pickups++; else if (r === 'da') (this.skip ??= new Set()).add(k.id); continue; }
      if (o.stop && (await o.stop(this))) return;
      if (await this.use()) continue;
      // Tücher und Läden in der Nähe gehören zum Weg: Dort wird es hell
      const dark = o.light && (await world(this.page, (a, s, w, me) => s.state.interactables.filter((i) => i.state === 0 && /^sun_/.test(i.kind) && Math.hypot(i.x - me.x, i.z - me.z) < 15).map((i) => ({ id: i.id, x: i.x, z: i.z, d: Math.hypot(i.x - me.x, i.z - me.z) })).sort((p, q) => p.d - q.d))).find((i) => !this.skip?.has(i.id));
      if (dark) { await this.t.walk({ x: dark.x, z: dark.z }, { near: 1.5, ms: 9000 }); await wait(250); if (!(await this.use())) (this.skip ??= new Set()).add(dark.id); continue; }
      const goal = await world(this.page, (a, s) => s.state.run.goal);
      if (!goal) { await wait(300); if ((this.idle = (this.idle ?? 0) + 1) > 40) throw new Error('Der Wegweiser zeigt kein Ziel'); continue; } this.idle = 0;
      await this.t.walk(async () => (await world(this.page, (a, s) => s.state.run.goal)) ?? goal, { near: 1.4, ms: 45000, until: async () => (await foes(this.page, 13)).length > 0 || !!(await this.arrived?.()) }); await wait(150);
    }
  }
}
export { world, foes, drops, loot };
