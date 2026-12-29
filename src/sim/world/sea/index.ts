/**
 * Nebelmeer: Fahrt mit dem Boot, Gezeiten, Signalfeuer. Zwei brennende Feuer heben den Nebel vor Runas Wacht.
 * Alles Sichtbare steht in Objekten, Zonen und `run.sea`; `mem` wird nicht übertragen.
 */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, MapRoom } from '../../../contracts/sim';
import type { IsleId, ResourceId } from '../../../contracts/ids';
import { TAU, dist, hypot } from '../../../core/math';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import { bank } from '../../loot';
import { giveXp, healOrb, offerBoons, rewardScale, spawnChest, storyAll, storyOf } from '../api';
import { fightsOf, setRoomGates } from '../encounters';
import { isleOf } from '../gen/sea/isle';
import { aboard, ashore, board, boatOf, float, knock, row } from './boat';
import { courseLength, courseTo } from './course';
import { fitOut, seatIslanders } from './harbor';
import { firesOf, isLeg, nextPort, seaForces, unfinished } from './legs';
import { updateSeaPerks } from './perks';
import { current, startTide, updateTide } from './tide';

export { aboard } from './boat';
export const isSea = (w: World) => !!w.map.sea;
/** Feuer, die Runas Wacht öffnen */ export const NEED = 2;
/** An jedem Anleger wird geflickt: so viele Planken */ const PATCH = 30;
/** So nah muss das Boot am Liegeplatz sein */ const REACH = 6.5;
/** Strudel: Halbmesser, Sog in m/s, Planken je Sekunde in der Mitte */ const POOL = { r: 9, pull: 3.4, eye: 2.4, cost: 9 };
/** Auftauchender Rücken: Ankündigung, Halbmesser, Planken */ const BACK = { warn: 2.2, r: 3.4, cost: 14 };

const landings = (w: World) => w.state.interactables.filter((i) => i.kind === 'landing');
const near = (w: World, b: Interactable) => landings(w).find((l) => { const q = w.map.sea!.landings[l.data.n as number]!; return dist(b.x, b.z, q.bx, q.bz) < REACH; });
/** Der Nebel vor Runas Wacht ist weg */ export const seaOpen = (w: World) => (w.state.run.sea?.lit.length ?? 0) >= NEED;
const sealed = (w: World, isle: string) => !isLeg(w) && isle === 'watch' && w.state.run.sea!.lit.length < NEED;
const tell = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'info') => { for (const p of w.players) w.toast(p.id, text, tone); };

export function initSea(w: World) {
  startTide(w); if (isLeg(w)) { w.mem.lastPort = 0; w.mem.keysLeft = 0; return; } w.mem.keysLeft = NEED; w.mem.lastPort = 0; const rng = w.rng, L = w.map.sea!.landings;
  // Strudel liegen mitten auf den kürzesten Strecken, nie vor einem Anleger
  const spots: { x: number; z: number }[] = []; for (let i = 0; i < 240 && spots.length < 3; i++) {
    const a = rng.pick(L), b = rng.pick(L); if (a === b) continue; const t = rng.range(0.35, 0.65), x = a.bx + (b.bx - a.bx) * t + rng.range(-6, 6), z = a.bz + (b.bz - a.bz) * t + rng.range(-6, 6); if (float(w.map, false, x, z, POOL.r - 1.5 /* der Sog reicht nicht über Kai und Strand */).hit || L.some((l) => dist(l.bx, l.bz, x, z) < 24) || spots.some((s) => dist(s.x, s.z, x, z) < 34)) continue; spots.push({ x, z });
  }
  for (const s of spots) w.spawnZone({ look: 'whirlpool', element: 'physical', team: 'foes', ownerId: 0, x: s.x, z: s.z, shape: { k: 'circle', r: POOL.r }, life: 1e5, tags: ['mark'] });
}

