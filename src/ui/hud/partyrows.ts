/**
 * Ab zwei Gefährten: je Zeile Klassenzeichen im Ring der Ultimate, Name und darunter das Leben. Fällt oder fehlt jemand, steht das an Stelle des Balkens
 * und der Ring zeigt die Zeit bis zum Tod oder den Fortschritt des Aufrichtens.
 */
import type { SimEvent } from '../../contracts/sim';
import { BLEEDOUT } from '../../sim/combat/downed';
import type { Ui } from '../core/ctx';
import { h, setFlag, setHtml, setStyle, setText, setVar } from '../core/dom';
import { absence, mateColor, memberFor } from '../core/party';
import { iconSvg } from '../icons/icon';
import { fill, part } from './chips';
import { alive, dip, type HudFrame, type HudPart } from './frame';
import type { PartyMember } from '../../contracts/social';
import { regionName } from '../social/words';
import { memberState, stateNote, type MemberState } from './logic';
import { progressRing } from './svg';

interface Row { el: HTMLElement; crest: HTMLElement; ring: HTMLElement; bar: HTMLElement; life: HTMLElement; shield: HTMLElement; note: HTMLElement; name: HTMLElement }
/** Die Zeilen ersetzen die große Tafel, sobald mehr als einer dazugehört oder jemand noch nicht in der Welt steht. */
export const inRows = (f: HudFrame) => f.party.length + f.away.length > 1 || f.away.length > 0;
/** Wo steckt, wer gerade nicht hier ist? */
const placeOf = (p: PartyMember) => (p.joining ? 'Kommt gleich' : p.where === 'run' ? (p.region ? regionName(p.region) : 'Unterwegs') : p.where === 'hub' ? 'In der Zuflucht' : 'Im Menü');
export class PartyRows implements HudPart {
  readonly el = h('div.hud-party'); private rows: Row[] = [];
  constructor(private ui: Ui) {}
  private row(i: number): Row {
    let r = this.rows[i]; if (r) return r; const crest = h('i.icon'), ring = h('span.hp-ring', { html: progressRing() }), life = h('i.fill'), shield = h('i.over'), bar = h('div.vb.life', life, shield, h('i.engrave')), note = h('b.hp-note.tnum'), name = h('span.hp-name');
    r = this.rows[i] = { el: h('div.hp-row', h('span.hp-crest', ring, crest), name, bar, note), crest, ring, bar, life, shield, note, name }; this.el.append(r.el); return r;
  }
  private paint(r: Row, state: MemberState, glyph: string, color: string, name: string, note: string, ring: number) {
    setStyle(r.el, 'display', ''); setHtml(r.crest, iconSvg(glyph)); setVar(r.el, '--c', color); setText(r.name, name); setText(r.note, note); setStyle(r.bar, 'display', note ? 'none' : ''); setStyle(r.note, 'display', note ? '' : 'none'); part(r.ring, ring);
    setFlag(r.el, 'down', state === 'down'); setFlag(r.el, 'helped', state === 'helped'); setFlag(r.el, 'gone', state === 'dead' || state === 'lost' || state === 'away');
  }
  frame(f: HudFrame) {
    const on = inRows(f); setStyle(this.el, 'display', on ? '' : 'none'); if (!on) return; const crew = this.ui.app.social.party, now = performance.now() / 1000; let n = 0;
    for (const m of f.party) {
      const a = m.actor, r = this.row(n++), s = memberState(m, f.mends.helped(a)), hp = s ? 0 : a.hp / a.stats.maxHp, ult = typeof a.ult === 'number' ? a.ult / 100 : 0;
      this.paint(r, s, m.glyph, m.color, m.name, stateNote(s, a, s === 'lost' ? absence.left(memberFor(crew, a)?.id ?? '', now) : 0, undefined, !f.s.state.run.prolog), s === 'helped' ? a.revive : s === 'down' ? a.bleedout / BLEEDOUT : s ? 0 : ult);
      fill(r.life, hp); fill(r.shield, a.shield / a.stats.maxHp); setFlag(r.el, 'low', hp < 0.3 && alive(a)); setFlag(r.el, 'ult', !s && ult >= 1);
    }
    for (const p of f.away) { const r = this.row(n++), s: MemberState = p.online ? 'away' : 'lost'; this.paint(r, s, p.hero?.classId ?? 'person', mateColor(crew!, p.id), p.name, stateNote(s, null, s === 'lost' ? absence.left(p.id, now) : 0, placeOf(p)), 0); setFlag(r.el, 'low', false); setFlag(r.el, 'ult', false); }
    for (let i = n; i < this.rows.length; i++) setStyle(this.rows[i]!.el, 'display', 'none');
  }
  event(e: SimEvent, f: HudFrame) { if (e.type !== 'revived' || !inRows(f)) return; const i = f.party.findIndex((m) => m.actor.id === e.actorId); if (this.rows[i]) dip(this.rows[i]!.el, 300); }
}
