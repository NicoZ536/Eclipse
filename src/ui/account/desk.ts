/**
 * Blätter rund ums Konto: anmelden, Code aufbewahren, Stände wählen. Sie liegen in einer eigenen Ebene über Fenstern und Dialogen,
 * überstehen Bildschirmwechsel und bestimmen selbst, ob sie sich schließen lassen.
 */
import { viewH } from '../../input/viewport';
import type { AppApi } from '../../contracts/app';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { iconBtn } from '../core/widgets';
import { initialFocus, markFocus, restoreFocus, type FocusMark } from '../core/focusnav';
import { icon } from '../icons/icon';
import { choiceKey, shownSync, SYNC_SIGN } from './logic';
import { toTop } from './focus';
import { reveal, type Memory } from './form';
import { signInSheet, type SignInOpts } from './signin';
import { choiceSheet } from './choice';
import { guardLobby } from './access';

export interface Sheet {
  el: HTMLElement;
  /** Darf „Zurück“ (Escape, Kreis-Taste, Schließen) das Blatt jetzt schließen? Ein eigener Schritt zurück liefert ebenfalls false. */ back(): boolean;
  /** Darf Tippen daneben das ganze Blatt schließen? */ outside?(): boolean;
  /** erscheint ungerufen: nimmt im ersten Augenblick keine Antwort an */ sudden?: boolean;
  /** nach geändertem Kontozustand */ sync?(): void; dispose?(): void;
}
/** Darunter liegt neben der Bildschirmtastatur nur noch Platz für Feld und Knopf. */
const TIGHT = 270;
/** Hochkant über der Tastatur eines kleinen Telefons: Reiter und Erklärung treten zurück, damit der Knopf zu sehen bleibt. */
const LOW = 350;
/** So lange gilt ein Tippen noch dem, was vorher an der Stelle lag. */
const CALM_MS = 400;

const DESKS = new WeakMap<AppApi, Desk>();
export const desk = (ui: Ui): Desk => DESKS.get(ui.app)!;

