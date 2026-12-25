/** Ereignisse der Wüste am Leuchtturm, Teil 1: Jedes spielt mit dem Turmlicht, mit seinem Schatten oder mit der Hitze. Teil 2 in ./light2. */
import { exact } from '../../core/exact';
import { GROUND } from '../../contracts/ids';
import type { Actor, Interactable, Zone } from '../../contracts/sim';
import { TAU, dist, wrapAngle } from '../../core/math';
import type { World } from '../../sim/World';
import { dropForAll, giveXp, healOrb, runEffect, spawnChest, startFight, storyAll } from '../../sim/world/api';
import { COOLER, CRANK_PROMPT, MIRROR_STEP, WALL_SHADE, bounce, coolDown, inBeam, isLit, isShaded, strikes } from '../../sim/world/beam';
import { roomById } from '../../sim/world/encounters';
import { flag, some } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { towerOf } from '../../sim/world/gen/regions/tower';
import type { RoomCtx, Stage } from '../../sim/world/gen/stage';
import { banish, blessing, centerpiece, depthOf, everyone, finish, foesLeft, fx, gain, lacks, memo, offer, scaled, settle, stalk, type Ctx, type Deal } from './kit';

export const IN: ['lightsands'] = ['lightsands'];

// ---------------------------------------------------------------- Handwerkszeug beider Teile
/** Richtung der Ereignisbühne, von der Raummitte aus */ export const toward = (s: Stage, x: RoomCtx) => exact.atan2(s.x - x.room.x, s.z - x.room.z);
/** Liegt zwischen diesem Punkt und dem Turm keine Wand so nah, dass sie ihn beschattet? */
function open(x: RoomCtx, q: { x: number; z: number }): boolean { const t = towerOf(x.plan), a = exact.atan2(t.x - q.x, t.z - q.z); for (let k = 0; k <= WALL_SHADE + 1; k += 0.5) if (!x.c.open(q.x + exact.sin(a) * k, q.z + exact.cos(a) * k)) return false; return true; }
/** Steht `q` vom Turm aus hinter diesem Brocken? */
function behind(x: RoomCtx, q: { x: number; z: number }, b: { x: number; z: number; r: number }): boolean { const t = towerOf(x.plan), a = exact.atan2(b.x - t.x, b.z - t.z), dx = q.x - b.x, dz = q.z - b.z; return dx * exact.sin(a) + dz * exact.cos(a) > -b.r && Math.abs(dx * exact.cos(a) - dz * exact.sin(a)) < b.r + 0.8; }
/** Bühne in Richtung `ang`, auf die das Turmlicht sicher fällt: die nächste passende Stelle, notfalls die Raummitte. */
export function sunAt(x: RoomCtx, ang: number, d = 3.4, stone?: { x: number; z: number; r: number }): Stage {
  if (stone) { for (const k of [1, 1.6, 2.2, 0.5]) for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, 3.1]) { const q = x.at(ang + off, d * k); if (!behind(x, q, stone) && open(x, q) && x.c.clear(q.x, q.z, 1.2, { lane: true })) return q; } }
  for (const k of [1, 0.8, 0.6]) for (const off of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5]) { const q = x.at(ang + off, d * k); if (open(x, q) && x.c.clear(q.x, q.z, 1.2, { lane: true })) return q; } return x.at(ang, 0.4);
}
/** `stone`: Halbmesser eines Brockens, der auf der Bühne selbst steht und Schatten wirft */
export const sunny = (s: Stage, x: RoomCtx, d = 3.4, stone = 0): Stage => sunAt(x, toward(s, x), d, stone ? { x: s.x, z: s.z, r: stone } : undefined);
/** Kurbel, die das Turmlicht auf dieses Ereignis lenkt */
export const lever = (s: Stage, lx: number, lz: number, at: { x: number; z: number }) => s.thing('crank', lx, lz, { prompt: CRANK_PROMPT, hold: 1, radius: 0.8, data: { x: at.x, z: at.z } });
/** Brennende Lampe: Licht der Helden. Es blendet Verlorene, macht aber niemandem heiß. */
export const lampLight = (w: World, at: { x: number; z: number }, r: number, life = 600): Zone => w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r }, life, tags: ['light'] });
export const putOut = (z: Zone | undefined) => { if (z) z.life = Math.min(z.life, z.t - z.arm); };
/** Fällt das Licht des Turms selbst hierher? Lampen zählen nicht. */
export const towerLit = (w: World, x: number, z: number): boolean => { const b = w.state.run.beam; return !!b && inBeam(b, x, z) && !isShaded(w, x, z); };
export const tell = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'info') => { for (const p of w.players) w.toast(p.id, text, tone); };
export const near = (w: World, i: { x: number; z: number }, r: number): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.away && dist(p.x, p.z, i.x, i.z) < r);
export const middle = (w: World, i: Interactable) => roomById(w, i.roomId) ?? i;
export const lacksGlass = (n: number) => ({ w, a }: Ctx) => { const have = w.lootOf(a.id).resources.sunglass ?? 0; return have < n ? `du hast nur ${have} Sonnenglas` : null; };
/** Gemeinsame Aufgaben beginnen nur einmal, auch wenn ein Mitspieler sein Angebot noch offen hat. */
export const fresh = (l: Deal[]): Deal[] => l.map((d) => ({ ...d, block: (c) => (c.i.state === 0 ? d.block?.(c) ?? null : 'das läuft schon') }));
const cooler = (a: Actor) => { a.mem.heatRate = Math.min(a.mem.heatRate ?? 1, COOLER); };

