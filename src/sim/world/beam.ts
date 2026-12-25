/**
 * Regel der Wüste: Der Leuchtturm wirft einen Lichtstreifen, der über den Bogen der Karte hin und her pendelt. Im Licht wird Helden heiß, Gegner sind geblendet.
 * Hohe Steine und Wände werfen Schatten vom Turm weg. Weil der Turm steht, ist Schatten Teil der Karte: Er wird einmal je Karte berechnet, nicht je Schritt.
 * Zustand übertragen: `run.beam`. Hitze liegt in `mem.sun` (0..100), sichtbar ist nur die Stufe als Zustand `heat`.
 */
import type { Actor, BeamState, Interactable, LevelMap, Team, Zone } from '../../contracts/sim';
import { SOLID, type EnemyId, type PropKind } from '../../contracts/ids';
import type { World } from '../World';
import { TAU, angleDiff, hypot, wrapAngle } from '../../core/math';
import { hash2 } from '../../core/rng';
import { InteractableHandlers } from '../registry';
import { SAND_PERK } from '../../data/stages';
import type { Carry } from './carry';
import { num, upTo, whole } from './events/keep';
import { shapeHits } from '../combat/shapes';

/** Halbe Breite des Strahls am Boden, `d` Meter vor dem Turm (längs der Achse gemessen); die Darstellung zeichnet denselben Streifen */ export const beamHalf = (d: number): number => 3 + 0.04 * d;
/** Dauer eines Wegs von einem Rand des Bogens zum anderen */ export const BEAM_SWEEP = 16;
/** So weit schwenkt er über die Karte hinaus */ export const BEAM_MARGIN = (12 * Math.PI) / 180;
/** Drehung, wenn eine Kurbel oder der Boss ihn schwenkt */ const SWING = 1.8;
/** Länge des Schattens hinter Steinen und hinter Wänden */ export const SHADE_LEN = 9, WALL_SHADE = 4;
/** So lange steht der Strahl nach der Kurbel, so lange ruhen danach alle Kurbeln */ export const CRANK_HOLD = 9, CRANK_PAUSE = 20;
/** Punkte je Sekunde: eine Stufe sind 20 */ const RISE = 20 / 0.7, COOL = 100 / 6;
/** Stufe, ab der die Ausdauer langsamer kommt, ab der man verbrennt */ export const HEAT = { tired: 3, burning: 5 } as const;
/** Verlust je Sekunde auf der letzten Stufe; unter diesem Anteil hört er auf, denn Hitze allein tötet nicht */ const LOSS = 0.03, FLOOR = 0.2;
/** So lange bleibt ein Gegner geblendet, nachdem er aus dem Licht ist */ export const DAZZLE = 2;
/** s, bis die Warnung vor dem Verbrennen wiederkommt; dazwischen zeigt der Zustand unter der Lebensleiste die Hitze */ const NAG = 25;
/** Ein Auftrag kann die Pause verkürzen (`w.mem`, folgt drüben wieder aus dem Auftrag) */
export const crankPause = (w: World): number => (w.mem.crankPause as number | undefined) ?? CRANK_PAUSE;
export const CRANK_PROMPT = 'Turmlicht hierher drehen';

