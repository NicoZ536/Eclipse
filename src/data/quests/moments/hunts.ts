/**
 * Höhepunkte der Jagden: Im letzten Kampf holt jeden Hauptmann das ein, was er damals getan hat, und immer trifft ihn seine eigene Gewohnheit. Eine Zeile je Jagd steht in docs/MISSIONEN.md.
 * Der Ablauf der Jagd steht in data/quests/captain; fiele ein Höhepunkt aus, ließe sie sich trotzdem gewinnen.
 */
import { exact } from '../../../core/exact';
import type { CaptainId, Element } from '../../../contracts/ids';
import type { Actor, MapRoom } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { falter } from '../../../sim/ai/bosses/captain';
import { offBeat } from '../../../sim/ai/bosses/cap_drummer';
import type { World } from '../../../sim/World';
import { fightIn, healOrb } from '../../../sim/world/api';
import { endRoom, questOf } from '../../../sim/world/quests';
import { addMoment, type MomentMem } from '../../../sim/world/quests/moments';
import { images, unite } from '../../bosses/cap_twins';
import { hounds } from '../../bosses/cap_houndmaster';
import { huntId } from '../../hunts/quests';
import { fx } from '../../events/kit';
import { crush } from '../beats/kit';

type At = { x: number; z: number };
const say = (w: World, text: string) => { for (const p of w.players) w.toast(p.id, text, 'epic'); };
const shake = (w: World, at: At, power = 0.7) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const near = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
/** Die Leute des Hauptmanns im Versteck, ohne ihn und ohne seine Dinge */ const crew = (w: World, a: Actor, r: MapRoom) => near(w, r, r.r + 4).filter((o) => o !== a && o.stats.power > 0);
const daze = (w: World, l: Actor[], dur: number, share: number, element: Element = 'physical') => { for (const e of l) { crush(w, e, share, element, 0.04); if (e.dead) continue; w.status(e, 'stun', dur); w.status(e, 'vulnerable', dur + 1); } };
/** gleichmäßig um einen Punkt verteilt */ const around = (at: At, r: number, k: number, n: number, off = 0): At => ({ x: at.x + exact.sin((k / n) * TAU + off) * r, z: at.z + exact.cos((k / n) * TAU + off) * r });

/** Ein Akt: Sobald der gestellte Hauptmann nur noch `share` seines Lebens hat, geschieht `run` und danach bis `span` Sekunden lang `then`. */
interface Act { share: number; run(w: World, a: Actor, r: MapRoom, m: MomentMem): void; span?: number; then?(w: World, a: Actor, r: MapRoom, t: number, m: MomentMem): void }
function act(id: CaptainId, d: Act) {
  addMoment(huntId(id), { tick(w, dt, m) {
    const h = w.mem.hunt, a = h?.leg === 'last' ? w.actor(h.captain) : null, r = endRoom(w); if (!a || a.dead) return;
    if (m.at === undefined) { if (a.hp > a.stats.maxHp * d.share || a.mem.transEnd || w.has(a, 'invulnerable')) return; m.at = 0; d.run(w, a, r, m); return; }
    if (d.then && m.at < (d.span ?? 0)) { m.at += dt; d.then(w, a, r, m.at, m); }
  } });
}
/** Feste Zeitpunkte innerhalb eines Akts */ const beat = (m: MomentMem, t: number, gap: number, n: number): number | null => { const k = (m.k ??= 0) as number; if (k >= n || t < k * gap) return null; m.k = k + 1; return k; };

