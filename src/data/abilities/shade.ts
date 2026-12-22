/** Fähigkeiten des Schattenläufers. */
import type { AbilityCtx } from '../../contracts/defs';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities, reg } from '../../sim/registry';
import { angleTo, clamp, dist } from '../../core/math';
import { isFree, lineClear } from '../../sim/movement';
import { applyHit, cooldownOf } from '../../sim/combat/actions';
import { fv } from '../../sim/combat/effects';
import { blink, burst, callSpirit, dash, field, giveEnergy, pickFoe } from '../../sim/combat/kit';
import { inside } from '../../sim/combat/zones';
import { ability, circle, cone, grow, hit, pulse, shoot, st, ultimate } from './build';

// ------------------------------------------------------------ Helfer
const foes = (a: Actor) => (b: Actor) => b.team !== a.team;
/** Steht das Ziel in Griffweite und ohne Wand dazwischen? */
const reaches = (w: World, a: Actor, t: Actor, extra = 1.2) => dist(a.x, a.z, t.x, t.z) <= a.radius + t.radius + extra && lineClear(w, a.x, a.z, t.x, t.z);
function turnTo(a: Actor, dir: number) { a.facing = dir; if (a.action) a.action.aim = dir; }

/** Schattensprung in den Rücken des Ziels. Ist dort kein Platz, daneben, notfalls davor. `turn` versetzt den Landepunkt seitlich. */
function stepBehind(w: World, a: Actor, t: Actor, turn = 0) {
  const gap = a.radius + t.radius + 0.25, back = t.facing + Math.PI;
  const spot = (dir: number) => ({ x: t.x + Math.sin(dir) * gap, z: t.z + Math.cos(dir) * gap });
  const p = [turn, 0, 0.5, -0.5, 0.95, -0.95].map((o) => spot(back + o)).find((s) => isFree(w, s.x, s.z, a.radius) && lineClear(w, a.x, a.z, s.x, s.z)) ?? spot(angleTo(t.x, t.z, a.x, a.z));
  blink(w, a, p.x, p.z);
  turnTo(a, angleTo(a.x, a.z, t.x, t.z));
}

/** Zielpunkt eines Wurfs; Wände und Tore halten ihn auf. */
function throwSpot(w: World, a: Actor, x: number, z: number) {
  const d = dist(a.x, a.z, x, z), dir = angleTo(a.x, a.z, x, z);
  for (let s = d; s > 0; s -= 0.4) { const p = { x: a.x + Math.sin(dir) * s, z: a.z + Math.cos(dir) * s }; if (lineClear(w, a.x, a.z, p.x, p.z)) return p; }
  return { x: a.x, z: a.z };
}

/** Gewähltes Ziel, das diese Welt nicht kennt: Die Vorhersage beim Mitspieler rechnet ohne Gegner und wartet dann auf den Host, statt „kein Ziel“ anzunehmen. */
const unknownTarget = ({ w, a }: AbilityCtx) => { const id = a.action?.targetId; return !!id && !w.actor(id); };

/** Schlüssel der zweiten Ladung in `cooldowns`; so läuft sie wie jede andere Abklingzeit und wird mitverkürzt. */
export const SPARE = 's_shadowstrike_spare';
function useCharge(c: AbilityCtx) {
  const cds = c.a.cooldowns, cd = cooldownOf(c.a, c.def), spare = cds[SPARE] ?? 0;
  if (spare > 0) { cds[c.def.id] = spare; cds[SPARE] = spare + cd; } else { delete cds[c.def.id]; cds[SPARE] = cd; }
}

