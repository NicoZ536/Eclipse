/**
 * Platzordnung über der Spielfläche. Feste Zonen (Leisten, Minimap, Tasten, Joystick) bleiben frei von Weltbeschriftungen;
 * Rufe und Namen weichen ihnen aus oder treten zurück. Reine Rechnung ohne DOM.
 */
import { viewH } from '../../input/viewport';

/** `text`: verdrängt nur Schrift, keine Randpfeile (Titel in der Bildmitte) */
export interface Rect { x0: number; y0: number; x1: number; y1: number; text?: boolean; /** Zeile einer Nachricht */ chat?: boolean; /** Zeile eines Fundes */ find?: boolean }
export interface Disc { x: number; y: number; r: number }
/** Verschobene Lage eines Feldes: Mitte unten */
export interface Spot { x: number; y: number }

/** Zeigt der Pfeil nach unten, steht die Entfernung über der Marke, sonst darunter. */
export const labelAbove = (dx: number, dy: number) => dy > 0.25 * Math.hypot(dx, dy);

const isText = (r: Rect) => !!r.text;
/** Seitlicher Versatz beim Suchen in Halbmessern der Marke */ const SIDES = [[0, 2.3, -2.3], [4.4, -4.4]], FAR_SIDES = [[0], [2.3, -2.3, 4.4, -4.4]];
export class Space {
  /** Eine feste Tafel kam dazu oder verschwand: vor dem nächsten Bild neu messen */ stale = false;
  w = 1; h = 1; pad = 6; /** gesperrte Ränder (Kerbe, Home-Balken) */ readonly safe = { l: 0, r: 0, t: 0, b: 0 }; readonly rects: Rect[] = []; readonly discs: Disc[] = []; readonly thumbs: Rect[] = []; /** Taste zum Ansprechen, solange sie steht */ talk: Rect | null = null;
  /** in diesem Bild bereits vergebene Felder */ private taken: Rect[] = []; private n = 0; private px = 0; private py = 0;
  /** Der zuletzt gesetzte Randpfeil fand keinen freien Platz */ cramped = false;
  /** in diesem Bild gesetzte Randpfeile */ private marks: Spot[] = []; private m = 0;
  /** in diesem Bild fest belegt: hier weicht jede Schrift, auch Namen */ private firm: Rect[] = []; private fn = 0; /** was in diesem Bild so belegt ist */ get marked(): readonly Rect[] { return this.firm.slice(0, this.fn); }
  begin() { this.n = this.m = this.fn = 0; }
  /** Zahl der vergebenen Felder; Zurücksetzen gibt später vergebene wieder frei */ get used() { return this.n; } set used(n: number) { this.n = n; }
  hold(x: number, y: number, w: number, h: number) { const r = (this.firm[this.fn] ??= { x0: 0, y0: 0, x1: 0, y1: 0 }); this.fn++; r.x0 = x - w / 2; r.x1 = x + w / 2; r.y0 = y - h; r.y1 = y; }
  /** Der eigene Held in diesem Bild: Sprechblasen über ihm werden durchscheinend */ own: Body | null = null;
  claim(x: number, y: number, w: number, h: number) { const r = (this.taken[this.n] ??= { x0: 0, y0: 0, x1: 0, y1: 0 }); this.n++; r.x0 = x - w / 2; r.x1 = x + w / 2; r.y0 = y - h; r.y1 = y; }
  /** Weg (px, py), um ein Feld aus dem ersten überlappenden Hindernis zu schieben; false = frei */
  private push(x0: number, y0: number, x1: number, y1: number, soft: boolean, text = true): boolean {
    if (this.wall(x0, y0, x1, y1, soft, text)) return true;
    for (const d of this.discs) {
      const nx = Math.max(x0, Math.min(x1, d.x)), ny = Math.max(y0, Math.min(y1, d.y)), dx = nx - d.x, dy = ny - d.y, q = Math.hypot(dx, dy); if (q >= d.r) continue;
      if (q > 0.5) { this.px = (dx / q) * (d.r - q + 0.5); this.py = (dy / q) * (d.r - q + 0.5); } else { this.px = (x0 + x1) / 2 < d.x ? d.x - d.r - x1 - 0.5 : d.x + d.r - x0 + 0.5; this.py = 0; } return true;
    }
    return false;
  }
  /** wie `push`, aber ohne Tasten und Joystick */
  private wall(x0: number, y0: number, x1: number, y1: number, soft: boolean, text: boolean): boolean {
    for (const r of this.rects) if ((text || !r.text) && this.out(r, x0, y0, x1, y1)) return true;
    if (text) for (let i = 0; i < this.fn; i++) if (this.out(this.firm[i]!, x0, y0, x1, y1)) return true;
    if (soft) for (let i = 0; i < this.n; i++) if (this.out(this.taken[i]!, x0, y0, x1, y1)) return true;
    return false;
  }
  private out(r: Rect, x0: number, y0: number, x1: number, y1: number): boolean {
    if (x0 >= r.x1 || x1 <= r.x0 || y0 >= r.y1 || y1 <= r.y0) return false; const l = x1 - r.x0, t = y1 - r.y0, ri = r.x1 - x0, b = r.y1 - y0; this.px = this.py = 0;
    // Nur in Richtungen schieben, in denen das Feld noch Platz im Bild hat
    const { safe } = this, L = r.x0 - (x1 - x0) >= this.pad + safe.l ? l : Infinity, R = r.x1 + (x1 - x0) <= this.w - this.pad - safe.r ? ri : Infinity, T = r.y0 - (y1 - y0) >= this.pad ? t : Infinity, B = r.y1 + (y1 - y0) <= this.h - this.pad ? b : Infinity, m = Math.min(L, R, T, B);
    if (m === L) this.px = -l - 0.5; else if (m === R) this.px = ri + 0.5; else if (m === T) this.py = -t - 0.5; else this.py = b + 0.5; return true;
  }
  /** Liegt das Feld (Mitte unten bei x, y) in einer festen Zone? */
  blocked(x: number, y: number, w: number, h: number, text = false): boolean { return this.push(x - w / 2, y - h, x + w / 2, y, false, text); }
  /** Was liegt unter einer Sprechblase? 0 = nichts, 1 = eine Figur oder Marke, 2 = Leisten, Tasten oder eine andere Blase. Streifen am Rand zählt nicht. */
  clash(x: number, y: number, w: number, h: number, held: readonly Rect[]): 0 | 1 | 2 {
    const x0 = x - w / 2 + 4, x1 = x + w / 2 - 4, y0 = y - h + 4, y1 = y - 4; for (const r of held) if (x0 < r.x0 + r.x1 / 2 && x1 > r.x0 - r.x1 / 2 && y0 < r.y0 && y1 > r.y0 - r.y1) return 2;
    return this.push(x0, y0, x1, y1, false) ? 2 : this.push(x0, y0, x1, y1, true) ? 1 : 0;
  }
  /** Liegt der Kreis auf einer Taste oder dem Joystick? */
  onDisc(x: number, y: number, r: number): boolean { for (const d of this.discs) if (Math.hypot(d.x - x, d.y - y) < d.r + r) return true; return false; /* hundertfach je Bild: ohne Funktionsobjekt */ }
  /** Liegt der Bildpunkt im Bild? Außerhalb gilt der Randpfeil. */
  inside(p: Spot & { visible: boolean }): boolean { return p.visible && p.x > 8 && p.y > 8 && p.x < this.w - 8 && p.y < this.h - 8; }
  /** Sieht man eine Marke mit Halbmesser `r` hier nicht mehr richtig? Unter Tasten und Tafeln oder halb außerhalb. */
  buried(x: number, y: number, r: number): boolean { return x < r + this.safe.l || x > this.w - r - this.safe.r || y < r || y > this.h - r || this.onDisc(x, y, r) || this.blocked(x, y + r, r * 2, r * 2); }
  /** Nächster freier Ort rundum für eine Marke mit Halbmesser `r`; bei gleichem Abstand gilt die Richtung `from`. false = nirgends, der Punkt bleibt. */
  nearest(o: Spot, r: number, from: number): boolean {
    const { x, y } = o, { safe, pad } = this, R = r + pad / 2, far = Math.max(this.w, this.h);
    for (let d = 4; d < far; d += 6) for (let i = 0; i < 24; i++) {
      const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12); o.x = x + Math.cos(a) * d; o.y = y + Math.sin(a) * d;
      if (o.x >= R + safe.l && o.x <= this.w - R - safe.r && o.y >= R && o.y <= this.h - R - safe.b && !this.onDisc(o.x, o.y, r) && !this.wall(o.x - r, o.y - r, o.x + r, o.y + r, true, true)) return true;
    }
    o.x = x; o.y = y; return false;
  }
  /** Schiebt ein Feld so wenig wie möglich ins Freie. false, wenn es dafür weiter als `reach` wandern müsste. */
  fit(o: Spot, w: number, h: number, reach: number, soft = false): boolean {
    const x = o.x, y = o.y, p = this.pad, { safe } = this; let free = false;
    for (let i = 0; i < 8 && !free; i++) { o.x = Math.max(p + safe.l + w / 2, Math.min(this.w - p - safe.r - w / 2, o.x)); o.y = Math.max(p + h, Math.min(this.h - p, o.y)); free = !this.push(o.x - w / 2, o.y - h, o.x + w / 2, o.y, soft); if (!free) { o.x += this.px; o.y += this.py; } }
    return free && Math.hypot(o.x - x, o.y - y) <= reach;
  }
  /**
   * Äußerster freier Punkt auf dem Strahl von (cx, cy) in Richtung (dx, dy) für eine Marke mit Halbmesser `half`.
   * `label` = Höhe der Beschriftung; sie steht auf der dem Pfeil abgewandten Seite (`labelAbove`) und braucht ebenfalls Platz. `tip` = Länge bis zur Pfeilspitze. `must`: Findet sich dort nichts, gilt der nächste freie Ort überhaupt.
   */
  edge(o: Spot, cx: number, cy: number, dx: number, dy: number, half: number, label = 0, tip = half, must = false, step = 7): Spot {
    if (!dx && !dy) dy = -1; const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, { safe, pad } = this, mx = pad + Math.max(half, tip * Math.abs(ux)), m = pad + Math.max(half, tip * Math.abs(uy)), above = labelAbove(ux, uy), up = above ? label : 0, down = above ? 0 : label, left = mx + safe.l, right = this.w - safe.r - mx, top = (above ? pad + half + up : m) + safe.t, bot = this.h - safe.b - (above ? m : pad + half + down);
    const tx = ux > 0 ? (right - cx) / ux : ux < 0 ? (left - cx) / ux : Infinity, ty = uy > 0 ? (bot - cy) / uy : uy < 0 ? (top - cy) / uy : Infinity, far = Math.max(half * 2, Math.min(tx, ty));
    const tm = (half + tip) / 2, tr = (tip - half) / 2; this.cramped = false; let text = false; const free = () => !this.covered(o, half, up, down) && !this.blocked(o.x, o.y + half + down, half * 2, half * 2 + label, text) && !this.thumb(o, half, up, down) && !this.near(o, half * 2.2 + label * 0.5) && !this.blocked(o.x + ux * tm, o.y + uy * tm + tr, tr * 2, tr * 2, text); // zuletzt die Pfeilspitze
    // Erst auf dem Strahl und knapp daneben, dann weiter seitlich. Findet sich nichts, gilt `cramped`: Die Marke soll dann schweigen und belegt nichts.
    // Zuerst neben Meldungen und Ortsnamen, denn die lägen darüber; erst wenn dort nichts frei ist, auch darunter
    for (let pass = this.rects.some(isText) ? 0 : 1; pass < 2; pass++) {
      text = pass === 0; for (const sides of this.m || this.fn ? SIDES : FAR_SIDES) for (let t = far; t > half * 2.6; t -= step) for (const s of sides) {
        const side = s * half; o.x = cx + ux * t - uy * side; o.y = cy + uy * t + ux * side; if (o.x >= left && o.x <= right && o.y >= top && o.y <= bot && free()) return this.mark(o);
      }
    }
    if (must) { o.x = Math.max(left, Math.min(right, cx + ux * far)); o.y = Math.max(top, Math.min(bot, cy + uy * far)); if (this.nearest(o, Math.max(tip, half + label), Math.atan2(-uy, -ux))) return this.mark(o); }
    this.cramped = true; const t = Math.min(far, half * 2.6); o.x = cx + ux * t; o.y = cy + uy * t; return o;
  }
  /** Daumenbereiche halten Randpfeile als Ganzes frei, auch in den Lücken zwischen den Tasten. */
  private thumb(o: Spot, half: number, up: number, down: number) { for (const r of this.thumbs) if (o.x + half > r.x0 && o.x - half < r.x1 && o.y + half + down > r.y0 && o.y - half - up < r.y1) return true; return false; }
  /** Rufe und Ringe über Gefallenen liegen höher als Randpfeile und würden sie verdecken. */
  private covered(o: Spot, half: number, up: number, down: number) { for (let i = 0; i < this.fn; i++) { const r = this.firm[i]!; if (o.x + half > r.x0 && o.x - half < r.x1 && o.y + half + down > r.y0 && o.y - half - up < r.y1) return true; } return false; }
  private near(o: Spot, d: number) { for (let i = 0; i < this.m; i++) if (Math.hypot(this.marks[i]!.x - o.x, this.marks[i]!.y - o.y) < d) return true; return false; }
  private mark(o: Spot): Spot { const k = (this.marks[this.m++] ??= { x: 0, y: 0 }); k.x = o.x; k.y = o.y; return o; }
}

