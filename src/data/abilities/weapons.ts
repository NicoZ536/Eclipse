/** Leichte Ketten und schwere Angriffe der zwölf Waffen sowie die Grundschläge für Begleiter. */
import type { AbilityCtx, AbilityDef, HitSpec } from '../../contracts/defs';
import type { AnimClip, ClassId, Element, WeaponType } from '../../contracts/ids';
import { Abilities, reg } from '../../sim/registry';
import { isFree, lineClear } from '../../sim/movement';
import { alliesNear, field, spiritsOf } from '../../sim/combat/kit';
import { ability, circle, cone, hit, rect, shoot, st } from './build';

interface Swing { /** Ausholen, Treffer, Ausklang */ t: [number, number, number]; anim: AnimClip; hits?: HitSpec[]; lunge?: number; move?: number; commit?: number; tags?: string[]; element?: Element; range?: number; fire?(c: AbilityCtx): void; tick?(c: AbilityCtx): void }
interface Weapon { type: WeaponType; cls: ClassId; range: number; element?: Element; ranged?: boolean; chain: Swing[]; heavy: Swing & { name: string; desc: string; stamina?: number; cooldown?: number; armored?: boolean; aim?: AbilityDef['aim'] } }

function weapon(d: Weapon): AbilityDef[] {
  const kind = d.ranged ? ['ranged'] : ['melee'], last = d.chain.length - 1;
  const base = (s: Swing): Partial<AbilityDef> => ({
    classId: d.cls, weapon: d.type, element: s.element ?? d.element ?? 'physical', windup: s.t[0], active: s.t[1], recover: s.t[2], anim: s.anim, hits: s.hits, lunge: s.lunge, move: s.move ?? (d.ranged ? 0.45 : 0.25),
    range: s.range ?? d.range, commit: s.commit, onActive: s.fire, onTick: s.tick, onEnd: s.tick, energy: 0, hasted: true,
  });
  return [
    ...d.chain.map((s, i) => ability({ ...base(s), id: `${d.type}_l${i + 1}`, name: 'Angriff', desc: 'Leichter Angriff.', icon: `w_${d.type}`, slot: 'light', cooldown: 0, commit: s.commit ?? (i === last ? 0.12 : 0), next: `${d.type}_l${i === last ? 1 : i + 2}`, tags: ['light', ...kind, ...(i === last ? ['finisher'] : []), ...(s.tags ?? [])] })),
    ability({ ...base(d.heavy), id: `${d.type}_h`, name: d.heavy.name, desc: d.heavy.desc, icon: `h_${d.type}`, slot: 'heavy', cooldown: d.heavy.cooldown ?? 0.5, stamina: d.heavy.stamina ?? 22, armored: d.heavy.armored, aim: d.heavy.aim ?? 'direction', commit: 0.08, tags: ['heavy', ...kind, ...(d.heavy.tags ?? [])] }),
  ];
}

/** Durchbruch: Am Ziel angekommen, geht es mitten hindurch auf die andere Seite – sofern dort Platz ist. Einmal je Angriff. */
function passThrough({ w, a, aim }: AbilityCtx) {
  if (a.mem.passed === a.action) return;
  const fx = Math.sin(aim), fz = Math.cos(aim), t = w.nearest(a.x + fx * 0.6, a.z + fz * 0.6, a.radius, (b) => b.team !== a.team); if (!t) return;
  const over = (t.x - a.x) * fx + (t.z - a.z) * fz + t.radius + a.radius + 0.2, x = a.x + fx * over, z = a.z + fz * over;
  if (over < a.radius || !isFree(w, x, z, a.radius) || !lineClear(w, a.x, a.z, x, z)) return;
  a.mem.passed = a.action; a.mem.lunge = undefined; a.x = x; a.z = z; // px/pz bleiben: Die Darstellung zieht die Bewegung durch
  w.emit({ type: 'fx', fx: 'pass_through', x: t.x, z: t.z, r: t.radius + 0.6, element: 'physical', dir: aim });
}
/** Ruf des Totems: Verlängerung je Schlag und wie oft sie je Geist wirkt. */
const TOTEM = { life: 3, times: 3 };

