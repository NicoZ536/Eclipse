/**
 * Bedient das Spiel wie ein Mensch am Telefon: Tippen, Wischen und Joystick auf sichtbare Stellen des Bildschirms.
 * Gelesen wird der Zustand über window.__app; verändert wird er hier nie.
 */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Läuft in der Seite: sucht das erste passende sichtbare Element und prüft, ob sein Mittelpunkt frei liegt. */
function locate([selector, text, exact]) {
  const norm = (s) => s.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim().toLowerCase(), want = text && norm(text);
  const all = [...document.querySelectorAll(selector)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && (!want || (exact ? [norm(e.innerText ?? ''), norm(e.getAttribute('aria-label') ?? '')].includes(want) : norm(`${e.innerText ?? ''} ${e.getAttribute('aria-label') ?? ''}`).includes(want))));
  const e = all[0]; if (!e) return null;
  // Sichtbarer Ausschnitt: Bildschirm, beschnitten durch alle rollbaren Vorfahren
  const r = e.getBoundingClientRect(), c = { l: 0, t: 0, r: innerWidth, b: innerHeight }; let scroller = null;
  for (let p = e.parentElement; p; p = p.parentElement) {
    const s = getComputedStyle(p); if (!/auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) continue; const q = p.getBoundingClientRect();
    if (!scroller && ((/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1))) scroller = { x: q.x + q.width / 2, y: q.y + q.height / 2, w: q.width, h: q.height };
    c.l = Math.max(c.l, q.left); c.t = Math.max(c.t, q.top); c.r = Math.min(c.r, q.right); c.b = Math.min(c.b, q.bottom);
  }
  const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, inside = x > c.l + 1 && x < c.r - 1 && y > c.t + 1 && y < c.b - 1;
  const top = inside ? document.elementFromPoint(x, y) : null, free = !!top && (e.contains(top) || top.contains(e));
  return { x, y, w: r.width, h: r.height, inside, free, scroller, cover: top ? `${top.tagName.toLowerCase()}.${top.getAttribute('class') ?? ''}` : null, disabled: e.disabled === true || e.getAttribute('aria-disabled') === 'true', count: all.length };
}

