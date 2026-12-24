/** Selma, die Turmwache: zielt lange mit einer schweren Armbrust. Schanzkörbe fangen den Schuss ab; nach drei Fehlschüssen lädt sie nach. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { drop, escape, open } from '../../sim/ai/bosses/strikes';
import { area, fan } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { dash } from '../../sim/combat/kit';
import { setAction } from '../../sim/combat/actions';
import { shapeHits } from '../../sim/combat/shapes';
import { blocksShot } from '../../sim/movement';
import { inTurn, isGroup } from '../../sim/party';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

/** Schanzkorb: Halbmesser; Fehlschüsse bis zum Nachladen; Dauer; Breite des Schusses */ export const BASKET = 0.9, MISSES = 3, RELOAD = 5; const BORE = 0.7;
const wild = (a: Actor) => (a.boss?.phase ?? 1) > 1;
export const baskets = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.look === 'gabion' && z.ownerId === a.id && !z.mem.done && z.t >= z.arm);

/** Stellt Schanzkörbe auf, bis `n` stehen. Sie gehören zur Seite der Helden: So halten sie auch gewöhnliche Bolzen auf. */
export function raise(w: World, a: Actor, n: number) {
  const c = arenaOf(w, a), nav = navOf(w), l = w.state.zones.filter((z) => z.look === 'gabion' && z.ownerId === a.id && !z.mem.done);
  for (let k = 0; k < 40 && l.length < n; k++) {
    const an = w.rng.range(-Math.PI, Math.PI), r = w.rng.range(2.6, 5.2), x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r; if (!nav.fits(x, z, BASKET) || dist(x, z, c.x, c.z) > c.r - 2 || l.some((q) => dist(q.x, q.z, x, z) < 3.4)) continue;
    w.emit({ type: 'fx', fx: 'gabion_drop', x, z, r: BASKET, element: 'physical' }); l.push(w.spawnZone({ look: 'gabion', element: 'physical', team: 'heroes', ownerId: a.id, x, z, rot: an, shape: { k: 'circle', r: BASKET }, arm: 0.7, life: 1e5, tags: ['mark', 'cover'], progress: 1, mem: { blockShots: true } }));
  }
}
/** Bahn eines Schusses: endet am ersten Korb oder an der Wand */
export function line(w: World, a: Actor, dir: number): { l: number; basket: Zone | null } {
  let l = 0.5; while (l < 26 && !blocksShot(w, a.x + Math.sin(dir) * (l + 0.3), a.z + Math.cos(dir) * (l + 0.3), 0.05)) l += 0.3; let basket: Zone | null = null;
  for (const z of baskets(w, a)) { const dx = z.x - a.x, dz = z.z - a.z, f = dx * Math.sin(dir) + dz * Math.cos(dir), side = Math.abs(dx * Math.cos(dir) - dz * Math.sin(dir)); if (f > 0.5 && side < BASKET && f - 0.4 < l) { l = f - 0.4; basket = z; } }
  return { l, basket };
}
/** Beim Zielen folgt die Linie; sie zeigt genau, wie weit der Schuss reicht. */
export function sight(w: World, a: Actor) {
  const m = a.mem, act = a.action, on = !!act && act.phase === 'windup' && (act.id === 'tw_aim' || act.id === 'tw_snap'); let z = m.line ? w.state.zones.find((q) => q.id === m.line) : undefined;
  if (!on) { if (z) drop(w, z.id); m.line = 0; return; } const s = line(w, a, a.facing), len = Math.round(s.l * 10) / 10;
  // Zuletzt hält sie die Richtung: Wer dann noch läuft, ist weg.
  if (act.windup - act.t < 0.35) act.targetId = 0;
  if (!z || m.lineOf !== act.id) { if (z) drop(w, z.id); z = area(w, a, { x: a.x, z: a.z, rot: a.facing, shape: { k: 'rect', l: len, w: BORE }, look: 'sniper_line', element: 'physical', arm: act.windup - act.t, tags: ['danger'] }); m.line = z.id; m.lineOf = act.id; w.emit({ type: 'fx', fx: 'scope_glint', x: a.x, z: a.z, r: 1, element: 'physical', dir: a.facing }); }
  z.x = a.x; z.z = a.z; z.rot = a.facing; if ((z.shape as { l: number }).l !== len) z.shape = { k: 'rect', l: len, w: BORE };
}
/** Der Schuss selbst: trifft den Ersten in der Bahn. Alles andere ist ein Fehlschuss. */
function fire(w: World, a: Actor, dir: number, dmg: number) {
  const s = line(w, a, dir), x2 = a.x + Math.sin(dir) * s.l, z2 = a.z + Math.cos(dir) * s.l; w.emit({ type: 'fx', fx: 'tower_shot', x: a.x, z: a.z, r: BORE, element: 'physical', dir, x2, z2 }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 });
  const h = w.query(a.x, a.z, s.l + 1, (b) => b.team !== a.team && shapeHits({ k: 'rect', l: s.l, w: BORE }, a.x, a.z, dir, b.x, b.z, b.radius)).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0];
  const hit = h ? w.damage(a, h, { amount: dmg, element: 'physical', heavy: true, knockback: 3, unblockable: true, status: [{ id: 'bleed', dur: 4 }], tags: ['heavy', 'shot'] }) : 0;
  if (hit > 0) a.mem.miss = Math.max(0, (a.mem.miss ?? 0) - 1); else {
    a.mem.miss = (a.mem.miss ?? 0) + (s.basket && !h ? 1 : 0.34); // Ein Schuss in den Korb zählt ganz, einer ins Leere nur ein Drittel.
    if (!h && s.basket) { const left = (s.basket.progress ?? 1) - (wild(a) ? 1 : 0.5); w.emit({ type: 'fx', fx: left > 0 ? 'gabion_hit' : 'gabion_break', x: s.basket.x, z: s.basket.z, r: 1.2, element: 'physical', dir }); if (left > 0) s.basket.progress = left; else s.basket.mem.done = true; }
  }
  rack(w, a);
}
/** Anzeige über ihr: `progress` = Fehlschüsse von drei */
function rack(w: World, a: Actor) { let z = w.state.zones.find((q) => q.look === 'bolt_rack' && q.ownerId === a.id); if (!z) z = area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.4 }, look: 'bolt_rack', element: 'physical', arm: 0, life: 1e5, follow: a.id, tags: ['mark'] }); z.progress = Math.min(1, (a.mem.miss ?? 0) / MISSES); }
/** Drei daneben: Der Köcher ist leer. Fünf Sekunden Kurbeln, in denen sie sich nicht wehrt. */
export function reload(w: World, a: Actor) {
  a.mem.miss = 0; rack(w, a); a.mem.queue = []; open(w, a, RELOAD, 3); setAction(a, 'stagger', 0, 0, RELOAD, 'interact'); w.emit({ type: 'fx', fx: 'reload_start', x: a.x, z: a.z, r: 1.2, element: 'physical' });
  area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.5 }, look: 'reload_crank', element: 'physical', arm: 0, life: RELOAD, follow: a.id, tags: ['mark'] });
}
/** Ist dieser Held gerade vor ihr gedeckt? */
export function covered(w: World, a: Actor, h: { x: number; z: number }) { const s = line(w, a, angleTo(a.x, a.z, h.x, h.z)); return !!s.basket && s.l < dist(a.x, a.z, h.x, h.z); }
const shotAt = (key: string): Partial<AbilityDef> => ({ anim: 'bow', telegraph: null, unblockable: true, recover: 0.8, tags: ['heavy', 'shot'],
  // Sie sucht sich einen Spieler, reihum; den Begleiter nur, wenn sonst niemand steht.
  onStart: ({ w, a }) => { const all = visibleHeroes(w, a), ps = all.filter((h) => h.kind === 'player'), t = inTurn(a, key, ps.length ? ps : all, 1)[0]; if (t && a.action) { a.action.targetId = t.id; a.action.aimX = t.x; a.action.aimZ = t.z; } } });