/** Wie weit ein Feld in Schritten von `step` zur Seite muss, damit es auf keiner Taste und nicht auf dem Joystick liegt; 0 = es liegt frei oder findet nichts. */
export function aside(s: Pick<Space, 'discs'>, x0: number, y0: number, x1: number, y1: number, step: number): number {
  const hit = (dx: number) => s.discs.some((d) => Math.hypot(Math.max(x0 + dx, Math.min(x1 + dx, d.x)) - d.x, Math.max(y0, Math.min(y1, d.y)) - d.y) < d.r); for (let i = 0; i <= 25; i++) if (!hit(i * step)) return i * step; return 0;
}

/** Wie weit eine Zeile von ihrem Rand der Spalte (x0 bis x1) einrücken muss, damit sie neben der Taste steht statt darunter; 0 = sie liegt auf anderer Höhe. */
export function pastKey(key: Rect | null, w: number, x0: number, x1: number, y0: number, y1: number): number {
  if (!key || y1 <= key.y0 || y0 >= key.y1) return 0; return Math.max(0, Math.ceil(key.x0 + key.x1 < w ? key.x1 + 2 - x0 : x1 - key.x0 + 2));
}

/** Wie weit die Funde nach unten müssen, damit keine Ansage auf ihnen liegt: In flachen Fenstern stehen sie zu viert darunter statt daneben. */
export function under(rects: readonly Rect[], box: Rect): number {
  let y = box.y0; for (const q of rects) if (q.text && q.x0 < box.x1 && q.x1 > box.x0 && q.y0 < box.y0 + 24 && q.y1 > y) y = q.y1 + 2; return Math.round(y - box.y0);
}

