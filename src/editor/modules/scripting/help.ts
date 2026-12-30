/** Hilfe zu einem Baustein: was er tut, ein Beispiel, seine Anschlüsse in einfachen Worten. */
import { button, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { type Desk, GROUP, ICONS, type Port, PORT, TYPE_NAME } from './desk';

const rows = (title: string, l: readonly Port[]) => (l.length ? [h('h4', title), h('ul', ...l.map((p) => h('li', h('i.sc-kind', { style: `background:${PORT[p.type]}` }), h('b', p.label || (p.type === 'flow' ? 'Ablauf' : 'Wert')), h('small', p.type === 'flow' ? 'weißer Pfeil: was danach geschieht' : TYPE_NAME[p.type]), p.hint ? h('span', p.hint) : null)))] : []);
export function helpFor(d: Desk, type: string): Promise<void> {
  const m = d.meta(type); if (!m) return Promise.resolve(); const say = m.say.replace(/\{(\w+)\}/g, (_x, id: string) => `[${m.in.find((p) => p.id === id)?.label || 'Wert'}]`);
  return d.ctx.dialogs.show(m.title, (close) => h('div.sc-help', h('p.lead', h('span.tag', { style: `background:${GROUP[m.group] ?? '#888'}` }, icon(ICONS[m.group] ?? 'script'), m.event ? 'Ereignis' : m.pure ? 'Wert' : 'Handlung'), m.hint), say ? h('p', h('b', 'Als Satz: '), `„${say}“`) : null, m.example ? h('p.example', h('b', 'Zum Beispiel: '), m.example) : null,
    h('p', m.event ? 'Ein Ereignis steht am Anfang. Ziehe vom weißen Pfeil rechts eine Leitung zu dem, was geschehen soll.' : m.pure ? 'Ein Wert rechnet erst, wenn ihn jemand braucht. Ziehe von seinem farbigen Punkt rechts zu einem passenden Punkt links an einem anderen Baustein.' : 'Eine Handlung braucht links oben eine Leitung vom Ereignis oder Baustein davor.'),
    ...rows('Links hinein', m.in.filter((p) => p.type !== 'flow')), ...rows('Rechts heraus', m.out), h('p', button('Verstanden', close, { primary: true }))), true);
}
