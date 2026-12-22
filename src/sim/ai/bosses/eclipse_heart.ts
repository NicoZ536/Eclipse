/** Das Herz der Eclipse: Echos aus der Tasche, Finsternis mit geteiltem Licht, zwei Schatten auf zwei Siegeln. */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import {voidBeams } from '../../../data/bosses/eclipse_heart';
import { drain } from '../../../data/bosses/kit';
import { clamp01, dist } from '../../../core/math';
import { arenaPoint, defineBoss, every, expose, force, stalk, sweep, toCenter, type Boss, type BossMove } from './core';
import { placeSeals, removeSeals, tickSeals } from './seals';
import { area, bark } from '../kit';
import { clearOrder, currentOrder, giveOrder } from '../orders';
import { activeHeroes, aliveHeroes } from '../util';
import { isGroup } from '../../party';

const ID = 'eclipse_heart', own = (w: World, a: Actor, tag: string) => w.state.zones.filter((z) => z.ownerId === a.id && z.tags.includes(tag));
const drop = (w: World, a: Actor, tag: string) => { w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id || !z.tags.includes(tag)); };

// ---------------------------------------------------------------- Echos
const ECHOES: Record<string, string> = {
  eh_echo_stag: 'Der Hirsch gab sein Herz für euch. Habt ihr euch je bedankt?', eh_echo_guardian: 'Der Wächter hat hundert Jahre auf euch gewartet. Ihr kamt nie zurück.',
  eh_echo_oracle: 'Das Orakel hat euch jedes Mal sterben sehen und nichts gesagt.', eh_echo_tyrant: 'Karhaz wollte nur, dass kein Kind mehr friert. Und dann brannte alles.',
};
/** Jedes Echo kommt einmal, bevor sich eines wiederholt. */
const bag = (b: Boss): string[] => (b.m.bag?.length ? b.m.bag : (b.m.bag = Object.keys(ECHOES)));
const echo = (id: string): BossMove => ({ id, w: 2.4, when: (b) => bag(b).includes(id), then: (b) => { if (b.phase < 2 || !b.w.rng.chance(b.phase === 2 ? 0.3 : 0.55)) return []; const l = bag(b).filter((x) => x !== id); return l.length ? [b.w.rng.pick(l)] : []; } });
const WHISPERS = ['Ihr steht jedes Mal wieder auf. Und was bleibt dabei liegen?', 'Damals kamt ihr zu zweit. Eure Namen weiß ich noch.', 'Eure Angst, eure Namen, den Heimweg, das alles bewahre ich auf.', 'Schlagt nur zu. Das Herz, das ihr trefft, ist eures.'];
function speak(b: Boss) {
  const { w, a, m } = b, id = a.action?.phase === 'windup' ? a.action.id : ''; if (ECHOES[id] && m.echoNow !== id) { m.bag = bag(b).filter((x) => x !== id); if (!(m.told ??= []).includes(id)) { m.told.push(id); bark(w, a, ECHOES[id]!, 0, ID); } } m.echoNow = id;
  if (every(b, 'whisper', 27, 14) && b.now - (a.mem.barkAt ?? 0) > 6 && (m.whisper ??= 0) < WHISPERS.length) bark(w, a, WHISPERS[m.whisper++]!, 0, ID);
}

