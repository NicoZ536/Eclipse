/** Die „Eclipse-Scheibe“ für Tastatur, Maus und Gamepad: Ultimate im Zentrum, Leben und Energie als Schwingen, Fähigkeiten darunter. */
import { weaponKin } from '../../contracts/ids';
import type { ActionId } from '../../contracts/meta';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, SimEvent } from '../../contracts/sim';
import { cooldownOf, energyOf } from '../../sim/combat/actions';
import { chargesOf } from '../../sim/combat/charges';
import { handsAt } from '../../sim/world/peace';
import { Abilities } from '../../sim/registry';
import { SPECIALS, MAX_LEVEL } from '../../meta/actions';
import type { Ui } from '../core/ctx';
import { h, setFlag, setStyle, setText } from '../core/dom';
import { nbsp, num, num1 } from '../core/format';
import { attachTip } from '../core/tip';
import { ELEMENT_COLOR, engravedSvg } from '../icons/icon';
import { BoonRow, LifeText, StatusRow, fill, part } from './chips';
import { alive, dip, setKey, type HudFrame, type HudPart, type Kit } from './frame';
import { CooldownTrack, DamageTrail, cooldownText, litRays } from './logic';
import { corona, discRim, progressRing, wingLine } from './svg';
import type { XpTally } from './xp';

/** Eine runde Fähigkeit mit Taste, Abklingzeiger und Zuständen. */
class Medal {
  readonly el: HTMLElement; private icon = h('span.m-ic'); private sweep = h('i.m-cd'); private time = h('b.m-t'); private count = h('b.m-n'); private key = h('kbd'); /** feiner Ring: die nächste Ladung füllt sich */ private refill = h('i.m-re', { html: progressRing() });
  private filling = new CooldownTrack(); private track = new CooldownTrack(); private was = 0; private shown = '';
  constructor(readonly action: ActionId, cls: string) { this.el = h('div.medal', { class: cls }, h('span.m-plate'), this.icon, this.sweep, this.refill, this.time, this.count, this.key); }
  label(ui: Ui) { setKey(this.key, ui, this.action); }
  glyph(id: string, color: string, el?: AbilityDef['element']) { if (this.shown === id) return; this.shown = id; this.icon.innerHTML = engravedSvg(id, el); this.el.style.setProperty('--e', color); }
  /** Abklingzeit in Sekunden; meldet das Ende mit einem kurzen Aufleuchten. */
  cooldown(rest: number) {
    const f = this.track.step(rest); part(this.sweep, Math.ceil(f * 90) / 90); setText(this.time, cooldownText(rest)); setFlag(this.el, 'cooling', rest > 0);
    if (this.was > 0 && rest <= 0) this.flash(); this.was = rest;
  }
  /** `rest` > 0: Eine Ladung ist bereit, die nächste füllt sich */
  recharge(rest: number) { const f = this.filling.step(rest); setFlag(this.el, 'refill', rest > 0); if (rest > 0) part(this.refill, Math.floor((1 - f) * 90) / 90); }
  amount(v: string) { setText(this.count, v); }
  flash() { dip(this.el); }
  shake() { dip(this.el, 160); }
  press(on: boolean) { setFlag(this.el, 'pressed', on); }
}

/** Schwinge mit Füllung, Spur und Zahl. */
function wing(cls: string) {
  const trail = h('i.trail'), body = h('i.fill'), over = h('i.over'), text = h('span.num.tnum');
  return { el: h('div.wing', { class: cls }, h('div.wing-in', cls === 'life' ? trail : null, body, cls === 'life' ? over : null, h('i.engrave')), h('span.wing-out', { html: wingLine() }), text), trail, body, over, text };
}

const SLOTS: ActionId[] = ['ability1', 'ability2', 'ability3', 'ability4'];
export class Dial implements HudPart {
  readonly el: HTMLElement;
  private life = wing('life'); private lifeText = new LifeText(this.life.text); private have = NaN; private most = NaN; private energy = wing('energy'); private stamina = h('i.fill'); private trail = new DamageTrail();
  private disc = h('div.disc'); private rays: SVGPathElement[]; private ultIcon = h('span.ult-ic'); private ultKey = h('kbd'); private lit = -1; private ultId = '';
  private medals = SLOTS.map((a) => new Medal(a, 'round')); private potion = new Medal('potion', 'gem potion'); private special = new Medal('special', 'gem special'); private guard = new Medal('guard', 'act'); private heavy = new Medal('heavy', 'act m-heavy');
  private statuses: StatusRow; private boons: BoonRow; private xpFill = h('i'); private level = h('b'); private xpEl = h('div.xpline'); private off: () => void; private pressed: ActionId | null = null; private me: Actor | null = null; private kit: Kit | null = null;

