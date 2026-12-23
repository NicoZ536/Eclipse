/** Verhalten der Einzelstücke, Teil 3: Frostkrone und die Orte hinter vereisten Türen. Jedes Türstück trägt die Regel seines Ortes weiter. Helfer in relics.ts. */
import type { Shape, Zone, Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist, dist2 } from '../../core/math';
import { alliesNear, bolt, burst, field, foesNear, grantShield } from '../../sim/combat/kit';
import { shapeHits, wallBetween } from '../../sim/combat/shapes';
import { effect } from './build';
import { announce, gate, performed } from './procs';
import { WET, isSkill, keepZones, less } from './relics';

const now = (w: World) => w.state.time;
/** Wacher Gegner in Reichweite: Nur im Kampf wird ausgelöst, Schlafende bleiben liegen */
export const fighting = (w: World, a: Actor, r: number) => !!w.nearest(a.x, a.z, r, (b) => b.team !== a.team && !!b.mem.alert);
/** Alle `sec` Sekunden, sobald `ready` zutrifft; geprüft wird viermal je Sekunde */
export function every(w: World, a: Actor, key: string, sec: number, ready: () => boolean): boolean { return !((a.mem[key] ?? -1) >= now(w)) && gate(w, a, `${key}Look`, 0.25) && ready() && gate(w, a, key, sec); }
const burns = (z: Zone | undefined): z is Zone => !!z && !z.mem.done && z.t < z.arm + z.life;
/** Steht der Held in dieser eigenen Fläche? */
export const within = (a: Actor, z: Zone | undefined): boolean => burns(z) && z.t >= z.arm && z.shape.k === 'circle' && dist(a.x, a.z, z.x, z.z) <= z.shape.r;
/** Gegner in einer Form, die vor dem Helden liegt */
const ahead = (w: World, a: Actor, s: Shape, reach: number, dir: number) => foesNear(w, a, a.x, a.z, reach, (b) => shapeHits(s, a.x, a.z, dir, b.x, b.z, b.radius));

// ------------------------------------------------------------ Frostkrone
const PLOUGH = 6, GLIDE = 3, TRACK = 1.3, NOTES = 6, SONG = 8;

effect(
  { id: 'lg_snow_shovel', // auch ein Schlag ins Leere schiebt
    onCast: ({ a, ability }) => { if (ability.slot === 'heavy') announce(a, 'lgPlough', ability); },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgPlough') || !gate(w, a, 'lgPloughT', 4)) return; const dir = a.action!.aim;
      w.emit({ type: 'fx', fx: 'snow_plough', x: a.x, z: a.z, r: PLOUGH, element: 'ice', dir });
      for (const t of ahead(w, a, { k: 'cone', r: PLOUGH, arc: 1.5 }, PLOUGH, dir)) w.damage(a, t, { amount: value / 100, element: 'ice', secondary: true, poise: 25, knockback: 1.2, status: [{ id: 'chill', dur: 3 }] });
    } },
  { id: 'lg_sledge_runners', // die Spur ist eine Fläche: Wer auf mehreren Stücken steht, leidet nur einmal
    onDodge: ({ w, a }) => { a.mem.lgGlide = now(w) + GLIDE; w.status(a, 'haste', GLIDE, { src: a }); },
    onTick: ({ w, a, value }) => {
      const l = (a.mem.lgTrack ??= []) as Zone[], last = l[l.length - 1];
      if ((a.mem.lgGlide ?? -1) > now(w) && (!burns(last) || dist(last.x, last.z, a.x, a.z) >= TRACK)) keepZones(a, 'lgTrack', field(w, a, { look: 'frost_trail', element: 'ice', x: a.x, z: a.z, r: TRACK, life: 3, tags: ['frost'] }), 10);
      if ((a.mem.lgTrackT ?? -1) >= now(w)) return; const hit = new Set<Actor>(); for (const z of l) if (burns(z)) for (const t of foesNear(w, a, z.x, z.z, TRACK)) hit.add(t);
      if (hit.size && gate(w, a, 'lgTrackT', 1)) for (const t of hit) w.damage(a, t, { amount: value / 100, element: 'ice', secondary: true, poise: 3, status: [{ id: 'chill', dur: 2.5 }] });
    } },
  { id: 'lg_lullaby', // zählt ausgeführte Fähigkeiten; ein Abbruch spielt keinen Ton
    onCast: ({ a, ability }) => { if (isSkill(ability)) announce(a, 'lgTone', ability); },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgTone')) return; const n = (a.mem.lgTones = (a.mem.lgTones ?? 0) + 1); if (n < NOTES) { w.emit({ type: 'fx', fx: 'lullaby_note', x: a.x, z: a.z, r: 1, element: 'ice' }); return; }
      a.mem.lgTones = 0; burst(w, a, a.x, a.z, SONG, { amount: value / 100, element: 'ice', secondary: true, poise: 30, status: [{ id: 'freeze', dur: 2 }] }, 'lullaby');
      for (const b of alliesNear(w, a, a.x, a.z, SONG)) grantShield(w, a, b, b.stats.maxHp * 0.12, 6);
    } },
);

