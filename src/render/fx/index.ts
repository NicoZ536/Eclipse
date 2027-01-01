import { finishSteps, type Steps } from '../figures/core/tables';
import type { Fx, FxCtx, FxModule } from './types';
import { createKit } from './kit';
import { createEventFx } from './events';
import { createTelegraphs } from './telegraphs';
import { createZones } from './zones';
import { zoneSteps } from './zonesModels';
import { createProjectiles } from './projectiles';
import { shotSteps } from './projectilesModels';
import { createLoot, lootParts } from './loot';
import { createRings } from './rings';
import { createHearts } from './hearts';
import { createAim } from './aim';
export type { Fx, FxCtx } from './types';
/** Projektile, Zonen, Telegraphen, Partikel, Beute: setzt die Effektmodule auf gemeinsamen Zeichenwerkzeugen zusammen. */
export function createFx(ctx: FxCtx): Fx { return finishSteps(fxSteps(ctx)); }
/** Dasselbe in Schritten: Rund hundert kleine Modelle entstehen dabei. Bricht jemand ab, verschwindet das Halbfertige aus der Szene. */
export function* fxSteps(ctx: FxCtx): Steps<Fx> {
  const k = createKit(ctx), mods: FxModule[] = []; let whole = false; yield;
  try {
    mods.push(createEventFx(k)); yield; mods.push(createTelegraphs(k)); yield; mods.push(createZones(k, yield* zoneSteps())); yield; mods.push(createProjectiles(k, yield* shotSteps())); yield; mods.push(createLoot(k, yield* lootParts(ctx))); yield;
    mods.push(createRings(k)); mods.push(createHearts(k)); mods.push(createAim(k)); whole = true;
  } finally { if (!whole) { for (const m of mods) m.dispose(); k.dispose(); } }
  return { levelUp(id) { for (const m of mods) m.levelUp?.(id); }, handle(e, s) { for (const m of mods) m.handle?.(e, s); }, update(dt, real, cam) { const s = real && k.seen ? k.seen(real) : real; for (const m of mods) m.update?.(dt, s, cam); k.update(dt, cam, s); }, reset() { for (const m of mods) m.reset?.(); k.reset(); }, dispose() { for (const m of mods) m.dispose(); k.dispose(); } };
}