/** Dauerhafte Teile der Anzeige, die Weltbeschriftungen verdrängen; die drei letzten sind Listen, deren Zeilen zählen. */
const PARTS = '.vitals,.v-extra,.partner,.minimap,.hud-menu,.hud-ping,.objective,.sea-strip,.bossbar,.hint,.linkbar,.intro-band,.downed,.wt,.wings,.medals,.disc,.dial-top>*,.hud-party,.feed,.titles,.soc-near,.soc-key,.soc-lines', LISTS = ['hud-party', 'feed', 'titles', 'soc-lines'];
/** Diese gelten nur, solange sie (oder ihre Hülle) `on` tragen */ const GATED = '.hud-ping,.bossbar,.hint,.linkbar,.downed,.wt,.soc-near,.soc-key', TEXTS = '.zone,.intro-band,.downed';
interface Part { el: Element; gate: Element | null; text: boolean; list: boolean }
interface Known { hud: Element; touch: Element | null; probe: Element | null; /** Meldungen am oberen Rand */ toasts: Element | null; /** „Nicht gesichert“ am Rand */ sign: Element | null; parts: Part[]; pills: Part[]; /** Tastenfeld liegt im Baum vor der Anzeige */ first: boolean; keys: { el: Element; size: number }[]; rings: { el: Element; size: number }[] }
/** Welche Elemente es sind, ändert sich nur mit einer neuen Anzeige oder Tastenebene; gesucht wird darum einmal, gemessen immer wieder. */
const known = new WeakMap<Element, Known>();
function lookup(root: HTMLElement): Known | null {
  const old = known.get(root); if (old && old.hud.isConnected && (old.touch ? old.touch.isConnected : !root.querySelector('.touch-layer'))) return old; const hud = root.querySelector('.hud'); if (!hud) return null;
  const touch = root.querySelector('.touch-layer'), part = (el: Element): Part => ({ el, gate: el.matches(GATED) ? el : el.matches('.intro-band') ? el.closest('.intro') : null, text: el.matches(TEXTS), list: LISTS.some((c) => el.classList.contains(c)) });
  const k: Known = { hud, touch, probe: root.querySelector('.touch-probe'), toasts: root.querySelector('.toasts'), sign: root.querySelector('.sys-sign'), parts: [...hud.querySelectorAll(PARTS)].map(part), pills: touch ? [...touch.querySelectorAll('.t-pill')].map((el) => ({ el, gate: el, text: false, list: false })) : [], first: !!touch && !!(touch.compareDocumentPosition(hud) & 4),
    keys: touch ? [...touch.querySelectorAll('.t-btn')].map((el) => ({ el, size: el.matches('.t-ult') ? 1.2 : 1 })) : [], rings: touch ? [...touch.querySelectorAll('.t-stick-ring')].map((el) => ({ el, size: 1 })) : [] };
  known.set(root, k); return k;
}
/** Steht das Aktionsschild über den Tasten? */
export const pillShown = (root: HTMLElement) => !!known.get(root)?.pills.some((p) => p.el.classList.contains('on'));
/** Höhe des Aktionsschilds in ganzen Punkten; 0 = es steht keins da. Lange Aufschriften und große Schrift machen es zweizeilig */
export const pillHeight = (root: HTMLElement) => { const p = known.get(root)?.pills.find((x) => x.el.classList.contains('on')); return p ? Math.round((p.el as HTMLElement).offsetHeight) : 0; };
/** Liest die belegten Zonen aus der Oberfläche; einige Male je Sekunde genügt. Am besten, bevor das Bild etwas schreibt: Dann muss der Browser dafür nicht umbrechen. */
export function measureSpace(s: Space, root: HTMLElement, without = '') {
  s.stale = false; s.w = innerWidth; s.h = viewH(); s.rects.length = s.discs.length = s.thumbs.length = 0; s.talk = null; const k = lookup(root); if (!k) return;
  const q = k.probe?.getBoundingClientRect(); if (q) { s.safe.l = Math.max(0, q.left); s.safe.t = Math.max(0, q.top); s.safe.r = Math.max(0, s.w - q.right); s.safe.b = Math.max(0, s.h - q.bottom); }
  const add = (el: Element, text: boolean) => { const r = el.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && !(without && el.matches(without))) s.rects.push({ x0: r.left - 2, y0: r.top - 2, x1: r.right + 2, y1: r.bottom + 2, text, chat: el.classList.contains('soc-heard'), find: el.classList.contains('fd') }); };
  const all = (list: Part[]) => { for (const p of list) { if (p.gate && !p.gate.classList.contains('on')) continue; if (p.list) { for (const e of p.el.children) if (!e.matches('.zone.out')) add(e, e.matches(TEXTS)); } else { const n = s.rects.length; add(p.el, p.text); if (s.rects.length > n && p.el.classList.contains('soc-key')) s.talk = s.rects[n]!; } } };
  if (k.first) all(k.pills); all(k.parts); if (!k.first) all(k.pills); if (k.toasts) for (const t of k.toasts.children) if (!t.matches('.out')) add(t, true);
  if (k.sign) add(k.sign, false);
  if (!root.classList.contains('touch') || k.hud.classList.contains('dead')) return; // Zuschauer haben weder Joystick noch Tasten
  for (const list of [k.keys, k.rings]) {
    const b: Rect = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const { el, size } of list) { if (el.classList.contains('off')) continue; const r = el.getBoundingClientRect(); if (r.width <= 1) continue; /* der Strahlenkranz ragt über die Taste */ s.discs.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: (r.width / 2) * size + 2 }); b.x0 = Math.min(b.x0, r.left); b.x1 = Math.max(b.x1, r.right); b.y0 = Math.min(b.y0, r.top); }
    if (b.x1 < 0) continue; if ((b.x0 + b.x1) / 2 < s.w / 2) b.x0 = 0; else b.x1 = s.w; b.y1 = s.h; s.thumbs.push(b); // bis in die Bildecke
  }
}

