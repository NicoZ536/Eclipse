import type { TargetMode } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import type { Page } from './folio';
import { group, heading, toggleField } from './fields';

/** `pick` = Nummer des Gegners, den dieser Modus in der Skizze wählt. */
export const TARGET_MODES: { id: TargetMode; label: string; text: string; pick: number }[] = [
  { id: 'smart', label: 'Klug', text: 'Wägt Nähe, Blickrichtung, Gefahr und Restleben ab. Für die meisten Wanderer die beste Wahl.', pick: 1 },
  { id: 'nearest', label: 'Nächster', text: 'Immer der Gegner, der dir am nächsten steht.', pick: 0 },
  { id: 'facing', label: 'Blickrichtung', text: 'Der Gegner, auf den du zuläufst oder blickst. Du lenkst mit dem Stick.', pick: 2 },
  { id: 'weakest', label: 'Schwächster', text: 'Der Verwundetste in Reichweite. Beendet, was schon begonnen ist.', pick: 3 },
  { id: 'manual', label: 'Von Hand', text: 'Nichts geschieht von selbst: Du legst Ziele mit Taste oder Fingertipp fest.', pick: -1 },
];
const FOES = [{ x: 62, y: 62, hp: 0.9 }, { x: 128, y: 40, hp: 0.35 }, { x: 178, y: 78, hp: 0.75 }, { x: 214, y: 34, hp: 0.12 }], HERO = { x: 96, y: 104 };
/** Skizze eines Kampfes aus der Vogelschau; markiert, wen der Modus wählt. */
function sketch(pick: number): string {
  const f = FOES[pick], hatch = Array.from({ length: 9 }, (_, i) => `M${i * 34 - 20} 140l26 -26`).join('');
  const foe = (p: (typeof FOES)[number], i: number) => `<g transform="translate(${p.x} ${p.y})" class="${i === pick ? 'on' : ''}"><path d="M0-9 9 0 0 9-9 0Z"/><path class="bar" d="M-10-15h20"/><path class="hp" d="M-10-15h${(20 * p.hp).toFixed(1)}"/>${i === pick ? '<circle r="15"/><path class="tick" d="M0-19v-5M0 19v5M-19 0h-5M19 0h5"/>' : ''}</g>`;
  return `<svg viewBox="0 0 250 134" aria-hidden="true"><path class="ground" d="${hatch}"/>${f ? `<path class="ray" d="M${HERO.x} ${HERO.y}L${f.x} ${f.y}"/>` : ''}${FOES.map(foe).join('')}<g transform="translate(${HERO.x} ${HERO.y})"><circle class="hero" r="8"/><path class="look" d="M9-3 24-8 15 4Z"/></g></svg>`;
}

export function aimPage(ui: Ui): Page {
  const { app } = ui, plate = h('div.aim-sketch'), cards = TARGET_MODES.map((m) => h('button.aim-mode', { type: 'button', role: 'radio', 'data-fk': 'aim-' + m.id, onclick: () => { ui.click(); app.updateSettings((s) => { s.targetMode = m.id; }); sync(); } }, h('b', m.label), h('small', m.text)));
  const auto = group(null, [toggleField(ui, 'Zielhilfe', 'Angriffe und Fähigkeiten drehen sich zum gewählten Gegner. Aus: Sie folgen genau deinem Zeiger oder Stick.', (s) => s.autoAim, (s, v) => { s.autoAim = v; })]);
  let shown = ''; const sync = () => { const m = app.settings.targetMode; TARGET_MODES.forEach((x, i) => cards[i]!.setAttribute('aria-checked', String(x.id === m))); if (shown !== m) { shown = m; plate.innerHTML = sketch(TARGET_MODES.find((x) => x.id === m)?.pick ?? -1); } auto.sync(); };
  sync(); return { el: h('div.set-stack', heading('Wen greifst du an?'), h('div.aim-layout', h('div.aim-modes', { role: 'radiogroup', 'aria-label': 'Zielwahl' }, cards), h('div.aim-side', plate, auto.el))), sync };
}
