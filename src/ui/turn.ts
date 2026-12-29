/** Das Telefon liegt hochkant: Das Spiel gibt es dort nur quer. Diese Ebene deckt alles zu und bittet ums Drehen; die Welt, der Film und die Steuerung warten so lange (UI.ts, app/film.ts). */
import { h } from './core/dom';
import './styles/turn.css';

export const mustTurn = (o: { phone: boolean; portrait: boolean }): boolean => o.phone && o.portrait;
/** Ein Telefon dreht man; ein schmales Fenster am Rechner oder Tablet zieht man breiter. */
const handheld = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500;

/** Beide Systeme sperren die Drehung an anderer Stelle */
export const lockHelp = (agent: string): string => (/android/i.test(agent) ? 'Dreht sich das Bild nicht? Dann ist die automatische Drehung aus. Du schaltest sie in den Schnelleinstellungen ein.' : 'Dreht sich das Bild nicht? Dann ist die Ausrichtungssperre an. Du schaltest sie im Kontrollzentrum aus.');

/** Telefon, das sich ins Querformat dreht, mit Pfeil */
const PHONE = `<svg viewBox="0 0 120 120" aria-hidden="true"><path class="turn-arc" d="M14 58A46 46 0 0 1 56 14m0 0-9-7m9 7-8 9"/><g class="turn-phone"><rect x="42" y="28" width="36" height="66" rx="6"/><path d="M55 34h10"/><circle cx="60" cy="61" r="7"/></g></svg>`;

export class TurnSign {
  on = false;
  private words = h('div');
  readonly el = h('div.layer.layer-turn', { role: 'alert', hidden: true }, h('div.turn-box', h('i', { html: PHONE }), this.words));
  private text(): HTMLElement[] {
    if (!handheld()) return [h('h2', 'Das Fenster ist zu schmal'), h('p', 'Zieh es breiter, dann geht es weiter.')];
    return [h('h2', 'Dreh dein Smartphone quer'), h('p', 'Eclipse spielst du im Querformat. Sobald es quer liegt, geht es weiter.'),
      h('p.turn-lock', lockHelp(navigator.userAgent))];
  }
  /** true, wenn sich etwas geändert hat */
  show(on: boolean, root: HTMLElement): boolean {
    if (on === this.on) return false;
    this.on = on; if (on) this.words.replaceChildren(...this.text()); this.el.hidden = !on; root.classList.toggle('turning', on); return true;
  }
}
