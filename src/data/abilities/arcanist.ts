/** Fähigkeiten des Arkanisten: Geschosse, Frost, Leere, Feuer und Blitz. */
import type { AbilityCtx } from '../../contracts/defs';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, clamp, dist, dist2 } from '../../core/math';
import { Abilities, reg } from '../../sim/registry';
import { cooldownOf } from '../../sim/combat/actions';
import type { DamageSpec } from '../../sim/combat/damage';
import { fv } from '../../sim/combat/effects';
import { blink, burst, field, pickFoe } from '../../sim/combat/kit';
import { stacksOf } from '../../sim/combat/status';
import { inside } from '../../sim/combat/zones';
import { ability, circle, grow, hit, pulse, shoot, st, ultimate } from './build';

/** Verstärkung durch „Vierte Wahrheit“ (Effekt a_surge) für die gerade laufende Aktion. */
const surge = (c: AbilityCtx) => (c.a.action && c.a.mem.a_surged === c.a.action ? 1 + fv(c.a, 'a_surge') / 100 : 1);
const dmg = (c: AbilityCtx, amount: number, o: Partial<DamageSpec> = {}): DamageSpec => ({ amount: amount * surge(c), element: c.def.element, tags: c.def.tags, ability: c.def.id, ...o });
/** Takt innerhalb einer Zone: true, sobald Impuls Nummer `first`, `first`+1 … (höchstens `last`) fällig ist. */
function beat(z: Zone, key: string, every: number, first: number, last: number): boolean {
  const n = (z.mem[key] as number | undefined) ?? first;
  if (n > last || z.t < n * every) return false;
  z.mem[key] = n + 1; return true;
}
/** Gegner im Umkreis, nächster zuerst. */
const foesNear = (w: World, a: Actor, x: number, z: number, r: number) =>
  w.query(x, z, r, (b) => b.team !== a.team).sort((p, q) => dist2(p.x, p.z, x, z) - dist2(q.x, q.z, x, z) || p.id - q.id);

// ------------------------------------------------------------ Arkane Geschosse
const MISSILES = 5, VOLLEY = 0.4;
function missile(c: AbilityCtx, i: number) {
  const { w, a } = c, first = pickFoe(c), side = (i % 2 ? 1 : -1) * (0.25 + 0.12 * i);
  const list = first ? [first, ...foesNear(w, a, first.x, first.z, 6).filter((b) => b !== first)] : [], t = list[i % Math.max(1, list.length)];
  // Aus nächster Nähe weniger auffächern, damit die Geschosse ihr Ziel nicht umkreisen.
  const d = t ? dist(a.x, a.z, t.x, t.z) : 6, dir = (t ? angleTo(a.x, a.z, t.x, t.z) : c.aim) + side * (t ? clamp(d / 6, 0.1, 1) : 0.4);
  shoot(c, { look: 'arcane_missile', amount: 0.75 * surge(c), dir, targetId: t?.id ?? 0, speed: 16, range: 15, homing: t ? 13 : 0, poise: 7, knockback: 0.1 });
}
function lance(c: AbilityCtx) {
  shoot(c, { look: 'arcane_comet', amount: 3.8 * surge(c), speed: 15, range: 13, radius: 0.9, pierce: 99, heavy: true, knockback: 0.8, poise: 36 });
  c.w.emit({ type: 'shake', x: c.a.x, z: c.a.z, power: 0.25 });
  c.a.action!.active = 0.12; // ein Wurf statt einer Salve
}

