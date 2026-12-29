/**
 * Höhepunkte des Türen-Kapitels, eine Zeile je Auftrag steht in docs/MISSIONEN.md. Bei den acht Türen zeigt der letzte Überfall davor die Regel des Ortes schon einmal
 * im Kleinen, und zwar an den Verlorenen: Drinnen erkennt man sie wieder und macht sie zur Waffe gegen den Wärter.
 */
import { rolls } from '../../../sim/combat/guard';
import { exact } from '../../../core/exact';
import type { Element } from '../../../contracts/ids';
import type { Actor, Zone } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import { resolveCircle } from '../../../sim/movement';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { setTrap, snap, traps } from '../../../sim/world/doors/lodge';
import { endRoom, markRooms, questOf } from '../../../sim/world/quests';
import { laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush, strike } from '../beats/kit';

type At = { x: number; z: number }; type Room = At & { id: number; r: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'good') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const up = (w: World): Actor[] => w.heroes.filter((h) => w.isAlive(h) && !h.mem.absent);
const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
const zone = (w: World, m: MomentMem, key: string): Zone | undefined => w.state.zones.find((z) => z.id === m[key]);
const drop = (w: World, ...ids: (number | undefined)[]) => { w.state.zones = w.state.zones.filter((z) => !ids.includes(z.id)); };
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;

