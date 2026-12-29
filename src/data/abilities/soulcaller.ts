/** Fähigkeiten des Seelenrufers: Geister, Bindungen, Heilung und Flüche. */
import type { AbilityCtx } from '../../contracts/defs';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist, dist2 } from '../../core/math';
import { applyHit } from '../../sim/combat/actions';
import { stagger } from '../../sim/combat/damage';
import { reviveActor } from '../../sim/combat/downed';
import { fv, mulEffects } from '../../sim/combat/effects';
import { alliesNear, away, burst, callSpirit, field, giveEnergy, grantShield, partnerOf, pickAlly, woundedMate, pickFoe, spiritsOf, foesNear } from '../../sim/combat/kit';
import { Abilities, reg } from '../../sim/registry';
import { ability, circle, cone, grow, hit, shoot, st, ultimate } from './build';

/** Alle Heilboni des Rufers für dieses Ziel. */
const healFactor = (w: World, a: Actor, t: Actor) => a.stats.healPower * mulEffects(w, a, 'healing', { target: t });
/** Heilung einer Fähigkeit. Mit `c_overflow` wird ein Teil des Überschusses zum Schild. */
function mend(w: World, a: Actor, t: Actor, amount: number): number {
  const keep = fv(a, 'c_overflow') / 100;
  const full = keep ? amount * healFactor(w, a, t) * (w.has(t, 'curse') ? 0.5 : 1) : 0;
  const healed = w.heal(a, t, amount);
  if (full - healed > 0.5) grantShield(w, a, t, (full - healed) * keep, 6);
  return healed;
}
/** Kein Ziel gefunden: Kosten zurück, nur 1 s Abklingzeit. */
function fizzle({ w, a, def }: AbilityCtx) {
  giveEnergy(a, a.mem.cost?.energy ?? 0); a.cooldowns[def.id] = Math.min(1, a.cooldowns[def.id] ?? 1);
  w.emit({ type: 'denied', playerId: a.id, reason: 'range' });
}
/** Zählt volle Intervalle einer Zone; true, sobald ein neues voll ist. */
function due(z: Zone, every: number): boolean {
  const n = Math.floor((z.t - z.arm) / every + 1e-6);
  if (n <= (z.mem.n ?? 0)) return false;
  z.mem.n = n; return true;
}
const beam = (w: World, fx: string, a: Actor, b: Actor) => w.emit({ type: 'fx', fx, x: a.x, z: a.z, x2: b.x, z2: b.z, r: 1, element: 'spirit' });
const around = (i: number, n: number, r: number, x: number, z: number, rot = 0) => ({ x: x + Math.sin(rot + (i / n) * Math.PI * 2) * r, z: z + Math.cos(rot + (i / n) * Math.PI * 2) * r });
/** Nächster gefallener Held in Reichweite, Anwesende vor Getrennten. */
const fallen = (w: World, a: Actor, r: number) =>
  w.heroes.filter((h) => h.id !== a.id && h.downed && !h.dead && dist(a.x, a.z, h.x, h.z) <= r).sort((x, y) => Number(!!x.mem.absent) - Number(!!y.mem.absent) || dist2(a.x, a.z, x.x, x.z) - dist2(a.x, a.z, y.x, y.z))[0];

/** Hält den Fortschritt einer Wiederbelebung, der sonst sofort verfiele. */
function holdRevive(w: World, a: Actor, t: Actor) {
  let level = t.revive;
  field(w, a, { look: 'life_thread', element: 'spirit', x: t.x, z: t.z, r: 1.2, life: 12, followId: t.id, onTick: (_w, z) => {
    if (!t.downed || t.dead) { z.mem.done = true; return; }
    level = t.revive = Math.max(level, t.revive);
  } });
}

function lifeReturn(c: AbilityCtx) {
  const { w, a } = c, down = fallen(w, a, c.def.range);
  if (down) {
    beam(w, 'life_return', a, down); down.revive += 0.5;
    // Der gehaltene Stand schwankt um einen Tick Verfall.
    if (down.revive >= 0.99) reviveActor(w, down, a.id); else holdRevive(w, a, down);
    return;
  }
  const t = pickAlly(c), amount = (h: Actor) => h.stats.maxHp * 0.22 + a.stats.power * 1.2, leap = fv(a, 'c_return_leap') / 100;
  beam(w, 'life_return', a, t); mend(w, a, t, amount(t));
  if (!leap) return;
  const next = alliesNear(w, a, a.x, a.z, c.def.range).filter((h) => h.id !== t.id && h.hp < h.stats.maxHp && !away(w, h)).sort((x, y) => x.hp / x.stats.maxHp - y.hp / y.stats.maxHp)[0];
  if (next) { beam(w, 'life_return', t, next); mend(w, a, next, amount(next) * leap); }
}

