import type { Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { AbilityDef } from '../../contracts/defs';
import { h, setAttr, setFlag, setHtml, setStyle, setText, setVar } from '../../ui/core/dom';
import { ELEMENT_COLOR, engravedSvg, iconSvg } from '../../ui/icons/icon';
import { cooldownOf } from '../../sim/combat/actions';
import { chargesOf } from '../../sim/combat/charges';
import { INK, swell } from '../../ui/icons/engraving';
import type { Spot, TouchId } from './layout';

const STEPS = 60;
/** Strahlenkranz der schwarzen Sonne: Umriss für den Vorrat, Gold für die Ladung. */
function corona(): string {
  let d = ''; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r1 = i % 2 ? 43.5 : 49.2; d += swell(50 + Math.cos(a) * 36.4, 50 + Math.sin(a) * 36.4, 50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1, i % 2 ? 3.4 : 4.6, 0.5); }
  const ray = (cls: string, paint: string) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" ${paint}/></svg>`; return ray('rest', `fill="${INK}" fill-opacity=".62" stroke="currentColor" stroke-width=".9"`) + ray('lit', `fill="currentColor" stroke="${INK}" stroke-width="1.2" paint-order="stroke"`);
}
/** Eine runde Taste: durchscheinende Platte, Symbol, Abklingzeit, Ring und Zähler. */
export class TouchButton {
  private face = h('i.t-icon'); private sweep = h('i.t-sweep'); private ring = h('i.t-ring'); private num = h('b.t-num'); private tag = h('span.t-tag'); private refill = h('i.t-refill');
  readonly el = h('div.t-btn', { role: 'button' }, h('i.t-plate'), this.refill, this.ring, this.face, this.sweep, this.num, this.tag);
  spot: Spot = { x: 0, y: 0, r: 0 }; private readyFor = ''; private wasCooling = false; private wasFull = true; private cdMax = 0; private charged = false; private left = 0; private fillMax = 0;
  constructor(readonly id: TouchId) { this.el.classList.add('t-' + id); this.el.dataset.t = id; if (id === 'ult') this.ring.innerHTML = corona(); }

  place(s: Spot) { this.spot = s; const st = this.el.style; st.left = `${(s.x - s.r).toFixed(1)}px`; st.top = `${(s.y - s.r).toFixed(1)}px`; st.width = st.height = `${(s.r * 2).toFixed(1)}px`; st.fontSize = `${(s.r * 0.5).toFixed(2)}px`; }
  glyph(name: string, el?: Element, large = true) { setHtml(this.face, large ? engravedSvg(name, el) : iconSvg(name, el)); if (el) setVar(this.el, '--e', ELEMENT_COLOR[el]); }
  label(t: string) { setAttr(this.el, 'aria-label', t); }
  press(on: boolean) { setFlag(this.el, 'down', on); }
  aim(on: boolean, cancel: boolean) { setFlag(this.el, 'aiming', on); setFlag(this.el, 'cancel', on && cancel); }
  hide(v: boolean) { setFlag(this.el, 'off', v); }
  dim(v: boolean) { setFlag(this.el, 'dim', v); }
  /** Hier ruhen Waffen und Fähigkeiten */ calm(v: boolean) { setFlag(this.el, 'calm', v); }
  /** Ring 0..1, null = kein Ring */
  progress(v: number | null, full = false) { setFlag(this.el, 'has-ring', v !== null); if (v !== null) setVar(this.ring, '--p', `${Math.round(Math.min(1, v) * STEPS * 2) * (180 / STEPS)}deg`); setFlag(this.el, 'full', full); }
  count(v: string) { setText(this.tag, v); setFlag(this.tag, 'on', v !== ''); }

