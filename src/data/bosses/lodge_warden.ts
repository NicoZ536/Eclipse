/** Ulf, der Fallensteller: wirft Bärenfallen, holt Leute mit der Schlinge heran und springt weg, wenn es eng wird. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, clamp01, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { area } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import { SET, setTrap } from '../../sim/world/doors/lodge';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { ground } from './ash_tyrant';
import { bossDef, heavy } from './kit';

const JUMPS = ['ul_pounce', 'ul_back'];
/** Wirft eine Falle: Sie fliegt im Bogen und spannt sich nach der Landung. */
function toss(w: World, a: Actor, x: number, z: number, wait = 0) { if (setTrap(w, x, z, SET + wait)) w.emit({ type: 'fx', fx: 'trap_toss', x: a.x, z: a.z, r: 0.9, element: 'physical', x2: x, z2: z }); }
/** Landeplatz in Reichweite der Hütte, geradlinig erreichbar */
function landing(w: World, a: Actor, x: number, z: number) { const c = arenaOf(w, a), d = dist(x, z, c.x, c.z), max = c.r - a.radius - 0.8; if (d > max) { x = c.x + ((x - c.x) / d) * max; z = c.z + ((z - c.z) / d) * max; } return w.freeSpot(x, z, a.radius, a); }
const jump = (w: World, a: Actor, x: number, z: number) => { const p = landing(w, a, x, z); a.mem.leap = { x0: a.x, z0: a.z, x: p.x, z: p.z }; return p; };
const fly = (h: number): Partial<AbilityDef> => ({
  onTick: ({ a, def }, t) => { const l = a.mem.leap; if (!l) return; const k = clamp01(t / def.active); a.x = l.x0 + (l.x - l.x0) * k; a.z = l.z0 + (l.z - l.z0) * k; a.y = Math.sin(k * Math.PI) * h; }, onEnd: ({ a }) => { a.y = 0; a.mem.leap = undefined; },
});
/** Wer im Sprung taumelt, fällt spätestens jetzt. */ const catchJump = (w: World, z: Zone) => { const a = w.actor(z.ownerId); if (a && !JUMPS.includes(a.action?.id ?? '')) ground(w, a); };

reg(Abilities,
  heavy('ul_jab', 'Fangstange stoßen', 5.4, 0.85, 2.4, { anim: 'thrust', turn: 2.4, recover: 0.6, hits: [{ at: 0.04, shape: { k: 'rect', l: 6, w: 1.7 }, damage: 1.05, heavy: true, knockback: 1.2 }] }),
  heavy('ul_sweep', 'Stange kreisen lassen', 4.6, 0.95, 4, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5, arc: 2.8 }, damage: 1, heavy: true, knockback: 2 }] }),
  // Die Schlinge zieht heran, gern auch durch eine Falle.
  heavy('ul_snare', 'Schlinge', 10, 1, 7, { anim: 'throw', turn: 2, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 11, w: 1.5 }, damage: 0.7, heavy: true, knockback: -4.2, fx: 'snare_line', status: [{ id: 'slow', dur: 1.5 }] }] }),
  heavy('ul_traps', 'Fallen auslegen', 16, 0.9, 8, { anim: 'throw', turn: 2.4, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'traps', all, 3) : all.slice(0, 2), wild = (a.boss?.phase ?? 1) > 1; let k = 0;
    for (const h of hs) for (let i = 0; i < (wild ? 2 : 1); i++) { const an = w.rng.range(-Math.PI, Math.PI), r = i ? 3.2 : 1.9; toss(w, a, h.x + h.vx * 0.4 + Math.sin(an) * r, h.z + h.vz * 0.4 + Math.cos(an) * r, k++ * 0.12); }
    if (hs.length < 2) { const an = w.rng.range(-Math.PI, Math.PI), c = arenaOf(w, a), r = w.rng.range(3, c.r - 3); toss(w, a, c.x + Math.sin(an) * r, c.z + Math.cos(an) * r, 0.2); }
  } }),
  // Der Landeplatz steht beim Absprung fest. Liegt dort eine Falle, sitzt er selbst darin.
  heavy('ul_pounce', 'Aus dem Hinterhalt', 12, 0.85, 8, { ...fly(2.6), anim: 'leap', turn: 3, active: 0.85, recover: 1, telegraph: null, unblockable: true,
    onActive: ({ w, a, def, aimX, aimZ }) => { const p = jump(w, a, aimX, aimZ); area(w, a, { ...p, shape: { k: 'circle', r: 2.6 }, look: 'pounce_landing', element: 'physical', arm: def.active, dmg: 1.3, heavy: true, knockback: 1.6, mem: { onArm: catchJump, onEnd: catchJump } }); } }),
  // Rückwärts aus der Bedrängnis; wo er stand, liegt danach eine Falle.
  heavy('ul_back', 'Zurückspringen', 3.4, 0.45, 9, { ...fly(1.6), anim: 'dodge', turn: 0, active: 0.55, recover: 0.35, telegraph: null, tags: ['leap'],
    onActive: ({ w, a, target }) => { const x = a.x, z = a.z, away = target ? angleTo(target.x, target.z, a.x, a.z) : a.facing + Math.PI, n = navOf(w); let best = away, free = -1; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { let d = 0; while (d < 6 && n.fits(x + Math.sin(away + o) * (d + 0.5), z + Math.cos(away + o) * (d + 0.5), a.radius)) d += 0.5; if (d > free + 0.6) { free = d; best = away + o; } } jump(w, a, x + Math.sin(best) * free, z + Math.cos(best) * free); toss(w, a, x, z); } }),
);
reg(Enemies, bossDef('lodge_warden', 'Ulf, der Fallensteller', 'Bewacht die Jägerin', 'Er hat für Karhaz Wild gefangen und dann eine Zeugin. Jorid hat zu viel gesehen.', 'Er sammelt seine Fallen ein und hängt sie an die Wand.', {
  hp: 7500, power: 27, armor: 22, speed: 3.1, radius: 0.95, scale: 1.7, poise: 380, xp: 230, resist: { poison: 0.2 }, abilities: ['ul_jab', 'ul_sweep', 'ul_snare', 'ul_traps', 'ul_pounce', 'ul_back'],
}));
Enemies.get('lodge_warden').boss!.phases = [0.5];
