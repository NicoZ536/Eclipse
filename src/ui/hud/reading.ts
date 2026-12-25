/** Beim Lesen des Holzschilds: eine unsichtbare Fläche über dem ganzen Bild. Tippen oder Klicken führt zurück, Vorleseprogramme bekommen den Text. */
import { KEEPSAKE_TEXT } from '../../data/keepsake';
import type { Ui } from '../core/ctx';
import { h, setFlag, setText } from '../core/dom';
import { keyFor } from './frame';

export class Reading {
  private word = h('span'); private el = h('button.reading', { type: 'button', 'aria-label': `${KEEPSAKE_TEXT}. Zurück`, onclick: () => this.ui.input.useOnce?.() }, this.word); private on = false;
  constructor(private ui: Ui) { ui.root.append(this.el); }
  show(on: boolean) { if (on === this.on) return; this.on = on; if (on) setText(this.word, this.ui.root.classList.contains('touch') ? 'Zurück' : `Zurück (${keyFor(this.ui, 'interact')})`); setFlag(this.el, 'on', on); }
  dispose() { this.el.remove(); }
}
