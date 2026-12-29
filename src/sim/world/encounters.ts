/** Begegnungen: Zusammenstellung nach Rollen und Budget, Wellen, Hinterhalte, Arenasperre. */
import { withEarlyFoes } from './early';
import { SOLDIER_IDS, type EliteModId, type EnemyId } from '../../contracts/ids';
import type { Actor, MapRoom } from '../../contracts/sim';
import type { EnemyDef } from '../../contracts/defs';
import type { World } from '../World';
import { dist } from '../../core/math';
import { navOf } from '../ai/nav';
import { solidAt } from '../movement';
import { isInside, moveTo, spotInside } from './rescue';
import { isStill } from './noise';
import { hold } from './shared';
import { hushed } from './together';
import { EliteMods, Enemies, Regions } from '../registry';
import { questScale } from '../../data/pace';
import { aid, foeRoom, isGroup, leadPlayer, livingFoes, partyOf, partyScale } from '../party';

export type FightKind = 'guard' | 'ambush' | 'arena' | 'key' | 'trial' | 'boss';
export interface Spawn { id: EnemyId; elite?: EliteModId[] }
export interface FightOpts {
  kind: FightKind; waves: Spawn[][]; /** Raum absperren */ lock?: boolean;
  /** je Gegner, sobald er wirklich erscheint; k = Platz in der Welle */ onSpawn?(w: World, a: Actor, k: number): void;
  onWave?(w: World, wave: number): void; onDone?(w: World): void;
}
export interface Fight extends FightOpts { roomId: number; wave: number; ids: number[]; active: boolean; locked: boolean; t: number; quiet: number; done: boolean; /** warten auf Platz (PARTY.maxFoes) */ waiting: Waiting[]; /** Zeit bis zur nächsten Prüfung, wer drinnen ist */ checkT?: number }
/** Platz in der Welle, Größe der Welle, Grundrichtung */ interface Waiting { s: Spawn; k: number; of: number; base: number; visible: boolean; /** Lebensanteil, falls er schon gekämpft hat und zurücktreten musste */ hp?: number; /** schon einmal aufgerichtet */ risen?: boolean }
/** So viele Gegner darf ein laufender Kampf immer stellen: Hinter verschlossenen Toren wartete er sonst auf Tote, die niemand erreicht. */
const FLOOR = 4;

export const fightsOf = (w: World): Fight[] => (w.mem.fights ??= []);
export const fightIn = (w: World, roomId: number) => fightsOf(w).find((f) => f.roomId === roomId && !f.done);
export const roomById = (w: World, id: number): MapRoom | undefined => w.map.rooms.find((r) => r.id === id);
export const inRoom = (r: MapRoom, a: { x: number; z: number }, pad = 0) => dist(a.x, a.z, r.x, r.z) < r.r + pad;

