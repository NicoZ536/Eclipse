/**
 * Regel im Land im Morgen (docs/MORGENLAND.md): Tücher und Läden öffnen, helle Plätze bleiben hell. Dort heilen Helden, und Verlorene werden schwach;
 * gewöhnliche legen sich unter einem Viertel ihres Lebens zur Ruhe. Im Schatten eines Raums, den man aufhellen kann, sind sie stark.
 * Helle Plätze sind Zonen mit dem Schlagwort `daylight`, darum sieht jeder im Netz dasselbe. Der Stand der Sonne steht in `run.sun`.
 */
import type { EffectDef } from '../../contracts/defs';
import type { Actor, Interactable, Zone } from '../../contracts/sim';
import type { World } from '../World';
import { dist2 } from '../../core/math';
import { shapeHits } from '../combat/shapes';
import { kill } from '../combat/damage';
import { InteractableHandlers } from '../registry';
import type { Carry } from './carry';
import { upTo, whole } from './events/keep';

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

/** Hält einen Zustand aufrecht, ohne ihn in jedem Abbild neu zu übertragen */
function hold(w: World, a: Actor, id: 'daylit' | 'sunstruck' | 'shaded' | null) {
  for (const o of ['daylit', 'sunstruck', 'shaded'] as const) { const cur = a.statuses.find((s) => s.id === o); if (o === id) { if (cur) cur.t = cur.dur = 4; else w.status(a, o, 4); } else if (cur) w.clearStatus(a, o); }
}
/** Räume, in denen es etwas zu öffnen gibt oder gab */
const dimRooms = (w: World): Set<number> => (w.mem.dimRooms ??= new Set(covers(w).map((i) => i.roomId).filter((id) => id >= 0) /* Wege sind neutral */)) as Set<number>;
/** Nur einfache Verlorene finden im Licht Ruhe */
const canRest = (a: Actor) => !a.boss && !a.midboss && !a.elite.length && !a.ownerId;
/** Im Licht gefallen oder eingeschlafen: beides zählt als zur Ruhe gelegt, einmal je Gegner */
function rests(w: World, a: Actor) { if (a.mem.resting) return; a.mem.resting = true; w.state.run.rested = (w.state.run.rested ?? 0) + 1; w.emit({ type: 'fx', fx: 'laid_to_rest', x: a.x, z: a.z, r: 1.6, element: 'spirit' }); }
/** Er erinnert sich, legt sich hin und schläft. Zählt wie ein Sieg. */
function layToRest(w: World, a: Actor) {
  let by: Actor | null = null, bd = Infinity; for (const p of w.players) { const d = dist2(p.x, p.z, a.x, a.z); if (w.isAlive(p) && d < bd) { bd = d; by = p; } }
  rests(w, a); kill(w, a, by);
}
export function updateLight(w: World, dt: number) {
  const run = w.state.run; run.sun ??= 0;
  if (w.state.tick % 30 === 0) {
    const all = covers(w), open = all.filter((i) => i.state === 1).length, field = all.filter((i) => !i.data.arena); if (!run.bright && field.length && field.every((i) => i.state === 1)) run.bright = true;
    const want = Math.min(1, 0.5 * Math.min(1, run.time / CLIMB) + 0.5 * (all.length ? open / all.length : 0)); // die Sonne sinkt nie wieder
    if (want > run.sun + 0.01 || (want === 1 && run.sun < 1)) { run.sun = Math.round(want * 100) / 100; for (const z of w.state.zones) if (isDay(z)) { const i = all.find((o) => o.id === z.mem.cover); if (i) z.shape = shapeOf(i, run.sun); } }
  }
  for (const h of w.heroes) { if (!w.isAlive(h)) continue; const lit = isLit(w, h.x, h.z); hold(w, h, lit ? 'daylit' : null); if (lit && h.hp < h.stats.maxHp) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * HEAL * dt); }
  if (w.state.tick % 6) return;
  const dim = dimRooms(w);
  for (const a of w.state.actors) {
    if (a.team !== 'foes' || a.defId === 'training_dummy') continue;
    if (a.dead) { if (!a.mem.fell) { a.mem.fell = true; if (canRest(a) && !a.mem.veiled && isLit(w, a.x, a.z, a.radius * 0.3)) rests(w, a); } continue; }
    const lit = !a.mem.veiled && isLit(w, a.x, a.z, a.radius * 0.3);
    hold(w, a, lit ? 'sunstruck' : dim.has(a.mem.roomId ?? -1) ? 'shaded' : null);
    if (lit && canRest(a) && a.hp < a.stats.maxHp * REST && a.mem.alert) layToRest(w, a);
  }
}
/** Hängt an jedem Gegner, sobald die Regel gilt (sim/ai/passives) */
export const LIGHT_EFFECT: EffectDef = {
  id: 'ai_light',
  outgoing: ({ w, a }) => (w.has(a, 'sunstruck') ? SUNSTRUCK[0] : w.has(a, 'shaded') ? SHADED[0] : 1), incoming: ({ w, a }) => (w.has(a, 'sunstruck') ? SUNSTRUCK[1] : w.has(a, 'shaded') ? SHADED[1] : 1),
};
const open = { canUse: (_w: World, i: Interactable) => i.state === 0, use(w: World, i: Interactable) { setCover(w, i, true); w.state.run.opened = (w.state.run.opened ?? 0) + 1; if (!w.mem.lightTold) { w.mem.lightTold = true; for (const p of w.players) w.toast(p.id, 'Hier bleibt es hell. Im Licht heilt ihr, und die Verlorenen werden schwach.', 'info'); } } };
InteractableHandlers.add('sun_cloth', open); InteractableHandlers.add('sun_shutter', open);
/** Umzug der Mission: offene Plätze, Stand der Sonne und die Zähler. Die Sonne steht höchstens so hoch, wie die Zeit es hergibt. */
export const morningCarry: Carry = {
  id: 'morning', run: ['sun', 'opened', 'rested', 'bright'], mem: ['lit', 'lightTold'],
  things: { sun_cloth: (w, i, raw) => { if (raw.s === 1) setCover(w, i, true); }, sun_shutter: (w, i, raw) => { if (raw.s === 1) setCover(w, i, true); } },
  give: (w) => { const r = w.state.run; return isMorning(w) ? { sun: r.sun ?? 0, opened: r.opened ?? 0, rested: r.rested ?? 0, bright: !!r.bright, told: !!w.mem.lightTold } : null; },
  take(w, _a, raw, time) {
    if (!isMorning(w)) return; const r = w.state.run, all = covers(w), field = all.filter((i) => !i.data.arena); if (raw.told === true) w.mem.lightTold = true;
    r.sun = upTo(raw.sun, 0.5 + 0.5 * Math.min(1, time / CLIMB)); for (const z of w.state.zones) if (isDay(z)) { const i = all.find((o) => o.id === z.mem.cover); if (i) z.shape = shapeOf(i, r.sun); }
    // Gegner verhängen Plätze wieder: geöffnet wurden darum oft mehr, als jetzt offen sind
    const opened = Math.max(all.filter((i) => i.state === 1).length, whole(raw.opened, 5 + Math.floor(time / 2))), rested = whole(raw.rested, 10 + Math.floor(time)); if (opened) r.opened = opened; if (rested) r.rested = rested; if (raw.bright === true && field.length && opened >= field.length) r.bright = true;
  },
  settle(w, a) { const r = w.state.run; if (r.rested) r.rested = Math.min(r.rested, w.lootOf(a.id).kills); }, // geruht haben höchstens so viele, wie gefallen sind
};
