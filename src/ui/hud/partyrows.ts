/** Zu dritt und zu viert: je Mitspieler eine schmale Zeile aus Klassenzeichen, Leben und Name. Fällt oder fehlt jemand, steht das an Stelle des Balkens. */
import type { SimEvent } from '../../contracts/sim';
import { h, setClass, setHtml, setStyle, setText, setVar } from '../core/dom';
import { iconSvg } from '../icons/icon';
import { fill } from './chips';
import { alive, dip, type HudFrame, type HudPart } from './frame';
import { memberNote } from './logic';

interface Row { el: HTMLElement; crest: HTMLElement; bar: HTMLElement; life: HTMLElement; shield: HTMLElement; note: HTMLElement; name: HTMLElement }
export class PartyRows implements HudPart {
  readonly el = h('div.hud-party'); private rows: Row[] = [];
  private row(i: number): Row {
    let r = this.rows[i]; if (r) return r; const crest = h('i.icon'), life = h('i.fill'), shield = h('i.over'), bar = h('div.vb.life', life, shield, h('i.engrave')), note = h('b.hp-note.tnum'), name = h('span.hp-name');
    r = this.rows[i] = { el: h('div.hp-row', h('span.hp-crest', crest), bar, note, name), crest, bar, life, shield, note, name }; this.el.append(r.el); return r;
  }
  frame(f: HudFrame) {
    const n = f.party.length > 1 ? f.party.length : 0; setStyle(this.el, 'display', n ? '' : 'none');
    for (let i = 0; i < n; i++) {
      const m = f.party[i]!, a = m.actor, r = this.row(i), hp = a.dead || a.downed ? 0 : a.hp / a.stats.maxHp, note = memberNote(m); setStyle(r.el, 'display', ''); setHtml(r.crest, iconSvg(m.glyph)); setVar(r.el, '--c', m.color);
      fill(r.life, hp); fill(r.shield, a.shield / a.stats.maxHp); setText(r.note, note); setStyle(r.bar, 'display', note ? 'none' : ''); setStyle(r.note, 'display', note ? '' : 'none'); setText(r.name, a.name);
      setClass(r.el, 'down', a.downed && !a.dead && m.connected); setClass(r.el, 'helped', a.downed && a.revive > 0); setClass(r.el, 'gone', a.dead || !m.connected); setClass(r.el, 'low', hp < 0.3 && alive(a)); setClass(r.el, 'ult', a.ult >= 100 && alive(a));
    }
    for (let i = n; i < this.rows.length; i++) setStyle(this.rows[i]!.el, 'display', 'none');
  }
  event(e: SimEvent, f: HudFrame) { if (e.type !== 'revived' || f.party.length < 2) return; const i = f.party.findIndex((m) => m.actor.id === e.actorId); if (this.rows[i]) dip(this.rows[i]!.el, 300); }
}
