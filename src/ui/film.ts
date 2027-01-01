/** Oberfläche des Films: Balken, Untertitel, Blenden, Überspringen durch Halten (Finger, Maus, Taste, Gamepad) oder über den Knopf für Vorleseprogramme. */
import './film.css';
import type { Deck } from '../film/deck';
import { barsAt, barsFor } from '../film/frame';
import { captionAt, veilAt } from '../film/script';
import { SkipHold } from '../film/skip';
import type { FilmVotes } from '../app/filmCrew';
import { tipFor, waitFor } from './filmwords';
import { viewH } from '../input/viewport';
import { loadLine } from './core/ring';
import { hideTip } from './core/tip';
import './styles/loading.css';

const ALONE = waitFor([]);

export interface FilmScreenOpts { /** Untertitel zeigen? Wird laufend gefragt, weil der Ton mitten im Film verstummen kann */ subtitles(): boolean; /** Der Ring ist voll. false = zählt nur als Stimme, der Film läuft weiter */ onSkip(): boolean; /** Wer von mehreren Zuschauern überspringen will; null = allein */ votes?(): FilmVotes | null; /** Auf wen der Anfang noch wartet */ waits?(): readonly string[] }
export interface FilmScreen { open(o: FilmScreenOpts): void; frame(k: Deck, dt: number): void; /** letztes Filmbild über die Spielwelt legen; es vergeht, sobald sie zeichnet */ melt(picture: HTMLCanvasElement): void; /** `fade`: über so viele Sekunden ausblenden */ close(fade?: number): void; /** Überspringen: in `out` s dunkel, so bleiben, bis `until` erfüllt ist, dann in `back` s hell */ leave(out: number, back: number, until: Promise<unknown>): void }
const el = (tag: string, cls: string, parent?: HTMLElement) => { const e = document.createElement(tag); e.className = cls; parent?.append(e); return e; };
/** Wartezeichen: Es steht sofort im Dokument und erscheint erst nach kurzer Zeit. Beides führt das Stylesheet, damit es auch kommt und läuft, während der Vorbau die Seite blockiert. */
const waitSign = (box: HTMLElement) => { const p = el('p', 'film-wait', box); p.setAttribute('role', 'status'); p.append(loadLine(ALONE)); return p; };
const VEIL = { black: '#000', white: '#fff', gold: '#ffe2a6' };