// ------------------------------------------------------------ Einzelne Fähigkeiten
const STRIKE = { stab: 1.5, wave: 1.2, r: 2.5 };
function shadowstrike(c: AbilityCtx) {
  const { w, a, def } = c, t = pickFoe(c);
  if (fv(a, 's_charges')) useCharge(c);
  if (t) {
    stepBehind(w, a, t);
    if (reaches(w, a, t)) {
      const r = STRIKE.r * grow(c); w.emit({ type: 'fx', fx: 'shadowstrike', x: t.x, z: t.z, r, element: 'shadow', dir: a.facing });
      w.damage(a, t, { amount: STRIKE.stab, element: 'shadow', tags: def.tags, ability: def.id, knockback: 0.1, poise: 26 });
      burst(w, a, t.x, t.z, r, { amount: STRIKE.wave, element: 'shadow', tags: [...def.tags, 'aoe'], ability: def.id, knockback: 0.3, poise: 14 }, undefined, t.id);
      return;
    }
  } else if (!unknownTarget(c)) blink(w, a, a.x + Math.sin(c.aim) * 5, a.z + Math.cos(c.aim) * 5);
  applyHit(w, a, def, hit({ shape: cone(2.6, 2.2), damage: STRIKE.stab, poise: 26, fx: 'shadow_cut' }), a.facing, c.aimX, c.aimZ);
}

/** Sechs Hiebe (plus Talent), der letzte schwer. */
function deathblades(c: AbilityCtx, t: number) {
  const { w, a, def } = c, act = a.action!, n = 6 + fv(a, 's_blades_more'), venom = fv(a, 's_venomblades') > 0;
  if (!pulse(c, t, n, act.active)) return;
  const last = act.hit === n, status = venom ? [st('poison', 6, 1)] : last ? [st('bleed', 5, 2)] : [];
  applyHit(w, a, def, hit({
    shape: last ? cone(3.6, 2.8) : cone(3.2, 2.8), damage: last ? 1 : 0.45, heavy: last, element: venom ? 'poison' : 'physical', status,
    knockback: last ? 0.8 : 0.03, poise: last ? 34 : 6, fx: last ? 'deathblades_end' : 'deathblades',
  }), act.aim, c.aimX, c.aimZ);
}

/** Tilgt die Bedrohung des Akteurs; ein Trugbild übernimmt sie auf Wunsch. */
function dropThreat(w: World, a: Actor, decoy?: Actor) {
  for (const e of w.state.actors) {
    const th = e.team !== a.team ? (e.mem.threat as Record<number, number> | undefined) : undefined; if (!th?.[a.id]) continue;
    if (decoy) th[decoy.id] = th[a.id]!;
    delete th[a.id];
  }
}
function miststep({ w, a, def }: AbilityCtx) {
  const more = fv(a, 's_mist_dur'), r = 3 * (1 + fv(a, `area_${def.id}`) / 100);
  w.status(a, 'invisible', 3 + more, { src: a }); w.status(a, 'haste', 3 + more, { src: a });
  w.emit({ type: 'fx', fx: 'miststep', x: a.x, z: a.z, r, element: 'shadow' });
  field(w, a, { look: 'shade_mist', element: 'shadow', x: a.x, z: a.z, r, life: 4 + more, tags: ['mist'],
    onTick: (w2, z) => {
      if (z.t < (z.mem.next ?? 0)) return;
      z.mem.next = z.t + 0.5; for (const e of inside(w2, z, false)) w2.status(e, 'weaken', 2, { src: a });
    } });
  let decoy: Actor | undefined;
  if (fv(a, 's_image')) {
    decoy = callSpirit(w, a, 'shadow_clone', a.x - Math.sin(a.facing) * 0.8, a.z - Math.cos(a.facing) * 0.8, { life: 5 });
    for (const e of w.query(decoy.x, decoy.z, 5, foes(a))) w.status(e, 'taunt', 2, { src: decoy });
  }
  dropThreat(w, a, decoy);
}

