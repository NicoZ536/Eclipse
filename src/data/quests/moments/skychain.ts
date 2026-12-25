/** Höhepunkte auf der Kette, eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { moveTo } from '../../../sim/world/rescue';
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
/** Der Höhepunkt wartet, bis ein Held ihn auch im Bild hat, höchstens aber 14 Sekunden */
const seenBy = (w: World, at: At, m: MomentMem, dt: number, r: number) => up(w).some((h) => dist(h.x, h.z, at.x, at.z) < r) || (m.late = (m.late ?? 0) + dt) > 14;
/** Einmal, sobald nach dem letzten Ziel die letzte Welle kämpft */
const finale = (quest: string, room: (w: World) => Room, run: (w: World, r: Room, m: MomentMem) => void, tick?: (w: World, r: Room, dt: number, m: MomentMem) => void) => addMoment(quest, { tick(w, dt, m) {
  const r = room(w), q = questOf(w); if (m.ran) { tick?.(w, r, dt, m); return; } if (q.done < q.need || !lastWave(w, r) || !seenBy(w, r, m, dt, r.r)) return; m.ran = true; run(w, r, m);
} });
const third = (w: World) => markRooms(w)[2]!;

// ---------------------------------------------------------------- Leute aus der Zuflucht, nur Bild
type Walker = At & { id: number };
/** Gehtempo der Bewohner, m je s */ const PACE = 5.2;
const cast = (w: World, npc: string, at: At, to: At): Walker => { const i = w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n: 0, freed: true } }); return { id: i.id, x: at.x, z: at.z }; };
/** Geht zu seinem Platz und wendet sich dort `face` zu */
function stroll(w: World, a: Walker | undefined, face: At, dt: number) {
  const i = a && w.state.interactables.find((o) => o.id === a.id); if (!i) return; const d = dist(i.x, i.z, a!.x, a!.z), to = d > 0.1 ? a! : face; i.rot = angleTo(i.x, i.z, to.x, to.z); if (d <= 0.1) return; const k = Math.min(1, (PACE * dt) / d); i.x += (a!.x - i.x) * k; i.z += (a!.z - i.z) * k;
}
/** Freier Platz um `c`, am liebsten in Richtung `dir`: im Bild, neben niemandem und weg von Truhe und Portal */
function stand(w: World, c: At, dir: number, r: number, taken: readonly At[]): At {
  const room = w.map.arena ?? c, wide = (w.map.arena?.r ?? 18) - 1.6; let best: At = w.freeSpot(c.x, c.z, 0.7), score = -1;
  for (let k = 0; k < 20; k++) { const a = dir + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.3, p = w.freeSpot(c.x + exact.sin(a) * r, c.z + exact.cos(a) * r, 0.7), gap = Math.min(9, ...taken.map((q) => dist(q.x, q.z, p.x, p.z))); if (dist(p.x, p.z, room.x, room.z) > wide) continue; if (gap >= 1.9) return p; if (gap > score) { score = gap; best = p; } }
  return best;
}
/** Bild oben liegt bei -x, -z; das Gespräch steht unten */ const UP = -Math.PI * 0.75;

// ---------------------------------------------------------------- Geschichte
/** Ein neues Glied schießt aus der Tiefe herauf und rastet ein: zweimal, jedes Mal quer über den Platz. */
finale('chain_tracks', third, (w, r, m) => { say(w, 'Unter euch rasselt es: Ein neues Glied schießt aus der Tiefe herauf!'); m.n = 0; m.left = 1.6; const at = stand(w, up(w)[0] ?? r, UP, 5, up(w)); m.link = w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot: 0.6, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'sun_link', scale: 1.3, high: -4 } }).id; w.emit({ type: 'fx', fx: 'chain_rattle', x: r.x, z: r.z, r: r.r, element: 'physical', dir: 0 }); }, (w, r, dt, m) => {
  /* es wächst mit jedem Ruck ein Stück aus dem Boden */ const g = w.state.interactables.find((i) => i.id === m.link); if (g) { const to = m.n >= 3 ? 0 : -4 + m.n * 1.4, now = Math.round(Math.min(to, (g.data.high as number) + dt * 5) * 10) / 10; if (now > (m.high ?? -4)) { m.high = now; g.data.high = now; } }
  if (m.n >= 3 || (m.left -= dt) > 0) return; m.left = 2.6; const k = m.n++, a = k * 2.1; fx(w, r, 'link_break', 'physical', r.r); shake(w, r, 0.9);
  for (const e of foes(w, r, r.r + 2)) { crush(w, e, 0.22, 'physical', 0.05); w.push(e, a, 5); w.status(e, 'stun', big(e) ? 0.8 : 2); } if (k === 2) say(w, 'Das Glied ist eingerastet. So wächst die Kette also!', 'info');
});

