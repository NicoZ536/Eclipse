/** Funde der Unterstadt und Osrics. Sie gehören zu ihrer Etappe: Solange der Schalter aus ist, gibt es sie nirgends, auch nicht im Verzeichnis der Funde. */
import type { ItemBase } from './bases';
import { UNDERCITY_READY } from '../stages';
import { jewels } from './jewelry';
import { amulet } from './looks/jewels';
import { mark } from './looks/marks';
import { group, horn } from './looks/solids';
import { piece, worn } from './relics';
import { family, familyBases } from './wardrobe';

const build = (): ItemBase[] => [
  ...familyBases(family('delver', 'heavy', 'undercity', { crest: 'pitcap', shoulder: 'plain', chest: 'straps', mark: 'hand', glove: 'wraps', leg: 'greaves', boot: 'plates', flair: 'stubs' }, { vitality: 0.6, strength: 0.4 }, [['Grubenhelm', 'm'], ['Grubenpanzer', 'm'], ['Grabefäuste', 'p'], ['Stollenschienen', 'p'], ['Grubenstiefel', 'p']], { tint: { cloth: '#8a6a48' } })),
  ...familyBases(family('quietfolk', 'cloth', 'undercity', { crest: 'blindfold', shoulder: 'drape', chest: 'threads', mark: 'bell', glove: 'mittens', leg: 'blanket', boot: 'felt', flair: 'stubs' }, { healPower: 0.5, energyRegen: 0.5 }, [['Augentuch', 'n'], ['Deckenmantel', 'm'], ['Tastfäustlinge', 'p'], ['Deckenrock', 'm'], ['Leisetreter', 'p']], { tint: { cloth: '#5e7280' } })),
  ...jewels([['cellarkey', 'Kellerschlüssel', 'm', 'undercity', { armor: 0.6, cdr: 0.5 }, 'cord', 'bare', 'key'], ['lastcandle', 'Letzte Kerze', 'f', 'undercity', { healPower: 0.7, elem_fire: 0.4 }, 'cord', 'vial', 'sun']], [['digger', 'Gräberring', 'm', 'undercity', { strength: 0.6, vitality: 0.4 }, 'twist', 'signet', 'hand'], ['toll', 'Glockenring', 'm', 'councilman', { elem_spirit: 0.6, critDamage: 0.4 }, 'wide', 'signet', 'bell']]),
  worn('boots', 'felt_soles', 'Filzsohlen', 'p', 'undercity', 'light', { armor: 0.75, moveSpeed: 0.3, critDamage: 0.3 }, { boot: 'felt', flair: 'ribbon', tint: { cloth: '#7a6a52' } }),
  worn('helm', 'crier_hat', 'Wenzels Federhut', 'm', 'undercity', 'light', { armor: 0.8, elem_spirit: 0.5 }, { crest: 'brim', tint: { cloth: '#b98a3a' } }, [horn([[0.1, 0.12, 0.02], [0.2, 0.34, -0.08], [0.16, 0.46, -0.28]], 0.03, 'bone'), horn([[0.1, 0.12, -0.02], [0.24, 0.26, -0.12], [0.24, 0.32, -0.3]], 0.024, 'cloth')]),
  piece('amulet', 'key_ring', 'Osrics Schlüsselbund', 'm', 'councilman', 'Amulett', { power: 0.5, armor: 0.5, strength: 0.3 }, 1.15, () => ({ main: [...amulet('links', 'bare', 'key'), group([0.09, -0.02, 0.02], [mark('key', 0.085, [0, -0.06, 0], 'steel')], [0, 0, 0.5]), group([-0.09, -0.02, 0.02], [mark('key', 0.075, [0, -0.06, 0], 'dark')], [0, 0, -0.5])] })),
];
export const UNDER_FINDS: ItemBase[] = UNDERCITY_READY ? build() : [];