function markprey(c: AbilityCtx) {
  const { w, a, def } = c, t = pickFoe(c);
  if (t) w.status(t, 'mark', 8, { src: a });
  if (!t || !w.has(t, 'mark')) { // nichts zu markieren oder Ziel unverwundbar: Einsatz zurück
    if (unknownTarget(c)) return;
    giveEnergy(a, a.mem.cost?.energy ?? 0); a.cooldowns[def.id] = 0.5;
    if (a.kind === 'player') w.emit({ type: 'denied', playerId: a.id, reason: t ? 'none' : 'range' });
    return;
  }
  w.emit({ type: 'fx', fx: 'markprey', x: t.x, z: t.z, r: 1.2, element: 'shadow', x2: a.x, z2: a.z });
  for (const z of w.state.zones) if (z.ownerId === a.id && z.mem.prey === t.id) z.mem.done = true;
  // Zeichen am Ziel: lohnt dessen Tod, solange die Markierung währt.
  const z = field(w, a, { look: 'prey_mark', element: 'shadow', x: t.x, z: t.z, r: 0.5, life: 8 * (1 + fv(a, 'dur_mark') / 100), followId: t.id,
    onTick: (w2, me) => {
      if (!t.dead && !w2.has(t, 'mark')) me.mem.done = true;
      if (me.mem.done || !t.dead) return;
      me.mem.done = true; delete a.cooldowns[def.id]; giveEnergy(a, 30);
      w2.emit({ type: 'fx', fx: 'prey_claimed', x: t.x, z: t.z, x2: a.x, z2: a.z, r: 1.2, element: 'shadow' });
    } });
  z.mem.prey = t.id;
}

/** Jeder Dolch durchbohrt; der erste in jedem Ziel dringt tief ein, damit der Fächer aus nächster Nähe nicht fünffach zählt. */
const FAN = { dagger: 0.3, deep: 0.6 };
function venomFan(c: AbilityCtx) {
  const n = 5 + fv(c.a, 's_fan_more'), step = Math.min(0.2, 1.7 / n), { a, def } = c, pierced = new Set<number>();
  c.w.emit({ type: 'fx', fx: 'venom_fan', x: a.x, z: a.z, r: 2, element: 'poison', dir: c.aim });
  for (let i = 0; i < n; i++) shoot(c, {
    look: 'venom_dagger', amount: FAN.dagger, dir: c.aim + (i - (n - 1) / 2) * step, speed: 20, range: 9, radius: 0.3 * grow(c), pierce: 99, poise: 7, status: [st('poison', 6, 1)],
    onHit: (w, p, t) => {
      if (pierced.has(t.id)) return;
      pierced.add(t.id); w.damage(a, t, { amount: FAN.deep, element: 'poison', secondary: true, tags: def.tags, ability: def.id, poise: 7, x: p.x, z: p.z, status: [st('poison', 6, 1)] });
    },
  });
}

function shadowSnare(c: AbilityCtx) {
  const { w, a, def } = c, r = 2.5 * grow(c), p = throwSpot(w, a, c.aimX, c.aimZ);
  const own = w.state.zones.filter((z) => z.look === 'shadow_snare' && z.ownerId === a.id && !z.mem.done);
  for (const z of own.slice(0, Math.max(0, own.length - 1))) z.mem.done = true; // höchstens zwei, die älteste weicht
  field(w, a, { look: 'shadow_snare', element: 'shadow', x: p.x, z: p.z, r: 1.2, arm: 0.4, life: 12, tags: ['trap'],
    onTick: (w2, z) => {
      if (z.mem.done || !inside(w2, z, false).length) return;
      z.mem.done = true; const venom = fv(a, 's_snare_poison');
      burst(w2, a, z.x, z.z, r, { amount: 2.6, element: 'shadow', tags: def.tags, ability: def.id, poise: 20, status: [st('root', 2), st('weaken', 4), ...(venom ? [st('poison', 6, venom)] : [])] }, 'snare_burst');
      w2.emit({ type: 'shake', x: z.x, z: z.z, power: 0.25 });
    } });
}

