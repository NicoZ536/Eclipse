/**
 * Spielteil des Cutscene Editors: spielt den bearbeiteten Film in der echten Filmbühne, springt an jede Stelle und zeigt Kamerafahrt und Darsteller zum Anfassen.
 * Bild, Balken, Untertitel, Blenden und Ton kommen vom Filmsystem des Spiels; hier läuft nur die Uhr anders.
 */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../contracts/film';
import type { ClassId } from '../../../contracts/ids';
import { partyOf } from '../../../app/chapterFilm';
import { previewCast } from '../../../app/filmPreview';
import { MANIFEST } from '../../../audio/manifest';
import { infoOf } from '../../../audio/mix';
import { personOf } from '../../../audio/utter';
import { packFiles } from '../../../pack/files';
import { cameraAt } from '../../../film/camera';
import { barsFor } from '../../../film/frame';
import { type Deck, makeDeck, theDeck } from '../../../film/deck';
import { FILM_PARTS, whenScript } from '../../../film/late';
import '../../../film/morning';
import { SCRIPTS, camOf, cutAt } from '../../../film/script';
import { ORDER } from '../../../pack/motion/skeleton';
import { Hull } from '../../../pack/motion/reels';
import { DRIFTS, moods, partsOf } from '../../../pack/motion/troupe';
import { type Format, type P3, type Reel, isOwn } from '../../../pack/shape/cutscenes';
import type { Prop } from '../../../pack/shape/clips';
import { valuesAt } from '../../../pack/shape/keys';
import { filmsOf } from '../../../pack/view/cutscenes';
import type { BackdropScene } from '../../../render/backdrop';
import type { Deps, FilmStage } from '../../../render/film/stage';
import { FilmScene, films } from '../../../render/film/film';
import type { Steps } from '../../../render/figures/core/tables';
import type { FilmSet } from '../../../render/film/sets/common';
import { THEMES } from '../../../render/environment/theme';
import { PropDefs } from '../../../render/props/kit';
import { PLAN_PARTS, kindsOf } from '../../../render/props/plans';
import { createFilmScreen, type FilmScreen } from '../../../ui/film';
import type { Kit } from '../../game/kit';
import type { ViewPointer, ViewTool } from '../../game/view';
import { Handles, type Frame, type Tool } from '../animation/game/handles';
import type { AnimPart } from '../animation/game';
import { angles } from '../animation/game';
import { FILMS, SETS } from './game/names';
import { type Grip, PathView } from './game/path';

export interface FilmInfo { id: string; name: string; when: string }
export interface CutSource { film: string; cut: string; set: string; dur: number; name: string }
/** Gewünschtes Vorschaubild: Filmzeit und die Kennung, unter der es zurückkommt */ export interface StillWish { key: string; t: number }
export interface PartInfo { ref: string; name: string; figure: string | null }
export type CutNews = 'tick' | 'state' | 'edit' | 'pick' | 'closed';
/** Änderung aus dem Bild: Kamerapunkt oder Lage eines Darstellers */
export type CutEdit = { kind: 'cam'; grip: Grip; to: P3 } | { kind: 'role'; id: string; prop: Prop; v: number[] };
export interface CutPart {
  films(): FilmInfo[]; setName(id: string): string; /** Original eines Films; lädt ihn, wenn nötig */ load(id: string): Promise<Reel>; loadAll(): Promise<void>; sources(): CutSource[];
  readonly id: string | null; open(id: string, reel: Reel): void; /** neuer Stand des Films */ update(reel: Reel): void; close(): void; readonly busy: string; readonly failed: Record<string, string>;
  readonly t: number; seek(t: number): void; readonly playing: boolean; play(on: boolean): void; speed: number; loop: boolean; range: [number, number] | null; sound: boolean; frame: boolean; format: Format;
  /** eigene Kamera statt der des Films */ free: boolean; readonly aspect: number; pose(): { p: P3; l: P3; fov: number }; look(): void; tool: Tool;
  picked: { cam: Grip | null; role: string | null }; readonly edits: { list: CutEdit[]; phase: 'begin' | 'live' | 'end' | 'cancel' }; /** Werte einer Rolle, wie sie jetzt gelten */ value(id: string, prop: Prop): number[];
  /** im Bild angeklickter Teil des Schauplatzes, den noch keine Spur bewegt */ readonly offered: PartInfo | null; parts(): PartInfo[]; props(): { id: string; name: string }[]; themes(): string[]; moods(): { id: string; name: string; sky: string[] }[]; /** wessen kurze Laute eine Figur macht; null = keine */ voiceFor(figure: string): string | null; drifts(): { id: string; name: string; color: string }[]; voices(): string[]; sounds(): string[]; tracks(): string[]; beds(): string[]; voiceLength(name: string): Promise<number>; hear(kind: 'voice' | 'sound', name: string): void;
  cast: ClassId | 'party'; /** Film im echten Ablauf zeigen: mit Ton, Balken und Überspringen, danach geht das Spiel weiter */ run(id: string): Promise<string>; regions(): { id: string; name: string }[]; here(): { region: string; x: number; z: number } | null; on(fn: (n: CutNews) => void): () => void;
  /** Macht im Leerlauf kleine Bilder an diesen Filmzeiten. Bild und Abspielkopf bleiben stehen, jede Bedienung geht vor; danach geht es von selbst weiter. Ein neuer Auftrag ersetzt den alten. */ stills(list: readonly StillWish[], done: (key: string, picture: string) => void): void; /** entstehen gerade welche? */ readonly shooting: boolean;
}
interface Host { back: BackdropScene | null; deps: Deps; filmSteps(s: BackdropScene): Steps; post?: { theme(t: unknown): void }; gl: THREE.WebGLRenderer; env: { theme: { exposure: number } } | null }
const STEP = 1 / 30, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), e = new THREE.Euler(), arr = (x: THREE.Vector3): P3 => [r3(x.x), r3(x.y), r3(x.z)], r3 = (x: number) => Math.round(x * 1000) / 1000;
const FACES: Record<string, string> = { film_karhaz: 'Fürst Karhaz', film_captain: 'Hauptmann', film_guard: 'Wache', film_keeper: 'Wärter', film_runa: 'Runa', film_stag: 'Hirsch', film_townswoman: 'Städterin', film_ash_tyrant: 'Aschetyrann', npc_cat_kuschel: 'Kuschel', npc_cat_gizmo: 'Gizmo' };

