import './graph.css';
import type { Control } from './controls';
import { clear, drag, h, iconButton } from './dom';
import { icon } from './icons';
import { isKey } from '../core/keys';
import { prefs } from '../core/prefs';
import { Wheel, slide } from '../core/wheel';

/**
 * Knotenfläche: Bausteine mit Anschlüssen, Leitungen, Rahmen. Sie zeigt nur und meldet Absichten; den Inhalt hält der Aufrufer und reicht ihn mit `set` herein.
 * Bedienung: Rad = Zoom zur Maus, rechte oder mittlere Taste ziehen = verschieben, linke Taste ins Leere = Auswahlrahmen, von Anschluss zu Anschluss ziehen = verbinden.
 */
export interface GraphPort { id: string; label: string; /** Art, entscheidet mit `fits` über erlaubte Verbindungen */ type: string; color: string; flow?: boolean; hint?: string; /** Bedienfeld, solange keine Leitung anliegt */ control?(): Control | null }
export interface GraphNode { id: string; x: number; y: number; title: string; color: string; icon?: string; hint?: string; in: GraphPort[]; out: GraphPort[]; note?: string; error?: string; warn?: string; /** Knopf unter der Meldung, der sie behebt */ fix?: { label: string; run(): void }; /** Der Baustein als Satz, steht klein unter dem Titel */ say?: string; /** ausgegraut, etwa geerbt oder stumm */ faint?: boolean; /** Haltepunkt */ stop?: boolean; /** Werte der Fehlersuche */ values?: string; /** Ändert er sich nicht, bleibt das Element stehen und behält Eingaben */ sig: string }
export interface GraphWire { a: string; ap: string; b: string; bp: string }
export interface GraphFrame { id: string; title: string; x: number; y: number; w: number; h: number; tone: string }
export interface GraphModel { nodes: GraphNode[]; wires: GraphWire[]; frames: GraphFrame[] }
/** Angefangene Leitung: dieser Anschluss sucht ein Gegenstück */ export interface Loose { node: string; port: string; side: 'in' | 'out'; type: string }
export interface Moved { id: string; x: number; y: number }
export interface GraphOptions {
  fits(from: string, to: string): boolean;
  /** Ein Eingang, der kein Ablauf ist, hat höchstens eine Leitung; die alte ersetzt der Aufrufer. `drop` = zugleich gelöste Leitung */ connect(w: GraphWire, drop: GraphWire | null): void; disconnect(l: GraphWire[]): void;
  move(nodes: Moved[], frames: Moved[]): void; resizeFrame?(id: string, w: number, h: number): void; renameFrame?(id: string): void;
  select?(ids: readonly string[]): void; open?(id: string): void; /** Fragezeichen am Baustein */ help?(id: string): void; /** Zeiger über einer Leitung; `null` = wieder fort. Der Text erscheint am Zeiger. */ wireText?(w: GraphWire): string; /** Zeiger über einem Anschluss */ portText?(node: string, side: 'in' | 'out', port: string): string;
  /** Neuer Baustein an dieser Stelle; mit `loose` soll er gleich verbunden werden */ ask(client: { x: number; y: number }, at: { x: number; y: number }, loose: Loose | null): void;
  menu?(client: { x: number; y: number }, at: { x: number; y: number }, on: { node?: string; frame?: string; wire?: GraphWire }): void;
  /** Tasten auf der Fläche; `true` = verbraucht */ key?(k: 'delete' | 'copy' | 'cut' | 'paste' | 'duplicate' | 'all' | 'frame' | 'stop', at: { x: number; y: number }): boolean;
}
export interface Graph {
  el: HTMLElement; set(m: GraphModel): void; /** Bedienfelder neu einlesen */ refresh(): void; readonly selected: readonly string[]; readonly wires: readonly GraphWire[]; /** `show`: mitten ins Bild rücken; `need`: nur so weit schieben, bis es zu sehen ist */ pick(ids: readonly string[], show?: boolean | 'need'): void;
  /** Rückt alles ins Bild. Mit `least` bleibt es mindestens so groß; passt es dann nicht, steht der Anfang links oben. */ fit(ids?: readonly string[], least?: number): void; /** Mitte der Ansicht in Flächenmaßen */ center(): { x: number; y: number }; /** Letzte Stelle der Maus */ cursor(): { x: number; y: number }; /** Leitung und Ziel leuchten kurz auf */ pulse(w: GraphWire): void; /** Baustein, an dem die Fehlersuche steht */ stopAt(id: string | null): void; readonly view: { x: number; y: number; zoom: number }; setView(v: { x: number; y: number; zoom: number }): void;
}
export const TONES: Record<string, string> = { gold: '#d9b36a', blue: '#6d9be8', green: '#7fb98a', red: '#e0705f', violet: '#b48ae0', grey: '#9a94a4' };
const GRID = 10, MIN = 0.2, MAX = 2, snap = (v: number) => Math.round(v / GRID) * GRID, SVG = 'http://www.w3.org/2000/svg', keyOf = (w: GraphWire) => `${w.a}.${w.ap}>${w.b}.${w.bp}`;

