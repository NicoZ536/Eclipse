import { LATEST_NOTE } from '../data/patchnotes';
import type { CharacterSave, ProfileSave, SettingsSave, WorldSave } from '../contracts/meta';
import { PLAIN_SAVE } from '../contracts/meta';
import type { ClassId } from '../contracts/ids';
import { Classes } from '../sim/registry';
import { generateItem } from '../data/items';
import { Rng, hashString } from '../core/rng';
import { curveMark, pace } from '../data/pace';
import { newId } from './common';

export const defaultSettings = (): SettingsSave => ({
  quality: 'auto', showFps: false, volume: { master: 0.8, music: 0.7, sfx: 0.8, voice: 0.9, ambience: 0.7 }, muted: false,
  keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Mouse0', heavy: 'KeyC', guard: 'Mouse2', dodge: 'Space', sprint: 'ShiftLeft', ability1: 'KeyQ', ability2: 'KeyE', ability3: 'KeyR', ability4: 'KeyF', ultimate: 'KeyV', interact: 'KeyG', potion: 'Digit1', special: 'Digit2', inventory: 'Tab', character: 'KeyK', map: 'KeyM', menu: 'Escape', lockTarget: 'KeyT', ping: 'Mouse1', friends: 'KeyO', chat: 'Enter', quickchat: 'KeyX' },
  keySet: 1, targetMode: 'smart', autoAim: true, shake: 1, damageNumbers: true, cameraZoom: 1, cameraYaw: 0, touch: { scale: 1, opacity: 0.85, mirrored: false, floatingStick: true }, reducedMotion: false, companion: 'c_guardian', signalingUrl: '',
});
export const newWorld = (): WorldSave => ({
  resources: { gold: 0, essence: 0, shards: 0, moonwood: 0, valtherite: 0, tidepearl: 0, emberglass: 0, voidcore: 0, wintersilver: 0, sunglass: 0, seaamber: 0, dawnamber: 0, bellbrass: 0 },
  hub: { buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, sanctuary: {}, market: { seed: 1, items: [] } },
  story: { flags: {}, lore: [], bosses: {}, unlockedRegions: ['woods'], unlockedDifficulties: ['wanderer'], goals: [], ...(pace().chapters ? { chapters: {} } : {}) },
});
export const newProfile = (): ProfileSave => ({
  version: PLAIN_SAVE, createdAt: Date.now(), updatedAt: Date.now(), characters: [], activeCharacter: null, ...newWorld(),
  settings: { ...defaultSettings(), notesSeen: LATEST_NOTE /* wer neu beginnt, hat nichts verpasst */ },
});
/** Zugaben zum Spielbeginn aus dem Inhaltspaket (src/pack/sim/gameplay.ts); im Spiel ohne Paket immer null */
export const GIFT: { hero: ((c: CharacterSave) => void) | null; world: ((w: WorldSave) => void) | null } = { hero: null, world: null };
/** Neuer Charakter mit gewöhnlicher, je Klasse fester Startwaffe; die vier Startfähigkeiten sind sofort nutzbar. */
export function newCharacter(name: string, classId: ClassId): CharacterSave {
  const c = Classes.get(classId), weapon = generateItem(new Rng(hashString(classId)), { itemLevel: 1, classId, slot: 'weapon', weapon: c.weapons[0]!.type, rarity: 'common' }); weapon.isNew = false; weapon.uid = newId();
  const unlockedAbilities = [...new Set([...c.startAbilities, ...c.abilities.filter((a) => a.level <= 1).map((a) => a.id), c.ultimate])];
  const hero: CharacterSave = {
    id: newId(), name, classId, createdAt: Date.now(), playTime: 0, level: 1, xp: 0, ...curveMark(), attributes: { ...c.startAttributes }, attributePoints: 0, talents: {}, talentPoints: 0, unlockedAbilities,
    loadout: { abilities: [...c.startAbilities], ultimate: c.ultimate, special: null }, equipment: { weapon }, inventory: [], tint: c.color, stats: { kills: 0, bosses: 0, runs: 0, victories: 0, deaths: 0 }, pity: 0,
  };
  GIFT.hero?.(hero); return hero;
}
