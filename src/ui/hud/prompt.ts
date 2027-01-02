/** Aktionsanzeige am Objekt, Marke über gefallenen Verbündeten. Die Zielfläche liegt in der Welt (render/fx/aim). */
import type { Actor, Interactable } from '../../contracts/sim';
import { BLEEDOUT, REVIVE_RANGE } from '../../sim/combat/downed';
import { nearestInteractable } from '../../sim/world/interactables';
import { waitsForPeace } from '../../input/touch/action';
import type { Ui } from '../core/ctx';
import { h, setAttr, setFlag, setHtml, setPlace, setStyle, setText, setVar } from '../core/dom';
import { nearestFallen } from '../core/party';
import { ELEMENT_COLOR, iconSvg } from '../icons/icon';
import { part } from './chips';
import { alive, keyFor, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import type { Point } from './project';
import type { Spot } from './space';
import { pointer, progressRing } from './svg';

/** Nächster gefallener Held in Reichweite, dem der Spieler aufhelfen kann. */
export const reviveTarget = (f: HudFrame): Actor | null => (alive(f.me) ? nearestFallen(f.party, f.me.x, f.me.z, REVIVE_RANGE)?.actor ?? null : null);

export class Prompt implements HudPart {
  readonly el: HTMLElement; private key = h('b.pr-k'); private ring = h('span.pr-ring', { html: progressRing() }); private text = h('span.pr-t'); private thing: Interactable | null = null; private o: Spot = { x: 0, y: 0 }; private w = 0; private ht = 0; private said = ''; /** Im Raum wird noch gekämpft: Das Ding gibt erst danach nach */ private shut = false;
  constructor(private ui: Ui) { this.el = h('div.prompt', { role: 'status' }, h('span.pr-key', this.ring, this.key), this.text); this.refresh(); }
  refresh() { setText(this.key, keyFor(this.ui, 'interact')); this.said = ''; }
  slow(f: HudFrame) { this.thing = f.touch || !alive(f.me) ? null : nearestInteractable(f.s.state.interactables, f.me.x, f.me.z, f.me.id); this.shut = !!this.thing && waitsForPeace(this.thing, f.s.state.actors, f.s.map.rooms); }
  frame(f: HudFrame) {
    const ally = f.touch ? null : reviveTarget(f), i = this.thing, on = !!(ally || (i && i.state !== 2)) && f.s.state.run.phase !== 'victory' && f.s.state.run.phase !== 'failed'; setFlag(this.el, 'on', on); if (!on) return;
    const x = ally ? lerpX(ally, f.s) : i!.x, z = ally ? lerpZ(ally, f.s) : i!.z, p = f.cam.at(x, ally ? 2.2 : 2.1, z), shut = !ally && this.shut, hold = ally || (i!.hold > 0 && !shut);
    const say = ally ? `${ally.name} ${f.mends.helped(ally) ? 'wird aufgerichtet' : 'aufrichten'}` : shut ? `${i!.prompt}: erst nach dem Kampf` : i!.prompt; setFlag(this.el, 'shut', shut); setText(this.text, say); if (say !== this.said) { this.said = say; this.w = this.el.offsetWidth; this.ht = this.el.offsetHeight; } setFlag(this.el, 'hold', !!hold); part(this.ring, ally ? ally.revive : i!.progress);
    const { o, w, ht } = this; o.x = p.x; o.y = p.y; f.space.fit(o, w, ht, 1e4); f.space.hold(o.x, o.y, w, ht); /* fest wie ein Ruf: Nur beansprucht gälte es wie eine Figur, und die Worte eines Gefährten lägen darunter */
    setPlace(this.el, Math.round(o.x), Math.round(o.y), ' translate(-50%,-100%)');
  }
}

/**
 * Ringe über gefallenen Helden: Restzeit und Fortschritt des Aufrichtens. Zu mehreren trägt jeder Ring Zeichen und Farbe seines Helden.
 * Läge einer unter einer Taste oder Tafel, rückt er samt Spitze an den nächsten freien Ort und zeigt auf ihn zurück. So hat jeder Gefallene im Bild seinen Ring; außerhalb weist der Randpfeil (pointers.ts).
 */
interface Down { el: HTMLElement; ring: HTMLElement; face: HTMLElement; sec: HTMLElement; ptr: HTMLElement; /** wem er gilt */ id: number; /** Versatz in Pixeln */ dx: number; dy: number }
export class DownMarks implements HudPart {
  readonly el = h('div.downs'); private marks: Down[] = []; private size = 54; private o: Spot = { x: 0, y: 0 };
  constructor() { this.refresh(); }
  refresh() { this.size = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * 3.4; }
  private mark(i: number): Down { let m = this.marks[i]; if (m) return m; const ring = h('span.dm-ring', { html: progressRing() }), face = h('i.icon'), sec = h('b.tnum'), ptr = h('span.dm-p', { html: pointer() }); m = this.marks[i] = { ring, face, sec, ptr, id: 0, dx: 0, dy: 0, el: h('div.downmark', ptr, ring, face, sec) }; this.el.append(m.el); return m; }
  /** Versatz ins Freie; er gleitet, damit der Ring beim Laufen nicht springt. */
  private shift(f: HudFrame, d: Down, id: number, x: number, y: number) {
    const { o, size } = this, { space } = f; o.x = x; o.y = y;
    if (space.buried(x, y, size * 0.35)) space.nearest(o, size * 0.64, d.id === id && (d.dx || d.dy) ? Math.atan2(d.dy, d.dx) : Math.atan2(space.h / 2 - y, space.w / 2 - x));
    const k = d.id === id ? 1 - Math.exp(-f.dt * 12) : 1; d.id = id; d.dx += (o.x - x - d.dx) * k; d.dy += (o.y - y - d.dy) * k; if (Math.abs(d.dx) + Math.abs(d.dy) < 0.5 && o.x === x && o.y === y) d.dx = d.dy = 0;
  }
  frame(f: HudFrame) {
    let n = 0; const { size } = this;
    for (const m of f.party) {
      const a = m.actor; if (!a.downed || a.dead) continue; const p = f.cam.at(lerpX(a, f.s), 0.9, lerpZ(a, f.s)); if (!f.space.inside(p)) continue; const d = this.mark(n++), help = f.mends.helped(a); this.shift(f, d, a.id, p.x, p.y); const x = p.x + d.dx, y = p.y + d.dy, away = Math.hypot(d.dx, d.dy) > size * 0.4;
      setStyle(d.el, 'display', ''); setHtml(d.face, iconSvg(f.party.length > 1 ? m.glyph : 'heart')); setVar(d.el, '--c', m.color); f.space.hold(x, y + size / 2, size, size); part(d.ring, help ? a.revive : a.bleedout / BLEEDOUT);
      setFlag(d.el, 'helped', help); setText(d.sec, f.s.state.run.prolog ? '' : String(Math.ceil(a.bleedout))); setFlag(d.el, 'aside', away); if (away) setStyle(d.ptr, 'transform', `rotate(${((Math.atan2(-d.dy, -d.dx) * 180) / Math.PI).toFixed(0)}deg)`); setPlace(d.el, x, y, ' translate(-50%,-50%)');
    }
    for (let i = n; i < this.marks.length; i++) { setStyle(this.marks[i]!.el, 'display', 'none'); this.marks[i]!.id = 0; }
  }
}
