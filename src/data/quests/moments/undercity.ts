/** Höhepunkte des Kapitels in der Unterstadt, eine Zeile je Auftrag steht in docs/MISSIONEN.md. Fast alle spielen mit dem, was die Blinden hören: Wer lauter ist als die Helden, zieht sie auf sich. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { ringing } from '../../bosses/councilman';
import { fightIn, giveXp } from '../../../sim/world/api';
import { chimes, isBlind } from '../../../sim/world/noise';
import { endRoom, markRooms, markThing, questOf } from '../../../sim/world/quests';
import { along, laneOf } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { banish, fx } from '../../events/kit';
import { crush, strike } from '../beats/kit';
import { join } from '../bell';

type At = { x: number; z: number }; type Room = At & { id: number; r: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.5) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const up = (w: World): Actor[] => w.players.filter((h) => w.isAlive(h) && !h.mem.absent);
const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
const third = (w: World): Room => markRooms(w)[2]!;
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
const xz = (p: At): [number, number] => [p.x, p.z];
const around = (r: At, a: number, d: number): At => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
/** Der Blinde läuft dorthin, wie zu einer Glocke; wer ihn schlägt, holt ihn zurück */
const call = (w: World, e: Actor, at: At, sec: number) => { if (isBlind(w, e)) e.mem.lure = { x: at.x, z: at.z, until: w.state.time + sec, hp: e.hp }; };
const thing = (w: World, at: At, look: string, o: Record<string, unknown> = {}, rot = 0): Interactable => w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'moment', look, ...o } });
const npc = (w: World, id: string, at: At, to: At): Interactable => w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: id, n: 0 } });
const zoneOf = (w: World, id: number | undefined): Zone | undefined => w.state.zones.find((z) => z.id === id);
/** Die Beute im letzten Raum, sobald sie nur noch so viel Leben hat */
const cornered = (w: World, share: number): Actor | null => { const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null, r = third(w); return a && !a.dead && a.hp <= a.stats.maxHp * share && dist(a.x, a.z, r.x, r.z) < r.r + 2 ? a : null; };
/** Erst die Meldung davor lesen lassen, s */ const HUSH = 2.5;
interface Show { room(w: World): Room; text: string; begin?(w: World, r: Room, m: MomentMem): void; tick?(w: World, r: Room, dt: number, m: MomentMem): void }
/** Läuft während des letzten Kampfs in diesem Raum */
const show = (quest: string, d: Show) => addMoment(quest, { always(w, dt, m) {
  const r = d.room(w), q = questOf(w), on = q.done >= q.need && !!fightIn(w, r.id)?.active; if (m.show) { if (!on) m.show = false; else d.tick?.(w, r, dt, m); return; }
  if (!on || m.show === false || !swamped(w, r) || (m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.show = true; m.n = 0; say(w, d.text); d.begin?.(w, r, m);
} });

// ------------------------------------------------------------ Geschichte
/** Dreimal kurz: Die Leute klopfen reihum an drei Rohre, und die Lauscher rennen dem Klopfen hinterher. */
show('cellar_knocks', {
  room: third, text: 'Jetzt klopfen die Leute von unten zurück, an einem Rohr nach dem anderen! Die Lauscher rennen hinterher. Schlagt sie von hinten.',
  begin(w, r, m) { m.at = [0, 1, 2].map((k) => { const p = w.freeSpot(...xz(around(r, 0.5 + (k * TAU) / 3, r.r * 0.62)), 0.7); thing(w, p, 'pipes', { scale: 0.8 }, angleTo(p.x, p.z, r.x, r.z)); return p; }); },
  tick(w, r, dt, m) { if (!every(m, 'knock', dt, 5, 0.6)) return; const at = m.at[m.n++ % 3] as At; fx(w, at, 'chime_ring', 'physical', 4); shake(w, at, 0.4); for (const e of foes(w, r, r.r + 4)) { call(w, e, at, 3.4); w.status(e, 'vulnerable', 3.6); } },
});

/** Der lauteste Mann der Stadt: Wenzel ist heiser, und seine Zuhörer erkennen ihn nicht mehr. */
addMoment('cellar_crier', { tick(w, dt, m) {
  const a = w.state.actors.find((o) => o.defId === 'town_crier' && !o.dead); if (!a) return;
  if (m.left === undefined) { if (a.hp > a.stats.maxHp * 0.3 || a.boss?.transition) return; m.left = 7; a.action = null; w.status(a, 'stun', 2.4); w.status(a, 'vulnerable', 7.5); fx(w, a, 'shriek', 'spirit', 5); say(w, 'Wenzel ist heiser! Er krächzt nur noch, und seine eigenen Zuhörer halten ihn für einen Fremden.'); w.emit({ type: 'bark', actorId: a.id, text: 'Alle in den … krr … Kell… chrr!', voice: 'town_crier', tone: 'hurt' });
    for (let k = 0; k < 3; k++) { const p = w.freeSpot(...xz(around(a, (k * TAU) / 3, 6)), 0.5), e = w.spawnEnemy('cellar_dweller', p.x, p.z, { level: a.level, look: 'emerge', ownerId: a.id, roomId: a.mem.roomId }); e.mem.alert = true; } return; }
  if (m.left <= 0) return; m.left -= dt; w.status(a, 'silence', 0.3); if (!every(m, 'grab', dt, 1.1, 0.8)) return; let near = 0;
  for (const e of foes(w, a, 16)) if (e !== a && isBlind(w, e)) { call(w, e, a, 1.6); if (dist(e.x, e.z, a.x, a.z) < 4) near++; } if (near) { fx(w, a, 'crowd_grab', 'physical', 2.4); crush(w, a, 0.012 * Math.min(3, near), 'physical', 0.03); }
} });

/** Wer hat die Essensglocke: Er läutet zum Essen, und seine Helfer setzen sich an den langen Tisch. */
addMoment('cellar_bell', { tick(w, dt, m) {
  if (m.left === undefined) {
    const a = cornered(w, 0.4); if (!a) return; m.left = 8; m.id = a.id; a.action = null; w.status(a, 'stun', 1.6); w.status(a, 'vulnerable', 8); fx(w, a, 'chime_ring', 'spirit', 9); say(w, 'Er läutet aus Gewohnheit zum Essen! Seine Helfer laufen an den langen Tisch und warten auf die Suppe.');
    const r = third(w), n = 3 + w.players.length; for (let k = 0; k < n; k++) { const p = w.freeSpot(...xz(around(r, (k * TAU) / n, r.r * 0.85)), 0.5), e = w.spawnEnemy('cellar_dweller', p.x, p.z, { level: w.mem.level, look: 'emerge', roomId: a.mem.roomId }); e.mem.alert = true; }
    m.seats = Array.from({ length: 10 }, (_, k) => ({ x: a.x + (k % 2 ? 2.4 : -2.4), z: a.z - 4 + Math.floor(k / 2) * 1.8 })); return;
  }
  if (m.left <= 0) return; m.left -= dt; if (!every(m, 'sit', dt, 0.8, 0.2)) return; const r = third(w);
  foes(w, r, r.r + 3).filter((e) => e.id !== m.id).forEach((e, k) => { const s = m.seats[k % 10] as At; if (dist(e.x, e.z, s.x, s.z) < 1.6 || m.left < 4.5) { w.status(e, 'stun', 1); w.status(e, 'vulnerable', 1.2); } else call(w, e, s, 1.2); });
} });

/** Frisches Brot: Greta wacht vom Geruch auf und verteidigt ihren Ofen mit dem Nudelholz. */
addMoment('cellar_oven', { always(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, i = markThing(w, 2); if (!i) return; let g = w.state.interactables.find((o) => o.id === m.greta);
  if (!g) { if (!h?.lit || h.wave < 3 || !swamped(w, third(w))) return; const p = w.freeSpot(i.x + 2.2, i.z + 1.2, 0.6); g = npc(w, 'greta', p, i); m.greta = g.id; fx(w, p, 'soul_release', 'spirit', 2); say(w, 'Greta ist vom Brotgeruch aufgewacht! „Finger weg von meinem Ofen“, ruft sie und schwingt das Nudelholz.'); }
  const e = questOf(w).complete ? undefined : foes(w, i, 5.4).sort((a, b) => dist(a.x, a.z, g.x, g.z) - dist(b.x, b.z, g.x, g.z))[0], to = e ?? { x: i.x + 1.8, z: i.z + 1.6 }, d = dist(g.x, g.z, to.x, to.z); g.rot = angleTo(g.x, g.z, to.x, to.z);
  if (d > (e ? 1.3 : 0.3)) { const k = Math.min(1, (4.6 * dt) / d); g.x += (to.x - g.x) * k; g.z += (to.z - g.z) * k; } if ((m.next = (m.next ?? 0) - dt) > 0 || !e || d > 1.8) return;
  m.next = 1.7; fx(w, e, 'slam', 'physical', 1.8); crush(w, e, 0.35, 'physical', 0.06); w.push(e, angleTo(i.x, i.z, e.x, e.z), 5); w.status(e, 'stun', big(e) ? 0.8 : 1.8);
} });

/** Alle an die Hand: Auf der letzten Straße reihen sich Verlorene hinten in die Schlange ein. */
const LAST_HAND = 'Seht mal: Ein Verlorener legt seinen Knüppel weg und nimmt die letzte Hand in der Schlange!';
addMoment('cellar_walk', { always(w, dt, m) {
  const q = questOf(w), l = laneOf(w), b = w.mem.bell as { id: number } | undefined, a = b && w.actor(b.id); if (q.complete || q.done < q.need || !l || !a || a.dead) return;
  if (!m.wait) { const from = l.stops[3]!, way = l.length - from; m.n = 0; m.wait = [0.34, 0.5, 0.66, 0.8].map((k, n) => { const p = along(l, from + way * k), at = w.freeSpot(p.x + (n % 2 ? 2.6 : -2.6), p.z + (n % 2 ? -1.2 : 1.2), 0.5, p), e = w.spawnEnemy('cellar_dweller', at.x, at.z, { level: w.mem.level }); e.mem.brain = 'beat_wait'; e.mem.alert = false; return e.id; }); }
  if (m.n >= 7 || !every(m, 'join', dt, 1.4, 0.4)) return; const waits = m.wait as number[], e = foes(w, a, 9.5).filter((o) => !big(o) && (waits.includes(o.id) || o.mem.alert)).sort((x, y) => dist(x.x, x.z, a.x, a.z) - dist(y.x, y.z, a.x, a.z))[0]; if (!e) return;
  fx(w, e, 'soul_release', 'spirit', 2.4); const at = { x: e.x, z: e.z }; w.removeActor(e.id); for (const p of up(w)) giveXp(w, p.id, 12); join(w, w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: 0, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'woodcutter', n: m.n % 3, g: 9 } }), at); if (m.n++ === 0) say(w, LAST_HAND);
} });

