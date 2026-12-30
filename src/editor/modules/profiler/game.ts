import type * as THREE from 'three';
import { ChainSim } from '../../../render/figures/anim/chains';
import { deviceInfo, type Phone, type Tier } from '../../../render/quality';
import { GpuMeter } from '../../../render/trace';
import { World } from '../../../sim/World';
import type { Kit } from '../../game/kit';
import { GpuTimer } from './game/gpu';
import { Probe } from './game/probe';
import { type DrawCall, SceneScan, type SceneReport } from './game/scene';
import { HeapSense, COLUMNS, type ColumnKey, type CounterKey, DEFAULT_LIMITS, type FrameFacts, type Frames, GAP_MAX, type Hitch, type Limits, NO_FACTS, type Recording, SECTIONS, SECTION_INDEX, type SpanRow, type Summary, explain, isHitch, quantile, summarize } from './stats';

/** So viele Bilder reicht der Mitschnitt zurück (zwei Minuten bei 60 Bildern) */ const KEEP = 7200, /** längste Aufnahme */ MAX_FRAMES = 36_000, /** Speicher und Objektzahl nur alle so viele Bilder: Schon die Abfrage kostet */ SELDOM = 20, /** Verläufe, die für den Mitschnitt aufgehoben werden */ SPAN_KEEP = 400;
const F = Object.fromEntries(COLUMNS.map((k, i) => [k, i])) as Record<ColumnKey, number>;

/** Ringpuffer aller Spalten */
class Store implements Frames {
  end = 0; private cols = COLUMNS.map(() => new Float64Array(KEEP)); get first() { return Math.max(0, this.end - KEEP); }
  get(k: ColumnKey, i: number) { return i >= this.first && i < this.end ? this.cols[F[k]]![i % KEEP]! : NaN; } set(k: ColumnKey, i: number, v: number) { if (i >= this.first && i < this.end) this.cols[F[k]]![i % KEEP] = v; }
  push(row: ArrayLike<number>) { for (let c = 0; c < this.cols.length; c++) this.cols[c]![this.end % KEEP] = row[c]!; this.end++; }
}
export interface TierRow { tier: Tier; label: string; phone: Phone; summary: Summary; pixelRatio: number; width: number; height: number }
export interface TierOptions { tiers: Tier[]; seconds: number; /** Welt anhalten, damit alle Stufen dasselbe Bild zeichnen */ still: boolean; /** Einstellungen wie auf einem iPhone ab Baujahr 2022 */ phone: boolean; progress?(text: string, share: number): void }
export interface FrameDetail { i: number; row: Record<ColumnKey, number>; spans: SpanRow[] | null; hitch: Hitch | null }

export interface ProfilerPart {
  /** Misst, solange jemand zuhört (Fenster offen, Prüfung läuft). Rückgabe beendet es. */ watch(): () => void; readonly on: boolean;
  readonly frames: Frames; readonly hitches: readonly Hitch[]; limits: Limits;
  /** Kennwerte der letzten Sekunden */ summary(seconds?: number): Summary;
  /** Aufnahme */ start(name?: string): void; stop(): Recording; readonly recording: { seconds: number; frames: number } | null;
  /** Merkt einen Zeitpunkt in Mitschnitt und Aufnahme vor */ mark(text: string): void;
  detail(i: number): FrameDetail | null; /** Grafikzeit: Messung möglich? */ readonly gpu: { supported: boolean; why: string; /** Ersatz: Zeit, bis die Karte mit einem Bild fertig war, auf etwa 4 ms genau */ fence: number }; /** JS-Speicher: Gibt der Browser laufende Werte heraus? `why` sagt, warum nicht */ readonly heap: { live: boolean; why: string };
  /** Untersucht das nächste gezeichnete Bild Aufruf für Aufruf */ capture(): Promise<SceneReport>; readonly scan: SceneScan;
  tiers(o: TierOptions): Promise<TierRow[]>; cancel(): void; readonly testing: boolean; setup(): Recording['setup']; device(): Recording['device'];
  /** Zeit (ms), die der äußere Editor seit dem letzten Abholen brauchte; setzt der äußere Teil */ outside: (() => number) | null;
  listen(fn: (what: 'hitch' | 'frame' | 'record') => void): () => void;
}
interface Inner { fx: object; sight: object; lights: object; stills: object; phone: Phone; gov: { auto: boolean; scale: number }; setTier(t: Tier): void; q: { tier: string }; applySettings(s: unknown): void; choice: unknown; resize(): void }
type InfoRender = { calls: number; triangles: number };

