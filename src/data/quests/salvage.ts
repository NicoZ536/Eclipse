/**
 * Bergen: Ein Wagen fährt auf dem Hauptweg mit und hält dort, wo die nächste Last liegt. Wer trägt, geht langsamer und zieht Verfolger an. Zuschlagen oder Ausweichen legt
 * die Last ab, so kann jeder jederzeit kämpfen; danach hebt man sie wieder auf. Zwischen zwei Halten wird der Wagen überfallen, im letzten Raum verteidigt man ihn.
 */
import { exact } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import type { EnemyId, PropKind } from '../../contracts/ids';
import { clamp, dist } from '../../core/math';
import { Enemies, Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { fightIn, giveXp, healOrb, startFight, type Spawn } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt, endBeat } from '../../sim/world/quests/beats';
import { laneOf, leadOf, type Lane } from '../../sim/world/quests/lane';
import { QUEST_USE } from '../../sim/world/quests/use';
import { FAR, haltFor, lastHalt, placeWagon, rollWagon, setWagon, thingOf, type Wagon } from '../../sim/world/quests/wagon';
import { aid } from '../../sim/party';
import { breather, crew } from './crew';
import { everyone, fx, stalk } from '../events/kit';
import { SPARE, helpUp, lure, raiseWard, tendWard, type Ward } from './ward';

/** So nah am Wagen gilt die Last als verladen */ const LOAD = 3.2; /** Abstand der Verfolger in s, wie viele höchstens zugleich */ const PACK = 21, HUNTERS = 5;
/** Pause zwischen Verladen und Anfahren, s */ const REST = 1.3; /** Hier auf der Strecke zwischen zwei Halten kommt der Überfall */ const RAID = [0.4, 0.92] as const;
interface Salvage extends Ward {
  wagon: Wagon; /** der Wagen selbst, für Prüfungen und Bilder */ cart: Interactable; /** steht schon auf dem Hauptweg */ set: boolean; /** Halt je Last, m auf dem Hauptweg */ halts: (number | undefined)[]; /** letzter Halt: Von dort zählt die Strecke bis zum nächsten Überfall */ from: number; /** Überfälle nach so vielen verladenen Lasten sind schon gewesen */ raided: number;
  /** Zeit bis zum nächsten Rudel */ pack: number; hunters: number[]; told: boolean; last: boolean; /** mitgebrachte Strecke nach einem Umzug */ at?: number;
}
/** Wohin die Lasten kommen: ein Karren oder das, was der Auftragstext nennt */
const cartOf = (w: World) => { const c = textOf(w)?.cart, look = c?.look ?? 'cart', boat = look === 'boat', name = boat ? 'Das Boot' : look === 'sled' || look === 'sledge' ? 'Der Schlitten' : 'Der Karren'; return { look, to: c?.to ?? 'Zum Karren damit', pull: c?.pull ?? 'mule', name, den: name.replace('Der', 'den').replace('Das', 'das'), dem: name.replace(/^D../, 'dem'), ihn: boat ? 'es' : 'ihn' }; };
/** Höhe der Ladefläche */ const BED: Partial<Record<PropKind, number>> = { cart: 1.02, sled: 0.44, sledge: 0.72, boat: 0.5 };
const memo = (w: World): Salvage => w.mem.salvage;
const look = (w: World) => { const c = cartOf(w); return { def: 'ward_site' as const, name: c.name, hp: 3.4, prompt: `${c.name.slice(4)} aufrichten`, fell: `${c.name} ist umgekippt. Richtet ${c.ihn} wieder auf!`, lost: `${c.name} ist zerschlagen. Der Auftrag ist gescheitert.` }; };
const loads = (w: World): Interactable[] => questOf(w).marks.flatMap((_, n) => markThing(w, n) ?? []);
const carried = (w: World, a: Actor) => loads(w).find((i) => i.state === 1 && i.data.by === a.id);
/** Verladenes liegt sichtbar auf und fährt mit: So sieht man, wie viele noch fehlen. */
function stow(w: World, i: Interactable, cart: Interactable) { const at = ((i.data.n as number) - 1) * 0.62; i.x = cart.x + exact.sin(cart.rot) * at; i.z = cart.z + exact.cos(cart.rot) * at; i.rot = cart.rot; i.data.y = BED[cartOf(w).look] ?? 0.5; i.data.on = cart.id; i.data.at = at; i.state = 2; i.prompt = ''; }
function drop(w: World, i: Interactable, a: Actor | undefined) { const p = a ? w.freeSpot(a.x - exact.sin(a.facing) * 0.9, a.z - exact.cos(a.facing) * 0.9, 0.5, a) : i; i.x = p.x; i.z = p.z; i.state = 0; i.prompt = i.data.lift; i.data.by = 0; i.roomId = -1; i.radius = 1.5; fx(w, i, 'break_crate', 'physical', 1); if (a) w.clearStatus(a, 'slow'); }
/** Halt für Last `n`. Er bleibt, solange sie in Tragweite liegt; trägt ein Gegner sie fort, wandert er mit. */
function haltOf(w: World, m: Salvage, l: Lane, i: Interactable): number {
  const n = i.data.n as number, cap = lastHalt(l, cartOf(w).look), old = m.halts[n]; if (old !== undefined && (i.state === 1 || reach(l, old, i) <= FAR - 3)) return old; return (m.halts[n] = Math.min(cap, haltFor(l, i)));
}
const reach = (l: Lane, s: number, i: Interactable) => { let bd = Infinity; for (let k = 0; k < l.pts.length; k++) if (Math.abs(l.far[k]! - s) < 1) bd = Math.min(bd, dist(l.pts[k]!.x, l.pts[k]!.z, i.x, i.z)); return bd; };
/** Wohin er jetzt fährt: zu einer Last, die gerade getragen wird, sonst zur nächsten am Weg, zuletzt ans Ende. */
function goalOf(w: World, m: Salvage, l: Lane): number {
  const q = questOf(w), open = loads(w).filter((i) => !q.marks[i.data.n]!.done), up = open.filter((i) => i.state === 1); if (!open.length) return lastHalt(l, cartOf(w).look);
  return Math.min(...(up.length ? up : open).map((i) => haltOf(w, m, l, i)));
}
const pool = (w: World) => (w.rng.chance(0.45) ? 'shadeling' as const : w.rng.weighted(Regions.get(w.state.spec.regionId).enemies.slice(0, 2).map((e) => ({ w: e.w, v: e.id }))));

