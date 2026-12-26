import type { Aiming, GameSession, InputApi, RenderApi, UiAction } from '../contracts/app';
import type { SettingsSave } from '../contracts/meta';
import type { AbilityDef } from '../contracts/defs';
import { BTN, type Actor, type PlayerInput } from '../contracts/sim';
import { toWorld, type Deck, type Device, type MenuAction } from './deck';
import { KeyMouse, type Capture } from './keyboard';
import { ButtonLatch } from './latch';
import { ChainWatch, abilityIn, farDef, kitOf, type Kit } from './kit';
import { handsAt, wouldHit } from '../sim/world/peace';
import { PadReader, currentPad } from './gamepad';
import { guardPage } from './pageguard';
import { aimAhead, alongDrag, autoAim, dragAim, nearestToPoint, tapTarget, type AimPoint, type TargetQuery } from './targeting';
import { TargetTracker } from './tracker';
import { TouchControls, type TouchAim } from './touch/controls';
export { GAMEPAD_HELP } from './gamepad';

/** So lange gilt der Zielpunkt einer ausgelösten Fähigkeit weiter, falls die Simulation sie noch puffert. */ const AIM_MEMORY = 300, /** … und der einer gezogenen: Hinter einem Schlag wartet sie dort bis zu 0,75 s */ DRAG_MEMORY = 800;
/** Springt in Laufrichtung, solange der Held läuft: Wer die Richtung zieht, meint aber die */ const STEERED = 'phase_step', STEER_MS = 130;

/** Führt alle Geräte zusammen und erzeugt je Bild eine `PlayerInput`. */
class GameInput implements InputApi, Deck {
  settings: SettingsSave | null = null; enabled = false; device: Device; touch: boolean;
  aiming: Aiming | null = null; private readonly shown: Aiming = { ability: '', x: 0, z: 0, cancel: false, dir: 0, far: 0, target: 0 }; private chain = new ChainWatch();
  private subs: ((a: UiAction, down?: boolean) => void)[] = []; private latch = new ButtonLatch(); private keys: KeyMouse; private pad: PadReader; private touchUi: TouchControls; private tracker = new TargetTracker();
  private guardOn = false; private sprintOn = false; private still = 0; private seq = 0; private last = 0; private prevBits = 0; private pings: ([number, number] | null)[] = []; private session: GameSession | null = null;
  /** `along`: Es gilt die Richtung vom Helden aus, nicht der Ort am Boden; er läuft ja weiter */ private memory: { point: AimPoint; ability: string; until: number; along: { x: number; z: number } | null; /** bis dahin läuft der Held in die gezogene Richtung, 0 = gar nicht */ steer: number } | null = null; private polling = 0; private reported: Kit | null = null; private kit: Kit | null = null;