/** Beim ersten Mal kommt davon, wer Runa noch nicht kennt: Das Boot bleibt schwer beschädigt liegen, wo es ist. */
function spared(w: World, b: Interactable): boolean {
  if (w.mem.seaSpared || w.players.some((p) => storyOf(w, p.id).has('boss_fleet_captain'))) return false;
  w.mem.seaSpared = true; b.data = { ...b.data, hull: 35 }; w.emit({ type: 'fx', fx: 'boat_hit', x: b.x, z: b.z, r: 3, element: 'physical' });
  tell(w, 'Das war knapp! Das Boot wäre fast gekentert. Beim nächsten Mal spült es euch zurück an Land.', 'bad'); return true;
}
function lostAtSea(w: World, b: Interactable) {
  if (spared(w, b)) return;
  const n = w.mem.lastPort as number, l = w.map.sea!.landings[n]!; w.state.run.sea!.sunk++; w.emit({ type: 'fx', fx: 'boat_sinks', x: b.x, z: b.z, r: 3, element: 'physical' });
  b.x = l.bx; b.z = l.bz; b.rot = l.rot; b.data = { ...b.data, hull: 60, at: n }; b.prompt = 'Alle ins Boot'; ashore(w, b, l);
  for (const h of w.heroes) if (w.isAlive(h)) h.hp = Math.max(1, h.hp - h.stats.maxHp * 0.25); tell(w, isLeg(w) ? 'Das Boot ist gekentert. Die Strömung hat euch zurück an Land gespült, und das Boot ist notdürftig geflickt.' : `Das Boot ist gekentert. Ihr seid zurück ${WHERE[l.isle]}, und das Boot ist notdürftig geflickt.`, 'bad');
}
const WHERE: Record<IsleId | 'pier', string> = { pier: 'am Steg an der Küste', holm: 'am Steg von Heringsholm', reef: 'am Anleger vom Glockenriff', wrecks: 'am Wrackstrand', watch: 'vor Runas Wacht' };

