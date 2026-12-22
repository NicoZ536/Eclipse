/** Leiser Hinweis, solange die Verbindung zu Mitspielern unterbrochen ist. */
import type { Ui } from '../core/ctx';
import { h, setClass, setText } from '../core/dom';
import { icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { linkNote } from './logic';

export class LinkBar implements HudPart {
  readonly el: HTMLElement; private text = h('span');
  constructor(private ui: Ui) { this.el = h('div.linkbar', { role: 'status' }, icon('duo'), this.text); }
  slow(f: HudFrame) { const note = linkNote(f.s.role, this.ui.app.lobby, f.party.length === 1 && f.party[0]!.human ? f.party[0]!.actor.name : ''); setClass(this.el, 'on', !!note); if (note) setText(this.text, note); }
}
