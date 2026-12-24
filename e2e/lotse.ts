/** Derselbe Laufbot für Welten, die im Browser laufen (allein begonnener Auftrag). Wird als Ganzes in die Seite gesetzt; kapitel-gemeinsam.mjs baut ihn. */
import type { World } from '../src/sim/World';
import { quiet } from '../src/sim/world/quiet';
import { act } from '../tests/world.bot';

/** Spielt bis `parts` Ziele erledigt sind (Boss: bis so viele Räume geräumt sind) und ringsum Ruhe herrscht. */
async function solo(w: World, id: number, parts: number): Promise<boolean> {
  const me = w.actor(id)!, skip = new Set<number>(), { run } = w.state, /** Gebiete nach dem Ende: mit Anfängerausrüstung nicht zu schaffen, siehe dienst.ts */ late = ['frostcrown', 'lightsands'].includes(w.state.spec.regionId), thin = late ? 0.05 : 0.35, done = () => (run.quest!.kind === 'boss' ? run.cleared.length : run.quest!.done) >= parts && quiet(w);
  for (let n = 0; n < 60_000 && run.phase === 'active' && !done(); n++) {
    me.hp = me.stats.maxHp; if (late) w.status(me, 'invulnerable', 0.3); for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= thin; e.hp *= thin; }
    act(w, me, true, false, false, skip); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : 'close' });
    if (n % 300 === 0) await new Promise((r) => setTimeout(r));
  }
  w.inputs.set(id, { seq: 0, mx: 0, mz: 0, aimX: me.x, aimZ: me.z, buttons: 0, targetId: 0 }); return done();
}
(globalThis as unknown as { __solo: typeof solo }).__solo = solo;
