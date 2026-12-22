import { BTN } from '../../contracts/sim';
import type { World } from '../World';
import { Abilities, Classes } from '../registry';
import { canCast } from './actions';

const BUFFER = 0.22;
/** Übersetzt Spielereingaben in Absichten: Flankenerkennung, Eingabepuffer, Angriffsketten. */
export function controlPlayers(w: World, _dt: number) {
  for (const a of w.state.actors) {
    if (a.kind !== 'player') continue;
    const inp = w.inputs.get(a.id); const i = a.intent; i.cast = null; i.dodge = false;
    if (!inp || a.dead || a.downed) { i.mx = i.mz = 0; i.guard = i.sprint = false; a.mem.prev = inp?.buttons ?? 0; continue; }
    const prev: number = a.mem.prev ?? 0, b = inp.buttons, down = b & ~prev; a.mem.prev = b;
    const l = Math.hypot(inp.mx, inp.mz), n = l > 1 ? 1 / l : 1;
    i.mx = inp.mx * n; i.mz = inp.mz * n; i.speed = 1; i.face = null; i.aimX = inp.aimX; i.aimZ = inp.aimZ; i.targetId = inp.targetId;
    i.sprint = !!(b & BTN.sprint); i.guard = !!(b & BTN.guard);
    const su = a.setup!, wp = Classes.get(su.classId).weapons.find((x) => x.type === su.weapon) ?? Classes.get(su.classId).weapons[0]!;
    let want: string | null = null;
    if (down & BTN.dodge) want = 'dodge';
    else if (down & BTN.ult) want = su.ultimate;
    else if (down & BTN.a1) want = su.abilities[0]; else if (down & BTN.a2) want = su.abilities[1]; else if (down & BTN.a3) want = su.abilities[2]; else if (down & BTN.a4) want = su.abilities[3];
    else if (down & BTN.heavy) want = wp.heavy;
    else if (down & BTN.attack || (b & BTN.attack && !a.action)) want = 'light';
    if (want) { a.mem.buf = want; a.mem.bufT = w.state.time; }
    if ((down & BTN.potion) && a.potions > 0 && a.hp < a.stats.maxHp) { a.potions--; w.heal(a, a, a.stats.maxHp * 0.4); w.emit({ type: 'fx', fx: 'potion', x: a.x, z: a.z, r: 1, element: 'spirit' }); }
    if (!a.mem.buf || w.state.time - a.mem.bufT > BUFFER) { a.mem.buf = null; continue; }
    const act = a.action;
    if (a.mem.buf === 'dodge') { if (!act || act.phase !== 'active' || act.id === 'hit') { i.dodge = true; a.mem.buf = null; } continue; }
    if (act && (act.phase !== 'recover' || act.id === 'stagger' || act.id === 'dodge')) continue;
    let id: string = a.mem.buf;
    if (id === 'light') { const cur = act ? Abilities.find(act.id) : a.mem.lastLight && w.state.time - a.mem.lastLightT < 0.5 ? Abilities.find(a.mem.lastLight) : undefined; id = cur?.slot === 'light' && cur.next ? cur.next : wp.light; }
    const why = canCast(w, a, Abilities.get(id)); a.mem.buf = null;
    if (why !== 'ok') { w.emit({ type: 'denied', playerId: a.id, reason: why }); continue; }
    if (Abilities.get(id).slot === 'light') { a.mem.lastLight = id; a.mem.lastLightT = w.state.time + Abilities.get(id).windup + Abilities.get(id).active; }
    i.cast = id;
  }
}
