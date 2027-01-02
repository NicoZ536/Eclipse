/**
 * Laufprobe des Messblatts (`?messen`): führt die Figur auf einem festen Weg und lässt je Abschnitt einen Teil der Arbeit ruhen. Ablauf und Auswertung stehen in render/walk.ts.
 * Ersetzt wird nur die Eingabe: kein Knopf gilt als gedrückt, die Welt rechnet wie immer. Der Weg meidet alles, was das Betreten auslösen könnte, und bleibt in schon betretenen Räumen.
 */
import type { BenchMode, GameSession, InputApi, RenderApi } from '../contracts/app';
import type { Actor, PlayerInput } from '../contracts/sim';
import type { Causes } from '../render/causes';
import { Course, walkText, type Leg } from '../render/walk';
import { resolveCircle, solidAt } from '../sim/movement';
import type { App } from './App';
import { MapTap, UploadHold, restore, same, snapshot } from './holds';

/** Länge des Wegs in Sekunden: Hin und zurück füllt er einen Abschnitt, umgekehrt wird nach der Uhr (darum `SPARE` Meter mehr); notfalls kürzere, in Metern */ const LENGTH = 1.1, SPARE = 0.5, SHORTER = [5, 4], /** geprüfte Richtungen */ WAYS = 24;
/** Abstand zu Gegnern (vom Weg aus), zu Dingen am Boden, zu Benutzbarem und Luft neben der Figur */ const FOE = 14, DROP = 4.5, THING = 1.2, AIR = 0.35;
/** So nah gilt das Ziel als erreicht */ const THERE = 0.35; /** Sekunden zwischen zwei Messungen der Grafikzeit */ const ASK = 0.12;
/** Am Ende so lange (s) für den Rückweg an den Anfang */ const HOME = 1.5;

export interface Path { ax: number; az: number; bx: number; bz: number }
const gapTo = (p: Path, x: number, z: number) => { const dx = p.bx - p.ax, dz = p.bz - p.az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - p.ax) * dx + (z - p.az) * dz) / l)) : 0; return Math.hypot(x - p.ax - dx * t, z - p.az - dz * t); };
const hero = (s: GameSession) => s.state.actors.find((a) => a.id === s.localId);
const danger = (s: GameSession, p: Path) => s.state.actors.some((a) => a.team === 'foes' && !a.dead && a.defId !== 'training_dummy' && gapTo(p, a.x, a.z) < FOE);

/** Freie gerade Strecke ab der Figur, null = hier ist keine */
export function findPath(s: GameSession, me: Actor): Path | null {
  const { map, state } = s, { discovered, goal } = state.run, hub = state.run.phase === 'hub', fresh = map.rooms.filter((r) => !hub && !discovered.includes(r.id)), r = me.radius + AIR;
  const ok = (p: Path, length: number) => {
    for (let d = 0; d <= length + 0.5; d += 0.25) {
      const k = d / length, x = p.ax + (p.bx - p.ax) * k, z = p.az + (p.bz - p.az) * k; if (solidAt(map, x, z) || (d > 0.5 && resolveCircle(map, state.gates, x, z, r).hit) || fresh.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.5)) return false;
    }
    if (goal && gapTo(p, goal.x, goal.z) < 4) return false; if (state.pickups.some((q) => gapTo(p, q.x, q.z) < DROP)) return false; if (state.interactables.some((i) => i.state !== 2 && gapTo(p, i.x, i.z) < Math.min(3, i.radius + THING))) return false;
    return !state.actors.some((a) => a.id !== me.id && a.team !== 'foes' && !a.dead && a.ownerId !== me.id && a.kind !== 'companion' && gapTo(p, a.x, a.z) < a.radius + r);
  };
  for (const length of [Math.min(8, (me.stats?.moveSpeed ?? 5.5) * LENGTH + SPARE), ...SHORTER]) for (let i = 0; i < WAYS; i++) { const a = me.facing + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2 * Math.PI) / WAYS, p = { ax: me.x, az: me.z, bx: me.x + Math.sin(a) * length, bz: me.z + Math.cos(a) * length }; if (ok(p, length)) return p; }
  return null;
}
/** Warum es hier und jetzt nicht geht; leer = es geht */
export function refusal(app: Pick<App, 'screen' | 'session' | 'alone' | 'paused' | 'social'>): string {
  const s = app.session, me = s && hero(s); if (app.screen !== 'game' || !s || !me) return 'Die Laufprobe braucht eine Karte, auf der ihr frei laufen könnt.';
  if (!app.alone || s.role !== 'solo' || s.visitors?.length || (app.social?.party?.members.length ?? 1) > 1) return 'Die Laufprobe geht nur allein, nicht im gemeinsamen Spiel.';
  if (app.paused || !['hub', 'active'].includes(s.state.run.phase) || me.dead || me.downed || me.statuses.some((q) => q.id === 'aboard')) return 'Gerade könnt ihr nicht frei laufen.';
  const here = { ax: me.x, az: me.z, bx: me.x, bz: me.z }; if (danger(s, here)) return 'Ein Gegner ist in der Nähe. Sucht euch erst eine ruhige Stelle.'; const p = findPath(s, me);
  return !p ? 'Hier ist zu wenig Platz. Stellt euch auf eine freie Fläche, ein paar Schritte weg von Dingen und Wänden.' : danger(s, p) ? 'Ein Gegner ist in der Nähe. Sucht euch erst eine ruhige Stelle.' : '';
}

