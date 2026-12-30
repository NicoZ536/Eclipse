import type { ClassId } from '../../../../contracts/ids';
import type { ProfileSave } from '../../../../contracts/meta';
import type { PlayerSetup } from '../../../../contracts/sim';
import { newCharacter, newProfile } from '../../../../meta/profile';

/** Frischer Held, bei jedem Lauf derselbe: Prüfungen dürfen nicht davon abhängen, womit gerade gespielt wird. */
export function profileFor(cls: ClassId, level: number): ProfileSave { const p = newProfile(), c = newCharacter('Prüfer', cls); c.id = 'pruefer'; c.createdAt = 0; c.level = level; p.characters = [c]; p.activeCharacter = c.id; return p; }
export function stronger(s: PlayerSetup, k: number): PlayerSetup { const o = structuredClone(s); if (k !== 1) { o.stats.power *= k; o.stats.maxHp *= k; } return o; }