reg(Abilities,
  // ---------------------------------------------------------- Wächter
  ...weapon({ type: 'sword_shield', cls: 'guardian', range: 2.6, chain: [
    { t: [0.13, 0.1, 0.22], anim: 'attack1', lunge: 0.7, hits: [hit({ shape: cone(2.8, 2.3), damage: 0.75, knockback: 0.25, poise: 14 })] },
    { t: [0.12, 0.1, 0.22], anim: 'attack2', lunge: 0.7, hits: [hit({ shape: cone(2.8, 2.3), damage: 0.8, knockback: 0.25, poise: 14 })] },
    { t: [0.18, 0.12, 0.3], anim: 'thrust', lunge: 1.2, hits: [hit({ shape: rect(3.5, 1.7), damage: 1.3, knockback: 0.9, poise: 26 })] },
  ], heavy: { name: 'Eidschlag', desc: 'Wuchtiger Hieb hinter dem Schild hervor: 220 % Schaden, kaum zu unterbrechen.', t: [0.32, 0.14, 0.34], anim: 'heavy', lunge: 1.2, armored: true, hits: [hit({ shape: cone(3.2, 1.9), damage: 2.2, heavy: true, knockback: 1.4, poise: 46 })] } }),
  ...weapon({ type: 'hammer', cls: 'guardian', range: 2.9, chain: [
    { t: [0.24, 0.12, 0.3], anim: 'sweep', lunge: 0.8, hits: [hit({ shape: cone(3, 2.2), damage: 1.2, knockback: 0.7, poise: 28 })] },
    { t: [0.22, 0.12, 0.3], anim: 'attack2', lunge: 0.8, hits: [hit({ shape: cone(3, 2.2), damage: 1.3, knockback: 0.7, poise: 28 })] },
    { t: [0.3, 0.12, 0.42], anim: 'slam', lunge: 0.6, commit: 0.2, tags: ['aoe'], hits: [hit({ shape: circle(2.6, 1.7), damage: 2, heavy: true, knockback: 0.8, poise: 52, fx: 'slam' })] },
  ], heavy: { name: 'Grabenbrecher', desc: 'Zertrümmert den Boden vor dir: 340 % Schaden. Erschüttert die Haltung wie kein anderer Schlag, braucht aber Zeit.', t: [0.52, 0.14, 0.46], anim: 'slam', lunge: 0.8, stamina: 28, armored: true, tags: ['aoe'], hits: [hit({ shape: circle(3.3, 1.8), damage: 3.4, heavy: true, knockback: 1.6, poise: 85, fx: 'slam' })] } }),
  ...weapon({ type: 'greatsword', cls: 'guardian', range: 3.3, chain: [
    { t: [0.2, 0.13, 0.28], anim: 'sweep', lunge: 0.8, hits: [hit({ shape: cone(3.6, 2.8), damage: 1, knockback: 0.4, poise: 20 })] },
    { t: [0.18, 0.13, 0.28], anim: 'attack2', lunge: 0.8, hits: [hit({ shape: cone(3.6, 2.8), damage: 1.05, knockback: 0.4, poise: 20 })] },
    { t: [0.22, 0.2, 0.34], anim: 'spin', lunge: 0.5, move: 0.5, tags: ['aoe'], hits: [hit({ shape: circle(3.5), damage: 0.7, knockback: 0.1, poise: 16 }), hit({ at: 0.13, shape: circle(3.5), damage: 0.9, knockback: 0.9, poise: 22 })] },
  ], heavy: { name: 'Schneisenhieb', desc: 'Weiter Ausfallschritt mit langem Schnitt durch alles vor dir: 260 % Schaden und 2 Stapel Blutung für 4 s.', t: [0.36, 0.16, 0.36], anim: 'thrust', lunge: 2.6, stamina: 24, hits: [hit({ at: 0.06, shape: rect(4.4, 1.9), damage: 2.6, heavy: true, knockback: 1, poise: 44, status: [st('bleed', 4, 2)] })] } }),
  // ---------------------------------------------------------- Schattenläufer
  ...weapon({ type: 'daggers', cls: 'shade', range: 2, chain: [
    { t: [0.07, 0.07, 0.16], anim: 'attack1', lunge: 0.8, move: 0.4, hits: [hit({ shape: cone(2.4, 2.2), damage: 0.44, knockback: 0.05, poise: 7 })] },
    { t: [0.07, 0.07, 0.16], anim: 'attack2', lunge: 0.7, move: 0.4, hits: [hit({ shape: cone(2.4, 2.2), damage: 0.44, knockback: 0.05, poise: 7 })] },
    { t: [0.08, 0.12, 0.18], anim: 'attack3', lunge: 0.8, move: 0.4, hits: [hit({ shape: cone(2.4, 2.2), damage: 0.32, poise: 6 }), hit({ at: 0.08, shape: cone(2.4, 2.2), damage: 0.36, poise: 6 })] },
    { t: [0.12, 0.09, 0.24], anim: 'thrust', lunge: 1.4, hits: [hit({ shape: cone(2.6, 1.8), damage: 0.9, knockback: 0.4, poise: 16, status: [st('bleed', 4)] })] },
  ], heavy: { name: 'Zwillingsfang', desc: 'Sprungstich mit beiden Dolchen: 90 % und 100 % Schaden, dazu 2 Stapel Blutung für 5 s.', t: [0.2, 0.16, 0.26], anim: 'leap', lunge: 2.4, stamina: 18, tags: ['assassin'], hits: [hit({ at: 0.08, shape: cone(2.5, 1.6), damage: 0.9, heavy: true, poise: 16 }), hit({ at: 0.15, shape: cone(2.5, 1.6), damage: 1, heavy: true, knockback: 0.5, poise: 18, status: [st('bleed', 5, 2)] })] } }),
  ...weapon({ type: 'shortsword', cls: 'shade', range: 2.6, chain: [
    { t: [0.1, 0.08, 0.2], anim: 'thrust', lunge: 1, move: 0.35, hits: [hit({ shape: rect(3, 1.1), damage: 0.65, knockback: 0.15, poise: 10 })] },
    { t: [0.1, 0.08, 0.2], anim: 'attack2', lunge: 0.8, move: 0.35, hits: [hit({ shape: cone(2.7, 2), damage: 0.65, knockback: 0.15, poise: 10 })] },
    { t: [0.13, 0.1, 0.24], anim: 'attack3', lunge: 1.5, hits: [hit({ shape: rect(3.4, 1.2), damage: 1.05, knockback: 0.6, poise: 20 })] },
  ], heavy: { name: 'Durchbruch', desc: 'Blitzschneller Ausfall durch das Ziel hindurch: 200 % Schaden.', t: [0.2, 0.18, 0.26], anim: 'dash', lunge: 3.6, stamina: 20, tags: ['assassin'], hits: [hit({ at: 0.1, shape: rect(3.2, 1.6, -1.6), damage: 2, heavy: true, knockback: 0.3, poise: 34 })], tick: passThrough } }),
  ...weapon({ type: 'shadowblades', cls: 'shade', range: 3, element: 'shadow', chain: [
    { t: [0.09, 0.08, 0.18], anim: 'attack1', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.2, 1.9), damage: 0.55, poise: 8 })] },
    { t: [0.09, 0.08, 0.18], anim: 'attack2', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.2, 1.9), damage: 0.55, poise: 8 })] },
    { t: [0.1, 0.08, 0.18], anim: 'sweep', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.2, 2.4), damage: 0.6, poise: 9 })] },
    { t: [0.14, 0.12, 0.26], anim: 'spin', move: 0.5, tags: ['aoe'], hits: [hit({ shape: circle(3.1), damage: 0.85, knockback: 0.4, poise: 16 })] },
  ], heavy: { name: 'Schattensichel', desc: 'Zwei Sicheln aus Schatten durchschneiden Gegner in einer Linie: je 95 % Schaden, geschwächt für 4 s.', t: [0.24, 0.12, 0.28], anim: 'throw', range: 9, stamina: 20, fire: (c) => { for (const s of [-0.45, 0.45]) shoot(c, { look: 'shadow_scythe', amount: 0.95, heavy: true, side: s, speed: 16, range: 9, radius: 0.55, pierce: 9, homing: 0, poise: 20, status: [st('weaken', 4)] }); } } }),
  // ---------------------------------------------------------- Arkanist
  ...weapon({ type: 'staff', cls: 'arcanist', range: 11, element: 'arcane', ranged: true, chain: [
    { t: [0.14, 0.06, 0.18], anim: 'attack1', fire: (c) => shoot(c, { look: 'arcane_bolt', amount: 0.7, speed: 19, range: 12, radius: 0.45, pierce: 1, poise: 9 }) },
    { t: [0.14, 0.06, 0.18], anim: 'attack2', fire: (c) => shoot(c, { look: 'arcane_bolt', amount: 0.7, speed: 19, range: 12, radius: 0.45, pierce: 1, poise: 9 }) },
    { t: [0.22, 0.08, 0.26], anim: 'castUp', fire: (c) => shoot(c, { look: 'arcane_lance', amount: 1.3, speed: 22, range: 13, radius: 0.5, pierce: 3, knockback: 0.7, poise: 20 }) },
  ], heavy: { name: 'Arkaner Strahl', desc: 'Durchdringender Strahl über 11 m: 230 % Schaden.', t: [0.4, 0.14, 0.32], anim: 'cast', range: 10, stamina: 20, move: 0.1, hits: [hit({ shape: rect(11, 1.5), damage: 2.3, heavy: true, knockback: 0.8, poise: 38, fx: 'arcane_beam' })] } }),
  ...weapon({ type: 'runefocus', cls: 'arcanist', range: 9, element: 'lightning', ranged: true, chain: [1, 2, 3].map((i): Swing => (
    { t: [0.09, 0.05, 0.13], anim: i % 2 ? 'attack1' : 'attack2', move: 0.6, fire: (c) => shoot(c, { look: 'rune_spark', amount: 0.44, speed: 15, range: 10, homing: 6, poise: 6, side: i % 2 ? 0.3 : -0.3 }) })).concat(
    { t: [0.14, 0.06, 0.22], anim: 'castUp', move: 0.5, fire: (c) => { for (const s of [-1, 0, 1]) shoot(c, { look: 'rune_spark', amount: 0.34, dir: c.aim + s * 0.35, speed: 15, range: 10, homing: 6, poise: 6, status: [st('shock', 5)] }); } }),
  heavy: { name: 'Runenring', desc: 'Entlädt alle Runen im Umkreis von 3,8 m: 175 % Schaden und 2 Stapel Elektrisiert für 6 s.', t: [0.26, 0.1, 0.28], anim: 'castGround', range: 3.4, stamina: 20, tags: ['aoe'], hits: [hit({ shape: circle(3.8), damage: 1.75, heavy: true, knockback: 1.8, poise: 34, status: [st('shock', 6, 2)], fx: 'rune_ring' })] } }),
  ...weapon({ type: 'crystal', cls: 'arcanist', range: 10, element: 'arcane', ranged: true, chain: [
    { t: [0.24, 0.07, 0.24], anim: 'throw', move: 0.35, tags: ['aoe'], fire: (c) => shoot(c, { look: 'crystal_charge', amount: 0.85, speed: 11, range: 10, radius: 0.4, explode: { r: 1.8, amount: 0.6 }, poise: 14 }) },
    { t: [0.24, 0.07, 0.24], anim: 'attack2', move: 0.35, tags: ['aoe'], fire: (c) => shoot(c, { look: 'crystal_charge', amount: 0.85, speed: 11, range: 10, radius: 0.4, explode: { r: 1.8, amount: 0.6 }, poise: 14 }) },
    { t: [0.32, 0.08, 0.32], anim: 'castUp', move: 0.25, tags: ['aoe'], fire: (c) => shoot(c, { look: 'crystal_prism', amount: 1.45, speed: 10, range: 10, radius: 0.55, explode: { r: 2.6, amount: 1.05 }, knockback: 0.8, poise: 26 }) },
  ], heavy: { name: 'Splitterwurf', desc: 'Lässt am Zielpunkt einen Kristall wachsen, der nach 0,45 s zerspringt: 250 % Schaden im Umkreis von 3 m.', t: [0.3, 0.1, 0.32], anim: 'throw', range: 10, stamina: 22, aim: 'point', tags: ['aoe'], fire: ({ w, a, aimX, aimZ, def }) => { field(w, a, { look: 'crystal_mine', element: 'arcane', x: aimX, z: aimZ, r: 3, arm: 0.45, life: 0.1, spec: { amount: 2.5, element: 'arcane', heavy: true, knockback: 1.2, poise: 44, tags: def.tags, ability: def.id } }); } } }),
  // ---------------------------------------------------------- Seelenrufer
  ...weapon({ type: 'soulstaff', cls: 'soulcaller', range: 10, element: 'spirit', ranged: true, chain: [
    { t: [0.13, 0.05, 0.18], anim: 'attack1', move: 0.5, fire: (c) => shoot(c, { look: 'soul_ray', amount: 0.7, speed: 26, range: 11, radius: 0.35, pierce: 1, poise: 8 }) },
    { t: [0.13, 0.05, 0.18], anim: 'attack2', move: 0.5, fire: (c) => shoot(c, { look: 'soul_ray', amount: 0.7, speed: 26, range: 11, radius: 0.35, pierce: 1, poise: 8 }) },
    { t: [0.18, 0.08, 0.24], anim: 'castUp', fire: (c) => { for (const s of [-0.5, 0.5]) shoot(c, { look: 'soul_ray', amount: 0.6, side: s, speed: 26, range: 11, radius: 0.32, poise: 12, pierce: 1 }); } },
  ], heavy: { name: 'Seelenwoge', desc: 'Woge aus Geisterlicht (6,5 m): 175 % Schaden an Gegnern, Verbündete vor dir heilt sie um 80 % deiner Kraft.', t: [0.34, 0.12, 0.3], anim: 'cast', range: 6, stamina: 20, tags: ['aoe'], hits: [hit({ shape: cone(6.5, 1.3), damage: 1.75, heavy: true, knockback: 1.2, poise: 34, fx: 'soul_wave' })],
    fire: ({ w, a, aim }) => { for (const h of alliesNear(w, a, a.x + Math.sin(aim) * 3.2, a.z + Math.cos(aim) * 3.2, 3.4, false)) w.heal(a, h, a.stats.power * 0.8); } } }),
  ...weapon({ type: 'totem', cls: 'soulcaller', range: 2.7, element: 'spirit', chain: [
    { t: [0.15, 0.1, 0.22], anim: 'attack1', lunge: 0.7, hits: [hit({ shape: cone(2.9, 2), damage: 0.75, knockback: 0.3, poise: 14 })] },
    { t: [0.15, 0.1, 0.22], anim: 'attack2', lunge: 0.7, hits: [hit({ shape: cone(2.9, 2), damage: 0.8, knockback: 0.3, poise: 14 })] },
    { t: [0.22, 0.12, 0.32], anim: 'slam', lunge: 0.8, tags: ['aoe'], hits: [hit({ shape: circle(2.3, 1.6), damage: 1.2, knockback: 0.7, poise: 26 })] },
  ], heavy: { name: 'Ruf des Totems', desc: 'Rammt den Fokus in den Boden: 200 % Schaden im Umkreis von 3,4 m. Deine Geister bleiben 3 s länger (je Geist höchstens dreimal) und sind 4 s in Raserei und Eile.', t: [0.34, 0.12, 0.34], anim: 'castGround', range: 3, stamina: 22, tags: ['aoe'], hits: [hit({ shape: circle(3.4), damage: 2, heavy: true, knockback: 1, poise: 42, fx: 'totem_slam' })],
    fire: ({ w, a }) => { for (const s of spiritsOf(w, a)) { if ((s.mem.totem = (s.mem.totem ?? 0) + 1) <= TOTEM.times) s.mem.life += TOTEM.life; w.status(s, 'enrage', 4, { src: a }); w.status(s, 'haste', 4, { src: a }); } } } }),
  ...weapon({ type: 'cursedbook', cls: 'soulcaller', range: 9, element: 'shadow', ranged: true, chain: [
    { t: [0.12, 0.05, 0.18], anim: 'attack1', move: 0.55, fire: (c) => shoot(c, { look: 'cursed_page', amount: 0.6, speed: 14, range: 10, homing: 4, poise: 7 }) },
    { t: [0.12, 0.05, 0.18], anim: 'attack2', move: 0.55, fire: (c) => shoot(c, { look: 'cursed_page', amount: 0.6, speed: 14, range: 10, homing: 4, poise: 7 }) },
    { t: [0.18, 0.06, 0.24], anim: 'cast', move: 0.45, fire: (c) => { for (const s of [-1, 1]) shoot(c, { look: 'cursed_page', amount: 0.5, dir: c.aim + s * 0.25, speed: 14, range: 10, homing: 5, poise: 9, status: [st('weaken', 4)] }); } },
  ], heavy: { name: 'Bannkapitel', desc: 'Schlägt am Zielpunkt ein verbotenes Kapitel auf: 165 % Schaden im Umkreis von 2,8 m, 6 s verflucht und 3 s verwundbar.', t: [0.34, 0.1, 0.3], anim: 'castGround', range: 9, stamina: 22, aim: 'point', tags: ['aoe'], hits: [hit({ shape: circle(2.8), origin: 'aim', damage: 1.65, heavy: true, poise: 34, status: [st('curse', 6), st('vulnerable', 3)], fx: 'cursed_chapter' })] } }),
);