export class Desk {
  readonly layer = h('div.layer.layer-account'); private sheet: Sheet | null = null; private veil: HTMLElement | null = null; private under: FocusMark | null = null;
  private ended: (() => void) | null = null; /** beiseitegelegte Entscheidung */ private aside = ''; private deciding: ((v: boolean) => void)[] | null = null;
  /** ab wann Antworten zählen */ private ready = 0; private turn = 0; private memories = new Map<string, Memory>();
  constructor(private ui: Ui, /** Eingabe und Ebenen darunter neu regeln */ private changed: () => void) {
    DESKS.set(ui.app, this); const fit = () => this.fit(); visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', fit); addEventListener('resize', fit);
    this.layer.addEventListener('focusin', (e) => { const f = (e.target as HTMLElement).closest<HTMLElement>('.acc-field'); if (f) requestAnimationFrame(() => { if (f.isConnected) reveal(f); }); });
    this.layer.addEventListener('click', (e) => { if (e.timeStamp >= this.ready) return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
    // Eine neue Fassung der Seite darf nicht geladen werden, solange ein Blatt offen ist: Der Wiederherstellungscode wäre verloren.
    const app = ui.app, was = app.uiBusy?.bind(app); app.uiBusy = () => this.open || !!was?.();
    ui.app.on('screen', () => { if (this.deciding && ui.app.screen === 'game') this.close(); this.sync(); }); guardLobby(ui); this.sync();
  }
  get open() { return !!this.sheet; }
  /** Was Formulare überdauert: Wartezeiten und eine laufende Anmeldung. */
  memory(key: string): Memory { let m = this.memories.get(key); if (!m) this.memories.set(key, (m = { until: 0, text: '', flight: null, user: '' })); return m; }
  /** Das Blatt ruht kurz, gerechnet ab dem ersten Bild, das den neuen Inhalt zeigt. */
  calm() { const mine = ++this.turn; this.ready = Infinity; requestAnimationFrame(() => { if (mine === this.turn) this.ready = performance.now() + CALM_MS; }); }

  /** Zeigt ein Blatt; ein offenes wird ersetzt. `ended` läuft genau einmal, wenn dieses Blatt verschwindet. */
  show(sheet: Sheet, ended?: () => void) {
    const first = !this.sheet, prev = this.ended; if (first) { this.under = markFocus(this.ui.root); this.ui.audio.ui('open'); }
    this.sheet?.dispose?.(); this.sheet = sheet; this.ended = ended ?? null;
    this.veil = h('div.layer.veil.dialog-veil.acc-veil', { onclick: (e: MouseEvent) => { if (e.target === this.veil && !this.ui.phone && this.sheet?.outside?.()) this.close(); } }, sheet.el);
    this.layer.replaceChildren(this.veil); if (sheet.sudden) this.calm(); else { this.turn++; this.ready = 0; } this.fit(); this.changed(); prev?.();
    // Mit dem Finger geht der Fokus auf die Überschrift: Der Bildschirmleser nennt das Blatt, die Tastatur bleibt zu.
    requestAnimationFrame(() => { if (this.sheet === sheet && !sheet.el.contains(document.activeElement)) (this.ui.input.device === 'touch' ? sheet.el.querySelector<HTMLElement>('.window-title h2') : initialFocus(sheet.el))?.focus({ preventScroll: true }); });
  }
  close() {
    if (!this.sheet) return; const done = this.ended; this.sheet.dispose?.(); this.sheet = null; this.ended = null; this.veil = null; this.layer.replaceChildren(); this.ui.audio.ui('close'); this.changed();
    scrollTo(0, 0); // das iPhone lässt die Seite nach der Tastatur sonst verschoben stehen
    done?.(); if (this.sheet) return; const touch = this.ui.input.device === 'touch', { under } = this; if (!(touch && (!under || under.el instanceof HTMLInputElement)) && !restoreFocus(this.ui.root, under) && !touch) toTop(this.ui); this.sync();
  }
  back() { if (performance.now() >= this.ready && this.sheet?.back()) this.close(); }
  /** Kontozustand hat sich geändert: Zeichen im Spiel setzen, offene Entscheidung zeigen. */
  sync() {
    const { app, root } = this.ui, s = app.account.state, call = s.status === 'active' && SYNC_SIGN[shownSync(s)].tone === 'call'; if (call) root.dataset.sync = 'call'; else delete root.dataset.sync;
    if (!s.choice) this.aside = ''; this.sheet?.sync?.();
    if (s.choice && !this.sheet && app.screen !== 'game' && app.screen !== 'loading' && choiceKey(s.choice) !== this.aside) void this.decide();
  }

  // ---- Abläufe
  /** Anmelden oder registrieren; true, sobald ein Konto offen ist und ein neuer Code bestätigt wurde. */
  signIn(o: SignInOpts = {}): Promise<boolean> { return new Promise((res) => { const active = () => this.ui.app.account.state.status === 'active'; this.show(signInSheet(this.ui, this, o, () => res(active())), () => { if (!this.sheet) res(active()); }); }); }
  /** Entscheidung zwischen zwei Ständen; true, wenn danach keine mehr offen ist. */
  decide(): Promise<boolean> {
    const c = this.ui.app.account.state.choice; if (!c) return Promise.resolve(true);
    return new Promise((res) => {
      if (this.deciding) return void this.deciding.push(res); this.deciding = [res]; const sheet = choiceSheet(this.ui, this, c);
      // Beiseite liegt, was zuletzt zu sehen war. Kam inzwischen etwas anderes, öffnet `sync` es von selbst.
      this.show(sheet, () => { const list = this.deciding ?? [], left = this.ui.app.account.state.choice; this.deciding = null; this.aside = left ? choiceKey(sheet.shown()) : ''; for (const f of list) f(!left); });
    });
  }

  /** Das Blatt füllt, was die Bildschirmtastatur übrig lässt. Das iPhone verkleinert dabei nur den sichtbaren Ausschnitt, nicht die Seite. */
  private fit() {
    const v = this.veil; if (!v) return; const vv = visualViewport, seen = Math.round(vv?.height ?? innerHeight), ht = innerHeight - seen > 1 ? seen : viewH(), top = Math.round(vv?.offsetTop ?? 0), key = `${ht}|${top}`; if (v.dataset.fit === key) return; v.dataset.fit = key;
    const typing = innerHeight - ht > 90; v.style.height = `${ht}px`; v.style.top = `${top}px`; v.style.bottom = 'auto'; v.classList.toggle('tight', ht < TIGHT); v.classList.toggle('typing', typing || ht < TIGHT); v.classList.toggle('low', typing && ht < LOW);
    const a = document.activeElement; if (a instanceof HTMLElement && v.contains(a)) requestAnimationFrame(() => { const f = a.closest<HTMLElement>('.acc-field'); if (f?.isConnected) reveal(f); });
  }
}

export interface PlateOpts { title: string; glyph: string; cls?: string; tabs?: Child; close?: () => void; back?: () => void; alert?: boolean; /** ids der Texte, die beim Öffnen vorgelesen werden */ about?: string }
const named = (b: HTMLButtonElement, fk: string) => { b.dataset.fk = fk; return b; };
export const plateHead = (ui: Ui, o: PlateOpts) => h('header.window-head', o.back ? named(iconBtn(ui, 'back', 'Zurück', o.back), 'acc-back') : null, h('div.window-title', o.back ? null : icon(o.glyph), h('h2', { tabindex: '-1', 'data-fk': 'acc-title' }, o.title)), o.tabs ?? h('div.grow'), o.close ? h('div.window-tools', named(iconBtn(ui, 'close', 'Schließen', o.close), 'acc-close')) : null);
/** Rahmen eines Blatts. Ohne `close` gibt es keinen Schließen-Knopf. */
export const plate = (ui: Ui, o: PlateOpts, body: Child): HTMLElement =>
  h('section.window.acc-sheet', { class: o.cls, role: o.alert ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-label': o.title, 'aria-describedby': o.about }, plateHead(ui, o), h('div.window-body', body));
