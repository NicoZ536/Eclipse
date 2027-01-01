import './chart.css';
import { clear, h, keyed } from './dom';
import { grow } from '../core/wheel';

/**
 * Gemeinsame Diagramme des Editors: Verlauf (Linie oder gestapelt), Verteilung und Flammenansicht, alle auf Canvas und für tausende Werte ausgelegt.
 * Bedienung überall gleich: Zeigen = Werte, Ziehen = Zeitraum wählen, Klick = Stelle wählen, Mausrad = Zoom, Umschalt + Ziehen = Verschieben, Doppelklick = alles zurück.
 * Diagramme mit demselben `ChartLink` teilen sich Ausschnitt, Fadenkreuz und Auswahl.
 */

/** Reihenfarben auf dunklem Grund, in fester Reihenfolge vergeben; Nachbarn sind auch bei Farbfehlsichtigkeit unterscheidbar (gegen --panel geprüft). Mehr als acht Reihen gehören zusammengefasst. */
export const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'] as const;
export const NEUTRAL = '#8b8794';
const INK = '#e6e1d6', DIM = '#9a94a4', GRID = '#2c2a34', AXIS = '#4a4654', SURFACE = '#1b1a21', GOLD = '#d9b36a', TONE = { bad: '#e0705f', warn: '#dfa94c', info: '#9a94a4' } as const;
const FONT = "12px 'Alegreya Sans', system-ui, sans-serif";

// ------------------------------------------------------------ Reine Rechnung
/** Zahl in deutscher Schreibweise; große Werte mit Tausenderpunkt */
export function num(v: number, digits = v === 0 ? 0 : Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0): string {
  if (!Number.isFinite(v)) return '–'; const [a, b] = Math.abs(v).toFixed(digits).split('.'), s = a!.replace(/\B(?=(\d{3})+$)/g, '.'); return `${v < 0 && Number(v.toFixed(digits)) !== 0 ? '−' : ''}${s}${b ? `,${b}` : ''}`;
}
/** Ringpuffer mit fortlaufender Nummer: `at(i)` gilt für `first <= i < end`, Älteres ist überschrieben. */
export class Ring {
  readonly data: Float64Array; end = 0;
  constructor(readonly cap: number) { this.data = new Float64Array(cap); }
  get first() { return Math.max(0, this.end - this.cap); } get length() { return this.end - this.first; }
  push(v: number) { this.data[this.end++ % this.cap] = v; }
  at(i: number) { return i >= this.first && i < this.end ? this.data[i % this.cap]! : NaN; }
  set(i: number, v: number) { if (i >= this.first && i < this.end) this.data[i % this.cap] = v; }
  clear() { this.end = 0; }
}
/** Runde Teilstriche von 0 (oder `lo`) bis mindestens `hi` */
export function ticks(lo: number, hi: number, count: number): number[] {
  const span = hi - lo; if (!(span > 0) || !Number.isFinite(span)) return [lo]; const raw = span / Math.max(1, count), p = 10 ** Math.floor(Math.log10(raw)), f = raw / p, step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p, out: number[] = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) out.push(Number((k * step).toPrecision(12))); return out;
}
/** Verlauf aus steigenden x-Werten; Nummern laufen von `first` bis vor `end`. Ein Ringpuffer passt ebenso hinein wie eine gespeicherte Aufnahme. */
export interface Source { readonly first: number; readonly end: number; x(i: number): number; y(series: number, i: number): number }
/** Nummer des ersten Werts mit x >= `at` */
export function indexAt(s: Source, at: number): number { let a = s.first, b = s.end; while (a < b) { const m = (a + b) >> 1; if (s.x(m) < at) a = m + 1; else b = m; } return a; }
/** Nummer des Werts, der `at` am nächsten liegt; -1 ohne Werte */
export function nearest(s: Source, at: number): number { if (s.end <= s.first) return -1; const i = indexAt(s, at); if (i >= s.end) return s.end - 1; return i > s.first && at - s.x(i - 1) < s.x(i) - at ? i - 1 : i; }
/** Kleinster und größter Wert je Spalte: So geht auch bei tausend Werten je Bildpunkt keine Spitze verloren. Leere Spalten sind NaN. */
export function columns(s: Source, series: number, from: number, to: number, width: number): { lo: Float64Array; hi: Float64Array } {
  const lo = new Float64Array(width).fill(NaN), hi = new Float64Array(width).fill(NaN), k = width / (to - from);
  for (let i = indexAt(s, from); i < s.end; i++) { const x = s.x(i); if (x > to) break; const v = s.y(series, i); if (Number.isNaN(v)) continue; const c = Math.min(width - 1, Math.floor((x - from) * k)); if (!(lo[c]! <= v)) lo[c] = v; if (!(hi[c]! >= v)) hi[c] = v; }
  return { lo, hi };
}
/** Teilt Werte in gleich breite Klassen; Ausreißer über `hi` zählen in die letzte. */
export function bins(values: ArrayLike<number>, lo: number, hi: number, count: number): number[] { const out = new Array<number>(count).fill(0), k = count / (hi - lo || 1); for (let i = 0; i < values.length; i++) { const v = values[i]!; if (Number.isFinite(v)) out[Math.max(0, Math.min(count - 1, Math.floor((v - lo) * k)))]!++; } return out; }

