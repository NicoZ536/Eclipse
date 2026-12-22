/** Kampflektionen des Übungsplatzes, passend zu Klasse, Waffe und Eingabegerät. */
import type { ActionId, SettingsSave } from '../../../contracts/meta';
import type { ClassId, Element, WeaponType } from '../../../contracts/ids';
import { Abilities, Classes, Synergies } from '../../../sim/registry';
import { keyLabel, nbsp, num1 } from '../../core/format';
import { ELEMENT_NAME } from '../../icons/icon';
import { synergyCues, tagWord } from './library';

export type Device = 'mouse' | 'touch' | 'gamepad';
export interface Lesson { id: string; icon: string; element?: Element; title: string; /** wie es ausgelöst wird */ how: string; text: string }
const TOUCH: Partial<Record<ActionId, string>> = { attack: 'Angriff', heavy: 'Angriff halten', guard: 'Blocken', dodge: 'Ausweichen', ultimate: 'Ultimative' };
const PAD: Partial<Record<ActionId, string>> = { attack: 'X oder □', heavy: 'Y oder △', guard: 'LT oder L2', dodge: 'A oder ×', ultimate: 'RB oder R1' };
export const control = (a: ActionId, d: Device, s: Pick<SettingsSave, 'keys' | 'touch'>): string => (d === 'touch' ? (a === 'heavy' && s.touch.attackHold === 'repeat' ? 'Vom Angriff wegstreichen' : TOUCH[a]) : d === 'gamepad' ? PAD[a] : keyLabel(s.keys[a])) ?? keyLabel(s.keys[a]);

/** Schläge der leichten Kette, begrenzt gegen Ringschlüsse */
export function chainLength(first: string): number { const seen = new Set<string>(); let id: string | undefined = first; while (id && !seen.has(id) && Abilities.find(id)) { seen.add(id); id = Abilities.find(id)!.next; } return seen.size; }

/** Wucht des letzten Kettenglieds gegen das erste; null, wenn der Schaden erst im Geschoss steckt. */
export function finisher(first: string): number | null {
  const sum = (id: string) => (Abilities.find(id)?.hits ?? []).reduce((s, x) => s + (x.damage ?? 0), 0); let last = first; for (let i = chainLength(first); i > 1; i--) last = Abilities.find(last)!.next!;
  const a = sum(first), b = sum(last); return a && b > a * 1.15 ? b / a : null;
}
/** Ein Beispiel, zu dem die Klasse selbst den Auslöser beiträgt */
function example(cls: ClassId): { name: string; icon: string; element: Element; setup: string; trigger: string } | null {
  const mine = Classes.get(cls).startAbilities.map((id) => Abilities.find(id)).filter((a) => !!a), el = new Set<Element>(mine.map((a) => a.element).filter((e) => e !== 'physical')), tags = new Set(mine.flatMap((a) => a.tags ?? []));
  for (const s of [...Synergies.all()].sort((a, b) => Number(!!b.coop) - Number(!!a.coop))) {
    const q = synergyCues(s), e = (s.trigger.element?.length ?? 9) > 4 ? undefined : s.trigger.element?.find((x) => el.has(x)), t = s.trigger.tags?.find((x) => tags.has(x)), word = e ? ELEMENT_NAME[e] : t ? tagWord(t) : null; if (word && q.setup[0]) return { name: s.name, icon: s.icon, element: s.element, setup: q.setup[0].word, trigger: word };
  }
  const s = Synergies.all().find((x) => x.trigger.heavy) ?? Synergies.all()[0], q = s && synergyCues(s); return s && q?.setup[0] && q.trigger[0] ? { name: s.name, icon: s.icon, element: s.element, setup: q.setup[0].word, trigger: q.trigger[0].word } : null;
}

const TEMPER: Record<ClassId, string> = {
  guardian: 'Du musst nicht schnell sein. Steh richtig, lass sie kommen und antworte schwer.', shade: 'Zwei Schläge, ein Schritt. Bleib nie dort, wo du getroffen hast.',
  arcanist: 'Abstand ist deine Rüstung. Ordne das Feld, bevor du es verbrennst.', soulcaller: 'Du kämpfst nie allein. Schick andere vor und halte sie am Leben.',
};
export const temper = (c: ClassId) => TEMPER[c];
export function lessons(cls: ClassId, weapon: WeaponType, d: Device, s: Pick<SettingsSave, 'keys' | 'touch'>, /** weitere Menschen in der Gruppe */ others = 0): Lesson[] {
  const w = Classes.get(cls).weapons.find((x) => x.type === weapon) ?? Classes.get(cls).weapons[0]!, n = chainLength(w.light), heavy = Abilities.find(w.heavy), syn = example(cls), far = !!Abilities.find(w.light)?.tags?.includes('ranged'), last = finisher(w.light), key = (a: ActionId) => control(a, d, s);
  const casts = d === 'gamepad' ? 'LB oder L1 gedrückt halten' : d === 'touch' ? 'Tippen oder zum Zielen ziehen' : (['ability1', 'ability2', 'ability3', 'ability4'] as const).map(key).join('  ');
  return [
    { id: 'chain', icon: w.type, title: 'Leichte Kette', how: key('attack'), text: nbsp(`${w.desc} ${n > 1 ? `${n} ${far ? 'Geschosse folgen' : 'Schläge greifen'} ${far ? 'aufeinander' : 'ineinander'}, ${last ? `der letzte trifft ${num1(last)}-mal so hart.` : `${far ? 'das letzte' : 'der letzte'} ist das stärkste.`}` : ''}`.trim()) },
    { id: 'heavy', icon: w.type, title: heavy?.name && heavy.name !== 'Hieb' ? heavy.name : 'Schwerer Angriff', how: key('heavy'), text: nbsp(`${heavy?.desc ? heavy.desc.replace(/\.?$/, '. ') : ''}Kostet ${heavy?.stamina ? num1(heavy.stamina) + ' ' : ''}Ausdauer${/Haltung/.test(heavy?.desc ?? '') ? '' : ' und erschüttert die Haltung'}.`) },
    { id: 'parry', icon: 'invulnerable', title: 'Blocken und Parieren', how: key('guard'), text: 'Hiebe von vorn fängst du ab, das zehrt an der Ausdauer. Hebst du die Deckung im letzten Augenblick, parierst du und der Angreifer wankt. Kreuzweise Schraffiertes und Flächen am Boden durchbrechen sie: Weiche aus.' },
    { id: 'dodge', icon: 'dodge', title: 'Ausweichen', how: key('dodge'), text: 'Die Rolle trägt dich durch Treffer hindurch, erst beim Aufkommen bist du wieder verwundbar. Rollst du sofort noch einmal, schützt sie nur halb so lang. Und sie braucht Ausdauer.' },
    { id: 'cast', icon: Classes.get(cls).startAbilities[0], title: 'Fähigkeiten', how: casts, text: 'Sie kosten Energie und brauchen Zeit, um wiederzukehren. Treffer füllen die ultimative Fähigkeit.' },
    { id: 'syn', icon: syn?.icon ?? 'duo', element: syn?.element, title: 'Synergien', how: others > 1 ? 'Gemeinsam' : 'Zu zweit', text: syn ? `Einer bereitet vor, der andere löst aus. Du etwa so: ${syn.setup}, dann ${syn.trigger}. Das nennt man ${syn.name}.` : `Einer bereitet vor, der andere löst aus.${others ? '' : ' Dein Begleiter achtet auf solche Gelegenheiten.'}` },
  ];
}