// ---------------------------------------------------------------- Zusammenstellung
type Role = EnemyDef['role'];
/** Mischungen: jede fordert eine andere Antwort des Duos. `lead` wird zuerst gekauft, `fill` füllt das Budget auf. */
const RECIPES: { id: string; w: number; min: number; lead: Role[]; fill: Role[] }[] = [
  { id: 'Rudel', w: 4, min: 0, lead: ['skirmisher'], fill: ['swarm', 'swarm', 'swarm', 'skirmisher'] },
  { id: 'Phalanx', w: 3, min: 0.15, lead: ['tank', 'ranged'], fill: ['swarm', 'ranged', 'swarm'] },
  { id: 'Zirkel', w: 3, min: 0, lead: ['support', 'ranged'], fill: ['swarm', 'swarm', 'skirmisher'] },
  { id: 'Hetzjagd', w: 2, min: 0.1, lead: ['skirmisher', 'skirmisher'], fill: ['skirmisher', 'swarm'] },
  { id: 'Aderlass', w: 2, min: 0.3, lead: ['drainer'], fill: ['swarm', 'swarm', 'ranged'] },
  { id: 'Riese', w: 1.6, min: 0.45, lead: ['bruiser'], fill: ['swarm', 'swarm'] },
];
/** Trupps von Karhaz' Soldaten, sobald die Gruppe ein Kettenglied hat (mem.soldiers) */
const SQUADS: typeof RECIPES = [
  { id: 'Schildwall', w: 3, min: 0, lead: ['tank', 'ranged'], fill: ['skirmisher', 'ranged', 'support'] },
  { id: 'Marsch', w: 3, min: 0, lead: ['skirmisher', 'support'], fill: ['skirmisher', 'tank', 'swarm'] },
  { id: 'Greifer', w: 2, min: 0, lead: ['drainer', 'skirmisher'], fill: ['swarm', 'swarm', 'ranged', 'drainer'] },
  { id: 'Schanze', w: 1.5, min: 0.4, lead: ['bruiser', 'ranged'], fill: ['ranged', 'skirmisher', 'support'] },
];
/** Etwa jeder fünfte Kampf ab einem Viertel des Wegs. Alle Wellen eines Kampfs entstehen im selben Tick und gehören zusammen. */
function marching(w: World, budget: number, depth: number): boolean {
  if (w.mem.soldiers === 'all') return true; /* auf einer Jagd stehen überall seine Leute */ if (!w.mem.soldiers || depth < 0.25 || budget < 6) return false; const key = `${w.state.tick}:${depth}`;
  if (w.mem.squadKey !== key) { w.mem.squadKey = key; w.mem.squadOn = w.rng.chance(0.2); } return w.mem.squadOn;
}
/** Je angefangene so viele Punkte über dem Deckel wird ein weiterer Gegner zur Elite, höchstens zwei. */
const SURPLUS = 6;
export function compose(w: World, budget: number, depth: number, eliteCount = 0): Spawn[] {
  eliteCount += w.mem.extraElites ?? 0; // Auftrag vom Jagdbrett
  const squad = marching(w, budget, depth), pool = (squad ? SOLDIER_IDS.map((id) => ({ id: id as EnemyId, w: 1 })) : w.state.spec.early ? withEarlyFoes(Regions.get(w.state.spec.regionId).enemies) : Regions.get(w.state.spec.regionId).enemies).map((e) => ({ w: e.w, v: Enemies.get(e.id) })), byRole = (r: Role) => pool.filter((e) => e.v.role === r);
  const fits = (squad ? SQUADS : RECIPES).filter((r) => depth >= r.min && byRole(r.lead[0]!).some((e) => e.v.cost <= budget * 0.6)), recipe = fits.length ? w.rng.weighted(fits.map((v) => ({ w: v.w, v }))) : null;
  const out: Spawn[] = [], most = partyOf(w).maxWave; let left = budget;
  const buy = (role: Role | null) => {
    const afford = (l: typeof pool) => l.filter((e) => e.v.cost <= Math.max(left, 1)), list = afford(role ? byRole(role) : pool), from = list.length ? list : afford(pool); if (!from.length) return false;
    const d = w.rng.weighted(from); if (d.role === 'bruiser' && out.some((s) => Enemies.get(s.id).role === 'bruiser')) return true; if (squad && d.role === 'support' && out.some((s) => s.id === d.id)) return true; // eine Trommel, ein Helfer
    out.push({ id: d.id }); left -= Math.max(0.5, d.cost); return true;
  };
  for (const r of recipe?.lead ?? []) if (left > 0) buy(r);
  for (let i = 0; i < 24 && left >= 1 && out.length < most; i++) if (!buy(recipe ? w.rng.pick(recipe.fill) : null)) break;
  const cheap = pool.reduce((a, b) => (b.v.cost < a.v.cost ? b : a)).v.id; while (out.length < 2) out.push({ id: cheap });
  // Einförmige Trupps aufbrechen: ein Mitglied mit anderer Rolle
  const roles = new Set(out.map((s) => Enemies.get(s.id).role)), other = pool.filter((e) => !roles.has(e.v.role) && e.v.cost <= budget * 0.6); if (roles.size === 1 && out.length > 2 && other.length) out[out.length - 1] = { id: w.rng.weighted(other).id };
  if (isGroup(w) && out.length >= most && left >= 1) eliteCount += Math.min(2, Math.ceil(left / SURPLUS));
  // Eliten sind die teuersten Mitglieder: sie führen die Gruppe an.
  const lead = [...out].sort((a, b) => Enemies.get(b.id).cost - Enemies.get(a.id).cost); for (let i = 0; i < eliteCount && i < lead.length; i++) lead[i]!.elite = eliteMods(w, depth);
  return out;
}
export function eliteMods(w: World, depth: number): EliteModId[] {
  const known = EliteMods.ids() as EliteModId[], all: EliteModId[] = known.length ? known : ['frenzied', 'shielded', 'swift', 'vampiric'], d = w.state.spec.difficulty;
  const n = Math.min(3, 1 + (w.rng.chance(depth * 0.5) ? 1 : 0) + (d === 'nightmare' || d === 'eclipse' ? 1 : 0)); return w.rng.shuffle([...all]).slice(0, n);
}
/** Budget einer Welle: wächst mit der Tiefe; in der Gruppe kommen mehr Gegner. */
export const waveBudget = (w: World, depth: number, k = 1) => (6 + depth * 8) * partyOf(w).waveBudget * aid(w) * k * questScale('foes', w.state.spec.quest, w.players.length);

