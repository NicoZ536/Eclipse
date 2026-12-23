/** Hanno, der Doppelgänger: ficht elegant und teilt sich in drei. Nur unter dem echten liegt ein Schatten; wer ein Spiegelbild trifft, bekommt die Scherben ab. */
import { Abilities, Enemies, reg, Summons } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { arenaOf, arenaPoint } from '../../sim/ai/bosses/core';
import { byPlayer, open } from '../../sim/ai/bosses/strikes';
import { area, blink, fan, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { statusOf, visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import type { EffectDef } from '../../contracts/defs';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

/** Dauer des Rätsels, Fenster nach der richtigen Wahl, Pause zwischen den gemeinsamen Stichen */ const HIDE = [11, 13], CAUGHT = 5, /** so viel kürzer je falsch geratenem Bild */ WRONG = 1.8, BEAT = [2.6, 2.1]; /** So lange sind alle drei beim Verteilen unsichtbar: Jede Zielwahl beginnt neu. */ const BLUR = 0.5, /** nach falschem Raten bleiben sie länger fort */ GONE = 1.1;
const at = (a: Actor) => ((a.boss?.phase ?? 1) > 1 ? 1 : 0);
/** Schaden geht durch ein Spiegelbild hindurch; nur der Treffer eines Spielers zerbricht es. */
const glass: EffectDef = { id: 'twin_glass', incoming: ({ w, a, source }) => { if (byPlayer(w, source)) a.mem.struck = true; return 0; } };
export const images = (w: World, a: Actor): Actor[] => w.state.actors.filter((s) => s.defId === 'twin_image' && s.ownerId === a.id && !s.dead);

/** Drei Plätze um die Mitte; der echte bekommt einen davon zufällig. */
function places(w: World, a: Actor, n: number) { const arena = arenaOf(w, a), base = w.rng.range(-Math.PI, Math.PI), out: { x: number; z: number }[] = []; for (let i = 0; i < n; i++) out.push(arenaPoint({ w, arena }, base + (i / n) * Math.PI * 2, Math.min(4.6, arena.r - 2), a.radius)); return w.rng.shuffle(out); }
function jump(w: World, s: Actor, p: { x: number; z: number }, blur = BLUR) { const c = arenaOf(w, w.actor(s.ownerId) ?? s); w.emit({ type: 'fx', fx: 'mirror_split', x: s.x, z: s.z, r: 1.2, element: 'arcane', x2: p.x, z2: p.z }); s.x = s.px = p.x; s.z = s.pz = p.z; s.vx = s.vz = s.kx = s.kz = 0; s.facing = s.pf = angleTo(p.x, p.z, c.x, c.z); s.action = null; w.status(s, 'invisible', blur); }
/** Nichts darf den echten verraten: gleiche Lebensanzeige, keine Zeichen, keine alte Feindschaft, kein Alarm für Begleiter. */
function blank(w: World, s: Actor) {
  for (const st of [...s.statuses]) if (st.id !== 'invisible') w.clearStatus(s, st.id); s.mem.threat = {}; s.mem.alert = false; s.mem.struck = false; s.shield = 0;
  // Auch was schon fliegt oder gerade gewirkt wird, verliert die Fährte.
  for (const p of w.state.projectiles) if (p.targetId === s.id) p.targetId = p.homing = 0; for (const h of w.state.actors) if (h.team !== s.team) { if (h.action?.targetId === s.id) h.action.targetId = 0; if (h.kind !== 'player' && h.mem.target === s.id) h.mem.target = 0; }
}
export function split(w: World, a: Actor) {
  const ps = places(w, a, 3); blank(w, a); jump(w, a, ps[0]!); for (const p of ps.slice(1)) copy(w, a, p);
  area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.35 }, look: 'true_shadow', element: 'shadow', arm: 0, life: 60, follow: a.id, tags: ['mark'] });
  const now = w.state.time; a.mem.split = { until: now + HIDE[at(a)]!, next: now + 0.9, wrong: 0 }; a.mem.queue = [];
}
function copy(w: World, a: Actor, p: { x: number; z: number }, blur = BLUR) {
    const s = w.spawnSummon('twin_image', a, p.x, p.z, 60); w.events.pop(); /* kein Auftritt: Den hätte der echte nicht */ Object.assign(s, { name: a.name, radius: a.radius, scale: a.scale, maxPoise: a.maxPoise, poise: a.maxPoise }); s.stats = { ...a.stats, elem: { ...a.stats.elem }, power: a.stats.power * 0.6 }; s.hp = a.hp;
    s.mem.fx = [{ def: glass, value: 1 }]; s.mem.life = 60; blank(w, s); jump(w, s, p, blur);
}
const shade = (w: World, a: Actor) => { w.state.zones = w.state.zones.filter((z) => !(z.look === 'true_shadow' && z.ownerId === a.id)); };
function vanish(w: World, s: Actor, fx: string) { w.emit({ type: 'fx', fx, x: s.x, z: s.z, r: 1.4, element: 'arcane' }); w.removeActor(s.id); }
/** Ende des Rätsels: Die übrigen Bilder verschwinden, ohne jemanden zu verletzen. */
export function unite(w: World, a: Actor, found: boolean) { const wrong = (a.mem.split?.wrong ?? 0) as number, dur = Math.max(2, CAUGHT - wrong * WRONG); for (const s of images(w, a)) vanish(w, s, found ? 'mirror_crack' : 'mirror_fade'); shade(w, a); a.mem.split = undefined; a.mem.alert = true; if (found) { w.emit({ type: 'fx', fx: 'twin_found', x: a.x, z: a.z, r: 1.6, element: 'arcane' }); open(w, a, dur, 1.9); } }
/** Ein Spieler hat das falsche Bild getroffen: Es zerspringt, und die Scherben fliegen im Ring nach außen. */
function shatter(w: World, a: Actor, s: Actor) {
  ringWave(w, a, { x: s.x, z: s.z, look: 'shard_wave', element: 'arcane', arm: 0.8, radii: [0.2, 2.6, 5], width: 1.7, delay: 0.32, dmg: 0.95, heavy: true, knockback: 1.4, status: [{ id: 'bleed', dur: 3 }] }); vanish(w, s, 'mirror_shatter');
}
const strikers = (w: World, a: Actor) => { const all = visibleHeroes(w, a); return inTurn(a, 'feint', all, Math.max(1, all.length)); };
/** Alle drei tun genau dasselbe: langsam kreisen, dann gleichzeitig stechen. */
export function pose(w: World, s: Actor, face: number, turn: number) {
  s.intent.face = face; if (s.action) return; const vx = Math.cos(face) * turn, vz = -Math.sin(face) * turn; if (navOf(w).walkable(s.x, s.z, s.x + vx * 1.2, s.z + vz * 1.2, s.radius)) { s.intent.mx = vx; s.intent.mz = vz; s.intent.speed = 0.4; }
}
const nearestTo = (l: Actor[], s: Actor) => l.reduce((b, h) => (dist(h.x, h.z, s.x, s.z) < dist(b.x, b.z, s.x, s.z) ? h : b));
/** Ein Tick Versteckspiel. true, solange es läuft. */
export function riddle(w: World, a: Actor): boolean {
  const m = a.mem, sp = m.split as { until: number; next: number; wrong: number } | undefined; if (!sp) return false; const now = w.state.time;
  // Falsch geraten: Scherben, und die übrigen tauschen die Plätze. Im Versteck tritt gleich ein neues Bild an die Stelle des zerbrochenen.
  const broken = images(w, a).filter((s) => s.mem.struck); for (const s of broken) shatter(w, a, s);
  if (broken.length) { sp.wrong += broken.length; const rest = images(w, a), ps = places(w, a, rest.length + 1 + (at(a) ? broken.length : 0)); [a, ...rest].forEach((q, i) => { blank(w, q); jump(w, q, ps[i]!, GONE); }); if (at(a)) for (const p of ps.slice(rest.length + 1)) copy(w, a, p, GONE); sp.next = Math.max(sp.next, now + GONE + 0.4); }
  // Den echten getroffen? Schaden eines Spielers hinterlässt Bedrohung; ein Taumel verrät ihn ebenso.
  if (Object.entries((m.threat ?? {}) as Record<string, number>).some(([id, v]) => v > 0 && byPlayer(w, w.actor(+id) ?? null)) || a.action?.id === 'stagger') { unite(w, a, true); return false; }
  const l = images(w, a); if (!l.length || now > sp.until) { unite(w, a, false); return false; }
  m.alert = false; for (const q of [a, ...l]) { q.mem.target = 0; if (Math.abs(q.hp - a.hp) > 0) q.hp = a.hp; }
  const foes = visibleHeroes(w, a); if (!foes.length) return true; const go = now >= sp.next && !statusOf(a, 'invisible'); if (go) sp.next = now + BEAT[at(a)]! + 1.2; const aims = go ? strikers(w, a) : [];
  [a, ...l].forEach((s, i) => { const t = go ? aims[i % aims.length]! : nearestTo(foes, s); if (s === a) act(w, s, go ? 'ha_feint' : null, t); else s.mem.part = { id: go ? 'ha_feint' : null, t: t.id }; }); return true;
}
/** Führt den gemeinsamen Schritt aus; für den echten wie für die Bilder derselbe Weg. */
export function act(w: World, s: Actor, id: string | null, t: Actor) { if (id && !s.action) { const i = s.intent; i.cast = id; i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id; i.face = angleTo(s.x, s.z, t.x, t.z); } else pose(w, s, angleTo(s.x, s.z, t.x, t.z), 1); }

