/** Kampflektionen des Übungsplatzes, passend zu Klasse, Waffe und Eingabegerät. */
import type { ActionId, SettingsSave } from '../../../contracts/meta';
import type { ClassId, WeaponType } from '../../../contracts/ids';
import { Abilities, Classes, Synergies } from '../../../sim/registry';
import { keyLabel } from '../../core/format';
import { synergyCues } from './library';

export type Device = 'mouse' | 'touch' | 'gamepad';
export interface Lesson { id: string; icon: string; title: string; /** wie es ausgelöst wird */ how: string; text: string }
const TOUCH: Partial<Record<ActionId, string>> = { attack: 'Angriff', heavy: 'Angriff halten', guard: 'Blocken', dodge: 'Ausweichen', ultimate: 'Ultimate' };
const PAD: Partial<Record<ActionId, string>> = { attack: 'X oder □', heavy: 'Y oder △', guard: 'LT oder L2', dodge: 'A oder ×', ultimate: 'RB oder R1' };
export const control = (a: ActionId, d: Device, s: Pick<SettingsSave, 'keys' | 'touch'>): string => (d === 'touch' ? (a === 'heavy' && s.touch.attackHold === 'repeat' ? 'Eigener Knopf' : TOUCH[a]) : d === 'gamepad' ? PAD[a] : keyLabel(s.keys[a])) ?? keyLabel(s.keys[a]);

/** Schläge der leichten Kette, begrenzt gegen Ringschlüsse */
export function chainLength(first: string): number { const seen = new Set<string>(); let id: string | undefined = first; while (id && !seen.has(id) && Abilities.find(id)) { seen.add(id); id = Abilities.find(id)!.next; } return seen.size; }

const TEMPER: Record<ClassId, string> = {
  guardian: 'Du musst nicht schnell sein. Steh richtig, lass sie kommen und antworte schwer.', shade: 'Zwei Schläge, ein Schritt. Bleib nie dort, wo du getroffen hast.',
  arcanist: 'Abstand ist deine Rüstung. Ordne das Feld, bevor du es verbrennst.', soulcaller: 'Du kämpfst nie allein. Schick andere vor und halte sie am Leben.',
};
export const temper = (c: ClassId) => TEMPER[c];
export function lessons(cls: ClassId, weapon: WeaponType, d: Device, s: Pick<SettingsSave, 'keys' | 'touch'>): Lesson[] {
  const w = Classes.get(cls).weapons.find((x) => x.type === weapon) ?? Classes.get(cls).weapons[0]!, n = chainLength(w.light), heavy = Abilities.find(w.heavy), syn = Synergies.all().find((x) => !x.coop) ?? Synergies.all()[0], q = syn && synergyCues(syn), key = (a: ActionId) => control(a, d, s);
  const casts = d === 'gamepad' ? 'LB oder L1 gedrückt halten' : d === 'touch' ? 'Tippen oder zum Zielen ziehen' : (['ability1', 'ability2', 'ability3', 'ability4'] as const).map(key).join('  ');
  return [
    { id: 'chain', icon: w.type, title: 'Leichte Kette', how: key('attack'), text: n > 1 ? `${w.name}: ${n} Schläge greifen ineinander. Wer den Takt hält, landet auch den letzten.` : `${w.name}: schnelle Treffer, die Lücken füllen.` },
    { id: 'heavy', icon: 'basic_heavy', title: heavy?.name && heavy.name !== 'Hieb' ? heavy.name : 'Schwerer Angriff', how: key('heavy'), text: `${heavy?.desc ? heavy.desc.replace(/\.?$/, '. ') : ''}Kostet Ausdauer und erschüttert die Haltung. Bricht sie, taumelt der Gegner.` },
    { id: 'parry', icon: 'invulnerable', title: 'Blocken und Parieren', how: key('guard'), text: 'Deckung kostet Ausdauer. Hebst du sie erst im letzten Augenblick, parierst du und der Angreifer taumelt. Rote Flächen lassen sich nicht blocken.' },
    { id: 'dodge', icon: 'dodge', title: 'Ausweichen', how: key('dodge'), text: 'Während der Rolle trifft dich nichts. Achte auf die Ausdauer, sonst stehst du beim nächsten Schlag still.' },
    { id: 'cast', icon: Classes.get(cls).startAbilities[0], title: 'Fähigkeiten', how: casts, text: 'Sie kosten Energie und brauchen Zeit, um wiederzukehren. Treffer füllen die ultimative Fähigkeit.' },
    { id: 'syn', icon: syn?.icon ?? 'duo', title: 'Synergien', how: 'Zu zweit', text: syn && q && q.setup[0] && q.trigger[0] ? `Einer bereitet vor, der andere löst aus. Beispiel: ${q.setup[0].word}, dann ${q.trigger[0].word}. Das nennt man ${syn.name}.` : 'Einer bereitet vor, der andere löst aus. Dein Begleiter achtet auf solche Gelegenheiten.' },
  ];
}