// ---------------------------------------------------------------- Schatten
/** Requisiten, die Schatten werfen, so breit wie ihr Körper */ export const SHADES: ReadonlySet<PropKind> = new Set<PropKind>(['wind_stone', 'buried_colossus']);
/** Hinter diesen Füllungen ist Schatten; über Wasser und Abgrund geht das Licht hinweg */ const TALL = new Set<number>([SOLID.wall, SOLID.cliff, SOLID.forest, SOLID.ruin]);
interface Stone { x: number; z: number; r: number }
interface Shade { x: number; z: number; /** 1 = immer im Schatten: hinter Wänden, unter den Zeltplanen von Start und Lager */ cells: Uint8Array }
const shades = new WeakMap<LevelMap, Shade>(), stones = new WeakMap<LevelMap, Stone[]>();
function stonesOf(m: LevelMap): Stone[] { let l = stones.get(m); if (!l) stones.set(m, (l = m.props.filter((p) => SHADES.has(p.kind) && !p.hidden).map((p) => ({ x: p.x, z: p.z, r: p.collide })))); return l; }
function shadeOf(m: LevelMap, b: { x: number; z: number }): Shade {
  let s = shades.get(m); if (s && s.x === b.x && s.z === b.z) return s;
  const { w, h } = m, cells = new Uint8Array(w * h), tents = m.rooms.filter((r) => r.type === 'start' || r.type === 'camp');
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, px = x + 0.5, pz = z + 0.5; if (tents.some((r) => hypot(r.x - px, r.z - pz) < r.r + 1)) { cells[i] = 1; continue; } if (m.solid[i]) continue; const d = hypot(b.x - px, b.z - pz) || 1, ux = (b.x - px) / d, uz = (b.z - pz) / d;
    for (let k = 0.5; k <= WALL_SHADE && k < d; k += 0.5) { const cx = Math.floor(px + ux * k), cz = Math.floor(pz + uz * k); if (cx < 0 || cz < 0 || cx >= w || cz >= h) break; const j = cz * w + cx; if (m.solid[j] && TALL.has(m.fill[j]!)) { cells[i] = 1; break; } }
  }
  s = { x: b.x, z: b.z, cells }; shades.set(m, s); return s;
}
/** Liegt der Punkt im Schatten dieses Steins, wenn das Licht von (ox, oz) kommt? */
function behind(q: Stone, ox: number, oz: number, x: number, z: number): boolean {
  const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > (SHADE_LEN + q.r) ** 2) return false;
  const lx = q.x - ox, lz = q.z - oz, l = Math.sqrt(lx * lx + lz * lz) || 1, along = (dx * lx + dz * lz) / l; return along >= 0 && along <= SHADE_LEN && Math.abs(dx * lz - dz * lx) / l <= q.r;
}

/** Bewegliches, je Schritt einmal gesammelt: zerbrechliche Steine und Zonen mit den Schlagworten `light` und `shade` */
interface Moving { tick: number; zones: number; things: number; stones: Interactable[]; light: Zone[]; shade: Zone[] }
const moving = new WeakMap<World, Moving>();
function look(w: World): Moving {
  const s = w.state; let m = moving.get(w); if (m && m.tick === s.tick && m.zones === s.zones.length && m.things === s.interactables.length) return m;
  if (!m) moving.set(w, (m = { tick: 0, zones: 0, things: 0, stones: [], light: [], shade: [] })); m.tick = s.tick; m.zones = s.zones.length; m.things = s.interactables.length; m.stones.length = m.light.length = m.shade.length = 0;
  if (s.run.beam) for (const i of s.interactables) if (i.kind === 'wind_stone') m.stones.push(i); for (const z of s.zones) if (z.tags.includes('light')) m.light.push(z); else if (z.tags.includes('shade')) m.shade.push(z); return m;
}
const covers = (l: Zone[], x: number, z: number, not?: Team) => { for (const q of l) if (q.t >= q.arm && q.team !== not && shapeHits(q.shape, q.x, q.z, q.rot, x, z, 0)) return true; return false; };

