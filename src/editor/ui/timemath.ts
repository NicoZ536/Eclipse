/** Rechnung hinter Zeitleiste und Kurven: Ausschnitt, Teilstriche, Einrasten, Verschieben, Strecken, Gummiband. Ohne Dokument, damit es prüfbar ist. */

/** Sichtbarer Zeitausschnitt in Sekunden auf `w` Bildpunkten */ export interface View { from: number; to: number; w: number }
export const xOf = (v: View, t: number) => ((t - v.from) / (v.to - v.from)) * v.w;
export const tOf = (v: View, x: number) => v.from + (x / Math.max(1, v.w)) * (v.to - v.from);
export const perPx = (v: View) => (v.to - v.from) / Math.max(1, v.w);
/** Kleinster und größter Ausschnitt (s) */ export const SPAN_MIN = 0.05, SPAN_MAX = 3600;
/** Hält den Ausschnitt in vernünftigen Grenzen; vor null bleibt nur ein schmaler Rand. */
export function hold(v: View): View { let span = Math.min(SPAN_MAX, Math.max(SPAN_MIN, v.to - v.from)); if (!Number.isFinite(span)) span = 1; const from = Math.max(-span * 0.04, Number.isFinite(v.from) ? v.from : 0); return { from, to: from + span, w: v.w }; }
/** Zoom um den Faktor `k` (> 1 = näher); die Zeit unter `x` bleibt, wo sie ist. */
export function zoomAt(v: View, x: number, k: number): View { const t = tOf(v, x), span = Math.min(SPAN_MAX, Math.max(SPAN_MIN, (v.to - v.from) / k)); const from = t - (x / Math.max(1, v.w)) * span; return hold({ from, to: from + span, w: v.w }); }
export const pan = (v: View, dx: number): View => { const d = -dx * perPx(v); return hold({ from: v.from + d, to: v.to + d, w: v.w }); };
export const fit = (w: number, from: number, to: number): View => { const s = Math.max(SPAN_MIN, to - from), m = s * 0.035; return hold({ from: from - m, to: to + m, w }); };
/** Rückt den Ausschnitt nach, sobald der Abspielkopf hinausläuft. */
export function follow(v: View, t: number): View { const s = v.to - v.from; return t > v.to - s * 0.02 || t < v.from ? hold({ from: t - s * 0.06, to: t + s * 0.94, w: v.w }) : v; }

export type Unit = 'frames' | 'seconds';
export interface Tick { t: number; label: string | null }
const german = (x: number, d: number) => x.toFixed(d).replace('.', ',').replace('-', '−');
/** Zeit für die Anzeige, etwa `1:04,25` oder `2,5` */
export function clockText(t: number, digits = 2): string { const s = Math.abs(t), m = Math.floor((s + 5e-7) / 60), r = s - m * 60; const body = m ? `${m}:${german(Math.max(0, r), digits).padStart(digits ? 3 + digits : 2, '0')}` : german(s, digits); return (t < -5e-7 ? '−' : '') + body; }
const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
/** Teilstriche der Achse: beschriftete haben mindestens `gap` Bildpunkte Abstand, dazwischen liegen kurze. */
export function ticks(v: View, fps: number, unit: Unit, gap = 62): Tick[] {
  const least = perPx(v) * gap, out: Tick[] = []; let step: number, part: number, text: (t: number) => string;
  if (unit === 'frames') { const l = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000], n = l.find((x) => x / fps >= least) ?? l[l.length - 1]!; step = n / fps; part = n === 1 ? 1 : n === 2 ? 2 : String(n).startsWith('2') ? 4 : 5; text = (t) => String(Math.round(t * fps)); }
  else { step = STEPS.find((x) => x >= least) ?? 1200; part = [0.2, 2, 120, 0.02].includes(step) ? 4 : [15, 30, 60, 300, 600].includes(step) ? 3 : 5; const d = step >= 1 ? 0 : step >= 0.1 ? 1 : 2; text = (t) => clockText(t, d); }
  const sub = step / part; for (let i = Math.max(0, Math.ceil(v.from / sub - 1e-6)); i * sub <= v.to + 1e-9; i++) out.push({ t: i * sub, label: i % part ? null : text(i * sub) }); return out;
}
export const toFrame = (t: number, fps: number) => Math.round(t * fps) / fps;

/** Rastet ein: zuerst an nahen Stellen (andere Schlüssel, Marken, Abspielkopf), sonst auf ganze Bilder. `reach` in Sekunden */
export function snap(t: number, spots: readonly number[], reach: number, fps: number | null): { t: number; hit: number | null } { let best: number | null = null; for (const s of spots) if (Math.abs(s - t) <= reach && (best === null || Math.abs(s - t) < Math.abs(best - t))) best = s; return best !== null ? { t: best, hit: best } : { t: fps ? toFrame(t, fps) : t, hit: null }; }
/** Verschiebung für mehrere Punkte: Einer von ihnen rastet ein, alle anderen behalten ihren Abstand. */
export function snapShift(times: readonly number[], d: number, spots: readonly number[], reach: number, fps: number | null): { d: number; hit: number | null } {
  let best: { d: number; hit: number | null; off: number } | null = null; for (const t of times) for (const s of spots) { const off = Math.abs(s - (t + d)); if (off <= reach && (!best || off < best.off)) best = { d: s - t, hit: s, off }; } if (best) return { d: best.d, hit: best.hit }; const lead = times[0] ?? 0; return { d: fps ? toFrame(lead + d, fps) - lead : d, hit: null };
}