/**
 * Osric. Vorher übt man den dritten Teil seines Kampfs: Läuten im Saal der zwei Glocken alle Glocken zugleich, klopfen die Leute hinter der Wand mit, und die Wachen fallen um.
 * Im Kampf selbst zählt Greta zuletzt bis drei, und sechzig Leute drücken die Tür auf. Was danach geschieht, steht in sim/world/underEnd.
 */
addMoment('cellar_osric', { always(w, dt, m) {
  const r = w.map.rooms.find((o) => o.type === 'combat' && chimes(w).filter((i) => i.roomId === o.id).length > 1), a = w.actor(w.state.run.bossId ?? 0); // der Raum mit zwei Glocken auf dem Weg
  if (r && !w.state.run.bossId) {
    const f = fightIn(w, r.id); if (f?.active && !m.told && up(w).some((p) => dist(p.x, p.z, r.x, r.z) < r.r)) { m.told = true; say(w, 'Hier hängen zwei Glocken. Läutet beide kurz nacheinander, dann klopfen die Leute hinter der Wand mit!', 'info'); }
    const on = chimes(w).filter((i) => i.roomId === r.id && i.state === 1).length; if (on < 2) m.both = false; else if (!m.both) { m.both = true; const l = foes(w, r, r.r + 5); shake(w, r, 0.9); fx(w, r, 'chains_open', 'spirit', 6); if (l.length) say(w, m.peal ? 'Noch einmal klopfen alle mit!' : 'Sechzig Leute klopfen von der anderen Seite mit, und Osrics Wachen fallen um. Merkt euch das!'); m.peal = true; for (const e of l) { crush(w, e, 0.4, 'spirit', 0.08); w.status(e, 'stun', big(e) ? 2 : 4.5); w.status(e, 'vulnerable', 5); } }
  }
  if (!a || a.dead || !a.boss || m.count === 4) return;
  if (m.count === undefined) { if (a.hp > a.stats.maxHp * 0.2 || a.boss.transition || a.boss.phase < 3 || w.has(a, 'invulnerable') || ringing(w, a).length > 1) return; m.count = 0; m.next = 0.2; say(w, 'Hinter der Tür zählt Greta: „Eins, zwei …“'); }
  a.action = null; w.status(a, 'root', 0.3); w.status(a, 'silence', 0.3); if ((m.next -= dt) > 0) return; m.next = 1.1; m.count++; const c = w.map.arena ?? { x: a.x, z: a.z, r: 18 }, door = around(c, -Math.PI * 0.75, c.r * 0.9); shake(w, a, 0.4 + m.count * 0.25); fx(w, door, 'door_slam', 'physical', 6);
  if (m.count < 3) return; m.count = 4; say(w, '„Drei!“ Sechzig Leute drücken die Tür auf. Osric rutscht mitten in den Saal. Jetzt!'); w.push(a, angleTo(door.x, door.z, c.x, c.z), 6); w.status(a, 'stun', 3); w.status(a, 'vulnerable', 8);
} });