/** Frauke hat aufgehört zu hämmern, und die Sonne geht auf. Ihr Licht läuft hinter den Helden die Kette hinauf. */
addMoment('chain_frauke', { always(w, dt, m) {
  const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need || w.mem.chase === undefined || q.complete) return;
  if (m.s === undefined) { m.s = l.stops[3] ?? 0; const r = third(w); fx(w, r, 'dawn_burst', 'fire', 12); shake(w, r, 0.4); cast(w, 'frauke', w.freeSpot(r.x, r.z, 0.7), { x: r.x + 4, z: r.z + 4 }); say(w, 'Hinter euch geht die Sonne auf. Sie fällt nicht herunter! Ihr Licht hält die Verfolger auf.'); }
  if (!every(m, 'ray', dt, 1.2, 1)) return; const lead = up(w)[0]; if (!lead) return; const at = nearestOn(l, lead, 0, l.length);
  for (const e of foes(w, lead, 18)) if (nearestOn(l, e, 0, l.length) < at - 2) { fx(w, e, 'light_burn', 'fire', 1.6); crush(w, e, 0.4, 'fire', 0.05); w.status(e, 'slow', 2); }
} });

/** Der Wind nimmt ihm den Zettel weg. Ohne ihn weiß er nicht mehr, was er rufen soll, und rennt hinterher. */
addMoment('chain_foreman', { tick(w, dt, m) {
  if (m.until === undefined) { const a = cornered(w, 0.35); if (!a) return; m.until = w.state.time + 6; m.id = a.id; a.action = null; const r = third(w); say(w, 'Der Wind reißt ihm den Zettel aus der Hand! Er rennt hinterher und passt nicht mehr auf.'); fx(w, a, 'snow_gust', 'arcane', 6); w.status(a, 'vulnerable', 6.5); m.a = angleTo(r.x, r.z, a.x, a.z); /* der Zettel weht um die Stelle, an der er ihn verloren hat, nie über den Rand */ const k = Math.min(1, (r.r * 0.4) / Math.max(0.1, dist(a.x, a.z, r.x, r.z))); m.cx = r.x + (a.x - r.x) * k; m.cz = r.z + (a.z - r.z) * k;
    m.paper = w.addInteractable({ kind: 'beat', x: a.x, z: a.z, rot: 0, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'book_pile', scale: 0.9, high: 1.5 } }).id; return; }
  const a = w.actor(m.id), i = w.state.interactables.find((o) => o.id === m.paper); if (!i) return;
  if (w.state.time > m.until || !a || a.dead) { w.state.interactables = w.state.interactables.filter((o) => o !== i); if (a && !a.dead) say(w, 'Er hat den Zettel wieder. Aber jetzt fehlt eine Ecke.', 'info'); return; }
  m.a += dt * 0.9; i.x = m.cx + exact.sin(m.a) * 5; i.z = m.cz + exact.cos(m.a) * 5; i.rot += dt * 3; a.action = null; const d = dist(a.x, a.z, i.x, i.z); if (d > 1) w.push(a, angleTo(a.x, a.z, i.x, i.z), 4.2 * dt); w.status(a, 'silence', 0.3);
} });