  constructor(canvas: HTMLCanvasElement, private ui: HTMLElement) {
    this.touch = matchMedia('(pointer: coarse)').matches; this.device = this.touch ? 'touch' : 'mouse';
    this.keys = new KeyMouse(canvas, ui, this); this.pad = new PadReader(this); this.touchUi = new TouchControls(canvas, ui, this); guardPage(canvas, ui.querySelector<HTMLElement>('.touch-layer')!);
    addEventListener('blur', () => this.dropAll()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.dropAll(); });
    // Rückfallebene für verschluckte Zeigerereignisse (Systemgesten): Gelten hier mehr Finger als aufliegend, als der Browser noch zählt, wird alles gelöst.
    for (const t of ['touchstart', 'touchend', 'touchcancel'] as const) addEventListener(t, (e) => { this.fingers = e.touches.length; if (t !== 'touchstart') setTimeout(() => { if (this.touchUi.count > this.fingers) this.touchUi.releaseHeld(); }); }, { passive: true, capture: true });
    // Auch ein Tipp ins Menü meldet den Finger, sonst blieben nach einer Taste Fokusrahmen und kleine Tippflächen stehen.
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') this.used('touch'); }, { passive: true, capture: true });
    addEventListener('gamepadconnected', () => this.pollWhileDisabled());
  }
  private fingers = 0;

  // ---- InputApi
  onAction(fn: (a: UiAction, down?: boolean) => void) { this.subs.push(fn); }
  applySettings(s: SettingsSave) { this.settings = s; this.touchUi.applySettings(s); if (!s.toggleGuard) this.setToggle('guard', false); if (!s.toggleSprint) this.setToggle('sprint', false); }
  useOnce() { if (this.enabled) this.latch.pulse(BTN.interact); }
  captureKey(fn: Capture | null) { this.keys.captureKey(fn); }
  /** Belegung des Mitspielers melden, solange dem übertragenen Akteur `setup` fehlt; eine vorhandene `setup` geht immer vor. */
  setKit(kit: Kit | null) { this.reported = kit; }
  /** Die Oberfläche ruft dies bei jedem Fensterwechsel auf: Eine wartende Belegung endet, sonst bekäme die nächste Taste im Spiel einen neuen Platz. */
  setEnabled(v: boolean) {
    this.keys.captureKey(null);
    if (v === this.enabled) return; this.enabled = v; this.dropAll(true);
    if (v) { this.keys.resume(); this.touchUi.resume(); const f = document.activeElement; if (f instanceof HTMLElement && this.ui.contains(f)) f.blur(); } else this.pollWhileDisabled();
  }
  get targetId() { return this.tracker.id; }
  get targetLocked() { return this.tracker.lockedId !== 0; }

  // ---- Deck: Meldungen der Geräte
  used(d: Device) { if (d === 'touch') this.touch = true; if (d === this.device) return; this.device = d; if (d !== 'touch') this.touchUi.releaseAll(); }
  menu(a: MenuAction) { if (!this.keys.capturing) for (const f of this.subs) f(a); }
  /** Schnellchat-Taste liegt unten. Beim Verwerfen meldet sich nichts: Das Rad schließt dann selbst, ohne zu senden. */ private choosing = false;
  quick(down: boolean) { if (down === this.choosing || (down && !this.enabled)) return; this.choosing = down; for (const f of this.subs) f('quickchat', down); }
  button(bit: number, source: string, down: boolean) {
    if (!down) return this.latch.release(bit, source); if (!this.enabled) return; if (bit === BTN.interact) for (const f of this.subs) f('interact', true);
    if (bit === BTN.guard && this.settings?.toggleGuard) return this.setToggle('guard', !this.guardOn);
    if (bit === BTN.sprint && this.settings?.toggleSprint) return this.setToggle('sprint', !this.sprintOn);
    this.latch.press(bit, source);
  }
  lock(down: boolean) { if (this.enabled || !down) this.tracker.key(down, performance.now()); }
  ping(px?: number, py?: number) { if (this.enabled) this.pings.push(px === undefined || py === undefined ? null : [px, py]); }

  private setToggle(what: 'guard' | 'sprint', on: boolean) {
    if (what === 'guard') this.guardOn = on; else { this.sprintOn = on; this.still = 0; } const bit = what === 'guard' ? BTN.guard : BTN.sprint; if (on) this.latch.press(bit, 'toggle'); else this.latch.release(bit, 'toggle');
  }
  /** Nichts bleibt gehalten: Menü, Fensterwechsel, neue Sitzung. `thumb`: Ein aufliegender Joystick-Daumen lenkt danach weiter. */
  private dropAll(thumb = false) { this.setToggle('guard', false); this.setToggle('sprint', false); this.keys.pause(); this.pad.mute(currentPad()); if (thumb) this.touchUi.suspend(); else this.touchUi.releaseAll(); this.latch.clear(); this.choosing = false; this.tracker.key(false, 0); this.aiming = null; this.memory = null; this.pings.length = 0; }
  /** Solange ein Menü offen ist, ruht `sample`; Start, Karte und Inventar des Gamepads sollen trotzdem reagieren. */
  private pollWhileDisabled() {
    if (this.polling || this.enabled || !currentPad()) return;
    const step = () => { const p = currentPad(); if (this.enabled || !p) { this.polling = 0; return; } this.pad.read(p); this.polling = requestAnimationFrame(step); }; this.polling = requestAnimationFrame(step);
  }

  // ---- Eingabe je Bild
  sample(g: GameSession, r: RenderApi): PlayerInput {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (g !== this.session) { this.session = g; this.tracker.reset(); this.dropAll(true); if (this.enabled) this.touchUi.resume(); }
    const me = g.state.actors.find((a) => a.id === g.localId), idle: PlayerInput = { seq: ++this.seq, mx: 0, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0 }; if (!me) return idle;
    const pad = currentPad(); if (pad) this.pad.read(pad); else this.pad.idle();
    this.kit = kitOf(me, this.reported); this.zoom(r, dt);
    // Bewegung: stärkste Quelle gewinnt
    const key = this.keys.axis(), st = this.touchUi.stick, pm = this.pad.move; let m: { x: number; y: number } = key; if (pm.len > Math.hypot(m.x, m.y)) m = pm; if (st.len > Math.hypot(m.x, m.y)) m = st;
    const mv = this.enabled ? toWorld(m.x, m.y, r.yaw) : { x: 0, z: 0 }, len = Math.hypot(mv.x, mv.z); this.sprinting(st.sprint, len, dt);
    // Ziel und Zielpunkt
    const steer = this.pad.aim.len ? toWorld(this.pad.aim.x, this.pad.aim.y, r.yaw) : mv, q = this.query(g, me, steer); this.taps(g, me, r); const aim = this.aim(g, me, r, q, now);
    // Autoziel bzw. gezogene Richtung einer Fähigkeit gilt genau für diesen Einsatz
    const drag = this.touchUi.aiming; this.chain.next(me, this.kit, now / 1000); this.aiming = drag && !me.dead && !me.downed ? this.preview(drag, g, me, r, q, now) : null; const live = drag?.firing && !drag.cancel ? this.dragged(drag, this.chain.next(me, this.kit, now / 1000), me, r, q) : null; this.touchUi.frame(g, me, this.kit, now);
    const bits = this.enabled ? this.latch.sample(now) : 0, fresh = bits & ~this.prevBits; this.prevBits = bits; if (fresh) this.remember(fresh, me, r, q, now);
    const mem = this.memory; if (mem && (now > mem.until || (me.action?.id === mem.ability && !(mem.steer && me.action.phase === 'windup')))) this.memory = null; else if (mem?.along) { mem.point.x = me.x + mem.along.x; mem.point.z = me.z + mem.along.z; }
    const p = live ?? this.memory?.point ?? aim; if (this.memory?.along && (now < this.memory.steer || (this.memory.steer && me.action?.id === STEERED))) { const { x, z } = this.memory.along, l = Math.hypot(x, z) || 1; mv.x = x / l; mv.z = z / l; }
    this.sendPings(g, r, p);
    idle.mx = mv.x; idle.mz = mv.z; idle.aimX = p.x; idle.aimZ = p.z; idle.buttons = bits; idle.targetId = p.targetId; return idle;
  }
  private query(g: GameSession, me: Actor, dir: { x: number; z: number }): TargetQuery {
    return { actors: g.state.actors, me, mode: this.settings?.targetMode ?? 'smart', map: g.map, gates: g.state.gates, dirX: dir.x, dirZ: dir.z, current: this.tracker.id, ...(this.pad.aim.len ? { mode: 'facing' as const, cone: 0.7 } : {}) };
  }
  /** Der Blickwinkel steht fest; verändern lässt sich nur der Abstand. */
  private zoom(r: RenderApi, dt: number) { const k = this.keys, s = this.touchUi.surface, d = k.zoom + s.zoom - this.pad.zoom * 0.8 * dt; k.zoom = s.zoom = 0; if (d) r.zoomCamera(d); }
  private sprinting(push: boolean, len: number, dt: number) {
    if (push && this.settings?.toggleSprint) { if (!this.sprintOn) this.setToggle('sprint', true); } else if (push) this.latch.press(BTN.sprint, 'touch:stick'); else this.latch.release(BTN.sprint, 'touch:stick');
    if (this.sprintOn) { this.still = len < 0.25 ? this.still + dt : 0; if (this.still > 0.25) this.setToggle('sprint', false); }
  }
  /** Zeigt der Spieler mit der Maus, zählt der Zeiger; sonst entscheidet das Zielsystem. */
  private aim(g: GameSession, me: Actor, r: RenderApi, q: TargetQuery, now: number): AimPoint {
    const t = this.tracker;
    if (this.device === 'mouse' && this.keys.seen) {
      const c = r.screenToGround(this.keys.x, this.keys.y); t.update(q, now, nearestToPoint(g.state.actors, me.team, c.x, c.z, undefined, t.id)); const a = t.target;
      return a && (t.lockedId || this.settings?.autoAim !== false) ? { x: a.x, z: a.z, targetId: a.id } : { x: c.x, z: c.z, targetId: a?.id ?? 0 };
    }
    t.update(q, now); const a = t.target; if (a && (t.lockedId || this.settings?.autoAim !== false || !this.pad.aim.len)) return { x: a.x, z: a.z, targetId: a.id };
    return aimAhead(me, q.dirX, q.dirZ);
  }
  private defOf(slot: TouchAim['slot'], me: Actor, now: number): AbilityDef | undefined { return slot === 'attack' ? this.chain.next(me, this.kit, now / 1000) : farDef(me, abilityIn(this.kit, slot)); }
  /** Zielpunkt einer gezogenen Richtung */
  private dragged(d: TouchAim, def: AbilityDef | undefined, me: Actor, r: RenderApi, q: TargetQuery): AimPoint {
    const v = toWorld(d.x, d.y, r.yaw), p = dragAim(def, me, v.x, v.z, d.k, q); if (def && (d.slot === 'attack' || d.slot === 'heavy') && def.aim !== 'point') p.targetId = alongDrag(def, v.x, v.z, q); return p;
  }
  private preview(d: TouchAim, g: GameSession, me: Actor, r: RenderApi, q: TargetQuery, now: number): Aiming | null {
    const def = d.firing ? this.chain.next(me, this.kit, now / 1000, true) : this.defOf(d.slot, me, now); if (!def) return null; const p = this.dragged(d, def, me, r, q), a = this.shown, home = handsAt(g.state, me.x, me.z);
    a.ability = def.id; a.x = p.x; a.z = p.z; a.target = p.targetId; a.far = Math.hypot(p.x - me.x, p.z - me.z); if (a.far > 0.05) a.dir = Math.atan2(p.x - me.x, p.z - me.z);
    // Was die Zuflucht hier nicht erlaubt, sieht aus wie ein Abbruch: Loslassen bewirkt nichts
    a.cancel = d.cancel || home === 'dodge' || (home === 'weapon' && d.slot !== 'attack' && d.slot !== 'heavy') || (g.state.run.phase === 'hub' && wouldHit(g.state, me.x, me.z, def, a.dir, a.far)); return a;
  }
  /** Neu gedrückte Fähigkeit: Zielpunkt festhalten, bis die Simulation sie ausführt. */
  private remember(fresh: number, me: Actor, r: RenderApi, q: TargetQuery, now: number) {
    // Reihenfolge wie in der Simulation, falls zwei Tasten im selben Bild fallen
    const slot = fresh & BTN.ult ? 'ult' : fresh & BTN.a1 ? 'a1' : fresh & BTN.a2 ? 'a2' : fresh & BTN.a3 ? 'a3' : fresh & BTN.a4 ? 'a4' : fresh & BTN.special ? 'special' : null;
    const strike = slot ?? (fresh & BTN.heavy ? 'heavy' : fresh & BTN.attack ? 'attack' : null); if (!strike) return;
    const def = this.defOf(strike, me, now), fired = this.touchUi.fired[strike]; delete this.touchUi.fired[strike];
    if (fired) {
      const point = this.dragged(fired, def, me, r, q), along = def?.aim === 'point' || (slot && point.targetId) ? null : { x: point.x - me.x, z: point.z - me.z };
      this.memory = { point, ability: slot ? def?.id ?? '' : '', until: now + (slot ? DRAG_MEMORY : AIM_MEMORY), along, steer: def?.id === STEERED && !me.cooldowns[STEERED] && me.energy >= (def.energy ?? 0) ? now + STEER_MS : 0 }; return;
    }
    if (!slot) { this.memory = null; return; } if (!def) return; let point: AimPoint;
    if (this.device === 'mouse' && this.keys.seen) return; // Mauszeiger bleibt maßgeblich
    else if (this.pad.aim.len && !this.tracker.lockedId) point = this.tracker.target ? autoAim(def, me, this.tracker.target, false, q) : aimAhead(me, q.dirX, q.dirZ, def.range);
    else point = autoAim(def, me, this.tracker.target, this.targetLocked, q);
    this.memory = { point, ability: def.id, until: now + AIM_MEMORY, along: null, steer: 0 };
  }

  /** Antippen eines Gegners legt ihn als Ziel fest; erneutes Antippen oder ein Tipp ins Leere löst ihn. Verbündete zählen dabei nicht. */
  private taps(g: GameSession, me: Actor, r: RenderApi) {
    const list = this.touchUi.surface.taps; if (!list.length) return;
    for (const t of list) {
      const hit = tapTarget(g.state.actors, me, t.x, t.y, (a) => r.worldToScreen(a.x, 0.9 * a.scale, a.z));
      if (hit) this.tracker.set(hit.id === this.tracker.lockedId ? 0 : hit.id); else if (hit === null && !t.soft) this.tracker.set(0);
    }
    list.length = 0;
  }
  private sendPings(g: GameSession, r: RenderApi, aim: AimPoint) { for (const p of this.pings) { const at = p ? r.screenToGround(p[0], p[1]) : { x: aim.x, z: aim.z }; g.command({ cmd: 'ping', x: at.x, z: at.z }); } this.pings.length = 0; }
}

/** Neben `InputApi` nimmt das Objekt über `setKit` die Belegung des Mitspielers entgegen. */
export const createInput = (canvas: HTMLCanvasElement, ui: HTMLElement): InputApi & Pick<GameInput, 'setKit'> => new GameInput(canvas, ui);
