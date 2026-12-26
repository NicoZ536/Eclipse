/** Nach dem eigenen Tod, solange andere weiterkämpfen: ruhige Tafel, wen man sieht und wer noch steht. Wechseln gibt es nur, wenn die Kamera es kann. */
import type { Actor } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setAttr, setFlag, setHtml, setStyle, setText, setVar } from '../core/dom';
import { memberOf, watchedActor, type Member } from '../core/party';
import { iconSvg } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { fightLine } from './logic';

/** Reihum weiter unter denen, die man sehen kann. */
export function nextWatched(party: readonly Member[], now: number, dir = 1): Member | null {
  const list = party.filter((m) => m.human && !m.actor.dead); if (list.length < 2) return null; const i = list.findIndex((m) => m.actor.id === now); return list[(i + dir + list.length) % list.length]!;
}
export class Watch implements HudPart {
  readonly el: HTMLElement; private face = h('i.icon'); private name = h('b'); private rest = h('p.wt-rest'); private next: HTMLElement; private nextName = h('span'); private key = h('kbd', 'Tab');
  private pick: number | null = null; private f: HudFrame | null = null; private on = false;
  constructor(private ui: Ui) {
    this.next = h('button.wt-next', { type: 'button', onclick: () => { ui.click(); this.turn(1); } }, this.key, this.nextName);
    this.el = h('div.wt', h('span.wt-em', this.face), h('div.wt-text', { role: 'status' }, h('h2', 'Gefallen'), h('p.wt-who', 'Du begleitest ', this.name), this.rest, h('p.wt-rest', 'Am nächsten Siegel, nach dem Boss oder am Feuer stehst du wieder auf.')), this.next);
    addEventListener('keydown', this.down, true);
  }
  /** Wessen Sicht gilt; meldet der Darstellung, wenn die eigene Wahl endet. */
  eye(actors: readonly Actor[], me: Actor): Actor {
    if (this.pick !== null && (!me.dead || !actors.some((a) => a.id === this.pick && !a.dead))) this.choose(null); return watchedActor(actors, me.id, this.pick) ?? me;
  }
  private choose(id: number | null) { this.pick = id; this.ui.render.watch?.(id); }
  private turn(dir: number) { const f = this.f, to = f && this.can(f) ? nextWatched(f.party, f.eye.id, dir) : null; if (to) this.choose(to.actor.id); }
  private can(f: HudFrame) { return this.on && !!this.ui.render.watch && !!nextWatched(f.party, f.eye.id); }
  /** Tab öffnet sonst das Inventar. Nur hier, wo die Tafel den Wechsel anbietet, gehört die Taste dem Zuschauen. */
  private down = (e: KeyboardEvent) => {
    const f = this.f; if (e.code !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey || !f || f.busy || !this.can(f) || this.ui.root.classList.contains('busy')) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.turn(e.shiftKey ? -1 : 1);
  };
  frame(f: HudFrame) {
    this.f = f; const phase = f.s.state.run.phase, m = f.eye === f.me ? undefined : memberOf(f.party, f.eye.id); this.on = !!m && f.me.dead && phase === 'active'; setFlag(this.el, 'on', this.on); if (!m || !this.on) return;
    setHtml(this.face, iconSvg(m.glyph)); setVar(this.el, '--c', m.color); setText(this.name, m.name); const line = fightLine(f.party, f.eye.id); setText(this.rest, line); setStyle(this.rest, 'display', line ? '' : 'none');
    const to = this.can(f) ? nextWatched(f.party, f.eye.id) : null; setStyle(this.next, 'display', to ? '' : 'none'); if (to) { setText(this.nextName, `Zu ${to.name}`); setAttr(this.next, 'aria-label', `${to.name} zusehen`); setStyle(this.key, 'display', this.ui.input.device === 'mouse' || this.ui.input.device === undefined ? '' : 'none'); }
  }
  /** Die Tafel bietet einen Wechsel an: Tab gehört gerade ihr */ get turning() { return !!this.f && this.can(this.f); }
  dispose() { removeEventListener('keydown', this.down, true); if (this.pick !== null) this.choose(null); }
}
