/** Höhepunkte im Nebelmeer, eine Zeile je Auftrag steht in docs/MISSIONEN.md. Die Fahrt zu Runa und ihr letztes Gespräch stehen in mistsea_end, die Gefahren auf dem Wasser in mistsea_boat. */
import { exact } from '../../../core/exact';
import type { Actor, Interactable } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import { endRoom, markThing, questOf } from '../../../sim/world/quests';
import { addMoment } from '../../../sim/world/quests/moments';
import type { World } from '../../../sim/World';
import { UP, cast, stand, stroll, type Walker } from './cast';
import { around as ahead, big, clear, cornered, drop, every, foes, fx, glow, hold, inGlow, knockOver, prop, say, shake, show, thing, third, up, walk, wash, zone, type At, type Room } from './mistsea_kit';
import './mistsea_end';

const around = (c: At, r: number, a: number): At => ({ x: c.x + exact.sin(a) * r, z: c.z + exact.cos(a) * r });
/** Freier Platz dort */ const spot = (w: World, c: At, r: number, a: number, wide = 0.6): At => { const p = around(c, r, a); return w.freeSpot(p.x, p.z, wide); };
const awake = (w: World, r: Room) => foes(w, r, r.r + 3).filter((e) => e.mem.alert);

// ------------------------------------------------------------ Geschichte
/** Das Dorf kommt mit Laternen auf den Steg. Mit jeder weicht der Nebel ein Stück, und in ihrem Schein sind die Ertrunkenen verwundbar. */
const VILLAGERS = 6;
show('sea_pilot', {
  room: endRoom, text: 'Nebel zieht über den Steg! Aber das Dorf kommt mit Laternen heraus. Kämpft in ihrem Licht!',
  begin(w, r, m) { m.fog = w.spawnZone({ look: 'deck_fog', element: 'shadow', team: 'foes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: r.r + 1 }, life: 1e6, tags: ['mark'] }).id; m.folk = []; m.lamps = []; },
  tick(w, r, dt, m) {
    const n = (m.folk as Walker[]).length; if (n < VILLAGERS && every(m, 'come', dt, 5, 0.6)) {
      const a = n * 2.4 + 0.4, at = spot(w, r, r.r * 0.74, a, 0.6), from = spot(w, r, r.r * 0.95, a, 0.6), p = cast(w, 'woodcutter', from, at); thing(w, p.id)!.data.n = n; m.folk.push(Object.assign(p, at)); m.lamps.push(glow(w, at, 3.7)); fx(w, at, 'bowl_lit', 'fire', 3);
      for (const e of foes(w, at, 4.2)) knockOver(w, e, 0.12, 'fire', undefined, 0, 1.6); const z = zone(w, m.fog); if (z) z.shape = { k: 'circle', r: (r.r + 1) * (1 - (n + 1) / (VILLAGERS + 1)) }; if (n + 1 === VILLAGERS) { drop(w, m.fog); say(w, 'Das ganze Dorf steht im Licht, und der Nebel ist weg!'); }
    }
    for (const p of m.folk as Walker[]) stroll(w, p, r, dt); if (every(m, 'shine', dt, 0.4)) inGlow(w, m.lamps);
  },
  end: (w, _r, m) => drop(w, m.fog),
});

/** Zwei kleine Lichter kommen übers Wasser. Sönke hört auf zu kämpfen, denn das sind seine Söhne; am Ende holen sie ihn ab. */
addMoment('sea_net', { always(w, dt, m) {
  const r = third(w); if (m.gone) return; const a = m.id ? w.actor(m.id) : cornered(w, 'net_master', 0.24, r);
  if (!m.id) { if (!a) return; m.id = a.id; m.sons = []; m.hold = 6; m.turn = 0; m.r = 15; say(w, 'Zwei kleine Lichter kommen übers Wasser. Sönke lässt das Netz sinken: „Jungs? Seid ihr das?“', 'epic'); fx(w, a, 'net_catch', 'physical', 2); for (let k = 0; k < 2; k++) m.sons.push(w.spawnZone({ look: 'lure', element: 'fire', team: 'heroes', ownerId: 0, ...around(a, 15, UP + k * 0.5), shape: { k: 'circle', r: 1.1 }, life: 1e5, tags: ['mark'] }).id); }
  const sons = m.sons as number[], at: At = a && !a.dead ? (m.at = { x: a.x, z: a.z }) : (m.at as At) ?? r, home = !a || a.dead; m.turn += dt * (home ? 0.9 : 0.35); m.r += ((home ? 1.5 : m.hold > 0 ? 3 : 7.5) - m.r) * Math.min(1, dt * 0.9); sons.forEach((id, k) => { const z = zone(w, id); if (z) Object.assign(z, around(at, m.r, UP + m.turn + k * (home ? TAU / 2 : 0.6))); });
  if (!home) { if (!(m.hold > 0)) return; m.hold -= dt; hold(w, a!); a!.facing = UP; if (m.hold <= 0) { say(w, 'Die Nacht hebt ihm das Netz wieder in die Hände. „Wartet auf mich“, ruft er. „Ich komme gleich!“', 'bad'); fx(w, a!, 'eclipse_burst', 'shadow', 3); } return; }
  m.bye = (m.bye ?? 0) + dt; if (m.bye > 1 && !m.told) { m.told = true; say(w, 'Die zwei Lichter nehmen Sönke in die Mitte. Seine Söhne haben ihn abgeholt.', 'epic'); fx(w, at, 'soul_release', 'spirit', 3); } if (m.bye > 6) { m.gone = true; for (const id of sons) { const z = zone(w, id); if (z) fx(w, z, 'soul_release', 'fire', 1.6); } drop(w, ...sons); }
} });

/** Die Schiffe, die hier aufgelaufen sind, kommen frei: Als Lichter fahren sie quer durch die Verfolger davon. */
show('sea_bells', {
  room: ahead, flight: true, hush: 1.6, text: 'Es ist still, und die alten Schiffe kommen vom Riff frei! Als Lichter fahren sie mitten durch die Verfolger.',
  tick(w, r, dt, m) {
    const fleet = (m.fleet ??= []) as { id: number; lamp: number; s: number; dir: number; x: number; z: number; hit: number[] }[]; m.n ??= 0;
    // quer über die Straße, dicht hinter den Helden
    if (m.n < 9 && every(m, 'ship', dt, 1.7, 0.1)) { const h = up(w)[0], back = h ? h.facing + Math.PI : 0, dir = back + TAU / 4 + (m.n % 2 ? TAU / 2 : 0), at = around(r, 5 + (m.n % 3) * 2, back); m.n++; fleet.push({ id: prop(w, 'boat', at, dir, 2), lamp: glow(w, at, 2.8), s: -16, dir, x: at.x, z: at.z, hit: [] }); if (m.n === 1) fx(w, r, 'ebb_horn', 'spirit', 3); }
    for (const b of [...fleet]) { b.s += dt * 11; const i = thing(w, b.id), z = zone(w, b.lamp), p = around(b, b.s, b.dir); if (i) Object.assign(i, p); if (z) Object.assign(z, p); for (const e of foes(w, p, 3)) if (!b.hit.includes(e.id)) { b.hit.push(e.id); knockOver(w, e, 0.3, 'spirit', b.dir + (b.hit.length % 2 ? 0.6 : -0.6), 5.5, 2); fx(w, e, 'soul_release', 'spirit', 1.4); } if (b.s > 18) { clear(w, b.id); drop(w, b.lamp); fleet.splice(fleet.indexOf(b), 1); } }
  },
  end(w, _r, m) { for (const b of m.fleet ?? []) { clear(w, b.id); drop(w, b.lamp); } },
});

/** Harm holt aus und liest am Bug den Namen seines ersten Schiffs. Er kann nicht zuschlagen. */
addMoment('sea_keel', { always(w, dt, m) {
  const r = endRoom(w), a = m.id ? w.actor(m.id) : cornered(w, 'wreck_bosun', 0.4, r), boat = w.mem.salvage?.cart as Interactable | undefined; if (!a || a.dead || !boat) return;
  if (!m.id) { m.id = a.id; m.hold = 6.5; fx(w, boat, 'light_burn', 'fire', 3); say(w, 'Harm hebt die Axt und liest auf einem Balken „Seeschwalbe“. Er lässt sie wieder sinken: „Auf der war ich Schiffsjunge …“', 'epic'); }
  if (!(m.hold > 0)) return; m.hold -= dt; hold(w, a); walk(w, a, boat, 3.4, 5.5, dt); if (every(m, 'glint', dt, 1.4, 0.6)) fx(w, boat, 'light_burn', 'fire', 2); if (m.hold <= 0) say(w, 'Runas Befehl zieht ihm die Axt wieder hoch. „Schnell“, brummt Harm, „bevor ich sie doch noch zerlege!“', 'bad');
} });

/** Mit jeder zweiten Welle kommen Inselleute den Berg herauf. Sie stellen sich mit Laternen um das Feuer, und der helle Kreis wächst. */
addMoment('sea_beacon', { always(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, c = markThing(w, 2); if (!h?.lit || !c || h.wave < 2) return; const folk = (m.folk ??= []) as Walker[]; for (const p of folk) stroll(w, p, { x: c.x * 2 - p.x, z: c.z * 2 - p.z }, dt); if (questOf(w).complete) return;
  const want = Math.min(3, Math.floor(h.wave / 2)); m.n ??= 0; if (want > m.n && every(m, 'land', dt, 60, 2.6)) {
    const n = (m.n as number)++; m.land = 2.6; say(w, ['Unten legt ein Boot an! Zwei Inselleute laufen mit Laternen herauf und stellen sich zu euch.', 'Noch ein Boot! Der helle Kreis um das Feuer wächst. Darin seid ihr geschützt.', 'Jetzt kommen sie von allen Inseln! In ihrem Licht können euch die Ertrunkenen kaum etwas tun.'][n]!, 'epic');
    for (let k = 0; k < 2; k++) { const a = (n * 2 + k) * (TAU / 6) + 0.3, at = spot(w, c, 3.4, a, 0.6), p = cast(w, 'woodcutter', spot(w, c, 13, a, 0.6), at); thing(w, p.id)!.data.n = n * 2 + k; folk.push(Object.assign(p, at)); }
    drop(w, m.lamp); m.lamp = glow(w, c, 4 + n * 1.8); fx(w, c, 'signal_lit', 'fire', 5 + n * 2);
  }
  if (m.lamp && every(m, 'shine', dt, 0.4)) { inGlow(w, [m.lamp]); const z = zone(w, m.lamp); if (z?.shape.k === 'circle') for (const h of up(w)) if (dist(h.x, h.z, z.x, z.z) < z.shape.r) { w.heal(h, h, h.stats.maxHp * 0.006); w.status(h, 'fortify', 0.6); } } // im Kreis der Laternen erholt man sich und steckt mehr ein
} });

// ------------------------------------------------------------ Freie Aufträge
/** Der jüngste Neffe hat im Käfig eine Panzerkrabbe gezähmt. Sie heißt Gerda und kämpft mit. */
show('sea_nephews', {
  room: endRoom, text: 'Der jüngste Neffe macht seine Jacke auf, und eine Panzerkrabbe springt heraus: „Gerda! Kneif sie!“',
  begin(w, _r, m) { const lead = up(w)[0] ?? w.players[0]!, p = w.freeSpot(lead.x + 1.4, lead.z + 1, 0.5, lead), g = w.spawnSummon('beat_friend', lead, p.x, p.z); g.name = 'Gerda'; g.npc = 'shell_crab'; g.stats.maxHp = g.hp = Math.round(lead.stats.maxHp * 3); m.id = g.id; fx(w, g, 'shell_clang', 'physical', 2); },
  tick(w, r, dt, m) { const g = w.actor(m.id); if (!g || g.dead || !every(m, 'pinch', dt, 3.2, 1.5)) return; const e = awake(w, r).sort((a, b) => dist(a.x, a.z, g.x, g.z) - dist(b.x, b.z, g.x, g.z))[0]; if (!e || dist(e.x, e.z, g.x, g.z) > 9) return; const p = w.freeSpot(e.x + 1, e.z + 0.6, 0.5, e); fx(w, g, 'mud_stuck', 'physical', 1.2); g.x = g.px = p.x; g.z = g.pz = p.z; fx(w, e, 'shell_clang', 'physical', 2); knockOver(w, e, 0.24, 'physical', angleTo(g.x, g.z, e.x, e.z), 2, 2); },
});

/** Hundert Jahre Flaschenpost kommen mit einer einzigen Welle an. */
show('sea_bottles', {
  room: third, text: 'Eine große Welle! Sie bringt hundert Jahre Flaschenpost auf einmal, und die Ertrunkenen rutschen darauf aus.',
  tick(w, r, dt, m) {
    m.n ??= 0; if (m.n < 3 && every(m, 'wave', dt, 6.5, 0.4)) { const k = m.n++; m.dir ??= UP + Math.PI * 0.5; wash(w, r, m.dir + (k - 1) * 0.5, 0.24); shake(w, r, 0.7); m.lay = 1.6; }
    if (m.lay > 0 && (m.lay -= dt) <= 0) for (let k = 0; k < 7; k++) { const at = w.freeSpot(r.x + w.rng.range(-0.75, 0.75) * r.r, r.z + w.rng.range(-0.75, 0.75) * r.r, 0.4); prop(w, 'urn', at, w.rng.range(0, TAU), 0.55); fx(w, at, 'washed', 'ice', 1); }
    if (m.n > 1 && every(m, 'slip', dt, 1.1)) { const e = awake(w, r).find((o) => !big(o) && !(o.mem.slipT > w.state.time)); if (e) { e.mem.slipT = w.state.time + 5; fx(w, e, 'glass_clink', 'ice', 1); knockOver(w, e, 0.08, 'physical', e.facing, 3, 1); } }
  },
});

/** Onno reicht es. Er holt die Bratpfanne heraus. */
show('sea_dill', {
  room: ahead, homeward: true, hush: 3, text: 'Onno reicht es. Er holt die Bratpfanne heraus: „In meiner Küche wird nicht gehauen! Außer von mir!“',
  tick(w, r, dt, m) { const o = w.actor(w.mem.escort?.id ?? 0); if (!o || o.dead || !every(m, 'pan', dt, 2.6, 0.5)) return; const l = awake(w, r).sort((a, b) => dist(a.x, a.z, o.x, o.z) - dist(b.x, b.z, o.x, o.z)), e = l[0]; if (!e || dist(e.x, e.z, o.x, o.z) > 5) return; const d = angleTo(o.x, o.z, e.x, e.z); o.facing = d; fx(w, e, 'bell_ring', 'physical', 3); shake(w, e, 0.35); for (const x of l) if (dist(x.x, x.z, e.x, e.z) < 2) knockOver(w, x, 0.3, 'physical', d, 5.5, 2.2); },
});

/** Zwickers Panzer bricht, und er versucht, in ein altes Ruderboot umzuziehen. */
addMoment('sea_crab', { always(w, dt, m) {
  const r = third(w), a = m.id ? w.actor(m.id) : cornered(w, 'old_pincer', 0.22, r); if (!a || a.dead) return;
  if (!m.id) { m.id = a.id; const p = w.freeSpot(r.x + (a.x - r.x) * 0.4, r.z + (a.z - r.z) * 0.4, 1.4); m.at = p; m.boat = prop(w, 'boat', p, 0.8, 1.25); m.left = 8; fx(w, a, 'hull_break', 'physical', 3); say(w, 'Sein Panzer bricht! Er rennt zu einem alten Ruderboot und will darin einziehen.', 'epic'); }
  if (!(m.left > 0)) return; m.left -= dt; const d = dist(a.x, a.z, m.at.x, m.at.z), b = thing(w, m.boat); a.action = null; w.status(a, 'silence', 0.2); w.status(a, 'vulnerable', 0.3);
  if (d > 1.2 && !m.in && !m.stuck) m.stuck = walk(w, a, m.at, 1.1, 6.5, dt); else { if (!m.in) { m.in = true; say(w, 'Es passt nicht. Er schiebt trotzdem weiter.', 'info'); } w.status(a, 'root', 0.2); if (b) { b.x = a.x; b.z = a.z; b.rot = 0.8 + exact.sin(m.left * 9) * 0.35; b.data.high = 0.5; } if (every(m, 'push', dt, 1.3, 0.3)) fx(w, a, 'shell_clang', 'physical', 1.6); }
  if (m.left <= 0) { clear(w, m.boat); fx(w, a, 'hull_break', 'physical', 3); say(w, 'Das Boot ist kaputt, und Zwicker ist beleidigt!', 'bad'); }
} });

/** Die Hühner brechen aus und flattern den Ertrunkenen ins Gesicht. */
show('sea_families', {
  room: endRoom, text: 'Die Kiste ist offen, und die Hühner sind los! Sie flattern den Ertrunkenen mitten ins Gesicht.',
  begin(w, r, m) { const lead = up(w)[0] ?? r; m.hens = Array.from({ length: 6 }, (_, k) => { const at = spot(w, lead, 2.5, k * 1.05, 0.3); fx(w, at, 'gull_cry', 'physical', 1); return { id: prop(w, 'hen', at, k, 1, { v: k % 3 }), foe: 0, t: k * 0.5 }; }); },
  tick(w, r, dt, m) {
    const l = awake(w, r), hens = m.hens as { id: number; foe: number; t: number }[]; hens.forEach((h, k) => {
      const i = thing(w, h.id); if (!i) return; h.t += dt; let e = w.actor(h.foe); if (!e || e.dead || h.t > 4) { h.t = 0; const free = l.filter((o) => !hens.some((q) => q !== h && q.foe === o.id)); e = (free.length ? free : l).sort((a, b) => dist(a.x, a.z, i.x, i.z) - dist(b.x, b.z, i.x, i.z))[0] ?? null; h.foe = e?.id ?? 0; }
      const to = e ?? around(r, r.r * 0.5, w.state.time * 0.5 + k), d = dist(i.x, i.z, to.x, to.z); i.rot = angleTo(i.x, i.z, to.x, to.z) + exact.sin(h.t * 11) * 0.4; if (d > 0.9) { const v = Math.min(d, 6.4 * dt); i.x += exact.sin(i.rot) * v; i.z += exact.cos(i.rot) * v; i.data.high = 0.12 + Math.abs(exact.sin(h.t * 9)) * 0.35; return; }
      i.data.high = e ? 0.9 + exact.sin(h.t * 14) * 0.25 : 0; if (e && !(e.mem.henT > w.state.time)) { e.mem.henT = w.state.time + 2.6; fx(w, e, 'gull_cry', 'physical', 1); knockOver(w, e, 0.05, 'physical', undefined, 0, 1.6); }
    });
  },
  end(w, _r, m) { for (const h of m.hens as { id: number }[]) { const i = thing(w, h.id); if (i) i.data.high = 0; } say(w, 'Alle Hühner sind noch da. Eins sitzt auf dem Schrank und will nicht mehr herunter.', 'info'); },
});

/** Aus den falschen Laternen fliegen tausend Glühwürmchen frei und setzen sich auf die Verfolger. */
show('sea_lures', {
  room: ahead, flight: true, hush: 1.6, text: 'Tausend Glühwürmchen fliegen aus den falschen Laternen frei! Sie leuchten euch den Weg und setzen sich den Verfolgern auf die Nase.',
  begin(w, r, m) { fx(w, r, 'dawn_burst', 'fire', 8); m.lamp = glow(w, r, 2.4); },
  tick(w, r, dt, m) { const z = zone(w, m.lamp); if (z) { z.x = r.x; z.z = r.z; } if (every(m, 'swarm', dt, 1.1, 0.1)) { fx(w, r, 'fireflies', 'fire', 5); const e = awake(w, r)[0]; if (e) fx(w, e, 'fireflies', 'fire', 1.4); } if (every(m, 'sit', dt, 0.9, 0.5)) for (const e of awake(w, r)) { fx(w, e, 'light_burn', 'fire', 1); w.status(e, 'vulnerable', 1.2); if (!big(e)) w.status(e, 'slow', 1.2); knockOver(w, e, 0.03, 'fire', undefined, 0, 0); } },
  end: (w, _r, m) => drop(w, m.lamp),
});

/** Der Bernstein lädt sich auf, und Funken springen zwischen den nassen Angreifern hin und her. */
show('sea_amber', {
  room: endRoom, text: 'Der Bernstein im Boot knistert immer lauter! Funken springen heraus und von einem nassen Ertrunkenen zum nächsten.',
  tick(w, r, dt, m) { const boat = w.mem.salvage?.cart as Interactable | undefined; if (!boat || !every(m, 'spark', dt, 2.8, 0.6)) return; let from: At = boat; const left = awake(w, r); for (let k = 0; k < 4 + w.players.length; k++) { const e = left.sort((a, b) => dist(a.x, a.z, from.x, from.z) - dist(b.x, b.z, from.x, from.z))[0]; if (!e || dist(e.x, e.z, from.x, from.z) > (k ? 7 : 14)) break; left.splice(0, 1); w.emit({ type: 'fx', fx: 'chain_lightning', x: from.x, z: from.z, x2: e.x, z2: e.z, r: 1, element: 'lightning' }); knockOver(w, e, 0.17, 'lightning', undefined, 0, 1); from = e; } },
});

/** Wo ein Riss zugeht, beginnt das Meer zu leuchten, und eine blaue Welle läuft durch das Riff. */
addMoment('sea_dark', {
  mark(w, n, m) { const i = markThing(w, n); if (!i) return; (m.rings ??= []).push({ x: i.x, z: i.z, r: 1, hit: [] }); fx(w, i, 'runa_flood', 'ice', 12); shake(w, i, 0.6); w.spawnZone({ look: 'safe_bubble', element: 'ice', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r: 5 }, life: 1e5, tags: ['mark'] }); if (n < 3 && !m.told) { m.told = true; say(w, 'Eine blaue Welle läuft durch das Riff und spült die Schattlinge fort!', 'epic'); } },
  always(w, dt, m) { for (const g of [...((m.rings ?? []) as { x: number; z: number; r: number; hit: number[] }[])]) { g.r += 11 * dt; for (const e of foes(w, g, g.r)) if (!g.hit.includes(e.id) && dist(e.x, e.z, g.x, g.z) > g.r - 3) { g.hit.push(e.id); fx(w, e, 'splash', 'ice', 1.2); knockOver(w, e, 0.45, 'ice', angleTo(g.x, g.z, e.x, e.z), 5, 1.6); } if (g.r > 32) m.rings.splice(m.rings.indexOf(g), 1); } },
});

/** Elskes drei Herzen beginnen zu schlagen: Jeder Schlag heilt die Helden und wirft die Ertrunkenen zurück. */
show('sea_hearts', {
  room: third, text: 'Elskes drei Herzen schlagen, eins nach dem anderen! Jeder Schlag heilt euch und wirft die Ertrunkenen zurück.',
  tick(w, r, dt, m) {
    if (!every(m, 'beat', dt, m.n % 3 ? 0.55 : 4.6, 0.3)) return; const k = (m.n = (m.n ?? 0) + 1), i = markThing(w, 2) ?? r; fx(w, i, 'home_bell', 'fire', 8 + (k % 3) * 2); shake(w, i, 0.3);
    for (const h of up(w)) if (dist(h.x, h.z, r.x, r.z) < r.r + 6) w.heal(h, h, h.stats.maxHp * 0.02); for (const e of awake(w, r)) knockOver(w, e, 0.045, 'fire', angleTo(i.x, i.z, e.x, e.z), k % 3 ? 1.6 : 4, k % 3 ? 0 : 1);
  },
});

// ------------------------------------------------------------ Rückwege
/** Der Wind fährt in den Blümchenstoff, und das neue Segel schiebt die Verlorenen von der Mauer. */
show('sea_sailmakers', {
  room: endRoom, text: 'Die Segelmacher ziehen das neue Segel auf, und der Wind fährt hinein! Alle Blümchen auf einmal schieben die Verlorenen davon.',
  begin(w, r, m) { m.at = stand(w, r, UP, r.r * 0.55, []); m.sail = prop(w, 'sail_tent', m.at, UP + Math.PI, 1.2); },
  tick(w, r, dt, m) { if (!every(m, 'gust', dt, 4.4, 0.5)) return; const dir = UP + Math.PI; w.emit({ type: 'fx', fx: 'snow_gust', x: r.x, z: r.z, r: r.r, element: 'physical', dir }); fx(w, m.at, 'cloth_flap', 'physical', 5); for (const e of awake(w, r)) knockOver(w, e, 0.13, 'physical', dir, 7, 1.2); },
});

/** Der gemalte Wal springt aus der Karte und schwimmt mitten durch die Verlorenen. */
show('sea_charts', {
  room: third, text: 'Die Karte in eurer Tasche wackelt. Der gemalte Wal springt heraus und schwimmt durch den Boden. Er lächelt!',
  tick(w, r, dt, m) {
    m.n ??= 0; if (m.n >= 21 || !every(m, 'swim', dt, m.n % 7 ? 0.42 : 4.5, 0.4)) return; const k = m.n % 7; if (!k) { const e: Actor | At = awake(w, r)[0] ?? r; m.dir = angleTo(e.x, e.z, r.x, r.z) + w.rng.range(-0.3, 0.3); if (dist(e.x, e.z, r.x, r.z) < 1) m.dir = w.rng.range(0, TAU); } m.n++;
    const s = (k / 6 - 0.5) * 2 * (r.r - 1), at = { x: r.x + exact.sin(m.dir) * s, z: r.z + exact.cos(m.dir) * s }; w.spawnZone({ look: 'sea_back', element: 'ice', team: 'heroes', ownerId: 0, ...at, rot: m.dir, shape: { k: 'circle', r: 3 }, arm: 0.35, life: 1, tags: ['mark'], mem: { onArm: (v: World, z: At) => { fx(v, z, 'sea_back', 'ice', 3); for (const e of foes(v, z, 3.4)) knockOver(v, e, 0.16, 'ice', angleTo(z.x, z.z, e.x, e.z), 4.5, 1.6); } } });
  },
});