addQuest('salvage', {
  place(s, mark, n) { // ohne festen Körper: Die Last bleibt nicht, wo sie steht
    const prompt = mark?.prompt || 'Last aufheben'; s.thing('quest', 0, 0, { radius: 0.9, prompt, hold: mark?.hold ?? 0.8, data: { n, look: mark?.look ?? 'crate', lift: prompt } }); s.put('bones', 1.5, 0.8); s.put('barrel', -1.7, -0.6);
  },
  setup(w) {
    const c = cartOf(w), wagon = placeWagon(w, c.look, c.pull); w.mem.salvage = { id: 0, help: 0, spare: SPARE, share: 1, wagon, cart: thingOf(w, wagon.cart)!, set: false, halts: [], from: 5, raided: 0, pack: 5, hunters: [], told: false, last: false } satisfies Salvage;
    const end = endRoom(w); if (!markRooms(w).includes(end)) w.mem.spawned[end.id] = true; // dort kämpft man um den Wagen
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), l = laneOf(w), cart = thingOf(w, m.wagon.cart); if (!l || !cart) return;
    if (!m.set) { m.set = true; setWagon(w, m.wagon, l, m.at ?? 5); m.from = m.wagon.s; }
    for (const i of loads(w)) if (q.marks[i.data.n]!.done) stow(w, i, cart); if (q.complete) return; if (m.last) { siege(w, m, cart); return; }
    let who: Actor | null = null;
    for (const i of loads(w)) {
      const n = i.data.n as number, k = q.marks[n]!; if (k.done) continue; if (i.state !== 1) { k.x = i.x; k.z = i.z; continue; }
      const a = w.actor(i.data.by); if (!a || !w.isAlive(a) || a.mem.absent || (a.action && w.state.time > i.data.since + 0.3)) { drop(w, i, a ?? undefined); continue; }
      who = a; i.x = a.x - exact.sin(a.facing) * 0.55; i.z = a.z - exact.cos(a.facing) * 0.55; i.rot = a.facing; k.x = i.x; k.z = i.z; w.status(a, 'slow', 0.3);
      if (dist(a.x, a.z, cart.x, cart.z) < LOAD) {
        w.clearStatus(a, 'slow'); i.data.by = 0; who = null; markDone(w, n, { boon: 'Sicher verladen' }); stow(w, i, cart); healOrb(w, a.x, a.z, 0.25); fx(w, cart, 'cleanse', 'spirit', 3); m.wagon.rest = REST; m.from = m.wagon.s; if (q.done >= q.need) w.emit({ type: 'shake', x: cart.x, z: cart.z, power: 0.4 });
      }
    }
    const there = rollWagon(w, m.wagon, l, goalOf(w, m, l), dt); raid(w, m, l, cart);
    const end = endRoom(w); if (q.done >= q.need && there && !fightIn(w, end.id) && w.players.some((p) => w.isAlive(p) && inRoom(end, p, -1))) { begin(w, m, cart); q.carrier = 0; cart.data.call = false; return; }
    // Wer schon trägt, kann nichts aufheben: Ohne freie Hände in der Gruppe laden die übrigen Lasten nicht dazu ein.
    const hands = w.players.some((p) => w.isAlive(p) && !p.mem.absent && !carried(w, p)); for (const i of loads(w)) if (i.state === 0) i.prompt = hands && !i.data.wait ? i.data.lift : '';
    q.carrier = who?.id ?? 0; if (!!cart.data.call !== !!who) cart.data.call = !!who; if (!who || (m.pack -= dt) > 0) return; m.pack = PACK / aid(w); m.hunters = m.hunters.filter((id) => { const a = w.actor(id); return !!a && !a.dead; });
    if (!m.told) { m.told = true; tell(w, 'Verfolger! Schlagt zu, dann legt ihr die Last ab.', 'bad'); }
    if (m.hunters.length < HUNTERS + w.players.length) m.hunters.push(...stalk(w, who, pool(w), 1 + Math.ceil(w.players.length / 2) + (q.done > 1 ? 1 : 0), 10));
  },
  /** Der Angriff auf den Wagen: bis zum Ende kommt niemand mehr dazu */ finale: (w) => memo(w).last,
  /** Nach der letzten Last geht es noch ein Stück weiter */ tail: true,
  // Umzug: Der Wagen steht, wo er stand. Merker = halbe Strecke · Überfall auf diesem Stück schon gewesen
  note: (w) => { const m = memo(w); return Math.min(499, Math.round(m.wagon.s / 2)) * 2 + (m.raided > questOf(w).done ? 1 : 0); },
  moved: (w) => loads(w).flatMap((i) => (i.state !== 2 && (i.roomId === -1 || i.state === 1) ? [{ n: i.data.n as number, x: Math.round(i.x * 100) / 100, z: Math.round(i.z * 100) / 100 }] : [])),
  resume(w, _hero, note, moved) {
    const m = memo(w), q = questOf(w); m.at = Math.floor(note / 2) * 2; m.raided = q.done + (note % 2);
    for (const o of moved) { const i = markThing(w, o.n), k = q.marks[o.n]; if (!i || !k) continue; i.x = k.x = o.x; i.z = k.z = o.z; i.roomId = -1; i.radius = 1.5; }
  },
  aim(w) {
    const q = questOf(w), m = memo(w), end = endRoom(w), c = cartOf(w), cart = thingOf(w, m.wagon.cart), goal = textOf(w)?.goal ?? 'Bergt die Lasten', n = `(${q.done}/${q.need})`;
    if (m.last) { const help = m.help && w.state.interactables.find((i) => i.id === m.help); return help ? { text: `Richtet ${c.den} wieder auf`, at: help } : { text: `${textOf(w)?.then ?? `Verteidigt ${c.den}`}${q.guard ? ` · ${c.name.slice(4)} ${Math.round(q.guard.share * 100)} %` : ''}`, at: cart }; }
    if (q.carrier) return { text: `${c.to} ${n}`, at: cart }; if (q.done >= q.need) return w.mem.here === end.id ? { text: `Bringt ${c.den} ans Ziel`, at: cart } : { text: `Bringt ${c.den} ans Ziel`, rooms: [end.id] };
    const open = loads(w).filter((i) => !q.marks[i.data.n]!.done), moved = open.find((i) => i.roomId === -1); if (moved) return { text: `Hebt die Last wieder auf ${n}`, ...(w.players.some((p) => dist(p.x, p.z, moved.x, moved.z) < 16) ? { at: moved } : { rooms: [w.room(moved.x, moved.z)].filter((r) => r >= 0), at: w.room(moved.x, moved.z) < 0 ? moved : undefined }) };
    const here = open.find((i) => markRooms(w)[i.data.n]!.id === w.mem.here); return here ? { text: `${goal} ${n}`, at: here } : { text: `${goal} ${n}`, rooms: open.slice(0, 1).map((i) => markRooms(w)[i.data.n]!.id) };
  },
});
QUEST_USE.salvage = {
  canUse: (w, i, by) => !!i.data.help || (!!i.data.lift && !carried(w, by)),
  use(w, i, by) { const m = memo(w); if (i.data.help) { const a = helpUp(w, m, look(w), i); hold(w, a, thingOf(w, m.wagon.cart)!); return; } const b = beatAt(w, i.data.n); if (b) endBeat(w, b); /* Wer die Last in Händen hält, hat den Ablauf geschafft: Ab jetzt weist der Pfeil zum Wagen */ i.state = 1; i.prompt = ''; i.data.by = by.id; i.data.since = w.state.time; m.pack = Math.max(m.pack, 5); },
};
/** Überfall zwischen zwei Halten, dort wo die Helden gerade sind: beim Wagen oder ein Stück voraus */
function raid(w: World, m: Salvage, l: Lane, cart: Interactable) {
  const q = questOf(w); if (m.raided > q.done || !q.done || q.carrier) return; const goal = goalOf(w, m, l), way = goal - m.from; if (way < 14) return;
  const part = (Math.max(m.wagon.s, leadOf(w, l, m.wagon.s)) - m.from) / way; if (part < RAID[0] || part > RAID[1]) return;
  const heroes = w.players.filter((p) => w.isAlive(p) && !p.mem.absent), at = heroes.sort((a, b) => dist(a.x, a.z, cart.x, cart.z) - dist(b.x, b.z, cart.x, cart.z))[0]; if (!at || fightIn(w, w.room(at.x, at.z)) || w.nearest(at.x, at.z, 18, (a) => a.team === 'foes' && !a.dead && !!a.mem.alert)) return; // nie zu einem laufenden Kampf dazu
  m.raided = q.done + 1; const n = clamp(Math.round((2 + w.players.length) * aid(w)), 3, 8), lead = pool(w); stalk(w, at, lead, Math.ceil(n / 2), 9); stalk(w, at, 'shadeling', Math.floor(n / 2), 7); tell(w, `Überfall! Sie wollen ${cartOf(w).den}!`, 'bad');
}
/** Der letzte Raum: Der Wagen steht, und sie kommen in drei Wellen. Jeder dritte hat es auf ihn abgesehen. */
function begin(w: World, m: Salvage, cart: Interactable) {
  const end = endRoom(w); m.last = true; hold(w, raiseWard(w, m, look(w), cart.x, cart.z), cart); w.emit({ type: 'shake', x: cart.x, z: cart.z, power: 0.5 }); tell(w, `Haltet sie ${`von ${cartOf(w).dem}`.replace('von dem ', 'vom ')} fern!`, 'bad');
  /** Ein benannter Gegner aus dem Auftrag kommt zuletzt, mit kleinem Gefolge davor */ const foe = Enemies.find(questOf(w).foe as EnemyId)?.id, waves: Spawn[][] = foe ? [crew(w, 0.6, 0.8), [{ id: foe as EnemyId }]] : [crew(w, 0.6, 0.8), crew(w, 0.65, 0.8), crew(w, 0.75, 0.85, 1)];
  startFight(w, end.id, { kind: 'ambush', waves, onSpawn: (_w, a, k) => lure(a, m, k, 3), onWave: () => breather(w, end), onDone: () => { if (w.state.run.phase !== 'active') return; w.removeActor(m.id); w.state.interactables = w.state.interactables.filter((i) => i.id !== m.help); questOf(w).guard = undefined; everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, end, end.id); } });
}
function siege(w: World, m: Salvage, cart: Interactable) { const a = tendWard(w, m, look(w)); if (a) hold(w, a, cart); const out = !a; if (!!cart.data.tipped !== out) cart.data.tipped = out; }
/** Er steht, wo der Wagen steht */ const hold = (_w: World, a: Actor, cart: Interactable) => { a.x = a.px = cart.x; a.z = a.pz = cart.z; };
