import * as THREE from 'three';
import type { Backdrop, BenchMode, BenchTools, GameSession, PerfInfo, PerfLog, RenderApi, StirNote, TrialDraw, TrialPart } from '../contracts/app';
import type { ClassId, RegionId } from '../contracts/ids';
import type { FigureLook, LevelMap, SimEvent } from '../contracts/sim';
import { listener } from './figures/anim/stir';
import type { SettingsSave } from '../contracts/meta';
import { lerp } from '../core/math';
import { turns } from '../core/turns';
import type { Environment, EnvDeps } from './environment';
import { THEMES } from './environment/theme';
import type { Fx, FxCtx } from './fx';
import { theWorld, worldSteps, type WorldParts } from './world';
import { createBackdrop, selectSteps, type BackdropScene } from './backdrop';
import { films } from './film/film';
import { theDeck } from '../film/deck';
import type { FilmCast, FilmId } from '../contracts/film';
import { CameraRig } from './camera';
import { LightPool } from './core/lights';
import { installDrawRuns } from './core/drawRuns';
import { solidContext, tuneContext } from './core/context';
import { byTurn } from './core/order';
import { installShadowOnly } from './core/shadowOnly';
import { installShadowPass } from './core/shadowPass';
import { flushUploads } from './core/uploads';
import { createTextures, type BakedTextures } from './core/textures';
import { CALM, createWorldUniforms } from './core/world';
import { Pacer } from './pacing';
import { Post, thinFloat } from './post';
import { engraveUniforms } from './style/engraving';
import { deviceInfo, Governor, guessPhone, guessTier, pixelScale, qualityFor, recallTier, rememberTier, topTier, type Phone, type QualitySettings, type Tier } from './quality';
import { settled } from './core/fence';
import { rest } from './core/rest';
import { FRAME_BYTES, primeShip, shipSteps } from './core/ship';
import { orderShadows } from './core/shadowOrder';
import { CASTERS, ProgramKeeper, kindsIn, linked, warmSteps, type WarmPlan } from './core/warm';
import type { SightWindows } from './sight';
import { FigureStage, watchActor } from './stage';
import { Stills } from './still';
import type { Figure } from './figures';
import { fetchPack } from './figures/packs';
import { seeFrom } from './figures/core/stages';
import { beside, bits, finishSteps, meanwhile, type Steps } from './figures/core/tables';
import { Warmup } from './warm';
import { GpuMeter, rough } from './meter';
import { Trace } from './trace';

/** So lange (ms) entstehen auf dem Titel je Bild Effekte */ const SIMMER = 4, /** … und nach so vielen Bildern beginnt das Vorbereiten der Bodentexturen: Der Titel blendet erst auf */ SETTLE = 12;
/** Nach einem Kontextverlust: so lange (ms) je Bild, solange nichts zu sehen ist, hinter einem Fenster, und als Ziel für ein Stück im laufenden Spiel */ const HEAL = { dark: 16, covered: 8, live: 4 }; /** Sekunden: so oft höchstens frischt sich der Vorrat an Zeichenzuständen auf */ const FRESH = 5;
/** Vor der ersten Karte gibt es nichts zu zeigen */ const NO_FX: Fx = { handle() {}, update() {}, reset() {}, dispose() {} };

/** Verbindet Kamera, Umgebung, Figuren, Effekte, Nachbearbeitung und Qualitätsautomatik. */
export class Renderer implements RenderApi {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private rig = new CameraRig(); private u = createWorldUniforms(); private stage = new FigureStage(this.scene, this.u, () => this.q, () => !!this.back?.film); /** kommt mit der Welt */ private sight = { it: null as SightWindows | null, clear() { this.it?.clear(); }, update(...a: Parameters<SightWindows['update']>) { this.it?.update(...a); } }; private warmup = new Warmup();
  private env: Environment | null = null; private map: LevelMap | null = null; private fx: Fx; private tex: BakedTextures; private lights: LightPool; private post: Post | null = null; private thin?: boolean; private mats: EnvDeps['mats'] = new Map();
  private back: BackdropScene | null = null; private backSpec: Backdrop | null = null;
  private q: QualitySettings; private gov: Governor; private device: Tier; /** geschätzte Stufe ohne gemerkte Senkung: Sie bestimmt die Schärfe der Menübühne */ private guess: Tier; private top: Tier; private phone: Phone; private choice: SettingsSave['quality'] | null = null; private setZoom = NaN; private programs: ProgramKeeper;
  /** Fläche der Leinwand in Punkten (nicht die des Fensters: iOS verkleinert `innerWidth` beim Hineinzoomen) */ private w = 1; private h = 1; private sized = ''; private face = ''; /** Rechenzeit des ganzen letzten Bildes, von der Hauptschleife gemeldet */ private spent = 0; /** Fenster oder Pause: Die Messung ruht */ private quiet = false; private pacer = new Pacer(); /** Leistungsschreiber für „Leistungsbericht kopieren“; das Messblatt ersetzt ihn durch seinen ausführlichen */ private trace: PerfLog = new Trace(); /** nur mit Messblatt */ private laps: PerfLog['laps'] | null = null; private meter: GpuMeter; /** Kampf läuft: kein Umbau und kein höherer Takt auf Probe */ private fight = false;
  private lastNow = 0; private cpu = 0; private lost = false; private ray = new THREE.Raycaster(); private ndc = new THREE.Vector2(); private v = new THREE.Vector3();
  perf: PerfInfo = { fps: 60, frameMs: 16, tier: 'medium', drawCalls: 0, triangles: 0, pixelRatio: 1, memoryMb: 0 };