/** Läuft den Weg hin und zurück; an der halben Zeit eines Abschnitts kehrt die Figur spätestens um */
export class Pace {
  private out = true; private from = 0; private turn = Infinity; stands = false; private home = false;
  constructor(readonly path: Path) {}
  begin(now: number, hold: number, stands: boolean) { this.out = true; this.from = now; this.turn = hold / 2; this.stands = stands; }
  /** Zurück an den Anfang und dort stehen bleiben */ goHome() { this.home = true; this.stands = false; this.out = false; }
  away(me: { x: number; z: number }) { return Math.hypot(me.x - this.path.ax, me.z - this.path.az); }
  /** Laufrichtung in der Welt */
  steer(now: number, me: { x: number; z: number }): { x: number; z: number } {
    const { path: p } = this; if (this.stands) return { x: 0, z: 0 }; if (this.out && now - this.from >= this.turn) { this.out = false; this.turn = Infinity; }
    for (let i = 0; i < 2; i++) { const dx = (this.out ? p.bx : p.ax) - me.x, dz = (this.out ? p.bz : p.az) - me.z, d = Math.hypot(dx, dz); if (d > THERE) return { x: dx / d, z: dz / d }; if (this.home) break; this.out = !this.out; } return { x: 0, z: 0 };
  }
}

/** Was die Probe vom Messblatt braucht */
export interface Gear { app: App; render: RenderApi; input: InputApi; causes: Causes; map: MapTap; /** Renderer von Three.js */ gl: () => { getContext(): unknown; shadowMap: { autoUpdate: boolean; needsUpdate: boolean } } }
const PAUSED = '#ui *,#ui *::before,#ui *::after{animation-play-state:paused!important}';