  /** Zustand einer Fähigkeit: Abklingzeit, Energie, Ladung. `blind`: vorhanden, aber (beim Mitspieler) noch nicht namentlich bekannt. */
  ability(a: Actor, def: AbilityDef | undefined, blind = false) {
    const ult = this.id === 'ult', key = def?.id ?? (blind ? '?' : ''); this.hide(!key); if (!key) return;
    if (this.readyFor !== key) { this.readyFor = key; this.cdMax = this.fillMax = this.left = 0; this.wasCooling = false; if (def) { this.glyph(def.icon || def.id, def.element); this.label(def.name); } else { this.glyph(ult ? 'eclipse' : 'star'); setVar(this.el, '--e', 'initial'); this.label(ult ? 'Ultimative Fähigkeit' : 'Fähigkeit ' + this.id[1]); } }
    const cd = def ? a.cooldowns[def.id] ?? 0 : 0; if (def && cd > this.cdMax) this.cdMax = Math.max(cd, cooldownOf(a, def)); if (cd <= 0) this.cdMax = 0;
    if (ult) { const full = a.ult >= 100; this.progress(a.ult / 100, full); this.dim(!full); if (full && !this.wasFull) this.flash(); this.wasFull = full; setText(this.num, full ? '' : String(Math.floor(a.ult))); return; }
    this.charges(a, def); const cooling = cd > 0.05; this.cooldown(cooling ? cd / (this.cdMax || 1) : 0, cooling ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1).replace('.', ',')) : '');
    if (this.wasCooling && !cooling) this.flash(); this.wasCooling = cooling; setFlag(this.el, 'dry', !!def?.energy && a.energy < def.energy && !cooling);
  }
  /** Mehrere Ladungen: Zahl der bereiten am Rand; solange noch eine bereit ist, zeigt nur ein feiner Bogen das Nachladen. */
  private charges(a: Actor, def: AbilityDef | undefined) {
    const c = def ? chargesOf(a, def.id) : null, had = this.charged; this.charged = !!c; setFlag(this.el, 'has-charges', !!c); if (!c) { if (had) { this.count(''); setFlag(this.el, 'spent', false); setFlag(this.el, 'refilling', false); this.left = this.fillMax = 0; } return; }
    this.count(String(c.left)); setFlag(this.el, 'spent', !c.left); if (this.left && c.left > this.left) this.flash(); this.left = c.left;
    const filling = c.left > 0 && c.left < c.max; this.fillMax = filling ? Math.max(this.fillMax, c.next, cooldownOf(a, def!)) : 0;
    setVar(this.refill, '--p', `${filling ? Math.round((1 - c.next / this.fillMax) * STEPS) * (360 / STEPS) : 0}deg`); setFlag(this.el, 'refilling', filling);
  }
  private cooldown(frac: number, text: string) { setFlag(this.el, 'cooling', frac > 0); if (frac > 0) setVar(this.sweep, '--p', `${Math.ceil(frac * STEPS) * (360 / STEPS)}deg`); setText(this.num, text); }
  flash() { this.el.classList.remove('flash'); requestAnimationFrame(() => this.el.classList.add('flash')); }
}

/** Zielring um die gezogene Taste: zeigt Richtung und Stärke. */
export class AimRing {
  private knob = h('i.t-aim-knob'); private ray = h('i.t-aim-ray'); readonly el = h('div.t-aim', this.ray, this.knob);
  /** `far`: weit hinausgezogen, der Angriff läuft weiter oder lädt */
  show(x: number, y: number, dx: number, dy: number, reach: number, cancel: boolean, far: boolean) {
    const d = Math.hypot(dx, dy), k = d > reach ? reach / d : 1; setFlag(this.el, 'on', true); setFlag(this.el, 'cancel', cancel); setFlag(this.el, 'far', far);
    setVar(this.el, '--r', `${reach.toFixed(0)}px`); setStyle(this.el, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`); setStyle(this.knob, 'transform', `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`);
    setStyle(this.ray, 'transform', `rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scaleX(${(Math.min(d, reach) / Math.max(1, reach)).toFixed(3)})`);
  }
  hide() { setFlag(this.el, 'on', false); }
}

/** Aktionsschild: erscheint, sobald etwas benutzt oder jemand wiederbelebt werden kann. */
export class ActionPill {
  private face = h('i.t-pill-icon'); private text = h('b'); private hint = h('small'); private fill = h('i.t-pill-fill');
  readonly el = h('div.t-pill', { role: 'button' }, this.fill, this.face, h('span', this.text, this.hint)); visible = false;
  show(icon: string, text: string, hint: string, progress: number, urgent: boolean, /** Zeichen benennt den Mitspieler; neutral, seine Farbe trägt die Anzeige */ who = false) {
    this.visible = true; setFlag(this.el, 'on', true); setFlag(this.el, 'urgent', urgent); setFlag(this.el, 'who', who); setHtml(this.face, engravedSvg(icon)); setText(this.text, text); setText(this.hint, hint); setAttr(this.el, 'aria-label', text);
    setVar(this.fill, '--p', `${Math.round(Math.min(1, progress) * 100)}%`);
  }
  hide() { this.visible = false; setFlag(this.el, 'on', false); }
}
