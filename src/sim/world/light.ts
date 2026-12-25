/**
 * Regel im Land im Morgen (docs/MORGENLAND.md): Tücher und Läden öffnen, helle Plätze bleiben hell. Dort heilen Helden, und Verlorene werden schwach;
 * gewöhnliche legen sich unter einem Viertel ihres Lebens zur Ruhe. Im Schatten eines Raums, den man aufhellen kann, sind sie stark.
 * Helle Plätze sind Zonen mit dem Schlagwort `daylight`, darum sieht jeder im Netz dasselbe. Der Stand der Sonne steht in `run.sun`.
 */
import type { EffectDef } from '../../contracts/defs';
import type { Actor, Interactable, Zone } from '../../contracts/sim';
import type { World } from '../World';
import type { Carry } from './carry';
import { dist2 } from '../../core/math';
import { doneFlag } from '../../data/chapters/flags';
import { shapeHits } from '../combat/shapes';
import { kill } from '../combat/damage';
import { InteractableHandlers } from '../registry';

/** Radius unter einem Tuch und Länge hinter einem Laden bei Sonnenaufgang und bei voller Sonne; `BEAM_W` = Breite des Streifens */
export const POOL = [5.5, 8] as const, BEAM = [12, 16] as const, BEAM_W = 4;
/** Die Sonne steht nach so vielen Sekunden zur Hälfte am Himmel, die andere Hälfte bringen geöffnete Plätze */ const CLIMB = 600;
/** Heilung je Sekunde im Licht, Anteil am Leben */ export const HEAL = 0.012;
/** Unter diesem Anteil legt sich ein gewöhnlicher Verlorener im Licht hin */ export const REST = 0.25;
/** Schadensfaktoren [ausgehend, erlitten] */ export const SUNSTRUCK = [0.75, 1.25] as const, SHADED = [1.15, 0.85] as const;

export const isMorning = (w: World): boolean => w.state.spec.regionId === 'morningland' || !!w.state.spec.early;
export const isCover = (i: Interactable) => i.kind === 'sun_cloth' || i.kind === 'sun_shutter';
/** alles, was sich aufhellen lässt */
export const covers = (w: World): Interactable[] => w.state.interactables.filter(isCover);
const isDay = (z: Zone) => z.tags.includes('daylight');
const lerp = ([a, b]: readonly [number, number], k: number) => a + (b - a) * k;
const shapeOf = (i: Pick<Interactable, 'kind'>, sun: number): Zone['shape'] => (i.kind === 'sun_cloth' ? { k: 'circle', r: lerp(POOL, sun) } : { k: 'rect', l: lerp(BEAM, sun), w: BEAM_W });
/** Öffnet oder verhängt einen Platz. `by` = Gegner, der ihn zuhängt. */
export function setCover(w: World, i: Interactable, open: boolean, by?: Actor) {
  if (!isCover(i) || (i.state === 1) === open) return; i.state = open ? 1 : 0; i.progress = 0; i.prompt = open ? '' : i.kind === 'sun_cloth' ? 'Tuch herunterreißen' : 'Laden öffnen';
  if (open) {
    const z = w.spawnZone({ look: i.kind === 'sun_cloth' ? 'daylight_pool' : 'daylight_beam', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, rot: i.rot, shape: shapeOf(i, w.state.run.sun ?? 0), life: 1e6, tags: ['mark', 'daylight'], mem: { cover: i.id } });
    w.mem.lit = [...((w.mem.lit as number[] | undefined) ?? []), z.id];
  } else w.state.zones = w.state.zones.filter((z) => !(isDay(z) && z.mem.cover === i.id));
  w.emit({ type: 'fx', fx: open ? (i.kind === 'sun_cloth' ? 'cloth_torn' : 'shutter_open') : 'cover_closed', x: i.x, z: i.z, r: open ? 3 : 1.6, element: open ? 'fire' : 'shadow', ...(by ? { x2: by.x, z2: by.z } : {}) });
}
/** Liegt dieser Punkt im Tageslicht? */
export function isLit(w: World, x: number, z: number, r = 0): boolean { for (const q of w.state.zones) if (isDay(q) && shapeHits(q.shape, q.x, q.z, q.rot, x, z, r)) return true; return false; }
/** nächster heller Platz, der noch offen ist */
export function litCover(w: World, a: { x: number; z: number }, r: number, keep: (i: Interactable) => boolean = () => true): Interactable | null { let best: Interactable | null = null, bd = r * r; for (const i of w.state.interactables) if (isCover(i) && i.state === 1 && keep(i)) { const d = dist2(i.x, i.z, a.x, a.z); if (d < bd) { bd = d; best = i; } } return best; }