export function updateSea(w: World, dt: number) {
  const sea = w.state.run.sea, b = boatOf(w); if (!sea) return; const leg = isLeg(w); updateTide(w, dt); updateSeaPerks(w, dt); if ((w.mem.crewT = (w.mem.crewT ?? 0) - dt) <= 0) { w.mem.crewT = 1; if (leg) { const lit = firesOf(w); if (lit.length > sea.lit.length) sea.lit = lit; } seatIslanders(w); fitOut(w); } if (!b) return; if (b.state !== 1) { mark(w); return; }
  // Wer unterwegs dazukommt, sitzt sofort mit im Boot
  for (const h of w.heroes) if (!h.dead && !aboard(h)) { const taken = new Set(w.heroes.flatMap((o) => o.statuses.filter((s) => s.id === 'aboard').map((s) => s.value ?? 0))); let n = 0; while (taken.has(n)) n++; w.status(h, 'aboard', 1e5, { value: n }); b.data = { ...b.data, crew: (b.data.crew as number) + 1 }; }
  const drift = leg ? { x: 0, z: 0 } : current(w, b.x, b.z); let sunk = leg && seaForces(w, b, drift);
  for (const z of w.state.zones) {
    if (z.look === 'whirlpool') { const dx = z.x - b.x, dz = z.z - b.z, d = hypot(dx, dz), R = z.shape.k === 'circle' ? z.shape.r : POOL.r; if (d > R + 1 || d < 0.05) continue; const k = POOL.pull * (1 - d / (R + 1)) + 0.5; drift.x += (dx / d) * k - (dz / d) * k * 0.9; drift.z += (dz / d) * k + (dx / d) * k * 0.9; if (d < POOL.eye) { w.mem.eyeT = (w.mem.eyeT ?? 0) + dt; if (w.mem.eyeT > 1) { w.mem.eyeT = 0; sunk = knock(w, b, POOL.cost) || sunk; } } }
    else if (z.look === 'sea_back' && z.t >= z.arm && !z.mem.hit) { z.mem.hit = true; w.emit({ type: 'fx', fx: 'sea_back', x: z.x, z: z.z, r: BACK.r, element: 'physical' }); if (dist(z.x, z.z, b.x, b.z) < BACK.r + 1) sunk = knock(w, b, BACK.cost, z) || sunk; }
  }
  sunk = row(w, b, dt, sea.flood, drift) === 'sunk' || sunk; if (sunk) { lostAtSea(w, b); return; }
  // Weit draußen taucht unter dem Kurs ein Rücken auf: Wer den Schatten sieht, rudert daran vorbei
  if (!leg && (w.mem.backT = (w.mem.backT ?? w.rng.range(10, 16)) - dt) <= 0) { w.mem.backT = w.rng.range(10, 17); if (!near(w, b) && (b.data.v as number) > 2) { const lead = BACK.warn * (b.data.v as number) * 0.8, x = b.x + exact.sin(b.rot) * lead + w.rng.range(-1.5, 1.5), z = b.z + exact.cos(b.rot) * lead + w.rng.range(-1.5, 1.5); if (!float(w.map, sea.flood, x, z, 3).hit) { if (!w.mem.backTold) { w.mem.backTold = true; tell(w, 'Unter euch bewegt sich etwas Großes! Rudert schnell zur Seite.', 'bad'); } w.spawnZone({ look: 'sea_back', element: 'physical', team: 'foes', ownerId: 0, x, z, rot: w.rng.range(0, TAU), shape: { k: 'circle', r: BACK.r }, arm: BACK.warn, life: 1.4, tags: ['telegraph'] }); } } }
  for (const i of w.state.interactables) if (i.kind === 'flotsam' && i.state === 0 && dist(i.x, i.z, b.x, b.z) < 2.6) salvage(w, i);
  mark(w);
}
const haul = (w: World, resource: ResourceId, amount: number) => { for (const p of w.players) bank(w, p.id, resource, Math.max(1, Math.round(amount * rewardScale(w)))); };
/** Was das Boot aus dem Wasser holt: Bernstein, Gold, manchmal Planken oder ein Trank */
function salvage(w: World, i: Interactable) {
  i.state = 2; w.state.run.sea!.salvage++; const b = boatOf(w)!, roll = w.rng.next(), hold = (w.mem.seaHold as number) ?? 1; w.emit({ type: 'fx', fx: 'salvage', x: i.x, z: i.z, r: 1.2, element: 'physical' });
  if (roll < 0.45) { haul(w, 'seaamber', 5 * hold); tell(w, 'Treibgut geborgen: Nebelbernstein.', 'good'); } else if (roll < 0.75) { haul(w, 'gold', 40 * hold); tell(w, 'Treibgut geborgen: eine Kiste mit Gold.', 'good'); }
  else if (roll < 0.9) { b.data = { ...b.data, hull: Math.min(100, (b.data.hull as number) + 25 * hold) }; tell(w, 'Treibgut geborgen: gute Planken. Das Boot ist wieder dichter.', 'good'); } else { for (const p of w.players) p.potions += hold; tell(w, `Treibgut geborgen: ${hold > 1 ? 'zwei Tränke' : 'ein Trank'} für jeden.`, 'good'); }
}
/** Anzeigen an Boot und Anlegern: Einsteigen nur, wenn alle können; Aussteigen nur, wo das Boot liegt */
function mark(w: World) {
  if ((w.mem.markT = (w.mem.markT ?? 0) - 1) > 0) return; w.mem.markT = 6; const b = boatOf(w)!, at = near(w, b), sailing = b.state === 1;
  const next = isLeg(w) ? nextPort(w) : -1; for (const l of landings(w)) { const want = sailing && l === at && (next === -1 || l.data.n === next) ? (sealed(w, l.data.isle) ? 'Zu dichter Nebel' : 'Alle an Land') : ''; if (l.prompt !== want) l.prompt = want; l.radius = want ? REACH + 3 : 1.2; }
}