function soulBind(c: AbilityCtx) {
  const { w, a, def } = c, t = pickFoe(c);
  if (!t) return fizzle(c);
  const near = foesNear(w, a, t.x, t.z, 8 * grow(c), (b) => b.id !== t.id).sort((x, y) => dist2(x.x, x.z, t.x, t.z) - dist2(y.x, y.z, t.x, t.z) || x.id - y.id);
  const group = [t, ...near.slice(0, fv(a, 'c_bind_chain') ? 2 : 1)];
  beam(w, 'soul_bind', a, t);
  for (const e of group) w.damage(a, e, { amount: 1.6, element: 'spirit', poise: 16, tags: def.tags, ability: def.id });
  const alive = group.filter((e) => w.isAlive(e));
  if (alive.length === 1) { w.status(alive[0]!, 'vulnerable', 4, { src: a }); return; }
  // Jeder gibt seinen Anteil an den Nächsten weiter; zu zweit ist das die beidseitige Bindung.
  alive.forEach((e, i) => {
    const next = alive[(i + 1) % alive.length]!;
    beam(w, 'soul_link', e, next);
    w.status(e, 'soulbind', 8, { src: a, linkId: next.id, value: 0.4 + fv(a, 'c_bind_depth') / 100 });
    if (fv(a, 'c_storm_bind')) w.status(e, 'shock', 5, { src: a });
  });
}

function spiritGuardian(c: AbilityCtx) {
  const { w, a, def, aimX, aimZ } = c, more = fv(a, 'c_twin_guard'), r = 4 * grow(c), swarm = fv(a, 'c_swarm') > 0;
  let x = aimX, z = aimZ, guard: Actor | null = null;
  if (swarm) {
    // Wie beim Wächter: Ein neuer Ruf löst die alte Schar ab.
    for (const s of spiritsOf(w, a)) if (s.mem.c_swarm) s.mem.life = 0;
    for (let i = 0, n = 3 + more; i < n; i++) { const p = around(i, n, 1.3, aimX, aimZ); callSpirit(w, a, 'lost_soul', p.x, p.z, { life: 12, power: 0.45 }).mem.c_swarm = true; }
  } else { guard = callSpirit(w, a, 'spirit_guard', aimX, aimZ, { life: 20, max: 1 + more, power: 0.8 }); x = guard.x; z = guard.z; }
  w.emit({ type: 'shake', x, z, power: 0.25 });
  for (const t of burst(w, a, x, z, r, { amount: 1.6, element: 'spirit', knockback: 0.4, poise: 26, tags: def.tags, ability: def.id }, 'spirit_arrival')) if (guard) w.status(t, 'taunt', 2, { src: guard });
}

function lament({ w, a, def, aim, aimX, aimZ }: AbilityCtx) {
  const round = fv(a, 'c_lament_round') > 0;
  const list = applyHit(w, a, def, hit({
    shape: round ? circle(5) : cone(6, 1.7), damage: 3.8, element: 'shadow', poise: 45, knockback: 0.3, fx: round ? 'lament_round' : 'lament',
    status: [st('weaken', 5), round ? st('curse', 5) : st('silence', 2)],
  }), aim, aimX, aimZ);
  for (const t of list) {
    if (!w.isAlive(t) || t.boss) continue;
    // Ausholende Gegner verlieren den Angriff, auch wenn ihre Haltung noch steht.
    if (!t.mem.armored && t.action?.phase === 'windup') stagger(w, t);
  }
}

function soulWell(c: AbilityCtx) {
  const { w, a, aimX, aimZ } = c, might = fv(a, 'c_well_might');
  field(w, a, {
    look: 'soul_well', element: 'spirit', x: aimX, z: aimZ, r: 4.5 * grow(c), life: 8, tags: ['protect'],
    onTick: (_w, z) => {
      if (z.shape.k !== 'circle') return;
      const inside = alliesNear(w, a, z.x, z.z, z.shape.r), beat = due(z, 0.5);
      for (const h of inside) {
        if (beat) { mend(w, a, h, h.stats.maxHp * 0.015); giveEnergy(h, 2); }
        if (might) w.status(h, 'empower', might, { src: a });
      }
    },
  });
}

function graveGrasp(c: AbilityCtx) {
  const { w, a, def, aimX: x, aimZ: z } = c, r = 3.2 * grow(c), strikes = 4 + fv(a, 'c_grasp_more');
  burst(w, a, x, z, r, { amount: 2, element: 'spirit', poise: 24, tags: def.tags, ability: def.id, status: [st('root', 1.8), st('curse', 5)] }, 'grave_grasp');
  field(w, a, { look: 'grave_hands', element: 'spirit', x, z, r, life: strikes * 0.5, onTick: (_w, f) => {
    if (due(f, 0.5)) burst(w, a, x, z, r, { amount: 0.6, element: 'spirit', poise: 3, tags: def.tags, ability: def.id });
  } });
}