// ------------------------------------------------------------ Freie Aufträge
/** Dreimal dieselbe Karte: Die Schatzsucher graben mitten im Kampf los. */
show('cellar_seekers', {
  room: endRoom, text: 'Hier ist das Kreuz! Die Schatzsucher graben sofort los, und die Angreifer fallen in ihre Löcher.',
  tick(w, r, dt, m) { if (m.n >= 8 || !every(m, 'dig', dt, 2.4, 0.5)) return; const l = foes(w, r, r.r + 1).filter((e) => e.mem.alert && !w.has(e, 'stun')), e = l[w.rng.int(0, Math.max(0, l.length - 1))]; if (!e) return; if (m.n++ < 6) thing(w, { x: e.x + 0.9, z: e.z - 0.9 }, 'dug_earth', { scale: 0.55 }, m.n); fx(w, e, 'dirt_burst', 'physical', 2.4); crush(w, e, 0.2, 'physical', 0.04); w.status(e, 'stun', big(e) ? 1 : 3); w.status(e, 'vulnerable', 3.4); },
});

/** Akten: Die Keksliste fällt vom Wagen, und alle jagen den Keksdieb. */
show('cellar_files', {
  room: endRoom, text: 'Die Keksliste fällt vom Wagen, und einer liest sie vor: „Achtzehn Kekse an einem Tag?“ Jetzt jagen alle den Keksdieb!',
  tick(w, r, dt, m) {
    const l = foes(w, r, r.r + 3).filter((e) => e.mem.alert), t = w.actor(m.thief ?? 0); if (!t || t.dead || (m.left -= dt) <= 0) { if (m.n >= 4 || l.length < 2) return; const e = l.filter((o) => !big(o))[0]; if (!e) return; m.n++; m.thief = e.id; m.left = 6; e.name = 'Der Keksdieb'; w.status(e, 'mark', 6); m.a = angleTo(r.x, r.z, e.x, e.z); return; }
    m.a += dt * 0.8; call(w, t, around(r, m.a, r.r * 0.55), 0.5); if (!every(m, 'hunt', dt, 0.7, 0.3)) return; for (const e of l) { if (e === t) continue; call(w, e, t, 1); w.status(e, 'vulnerable', 1.2); if (dist(e.x, e.z, t.x, t.z) < 2.2) { fx(w, t, 'crowd_grab', 'physical', 1.6); crush(w, t, 0.18, 'physical', 0.05); } }
  },
});

