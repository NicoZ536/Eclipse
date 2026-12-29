/** Fähigkeiten des Wächters. */
import type { AbilityCtx, HitSpec } from '../../contracts/defs';
import type { StatusId } from '../../contracts/ids';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { TICK } from '../../contracts/sim';
import { Abilities, reg } from '../../sim/registry';
import { applyHit } from '../../sim/combat/actions';
import { healActor } from '../../sim/combat/damage';
import { fv } from '../../sim/combat/effects';
import { inside } from '../../sim/combat/zones';
import { integrate } from '../../sim/movement';
import { alliesNear, burst, dash, field, grantShield, partnerOf, woundedMate, foesNear } from '../../sim/combat/kit';
import { lend, OATH, ward, WRATH, type Wrath } from '../effects/guardian';
import { ability, cone, grow, hit, rect, st, ultimate } from './build';

const sin = Math.sin, cos = Math.cos;
/** Dauer von genau n Ticks; der Abzug verhindert einen Rundungstick zu viel und damit falsche Sprungweiten. */
const ticks = (n: number) => n * TICK - 1e-4;
/** Löst einen Treffer mit den Regeln deklarativer hits aus (Fläche, Schlagworte, Boni). */
const strike = (c: AbilityCtx, h: HitSpec) => applyHit(c.w, c.a, c.def, h, c.aim, c.aimX, c.aimZ);
const shake = (w: World, a: { x: number; z: number }, power: number) => w.emit({ type: 'shake', x: a.x, z: a.z, power });
/** Hält einen Status in einer Zone aufrecht, ohne ihn jeden Tick neu zu setzen. */
function sustain(w: World, t: Actor, id: StatusId, src: Actor) {
  if ((t.statuses.find((s) => s.id === id)?.t ?? 0) < 0.25) w.status(t, id, 0.5, { src });
}
/** Punkt, an dem eine erzwungene Bewegung über `d` Meter in `n` Ticks endet (Wände, Tore, Fesseln eingerechnet). */
function landing(w: World, a: Actor, dir: number, d: number, n: number): { x: number; z: number } {
  const v = w.has(a, 'root') ? 0 : d / (n * TICK), g = { x: a.x, z: a.z, vx: sin(dir) * v, vz: cos(dir) * v, kx: 0, kz: 0, radius: a.radius };
  for (let i = 0; i < n; i++) integrate(w.map, w.state.gates, g, TICK);
  return g;
}
/** „Schildwelle“: Schutzfelder geben beim Errichten einen Schild. */
function wardShield(w: World, a: Actor, x: number, z: number, r: number) {
  const v = fv(a, 'g_ward_shield'); if (v) for (const h of alliesNear(w, a, x, z, r)) grantShield(w, a, h, (h.stats.maxHp * v) / 100, 6);
}

