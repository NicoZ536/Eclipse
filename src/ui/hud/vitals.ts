/** Kompakte Werte für Touch: Leben, Energie, Ausdauer, Stufe und Status links oben. Dazu die ausführliche Tafel für genau einen Gefährten; zu mehreren siehe partyrows.ts. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText, setVar } from '../core/dom';
import { num } from '../core/format';
import { attachTip } from '../core/tip';
import { engravedSvg, icon } from '../icons/icon';
import { StatusRow, boonText, fill, part } from './chips';
import { alive, dip, type HudFrame, type HudPart } from './frame';
import { absence } from '../core/party';
import { DamageTrail, memberState, shownLife, stateNote } from './logic';
import { inRows } from './partyrows';
import { aside } from './space';
import { progressRing } from './svg';
import type { XpTally } from './xp';

const emblem = (a: Actor) => engravedSvg(a.defId);

export class Vitals implements HudPart {
  readonly el: HTMLElement; private life = h('i.fill'); private trailEl = h('i.trail'); private shield = h('i.over'); private energy = h('i.fill'); private stamina = h('i.fill'); private xpFill = h('i.fill');
  private num = h('span.num.tnum'); private lvl = h('b'); private crest = h('div.v-crest'); private trail = new DamageTrail(); private statuses: StatusRow; private boons = h('button.v-boons', { type: 'button', 'aria-label': 'Segen dieses Laufs' }); private boonN = h('b'); private extra = h('div.v-extra'); private tick = 0; private f: HudFrame | null = null; private id = '';
  constructor(ui: Ui, private xp: XpTally) {
    this.statuses = new StatusRow(ui, { max: ui.phone ? 5 : 6, tips: true }); this.boons.append(icon('star'), this.boonN);
    attachTip(ui, this.boons, () => h('div.boon-list', (this.f?.s.state.run.boons[this.f.me.id] ?? []).map(boonText)));
    this.extra.append(this.statuses.el, this.boons); this.el = h('div.vitals', this.crest, h('div.v-bars', h('div.vb.life', this.trailEl, this.life, this.shield, h('i.engrave'), this.num), h('div.vb.energy', this.energy, h('i.engrave')), h('div.vb.stam', this.stamina), h('div.vb.exp', this.xpFill)), this.extra);
  }
  frame(f: HudFrame) {
    this.f = f; const a = f.me, st = a.stats, hp = a.hp / st.maxHp; if (this.id !== a.defId) { this.id = a.defId; this.crest.innerHTML = `<i class="icon">${emblem(a)}</i>`; this.crest.append(this.lvl); }
    fill(this.life, hp); fill(this.trailEl, this.trail.step(hp, f.dt)); fill(this.shield, a.shield / st.maxHp); fill(this.energy, a.energy / (st.maxEnergy || 1)); fill(this.stamina, a.stamina / (st.maxStamina || 1));
    setText(this.num, a.shield >= 1 ? `${num(shownLife(a.hp, st.maxHp))} + ${num(a.shield)}` : `${num(shownLife(a.hp, st.maxHp))} / ${num(st.maxHp)}`); setClass(this.el, 'low', hp < 0.3 && alive(a));
  }
  slow(f: HudFrame) {
    this.statuses.update(f.me.statuses); const x = this.xp.now(), n = f.s.state.run.boons[f.me.id]?.length ?? 0; setText(this.lvl, String(x.level)); fill(this.xpFill, x.frac);
    setStyle(this.boons, 'display', n ? '' : 'none'); setText(this.boonN, String(n)); if (this.tick++ % 5 === 0) this.dodge(f);
  }
  /** Gespiegelt liegen die obersten Tasten unter den eigenen Werten; mit großer Schrift rückt die Statuszeile daneben, statt daraufzuliegen. */
  private aside = 0;
  private dodge(f: HudFrame) {
    const r = this.extra.getBoundingClientRect(), dx = r.height > 1 ? aside(f.space, r.left - this.aside, r.top, r.right - this.aside, r.bottom, 8) : 0;
    if (dx !== this.aside) { this.aside = dx; setStyle(this.extra, 'transform', dx ? `translateX(${dx}px)` : ''); f.space.stale = true; }
  }
}

export class PartnerPanel implements HudPart {
  readonly el: HTMLElement; private crest = h('div.v-crest'); private name = h('b.p-name'); private note = h('span.p-note'); private life = h('i.fill'); private trailEl = h('i.trail'); private shield = h('i.over'); private ult = h('i.fill'); private energy = h('i.fill'); private ring = h('span.p-ring', { html: progressRing() });
  private trail = new DamageTrail(); private statuses: StatusRow; private id = '';
  constructor(private ui: Ui) {
    this.statuses = new StatusRow(ui, { max: ui.phone ? 3 : 5, tips: true, cls: 'mini' });
    this.el = h('div.partner', h('div.p-em', this.crest, this.ring), h('div.p-main', h('div.p-head', this.name, this.note), h('div.vb.life', this.trailEl, this.life, this.shield, h('i.engrave')), h('div.vb.energy', this.energy, h('i.engrave')), h('div.vb.ultbar', this.ult), this.statuses.el));
  }
  frame(f: HudFrame) {
    const m = inRows(f) ? undefined : f.party[0], a = m?.actor; setStyle(this.el, 'display', a ? '' : 'none'); if (!m || !a) return; setVar(this.el, '--partner', m.color); const hp = a.dead ? 0 : a.hp / a.stats.maxHp;
    if (this.id !== a.defId + a.id) { this.id = a.defId + a.id; this.crest.innerHTML = `<i class="icon">${emblem(a)}</i>`; }
    fill(this.life, hp); fill(this.trailEl, this.trail.step(hp, f.dt)); fill(this.shield, a.shield / a.stats.maxHp); fill(this.energy, a.energy / (a.stats.maxEnergy || 1)); fill(this.ult, a.ult / 100);
    setClass(this.el, 'down', a.downed && !a.dead); setClass(this.el, 'gone', a.dead); setClass(this.el, 'helped', a.downed && f.mends.helped(a)); setClass(this.el, 'low', hp < 0.3 && alive(a)); setClass(this.el, 'ult', a.ult >= 100); if (a.downed) part(this.ring, a.revive);
  }
  slow(f: HudFrame) {
    const m = inRows(f) ? undefined : f.party[0]; if (!m) return; const a = m.actor, s = memberState(m, f.mends.helped(a)), lost = s === 'lost'; setText(this.name, a.name); this.statuses.update(a.statuses);
    // Nur die Verbindung dieses einen zählt; über alle anderen und den Raum spricht die Leiste oben (link.ts)
    setText(this.note, s ? stateNote(s, a, lost ? absence.left(this.ui.app.lobby, a.defId, performance.now() / 1000) : 0) : a.kind === 'player' ? `Level ${a.level}` : ''); setClass(this.el, 'lost', lost);
  }
  event(e: SimEvent, f: HudFrame) { if (e.type === 'revived' && e.actorId === f.party[0]?.actor.id) dip(this.el, 300); }
}
