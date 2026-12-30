/** Kuschel und Gizmo, die beiden Kater am Feuer der Zuflucht: was sie den Tag über tun, wie sie Heimkehrer begrüßen und sich streicheln lassen. Gezeichnet werden sie in render/environment/objects/catKinds.ts. */
import type { Actor, Interactable, WorldState } from '../../contracts/sim';
import { angleDiff, angleTo, clamp, hypot } from '../../core/math';
import type { World } from '../World';
import { InteractableHandlers } from '../registry';
import { face, isFree } from '../movement';
import { BELOW, isRead, signAt } from './keepsake';

export type CatId = 'kuschel' | 'gizmo';
type Pose = 'sit' | 'loaf' | 'sphinx' | 'stand' | 'side' | 'curl' | 'belly' | 'stretch' | 'long';
type Act = '' | 'wash' | 'mate' | 'bib' | 'scratch' | 'yawn' | 'knead' | 'rub' | 'sniff' | 'blink' | 'meow' | 'flank' | 'bat' | 'shake';
/** Was jeder von beiden gerade tut */ interface Doing { pose: Pose; act?: Act; /** 0..1 */ doze?: number }
/** Eine Szene: Dauer in s, Kuschel, Gizmo. Was vorher geschieht: `walk` gemeinsam zum anderen Platz, `visit` Kuschel geht zu Gizmo, Nase an Nase, `back` er kehrt auf seinen Platz zurück, `ring` beide drehen sich einmal im Kreis, bevor sie sich hinlegen */
interface Scene { sec: number; k: Doing; g: Doing; walk?: boolean; visit?: boolean; back?: boolean; ring?: boolean }

