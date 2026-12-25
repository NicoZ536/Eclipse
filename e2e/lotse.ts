/** Derselbe Laufbot für Welten, die im Browser laufen (allein begonnener Auftrag). Wird als Ganzes in die Seite gesetzt; kapitel-gemeinsam.mjs baut ihn. */
import type { DialogSpec } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { quiet } from '../src/sim/world/quiet';
import { act, hearth, helm } from '../tests/world.bot';

/** Beantwortet das offene Fenster. Aus dem Zustand gelesen, nicht aus den Ereignissen: Geht es in einem Tick auf, den die laufende Sitzung zwischendurch rechnet, holt sie das Ereignis ab. Dann bliebe es offen, nie kehrte Ruhe ein, und der Bot liefe bis zum Sieg durch. */
function answer(w: World, id: number) {
  const open = w.mem.dialogLines?.[id]?.open?.spec as DialogSpec | undefined; if (!open || !w.mem.dialogs?.[`${id}:${open.id}`]) return;
  w.command(id, { cmd: 'dialog', dialogId: open.id, option: open.kind === 'boon' ? open.options[0]!.id : w.state.run.quest?.kind === 'door' && open.id.startsWith('door_') && !open.options[0]!.disabled ? 'enter' : 'close' });
}

/** Spielt bis `parts` Ziele erledigt sind und ringsum Ruhe herrscht. Boss: bis so viele Räume geräumt sind, spätestens aber kurz vor seiner Lichtung. Einen Hinterhalt
 * löst nur aus, wer durch die Mitte geht; wer am Rand vorbeiläuft, steht auch mit einem einzigen geräumten Raum vor ihm. */
async function solo(w: World, id: number, parts: number): Promise<boolean> {
  const me = w.actor(id)!, skip = new Set<number>(), bowls = new Set<number>(), { run } = w.state, lair = run.quest!.kind === 'boss' ? w.map.rooms.find((r) => r.type === 'boss') : undefined;
  const far = () => (run.quest!.kind !== 'boss' ? run.quest!.done >= parts : run.cleared.length >= parts || (run.cleared.length > 0 && !!lair && !w.actor(run.bossId) && Math.hypot(me.x - lair.x, me.z - lair.z) < lair.r + 12)), done = () => far() && quiet(w);
  for (let n = 0; n < 60_000 && run.phase === 'active' && !done(); n++) {
    me.hp = me.stats.maxHp; for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= 0.35; e.hp *= 0.35; }
    if (!helm(w, [me])) act(w, me, true, false, false, skip); hearth(w, me, [], bowls); w.step(); w.drain(); answer(w, id);
    if (n % 300 === 0) await new Promise((r) => setTimeout(r));
  }
  w.inputs.set(id, { seq: 0, mx: 0, mz: 0, aimX: me.x, aimZ: me.z, buttons: 0, targetId: 0 }); return done();
}
(globalThis as unknown as { __solo: typeof solo }).__solo = solo;
