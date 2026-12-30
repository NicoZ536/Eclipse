import { ITEM_BASES, SLOT_NAME } from '../../../data/items/bases';
import { GLYPHS } from '../../../ui/icons/glyphs';
import { iconSvg } from '../../../ui/icons/icon';
import type { Kit } from '../../game/kit';

export interface SkillPart {
  /** Waffen des Spiels, aus denen eine eigene ihre Gestalt nimmt */ weapons(): { id: string; name: string; type: string; kind: string; cls: string; level: number }[]; kinds(): { key: string; name: string; light: string; heavy: string }[]; icons(): string[]; icon(id: string): string; abilityName(id: string): string;
  /** Löst eine Fähigkeit am Helden aus, bei einer für Gegner am nächsten Gegner. Text = warum es nicht ging */ fire(id: string, foe: boolean): string | null;
}
interface Ai { cast(id: number, ability: string, at: { x: number; z: number; id?: number } | null, force: boolean): string | null }
export default (kit: Kit): SkillPart => ({
  weapons: () => ITEM_BASES.filter((b) => b.slot === 'weapon' && b.weapon && !b.id.startsWith('x_')).map((b) => ({ id: b.id, name: b.name, type: b.weapon!, kind: b.kind, cls: b.classId ?? '', level: b.minLevel })),
  kinds: () => kit.registry.Classes.all().flatMap((c) => c.weapons.map((w) => ({ key: `${c.id}/${w.type}`, name: `${w.name} (${c.name})`, light: w.light, heavy: w.heavy }))),
  icons: () => Object.keys(GLYPHS), icon: (id) => iconSvg(id), abilityName: (id) => kit.registry.Abilities.find(id)?.name || SLOT_NAME[id as keyof typeof SLOT_NAME] || id,
  fire(id, foe) {
    const w = kit.world, me = w?.actor(kit.session?.localId ?? 0); if (!w || !me) return 'Dafür muss eine Szene laufen. Starte oben eine.'; const near = w.state.actors.filter((a) => a.team === 'foes' && !a.dead).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], ai = kit.part<Ai>('ai');
    if (foe) return near ? ai.cast(near.id, id, { x: me.x, z: me.z, id: me.id }, true) : 'Hier steht kein Gegner, der sie benutzen könnte. Setze einen.'; const far = near && Math.hypot(near.x - me.x, near.z - me.z) < 16 ? near : null; return ai.cast(me.id, id, far ? { x: far.x, z: far.z, id: far.id } : { x: me.x + Math.sin(me.facing) * 4, z: me.z + Math.cos(me.facing) * 4 }, true);
  },
});