/** Schwerer Hieb plus Anteil nach fehlendem Leben; `sweep` gilt mit „Letztes Urteil“ für jeden Gegner im Weg. */
const EXEC = { base: 4, sweep: 3, missing: 2 };
function executeHit(c: AbilityCtx, t: Actor, base: number) {
  const { w, a, def } = c, missing = clamp(1 - t.hp / t.stats.maxHp, 0, 1);
  w.emit({ type: 'fx', fx: 'execution', x: t.x, z: t.z, r: 1.6, element: 'physical', dir: a.facing });
  w.damage(a, t, { amount: base + EXEC.missing * missing, element: 'physical', heavy: true, tags: def.tags, ability: def.id, knockback: 0.5, poise: 45 });
  if (t.dead) { delete a.cooldowns[def.id]; w.emit({ type: 'fx', fx: 'execution_reset', x: a.x, z: a.z, r: 1.4, element: 'shadow' }); }
}
function executionStart(c: AbilityCtx) {
  const { w, a } = c, t = pickFoe(c), dir = t ? angleTo(a.x, a.z, t.x, t.z) : c.aim, sweep = fv(a, 's_verdict') > 0;
  turnTo(a, dir);
  a.mem.sExec = { targetId: t?.id ?? 0, sweep, seen: [] as number[], done: false };
  const upTo = (x: number, z: number, r: number) => clamp(dist(a.x, a.z, x, z) - a.radius - r - 0.3, 0, 7);
  const gap = sweep ? 7 : t ? upTo(t.x, t.z, t.radius) : unknownTarget(c) ? upTo(c.aimX, c.aimZ, 0.45) : 3;
  if (gap > 0.1) dash(a, dir, gap, sweep ? 0.2 : 0.14);
  w.emit({ type: 'fx', fx: 'execution_dash', x: a.x, z: a.z, r: 1, element: 'shadow', dir });
}
function executionTick(c: AbilityCtx, t: number) {
  const { w, a } = c, s = a.mem.sExec as { targetId: number; sweep: boolean; seen: number[]; done: boolean };
  if (s.sweep) {
    for (const e of w.query(a.x, a.z, a.radius + 0.9 * grow(c), foes(a))) if (!s.seen.includes(e.id) && lineClear(w, a.x, a.z, e.x, e.z)) { s.seen.push(e.id); executeHit(c, e, EXEC.sweep); }
    return;
  }
  if (s.done) return;
  const goal = w.actor(s.targetId), near = goal && w.isAlive(goal) && reaches(w, a, goal) ? goal : null;
  if (!near && t < 0.18) return; // noch im Anlauf
  s.done = true;
  const e = near ?? w.nearest(a.x, a.z, 2, (b) => b.team !== a.team && reaches(w, a, b));
  if (e) { turnTo(a, angleTo(a.x, a.z, e.x, e.z)); executeHit(c, e, EXEC.base); }
}

// ------------------------------------------------------------ Ultimates
const DANCE = { cuts: 8, cut: 1, span: 1.4, end: 1.5, reach: 8, finale: 5.5, blast: 5 };
function danceTick(c: AbilityCtx, t: number) {
  const { w, a, def } = c, act = a.action!, s = a.mem.sDance as { x: number; z: number; cuts: Record<number, number> };
  if (!w.has(a, 'invulnerable')) w.status(a, 'invulnerable', 0.1); // Kälte dehnt den Tanz, nicht die Deckung
  if (pulse(c, t, DANCE.cuts, DANCE.span)) {
    const list = w.query(s.x, s.z, DANCE.reach * grow(c), (b) => b.team !== a.team && lineClear(w, a.x, a.z, b.x, b.z));
    const e = list.sort((p, q) => (s.cuts[p.id] ?? 0) - (s.cuts[q.id] ?? 0) || dist(a.x, a.z, p.x, p.z) - dist(a.x, a.z, q.x, q.z) || p.id - q.id)[0];
    if (!e) return;
    s.cuts[e.id] = (s.cuts[e.id] ?? 0) + 1;
    stepBehind(w, a, e, act.hit % 2 ? 0.85 : -0.85);
    w.emit({ type: 'fx', fx: 'dance_cut', x: e.x, z: e.z, r: 1.6, element: 'shadow', dir: a.facing });
    if (reaches(w, a, e, 1.6)) w.damage(a, e, { amount: DANCE.cut, element: 'shadow', tags: def.tags, ability: def.id, poise: 10 });
    a.anim.clip = act.hit % 2 ? 'attack1' : 'attack2'; a.anim.t = 0; a.anim.dur = DANCE.span / DANCE.cuts; a.anim.seq = (a.anim.seq + 1) & 0xffff;
  } else if (act.hit === DANCE.cuts && t >= DANCE.end) {
    act.hit++;
    if (!isFree(w, a.x, a.z, a.radius)) { const p = w.freeSpot(a.x, a.z, a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; }
    burst(w, a, a.x, a.z, DANCE.blast * grow(c), { amount: DANCE.finale, element: 'shadow', heavy: true, tags: def.tags, ability: def.id, knockback: 1.4, poise: 60 }, 'dance_finale');
    w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 });
  }
}

