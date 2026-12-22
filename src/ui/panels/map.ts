/** Kartenfenster: gestochene Landkarte zum Verschieben und Vergrößern, mit Orten, Markierungen, Auftrag und Legende. */
import type { Interactable, MapRoom, RoomType, SimEvent } from '../../contracts/sim';
import { BUILDING_NAME, DIFFICULTY_NAME } from '../../meta/actions';
import { Regions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { clock } from '../core/format';
import { frame, iconBtn } from '../core/widgets';
import { engravedSvg, icon, iconSvg } from '../icons/icon';
import { fogOf } from '../hud/fog';
import { fromView, metres, roomTitle, rumoured, toView } from '../hud/logic';
import { sheetFor, type MapView } from '../hud/mapsheet';

const ROOM: Partial<Record<RoomType, [glyph: string, label: string]>> = {
  start: ['door', 'Ankunft'], combat: ['daggers', 'Kampfplatz'], elite: ['skull', 'Starker Feind'], camp: ['campfire', 'Lager'], treasure: ['chestbox', 'Schatz'], shrine: ['sanctuary', 'Schrein'], merchant: ['market', 'Händler'], event: ['star', 'Begebenheit'], puzzle: ['runefocus', 'Rätsel'], secret: ['eye', 'Verborgenes'], boss: ['crown', 'Herrscher'],
};
/** Einzelne Fundorte auf der Karte; alles andere bliebe Kleinkram. */
const THING: Partial<Record<Interactable['kind'], [glyph: string, label: string]>> = { chest: ['chestbox', 'Truhe'], shrine: ['sanctuary', 'Schrein'],
  cursed_shrine: ['curse', 'Verfluchter Schrein'], merchant: ['market', 'Händler'], lost_soul: ['spirit', 'Verlorene Seele'], blood_altar: ['bleed', 'Blutaltar'], sealed_gate: ['lock', 'Siegel'], campfire: ['campfire', 'Lagerfeuer'],
  lore: ['scroll', 'Aufzeichnung'], resource: ['shards', 'Rohstoff'], npc: ['person', 'Gefährte'], exit_portal: ['portal', 'Heimweg'] };
const TAP = 9, MAX_ZOOM = 15;

interface Pin { el: HTMLElement; u: number; v: number; w: number; rank: number; label: HTMLElement | null }
export function mapPanel(ui: Ui): View {
  const { app } = ui, s = app.session; if (!s) return { el: frame(ui, { title: 'Karte', icon: 'map' }, h('div')) };
  const map = s.map, run = s.state.run, hub = run.phase === 'hub', region = Regions.find(run.regionId), fog = fogOf(map); fog.sync(run.discovered);
  const sheet = sheetFor(map, ui.render.yaw, fog), view: MapView = { u: 0, v: 0, k: 4, w: 0, h: 0 };
  const cv = h<HTMLCanvasElement>('canvas.map-cv'), pins = h('div.map-pins'), live = h('div.map-live'), rose = h('div.map-rose', { html: roseSvg() }), scale = h('div.map-scale', h('i'), h('span', '20 Schritt'));
  const host = h('div.map-view', { role: 'img', 'aria-label': `Karte: ${region?.name ?? ''}` }, rose, cv, pins, live, scale);
  const facts = { time: h('dd.tnum'), found: h('dd.tnum'), secrets: h('dd.tnum'), goal: h('span.map-goal-d') }, order = h('p.map-order');

  // ---- Zeichnen: während der Bewegung wird das letzte Bild verschoben, in Ruhe neu gestochen
  let dirty = true, moving = 0, open = 0, stale = true, painted: MapView | null = null, shot: HTMLCanvasElement | null = null, version = -1, stateKey = '';
  const px = () => Math.min(2.5, devicePixelRatio || 1);
  const paint = () => {
    if (!view.w) return; const p = px(), W = Math.round(view.w * p), H = Math.round(view.h * p), g = cv.getContext('2d')!; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; painted = null; }
    if (moving > 0 && painted && shot) {
      const f = view.k / painted.k; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (overview) { const o = overview, q = (view.k * p) / o.scale; g.globalAlpha = 1; g.drawImage(o.img, W / 2 + (o.u0 - view.u) * view.k * p, H / 2 + (o.v0 - view.v) * view.k * p, o.img.width * q, o.img.height * q);
        const x = W / 2 + (painted.u - view.u) * view.k * p - (W * f) / 2, y = H / 2 + (painted.v - view.v) * view.k * p - (H * f) / 2; g.clearRect(x, y, W * f, H * f); }
      g.drawImage(shot, W / 2 + (painted.u - view.u) * view.k * p - (W * f) / 2, H / 2 + (painted.v - view.v) * view.k * p - (H * f) / 2, W * f, H * f); return;
    }
    sheet.paint(g, view, p); painted = { ...view }; shot ??= document.createElement('canvas'); shot.width = W; shot.height = H; shot.getContext('2d')!.drawImage(cv, 0, 0);
  };
  /** Gesamtblatt in kleinem Maßstab: füllt beim Schieben die Ränder, bis neu gestochen wird. */
  let overview: { img: HTMLCanvasElement; u0: number; v0: number; scale: number } | null = null;
  const prepare = () => {
    stale = false; const b = sheet.bounds, pad = 14, w = b.u1 - b.u0 + pad * 2, ht = b.v1 - b.v0 + pad * 2, k = Math.min(7, 1700 / Math.max(w, ht)), img = document.createElement('canvas');
    img.width = Math.ceil(w * k); img.height = Math.ceil(ht * k); sheet.paint(img.getContext('2d')!, { u: b.u0 - pad + w / 2, v: b.v0 - pad + ht / 2, k, w, h: ht }, 1); overview = { img, u0: b.u0 - pad, v0: b.v0 - pad, scale: k };
  };

  // ---- Orte und Markierungen
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, half = rem * 0.95; let list: Pin[] = []; const at = (x: number, z: number) => sheet.uv(x, z);
  const pin = (x: number, z: number, cls: string, glyph: string, name: string, rank: number, big = false): Pin => {
    const p = at(x, z), label = name ? h('span.pin-t', name) : null, el = h('div.pin', { class: cls }, h('i.icon.pin-i', { html: big ? engravedSvg(glyph) : iconSvg(glyph) }), label); return { el, u: p.x, v: p.y, w: name.length * rem * (rank > 4 ? 0.6 : 0.54) + 8, rank, label };
  };
  const build = () => {
    list = []; const seen = new Set(run.discovered), cleared = new Set(run.cleared);
    if (!hub) {
      for (const r of map.rooms) { if (!seen.has(r.id)) continue; const d = ROOM[r.type]; if (!d) continue; list.push(pin(r.x, r.z, `room ${r.type}${cleared.has(r.id) ? ' done' : ''}`, d[0], roomTitle(r), r.type === 'boss' ? 5 : r.type === 'combat' ? 1 : 3, true)); }
      for (const r of rumoured(map, run.discovered)) { const from = nearestKnown(map.rooms, seen, r), t = from ? Math.min(1, (from.r + 9) / Math.hypot(from.x - r.x, from.z - r.z)) : 1, x = from ? from.x + (r.x - from.x) * t : r.x, z = from ? from.z + (r.z - from.z) * t : r.z; list.push(pin(x, z, 'rumour', 'diamond', '', 0)); list[list.length - 1]!.el.replaceChildren(h('b', '?')); }
    }
    for (const i of s.state.interactables) {
      if (i.state === 2 || !fog.seen(i.x, i.z)) continue; if (i.kind === 'building') { const b = i.data.building as keyof typeof BUILDING_NAME; list.push(pin(i.x, i.z, 'house', b, BUILDING_NAME[b] ?? '', 6, true)); continue; }
      const d = THING[i.kind]; if (!d || (i.kind === 'npc' && !hub)) continue; const r = map.rooms.find((q) => q.id === i.roomId); if (r && ROOM[r.type]?.[0] === d[0] && Math.hypot(r.x - i.x, r.z - i.z) < 5) continue; list.push(pin(i.x, i.z, `thing ${i.kind}`, d[0], i.kind === 'exit_portal' ? d[1] : '', 2));
    }
    pins.replaceChildren(...list.map((p) => p.el)); legend();
  };
  const me = h('div.mk.me', { html: '<svg viewBox="0 0 40 40"><path d="M20 3 33 35 20 27 7 35Z"/></svg>' }), mate = h('div.mk.mate', h('i.icon')), goal = h('div.mk.goal', { html: `<i class="icon">${iconSvg('star')}</i>` }); live.append(goal, mate, me);
  const flags: { el: HTMLElement; u: number; v: number }[] = [], put = (el: HTMLElement, u: number, v: number, extra = '') => setStyle(el, 'transform', `translate3d(${(view.w / 2 + (u - view.u) * view.k).toFixed(1)}px,${(view.h / 2 + (v - view.v) * view.k).toFixed(1)}px,0)${extra}`);
  const flag = (x: number, z: number, own: boolean) => { const p = at(x, z), f = { el: h('div.mk.flag', { style: `--c:${own ? '#ffd58a' : '#44e6cf'}`, html: iconSvg('ping') }), u: p.x, v: p.y }; for (const o of flags.splice(0)) o.el.remove(); flags.push(f); live.append(f.el); put(f.el, f.u, f.v); };
  /** Beschriftungen weichen einander aus: wichtige Orte zuerst. */
  const place = () => {
    const taken: number[][] = [], X = (u: number) => view.w / 2 + (u - view.u) * view.k, Y = (v: number) => view.h / 2 + (v - view.v) * view.k;
    const free = (r: number[]) => !taken.some((t) => r[0]! < t[2]! && r[2]! > t[0]! && r[1]! < t[3]! && r[3]! > t[1]!), claim = (r: number[]) => { const ok = free(r); if (ok) taken.push(r); return ok; };
    for (const a of s.state.actors) if (a.kind === 'player' || a.kind === 'companion') { const p = at(a.x, a.z); taken.push([X(p.x) - 13, Y(p.y) - 13, X(p.x) + 13, Y(p.y) + 13]); }
    for (const p of list) { put(p.el, p.u, p.v); if (p.rank !== 2) taken.push([X(p.u) - half, Y(p.v) - half, X(p.u) + half, Y(p.v) + half]); }
    const sorted = [...list].sort((a, b) => b.rank - a.rank); for (const p of sorted) if (p.label && p.rank !== 2) { const cx = X(p.u), y = Y(p.v), x = cx < 0 || cx > view.w ? cx : Math.max(p.w / 2 + 4, Math.min(view.w - p.w / 2 - 4, cx)); const under = claim([x - p.w / 2, y + rem, x + p.w / 2, y + rem * 2.15]), over = !under && claim([x - p.w / 2, y - rem * 2.15, x + p.w / 2, y - rem]); setStyle(p.label, 'transform', `translate(${Math.round(x - cx)}px,${over ? -(p.rank === 6 ? 3.6 : 3.1) : 0}rem)`); setClass(p.label, 'off', !under && !over); }
    for (const p of sorted) if (p.rank === 2) { const x = X(p.u), y = Y(p.v); setClass(p.el, 'off', !claim([x - half * 0.7, y - half * 0.7, x + half * 0.7, y + half * 0.7])); }
    for (const f of flags) put(f.el, f.u, f.v); setStyle(scale.firstElementChild as HTMLElement, 'width', `${Math.round(view.k * 20)}px`);
  };
  const moveLive = () => {
    const a = s.state.actors.find((q) => q.id === s.localId), b = s.state.actors.find((q) => q.id !== s.localId && (q.kind === 'player' || q.kind === 'companion') && !q.dead);
    if (a) { const p = at(a.x, a.z), f = toView(Math.sin(a.facing), Math.cos(a.facing), sheet.yaw); put(me, p.x, p.y, ` rotate(${Math.round((Math.atan2(f.x, -f.y) * 180) / Math.PI)}deg)`); }
    setStyle(mate, 'display', b ? '' : 'none'); if (b) { const p = at(b.x, b.z); put(mate, p.x, p.y); if (mate.dataset.id !== b.defId) { mate.dataset.id = b.defId; mate.firstElementChild!.innerHTML = iconSvg(b.defId); } }
    setStyle(goal, 'display', run.goal ? '' : 'none'); if (run.goal) { const p = at(run.goal.x, run.goal.z); put(goal, p.x, p.y); if (a) setText(facts.goal, metres(Math.hypot(run.goal.x - a.x, run.goal.z - a.z))); }
    setText(order, run.objective); setText(facts.time, clock(run.time)); setText(facts.secrets, String(run.secrets)); const rooms = map.rooms.filter((r) => r.type !== 'secret'); setText(facts.found, `${rooms.filter((r) => run.discovered.includes(r.id)).length} von ${rooms.length}`);
  };

  // ---- Ausschnitt
  const fit = () => { const a = s.state.actors.find((q) => q.id === s.localId), b = sheet.revealed([...(a ? [a] : []), ...rumoured(map, run.discovered)]), pad = ui.phone ? 24 : 50, k = Math.min((view.w - pad) / (b.u1 - b.u0 + 2), (view.h - pad) / (b.v1 - b.v0 + 2)); view.k = Math.max(least(), Math.min(ui.phone ? 7 : 9, k)); view.u = (b.u0 + b.u1) / 2; view.v = (b.v0 + b.v1) / 2; };
  const least = () => { const b = sheet.bounds; return Math.min(3, view.w / (b.u1 - b.u0 + 20), view.h / (b.v1 - b.v0 + 20)); };
  const limit = () => { const b = sheet.bounds; view.k = Math.max(least(), Math.min(MAX_ZOOM, view.k)); view.u = Math.max(b.u0, Math.min(b.u1, view.u)); view.v = Math.max(b.v0, Math.min(b.v1, view.v)); };
  const touched = () => { limit(); moving = 0.16; dirty = true; if (stale) prepare(); };
  const zoom = (f: number, x = view.w / 2, y = view.h / 2) => { const u = view.u + (x - view.w / 2) / view.k, v = view.v + (y - view.h / 2) / view.k; view.k *= f; limit(); view.u = u - (x - view.w / 2) / view.k; view.v = v - (y - view.h / 2) / view.k; touched(); };
  const measure = () => { const w = host.clientWidth, ht = host.clientHeight; if (!w || (w === view.w && ht === view.h)) return; const first = !view.w; view.w = w; view.h = ht; if (first) fit(); limit(); dirty = true; };
  const home = () => { const a = s.state.actors.find((q) => q.id === s.localId); if (!a) return; const p = at(a.x, a.z); view.u = p.x; view.v = p.y; view.k = Math.max(view.k, 6); touched(); };

  // ---- Zeiger: schieben, spreizen, tippen
  const ptr = new Map<number, { x: number; y: number }>(); let start: { x: number; y: number; t: number } | null = null;
  const local = (e: PointerEvent) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  host.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; const p = local(e); try { host.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ } ptr.set(e.pointerId, p); start = ptr.size === 1 ? { ...p, t: e.timeStamp } : null; });
  host.addEventListener('pointermove', (e) => {
    const old = ptr.get(e.pointerId); if (!old) return; const p = local(e), other = [...ptr].find(([id]) => id !== e.pointerId)?.[1];
    if (other) { const d0 = Math.hypot(old.x - other.x, old.y - other.y) || 1, d1 = Math.hypot(p.x - other.x, p.y - other.y) || 1, mx = (p.x - old.x) / 2, my = (p.y - old.y) / 2; view.u -= mx / view.k; view.v -= my / view.k; zoom(d1 / d0, (p.x + other.x) / 2, (p.y + other.y) / 2); }
    else if (!start || Math.hypot(p.x - start.x, p.y - start.y) > TAP) { start = null; view.u -= (p.x - old.x) / view.k; view.v -= (p.y - old.y) / view.k; touched(); } else return;
    ptr.set(e.pointerId, p);
  });
  const up = (e: PointerEvent) => {
    if (!ptr.delete(e.pointerId)) return; if (e.type === 'pointerup' && start && e.timeStamp - start.t < 500) { const p = local(e), w = fromView(view.u + (p.x - view.w / 2) / view.k, view.v + (p.y - view.h / 2) / view.k, sheet.yaw); app.command({ cmd: 'ping', x: w.x, z: w.z }); flag(w.x, w.z, true); ui.click(); } start = null;
  };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('wheel', (e) => { e.preventDefault(); const r = host.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  // ---- Randspalte
  const key = h('ul.map-key'); const legend = () => {
    const rows = new Map<string, HTMLElement>(), add = (g: string, t: string, cls = '') => { if (!rows.has(g)) rows.set(g, h('li', { class: cls }, icon(g), h('span', t))); };
    if (run.goal) add('star', 'Auftrag', 'goal'); if (!hub) for (const r of map.rooms) if (run.discovered.includes(r.id) && ROOM[r.type]) add(...ROOM[r.type]!);
    for (const i of s.state.interactables) { const d = THING[i.kind]; if (d && i.state !== 2 && fog.seen(i.x, i.z) && (i.kind !== 'npc' || hub)) add(...d); } key.replaceChildren(...rows.values());
  };
  const side = h('aside.map-side.scroll', { 'data-keep': 'map-side' }, h('h3', region?.name ?? ''), h('p.map-sub', region?.subtitle ?? ''),
    h('div.map-task', h('b', 'Auftrag'), order, run.goal ? h('p.map-far', icon('star'), facts.goal) : null),
    hub ? null : h('dl.facts', h('dt', 'Schwierigkeit'), h('dd', DIFFICULTY_NAME[run.difficulty]), h('dt', 'Unterwegs'), facts.time, h('dt', 'Entdeckt'), facts.found, h('dt', 'Geheimnisse'), facts.secrets), key,
    h('p.map-help', ui.root.classList.contains('touch') ? 'Tippe auf die Karte, um einen Ort zu markieren.' : 'Ein Klick markiert einen Ort. Mausrad vergrößert.'));
  const tools = h('div.map-tools', iconBtn(ui, 'plus', 'Vergrößern', () => zoom(1.45)), iconBtn(ui, 'minus', 'Verkleinern', () => zoom(1 / 1.45)), iconBtn(ui, 'target', 'Zu mir', home)); host.append(tools);
  const el = frame(ui, { title: 'Karte', icon: 'map', cls: 'map-window' }, h('div.map-sheet', h('div.map-paper.sheet.paper', host), side));
  const north = toView(0, -1, sheet.yaw); rose.style.transform = `rotate(${Math.round((Math.atan2(north.x, -north.y) * 180) / Math.PI)}deg)`;
  const off = app.on('sim', (e: SimEvent) => { if (e.type === 'ping' && e.playerId !== s.localId) flag(e.x, e.z, false); }); build();
  return {
    el, dispose: off, update: () => { stateKey = ''; },
    frame(dt) {
      measure(); if (!view.w) return; const k = `${run.discovered.length}|${run.cleared.length}|${s.state.interactables.reduce((n, i) => n + (i.state === 2 ? 1 : 0), 0)}|${s.state.interactables.length}`; fog.sync(run.discovered);
      if (k !== stateKey) { stateKey = k; build(); dirty = true; } if (fog.version !== version) { version = fog.version; stale = true; dirty = true; }
      if (moving > 0 && (moving -= dt) <= 0) dirty = true; if (dirty) { dirty = false; paint(); place(); } moveLive();
      if (open < 0.4 && (open += dt) >= 0.4 && stale) prepare(); // vor dem ersten Schieben bereitlegen
    },
  };
}
const nearestKnown = (rooms: MapRoom[], seen: Set<number>, to: MapRoom) => { let best: MapRoom | null = null, bd = Infinity; for (const r of rooms) { if (!seen.has(r.id) || !r.links.includes(to.id)) continue; const d = Math.hypot(r.x - to.x, r.z - to.z); if (d < bd) { bd = d; best = r; } } return best; };
/** Kompassrose mit Windstrahlen über das ganze Blatt, Spitze zeigt nach Norden. */
function roseSvg() {
  const p = (r: number, w: number, L: number) => `<g transform="rotate(${r} 50 50)"><path d="M50 ${50 - L} ${50 + w} ${50 - w}L50 50Z" fill="#160f24"/><path d="M50 ${50 - L} ${50 - w} ${50 - w}L50 50Z" fill="#ada083" stroke="#160f24" stroke-width="1"/></g>`;
  let rays = ''; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; rays += `M${50 + Math.sin(a) * 52} ${50 - Math.cos(a) * 52}L${50 + Math.sin(a) * 3000} ${50 - Math.cos(a) * 3000}`; }
  return `<svg viewBox="0 0 100 100"><path d="${rays}" class="rhumb"/><circle cx="50" cy="50" r="27" fill="none" stroke="#160f24"/><circle cx="50" cy="50" r="24.500" fill="none" stroke="#160f24" stroke-width=".7"/>${[45, 135, 225, 315].map((a) => p(a, 5, 24)).join('')}${[90, 180, 270].map((a) => p(a, 6.5, 38)).join('')}${p(0, 7, 46)}</svg>`;
}