/** Fester Platz der Ansagen: Mitte, Oberkante und Breite */
export interface Slot { x: number; y: number; w: number }
/**
 * Unter Auftrag und Bossleiste (`top`), so breit wie der Raum zwischen dem, was in den nächsten `h` Punkten links und rechts steht.
 * Ist es dort schmaler als `least`, rückt der Platz unter die Nachbarn, höchstens bis zu einem Drittel des Bildes.
 */
export function slotFor(s: Pick<Space, 'rects' | 'discs' | 'w' | 'h' | 'safe'>, top: number, h: number, least = 0): Slot {
  const L = s.safe.l + 8, R = s.w - s.safe.r - 8, walls = [...s.rects.filter((q) => !q.text), ...s.discs.map((d) => ({ x0: d.x - d.r, x1: d.x + d.r, y0: d.y - d.r, y1: d.y + d.r }))];
  const at = (y: number): Slot => { let l = L, r = R; for (const q of walls) if (q.y1 > y && q.y0 < y + h) { if (q.x0 + q.x1 < s.w) l = Math.max(l, q.x1 + 8); else r = Math.min(r, q.x0 - 8); } return { x: Math.round((l + r) / 2), y: Math.round(y), w: Math.round(r - l) }; };
  let best = at(top); if (best.w < least) for (const y of walls.map((q) => q.y1 + 6).filter((y) => y > top && y < s.h / 3).sort((a, b) => a - b)) { const q = at(y); if (q.w > best.w) best = q; if (best.w >= least) break; }
  // Nehmen nur die Funde den Platz (zu viert stehen sie flach neben der Gruppe), reicht die Ansage über sie hinweg, aber nie auf feste Teile
  if (best.w < 160 && s.rects.some((q) => q.find)) return slotFor({ discs: s.discs, w: s.w, h: s.h, safe: s.safe, rects: s.rects.filter((q) => !q.find) }, top, h, least);
  return best.w < 160 ? { x: Math.round((L + R) / 2), y: best.y, w: Math.round(R - L) } : best;
}