// ---------------------------------------------------------------- Ablauf
export function startFight(w: World, roomId: number, o: FightOpts): Fight {
  const f: Fight = { ...o, roomId, wave: 0, ids: [], active: o.kind !== 'guard', locked: false, t: 0, quiet: 0, done: false, waiting: [] };
  fightsOf(w).push(f); (w.mem.spawned ??= {})[roomId] = true; spawnWave(w, f); return f;
}
/** Höchstens ein Heiler und ein Beschwörer zugleich: Mehrere halten sich gegenseitig am Leben, und bei den zäheren Gegnern der Aufträge käme man allein nicht dagegen an. Wer von der vorigen Welle noch steht, zählt mit. Wer zu viel ist, wird durch den häufigsten Gegner des Gebiets ersetzt. */
const kindOf = (id: EnemyId): 'heal' | 'call' | null => (Enemies.get(id).role === 'support' ? 'heal' : id === 'mist_witch' /* ruft Schattlinge */ ? 'call' : null);
function thin(w: World, roomId: number, l: Spawn[]): Spawn[] {
  const usual = Regions.get(w.state.spec.regionId).enemies, plain = usual.reduce((a, b) => (b.w > a.w ? b : a)).id, r = roomById(w, roomId), seen = new Set<string>();
  if (r) for (const a of w.state.actors) if (a.team === 'foes' && !a.dead && usual.some((e) => e.id === a.defId) && dist(a.x, a.z, r.x, r.z) < r.r + 6) { const kind = kindOf(a.defId as EnemyId); if (kind) seen.add(kind); }
  return l.map((s) => { const kind = usual.some((e) => e.id === s.id) ? kindOf(s.id) : null; if (!kind) return s; if (!seen.has(kind)) { seen.add(kind); return s; } return { ...s, id: plain }; });
}
function spawnWave(w: World, f: Fight) {
  const wave = f.waves[f.wave++]!, list = w.state.spec.quest ? thin(w, f.roomId, wave) : wave, visible = f.kind === 'guard' && f.wave === 1, base = w.rng.range(0, Math.PI * 2);
  list.forEach((s, k) => f.waiting.push({ s, k, of: list.length, base, visible })); admit(w, f);
  if (f.wave > 1) { w.emit({ type: 'room', roomId: f.roomId, what: 'wave' }); f.onWave?.(w, f.wave); }
}
/** Lässt Wartende ein, solange Platz ist. Im Bosskampf gehen dessen Helfer vor. */
function admit(w: World, f: Fight) {
  if (!f.waiting.length) return; const boss = w.actor(w.state.run.bossId), room = foeRoom(w) - (boss && !boss.dead ? 4 : 0); let least = f.active ? FLOOR - living(w, f).length : 0;
  if (isGroup(w)) {
    if (!f.locked && (boss && !boss.dead ? w.mem.bossLock !== undefined : fightsOf(w).some((o) => o.locked))) return; // alle Helden stehen hinter anderen Toren
    if (!f.locked) least = Math.min(least, partyOf(w).maxFoes + FLOOR - livingFoes(w)); // verstreute Helden wecken mehrere Räume: Das Mindestmaß gilt dann für alle zusammen
  }
  const n = Math.max(room, least);
  if (n <= 0) return; const heroes = w.heroes.filter((h) => w.isAlive(h)); for (const q of f.waiting.splice(0, n)) appear(w, f, q, heroes);
}
function appear(w: World, f: Fight, q: Waiting, heroes: Actor[]) {
  const room = roomById(w, f.roomId)!, { s, k: i, of, base, visible } = q, def = Enemies.get(s.id), back = def.role === 'ranged' || def.role === 'support'; let best = { x: room.x, z: room.z }, bs = -Infinity;
  for (let k = 0; k < 10; k++) { // Nahkämpfer vorn, Zauberer hinten; niemand erscheint auf den Helden
    const a = visible ? base + w.rng.range(-0.9, 0.9) : f.kind === 'ambush' ? base + (i / of) * Math.PI * 2 + w.rng.range(-0.2, 0.2) : w.rng.range(0, Math.PI * 2), d = room.r * (f.kind === 'ambush' ? 0.72 : w.rng.range(0.25, 0.8));
    const x = room.x + Math.sin(a) * d, z = room.z + Math.cos(a) * d; if (solidAt(w.map, x, z)) continue;
    const near = Math.min(99, ...heroes.map((h) => dist(h.x, h.z, x, z))), sc = (near < 5 ? -50 + near : 0) + (back ? near : -near * 0.4) + w.rng.range(0, 4); if (sc > bs) { bs = sc; best = { x, z }; }
  }
  // Rundum Grube oder Mauer: weiter am Kreis entlang suchen, denn die Raummitte ist oft genau da, wo die Helden stehen
  if (bs === -Infinity) for (const d of [0.72, 0.5, 0.88, 0.3]) for (let k = 0; k < 24; k++) {
    const a = base + (i / of) * Math.PI * 2 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), x = room.x + Math.sin(a) * room.r * d, z = room.z + Math.cos(a) * room.r * d; if (solidAt(w.map, x, z)) continue;
    const near = Math.min(99, ...heroes.map((h) => dist(h.x, h.z, x, z))), sc = Math.min(near, 5) * 10 - k * 0.1; if (sc > bs) { bs = sc; best = { x, z }; }
  }
  const a = w.spawnEnemy(s.id, best.x, best.z, { level: w.mem.level as number, elite: s.elite, look: visible ? 'none' : 'emerge', roomId: room.id }); if (a.radius > BROAD) wayOut(w, room, a, heroes); if (!visible || f.active) a.mem.alert = true; f.ids.push(a.id); if (f.onSpawn) { a.mem.place = i; f.onSpawn(w, a, i); } if (q.hp) a.hp = a.stats.maxHp * q.hp; if (q.risen) a.mem.risen = true; if (a.boss) a.mem.den = { x: room.x, z: room.z, r: room.r };
}
/** Ab dieser Breite passt ein Gegner nicht mehr überall hindurch */ const BROAD = 0.85;
/** Wer in einer Nische erscheint, aus der nur Kleinere herauskommen, stünde dort bis zum Ende: Er rückt an eine Stelle, von der ein Weg zu den Helden führt. Stehen sie noch vor dem Raum, zählt dessen Mitte. Alle Fragen gelten einem Ziel, sonst wären es zu viele Wegfelder in einem Tick (ai/nav). */
function wayOut(w: World, r: MapRoom, a: Actor, heroes: Actor[]) {
  const n = navOf(w), to = heroes.find((h) => inRoom(r, h)) ?? r, comes = (p: { x: number; z: number }) => n.pathLength(p.x, p.z, to.x, to.z, a.radius) < Infinity; if (comes(a)) return;
  for (const d of [0.72, 0.5, 0.3, 0]) for (let k = 0; k < 12; k++) {
    const an = (k / 12) * Math.PI * 2, p = spotInside(w, r.id, { x: r.x + Math.sin(an) * r.r * d, z: r.z + Math.cos(an) * r.r * d }, a.radius, 0); if (heroes.some((h) => dist(h.x, h.z, p.x, p.z) < 4) || !comes(p)) continue;
    a.x = a.px = p.x; a.z = a.pz = p.z; return;
  }
}
/** Ein Platz wurde endgültig frei: Kommende Wellen schrumpfen auf das, was die Verbliebenen erwartet hätte. */
export function shrinkFights(w: World, from: number, to: number) {
  const a = partyScale(from), b = partyScale(to), k = b.waveBudget / a.waveBudget, ke = b.keyElites / a.keyElites;
  const trim = <T,>(l: T[], elite: (v: T) => boolean): T[] => {
    const most = Math.min(b.maxWave, Math.max(Math.min(2, l.length), Math.round(l.length * k))), chiefs = l.filter(elite), keep = new Set(chiefs.slice(0, Math.max(1, Math.round(chiefs.length * ke))));
    for (const v of l) { if (keep.size >= most) break; if (!elite(v)) keep.add(v); } return l.filter((v) => keep.has(v));
  };
  for (const f of fightsOf(w)) { if (f.done) continue; f.waiting = trim(f.waiting, (q) => !!q.s.elite?.length); for (let i = f.wave; i < f.waves.length; i++) f.waves[i] = trim(f.waves[i]!, (s) => !!s.elite?.length); }
}
/** Jemand kam dazu: Kommende Wellen begonnener Kämpfe wachsen auf das, was die größere Gruppe erwartet hätte. Eliten kommen erst mit neuen Kämpfen dazu. */
export function growFights(w: World, from: number, to: number) {
  const b = partyScale(to), k = b.waveBudget / partyScale(from).waveBudget; if (k <= 1) return;
  for (const f of fightsOf(w)) for (let i = f.wave; !f.done && i < f.waves.length; i++) {
    const l = f.waves[i]!, plain = l.filter((s) => !s.elite?.length && Enemies.get(s.id).role !== 'bruiser'), n = Math.min(b.maxWave, Math.round(l.length * k)); if (plain.length) f.waves[i] = [...l, ...Array.from({ length: Math.max(0, n - l.length) }, () => ({ id: w.rng.pick(plain).id }))];
  }
}
/** Setzt einen Gegner in den Raum, mit Abstand zu den Helden. */
function callIn(w: World, r: MapRoom, a: Actor) {
  const an = w.rng.range(0, Math.PI * 2), d = r.r * w.rng.range(0.1, 0.6), p = spotInside(w, r.id, { x: r.x + Math.sin(an) * d, z: r.z + Math.cos(an) * d }, a.radius, 5);
  moveTo(w, a, p, 'portal_pull'); a.mem.alert = true; a.mem.outT = 0; w.emit({ type: 'spawn', actorId: a.id, look: 'emerge' });
}
const living = (w: World, f: Fight): Actor[] => f.ids.map((id) => w.actor(id)).filter((a): a is Actor => !!a && !a.dead);