/** Schatten vor einer beliebigen Lichtquelle, nur durch Steine: für kleine Lichtbahnen von Gegnern und Bossen. */
export function shadedFrom(w: World, ox: number, oz: number, x: number, z: number): boolean {
  for (const q of stonesOf(w.map)) if (behind(q, ox, oz, x, z)) return true;
  for (const i of look(w).stones) if (i.state !== 2 && behind({ x: i.x, z: i.z, r: i.data.r ?? i.radius }, ox, oz, x, z)) return true; return false;
}
/** Ist der Punkt vor dem Turmlicht sicher, ganz gleich, wo der Strahl gerade steht? */
export function isShaded(w: World, x: number, z: number): boolean {
  const b = w.state.run.beam; if (!b) return true; const cx = Math.floor(x), cz = Math.floor(z), m = w.map; if (cx >= 0 && cz >= 0 && cx < m.w && cz < m.h && shadeOf(m, b).cells[cz * m.w + cx]) return true;
  return shadedFrom(w, b.x, b.z, x, z) || covers(look(w).shade, x, z);
}
/** Liegt der Punkt im Streifen, Schatten nicht mitgerechnet? */
export const inBeam = (b: Pick<BeamState, 'x' | 'z' | 'a'>, x: number, z: number, a = b.a): boolean => { const s = Math.sin(a), c = Math.cos(a), dx = x - b.x, dz = z - b.z; const d = dx * s + dz * c; return d > 0 && Math.abs(dx * c - dz * s) <= beamHalf(d); };
/** Steht der Punkt im Licht? Zählt den Strahl und jede Zone mit dem Schlagwort `light`. Mit `team` zählen nur Zonen der anderen Seite. */
export function isLit(w: World, x: number, z: number, team?: Team): boolean {
  const b = w.state.run.beam; if (b && inBeam(b, x, z) && !isShaded(w, x, z)) return true; const m = look(w); return m.light.length > 0 && covers(m.light, x, z, team) && !covers(m.shade, x, z);
}
/** Kommt der Strahl innerhalb von `sec` Sekunden hier vorbei? */
export function litSoon(w: World, x: number, z: number, sec: number): boolean {
  const b = w.state.run.beam; if (!b || isShaded(w, x, z)) return isLit(w, x, z); const aim = ctl(w).aim; if (aim !== null && inBeam(b, x, z, aim)) return true;
  for (let t = 0; t <= sec; t += 0.25) if (inBeam(b, x, z, ahead(w, b, t))) return true; return isLit(w, x, z);
}