// ---------------------------------------------------------------- Finsternis
const NIGHTFALL = [['Das Licht reicht nur für zwei, die beieinanderstehen.', 'Rückt zusammen, wie ihr es immer getan habt, wenn ihr Angst hattet.', 'Gleich lässt einer von euch los. Einer lässt immer zuerst los.'], ['Du bist allein? Dann lauf zu den Lichtern, die noch glimmen.', 'Da drüben leuchtet noch etwas. Das hast du hier vergessen.', 'Geh weiter zum nächsten Licht. Bleib nicht wieder einfach stehen.']];
const LIGHT = 6.5, LAMP = 3.2, DUSK = 13, LONE = 10, WARN = 1.6;
/** at: Beginn der Zehrung, took: Verlust je Held als Anteil der Lebenspunkte */
interface Night { at: number; until: number; mode: '' | 'shared' | 'lone'; took: Record<string, number> }
function endNight(b: Boss) { if (!b.m.night) return; b.m.night = undefined; drop(b.w, b.a, 'light'); drop(b.w, b.a, 'dusk'); if (!b.m.seals) clearOrder(b.w); }
function startNight(b: Boss) {
  const { w, a, m, arena, now } = b, life = activeHeroes(w).length > 1 ? DUSK : LONE; endNight(b); m.night = { at: now + WARN, until: now + WARN + life, mode: '', took: {} } satisfies Night;
  w.spawnZone({ look: 'eclipse_dark', element: 'shadow', team: 'foes', ownerId: a.id, x: arena.x, z: arena.z, shape: { k: 'circle', r: arena.r + 7 }, arm: WARN, life, tags: ['global', 'dusk'] });
  // „Nur für zwei“ führte die Gruppe in die Irre: Bei dreien muss auch der Dritte dazu.
  const lines = NIGHTFALL[activeHeroes(w).length > 1 ? 0 : 1]!, l = isGroup(w) && lines === NIGHTFALL[0] ? lines.slice(1) : lines; bark(w, a, l[(m.nights ??= 0) % l.length]!, 0, ID); m.nights++;
}
const lamp = (b: Boss, p: { x: number; z: number }, look: string, r: number, follow = 0): Zone => b.w.spawnZone({ look, element: 'spirit', team: 'heroes', ownerId: b.a.id, x: p.x, z: p.z, shape: { k: 'circle', r }, arm: 0, life: b.m.night.until - b.now, followId: follow, tags: ['light'], progress: 1 });
/** Neuer Lichtkreis, ein Stück entfernt von allen Helden und anderen Lichtern */
function lampSpot(b: Boss) {
  const avoid = [...aliveHeroes(b.w), ...own(b.w, b.a, 'light')]; let best = b.arena as { x: number; z: number }, bs = -Infinity;
  for (let i = 0; i < 8; i++) { const p = arenaPoint(b, b.w.rng.range(0, 6.283), b.w.rng.range(2, b.arena.r * 0.65)), near = Math.min(...avoid.map((o) => dist(o.x, o.z, p.x, p.z)), 99), s = (near > 5.5 ? 7 - near * 0.4 : near) - (dist(b.a.x, b.a.z, p.x, p.z) < 3.5 ? 3 : 0); if (s > bs) { bs = s; best = p; } } return best;
}
/** Zu zweit trägt jeder Spieler ein Licht, das den Partner decken muss. Wer allein steht, wandert zwischen verglimmenden Lichtkreisen. */
function tickNight(b: Boss) {
  const { w, a, m, now } = b, n = m.night as Night | undefined; if (!n) return; if (now >= n.until) { endNight(b); return; }
  const alive = activeHeroes(w), mode = alive.length > 1 ? 'shared' : 'lone', down = w.heroes.filter((h) => h.downed && !h.dead), fallen = down[0]; if (!alive.length) return;
  if (mode !== n.mode) {
    n.mode = mode; drop(w, a, 'light');
    if (mode === 'shared') { for (const p of alive) if (p.kind === 'player') lamp(b, p, 'shared_light', LIGHT, p.id); giveOrder(w, { kind: 'near', points: [], r: LIGHT, dur: n.until - now, by: a.id }); }
    else { for (const h of down) lamp(b, h, 'fallen_light', LAMP + 0.6); for (let i = 0; i < 2; i++) lamp(b, lampSpot(b), 'lone_light', LAMP); }
  }
  // In der Gruppe geht die Nacht geteilt weiter, wenn einer fällt, getrennt wird oder zurückkehrt: Licht trägt genau, wer auch schützt.
  if (mode === 'shared' && isGroup(w)) {
    w.state.zones = w.state.zones.filter((z) => z.look !== 'shared_light' || z.ownerId !== a.id || alive.some((h) => h.id === z.followId));
    for (const p of alive) if (p.kind === 'player' && !own(w, a, 'light').some((z) => z.followId === p.id)) lamp(b, p, 'shared_light', LIGHT, p.id);
  }
  const lights = own(w, a, 'light'), partner = (h: Actor) => Math.min(...alive.filter((o) => o !== h).map((o) => dist(o.x, o.z, h.x, h.z)));
  if (mode === 'shared') for (const z of lights) { const p = w.actor(z.followId); if (p) z.progress = clamp01((LIGHT - partner(p)) / 3); }
  else {
    for (const z of lights) if (z.look === 'lone_light' && alive.some((h) => dist(h.x, h.z, z.x, z.z) <= LAMP)) { z.progress = (z.progress ?? 1) - b.dt / 6; if (z.progress <= 0) { w.emit({ type: 'fx', fx: 'light_fades', x: z.x, z: z.z, r: LAMP, element: 'spirit' }); w.state.zones = w.state.zones.filter((q) => q !== z); lamp(b, lampSpot(b), 'lone_light', LAMP); } }
    // Ein Begleiter soll den Gefallenen aufheben, statt in einem fernen Licht zu warten.
    const to = own(w, a, 'light').filter((z) => alive[0]!.kind === 'player' || !fallen || z.look === 'fallen_light'); giveOrder(w, { kind: 'safe', points: to.map((z) => ({ x: z.x, z: z.z, r: LAMP })), r: LAMP, dur: 0.5, by: a.id });
  }
  if (now < n.at || !every(b, 'gnaw', 0.5)) return;
  for (const h of alive) {
    if (mode === 'shared' ? partner(h) <= LIGHT : own(w, a, 'light').some((z) => dist(h.x, h.z, z.x, z.z) <= (z.shape.k === 'circle' ? z.shape.r : 0) + 0.2)) continue;
    const took = n.took[h.id] ?? 0, bite = mode === 'lone' ? 0.02 : 0.034; if (took > 0.45) continue; n.took[h.id] = took + bite;
    drain(w, a, h, bite, 0); w.status(h, 'weaken', 1.2, { src: a }); w.emit({ type: 'fx', fx: 'dark_bite', x: h.x, z: h.z, r: 0.9, element: 'shadow' });
  }
}