export function setRoomGates(w: World, roomId: number, closed: boolean) {
  for (const g of w.state.gates) if (g.look !== 'hidden' && ((g.roomId === roomId && !w.mem.keepGate?.[g.id]) || (g.also !== undefined && g.also === roomId))) hold(w, g, roomId, closed);
}
/** Schließt den Raum und holt Nachzügler herein: niemand kämpft vor verschlossenem Tor. */
export function lockRoom(w: World, roomId: number) {
  const fan = isGroup(w); let late = 0; // Ankunft gefächert, damit niemand übereinandersteht
  const r = roomById(w, roomId)!, lead = w.players.find((p) => w.isAlive(p) && inRoom(r, p, -1)) ?? w.players[0]!;
  for (const h of w.heroes) if (!h.dead && (!inRoom(r, h, -0.8) || !isInside(w, roomId, h))) {
    const side = fan ? [0, 1.3, -1.3, 2.6][late++ % 4]! : 0, d = Math.max(0.1, dist(lead.x, lead.z, r.x, r.z));
    moveTo(w, h, spotInside(w, roomId, { x: lead.x + (r.x - lead.x) * 0.15 + ((r.z - lead.z) / d) * side, z: lead.z + (r.z - lead.z) * 0.15 - ((r.x - lead.x) / d) * side }, h.radius, fan ? 0.9 : 0), 'portal_pull');
  }
  setRoomGates(w, roomId, true); if (fan) standBack(w, roomId); w.emit({ type: 'room', roomId, what: 'locked' });
}
/**
 * Die Tore einer Gruppe sind zu: Gegner anderer Räume treten zurück und warten, bis wieder jemand zu ihnen kann. Verstreute Helden wecken
 * sonst so viele, dass die Obergrenze bricht, im verschlossenen Raum nur Einzelne nachrücken und der Boss keine Helfer mehr rufen kann.
 */