// ------------------------------------------------------------ Hinter vereisten Türen
const STONE = 1.2, PATH = 2.7, ROLL = 2.3, JAWS = 0.9, DARK = 5, TOLL = 6, LADLE: Shape = { k: 'rect', l: 8, w: 4 }, LINE = { min: 4, max: 12 }, SMOKE = 3;
/** Der Stein rollt um den Helden, wohin der auch geht, und schiebt vor sich her, was er überrollt. */
const mill = (a: Actor, power: number) => (w: World, z: Zone, dt: number) => {
  const an = (z.mem.at += ROLL * dt), seen = z.mem.seen as Record<number, number>; z.x = a.x + Math.sin(an) * PATH; z.z = a.z + Math.cos(an) * PATH; z.rot = an + Math.PI / 2; if (z.t < z.arm) return;
  for (const t of w.query(z.x, z.z, STONE, (b) => b.team !== a.team && z.t > (seen[b.id] ?? 0) && !wallBetween(w, a.x, a.z, b.x, b.z))) { seen[t.id] = z.t + 1.2; w.damage(a, t, { amount: power, element: 'physical', secondary: true, poise: 20, knockback: 1.8, x: t.x - Math.sin(z.rot), z: t.z - Math.cos(z.rot) }); }
};

effect(
  { id: 'lg_millrun', // Mühle: Der Boden trägt mit, wer darauf steht
    onHit: ({ w, a, value, target, heavy }) => {
      if (!heavy || !gate(w, a, 'lgMill', 8)) return; const at = angleTo(a.x, a.z, target.x, target.z);
      w.emit({ type: 'fx', fx: 'millrun', x: a.x, z: a.z, r: PATH, element: 'physical' }); const z = field(w, a, { look: 'millstone', element: 'physical', x: a.x + Math.sin(at) * PATH, z: a.z + Math.cos(at) * PATH, r: STONE, arm: 0.3, life: 4, onTick: mill(a, value / 100) }); z.rot = at + Math.PI / 2; z.mem.at = at; z.mem.seen = {};
    } },
  { id: 'lg_bear_trap', // Jägerhaus: eigene Fallen haben ein eigenes Bild, damit die Regel des Hauses sie nicht mitzählt
    onDodge: ({ w, a, value }) => {
      if (!gate(w, a, 'lgTrap', 3)) return;
      keepZones(a, 'lgTraps', field(w, a, { look: 'set_trap', element: 'physical', x: a.x, z: a.z, r: JAWS, arm: 0.3, life: 14, onTick: (w2, z) => {
        const t = z.look === 'set_trap' ? foesNear(w2, a, z.x, z.z, JAWS * 0.7)[0] : undefined; if (!t) return; z.look = 'trap_shut'; z.tags = ['mark']; z.life = z.t - z.arm + 1.5;
        w2.emit({ type: 'fx', fx: 'trap_bite', x: z.x, z: z.z, r: JAWS, element: 'physical' });
        w2.damage(a, t, { amount: value / 100, element: 'physical', secondary: true, poise: 30, status: [{ id: 'root', dur: 1.5 }] });
      } }), 3);
    } },
  { id: 'lg_snuffer', incoming: ({ a, value, source }) => (source && source.team !== a.team && dist(a.x, a.z, source.x, source.z) > DARK ? less(value) : 1) }, // Archiv: Nur im Licht ist man zu treffen
  { id: 'lg_clapper', // Glockenturm
    onTick: ({ w, a, value }) => {
      if (!every(w, a, 'lgToll', 14, () => fighting(w, a, TOLL))) return; w.emit({ type: 'fx', fx: 'clapper', x: a.x, z: a.z, r: TOLL, element: 'physical' });
      for (const t of foesNear(w, a, a.x, a.z, TOLL)) w.damage(a, t, { amount: (value / 100) * (t.boss || t.midboss ? 2 : 1), element: 'physical', secondary: true, poise: 30, status: [{ id: 'stun', dur: 1.6 }] });
    } },
  { id: 'lg_ladle', // Badehaus
    onCast: ({ a, ability }) => { if (isSkill(ability)) announce(a, 'lgLadle', ability); },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgLadle') || (a.mem.lgLadles = (a.mem.lgLadles ?? 0) + 1) < 4) return; a.mem.lgLadles = 0; const dir = a.action!.aim;
      w.emit({ type: 'fx', fx: 'ladle_wave', x: a.x, z: a.z, r: 8, element: 'ice', dir });
      for (const t of ahead(w, a, LADLE, 8.3, dir)) w.damage(a, t, { amount: value / 100, element: 'ice', secondary: true, poise: 25, knockback: 1.8, status: [{ id: 'wet', dur: WET }] });
    } },
  { id: 'lg_harpoon', // Bootshaus: Schweres und Bosse bleiben stehen
    onTick: ({ w, a, value }) => {
      let t: Actor | null = null; const far = (b: Actor) => dist2(a.x, a.z, b.x, b.z);
      if (!every(w, a, 'lgLine', 6, () => { for (const b of foesNear(w, a, a.x, a.z, LINE.max, (q) => !!q.mem.alert && far(q) >= LINE.min ** 2 && far(q) <= LINE.max ** 2)) if (!t || far(b) > far(t) + 1e-6 || (Math.abs(far(b) - far(t)) <= 1e-6 && b.id < t.id)) t = b; return !!t; })) return; const b = t as unknown as Actor;
      bolt(w, a, { look: 'harpoon', element: 'physical', amount: value / 100, dir: angleTo(a.x, a.z, b.x, b.z), speed: 26, range: LINE.max + 3, homing: 20, targetId: b.id, pierce: 0, knockback: 0, poise: 20, secondary: true, onHit: (w2, _p, h) => {
        w2.emit({ type: 'fx', fx: 'harpoon_haul', x: a.x, z: a.z, r: 0.4, element: 'physical', x2: h.x, z2: h.z }); w2.push(h, angleTo(h.x, h.z, a.x, a.z), Math.max(0, dist(a.x, a.z, h.x, h.z) - 1.8));
      } });
    } },
  { id: 'lg_hammer_beat', // Kettenschmiede: Der Takt ist zu sehen, der Treffer bringt den Hammer
    onTick: ({ w, a }) => { if (every(w, a, 'lgBeat', 5, () => fighting(w, a, 12))) { a.mem.lgBeatOn = now(w) + 1; w.emit({ type: 'fx', fx: 'hammer_beat', x: a.x, z: a.z, r: 1.6, element: 'fire' }); } },
    onHit: ({ w, a, value, target }) => {
      if ((a.mem.lgBeatOn ?? -1) < now(w)) return; a.mem.lgBeatOn = 0;
      field(w, a, { look: 'beat_hammer', element: 'physical', x: target.x, z: target.z, r: 2, arm: 0.3, life: 0.35, onArm: (w2, z) => { burst(w2, a, z.x, z.z, 2, { amount: value / 100, element: 'physical', secondary: true, poise: 30 }); } });
    } },
  { id: 'lg_smoke_kettle', // Köhlerhütte
    onHurt: ({ w, a }) => {
      if (a.hp <= 0 || !gate(w, a, 'lgKettle', 10)) return; w.emit({ type: 'fx', fx: 'kettle_smoke', x: a.x, z: a.z, r: 1.4, element: 'shadow' });
      a.mem.lgSmoke = field(w, a, { look: 'smoke', element: 'shadow', x: a.x, z: a.z, r: SMOKE, life: 5, every: 1, spec: { amount: 0.3, element: 'shadow', secondary: true, poise: 0 } });
    },
    incoming: ({ a, value }) => (within(a, a.mem.lgSmoke) ? less(value) : 1) },
);
