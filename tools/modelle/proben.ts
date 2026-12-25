/** Die Prüfmodelle samt den Angaben, die auch ein echtes Generatormodell bräuchte */
import type { Probe } from './pruefmodelle';

const GUARDIAN: Probe = {
  tint: '#2f5fb0', leave: ['wpnR', 'wpnL'],
  settings: { kind: 'figure', id: 'guardian', facing: '-x', look: { weapon: 'sword_shield', armorTier: 2 }, areas: [{ color: '#4565a0', within: 0.13, tint: 0.95, tones: 2 }, { color: '#bea578', within: 0.06, metal: 0.8, tones: 2 }, { color: '#d0c8b8', within: 0.14, metal: 0.42, tones: 3 }] },
};
export const PROBES: Record<string, Probe> = {
  /** Held aus Einzelteilen, ohne Waffe: Die zeichnet weiter das Spiel */ guardian: GUARDIAN,
  /** derselbe als eine geschlossene Haut, wie Generatoren sie liefern */ guardian_guss: { ...GUARDIAN, cast: true },
  /** Gegner samt Waffe */ cursed_knight: { settings: { kind: 'figure', id: 'cursed_knight', facing: '-x' } },
  /** Vierbeiner mit vollständigem Skelett */ hund: { rig: {}, cast: true, settings: { kind: 'figure', id: 'ice_hound', facing: '+x' } },
  /** … mit lückenhaftem: Vorderbein und Schwanz fehlen, ein Bein heißt falsch, namenlose Knochen dazwischen */ hund_luecken: { rig: { missing: ['frontL', 'tail'], unnamed: ['backL', 'frontR'], rename: { 'tripo::1_Right_Limb_0': 'tripo::0_Left_Limb_0', 'tripo::1_Right_Limb_1': 'tripo::0_Left_Limb_1' } }, cast: true, settings: { kind: 'figure', id: 'ice_hound', facing: '+x' } },
  /** … mit langen Beinen */ hund_lang: { rig: { legs: 1.35 }, cast: true, settings: { kind: 'figure', id: 'ice_hound', facing: '+x', height: 1.6 } },
  /** Zweibeiner mit Armen auf 45° */ ritter: { rig: {}, cast: true, settings: { kind: 'figure', id: 'cursed_knight', facing: '+x' } },
  /** Held in T-Pose, kurze Beine, lange Arme, ohne Waffe */ held: { rig: { arms: 85, legs: 0.85, reach: 1.15 }, cast: true, tint: '#2f5fb0', leave: ['wpnR', 'wpnL'], settings: { ...GUARDIAN.settings, facing: '+x' } },
  /** Waffe */ schwert: { wield: 'weapon=greatsword&gear=weapon:w_greatsword_judge', settings: { kind: 'item', id: 'w_greatsword_judge', facing: '-x' } },
  /** Requisite */ brunnen: { settings: { kind: 'prop', id: 'well', facing: '-x', areas: [{ box: [[-2, 1.3, -2], [2, 4, 2]], surf: 'wood', tones: 4 }], } },
};