// ---------------------------------------------------------------- Umzug der Mission (../carry), nur mit allen an Land
// ---------------------------------------------------------------- Signalfeuer
const FIRE_AT: Record<IsleId, string> = { holm: 'auf Heringsholm', reef: 'am Glockenriff', wrecks: 'am Wrackstrand', watch: 'auf Runas Wacht' };
/** Der Kampf um ein Feuer ist gewonnen: Es kann angezündet werden. */
export function fireFree(w: World, r: MapRoom) { const i = w.state.interactables.find((o) => o.kind === 'signal_fire' && o.roomId === r.id); if (i) { i.state = 1; i.prompt = 'Signalfeuer anzünden'; } }
function light(w: World, i: Interactable) {
  const sea = w.state.run.sea!, isle = i.data.isle as IsleId; if (i.state !== 1) return; i.state = 2; i.prompt = ''; sea.lit.push(isle); w.mem.keysLeft = Math.max(0, NEED - sea.lit.length); w.mem.level += 1; // die übrigen Inseln wissen jetzt, dass jemand kommt
  w.emit({ type: 'fx', fx: 'signal_lit', x: i.x, z: i.z, r: 8, element: 'fire' }); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); storyAll(w, `signal_${isle}`); healOrb(w, i.x, i.z + 2, 0.3);
  const n = sea.lit.length; tell(w, n < NEED ? `Das Feuer ${FIRE_AT[isle]} brennt. Noch eines, dann hebt sich der Nebel.` : n === NEED ? 'Zwei Feuer brennen, und der Nebel hebt sich. Jetzt könnt ihr zu Runas Wacht fahren!' : 'Alle drei Feuer brennen. Auf Runas Deck ist es jetzt heller.', 'epic');
  for (const p of w.players) { giveXp(w, p.id, 90); offerBoons(w, p.id, { title: 'Das Signalfeuer brennt' }); } if (n === NEED) { const boss = w.map.rooms.find((r) => r.type === 'boss'); if (boss) setRoomGates(w, boss.id, false); } if (n === 3) spawnChest(w, i.roomId, i.x + 1.5, i.z + 2.5, 3);
}
InteractableHandlers.add('signal_fire', { canUse: (_w, i) => i.state === 1, use: (w, i) => light(w, i) });
InteractableHandlers.add('boat', {
  /* festgemacht: Im Hafen wird gekämpft, danach geht es durch das Portal heim. In Aufträgen führt vom letzten Anleger kein Kurs mehr weiter. */ canUse: (w, i) => i.state === 0 && !i.data.tied && (!isLeg(w) || nextPort(w) !== undefined),
  use(w, i, by) {
    const lying = w.heroes.some((h) => h.downed && !h.dead), busy = fightsOf(w).some((f) => f.locked && f.active && !f.done) || !!w.nearest(i.x, i.z, 14, (a) => a.team === 'foes' && !a.dead && !!a.mem.alert); // wer von weit weg nur zusieht, hält niemanden auf if (lying || busy) { w.toast(by.id, lying ? 'Richtet zuerst alle auf.' : 'Nicht mitten im Kampf.', 'bad'); return; }
    if (isLeg(w) && unfinished(w)) { w.toast(by.id, 'Hier ist noch etwas zu tun. Folgt dem Pfeil.', 'info'); return; }
    board(w, i); storyAll(w, 'sea_sailed'); if (!w.mem.rowTold) { w.mem.rowTold = true; tell(w, w.players.length > 1 ? 'Rudert mit der Bewegung. Zieht ihr alle in dieselbe Richtung, fahrt ihr schneller.' : 'Rudere mit der Bewegung. Pass auf Felsen und Strudel auf.', 'info'); }
  },
});
InteractableHandlers.add('landing', {
  canUse: (w) => boatOf(w)?.state === 1,
  use(w, i, by: Actor) {
    const b = boatOf(w); if (!b || near(w, b) !== i || (isLeg(w) && i.data.n !== nextPort(w))) return; if (sealed(w, i.data.isle)) { w.toast(by.id, w.state.run.quest ? 'Vor Runas Wacht ist der Nebel zu dicht. Bringt zuerst die Boote in den Hafen.' : `Der Nebel ist zu dicht zum Anlegen. Zündet zuerst ${NEED - w.state.run.sea!.lit.length > 1 ? 'zwei Signalfeuer' : 'noch ein Signalfeuer'} an.`, 'info'); return; }
    const n = i.data.n as number, l = w.map.sea!.landings[n]!; b.x = l.bx; b.z = l.bz; b.rot = l.rot; b.data = { ...b.data, at: n, hull: Math.min(100, (b.data.hull as number) + PATCH) }; w.mem.lastPort = n; b.prompt = isLeg(w) && nextPort(w) === undefined ? '' : 'Alle ins Boot'; ashore(w, b, l); w.emit({ type: 'fx', fx: 'boat_lands', x: l.bx, z: l.bz, r: 3, element: 'physical' }); if (!isLeg(w)) storyAll(w, `isle_${i.data.isle}`); else if (nextPort(w) === undefined && w.state.run.quest?.kind === 'boss') for (const p of w.players) giveXp(w, p.id, 40); /* wer bei Runa anlegt, hat es versucht */
    /* Der Weg zu Runa kommt oft ohne Kampf aus. Ohne jede Erfahrung gälte eine Niederlage gegen sie als nie versucht, und der nächste Anlauf würde nicht leichter. */ if (w.state.spec.quest?.kind === 'boss' && i.data.isle === 'watch') for (const p of w.players) if (!w.lootOf(p.id).xp) giveXp(w, p.id, 40);
  },
});
InteractableHandlers.add('flotsam', { canUse: () => false, use() {} });