// ------------------------------------------------------------ Gemeinsamer Zustand
export interface Span { from: number; to: number }
/** Verbindet Diagramme derselben Zeitachse. `view` null = läuft mit den neuesten Werten mit. */
export class ChartLink {
  view: Span | null = null; cursor: number | null = null; range: Span | null = null; private ears = new Set<(what: 'view' | 'cursor' | 'range') => void>();
  on(fn: (what: 'view' | 'cursor' | 'range') => void): () => void { this.ears.add(fn); return () => { this.ears.delete(fn); }; }
  private tell(what: 'view' | 'cursor' | 'range') { for (const f of this.ears) f(what); }
  look(v: Span | null) { this.view = v; this.tell('view'); } point(x: number | null) { if (x === this.cursor) return; this.cursor = x; this.tell('cursor'); } select(r: Span | null) { this.range = r; this.tell('range'); }
  reset() { this.view = this.range = null; this.tell('view'); this.tell('range'); }
}

// ------------------------------------------------------------ Leinwand
interface Surface { el: HTMLElement; canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; w: number; h: number; dirty(): void; dispose(): void }
/** Zeichenfläche, die sich nach ihrer Größe richtet und höchstens einmal je Bild zeichnet */
function surface(height: number, label: string, paint: () => void): Surface {
  const canvas = h<HTMLCanvasElement>('canvas', { tabindex: '0', role: 'img', 'aria-label': label }), el = h('div.ch-area', { style: `height:${height}px` }, canvas), s: Surface = { el, canvas, g: canvas.getContext('2d')!, w: 0, h: height, dirty: () => { if (!asked) asked = requestAnimationFrame(go); }, dispose: () => { sizes.disconnect(); cancelAnimationFrame(asked); } }; let asked = 0;
  const go = () => { asked = 0; if (!canvas.isConnected || !s.w || !s.h) return; const d = Math.min(3, devicePixelRatio || 1), W = Math.round(s.w * d), H = Math.round(s.h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } s.g.setTransform(d, 0, 0, d, 0, 0); s.g.clearRect(0, 0, s.w, s.h); s.g.font = FONT; paint(); };
  const sizes = new ResizeObserver(() => { s.w = el.clientWidth; s.h = el.clientHeight; s.dirty(); }); sizes.observe(el); return s;
}
type TipRow = { color?: string; label: string; value: string };
/** Hinweis neben dem Zeiger, bleibt immer im Diagramm */
function tip(host: HTMLElement) {
  const el = h('div.ch-tip', { hidden: true }); host.append(el);
  return { hide() { el.hidden = true; }, show(x: number, y: number, title: string, rows: TipRow[]) { clear(el, h('b', title), ...rows.map((r) => h('p', r.color ? h('i', { style: `background:${r.color}` }) : null, h('span', r.label), h('em', r.value)))); el.hidden = false; const w = el.offsetWidth, W = host.clientWidth; el.style.left = `${Math.max(2, x + 14 + w > W ? Math.min(x - w - 12, W - w - 2) : x + 14)}px`; el.style.top = `${Math.min(Math.max(0, y - 20), Math.max(0, host.clientHeight - el.offsetHeight))}px`; } };
}
const line = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, dash: number[] = []) => { g.strokeStyle = color; g.lineWidth = 1; g.setLineDash(dash); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); };
/** Kürzt einen Text auf die Breite */
function fitText(g: CanvasRenderingContext2D, t: string, w: number): string { if (g.measureText(t).width <= w) return t; let n = Math.floor(t.length * (w / g.measureText(t).width)); while (n > 1 && g.measureText(`${t.slice(0, n)}…`).width > w) n--; return n > 1 ? `${t.slice(0, n)}…` : ''; }