/** Kleine Belohnungen der Abschnitte (data/chapters/morningland, `perk`): Hut, Schere, Honigbrot, Lied, Laterne. Wirken nur im Land im Morgen und nur bei dem, der sie hat. */
export interface LightPerk { heal: number; shears: boolean; bread: boolean; song: boolean; lamp: boolean }
/** So viel stärker heilt der Sonnenhut; unter diesem Anteil schlafen Verlorene mit dem Morgenlied ein, so weit reicht es */ const HAT = 1.5, LULL = 0.35, HEARD = 16;
function perksOf(w: World, a: Actor): LightPerk {
  if (a.mem.lightPerk) return a.mem.lightPerk; const has = (s: string) => w.state.spec.regionId === 'morningland' && !!a.setup?.story?.includes(doneFlag(`morning_${s}`));
  return (a.mem.lightPerk = { heal: has('trail') ? HAT : 1, shears: has('looms'), bread: has('witness'), song: has('bell'), lamp: has('lantern') } satisfies LightPerk);
}
/** Hält einen Zustand aufrecht, ohne ihn in jedem Abbild neu zu übertragen */
function hold(w: World, a: Actor, id: 'daylit' | 'sunstruck' | 'shaded' | null) {
  for (const o of ['daylit', 'sunstruck', 'shaded'] as const) { const cur = a.statuses.find((s) => s.id === o); if (o === id) { if (cur) cur.t = cur.dur = 4; else w.status(a, o, 4); } else if (cur) w.clearStatus(a, o); }
}
/** Räume, in denen es etwas zu öffnen gibt oder gab */
const dimRooms = (w: World): Set<number> => (w.mem.dimRooms ??= new Set(covers(w).map((i) => i.roomId).filter((id) => id >= 0) /* Wege sind neutral */)) as Set<number>;
/** Nur einfache Verlorene finden im Licht Ruhe */
export const canRest = (a: Actor) => !a.boss && !a.midboss && !a.elite.length && !a.ownerId;
/** Im Licht gefallen oder eingeschlafen: beides zählt als zur Ruhe gelegt, einmal je Gegner */
function rests(w: World, a: Actor) { if (a.mem.resting) return; a.mem.resting = true; w.state.run.rested = (w.state.run.rested ?? 0) + 1; w.emit({ type: 'fx', fx: 'laid_to_rest', x: a.x, z: a.z, r: 1.6, element: 'spirit' }); }
/** Er erinnert sich, legt sich hin und schläft. Zählt wie ein Sieg. */
export function layToRest(w: World, a: Actor) {
  let by: Actor | null = null, bd = Infinity; for (const p of w.players) { const d = dist2(p.x, p.z, a.x, a.z); if (w.isAlive(p) && d < bd) { bd = d; by = p; } }
  rests(w, a); kill(w, a, by);
}
/** Helle Plätze wachsen mit dem Stand der Sonne */
function spread(w: World) { for (const z of w.state.zones) if (isDay(z)) { const i = w.state.interactables.find((o) => o.id === z.mem.cover); if (i) z.shape = shapeOf(i, w.state.run.sun ?? 0); } }
/** Hebt die Sonne mindestens so hoch; sie sinkt nie wieder */
export function raiseSun(w: World, to: number) { const at = Math.round(Math.min(1, to) * 100) / 100; if (at <= (w.state.run.sun ?? 0)) return; w.state.run.sun = at; spread(w); }
export function updateLight(w: World, dt: number) {
  const run = w.state.run; run.sun ??= 0;
  if (w.state.tick % 30 === 0) {
    const all = covers(w), open = all.filter((i) => i.state === 1).length, field = all.filter((i) => !i.data.arena); if (!run.bright && field.length && field.every((i) => i.state === 1)) run.bright = true;
    const want = Math.min(1, 0.5 * Math.min(1, run.time / CLIMB) + 0.5 * (all.length ? open / all.length : 0)); // die Sonne sinkt nie wieder
    if (want > run.sun + 0.01 || (want === 1 && run.sun < 1)) { run.sun = Math.round(want * 100) / 100; spread(w); }
  }
  for (const h of w.heroes) { if (!w.isAlive(h)) continue; const lit = isLit(w, h.x, h.z), perk = perksOf(w, h); hold(w, h, lit ? 'daylit' : null); if (lit && perk.bread && w.state.tick % 30 === 0) w.status(h, 'haste', 1); if (lit && h.hp < h.stats.maxHp) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * HEAL * perk.heal * dt); }
  if (w.state.tick % 6) return;
  const dim = dimRooms(w);
  for (const a of w.state.actors) {
    if (a.team !== 'foes' || a.defId === 'training_dummy') continue;
    if (a.dead) { if (!a.mem.fell) { a.mem.fell = true; if (canRest(a) && !a.mem.veiled && isLit(w, a.x, a.z, a.radius * 0.3)) rests(w, a); } continue; }
    const lit = !a.mem.veiled && isLit(w, a.x, a.z, a.radius * 0.3);
    hold(w, a, lit ? 'sunstruck' : dim.has(a.mem.roomId ?? -1) ? 'shaded' : null);
    if (lit && canRest(a) && a.mem.alert && a.hp < a.stats.maxHp * (a.hp < a.stats.maxHp * LULL && w.players.some((p) => w.isAlive(p) && p.mem.lightPerk?.song && dist2(p.x, p.z, a.x, a.z) < HEARD * HEARD) ? LULL : REST)) layToRest(w, a);
  }
}
/** Hängt an jedem Gegner, sobald die Regel gilt (sim/ai/passives) */
export const LIGHT_EFFECT: EffectDef = {
  id: 'ai_light',
  outgoing: ({ w, a, target }) => (w.has(a, 'sunstruck') ? SUNSTRUCK[0] : w.has(a, 'shaded') && !target?.mem.lightPerk?.lamp ? SHADED[0] : 1), incoming: ({ w, a }) => (w.has(a, 'sunstruck') ? SUNSTRUCK[1] : w.has(a, 'shaded') ? SHADED[1] : 1),
};
const open = { canUse: (_w: World, i: Interactable) => i.state === 0, use(w: World, i: Interactable) { setCover(w, i, true); w.state.run.opened = (w.state.run.opened ?? 0) + 1; if (!w.mem.lightTold) { w.mem.lightTold = true; for (const p of w.players) w.toast(p.id, 'Hier bleibt es hell. Im Licht heilt ihr, und die Verlorenen werden schwach.', 'info'); } } };
InteractableHandlers.add('sun_cloth', open); InteractableHandlers.add('sun_shutter', open);

