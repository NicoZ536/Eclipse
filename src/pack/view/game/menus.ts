import type { Block, Menu, MenusData, Show, Style, Task } from '../../shape/menus';

/**
 * Zeichnet eigene Fenster und Anzeigen. Eigene Spiele, Eclipse (../menus) und die Vorschau im Editor benutzen genau diese Datei. Maße stehen in `--u`:
 * eine Einheit wächst mit der Fläche, in der das Fenster steht, nicht mit dem Browserfenster. So zeigt die Vorschau jede Bildschirmgröße nebeneinander richtig.
 */
export interface Read { text: string; n: number }
export interface MenuHost {
  /** Wert des Spiels oder einer Einstellung; null = gibt es nicht */ value(name: string): Read | null; /** Knopf, Karte oder Auswahl wurde benutzt; `given` = gewählter Eintrag */ press(menu: Menu, block: Block, given: string): void;
  set(name: string, v: number | boolean | string): void; picture(id: string): string; /** Wortlaut in der gewählten Sprache */ t(text: string): string; tone(name: string): void; /** Einträge einer Auswahl, die das Spiel kennt (Sprachen) */ choices(name: string): readonly (readonly [string, string])[] | null; /** Finger statt Maus */ touch(): boolean;
}
/** Wortlaut für dieses Gerät */ const wordsOf = (b: Block, phone: boolean): string => (phone && b.phoneText ? b.phoneText : b.text ?? '');
export const unitFor = (w: number, h: number, large = false): number => Math.round(Math.max(11, Math.min(30, Math.min(h / 44, w / 70))) * (large ? 1.2 : 1) * 10) / 10;
export const isPhone = (w: number, h: number): boolean => Math.min(w, h) < 500;
const SIDE = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', between: 'space-between' } as const, FONT = { plain: 'system-ui,"Segoe UI",sans-serif', serif: 'Georgia,"Times New Roman",serif', round: '"Trebuchet MS","Segoe UI",sans-serif', mono: 'ui-monospace,Consolas,monospace' } as const, u = (n: number) => `calc(${Math.round(n * 100) / 100} * var(--u))`;
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** Aussehen eines Bausteins als CSS */
export function cssFor(b: Block, s: Style, up: Style | null): string {
  const o: string[] = [], box = b.kind === 'box' || b.kind === 'card' || b.kind === 'list';
  if (box) { const d = s.dir ?? 'column'; if (d === 'grid') o.push('display:grid', `grid-template-columns:repeat(${s.cols ?? 2},minmax(0,1fr))`, `justify-items:${s.align === 'stretch' || !s.align ? 'stretch' : s.align}`); else if (d === 'free') o.push('display:block'); else o.push('display:flex', `flex-direction:${d}`, `align-items:${SIDE[s.align ?? 'stretch']}`, `justify-content:${SIDE[s.justify ?? 'start']}`, ...(s.wrap ? ['flex-wrap:wrap'] : [])); if (s.gap) o.push(`gap:${u(s.gap)}`); }
  if (s.pad !== undefined) o.push(`padding:${u(s.pad)}`); if (s.w) o.push(`width:${u(s.w)}`, 'max-width:100%'); if (s.h) o.push(`${b.kind === 'text' ? 'min-height' : 'height'}:${u(s.h)}`); if (s.grow) o.push('flex:1 1 0', 'min-width:0');
  if (up?.dir === 'free') { const a = s.anchor ?? 'top-left', x = s.x ?? 0, y = s.y ?? 0, mid = [a === 'top' || a === 'bottom' || a === 'center' ? '-50%' : '0', a === 'left' || a === 'right' || a === 'center' ? '-50%' : '0']; o.push('position:absolute', a.includes('left') ? `left:calc(var(--sl) + ${u(x)})` : a.includes('right') ? `right:calc(var(--sr) + ${u(-x)})` : `left:calc(50% + ${u(x)})`, a.includes('top') ? `top:calc(var(--st) + ${u(y)})` : a.includes('bottom') ? `bottom:calc(var(--sb) + ${u(-y)})` : `top:calc(50% + ${u(y)})`); if (mid.some((m) => m !== '0')) o.push(`translate:${mid.join(' ')}`); }
  if (s.color) o.push(`${b.kind === 'bar' ? '--c' : 'color'}:${s.color}`); if (s.back) o.push(`background:${rgba(s.back, s.veil ?? 1)}`); if (s.border) o.push(`border:max(1px,${u(0.12)}) solid ${s.border}`); if (s.radius !== undefined) o.push(`border-radius:${u(s.radius)}`); if (s.size) o.push(`font-size:${u(s.size)}`); if (s.bold) o.push('font-weight:700'); if (s.font) o.push(`font-family:${FONT[s.font]}`); if (s.text) o.push(`text-align:${s.text}`); if (s.hide) o.push('display:none'); return o.join(';');
}
export const clockText = (sec: number): string => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const holds = (r: Read | null, s: Show): boolean => { if (!r) return false; const n = Number(s.than.replace(',', '.')), a = Number.isFinite(n) && s.than.trim() !== '' ? r.n : r.text, b = typeof a === 'number' ? n : s.than; return s.op === 'eq' ? a === b : s.op === 'ne' ? a !== b : s.op === 'le' ? a <= b : a >= b; };

