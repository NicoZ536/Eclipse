/** Leiser Hinweis, solange die Verbindung zum Mitspieler unterbrochen ist. */
import type { Ui } from '../core/ctx';
import { h, setClass, setText } from '../core/dom';
import { icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { linkNote } from './logic';

export class LinkBar implements HudPart {
  readonly el: HTMLElement; private text = h('span');
  constructor(private ui: Ui) { this.el = h('div.linkbar', { role: 'status' }, icon('duo'), this.text); }
  slow(f: HudFrame) { const note = linkNote(f.s.role, this.ui.app.lobby); setClass(this.el, 'on', !!note); if (note) setText(this.text, note); }
}