export function createFilmScreen(root: HTMLElement): FilmScreen {
  let box: HTMLElement | null = null, veils: HTMLElement[] = [], bars: HTMLElement[] = [], text!: HTMLElement, tip!: HTMLElement, tipA!: HTMLElement, tipB!: HTMLElement, note!: HTMLElement, leap!: HTMLButtonElement, told = '', ring!: SVGCircleElement, said = '', opts: FilmScreenOpts | null = null, off: AbortController | null = null, pad = false, size = '', moved = '', done = false; const skip = new SkipHold(); /** steht, bis der Film läuft */ let wait: HTMLElement | null = null;
  const touch = () => matchMedia('(pointer: coarse)').matches;
  function open(o: FilmScreenOpts) { hideTip();
    close(); opts = o; done = false; skip.clear(); skip.hint = 0; said = ''; told = ''; size = ''; moved = ''; box = el('div', 'film'); box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Film'); veils = [el('div', 'film-veil', box), el('div', 'film-veil', box), el('div', 'film-veil', box)]; veils[0]!.style.opacity = '1'; veils[0]!.style.background = '#000'; bars = [el('div', 'film-bar top', box), el('div', 'film-bar low', box)];
    text = el('p', 'film-text', box); text.setAttribute('aria-live', 'polite'); text.hidden = !o.subtitles();
    tip = el('div', 'film-tip', box); tip.setAttribute('aria-hidden', 'true'); tip.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="run" cx="18" cy="18" r="15" pathLength="1"/></svg><span><b></b><small></small></span>'; ring = tip.querySelector('.run')!; tipA = tip.querySelector('b')!; tipB = tip.querySelector('small')!; note = el('p', 'film-said', box); note.setAttribute('role', 'status');
    const b = (leap = el('button', 'film-skip', box) as HTMLButtonElement); b.type = 'button'; words(null); b.addEventListener('click', () => end());
    off = new AbortController(); const on = { signal: off.signal, capture: true }, key = (e: KeyboardEvent) => ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || (e.target === b && (e.key === 'Enter' || e.key === ' ')) || /^F\d+$/.test(e.key);
    addEventListener('pointerdown', (e) => { if (e.target !== b) skip.press('p' + e.pointerId); }, on); for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, (e) => skip.release('p' + e.pointerId), on);
    addEventListener('keydown', (e) => { if (key(e)) return; e.preventDefault(); if (!e.repeat) skip.press(e.code); }, on); addEventListener('keyup', (e) => skip.release(e.code), on); addEventListener('blur', () => skip.clear(), on); addEventListener('contextmenu', (e) => e.preventDefault(), on);
    // Der Film ist fort, bevor der Finger abhebt: Der nachgereichte Mausklick träfe sonst die Welt, und das Spiel hielte das Telefon für einen PC.
    box.addEventListener('touchstart', (e) => { if (e.target !== b && e.cancelable) e.preventDefault(); }, { passive: false });
    wait = waitSign(box); root.append(box); tip.classList.toggle('touch', touch());
  }
  function end() { if (done) return; if (opts?.onSkip() === false) skip.spend(); else done = true; }
  /** Beschriftung nach dem Stand der Runde */
  function words(v: FilmVotes | null) { const w = tipFor(v), key = w.tip + w.more; if (key === told) return; told = key; tipA.textContent = w.tip; tipB.textContent = w.more; tipB.hidden = !w.more; leap.textContent = w.button; note.textContent = v?.yes ? w.tip : ''; tip.classList.toggle('mine', !!v?.mine); }
  function frame(k: Deck, dt: number) {
    if (!box) return; const w = box.clientWidth || innerWidth, h = box.clientHeight || viewH(), s = k.script, t = k.clock.t, b = barsFor(w / h), open = k.rolling ? barsAt(t, s.handover, s.bars) : 1, sz = `${w}x${h}`;
    if (sz !== size) { size = sz; bars[0]!.style.height = `${Math.round(b.top * h)}px`; bars[1]!.style.height = `${Math.round(b.bottom * h)}px`; box.classList.toggle('tall', w < h); box.style.setProperty('--low', `${(b.bottom * h).toFixed(0)}px`); }
    const slide = open >= 1 ? 'none' : `translateY(${((1 - open) * 101).toFixed(2)}%)`; if (slide !== moved) { moved = slide; bars[0]!.style.transform = slide.replace('(', '(-'); bars[1]!.style.transform = slide; }
    veils.forEach((e, i) => { const v = s.veils[i], a = !k.rolling ? (i ? 0 : 1) : v ? veilAt(v, t) : 0; e.style.opacity = a.toFixed(3); if (v) e.style.background = VEIL[v.color]; });
    if (k.rolling && wait) { wait.remove(); wait = null; } if (wait) { const line = waitFor(opts?.waits?.() ?? []), t = wait.querySelector('.load-line>span:last-child') ?? wait; if (t.textContent !== line) { t.textContent = line; wait.classList.toggle('crew', line !== ALONE); } }
    const show = !!opts?.subtitles(); if (text.hidden === show) text.hidden = !show; const line = k.rolling ? captionAt(s, t) : ''; if (line !== said) { said = line; text.textContent = line; text.classList.toggle('on', !!line); }
    const down = [...(navigator.getGamepads?.() ?? [])].some((g) => g?.buttons.some((x) => x.pressed)); if (down !== pad) { pad = down; if (down) skip.press('pad'); else skip.release('pad'); }
    if (t >= s.handover && off) { off.abort(); off = null; skip.clear(); box.style.pointerEvents = 'none'; } // ab hier gehört die Eingabe dem Spiel
    if (t < s.handover && skip.step(dt)) end(); if (!box) return; const v = opts?.votes?.() ?? null; words(v);
    tip.classList.toggle('on', (skip.hint > 0 || !!v?.yes) && t < s.handover); /* wer zugestimmt hat, sieht den Ring voll; Halten leert ihn */ ring.style.strokeDashoffset = String(v?.mine ? skip.k : 1 - skip.k);
  }
  function melt(picture: HTMLCanvasElement) {
    if (!box) return; const c = document.createElement('canvas'), k = Math.min(1, (2 * (box.clientWidth || innerWidth)) / picture.width); c.className = 'film-last'; c.width = Math.round(picture.width * k); c.height = Math.round(picture.height * k); const g = c.getContext('2d', { alpha: false }); if (!g) return;
    try { g.drawImage(picture, 0, 0, c.width, c.height); } catch { return; } box.prepend(c); let n = 0; const go = () => { if (++n < 3) requestAnimationFrame(go); else c.classList.add('go'); }; requestAnimationFrame(go); // erst wenn die Welt wirklich im Bild ist
  }
  /** Was noch ausblendet; ein neuer Film räumt es sofort ab */ let fading: HTMLElement | null = null;
  function close(fade = 0) {
    off?.abort(); off = null; fading?.remove(); fading = null; const b = box; box = null; opts = null; pad = false; if (!b) return; if (!fade) return b.remove();
    fading = b; b.style.pointerEvents = 'none'; b.setAttribute('aria-hidden', 'true'); b.style.transition = `opacity ${fade}s ease-in`; void b.offsetWidth; b.style.opacity = '0'; setTimeout(() => { b.remove(); if (fading === b) fading = null; }, fade * 1000 + 60);
  }
  function leave(out: number, back: number, until: Promise<unknown>) {
    const b = box; if (!b) return; off?.abort(); off = null; text.classList.remove('on'); tip.classList.remove('on'); b.querySelector('.film-skip')?.remove(); wait?.remove(); wait = null; const dark = el('div', 'film-veil', b), note = waitSign(b);
    dark.style.background = '#000'; dark.style.transition = `opacity ${out}s ease-in`; void dark.offsetWidth; dark.style.opacity = '1'; let gone = false;
    const go = () => { if (gone) return; gone = true; note.classList.add('gone'); if (box === b) close(back); }, soon = () => setTimeout(go, out * 1000 + 280); until.then(soon, soon); setTimeout(go, 60_000);
  }
  return { open, frame, melt, close, leave };
}
