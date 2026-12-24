/** Nebelmeer: einsteigen, mit dem Joystick rudern, anlegen, Feuer anzünden. Alles andere erledigt der gewöhnliche Lauf. */
import { wait } from './kit.mjs';
import { Quest, world } from './play.mjs';

export class SeaQuest extends Quest {
  constructor(t, log, shot = async () => {}) { super(t, log); this.shot = shot; this.trips = []; }
  state() { return world(this.page, (app, s, w, me) => { const b = s.state.interactables.find((i) => i.kind === 'boat'), g = s.state.run.goal, sea = s.state.run.sea; return { aboard: me.statuses.some((q) => q.id === 'aboard'), boat: { x: b.x, z: b.z, hull: b.data.hull, state: b.state }, port: s.map.sea.landings[b.data.at], atBoat: !!g && Math.hypot(g.x - b.x, g.z - b.z) < 0.3, lit: sea.lit, sunk: sea.sunk, flood: sea.flood }; }); }
  /** Das Aktionsschild halten, bis es weicht */
  async hold(pattern, ms = 5000) {
    const end = Date.now() + ms; let f; for (;;) { f = await this.t.find('.t-pill.on'); const text = f && (await this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText ?? '')); if (f?.free && pattern.test(text)) break; if (Date.now() > end) return false; await wait(120); }
    await this.t.touch('touchStart', 2, f.x, f.y); const stop = Date.now() + 6000; while (Date.now() < stop && pattern.test(await this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText ?? ''))) await wait(120); await this.t.touch('touchEnd', 2); await wait(250); return true;
  }
  /** Rudert zur nächsten offenen Insel: erst mit dem Daumen, dann übernimmt der Steuermann der Tests im Takt der Welt. Ein ausgelasteter Rechner lässt sonst zu wenige Lenkbewegungen zu. */
  async row() {
    const view = this.page.viewportSize(), tall = view.height > view.width, cx = tall ? 78 : 110, cy = tall ? view.height - 92 : 285, from = await this.state(); await this.t.touch('touchStart', 1, cx, cy); await this.t.touch('touchMove', 1, cx + 60, cy - 34); await wait(1500); await this.t.touch('touchEnd', 1);
    const moved = await this.state(); if (Math.hypot(moved.boat.x - from.boat.x, moved.boat.z - from.boat.z) < 0.15) throw new Error('Der Joystick bewegt das Boot nicht');
    await this.page.evaluate(async () => {
      const app = window.__app, s = app.session, w = s.world, { seaRoute } = await import('/tests/sea.bot.ts'), L = s.map.sea.landings, b = s.state.interactables.find((i) => i.kind === 'boat'), sea = s.state.run.sea; if (window.__pilot) return; const step = w.step.bind(w); let r = null; window.__pilot = true;
      w.step = () => {
        const me = w.players[0]; if (b.state === 1 && w.inputs.get(me.id)) {
          const open = L.filter((l) => (sea.lit.length >= 2 ? l.isle === 'watch' : l.isle !== 'watch' && l.isle !== 'pier' && !sea.lit.includes(l.isle))).sort((p, q) => Math.hypot(p.bx - b.x, p.bz - b.z) - Math.hypot(q.bx - b.x, q.bz - b.z)), to = open.find((l) => l.isle === window.__port) ?? open[0]; window.__port = to?.isle;
          if (to) {
            const pools = s.state.zones.filter((z) => z.look === 'whirlpool').map((z) => ({ x: z.x, z: z.z, r: 11 })), key = `${to.isle}${sea.flood}${sea.sunk}`; if (!r || r.key !== key) { let way = []; for (const c of [3.6, 3, 2.4]) { way = seaRoute(s.map, sea.flood, b, { x: to.bx, z: to.bz }, c, c > 2.5 ? pools : []); if (way.length) break; } r = { key, way, k: 0 }; }
            while (r.k < r.way.length - 1 && Math.hypot(r.way[r.k].x - b.x, r.way[r.k].z - b.z) < 3.2) r.k++; const p = r.way[r.k] ?? { x: to.bx, z: to.bz }, a = Math.atan2(p.x - b.x, p.z - b.z), far = Math.hypot(to.bx - b.x, to.bz - b.z), pull = far < 3 ? 0 : far < 8 ? 0.5 : 1, inp = w.inputs.get(me.id); w.inputs.set(me.id, { ...inp, mx: Math.sin(a) * pull, mz: Math.cos(a) * pull }); window.__far = far;
          }
        } else r = null; step();
      };
    });
    const began = Date.now(); let shots = 0; for (;;) { const [state, far, port] = await this.page.evaluate(() => [window.__app.session.state.interactables.find((i) => i.kind === 'boat').state, window.__far ?? 99, window.__port]); if (state !== 1) return; if (far < 3.2) break; if (Date.now() - began > 900000) throw new Error(`Boot erreicht ${port} nicht, noch ${far.toFixed(1)} m`); if (shots < 4 && Date.now() - began > shots * 9000 + 2000) { shots++; await this.shot(`see-${port}`); } await wait(150); }
    const port = await this.page.evaluate(() => window.__port); await wait(300); if (!(await this.hold(/an Land/))) throw new Error(`Kein Schild zum Anlegen: ${port}`); await this.page.evaluate(() => { window.__port = null; }); const s = await this.state(); this.trips.push(`${port} (${s.boat.hull} %)`); this.log(`angelegt: ${port}, Boot ${s.boat.hull} %, gekentert ${s.sunk}`); await this.shot(`anleger-${port}`);
  }
  /** Am Boot angekommen: nicht weiter ins Wasser laufen */ arrived() { return this.page.evaluate(() => /ins Boot|Signalfeuer/.test(document.querySelector('.t-pill.on')?.innerText ?? '') && (() => { const s = window.__app.session, g = s.state.run.goal, b = s.state.interactables.find((i) => i.kind === 'boat'); return !!g && (Math.hypot(g.x - b.x, g.z - b.z) < 0.3 || /Signalfeuer/.test(document.querySelector('.t-pill.on').innerText)); })()); }
  async use() {
    const s = await this.state(); if (s.aboard) { await this.row(); return true; }
    if (/Signalfeuer/.test(await this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText ?? ''))) { await this.hold(/Signalfeuer/); await this.shot('feuer'); return true; }
    if (s.atBoat) { if (/ins Boot/.test(await this.page.evaluate(() => document.querySelector('.t-pill.on')?.innerText ?? ''))) { await this.hold(/ins Boot/); await wait(600); return true; } await this.t.walk({ x: s.port.x, z: s.port.z }, { near: 1.4, ms: 60000, until: async () => (await this.page.evaluate(() => /ins Boot/.test(document.querySelector('.t-pill.on')?.innerText ?? ''))) }); await wait(150); return true; }
    return super.use();
  }
}
