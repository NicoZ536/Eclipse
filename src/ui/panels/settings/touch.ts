import { viewH } from '../../../input/viewport';
import { TOUCH_IDS, touchLayout, type TouchId } from '../../../input/touch/layout';
import { defaultSettings } from '../../../meta/profile';
import type { Ui } from '../../core/ctx';
import { h, setAttr, setClass, setStyle } from '../../core/dom';
import { btn } from '../../core/widgets';
import { iconSvg } from '../../icons/icon';
import type { Page } from './folio';
import { choiceField, group, percent, sliderField, toggleField } from './fields';

const SIGN: Record<TouchId, string> = { attack: 'physical', dodge: 'dodge', a1: '1', a2: '2', a3: '3', a4: '4', guard: 'fortify', ult: 'eclipse', potion: 'potion', special: 'chestbox' };
const sign = (id: TouchId) => { const s = SIGN[id]; return s.length === 1 ? `<text dy=".36em" text-anchor="middle">${s}</text>` : `<g transform="scale(.021) translate(-24 -24)">${iconSvg(s).replace('<svg class="ic"', '<svg class="ic" width="48" height="48"')}</g>`; };

/** Verkleinertes Abbild der echten Anordnung; rechnet mit derselben Funktion wie die Steuerung selbst. */
function miniature(ui: Ui) {
  const svg = h('div.touch-mini', { html: `<svg aria-hidden="true"><rect class="glass" rx="22"/><g class="keys">${TOUCH_IDS.map((id) => `<g class="k-${id}"><circle r="1"/>${sign(id)}</g>`).join('')}</g><g class="stick"><circle r="1"/><circle class="knob" r=".42"/></g></svg>` }), root = svg.firstElementChild as SVGSVGElement;
  const glass = root.querySelector('.glass')!, keys = root.querySelector<SVGGElement>('.keys')!, stick = root.querySelector<SVGGElement>('.stick')!, knobs = TOUCH_IDS.map((id) => root.querySelector(`.k-${id}`)!);
  const draw = () => {
    // Am Rechner zeigt die Skizze ein gewöhnliches Telefon im Querformat.
    const real = ui.phone, w = real ? innerWidth : 844, ht = real ? viewH() : 390, t = ui.app.settings.touch, l = touchLayout({ w, h: ht, safe: { l: 0, r: 0, t: 0, b: 0 }, scale: t.scale, offsetX: t.offsetX ?? 0, offsetY: t.offsetY ?? 0, mirrored: t.mirrored });
    const top = ht > w ? Math.round(ht * 0.46) : -3; // hochkant genügt die untere Hälfte, dort liegen die Daumen
    setAttr(root, 'viewBox', `-3 ${top} ${w + 6} ${ht + 3 - top}`); setAttr(glass, 'width', String(w)); setAttr(glass, 'height', String(ht)); setClass(svg, 'tall', ht > w);
    TOUCH_IDS.forEach((id, i) => { const b = l.buttons[id]; setAttr(knobs[i]!, 'transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.r.toFixed(1)})`); });
    setAttr(stick, 'transform', `translate(${l.stick.x.toFixed(1)} ${l.stick.y.toFixed(1)}) scale(${l.stick.r.toFixed(1)})`); setStyle(keys as unknown as HTMLElement, 'opacity', String(t.opacity)); setStyle(stick as unknown as HTMLElement, 'opacity', String(t.opacity)); setClass(stick, 'floating', t.floatingStick);
  };
  return { el: svg, draw };
}

export function touchPage(ui: Ui): Page {
  const mini = miniature(ui), px = (v: number) => (v ? `${v} px` : 'Rand');
  const size = group('Tasten', [
    sliderField(ui, 'Größe', undefined, { min: 0.7, max: 1.5, step: 0.05, show: percent }, (s) => s.touch.scale, (s, v) => { s.touch.scale = v; }), sliderField(ui, 'Deckkraft', undefined, { min: 0.3, max: 1, step: 0.05, show: percent }, (s) => s.touch.opacity, (s, v) => { s.touch.opacity = v; }),
    sliderField(ui, 'Abstand zur Seite', undefined, { min: 0, max: 120, step: 4, show: px }, (s) => s.touch.offsetX ?? 0, (s, v) => { s.touch.offsetX = v; }), sliderField(ui, 'Abstand nach unten', undefined, { min: 0, max: 120, step: 4, show: px }, (s) => s.touch.offsetY ?? 0, (s, v) => { s.touch.offsetY = v; }),
    choiceField<'drag' | 'classic'>(ui, 'Angriff', 'Ziehen: Du zielst mit dem Daumen und lässt zum Angreifen los. Tippen: Der Angriff kommt sofort, und das Spiel zielt für dich.', [{ id: 'drag', label: 'Ziehen' }, { id: 'classic', label: 'Tippen' }], (s) => s.touch.attackAim ?? 'drag', (s, v) => { s.touch.attackAim = v; }),
    choiceField<'heavy' | 'repeat'>(ui, 'Angriff halten', 'Beim Ziehen liegt das jeweils andere weit draußen: Zieh ganz hinaus und halte. Beim Tippen mit Dauerangriff wischst du für den schweren Angriff vom Knopf weg.', [{ id: 'heavy', label: 'Schwer' }, { id: 'repeat', label: 'Dauerangriff' }], (s) => s.touch.attackHold ?? 'heavy', (s, v) => { s.touch.attackHold = v; })]);
  const hand = group('Hände', [toggleField(ui, 'Linkshändig', 'Tasten links, Stick rechts.', (s) => s.touch.mirrored, (s, v) => { s.touch.mirrored = v; }), toggleField(ui, 'Stick folgt dem Daumen', 'Er erscheint dort, wo dein Daumen aufsetzt. Ausgeschaltet bleibt er an seinem Platz.', (s) => s.touch.floatingStick, (s, v) => { s.touch.floatingStick = v; })], undefined,
    h('div.set-actions', btn(ui, 'Anordnung zurücksetzen', () => ui.app.updateSettings((s) => { s.touch = defaultSettings().touch; }), { icon: 'refresh', tone: 'quiet' })));
  const sync = () => { size.sync(); hand.sync(); mini.draw(); }; mini.draw();
  return { el: h('div.touch-layout', h('figure.touch-figure', mini.el, h('figcaption', 'So liegen die Tasten unter deinen Daumen.')), h('div.touch-fields', size.el, hand.el)), sync };
}