// ---------------------------------------------------------------- Spiegelreihe: drei Spiegel tragen das Licht bis zur Gruft
export interface Chain { ok?: number; ray?: number; /** Richtung je Spiegel beim letzten Tick; s, die seine Bahn nach einem Dreh noch zu sehen ist */ rots?: number[]; aim?: number[] }
/** So lange sieht man nach einem Dreh, wohin der Spiegel das Licht werfen wird */ const AIM = 2.4;
const NTH = ['Ersten', 'Zweiten', 'Dritten'];
const mirrorsOf = (w: World, i: Interactable) => w.state.interactables.filter((o) => o.kind === 'stand_mirror' && o.data.of === i.data.event && o.roomId === i.roomId).sort((a, b) => a.data.k - b.data.k);
/** Wie weit das Licht gerade kommt: Zahl der Spiegel, die es richtig weitergeben */
export function relay(w: World, i: Interactable, l: Interactable[], show: boolean): number {
  let r = l[0] ? bounce(w, l[0]) : null, n = 0;
  for (let k = 0; r && k < l.length; k++) {
    const to = l[k + 1] ?? i, hit = strikes(r, to.x, to.z, 0.6, 0.5), far = hit ? dist(r.x, r.z, to.x, to.z) : 5;
    if (show) w.emit({ type: 'fx', fx: 'light_lane', x: r.x, z: r.z, r: hit ? 0.5 : 0.3, element: 'fire', x2: r.x + exact.sin(r.dir) * far, z2: r.z + exact.cos(r.dir) * far });
    if (!hit) break; n++; r = { x: to.x, z: to.z, dir: to.rot };
  }
  return n;
}
/** Vorschau ohne Turmlicht: Nach jedem Dreh zeigt der Spiegel seine Bahn. Steht er richtig, reicht sie bis zum nächsten, und der leuchtet auf. */
export function preview(w: World, i: Interactable, l: Interactable[], m: Chain, dt: number, show: boolean) {
  const old = m.rots, aim = (m.aim ??= l.map(() => 0)); m.rots = l.map((q) => q.rot); if (!old) return;
  l.forEach((q, k) => {
    const to = l[k + 1] ?? i, hit = strikes({ x: q.x, z: q.z, dir: q.rot }, to.x, to.z, 0.6, 0.5), turned = old[k] !== q.rot; if (turned) { aim[k] = AIM; if (hit) fx(w, to, 'rune_on', 'fire', 1.2); } if (!(aim[k]! > 0)) return; aim[k]! -= dt; if (!show && !turned) return;
    const far = hit ? dist(q.x, q.z, to.x, to.z) : 5; w.emit({ type: 'fx', fx: 'light_lane', x: q.x, z: q.z, r: hit ? 0.5 : 0.3, element: 'fire', x2: q.x + exact.sin(q.rot) * far, z2: q.z + exact.cos(q.rot) * far });
  });
}
const mirrorDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'force', label: 'Die Platte aufstemmen', tone: 'physical', desc: 'Der Lärm weckt einen Gruftwächter. Besiegt ihn, dann bekommt ihr eine gewöhnliche Truhe. Mit den Spiegeln wäre es eine bessere.', run: () => {
    i.state = 1; i.prompt = ''; tell(w, 'Der Gruftwächter ist wach!', 'bad');
    startFight(w, i.roomId, { kind: 'trial', waves: [[{ id: 'tomb_guard' }, ...Array.from({ length: w.players.length - 1 }, () => ({ id: 'dune_walker' as const }))]], onDone: () => { i.state = 2; const r = middle(w, i); spawnChest(w, i.roomId, r.x, r.z, 1); storyAll(w, 'event_light_mirrors'); } });
  } },
]);
addEvent({
  id: 'light_mirrors', name: 'Die Spiegelreihe', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* die Spiegel stehen drüben wieder wie am Anfang */ },
  place(s, x) {
    s.paint(2.6, GROUND.slab, 0.5); centerpiece(s, 'altar'); s.thing('event', 0, 0, { prompt: 'Die Gruft untersuchen', hold: 0.4, radius: 1.1, data: { event: 'light_mirrors' } }); s.put('brass_lamp', -1.7, -0.6, 0, { light: false }); s.put('brass_lamp', 1.7, -0.6, 0, { light: false });
    const a = toward(s, x), at = [sunAt(x, a + 2.1, 3.3), x.at(a - 2.1, 3.3), x.at(a + 0.95, 3.3)]; at.forEach((q, k) => { const to = at[k + 1] ?? s, right = exact.atan2(to.x - q.x, to.z - q.z), off = s.rng.int(2, 6); x.c.thing('stand_mirror', q.x, q.z, { rot: wrapAngle(right - off * MIRROR_STEP), prompt: `${NTH[k]} Spiegel drehen`, hold: 0.3, radius: 0.8, roomId: x.room.id, data: { of: 'light_mirrors', k } }); });
    lever(s, 2.7, 0.9, at[0]!);
  },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Auf der Gruft liegt eine Platte aus Messing. Sie öffnet sich nur, wenn Turmlicht darauf fällt. Dreht den ersten Spiegel zum zweiten, den zweiten zum dritten und den dritten zur Gruft. Holt dann mit der Kurbel das Licht auf den ersten.', deals: mirrorDeals(c), decline: 'Die Spiegel drehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, mirrorDeals); },
  tick(w, i, dt) {
    if (i.state !== 0) return; const l = mirrorsOf(w, i), m = memo<Chain>(w, i); m.ray = (m.ray ?? 0) - dt; const show = m.ray <= 0; if (show) m.ray = 0.4; preview(w, i, l, m, dt, show); const n = relay(w, i, l, show);
    m.ok = l.length > 0 && n === l.length ? (m.ok ?? 0) + dt : 0; if (m.ok < 0.8) return;
    i.state = 2; for (const q of l) { q.state = 2; q.prompt = ''; } fx(w, i, 'seal_break', 'fire', 4); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); storyAll(w, 'event_light_mirrors'); w.state.run.secrets++;
    const r = middle(w, i); spawnChest(w, i.roomId, i.x + (r.x - i.x) * 0.45, i.z + (r.z - i.z) * 0.45, depthOf(w, i) > 0.5 ? 3 : 2); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Das Licht fällt auf die Platte, und die Gruft geht auf!', 'epic'); });
  },
});

