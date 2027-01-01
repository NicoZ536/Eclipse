/** Gemeinsames Handwerkszeug der Ereignisse: Angebote mit Preis und Prüfung, Merker je Spieler, Kosten, Requisiten. */
import { exact } from '../../core/exact';
import type { Element, EnemyId, PropKind, ResourceId } from '../../contracts/ids';
import type { Actor, DialogOption, DialogSpec, Interactable, Tone } from '../../contracts/sim';
import { TAU, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { lineClear } from '../../sim/movement';
import { foeRoom, isGroup } from '../../sim/party';
import { ask, calm, drawBoons, offerBoons, rewardScale, roomById, runEffect, type RunEffectId } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import type { PropOpts } from '../../sim/world/gen/canvas';
import type { Stage } from '../../sim/world/gen/stage';
import { hasNews, openTalk } from '../../sim/world/talk';

/** Wer handelt an welchem Objekt? */
export interface Ctx { w: World; a: Actor; i: Interactable }
/** Ein Angebot: Beschriftung nennt die Sache, `desc` Preis und Wirkung. */
export interface Deal {
  id: string; label: string; desc: string; tone?: DialogOption['tone'];
  /** Grund, warum es gerade nicht geht, sonst null */ block?(c: Ctx): string | null;
  run(c: Ctx): void;
}
export interface Talk { text: string; speaker?: string; /** Wer den Laut macht (NpcDef.id oder BossId); fehlt bei Erzähltem */ who?: string; tone?: Tone; title?: string; deals: Deal[]; decline?: string; kind?: DialogSpec['kind'] }

/** Reichweite, in der ein begonnenes Gespräch auch außerhalb des Raums noch gilt. */
const TALK_RANGE = 7;

/** Öffnet den Dialog; unbezahlbare Angebote bleiben sichtbar, nennen aber den Grund. */
export function offer({ w, a, i }: Ctx, t: Talk) {
  const options: DialogOption[] = t.deals.map((d) => { const why = d.block?.({ w, a, i }) ?? null; return { id: d.id, label: d.label, desc: why ? `${d.desc} (${why})` : d.desc, tone: d.tone, disabled: !!why }; });
  options.push({ id: 'close', label: t.decline ?? 'Weitergehen', desc: 'Es passiert nichts.', tone: 'neutral' });
  ask(w, a.id, i, { title: t.title, speaker: t.speaker, who: t.who, tone: t.tone, text: t.text, kind: t.kind, options });
}
/** Löst eine Antwort ein. Prüft alles erneut: Zeit ist vergangen, der andere kann schneller gewesen sein. */
export function settle(w: World, playerId: number, option: string, i: Interactable, deals: (c: Ctx) => Deal[]): boolean {
  if (option === 'close') return false;
  const a = w.actor(playerId); if (!a || w.state.run.phase !== 'active') return false;
  const no = (text: string) => { w.toast(playerId, text, 'bad'); return false; };
  if (!w.isAlive(a)) return no('Das geht nicht, solange du am Boden liegst.');
  if (i.state === 2) return no('Zu spät, das ist schon entschieden.');
  if (memo(w, i, playerId).done) return no('Du hast dich schon entschieden.');
  if (!calm(w, i.roomId)) return no('Das geht erst, wenn der Kampf vorbei ist.');
  const room = roomById(w, i.roomId); if (dist(a.x, a.z, i.x, i.z) > TALK_RANGE && !(room && inRoom(room, a))) return no('Du bist zu weit weg.');
  const c = { w, a, i }, d = deals(c).find((o) => o.id === option); if (!d) return no('Das Angebot hat sich geändert.');
  const why = d.block?.(c); if (why) return no(why);
  d.run(c); return true;
}

/** Wer auf der Reise etwas Neues zu erzählen hat, erzählt es zuerst; das Angebot folgt beim nächsten Ansprechen, mit `on` gleich nach der letzten Antwort. */
export function greet({ w, a, i }: Ctx, npcId: string, on = false): boolean {
  const m = memo(w, i, a.id); if (m.met || !hasNews(w, a.id, npcId)) return false;
  m.met = true; openTalk(w, a.id, npcId, i, on ? i.id : undefined); return true;
}

// ------------------------------------------------------------ Merker je Ereignis und Spieler
/** Privater Speicher eines Ereignisobjekts, bei `playerId` je Spieler. Nicht synchronisiert. */
export function memo<T extends Record<string, any> = Record<string, any>>(w: World, i: Interactable, playerId = 0): T { const all = (w.mem.events ??= {}) as Record<string, T>; return (all[`${i.id}:${playerId}`] ??= {} as T); }
/** Dieser Spieler ist fertig; haben alle ihren Teil, ist das Ereignis verbraucht. Auch Getrennte und Verblutete zählen: Sie kehren zurück, und niemand muss auf sie warten. */
export function finish({ w, a, i }: Ctx) { memo(w, i, a.id).done = true; if (w.players.every((p) => memo(w, i, p.id).done)) i.state = 2; }
/** true (mit Hinweis), wenn dieser Spieler schon hatte, was ihm zusteht. */
export function spent({ w, a, i }: Ctx, text = 'Für dich gibt es hier nichts mehr.'): boolean { if (!memo(w, i, a.id).done) return false; w.toast(a.id, text, 'info'); return true; }

// ------------------------------------------------------------ Preise
/** Goldpreis: wächst mit dem Gebiet wie die Beute, mit der Schwierigkeit langsamer. */
export const price = (w: World, base: number) => Math.round((base * (1 + (w.mem.level - 1) * 0.07) * Math.sqrt(rewardScale(w))) / 5) * 5;
/** Menge mit Schwierigkeit, gleich gerechnet wie `dropForAll`: dieselbe Zahl für Text und Auszahlung. Für Erfahrung gilt `xpFor`. */
export const scaled = (w: World, n: number) => Math.max(1, Math.round(n * rewardScale(w)));
const have = (w: World, a: Actor, res: ResourceId) => w.lootOf(a.id).resources[res] ?? 0;
export const lacks = {
  gold: (n: number) => ({ w, a }: Ctx) => (have(w, a, 'gold') < n ? `du hast nur ${have(w, a, 'gold')} Gold` : null),
  essence: (n: number) => ({ w, a }: Ctx) => (have(w, a, 'essence') < n ? `du hast nur ${have(w, a, 'essence')} Seelenessenz` : null),
  potion: ({ a }: Ctx) => (a.potions < 1 ? 'du hast keinen Trank' : null),
  /** Blutpreis als Anteil des Höchstlebens; muss überlebt werden */ blood: (frac: number) => ({ a }: Ctx) => (a.hp <= a.stats.maxHp * frac + 1 ? 'dein Leben reicht dafür nicht' : null),
  memory: ({ w, a }: Ctx) => (w.lootOf(a.id).xp < minMemory(w) ? 'du hast noch nicht genug Erfahrung gesammelt' : null),
};
/** Mindestpreis einer Erinnerung: wächst mit Gebiet und Schwierigkeit wie die Erfahrung selbst. */
export const minMemory = (w: World) => Math.round((120 * (1 + (w.mem.level - 1) * 0.14) * rewardScale(w)) / 10) * 10;
/** Preis in Erfahrung: ein Anteil dieses Laufs, aber nie weniger als der Mindestpreis. */
export const memoryCost = ({ w, a }: Ctx, frac: number) => Math.max(minMemory(w), Math.round(w.lootOf(a.id).xp * frac));
export const memoryText = (c: Ctx, frac: number) => `${memoryCost(c, frac)} Erfahrung (${Math.round(frac * 100)} % dieses Laufs, mindestens ${minMemory(c.w)})`;
export function payRes(w: World, a: Actor, res: ResourceId, n: number) { const r = w.lootOf(a.id).resources; r[res] = Math.max(0, (r[res] ?? 0) - n); }
export function gain(w: World, a: Actor, res: ResourceId, n: number) { const r = w.lootOf(a.id).resources; r[res] = (r[res] ?? 0) + n; w.emit({ type: 'pickup', playerId: a.id, kind: 'resource', resource: res, amount: n }); }
/** Bezahlt mit Erfahrung dieses Laufs. */
export function forget(c: Ctx, frac: number) { const l = c.w.lootOf(c.a.id); l.xp = Math.max(0, l.xp - memoryCost(c, frac)); }
/** Nimmt Leben, tötet aber nie. */
export function bleed(w: World, a: Actor, frac: number) {
  const v = Math.min(a.hp - 1, a.stats.maxHp * frac); if (v <= 0) return; a.hp -= v;
  w.emit({ type: 'hit', srcId: 0, dstId: a.id, x: a.x, z: a.z, amount: Math.round(v), crit: false, element: 'shadow', heavy: false, blocked: false, shielded: false, dot: true, dir: 0 });
}

// ------------------------------------------------------------ Gaben
/** Segenauswahl; wer schon alle trägt, wird stattdessen stärker. */
export function blessing(w: World, a: Actor, o: { extra?: number; title?: string; text?: string } = {}) {
  if (drawBoons(w, a.id, 1).length) offerBoons(w, a.id, o); else { const v = 0.08 * (1 + (o.extra ?? 0)); runEffect(w, a, 'w_might', v); w.toast(a.id, `Du hast schon alle Segen. Stattdessen bekommst du +${Math.round(v * 100)} % Schaden.`, 'good'); }
}
/** Lohn für alle. In der Gruppe auch für Verblutete: Sie stehen später wieder auf. */
export const everyone = (w: World, fn: (a: Actor) => void) => { for (const p of w.players) if (!p.dead || isGroup(w)) fn(p); };
export const depthOf = (w: World, i: Interactable) => roomById(w, i.roomId)?.depth ?? 0.5;
export const fx = (w: World, i: { x: number; z: number }, name: string, element: Parameters<World['spawnZone']>[0]['element'], r = 3) => w.emit({ type: 'fx', fx: name, x: i.x, z: i.z, r, element });

/** Zusatz für `w_weary` und `w_brittle`: Diese beiden Nachteile lindert jede Rast. */
export const EASED = '(eine Rast halbiert es)';
/** Nachteile bis zum Laufende, immer mit klarem Wortlaut. */
export interface Bane { id: RunEffectId; value: number; text: string }
export const BANES: Bane[] = [
  { id: 'w_frail', value: 0.15, text: '−15 % Höchstleben' }, { id: 'w_brittle', value: 0.12, text: `+12 % erlittener Schaden ${EASED}` },
  { id: 'w_weary', value: 0.25, text: `−25 % Erholung von Ausdauer und Energie ${EASED}` }, { id: 'w_dull', value: 0.1, text: '−10 % Schaden' },
];

/** Gegner tauchen in Sichtweite um einen Helden auf, nie direkt auf ihm. Ist die Welt voll (PARTY.maxFoes), kommen weniger. */
export function stalk(w: World, a: { x: number; z: number }, id: EnemyId, n: number, d = 6, roomId = -1): number[] {
  const ids: number[] = [], base = w.rng.range(0, TAU); n = Math.min(n, foeRoom(w));
  for (let k = 0; k < n; k++) {
    let at = { x: a.x, z: a.z }, best = 0;
    for (let t = 0; t < 10; t++) { const ang = base + (k / n) * TAU + t * 0.63, r = d - t * 0.25, x = a.x + exact.sin(ang) * r, z = a.z + exact.cos(ang) * r; if (lineClear(w, a.x, a.z, x, z, 0.5)) { at = { x, z }; best = r; break; } }
    if (!best) at = { x: a.x + exact.sin(base + k) * 2.5, z: a.z + exact.cos(base + k) * 2.5 };
    const e = w.spawnEnemy(id, at.x, at.z, { level: w.mem.level, look: 'emerge', roomId }); e.mem.alert = true; ids.push(e.id);
  }
  return ids;
}
export const foesLeft = (w: World, ids: number[]) => ids.filter((id) => { const a = w.actor(id); return !!a && !a.dead; });

/** Gerufene Gegner vergehen, sobald das Ereignis endet. */
export const banish = (w: World, ids: number[], element: Element) => { for (const id of foesLeft(w, ids)) w.damage(null, w.actor(id)!, { amount: 1e6, flat: true, element, secondary: true }); };

// ------------------------------------------------------------ Aufbau
/** Requisite als sichtbarer Körper des Ereignisses; steht in voller Höhe und auch dann, wenn der Platz eng ist. */
export function centerpiece(s: Stage, kind: PropKind, rot = 0, o: PropOpts = {}) { return s.put(kind, 0, 0, rot, { ...o, tall: true, onLane: true }) ?? s.put(kind, 0, 0, rot, { ...o, tall: true, collide: 0, inSolid: true }); }