// ---------------------------------------------------------------- Zwei Schatten
const SEAL = 13;
/** Leere, die auf einer Kreisbahn um die Arena zieht und dabei die Siegel streift */
function wanderer(b: Boss, angle: number, r: number, spin: number) {
  const { x, z } = b.arena, s = { an: angle, t: 0 }, put = (q: { x: number; z: number }) => { const k = r + Math.sin(s.t * 1.1) * 1.6; q.x = x + Math.sin(s.an) * k; q.z = z + Math.cos(s.an) * k; }, p = { x, z }; put(p);
  area(b.w, b.a, { ...p, shape: { k: 'circle', r: 1.5 }, look: 'wandering_void', element: 'shadow', arm: 1.4, life: SEAL, every: 0.5, dmg: 0.45, tags: ['wander'], mem: { onTick: (_: World, q: Zone, dt: number) => { s.t += dt; s.an += spin * dt; put(q); } } });
}
function shadows(b: Boss) {
  const { w, a, m, arena } = b, n = (m.passes = (m.passes ?? 0) + 1) as number, alone = activeHeroes(w).length < 2; endNight(b); m.duskAt = 0; sweep(w, a); toCenter(b, 'heart_fold'); force(b, 'eh_sealed', a);
  w.clearStatus(a, 'chill'); w.status(a, 'invulnerable', SEAL); // Unterkühlt liefe der Einsturz den Siegeln hinterher.
  const base = w.rng.range(0, 6.283), r = Math.min(arena.r * 0.52, 7.5), split = alone ? 1.5 : n % 2 ? 2.4 : 1.9, spin = w.rng.chance(0.5) ? 0.42 : -0.42;
  placeSeals(w, a, [arenaPoint(b, base, r), arenaPoint(b, base + split, r)], alone ? 2 : n > 1 ? 3.6 : 3, SEAL);
  if (n % 2) for (const k of [0, Math.PI]) wanderer(b, base + split / 2 + Math.PI / 2 + k, r, spin); else if (alone) wanderer(b, base + split / 2 + Math.PI, r, spin); /* ein kreisender Strahl triebe einen Einzelnen endlos vor sich her */ else { wanderer(b, base + split / 2 + Math.PI, r, spin); voidBeams(w, a, 2, { arm: 3.6, life: SEAL - 3.6, turn: -Math.sign(spin) * 0.24, dmg: 0.5, start: base + split / 2 }); }
  bark(w, a, n > 1 ? 'Noch einmal zwei Siegel! Haltet sie so fest, wie ihr euch gehalten habt.' : alone ? 'Zwei Siegel, und du bist allein. Halte sie trotzdem beide!' : 'Zwei Siegel auf einmal! Einer allein hat hier nie gereicht.', 0, ID);
}
/** true, solange das Herz verschlossen ist oder sich gerade verschließt */
function tickShadows(b: Boss): boolean {
  const { w, a, m, now } = b, clear = () => { removeSeals(w, a); drop(w, a, 'wander'); drop(w, a, 'beam'); };
  if (a.action?.id === 'eh_sealed') {
    const done = tickSeals(w, a, b.dt) === 'done';
    if (done) { clear(); expose(w, a, 6); bark(w, a, m.passes > 1 ? 'Ihr … haltet mich. Ihr haltet mich fest.' : 'Ihr haltet fest … genau wie wir damals.', 0, ID); } else if (a.action.phase !== 'windup') clear();
    return true;
  }
  if (m.seals) { clear(); w.clearStatus(a, 'invulnerable'); } if (m.exposed > now) return false;
  // Beide Durchgänge kommen, bevor das Herz fällt, egal wie hart die Helden zuschlagen. Nur wer es offenlegt, darf es darin zerbrechen.
  const n = m.passes ?? 0, due = a.stats.maxHp * (n ? 0.17 : 0.26); if (n < 2 && a.hp < due) a.hp = Math.max(a.hp, due * 0.88); if (a.action?.id === 'stagger') return false;
  if ((n < 2 && a.hp < due) || (!a.action && !m.queue.length && every(b, 'shadows', 38))) { m.ev_shadows = now + 38; m.ev_dusk = now + SEAL + 7; shadows(b); return true; } return false;
}

