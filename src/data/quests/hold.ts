/**
 * Feuer halten: erst an zwei Stellen Brennholz holen, dann am letzten Ort ein Feuer entzünden und gegen sechs Wellen verteidigen. Sie kommen aus wechselnden
 * Richtungen, und jeder zweite Angreifer geht auf das Feuer los. Nachlegen macht es wieder groß, der Vorrat ist knapp.
 */
import { exact } from '../../core/exact';
import type { QuestKeep } from '../chapters';
import type { Actor, MapRoom } from '../../contracts/sim';
import { solidAt } from '../../sim/movement';
import type { World } from '../../sim/World';
import { giveXp, healOrb, offerBoons, startFight } from '../../sim/world/api';
import { inRoom, roomById } from '../../sim/world/encounters';
import { addQuest, finishQuest, markDone, markRooms, markThing, openExit, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { QUEST_USE } from '../../sim/world/quests/use';
import { crew } from './crew';
import { banish, everyone, fx } from '../events/kit';
import { SPARE, helpUp, lure, mend, raiseWard, tendWard, type Ward } from './ward';
import { footing } from '../../sim/world/footing';
import { navOf } from '../../sim/ai/nav';

const WAVES = 6, /** So lange dauert die letzte Welle höchstens, s */ LAST = 80; /** So viel des Feuers verzehrt sich je Sekunde */ const BURN = 0.0022; /** Ein Scheit bringt so viel zurück */ const LOG = 0.4; /** Scheite beim Entzünden, auch wenn das Holz aus einem früheren Versuch stammt */ const STOCK = 5; /** Ab diesem Anteil sagt das Spiel einmal, dass man nachlegen kann */ const WEAK = 0.7;
interface Hold extends Ward { lit: boolean; /** Scheite */ wood: number; pile: number; wave: number; /** Richtungen dieser Welle */ from: { x: number; z: number }[]; /** Pfeil zeigt dorthin bis */ until: number; ways: { x: number; z: number }[]; won: boolean; /** Zone, die die Flammen zeichnet */ glow: number; /** Zeit in der letzten Welle */ last: number; /** schon gesagt, dass man nachlegen muss */ told?: boolean }
const memo = (w: World): Hold => (w.mem.hold ??= { id: 0, help: 0, spare: SPARE, share: 1, lit: false, wood: 1, pile: 0, wave: 0, from: [], until: 0, ways: [], won: false, glow: 0, last: 0 });
const FIRE: QuestKeep = {
  look: 'brazier', fire: true, stock: 'log', name: 'Das Feuer', short: 'Feuer', bring: 'Bringt das Holz zur Feuerstelle', start: 'Entzündet das Feuer', prompt: 'Feuer entzünden', seen: 'Das Feuer lockt Verlorene an. Folgt dem Pfeil, von dort kommen sie!',
  feed: 'Holz nachlegen', fell: 'Das Feuer ist aus. Entzündet es wieder!', again: 'Entzündet das Feuer wieder', retry: 'Feuer wieder entzünden', lost: 'Das Feuer ist endgültig erloschen. Der Auftrag ist gescheitert.', boon: 'Das Feuer gibt euch Kraft',
};
/** Was hier gehalten wird: das Feuer oder das, was der Auftragstext nennt */
const keepOf = (w: World): QuestKeep => textOf(w)?.keep ?? FIRE;
const wavesOf = (w: World) => keepOf(w).waves ?? WAVES;
const look = (w: World) => { const k = keepOf(w); return { def: k.fire ? ('ward_fire' as const) : ('ward_site' as const), name: k.name, hp: 8 /* bis die Angreifer ihn wirklich trafen, genügten 3,2 (docs/befunde/fehler-regeln.md) */, prompt: k.retry, fell: k.fell, lost: k.lost }; };
const spark = (w: World, at: { x: number; z: number }, r: number) => (keepOf(w).fire ? fx(w, at, 'ignition', 'fire', r) : fx(w, at, 'seal_break', 'arcane', r));

addQuest('hold', {
  place(s, mark, n, text) {
    if (n < 2) { putMark(s, mark ?? { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 }, n); s.put('stump', -1.9, 0.5); return; }
    putMark(s, { look: text?.keep?.look ?? FIRE.look, prompt: '', hold: 1.6, lit: true, buried: text?.keep?.buried }, n);
  },
  setup() {},
  update(w, dt) {
    const q = questOf(w), m = memo(w); if (q.complete) return;
    markRooms(w).forEach((r, n) => { if (n < 2 && !w.mem.spawned[r.id] && !q.marks[n]!.done && !beatAt(w, n) && w.players.some((p) => inRoom(r, p, 14))) startFight(w, r.id, { kind: 'guard', waves: [crew(w, r.depth, 0.9), crew(w, r.depth, 0.7, n ? 1 : 0)] }); });
    if (!m.lit) { const i = markThing(w, 2); if (i && q.done >= 2) i.prompt = keepOf(w).prompt; return; } const a = tendWard(w, m, look(w)), r = markRooms(w)[2]!; if (w.state.run.phase !== 'active') return;
    if (a) { const k = q.marks[2]!; a.x = a.px = k.x; a.z = a.pz = k.z; } // steht in der Feuerschale
    if (a) a.hp = Math.max(1, a.hp - a.stats.maxHp * BURN * dt);
    if (a && !m.told && m.wood >= 1 && a.hp < a.stats.maxHp * WEAK) { m.told = true; const k = keepOf(w); tell(w, k.fire ? 'Das Feuer wird kleiner. Geht zum Holzstapel und legt nach!' : `${k.name} wird schwächer. Geht zum Vorrat daneben und helft nach!`, 'bad'); }
    flames(w, m, a);
    // Ist es aus, glimmt die Schale nicht mehr, und nur das Entzünden hilft.
    const bowl = markThing(w, 2), pile = w.state.interactables.find((i) => i.id === m.pile); if (bowl) { bowl.state = a || m.won ? 2 : 0; bowl.prompt = ''; if (!!bowl.data.out !== !a) bowl.data.out = !a; /* erloschen, nicht versiegelt */ } if (pile) pile.prompt = a && m.wood >= 1 ? `${keepOf(w).feed} (${m.wood})` : '';
    if (keepOf(w).portal) gate(w, !!a || m.won, m.won, r.id);
    // Die letzte Welle hält nicht ewig durch: Wer dann noch steht, gibt auf.
    if (m.wave === wavesOf(w) && !m.won && (m.last += dt) > LAST) banish(w, w.state.actors.filter((e) => e.team === 'foes' && e.mem.roomId === r.id).map((e) => e.id), 'fire');
    if (m.won) { if (a) a.radius = 0.2; /* niemand bleibt daran hängen */ w.state.interactables = w.state.interactables.filter((i) => i.id !== m.help && i.id !== m.pile); everyone(w, (p) => giveXp(w, p.id, 90)); finishQuest(w, r, r.id); }
  },
  aim(w) {
    const q = questOf(w), m = memo(w), i = markThing(w, 2);
    if (!m.lit) {
      const rooms = markRooms(w), open = [0, 1].filter((n) => !q.marks[n]!.done), here = open.find((n) => rooms[n]!.id === w.mem.here), text = `${textOf(w)?.goal ?? 'Holt Brennholz'} (${2 - open.length}/2)`;
      if (open.length) return here !== undefined ? { text, at: q.marks[here] } : { text, rooms: open.map((n) => rooms[n]!.id) }; return w.mem.here === rooms[2]!.id ? { text: keepOf(w).start, at: i } : { text: keepOf(w).bring, rooms: [rooms[2]!.id] };
    }
    const help = m.help && w.state.interactables.find((o) => o.id === m.help); if (help) return { text: keepOf(w).again, at: help };
    return { text: `${textOf(w)?.then ?? 'Haltet das Feuer am Brennen'} · Welle ${m.wave} von ${wavesOf(w)} · ${keepOf(w).short} ${Math.round((q.guard?.share ?? 1) * 100)} %`, at: w.state.time < m.until && m.from[0] ? m.from[0] : q.marks[2] };
  },
});
QUEST_USE.hold = {
  canUse: (w, i) => (i.data.n === 2 ? questOf(w).done >= 2 && !memo(w).lit : i.data.pile ? !!i.prompt : true),
  use(w, i) {
    const m = memo(w), q = questOf(w); if (i.data.help) { helpUp(w, m, look(w), i); spark(w, i, 3); return; }
    if (i.data.pile) { const a = w.actor(m.id); if (!a || a.dead || m.wood < 1) return; m.wood--; mend(w, a, LOG); spark(w, a, 3); if (m.wood < 1) i.state = 2; return; }
    if (i.data.n < 2) { i.prompt = ''; markDone(w, i.data.n, { boon: keepOf(w).fire ? 'Warm für den Weg' : 'Gut verstaut' }); healOrb(w, i.x, i.z, 0.2); return; }
    i.state = 2; m.lit = true; spark(w, i, 5); m.wood = STOCK; raiseWard(w, m, look(w), i.x, i.z); const r = roomById(w, i.roomId)!, p = w.freeSpot(i.x + 2.4, i.z + 1.8, 0.7); m.ways = entries(w, r);
    m.pile = w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: 0.4, radius: 1, state: 0, prompt: `${keepOf(w).feed} (${m.wood})`, hold: 0.8, roomId: -1, data: { n: -1, look: keepOf(w).stock, pile: true } }).id; next(w, m, 1);
    const waves = Array.from({ length: wavesOf(w) }, (_, k) => crew(w, r.depth, (0.74 + k * 0.045) * (w.players.length > 1 ? 0.88 : 1), k === 3 || k === 5 ? 1 : 0));
    startFight(w, r.id, { kind: 'ambush', waves, onSpawn: (_w, e, k) => { comeFrom(w, m, e, k); lure(e, m, k); }, onWave: (_w, k) => { next(w, m, k); if (k === 4) for (const h of w.players) offerBoons(w, h.id, { title: keepOf(w).boon }); healOrb(w, r.x, r.z, w.players.length > 1 || k % 2 ? 0.25 : 0.1); }, onDone: () => { m.won = true; } });
  },
};
/** Das verteidigte Portal: offen, solange der Ort hält. Benutzen lässt es sich erst nach dem Sieg, dann ist es der Heimweg. */
function gate(w: World, open: boolean, won: boolean, roomId: number) {
  const g = w.state.interactables.find((i) => i.kind === 'exit_portal'); if (!open) { if (g) w.state.interactables = w.state.interactables.filter((i) => i !== g); return; }
  if (g) { g.prompt = won ? 'Heimkehren' : ''; return; } const k = questOf(w).marks[2]!, i = openExit(w, k.x - 3.4, k.z + 1.4, roomId); i.prompt = won ? 'Heimkehren' : '';
}
/** Flammen über der Feuerstelle: so groß wie das Feuer noch Leben hat. Verletzen niemanden. */
function flames(w: World, m: Hold, a: Actor | null) {
  const z = w.state.zones.find((o) => o.id === m.glow); if (!a) { if (z) { w.state.zones = w.state.zones.filter((o) => o !== z); m.glow = 0; } return; } const r = Math.round((0.35 + 0.75 * (a.hp / a.stats.maxHp)) * (keepOf(w).fire ? 1 : 1.4) * 10) / 10;
  if (!z) m.glow = w.spawnZone({ ...(keepOf(w).fire ? { look: 'flame_circle', element: 'fire' as const } : { look: 'seal', element: 'arcane' as const }), team: 'heroes', ownerId: 0, x: a.x, z: a.z, shape: { k: 'circle', r }, life: 1e6 }).id; else if (z.shape.k === 'circle' && z.shape.r !== r) z.shape = { k: 'circle', r };
}
/** Stellen am Raumrand in Richtung der Nachbarräume; bei Sackgassen dazu freie Stellen gegenüber */
function entries(w: World, r: MapRoom): { x: number; z: number }[] {
  const out: { x: number; z: number; a: number }[] = [], add = (a: number) => { if (out.some((o) => Math.abs(exact.atan2(exact.sin(o.a - a), exact.cos(o.a - a))) < 0.8)) return; for (let d = r.r * 0.92; d > r.r * 0.5; d -= 0.5) { const x = r.x + exact.sin(a) * d, z = r.z + exact.cos(a) * d; if (!solidAt(w.map, x, z)) { out.push({ x, z, a }); return; } } };
  for (const id of r.links) { const o = roomById(w, id); if (o && o.type !== 'secret') add(exact.atan2(o.x - r.x, o.z - r.z)); } const base = out[0]?.a ?? 0; for (const k of [Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4]) if (out.length < 4) add(base + k); return out.map((p) => footing(w, p.x, p.z, 1, { roomId: r.id })); // Am Raumrand stehen Dinge: Eine ganze Welle käme sonst aus einer Nische und bliebe darin
}
/** Nächste Welle: andere Richtung als eben, ab der vierten von zwei Seiten */
function next(w: World, m: Hold, k: number) {
  m.wave = k; const n = m.ways.length; if (!n) return; m.from = k < 4 || n < 2 ? [m.ways[(k - 1) % n]!] : [m.ways[(k - 1) % n]!, m.ways[(k + Math.floor(n / 2)) % n]!].filter((v, i, l) => l.indexOf(v) === i); m.until = w.state.time + 5; for (const p of m.from) fx(w, p, 'eclipse_burst', 'shadow', 3); // dort brechen sie hervor
  tell(w, k === 1 ? keepOf(w).seen : m.from.length > 1 ? `Welle ${k}: Sie kommen von zwei Seiten!` : `Welle ${k}: Sie kommen aus einer anderen Richtung!`, 'bad');
}
function comeFrom(w: World, m: Hold, e: Actor, k: number) {
  const t = m.from[k % m.from.length], r = roomById(w, e.mem.roomId); if (!t || !r) return; const place = (o: { x: number; z: number }, wide: number) => footing(w, o.x + w.rng.range(-wide, wide), o.z + w.rng.range(-wide, wide), e.radius, { from: o, roomId: r.id });
  // Große passen nicht überall hindurch: Kommt er von dort nicht bis zum Feuer, nimmt er eine andere Seite, notfalls erscheint er auf halbem Weg
  let p = place(t, 1.6); const n = navOf(w), comes = (o: { x: number; z: number }) => n.pathLength(o.x, o.z, r.x, r.z, e.radius) < Infinity;
  if (!comes(p)) { const half = m.ways.map((o) => ({ x: (o.x + r.x) / 2, z: (o.z + r.z) / 2 })); for (const o of [...m.ways, ...half]) { const q = footing(w, o.x, o.z, e.radius, { roomId: r.id }); if (comes(q)) { p = q; break; } } }
  e.x = e.px = p.x; e.z = e.pz = p.z;
}
