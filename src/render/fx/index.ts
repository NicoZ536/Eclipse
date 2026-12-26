import type { Fx, FxCtx, FxModule } from './types';
import { createKit } from './kit';
import { createEventFx } from './events';
import { createTelegraphs } from './telegraphs';
import { createZones } from './zones';
import { createProjectiles } from './projectiles';
import { createLoot } from './loot';
import { createRings } from './rings';
import { createHearts } from './hearts';
import { createAim } from './aim';
export type { Fx, FxCtx } from './types';
/** Projektile, Zonen, Telegraphen, Partikel, Beute: setzt die Effektmodule auf gemeinsamen Zeichenwerkzeugen zusammen. */
export function createFx(ctx: FxCtx): Fx {
  const k = createKit(ctx), mods: FxModule[] = [createEventFx(k), createTelegraphs(k), createZones(k), createProjectiles(k), createLoot(k), createRings(k), createHearts(k), createAim(k)];
  return { levelUp(id) { for (const m of mods) m.levelUp?.(id); }, handle(e, s) { for (const m of mods) m.handle?.(e, s); }, update(dt, s, cam) { for (const m of mods) m.update?.(dt, s, cam); k.update(dt, cam, s); }, reset() { for (const m of mods) m.reset?.(); k.reset(); }, dispose() { for (const m of mods) m.dispose(); k.dispose(); } };
}
