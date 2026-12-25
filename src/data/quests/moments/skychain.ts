/** Höhepunkte auf der Kette, eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { endRoom, markRooms, questOf } from '../../../sim/world/quests';
import { laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush } from '../beats/kit';

type At = { x: number; z: number }; type Room = At & { id: number; r: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.6) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const up = (w: World): Actor[] => w.heroes.filter((h) => w.isAlive(h) && !h.mem.absent);
const big = (a: Actor) => !!a.boss || !!a.midboss || a.elite.length > 0;
const swamped = (w: World, r: Room, n = 2) => foes(w, r, r.r + 2).filter((e) => e.mem.alert).length >= n;
/** Alle `gap` Sekunden einmal, zum ersten Mal nach `first` */
const every = (m: MomentMem, key: string, dt: number, gap: number, first = gap) => { m[key] = (m[key] ?? first) - dt; if (m[key] > 0) return false; m[key] += gap; return true; };
const lastWave = (w: World, r: Room) => { const f = fightIn(w, r.id); return !!f?.active && f.wave >= f.waves.length && swamped(w, r); };
/** Die Beute im letzten Raum, sobald sie nur noch so viel Leben hat */
const cornered = (w: World, share: number): Actor | null => { const a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null, r = markRooms(w)[2]!; return a && !a.dead && a.hp <= a.stats.maxHp * share && dist(a.x, a.z, r.x, r.z) < r.r + 2 ? a : null; };
/** Einmal, sobald nach dem letzten Ziel die letzte Welle kämpft */
const finale = (quest: string, room: (w: World) => Room, run: (w: World, r: Room, m: MomentMem) => void, tick?: (w: World, r: Room, dt: number, m: MomentMem) => void) => addMoment(quest, { tick(w, dt, m) {
  const r = room(w), q = questOf(w); if (m.ran) { tick?.(w, r, dt, m); return; } if (q.done < q.need || !lastWave(w, r)) return; m.ran = true; run(w, r, m);
} });
const third = (w: World) => markRooms(w)[2]!;

// ---------------------------------------------------------------- Geschichte
/** Ein neues Glied schießt aus der Tiefe herauf und rastet ein: zweimal, jedes Mal quer über den Platz. */
finale('chain_tracks', third, (w, r, m) => { say(w, 'Unter euch rasselt es: Ein neues Glied schießt aus der Tiefe herauf!'); m.n = 0; m.left = 1.6; w.emit({ type: 'fx', fx: 'chain_rattle', x: r.x, z: r.z, r: r.r, element: 'physical', dir: 0 }); }, (w, r, dt, m) => {
  if (m.n >= 3 || (m.left -= dt) > 0) return; m.left = 2.6; const k = m.n++, a = k * 2.1; fx(w, r, 'link_break', 'physical', r.r); shake(w, r, 0.9);
  for (const e of foes(w, r, r.r + 2)) { crush(w, e, 0.22, 'physical', 0.05); w.push(e, a, 5); w.status(e, 'stun', big(e) ? 0.8 : 2); } if (k === 2) say(w, 'Das Glied ist eingerastet. So wächst die Kette also!', 'info');
});

/** Frauke hat aufgehört zu hämmern, und die Sonne geht auf. Ihr Licht läuft hinter den Helden die Kette hinauf. */
addMoment('chain_frauke', { always(w, dt, m) {
  const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need || w.mem.chase === undefined || q.complete) return;
  if (m.s === undefined) { m.s = l.stops[3] ?? 0; const r = third(w); fx(w, r, 'dawn_burst', 'fire', 12); shake(w, r, 0.4); say(w, 'Hinter euch geht die Sonne auf. Sie fällt nicht herunter! Ihr Licht hält die Verfolger auf.'); }
  if (!every(m, 'ray', dt, 1.2, 1)) return; const lead = up(w)[0]; if (!lead) return; const at = nearestOn(l, lead, 0, l.length);
  for (const e of foes(w, lead, 18)) if (nearestOn(l, e, 0, l.length) < at - 2) { fx(w, e, 'light_burn', 'fire', 1.6); crush(w, e, 0.4, 'fire', 0.05); w.status(e, 'slow', 2); }
} });

