/**
 * Gemeinsame Zeitleiste: Achse, Abspielkopf, Spuren mit Schlüsselbildern und Blöcken, Marken.
 * Sie zeigt nur und meldet, was der Benutzer will; Daten und Verlauf gehören dem Aufrufer. Nach jeder Änderung ruft er `set` auf.
 *
 *   const tl = timeline({ fps: 30, dur: 4, seek: (t) => …, move: (items, phase) => …, remove: (refs) => …, select: (refs) => … });
 *   host.append(tl.el); tl.set(rows); tl.time = 1.25;
 */
import './timeline.css';
import { clear, drag, h, iconButton } from './dom';
import { icon } from './icons';
import { LINE, type MenuItem, openMenu } from './menu';
import * as M from './timemath';
import { grow } from '../core/wheel';

export type { Ref, Placed } from './timemath';
export type Phase = 'live' | 'end';
export type KeyShape = 'diamond' | 'round' | 'square';
export interface TimeItem extends M.Item { label?: string; color?: string; /** Aussehen eines Schlüssels (ohne `dur`) */ shape?: KeyShape; /** Name unter einem Schlüssel, auch er ist anfassbar */ tag?: string; /** Nebensache: kleiner und blasser gezeichnet */ small?: boolean; /** nicht anfassbar */ locked?: boolean; /** Länge fest, nur verschieben */ rigid?: boolean; /** Hinweis beim Überfahren */ hint?: string; /** Ein- und Ausblende innerhalb des Blocks (s) */ fadeIn?: number; fadeOut?: number; /** schraffiert: ausgeschaltet oder ohne Wirkung */ dull?: boolean }
export interface TimeRow extends M.RowShape { label: string; note?: string; color?: string; icon?: string; items?: TimeItem[]; /** stumm oder ausgeblendet; undefined = der Schalter fehlt */ mute?: boolean; lock?: boolean; hint?: string; /** Plus-Knopf in der Zeile */ add?: string }
export interface TimeMark { id: string; t: number; label: string; color?: string; /** nur Anzeige */ fixed?: boolean; /** Fähnchen links vom Strich */ back?: boolean; /** eingefärbter Bereich bis hierher */ to?: number }
export interface Spot { row: string | null; ref: M.Ref | null; mark: string | null; t: number }
export interface TimelineOptions {
  fps: number; /** Länge des Ganzen (s) */ dur: number; unit?: M.Unit; /** Breite der Namensspalte */ side?: number; /** Element, in dem die Tasten der Zeitleiste gelten; ohne Angabe nur sie selbst */ scope?: HTMLElement;
  seek(t: number, phase: Phase): void;
  select?(refs: M.Ref[]): void; selectRow?(id: string | null): void; /** Klick auf den Namen einer Spur: Sie ist gemeint, nicht mehr, was vorher gewählt war */ pickRow?(id: string): void;
  /** neue Lage der gezogenen Dinge; `live` während des Ziehens (die Anzeige führt die Zeitleiste selbst), `end` einmal am Schluss */ move?(items: M.Placed[], phase: Phase, how: 'move' | 'stretch' | 'trim'): void;
  /** `end` wird mit Alt gezogen: verdoppeln und die Kopien verschieben */ duplicate?(refs: M.Ref[], d: number): void;
  remove?(refs: M.Ref[]): void; /** Doppelklick, Plus oder Menü: neuer Schlüssel oder Block an dieser Stelle */ add?(row: string, t: number): void; open?(ref: M.Ref): void;
  /** gibt zurück, was in die Zwischenablage soll */ copy?(refs: M.Ref[]): unknown; paste?(data: unknown, t: number, row: string | null): void;
  toggle?(row: string, what: 'open' | 'mute' | 'lock', on: boolean): void; rename?(row: string): void;
  menu?(at: Spot): MenuItem[]; markMove?(id: string, t: number, phase: Phase): void; durMove?(t: number, phase: Phase): void;
  /** Ziehen von außen */ canDrop?(types: readonly string[]): boolean; drop?(e: DragEvent, row: string | null, t: number): void;
  play?(): void; /** weitere Tasten; true = verbraucht */ key?(e: KeyboardEvent): boolean; /** Ausschnitt geändert (für gekoppelte Kurven) */ view?(v: M.View): void; /** Inhalt des leeren Zustands */ empty?(): HTMLElement | null;
}
export interface Timeline {
  el: HTMLElement; set(rows: TimeRow[], marks?: TimeMark[]): void; time: number; dur: number; fps: number; unit: M.Unit; snapping: boolean; readonly selected: readonly M.Ref[]; row: string | null; readonly view: M.View;
  select(refs: readonly M.Ref[], tell?: boolean): void; fit(): void; setView(v: M.View): void; /** Abspielkopf in den Ausschnitt holen */ follow(): void; draw(): void; /** Taste verarbeiten; true = verbraucht */ key(e: KeyboardEvent): boolean; step(frames: number): void; jump(dir: 1 | -1): void; dispose(): void;
}

// ---- Tasten: Wer den Fokus hat, bekommt sie vor den allgemeinen Kürzeln des Editors. Dieser Empfänger meldet sich beim Laden an und steht darum vor `Keys`.
const scopes = new Map<HTMLElement, (e: KeyboardEvent) => boolean>();
/** Leitet Tasten an `fn`, solange der Fokus in `el` steckt. */
export function keyScope(el: HTMLElement, fn: (e: KeyboardEvent) => boolean): () => void { scopes.set(el, fn); return () => { scopes.delete(el); }; }
if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement | null; if (!t?.closest || t.closest('input:not([type=checkbox]):not([type=range]), textarea, select, [contenteditable=true], .ed-menu, dialog') || document.querySelector('.ed-menu')) return;
  /* Eingabe drückt den gewählten Knopf, Pfeile stellen den gewählten Regler: Beides gehört dem Bedienelement, nicht der Zeitleiste */ if (e.key === 'Enter' && t.closest('button, input')) return; if (t.closest('input[type=range]') && /^(Arrow|Home|End|Page)/.test(e.key)) return;
  for (const [el, fn] of scopes) if (el.isConnected && el.contains(t) && fn(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
}, true);
let clip: { data: unknown } | null = null;