// ------------------------------------------------------------ Verlauf
export interface Series { label: string; color: string; /** nicht gezeigt; der Benutzer schaltet das in der Legende */ off?: boolean }
export interface Limit { value: number; label: string; tone?: 'warn' | 'bad' | 'info' }
export interface Mark { x: number; label: string; tone?: 'warn' | 'bad' | 'info' }
export interface TimeChartOptions {
  title: string; unit: string; kind?: 'line' | 'stack'; series: Series[]; source: Source; link?: ChartLink; height?: number;
  /** Breite des mitlaufenden Ausschnitts in x-Einheiten */ span?: number; /** ganze Reihe zeigen statt mitzulaufen (gespeicherte Aufnahmen) */ whole?: boolean | (() => boolean);
  /** Grenzlinien */ limits?: () => Limit[]; /** Ereignisse auf der Zeitachse */ marks?: () => Mark[];
  /** Einzelne Ausreißer stauchen das Diagramm nicht; was darüber liegt, bekommt eine Spitze am oberen Rand */ robust?: boolean; /** mindestens so hoch */ least?: number;
  format?(v: number): string; xLabel?(x: number): string; /** Klick auf eine Stelle */ onPick?(index: number, x: number): void; /** Text, solange nichts da ist */ empty?: string; /** Zusatzzeilen im Hinweis */ more?(index: number): TipRow[];
}
export interface TimeChart { el: HTMLElement; readonly link: ChartLink; draw(): void; /** andere Daten in dasselbe Diagramm */ use(source: Source, series?: Series[]): void; /** kurzer Text neben dem Titel */ note(text: string): void; dispose(): void }