/** Frauke steht oben an der Winde und zieht die Kette an, diesmal für die Helden. */
finale('chain_letters', endRoom, (w, r, m) => { say(w, 'An der Winde steht Frauke! „Haltet euch fest“, ruft sie, „jetzt ziehe ich für euch!“'); const f = stand(w, up(w)[0] ?? r, UP, 4.6, up(w)); cast(w, 'frauke', f, r); m.winch = w.addInteractable({ kind: 'beat', ...stand(w, f, UP - 1.2, 1.7, []), rot: 0.6, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'gearwork', scale: 0.8, spin: true } }).id; fx(w, f, 'soul_release', 'fire', 2); m.t0 = w.state.time; m.n = 0; w.emit({ type: 'fx', fx: 'chain_rattle', x: r.x, z: r.z, r: r.r, element: 'physical', dir: 0 }); }, (w, r, dt, m) => {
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

/**
 * Frauke und Brannoc sind da: Brannoc läuft zu Arnulf und hängt das Zeichen der Familie auf, und Arnulfs Hammer bleibt in der Luft stehen. Danach gehen beide aus dem Weg.
 * Nach dem Kampf treten alle drei zum Gespräch heran (data/story/chain, CHAIN_TRUTH) und bleiben stehen, bis man heimkehrt. Nur Bild: Niemand kann sie treffen, und keiner stößt an sie.
 */
/** So lange nach dem Sieg treten sie heran; das Gespräch beginnt nach 6 s (director) */ const GATHER = 2.6, MEET = 5.2;
addMoment('chain_nail', { always(w, dt, m) {
  const a = w.actor(w.state.run.bossId ?? 0), c = w.map.arena ?? endRoom(w), lead = up(w)[0] ?? w.players[0]; if (!lead) return; const all = m as MomentMem & { brannoc?: Walker; frauke?: Walker; arnulf?: Walker };
  if (a && !a.dead && a.boss) {
    if (m.n === undefined && a.hp <= a.stats.maxHp * 0.3 && !a.boss.transition) {
      m.n = 0; a.action = null; w.status(a, 'vulnerable', 7); w.status(a, 'stun', 1); m.hold = 5; fx(w, c, 'dawn_burst', 'fire', 8); shake(w, c, 0.5); say(w, 'Brannoc hängt das Zeichen der Familie an den Amboss. Arnulf hält inne: „Hammer und Sonne …“');
      /* links und rechts von ihm, sonst verdeckt er sie */ const b = stand(w, a, UP - 1.3, 3.3, [lead]), f = stand(w, a, UP + 1.3, 3.7, [lead, b]), from = (p: At) => { const d = angleTo(a.x, a.z, p.x, p.z); return w.freeSpot(p.x + exact.sin(d) * 4, p.z + exact.cos(d) * 4, 0.6); };
      all.brannoc = cast(w, 'brannoc', from(b), a); Object.assign(all.brannoc, b); all.frauke = cast(w, 'frauke', from(f), a); Object.assign(all.frauke, f); m.at = { x: b.x + (a.x - b.x) * 0.45, z: b.z + (a.z - b.z) * 0.45 };
    }
    if (m.n === undefined) return; stroll(w, all.brannoc, a, dt); stroll(w, all.frauke, a, dt);
    if (!(m.hold > 0)) return; m.hold -= dt; a.action = null; w.status(a, 'root', 0.2); w.status(a, 'silence', 0.2); if (every(m, 'glow', dt, 1, 0.5)) fx(w, a, 'light_burn', 'fire', 2.4);
    if (!m.sign && m.hold < 3.9) { m.sign = w.addInteractable({ kind: 'beat', x: m.at.x, z: m.at.z, rot: angleTo(m.at.x, m.at.z, a.x, a.z), radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'sun_link', scale: 0.2, high: 1.2 } }).id; fx(w, m.at, 'chime_ring', 'fire', 3); }
    if (m.hold <= 0) { say(w, 'Die Kette reißt seinen Arm wieder hoch. „Schnell“, ruft Frauke, „er kann nicht anders!“', 'bad'); /* beide gehen an den Rand */ for (const [k, p] of [all.brannoc, all.frauke].entries()) if (p) Object.assign(p, w.freeSpot(c.x + exact.sin(UP + k * 0.5) * 13, c.z + exact.cos(UP + k * 0.5) * 13, 0.7)); } return;
  }
  if (!questOf(w).complete) return; m.after = (m.after ?? 0) + dt; if (m.after < GATHER) return;
  if (!m.met || (m.met === 1 && m.after > MEET)) { // Wer bis zum Gespräch noch weit weggelaufen ist, zu dem kommen sie nach
    const again = m.met === 1; m.met = again ? 2 : 1; if (!again || !all.arnulf || dist(all.arnulf.x, all.arnulf.z, lead.x, lead.z) > 5) gather(w, m, all, lead, c);
  } if (!all.arnulf) return;
  /* Frauke sieht hinaus über den Rand, die anderen sehen einander und die Helden an */ stroll(w, all.arnulf, all.brannoc ?? lead, dt); stroll(w, all.brannoc, all.arnulf, dt); const f = all.frauke; stroll(w, f, f && w.state.time % 9 < 6 ? { x: f.x * 2 - c.x, z: f.z * 2 - c.z } : lead, dt);
} });
/** Stellt die drei um den ersten Helden auf und holt die anderen dazu: Alle sollen sehen, wer spricht. */
function gather(w: World, m: MomentMem, all: { brannoc?: Walker; frauke?: Walker; arnulf?: Walker }, lead: Actor, c: At) {
  /* Beschworene haben ihren Dienst getan: Ein Seelenrufer verdeckt Arnulf sonst mit einem Dutzend Seelen */ for (const o of [...w.state.actors]) if (o.kind === 'summon' && !o.dead && w.heroes.some((h) => h.id === o.ownerId)) { fx(w, o, 'summon_fade', 'spirit', 1); w.removeActor(o.id); }
  for (const p of up(w)) if (p !== lead && dist(p.x, p.z, lead.x, lead.z) > 6) moveTo(w, p, w.freeSpot(lead.x + 1.6, lead.z + 1.6, p.radius), 'portal_pull');
  w.state.interactables = w.state.interactables.filter((i) => i.id !== m.sign && i.id !== m.post && i.id !== all.arnulf?.id); const exit = w.mem.exit as At | undefined, chests = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal');
  /* Das Portal stünde mitten in der Szene: Es öffnet sich hinter den Helden */ if (exit) Object.assign(exit, stand(w, lead, UP + Math.PI, 6.5, [...up(w), ...chests]));
  const busy: At[] = [...up(w), ...chests.flatMap((i) => [i, { x: i.x - 1, z: i.z - 1 }]), ...w.state.interactables.filter((i) => i.kind === 'hold_ring')], spot = (dir: number, r: number) => { const p = stand(w, lead, dir, r, busy); busy.push(p); return p; };
  const ar = spot(UP, 3.1), br = spot(UP - 0.8, 3.3), fr = spot(UP + 0.8, 3.5); /* Er steht gleich da: Sein Hammer lehnt neben ihm und soll nicht mitlaufen */ all.arnulf = cast(w, 'arnulf', ar, lead); fx(w, ar, 'soul_release', 'fire', 1.6);
  for (const [k, p] of [['brannoc', br], ['frauke', fr]] as const) { all[k] ??= cast(w, k, w.freeSpot(p.x + exact.sin(UP) * 3, p.z + exact.cos(UP) * 3, 0.6), lead); Object.assign(all[k]!, { x: p.x, z: p.z }); }
  /* die Briefe */ m.post = w.addInteractable({ kind: 'beat', ...stand(w, br, UP - 0.8, 1.2, [ar, fr, ...up(w)]), rot: 0.4, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'sacks', scale: 0.6 } }).id;
}