/** Der kleinste Hund, der mit den grauen Schlappohren, setzt sich hin. Alle anderen machen es ihm nach. */
act('cap_houndmaster', { share: 0.24, span: 4.5, run(w, a, r) {
  a.cooldowns.rk_whistle = 999; for (const h of hounds(w, a)) { w.status(h, 'stun', 6); fx(w, h, 'lullaby_note', 'spirit', 1.4); } fx(w, r, 'howl', 'spirit', 9); falter(w, a, 6, 0.03); say(w, 'Der Kleinste mit den grauen Schlappohren setzt sich einfach hin. Die anderen Hunde machen es ihm nach!');
}, then(w, a, r, t, m) { if (t < 4 || m.free) return; m.free = true; for (const h of hounds(w, a)) { fx(w, h, 'soul_release', 'spirit', 1.6); w.damage(null, h, { amount: 1e6, flat: true, element: 'spirit', secondary: true }); } healOrb(w, r.x, r.z, 0.2); } });

/** Der Wind reißt die große Fahne vom Mast, und sie begräbt Gerlinds eigene Leute. */
act('cap_banner', { share: 0.24, run(w, a, r) {
  const flag = w.actor(a.mem.flag ?? 0); if (flag && !flag.dead) w.damage(null, flag, { amount: 1e6, flat: true, element: 'physical', secondary: true }); a.cooldowns.gl_plant = a.cooldowns.gl_vault = 999;
  for (let k = 0; k < 5; k++) fx(w, around(r, 5, k, 5), 'banner_fall', 'physical', 3); fx(w, r, 'banner_sweep', 'physical', 10); shake(w, r); daze(w, crew(w, a, r), 5, 0.35); falter(w, a, 6, 0.03); say(w, 'Der Wind reißt die große Fahne vom Mast! Sie begräbt Gerlinds Leute unter sich.');
} });

/** Baldur gerät in den Torbogen, aus dem er den Flügel gerissen hat, und das Tor schnappt zu. */
act('cap_shield', { share: 0.24, run(w, a, r) {
  const arch = w.map.props.filter((p) => p.kind === 'arch').sort((p, q) => dist(p.x, p.z, r.x, r.z) - dist(q.x, q.z, r.x, r.z))[0] ?? r; fx(w, arch, 'gate_slam', 'physical', 7); w.emit({ type: 'fx', fx: 'gate_stuck', x: a.x, z: a.z, r: 2.4, element: 'physical', dir: a.facing }); shake(w, r, 0.9);
  daze(w, crew(w, a, r), 3, 0.25); falter(w, a, 9, 0.03); say(w, 'Die alten Angeln schnappen nach ihrem Torflügel! Baldur bekommt den Schild nicht mehr los.');
} });

/** Almas ganzer Vorrat geht der Reihe nach hoch, und unter dem Schutt läutet die Dorfglocke. */
act('cap_powder', { share: 0.26, span: 4, run(w, _a, r) { say(w, 'Almas Lunte brennt in die falsche Richtung! Ihr ganzer Vorrat fliegt in die Luft.'); fx(w, r, 'ignition', 'fire', 5); }, then(w, a, r, t, m) {
  const k = beat(m, t, 0.55, 6); if (k === null) return; const at = k < 5 ? around(r, r.r * 0.62, k, 5, 0.4) : a; fx(w, at, 'powder_blast', 'fire', 4); shake(w, at, 0.5); for (const e of near(w, at, 4.5)) if (e !== a) crush(w, e, 0.4, 'fire', 0.04); if (k === 5) { fx(w, a, 'powder_backfire', 'fire', 2); falter(w, a, 6, 0.04); fx(w, r, 'home_bell', 'physical', 8); }
} });

/** Das Theater wirft Tjarks Takt als Echo zurück, und seine Leute stolpern über die eigenen Füße. */
act('cap_drummer', { share: 0.26, span: 3.4, run(w) { say(w, 'Das Theater antwortet! Tjarks eigenes Echo kommt zurück, aber im falschen Takt.'); }, then(w, a, r, t, m) {
  const k = beat(m, t, 0.7, 4); if (k === null) return; w.emit({ type: 'fx', fx: 'kettle_beat', ...around(r, r.r * 0.8, k, 4), r: k + 1, element: 'physical' }); fx(w, r, 'kettle_boom', 'physical', 5 + k * 3); shake(w, r, 0.3 + k * 0.12); if (k === 3) { daze(w, crew(w, a, r), 5, 0.3); offBeat(w, a); }
} });

