import type { SystemState } from '../contracts/app';
import { costText } from '../meta/actions';
import { Regions } from '../sim/registry';
import type { Ui } from './core/ctx';
import { h, type Child } from './core/dom';
import { num } from './core/format';
import { btn } from './core/widgets';
import { icon } from './icons/icon';
import './system.css';

/** Sichtbare Sekunden ohne Bild, bis „Neu laden“ angeboten wird; meist kommt das Bild vorher von selbst zurück. */
export const LOST_PATIENCE = 5;
export type SystemWindow = 'conflict' | 'lost' | 'recovered';
/** Welches Fenster gerade Vorrang hat. Ohne Bild gibt es nur dann ein Fenster, wenn die Welt dafür stillsteht, sonst einen Hinweis am Rand. */
export const systemWindow = (s: SystemState, still: boolean): SystemWindow | null => (s.conflict ? 'conflict' : s.lost && still ? 'lost' : s.recovered ? 'recovered' : null);

/** Was aus einer unterbrochenen Expedition geborgen wurde, in fertigen Zeilen. */
export function recoveredText({ hero, summary: s }: NonNullable<SystemState['recovered']>): { title: string; intro: string; gains: string[]; lost: string } {
  const place = Regions.find(s.regionId)?.name ?? 'der Finsternis', names = s.itemsKept.slice(0, 3).map((i) => i.name), more = s.itemsKept.length - names.length, n = s.itemsKept.length, left = costText(s.lost);
  const gains = [s.xpGained ? `${num(s.xpGained)} Erfahrung${s.levelsGained ? `, ${s.levelsGained === 1 ? 'ein Aufstieg' : `${s.levelsGained} Aufstiege`}` : ''}` : '', costText(s.kept), n ? `${n === 1 ? 'Ein Fund' : `${n} Funde`}: ${names.join(', ')}${more > 0 ? ` und ${more} weitere` : ''}` : '',
    ...s.unlocked.filter((t) => !/^(Level \d|Ziel erreicht|Gepäck voll)/.test(t))].filter(Boolean);
  return {
    title: s.victory ? 'Dein Sieg ist verbucht' : 'Expedition unterbrochen',
    intro: s.victory ? `Die Seite wurde geschlossen, bevor ${hero} die Beute aus „${place}“ zählen konnte.` : `Die Seite wurde geschlossen, während ${hero} in „${place}“ unterwegs war. Der Lauf zählt wie aufgegeben.`,
    gains, lost: [left, s.itemsLost ? (s.itemsLost === 1 ? 'ein Fund' : `${s.itemsLost} Funde`) : ''].filter(Boolean).join(' und '),
  };
}

/** Was das Neuladen kostet. Ein Gast kehrt über seinen Platz beim Gastgeber zurück, alle anderen rechnen den Lauf ab. */
export function reloadText(inRun: boolean, who: 'solo' | 'host' | 'guest', code: string): string {
  if (who === 'guest') return code ? `Tritt nach dem Neuladen binnen einer Minute mit dem Code ${code} wieder bei${inRun ? ', sonst geht deine Beute verloren' : ''}.` : `Nach dem Neuladen braucht ihr eine neue Verbindung${inRun ? ', und deine Beute aus diesem Lauf geht verloren' : ''}.`;
  if (inRun) return `Beim Neuladen endet diese Expedition${who === 'host' ? ' für euch beide' : ''}. Sie zählt wie aufgegeben, deine Beute wird danach verrechnet.`;
  return who === 'host' ? 'Beim Neuladen endet eure Verbindung. Dein Fortschritt ist gesichert.' : 'Dein Fortschritt ist gesichert.';
}