  constructor(private ui: Ui, private xp: XpTally) {
    this.statuses = new StatusRow(ui, { max: 9, tips: true, cls: 'hero' }); this.boons = new BoonRow(ui, 9);
    this.disc.innerHTML = corona() + discRim(); this.disc.append(this.ultIcon, this.ultKey); this.rays = [...this.disc.querySelectorAll<SVGPathElement>('.corona path')];
    this.potion.glyph('potion', 'var(--blood)'); this.guard.glyph('fortify', 'var(--moon)');
    this.xpEl.append(this.xpFill); const low = h('div.xpfoot', h('span', 'Level ', this.level), this.xpEl);
    this.el = h('div.dial-box', h('div.dial', h('div.dial-top', this.statuses.el, this.boons.el), h('div.wings', this.life.el, this.energy.el), h('div.stamina', this.stamina), h('div.medals', this.guard.el, this.potion.el, this.medals[0]!.el, this.medals[1]!.el, h('span.gap'), this.medals[2]!.el, this.medals[3]!.el, this.special.el, this.heavy.el), this.disc), low);
    this.tips(); this.off = this.listenKeys(); this.refresh();
  }
  private tips() {
    const text = (d: AbilityDef | undefined) => () => describe(d, this.me);
    this.medals.forEach((m, i) => attachTip(this.ui, m.el, () => text(this.ability(i))()));
    attachTip(this.ui, this.disc, () => h('div', describe(Abilities.find(this.kit?.ultimate ?? ''), this.me), h('p.faint', `Ladung ${Math.floor(this.me?.ult ?? 0)} %`)));
    attachTip(this.ui, this.potion.el, () => h('div', h('b', 'Heiltrank'), h('p.dim', 'Heilt dich sofort um einen großen Teil deines Lebens.'), this.me && h('p.faint', `Noch ${this.me.potions}`)));
    attachTip(this.ui, this.guard.el, () => h('div', h('b', 'Blocken'), h('p.dim', 'Halte die Taste gedrückt, um zu blocken. Drückst du sie erst kurz vor dem Treffer, parierst du.')));
    attachTip(this.ui, this.heavy.el, () => h('div', h('b', 'Schwerer Angriff'), h('p.dim', 'Ein langsamer, kräftiger Schlag, der die Haltung des Gegners bricht.')));
    attachTip(this.ui, this.special.el, () => { const s = SPECIALS.find((x) => x.id === this.kit?.special); return h('div', h('b', s?.name ?? 'Kein Spezialgegenstand'), h('p.dim', nbsp(s?.desc ?? 'Im Archiv kannst du Spezialgegenstände freischalten.'))); });
  }
  private ability = (i: number) => Abilities.find(this.kit?.abilities[i] ?? '');
  /** Tastendruck am HUD spiegeln: zeigt, welche Fähigkeit abgelehnt wurde. */
  private listenKeys() {
    const slot = (code: string) => { const k = this.ui.app.settings.keys; return ([...SLOTS, 'potion', 'special', 'ultimate', 'heavy'] as ActionId[]).find((a) => k[a] === code) ?? null; };
    const set = (a: ActionId | null, on: boolean) => { if (!a) return; if (on) this.pressed = a; this.medal(a)?.press(on); if (a === 'ultimate') setFlag(this.disc, 'pressed', on); };
    const kd = (e: KeyboardEvent) => { if (!e.repeat) set(slot(e.code), true); }, ku = (e: KeyboardEvent) => set(slot(e.code), false), md = (e: PointerEvent) => set(slot('Mouse' + e.button), true), mu = (e: PointerEvent) => set(slot('Mouse' + e.button), false);
    addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('pointerdown', md); addEventListener('pointerup', mu);
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerdown', md); removeEventListener('pointerup', mu); };
  }
  private medal(a: ActionId) { return a === 'potion' ? this.potion : a === 'special' ? this.special : a === 'heavy' ? this.heavy : this.medals[SLOTS.indexOf(a)]; }