/** Erst die Meldung zum letzten Ziel lesen lassen, s */ const HUSH = 3;
interface Show { /** Meldung, sobald es losgeht */ text: string; begin?(w: World, r: Room, m: MomentMem): void; tick(w: World, r: Room, dt: number, m: MomentMem): void; end?(w: World, r: Room, m: MomentMem): void }
/** Läuft, solange am letzten Ziel gekämpft wird, und räumt danach auf */
const show = (quest: string, d: Show) => addMoment(quest, { always(w, dt, m) {
  const r = markRooms(w)[2]!, on = questOf(w).marks[2]?.done && !!fightIn(w, r.id)?.active;
  if (m.show) { if (!on) { m.show = false; d.end?.(w, r, m); } else d.tick(w, r, dt, m); return; }
  if (!on || m.show === false || !swamped(w, r)) return; if ((m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.show = true; say(w, d.text, 'epic'); d.begin?.(w, r, m);
} });
const flat = (w: World, look: string, at: At, r: number, element: Element, more: Partial<Parameters<World['spawnZone']>[0]> = {}) => w.spawnZone({ look, element, team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r }, life: 1e5, tags: ['mark'], ...more }).id;

// ---------------------------------------------------------------- Die acht Türen
/** Das Mühlrad läuft an und dreht den Dreschplatz: Er trägt alle im Kreis, die Verlorenen verlieren dabei das Gleichgewicht. */
const THRESH = 8.4, TURNING = 0.16;
show('doors_mill', {
  text: 'Der Dreschplatz dreht sich! Den Verlorenen wird schwindlig. Lauft gegen die Richtung, dann bleibt ihr stehen.',
  begin(w, r, m) { m.spin = 0; m.floor = flat(w, 'mill_floor', r, THRESH, 'physical', { progress: 0 }); fx(w, r, 'mill_brake', 'physical', THRESH); shake(w, r, 0.6); },
  tick(w, r, dt, m) {
    m.spin = Math.min(TURNING, m.spin + dt * 0.06); const by = m.spin * dt, c = exact.cos(by), n = exact.sin(by), z = zone(w, m, 'floor'); if (z) { z.rot += by; z.progress = Math.round((m.spin / 0.28) * 50) / 50; }
    for (const a of w.state.actors) { if (a.dead || a.y > 0.4) continue; const dx = a.x - r.x, dz = a.z - r.z; if (dx * dx + dz * dz > THRESH * THRESH) continue; const p = resolveCircle(w.map, w.state.gates, r.x + dx * c + dz * n, r.z + dz * c - dx * n, a.radius); a.x = p.x; a.z = p.z; }
    if (every(m, 'giddy', dt, 5, 2.5)) for (const e of foes(w, r, THRESH)) { w.status(e, 'stun', big(e) ? 0.7 : 1.6); crush(w, e, 0.08, 'physical', 0.03); }
  },
  end(w, _r, m) { drop(w, m.floor); },
});

/** In jeder angezündeten Laterne liegt ein Lichtkreis. Beim letzten Überfall ist es ringsum dunkel: Nur im Licht sind die Verlorenen verwundbar. */
const GLOW = 5;
addMoment('doors_archive', { always(w, dt, m) {
  const q = questOf(w), r = markRooms(w)[2]!, lit = (m.lit ??= {}) as Record<number, number>; if (q.complete || w.mem.door) return;
  q.marks.forEach((k, n) => { if (k.done && lit[n] === undefined) lit[n] = flat(w, 'lamp_light', k, GLOW, 'fire'); });
  const last = q.marks[2]?.done && !!fightIn(w, r.id)?.active; if (last && !m.told && swamped(w, r)) { m.told = true; say(w, 'Außerhalb des Lichts halten die Verlorenen doppelt so viel aus. Kämpft unter der Laterne!', 'epic'); if (lit[3] === undefined) lit[3] = flat(w, 'lamp_light', r, GLOW, 'fire'); }
  if (!every(m, 'look', dt, 0.25)) return;
  for (const k of [...q.marks, ...(lit[3] === undefined ? [] : [{ ...r, done: true }])]) if (k.done) for (const e of foes(w, k, GLOW)) { if (!e.mem.sun) fx(w, e, 'light_burn', 'fire', 1.4); e.mem.sun = true; w.clearStatus(e, 'fortify'); w.status(e, 'vulnerable', 0.5); }
  if (last) for (const e of foes(w, r, r.r + 4)) if (!w.has(e, 'vulnerable')) { e.mem.sun = false; w.status(e, 'fortify', 0.5); }
} });

/** Die große Glocke schwingt nach. Zwei Strohmatten liegen bereit; wer beim Schlag daneben steht, erstarrt. */
const TOLL = 9, WARN = 2.5, MAT = 1.8;
show('doors_belfry', {
  text: 'Gleich schlägt die große Glocke! Stellt euch auf eine Strohmatte, dann erstarren nur die anderen.',
  begin(w, r, m) { m.mats = [-1, 1].map((k) => ({ x: r.x + k * 4.6, z: r.z + k * -1.5 })); m.beds = m.mats.map((p: At) => flat(w, 'straw_mat', p, MAT, 'physical')); m.left = WARN + 1.5; },
  tick(w, r, dt, m) {
    m.left -= dt; if (m.left <= WARN && !m.warned) { m.warned = true; w.spawnZone({ look: 'bell_toll', element: 'physical', team: 'foes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: r.r }, arm: WARN, life: 0.4, tags: ['global', 'mark'] }); } if (m.left > 0) return; m.left = TOLL; m.warned = false;
    fx(w, r, 'bell_strike', 'physical', r.r); shake(w, r, 0.6); const soft = (a: At) => (m.mats as At[]).some((p) => dist(p.x, p.z, a.x, a.z) < MAT);
    for (const e of foes(w, r, r.r + 2)) if (!soft(e)) { w.status(e, 'stun', big(e) ? 1.6 : 3); crush(w, e, 0.16, 'physical', 0.05); w.status(e, 'vulnerable', 3); }
    for (const h of up(w)) if (h.kind === 'player' && dist(h.x, h.z, r.x, r.z) < r.r && !soft(h)) w.status(h, 'stun', 1.4);
  },
  end(w, _r, m) { drop(w, ...m.beds); w.state.zones = w.state.zones.filter((z) => z.look !== 'bell_toll'); },
});

/** Warmes Wasser schießt aus der geplatzten Leitung: Pfützen, in denen man sich erholt und in denen die Verlorenen ausrutschen */
const POOL = 2.8;
show('doors_bath', {
  text: 'Aus der Leitung schießt warmes Wasser! In den Pfützen erholt ihr euch, und die Verlorenen rutschen darin aus.',
  begin(w, r, m) { m.pools = [0, 1, 2].map((k) => { const a = 0.6 + (k * TAU) / 3, p = w.freeSpot(r.x + exact.sin(a) * r.r * 0.5, r.z + exact.cos(a) * r.r * 0.5, 1.2); fx(w, p, 'water_burst', 'ice', POOL); return { x: p.x, z: p.z }; }); m.wet = m.pools.map((p: At) => flat(w, 'bath_refuge', p, POOL, 'spirit')); shake(w, r, 0.6); },
  tick(w, _r, dt, m) {
    if (every(m, 'warm', dt, 0.5)) for (const p of m.pools as At[]) for (const h of up(w)) if (dist(h.x, h.z, p.x, p.z) < POOL && h.hp < h.stats.maxHp) w.heal(null, h, h.stats.maxHp * 0.02);
    if (every(m, 'slip', dt, 1)) for (const p of m.pools as At[]) for (const e of foes(w, p, POOL)) if ((e.mem.slipT ?? 0) < w.state.time) { e.mem.slipT = w.state.time + 6; fx(w, e, 'warden_slip', 'ice', 1.6); w.status(e, 'stun', big(e) ? 1 : 2.2); crush(w, e, 0.12, 'physical', 0.04); }
  },
  end(w, _r, m) { drop(w, ...m.wet); },
});

/** Wo zu viele beieinanderstehen, bricht das Eis. */
show('doors_boathouse', {
  text: 'Das Eis knackt! Es bricht immer dort, wo die meisten Verlorenen stehen. Bleibt nicht mitten in der Menge!',
  tick(w, r, dt, m) {
    if (!every(m, 'crack', dt, 4, 0.5)) return; const l = foes(w, r, r.r), at = l.map((e) => ({ e, n: l.filter((o) => dist(o.x, o.z, e.x, e.z) < 2.6).length })).sort((a, b) => b.n - a.n)[0]?.e; if (!at) return;
    const p = { x: at.x, z: at.z }; strike(w, p, { look: 'ice_hole', element: 'ice', r: 2.2, arm: 1.3, hurt: 0.1, foes: 0.42 }); m.at = p; m.plunge = 1.32;
  },
});

/** Vier Fallhämmer im Hof, immer zwei gegenüber, im festen Takt */
const FIELDS = 4, BEAT = 2.6;
show('doors_chainforge', {
  text: 'Die Fallhämmer laufen! Immer zwei schlagen zugleich. Lockt die Verlorenen auf die Felder!',
  begin(w, r, m) { m.fields = Array.from({ length: FIELDS }, (_, k) => { const a = Math.PI / 4 + (k * TAU) / FIELDS; return { x: r.x + exact.sin(a) * 5.4, z: r.z + exact.cos(a) * 5.4 }; }); m.n = 0; },
  tick(w, _r, dt, m) {
    for (const z of (m.fall ??= []) as { at: At; t: number }[]) { z.t -= dt; if (z.t <= 0) { fx(w, z.at, 'hammer_fall', 'physical', 2.2); shake(w, z.at, 0.3); } } m.fall = m.fall.filter((z: { t: number }) => z.t > 0);
    if (!every(m, 'beat', dt, BEAT, 0.4)) return; const k = m.n++ % 2; for (const i of [k, k + 2]) { const at = m.fields[i] as At; strike(w, at, { look: 'drop_hammer', element: 'physical', r: 2.2, arm: 1.5, hurt: 0.13, foes: 0.4 }); m.fall.push({ at, t: 1.5 }); }
  },
});

/** Der Rest vom Rauch wandert im Kreis über den Platz. */
const CLOUD = 4.4;
show('doors_kiln', {
  text: 'Eine Rauchwolke zieht über den Platz! Wer darin steht, hustet. Lockt die Verlorenen hinein und bleibt draußen.',
  begin(w, r, m) { m.a = 0; m.cloud = flat(w, 'smoke_fill', { x: r.x, z: r.z + r.r * 0.45 }, CLOUD, 'shadow', { team: 'foes', arm: 0.8 }); },
  tick(w, r, dt, m) {
    m.a += dt * 0.32; const z = zone(w, m, 'cloud'); if (z && every(m, 'drift', dt, 0.2)) { z.x = r.x + exact.sin(m.a) * r.r * 0.45; z.z = r.z + exact.cos(m.a) * r.r * 0.45; } if (!z || !every(m, 'cough', dt, 0.5)) return;
    for (const e of foes(w, z, CLOUD)) if ((e.mem.coughT ?? 0) < w.state.time) { e.mem.coughT = w.state.time + 4; w.status(e, 'stun', big(e) ? 0.8 : 2); w.status(e, 'vulnerable', 2.4); fx(w, e, 'soot_burst', 'shadow', 1.4); }
    for (const h of up(w)) if (dist(h.x, h.z, z.x, z.z) < CLOUD) { w.status(h, 'breathless', 0.6); h.stamina = Math.max(0, h.stamina - h.stats.staminaRegen * 0.5); /* keine Luft, keine Ausdauer */ if (h.hp > h.stats.maxHp * 0.1) w.damage(null, h, { amount: h.stats.maxHp * 0.01, flat: true, element: 'shadow', secondary: true, unblockable: true }); }
  },
  end(w, r, m) { drop(w, m.cloud); fx(w, r, 'bellows_blow', 'physical', 8); },
});

/** Ulfs Fallen liegen am letzten Zeichen und vor dem Haus. Sie halten jeden fest, der hineintritt. */
const HELD = 3;
addMoment('doors_lodge', { always(w, _dt, m) {
  const q = questOf(w); if (w.mem.door || q.complete) return;
  if (!m.set) { if (q.done < 2) return; m.set = true; const [a, b] = [markRooms(w)[2]!, endRoom(w)]; for (const [r, n] of [[a, 6], [b, 5]] as const) for (let k = 0; k < n; k++) { const an = 0.4 + (k / n) * TAU; setTrap(w, r.x + exact.sin(an) * r.r * 0.55, r.z + exact.cos(an) * r.r * 0.55); } }
  for (const z of traps(w)) {
    if (z.t < z.arm) continue; const e = foes(w, z, 1.4).find((a) => dist(a.x, a.z, z.x, z.z) < 0.7 + a.radius * 0.5 && a.mem.alert);
    if (e) { snap(w, z); w.status(e, 'root', HELD); w.status(e, 'vulnerable', HELD); crush(w, e, 0.3, 'physical', 0.06); if (!m.told) { m.told = true; say(w, 'Eine Bärenfalle hat einen von Ulfs Leuten erwischt! Lockt sie alle hinein.', 'epic'); } continue; }
    const h = w.heroes.find((a) => w.isAlive(a) && a.y < 0.3 && a.kind === 'player' && !rolls(w, a) && dist(a.x, a.z, z.x, z.z) < 0.55 + a.radius * 0.6); if (!h) continue;
    snap(w, z); h.kx = h.kz = 0; w.damage(null, h, { amount: h.stats.maxHp * 0.07, flat: true, element: 'physical', unblockable: true, x: z.x, z: z.z, tags: ['trap'] }); w.status(h, 'root', 1.5); if (!m.warned) { m.warned = true; for (const p of w.players) w.toast(p.id, 'Eine Bärenfalle! Springt darüber oder geht außen herum.', 'bad'); }
  }
} });

// ---------------------------------------------------------------- Die freien Aufträge
const lastWave = (w: World, r: Room) => { const f = fightIn(w, r.id); return !!f?.active && f.wave >= f.waves.length && swamped(w, r); };
/** Einmal, sobald die letzte Welle am Ende kämpft */
const finale = (quest: string, room: (w: World) => Room, run: (w: World, r: Room, m: MomentMem) => void, tick?: (w: World, r: Room, dt: number, m: MomentMem) => void) => addMoment(quest, { tick(w, dt, m) {
  const r = room(w); if (m.ran) { tick?.(w, r, dt, m); return; } if (questOf(w).done < questOf(w).need || !lastWave(w, r)) return; m.ran = true; run(w, r, m);
} });

finale('doors_dough', endRoom, (w, r) => { say(w, 'Klaus quillt aus dem Schuppen! Alle Angreifer kleben im Teig fest.', 'epic'); flat(w, 'wax_pool', r, r.r * 0.75, 'physical', { life: 14 }); shake(w, r, 0.5); fx(w, r, 'flood_burst', 'physical', r.r); }, (w, r, dt, m) => { if ((m.stick = (m.stick ?? 0) + dt) > 13 || !every(m, 'glue', dt, 2.5, 0.1)) return; for (const e of foes(w, r, r.r * 0.75)) { w.status(e, 'root', big(e) ? 1.2 : 2.4); w.status(e, 'vulnerable', 2.4); } });

addMoment('doors_collector', { tick(w, dt, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null, r = markRooms(w)[2]!; if (!a || a.dead) return; if (m.slide === undefined) { if (a.hp > a.stats.maxHp * 0.35 || dist(a.x, a.z, r.x, r.z) > r.r + 2) return; m.slide = 0; m.n = 0; say(w, 'Der große Holzhaufen rutscht! Weg da, der begräbt ihn unter Tallas Bank!', 'epic'); w.status(a, 'stun', 2); shake(w, r, 0.8); }
  if (m.n >= 5 || !every(m, 'log', dt, 0.5, 0.1)) return; m.n++; const at = m.n === 3 ? a : { x: a.x + w.rng.range(-4, 4), z: a.z + w.rng.range(-4, 4) }; strike(w, at, { look: 'rockfall', element: 'physical', r: 2.4, arm: 1, hurt: 0.08, foes: 0.3 }); if (m.n === 5) { w.status(a, 'stun', 3); w.status(a, 'vulnerable', 5); fx(w, a, 'wall_crumble', 'physical', 4); shake(w, a, 1); }
} });

finale('doors_books', endRoom, (w, r) => { say(w, 'Ein Windstoß blättert Hunderte Seiten auf. Die Verlorenen bleiben stehen und lesen!', 'epic'); for (const e of foes(w, r, r.r + 4)) { w.status(e, 'stun', big(e) ? 2 : 4.5); w.status(e, 'vulnerable', 5); fx(w, e, 'cursed_chapter', 'arcane', 1.6); } fx(w, r, 'snow_gust', 'arcane', r.r); });

const DYE = ['Blau', 'Rot', 'Gelb'];
addMoment('doors_night', { mark(w, n) {
  const r = markRooms(w)[n]!; say(w, `Aus dem Riss spritzt lauter ${DYE[n] ?? 'Farbe'}! Gefärbte Gegner können sich nicht mehr verstecken.`); fx(w, r, 'jar_burst', (['ice', 'fire', 'lightning'] as const)[n] ?? 'arcane', 8); shake(w, r, 0.6);
  for (const e of foes(w, r, r.r + 6)) { w.clearStatus(e, 'invisible'); w.status(e, 'mark', 14); w.status(e, 'stun', big(e) ? 0.8 : 1.8); }
} });

/** Dampf aus dem Ofen, bei jeder zweiten Welle */
addMoment('doors_stove', { tick(w, _dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, r = markRooms(w)[2]!; if (!h?.lit || h.wave < 2 || h.wave % 2 || m.puff === h.wave || !swamped(w, r, 3)) return; m.puff = h.wave;
  if (h.wave === 2) say(w, 'Der Ofen pfeift und lässt Dampf ab! Den Verlorenen wird es zu heiß.', 'epic'); fx(w, r, 'kettle_smoke', 'fire', 9); fx(w, r, 'kettle_boom', 'fire', 6); shake(w, r, 0.6); for (const e of foes(w, r, 9)) { crush(w, e, 0.3, 'fire', 0.06); w.push(e, angleTo(r.x, r.z, e.x, e.z), 4); w.status(e, 'stun', big(e) ? 0.6 : 1.4); }
} });

/** Drei Boten, drei Glöckchen: Die Zapfen über den Verfolgern klingen mit und fallen. */
addMoment('doors_couriers', { tick(w, dt, m) {
  const r = endRoom(w); if (questOf(w).done < 3 || (!m.on && !swamped(w, r, 3))) return; if (!m.on) { m.on = true; m.n = 0; say(w, 'Die Glöckchen bringen die Zapfen an der Decke zum Klingen. Gleich fallen sie auf die Verfolger!', 'epic'); fx(w, r, 'chime_ring', 'arcane', r.r); }
  if (m.n >= 7 || !every(m, 'spike', dt, 1.1, 0.8)) return; m.n++; const l = foes(w, r, r.r + 3), e = l[w.rng.int(0, Math.max(0, l.length - 1))]; if (!e) return; fx(w, e, 'bell_ring', 'arcane', 2); strike(w, { x: e.x, z: e.z }, { look: 'icicle', element: 'ice', r: 2, arm: 0.9, hurt: 0.07, foes: 0.42 });
} });

/** Auf der Flucht rollen Ragnas Glieder den Kai entlang und räumen hinter den Helden auf. */
addMoment('doors_links', { tick(w, dt, m) {
  const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need || w.mem.chase === undefined) return; if (!m.told) { m.told = true; say(w, 'Ragnas Glieder rollen den Kai hinunter und nehmen die Verfolger mit!', 'epic'); }
  if (!every(m, 'roll', dt, 2.2, 1.5)) return; const lead = up(w)[0]; if (!lead) return; const s = nearestOn(l, lead, 0, l.length), prey = foes(w, lead, 16).filter((e) => nearestOn(l, e, 0, l.length) < s - 1).slice(0, 4); if (!prey.length) return;
  for (const e of prey) { crush(w, e, 0.55, 'physical', 0.08); w.push(e, angleTo(lead.x, lead.z, e.x, e.z), 5); w.status(e, 'stun', 1.5); fx(w, e, 'chain_smash', 'physical', 1.8); } shake(w, prey[0]!, 0.5);
} });

/** Bär, Dachs und Ente: drei Lichter, die um die Helden ziehen */
addMoment('doors_toys', { tick(w, dt, m) {
  const r = markRooms(w)[2]!; if (questOf(w).done < 3) return; if (m.run === undefined) { if (!swamped(w, r)) return; m.run = 0; say(w, 'Bär, Dachs und Ente leuchten! Sie laufen um euch herum und stupsen die Verlorenen weg.', 'epic'); }
  if ((m.run += dt) > 24 || !every(m, 'trot', dt, 0.4, 0.1)) return; for (const p of w.players) { if (!w.isAlive(p)) continue; for (let k = 0; k < 3; k++) { const a = m.run * 1.6 + (k * TAU) / 3, at = { x: p.x + exact.sin(a) * 3, z: p.z + exact.cos(a) * 3 }; fx(w, at, 'soul_release', 'spirit', 1.1); for (const e of foes(w, at, 1.8)) { crush(w, e, 0.05, 'spirit', 0.01); if (!big(e)) w.push(e, angleTo(p.x, p.z, e.x, e.z), 2.4); } } }
} });
