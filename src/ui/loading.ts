/**
 * Ladebild. Wie der Ladering (core/ring.ts) bewegt es sich nur über `transform` und `opacity` ganzer HTML-Elemente mit eigener Ebene: Das führt der Browser
 * auch dann weiter, wenn die Seite selbst gerade rechnet. Bewegtes innerhalb eines SVG bliebe in Safari dabei stehen.
 */
import type { Curtain, LoadView } from '../contracts/app';
import { Regions } from '../sim/registry';
import { h } from './core/dom';
import { loadRing } from './core/ring';
import { eclipseEmblem } from './screens/title';
import './styles/loading.css';

/** Aufblenden (loading.css); erst danach darf die Seite stehen bleiben */ const FADE_IN = 100;
/** Kürzer steht das Ladebild nie, sonst blitzt es nur auf */ export const MIN_SHOWN = 500;
/** Ausblenden (loading.css) */ const FADE_OUT = 320;
/** In einem verdeckten Fenster zeichnet der Browser nicht: spätestens dann geht es ohne Bild weiter */ const UNSEEN = 400;

/** Name und Zeile zum Ziel */
export function loadText(v: LoadView): { name: string; line: string } {
  if (v.why === 'build') return { name: '', line: 'Die Zuflucht wird umgebaut …' }; if (v.why === 'mate') return { name: '', line: 'Dein Begleiter kommt ans Feuer …' };
  if (v.place === 'title') return { name: 'Zurück zum Titel', line: 'Einen Moment …' }; if (v.place === 'lobby') return { name: 'Zurück in den Raum', line: 'Einen Moment …' };
  if (v.place === 'create') return { name: 'Neuer Wanderer', line: 'Einen Moment …' }; if (v.place === 'select') return { name: 'Wanderer am Feuer', line: 'Einen Moment …' };
  if (v.scene) return { name: 'Die alte Straße', line: 'Einen Moment …' };
  return { name: Regions.find(v.place)?.name ?? 'Eclipse', line: v.place === 'hub' ? 'Die Zuflucht wird geladen …' : 'Das Gebiet wird geladen …' };
}

export class LoadScreen implements Curtain {
  private title = h('h2'); private line = h('p'); private say = h('p.load-say', { role: 'status', 'aria-live': 'polite' });
  private veil = h('div.load-veil', { 'aria-hidden': 'true' }, h('div.load-box', h('div.load-sign', h('div.load-rays', [...eclipseEmblem().childNodes].slice(0, 2) /* nur der Strahlenkranz */), h('i.load-disc'), h('div.load-orbit', h('i'))), this.title, h('div.load-row', loadRing(), this.line)));
  readonly el = h('div.layer.layer-load', this.veil, this.say);
  up = false; /** Es deckt alles ab; beim Umbau der Zuflucht scheint das Spiel durch */ solid = false; private shown = 0; private painted: Promise<void> = Promise.resolve(); private timer: ReturnType<typeof setTimeout> | undefined;
  /** `changed`: Es verdeckt das Spiel jetzt oder nicht mehr. */
  constructor(private changed: (up: boolean) => void) { this.veil.hidden = true; }
  raise(v: LoadView): Promise<void> {
    const { name, line } = loadText(v), text = name ? `${name}. ${line}` : line; clearTimeout(this.timer); this.timer = undefined;
    if (this.title.textContent !== name) this.title.textContent = name; if (this.line.textContent !== line) this.line.textContent = line; if (this.say.textContent !== text) this.say.textContent = text; this.solid = !v.why; this.veil.classList.toggle('load-over', !this.solid);
    if (this.up) return this.painted; this.up = true; this.shown = performance.now(); this.veil.hidden = false; this.veil.classList.remove('load-out'); this.changed(true);
    return (this.painted = new Promise((ok) => {
      const late = setTimeout(ok, UNSEEN), then = () => { clearTimeout(late); setTimeout(ok, FADE_IN); };
      requestAnimationFrame(() => requestAnimationFrame(then)); // im ersten Bild steht es im Dokument, im zweiten auf dem Schirm
    }));
  }
  lower() {
    if (!this.up || this.timer !== undefined) return;
    this.timer = setTimeout(() => {
      this.up = false; this.veil.classList.add('load-out'); this.say.textContent = ''; this.changed(false); this.timer = setTimeout(() => { this.timer = undefined; this.veil.hidden = true; }, FADE_OUT + 60);
    }, Math.max(0, MIN_SHOWN - (performance.now() - this.shown)));
  }
}