/** Der Wind nimmt ihm den Zettel weg. Ohne ihn weiß er nicht mehr, was er rufen soll, und rennt hinterher. */
addMoment('chain_foreman', { tick(w, dt, m) {
  if (m.until === undefined) { const a = cornered(w, 0.35); if (!a) return; m.until = w.state.time + 6; m.id = a.id; a.action = null; const r = third(w); say(w, 'Der Wind reißt ihm den Zettel aus der Hand! Er rennt hinterher und passt nicht mehr auf.'); fx(w, a, 'snow_gust', 'arcane', 6); w.status(a, 'vulnerable', 6.5); m.a = angleTo(r.x, r.z, a.x, a.z);
    m.paper = w.addInteractable({ kind: 'beat', x: a.x, z: a.z, rot: 0, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'book_pile', scale: 0.5, high: 1.4 } }).id; return; }
  const a = w.actor(m.id), i = w.state.interactables.find((o) => o.id === m.paper); if (!i) return; const r = third(w);
  if (w.state.time > m.until || !a || a.dead) { w.state.interactables = w.state.interactables.filter((o) => o !== i); if (a && !a.dead) say(w, 'Er hat den Zettel wieder. Aber jetzt fehlt eine Ecke.', 'info'); return; }
  m.a += dt * 0.9; i.x = r.x + exact.sin(m.a) * r.r * 0.55; i.z = r.z + exact.cos(m.a) * r.r * 0.55; i.rot += dt * 3; a.action = null; const d = dist(a.x, a.z, i.x, i.z); if (d > 1) w.push(a, angleTo(a.x, a.z, i.x, i.z), 4.2 * dt); w.status(a, 'silence', 0.3);
} });

/** Frauke steht oben an der Winde und zieht die Kette an, diesmal für die Helden. */
finale('chain_letters', endRoom, (w, r, m) => { say(w, 'Oben an der Winde steht Frauke! „Haltet euch fest“, ruft sie, „jetzt ziehe ich für euch!“'); m.t0 = w.state.time; m.n = 0; w.emit({ type: 'fx', fx: 'chain_rattle', x: r.x, z: r.z, r: r.r, element: 'physical', dir: 0 }); }, (w, r, dt, m) => {
  if (m.n >= 2 || !every(m, 'tug', dt, 5, 2.4)) return; const dir = m.n++ * Math.PI; w.emit({ type: 'fx', fx: 'chain_yank', x: r.x, z: r.z, r: r.r, element: 'physical', dir }); shake(w, r, 0.8);
  for (const e of foes(w, r, r.r + 4)) { w.push(e, dir, 7); crush(w, e, 0.34, 'physical', 0.06); w.status(e, 'stun', big(e) ? 1 : 2.4); }
});

/** Brannoc klopft den Takt der Familie auf das Eisen, und von oben antwortet ein zweiter Hammer. */
addMoment('chain_home', { always(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need || q.complete) return; const near = w.state.actors.some((a) => a.team === 'heroes' && !a.dead && dist(a.x, a.z, r.x, r.z) < r.r + 14); if (!near || !foes(w, r, r.r + 22).length) return;
  if (m.n === undefined) { m.n = 0; say(w, 'Brannoc klopft den Takt der Familie auf das Eisen. Von ganz oben antwortet ein zweiter Hammer!'); }
  if (m.n >= 8 || !every(m, 'knock', dt, 1.5, 0.6)) return; const own = m.n++ % 2 === 0, by = own ? up(w)[0] ?? r : r; fx(w, by, 'anvil_strike', 'fire', own ? 6 : 10); shake(w, by, own ? 0.4 : 0.7);
  for (const e of foes(w, by, own ? 9 : r.r + 8)) { crush(w, e, own ? 0.12 : 0.2, 'physical', 0.04); w.push(e, angleTo(by.x, by.z, e.x, e.z), 2.5); if (!own) w.status(e, 'stun', big(e) ? 0.6 : 1.4); }
} });

/** Frauke und Brannoc sind da: Das Zeichen der Familie hängt am Amboss, und Arnulfs Hammer bleibt in der Luft stehen. */
addMoment('chain_nail', { tick(w, dt, m) {
  const a = w.actor(w.state.run.bossId ?? 0); if (!a || a.dead || !a.boss) return;
  if (m.n === undefined && a.hp <= a.stats.maxHp * 0.3 && !a.boss.transition) { m.n = 0; a.action = null; w.status(a, 'vulnerable', 7); w.status(a, 'stun', 1); m.hold = 5; const c = w.map.arena ?? a; fx(w, c, 'dawn_burst', 'fire', 8); shake(w, c, 0.5); say(w, 'Brannoc hängt das Zeichen der Familie an den Amboss. Arnulf hält inne: „Hammer und Sonne …“'); return; }
  if (m.n === undefined || !(m.hold > 0)) return; m.hold -= dt; a.action = null; w.status(a, 'root', 0.2); w.status(a, 'silence', 0.2); if (every(m, 'glow', dt, 1, 0.5)) fx(w, a, 'light_burn', 'fire', 2.4); if (m.hold <= 0) say(w, 'Die Kette reißt seinen Arm wieder hoch. „Schnell“, ruft Frauke, „er kann nicht anders!“', 'bad');
} });

