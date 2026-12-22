/**
 * Platzordnung über der Spielfläche. Feste Zonen (Leisten, Minimap, Tasten, Joystick) bleiben frei von Weltbeschriftungen;
 * Rufe und Namen weichen ihnen aus oder treten zurück. Reine Rechnung ohne DOM.
 */
/** `text`: verdrängt nur Schrift, keine Randpfeile (Titel in der Bildmitte) */
export interface Rect { x0: number; y0: number; x1: number; y1: number; text?: boolean }
export interface Disc { x: number; y: number; r: number }
/** Verschobene Lage eines Feldes: Mitte unten */
export interface Spot { x: number; y: number }

export class Space {
  w = 1; h = 1; pad = 6; /** gesperrte Ränder (Kerbe, Home-Balken) */ readonly safe = { l: 0, r: 0, t: 0, b: 0 }; readonly rects: Rect[] = []; readonly discs: Disc[] = []; readonly thumbs: Rect[] = [];
  /** in diesem Bild bereits vergebene Felder */ private taken: Rect[] = []; private n = 0; private px = 0; private py = 0;
  /** in diesem Bild gesetzte Randpfeile */ private marks: Spot[] = []; private m = 0;
  begin() { this.n = this.m = 0; }
  claim(x: number, y: number, w: number, h: number) { const r = (this.taken[this.n] ??= { x0: 0, y0: 0, x1: 0, y1: 0 }); this.n++; r.x0 = x - w / 2; r.x1 = x + w / 2; r.y0 = y - h; r.y1 = y; }
  /** Weg (px, py), um ein Feld aus dem ersten überlappenden Hindernis zu schieben; false = frei */
  private push(x0: number, y0: number, x1: number, y1: number, soft: boolean, text = true): boolean {
    for (const r of this.rects) if ((text || !r.text) && this.out(r, x0, y0, x1, y1)) return true;
    if (soft) for (let i = 0; i < this.n; i++) if (this.out(this.taken[i]!, x0, y0, x1, y1)) return true;
    for (const d of this.discs) {
      const nx = Math.max(x0, Math.min(x1, d.x)), ny = Math.max(y0, Math.min(y1, d.y)), dx = nx - d.x, dy = ny - d.y, q = Math.hypot(dx, dy); if (q >= d.r) continue;
      if (q > 0.5) { this.px = (dx / q) * (d.r - q + 0.5); this.py = (dy / q) * (d.r - q + 0.5); } else { this.px = (x0 + x1) / 2 < d.x ? d.x - d.r - x1 - 0.5 : d.x + d.r - x0 + 0.5; this.py = 0; } return true;
    }
    return false;
  }
  private out(r: Rect, x0: number, y0: number, x1: number, y1: number): boolean {
    if (x0 >= r.x1 || x1 <= r.x0 || y0 >= r.y1 || y1 <= r.y0) return false; const l = x1 - r.x0, t = y1 - r.y0, ri = r.x1 - x0, b = r.y1 - y0; this.px = this.py = 0;
    // Nur in Richtungen schieben, in denen das Feld noch Platz im Bild hat
    const { safe } = this, L = r.x0 - (x1 - x0) >= this.pad + safe.l ? l : Infinity, R = r.x1 + (x1 - x0) <= this.w - this.pad - safe.r ? ri : Infinity, T = r.y0 - (y1 - y0) >= this.pad ? t : Infinity, B = r.y1 + (y1 - y0) <= this.h - this.pad ? b : Infinity, m = Math.min(L, R, T, B);
    if (m === L) this.px = -l - 0.5; else if (m === R) this.px = ri + 0.5; else if (m === T) this.py = -t - 0.5; else this.py = b + 0.5; return true;
  }
  /** Liegt das Feld (Mitte unten bei x, y) in einer festen Zone? */
  blocked(x: number, y: number, w: number, h: number): boolean { return this.push(x - w / 2, y - h, x + w / 2, y, false, false); }
  /** Schiebt ein Feld so wenig wie möglich ins Freie. false, wenn es dafür weiter als `reach` wandern müsste. */
  fit(o: Spot, w: number, h: number, reach: number, soft = false): boolean {
    const x = o.x, y = o.y, p = this.pad, { safe } = this; let free = false;
    for (let i = 0; i < 8 && !free; i++) { o.x = Math.max(p + safe.l + w / 2, Math.min(this.w - p - safe.r - w / 2, o.x)); o.y = Math.max(p + h, Math.min(this.h - p, o.y)); free = !this.push(o.x - w / 2, o.y - h, o.x + w / 2, o.y, soft); if (!free) { o.x += this.px; o.y += this.py; } }
    return free && Math.hypot(o.x - x, o.y - y) <= reach;
  }
  /** Äußerster freier Punkt auf dem Strahl von (cx, cy) in Richtung (dx, dy) für eine Marke mit Halbmesser `half`. */
  edge(o: Spot, cx: number, cy: number, dx: number, dy: number, half: number, step = 7): Spot {
    if (!dx && !dy) dy = -1; const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, m = this.pad + half, { safe } = this;
    const tx = ux > 0 ? (this.w - safe.r - m - cx) / ux : ux < 0 ? (m + safe.l - cx) / ux : Infinity, ty = uy > 0 ? (this.h - safe.b - m - cy) / uy : uy < 0 ? (m + safe.t - cy) / uy : Infinity, far = Math.max(half * 2, Math.min(tx, ty));
    const free = () => !this.blocked(o.x, o.y + half, half * 2, half * 2) && !this.thumb(o, half) && !this.near(o, half * 2.2);
    for (let t = far; t > half * 2.6; t -= step) for (const side of this.m ? [0, half * 2.3, -half * 2.3] : [0]) {
      o.x = cx + ux * t - uy * side; o.y = cy + uy * t + ux * side; if (o.x >= m + safe.l && o.x <= this.w - m - safe.r && o.y >= m + safe.t && o.y <= this.h - m - safe.b && free()) return this.mark(o);
    }
    const t = Math.min(far, half * 2.6); o.x = cx + ux * t; o.y = cy + uy * t; return this.mark(o);
  }
  /** Daumenbereiche halten Randpfeile als Ganzes frei, auch in den Lücken zwischen den Tasten. */
  private thumb(o: Spot, half: number) { for (const r of this.thumbs) if (o.x + half > r.x0 && o.x - half < r.x1 && o.y + half > r.y0 && o.y - half < r.y1) return true; return false; }
  private near(o: Spot, d: number) { for (let i = 0; i < this.m; i++) if (Math.hypot(this.marks[i]!.x - o.x, this.marks[i]!.y - o.y) < d) return true; return false; }
  private mark(o: Spot): Spot { const k = (this.marks[this.m++] ??= { x: 0, y: 0 }); k.x = o.x; k.y = o.y; return o; }
}