export default (kit: Kit): CutPart => {
  const { reels, cues } = filmsOf(kit), host = kit.render as unknown as Host, ears = new Set<(n: CutNews) => void>(), tell = (n: CutNews) => { for (const f of [...ears]) f(n); }, anim = () => kit.part<AnimPart>('animation');
  let id: string | null = null, reel: Reel | null = null, scene: FilmScene | null = null, deck: Deck | null = null, screen: FilmScreen | null = null, box: HTMLElement | null = null, playing = false, t = 0, busy = '', wait = 0, aspect = 1.78, last = 0, builder: Steps | null = null, sig = '', job: Generator<void, void> | null = null, quietFor = 0, stale = false, wantLast: number | null = null, shot = false;
  let held: { back: BackdropScene | null; paused: boolean; free: boolean; pose: Kit['view']['pose']; near: number; far: number; ui: string } | null = null; const picked: { cam: Grip | null; role: string | null } = { cam: null, role: null }, edits: CutPart['edits'] = { list: [], phase: 'end' }, path = new PathView(kit);
  const tone = () => kit.audio.film?.() ?? null, cam = () => scene!.st.camera, stage = (): FilmStage => scene!.st;

  // ---- Bild
  const sync = () => { const a = cam(), b = kit.view.camera; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.fov = a.fov; b.near = a.near; b.far = a.far; b.aspect = a.aspect; b.projectionMatrix.copy(a.projectionMatrix); b.projectionMatrixInverse.copy(a.projectionMatrixInverse); b.updateMatrixWorld(true); };
  /** Freie Kamera: Bühne, Himmel und Feinheit der Figuren richten sich nach ihr. */
  const fly = () => { const c = cam(), p = kit.view.pose; c.position.set(p.x, p.y, p.z); c.up.copy(UP); c.lookAt(v.copy(c.position).add(kit.view.forward(new THREE.Vector3()))); c.fov = p.fov; c.aspect = aspect; c.updateProjectionMatrix(); stage().settle(deck!.clock.live); };
  const draw = (dt: number) => { const k = deck!; scene!.show(k, dt, aspect); if (kit.view.free) fly(); sync(); overlay(); if (screen && box) { box.style.visibility = kit.view.free || !part.frame ? 'hidden' : 'visible'; screen.frame(k, 0); } };
  /** Spielt den Schauplatz ab seinem Anfang bis `to` durch: Gang, Stoff und Truppe stehen danach genau wie beim Abspielen. */
  function* exact(to: number, slice = 160): Generator<void, void> {
    const k = deck!, s = k.script, c = cutAt(s, to); if (!c) return; const run = s.cuts.filter((x) => x.set === c.set && x.at <= c.at); let from = c; for (const x of run.reverse()) if (Math.abs(x.at + x.dur - from.at) < 0.02) from = x; (scene as unknown as { cut: unknown }).cut = null; reels.troupeOf(stage())?.rewind(); let n = performance.now();
    for (let a = from.at; a < to - 1e-4; a += STEP) { k.clock.seek(a); scene!.show(k, STEP, aspect); if (performance.now() - n > slice) { yield; n = performance.now(); } } k.clock.seek(to); scene!.show(k, STEP, aspect);
  }
  function* settle(): Generator<void, void> { const to = t; yield* exact(to); const need = reels.fades.need(reels); if (need !== null) { yield* exact(need); wantLast = need; shot = false; yield; while (!shot) yield; wantLast = null; yield* exact(to); } }
  const later = () => { job = null; wantLast = null; stale = true; quietFor = 0; calm = 0; };

  // ---- Vorschaubilder: dieselbe Bühne spielt sie hinter einem Standbild durch, eine zweite kostete zu viel Speicher
  let wish: { list: StillWish[]; done(key: string, picture: string): void } | null = null, shots: Generator<void, void> | null = null, cover: HTMLCanvasElement | null = null, covering = false, snap: ((picture: HTMLCanvasElement) => void) | null = null, calm = 0, partsNow: PartInfo[] | null = null;
  /** Bild der laufenden Überblendung: Es liegt über dem Standbild und flackerte beim Durchspielen */ const melting = () => box?.querySelector<HTMLCanvasElement>('.film > canvas') ?? null;
  const uncover = () => { const m = melting(); if (m) m.style.visibility = ''; cover?.remove(); cover = null; covering = false; snap = null; partsNow = null; };
  /** Bedienung geht vor. `exactly`: Die Bühne steht sofort wieder an der Stelle des Abspielkopfs, etwa weil jemand ins Bild klickt */
  function drop(exactly = false) { calm = 0; if (!shots) return; shots = null; uncover(); if (exactly && deck && scene) { for (const _ of exact(t)); sync(); overlay(); } else later(); }
  /** Das gezeigte Bild samt Anfassern bleibt als Standbild stehen, solange die Bühne dahinter arbeitet. */
  kit.on('frame', () => { if (!covering || cover || !box) return; const from = kit.parts.gl.domElement, c = document.createElement('canvas'); c.width = from.width; c.height = from.height; const g = c.getContext('2d', { alpha: false })!, m = melting(); g.drawImage(from, 0, 0); if (m) { g.globalAlpha = Number(m.style.opacity) || 0; g.drawImage(m, 0, 0, c.width, c.height); m.style.visibility = 'hidden'; } c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; box.before(c); cover = c; });
  /** Bild ohne die schwarzen Balken, 16 zu 9; Hochkantes steht vor Schwarz */
  const small = (p: HTMLCanvasElement): string => { const c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false })!, b = barsFor(aspect), y = b.top * p.height, h = p.height * (1 - b.top - b.bottom), W = (c.width = 256), H = (c.height = 144), k = part.format === 'tall' ? Math.min(W / p.width, H / h) : Math.max(W / p.width, H / h); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, y, p.width, h, (W - p.width * k) / 2, (H - h * k) / 2, p.width * k, h * k); return c.toDataURL('image/jpeg', 0.82); };
  function* shoot(): Generator<void, void> {
    const w = wish!, k = deck!, s = k.script; partsNow = part.parts(); covering = true; while (!cover) yield; let at = NaN, n = performance.now(), begun = -1; const go = (to: number) => { k.clock.seek(to); scene!.show(k, STEP, aspect); };
    for (const x of [...w.list].sort((a, b) => a.t - b.t)) {
      const c = cutAt(s, x.t); if (!c) continue; let from = c; for (const y of s.cuts.filter((y) => y.set === c.set && y.at <= c.at).reverse()) if (Math.abs(y.at + y.dur - from.at) < 0.02) from = y;
      if (from.at !== begun || !(at <= x.t)) { begun = at = from.at; (scene as unknown as { cut: unknown }).cut = null; reels.troupeOf(stage())?.rewind(); }
      for (; at < x.t - 1e-4; at += STEP) { go(at); if (performance.now() - n > 12) { yield; n = performance.now(); } } go((at = x.t));
      let took = false; snap = (p) => { took = true; const pic = small(p); w.list = w.list.filter((y) => y !== x); w.done(x.key, pic); }; while (!took) yield; n = performance.now();
    }
    for (const _ of exact(t, 12)) yield; if (!w.list.length && wish === w) wish = null;
  }
  const picture: BackdropScene = { film: true, get scene() { return scene!.scene; }, get camera() { return cam(); }, get theme() { return scene?.theme ?? THEMES.hub; }, update, drawn(p) { if (shots) { /* Die Überblendung merkt sich sonst ein Bild von anderswo */ const f = snap; snap = null; f?.(p); return; } scene?.drawn(p); shot = true; }, dispose() { if (held) { held.back = null; leave(); tell('closed'); } } };
  function update(_dt: number, asp: number) {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; aspect = asp; const k = deck!, s = scene!;
    if (!s.built && !s.failed) { busy = 'Schauplätze werden gebaut …'; s.step(playing ? 26 : 60); if (!s.built) { tell('state'); return; } } if (s.failed) { busy = 'Dieser Film ließ sich nicht aufbauen.'; tell('state'); return; } if (k.stage !== 'ready') { k.stage = 'ready'; k.rolling = true; k.lift = k.script.hold; later(); }
    const crew = reels.troupe(stage(), k.cast); if (reel && crew.lacks(reel.roles) && !builder) builder = crew.build(reel.roles); if (builder) { busy = 'Darsteller werden gebaut …'; const end = performance.now() + 50; for (;;) { const r = builder.next(); if (r.done) { builder = null; later(); break; } if (r.value === 'wait' || performance.now() > end) break; } } else if (busy) { busy = ''; tell('state'); }
    if (shots) { if (builder || busy || kit.view.free || playing) drop(); else { try { if (shots.next().done) { shots = null; uncover(); sync(); } } catch (x) { /* ein Schauplatz, der sich nicht durchspielen lässt, hat eben kein Bild */ console.warn('Vorschaubilder', x); wish = null; drop(); } if (deck) deckAt(t); if (shots) return; } }
    if (playing && !builder) { step(dt); draw(dt * part.speed); return; }
    if (job) { const r = job.next(); if (r.done) job = null; } else if (stale && (quietFor += dt) > 0.12) { stale = false; job = settle(); const r = job.next(); if (r.done) job = null; }
    if (job) { if (kit.view.free) fly(); sync(); overlay(); if (wantLast === null) deckAt(t); return; } deckAt(t); draw(0);
    if (wish?.list.length && !stale && !builder && !busy && !kit.view.free && (calm += dt) > 0.5) shots = shoot();
  }
  const deckAt = (x: number) => { deck!.clock.t = x; if (box && screen) screen.frame(deck!, 0); };
  /** Ein Bild weiter; mit Ton führt dessen Uhr */
  function step(dt: number) {
    const k = deck!, tn = tone(); if (wait > 0) { wait -= dt; if (tn?.ready || wait <= 0) { wait = 0; tn?.start(t); } return; } const from = t, sound = part.sound && part.speed === 1 ? tn?.time() ?? null : null; let to = t + dt * part.speed; if (sound !== null) { const d = sound - to; if (Math.abs(d) < 0.35) to = Math.max(t, to + d * Math.min(1, dt * 5)); else if (d > 0) to = sound; }
    const [a, b] = part.range ?? [0, k.script.dur]; if (to >= b) { if (part.loop) { t = a; hush(); later(); play(true); tell('tick'); return; } t = b; k.clock.seek(b); play(false); tell('tick'); return; } t = to; k.clock.t = t; k.clock.live = from + (to - from); tell('tick');
  }
  const hush = () => tone()?.stop(0.12);
  function play(on: boolean) {
    if (!deck) return; drop(); if (!on) { if (playing) hush(); playing = false; wait = 0; tell('state'); return; } const [a, b] = part.range ?? [0, deck.script.dur]; if (t >= b - 0.02 || t < a) { t = a; later(); } if (stale || job) { stale = false; const j = job ?? exact(t); job = null; wantLast = null; for (const _ of j) if (wantLast !== null) break; if (deck) deck.clock.seek(t); } playing = true;
    if (part.sound && part.speed === 1) { kit.audio.unlock(); const tn = tone(); tn?.stop(0); tn?.prepare(id as FilmId); wait = 1.5; } else hush(); tell('state');
  }

  // ---- Öffnen und schließen
  const party = (): FilmCast => (part.cast === 'party' ? (kit.session && partyOf(kit.session)) || previewCast('guardian') : previewCast(part.cast));
  function build() { drop(); wish = null; scene?.dispose(); films.drop(); scene = new FilmScene(id as FilmId, party(), host.deps); scene.compile = () => host.filmSteps(scene!); deck = makeDeck(id as FilmId, scene.cast); deck.zoom = 1; theDeck.now = deck; builder = null; job = null; sig = shape(); }
  /** Schauplätze, die der Film braucht: Ändern sie sich, wird die Bühne neu gebaut. */ const shape = () => JSON.stringify([id, part.cast, [...new Set(SCRIPTS[id as FilmId]?.cuts.map((c) => c.set) ?? [])].sort()]);
  function enter() {
    if (held) return; if (anim().showing) anim().close(); const w = kit.view, ui = kit.ui.style; held = { back: host.back, paused: kit.clock.paused, free: w.free, pose: { ...w.pose }, near: w.camera.near, far: w.camera.far, ui: ui.opacity }; kit.clock.paused = true; ui.opacity = '0'; cues.quiet = true; w.free = false; box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;pointer-events:none'; document.body.append(box); screen = createFilmScreen(box); screen.open({ subtitles: () => true, onSkip: () => false });
    /* Der Filmschirm soll zeigen, aber keine Eingaben fangen: Jenseits der Übergabe gibt er sie frei. */ const d = makeDeck('laterne', previewCast('guardian')); d.rolling = true; d.script = { ...d.script, handover: 0, captions: [], veils: [] }; d.clock.seek(1); screen.frame(d, 0); w.tools.unshift(tools); last = performance.now();
  }
  function leave() {
    const h = held; if (!h) return; held = null; playing = false; hush(); shots = null; wish = null; uncover(); const w = kit.view, i = w.tools.indexOf(tools); if (i >= 0) w.tools.splice(i, 1); path.wipe(); handles.dispose(); screen?.close(); screen = null; box?.remove(); box = null; theDeck.now = null; const s = scene; scene = null; deck = null; builder = null; job = null; id = null; reel = null; picked.cam = null; picked.role = null; offered = null; reels.preview(null); cues.quiet = false;
    if (host.back === picture) { host.back = h.back; const th = h.back?.theme ?? host.env?.theme; if (th) { host.post?.theme(th); host.gl.toneMappingExposure = (th as { exposure: number }).exposure; } } s?.dispose(); kit.clock.paused = h.paused; kit.ui.style.opacity = h.ui; w.free = h.free; Object.assign(w.pose, h.pose); Object.assign(w.camera, { near: h.near, far: h.far }); w.camera.updateProjectionMatrix();
  }

  // ---- Anfassen
  const cutNow = () => (deck && reel ? cutAt(deck.script, t) : null), docNow = () => { const c = cutNow(); return c ? reel!.cuts.find((x) => x.id === c.id) ?? null : null; };
  const hull = (): { key: string; inner: FilmSet } | null => { const c = cutNow(), s = c && (scene as unknown as { sets: Map<string, FilmSet> } | null)?.sets.get(c.set); return s instanceof Hull ? s : null; };
  const role = (x: string | null) => (x ? reel?.roles.find((r) => r.id === x) ?? null : null), rootOf = (x: string | null): THREE.Object3D | null => { const r = role(x); if (!r || !scene) return null; if (r.kind !== 'part') return reels.troupeOf(stage())?.rootOf(r.id) ?? null; const h = hull(), cut = r.ref.lastIndexOf('|'); if (!h || r.ref.slice(0, cut) !== h.key) return null; const l = partsOf(h.inner); return (r.ref[cut + 1] === 'p' ? l.figures : l.things)[Number(r.ref.slice(cut + 2))]?.o ?? null; };
  const send = (phase: CutPart['edits']['phase'], list: CutEdit[]) => { calm = 0; edits.phase = phase; edits.list = list; tell('edit'); }; let start: number[] = [], grip0: THREE.Vector3 | null = null, turn0 = new THREE.Quaternion();
  const handles = new Handles(kit, {
    rig: () => null, pick: () => {}, begin() { const r = role(picked.role); start = r ? part.value(r.id, part.tool === 'rot' ? 'rot' : 'pos') : []; turn0 = new THREE.Quaternion().setFromEuler(e.set(...(start.map((x) => (x * Math.PI) / 180) as [number, number, number]), ORDER)); grip0 = picked.cam ? path.at()?.clone() ?? null : null; send('begin', []); },
    turn(_b, by) { const r = role(picked.role); if (r) send('live', [{ kind: 'role', id: r.id, prop: 'rot', v: angles(turn0.clone().multiply(by), start).map((x) => Math.round(x * 100) / 100) }]); }, move(_b, by) { if (picked.cam && grip0) send('live', [{ kind: 'cam', grip: picked.cam, to: arr(grip0.clone().add(by)) }]); else if (picked.role) send('live', [{ kind: 'role', id: picked.role, prop: 'pos', v: start.map((x, i) => r3(x + by.getComponent(i))) }]); },
    reach: () => {}, end(canceled) { send(canceled ? 'cancel' : 'end', edits.list); }, orbit: () => null, edits: () => true,
    frame(): Frame | null { if (!scene) return null; if (picked.cam && kit.view.free) { const p = path.at(); return p ? { p: p.clone(), q: new THREE.Quaternion() } : null; } const o = rootOf(picked.role); if (!o) return null; o.updateWorldMatrix(true, false); return { p: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), q: part.tool === 'rot' ? o.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion() }; },
  }, 'cutscene');
  function overlay() {
    const c = cutNow(), doc = docNow(); path.picked = picked.cam; if (c && doc && kit.view.free) path.set(camOf(c), part.format, c.dur, t - c.at); else path.wipe(); handles.tool = picked.cam ? 'pos' : part.tool; handles.update();
  }
  let mine: { grip: Grip; plane: THREE.Plane; from: THREE.Vector3; at: THREE.Vector3; moved: boolean; x: number; y: number } | null = null, passed = false;
  /** Was liegt unter der Maus? Figuren zählen mit ihrem Umriss, Kulissenteile mit ihrem Netz. */
  function pickAt(p: ViewPointer): { role?: string; part?: PartInfo } | null {
    const h = hull(); if (!scene || !h || !reel) return null; let best: { role?: string; part?: PartInfo } | null = null, far = Infinity; const eye = kit.view.camera.position;
    const body = (o: THREE.Object3D, S: { p: THREE.Vector3[]; n: number }) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < S.n; i++) { v.copy(S.p[i]!).applyMatrix4(o.matrixWorld); const s = kit.view.project(v.x, v.y, v.z); if (!s.visible) return false; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); } return p.x > x0 - 8 && p.x < x1 + 8 && p.y > y0 - 12 && p.y < y1 + 6; }, take = (o: THREE.Object3D, x: typeof best, d = eye.distanceTo(o.position)) => { if (d < far) { far = d; best = x; } };
    const ray = new THREE.Raycaster(p.ray.origin, p.ray.direction), solid = (o: THREE.Object3D): number | null => { const b = new THREE.Box3().setFromObject(o); if (b.isEmpty() || b.getSize(v).length() > 16) return null; return ray.intersectObject(o, true).find((x) => (x.object as THREE.Mesh).isMesh && !(x.object as THREE.InstancedMesh).isInstancedMesh)?.distance ?? null; };
    const taken = new Set(reel.roles.filter((r) => r.kind === 'part').map((r) => r.ref)), crew = reels.troupeOf(stage()); for (const r of reel.roles) { if (r.kind === 'part') { const o = rootOf(r.id), info = partsOf(h.inner).figures.find((f) => f.o === o); if (o && (info?.fig ? body(o, info.fig.S) : solid(o) !== null)) take(o, { role: r.id }); continue; } const o = crew?.rootOf(r.id); if (!o) continue; const f = crew!.figureOf(r.id), d = f ? null : r.kind === 'lamp' ? null : solid(o); if (f ? body(o, f.S) : r.kind === 'lamp' ? (() => { const s = kit.view.project(o.position.x, o.position.y, o.position.z); return Math.hypot(s.x - p.x, s.y - p.y) < 16; })() : d !== null) take(o, { role: r.id }, d ?? undefined); }
    const l = partsOf(h.inner), list = part.parts(); l.figures.forEach((f, i) => { const ref = `${h.key}|p${i}`; if (!taken.has(ref) && seen(f.o) && f.fig && body(f.o, f.fig.S)) take(f.o, { part: list.find((x) => x.ref === ref)! }); }); if (!best) l.things.forEach((f, i) => { const ref = `${h.key}|c${i}`; if (taken.has(ref) || !seen(f.o)) return; const d = solid(f.o); if (d !== null) take(f.o, { part: list.find((x) => x.ref === ref)! }, d); }); return best;
  }
  const seen = (o: THREE.Object3D | null): boolean => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }; /** zuletzt im Bild getroffener, noch unberührter Teil des Schauplatzes */ let offered: PartInfo | null = null;
  const tools: ViewTool = {
    down(p) {
      if (!scene?.built) return true; drop(true); passed = false; if (handles.over(p.x, p.y)) { passed = true; return handles.down(p); } const g = kit.view.free ? path.hit(p.x, p.y) : null; if (g) { picked.cam = g; picked.role = null; const at = path.place(g).clone(), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(kit.view.camera.getWorldDirection(new THREE.Vector3()), at); mine = { grip: g, plane, at, from: p.ray.intersectPlane(plane, new THREE.Vector3()) ?? at.clone(), moved: false, x: p.x, y: p.y }; tell('pick'); return true; }
      const hit = pickAt(p); picked.cam = null; picked.role = hit?.role ?? null; offered = hit?.part ?? null; tell('pick'); return true;
    },
    move(p, dragging) {
      if (!scene?.built) return; if (passed || !dragging) { handles.move(p, dragging && passed); if (!dragging) { path.hover = kit.view.free ? path.hit(p.x, p.y) : null; if (path.hover) document.body.style.cursor = 'grab'; } return; } if (!mine) return; if (!mine.moved) { mine.moved = true; send('begin', []); }
      let hit = p.ray.intersectPlane(mine.plane, new THREE.Vector3()); if (p.shift) { /* mit Umschalt waagerecht */ const flat = new THREE.Plane().setFromNormalAndCoplanarPoint(UP, mine.at); hit = p.ray.intersectPlane(flat, new THREE.Vector3()); if (hit && hit.distanceTo(mine.at) < 80) send('live', [{ kind: 'cam', grip: mine.grip, to: arr(hit) }]); return; } if (hit) send('live', [{ kind: 'cam', grip: mine.grip, to: arr(hit.sub(mine.from).add(mine.at)) }]);
    },
    up() { if (passed) { passed = false; handles.up(); return; } const m = mine; mine = null; if (m?.moved) send('end', edits.list); }, cancel() { if (passed) { passed = false; handles.cancel(); return; } const m = mine; mine = null; if (m?.moved) send('cancel', []); },
  };
  const nice = (key: string) => (key ? FACES[key] ?? (key.startsWith('film_girl') ? 'Runa als Kind' : anim().figures().find((f) => f.id === key)?.name ?? key.replace(/^(film|npc)_/, '').replace(/_/g, ' ')) : '');
  const kinds = [...new Set([...Object.keys(PropDefs), ...PLAN_PARTS.flatMap(kindsOf)])].sort(), lengths = new Map<string, number>(); for (const s of Object.values(SCRIPTS)) for (const x of s?.voice ?? []) lengths.set(x.name, x.dur);
  const srcOf = (name: string) => (name.startsWith('asset:') ? packFiles.get(name.slice(6)) : null) ?? `${(import.meta.env?.BASE_URL as string | undefined) ?? './'}audio/film/${name}.mp3`; let probe: HTMLAudioElement | null = null;

  const part: CutPart = {
    films: () => [...new Set([...Object.keys(FILMS), ...Object.keys(SCRIPTS)])].filter((x) => !isOwn(x)).map((x) => ({ id: x, name: FILMS[x]?.name ?? x, when: FILMS[x]?.when ?? '' })), setName: (x) => SETS[x.split('@')[0]!] ?? x,
    async load(x) { if (!reels.original(x)) { if (x in FILM_PARTS) await FILM_PARTS[x as keyof typeof FILM_PARTS].whole(); else await whenScript(x as FilmId); } const r = reels.base(x); if (!r) throw new Error(`Den Film „${x}“ gibt es nicht.`); for (const y of r.voice) lengths.set(y.name, y.dur); return r; },
    async loadAll() { await Promise.all(Object.values(FILM_PARTS).map((p) => p.whole())); for (const s of Object.values(SCRIPTS)) for (const x of s?.voice ?? []) if (!x.name.startsWith('../')) lengths.set(x.name, x.dur); },
    sources: () => part.films().flatMap((f) => { const r = reels.base(f.id); return r ? r.cuts.map((c, i) => ({ film: f.id, cut: c.id, set: c.set, dur: c.dur, name: `${f.name}, ${i + 1}: ${SETS[c.set] ?? c.set}` })) : []; }),
    get id() { return id; }, get busy() { return id ? busy : ''; }, get failed() { return Object.fromEntries(scene ? reels.troupeOf(scene.st)?.failed ?? [] : []); },
    open(x, r) { if (kit.film.playing) throw new Error('Gerade läuft ein Film im Spiel. Beende ihn zuerst.'); enter(); if (id !== x) { t = 0; kit.view.free = false; playing = false; hush(); picked.cam = null; picked.role = null; offered = null; } id = x; reel = r; reels.preview(x, r); build(); host.back = picture; host.post?.theme(THEMES.hub); busy = 'Schauplätze werden gebaut …'; tell('state'); },
    update(r) { if (!id || !scene) return; drop(); wish = null; /* seine Stellen meinten den alten Film */ reel = r; reels.preview(id, r); const s = SCRIPTS[id as FilmId]!; deck!.script = s; if (shape() !== sig) build(); t = Math.min(t, s.dur); if (!playing) { if (!edits.list.length || edits.phase !== 'live') later(); } else { tone()?.stop(0); play(true); } },
    close() { leave(); tell('closed'); }, get t() { return t; }, seek(x) { if (!deck) return; drop(); const to = Math.min(deck.script.dur, Math.max(0, x)), d = to - t, was = playing; if (was) play(false); if (!was && !stale && !job && d > 0 && d < 0.21) { const k = deck; for (let left = d; left > 1e-5; left -= STEP) { const h = Math.min(left, STEP); t += h; k.clock.seek(t); scene!.show(k, h, aspect); } t = to; } else { t = to; reels.troupeOf(scene!.st)?.rewind(); later(); } tell('tick'); if (was) play(true); },
    get playing() { return playing; }, play, speed: 1, loop: false, range: null, sound: true, frame: true, format: 'wide', get free() { return kit.view.free; }, set free(on) { if (!scene) return; drop(); if (on && !kit.view.free) kit.view.takeOver(); else if (!on) kit.view.free = false; tell('state'); }, get aspect() { return aspect; },
    pose() { const c = kit.view.camera, f = c.getWorldDirection(new THREE.Vector3()), cut = cutNow(), was = cut ? cameraAt(camOf(cut), t - cut.at, part.format === 'wide' ? 1.78 : 0.5, true) : null, d = was ? Math.max(0.6, Math.hypot(was.l[0] - was.p[0], was.l[1] - was.p[1], was.l[2] - was.p[2])) : 4; return { p: arr(c.position), l: arr(c.position.clone().addScaledVector(f, d)), fov: Math.round(c.fov * 10) / 10 }; },
    look() { if (!scene) return; drop(true); if (!kit.view.free) kit.view.takeOver(); const at = picked.cam ? path.at() : rootOf(picked.role)?.position ?? null, c = cutNow(); if (picked.role && at) { kit.view.focus(at.x, at.y + 0.9, at.z, 2); return; } if (!c) return; /* so weit zurück, dass die ganze Fahrt ins Bild passt */ const p = camOf(c)[part.format], b = new THREE.Box3(); for (const k of p) b.expandByPoint(v.set(...k.p)).expandByPoint(v.set(...k.l)); const m = b.getCenter(new THREE.Vector3()), r = Math.max(2, b.getSize(v).length() * 0.42), dir = new THREE.Vector3(...p[0]!.l).sub(new THREE.Vector3(...p[0]!.p)).setY(0).normalize(); Object.assign(kit.view.pose, { yaw: Math.atan2(dir.x, dir.z) + 0.8, pitch: 0.36, fov: 40 }); kit.view.focus(m.x, m.y, m.z, r); },
    tool: 'pos', get offered() { return offered; }, picked, edits, value(x, prop) { const r = role(x), k = r?.tracks.find((y) => y.prop === prop); return k?.keys.length ? valuesAt(k.keys, t) : prop === 'scale' || prop === 'opacity' || prop === 'visible' ? [1] : prop === 'color' ? [1, 0.7, 0.36, 1] : [0, 0, 0]; },
    parts() { if (partsNow) return partsNow; const h = hull(); if (!h) return []; const l = partsOf(h.inner), out = l.figures.flatMap((f, i): PartInfo[] => (seen(f.o) ? [{ ref: `${h.key}|p${i}`, name: nice(f.key) || `Figur ${i + 1}`, figure: f.key }] : [])); l.things.forEach((f, i) => { if (!seen(f.o)) return; const s = new THREE.Vector3(); try { new THREE.Box3().setFromObject(f.o).getSize(s); } catch { /* Netz ohne vollständiges Skelett, etwa im Garten: lässt sich nicht messen, also auch nicht anbieten */ return; } if (Number.isFinite(s.x) && s.length() < 60) out.push({ ref: `${h.key}|c${i}`, name: f.name || `Kulissenteil ${i + 1} (${s.x.toFixed(1).replace('.', ',')} × ${s.y.toFixed(1).replace('.', ',')} m)`, figure: null }); }); return offered ? [offered, ...out.filter((x) => x.ref !== offered!.ref)] : out; },
    props: () => kinds.map((x) => ({ id: x, name: x.replace(/_/g, ' ') })), themes: () => Object.keys(THEMES), moods, voiceFor: (x) => { const bare = x.replace(/^(npc|film_npc|film)_/, ''); return personOf(x) ?? personOf(bare); }, drifts: () => Object.entries(DRIFTS).map(([x, d]) => ({ id: x, name: d.label, color: d.d.color })), voices: () => [...new Set([...lengths.keys(), ...Object.values(MANIFEST.voice).flatMap((tones) => Object.values(tones).flatMap((l) => (l ?? []).map((f) => `../${f.replace(/\.mp3$/, '')}`)))])].sort(), sounds: () => Object.keys(MANIFEST.sfx).sort(), tracks: () => Object.keys(MANIFEST.music).sort(), beds: () => [...Object.keys(MANIFEST.ambience).map((x) => `bed_${x}`), ...Object.keys(MANIFEST.sfx).filter((x) => !!infoOf(x).loop)].sort(),
    voiceLength(name) { const have = lengths.get(name); if (have) return Promise.resolve(have); return new Promise((ok) => { const a = new Audio(); a.preload = 'metadata'; const done = (d: number) => { if (Number.isFinite(d)) { lengths.set(name, Math.round(d * 100) / 100); ok(Math.round(d * 100) / 100); } else ok(2); }; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(NaN); a.src = srcOf(name); }); },
    hear(kind, name) { kit.audio.unlock(); if (kind === 'sound') { anim().fire({ id: 'hear', t: 0, kind: 'sound', name, gain: 1 }); return; } probe?.pause(); probe = new Audio(srcOf(name)); void probe.play().catch(() => {}); },
    cast: 'party', async run(x) { /* Der Klick kam aus dem Fenster des Editors; im Spiel selbst hat vielleicht noch niemand geklickt, dann bliebe der Film stumm */ kit.audio.unlock(); if (id) part.close(); const c = kit.app.prolog, s = kit.session; kit.clock.paused = false; const who = s ? partyOf(s) ?? previewCast('guardian') : previewCast('guardian'); if (s && kit.app.screen === 'game' && c) { c.interlude(x as FilmId, who); return new Promise((ok) => { let begun = false; const off = kit.on('frame', () => { if (kit.film.playing) begun = true; else if (begun) { off(); ok('done'); } }); }); } const others = [...kit.ui.children] as HTMLElement[]; for (const o of others) o.style.opacity = '0'; const end = await kit.film.play(x as FilmId, who); for (const o of others) o.style.opacity = ''; kit.render.setBackdrop({ kind: 'title' } as never); return end; },
    regions: () => kit.catalog.regions.map((r) => ({ id: r.id, name: r.name })), here() { const s = kit.session, me = s?.state.actors.find((a) => a.id === s.localId); return s && me ? { region: s.state.run.regionId, x: Math.round(me.x * 10) / 10, z: Math.round(me.z * 10) / 10 } : null; }, on(fn) { ears.add(fn); return () => { ears.delete(fn); }; },
    stills(list, done) { const name = (l: readonly StillWish[]) => l.map((x) => `${x.key}@${x.t}`).sort().join('|'); if (wish && name(wish.list) === name(list)) { wish.done = done; return; } drop(); wish = list.length ? { list: [...list], done } : null; }, get shooting() { return !!shots; },
  };
  return part;
};
