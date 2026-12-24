import type { ClassDef } from '../contracts/defs';
import type { StatBlock } from '../contracts/sim';
import type { WeaponType } from '../contracts/ids';
import { Classes, reg } from '../sim/registry';
import { pace } from './pace';

const base = (o: Partial<StatBlock>): StatBlock => ({ maxHp: 200, maxEnergy: 100, maxStamina: 100, hpRegen: 1, energyRegen: 6, staminaRegen: 26, power: 20, armor: 20, critChance: 0.06, critDamage: 1.6, attackSpeed: 1, moveSpeed: 5.4, cdr: 0, healPower: 1, lifesteal: 0, elem: { physical: 0, fire: 0, ice: 0, lightning: 0, shadow: 0, arcane: 0, poison: 0, spirit: 0 }, resist: 0.05, ...o });
const wp = (type: WeaponType, name: string, desc: string): ClassDef['weapons'][number] => ({ type, name, desc, light: `${type}_l1`, heavy: `${type}_h` });
type Part = Omit<ClassDef, 'abilities' | 'ultimates'> & { /** weitere Fähigkeiten, Freischaltung auf Level 4, 8, 13, 18 */ later: [string, string, string, string]; /** zweite Ultimate, Level 12 */ ultimate2: string };
const LATER = [4, 8, 13, 18];
const cls = ({ later, ultimate2, ...o }: Part): ClassDef => ({
  ...o, abilities: [...o.startAbilities.map((id) => ({ id, level: 1 })), ...later.map((id, i) => ({ id, level: LATER[i]! }))],
  ultimates: [{ id: o.ultimate, level: 1 }, { id: ultimate2, level: 12 }],
});

