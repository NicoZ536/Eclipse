/** Kartenfenster: Die gestochene Landkarte füllt die Fläche und lässt sich schieben und vergrößern; Auftrag und Legende liegen als Zettel darauf und klappen weg. */
import type { Interactable, MapRoom, RoomType, SimEvent } from '../../contracts/sim';
import { BUILDING_NAME, DIFFICULTY_NAME } from '../../meta/actions';
import { Regions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, setClass, setHtml, setStyle, setText, setVar } from '../core/dom';
import { clock } from '../core/format';
import { memberOf, readParty, type Member } from '../core/party';
import { frame, iconBtn } from '../core/widgets';
import { engravedSvg, icon, iconSvg } from '../icons/icon';
import { boardLines } from '../hud/boardlogic';
import { markIn, questLine } from './chapters/run';
import { THING } from './things';
import { fogOf } from '../hud/fog';
import { ISLE_GLYPH, barNote, boatOf, drawChart, isleRows, pathOf, seaShapes, tideOf } from '../hud/seachart';
import { fromView, mapFit, mapLeast, metres, roomTitle, rumoured, toView } from '../hud/logic';
import { advance, sheetFor, type MapView, type Overview, type Work } from '../hud/mapsheet';

const ROOM: Partial<Record<RoomType, [glyph: string, label: string]>> = {
  start: ['door', 'Ankunft'], combat: ['daggers', 'Kampfplatz'], elite: ['skull', 'Elitegegner'], camp: ['campfire', 'Lager'], treasure: ['chestbox', 'Schatz'], shrine: ['sanctuary', 'Schrein'], merchant: ['market', 'Händler'], event: ['star', 'Ereignis'], puzzle: ['runefocus', 'Rätsel'], secret: ['lever', 'Versteck'], boss: ['crown', 'Boss'],
};
/** Einzelne Fundorte auf der Karte; alles andere bliebe Kleinkram. */
const TAP = 9, MAX_ZOOM = 15, /** Millisekunden, die das Zeichnen je Bild höchstens beansprucht */ SLICE = 9;