// Einfache Schläge ohne Klassenbindung (Begleiter, Beschwörungen).
const basic = (n: 1 | 2 | 3, damage: number, anim: AnimClip) => ability({ id: `basic_light${n}`, name: 'Angriff', desc: 'Leichter Angriff.', slot: 'light', cooldown: 0, energy: 0, windup: 0.14, active: 0.12, recover: 0.26, hasted: true, anim, move: 0.25, lunge: 0.7, range: 2.6, next: `basic_light${(n % 3) + 1}`, hits: [hit({ shape: cone(2.7, 2.2), damage, knockback: 0.25 })], tags: ['light', 'melee'] });
reg(Abilities, basic(1, 1, 'attack1'), basic(2, 1.05, 'attack2'), basic(3, 1.5, 'attack3'),
  ability({ id: 'basic_heavy', name: 'Schwerer Angriff', desc: 'Wuchtiger Schlag.', slot: 'heavy', cooldown: 0.8, energy: 0, stamina: 22, windup: 0.34, active: 0.14, recover: 0.36, anim: 'heavy', lunge: 1.2, range: 3, hits: [hit({ shape: cone(3.2, 1.9), damage: 2.4, heavy: true, knockback: 1.4, poise: 45 })], tags: ['heavy', 'melee'] }));
