/** Höhepunkte des Wüstenkapitels, eine Zeile je Auftrag steht in docs/MISSIONEN.md. Fast alle spielen mit dem Turmlicht: Es blendet die Verlorenen, und den Helden macht es heiß. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { aimBeam, coolDown, dazzle, freeBeam, swayBeam } from '../../../sim/world/beam';
import { endRoom, markRooms, markThing, questOf } from '../../../sim/world/quests';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { banish, fx } from '../../events/kit';
import { crush, strike } from '../beats/kit';

type At = { x: number; z: number }; type Room = At & { id: number; r: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'good') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const up = (w: World): Actor[] => w.players.filter((h) => w.isAlive(h) && !h.mem.absent);
const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
const zone = (w: World, id: number | undefined): Zone | undefined => w.state.zones.find((z) => z.id === id);
const drop = (w: World, ...ids: (number | undefined)[]) => { w.state.zones = w.state.zones.filter((z) => !ids.includes(z.id)); };
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
/** Lampenschein der Helden: blendet Gegner und macht niemandem heiß */
const glow = (w: World, at: At, r: number, life = 1e5) => w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r }, life, tags: ['mark', 'light'] }).id;
const daze = (w: World, e: Actor, sec: number) => { dazzle(w, e, sec); w.status(e, 'stun', big(e) ? Math.min(1, sec * 0.4) : sec); };
/** Erst die Meldung davor lesen lassen, s */ const HUSH = 2.5;
interface Show { room(w: World): Room; /** so weit muss der Auftrag sein, ohne Angabe alle Ziele */ done?: number; text: string; begin?(w: World, r: Room, m: MomentMem): void; tick?(w: World, r: Room, dt: number, m: MomentMem): void; end?(w: World, r: Room, m: MomentMem): void }
/** Läuft während des letzten Kampfs in diesem Raum und räumt danach auf */
const show = (quest: string, d: Show) => addMoment(quest, { always(w, dt, m) {
  const r = d.room(w), q = questOf(w), on = q.done >= (d.done ?? q.need) && !!fightIn(w, r.id)?.active; if (m.show) { if (!on) { m.show = false; d.end?.(w, r, m); } else d.tick?.(w, r, dt, m); return; }
  if (!on || m.show === false || !swamped(w, r) || (m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.show = true; say(w, d.text, 'epic'); d.begin?.(w, r, m);
} });
const third = (w: World): Room => markRooms(w)[2]!;
const beamTo = (w: World, r: At): number => { const b = w.state.run.beam; return b ? angleTo(b.x, b.z, r.x, r.z) : 0; };

// ------------------------------------------------------------ Geschichte
/** Kasimirs Spur: Der Strahl fegt über das letzte Lager. Wen er trifft, der reißt die Hände vor die Augen. */
show('sands_trail', {
  room: third, text: 'Der Strahl fegt über das Lager hin und her! Stellt euch hinter einen Stein und lasst die Soldaten im Licht stehen.',
  begin(w, r, m) { const b = w.state.run.beam; if (!b) return; m.half = (r.r + 5) / Math.max(20, dist(b.x, b.z, r.x, r.z)); swayBeam(w, beamTo(w, r), m.half, m.half / 1.9); },
  tick(w, r, dt, m) { if (every(m, 'look', dt, 0.25)) for (const e of foes(w, r, r.r + 3)) if (e.mem.lit && !(e.mem.sweptT > w.state.time)) { e.mem.sweptT = w.state.time + 5; daze(w, e, 1.8); fx(w, e, 'light_burn', 'fire', 1.4); } },
  end: (w) => freeBeam(w),
});

/** Die Lampenmacher: Jeder Befreite trägt seine Lampe hoch, und um ihn herum sehen die Wachen nichts mehr. */
addMoment('sands_lampers', { always(w, dt, m) {
  const q = questOf(w), l = w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed), lit = (m.lit ??= {}) as Record<number, number>; if (q.done < q.need) return; if (!m.told && swamped(w, endRoom(w))) { m.told = true; say(w, 'Die Lampenmacher halten ihre Lampen hoch! Kämpft bei ihnen, dort sehen die Wachen nichts.', 'epic'); }
  for (const i of l) { if (lit[i.id] === undefined) { lit[i.id] = glow(w, i, 3.4); fx(w, i, 'bowl_lit', 'fire', 2); } } if (!every(m, 'walk', dt, 0.1)) return; for (const i of l) { const z = zone(w, lit[i.id]); if (z) { z.x = i.x; z.z = i.z; } }
} });

/** Die drei großen Spiegel: Drei Bahnen drehen sich wie Zeiger um den letzten Spiegel. */
const RAY = 13;
show('sands_mirrors', {
  room: third, text: 'Die drei Spiegel werfen sich das Licht zu! Drei Bahnen drehen sich über den Platz. Sie tun nur den Verlorenen weh.',
  begin(w, r, m) { const i = markThing(w, 2) ?? r; m.at = { x: i.x, z: i.z }; m.turn = 0; m.rays = [0, 1, 2].map((k) => w.spawnZone({ look: 'mirror_ray', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, rot: (k * TAU) / 3, shape: { k: 'rect', l: RAY, w: 2 }, life: 1e5, progress: 0, tags: ['mark', 'light'] }).id); fx(w, i, 'mirror_catch', 'fire', 3); shake(w, r, 0.6); },
  tick(w, _r, dt, m) {
    m.turn += dt * 0.55; (m.rays as number[]).forEach((id, k) => { const z = zone(w, id); if (z) z.rot = m.turn + (k * TAU) / 3; }); if (!every(m, 'burn', dt, 0.3)) return;
    for (const e of foes(w, m.at, RAY)) if (e.mem.lit && !(e.mem.rayT > w.state.time)) { e.mem.rayT = w.state.time + 1.6; crush(w, e, 0.12, 'fire', 0.03); fx(w, e, 'light_burn', 'fire', 1.4); }
  },
  end(w, _r, m) { drop(w, ...(m.rays as number[])); },
});

/** Der letzte Hauptmann: Alle gestohlenen Lampen im Lager gehen auf einmal an. */
addMoment('sands_marshal', { always(w, dt, m) {
  const r = third(w), a = w.state.actors.find((o) => o.defId === 'chain_marshal' && !o.dead); if (m.lamps) { if ((m.left -= dt) <= 0) { drop(w, ...m.lamps); m.lamps = undefined; } return; }
  if (m.done || !a || a.hp > a.stats.maxHp * 0.3 || a.mem.transEnd) return; m.done = true; m.left = 9; say(w, 'Die gestohlenen Lampen im Lager gehen alle auf einmal an! Kasimir sieht nichts mehr. Jetzt!', 'epic');
  m.lamps = [0, 1, 2, 3, 4].map((k) => { const at = k ? { x: r.x + exact.sin((k * TAU) / 4) * r.r * 0.6, z: r.z + exact.cos((k * TAU) / 4) * r.r * 0.6 } : { x: a.x, z: a.z }; fx(w, at, 'bowl_lit', 'fire', 3); return glow(w, at, k ? 4.6 : 3.6); });
  a.action = null; dazzle(w, a, 8); w.status(a, 'stun', 3.2); w.status(a, 'vulnerable', 8); shake(w, a, 0.8); for (const e of foes(w, r, r.r + 3)) if (e !== a) daze(w, e, 3);
} });

/** Nesrins Lampen: Mit jeder Lampe auf dem Karren wird der helle Kreis um ihn größer. */
addMoment('sands_lamps', { always(w, dt, m) {
  const q = questOf(w), cart = w.state.interactables.find((i) => i.kind === 'quest' && i.data.goal) as Interactable | undefined, n = q.done; if (!cart || !n) return; const r = 2 + n * 1.2, z = zone(w, m.ring);
  if (!z || m.n !== n) { drop(w, m.ring); m.n = n; m.ring = glow(w, cart, r); fx(w, cart, 'bowl_lit', 'fire', r); return; } if (every(m, 'roll', dt, 0.1)) { z.x = cart.x; z.z = cart.z; }
  if (every(m, 'burn', dt, 1)) for (const e of foes(w, cart, r)) if (e.mem.alert) crush(w, e, 0.03, 'fire', 0.005);
} });

/** Der Weg zu Nesrin: Der Strahl sucht die Helden. Sicher ist nur, wer von Stein zu Stein läuft. */
addMoment('sands_nesrin', { always(w, dt, m) {
  const boss = w.map.rooms.find((r) => r.type === 'boss')!, l = up(w); if (m.free) return; if (questOf(w).complete || w.state.run.bossId || l.some((p) => dist(p.x, p.z, boss.x, boss.z) < boss.r + 5)) { m.free = true; if (!w.state.run.bossId) freeBeam(w); return; }
  if (!l.length || !every(m, 'seek', dt, 5.5, 3)) return; const p = l[(m.k = (m.k ?? -1) + 1) % l.length]!, rest = w.map.rooms.find((r) => (r.type === 'start' || r.type === 'camp') && dist(p.x, p.z, r.x, r.z) < r.r + 2); if (rest) return;
  if (!m.told) { m.told = true; say(w, 'Nesrin hat euch gesehen! Ihr Strahl folgt euch. Lauft von Stein zu Stein.', 'epic'); } aimBeam(w, p.x, p.z, { hold: 2.4, speed: 0.5 });
} });

// ------------------------------------------------------------ Freie Aufträge
/** Licht für sieben Dörfer: Sieben Seelen kommen heim, und jede nimmt einen Verlorenen mit. */
show('sands_village', {
  room: third, text: 'Sieben Lichter kommen über den Sand! Die Seelen gehen nach Hause, und jede nimmt einen Verlorenen mit.', begin(_w, _r, m) { m.n = 0; },
  tick(w, r, dt, m) { if (m.n >= 7 || !every(m, 'soul', dt, 3.2, 0.6)) return; const l = foes(w, r, r.r + 4).filter((e) => e.mem.alert && !big(e)), e = l[w.rng.int(0, Math.max(0, l.length - 1))]; if (!e) return; m.n++; fx(w, e, 'soul_release', 'spirit', 3); fx(w, markThing(w, m.n % 3) ?? r, 'rune_on', 'fire', 2); banish(w, [e.id], 'spirit'); },
});

/** Tarik putzt Spiegel: Jeder blanke Spiegel wirft das Licht ein Stück voraus auf den Weg. */
addMoment('sands_polish', { mark(w, n, m) {
  const l = laneOf(w); if (!l) return; const from = l.stops[n + 1]!, to = l.stops[n + 2] ?? l.length; m.spots = [...(m.spots ?? [])]; const at = markThing(w, n) ?? markRooms(w)[n]!; fx(w, at, 'mirror_catch', 'fire', 2.4);
  for (let s = from + 13; s < to - 3; s += 8) { const p = along(l, s); m.spots.push(glow(w, p, 3.2, 150)); } for (let k = 0; k < 3; k++) m.spots.push(glow(w, along(l, to + k * 2.5 - 2), 3, 150));
  say(w, n < 2 ? 'Der blanke Spiegel wirft das Licht voraus auf den Weg! Dort sehen die Verlorenen nichts.' : 'Alle Spiegel leuchten euch heim. Bleibt im Licht!', 'epic');
} });

/** Wasser für die Reisenden: Bei jeder zweiten Welle kommt ein voller Eimer hoch. */
addMoment('sands_well', { tick(w, _dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, r = third(w); if (!h?.lit || h.wave < 2 || h.wave % 2 || m.pail === h.wave || !swamped(w, r, 3)) return; m.pail = h.wave; if (h.wave === 2) say(w, 'Ein voller Eimer! Das kalte Wasser kühlt euch ab, und die Verlorenen rutschen darin aus.', 'epic');
  fx(w, r, 'water_burst', 'ice', 9); fx(w, r, 'wish', 'ice', 4); shake(w, r, 0.4); for (const a of w.heroes) if (w.isAlive(a) && dist(a.x, a.z, r.x, r.z) < r.r) { coolDown(w, a); w.heal(null, a, a.stats.maxHp * 0.1); } for (const e of foes(w, r, 9)) { w.push(e, angleTo(r.x, r.z, e.x, e.z), 3); w.status(e, 'stun', big(e) ? 0.8 : 2); crush(w, e, 0.12, 'ice', 0.03); }
} });

/** Reste der Kette: Auf der Flucht streicht der Strahl hinter den Helden her und holt die Verfolger. */
addMoment('sands_chains', {
  mark(w, n) { if (n < 2) say(w, n ? 'Noch ein Stern am Himmel, der gestern nicht da war.' : 'Über euch geht ein Stern auf, den hier hundert Jahre lang niemand gesehen hat.', 'info'); },
  always(w, dt, m) {
    const l = laneOf(w), q = questOf(w); if (q.complete) { if (m.on) { m.on = false; freeBeam(w); } return; } if (!l || q.done < q.need || w.mem.chase === undefined || !every(m, 'cover', dt, 2, 0.8)) return; m.on = true; const lead = up(w)[0]; if (!lead) return;
    const s = nearestOn(l, lead, 0, l.length), prey = foes(w, lead, 18).filter((e) => nearestOn(l, e, 0, l.length) < s - 1.5).slice(0, 5), at = prey[0] ?? along(l, Math.max(0, s - 11)); aimBeam(w, at.x, at.z, { hold: 1.6, speed: 2.4 }); if (prey.length && !m.told) { m.told = true; say(w, 'Der Strahl schwenkt hinter euch und hält die Verfolger auf. Lauft!', 'epic'); }
    for (const e of prey) { daze(w, e, 1.6); crush(w, e, 0.4, 'fire', 0.06); fx(w, e, 'light_burn', 'fire', 1.6); }
  },
});

/** Der Lampenfresser: Er trinkt alle Lampen auf einmal leer und wird so dick und hell, dass er kaum noch fliegt. */
addMoment('sands_moth', { always(w, dt, m) {
  const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null; if (m.belly) { const z = zone(w, m.belly); if (!a || a.dead || (m.left -= dt) <= 0) { drop(w, m.belly); m.belly = undefined; if (a && !a.dead) { a.scale /= 1.35; fx(w, a, 'prism_catch', 'fire', 3); } return; } if (z && every(m, 'fly', dt, 0.1)) { z.x = a.x; z.z = a.z; } return; }
  if (m.fed || !a || a.dead || a.hp > a.stats.maxHp * 0.2) return; m.fed = true; m.left = 10; say(w, 'Er trinkt alle Lampen auf einmal leer! Jetzt ist er so dick, dass er kaum noch fliegt.', 'epic'); a.scale *= 1.35; a.action = null; w.status(a, 'stun', 1.6); w.status(a, 'slow', 10); w.status(a, 'vulnerable', 10); m.belly = glow(w, a, 3.6); fx(w, a, 'prism_catch', 'fire', 4); shake(w, a, 0.6);
} });

/** Die Händler ohne Lampe: Sie wollen den Wachen etwas verkaufen, und die Wachen bleiben stehen und feilschen. */
const OFFERS = ['Händler: „Nur heute: zwei Käfige zum Preis von einem!“', 'Händler: „Für dich mache ich einen Freundschaftspreis!“', 'Händler: „Das ist mein letztes Angebot. Das davor war auch schon mein letztes.“'];
show('sands_traders', {
  room: endRoom, text: 'Die Händler preisen den Wachen ihre Waren an. Wer stehen bleibt und feilscht, passt nicht auf!', begin(_w, _r, m) { m.n = 0; },
  tick(w, r, dt, m) { if (!every(m, 'deal', dt, 5.5, 1.5)) return; const l = foes(w, r, r.r + 2).filter((e) => e.mem.alert && !w.has(e, 'stun')).slice(0, 1 + Math.ceil(w.players.length / 2) + 1); if (!l.length) return; if (m.n > 0 && m.n <= OFFERS.length) say(w, OFFERS[m.n - 1]!, 'info'); m.n++; for (const e of l) { w.status(e, 'stun', big(e) ? 1.6 : 3.6); w.status(e, 'vulnerable', 4); fx(w, e, 'cursed_chapter', 'physical', 1.4); } },
});

/** Dunkler als dunkel: In die Senke fällt kein Licht. Erst wo ein Riss zugeht, kommt der Strahl herein. */
addMoment('sands_dark', {
  mark(w, n, m) { const r = markRooms(w)[n]!; m.open = true; freeBeam(w); aimBeam(w, r.x, r.z, { hold: 14, speed: 1.4 }); shake(w, r, 0.5); say(w, n ? 'Der Strahl findet auch hierher. Die Verlorenen sehen nichts mehr!' : 'Zum ersten Mal fällt Licht in die Senke! Die Verlorenen sehen nichts mehr.', 'epic'); for (const e of foes(w, r, r.r + 6)) daze(w, e, 2.2); },
  tick(w, _dt, m) { const b = w.state.run.beam; if (m.open || questOf(w).done || !b || b.held > 100) return; const c = w.map; aimBeam(w, b.x + (b.x - c.w / 2), b.z + (b.z - c.h / 2), { hold: 1e5, speed: 6 }); },
});

/** Drei Farben für Jorid: Hinter der letzten Welle hängt Kasimirs Bild, so groß wie ein Haus. Die Verlorenen nehmen Haltung an. */
show('sands_colors', {
  room: third, text: 'An der Wand hängt Kasimirs Bild, groß wie ein Haus. Die Verlorenen nehmen Haltung an und salutieren!', begin(_w, _r, m) { m.n = 0; },
  tick(w, r, dt, m) { if (m.n >= 4 || !every(m, 'salute', dt, 9, 0.2)) return; m.n++; fx(w, r, 'captain_flee', 'physical', r.r * 0.6); for (const e of foes(w, r, r.r + 3)) { w.status(e, 'stun', big(e) ? 1.4 : 3); w.status(e, 'vulnerable', 3.4); } },
});

// ------------------------------------------------------------ Rückwege
/** Pulver für blinde Spiegel: Der Muschelstaub kitzelt, und die Ertrunkenen niesen sich um. */
show('sands_polishing', {
  room: third, text: 'Aus den Beuteln staubt es! Die Ertrunkenen müssen niesen, und zwar so heftig, dass sie umfallen.',
  tick(w, r, dt, m) { if (!every(m, 'sneeze', dt, 4, 0.4)) return; fx(w, r, 'wall_crumble', 'physical', 3); for (const e of foes(w, r, r.r + 2)) { if (!e.mem.alert || w.rng.chance(0.35)) continue; w.push(e, e.facing + Math.PI, 3.4); w.status(e, 'stun', big(e) ? 0.8 : 1.9); w.status(e, 'vulnerable', 2.2); fx(w, e, 'soul_release', 'arcane', 1.2); } },
});

/** Griffe für die Kurbeln: Das Holz ist so trocken, dass die Zapfen daran wie Knallfrösche platzen. */
show('sands_handles', {
  room: endRoom, text: 'Es ist so trocken, dass die Kiefernzapfen platzen! Sie fliegen den Angreifern um die Ohren.', begin(_w, _r, m) { m.n = 0; },
  tick(w, r, dt, m) { if (m.n >= 12 || !every(m, 'pop', dt, 1.6, 0.3)) return; const l = foes(w, r, r.r + 2), e = l[w.rng.int(0, Math.max(0, l.length - 1))]; if (!e) return; m.n++; strike(w, { x: e.x, z: e.z }, { look: 'fire_burst', element: 'fire', r: 2.1, arm: 0.8, hurt: 0.05, foes: 0.3 }); },
});
