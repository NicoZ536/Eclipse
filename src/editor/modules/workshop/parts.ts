/** Teile der Figur auf der Bühne (modules/parts): Was hier geändert wird, gilt für jede Figur dieser Art. */
import { partsDesk, type PartsDesk } from '../parts/desk';
import { lastingSeat } from '../parts/seats';
import type { Desk } from './desk';

/** Setzt die offene Figur an den Tisch für Teile und steht auf, wenn etwas anderes auf die Bühne kommt */
export function joinParts(desk: Desk): PartsDesk {
  const { ctx } = desk, table = partsDesk(ctx), sit = () => {
    const f = desk.figure, rig = desk.open && f && ctx.game.kit ? desk.part.rig() : null; if (!f || !rig) { table.rise('bench:'); return; }
    table.sit(lastingSeat(ctx, table, { key: `bench:${f.id}`, figure: rig.model.key.split('|')[0]!, fig: () => (ctx.game.kit ? desk.part.rig() : null) }));
  };
  desk.bus.on('open', sit); desk.bus.on('view', sit); return table;
}