// ---------------------------------------------------------------- Strahl
/** Steuerung: `aim` Zielwinkel eines Schwenks, `hold` danach stillstehen, `turn` übliche Drehung (Vorzeichen = letzte Richtung), `arc` Bogen, über den er pendelt (null = dreht frei), `wait` Ruhe der Kurbeln, `owner` Boss am Hebel */
interface Control { aim: number | null; speed: number; hold: number; turn: number; arc: Arc | null; wait: number; owner: number; shut: boolean }
/** Mitte und halber Winkel eines Bogens */ export interface Arc { mid: number; half: number }
const ctl = (w: World): Control => (w.mem.beam ??= { aim: null, speed: SWING, hold: 0, turn: 0, arc: null, wait: 0, owner: 0, shut: false });
const arcs = new WeakMap<LevelMap, Arc & { x: number; z: number }>();
/** Bogen, in dem die Karte vom Turm aus liegt, samt Rand: alles außer der größten Lücke ohne begehbaren Boden. Einmal je Karte. */
export function beamArc(m: LevelMap, o: { x: number; z: number }): Arc {
  const old = arcs.get(m); if (old && old.x === o.x && old.z === o.z) return old; const N = 720, seen = new Uint8Array(N);
  for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) if (!m.solid[z * m.w + x]) seen[Math.floor(((wrapAngle(Math.atan2(x + 0.5 - o.x, z + 0.5 - o.z)) + Math.PI) / TAU) * N) % N] = 1;
  let gap = 0, end = 0; for (let i = 0, run = 0; i < N * 2; i++) { if (seen[i % N]) run = 0; else if (++run > gap && run <= N) { gap = run; end = i; } }
  const half = Math.min(Math.PI - 0.02, ((N - gap) / N) * Math.PI + BEAM_MARGIN), a = { x: o.x, z: o.z, half, mid: wrapAngle(((end + 1 + (N - gap) / 2) / N) * TAU - Math.PI) }; arcs.set(m, a); return a;
}
const home = (w: World, b: { x: number; z: number }): Pick<Control, 'arc' | 'turn'> => { const arc = beamArc(w.map, b); return { arc, turn: (arc.half * 2) / BEAM_SWEEP }; };
/** Richtung der nächsten Bewegung: am Rand des Bogens immer nach innen, sonst wie zuvor */
const course = (c: Control, a: number): number => { if (!c.arc) return c.turn; const r = angleDiff(c.arc.mid, a), v = Math.abs(c.turn); return (c.turn = r >= c.arc.half - 1e-6 ? -v : r <= 1e-6 - c.arc.half ? v : c.turn); };
/** Winkel in `t` Sekunden, wenn niemand eingreift */
function ahead(w: World, b: BeamState, t: number): number { const { arc } = ctl(w), a = b.a + b.w * t; if (!arc || !b.w) return a; const r0 = angleDiff(arc.mid, b.a), r = r0 + b.w * t, over = Math.abs(r) - arc.half; return over > 0 && Math.abs(r0) <= arc.half ? arc.mid + Math.sign(r) * (arc.half - over) : a; }
/** Richtet den Strahl beim Start ein, wo die Karte einen Turm hat. Wo er im Bogen anfängt und wohin er zuerst schwenkt, hängt am Startwert. */
export function initBeam(w: World) {
  const t = w.map.tower; if (!t) return; const c = ctl(w), k = hash2(w.state.spec.seed, 0xbea3) / 4294967296; Object.assign(c, home(w, t)); const { mid, half } = c.arc!; if (k * 64 % 1 < 0.5) c.turn = -c.turn;
  w.state.run.beam = { x: t.x, z: t.z, a: wrapAngle(mid + half * (k * 1.8 - 0.9)), w: c.turn, held: 0 };
}
/** Setzt den Strahl sofort, auch wo noch keiner ist (Boss, Tests). Mit `w` dreht er sich so weiter, ohne zu pendeln, bis jemand etwas anderes sagt. */
export function setBeam(w: World, o: Partial<BeamState>): BeamState {
  const c = ctl(w), b = (w.state.run.beam ??= { x: 0, z: 0, a: 0, w: 0, held: 0 }); c.aim = null; Object.assign(b, o); b.a = wrapAngle(b.a); if (o.w !== undefined) { c.turn = o.w; c.arc = null; } return b;
}
/** Schwenkt auf kürzestem Weg auf einen Punkt und bleibt dort `hold` Sekunden; danach geht es weiter wie zuvor. */
export function aimBeam(w: World, x: number, z: number, o: { hold?: number; speed?: number } = {}) {
  const b = w.state.run.beam, c = ctl(w); if (!b) return; c.aim = Math.atan2(x - b.x, z - b.z); c.speed = o.speed ?? SWING; c.hold = o.hold ?? CRANK_HOLD; b.held = 0;
}
/** Lässt den Strahl über einen Bogen um `mid` pendeln, mit `speed` rad/s (Boss). Steht er außerhalb, kommt er mit diesem Tempo herein. */
export function swayBeam(w: World, mid: number, half: number, speed: number) {
  const b = w.state.run.beam, c = ctl(w); if (!b) return; c.aim = null; c.arc = { mid: wrapAngle(mid), half }; c.turn = Math.sign(c.turn || 1) * speed; b.held = 0; b.w = course(c, b.a);
}
/** Hält den Strahl an, wo er gerade steht. */
export function holdBeam(w: World, sec: number) { const b = w.state.run.beam; if (!b) return; ctl(w).aim = null; b.w = 0; b.held = sec; }
/** Ein Boss übernimmt den Turm: Die Kurbeln sind gesperrt, bis er fällt oder `freeBeam` ruft. */
export function steerBeam(w: World, by: Actor) { ctl(w).owner = by.id; }
/** Zurück zum gewöhnlichen Pendeln */
export function freeBeam(w: World) { const b = w.state.run.beam, c = ctl(w); c.owner = 0; c.aim = null; if (b) { const back = c.turn < 0; Object.assign(c, home(w, b)); if (back) c.turn = -c.turn; b.held = 0; b.w = course(c, b.a); const { mid, half } = c.arc!, r = angleDiff(mid, b.a); if (Math.abs(r) > half) { c.aim = mid + Math.sign(r) * half; c.speed = SWING; c.hold = 0; } /* von draußen zügig herein */ } }
/** Können die Kurbeln gerade nicht? */
export const cranksShut = (w: World): boolean => { const c = ctl(w), b = w.state.run.beam; return !b || !!c.owner || c.aim !== null || b.held > 0 || c.wait > 0; };