/** Drei Türen quietschen: Die geölten Türen schlagen im Luftzug auf. */
show('cellar_hinges', {
  room: third, text: 'Die geölten Türen schwingen jetzt ganz leicht. Ein Luftzug, und sie schlagen auf! Lockt die Nachbarn davor.',
  begin(w, r, m) { m.doors = [0, 1, 2].map((k) => { const p = w.freeSpot(...xz(around(r, 0.2 + (k * TAU) / 3, r.r * 0.7)), 1); return thing(w, p, 'cellar_door', {}, angleTo(p.x, p.z, r.x, r.z)); }).map((i) => ({ x: i.x, z: i.z, rot: i.rot })); },
  tick(w, r, dt, m) { if (!every(m, 'slam', dt, 2.6, 0.8)) return; const l = foes(w, r, r.r + 1), d = (m.doors as (At & { rot: number })[]).map((o) => ({ o, n: l.filter((e) => dist(e.x, e.z, o.x, o.z) < 5.4) })).sort((a, b) => b.n.length - a.n.length)[0]!; fx(w, d.o, 'door_slam', 'physical', 5); shake(w, d.o, 0.4); for (const e of d.n) { crush(w, e, 0.24, 'physical', 0.05); w.push(e, d.o.rot, 6); w.status(e, 'stun', big(e) ? 0.8 : 2); } if (!d.n.length) for (const e of l) call(w, e, d.o, 1.8); },
});