// ---------------------------------------------------------------- Freie Aufträge und Wunsch
/** Die Pausenglocke läutet, und die Gesellen unter den Angreifern legen das Werkzeug hin. */
addMoment('chain_break', { tick(w, dt, m) {
  const h = w.mem.hold as { wave: number; lit: boolean } | undefined, r = third(w); if (!h?.lit || h.wave < 3) return; if (m.rung !== h.wave && h.wave % 2 && swamped(w, r, 3)) { m.rung = h.wave; m.wait = 1.2; fx(w, r, 'home_bell', 'physical', r.r); shake(w, r, 0.4); if (h.wave === 3) say(w, 'Die Pausenglocke läutet! Die Gesellen hören auf zu kämpfen und setzen sich ans Feuer.'); }
  if (!(m.wait > 0) || (m.wait -= dt) > 0) return; let gone = 0;
  for (const e of foes(w, r, r.r + 6)) { if (!big(e) && gone < 2 + w.players.length) { gone++; fx(w, e, 'soul_release', 'spirit', 2); w.damage(null, e, { amount: 1e9, flat: true, element: 'spirit', secondary: true }); } else w.status(e, 'stun', 2); }
} });

/** Die drei Befreiten ziehen gemeinsam an der Winde, und eine Kette fegt quer über den Platz. */
addMoment('chain_crew', { tick(w, dt, m) {
  const r = endRoom(w), q = questOf(w); if (q.done < q.need) return; if (m.a === undefined) { if (!swamped(w, r, 3) ) return; const h = up(w)[0] ?? r; /* Sie fegt dort, wo die Helden stehen */ m.o = { x: (h.x * 2 + r.x) / 3, z: (h.z * 2 + r.z) / 3 }; m.a = 0; m.got = []; say(w, 'Die drei Gesellen ziehen gemeinsam an der Winde. Eine Kette fegt über den Platz!'); shake(w, r, 0.5); }
  if (m.a > TAU * 1.5) return; m.a += dt * 1.9; if (!every(m, 'link', dt, 0.12, 0.1)) return; const dx = exact.sin(m.a), dz = exact.cos(m.a); fx(w, { x: m.o.x + dx * r.r * 0.6, z: m.o.z + dz * r.r * 0.6 }, 'chain_smash', 'physical', 2);
  for (const e of foes(w, r, r.r + 1)) { const ex = e.x - m.o.x, ez = e.z - m.o.z, along = ex * dx + ez * dz, side = Math.abs(ex * dz - ez * dx), key = `${e.id}:${Math.floor(m.a / TAU)}`; if (along < 0 || side > 1.5 + e.radius || m.got.includes(key)) continue; m.got.push(key); crush(w, e, 0.36, 'physical', 0.06); w.push(e, m.a, 4); w.status(e, 'stun', big(e) ? 0.8 : 1.8); }
} });