export function timeChart(o: TimeChartOptions): TimeChart {
  const link = o.link ?? new ChartLink(), stack = o.kind === 'stack', fmt = o.format ?? ((v: number) => num(v)), xl = o.xLabel ?? ((x: number) => `${num(x, 1)} s`), pad = { l: 44, r: 8, t: 8, b: 18 }; let src = o.source, series = o.series, now: Span = { from: 0, to: 1 }, drag: { x: number; pan: Span | null } | null = null, over: { x: number; y: number } | null = null, picking = 0;
  const s = surface(o.height ?? 110, `${o.title} in ${o.unit}`, paint), hint = tip(s.el), head = h('span.ch-now'), legend = h('div.ch-legend'), none = h('p.ch-none', { hidden: true }, o.empty ?? 'Noch keine Werte'), live = h('button.ed-btn.ch-live', { type: 'button', hidden: true, title: 'Ausschnitt und Auswahl aufheben (Doppelklick)', onclick: () => link.reset() }); s.el.append(none, live);
  const entire = () => (typeof o.whole === 'function' ? o.whole() : !!o.whole), el = h('div.ch', h('div.ch-head', h('b', o.title), head), legend, s.el), shown = () => series.map((_, i) => i).filter((i) => !series[i]!.off);
  const keys = () => { if (series.length < 2) { clear(legend); return; } clear(legend, ...series.map((q, i) => h('button.ch-key', { type: 'button', class: q.off ? 'off' : '', 'aria-pressed': String(!q.off), title: `${q.label} aus- oder einblenden, ${keyed('mit Strg allein zeigen')}`, onclick: (e: MouseEvent) => { if (e.ctrlKey || e.metaKey) { const alone = series.every((x, k) => (k === i ? !x.off : x.off)); series.forEach((x, k) => { x.off = !alone && k !== i; }); } else q.off = !q.off; keys(); s.dirty(); } }, h('i', { style: `background:${q.color}` }), q.label))); };
  /** gezeigter Ausschnitt */
  const frame = (): Span => { if (link.view) return link.view; const a = src.first < src.end ? src.x(src.first) : 0, b = src.first < src.end ? src.x(src.end - 1) : 1; return entire() ? { from: a, to: Math.max(b, a + 1e-6) } : { from: b - (o.span ?? 20), to: b }; };
  const W = () => Math.max(1, s.w - pad.l - pad.r), H = () => Math.max(1, s.h - pad.t - pad.b), toX = (x: number) => pad.l + ((x - now.from) / (now.to - now.from)) * W(), fromX = (px: number) => now.from + ((px - pad.l) / W()) * (now.to - now.from);

  function paint() {
    const { g } = s, w = W(), hh = H(), on = shown(), n = Math.floor(w); now = frame(); const has = src.end > src.first; none.hidden = has; live.hidden = !link.view && !link.range; live.textContent = entire() ? 'Alles zeigen' : 'Zurück zu live'; if (!has) return;
    // Werte je Spalte; beim Stapel zählt das Bild mit der größten Summe, damit Ruckler sichtbar bleiben
    let top = o.least ?? 0; const cols: { lo: Float64Array; hi: Float64Array }[] = [], pick = stack ? new Int32Array(n).fill(-1) : null, sums = stack ? new Float64Array(n) : null, all: number[] = [];
    if (pick && sums) { const k = n / (now.to - now.from); for (let i = indexAt(src, now.from); i < src.end; i++) { const x = src.x(i); if (x > now.to) break; let v = 0; for (const q of on) v += src.y(q, i) || 0; const c = Math.min(n - 1, Math.floor((x - now.from) * k)); if (pick[c]! < 0 || v > sums[c]!) { pick[c] = i; sums[c] = v; } } for (let c = 0; c < n; c++) if (pick[c]! >= 0) all.push(sums[c]!); }
    else for (const q of on) { const c = columns(src, q, now.from, now.to, n); cols.push(c); for (const v of c.hi) if (!Number.isNaN(v)) all.push(v); }
    let most = 0; for (const v of all) if (v > most) most = v; if (o.robust && all.length > 20) { const l = all.slice().sort((a, b) => a - b); most = Math.min(most, Math.max(l[Math.floor(l.length * 0.97)]! * 1.7, o.least ?? 0)); } top = Math.max(top, most * 1.08) || 1;
    const limits = o.limits?.() ?? []; for (const l of limits) if (l.value > top && l.value < top * 2.2) top = l.value * 1.08; const y = (v: number) => pad.t + hh - (Math.min(v, top) / top) * hh;
    // Raster und Achsen
    g.textBaseline = 'middle'; g.textAlign = 'right'; for (const t of ticks(0, top, Math.max(2, Math.floor(hh / 26)))) { const py = Math.round(y(t)) + 0.5; line(g, pad.l, py, pad.l + w, py, t ? GRID : AXIS); g.fillStyle = DIM; g.fillText(fmt(t).replace(/,0+$/, ''), pad.l - 5, Math.max(6, py)); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const xt = ticks(now.from, now.to, Math.max(2, Math.floor(w / 90))); let said = ''; for (const t of xt) { const px = toX(t), text = xl(t).replace(/,0+(?=\D|$)/, ''); if (px < pad.l + 14 || px > pad.l + w - 14 || t < Math.min(0, src.x(src.first)) || text === said) continue; said = text; g.fillStyle = DIM; g.fillText(text, px, s.h - 4); line(g, Math.round(px) + 0.5, pad.t + hh, Math.round(px) + 0.5, pad.t + hh + 3, AXIS); }
    if (link.range) { const a = Math.max(pad.l, toX(link.range.from)), b = Math.min(pad.l + w, toX(link.range.to)); if (b > a) { g.fillStyle = '#d9b36a26'; g.fillRect(a, pad.t, b - a, hh); line(g, a, pad.t, a, pad.t + hh, GOLD); line(g, b, pad.t, b, pad.t + hh, GOLD); } }
    g.save(); g.beginPath(); g.rect(pad.l, pad.t - 4, w, hh + 5); g.clip();
    if (pick) {
      const base = new Float64Array(n), step = w / n; let last = -1; for (let c = 0; c < n; c++) if (pick[c]! < 0 && last >= 0 && c - last < 12) pick[c] = pick[last]!; else if (pick[c]! >= 0) last = c;
      for (const q of on) { g.fillStyle = series[q]!.color; g.beginPath(); for (let c = 0; c < n; c++) { if (pick[c]! < 0) continue; const v = src.y(q, pick[c]!) || 0; if (v <= 0) continue; const a = y(base[c]!), b = y(base[c]! + v), gap = a - b > 3 ? 0.8 : 0; g.rect(pad.l + c * step, b + gap, step + 0.3, Math.max(0, a - b - gap)); base[c]! += v; } g.fill(); }
      peaks(base);
    } else on.forEach((q, k) => {
      const c = cols[k]!; g.strokeStyle = series[q]!.color; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath(); let pen = false, empty = 0; const gap = Math.max(10, n / 12);
      for (let i = 0; i < n; i++) { if (Number.isNaN(c.hi[i]!)) { empty++; if (empty > gap) pen = false; continue; } empty = 0; const px = pad.l + i + 0.5, a = y(c.hi[i]!), b = y(c.lo[i]!); if (pen) g.lineTo(px, b); else g.moveTo(px, b); if (a !== b) g.lineTo(px, a); pen = true; } g.stroke(); peaks(c.hi);
    });
    g.restore();
    function peaks(v: Float64Array) { g.fillStyle = TONE.bad; let last = -9; for (let i = 0; i < n; i++) if (v[i]! > top * 1.0001 && i - last > 5) { last = i; const x = pad.l + i + 0.5; g.beginPath(); g.moveTo(x - 4, pad.t + 3); g.lineTo(x + 4, pad.t + 3); g.lineTo(x, pad.t - 4); g.fill(); } }
    let side = false; for (const l of limits) if (l.value <= top) { const right = side; side = !side; /* abwechselnd links und rechts, sonst überdecken sich nahe Grenzen */ const py = Math.round(y(l.value)) + 0.5, c = TONE[l.tone ?? 'warn']; line(g, pad.l, py, pad.l + w, py, c, [5, 4]); g.textAlign = 'left'; const t = l.label, tw = g.measureText(t).width, lx = right ? pad.l + w - tw - 9 : pad.l + 3; g.fillStyle = '#1b1a21d0'; g.fillRect(lx, py - 14, tw + 6, 13); g.fillStyle = INK; g.fillText(t, lx + 3, py - 4); }
    for (const m of o.marks?.() ?? []) { const px = toX(m.x); if (px < pad.l || px > pad.l + w) continue; line(g, px, pad.t, px, pad.t + hh, `${TONE[m.tone ?? 'info']}90`, [2, 3]); g.fillStyle = TONE[m.tone ?? 'info']; g.beginPath(); g.arc(px, pad.t + hh, 3.5, 0, 7); g.fill(); }
    if (link.cursor !== null) {
      const i = nearest(src, link.cursor), px = i < 0 ? -1 : toX(src.x(i)); if (px >= pad.l - 1 && px <= pad.l + w + 1) {
        line(g, px, pad.t, px, pad.t + hh, INK); if (!stack) for (const q of on) { const v = src.y(q, i); if (Number.isNaN(v)) continue; g.beginPath(); g.arc(px, y(v), 4, 0, 7); g.fillStyle = series[q]!.color; g.fill(); g.lineWidth = 2; g.strokeStyle = SURFACE; g.stroke(); }
        if (over) { const rows = on.map((q): TipRow => ({ color: series[q]!.color, label: series[q]!.label, value: `${fmt(src.y(q, i))} ${o.unit}` })), sum = on.reduce((a, q) => a + (src.y(q, i) || 0), 0), mark = (o.marks?.() ?? []).filter((m) => Math.abs(toX(m.x) - px) < 5).slice(0, 2).map((m): TipRow => ({ label: m.label, value: '' })); hint.show(px, over.y, xl(src.x(i)), [...(stack ? [...rows.filter((_, k) => src.y(on[k]!, i) > 0.005).reverse(), { label: 'Summe', value: `${fmt(sum)} ${o.unit}` }] : rows), ...(o.more?.(i) ?? []), ...mark]); }
      } else hint.hide();
    }
  }

  const at = (e: PointerEvent | WheelEvent | MouseEvent) => { const r = s.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, bound = (v: Span): Span => { const a = src.first < src.end ? src.x(src.first) : 0, b = src.first < src.end ? src.x(src.end - 1) : 1, len = Math.min(v.to - v.from, Math.max(b - a, 1e-3)), from = Math.max(a, Math.min(b - len, v.from)); return { from, to: from + len }; };
  const zoom = (k: number, x: number) => { const v = frame(), len = Math.max((v.to - v.from) * k, 0.02), t = (x - v.from) / (v.to - v.from); link.look(bound({ from: x - len * t, to: x + len * (1 - t) })); };
  s.canvas.addEventListener('pointermove', (e) => { over = at(e); if (drag?.pan) { const d = ((drag.x - over.x) / W()) * (drag.pan.to - drag.pan.from); link.look(bound({ from: drag.pan.from + d, to: drag.pan.to + d })); return; } if (drag && Math.abs(over.x - drag.x) > 3) { const a = fromX(drag.x), b = fromX(over.x); link.select({ from: Math.min(a, b), to: Math.max(a, b) }); } link.point(fromX(Math.max(pad.l, Math.min(pad.l + W(), over.x)))); s.dirty(); });
  s.canvas.addEventListener('pointerleave', () => { over = null; hint.hide(); if (!drag) link.point(null); });
  s.canvas.addEventListener('pointerdown', (e) => { if (e.button > 1) return; e.preventDefault(); s.canvas.focus({ preventScroll: true }); s.canvas.setPointerCapture(e.pointerId); const pan = e.button === 1 || e.shiftKey; if (!link.view && !entire()) link.look({ ...now }); /* der Ausschnitt soll beim Wählen nicht weglaufen */ drag = { x: at(e).x, pan: pan ? { ...now } : null }; });
  s.canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (!d || d.pan) return; const p = at(e); if (Math.abs(p.x - d.x) > 3) return; if (link.range) { link.select(null); return; } const i = nearest(src, fromX(p.x)); clearTimeout(picking); if (i >= 0 && o.onPick) picking = window.setTimeout(() => o.onPick!(i, src.x(i)), 260); /* ein Doppelklick hebt den Ausschnitt auf und wählt nichts */ }); s.canvas.addEventListener('pointercancel', () => { drag = null; });
  s.canvas.addEventListener('dblclick', () => { clearTimeout(picking); link.reset(); });
  s.canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { const v = frame(), d = (((e.deltaX || e.deltaY) / W()) * (v.to - v.from)); link.look(bound({ from: v.from + d, to: v.to + d })); } else zoom(1 / grow(e, 0.0018), fromX(at(e).x)); }, { passive: false });
  s.canvas.addEventListener('keydown', (e) => {
    const i = nearest(src, link.cursor ?? now.to), go = (k: number) => { if (i < 0) return; const j = Math.max(src.first, Math.min(src.end - 1, k)); over = { x: 0, y: 20 }; if (!link.view && !entire()) link.look({ ...now }); link.point(src.x(j)); const v = frame(); if (src.x(j) < v.from || src.x(j) > v.to) link.look(bound({ from: src.x(j) - (v.to - v.from) / 2, to: src.x(j) + (v.to - v.from) / 2 })); };
    if (e.key === 'ArrowLeft') go(i - (e.shiftKey ? 10 : 1)); else if (e.key === 'ArrowRight') go(i + (e.shiftKey ? 10 : 1)); else if (e.key === 'Home') go(src.first); else if (e.key === 'End') go(src.end - 1); else if (e.key === '+') zoom(0.7, link.cursor ?? (now.from + now.to) / 2); else if (e.key === '-') zoom(1.4, link.cursor ?? (now.from + now.to) / 2); else if (e.key === 'Enter' && i >= 0) o.onPick?.(i, src.x(i)); else if (e.key === 'Escape' && (link.view || link.range)) link.reset(); else return; e.preventDefault(); e.stopPropagation();
  });
  const off = link.on(() => { if (link.cursor === null) hint.hide(); s.dirty(); }); keys();
  return { el, link, draw: s.dirty, use(source, list) { src = source; if (list) series = list; keys(); s.dirty(); }, note(t) { if (head.textContent !== t) head.textContent = t; }, dispose() { clearTimeout(picking); off(); s.dispose(); } };
}