const cross = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
/** Wie weit ein Titel aus den Zeilen `lines` nach unten rücken muss, damit er nichts überdeckt; null, wenn er bis `reach` nirgends passt. */
export function titleFits(s: Space, lines: readonly Rect[], avoid: readonly Rect[], reach: number): number | null {
  for (let dy = 0; dy <= reach; dy += 6) if (lines.every((l) => {
    const r: Rect = { x0: l.x0 - 4, x1: l.x1 + 4, y0: l.y0 + dy - 4, y1: l.y1 + dy + 4 }; if (r.x0 < s.safe.l || r.x1 > s.w - s.safe.r) return false;
    return !s.rects.some((q) => !q.text && cross(r, q)) && !avoid.some((q) => cross(r, q)) && !s.discs.some((d) => Math.hypot(Math.max(r.x0, Math.min(r.x1, d.x)) - d.x, Math.max(r.y0, Math.min(r.y1, d.y)) - d.y) < d.r);
  })) return dy;
  return null;
}
/** Fester Platz für die Worte eines Bosses, neben dem nichts frei ist: mittig in der ersten freien Zeile unter den Leisten. Darf Körper verdecken, aber weder Anzeigen noch andere Rufe (`held` wie bei `perch`: Mitte unten, Breite, Höhe). */
export function underBars(s: Space, o: Spot, w: number, h: number, held: readonly Rect[]): boolean {
  const calls = held.map((c) => ({ x0: c.x0 - c.x1 / 2, x1: c.x0 + c.x1 / 2, y0: c.y0 - c.y1, y1: c.y0 })), y0 = s.safe.t + 4, known = [...calls, ...s.rects.filter(isText)];
  const at = (x: number, avoid: readonly Rect[]) => { const dy = titleFits(s, [{ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h }], avoid, s.h * 0.6); if (dy !== null) { o.x = x; o.y = y0 + dy + h; } return dy !== null; };
  // Neben Randpfeilen und Ringen, dafür auch ein Stück aus der Mitte; sonst wenigstens auf keiner Leiste
  const free = [...known, ...s.marked]; for (const aside of [0, -0.06, 0.06, -0.12, 0.12]) if (at(s.w * (0.5 + aside), free)) return true;
  return at(s.w / 2, known);
}
/** Platz für einen Ruf: über dem Kopf, sonst neben der Figur, zuletzt darunter. `last` = bisherige Lage (bleibt möglichst), −1 = keine. */
export interface Body { x: number; y: number; w: number; h: number }
export function besideBody(s: Space, o: Spot, b: Body, w: number, h: number, last: number): number {
  const top = b.y - b.h, aside = (b.w + w) / 2 + 8, in_ = b.x < s.w / 2 ? 1 : -1; let best = -1, cost = Infinity, bx = 0, by = 0;
  for (let i = 0; i < 4; i++) {
    const x = i === 1 ? b.x + in_ * aside : i === 2 ? b.x - in_ * aside : b.x, y = i === 0 ? top - 7 : i === 3 ? b.y + h + 8 : Math.max(top + h, Math.min(b.y, top + h + 6)); o.x = x; o.y = y; if (!s.fit(o, w, h, 1e4, true)) continue;
    const c = Math.hypot(o.x - x, o.y - y) + [0, 26, 30, 60][i]! - (i === last ? 24 : 0); if (c < cost) { cost = c; best = i; bx = o.x; by = o.y; }
  }
  // Stehen zwei Figuren dicht hintereinander, schiebt sie `fit` nur zwischen beiden hin und her: dann stufenweise darüber, zuletzt darunter suchen
  for (let d = 8; best < 0 && d <= 200; d += 8) for (const side of [0, in_, -in_]) for (const i of [0, 3]) {
    const x = b.x + side * aside * 0.5, y = i ? b.y + h + 8 + d : top - 7 - d; if (best >= 0 || x - w / 2 < s.pad + s.safe.l || x + w / 2 > s.w - s.pad - s.safe.r || y - h < s.pad || y > s.h - s.pad || s.clash(x, y, w + 8, h + 8, [])) continue; best = i; bx = x; by = y;
  }
  if (best >= 0) { o.x = bx; o.y = by; } return best;
}