/** Fenster und Zeichen für Störungen: liegen über allem anderen und bleiben, bis sie erledigt sind. */
export class SystemLayer {
  readonly el = h('div.layer.layer-system'); /** offenes Fenster */ window: SystemWindow | null = null;
  private host = h('div.layer.veil.ask-veil.sys-veil'); private note = h('div.sys-note', { role: 'status', hidden: true });
  private sign = h('button.sys-sign', { type: 'button', hidden: true }, icon('save'), h('span', 'Nicht gesichert'));
  private waited = 0; private late = false; private shown = '';
  /** `changed`: Ein Fenster ging auf oder zu. Der erste Abgleich (`sync`) ist Sache des Aufrufers. */
  constructor(private ui: Ui, private changed: () => void) {
    this.sign.addEventListener('click', () => { ui.click(); ui.open('settings', 'save'); });
    this.el.append(this.sign, this.note); for (const t of ['system', 'screen', 'session', 'lobby'] as const) ui.app.on(t, () => this.sync());
    ui.app.on('frame', ({ dt }) => { if (!ui.app.system.lost || this.late || document.hidden) return; this.waited += dt; if (this.waited >= LOST_PATIENCE) { this.late = true; this.sync(); } });
  }
  sync() {
    const { app } = this.ui, s = app.system, game = app.screen === 'game', still = game && app.alone, w = systemWindow(s, still); if (!s.lost) { this.waited = 0; this.late = false; }
    this.sign.hidden = !s.saveError; this.sign.title = s.saveError ?? ''; this.sign.setAttribute('aria-label', `Nicht gesichert. ${s.saveError ?? ''} Zum Export`); this.sign.classList.toggle('mark', game && app.session?.state.run.phase === 'active');
    const aside = s.lost && !still, key = `${w} ${aside} ${this.late} ${game}`; if (key === this.shown) return; this.shown = key;
    this.note.hidden = !aside; if (aside) this.note.replaceChildren(h('span', this.late ? `Das Bild bleibt aus. ${this.reloadText()}` : 'Bild wird wiederhergestellt …'), ...(this.late ? [btn(this.ui, 'Neu laden', () => void app.reload(), { tone: 'primary' })] : []));
    // Nur geöffnet im Baum: Die Tastensteuerung (focusnav) hält jede Rückfrage-Ebene für die oberste
    const was = this.window; this.window = w; if (w) { this.host.replaceChildren(this.build(w)); this.el.append(this.host); } else this.host.remove();
    if (w) this.host.querySelector<HTMLElement>('.btn.primary')?.focus({ preventScroll: true }); if (w !== was) this.changed();
  }
  /** Zurück-Taste: Nur was reine Mitteilung ist, lässt sich wegdrücken. true = behandelt */
  back(): boolean { if (!this.window) return false; if (this.window === 'recovered') this.ui.app.dismissRecovered(); return true; }

  private reloadText() { const { session, lobby, alone } = this.ui.app; return reloadText(session?.state.run.phase === 'active', session?.role === 'client' ? 'guest' : session && !alone ? 'host' : 'solo', lobby.code); }
  private box(title: string, body: Child, ...buttons: HTMLElement[]) { return h('div.ask', { role: 'alertdialog', 'aria-label': title }, h('h3', title), body, buttons.length ? h('div.row', buttons) : null); }
  private build(w: SystemWindow): HTMLElement {
    const { ui } = this, { app } = ui;
    if (w === 'conflict') return this.box('Anderswo weitergespielt', [h('p', 'In einem anderen Fenster liegt ein neuerer Spielstand. Hier wird nichts gespeichert, bis du wählst.'),
      h('dl.sys-choice', h('dt', 'Neu laden'), h('dd', 'Du setzt den neueren Stand fort. Was seither in diesem Fenster geschah, verfällt.'), h('dt', 'Hier weiterspielen'), h('dd', 'Dieser Stand gilt. Der andere bleibt in den Einstellungen unter „Frühere Spielstände“.'))],
      btn(ui, 'Hier weiterspielen', () => app.takeOver()), btn(ui, 'Neu laden', () => void app.reload(), { tone: 'primary' }));
    if (w === 'lost') return this.box('Bild wird wiederhergestellt …', h('p', this.late ? `Das dauert länger als üblich. ${this.reloadText()}` : 'Dein Gerät hat dem Spiel kurz das Bild entzogen. Die Welt steht still, bis es zurück ist.'), ...(this.late ? [btn(ui, 'Neu laden', () => void app.reload(), { tone: 'primary' })] : []));
    const t = recoveredText(app.system.recovered!);
    return this.box(t.title, [h('p', t.intro), t.gains.length ? h('ul.sys-gains', { 'aria-label': 'Geborgen' }, t.gains.map((g) => h('li', g))) : null, t.lost ? h('p.small', `Zurückgeblieben: ${t.lost}.`) : null], btn(ui, 'Weiter', () => app.dismissRecovered(), { tone: 'primary' }));
  }
}
