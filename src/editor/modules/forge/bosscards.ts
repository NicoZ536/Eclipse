/** Was ein Boss über einen Gegner hinaus hat: Auftritt, Phasen und die Liste seiner Angriffe. */
import type { BossCard, Move, Phase } from '../../../pack/shape/creatures';
import type { Field } from '../../core/fields';
import type { Form } from './fields';
import { rows } from './rows';

const boss = (f: Form) => f.card().boss as BossCard;
export function phaseFields(f: Form): Field[] {
  return [
    f.in('Auftritt').text('boss.title', 'Beiname'), f.text('boss.intro', 'Ansage beim Auftritt', { lines: 2 }), f.text('boss.death', 'Letzte Worte', { lines: 2 }), f.text('boss.epitaph', 'Nachruf', { lines: 2, hint: 'Text nach dem Sieg' }), f.num('boss.keep', 'Wunschabstand', { min: 0, max: 30, step: 0.5, unit: 'm' }),
    f.in('Kampfplatz').pick('boss.like', 'Eigenheiten von', 'bosses', { empty: 'keine', hint: 'Sonderzustände, Laufwege und Musik dieses Bosses laufen mit' }), f.pick('boss.stands', 'vertritt', 'bossRegions', { empty: 'niemanden', hint: 'Steht statt dieses Bosses am Ende der Expedition' }),
    rows<Phase>(f, 'boss.phases', 'Phasen', { group: 'Phasen', least: 1, max: 6, addLabel: 'Phase', hint: 'Jede beginnt, sobald sein Leben unter den Anteil fällt', add: () => { const l = boss(f).phases, last = l[l.length - 1]!; return { ...structuredClone(last), below: Math.round(last.below * 50) / 100, name: `Phase ${l.length + 1}`, line: '' }; }, title: (p, i) => `${i + 1}. ${p.name || 'Phase'}`, one: (at, p, i) => [f.text(`${at}.name`, 'Name'), ...(i ? [f.share(`${at}.below`, 'beginnt unter', { min: 0.01, max: 0.99, hint: 'Anteil seines Lebens' })] : []), f.text(`${at}.line`, 'Ansage', { lines: 2 }), f.num(`${at}.rest.0`, 'Pause mindestens', { min: 0, max: 30, step: 0.1, unit: 's', hint: 'zwischen zwei Angriffen' }), f.num(`${at}.rest.1`, 'Pause höchstens', { min: 0, max: 30, step: 0.1, unit: 's' }), f.num(`${at}.speed`, 'Lauftempo', { min: 0, max: 5, step: 0.05, unit: '×' }), f.share(`${at}.eclipse`, 'Himmel verdunkelt', { min: 0, max: 1 }), ...(p.arena > 1 ? [] : [f.share(`${at}.arena`, 'Kampfplatz verdunkelt', { min: 0, max: 1 })])] }),
  ];
}
export function moveFields(f: Form): Field[] {
  const PH = [1, 2, 3, 4, 5, 6];
  return [rows<Move>(f, 'boss.moves', 'Angriffe', { group: '', max: 80, addLabel: 'Angriff', hint: 'Aus dieser Liste wählt der Boss. Je höher die Häufigkeit, desto öfter.', add: () => ({ id: f.fresh('ability', { slot: 'enemy', name: 'Neuer Angriff' }), w: 3 }), title: (m) => f.part.nameOf(m.id), one: (at, m) => [
    f.ref(`${at}.id`, 'Fähigkeit', 'foeSkills', 'ability', { make: { slot: 'enemy', name: 'Neuer Angriff' } }), f.num(`${at}.w`, 'Häufigkeit', { min: 0, max: 1000, step: 0.5 }), f.num(`${at}.min`, 'ab Abstand', { min: 0, max: 60, step: 0.5, unit: 'm', usual: 0 }), f.num(`${at}.max`, 'bis Abstand', { min: 0, max: 120, step: 0.5, unit: 'm', usual: 0, hint: '0 = so weit die Fähigkeit reicht' }),
    { kind: 'text', key: `boss.${at}.phases`, label: 'in Phasen', own: true, hint: 'Nummern mit Leerzeichen, etwa „2 3“; leer = in allen', placeholder: 'alle', get: () => (m.phases ?? []).join(' '), ...(f.ro ? {} : { set: (v: string) => f.write('in Phasen', (c) => { const x = (c.boss as BossCard).moves[Number(at.split('.').pop())]!, l = v.split(/\D+/).map(Number).filter((n) => PH.includes(n)); if (l.length) x.phases = l; else delete x.phases; }) }) }, f.tags(`${at}.then`, 'danach gleich', 'foeSkills', { hint: 'folgt ohne Pause: So entstehen Angriffsfolgen' }),
  ] })];
}
