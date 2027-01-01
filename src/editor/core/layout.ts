/** Anordnung der Fenster als reine Daten: Teilungen, Reiter und schwebende Fenster. Alle Funktionen geben eine neue, aufgeräumte Anordnung zurück. */
export type Home = 'left' | 'right' | 'bottom' | 'center' | 'float';
export interface Tabs { type: 'tabs'; tabs: string[]; active: string; /** Seite, an der neue Fenster mit derselben Heimat landen */ home?: Home }
export interface Split { type: 'split'; dir: 'row' | 'col'; /** Anteile, Summe 1 */ sizes: number[]; kids: Dockable[]; /** Höhe des unteren Fensters, ehe eine Zeitleiste sie wachsen ließ */ before?: number; /** Der Benutzer hat die Grenze selbst gezogen: nicht mehr anfassen */ held?: boolean }
export type Dockable = Tabs | Split;
export interface Float { x: number; y: number; w: number; h: number; tabs: Tabs }
export interface Layout { root: Dockable; floats: Float[] }
export type Side = 'center' | 'left' | 'right' | 'top' | 'bottom';

export const tabs = (list: string[], home?: Home, active = list[0] ?? ''): Tabs => ({ type: 'tabs', tabs: list, active, ...(home ? { home } : {}) });
export const split = (dir: 'row' | 'col', sizes: number[], ...kids: Dockable[]): Split => ({ type: 'split', dir, sizes, kids });
export function groups(l: Layout): Tabs[] { const out: Tabs[] = [], walk = (n: Dockable) => { if (n.type === 'tabs') out.push(n); else n.kids.forEach(walk); }; walk(l.root); for (const f of l.floats) out.push(f.tabs); return out; }
export const groupOf = (l: Layout, id: string) => groups(l).find((g) => g.tabs.includes(id)) ?? null;
export const isOpen = (l: Layout, id: string) => !!groupOf(l, id);

