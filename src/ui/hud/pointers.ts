/** Bodenmarke des Ziels, Pings und Randpfeile für Mitspieler, Auftrag, Siegel und Pings. */
import { BUILDING_IDS } from '../../contracts/ids';
import type { SimEvent } from '../../contracts/sim';
import { canBuild } from '../../meta/hub';
import type { Ui } from '../core/ctx';
import { h, setFlag, setPlace, setStyle, setText } from '../core/dom';
import { memberOf } from '../core/party';
import { engravedSvg, iconSvg } from '../icons/icon';
import { heroColor, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { TILT, foeMark, goalMark, meetAt, metres, newsAt, toView } from './logic';
import type { Point } from './project';
import { labelAbove, type Spot } from './space';
import { pointer, reticle } from './svg';

const point = (): Point => ({ x: 0, y: 0, visible: false });

export class Reticle implements HudPart {
  readonly el = h('div.target-mark', { html: reticle() }); private id = 0; private spin = 0; private deg = -1; private zoom = 0; private tail = ''; private c = point(); private e = point();
  constructor(private ui: Ui) {}
  frame(f: HudFrame) {
    const a = f.byId.get(this.ui.input.targetId ?? 0); if (!a || a.dead || f.me.downed || f.me.dead) { setStyle(this.el, 'display', 'none'); this.id = 0; return; }
    const { render, input } = this.ui, x = lerpX(a, f.s), z = lerpZ(a, f.s), c = f.cam.at(x, 0.05, z, this.c), e = f.cam.at(x - Math.cos(render.yaw) * (a.radius + 0.55), 0.05, z + Math.sin(render.yaw) * (a.radius + 0.55), this.e), r = Math.max(16, Math.hypot(e.x - c.x, e.y - c.y));
    this.spin = input.targetLocked || this.ui.app.settings.reducedMotion ? 0 : (this.spin + f.dt * 14) % 360; setStyle(this.el, 'display', c.visible ? '' : 'none'); setFlag(this.el, 'locked', !!input.targetLocked);
    const deg = Math.round(this.spin), zoom = Math.round(r * 20); if (deg !== this.deg || zoom !== this.zoom) { this.deg = deg; this.zoom = zoom; this.tail = ` scale(1,${TILT}) rotate(${deg}deg) scale(${zoom / 1000})`; } setPlace(this.el, c.x, c.y, this.tail);
    if (a.id !== this.id) { this.id = a.id; (this.el.firstElementChild as SVGElement).animate([{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' }); }
  }
}

/** Maße der Randmarke in Pixeln: Halbmesser, Beschriftung, Pfeilspitze (wie .bc-f, .bc-d und .bc-p im Stylesheet) */
const NEAR = 6, SIZE = { half: 21, label: 15, tip: 32 };
/** Marke, die im Bild am Ort steht und sonst als Pfeil am freien Rand klebt – nie unter Leisten, Joystick oder Tasten. */
class Beacon {
  readonly el: HTMLElement; private ptr = h('span.bc-p', { html: pointer() }); private face = h('span.bc-f'); /** kleines Zusatzzeichen: gefallen oder wessen Ping */ private sign = h('span.bc-s'); private far = h('span.bc-d'); private shown = ''; private o: Spot = { x: 0, y: 0 }; private x = NaN; private y = 0; private me = point(); private p = point();
  constructor(cls: string) { this.el = h('div.beacon', { class: cls }, this.ptr, this.face, this.sign, this.far); setStyle(this.el, 'display', 'none'); setStyle(this.sign, 'display', 'none'); }
  /** `key` steht für den ganzen Anblick; `sign` = kleines Zusatzzeichen */
  glyph(key: string, html: string, color: string, sign = '') { if (this.shown === key) return; this.shown = key; this.face.innerHTML = `<i class="icon">${html}</i>`; this.el.style.setProperty('--c', color); setStyle(this.sign, 'display', sign ? '' : 'none'); this.sign.innerHTML = sign ? iconSvg(sign) : ''; }
  private sort = ''; private tint = ''; private fell = false; private many = false;
  /** Gefährte; je Bild aufgerufen, darum ohne zusammengesetzten Schlüssel */
  ally(sort: string, tint: string, fell: boolean, many: boolean) { if (sort === this.sort && tint === this.tint && fell === this.fell && many === this.many) return; this.sort = sort; this.tint = tint; this.fell = fell; this.many = many; this.glyph(sort + fell + tint + many, engravedSvg(fell && !many ? 'heart' : sort), tint, fell && many ? 'heart' : ''); }
  /** hält den Platz einer Randmarke von Rufen und Namen frei */ hold(f: HudFrame) { if (!Number.isNaN(this.x)) f.space.hold(this.x, this.y + SIZE.half + SIZE.label, SIZE.half * 2, SIZE.half * 2 + SIZE.label * 2); }
  hide() { setStyle(this.el, 'display', 'none'); this.x = NaN; }
  /** Erst wenn feststeht, dass die Marke zu sehen ist: Ein- und im selben Bild wieder ausgeblendet kostet Safari jedes Mal eine Anordnung */ private show(edge: boolean) { setStyle(this.el, 'display', ''); setFlag(this.el, 'edge', edge); }
  /** Von dem aus, dessen Sicht gilt. Ohne freien Platz schweigt die Marke lieber, als auf einer Taste zu liegen: Die Minimap kennt die Richtung. Nur der Pfeil zu einem Gefallenen sucht weiter. */
  place(ui: Ui, f: HudFrame, x: number, y: number, z: number, onlyEdge: boolean, /** Im Bild trägt ein Gefallener immer seinen Ring (prompt.ts), darum gilt der Pfeil nur außerhalb */ ring = false, /** Nie am Rand: Dorthin weist schon ein anderer Pfeil */ onlySpot = false) {
    const { space, eye } = f, me = f.cam.at(eye.x, 0.9, eye.z, this.me), p = f.cam.at(x, y, z, this.p), v = toView(x - eye.x, z - eye.z, ui.render.yaw), { half, label, tip } = SIZE;
    const on = space.inside(p) && (ring || !space.blocked(p.x, p.y + 6, 12, 12)); if (on ? onlyEdge : onlySpot) return this.hide();
    if (on) { this.show(false); this.x = NaN; setPlace(this.el, p.x, p.y); setText(this.far, ''); return; }
    // Hinter der Kamera kippt die Projektion um; darum zählt die Weltrichtung.
    const dx = v.x, dy = v.y * TILT, o = space.edge(this.o, me.x, me.y, dx, dy, half, label, tip, ring); if (space.cramped || (onlyEdge && !ring && p.visible && (Math.hypot(o.x - p.x, o.y - p.y) < half * 2.6 || Math.hypot(x - eye.x, z - eye.z) < NEAR))) return this.hide(); /* steht die Marke fast auf dem Ort selbst oder der Ort gleich nebenan, zeigt sie nichts */ const k = Number.isNaN(this.x) ? 1 : 1 - Math.exp(-f.dt * 12); if (k === 1) { this.x = o.x; this.y = o.y; } else { this.x += (o.x - this.x) * k; this.y += (o.y - this.y) * k; }
    this.show(true); setFlag(this.el, 'lbl-up', labelAbove(dx, dy)); setPlace(this.el, this.x, this.y); setStyle(this.ptr, 'transform', `rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(0)}deg)`); setText(this.far, metres(Math.hypot(x - eye.x, z - eye.z)));
  }
}
interface Ping { b: Beacon; x: number; z: number; t: number; by: number }
const PING_TIME = 6, PINGS = 4;
/** Pfeile zu den Siegeln kommen vor allem anderen an den Rand: Sie sind Aufgabe und Frist zugleich. Rufe weichen ihnen aus (`space.hold`). */
export class SealArrows implements HudPart {
  readonly el = h('div.beacons'); private seals: Beacon[] = [];
  constructor(private ui: Ui) {}
  frame(f: HudFrame) {
    const { seals } = f; for (let i = 0; i < Math.max(seals.length, this.seals.length); i++) {
      let b = this.seals[i]; if (!b) { b = this.seals[i] = new Beacon('oath'); b.glyph('seal', iconSvg('lock'), 'var(--partner)'); this.el.append(b.el); }
      const z = seals[i]; if (z && (z.progress ?? 0) < 1) { b.place(this.ui, f, z.x, 0.1, z.z, true); b.hold(f); } else b.hide();
    }
  }
}
/** Kleines Zeichen über Bewohnern und Feuer der Zuflucht, die etwas Neues zu erzählen haben, und über dem Archiv, wenn es dort etwas zu lernen gibt. Ein Pfeil nach oben steht über Häusern, deren Ausbau du bezahlen kannst. Nur im Bild, nie am Rand. */
export class NewsMarks implements HudPart {
  readonly el = h('div.beacons'); private marks: HTMLElement[] = []; private p = point(); private ready = new Set<unknown>();
  constructor(private ui: Ui) { this.refresh(); }
  refresh() { this.ready = new Set(BUILDING_IDS.filter((id) => canBuild(this.ui.app.profile, id))); }
  frame(f: HudFrame) {
    const all = f.s.state.interactables; let n = 0;
    if (f.s.state.run.phase === 'hub') for (const i of all) {
      const news = !!i.data.news?.length && newsAt(i, all, f.eye, f.me.id, f.s.state.run.goal); if (!news && !(i.kind === 'building' && this.ready.has(i.data.building))) continue; const p = f.cam.at(i.x, i.kind === 'npc' ? 2.5 : i.kind === 'building' ? 3.6 : 1.7, i.z, this.p); if (!f.space.inside(p) || f.space.buried(p.x, p.y, 10)) continue;
      let m = this.marks[n]; if (!m) { m = this.marks[n] = h('b.news-mark'); this.el.append(m); } n++; setText(m, news ? '!' : '↑'); setFlag(m, 'build', !news); setStyle(m, 'display', ''); setPlace(m, p.x, p.y, ' translate(-50%,-50%)');
    }
    for (let i = n; i < this.marks.length; i++) setStyle(this.marks[i]!, 'display', 'none');
  }
}
export class Beacons implements HudPart {
  readonly el = h('div.beacons'); private allies: Beacon[] = []; private goal = new Beacon('goal'); /** nächster Ort der Jagd vom Brett */ private hunt = new Beacon('hunt'); /** Boss außerhalb des Bilds */ private boss = new Beacon('foe'); private pings: Ping[] = []; private order: number[] = [];
  constructor(private ui: Ui) { this.el.append(this.goal.el, this.hunt.el, this.boss.el); this.refresh(); }
  refresh() { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; SIZE.half = rem * 1.45; SIZE.label = Math.max(15, rem * 1.05); SIZE.tip = rem * 2.35; }
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'ping') return; const group = f.party.length > 1, from = memberOf(f.party, e.playerId), color = heroColor(f, e.playerId);
    // Zu mehreren behält jeder nur seine jüngste Marke, sonst stünde das Bild voll
    let p = (group ? this.pings.find((x) => x.by === e.playerId) : undefined) ?? this.pings.find((x) => x.t <= 0); if (!p) { if (this.pings.length < PINGS) { p = { b: new Beacon('ping'), x: 0, z: 0, t: 0, by: 0 }; this.el.append(p.b.el); this.pings.push(p); } else p = this.pings.reduce((m, x) => (x.t < m.t ? x : m)); }
    p.x = e.x; p.z = e.z; p.t = PING_TIME; p.by = e.playerId; p.b.glyph(`ping${e.playerId}${color}${group}`, iconSvg('ping'), color, group && from ? from.glyph : ''); p.b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  }
  frame(f: HudFrame) {
    const { ui, order } = this, r = f.s.state.run, g = meetAt(r, f.me.id) ?? r.goal;
    const { party } = f, group = party.length > 1; order.length = 0; for (let i = 0; i < party.length; i++) if (party[i]!.actor.downed) order.push(i); for (let i = 0; i < party.length; i++) if (!party[i]!.actor.downed) order.push(i); // Gefallene suchen sich zuerst einen Platz
    for (const i of order) {
      let b = this.allies[i]; if (!b) { b = this.allies[i] = new Beacon('ally'); this.el.append(b.el); } const { actor: a, glyph, color, connected } = f.party[i]!; if (a.dead || a === f.eye) { b.hide(); continue; }
      // Zu mehreren bleibt das Klassenzeichen stehen, das Herz tritt klein daneben
      b.ally(glyph, color, a.downed, group); setFlag(b.el, 'lost', !connected); setFlag(b.el, 'low', !a.downed && a.hp < a.stats.maxHp * 0.3); b.place(ui, f, a.x, 0.9, a.z, true, a.downed);
    }
    for (let i = f.party.length; i < this.allies.length; i++) this.allies[i]?.hide();
    const foe = foeMark(r, f.byId.get(r.bossId)); if (foe) { this.boss.glyph('boss', iconSvg('skull'), 'var(--foe)'); this.boss.place(ui, f, lerpX(foe, f.s), 1.2, lerpZ(foe, f.s), true); } else this.boss.hide();
    const to = goalMark({ phase: r.phase, goal: g }, f.eye, f.calm); if (g && to) { this.goal.glyph('goal', iconSvg('star'), 'var(--moon)'); this.goal.place(ui, f, g.x, to === 'spot' ? 2.7 : 0.5, g.z, to === 'edge', false, to === 'spot'); /* in der Zuflucht weist die Auftragszeile die Richtung, ein zweiter Pfeil verwirrt */ } else this.goal.hide();
    const q = r.hunt?.goal, near = q && Math.hypot(q.x - f.eye.x, q.z - f.eye.z) <= 6; if (q && f.calm && !near && r.phase === 'active') { this.hunt.glyph('hunt', iconSvg('mark'), 'var(--ember)'); this.hunt.place(ui, f, q.x, 0.5, q.z, true); } else this.hunt.hide();
    for (const q of this.pings) { if (q.t <= 0) continue; q.t -= f.dt; if (q.t <= 0) q.b.hide(); else q.b.place(ui, f, q.x, 0.2, q.z, false); }
  }
}