/** Leistungsmessung am laufenden Spiel. Solange niemand zuhört, hängt nichts davon am Spiel. */
export default (kit: Kit): ProfilerPart => {
  const probe = new Probe(), store = new Store(), row = new Float64Array(COLUMNS.length), scan = new SceneScan(kit), inner = kit.render as unknown as Inner, gl = kit.parts.gl, ears = new Set<(w: 'hitch' | 'frame' | 'record') => void>(), tell = (w: 'hitch' | 'frame' | 'record') => { for (const f of ears) f(w); };
  let users = 0, started = false, start = 0, seen = { programs: 0, textures: 0, geometries: 0, heap: NaN }, facts: FrameFacts = NO_FACTS(), late: { t: number; ms: number; style: number; scripts: { name: string; ms: number }[] }[] = [], hitches: Hitch[] = [], usual = new Float64Array(COLUMNS.length), fence = NaN, offs: (() => void)[] = [], bound: { session: object | null; env: object | null; fx: object | null; post: object | null; shadow: object | null } = { session: null, env: null, fx: null, post: null, shadow: null };
  const spans = new Map<number, SpanRow[]>(), gaps: number[] = [], notes: { i: number; t: number; text: string }[] = []; let figures = new Set<number>(), stageMark: InfoRender = { calls: 0, triangles: 0 }, shot: { calls: DrawCall[]; stage: number; done(r: SceneReport): void; fail(e: Error): void; phase: 'wait' | 'run' | 'gpu'; frame: number; until: number } | null = null, frameNo = 0, zero = 0, fenced: GpuMeter | null = null, drawing = false, testing = false, stopTest = false;
  let after = 0, rec: { name: string; from: number; at: number; cols: number[][]; hitches: Hitch[]; spans: Record<number, SpanRow[]>; notes: { t: number; text: string }[]; place: string; start: unknown; t0: number } | null = null;
  const timer = new GpuTimer(gl.getContext() as WebGL2RenderingContext, (frame, stage, ms, whole) => {
    if (stage >= 3) { if (shot && shot.frame === frame) { const c = shot.calls[stage - 3]; if (c) c.gpu = ms; if (whole) finishShot(); } return; } const keys: CounterKey[] = ['gpuShadow', 'gpuDraw', 'gpuPost'], put = (k: CounterKey, v: number) => { const x = store.get(k, frame); store.set(k, frame, (Number.isNaN(x) ? 0 : x) + v); if (rec && frame >= rec.from) { const l = rec.cols[F[k]]!, i = frame - rec.from; if (i < l.length) l[i] = (Number.isFinite(l[i]!) ? l[i]! : 0) + v; } }; put(keys[stage]!, ms); put('gpu', ms);
  });
  const add = (k: ColumnKey, v: number) => { row[F[k]]! += v; }, put = (k: ColumnKey, v: number) => { row[F[k]] = v; };

  // ------------------------------------------------------------ Messstellen
  /** Zeichenbefehle seit der letzten Marke der laufenden Stufe zuschlagen */
  const count = (stage: number) => { const r = gl.info.render, c = Math.max(0, r.calls - stageMark.calls), t = Math.max(0, r.triangles - stageMark.triangles); stageMark = { calls: r.calls, triangles: r.triangles }; if (!drawing) return; if (stage === 0) { add('callsShadow', c); add('trisShadow', t); } else if (stage === 2) add('callsPost', c); };
  let stage = 1; const into = (s: number) => { count(stage); stage = s; if (drawing && !(shot?.phase === 'run')) timer.begin(frameNo, s); }, scenePost = () => (kit.parts.post as { scene?: object } | null)?.scene;
  const attach = () => {
    const app = kit.app as unknown as { frame(dt: number): void; emit(...a: unknown[]): void; save(): void; loader: { tick(): void } }, render = kit.render as unknown as { frame(...a: unknown[]): void; handle(...a: unknown[]): void; setBackdrop(b: unknown): void; rig: object };
    // Das erste `app.frame` nach dem vorigen Bild ist der Beginn des neuen
    const had = Object.hasOwn(app, 'frame'), was = app.frame; probe.wrap(app, 'frame', 'other', 'Spiel'); const framed = app.frame, first = function (dt: number) { if (probe.on && !started) begin(); return framed.call(app, dt); }; app.frame = first; offs.push(() => { if (app.frame !== first) return; if (had) app.frame = was; else delete (app as Partial<typeof app>).frame; });
    probe.wrap(app, 'emit', 'ui', 'Oberfläche'); probe.wrap(app, 'save', 'load', 'Speichern'); probe.wrap(app.loader, 'tick', 'load', 'Laden'); probe.wrap(kit.input as { sample(...a: unknown[]): unknown }, 'sample', 'ui', 'Eingabe'); probe.wrap(kit.audio as { update(...a: unknown[]): void }, 'update', 'audio', 'Ton'); probe.wrap(kit.audio as { handle(...a: unknown[]): void }, 'handle', 'audio', 'Klang auslösen');
    probe.wrap(render, 'frame', 'other', 'Bild', { before: () => { drawing = true; stage = 1; stageMark = { calls: 0, triangles: 0 }; for (const k of ['callsShadow', 'trisShadow', 'callsPost'] as const) put(k, 0); if (shot?.phase === 'wait') { shot.phase = 'run'; shot.frame = frameNo; } }, after: () => { count(stage); timer.end(); drawing = false; put('calls', gl.info.render.calls); put('tris', gl.info.render.triangles); if (shot?.phase === 'run') { shot.phase = 'gpu'; shot.until = performance.now() + 2500; if (!timer.supported || !shot.calls.length) finishShot(); } } });
    probe.wrap(render, 'handle', 'fx', 'Ereignisse zeigen'); probe.wrap(render, 'setBackdrop', 'load', 'Menübühne'); probe.wrap(kit.parts.stage as unknown as { sync(...a: unknown[]): void }, 'sync', 'figures', 'Figuren'); probe.wrap(kit.parts.rig as unknown as { update(...a: unknown[]): void }, 'update', 'env', 'Kamera'); probe.wrap(inner.sight as { update(...a: unknown[]): void }, 'update', 'env', 'Sichtfenster'); probe.wrap(inner.lights as { update(...a: unknown[]): void }, 'update', 'light', 'Lichter');
    probe.wrap(ChainSim.prototype as unknown as { step(...a: unknown[]): void }, 'step', 'cloth', 'Stoff und Haar');
    // Die Stufe richtet sich nach der gezeichneten Szene: Nachbearbeitung und Hilfslinien des Editors haben ihre eigene
    probe.wrap(gl as unknown as { render(s: unknown, c: unknown): void }, 'render', ((s: unknown) => (s === scenePost() ? 'post' : s === kit.view.overlay ? 'editor' : 'draw')) as never, ((s: unknown) => (s === scenePost() ? 'Nachbearbeitung' : s === kit.view.overlay ? 'Hilfslinien' : 'Szene zeichnen')) as never, { before: ((s: unknown) => into(s === scenePost() ? 2 : 1)) as never, after: () => into(1) });
    const direct = gl.renderBufferDirect, listed = function (cam: THREE.Camera, scene: THREE.Scene, geo: THREE.BufferGeometry, mat: THREE.Material, obj: THREE.Object3D, group: unknown) {
      if (shot?.phase !== 'run' || !drawing) return direct.call(gl, cam, scene, geo, mat, obj, group as never); const r = gl.info.render, c = r.calls, t = r.triangles, i = shot.calls.length; timer.begin(frameNo, 3 + i); const at = performance.now(); direct.call(gl, cam, scene, geo, mat, obj, group as never); const cpu = performance.now() - at; timer.end(); shot.calls.push({ stage, object: obj, material: mat, geometry: geo, calls: r.calls - c, tris: r.triangles - t, cpu, gpu: NaN });
    } as typeof direct; gl.renderBufferDirect = listed; offs.push(() => { if (gl.renderBufferDirect === listed) gl.renderBufferDirect = direct; });
    probe.wrap(kit.view as unknown as { drawOverlay(): void }, 'drawOverlay', 'editor', 'Editor: Hilfslinien');
    const emit = kit.emit; probe.wrap(kit as unknown as { emit(t: string, e: unknown): void }, 'emit', 'editor', ((t: string) => `Editor: ${t}`) as never); const heard = kit.emit, told = ((t: 'frame', e: { dt: number; ms: number }) => { if (t === 'frame' && started) { measure(); heard.call(kit, t, e); started = false; } else heard.call(kit, t, e); }) as typeof kit.emit; kit.emit = told; offs.push(() => { if (kit.emit === told) kit.emit = emit; });
    World.lap = lap; offs.push(() => { World.lap = null; }); rebind();
    offs.push(kit.on('sim', (e) => { facts.events[e.type] = (facts.events[e.type] ?? 0) + 1; add('events', 1); })); offs.push(kit.on('world', (w) => { note(w ? `Neue Welt: ${w.map.regionId}` : 'Welt verlassen'); figures = new Set(); scan.forget(); gaps.length = 0; }));
    const w = kit.window as Window & typeof globalThis; if (w.PerformanceObserver?.supportedEntryTypes?.includes('long-animation-frame')) { const o = new w.PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { startTime: number; duration: number; styleAndLayoutStart: number; scripts: { invoker?: string; sourceURL?: string; sourceFunctionName?: string; duration: number }[] }[]) late.push({ t: e.startTime, ms: e.duration, style: e.styleAndLayoutStart ? Math.max(0, e.startTime + e.duration - e.styleAndLayoutStart) : 0, scripts: e.scripts.filter((s) => s.duration > 4 && !/^(FrameRequestCallback|Window\.requestAnimationFrame)/.test(s.invoker ?? '')).map((s) => ({ name: s.sourceFunctionName || s.invoker || s.sourceURL?.split('/').pop() || 'unbekannt', ms: s.duration })) }); if (late.length > 60) late = late.slice(-40); }); o.observe({ type: 'long-animation-frame' }); offs.push(() => o.disconnect()); }
    if (!timer.supported) fenced = new GpuMeter(gl.getContext() as WebGL2RenderingContext, (ms) => { fence = ms; });
  };
  let lapped = false; const lap = (part: string | null) => { if (!probe.on || !started) return; if (lapped) { probe.leave(); lapped = false; } if (part) { probe.enter(SECTION_INDEX[part === 'KI' ? 'ai' : 'sim'], part); lapped = true; if (part === 'Steuerung') add('steps', 1); } };
  /** Teile, die das Spiel beim Laden oder Stufenwechsel austauscht */
  const rebind = () => {
    const session = kit.app.session as object | null, { env, post } = kit.parts, fx = inner.fx, shadow = gl.shadowMap;
    if (session !== bound.session) { probe.release(bound.session); bound.session = session; probe.wrap(session as unknown as { update(...a: unknown[]): void }, 'update', 'sim', 'Welt'); }
    if (env !== bound.env) { probe.release(bound.env); bound.env = env; probe.wrap(env as unknown as { update(...a: unknown[]): void }, 'update', 'env', 'Umgebung'); }
    if (fx !== bound.fx) { probe.release(bound.fx); bound.fx = fx; probe.wrap(fx as { update(...a: unknown[]): void }, 'update', 'fx', 'Effekte'); }
    if (post !== bound.post) { probe.release(bound.post); bound.post = post as object; probe.wrap(post as { render(...a: unknown[]): void }, 'render', 'post', 'Bild zusammensetzen'); }
    if (shadow !== bound.shadow) { probe.release(bound.shadow); bound.shadow = shadow; let before = 1; probe.wrap(shadow as unknown as { render(...a: unknown[]): void }, 'render', 'shadow', 'Schatten', { before: () => { before = stage; into(0); }, after: () => into(before) }); }
  };

  // ------------------------------------------------------------ Bild für Bild
  const begin = () => {
    const now = performance.now(); if (start) close(now); start = now; started = true; frameNo = store.end; row.fill(0); for (const k of ['gpu', 'gpuShadow', 'gpuDraw', 'gpuPost'] as const) put(k, NaN); facts = NO_FACTS(); lapped = false; rebind(); probe.begin(now); if (!zero) zero = now;
  };
  let carry = { objects: NaN, heap: NaN }; const memory = new HeapSense();
  /** Zähler am Ende des Bildes, noch ehe der Editor sein Ereignis bekommt */
  const measure = () => {
    probe.enter(SECTION_INDEX.editor, 'Profiler'); const w = kit.world ?? kit.app.session, s = w?.state, mem = gl.info.memory, programs = gl.info.programs?.length ?? 0; timer.poll();
    put('textures', mem.textures); put('geometries', mem.geometries); put('programs', programs); if (seen.programs) { facts.programs = programs - seen.programs; facts.textures = mem.textures - seen.textures; facts.geometries = mem.geometries - seen.geometries; } Object.assign(seen, { programs, textures: mem.textures, geometries: mem.geometries });
    let foes = 0; if (s) for (const a of s.actors) if (a.team === 'foes' && !a.dead) foes++; put('actors', s?.actors.length ?? 0); put('foes', foes); put('things', s?.interactables.length ?? 0); put('shots', s?.projectiles.length ?? 0); put('zones', s?.zones.length ?? 0);
    const figs = kit.parts.stage.figs; if (figs.size !== figures.size || [...figs.keys()].some((k) => !figures.has(k))) { if (figures.size) for (const [id, f] of figs) if (!figures.has(id)) facts.figures.push(s?.actors.find((a) => a.id === id)?.name ?? f.who ?? 'Figur'); figures = new Set(figs.keys()); }
    const a = kit.audio as unknown as { player?: { active: readonly unknown[] }; utter?: { active: boolean } | null; loops?: { active: number }; decks?: Record<string, { decks?: { file: string; held: boolean; track: { paused: boolean; ended: boolean } | null; el: { paused: boolean; ended: boolean } }[] } | undefined> }; /* Einzelklänge und der Laut einer Person */ put('voices', (a.player?.active.length ?? 0) + (a.utter?.active ? 1 : 0)); let tracks = 0; for (const k in a.decks) for (const d of a.decks[k]?.decks ?? []) { const p = d.track ?? d.el; if (d.file && !d.held && !p.paused && !p.ended) tracks++; } put('tracks', tracks); put('loops', a.loops?.active ?? 0); put('particles', particles());
    if (frameNo % SELDOM === 0 || Number.isNaN(carry.objects)) { let n = 0; kit.parts.scene.traverse(() => { n++; }); carry.objects = n; const heap = memory.read(((kit.window.performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? NaN) / 1048576); if (heap < seen.heap - 2) facts.freed = seen.heap - heap; seen.heap = carry.heap = heap; } put('objects', carry.objects); put('heap', carry.heap);
    let net = NaN; try { net = kit.part<{ rate?: number }>('network').rate ?? NaN; } catch { /* Prüfstand fehlt */ } put('net', net); fenced?.after(performance.now()); scan.tick(performance.now()); if (shot?.phase === 'gpu' && performance.now() > shot.until) finishShot(); probe.leave();
  };
  /** lebende Teilchen der Effekte: Jeder Eintrag trägt Beginn und Dauer */
  let pool: { data: Float32Array; stride: number; geo: THREE.InstancedBufferGeometry; time: { value: number }; mesh: THREE.Object3D } | null = null;
  const particles = (): number => {
    if (!pool?.mesh.parent) { pool = null; if (frameNo % SELDOM) return 0; for (const o of kit.parts.scene.children) { const m = o as THREE.Mesh, g = m.geometry as THREE.InstancedBufferGeometry | undefined, a = g?.attributes?.a0 as unknown as { data?: { array: Float32Array; stride: number } } | undefined; if (a?.data && g!.attributes.a5) { pool = { data: a.data.array, stride: a.data.stride, geo: g!, time: (m.material as THREE.ShaderMaterial).uniforms.uFxT as { value: number }, mesh: m }; break; } } if (!pool) return 0; }
    if (!pool.mesh.visible) return 0; const { data, stride, geo, time } = pool; let n = 0; for (let i = 0, k = 0; i < geo.instanceCount; i++, k += stride) { const t = time.value - data[k + 3]!; if (t >= 0 && t < data[k + 7]!) n++; } return n;
  };
  /** Das vorige Bild ist zu Ende: Erst jetzt steht fest, wie lange es stand. */
  const close = (now: number) => {
    const gap = now - start, outer = outside?.() ?? 0; probe.add('editor', Math.min(outer, Math.max(0, gap))); let game = 0; for (const s of SECTIONS) { const v = probe.totals[SECTION_INDEX[s.key]]!; put(s.key, v); if (s.key !== 'editor') game += v; }
    put('t', (start - zero) / 1000); put('gap', gap); put('game', game); put('wait', Math.max(0, gap - game - probe.totals[SECTION_INDEX.editor]!)); if (gap > GAP_MAX) { note(`${(gap / 1000).toFixed(1).replace('.', ',')} s ohne Bild`); return; }
    const i = store.end; store.push(row); if (rec) { for (let c = 0; c < row.length; c++) rec.cols[c]!.push(row[c]!); if (rec.cols[0]!.length >= MAX_FRAMES) { const full = part.stop(); filled = full; tell('record'); } }
    const list = probe.take(); if (rec && after > 0) { after--; rec.spans[i - rec.from] = list; } /* auch die Nachbarn eines Rucklers */ spans.set(i, list); if (spans.size > SPAN_KEEP) spans.delete(spans.keys().next().value!);
    const warm = gaps.length > 20, mid = warm ? quantile([...gaps].sort((a, b) => a - b), 0.5) : Infinity; if (warm && isHitch(gap, mid)) {
      for (const l of late) if (l.t < now && l.t + l.ms > start) { facts.style += l.style; facts.scripts.push(...l.scripts); } for (const s of SECTIONS) facts.usual[s.key] = usual[F[s.key]]!; facts.usual.wait = usual[F.wait]!; facts.usual.gpu = usual[F.gpu]!; for (const n of notes) if (n.i === i) facts.notes.push(n.text);
      const h: Hitch = { i, t: row[F.t]!, gap, causes: explain((k) => row[F[k]]!, facts), events: { ...facts.events } }; hitches.push(h); if (hitches.length > 200) hitches.shift(); if (rec && i >= rec.from) { const at = i - rec.from; rec.hitches.push({ ...h, i: at, t: h.t - rec.t0 }); if (rec.hitches.length <= 200) { for (let k = Math.max(0, at - 2); k < at; k++) { const l = spans.get(rec.from + k); if (l) rec.spans[k] = l; } rec.spans[at] = list; after = 2; } } tell('hitch');
    } else for (let c = 0; c < usual.length; c++) { const v = row[c]!; if (Number.isFinite(v)) usual[c] = usual[c]! + (v - usual[c]!) * 0.1; }
    gaps.push(gap); if (gaps.length > 60) gaps.shift();
  };
  const note = (text: string) => { const t = start ? (performance.now() - zero) / 1000 : 0; notes.push({ i: store.end, t, text }); if (notes.length > 200) notes.shift(); if (rec) rec.notes.push({ t: t - rec.t0, text }); };
  const finishShot = () => { const s = shot; if (!s) return; shot = null; for (const c of s.calls) if (Number.isNaN(c.gpu)) c.gpu = 0; try { s.done(scan.report(s.frame, s.calls, timer.supported)); } catch (e) { s.fail(e as Error); } };
  let filled: Recording | null = null, outside: (() => number) | null = null;
  const place = () => { const id = (kit.world ?? kit.app.session)?.map?.regionId; return !id ? 'Hauptmenü' : id === 'hub' ? 'Zuflucht' : kit.catalog.regions.find((r) => r.id === id)?.name ?? id; };
  const wait = (ms: number) => new Promise<void>((ok) => { const from = performance.now(), t = setInterval(() => { if (stopTest || performance.now() - from > ms) { clearInterval(t); ok(); } }, 50); });

  const part: ProfilerPart = {
    get on() { return users > 0; }, frames: store, get hitches() { return hitches; }, limits: { ...DEFAULT_LIMITS }, scan, get testing() { return testing; }, get outside() { return outside; }, set outside(f) { outside = f; },
    listen(fn) { ears.add(fn); return () => { ears.delete(fn); }; },
    watch() { if (!users++) { gaps.length = 0; start = 0; started = false; outside?.(); attach(); probe.on = true; } let left = true; return () => { if (!left) return; left = false; if (--users) return; probe.on = false; started = false; start = 0; drawing = false; for (const f of offs.splice(0).reverse()) f(); probe.release('all'); bound = { session: null, env: null, fx: null, post: null, shadow: null }; timer.end(); if (shot) { const s = shot; shot = null; s.fail(new Error('Die Messung wurde beendet.')); } }; },
    summary(seconds = 10) { const e = store.end; let a = e, t = 0; while (a > store.first && t < seconds * 1000) t += store.get('gap', --a); return summarize(store, part.limits, a, e); },
    get recording() { return rec ? { seconds: rec.cols[F.gap]!.reduce((a, b) => a + b, 0) / 1000, frames: rec.cols[0]!.length } : null; },
    start(name) { if (rec) throw new Error('Es läuft schon eine Aufnahme.'); recOff = part.watch(); /* läuft weiter, wenn das Fenster zugeht */ filled = null; rec = { name: name ?? '', from: store.end, at: Date.now(), cols: COLUMNS.map(() => []), hitches: [], spans: {}, notes: [], place: place(), start: kit.where(), t0: zero ? (performance.now() - zero) / 1000 : 0 }; tell('record'); },
    stop() {
      if (filled) { const r = filled; filled = null; return r; } const r = rec; if (!r) throw new Error('Es läuft keine Aufnahme.'); rec = null; recOff?.(); recOff = null; const n = r.cols[0]!.length; tell('record'); if (!n) throw new Error('Die Aufnahme enthält noch kein Bild.');
      const t0 = r.cols[F.t]![0]!, frames = r.cols.map((c, k) => c.map((v) => (k === F.t ? v - t0 : v)).map((v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : (null as unknown as number)))), shift = t0 - r.t0;
      return { app: 'eclipse-profil', v: 1, id: '', name: r.name || `${r.place}, ${new Date(r.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`, at: r.at, place: r.place, start: r.start, seconds: Math.round(r.cols[F.gap]!.reduce((a, b) => a + b, 0)) / 1000, device: part.device(), setup: part.setup(), limits: { ...part.limits }, keys: [...COLUMNS], frames, hitches: r.hitches.map((h) => ({ ...h, t: h.t - shift })), spans: Object.fromEntries(Object.entries(r.spans).map(([k, l]) => [k, l.map((s): SpanRow => [s[0], Math.round(s[1] * 1000) / 1000, Math.round(s[2] * 1000) / 1000, s[3], s[4]])])), notes: r.notes.map((x) => ({ ...x, t: x.t - shift })) };
    },
    mark: note, get gpu() { return { supported: timer.supported, why: timer.why, fence }; },
    get heap() { return { live: memory.live, why: memory.why }; },
    detail(i) { if (i < store.first || i >= store.end) return null; return { i, row: Object.fromEntries(COLUMNS.map((k) => [k, store.get(k, i)])) as Record<ColumnKey, number>, spans: spans.get(i) ?? null, hitch: hitches.find((h) => h.i === i) ?? null }; },
    capture() { if (shot) return Promise.reject(new Error('Es wird schon ein Bild untersucht.')); const off = part.watch(); return new Promise<SceneReport>((ok, no) => { const over = setTimeout(() => { if (shot?.phase === 'wait') { shot = null; no(new Error('Es wird gerade nichts gezeichnet. Ist das Spiel sichtbar?')); } }, 4000); shot = { calls: [], stage: 1, done: (r) => { clearTimeout(over); ok(r); }, fail: (e) => { clearTimeout(over); no(e); }, phase: 'wait', frame: -1, until: 0 }; }).finally(off); },
    async tiers(o) {
      if (testing) throw new Error('Der Stufentest läuft schon.'); if (!kit.app.session) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); testing = true; stopTest = false; const off = part.watch(), was = { phone: inner.phone, paused: kit.clock.paused }, out: TierRow[] = [], settings = kit.app.profile.settings, use = (quality: string) => kit.render.applySettings({ ...settings, quality: quality as typeof settings.quality });
      const names: Record<Tier, string> = { low: 'Niedrig', medium: 'Mittel', high: 'Hoch' }; try {
        if (o.still) kit.clock.paused = true; if (o.phone) inner.phone = 'strong';
        for (const [k, tier] of o.tiers.entries()) {
          if (stopTest) break; o.progress?.(`${names[tier]}: umbauen`, k / o.tiers.length); inner.choice = null; if (inner.q.tier === tier) inner.setTier(tier === 'low' ? 'medium' : 'low'); /* sonst bliebe die alte Fassung derselben Stufe stehen */ use(tier); await wait(1800); if (stopTest) break;
          o.progress?.(`${names[tier]}: messen`, (k + 0.4) / o.tiers.length); const from = store.end; await wait(o.seconds * 1000); if (stopTest) break; await wait(200); if (store.end - from < 2) throw new Error('Es wird gerade nichts gezeichnet. Ist das Spiel sichtbar?'); const c = gl.domElement, r = kit.render.perf.pixelRatio; out.push({ tier, label: names[tier], phone: inner.phone, summary: summarize(store, part.limits, from), pixelRatio: r, width: Math.round(c.clientWidth * r), height: Math.round(c.clientHeight * r) });
        }
      } finally { inner.phone = was.phone; inner.choice = null; const q = settings.quality === 'auto' ? inner.q.tier : settings.quality; if (o.phone) inner.setTier(q === 'low' ? 'medium' : 'low'); use(settings.quality); kit.clock.paused = was.paused; testing = false; off(); gaps.length = 0; } return out;
    },
    cancel() { stopTest = true; },
    setup: () => ({ tier: kit.render.perf.tier, auto: kit.app.profile.settings.quality === 'auto', pixelRatio: Math.round(kit.render.perf.pixelRatio * 100) / 100, gpuTimer: timer.supported ? 'verfügbar' : timer.why }),
    device() { const d = deviceInfo(gl.getContext() as WebGL2RenderingContext), c = gl.domElement, ua = navigator.userAgent; return { gpu: d.gpu, cores: d.cores, dpr: devicePixelRatio, width: c.clientWidth, height: c.clientHeight, browser: /Edg\/(\d+)/.exec(ua) ? `Edge ${RegExp.$1}` : /Chrome\/(\d+)/.exec(ua) ? `Chrome ${RegExp.$1}` : /Firefox\/(\d+)/.exec(ua) ? `Firefox ${RegExp.$1}` : /Version\/([\d.]+).*Safari/.exec(ua) ? `Safari ${RegExp.$1}` : 'unbekannt' }; },
  };
  let recOff: (() => void) | null = null; return part;
};