// ------------------------------------------------------------ Verteilung
export interface Heap { label: string; color: string; values: ArrayLike<number> }
export interface Histogram { el: HTMLElement; set(groups: Heap[], lines?: Limit[]): void; dispose(): void }
/** Wie oft kommt welcher Wert vor? Mehrere Gruppen stehen als Anteil nebeneinander, damit verschieden lange Aufnahmen vergleichbar sind. */
export function histogram(o: { title: string; unit: string; height?: number; empty?: string; /** Klick auf eine Klasse */ onPick?(from: number, to: number): void }): Histogram {
  let groups: Heap[] = [], limits: Limit[] = [], data: number[][] = [], lo = 0, hi = 1, over = -1, n = 0; const pad = { l: 44, r: 8, t: 14, b: 18 }, s = surface(o.height ?? 110, `${o.title}: Verteilung in ${o.unit}`, paint), hint = tip(s.el), legend = h('div.ch-legend'), none = h('p.ch-none', o.empty ?? 'Noch keine Werte'), el = h('div.ch', h('div.ch-head', h('b', o.title), h('span.ch-now', h('small', 'Anteil der Bilder'))), legend, s.el); s.el.append(none);
  function paint() {
    const { g } = s, w = s.w - pad.l - pad.r, hh = s.h - pad.t - pad.b; none.hidden = data.length > 0; if (!data.length || w < 20) return; const max = Math.max(0.01, ...data.flat()) * 1.1, bw = w / n, y = (v: number) => pad.t + hh - (v / max) * hh;
    g.textBaseline = 'middle'; g.textAlign = 'right'; for (const t of ticks(0, max, Math.max(2, Math.floor(hh / 26)))) { const py = Math.round(y(t)) + 0.5; line(g, pad.l, py, pad.l + w, py, t ? GRID : AXIS); g.fillStyle = DIM; g.fillText(`${num(t * 100, max < 0.05 ? 1 : 0)} %`, pad.l - 5, Math.max(6, py)); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; for (const t of ticks(lo, hi, Math.max(2, Math.floor(w / 80)))) { const px = pad.l + ((t - lo) / (hi - lo)) * w; if (px > pad.l + w - 12) continue; g.fillStyle = DIM; g.fillText(num(t, hi < 5 ? 1 : 0), px, s.h - 4); }
    if (over >= 0) { g.fillStyle = '#ffffff10'; g.fillRect(pad.l + over * bw, pad.t, bw, hh); } const each = (bw - (bw > 6 ? 2 : 0.6)) / data.length; data.forEach((d, k) => { g.fillStyle = groups[k]!.color; g.beginPath(); d.forEach((v, i) => { if (!v) return; const x = pad.l + i * bw + k * each, t = Math.min(y(v), pad.t + hh - 1.5); g.roundRect(x, t, Math.max(0.8, each - (data.length > 1 && each > 4 ? 1 : 0)), pad.t + hh - t, each > 6 ? [3, 3, 0, 0] : 0); }); g.fill(); });
    let row = 0; for (const l of limits) if (l.value >= lo && l.value <= hi) { const px = pad.l + ((l.value - lo) / (hi - lo)) * w; line(g, px, pad.t, px, pad.t + hh, TONE[l.tone ?? 'info'], [4, 3]); g.textAlign = px > pad.l + w * 0.7 ? 'right' : 'left'; g.fillStyle = INK; g.fillText(l.label, px + (g.textAlign === 'left' ? 4 : -4), pad.t + 4 + 13 * (row++ % 4)); }
  }
  s.canvas.addEventListener('pointermove', (e) => { const r = s.canvas.getBoundingClientRect(), x = e.clientX - r.left, i = Math.floor(((x - pad.l) / (s.w - pad.l - pad.r)) * n); over = i >= 0 && i < n && data.length ? i : -1; s.dirty(); if (over < 0) return hint.hide(); const a = lo + (i / n) * (hi - lo), b = a + (hi - lo) / n, last = i === n - 1; hint.show(x, e.clientY - r.top, last ? `ab ${num(a, 1)} ${o.unit}` : `${num(a, 1)} bis ${num(b, 1)} ${o.unit}`, groups.map((q, k) => ({ color: q.color, label: q.label, value: `${num(data[k]![i]! * 100, 1)} %` }))); });
  s.canvas.addEventListener('pointerleave', () => { over = -1; hint.hide(); s.dirty(); }); s.canvas.addEventListener('click', () => { if (over >= 0) { const a = lo + (over / n) * (hi - lo); o.onPick?.(a, over === n - 1 ? Infinity : a + (hi - lo) / n); } });
  return { el, set(q, l = []) {
    groups = q; limits = l; const all = q.flatMap((x) => Array.from(x.values).filter(Number.isFinite)).sort((a, b) => a - b); if (!all.length) { data = []; clear(legend); s.dirty(); return; } lo = 0; hi = Math.max(1, all[Math.floor(all.length * 0.99)]! * 1.25); hi = ticks(0, hi, 6).reduce((a, b) => Math.max(a, b), hi); n = Math.max(8, Math.min(48, Math.round((s.w || 300) / 11))); data = q.map((x) => { const b = bins(x.values, lo, hi, n), sum = b.reduce((u, v) => u + v, 0) || 1; return b.map((v) => v / sum); });
    clear(legend, ...(q.length > 1 ? q.map((x) => h('span.ch-key', h('i', { style: `background:${x.color}` }), x.label)) : [])); s.dirty();
  }, dispose: s.dispose };
}

// ------------------------------------------------------------ Flammenansicht
export interface FlameSpan { name: string; /** ms ab Anfang */ at: number; ms: number; /** Tiefe, 0 = oben */ depth: number; color: string; /** Zusatz im Hinweis */ note?: string }
export interface Flame { el: HTMLElement; set(spans: FlameSpan[], total: number): void; dispose(): void }
/** Verschachtelte Abschnitte eines Bildes, von links nach rechts in der Zeit */
export function flameChart(o: { title: string; empty?: string; onPick?(s: FlameSpan): void }): Flame {
  const ROW = 20, TOP = 18; let spans: FlameSpan[] = [], total = 1, view: Span = { from: 0, to: 1 }, over: FlameSpan | null = null, drag: { x: number; v: Span; moved: boolean } | null = null; const s = surface(80, o.title, paint), hint = tip(s.el), head = h('span.ch-now'), none = h('p.ch-none', o.empty ?? 'Kein Bild gewählt'), el = h('div.ch', h('div.ch-head', h('b', o.title), head), s.el); s.el.append(none);
  const X = (t: number) => ((t - view.from) / (view.to - view.from)) * s.w, selfOf = (q: FlameSpan) => q.ms - spans.reduce((a, c) => (c.depth === q.depth + 1 && c.at >= q.at - 1e-4 && c.at + c.ms <= q.at + q.ms + 1e-3 ? a + c.ms : a), 0);
  function paint() {
    const { g } = s; none.hidden = spans.length > 0; if (!spans.length) return; g.textBaseline = 'alphabetic'; for (const t of ticks(view.from, view.to, Math.max(2, Math.floor(s.w / 70)))) { const x = Math.round(X(t)) + 0.5; line(g, x, TOP - 4, x, s.h, GRID); g.fillStyle = DIM; g.textAlign = x < 20 ? 'left' : x > s.w - 24 ? 'right' : 'center'; g.fillText(`${num(t, view.to - view.from < 4 ? 2 : 1)} ms`, x, 11); }
    g.textAlign = 'left'; g.textBaseline = 'middle'; for (const q of spans) { const a = Math.max(0, X(q.at)), b = Math.min(s.w, X(q.at + q.ms)); if (b < 0 || a > s.w || b - a < 0.15) continue; const y = TOP + q.depth * ROW, w = Math.max(0.6, b - a - (b - a > 3 ? 1 : 0)); g.globalAlpha = over && over.name !== q.name ? 0.55 : 1; g.fillStyle = q.color; g.fillRect(a, y, w, ROW - 2); g.globalAlpha = 1; if (w > 34) { g.fillStyle = '#0b0a0f'; g.fillText(fitText(g, `${q.name}  ${num(q.ms, 2)}`, w - 8), a + 4, y + ROW / 2 - 0.5); } if (q === over) { g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(a + 0.75, y + 0.75, Math.max(1, w - 1.5), ROW - 3.5); } }
  }
  const find = (e: MouseEvent) => { const r = s.canvas.getBoundingClientRect(), x = e.clientX - r.left, d = Math.floor((e.clientY - r.top - TOP) / ROW), t = view.from + (x / s.w) * (view.to - view.from), slack = (1.5 / s.w) * (view.to - view.from); return { x, y: e.clientY - r.top, hit: spans.find((q) => q.depth === d && t >= q.at - slack && t <= q.at + q.ms + slack) ?? null }; }, hold = (v: Span): Span => { const len = Math.min(total, Math.max(0.05, v.to - v.from)), from = Math.max(0, Math.min(total - len, v.from)); return { from, to: from + len }; };
  s.canvas.addEventListener('pointermove', (e) => { const f = find(e); if (drag) { if (Math.abs(f.x - drag.x) > 3) drag.moved = true; const d = ((drag.x - f.x) / s.w) * (drag.v.to - drag.v.from); view = hold({ from: drag.v.from + d, to: drag.v.to + d }); } over = f.hit; if (over) hint.show(f.x, f.y, over.name, [{ label: 'Dauer', value: `${num(over.ms, 2)} ms` }, { label: 'davon selbst', value: `${num(Math.max(0, selfOf(over)), 2)} ms` }, { label: 'Anteil am Bild', value: `${num((over.ms / total) * 100, 0)} %` }, ...(over.note ? [{ label: over.note, value: '' }] : [])]); else hint.hide(); s.dirty(); });
  s.canvas.addEventListener('pointerdown', (e) => { if (e.button) return; s.canvas.setPointerCapture(e.pointerId); drag = { x: find(e).x, v: view, moved: false }; }); s.canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; const q = find(e).hit; if (d && !d.moved && q) { view = hold({ from: q.at - q.ms * 0.04, to: q.at + q.ms * 1.04 }); s.dirty(); o.onPick?.(q); } }); s.canvas.addEventListener('pointerleave', () => { over = null; hint.hide(); s.dirty(); }); s.canvas.addEventListener('dblclick', () => { view = { from: 0, to: total }; s.dirty(); });
  s.canvas.addEventListener('wheel', (e) => { e.preventDefault(); const t = view.from + (find(e).x / s.w) * (view.to - view.from), k = 1 / grow(e, 0.0018), len = (view.to - view.from) * k, u = (t - view.from) / (view.to - view.from); view = hold({ from: t - len * u, to: t + len * (1 - u) }); s.dirty(); }, { passive: false });
  return { el, set(l, t) { spans = l; total = Math.max(t, 0.05); view = { from: 0, to: total }; over = null; hint.hide(); const rows = l.reduce((a, q) => Math.max(a, q.depth + 1), 2); s.el.style.height = `${TOP + rows * ROW + 4}px`; head.textContent = l.length ? `${num(total, 1)} ms · Klick vergrößert, Doppelklick zeigt alles` : ''; s.dirty(); }, dispose: s.dispose };
}
