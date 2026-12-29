/** Siegel, die Helden besetzen müssen: Ring am Ort in der Welt und Kurzfassung unter der Bossleiste. */
import type { Zone } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setFlag, setPlace, setStyle, setText } from '../core/dom';
import { iconSvg } from '../icons/icon';
import { part } from './chips';
import type { HudFrame, HudPart } from './frame';
import { TILT } from './logic';
import { progressRing } from './svg';

interface Mark { el: HTMLElement; ring: HTMLElement; text: HTMLElement }
const held = (f: HudFrame, z: Zone) => { const r = z.shape.k === 'circle' ? z.shape.r + 0.2 : 2; for (const a of f.s.state.actors) if (a.team === 'heroes' && !a.dead && !a.downed && a.kind !== 'summon' && Math.hypot(a.x - z.x, a.z - z.z) <= r) return true; return false; };
const full = (z: Zone) => (z.progress ?? 0) >= 1;
export class SealMarks implements HudPart {
  readonly el = h('div.seals'); private marks: Mark[] = [];
  constructor(private ui: Ui) {}
  private mark(i: number): Mark { let m = this.marks[i]; if (m) return m; const ring = h('span.sl-ring', { html: progressRing() }), text = h('b.sl-t'); m = this.marks[i] = { ring, text, el: h('div.sl', ring, text) }; this.el.append(m.el); return m; }
  frame(f: HudFrame) {
    const { render } = this.ui, n = f.seals.length;
    for (let i = 0; i < n; i++) {
      const z = f.seals[i]!, m = this.mark(i), c = f.cam.at(z.x, 0.05, z.z), R = z.shape.k === 'circle' ? z.shape.r : 1.9, e = f.cam.at(z.x - Math.cos(render.yaw) * R, 0.05, z.z + Math.sin(render.yaw) * R), r = Math.max(18, Math.hypot(e.x - c.x, e.y - c.y));
      setStyle(m.el, 'display', c.visible ? '' : 'none'); if (!c.visible) continue; part(m.ring, z.progress ?? 0); setFlag(m.el, 'full', full(z)); setFlag(m.el, 'held', held(f, z));
      setPlace(m.el, c.x, c.y); setStyle(m.ring, 'transform', `scale(${(r / 22).toFixed(3)},${((r / 22) * TILT).toFixed(3)})`); const low = r * TILT + 5; setStyle(m.text, 'opacity', c.x < 40 || c.x > f.cam.wide - 40 || f.space.blocked(c.x, c.y + low + 18, 64, 18) ? '0' : ''); /* angeschnitten oder unter Bossleiste und Tasten liest es niemand; der Pfeil am Rand zeigt hin */ setStyle(m.text, 'transform', `translate(-50%,${low.toFixed(0)}px)`); setText(m.text, full(z) ? 'Hält' : held(f, z) ? `${Math.round((z.progress ?? 0) * 100)} %` : 'Besetzen');
    }
    for (let i = n; i < this.marks.length; i++) setStyle(this.marks[i]!.el, 'display', 'none');
  }
}
/** Zeile unter der Bossleiste: je Siegel ein Ring, dazu die verbleibende Zeit. */
export class SealRow {
  readonly el: HTMLElement; private pips: HTMLElement[] = []; private box = h('span.sr-pips'); private left = h('b.tnum');
  constructor() { this.el = h('div.sealrow', h('span', 'Haltet die Siegel'), this.box, this.left); }
  update(f: HudFrame) {
    const n = f.seals.length; setStyle(this.el, 'display', n ? '' : 'none'); if (!n) return;
    while (this.pips.length < n) { const p = h('i.sr-pip', { html: progressRing() + iconSvg('lock') }); this.pips.push(p); this.box.append(p); }
    this.pips.forEach((p, i) => { const z = f.seals[i]; setStyle(p, 'display', z ? '' : 'none'); if (!z) return; part(p, z.progress ?? 0); setFlag(p, 'full', full(z)); setFlag(p, 'held', held(f, z)); });
    const z = f.seals[0]!, t = z.arm + z.life - z.t; setText(this.left, t < 90 ? `${Math.max(0, Math.ceil(t))} s` : '');
  }
}