export class Thumbs {
  constructor(page, cdp) { this.page = page; this.cdp = cdp; this.points = new Map(); /** Stellen, an denen der Held trotz Daumen auf dem Stick stehen blieb */ this.snags = []; }
  static async on(page) { return new Thumbs(page, await page.context().newCDPSession(page)); }
  /** Finger 1 führt den Joystick, Finger 2 tippt. */
  async touch(type, id, x, y) {
    if (type === 'touchEnd') this.points.delete(id); else this.points.set(id, { x, y, id, radiusX: 6, radiusY: 6, force: 1 });
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...this.points.values()] });
  }
  async press(x, y, ms = 70, id = 2) { await this.touch('touchStart', id, x, y); await wait(ms); await this.touch('touchEnd', id); }
  async swipe(x0, y0, x1, y1, ms = 260) { const n = 8; await this.touch('touchStart', 2, x0, y0); for (let i = 1; i <= n; i++) { await wait(ms / n); await this.touch('touchMove', 2, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); } await wait(120); await this.touch('touchEnd', 2); await wait(120); }

  find(selector, text, exact = false) { return this.page.evaluate(locate, [selector, text, exact]); }
  async see(selector, text, ms = 20000) { const end = Date.now() + ms; for (;;) { const f = await this.find(selector, text); if (f?.inside) return f; if (Date.now() > end) throw new Error(`Nicht zu sehen: ${selector} ${text ? `„${text}“` : ''}${f ? ' (außerhalb des Bildschirms)' : ''}`); await wait(120); } }
  /** Tippt auf ein sichtbares, freies Element. Rollt bei Bedarf per Wischen dorthin. Wirft, wenn etwas es verdeckt. */
  async tap(selector, text, o = {}) {
    const end = Date.now() + (o.ms ?? 20000); let last = null, swipes = 0;
    for (;;) {
      const f = (last = await this.find(selector, text, o.exact));
      if (f?.inside && f.free && !f.disabled) { await wait(60); const g = await this.find(selector, text, o.exact); if (g && Math.hypot(g.x - f.x, g.y - f.y) < 2) { await this.press(g.x, g.y, o.hold ?? 70); await wait(o.after ?? 350); return g; } }
      else if (f && !f.inside && f.scroller && swipes++ < 25) { const s = f.scroller, dy = Math.max(-s.h * 0.35, Math.min(s.h * 0.35, s.y - f.y)), dx = Math.max(-s.w * 0.35, Math.min(s.w * 0.35, s.x - f.x)), v = Math.abs(f.y - s.y) > s.h / 2 - 4; await this.swipe(s.x - (v ? 0 : dx / 2), s.y - (v ? dy / 2 : 0), s.x + (v ? 0 : dx / 2), s.y + (v ? dy / 2 : 0)); continue; }
      if (Date.now() > end) throw new Error(`Nicht antippbar: ${selector} ${text ? `„${text}“` : ''} – ${!last ? 'nicht vorhanden' : last.disabled ? 'gesperrt' : !last.inside ? 'außerhalb des sichtbaren Bereichs' : `verdeckt von ${last.cover}`}`);
      await wait(120);
    }
  }

  /** Zustand der Welt aus Sicht des Spielers, inklusive Bildschirmrichtung zum nächsten Wegpunkt. */
  look(target) {
    return this.page.evaluate(async (t) => {
      const app = window.__app, s = app.session; if (!s || app.screen !== 'game') return { screen: app.screen };
      const me = s.state.actors.find((a) => a.id === s.localId), out = { screen: app.screen, x: me.x, z: me.z, hp: me.hp / me.stats.maxHp, downed: me.downed || me.dead, phase: s.state.run.phase, dialog: !!document.querySelector('.dialog-veil'), panel: !!document.querySelector('.window'), pill: document.querySelector('.t-pill.on, .t-pill.shown, .t-pill:not([hidden])')?.innerText ?? '' };
      if (!t) return out;
      // Wegsuche je Welt und Torstellung; offene Tore und Geheimwände ändern die Karte
      const key = s.state.gates.map((g) => +g.closed).join('') + s.state.spec.seed + s.state.spec.regionId; if (window.__paths?.world !== s.world || window.__paths.key !== key) { const [{ makePaths }, { isFree }] = await Promise.all([import('/e2e/solo/path.mjs'), import('/src/sim/movement.ts')]); window.__paths = { world: s.world, key, ...makePaths(s.map.w, s.map.h, (x, z) => isFree(s.world, x, z, me.radius + 0.03)) }; }
      const way = window.__paths.next(me, t); if (!way) return { ...out, noWay: true, seed: s.state.spec.seed, region: s.state.spec.regionId }; const a = app.render.worldToScreen(me.x, 0, me.z), n = Math.hypot(way.x - me.x, way.z - me.z) || 1, b = app.render.worldToScreen(me.x + ((way.x - me.x) / n) * 2, 0, me.z + ((way.z - me.z) / n) * 2);
      return { ...out, dist: Math.hypot(t.x - me.x, t.z - me.z), dx: b.x - a.x, dy: b.y - a.y, clock: s.state.time, seed: s.state.spec.seed, region: s.state.spec.regionId };
    }, target);
  }
  /** Läuft mit dem Joystick zu einem Ort. Ergebnis: 'da' | 'dialog' | 'ende' | 'gefallen'; wirft bei Festhängen. */
  async walk(target, o = {}) {
    const near = o.near ?? 1.2, view = this.page.viewportSize(), tall = view && view.height > view.width, cx = tall ? 78 : 110, cy = tall ? view.height - 92 : view.height - 108; let on = false, begin = null, px = 0, pz = 0, still = 0, side = 1, asides = 0; /* Fristen in Spielzeit: Ein ausgelasteter Rechner macht das Spiel langsam, nicht falsch */ const limit = (o.ms ?? 60000) / 1000, wall = Date.now() + Math.max(60000, (o.ms ?? 60000) * 6);
    try {
      for (;;) {
        const t = typeof target === 'function' ? await target() : target, v = await this.look(t);
        if (v.screen !== 'game' || (v.phase !== 'hub' && v.phase !== 'active')) return 'ende'; if (v.dialog || v.panel) return 'dialog'; if (v.downed) return 'gefallen'; if (v.dist <= near) return 'da';
        const where = `${v.x.toFixed(1)},${v.z.toFixed(1)} → ${t.x.toFixed(1)},${t.z.toFixed(1)} (${v.region}, Startwert ${v.seed})`; if (v.noWay && o.until && (await o.until())) return 'halt'; /* Der Raum hat sich gerade hinter uns geschlossen: erst kämpfen */ if (v.noWay) throw new Error(`Kein begehbarer Weg: ${where}`); begin ??= v.clock;
        if (o.until && (await o.until(v))) return 'halt';
        if (v.clock - begin > limit || asides > 6 || Date.now() > wall) throw new Error(`${asides > 6 ? 'Bleibt hängen' : 'Kommt nicht rechtzeitig an'}: noch ${v.dist.toFixed(1)} m, ${where}`);
        // Steht er trotz Daumen still, weicht er wie ein Mensch seitlich aus; die Stelle wird gemerkt
        if (Math.hypot(v.x - px, v.z - pz) > 0.25) { px = v.x; pz = v.z; still = v.clock; } else if (on && v.clock - still > 1.4) { asides++; this.snags.push(where); const n = Math.hypot(v.dx, v.dy) || 1; side = -side; await this.touch('touchMove', 1, cx + ((-v.dy * side - v.dx * 0.6) / n) * 60, cy + ((v.dx * side - v.dy * 0.6) / n) * 60); await wait(700); still = v.clock + 0.7; continue; }
        const l = Math.hypot(v.dx, v.dy) || 1, R = v.dist > 7 ? 74 : v.dist > 3.5 ? 50 : 34; /* fern: sprinten, nah: gehen */ if (!on) { await this.touch('touchStart', 1, cx, cy); on = true; } await this.touch('touchMove', 1, cx + (v.dx / l) * R, cy + (v.dy / l) * R); await wait(60);
      }
    } finally { if (on) await this.touch('touchEnd', 1); }
  }
}
export { wait };
