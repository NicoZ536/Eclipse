/** Derselbe Laufbot für Welten, die im Browser laufen (allein begonnener Auftrag). Wird als Ganzes in die Seite gesetzt; kapitel-gemeinsam.mjs baut ihn. */
import type { World } from '../src/sim/World';
import { quiet } from '../src/sim/world/quiet';
import { act, helm } from '../tests/world.bot';

/** Spielt bis `parts` Ziele erledigt sind (Boss: bis so viele Räume geräumt sind) und ringsum Ruhe herrscht. */
async function solo(w: World, id: number, parts: number): Promise<boolean> {
  const me = w.actor(id)!, skip = new Set<number>(), { run } = w.state, done = () => (run.quest!.kind === 'boss' ? run.cleared.length : run.quest!.done) >= parts && quiet(w);
  for (let n = 0; n < 60_000 && run.phase === 'active' && !done(); n++) {
    /* wie im Dienst: ohne Ausrüstung */ if (me.level > 26) me.stats.maxHp = Math.max(me.stats.maxHp, 9000); me.hp = me.stats.maxHp; for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= 0.35; e.hp *= 0.35; }
    act(w, me, true, false, false, skip); helm(w, [me]); w.step(); for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : 'close' });
    if (n % 300 === 0) await new Promise((r) => setTimeout(r));
  }
  w.inputs.set(id, { seq: 0, mx: 0, mz: 0, aimX: me.x, aimZ: me.z, buttons: 0, targetId: 0 }); return done();
}
(globalThis as unknown as { __solo: typeof solo }).__solo = solo;