  constructor(canvas: HTMLCanvasElement) {
    // Schatten entstehen in jedem Bild: Mit halber Rate ziehen sie Laufenden sichtbar nach, gespart wären nur 3 bis 10 Aufrufe
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, context: solidContext(canvas), antialias: false, powerPreference: 'high-performance', depth: false, stencil: false })); gl.info.autoReset = false; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; tuneContext(gl); gl.setOpaqueSort(byTurn as never); installShadowPass(gl); installShadowOnly(gl); installDrawRuns(gl); this.scene.matrixAutoUpdate = false; gl.toneMapping = THREE.NeutralToneMapping;
    gl.debug.checkShaderErrors = !!import.meta.env?.DEV; // die Fehlerabfrage wartet auf jede Übersetzung einzeln
    const d = deviceInfo(gl.getContext()); this.phone = guessPhone(d); this.top = topTier(d); this.guess = guessTier(d); this.device = recallTier(this.guess); this.gov = this.govern(true, this.device); this.meter = new GpuMeter(gl.getContext() as WebGL2RenderingContext, (ms, least) => { if (this.odd) return; if (!rough(ms, least)) this.trace.measured(ms); if (this.tour?.still) return; if (!this.quiet) this.gov.drawn(ms, least); if (!this.backSpec && !this.quiet) this.pacer.drawn(ms, this.fight, this.perf.drawCalls, least, this.meter.coarse); }); this.q = qualityFor(this.device, this.phone); this.programs = new ProgramKeeper(gl);
    // Kontextverlust (iOS bei Speicherdruck): Three.js lädt Puffer selbst neu, die GPU-gebackenen Texturen müssen wir neu erzeugen
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.halt(); canvas.style.transition = ''; canvas.style.opacity = '0'; this.stills.drop(); this.tellLost(true); });
    canvas.addEventListener('webglcontextrestored', () => { tuneContext(gl); installShadowPass(gl); installShadowOnly(gl); installDrawRuns(gl); /* der Schattendurchgang ist ein neuer */ this.programs.forget(); this.stage.resend(); this.sized = this.face = ''; this.resize(); this.mend = this.reviving(); if (this.lifting) finishSteps(this.mend); /* mitten im Laden zeichnet niemand, der es Bild für Bild erledigte */ });
    this.stills = new Stills(gl, () => this.q, (scene) => this.programs.scan(scene)); this.tex = createTextures(gl); primeShip(gl); this.lights = new LightPool(this.scene, this.q); this.fx = this.makeFx(); this.applyQuality(); this.resize();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(canvas);
  }
  private tellLost: (lost: boolean) => void = () => {}; onLost(fn: (lost: boolean) => void) { this.tellLost = fn; }
  /** Ruhende Netze, für Werkzeuge */ readonly rest = rest; seats?: RenderApi['seats']; aiming?: RenderApi['aiming'];
  onStir(fn: (note: StirNote) => void) { listener.tell = fn; }
  get yaw() { return this.rig.yaw; }
  private get deps(): EnvDeps { return { scene: this.scene, q: this.q, u: this.u, tex: this.tex, lights: this.lights, mats: this.mats }; }
  private makeFx(): Fx { return theWorld.now ? theWorld.now.createFx(this.fxCtx) : NO_FX; }
  private get fxCtx(): FxCtx {
    return {
      scene: this.scene, q: this.q, u: this.u, tex: this.tex, lights: this.lights, figure: (id) => this.stage.figs.get(id), heightAt: (x, z) => { const y = this.env?.field.heightAt(x, z) ?? 0; return this.map?.sea ? Math.max(-0.16, y) /* auf dem Spiegel (liquids, WATER_Y), nicht am Meeresgrund: Strudel, Licht und Einschläge */ : y; }, seats: () => this.seats?.() ?? [], aiming: () => this.aiming?.() ?? null,
      shake: (x, z, p) => this.rig.shake(x, z, p), kick: (d, a) => this.rig.kick(d, a), hitstop: (ids, t) => this.stage.hitstop(ids, t),
      flash: (c, s, d) => this.post?.flash(c, this.rig.reduced ? Math.min(0.12, s * 0.3) : s, d),
      shock: (x, z, s) => { if (this.rig.reduced) return; const p = this.worldToScreen(x, 0.5, z); this.post?.shock(p.x / this.w, 1 - p.y / this.h, s); },
    };
  }

  // ---- Qualität
  private applyQuality() {
    const q = this.q; this.post?.dispose(); this.post = q.postfx ? new Post(q.tier === 'high' ? 4 : q.tier === 'medium' ? 2 : 0, q.bloom, this.thin ??= thinFloat(this.gl), this.u) : null; this.sized = ''; if (this.env) this.post?.theme(this.env.theme);
    this.gl.shadowMap.enabled = q.shadows; this.u.uRimInk.value = q.outline === 'hull' ? 1 : 0; this.perf.tier = q.tier; this.perf.detail = q.detail;
  }
  /** Stufe wechseln: Lichtvorrat, Effekte, Nachbearbeitung und Umgebung neu aufsetzen, Kameralage bleibt */
  private setTier(t: Tier) {
    if (this.q.tier === t) return; this.trace.note(`Stufe ${t}`); this.q = qualityFor(t, this.phone); const had = this.fx !== NO_FX; this.fx.dispose(); this.lights.configure(this.q); this.dropMaterials(); this.fx = had ? this.makeFx() : NO_FX; /* vor der ersten Karte entstehen sie in Schritten */ this.applyQuality(); this.resize();
    const m = this.map, { x, z } = this.rig.focus; if (m) { this.buildLevel(m); this.rig.snap(x, z); } if (this.backSpec) this.setBackdrop(this.backSpec);
  }
  /** Weltmaterialien bleiben über Kartenwechsel erhalten (keine Neuübersetzung), nur eine neue Stufe verwirft sie */
  private dropMaterials() { for (const m of this.mats.values()) m.dispose(); this.mats.clear(); }
  /** Handys zeichnen sparsamer, solange das System sie bremst; am Rechner sind 30 Bilder eher die Anzeige selbst */
  private govern(auto: boolean, t: Tier) { const g = new Governor(auto, t, this.top); if (this.phone !== 'none') g.cool = 0.875; return g; }
  applySettings(s: SettingsSave) {
    this.pacer.saving = s.frameRate === '60'; this.pacer.phone = this.phone !== 'none'; this.pacer.steady = this.pacer.phone && s.frameRate !== 'max';
    if (s.cameraZoom !== this.setZoom) this.rig.zoom = this.setZoom = s.cameraZoom; // von Hand gewählter Zoom bleibt bei anderen Änderungen; cameraYaw alter Spielstände wird ignoriert
    this.rig.shakeScale = s.shake; this.rig.reduced = s.reducedMotion; this.u.uMotion.value = s.reducedMotion ? CALM : 1;
    if (s.quality !== this.choice) { this.choice = s.quality; const t = s.quality === 'auto' ? this.device : s.quality; this.gov = this.govern(s.quality === 'auto', t); this.gov.enter(this.backSpec ? 'menu' : 'world'); this.setTier(t); this.resize(); }
  }
  /** Die Menübühne ist leicht: Eine Senkung, die der Spielwelt galt, macht sie nicht unscharf */
  private get sharpness() { if (!this.backSpec || !this.gov.auto) return this.q; const g = qualityFor(this.guess, this.phone); return g.renderScale > this.q.renderScale ? g : this.q; }
  /** `fresh`: Fläche neu messen. Das erzwingt ein Layout; mitten im Umbau der Oberfläche (Fenster geht auf oder zu) kostet es ein halbes Bild, und eine echte Änderung meldet ohnehin der ResizeObserver. */
  resize(fresh = true) {
    const el = this.gl.domElement; if (fresh || !this.w || typeof ResizeObserver === 'undefined') { this.w = el.clientWidth || innerWidth; this.h = el.clientHeight || innerHeight; }
    const { w, h } = this, p = pixelScale(w, h, devicePixelRatio, this.sharpness, this.odd?.part === 'punkte' ? Math.SQRT1_2 : this.gov.scale * (this.tour?.pixels ?? 1)), r = p.ratio, canvas = this.post ? p.base : r; this.gov.min = p.min;
    const key = `${w}x${h}@${canvas}/${r}`; if (key === this.sized) return; this.sized = key; // iOS meldet beim Drehen und bei der Leiste vieles mehrfach; jedes Setzen leert das Bild
    const face = `${w}x${h}@${canvas}`; if (face !== this.face) { /* nicht bei jeder Reglerstufe: Schon das Setzen derselben Größe legt die Leinwand neu an */ this.face = face; if (this.gl.getPixelRatio() !== canvas) this.gl.setPixelRatio(canvas); this.gl.setSize(w, h, false); } this.rig.resize(w, h); this.post?.setSize(Math.round(w * r), Math.round(h * r)); this.perf.pixelRatio = r;
    engraveUniforms.uResolution.value.set(w * r, h * r); engraveUniforms.uLinePx.value = Math.max(4.4, 4.6 * r); engraveUniforms.uOutlinePx.value = Math.max(1.1, 1.25 * r);
  }

  // ---- Welt und Menüs
  setLevel(map: LevelMap | null) { finishSteps(this.raiseLevel(map)); }
  expect(region: RegionId) { theWorld.fetch()?.wakeProps(region); this.stage.expect(region); }
  /** Umgebung und Effekte holen und die Effekte bauen, falls sie noch fehlen. Der Titel kommt ohne sie aus. */ *prepare(): Steps { yield* this.effects(yield* worldSteps()); }
  /** Dasselbe in Schritten, siehe app/loading.ts. Bricht jemand ab, räumt der nächste Aufbau das Halbfertige weg. */
  *raiseLevel(map: LevelMap | null, s?: GameSession): Steps { this.trace.note(map ? `Karte ${map.regionId}` : 'Karte verlassen'); this.pacer.onLevel(!!map && map.regionId !== 'hub'); if (map && !this.back?.film && this.gov.onLevel()) { this.map = null; if (this.gov.auto && this.gov.sure) rememberTier(this.gov.tier); this.setTier(this.gov.tier); } this.lifting++; try { yield* this.levelSteps(map, s); } finally { this.lifting--; } }
  /** Laufende Aufbauten: Läuft davor ein Film, sagt sein Takt gerade nichts über das Gerät. */ private lifting = 0;
  private buildLevel(map: LevelMap | null) { finishSteps(this.levelSteps(map)); }
  /** Alle Effekte in Schritten, rund hundert Modelle. Auf dem Titel beginnt es schon in der ruhigen Zeit (`ahead`); wer eher losspielt, führt Angefangenes zu Ende. */
  private *effects(world: WorldParts): Steps {
    while (this.fx === NO_FX) {
      const q = this.q; if (this.brewing?.q !== q) { this.brewing?.steps.return(undefined as never); this.brewing = { q, steps: world.fxSteps(this.fxCtx) }; } /* für eine andere Stufe begonnen: von vorn */
      let r: IteratorResult<unknown, Fx>; try { r = this.brewing.steps.next(); } catch (e) { this.brewing = null; throw e; } if (r.done) { this.brewing = null; this.fx = r.value; } else yield r.value as void | 'wait';
    }
  }
  private brewing: { q: QualitySettings; steps: Steps<Fx> } | null = null;
  /** zählt die Aufbauten: Ein neuer beendet den, der noch zwischen zwei Schritten steht */ private building = 0;
  /** Schritte, solange kein neuerer Aufbau begonnen hat; dann `null`. Halbfertiges räumen sie selbst weg. */
  private *newest<T>(nr: number, g: Steps<T>): Steps<T | null> { try { for (;;) { const r = g.next(); if (r.done) return r.value; yield r.value; if (nr !== this.building) return null; } } finally { g.return(undefined as never); } }
  private *levelSteps(map: LevelMap | null, s?: GameSession): Steps { rest.hush = bits.covered = !!map; const nr = this.building + 1; try { yield* this.raising(map, s); } finally { if (nr === this.building) rest.hush = bits.covered = false; } }
  private *raising(map: LevelMap | null, s?: GameSession): Steps {
    const nr = ++this.building, cam = this.rig.cam; if (!this.lost) this.halt();
    this.sight.clear(); this.env?.dispose(); this.env = null; this.map = map; this.stage.clear(); this.fx.reset(); if (!map) return; yield; if (nr !== this.building) return; if (theWorld.now) yield* this.newest(nr, theWorld.now.askFiles(map)); if (nr !== this.building) return; yield* this.newest(nr, this.stage.arriving(map.regionId, s)); if (nr !== this.building) return;
    const world = yield* this.newest(nr, worldSteps()); if (!world) return; this.sight.it ??= new world.SightWindows(this.scene, this.u); yield* this.newest(nr, this.effects(world)); if (nr !== this.building) return;
    const { tiles } = this; this.tiles = null; if (tiles) yield* this.newest(nr, tiles); /* was hinter dem Titel begann, zu Ende bringen */ if (nr !== this.building) return; yield* this.newest(nr, this.tex.floors(this.gl, map.ground)); if (nr !== this.building) return;
    // Die Figuren entstehen, während die Umgebung auf den Helfer oder später auf die Grafikkarte wartet.
    let figs: Figure[] = [], clear = () => {}; const done = new WeakSet<THREE.Object3D>(), { stage } = this, crew = (function* (): Steps { if (s) yield* stage.casting(s); figs = yield* stage.preloading(map.regionId, !!s?.state.spec.early, s); })();
    try {
      const env = yield* this.newest(nr, beside(world.environmentSteps(this.deps, map), crew)); if (!env) return;
      this.env = env; this.post?.theme(this.env.theme); this.gl.toneMappingExposure = this.env.theme.exposure; this.rig.snap(map.spawn.x, map.spawn.z); yield; if (nr !== this.building) return;
      // Shader vor dem ersten Bild übersetzen, auch die unsichtbarer Effektnetze
      this.env.update(0.016, this.rig.focus, null, cam); yield* this.newest(nr, this.env.print.ready(this.gl)); if (nr !== this.building) return;
      yield* this.newest(nr, s ? beside(meanwhile(this.arraying(cam, done), crew), stage.trying(s)) : meanwhile(this.arraying(cam, done), crew)); if (nr !== this.building) return;
      for (const f of figs) { f.root.position.copy(this.rig.focus); this.scene.add(f.root); } clear = this.probes(figs); for (const o of [...figs.map((f) => f.root), ...this.warmup.roots, ...this.stage.late]) { this.translate(this.scene, cam, o); yield; if (nr !== this.building) return; }
      /* auch hinter einem Film: Er hat eigene Uniforms, und ohne Probe stünde die Zuflucht danach über eine halbe Sekunde still */ if (s) { const had = new Set<THREE.Object3D>(); this.scene.traverse((o) => { had.add(o); }); yield* this.newest(nr, this.dressing(s)); if (nr !== this.building) return; /* was dabei dazukam, ebenso vorab bestellen */ yield* this.newest(nr, this.ordering(this.scene, cam, (o) => !had.has(o))); } if (nr !== this.building) return;
      yield* this.newest(nr, shipSteps(this.gl, this.scene)); if (nr !== this.building) return; flushUploads(this.gl); /* das Bild des Holzschilds in einem eigenen Schritt statt beim Binden der Programme */ yield; if (nr !== this.building) return; yield* this.newest(nr, this.warming(this.scene, cam, { done, first: 16, seen: this.rolls })); if (nr !== this.building) return;
      const body = map.regionId === 'hub' ? this.warmup.model : null; if (body) { yield* this.newest(nr, this.stills.ahead(body)); seeFrom(cam); /* sonst wählten die Figuren ihr Netz nach der Kamera des Standbilds */ } if (nr !== this.building) return; // in der Zuflucht entsteht gleich das Standbild des Helden
      this.warmed = this.gl.info.programs?.length ?? 0; yield* this.newest(nr, settled(this.gl)); // sonst stünde das erste Bild, bis die Grafikkarte alles davor erledigt hat
    } finally { clear(); crew.return(); for (const f of figs) { this.scene.remove(f.root); f.dispose(); } }
  }
  /** Shader der Umgebung in Auftrag geben; während sie nebenher entstehen, gehen die Netze hinüber, danach je Shader ein Vertreter */
  private *arraying(cam: THREE.Camera, done: WeakSet<THREE.Object3D>): Steps { yield* this.ordering(this.scene, cam); /* einzeln: In WebKit hält jeder Auftrag an, alle zusammen bis 0,8 s, auch mitten im Anfangsfilm */ this.translate(this.scene, cam); yield; yield* shipSteps(this.gl, this.scene, (o) => o.visible); yield* this.warming(this.scene, cam, { samples: true, done, seen: this.rolls }); }
  /** Ein Film läuft sichtbar, während sich dahinter die Welt aufbaut */ private rolls = () => !!theDeck.now?.rolling;
  /** Generalprobe hinter dem Ladebild: Was sonst alles im ersten Bild entstünde (Figuren, Bewohner, benutzbare Dinge), kommt nacheinander an die Reihe. */
  private *dressing(s: GameSession): Steps { const { rig } = this; rig.update(s, 0.016); seeFrom(rig.cam); /* sonst gälte noch die nahe Kamera aus Film oder Titel, und alle trügen ihr feinstes Netz */ this.stage.sync(s, 0.016); yield; rig.update(s, 0.016); if (this.env) yield* this.env.arrive(rig.focus, s); seeFrom(rig.cam); this.env?.update(0.016, rig.focus, s, rig.cam); yield; if (this.env && this.sight.it) yield* this.sight.it.rehearse(rig.cam, this.env.occluders); this.fx.update(0.016, s, rig.cam); yield; }
  /** Kurz vor dem Schnitt vom Film in die Welt: Was ihr erster Schritt hingestellt hat, entsteht jetzt, je Filmbild ein Teil. Der Film behält derweil seine Kamera: Nach ihr wählen seine Figuren ihr Netz. */
  *rehearse(s: GameSession): Steps {
    const { rig, back } = this; if (!back?.film || !this.env || this.lost) return; const env = this.env, parts = this.dressing(s);
    try { for (;;) { const r = parts.next(); seeFrom(back.camera); if (r.done) return; yield r.value; if (this.back !== back || this.env !== env || this.lost) return; seeFrom(rig.cam); } } finally { parts.return(); seeFrom((this.back ?? { camera: rig.cam }).camera); }
  }
  /** Arbeit, die sich auf mehrere Bilder verteilt: nach einem Kontextverlust alles neu, sonst den Vorrat an Zeichenzuständen auffrischen */ private mend: Steps | null = null; /** so viele Programme gab es, als zuletzt alles vorgewärmt war */ private warmed = 0; private freshAt = 0;
  private halt() { const m = this.mend; this.mend = null; m?.return(); }
  /** Ein Stück davon, höchstens `ms` lang, mindestens einen Schritt */
  private heal(ms: number) {
    const g = this.mend; if (!g) return; for (const end = performance.now() + ms; ; ) { const r = g.next(); if (r.done) { if (this.mend === g) this.mend = null; return; } if (r.value === 'wait' || this.mend !== g || performance.now() >= end) return; }
  }
  /** Der Kontext ist zurück, die Grafikkarte leer: erst was gerade zu sehen ist, dann wieder ein Bild, der Rest nebenher. Alles auf einmal hielt das iPhone 230 bis 385 ms an, und was da nicht zu sehen war, entstand mitten im nächsten Kampf. */
  private *reviving(): Steps {
    const { gl, post, back } = this, scene = back?.scene ?? this.scene, cam = back?.camera ?? this.rig.cam;
    try {
      primeShip(gl); yield* this.tex.rebake(gl); if (post) yield* post.prime(gl); if (this.env) { this.env.print.forget(); yield* this.env.print.ready(gl); }
      const seen = new Set<THREE.Object3D>(), only = (o: THREE.Object3D) => seen.has(o); scene.traverseVisible((o) => { seen.add(o); }); yield* this.ordering(scene, cam, only); yield* shipSteps(gl, scene, undefined, { only }); yield* linked(gl);
      yield* warmSteps(gl, scene, cam, post?.target ?? null, { samples: true, first: 4, only }); yield* settled(gl);
    } catch (e) { console.warn('Bild wiederherstellen', e); } // dann entsteht der Rest eben beim Zeichnen
    gl.shadowMap.needsUpdate = true; this.lost = false; this.veiled = true; this.gov.rest(3); this.pacer.rest(1.5); this.mend = this.env ? this.tending(true) : null; this.tellLost(false);
  }
  /** Was nur zum Vorwärmen in der Szene steht; das Ergebnis räumt es weg */ private probes(figs: Iterable<Figure>) { const a = this.warmup.stand(this.scene, figs, this.q), b = this.stage.prop(); return () => { a(); b(); }; }
  /** Shader in Auftrag geben, je Art einen Vertreter und Schritt */ private *ordering(scene: THREE.Scene, cam: THREE.Camera, only?: (o: THREE.Object3D) => boolean): Steps { for (const o of kindsIn(scene, only)) { this.paints(scene, cam, o); yield; if (orderShadows(this.gl, scene, cam, o)) yield; } }
  /**
   * Hält alles bereit, was die Karte je zeichnen kann. ANGLE behält unter Metal nur 96 Zeichenzustände und wirft dann die ältesten weg, bis 64 übrig sind (mtl_pipeline_cache.h): Ein Film genügt, und Effekte,
   * die seit dem Laden nicht zu sehen waren, entstünden mitten im Kampf neu. Einmal gezeichnet, gelten sie wieder als frisch. `anew`: Die Grafikkarte ist leer, auch Shader und Netze fehlen.
   */
  private *tending(anew: boolean): Steps {
    const { gl, scene } = this, { cam } = this.rig, clear = this.probes(this.stage.figs.values());
    try { if (anew) { yield* this.ordering(scene, cam); yield* linked(gl); yield* shipSteps(gl, scene, undefined, { most: FRAME_BYTES * 2 }); } yield* warmSteps(gl, scene, cam, this.post?.target ?? null, { samples: true, first: 2, ms: HEAL.live, seen: () => !anew /* nach einem Kontextverlust eilt es, sonst nicht */ }); }
    finally { clear(); } this.programs.scan(scene); this.warmed = gl.info.programs?.length ?? 0; this.freshAt = performance.now() + FRESH * 1000;
  }
  /** Nach einem Verlust liegt die Leinwand dunkel, bis wieder ein ganzes Bild steht; dann blendet sie auf */ private veiled = false;
  private compile(scene: THREE.Scene, cam: THREE.Camera) { finishSteps(this.compiling(scene, cam)); }
  private *compiling(scene: THREE.Scene, cam: THREE.Camera, plan?: WarmPlan): Steps { this.post?.order(this.gl); this.translate(scene, cam); yield; yield* this.warming(scene, cam, plan); }
  /** Shader einer Szene oder eines Teils davon in Auftrag geben */
  private translate(scene: THREE.Scene, cam: THREE.Camera, part: THREE.Object3D = scene) { this.paints(scene, cam, part); orderShadows(this.gl, scene, cam, part, part === scene ? CASTERS : []); }
  /** nur die des Hauptbilds */ private paints(scene: THREE.Scene, cam: THREE.Camera, part: THREE.Object3D) { if (this.post) this.post.warm(this.gl, scene, cam, part); else this.gl.compile(part, cam, part === scene ? null : scene); }
  private *warming(scene: THREE.Scene, cam: THREE.Camera, plan?: WarmPlan): Steps { const { gl } = this; yield* linked(gl); yield* warmSteps(gl, scene, cam, this.post?.target ?? null, plan); this.programs.scan(scene); gl.shadowMap.needsUpdate = true; this.gov.rest(3); this.pacer.rest(1.5); }
  /** Menühintergrund, der hinter dem Ladebild schon fertig dasteht; `setBackdrop` mit derselben Bestellung übernimmt ihn */ private standing: { key: string; scene: BackdropScene } | null = null;
  private strike() { const s = this.standing; this.standing = null; s?.scene.dispose(); }
  /** Die Heldenwahl in Schritten vorbauen, übersetzen und vorwärmen. Am Stück stand die Seite dafür beim ersten Besuch rund eine Sekunde. */
  *raiseBackdrop(b: Backdrop): Steps {
    if (b.kind !== 'select' || this.lost) return; this.strike(); const { q } = this, scene = yield* selectSteps(b, this.deps); if (!scene) return; const mine = (this.standing = { key: JSON.stringify(b), scene }); let done = false;
    try { yield* this.ordering(scene.scene, scene.camera); yield; yield* this.compiling(scene.scene, scene.camera); done = this.q === q; } finally { if (!done && this.standing === mine) this.strike(); }
  }
  setBackdrop(b: Backdrop | null) {
    this.backSpec = b; this.gov.enter(b ? 'menu' : 'world'); this.resize();
    const film = this.back?.film; this.back?.dispose(); this.back = null; if (film && this.env) this.gl.toneMappingExposure = this.env.theme.exposure; if (!b) { this.strike(); seeFrom(this.rig.cam); if (this.env) this.post?.theme(this.env.theme); return; }
    const ready = this.standing?.key === JSON.stringify(b) ? this.standing.scene : null; if (ready) this.standing = null; else this.strike();
    this.back = ready ?? createBackdrop(b, this.deps, this.filmSteps); this.post?.theme(this.back?.theme ?? THEMES.hub); if (this.back && !this.back.film && !ready) this.compile(this.back.scene, this.back.camera);
  }
  /** Film im Hintergrund vorbauen; jedes Bild erledigt ein kleines Stück davon */
  prepareFilm(id: FilmId, cast: FilmCast) { films.prepare(id, cast, this.deps, this.filmSteps); }
  private filmSteps = (s: BackdropScene): Steps => this.filming(s.scene, s.camera);
  /** je Art ein Schritt: Ein ganzer Schauplatz auf einmal hielt das Bild an */ private *filming(scene: THREE.Scene, cam: THREE.Camera): Steps { yield* this.ordering(scene, cam); yield* this.compiling(scene, cam, { seen: () => !theDeck.now || theDeck.now.rolling /* hinter Titel und Heldenwahl vorgebaut; ist der Film schon bestellt, liegt Schwarz davor */ }); }
  /** Die Stilvorgabe legt die Blickrichtung fest. */
  rotateCamera(_d: number) {}
  zoomCamera(d: number) { this.rig.zoomBy(d); }
  handle(e: SimEvent, s: GameSession) { this.fx.handle(e, s); this.stage.handle(e, s); }
  watch(actorId: number | null) { watchActor(actorId); }
  private stills: Stills;
  still(id: ClassId, look: FigureLook, w: number, h: number, tint = 0) { return this.lost ? Promise.resolve(null) : this.stills.order(id, look, w, h, tint); }
  levelUp(actorId: number) { this.fx.levelUp?.(actorId); }

  // ---- Bild
  frame(s: GameSession | null, dt: number) {
    turns.next(); if (this.lost) return this.heal(HEAL.dark); const now = performance.now(), ms = now - this.lastNow, change = this.quiet || this.lifting || this.odd || this.tour?.still ? this.gov.idle(ms) : this.gov.frame(ms, Math.max(this.cpu, this.spent)); this.lastNow = now; if (change === 'tier' && !this.back?.film) { if (this.gov.sure) rememberTier(this.gov.tier); this.setTier(this.gov.tier); } else if (change === 'scale') this.resize(false);
    const { gl, rig, back, laps, odd } = this; gl.info.reset(); if (laps) this.trace.begin();
    let danger = 0; if (this.covered && !back?.film) { this.behind(s, dt); this.cpu = performance.now() - now; this.measure(ms, false); return; }
    if (back) { this.gov.busy = this.fight = false; this.sight.clear(); back.update(dt, this.w / this.h); if (back.film) { this.post?.theme(back.theme); gl.toneMappingExposure = back.theme.exposure; } else films.idle(3); if (!s) this.ahead(); }
    else {
      if (s) { this.stage.sync(s, dt); laps?.lap('Figuren'); danger = s.state.mood.danger; } this.gov.busy = this.fight = danger > (this.fight ? 0.1 : 0.3);
      rig.update(s, dt); this.env?.update(dt, rig.focus, s, rig.cam); const g = this.env?.regrade(); if (g) { this.post?.theme(g); gl.toneMappingExposure = g.exposure; } if (s && this.env) this.sight.update(s, this.stage.figs, rig.cam, dt, this.env.occluders); laps?.lap('Umgebung'); this.fx.update(dt, s, rig.cam); this.lights.update(dt, rig.focus); laps?.lap('Effekte');
    }
    flushUploads(gl); if (!back && s && this.env) { const n = gl.info.programs?.length ?? 0; if (!this.mend && !this.odd && !this.fight && n !== this.warmed && now > this.freshAt) this.mend = this.tending(false); if (this.mend && !this.odd) { this.heal(0); gl.shadowMap.needsUpdate = true; this.gov.rest(1); this.pacer.rest(1); gl.info.reset(); } }
    const scene = back?.scene ?? this.scene, cam = back?.camera ?? rig.cam, stand = back ? 1 : rig.stand; if (odd?.draw) odd.done(odd.draw(gl, scene, [...this.stage.figs.values()].map((f) => f.root), (again) => this.paint(scene, cam, again ? 0 : dt, danger, stand))); else if (!back?.dark) this.paint(scene, cam, dt, danger, stand);
    this.programs.keep(scene); if (this.veiled) { this.veiled = false; const { style } = gl.domElement; style.transition = 'opacity .35s'; style.opacity = ''; } back?.drawn?.(gl.domElement); this.stills.work(); laps?.lap('Zeichnen'); this.cpu = performance.now() - now; this.measure(ms);
  }
  private paint(scene: THREE.Scene, cam: THREE.Camera, dt: number, danger: number, stand: number) { const { gl } = this; if (scene === this.scene) this.env?.print.print(gl); if (this.post) this.post.render(gl, scene, cam, dt, danger, stand); else { gl.setRenderTarget(null); gl.render(scene, cam); } }
  /** Im Menü: was gleich nach dem Titel gebraucht wird, der Reihe nach */
  private ahead() {
    if (this.tiles && ++this.shownFor > SETTLE) { if (this.lost) { this.tiles.return(); this.tiles = this.floor(); } else if (this.tiles.next().done) this.tiles = null; return; }
    const world = theWorld.fetch(); if (world && fetchPack('foes')) fetchPack('lords'); if (!world || this.lifting || (this.fx !== NO_FX && !this.simmer)) return this.stage.idle();
    /* Effekte vor den Bewohnern: Ihre Shader braucht jedes Ziel, die Bewohner nur die Zuflucht. Wartet ein Shader, geht es solange bei denen weiter */
    const steps = (this.simmer ??= this.simmering(world)); for (const end = performance.now() + SIMMER; performance.now() < end; ) { const r = steps.next(); if (r.done) { this.simmer = null; return; } if (r.value === 'wait') return this.stage.idle(); }
  }
  private simmer: Steps | null = null;
  /**
   * Effekte bauen und gleich ihre Shader bestellen: Allein der aller Bodenzonen ist einer der größten im Spiel. Three.js übersetzt für die Lampen und den Nebel der Szene, die erst mit der Karte kommen; für den Augenblick
   * der Bestellung stehen darum die gleichen darin. Hinter dem Ladebild findet sie dann fertig vor, wer dieselbe Kennung verlangt.
   */
  private *simmering(world: WorldParts): Steps {
    yield* this.effects(world); const { scene, rig: { cam } } = this, moon = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(), fog = new THREE.Fog(0); moon.castShadow = this.q.shadows;
    for (const o of kindsIn(scene)) { const was = scene.fog; scene.add(moon, hemi); scene.fog = fog; try { this.paints(scene, cam, o); } finally { scene.remove(moon, hemi); scene.fog = was; } yield; yield* linked(this.gl); }
  }
  /** Die Bodentexturen des Grundspiels braucht jedes Gebiet: Hinter dem Ladebild hielten sie es eine halbe Sekunde auf. Ihr Shader entsteht neben dem Bild, gebacken wird eine Schicht je Bild */ private tiles: Steps | null = this.floor(); private *floor(): Steps { yield; yield* this.tex.floors(this.gl, []); } /** Bilder, seit das Menü steht */ private shownFor = 0;
  /**
   * Hinter einem Fenster, das alles abdeckt: Die Grafikkarte ruht. Vorgebaut wird weiter, denn genau jetzt wählt jemand sein Ziel. Zu mehreren läuft die Welt; damit sich dort nichts aufstaut,
   * altern Figuren und Effekte wie sonst. Steht die Welt, rechnet nur jedes vierte Bild, was ohnehin niemand sieht.
   */
  private behind(s: GameSession | null, dt: number) {
    const { rig, env } = this; this.gov.busy = this.fight = false; if (this.mend && !this.back) this.heal(HEAL.covered);
    if (this.back) films.idle(3); if (!s) this.ahead();
    else if (!this.back) { const rests = s.state.tick === this.stood; this.stood = s.state.tick; if (!rests || this.stage.building || ++this.dozed % 4 === 0) this.stage.sync(s, dt); if (!rests) { rig.update(s, dt); env?.update(dt, rig.focus, s, rig.cam); this.fx.update(dt, s, rig.cam); this.lights.update(dt, rig.focus); } }
    this.stills.work();
  }
  private covered = false; /** letzter Schritt der Welt hinter dem Fenster */ private stood = -1; private dozed = 0;
  cover(on: boolean) { if (this.covered === on) return; this.covered = on; this.stage.hold(on); this.stood = -1; if (!on) { this.gov.rest(1); this.pacer.rest(1); } }
  /** Weckruf der Anzeige: Schrittweite des nächsten Bildes in Sekunden, 0 = auslassen, siehe pacing.ts */
  pace(now: number) {
    const gap = now - this.woke; this.woke = now; this.meter.wake(); if (this.odd) return Math.min(0.1, Math.max(1, gap) / 1000); /* Die Probe zeichnet absichtlich schwer: Der Taktgeber soll daraus nichts lernen */
    if (this.tour?.still) this.pacer.rest(0.1); return this.pacer.step(now, this.spent, this.fight, this.quiet);
  }
  /** letzter Weckruf */ private woke = 0;
  /** Fenster, Gespräch oder Rückfrage offen: Die Oberfläche baut um, allein steht dazu die Welt. Beides sagt nichts über die Grafiklast. */
  calm(on: boolean) { this.quiet = on; this.gov.still(2.5); this.resize(false); }
  load(ms: number) { this.spent = ms; }
  report() {
    const d = deviceInfo(this.gl.getContext()), { q, perf } = this;
    return this.trace.text([`ROGUE DUO – Leistungsbericht`, `Browser: ${navigator.userAgent}`, `Bildschirm: ${this.w} x ${this.h} Punkte, Dichte ${devicePixelRatio}, ${d.cores} Kerne, ${d.gpu}`, `Stufe: ${perf.tier}${this.gov.auto ? ' (automatisch)' : ''}, Kantenglättung ${this.post?.target.samples ?? 0}, Schatten ${q.shadows ? q.shadowMap : 'aus'}, Bildrate ${this.pacer.saving ? '60' : `automatisch${this.pacer.steady && this.pacer.settled ? ', für diese Karte 60' : ''}`}`]);
  }
  /** Den Schreiber bringt das Messblatt mit, `extra` hängt schon daran */ probe(_extra: () => [string, string][], log: PerfLog) { this.trace = log; log.attach(this.gl); return (this.laps = log.laps); }
  /** laufende Grafikprobe */ private odd: { part: TrialPart; done: (ms: number) => void; draw?: TrialDraw } | null = null;
  trial(part: TrialPart | null, done: (ms: number) => void = () => {}, draw?: TrialDraw) { this.odd = part && { part, done, draw }; if (this.post) this.post.plain = part === 'leuchthof'; this.resize(false); this.gov.rest(3); this.pacer.rest(3); }
  /** laufende Laufprobe */ private tour: BenchMode | null = null;
  /** Jeder Abschnitt beginnt mit ganz gedrucktem Boden: Was nachzudrucken ist, geschieht hier, vor den Bildern, die zählen */
  bench(mode: BenchMode | null): BenchTools { this.tour = mode; this.resize(false); const print = this.env?.print; if (!this.lost) print?.print(this.gl, 999); return { governor: this.gov, pacer: this.pacer, meter: this.meter, print, trim: this.env?.trim }; }
  private seen = 0; /** Speicherstand nur einmal je Sekunde: Die Abfrage selbst kostet Chrome bis zu 2 ms */
  private measure(ms: number, /** false: hinter einem Fenster, nichts gezeichnet */ drawn = true) {
    const p = this.perf, r = this.gl.info.render; if (drawn) { p.drawCalls = r.calls; p.triangles = r.triangles; }
    if (ms < 250) p.frameMs = lerp(p.frameMs, ms, 0.05); p.fps = 1000 / p.frameMs; p.held = this.gov.held && !this.backSpec;
    const { memory: m, programs } = this.gl.info;
    // Der Abstand vor diesem Bild enthält die Arbeit des vorigen: Dazu gehören `spent` und dessen Teile, nicht die eigene Rechenzeit
    const log = this.trace, place = this.odd || this.tour ? 'Probe' : this.backSpec ? 'Menü' : this.quiet ? 'Fenster' : this.fight ? 'Kampf' : 'Welt';
    if (log.frame(ms, this.spent || this.cpu, this.pacer.tick * this.pacer.every, this.laps?.last ?? '', place, this.gov.scale)) log.close({ stock: [m.geometries, m.textures, programs?.length ?? 0], hz: this.pacer.tick ? 1000 / this.pacer.tick : 0, every: this.pacer.every, scale: this.gov.scale, px: p.pixelRatio, tier: p.tier, held: this.gov.held, calls: r.calls, tris: r.triangles, fight: this.fight, place: place === 'Kampf' ? 'Welt' : place });
    if (drawn && !this.odd && (p.frameMs > 21 || this.pacer.asks || this.gov.asks /* Ohne Beleg wird die Schärfe nicht gesenkt, und erst belegte Luft holt sie früher zurück */ || this.laps /* Messblatt: auch im flüssigen Bild, dort zeigt sich die Reserve */)) this.meter.after(performance.now()); if (this.seen++ % 60 === 0) p.memoryMb = Math.round(((performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576); (window as { __renderPerf?: PerfInfo }).__renderPerf = p;
  }
  screenToGround(px: number, py: number) { this.ray.setFromCamera(this.ndc.set((px / this.w) * 2 - 1, -(py / this.h) * 2 + 1), this.rig.cam); const o = this.ray.ray, t = -(o.origin.y - 0.9) / o.direction.y; return { x: o.origin.x + o.direction.x * t, z: o.origin.z + o.direction.z * t }; }
  worldToScreen(x: number, y: number, z: number) { const v = this.v.set(x, y, z).project(this.rig.cam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; }
}
export const createRenderer = (c: HTMLCanvasElement): RenderApi => new Renderer(c);