/** Der Tag der beiden, in dieser Folge. Sie tun nie dasselbe zur selben Zeit, außer wenn sie schlafen. */
const DAY: readonly Scene[] = [
  { sec: 7, k: { pose: 'sit' }, g: { pose: 'sit' } }, { sec: 13.2, k: { pose: 'sit', act: 'wash' }, g: { pose: 'loaf' } }, { sec: 6, k: { pose: 'sit' }, g: { pose: 'loaf', act: 'blink' } },
  { sec: 9, k: { pose: 'sit', act: 'mate' }, g: { pose: 'sit', act: 'blink' } }, { sec: 7, k: { pose: 'sit', act: 'blink' }, g: { pose: 'sit', act: 'mate' } }, { sec: 7, k: { pose: 'sit', act: 'bat' }, g: { pose: 'sit', act: 'bib' } },
  { sec: 3.2, k: { pose: 'stand' }, g: { pose: 'sit', act: 'yawn' } }, { sec: 5, walk: true, k: { pose: 'stand', act: 'sniff' }, g: { pose: 'sit' } }, { sec: 5, k: { pose: 'sit', act: 'scratch' }, g: { pose: 'sit' } },
  { sec: 6, k: { pose: 'sit' }, g: { pose: 'sit', act: 'flank' } }, { sec: 10, k: { pose: 'sphinx' }, g: { pose: 'side' } }, { sec: 9, k: { pose: 'sphinx', act: 'blink' }, g: { pose: 'belly' } }, { sec: 8, k: { pose: 'loaf', doze: 0.5 }, g: { pose: 'side' } },
  { sec: 3, k: { pose: 'sphinx', act: 'yawn' }, g: { pose: 'sphinx' } }, { sec: 5, walk: true, k: { pose: 'sit' }, g: { pose: 'sit' } }, { sec: 2.4, visit: true, k: { pose: 'stand', act: 'sniff' }, g: { pose: 'sit', act: 'sniff' } }, { sec: 3.6, k: { pose: 'stand', act: 'rub' }, g: { pose: 'sit', act: 'blink' } },
  { sec: 13.2, back: true, k: { pose: 'sit', act: 'flank' }, g: { pose: 'sit', act: 'wash' } }, { sec: 8, k: { pose: 'loaf', act: 'knead' }, g: { pose: 'loaf', doze: 0.4 } },
  { sec: 34, ring: true, k: { pose: 'curl', doze: 1 }, g: { pose: 'curl', doze: 1 } }, { sec: 5, k: { pose: 'sphinx', act: 'yawn' }, g: { pose: 'curl', doze: 1 } }, { sec: 3.6, k: { pose: 'stretch' }, g: { pose: 'sphinx' } },
  { sec: 3, k: { pose: 'long' }, g: { pose: 'stretch', act: 'yawn' } }, { sec: 2.6, k: { pose: 'stand', act: 'shake' }, g: { pose: 'long' } }, { sec: 2.6, k: { pose: 'sit' }, g: { pose: 'stand', act: 'shake' } },
];
/** Ihre beiden Plätze, Versatz zum Feuer: die Decke und das warme Fleckchen vor der Glut */ export const CAT_SPOTS = [[4.5, 0.8], [1.1, 3.8]] as const;
/** Zwischenhalt auf dem Weg, damit er nicht durchs Feuer führt */ const BEND = [3.2, 2.8] as const;
/** Blick zur Kamera; dazu quer sitzen sie nebeneinander: Kuschel im Bild links, Gizmo rechts */ const FACE = Math.PI / 4, SIDE = 0.35, AX = Math.cos(FACE), AZ = -Math.sin(FACE);
/** Gangart, m/s */ const PACE = { kuschel: 0.84, gizmo: 0.72 }, TURN = 2.3, /** so rasch zieht er an und bremst, m/s² */ PULL = 1.9, HALT = 5; /** Kuschel trabt dem Heimkehrer entgegen, Gizmo beeilt sich ein wenig */ const HASTE = { kuschel: 1.9, gizmo: 1.35 };
/** s, bis er aus einer Haltung auf den Beinen ist: Erst dann dreht er sich oder geht los */ const RISE: Partial<Record<Pose, number>> = { sit: 0.75, loaf: 1.1, sphinx: 1.55, side: 2.6, belly: 3.5, curl: 2.6, stretch: 0.6, long: 0.3 };
/** Drehung im Kreis vor dem Hinlegen, rad/s */ const RING = 1.9; /** Nase an Nase: So weit steht Kuschel vor und neben Gizmo, m */ const NOSE = [0.3, 0.3] as const;
/** s, so lange wird gestreichelt; so nah hockt man sich hin, m */ export const PAT = 7, PAT_REACH = 0.7;
/** Dauer ihrer Rufe in s, je Aufnahme (public/audio/sfx/cat_*): So lange ist das Maul offen. Gizmos dritter ist der leise. */ export const CRY: Record<CatId, readonly number[]> = { kuschel: [1.02, 0.91, 0.98], gizmo: [1.03, 0.6, 0.65] };
/** Reihenfolge der Rufe; beim Streicheln antwortet Gizmo leise */ const TUNE: Record<CatId, readonly number[]> = { kuschel: [0, 2, 1], gizmo: [1, 0, 2] }, SOFT = 2;
/** s zwischen zwei Rufen an jemanden, der bei ihnen steht (näher als `CHAT` m); s nach einem Ruf, in denen Streicheln keinen neuen auslöst; s bis zur Antwort auf die Hand */ const TALK = [34, 27, 45, 31] as const, CHAT = 4.2, HUSH = 9, ANSWER = 0.55;
/** Kuschel ruft unterwegs, so viele s nach dem Losgehen */ const HAIL = 1.4;
/** s, die sie nach dem Lesen noch sitzen bleiben, während sich Flügel und Heiligenschein auflösen */ export const REST = 1.7; /** Heimkehrer: bemerkt ab, wieder fremd ab (m); s bis zur nächsten Begrüßung; s, die sie dann vor ihm sitzen */ const HELLO = 5.2, AWAY = 9, AGAIN = 30, STAY = 12;