reg(Abilities,
  heavy('tw_aim', 'Anlegen und zielen', 24, 2.2, 1.5, { ...shotAt('aim'), turn: 1.7, onActive: ({ w, a, aim }) => fire(w, a, aim, 2.1) }),
  // Im Versteck folgt gleich der zweite Bolzen, für den Nächsten.
  heavy('tw_snap', 'Zweiter Bolzen', 24, 1.2, 5, { ...shotAt('aim'), turn: 2.4, onActive: ({ w, a, aim }) => fire(w, a, aim, 1.5) }),
  heavy('tw_volley', 'Bolzenfächer', 11, 0.85, 5, { anim: 'bow', turn: 2.6, recover: 0.6, telegraph: { k: 'cone', r: 4.5, arc: 1.1 }, onActive: ({ w, a, aim }) => fan(w, a, wild(a) ? 7 : 5, wild(a) ? 1.5 : 1.1, { look: 'watch_bolt', element: 'physical', dir: aim, speed: 13, dmg: 0.6, radius: 0.28, life: 1.4 }) }),
  heavy('tw_butt', 'Kolbenstoß', 2.8, 0.8, 3, { anim: 'heavy', turn: 2.6, recover: 0.5, hits: [{ at: 0.04, shape: { k: 'cone', r: 3.4, arc: 1.9 }, damage: 1, heavy: true, knockback: 3.4 }] }),
  // Springt an einen fernen Platz; wo sie stand, liegen Krähenfüße.
  heavy('tw_shift', 'Stellung wechseln', 4, 0.8, 11, { anim: 'leap', aim: 'self', turn: 0, active: 0.7, recover: 0.4, telegraph: { k: 'circle', r: 2 }, tags: ['leap'], onActive: ({ w, a, def, target }) => { area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 2 }, look: 'caltrops', element: 'physical', arm: 0.5, life: 6, every: 0.8, dmg: 0.22, status: [{ id: 'slow', dur: 1.2 }] }); const e = escape(w, a, target ?? arenaOf(w, a), 8); if (e.d > 0.5) dash(a, e.dir, e.d, def.active, 2); } }),
  heavy('tw_baskets', 'Schanzkörbe aufstellen', 99, 0.8, 9, { aim: 'self', anim: 'summon', turn: 0, recover: 0.5, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => raise(w, a, isGroup(w) ? 4 : 3) }),
);
reg(Enemies, bossDef('cap_watcher', CAPTAINS.cap_watcher.name, 'Wächterin des Kettenturms', CAPTAINS.cap_watcher.about, 'Ihr Fernrohr steht jetzt so, dass man damit nur noch die Berge sieht.', {
  hp: 5200, power: 31, armor: 18, speed: 3.2, radius: 0.75, scale: 1.7, poise: 700, xp: 230, abilities: ['tw_aim', 'tw_snap', 'tw_volley', 'tw_butt', 'tw_shift', 'tw_baskets'],
}));
Enemies.get('cap_watcher').boss!.phases = [0.5];