/** Höhe der Achse: oben Marken, unten Zahlen */ const HEAD = 32, EDGE = 6;
export function timeline(o: TimelineOptions): Timeline {
  const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), C = { bg: css('--bg') || '#121116', panel: css('--panel') || '#1b1a21', line: css('--line') || '#36333f', text: css('--text') || '#e6e1d6', dim: css('--dim') || '#9a94a4', gold: css('--gold') || '#d9b36a' };
  const ruler = h<HTMLCanvasElement>('canvas'), area = h<HTMLCanvasElement>('canvas'), names = h('div.tl-names-pane'), sizer = h('div'), body = h('div.tl-body', area, sizer), now = h('b'), beside = h('small'), corner = h('div.tl-corner', { title: 'Zeit und Bild des Abspielkopfs. Klick wechselt zwischen Bildern und Sekunden.' }, now, beside), thumb = h('i', { title: 'Ziehen verschiebt den Ausschnitt, an den Enden zoomt es' }), head = h('u'), over = h('div.tl-over', thumb, head), grip = h('div.tl-grip', { title: 'Breite der Namen' }), hollow = h('div.tl-empty', { hidden: true });
  const el = h('div.tl', { tabindex: '0', role: 'application', 'aria-label': 'Zeitleiste' }, corner, h('div.tl-ruler', ruler), h('div.tl-names', names), body, h('div.tl-foot', over), grip, hollow); if (o.side) el.style.setProperty('--tl-side', `${o.side}px`);
  let rows: TimeRow[] = [], marks: TimeMark[] = [], lane: M.Lane<TimeRow>[] = [], view: M.View = { from: 0, to: Math.max(0.1, o.dur), w: 1 }, time = 0, dur = o.dur, fps = o.fps, unit: M.Unit = o.unit ?? 'seconds', snapping = true, chosen = new Map<string, M.Ref>(), row: string | null = null, H = 1, queued = 0, fitted = false, gone = false;
  /** laufendes Ziehen: überschriebene Lagen */ const ghost = new Map<string, M.Placed>(); let copies = false, box: { t0: number; t1: number; y0: number; y1: number } | null = null, line: number | null = null, hover: M.Ref | null = null, shiftMark: { id: string; t: number } | null = null, dropAt: { t: number; row: string | null } | null = null;

  const rowOf = (id: string) => rows.find((r) => r.id === id), itemOf = (r: M.Ref) => rowOf(r.row)?.items?.find((i) => i.id === r.id), place = (r: M.Ref): (M.Placed & TimeItem) | null => { const i = itemOf(r); return i ? { ...i, row: r.row } : null; };
  /** gesperrt, auch durch eine übergeordnete Gruppe */ const shut = (r: TimeRow | undefined): boolean => !!r && (!!r.lock || (!!r.parent && shut(rowOf(r.parent)))), silent = (r: TimeRow | undefined): boolean => !!r && (!!r.mute || (!!r.parent && silent(rowOf(r.parent))));
  const live = () => [...chosen.values()].flatMap((r) => { const p = place(r); return p && !p.locked && !shut(rowOf(r.row)) ? [p] : []; });
  const slim = (p: M.Placed): M.Placed => ({ row: p.row, id: p.id, t: p.t, ...(p.dur === undefined ? {} : { dur: p.dur }) });
  const paint = () => { if (!queued && !gone) queued = requestAnimationFrame(() => { queued = 0; draw(); }); };

  // ---- Zeichnen
  const size = (c: HTMLCanvasElement, w: number, hh: number) => { const k = devicePixelRatio || 1, W = Math.round(w * k), Q = Math.round(hh * k); if (c.width !== W || c.height !== Q) { c.width = W; c.height = Q; c.style.width = `${w}px`; c.style.height = `${hh}px`; } const g = c.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, hh); return g; };
  const diamond = (g: CanvasRenderingContext2D, x: number, y: number, r: number, s: KeyShape = 'diamond') => { g.beginPath(); if (s === 'round') g.arc(x, y, r * 0.86, 0, 7); else if (s === 'square') g.rect(x - r * 0.76, y - r * 0.76, r * 1.52, r * 1.52); else { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); } };
  function draw() {
    const w = view.w, g = size(area, w, H), top = body.scrollTop, x = (t: number) => M.xOf(view, t), mono = '12px "Alegreya Sans", system-ui, sans-serif'; if (w < 2) return;
    g.font = mono; g.textBaseline = 'middle'; const marksT = M.ticks(view, fps, unit);
    // Vor null und hinter dem Ende ist nichts: abgedunkelt
    for (const l of lane) { const y = l.y - top; if (y > H || y + l.h < 0) continue; if (l.group) { g.fillStyle = '#ffffff08'; g.fillRect(0, y, w, l.h); } if (l.row.id === row) { g.fillStyle = '#d9b36a14'; g.fillRect(0, y, w, l.h); } g.fillStyle = '#ffffff0a'; g.fillRect(0, y + l.h - 1, w, 1); }
    for (const k of marksT) { g.fillStyle = k.label !== null ? '#ffffff14' : '#ffffff07'; g.fillRect(Math.round(x(k.t)), 0, 1, H); }
    for (const m of marks) if (m.to !== undefined) { g.globalAlpha = 0.1; g.fillStyle = m.color ?? C.gold; g.fillRect(x(m.t), 0, x(m.to) - x(m.t), H); g.globalAlpha = 1; }
    g.fillStyle = '#0006'; if (x(0) > 0) g.fillRect(0, 0, x(0), H); if (x(dur) < w) g.fillRect(x(dur), 0, w - x(dur), H);
    for (const l of lane) {
      const y = l.y - top; if (y > H || y + l.h < 0) continue; const names_ = !!l.row.items?.some((i) => i.tag), mid = y + (names_ ? 11 : l.h / 2), faint = silent(l.row) || shut(l.row);
      // zugeklappte Gruppe: Schlüssel ihrer Unterspuren in klein
      if (l.group && l.row.open === false && !l.row.items?.length) { g.fillStyle = C.dim; g.globalAlpha = faint ? 0.35 : 0.8; for (const r of M.under(rows, l.row.id)) for (const i of r.items ?? []) { const a = x(i.t); if (i.dur !== undefined) g.fillRect(a, mid - 2, Math.max(2, x(i.t + i.dur) - a), 4); else if (a > -5 && a < w + 5) { diamond(g, a, mid, 3); g.fill(); } } g.globalAlpha = 1; }
      const list = l.row.items ?? []; if (list.length > 1 && list[0]!.dur === undefined) { const e = M.extent(list)!; g.fillStyle = l.row.color ?? C.dim; g.globalAlpha = faint ? 0.15 : 0.3; g.fillRect(x(e[0]), mid - 1, x(e[1]) - x(e[0]), 2); g.globalAlpha = 1; }
      if (names_) labels(g, l, list, y, x, w);
      for (const pass of [0, 1]) for (const i of list) { const on = chosen.has(M.refKey({ row: l.row.id, id: i.id })); if (on !== !!pass) continue; if (copies && on) thing(g, i, l, mid, false, faint, x); thing(g, { ...i, ...(ghost.get(M.refKey({ row: l.row.id, id: i.id })) ?? {}) }, l, mid, on, faint, x); }
    }
    for (const m of marks) { const at = x(shiftMark?.id === m.id ? shiftMark.t : m.t); if (at < -2 || at > w + 2) continue; g.strokeStyle = m.color ?? '#8fb7e8'; g.setLineDash([4, 4]); g.globalAlpha = 0.7; g.beginPath(); g.moveTo(at + 0.5, 0); g.lineTo(at + 0.5, H); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    if (line !== null) { g.fillStyle = '#7fd1e8'; g.fillRect(Math.round(x(line)), 0, 1, H); }
    if (box) { const a = x(Math.min(box.t0, box.t1)), b = x(Math.max(box.t0, box.t1)), c = Math.min(box.y0, box.y1) - top, d = Math.max(box.y0, box.y1) - top; g.fillStyle = '#d9b36a22'; g.fillRect(a, c, b - a, d - c); g.strokeStyle = C.gold; g.strokeRect(a + 0.5, c + 0.5, b - a, d - c); }
    if (dropAt) { const l = lane.find((q) => q.row.id === dropAt!.row); g.fillStyle = C.gold; g.fillRect(x(dropAt.t) - 1, l ? l.y - top : 0, 2, l ? l.h : H); }
    g.fillStyle = C.gold; g.fillRect(Math.round(x(time)) - 0.5, 0, 1.5, H); names.style.transform = `translateY(${-top}px)`; drawRuler(marksT, mono);
  }
  /** Anfang, Ende und Zeile der gezeichneten Namen, damit auch sie zu fassen sind */ const tagged = new Map<string, [number, number, number]>();
  /** Namen unter den Schlüsseln, abwechselnd in zwei Zeilen: So hat jeder doppelt so viel Platz */
  function labels(g: CanvasRenderingContext2D, l: M.Lane<TimeRow>, list: readonly TimeItem[], y: number, x: (t: number) => number, w: number) {
    const at = list.filter((i) => i.tag).map((i) => ({ i, key: M.refKey({ row: l.row.id, id: i.id }), x: x(ghost.get(M.refKey({ row: l.row.id, id: i.id }))?.t ?? i.t) })).sort((a, b) => a.x - b.x), free = [-20, -20];
    at.forEach((p, n) => {
      tagged.delete(p.key); if (p.x < -60 || p.x > w + 20) return; const on = chosen.has(p.key), size = (t: string) => g.measureText(t).width; let line = n % 2, text = p.i.tag!, wide = size(text); const left = (k: number) => Math.max(2, Math.min(w - wide - 2, p.x - wide / 2)) - free[k]!; if (left(line) < 5 && left(1 - line) > left(line)) line = 1 - line;
      const next = Math.min(at[n + 1] && free[1 - line]! > at[n + 1]!.x - 24 ? at[n + 1]!.x - 8 : at[n + 2]?.x ?? w, w), from = Math.max(free[line]! + 6, 2, Math.min(w - wide - 2, p.x - wide / 2)), room = Math.max(next + 14 - from, 0); if (wide > room) { while (text.length > 1 && size(`${text}…`) > room) text = text.slice(0, -1); if (text.length < 3) return; text = `${text.trim()}…`; wide = size(text); }
      if (from > p.x + 14) return; free[line] = from + wide; tagged.set(p.key, [from, from + wide, line]); g.fillStyle = on ? C.gold : C.text; g.globalAlpha = on ? 1 : 0.85; g.fillText(text, from, y + 25 + line * 13); g.globalAlpha = 1;
    });
  }
  function thing(g: CanvasRenderingContext2D, i: TimeItem, l: M.Lane<TimeRow>, mid: number, on: boolean, faint: boolean, x: (t: number) => number) {
    const a = x(i.t), col = i.color ?? l.row.color ?? '#b9b2c6', hot = hover?.row === l.row.id && hover.id === i.id; g.globalAlpha = faint || i.dull ? 0.4 : 1;
    if (i.dur === undefined) { if (a < -8 || a > view.w + 8) { g.globalAlpha = 1; return; } if (i.small && !on) g.globalAlpha *= 0.55; const r = (i.small ? 3.6 : Math.min(7, l.h * 0.28)) + (hot ? 1 : 0); diamond(g, a, mid, r, i.shape); g.fillStyle = on ? C.gold : col; g.fill(); g.lineWidth = on ? 1.6 : 1; g.strokeStyle = on ? '#fff' : '#0009'; g.stroke(); g.lineWidth = 1; g.globalAlpha = 1; return; }
    const b = x(i.t + i.dur), wide = Math.max(3, b - a), y = mid - l.h / 2 + 3, hh = l.h - 6; if (b < 0 || a > view.w) { g.globalAlpha = 1; return; }
    g.beginPath(); g.roundRect(a, y, wide, hh, Math.min(4, wide / 2)); g.fillStyle = col; const was = g.globalAlpha; g.globalAlpha = was * (on ? 0.72 : hot ? 0.56 : 0.42); g.fill(); g.globalAlpha = was; g.strokeStyle = on ? C.gold : col; g.lineWidth = on ? 1.8 : 1; g.stroke(); g.lineWidth = 1;
    g.save(); g.clip(); g.fillStyle = '#0007'; const fi = i.fadeIn ? x(i.t + i.fadeIn) - a : 0, fo = i.fadeOut ? b - x(i.t + i.dur - i.fadeOut) : 0; if (fi > 1) { g.beginPath(); g.moveTo(a, y); g.lineTo(a + fi, y); g.lineTo(a, y + hh); g.fill(); } if (fo > 1) { g.beginPath(); g.moveTo(b, y); g.lineTo(b - fo, y); g.lineTo(b, y + hh); g.fill(); }
    if (i.label && wide > 14) { g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 3; g.fillText(i.label, Math.max(a, 0) + 6, mid + 1); g.shadowBlur = 0; } g.restore(); if (hot && !i.rigid && !i.locked && wide > 18) { g.fillStyle = '#ffffffb0'; g.fillRect(a + 1.5, y + 3, 2, hh - 6); g.fillRect(b - 3.5, y + 3, 2, hh - 6); } g.globalAlpha = 1;
  }
  function drawRuler(t: M.Tick[], font: string) {
    const w = view.w, g = size(ruler, w, HEAD - 1), x = (s: number) => M.xOf(view, s); g.font = font; g.textBaseline = 'middle'; const a = x(0), b = x(dur); g.fillStyle = '#ffffff0a'; g.fillRect(a, 0, b - a, HEAD);
    for (const k of t) { g.fillStyle = k.label !== null ? C.dim : '#ffffff30'; const at = Math.round(x(k.t)); g.fillRect(at, k.label !== null ? 16 : 25, 1, 16); if (k.label !== null) g.fillText(k.label, at + 4, 22); }
    if (o.durMove) { g.fillStyle = C.dim; g.fillRect(Math.round(b) - 1, 0, 2, HEAD); }
    let last = -99; for (const m of [...marks].sort((p, q) => p.t - q.t)) { const at = x(shiftMark?.id === m.id ? shiftMark.t : m.t); if (at < -90 || at > w) continue; const wide = g.measureText(m.label).width + 9, y = 1, back = m.back || at + wide > w, x0 = back ? at - wide : at; if (x0 < last || x0 + wide < 0) { g.fillStyle = m.color ?? '#8fb7e8'; g.fillRect(at - 1, 1, 3, 14); last = Math.max(last, at + 2); continue; } g.fillStyle = m.color ?? '#8fb7e8'; const tip = back ? -1 : 1; g.beginPath(); g.moveTo(at, y); g.lineTo(at + tip * wide, y); g.lineTo(at + tip * wide, y + 12); g.lineTo(at + tip * 4, y + 12); g.lineTo(at, y + 16); g.closePath(); g.fill(); g.fillStyle = '#101014'; g.fillText(m.label, x0 + 4.5, y + 7); last = x0 + wide; }
    const h0 = x(time); g.fillStyle = C.gold; g.beginPath(); g.moveTo(h0 - 5.5, HEAD - 12); g.lineTo(h0 + 5.5, HEAD - 12); g.lineTo(h0 + 5.5, HEAD - 7); g.lineTo(h0, HEAD - 1); g.lineTo(h0 - 5.5, HEAD - 7); g.closePath(); g.fill();
    const asFrame = `Bild ${Math.round(time * fps)}`, asClock = `${M.clockText(time)} s`; now.textContent = unit === 'frames' ? asFrame : asClock; beside.textContent = unit === 'frames' ? asClock : asFrame;
    const all = Math.max(dur * 1.04, view.to), k = over.clientWidth / all || 0; thumb.style.left = `${Math.max(0, view.from) * k}px`; thumb.style.width = `${Math.max(16, (view.to - Math.max(0, view.from)) * k)}px`; head.style.left = `${time * k}px`;
  }
  corner.addEventListener('click', () => { unit = unit === 'frames' ? 'seconds' : 'frames'; paint(); });

  /** Zeilen, an denen sich nichts ändert, bleiben stehen: Sonst ginge ein Klick verloren, während im Hintergrund neue dazukommen */ let made = new Map<string, HTMLElement>();
  function layRows() {
    const old = made; made = new Map();
    lane = M.lanes(rows); const last = lane[lane.length - 1]; sizer.style.height = `${last ? last.y + last.h : 0}px`; const focus = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('.tl-row')?.dataset.row, which = (document.activeElement as HTMLElement | null)?.dataset.what;
    clear(names, ...lane.map((l) => {
      const r = l.row, key = JSON.stringify([r.id, r.label, r.note, r.hint, r.color, r.icon, r.open, r.mute, r.lock, r.add, !!r.items?.length, l.y, l.h, l.depth, l.group]), kept = old.get(key); if (kept) { made.set(key, kept); kept.setAttribute('aria-selected', String(r.id === row)); return kept; } const press = (what: 'open' | 'mute' | 'lock', on: boolean) => (e: MouseEvent) => { e.stopPropagation(); o.toggle?.(r.id, what, on); }, flag = (b: HTMLButtonElement, what: string) => { b.dataset.what = what; return b; };
      const n = h('div.tl-row', { 'data-row': r.id, class: `${l.group ? 'group' : ''} ${r.mute ? 'off' : ''}`, 'aria-selected': String(r.id === row), title: r.hint ?? r.label, style: `top:${l.y}px;height:${l.h}px;padding-left:${4 + l.depth * 12}px` }, l.group ? h('button.tw', { type: 'button', 'data-what': 'open', 'aria-expanded': String(r.open !== false), 'aria-label': `${r.label} auf- oder zuklappen`, onclick: press('open', r.open === false) }, icon(r.open === false ? 'right' : 'down')) : h('i', { style: `background:${r.color ?? 'transparent'}` }), r.icon ? icon(r.icon) : null, h('span', r.label, r.note ? h('small', ` ${r.note}`) : null),
        r.add && o.add ? flag(iconButton('plus', r.add, (e) => { e.stopPropagation(); o.add!(r.id, time); }, { cls: r.items?.length ? 'quiet' : '' }), 'add') : null, r.mute === undefined ? null : flag(iconButton(r.mute ? 'eyeoff' : 'eye', r.mute ? 'Spur wieder einschalten' : 'Spur stumm schalten', press('mute', !r.mute), { active: r.mute, cls: r.mute ? '' : 'quiet' }), 'mute'), r.lock === undefined ? null : flag(iconButton(r.lock ? 'lock' : 'unlock', r.lock ? 'Entsperren' : 'Sperren: nichts darin lässt sich verschieben', press('lock', !r.lock), { active: r.lock, cls: r.lock ? '' : 'quiet' }), 'lock'));
      n.addEventListener('click', (e) => { row = r.id; o.selectRow?.(r.id); if (!(e.target as Element).closest('button')) o.pickRow?.(r.id); mark(); el.focus({ preventScroll: true }); }); n.addEventListener('dblclick', (e) => { if ((e.target as Element).closest('button')) return; if (l.group) o.toggle?.(r.id, 'open', r.open === false); else o.rename?.(r.id); });
      n.addEventListener('contextmenu', (e) => { e.preventDefault(); row = r.id; o.selectRow?.(r.id); mark(); show(e, { row: r.id, ref: null, mark: null, t: time }); }); made.set(key, n); return n;
    })); if (focus && which) names.querySelector<HTMLElement>(`[data-row="${CSS.escape(focus)}"] [data-what="${which}"]`)?.focus({ preventScroll: true });
  }
  const mark = () => { for (const n of names.children) n.setAttribute('aria-selected', String((n as HTMLElement).dataset.row === row)); paint(); };

  // ---- Treffer
  const at = (e: { clientX: number; clientY: number }) => { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top + body.scrollTop }; };
  const laneAt = (y: number) => lane.find((l) => y >= l.y && y < l.y + l.h) ?? null;
  function hitAt(px: number, py: number): { ref: M.Ref; item: TimeItem; edge: 'start' | 'end' | null } | null {
    const l = laneAt(py); if (!l) return null; let best: { ref: M.Ref; item: TimeItem; edge: 'start' | 'end' | null } | null = null, far = 9; const list = [...(l.row.items ?? [])].sort((a, b) => Number(chosen.has(M.refKey({ row: l.row.id, id: b.id }))) - Number(chosen.has(M.refKey({ row: l.row.id, id: a.id }))));
    for (const i of list) { const a = M.xOf(view, i.t), ref = { row: l.row.id, id: i.id }; if (i.dur === undefined) { const name = py - l.y > 18 ? tagged.get(M.refKey(ref)) : undefined, d = name && px >= name[0] && px <= name[1] && name[2] === (py - l.y > 31 ? 1 : 0) ? 0 : Math.abs(px - a); if (d < far) { far = d; best = { ref, item: i, edge: null }; } continue; } if (best) continue; const b = M.xOf(view, i.t + i.dur), e = Math.min(EDGE, (b - a) / 3); if (px >= a - 3 && px <= b + 3) best = { ref, item: i, edge: i.rigid || i.locked ? null : px < a + e ? 'start' : px > b - e ? 'end' : null }; } return best;
  }
  const spots = (skip: ReadonlySet<string>): number[] => [0, dur, time, ...marks.map((m) => m.t), ...lane.flatMap((l) => (l.row.items ?? []).filter((i) => !skip.has(M.refKey({ row: l.row.id, id: i.id }))).flatMap((i) => (i.dur === undefined ? [i.t] : [i.t, i.t + i.dur])))];
  const frame = () => (snapping ? fps : null), reach = (e: { ctrlKey: boolean; metaKey: boolean }) => (snapping !== (e.ctrlKey || e.metaKey) ? M.perPx(view) * 7 : 0);
  const seek = (t: number, p: Phase) => { time = Math.max(0, Math.min(dur, t)); o.seek(time, p); paint(); };
  const tell = () => o.select?.([...chosen.values()]);
  const pick = (refs: readonly M.Ref[], say = true) => { chosen = new Map(refs.map((r) => [M.refKey(r), r])); if (say) tell(); paint(); };

  // ---- Achse: Abspielkopf, Marken, Ende
  ruler.addEventListener('pointerdown', (e) => {
    if (e.button === 1) return slide(e); if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true }); const r = ruler.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, g = ruler.getContext('2d')!;
    const flag = py < 18 && o.markMove ? marks.find((m) => { const a = M.xOf(view, m.t); const wide = g.measureText(m.label).width + 10, back = m.back || a + wide > view.w; return !m.fixed && (Math.abs(px - a) < 4 || (px >= (back ? a - wide : a) && px <= (back ? a : a + wide))); }) : undefined;
    if (flag) { drag(e, (dx, _dy, m) => { const t = Math.max(0, M.snap(flag.t + dx * M.perPx(view), [time, 0, dur], reach(m), frame()).t); shiftMark = { id: flag.id, t }; line = t; o.markMove!(flag.id, t, 'live'); paint(); }, (no) => { const s = shiftMark; shiftMark = null; line = null; if (s && !no) o.markMove!(flag.id, s.t, 'end'); else if (s) o.markMove!(flag.id, flag.t, 'live'); else seek(flag.t, 'end'); paint(); }); return; }
    if (o.durMove && Math.abs(px - M.xOf(view, dur)) < 5 && py < 14) { const from = dur; drag(e, (dx, _dy, m) => { dur = Math.max(1 / fps, M.snap(from + dx * M.perPx(view), spots(new Set()).filter((s) => s !== from), reach(m), fps).t); o.durMove!(dur, 'live'); paint(); }, (no) => { if (no) dur = from; o.durMove!(dur, no ? 'live' : 'end'); paint(); }); return; }
    const go = (x: number, m: PointerEvent, p: Phase) => { const t = M.tOf(view, x); seek(M.snap(t, spots(new Set()).filter((s) => s !== time), m.shiftKey ? 0 : reach(m) * 0.6, frame()).t, p); }; go(px, e, 'live'); let lastX = px, lastE: PointerEvent = e; drag(e, (dx, _dy, m) => { lastX = px + dx; lastE = m; go(lastX, m, 'live'); }, () => go(lastX, lastE, 'end'));
  });
  ruler.addEventListener('contextmenu', (e) => { e.preventDefault(); const x = e.clientX - ruler.getBoundingClientRect().left; show(e, { row: null, ref: null, mark: marks.find((m) => Math.abs(M.xOf(view, m.t) + 8 - x) < 12)?.id ?? null, t: Math.max(0, M.tOf(view, x)) }); });
  const slide = (e: PointerEvent) => { e.preventDefault(); const from = view, y = body.scrollTop; drag(e, (dx, dy) => { setView(M.pan(from, dx)); body.scrollTop = y - dy; }); };

  // ---- Fläche: auswählen, ziehen, strecken, Gummiband
  area.addEventListener('pointerdown', (e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey && !hitAt(at(e).x, at(e).y))) return slide(e); if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true }); const p = at(e), hit = hitAt(p.x, p.y), add = e.shiftKey || e.ctrlKey || e.metaKey;
    if (!hit) {
      const l = laneAt(p.y); if (l && row !== l.row.id) { row = l.row.id; o.selectRow?.(row); mark(); } const t0 = M.tOf(view, p.x), before = add ? [...chosen.values()] : []; let moved = false; drag(e, (_dx, _dy, m) => { const q = at(m); moved ||= Math.hypot(q.x - p.x, q.y - p.y) > 4; if (!moved) return; box = { t0, t1: M.tOf(view, q.x), y0: p.y, y1: q.y }; const seen = new Map([...before, ...M.inBox(lane, box.t0, box.t1, box.y0, box.y1)].map((r) => [M.refKey(r), r])); chosen = seen; paint(); }, (no) => { box = null; if (no) pick(before); else if (moved) tell(); else if (!add) pick([]); paint(); }); return;
    }
    const key = M.refKey(hit.ref), was = chosen.has(key); if (row !== hit.ref.row) { row = hit.ref.row; o.selectRow?.(row); mark(); } if (add && !hit.edge) { if (was) chosen.delete(key); else chosen.set(key, hit.ref); tell(); paint(); if (was) return; } else if (!was) pick([hit.ref]);
    const items = live(); if (!items.length || !o.move) return; const start = items.map(slim), skip = new Set(items.map(M.refKey)), ends = [...new Set(items.flatMap((i) => (i.dur === undefined ? [i.t] : [i.t, i.t + i.dur])))], places = spots(skip), lead = place(hit.ref)!; ends.sort((a, b) => Math.abs(a - lead.t) - Math.abs(b - lead.t));
    let next: M.Placed[] | null = null, by = 0; const edge = hit.edge, all = M.extent(items)!, stretchy = !edge && e.altKey && e.shiftKey && items.length > 1, twin = !edge && !stretchy && e.altKey && !!o.duplicate, how = edge ? 'trim' : stretchy ? 'stretch' : 'move';
    drag(e, (dx, _dy, m) => {
      if (!next && Math.abs(dx) < 3) return; const d = dx * M.perPx(view);
      if (edge) { const s = M.snap((edge === 'end' ? lead.t + (lead.dur ?? 0) : lead.t) + d, places, reach(m), frame()); line = s.hit; next = [M.trim({ ...slim(lead), min: lead.min }, edge, s.t)]; }
      else if (stretchy) { const left = Math.abs(lead.t - all[0]) < Math.abs(lead.t - all[1]), pivot = left ? all[1] : all[0], s = M.snap(lead.t + d, places, reach(m), frame()); line = s.hit; next = M.stretch(start, pivot, (s.t - pivot) / (lead.t - pivot || 1e-6)); }
      else { const s = M.snapShift(ends, d, places, reach(m), frame()); line = s.hit; by = s.d; next = M.shift(start, s.d); }
      ghost.clear(); copies = twin; for (const n of next) ghost.set(M.refKey(n), n); if (!twin) o.move!(next, 'live', how); paint();
    }, (no) => { const n = next; ghost.clear(); copies = false; line = null; if (n && no) o.move!(start, 'live', how); else if (n && twin) o.duplicate!(items.map((i) => ({ row: i.row, id: i.id })), Math.max(by, -all[0])); else if (n) o.move!(n, 'end', how); else if (!add && was) pick([hit.ref]); paint(); });
  });
  area.addEventListener('pointermove', (e) => { if (e.buttons) return; const p = at(e), hit = hitAt(p.x, p.y), l = laneAt(p.y); area.style.cursor = !hit ? 'default' : hit.edge ? 'ew-resize' : hit.item.locked || shut(l?.row) ? 'default' : 'grab'; area.title = hit ? hit.item.hint ?? `${hit.item.label ? `${hit.item.label} · ` : ''}${M.clockText(hit.item.t)} s${hit.item.dur === undefined ? '' : `, ${M.clockText(hit.item.dur)} s lang`}` : l?.row.add && o.add ? `Doppelklick: ${l.row.add}` : ''; if (hit?.ref.id !== hover?.id || hit?.ref.row !== hover?.row) { hover = hit?.ref ?? null; paint(); } });
  area.addEventListener('pointerleave', () => { if (hover) { hover = null; paint(); } });
  area.addEventListener('dblclick', (e) => { const p = at(e), hit = hitAt(p.x, p.y), l = laneAt(p.y); if (hit) o.open?.(hit.ref); else if (l && !shut(l.row)) o.add?.(l.row.id, Math.max(0, M.snap(M.tOf(view, p.x), [], 0, frame()).t)); });
  area.addEventListener('contextmenu', (e) => { e.preventDefault(); const p = at(e), hit = hitAt(p.x, p.y), l = laneAt(p.y); if (hit && !chosen.has(M.refKey(hit.ref))) pick([hit.ref]); if (l) { row = l.row.id; o.selectRow?.(row); mark(); } show(e, { row: l?.row.id ?? null, ref: hit?.ref ?? null, mark: null, t: Math.max(0, M.snap(M.tOf(view, p.x), [], 0, frame()).t) }); });
  function show(e: MouseEvent, spot: Spot) {
    const refs = live().map((i) => ({ row: i.row, id: i.id })), own = o.menu?.(spot) ?? [], items: MenuItem[] = [...own, ...(own.length ? [LINE] : [])], r = spot.row ? rowOf(spot.row) : undefined;
    if (r?.add && o.add && !spot.ref && !shut(r)) items.push({ label: r.add, icon: 'plus', run: () => o.add!(r.id, spot.t) }); if (refs.length && o.copy) items.push({ label: 'Kopieren', icon: 'copy', key: 'Strg+C', run: () => void act('copy') }, { label: 'Ausschneiden', key: 'Strg+X', run: () => void act('cut') }); if (clip && o.paste) items.push({ label: 'Hier einfügen', key: 'Strg+V', run: () => o.paste!(clip!.data, spot.t, spot.row) }); if (refs.length && o.duplicate) items.push({ label: 'Verdoppeln', key: 'Strg+D', run: () => void act('double') });
    if (refs.length && o.remove) items.push(LINE, { label: refs.length > 1 ? `${refs.length} Einträge löschen` : 'Löschen', icon: 'trash', key: 'Entf', danger: true, run: () => void act('remove') }); items.push(LINE, { label: 'Alles zeigen', icon: 'search', key: 'A', run: () => fitAll() }, { label: 'An Bildern und Nachbarn einrasten', checked: snapping, run: () => { snapping = !snapping; paint(); } }, { label: 'Achse in Bildern', checked: unit === 'frames', run: () => { unit = unit === 'frames' ? 'seconds' : 'frames'; paint(); } }); openMenu(items, e.clientX, e.clientY);
  }
  function act(what: 'copy' | 'cut' | 'paste' | 'double' | 'remove' | 'all'): boolean {
    const refs = live().map((i) => ({ row: i.row, id: i.id })); if (what === 'all') { pick(lane.flatMap((l) => (shut(l.row) ? [] : (l.row.items ?? []).map((i) => ({ row: l.row.id, id: i.id }))))); return true; } if (what === 'paste') { if (!clip || !o.paste) return false; o.paste(structuredClone(clip.data), time, row); return true; } if (!refs.length) return false;
    if (what === 'copy' || what === 'cut') { if (!o.copy) return false; const data = o.copy(refs); if (data === undefined) return false; clip = { data: structuredClone(data) }; if (what === 'cut') o.remove?.(refs); return true; } if (what === 'remove') { if (!o.remove) return false; o.remove(refs); return true; } if (!o.duplicate) return false; const e = M.extent(live())!, blocks = live().some((i) => i.dur !== undefined); /* Blöcke schließen an, Schlüssel lassen ein Bild Abstand */ o.duplicate(refs, e[1] - e[0] + (blocks ? 0 : 1 / fps)); return true;
  }

  // ---- Rad: über der Achse und mit Strg zoomt es zur Maus, sonst rollt es; ohne Rollweg zoomt es überall
  el.addEventListener('wheel', (e) => { const over_ = (e.target as Element) === ruler, r = area.getBoundingClientRect(); e.preventDefault(); if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return setView(M.pan(view, -(e.deltaX || e.deltaY) * 0.6)); if (e.ctrlKey || e.metaKey || over_ || body.scrollHeight <= body.clientHeight + 1) return setView(M.zoomAt(view, Math.max(0, e.clientX - r.left), grow(e, 0.0016))); body.scrollTop += e.deltaY; }, { passive: false });
  over.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const r = over.getBoundingClientRect(), all = Math.max(dur * 1.04, view.to), k = all / r.width, a = Math.max(0, view.from) / k, b = view.to / k, x = e.clientX - r.left, from = view, side = e.target === thumb ? (x < a + 8 ? 'l' : x > b - 8 ? 'r' : 'm') : 'c'; if (side === 'c') { const s = view.to - view.from, t = x * k; return setView({ from: t - s / 2, to: t + s / 2, w: view.w }); } drag(e, (dx) => { const d = dx * k; setView(side === 'm' ? { from: from.from + d, to: from.to + d, w: from.w } : side === 'l' ? { ...from, from: Math.min(from.from + d, from.to - M.SPAN_MIN) } : { ...from, to: Math.max(from.to + d, from.from + M.SPAN_MIN) }); }); });
  grip.addEventListener('pointerdown', (e) => { e.preventDefault(); const from = names.parentElement!.offsetWidth; drag(e, (dx) => { el.style.setProperty('--tl-side', `${Math.max(70, Math.min(el.clientWidth * 0.7, from + dx))}px`); resize(); }); });
  body.addEventListener('scroll', paint, { passive: true });
  /* Mit der Tabulatortaste rückt der Browser die Namen selbst ins Bild; die Spuren müssen mit */ const beside_ = names.parentElement!; beside_.addEventListener('scroll', () => { const by = beside_.scrollTop; if (by) { beside_.scrollTop = 0; body.scrollTop += by; } }, { passive: true });
  if (o.drop) for (const c of [area, ruler]) { c.addEventListener('dragover', (e) => { if (!o.canDrop?.(e.dataTransfer?.types ?? [])) return; e.preventDefault(); const p = at(e); dropAt = { t: Math.max(0, M.snap(M.tOf(view, p.x), [time], M.perPx(view) * 7, frame()).t), row: c === area ? laneAt(p.y)?.row.id ?? null : null }; paint(); }); c.addEventListener('dragleave', () => { dropAt = null; paint(); }); c.addEventListener('drop', (e) => { const d = dropAt; dropAt = null; paint(); if (d) { e.preventDefault(); o.drop!(e, d.row, d.t); } }); }

  const step = (n: number) => seek(M.toFrame(time, fps) + n / fps, 'end'), jump = (dir: 1 | -1) => { const pool = chosen.size ? [...new Set([...chosen.values()].map((r) => r.row))].flatMap((id) => rowOf(id)?.items ?? []) : row && rowOf(row)?.items?.length ? rowOf(row)!.items! : rows.flatMap((r) => r.items ?? []), t = M.neighbour([0, dur, ...pool.flatMap((i) => (i.dur === undefined ? [i.t] : [i.t, i.t + i.dur]))], time, dir); if (t !== null) { seek(t, 'end'); setView(M.follow(view, t)); } };
  function key(e: KeyboardEvent): boolean {
    if (o.key?.(e)) return true; const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (ctrl && !e.shiftKey && !e.altKey) { if (k === 'c') return act('copy'); if (k === 'x') return act('cut'); if (k === 'v') return act('paste'); if (k === 'd') return act('double') || true; if (k === 'a') return act('all'); return false; } if (ctrl) return false;
    if (e.key === ' ') { if (!o.play) return false; o.play(); return true; } if (e.key === 'Delete' || e.key === 'Backspace') return act('remove') || true; if (e.key === 'Home') { seek(0, 'end'); setView(M.follow(view, 0)); return true; } if (e.key === 'End') { seek(dur, 'end'); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1); if (e.altKey) { const l = live().map(slim); if (l.length && o.move) o.move(M.shift(l, d / fps), 'end', 'move'); return true; } step(d); setView(M.follow(view, time)); return true; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const i = lane.findIndex((l) => l.row.id === row), n = lane[Math.max(0, Math.min(lane.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) { row = n.row.id; o.selectRow?.(row); mark(); if (n.y < body.scrollTop) body.scrollTop = n.y; else if (n.y + n.h > body.scrollTop + body.clientHeight) body.scrollTop = n.y + n.h - body.clientHeight; } return true; }
    if (e.key === ',' || e.key === '.') { jump(e.key === '.' ? 1 : -1); return true; } if (e.key === '+' || e.key === '-') { setView(M.zoomAt(view, Math.min(view.w, Math.max(0, M.xOf(view, time))), e.key === '+' ? 1.3 : 1 / 1.3)); return true; } if (k === 'a' && !e.shiftKey && !e.altKey) { fitAll(); return true; } if (e.key === 'Escape' && chosen.size) { pick([]); return true; } if (e.key === 'Enter' && row && rowOf(row)?.add && o.add) { o.add(row, time); return true; } return false;
  }
  const off = keyScope(o.scope ?? el, key);

  function setView(v: M.View) { view = M.hold({ ...v, w: view.w }); o.view?.(view); paint(); }
  const fitAll = () => { const e = M.extent(rows.flatMap((r) => r.items ?? [])); setView(M.fit(view.w, 0, Math.max(dur, e?.[1] ?? 0))); };
  function resize() { const w = body.clientWidth, was = view.w; H = Math.max(1, body.clientHeight); if (w && w !== was) { view = { ...view, w }; if (!fitted) { fitted = true; view = M.fit(w, 0, dur); } o.view?.(view); } draw(); }
  /* Erst im nächsten Bild: Sonst ändert der Rückruf selbst Größen, und der Browser meldet eine Schleife */ const watch = new ResizeObserver(() => { requestAnimationFrame(() => { if (!gone) resize(); }); }); watch.observe(el); watch.observe(body);

  return {
    el, set(l, m) { rows = l; if (m) marks = m; for (const [k, r] of chosen) if (!itemOf(r)) chosen.delete(k); if (row && !rowOf(row)) row = null; layRows(); const none = !rows.some((r) => r.items?.length), e = none ? o.empty?.() ?? null : null; hollow.hidden = !e; if (e && e !== hollow.firstChild) clear(hollow, e); paint(); },
    get time() { return time; }, set time(t) { if (t === time) return; time = t; paint(); }, get dur() { return dur; }, set dur(d) { if (d === dur) return; dur = Math.max(1 / fps, d); paint(); }, get fps() { return fps; }, set fps(f) { fps = f; paint(); }, get unit() { return unit; }, set unit(u) { unit = u; paint(); }, get snapping() { return snapping; }, set snapping(s) { snapping = s; paint(); },
    get selected() { return [...chosen.values()]; }, get row() { return row; }, set row(r) { row = r; mark(); }, get view() { return view; }, select: (r, say = false) => pick(r, say), fit: fitAll, setView, follow() { const v = M.follow(view, time); if (v !== view) setView(v); }, draw: paint, key, step, jump, dispose() { gone = true; off(); watch.disconnect(); cancelAnimationFrame(queued); },
  };
}

