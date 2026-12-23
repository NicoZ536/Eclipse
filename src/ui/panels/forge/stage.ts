/** Bühne der Schmiede: zeigt das Stück auf dem Amboss oder die Auswahl im Tiegel und antwortet auf jede Arbeit. Nichts läuft dauernd. */
import type { ItemInstance } from '../../../contracts/meta';
import { RARITY_COLOR, type Rarity } from '../../../contracts/ids';
import type { Ui } from '../../core/ctx';
import { h, redraw, type Child } from '../../core/dom';
import { plateImg } from '../stations/art/etch';
import { ware } from '../wares';
import { anvilScene, hammerSvg, potFrontScene, potScene } from './scene';

export interface Shown {
  title?: Child; sub?: Child; rarity?: Rarity;
  /** Stück auf dem Amboss; `raw` = noch ungeformt und glühend */ piece?: Pick<ItemInstance, 'slot' | 'weapon' | 'baseId'> | null; raw?: boolean;
  /** Kerben am Amboss: geschafft, möglich, gesamt */ notches?: { n: number; cap: number; max: number; next: boolean };
  /** Tiegel statt Amboss; darin die Auswahl */ pot?: readonly ItemInstance[];
}
export interface Stage { el: HTMLElement; show(s: Shown): void; /** Hammerschlag */ strike(): void; /** Glut schlägt über dem Stück zusammen */ blaze(): void; /** Merkt sich die Auswahl im Tiegel; das Ergebnis lässt sie nach dem Neuaufbau versinken */ melt(): () => void }

/** Lage der Stücke im Tiegel: außen tiefer, abwechselnd geneigt */
const NEST = [[0, -34, -8], [-30, -24, -22], [30, -25, 20], [-14, -52, 12], [16, -55, -14], [-44, -10, -34], [45, -11, 32]] as const;

export function forgeStage(ui: Ui): Stage {
  const wall = h('div.fo-wall'), head = h('div.fo-title'), piece = h('div.fo-piece'), nest = h('div.fo-nest'), marks = h('div.fo-notches'), rays = h('i.fo-rays'), glow = h('i.fo-glow'), hammer = h('i.fo-hammer', { html: hammerSvg() }), sparks = h('div.fo-sparks');
  const el = h('div.fo-stage', head, h('div.fo-view', { 'aria-hidden': 'true' }, h('div.fo-in', wall, h('i.fo-shade'), nest, h('div.fo-lip', plateImg('forge-lip', potFrontScene)), marks, piece, glow, rays, sparks, hammer)));
  const calm = () => ui.root.classList.contains('reduced'), run = (e: Element, k: Keyframe[], o: KeyframeAnimationOptions) => { if (!calm()) e.animate?.(k, o); };
  let lit = -1, held = '', pot: boolean | null = null;
  /** Funken stieben vom Aufschlag weg */
  const spray = (n: number, delay: number, reach: number) => { if (calm()) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.06 + 0.88 * ((i + 0.5) / n)), r = reach * (0.55 + ((i * 7) % 5) / 9), s = h('i'); sparks.append(s); const at = (k: number, y = 0) => `translate(calc(${(Math.cos(a) * r * k).toFixed(1)}*var(--u)),calc(${(Math.sin(a) * r * k + y).toFixed(1)}*var(--u))) rotate(${((a * 180) / Math.PI).toFixed(0)}deg)`; const w = s.animate?.([{ transform: at(0.1), opacity: 0 }, { transform: at(0.35), opacity: 1, offset: 0.12 }, { transform: at(1, 14), opacity: 0 }], { duration: 360 + (i % 3) * 60, delay, easing: 'cubic-bezier(.1,.6,.4,1)', fill: 'both' }); if (w) w.onfinish = w.oncancel = () => s.remove(); else s.remove(); } };
  return {
    el,
    show(s) {
      if (pot !== !!s.pot) { pot = !!s.pot; wall.replaceChildren(pot ? plateImg('forge-pot', potScene) : plateImg('forge-anvil', anvilScene)); } el.classList.toggle('fo-pot', pot); el.style.setProperty('--r', s.rarity ? RARITY_COLOR[s.rarity] : 'var(--moon)'); redraw(head, [s.title ? h('h3', s.title) : null, s.sub ? h('p', s.sub) : null]);
      const key = s.piece ? s.piece.baseId + (s.raw ? '~' : '') : ''; if (key !== held) { piece.replaceChildren(...(s.piece ? [ware(s.piece)] : [])); piece.classList.toggle('raw', !!s.raw); if (held && key) run(piece, [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: 'ease-out' }); held = key; }
      const k = s.notches; marks.replaceChildren(...(k ? Array.from({ length: k.max }, (_, i) => h('i', { class: i < k.n ? (i === k.n - 1 && lit === k.n - 1 ? 'on fresh' : 'on') : i === k.n && k.next ? 'next' : i >= k.cap ? 'shut' : '' })) : [])); lit = k?.n ?? -1;
      nest.replaceChildren(...(s.pot ?? []).slice(0, NEST.length).map((it, i) => { const [x, y, a] = NEST[i]!; return h('span', { style: `--x:${x};--y:${y};--a:${a}deg;z-index:${9 - i}` }, ware(it)); }));
    },
    strike() {
      run(hammer, [{ transform: 'rotate(-6deg)', opacity: 0 }, { transform: 'rotate(8deg)', opacity: 1, offset: 0.28, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: 'rotate(-84deg)', opacity: 1, offset: 0.52, easing: 'ease-out' }, { transform: 'rotate(-66deg)', opacity: 1, offset: 0.72 }, { transform: 'rotate(-50deg)', opacity: 0 }], { duration: 420 });
      run(piece, [{ transform: 'none' }, { transform: 'translateY(3px) scale(1.05,.93)', offset: 0.25 }, { transform: 'none' }], { duration: 180, delay: 205 }); run(rays, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(.8)', opacity: 0.95, offset: 0.2 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 320, delay: 200 }); spray(11, 205, 92);
    },
    blaze() { run(glow, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.12) translateY(-8%)' }], { duration: 520, easing: 'ease-out' }); spray(8, 120, 74); },
    melt() {
      const load = [...nest.children].map((e) => e.cloneNode(true) as HTMLElement); return () => {
        if (calm()) return; for (const g of load) { g.classList.add('gone'); nest.after(g); const w = g.animate?.([{ translate: '0 0' }, { translate: '0 calc(74*var(--u))' }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.5)' }); if (w) w.onfinish = w.oncancel = () => g.remove(); else g.remove(); }
        run(glow, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 0.9, transform: 'scale(.9)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 420, delay: 180 }); spray(7, 230, 60);
      };
    },
  };
}
