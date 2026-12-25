import { viewH } from '../viewport';
import type { GameSession } from '../../contracts/app';
import type { AbilityDef } from '../../contracts/defs';
import type { SettingsSave } from '../../contracts/meta';
import { BTN, type Actor } from '../../contracts/sim';
import { Abilities } from '../../sim/registry';
import { DODGE } from '../../sim/combat/actions';
import { nearestInteractable } from '../../sim/world/interactables';
import { handsAt } from '../../sim/world/peace';
import { h, setClass, setStyle } from '../../ui/core/dom';
import { readParty, type Member } from '../../ui/core/party';
import type { Deck } from '../deck';
import { abilityIn, type CastSlot as Cast, type Kit } from '../kit';
import { fallenInReach, waitsForPeace } from './action';
import { ActionPill, AimRing, TouchButton } from './buttons';
import { TOUCH_IDS, roomTowards, touchLayout, type TouchId, type TouchLayout } from './layout';
import { Stick } from './stick';
import { Surface } from './surface';

/** Halten der Angriffstaste bis zum schweren Angriff */ export const HEAVY_MS = 320;
/** Abstand, in dem ein noch nicht angenommener schwerer Angriff wiederholt wird */ const HEAVY_RETRY = 180, HEAVY_PATIENCE = 1100;
const AIM_REACH = 92, FLICK = 34, /** ms: schneller wechselt an den Tasten nichts sein Aussehen */ STEADY = 10;
/** Der zweite Tipp eines Doppeltipps auf „Schließen“ darf die Taste darunter nicht drücken: Ruhe an dieser Stelle. */ const ECHO_MS = 320, ECHO_PX = 56;
const CAST_BIT: Record<Cast, number> = { a1: BTN.a1, a2: BTN.a2, a3: BTN.a3, a4: BTN.a4, ult: BTN.ult, special: BTN.special };
const isCast = (id: TouchId): id is Cast => id in CAST_BIT;
interface Press { btn: TouchButton; pointer: number; t0: number; x0: number; y0: number; dx: number; dy: number; aiming: boolean; cancel: boolean; spent: boolean; /** Bild verschoben: Die nächste Bewegung ist ein Sprung */ jumped: boolean }

/** Gezogene Richtung einer Fähigkeit im Bildschirmraum (y nach oben), `k` = Auslenkung 0..1. */
export interface TouchAim { slot: Cast; x: number; y: number; k: number; cancel: boolean }

