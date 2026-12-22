import type { Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { AbilityDef } from '../../contracts/defs';
import { h, setAttr, setClass, setHtml, setStyle, setText, setVar } from '../../ui/core/dom';
import { ELEMENT_COLOR, engravedSvg, iconSvg } from '../../ui/icons/icon';
import { cooldownOf } from '../../sim/combat/actions';
import type { Spot, TouchId } from './layout';

const STEPS = 60;
/** Eine runde Taste: gestochene Platte, Symbol, Abklingzeit, Ring und Zähler. */
export class TouchButton {
  private face = h('i.t-icon'); private sweep = h('i.t-sweep'); private ring = h('i.t-ring'); private num = h('b.t-num'); private tag = h('span.t-tag');
  readonly el = h('div.t-btn', { role: 'button' }, h('i.t-plate'), this.ring, this.face, this.sweep, this.num, this.tag);
  spot: Spot = { x: 0, y: 0, r: 0 }; private readyFor = ''; private wasCooling = false; private cdMax = 0;
  constructor(readonly id: TouchId) { this.el.classList.add('t-' + id); this.el.dataset.t = id; }

  place(s: Spot) { this.spot = s; const st = this.el.style; st.left = `${(s.x - s.r).toFixed(1)}px`; st.top = `${(s.y - s.r).toFixed(1)}px`; st.width = st.height = `${(s.r * 2).toFixed(1)}px`; st.fontSize = `${(s.r * 0.5).toFixed(2)}px`; }
  glyph(name: string, el?: Element, large = true) { setHtml(this.face, large ? engravedSvg(name, el) : iconSvg(name, el)); if (el) setVar(this.el, '--e', ELEMENT_COLOR[el]); }
  label(t: string) { setAttr(this.el, 'aria-label', t); }
  press(on: boolean) { setClass(this.el, 'down', on); }
  aim(on: boolean, cancel: boolean) { setClass(this.el, 'aiming', on); setClass(this.el, 'cancel', on && cancel); }
  hide(v: boolean) { setClass(this.el, 'off', v); }
  dim(v: boolean) { setClass(this.el, 'dim', v); }
  /** Ring 0..1, null = kein Ring */
  progress(v: number | null, full = false) { setClass(this.el, 'has-ring', v !== null); if (v !== null) setVar(this.ring, '--p', `${Math.round(Math.min(1, v) * STEPS * 2) * (180 / STEPS)}deg`); setClass(this.el, 'full', full); }
  count(v: string) { setText(this.tag, v); setClass(this.tag, 'on', v !== ''); }

  /** Zustand einer Fähigkeit: Abklingzeit, Energie, Ladung. */
  ability(a: Actor, def: AbilityDef | undefined) {
    this.hide(!def); if (!def) return; if (this.readyFor !== def.id) { this.readyFor = def.id; this.cdMax = 0; this.wasCooling = false; this.glyph(def.icon || def.id, def.element); this.label(def.name); }
    const cd = a.cooldowns[def.id] ?? 0; if (cd > this.cdMax) this.cdMax = Math.max(cd, cooldownOf(a, def)); if (cd <= 0) this.cdMax = 0;
    const cooling = cd > 0.05, ult = def.slot === 'ultimate'; this.cooldown(cooling ? cd / (this.cdMax || 1) : 0, cooling && cd > 0 ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1).replace('.', ',')) : '');
    if (this.wasCooling && !cooling && !ult) this.flash(); this.wasCooling = cooling;
    if (ult) { const full = a.ult >= 100; this.progress(a.ult / 100, full); this.dim(!full); this.count(full ? '' : String(Math.floor(a.ult))); }
    else { const dry = !!def.energy && a.energy < def.energy; setClass(this.el, 'dry', dry && !cooling); }
  }
  private cooldown(frac: number, text: string) { setClass(this.el, 'cooling', frac > 0); if (frac > 0) setVar(this.sweep, '--p', `${Math.ceil(frac * STEPS) * (360 / STEPS)}deg`); setText(this.num, text); }
  flash() { this.el.classList.remove('flash'); requestAnimationFrame(() => this.el.classList.add('flash')); }
}

/** Zielring um die gezogene Taste: zeigt Richtung und Stärke. */
export class AimRing {
  private knob = h('i.t-aim-knob'); private ray = h('i.t-aim-ray'); readonly el = h('div.t-aim', this.ray, this.knob);
  show(s: Spot, dx: number, dy: number, reach: number, cancel: boolean) {
    const d = Math.hypot(dx, dy), k = d > reach ? reach / d : 1; setClass(this.el, 'on', true); setClass(this.el, 'cancel', cancel);
    setVar(this.el, '--r', `${reach.toFixed(0)}px`); setStyle(this.el, 'transform', `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`); setStyle(this.knob, 'transform', `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`);
    setStyle(this.ray, 'transform', `rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scaleX(${(Math.min(d, reach) / Math.max(1, reach)).toFixed(3)})`);
  }
  hide() { setClass(this.el, 'on', false); }
}

/** Aktionsschild: erscheint, sobald etwas benutzt oder jemand wiederbelebt werden kann. */
export class ActionPill {
  private face = h('i.t-pill-icon'); private text = h('b'); private hint = h('small'); private fill = h('i.t-pill-fill');
  readonly el = h('div.t-pill', { role: 'button' }, this.fill, this.face, h('span', this.text, this.hint)); visible = false;
  show(icon: string, text: string, hint: string, progress: number, urgent: boolean) {
    this.visible = true; setClass(this.el, 'on', true); setClass(this.el, 'urgent', urgent); setHtml(this.face, engravedSvg(icon)); setText(this.text, text); setText(this.hint, hint); setAttr(this.el, 'aria-label', text);
    setStyle(this.fill, 'transform', `scaleX(${(Math.round(Math.min(1, progress) * 100) / 100).toFixed(2)})`);
  }
  hide() { this.visible = false; setClass(this.el, 'on', false); }
}