function turn(w: World, b: BeamState, dt: number) {
  const c = ctl(w); if (c.owner && !w.isAlive(w.actor(c.owner))) freeBeam(w);
  if (c.aim !== null) { const d = angleDiff(b.a, c.aim); if (Math.abs(d) <= c.speed * dt) { b.a = wrapAngle(c.aim); c.aim = null; b.held = c.hold; b.w = c.hold > 0 ? 0 : course(c, b.a); } else { b.w = Math.sign(d) * c.speed; b.a = wrapAngle(b.a + b.w * dt); } }
  else if (b.held > 0) { b.held = Math.max(0, b.held - dt); if (!b.held) b.w = course(c, b.a); }
  else { const to = ahead(w, b, dt); if (Math.abs(angleDiff(b.a + b.w * dt, to)) > 1e-12) c.turn = -c.turn; /* am Rand umgekehrt */ b.a = wrapAngle(to); if (b.w) b.w = course(c, b.a); if (c.wait > 0) c.wait = Math.max(0, c.wait - dt); }
  const shut = cranksShut(w); if (shut !== c.shut) { c.shut = shut; for (const i of w.state.interactables) if (i.kind === 'crank') { i.state = shut ? 1 : 0; i.prompt = shut ? '' : CRANK_PROMPT; i.progress = 0; } }
}

// ---------------------------------------------------------------- Hitze der Helden
export const heatOf = (a: Actor): number => (a.mem.sun as number | undefined) ?? 0;
export const heatStageOf = (a: Actor): number => Math.floor(heatOf(a) / 20 + 1e-6);
/** Verändert die Hitze um `by` Punkte (100 = Stufe 5): Gegner erhitzen, Wasser kühlt. Begleiter führen sie mit, damit sie wie Spieler Schatten suchen, leiden aber nicht. */
export function addHeat(w: World, a: Actor, by: number) { if (a.team !== 'heroes' || !w.isAlive(a) || (by < 0 && !a.mem.sun)) return; a.mem.sun = Math.max(0, Math.min(100, heatOf(a) + by)); if (a.kind === 'player') show(w, a); }
/** So viel langsamer steigt die Hitze, wenn etwas dagegen hilft (Brunnen, Kopftuch) */ export const COOLER = 0.6;
/** Kühlt sofort ganz ab (Brunnen). */
export const coolDown = (w: World, a: Actor) => addHeat(w, a, -100);
/** Der Zustand trägt die Stufe; seine Zeit steht still wie bei der Kälte. */
function show(w: World, a: Actor) {
  const n = heatStageOf(a), cur = a.statuses.find((s) => s.id === 'heat'); if (!n) { if (cur) w.clearStatus(a, 'heat'); return; }
  if (!cur) { w.status(a, 'heat', 4, { stacks: n }); return; } cur.t = cur.dur = 4; if (cur.stacks === n) return;
  if (n > cur.stacks) { if (n === HEAT.tired && !a.mem.sunTold && a.mem.bright === undefined /* dort hilft kein Stein, nur der wandernde Schatten */) { a.mem.sunTold = true; w.toast(a.id, 'Dir wird heiß. Stell dich hinter einen hohen Stein.', 'info'); } if (n === HEAT.burning && w.state.time >= (a.mem.burnTold ?? 0)) { a.mem.burnTold = w.state.time + NAG; w.toast(a.id, 'Du verbrennst im Licht! Lauf in den Schatten.', 'bad'); } }
  cur.stacks = n;
}
function burn(w: World, a: Actor, dt: number) {
  w.state.run.scorched = true; const low = a.stats.maxHp * FLOOR; if (a.hp <= low) return; a.hp = Math.max(low, a.hp - a.stats.maxHp * LOSS * dt); a.mem.sunT = (a.mem.sunT ?? 0) + dt; if (a.mem.sunT < 1) return;
  a.mem.sunT = 0; w.emit({ type: 'hit', srcId: 0, dstId: a.id, x: a.x, z: a.z, amount: Math.round(a.stats.maxHp * LOSS), crit: false, element: 'fire', heavy: false, blocked: false, shielded: false, dot: true, dir: 0 });
}