// ------------------------------------------------------------ Frostnova
const NOVA = 2.4, NOVA_R = 4.5, NOVA_REACH = 9;
function novaPoint(c: AbilityCtx): { x: number; z: number } {
  const { a } = c; if (!fv(a, 'a_nova_far')) return { x: a.x, z: a.z };
  const dir = angleTo(a.x, a.z, c.aimX, c.aimZ), d = Math.min(NOVA_REACH, dist(a.x, a.z, c.aimX, c.aimZ));
  return { x: a.x + Math.sin(dir) * d, z: a.z + Math.cos(dir) * d };
}
function frostNova(c: AbilityCtx) {
  const { w, a } = c, { x, z } = novaPoint(c), r = NOVA_R * grow(c), echo = fv(a, 'a_nova_echo') / 100;
  burst(w, a, x, z, r, dmg(c, NOVA, { knockback: 0.3, poise: 22, status: [st('freeze', 1.6)] }), 'frost_nova');
  w.emit({ type: 'shake', x, z, power: 0.25 });
  if (echo > 0) field(w, a, {
    look: 'frost_echo', element: 'ice', x, z, r, arm: 2, life: 0.05, spec: dmg(c, NOVA * echo, { poise: 14, status: [st('chill', 4, 2)] }),
    onArm: (w2, f) => w2.emit({ type: 'fx', fx: 'frost_nova', x: f.x, z: f.z, r, element: 'ice' }),
  });
}

// ------------------------------------------------------------ Riss der Leere
function voidRift(c: AbilityCtx) {
  const { w, a } = c, r = 4.5 * grow(c), end = dmg(c, 1.4, { poise: 20, knockback: -0.3 }), hungry = fv(a, 'a_hungry') / 100;
  field(w, a, {
    look: 'void_rift', element: 'shadow', x: c.aimX, z: c.aimZ, r, life: 2.5, tags: ['pull'], pull: 7, every: 0.5, spec: dmg(c, 0.35, { poise: 3 }),
    onEnd: (w2, f) => {
      const n = Math.min(6, inside(w2, f, false).length);
      burst(w2, a, f.x, f.z, r, { ...end, amount: end.amount * (1 + hungry * n) }, 'void_implosion');
      w2.emit({ type: 'shake', x: f.x, z: f.z, power: 0.3 });
    },
  });
}

// ------------------------------------------------------------ Kettenblitz
function chainBolt(c: AbilityCtx) {
  const { w, a } = c, first = pickFoe(c), seen = new Set<number>(), jumps = 4 + fv(a, 'chain_jumps'), reach = 6 * grow(c);
  if (!first) { w.emit({ type: 'fx', fx: 'chain_lightning', x: a.x, z: a.z, x2: a.x + Math.sin(c.aim) * 5, z2: a.z + Math.cos(c.aim) * 5, r: 1, element: 'lightning' }); return; }
  let from: { x: number; z: number } = a, t: Actor | undefined = first, amount = 2.2;
  for (let i = 0; t && i <= jumps; i++) {
    seen.add(t.id);
    w.emit({ type: 'fx', fx: 'chain_lightning', x: from.x, z: from.z, x2: t.x, z2: t.z, r: 1, element: 'lightning' });
    // Schock erst nach dem Treffer, damit nur vorher elektrisierte Ziele zusätzlich überspringen. Ein Schild schützt nicht davor.
    const shield = t.shield, struck = w.damage(a, t, dmg(c, amount, { poise: 16, x: from.x, z: from.z })) > 0 || t.shield < shield;
    if (struck) w.status(t, 'shock', 5, { src: a });
    from = t; amount *= 0.85;
    t = foesNear(w, a, from.x, from.z, reach).find((b) => !seen.has(b.id));
  }
}

// ------------------------------------------------------------ Phasenschritt
function phaseStep(c: AbilityCtx) {
  const { w, a } = c, i = a.intent, dir = Math.hypot(i.mx, i.mz) > 0.1 ? Math.atan2(i.mx, i.mz) : c.aim, r = 2.8 * grow(c);
  w.status(a, 'invulnerable', 0.3, { src: a });
  burst(w, a, a.x, a.z, r, dmg(c, 1.8, { knockback: 0.9, poise: 26 }), 'phase_burst');
  blink(w, a, a.x + Math.sin(dir) * 6.5, a.z + Math.cos(dir) * 6.5);
  if (fv(a, 'a_twin_step')) spendCharge(c);
}
/** Zwei Ladungen, eine Aufladung nach der anderen. mem.a_step = Restzeit der laufenden Aufladung (siehe Effekt a_twin_step). */
function spendCharge({ a, def }: AbilityCtx) {
  if (a.mem.a_step === undefined) { a.mem.a_step = cooldownOf(a, def); delete a.cooldowns[def.id]; }
  else { a.cooldowns[def.id] = a.mem.a_step; a.mem.a_stepEmpty = true; }
}