reg(Classes,
  cls({ id: 'guardian', name: 'Der Wächter', title: 'Schild der Gruppe', role: 'Nahkampf · Verteidigung · Kontrolle',
    desc: 'Steht ganz vorn, hält Angriffe auf und schützt Verbündete. Standhaft: Leichte Treffer geben Ausdauer zurück, Paraden heilen 4 % des Lebens.', lore: 'Früher hat er Reisende auf der Straße beschützt. Jetzt beschützt er seine Freunde.',
    primary: 'strength', base: base({ maxHp: 280, armor: 45, moveSpeed: 5.1 }), perLevel: { maxHp: 26, power: 2.2, armor: 4 }, startAttributes: { strength: 12, dexterity: 6, intelligence: 4, vitality: 12 },
    startAbilities: ['shield_bash', 'earthsplitter', 'unyielding', 'challenge'], later: ['iron_charge', 'warding_banner', 'oath_link', 'judgement_leap'], ultimate: 'bulwark', ultimate2: 'wrath_of_oath',
    weapons: [wp('sword_shield', 'Schwert und Schild', 'Ausgewogen. Blockt am besten und wirft parierte Geschosse zurück.'), wp('hammer', 'Zweihandhammer', 'Langsam, aber gewaltig. Bricht jede Haltung.'), wp('greatsword', 'Großschwert', 'Weite Schwünge und ein Ausfall durch ganze Reihen.')], color: '#6f8fd8', difficulty: 1 }),
  cls({ id: 'shade', name: 'Der Schattenläufer', title: 'Schnell und lautlos', role: 'Beweglichkeit · Kritischer Schaden',
    desc: 'Greift schnell von hinten an und verschwindet wieder. Lautlos: 20 % mehr Schaden in den Rücken, kritische Treffer geben Energie.', lore: 'Er war Kundschafter und kann sich an jedem Verlorenen vorbeischleichen.',
    primary: 'dexterity', base: base({ maxHp: 180, armor: 18, critChance: 0.14, critDamage: 1.8, attackSpeed: 1.15, moveSpeed: 6, power: 17, energyRegen: 7 }), perLevel: { maxHp: 16, power: 2.1, armor: 2 }, startAttributes: { strength: 6, dexterity: 14, intelligence: 5, vitality: 9 },
    startAbilities: ['shadowstrike', 'deathblades', 'miststep', 'markprey'], later: ['venom_fan', 'shadow_snare', 'blade_storm', 'execution'], ultimate: 'dance_of_darkness', ultimate2: 'night_of_knives',
    weapons: [wp('daggers', 'Zwei Dolche', 'Rasend schnell, kurze Reichweite, verursacht Blutung.'), wp('shortsword', 'Kurzschwert', 'Präzise Stiche und ein Ausfall durch das Ziel hindurch.'), wp('shadowblades', 'Schattenklingen', 'Schattenschaden mit mehr Reichweite. Die Sicheln schwächen Gegner.')], color: '#8a5bd6', difficulty: 3 }),
  cls({ id: 'arcanist', name: 'Der Arkanist', title: 'Kennt alle Elemente', role: 'Magie · Fernkampf · Fläche',
    desc: 'Verbindet Frost, Feuer und Leere zu starken Kombinationen. Resonanz: Wechselst du das Element, ist der Treffer 12 % stärker und gibt Energie.', lore: 'Sie hat das Zaubern aus Büchern gelernt und dabei nur zweimal das Dach angezündet.',
    primary: 'intelligence', base: base({ maxHp: 165, armor: 12, maxEnergy: 130, energyRegen: 9, power: 22, resist: 0.12 }), perLevel: { maxHp: 14, maxEnergy: 3, power: 2.5, armor: 1.5 }, startAttributes: { strength: 4, dexterity: 7, intelligence: 15, vitality: 8 },
    startAbilities: ['arcane_missiles', 'frost_nova', 'void_rift', 'flame_circle'], later: ['chain_lightning', 'phase_step', 'sky_tear', 'starfall'], ultimate: 'eclipse_nova', ultimate2: 'absolute_zero',
    weapons: [wp('staff', 'Magischer Stab', 'Gerade Geschosse und ein durchdringender Strahl.'), wp('runefocus', 'Runenfokus', 'Schnelle, zielsuchende Blitzfunken, die elektrisieren.'), wp('crystal', 'Arkaner Kristall', 'Langsame Ladungen, die ganze Gruppen treffen.')], color: '#4fb3ff', difficulty: 2 }),
  cls({ id: 'soulcaller', name: 'Der Seelenrufer', title: 'Freund der Geister', role: 'Unterstützung · Beschwörung · Heilung',
    desc: 'Ruft Geister, bindet Seelen und hält die Gruppe am Leben. Geleit: Tötest du einen Gegner, heilt das nahe Verbündete um 2,5 % ihres Lebens.', lore: 'Er kann mit Geistern reden. Die meisten helfen gern, wenn man sie nett fragt.',
    primary: 'intelligence', base: base({ maxHp: 190, armor: 16, maxEnergy: 120, energyRegen: 8, healPower: 1.15, power: 18, resist: 0.1 }), perLevel: { maxHp: 18, maxEnergy: 3, power: 2.1, armor: 2 }, startAttributes: { strength: 5, dexterity: 6, intelligence: 13, vitality: 10 },
    startAbilities: ['soul_spark', 'spirit_guardian', 'soul_bind', 'life_return'], later: ['lament', 'soul_well', 'grave_grasp', 'soul_exchange'], ultimate: 'army_of_lost', ultimate2: 'requiem',
    weapons: [wp('soulstaff', 'Seelenstab', 'Schnelle Geisterstrahlen. Die schwere Woge heilt Verbündete.'), wp('totem', 'Beschwörungsfokus', 'Nahkampf. Beschworene Geister sind 25 % stärker.'), wp('cursedbook', 'Verfluchtes Buch', 'Zielsuchende Buchseiten, die schwächen und verfluchen.')], color: '#4fe0b0', difficulty: 2 }),
);

// Schattenläufer und Arkanist hängen am Tempo (data/pace.ts): Mit den Kapiteln kommen sie zäher daher.
{
  const shade = Classes.get('shade'), { base: b, perLevel: up, desc } = shade;
  Object.defineProperties(shade, {
    base: { enumerable: true, get: () => ({ ...b, lifesteal: pace().shade.lifesteal }) }, perLevel: { enumerable: true, get: () => ({ ...up, maxHp: pace().shade.hp }) },
    desc: { enumerable: true, get: () => `${desc.slice(0, -1)}${pace().shade.note}.` },
  });
  const arcanist = Classes.get('arcanist'), grow = arcanist.perLevel; Object.defineProperty(arcanist, 'perLevel', { enumerable: true, get: () => ({ ...grow, maxHp: pace().arcanist.hp }) });
}
