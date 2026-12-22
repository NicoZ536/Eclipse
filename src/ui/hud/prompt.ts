/** Aktionsanzeige am Objekt, Marke über gefallenen Verbündeten und Zielfläche beim Zielen. */
import type { Actor, Interactable } from '../../contracts/sim';
import { BLEEDOUT } from '../../sim/combat/downed';
import { Abilities } from '../../sim/registry';
import { nearestInteractable } from '../../sim/world/interactables';
import type { Ui } from '../core/ctx';
import { h, setAttr, setClass, setStyle, setText } from '../core/dom';
import { ELEMENT_COLOR, icon } from '../icons/icon';
import { part } from './chips';
import { alive, keyFor, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { shapeOutline } from './logic';
import type { Spot } from './space';
import { progressRing } from './svg';

export const REVIVE_RANGE = 2.2;
/** Nächster gefallener Held, dem der Spieler aufhelfen kann. */
export function reviveTarget(f: HudFrame): Actor | null { const p = f.partner; return p && p.downed && !p.dead && alive(f.me) && Math.hypot(p.x - f.me.x, p.z - f.me.z) < REVIVE_RANGE ? p : null; }

export class Prompt implements HudPart {
  readonly el: HTMLElement; private key = h('b.pr-k'); private ring = h('span.pr-ring', { html: progressRing() }); private text = h('span.pr-t'); private thing: Interactable | null = null; private o: Spot = { x: 0, y: 0 }; private w = 0; private ht = 0; private said = '';
  constructor(private ui: Ui) { this.el = h('div.prompt', { role: 'status' }, h('span.pr-key', this.ring, this.key), this.text); this.refresh(); }
  refresh() { setText(this.key, keyFor(this.ui, 'interact')); this.said = ''; }
  slow(f: HudFrame) { this.thing = f.touch || !alive(f.me) ? null : nearestInteractable(f.s.state.interactables, f.me.x, f.me.z); }
  frame(f: HudFrame) {
    const ally = f.touch ? null : reviveTarget(f), i = this.thing, on = !!(ally || (i && i.state !== 2)) && f.s.state.run.phase !== 'victory' && f.s.state.run.phase !== 'failed'; setClass(this.el, 'on', on); if (!on) return;
    const x = ally ? lerpX(ally, f.s) : i!.x, z = ally ? lerpZ(ally, f.s) : i!.z, p = f.cam.at(x, ally ? 2.2 : 2.1, z), hold = ally || i!.hold > 0;
    const say = ally ? `${ally.name} aufrichten` : i!.prompt; setText(this.text, say); if (say !== this.said) { this.said = say; this.w = this.el.offsetWidth; this.ht = this.el.offsetHeight; } setClass(this.el, 'hold', !!hold); part(this.ring, ally ? ally.revive : i!.progress);
    const { o, w, ht } = this; o.x = p.x; o.y = p.y; f.space.fit(o, w, ht, 1e4); f.space.claim(o.x, o.y, w, ht);
    setStyle(this.el, 'transform', `translate3d(${o.x.toFixed(0)}px,${o.y.toFixed(0)}px,0) translate(-50%,-100%)`);
  }
}

/** Ring über einem gefallenen Helden: Restzeit und Fortschritt des Aufrichtens. */
export class DownMark implements HudPart {
  readonly el: HTMLElement; private ring = h('span.dm-ring', { html: progressRing() }); private sec = h('b.tnum');
  constructor() { this.el = h('div.downmark', this.ring, icon('heart'), this.sec); this.refresh(); }
  private size = 54;
  refresh() { this.size = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * 3.4; }
  frame(f: HudFrame) {
    const a = f.partner, p = a && a.downed && !a.dead ? f.cam.at(lerpX(a, f.s), 0.9, lerpZ(a, f.s)) : null; setStyle(this.el, 'display', p?.visible ? '' : 'none'); if (!a || !p?.visible) return;
    f.space.hold(p.x, p.y + this.size / 2, this.size, this.size); part(this.ring, a.revive > 0 ? a.revive : a.bleedout / BLEEDOUT); setClass(this.el, 'helped', a.revive > 0); setText(this.sec, String(Math.ceil(a.bleedout))); setStyle(this.el, 'transform', `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%)`);
  }
}

/** Zielfläche einer Fähigkeit auf dem Boden, solange gezielt wird. */
export class AimArea implements HudPart {
  readonly el = h('div.aim', { html: '<svg><path class="reach"/><path class="area"/></svg>' }); private reach: Element; private area: Element;
  constructor(private ui: Ui) { this.reach = this.el.querySelector('.reach')!; this.area = this.el.querySelector('.area')!; }
  private path(f: HudFrame, pts: number[]) { let d = ''; for (let i = 0; i < pts.length; i += 2) { const p = f.cam.at(pts[i]!, 0.04, pts[i + 1]!); d += `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.y.toFixed(0)}`; } return d + 'Z'; }
  frame(f: HudFrame) {
    const a = this.ui.input.aiming; setStyle(this.el, 'display', a ? '' : 'none'); if (!a) return;
    const d = Abilities.find(a.ability), x = lerpX(f.me, f.s), z = lerpZ(f.me, f.s), far = Math.hypot(a.x - x, a.z - z), dir = far > 0.05 ? Math.atan2(a.x - x, a.z - z) : f.me.facing, range = d?.range || 8, hit = d?.hits?.[0], reach = Math.min(far, range);
    const point = d?.aim === 'point' || hit?.origin === 'aim', self = d?.aim === 'self', ax = point ? x + Math.sin(dir) * reach : x, az = point ? z + Math.cos(dir) * reach : z;
    const s = shapeOutline(hit?.shape ?? (point ? { k: 'circle', r: 2.2 } : self ? { k: 'circle', r: Math.min(4, range) } : { k: 'rect', l: range, w: 1 }), ax, az, dir);
    setAttr(this.reach, 'd', self ? '' : this.path(f, shapeOutline({ k: 'circle', r: range }, x, z, 0, 40).outer)); setAttr(this.area, 'd', this.path(f, s.outer) + (s.inner ? this.path(f, s.inner) : '')); setClass(this.el, 'cancel', a.cancel); setStyle(this.el, 'color', a.cancel ? '' : ELEMENT_COLOR[d?.element ?? 'physical']);
  }
}