// ---------------------------------------------------------------- Karawane im Dunkeln: von Lampe zu Lampe
const LEGS = 4, SAFE = 3.4, PACE = 2.3, NERVE = 2.5;
interface Walk { /** Lampe, an der er steht; -1 = noch am Anfang */ at?: number; /** so viele Lampen brennen */ lit?: number; fear?: number; lights?: Zone[]; foes?: number[] }
const caravanDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'guide', label: 'Vorausgehen und die Lampen anzünden', tone: 'fire', desc: `Stellt euch an die nächste Lampe, dann brennt sie, und er kommt nach. Sandschakale greifen an. Nach ${LEGS} Lampen erhält jeder einen Segen und ${scaled(w, 60)} Erfahrung.`, run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Walk>(w, i), { at: -1, lit: 0, fear: 0, lights: [], foes: [] }); tell(w, 'Zündet die nächste Lampe an! Er geht nur, wo es hell ist.'); } },
  { id: 'potion', label: 'Ihm einen Trank mitgeben', tone: 'good', desc: `Preis: 1 Trank. Dafür traut er sich allein weiter und schenkt jedem von euch ${scaled(w, 5)} Sonnenglas.`, block: lacks.potion, run: ({ a }) => { a.potions--; i.state = 2; dropForAll(w, 'sunglass', 5, i.x, i.z); storyAll(w, 'event_light_caravan'); fx(w, i, 'soul_release', 'spirit', 3); tell(w, 'Der Karawanenführer sagt: „Danke! Mit etwas Warmem im Bauch schaffe ich das.“', 'good'); } },
]);
addEvent({
  id: 'light_caravan', name: 'Die Karawane im Dunkeln', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* er wartet wieder an der ersten Lampe */ },
  place(s, x) {
    s.paint(2.4, GROUND.dirt, 0.8); const a = toward(s, x), route: number[][] = []; for (let k = 0; k < LEGS; k++) { const q = x.at(a + 1.25 + k * 1.25, x.room.r * 0.58); if (!q.put('brass_lamp', 0, 0, 0, { light: false, onLane: true })) q.put('brass_lamp', 0, 0, 0, { light: false, collide: 0 }); route.push([q.x, q.z]); }
    s.thing('lost_soul', 0, 0, { prompt: 'Den Karawanenführer ansprechen', hold: 0.3, radius: 0.8, data: { event: 'light_caravan', route } }); s.put('cart', -2.2, -1, 0.5); s.put('crate', 1.7, -1, 0.3); s.put('bones', 2.3, 0.4);
  },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { speaker: 'Karawanenführer', who: 'lost_soul', tone: 'sad', text: '„Ich führe eine Karawane zum Leuchtturm, seit hundert Jahren schon. Im Dunkeln springen uns die Schakale an, und die Lampen am Weg sind aus. Zündet ihr sie für uns an?“', deals: caravanDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, caravanDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Walk>(w, i) as Required<Walk>, route = (i.data.route as number[][]).map(([x, z]) => ({ x: x!, z: z! })), next = route[m.at + 1]!;
    if (m.lit <= m.at + 1 && near(w, next, 1.9).length) { m.lit = m.at + 2; m.lights.push(lampLight(w, next, SAFE)); fx(w, next, 'bowl_lit', 'fire', 2); const n = w.players.length; m.foes = foesLeft(w, m.foes); m.foes.push(...stalk(w, next, 'sand_jackal', Math.min(4, m.at < 0 ? Math.ceil(n / 2) : 1 + Math.ceil(n / 2)), 7, i.roomId)); }
    const home = m.at < 0 ? null : route[m.at]!, safe = [home, m.lit > m.at + 1 ? next : null].some((q) => q && dist(q.x, q.z, i.x, i.z) < SAFE), foe = foesLeft(w, m.foes).some((id) => { const f = w.actor(id)!; return dist(f.x, f.z, i.x, i.z) < 2.4; });
    if (foe && !safe) { if ((m.fear += dt) > NERVE) { m.fear = 0; m.lit = m.at + 1; putOut(m.lights[m.at + 1]); m.lights.length = m.at + 1; const q = home ?? next; if (home) { i.x = q.x; i.z = q.z; } tell(w, 'Er hat Angst bekommen und ist umgekehrt. Vertreibt die Schakale und zündet die Lampe noch einmal an!', 'bad'); } return; } m.fear = Math.max(0, m.fear - dt);
    i.progress = Math.min(0.99, Math.max(0.01, (m.at + 1) / LEGS)); if (m.lit <= m.at + 1) return; const d = dist(i.x, i.z, next.x, next.z); if (d > 0.9) { const v = PACE * dt; i.x += ((next.x - i.x) / d) * v; i.z += ((next.z - i.z) / d) * v; i.rot = exact.atan2(next.x - i.x, next.z - i.z); return; }
    if (++m.at < LEGS - 1) { tell(w, `Noch ${LEGS - 1 - m.at === 1 ? 'eine Lampe' : `${LEGS - 1 - m.at} Lampen`}!`); return; }
    i.state = 2; i.progress = 0; fx(w, i, 'soul_release', 'spirit', 4); storyAll(w, 'event_light_caravan'); healOrb(w, i.x, i.z, 0.2); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Der Karawanenführer sagt: „Von hier sehe ich den Turm. Wir sind da!“', 'epic'); blessing(w, p, { title: 'Dank der Karawane' }); });
  },
});