// ------------------------------------------------------------ Himmelsriss
function skyTear(c: AbilityCtx) {
  const { w, a } = c, bolt = dmg(c, 0.7, { poise: 12 });
  field(w, a, {
    look: 'sky_tear', element: 'lightning', x: c.aimX, z: c.aimZ, r: 5 * grow(c), life: 5, tags: ['rain'],
    onTick: (w2, f) => {
      if (beat(f, 'rain', 0.5, 0, 9)) for (const e of inside(w2, f, false)) w2.status(e, 'wet', 1.5, { src: a });
      if (!beat(f, 'strike', 0.6, 1, 8)) return;
      const list = inside(w2, f, false); if (!list.length) return;
      const e = w2.rng.pick(list);
      w2.emit({ type: 'fx', fx: 'lightning_strike', x: e.x, z: e.z, r: 1.2, element: 'lightning' });
      w2.damage(a, e, { ...bolt, x: e.x, z: e.z });
    },
  });
}

// ------------------------------------------------------------ Sternenfall
interface Meteor { x: number; z: number; r: number; amount: number; delay: number; burn: number; ground: boolean }
function meteor(c: AbilityCtx, m: Meteor) {
  const { w, a, def } = c, ground = dmg(c, 0.15, { poise: 2, tags: ['fire'] });
  field(w, a, {
    look: 'meteor', element: 'fire', x: m.x, z: m.z, r: m.r, arm: m.delay, life: 0.05,
    spec: dmg(c, m.amount, { heavy: true, knockback: 1.2, poise: 55, status: [st('burn', 4, m.burn)] }),
    onArm: (w2, f) => {
      w2.emit({ type: 'fx', fx: 'meteor_impact', x: f.x, z: f.z, r: m.r, element: def.element }); w2.emit({ type: 'shake', x: f.x, z: f.z, power: m.ground ? 0.7 : 0.4 });
      if (m.ground) field(w2, a, { look: 'burning_ground', element: 'fire', x: f.x, z: f.z, r: m.r * 0.75, life: 3, every: 0.5, tags: ['fire'], spec: ground });
    },
  });
}
function starfall(c: AbilityCtx) {
  const g = grow(c), { aimX: x, aimZ: z } = c;
  if (!fv(c.a, 'a_split')) { meteor(c, { x, z, r: 4 * g, amount: 4.5, delay: 1.1, burn: 3, ground: true }); return; }
  const foes = foesNear(c.w, c.a, x, z, 5 * g);
  for (let i = 0; i < 3; i++) {
    const an = c.aim + (i * Math.PI * 2) / 3, p = foes[i % Math.max(1, foes.length)] ?? { x: x + Math.sin(an) * 2, z: z + Math.cos(an) * 2 };
    meteor(c, { x: p.x, z: p.z, r: 3 * g, amount: 1.8, delay: 1.1 + i * 0.25, burn: 1, ground: false });
  }
}