/** Der Balkendieb: Er reißt den letzten Stützbalken heraus. */
addMoment('cellar_beams', { tick(w, dt, m) {
  if (m.n === undefined) { const a = cornered(w, 0.35); if (!a) return; m.n = 0; m.id = a.id; a.action = null; w.status(a, 'root', 2.6); say(w, 'Er reißt sogar den letzten Stützbalken heraus! Lauft weg von ihm, gleich kommt die Decke herunter.'); shake(w, a, 0.6); fx(w, a, 'wall_crumble', 'physical', 4); return; }
  const a = w.actor(m.id); if (!a || a.dead || m.n > 6) return; if (m.n < 2) a.action = null; if (!every(m, 'rock', dt, 0.45, 0.9)) return; const p = m.n ? around(a, m.n * 1.3, 2.6) : a; strike(w, { x: p.x, z: p.z }, { look: 'rockfall', element: 'physical', r: 2.2, arm: 0.9, hurt: 0.1, foes: 0.08 }); if (m.n++ === 2) { w.status(a, 'stun', 4); w.status(a, 'vulnerable', 8); shake(w, a, 0.9); }
} });

/** Wo keine Kerze brennt: Wo ein Riss zugeht, brennen die Kerzen wieder, und in ihrem Schein heilen Wunden. */
addMoment('cellar_dark', {
  mark(w, n, m) {
    const r = markRooms(w)[n]!, at = up(w)[0] ?? r, c = w.freeSpot((at.x + r.x) / 2, (at.z + r.z) / 2, 1); for (let k = 0; k < 6; k++) { const p = around(c, (k * TAU) / 6, 3.6); thing(w, w.freeSpot(p.x, p.z, 0.4), 'candles', { lit: true }); }
    (m.rings ??= []).push(w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: c.x, z: c.z, shape: { k: 'circle', r: 4.6 }, life: 60, tags: ['mark', 'light'] }).id); fx(w, c, 'bowl_lit', 'fire', 4); if (!n || !m.told) { m.told = true; say(w, 'Die Kerzen gehen von selbst wieder an! Bleibt kurz in ihrem Schein, dort schließen sich eure Wunden.', 'good'); }
  },
  always(w, dt, m) { if (!m.rings?.length || !every(m, 'heal', dt, 0.5)) return; for (const id of m.rings as number[]) { const z = zoneOf(w, id); if (z) for (const h of w.heroes) if (w.isAlive(h) && dist(h.x, h.z, z.x, z.z) < 4.6 && h.hp < h.stats.maxHp) w.heal(null, h, h.stats.maxHp * 0.02); } },
});