// ---------------------------------------------------------------- Der Brunnen: Wasser gegen die Hitze, aber andere haben auch Durst
const drink = (w: World, heal: number) => { for (const h of w.heroes) if (w.isAlive(h)) { coolDown(w, h); w.heal(null, h, h.stats.maxHp * heal); } everyone(w, cooler); };
const wellDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'draw', label: 'Den Eimer hochziehen und trinken', tone: 'ice', desc: 'Alle werden zu 50 % geheilt, und bis Laufende steigt eure Hitze 40 % langsamer. Die Winde quietscht laut und lockt durstige Verlorene an.', run: () => { i.state = 2; i.prompt = ''; drink(w, 0.5); fx(w, i, 'wish', 'ice', 3); storyAll(w, 'event_light_well'); stalk(w, i, 'dune_walker', Math.min(6, 2 + w.players.length), 7, i.roomId); tell(w, 'Das Wasser ist kalt! Aber die Verlorenen haben die Winde auch gehört.', 'bad'); } },
  { id: 'share', label: 'Den Verlorenen auch etwas hinstellen', tone: 'spirit', desc: `Preis: 1 Trank. Dafür trinken die Verlorenen und gehen friedlich. Alle werden voll geheilt, eure Hitze steigt bis Laufende 40 % langsamer, und jeder erhält ${scaled(w, 6)} Seelenessenz.`, block: lacks.potion, run: ({ a }) => { a.potions--; i.state = 2; i.prompt = ''; drink(w, 1); dropForAll(w, 'essence', 6, i.x, i.z); fx(w, i, 'soul_release', 'spirit', 4); storyAll(w, 'event_light_well'); tell(w, 'Die Verlorenen trinken, nicken euch zu und legen sich endlich schlafen.', 'epic'); } },
]);
addEvent({
  id: 'light_well', name: 'Der Brunnen', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* getrunken oder nicht; was hilft, steht in beam.ts */ },
  place(s) { s.paint(3, GROUND.slab, 0.7); centerpiece(s, 'well'); s.thing('event', 0, 0, { prompt: 'In den Brunnen sehen', hold: 0.5, radius: 1.2, data: { event: 'light_well' } }); s.put('bones', -1.9, 0.6); s.put('urn', 1.7, -0.7); s.put('urn', 2.1, -0.2); s.put('dune_tent', -2.8, -1.3, 0.5); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Hier haben die Reisenden auf dem Weg zum Leuchtturm getrunken, und unten steht noch Wasser. Rund um den Brunnen liegen Menschen, die verdurstet sind. Als Verlorene haben sie immer noch Durst.', deals: wellDeals(c), decline: 'Nicht trinken' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, wellDeals); },
});