/** Touch-Bedienung: eigene Ebene in der Oberfläche plus freie Spielfläche auf der Leinwand. */
export class TouchControls {
  readonly stick = new Stick(); readonly surface: Surface; private layout: TouchLayout;
  private btns = Object.fromEntries(TOUCH_IDS.map((id) => [id, new TouchButton(id)])) as Record<TouchId, TouchButton>;
  private pill = new ActionPill(); private pillPointer = -1; private ring = new AimRing(); private presses = new Map<number, Press>();
  private cluster = h('div.t-cluster', TOUCH_IDS.map((id) => this.btns[id].el)); private layer = h('div.touch-layer', this.stick.el, this.cluster, this.ring.el, this.pill.el); private probe = h('div.touch-probe');
  private settings: SettingsSave | null = null; private abilities: Partial<Record<Cast, AbilityDef>> = {}; private measured = ''; private wanted = ''; private w = innerWidth; private ht = viewH();
  /** Letzter Druck auf „schwer“ (0 = angenommen) und Frist, bis zu der er wiederholt wird */ private heavyAt = 0; private heavyEnd = 0; /** zuletzt gezeichnete Tasten: Zeit und Ausrüstung */ private drawn = 0; private kit: Kit | null = null;
  /** letzter Finger, der bei gesperrter Steuerung abhob */ private echo = { x: 0, y: 0, t: -1e9 }; private party: Member[] = []; private fallen = 0;
  /** losgelassener Zielwurf, vom Zielsystem abzuholen */ fired: TouchAim | null = null;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, private deck: Deck) {
    ui.prepend(this.layer, this.probe); this.layout = touchLayout({ w: innerWidth, h: viewH(), safe: { l: 0, r: 0, t: 0, b: 0 }, scale: 1, offsetX: 0, offsetY: 0, mirrored: false });
    this.surface = new Surface(canvas, deck, this.stick, () => this.layout); this.root = ui;
    for (const id of TOUCH_IDS) this.wire(this.btns[id]); this.wirePill();
    this.btns.dodge.glyph('dodge'); this.btns.dodge.label('Ausweichen'); this.btns.guard.glyph('fortify'); this.btns.guard.label('Blocken'); this.btns.potion.glyph('potion'); this.btns.potion.label('Heiltrank'); this.btns.attack.label('Angriff');
    // Safari meldet neue Maße teils verspätet und die Adressleiste nur am sichtbaren Ausschnitt.
    const again = () => { this.measure(); setTimeout(() => this.measure(), 280); }; for (const t of ['resize', 'orientationchange']) addEventListener(t, again); window.visualViewport?.addEventListener('resize', again);
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse' && !deck.enabled) this.echo = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
    // Der sichere Bereich steht in Safari teils erst nach dem ersten Bild fest; die Sonde meldet jede Änderung.
    new ResizeObserver(() => this.measure()).observe(this.probe); this.measure();
  }
  private root: HTMLElement;

  /** Neu gemessen (und damit die Seite neu ausgelegt) wird nur, wenn sich an den Tasten etwas geändert hat */
  applySettings(s: SettingsSave) { const t = s.touch, key = [t.scale, t.offsetX, t.offsetY, t.mirrored, t.floatingStick, t.opacity].join(); this.settings = s; if (key === this.wanted) return; this.wanted = key; this.measured = ''; this.measure(); }
  /** Liest den sicheren Bereich einmal je Größenänderung und stellt alles neu auf. */
  private measure() {
    const p = this.probe.getBoundingClientRect(), t = this.settings?.touch, w = innerWidth, ht = viewH(); const key = [w, ht, p.left, p.top, p.right, p.bottom, t?.scale, t?.offsetX, t?.offsetY, t?.mirrored, t?.floatingStick, t?.opacity].join();
    if (key === this.measured) return; this.measured = key; this.reframed(w, ht); const near = (v: number) => Math.max(0, v * 0.8); // Rundungen am Rand dürfen etwas näher heran als Text
    this.layout = touchLayout({ w, h: ht, safe: { l: near(p.left), r: near(w - p.right), t: Math.max(0, p.top), b: near(ht - p.bottom) }, scale: t?.scale ?? 1, offsetX: t?.offsetX ?? 0, offsetY: t?.offsetY ?? 0, mirrored: !!t?.mirrored });
    for (const id of TOUCH_IDS) this.btns[id].place(this.layout.buttons[id]); this.stick.place(this.layout.stick, t?.floatingStick !== false);
    const l = this.layout, st = this.pill.el.style; st.left = l.pill.side === 'left' ? `${l.pill.x}px` : 'auto'; st.right = l.pill.side === 'right' ? `${w - l.pill.x}px` : 'auto'; st.bottom = `${ht - l.pill.y}px`; st.maxWidth = `${l.pill.w}px`;
    this.layer.style.setProperty('--o', String(t?.opacity ?? 0.85));
    // Platzbedarf für andere Teile der Oberfläche; gilt auch, bevor je ein Finger auflag. Tastenfeld vom Bildschirmrand aus,
    // Joystick (samt Sprintkreis) vom sicheren Bereich aus, also zusammen mit --sl/--sr und --sb zu verwenden.
    const r = this.root.style, c = l.cluster, out = l.stick.r * 1.3, px = (k: string, v: number) => r.setProperty(k, `${Math.max(0, Math.round(v))}px`);
    px('--touch-w', t?.mirrored ? c.x + c.w : w - c.x); px('--touch-h', ht - c.y); px('--stick-w', (t?.mirrored ? p.right - l.stick.x : l.stick.x - p.left) + out); px('--stick-h', p.bottom - l.stick.y + out);
  }

  /** Neue Bildmaße, während Finger aufliegen: gedreht = alles loslassen; nur höher oder niedriger = Koordinaten mitführen. */
  private reframed(w: number, ht: number) {
    const turned = w > ht !== this.w > this.ht, moved = w !== this.w || ht !== this.ht; this.w = w; this.ht = ht; if (!moved) return;
    if (turned) { this.dropPresses(); this.surface.turned(); } else { for (const p of this.presses.values()) p.jumped = true; this.surface.shifted(); }
  }
  private echoes(e: PointerEvent) { return e.timeStamp - this.echo.t < ECHO_MS && Math.hypot(e.clientX - this.echo.x, e.clientY - this.echo.y) < ECHO_PX; }

  // ---- Finger auf Tasten
  private wire(b: TouchButton) {
    const el = b.el; el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return; e.preventDefault(); e.stopPropagation(); this.deck.used('touch'); if (!this.deck.enabled || this.pressOf(b) || this.echoes(e)) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* bereits abgehoben */ }
      const p: Press = { btn: b, pointer: e.pointerId, t0: performance.now(), x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, aiming: false, cancel: false, spent: false, jumped: false }; this.presses.set(e.pointerId, p); b.press(true); this.buzz(8); this.begin(p);
    });
    el.addEventListener('pointermove', (e) => { const p = this.presses.get(e.pointerId); if (p) this.drag(p, e.clientX, e.clientY); });
    el.addEventListener('pointerup', (e) => { const p = this.presses.get(e.pointerId); if (p) { this.drag(p, e.clientX, e.clientY); this.finish(p, true); } });
    for (const t of ['pointercancel', 'lostpointercapture'] as const) el.addEventListener(t, (e) => { const p = this.presses.get(e.pointerId); if (p) this.finish(p, false); });
  }
  private pressOf(b: TouchButton) { for (const p of this.presses.values()) if (p.btn === b) return p; return undefined; }
  private hold(p: Press, bit: number, down: boolean) { this.deck.button(bit, 'touch:' + p.btn.id, down); }
  private tap(bit: number) { this.deck.button(bit, 'touch:tap', true); this.deck.button(bit, 'touch:tap', false); }
  private get repeats() { return this.settings?.touch.attackHold === 'repeat'; }

  private begin(p: Press) {
    const id = p.btn.id; this.heavyAt = 0;
    if (id === 'attack') { if (this.repeats) this.hold(p, BTN.attack, true); else this.tap(BTN.attack); }
    else if (id === 'dodge') this.tap(BTN.dodge); else if (id === 'potion') this.tap(BTN.potion); else if (id === 'guard') this.hold(p, BTN.guard, true);
    else if (isCast(id) && this.abilities[id]?.aim === 'self') { p.spent = true; this.cast(id); } // wirkt am Helden: ohne Umweg über das Loslassen
  }
  private drag(p: Press, x: number, y: number) {
    if (p.jumped) { p.jumped = false; p.x0 += x - p.x0 - p.dx; p.y0 += y - p.y0 - p.dy; }
    p.dx = x - p.x0; p.dy = y - p.y0; const d = Math.hypot(p.dx, p.dy), id = p.btn.id;
    if (id === 'attack' && this.repeats && !p.spent && d > FLICK) { p.spent = true; this.hold(p, BTN.attack, false); this.heavy(performance.now()); return; } // Wischen = schwer, wenn Halten schon Dauerangriff ist
    if (!isCast(id) || p.spent) return; const r = p.btn.spot.r;
    if (!p.aiming && d > r * 0.95) { p.aiming = true; p.cancel = false; this.buzz(6); } else if (p.aiming) { const c = d < r * 0.72 || (p.cancel && d < r * 0.95); if (c !== p.cancel) { p.cancel = c; this.buzz(c ? 14 : 6); } }
  }
  private finish(p: Press, clean: boolean) {
    this.presses.delete(p.pointer); p.btn.press(false); p.btn.aim(false, false); this.ring.hide(); const id = p.btn.id; this.hold(p, BTN.attack, false); this.hold(p, BTN.guard, false);
    if (!clean || !isCast(id) || p.spent) return;
    if (!p.aiming) this.cast(id); else if (!p.cancel) { this.fired = this.vector(p); this.cast(id); }
  }
  private cast(id: Cast) { this.tap(CAST_BIT[id]); this.buzz(12); }
  /** Reichweite des Ziehens; am Bildschirmrand kürzer, damit die volle Weite erreichbar bleibt. */
  private reachOf(p: Press) { const d = Math.hypot(p.dx, p.dy) || 1; return Math.max(p.btn.spot.r + 8, Math.min(AIM_REACH * this.layout.scale, roomTowards(p.x0, p.y0, p.dx / d, p.dy / d, this.w, this.ht))); }
  private vector(p: Press): TouchAim { const d = Math.hypot(p.dx, p.dy) || 1, r0 = p.btn.spot.r * 0.95; return { slot: p.btn.id as Cast, x: p.dx / d, y: -p.dy / d, k: Math.max(0, Math.min(1, (d - r0) / (this.reachOf(p) - r0))), cancel: p.cancel }; }

  private wirePill() {
    const el = this.pill.el, end = (e: PointerEvent) => { if (e.pointerId === this.pillPointer) this.releasePill(); };
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; e.preventDefault(); e.stopPropagation(); this.deck.used('touch'); if (!this.deck.enabled || !this.pill.visible || this.echoes(e)) return; try { el.setPointerCapture(e.pointerId); } catch { /* bereits abgehoben */ } this.pillPointer = e.pointerId; el.classList.add('down'); this.buzz(8); this.deck.button(BTN.interact, 'touch:pill', true); });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  private releasePill() { if (this.pillPointer === -1) return; this.pillPointer = -1; this.pill.el.classList.remove('down'); this.deck.button(BTN.interact, 'touch:pill', false); }

  /** Finger gelten als abgehoben; bereits ausgelöste Einsätze bleiben gültig. */
  releaseHeld() { this.dropPresses(); this.surface.lift(); }
  releaseAll() { this.releaseHeld(); this.forget(); }
  /** Fenster, Gespräch oder neue Welt: Tasten gelten als losgelassen und müssen neu gedrückt werden, nur der Daumen am Joystick bleibt vorgemerkt. */
  suspend() { this.dropPresses(); this.surface.suspend(); this.forget(); }
  resume() { this.surface.resume(); }
  /** Finger, die hier noch als aufliegend gelten */ get count() { return this.presses.size + (this.pillPointer === -1 ? 0 : 1) + this.surface.count; }
  private dropPresses() { for (const p of [...this.presses.values()]) this.finish(p, false); this.releasePill(); }
  private forget() { this.heavyAt = 0; this.surface.clear(); this.fired = null; }
  private buzz(ms: number) { if (!this.settings?.reducedMotion && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch { /* gesperrt */ } }

  /** Laufendes Zielen durch Ziehen. */
  get aiming(): TouchAim | null { for (const p of this.presses.values()) if (p.aiming) return this.vector(p); return null; }

  // ---- Anzeige je Bild
  frame(g: GameSession, me: Actor, kit: Kit | null, now: number) {
    const b = this.btns, ab = this.abilities, since = now - this.drawn, still = since > 0 && since < STEADY && kit === this.kit; // was nur anzeigt, zeichnet auf schnellen Anzeigen jedes zweite Bild
    if (!still) {
      this.drawn = now; this.kit = kit; for (const k in CAST_BIT) { const id = k as Cast; ab[id] = abilityIn(kit, id); b[id].ability(me, ab[id], !kit && id !== 'special'); }
      b.attack.glyph(kit?.weapon ?? 'physical'); b.potion.count(String(me.potions)); b.potion.dim(me.potions <= 0); b.dodge.dim(me.stamina < DODGE.stamina * 0.6); b.guard.press(me.guarding || !!this.pressOf(b.guard));
      const home = handsAt(g.state, me.x, me.z); for (const k in b) b[k as keyof typeof b].calm(!!home && k !== 'dodge' && !(home === 'weapon' && k === 'attack')); // in der Zuflucht ruht, was dort nicht geht
    }
    let aim: Press | null = null, attack: Press | null = null;
    for (const p of this.presses.values()) {
      if (p.aiming) { aim = p; p.btn.aim(true, p.cancel); }
      if (p.btn.id === 'attack' && !this.repeats) { attack = p; if (!p.spent && now - p.t0 >= HEAVY_MS) { p.spent = true; this.heavy(now); p.btn.flash(); } }
    }
    if (this.heavyAt) this.insist(me, now);
    b.attack.progress(attack ? (attack.spent ? 1 : Math.max(0, (now - attack.t0 - 70) / (HEAVY_MS - 70))) : null, !!attack?.spent);
    setClass(this.cluster, 'aiming', !!aim); if (aim) this.ring.show({ x: aim.x0, y: aim.y0, r: aim.btn.spot.r }, aim.dx, aim.dy, this.reachOf(aim), aim.cancel);
    if (still) return; setStyle(this.cluster, 'opacity', me.downed || me.dead ? '0.3' : '1'); this.prompt(g, me);
  }
  private heavy(now: number) { this.heavyAt = now; this.heavyEnd = now + HEAVY_PATIENCE; this.tap(BTN.heavy); this.buzz(18); }
  /** Langsame Waffen schlagen länger, als die Simulation einen Druck vormerkt: Bis zur nächsten Taste wird der schwere Angriff nachgereicht. */
  private insist(me: Actor, now: number) {
    const a = me.action; if (now > this.heavyEnd || (a && Abilities.find(a.id)?.slot !== 'light')) { this.heavyAt = 0; return; }
    if (now - this.heavyAt <= HEAVY_RETRY) return; if (!a || a.phase === 'recover') this.heavyAt = 0; else { this.heavyAt = now; this.tap(BTN.heavy); }
  }
  private prompt(g: GameSession, me: Actor) {
    const up = !me.dead && !me.downed, party = readParty(g.state.actors, me.id, null, this.party), ally = up ? fallenInReach(party, me, this.fallen, this.pillPointer !== -1) : null; this.fallen = ally?.actor.id ?? 0;
    // In größeren Gruppen sagt das Klassenzeichen, wem geholfen wird.
    if (ally) return this.pill.show(party.length > 1 ? ally.glyph : 'life_return', 'Aufrichten', ally.actor.name + ' · halten', ally.actor.revive, true, party.length > 1);
    const i = !up ? null : nearestInteractable(g.state.interactables, me.x, me.z);
    setClass(this.pill.el, 'high', i?.kind === 'cat'); // hochkant läge das Schild sonst genau auf dem Kater, den es meint
    if (i) this.pill.show(i.kind === 'chest' ? 'chestbox' : i.kind, i.prompt, waitsForPeace(i, g.state.actors, g.map.rooms) ? 'Erst nach dem Kampf' : i.hold > 0 ? 'Halten' : 'Antippen', i.progress, false); else { this.releasePill(); this.pill.hide(); }
  }
}