/** Die drei überfahrenen Fischerboote kommen hoch und rammen das Floß, eines nach dem anderen. */
act('cap_ferryman', { share: 0.28, span: 4.2, run(w) { say(w, 'Die drei Fischerboote tauchen wieder auf! Diesmal rammen sie Imkes Floß.'); }, then(w, a, r, t, m) {
  const k = beat(m, t, 1.1, 3); if (k === null) return; const at = around(r, r.r * 0.85, k, 3, 0.8); for (let i = 0; i < 4; i++) fx(w, { x: at.x + (r.x - at.x) * i * 0.28, z: at.z + (r.z - at.z) * i * 0.28 }, 'bw_bucket', 'ice', 4); shake(w, r, 0.7); daze(w, crew(w, a, r), 1.6, 0.18, 'ice'); for (const e of near(w, r, r.r)) if (!e.boss) w.push(e, exact.atan2(r.x - at.x, r.z - at.z), 4);
  if (k === 2) { w.emit({ type: 'fx', fx: 'ferry_fall', x: a.x, z: a.z, r: 2.4, element: 'ice', dir: a.facing }); falter(w, a, 6, 0.04); }
} });

/** Die Zugkette spannt sich von selbst noch einmal und zieht diesmal Bodo. */
act('cap_chainer', { share: 0.26, span: 2.6, run(w, a, r) { say(w, 'Die alte Zugkette spannt sich noch einmal! Diesmal zieht sie an Bodo.'); w.emit({ type: 'fx', fx: 'chain_strain', x: r.x, z: r.z, r: 9, element: 'physical', dir: exact.atan2(a.x - r.x, a.z - r.z) }); shake(w, r, 0.6); }, then(w, a, r, t, m) {
  const k = beat(m, t, 0.8, 3); if (k === null) return; w.emit({ type: 'fx', fx: 'chain_haul', x: r.x, z: r.z, r: 1, element: 'physical', x2: a.x, z2: a.z }); w.emit({ type: 'fx', fx: 'chain_strain', x: (r.x + a.x) / 2, z: (r.z + a.z) / 2, r: dist(r.x, r.z, a.x, a.z) / 2, element: 'physical', dir: exact.atan2(a.x - r.x, a.z - r.z) }); a.action = null; w.push(a, exact.atan2(r.x - a.x, r.z - a.z), 7); shake(w, a, 0.5); daze(w, near(w, a, 4).filter((e) => e !== a), 1.5, 0.25); if (k === 2) { w.emit({ type: 'fx', fx: 'chain_trip', x: a.x, z: a.z, r: 2.4, element: 'physical', dir: a.facing }); falter(w, a, 6, 0.04); }
} });

/** Der letzte Turm gibt nach. Selma verliert Dreibein und Deckung und steht zum ersten Mal unten. */
act('cap_watcher', { share: 0.26, span: 3, run(w, _a, r) { say(w, 'Der letzte Turm bricht zusammen! Selma muss herunter, dorthin, wo alle anderen stehen.'); fx(w, r, 'wall_crumble', 'physical', 6); shake(w, r, 0.9); }, then(w, a, r, t, m) {
  const k = beat(m, t, 0.6, 4); if (k === null) return; const at = around(r, r.r * 0.55, k, 4, 0.6); fx(w, at, 'wall_crash', 'physical', 4); shake(w, at, 0.5); for (const e of near(w, at, 4.5)) if (e !== a) crush(w, e, 0.35, 'physical', 0.04); if (k === 3) { w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id || z.look === 'gabion'); falter(w, a, 7, 0.04); }
} });

