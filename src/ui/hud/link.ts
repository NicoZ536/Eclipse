/** Verbindung: leiser Hinweis, solange sie gestört ist, und einmal die Laufzeit zum Server. */
import type { AppApi } from '../../contracts/app';
import type { Ui } from '../core/ctx';
import { h, setFlag, setText } from '../core/dom';
import { absence, mates } from '../core/party';
import { loadRing } from '../core/ring';
import { icon } from '../icons/icon';
import { leaderKey, leaderNote } from '../screens/lobby/seats';
import type { HudFrame, HudPart } from './frame';
import { linkNote } from './logic';

const followed = new WeakSet<AppApi>();
/** Hört ab der ersten Welt dauerhaft auf den Raum, auch in Lobby und Abrechnung: seit wann wer fehlt und wer führt. Den Wechsel der Leitung meldet die Lobby selbst. */
export function followRoom(ui: Ui) {
  const { app } = ui; if (followed.has(app)) return; followed.add(app); let leader = leaderKey(app.lobby);
  const look = () => { const l = app.lobby, turn = leaderNote(leader, l); absence.watch(l, performance.now() / 1000); leader = leaderKey(l) ?? (l.role ? leader : null); if (turn && app.screen !== 'lobby') ui.toast(turn); }; look(); app.on('lobby', look);
}

/** Ab hier spürt man die Verzögerung (ms) */ const SLOW_PING = 160;
export class LinkBar implements HudPart {
  readonly el: HTMLElement; private text = h('span'); private crew = icon('duo'); private ring = loadRing(); /** Die Leiste steht im Bild */ on = false;
  constructor(private ui: Ui) { this.el = h('div.linkbar', { role: 'status' }, this.ring, this.crew, this.text); this.ring.hidden = true; }
  slow(f: HudFrame) {
    const l = this.ui.app.lobby, now = performance.now() / 1000, gone = mates(l).filter((p) => !p.connected), hub = f.s.state.run.phase === 'hub';
    // Unterwegs steht jeder Getrennte samt Restzeit schon in der Gruppe links oben: Die Leiste schweigt, solange die eigene Verbindung steht
    const listed = !hub && l.status !== 'reconnecting' && l.status !== 'failed' && l.status !== 'offline' && gone.every((p) => f.party.some((m) => m.human && m.actor.defId === p.classId) || f.away.some((a) => a.classId === p.classId));
    const left = gone.length ? Math.max(...gone.map((p) => absence.left(l, p.classId, now))) : 0, note = listed && gone.length ? null : linkNote(f.s.role, l, f.party.length === 1 && f.party[0]!.human ? f.party[0]!.actor.name : '', left);
    this.on = !!note; setFlag(this.el, 'on', this.on); if (!note) return; setText(this.text, note);
    const seeks = f.s.role === 'client' && ['reconnecting', 'connecting', 'opening'].includes(l.status); if (this.ring.hidden === seeks) { this.ring.hidden = !seeks; this.crew.toggleAttribute('hidden', seeks); } // hier wartet die eigene Leitung, nicht ein Mitspieler
  }
}
/** Laufzeit der Verbindung: eine Zahl für alle, denn jeder spricht nur mit dem Server. */
export class PingMark implements HudPart {
  readonly el: HTMLElement; private text = h('span.tnum');
  constructor(private ui: Ui) { this.el = h('div.hud-ping', { title: 'Antwortzeit des Servers' }, icon('signal'), this.text); }
  slow(f: HudFrame) {
    const l = this.ui.app.lobby, on = f.s.role !== 'solo' && l.status === 'connected' && l.ping > 0; setFlag(this.el, 'on', on); if (!on) return;
    setText(this.text, `${Math.round(l.ping)}\u00a0ms`); setFlag(this.el, 'slow', l.ping > SLOW_PING);
  }
}
