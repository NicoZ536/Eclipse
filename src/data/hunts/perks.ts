/**
 * Was Brannoc aus den eingeschmolzenen Gliedern nebenbei macht: je Glied ein kleines Stück, das nur auf Jagden hilft. So wird jede Jagd spürbar besser, ohne dass die Etappen danach leichter werden.
 * Gespeichert wird nichts: Es gilt, sobald der Merker des Glieds im Aufbau des Helden steht (sim/world/hunts/perks).
 */
import type { CaptainId } from '../../contracts/ids';
import type { RunEffectId } from '../../sim/world/effects';

export interface HuntPerk { icon: string; name: string; /** Wirkung in einem Satz, mit „du“ */ text: string; /** Laufeffekt vom Aufbruch an */ fx?: [RunEffectId, number]; /** eigene Regel */ rule?: 'boon' | 'potion' | 'nose' | 'shield' | 'mend' }
export const HUNT_PERKS: Record<CaptainId, HuntPerk> = {
  cap_houndmaster: { icon: 'mark', name: 'Hundemarke', text: 'Jede gelesene Spur schwächt den Hauptmann doppelt so stark.', rule: 'nose' },
  cap_banner: { icon: 'flag', name: 'Banner ohne Sonne', text: 'Jede Jagd beginnt für dich mit einem Segen.', rule: 'boon' },
  cap_shield: { icon: 'shield', name: 'Türangel', text: 'In jedem neuen Raum einer Jagd erhältst du einen Schild in Höhe von 10 % deines maximalen Lebens.', rule: 'shield' },
  cap_powder: { icon: 'fire', name: 'Zündring', text: 'Auf Jagden verursachst du 6 % mehr Schaden.', fx: ['w_might', 0.06] },
  cap_drummer: { icon: 'haste', name: 'Taktschläger', text: 'Auf Jagden greifst du 6 % schneller an und läufst etwas schneller.', fx: ['w_swift', 0.06] },
  cap_ferryman: { icon: 'potion', name: 'Ankerknoten', text: 'Jeder geräumte Raum einer Jagd heilt dich um 8 % deines maximalen Lebens.', rule: 'mend' },
  cap_chainer: { icon: 'chain', name: 'Offene Schelle', text: 'Auf Jagden hältst du mehr aus: +12 % Rüstung und +3 % Widerstand.', fx: ['w_ward', 0.06] },
  cap_watcher: { icon: 'eye', name: 'Fernrohrlinse', text: 'Auf Jagden steigt deine kritische Trefferchance um 4 %.', fx: ['w_focus', 0.04] },
  cap_surgeon: { icon: 'potion', name: 'Leere Flasche', text: 'Du hast auf jeder Jagd einen Trank mehr dabei.', rule: 'potion' },
  cap_twins: { icon: 'duo', name: 'Halbe Maske', text: 'Auf Jagden hast du 5 % Abklingzeitverkürzung.', fx: ['w_haste', 0.05] },
  cap_quarter: { icon: 'cold', name: 'Vierter Pelz', text: 'Auf Jagden hast du 8 % mehr maximales Leben.', fx: ['w_vigor', 0.08] },
};
