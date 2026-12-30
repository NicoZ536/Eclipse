import { TEMPLATES } from '../../../pack/shape/game/templates';
import type { ProjectBody } from '../../core/project';
import { button, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import type { Desk } from './model';

/** Dialog „Neues Spiel“: Vorlage und Name wählen; danach steht ein vollständig spielbares Spiel im Editor. */
export async function newGame(d: Desk): Promise<boolean> {
  const { ctx } = d, { project, dialogs, history } = ctx; if (project.dirty && !(await dialogs.confirm({ title: 'Ungespeicherte Änderungen', text: `„${project.name}“ hat ungespeicherte Änderungen. Ein neues Spiel beginnt ein neues Projekt und verwirft sie.`, ok: 'Verwerfen', danger: true }))) return false;
  let chosen = 'sammeln', done = false; if (!TEMPLATES.some((t) => t.id === chosen)) chosen = TEMPLATES[0]!.id; const names = new Map(TEMPLATES.map((t) => [t.id, t.title]));
  await dialogs.show('Neues Spiel', (close) => {
    const name = h<HTMLInputElement>('input.ed-in', { type: 'text', maxlength: '60', 'aria-label': 'Name des Spiels', placeholder: 'Mein Spiel' }), cards = h('div.gm-templates', { role: 'radiogroup', 'aria-label': 'Vorlage' }), go = () => { done = true; make(d, chosen, name.value.trim() || (chosen === 'leer' ? 'Mein Spiel' : names.get(chosen)!)); close(); };
    const draw = () => { for (const b of cards.children) b.setAttribute('aria-checked', String((b as HTMLElement).dataset.template === chosen)); };
    cards.append(...TEMPLATES.map((t) => h('button', { type: 'button', role: 'radio', 'data-template': t.id, onclick: () => { chosen = t.id; draw(); }, ondblclick: go }, icon(t.icon), h('b', t.title), h('small', t.hint)))); draw(); name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    return [h('p.gm-note', 'Jede Vorlage ist ein kleines, fertiges Spiel aus denselben Bausteinen, die du auch selbst benutzt. Von Eclipse steckt nichts darin.'), cards, h('label.ed-label', 'Name des Spiels', name), h('div.ed-row.end', button('Abbrechen', close), button('Spiel anlegen', go, { primary: true, icon: 'plus' }))];
  }, true);
  if (done) { history.clear(); ctx.log('info', `„${project.name}“ ist angelegt. „Ausprobieren“ startet es sofort.`); } return done;
}
/** Legt das Projekt an: nur die Abschnitte der Vorlage, nichts vom eingespielten Inhalt des Spiels */
export function make(d: Desk, template: string, name: string): void {
  const t = TEMPLATES.find((x) => x.id === template); if (!t) throw new Error('Diese Vorlage gibt es nicht.'); const { project } = d.ctx, was = project.baseline; project.baseline = () => ({ ...t.make(name) }) as Record<string, unknown>; try { project.create(name); } finally { project.baseline = was; } d.picked = []; void ({} as ProjectBody);
}