/** Die Schlafmittel, die Veit nie herausgegeben hat, fallen aus dem Regal. Alle gähnen, auch er. */
act('cap_surgeon', { share: 0.28, run(w, a, r) {
  say(w, 'Das Regal mit den Schlafmitteln kippt um! Alle gähnen, sogar Doktor Veit.'); for (let k = 0; k < 6; k++) fx(w, around(r, r.r * 0.55, k, 6), 'flask_break', 'poison', 2.4); fx(w, r, 'lullaby_note', 'spirit', 4); for (const e of crew(w, a, r)) { w.status(e, 'stun', 6); w.status(e, 'vulnerable', 7); fx(w, e, 'lullaby_note', 'spirit', 1); }
  for (const id of (a.mem.flasks ?? []) as number[]) { const f = w.actor(id); if (f && !f.dead) w.damage(null, f, { amount: 1e6, flat: true, element: 'physical', secondary: true }); } a.cooldowns.vt_flasks = 999; falter(w, a, 7, 0.02);
} });

/** Alle Spiegel springen zugleich, und übrig bleibt ein einziger Hanno. */
act('cap_twins', { share: 0.26, run(w, a, r) {
  say(w, 'Alle Spiegel im Saal zerspringen! Jetzt gibt es nur noch einen Hanno.'); if (a.mem.split || images(w, a).length) unite(w, a, false); a.cooldowns.ha_split = a.cooldowns.ha_swap = 999; for (let k = 0; k < 8; k++) fx(w, around(r, r.r * 0.8, k, 8), 'mirror_shatter', 'arcane', 2.4); shake(w, r, 0.7);
  daze(w, crew(w, a, r), 4, 0.35, 'arcane'); w.emit({ type: 'fx', fx: 'twin_found', x: a.x, z: a.z, r: 1.6, element: 'arcane' }); falter(w, a, 7, 0.03);
} });

/** Die Arbeiter von damals holen sich ihre Pelze. Ottmar steht im Hemd da. */
act('cap_quarter', { share: 0.28, run(w, a, r) {
  say(w, 'Die Arbeiter von damals kommen durch die Wände und nehmen sich ihre Pelze. Ottmar steht im Hemd da!'); for (let k = 0; k < 7; k++) fx(w, around(r, r.r * 0.6, k, 7), 'soul_release', 'spirit', 2.4); w.emit({ type: 'fx', fx: 'fur_off', x: a.x, z: a.z, r: 2.4, element: 'physical', dir: a.facing + Math.PI }); a.mem.furs = []; a.mem.bareUntil = w.state.time + 60; w.emit({ type: 'fx', fx: 'quarter_shiver', x: a.x, z: a.z, r: 2, element: 'ice' });
  daze(w, crew(w, a, r), 3, 0.2, 'spirit'); falter(w, a, 5, 0.03);
} });

/** Ruriks Hunde kommen Jorid zu Hilfe. Niemand hat sie gerufen. */
const DOGS = 3;
addMoment(huntId('last_camp'), { tick(w, dt, m) {
  const r = endRoom(w), lead = w.players.find((p) => w.isAlive(p)); if (!lead || m.dogs) return; const q = questOf(w), late = q.marks[2]?.done ?? false, f = fightIn(w, r.id); if (!late || !(f?.active || near(w, lead, 14).some((e) => e.mem.alert))) return;
  if ((m.wait = (m.wait ?? 2.5) - dt) > 0) return; m.dogs = true; say(w, 'Hundegebell! Ruriks Meute kommt aus dem Wald gerannt und stellt sich vor Jorid.'); fx(w, lead, 'howl', 'spirit', 9);
  for (let k = 0; k < DOGS; k++) { const at = around(lead, 4.5, k, DOGS), p = w.freeSpot(at.x, at.z, 0.6, lead), a = w.spawnSummon('beat_friend', lead, p.x, p.z); a.name = k ? 'Ein freier Hund' : 'Flocke der Zweite'; a.npc = 'war_hound'; a.stats.maxHp = Math.round(lead.stats.maxHp * 1.6); a.hp = a.stats.maxHp; a.stats.moveSpeed *= 1.25; }
  for (const e of near(w, lead, 12)) { w.status(e, 'stun', 1.5); fx(w, e, 'track_read', 'spirit', 1); }
} });