/** Besuch für Familie Lindner: Sie streiten so laut, dass sich die Blinden die Ohren zuhalten. */
const QUARREL = ['„Du hast damals die Tür zugemacht!“ – „Nein, das warst du!“', '„Ich habe gleich gesagt, wir nehmen den Schirm mit!“', '„Wer hat den Herd angelassen?“ – „Vor hundert Jahren?“', '„Großvater, der Hut sitzt immer noch falsch herum!“'];
addMoment('cellar_family', { always(w, dt, m) {
  const q = questOf(w), b = w.mem.bell as { id: number } | undefined, a = b && w.actor(b.id); if (q.complete || q.done < q.need || !a || a.dead || (m.wait = (m.wait ?? 0) - dt) > 0) return; const l = foes(w, a, 10).filter((e) => e.mem.alert); if (!l.length) return;
  m.wait = 5; m.n = (m.n ?? -1) + 1; if (!m.n) say(w, 'Die Lindners streiten, und zwar so laut, dass sich die Angreifer die Ohren zuhalten!'); w.emit({ type: 'bark', actorId: a.id, text: QUARREL[m.n % QUARREL.length]!, voice: 'woodcutter', tone: 'angry' }); fx(w, a, 'shriek', 'spirit', 9); for (const e of l) { crush(w, e, 0.22, 'spirit', 0.05); w.status(e, 'stun', big(e) ? 1 : 2.8); w.status(e, 'vulnerable', 3.4); }
} });

/** Fledermäuse in den Glocken: Zwei Glocken zugleich, und der ganze Schwarm fällt über die Verlorenen her. */
function flock(w: World, at: At, r: number) { const l = foes(w, at, r); fx(w, at, 'shriek', 'spirit', r); shake(w, at, 0.6); banish(w, l.filter((e) => !big(e) && e.defId !== 'beat_core').slice(0, 3 + w.players.length).map((e) => e.id), 'shadow'); for (const e of l) if (!e.dead) { crush(w, e, 0.2, 'shadow', 0.05); w.status(e, 'stun', 1.6); } }
addMoment('cellar_bats', {
  mark(w, n) { if (n === 0) say(w, 'Die Fledermäuse hängen jetzt unter der Decke. Läuten zwei Glocken zugleich, kommen sie alle herunter!', 'info'); },
  always(w, dt, m) {
    const q = questOf(w), lead = up(w)[0]; if (!lead || !q.done || q.complete) return;
    if (w.mem.chase !== undefined && every(m, 'chase', dt, 6, 3)) { if (!m.help) { m.help = true; say(w, 'Der ganze Schwarm ist wach und fällt über eure Verfolger her. Lauft!'); } flock(w, lead, 13); return; }
    const on = chimes(w).filter((i) => i.state === 1 && dist(i.x, i.z, lead.x, lead.z) < 24).length; if (on < 2) { m.both = false; return; } if (m.both) return; m.both = true; if (!m.peal) { m.peal = true; say(w, 'Zwei Glocken zugleich! Der ganze Schwarm stürzt sich auf die Verlorenen.'); } flock(w, lead, 16);
  },
});