function reopen(w: World, i: Interactable, raw: Record<string, unknown>) { if (raw.s === 1) setCover(w, i, true); }
/** Umzug: Offene Plätze sind an ihrem Ort geprüft; die Sonne steht höchstens so hoch, wie die Zeit und alle Plätze zusammen hergeben. */
export const lightCarry: Carry = {
  id: 'morning', run: ['sun', 'bright', 'opened', 'rested'], mem: ['lit', 'lightTold', 'dimRooms'], hero: ['lightPerk'],
  things: { sun_cloth: reopen, sun_shutter: reopen },
  give: (w) => { const r = w.state.run; return isMorning(w) ? { sun: r.sun ?? 0, bright: !!r.bright, opened: r.opened ?? 0, rested: r.rested ?? 0, told: !!w.mem.lightTold } : null; },
  take(w, _a, raw, time) {
    if (!isMorning(w)) return; const r = w.state.run, n = (v: unknown, max: number) => (typeof v === 'number' && v > 0 ? Math.min(max, v) : 0), field = covers(w).filter((i) => !i.data.arena), open = covers(w).filter((i) => i.state === 1).length;
    r.sun = n(raw.sun, 0.5 * Math.min(1, time / CLIMB) + 0.5); spread(w); if (raw.told === true) w.mem.lightTold = true;
    const opened = Math.max(open, Math.floor(n(raw.opened, open + time / 20))); /* zugehängte zählen beim nächsten Öffnen noch einmal */ if (opened) r.opened = opened; const rested = Math.floor(n(raw.rested, 5 + time)); /* nie mehr als besiegt, siehe ./handover */ if (rested) r.rested = rested;
    if (raw.bright === true && field.length && opened >= field.length) r.bright = true;
  },
};