interface Open { menu: Menu; el: HTMLElement; live: { block: Block; el: HTMLElement; key: string }[] }
export class MenuView {
  readonly el: HTMLElement; private open = new Map<string, Open>(); private data: Readonly<MenusData> = { menus: [], images: {} }; private spy: ResizeObserver; large = false; /** Vorschau: Knöpfe tun nichts, jeder Baustein ist zu sehen */ still = false;
  constructor(root: HTMLElement, private host: MenuHost) { const doc = root.ownerDocument; this.el = doc.createElement('div'); this.el.className = 'sp-ui'; root.append(this.el); this.spy = new ResizeObserver(() => this.fit()); this.spy.observe(this.el); this.fit(); }
  dispose() { this.spy.disconnect(); this.el.remove(); }
  /** Neuer Inhalt: offene Fenster bauen sich um, ohne neu aufzugehen */
  use(d: Readonly<MenusData>) { this.data = d; for (const [id, o] of [...this.open]) { const m = d.menus.find((x) => x.id === id); if (!m) { if (d.menus.length || !o.menu.id.startsWith('~')) { o.el.remove(); this.open.delete(id); } } else { this.open.delete(id); const n = this.build(m); o.el.replaceWith(n.el); this.open.set(id, n); } } this.update(); }
  find(id: string) { return this.data.menus.find((m) => m.id === id); } role(r: Menu['role']) { return this.data.menus.find((m) => m.role === r); }
  get shown(): Menu[] { return [...this.open.values()].map((o) => o.menu); } has(id: string) { return this.open.has(id); }
  private phone = false;
  fit() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const phone = isPhone(w, h); this.el.style.setProperty('--u', `${unitFor(w, h, this.large)}px`); this.el.classList.toggle('phone', phone); if (phone !== this.phone) { this.phone = phone; this.use(this.data); } }
  show(m: Menu | string, quiet = false) { const menu = typeof m === 'string' ? this.find(m) : m; if (!menu || this.open.has(menu.id)) return; const o = this.build(menu); this.open.set(menu.id, o); this.el.append(o.el); this.move(o, menu.in, false, quiet); if (!quiet) this.host.tone(menu.tone); this.update(); if (menu.role !== 'hud' && menu.role !== 'loading' && !this.still && !this.host.touch()) o.el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); }
  hide(id: string, quiet = false) { const o = this.open.get(id); if (!o) return; this.open.delete(id); o.el.inert = true; const a = this.move(o, o.menu.out, true, quiet); if (a) a.onfinish = a.oncancel = () => o.el.remove(); else o.el.remove(); }
  clear(keep: (m: Menu) => boolean = () => false) { for (const o of [...this.open.values()]) if (!keep(o.menu)) this.hide(o.menu.id, true); }
  private move(o: Open, how: Menu['in'], away: boolean, quiet: boolean): Animation | null {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (quiet || how === 'none' || !o.menu.dur || !o.el.animate) return null; const far = { fade: '', up: 'translateY(12%)', down: 'translateY(-12%)', left: 'translateX(-12%)', right: 'translateX(12%)', grow: 'scale(.7)', pop: 'scale(.5)' }[how], from = { opacity: 0, ...(far && !calm ? { transform: far } : {}) }, to = { opacity: 1, transform: 'none' };
    return o.el.animate(away ? [to, from] : [from, to], { duration: o.menu.dur * 1000, easing: how === 'pop' && !away ? 'cubic-bezier(.3,1.6,.5,1)' : 'ease-out', fill: away ? 'forwards' : 'none' });
  }

  private build(menu: Menu): Open {
    const doc = this.el.ownerDocument, live: Open['live'] = [], el = doc.createElement('section'); el.className = `sp-menu ${menu.role}`; el.dataset.menu = menu.id; if (menu.role !== 'hud') { el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', this.host.t(menu.name)); }
    if (menu.back) el.style.background = rgba(menu.back, menu.veil); else if (menu.role !== 'hud' && menu.veil) el.style.background = `rgba(10,12,18,${menu.veil})`; const pic = menu.picture && this.data.images[menu.picture]?.url; if (pic) { const i = doc.createElement('img'); i.className = 'sp-back'; i.src = pic; i.alt = ''; el.append(i); }
    const make = (b: Block, up: Style | null): HTMLElement => {
      const s = { ...b.style, ...(this.phone ? b.phone : {}) }, t = (x?: string) => this.host.t(x ?? ''), words = () => t(wordsOf(b, this.phone || this.host.touch())); let e: HTMLElement; const press = (given = '') => { if (this.still) return; if (b.tone) this.host.tone(b.tone); this.host.press(menu, b, given); };
      switch (b.kind) {
        case 'button': { const x = doc.createElement('button'); x.type = 'button'; x.addEventListener('click', () => press()); e = x; live.push({ block: b, el: x, key: '' }); break; }
        case 'card': { e = doc.createElement('button'); (e as HTMLButtonElement).type = 'button'; e.addEventListener('click', () => press()); for (const k of b.kids ?? []) e.append(make(k, s)); break; }
        case 'box': e = doc.createElement('div'); for (const k of b.kids ?? []) e.append(make(k, s)); break;
        case 'image': { e = doc.createElement('div'); const url = b.image && this.data.images[b.image]?.url; if (url) { const i = doc.createElement('img'); i.src = url; i.alt = ''; e.append(i); } else if (this.still) e.classList.add('none'); break; }
        case 'bar': e = doc.createElement('div'); e.append(doc.createElement('i'), doc.createElement('span')); live.push({ block: b, el: e, key: '' }); break;
        case 'slider': { e = doc.createElement('label'); const n = doc.createElement('span'), i = doc.createElement('input'); n.textContent = words(); i.type = 'range'; const [lo, hi] = /^-?\d+\.\.-?\d+$/.test(b.max ?? '') ? b.max!.split('..').map(Number) : [0, 100]; i.min = String(lo); i.max = String(hi); i.addEventListener('input', () => { if (b.value) this.host.set(b.value, Number(i.value)); }); e.append(n, i); live.push({ block: b, el: e, key: '' }); break; }
        case 'check': { e = doc.createElement('label'); const i = doc.createElement('input'), n = doc.createElement('span'); i.type = 'checkbox'; n.textContent = words(); i.addEventListener('change', () => { if (b.value) this.host.set(b.value, i.checked); if (b.tone) this.host.tone(b.tone); }); e.append(i, n); live.push({ block: b, el: e, key: '' }); break; }
        case 'choice': { e = doc.createElement('label'); const n = doc.createElement('span'), x = doc.createElement('select'), l = this.host.choices(b.value ?? '') ?? (b.items ?? '').split('\n').filter(Boolean).map((v) => [v, t(v)] as const); n.textContent = words(); for (const [v, name] of l) { const o = doc.createElement('option'); o.value = v; o.textContent = name; x.append(o); } x.addEventListener('change', () => { if (b.value) this.host.set(b.value, x.value); press(x.value); }); e.append(n, x); if (b.value === 'language' && l.length < 2 && !this.still) e.hidden = true; live.push({ block: b, el: e, key: '' }); break; }
        case 'space': e = doc.createElement('div'); break;
        default: e = doc.createElement(b.kind === 'text' && (b.style.size ?? 1) >= 1.6 ? 'h2' : 'div'); live.push({ block: b, el: e, key: '' });
      }
      e.classList.add('sp', `sp-${b.kind}`); e.dataset.block = b.id; e.style.cssText = cssFor(b, s, up); if (b.show && !live.some((l) => l.block === b)) live.push({ block: b, el: e, key: '' }); return e;
    };
    el.append(make(menu.root, null)); return { menu, el, live };
  }
  /** Setzt Werte ein: `{punkte}` */
  fill(text: string): string { return this.host.t(text).replace(/\{([\p{L}][\p{L}\p{N}_ ]{0,29})\}/gu, (all, n: string) => this.host.value(n)?.text ?? (this.still ? all : '')); }
  /** Je Bild: schreibt nur, was sich geändert hat */
  update() {
    const small = this.phone || this.host.touch(); for (const o of this.open.values()) for (const l of o.live) {
      const { block: b, el } = l; if (b.show) { const on = this.still || holds(this.host.value(b.show.value), b.show); if (el.hidden === on) el.hidden = !on; if (!on) continue; }
      if (b.kind === 'bar') { const v = b.value ? this.host.value(b.value) : null, top = b.max ? /^-?[\d.,]+$/.test(b.max) ? Number(b.max.replace(',', '.')) : this.host.value(b.max)?.n ?? 0 : 100, k = v && top > 0 ? Math.max(0, Math.min(1, v.n / top)) : 0, words = wordsOf(b, small), text = words ? this.fill(words) : '', key = `${k.toFixed(3)}|${text}`; if (key !== l.key) { l.key = key; (el.firstChild as HTMLElement).style.transform = `scaleX(${k.toFixed(3)})`; el.lastChild!.textContent = text; } }
      else if (b.kind === 'slider' || b.kind === 'check' || b.kind === 'choice') { const v = b.value ? this.host.value(b.value) : null, key = v ? `${v.n}|${v.text}` : ''; if (key === l.key) continue; l.key = key; const i = el.querySelector<HTMLInputElement | HTMLSelectElement>('input,select')!; if (b.kind === 'check') (i as HTMLInputElement).checked = !!v?.n; else if (el.ownerDocument.activeElement !== i || b.kind === 'choice') i.value = b.kind === 'slider' ? String(v?.n ?? 0) : v?.text ?? ''; }
      else if (b.kind === 'list') { const lines = (b.items ?? '').split('\n').filter(Boolean).map((x) => this.fill(x)), key = lines.join('\n'); if (key !== l.key) { l.key = key; el.replaceChildren(...lines.map((x) => { const d = el.ownerDocument.createElement('div'); const [a, ...r] = x.split(/:\s+/); if (r.length) { const n = el.ownerDocument.createElement('span'), v = el.ownerDocument.createElement('b'); n.textContent = a!; v.textContent = r.join(': '); d.append(n, v); } else d.textContent = x; return d; })); } }
      else if (b.kind === 'text' || b.kind === 'button') { const x = this.fill(wordsOf(b, small)); if (x !== l.key) { l.key = x; el.textContent = x; } }
    }
  }
}
export const isTask = (b: Block, ...t: Task[]): boolean => !!b.task && t.includes(b.task);
/** Grundform. Farben kommen aus `--back`, `--panel`, `--text`, `--accent`. */
export const MENU_CSS = `
.sp-ui{position:absolute;inset:0;overflow:hidden;pointer-events:none;color:var(--text);font:400 var(--u)/1.35 system-ui,"Segoe UI",sans-serif;--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)}
.sp-ui *{box-sizing:border-box}.sp-ui [hidden]{display:none!important}.sp-menu{position:absolute;inset:0;overflow:auto;pointer-events:auto}.sp-menu.hud{pointer-events:none;overflow:hidden}.sp-menu.hud button,.sp-menu.hud label{pointer-events:auto}.sp-menu.hud .sp-text,.sp-menu.hud .sp-list{text-shadow:0 1px 3px #000c,0 0 2px #000c}
.sp-menu>.sp{min-height:100%;min-width:100%;position:relative}.sp-back{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sp{margin:0;min-width:0}.sp-text{font-weight:inherit;line-height:1.25;overflow-wrap:break-word;white-space:pre-line}.sp-menu:not(.hud) .sp-box[data-block]:not(:first-child),.sp-menu:not(.hud)>.sp>.sp-box{background-color:var(--panel)}
.sp-button,.sp-card{font:inherit;color:inherit;cursor:pointer;border:max(1px,calc(.1*var(--u))) solid color-mix(in srgb,var(--accent) 55%,transparent);border-radius:calc(.6*var(--u));background:color-mix(in srgb,var(--panel) 88%,var(--accent));transition:background .12s,transform .08s}.sp-button{padding:calc(.45*var(--u)) calc(1.2*var(--u));min-height:calc(2.4*var(--u));font-weight:600}.phone .sp-button,.phone .sp-menu select{min-height:40px}
.sp-button:focus,.sp-card:focus{background:var(--accent);color:var(--back);outline:none}.sp-card:focus{box-shadow:0 0 0 calc(.15*var(--u)) var(--accent)}.sp-button:active,.sp-card:active{transform:scale(.97)}
.sp-bar{position:relative;overflow:hidden;width:calc(12*var(--u));height:calc(1.2*var(--u));border-radius:calc(.4*var(--u));background:#0009;border:max(1px,calc(.08*var(--u))) solid #ffffff40;--c:var(--accent)}.sp-bar i{position:absolute;inset:0;background:var(--c);transform-origin:0 50%;transition:transform .15s}.sp-bar span{position:absolute;inset:0;display:grid;place-items:center;font-size:.8em;font-weight:700;line-height:1;text-shadow:0 1px 2px #000}
.sp-image img{display:block;width:100%;height:100%;object-fit:contain}.sp-image.none{border:1px dashed currentColor;opacity:.6}.sp-list>div{display:flex;justify-content:space-between;gap:calc(1.2*var(--u))}
.sp-slider,.sp-check,.sp-choice{display:flex;align-items:center;gap:calc(.8*var(--u))}.sp-slider span,.sp-choice span{flex:1 1 auto}.sp-slider input{flex:0 1 55%;min-width:0;accent-color:var(--accent);height:calc(1.8*var(--u))}.sp-check input{width:calc(1.4*var(--u));height:calc(1.4*var(--u));accent-color:var(--accent);margin:0}.sp-choice select{font:inherit;color:inherit;background:var(--back);border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);border-radius:calc(.4*var(--u));padding:calc(.3*var(--u))}
`;
