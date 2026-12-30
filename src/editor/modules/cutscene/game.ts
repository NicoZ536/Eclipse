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
import { packFiles } from '../../../pack/files';
import { cameraAt } from '../../../film/camera';
import { barsFor } from '../../../film/frame';
import { type Deck, makeDeck, theDeck } from '../../../film/deck';
import { FILM_PARTS, whenScript } from '../../../film/late';
import '../../../film/morning';
import { SCRIPTS, camOf, cutAt } from '../../../film/script';
import { ORDER } from '../../../pack/motion/skeleton';
import { Hull } from '../../../pack/motion/reels';
import { LENT_VOICE } from '../../../audio/standIns';
import { DRIFTS, moods, partsOf } from '../../../pack/motion/troupe';
import { type Format, type P3, type Reel, isOwn, starts } from '../../../pack/shape/cutscenes';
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
import { Grab, type Held } from './game/grab';
import { Room, type Solid } from './game/solid';
import { sizeOf, sizeOfThing, solidOf } from './game/survey';
import { type Person, type Pose, type Take, whoOf } from './simple/plan';
import { movesOf } from '../../../pack/motion/moves';
import { lengthOf } from '../../../pack/motion/subject';
import { type Grip, PathView } from './game/path';

export interface FilmInfo { id: string; name: string; when: string }
export interface CutSource { film: string; cut: string; set: string; dur: number; name: string }
/** Gewünschtes Vorschaubild: Filmzeit und die Kennung, unter der es zurückkommt */ export interface StillWish { key: string; t: number }
export interface PartInfo { ref: string; name: string; figure: string | null }
export type CutNews = 'tick' | 'state' | 'edit' | 'pick' | 'closed';
/** Änderung aus dem Bild: Kamerapunkt oder Lage eines Darstellers */
export type CutEdit = { kind: 'cam'; grip: Grip; to: P3 } | { kind: 'role'; id: string; prop: Prop; v: number[] } | /** Ansicht „Einfach“: jemanden um so viel verschieben (m, Welt) oder drehen (Bogenmaß) */ { kind: 'stand'; who: string; name: string; by: P3; turn: number };
/** Jemand oder etwas im jetzigen Bild. `who` wie im Kameraplan, `role` = seine Rolle, sofern der Film ihn schon führt */
export interface Seen { who: string; name: string; kind: 'figure' | 'prop' | 'lamp' | 'part'; figure: string; role: string | null; seen: boolean }
export interface CutPart {
  films(): FilmInfo[]; setName(id: string): string; /** Original eines Films; lädt ihn, wenn nötig */ load(id: string): Promise<Reel>; loadAll(): Promise<void>; sources(): CutSource[];
  readonly id: string | null; open(id: string, reel: Reel): void; /** neuer Stand des Films */ update(reel: Reel): void; close(): void; readonly busy: string; readonly failed: Record<string, string>;
  readonly t: number; seek(t: number): void; readonly playing: boolean; play(on: boolean): void; speed: number; loop: boolean; range: [number, number] | null; sound: boolean; frame: boolean; format: Format;
  /** eigene Kamera statt der des Films */ free: boolean; readonly aspect: number; pose(): { p: P3; l: P3; fov: number }; look(): void; tool: Tool;
  picked: { cam: Grip | null; role: string | null }; readonly edits: { list: CutEdit[]; phase: 'begin' | 'live' | 'end' | 'cancel' }; /** Werte einer Rolle, wie sie jetzt gelten */ value(id: string, prop: Prop): number[];
  /** im Bild angeklickter Teil des Schauplatzes, den noch keine Spur bewegt */ readonly offered: PartInfo | null; parts(): PartInfo[]; props(): { id: string; name: string }[]; themes(): string[]; moods(): ReturnType<typeof moods>; /** wessen Stimme sich eine Figur leiht */ lentVoice(id: string): string | undefined; drifts(): { id: string; name: string; color: string }[]; voices(): string[]; sounds(): string[]; tracks(): string[]; beds(): string[]; voiceLength(name: string): Promise<number>; hear(kind: 'voice' | 'sound', name: string): void;
  cast: ClassId | 'party';
  /** Ansicht „Einfach“: Im Bild lassen sich Figuren direkt anfassen, leeres Ziehen sieht sich um. */ simple: boolean; /** wer im jetzigen Bild vorkommt */ seen(): Seen[]; /** Gewähltes, auch ein noch unberührter Darsteller */ who: string | null; /** Vermisst eine Einstellung; liegt eine gültige Messung vor, kommt sie sofort */ measure(cut: string): Promise<Take>; take(cut: string): Take | null; room(): Room | null; /** jetziger Ort in der Welt und Blickrichtung */ spot(who: string): { p: P3; yaw: number; tall: number } | null;
  /** Der nächste Klick ins Bild meldet die Stelle am Boden; null bricht ab */ aim(fn: ((at: P3) => void) | null): void; readonly aiming: boolean; /** zeigt eine Bewegung an der Figur, ohne den Film zu ändern; null = wieder wie im Film */ rehearse(who: string | null, move?: string): void; /** Bewegungen, die diese Figur kann, mit Dauer (null = hält an) */ can(who: string): { key: string; dur: number | null }[]; /** Kamera des Films zur Zeit `t` */ filmPose(): { p: P3; l: P3; fov: number } | null;
  /** Film im echten Ablauf zeigen: mit Ton, Balken und Überspringen, danach geht das Spiel weiter */ run(id: string): Promise<string>; regions(): { id: string; name: string }[]; here(): { region: string; x: number; z: number } | null; on(fn: (n: CutNews) => void): () => void;
  /** Macht im Leerlauf kleine Bilder an diesen Filmzeiten. Bild und Abspielkopf bleiben stehen, jede Bedienung geht vor; danach geht es von selbst weiter. Ein neuer Auftrag ersetzt den alten. */ stills(list: readonly StillWish[], done: (key: string, picture: string) => void): void; /** entstehen gerade welche? */ readonly shooting: boolean; /** wird gerade eine Einstellung vermessen? */ readonly measuring: boolean;
}
interface Host { back: BackdropScene | null; deps: Deps; filmSteps(s: BackdropScene): Steps; post?: { theme(t: unknown): void }; gl: THREE.WebGLRenderer; env: { theme: { exposure: number } } | null }
const STEP = 1 / 30, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), e = new THREE.Euler(), arr = (x: THREE.Vector3): P3 => [r3(x.x), r3(x.y), r3(x.z)], r3 = (x: number) => Math.round(x * 1000) / 1000;
const FACES: Record<string, string> = { film_karhaz: 'Fürst Karhaz', film_captain: 'Hauptmann', film_guard: 'Wache', film_keeper: 'Wärter', film_runa: 'Runa', film_stag: 'Hirsch', film_townswoman: 'Städterin', film_ash_tyrant: 'Aschetyrann', npc_cat_kuschel: 'Kuschel', npc_cat_gizmo: 'Gizmo' };