reg(Abilities,
  ability({ id: 'arcane_missiles', name: 'Arkane Geschosse', desc: 'Fünf suchende Geschosse lösen sich nacheinander aus deiner Hand, je 75 % arkaner Schaden. Stehen mehrere Gegner beisammen, verteilen sie sich.',
    classId: 'arcanist', element: 'arcane', cooldown: 6, energy: 22, windup: 0.1, active: VOLLEY, recover: 0.12, anim: 'cast', move: 0.4, range: 11, dodgeCancel: true, tags: ['ranged', 'arcane'],
    onActive: (c) => { if (fv(c.a, 'a_lance')) lance(c); },
    onTick: (c, t) => { if (!fv(c.a, 'a_lance') && pulse(c, t, MISSILES, VOLLEY)) missile(c, c.a.action!.hit - 1); } }),
  ability({ id: 'frost_nova', name: 'Frostnova', desc: 'Eis bricht im Umkreis von 4,5 m aus dem Boden: 240 % Eisschaden, Getroffene gefrieren für 1,6 s.',
    classId: 'arcanist', element: 'ice', cooldown: 12, energy: 30, windup: 0.14, active: 0.08, recover: 0.18, anim: 'castGround', aim: 'self', range: 4.5, tags: ['aoe', 'frost'],
    onStart: (c) => { if (fv(c.a, 'a_nova_far')) c.a.facing = c.a.action!.aim = angleTo(c.a.x, c.a.z, c.aimX, c.aimZ); }, onActive: frostNova }),
  ability({ id: 'void_rift', name: 'Riss der Leere', desc: 'Reißt am Zielpunkt 2,5 s lang einen Riss von 4,5 m Umkreis auf, der Gegner in seine Mitte zieht: alle 0,5 s 35 % Schattenschaden. Dann stürzt er ein und richtet 140 % Schaden an.',
    classId: 'arcanist', element: 'shadow', cooldown: 14, energy: 35, windup: 0.2, active: 0.08, recover: 0.18, anim: 'cast', aim: 'point', range: 10, tags: ['pull', 'shadow'], onActive: voidRift }),
  ability({ id: 'flame_circle', name: 'Flammenkreis', desc: 'Zeichnet am Zielpunkt einen Feuerkreis von 3,2 m Umkreis, der 5 s brennt: alle 0,5 s 25 % Feuerschaden, dazu jede Sekunde ein Stapel Verbrennung.',
    classId: 'arcanist', element: 'fire', cooldown: 12, energy: 30, windup: 0.16, active: 0.08, recover: 0.18, anim: 'castGround', aim: 'point', range: 9, tags: ['fire', 'aoe'],
    onActive: (c) => {
      const { w, a } = c, own = fv(a, 'a_mantle') > 0;
      field(w, a, {
        look: own ? 'flame_mantle' : 'flame_circle', element: 'fire', x: own ? a.x : c.aimX, z: own ? a.z : c.aimZ, r: 3.2 * grow(c), life: 5, every: 0.5, followId: own ? a.id : 0, tags: ['fire'], spec: dmg(c, 0.25, { poise: 3 }),
        onTick: (w2, f) => { if (beat(f, 'ignite', 1, 0, 4)) for (const e of inside(w2, f, false)) w2.status(e, 'burn', 2, { src: a }); },
      });
    } }),
  ability({ id: 'chain_lightning', name: 'Kettenblitz', desc: 'Ein Blitz schlägt mit 220 % Schaden ein und springt auf bis zu 4 weitere Gegner im Umkreis von 6 m über, je Sprung 15 % schwächer. Getroffene sind 5 s elektrisiert.',
    classId: 'arcanist', element: 'lightning', cooldown: 7, energy: 25, windup: 0.12, active: 0.06, recover: 0.18, anim: 'cast', move: 0.3, aim: 'target', range: 10, tags: ['ranged', 'lightning'], onActive: chainBolt }),
  ability({ id: 'phase_step', name: 'Phasenschritt', desc: 'Du trittst 6,5 m weit durch den Raum, in Bewegungs- oder Zielrichtung, und bist 0,3 s unverwundbar. Wo du standest, birst die Luft: 180 % arkaner Schaden im Umkreis von 2,8 m.',
    classId: 'arcanist', element: 'arcane', cooldown: 9, energy: 15, windup: 0.08, active: 0.06, recover: 0.15, anim: 'dash', move: 0, range: 6.5, tags: ['aoe', 'arcane'], onActive: phaseStep }),
  ability({ id: 'sky_tear', name: 'Himmelsriss', desc: 'Der Himmel über dem Zielpunkt bricht auf. 5 s lang durchnässt Regen alle Gegner im Umkreis von 5 m, alle 0,6 s fährt ein Blitz mit 70 % Schaden in einen von ihnen.',
    classId: 'arcanist', element: 'lightning', cooldown: 16, energy: 35, windup: 0.26, active: 0.1, recover: 0.26, anim: 'castUp', aim: 'point', range: 10, tags: ['lightning', 'storm'], onActive: skyTear }),
  ability({ id: 'starfall', name: 'Sternenfall', desc: 'Nach 1,1 s stürzt ein Stern auf den Zielpunkt: schwerer Treffer mit 450 % Feuerschaden im Umkreis von 4 m und drei Stapel Verbrennung. Der Krater glüht 3 s nach: alle 0,5 s 15 % Schaden im Umkreis von 3 m.',
    classId: 'arcanist', element: 'fire', cooldown: 16, energy: 45, windup: 0.3, active: 0.1, recover: 0.28, anim: 'castUp', aim: 'point', range: 11, tags: ['aoe', 'heavy', 'fire'], onActive: starfall }),

  // ---------------------------------------------------------- Ultimates
  ultimate({ id: 'eclipse_nova', name: 'Eclipse', desc: 'Du verdunkelst die Sonne. 0,8 s lang zerrt die Finsternis alles im Umkreis von 9 m heran, dann zerreißt sie: schwerer Treffer mit 1700 % arkanem Schaden im Umkreis von 7,5 m, Getroffene sind 5 s geschwächt.',
    classId: 'arcanist', element: 'arcane', windup: 0.6, active: 0.86, recover: 0.4, anim: 'castUp', move: 0, aim: 'self', range: 7.5, tags: ['aoe', 'heavy', 'arcane'],
    hits: [hit({ at: 0.8, shape: circle(7.5), damage: 17, heavy: true, knockback: 1.6, poise: 100, status: [st('weaken', 5)], fx: 'eclipse_nova' })],
    onActive: (c) => { c.w.emit({ type: 'fx', fx: 'eclipse_gather', x: c.a.x, z: c.a.z, r: 9 * grow(c), element: 'shadow' }); c.w.emit({ type: 'shake', x: c.a.x, z: c.a.z, power: 0.5 }); },
    onTick: (c, t, dt) => {
      const { w, a } = c; if (t >= 0.8) return;
      for (const e of w.query(a.x, a.z, 9 * grow(c), (b) => b.team !== a.team)) if (dist(e.x, e.z, a.x, a.z) > 1.6) w.push(e, angleTo(e.x, e.z, a.x, a.z), 10 * dt);
    },
    onEnd: (c) => c.w.emit({ type: 'shake', x: c.a.x, z: c.a.z, power: 1 }) }),
  ultimate({ id: 'absolute_zero', name: 'Stillstand', desc: 'Ein Schneesturm von 7 m Umkreis folgt dir 6 s lang: alle 0,5 s 90 % Eisschaden und Unterkühlung. Dann steht die Zeit still: 600 % Eisschaden, und alles gefriert für 2,5 s.',
    classId: 'arcanist', element: 'ice', windup: 0.4, active: 0.2, recover: 0.35, anim: 'castUp', aim: 'self', range: 7, tags: ['aoe', 'frost'],
    onActive: (c) => {
      const { w, a } = c, r = 7 * grow(c), tick = dmg(c, 0.9, { poise: 4 }), end = dmg(c, 6, { poise: 50, status: [st('freeze', 2.5)] });
      w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 });
      field(w, a, {
        look: 'blizzard', element: 'ice', x: a.x, z: a.z, r, life: 6, followId: a.id, tags: ['frost'],
        onTick: (w2, f) => {
          if (!beat(f, 'gust', 0.5, 0, 11)) return;
          for (const e of inside(w2, f, false)) {
            w2.damage(a, e, { ...tick, x: f.x, z: f.z });
            // Höchstens drei Stapel (bei Nässe zählt jeder doppelt): Das Einfrieren bleibt dem Finale vorbehalten und nutzt sich vorher nicht ab.
            if (w2.isAlive(e)) w2.status(e, 'chill', 2, { src: a, stacks: stacksOf(e, 'chill') >= (w2.has(e, 'wet') ? 2 : 3) ? 0 : 1 });
          }
        },
        onEnd: (w2, f) => { burst(w2, a, f.x, f.z, r, end, 'absolute_zero'); w2.emit({ type: 'shake', x: f.x, z: f.z, power: 1 }); },
      });
    } }),
);