reg(Abilities,
  ability({ id: 'shadowstrike', name: 'Schattenstoß', desc: 'Springt aus bis zu 9 m hinter das Ziel und stößt mit 150 % Schattenschaden in den Rücken; alle anderen im Umkreis von 2,5 m erleiden 120 %. Ohne Ziel: ein Sprung 5 m nach vorn mit einem Schnitt von 150 %.',
    classId: 'shade', element: 'shadow', cooldown: 6, energy: 20, windup: 0.08, active: 0.08, recover: 0.2, anim: 'thrust', range: 9, aim: 'target', tags: ['melee', 'assassin', 'shadow'], onActive: shadowstrike }),
  ability({ id: 'deathblades', name: 'Todesklingen', desc: 'Sechs rasende Hiebe im Vorrücken: fünf mit je 45 % Schaden, der letzte schwer mit 100 % und tiefer Blutung (2 Stapel, 5 s). Durch Ausweichen abbrechbar.',
    classId: 'shade', cooldown: 8, energy: 25, windup: 0.1, active: 0.56, recover: 0.2, hasted: true, dodgeCancel: true, anim: 'attack3', lunge: 1.4, range: 2.4, tags: ['melee', 'assassin'], onTick: deathblades }),
  ability({ id: 'miststep', name: 'Nebeltritt', desc: 'Löst dich in Nebel auf: 3 s unsichtbar und in Eile, Gegner vergessen deine Bedrohung. Zurück bleibt 4 s lang eine Nebelbank (3 m), die Gegner darin schwächt. Die Schwäche hält 2 s nach.',
    classId: 'shade', element: 'shadow', cooldown: 14, energy: 20, windup: 0.08, active: 0.05, recover: 0.1, anim: 'dash', move: 1, range: 6, aim: 'self', tags: ['mist', 'shadow'], onActive: miststep }),
  ability({ id: 'markprey', name: 'Markierung', desc: 'Markiert ein Ziel in bis zu 14 m für 8 s: Es erleidet 20 % mehr Schaden. Stirbt es in dieser Zeit, ist die Fähigkeit sofort wieder bereit und du erhältst 30 Energie.',
    classId: 'shade', element: 'shadow', cooldown: 16, energy: 20, windup: 0.06, active: 0.04, recover: 0.1, anim: 'throw', move: 0.8, range: 14, aim: 'target', tags: ['mark', 'ranged', 'shadow'], onActive: markprey }),
  ability({ id: 'venom_fan', name: 'Giftfächer', desc: 'Wirft fünf Dolche, die alles durchbohren: je 30 % Giftschaden und 1 Stapel Gift für 6 s. Der erste Dolch in jedem Ziel dringt tief ein und fügt 60 % und 1 Stapel hinzu.',
    classId: 'shade', element: 'poison', cooldown: 8, energy: 25, windup: 0.12, active: 0.06, recover: 0.2, anim: 'throw', move: 0.5, range: 8, tags: ['ranged', 'poison'], onActive: venomFan }),
  ability({ id: 'shadow_snare', name: 'Schattenfalle', desc: 'Legt in bis zu 8 m eine Falle, die nach 0,4 s scharf ist und 12 s lauert. Betritt sie ein Gegner, trifft sie alle im Umkreis von 2,5 m mit 260 % Schattenschaden, hält sie 2 s fest und schwächt sie 4 s. Höchstens zwei zugleich.',
    classId: 'shade', element: 'shadow', cooldown: 11, energy: 25, windup: 0.14, active: 0.06, recover: 0.2, anim: 'castGround', move: 0.4, range: 8, aim: 'point', tags: ['aoe', 'trap', 'shadow'], onActive: shadowSnare }),
  ability({ id: 'blade_storm', name: 'Klingenwirbel', desc: 'Wirbelt 0,9 s lang fast in vollem Lauf und trifft sechsmal alle Gegner im Umkreis von 3 m mit je 75 % Schaden. Durch Ausweichen abbrechbar.',
    classId: 'shade', cooldown: 10, energy: 30, windup: 0.08, active: 0.9, recover: 0.15, dodgeCancel: true, anim: 'spin', move: 0.85, range: 2.6, aim: 'self', tags: ['melee', 'aoe'],
    hits: [0, 1, 2, 3, 4, 5].map((i) => hit({ at: 0.02 + i * 0.16, shape: circle(3), damage: 0.75, knockback: 0.05, poise: 8, fx: 'blade_storm' })) }),
  ability({ id: 'execution', name: 'Vollstreckung', desc: 'Stürzt sich aus bis zu 7 m auf das Ziel: 400 % schwerer Schaden, dazu bis zu 200 % je nach fehlendem Leben. Tötet der Hieb, ist die Fähigkeit sofort wieder bereit.',
    classId: 'shade', cooldown: 12, energy: 30, windup: 0.14, active: 0.26, recover: 0.24, anim: 'leap', move: 0.1, range: 7, aim: 'target', tags: ['melee', 'heavy', 'assassin'], onActive: executionStart, onTick: executionTick }),

  ultimate({ id: 'dance_of_darkness', name: 'Tanz der Finsternis', desc: 'Du wirst zum Schatten, 1,6 s lang unverwundbar, und springst zwischen Gegnern im Umkreis von 8 m: acht Schnitte mit je 100 % Schattenschaden, dann ein schwerer Schlag mit 550 % auf alle im Umkreis von 5 m. Der Tanz selbst lädt keine Ultimate auf.',
    classId: 'shade', element: 'shadow', windup: 0.35, active: 1.6, recover: 0.25, anim: 'castUp', move: 0, range: 8, aim: 'self', tags: ['melee', 'assassin', 'aoe', 'shadow'],
    onStart: ({ w, a }) => w.emit({ type: 'fx', fx: 'dance_gather', x: a.x, z: a.z, r: 8, element: 'shadow' }),
    onActive: ({ w, a }) => { a.mem.sDance = { x: a.x, z: a.z, cuts: {} }; w.status(a, 'invulnerable', 1.6, { src: a }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 }); },
    onTick: danceTick, onEnd: ({ a }) => { a.ult = 0; } }), // Unverwundbarkeit darf sich nicht selbst nachladen
  ultimate({ id: 'night_of_knives', name: 'Nacht der Klingen', desc: 'Drei Schattenbilder treten aus deinem Umriss und kämpfen 6 s an deiner Seite. Ebenso lange bist du in Eile und ermächtigt (30 % mehr Schaden).',
    classId: 'shade', element: 'shadow', windup: 0.4, active: 0.15, recover: 0.3, anim: 'summon', move: 0.2, range: 8, aim: 'self', tags: ['summon', 'shadow'],
    onActive: ({ w, a }) => {
      w.emit({ type: 'fx', fx: 'night_of_knives', x: a.x, z: a.z, r: 5, element: 'shadow' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 });
      for (const i of [0, 1, 2]) { const dir = a.facing + (i * Math.PI * 2) / 3; callSpirit(w, a, 'shadow_clone', a.x + Math.sin(dir) * 1.6, a.z + Math.cos(dir) * 1.6, { life: 6, power: 0.4 }); }
      w.status(a, 'haste', 6, { src: a }); w.status(a, 'empower', 6, { src: a });
    } }),
);