defineBoss({
  id: ID, intro: 'Ihr kommt immer wieder. Und jedes Mal … bleibt etwas von euch bei mir.',
  lines: ['Ihr nennt mich Finsternis. Dabei habe ich nur aufgehoben, was ihr hier vergessen habt.', 'Ihr seid jedes Mal wieder aufgestanden. Ich bin der Teil von euch, der liegen geblieben ist!'],
  death: 'Dann … lasst ihr zuerst los. Wir … kommen nach.',
  keep: 1.7, rest: [[1, 1.6], [0.75, 1.25], [0.45, 0.9]], speed: [1, 1.15, 1.25], arena: [0, 1, 2], eclipse: [0.6, 1, 1],
  moves: [
    { id: 'eh_lash', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['eh_thorns'] : []) }, { id: 'eh_thorns', w: 2.5 }, { id: 'eh_nova', w: 2.6 }, { id: 'eh_spiral', w: 2.2 }, { id: 'eh_rifts', w: 2.6 },
    { id: 'eh_fold', w: 3, when: (b) => !own(b.w, b.a, 'beam').length && (isGroup(b.w) ? activeHeroes : aliveHeroes)(b.w).some((h) => dist(h.x, h.z, b.a.x, b.a.z) > 6), then: (b) => (b.phase === 3 ? ['eh_lash'] : []) }, { id: 'eh_beams', w: 5, phases: [3] }, ...Object.keys(ECHOES).map(echo),
  ],
  onPhase(b) { b.m.night = undefined; b.m.duskAt = 0; b.m.ev_dusk = b.now + 4.4; },
  onSettle(b) { b.m.ev_shadows = b.now + 5; if (b.phase === 3) b.m.ev_dusk = b.now + 9999; },
  tick(b) {
    const { a, m, now } = b; speak(b); if (m.duskAt) { m.duskAt = 0; startNight(b); } tickNight(b); if (b.phase === 3 && tickShadows(b)) return true;
    // Im letzten Akt kehrt die Finsternis erst zurück, wenn beide Schatten gehalten wurden.
    if (b.phase > 1 && !a.action && !m.queue.length && !(m.exposed > now) && (b.phase === 2 || m.passes > 1) && every(b, 'dusk', b.phase === 2 ? 25 : 32)) { force(b, 'eh_dusk', a); return true; }
    return;
  },
  // Solange die Strahlen kreisen, bleibt das Herz stehen und dreht sich nur mit.
  move(b) { if (own(b.w, b.a, 'beam').length) b.a.intent.face = b.dir; else stalk(b, 1.7, [1, 1.15, 1.25][b.phase - 1] ?? 1); },
  onEnd(_, a) { a.mem.night = undefined; },
});