interface One { id: CatId; it: number; way: [number, number][]; rot: number; /** s bis zum Losgehen */ wait: number; /** Tempo, m/s */ v: number; /** s, bis er steht */ rise: number; /** rad, die er sich vor dem Hinlegen noch im Kreis dreht */ ring: number; /** Kennung → s */ pat: Map<number, number>; /** Gestreichelt und abgewandt: dorthin dreht er sich noch */ look?: number | undefined; /** wie oft hintereinander gestreichelt, und was danach kommt */ often: number; after: Doing | null; afterT: number; /** s, die der laufende Ruf noch dauert; s Ruhe seit dem letzten; s bis zur Antwort auf die Hand; wievielter Ruf */ cry: number; hush: number; tell: number; calls: number }
interface CatMem { /** Jemand liest das Holzschild: Beide sitzen davor */ read: boolean; /** s, die sie danach noch sitzen bleiben, bis sich ihre Flügel aufgelöst haben */ rest: number; n: number; t: number; spot: number; hello: number; /** s seit Beginn der Begrüßung, < 0: keine */ meet: number; far: boolean; /** s bis zum nächsten Ruf, wievielter, wie viele Rufe der Begrüßung schon waren */ talk: number; talks: number; hails: number; all: One[] }
const memOf = (w: World) => w.mem.cats as CatMem | undefined;
/** Fester Platz von Kuschel und Gizmo an Ort `n` */
export function catSeat(w: World, n: number, id: CatId): { x: number; z: number } { const c = w.map.rooms[0]!, s = CAT_SPOTS[n]!, k = id === 'kuschel' ? -SIDE : SIDE; return { x: c.x + s[0] + AX * k, z: c.z + s[1] + AZ * k }; }

/** Setzt beide hin, sobald die Zuflucht steht */
export function placeCats(w: World) {
  const c = w.map.rooms[0]!, all: One[] = []; w.addInteractable({ kind: 'cat', x: c.x + CAT_SPOTS[0][0], z: c.z + CAT_SPOTS[0][1], rot: FACE, radius: 0.1, state: 2, prompt: '', hold: 0, roomId: 0, data: { bed: true } });
  for (const id of ['kuschel', 'gizmo'] as const) { const p = catSeat(w, 0, id), i = w.addInteractable({ kind: 'cat', x: p.x, z: p.z, rot: FACE, radius: 0.3, state: 0, prompt: PROMPT[id], hold: 0, roomId: 0, data: { cat: id, pose: 'sit', act: '', doze: 0, glad: 0, pat: [], purr: 0, wings: 0, rest: 0, nose: 0, say: 0, take: 0, cry: 0 } }); all.push({ id, it: i.id, way: [], rot: FACE, wait: 0, v: 0, rise: 0, ring: 0, pat: new Map(), often: 0, after: null, afterT: 0, cry: 0, hush: 0, tell: 0, calls: 0 }); }
  w.mem.cats = { read: false, rest: 0, n: 0, t: 0, spot: 0, hello: 0, meet: -1, far: true, talk: 16, talks: 0, hails: 0, all } satisfies CatMem;
}
const itemOf = (w: World, o: One): Interactable | undefined => w.state.interactables.find((i) => i.id === o.it);
/** Platz vor dem Holzschild, unter dem eigenen Namen */
export function signSeat(w: World, id: CatId): { x: number; z: number } { const p = signAt(w), k = id === 'kuschel' ? -BELOW.side : BELOW.side; return { x: p.x + Math.sin(FACE) * BELOW.out + AX * k, z: p.z + Math.cos(FACE) * BELOW.out + AZ * k }; }
const PROMPT: Record<CatId, string> = { kuschel: 'Kuschel streicheln', gizmo: 'Gizmo streicheln' };
/** Wird das Schild gelesen, kommen beide dazu und setzen sich darunter; danach gehen sie zurück auf ihre Decke. So lange meint die Taste das Schild, nicht sie. */
function gather(w: World, m: CatMem, its: readonly Interactable[]) {
  m.rest = !isRead(w) && its.some((i) => i.data.wings) ? REST : 0; m.read = isRead(w); m.meet = -1; m.n = m.t = 0; m.hello = AGAIN; m.all.forEach((o, n) => { its[n]!.prompt = m.read ? '' : PROMPT[o.id]; if (m.read) o.pat.clear(); o.often = 0; });
  m.spot = 0; send(m, (o) => { const p = m.read ? signSeat(w, o.id) : catSeat(w, 0, o.id); return [[p.x, p.z]]; }, FACE);
}
/** Beide gehen los, Gizmo einen Augenblick später */
function send(m: CatMem, to: (o: One) => [number, number][], rot: number) { for (const o of m.all) { o.way = to(o); o.rot = rot; o.wait = o.id === 'gizmo' ? 0.8 : 0; o.after = null; o.ring = 0; } }
function home(w: World, m: CatMem, spot: number) { const c = w.map.rooms[0]!, bend: [number, number][] = spot === m.spot ? [] : [[c.x + BEND[0], c.z + BEND[1]]]; m.spot = spot; send(m, (o) => { const p = catSeat(w, spot, o.id); return [...bend.map(([x, z]): [number, number] => [x + (o.id === 'gizmo' ? 0.25 : -0.1), z - (o.id === 'gizmo' ? 0.2 : 0)]), [p.x, p.z]]; }, FACE); }