function soulExchange(c: AbilityCtx) {
  const { w, a, def } = c, r = 5 * grow(c); let sum = 0;
  a.hp = Math.max(1, a.hp * 0.85);
  w.emit({ type: 'fx', fx: 'soul_exchange', x: a.x, z: a.z, r, element: 'spirit' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 });
  for (const t of foesNear(w, a, a.x, a.z, r)) sum += w.damage(a, t, { amount: 4.8, element: 'spirit', knockback: 0.8, poise: 32, tags: def.tags, ability: def.id });
  const p = woundedMate(w, a, 14);
  if (p && sum > 0 && w.isAlive(p)) { beam(w, 'life_return', a, p); mend(w, a, p, Math.min(sum * 0.5, (p.stats.maxHp * 0.3) / healFactor(w, a, p))); }
}

function soulSpark(c: AbilityCtx) {
  const { w, a } = c, heal = fv(a, 'c_spark_mend') / 100, foe = pickFoe(c);
  shoot(c, {
    look: 'soul_spark', amount: heal ? 1.9 : 2.3, targetId: foe?.id ?? 0, speed: 16, range: 14, radius: 0.4, homing: 8, poise: 14,
    onHit: (_w, _p, t) => {
      giveEnergy(a, 14 + fv(a, 'c_spark_gift'));
      const p = partnerOf(w, a); if (p) giveEnergy(p, 6 + fv(a, 'c_spark_gift_ally'));
      if (heal && w.isAlive(a)) { const h = pickAlly({ ...c, target: null }, 14); beam(w, 'soul_return', t, h); mend(w, a, h, h.stats.maxHp * heal); }
    },
  });
}

function armyOfLost(c: AbilityCtx) {
  const { w, a, def, aim } = c, x = a.x, z = a.z, souls = 6;
  w.emit({ type: 'shake', x, z, power: 0.7 });
  burst(w, a, x, z, 5 * grow(c), { amount: 3, element: 'spirit', knockback: 1.2, poise: 45, tags: def.tags, ability: def.id }, 'army_of_lost');
  // Als Zone, damit eine Unterbrechung oder Rolle die übrigen Seelen nicht verschluckt.
  field(w, a, { look: 'open_graves', element: 'spirit', x, z, r: 3, life: 1, onTick: (_w, f) => {
    if (!due(f, 1 / souls)) return;
    const p = around(f.mem.n, souls, 2.4, x, z, aim); callSpirit(w, a, 'lost_soul', p.x, p.z, { life: 12, power: 0.65 });
    w.emit({ type: 'fx', fx: 'soul_rise', x: p.x, z: p.z, r: 1.2, element: 'spirit' });
  } });
}

function requiem(c: AbilityCtx) {
  const { w, a, def } = c, r = 12 * grow(c);
  w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 });
  for (const h of alliesNear(w, a, a.x, a.z, r)) mend(w, a, h, h.stats.maxHp * 0.5);
  const down = fallen(w, a, r);
  if (down) { beam(w, 'life_return', a, down); reviveActor(w, down, a.id, 0.6); }
  burst(w, a, a.x, a.z, r, { amount: 8, element: 'spirit', heavy: true, knockback: 1.4, poise: 70, tags: def.tags, ability: def.id, status: [st('weaken', 5)] }, 'requiem');
}

