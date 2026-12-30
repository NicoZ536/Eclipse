/** Talentbaum einer Klasse als Gitter: antippen öffnet ein Talent, ein leerer Platz legt eins an. */
import { button, h } from '../../ui/dom';
import type { Form } from './fields';

const ROWS = 5;
export function talentTree(f: Form): HTMLElement {
  const specs = f.part.tree(f.id), { desk } = f, borrowed = specs.some((s) => s.id.includes('__')), last = Math.max(ROWS, ...specs.flatMap((s) => s.talents.map((t) => t.row + 1)));
  /** Geliehener Baum des Vorbilds: Aus ihm wird auf Wunsch ein eigener mit denselben Talenten. */
  const adopt = () => desk.ctx.history.batch('Eigenen Talentbaum anlegen', () => {
    for (const s of specs) {
      const from = s.id.split('__').pop()!, card = desk.live()!.card('spec', from) ?? { name: s.name, desc: '', icon: 'unyielding' }, spec = desk.create('spec', { ...card, classId: f.id }), ids = new Map<string, string>();
      for (const t of s.talents) { const old = t.id.split('__').pop()!, c = desk.live()!.card('talent', old); if (c) ids.set(t.id, desk.create('talent', { ...c, classId: f.id, spec, requires: [], text: textOf(f, old) })); }
      for (const t of s.talents) { const id = ids.get(t.id), need = t.requires.flatMap((q) => ids.get(q) ?? []); if (id && need.length) desk.edit('talent', id, 'Voraussetzung', (c) => { c.requires = need; }); }
    }
  });
  const add = (spec: string, row: number, col: number) => f.open('talent', desk.ctx.history.batch('Talent anlegen', () => { const e = desk.create('effect', { name: 'Talentwirkung', desc: '', stats: [{ stat: 'power', pct: 1 }] }); return desk.create('talent', { classId: f.id, spec, name: 'Neues Talent', icon: 'unyielding', maxRank: 3, row, col, requires: [], kind: 'passive', text: 'Kraft um {0} % erhöht.', fx: [{ id: e, value: 4 }] }); }));
  const cell = (s: (typeof specs)[number], i: number): HTMLElement => {
    const row = Math.floor(i / 3), col = i % 3, t = s.talents.find((x) => x.row === row && x.col === col); if (!t) return borrowed || f.ro ? h('i') : h('button.free', { type: 'button', title: 'Hier ein Talent anlegen', 'aria-label': `Talent anlegen, Reihe ${row + 1}, Spalte ${col + 1}`, onclick: () => add(s.id, row, col) }, '+');
    const g = h('span.fg-glyph'); g.innerHTML = f.part.icon(t.icon); return h('button', { type: 'button', title: f.part.words('talent', t.id), 'data-talent': t.id, disabled: borrowed, onclick: () => f.open('talent', t.id) }, g, h('span', t.name), h('small', String(t.maxRank)));
  };
  return h('div.fg-talents',
    borrowed ? h('div.fg-item', h('p.fg-note', 'Diese Klasse benutzt den Talentbaum ihres Vorbilds.'), h('div.ed-row.pad', button('Eigenen Baum daraus machen', adopt, { icon: 'edit' }))) : null,
    h('div.fg-specs', ...specs.map((s) => h('section', h('header', h('b', s.name), borrowed ? null : button('Zweig öffnen', () => f.open('spec', s.id), { icon: 'right' })), h('div.fg-grid', ...Array.from({ length: last * 3 }, (_, i) => cell(s, i)))))),
    specs.length ? null : h('p.fg-none', 'Diese Klasse hat noch keinen Talentzweig.'),
    borrowed || f.ro ? null : button('Talentzweig anlegen', () => f.open('spec', desk.create('spec', { classId: f.id, name: 'Neuer Zweig', desc: '', icon: 'unyielding' })), { icon: 'plus' }));
}
/** Talente des Spiels haben ihren Text im Programm: Er wird übernommen, Zahlen und alles. */
const textOf = (f: Form, id: string) => f.part.words('talent', id);