/** Kuschel geht zu Gizmo hinüber, bis sich ihre Nasen berühren */
function visit(w: World, m: CatMem) { const o = m.all[0]!, g = catSeat(w, m.spot, 'gizmo'), x = g.x + Math.sin(FACE) * NOSE[0] - AX * NOSE[1], z = g.z + Math.cos(FACE) * NOSE[0] - AZ * NOSE[1]; if (!isFree(w, x, z, 0.3)) return; o.way = [[x, z]]; o.rot = angleTo(x, z, g.x, g.z); o.wait = 0; }
function back(w: World, m: CatMem) { const o = m.all[0]!, p = catSeat(w, m.spot, 'kuschel'); o.way = [[p.x, p.z]]; o.rot = FACE; o.wait = 0; }

/** Ein Schritt auf dem Weg; true, solange er noch geht oder sich dreht */
function step(o: One, i: Interactable, dt: number, brisk = 1): boolean {
  const pose = i.data.pose as Pose; if (pose !== 'stand') o.rise = (RISE[pose] ?? 0) * (o.id === 'gizmo' ? 1.14 : 1);
  if ((o.wait -= dt) > 0) return o.way.length > 0; if (o.rise > 0 && (o.way.length || o.ring > 0 || Math.abs(angleDiff(i.rot, o.rot)) >= 0.02)) { o.rise -= dt; o.v = 0; return true; } if (!o.way.length && o.ring > 0) { const a = Math.min(o.ring, RING * dt); o.ring -= a; i.rot += o.id === 'kuschel' ? a : -a; return true; } const to = o.way[0]; let want = o.rot, go = 0;
  if (to) { const d = hypot(to[0] - i.x, to[1] - i.z); if (d < (o.way.length > 1 ? 0.3 : 0.05)) { if (o.way.length === 1) { i.x = to[0]; i.z = to[1]; } o.way.shift(); return true; } want = angleTo(i.x, i.z, to[0], to[1]); go = Math.min(PACE[o.id] * brisk, 0.18 + d * 1.6); }
  const off = angleDiff(i.rot, want); if (!to && Math.abs(off) < 0.02) return false; { const most = TURN * (to ? 1 : clamp(Math.abs(off) * 1.4, 0.25, 0.8)) * dt; i.rot += clamp(off, -most, most); } if (Math.abs(off) < 0.02) i.rot = want;
  // Erst drehen, dann laufen: So beschreibt er einen Bogen statt eines Knicks
  if (to) { o.v += clamp(go * clamp(1.25 - Math.abs(off) * 0.9, 0.12, 1) - o.v, -HALT * dt, PULL * dt); i.x += Math.sin(i.rot) * o.v * dt; i.z += Math.cos(i.rot) * o.v * dt; } else o.v = 0; return true;
}
/** Wer beim Streicheln mit dem Rücken zur Kamera sitzt, steht auf, wendet sich ihr zu und setzt sich wieder: Sonst sähe man sein Gesicht nicht. True, solange er sich dreht. */
const AVERTED = 1.2, ASKEW = 0.5;
function turned(o: One, i: Interactable, dt: number): boolean {
  if (o.look === undefined) return false; const { way, rot, ring } = o; o.way = []; o.ring = 0; o.rot = o.look; const busy = step(o, i, dt); o.way = way; o.ring = ring;
  if (busy || way.length) o.rot = rot; if (!busy) o.look = undefined; return busy;
}
/** Begrüßung: Kuschel kommt mit erhobenem Schwanz entgegen, Gizmo hinterher */
function greet(w: World, m: CatMem, h: Actor) {
  m.meet = 0; m.hails = 0; m.hello = AGAIN; const c = catSeat(w, m.spot, 'kuschel'), g = catSeat(w, m.spot, 'gizmo'), x = (c.x + g.x) / 2, z = (c.z + g.z) / 2, d = hypot(h.x - x, h.z - z), a = angleTo(x, z, h.x, h.z), reach = clamp(d - 1.35, 0, 1.7), nx = x + Math.sin(a) * reach, nz = z + Math.cos(a) * reach, sx = Math.cos(a), sz = -Math.sin(a), side = sx * AX + sz * AZ >= 0 ? 1 : -1;
  const at = (o: One): [number, number] => { const k = (o.id === 'kuschel' ? -SIDE : SIDE) * side; return [nx + sx * k, nz + sz * k]; }, sign = signAt(w); if (reach > 0.25 && m.all.every((o) => { const p = at(o); return isFree(w, p[0], p[1], 0.3) && hypot(p[0] - sign.x, p[1] - sign.z) > 1; })) send(m, (o) => [at(o)], a);
}
const put = (i: Interactable, d: Record<string, unknown>) => { for (const k in d) if (i.data[k] !== d[k]) { i.data = { ...i.data, ...d }; return; } };