// ---------------------------------------------------------------- Wegweiser
/** Ziel auf See. Liefert false, wenn die gewöhnliche Regie zuständig ist (Kampf, Boss, Heimweg). */
export function seaObjective(w: World): boolean {
  const lead = w.players.find((p) => w.isAlive(p) && !p.mem.absent) ?? w.players.find((p) => w.isAlive(p)); // wer getrennt ist, zeigt niemandem den Weg
  const run = w.state.run, sea = run.sea, b = boatOf(w); if (!sea || !b || run.bossId || w.mem.bossDown || fightsOf(w).some((f) => f.locked && !f.done)) return false; if (isLeg(w)) return false; // Aufträge führen selbst (./legs)
  const L = w.map.sea!.landings, open = (id: string) => (id === 'watch' ? sea.lit.length >= NEED : id !== 'pier' && !sea.lit.includes(id as IsleId)), fire = (id: string) => w.state.interactables.find((i) => i.kind === 'signal_fire' && i.data.isle === id);
  const want = L.map((l, n) => ({ l, n })).filter(({ l }) => (sea.lit.length >= NEED ? l.isle === 'watch' : open(l.isle) && l.isle !== 'watch')), from = b.state === 1 ? b : lead ?? b, to = want.sort((p, q) => dist(p.l.bx, p.l.bz, from.x, from.z) - dist(q.l.bx, q.l.bz, from.x, from.z))[0];
  run.objective = sea.lit.length >= NEED ? 'Fahrt zu Runas Wacht' : `Entzündet Signalfeuer (${sea.lit.length}/${NEED})`; if (!to) { run.goal = null; return true; }
  if (b.state === 1) {
    // Auf See gilt der Weg übers Wasser: die Insel mit dem kürzesten Kurs, und der Pfeil führt um Land und Felsen herum
    const way = want.map((q) => ({ n: q.n, d: courseLength(w.map, sea.flood, b, q.n) })).sort((p, q) => p.d - q.d)[0]!, keep = want.find((q) => q.n === w.mem.seaAim), n = keep && courseLength(w.map, sea.flood, b, keep.n) < way.d + 25 ? keep.n : way.d < Infinity ? way.n : to.n; w.mem.seaAim = n; run.goal = courseTo(w.map, sea.flood, b, n); return true;
  }
  const p = lead ?? w.players[0], here = p ? w.map.rooms.reduce((m, r) => (dist(r.x, r.z, p.x, p.z) - r.r < dist(m.x, m.z, p.x, p.z) - m.r ? r : m)) : null, isle = here && isleOf(here);
  if (isle && open(isle)) { if (isle === 'watch') return false; const f = fire(isle); run.goal = f ? { x: f.x, z: f.z } : null; if (f?.state === 1) run.objective = 'Zündet das Signalfeuer an'; return true; }
  run.goal = { x: b.x, z: b.z }; if (b.data.at !== 0 || sea.lit.length) run.objective = `Zurück zum Boot · ${run.objective}`; return true;
}