interface Live { node: GraphNode; el: HTMLElement; controls: Control[]; /** Lage der Anschlüsse im Baustein */ at: Map<string, [number, number]>; key: string }

export function graph(o: GraphOptions): Graph {
  const svg = document.createElementNS(SVG, 'svg'); svg.setAttribute('class', 'gr-wires'); const frames = h('div'), nodes = h('div'), pane = h('div.gr-pane', frames, svg, nodes), map = h<HTMLCanvasElement>('canvas.gr-map', { width: '300', height: '196', title: 'Übersicht: klicken, um dorthin zu springen' }), zoomText = h('output');
  const el = h('div.gr', { tabindex: '0', 'data-own-keys': 'Delete Backspace Escape Ctrl+A Ctrl+C Ctrl+X Ctrl+V Ctrl+D Ctrl+G F F9', 'aria-label': 'Knotenfläche' }, pane, map, h('div.gr-tools', iconButton('minus', 'Verkleinern', () => zoomTo(view.zoom / 1.25)), zoomText, iconButton('plus', 'Vergrößern', () => zoomTo(view.zoom * 1.25)), iconButton('maximize', 'Alles zeigen (F)', () => fit())));
  const view = { x: 40, y: 40, zoom: 1 }, live = new Map<string, Live>(), lines = new Map<string, { wire: GraphWire; g: SVGGElement; until: number }>(); let model: GraphModel = { nodes: [], wires: [], frames: [] }, chosen = new Set<string>(), chosenWires = new Set<string>(), mouse = { x: 200, y: 150 }, stopped: string | null = null, laid = false;

  // ---- Ansicht
  const toPane = (cx: number, cy: number) => { const r = el.getBoundingClientRect(); return { x: (cx - r.left - view.x) / view.zoom, y: (cy - r.top - view.y) / view.zoom }; };
  const place = () => { pane.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.zoom})`; const g = 20 * view.zoom * (view.zoom < 0.5 ? 5 : 1); el.style.backgroundSize = `${g}px ${g}px`; el.style.backgroundPosition = `${view.x}px ${view.y}px`; zoomText.textContent = `${Math.round(view.zoom * 100)} %`; drawMap(); };
  const zoomTo = (z: number, cx?: number, cy?: number) => { const r = el.getBoundingClientRect(), x = cx === undefined ? r.width / 2 : cx - r.left, y = cy === undefined ? r.height / 2 : cy - r.top, to = Math.min(MAX, Math.max(MIN, z)), k = to / view.zoom; view.x = x - (x - view.x) * k; view.y = y - (y - view.y) * k; view.zoom = to; place(); };
  const size = (id: string) => { const l = live.get(id); return { w: l?.el.offsetWidth || 180, h: l?.el.offsetHeight || 90 }; };
  const bounds = (ids?: readonly string[]) => { const l = [...model.nodes.filter((n) => !ids || ids.includes(n.id)).map((n) => ({ x: n.x, y: n.y, ...size(n.id) })), ...model.frames.filter((f) => !ids || ids.includes(f.id))]; if (!l.length) return null; const x = Math.min(...l.map((b) => b.x)), y = Math.min(...l.map((b) => b.y)); return { x, y, w: Math.max(...l.map((b) => b.x + b.w)) - x, h: Math.max(...l.map((b) => b.y + b.h)) - y }; };
  const fit = (ids?: readonly string[], least = MIN) => { const b = bounds(ids), W = el.clientWidth, H = el.clientHeight; if (!b || !W) return; view.zoom = Math.min(1.1, Math.max(least, Math.min((W - 50) / b.w, (H - 50) / b.h))); const w = b.w * view.zoom, hh = b.h * view.zoom; view.x = (w > W - 30 ? 25 : (W - w) / 2) - b.x * view.zoom; view.y = (hh > H - 30 ? 15 : (H - hh) / 2) - b.y * view.zoom; if (least > MIN) waits = false; place(); };
  /** Übersicht: Bausteine als Rechtecke, der gezeigte Ausschnitt als Rahmen */
  let mapScale = { x: 0, y: 0, k: 1 };
  const drawMap = () => {
    const c = map.getContext('2d'), b = bounds(); if (!c || el.clientWidth < 520) return; c.clearRect(0, 0, 300, 196); if (!b) return; const v = { x: -view.x / view.zoom, y: -view.y / view.zoom, w: el.clientWidth / view.zoom, h: el.clientHeight / view.zoom };
    /* Ist alles zu sehen, hilft die Übersicht nicht und verdeckt nur Bausteine. */ map.hidden = b.x >= v.x && b.y >= v.y && b.x + b.w <= v.x + v.w && b.y + b.h <= v.y + v.h; if (map.hidden) return;
    const x = Math.min(b.x, v.x), y = Math.min(b.y, v.y), w = Math.max(b.x + b.w, v.x + v.w) - x, hh = Math.max(b.y + b.h, v.y + v.h) - y, k = Math.min(288 / w, 184 / hh); mapScale = { x: x - (300 / k - w) / 2, y: y - (196 / k - hh) / 2, k }; const r = (a: { x: number; y: number; w: number; h: number }) => [(a.x - mapScale.x) * k, (a.y - mapScale.y) * k, a.w * k, a.h * k] as const;
    for (const f of model.frames) { c.fillStyle = `${TONES[f.tone] ?? TONES.gold}33`; c.fillRect(...r(f)); } for (const n of model.nodes) { c.fillStyle = chosen.has(n.id) ? '#f2c766' : n.color; c.fillRect(...r({ x: n.x, y: n.y, ...size(n.id) })); } c.strokeStyle = '#e6e1d6'; c.lineWidth = 2; c.strokeRect(...r(v));
  };
  map.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const go = (m: PointerEvent) => { const r = map.getBoundingClientRect(), x = ((m.clientX - r.left) * 2) / mapScale.k + mapScale.x, y = ((m.clientY - r.top) * 2) / mapScale.k + mapScale.y; view.x = el.clientWidth / 2 - x * view.zoom; view.y = el.clientHeight / 2 - y * view.zoom; place(); }; go(e); drag(e, (_x, _y, m) => go(m)); });

  /** Wert am Zeiger */
  let bubble: HTMLElement | null = null; const tip = (text: string, e?: { clientX: number; clientY: number }) => { if (!text || !e) { bubble?.remove(); bubble = null; return; } if (!bubble) el.append((bubble = h('div.gr-tip'))); if (bubble.textContent !== text) bubble.textContent = text; const r = el.getBoundingClientRect(); bubble.style.left = `${Math.min(e.clientX - r.left + 14, r.width - bubble.offsetWidth - 6)}px`; bubble.style.top = `${Math.max(4, e.clientY - r.top - 34)}px`; };

  // ---- Leitungen
  const spot = (id: string, side: 'in' | 'out', port: string): [number, number] | null => { const l = live.get(id), p = l?.at.get(`${side}.${port}`); return l && p ? [l.node.x + p[0], l.node.y + p[1]] : null; };
  const curve = (a: readonly [number, number], b: readonly [number, number]) => { const d = Math.max(36, Math.min(160, Math.abs(b[0] - a[0]) * 0.5 + (b[0] < a[0] ? 60 : 0))); return `M${a[0]} ${a[1]}C${a[0] + d} ${a[1]} ${b[0] - d} ${b[1]} ${b[0]} ${b[1]}`; };
  /** Leitung zurück zu einem Kasten weiter links: unter allen Kästen dazwischen entlang, sonst verschwände sie hinter ihnen */
  const loop = (a: readonly [number, number], b: readonly [number, number], from: string, to: string) => {
    const box = (id: string) => { const n = live.get(id)!.node; return { x: n.x, y: n.y, ...size(id) }; }, ends = [box(from), box(to)]; let low = Math.max(...ends.map((q) => q.y + q.h));
    const between = model.nodes.map((n) => box(n.id)).filter((q) => q.x < a[0] + 30 && q.x + q.w > b[0] - 30).sort((p, q) => p.y - q.y); for (const q of between) if (q.y < low + 34 && q.y + q.h > low) low = q.y + q.h;
    const y = low + 26, r = 24, [ax, ay] = a, [bx, by] = b, right = ax + r, left = bx - r; return `M${ax} ${ay}Q${right} ${ay} ${right} ${ay + r}L${right} ${y - r}Q${right} ${y} ${ax} ${y}L${bx} ${y}Q${left} ${y} ${left} ${y - r}L${left} ${by + r}Q${left} ${by} ${bx} ${by}`;
  };
  const portOf = (id: string, side: 'in' | 'out', port: string) => live.get(id)?.node[side].find((p) => p.id === port);
  const drawWires = () => {
    const keep = new Set<string>(); for (const w of model.wires) {
      const k = keyOf(w), a = spot(w.a, 'out', w.ap), b = spot(w.b, 'in', w.bp), p = portOf(w.a, 'out', w.ap); if (!a || !b || !p) continue; keep.add(k); let l = lines.get(k);
      if (!l) { const g = document.createElementNS(SVG, 'g'), line = document.createElementNS(SVG, 'path'), hit = document.createElementNS(SVG, 'path'); line.setAttribute('class', 'line'); hit.setAttribute('class', 'hit'); g.append(line, hit); svg.append(g); l = { wire: w, g, until: 0 }; const own = l; lines.set(k, l); hit.addEventListener('pointerdown', (e) => { if (e.button) return; e.stopPropagation(); el.focus({ preventScroll: true }); if (e.altKey) { o.disconnect([own.wire]); return; } if (!e.shiftKey) { chosen.clear(); chosenWires.clear(); } chosenWires.add(k); mark(); }); hit.addEventListener('pointermove', (e) => tip(o.wireText?.(own.wire) ?? '', e)); hit.addEventListener('pointerleave', () => tip('')); hit.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); o.menu?.({ x: e.clientX, y: e.clientY }, toPane(e.clientX, e.clientY), { wire: own.wire }); }); }
      l.wire = w; const d = b[0] < a[0] ? loop(a, b, w.a, w.b) : curve(a, b); for (const x of l.g.children) x.setAttribute('d', d); (l.g.children[0] as SVGPathElement).style.stroke = p.color; l.g.setAttribute('class', `${p.flow ? 'flow' : ''}${chosenWires.has(k) ? ' on' : ''}${l.until > performance.now() ? ' live' : ''}`);
    }
    for (const [k, l] of lines) if (!keep.has(k)) { l.g.remove(); lines.delete(k); chosenWires.delete(k); }
  };
  /** Schiebt die Ansicht, solange der Zeiger beim Ziehen am Rand oder darüber hinaus steht; so ist auch auf einer kleinen Fläche jedes Ziel zu erreichen. */
  const edges = (moved: (m: PointerEvent) => void) => {
    let last: PointerEvent | null = null, frame = 0; const run = () => { frame = 0; if (!last) return; const r = el.getBoundingClientRect(), way = (v: number, lo: number, hi: number) => (v < lo + 18 ? Math.min(14, (lo + 18 - v) * 0.5) : v > hi - 18 ? -Math.min(14, (v - hi + 18) * 0.5) : 0), x = way(last.clientX, r.left, r.right), y = way(last.clientY, r.top, r.bottom); if (!x && !y) return; view.x += x; view.y += y; place(); moved(last); frame = requestAnimationFrame(run); };
    return { at(m: PointerEvent) { last = m; if (!frame) frame = requestAnimationFrame(run); }, end() { last = null; cancelAnimationFrame(frame); } };
  };
  /** Zieht von einem Anschluss eine Leitung. Liegt an einem Werteingang schon eine, wird sie dort abgenommen. */
  const link = (e: PointerEvent, id: string, side: 'in' | 'out', port: string) => {
    e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); let from: Loose = { node: id, port, side, type: portOf(id, side, port)!.type }, taken: GraphWire | null = null; if (side === 'in') { const w = [...model.wires].reverse().find((x) => x.b === id && x.bp === port); if (w) { taken = w; from = { node: w.a, port: w.ap, side: 'out', type: portOf(w.a, 'out', w.ap)!.type }; } }
    const temp = document.createElementNS(SVG, 'path'), color = portOf(from.node, from.side, from.port)!.color; temp.setAttribute('class', 'temp'); temp.style.stroke = color; svg.append(temp); if (taken) lines.get(keyOf(taken))!.g.style.display = 'none'; el.classList.add('linking'); const want = from.side === 'out' ? 'in' : 'out', targets: { id: string; port: string; el: HTMLElement; x: number; y: number }[] = [];
    for (const l of live.values()) for (const p of l.node[want]) { if (l.node.id === from.node) continue; const ok = want === 'in' ? o.fits(from.type, p.type) : o.fits(p.type, from.type); const row = l.el.querySelector<HTMLElement>(`[data-port="${want}.${p.id}"]`)!; if (ok) { row.classList.add('can'); const s = spot(l.node.id, want, p.id)!; targets.push({ id: l.node.id, port: p.id, el: row, x: s[0], y: s[1] }); } }
    const base = spot(from.node, from.side, from.port)!; let aim: (typeof targets)[number] | null = null, moved = false; const draw = (x: number, y: number) => { const end: [number, number] = aim ? [aim.x, aim.y] : [x, y]; temp.setAttribute('d', from.side === 'out' ? curve(base, end) : curve(end, base)); };
    const follow = (m: PointerEvent) => { const p = toPane(m.clientX, m.clientY); aim?.el.classList.remove('aim'); aim = null; let best = 26 / Math.min(1, view.zoom); const under = (document.elementFromPoint(m.clientX, m.clientY) as HTMLElement | null)?.closest<HTMLElement>('.gr-port.can'); for (const t of targets) { const d = t.el === under ? 0 : Math.hypot(t.x - p.x, t.y - p.y); if (d < best) { best = d; aim = t; } } aim?.el.classList.add('aim'); draw(p.x, p.y); }, edge = edges(follow);
    drag(e, (dx, dy, m) => { if (Math.hypot(dx, dy) > 4) moved = true; follow(m); if (moved) edge.at(m); }, (canceled, m) => {
      edge.end(); temp.remove(); el.classList.remove('linking'); for (const t of targets) t.el.classList.remove('can', 'aim'); if (taken) { const l = lines.get(keyOf(taken)); if (l) l.g.style.display = ''; } if (canceled || !m || !moved) return;
      if (aim) { const w: GraphWire = from.side === 'out' ? { a: from.node, ap: from.port, b: aim.id, bp: aim.port } : { a: aim.id, ap: aim.port, b: from.node, bp: from.port }; if (taken && keyOf(taken) === keyOf(w)) return; o.connect(w, taken); return; }
      if (taken) { o.disconnect([taken]); return; } /* Knapp neben der Fläche losgelassen meint noch die Fläche */ const r = el.getBoundingClientRect(), x = Math.min(r.right - 40, Math.max(r.left + 10, m.clientX)), y = Math.min(r.bottom - 30, Math.max(r.top + 10, m.clientY)); if (Math.hypot(Math.max(r.left - m.clientX, 0, m.clientX - r.right), Math.max(r.top - m.clientY, 0, m.clientY - r.bottom)) < 90) o.ask({ x: m.clientX, y: m.clientY }, toPane(x, y), from);
    });
  };

  // ---- Bausteine
  const build = (n: GraphNode): Live => {
    const controls: Control[] = [], fed = new Set(model.wires.filter((w) => w.b === n.id).map((w) => w.bp)), used = new Set(model.wires.filter((w) => w.a === n.id).map((w) => w.ap));
    const row = (p: GraphPort, side: 'in' | 'out') => { const full = side === 'in' ? fed.has(p.id) : used.has(p.id), c = side === 'in' && !p.flow && !full ? p.control?.() ?? null : null; if (c) controls.push(c); const dot = h('i.gr-dot', { class: `${p.flow ? 'flow' : ''} ${full ? 'full' : ''}`, style: `--p:${p.color}`, title: p.flow ? 'Ablauf: zum nächsten Baustein ziehen' : `${p.hint ?? p.label}: ziehen, um zu verbinden`, onpointerdown: (e: PointerEvent) => { if (!e.button) link(e, n.id, side, p.id); } }); return h('div.gr-port', { 'data-port': `${side}.${p.id}`, title: p.hint, ...(p.flow || !o.portText ? {} : { onpointermove: (e: PointerEvent) => { if (!e.buttons) tip(o.portText!(n.id, side, p.id), e); }, onpointerleave: () => tip('') }) }, dot, p.label ? h('label', p.label) : null, c ? h('span.gr-ctl', c.el) : null); };
    const box = h('div.gr-node', { 'data-node': n.id, class: `${n.error ? 'bad' : ''}${n.faint ? ' faint' : ''}`, style: `--c:${n.color}` }, h('div.gr-head', { title: n.hint }, n.icon ? icon(n.icon) : null, h('span', n.title), n.stop ? h('i.gr-stop', { title: 'Haltepunkt (F9)' }) : null, o.help ? h('button.gr-help', { type: 'button', title: 'Was macht dieser Baustein?', 'aria-label': `Hilfe zu ${n.title}`, onclick: () => o.help!(n.id) }, '?') : null), n.say ? h('div.gr-say', n.say) : null, h('div.gr-body', h('div.gr-side.in', ...n.in.map((p) => row(p, 'in'))), h('div.gr-side.out', ...n.out.map((p) => row(p, 'out')))), n.error || n.warn ? h('div.gr-msg', { class: n.error ? '' : 'warn' }, n.error ?? n.warn, n.fix ? h('button.ed-btn.gr-fix', { type: 'button', onclick: () => n.fix!.run() }, n.fix.label) : null) : null, n.values ? h('div.gr-vals', n.values) : null, n.note ? h('div.gr-note', n.note) : null);
    box.addEventListener('pointerdown', (e) => { if (e.button) return; e.stopPropagation(); if ((e.target as Element).closest('input, select, textarea, button, .ed-ref')) { if (!chosen.has(n.id)) pick([n.id]); return; } e.preventDefault(); el.focus({ preventScroll: true }); if (e.shiftKey || e.ctrlKey || e.metaKey) { const l = new Set(chosen); if (!l.delete(n.id)) l.add(n.id); pick([...l]); if (!chosen.has(n.id)) return; } else if (!chosen.has(n.id)) pick([n.id]); carry(e); });
    box.addEventListener('dblclick', (e) => { if (!(e.target as Element).closest('input, select, textarea')) o.open?.(n.id); }); return { node: n, el: box, controls, at: new Map(), key: '' };
  };
  const measure = (l: Live) => { l.at.clear(); for (const p of l.el.querySelectorAll<HTMLElement>('.gr-port')) { let y = p.offsetHeight / 2, x = 0; for (let q: HTMLElement | null = p; q && q !== l.el; q = q.offsetParent as HTMLElement | null) { y += q.offsetTop; x += q.offsetLeft; } l.at.set(p.dataset.port!, [p.dataset.port!.startsWith('in.') ? 0 : l.el.offsetWidth, y]); } };
  /** Verschiebt die Auswahl; ein Rahmen nimmt mit, was in ihm liegt. */
  const carry = (e: PointerEvent) => {
    const held = new Set(chosen); for (const f of model.frames) if (chosen.has(f.id)) { for (const n of model.nodes) { const s = size(n.id); if (n.x >= f.x && n.y >= f.y && n.x + s.w <= f.x + f.w + 6 && n.y + s.h <= f.y + f.h + 6) held.add(n.id); } }
    const ns = model.nodes.filter((n) => held.has(n.id)).map((n) => ({ n, x: n.x, y: n.y })), fs = model.frames.filter((f) => held.has(f.id)).map((f) => ({ f, x: f.x, y: f.y })); let moved = false;
    drag(e, (dx, dy) => { if (!moved && Math.hypot(dx, dy) < 3) return; moved = true; for (const { n, x, y } of ns) { n.x = snap(x + dx / view.zoom); n.y = snap(y + dy / view.zoom); const l = live.get(n.id)!; l.el.style.left = `${n.x}px`; l.el.style.top = `${n.y}px`; } for (const { f, x, y } of fs) { f.x = snap(x + dx / view.zoom); f.y = snap(y + dy / view.zoom); } if (fs.length) drawFrames(); drawWires(); }, (canceled) => { if (!moved) return; if (canceled) { for (const { n, x, y } of ns) { n.x = x; n.y = y; } for (const { f, x, y } of fs) { f.x = x; f.y = y; } layout(); return; } o.move(ns.filter(({ n, x, y }) => n.x !== x || n.y !== y).map(({ n }) => ({ id: n.id, x: n.x, y: n.y })), fs.filter(({ f, x, y }) => f.x !== x || f.y !== y).map(({ f }) => ({ id: f.id, x: f.x, y: f.y }))); drawMap(); });
  };
  const drawFrames = () => clear(frames, ...model.frames.map((f) => { const box = h('div.gr-frame', { 'data-frame': f.id, class: chosen.has(f.id) ? 'on' : '', style: `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px;--c:${TONES[f.tone] ?? TONES.gold}` }, h('b', { title: 'Ziehen verschiebt den Rahmen samt Inhalt, Doppelklick benennt ihn um', onpointerdown: (e: PointerEvent) => { if (e.button) return; e.stopPropagation(); e.preventDefault(); el.focus({ preventScroll: true }); if (!chosen.has(f.id)) pick([f.id]); carry(e); }, ondblclick: () => o.renameFrame?.(f.id) }, f.title), h('i', { title: 'Größe ändern', onpointerdown: (e: PointerEvent) => { if (e.button) return; e.stopPropagation(); e.preventDefault(); const w = f.w, hh = f.h; drag(e, (dx, dy) => { f.w = Math.max(80, snap(w + dx / view.zoom)); f.h = Math.max(40, snap(hh + dy / view.zoom)); box.style.width = `${f.w}px`; box.style.height = `${f.h}px`; }, (canceled) => { if (canceled) { f.w = w; f.h = hh; drawFrames(); } else o.resizeFrame?.(f.id, f.w, f.h); }); } })); return box; }));

  const mark = () => { for (const l of live.values()) { l.el.classList.toggle('on', chosen.has(l.node.id)); l.el.classList.toggle('stopped', stopped === l.node.id); l.el.style.zIndex = chosen.has(l.node.id) ? '3' : ''; } for (const f of frames.children) f.classList.toggle('on', chosen.has((f as HTMLElement).dataset.frame!)); drawWires(); drawMap(); };
  const pick = (ids: readonly string[], show: boolean | 'need' = false) => { chosen = new Set(ids); chosenWires.clear(); mark(); o.select?.([...chosen]); if (show && ids.length) { const b = bounds(ids); if (b && show === 'need') { /* nur so weit schieben, bis es ganz zu sehen ist; Links oben geht vor */ const way = (at: number, len: number, room: number, /* rechts bleibt Platz für die nächste Leitung */ rim: number) => (at + len > room - rim ? Math.max(12 - at, room - rim - at - len) : at < 12 ? 12 - at : 0), x = way(b.x * view.zoom + view.x, b.w * view.zoom, el.clientWidth, 90), y = way(b.y * view.zoom + view.y, b.h * view.zoom, el.clientHeight, 12); if (x || y) { view.x += x; view.y += y; place(); } } else if (b) { view.x = el.clientWidth / 2 - (b.x + b.w / 2) * view.zoom; view.y = el.clientHeight / 2 - (b.y + b.h / 2) * view.zoom; place(); } } };
  const layout = () => { for (const l of live.values()) { l.el.style.left = `${l.node.x}px`; l.el.style.top = `${l.node.y}px`; if (!l.at.size || !laid) measure(l); } laid = el.clientWidth > 0; drawFrames(); mark(); };
  const set = (m: GraphModel) => {
    model = m; const keep = new Set(m.nodes.map((n) => n.id));
    for (const [id, l] of live) if (!keep.has(id)) { l.el.remove(); live.delete(id); chosen.delete(id); }
    for (const n of m.nodes) { const links = m.wires.flatMap((w) => [...(w.b === n.id ? [`<${w.bp}`] : []), ...(w.a === n.id ? [`>${w.ap}`] : [])]).sort().join(), key = JSON.stringify([n.sig, n.title, n.say, n.faint, n.fix?.label, n.error, n.warn, n.note, n.stop, n.values, links]), old = live.get(n.id); if (old?.key === key) { old.node = n; for (const c of old.controls) c.refresh(); continue; } const l = build(n); l.key = key; if (old) old.el.replaceWith(l.el); else nodes.append(l.el); live.set(n.id, l); }
    layout();
  };

  // ---- Zeiger und Tasten
  const fingers = new Wheel(); el.addEventListener('wheel', (e) => { if ((e.target as Element).closest('textarea')) return; e.preventDefault(); slide(fingers, e, prefs.now.nav.device, (dx, dy) => { view.x += dx; view.y += dy; waits = false; place(); }, (k) => zoomTo(view.zoom * k, e.clientX, e.clientY)); }, { passive: false });
  el.addEventListener('pointermove', (e) => { mouse = toPane(e.clientX, e.clientY); });
  // Springt der Fokus in ein Feld außerhalb des Ausschnitts, rollt der Browser die Fläche. Das übernimmt die Ansicht, sonst stimmte keine Stelle mehr.
  el.addEventListener('scroll', () => { if (!el.scrollLeft && !el.scrollTop) return; view.x -= el.scrollLeft; view.y -= el.scrollTop; el.scrollLeft = el.scrollTop = 0; place(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('.gr-tools, .gr-map')) return; el.focus({ preventScroll: true });
    if (e.button === 1 || e.button === 2) {
      e.preventDefault(); const x = view.x, y = view.y, t = e.target as HTMLElement; let moved = false; el.classList.add('panning');
      drag(e, (dx, dy) => { if (!moved && Math.hypot(dx, dy) < 4) return; moved = true; view.x = x + dx; view.y = y + dy; place(); }, (canceled) => { el.classList.remove('panning'); if (moved || canceled || e.button === 1 || t.closest('.gr-wires')) return; const node = t.closest<HTMLElement>('.gr-node')?.dataset.node, frame = t.closest<HTMLElement>('.gr-frame')?.dataset.frame; if (node && !chosen.has(node)) pick([node]); if (frame && !chosen.has(frame)) pick([frame]); o.menu?.({ x: e.clientX, y: e.clientY }, toPane(e.clientX, e.clientY), { node, frame }); }); return;
    }
    if (e.button) return; e.preventDefault(); const a = toPane(e.clientX, e.clientY), box = h('div.gr-lasso'), had = e.shiftKey || e.ctrlKey || e.metaKey ? [...chosen] : []; pane.append(box); let moved = false;
    drag(e, (dx, dy, m) => { if (Math.hypot(dx, dy) < 4 && !moved) return; moved = true; const b = toPane(m.clientX, m.clientY), x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), hh = Math.abs(a.y - b.y); Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` }); chosen = new Set([...had, ...model.nodes.filter((n) => { const s = size(n.id); return n.x < x + w && n.x + s.w > x && n.y < y + hh && n.y + s.h > y; }).map((n) => n.id), ...model.frames.filter((f) => f.x > x && f.y > y && f.x + f.w < x + w && f.y + f.h < y + hh).map((f) => f.id)]); mark(); }, () => { box.remove(); pick(moved ? [...chosen] : had); });
  });
  el.addEventListener('dblclick', (e) => { if (e.target === el || (e.target as Element).closest('.gr-pane') === e.target) o.ask({ x: e.clientX, y: e.clientY }, toPane(e.clientX, e.clientY), null); });
  el.addEventListener('keydown', (e) => {
    if ((e.target as Element).closest('input, select, textarea')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), does = (what: Parameters<NonNullable<GraphOptions['key']>>[0]) => o.key?.(what, mouse) ?? false; let used = true;
    if (e.key === 'Delete' || e.key === 'Backspace') { if (chosenWires.size) o.disconnect(model.wires.filter((w) => chosenWires.has(keyOf(w)))); else used = does('delete'); } else if (c && k === 'a') pick([...model.nodes.map((n) => n.id), ...model.frames.map((f) => f.id)]); else if (c && k === 'c') used = does('copy'); else if (c && k === 'x') used = does('cut'); else if (c && k === 'v') used = does('paste'); else if (c && k === 'd') used = does('duplicate'); else if (c && k === 'g') used = does('frame'); else if (isKey(e, 'F9')) used = does('stop'); else if (!c && k === 'f') fit(chosen.size ? [...chosen] : undefined); else if (e.key === 'Escape') pick([]); else if (e.key === 'Tab' && !e.shiftKey) { const r = el.getBoundingClientRect(); o.ask({ x: r.left + mouse.x * view.zoom + view.x, y: r.top + mouse.y * view.zoom + view.y }, mouse, null); } else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
  });
  let waits = true; new ResizeObserver(() => { el.classList.toggle('small', el.clientWidth < 520 || el.clientHeight < 260); if (!el.clientWidth) return; if (!laid) { for (const l of live.values()) l.at.clear(); layout(); } if (waits) { waits = false; if (model.nodes.length) fit(); } place(); }).observe(el); place();
  // Das Nachleuchten erlischt von selbst; geprüft wird nur, solange etwas leuchtet.
  let glowing = 0; const cool = () => { const now = performance.now(); let any = false; for (const l of lines.values()) { const on = l.until > now; any ||= on; l.g.classList.toggle('live', on); } for (const l of live.values()) { const t = Number(l.el.dataset.live ?? 0), on = t > now; any ||= on; l.el.classList.toggle('live', on); } glowing = any ? requestAnimationFrame(cool) : 0; };
  return {
    el, set, pick, fit, view, setView(v) { Object.assign(view, v); waits = false; place(); }, center: () => ({ x: (el.clientWidth / 2 - view.x) / view.zoom, y: (el.clientHeight / 2 - view.y) / view.zoom }), cursor: () => mouse,
    refresh() { for (const l of live.values()) for (const c of l.controls) c.refresh(); }, get selected() { return [...chosen]; }, get wires() { return model.wires.filter((w) => chosenWires.has(keyOf(w))); },
    pulse(w) { const l = lines.get(keyOf(w)), until = performance.now() + 420; if (l) l.until = until; const t = live.get(w.b); if (t) t.el.dataset.live = String(until); if (!glowing) glowing = requestAnimationFrame(cool); },
    stopAt(id) { if (stopped === id) return; stopped = id; mark(); if (id) pick([id], 'need'); },
  };
}