// ---------------------------------------------------------------- Gegner im Licht
/** `lit`: steht er im Licht? `first`: eben erst hineingeraten. `since`: Sekunden im Licht. Einmal kommt noch ein Aufruf mit lit = false, wenn er es verlässt. */
export interface Lit { lit: boolean; first: boolean; since: number; dt: number }
/** Eigenes Verhalten im Licht. true = wird nicht geblendet, false = wird geblendet; ohne Antwort gilt: Bosse nicht, alle anderen schon. */
export type LitFn = (w: World, a: Actor, s: Lit) => boolean | void;
const LIT = new Map<string, LitFn>();
/** Meldet für eine Gegnerart eigenes Verhalten im Licht an (je Art eines, das letzte gilt). */
export const onLit = (defId: EnemyId, fn: LitFn) => { LIT.set(defId, fn); };
/** Steht dieser Gegner gerade im Licht? Für Hirne, Stand des letzten Schritts. */
export const standsLit = (a: Actor): boolean => !!a.mem.lit;
export function dazzle(w: World, a: Actor, dur = DAZZLE) { const s = a.statuses.find((x) => x.id === 'dazzled'); if (!s || s.t <= dur) w.status(a, 'dazzled', dur + 0.25); /* ein Viertel Vorrat, damit er nicht jeden Schritt erneuert und übertragen wird */ }

export function updateBeam(w: World, dt: number) {
  const b = w.state.run.beam; if (!b && !look(w).light.length && !w.mem.sunny) return; if (b) turn(w, b, dt); let busy = false;
  for (const a of w.heroes) {
    if (!w.isAlive(a) || a.away) continue; const lit = isLit(w, a.x, a.z, 'heroes'); addHeat(w, a, lit ? RISE * (a.mem.heatRate ?? 1) * (a.mem.bright ?? 1) * dt : -COOL * (a.mem.coolRate ?? 1) * dt); if (heatOf(a) > 0) busy = true;
    if (a.kind === 'player' && heatStageOf(a) >= HEAT.burning) burn(w, a, dt);
  }
  for (const a of w.state.actors) {
    if (a.team !== 'foes' || a.dead) continue; const m = a.mem, was = !!m.lit, lit = isLit(w, a.x, a.z, 'foes'); if (!lit && !was) continue;
    m.lit = lit; m.litT = lit && was ? m.litT + dt : 0; if (lit) busy = true; const own = LIT.get(a.defId)?.(w, a, { lit, first: lit && !was, since: m.litT, dt }); if (lit && !(own ?? !!(a.boss || a.midboss))) dazzle(w, a);
  }
  w.mem.sunny = busy;
}

// ---------------------------------------------------------------- Kurbel, Spiegel, Steine
InteractableHandlers.add('crank', {
  canUse: (w, i) => i.state === 0 && !cranksShut(w),
  use(w, i, by) {
    const r = w.map.rooms.find((q) => q.id === i.roomId), c = ctl(w); aimBeam(w, i.data.x ?? r?.x ?? i.x, i.data.z ?? r?.z ?? i.z, { hold: by?.mem.perkHold }); c.wait = crankPause(w); w.state.run.cranks = (w.state.run.cranks ?? 0) + 1;
    w.emit({ type: 'fx', fx: 'crank_turn', x: i.x, z: i.z, r: 1.4, element: 'physical' }); for (const p of w.players) if (!p.mem.crankTold) { p.mem.crankTold = true; w.toast(p.id, 'Der Strahl kommt! Lockt die Gegner ins Licht und bleibt selbst im Schatten.', 'info'); }
  },
});
/** Ein Zug am Standspiegel */ export const MIRROR_STEP = TAU / 16;
InteractableHandlers.add('stand_mirror', { canUse: (_w, i) => i.state === 0, use(w, i) { i.rot = wrapAngle(i.rot + MIRROR_STEP); w.emit({ type: 'fx', fx: 'mirror_turn', x: i.x, z: i.z, r: 1.2, element: 'physical', dir: i.rot }); } });
/** Zerbrechlicher Stein: sein Körper steht in sim/colliders (`syncLoose`) */ InteractableHandlers.add('wind_stone', { canUse: () => false, use() {} });
/** Trifft der Strahl den Spiegel, wirft er ihn in Richtung seiner Drehung weiter; sonst null. */
export function bounce(w: World, i: Interactable): { x: number; z: number; dir: number } | null { const b = w.state.run.beam; return b && i.state !== 2 && inBeam(b, i.x, i.z) && !isShaded(w, i.x, i.z) ? { x: i.x, z: i.z, dir: i.rot } : null; }
/** Trifft der gespiegelte Strahl einen Kreis? Er ist schmaler als der große. */
export const strikes = (r: { x: number; z: number; dir: number }, x: number, z: number, radius: number, half = 1): boolean => { const s = Math.sin(r.dir), c = Math.cos(r.dir), dx = x - r.x, dz = z - r.z; return dx * s + dz * c > 0 && Math.abs(dx * c - dz * s) <= half + radius; };
/** Ein Treffer auf einen zerbrechlichen Stein; nach dem dritten liegt er in Trümmern und wirft keinen Schatten mehr. Liefert true, wenn er zerbricht. */
export function chipStone(w: World, i: Interactable): boolean {
  if (i.state === 2) return false; i.data.hits = (i.data.hits ?? 0) + 1; const broken = i.data.hits >= (i.data.max ?? 3); if (broken) i.state = 2; w.emit({ type: 'fx', fx: broken ? 'stone_break' : 'stone_crack', x: i.x, z: i.z, r: i.data.r ?? i.radius, element: 'physical' }); return broken;
}

