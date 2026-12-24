/**
 * Bergen: drei schwere Lasten zum Karren bringen. Wer trägt, geht langsamer und zieht Verfolger an. Zuschlagen oder Ausweichen legt die Last ab, so kann jeder
 * jederzeit kämpfen; danach hebt man sie wieder auf. Ist alles verladen, kommt der letzte Angriff auf den Karren.
 */
import type { Actor, Interactable } from '../../contracts/sim';
import type { EnemyId, PropKind } from '../../contracts/ids';
import { dist } from '../../core/math';
import { Enemies, Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { giveXp, healOrb, startFight } from '../../sim/world/api';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { QUEST_USE } from '../../sim/world/quests/use';
import { aid } from '../../sim/party';
import { breather, crew } from './crew';
import { everyone, fx, stalk } from '../events/kit';

/** So nah am Karren gilt die Last als verladen */ const LOAD = 3.2; /** Abstand der Verfolger in s, wie viele höchstens zugleich */ const PACK = 21, HUNTERS = 5;
interface Salvage { cart: { x: number; z: number } | null; /** Zeit bis zum nächsten Rudel */ pack: number; hunters: number[]; told: boolean; last: boolean }
/** Wohin die Lasten kommen: ein Karren oder das, was der Auftragstext nennt */
const cartOf = (w: World) => textOf(w)?.cart ?? { look: 'cart' as const, to: 'Zum Karren damit' };
/** Höhe der Ladefläche */ const BED: Partial<Record<PropKind, number>> = { cart: 1.02, sled: 0.44, sledge: 0.72, boat: 0.5 }; /** Drehung des Karrens */ const TURN = 0.6;
/** Die verladene Last liegt sichtbar auf: So sieht man, wie viele noch fehlen. */
function stow(w: World, i: Interactable, n: number, cart: { x: number; z: number }) { const at = (n - 1) * 0.62; i.x = cart.x + Math.sin(TURN) * at; i.z = cart.z + Math.cos(TURN) * at; i.rot = TURN; i.data.y = BED[cartOf(w).look] ?? 0.5; i.state = 2; i.prompt = ''; }
const memo = (w: World): Salvage => (w.mem.salvage ??= { cart: null, pack: 5, hunters: [], told: false, last: false });
const loads = (w: World): Interactable[] => questOf(w).marks.flatMap((_, n) => markThing(w, n) ?? []);
const carried = (w: World, a: Actor) => loads(w).find((i) => i.state === 1 && i.data.by === a.id);
function drop(w: World, i: Interactable, a: Actor | undefined) { const p = a ? w.freeSpot(a.x - Math.sin(a.facing) * 0.9, a.z - Math.cos(a.facing) * 0.9, 0.5, a) : i; i.x = p.x; i.z = p.z; i.state = 0; i.prompt = i.data.lift; i.data.by = 0; i.roomId = -1; i.radius = 1.5; fx(w, i, 'break_crate', 'physical', 1); if (a) w.clearStatus(a, 'slow'); }

addQuest('salvage', {
  place(s, mark, n) { // ohne festen Körper: Die Last bleibt nicht, wo sie steht
    const prompt = mark?.prompt || 'Last aufheben'; s.thing('quest', 0, 0, { radius: 0.9, prompt, hold: mark?.hold ?? 0.8, data: { n, look: mark?.look ?? 'crate', lift: prompt } }); s.put('bones', 1.5, 0.8); s.put('barrel', -1.7, -0.6);
  },
  setup(w) { const e = endRoom(w), p = w.freeSpot(e.x + 2, e.z + 1, 1.2); memo(w).cart = p; w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: TURN, radius: 1, state: 1, prompt: '', hold: 0, roomId: e.id, data: { n: -1, look: cartOf(w).look, goal: true } }); },
  update(w, dt) {
    const q = questOf(w), m = memo(w), cart = m.cart!, end = endRoom(w); if (q.complete || m.last) return; let who: Actor | null = null;
    for (const i of loads(w)) {
      const n = i.data.n as number, k = q.marks[n]!; if (k.done) { if (!i.data.y) stow(w, i, n, cart); continue; } if (i.state !== 1) { k.x = i.x; k.z = i.z; continue; }
      const a = w.actor(i.data.by); if (!a || !w.isAlive(a) || a.mem.absent || (a.action && w.state.time > i.data.since + 0.3)) { drop(w, i, a ?? undefined); continue; }
      who = a; i.x = a.x - Math.sin(a.facing) * 0.55; i.z = a.z - Math.cos(a.facing) * 0.55; i.rot = a.facing; k.x = i.x; k.z = i.z; w.status(a, 'slow', 0.3);
      if (dist(a.x, a.z, cart.x, cart.z) < LOAD) {
        w.clearStatus(a, 'slow'); i.data.by = 0; stow(w, i, n, cart); const last = q.done + 1 >= q.need; markDone(w, n, last ? {} : { boon: 'Sicher verladen' }); healOrb(w, cart.x, cart.z, 0.25); fx(w, cart, 'cleanse', 'spirit', 3);
        if (last) { m.last = true; w.emit({ type: 'shake', x: cart.x, z: cart.z, power: 0.5 }); startFight(w, end.id, { kind: 'ambush', waves: [crew(w, 0.6, 0.85), Enemies.find(q.foe as EnemyId) ? [{ id: q.foe as EnemyId }] : crew(w, 0.7, 0.9, 1)], onWave: () => breather(w, end), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, end, end.id); } }); q.carrier = 0; return; }
      }
    }
    // Wer schon trägt, kann nichts aufheben: Ohne freie Hände in der Gruppe laden die übrigen Lasten nicht dazu ein.
    const hands = w.players.some((p) => w.isAlive(p) && !p.mem.absent && !carried(w, p)); for (const i of loads(w)) if (i.state === 0) i.prompt = hands ? i.data.lift : '';
    q.carrier = who?.id ?? 0; const bed = w.state.interactables.find((i) => i.data.goal); if (bed && !!bed.data.call !== !!who) bed.data.call = !!who; if (!who) return; if ((m.pack -= dt) > 0) return; m.pack = PACK / aid(w); m.hunters = m.hunters.filter((id) => { const a = w.actor(id); return !!a && !a.dead; });
    if (!m.told) { m.told = true; tell(w, 'Verfolger! Schlagt zu, dann legt ihr die Last ab.', 'bad'); }
    const pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2); if (m.hunters.length < HUNTERS + w.players.length) m.hunters.push(...stalk(w, who, w.rng.chance(0.45) ? 'shadeling' : w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), 1 + Math.ceil(w.players.length / 2) + (q.done > 1 ? 1 : 0), 10));
  },
  /** Der Angriff auf den Karren: bis zum Ende kommt niemand mehr dazu */ finale: (w) => memo(w).last,
  moved: (w) => loads(w).flatMap((i) => (i.state !== 2 && (i.roomId === -1 || i.state === 1) ? [{ n: i.data.n as number, x: Math.round(i.x * 100) / 100, z: Math.round(i.z * 100) / 100 }] : [])),
  resume(w, _hero, _note, moved) { for (const o of moved) { const i = markThing(w, o.n), k = questOf(w).marks[o.n]; if (!i || !k) continue; i.x = k.x = o.x; i.z = k.z = o.z; i.roomId = -1; i.radius = 1.5; } },
  aim(w) {
    const q = questOf(w), m = memo(w), end = endRoom(w), goal = textOf(w)?.goal ?? 'Bergt die Lasten', n = `(${q.done}/${q.need})`; if (m.last) return { text: textOf(w)?.then ?? 'Verteidigt den Karren', at: m.cart };
    if (q.carrier) return w.mem.here === end.id ? { text: `${cartOf(w).to} ${n}`, at: m.cart } : { text: `${cartOf(w).to} ${n}`, rooms: [end.id] };
    const open = loads(w).filter((i) => !q.marks[i.data.n]!.done), moved = open.find((i) => i.roomId === -1); if (moved) return { text: `Hebt die Last wieder auf ${n}`, ...(w.players.some((p) => dist(p.x, p.z, moved.x, moved.z) < 16) ? { at: moved } : { rooms: [w.room(moved.x, moved.z)].filter((r) => r >= 0), at: w.room(moved.x, moved.z) < 0 ? moved : undefined }) };
    const here = open.find((i) => markRooms(w)[i.data.n]!.id === w.mem.here); return here ? { text: `${goal} ${n}`, at: here } : { text: `${goal} ${n}`, rooms: open.map((i) => markRooms(w)[i.data.n]!.id) };
  },
});
QUEST_USE.salvage = { canUse: (w, i, by) => !!i.data.lift && !carried(w, by), use(w, i, by) { i.state = 1; i.prompt = ''; i.data.by = by.id; i.data.since = w.state.time; const m = memo(w); m.pack = Math.max(m.pack, 5); } };