/** Aus jedem geschlossenen Riss steigt warme Luft auf: Sie trägt die Helden und weht die Schattlinge fort. */
addMoment('chain_night', {
  mark(w, n, m) { const r = markRooms(w)[n]!; say(w, n ? 'Der Aufwind wird stärker!' : 'Aus dem Tal steigt ein warmer Aufwind auf. Er trägt euch und weht die Schatten davon!'); fx(w, r, 'snow_gust', 'spirit', r.r); shake(w, r, 0.4); m.wind = 9; for (const e of foes(w, r, r.r + 6)) { w.push(e, angleTo(r.x, r.z, e.x, e.z), 7); crush(w, e, 0.3, 'spirit', 0.05); w.status(e, 'stun', big(e) ? 0.6 : 1.6); } },
  tick(w, dt, m) { if (!(m.wind > 0)) return; m.wind -= dt; if (every(m, 'lift', dt, 0.8, 0.1)) for (const h of up(w)) { w.status(h, 'haste', 1.2); w.heal(null, h, h.stats.maxHp * 0.012); } },
});

/** Corvin hat einen Magneten gekauft. Er zieht alles an, was eine Rüstung trägt. */
finale('chain_rivets', endRoom, (w, r, m) => { say(w, 'Corvin schaltet seinen neuen Magneten ein. Die Verlorenen kleben samt Rüstung am Karren!'); m.left = 7; const c = w.state.interactables.find((i) => i.kind === 'quest' && i.data.goal) ?? r; m.at = { x: c.x, z: c.z }; cast(w, 'corvin', stand(w, c, UP, 2.7, up(w)), r); fx(w, m.at, 'chime_ring', 'lightning', 8); shake(w, r, 0.4); }, (w, r, dt, m) => {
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
  if (!(m.left > 0)) return; m.left -= dt; m.a = (m.a ?? 0) + dt * 0.9;
  /* fünf große Falter kreisen um die Helden, danach fliegen sie davon */ const flock = (m.flock ??= [0, 1, 2, 3, 4].map(() => cast(w, 'lamp_moth', r, r))) as Walker[], c = (m.c ??= { x: (up(w)[0] ?? r).x, z: (up(w)[0] ?? r).z }) as At, wide = 4.6 + Math.max(0, 1.5 - m.left) * 8;
  flock.forEach((f, k) => { const i = w.state.interactables.find((o) => o.id === f.id), a = m.a + (k * TAU) / 5; if (!i) return; i.x = c.x + exact.sin(a) * wide; i.z = c.z + exact.cos(a) * wide; i.rot = a + Math.PI / 2; }); if (m.left <= 0) w.state.interactables = w.state.interactables.filter((i) => !flock.some((f) => f.id === i.id));
  if (!every(m, 'wing', dt, 0.3, 0.1)) return; fx(w, { x: c.x + exact.sin(m.a * 2) * wide, z: c.z + exact.cos(m.a * 2) * wide }, 'soul_release', 'fire', 1.6);
  if (!every(m, 'blind', dt, 2.4, 0.1)) return; for (const e of foes(w, r, r.r + 2)) { w.status(e, 'stun', big(e) ? 0.7 : 1.5); w.status(e, 'vulnerable', 2); crush(w, e, 0.07, 'fire', 0.02); }
});