// ---------------------------------------------------------------- Umzug der Mission
const round = (v: number) => Math.round(v * 1000) / 1000;
/** Wo der Strahl steht und wohin er schwenkt, Spiegel, angeschlagene Steine und die Hitze der Figur */
export const beamCarry: Carry = {
  id: 'light', run: ['beam', 'cranks', 'scorched'], mem: ['beam', 'sunny'], hero: ['sun', 'heatRate', 'sunTold', 'crankTold'],
  things: {
    crank: () => {}, /* folgt aus dem Strahl */ stand_mirror: (_w, i, raw) => { const r = num(-7, 7)(raw.rot) as number | undefined; if (r !== undefined) i.rot = r; if (raw.s === 2) i.state = 2; },
    wind_stone: (_w, i, raw) => { const max = (i.data.max as number) ?? 3, n = whole(raw.hits, max); if (n) i.data.hits = n; if (raw.s === 2 && n >= max) i.state = 2; },
  },
  more: { stand_mirror: (i, was) => (i.rot !== was.rot ? { rot: round(i.rot) } : null), wind_stone: (i) => (i.data.hits ? { hits: i.data.hits } : null) },
  give(w, a) {
    const b = w.state.run.beam, c = ctl(w); if (!b) return null;
    return { a: round(b.a), back: c.turn < 0, held: round(b.held), wait: round(c.wait), ...(c.aim !== null ? { aim: round(c.aim), hold: round(c.hold) } : null), sun: Math.round(heatOf(a)), cool: (a.mem.heatRate ?? 1) <= COOLER, told: !!a.mem.sunTold, crank: !!a.mem.crankTold, cranks: w.state.run.cranks ?? 0, scorched: !!w.state.run.scorched };
  },
  take(w, a, raw, time) {
    const b = w.state.run.beam, c = ctl(w), run = w.state.run; if (!b) return; const angle = num(-7, 7), at = angle(raw.a) as number | undefined, aim = angle(raw.aim) as number | undefined;
    if (at !== undefined) { b.a = wrapAngle(at); c.turn = Math.abs(c.turn) * (raw.back === true ? -1 : 1); b.held = upTo(raw.held, SAND_PERK.hold); c.wait = upTo(raw.wait, crankPause(w)); if (aim !== undefined) { c.aim = wrapAngle(aim); c.hold = upTo(raw.hold, SAND_PERK.hold); } b.w = b.held > 0 ? 0 : course(c, b.a); }
    a.mem.sun = upTo(raw.sun, 100); show(w, a); if (raw.cool === true) a.mem.heatRate = Math.min(a.mem.heatRate ?? 1, COOLER); a.mem.sandFlask = true; /* den Wasserschlauch hat er schon ausgepackt */ if (raw.told === true) a.mem.sunTold = true; if (raw.crank === true) a.mem.crankTold = true;
    const cranks = whole(raw.cranks, 5 + Math.floor(time / 2)); if (cranks) run.cranks = cranks; if (raw.scorched === true) run.scorched = true;
  },
};