export default (kit: Kit): CutPart => {
  const { reels, cues } = filmsOf(kit), host = kit.render as unknown as Host, ears = new Set<(n: CutNews) => void>(), tell = (n: CutNews) => { for (const f of [...ears]) f(n); }, anim = () => kit.part<AnimPart>('animation');
  let id: string | null = null, reel: Reel | null = null, scene: FilmScene | null = null, deck: Deck | null = null, screen: FilmScreen | null = null, box: HTMLElement | null = null, playing = false, t = 0, busy = '', wait = 0, aspect = 1.78, last = 0, builder: Steps | null = null, sig = '', job: Generator<void, void> | null = null, quietFor = 0, stale = false, wantLast: number | null = null, shot = false;
  let held: { back: BackdropScene | null; paused: boolean; free: boolean; pose: Kit['view']['pose']; near: number; far: number; ui: string } | null = null; const picked: { cam: Grip | null; role: string | null } = { cam: null, role: null }, edits: CutPart['edits'] = { list: [], phase: 'end' }, path = new PathView(kit), grab = new Grab(kit);
  let chips: HTMLElement | null = null, probeOf: { cut: string; ok(t: Take): void; no(e: Error): void }[] = [], survey: Generator<void, Take> | null = null, surveyed = '', aimed: ((at: P3) => void) | null = null, trial: { who: string; move: string; fresh: boolean } | null = null, /** letzte Lage der freien Kamera und wie lange sie schon ruht */ flown = '', still = 0; const takes = new Map<string, Take>(), solids = new WeakMap<FilmSet, Solid>();
  const tone = () => kit.audio.film?.() ?? null, cam = () => scene!.st.camera, stage = (): FilmStage => scene!.st;

  // ---- Bild
  const sync = () => { const a = cam(), b = kit.view.camera; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.fov = a.fov; b.near = a.near; b.far = a.far; b.aspect = a.aspect; b.projectionMatrix.copy(a.projectionMatrix); b.projectionMatrixInverse.copy(a.projectionMatrixInverse); b.updateMatrixWorld(true); };
  /** Freie Kamera: Bühne, Himmel und Feinheit der Figuren richten sich nach ihr. */
  const fly = () => { const c = cam(), p = kit.view.pose; c.position.set(p.x, p.y, p.z); c.up.copy(UP); c.lookAt(v.copy(c.position).add(kit.view.forward(new THREE.Vector3()))); c.fov = p.fov; c.aspect = aspect; c.updateProjectionMatrix(); stage().settle(deck!.clock.live); };
  const draw = (dt: number) => { const k = deck!; scene!.show(k, dt, aspect); if (kit.view.free) fly(); sync(); overlay(); if (screen && box) { box.style.visibility = kit.view.free || !part.frame ? 'hidden' : 'visible'; curtain(); } };
  /** Spielt den Schauplatz ab seinem Anfang bis `to` durch: Gang, Stoff und Truppe stehen danach genau wie beim Abspielen. */
  function* exact(to: number, slice = 160): Generator<void, void> {
    const k = deck!, s = k.script, c = cutAt(s, to); if (!c) return; const run = s.cuts.filter((x) => x.set === c.set && x.at <= c.at); let from = c; for (const x of run.reverse()) if (Math.abs(x.at + x.dur - from.at) < 0.02) from = x; (scene as unknown as { cut: unknown }).cut = null; reels.troupeOf(stage())?.rewind(); let n = performance.now();
    for (let a = from.at; a < to - 1e-4; a += STEP) { k.clock.seek(a); scene!.show(k, STEP, aspect); if (performance.now() - n > slice) { yield; n = performance.now(); } } k.clock.seek(to); scene!.show(k, STEP, aspect);
  }
  function* settle(): Generator<void, void> { const to = t; yield* exact(to); const need = reels.fades.need(reels); if (need !== null) { yield* exact(need); wantLast = need; shot = false; yield; while (!shot) yield; wantLast = null; yield* exact(to); } }
  /** Balken, Text und Blenden. Beim Einrichten in „Einfach“ hebt sich die Blende: Der Anfang der meisten Filme liegt im Schwarzen, und dort sähe man nicht, was man hinstellt. */
  const curtain = () => { const k = deck!; screen!.frame(part.simple && !playing && k.script.veils.length ? { ...k, script: { ...k.script, veils: [] } } as Deck : k, 0); };
  const later = () => { job = null; wantLast = null; stale = true; quietFor = 0; calm = 0; };

  // ---- Vorschaubilder: dieselbe Bühne spielt sie hinter einem Standbild durch, eine zweite kostete zu viel Speicher
  let wish: { list: StillWish[]; done(key: string, picture: string): void } | null = null, shots: Generator<void, void> | null = null, cover: HTMLCanvasElement | null = null, covering = false, snap: ((picture: HTMLCanvasElement) => void) | null = null, calm = 0, partsNow: PartInfo[] | null = null, /** Wer wo steht, solange die Bühne hinter dem Standbild arbeitet */ seenNow: { list: Seen[]; at: Map<string, ReturnType<CutPart['spot']>> } | null = null;
  /** Bild der laufenden Überblendung: Es liegt über dem Standbild und flackerte beim Durchspielen */ const melting = () => box?.querySelector<HTMLCanvasElement>('.film > canvas') ?? null;
  const uncover = () => { const m = melting(); if (m) m.style.visibility = ''; cover?.remove(); cover = null; covering = false; snap = null; partsNow = null; seenNow = null; };
  /** Ab hier arbeitet die Bühne hinter einem Standbild; was die Karten fragen, gilt so, wie es davor war. */
  function* hide(): Generator<void, void> { partsNow = part.parts(); const list = part.seen(); seenNow = { list, at: new Map(list.map((x) => [x.who, part.spot(x.who)])) }; covering = true; while (!cover) yield; }
  /** Bedienung geht vor, beim Vermessen wie bei den Vorschaubildern. Wer auf eine Messung wartet, bekommt sie danach. `exactly`: Die Bühne steht sofort wieder an der Stelle des Abspielkopfs, etwa weil jemand ins Bild klickt */
  function drop(exactly = false) { calm = 0; if (!shots && !survey) return; shots = null; survey = null; uncover(); if (exactly && deck && scene) { for (const _ of exact(t)); sync(); overlay(); } else later(); }
  /** Das gezeigte Bild samt Anfassern bleibt als Standbild stehen, solange die Bühne dahinter arbeitet. */
  kit.on('frame', () => { if (!covering || cover || !box) return; const from = kit.parts.gl.domElement, c = document.createElement('canvas'); c.width = from.width; c.height = from.height; const g = c.getContext('2d', { alpha: false })!, m = melting(); g.drawImage(from, 0, 0); if (m) { g.globalAlpha = Number(m.style.opacity) || 0; g.drawImage(m, 0, 0, c.width, c.height); m.style.visibility = 'hidden'; } c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; box.before(c); cover = c; });
  /** Bild ohne die schwarzen Balken, 16 zu 9; Hochkantes steht vor Schwarz */
  const small = (p: HTMLCanvasElement): string => { const c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false })!, b = barsFor(aspect), y = b.top * p.height, h = p.height * (1 - b.top - b.bottom), W = (c.width = 256), H = (c.height = 144), k = part.format === 'tall' ? Math.min(W / p.width, H / h) : Math.max(W / p.width, H / h); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, y, p.width, h, (W - p.width * k) / 2, (H - h * k) / 2, p.width * k, h * k); return c.toDataURL('image/jpeg', 0.82); };
  function* shoot(): Generator<void, void> {
    const w = wish!, k = deck!, s = k.script; yield* hide(); let at = NaN, n = performance.now(), begun = -1; const go = (to: number) => { k.clock.seek(to); scene!.show(k, STEP, aspect); };
    for (const x of [...w.list].sort((a, b) => a.t - b.t)) {
      const c = cutAt(s, x.t); if (!c) continue; let from = c; for (const y of s.cuts.filter((y) => y.set === c.set && y.at <= c.at).reverse()) if (Math.abs(y.at + y.dur - from.at) < 0.02) from = y;
      if (from.at !== begun || !(at <= x.t)) { begun = at = from.at; (scene as unknown as { cut: unknown }).cut = null; reels.troupeOf(stage())?.rewind(); }
      for (; at < x.t - 1e-4; at += STEP) { go(at); if (performance.now() - n > 12) { yield; n = performance.now(); } } go((at = x.t));
      let took = false; snap = (p) => { took = true; const pic = small(p); w.list = w.list.filter((y) => y !== x); w.done(x.key, pic); }; while (!took) yield; n = performance.now();
    }
    for (const _ of exact(t, 12)) yield; if (!w.list.length && wish === w) wish = null;
  }
  const picture: BackdropScene = { film: true, get scene() { return scene!.scene; }, get camera() { return cam(); }, get theme() { return scene?.theme ?? THEMES.hub; }, update, drawn(p) { if (shots || survey) { /* Die Überblendung merkt sich sonst ein Bild von anderswo */ const f = snap; snap = null; f?.(p); return; } scene?.drawn(p); shot = true; }, dispose() { if (held) { held.back = null; leave(); tell('closed'); } } };
  function update(_dt: number, asp: number) {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; aspect = asp; const k = deck!, s = scene!;
    if (!s.built && !s.failed) { busy = 'Schauplätze werden gebaut …'; s.step(playing ? 26 : 60); if (!s.built) { tell('state'); return; } } if (s.failed) { busy = 'Dieser Film ließ sich nicht aufbauen.'; tell('state'); return; } if (k.stage !== 'ready') { k.stage = 'ready'; k.rolling = true; k.lift = k.script.hold; later(); }
    const crew = reels.troupe(stage(), k.cast); if (reel && crew.lacks(reel.roles) && !builder) builder = crew.build(reel.roles); if (builder) { busy = 'Darsteller werden gebaut …'; const end = performance.now() + 50; for (;;) { const r = builder.next(); if (r.done) { builder = null; later(); break; } if (r.value === 'wait' || performance.now() > end) break; } } else if (busy) { busy = ''; tell('state'); }
    /* Eine Bühne, eine Arbeit: Vermessen geht den Vorschaubildern vor, und beides ruht, solange jemand im Bild etwas tut. */
    { const v = kit.view, now = v.free ? `${v.pose.x},${v.pose.y},${v.pose.z},${v.pose.yaw},${v.pose.pitch}` : ''; if (now !== flown) { flown = now; still = 0; if (survey) drop(); } else still += dt; }
    if (probeOf.length && shots) drop();
    if (probeOf.length && !playing && !builder && !pull && !mine && !passed && (!kit.view.free || still > 0.3)) {
      surveyed = survey ? surveyed : probeOf[0]!.cut; survey ??= look(surveyed); const answer = (f: (q: (typeof probeOf)[number]) => void) => { const l = probeOf.filter((q) => q.cut === surveyed); probeOf = probeOf.filter((q) => q.cut !== surveyed); survey = null; uncover(); if (reels.fades.need(reels) !== null) later(); for (const q of l) f(q); };
      let r: IteratorResult<void, Take>; try { r = survey.next(); } catch (x) { later(); answer((q) => q.no(x as Error)); return; } if (!r.done) { deckAt(t); return; } const { value } = r; takes.set(surveyed, value); answer((q) => q.ok(value));
    }
    if (shots) { if (builder || busy || kit.view.free || playing) drop(); else { try { if (shots.next().done) { shots = null; uncover(); sync(); } } catch (x) { /* ein Schauplatz, der sich nicht durchspielen lässt, hat eben kein Bild */ console.warn('Vorschaubilder', x); wish = null; drop(); } if (deck) deckAt(t); if (shots) return; } }
    if (playing && !builder) { step(dt); draw(dt * part.speed); return; }
    if (job) { const r = job.next(); if (r.done) job = null; } else if (stale && (quietFor += dt) > 0.12) { stale = false; job = settle(); const r = job.next(); if (r.done) job = null; }
    if (job) { if (kit.view.free) fly(); sync(); overlay(); if (wantLast === null) deckAt(t); return; } deckAt(t); { const crew2 = reels.troupeOf(stage()); if (crew2) { if (trial) { crew2.trial ??= { who: trial.who, move: trial.move, take: 0, dt: 0, fresh: true }; if (trial.fresh) { trial.fresh = false; Object.assign(crew2.trial, { who: trial.who, move: trial.move, fresh: true }); } crew2.trial.dt = dt; } else if (crew2.trial) crew2.trial = null; } } draw(0);
    if (wish?.list.length && !stale && !builder && !busy && !kit.view.free && !probeOf.length && !trial && !pull && !mine && !passed && (calm += dt) > 0.5) shots = shoot();
  }
  const deckAt = (x: number) => { deck!.clock.t = x; if (box && screen) curtain(); };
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

  // ---- Vermessen für die Ansicht „Einfach“
  /** Woran eine Messung hängt. Wo die Rollen stehen, zählt nicht: Das rechnet `standing` nach. */
  const signOf = (cut: string): string => { const i = reel?.cuts.findIndex((c) => c.id === cut) ?? -1; if (i < 0) return ''; const { plan: _p, cross: _x, dur: _d, jolts: _j, ...c } = reel!.cuts[i]!, a = starts(reel!.cuts)[i]!, b = a + reel!.cuts[i]!.dur; return JSON.stringify([id, part.cast, c, reel!.roles.filter((r) => r.at < b && r.to > a && r.kind !== 'lamp').map((r) => [r.id, r.ref, r.variant, r.walk, r.mute, r.acts.map((x) => [r3(x.at - a), x.dur, x.move, x.take, x.clip]), r.kind === 'prop' ? r.tracks.map((k) => k.keys.map((q) => [r3(q.t - a), q.v])) : 0])]); };
  const takeOf = (cut: string): Take | null => { const x = takes.get(cut), c = reel?.cuts.find((q) => q.id === cut); return x && c && x.sig === signOf(cut) && x.people.every((p) => p.poses.at(-1)!.t >= c.dur - 0.05) ? x : null; };
  const solidFor = (s: FilmSet): Solid => { let x = solids.get(s); if (!x) { const l = partsOf(s), skip = new Set<THREE.Object3D>([...l.figures.map((f) => f.o), ...l.figures.flatMap((f) => f.held)]), mid = l.figures.length ? l.figures.reduce((m, f) => m.add(f.o.getWorldPosition(v).clone().divideScalar(l.figures.length)), new THREE.Vector3()) : new THREE.Vector3(); solids.set(s, (x = solidOf([s.group], stage().mat, mid, skip))); } return x; };
  const roomOf = (h: { inner: FilmSet }, at: number): Room => { const crew = reels.troupeOf(stage()); return new Room([solidFor(h.inner), ...(reel?.roles ?? []).filter((r) => r.kind === 'prop' && !r.mute && at >= r.at && at < r.to).flatMap((r) => { const o = crew?.rootOf(r.id); return o ? [solidOf([o], null, o.position, new Set())] : []; })]); };
  /** Spielt eine Einstellung ohne Bild durch und merkt sich alle zwei Zehntel, wie groß und wo jeder ist. Zwei Sekunden darüber hinaus, damit sie auch verlängert noch stimmt. */
  function* look(cut: string): Generator<void, Take> {
    const k = deck!, sc = scene!, c = k.script.cuts.find((x) => x.id === cut), i = reel!.cuts.findIndex((x) => x.id === cut); if (!c || i < 0) throw new Error('Diese Einstellung gibt es nicht mehr.'); const sig = signOf(cut), sets = (sc as unknown as { sets: Map<string, FilmSet> }).sets, h = sets.get(c.set); if (!(h instanceof Hull)) throw new Error('Dieser Schauplatz lässt sich nicht vermessen.'); const crew0 = reels.troupeOf(stage()); if (crew0) crew0.trial = null;
    yield* hide(); const back = t; yield* exact(c.at); const people = new Map<string, Person>(), crew = reels.troupe(stage(), k.cast), end = c.dur + 2, every = 5; let n = performance.now(), room: Room | null = null, spare = new THREE.Quaternion();
    const note = (who: string, name: string, o: THREE.Object3D, size: { body: Pose['body']; head: Pose['head'] } | null, role: (typeof reel & object)['roles'][number] | undefined, at: number, local: number, seenNow: boolean) => { if (!size) return; const val = (prop: string, rest: number[]) => { const q = role?.tracks.find((y) => y.prop === prop && !y.mute && y.keys.length); return q ? valuesAt(q.keys, at) : rest; }, p = val('pos', [0, 0, 0]), kk = Math.max(0.001, val('scale', [1])[0]!), w = o.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(spare)), down = (b: Pose['body']) => ({ lo: b.lo.map((x) => x / kk) as P3, hi: b.hi.map((x) => x / kk) as P3 }); let x = people.get(who); if (!x) people.set(who, (x = { who, name, poses: [], ...(role?.kind === 'prop' ? { thing: true } : {}) })); x.poses.push({ t: r3(local), p: [r3(w.x - p[0]!), r3(w.y - p[1]!), r3(w.z - p[2]!)], yaw: Math.atan2(f.x, f.z) - (val('rot', [0, 0, 0])[1]! * Math.PI) / 180, k: (o.scale.y || 1) / kk, body: down(size.body), head: down(size.head), seen: seenNow }); };
    for (let step = 0; step * STEP <= end + 1e-6; step++) {
      const local = step * STEP, at = c.at + local; if (local < c.dur - 1e-6) { k.clock.seek(at); sc.show(k, STEP, aspect); } else h.update({ cut: c.id, t: local, dt: STEP, live: at, lift: 1e6 }); if (!room) room = roomOf(h, at);
      if (step % every === 0) { const l = partsOf(h.inner), mine = new Set<string>(); for (const r of reel!.roles) { if (r.mute || r.kind === 'part' || r.kind === 'lamp') continue; const o = crew.rootOf(r.id); if (!o) continue; mine.add(r.id); const f = crew.figureOf(r.id); note(r.id, r.name, o, f ? sizeOf(f) : people.get(r.id)?.poses[0] ?? sizeOfThing(o), r, at, local, true); } l.figures.forEach((f, j) => { const ref = `${h.key}|p${j}`, r = reel!.roles.find((x) => x.ref === ref && at >= x.at && at < x.to && !x.mute), hid = !!r?.tracks.some((x) => x.prop === 'visible'); if (f.fig && (hid || seen(f.o))) note(ref, r?.name ?? (nice(f.key) || `Figur ${j + 1}`), f.o, sizeOf(f.fig), r, at, local, true); else { const x = people.get(ref); if (x) x.poses.push({ ...x.poses.at(-1)!, t: r3(local), seen: false }); } }); for (const x of people.values()) if (!mine.has(x.who) && !x.who.includes('|')) x.poses.push({ ...x.poses.at(-1)!, t: r3(local) }); }
      if (performance.now() - n > 200) { yield; n = performance.now(); }
    }
    /* Wer später dazukommt, hat vorher keine Messung: Davor gilt seine erste */ for (const x of people.values()) if (x.poses[0]!.t > 0) x.poses.unshift({ ...x.poses[0]!, t: 0, seen: !x.who.includes('|') && x.poses[0]!.seen }); yield* exact(back); return { sig, people: [...people.values()], room };
  }

  // ---- Öffnen und schließen
  const party = (): FilmCast => (part.cast === 'party' ? (kit.session && partyOf(kit.session)) || previewCast('guardian') : previewCast(part.cast));
  /** Alles Gemessene verfällt mit der Bühne; wer noch wartet, bekommt es von der neuen. */ const forget = () => { takes.clear(); survey = null; }, /** Der Film ist zu: Niemand wartet mehr */ giveUp = () => { const l = probeOf; probeOf = []; forget(); for (const q of l) q.no(new Error('Der Film wurde geschlossen.')); };
  function build() { drop(); wish = null; scene?.dispose(); films.drop(); scene = new FilmScene(id as FilmId, party(), host.deps); scene.compile = () => host.filmSteps(scene!); deck = makeDeck(id as FilmId, scene.cast); deck.zoom = 1; theDeck.now = deck; builder = null; job = null; forget(); sig = shape(); }
  /** Schauplätze, die der Film braucht: Ändern sie sich, wird die Bühne neu gebaut. */ const shape = () => JSON.stringify([id, part.cast, [...new Set(SCRIPTS[id as FilmId]?.cuts.map((c) => c.set) ?? [])].sort()]);
  function enter() {
    if (held) return; if (anim().showing) anim().close(); const w = kit.view, ui = kit.ui.style; held = { back: host.back, paused: kit.clock.paused, free: w.free, pose: { ...w.pose }, near: w.camera.near, far: w.camera.far, ui: ui.opacity }; kit.clock.paused = true; ui.opacity = '0'; cues.quiet = true; w.free = false; box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;pointer-events:none'; document.body.append(box); chips = document.createElement('div'); chips.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:40'; document.body.append(chips); screen = createFilmScreen(box); screen.open({ subtitles: () => true, onSkip: () => false });
    /* Der Filmschirm soll zeigen, aber keine Eingaben fangen: Jenseits der Übergabe gibt er sie frei. */ const d = makeDeck('laterne', previewCast('guardian')); d.rolling = true; d.script = { ...d.script, handover: 0, captions: [], veils: [] }; d.clock.seek(1); screen.frame(d, 0); w.tools.unshift(tools); last = performance.now();
  }
  function leave() {
    const h = held; if (!h) return; held = null; playing = false; hush(); shots = null; wish = null; uncover(); const w = kit.view, i = w.tools.indexOf(tools); if (i >= 0) w.tools.splice(i, 1); giveUp(); aimed = null; trial = null; pull = null; path.wipe(); grab.wipe(); chips?.remove(); chips = null; document.body.style.cursor = ''; handles.dispose(); screen?.close(); screen = null; box?.remove(); box = null; theDeck.now = null; const s = scene; scene = null; deck = null; builder = null; job = null; id = null; reel = null; picked.cam = null; picked.role = null; offered = null; reels.preview(null); cues.quiet = false;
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
    frame(): Frame | null { if (!scene || part.simple) return null; if (picked.cam && kit.view.free) { const p = path.at(); return p ? { p: p.clone(), q: new THREE.Quaternion() } : null; } const o = rootOf(picked.role); if (!o) return null; o.updateWorldMatrix(true, false); return { p: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), q: part.tool === 'rot' ? o.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion() }; },
  }, 'cutscene');
  function overlay() {
    const c = cutNow(), doc = docNow(); path.picked = picked.cam; if (c && doc && kit.view.free && !part.simple) path.set(camOf(c), part.format, c.dur, t - c.at); else path.wipe(); handles.tool = picked.cam ? 'pos' : part.tool; handles.update(); grab.show(part.simple && !playing ? holding() : null, chips);
  }
  let mine: { grip: Grip; plane: THREE.Plane; from: THREE.Vector3; at: THREE.Vector3; moved: boolean; x: number; y: number } | null = null, passed = false;
  /** Was liegt unter der Maus? Figuren zählen mit ihrem Umriss, Kulissenteile mit ihrem Netz. */
  function pickAt(p: ViewPointer): { role?: string; part?: PartInfo } | null {
    const h = hull(); if (!scene || !h || !reel) return null; let best: { role?: string; part?: PartInfo } | null = null, far = Infinity; const eye = kit.view.camera.position;
    const body = (o: THREE.Object3D, S: { p: THREE.Vector3[]; n: number }) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < S.n; i++) { v.copy(S.p[i]!).applyMatrix4(o.matrixWorld); const s = kit.view.project(v.x, v.y, v.z); if (!s.visible) return false; x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); } return p.x > x0 - 8 && p.x < x1 + 8 && p.y > y0 - 12 && p.y < y1 + 6; }, take = (o: THREE.Object3D, x: typeof best, d = eye.distanceTo(o.position)) => { if (d < far) { far = d; best = x; } };
    const ray = new THREE.Raycaster(p.ray.origin, p.ray.direction), solid = (o: THREE.Object3D): number | null => { const b = new THREE.Box3(); try { b.setFromObject(o); } catch { return null; /* Netz ohne vollständiges Skelett */ } if (b.isEmpty() || b.getSize(v).length() > 16) return null; return ray.intersectObject(o, true).find((x) => (x.object as THREE.Mesh).isMesh && !(x.object as THREE.InstancedMesh).isInstancedMesh)?.distance ?? null; };
    const taken = new Set(reel.roles.filter((r) => r.kind === 'part').map((r) => r.ref)), crew = reels.troupeOf(stage()); for (const r of reel.roles) { if (r.kind === 'part') { const o = rootOf(r.id), info = partsOf(h.inner).figures.find((f) => f.o === o); if (o && (info?.fig ? body(o, info.fig.S) : solid(o) !== null)) take(o, { role: r.id }); continue; } const o = crew?.rootOf(r.id); if (!o) continue; const f = crew!.figureOf(r.id), d = f ? null : r.kind === 'lamp' ? null : solid(o); if (f ? body(o, f.S) : r.kind === 'lamp' ? (() => { const s = kit.view.project(o.position.x, o.position.y, o.position.z); return Math.hypot(s.x - p.x, s.y - p.y) < 16; })() : d !== null) take(o, { role: r.id }, d ?? undefined); }
    const l = partsOf(h.inner), list = part.parts(); l.figures.forEach((f, i) => { const ref = `${h.key}|p${i}`; if (!taken.has(ref) && seen(f.o) && f.fig && body(f.o, f.fig.S)) take(f.o, { part: list.find((x) => x.ref === ref)! }); }); if (!best && !part.simple) l.things.forEach((f, i) => { const ref = `${h.key}|c${i}`; if (taken.has(ref) || !seen(f.o)) return; const d = solid(f.o); if (d !== null) take(f.o, { part: list.find((x) => x.ref === ref)! }, d); }); return best;
  }
  const seen = (o: THREE.Object3D | null): boolean => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }; /** zuletzt im Bild getroffener, noch unberührter Teil des Schauplatzes */ let offered: PartInfo | null = null;
  // ---- Anfassen in der Ansicht „Einfach“
  /** Objekt hinter einem `who` */
  const objectOf = (who: string | null): THREE.Object3D | null => { if (!who || !scene) return null; if (!who.includes('|')) { const o = rootOf(who); return o?.visible ? o : null; } const h = hull(), cut = who.lastIndexOf('|'); if (!h || who.slice(0, cut) !== h.key) return null; const l = partsOf(h.inner), p = (who[cut + 1] === 'p' ? l.figures : l.things)[Number(who.slice(cut + 2))]; return p && seen(p.o) ? p.o : null; };
  const whoNow = () => { const r = role(picked.role); return r ? whoOf(r) : offered?.ref ?? null; }, nameOf = (who: string) => reel?.roles.find((r) => whoOf(r) === who && t >= r.at && t < r.to)?.name ?? part.parts().find((x) => x.ref === who)?.name ?? '';
  const yawOf = (o: THREE.Object3D) => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); return Math.atan2(f.x, f.z); }, figOf = (who: string) => { const h = hull(); if (!who.includes('|')) return reels.troupeOf(stage())?.figureOf(who) ?? null; return h ? partsOf(h.inner).figures[Number(who.slice(who.lastIndexOf('|') + 2))]?.fig ?? null : null; };
  const holding = (): Held | null => { const who = whoNow(), o = objectOf(who); if (!who || !o) return null; const f = figOf(who), s = f ? sizeOf(f) : (o as THREE.Light).isLight ? null : sizeOfThing(o), w = o.getWorldPosition(new THREE.Vector3()); return { p: arr(w), yaw: yawOf(o), r: s ? Math.min(3.5, Math.max(0.3, (s.body.hi[0] - s.body.lo[0]) / 2, Math.min((s.body.hi[2] - s.body.lo[2]) / 2, (s.body.hi[1] - s.body.lo[1]) * 0.9)) + 0.06) : 0.25, top: w.y + (s ? Math.max(s.body.hi[1], s.head.hi[1]) : 0.2), name: nameOf(who), turns: !!s }; };
  /** Boden unter der Maus: erst die getroffene Fläche, sonst die Ebene auf Höhe `y`, der Hang wird nachgezogen. */
  const groundAt = (x: number, y: number, h0: number): P3 | null => { const h = hull(); if (!h) return null; const ray = kit.view.rayAt(x, y).clone(), rm = roomOf(h, t), o = arr(ray.origin), d = ray.direction.toArray() as P3, hit = rm.ray(o, d, 60, true); if (hit) return [r3(o[0] + d[0] * hit.d), r3(o[1] + d[1] * hit.d), r3(o[2] + d[2] * hit.d)]; if (d[1] > -0.01) return null; let at: P3 | null = null, hh = h0; for (let i = 0; i < 5; i++) { const k = (hh - o[1]) / d[1]; if (k <= 0 || k > 60) return at; at = [r3(o[0] + d[0] * k), r3(hh), r3(o[2] + d[2] * k)]; hh = rm.ground(at[0], hh, at[2]); at[1] = r3(hh); } return at; };
  let pull: { kind: 'move' | 'turn' | 'look'; who: string; name: string; from: P3; hover: number; lamp: boolean; yaw: number; dx: number; dy: number; x: number; y: number; moved: boolean; about: THREE.Vector3; last: { by: P3; turn: number } } | null = null, room0: Room | null = null;
  const simply: Required<Pick<ViewTool, 'move' | 'up' | 'cancel'>> & ViewTool = {
    down(p) {
      if (aimed) { const at = groundAt(p.x, p.y, holding()?.p[1] ?? 0); if (at) { const f = aimed; aimed = null; grab.target = null; f(at); } return true; } const knob = grab.over(p.x, p.y), hit = knob ? null : pickAt(p); if (!knob) { picked.cam = null; const was = whoNow(), next = hit?.role ? whoOf(role(hit.role)!) : hit?.part?.ref ?? null; if (next) { picked.role = hit!.role ?? null; offered = hit!.part ?? null; if (next !== was) tell('pick'); } }
      const who = knob || hit ? whoNow() : null, o = objectOf(who), w = o ? arr(o.getWorldPosition(new THREE.Vector3())) : null, s = w && kit.view.project(...w), h = hull(), f = cameraAtNow(); room0 = h ? roomOf(h, t) : null; const lamp = !!o && !!(o as THREE.Light).isLight, hold = objectOf(whoNow());
      const about = hold ? hold.getWorldPosition(new THREE.Vector3()).setY(kit.view.camera.position.y * 0.3 + hold.position.y * 0.7 + 0.5) : f ? new THREE.Vector3(...f.l) : new THREE.Vector3(); pull = { kind: knob ? 'turn' : who && w ? 'move' : 'look', who: who ?? '', name: who ? nameOf(who) : '', from: w ?? [0, 0, 0], hover: w && room0 && !lamp ? Math.min(0.05, Math.max(-0.15, w[1] - room0.ground(...w))) : 0, lamp, yaw: o ? yawOf(o) : 0, dx: s ? s.x - p.x : 0, dy: s ? s.y - p.y : 0, x: p.x, y: p.y, moved: false, about, last: { by: [0, 0, 0], turn: 0 } }; return true;
    },
    move(p, dragging) {
      if (!dragging || !pull) { if (covering) return; if (aimed) { grab.target = groundAt(p.x, p.y, holding()?.p[1] ?? 0); document.body.style.cursor = 'crosshair'; return; } grab.hot = grab.over(p.x, p.y); document.body.style.cursor = grab.hot || pickAt(p) ? 'grab' : ''; return; }
      const g = pull; if (g.kind === 'look') { if (!g.moved) { if (!kit.view.free) { kit.view.takeOver(); tell('state'); } g.moved = true; } kit.view.orbit(g.about, -(p.x - g.x) * 0.006, (p.y - g.y) * 0.006); g.x = p.x; g.y = p.y; return; }
      if (!g.moved) { g.moved = true; send('begin', []); document.body.style.cursor = 'grabbing'; }
      if (g.kind === 'turn') { const plane = new THREE.Plane(UP, -g.from[1]), at = p.ray.intersectPlane(plane, new THREE.Vector3()); if (!at) return; const d = Math.atan2(at.x - g.from[0], at.z - g.from[2]) - g.yaw; g.last = { by: [0, 0, 0], turn: Math.atan2(Math.sin(d), Math.cos(d)) }; }
      else { const ray = kit.view.rayAt(p.x + g.dx, p.y + g.dy).clone(); let y = g.from[1], at: THREE.Vector3 | null = null; for (let i = 0; i < (g.lamp ? 1 : 5); i++) { const q = ray.intersectPlane(new THREE.Plane(UP, -y), new THREE.Vector3()); if (!q || q.distanceTo(ray.origin) > 60) break; at = q; if (g.lamp || !room0) break; y = room0.ground(q.x, y, q.z) + g.hover; at.y = y; } if (!at) return; /* flach über den Boden gesehen schösse sie sonst davon */ const from = new THREE.Vector3(...g.from), by = kit.view.hold(from, new THREE.Vector3(at.x - from.x, 0, at.z - from.z), p.x - g.x, p.y - g.y); g.last = { by: [r3(by.x), g.lamp || !room0 ? 0 : r3(room0.ground(from.x + by.x, at.y, from.z + by.z) + g.hover - from.y), r3(by.z)], turn: 0 }; }
      send('live', [{ kind: 'stand', who: g.who, name: g.name, ...g.last }]);
    },
    up() { const g = pull; pull = null; document.body.style.cursor = ''; if (!g) return; if (g.kind === 'look') { if (!g.moved && whoNow()) { picked.role = null; offered = null; tell('pick'); } return; } if (g.moved) send('end', [{ kind: 'stand', who: g.who, name: g.name, ...g.last }]); },
    cancel() { const g = pull; pull = null; document.body.style.cursor = ''; if (g?.moved && g.kind !== 'look') send('cancel', []); },
  };
  const cameraAtNow = () => { const c = cutNow(); return c ? cameraAt(camOf(c), t - c.at, aspect, true) : null; };
  const tools: ViewTool = {
    down(p) {
      if (!scene?.built) return true; drop(true); if (part.simple) return simply.down(p); passed = false; if (handles.over(p.x, p.y)) { passed = true; return handles.down(p); } const g = kit.view.free ? path.hit(p.x, p.y) : null; if (g) { picked.cam = g; picked.role = null; const at = path.place(g).clone(), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(kit.view.camera.getWorldDirection(new THREE.Vector3()), at); mine = { grip: g, plane, at, from: p.ray.intersectPlane(plane, new THREE.Vector3()) ?? at.clone(), moved: false, x: p.x, y: p.y }; tell('pick'); return true; }
      const hit = pickAt(p); picked.cam = null; picked.role = hit?.role ?? null; offered = hit?.part ?? null; tell('pick'); return true;
    },
    move(p, dragging) {
      if (!scene?.built) return; if (part.simple) return simply.move(p, dragging); if (passed || !dragging) { handles.move(p, dragging && passed); if (!dragging) { path.hover = kit.view.free ? path.hit(p.x, p.y) : null; if (path.hover) document.body.style.cursor = 'grab'; } return; } if (!mine) return; if (!mine.moved) { mine.moved = true; send('begin', []); }
      let hit = p.ray.intersectPlane(mine.plane, new THREE.Vector3()); if (p.shift) { /* mit Umschalt waagerecht */ const flat = new THREE.Plane().setFromNormalAndCoplanarPoint(UP, mine.at); hit = p.ray.intersectPlane(flat, new THREE.Vector3()); if (hit && hit.distanceTo(mine.at) < 80) send('live', [{ kind: 'cam', grip: mine.grip, to: arr(hit) }]); return; } if (hit) send('live', [{ kind: 'cam', grip: mine.grip, to: arr(hit.sub(mine.from).add(mine.at)) }]);
    },
    up(p) { if (pull) return simply.up(p); if (passed) { passed = false; handles.up(); return; } const m = mine; mine = null; if (m?.moved) send('end', edits.list); }, cancel() { if (pull) return simply.cancel(); if (passed) { passed = false; handles.cancel(); return; } const m = mine; mine = null; if (m?.moved) send('cancel', []); },
  };
  const nice = (key: string) => (key ? FACES[key] ?? (key.startsWith('film_girl') ? 'Runa als Kind' : /^film_npc_/.test(key) ? kit.folk(key.slice(9)) ?? key.slice(9).replace(/^./, (c) => c.toUpperCase()) : anim().figures().find((f) => f.id === key)?.name ?? key.replace(/^(film|npc)_/, '').replace(/_/g, ' ')) : '');
  const kinds = [...new Set([...Object.keys(PropDefs), ...PLAN_PARTS.flatMap(kindsOf)])].sort(), lengths = new Map<string, number>(); for (const s of Object.values(SCRIPTS)) for (const x of s?.voice ?? []) lengths.set(x.name, x.dur);
  const srcOf = (name: string) => (name.startsWith('asset:') ? packFiles.get(name.slice(6)) : null) ?? `${(import.meta.env?.BASE_URL as string | undefined) ?? './'}audio/film/${name}.mp3`; let probe: HTMLAudioElement | null = null;

  const part: CutPart = {
    films: () => [...new Set([...Object.keys(FILMS), ...Object.keys(SCRIPTS)])].filter((x) => !isOwn(x)).map((x) => ({ id: x, name: FILMS[x]?.name ?? x, when: FILMS[x]?.when ?? '' })), setName: (x) => SETS[x.split('@')[0]!] ?? x,
    async load(x) { if (!reels.original(x)) { if (x in FILM_PARTS) await FILM_PARTS[x as keyof typeof FILM_PARTS].whole(); else await whenScript(x as FilmId); } const r = reels.base(x); if (!r) throw new Error(`Den Film „${x}“ gibt es nicht.`); for (const y of r.voice) lengths.set(y.name, y.dur); return r; },
    async loadAll() { await Promise.all(Object.values(FILM_PARTS).map((p) => p.whole())); for (const s of Object.values(SCRIPTS)) for (const x of s?.voice ?? []) if (!x.name.startsWith('../')) lengths.set(x.name, x.dur); },
    sources: () => part.films().flatMap((f) => { const r = reels.base(f.id); return r ? r.cuts.map((c, i) => ({ film: f.id, cut: c.id, set: c.set, dur: c.dur, name: `${f.name}, ${i + 1}: ${SETS[c.set] ?? c.set}` })) : []; }),
    get id() { return id; }, get busy() { return id ? busy : ''; }, get failed() { return Object.fromEntries(scene ? reels.troupeOf(scene.st)?.failed ?? [] : []); },
    open(x, r) { if (kit.film.playing) throw new Error('Gerade läuft ein Film im Spiel. Beende ihn zuerst.'); enter(); if (id !== x) { t = 0; kit.view.free = false; playing = false; hush(); picked.cam = null; picked.role = null; offered = null; } id = x; reel = r; reels.preview(x, r); build(); host.back = picture; host.post?.theme(THEMES.hub); busy = 'Schauplätze werden gebaut …'; tell('state'); },
    update(r) { if (!id || !scene) return; drop(); wish = null; /* seine Stellen meinten den alten Film */ reel = r; reels.preview(id, r); const s = SCRIPTS[id as FilmId]!; deck!.script = s; if (shape() !== sig) build(); t = Math.min(t, s.dur); if (!playing) { if (!edits.list.length || edits.phase !== 'live') later(); else if (edits.list[0]!.kind === 'stand') /* Beim Umstellen wird sie getragen: Ihr Weg unter der Maus ist kein Schritt */ reels.troupeOf(scene.st)?.rewind(); } else { tone()?.stop(0); play(true); } },
    close() { leave(); tell('closed'); }, get t() { return t; }, seek(x) { if (!deck) return; drop(); const to = Math.min(deck.script.dur, Math.max(0, x)), d = to - t, was = playing; if (was) play(false); if (!was && !stale && !job && d > 0 && d < 0.21) { const k = deck; for (let left = d; left > 1e-5; left -= STEP) { const h = Math.min(left, STEP); t += h; k.clock.seek(t); scene!.show(k, h, aspect); } t = to; } else { t = to; reels.troupeOf(scene!.st)?.rewind(); later(); } tell('tick'); if (was) play(true); },
    get playing() { return playing; }, play, speed: 1, loop: false, range: null, sound: true, frame: true, format: 'wide', get free() { return kit.view.free; }, set free(on) { if (!scene) return; drop(); if (on && !kit.view.free) kit.view.takeOver(); else if (!on) kit.view.free = false; tell('state'); }, get aspect() { return aspect; },
    pose() { const c = kit.view.camera, f = c.getWorldDirection(new THREE.Vector3()), cut = cutNow(), was = cut ? cameraAt(camOf(cut), t - cut.at, part.format === 'wide' ? 1.78 : 0.5, true) : null, d = was ? Math.max(0.6, Math.hypot(was.l[0] - was.p[0], was.l[1] - was.p[1], was.l[2] - was.p[2])) : 4; return { p: arr(c.position), l: arr(c.position.clone().addScaledVector(f, d)), fov: Math.round(c.fov * 10) / 10 }; },
    look() { if (!scene) return; drop(true); if (!kit.view.free) kit.view.takeOver(); const at = picked.cam ? path.at() : rootOf(picked.role)?.position ?? null, c = cutNow(); if (picked.role && at) { kit.view.focus(at.x, at.y + 0.9, at.z, 2); return; } if (!c) return; /* so weit zurück, dass die ganze Fahrt ins Bild passt */ const p = camOf(c)[part.format], b = new THREE.Box3(); for (const k of p) b.expandByPoint(v.set(...k.p)).expandByPoint(v.set(...k.l)); const m = b.getCenter(new THREE.Vector3()), r = Math.max(2, b.getSize(v).length() * 0.42), dir = new THREE.Vector3(...p[0]!.l).sub(new THREE.Vector3(...p[0]!.p)).setY(0).normalize(); Object.assign(kit.view.pose, { yaw: Math.atan2(dir.x, dir.z) + 0.8, pitch: 0.36, fov: 40 }); kit.view.focus(m.x, m.y, m.z, r); },
    tool: 'pos', get offered() { return offered; }, picked, edits, value(x, prop) { const r = role(x), k = r?.tracks.find((y) => y.prop === prop); return k?.keys.length ? valuesAt(k.keys, t) : prop === 'scale' || prop === 'opacity' || prop === 'visible' ? [1] : prop === 'color' ? [1, 0.7, 0.36, 1] : [0, 0, 0]; },
    parts() { if (partsNow) return partsNow; const h = hull(); if (!h) return []; const l = partsOf(h.inner), out = l.figures.flatMap((f, i): PartInfo[] => (seen(f.o) ? [{ ref: `${h.key}|p${i}`, name: nice(f.key) || `Figur ${i + 1}`, figure: f.key }] : [])); l.things.forEach((f, i) => { if (!seen(f.o)) return; const s = new THREE.Vector3(); try { new THREE.Box3().setFromObject(f.o).getSize(s); } catch { /* Netz ohne vollständiges Skelett, etwa im Garten: lässt sich nicht messen, also auch nicht anbieten */ return; } if (Number.isFinite(s.x) && s.length() < 60) out.push({ ref: `${h.key}|c${i}`, name: f.name || `Kulissenteil ${i + 1} (${s.x.toFixed(1).replace('.', ',')} × ${s.y.toFixed(1).replace('.', ',')} m)`, figure: null }); }); return offered ? [offered, ...out.filter((x) => x.ref !== offered!.ref)] : out; },
    props: () => kinds.map((x) => ({ id: x, name: x.replace(/_/g, ' ') })), themes: () => Object.keys(THEMES), moods, lentVoice: (x) => (Object.hasOwn(LENT_VOICE, x) ? LENT_VOICE[x] : undefined), drifts: () => Object.entries(DRIFTS).map(([x, d]) => ({ id: x, name: d.label, color: d.d.color })), voices: () => [...new Set([...lengths.keys(), ...Object.values(MANIFEST.voice).flatMap((tones) => Object.values(tones).flatMap((l) => (l ?? []).map((f) => `../${f.replace(/\.mp3$/, '')}`)))])].sort(), sounds: () => Object.keys(MANIFEST.sfx).sort(), tracks: () => Object.keys(MANIFEST.music).sort(), beds: () => [...Object.keys(MANIFEST.ambience).map((x) => `bed_${x}`), ...Object.keys(MANIFEST.sfx).filter((x) => !!infoOf(x).loop)].sort(),
    voiceLength(name) { const have = lengths.get(name); if (have) return Promise.resolve(have); return new Promise((ok) => { const a = new Audio(); a.preload = 'metadata'; const done = (d: number) => { if (Number.isFinite(d)) { lengths.set(name, Math.round(d * 100) / 100); ok(Math.round(d * 100) / 100); } else ok(2); }; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(NaN); a.src = srcOf(name); }); },
    hear(kind, name) { kit.audio.unlock(); if (kind === 'sound') { anim().fire({ id: 'hear', t: 0, kind: 'sound', name, gain: 1 }); return; } probe?.pause(); probe = new Audio(srcOf(name)); void probe.play().catch(() => {}); },
    simple: false, seen() { if (seenNow) return seenNow.list; const c = cutNow(), h = hull(); if (!c || !reel) return []; const taken = new Set<string>(), out: Seen[] = reel.roles.filter((r) => r.at < c.at + c.dur - 1e-3 && r.to > c.at + 1e-3 && (r.kind !== 'part' || objectOf(r.ref) || r.tracks.some((k) => k.prop === 'visible'))).map((r) => { const who = whoOf(r); taken.add(who); return { who, name: r.name, kind: r.kind, figure: r.kind === 'part' ? figOf(who)?.model.key.split('|')[0] ?? '' : r.kind === 'figure' ? r.ref : '', role: r.id, seen: !!objectOf(who) }; }); if (h) partsOf(h.inner).figures.forEach((f, i) => { const who = `${h.key}|p${i}`; if (!taken.has(who) && seen(f.o)) out.push({ who, name: nice(f.key) || `Figur ${i + 1}`, kind: 'part', figure: f.key, role: null, seen: true }); }); return out; },
    get who() { return whoNow(); }, set who(x) { const c = cutNow(), r = x ? reel?.roles.find((q) => whoOf(q) === x && (!c || (q.at < c.at + c.dur && q.to > c.at))) : null; picked.cam = null; picked.role = r?.id ?? null; offered = x && !r ? part.parts().find((q) => q.ref === x) ?? null : null; tell('pick'); },
    measure(cut) { const have = takeOf(cut); return have ? Promise.resolve(have) : new Promise((ok, no) => { if (!scene || !reel?.cuts.some((c) => c.id === cut)) { no(new Error('Diese Einstellung ist nicht offen.')); return; } if (playing) play(false); probeOf.push({ cut, ok, no }); }); }, take: takeOf, room() { const h = hull(); return h ? roomOf(h, t) : null; },
    spot(who) { if (seenNow) return seenNow.at.get(who) ?? null; const o = objectOf(who); if (!o) return null; const f = figOf(who), s = f ? sizeOf(f) : null; return { p: arr(o.getWorldPosition(new THREE.Vector3())), yaw: yawOf(o), tall: s ? s.body.hi[1] - s.body.lo[1] : 1.8 }; },
    aim(fn) { aimed = fn; if (!fn) { grab.target = null; document.body.style.cursor = ''; } }, get aiming() { return !!aimed; },
    rehearse(who, move) { if (!who || !move) { if (!trial) return; trial = null; const c = scene && reels.troupeOf(stage()); if (c) c.trial = null; later(); return; } if (!playing) { drop(); trial = { who, move, fresh: true }; } },
    can(who) { const f = figOf(who); if (!f) return []; const key = f.model.key.split('|')[0]!, own = [...(kit.registry.Classes.find(key) ? kit.registry.Abilities.all().filter((a) => a.classId === key).map((a) => a.id) : kit.registry.Enemies.find(key)?.abilities ?? kit.registry.Companions.find(key)?.abilities ?? [])]; return movesOf(f.model, own).filter((m) => m.kind !== 'gait').map((m) => ({ key: m.key, dur: lengthOf(f, m.key) })); },
    filmPose() { const c = cameraAtNow(); return c && { p: c.p, l: c.l, fov: Math.round(c.fov * 10) / 10 }; },
    cast: 'party', async run(x) { /* Der Klick kam aus dem Fenster des Editors; im Spiel selbst hat vielleicht noch niemand geklickt, dann bliebe der Film stumm */ kit.audio.unlock(); if (id) part.close(); const c = kit.app.prolog, s = kit.session; kit.clock.paused = false; const who = s ? partyOf(s) ?? previewCast('guardian') : previewCast('guardian'); if (s && kit.app.screen === 'game' && c) { c.interlude(x as FilmId, who); return new Promise((ok) => { let begun = false; const off = kit.on('frame', () => { if (kit.film.playing) begun = true; else if (begun) { off(); ok('done'); } }); }); } const others = [...kit.ui.children] as HTMLElement[]; for (const o of others) o.style.opacity = '0'; const end = await kit.film.play(x as FilmId, who); for (const o of others) o.style.opacity = ''; kit.render.setBackdrop({ kind: 'title' } as never); return end; },
    regions: () => kit.catalog.regions.map((r) => ({ id: r.id, name: r.name })), here() { const s = kit.session, me = s?.state.actors.find((a) => a.id === s.localId); return s && me ? { region: s.state.run.regionId, x: Math.round(me.x * 10) / 10, z: Math.round(me.z * 10) / 10 } : null; }, on(fn) { ears.add(fn); return () => { ears.delete(fn); }; },
    stills(list, done) { const name = (l: readonly StillWish[]) => l.map((x) => `${x.key}@${x.t}`).sort().join('|'); if (wish && name(wish.list) === name(list)) { wish.done = done; return; } drop(); wish = list.length ? { list: [...list], done } : null; }, get measuring() { return !!survey; }, get shooting() { return !!shots; },
  };
  return part;
};