/** Leere Gruppen weg, Teilungen mit einem Kind auflösen, gleichgerichtete verschachtelte zusammenlegen, Anteile auf 1 bringen. */
export function tidy(l: Layout): Layout {
  const walk = (n: Dockable): Dockable | null => {
    if (n.type === 'tabs') return n.tabs.length ? { ...n, active: n.tabs.includes(n.active) ? n.active : n.tabs[0]! } : null;
    const kids: Dockable[] = [], sizes: number[] = []; n.kids.forEach((k, i) => { const r = walk(k), s = n.sizes[i] || 1 / n.kids.length; if (!r) return; if (r.type === 'split' && r.dir === n.dir) r.kids.forEach((x, j) => { kids.push(x); sizes.push(s * r.sizes[j]!); }); else { kids.push(r); sizes.push(s); } });
    if (!kids.length) return null; if (kids.length === 1) return kids[0]!; const sum = sizes.reduce((a, b) => a + b, 0); return { ...n, kids, sizes: Math.abs(sum - 1) < 1e-9 ? sizes : sizes.map((s) => s / sum) }; /* schon ganz: sonst wandern die letzten Stellen bei jedem Umbau */
  };
  return { root: walk(l.root) ?? tabs([], 'center'), floats: l.floats.map((f) => ({ ...f, tabs: walk(f.tabs) as Tabs })).filter((f) => f.tabs) };
}
export function without(l: Layout, id: string): Layout { const c = structuredClone(l); for (const g of groups(c)) { const i = g.tabs.indexOf(id); if (i >= 0) { g.tabs.splice(i, 1); if (g.active === id) g.active = g.tabs[Math.min(i, g.tabs.length - 1)] ?? ''; } } return c; }
/** Legt ein Fenster neben oder in die Gruppe, in der `near` steckt. */
export function place(l: Layout, id: string, near: string, side: Side, at?: number): Layout {
  if (near === id && groupOf(l, id)!.tabs.length === 1) return l;
  const c = without(l, id), g = groups(c).find((x) => x.tabs.includes(near)) ?? groups(c).find((x) => x === groups(c)[groups(l).indexOf(groupOf(l, near)!)]); if (!g) return l;
  if (side === 'center') { g.tabs.splice(at ?? g.tabs.length, 0, id); g.active = id; return tidy(c); }
  if (c.floats.some((f) => f.tabs === g)) return place(l, id, near, 'center'); // schwebende Fenster haben nur Reiter
  const dir = side === 'left' || side === 'right' ? 'row' : 'col', first = side === 'left' || side === 'top', copy: Tabs = { ...g }, fresh = tabs([id]), box = g as unknown as Record<string, unknown>; for (const k of Object.keys(box)) delete box[k]; Object.assign(box, split(dir, first ? [0.35, 0.65] : [0.65, 0.35], ...(first ? [fresh, copy] : [copy, fresh]))); return tidy(c);
}
/** Legt ein Fenster an den Rand des ganzen Editors. */
export function placeAtEdge(l: Layout, id: string, home: Home): Layout {
  const c = tidy(without(l, id)), mate = groups(c).find((g) => g.home === home); if (mate) { mate.tabs.push(id); mate.active = id; return c; }
  if (home === 'float') { const n = c.floats.length; c.floats.push({ x: 120 + n * 28, y: 90 + n * 28, w: 420, h: 360, tabs: tabs([id]) }); return c; }
  const fresh = tabs([id], home), root = c.root; if (home === 'center') { const g = groups(c)[0]; if (g) { g.tabs.push(id); g.active = id; } else c.root = fresh; return c; }
  c.root = home === 'bottom' ? split('col', [0.7, 0.3], root, fresh) : home === 'left' ? split('row', [0.2, 0.8], fresh, root) : split('row', [0.78, 0.22], root, fresh); return tidy(c);
}
export function float(l: Layout, id: string, x: number, y: number, w = 460, h = 380): Layout { const c = without(l, id); c.floats.push({ x, y, w, h, tabs: tabs([id]) }); return tidy(c); }
/** Gibt dem untersten Fenster mehr Höhe, solange darin eine Zeitleiste vorn liegt, und nimmt sie danach zurück. `share` ist ihr Anteil. */
export function stretch(l: Layout, tall: (id: string) => boolean, share: number): Layout {
  const c = structuredClone(l), needs = (n: Dockable): boolean => (n.type === 'tabs' ? tall(n.active) : n.dir === 'row' && n.kids.some(needs)), walk = (n: Dockable): void => {
    if (n.type === 'tabs') return; n.kids.forEach(walk); if (n.dir !== 'col' || n.held || n.kids.length < 2) return; const last = n.kids.length - 1, was = n.sizes[last]!, to = needs(n.kids[last]!) ? Math.max(was, share) : n.before ?? was; if (Math.abs(to - was) < 0.001) return;
    if (to > was) n.before ??= was; else delete n.before; const rest = (1 - to) / (1 - was); n.sizes = n.sizes.map((s, i) => (i === last ? to : s * rest));
  }; walk(c.root); return c;
}
/** Rückt schwebende Fenster ganz ins Bild: Sonst käme man an die Ecke zum Ziehen oder an den Reiter nicht heran. */
export function inside(l: Layout, width: number, height: number): Layout { for (const f of l.floats) { f.w = Math.max(220, Math.min(f.w, width - 16)); f.h = Math.max(140, Math.min(f.h, height - 72)); f.x = Math.max(8, Math.min(f.x, width - f.w - 8)); f.y = Math.max(36, Math.min(f.y, height - f.h - 32)); } return l; }
export function activate(l: Layout, id: string): Layout { const c = structuredClone(l), g = groupOf(c, id); if (g) g.active = id; const i = c.floats.findIndex((f) => f.tabs === g); if (i >= 0) c.floats.push(...c.floats.splice(i, 1)); return c; }
/** Prüft eine gespeicherte Anordnung; Fenster, die es nicht mehr gibt, fallen heraus, doppelte ebenso. */
export function sound(raw: unknown, known: (id: string) => boolean): Layout | null {
  const seen = new Set<string>(), num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const walk = (n: unknown, depth = 0): Dockable | null => {
    const o = n as Record<string, unknown> | null; if (!o || typeof o !== 'object' || depth > 12) return null; if (o.type === 'tabs' && Array.isArray(o.tabs)) { const t = o.tabs.filter((x): x is string => typeof x === 'string' && known(x) && !seen.has(x) && !!seen.add(x)); return tabs(t, o.home as Home | undefined, typeof o.active === 'string' ? o.active : t[0]); }
    if (o.type !== 'split' || !Array.isArray(o.kids)) return null; const sizes = Array.isArray(o.sizes) ? o.sizes : [], kids: Dockable[] = [], s: number[] = []; o.kids.forEach((k, i) => { const r = walk(k, depth + 1); if (r) { kids.push(r); s.push(Math.max(0.02, num(sizes[i], 0.5))); } }); return kids.length ? { ...split(o.dir === 'col' ? 'col' : 'row', s, ...kids), ...(o.held === true ? { held: true } : {}), ...(typeof o.before === 'number' && o.before > 0 && o.before < 1 ? { before: o.before } : {}) } : null;
  };
  const o = raw as Partial<Layout> | null; const root = walk(o?.root); if (!root) return null;
  const floats = (Array.isArray(o?.floats) ? o.floats : []).flatMap((f) => { const t = walk(f?.tabs); return t?.type === 'tabs' ? [{ x: num(f.x, 80), y: num(f.y, 80), w: Math.max(220, num(f.w, 420)), h: Math.max(140, num(f.h, 320)), tabs: t }] : []; }); return tidy({ root, floats });
}