/** Gilt, bis das Spiel neu geladen wird: Wer einen Zettel wegklappt, findet ihn beim nächsten Öffnen so wieder. Ohne Wahl entscheidet der Platz. */
const slips: { task: boolean | null; key: boolean | null } = { task: null, key: null };
interface Pin { el: HTMLElement; u: number; v: number; w: number; rank: number; label: HTMLElement | null; /** Breite am fertigen Schild gemessen statt aus der Zeichenzahl geschätzt */ true?: boolean }
/** Breite der Schrift selbst: Das Schild ist fest 18rem breit, damit es unter dem Zeichen mittig steht */ const textWidth = (e: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(e); return Math.ceil(r.getBoundingClientRect().width); };
export function mapPanel(ui: Ui): View {
  const { app } = ui, s = app.session; if (!s) return { el: frame(ui, { title: 'Karte', icon: 'map' }, h('div')) };
  const map = s.map, run = s.state.run, hub = run.phase === 'hub', region = Regions.find(run.regionId), fog = fogOf(map); fog.sync(run.discovered);
  const sheet = sheetFor(map, ui.render.yaw, fog), view: MapView = { u: 0, v: 0, k: 4, w: 0, h: 0 };
  const sea = seaShapes(map), chart = sea ? { land: pathOf(sea.land, (x, z) => sheet.uv(x, z)), bars: pathOf(sea.bars, (x, z) => sheet.uv(x, z)) } : null, isles = () => isleRows(map, run);
  const cv = h<HTMLCanvasElement>('canvas.map-cv'), pins = h('div.map-pins'), live = h('div.map-live'), rose = h('div.map-rose', { html: roseSvg() }), scale = h('div.map-scale', h('i'), h('span', '20 m'));
  const host = h('div.map-view', { role: 'img', 'aria-label': `Karte: ${region?.name ?? ''}` }, rose, cv, pins, live, scale);
  const facts = { time: h('dd.tnum'), found: h('dd.tnum'), secrets: h('dd.tnum'), goal: h('span.map-far') }, order = h('p.map-order'), tideRow = h('p.map-tide'), isleList = h('ul.map-isles');

  // ---- Zeichnen: Während der Bewegung werden vorhandene Bilder verschoben, in Ruhe wird über mehrere Bilder neu gestochen
  interface Shot { img: HTMLCanvasElement; at: MapView | null }
  let dirty = true, moving = 0, version = -1, drawn = 0, stateKey = '', overview: Overview | null = null, shot: Shot = { img: document.createElement('canvas'), at: null }, next: Shot = { img: document.createElement('canvas'), at: null }, job: Work | null = null;
  const px = () => Math.min(2.5, devicePixelRatio || 1);
  /** Gesamtblatt als Grund, darüber der zuletzt scharf gestochene Ausschnitt, beide an die jetzige Lage gerückt */
  const compose = () => {
    const p = px(), W = Math.round(view.w * p), H = Math.round(view.h * p), g = cv.getContext('2d')!, k = view.k * p, o = overview; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.clearRect(0, 0, W, H);
    const s = shot.at, f = s ? view.k / s.k : 0, w = s ? s.w * p * f : 0, ht = s ? s.h * p * f : 0, x = s ? W / 2 + (s.u - view.u) * k - w / 2 : 0, y = s ? H / 2 + (s.v - view.v) * k - ht / 2 : 0;
    if (o && !(s && x <= 1 && y <= 1 && x + w >= W - 1 && y + ht >= H - 1)) { const q = k / o.scale; g.drawImage(o.img, W / 2 + (o.u0 - view.u) * k, H / 2 + (o.v0 - view.v) * k, o.img.width * q, o.img.height * q); if (s) g.clearRect(x, y, w, ht); }
    if (s) g.drawImage(shot.img, x, y, w, ht);
    if (chart) { g.setTransform(k, 0, 0, k, W / 2 - view.u * k, H / 2 - view.v * k); drawChart(g, chart.land, chart.bars, !!run.sea?.flood, Math.max(0.8, Math.min(2.4, 7 / view.k))); g.setTransform(1, 0, 0, 1, 0, 0); }
  };
  const engrave = () => { const p = px(), { img } = next; img.width = Math.round(view.w * p); img.height = Math.round(view.h * p); next.at = { ...view }; job = sheet.paint(img.getContext('2d')!, next.at, p); };

  // ---- Orte und Markierungen
  const fontSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; let rem = fontSize(), half = rem * 0.95; let list: Pin[] = []; const at = (x: number, z: number) => sheet.uv(x, z);
  const pin = (x: number, z: number, cls: string, glyph: string, name: string, rank: number, big = false): Pin => {
    const p = at(x, z), label = name ? h('span.pin-t', name) : null, el = h('div.pin', { class: cls }, h('i.icon.pin-i', { html: big ? engravedSvg(glyph) : iconSvg(glyph) }), label); return { el, u: p.x, v: p.y, w: name.length * rem * (rank > 4 ? 0.6 : 0.54) + 8, rank, label };
  };
  const build = () => {
    list = []; const seen = new Set(run.discovered), cleared = new Set(run.cleared);
    if (!hub) {
      for (const r of map.rooms) { if (!seen.has(r.id)) continue; const d = ROOM[r.type]; const m = markIn(run, map, r.id); if (m) { list.push(pin(r.x, r.z, `room quest${m.done ? ' done' : ''}`, m.icon, roomTitle(r), 5, true)); continue; } if (!d) continue; list.push(pin(r.x, r.z, `room ${r.type}${cleared.has(r.id) ? ' done' : ''}`, d[0], roomTitle(r), r.type === 'boss' ? 5 : r.type === 'combat' ? 1 : 3, true)); }
      for (const r of rumoured(map, run.discovered)) { const from = nearestKnown(map.rooms, seen, r), t = from ? Math.min(1, (from.r + 9) / Math.hypot(from.x - r.x, from.z - r.z)) : 1, x = from ? from.x + (r.x - from.x) * t : r.x, z = from ? from.z + (r.z - from.z) * t : r.z; list.push(pin(x, z, 'rumour', 'diamond', '', 0)); list[list.length - 1]!.el.replaceChildren(h('b', '?')); }
    }
    for (const r of isles()) list.push(pin(r.x, r.z, `isle ${r.mark}`, ISLE_GLYPH[r.mark], r.name, 6, true)); if (sea) for (const z of s.state.zones) if (z.look === 'whirlpool' && fog.seen(z.x, z.z)) list.push(pin(z.x, z.z, 'thing whirl', 'whirl', '', 2));
    for (const i of s.state.interactables) {
      if (i.state === 2 || !fog.seen(i.x, i.z)) continue; if (i.kind === 'building') { const b = i.data.building as keyof typeof BUILDING_NAME; list.push(pin(i.x, i.z, 'house', b, BUILDING_NAME[b] ?? '', 6, true)); continue; }
      const d = THING[i.kind]; if (!d || (i.kind === 'npc' && !hub) || i.data.exit) continue; const r = map.rooms.find((q) => q.id === i.roomId); if (r && ROOM[r.type]?.[0] === d[0] && Math.hypot(r.x - i.x, r.z - i.z) < 5) continue; list.push(pin(i.x, i.z, `thing ${i.kind}`, d[0], i.kind === 'exit_portal' ? d[1] : '', 2));
    }
    pins.replaceChildren(...list.map((p) => p.el)); isleList.replaceChildren(...isles().map((r) => h('li', { class: r.mark, title: r.hint }, icon(ISLE_GLYPH[r.mark]), h('b', r.name), h('span', r.note)))); legend();
  };
  const me = h('div.mk.me', { html: '<svg viewBox="0 0 40 40"><path d="M20 3 33 35 20 27 7 35Z"/></svg>' }), goal = h('div.mk.goal', { html: `<i class="icon">${iconSvg('star')}</i>` }); live.append(goal, me);
  /** Wohin die Jagd vom Brett führt */ const prey = h('div.mk.goal.prey', { html: `<i class="icon">${iconSvg('mark')}</i>` }), duties = h('ul.map-duties'); live.insertBefore(prey, goal);
  const ship = sea ? h('div.mk.ship', { html: '<svg viewBox="0 0 40 40"><path d="M20 1C31 13 30 28 27 37H13C10 28 9 13 20 1Z"/><path d="M12.500 17H27.500M12 26H28"/></svg>' }) : null; if (ship) live.prepend(ship);
  /** Mitspieler: Scheibe in ihrer Farbe mit Klassenzeichen, dieselben Farben wie in der Spielanzeige */
  const party: Member[] = [], mates: HTMLElement[] = [], group = () => readParty(s.state.actors, s.localId, app.social.party, party);
  const flags: { el: HTMLElement; u: number; v: number; by: number }[] = [], put = (el: HTMLElement, u: number, v: number, extra = '') => setStyle(el, 'transform', `translate3d(${(view.w / 2 + (u - view.u) * view.k).toFixed(1)}px,${(view.h / 2 + (v - view.v) * view.k).toFixed(1)}px,0)${extra}`);
  /** Jeder hat eine Marke; zu mehreren steht das Zeichen des Absenders dabei. */
  const flag = (x: number, z: number, by: number) => { const p = at(x, z), from = memberOf(group(), by), f = { el: h('div.mk.flag', { style: `--c:${from?.color ?? (by === s.localId ? '#ffd58a' : '#44e6cf')}`, html: iconSvg('ping') }, from && party.length > 1 ? h('i.icon.mk-by', { html: iconSvg(from.glyph) }) : null), u: p.x, v: p.y, by }, old = flags.findIndex((o) => o.by === by); if (old >= 0) flags.splice(old, 1)[0]!.el.remove(); flags.push(f); live.append(f.el); put(f.el, f.u, f.v); };
  /** Beschriftungen weichen einander aus: wichtige Orte zuerst. */
  const place = () => {
    for (const p of list) if (p.label && !p.true && p.label.offsetWidth) { p.w = textWidth(p.label) + 8; p.true = true; }
    const taken: number[][] = [], X = (u: number) => view.w / 2 + (u - view.u) * view.k, Y = (v: number) => view.h / 2 + (v - view.v) * view.k;
    const free = (r: number[]) => !taken.some((t) => r[0]! < t[2]! && r[2]! > t[0]! && r[1]! < t[3]! && r[3]! > t[1]!), claim = (r: number[]) => { const ok = free(r); if (ok) taken.push(r); return ok; };
    /* Zettel liegen über der Karte: Darunter wäre ein Name nur halb zu lesen */ const box = host.getBoundingClientRect(); for (const e of [task, signs, tools]) { const r = e.getBoundingClientRect(); if (r.width) taken.push([r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top]); }
    for (const a of s.state.actors) if (a.kind === 'player' || a.kind === 'companion') { const p = at(a.x, a.z); taken.push([X(p.x) - 13, Y(p.y) - 13, X(p.x) + 13, Y(p.y) + 13]); }
    if (run.goal) { const p = at(run.goal.x, run.goal.z); taken.push([X(p.x) - 15, Y(p.y) - 15, X(p.x) + 15, Y(p.y) + 15]); }
    for (const p of list) { put(p.el, p.u, p.v); if (p.rank !== 2) taken.push([X(p.u) - half, Y(p.v) - half, X(p.u) + half, Y(p.v) + half]); }
    const sorted = [...list].sort((a, b) => b.rank - a.rank); for (const p of sorted) if (p.label && p.rank !== 2) { const cx = X(p.u), y = Y(p.v), x = cx < 0 || cx > view.w ? cx : Math.max(p.w / 2 + 4, Math.min(view.w - p.w / 2 - 4, cx)); const under = claim([x - p.w / 2, y + rem, x + p.w / 2, y + rem * 2.15]), over = !under && claim([x - p.w / 2, y - rem * 2.15, x + p.w / 2, y - rem]); setStyle(p.label, 'transform', `translate(${Math.round(x - cx)}px,${over ? -(p.rank === 6 ? 3.6 : 3.1) : 0}rem)`); setClass(p.label, 'off', !under && !over); }
    for (const p of sorted) if (p.rank === 2) { const x = X(p.u), y = Y(p.v); setClass(p.el, 'off', !claim([x - half * 0.7, y - half * 0.7, x + half * 0.7, y + half * 0.7])); }
    for (const f of flags) put(f.el, f.u, f.v); setStyle(scale.firstElementChild as HTMLElement, 'width', `${Math.round(view.k * 20)}px`);
  };
  const moveLive = () => {
    const a = s.state.actors.find((q) => q.id === s.localId); group();
    if (a) { const p = at(a.x, a.z), f = toView(Math.sin(a.facing), Math.cos(a.facing), sheet.yaw); put(me, p.x, p.y, ` rotate(${Math.round((Math.atan2(f.x, -f.y) * 180) / Math.PI)}deg)`); }
    for (let i = 0; i < Math.max(party.length, mates.length); i++) {
      const m = party[i], el = (mates[i] ??= live.insertBefore(h('div.mk.mate', h('i.icon')), me)), b = m && !m.actor.dead ? m.actor : null; setStyle(el, 'display', b ? '' : 'none'); if (!m || !b) continue;
      const p = at(b.x, b.z); put(el, p.x, p.y); setHtml(el.firstElementChild!, iconSvg(m.glyph)); setVar(el, '--c', m.color); setClass(el, 'down', b.downed); setClass(el, 'lost', !m.connected);
    }
    if (ship) { const b = boatOf(s.state.interactables), t = tideOf(run, s.state.time); setStyle(ship, 'display', b ? '' : 'none'); if (b) { const p = at(b.x, b.z), f = toView(Math.sin(b.rot), Math.cos(b.rot), sheet.yaw); put(ship, p.x, p.y, ` rotate(${Math.round((Math.atan2(f.x, -f.y) * 180) / Math.PI)}deg)`); } if (t) { setText(tideRow, `${t.text}, noch ${t.left} s: ${barNote(t.flood)}`); setClass(tideRow, 'flood', t.flood); } }
    setStyle(goal, 'display', run.goal ? '' : 'none'); if (run.goal) { const p = at(run.goal.x, run.goal.z); put(goal, p.x, p.y); if (a) setText(facts.goal, metres(Math.hypot(run.goal.x - a.x, run.goal.z - a.z))); }
    const quarry = run.hunt?.goal; setStyle(prey, 'display', quarry ? '' : 'none'); if (quarry) { const p = at(quarry.x, quarry.z); put(prey, p.x, p.y); }
    const lines = boardLines(run); setStyle(duties, 'display', lines.length ? '' : 'none'); const said = lines.map((x) => x.text).join('|'); if (duties.dataset.said !== said) { duties.dataset.said = said; duties.replaceChildren(...lines.map((x) => h('li', { class: x.tone }, x.text))); }
    setText(order, run.objective); setText(facts.time, clock(run.time)); setText(facts.secrets, String(run.secrets)); const rooms = map.rooms.filter((r) => r.type !== 'secret'); setText(facts.found, `${rooms.filter((r) => run.discovered.includes(r.id)).length} von ${rooms.length}`);
  };

  // ---- Ausschnitt
  /** Erster Blick: alles Bekannte, neben (hochkant unter) dem Auftragszettel */
  const fit = () => {
    const wide = view.w > view.h * 1.15, left = wide ? task.offsetWidth + rem * 0.6 : 0, top = wide ? 0 : task.offsetHeight + rem * 0.4, foot = wide ? 0 : rem * 3.2, right = wide || !ui.phone ? tools.offsetWidth + rem * 0.8 : 0, a = s.state.actors.find((q) => q.id === s.localId), b = sheet.revealed([...(a ? [a] : []), ...(run.goal ? [run.goal] : []), ...(run.hunt?.goal ? [run.hunt.goal] : []), ...rumoured(map, run.discovered), /* auf See zählt der Überblick: alle Inseln */ ...(sea?.land ?? []).flatMap((l) => Array.from({ length: Math.ceil(l.length / 40) }, (_, i) => ({ x: l[i * 40]!, z: l[i * 40 + 1]! })))]);
    const f = mapFit(b, list.filter((p) => p.label && p.rank !== 2).map((p) => ({ u: p.u, v: p.v, w: rem * 2, h: rem * 2.2 })), view.w - left - right, view.h - top - foot, ui.phone ? 7 : 18, least(), ui.phone ? 7 : 9); view.k = f.k; const free = view.w / 2 - ((b.u1 - b.u0) * f.k) / 2; view.u = f.u - Math.max(0, Math.min((left - right) / 2, left - free)) / f.k; view.v = f.v - (top - foot) / 2 / f.k;
  };
  const least = () => mapLeast(sheet.bounds, view.w, view.h, rem);
  const limit = () => { const b = sheet.bounds; view.k = Math.max(least(), Math.min(MAX_ZOOM, view.k)); view.u = Math.max(b.u0, Math.min(b.u1, view.u)); view.v = Math.max(b.v0, Math.min(b.v1, view.v)); };
  const touched = () => { limit(); moving = 0.16; dirty = true; };
  const zoom = (f: number, x = view.w / 2, y = view.h / 2) => { const u = view.u + (x - view.w / 2) / view.k, v = view.v + (y - view.h / 2) / view.k; view.k *= f; limit(); view.u = u - (x - view.w / 2) / view.k; view.v = v - (y - view.h / 2) / view.k; touched(); };
  /** ändert sich, sobald Orte dazukommen oder verschwinden */
  const state = () => `${run.discovered.length}|${run.cleared.length}|${s.state.interactables.reduce((n, i) => n + (i.state === 2 ? 1 : 0), 0)}|${s.state.interactables.length}|${group().length}|${run.quest?.done ?? ''}|${run.sea ? `${run.sea.flood}${run.sea.lit.join()}${run.bossDown}` : ''}`;
  const measure = () => { const w = host.clientWidth, ht = host.clientHeight; if (!w || (w === view.w && ht === view.h)) return; const first = !view.w, size = fontSize(); view.w = w; view.h = ht; if (size !== rem) { rem = size; half = rem * 0.95; for (const p of list) p.true = false; /* die Schrift wächst mit dem Fenster: Namen neu messen */ } if (first) fit(); limit(); dirty = true; };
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
    if (!ptr.delete(e.pointerId)) return; if (e.type === 'pointerup' && start && e.timeStamp - start.t < 500) { const p = local(e), w = fromView(view.u + (p.x - view.w / 2) / view.k, view.v + (p.y - view.h / 2) / view.k, sheet.yaw); app.command({ cmd: 'ping', x: w.x, z: w.z }); flag(w.x, w.z, s.localId); ui.click(); } start = null;
  };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('wheel', (e) => { e.preventDefault(); const r = host.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  // ---- Zettel
  const key = h('ul.map-key'); const legend = () => {
    const rows = new Map<string, HTMLElement>(), add = (g: string, t: string, cls = '') => { if (!rows.has(g)) rows.set(g, h('li', { class: cls }, icon(g), h('span', t))); };
    if (group().length > 1) for (const m of party) { add(m.glyph, m.name, 'ally'); rows.get(m.glyph)?.style.setProperty('--c', m.color); }
    if (run.goal) add('star', 'Auftrag', 'goal'); if (run.hunt?.goal) add('mark', 'Eure Jagd', 'prey'); if (sea) { add('anchor', 'Anleger'); add('campfire', 'Signalfeuer brennt'); add('lock', 'Dichter Nebel'); if (s.state.zones.some((z) => z.look === 'whirlpool' && fog.seen(z.x, z.z))) add('whirl', 'Strudel'); } if (!hub) for (const r of map.rooms) { if (!run.discovered.includes(r.id)) continue; const m = markIn(run, map, r.id); if (m) add(m.done ? 'check' : m.icon, m.done ? 'Erledigt' : m.label); else if (ROOM[r.type]) add(...ROOM[r.type]!); }
    for (const i of s.state.interactables) { const d = THING[i.kind]; if (d && !i.data.exit && i.state !== 2 && fog.seen(i.x, i.z) && (i.kind !== 'npc' || hub)) add(...d); } key.replaceChildren(...rows.values());
  };
  const roomy = !ui.phone && !ui.portrait; if (!roomy) slips.key = null; /* auf dem Telefon und dem hochkanten Tablet deckt die Legende die Karte zu, sie bleibt deshalb nie von allein offen */ const open = (k: 'task' | 'key') => slips[k] ?? roomy, [quest, why] = questLine(run), folds = !!why || !hub;
  /** Auftrag: Ziel und Entfernung stehen immer da, Grund und Stand des Laufs auf Wunsch */
  const fold = h('button.map-fold', { type: 'button', 'data-fk': 'task', onclick: () => { ui.audio.ui('ui_map_slip'); slips.task = !open('task'); show(); } }, icon('arrow'));
  const task = h('section.map-task', h('header', quest, folds ? fold : null), h('div.map-now', order, run.goal ? facts.goal : null), duties,
    folds ? h('div.map-rest', why, sea ? [tideRow, isleList] : null, hub ? null : h('dl.map-facts', [['clock', 'Unterwegs', facts.time], ['map', 'Entdeckt', facts.found], ['lever', 'Geheimnisse', facts.secrets], ['skull', 'Schwierigkeit', h('dd', DIFFICULTY_NAME[run.difficulty])]].map(([g, t, v]) => h('div', icon(g as string), h('dt', t), v as HTMLElement)))) : null);
  const signs = h('section.map-signs', h('h4', 'Legende'), h('div.scroll', { 'data-keep': 'map-key' }, key), h('p.map-help', ui.phone || ui.root.classList.contains('touch') ? 'Tippe auf die Karte, um einen Ort zu markieren.' : 'Ein Klick markiert einen Ort, das Mausrad vergrößert.'));
  const legendBtn = iconBtn(ui, 'scroll', 'Legende', () => { slips.key = !open('key'); show(); }, 'map-legend', 'ui_map_slip'), show = () => { dirty = true; setClass(task, 'folded', folds && !open('task')); fold.setAttribute('aria-expanded', String(open('task'))); fold.setAttribute('aria-label', open('task') ? 'Weniger zum Auftrag' : 'Mehr zum Auftrag'); setClass(signs, 'gone', !open('key')); legendBtn.setAttribute('aria-pressed', String(open('key'))); }; show();
  const toGoal = () => { if (!run.goal) return; const p = at(run.goal.x, run.goal.z); view.u = p.x; view.v = p.y; view.k = Math.max(view.k, 6); touched(); };
  const tools = h('div.map-tools', iconBtn(ui, 'plus', 'Vergrößern', () => zoom(1.45), '', 'ui_map_zoom'), iconBtn(ui, 'minus', 'Verkleinern', () => zoom(1 / 1.45), '', 'ui_map_zoom'), iconBtn(ui, 'target', 'Zu mir', home, '', 'ui_map_zoom'), run.goal ? iconBtn(ui, 'star', 'Zum Auftrag', toGoal, '', 'ui_map_zoom') : null, legendBtn);
  const el = frame(ui, { title: region?.name ?? 'Karte', icon: 'map', cls: 'map-window' }, h('div.map-field', h('div.map-paper.sheet.paper', host), task, signs, tools));
  const north = toView(0, -1, sheet.yaw); rose.style.transform = `rotate(${Math.round((Math.atan2(north.x, -north.y) * 180) / Math.PI)}deg)`;
  const off = app.on('sim', (e: SimEvent) => { if (e.type === 'ping' && e.playerId !== s.localId) flag(e.x, e.z, e.playerId); }); build(); stateKey = state();
  /** Auf See ist der Zettel lang: Die Legende bekommt nur, was darunter frei bleibt */ const watch = new ResizeObserver(() => setVar(signs, '--task', `${task.offsetHeight}px`)); watch.observe(task);
  return {
    el, dispose: () => { off(); watch.disconnect(); }, update: () => { stateKey = ''; },
    frame(dt) {
      measure(); if (!view.w) return; const k = state(); fog.sync(run.discovered);
      if (k !== stateKey) { stateKey = k; build(); dirty = true; }
      // Das Fenster steht sofort; fehlt das Blatt noch, füllt es sich nach
      if (drawn++ < 1 || !sheet.advance(SLICE)) { if (dirty) { dirty = false; place(); } moveLive(); return; }
      if (fog.version !== version) { version = fog.version; overview = sheet.overview(overview); shot.at = null; dirty = true; moveLive(); return; }
      if (moving > 0 && (moving -= dt) <= 0) dirty = true; if (dirty) { dirty = false; job = null; compose(); place(); if (moving <= 0) engrave(); }
      else if (job && advance(job, SLICE)) { job = null; [shot, next] = [next, shot]; compose(); }
      moveLive();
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
