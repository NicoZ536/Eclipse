import { DOORS_READY } from './stages';
import type { StatusDef } from '../contracts/defs';
import { Statuses, reg } from '../sim/registry';

const s = (id: StatusDef['id'], name: string, desc: string, element: StatusDef['element'], good: boolean, maxStacks = 1, tick = 0): StatusDef => ({ id, name, desc, icon: id, element, good, maxStacks, tick });
reg(Statuses,
  s('burn', 'Verbrennung', 'Erleidet Feuerschaden über Zeit. Beendet Nässe und Unterkühlung.', 'fire', false, 5, 0.5),
  s('chill', 'Unterkühlt', 'Bewegt sich 35 % und handelt 15 % langsamer. Friert bei vier Stapeln ein.', 'ice', false, 4),
  s('freeze', 'Eingefroren', 'Kann nichts tun. Schwere Treffer lösen Zerschmettern aus.', 'ice', false),
  s('shock', 'Elektrisiert', 'Blitztreffer springen je Stapel auf einen weiteren Gegner über.', 'lightning', false, 3),
  s('wet', 'Durchnässt', 'Erleidet 25 % mehr Blitzschaden, und Blitztreffer springen über. Friert schneller ein.', 'ice', false),
  s('weaken', 'Geschwächt', 'Verursacht 25 % weniger Schaden. Jeder vierte Schattentreffer eines Helden schwächt 3 s lang.', 'shadow', false),
  s('mark', 'Markiert', 'Erleidet 20 % mehr Schaden.', 'shadow', false),
  s('poison', 'Vergiftet', 'Erleidet Giftschaden über Zeit, mit jedem Stapel mehr.', 'poison', false, 8, 0.6),
  s('bleed', 'Blutung', 'Erleidet körperlichen Schaden über Zeit, in Bewegung um die Hälfte mehr.', 'physical', false, 5, 0.6),
  s('stun', 'Betäubt', 'Kann nichts tun.', 'physical', false),
  s('root', 'Festgesetzt', 'Kann sich nicht bewegen und nicht ausweichen.', 'physical', false),
  s('slow', 'Verlangsamt', 'Bewegt sich 40 % langsamer.', 'physical', false),
  s('silence', 'Verstummt', 'Kann keine Fähigkeiten und keine Magie einsetzen.', 'shadow', false),
  s('vulnerable', 'Verwundbar', 'Erleidet 25 % mehr Schaden.', 'shadow', false),
  s('soulbind', 'Seelenbindung', 'Teilt erlittenen Schaden mit der gebundenen Seele.', 'spirit', false),
  s('taunt', 'Herausgefordert', 'Greift den Herausforderer an.', 'physical', false),
  s('curse', 'Verflucht', 'Erhält nur halb so viel Heilung.', 'shadow', false),
  s('invisible', 'Unsichtbar', 'Wird nicht bemerkt. Der erste Treffer ist sicher kritisch, 35 % stärker und beendet den Zustand.', 'shadow', true),
  s('invulnerable', 'Unverwundbar', 'Erleidet keinen Schaden.', 'spirit', true),
  s('haste', 'Eile', 'Bewegt sich 25 % und handelt 12 % schneller.', 'arcane', true),
  s('regen', 'Regeneration', 'Heilt über Zeit. Nur die stärkste Quelle wirkt.', 'spirit', true, 1, 0.5),
  s('fortify', 'Unerschütterlich', 'Erleidet halben Schaden.', 'physical', true),
  s('cold', 'Kälte', 'Steigt fern von Feuern. Ab Stufe 3 kommt Ausdauer 30 % langsamer zurück, ab Stufe 4 gehst du 12 % langsamer, auf Stufe 5 verlierst du Leben.', 'ice', false, 5),
  s('warm', 'Aufgewärmt', 'Verursacht 12 % mehr Schaden und friert nicht.', 'fire', true),
  /* nur hinter der vereisten Tür der Köhler */ ...(DOORS_READY ? [{ ...s('breathless', 'Atemnot', 'Verliert im Rauch Leben, und die Ausdauer kommt nicht zurück.', 'shadow', false), icon: 'smoke' }] : []),
  s('empower', 'Ermächtigt', 'Verursacht 30 % mehr Schaden.', 'arcane', true),
  s('enrage', 'Raserei', 'Verursacht 25 % mehr Schaden.', 'fire', true),
);