/** Ein Ruf: `say` zählt hoch, daran hört ihn die Klangregie (src/audio/cats.ts); `take` nennt die Aufnahme, `cry` ihre Dauer */
function call(o: One, i: Interactable, take = TUNE[o.id][o.calls++ % 3]!) { o.cry = CRY[o.id][take]!; o.hush = HUSH; put(i, { say: Number(i.data.say) + 1, take, cry: o.cry }); }
/** Wer wach und unbeschäftigt ist, spricht den an, der bei ihnen steht; sie wechseln sich ab */
function chat(m: CatMem, its: readonly Interactable[]) {
  for (let k = 0; k < 2; k++) { const n = (m.talks + k) % 2, o = m.all[n]!, i = its[n]!, act = i.data.act; if (o.way.length || o.ring > 0 || Number(i.data.doze) > 0 || (act && act !== 'blink')) continue; call(o, i); m.talk = TALK[m.talks % TALK.length]!; m.talks += k + 1; return; }
}

/** Wer streichelt, rückt neben den Kater, auf die Seite ohne Freund: So sieht man beide, und niemand verdeckt sie */
function kneel(w: World, o: One, i: Interactable, h: Actor, dt: number) {
  const mate = itemOf(w, memOf(w)!.all.find((q) => q !== o)!)!, a = angleTo(mate.x, mate.z, i.x, i.z), fx = Math.sin(FACE), fz = Math.cos(FACE);
  let gx = Math.sin(a) - 0.3 * fx, gz = Math.cos(a) - 0.3 * fz;
  // Sitzt der Freund weiter hinten, läge dieser Platz vor der Kamera und verdeckte den Kater: dann daneben, auf der Seite, zu der man ohnehin steht
  if (gx * fx + gz * fz > -0.1) { const far = gx * fz - gz * fx, side = (Math.abs(far) > 0.15 ? far : (h.x - i.x) * fz - (h.z - i.z) * fx) < 0 ? -1 : 1; gx = side * fz - 0.25 * fx; gz = -side * fx - 0.25 * fz; }
  const goal = angleTo(0, 0, gx, gz);
  // Im Bogen um den Kater herum, nie über ihn oder seinen Freund hinweg
  const now = angleTo(i.x, i.z, h.x, h.z), off = angleDiff(now, goal), b = now + clamp(off, -0.6, 0.6), x = i.x + Math.sin(b) * PAT_REACH, z = i.z + Math.cos(b) * PAT_REACH, d = hypot(x - h.x, z - h.z);
  if (d > 0.03) w.push(h, angleTo(h.x, h.z, x, z), Math.min(3.2, 0.3 + d * 7, d / dt) * dt); face(h, angleTo(h.x, h.z, i.x, i.z), 7, dt);
}