// ---------------------------------------------------------------- Freie Aufträge und Wunsch
/** Die Pausenglocke läutet, und die Gesellen unter den Angreifern legen das Werkzeug hin. */
addMoment('chain_break', { tick(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, r = third(w); if (!h?.lit || h.wave < 3) return; if (m.rung !== h.wave && h.wave % 2 && swamped(w, r, 3)) { m.rung = h.wave; m.wait = 1.2; fx(w, r, 'home_bell', 'physical', r.r); shake(w, r, 0.4); if (h.wave === 3) say(w, 'Die Pausenglocke läutet! Die Gesellen hören auf zu kämpfen und setzen sich ans Feuer.'); }
  if (!(m.wait > 0) || (m.wait -= dt) > 0) return; let gone = 0;
  for (const e of foes(w, r, r.r + 6)) { if (!big(e) && gone < 2 + w.players.length) { gone++; fx(w, e, 'soul_release', 'spirit', 2); w.damage(null, e, { amount: 1e9, flat: true, element: 'spirit', secondary: true }); } else w.status(e, 'stun', 2); }
} });

/** Die drei Befreiten ziehen gemeinsam an der Winde, und eine Kette fegt quer über den Platz. */
addMoment('chain_crew', { tick(w, dt, m) {
  const r = endRoom(w), q = questOf(w); if (q.done < q.need) return; if (m.a === undefined) { if (!swamped(w, r, 3)) return; m.a = 0; m.got = []; say(w, 'Die drei Gesellen ziehen gemeinsam an der Winde. Eine Kette fegt über den Platz!'); shake(w, r, 0.5); }
  if (m.a > TAU * 1.5) return; m.a += dt * 1.9; if (!every(m, 'link', dt, 0.12, 0.1)) return; const dx = exact.sin(m.a), dz = exact.cos(m.a); fx(w, { x: r.x + dx * r.r * 0.6, z: r.z + dz * r.r * 0.6 }, 'chain_smash', 'physical', 2);
  for (const e of foes(w, r, r.r + 1)) { const ex = e.x - r.x, ez = e.z - r.z, along = ex * dx + ez * dz, side = Math.abs(ex * dz - ez * dx), key = `${e.id}:${Math.floor(m.a / TAU)}`; if (along < 0 || side > 1.5 + e.radius || m.got.includes(key)) continue; m.got.push(key); crush(w, e, 0.36, 'physical', 0.06); w.push(e, m.a, 4); w.status(e, 'stun', big(e) ? 0.8 : 1.8); }
} });

/** Aus jedem geschlossenen Riss steigt warme Luft auf: Sie trägt die Helden und weht die Schattlinge fort. */
addMoment('chain_night', {
  mark(w, n, m) { const r = markRooms(w)[n]!; say(w, n ? 'Der Aufwind wird stärker!' : 'Aus dem Tal steigt ein warmer Aufwind auf. Er trägt euch und weht die Schatten davon!'); fx(w, r, 'snow_gust', 'spirit', r.r); shake(w, r, 0.4); m.wind = 9; for (const e of foes(w, r, r.r + 6)) { w.push(e, angleTo(r.x, r.z, e.x, e.z), 7); crush(w, e, 0.3, 'spirit', 0.05); w.status(e, 'stun', big(e) ? 0.6 : 1.6); } },
  tick(w, dt, m) { if (!(m.wind > 0)) return; m.wind -= dt; if (every(m, 'lift', dt, 0.8, 0.1)) for (const h of up(w)) { w.status(h, 'haste', 1.2); w.heal(null, h, h.stats.maxHp * 0.012); } },
});

/** Corvin hat einen Magneten gekauft. Er zieht alles an, was eine Rüstung trägt. */
finale('chain_rivets', endRoom, (w, r, m) => { say(w, 'Corvin schaltet seinen neuen Magneten ein. Die Verlorenen kleben samt Rüstung am Karren!'); m.left = 7; const c = w.state.interactables.find((i) => i.kind === 'quest' && i.data.goal) ?? r; m.at = { x: c.x, z: c.z }; fx(w, m.at, 'chime_ring', 'lightning', 8); shake(w, r, 0.4); }, (w, r, dt, m) => {
  if (!(m.left > 0)) return; m.left -= dt; const at = m.at as At; for (const e of foes(w, at, r.r + 4)) { if (dist(e.x, e.z, at.x, at.z) > 2.4 + e.radius) w.push(e, angleTo(e.x, e.z, at.x, at.z), (big(e) ? 3 : 7) * dt); } if (!every(m, 'buzz', dt, 1, 0.6)) return; fx(w, at, 'chime_ring', 'lightning', 5);
  for (const e of foes(w, at, 5)) { crush(w, e, 0.1, 'lightning', 0.03); w.status(e, 'silence', 1.2); w.status(e, 'vulnerable', 1.4); }
});

