/** Verbindung: leiser Hinweis, solange sie in der gemeinsamen Mission gestört ist, und einmal die Laufzeit zum Server. */
import type { Ui } from '../core/ctx';
import { h, setFlag, setText } from '../core/dom';
import { absence, mates } from '../core/party';
import { loadRing } from '../core/ring';
import { icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { linkNote } from './logic';

/** Ab hier spürt man die Verzögerung (ms) */ const SLOW_PING = 160;
export class LinkBar implements HudPart {
  readonly el: HTMLElement; private text = h('span'); private crew = icon('duo'); private ring = loadRing(); /** Die Leiste steht im Bild */ on = false;
  constructor(private ui: Ui) { this.el = h('div.linkbar', { role: 'status' }, this.ring, this.crew, this.text); this.ring.hidden = true; }
  slow(f: HudFrame) {
    const s = this.ui.app.social, now = performance.now() / 1000;
    // Jeder Getrennte steht samt Restzeit schon in der Gruppe links oben: Hier nennt die Leiste nur, wen die Gruppe dort nicht kennt
    const shown = f.party.filter((m) => m.human && !m.connected).length + f.away.filter((p) => !p.online).length, gone = mates(s.party).filter((p) => !p.online), miss = gone.length > shown ? gone : [];
    const note = linkNote(f.s.role, s.status, miss.map((p) => p.name), miss.length ? Math.max(...miss.map((p) => absence.left(p.id, now))) : 0); this.on = !!note; setFlag(this.el, 'on', this.on); if (!note) return; setText(this.text, note);
    const seeks = s.status === 'offline' || s.status === 'connecting'; if (this.ring.hidden === seeks) { this.ring.hidden = !seeks; this.crew.toggleAttribute('hidden', seeks); } // hier wartet die eigene Leitung, nicht ein Mitspieler
  }
}
/** Laufzeit der Verbindung: eine Zahl für alle, denn jeder spricht nur mit dem Server. */
export class PingMark implements HudPart {
  readonly el: HTMLElement; private text = h('span.tnum');
  constructor(private ui: Ui) { this.el = h('div.hud-ping', { title: 'Antwortzeit des Servers' }, icon('signal'), this.text); }
  slow(f: HudFrame) {
    const s = this.ui.app.social, on = f.s.role === 'client' && s.status === 'online' && s.ping > 0; setFlag(this.el, 'on', on); if (!on) return; setText(this.text, `${Math.round(s.ping)}\u00a0ms`); setFlag(this.el, 'slow', s.ping > SLOW_PING);
  }
}
