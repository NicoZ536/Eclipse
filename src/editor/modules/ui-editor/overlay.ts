import type { Kit } from '../../game/kit';
import { clear, h } from '../../ui/dom';
import { type MenuItem, openMenu } from '../../ui/menu';
import { nameOf } from './labels';
import type { UiModel } from './model';

interface R { x: number; y: number; w: number; h: number }
type Grip = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'; const GRIPS: readonly Grip[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'], SNAP = 5, REACH = 7;
const rectOf = (e: Element): R => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
/** Verschiebung aus einer berechneten Angabe wie `12px 4px` */
export const moved = (v: string): [number, number] => { const l = v === 'none' ? [] : v.split(/\s+/).map((x) => parseFloat(x) || 0); return [l[0] ?? 0, l[1] ?? 0]; };
/** Rastet eine Kante an nahe Linien ein; liefert die Korrektur und die Linie. */
export function snap(edges: readonly number[], lines: readonly number[], reach = SNAP): { by: number; line: number } | null { let best: { by: number; line: number } | null = null; for (const e of edges) for (const l of lines) { const by = l - e; if (Math.abs(by) <= reach && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, line: l }; } return best; }

/** Zeichnet Umriss, Abstände und Griffe über das Bild des Spiels und nimmt die Maus entgegen, solange die Oberfläche bearbeitet wird. */
export function createOverlay(m: UiModel, menu: () => MenuItem[], showing: () => boolean) {
  const { ctx } = m, layer = h('div.uie'), margin = h('i.uie-margin'), padding = h('i.uie-padding'), outline = h('i.uie-sel'), tag = h('b.uie-tag'), same = h('div.uie-same'), hover = h('i.uie-hover'), hoverTag = h('b.uie-tag.soft'), lines = h('div.uie-lines'), grips = GRIPS.map((g) => h(`i.uie-grip.${g}`)); layer.append(same, margin, padding, hover, hoverTag, outline, ...grips, tag, lines); ctx.viewport!.stage.append(layer);
  let over: HTMLElement | null = null, drag: { x: number; y: number; grip: Grip | null; go: boolean; from: R; at: [number, number]; els: HTMLElement[]; now: Record<string, string>; candidates: { xs: number[]; ys: number[] } } | null = null, pressed: HTMLElement | null = null, marks: HTMLElement[] = [];
  const put = (e: HTMLElement, r: R | null) => { e.hidden = !r; if (r) { const s = e.style; s.left = `${r.x}px`; s.top = `${r.y}px`; s.width = `${r.w}px`; s.height = `${r.h}px`; } };
  /** Bildpunkte des Spiels je Bildpunkt des Editors */ let zoom = 1; const fit = () => { const f = ctx.game.frame, a = f.getBoundingClientRect(), b = ctx.viewport!.stage.getBoundingClientRect(); zoom = a.width / (f.clientWidth || 1); layer.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${zoom})`; layer.style.width = `${f.clientWidth}px`; layer.style.height = `${f.clientHeight}px`; layer.style.setProperty('--px', `${1 / zoom}px`); };
  const draw = () => {
    const live = m.ready && ctx.game.mode === 'edit' && (m.on || showing()); layer.hidden = !live; if (!live) return; fit(); const e = m.el?.isConnected ? m.el : null, r = e ? rectOf(e) : null, seen = !!r && (r.w > 0 || r.h > 0); put(outline, seen ? r : null); outline.classList.toggle('quiet', !m.on);
    if (e && r && seen) {
      const s = m.win.getComputedStyle(e), n = (k: string) => parseFloat(s.getPropertyValue(k)) || 0, k = e.offsetWidth ? r.w / e.offsetWidth : 1, mt = n('margin-top') * k, mr = n('margin-right') * k, mb = n('margin-bottom') * k, ml = n('margin-left') * k; put(margin, { x: r.x - Math.max(0, ml), y: r.y - Math.max(0, mt), w: r.w + Math.max(0, ml) + Math.max(0, mr), h: r.h + Math.max(0, mt) + Math.max(0, mb) }); padding.hidden = !m.on; put(padding, r); padding.hidden = !m.on; margin.hidden = !m.on || !(mt || mr || mb || ml); padding.style.borderWidth = ['top', 'right', 'bottom', 'left'].map((q) => `${Math.max(0, (n(`padding-${q}`) + n(`border-${q}-width`)) * k)}px`).join(' ');
      tag.hidden = false; tag.textContent = `${m.label} · ${Math.round(r.w)} × ${Math.round(r.h)}`; const y = r.y - 20 / zoom; tag.style.left = `${Math.max(0, r.x)}px`; tag.style.top = `${y < 0 ? Math.min(r.y + r.h + 2, layer.clientHeight - 20 / zoom) : y}px`; GRIPS.forEach((g, i) => { const c = grips[i]!; c.hidden = !m.on; c.style.left = `${r.x + (g.includes('w') ? 0 : g.includes('e') ? r.w : r.w / 2)}px`; c.style.top = `${r.y + (g.includes('n') ? 0 : g.includes('s') ? r.h : r.h / 2)}px`; });
    } else { for (const x of [margin, padding, tag, ...grips]) x.hidden = true; }
    const peers = (m.on || showing()) && e ? m.reached.filter((x) => x !== e).slice(0, 60) : []; const all = [...peers.map((p) => ({ e: p, cls: '' })), ...marks.filter((x) => x.isConnected).map((p) => ({ e: p, cls: 'bad' }))]; while (same.children.length > all.length) same.lastChild!.remove(); while (same.children.length < all.length) same.append(h('i')); all.forEach((p, i) => { const c = same.children[i] as HTMLElement; c.className = p.cls; const q = rectOf(p.e); put(c, q.w ? q : null); });
    const o = m.on && over?.isConnected && over !== e && !drag ? rectOf(over) : null; put(hover, o); hoverTag.hidden = !o; if (o) { hoverTag.textContent = nameOf(over!); hoverTag.style.left = `${Math.max(0, o.x)}px`; hoverTag.style.top = `${o.y - 20 / zoom < 0 ? o.y + 2 : o.y - 20 / zoom}px`; }
  };
  ctx.game.on('frame', draw);

  // ---- Treffer
  /** Zeigt dieses Element selbst etwas, oder hält es nur andere zusammen? */
  const paints = (e: HTMLElement): boolean => { const s = m.win.getComputedStyle(e); if (s.visibility === 'hidden' || Number(s.opacity) < 0.02) return false; if (/^(img|svg|canvas|input|button)$/i.test(e.tagName) || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) return true; const solid = (c: string) => !/^(transparent|rgba\(.*,\s*0\))$/.test(c); const r = e.getBoundingClientRect(), whole = r.width >= m.win.innerWidth * 0.98 && r.height >= m.win.innerHeight * 0.98; return !whole && (solid(s.backgroundColor) || s.backgroundImage !== 'none' || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none')); };
  const hit = (x: number, y: number): HTMLElement | null => { const l = (m.win.document.elementsFromPoint(x, y) as HTMLElement[]).filter((e) => m.root.contains(e) && e !== m.root), shown = l.find(paints), e = shown ?? l.find((q) => { const r = q.getBoundingClientRect(); return r.width < m.win.innerWidth * 0.9 || r.height < m.win.innerHeight * 0.9; }) ?? null; return (e?.closest('svg') as unknown as HTMLElement | null) ?? e; };
  const gripAt = (x: number, y: number): Grip | null => { if (!m.el?.isConnected) return null; const r = rectOf(m.el), k = REACH / zoom; if (r.w <= 0) return null; for (const g of GRIPS) { const gx = r.x + (g.includes('w') ? 0 : g.includes('e') ? r.w : r.w / 2), gy = r.y + (g.includes('n') ? 0 : g.includes('s') ? r.h : r.h / 2); if (Math.abs(x - gx) <= k && Math.abs(y - gy) <= k) return g; } return null; };
  const cursor = (v: string) => { const d = m.win.document.documentElement; if (d.style.cursor !== v) d.style.cursor = v; };

  // ---- Ziehen: Vorschau unmittelbar am Element, geschrieben wird beim Loslassen in einem Schritt
  const start = (e: PointerEvent, grip: Grip | null) => {
    const el = m.el!, box = el.parentElement ?? m.root, peers = [...box.children].filter((x) => x !== el && x.tagName !== 'STYLE').slice(0, 40).map(rectOf).filter((r) => r.w > 0), p = rectOf(box), xs = [0, m.win.innerWidth / 2, m.win.innerWidth, p.x, p.x + p.w / 2, p.x + p.w], ys = [0, m.win.innerHeight / 2, m.win.innerHeight, p.y, p.y + p.h / 2, p.y + p.h]; for (const r of peers) { xs.push(r.x, r.x + r.w / 2, r.x + r.w); ys.push(r.y, r.y + r.h / 2, r.y + r.h); }
    drag = { x: e.clientX, y: e.clientY, grip, go: false, from: rectOf(el), at: moved(m.win.getComputedStyle(el).translate), els: m.reached.length ? m.reached : [el], now: {}, candidates: { xs, ys } };
  };
  const pull = (e: PointerEvent) => {
    const d = drag!, el = m.el; if (!el) return; let dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.go && Math.hypot(dx, dy) < 4 / zoom) return; d.go = true; if (e.shiftKey && !d.grip) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } const f = d.from, g = d.grip, reach = SNAP / zoom, guides: HTMLElement[] = []; const free = e.ctrlKey || e.metaKey;
    const near = (edges: number[], list: number[], axis: 'x' | 'y') => { const s = free ? null : snap(edges, list, reach); if (s) guides.push(h(`i.${axis}`, { style: axis === 'x' ? `left:${s.line}px` : `top:${s.line}px` })); return s?.by ?? 0; };
    if (!g) { dx += near([f.x + dx, f.x + dx + f.w / 2, f.x + dx + f.w], d.candidates.xs, 'x'); dy += near([f.y + dy, f.y + dy + f.h / 2, f.y + dy + f.h], d.candidates.ys, 'y'); d.now = { translate: `${m.toRem(d.at[0] + dx)} ${m.toRem(d.at[1] + dy)}` }; }
    else {
      const k = el.offsetWidth ? f.w / el.offsetWidth : 1, st = m.win.getComputedStyle(el), out: Record<string, string> = {}; let w = f.w, hh = f.h, tx = d.at[0], ty = d.at[1]; if (g.includes('e')) w = f.w + dx + near([f.x + f.w + dx], d.candidates.xs, 'x'); if (g.includes('w')) { const by = dx + near([f.x + dx], d.candidates.xs, 'x'); w = f.w - by; tx += Math.min(by, f.w - 4); } if (g.includes('s')) hh = f.h + dy + near([f.y + f.h + dy], d.candidates.ys, 'y'); if (g.includes('n')) { const by = dy + near([f.y + dy], d.candidates.ys, 'y'); hh = f.h - by; ty += Math.min(by, f.h - 4); } if (e.shiftKey && g.length === 2) { const q = Math.max(w / f.w, hh / f.h); w = f.w * q; hh = f.h * q; }
      const inner = (v: number, sides: string[]) => (st.boxSizing === 'border-box' ? v : v - sides.reduce((n, s) => n + (parseFloat(st.getPropertyValue(s)) || 0), 0)); if (/[ew]/.test(g)) Object.assign(out, { width: m.toRem(inner(Math.max(4, w) / k, ['padding-left', 'padding-right', 'border-left-width', 'border-right-width'])), 'min-width': '0px', 'max-width': 'none' }); if (/[ns]/.test(g)) Object.assign(out, { height: m.toRem(inner(Math.max(4, hh) / k, ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width'])), 'min-height': '0px', 'max-height': 'none' });
      if (st.display === 'inline') out.display = 'inline-block'; if (/flex/.test(m.win.getComputedStyle(el.parentElement!).display)) out.flex = 'none'; if (/[wn]/.test(g)) out.translate = `${m.toRem(tx)} ${m.toRem(ty)}`; d.now = out;
    }
    clear(lines, ...guides); for (const x of d.els) for (const [k, v] of Object.entries(d.now)) x.style.setProperty(k, v, 'important'); draw();
  };
  const finish = (keep: boolean) => { const d = drag; drag = null; clear(lines); if (!d?.go) return false; for (const x of d.els) for (const k of Object.keys(d.now)) x.style.removeProperty(k); if (keep) m.put(d.now, d.grip ? 'Größe' : 'verschieben'); return true; };

  const onEvent = (raw: Event): boolean => {
    if (!m.on || !m.ready) return false; if (raw.type.startsWith('key')) { const k = raw as KeyboardEvent; if (raw.type === 'keydown' && k.key === 'Escape' && drag) { finish(false); draw(); return true; } return false; }
    const e = raw as PointerEvent; if (raw.type === 'wheel') { const w = raw as WheelEvent; for (let n = hit(w.clientX, w.clientY) as HTMLElement | null; n && n !== m.root; n = n.parentElement) { const s = m.win.getComputedStyle(n); if (/auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) { n.scrollTop += w.deltaY; return true; } if (/auto|scroll/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1) { n.scrollLeft += w.deltaX || w.deltaY; return true; } } return true; }
    if (e.type === 'pointerdown') {
      m.win.focus(); document.querySelectorAll('.ed-menu').forEach((x) => x.remove()); const g = e.button === 0 ? gripAt(e.clientX, e.clientY) : null, at = hit(e.clientX, e.clientY); if (e.button === 2) { if (at && at !== m.el && !m.el?.contains(at)) m.select(at); const f = ctx.game.frame.getBoundingClientRect(); openMenu(menu(), f.left + e.clientX * zoom, f.top + e.clientY * zoom); return true; } if (e.button) return true;
      try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* Zeiger schon fort */ } pressed = null; if (g) { start(e, g); return true; } if (e.shiftKey && m.el?.parentElement && at && m.el.contains(at)) { m.select(m.el.parentElement); return true; }
      // Ein Druck auf das Gewählte (oder darin) zieht es; ohne Bewegung wählt das Loslassen, was unter dem Zeiger liegt.
      if (m.el && at && m.el.contains(at)) { pressed = at; start(e, null); } else { m.select(at); if (at) start(e, null); } return true;
    }
    if (e.type === 'pointermove') { if (drag) { pull(e); return true; } const g = gripAt(e.clientX, e.clientY); over = g ? null : hit(e.clientX, e.clientY); cursor(g ? `${g}-resize` : over && m.el?.contains(over) ? 'move' : over ? 'pointer' : 'default'); return true; }
    if (e.type === 'pointerup' || e.type === 'pointercancel') { const was = finish(e.type === 'pointerup'); if (!was && pressed && pressed !== m.el && e.type === 'pointerup') m.select(pressed); pressed = null; draw(); return true; } return true;
  };
  /** Vor die Steuerung des Bildes setzen: Dort gälte dieselbe Maus der Kamera. */
  const wire = (k: Kit) => { const before = k.gate.edit; k.gate.edit = (e) => { if (!onEvent(e)) before?.(e); }; }; ctx.game.bus.on('ready', wire); m.bus.on('mode', (on) => { over = null; if (!on && m.ready) { finish(false); cursor(''); } });
  return { draw, /** auffällige Stellen der Prüfung */ mark(l: HTMLElement[]) { marks = l; draw(); } };
}