reg(Abilities,
  ability({ id: 'shield_bash', name: 'Schildstoß', desc: 'Du stößt blitzschnell mit dem Schild vor. Alle Gegner vor dir erleiden 250 % Schaden und hohen Haltungsschaden. Sie werden 2 m zurückgestoßen und sind 0,6 s lang betäubt.',
    cooldown: 5, energy: 15, windup: 0.1, active: 0.14, recover: 0.2, anim: 'thrust', lunge: 2, range: 2.8, tags: ['melee'],
    onTick: (c, t) => {
      const act = c.a.action!; if (act.hit || t < 0.1) return; // erst zuschlagen, wenn der Ausfall fast steht
      act.hit = 1; const crush = !!fv(c.a, 'g_bash_crush');
      strike(c, hit({ shape: cone(2.8, 1.9), damage: crush ? 3.75 : 2.5, knockback: crush ? 0 : 2, poise: 55, status: [st('stun', 0.6 + fv(c.a, 'g_bash_stun'))], fx: crush ? 'shield_crush' : 'shield_bash' }));
    } }),

  ability({ id: 'earthsplitter', name: 'Erdspalter', desc: 'Dein schwerer Schlag reißt den Boden auf 7,5 m Länge auf. Getroffene Gegner erleiden 500 % Schaden und sind 2 s lang verlangsamt.',
    cooldown: 8, energy: 30, windup: 0.28, active: 0.14, recover: 0.3, anim: 'slam', range: 7, tags: ['aoe', 'heavy', 'melee'],
    onActive: (c) => {
      const { w, a, def, aim } = c, after = !!fv(a, 'g_split_after'), l = 7.5 * grow(c), wide = 2.4 * grow(c), fx = sin(aim), fz = cos(aim);
      strike(c, hit({ shape: rect(7.5, 2.4), damage: after ? 3.2 : 5, heavy: true, knockback: 0.6, poise: 60, status: [st('slow', 2)], fx: 'earthsplitter' }));
      shake(w, a, 0.4);
      if (after) for (const arm of [0.7, 1.4]) w.spawnZone({ look: 'aftershock', element: 'physical', team: a.team, ownerId: a.id, x: a.x, z: a.z, rot: aim, shape: rect(l, wide), arm, life: 0.1, tags: [], mem: {
        spec: { amount: 2, element: 'physical', heavy: true, poise: 45, tags: def.tags, ability: def.id, secondary: true },
        onArm: (w2: World, z: Zone) => { w2.emit({ type: 'fx', fx: 'aftershock', x: z.x, z: z.z, r: l, element: 'physical', dir: aim }); shake(w2, z, 0.25); },
      } });
      if (fv(a, 'g_split_pull')) field(w, a, { look: 'maw', element: 'physical', x: a.x + fx * 4, z: a.z + fz * 4, r: 3 * grow(c), life: 2, pull: 5, tags: ['pull'] });
    } }),

  ability({ id: 'unyielding', name: 'Unerschütterlich', desc: 'Du erleidest 4 s lang nur halben Schaden und erhältst einen Schild in Höhe von 15 % deines maximalen Lebens. Du bist sofort nicht mehr verlangsamt, unterkühlt oder festgesetzt.',
    cooldown: 16, energy: 15, windup: 0, active: 0.05, recover: 0.08, anim: 'shout', move: 1, aim: 'self', range: 6, tags: ['defense'],
    onActive: ({ w, a }) => {
      const dur = 4 + fv(a, 'g_uny_dur'), amount = (a.stats.maxHp * (15 + fv(a, 'g_uny_shield'))) / 100, share = fv(a, 'g_uny_share') / 100, p = partnerOf(w, a);
      for (const id of ['slow', 'chill', 'root'] as const) w.clearStatus(a, id);
      w.status(a, 'fortify', dur, { src: a }); grantShield(w, a, a, amount, dur);
      if (share && p && w.isAlive(p) && dist(a.x, a.z, p.x, p.z) <= 10) grantShield(w, a, p, amount * share, dur);
      w.emit({ type: 'fx', fx: 'unyielding', x: a.x, z: a.z, r: 1.6, element: 'physical' });
    } }),

  ability({ id: 'challenge', name: 'Herausforderung', desc: 'Du zwingst alle Gegner im Umkreis von 8 m, dich 4 s lang anzugreifen. Nur Bosse und Zwischengegner widerstehen. Je Gegner erhältst du 6 s lang einen Schild in Höhe von 6 % deines maximalen Lebens, höchstens 30 %.',
    cooldown: 14, energy: 15, windup: 0.12, active: 0.1, recover: 0.2, anim: 'shout', move: 0.5, aim: 'self', range: 6, tags: ['aoe', 'taunt'],
    onActive: (c) => {
      const { w, a, def } = c, r = 8 * grow(c), foes = foesNear(w, a, a.x, a.z, r), roar = fv(a, 'g_roar_dmg') / 100;
      w.emit({ type: 'fx', fx: 'challenge', x: a.x, z: a.z, r, element: 'physical' }); shake(w, a, 0.25);
      for (const e of foes) w.status(e, 'taunt', 4, { src: a });
      if (foes.length) grantShield(w, a, a, a.stats.maxHp * Math.min(0.3, 0.06 * foes.length), 6);
      if (roar) burst(w, a, a.x, a.z, r, { amount: roar, element: 'physical', poise: fv(a, 'g_roar_poise'), tags: def.tags, ability: def.id, secondary: true });
    } }),

  ability({ id: 'iron_charge', name: 'Eiserner Ansturm', desc: 'Du stürmst 7 m nach vorn und bist kaum aufzuhalten. Jeder Gegner im Weg erleidet einmal 420 % Schaden und wird zur Seite gestoßen.',
    // etwas länger aktiv als der Sturm selbst, damit er auch unter Eile vollständig ausläuft
    cooldown: 10, energy: 25, windup: 0.12, active: 0.46, recover: 0.18, anim: 'dash', move: 0, range: 7, armored: true, dodgeCancel: true, tags: ['melee', 'charge'],
    onActive: ({ w, a, aim }) => {
      dash(a, aim, 7, ticks(24)); a.mem.g_charge = { hit: [], x: a.x, z: a.z };
      w.emit({ type: 'fx', fx: 'iron_charge', x: a.x, z: a.z, r: 1.4, element: 'physical', dir: aim });
    },
    onTick: (c) => {
      const { w, a, def, aim } = c, m = a.mem.g_charge as { hit: number[] }; if (!a.mem.dash) return;
      for (const e of foesNear(w, a, a.x + sin(aim) * 0.5, a.z + cos(aim) * 0.5, 1.3 * grow(c))) {
        if (m.hit.includes(e.id)) continue;
        m.hit.push(e.id); if (m.hit.length === 1) shake(w, a, 0.3);
        // Stoßrichtung von schräg hinten: nach vorn und zur Seite
        w.damage(a, e, { amount: 4.2, element: 'physical', knockback: 2, poise: 40, tags: def.tags, ability: def.id, x: a.x - sin(aim) * 0.8, z: a.z - cos(aim) * 0.8 });
      }
    },
    onEnd: ({ w, a, def }) => {
      const v = fv(a, 'g_charge_fire') / 100, m = a.mem.g_charge as { x: number; z: number }, l = dist(m.x, m.z, a.x, a.z);
      // Einen Meter länger als der Weg: reicht bis unter Gegner, die er vor sich herschiebt.
      if (v && l > 0.5) w.spawnZone({ look: 'fire_trail', element: 'fire', team: a.team, ownerId: a.id, x: m.x, z: m.z, rot: angleTo(m.x, m.z, a.x, a.z), shape: rect(l + 1, 2), life: 3, tags: ['fire'],
        mem: { every: 0.5, spec: { amount: v, element: 'fire', poise: 3, tags: ['fire', 'aoe'], ability: def.id, secondary: true } } });
    } }),

  ability({ id: 'warding_banner', name: 'Banner der Wacht', desc: 'Du stellst für 8 s ein Banner auf. Verbündete im Umkreis von 4,5 m erleiden 20 % weniger Schaden und erhalten 15 zusätzliche Ausdauer je Sekunde.',
    cooldown: 18, energy: 35, windup: 0.16, active: 0.1, recover: 0.2, anim: 'castGround', aim: 'point', range: 6, tags: ['protect'],
    onActive: (c) => {
      const { w, a, aimX, aimZ } = c, carried = !!fv(a, 'g_banner_carried'), x = carried ? a.x : aimX, z = carried ? a.z : aimZ, r = 4.5 * grow(c) * (carried ? 0.75 : 1), cut = 0.2 + fv(a, 'g_banner_ward') / 100;
      w.emit({ type: 'fx', fx: 'warding_banner', x, z, r, element: 'spirit' }); wardShield(w, a, x, z, r);
      field(w, a, { look: 'warding_banner', element: 'spirit', x, z, r, life: 8, followId: carried ? a.id : 0, tags: ['protect'],
        allies: (w2, _z, t, dt) => {
          ward(w2, t, cut, a.id);
          if (carried) healActor(w2, a, t, t.stats.maxHp * 0.01 * dt, true); else t.stamina = Math.min(t.stats.maxStamina, t.stamina + 15 * dt);
        } });
    } }),

  ability({ id: 'oath_link', name: 'Blutschwur', desc: 'Du schützt 8 s lang einen Gefährten im Umkreis von 12 m, zuerst den am stärksten verletzten. Er erleidet 40 % weniger Schaden. Was davon sein Leben getroffen hätte, trifft dich. Deine Rüstung mildert es, und es kann dich nicht töten. Ihr regeneriert beide 1,5 % Leben je Sekunde. Ist kein Gefährte in Reichweite, verursachst du 5 s lang 30 % mehr Schaden.',
    cooldown: 20, energy: 20, windup: 0.12, active: 0.08, recover: 0.18, anim: 'castUp', move: 0.5, aim: 'self', range: 12, element: 'spirit', tags: ['spirit', 'defense'],
    onActive: ({ w, a }) => {
      const p = woundedMate(w, a, 12);
      if (!p) { w.status(a, 'empower', 5, { src: a }); w.emit({ type: 'fx', fx: 'oath_alone', x: a.x, z: a.z, r: 1.6, element: 'spirit' }); return; }
      // Ein Schwur je Wächter: Der neue löst den alten.
      for (const h of w.heroes) if (h !== p && h.mem.g_oath?.by === a.id) { h.mem.g_oath = undefined; w.state.zones = w.state.zones.filter((z) => !(z.look === 'oath_ring' && z.ownerId === a.id)); }
      // Zwei Wächter, ein Schützling: Der neue Schwur gilt, der Ring des alten erlischt.
      const old = p.mem.g_oath?.until > w.state.time ? p.mem.g_oath.by : 0; if (old) w.state.zones = w.state.zones.filter((z) => !(z.look === 'oath_ring' && z.ownerId === old && z.followId === p.id));
      p.mem.g_oath = { until: w.state.time + 8, by: a.id, share: 0.4 }; lend(w, p, OATH);
      for (const h of [a, p]) w.status(h, 'regen', 8, { src: a, value: h.stats.maxHp * 0.0075 });
      w.emit({ type: 'fx', fx: 'oath_link', x: a.x, z: a.z, x2: p.x, z2: p.z, r: 1, element: 'spirit' });
      field(w, a, { look: 'oath_ring', element: 'spirit', x: p.x, z: p.z, r: 1.1, life: 8, followId: p.id, onTick: (w2) => lend(w2, p, OATH) });
    } }),

  ability({ id: 'judgement_leap', name: 'Urteilssprung', desc: 'Du springst bis zu 9 m weit und schlägst schwer auf. Alle Gegner im Umkreis von 3,5 m erleiden 620 % Schaden und sind 1 s lang betäubt.',
    cooldown: 16, energy: 35, windup: 0.14, active: 0.52, recover: 0.26, anim: 'leap', move: 0, aim: 'point', range: 9, armored: true, tags: ['aoe', 'heavy', 'melee'],
    onActive: (c) => {
      const { w, a, aim } = c, d = dist(a.x, a.z, c.aimX, c.aimZ); dash(a, aim, d, ticks(27), 2.6);
      // Marke und Sog liegen dort, wo der Sprung wirklich endet, auch vor einer Wand.
      const { x, z } = landing(w, a, aim, d, 27);
      field(w, a, { look: 'judgement_mark', element: 'physical', x, z, r: 3.5 * grow(c), life: 0.5 });
      if (fv(a, 'g_leap_pull')) field(w, a, { look: 'judgement_pull', element: 'physical', x, z, r: 6 * grow(c), life: 1.2, pull: 7, tags: ['pull'] });
    },
    onEnd: (c) => {
      const { w, a, def } = c; shake(w, a, 0.6);
      burst(w, a, a.x, a.z, 3.5 * grow(c), { amount: fv(a, 'g_leap_pull') ? 5 : 6.2, element: 'physical', heavy: true, poise: 70, status: [st('stun', 1)], tags: def.tags, ability: def.id }, 'judgement_leap');
    } }),

  // ---------------------------------------------------------- Ultimates
  ultimate({ id: 'bulwark', name: 'Bollwerk der Ewigkeit', desc: 'Du errichtest eine Schutzkuppel mit 7 m Radius. Sie verursacht als schwerer Treffer 600 % Schaden und stößt Gegner weg. 10 s lang schluckt sie feindliche Geschosse und verlangsamt Gegner. Verbündete darin erleiden halben Schaden und regenerieren 2 % Leben je Sekunde.',
    windup: 0.45, active: 0.2, recover: 0.35, anim: 'castGround', aim: 'self', range: 7, element: 'spirit', tags: ['aoe', 'protect'],
    onActive: (c) => {
      const { w, a, def } = c, r = 7 * grow(c);
      burst(w, a, a.x, a.z, r, { amount: 6, element: 'spirit', heavy: true, knockback: 4, poise: 90, tags: def.tags, ability: def.id }, 'bulwark'); shake(w, a, 0.9);
      wardShield(w, a, a.x, a.z, r);
      field(w, a, { look: 'bulwark', element: 'spirit', x: a.x, z: a.z, r, life: 10, tags: ['protect'], blockShots: true,
        allies: (w2, _z, t, dt) => { sustain(w2, t, 'fortify', a); healActor(w2, a, t, t.stats.maxHp * 0.02 * dt, true); },
        onTick: (w2, z) => { for (const e of inside(w2, z, false)) sustain(w2, e, 'slow', a); } });
    } }),

  ultimate({ id: 'wrath_of_oath', name: 'Zorn des Eides', desc: 'Dein Schrei verursacht im Umkreis von 4 m 100 % Schaden und schweren Haltungsschaden. Danach verursachst du 8 s lang 25 % mehr Schaden, und deine Haltung bricht nicht. Deine Nahkampftreffer lösen höchstens alle 0,4 s eine Schockwelle aus: 60 % Schaden am Ziel, 25 % an anderen im Umkreis von 2,5 m.',
    windup: 0.35, active: 0.15, recover: 0.25, anim: 'roar', aim: 'self', range: 4, tags: ['rage'],
    onActive: (c) => {
      const { w, a, def } = c, dur = 8 + fv(a, 'g_wrath_dur');
      burst(w, a, a.x, a.z, 4 * grow(c), { amount: 1, element: 'physical', poise: 90, tags: def.tags, ability: def.id });
      a.mem.g_wrath = { until: w.state.time + dur, next: 0, bonus: fv(a, 'g_wrath_wave') / 100 } satisfies Wrath;
      w.status(a, 'enrage', dur, { src: a }); lend(w, a, WRATH);
      w.emit({ type: 'fx', fx: 'wrath_of_oath', x: a.x, z: a.z, r: 4, element: 'fire' }); shake(w, a, 0.8);
      // Aura: hält Haltung und Effekt für die ganze Dauer; ein Sturz beendet beides.
      field(w, a, { look: 'wrath_aura', element: 'fire', x: a.x, z: a.z, r: 1.4, life: dur, followId: a.id, onTick: (w2, z) => {
        if (a.downed) { a.mem.g_wrath = undefined; z.mem.done = true; return; }
        lend(w2, a, WRATH); a.poise = a.maxPoise; a.mem.armored = true;
      } });
    } }),
);