/**
 * Hält eine Beschriftung an ihrer Figur: `c` ist der Abstand zum Bezugspunkt (ax, ay). Nur dieser Abstand gleitet, wenn der Platz `o` ausweicht;
 * Bewegung der Figur und der Kamera macht die Beschriftung sofort mit. Früher glitt der Ort selbst und hinkte allem nach.
 */
export function cling(c: Spot, o: Spot, ax: number, ay: number, k: number) {
  const dx = o.x - ax, dy = o.y - ay; if (k >= 1 || Number.isNaN(c.x)) { c.x = dx; c.y = dy; } else { c.x += (dx - c.x) * k; c.y += (dy - c.y) * k; }
}

/** Platz einer Sprechblase über viele Bilder: `x`, `y` = Abstand zum Kopf, gleitet zu `tx`, `ty`. `side` siehe `besideBody`. */
export interface Perch extends Spot {
  side: number; tx: number; ty: number; /** wie sehr der Platz schon stört, ab 1 zieht die Blase um */ worn: number; /** Deckkraft */ seen: number; /** 1 = deckt voll, weniger = der eigene Held steht dahinter und scheint durch */ thin: number;
  /** wo sie im letzten Bild stand, und wo ihre Figur */ px: number; py: number; ax: number; ay: number; /** so lange kommt sie schon nicht an einer Anzeige vorbei */ stuck: number;
}
export const newPerch = (): Perch => ({ x: NaN, y: 0, side: -1, tx: 0, ty: 0, worn: 0, seen: 0, thin: 1, px: NaN, py: 0, ax: 0, ay: 0, stuck: 0 });
const between = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Schnellstes Gleiten um eine Anzeige herum, Punkte je Sekunde; was die Figur selbst läuft, kommt dazu */ const GLIDE = 600;
const near = { x: 0, y: 0 };
/** Nächster Ort für eine Blase, die weder Anzeigen noch Tasten noch andere Blasen deckt. Der bisherige Ort zählt mit, damit sie nicht zwischen zwei gleich guten wechselt. */
function clearSpot(s: Space, o: Spot, p: Perch, w: number, h: number, held: readonly Rect[]): boolean {
  const l = s.pad + s.safe.l + w / 2, r = s.w - s.pad - s.safe.r - w / 2, t = s.pad + h, b = s.h - s.pad, { x, y } = o, old = p.seen > 0 && !Number.isNaN(p.px); let best = Infinity;
  const xs = [x], ys = [y], add = (x0: number, y0: number, x1: number, y1: number) => { xs.push(x0 - w / 2, x1 + w / 2); ys.push(y0, y1 + h); };
  if (old) { xs.push(p.px); ys.push(p.py); } for (const q of s.rects) add(q.x0, q.y0, q.x1, q.y1); for (const d of s.discs) add(d.x - d.r, d.y - d.r, d.x + d.r, d.y + d.r); for (const c of held) add(c.x0 - c.x1 / 2, c.y0 - c.y1, c.x0 + c.x1 / 2, c.y0);
  for (const cx of xs) if (cx >= l && cx <= r) for (const cy of ys) if (cy >= t && cy <= b) {
    const cost = Math.hypot(cx - x, cy - y) + (old ? 0.85 * Math.hypot(cx - p.px, cy - p.py) : 0); if (cost < best && s.clash(cx, cy, w, h, held) < 2) { best = cost; near.x = cx; near.y = cy; }
  }
  return best < Infinity;
}
/**
 * Hält eine Sprechblase ruhig an ihrer Figur. Sie sucht sich einmal einen Platz und behält ihn; läuft kurz jemand darunter durch, bleibt sie stehen.
 * Käme sie auf eine Leiste, eine Taste oder eine andere Blase, gleitet sie an deren Kante entlang, auch wenn die Figur dahinter oder außerhalb des Bildes läuft. Kommt sie dort nicht vorbei, blendet sie aus und am neuen Platz wieder ein: Sie springt nie sichtbar und deckt keine Anzeige.
 * Erst wenn der Umweg lange groß bleibt (0,45 s) oder sie eine Figur verdeckt (1,2 s, beim eigenen Helden 0,6 s, denn dort scheint sie durch und ist kaum zu lesen), wechselt sie die Seite. `o` = Ort im Bild, `held` = Blasen dieses Bildes (Mitte unten, Breite, Höhe).
 */
