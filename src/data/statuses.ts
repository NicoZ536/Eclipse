import type { StatusDef } from '../contracts/defs';
import { Statuses, reg } from '../sim/registry';
const s = (id: StatusDef['id'], name: string, desc: string, element: StatusDef['element'], good: boolean, maxStacks = 1, tick = 0): StatusDef => ({ id, name, desc, icon: id, element, good, maxStacks, tick });
reg(Statuses,
  s('burn', 'Verbrennung', 'Erleidet Feuerschaden über Zeit.', 'fire', false, 5, 0.5), s('chill', 'Unterkühlt', 'Verlangsamt; friert bei voller Stapelzahl ein.', 'ice', false, 4),
  s('freeze', 'Eingefroren', 'Handlungsunfähig; schwere Treffer zerschmettern.', 'ice', false), s('shock', 'Elektrisiert', 'Blitztreffer springen über.', 'lightning', false, 3),
  s('wet', 'Durchnässt', 'Anfällig für Blitz und Frost.', 'ice', false), s('weaken', 'Geschwächt', 'Verursacht 25 % weniger Schaden.', 'shadow', false),
  s('mark', 'Markiert', 'Erleidet 20 % mehr Schaden.', 'shadow', false), s('poison', 'Vergiftet', 'Erleidet Giftschaden über Zeit.', 'poison', false, 8, 0.6), s('bleed', 'Blutung', 'Erleidet körperlichen Schaden über Zeit.', 'physical', false, 5, 0.6),
  s('stun', 'Betäubt', 'Handlungsunfähig.', 'physical', false), s('root', 'Festgesetzt', 'Kann sich nicht bewegen.', 'physical', false), s('slow', 'Verlangsamt', 'Bewegt sich langsamer.', 'physical', false),
  s('silence', 'Verstummt', 'Kann keine Fähigkeiten einsetzen.', 'shadow', false), s('vulnerable', 'Verwundbar', 'Erleidet 25 % mehr Schaden.', 'shadow', false), s('soulbind', 'Seelenbindung', 'Teilt erlittenen Schaden.', 'spirit', false),
  s('taunt', 'Herausgefordert', 'Greift den Herausforderer an.', 'physical', false), s('curse', 'Verflucht', 'Erhält nur halbe Heilung.', 'shadow', false),
  s('invisible', 'Unsichtbar', 'Wird von Gegnern nicht wahrgenommen.', 'shadow', true), s('invulnerable', 'Unverwundbar', 'Erleidet keinen Schaden.', 'spirit', true), s('haste', 'Eile', 'Bewegt sich schneller.', 'arcane', true),
  s('regen', 'Regeneration', 'Heilt über Zeit.', 'spirit', true, 3, 0.5), s('fortify', 'Unerschütterlich', 'Erleidet halben Schaden.', 'physical', true), s('empower', 'Ermächtigt', 'Verursacht 30 % mehr Schaden.', 'arcane', true), s('enrage', 'Raserei', 'Verursacht 25 % mehr Schaden.', 'fire', true),
);