/** Urgroßvaters Schlösser: Überall im Boden schnappt es zu. */
addMoment('cellar_locks', { always(w, dt, m) {
  const q = questOf(w); if (q.complete || q.done < q.need || !every(m, 'snap', dt, 1.6, 0.6)) return; const lead = up(w)[0], l = lead ? foes(w, lead, 15).filter((e) => e.mem.alert && !w.has(e, 'root')) : []; if (!l.length) return;
  if (!m.told) { m.told = true; say(w, 'Urgroßvaters letzte Überraschung: Im Boden sind noch mehr Schlösser, und sie schnappen nach den Angreifern!'); }
  for (const e of l.slice(0, 2 + w.players.length)) w.spawnZone({ look: 'lock_snap', element: 'physical', team: 'heroes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: 1.7 }, arm: 0.5, life: 0.4, tags: ['beat'], mem: { onArm: (_w: World, z: At) => { for (const o of w.query(z.x, z.z, 1.9, (v) => v.team === 'foes' && w.isAlive(v))) { crush(w, o, 0.3, 'physical', 0.05); w.status(o, 'root', 3); w.status(o, 'vulnerable', 3); } } } });
} });

// ------------------------------------------------------------ Rückwege
/** Moos unter den Sohlen: Der Frosch im Sack quakt, und alle Frösche der Wiese kommen. */
show('cellar_moss', {
  room: endRoom, text: 'Quak! Der Frosch im Sack hat seine Familie gerufen. Überall springen Frösche, und die Angreifer stolpern darüber.',
  begin(w, r, m) { m.frogs = Array.from({ length: 9 }, (_, k) => { const p = w.freeSpot(...xz(around(r, k * 0.7, r.r * (0.35 + 0.12 * (k % 5)))), 0.4), i = thing(w, p, 'i_frog', { scale: 0.9 + (k % 3) * 0.25, high: 0 }, k * 1.3); return { id: i.id, t: k * 0.13, x: p.x, z: p.z, tx: p.x, tz: p.z }; }); },
  tick(w, r, dt, m) {
    const l = foes(w, r, r.r + 1).filter((e) => e.mem.alert); for (const f of m.frogs as { id: number; t: number; x: number; z: number; tx: number; tz: number }[]) {
      f.t += dt; const i = w.state.interactables.find((o) => o.id === f.id); if (!i) continue; const k = Math.min(1, f.t / 0.55); i.x = f.x + (f.tx - f.x) * k; i.z = f.z + (f.tz - f.z) * k; i.data.high = Math.round(exact.sin(k * Math.PI) * 11) / 10; if (f.t < 1.25) continue;
      f.x = f.tx; f.z = f.tz; f.t = 0; const e = l[w.rng.int(0, Math.max(0, l.length - 1))], to = e && w.rng.chance(0.75) ? e : around(r, w.rng.range(0, TAU), r.r * w.rng.range(0.2, 0.7)); const d = Math.max(0.1, dist(f.x, f.z, to.x, to.z)), s = Math.min(1, 4.5 / d); f.tx = f.x + (to.x - f.x) * s; f.tz = f.z + (to.z - f.z) * s; i.rot = angleTo(f.x, f.z, f.tx, f.tz); if (e && d < 5 && !w.has(e, 'stun')) { crush(w, e, 0.07, 'physical', 0.02); w.push(e, i.rot, 2); w.status(e, 'stun', big(e) ? 0.6 : 1.4); }
    }
  },
});

/** Frische Luft: Aus der Luke greifen die Leute nach den Stiefeln der Angreifer. */
show('cellar_hatches', {
  room: third, text: 'Aus der offenen Luke greifen Hände! Die Leute von unten halten die Angreifer an den Stiefeln fest.',
  tick(w, r, dt, m) { if (!every(m, 'grab', dt, 2.2, 0.4)) return; const i = markThing(w, 2) ?? r; for (const e of foes(w, i, 9).filter((o) => o.mem.alert).slice(0, 2 + w.players.length)) { fx(w, e, 'crowd_grab', 'physical', 1.6); crush(w, e, 0.12, 'physical', 0.03); w.status(e, 'root', big(e) ? 1.2 : 3); w.status(e, 'vulnerable', 3); } },
});