function standBack(w: World, roomId: number) {
  for (const f of fightsOf(w)) if (!f.done && f.roomId !== roomId && !f.locked) for (const a of living(w, f)) {
    if (isInside(w, roomId, a)) continue; for (const m of w.state.actors.filter((b) => b.ownerId === a.id)) w.removeActor(m.id);
    f.waiting.push({ s: { id: a.defId as EnemyId, elite: a.elite.length ? a.elite : undefined }, k: a.mem.place ?? 0, of: 1, base: w.rng.range(0, Math.PI * 2), visible: !f.active, hp: a.hp / a.stats.maxHp, ...(a.mem.risen ? { risen: true } : null) }); f.ids.splice(f.ids.indexOf(a.id), 1); w.removeActor(a.id);
  }
}
/** Holt Helden herein, die länger als eine Sekunde außerhalb der geschlossenen Tore stehen. */
export function gatherHeroes(w: World, roomId: number, dt: number) {
  const room = roomById(w, roomId)!; for (const h of w.heroes) { if (h.dead || isInside(w, roomId, h)) { h.mem.outT = 0; continue; } if ((h.mem.outT = (h.mem.outT ?? 0) + dt) > 1) { h.mem.outT = 0; moveTo(w, h, spotInside(w, roomId, room, h.radius), 'portal_pull'); } }
}
export function updateFights(w: World, dt: number) {
  // Laufende Kämpfe bekommen freie Plätze vor schlafenden Wachen.
  const all = [...fightsOf(w)]; if (all.some((f) => f.waiting.length)) for (const on of [true, false]) for (const f of all) if (!f.done && f.active === on) admit(w, f);
  for (const f of all) {
    if (f.done) continue; const room = roomById(w, f.roomId)!, alive = living(w, f); f.t += dt;
    if (!f.active && (alive.some((a) => a.mem.alert || a.hp < a.stats.maxHp) || (!isStill(w) && !hushed(w) && w.players.some((p) => inRoom(room, p, -2))))) { f.active = true; for (const a of alive) a.mem.alert = true; }
    if (f.lock && f.active && !f.locked && w.players.some((p) => w.isAlive(p) && inRoom(room, p, -2.5))) { f.locked = true; lockRoom(w, f.roomId); for (const a of alive) if (!isInside(w, room.id, a)) callIn(w, room, a); }
    if (!f.active) continue;
    // Hinter verschlossenen Toren zählt nur, wer drinnen ist: Ausgesperrte kommen herein, Gegner wie Helden.
    if (f.locked && (f.checkT = (f.checkT ?? 0) - dt) <= 0) {
      f.checkT = 0.5; const out = (a: Actor) => (a.mem.outT = isInside(w, room.id, a) ? 0 : (a.mem.outT ?? 0) + 0.5);
      if (f.kind !== 'boss') for (const a of alive) if (out(a) > 2.5) callIn(w, room, a);
      gatherHeroes(w, room.id, 0.5);
    }
    if (f.kind !== 'boss') {
      const total = f.waves[f.wave - 1]?.length ?? 0; if (f.wave < f.waves.length && alive.length + f.waiting.length <= Math.floor(total * 0.25)) { spawnWave(w, f); continue; }
      // Verirrte Nachzügler: nach langer Stille zu den Helden holen, damit kein Raum offen bleibt
      f.quiet = alive.some((a) => (a.mem.lastHp ?? a.hp) !== a.hp) || alive.length > 3 ? 0 : f.quiet + dt; for (const a of alive) a.mem.lastHp = a.hp;
      if (f.quiet > 18 && alive.length) { f.quiet = 0; const p = leadPlayer(w, [room]); if (p) for (const a of alive) if (dist(a.x, a.z, p.x, p.z) > 9) callIn(w, room, a); }
    }
    if (alive.length || f.waiting.length || f.wave < f.waves.length) continue;
    f.done = true; w.mem.fights = fightsOf(w).filter((o) => o !== f); if (f.locked) setRoomGates(w, f.roomId, false);
    const run = w.state.run; if (!run.cleared.includes(f.roomId)) run.cleared.push(f.roomId); w.emit({ type: 'room', roomId: f.roomId, what: 'cleared' }); f.onDone?.(w);
  }
}