reg(Abilities,
  ability({ id: 'soul_spark', name: 'Seelenfunke', desc: 'Ein zielsuchender Funke verursacht 230 % Geistschaden. Trifft er, erhältst du 14 Energie und der nächste Gefährte 6.',
    classId: 'soulcaller', element: 'spirit', cooldown: 3, energy: 0, windup: 0.12, active: 0.06, recover: 0.18, anim: 'cast', move: 0.5, range: 11, tags: ['ranged', 'spirit'], onActive: soulSpark }),
  ability({ id: 'spirit_guardian', name: 'Geisterwächter', desc: 'Du rufst für 20 s einen Geisterwächter, höchstens einen zugleich. Bei seiner Ankunft erleiden Gegner im Umkreis von 4 m 160 % Geistschaden. Alle außer Bossen und Zwischengegnern greifen dann 2 s lang ihn an.',
    classId: 'soulcaller', element: 'spirit', cooldown: 14, energy: 35, windup: 0.26, active: 0.1, recover: 0.26, anim: 'summon', aim: 'point', range: 7, tags: ['summon', 'aoe'], onActive: spiritGuardian }),
  ability({ id: 'soul_bind', name: 'Seelenbindung', desc: 'Du verbindest das Ziel 8 s lang mit dem nächsten Gegner im Umkreis von 8 m. Beide erleiden 160 % Geistschaden und teilen 40 % von allem weiteren Schaden. Ohne zweiten Gegner erleidet das Ziel 4 s lang 25 % mehr Schaden.',
    classId: 'soulcaller', element: 'spirit', cooldown: 12, energy: 20, windup: 0.18, active: 0.08, recover: 0.22, anim: 'cast', aim: 'target', move: 0.3, range: 11, tags: ['ranged', 'spirit'], onActive: soulBind }),
  ability({ id: 'life_return', name: 'Lebensrückgabe', desc: 'Du heilst den gewählten Helden im Umkreis von 14 m, sonst den am schwersten verletzten. Er erhält 22 % seines Lebens plus 120 % deiner Kraft. Liegt ein Gefährte am Boden, richtest du ihn stattdessen zu 50 % auf. Dieser Fortschritt bleibt 12 s lang erhalten.',
    classId: 'soulcaller', element: 'spirit', cooldown: 10, energy: 35, windup: 0.22, active: 0.08, recover: 0.22, anim: 'castUp', aim: 'target', move: 0.4, range: 14, tags: ['heal'], onActive: lifeReturn }),
  ability({ id: 'lament', name: 'Klagelied', desc: 'Dein Schrei trifft alle Gegner in einem Kegel von 6 m. Sie erleiden 380 % Schattenschaden, sind 5 s lang geschwächt und können 2 s lang keine Magie wirken. Wer gerade ausholt, wird unterbrochen. Bosse und Zwischengegner verstummen nicht, und besonders standfeste Angriffe laufen weiter.',
    classId: 'soulcaller', element: 'shadow', cooldown: 9, energy: 25, windup: 0.18, active: 0.12, recover: 0.24, anim: 'shout', range: 6, tags: ['aoe'], onActive: lament }),
  ability({ id: 'soul_well', name: 'Seelenbrunnen', desc: 'Du öffnest am Zielpunkt für 8 s einen Brunnen mit 4,5 m Radius. Du und Gefährten darin erhaltet je Sekunde 3 % Leben und 4 Energie.',
    classId: 'soulcaller', element: 'spirit', cooldown: 18, energy: 35, windup: 0.24, active: 0.1, recover: 0.24, anim: 'castGround', aim: 'point', range: 8, tags: ['protect', 'heal'], onActive: soulWell }),
  ability({ id: 'grave_grasp', name: 'Griff der Gräber', desc: 'Totenhände brechen am Zielpunkt aus dem Boden und verursachen 200 % Geistschaden im Umkreis von 3,2 m. Gegner sind 1,8 s lang festgesetzt und 5 s lang verflucht. Danach schlagen die Hände 2 s lang noch viermal mit je 60 % zu.',
    classId: 'soulcaller', element: 'spirit', cooldown: 12, energy: 30, windup: 0.26, active: 0.1, recover: 0.26, anim: 'castGround', aim: 'point', range: 9, tags: ['aoe'], onActive: graveGrasp }),
  ability({ id: 'soul_exchange', name: 'Seelentausch', desc: 'Du opferst 15 % deines aktuellen Lebens und verursachst 480 % Geistschaden im Umkreis von 5 m. Die Hälfte des verursachten Schadens heilt den am stärksten verletzten Gefährten im Umkreis von 14 m, höchstens um 30 % seines Lebens.',
    classId: 'soulcaller', element: 'spirit', cooldown: 14, energy: 0, windup: 0.28, active: 0.12, recover: 0.28, anim: 'channel', aim: 'self', range: 4.5, tags: ['aoe', 'heal'], onActive: soulExchange }),

  ultimate({ id: 'army_of_lost', name: 'Armee der Verlorenen', desc: 'Der Boden bricht auf und verursacht 300 % Geistschaden im Umkreis von 5 m. Innerhalb von 1 s steigen sechs Verlorene Seelen heraus und kämpfen 12 s lang für dich.',
    classId: 'soulcaller', element: 'spirit', windup: 0.42, active: 0.2, recover: 0.35, anim: 'summon', aim: 'self', move: 0.35, range: 8, tags: ['summon', 'aoe'], onActive: armyOfLost }),
  ultimate({ id: 'requiem', name: 'Requiem', desc: 'Dein Lied erklingt im Umkreis von 12 m. Du und Gefährten erhaltet 50 % eures maximalen Lebens, und ein Gefährte am Boden steht sofort mit 60 % wieder auf. Gegner erleiden als schweren Treffer 800 % Geistschaden und sind 5 s lang geschwächt.',
    classId: 'soulcaller', element: 'spirit', windup: 0.55, active: 0.25, recover: 0.4, anim: 'castUp', aim: 'self', range: 10, tags: ['aoe', 'heavy', 'heal'], onActive: requiem }),
);