/** Ysolde zieht am Hebel: Am alten Modell reißt die kleine Sonne los und rollt durch die Angreifer. */
addMoment('chain_workshop', { always(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need || m.over && !m.id) return;
  if (m.id === undefined) { const l = foes(w, r, r.r + 18).filter((e) => e.mem.alert); const come = up(w).find((h) => dist(h.x, h.z, r.x, r.z) < r.r + 12), late = up(w).find((h) => dist(h.x, h.z, r.x, r.z) < r.r); if (!(come && l.length > 1) && !late) return; /** Wer schon alle besiegt hat, dem rollt sie nur vor die Füße */ const c = l.length > 1 ? l.reduce((a, e) => ({ x: a.x + e.x / l.length, z: a.z + e.z / l.length }), { x: 0, z: 0 }) : { x: late!.x, z: late!.z }; m.dir = angleTo(r.x, r.z, c.x, c.z); /* so weit weg, dass man sie noch kommen sieht */ m.s = Math.max(0, dist(r.x, r.z, c.x, c.z) - 8); m.far = dist(r.x, r.z, c.x, c.z) + 6; m.got = []; m.id = w.addInteractable({ kind: 'beat', x: r.x, z: r.z, rot: 0, radius: 0.5, state: 1, prompt: '', hold: 0, roomId: -1, data: { look: 'glass_orbs', scale: 1.4 } }).id; fx(w, r, 'dawn_burst', 'fire', 6); say(w, `Ysolde zieht am Hebel, und die kleine Sonne reißt sich vom Modell los! ${l.length > 1 ? 'Sie rollt mitten durch die Angreifer.' : 'Sie rollt euch vor die Füße.'}`); return; }
  const i = w.state.interactables.find((o) => o.id === m.id); if (!i) return; m.s += dt * 6; i.x = r.x + exact.sin(m.dir) * m.s; i.z = r.z + exact.cos(m.dir) * m.s; i.rot += dt * 6; if (every(m, 'trail', dt, 0.25, 0)) fx(w, i, 'light_burn', 'fire', 2);
  for (const e of foes(w, i, 2.8)) if (!m.got.includes(e.id)) { m.got.push(e.id); crush(w, e, 0.6, 'fire', 0.06); w.push(e, m.dir, 4); w.status(e, 'stun', big(e) ? 1 : 2); } if (m.s < m.far) return; fx(w, i, 'dawn_burst', 'fire', 5); w.state.interactables = w.state.interactables.filter((o) => o !== i);
} });