export interface Ref { row: string; id: string }
export interface Item { id: string; t: number; /** Länge; fehlt bei Schlüsselbildern */ dur?: number; /** kürzer geht nicht */ min?: number }
export interface Placed extends Ref { t: number; dur?: number }
export const refKey = (r: Ref) => `${r.row}\n${r.id}`;
/** Verschiebt alle um `d`, aber keinen vor `floor`. */
export function shift(items: readonly Placed[], d: number, floor = 0): Placed[] { const first = Math.min(...items.map((i) => i.t)), by = Math.max(d, floor - first); return items.map((i) => ({ ...i, t: tidyTime(i.t + by) })); }
/** Streckt die Auswahl um einen festen Punkt; Blöcke werden dabei länger oder kürzer. */
export function stretch(items: readonly Placed[], pivot: number, k: number): Placed[] { const q = Math.max(0.02, k); return items.map((i) => ({ ...i, t: tidyTime(Math.max(0, pivot + (i.t - pivot) * q)), ...(i.dur === undefined ? {} : { dur: tidyTime(i.dur * q) }) })); }
/** Zieht am Anfang oder Ende eines Blocks. */
export function trim(i: Placed & { min?: number }, edge: 'start' | 'end', t: number): Placed { const end = i.t + (i.dur ?? 0), min = i.min ?? 0.05, { min: _m, ...p } = i; if (edge === 'end') return { ...p, dur: tidyTime(Math.max(min, t - i.t)) }; const at = Math.max(0, Math.min(t, end - min)); return { ...p, t: tidyTime(at), dur: tidyTime(end - at) }; }
/** Rundet auf Zehntausendstel, damit gespeicherte Zeiten lesbar bleiben */ export const tidyTime = (t: number) => Math.round(t * 1e4) / 1e4;
/** Anfang und Ende der Auswahl */ export function extent(items: readonly { t: number; dur?: number }[]): [number, number] | null { if (!items.length) return null; let a = Infinity, b = -Infinity; for (const i of items) { a = Math.min(a, i.t); b = Math.max(b, i.t + (i.dur ?? 0)); } return [a, b]; }

export interface RowShape { id: string; /** übergeordnete Spur */ parent?: string | null; open?: boolean; height?: number }
export interface Lane<T extends RowShape> { row: T; y: number; h: number; depth: number; /** hat Unterspuren */ group: boolean }
/** Sichtbare Spuren von oben nach unten; was in einer zugeklappten Gruppe steckt, fehlt. */
export function lanes<T extends RowShape>(rows: readonly T[], height = 24): Lane<T>[] {
  const kids = new Map<string | null, T[]>(), known = new Set(rows.map((r) => r.id)); for (const r of rows) { const p = r.parent && known.has(r.parent) ? r.parent : null, l = kids.get(p); if (l) l.push(r); else kids.set(p, [r]); }
  const out: Lane<T>[] = []; let y = 0; const walk = (p: string | null, depth: number) => { for (const row of kids.get(p) ?? []) { const h = row.height ?? height, group = kids.has(row.id); out.push({ row, y, h, depth, group }); y += h; if (group && row.open !== false) walk(row.id, depth + 1); } }; walk(null, 0); return out;
}
/** Alle Unterspuren einer Spur, auch verschachtelte */
export function under<T extends RowShape>(rows: readonly T[], id: string): T[] { const out: T[] = [], seen = new Set([id]); let more = true; while (more) { more = false; for (const r of rows) if (r.parent && seen.has(r.parent) && !seen.has(r.id)) { seen.add(r.id); out.push(r); more = true; } } return out; }
/** Was ein Rechteck aus Zeit und Höhe berührt */
export function inBox<T extends RowShape & { items?: readonly Item[] }>(l: readonly Lane<T>[], t0: number, t1: number, y0: number, y1: number): Ref[] { const a = Math.min(t0, t1), b = Math.max(t0, t1), c = Math.min(y0, y1), d = Math.max(y0, y1); return l.filter((x) => x.y < d && x.y + x.h > c).flatMap((x) => (x.row.items ?? []).filter((i) => !(i as { locked?: boolean }).locked && i.t <= b && i.t + (i.dur ?? 0) >= a).map((i) => ({ row: x.row.id, id: i.id }))); }
/** Nächste Stelle links oder rechts des Abspielkopfs */
export function neighbour(times: readonly number[], t: number, dir: 1 | -1): number | null { let best: number | null = null; for (const x of times) if (dir > 0 ? x > t + 1e-4 && (best === null || x < best) : x < t - 1e-4 && (best === null || x > best)) best = x; return best; }

/** Teilstriche der Werteachse: 1, 2 oder 5 mal Zehnerpotenz */
export function valueTicks(lo: number, hi: number, h: number, gap = 34): number[] { const least = ((hi - lo) / Math.max(1, h)) * gap; if (!(least > 0) || !Number.isFinite(least)) return []; const p = 10 ** Math.floor(Math.log10(least)), step = [1, 2, 5, 10].map((x) => x * p).find((x) => x >= least)!, out: number[] = []; for (let i = Math.ceil(lo / step); i * step <= hi + 1e-9 && out.length < 200; i++) out.push(Number((i * step).toPrecision(10))); return out; }