reg(Abilities,
  heavy('ha_lunge', 'Ausfall', 5.6, 0.8, 2.6, { anim: 'thrust', turn: 2.8, lunge: 2.4, active: 0.22, recover: 0.6, telegraph: { k: 'rect', l: 6.4, w: 1.4 }, hits: [{ at: 0.18, shape: { k: 'rect', l: 4, w: 1.4 }, damage: 1.1, heavy: true, knockback: 1 }] }),
  // Verbeugung: erst der Hieb nach vorn, dann mit derselben Bewegung nach hinten.
  heavy('ha_bow', 'Tiefe Verbeugung', 3.6, 0.85, 5, { anim: 'sweep', turn: 2.2, active: 0.9, recover: 0.5, hits: [{ at: 0.04, shape: { k: 'cone', r: 4.4, arc: 2.4 }, damage: 1, heavy: true, knockback: 1.2 }], onActive: ({ w, a, aim }) => area(w, a, { x: a.x, z: a.z, rot: aim + Math.PI, shape: { k: 'cone', r: 4.4, arc: 2.4 }, look: 'cane_back', element: 'physical', arm: 0.85, dmg: 1, heavy: true, knockback: 1.2 }) }),
  // Scherben fliegen hinaus und kehren zu ihm zurück.
  heavy('ha_shards', 'Scherbenwurf', 11, 0.85, 6, { element: 'arcane', anim: 'throw', turn: 2.6, active: 0.95, recover: 0.4, telegraph: { k: 'cone', r: 4, arc: 1.2 }, onActive: ({ w, a, aim }) => { a.mem.shard = { x: a.x, z: a.z }; fan(w, a, at(a) ? 5 : 3, at(a) ? 1.3 : 0.9, { look: 'mirror_shard', element: 'arcane', dir: aim, speed: 12, dmg: 0.6, radius: 0.32, life: 0.8 }); },
    onEnd: ({ w, a, aim }) => { const n = at(a) ? 5 : 3, arc = at(a) ? 1.3 : 0.9, o = a.mem.shard ?? a; for (let i = 0; i < n; i++) { const d = aim + (i / (n - 1) - 0.5) * arc, x = o.x + Math.sin(d) * 9.8, z = o.z + Math.cos(d) * 9.8; if (navOf(w).clearance(x, z) >= 0) fan(w, a, 1, 0, { look: 'mirror_shard', element: 'arcane', dir: d + Math.PI, speed: 12, dmg: 0.6, radius: 0.32, life: 0.8, x, z }); } } }),
  heavy('ha_split', 'Drei Hannos', 99, 1, 17, { element: 'arcane', aim: 'self', anim: 'summon', turn: 0, active: 0.1, recover: 0.2, telegraph: null, tags: ['mechanic'], onActive: ({ w, a }) => split(w, a) }),
  // Der gemeinsame Stich der drei; auch die Spiegelbilder verletzen, nur schwächer.
  heavy('ha_feint', 'Dreifacher Stich', 12, 0.9, 0, { anim: 'thrust', turn: 2.2, lunge: 4, active: 0.3, recover: 0.5, telegraph: { k: 'rect', l: 6.6, w: 1.4 }, hits: [{ at: 0.25, shape: { k: 'rect', l: 2.8, w: 1.4 }, damage: 0.95, heavy: true, knockback: 0.8 }] }),
  // Nur im Versteck: Er steht plötzlich hinter dem, der am weitesten weg ist.
  heavy('ha_swap', 'Hinter dir', 16, 0.8, 9, { element: 'arcane', anim: 'cast', turn: 2, active: 0.1, recover: 1, telegraph: null, tags: ['blink', 'heavy'], onActive: ({ w, a }) => {
    const l = visibleHeroes(w, a); if (!l.length) return; const h = isGroup(w) ? inTurn(a, 'swap', l, 1)[0]! : l.reduce((m, q) => (dist(q.x, q.z, a.x, a.z) > dist(m.x, m.z, a.x, a.z) ? q : m)); for (const o of [0, 0.7, -0.7, 1.5, -1.5]) { const an = h.facing + Math.PI + o; if (blink(w, a, h.x + Math.sin(an) * 2, h.z + Math.cos(an) * 2, h, 'mirror_step', 'arcane')) break; }
    a.facing = a.pf = angleTo(a.x, a.z, h.x, h.z); area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 3 }, look: 'mirror_ambush', element: 'arcane', arm: 0.85, dmg: 1.15, heavy: true, knockback: 1.6 });
  } }),
);
reg(Summons, { id: 'twin_image', name: 'Hanno, der Doppelgänger', brain: 'twin_image', hp: 100, power: 0.6, speed: 3.2, radius: 0.8, scale: 1.65, life: 60, abilities: ['ha_feint'] });
reg(Enemies, bossDef('cap_twins', CAPTAINS.cap_twins.name, 'Bote mit drei Gesichtern', CAPTAINS.cap_twins.about, 'Er hat die Maske abgenommen. Darunter sieht er ganz gewöhnlich aus und ist froh darüber.', {
  hp: 7000, power: 31, armor: 20, speed: 3.2, radius: 0.8, scale: 1.65, poise: 640, xp: 230, resist: { arcane: 0.2 }, abilities: ['ha_lunge', 'ha_bow', 'ha_shards', 'ha_split', 'ha_feint', 'ha_swap'],
}));
Enemies.get('cap_twins').boss!.phases = [0.5];