export function updateCats(w: World, dt: number) {
  const m = memOf(w); if (!m) return; const its = m.all.map((o) => itemOf(w, o)); if (its.some((i) => !i)) return; const [K, G] = its as [Interactable, Interactable], cx = (K.x + G.x) / 2, cz = (K.z + G.z) / 2;
  let near: Actor | null = null, nd = Infinity; for (const h of w.players) if (w.isAlive(h)) { const d = hypot(h.x - cx, h.z - cz); if (d < nd) { nd = d; near = h; } }
  if (isRead(w) !== m.read) gather(w, m, its as Interactable[]);
  // Streicheln läuft, solange man dableibt
  if (m.rest > 0) m.rest -= dt; let busy = m.read || m.rest > 0; for (const [n, o] of m.all.entries()) { const i = its[n]!; for (const [id, t] of o.pat) { const h = w.actor(id), d = h ? hypot(h.x - i.x, h.z - i.z) : 99, left = !h || d > 2.4 || hypot(h.intent.mx, h.intent.mz) > 0.3 ? 0 : t - dt; if (h && left > 0) kneel(w, o, i, h, dt); if (left > 0) { o.pat.set(id, left); busy = true; } else { o.pat.delete(id); if (!o.pat.size) { o.after = o.often >= 3 ? (o.id === 'gizmo' ? { pose: 'belly', act: 'blink' } : { pose: 'loaf', act: 'knead' }) : { pose: 'sit', act: 'blink' }; o.afterT = o.often >= 3 ? 9 : 4.5; } } }
    if (o.after) { busy = true; if ((o.afterT -= dt) <= 0) { o.after = null; o.often = 0; } } const list = [...o.pat.keys()]; if (list.join() !== (i.data.pat as number[]).join()) i.data = { ...i.data, pat: list }; }

  // Wer nach Hause kommt, wird begrüßt
  m.hello -= dt; if (nd > AWAY) m.far = true; const asleep = DAY[m.n]!.k.doze === 1 && m.meet < 0; if (near && m.far && nd < HELLO && m.hello <= 0) { m.far = false; if (!asleep) greet(w, m, near); }
  if (m.meet >= 0) { m.meet += dt; if (!busy && m.meet > STAY) { m.meet = -1; m.n = 0; m.t = 0; home(w, m, m.spot); } }

  // Rufe: zur Begrüßung erst Kuschel, dann Gizmo; später ab und zu, solange jemand bei ihnen steht
  if (m.meet >= 0 && m.hails < 2 && m.meet > (m.hails ? 5 : HAIL)) { call(m.all[m.hails]!, its[m.hails]!); m.hails++; }
  if (m.meet < 0 && !busy && near && nd < CHAT && (m.talk -= dt) <= 0) chat(m, its as Interactable[]);
  for (const [n, o] of m.all.entries()) {
    const i = its[n]!, held = o.pat.size > 0, turning = held && turned(o, i, dt), walking = !held && !o.after && m.rest <= 0 && step(o, i, dt, m.read ? 1.4 : m.meet >= 0 ? HASTE[o.id] : 1), s = DAY[m.n]!; let d: Doing = o.id === 'kuschel' ? s.k : s.g, glad = 0;
    if (m.meet >= 0) { d = { pose: 'sit', act: m.meet > 4.5 && (m.meet * 0.21 + n * 0.5) % 1 < 0.3 ? 'blink' : '' }; if (m.meet < 6) glad = 1; if (o.id === 'kuschel' && m.meet > 0.3 && m.meet < 4.7) d = { pose: 'stand', act: m.meet > HAIL + 1.1 ? 'rub' : '' }; }
    if (m.read || m.rest > 0) { d = { pose: 'sit', act: (w.state.time * 0.17 + n * 0.5) % 1 < 0.25 ? 'blink' : '' }; if (walking) glad = 1; }
    if (walking) d = { pose: 'stand', act: o.ring > 0 && o.wait <= 0 && !o.way.length ? 'sniff' : '' }; else if (turning) d = { pose: 'stand' }; else if (held) d = { pose: i.data.pose === 'belly' || i.data.pose === 'side' || i.data.pose === 'loaf' || i.data.pose === 'sphinx' ? i.data.pose : i.data.pose === 'curl' ? 'sphinx' : 'sit' }; else if (o.after) d = o.after;
    // Der andere hört auf zu putzen, wenn sein Freund weggeht oder gestreichelt wird
    const mate = m.all[1 - n]!; if (d.act === 'mate' && (mate.pat.size || mate.after || walking)) d = { pose: d.pose }; if (o.hush > 0) o.hush -= dt; if (o.tell > 0 && (o.tell -= dt) <= 0 && held && o.hush <= 0) call(o, i, o.id === 'gizmo' ? SOFT : undefined);
    const cries = o.cry > 0, doze = held || cries ? 0 : d.doze ?? 0, /* Es schnurrt nur, wer gerade gestreichelt wird */ purr = held ? 1 : 0; if (cries) o.cry -= dt; put(i, { pose: d.pose, act: cries ? 'meow' : d.act ?? '', doze, glad, purr, /* unter dem Schild, sobald er sitzt */ wings: m.read && !walking && !o.way.length ? 1 : 0, rest: m.rest > 0 ? 1 : 0, /* Nase an Nase: Beide sehen einander an */ nose: !walking && d === (o.id === 'kuschel' ? s.k : s.g) && (s.visit || DAY[(m.n + DAY.length - 1) % DAY.length]!.visit) ? 1 : 0 });
  }
  if (!busy && m.meet < 0 && !m.all.some((o) => o.way.length || o.ring > 0)) { m.t += dt; if (m.t >= DAY[m.n]!.sec) { m.t = 0; m.n = (m.n + 1) % DAY.length; const s = DAY[m.n]!; if (s.walk) home(w, m, 1 - m.spot); if (s.visit) visit(w, m); if (s.back) back(w, m); if (s.ring) for (const o of m.all) { o.ring = Math.PI * 2; o.wait = o.id === 'gizmo' ? 1.3 : 0; } } }
  // Niemand steht auf ihnen; wer liest, ist im Bild nicht zu sehen und bleibt stehen, auch wenn sie an ihm vorbeilaufen
  if (m.read) return;
  for (const h of w.heroes) for (const i of [K, G]) { const d = hypot(h.x - i.x, h.z - i.z), deep = 0.6 - d; if (deep > 0) w.push(h, d > 0.03 ? angleTo(i.x, i.z, h.x, h.z) : 0, Math.min(4, 1 + deep * 8) * dt); }
}
InteractableHandlers.add('cat', {
  canUse(w, i, by) { const o = memOf(w)?.all.find((q) => q.it === i.id); return !!o && (o.pat.get(by.id) ?? 0) < 0.5; },
  use(w, i, by) { const o = memOf(w)!.all.find((q) => q.it === i.id)!; for (const q of memOf(w)!.all) if (q !== o && q.pat.has(by.id)) q.pat.set(by.id, 0); /* die Hand wechselt zum anderen */ if (!o.pat.size) { o.often++; o.tell = ANSWER; const off = angleDiff(FACE, i.rot); o.look = (i.data.pose === 'sit' || i.data.pose === 'stand') && Math.abs(off) > AVERTED ? FACE + Math.sign(off) * ASKEW : undefined; if (o.look !== undefined) o.wait = 0; } o.pat.set(by.id, PAT); o.after = null; by.facing = angleTo(by.x, by.z, i.x, i.z); },
});