export function perch(s: Space, o: Spot, p: Perch, b: Body, w: number, h: number, dt: number, held: readonly Rect[]): boolean {
  const { safe, pad } = s, l = pad + safe.l, r = s.w - pad - safe.r, ax = between(b.x, l, r), ay = between(b.y - b.h, pad, s.h - pad); // außerhalb des Bildes zählt der Rand
  const put = (dx: number, dy: number) => { o.x = between(ax + dx, l + w / 2, r - w / 2); o.y = between(ay + dy, pad + h, s.h - pad); };
  let hit: 0 | 1 | 2 = 2;
  if (p.side >= 0) { put(p.tx, p.ty); hit = s.clash(o.x, o.y, w, h, held); const far = hit === 2 && Math.hypot(p.px - o.x, p.py - o.y) > 40; p.worn = hit ? p.worn + dt / (far ? 0.45 : hit === 2 ? 2.5 : p.thin < 0.5 ? 0.6 : 1.2) : Math.max(0, p.worn - dt * 2); }
  if (p.side < 0 || p.worn >= 1) {
    const at = { x: ax, y: ay + b.h, w: b.w, h: b.h }; let side = p.side < 0 ? -1 : besideBody(s, o, at, w + 24, h + 16, p.side); if (side >= 0) o.y -= 8; /* mit Luft ringsum, damit sie nicht gleich wieder weichen muss */ else side = besideBody(s, o, at, w, h, p.side);
    if (side < 0) { put(0, -7); if (clearSpot(s, o, p, w, h, held)) { side = 0; o.x = near.x; o.y = near.y; } } // neben der Figur geht es nicht, etwa unten zwischen Joystick und Tasten: der nächste freie Ort im Bild
    if (side >= 0) { p.side = side; p.tx = o.x - ax; p.ty = o.y - ay; p.worn = 0; if (p.seen <= 0) { p.x = p.tx; p.y = p.ty; } } else if (hit === 1) p.worn = 0; /* nirgends besser */ else p.side = -1;
  }
  const k = 1 - Math.exp(-dt * 7); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; put(p.x, p.y);
  const lit = guard(s, o, p, Math.hypot(ax - p.ax, ay - p.ay) + GLIDE * dt, w, h, dt, held) && p.side >= 0; p.ax = ax; p.ay = ay; p.seen = between(p.seen + (lit ? dt * 8 : -dt * 12) /* schneller weg als da: Unter einem Ortsnamen soll nichts stehen bleiben */, 0, 1);
  const m = s.own, over = !!m && Math.abs(o.x - m.x) < (w + m.w) / 2 - 4 && o.y > m.y - m.h + 4 && o.y - h < m.y - 4; p.thin += ((over ? 0.28 : 1) - p.thin) * (1 - Math.exp(-dt * 12)); return p.side >= 0;
}
/** Führt die Blase vom letzten Ort zum gewünschten `o`, höchstens `step` weit und nie über eine Anzeige. false = sie soll ausblenden. */
function guard(s: Space, o: Spot, p: Perch, step: number, w: number, h: number, dt: number, held: readonly Rect[]): boolean {
  const free = (x: number, y: number) => s.clash(x, y, w, h, held) < 2, go = (x: number, y: number) => { o.x = p.px = x; o.y = p.py = y; }; let ok = free(o.x, o.y); if (!ok && (ok = clearSpot(s, o, p, w, h, held))) { o.x = near.x; o.y = near.y; }
  if (p.seen <= 0 || Number.isNaN(p.px)) { p.stuck = 0; go(o.x, o.y); return ok; } if (!ok) { go(p.px, p.py); return false; }
  const dx = o.x - p.px, dy = o.y - p.py, d = Math.hypot(dx, dy), f = d > step ? step / d : 1, x = p.px + dx * f, y = p.py + dy * f;
  if (!free(p.px, p.py)) { // eine Anzeige oder eine andere Blase kam ihr in die Quere: Platz machen, aber nicht über die nächste Anzeige
    if (s.clash(x, y, w, h, []) === 2 && s.clash(p.px, p.py, w, h, []) < 2) go(p.px, p.py); else go(x, y); return free(x, y) && p.px === x && p.py === y;
  }
  if (free(x, y)) { p.stuck = 0; go(x, y); return true; }
  const sx = p.px + Math.sign(dx) * Math.min(Math.abs(dx), step), sy = p.py + Math.sign(dy) * Math.min(Math.abs(dy), step), a = Math.abs(dx) > 1 && free(sx, p.py), c = Math.abs(dy) > 1 && free(p.px, sy);
  if (a && (!c || Math.abs(dx) > Math.abs(dy))) go(sx, p.py); else if (c) go(p.px, sy); else { p.stuck += dt; go(p.px, p.py); }
  return p.stuck < 0.12;
}