/** Der Ringfresser verschluckt sich am letzten Haltering und hängt daran fest. */
addMoment('chain_worm', { tick(w, dt, m) {
  if (m.until === undefined) { const a = cornered(w, 0.3); if (!a) return; m.until = w.state.time + 5; m.id = a.id; a.action = null; w.status(a, 'vulnerable', 5.5); say(w, 'Er hat den letzten Haltering verschluckt, und der hängt noch an der Kette! Jetzt kommt er nicht weg.'); fx(w, a, 'chain_strain', 'physical', 4); shake(w, a, 0.8); return; }
  const a = w.actor(m.id); if (!a || a.dead || w.state.time > m.until) return; a.action = null; w.status(a, 'root', 0.2); w.status(a, 'silence', 0.2); if (every(m, 'tug', dt, 1.1, 0.4)) { fx(w, a, 'chain_strain', 'physical', 2.6); shake(w, a, 0.35); }
} });

/** Hunderte Nachtfalter fliegen zu Tariks Laternen, und die Verlorenen sehen vor Flügeln nichts mehr. */
finale('chain_lanterns', third, (w, r, m) => { say(w, 'Hunderte Nachtfalter fliegen zu Tariks Laternen! Die Verlorenen sehen vor lauter Flügeln nichts mehr.'); m.left = 12; fx(w, r, 'dawn_burst', 'fire', 7); }, (w, r, dt, m) => {
  if (!(m.left > 0)) return; m.left -= dt; m.a = (m.a ?? 0) + dt * 2.2; if (!every(m, 'wing', dt, 0.3, 0.1)) return; for (let k = 0; k < 4; k++) { const a = m.a + (k * TAU) / 4; fx(w, { x: r.x + exact.sin(a) * r.r * 0.5, z: r.z + exact.cos(a) * r.r * 0.5 }, 'soul_release', 'fire', 1.2); }
  if (!every(m, 'blind', dt, 2.4, 0.1)) return; for (const e of foes(w, r, r.r + 2)) { w.status(e, 'stun', big(e) ? 0.7 : 1.5); w.status(e, 'vulnerable', 2); crush(w, e, 0.07, 'fire', 0.02); }
});

/** Ysolde zieht am Hebel: Am alten Modell reißt die kleine Sonne los und rollt durch die Angreifer. */
addMoment('chain_workshop', { always(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need || m.over && !m.id) return;
  if (m.id === undefined) { const l = foes(w, r, r.r + 18).filter((e) => e.mem.alert); const come = up(w).find((h) => dist(h.x, h.z, r.x, r.z) < r.r + 12), late = up(w).find((h) => dist(h.x, h.z, r.x, r.z) < r.r); if (!(come && l.length > 1) && !late) return; /** Wer schon alle besiegt hat, dem rollt sie nur vor die Füße */ const c = l.length > 1 ? l.reduce((a, e) => ({ x: a.x + e.x / l.length, z: a.z + e.z / l.length }), { x: 0, z: 0 }) : { x: late!.x, z: late!.z }; m.dir = angleTo(r.x, r.z, c.x, c.z); m.s = 0; m.far = dist(r.x, r.z, c.x, c.z) + 6; m.got = []; m.id = w.addInteractable({ kind: 'beat', x: r.x, z: r.z, rot: 0, radius: 0.5, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'glass_orbs', scale: 1.4 } }).id; fx(w, r, 'dawn_burst', 'fire', 6); say(w, `Ysolde zieht am Hebel, und die kleine Sonne reißt sich vom Modell los! ${l.length > 1 ? 'Sie rollt mitten durch die Angreifer.' : 'Sie rollt euch vor die Füße.'}`); return; }
  const i = w.state.interactables.find((o) => o.id === m.id); if (!i) return; m.s += dt * 9; i.x = r.x + exact.sin(m.dir) * m.s; i.z = r.z + exact.cos(m.dir) * m.s; i.rot += dt * 6; if (every(m, 'trail', dt, 0.25, 0)) fx(w, i, 'light_burn', 'fire', 2);
  for (const e of foes(w, i, 2.8)) if (!m.got.includes(e.id)) { m.got.push(e.id); crush(w, e, 0.6, 'fire', 0.06); w.push(e, m.dir, 4); w.status(e, 'stun', big(e) ? 1 : 2); } if (m.s < m.far) return; fx(w, i, 'dawn_burst', 'fire', 5); w.state.interactables = w.state.interactables.filter((o) => o !== i);
} });