/** Dauerhafte Teile der Anzeige, die Weltbeschriftungen verdrängen. */
const PARTS = '.vitals,.partner,.fd,.minimap,.hud-menu,.objective,.bossbar.on,.hint.on,.linkbar.on,.titles .zone:not(.out),.levelup.on,.downed.on,.wings,.medals,.disc,.dial-top>*';
/** Liest die belegten Zonen aus der Oberfläche; einige Male je Sekunde genügt. */
export function measureSpace(s: Space, root: HTMLElement) {
  s.w = innerWidth; s.h = innerHeight; s.rects.length = s.discs.length = s.thumbs.length = 0;
  const q = root.querySelector('.touch-probe')?.getBoundingClientRect(); if (q) { s.safe.l = Math.max(0, q.left); s.safe.t = Math.max(0, q.top); s.safe.r = Math.max(0, s.w - q.right); s.safe.b = Math.max(0, s.h - q.bottom); }
  for (const e of root.querySelectorAll(`.hud :is(${PARTS}),.t-pill.on`)) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) s.rects.push({ x0: r.left - 2, y0: r.top - 2, x1: r.right + 2, y1: r.bottom + 2, text: e.classList.contains('zone') }); }
  if (!root.classList.contains('touch')) return;
  for (const q of ['.t-btn:not(.off)', '.t-stick-ring']) {
    const b: Rect = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const e of root.querySelectorAll(q)) { const r = e.getBoundingClientRect(); if (r.width <= 1) continue; s.discs.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 + 2 }); b.x0 = Math.min(b.x0, r.left); b.x1 = Math.max(b.x1, r.right); b.y0 = Math.min(b.y0, r.top); }
    if (b.x1 < 0) continue; if ((b.x0 + b.x1) / 2 < s.w / 2) b.x0 = 0; else b.x1 = s.w; b.y1 = s.h; s.thumbs.push(b); // bis in die Bildecke
  }
}