/** Nur beim Entwickeln: Prüfläufe finden damit Stellen auf der Zeitleiste. */ export function expose(name: string, tl: Timeline): void { if (import.meta.env?.DEV) ((window as unknown as { __zeit?: Record<string, Timeline> }).__zeit ??= {})[name] = tl; }

/** Knöpfe zum Abspielen, wie sie zu jeder Zeitleiste gehören. `state` liest den Stand, `refresh` zeichnet neu. */
export interface PlayBar { el: HTMLElement; refresh(): void }
export function playBar(o: { playing(): boolean; loop(): boolean; toggle(): void; stop(): void; setLoop(on: boolean): void; tl(): Timeline }): PlayBar {
  const el = h('div.tl-play'); let drawn = ''; const refresh = () => { const p = o.playing(), l = o.loop(), k = `${p}${l}`; if (k === drawn) return; drawn = k; clear(el, iconButton('stop', 'Anhalten und an den Anfang (Pos1)', o.stop), iconButton('back', 'Ein Bild zurück (←)', () => o.tl().step(-1)), iconButton(p ? 'pause' : 'play', p ? 'Anhalten (Leertaste)' : 'Abspielen (Leertaste)', o.toggle, { active: p }), iconButton('step', 'Ein Bild weiter (→)', () => o.tl().step(1)), iconButton('reload', l ? 'Schleife ausschalten' : 'In Schleife abspielen', () => { o.setLoop(!o.loop()); refresh(); }, { active: l })); }; refresh(); return { el, refresh };
}
export { curveEditor, easePicker, type CurveLine, type CurveEditor, type CurveOptions } from './curves';