  refresh() { for (const m of [...this.medals, this.potion, this.special, this.guard, this.heavy]) m.label(this.ui); setKey(this.ultKey, this.ui, 'ultimate'); }
  frame(f: HudFrame) {
    this.kit = f.kit; const a = (this.me = f.me), st = a.stats, hp = a.hp / st.maxHp, en = a.energy / (st.maxEnergy || 1);
    fill(this.life.body, hp); fill(this.life.trail, this.trail.step(hp, f.dt)); fill(this.life.over, a.shield / st.maxHp); fill(this.energy.body, en); fill(this.stamina, a.stamina / (st.maxStamina || 1));
    this.lifeText.show(a); const have = Math.floor(a.energy); if (have !== this.have || st.maxEnergy !== this.most) { this.have = have; this.most = st.maxEnergy; setText(this.energy.text, `${num(have)} / ${num(st.maxEnergy)}`); }
    setFlag(this.life.el, 'low', hp < 0.3 && alive(a)); setFlag(this.stamina.parentElement!, 'spent', a.stamina < 17);
    const held = a.statuses.some((s) => s.id === 'stun' || s.id === 'freeze') || a.downed, /* Verstummt: Waffe und Deckung gehen weiter */ sealed = held || a.statuses.some((s) => s.id === 'silence');
    for (let i = 0; i < 4; i++) {
      const m = this.medals[i]!, d = this.ability(i); setFlag(m.el, 'none', !d); if (!d) continue;
      m.glyph(d.icon || d.id, ELEMENT_COLOR[d.element], d.element); m.cooldown(a.cooldowns[d.id] ?? 0); const c = chargesOf(a, d.id); m.amount(c ? String(c.left) : ''); m.recharge(c && c.left > 0 ? c.next : 0); setFlag(m.el, 'poor', a.energy < energyOf(a, d)); setFlag(m.el, 'sealed', sealed);
    }
    this.potion.amount(String(a.potions)); setFlag(this.potion.el, 'poor', a.potions < 1); setFlag(this.potion.el, 'urgent', a.potions > 0 && hp < 0.35 && alive(a));
    const sp = SPECIALS.find((x) => x.id === f.kit.special), sd = sp && Abilities.find(sp.id); setFlag(this.special.el, 'none', !sp);
    if (sp) { this.special.glyph(sp.icon, 'var(--gold)', sd?.element); const c = specialCharges(a, sd); this.special.cooldown(c.next); this.special.amount(c.max > 1 ? String(c.left) : ''); setFlag(this.special.el, 'poor', c.left < 1); }
    this.heavy.glyph(a.setup ? weaponKin(a.setup.weapon) : 'physical', 'var(--moon)'); setFlag(this.heavy.el, 'sealed', held); setFlag(this.guard.el, 'sealed', held); this.guard.press(a.guarding); setFlag(this.guard.el, 'poor', a.stamina < 1);
    const home = handsAt(f.s.state, a.x, a.z); setFlag(this.el, 'calm', !!home); setFlag(this.el, 'armed', home === 'weapon'); this.ultimate(a);
  }
  private ultimate(a: Actor) {
    const d = Abilities.find(this.kit?.ultimate ?? ''), id = d?.icon || d?.id || 'eclipse'; if (id !== this.ultId) { this.ultId = id; this.ultIcon.innerHTML = engravedSvg(id, d?.element); }
    const n = litRays(a.ult, this.rays.length); if (n === this.lit) return; const ready = n === this.rays.length;
    this.rays.forEach((r, i) => setFlag(r, 'on', i < n)); setFlag(this.disc, 'ready', ready);
    if (ready && this.lit >= 0) dip(this.disc); this.lit = n;
  }
  slow(f: HudFrame) {
    this.statuses.update(f.me.statuses); this.boons.update(f.s.state.run.boons[f.me.id] ?? []);
    const x = this.xp.now(); setText(this.level, String(x.level)); setStyle(this.xpFill, 'transform', `scaleX(${(x.level >= MAX_LEVEL ? 1 : x.frac).toFixed(3)})`);
  }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'boon' && e.playerId === f.me.id) this.boons.flash();
    if (e.type !== 'denied' || e.playerId !== f.me.id) return;
    if (e.reason === 'stamina') return void dip(this.stamina.parentElement!, 160);
    const a = this.pressed; if (a === 'ultimate') return void dip(this.disc, 160); if (e.reason === 'energy') dip(this.energy.el, 160);
    const m = a && this.medal(a); if (m) m.shake(); else if (e.reason === 'cooldown') this.medals.forEach((x, i) => { if (f.me.cooldowns[this.ability(i)?.id ?? '']) x.shake(); });
  }
  dispose() { this.off(); }
}
/** Ladungen eines Spezialgegenstands: ohne Angabe eine; laufende Abklingzeit verteilt sich auf fehlende Ladungen. */
function specialCharges(a: Actor, d: (AbilityDef & { charges?: number }) | undefined) {
  const cd = d ? a.cooldowns[d.id] ?? 0 : 0, max = Math.max(1, d?.charges ?? 1), per = d?.cooldown || 1, gone = Math.min(max, Math.ceil(cd / per - 1e-3)); return { max, left: max - gone, next: gone ? cd - (gone - 1) * per : 0 };
}
export function describe(d: AbilityDef | undefined, a: Actor | null): HTMLElement {
  if (!d) return h('div', h('b', 'Leerer Platz'), h('p.dim', 'Belege ihn im Charakterfenster mit einer Fähigkeit.'));
  const cost = [d.energy ? `${num(a ? energyOf(a, d) : d.energy)} Energie` : '', d.cooldown && d.slot !== 'ultimate' ? `${num1(a ? cooldownOf(a, d) : d.cooldown)} s Abklingzeit` : '', a?.charges?.[d.id] ? `${a.charges[d.id]!.max} Ladungen` : ''].filter(Boolean).join(' · ');
  return h('div', { style: `--e:${ELEMENT_COLOR[d.element]}` }, h('b.tip-name', d.name), h('p.dim', nbsp(d.desc)), cost ? h('p.faint', cost) : null);
}