/** Ein Lauf der Probe. Alles Verstellte stellt `end` zurück, gleich auf welchem Weg sie endet */
export class WalkTrial {
  readonly course: Course; private pace: Pace; private session: GameSession; private uploads: UploadHold | null = null; private still = false; private ended = false; private sheet: HTMLStyleElement | null = null; private tools: ReturnType<NonNullable<RenderApi['bench']>>; private shots: { governor: ReturnType<typeof snapshot>; pacer: ReturnType<typeof snapshot> }; private every: number; private shadow: boolean; /** war der Vorabdruck des Bodens schon aus, das Zuschneiden am Bildrand? */ private bare: boolean; private whole: boolean; private sample: InputApi['sample']; private emit: App['emit']; private own: { sample: boolean; emit: boolean }; private hp: number; private walked = { x: 0, z: 0 }; private over = 0; private px = 0;
  /** `tell` einmal je Bild: Restzeit und Ansage; `done` genau einmal, danach ist alles wie zuvor */
  constructor(private gear: Gear, path: Path, touch: boolean, private done: (stopped: string) => void, private tell: (left: number, say: string) => void = () => {}, private clock = () => performance.now() / 1000) {
    this.began = clock(); const { app, render, input } = gear, s = (this.session = app.session!), me = hero(s)!, gl = gear.gl(); this.pace = new Pace(path); this.hp = me.hp; this.walked = { x: me.x, z: me.z };
    this.tools = render.bench!({}); this.shots = { governor: snapshot(this.tools.governor), pacer: snapshot(this.tools.pacer) }; this.every = this.tools.meter.every; this.tools.meter.every = ASK; this.shadow = gl.shadowMap.autoUpdate; this.bare = !!this.tools.print?.off; this.whole = !!this.tools.trim?.off; this.uploads = new UploadHold(gl.getContext() as WebGL2RenderingContext);
    this.own = { sample: Object.hasOwn(input, 'sample'), emit: Object.hasOwn(app, 'emit') }; this.sample = input.sample; this.emit = app.emit; const sample = input.sample.bind(input), emit = app.emit.bind(app);
    input.sample = (g, r): PlayerInput => { const p = sample(g, r); if (this.ended || g !== this.session) return p; const at = hero(g), to = at ? this.pace.steer(this.clock(), at) : { x: 0, z: 0 }; return { ...p, mx: to.x, mz: to.z, buttons: 0, targetId: 0 }; };
    app.emit = ((type: Parameters<App['emit']>[0], e: never) => { if (!(this.still && type === 'frame')) emit(type, e); }) as App['emit'];
    this.course = new Course(touch, this.began, (leg) => this.enter(leg));
  }
  /** Ein Abschnitt beginnt: gleiche Reglerstände für alle, dann ruht höchstens ein Teil */
  private enter(leg: Leg) {
    this.release(); const { part } = leg, gl = this.gear.gl(); this.pace.begin(this.clock(), leg.to - leg.from, part === 'stehen'); this.gear.map.hold = part === 'karte'; this.still = part === 'anzeige'; if (this.still) { this.sheet = document.createElement('style'); this.sheet.textContent = PAUSED; document.head.append(this.sheet); }
    if (part === 'schatten') gl.shadowMap.autoUpdate = false; if (part === 'boden' && this.tools.print) this.tools.print.off = true; if (part === 'rand' && this.tools.trim) this.tools.trim.off = true; if (part === 'uploads') this.uploads!.set(true); restore(this.tools.governor, this.shots.governor); restore(this.tools.pacer, this.shots.pacer);
    const mode: BenchMode = part === 'punkte' ? { pixels: Math.SQRT1_2, still: true } : part === 'regler' ? { still: true } : {}; this.gear.render.bench!(mode);
  }
  /** Nichts ruht mehr */
  private release() { const { shadowMap } = this.gear.gl(); this.gear.map.hold = false; this.still = false; this.sheet?.remove(); this.sheet = null; shadowMap.autoUpdate = this.shadow; if (this.tools.print) this.tools.print.off = this.bare; if (this.tools.trim) this.tools.trim.off = this.whole; this.uploads?.set(false); }
  /** Vor jedem Bild */
  before() {
    if (this.ended) return; const { app } = this.gear, s = this.session, me = hero(s), now = this.clock(); if (app.session !== s) return this.end('Ortswechsel'); if (!me || me.dead || me.downed) return this.end('Figur am Boden'); if (danger(s, this.pace.path) || s.state.mood.danger > 0.3) return this.end('Gegner in der Nähe'); if (me.hp < this.hp - 1) return this.end('Figur getroffen'); this.hp = me.hp;
    this.course.walked(Math.hypot(me.x - this.walked.x, me.z - this.walked.z)); this.walked = { x: me.x, z: me.z }; const going = this.course.step(now), { leg, next } = this.course, left = this.course.seconds - (now - this.began);
    if (!going) { if (!this.over) { this.over = now; this.release(); this.pace.goHome(); } if (this.pace.away(me) <= THERE || now - this.over > HOME) return this.end(''); }
    this.tell(Math.max(0, left), !going ? '' : leg?.part === 'finger' ? 'Jetzt den Daumen auf den Joystick legen und bewegen.' : next?.part === 'finger' ? 'Gleich: Daumen auf den Joystick.' : leg?.round === 3 ? 'Daumen vom Bildschirm nehmen.' : '');
  }
  private began = 0; private stoppedAt = 0;
  frame(ms: number, cpu: number, goal: number, why: string, scale: number) { const c = this.gear.causes.counts; this.px = this.gear.render.perf.pixelRatio; this.course.frame({ ms, cpu, goal, why, scale, px: this.px, sendBytes: c.sendBytes + c.paintBytes, kind: this.gear.causes.kind() }); }

  /** Beendet die Probe und stellt alles wieder her. `stopped` = Grund eines Abbruchs */
  end(stopped: string) {
    if (this.ended) return; this.ended = true; this.stoppedAt = this.clock(); const { app, render, input } = this.gear, gl = this.gear.gl(); this.release(); this.uploads!.end(); this.uploads = null;
    if (this.own.sample) input.sample = this.sample; else delete (input as Partial<InputApi>).sample; if (this.own.emit) app.emit = this.emit; else delete (app as Partial<Pick<App, 'emit'>>).emit;
    const live = render.bench!({}); this.tools.meter.every = this.every; restore(live.governor, this.shots.governor); restore(live.pacer, this.shots.pacer); render.bench!(null);
    const fine = same(snapshot(live.governor), this.shots.governor) && same(snapshot(live.pacer), this.shots.pacer) && gl.shadowMap.autoUpdate === this.shadow && (!live.print || (live.print.off === this.bare && (this.bare || !live.print.missing))) && (!live.trim || live.trim.off === this.whole) && !this.gear.map.hold && this.tools.meter.every === this.every;
    dispatchEvent(new Event('resize')); // die kleine Karte und die Anzeigen messen und malen sich einmal neu
    this.check = fine ? 'Danach geprüft: Regler, Schatten, Boden, Bildrand, Uploads, Oberfläche und Eingabe sind wieder wie vor der Probe.' : 'Achtung: Nach der Probe war nicht alles wie zuvor. Seite neu laden.'; this.done(stopped);
  }
  private check = '';
  /** Der Bericht, auch nach einem Abbruch */
  text(stopped = '') { return walkText(this.course.tallies, [this.check], stopped && `abgebrochen nach ${Math.round(this.stoppedAt - this.began)} s: ${stopped}`); }
}