// ---------------------------------------------------------------- Die Schreibstube: Karhaz’ Pläne liest man nur im Turmlicht
const PLANS = ['Der Spiegel am Fenster', 'Die Kette bis zum Himmel', 'Der Ofen für zweihundert Schmiede'];
interface Read { read?: boolean }
const studyDeals = ({ w, i }: Ctx): Deal[] => {
  const known = !!memo<Read>(w, i).read, turn = (i.data.turn as number) % PLANS.length;
  return fresh([
    ...PLANS.map((_, k) => (k + turn) % PLANS.length).map((k): Deal => ({ id: `plan${k}`, label: PLANS[k]!, tone: 'arcane', desc: `Stimmt es, erhält jeder von euch einen Segen und ${scaled(w, 50)} Erfahrung. Stimmt es nicht, greifen Verlorene an.`, block: () => (memo<Read>(w, i).read ? null : 'zu dunkel zum Lesen'), run: () => {
      i.state = 2; i.prompt = ''; storyAll(w, 'event_light_study'); if (k === 0) { fx(w, i, 'obelisk_right', 'arcane'); everyone(w, (p) => { giveXp(w, p.id, 50); w.toast(p.id, 'Richtig! Nesrin hat ihm nur einen Spiegel für ein Kinderzimmer gezeigt.', 'epic'); blessing(w, p, { title: 'Nesrins erste Zeichnung' }); }); return; }
      fx(w, i, 'obelisk_wrong', 'arcane'); stalk(w, i, 'dune_walker', Math.min(6, 2 + w.players.length), 7, i.roomId); tell(w, k === 1 ? 'Falsch. Die Kette hat Karhaz erst nach Linns Tod gezeichnet.' : 'Falsch. Der Ofen war für die Schmiede der Kette.', 'bad');
    } })),
    { id: 'pack', label: 'Die Pläne ungelesen einpacken', desc: `Jeder von euch erhält ${scaled(w, 8)} Seelenessenz. Was auf den Plänen steht, erfahrt ihr dann nicht.`, block: () => (known ? 'ihr habt sie schon gelesen' : null), run: () => { i.state = 2; i.prompt = ''; dropForAll(w, 'essence', 8, i.x, i.z); storyAll(w, 'event_light_study'); tell(w, 'Ihr rollt die Pläne zusammen. Ysolde wird sich freuen.', 'info'); } },
  ]);
};
addEvent({
  id: 'light_study', name: 'Die Schreibstube', room: 'event', weight: 2 * 9, regions: IN,
  keep: { all: { read: flag } },
  place(s, x) { const m = sunny(s, x); m.paint(2.6, GROUND.slab, 0.5); centerpiece(m, 'drafting_table'); m.thing('event', 0, 0, { prompt: 'Die Pläne ansehen', hold: 0.4, radius: 1, data: { event: 'light_study', turn: s.rng.int(0, 2) } }); lever(s, -2.6, 0.2, m); s.put('bookshelf', 1.2, -1.4); s.put('book_pile', 2.6, -0.5); s.put('candles', -1, -1.2); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }, read = !!memo<Read>(w, i).read; offer(c, { text: read ? 'Im Turmlicht könnt ihr alles lesen. Vor hundert Jahren hat Nesrin, die Lichtwärterin, dem Fürsten Karhaz einen Plan geschenkt, damit seine Tochter Linn nicht mehr friert. Welcher war es?' : 'Hier liegen drei Baupläne, und auf allen steht der Name Karhaz. Die Tinte ist so blass, dass man sie nur im Turmlicht lesen kann. Dreht das Licht mit der Kurbel auf den Tisch.', deals: studyDeals(c), decline: 'Weggehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, studyDeals); },
  tick(w, i) { const m = memo<Read>(w, i); if (i.state !== 0 || m.read || !isLit(w, i.x, i.z) || !near(w, i, 7).length) return; m.read = true; fx(w, i, 'rune_on', 'fire', 1.5); tell(w, 'Jetzt kann man die Schrift auf den Plänen lesen!', 'good'); },
});

// ---------------------------------------------------------------- Mottenlicht: Die Laterne soll brennen, und die Motten wollen sie leer trinken
const KEEP = 24, SIP = 0.065, POUR = 0.35;
interface Moths { t?: number; oil?: number; wave?: number; foes?: number[]; glow?: Zone; low?: boolean }
function lampOut(w: World, i: Interactable, m: Moths) { putOut(m.glow); m.glow = undefined; banish(w, m.foes ?? [], 'fire'); m.foes = []; i.progress = 0; }
const mothDeals = ({ w, i }: Ctx): Deal[] => fresh([
  { id: 'guard', label: 'Die Laterne bewachen', tone: 'fire', desc: `Haltet sie ${KEEP} Sekunden lang am Brennen. Jede Motte an der Laterne trinkt Öl, das ihr nachgießen könnt. Zum Turmlicht fliegen Motten noch lieber. Lohn: eine kostbare Truhe und ${scaled(w, 60)} Erfahrung für jeden.`, run: () => { i.state = 1; i.prompt = 'Öl nachgießen'; i.hold = 0.8; Object.assign(memo<Moths>(w, i), { t: 0, oil: 1, wave: 0, foes: [], glow: lampLight(w, i, 4.2), low: false }); fx(w, i, 'bowl_lit', 'fire', 3); tell(w, 'Haltet die Motten von der Laterne fern und gießt Öl nach!'); } },
  { id: 'glass', label: 'Das Glas ausbauen', desc: `Die Laterne bleibt aus, und es kommen keine Motten. Jeder von euch erhält ${scaled(w, 4)} Sonnenglas.`, run: () => { i.state = 2; i.prompt = ''; dropForAll(w, 'sunglass', 4, i.x, i.z); storyAll(w, 'event_light_moths'); tell(w, 'Ihr habt das Glas der Laterne ausgebaut.', 'info'); } },
]);
addEvent({
  id: 'light_moths', name: 'Mottenlicht', room: 'event', weight: 2 * 9, regions: IN,
  keep: { /* die Laterne wird neu angezündet */ },
  place(s, x) { const m = sunny(s, x, 3); m.paint(2.4, GROUND.slab, 0.6); centerpiece(m, 'brass_lamp', 0, { scale: 1.5, light: false }); m.thing('event', 0, 0, { prompt: 'Die Laterne ansehen', hold: 0.5, radius: 0.9, data: { event: 'light_moths' } }); lever(s, 2.6, 0.2, m); s.put('barrel', -1.4, -0.8); s.put('barrel', -2.1, -0.3); s.put('bones', 0.6, -1.2); },
  canUse: (w, i) => i.state === 0 || (i.state === 1 && (memo<Moths>(w, i).oil ?? 0) < 0.95),
  use(w, i, a) {
    if (i.state === 1) { const m = memo<Moths>(w, i); m.oil = Math.min(1, (m.oil ?? 0) + POUR); m.low = false; fx(w, i, 'bowl_lit', 'fire', 1.6); return; }
    const c = { w, a, i }; offer(c, { text: 'An dieser Laterne sollten sich Reisende im Dunkeln wiederfinden. Sobald sie brennt, kommen riesige Lichtmotten und trinken das Öl weg. Brennt sie lange genug, sehen es die Lampenmacher und bringen euch etwas.', deals: mothDeals(c), decline: 'Sie auslassen' });
  },
  choose(w, pid, option, i) { settle(w, pid, option, i, mothDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Moths>(w, i) as Required<Moths>, n = w.players.length; m.t += dt; m.foes = foesLeft(w, m.foes); i.progress = Math.max(i.progress, 0.001);
    if (m.wave < 3 && m.t > [0.8, 8, 15][m.wave]!) { m.foes.push(...stalk(w, i, 'lamp_moth', Math.min(5, 1 + Math.ceil(n / 2) + (m.wave === 1 ? 1 : 0)), 7, i.roomId)); m.wave++; }
    const sip = m.foes.filter((id) => { const a = w.actor(id)!; return dist(a.x, a.z, i.x, i.z) < 3.4 && !towerLit(w, a.x, a.z); }).length; m.oil -= (0.012 + SIP * sip) * dt;
    if (m.oil < 0.35 && !m.low) { m.low = true; tell(w, 'Die Laterne geht gleich aus! Gießt Öl nach!', 'bad'); } if (m.glow.shape.k === 'circle') m.glow.shape.r = 2.6 + 1.6 * Math.max(0, m.oil);
    if (m.oil <= 0) { lampOut(w, i, m); i.state = 0; i.prompt = 'Die Laterne ansehen'; i.hold = 0.5; fx(w, i, 'bowl_out', 'fire', 1.6); tell(w, 'Die Laterne ist leer getrunken. Ihr könnt es noch einmal versuchen.', 'bad'); return; }
    if (m.t < KEEP) return; banish(w, m.foes, 'fire'); i.state = 2; i.prompt = ''; i.progress = 0; storyAll(w, 'event_light_moths'); const r = middle(w, i); spawnChest(w, i.roomId, r.x, r.z, 2); fx(w, i, 'vigil_done', 'fire', 5); everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Die Laterne brennt! Die Lampenmacher haben euch eine Truhe dagelassen.', 'epic'); });
  },
});

// ---------------------------------------------------------------- Das Zelt der Lampenmacher: Tausch gegen Sonnenglas
const LENS = 4, SCARF = 3, GRIND = 8, WARES = 5;
const lampDeals = ({ w, a, i }: Ctx): Deal[] => {
  const had = (memo<{ had?: string[] }>(w, i, a.id).had ??= []), glass = (n: number) => w.lootOf(a.id).resources.sunglass = Math.max(0, (w.lootOf(a.id).resources.sunglass ?? 0) - n);
  const ware = (id: string, label: string, n: number, desc: string, give: () => void, tone?: Deal['tone']): Deal => ({ id, label, tone, desc: `Preis: ${n} Sonnenglas. Dafür ${desc}`, block: (c) => (had.includes(id) ? 'hast du schon' : lacksGlass(n)(c)), run: () => { glass(n); had.push(id); fx(w, i, 'trade', 'fire', 1); storyAll(w, 'event_light_lampers'); give(); } });
  return [
    { id: 'sell', label: 'Einen Trank gegen Sonnenglas tauschen', desc: `Preis: 1 Trank. Dafür: ${scaled(w, WARES)} Sonnenglas. Das geht nur einmal.`, block: (c) => (had.includes('sell') ? 'das geht nur einmal' : lacks.potion(c)), run: () => { a.potions--; had.push('sell'); gain(w, a, 'sunglass', scaled(w, WARES)); storyAll(w, 'event_light_lampers'); } },
    ware('scarf', 'Ein helles Kopftuch', SCARF, 'steigt deine Hitze bis Laufende 40 % langsamer.', () => { cooler(a); w.toast(a.id, 'Das Tuch hält die Hitze ab.', 'good'); }, 'ice'),
    ware('lens', 'Eine Linse für deine Waffe', LENS, 'bis Laufende: +8 % Schaden.', () => { runEffect(w, a, 'w_might', 0.08); w.toast(a.id, 'Die Linse sitzt: +8 % Schaden bis Laufende.', 'good'); }, 'fire'),
    ware('grind', 'Einen Segen in Glas schleifen', GRIND, 'ein Segen. Fällt beim Schleifen Turmlicht auf den Tisch, hat er einen Rang mehr.', () => { const lit = towerLit(w, i.x, i.z); w.toast(a.id, lit ? 'Im Turmlicht sieht Tarik jeden Kratzer. Das Glas ist perfekt!' : 'Fertig! Mit Turmlicht wäre es noch besser geworden.', lit ? 'epic' : 'good'); blessing(w, a, { extra: lit ? 1 : 0, title: 'Geschliffener Segen' }); }, 'arcane'),
  ];
};
const showLamps = (c: Ctx) => { const back = c.w.players.some((p) => (p.setup?.story ?? []).includes('talk_tarik')); offer(c, { kind: 'merchant', speaker: 'Tarik', who: 'tarik', tone: 'happy', text: back ? '„Ihr seid es! Tagsüber wohne ich jetzt bei euch im Hof, nachts hole ich mein Werkzeug. Was darf ich euch schleifen? Dreht mir gern das Turmlicht auf den Tisch, dann wird es besser.“' : '„Ich bin Tarik, der Lampenmacher. Ich lebe noch, also steckt bitte die Waffen weg! Für Sonnenglas schleife ich euch, was ihr braucht. Mit Turmlicht auf dem Tisch wird es noch besser.“', deals: lampDeals(c), decline: 'Nichts tauschen' }); };
addEvent({
  id: 'light_lampers', name: 'Das Zelt des Lampenmachers', room: 'event', weight: 2 * 9, regions: IN,
  keep: { own: { had: some(['sell', 'scarf', 'lens', 'grind']) } },
  place(s, x) { const m = sunny(s, x, 3.2); m.paint(2.8, GROUND.slab, 0.6); m.thing('merchant', 0, 0, { prompt: 'Mit dem Lampenmacher reden', radius: 0.9, data: { event: 'light_lampers', npc: 'tarik' } }); lever(s, -2.7, 0.3, m); s.put('dune_tent', 1.6, -0.8); s.put('brass_lamp', -0.6, -0.4); s.put('crate', -1.3, -1.2); },
  use(w, i, a) { showLamps({ w, a, i }); },
  choose(w, pid, option, i) { const a = w.actor(pid); if (settle(w, pid, option, i, lampDeals) && a && option !== 'grind') showLamps({ w, a, i }); },
});
